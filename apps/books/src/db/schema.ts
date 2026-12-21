import { boolean, index, pgSchema, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const booksSchema = pgSchema('books');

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
