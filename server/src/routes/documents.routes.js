import { Router } from 'express';
import { prisma } from '../config/db.js';
import { crudFactory } from '../controllers/crudFactory.js';
import { uniqueSlug } from '../lib/slug.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { documentSchema, documentUpdateSchema, listQuerySchema } from '../schemas.js';

const controller = crudFactory({
  delegate: prisma.document,
  name: 'Document',
  searchFields: ['title'],
  defaultOrderBy: [{ order: 'asc' }, { createdAt: 'asc' }],

  buildWhere: ({ isAdmin, status }) => {
    const where = {};
    if (!isAdmin) where.status = 'published';
    else if (status) where.status = status;
    return where;
  },

  prepare: async (data, { existing }) => {
    const next = { ...data };

    const titleChanged = next.title && next.title !== existing?.title;
    if (next.slug) {
      next.slug = await uniqueSlug(prisma.document, next.slug, { excludeId: existing?.id });
    } else if (!existing || titleChanged) {
      next.slug = await uniqueSlug(prisma.document, next.title ?? existing?.title, {
        excludeId: existing?.id,
      });
    }
    return next;
  },
});

export const publicDocuments = Router();
publicDocuments.get('/', validateQuery(listQuerySchema), controller.list);
publicDocuments.get('/:idOrSlug', controller.getOne);

export const adminDocuments = Router();
adminDocuments.use(requireAuth, requireAdmin);
adminDocuments.get('/', validateQuery(listQuerySchema), controller.list);
adminDocuments.get('/:idOrSlug', controller.getOne);
adminDocuments.post('/', validateBody(documentSchema), controller.create);
adminDocuments.patch('/:id', validateBody(documentUpdateSchema), controller.update);
adminDocuments.delete('/:id', controller.remove);
