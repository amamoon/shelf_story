import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq } from 'drizzle-orm';
import { DATABASE, type BooksDatabase } from './db/database.js';
import { books, type BookRow, type NewBookRow } from './db/schema.js';

export type BookChanges = Partial<Pick<BookRow, 'title' | 'authors' | 'note' | 'lendable'>>;

/** Storage the books service needs. Unit tests use an in-memory version. */
export interface BooksRepository {
  insert(book: NewBookRow): Promise<BookRow>;
  findById(id: string): Promise<BookRow | undefined>;
  listByOwner(groupId: string, ownerId: string): Promise<BookRow[]>;
  update(id: string, changes: BookChanges): Promise<BookRow>;
  remove(id: string): Promise<void>;
}

export const BOOKS_REPOSITORY = Symbol('BOOKS_REPOSITORY');

@Injectable()
export class DrizzleBooksRepository implements BooksRepository {
  constructor(@Inject(DATABASE) private readonly db: BooksDatabase) {}

  async insert(book: NewBookRow) {
    const [row] = await this.db.insert(books).values(book).returning();
    return row;
  }

  async findById(id: string) {
    return this.db.query.books.findFirst({ where: eq(books.id, id) });
  }

  async listByOwner(groupId: string, ownerId: string) {
    return this.db.query.books.findMany({
      where: and(eq(books.groupId, groupId), eq(books.ownerId, ownerId)),
      orderBy: asc(books.title),
    });
  }

  async update(id: string, changes: BookChanges) {
    const [row] = await this.db.update(books).set(changes).where(eq(books.id, id)).returning();
    return row;
  }

  async remove(id: string) {
    await this.db.delete(books).where(eq(books.id, id));
  }
}
