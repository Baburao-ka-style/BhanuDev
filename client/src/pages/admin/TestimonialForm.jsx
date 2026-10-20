import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Input, Loading, Notice, Select } from '../../components/ds/index.jsx';
import { AdminHeader, DeleteButton } from '../../components/admin/bits.jsx';
import { useApi } from '../../lib/useApi.js';
import { api } from '../../lib/api.js';

const BLANK = {
  name: '',
  slug: '',
  context: '',
  quote: '',
  status: 'draft',
  order: 0,
};

export default function TestimonialForm() {
  const { id } = useParams();
  const isNew = id === 'new';
  const navigate = useNavigate();

  const { data, loading, error: loadError } = useApi(isNew ? null : `/admin/testimonials/${id}`);

  const [form, setForm] = useState(BLANK);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!data?.item) return;
    setForm({ ...BLANK, ...data.item });
  }, [data]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      name: form.name,
      slug: form.slug || undefined,
      context: form.context,
      quote: form.quote,
      status: form.status,
      order: Number(form.order) || 0,
    };

    try {
      if (isNew) {
        const res = await api.post('/admin/testimonials', payload);
        navigate(`/admin/testimonials/${res.item.id}`, { replace: true });
      } else {
        await api.patch(`/admin/testimonials/${id}`, payload);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!isNew && loading) return <Loading label="Loading testimonial" />;
  if (!isNew && loadError) return <Notice tone="danger">{loadError.message}</Notice>;

  return (
    <form onSubmit={save}>
      <AdminHeader eyebrow={isNew ? 'New testimonial' : 'Edit testimonial'} title={form.name || 'Untitled testimonial'}>
        <Button variant="ghost" to="/admin/testimonials">Back</Button>
        <Button type="submit" disabled={saving} onClick={undefined}>
          {saving ? 'Saving…' : 'Save'}
        </Button>
      </AdminHeader>

      {error && <Notice tone="danger" style={{ marginTop: 'var(--sp-10)' }}>{error}</Notice>}

      <div className="grid gap-24 lg:grid-cols-[1.5fr_1fr]" style={{ marginTop: 'var(--sp-16)' }}>
        <div className="grid content-start gap-10">
          <Input
            label="Quote"
            multiline
            rows={6}
            value={form.quote}
            onChange={set('quote')}
            required
            hint="The client's own words, exactly as they gave them. No quotation marks: the page adds them."
          />

          <Input
            label="Name"
            value={form.name}
            onChange={set('name')}
            required
            hint="Who said it, as it should be printed."
          />

          <Input
            label="Context"
            value={form.context}
            onChange={set('context')}
            hint="The line under the name, e.g. Homeowner, Ahmedabad. Optional."
          />
        </div>

        <aside className="grid content-start gap-10">
          <Select label="Status" value={form.status} onChange={set('status')} options={['draft', 'published']} />

          <Input
            label="Sort order"
            type="number"
            value={form.order}
            onChange={set('order')}
            hint="Lower numbers are shown first."
          />

          <Input
            label="Slug"
            value={form.slug}
            onChange={set('slug')}
            hint="Leave blank to generate from the name."
          />

          <Notice>
            Published testimonials appear on the expertise page, under the
            process. Drafts are kept here and not shown.
          </Notice>

          {!isNew && (
            <div style={{ borderTop: '1px solid var(--line-hairline)', paddingTop: 'var(--sp-8)' }}>
              <DeleteButton
                label="Delete testimonial"
                onDelete={async () => {
                  await api.delete(`/admin/testimonials/${id}`);
                  navigate('/admin/testimonials', { replace: true });
                }}
              />
            </div>
          )}
        </aside>
      </div>
    </form>
  );
}
