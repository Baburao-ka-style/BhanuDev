import { useCallback, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Input, Notice, Tag, EYEBROW } from '../ds/index.jsx';
import { formatBytes } from '../../lib/format.js';

/** Page header used by every admin list and form. */
/** Fired on window when an inbox entry changes status or goes away, so the
 *  header's unread counts (AdminLayout) fetch again. */
export const INBOX_CHANGED = 'admin:inbox-changed';

export function AdminHeader({ eyebrow, title, children }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-8">
      <div>
        <div style={{ ...EYEBROW, color: 'var(--accent)' }}>{eyebrow}</div>
        <h1
          style={{
            margin: 'var(--sp-4) 0 0',
            font: 'var(--w-light) var(--fs-h1)/1.1 var(--font-display)',
            letterSpacing: 'var(--ls-display)',
            color: 'var(--bone-100)',
          }}
        >
          {title}
        </h1>
      </div>
      {children && <div className="flex flex-wrap gap-3">{children}</div>}
    </header>
  );
}

export function StatusTag({ status }) {
  return <Tag tone={status === 'published' ? 'ok' : 'neutral'}>{status}</Tag>;
}

/** Search + status filter bar shared by the two content lists. */
export function ListControls({ q, onQ, status, onStatus, placeholder }) {
  return (
    <div className="flex flex-wrap items-end gap-10" style={{ marginTop: 'var(--sp-12)' }}>
      <Input
        label="Search"
        value={q}
        onChange={(e) => onQ(e.target.value)}
        placeholder={placeholder}
        style={{ flex: '1 1 280px' }}
      />
      <div className="flex gap-6">
        {['All', 'published', 'draft'].map((s) => {
          const isActive = status === s;
          return (
            <button
              key={s}
              type="button"
              onClick={() => onStatus(s)}
              style={{
                ...EYEBROW,
                letterSpacing: '.2em',
                color: isActive ? 'var(--accent)' : 'var(--bone-400)',
                background: 'none',
                border: 'none',
                borderBottom: `1px solid ${isActive ? 'var(--accent)' : 'transparent'}`,
                paddingBottom: 6,
                cursor: 'pointer',
              }}
            >
              {s}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Two-step delete. The design has no modal for this, and a confirm() dialog
 * would break the visual language, so the row asks for a second click instead.
 */
export function DeleteButton({ onDelete, label = 'Delete' }) {
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!armed) {
    return (
      <Button size="sm" variant="ghost" onClick={() => setArmed(true)}>
        {label}
      </Button>
    );
  }

  return (
    <span className="flex items-center gap-2">
      <Button
        size="sm"
        variant="danger"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await onDelete();
          } finally {
            setBusy(false);
            setArmed(false);
          }
        }}
      >
        {busy ? 'Deleting…' : 'Confirm'}
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setArmed(false)}>
        Cancel
      </Button>
    </span>
  );
}

/**
 * Image field: paste a URL, or upload a file to the API which returns one.
 * Kept deliberately small — the design has no media library.
 */
/* --------------------------------------------------------------- uploads */

/**
 * Mirrors server/src/middleware/upload.js. Kept in step by hand: the server is
 * the authority and rejects anything else with a 415, this list only lets the
 * form say so before a pointless round trip.
 */
const IMAGE_ACCEPT = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'image/svg+xml'];
const IMAGE_MAX = 5 * 1024 * 1024;

export const DOCUMENT_ACCEPT = ['application/pdf'];
export const DOCUMENT_MAX = 25 * 1024 * 1024;

/** POSTs one file and returns what the endpoint said about it: url, size, type. */
async function uploadOne(file, endpoint) {
  const body = new FormData();
  body.append('file', file);
  const res = await fetch(endpoint, { method: 'POST', credentials: 'include', body });
  let json;
  try {
    json = await res.json();
  } catch {
    throw new Error(`Upload failed (${res.status})`);
  }
  if (!res.ok) throw new Error(json.error ?? `Upload failed (${res.status})`);
  return json;
}

/**
 * Drag and drop, click, or paste. Files upload one request at a time because
 * the endpoint accepts a single file per call, which also means one bad file
 * cannot take the rest of the batch down with it.
 *
 * `onUploaded` receives what succeeded, in the order they were given, as the
 * endpoint described them: `{ url, size, mimeType }`.
 *
 * Images are the default. A PDF goes to its own endpoint with its own ceiling,
 * so raising the document limit never loosens what an image may be.
 */
export function DropZone({
  multiple = false,
  onUploaded,
  label,
  hint,
  compact = false,
  accept = IMAGE_ACCEPT,
  maxBytes = IMAGE_MAX,
  endpoint = '/api/admin/uploads',
}) {
  const inputRef = useRef(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(null);
  const [errors, setErrors] = useState([]);
  const depth = useRef(0);
  const id = useId();

  const handle = useCallback(async (fileList) => {
    const files = [...(fileList ?? [])];
    if (!files.length) return;

    const picked = multiple ? files : files.slice(0, 1);
    const bad = [];
    const good = [];

    for (const f of picked) {
      if (!accept.includes(f.type)) bad.push(`${f.name}: ${f.type || 'unknown type'} is not a file type we accept`);
      else if (f.size > maxBytes) bad.push(`${f.name}: ${formatBytes(f.size)} is over the ${formatBytes(maxBytes)} limit`);
      else good.push(f);
    }

    setErrors(bad);
    if (!good.length) return;

    const done = [];
    for (let i = 0; i < good.length; i += 1) {
      setBusy({ index: i + 1, total: good.length, name: good[i].name });
      try {
        done.push(await uploadOne(good[i], endpoint));
      } catch (err) {
        bad.push(`${good[i].name}: ${err.message}`);
        setErrors([...bad]);
      }
    }
    setBusy(null);
    if (inputRef.current) inputRef.current.value = '';
    if (done.length) onUploaded(done);
  }, [multiple, onUploaded, accept, maxBytes, endpoint]);

  // dragenter and dragleave fire for every child, so the highlight is driven by
  // a depth counter rather than the events alone.
  const onDragEnter = (e) => { e.preventDefault(); depth.current += 1; setOver(true); };
  const onDragLeave = (e) => { e.preventDefault(); depth.current -= 1; if (depth.current <= 0) { depth.current = 0; setOver(false); } };
  const onDragOver = (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; };
  const onDrop = (e) => {
    e.preventDefault();
    depth.current = 0;
    setOver(false);
    handle(e.dataTransfer?.files);
  };

  const open = () => inputRef.current?.click();

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        aria-describedby={`${id}-hint`}
        onClick={open}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }}
        onPaste={(e) => handle(e.clipboardData?.files)}
        onDragEnter={onDragEnter}
        onDragLeave={onDragLeave}
        onDragOver={onDragOver}
        onDrop={onDrop}
        style={{
          display: 'grid',
          placeItems: 'center',
          gap: 'var(--sp-2)',
          padding: compact ? 'var(--sp-6)' : 'var(--sp-10)',
          textAlign: 'center',
          cursor: busy ? 'progress' : 'pointer',
          border: `1px dashed ${over ? 'var(--accent)' : 'var(--line-strong)'}`,
          background: over ? 'var(--accent-wash)' : 'transparent',
          transition: 'border-color .18s ease, background-color .18s ease',
        }}
      >
        <span style={{ font: '400 var(--fs-small)/1.4 var(--font-ui)', color: over ? 'var(--accent)' : 'var(--bone-200)' }}>
          {busy
            ? `Uploading ${busy.index} of ${busy.total}`
            : over
              ? 'Drop to upload'
              : (label ?? (multiple ? 'Drag photos here, or click to choose' : 'Drag a photo here, or click to choose'))}
        </span>
        <span id={`${id}-hint`} style={{ font: 'var(--w-light) var(--fs-caption)/1.5 var(--font-ui)', color: 'var(--bone-500)' }}>
          {busy ? busy.name : (hint ?? 'JPG, PNG, WebP, AVIF, GIF or SVG. Up to 5 MB each.')}
        </span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={accept.join(',')}
        multiple={multiple}
        onChange={(e) => handle(e.target.files)}
        style={{ display: 'none' }}
      />

      {errors.length > 0 && (
        <Notice tone="danger" style={{ marginTop: 'var(--sp-4)' }}>
          {errors.map((m) => <div key={m}>{m}</div>)}
        </Notice>
      )}
    </div>
  );
}

/**
 * The gallery on a project. Photographs are uploaded here, ordered here, and
 * the order is what the public project page renders.
 */
export function GalleryField({ value = [], onChange, label = 'Gallery' }) {
  const add = useCallback((files) => onChange([...value, ...files.map((f) => f.url)]), [value, onChange]);

  const move = (from, to) => {
    if (to < 0 || to >= value.length) return;
    const next = [...value];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  };

  return (
    <div>
      <div style={{ ...EYEBROW, color: 'var(--bone-400)', marginBottom: 'var(--sp-4)' }}>
        {label}
        {value.length > 0 && <span style={{ color: 'var(--bone-500)' }}>{`  ${value.length}`}</span>}
      </div>

      <DropZone
        multiple
        onUploaded={add}
        label="Drag photos here, or click to choose"
        hint="Several at once is fine, added in the order you drop them. JPG, PNG, WebP, AVIF, GIF or SVG, up to 5 MB each."
      />

      {value.length === 0 ? (
        <p style={{ font: 'var(--w-light) var(--fs-small)/1.5 var(--font-ui)', color: 'var(--bone-500)', marginTop: 'var(--sp-4)' }}>
          No gallery photographs yet. The project page shows this section only once there is at least one.
        </p>
      ) : (
        <ul style={{ listStyle: 'none', margin: 'var(--sp-5) 0 0', padding: 0 }}>
          {value.map((src, i) => (
            <li
              key={`${src}-${i}`}
              className="flex items-center gap-4"
              style={{ borderTop: '1px solid var(--line-hairline)', padding: 'var(--sp-3) 0' }}
            >
              <img
                src={src}
                alt=""
                style={{ height: 40, width: 64, objectFit: 'cover', border: '1px solid var(--line-hairline)', flexShrink: 0 }}
              />
              <span
                className="flex-1 truncate"
                style={{ font: 'var(--w-light) var(--fs-small)/1.4 var(--font-ui)', color: 'var(--bone-300)' }}
                title={src}
              >
                {src}
              </span>
              <div className="flex items-center gap-2" style={{ flexShrink: 0 }}>
                <Button size="sm" variant="ghost" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={`Move photograph ${i + 1} earlier`}>
                  Up
                </Button>
                <Button size="sm" variant="ghost" disabled={i === value.length - 1} onClick={() => move(i, i + 1)} aria-label={`Move photograph ${i + 1} later`}>
                  Down
                </Button>
                <Button size="sm" variant="ghost" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={`Remove photograph ${i + 1}`}>
                  Remove
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** A single image: the stored path, plus drag and drop to replace it. */
export function ImageField({ label, value, onChange, hint }) {
  const set = useCallback((files) => onChange(files[0].url), [onChange]);

  return (
    <div>
      <Input label={label} value={value} onChange={(e) => onChange(e.target.value)} hint={hint} />

      <div style={{ marginTop: 'var(--sp-4)' }}>
        <DropZone compact onUploaded={set} label="Drag a photo here, or click to choose" />
      </div>

      {value && (
        <div className="flex items-center gap-4" style={{ marginTop: 'var(--sp-4)' }}>
          <img
            src={value}
            alt=""
            style={{ height: 40, width: 64, objectFit: 'cover', border: '1px solid var(--line-hairline)' }}
          />
          <span
            className="flex-1 truncate"
            style={{ font: 'var(--w-light) var(--fs-small)/1.4 var(--font-ui)', color: 'var(--bone-300)' }}
            title={value}
          >
            {value}
          </span>
          <Button size="sm" variant="ghost" onClick={() => onChange('')}>Clear</Button>
        </div>
      )}
    </div>
  );
}

/**
 * Ordered list of bullet strings, stored as a JSON array. Shared by a role's
 * responsibilities and requirements and by a service bay's capability list,
 * which are the same shape.
 */
export function BulletList({ label, value, onChange, placeholder = 'Add a point', empty = 'No points yet.' }) {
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
        <p style={{ font: 'var(--w-light) var(--fs-small)/1.5 var(--font-ui)', color: 'var(--bone-500)' }}>{empty}</p>
      )}

      {value.map((item, i) => (
        <div
          key={`${item}-${i}`}
          className="flex items-center gap-3"
          style={{ borderTop: '1px solid var(--line-hairline)', padding: 'var(--sp-3) 0' }}
        >
          <span style={{ font: '400 11px/1.7 var(--font-brand)', color: 'var(--accent)' }}>/</span>
          <span className="flex-1" style={{ font: 'var(--w-light) var(--fs-small)/1.5 var(--font-ui)', color: 'var(--bone-200)' }}>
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
          placeholder={placeholder}
          style={{ flex: 1 }}
        />
        <Button size="sm" variant="secondary" disabled={!draft.trim()} onClick={add}>
          Add
        </Button>
      </div>
    </div>
  );
}

/**
 * One downloadable file: the stored path, its weight, and drag and drop to
 * replace it. Reports both the path and the size, because the public page says
 * how large a download is before anyone starts it.
 */
export function FileField({ label, value, size, onChange, hint }) {
  const set = useCallback((files) => onChange({ file: files[0].url, size: files[0].size ?? 0 }), [onChange]);

  return (
    <div>
      <Input label={label} value={value} onChange={(e) => onChange({ file: e.target.value, size: 0 })} hint={hint} />

      <div style={{ marginTop: 'var(--sp-4)' }}>
        <DropZone
          compact
          accept={DOCUMENT_ACCEPT}
          maxBytes={DOCUMENT_MAX}
          endpoint="/api/admin/uploads/document"
          onUploaded={set}
          label="Drag a PDF here, or click to choose"
          hint={`PDF only. Up to ${formatBytes(DOCUMENT_MAX)}.`}
        />
      </div>

      {value && (
        <div className="flex items-center gap-4" style={{ marginTop: 'var(--sp-4)' }}>
          <span style={{ ...EYEBROW, color: 'var(--accent)', flex: 'none' }}>PDF</span>
          <a
            href={value}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 truncate"
            style={{ font: 'var(--w-light) var(--fs-small)/1.4 var(--font-ui)', color: 'var(--bone-300)' }}
            title={value}
          >
            {value}
          </a>
          {size > 0 && (
            <span style={{ font: 'var(--w-light) var(--fs-caption)/1.4 var(--font-ui)', color: 'var(--bone-500)', flex: 'none' }}>
              {formatBytes(size)}
            </span>
          )}
          <Button size="sm" variant="ghost" onClick={() => onChange({ file: '', size: 0 })}>Clear</Button>
        </div>
      )}
    </div>
  );
}

/** A row in an admin list: title on the left, meta and actions on the right. */
export function Row({ to, title, meta, tags, actions }) {
  return (
    <div
      className="grid items-center gap-6 md:grid-cols-[1.6fr_1.2fr_auto]"
      style={{ borderTop: '1px solid var(--line-hairline)', padding: 'var(--sp-5) 0' }}
    >
      <Link to={to} style={{ font: 'var(--w-light) var(--fs-h4)/1.3 var(--font-display)', color: 'var(--bone-100)' }}>
        {title}
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        {tags}
        {meta && (
          <span style={{ ...EYEBROW, letterSpacing: 'var(--ls-ui)', color: 'var(--bone-500)' }}>{meta}</span>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">{actions}</div>
    </div>
  );
}
