export interface Book {
  id: string;
  ownerId: string;
  isbn: string | null;
  title: string;
  authors: string;
  coverUrl: string | null;
  note: string | null;
  lendable: boolean;
  /** YYYY-MM-DD if lent out or promised to someone. */
  onLoanUntil: string | null;
}

export const BOOK_FIELDS = 'id ownerId isbn title authors coverUrl note lendable onLoanUntil';

export interface Member {
  id: string;
  name: string;
}
