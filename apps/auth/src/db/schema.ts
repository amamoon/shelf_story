import { pgSchema, text, timestamp, uuid } from 'drizzle-orm/pg-core';

/** The auth service owns every table in the `auth` Postgres schema and nothing outside it. */
export const authSchema = pgSchema('auth');

export const userRole = authSchema.enum('user_role', ['admin', 'member']);

export const groups = authSchema.table('groups', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const users = authSchema.table('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  groupId: uuid('group_id')
    .notNull()
    .references(() => groups.id),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  role: userRole('role').notNull().default('member'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

/** One invite link lets one person join. It is spent once someone registers with it. */
export const invites = authSchema.table('invites', {
  token: text('token').primaryKey(),
  groupId: uuid('group_id')
    .notNull()
    .references(() => groups.id),
  createdBy: uuid('created_by')
    .notNull()
    .references(() => users.id),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  usedBy: uuid('used_by').references(() => users.id),
  usedAt: timestamp('used_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export type GroupRow = typeof groups.$inferSelect;
export type UserRow = typeof users.$inferSelect;
export type InviteRow = typeof invites.$inferSelect;

