import { Router } from 'express';
import { prisma } from '../config/db.js';
import { crudFactory } from '../controllers/crudFactory.js';
import { uniqueSlug } from '../lib/slug.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { testimonialSchema, testimonialUpdateSchema, listQuerySchema } from '../schemas.js';

const controller = crudFactory({
  delegate: prisma.testimonial,
  name: 'Testimonial',
  searchFields: ['name', 'context', 'quote'],
  defaultOrderBy: [{ order: 'asc' }, { createdAt: 'asc' }],

  buildWhere: ({ isAdmin, status }) => {
    const where = {};
    if (!isAdmin) where.status = 'published';
    else if (status) where.status = status;
    return where;
  },

  prepare: async (data, { existing }) => {
    const next = { ...data };

    const nameChanged = next.name && next.name !== existing?.name;
    if (next.slug) {
      next.slug = await uniqueSlug(prisma.testimonial, next.slug, { excludeId: existing?.id });
    } else if (!existing || nameChanged) {
      next.slug = await uniqueSlug(prisma.testimonial, next.name ?? existing?.name, {
        excludeId: existing?.id,
      });
    }
    return next;
  },
});

export const publicTestimonials = Router();
publicTestimonials.get('/', validateQuery(listQuerySchema), controller.list);
publicTestimonials.get('/:idOrSlug', controller.getOne);

export const adminTestimonials = Router();
adminTestimonials.use(requireAuth, requireAdmin);
adminTestimonials.get('/', validateQuery(listQuerySchema), controller.list);
adminTestimonials.get('/:idOrSlug', controller.getOne);
adminTestimonials.post('/', validateBody(testimonialSchema), controller.create);
adminTestimonials.patch('/:id', validateBody(testimonialUpdateSchema), controller.update);
adminTestimonials.delete('/:id', controller.remove);
