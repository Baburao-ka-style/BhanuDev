import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Input, Loading, Notice, Select, EYEBROW } from '../../components/ds/index.jsx';
import { AdminHeader, DeleteButton, GalleryField, ImageField } from '../../components/admin/bits.jsx';
import { useApi } from '../../lib/useApi.js';
import { api } from '../../lib/api.js';

const DISCIPLINES = ['Residential', 'Commercial', 'Hospitality', 'Additional'];

const BLANK = {
  title: '',
  slug: '',
  discipline: 'Residential',
  year: '',
  client: '',
  location: '',
  summary: '',
  description: '',
  coverImage: '',
  gallery: [],
  featured: false,
  status: 'draft',
  order: 0,
};

export default function ProjectForm() {
  const { id } = useParams();
  const isNew = id === 'new';
  const navigate = useNavigate();

  const { data, loading, error: loadError } = useApi(isNew ? null : `/admin/projects/${id}`);

  const [form, setForm] = useState(BLANK);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!data?.item) return;
    const p = data.item;
    setForm({
      ...BLANK,
      ...p,
      year: p.year ?? '',
      gallery: Array.isArray(p.gallery) ? p.gallery : [],
    });
  }, [data]);

  const set = (field) => (e) => {
    const value = e?.target?.type === 'checkbox' ? e.target.checked : e?.target?.value ?? e;
    setForm((f) => ({ ...f, [field]: value }));
  };

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    // Only send what the API accepts; server-managed fields would be rejected.
    const payload = {
      title: form.title,
      slug: form.slug || undefined,
      discipline: form.discipline,
      year: form.year === '' ? null : Number(form.year),
      client: form.client,
      location: form.location,
      summary: form.summary,
      description: form.description,
      coverImage: form.coverImage,
      gallery: form.gallery,
      featured: form.featured,
      status: form.status,
      order: Number(form.order) || 0,
    };

    try {
      if (isNew) {
        const res = await api.post('/admin/projects', payload);
        navigate(`/admin/projects/${res.item.id}`, { replace: true });
      } else {
        await api.patch(`/admin/projects/${id}`, payload);
      }
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!isNew && loading) return <Loading label="Loading project" />;
  if (!isNew && loadError) return <Notice tone="danger">{loadError.message}</Notice>;

  return (
    <form onSubmit={save}>
      <AdminHeader eyebrow={isNew ? 'New project' : 'Edit project'} title={form.title || 'Untitled project'}>
        <Button variant="ghost" to="/admin/projects">Back</Button>
        <Button type="submit" disabled={saving} onClick={undefined}>
          {saving ? 'Saving…' : 'Save'}
        </Button>
      </AdminHeader>

      {error && <Notice tone="danger" style={{ marginTop: 'var(--sp-10)' }}>{error}</Notice>}

      <div className="grid gap-24 lg:grid-cols-[1.5fr_1fr]" style={{ marginTop: 'var(--sp-16)' }}>
        <div className="grid content-start gap-10">
          <Input label="Title" value={form.title} onChange={set('title')} required />
          <Input
            label="Slug"
            value={form.slug}
            onChange={set('slug')}
            hint="Leave blank to generate from the title. Changing it changes the public URL."
          />
          <Input
            label="Summary"
            value={form.summary}
            onChange={set('summary')}
            hint="One or two sentences, shown above the description."
          />
          <Input
            label="Description"
            multiline
            rows={10}
            value={form.description}
            onChange={set('description')}
            hint="Three sentences at most; the photography does the rest."
          />
          <ImageField
            label="Cover image"
            value={form.coverImage}
            onChange={(v) => setForm((f) => ({ ...f, coverImage: v }))}
            hint="Shown on the project card and detail hero."
          />
          <GalleryField value={form.gallery} onChange={(v) => setForm((f) => ({ ...f, gallery: v }))} />
        </div>

        <aside className="grid content-start gap-10">
          <Select label="Status" value={form.status} onChange={set('status')} options={['draft', 'published']} />
          <Select label="Discipline" value={form.discipline} onChange={set('discipline')} options={DISCIPLINES} />
          <Input label="Location" value={form.location} onChange={set('location')} />
          <Input label="Year" type="number" value={form.year} onChange={set('year')} placeholder="2025" />
          <Input label="Client" value={form.client} onChange={set('client')} hint="Optional, not shown publicly unless set." />
          <Input
            label="Sort order"
            type="number"
            value={form.order}
            onChange={set('order')}
            hint="Lower numbers appear first."
          />

          <label className="flex items-center gap-3" style={{ cursor: 'pointer' }}>
            <input type="checkbox" checked={form.featured} onChange={set('featured')} style={{ accentColor: 'var(--accent)' }} />
            <span style={{ ...EYEBROW, color: 'var(--bone-300)' }}>Feature on the home page</span>
          </label>

          {!isNew && (
            <div style={{ borderTop: '1px solid var(--line-hairline)', paddingTop: 'var(--sp-8)' }}>
              <DeleteButton
                label="Delete project"
                onDelete={async () => {
                  await api.delete(`/admin/projects/${id}`);
                  navigate('/admin/projects', { replace: true });
                }}
              />
            </div>
          )}
        </aside>
      </div>
    </form>
  );
}

/** Gallery is a JSON array of URLs; edited as a simple add/remove list. */
