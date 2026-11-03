import { z } from 'zod';

const trimmed = (max) => z.string().trim().max(max);
const optionalText = (max) => trimmed(max).optional().default('');

/* A link or file path stored in a record ends up in an href or src on the
   public site, so only two shapes are accepted: a path on this site
   ("/uploads/x.jpg", "/projects") or an absolute http(s) address. That rules
   out javascript: and data: links, and protocol-relative ("//evil") ones. */
const SAFE_URL = /^(?:\/(?!\/)|https?:\/\/)/i;
const isSafeUrl = (v) => v === '' || SAFE_URL.test(v);
const safeUrl = (max, { min = 0, required } = {}) =>
  trimmed(max).min(min, required).refine(isSafeUrl, 'Use a path on this site (starting with /) or an http(s) address');
const optionalUrl = (max) => safeUrl(max).optional().default('');

// z.coerce.boolean() would read the string "false" as true, which is exactly
// what an HTML form or query string sends. Handle the string forms explicitly.
const flexibleBoolean = z.preprocess((v) => {
  if (typeof v === 'string') return v === 'true' || v === '1' || v === 'on';
  return v;
}, z.boolean());

// Bounded, so an oversized body cannot be used to make bcrypt do needless work.
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().max(190).email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required').max(200),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required').max(200),
    newPassword: z.string().min(12, 'New password must be at least 12 characters').max(200),
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    path: ['newPassword'],
    message: 'Choose a password different from the current one',
  });

const statusEnum = z.enum(['draft', 'published']);

export const DISCIPLINES = ['Residential', 'Commercial', 'Hospitality', 'Additional'];

export const projectSchema = z.object({
  title: trimmed(200).min(1, 'Title is required'),
  slug: trimmed(200).optional(),
  discipline: z.enum(DISCIPLINES).optional().default('Residential'),
  year: z.coerce.number().int().min(1900).max(2200).optional().nullable(),
  client: optionalText(150),
  location: optionalText(150),
  summary: optionalText(500),
  description: optionalText(20000),
  coverImage: optionalUrl(1000),
  gallery: z.array(safeUrl(1000)).max(30).optional().default([]),
  completedAt: z.coerce.date().optional().nullable(),
  featured: flexibleBoolean.optional().default(false),
  status: statusEnum.optional().default('draft'),
  order: z.coerce.number().int().optional().default(0),
});

export const projectUpdateSchema = projectSchema.partial();

export const blogSchema = z.object({
  title: trimmed(200).min(1, 'Title is required'),
  slug: trimmed(200).optional(),
  excerpt: optionalText(500),
  content: optionalText(50000),
  coverImage: optionalUrl(1000),
  kind: trimmed(60).optional().default('Practice'),
  tags: z.array(trimmed(50)).max(20).optional().default([]),
  author: optionalText(120),
  status: statusEnum.optional().default('draft'),
});

export const blogUpdateSchema = blogSchema.partial();

export const DEPARTMENTS = ['Design', 'Workshop', 'Site', 'Operations'];
export const EMPLOYMENT_TYPES = ['FullTime', 'PartTime', 'Contract', 'Internship'];

const bullets = z.array(trimmed(300)).max(20).optional().default([]);

export const jobSchema = z.object({
  title: trimmed(200).min(1, 'Title is required'),
  slug: trimmed(200).optional(),
  department: z.enum(DEPARTMENTS).optional().default('Design'),
  employmentType: z.enum(EMPLOYMENT_TYPES).optional().default('FullTime'),
  location: optionalText(150),
  experience: optionalText(120),
  summary: optionalText(500),
  description: optionalText(20000),
  responsibilities: bullets,
  requirements: bullets,
  openings: z.coerce.number().int().min(1).max(99).optional().default(1),
  status: statusEnum.optional().default('draft'),
  closesAt: z.coerce.date().optional().nullable(),
  order: z.coerce.number().int().optional().default(0),
});

export const jobUpdateSchema = jobSchema.partial();

/* One service bay on /expertise. There is no number field: a bay is numbered by
   where it sits in the published list, so removing one renumbers the rest. */
export const serviceSchema = z.object({
  title: trimmed(200).min(1, 'Title is required'),
  slug: trimmed(200).optional(),
  body: optionalText(20000),
  lines: bullets,
  material: optionalText(500),
  image: optionalUrl(1000),
  status: statusEnum.optional().default('draft'),
  order: z.coerce.number().int().optional().default(0),
});

export const serviceUpdateSchema = serviceSchema.partial();

/* A downloadable file. `file` is the URL the upload endpoint handed back, or a
   path shipped with the frontend; `size` comes from the same response, so the
   page can say how large the download is without fetching it first. */
export const documentSchema = z.object({
  title: trimmed(200).min(1, 'Title is required'),
  slug: trimmed(200).optional(),
  file: safeUrl(1000, { min: 1, required: 'Upload a PDF, or paste the path to one' }),
  size: z.coerce.number().int().min(0).optional().default(0),
  status: statusEnum.optional().default('draft'),
  order: z.coerce.number().int().optional().default(0),
});

export const documentUpdateSchema = documentSchema.partial();

export const clientSchema = z.object({
  name: trimmed(150).min(1, 'Name is required'),
  slug: trimmed(200).optional(),
  caption: optionalText(150),
  logo: optionalUrl(1000),
  status: statusEnum.optional().default('draft'),
  order: z.coerce.number().int().optional().default(0),
});

export const clientUpdateSchema = clientSchema.partial();

export const enquirySchema = z.object({
  name: trimmed(120).min(1, 'Name is required'),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  phone: optionalText(40),
  subject: optionalText(200),
  message: trimmed(5000).min(1, 'Message is required'),
  source: optionalText(50),
  // Honeypot: real people leave it empty, bots fill it in. Deliberately accepts
  // any value — rejecting it here would 422 and tell the bot which field caught
  // it. The route discards filled submissions with a normal 201 instead.
  website: z.string().max(200).optional(),
});

const ENQUIRY_STATUSES = ['new', 'read', 'responded', 'archived'];

/* Every field optional and none defaulted: a PATCH that only sets the status
   must leave the notes and the details exactly as they were. (The notes used
   to default to empty, so a status change wiped them.) */
export const enquiryUpdateSchema = z.object({
  status: z.enum(ENQUIRY_STATUSES).optional(),
  adminNotes: trimmed(5000).optional(),
  name: trimmed(120).min(1, 'Name is required').optional(),
  email: z.string().trim().toLowerCase().max(190).email('Enter a valid email address').optional(),
  phone: trimmed(40).optional(),
  subject: trimmed(200).optional(),
  message: trimmed(5000).min(1, 'Message is required').optional(),
});

/** An entry the studio adds by hand: a phone call, a walk-in, a CV by post. */
export const adminEnquirySchema = z.object({
  name: trimmed(120).min(1, 'Name is required'),
  email: z.string().trim().toLowerCase().max(190).email('Enter a valid email address'),
  phone: optionalText(40),
  subject: optionalText(200),
  message: trimmed(5000).min(1, 'Message is required'),
  source: z.enum(['admin', 'careers']).optional().default('admin'),
  status: z.enum(ENQUIRY_STATUSES).optional().default('new'),
  adminNotes: optionalText(5000),
});

/** Several entries at once: delete them, or set one status on all of them. */
export const enquiryBulkSchema = z
  .object({
    ids: z.array(z.coerce.number().int().positive()).min(1, 'Select at least one').max(500),
    action: z.enum(['delete', 'status']),
    status: z.enum(ENQUIRY_STATUSES).optional(),
  })
  .refine((v) => v.action !== 'status' || v.status, { path: ['status'], message: 'Choose a status' });


/* A hero carousel slide. `image` is the only thing the slide really needs; the
   rest is optional so a quick announcement is not a form-filling exercise. */
export const slideSchema = z.object({
  title: trimmed(200).min(1, 'Title is required'),
  slug: trimmed(200).optional(),
  caption: optionalText(300),
  image: optionalUrl(1000),
  ctaLabel: optionalText(80),
  ctaHref: optionalUrl(500),
  startsAt: z.coerce.date().optional().nullable(),
  endsAt: z.coerce.date().optional().nullable(),
  status: statusEnum.optional().default('draft'),
  order: z.coerce.number().int().optional().default(0),
})
  // A window that ends before it starts would silently never show.
  .refine(
    (v) => !v.startsAt || !v.endsAt || v.endsAt >= v.startsAt,
    { path: ['endsAt'], message: 'The end date cannot be before the start date' },
  );

export const slideUpdateSchema = slideSchema.innerType().partial();

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  status: z.string().trim().optional(),
  q: z.string().trim().max(200).optional(),
  discipline: z.string().trim().optional(),
  tag: z.string().trim().optional(),
  kind: z.string().trim().optional(),
  department: z.string().trim().optional(),
  employmentType: z.string().trim().optional(),
  featured: z.enum(['true', 'false']).optional(),
  // The admin's two inboxes over the one Enquiry table: role applications
  // (source "careers") and everything else.
  box: z.enum(['enquiries', 'applications']).optional(),
});
