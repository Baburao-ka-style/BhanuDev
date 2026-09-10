import { Router } from 'express';
import { prisma } from '../config/db.js';
import { crudFactory } from '../controllers/crudFactory.js';
import { uniqueSlug } from '../lib/slug.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { projectSchema, projectUpdateSchema, listQuerySchema } from '../schemas.js';

const controller = crudFactory({
  delegate: prisma.project,
  name: 'Project',
  searchFields: ['title', 'client', 'location', 'summary'],
  // The design orders the grid manually, newest first within the same rank.
  defaultOrderBy: [{ order: 'asc' }, { year: 'desc' }, { createdAt: 'desc' }],

  buildWhere: ({ isAdmin, status, discipline, featured }) => {
    const where = {};
    // Visitors only ever see published work; admins can filter by either state.
    if (!isAdmin) where.status = 'published';
    else if (status) where.status = status;

    if (discipline) where.discipline = discipline;
    if (featured) where.featured = featured === 'true';
    return where;
  },

  prepare: async (data, { existing }) => {
    const next = { ...data };

    // Regenerate the slug when the title changes, unless one was supplied by hand.
    const titleChanged = next.title && next.title !== existing?.title;
    if (next.slug) {
      next.slug = await uniqueSlug(prisma.project, next.slug, { excludeId: existing?.id });
    } else if (!existing || titleChanged) {
      next.slug = await uniqueSlug(prisma.project, next.title ?? existing?.title, {
        excludeId: existing?.id,
      });
    }
    return next;
  },
});

export const publicProjects = Router();
publicProjects.get('/', validateQuery(listQuerySchema), controller.list);
publicProjects.get('/:idOrSlug', controller.getOne);

export const adminProjects = Router();
adminProjects.use(requireAuth, requireAdmin);
adminProjects.get('/', validateQuery(listQuerySchema), controller.list);
adminProjects.get('/:idOrSlug', controller.getOne);
adminProjects.post('/', validateBody(projectSchema), controller.create);
adminProjects.patch('/:id', validateBody(projectUpdateSchema), controller.update);
adminProjects.delete('/:id', controller.remove);
