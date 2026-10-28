import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { login, logout, me, changePassword } from '../controllers/auth.controller.js';
import { validateBody } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { loginSchema, changePasswordSchema } from '../schemas.js';

const router = Router();

// Per address: ten tries in fifteen minutes from one connection.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many sign-in attempts. Try again in 15 minutes.' },
});

// Per account: five wrong passwords in fifteen minutes from anywhere, so a
// guessing attack spread across many addresses still stalls. Successful
// sign-ins do not count, so the real admin is never locked out by their own use.
const accountLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => `account:${req.body.email}`,
  message: { error: 'Too many sign-in attempts for this account. Try again in 15 minutes.' },
});

router.post('/login', loginLimiter, validateBody(loginSchema), accountLimiter, login);
router.post('/logout', logout);
router.get('/me', requireAuth, me);
router.post('/change-password', loginLimiter, requireAuth, validateBody(changePasswordSchema), changePassword);

export default router;
