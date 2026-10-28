import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button, Input, Loading, Notice, Select, Tag, EYEBROW } from '../../components/ds/index.jsx';
import { AdminHeader, DeleteButton } from '../../components/admin/bits.jsx';
import { useApi } from '../../lib/useApi.js';
import { api, qs } from '../../lib/api.js';
import { dateTime } from '../../lib/format.js';

const STATUSES = ['new', 'read', 'responded', 'archived'];
const TONE = { new: 'accent', read: 'neutral', responded: 'ok', archived: 'neutral' };

export default function Enquiries() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('All');
  const [openId, setOpenId] = useState(params.get('open') ? Number(params.get('open')) : null);

  const { data, error, loading, reload } = useApi(`/admin/enquiries${qs({ q, status, limit: 100 })}`);
  const items = data?.items ?? [];

  // Deep link from the dashboard: ?open=<id> expands that enquiry.
  useEffect(() => {
    const open = params.get('open');
    if (open) setOpenId(Number(open));
  }, [params]);

  async function setStatusOf(id, next) {
    await api.patch(`/admin/enquiries/${id}`, { status: next });
    reload();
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
      const res = await fetch(`/api/admin/enquiries/export${qs({ q, status })}`, { credentials: 'include' });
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
    reload();
  }

  function toggle(id) {
    const next = openId === id ? null : id;
    setOpenId(next);
    if (next === null) {
      params.delete('open');
      setParams(params, { replace: true });
    }
  }

  return (
    <>
      <AdminHeader eyebrow="Enquiries" title="From the contact form">
        <Button variant="ghost" onClick={download} disabled={exporting || items.length === 0}>
          {exporting ? 'Preparing' : 'Download enquiries'}
        </Button>
      </AdminHeader>
      {exportError && <div style={{ marginTop: 'var(--sp-6)' }}><Notice tone="danger">{exportError}</Notice></div>}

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

      <div style={{ marginTop: 'var(--sp-12)' }}>
        {loading && <Loading label="Loading enquiries" />}
        {error && <Notice tone="danger">{error.message}</Notice>}
        {!loading && !error && items.length === 0 && <Notice>No enquiries match.</Notice>}

        {items.map((e) => {
          const isOpen = openId === e.id;
          return (
            <div key={e.id} style={{ borderTop: '1px solid var(--line-hairline)' }}>
              <button
                type="button"
                onClick={() => toggle(e.id)}
                aria-expanded={isOpen}
                className="grid w-full items-center gap-4 text-left md:grid-cols-[1.1fr_1.5fr_auto_auto]"
                style={{ padding: 'var(--sp-5) 0', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                <span
                  style={{
                    font: '300 var(--fs-h4)/1.3 var(--font-display)',
                    color: e.status === 'new' ? 'var(--bone-100)' : 'var(--bone-300)',
                  }}
                >
                  {e.name}
                </span>
                <span style={{ font: '300 var(--fs-small)/1.4 var(--font-ui)', color: 'var(--bone-400)' }}>
                  {e.subject || e.email}
                </span>
                <Tag tone={TONE[e.status]}>{e.status}</Tag>
                <span style={{ ...EYEBROW, letterSpacing: 'var(--ls-ui)', color: 'var(--bone-500)', whiteSpace: 'nowrap' }}>
                  {dateTime(e.createdAt)}
                </span>
              </button>

              {isOpen && <Detail enquiry={e} onStatus={setStatusOf} onDelete={() => remove(e.id)} onSaved={reload} />}
            </div>
          );
        })}
        {items.length > 0 && <div style={{ borderTop: '1px solid var(--line-hairline)' }} />}
      </div>
    </>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <div style={{ ...EYEBROW, color: 'var(--bone-500)' }}>{label}</div>
      <div style={{ marginTop: 'var(--sp-2)', font: '300 var(--fs-body)/1.5 var(--font-ui)', color: 'var(--bone-100)' }}>
        {children}
      </div>
    </div>
  );
}

function Detail({ enquiry, onStatus, onDelete, onSaved }) {
  const [notes, setNotes] = useState(enquiry.adminNotes ?? '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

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

  return (
    <div className="grid gap-16 lg:grid-cols-[1.5fr_1fr]" style={{ padding: '0 0 var(--sp-12)' }}>
      <div className="grid content-start gap-8">
        <Field label="Message">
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

        <div style={{ borderTop: '1px solid var(--line-hairline)', paddingTop: 'var(--sp-6)' }}>
          <Button
            size="sm"
            variant="secondary"
            href={`mailto:${enquiry.email}?subject=${encodeURIComponent(`Re: ${enquiry.subject || 'Your enquiry'}`)}`}
          >
            Reply by email
          </Button>
          <div style={{ marginTop: 'var(--sp-4)' }}>
            <DeleteButton label="Delete enquiry" onDelete={onDelete} />
          </div>
        </div>
      </aside>
    </div>
  );
}
