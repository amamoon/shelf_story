/**
 * Creates the group and its admin account, so the admin can sign in and send invites.
 *
 *   npm run seed:admin -- "Family & Friends" you@example.com "Your Name" "a-strong-password"
 */
import { eq } from 'drizzle-orm';
import { loadConfig } from './config.js';
import { createDatabase, runMigrations } from './db/database.js';
import { groups, users } from './db/schema.js';
import { normalizeEmail, MIN_PASSWORD_LENGTH } from './auth.service.js';
import { hashPassword } from './passwords.js';

async function main() {
  const [groupName, rawEmail, name, password] = process.argv.slice(2);
  if (!groupName || !rawEmail || !name || !password) {
    console.error('Usage: npm run seed:admin -- "<group name>" <email> "<your name>" <password>');
    process.exit(1);
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    console.error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
    process.exit(1);
  }

  const { db, pool } = createDatabase(loadConfig().databaseUrl);
  await runMigrations(db);
  const email = normalizeEmail(rawEmail);

  const existing = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (existing) {
    console.log(`${email} already exists; nothing to do.`);
  } else {
    const [group] = await db.insert(groups).values({ name: groupName }).returning();
    await db.insert(users).values({
      groupId: group.id,
      email,
      name,
      passwordHash: await hashPassword(password),
      role: 'admin',
    });
    console.log(`Created group "${groupName}" with admin ${email}.`);
  }
  await pool.end();
}

main();
