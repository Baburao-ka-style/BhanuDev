import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { isProd } from '../config/env.js';

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const notFound = (req, res) => {
  res.status(404).json({ error: `No route for ${req.method} ${req.originalUrl}` });
};

// eslint-disable-next-line no-unused-vars -- Express identifies error middleware by arity.
export const errorHandler = (err, req, res, next) => {
  if (err instanceof ZodError) {
    return res.status(422).json({
      error: 'Validation failed',
      details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }

  if (err instanceof ApiError) {
    return res.status(err.status).json({ error: err.message, details: err.details });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    // P2002 unique constraint, P2025 record not found, P2003 FK violation
    if (err.code === 'P2002') {
      const field = err.meta?.target?.[0] ?? 'value';
      return res.status(409).json({ error: `That ${field} is already taken` });
    }
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'Record not found' });
    }
    if (err.code === 'P2003') {
      return res.status(409).json({ error: 'Record is still referenced by other data' });
    }
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    return res.status(400).json({ error: isProd ? 'Invalid request' : err.message });
  }

  if (err instanceof Prisma.PrismaClientInitializationError) {
    console.error('[db]', err.message);
    return res.status(503).json({ error: 'Database unavailable' });
  }

  console.error('[error]', err);
  res.status(err.status ?? 500).json({
    error: isProd ? 'Something went wrong' : err.message,
  });
};
