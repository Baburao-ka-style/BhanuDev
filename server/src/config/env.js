import dotenv from 'dotenv';

dotenv.config();

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}. Copy server/.env.example to server/.env.`);
  }
  return value;
}

export const env = {
  port: Number(process.env.PORT ?? 5000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  databaseUrl: required('DATABASE_URL'),
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
  admin: {
    name: process.env.ADMIN_NAME ?? 'Admin',
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  },
};

export const isProd = env.nodeEnv === 'production';

/* The values published in server/.env.example. The repository is public, so
   anything still set to one of these is known to everyone who reads it. */
export const EXAMPLE_JWT_SECRET = 'change-me-to-a-long-random-string';
export const EXAMPLE_ADMIN_PASSWORD = 'ChangeMe123!';

// A weak or published signing secret lets anyone mint an admin session, so
// production refuses to start with one rather than starting insecure.
if (isProd) {
  if (env.jwtSecret === EXAMPLE_JWT_SECRET || env.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be a long random string (32+ characters) in production, not the example value.');
  }
  if (/localhost|127\.0\.0\.1/.test(env.clientOrigin)) {
    throw new Error('CLIENT_ORIGIN still points at localhost; set it to the site\'s real origin in production.');
  }
}
