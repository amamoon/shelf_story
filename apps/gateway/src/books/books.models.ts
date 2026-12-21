import { Field, ID, InputType, ObjectType } from '@nestjs/graphql';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

@ObjectType()
export class Member {
  @Field(() => ID) id: string;
  @Field() name: string;
}

@ObjectType()
export class Book {
  @Field(() => ID) id: string;
  @Field(() => ID) ownerId: string;
  @Field(() => String, { nullable: true }) isbn: string | null;
  @Field() title: string;
  @Field() authors: string;
  @Field(() => String, { nullable: true }) coverUrl: string | null;
  @Field(() => String, { nullable: true }) note: string | null;
  @Field() lendable: boolean;
  @Field() createdAt: string;
  @Field(() => String, {
    nullable: true,
    description: 'Return date (YYYY-MM-DD) if the book is currently lent out or promised to someone.',
  })
  onLoanUntil?: string;
  borrowerId?: string;
  onBorrowersShelf?: boolean;
}

@ObjectType()
export class IsbnLookup {
  @Field() isbn: string;
  @Field() title: string;
  @Field() authors: string;
  @Field(() => String, { nullable: true }) coverUrl: string | null;
}

@InputType()
export class AddBookInput {
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(20) isbn?: string;
  @Field() @IsString() @MaxLength(300) title: string;
  @Field({ defaultValue: '' }) @IsString() @MaxLength(300) authors: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(500) coverUrl?: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(1000) note?: string;
  @Field({ defaultValue: true }) @IsBoolean() lendable: boolean;
}

@InputType()
export class UpdateBookInput {
  @Field({ nullable: true }) @IsOptional() @IsString() @MaxLength(300) title?: string;
  @Field({ nullable: true }) @IsOptional() @IsString() @MaxLength(300) authors?: string;
  @Field(() => String, { nullable: true }) @IsOptional() @IsString() @MaxLength(1000) note?: string;
  @Field({ nullable: true }) @IsOptional() @IsBoolean() lendable?: boolean;
}
