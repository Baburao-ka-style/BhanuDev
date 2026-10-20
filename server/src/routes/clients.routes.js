import { Router } from 'express';
import { prisma } from '../config/db.js';
import { crudFactory } from '../controllers/crudFactory.js';
import { uniqueSlug } from '../lib/slug.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { clientSchema, clientUpdateSchema, listQuerySchema } from '../schemas.js';

const controller = crudFactory({
  delegate: prisma.client,
  name: 'Client',
  searchFields: ['name', 'caption'],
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
      next.slug = await uniqueSlug(prisma.client, next.slug, { excludeId: existing?.id });
    } else if (!existing || nameChanged) {
      next.slug = await uniqueSlug(prisma.client, next.name ?? existing?.name, {
        excludeId: existing?.id,
      });
    }
    return next;
  },
});

export const publicClients = Router();
publicClients.get('/', validateQuery(listQuerySchema), controller.list);
publicClients.get('/:idOrSlug', controller.getOne);

export const adminClients = Router();
adminClients.use(requireAuth, requireAdmin);
adminClients.get('/', validateQuery(listQuerySchema), controller.list);
adminClients.get('/:idOrSlug', controller.getOne);
adminClients.post('/', validateBody(clientSchema), controller.create);
adminClients.patch('/:id', validateBody(clientUpdateSchema), controller.update);
adminClients.delete('/:id', controller.remove);
