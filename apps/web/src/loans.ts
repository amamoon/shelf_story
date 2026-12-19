import type { Book, Member } from './books';

export type LoanStatus = 'requested' | 'approved' | 'declined' | 'cancelled' | 'handed_over' | 'returned';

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
  requested: 'Requested',
  approved: 'Approved, waiting for hand-over',
  declined: 'Declined',
  cancelled: 'Cancelled',
  handed_over: 'Borrowed',
  returned: 'Returned',
};
