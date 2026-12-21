import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, inArray, or } from 'drizzle-orm';
import { LoanStatus } from '@shelf-story/contracts';
import { DATABASE, type LoansDatabase } from './db/database.js';
import { loans, type LoanRow, type NewLoanRow } from './db/schema.js';

export const ACTIVE_STATUSES = [LoanStatus.Approved, LoanStatus.HandedOver];
export const OPEN_STATUSES = [LoanStatus.Requested, LoanStatus.Approved, LoanStatus.HandedOver];

export type LoanChanges = Partial<Pick<LoanRow, 'status' | 'decidedAt' | 'handedOverAt' | 'returnedAt'>>;

export interface LoansRepository {
  insert(loan: NewLoanRow): Promise<LoanRow>;
  findById(id: string): Promise<LoanRow | undefined>;
  /**
   * Updates the loan only if it is still in `fromStatus`, so two clicks cannot both win.
   * Returns undefined if the status had already moved on, or if approving would break
   * the one-active-loan-per-book rule.
   */
  transition(id: string, fromStatus: LoanRow['status'], changes: LoanChanges): Promise<LoanRow | undefined>;
  listForUser(groupId: string, userId: string): Promise<LoanRow[]>;
  findByBooks(bookIds: string[], statuses: readonly LoanRow['status'][]): Promise<LoanRow[]>;
  findByBorrower(groupId: string, borrowerId: string, statuses: readonly LoanRow['status'][]): Promise<LoanRow[]>;
}

export const LOANS_REPOSITORY = Symbol('LOANS_REPOSITORY');

const UNIQUE_VIOLATION = '23505';

@Injectable()
export class DrizzleLoansRepository implements LoansRepository {
  constructor(@Inject(DATABASE) private readonly db: LoansDatabase) {}

  async insert(loan: NewLoanRow) {
    const [row] = await this.db.insert(loans).values(loan).returning();
    return row;
  }

  async findById(id: string) {
    return this.db.query.loans.findFirst({ where: eq(loans.id, id) });
  }

  async transition(id: string, fromStatus: LoanRow['status'], changes: LoanChanges) {
    try {
      const [row] = await this.db
        .update(loans)
        .set(changes)
        .where(and(eq(loans.id, id), eq(loans.status, fromStatus)))
        .returning();
      return row;
    } catch (error) {
      if ((error as { cause?: { code?: string }; code?: string }).cause?.code === UNIQUE_VIOLATION) return undefined;
      if ((error as { code?: string }).code === UNIQUE_VIOLATION) return undefined;
      throw error;
    }
  }

  async listForUser(groupId: string, userId: string) {
    return this.db.query.loans.findMany({
      where: and(eq(loans.groupId, groupId), or(eq(loans.ownerId, userId), eq(loans.borrowerId, userId))),
      orderBy: desc(loans.requestedAt),
    });
  }

  async findByBooks(bookIds: string[], statuses: readonly LoanRow['status'][]) {
    if (bookIds.length === 0) return [];
    return this.db.query.loans.findMany({
      where: and(inArray(loans.bookId, bookIds), inArray(loans.status, [...statuses])),
      orderBy: desc(loans.requestedAt),
    });
  }

  async findByBorrower(groupId: string, borrowerId: string, statuses: readonly LoanRow['status'][]) {
    return this.db.query.loans.findMany({
      where: and(eq(loans.groupId, groupId), eq(loans.borrowerId, borrowerId), inArray(loans.status, [...statuses])),
      orderBy: desc(loans.decidedAt),
    });
  }
}
