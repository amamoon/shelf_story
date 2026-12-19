import { Field, ID, InputType, ObjectType, registerEnumType } from '@nestjs/graphql';
import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export enum Role {
  admin = 'admin',
  member = 'member',
}
registerEnumType(Role, { name: 'Role' });

@ObjectType()
export class User {
  @Field(() => ID) id: string;
  @Field(() => ID) groupId: string;
  @Field() email: string;
  @Field() name: string;
  @Field(() => Role) role: Role;
  @Field() createdAt: string;
}

@ObjectType()
export class AuthPayload {
  @Field() token: string;
  @Field(() => User) user: User;
}

@ObjectType()
export class Invite {
  @Field() token: string;
  @Field({ description: 'Link to send to the person you are inviting.' }) url: string;
  @Field() expiresAt: string;
}

@ObjectType()
export class InvitePreview {
  @Field() valid: boolean;
  @Field(() => String, { nullable: true }) groupName: string | null;
}

@InputType()
export class LoginInput {
  @Field() @IsEmail() email: string;
  @Field() @IsString() @IsNotEmpty() password: string;
}

@InputType()
export class RegisterInput {
  @Field() @IsString() @IsNotEmpty() inviteToken: string;
  @Field() @IsString() @IsNotEmpty() @MaxLength(80) name: string;
  @Field() @IsEmail() email: string;
  @Field() @IsString() @MinLength(8) @MaxLength(200) password: string;
}
