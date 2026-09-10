import { Router } from 'express';
import { prisma } from '../config/db.js';
import { crudFactory } from '../controllers/crudFactory.js';
import { uniqueSlug } from '../lib/slug.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { jobSchema, jobUpdateSchema, listQuerySchema } from '../schemas.js';

const controller = crudFactory({
  delegate: prisma.job,
  name: 'Role',
  searchFields: ['title', 'location', 'summary', 'experience'],
  defaultOrderBy: [{ order: 'asc' }, { createdAt: 'desc' }],

  buildWhere: ({ isAdmin, status, department, employmentType }) => {
    const where = {};

    if (isAdmin) {
      if (status) where.status = status;
    } else {
      where.status = 'published';
      // A role past its closing date drops off the public list without an
      // admin having to remember to unpublish it.
      where.OR = [{ closesAt: null }, { closesAt: { gte: new Date() } }];
    }

    if (department) where.department = department;
    if (employmentType) where.employmentType = employmentType;
    return where;
  },

  prepare: async (data, { existing }) => {
    const next = { ...data };

    const titleChanged = next.title && next.title !== existing?.title;
    if (next.slug) {
      next.slug = await uniqueSlug(prisma.job, next.slug, { excludeId: existing?.id });
    } else if (!existing || titleChanged) {
      next.slug = await uniqueSlug(prisma.job, next.title ?? existing?.title, {
        excludeId: existing?.id,
      });
    }

    if (next.status === 'published' && !existing?.publishedAt) next.publishedAt = new Date();
    if (next.status === 'draft') next.publishedAt = null;

    return next;
  },

  transform: (row) => ({
    ...row,
    // Closed roles stay visible in the admin, flagged, rather than vanishing.
    isClosed: Boolean(row.closesAt && new Date(row.closesAt) < new Date()),
  }),
});

export const publicJobs = Router();
publicJobs.get('/', validateQuery(listQuerySchema), controller.list);
publicJobs.get('/:idOrSlug', controller.getOne);

export const adminJobs = Router();
adminJobs.use(requireAuth, requireAdmin);
adminJobs.get('/', validateQuery(listQuerySchema), controller.list);
adminJobs.get('/:idOrSlug', controller.getOne);
adminJobs.post('/', validateBody(jobSchema), controller.create);
adminJobs.patch('/:id', validateBody(jobUpdateSchema), controller.update);
adminJobs.delete('/:id', controller.remove);
