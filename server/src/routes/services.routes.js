import { Router } from 'express';
import { prisma } from '../config/db.js';
import { crudFactory } from '../controllers/crudFactory.js';
import { uniqueSlug } from '../lib/slug.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { serviceSchema, serviceUpdateSchema, listQuerySchema } from '../schemas.js';

const controller = crudFactory({
  delegate: prisma.service,
  name: 'Service',
  searchFields: ['title', 'body', 'material'],
  // The order set in the admin is the order of the bays on the page, and with
  // it the 01, 02, 03 they are numbered by.
  defaultOrderBy: [{ order: 'asc' }, { createdAt: 'asc' }],

  buildWhere: ({ isAdmin, status }) => {
    const where = {};
    if (!isAdmin) where.status = 'published';
    else if (status) where.status = status;
    return where;
  },

  prepare: async (data, { existing }) => {
    const next = { ...data };

    // Regenerate the slug when the title changes, unless one was supplied by hand.
    const titleChanged = next.title && next.title !== existing?.title;
    if (next.slug) {
      next.slug = await uniqueSlug(prisma.service, next.slug, { excludeId: existing?.id });
    } else if (!existing || titleChanged) {
      next.slug = await uniqueSlug(prisma.service, next.title ?? existing?.title, {
        excludeId: existing?.id,
      });
    }
    return next;
  },
});

export const publicServices = Router();
publicServices.get('/', validateQuery(listQuerySchema), controller.list);
publicServices.get('/:idOrSlug', controller.getOne);

export const adminServices = Router();
adminServices.use(requireAuth, requireAdmin);
adminServices.get('/', validateQuery(listQuerySchema), controller.list);
adminServices.get('/:idOrSlug', controller.getOne);
adminServices.post('/', validateBody(serviceSchema), controller.create);
adminServices.patch('/:id', validateBody(serviceUpdateSchema), controller.update);
adminServices.delete('/:id', controller.remove);
