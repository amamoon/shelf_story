import { Field, ID, InputType, ObjectType, registerEnumType } from '@nestjs/graphql';
import { IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

export enum LoanStatus {
  requested = 'requested',
  approved = 'approved',
  declined = 'declined',
  cancelled = 'cancelled',
  handed_over = 'handed_over',
  returned = 'returned',
}
registerEnumType(LoanStatus, { name: 'LoanStatus' });

@ObjectType()
export class Loan {
  @Field(() => ID) id: string;
  @Field(() => ID) bookId: string;
  @Field(() => ID) ownerId: string;
  @Field(() => ID) borrowerId: string;
  @Field(() => LoanStatus) status: LoanStatus;
  @Field({ description: 'YYYY-MM-DD' }) dueDate: string;
  @Field(() => String, { nullable: true }) message: string | null;
  @Field() requestedAt: string;
  @Field(() => String, { nullable: true }) decidedAt: string | null;
  @Field(() => String, { nullable: true }) handedOverAt: string | null;
  @Field(() => String, { nullable: true }) returnedAt: string | null;
  @Field({ description: 'The book is with the borrower and the due date has passed.' }) overdue: boolean;
}

@InputType()
export class RequestLoanInput {
  @Field(() => ID) @IsUUID() bookId: string;
  @Field({ description: 'Proposed return date, YYYY-MM-DD.' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Please pick a return date.' })
  dueDate: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(500) message?: string | null;
}
