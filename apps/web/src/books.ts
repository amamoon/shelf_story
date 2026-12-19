export interface Book {
  id: string;
  ownerId: string;
  isbn: string | null;
  title: string;
  authors: string;
  coverUrl: string | null;
  note: string | null;
  lendable: boolean;
}

export const BOOK_FIELDS = 'id ownerId isbn title authors coverUrl note lendable';

export interface Member {
  id: string;
  name: string;
}
