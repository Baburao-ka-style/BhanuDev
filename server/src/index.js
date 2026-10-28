import { createApp } from './app.js';
import { connectDb, disconnectDb, prisma } from './config/db.js';
import { env, isProd, EXAMPLE_ADMIN_PASSWORD } from './config/env.js';
import { verifyPassword } from './lib/password.js';

/* An admin account still on the password published in .env.example can be
   signed into by anyone who has read the repository. Production refuses to
   start; development says so on every start until it is changed. */
async function refuseExamplePassword() {
  const admins = await prisma.user.findMany({ where: { role: 'admin' }, select: { email: true, password: true } });
  for (const admin of admins) {
    if (await verifyPassword(EXAMPLE_ADMIN_PASSWORD, admin.password)) {
      const message = `the admin account ${admin.email} still uses the example password from .env.example; set ADMIN_PASSWORD in server/.env and run npm run admin:password -w server`;
      if (isProd) throw new Error(message);
      console.warn(`[security] WARNING: ${message}`);
    }
  }
}

async function main() {
  await connectDb();
  await refuseExamplePassword();

  const server = createApp().listen(env.port, () => {
    console.log(`[api] listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[api] ${signal} received, shutting down`);
    server.close(async () => {
      await disconnectDb();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('[api] failed to start:', err.message);
  process.exit(1);
});
