import { prisma } from '../config/db.js';
import { ApiError } from '../middleware/errors.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { AUTH_COOKIE, readToken, signToken, verifyToken } from '../middleware/auth.js';
import { hashPassword, verifyPassword, DUMMY_HASH } from '../lib/password.js';
import { isProd } from '../config/env.js';

// httpOnly: no script on the page can read the session. Strict same-site in
// production: no other site can make the browser send it.
const baseCookie = {
  httpOnly: true,
  sameSite: isProd ? 'strict' : 'lax',
  secure: isProd,
  path: '/',
};

/** Sets the session cookie to live exactly as long as the token inside it. */
function setSession(res, user) {
  const token = signToken(user);
  const { exp } = verifyToken(token);
  res.cookie(AUTH_COOKIE, token, { ...baseCookie, maxAge: exp * 1000 - Date.now() });
}

const PUBLIC_FIELDS = { id: true, name: true, email: true, role: true, lastLoginAt: true };
const SESSION_FIELDS = { ...PUBLIC_FIELDS, sessionVersion: true };
const publicOf = ({ sessionVersion, ...user }) => user;

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });

  // A missing account still pays for a bcrypt comparison, so the response
  // time cannot tell an attacker which emails have an account.
  const valid = await verifyPassword(password, user?.password ?? DUMMY_HASH);

  // Same message either way so the response can't be used to enumerate accounts.
  if (!user || !valid) {
    throw new ApiError(401, 'Incorrect email or password');
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
    select: SESSION_FIELDS,
  });

  setSession(res, updated);
  res.json({ user: publicOf(updated) });
});

/* Signing out ends every session of the account, not only this browser's:
   the token is not just forgotten here but voided on the server, so a copy
   taken from this machine stops working too. */
export const logout = asyncHandler(async (req, res) => {
  const payload = verifyToken(readToken(req) ?? '');
  if (payload) {
    await prisma.user.updateMany({
      where: { id: Number(payload.sub), sessionVersion: payload.sv },
      data: { sessionVersion: { increment: 1 } },
    });
  }
  res.clearCookie(AUTH_COOKIE, baseCookie);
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

  // A new password ends every other session (bumping the version voids their
  // tokens); this one is re-issued so it keeps working.
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { password: await hashPassword(newPassword), sessionVersion: { increment: 1 } },
    select: SESSION_FIELDS,
  });

  setSession(res, updated);
  res.json({ ok: true });
});
