import { Inject, Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { LoanStatus, RpcErrorCode, type Caller, type LoanDto, type RequestLoanPayload, type RpcErrorBody } from '@shelf-story/contracts';
import { addDays, isIsoDate, todayIn } from './dates.js';
import type { LoanRow } from './db/schema.js';
import {
  ACTIVE_STATUSES,
  LOANS_REPOSITORY,
  OPEN_STATUSES,
  type LoanChanges,
  type LoansRepository,
} from './loans.repository.js';

export const MAX_LOAN_DAYS = 180;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface Clock {
  now(): Date;
  timeZone: string;
}
export const CLOCK = Symbol('CLOCK');

function fail(code: RpcErrorCode, message: string): never {
  throw new RpcException({ code, message } satisfies RpcErrorBody);
}

enum Actor {
  Owner = 'owner',
  Borrower = 'borrower',
}

@Injectable()
export class LoansService {
  constructor(
    @Inject(LOANS_REPOSITORY) private readonly repo: LoansRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  private today(): string {
    return todayIn(this.clock.timeZone, this.clock.now());
  }

  toDto(row: LoanRow): LoanDto {
    return {
      ...row,
      requestedAt: row.requestedAt.toISOString(),
      decidedAt: row.decidedAt?.toISOString() ?? null,
      handedOverAt: row.handedOverAt?.toISOString() ?? null,
      returnedAt: row.returnedAt?.toISOString() ?? null,
      overdue: row.status === LoanStatus.HandedOver && row.dueDate < this.today(),
    };
  }

  async request({ caller, book, dueDate, message }: RequestLoanPayload): Promise<LoanDto> {
    if (book.groupId !== caller.groupId) fail(RpcErrorCode.NotFound, 'Book not found.');
    if (book.ownerId === caller.userId) fail(RpcErrorCode.BadRequest, 'This is your own book.');
    if (!book.lendable) fail(RpcErrorCode.BadRequest, 'The owner is not lending this book.');

    const today = this.today();
    if (!isIsoDate(dueDate)) fail(RpcErrorCode.BadRequest, 'Please pick a return date.');
    if (dueDate <= today) fail(RpcErrorCode.BadRequest, 'The return date must be after today.');
    if (dueDate > addDays(today, MAX_LOAN_DAYS)) {
      fail(RpcErrorCode.BadRequest, `Please pick a return date within ${MAX_LOAN_DAYS} days.`);
    }

    const open = await this.repo.findByBooks([book.id], OPEN_STATUSES);
    if (open.some((loan) => loan.borrowerId === caller.userId)) {
      fail(RpcErrorCode.Conflict, 'You already have a request for this book.');
    }
    // Requests are allowed while the book is out; the owner sees them and can approve once it is back.

    const row = await this.repo.insert({
      groupId: caller.groupId,
      bookId: book.id,
      ownerId: book.ownerId,
      borrowerId: caller.userId,
      dueDate,
      message: message?.trim().slice(0, 500) || null,
    });
    return this.toDto(row);
  }

  approve(caller: Caller, loanId: string) {
    return this.move(caller, loanId, Actor.Owner, LoanStatus.Requested, { status: LoanStatus.Approved, decidedAt: this.clock.now() }, (loan) =>
      this.ensureBookFree(loan),
    );
  }

  decline(caller: Caller, loanId: string) {
    return this.move(caller, loanId, Actor.Owner, LoanStatus.Requested, { status: LoanStatus.Declined, decidedAt: this.clock.now() });
  }

  cancel(caller: Caller, loanId: string) {
    return this.move(caller, loanId, Actor.Borrower, LoanStatus.Requested, { status: LoanStatus.Cancelled, decidedAt: this.clock.now() });
  }

  handOver(caller: Caller, loanId: string) {
    return this.move(caller, loanId, Actor.Owner, LoanStatus.Approved, { status: LoanStatus.HandedOver, handedOverAt: this.clock.now() });
  }

  markReturned(caller: Caller, loanId: string) {
    return this.move(caller, loanId, Actor.Owner, LoanStatus.HandedOver, { status: LoanStatus.Returned, returnedAt: this.clock.now() });
  }

  async listForUser(caller: Caller): Promise<LoanDto[]> {
    const rows = await this.repo.listForUser(caller.groupId, caller.userId);
    return rows.map((row) => this.toDto(row));
  }

  async activeForBooks(caller: Caller, bookIds: string[]): Promise<LoanDto[]> {
    const ids = bookIds.filter((id) => UUID.test(id));
    const rows = await this.repo.findByBooks(ids, ACTIVE_STATUSES);
    return rows.filter((row) => row.groupId === caller.groupId).map((row) => this.toDto(row));
  }

  async activeForBorrower(caller: Caller, borrowerId: string): Promise<LoanDto[]> {
    if (!UUID.test(borrowerId)) return [];
    const rows = await this.repo.findByBorrower(caller.groupId, borrowerId, ACTIVE_STATUSES);
    return rows.map((row) => this.toDto(row));
  }

  async myOpenForBook(caller: Caller, bookId: string): Promise<LoanDto | null> {
    if (!UUID.test(bookId)) return null;
    const rows = await this.repo.findByBooks([bookId], OPEN_STATUSES);
    const mine = rows.find((row) => row.borrowerId === caller.userId);
    return mine ? this.toDto(mine) : null;
  }

  private async move(
    caller: Caller,
    loanId: string,
    actor: Actor,
    from: LoanRow['status'],
    changes: LoanChanges,
    check?: (loan: LoanRow) => Promise<void>,
  ): Promise<LoanDto> {
    const loan = UUID.test(loanId) ? await this.repo.findById(loanId) : undefined;
    if (!loan || loan.groupId !== caller.groupId) fail(RpcErrorCode.NotFound, 'Loan not found.');
    const allowedUser = actor === Actor.Owner ? loan.ownerId : loan.borrowerId;
    if (allowedUser !== caller.userId) {
      fail(RpcErrorCode.Forbidden, actor === Actor.Owner ? 'Only the owner can do that.' : 'Only the borrower can do that.');
    }
    if (loan.status !== from) fail(RpcErrorCode.Conflict, `This loan is already ${loan.status.replace('_', ' ')}.`);
    await check?.(loan);

    const updated = await this.repo.transition(loan.id, from, changes);
    if (!updated) fail(RpcErrorCode.Conflict, 'Something changed in the meantime. Refresh and try again.');
    return this.toDto(updated);
  }

  private async ensureBookFree(loan: LoanRow): Promise<void> {
    const active = await this.repo.findByBooks([loan.bookId], ACTIVE_STATUSES);
    if (active.length > 0) fail(RpcErrorCode.Conflict, 'This book is already lent out. Mark it returned first.');
  }
}
