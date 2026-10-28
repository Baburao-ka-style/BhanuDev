import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import ExcelJS from 'exceljs';
import { prisma } from '../config/db.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiError } from '../middleware/errors.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { adminEnquirySchema, enquiryBulkSchema, enquirySchema, enquiryUpdateSchema, listQuerySchema } from '../schemas.js';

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

/** Role applications arrive with this source; everything else is an enquiry. */
export const APPLICATION_SOURCE = 'careers';
const boxWhere = (box) => {
  if (box === 'applications') return { source: APPLICATION_SOURCE };
  if (box === 'enquiries') return { NOT: { source: APPLICATION_SOURCE } };
  return {};
};

/** The inbox's box, search and status filter, shared by the list and the export. */
function inboxWhere({ q, status, box }) {
  const where = { ...boxWhere(box) };
  if (status) where.status = status;
  if (q) {
    where.OR = [
      { name: { contains: q } },
      { email: { contains: q } },
      { subject: { contains: q } },
      { message: { contains: q } },
    ];
  }
  return where;
}

adminEnquiries.get(
  '/',
  validateQuery(listQuerySchema),
  asyncHandler(async (req, res) => {
    const { page, limit, q, status, box } = req.validatedQuery;
    const where = inboxWhere({ q, status, box });

    const [items, total, unread] = await Promise.all([
      prisma.enquiry.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.enquiry.count({ where }),
      prisma.enquiry.count({ where: { ...boxWhere(box), status: 'new' } }),
    ]);

    res.json({ items, total, unread, page, limit, pages: Math.ceil(total / limit) || 1 });
  }),
);

/** Adds an entry by hand, to either inbox (source "careers" for Applications). */
adminEnquiries.post(
  '/',
  validateBody(adminEnquirySchema),
  asyncHandler(async (req, res) => {
    const item = await prisma.enquiry.create({ data: req.body });
    res.status(201).json({ item });
  }),
);

/** Deletes, or sets the status of, several entries in one request. */
adminEnquiries.post(
  '/bulk',
  validateBody(enquiryBulkSchema),
  asyncHandler(async (req, res) => {
    const { ids, action, status } = req.body;
    const where = { id: { in: ids } };
    const result = action === 'delete'
      ? await prisma.enquiry.deleteMany({ where })
      : await prisma.enquiry.updateMany({ where, data: { status } });
    res.json({ ok: true, count: result.count });
  }),
);

/* The studio is in Mumbai, so the sheet shows India time. India keeps no
   daylight saving, so the offset is fixed. Excel stores a date with no zone
   at all, which is why the shift is applied to the value itself. */
const IST_OFFSET_MS = 330 * 60 * 1000;
const inIndia = (date) => new Date(date.getTime() + IST_OFFSET_MS);

/**
 * The inbox as an Excel workbook: every enquiry matching the same search and
 * status filter the page is showing, newest first, with no page limit.
 * Declared before '/:id' so "export" is not read as an id.
 */
adminEnquiries.get(
  '/export',
  validateQuery(listQuerySchema),
  asyncHandler(async (req, res) => {
    const { q, status, box } = req.validatedQuery;
    const items = await prisma.enquiry.findMany({
      where: inboxWhere({ q, status, box }),
      orderBy: { createdAt: 'desc' },
    });

    const book = new ExcelJS.Workbook();
    book.creator = 'Bhanu Enterprise';
    book.created = new Date();
    const label = box === 'applications' ? 'Applications' : 'Enquiries';
    const sheet = book.addWorksheet(label, { views: [{ state: 'frozen', ySplit: 1 }] });

    sheet.columns = [
      { header: 'Received (IST)', key: 'received', width: 22, style: { numFmt: 'dd mmm yyyy, hh:mm AM/PM' } },
      { header: 'Status', key: 'status', width: 12 },
      { header: 'Name', key: 'name', width: 24 },
      { header: 'Email', key: 'email', width: 30 },
      { header: 'Phone', key: 'phone', width: 18 },
      { header: 'Subject', key: 'subject', width: 32 },
      { header: 'Message', key: 'message', width: 60 },
      { header: 'Source', key: 'source', width: 16 },
      { header: 'Notes', key: 'notes', width: 30 },
    ];

    for (const e of items) {
      sheet.addRow({
        received: inIndia(e.createdAt),
        status: e.status,
        name: e.name,
        email: e.email,
        phone: e.phone,
        subject: e.subject,
        message: e.message,
        source: e.source,
        notes: e.adminNotes ?? '',
      });
    }

    sheet.getRow(1).font = { bold: true };
    sheet.autoFilter = { from: 'A1', to: 'I1' };
    sheet.getColumn('message').alignment = { wrapText: true, vertical: 'top' };
    sheet.getColumn('notes').alignment = { wrapText: true, vertical: 'top' };

    const day = inIndia(new Date()).toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="bhanu-${label.toLowerCase()}-${day}.xlsx"`);
    await book.xlsx.write(res);
    res.end();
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
