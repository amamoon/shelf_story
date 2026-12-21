import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  LoansPatterns,
  type ActiveLoansForBooksPayload,
  type ActiveLoansForBorrowerPayload,
  type ListLoansForUserPayload,
  type LoanActionPayload,
  type MyOpenLoanForBookPayload,
  type RequestLoanPayload,
} from '@shelf-story/contracts';
import { LoansService } from './loans.service.js';

@Controller()
export class LoansController {
  constructor(private readonly loans: LoansService) {}

  @MessagePattern(LoansPatterns.request)
  request(@Payload() payload: RequestLoanPayload) {
    return this.loans.request(payload);
  }

  @MessagePattern(LoansPatterns.approve)
  approve(@Payload() { caller, loanId }: LoanActionPayload) {
    return this.loans.approve(caller, loanId);
  }

  @MessagePattern(LoansPatterns.decline)
  decline(@Payload() { caller, loanId }: LoanActionPayload) {
    return this.loans.decline(caller, loanId);
  }

  @MessagePattern(LoansPatterns.cancel)
  cancel(@Payload() { caller, loanId }: LoanActionPayload) {
    return this.loans.cancel(caller, loanId);
  }

  @MessagePattern(LoansPatterns.handOver)
  handOver(@Payload() { caller, loanId }: LoanActionPayload) {
    return this.loans.handOver(caller, loanId);
  }

  @MessagePattern(LoansPatterns.markReturned)
  markReturned(@Payload() { caller, loanId }: LoanActionPayload) {
    return this.loans.markReturned(caller, loanId);
  }

  @MessagePattern(LoansPatterns.listForUser)
  listForUser(@Payload() { caller }: ListLoansForUserPayload) {
    return this.loans.listForUser(caller);
  }

  @MessagePattern(LoansPatterns.activeForBooks)
  activeForBooks(@Payload() { caller, bookIds }: ActiveLoansForBooksPayload) {
    return this.loans.activeForBooks(caller, bookIds);
  }

  @MessagePattern(LoansPatterns.myOpenForBook)
  myOpenForBook(@Payload() { caller, bookId }: MyOpenLoanForBookPayload) {
    return this.loans.myOpenForBook(caller, bookId);
  }

  @MessagePattern(LoansPatterns.activeForBorrower)
  activeForBorrower(@Payload() { caller, borrowerId }: ActiveLoansForBorrowerPayload) {
    return this.loans.activeForBorrower(caller, borrowerId);
  }
}
