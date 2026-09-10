import { prisma, connectDb, disconnectDb } from '../config/db.js';
import { env } from '../config/env.js';
import { hashPassword } from '../lib/password.js';

/**
 * Creates the single admin account from ADMIN_* env vars. Safe to re-run —
 * it never overwrites an existing account's password.
 */
async function seed() {
  const { name, email, password } = env.admin;
  if (!email || !password) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env before seeding.');
  }
  if (password.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters.');
  }

  await connectDb();

  const normalized = email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email: normalized } });

  if (existing) {
    console.log(`[seed] admin ${existing.email} already exists — leaving it untouched`);
  } else {
    await prisma.user.create({
      data: { name, email: normalized, password: await hashPassword(password), role: 'admin' },
    });
    console.log(`[seed] created admin ${normalized}`);
  }

  await disconnectDb();
}

seed().catch(async (err) => {
  console.error('[seed] failed:', err.message);
  await disconnectDb().catch(() => {});
  process.exit(1);
});
