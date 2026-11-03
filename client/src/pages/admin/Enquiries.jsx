import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button, Input, Loading, Notice, Select, Tag, EYEBROW } from '../../components/ds/index.jsx';
import { AdminHeader, DeleteButton, INBOX_CHANGED } from '../../components/admin/bits.jsx';
import { useApi } from '../../lib/useApi.js';
import { api, qs } from '../../lib/api.js';
import { dateTime } from '../../lib/format.js';

const STATUSES = ['new', 'read', 'responded', 'archived'];
const TONE = { new: 'accent', read: 'neutral', responded: 'ok', archived: 'neutral' };

/* How each inbox names and stores its subject line. An application's subject
   is "Application: <role>", so its form asks for the role and adds the prefix. */
const PLAIN_SUBJECT = { label: 'Subject', read: (s) => s ?? '', write: (v) => v };

/** Project enquiries: everything that is not a role application. */
export default function Enquiries() {
  return (
    <Inbox
      box="enquiries"
      eyebrow="Enquiries"
      title="From the contact form"
      noun="enquiries"
      singular="enquiry"
      source="admin"
    />
  );
}

/**
 * One inbox over the Enquiry table, for either box: `enquiries` or
 * `applications` (source "careers", from a role's page). The Applications
 * page renders this with its own wording. Every entry can be opened, edited,
 * given a status, annotated and deleted; entries can be added by hand, and
 * several can be selected to set one status on or delete together.
 */
export function Inbox({
  box,
  eyebrow,
  title,
  noun,
  singular,
  source,
  messageLabel = 'Message',
  subject = PLAIN_SUBJECT,
  heading = (e) => e.subject || e.email,
}) {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('All');
  const [openId, setOpenId] = useState(params.get('open') ? Number(params.get('open')) : null);
  const [adding, setAdding] = useState(false);
  const [selected, setSelected] = useState(() => new Set());

  const { data, error, loading, reload } = useApi(`/admin/enquiries${qs({ box, q, status, limit: 100 })}`);
  const items = data?.items ?? [];

  // Every change reloads the list and tells the header, whose unread counts
  // would otherwise hold the figure from when the dashboard opened.
  const changed = () => {
    reload();
    window.dispatchEvent(new Event(INBOX_CHANGED));
  };

  // Opening an entry reads it: the API marks a new entry read when it is
  // fetched on its own, so an open one that is still new is fetched once.
  // This covers a row opened by hand and the dashboard's ?open= deep link.
  const marking = useRef(new Set());
  useEffect(() => {
    const entry = items.find((e) => e.id === openId);
    if (!entry || entry.status !== 'new' || marking.current.has(entry.id)) return;
    marking.current.add(entry.id);
    api.get(`/admin/enquiries/${entry.id}`).then(changed, () => marking.current.delete(entry.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openId, items]);

  // Deep link from the dashboard: ?open=<id> expands that enquiry.
  useEffect(() => {
    const open = params.get('open');
    if (open) setOpenId(Number(open));
  }, [params]);

  // A selection only ever holds rows on screen: changing the search or the
  // filter drops whatever it hid, so a bulk action never reaches out of view.
  useEffect(() => {
    setSelected((prev) => {
      const shown = new Set(items.map((e) => e.id));
      const next = new Set([...prev].filter((id) => shown.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [items]);

  async function setStatusOf(id, next) {
    await api.patch(`/admin/enquiries/${id}`, { status: next });
    changed();
  }

  // The workbook comes from the API with the session cookie, so it is fetched
  // and handed to the browser as a file rather than opened as a link. It
  // carries what the page is showing: the same search and status filter.
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(null);
  async function download() {
    setExporting(true);
    setExportError(null);
    try {
      const res = await fetch(`/api/admin/enquiries/export${qs({ box, q, status })}`, { credentials: 'include' });
      if (!res.ok) throw new Error(`The download failed (${res.status}).`);
      const name = res.headers.get('content-disposition')?.match(/filename="([^"]+)"/)?.[1] ?? 'enquiries.xlsx';
      const url = URL.createObjectURL(await res.blob());
      const link = Object.assign(document.createElement('a'), { href: url, download: name });
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setExportError(err.message);
    } finally {
      setExporting(false);
    }
  }

  async function remove(id) {
    await api.delete(`/admin/enquiries/${id}`);
    if (openId === id) setOpenId(null);
    changed();
  }

  function toggle(id) {
    const next = openId === id ? null : id;
    setOpenId(next);
    if (next === null) {
      params.delete('open');
      setParams(params, { replace: true });
    }
  }

  function pick(id) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  const allPicked = items.length > 0 && selected.size === items.length;
  const pickAll = () => setSelected(allPicked ? new Set() : new Set(items.map((e) => e.id)));

  async function bulk(action, next) {
    const ids = [...selected];
    await api.post('/admin/enquiries/bulk', { ids, action, status: next });
    if (action === 'delete' && ids.includes(openId)) setOpenId(null);
    setSelected(new Set());
    changed();
  }

  return (
    <>
      <AdminHeader eyebrow={eyebrow} title={title}>
        <Button variant="secondary" onClick={() => setAdding((v) => !v)} aria-expanded={adding}>
          {adding ? 'Cancel' : `Add ${singular}`}
        </Button>
        <Button variant="ghost" onClick={download} disabled={exporting || items.length === 0}>
          {exporting ? 'Preparing' : `Download ${noun}`}
        </Button>
      </AdminHeader>
      {exportError && <div style={{ marginTop: 'var(--sp-6)' }}><Notice tone="danger">{exportError}</Notice></div>}

      {adding && (
        <div style={{ marginTop: 'var(--sp-10)', border: '1px solid var(--line-hairline)', padding: 'var(--sp-8)' }}>
          <div style={{ ...EYEBROW, color: 'var(--accent)' }}>{`New ${singular}`}</div>
          <EntryForm
            subject={subject}
            messageLabel={messageLabel}
            submitLabel={`Add ${singular}`}
            onCancel={() => setAdding(false)}
            onSubmit={async (values) => {
              await api.post('/admin/enquiries', { ...values, source });
              setAdding(false);
              changed();
            }}
          />
        </div>
      )}

      <div className="flex flex-wrap items-end gap-10" style={{ marginTop: 'var(--sp-12)' }}>
        <Input
          label="Search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Name, email, subject or message"
          style={{ flex: '1 1 280px' }}
        />
        <Select
          label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          options={['All', ...STATUSES]}
          style={{ minWidth: 180 }}
        />
      </div>

      {items.length > 0 && (
        <div
          className="flex flex-wrap items-center gap-4"
          style={{ marginTop: 'var(--sp-10)', minHeight: 40 }}
        >
          <label className="flex items-center gap-3" style={{ ...EYEBROW, color: 'var(--bone-400)', cursor: 'pointer' }}>
            <input type="checkbox" checked={allPicked} onChange={pickAll} style={{ accentColor: 'var(--accent)' }} />
            {selected.size ? `${selected.size} selected` : 'Select all'}
          </label>
          {selected.size > 0 && (
            <>
              <span style={{ ...EYEBROW, color: 'var(--bone-500)' }}>Mark as</span>
              {STATUSES.map((s) => (
                <Button key={s} size="sm" variant="secondary" onClick={() => bulk('status', s)}>{s}</Button>
              ))}
              <DeleteButton label={`Delete ${selected.size}`} onDelete={() => bulk('delete')} />
            </>
          )}
        </div>
      )}

      <div style={{ marginTop: 'var(--sp-6)' }}>
        {loading && <Loading label={`Loading ${noun}`} />}
        {error && <Notice tone="danger">{error.message}</Notice>}
        {!loading && !error && items.length === 0 && <Notice>{`No ${noun} match.`}</Notice>}

        {items.map((e) => {
          const isOpen = openId === e.id;
          return (
            <div key={e.id} style={{ borderTop: '1px solid var(--line-hairline)' }}>
              <div className="flex items-center gap-4">
                <input
                  type="checkbox"
                  checked={selected.has(e.id)}
                  onChange={() => pick(e.id)}
                  aria-label={`Select ${e.name}`}
                  style={{ accentColor: 'var(--accent)', flexShrink: 0 }}
                />
                <button
                  type="button"
                  onClick={() => toggle(e.id)}
                  aria-expanded={isOpen}
                  className="grid w-full items-center gap-4 text-left md:grid-cols-[1.1fr_1.5fr_auto_auto]"
                  style={{ padding: 'var(--sp-5) 0', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  <span
                    style={{
                      font: 'var(--w-light) var(--fs-h4)/1.3 var(--font-display)',
                      color: e.status === 'new' ? 'var(--bone-100)' : 'var(--bone-300)',
                    }}
                  >
                    {e.name}
                  </span>
                  <span style={{ font: 'var(--w-light) var(--fs-small)/1.4 var(--font-ui)', color: 'var(--bone-400)' }}>
                    {heading(e)}
                  </span>
                  <Tag tone={TONE[e.status]}>{e.status}</Tag>
                  <span style={{ ...EYEBROW, letterSpacing: 'var(--ls-ui)', color: 'var(--bone-500)', whiteSpace: 'nowrap' }}>
                    {dateTime(e.createdAt)}
                  </span>
                </button>
              </div>

              {isOpen && (
                <Detail
                  enquiry={e}
                  singular={singular}
                  subject={subject}
                  messageLabel={messageLabel}
                  onStatus={setStatusOf}
                  onDelete={() => remove(e.id)}
                  onSaved={changed}
                />
              )}
            </div>
          );
        })}
        {items.length > 0 && <div style={{ borderTop: '1px solid var(--line-hairline)' }} />}
      </div>
    </>
  );
}

/**
 * The details of an entry, for adding one by hand or editing one: name,
 * email, phone, subject (or role) and message. The server validates the same
 * fields again; its first message is shown when it refuses.
 */
function EntryForm({ initial = {}, subject, messageLabel, submitLabel, onSubmit, onCancel }) {
  const [values, setValues] = useState({
    name: initial.name ?? '',
    email: initial.email ?? '',
    phone: initial.phone ?? '',
    subject: subject.read(initial.subject),
    message: initial.message ?? '',
  });
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null);
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setProblem(null);
    try {
      await onSubmit({ ...values, subject: subject.write(values.subject.trim()) });
    } catch (err) {
      setProblem(err.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-8" style={{ marginTop: 'var(--sp-6)' }}>
      {problem && <Notice tone="danger">{problem}</Notice>}
      <div className="grid gap-8 md:grid-cols-2">
        <Input label="Name" value={values.name} onChange={set('name')} required />
        <Input label="Email" type="email" value={values.email} onChange={set('email')} required />
        <Input label="Phone" type="tel" value={values.phone} onChange={set('phone')} />
        <Input label={subject.label} value={values.subject} onChange={set('subject')} />
      </div>
      <Input label={messageLabel} multiline rows={5} value={values.message} onChange={set('message')} required />
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" size="sm" disabled={busy}>{busy ? 'Saving…' : submitLabel}</Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <div style={{ ...EYEBROW, color: 'var(--bone-500)' }}>{label}</div>
      <div style={{ marginTop: 'var(--sp-2)', font: 'var(--w-light) var(--fs-body)/1.5 var(--font-ui)', color: 'var(--bone-100)' }}>
        {children}
      </div>
    </div>
  );
}

function Detail({ enquiry, singular, subject, messageLabel, onStatus, onDelete, onSaved }) {
  const [notes, setNotes] = useState(enquiry.adminNotes ?? '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [editing, setEditing] = useState(false);

  async function saveNotes() {
    setSaving(true);
    setSaved(false);
    try {
      await api.patch(`/admin/enquiries/${enquiry.id}`, { adminNotes: notes });
      setSaved(true);
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <div style={{ padding: '0 0 var(--sp-12)' }}>
        <div style={{ ...EYEBROW, color: 'var(--accent)' }}>{`Edit ${singular}`}</div>
        <EntryForm
          initial={enquiry}
          subject={subject}
          messageLabel={messageLabel}
          submitLabel="Save changes"
          onCancel={() => setEditing(false)}
          onSubmit={async (values) => {
            await api.patch(`/admin/enquiries/${enquiry.id}`, values);
            setEditing(false);
            onSaved();
          }}
        />
      </div>
    );
  }

  return (
    <div className="grid gap-16 lg:grid-cols-[1.5fr_1fr]" style={{ padding: '0 0 var(--sp-12)' }}>
      <div className="grid content-start gap-8">
        {subject !== PLAIN_SUBJECT && enquiry.subject && <Field label={subject.label}>{subject.read(enquiry.subject)}</Field>}
        <Field label={messageLabel}>
          <span style={{ whiteSpace: 'pre-wrap', color: 'var(--bone-200)' }}>{enquiry.message}</span>
        </Field>

        <div>
          <div style={{ ...EYEBROW, color: 'var(--bone-500)', marginBottom: 'var(--sp-3)' }}>Internal notes</div>
          <Input
            multiline
            rows={4}
            value={notes}
            onChange={(ev) => setNotes(ev.target.value)}
            placeholder="Not shown to the sender."
          />
          <div className="flex items-center gap-4" style={{ marginTop: 'var(--sp-4)' }}>
            <Button size="sm" variant="secondary" disabled={saving} onClick={saveNotes}>
              {saving ? 'Saving…' : 'Save notes'}
            </Button>
            {saved && <span style={{ ...EYEBROW, color: 'var(--green-500)' }}>Saved</span>}
          </div>
        </div>
      </div>

      <aside className="grid content-start gap-8">
        <Field label="Email">
          <a href={`mailto:${enquiry.email}`} style={{ color: 'var(--accent)' }}>{enquiry.email}</a>
        </Field>
        {enquiry.phone && (
          <Field label="Telephone">
            <a href={`tel:${enquiry.phone}`} style={{ color: 'var(--bone-100)' }}>{enquiry.phone}</a>
          </Field>
        )}
        <Field label="Received">{dateTime(enquiry.createdAt)}</Field>
        <Field label="Source">{enquiry.source}</Field>

        <div style={{ borderTop: '1px solid var(--line-hairline)', paddingTop: 'var(--sp-6)' }}>
          <div style={{ ...EYEBROW, color: 'var(--bone-500)', marginBottom: 'var(--sp-4)' }}>Set status</div>
          <div className="flex flex-wrap gap-2">
            {STATUSES.map((s) => (
              <Button
                key={s}
                size="sm"
                variant={enquiry.status === s ? 'primary' : 'secondary'}
                onClick={() => onStatus(enquiry.id, s)}
              >
                {s}
              </Button>
            ))}
          </div>
        </div>

        <div className="grid gap-4" style={{ borderTop: '1px solid var(--line-hairline)', paddingTop: 'var(--sp-6)' }}>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              href={`mailto:${enquiry.email}?subject=${encodeURIComponent(`Re: ${enquiry.subject || 'Your enquiry'}`)}`}
            >
              Reply by email
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>Edit details</Button>
          </div>
          <div>
            <DeleteButton label={`Delete ${singular}`} onDelete={onDelete} />
          </div>
        </div>
      </aside>
    </div>
  );
}
