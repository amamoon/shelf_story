import type { Book, Member } from './books';

export enum LoanStatus {
  Requested = 'requested',
  Approved = 'approved',
  Declined = 'declined',
  Cancelled = 'cancelled',
  HandedOver = 'handed_over',
  Returned = 'returned',
}

export interface Loan {
  id: string;
  status: LoanStatus;
  dueDate: string;
  message: string | null;
  requestedAt: string;
  overdue: boolean;
  iAmOwner: boolean;
  book: Pick<Book, 'id' | 'title' | 'coverUrl'> | null;
  owner: Member;
  borrower: Member;
}

export const LOAN_FIELDS =
  'id status dueDate message requestedAt overdue iAmOwner book { id title coverUrl } owner { id name } borrower { id name }';

export const STATUS_LABEL: Record<LoanStatus, string> = {
  [LoanStatus.Requested]: 'Requested',
  [LoanStatus.Approved]: 'Approved, waiting for hand-over',
  [LoanStatus.Declined]: 'Declined',
  [LoanStatus.Cancelled]: 'Cancelled',
  [LoanStatus.HandedOver]: 'Borrowed',
  [LoanStatus.Returned]: 'Returned',
};
