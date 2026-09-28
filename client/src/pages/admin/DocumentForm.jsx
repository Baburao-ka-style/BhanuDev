import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Input, Loading, Notice, Select } from '../../components/ds/index.jsx';
import { AdminHeader, DeleteButton, FileField } from '../../components/admin/bits.jsx';
import { useApi } from '../../lib/useApi.js';
import { api } from '../../lib/api.js';

const BLANK = {
  title: '',
  slug: '',
  file: '',
  size: 0,
  status: 'draft',
  order: 0,
};

export default function DocumentForm() {
  const { id } = useParams();
  const isNew = id === 'new';
  const navigate = useNavigate();

  const { data, loading, error: loadError } = useApi(isNew ? null : `/admin/documents/${id}`);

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
      title: form.title,
      slug: form.slug || undefined,
      file: form.file,
      size: Number(form.size) || 0,
      status: form.status,
      order: Number(form.order) || 0,
    };

    try {
      if (isNew) {
        const res = await api.post('/admin/documents', payload);
        navigate(`/admin/documents/${res.item.id}`, { replace: true });
      } else {
        await api.patch(`/admin/documents/${id}`, payload);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!isNew && loading) return <Loading label="Loading file" />;
  if (!isNew && loadError) return <Notice tone="danger">{loadError.message}</Notice>;

  return (
    <form onSubmit={save}>
      <AdminHeader eyebrow={isNew ? 'New download' : 'Edit download'} title={form.title || 'Untitled download'}>
        <Button variant="ghost" to="/admin/documents">Back</Button>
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
            hint="What the link says on the About page."
          />

          <FileField
            label="File"
            value={form.file}
            size={form.size}
            onChange={({ file, size }) => setForm((f) => ({ ...f, file, size }))}
            hint="Upload a PDF, or paste the path to one that ships with the site."
          />
        </div>

        <aside className="grid content-start gap-10">
          <Select label="Status" value={form.status} onChange={set('status')} options={['draft', 'published']} />

          <Input
            label="Sort order"
            type="number"
            value={form.order}
            onChange={set('order')}
            hint="Lower numbers are listed first."
          />

          <Input
            label="Slug"
            value={form.slug}
            onChange={set('slug')}
            hint="Leave blank to generate from the title."
          />

          <Notice>
            Published files appear in the downloads section at the foot of the
            About page, with their size beside the name.
          </Notice>

          {!isNew && (
            <div style={{ borderTop: '1px solid var(--line-hairline)', paddingTop: 'var(--sp-8)' }}>
              <DeleteButton
                label="Delete download"
                onDelete={async () => {
                  await api.delete(`/admin/documents/${id}`);
                  navigate('/admin/documents', { replace: true });
                }}
              />
            </div>
          )}
        </aside>
      </div>
    </form>
  );
}
