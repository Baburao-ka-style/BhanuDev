import { Router } from 'express';
import { prisma } from '../config/db.js';
import { crudFactory } from '../controllers/crudFactory.js';
import { uniqueSlug } from '../lib/slug.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { blogSchema, blogUpdateSchema, listQuerySchema } from '../schemas.js';

const readingMinutes = (content) => {
  const words = String(content ?? '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
};

const controller = crudFactory({
  delegate: prisma.blog,
  name: 'Post',
  searchFields: ['title', 'excerpt', 'content', 'author'],
  defaultOrderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],

  buildWhere: ({ isAdmin, status, tag, kind }) => {
    const where = {};
    if (!isAdmin) where.status = 'published';
    else if (status) where.status = status;

    if (kind) where.kind = kind;
    // `tags` is a JSON array column; array_contains is Prisma's MySQL JSON filter.
    if (tag) where.tags = { array_contains: tag };
    return where;
  },

  prepare: async (data, { existing }) => {
    const next = { ...data };

    const titleChanged = next.title && next.title !== existing?.title;
    if (next.slug) {
      next.slug = await uniqueSlug(prisma.blog, next.slug, { excludeId: existing?.id });
    } else if (!existing || titleChanged) {
      next.slug = await uniqueSlug(prisma.blog, next.title ?? existing?.title, {
        excludeId: existing?.id,
      });
    }

    // Stamp publishedAt the first time a post goes live; clear it if pulled back to draft.
    if (next.status === 'published' && !existing?.publishedAt) next.publishedAt = new Date();
    if (next.status === 'draft') next.publishedAt = null;

    return next;
  },

  transform: (row) => ({ ...row, readingMinutes: readingMinutes(row.content) }),
});

export const publicBlogs = Router();
publicBlogs.get('/', validateQuery(listQuerySchema), controller.list);
publicBlogs.get('/:idOrSlug', controller.getOne);

export const adminBlogs = Router();
adminBlogs.use(requireAuth, requireAdmin);
adminBlogs.get('/', validateQuery(listQuerySchema), controller.list);
adminBlogs.get('/:idOrSlug', controller.getOne);
adminBlogs.post('/', validateBody(blogSchema), controller.create);
adminBlogs.patch('/:id', validateBody(blogUpdateSchema), controller.update);
adminBlogs.delete('/:id', controller.remove);
