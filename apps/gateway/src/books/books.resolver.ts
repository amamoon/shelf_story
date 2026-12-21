import { Inject, UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import type { ClientProxy } from '@nestjs/microservices';
import {
  AuthPatterns,
  BooksPatterns,
  LoansPatterns,
  type ActiveLoansForBooksPayload,
  type ActiveLoansForBorrowerPayload,
  type MyOpenLoanForBookPayload,
  type Caller,
  type CreateBookPayload,
  type GetBookPayload,
  type GetUserPayload,
  type ListBooksByOwnerPayload,
  type ListMembersPayload,
  type LookupIsbnPayload,
  type RemoveBookPayload,
  type UpdateBookPayload,
} from '@shelf-story/contracts';
import type * as contracts from '@shelf-story/contracts';
import { GraphQLError } from 'graphql';
import { CurrentUser, GqlAuthGuard } from '../auth/gql-auth.guard.js';
import type { RequestUser } from '../auth/jwt.strategy.js';
import { send } from '../common/rpc.js';
import { AUTH_SERVICE, BOOKS_SERVICE, LOANS_SERVICE } from '../common/services.js';
import { Loan } from '../loans/loans.models.js';
import { AddBookInput, Book, IsbnLookup, Member, UpdateBookInput } from './books.models.js';

const caller = (user: RequestUser): Caller => ({ userId: user.userId, groupId: user.groupId });
const toMember = (user: contracts.User): Member => ({ id: user.id, name: user.name });

@Resolver(() => Book)
@UseGuards(GqlAuthGuard)
export class BooksResolver {
  constructor(
    @Inject(BOOKS_SERVICE) private readonly books: ClientProxy,
    @Inject(AUTH_SERVICE) private readonly auth: ClientProxy,
    @Inject(LOANS_SERVICE) private readonly loans: ClientProxy,
  ) {}

  private async withLoanInfo(user: RequestUser, books: contracts.Book[]): Promise<Book[]> {
    const active = await send<contracts.Loan[], ActiveLoansForBooksPayload>(this.loans, LoansPatterns.activeForBooks, {
      caller: caller(user),
      bookIds: books.map((b) => b.id),
    });
    const loanByBook = new Map(active.map((loan) => [loan.bookId, loan]));
    return books.map((b) => {
      const loan = loanByBook.get(b.id);
      return { ...b, onLoanUntil: loan?.dueDate, borrowerId: loan?.borrowerId };
    });
  }

  private async borrowedBy(user: RequestUser, borrowerId: string): Promise<Book[]> {
    const loans = await send<contracts.Loan[], ActiveLoansForBorrowerPayload>(this.loans, LoansPatterns.activeForBorrower, {
      caller: caller(user),
      borrowerId,
    });
    const books = await Promise.all(
      loans.map((loan) =>
        send<contracts.Book, GetBookPayload>(this.books, BooksPatterns.get, { caller: caller(user), bookId: loan.bookId }).then(
          (book): Book => ({ ...book, onLoanUntil: loan.dueDate, borrowerId, onBorrowersShelf: true }),
          () => null,
        ),
      ),
    );
    return books.filter((book) => book !== null);
  }

  @Query(() => [Member], { description: 'Everyone in your group, including you.' })
  async members(@CurrentUser() user: RequestUser): Promise<Member[]> {
    const users = await send<contracts.User[], ListMembersPayload>(this.auth, AuthPatterns.listMembers, {
      groupId: user.groupId,
    });
    return users.map(toMember);
  }

  @Query(() => [Book])
  myShelf(@CurrentUser() user: RequestUser) {
    return this.shelf(user, user.userId);
  }

  @Query(() => [Book], { description: "A group member's books." })
  async shelf(@CurrentUser() user: RequestUser, @Args('ownerId', { type: () => ID }) ownerId: string) {
    const [owned, borrowed] = await Promise.all([
      send<contracts.Book[], ListBooksByOwnerPayload>(this.books, BooksPatterns.listByOwner, { caller: caller(user), ownerId }),
      this.borrowedBy(user, ownerId),
    ]);
    return [...(await this.withLoanInfo(user, owned)), ...borrowed];
  }

  @Query(() => Book)
  async book(@CurrentUser() user: RequestUser, @Args('id', { type: () => ID }) id: string) {
    const book = await send<contracts.Book, GetBookPayload>(this.books, BooksPatterns.get, { caller: caller(user), bookId: id });
    const [withInfo] = await this.withLoanInfo(user, [book]);
    return withInfo;
  }

  @Query(() => IsbnLookup, { nullable: true, description: 'Details for an ISBN, or null if none were found.' })
  lookupIsbn(@Args('isbn') isbn: string) {
    return send<contracts.IsbnLookup | null, LookupIsbnPayload>(this.books, BooksPatterns.lookupIsbn, { isbn });
  }

  @Mutation(() => Book)
  addBook(@CurrentUser() user: RequestUser, @Args('input') input: AddBookInput) {
    return send<contracts.Book, CreateBookPayload>(this.books, BooksPatterns.create, { caller: caller(user), ...input });
  }

  @Mutation(() => Book)
  updateBook(
    @CurrentUser() user: RequestUser,
    @Args('id', { type: () => ID }) id: string,
    @Args('input') input: UpdateBookInput,
  ) {
    return send<contracts.Book, UpdateBookPayload>(this.books, BooksPatterns.update, {
      caller: caller(user),
      bookId: id,
      changes: input,
    });
  }

  @Mutation(() => Boolean)
  async removeBook(@CurrentUser() user: RequestUser, @Args('id', { type: () => ID }) id: string) {
    const active = await send<contracts.Loan[], ActiveLoansForBooksPayload>(this.loans, LoansPatterns.activeForBooks, {
      caller: caller(user),
      bookIds: [id],
    });
    if (active.length > 0) {
      throw new GraphQLError('This book is lent out or promised to someone. Finish that loan first.', {
        extensions: { code: 'CONFLICT' },
      });
    }
    return send<boolean, RemoveBookPayload>(this.books, BooksPatterns.remove, { caller: caller(user), bookId: id });
  }

  @ResolveField(() => Member)
  async owner(@Parent() book: Book): Promise<Member> {
    return toMember(await send<contracts.User, GetUserPayload>(this.auth, AuthPatterns.getUser, { userId: book.ownerId }));
  }

  @ResolveField(() => Member, { nullable: true, description: 'Who has this book, or has been promised it, if it is lent out.' })
  async borrower(@Parent() book: Book): Promise<Member | null> {
    if (!book.borrowerId) return null;
    return toMember(await send<contracts.User, GetUserPayload>(this.auth, AuthPatterns.getUser, { userId: book.borrowerId }));
  }

  @ResolveField(() => Boolean, {
    description: "True when the book is listed on a shelf because that shelf's owner is borrowing it, not because they own it.",
  })
  borrowed(@Parent() book: Book): boolean {
    return book.onBorrowersShelf ?? false;
  }

  @ResolveField(() => Loan, { nullable: true, description: 'Your own open request or loan for this book, if any.' })
  myLoan(@Parent() book: Book, @CurrentUser() user: RequestUser) {
    return send<contracts.Loan | null, MyOpenLoanForBookPayload>(this.loans, LoansPatterns.myOpenForBook, {
      caller: caller(user),
      bookId: book.id,
    });
  }

  @ResolveField(() => Boolean, { description: 'True when the signed-in user owns this book.' })
  isMine(@Parent() book: Book, @CurrentUser() user: RequestUser): boolean {
    return book.ownerId === user.userId;
  }
}
