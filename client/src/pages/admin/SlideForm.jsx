import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Input, Loading, Notice, Select } from '../../components/ds/index.jsx';
import { AdminHeader, ImageField } from '../../components/admin/bits.jsx';
import { useApi } from '../../lib/useApi.js';
import { api } from '../../lib/api.js';

const BLANK = {
  title: '',
  slug: '',
  caption: '',
  image: '',
  ctaLabel: '',
  ctaHref: '',
  startsAt: '',
  endsAt: '',
  status: 'draft',
  order: 0,
};

/** A date input wants YYYY-MM-DD; the API returns an ISO timestamp. */
const toDateInput = (v) => {
  if (!v) return '';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
};

export default function SlideForm() {
  const { id } = useParams();
  const isNew = id === 'new';
  const navigate = useNavigate();

  const { data, loading, error: loadError } = useApi(isNew ? null : `/admin/slides/${id}`);

  const [form, setForm] = useState(BLANK);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!data?.item) return;
    const s = data.item;
    setForm({
      ...BLANK,
      ...s,
      startsAt: toDateInput(s.startsAt),
      endsAt: toDateInput(s.endsAt),
    });
  }, [data]);

  const set = (field) => (e) => {
    const value = e?.target?.value ?? e;
    setForm((f) => ({ ...f, [field]: value }));
  };

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      title: form.title,
      slug: form.slug || undefined,
      caption: form.caption,
      image: form.image,
      ctaLabel: form.ctaLabel,
      ctaHref: form.ctaHref,
      // An empty date field means "no bound", which the API stores as null.
      startsAt: form.startsAt === '' ? null : form.startsAt,
      endsAt: form.endsAt === '' ? null : form.endsAt,
      status: form.status,
      order: Number(form.order) || 0,
    };

    try {
      if (isNew) {
        const res = await api.post('/admin/slides', payload);
        navigate(`/admin/slides/${res.item.id}`, { replace: true });
      } else {
        await api.patch(`/admin/slides/${id}`, payload);
      }
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!isNew && loading) return <Loading label="Loading slide" />;
  if (!isNew && loadError) return <Notice tone="danger">{loadError.message}</Notice>;

  const halfCta = Boolean(form.ctaLabel) !== Boolean(form.ctaHref);

  return (
    <form onSubmit={save}>
      <AdminHeader eyebrow={isNew ? 'New slide' : 'Edit slide'} title={form.title || 'Untitled slide'}>
        <Button variant="ghost" to="/admin/slides">Back</Button>
        <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
      </AdminHeader>

      {error && <Notice tone="danger" style={{ marginTop: 'var(--sp-10)' }}>{error}</Notice>}

      <div className="grid gap-24 lg:grid-cols-[1.5fr_1fr]" style={{ marginTop: 'var(--sp-16)' }}>
        <div className="grid content-start gap-10">
          <Input label="Title" value={form.title} onChange={set('title')} required hint="Shown large on the slide." />
          <Input
            label="Caption"
            value={form.caption}
            onChange={set('caption')}
            hint="One line under the title. Optional."
          />

          <ImageField
            label="Slide image"
            value={form.image}
            onChange={(v) => setForm((f) => ({ ...f, image: v }))}
            hint="Full bleed behind the text. Without one the slide uses a tonal plate."
          />

          <div className="grid gap-10 sm:grid-cols-2">
            <Input label="Button label" value={form.ctaLabel} onChange={set('ctaLabel')} hint="Optional." />
            <Input label="Button link" value={form.ctaHref} onChange={set('ctaHref')} placeholder="/contact" hint="A path on this site, or a full URL." />
          </div>

          {halfCta && (
            <Notice tone="danger">
              A button needs both a label and a link. With only one filled in, no button is shown.
            </Notice>
          )}
        </div>

        <div className="grid content-start gap-10">
          <Select label="Status" value={form.status} onChange={set('status')} options={['draft', 'published']} />

          <Input
            label="Order"
            type="number"
            value={form.order}
            onChange={set('order')}
            hint="Lower numbers appear first, ahead of the featured projects."
          />

          <Input
            label="Starts"
            type="date"
            value={form.startsAt}
            onChange={set('startsAt')}
            hint="Leave blank to start immediately."
          />
          <Input
            label="Ends"
            type="date"
            value={form.endsAt}
            onChange={set('endsAt')}
            hint="Leave blank to run until you unpublish it."
          />

          <Notice>
            A published slide only appears inside its dates. An offer stops
            showing on its end date without anyone having to remember.
          </Notice>

          <Input
            label="Slug"
            value={form.slug}
            onChange={set('slug')}
            hint="Leave blank to generate from the title."
          />
        </div>
      </div>
    </form>
  );
}
