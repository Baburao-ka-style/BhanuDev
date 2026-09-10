import slugify from 'slugify';

/**
 * Builds a URL slug from `source` that no other row in `delegate` is using.
 * Collisions get a -2, -3, ... suffix. Pass `excludeId` when updating so a row
 * doesn't collide with itself.
 */
export async function uniqueSlug(delegate, source, { excludeId } = {}) {
  const base = slugify(String(source ?? ''), { lower: true, strict: true }) || 'item';
  let candidate = base;
  let n = 1;

  for (;;) {
    const clash = await delegate.findFirst({
      where: excludeId ? { slug: candidate, NOT: { id: excludeId } } : { slug: candidate },
      select: { id: true },
    });
    if (!clash) return candidate;
    n += 1;
    candidate = `${base}-${n}`;
  }
}
