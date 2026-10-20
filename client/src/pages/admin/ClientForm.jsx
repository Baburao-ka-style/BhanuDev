import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Input, Loading, Notice, Select } from '../../components/ds/index.jsx';
import { AdminHeader, DeleteButton, ImageField } from '../../components/admin/bits.jsx';
import { useApi } from '../../lib/useApi.js';
import { api } from '../../lib/api.js';

const BLANK = {
  name: '',
  slug: '',
  caption: '',
  logo: '',
  status: 'draft',
  order: 0,
};

export default function ClientForm() {
  const { id } = useParams();
  const isNew = id === 'new';
  const navigate = useNavigate();

  const { data, loading, error: loadError } = useApi(isNew ? null : `/admin/clients/${id}`);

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
      caption: form.caption,
      logo: form.logo,
      status: form.status,
      order: Number(form.order) || 0,
    };

    try {
      if (isNew) {
        const res = await api.post('/admin/clients', payload);
        navigate(`/admin/clients/${res.item.id}`, { replace: true });
      } else {
        await api.patch(`/admin/clients/${id}`, payload);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!isNew && loading) return <Loading label="Loading client" />;
  if (!isNew && loadError) return <Notice tone="danger">{loadError.message}</Notice>;

  return (
    <form onSubmit={save}>
      <AdminHeader eyebrow={isNew ? 'New client' : 'Edit client'} title={form.name || 'Unnamed client'}>
        <Button variant="ghost" to="/admin/clients">Back</Button>
        <Button type="submit" disabled={saving} onClick={undefined}>
          {saving ? 'Saving…' : 'Save'}
        </Button>
      </AdminHeader>

      {error && <Notice tone="danger" style={{ marginTop: 'var(--sp-10)' }}>{error}</Notice>}

      <div className="grid gap-24 lg:grid-cols-[1.5fr_1fr]" style={{ marginTop: 'var(--sp-16)' }}>
        <div className="grid content-start gap-10">
          <Input
            label="Name"
            value={form.name}
            onChange={set('name')}
            required
            hint="Shown on the card exactly as typed."
          />

          <Input
            label="Caption"
            value={form.caption}
            onChange={set('caption')}
            hint="The small line under the name, e.g. Hospitality. Goa. Optional."
          />

          <ImageField
            label="Logo"
            value={form.logo}
            onChange={(logo) => setForm((f) => ({ ...f, logo }))}
            hint="Optional. A square mark on a light ground reads best. Without one the card shows the name's initials."
          />
        </div>

        <aside className="grid content-start gap-10">
          <Select label="Status" value={form.status} onChange={set('status')} options={['draft', 'published']} />

          <Input
            label="Sort order"
            type="number"
            value={form.order}
            onChange={set('order')}
            hint="Lower numbers scroll past first."
          />

          <Input
            label="Slug"
            value={form.slug}
            onChange={set('slug')}
            hint="Leave blank to generate from the name."
          />

          <Notice>
            Published clients appear in the marquee on the home page, under
            Who we build for. Drafts are kept here and not shown.
          </Notice>

          {!isNew && (
            <div style={{ borderTop: '1px solid var(--line-hairline)', paddingTop: 'var(--sp-8)' }}>
              <DeleteButton
                label="Delete client"
                onDelete={async () => {
                  await api.delete(`/admin/clients/${id}`);
                  navigate('/admin/clients', { replace: true });
                }}
              />
            </div>
          )}
        </aside>
      </div>
    </form>
  );
}
