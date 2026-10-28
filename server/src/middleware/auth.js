import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/db.js';
import { ApiError } from './errors.js';
import { asyncHandler } from './asyncHandler.js';

export const AUTH_COOKIE = 'bhanu_token';

// Pinned, so a token can never choose its own algorithm.
const ALGORITHM = 'HS256';

/** `sv` is the account's session version: bumping it voids every older token. */
export function signToken(user) {
  return jwt.sign({ sub: String(user.id), role: user.role, sv: user.sessionVersion }, env.jwtSecret, {
    algorithm: ALGORITHM,
    expiresIn: env.jwtExpiresIn,
  });
}

/** The verified payload, or null for a missing, forged or expired token. */
export function verifyToken(token) {
  try {
    return jwt.verify(token, env.jwtSecret, { algorithms: [ALGORITHM] });
  } catch {
    return null;
  }
}

export function readToken(req) {
  if (req.cookies?.[AUTH_COOKIE]) return req.cookies[AUTH_COOKIE];
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7);
  return null;
}

export const requireAuth = asyncHandler(async (req, res, next) => {
  const token = readToken(req);
  if (!token) throw new ApiError(401, 'Not signed in');

  const payload = verifyToken(token);
  if (!payload) throw new ApiError(401, 'Session expired, please sign in again');

  const user = await prisma.user.findUnique({
    where: { id: Number(payload.sub) },
    // Explicitly omit `password` so the hash never rides along on req.user.
    select: { id: true, name: true, email: true, role: true, lastLoginAt: true, sessionVersion: true },
  });
  if (!user) throw new ApiError(401, 'Account no longer exists');
  // Signed out, or the password changed, since this token was issued.
  if (payload.sv !== user.sessionVersion) throw new ApiError(401, 'Session expired, please sign in again');

  const { sessionVersion, ...publicUser } = user;
  req.user = publicUser;
  req.sessionVersion = sessionVersion;
  next();
});

export const requireAdmin = (req, res, next) => {
  if (req.user?.role !== 'admin') return next(new ApiError(403, 'Admin access required'));
  next();
};
