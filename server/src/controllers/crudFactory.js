import { ApiError } from '../middleware/errors.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const isNumericId = (value) => /^\d+$/.test(value);

/**
 * Builds the standard list/read/create/update/delete handlers shared by
 * Projects and Blogs.
 *
 * @param delegate       a Prisma model delegate, e.g. prisma.project
 * @param name           label used in "not found" messages
 * @param searchFields   columns the `?q=` filter searches with LIKE
 * @param defaultOrderBy Prisma orderBy clause
 * @param buildWhere     turns validated query params into a Prisma `where`
 * @param prepare        async hook to massage data before create/update
 *                       (slug generation, publishedAt stamping)
 * @param transform      shapes a row on the way out (computed fields)
 */
export function crudFactory({
  delegate,
  name,
  searchFields = [],
  defaultOrderBy = [{ createdAt: 'desc' }],
  buildWhere,
  prepare,
  transform = (row) => row,
}) {
  const list = asyncHandler(async (req, res) => {
    const { page, limit, q, ...rest } = req.validatedQuery ?? {};
    const where = buildWhere ? buildWhere({ ...rest, isAdmin: Boolean(req.user) }) : {};

    // Prisma parameterizes `contains`, and MySQL's default utf8mb4_0900_ai_ci
    // collation makes it case-insensitive.
    //
    // Pushed onto AND rather than assigned to `where.OR`: buildWhere may already
    // have used OR for its own purposes (jobs use it to hide closed roles), and
    // assigning would silently discard that condition.
    if (q && searchFields.length) {
      where.AND = [
        ...(where.AND ?? []),
        { OR: searchFields.map((field) => ({ [field]: { contains: q } })) },
      ];
    }

    const [items, total] = await Promise.all([
      delegate.findMany({
        where,
        orderBy: defaultOrderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      delegate.count({ where }),
    ]);

    res.json({
      items: items.map(transform),
      total,
      page,
      limit,
      pages: Math.ceil(total / limit) || 1,
    });
  });

  // Accepts either a numeric id or a slug, so public pages can use pretty URLs.
  const getOne = asyncHandler(async (req, res) => {
    const { idOrSlug } = req.params;
    const where = isNumericId(idOrSlug) ? { id: Number(idOrSlug) } : { slug: idOrSlug };

    const item = await delegate.findFirst({
      // Visitors only ever reach published rows, whatever the URL says.
      where: req.user ? where : { ...where, status: 'published' },
    });
    if (!item) throw new ApiError(404, `${name} not found`);
    res.json({ item: transform(item) });
  });

  const create = asyncHandler(async (req, res) => {
    const data = prepare ? await prepare(req.body, { existing: null }) : req.body;
    const item = await delegate.create({ data });
    res.status(201).json({ item: transform(item) });
  });

  const update = asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const existing = await delegate.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, `${name} not found`);

    const data = prepare ? await prepare(req.body, { existing }) : req.body;
    const item = await delegate.update({ where: { id }, data });
    res.json({ item: transform(item) });
  });

  const remove = asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const existing = await delegate.findUnique({ where: { id }, select: { id: true } });
    if (!existing) throw new ApiError(404, `${name} not found`);

    await delegate.delete({ where: { id } });
    res.json({ ok: true, id });
  });

  return { list, getOne, create, update, remove };
}
