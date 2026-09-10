import { prisma } from '../config/db.js';
import { ApiError } from '../middleware/errors.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { AUTH_COOKIE, signToken } from '../middleware/auth.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { isProd } from '../config/env.js';

const cookieOptions = {
  httpOnly: true,
  sameSite: isProd ? 'strict' : 'lax',
  secure: isProd,
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/',
};

const PUBLIC_FIELDS = { id: true, name: true, email: true, role: true, lastLoginAt: true };

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });

  // Same message either way so the response can't be used to enumerate accounts.
  if (!user || !(await verifyPassword(password, user.password))) {
    throw new ApiError(401, 'Incorrect email or password');
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
    select: PUBLIC_FIELDS,
  });

  res.cookie(AUTH_COOKIE, signToken(updated), cookieOptions);
  res.json({ user: updated });
});

export const logout = asyncHandler(async (req, res) => {
  res.clearCookie(AUTH_COOKIE, { ...cookieOptions, maxAge: undefined });
  res.json({ ok: true });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });

  if (!user || !(await verifyPassword(currentPassword, user.password))) {
    throw new ApiError(401, 'Current password is incorrect');
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { password: await hashPassword(newPassword) },
    select: PUBLIC_FIELDS,
  });

  // Old tokens stay valid until they expire; re-issue so this session keeps working.
  res.cookie(AUTH_COOKIE, signToken(updated), cookieOptions);
  res.json({ ok: true });
});
