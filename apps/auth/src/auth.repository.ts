import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, isNull } from 'drizzle-orm';
import { DATABASE, type AuthDatabase } from './db/database.js';
import { groups, invites, users, type GroupRow, type InviteRow, type UserRow } from './db/schema.js';

export interface NewUser {
  groupId: string;
  email: string;
  name: string;
  passwordHash: string;
  role: 'admin' | 'member';
}

export interface NewInvite {
  token: string;
  groupId: string;
  createdBy: string;
  expiresAt: Date;
}

/**
 * Everything the auth service needs from storage. AuthService depends on this
 * interface so unit tests can swap in an in-memory version.
 */
export interface AuthRepository {
  findUserByEmail(email: string): Promise<UserRow | undefined>;
  findUserById(id: string): Promise<UserRow | undefined>;
  findGroupById(id: string): Promise<GroupRow | undefined>;
  listUsersInGroup(groupId: string): Promise<UserRow[]>;
  findInvite(token: string): Promise<InviteRow | undefined>;
  createInvite(invite: NewInvite): Promise<InviteRow>;
  /** Creates the user and spends the invite in one transaction. Returns undefined if the invite was already used. */
  createUserFromInvite(user: NewUser, inviteToken: string): Promise<UserRow | undefined>;
}

export const AUTH_REPOSITORY = Symbol('AUTH_REPOSITORY');

@Injectable()
export class DrizzleAuthRepository implements AuthRepository {
  constructor(@Inject(DATABASE) private readonly db: AuthDatabase) {}

  async findUserByEmail(email: string) {
    return this.db.query.users.findFirst({ where: eq(users.email, email) });
  }

  async findUserById(id: string) {
    return this.db.query.users.findFirst({ where: eq(users.id, id) });
  }

  async findGroupById(id: string) {
    return this.db.query.groups.findFirst({ where: eq(groups.id, id) });
  }

  async listUsersInGroup(groupId: string) {
    return this.db.query.users.findMany({ where: eq(users.groupId, groupId), orderBy: asc(users.name) });
  }

  async findInvite(token: string) {
    return this.db.query.invites.findFirst({ where: eq(invites.token, token) });
  }

  async createInvite(invite: NewInvite) {
    const [row] = await this.db.insert(invites).values(invite).returning();
    return row;
  }

  async createUserFromInvite(user: NewUser, inviteToken: string) {
    return this.db.transaction(async (tx) => {
      const [created] = await tx.insert(users).values(user).returning();
      const spent = await tx
        .update(invites)
        .set({ usedBy: created.id, usedAt: new Date() })
        .where(and(eq(invites.token, inviteToken), isNull(invites.usedAt)))
        .returning();
      if (spent.length === 0) {
        tx.rollback();
      }
      return created;
    }).catch((error: unknown) => {
      // drizzle signals tx.rollback() by throwing; treat it as "invite already used".
      if (error instanceof Error && error.name === 'TransactionRollbackError') {
        return undefined;
      }
      throw error;
    });
  }
}
