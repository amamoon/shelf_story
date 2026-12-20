import { sql } from 'drizzle-orm';
import { date, index, pgSchema, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

/** The loans service owns every table in the `loans` Postgres schema and nothing outside it. */
export const loansSchema = pgSchema('loans');

export const loanStatus = loansSchema.enum('loan_status', [
  'requested',
  'approved',
  'declined',
  'cancelled',
  'handed_over',
  'returned',
]);

/**
 * One borrow request and everything that happens to it.
 * book_id, owner_id and borrower_id point into other services, so there are no foreign keys.
 */
export const loans = loansSchema.table(
  'loans',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    groupId: uuid('group_id').notNull(),
    bookId: uuid('book_id').notNull(),
    ownerId: uuid('owner_id').notNull(),
    borrowerId: uuid('borrower_id').notNull(),
    status: loanStatus('status').notNull().default('requested'),
    dueDate: date('due_date', { mode: 'string' }).notNull(),
    message: text('message'),
    requestedAt: timestamp('requested_at', { withTimezone: true }).notNull().defaultNow(),
    decidedAt: timestamp('decided_at', { withTimezone: true }),
    handedOverAt: timestamp('handed_over_at', { withTimezone: true }),
    returnedAt: timestamp('returned_at', { withTimezone: true }),
  },
  (table) => [
    index('loans_book_idx').on(table.bookId),
    index('loans_owner_idx').on(table.ownerId),
    index('loans_borrower_idx').on(table.borrowerId),
    // A copy can only be lent to one person at a time, even if two approvals race.
    uniqueIndex('loans_one_active_per_book')
      .on(table.bookId)
      .where(sql`${table.status} in ('approved', 'handed_over')`),
  ],
);

export type LoanRow = typeof loans.$inferSelect;
export type NewLoanRow = typeof loans.$inferInsert;
