export interface Book {
  id: string;
  ownerId: string;
  isbn: string | null;
  title: string;
  authors: string;
  coverUrl: string | null;
  note: string | null;
  lendable: boolean;
  onLoanUntil: string | null;
  borrowed: boolean;
  owner: Member;
  borrower: Member | null;
}

export const BOOK_FIELDS = 'id ownerId isbn title authors coverUrl note lendable onLoanUntil borrowed owner { id name } borrower { id name }';

export interface Member {
  id: string;
  name: string;
}
