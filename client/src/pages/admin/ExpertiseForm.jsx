import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Input, Loading, Notice, Select } from '../../components/ds/index.jsx';
import { AdminHeader, BulletList, DeleteButton, ImageField } from '../../components/admin/bits.jsx';
import { useApi } from '../../lib/useApi.js';
import { api } from '../../lib/api.js';

const BLANK = {
  title: '',
  slug: '',
  body: '',
  lines: [],
  material: '',
  image: '',
  status: 'draft',
  order: 0,
};

export default function ExpertiseForm() {
  const { id } = useParams();
  const isNew = id === 'new';
  const navigate = useNavigate();

  const { data, loading, error: loadError } = useApi(isNew ? null : `/admin/services/${id}`);

  const [form, setForm] = useState(BLANK);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!data?.item) return;
    const s = data.item;
    setForm({ ...BLANK, ...s, lines: Array.isArray(s.lines) ? s.lines : [] });
  }, [data]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      title: form.title,
      slug: form.slug || undefined,
      body: form.body,
      lines: form.lines,
      material: form.material,
      image: form.image,
      status: form.status,
      order: Number(form.order) || 0,
    };

    try {
      if (isNew) {
        const res = await api.post('/admin/services', payload);
        navigate(`/admin/expertise/${res.item.id}`, { replace: true });
      } else {
        await api.patch(`/admin/services/${id}`, payload);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!isNew && loading) return <Loading label="Loading bay" />;
  if (!isNew && loadError) return <Notice tone="danger">{loadError.message}</Notice>;

  return (
    <form onSubmit={save}>
      <AdminHeader eyebrow={isNew ? 'New bay' : 'Edit bay'} title={form.title || 'Untitled bay'}>
        <Button variant="ghost" to="/admin/expertise">Back</Button>
        <Button type="submit" disabled={saving} onClick={undefined}>
          {saving ? 'Saving…' : 'Save'}
        </Button>
      </AdminHeader>

      {error && <Notice tone="danger" style={{ marginTop: 'var(--sp-10)' }}>{error}</Notice>}

      <div className="grid gap-24 lg:grid-cols-[1.5fr_1fr]" style={{ marginTop: 'var(--sp-16)' }}>
        <div className="grid content-start gap-10">
          <Input
            label="Title"
            value={form.title}
            onChange={set('title')}
            required
            hint="The name of the bay, on the Expertise page and in the site menu."
          />
          <Input
            label="Body"
            multiline
            rows={6}
            value={form.body}
            onChange={set('body')}
            hint="The paragraph under the title. Blank lines separate paragraphs."
          />

          <BulletList
            label="What it covers"
            value={form.lines}
            onChange={(v) => setForm((f) => ({ ...f, lines: v }))}
            placeholder="Add a capability"
            empty="No capabilities yet. They list under the copy, two to a row."
          />

          <Input
            label="Closing line"
            value={form.material}
            onChange={set('material')}
            hint="One line about the material or the method. Set in italics at the end of the bay."
          />

          <ImageField
            label="Photograph"
            value={form.image}
            onChange={(v) => setForm((f) => ({ ...f, image: v }))}
            hint="Shown beside the copy, and on the home page card. Without one the bay falls back to a tonal plate."
          />
        </div>

        <aside className="grid content-start gap-10">
          <Select label="Status" value={form.status} onChange={set('status')} options={['draft', 'published']} />

          <Input
            label="Sort order"
            type="number"
            value={form.order}
            onChange={set('order')}
            hint="Lower numbers come first. The order here is the numbering on the page: first published is Bay 01."
          />

          <Input
            label="Slug"
            value={form.slug}
            onChange={set('slug')}
            hint="Leave blank to generate from the title."
          />

          <Notice>
            A bay appears on the Expertise page, as a card on the home page, and
            in the Expertise menu in the navigation. Only published bays are shown.
          </Notice>

          {!isNew && (
            <div style={{ borderTop: '1px solid var(--line-hairline)', paddingTop: 'var(--sp-8)' }}>
              <DeleteButton
                label="Delete bay"
                onDelete={async () => {
                  await api.delete(`/admin/services/${id}`);
                  navigate('/admin/expertise', { replace: true });
                }}
              />
            </div>
          )}
        </aside>
      </div>
    </form>
  );
}
