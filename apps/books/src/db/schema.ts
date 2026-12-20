import { boolean, index, pgSchema, text, timestamp, uuid } from 'drizzle-orm/pg-core';

/** The books service owns every table in the `books` Postgres schema and nothing outside it. */
export const booksSchema = pgSchema('books');

/**
 * One physical copy on someone's shelf. A "shelf" is all the books with the same owner.
 * owner_id and group_id point at auth.users / auth.groups, but there is no foreign key
 * across services; the gateway only ever passes ids it got from a verified token.
 */
export const books = booksSchema.table(
  'books',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    groupId: uuid('group_id').notNull(),
    ownerId: uuid('owner_id').notNull(),
    isbn: text('isbn'),
    title: text('title').notNull(),
    authors: text('authors').notNull().default(''),
    coverUrl: text('cover_url'),
    note: text('note'),
    lendable: boolean('lendable').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('books_group_owner_idx').on(table.groupId, table.ownerId)],
);

export type BookRow = typeof books.$inferSelect;
export type NewBookRow = typeof books.$inferInsert;
