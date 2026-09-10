import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Input, Loading, Notice, Select, EYEBROW } from '../../components/ds/index.jsx';
import { AdminHeader, DeleteButton } from '../../components/admin/bits.jsx';
import { useApi } from '../../lib/useApi.js';
import { api } from '../../lib/api.js';
import { employmentLabel } from '../../lib/format.js';

const DEPARTMENTS = ['Design', 'Workshop', 'Site', 'Operations'];
const TYPES = ['FullTime', 'PartTime', 'Contract', 'Internship'].map((v) => ({
  value: v,
  label: employmentLabel(v),
}));

const BLANK = {
  title: '',
  slug: '',
  department: 'Design',
  employmentType: 'FullTime',
  location: 'Mumbai',
  experience: '',
  summary: '',
  description: '',
  responsibilities: [],
  requirements: [],
  openings: 1,
  status: 'draft',
  closesAt: '',
  order: 0,
};

/** Turns an ISO timestamp into the yyyy-mm-dd a date input expects. */
const toDateInput = (v) => (v ? new Date(v).toISOString().slice(0, 10) : '');

export default function CareersForm() {
  const { id } = useParams();
  const isNew = id === 'new';
  const navigate = useNavigate();

  const { data, loading, error: loadError } = useApi(isNew ? null : `/admin/jobs/${id}`);

  const [form, setForm] = useState(BLANK);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!data?.item) return;
    const j = data.item;
    setForm({
      ...BLANK,
      ...j,
      closesAt: toDateInput(j.closesAt),
      responsibilities: Array.isArray(j.responsibilities) ? j.responsibilities : [],
      requirements: Array.isArray(j.requirements) ? j.requirements : [],
    });
  }, [data]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      title: form.title,
      slug: form.slug || undefined,
      department: form.department,
      employmentType: form.employmentType,
      location: form.location,
      experience: form.experience,
      summary: form.summary,
      description: form.description,
      responsibilities: form.responsibilities,
      requirements: form.requirements,
      openings: Number(form.openings) || 1,
      status: form.status,
      closesAt: form.closesAt === '' ? null : form.closesAt,
      order: Number(form.order) || 0,
    };

    try {
      if (isNew) {
        const res = await api.post('/admin/jobs', payload);
        navigate(`/admin/careers/${res.item.id}`, { replace: true });
      } else {
        await api.patch(`/admin/jobs/${id}`, payload);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!isNew && loading) return <Loading label="Loading role" />;
  if (!isNew && loadError) return <Notice tone="danger">{loadError.message}</Notice>;

  return (
    <form onSubmit={save}>
      <AdminHeader eyebrow={isNew ? 'New role' : 'Edit role'} title={form.title || 'Untitled role'}>
        <Button variant="ghost" to="/admin/careers">Back</Button>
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
            label="Summary"
            value={form.summary}
            onChange={set('summary')}
            hint="One line, shown on the careers list."
          />
          <Input
            label="Description"
            multiline
            rows={8}
            value={form.description}
            onChange={set('description')}
            hint="Blank lines separate paragraphs."
          />

          <BulletList
            label="What you will do"
            value={form.responsibilities}
            onChange={(v) => setForm((f) => ({ ...f, responsibilities: v }))}
          />
          <BulletList
            label="What we are looking for"
            value={form.requirements}
            onChange={(v) => setForm((f) => ({ ...f, requirements: v }))}
          />
        </div>

        <aside className="grid content-start gap-10">
          <Select label="Status" value={form.status} onChange={set('status')} options={['draft', 'published']} />
          <Select label="Department" value={form.department} onChange={set('department')} options={DEPARTMENTS} />
          <Select label="Type" value={form.employmentType} onChange={set('employmentType')} options={TYPES} />
          <Input label="Location" value={form.location} onChange={set('location')} />
          <Input label="Experience" value={form.experience} onChange={set('experience')} placeholder="3–6 years" />
          <Input label="Openings" type="number" min="1" value={form.openings} onChange={set('openings')} />
          <Input
            label="Applications close"
            type="date"
            value={form.closesAt}
            onChange={set('closesAt')}
            hint="Optional. After this date the role drops off the public list automatically."
          />
          <Input
            label="Sort order"
            type="number"
            value={form.order}
            onChange={set('order')}
            hint="Lower numbers appear first."
          />

          {!isNew && (
            <div style={{ borderTop: '1px solid var(--line-hairline)', paddingTop: 'var(--sp-8)' }}>
              <DeleteButton
                label="Delete role"
                onDelete={async () => {
                  await api.delete(`/admin/jobs/${id}`);
                  navigate('/admin/careers', { replace: true });
                }}
              />
            </div>
          )}
        </aside>
      </div>
    </form>
  );
}

/** Ordered list of bullet strings, stored as a JSON array. */
function BulletList({ label, value, onChange }) {
  const [draft, setDraft] = useState('');

  const add = () => {
    const t = draft.trim();
    if (!t) return;
    onChange([...value, t]);
    setDraft('');
  };

  const move = (i, delta) => {
    const next = [...value];
    const j = i + delta;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div>
      <div style={{ ...EYEBROW, color: 'var(--bone-400)', marginBottom: 'var(--sp-4)' }}>{label}</div>

      {value.length === 0 && (
        <p style={{ font: '300 var(--fs-small)/1.5 var(--font-ui)', color: 'var(--bone-500)' }}>
          No points yet.
        </p>
      )}

      {value.map((item, i) => (
        <div
          key={`${item}-${i}`}
          className="flex items-center gap-3"
          style={{ borderTop: '1px solid var(--line-hairline)', padding: 'var(--sp-3) 0' }}
        >
          <span style={{ font: '400 11px/1.7 var(--font-brand)', color: 'var(--accent)' }}>/</span>
          <span className="flex-1" style={{ font: '300 var(--fs-small)/1.5 var(--font-ui)', color: 'var(--bone-200)' }}>
            {item}
          </span>
          <Button size="sm" variant="ghost" disabled={i === 0} onClick={() => move(i, -1)}>↑</Button>
          <Button size="sm" variant="ghost" disabled={i === value.length - 1} onClick={() => move(i, 1)}>↓</Button>
          <Button size="sm" variant="ghost" onClick={() => onChange(value.filter((_, j) => j !== i))}>
            Remove
          </Button>
        </div>
      ))}

      <div className="flex items-end gap-4" style={{ marginTop: 'var(--sp-4)' }}>
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
          placeholder="Add a point"
          style={{ flex: 1 }}
        />
        <Button size="sm" variant="secondary" disabled={!draft.trim()} onClick={add}>
          Add
        </Button>
      </div>
    </div>
  );
}
