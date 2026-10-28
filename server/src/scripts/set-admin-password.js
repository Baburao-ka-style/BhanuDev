import { prisma, connectDb, disconnectDb } from '../config/db.js';
import { env, EXAMPLE_ADMIN_PASSWORD } from '../config/env.js';
import { hashPassword } from '../lib/password.js';

/**
 * Sets the admin account's password to ADMIN_PASSWORD from server/.env.
 *
 * `npm run seed` never overwrites an existing account, so this is how the
 * password is changed from the command line. The password is read from the
 * environment, never from the command, so it does not land in shell history.
 * Every session signed in before is ended.
 */
async function setAdminPassword() {
  const { email, password } = env.admin;
  if (!email || !password) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env first.');
  if (password.length < 12) throw new Error('ADMIN_PASSWORD must be at least 12 characters.');
  if (password === EXAMPLE_ADMIN_PASSWORD) {
    throw new Error('ADMIN_PASSWORD is still the example from .env.example. Set your own first.');
  }

  await connectDb();
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user) throw new Error(`No account for ${email}. Run npm run seed to create it.`);

  await prisma.user.update({
    where: { id: user.id },
    data: { password: await hashPassword(password), sessionVersion: { increment: 1 } },
  });
  console.log(`[admin] password updated for ${user.email}; every existing session is signed out`);
  await disconnectDb();
}

setAdminPassword().catch(async (err) => {
  console.error('[admin] failed:', err.message);
  await disconnectDb().catch(() => {});
  process.exit(1);
});
