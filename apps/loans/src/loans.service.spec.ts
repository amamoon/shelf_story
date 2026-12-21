import { randomUUID } from 'node:crypto';
import { RpcException } from '@nestjs/microservices';
import { LoanStatus, RpcErrorCode, type Caller } from '@shelf-story/contracts';
import { beforeEach, describe, expect, it } from 'vitest';
import { todayIn } from './dates.js';
import type { LoanRow, NewLoanRow } from './db/schema.js';
import { ACTIVE_STATUSES, type LoanChanges, type LoansRepository } from './loans.repository.js';
import { LoansService, type Clock } from './loans.service.js';

class InMemoryLoansRepository implements LoansRepository {
  rows: LoanRow[] = [];
  async insert(loan: NewLoanRow) {
    const row = {
      id: randomUUID(),
      status: LoanStatus.Requested,
      message: null,
      requestedAt: new Date(),
      decidedAt: null,
      handedOverAt: null,
      returnedAt: null,
      ...loan,
    } as LoanRow;
    this.rows.push(row);
    return row;
  }
  async findById(id: string) {
    return this.rows.find((r) => r.id === id);
  }
  async transition(id: string, from: LoanRow['status'], changes: LoanChanges) {
    const row = this.rows.find((r) => r.id === id && r.status === from);
    if (!row) return undefined;
    const becomesActive = !!changes.status && ACTIVE_STATUSES.includes(changes.status);
    if (becomesActive && this.rows.some((r) => r !== row && r.bookId === row.bookId && ACTIVE_STATUSES.includes(r.status))) {
      return undefined;
    }
    Object.assign(row, changes);
    return row;
  }
  async listForUser(groupId: string, userId: string) {
    return this.rows.filter((r) => r.groupId === groupId && (r.ownerId === userId || r.borrowerId === userId));
  }
  async findByBooks(bookIds: string[], statuses: readonly LoanRow['status'][]) {
    return this.rows.filter((r) => bookIds.includes(r.bookId) && statuses.includes(r.status));
  }
  async findByBorrower(groupId: string, borrowerId: string, statuses: readonly LoanRow['status'][]) {
    return this.rows.filter((r) => r.groupId === groupId && r.borrowerId === borrowerId && statuses.includes(r.status));
  }
}

async function code(promise: Promise<unknown>) {
  const error = await promise.then(
    () => undefined,
    (e: unknown) => e,
  );
  return error instanceof RpcException ? (error.getError() as { code: string }).code : error;
}

describe('LoansService', () => {
  const groupId = randomUUID();
  const owner: Caller = { userId: randomUUID(), groupId };
  const sam: Caller = { userId: randomUUID(), groupId };
  const bea: Caller = { userId: randomUUID(), groupId };
  const book = { id: randomUUID(), ownerId: owner.userId, groupId, lendable: true };
  let now: Date;
  let clock: Clock;
  let repo: InMemoryLoansRepository;
  let service: LoansService;

  beforeEach(() => {
    now = new Date('2026-12-20T10:00:00Z');
    clock = { now: () => now, timeZone: 'UTC' };
    repo = new InMemoryLoansRepository();
    service = new LoansService(repo, clock);
  });

  it('runs the whole flow: request, approve, hand over, return', async () => {
    const loan = await service.request({ caller: sam, book, dueDate: '2027-01-10', message: ' Can I borrow it? ' });
    expect(loan).toMatchObject({ status: LoanStatus.Requested, borrowerId: sam.userId, ownerId: owner.userId, message: 'Can I borrow it?' });

    expect((await service.approve(owner, loan.id)).status).toBe(LoanStatus.Approved);
    expect((await service.handOver(owner, loan.id)).status).toBe(LoanStatus.HandedOver);
    const returned = await service.markReturned(owner, loan.id);
    expect(returned.status).toBe(LoanStatus.Returned);
    expect(returned.returnedAt).toBe(now.toISOString());
  });

  it('checks who may do each step', async () => {
    const loan = await service.request({ caller: sam, book, dueDate: '2027-01-10' });
    expect(await code(service.approve(sam, loan.id))).toBe(RpcErrorCode.Forbidden);
    expect(await code(service.cancel(owner, loan.id))).toBe(RpcErrorCode.Forbidden);
    expect(await code(service.approve({ userId: owner.userId, groupId: randomUUID() }, loan.id))).toBe(RpcErrorCode.NotFound);
    expect((await service.cancel(sam, loan.id)).status).toBe(LoanStatus.Cancelled);
  });

  it('refuses steps out of order', async () => {
    const loan = await service.request({ caller: sam, book, dueDate: '2027-01-10' });
    expect(await code(service.handOver(owner, loan.id))).toBe(RpcErrorCode.Conflict);
    await service.decline(owner, loan.id);
    expect(await code(service.approve(owner, loan.id))).toBe(RpcErrorCode.Conflict);
  });

  it('rejects requests for own, unlendable or other-group books', async () => {
    expect(await code(service.request({ caller: owner, book, dueDate: '2027-01-10' }))).toBe(RpcErrorCode.BadRequest);
    expect(await code(service.request({ caller: sam, book: { ...book, lendable: false }, dueDate: '2027-01-10' }))).toBe(RpcErrorCode.BadRequest);
    expect(await code(service.request({ caller: sam, book: { ...book, groupId: randomUUID() }, dueDate: '2027-01-10' }))).toBe(RpcErrorCode.NotFound);
  });

  it('needs a real return date after today and within 180 days', async () => {
    for (const dueDate of ['2026-12-20', '2026-12-01', 'soon', '2027-02-30', '2027-07-01']) {
      expect(await code(service.request({ caller: sam, book, dueDate }))).toBe(RpcErrorCode.BadRequest);
    }
    expect((await service.request({ caller: sam, book, dueDate: '2026-12-21' })).status).toBe(LoanStatus.Requested);
  });

  it('allows one open request per borrower per book', async () => {
    await service.request({ caller: sam, book, dueDate: '2027-01-10' });
    expect(await code(service.request({ caller: sam, book, dueDate: '2027-01-12' }))).toBe(RpcErrorCode.Conflict);
    expect((await service.request({ caller: bea, book, dueDate: '2027-01-12' })).status).toBe(LoanStatus.Requested);
  });

  it('lends a copy to only one person at a time', async () => {
    const samLoan = await service.request({ caller: sam, book, dueDate: '2027-01-10' });
    const beaLoan = await service.request({ caller: bea, book, dueDate: '2027-01-10' });
    await service.approve(owner, samLoan.id);
    expect(await code(service.approve(owner, beaLoan.id))).toBe(RpcErrorCode.Conflict);

    await service.handOver(owner, samLoan.id);
    await service.markReturned(owner, samLoan.id);
    expect((await service.approve(owner, beaLoan.id)).status).toBe(LoanStatus.Approved);
  });

  it('marks a handed-over loan overdue once the due date has passed', async () => {
    const loan = await service.request({ caller: sam, book, dueDate: '2026-12-22' });
    await service.approve(owner, loan.id);
    const out = await service.handOver(owner, loan.id);
    expect(out.overdue).toBe(false);

    now = new Date('2026-12-22T23:00:00Z');
    expect((await service.listForUser(sam))[0].overdue).toBe(false);
    now = new Date('2026-12-23T00:30:00Z');
    expect((await service.listForUser(sam))[0].overdue).toBe(true);
  });

  it('reports active loans and my open request for a book', async () => {
    const loan = await service.request({ caller: sam, book, dueDate: '2027-01-10' });
    expect(await service.activeForBooks(bea, [book.id])).toEqual([]);
    expect((await service.myOpenForBook(sam, book.id))?.id).toBe(loan.id);
    expect(await service.myOpenForBook(bea, book.id)).toBeNull();

    await service.approve(owner, loan.id);
    const active = await service.activeForBooks(bea, [book.id, 'junk']);
    expect(active.map((l) => l.dueDate)).toEqual(['2027-01-10']);
  });

  it("lists a borrower's books from approval until they are returned", async () => {
    const loan = await service.request({ caller: sam, book, dueDate: '2027-01-10' });
    expect(await service.activeForBorrower(bea, sam.userId)).toEqual([]);

    await service.approve(owner, loan.id);
    expect((await service.activeForBorrower(bea, sam.userId)).map((l) => l.bookId)).toEqual([book.id]);
    await service.handOver(owner, loan.id);
    expect(await service.activeForBorrower(sam, sam.userId)).toHaveLength(1);
    expect(await service.activeForBorrower({ userId: sam.userId, groupId: randomUUID() }, sam.userId)).toEqual([]);

    await service.markReturned(owner, loan.id);
    expect(await service.activeForBorrower(sam, sam.userId)).toEqual([]);
    expect(await service.activeForBorrower(sam, 'junk')).toEqual([]);
  });
});

describe('todayIn', () => {
  it('uses the configured time zone', () => {
    const instant = new Date('2026-12-20T20:00:00Z');
    expect(todayIn('UTC', instant)).toBe('2026-12-20');
    expect(todayIn('Asia/Dhaka', instant)).toBe('2026-12-21');
  });
});
