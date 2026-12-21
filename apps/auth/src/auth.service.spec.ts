import { randomUUID } from 'node:crypto';
import { JwtService } from '@nestjs/jwt';
import { RpcException } from '@nestjs/microservices';
import { RpcErrorCode, UserRole } from '@shelf-story/contracts';
import { beforeEach, describe, expect, it } from 'vitest';
import type { AuthRepository, NewInvite, NewUser } from './auth.repository.js';
import { AuthService } from './auth.service.js';
import type { GroupRow, InviteRow, UserRow } from './db/schema.js';
import { hashPassword } from './passwords.js';

class InMemoryAuthRepository implements AuthRepository {
  groups: GroupRow[] = [];
  users: UserRow[] = [];
  invites: InviteRow[] = [];

  async findUserByEmail(email: string) {
    return this.users.find((u) => u.email === email);
  }
  async findUserById(id: string) {
    return this.users.find((u) => u.id === id);
  }
  async findGroupById(id: string) {
    return this.groups.find((g) => g.id === id);
  }
  async listUsersInGroup(groupId: string) {
    return this.users.filter((u) => u.groupId === groupId).sort((a, b) => a.name.localeCompare(b.name));
  }
  async findInvite(token: string) {
    return this.invites.find((i) => i.token === token);
  }
  async createInvite(invite: NewInvite) {
    const row: InviteRow = { ...invite, usedBy: null, usedAt: null, createdAt: new Date() };
    this.invites.push(row);
    return row;
  }
  async createUserFromInvite(user: NewUser, inviteToken: string) {
    const invite = this.invites.find((i) => i.token === inviteToken);
    if (!invite || invite.usedAt) return undefined;
    const row: UserRow = { ...user, id: randomUUID(), createdAt: new Date() };
    this.users.push(row);
    invite.usedBy = row.id;
    invite.usedAt = new Date();
    return row;
  }
}

function rpcCode(error: unknown): string | undefined {
  if (error instanceof RpcException) return (error.getError() as { code: string }).code;
  return undefined;
}

async function expectRpcError(promise: Promise<unknown>, code: string) {
  const error = await promise.then(
    () => undefined,
    (e: unknown) => e,
  );
  expect(rpcCode(error)).toBe(code);
}

describe('AuthService', () => {
  const now = new Date('2026-12-20T10:00:00Z');
  const jwt = new JwtService({ secret: 'test-secret' });
  let repo: InMemoryAuthRepository;
  let service: AuthService;
  let admin: UserRow;
  let group: GroupRow;

  beforeEach(async () => {
    repo = new InMemoryAuthRepository();
    service = new AuthService(repo, jwt, () => now);
    group = { id: randomUUID(), name: 'Family', createdAt: now };
    repo.groups.push(group);
    admin = {
      id: randomUUID(),
      groupId: group.id,
      email: 'admin@example.com',
      name: 'Admin',
      passwordHash: await hashPassword('admin-password'),
      role: UserRole.Admin,
      createdAt: now,
    };
    repo.users.push(admin);
  });

  describe('invites', () => {
    it('lets the admin create an invite that lasts 14 days', async () => {
      const invite = await service.createInvite(admin.id);
      expect(invite.groupId).toBe(group.id);
      expect(invite.expiresAt).toBe('2027-01-03T10:00:00.000Z');
      expect(invite.token.length).toBeGreaterThan(20);
    });

    it('refuses invites from members', async () => {
      const invite = await service.createInvite(admin.id);
      const { user } = await service.register({
        inviteToken: invite.token,
        name: 'Sam',
        email: 'sam@example.com',
        password: 'sam-password',
      });
      await expectRpcError(service.createInvite(user.id), RpcErrorCode.Forbidden);
    });

    it('previews a usable invite with the group name', async () => {
      const invite = await service.createInvite(admin.id);
      expect(await service.previewInvite(invite.token)).toEqual({ valid: true, groupName: 'Family' });
      expect(await service.previewInvite('nope')).toEqual({ valid: false, groupName: null });
    });
  });

  describe('register', () => {
    it('creates a member in the invite group and returns a signed token', async () => {
      const invite = await service.createInvite(admin.id);
      const result = await service.register({
        inviteToken: invite.token,
        name: ' Sam ',
        email: ' Sam@Example.com ',
        password: 'sam-password',
      });

      expect(result.user).toMatchObject({
        email: 'sam@example.com',
        name: 'Sam',
        role: UserRole.Member,
        groupId: group.id,
      });
      const claims = await jwt.verifyAsync(result.token);
      expect(claims).toMatchObject({ sub: result.user.id, groupId: group.id, role: UserRole.Member });
    });

    it('spends the invite so it cannot be used twice', async () => {
      const invite = await service.createInvite(admin.id);
      await service.register({ inviteToken: invite.token, name: 'A', email: 'a@x.com', password: 'password1' });
      await expectRpcError(
        service.register({ inviteToken: invite.token, name: 'B', email: 'b@x.com', password: 'password2' }),
        RpcErrorCode.Forbidden,
      );
    });

    it('rejects expired invites', async () => {
      const invite = await service.createInvite(admin.id);
      const later = new AuthService(repo, jwt, () => new Date('2027-01-04T00:00:00Z'));
      await expectRpcError(
        later.register({ inviteToken: invite.token, name: 'A', email: 'a@x.com', password: 'password1' }),
        RpcErrorCode.Forbidden,
      );
    });

    it('rejects an email that already has an account', async () => {
      const invite = await service.createInvite(admin.id);
      await expectRpcError(
        service.register({ inviteToken: invite.token, name: 'A', email: 'ADMIN@example.com', password: 'password1' }),
        RpcErrorCode.Conflict,
      );
    });

    it('rejects short passwords', async () => {
      const invite = await service.createInvite(admin.id);
      await expectRpcError(
        service.register({ inviteToken: invite.token, name: 'A', email: 'a@x.com', password: 'short' }),
        RpcErrorCode.BadRequest,
      );
    });
  });

  describe('listMembers', () => {
    it('lists only people in the group, by name', async () => {
      const invite = await service.createInvite(admin.id);
      await service.register({ inviteToken: invite.token, name: 'Bea', email: 'bea@x.com', password: 'password1' });
      repo.users.push({ ...admin, id: randomUUID(), groupId: randomUUID(), email: 'other@x.com', name: 'Other' });
      const members = await service.listMembers(group.id);
      expect(members.map((m) => m.name)).toEqual(['Admin', 'Bea']);
    });
  });

  describe('login', () => {
    it('signs in with the right password, ignoring email case', async () => {
      const result = await service.login({ email: 'Admin@Example.com', password: 'admin-password' });
      expect(result.user.id).toBe(admin.id);
    });

    it('gives the same error for a wrong password and an unknown email', async () => {
      await expectRpcError(service.login({ email: 'admin@example.com', password: 'wrong' }), RpcErrorCode.Unauthenticated);
      await expectRpcError(service.login({ email: 'nobody@example.com', password: 'wrong' }), RpcErrorCode.Unauthenticated);
    });
  });
});
