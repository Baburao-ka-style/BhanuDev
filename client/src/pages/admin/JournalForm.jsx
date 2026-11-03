import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Input, Loading, Notice, Select, Tag, EYEBROW } from '../../components/ds/index.jsx';
import { AdminHeader, DeleteButton, ImageField } from '../../components/admin/bits.jsx';
import { useApi } from '../../lib/useApi.js';
import { api } from '../../lib/api.js';

// The design's journal cards carry one of these as a brass tag.
const KINDS = ['Material', 'Practice', 'Light', 'Project', 'Workshop'];

const BLANK = {
  title: '',
  slug: '',
  kind: 'Practice',
  excerpt: '',
  content: '',
  coverImage: '',
  tags: [],
  author: 'Bhanu Enterprise',
  status: 'draft',
};

export default function JournalForm() {
  const { id } = useParams();
  const isNew = id === 'new';
  const navigate = useNavigate();

  const { data, loading, error: loadError } = useApi(isNew ? null : `/admin/blogs/${id}`);

  const [form, setForm] = useState(BLANK);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [tagDraft, setTagDraft] = useState('');

  useEffect(() => {
    if (!data?.item) return;
    const b = data.item;
    setForm({ ...BLANK, ...b, tags: Array.isArray(b.tags) ? b.tags : [] });
  }, [data]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      title: form.title,
      slug: form.slug || undefined,
      kind: form.kind,
      excerpt: form.excerpt,
      content: form.content,
      coverImage: form.coverImage,
      tags: form.tags,
      author: form.author,
      status: form.status,
    };

    try {
      if (isNew) {
        const res = await api.post('/admin/blogs', payload);
        navigate(`/admin/journal/${res.item.id}`, { replace: true });
      } else {
        await api.patch(`/admin/blogs/${id}`, payload);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function addTag() {
    const t = tagDraft.trim();
    if (!t || form.tags.includes(t)) return;
    setForm((f) => ({ ...f, tags: [...f.tags, t] }));
    setTagDraft('');
  }

  if (!isNew && loading) return <Loading label="Loading entry" />;
  if (!isNew && loadError) return <Notice tone="danger">{loadError.message}</Notice>;

  const words = String(form.content).trim().split(/\s+/).filter(Boolean).length;

  return (
    <form onSubmit={save}>
      <AdminHeader eyebrow={isNew ? 'New entry' : 'Edit entry'} title={form.title || 'Untitled entry'}>
        <Button variant="ghost" to="/admin/journal">Back</Button>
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
            hint="Leave blank to generate from the title."
          />
          <Input
            label="Excerpt"
            multiline
            rows={3}
            value={form.excerpt}
            onChange={set('excerpt')}
            hint="Shown on the journal card and above the body."
          />
          <Input
            label="Body"
            multiline
            rows={18}
            value={form.content}
            onChange={set('content')}
            hint={`Plain text. Blank lines separate paragraphs. ${words} words · ${Math.max(1, Math.round(words / 200))} min read.`}
          />
          <ImageField
            label="Cover image"
            value={form.coverImage}
            onChange={(v) => setForm((f) => ({ ...f, coverImage: v }))}
          />
        </div>

        <aside className="grid content-start gap-10">
          <Select label="Status" value={form.status} onChange={set('status')} options={['draft', 'published']} />
          <Select label="Kind" value={form.kind} onChange={set('kind')} options={KINDS} />
          <Input label="Author" value={form.author} onChange={set('author')} />

          <div>
            <div style={{ ...EYEBROW, color: 'var(--bone-400)', marginBottom: 'var(--sp-4)' }}>Tags</div>
            <div className="flex flex-wrap gap-2" style={{ marginBottom: 'var(--sp-4)' }}>
              {form.tags.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, tags: f.tags.filter((x) => x !== t) }))}
                  style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                  title="Remove"
                >
                  <Tag>{t} ×</Tag>
                </button>
              ))}
              {form.tags.length === 0 && (
                <span style={{ font: 'var(--w-light) var(--fs-small)/1.5 var(--font-ui)', color: 'var(--bone-500)' }}>
                  No tags yet.
                </span>
              )}
            </div>
            <div className="flex items-end gap-3">
              <Input
                value={tagDraft}
                onChange={(e) => setTagDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag();
                  }
                }}
                placeholder="Add a tag"
                style={{ flex: 1 }}
              />
              <Button size="sm" variant="secondary" disabled={!tagDraft.trim()} onClick={addTag}>
                Add
              </Button>
            </div>
          </div>

          {!isNew && (
            <div style={{ borderTop: '1px solid var(--line-hairline)', paddingTop: 'var(--sp-8)' }}>
              <DeleteButton
                label="Delete entry"
                onDelete={async () => {
                  await api.delete(`/admin/blogs/${id}`);
                  navigate('/admin/journal', { replace: true });
                }}
              />
            </div>
          )}
        </aside>
      </div>
    </form>
  );
}
