import { randomUUID } from 'node:crypto';
import { RpcException } from '@nestjs/microservices';
import { RpcErrorCode, type Caller } from '@shelf-story/contracts';
import { beforeEach, describe, expect, it } from 'vitest';
import type { BookChanges, BooksRepository } from './books.repository.js';
import { BooksService } from './books.service.js';
import type { BookRow, NewBookRow } from './db/schema.js';
import type { IsbnLookupClient } from './isbn.js';

class InMemoryBooksRepository implements BooksRepository {
  rows: BookRow[] = [];
  async insert(book: NewBookRow) {
    const row: BookRow = {
      id: randomUUID(),
      isbn: null,
      authors: '',
      coverUrl: null,
      note: null,
      lendable: true,
      createdAt: new Date(),
      ...book,
    } as BookRow;
    this.rows.push(row);
    return row;
  }
  async findById(id: string) {
    return this.rows.find((r) => r.id === id);
  }
  async listByOwner(groupId: string, ownerId: string) {
    return this.rows
      .filter((r) => r.groupId === groupId && r.ownerId === ownerId)
      .sort((a, b) => a.title.localeCompare(b.title));
  }
  async update(id: string, changes: BookChanges) {
    const row = this.rows.find((r) => r.id === id)!;
    Object.assign(row, changes);
    return row;
  }
  async remove(id: string) {
    this.rows = this.rows.filter((r) => r.id !== id);
  }
}

async function rpcCode(promise: Promise<unknown>) {
  const error = await promise.then(
    () => undefined,
    (e: unknown) => e,
  );
  return error instanceof RpcException ? (error.getError() as { code: string }).code : error;
}

describe('BooksService', () => {
  const groupId = randomUUID();
  const me: Caller = { userId: randomUUID(), groupId };
  const friend: Caller = { userId: randomUUID(), groupId };
  const stranger: Caller = { userId: randomUUID(), groupId: randomUUID() };
  let repo: InMemoryBooksRepository;
  let lookup: IsbnLookupClient;
  let service: BooksService;

  beforeEach(() => {
    repo = new InMemoryBooksRepository();
    lookup = { lookup: async (isbn) => ({ isbn, title: 'Found', authors: 'A', coverUrl: null }) };
    service = new BooksService(repo, lookup);
  });

  it('adds a book to my shelf, trimmed and lendable by default', async () => {
    const book = await service.create({ caller: me, title: '  Dune ', authors: 'Frank Herbert', isbn: '978-0-441-17271-9' });
    expect(book).toMatchObject({ ownerId: me.userId, groupId, title: 'Dune', isbn: '9780441172719', lendable: true });
  });

  it('rejects an empty title or an invalid ISBN', async () => {
    expect(await rpcCode(service.create({ caller: me, title: '  ', authors: '' }))).toBe(RpcErrorCode.BadRequest);
    expect(await rpcCode(service.create({ caller: me, title: 'X', authors: '', isbn: '123' }))).toBe(RpcErrorCode.BadRequest);
  });

  it('drops cover URLs that are not https', async () => {
    const book = await service.create({ caller: me, title: 'X', authors: '', coverUrl: 'javascript:alert(1)' });
    expect(book.coverUrl).toBeNull();
  });

  it("lists a friend's shelf in the same group, but nothing across groups", async () => {
    await service.create({ caller: friend, title: 'B', authors: '' });
    await service.create({ caller: friend, title: 'A', authors: '' });
    expect((await service.listByOwner(me, friend.userId)).map((b) => b.title)).toEqual(['A', 'B']);
    expect(await service.listByOwner(stranger, friend.userId)).toEqual([]);
  });

  it('only lets the owner edit or remove a book', async () => {
    const book = await service.create({ caller: me, title: 'Dune', authors: '' });
    expect(await rpcCode(service.update({ caller: friend, bookId: book.id, changes: { lendable: false } }))).toBe(RpcErrorCode.Forbidden);
    expect(await rpcCode(service.remove(friend, book.id))).toBe(RpcErrorCode.Forbidden);
    expect(await rpcCode(service.get(stranger, book.id))).toBe(RpcErrorCode.NotFound);

    const updated = await service.update({ caller: me, bookId: book.id, changes: { lendable: false, note: ' Signed copy ' } });
    expect(updated).toMatchObject({ lendable: false, note: 'Signed copy' });
    await service.remove(me, book.id);
    expect(await rpcCode(service.get(me, book.id))).toBe(RpcErrorCode.NotFound);
  });

  it('treats a malformed id as not found', async () => {
    expect(await rpcCode(service.get(me, 'not-a-uuid'))).toBe(RpcErrorCode.NotFound);
  });

  it('looks up a valid ISBN and returns null if the lookup service is down', async () => {
    expect(await service.lookupIsbn('9780441172719')).toMatchObject({ title: 'Found' });
    lookup.lookup = async () => {
      throw new Error('timeout');
    };
    expect(await service.lookupIsbn('9780441172719')).toBeNull();
    expect(await rpcCode(service.lookupIsbn('nope'))).toBe(RpcErrorCode.BadRequest);
  });
});
