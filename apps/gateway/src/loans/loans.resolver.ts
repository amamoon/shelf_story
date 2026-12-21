import { Inject, UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import type { ClientProxy } from '@nestjs/microservices';
import {
  AuthPatterns,
  BooksPatterns,
  LoansPatterns,
  type Caller,
  type GetBookPayload,
  type GetUserPayload,
  type ListLoansForUserPayload,
  type LoanActionPayload,
  type RequestLoanPayload,
} from '@shelf-story/contracts';
import type * as contracts from '@shelf-story/contracts';
import { CurrentUser, GqlAuthGuard } from '../auth/gql-auth.guard.js';
import type { RequestUser } from '../auth/jwt.strategy.js';
import { Book, Member } from '../books/books.models.js';
import { send } from '../common/rpc.js';
import { AUTH_SERVICE, BOOKS_SERVICE, LOANS_SERVICE } from '../common/services.js';
import { Loan, RequestLoanInput } from './loans.models.js';

const caller = (user: RequestUser): Caller => ({ userId: user.userId, groupId: user.groupId });

@Resolver(() => Loan)
@UseGuards(GqlAuthGuard)
export class LoansResolver {
  constructor(
    @Inject(LOANS_SERVICE) private readonly loans: ClientProxy,
    @Inject(BOOKS_SERVICE) private readonly books: ClientProxy,
    @Inject(AUTH_SERVICE) private readonly auth: ClientProxy,
  ) {}

  @Query(() => [Loan], { description: 'Loans where you are the owner or the borrower, newest first.' })
  myLoans(@CurrentUser() user: RequestUser) {
    return send<contracts.Loan[], ListLoansForUserPayload>(this.loans, LoansPatterns.listForUser, { caller: caller(user) });
  }

  @Mutation(() => Loan, { description: 'Ask to borrow a book, proposing a return date.' })
  async requestLoan(@CurrentUser() user: RequestUser, @Args('input') input: RequestLoanInput) {
    const book = await send<contracts.Book, GetBookPayload>(this.books, BooksPatterns.get, {
      caller: caller(user),
      bookId: input.bookId,
    });
    return send<contracts.Loan, RequestLoanPayload>(this.loans, LoansPatterns.request, {
      caller: caller(user),
      book: { id: book.id, ownerId: book.ownerId, groupId: book.groupId, lendable: book.lendable },
      dueDate: input.dueDate,
      message: input.message,
    });
  }

  @Mutation(() => Loan, { description: 'Owner accepts a request and its return date.' })
  approveLoan(@CurrentUser() user: RequestUser, @Args('id', { type: () => ID }) id: string) {
    return this.act(LoansPatterns.approve, user, id);
  }

  @Mutation(() => Loan, { description: 'Owner says no to a request.' })
  declineLoan(@CurrentUser() user: RequestUser, @Args('id', { type: () => ID }) id: string) {
    return this.act(LoansPatterns.decline, user, id);
  }

  @Mutation(() => Loan, { description: 'Borrower withdraws a request.' })
  cancelLoan(@CurrentUser() user: RequestUser, @Args('id', { type: () => ID }) id: string) {
    return this.act(LoansPatterns.cancel, user, id);
  }

  @Mutation(() => Loan, { description: 'Owner gave the book to the borrower.' })
  markHandedOver(@CurrentUser() user: RequestUser, @Args('id', { type: () => ID }) id: string) {
    return this.act(LoansPatterns.handOver, user, id);
  }

  @Mutation(() => Loan, { description: 'Owner has the book back.' })
  markReturned(@CurrentUser() user: RequestUser, @Args('id', { type: () => ID }) id: string) {
    return this.act(LoansPatterns.markReturned, user, id);
  }

  @ResolveField(() => Book, { nullable: true, description: 'Null if the owner has since removed the book.' })
  async book(@Parent() loan: Loan, @CurrentUser() user: RequestUser): Promise<contracts.Book | null> {
    return send<contracts.Book, GetBookPayload>(this.books, BooksPatterns.get, {
      caller: caller(user),
      bookId: loan.bookId,
    }).catch(() => null);
  }

  @ResolveField(() => Member)
  owner(@Parent() loan: Loan) {
    return this.member(loan.ownerId);
  }

  @ResolveField(() => Member)
  borrower(@Parent() loan: Loan) {
    return this.member(loan.borrowerId);
  }

  @ResolveField(() => Boolean, { description: 'True when the signed-in user owns the book.' })
  iAmOwner(@Parent() loan: Loan, @CurrentUser() user: RequestUser) {
    return loan.ownerId === user.userId;
  }

  private act(pattern: { cmd: string }, user: RequestUser, loanId: string) {
    return send<contracts.Loan, LoanActionPayload>(this.loans, pattern, { caller: caller(user), loanId });
  }

  private async member(userId: string): Promise<Member> {
    const u = await send<contracts.User, GetUserPayload>(this.auth, AuthPatterns.getUser, { userId });
    return { id: u.id, name: u.name };
  }
}
