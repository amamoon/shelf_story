import type { Caller } from './books.js';

export const LoansPatterns = {
  request: { cmd: 'loans.request' },
  approve: { cmd: 'loans.approve' },
  decline: { cmd: 'loans.decline' },
  cancel: { cmd: 'loans.cancel' },
  handOver: { cmd: 'loans.handOver' },
  markReturned: { cmd: 'loans.markReturned' },
  listForUser: { cmd: 'loans.listForUser' },
  activeForBooks: { cmd: 'loans.activeForBooks' },
  myOpenForBook: { cmd: 'loans.myOpenForBook' },
  activeForBorrower: { cmd: 'loans.activeForBorrower' },
};

/**
 * requested -> approved -> handed_over -> returned
 * requested -> declined (by owner) | cancelled (by borrower)
 */
export enum LoanStatus {
  Requested = 'requested',
  Approved = 'approved',
  Declined = 'declined',
  Cancelled = 'cancelled',
  HandedOver = 'handed_over',
  Returned = 'returned',
}

export interface LoanDto {
  id: string;
  groupId: string;
  bookId: string;
  ownerId: string;
  borrowerId: string;
  status: LoanStatus;
  dueDate: string;
  message: string | null;
  requestedAt: string;
  decidedAt: string | null;
  handedOverAt: string | null;
  returnedAt: string | null;
  overdue: boolean;
}

export interface RequestLoanPayload {
  caller: Caller;
  book: { id: string; ownerId: string; groupId: string; lendable: boolean };
  dueDate: string;
  message?: string;
}

export interface LoanActionPayload {
  caller: Caller;
  loanId: string;
}

export interface ListLoansForUserPayload {
  caller: Caller;
}

export interface ActiveLoansForBooksPayload {
  caller: Caller;
  bookIds: string[];
}

export interface MyOpenLoanForBookPayload {
  caller: Caller;
  bookId: string;
}

export interface ActiveLoansForBorrowerPayload {
  caller: Caller;
  borrowerId: string;
}
