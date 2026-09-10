import { Router } from 'express';
import { prisma } from '../config/db.js';
import { crudFactory } from '../controllers/crudFactory.js';
import { uniqueSlug } from '../lib/slug.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { slideSchema, slideUpdateSchema, listQuerySchema } from '../schemas.js';

const controller = crudFactory({
  delegate: prisma.slide,
  name: 'Slide',
  searchFields: ['title', 'caption'],
  defaultOrderBy: [{ order: 'asc' }, { createdAt: 'desc' }],

  buildWhere: ({ isAdmin, status }) => {
    const where = {};

    if (!isAdmin) {
      // Visitors see published slides only, and only inside their window. A
      // scheduled offer therefore stops showing on its own date rather than
      // waiting for somebody to remember to unpublish it. The admin list is
      // unfiltered so an expired slide is still visible and editable there.
      const now = new Date();
      where.status = 'published';
      where.AND = [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
      ];
    } else if (status) {
      where.status = status;
    }

    return where;
  },

  prepare: async (data, { existing }) => {
    const next = { ...data };

    const titleChanged = next.title && next.title !== existing?.title;
    if (next.slug) {
      next.slug = await uniqueSlug(prisma.slide, next.slug, { excludeId: existing?.id });
    } else if (!existing || titleChanged) {
      next.slug = await uniqueSlug(prisma.slide, next.title ?? existing?.title, {
        excludeId: existing?.id,
      });
    }

    return next;
  },

  // A call to action needs both halves to be usable, so the page is told
  // plainly whether it has one rather than having to check two fields.
  transform: (row) => ({ ...row, hasCta: Boolean(row.ctaLabel && row.ctaHref) }),
});

export const publicSlides = Router();
publicSlides.get('/', validateQuery(listQuerySchema), controller.list);
publicSlides.get('/:idOrSlug', controller.getOne);

export const adminSlides = Router();
adminSlides.use(requireAuth, requireAdmin);
adminSlides.get('/', validateQuery(listQuerySchema), controller.list);
adminSlides.get('/:idOrSlug', controller.getOne);
adminSlides.post('/', validateBody(slideSchema), controller.create);
adminSlides.patch('/:id', validateBody(slideUpdateSchema), controller.update);
adminSlides.delete('/:id', controller.remove);
