/**
 * Bhanu Enterprise - the public site.
 *
 * DESIGN READ
 * Monograph-style portfolio for a heritage structural execution firm addressing
 * high-end architects. Calm Scandinavian-academic editorial language. Tailwind
 * for layout, scoped CSS tokens for type and colour, Cormorant Garamond display
 * against tracked Jost labels.
 *
 * DIALS  DESIGN_VARIANCE 4, MOTION_INTENSITY 3, VISUAL_DENSITY 3.
 * At motion 3 this is CSS only: no GSAP, no Lenis, no scroll listeners, no
 * scroll-triggered reveals. Hover, focus and active states, one slow fade when
 * a view mounts, and the carousel. All of it collapses under
 * prefers-reduced-motion, including carousel autoplay.
 *
 * ROUTING
 * The brief asked for a state router. That is kept in spirit, but the view is
 * derived from the URL rather than from component state alone, because this is
 * now the main site: the dashboard's View buttons deep link to /projects/:slug,
 * /journal/:slug and /careers/:slug, and a pure state router would give those
 * links nowhere to land, break the back button, and leave every page
 * unshareable. One component still renders every view, so switching stays
 * seamless.
 *
 * DATA
 * Every record on the site comes from the API the dashboard writes to:
 *   projects  GET /api/projects, GET /api/projects/:slug
 *   journal   GET /api/blogs,    GET /api/blogs/:slug
 *   careers   GET /api/jobs,     GET /api/jobs/:slug
 *   enquiries POST /api/enquiries  (contact form and role applications)
 * Nothing is invented. Where the database is empty the page says so rather than
 * showing a record that is not in the dashboard. Portfolio filters are derived
 * from the disciplines actually present in the data, so they cannot drift from
 * the schema.
 *
 * WHY THE STYLES ARE SCOPED
 * styles/tokens/base.css is imported unlayered, so its bare element rules beat
 * every Tailwind utility, which lives in @layer utilities. Unlayered wins over
 * layered regardless of specificity. Colour and type are therefore set by
 * .bhm-scoped rules, which are also unlayered and more specific.
 *
 * PALETTE  Chalky ivory #F9F8F5, warm plaster, charcoal #1E1E1E, basalt accent.
 * SHAPE    Radius 0 everywhere. The one exception is the carousel pagination
 *          markers, which are circular because a dot is round by definition.
 * IMAGERY  Solid tonal plates with typographic overlays, per the brief. A
 *          record with an uploaded coverImage shows the photograph instead.
 *
 * Zero em dashes and en dashes in visible copy.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, Menu, X } from 'lucide-react';

import { api } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';
import { CONTACT } from '../lib/contact.js';

const STROKE = 1.5;
const CAROUSEL_MS = 6200;

/* ------------------------------------------------------------------ styles */

const CSS = `
.bhm {
  --ivory:        #F9F8F5;
  --plaster:      #EFEDE7;
  --plaster-deep: #E3E0D8;
  --charcoal:     #1E1E1E;
  --graphite:     #3A3A37;
  --slate:        #5C5A54;
  --basalt:       #4E4D47;
  --line:         rgba(30, 30, 30, 0.13);
  --line-soft:    rgba(30, 30, 30, 0.07);
  --danger:       #8C3A2E;

  --serif: "Cormorant Garamond", Georgia, "Times New Roman", serif;
  --sans:  "Jost", "Futura", system-ui, -apple-system, sans-serif;

  background: var(--ivory);
  color: var(--charcoal);
  font-family: var(--sans);
  font-weight: 300;
  -webkit-font-smoothing: antialiased;
}

/* These beat the unlayered element rules in base.css. */
.bhm h1, .bhm h2, .bhm h3, .bhm h4 {
  margin: 0;
  color: var(--charcoal);
  font-family: var(--serif);
  font-weight: 300;
  letter-spacing: -0.012em;
  line-height: 1.06;
}
.bhm p, .bhm li, .bhm address, .bhm label, .bhm span, .bhm button, .bhm time, .bhm dt, .bhm dd {
  font-family: var(--sans);
}
.bhm a { color: inherit; text-decoration: none; }
.bhm input, .bhm textarea { font-family: var(--sans); font-weight: 300; color: var(--charcoal); }
.bhm ::placeholder { color: var(--slate); opacity: 1; }

.bhm .t-ink    { color: var(--charcoal); }
.bhm .t-mid    { color: var(--graphite); }
.bhm .t-soft   { color: var(--slate); }
.bhm .t-accent { color: var(--basalt); }
.bhm .t-danger { color: var(--danger); }

/* Tracked-out sans for meta information. Never placed above a section
   headline, so the eyebrow budget stays at zero. */
.bhm .meta {
  font-family: var(--sans);
  font-size: 10px; font-weight: 500; letter-spacing: 0.3em; text-transform: uppercase;
}
.bhm .nav-link {
  font-family: var(--sans);
  font-size: 11px; font-weight: 400; letter-spacing: 0.16em; text-transform: uppercase;
}

.bhm .d1 { font-family: var(--serif); font-size: clamp(2.6rem, 6vw, 5rem);     line-height: 1.02; letter-spacing: -0.018em; }
.bhm .d2 { font-family: var(--serif); font-size: clamp(2.1rem, 4.4vw, 3.6rem); line-height: 1.06; letter-spacing: -0.015em; }
.bhm .d3 { font-family: var(--serif); font-size: clamp(1.5rem, 2.6vw, 2.2rem); line-height: 1.12; letter-spacing: -0.012em; }
.bhm .d4 { font-family: var(--serif); font-size: clamp(1.2rem, 1.9vw, 1.5rem); line-height: 1.18; }
.bhm .num { font-family: var(--serif); font-size: clamp(3rem, 7vw, 5.5rem);    line-height: 0.92; letter-spacing: -0.02em; }

.bhm :focus-visible { outline: 2px solid var(--basalt); outline-offset: 3px; }

.bhm .tlink {
  display: inline-block; padding-bottom: 2px;
  background-image: linear-gradient(currentColor, currentColor);
  background-size: 100% 1px; background-position: 0 100%; background-repeat: no-repeat;
  transition: background-size 520ms cubic-bezier(0.22, 1, 0.36, 1);
}
@media (hover: hover) { .bhm .tlink:hover { background-size: 0% 1px; } }

/* Controls. Colour pairs fixed here so a hover can never paint ink on ink. */
.bhm .btn-outline { color: var(--charcoal); border: 1px solid var(--charcoal); background: transparent; transition: background-color 420ms ease, color 420ms ease; }
.bhm .btn-solid   { color: var(--ivory); background: var(--charcoal); border: 1px solid var(--charcoal); transition: background-color 420ms ease, border-color 420ms ease; }
.bhm .btn-quiet   { color: var(--graphite); border: 1px solid var(--line); background: transparent; transition: background-color 420ms ease, color 420ms ease, border-color 420ms ease; }
@media (hover: hover) {
  .bhm .btn-outline:hover { background: var(--charcoal); color: var(--ivory); }
  .bhm .btn-solid:hover   { background: var(--basalt); border-color: var(--basalt); }
  .bhm .btn-quiet:hover   { background: var(--charcoal); border-color: var(--charcoal); color: var(--ivory); }
}
.bhm .btn-solid:disabled, .bhm .btn-outline:disabled { opacity: 0.55; }
.bhm button:active:not(:disabled) { transform: translateY(1px); }

.bhm .filter { color: var(--slate); transition: color 380ms ease; padding-bottom: 4px; border-bottom: 1px solid transparent; }
.bhm .filter[aria-pressed="true"],
.bhm .filter[aria-current="page"] { color: var(--charcoal); border-bottom-color: var(--charcoal); }
@media (hover: hover) { .bhm .filter:hover { color: var(--charcoal); } }

.bhm .plate { position: relative; overflow: hidden; background: var(--plaster); }
.bhm .plate img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
.bhm .plate .frame {
  position: absolute; inset: 14px; border: 1px solid currentColor; opacity: 0.22;
  transition: inset 900ms cubic-bezier(0.22, 1, 0.36, 1), opacity 900ms ease;
  pointer-events: none;
}
@media (hover: hover) { .bhm .card:hover .plate .frame { inset: 7px; opacity: 0.4; } }

.bhm .panel { transform: translateY(101%); transition: transform 760ms cubic-bezier(0.22, 1, 0.36, 1); will-change: transform; }
@media (hover: hover) { .bhm .card:hover .panel, .bhm .card:focus-within .panel { transform: translateY(0); } }
@media (hover: none) { .bhm .panel { transform: none; } }

.bhm .slide {
  position: absolute; inset: 0; opacity: 0; visibility: hidden;
  transition: opacity 1400ms cubic-bezier(0.4, 0, 0.2, 1), visibility 0s linear 1400ms;
}
.bhm .slide[data-active="true"] {
  opacity: 1; visibility: visible;
  transition: opacity 1400ms cubic-bezier(0.4, 0, 0.2, 1), visibility 0s;
}

/* Documented shape exception: pagination markers are circular. */
.bhm .dot { width: 7px; height: 7px; border-radius: 999px; border: 1px solid currentColor; background: transparent; transition: background-color 420ms ease, transform 420ms ease; }
.bhm .dot[data-selected="true"] { background: currentColor; transform: scale(1.25); }

/* A plate that can be enlarged says so with the cursor. */
.bhm .zoomable { cursor: zoom-in; display: block; width: 100%; text-align: left; }

/* Lightbox. Sits above the fixed header, which is z-40. */
.bhm .lb { position: fixed; inset: 0; z-index: 50; display: grid; grid-template-rows: auto 1fr auto; background: rgba(20, 20, 19, 0.94); animation: bhmFade 240ms ease both; }
.bhm .lb-stage { min-height: 0; overflow: hidden; display: flex; align-items: center; justify-content: center; }
.bhm .lb-img { max-width: 100%; max-height: 100%; object-fit: contain; animation: bhmZoom 300ms cubic-bezier(0.22, 1, 0.36, 1) both; }
.bhm .lb-ctl { color: var(--ivory); border: 1px solid rgba(249, 248, 245, 0.34); background: transparent; transition: background-color 300ms ease, border-color 300ms ease; }
@media (hover: hover) { .bhm .lb-ctl:hover { background: rgba(249, 248, 245, 0.12); border-color: var(--ivory); } }
.bhm .lb :focus-visible { outline: 2px solid var(--ivory); outline-offset: 3px; }

@keyframes bhmFade { from { opacity: 0; } to { opacity: 1; } }
@keyframes bhmZoom { from { opacity: 0; transform: scale(0.985); } to { opacity: 1; transform: none; } }

@keyframes bhmRise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
.bhm .rise { animation: bhmRise 900ms cubic-bezier(0.22, 1, 0.36, 1) both; }

.bhm .prose { max-width: 66ch; }
.bhm .prose p { margin: 0 0 1.5em; color: var(--graphite); font-size: 1.0625rem; line-height: 1.9; }
.bhm .prose p:last-child { margin-bottom: 0; }

@media (prefers-reduced-motion: reduce) {
  .bhm *, .bhm *::before, .bhm *::after {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
  }
  .bhm .panel { transform: none; }
}
`;

/* ----------------------------------------------------------------- helpers */

/** House style permits only the plain hyphen. Records are normalised on the
 *  way to the page; the stored value is never modified. */
const tx = (v) => String(v ?? '').replace(/[–—]/g, '-');

const TONES = [
  { bg: '#E3E0D8', band: '#D8D4C8', ink: '#1E1E1E' },
  { bg: '#4E4D47', band: '#44433E', ink: '#F9F8F5' },
  { bg: '#D6D2C7', band: '#C9C4B6', ink: '#1E1E1E' },
  { bg: '#EFEDE7', band: '#E6E3DA', ink: '#1E1E1E' },
  { bg: '#262623', band: '#1C1C1A', ink: '#F9F8F5' },
];

/** Stable per-record tone, so a project keeps the same plate every visit. */
function toneFor(key = '') {
  let h = 0;
  for (let i = 0; i < key.length; i += 1) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return TONES[h % TONES.length];
}

const formatDate = (v) => {
  if (!v) return '';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
};

const projectMeta = (p) => [p.discipline, p.location, p.year].filter(Boolean).map(tx).join('. ');

/* Static brand copy. The schema has no model for these, so they claim no
   records. Numbered as a construction catalog, per the brief. */
const BAYS = [
  {
    index: '01',
    title: 'Turnkey Contracting',
    body: 'Structural RCC framed structures, complex structural repairs, fabrication, and precision interior civil execution. One accountable team from bare shell to handover.',
    lines: ['RCC framed structures', 'Complex structural repair', 'Fabrication', 'Interior civil execution'],
    material: 'Concrete technology carried through from mix design to finished surface.',
  },
  {
    index: '02',
    title: 'Project Consulting',
    body: 'Advanced on-site planning, technical guidance for civil works, multi-trade on-site coordination, and BOQ estimation. The drawing is read before it is priced.',
    lines: ['On-site planning', 'Technical guidance', 'Multi-trade coordination', 'BOQ estimation'],
    material: 'Sequencing held to the week so trades arrive in the order the build needs.',
  },
  {
    index: '03',
    title: 'Engineering & Waterproofing',
    body: 'Advanced waterproofing solutions applied without breaking existing structures, structural rehabilitation, and long-lasting civil protection.',
    lines: ['Non-invasive waterproofing', 'Structural rehabilitation', 'Civil protection', 'Membrane systems'],
    material: 'Advanced systems chosen for structural durability, not for the first inspection.',
  },
];


/* The capability index behind the three service lines. Static brand copy: the
   schema has no model for it, so it claims no records. */
const SKILLS = [
  'Reinforced concrete and RCC framing',
  'Structural repair and rehabilitation',
  'Advanced waterproofing systems',
  'Metal fabrication',
  'Stone selection, cutting and honing',
  'Joinery and veneer sequencing',
  'Multi-trade site coordination',
  'BOQ estimation and budget control',
];

/* -------------------------------------------------------------- primitives */

function Meta({ children, className = '' }) {
  return <span className={`meta ${className}`}>{children}</span>;
}
function Rule({ className = '' }) {
  return <span className={`block h-px w-full bg-[color:var(--line-soft)] ${className}`} />;
}
function Loading({ label }) {
  return <p className="t-soft text-[0.9375rem]" role="status">{label}</p>;
}
function Empty({ children }) {
  return <p className="t-soft text-[0.9375rem]">{children}</p>;
}
function Failed({ error, onRetry }) {
  return (
    <div role="alert">
      <p className="t-danger text-[0.9375rem]">{error?.message ?? 'Something went wrong.'}</p>
      {onRetry && <button type="button" onClick={onRetry} className="nav-link tlink t-ink mt-4">Try again</button>}
    </div>
  );
}

/**
 * A plate. When the record carries an uploaded coverImage the photograph is
 * shown; otherwise it is a flat tonal field with two fields meeting at a
 * hairline and one vertical division, which reads as spatial structure rather
 * than decoration. No gradient is used anywhere.
 */
function Plate({ src, label, sublabel, toneKey = '', tone, ratio, className = '', fill = false, large = false, onFail }) {
  const [failed, setFailed] = useState(false);
  // `tone` pins a plate to a chosen field; `toneKey` hashes a record to a
  // stable one. Fixed sets pin, records hash.
  const t = typeof tone === 'number' ? TONES[tone % TONES.length] : toneFor(toneKey || label || '');
  const showImage = Boolean(src) && !failed;

  return (
    <div
      className={`plate ${fill ? 'h-full w-full' : ''} ${className}`}
      style={{ background: t.bg, color: t.ink, aspectRatio: fill ? undefined : ratio }}
      role="img"
      aria-label={sublabel ? `${label}. ${sublabel}` : label}
    >
      {!showImage && (
        <>
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0" style={{ height: '38%', background: t.band }} />
          <span aria-hidden="true" className="absolute inset-x-0" style={{ bottom: '38%', height: 1, background: t.ink, opacity: 0.16 }} />
          <span aria-hidden="true" className="absolute bottom-0 top-0" style={{ left: '26%', width: 1, background: t.ink, opacity: 0.09 }} />
        </>
      )}
      {showImage && (
        <img
          src={src}
          alt=""
          onError={() => { setFailed(true); onFail?.(src); }}
          loading="lazy"
          decoding="async"
        />
      )}

      <span aria-hidden="true" className="frame" />

      <div className={`absolute inset-0 flex flex-col justify-end ${large ? 'p-10 md:p-16' : 'p-7 md:p-9'}`}
           style={showImage ? { background: 'linear-gradient(to top, rgba(30,30,30,0.55) 0%, rgba(30,30,30,0) 46%)', color: '#F9F8F5' } : undefined}>
        <span className={large ? 'd2' : 'd4'} style={{ color: showImage ? '#F9F8F5' : t.ink }}>{label}</span>
        {sublabel && (
          <span className="meta mt-4 block" style={{ color: showImage ? '#F9F8F5' : t.ink, opacity: 0.66 }}>{sublabel}</span>
        )}
      </div>
    </div>
  );
}

/** Turns a Text column into paragraphs without trusting it as HTML. */
function Prose({ text, className = '' }) {
  const paras = tx(text).split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  if (!paras.length) return null;
  return <div className={`prose ${className}`}>{paras.map((p, i) => <p key={i}>{p}</p>)}</div>;
}

/** Underline-only field, label above the input. Never placeholder as label. */
function Field({ label, name, type = 'text', textarea = false, required = false, error, autoComplete, hint, rows = 3 }) {
  const id = useId();
  const errId = `${id}-err`;
  const hintId = `${id}-hint`;
  const shared = {
    id, name, required, autoComplete,
    'aria-invalid': error ? 'true' : undefined,
    'aria-describedby': [error ? errId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined,
    className: 'w-full border-0 border-b bg-transparent pb-3 pt-1 text-[1rem] outline-none transition-colors duration-500 focus:border-[color:var(--charcoal)]',
    style: { borderBottomWidth: 1, borderColor: error ? 'var(--danger)' : 'var(--line)' },
  };
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="meta t-soft">{label}</label>
      {textarea ? <textarea rows={rows} {...shared} /> : <input type={type} {...shared} />}
      {hint && !error && <p id={hintId} className="t-soft text-[0.8125rem]">{hint}</p>}
      {error && <p id={errId} className="t-danger text-[0.8125rem]">{error}</p>}
    </div>
  );
}

/**
 * Posts to the endpoint the dashboard reads. Shared by the contact form and by
 * role applications, so everything lands in one inbox.
 * `website` is the server honeypot: real people leave it empty.
 */
function useEnquiry() {
  const [state, setState] = useState('idle');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);

  const submit = async (form, { validate, build }) => {
    const data = new FormData(form);
    const get = (k) => String(data.get(k) ?? '').trim();

    const next = validate(get);
    setErrors(next);
    setServerError(null);
    if (Object.keys(next).length) return;

    setState('sending');
    try {
      await api.post('/enquiries', build(get));
    } catch (err) {
      setServerError(err.message ?? 'That did not send. Please try again.');
      setState('idle');
      return;
    }
    // Outside the try on purpose: a throw from reset() on a form React has
    // already unmounted must not be reported as a failed send.
    form.reset();
    setState('sent');
  };

  const reset = () => { setState('idle'); setErrors({}); setServerError(null); };
  return { state, errors, serverError, submit, reset };
}

const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

function Honeypot({ id }) {
  return (
    <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }}>
      <label htmlFor={id}>Website</label>
      <input id={id} type="text" name="website" tabIndex={-1} autoComplete="off" />
    </div>
  );
}

/* ------------------------------------------------------------------- home */

function Carousel({ projects, loading, onOpen, onNavigate }) {
  const slides = projects.slice(0, 5);
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [reduced, setReduced] = useState(false);
  // A cover image can 404 (removed from disk, bad path). Plate handles this
  // for every other image; the carousel draws its own, so it needs the same
  // fallback or the home page shows a broken image.
  const [brokenCovers, setBrokenCovers] = useState(() => new Set());
  const markBroken = useCallback((id) => setBrokenCovers((prev) => {
    if (prev.has(id)) return prev;
    const next = new Set(prev);
    next.add(id);
    return next;
  }), []);

  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = (e) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onVisibility = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => { if (count && index >= count) setIndex(0); }, [count, index]);

  const playing = count > 1 && !held && !tabHidden && !reduced;
  useEffect(() => {
    if (!playing) return undefined;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), CAROUSEL_MS);
    return () => window.clearInterval(id);
  }, [playing, count]);

  const go = useCallback((n) => setIndex(((n % count) + count) % count), [count]);
  const onKeyDown = (e) => {
    if (count < 2) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
  };

  if (!count) {
    return (
      <section className="flex items-center border-b border-[color:var(--line-soft)]" style={{ height: 'min(52vh, 460px)' }}>
        <div className="mx-auto w-full max-w-[1400px] px-6 md:px-10 lg:px-16">
          {loading
            ? <Loading label="Loading the featured work" />
            : <Empty>No projects are published yet. Publish one in the dashboard and it appears here.</Empty>}
        </div>
      </section>
    );
  }

  const current = slides[Math.min(index, count - 1)];
  const t = toneFor(current.slug ?? current.title);
  const currentHasPhoto = Boolean(current.coverImage) && !brokenCovers.has(current.id);
  const ink = currentHasPhoto ? '#F9F8F5' : t.ink;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Selected work"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocusCapture={() => setHeld(true)}
      onBlurCapture={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHeld(false); }}
      onKeyDown={onKeyDown}
      className="relative w-full overflow-hidden"
      style={{ height: 'min(78vh, 760px)' }}
    >
      {slides.map((p, i) => {
        const tone = toneFor(p.slug ?? p.title);
        return (
          <div
            key={p.id}
            className="slide"
            data-active={i === index ? 'true' : 'false'}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}: ${tx(p.title)}${p.location ? `, ${tx(p.location)}` : ''}`}
            aria-hidden={i !== index}
            style={{ background: tone.bg }}
          >
            {p.coverImage && !brokenCovers.has(p.id) ? (
              <img
                src={p.coverImage}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
                onError={() => markBroken(p.id)}
              />
            ) : (
              <>
                <span aria-hidden="true" className="absolute inset-x-0 bottom-0" style={{ height: '34%', background: tone.band }} />
                <span aria-hidden="true" className="absolute inset-x-0" style={{ bottom: '34%', height: 1, background: tone.ink, opacity: 0.16 }} />
                <span aria-hidden="true" className="absolute bottom-0 top-0" style={{ left: '22%', width: 1, background: tone.ink, opacity: 0.09 }} />
              </>
            )}
            {p.coverImage && !brokenCovers.has(p.id) && (
              <span aria-hidden="true" className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(30,30,30,0.6) 0%, rgba(30,30,30,0) 52%)' }} />
            )}
          </div>
        );
      })}

      {/* Project name bottom left, pagination dots bottom right. */}
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-8 p-8 md:p-14">
        <div key={current.id} className="rise min-w-0" aria-live={playing ? 'off' : 'polite'} style={{ color: ink }}>
          <h2 className="d2" style={{ color: ink }}>
            {current.slug ? (
              <button type="button" onClick={() => onOpen(current.slug)} className="tlink text-left" style={{ color: ink }}>
                {tx(current.title)}
              </button>
            ) : tx(current.title)}
          </h2>

          {current.kind === 'slide' ? (
            <>
              {/* A slide caption is a sentence, not a metadata label, so it is
                  set in normal case rather than the tracked `meta` style the
                  project line uses. */}
              {current.caption && (
                <p className="mt-8 max-w-[52ch] text-[1.0625rem] leading-[1.7]" style={{ opacity: 0.82 }}>
                  {tx(current.caption)}
                </p>
              )}
              {current.ctaHref && (
                <button
                  type="button"
                  onClick={() => (current.ctaHref.startsWith('/') ? onNavigate(current.ctaHref) : window.open(current.ctaHref, '_blank', 'noopener'))}
                  className="nav-link mt-8 inline-flex items-center gap-2 border px-6 py-3"
                  style={{ color: ink, borderColor: ink }}
                >
                  {tx(current.ctaLabel)}
                  <ArrowUpRight size={13} strokeWidth={STROKE} />
                </button>
              )}
            </>
          ) : (
            <p className="meta mt-7" style={{ opacity: 0.7 }}>{projectMeta(current)}</p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-3" role="tablist" aria-label="Choose a project" style={{ color: ink }}>
          {slides.map((p, i) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Show ${tx(p.title)}`}
              onClick={() => go(i)}
              className="grid h-9 w-5 place-items-center"
            >
              <span aria-hidden="true" className="dot" data-selected={i === index ? 'true' : 'false'} />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

/* Section 2. Services. Cards, as asked, but a 1 + 2 bento rather than three
   identical columns: the lead service takes a wide landscape plate and the
   other two sit beneath it. Exactly three cells for three services. */
function ServicesSection({ go }) {
  const [lead, ...rest] = BAYS;
  return (
    <section className="border-t border-[color:var(--line-soft)] py-28 lg:py-36">
      <div className="mx-auto max-w-[1400px] px-6 md:px-10 lg:px-16">
        <h2 className="d1 max-w-[16ch]">Our specialty is making utility feel premium.</h2>

        <div className="mt-16 grid gap-10 lg:mt-20 lg:grid-cols-2">
          <article className="card group lg:col-span-2">
            <button type="button" onClick={() => go('/expertise')} className="block w-full text-left">
              <Plate label={lead.title} sublabel={'Bay ' + lead.index} tone={0} ratio="21 / 9" />
              <div className="mt-6 grid gap-4 border-t border-[color:var(--line-soft)] pt-5 md:grid-cols-[1fr_1fr] md:gap-16">
                <h3 className="d3"><span className="tlink">{lead.title}</span></h3>
                <p className="t-soft max-w-[52ch] text-[0.9375rem] leading-[1.8]">{lead.body}</p>
              </div>
            </button>
          </article>

          {rest.map((bay, i) => (
            <article key={bay.index} className="card group">
              <button type="button" onClick={() => go('/expertise')} className="block w-full text-left">
                <Plate label={bay.title} sublabel={'Bay ' + bay.index} tone={i === 0 ? 1 : 2} ratio="4 / 3" />
                <div className="mt-6 border-t border-[color:var(--line-soft)] pt-5">
                  <h3 className="d3 text-[clamp(1.3rem,2.2vw,1.8rem)]"><span className="tlink">{bay.title}</span></h3>
                  <p className="t-soft mt-4 max-w-[46ch] text-[0.9375rem] leading-[1.8]">{bay.body}</p>
                </div>
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* Section 3. Project showcase. Two alternating editorial rows, which is the
   zigzag cap the skill allows, then a link to the full index. A different
   layout family from the service bento above. */
function ShowcaseSection({ projects, loading, error, go }) {
  const shown = projects.slice(0, 2);

  return (
    <section className="border-t border-[color:var(--line-soft)] py-28 lg:py-36">
      <div className="mx-auto max-w-[1400px] px-6 md:px-10 lg:px-16">
        <h2 className="d1 max-w-[20ch]">Rooms drawn elsewhere, built here.</h2>

        <div className="mt-16 lg:mt-20">
          {loading && <Loading label="Loading the work" />}
          {error && <Failed error={error} />}
          {!loading && !error && shown.length === 0 && (
            <Empty>Nothing is published yet. Add a project in the dashboard and it appears here.</Empty>
          )}

          {shown.map((p, i) => (
            <article key={p.id} className="card group border-t border-[color:var(--line-soft)] py-14 first:border-t-0 first:pt-0 lg:py-20">
              <button type="button" onClick={() => go('/projects/' + p.slug)} className="block w-full text-left">
                <div className={i % 2 === 1
                  ? 'grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20'
                  : 'grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-20'}>
                  <div className={i % 2 === 1 ? 'lg:order-2' : ''}>
                    <Plate src={p.coverImage} label={tx(p.title)} sublabel={tx(p.location)} toneKey={p.slug} ratio="4 / 3" />
                  </div>
                  <div className={i % 2 === 1 ? 'flex flex-col justify-center lg:order-1' : 'flex flex-col justify-center'}>
                    <h3 className="d2"><span className="tlink">{tx(p.title)}</span></h3>
                    <p className="t-soft mt-6 text-[0.9375rem]">{projectMeta(p)}</p>
                    {p.summary && <p className="t-mid mt-8 max-w-[46ch] text-[1rem] leading-[1.85]">{tx(p.summary)}</p>}
                  </div>
                </div>
              </button>
            </article>
          ))}
        </div>

        {projects.length > 0 && (
          <button type="button" onClick={() => go('/projects')} className="nav-link btn-outline mt-16 inline-flex items-center gap-3 px-8 py-4">
            See all work
            <ArrowUpRight size={13} strokeWidth={STROKE} />
          </button>
        )}
      </div>
    </section>
  );
}

/* Section 4. Skills. A split: the two figures carry the left column, the
   capability index the right. Neither cards nor full-width rows. */
function SkillsSection({ published }) {
  const years = new Date().getFullYear() - CONTACT.established;
  return (
    <section className="border-t border-[color:var(--line-soft)] bg-[color:var(--plaster)] py-28 lg:py-36">
      <div className="mx-auto max-w-[1400px] px-6 md:px-10 lg:px-16">
        <div className="grid gap-16 lg:grid-cols-[0.8fr_1.2fr] lg:gap-24">
          <div>
            <h2 className="d1 max-w-[12ch]">What we carry ourselves.</h2>
            <div className="mt-16 grid gap-12 sm:grid-cols-2 lg:grid-cols-1">
              <div>
                <span className="num t-ink block">{years}</span>
                <p className="t-soft mt-4 max-w-[24ch] text-[0.9375rem] leading-[1.7]">
                  Years continuously on site, since {CONTACT.established}.
                </p>
              </div>
              <div>
                <span className="num t-ink block">{published}</span>
                <p className="t-soft mt-4 max-w-[24ch] text-[0.9375rem] leading-[1.7]">
                  Projects published, every one managed in the studio dashboard.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:pt-4">
            <p className="t-mid max-w-[52ch] text-[1.0625rem] leading-[1.9]">
              Nothing on this list is subcontracted out and supervised from a distance. Our own people
              hold the trowel, the drawing and the programme.
            </p>
            <ul className="mt-14 grid gap-x-14 sm:grid-cols-2">
              {SKILLS.map((skill) => (
                <li key={skill} className="t-ink border-b border-[color:var(--line)] py-5 text-[0.9375rem]">
                  {skill}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* Section 5. Blogs. Full-width text rows, so the journal reads as writing
   rather than as another card grid. */
function BlogsSection({ go }) {
  const { data, error, loading, reload } = useApi('/blogs?limit=3');
  const items = data?.items ?? [];

  return (
    <section className="border-t border-[color:var(--line-soft)] py-28 lg:py-36">
      <div className="mx-auto max-w-[1400px] px-6 md:px-10 lg:px-16">
        <h2 className="d1 max-w-[20ch]">Notes from the site.</h2>

        <div className="mt-16 lg:mt-20">
          {loading && <Loading label="Loading the journal" />}
          {error && <Failed error={error} onRetry={reload} />}
          {!loading && !error && items.length === 0 && (
            <Empty>Nothing published yet. New entries appear here as they are written.</Empty>
          )}

          {items.length > 0 && (
            <div className="border-t border-[color:var(--line)]">
              {items.map((post) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => go('/journal/' + post.slug)}
                  className="grid w-full gap-4 border-b border-[color:var(--line-soft)] py-10 text-left lg:grid-cols-[0.9fr_1.4fr_auto] lg:items-baseline lg:gap-16"
                >
                  <h3 className="d3"><span className="tlink">{tx(post.title)}</span></h3>
                  <p className="t-soft max-w-[56ch] text-[0.9375rem] leading-[1.8]">{tx(post.excerpt)}</p>
                  <span className="t-soft text-[0.8125rem] lg:text-right">
                    {[tx(post.kind), post.publishedAt ? formatDate(post.publishedAt) : null].filter(Boolean).join('. ')}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <button type="button" onClick={() => go('/journal')} className="nav-link btn-outline mt-16 inline-flex items-center gap-3 px-8 py-4">
            Read the journal
            <ArrowUpRight size={13} strokeWidth={STROKE} />
          </button>
        )}
      </div>
    </section>
  );
}

function HomeView({ go }) {
  const { data, error, loading } = useApi('/projects?limit=24');
  const projects = data?.items ?? [];
  const published = data?.total ?? projects.length;
  const flagged = projects.filter((p) => p.featured);
  const featured = flagged.length ? flagged : projects;

  // Slides authored in the dashboard lead the carousel; the featured
  // projects follow. Adding a slide therefore only ever adds, and an
  // empty slide table leaves the carousel exactly as it was. The API
  // already withholds slides outside their scheduled window.
  const { data: slideData } = useApi('/slides?limit=20');
  const slides = (slideData?.items ?? []).map((s) => ({
    id: `slide-${s.id}`,
    kind: 'slide',
    title: s.title,
    caption: s.caption,
    coverImage: s.image,
    slug: null,
    ctaLabel: s.hasCta ? s.ctaLabel : '',
    ctaHref: s.hasCta ? s.ctaHref : '',
  }));
  const hero = [...slides, ...featured];

  return (
    <div className="rise">
      <Carousel projects={hero} loading={loading} onOpen={(slug) => go('/projects/' + slug)} onNavigate={go} />
      <ServicesSection go={go} />
      <ShowcaseSection projects={featured} loading={loading} error={error} go={go} />
      <SkillsSection published={published} />
      <BlogsSection go={go} />
      <section className="border-t border-[color:var(--line-soft)] py-28 lg:py-36">
        <ContactBlock heading="Bring us in at the drawing." id="contact" />
      </section>
    </div>
  );
}

/* -------------------------------------------------------------- portfolio */

function PortfolioView({ go }) {
  const { data, error, loading, reload } = useApi('/projects?limit=60');
  const projects = data?.items ?? [];
  const [filter, setFilter] = useState('All');

  // Filters come from the disciplines actually present, so they can never
  // drift from the schema or offer a category with nothing behind it.
  const categories = useMemo(
    () => ['All', ...[...new Set(projects.map((p) => p.discipline).filter(Boolean))].sort()],
    [projects],
  );
  const shown = filter === 'All' ? projects : projects.filter((p) => p.discipline === filter);

  useEffect(() => { if (!categories.includes(filter)) setFilter('All'); }, [categories, filter]);

  const ratios = ['4 / 5', '4 / 3', '3 / 4'];

  return (
    <div className="rise pt-28 lg:pt-36">
      <div className="mx-auto max-w-[1400px] px-6 md:px-10 lg:px-16">
        <h1 className="d1 max-w-[18ch]">Built work, plate by plate.</h1>

        {categories.length > 1 && (
          <div className="mt-16 flex flex-wrap items-center gap-x-10 gap-y-4 border-b border-[color:var(--line)] pb-6">
            {categories.map((c) => (
              <button key={c} type="button" onClick={() => setFilter(c)} aria-pressed={filter === c} className="filter nav-link">
                {c}
              </button>
            ))}
          </div>
        )}

        <div className="mt-16 lg:mt-20">
          {loading && <Loading label="Loading the work" />}
          {error && <Failed error={error} onRetry={reload} />}
          {!loading && !error && projects.length === 0 && (
            <Empty>Nothing is published yet. Add a project in the dashboard and it appears here.</Empty>
          )}

          {shown.length > 0 && (
            <div className="grid grid-cols-1 gap-x-10 gap-y-16 md:grid-cols-2 lg:grid-cols-3">
              {shown.map((p, i) => (
                <article key={p.id} className={`card group ${i % 3 === 1 ? 'lg:mt-20' : ''} ${i % 3 === 2 ? 'lg:mt-8' : ''}`}>
                  <button type="button" onClick={() => go(`/projects/${p.slug}`)} className="block w-full text-left">
                    <div className="relative overflow-hidden">
                      <Plate
                        src={p.coverImage}
                        label={tx(p.title)}
                        sublabel={tx(p.location)}
                        toneKey={p.slug}
                        ratio={ratios[i % ratios.length]}
                      />
                      {/* Metadata panel: hover reveals it, touch shows it always. */}
                      <div className="panel absolute inset-x-0 bottom-0 bg-[color:var(--ivory)] px-6 py-6">
                        <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
                          {[
                            ['Discipline', p.discipline],
                            ['Location', p.location],
                            ['Year', p.year],
                            ['Client', p.client],
                          ].filter(([, v]) => v).map(([k, v]) => (
                            <div key={k}>
                              <dt className="meta t-soft">{k}</dt>
                              <dd className="t-ink mt-1.5 text-[0.875rem]">{tx(v)}</dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                    </div>
                    <div className="mt-5 border-t border-[color:var(--line-soft)] pt-4">
                      <h2 className="d4"><span className="tlink">{tx(p.title)}</span></h2>
                      {p.summary && <p className="t-soft mt-3 max-w-[42ch] text-[0.875rem] leading-[1.75]">{tx(p.summary)}</p>}
                    </div>
                  </button>
                </article>
              ))}
            </div>
          )}

          {!loading && projects.length > 0 && shown.length === 0 && (
            <Empty>No work published under that category yet.</Empty>
          )}
        </div>

        <p className="t-soft mt-20 max-w-[62ch] text-[0.8125rem] leading-[1.8]">
          Records without an uploaded image show a tonal plate. Upload one in the dashboard to replace it.
        </p>
      </div>
    </div>
  );
}

/**
 * Renders into the theme root rather than in place. The view wrapper animates
 * on mount, which gives it its own stacking context, and an overlay inside it
 * cannot rise above the fixed header no matter what z-index it carries.
 * The root is still inside .bhm, so the scoped styles apply.
 */
function LightboxPortal({ children }) {
  const [host, setHost] = useState(null);
  useEffect(() => { setHost(document.getElementById('bhm-root')); }, []);
  if (!host) return null;
  return createPortal(children, host);
}

/**
 * Enlarges a photograph. A real dialog, not just a bigger image: focus moves
 * in and is trapped, Escape and the backdrop close it, arrows move between
 * photographs, the page behind cannot scroll, and focus returns to the plate
 * that opened it.
 */
function Lightbox({ photos, index, title, onIndex, onClose }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const count = photos.length;
  const photo = photos[index];

  // Focus the close button on open, and put focus back where it came from.
  useEffect(() => {
    const opener = document.activeElement;
    closeRef.current?.focus();
    return () => { if (opener instanceof HTMLElement) opener.focus(); };
  }, []);

  // The page behind a modal must not scroll.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  const onKeyDown = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); onClose(); return; }
    if (count > 1 && e.key === 'ArrowRight') { e.preventDefault(); onIndex((index + 1) % count); return; }
    if (count > 1 && e.key === 'ArrowLeft') { e.preventDefault(); onIndex((index - 1 + count) % count); return; }
    if (e.key !== 'Tab') return;

    // Trap Tab inside the dialog.
    const focusable = dialogRef.current?.querySelectorAll('button');
    if (!focusable || !focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  return (
    <div
      ref={dialogRef}
      className="lb"
      role="dialog"
      aria-modal="true"
      aria-label={`${title}, photograph ${index + 1} of ${count}`}
      onKeyDown={onKeyDown}
    >
      <div className="flex items-center justify-between gap-6 px-6 py-5 md:px-10">
        <span className="meta" style={{ color: 'var(--ivory)', opacity: 0.7 }}>
          {count > 1 ? `${title}. ${index + 1} of ${count}` : title}
        </span>
        <button ref={closeRef} type="button" onClick={onClose} className="lb-ctl nav-link px-5 py-2.5" aria-label="Close the photograph">
          Close
        </button>
      </div>

      {/* The backdrop closes; a click on the photograph itself does not. */}
      <div className="lb-stage px-6 md:px-10" onClick={onClose} role="presentation">
        <img
          key={photo}
          src={photo}
          alt={`${title}, photograph ${index + 1} of ${count}`}
          className="lb-img"
          onClick={(e) => e.stopPropagation()}
        />
      </div>

      <div className="flex items-center justify-center gap-3 px-6 py-6 md:px-10">
        {count > 1 && (
          <>
            <button type="button" onClick={() => onIndex((index - 1 + count) % count)} className="lb-ctl grid h-11 w-11 place-items-center" aria-label="Previous photograph">
              <ArrowLeft size={16} strokeWidth={STROKE} />
            </button>
            <button type="button" onClick={() => onIndex((index + 1) % count)} className="lb-ctl grid h-11 w-11 place-items-center" aria-label="Next photograph">
              <ArrowRight size={16} strokeWidth={STROKE} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function ProjectDetailView({ slug, go }) {
  const { data, error, loading, reload } = useApi(`/projects/${slug}`);
  const project = data?.item ?? null;
  const gallery = Array.isArray(project?.gallery) ? project.gallery.filter(Boolean) : [];

  // Only photographs that actually load can be enlarged. A record with no
  // image shows a tonal plate, and a path that 404s is dropped as soon as the
  // browser reports it, so neither offers to open something that is not there.
  const [broken, setBroken] = useState(() => new Set());
  const markBroken = useCallback((src) => setBroken((prev) => {
    if (prev.has(src)) return prev;
    const next = new Set(prev);
    next.add(src);
    return next;
  }), []);
  const canOpen = (src) => Boolean(src) && !broken.has(src);
  const photos = [project?.coverImage, ...gallery].filter(canOpen);
  const [zoom, setZoom] = useState(null);
  const openAt = (src) => { const i = photos.indexOf(src); if (i >= 0) setZoom(i); };

  return (
    <div className="rise pt-28 lg:pt-36">
      <div className="mx-auto max-w-[1400px] px-6 md:px-10 lg:px-16">
        <button type="button" onClick={() => go('/projects')} className="nav-link tlink t-mid inline-flex items-center gap-2">
          <ArrowLeft size={13} strokeWidth={STROKE} />
          All work
        </button>

        {loading && <div className="mt-16"><Loading label="Loading the project" /></div>}
        {error && <div className="mt-16"><Failed error={error} onRetry={reload} /></div>}

        {project && (
          <>
            <header className="mt-14 max-w-[24ch]">
              <h1 className="d1">{tx(project.title)}</h1>
              <p className="t-soft mt-8 text-[0.9375rem]">{projectMeta(project)}</p>
            </header>

            {project.summary && (
              <p className="t-mid mt-12 max-w-[58ch] text-[1.0625rem] leading-[1.9]">{tx(project.summary)}</p>
            )}

            <div className="mt-16 lg:mt-20">
              {canOpen(project.coverImage) ? (
                <button type="button" className="zoomable" onClick={() => openAt(project.coverImage)} aria-label={`Enlarge the cover photograph of ${tx(project.title)}`}>
                  <Plate src={project.coverImage} onFail={markBroken} label={tx(project.title)} sublabel={tx(project.location)} toneKey={project.slug} ratio="16 / 9" large />
                </button>
              ) : (
                <Plate src={project.coverImage} onFail={markBroken} label={tx(project.title)} sublabel={tx(project.location)} toneKey={project.slug} ratio="16 / 9" large />
              )}
            </div>

            {project.description && <div className="mt-20"><Prose text={project.description} /></div>}

            {gallery.length > 0 && (
              <section className="mt-24 lg:mt-32" aria-label="Project gallery">
                <Rule />
                <Meta className="t-soft mt-10 block">Gallery</Meta>
                <div className="mt-10 grid gap-10 sm:grid-cols-2">
                  {gallery.map((src, i) => {
                    const plate = (
                      <Plate src={src} onFail={markBroken} label={`${tx(project.title)}`} sublabel={`View ${i + 1}`} toneKey={`${project.slug}-${i}`} ratio="4 / 3" />
                    );
                    return canOpen(src) ? (
                      <button
                        key={`${src}-${i}`}
                        type="button"
                        className="zoomable"
                        onClick={() => openAt(src)}
                        aria-label={`Enlarge photograph ${i + 1} of ${gallery.length}`}
                      >
                        {plate}
                      </button>
                    ) : (
                      <div key={`${src}-${i}`}>{plate}</div>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}

        {!loading && !error && !project && (
          <div className="mt-16">
            <h1 className="d2 max-w-[20ch]">That project is not published.</h1>
            <button type="button" onClick={() => go('/projects')} className="nav-link tlink t-ink mt-10">Back to the work</button>
          </div>
        )}
      </div>

      {zoom !== null && photos[zoom] && (
        <LightboxPortal>
          <Lightbox
            photos={photos}
            index={zoom}
            title={tx(project?.title ?? 'Project')}
            onIndex={setZoom}
            onClose={() => setZoom(null)}
          />
        </LightboxPortal>
      )}
    </div>
  );
}

/* -------------------------------------------------------------- expertise */

function ExpertiseView() {
  return (
    <div className="rise pt-28 lg:pt-36">
      <div className="mx-auto max-w-[1400px] px-6 md:px-10 lg:px-16">
        <h1 className="d1 max-w-[20ch]">Three bays of capability.</h1>
        <p className="t-soft mt-14 max-w-[56ch] text-[1.0625rem] leading-[1.9]">
          Read this the way you would read a catalog. Each bay is a body of work we carry ourselves,
          with our own supervisors on the floor.
        </p>
      </div>

      <div className="mt-20 lg:mt-28">
        {BAYS.map((bay, i) => (
          <section key={bay.index} className={`border-t border-[color:var(--line-soft)] py-20 lg:py-28 ${i % 2 === 1 ? 'bg-[color:var(--plaster)]' : ''}`}>
            <div className="mx-auto max-w-[1400px] px-6 md:px-10 lg:px-16">
              <div className={`grid gap-12 lg:gap-20 ${i % 2 === 1 ? 'lg:grid-cols-[0.85fr_1.15fr]' : 'lg:grid-cols-[1.15fr_0.85fr]'}`}>
                <div className={i % 2 === 1 ? 'lg:order-2' : ''}>
                  <div className="flex items-baseline gap-6">
                    <span className="d3 t-accent">{bay.index}</span>
                    <h2 className="d2">{bay.title}</h2>
                  </div>
                  <p className="t-mid mt-12 max-w-[54ch] text-[1.0625rem] leading-[1.9]">{bay.body}</p>
                  <ul className="mt-12 grid gap-x-10 gap-y-3 sm:grid-cols-2">
                    {bay.lines.map((line) => (
                      <li key={line} className="t-soft border-b border-[color:var(--line-soft)] pb-3 text-[0.9375rem]">{line}</li>
                    ))}
                  </ul>
                  <p className="t-accent mt-10 max-w-[48ch] text-[0.9375rem] leading-[1.8]">{bay.material}</p>
                </div>
                <div className={i % 2 === 1 ? 'lg:order-1' : ''}>
                  <Plate label={bay.title} sublabel={`Bay ${bay.index}`} tone={i} ratio="4 / 3" />
                </div>
              </div>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ about */

function AboutView() {
  return (
    <div className="rise pt-28 lg:pt-36">
      <div className="mx-auto max-w-[1400px] px-6 md:px-10 lg:px-16">
        <h1 className="d1 max-w-[20ch]">The hands that build what the mind draws.</h1>

        <div className="mt-20 grid gap-16 lg:mt-24 lg:grid-cols-[1.1fr_0.9fr] lg:gap-24">
          <div className="prose">
            <p>
              An architect resolves a room on paper. Somebody has to hold that resolution while the
              building argues with it. That is the work we do. We take the drawing set, survey what is
              really there, and carry the design through demolition, structure, services and finish
              without letting it drift.
            </p>
            <p>
              Most of what decides a room is settled before anything is visible. Whether a slab was cut
              cleanly. Whether the fall of a bathroom floor was set before tiling. Whether the
              waterproofing was applied as a system rather than a coat. We treat that half of the job as
              the half that matters, because it is the half that cannot be revisited.
            </p>
            <p>
              On site we run our own supervisors, so accountability never fragments across vendors.
              Trades are sequenced to the week and set out from a single datum. That is why shadow gaps
              stay parallel and stone courses land where the elevation said they would.
            </p>
            <p>
              Wood, stone and metal are handled to the tolerance the drawing implies, not the tolerance
              the site would settle for. Veneers sequenced from one log. Stone selected slab by slab and
              honed in place. Metal fabricated to fit the opening it was drawn for.
            </p>
          </div>

          <aside>
            <Plate label="Anil Chitroda" sublabel="Founder" toneKey="founder" ratio="4 / 5" />
            <div className="mt-8 border-t border-[color:var(--line)] pt-8">
              <p className="t-mid text-[1rem] leading-[1.85]">
                Bhanu Enterprise has been on site since {CONTACT.established}, working alongside the
                practices whose names sit on the drawings. The founder still walks the floor.
              </p>
              <dl className="mt-10 grid gap-6">
                <div>
                  <dt className="meta t-soft">Founded</dt>
                  <dd className="d4 mt-2">{CONTACT.established}</dd>
                </div>
                <div>
                  <dt className="meta t-soft">Practice</dt>
                  <dd className="d4 mt-2">Structural execution and contracting</dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- journal */

function JournalView({ go }) {
  const { data, error, loading, reload } = useApi('/blogs?limit=40');
  const items = data?.items ?? [];

  return (
    <div className="rise pt-28 lg:pt-36">
      <div className="mx-auto max-w-[1400px] px-6 md:px-10 lg:px-16">
        <h1 className="d1 max-w-[20ch]">Notes from the site.</h1>
        <p className="t-soft mt-14 max-w-[54ch] text-[1.0625rem] leading-[1.9]">
          What we learn between the drawing and the finished room. Written and published from the
          studio dashboard.
        </p>

        <div className="mt-20">
          {loading && <Loading label="Loading the journal" />}
          {error && <Failed error={error} onRetry={reload} />}
          {!loading && !error && items.length === 0 && (
            <Empty>Nothing published yet. New entries appear here as they are written.</Empty>
          )}

          {items.length > 0 && (
            <div className="grid gap-x-10 gap-y-16 md:grid-cols-2 lg:grid-cols-3">
              {items.map((post, i) => (
                <article key={post.id} className={`card group ${i % 3 === 1 ? 'lg:mt-16' : ''}`}>
                  <button type="button" onClick={() => go(`/journal/${post.slug}`)} className="block w-full text-left">
                    <Plate
                      src={post.coverImage}
                      label={tx(post.kind)}
                      toneKey={post.slug}
                      ratio={i % 3 === 1 ? '4 / 3' : '4 / 5'}
                    />
                    <div className="mt-5 border-t border-[color:var(--line-soft)] pt-4">
                      <h2 className="d4"><span className="tlink">{tx(post.title)}</span></h2>
                      {post.excerpt && <p className="t-soft mt-3 max-w-[42ch] text-[0.875rem] leading-[1.75]">{tx(post.excerpt)}</p>}
                      <p className="t-soft mt-4 text-[0.8125rem]">
                        {[tx(post.author), post.publishedAt ? formatDate(post.publishedAt) : null].filter(Boolean).join('. ')}
                      </p>
                    </div>
                  </button>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function JournalPostView({ slug, go }) {
  const { data, error, loading, reload } = useApi(`/blogs/${slug}`);
  const post = data?.item ?? null;
  const tags = Array.isArray(post?.tags) ? post.tags.filter(Boolean) : [];

  return (
    <div className="rise pt-28 lg:pt-36">
      <div className="mx-auto max-w-[1400px] px-6 md:px-10 lg:px-16">
        <button type="button" onClick={() => go('/journal')} className="nav-link tlink t-mid inline-flex items-center gap-2">
          <ArrowLeft size={13} strokeWidth={STROKE} />
          All entries
        </button>

        {loading && <div className="mt-16"><Loading label="Loading the entry" /></div>}
        {error && <div className="mt-16"><Failed error={error} onRetry={reload} /></div>}

        {post && (
          <>
            <header className="mt-14 max-w-[28ch]">
              <h1 className="d1">{tx(post.title)}</h1>
              <p className="t-soft mt-8 text-[0.9375rem]">
                {[tx(post.kind), tx(post.author), post.publishedAt ? formatDate(post.publishedAt) : null].filter(Boolean).join('. ')}
              </p>
            </header>

            <div className="mt-16">
              <Plate src={post.coverImage} label={tx(post.kind)} toneKey={post.slug} ratio="16 / 9" large />
            </div>

            {post.excerpt && <p className="t-mid mt-16 max-w-[58ch] text-[1.125rem] leading-[1.85]">{tx(post.excerpt)}</p>}
            {post.content && <div className="mt-12"><Prose text={post.content} /></div>}

            {tags.length > 0 && (
              <div className="mt-20 flex flex-wrap gap-x-8 gap-y-3 border-t border-[color:var(--line-soft)] pt-8">
                {tags.map((tag) => <Meta key={tag} className="t-soft">{tx(tag)}</Meta>)}
              </div>
            )}
          </>
        )}

        {!loading && !error && !post && (
          <div className="mt-16">
            <h1 className="d2 max-w-[20ch]">That entry is not published.</h1>
            <button type="button" onClick={() => go('/journal')} className="nav-link tlink t-ink mt-10">Back to the journal</button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- careers */

function CareersView({ go }) {
  const { data, error, loading, reload } = useApi('/jobs?limit=60');
  const roles = data?.items ?? [];

  return (
    <div className="rise pt-28 lg:pt-36">
      <div className="mx-auto max-w-[1400px] px-6 md:px-10 lg:px-16">
        <h1 className="d1 max-w-[20ch]">There is room for a few more.</h1>
        <p className="t-soft mt-14 max-w-[54ch] text-[1.0625rem] leading-[1.9]">
          We hire people who want to be on site, who read a drawing properly, and who care about the
          half of the work nobody photographs.
        </p>

        <div className="mt-20">
          {loading && <Loading label="Loading open roles" />}
          {error && <Failed error={error} onRetry={reload} />}
          {!loading && !error && roles.length === 0 && (
            <Empty>No roles are open at the moment. Write to us anyway if you think you belong here.</Empty>
          )}

          {roles.length > 0 && (
            <div className="border-t border-[color:var(--line)]">
              {roles.map((job) => (
                <button
                  key={job.id}
                  type="button"
                  onClick={() => go(`/careers/${job.slug}`)}
                  className="grid w-full gap-3 border-b border-[color:var(--line-soft)] py-8 text-left sm:grid-cols-[1.2fr_1fr_auto] sm:items-baseline sm:gap-10"
                >
                  <h2 className="d3"><span className="tlink">{tx(job.title)}</span></h2>
                  <p className="t-soft text-[0.9375rem]">
                    {[job.department, job.location, tx(job.experience)].filter(Boolean).join('. ')}
                  </p>
                  <span className="nav-link t-accent inline-flex items-center gap-2">
                    {job.openings > 1 ? `${job.openings} openings` : 'Read the role'}
                    <ArrowUpRight size={13} strokeWidth={STROKE} />
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ApplyForm({ role }) {
  const { state, errors, serverError, submit, reset } = useEnquiry();

  const onSubmit = (event) => {
    event.preventDefault();
    submit(event.currentTarget, {
      validate: (get) => {
        const next = {};
        if (!get('name')) next.name = 'Please tell us your name.';
        if (!get('email')) next.email = 'We need an address to reply to.';
        else if (!emailOk(get('email'))) next.email = 'Enter a valid email address.';
        if (!get('message')) next.message = 'A short note about your experience is enough.';
        return next;
      },
      build: (get) => ({
        name: get('name'),
        email: get('email'),
        phone: get('phone'),
        subject: `Application: ${role}`,
        message: get('message'),
        source: 'careers',
        website: get('website'),
      }),
    });
  };

  if (state === 'sent') {
    return (
      <div role="status">
        <p className="d3">Thank you. We have your application and will be in touch.</p>
        <button type="button" onClick={reset} className="nav-link tlink t-ink mt-8">Send another</button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-8">
      <Field label="Name" name="name" required error={errors.name} autoComplete="name" />
      <Field label="Email" name="email" type="email" required error={errors.email} autoComplete="email" />
      <Field label="Phone" name="phone" type="tel" autoComplete="tel" />
      <Field label="Where you have worked" name="message" textarea rows={4} required error={errors.message} />
      <Honeypot id="apply-website" />
      {serverError && <p className="t-danger text-[0.875rem]" role="alert">{serverError}</p>}
      <button type="submit" disabled={state === 'sending'} className="nav-link btn-solid mt-1 flex w-full items-center justify-between gap-12 px-8 py-5 sm:w-fit">
        {state === 'sending' ? 'Sending' : 'Apply for this role'}
        <ArrowUpRight size={14} strokeWidth={STROKE} />
      </button>
    </form>
  );
}

function JobDetailView({ slug, go }) {
  const { data, error, loading, reload } = useApi(`/jobs/${slug}`);
  const job = data?.item ?? null;
  const list = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);

  return (
    <div className="rise pt-28 lg:pt-36">
      <div className="mx-auto max-w-[1400px] px-6 md:px-10 lg:px-16">
        <button type="button" onClick={() => go('/careers')} className="nav-link tlink t-mid inline-flex items-center gap-2">
          <ArrowLeft size={13} strokeWidth={STROKE} />
          All roles
        </button>

        {loading && <div className="mt-16"><Loading label="Loading the role" /></div>}
        {error && <div className="mt-16"><Failed error={error} onRetry={reload} /></div>}

        {job && (
          <div className="mt-14 grid gap-16 lg:grid-cols-[1.15fr_0.85fr] lg:gap-24">
            <div>
              <header className="max-w-[24ch]">
                <h1 className="d1">{tx(job.title)}</h1>
                <p className="t-soft mt-8 text-[0.9375rem]">
                  {[job.department, job.employmentType, job.location, tx(job.experience),
                    job.openings > 1 ? `${job.openings} openings` : null].filter(Boolean).join('. ')}
                </p>
                {job.closesAt && <p className="t-soft mt-3 text-[0.875rem]">Applications close {formatDate(job.closesAt)}.</p>}
              </header>

              {job.summary && <p className="t-mid mt-12 max-w-[56ch] text-[1.0625rem] leading-[1.9]">{tx(job.summary)}</p>}
              {job.description && <div className="mt-12"><Prose text={job.description} /></div>}

              {list(job.responsibilities).length > 0 && (
                <section className="mt-16">
                  <Meta className="t-accent">What the role covers</Meta>
                  <ul className="mt-8 grid gap-3">
                    {list(job.responsibilities).map((r) => (
                      <li key={r} className="t-mid border-b border-[color:var(--line-soft)] pb-3 text-[0.9375rem] leading-[1.7]">{tx(r)}</li>
                    ))}
                  </ul>
                </section>
              )}

              {list(job.requirements).length > 0 && (
                <section className="mt-14">
                  <Meta className="t-accent">What we look for</Meta>
                  <ul className="mt-8 grid gap-3">
                    {list(job.requirements).map((r) => (
                      <li key={r} className="t-mid border-b border-[color:var(--line-soft)] pb-3 text-[0.9375rem] leading-[1.7]">{tx(r)}</li>
                    ))}
                  </ul>
                </section>
              )}
            </div>

            <aside className="lg:sticky lg:top-28 lg:self-start">
              <div className="border-t border-[color:var(--line)] pt-8">
                <h2 className="d3">Apply</h2>
                <p className="t-soft mt-4 max-w-[34ch] text-[0.9375rem] leading-[1.7]">
                  Tell us where you have worked. We read every one.
                </p>
                <div className="mt-10"><ApplyForm role={tx(job.title)} /></div>
              </div>
            </aside>
          </div>
        )}

        {!loading && !error && !job && (
          <div className="mt-16">
            <h1 className="d2 max-w-[20ch]">That role is no longer open.</h1>
            <button type="button" onClick={() => go('/careers')} className="nav-link tlink t-ink mt-10">See the open roles</button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- contact */

/**
 * The enquiry block. Rendered both as the home page's last section and as the
 * /contact page, so there is one implementation and one set of field names.
 */
function ContactBlock({ heading, id }) {
  const { state, errors, serverError, submit, reset } = useEnquiry();

  const onSubmit = (event) => {
    event.preventDefault();
    submit(event.currentTarget, {
      validate: (get) => {
        const next = {};
        if (!get('name')) next.name = 'Please tell us who you are.';
        if (!get('email')) next.email = 'We need an address to reply to.';
        else if (!emailOk(get('email'))) next.email = 'Enter a valid email address.';
        if (!get('scope')) next.scope = 'A sentence about the scope is enough.';
        return next;
      },
      build: (get) => ({
        name: get('name'),
        email: get('email'),
        phone: get('phone'),
        subject: get('practice') ? `Practice: ${get('practice')}` : '',
        message: [get('scope'), get('location') ? `Location: ${get('location')}` : null].filter(Boolean).join('\n\n'),
        source: 'contact',
        website: get('website'),
      }),
    });
  };

  return (
    <div id={id} className="mx-auto max-w-[1400px] px-6 md:px-10 lg:px-16">
      <h2 className="d1 max-w-[18ch]">{heading}</h2>

      <div className="mt-20 grid gap-16 lg:mt-24 lg:grid-cols-[0.85fr_1.15fr] lg:gap-24">
        <div>
          <div className="border-t border-[color:var(--line)] pt-8">
            <Meta className="t-soft">Address</Meta>
            <address className="d4 mt-4 max-w-[26ch] not-italic">{CONTACT.office}</address>
          </div>
          <div className="mt-12 border-t border-[color:var(--line)] pt-8">
            <Meta className="t-soft">Digital</Meta>
            <a href={`mailto:${CONTACT.email}`} className="d4 tlink mt-4 block w-fit">{CONTACT.email}</a>
          </div>
          <div className="mt-12 border-t border-[color:var(--line)] pt-8">
            <Meta className="t-soft">Direct</Meta>
            <a href={`tel:${CONTACT.phoneHref}`} className="d4 tlink mt-4 block w-fit">{CONTACT.phoneDisplay}</a>
            <p className="t-soft mt-4 text-[0.9375rem]">{CONTACT.contactPerson}. Landline {CONTACT.landline}.</p>
          </div>
        </div>

        <div>
          {state === 'sent' ? (
            <div className="flex min-h-[320px] flex-col justify-center" role="status">
              <p className="d2 max-w-[22ch]">Thank you. We will come back to you within two working days.</p>
              <button type="button" onClick={reset} className="nav-link tlink t-ink mt-10 w-fit">Send another</button>
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate className="grid gap-10">
              <div className="grid gap-10 sm:grid-cols-2">
                <Field label="Name" name="name" required error={errors.name} autoComplete="name" />
                <Field label="Email" name="email" type="email" required error={errors.email} autoComplete="email" />
              </div>
              <div className="grid gap-10 sm:grid-cols-2">
                <Field label="Architect practice" name="practice" autoComplete="organization" />
                <Field label="Location" name="location" hint="Where the project sits." />
              </div>
              <Field label="Project scope" name="scope" textarea required error={errors.scope} />
              <Honeypot id={`${id ?? 'contact'}-website`} />
              {serverError && <p className="t-danger text-[0.875rem]" role="alert">{serverError}</p>}
              <button type="submit" disabled={state === 'sending'} className="nav-link btn-solid mt-2 flex w-full items-center justify-between gap-12 px-8 py-5 sm:w-fit">
                {state === 'sending' ? 'Sending' : 'Send Enquiry'}
                <ArrowUpRight size={14} strokeWidth={STROKE} />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function ContactView() {
  return (
    <div className="rise pt-28 lg:pt-36">
      <ContactBlock heading="Bring us in at the drawing." id="contact-page" />
    </div>
  );
}

/* ------------------------------------------------------------------ shell */

const NAV = [
  { to: '/projects', label: 'Portfolio' },
  { to: '/expertise', label: 'Expertise' },
  { to: '/about', label: 'About' },
  { to: '/journal', label: 'Journal' },
  { to: '/careers', label: 'Careers' },
];

function Header({ pathname, go }) {
  const [open, setOpen] = useState(false);
  const nav = (to) => () => { setOpen(false); go(to); };
  const active = (to) => pathname === to || pathname.startsWith(`${to}/`);

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-[color:var(--line-soft)] bg-[color:var(--ivory)]">
      <div className="mx-auto flex h-[68px] max-w-[1400px] items-center justify-between px-6 md:px-10 lg:px-16">
        <button type="button" onClick={nav('/')} className="flex items-baseline gap-3 text-left">
          <span className="d4 t-ink">Bhanu Enterprise</span>
          <Meta className="t-accent hidden sm:inline">Estd. {CONTACT.established}</Meta>
        </button>

        <nav className="hidden items-center gap-9 lg:flex" aria-label="Primary">
          {NAV.map((v) => (
            <button
              key={v.to}
              type="button"
              onClick={nav(v.to)}
              aria-current={active(v.to) ? 'page' : undefined}
              className="nav-link filter"
            >
              {v.label}
            </button>
          ))}
          <button type="button" onClick={nav('/contact')} className="nav-link btn-outline ml-2 flex items-center gap-2 whitespace-nowrap px-6 py-3">
            Contact
            <ArrowUpRight size={13} strokeWidth={STROKE} />
          </button>
        </nav>

        <button type="button" onClick={() => setOpen((v) => !v)} className="t-ink lg:hidden" aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'}>
          {open ? <X size={21} strokeWidth={STROKE} /> : <Menu size={21} strokeWidth={STROKE} />}
        </button>
      </div>

      <div className={`overflow-hidden border-t border-[color:var(--line-soft)] transition-[max-height] duration-500 lg:hidden ${open ? 'max-h-96' : 'max-h-0'}`}>
        <nav className="flex flex-col gap-6 px-6 py-8" aria-label="Primary mobile">
          {NAV.map((v) => (
            <button key={v.to} type="button" onClick={nav(v.to)} className="nav-link t-soft text-left">{v.label}</button>
          ))}
          <button type="button" onClick={nav('/contact')} className="nav-link btn-outline mt-1 inline-flex w-fit items-center gap-2 px-6 py-3">
            Contact
            <ArrowUpRight size={13} strokeWidth={STROKE} />
          </button>
        </nav>
      </div>
    </header>
  );
}

function Footer({ go }) {
  return (
    <footer className="mt-32 border-t border-[color:var(--line-soft)] bg-[color:var(--plaster)]">
      <div className="mx-auto max-w-[1400px] px-6 py-16 md:px-10 lg:px-16">
        <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-[1.2fr_0.9fr_0.9fr]">
          <div>
            <p className="d3">Bhanu Enterprise</p>
            <address className="t-soft mt-5 max-w-[26ch] text-[0.9375rem] not-italic leading-[1.7]">{CONTACT.office}</address>
          </div>
          <div>
            <Meta className="t-soft">Contact</Meta>
            <div className="mt-5 grid gap-2 text-[0.9375rem]">
              <a href={`mailto:${CONTACT.email}`} className="tlink t-mid w-fit">{CONTACT.email}</a>
              <a href={`tel:${CONTACT.phoneHref}`} className="tlink t-mid w-fit">{CONTACT.phoneDisplay}</a>
            </div>
          </div>
          <div>
            <Meta className="t-soft">Pages</Meta>
            <div className="mt-5 grid gap-2">
              {NAV.map((v) => (
                <button key={v.to} type="button" onClick={() => go(v.to)} className="tlink t-mid w-fit text-left text-[0.9375rem]">{v.label}</button>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-16 flex flex-col gap-3 border-t border-[color:var(--line-soft)] pt-8 sm:flex-row sm:items-center sm:justify-between">
          <Meta className="t-soft">Structural execution and contracting</Meta>
          <Meta className="t-soft">Estd. {CONTACT.established}</Meta>
        </div>
      </div>
    </footer>
  );
}

/* ------------------------------------------------------------------- page */

export default function BhanuMonograph() {
  const location = useLocation();
  const navigate = useNavigate();
  const { slug } = useParams();
  const mainRef = useRef(null);
  const path = location.pathname;

  // base.css paints <body> with the admin theme's dark ground, so repaint it
  // for the life of the public site and restore it on unmount.
  useEffect(() => {
    const body = document.body;
    const prevBg = body.style.background;
    const prevColor = body.style.color;
    body.style.background = '#F9F8F5';
    body.style.color = '#1E1E1E';
    return () => { body.style.background = prevBg; body.style.color = prevColor; };
  }, []);

  const go = useCallback((to) => {
    if (to === path) return;
    navigate(to);
  }, [navigate, path]);

  // A route change leaves the reader wherever they were scrolled, which reads
  // as a bug, and leaves focus in the old view for keyboard users.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    window.requestAnimationFrame(() => mainRef.current?.focus());
  }, [path]);

  let view;
  if (path === '/') view = <HomeView go={go} />;
  else if (path === '/projects') view = <PortfolioView go={go} />;
  else if (path.startsWith('/projects/')) view = <ProjectDetailView slug={slug} go={go} />;
  else if (path === '/expertise') view = <ExpertiseView />;
  else if (path === '/about') view = <AboutView />;
  else if (path === '/journal') view = <JournalView go={go} />;
  else if (path.startsWith('/journal/')) view = <JournalPostView slug={slug} go={go} />;
  else if (path === '/careers') view = <CareersView go={go} />;
  else if (path.startsWith('/careers/')) view = <JobDetailView slug={slug} go={go} />;
  else view = <ContactView />;

  return (
    <div id="bhm-root" className="bhm min-h-[100dvh]">
      <style>{CSS}</style>
      <Header pathname={path} go={go} />
      {/* key remounts on route change so the mount fade runs each time. */}
      <main ref={mainRef} tabIndex={-1} key={path} className="pt-[68px] outline-none">
        {view}
      </main>
      <Footer go={go} />
    </div>
  );
}
