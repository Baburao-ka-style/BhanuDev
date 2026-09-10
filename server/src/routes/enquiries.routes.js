import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { prisma } from '../config/db.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiError } from '../middleware/errors.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { enquirySchema, enquiryUpdateSchema, listQuerySchema } from '../schemas.js';

const submitLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 8,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many enquiries from this address. Please try again later.' },
});

export const publicEnquiries = Router();

publicEnquiries.post(
  '/',
  submitLimiter,
  validateBody(enquirySchema),
  asyncHandler(async (req, res) => {
    const { website, ...data } = req.body;
    // Honeypot tripped — accept silently so the bot doesn't learn it was caught.
    if (website) return res.status(201).json({ ok: true });

    await prisma.enquiry.create({ data });
    res.status(201).json({ ok: true });
  }),
);

export const adminEnquiries = Router();
adminEnquiries.use(requireAuth, requireAdmin);

adminEnquiries.get(
  '/',
  validateQuery(listQuerySchema),
  asyncHandler(async (req, res) => {
    const { page, limit, q, status } = req.validatedQuery;
    const where = {};
    if (status) where.status = status;
    if (q) {
      where.OR = [
        { name: { contains: q } },
        { email: { contains: q } },
        { subject: { contains: q } },
        { message: { contains: q } },
      ];
    }

    const [items, total, unread] = await Promise.all([
      prisma.enquiry.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.enquiry.count({ where }),
      prisma.enquiry.count({ where: { status: 'new' } }),
    ]);

    res.json({ items, total, unread, page, limit, pages: Math.ceil(total / limit) || 1 });
  }),
);

adminEnquiries.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const item = await prisma.enquiry.findUnique({ where: { id } });
    if (!item) throw new ApiError(404, 'Enquiry not found');

    // Opening an enquiry marks it read.
    if (item.status === 'new') {
      const updated = await prisma.enquiry.update({ where: { id }, data: { status: 'read' } });
      return res.json({ item: updated });
    }
    res.json({ item });
  }),
);

adminEnquiries.patch(
  '/:id',
  validateBody(enquiryUpdateSchema),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const existing = await prisma.enquiry.findUnique({ where: { id }, select: { id: true } });
    if (!existing) throw new ApiError(404, 'Enquiry not found');

    const item = await prisma.enquiry.update({ where: { id }, data: req.body });
    res.json({ item });
  }),
);

adminEnquiries.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const existing = await prisma.enquiry.findUnique({ where: { id }, select: { id: true } });
    if (!existing) throw new ApiError(404, 'Enquiry not found');

    await prisma.enquiry.delete({ where: { id } });
    res.json({ ok: true, id });
  }),
);
