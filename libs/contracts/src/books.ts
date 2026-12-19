/** Messages the books service answers over NestJS TCP transport. */
export const BooksPatterns = {
  lookupIsbn: { cmd: 'books.lookupIsbn' },
  create: { cmd: 'books.create' },
  update: { cmd: 'books.update' },
  remove: { cmd: 'books.remove' },
  listByOwner: { cmd: 'books.listByOwner' },
  get: { cmd: 'books.get' },
} as const;

export interface BookDto {
  id: string;
  groupId: string;
  ownerId: string;
  isbn: string | null;
  title: string;
  authors: string;
  coverUrl: string | null;
  note: string | null;
  lendable: boolean;
  createdAt: string;
}

/** Details found for an ISBN, used to pre-fill the add-book form. */
export interface IsbnLookupDto {
  isbn: string;
  title: string;
  authors: string;
  coverUrl: string | null;
}

export interface LookupIsbnPayload {
  isbn: string;
}

/** Who is asking. Every books message is scoped to the caller's group. */
export interface Caller {
  userId: string;
  groupId: string;
}

export interface CreateBookPayload {
  caller: Caller;
  isbn?: string | null;
  title: string;
  authors: string;
  coverUrl?: string | null;
  note?: string | null;
  lendable?: boolean;
}

export interface UpdateBookPayload {
  caller: Caller;
  bookId: string;
  changes: {
    title?: string;
    authors?: string;
    note?: string | null;
    lendable?: boolean;
  };
}

export interface RemoveBookPayload {
  caller: Caller;
  bookId: string;
}

export interface ListBooksByOwnerPayload {
  caller: Caller;
  ownerId: string;
}

export interface GetBookPayload {
  caller: Caller;
  bookId: string;
}
