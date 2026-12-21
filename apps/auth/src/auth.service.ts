import { randomBytes } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { RpcException } from '@nestjs/microservices';
import type {
  AuthResult,
  AuthTokenClaims,
  InviteDto,
  InvitePreviewDto,
  LoginPayload,
  RegisterPayload,
  RpcErrorBody,
  UserDto,
} from '@shelf-story/contracts';
import { RpcErrorCode, UserRole } from '@shelf-story/contracts';
import { AUTH_REPOSITORY, type AuthRepository } from './auth.repository.js';
import type { InviteRow, UserRow } from './db/schema.js';
import { hashPassword, verifyPassword } from './passwords.js';

export const INVITE_LIFETIME_DAYS = 14;
export const MIN_PASSWORD_LENGTH = 8;

function fail(code: RpcErrorCode, message: string): never {
  throw new RpcException({ code, message } satisfies RpcErrorBody);
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function toUserDto(row: UserRow): UserDto {
  return {
    id: row.id,
    groupId: row.groupId,
    email: row.email,
    name: row.name,
    role: row.role,
    createdAt: row.createdAt.toISOString(),
  };
}

function isUsable(invite: InviteRow | undefined, now: Date): invite is InviteRow {
  return !!invite && invite.usedAt === null && invite.expiresAt > now;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(AUTH_REPOSITORY) private readonly repo: AuthRepository,
    private readonly jwt: JwtService,
    @Inject('NOW') private readonly now: () => Date = () => new Date(),
  ) {}

  async register(input: RegisterPayload): Promise<AuthResult> {
    const email = normalizeEmail(input.email);
    const name = input.name.trim();
    if (!name) fail(RpcErrorCode.BadRequest, 'Please enter your name.');
    if (!email.includes('@')) fail(RpcErrorCode.BadRequest, 'Please enter a valid email address.');
    if (input.password.length < MIN_PASSWORD_LENGTH) {
      fail(RpcErrorCode.BadRequest, `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
    }

    const invite = await this.repo.findInvite(input.inviteToken);
    if (!isUsable(invite, this.now())) {
      fail(RpcErrorCode.Forbidden, 'This invite link is invalid, expired or already used.');
    }
    if (await this.repo.findUserByEmail(email)) {
      fail(RpcErrorCode.Conflict, 'An account with this email already exists.');
    }

    const user = await this.repo.createUserFromInvite(
      {
        groupId: invite.groupId,
        email,
        name,
        passwordHash: await hashPassword(input.password),
        role: UserRole.Member,
      },
      invite.token,
    );
    if (!user) fail(RpcErrorCode.Forbidden, 'This invite link has already been used.');

    return this.issue(user);
  }

  async login(input: LoginPayload): Promise<AuthResult> {
    const user = await this.repo.findUserByEmail(normalizeEmail(input.email));
    // Same message either way so the form does not reveal which emails have accounts.
    if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
      fail(RpcErrorCode.Unauthenticated, 'Email or password is incorrect.');
    }
    return this.issue(user);
  }

  async getUser(userId: string): Promise<UserDto> {
    const user = await this.repo.findUserById(userId);
    if (!user) fail(RpcErrorCode.NotFound, 'User not found.');
    return toUserDto(user);
  }

  async listMembers(groupId: string): Promise<UserDto[]> {
    const rows = await this.repo.listUsersInGroup(groupId);
    return rows.map(toUserDto);
  }

  async createInvite(userId: string): Promise<InviteDto> {
    const user = await this.repo.findUserById(userId);
    if (!user) fail(RpcErrorCode.Unauthenticated, 'Please sign in again.');
    if (user.role !== UserRole.Admin) fail(RpcErrorCode.Forbidden, 'Only the admin can create invites.');

    const expiresAt = new Date(this.now().getTime() + INVITE_LIFETIME_DAYS * 24 * 60 * 60 * 1000);
    const invite = await this.repo.createInvite({
      token: randomBytes(24).toString('base64url'),
      groupId: user.groupId,
      createdBy: user.id,
      expiresAt,
    });
    return { token: invite.token, groupId: invite.groupId, expiresAt: invite.expiresAt.toISOString() };
  }

  async previewInvite(token: string): Promise<InvitePreviewDto> {
    const invite = await this.repo.findInvite(token);
    if (!isUsable(invite, this.now())) return { valid: false, groupName: null };
    const group = await this.repo.findGroupById(invite.groupId);
    return { valid: true, groupName: group?.name ?? null };
  }

  private async issue(user: UserRow): Promise<AuthResult> {
    const claims: AuthTokenClaims = { sub: user.id, groupId: user.groupId, role: user.role };
    return { token: await this.jwt.signAsync(claims), user: toUserDto(user) };
  }
}
