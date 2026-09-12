/**
 * Bhanu Enterprise - the public site.
 *
 * DESIGN READ
 * Architectural-editorial portfolio for a structural execution firm addressing
 * high-end architects. Gallery whitespace, a warm cream ground, Cormorant
 * Garamond display over Inter. Styled entirely with Tailwind utilities; the
 * tokens (luxury palette, fonts, the 8vw `section` spacing, keyframes) live in
 * client/tailwind.config.js.
 *
 * DIALS  DESIGN_VARIANCE 5, MOTION_INTENSITY 5, VISUAL_DENSITY 2.
 * Lenis carries the scroll (lib/motion.js). Everything else is CSS: hover and
 * focus states, the carousel crossfade and slide timer, the mobile menu, one
 * slow fade when a view mounts. No scroll listeners, no scroll-triggered
 * reveals. All of it collapses under prefers-reduced-motion, including
 * carousel autoplay and Lenis itself.
 *
 * ROUTING
 * The view is derived from the URL rather than from component state alone,
 * because this is the main site: the dashboard's View buttons deep link to
 * /projects/:slug, /journal/:slug and /careers/:slug, and a pure state router
 * would give those links nowhere to land, break the back button, and leave
 * every page unshareable. One component still renders every view.
 *
 * DATA
 * Every record on the site comes from the API the dashboard writes to:
 *   projects  GET /api/projects, GET /api/projects/:slug
 *   journal   GET /api/blogs,    GET /api/blogs/:slug
 *   careers   GET /api/jobs,     GET /api/jobs/:slug
 *   enquiries POST /api/enquiries  (contact form and role applications)
 * Where the database is empty the page says so rather than inventing a record.
 * The one exception is a deploy with no API behind it at all (the frontend
 * alone on Vercel): lib/api.js then answers from lib/demo.js, sample content in
 * the same shape. Portfolio filters are derived from the disciplines actually
 * present in the data.
 *
 * PALETTE  luxury.cream ground, luxury.creamSoft alternate sections and card
 *          frames, luxury.velvet type and lines, luxury.travertine accents,
 *          luxury.linen borders. Secondary text is velvet at reduced opacity,
 *          never a gray.
 * SHAPE    Radius 0 everywhere.
 * DEPTH    Borders, not shadows. The one shadow is the mobile menu panel,
 *          which really does sit above the page.
 * IMAGERY  An uploaded coverImage shows the photograph. Without one, a tonal
 *          plate in the palette stands in.
 * LAYERS   header 40, menu scrim and panel 50, lightbox 60.
 *
 * Zero em dashes and en dashes in visible copy.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, NavLink, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';

import { api } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';
import { CONTACT } from '../lib/contact.js';
import { prefersReducedMotion, scrollToTop, useScrollLock, useSmoothScroll } from '../lib/motion.js';

const STROKE = 1.5;

/* ------------------------------------------------------------------ styles */

/* The site's Tailwind vocabulary, named once so every view shares one type
   scale. Each value is a complete literal string, so Tailwind's scanner sees
   every class. */

// px-section is the 8vw token from tailwind.config.js, identical to px-[8vw].
// Vertical rhythm is 8vw too, with a 5rem floor: 8vw of a phone is barely 30px.
const GUTTER = 'px-section';
const SECTION = 'px-section py-[max(5rem,8vw)]';

// The fixed header is 69px tall: py-6 around a 20px row, plus its 1px border.
// Every view except the home hero starts below it.
const HEADER_OFFSET = 'pt-[69px]';

const T = {
  d1: 'font-serif font-light text-[clamp(2.6rem,6vw,5rem)] leading-[1.02] tracking-[-0.018em] text-balance',
  d2: 'font-serif font-light text-[clamp(2.1rem,4.4vw,3.6rem)] leading-[1.06] tracking-[-0.015em] text-balance',
  d3: 'font-serif font-light text-[clamp(1.5rem,2.6vw,2.2rem)] leading-[1.12] tracking-[-0.012em]',
  d4: 'font-serif font-light text-[clamp(1.2rem,1.9vw,1.5rem)] leading-[1.18]',
  num: 'font-serif font-light text-[clamp(3rem,7vw,5.5rem)] leading-[0.92] tracking-[-0.02em]',
  // Tracked-out sans for metadata and field labels. Never above a headline.
  meta: 'font-sans text-[10px] font-medium uppercase tracking-[0.3em]',
  nav: 'font-sans text-[11px] font-normal uppercase tracking-[0.16em]',
  body: 'text-[0.9375rem] leading-[1.8]',
  lede: 'text-[1.0625rem] leading-[1.9]',
};

// Ink. /65 keeps small text above 4.5:1 on both creams.
const INK = 'text-luxury-velvet';
const MID = 'text-luxury-velvet/80';
const SOFT = 'text-luxury-velvet/65';

// A hairline under the text that withdraws on hover. `box-decoration-clone`
// gives each wrapped line its own rule.
const TLINK =
  'bg-[linear-gradient(currentColor,currentColor)] bg-[length:100%_1px] bg-[position:0_100%] bg-no-repeat pb-0.5 box-decoration-clone transition-[background-size] duration-[520ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[length:0%_1px] group-hover:bg-[length:0%_1px]';

// Colour pairs are fixed here, so a hover can never paint ink on ink.
const BTN_OUTLINE =
  'inline-flex items-center gap-3 border border-luxury-velvet px-8 py-4 text-luxury-velvet transition-colors duration-[420ms] hover:bg-luxury-velvet hover:text-luxury-cream active:translate-y-px';
const BTN_SOLID =
  'flex w-full items-center justify-between gap-12 border border-luxury-velvet bg-luxury-velvet px-8 py-5 text-luxury-cream transition-colors duration-[420ms] hover:bg-luxury-velvet/85 active:translate-y-px disabled:opacity-55 sm:w-fit';

const FILTER = `${T.nav} border-b border-transparent pb-1 text-luxury-velvet/65 transition-colors duration-[380ms] hover:text-luxury-velvet aria-pressed:border-luxury-velvet aria-pressed:text-luxury-velvet`;

const BACK_LINK = `${T.nav} ${TLINK} ${MID} inline-flex items-center gap-2`;

const PROSE_P = `mb-6 last:mb-0 ${MID} ${T.lede}`;

const LB_CTL =
  'border border-luxury-cream/35 text-luxury-cream transition-colors duration-300 hover:border-luxury-cream hover:bg-luxury-cream/10 focus-visible:outline-luxury-cream';

/* ----------------------------------------------------------------- helpers */

/** House style permits only the plain hyphen. Records are normalised on the
 *  way to the page; the stored value is never modified. */
const tx = (v) => String(v ?? '').replace(/[–—]/g, '-');

/* Plate fields, all in the palette. The hairlines take the ink colour through
   `bg-current`, so each field carries its own contrast. */
const TONES = [
  { field: 'bg-luxury-creamSoft', band: 'bg-luxury-travertine', ink: 'text-luxury-velvet' },
  { field: 'bg-luxury-velvet', band: 'bg-luxury-cream/5', ink: 'text-luxury-cream' },
  { field: 'bg-luxury-travertine', band: 'bg-luxury-linen', ink: 'text-luxury-velvet' },
  { field: 'bg-luxury-linen', band: 'bg-luxury-travertine', ink: 'text-luxury-velvet' },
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

/* DEMO PHOTOGRAPHY. Stock stand-ins for the sections that hold no database
   records, so the client demo is not a page of empty plates. Delete this block
   and the `src={STOCK...}` props that read it once real photography exists;
   every plate is designed to fall back to its tonal field. See lib/demo.js. */
const STOCK = {
  bays: {
    '01': 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=2000&q=80',
    '02': 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=2000&q=80',
    '03': 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=2000&q=80',
  },
  careers: 'https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=2000&q=80',
};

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
  return <span className={`${T.meta} ${className}`}>{children}</span>;
}
function Rule({ className = '' }) {
  return <span className={`block h-px w-full bg-luxury-linen ${className}`} />;
}
function Loading({ label }) {
  return <p className={`${SOFT} text-[0.9375rem]`} role="status">{label}</p>;
}
function Empty({ children }) {
  return <p className={`${SOFT} text-[0.9375rem]`}>{children}</p>;
}
function Failed({ error, onRetry }) {
  return (
    <div role="alert">
      <p className="text-[0.9375rem] text-danger">{error?.message ?? 'Something went wrong.'}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className={`${T.nav} ${TLINK} ${INK} mt-4`}>Try again</button>
      )}
    </div>
  );
}

/**
 * A plate. When the record carries an uploaded coverImage the photograph is
 * shown; otherwise it is a flat tonal field with two fields meeting at a
 * hairline and one vertical division, which reads as spatial structure rather
 * than decoration. `ratio` is a Tailwind aspect class.
 */
function Plate({ src, label, sublabel, toneKey = '', tone, ratio = '', className = '', large = false, onFail }) {
  const [failed, setFailed] = useState(false);
  // `tone` pins a plate to a chosen field; `toneKey` hashes a record to a
  // stable one. Fixed sets pin, records hash.
  const t = typeof tone === 'number' ? TONES[tone % TONES.length] : toneFor(toneKey || label || '');
  const showImage = Boolean(src) && !failed;

  return (
    <div
      className={`relative overflow-hidden ${ratio} ${t.field} ${showImage ? 'text-luxury-cream' : t.ink} ${className}`}
      role="img"
      aria-label={sublabel ? `${label}. ${sublabel}` : label}
    >
      {!showImage && (
        <>
          <span aria-hidden="true" className={`absolute inset-x-0 bottom-0 h-[38%] ${t.band}`} />
          <span aria-hidden="true" className="absolute inset-x-0 bottom-[38%] h-px bg-current opacity-15" />
          <span aria-hidden="true" className="absolute inset-y-0 left-[26%] w-px bg-current opacity-10" />
        </>
      )}
      {showImage && (
        <img
          src={src}
          alt=""
          onError={() => { setFailed(true); onFail?.(src); }}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 block h-full w-full object-cover object-center"
        />
      )}

      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-3.5 border border-current opacity-20 transition-[inset,opacity] duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:inset-[7px] group-hover:opacity-40"
      />

      <div
        className={`absolute inset-0 flex flex-col justify-end ${large ? 'p-10 md:p-16' : 'p-7 md:p-9'} ${
          showImage ? 'bg-linear-to-t from-luxury-velvet/55 to-transparent to-46%' : ''
        }`}
      >
        <span className={large ? T.d2 : T.d4}>{label}</span>
        {sublabel && <span className={`${T.meta} mt-4 block opacity-65`}>{sublabel}</span>}
      </div>
    </div>
  );
}

/** Turns a Text column into paragraphs without trusting it as HTML. */
function Prose({ text, className = '' }) {
  const paras = tx(text).split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  if (!paras.length) return null;
  return <div className={`max-w-[66ch] ${className}`}>{paras.map((p, i) => <p key={i} className={PROSE_P}>{p}</p>)}</div>;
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
    // velvet/50 keeps the underline at 3:1 against the cream, the minimum for
    // a field's visible boundary.
    className: `w-full border-0 border-b bg-transparent pb-3 pt-1 text-[1rem] font-light ${INK} outline-none transition-colors duration-500 focus:border-luxury-velvet ${
      error ? 'border-danger' : 'border-luxury-velvet/50'
    }`,
  };
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className={`${T.meta} ${SOFT}`}>{label}</label>
      {textarea ? <textarea rows={rows} {...shared} /> : <input type={type} {...shared} />}
      {hint && !error && <p id={hintId} className={`${SOFT} text-[0.8125rem]`}>{hint}</p>}
      {error && <p id={errId} className="text-[0.8125rem] text-danger">{error}</p>}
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
      // With no API behind the site (a frontend-only deploy) nothing can be
      // sent, and a raw status code would read as a bug. Point to the inbox.
      setServerError(err.offline
        ? `This form cannot reach the studio right now. Email ${CONTACT.email} and we will reply directly.`
        : (err.message ?? 'That did not send. Please try again.'));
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
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label htmlFor={id}>Website</label>
      <input id={id} type="text" name="website" tabIndex={-1} autoComplete="off" />
    </div>
  );
}

/* ------------------------------------------------------------------- home */

/**
 * The hero. Edge to edge and the full height of the viewport: `h-screen`
 * (100vh), refined to `h-svh` where supported, so on a phone the slide fits
 * above the browser's toolbar instead of running under it. The width is
 * `w-full` rather than `w-screen`: 100vw counts the vertical scrollbar on
 * Windows and would push the page sideways by its width.
 *
 * Autoplay is driven by the progress hairline's own CSS animation: when it
 * ends, the next slide comes up. Pausing is `animation-play-state`, so the line
 * and the timer can never disagree, and under reduced motion there is no
 * animation and so no autoplay. The hold time is `animation.progress` in
 * tailwind.config.js.
 */
function Carousel({ projects, loading, onOpen, onNavigate }) {
  const slides = projects.slice(0, 5);
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  // Read on the first render, not in an effect, so a reduced-motion reader
  // never gets one frame of a running slide timer.
  const [reduced, setReduced] = useState(prefersReducedMotion);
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

  const autoplay = count > 1 && !reduced;
  const running = autoplay && !held && !tabHidden;

  const go = useCallback((n) => setIndex(((n % count) + count) % count), [count]);
  const onKeyDown = (e) => {
    if (count < 2) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
  };
  const onTimerEnd = (e) => {
    if (e.animationName !== 'progress' || !running) return;
    setIndex((i) => (i + 1) % count);
  };

  if (!count) {
    // Loading holds the hero's full height, so nothing jumps when the slides
    // arrive. An empty table gets a short, plain notice instead.
    return (
      <section
        className={`flex w-full items-end bg-luxury-creamSoft px-section pb-[max(4rem,6vw)] ${
          loading ? 'h-screen min-h-[34rem] supports-[height:100svh]:h-svh' : 'min-h-[60vh] pt-40'
        }`}
      >
        {loading
          ? <Loading label="Loading the featured work" />
          : <Empty>No projects are published yet. Publish one in the dashboard and it appears here.</Empty>}
      </section>
    );
  }

  const current = slides[Math.min(index, count - 1)];
  const pad = (n) => String(n).padStart(2, '0');

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Selected work"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocusCapture={() => setHeld(true)}
      onBlurCapture={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHeld(false); }}
      onKeyDown={onKeyDown}
      className="relative h-screen min-h-[34rem] w-full overflow-hidden bg-luxury-creamSoft supports-[height:100svh]:h-svh"
    >
      {slides.map((p, i) => {
        const active = i === index;
        const tone = toneFor(p.slug ?? p.title);
        const photo = Boolean(p.coverImage) && !brokenCovers.has(p.id);
        return (
          <div
            key={p.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}: ${tx(p.title)}${p.location ? `, ${tx(p.location)}` : ''}`}
            aria-hidden={!active}
            className={`absolute inset-0 transition-[opacity,visibility] duration-[1400ms] ease-[cubic-bezier(0.4,0,0.2,1)] ${tone.field} ${tone.ink} ${
              active ? 'visible opacity-100' : 'invisible opacity-0'
            }`}
          >
            {photo ? (
              // The active photograph settles from a slight enlargement over
              // the length of its hold, which marks it as the live slide.
              <img
                src={p.coverImage}
                alt=""
                decoding="async"
                fetchPriority={i === 0 ? 'high' : undefined}
                onError={() => markBroken(p.id)}
                className={`absolute inset-0 h-full w-full object-cover object-center transition-transform duration-[7000ms] ease-out ${
                  active ? 'scale-100' : 'scale-[1.06]'
                }`}
              />
            ) : (
              <>
                <span aria-hidden="true" className={`absolute inset-x-0 bottom-0 h-[34%] ${tone.band}`} />
                <span aria-hidden="true" className="absolute inset-x-0 bottom-[34%] h-px bg-current opacity-15" />
                <span aria-hidden="true" className="absolute inset-y-0 left-[22%] w-px bg-current opacity-10" />
              </>
            )}
          </div>
        );
      })}

      {/* The lower frame dissolves into the page's own cream, so velvet type
          reads over any photograph and the hero runs straight into the
          section below without a seam. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[70%] bg-linear-to-t from-luxury-cream via-luxury-cream/70 to-transparent"
      />

      <div className="absolute inset-x-0 bottom-0 grid gap-10 px-section pb-[max(3rem,5vw)] md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:gap-16">
        {/* Lower left: two groups set off-axis. The title sits on the gutter;
            the supporting line steps in beneath it behind a short rule. */}
        <div key={current.id} className="min-w-0 animate-rise" aria-live={running ? 'off' : 'polite'}>
          <h2 className={`max-w-[16ch] font-serif text-[clamp(2.75rem,6.4vw,6rem)] font-light leading-[0.98] tracking-[-0.02em] text-balance ${INK}`}>
            {current.slug ? (
              <button type="button" onClick={() => onOpen(current.slug)} className="text-left">
                <span className={TLINK}>{tx(current.title)}</span>
              </button>
            ) : tx(current.title)}
          </h2>

          <div className="mt-8 flex items-start gap-6 md:ml-[12%]">
            <span aria-hidden="true" className="mt-[0.8em] h-px w-12 shrink-0 bg-luxury-velvet/40" />
            <div className="min-w-0">
              {current.kind === 'slide' ? (
                <>
                  {/* A slide caption is a sentence, not a metadata label, so it
                      is set as body copy. */}
                  {current.caption && <p className={`max-w-[46ch] ${T.lede} ${MID}`}>{tx(current.caption)}</p>}
                  {current.ctaHref && (
                    <button
                      type="button"
                      onClick={() => (current.ctaHref.startsWith('/') ? onNavigate(current.ctaHref) : window.open(current.ctaHref, '_blank', 'noopener'))}
                      className={`${T.nav} ${INK} mt-6 inline-flex items-center gap-2`}
                    >
                      <span className={TLINK}>{tx(current.ctaLabel)}</span>
                      <ArrowUpRight size={13} strokeWidth={STROKE} aria-hidden="true" />
                    </button>
                  )}
                </>
              ) : (
                <p className={`font-serif text-[clamp(1.1rem,1.6vw,1.4rem)] font-light italic leading-[1.4] ${MID}`}>
                  {projectMeta(current)}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Lower right: text controls and a single-pixel slide timer. */}
        {count > 1 && (
          <div className={`flex items-center gap-5 font-sans text-[11px] font-normal uppercase tracking-[0.25em] ${INK} md:justify-self-end`}>
            <button
              type="button"
              onClick={() => go(index - 1)}
              aria-label="Previous slide"
              className="py-3 text-luxury-velvet/65 transition-colors duration-500 hover:text-luxury-velvet"
            >
              Prev
            </button>
            <span aria-hidden="true" className="h-4 w-px bg-luxury-velvet/25" />

            <span className="sr-only" aria-live="polite">Slide {index + 1} of {count}</span>
            <div className="flex items-center gap-4" aria-hidden="true">
              <span className="tabular-nums">{pad(index + 1)}</span>
              <span className="relative block h-px w-16 overflow-hidden bg-luxury-velvet/15 md:w-24">
                <span
                  key={index}
                  onAnimationEnd={onTimerEnd}
                  style={autoplay ? undefined : { transform: `scaleX(${(index + 1) / count})` }}
                  className={`absolute inset-0 block origin-left bg-luxury-velvet ${
                    autoplay ? 'animate-progress motion-reduce:animate-none' : ''
                  } ${running ? '' : '[animation-play-state:paused]'}`}
                />
              </span>
              <span className="tabular-nums text-luxury-velvet/65">{pad(count)}</span>
            </div>

            <span aria-hidden="true" className="h-4 w-px bg-luxury-velvet/25" />
            <button
              type="button"
              onClick={() => go(index + 1)}
              aria-label="Next slide"
              className="py-3 text-luxury-velvet/65 transition-colors duration-500 hover:text-luxury-velvet"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * One project in the showcase gallery. The frame (linen hairline, creamSoft
 * mat, 8px of it) isolates each photograph like a hung print.
 */
function ShowcaseCard({ project: p }) {
  const [failed, setFailed] = useState(false);
  const photo = Boolean(p.coverImage) && !failed;
  const tone = toneFor(p.slug ?? p.title);
  const category = tx(p.discipline || p.location);
  // A plate with no photograph has nothing to look at until the shutter
  // opens, so for those it stays open.
  const shutterIdle = photo ? 'translate-y-4 opacity-0' : 'translate-y-0 opacity-100';

  return (
    <article>
      <Link
        to={`/projects/${p.slug}`}
        className="group block border border-luxury-linen/60 bg-luxury-creamSoft p-2"
      >
        <div className={`relative aspect-[4/5] w-full overflow-hidden ${tone.field} ${tone.ink}`}>
          {photo ? (
            // The floating lens. Keyed to the card (group-hover) rather than to
            // the image alone: the shutter covers the image's lower edge, and a
            // plain hover:scale-105 would drop the zoom as the pointer crossed
            // onto it.
            <img
              src={p.coverImage}
              alt=""
              loading="lazy"
              decoding="async"
              onError={() => setFailed(true)}
              className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-[1200ms] ease-[cubic-bezier(0.25,1,0.5,1)] group-hover:scale-105 group-focus-visible:scale-105"
            />
          ) : (
            <span
              aria-hidden="true"
              className="absolute inset-0 transition-transform duration-[1200ms] ease-[cubic-bezier(0.25,1,0.5,1)] group-hover:scale-105"
            >
              <span className={`absolute inset-x-0 bottom-0 h-[38%] ${tone.band}`} />
              <span className="absolute inset-x-0 bottom-[38%] h-px bg-current opacity-15" />
              <span className="absolute inset-y-0 left-[26%] w-px bg-current opacity-10" />
            </span>
          )}

          {/* The velvet shutter. Rises on hover and on keyboard focus; on touch
              screens, which cannot hover, it simply stays open. */}
          <div
            className={`absolute bottom-0 left-0 w-full bg-luxury-velvet/90 p-6 transition-all duration-500 ease-out group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100 ${shutterIdle}`}
          >
            <h3 className="font-serif text-[clamp(1.35rem,2vw,1.75rem)] font-light leading-[1.15] text-luxury-cream">
              {tx(p.title)}
            </h3>
            {category && (
              <p className="mt-2 font-sans text-[10px] font-medium uppercase tracking-[0.3em] text-luxury-cream/70">
                {category}
              </p>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}

/* Selected work, directly beneath the hero. A symmetric two-column gallery in
   one 4:5 frame, so the grid reads as a hang of equal prints rather than a
   feed. Shown in pairs, so a row is never left half empty. */
function ShowcaseSection({ projects, loading, error }) {
  const n = projects.length;
  const shown = projects.slice(0, n >= 2 ? Math.min(4, n - (n % 2)) : n);

  return (
    <section className={`${SECTION} bg-luxury-cream`}>
      <h2 className={`${T.d1} max-w-[20ch]`}>Rooms drawn elsewhere, built here.</h2>

      <div className="mt-16 lg:mt-20">
        {loading && <Loading label="Loading the work" />}
        {error && <Failed error={error} />}
        {!loading && !error && shown.length === 0 && (
          <Empty>Nothing is published yet. Add a project in the dashboard and it appears here.</Empty>
        )}

        {shown.length > 0 && (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-2">
            {shown.map((p) => <ShowcaseCard key={p.id} project={p} />)}
          </div>
        )}
      </div>

      {projects.length > 0 && (
        <Link to="/projects" className={`${T.nav} ${BTN_OUTLINE} mt-16`}>
          See all work
          <ArrowUpRight size={13} strokeWidth={STROKE} aria-hidden="true" />
        </Link>
      )}
    </section>
  );
}

/* Services. A 1 + 2 bento rather than three identical columns: the lead
   service takes a wide landscape plate and the other two sit beneath it.
   Exactly three cells for three services. */
function ServicesSection() {
  const [lead, ...rest] = BAYS;
  return (
    <section className={`${SECTION} bg-luxury-creamSoft`}>
      <h2 className={`${T.d1} max-w-[16ch]`}>Our specialty is making utility feel premium.</h2>

      <div className="mt-16 grid gap-8 lg:mt-20 lg:grid-cols-2">
        <article className="lg:col-span-2">
          <Link to="/expertise" className="group block border border-luxury-linen bg-luxury-cream p-2">
            <Plate src={STOCK.bays[lead.index]} label={lead.title} sublabel={'Bay ' + lead.index} tone={0} ratio="aspect-[21/9]" />
            <div className="grid gap-4 px-4 pb-5 pt-6 md:grid-cols-2 md:gap-16 md:px-6">
              <h3 className={T.d3}><span className={TLINK}>{lead.title}</span></h3>
              <p className={`${SOFT} ${T.body} max-w-[52ch]`}>{lead.body}</p>
            </div>
          </Link>
        </article>

        {rest.map((bay, i) => (
          <article key={bay.index}>
            <Link to="/expertise" className="group block h-full border border-luxury-linen bg-luxury-cream p-2">
              <Plate src={STOCK.bays[bay.index]} label={bay.title} sublabel={'Bay ' + bay.index} tone={i === 0 ? 1 : 2} ratio="aspect-[4/3]" />
              <div className="px-4 pb-5 pt-6 md:px-6">
                <h3 className={`${T.d3} text-[clamp(1.3rem,2.2vw,1.8rem)]`}><span className={TLINK}>{bay.title}</span></h3>
                <p className={`${SOFT} ${T.body} mt-4 max-w-[46ch]`}>{bay.body}</p>
              </div>
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}

/* Skills. A split: the two figures carry the left column, the capability index
   the right. Neither cards nor full-width rows. */
function SkillsSection({ published }) {
  const years = new Date().getFullYear() - CONTACT.established;
  return (
    <section className={`${SECTION} bg-luxury-cream`}>
      <div className="grid gap-16 lg:grid-cols-[0.8fr_1.2fr] lg:gap-24">
        <div>
          <h2 className={`${T.d1} max-w-[12ch]`}>What we carry ourselves.</h2>
          <div className="mt-16 grid gap-12 sm:grid-cols-2 lg:grid-cols-1">
            <div>
              <span className={`${T.num} ${INK} block`}>{years}</span>
              <p className={`${SOFT} mt-4 max-w-[24ch] text-[0.9375rem] leading-[1.7]`}>
                Years continuously on site, since {CONTACT.established}.
              </p>
            </div>
            <div>
              <span className={`${T.num} ${INK} block`}>{published}</span>
              <p className={`${SOFT} mt-4 max-w-[24ch] text-[0.9375rem] leading-[1.7]`}>
                Projects published, every one managed in the studio dashboard.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:pt-4">
          <p className={`${MID} ${T.lede} max-w-[52ch]`}>
            Nothing on this list is subcontracted out and supervised from a distance. Our own people
            hold the trowel, the drawing and the programme.
          </p>
          <ul className="mt-14 grid gap-x-14 sm:grid-cols-2">
            {SKILLS.map((skill) => (
              <li key={skill} className={`${INK} border-b border-luxury-linen py-5 text-[0.9375rem]`}>
                {skill}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* Journal. Full-width text rows, so the journal reads as writing rather than
   as another card grid. */
function BlogsSection() {
  const { data, error, loading, reload } = useApi('/blogs?limit=3');
  const items = data?.items ?? [];

  return (
    <section className={`${SECTION} bg-luxury-creamSoft`}>
      <h2 className={`${T.d1} max-w-[20ch]`}>Notes from the site.</h2>

      <div className="mt-16 lg:mt-20">
        {loading && <Loading label="Loading the journal" />}
        {error && <Failed error={error} onRetry={reload} />}
        {!loading && !error && items.length === 0 && (
          <Empty>Nothing published yet. New entries appear here as they are written.</Empty>
        )}

        {items.length > 0 && (
          <div className="border-t border-luxury-linen">
            {items.map((post) => (
              <Link
                key={post.id}
                to={`/journal/${post.slug}`}
                className="group grid w-full gap-4 border-b border-luxury-linen py-10 text-left lg:grid-cols-[0.9fr_1.4fr_auto] lg:items-baseline lg:gap-16"
              >
                <h3 className={T.d3}><span className={TLINK}>{tx(post.title)}</span></h3>
                <p className={`${SOFT} ${T.body} max-w-[56ch]`}>{tx(post.excerpt)}</p>
                <span className={`${SOFT} text-[0.8125rem] lg:text-right`}>
                  {[tx(post.kind), post.publishedAt ? formatDate(post.publishedAt) : null].filter(Boolean).join('. ')}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {items.length > 0 && (
        <Link to="/journal" className={`${T.nav} ${BTN_OUTLINE} mt-16`}>
          Read the journal
          <ArrowUpRight size={13} strokeWidth={STROKE} aria-hidden="true" />
        </Link>
      )}
    </section>
  );
}

/* Beneath the hero, sections alternate cream and creamSoft, starting with the
   cream the hero dissolves into: work, services, skills, journal, contact. */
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
    <div className="animate-rise">
      <Carousel projects={hero} loading={loading} onOpen={(slug) => go('/projects/' + slug)} onNavigate={go} />
      <ShowcaseSection projects={featured} loading={loading} error={error} />
      <ServicesSection />
      <SkillsSection published={published} />
      <BlogsSection />
      <section className={`${SECTION} bg-luxury-cream`}>
        <ContactBlock heading="Bring us in at the drawing." id="contact" />
      </section>
    </div>
  );
}

/* -------------------------------------------------------------- portfolio */

function PortfolioView() {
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

  const ratios = ['aspect-[4/5]', 'aspect-[4/3]', 'aspect-[3/4]'];

  return (
    <div className={`animate-rise ${GUTTER} pt-28 lg:pt-36`}>
      <h1 className={`${T.d1} max-w-[18ch]`}>Built work, plate by plate.</h1>

      {categories.length > 1 && (
        <div className="mt-16 flex flex-wrap items-center gap-x-10 gap-y-4 border-b border-luxury-linen pb-6">
          {categories.map((c) => (
            <button key={c} type="button" onClick={() => setFilter(c)} aria-pressed={filter === c} className={FILTER}>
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
              <article key={p.id} className={`${i % 3 === 1 ? 'lg:mt-20' : ''} ${i % 3 === 2 ? 'lg:mt-8' : ''}`}>
                <Link to={`/projects/${p.slug}`} className="group block">
                  <div className="border border-luxury-linen bg-luxury-creamSoft p-2">
                    <div className="relative overflow-hidden">
                      <Plate
                        src={p.coverImage}
                        label={tx(p.title)}
                        sublabel={tx(p.location)}
                        toneKey={p.slug}
                        ratio={ratios[i % ratios.length]}
                      />
                      {/* Metadata panel: hover and focus reveal it, touch shows it always. */}
                      <div className="absolute inset-x-0 bottom-0 translate-y-[101%] bg-luxury-cream px-6 py-6 transition-transform duration-[760ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0 group-focus-visible:translate-y-0 [@media(hover:none)]:translate-y-0">
                        <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
                          {[
                            ['Discipline', p.discipline],
                            ['Location', p.location],
                            ['Year', p.year],
                            ['Client', p.client],
                          ].filter(([, v]) => v).map(([k, v]) => (
                            <div key={k}>
                              <dt className={`${T.meta} ${SOFT}`}>{k}</dt>
                              <dd className={`${INK} mt-1.5 text-[0.875rem]`}>{tx(v)}</dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                    </div>
                  </div>
                  <div className="mt-5 px-1">
                    <h2 className={T.d4}><span className={TLINK}>{tx(p.title)}</span></h2>
                    {p.summary && <p className={`${SOFT} mt-3 max-w-[42ch] text-[0.875rem] leading-[1.75]`}>{tx(p.summary)}</p>}
                  </div>
                </Link>
              </article>
            ))}
          </div>
        )}

        {!loading && projects.length > 0 && shown.length === 0 && (
          <Empty>No work published under that category yet.</Empty>
        )}
      </div>

      <p className={`${SOFT} mt-20 max-w-[62ch] text-[0.8125rem] leading-[1.8]`}>
        Records without an uploaded image show a tonal plate. Upload one in the dashboard to replace it.
      </p>
    </div>
  );
}

/**
 * Renders into the site root rather than in place. The view wrapper animates
 * on mount, which gives it its own stacking context, and an overlay inside it
 * cannot rise above the fixed header no matter what z-index it carries.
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

  useScrollLock(true);

  // Focus the close button on open, and put focus back where it came from.
  useEffect(() => {
    const opener = document.activeElement;
    closeRef.current?.focus();
    return () => { if (opener instanceof HTMLElement) opener.focus(); };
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
      className="fixed inset-0 z-60 grid animate-fade grid-rows-[auto_1fr_auto] bg-luxury-velvet/95 text-luxury-cream"
      role="dialog"
      aria-modal="true"
      aria-label={`${title}, photograph ${index + 1} of ${count}`}
      onKeyDown={onKeyDown}
    >
      <div className="flex items-center justify-between gap-6 px-6 py-5 md:px-10">
        <span className={`${T.meta} text-luxury-cream/70`}>
          {count > 1 ? `${title}. ${index + 1} of ${count}` : title}
        </span>
        <button ref={closeRef} type="button" onClick={onClose} className={`${T.nav} ${LB_CTL} px-5 py-2.5`} aria-label="Close the photograph">
          Close
        </button>
      </div>

      {/* The backdrop closes; a click on the photograph itself does not. */}
      <div className="flex min-h-0 items-center justify-center overflow-hidden px-6 md:px-10" onClick={onClose} role="presentation">
        <img
          key={photo}
          src={photo}
          alt={`${title}, photograph ${index + 1} of ${count}`}
          className="max-h-full max-w-full animate-zoom object-contain"
          onClick={(e) => e.stopPropagation()}
        />
      </div>

      <div className="flex items-center justify-center gap-3 px-6 py-6 md:px-10">
        {count > 1 && (
          <>
            <button type="button" onClick={() => onIndex((index - 1 + count) % count)} className={`${LB_CTL} grid h-11 w-11 place-items-center`} aria-label="Previous photograph">
              <ArrowLeft size={16} strokeWidth={STROKE} />
            </button>
            <button type="button" onClick={() => onIndex((index + 1) % count)} className={`${LB_CTL} grid h-11 w-11 place-items-center`} aria-label="Next photograph">
              <ArrowRight size={16} strokeWidth={STROKE} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function ProjectDetailView({ slug }) {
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
    <div className={`animate-rise ${GUTTER} pt-28 lg:pt-36`}>
      <Link to="/projects" className={BACK_LINK}>
        <ArrowLeft size={13} strokeWidth={STROKE} aria-hidden="true" />
        All work
      </Link>

      {loading && <div className="mt-16"><Loading label="Loading the project" /></div>}
      {error && <div className="mt-16"><Failed error={error} onRetry={reload} /></div>}

      {project && (
        <>
          <header className="mt-14 max-w-[24ch]">
            <h1 className={T.d1}>{tx(project.title)}</h1>
            <p className={`${SOFT} mt-8 text-[0.9375rem]`}>{projectMeta(project)}</p>
          </header>

          {project.summary && (
            <p className={`${MID} ${T.lede} mt-12 max-w-[58ch]`}>{tx(project.summary)}</p>
          )}

          <div className="mt-16 lg:mt-20">
            {canOpen(project.coverImage) ? (
              <button type="button" className="block w-full cursor-zoom-in text-left" onClick={() => openAt(project.coverImage)} aria-label={`Enlarge the cover photograph of ${tx(project.title)}`}>
                <Plate src={project.coverImage} onFail={markBroken} label={tx(project.title)} sublabel={tx(project.location)} toneKey={project.slug} ratio="aspect-[16/9]" large />
              </button>
            ) : (
              <Plate src={project.coverImage} onFail={markBroken} label={tx(project.title)} sublabel={tx(project.location)} toneKey={project.slug} ratio="aspect-[16/9]" large />
            )}
          </div>

          {project.description && <div className="mt-20"><Prose text={project.description} /></div>}

          {gallery.length > 0 && (
            <section className="mt-24 lg:mt-32" aria-label="Project gallery">
              <Rule />
              <Meta className={`${SOFT} mt-10 block`}>Gallery</Meta>
              <div className="mt-10 grid gap-10 sm:grid-cols-2">
                {gallery.map((src, i) => {
                  const plate = (
                    <Plate src={src} onFail={markBroken} label={`${tx(project.title)}`} sublabel={`View ${i + 1}`} toneKey={`${project.slug}-${i}`} ratio="aspect-[4/3]" />
                  );
                  return canOpen(src) ? (
                    <button
                      key={`${src}-${i}`}
                      type="button"
                      className="block w-full cursor-zoom-in text-left"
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
          <h1 className={`${T.d2} max-w-[20ch]`}>That project is not published.</h1>
          <Link to="/projects" className={`${T.nav} ${TLINK} ${INK} mt-10 inline-block`}>Back to the work</Link>
        </div>
      )}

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
    <div className="animate-rise pt-28 lg:pt-36">
      <div className={GUTTER}>
        <h1 className={`${T.d1} max-w-[20ch]`}>Three bays of capability.</h1>
        <p className={`${SOFT} ${T.lede} mt-14 max-w-[56ch]`}>
          Read this the way you would read a catalog. Each bay is a body of work we carry ourselves,
          with our own supervisors on the floor.
        </p>
      </div>

      <div className="mt-20 lg:mt-28">
        {BAYS.map((bay, i) => (
          <section key={bay.index} className={`${SECTION} ${i % 2 === 0 ? 'bg-luxury-creamSoft' : 'bg-luxury-cream'}`}>
            <div className={`grid gap-12 lg:gap-20 ${i % 2 === 1 ? 'lg:grid-cols-[0.85fr_1.15fr]' : 'lg:grid-cols-[1.15fr_0.85fr]'}`}>
              <div className={i % 2 === 1 ? 'lg:order-2' : ''}>
                <div className="flex items-baseline gap-6">
                  <span className={`${T.d3} ${SOFT}`}>{bay.index}</span>
                  <h2 className={T.d2}>{bay.title}</h2>
                </div>
                <p className={`${MID} ${T.lede} mt-12 max-w-[54ch]`}>{bay.body}</p>
                <ul className="mt-12 grid gap-x-10 gap-y-3 sm:grid-cols-2">
                  {bay.lines.map((line) => (
                    <li key={line} className={`${SOFT} border-b border-luxury-linen pb-3 text-[0.9375rem]`}>{line}</li>
                  ))}
                </ul>
                <p className={`${MID} mt-10 max-w-[48ch] font-serif text-[1.25rem] font-light italic leading-[1.5]`}>{bay.material}</p>
              </div>
              <div className={i % 2 === 1 ? 'lg:order-1' : ''}>
                <div className="border border-luxury-linen bg-luxury-cream p-2">
                  <Plate src={STOCK.bays[bay.index]} label={bay.title} sublabel={`Bay ${bay.index}`} tone={i} ratio="aspect-[4/3]" />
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
    <div className={`animate-rise ${GUTTER} pt-28 lg:pt-36`}>
      <h1 className={`${T.d1} max-w-[20ch]`}>The hands that build what the mind draws.</h1>

      <div className="mt-20 grid gap-16 lg:mt-24 lg:grid-cols-[1.1fr_0.9fr] lg:gap-24">
        <div className="max-w-[66ch]">
          <p className={PROSE_P}>
            An architect resolves a room on paper. Somebody has to hold that resolution while the
            building argues with it. That is the work we do. We take the drawing set, survey what is
            really there, and carry the design through demolition, structure, services and finish
            without letting it drift.
          </p>
          <p className={PROSE_P}>
            Most of what decides a room is settled before anything is visible. Whether a slab was cut
            cleanly. Whether the fall of a bathroom floor was set before tiling. Whether the
            waterproofing was applied as a system rather than a coat. We treat that half of the job as
            the half that matters, because it is the half that cannot be revisited.
          </p>
          <p className={PROSE_P}>
            On site we run our own supervisors, so accountability never fragments across vendors.
            Trades are sequenced to the week and set out from a single datum. That is why shadow gaps
            stay parallel and stone courses land where the elevation said they would.
          </p>
          <p className={PROSE_P}>
            Wood, stone and metal are handled to the tolerance the drawing implies, not the tolerance
            the site would settle for. Veneers sequenced from one log. Stone selected slab by slab and
            honed in place. Metal fabricated to fit the opening it was drawn for.
          </p>
        </div>

        <aside>
          <div className="border border-luxury-linen bg-luxury-creamSoft p-2">
            <Plate label="Anil Chitroda" sublabel="Founder" toneKey="founder" ratio="aspect-[4/5]" />
          </div>
          <div className="mt-8 border-t border-luxury-linen pt-8">
            <p className={`${MID} text-[1rem] leading-[1.85]`}>
              Bhanu Enterprise has been on site since {CONTACT.established}, working alongside the
              practices whose names sit on the drawings. The founder still walks the floor.
            </p>
            <dl className="mt-10 grid gap-6">
              <div>
                <dt className={`${T.meta} ${SOFT}`}>Founded</dt>
                <dd className={`${T.d4} mt-2`}>{CONTACT.established}</dd>
              </div>
              <div>
                <dt className={`${T.meta} ${SOFT}`}>Practice</dt>
                <dd className={`${T.d4} mt-2`}>Structural execution and contracting</dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- journal */

function JournalView() {
  const { data, error, loading, reload } = useApi('/blogs?limit=40');
  const items = data?.items ?? [];

  return (
    <div className={`animate-rise ${GUTTER} pt-28 lg:pt-36`}>
      <h1 className={`${T.d1} max-w-[20ch]`}>Notes from the site.</h1>
      <p className={`${SOFT} ${T.lede} mt-14 max-w-[54ch]`}>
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
              <article key={post.id} className={i % 3 === 1 ? 'lg:mt-16' : ''}>
                <Link to={`/journal/${post.slug}`} className="group block">
                  <div className="border border-luxury-linen bg-luxury-creamSoft p-2">
                    <Plate
                      src={post.coverImage}
                      label={tx(post.kind)}
                      toneKey={post.slug}
                      ratio={i % 3 === 1 ? 'aspect-[4/3]' : 'aspect-[4/5]'}
                    />
                  </div>
                  <div className="mt-5 px-1">
                    <h2 className={T.d4}><span className={TLINK}>{tx(post.title)}</span></h2>
                    {post.excerpt && <p className={`${SOFT} mt-3 max-w-[42ch] text-[0.875rem] leading-[1.75]`}>{tx(post.excerpt)}</p>}
                    <p className={`${SOFT} mt-4 text-[0.8125rem]`}>
                      {[tx(post.author), post.publishedAt ? formatDate(post.publishedAt) : null].filter(Boolean).join('. ')}
                    </p>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function JournalPostView({ slug }) {
  const { data, error, loading, reload } = useApi(`/blogs/${slug}`);
  const post = data?.item ?? null;
  const tags = Array.isArray(post?.tags) ? post.tags.filter(Boolean) : [];

  return (
    <div className={`animate-rise ${GUTTER} pt-28 lg:pt-36`}>
      <Link to="/journal" className={BACK_LINK}>
        <ArrowLeft size={13} strokeWidth={STROKE} aria-hidden="true" />
        All entries
      </Link>

      {loading && <div className="mt-16"><Loading label="Loading the entry" /></div>}
      {error && <div className="mt-16"><Failed error={error} onRetry={reload} /></div>}

      {post && (
        <>
          <header className="mt-14 max-w-[28ch]">
            <h1 className={T.d1}>{tx(post.title)}</h1>
            <p className={`${SOFT} mt-8 text-[0.9375rem]`}>
              {[tx(post.kind), tx(post.author), post.publishedAt ? formatDate(post.publishedAt) : null].filter(Boolean).join('. ')}
            </p>
          </header>

          <div className="mt-16">
            <Plate src={post.coverImage} label={tx(post.kind)} toneKey={post.slug} ratio="aspect-[16/9]" large />
          </div>

          {post.excerpt && <p className={`${MID} mt-16 max-w-[58ch] text-[1.125rem] leading-[1.85]`}>{tx(post.excerpt)}</p>}
          {post.content && <div className="mt-12"><Prose text={post.content} /></div>}

          {tags.length > 0 && (
            <div className="mt-20 flex flex-wrap gap-x-8 gap-y-3 border-t border-luxury-linen pt-8">
              {tags.map((tag) => <Meta key={tag} className={SOFT}>{tx(tag)}</Meta>)}
            </div>
          )}
        </>
      )}

      {!loading && !error && !post && (
        <div className="mt-16">
          <h1 className={`${T.d2} max-w-[20ch]`}>That entry is not published.</h1>
          <Link to="/journal" className={`${T.nav} ${TLINK} ${INK} mt-10 inline-block`}>Back to the journal</Link>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- careers */

function CareersView() {
  const { data, error, loading, reload } = useApi('/jobs?limit=60');
  const roles = data?.items ?? [];

  return (
    <div className={`animate-rise ${GUTTER} pt-28 lg:pt-36`}>
      <h1 className={`${T.d1} max-w-[20ch]`}>There is room for a few more.</h1>
      <p className={`${SOFT} ${T.lede} mt-14 max-w-[54ch]`}>
        We hire people who want to be on site, who read a drawing properly, and who care about the
        half of the work nobody photographs.
      </p>

      <div className="mt-16 border border-luxury-linen bg-luxury-creamSoft p-2">
        <Plate src={STOCK.careers} label="Bhanu Enterprise" sublabel="On site" toneKey="careers" ratio="aspect-[21/9]" />
      </div>

      <div className="mt-20">
        {loading && <Loading label="Loading open roles" />}
        {error && <Failed error={error} onRetry={reload} />}
        {!loading && !error && roles.length === 0 && (
          <Empty>No roles are open at the moment. Write to us anyway if you think you belong here.</Empty>
        )}

        {roles.length > 0 && (
          <div className="border-t border-luxury-linen">
            {roles.map((job) => (
              <Link
                key={job.id}
                to={`/careers/${job.slug}`}
                className="group grid w-full gap-3 border-b border-luxury-linen py-8 text-left sm:grid-cols-[1.2fr_1fr_auto] sm:items-baseline sm:gap-10"
              >
                <h2 className={T.d3}><span className={TLINK}>{tx(job.title)}</span></h2>
                <p className={`${SOFT} text-[0.9375rem]`}>
                  {[job.department, job.location, tx(job.experience)].filter(Boolean).join('. ')}
                </p>
                <span className={`${T.nav} ${MID} inline-flex items-center gap-2`}>
                  {job.openings > 1 ? `${job.openings} openings` : 'Read the role'}
                  <ArrowUpRight size={13} strokeWidth={STROKE} aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        )}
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
        <p className={T.d3}>Thank you. We have your application and will be in touch.</p>
        <button type="button" onClick={reset} className={`${T.nav} ${TLINK} ${INK} mt-8`}>Send another</button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="relative grid gap-8">
      <Field label="Name" name="name" required error={errors.name} autoComplete="name" />
      <Field label="Email" name="email" type="email" required error={errors.email} autoComplete="email" />
      <Field label="Phone" name="phone" type="tel" autoComplete="tel" />
      <Field label="Where you have worked" name="message" textarea rows={4} required error={errors.message} />
      <Honeypot id="apply-website" />
      {serverError && <p className="text-[0.875rem] text-danger" role="alert">{serverError}</p>}
      <button type="submit" disabled={state === 'sending'} className={`${T.nav} ${BTN_SOLID} mt-1`}>
        {state === 'sending' ? 'Sending' : 'Apply for this role'}
        <ArrowUpRight size={14} strokeWidth={STROKE} aria-hidden="true" />
      </button>
    </form>
  );
}

function JobDetailView({ slug }) {
  const { data, error, loading, reload } = useApi(`/jobs/${slug}`);
  const job = data?.item ?? null;
  const list = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);

  return (
    <div className={`animate-rise ${GUTTER} pt-28 lg:pt-36`}>
      <Link to="/careers" className={BACK_LINK}>
        <ArrowLeft size={13} strokeWidth={STROKE} aria-hidden="true" />
        All roles
      </Link>

      {loading && <div className="mt-16"><Loading label="Loading the role" /></div>}
      {error && <div className="mt-16"><Failed error={error} onRetry={reload} /></div>}

      {job && (
        <div className="mt-14 grid gap-16 lg:grid-cols-[1.15fr_0.85fr] lg:gap-24">
          <div>
            <header className="max-w-[24ch]">
              <h1 className={T.d1}>{tx(job.title)}</h1>
              <p className={`${SOFT} mt-8 text-[0.9375rem]`}>
                {[job.department, job.employmentType, job.location, tx(job.experience),
                  job.openings > 1 ? `${job.openings} openings` : null].filter(Boolean).join('. ')}
              </p>
              {job.closesAt && <p className={`${SOFT} mt-3 text-[0.875rem]`}>Applications close {formatDate(job.closesAt)}.</p>}
            </header>

            {job.summary && <p className={`${MID} ${T.lede} mt-12 max-w-[56ch]`}>{tx(job.summary)}</p>}
            {job.description && <div className="mt-12"><Prose text={job.description} /></div>}

            {list(job.responsibilities).length > 0 && (
              <section className="mt-16">
                <Meta className={SOFT}>What the role covers</Meta>
                <ul className="mt-8 grid gap-3">
                  {list(job.responsibilities).map((r) => (
                    <li key={r} className={`${MID} border-b border-luxury-linen pb-3 text-[0.9375rem] leading-[1.7]`}>{tx(r)}</li>
                  ))}
                </ul>
              </section>
            )}

            {list(job.requirements).length > 0 && (
              <section className="mt-14">
                <Meta className={SOFT}>What we look for</Meta>
                <ul className="mt-8 grid gap-3">
                  {list(job.requirements).map((r) => (
                    <li key={r} className={`${MID} border-b border-luxury-linen pb-3 text-[0.9375rem] leading-[1.7]`}>{tx(r)}</li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="border-t border-luxury-linen pt-8">
              <h2 className={T.d3}>Apply</h2>
              <p className={`${SOFT} mt-4 max-w-[34ch] text-[0.9375rem] leading-[1.7]`}>
                Tell us where you have worked. We read every one.
              </p>
              <div className="mt-10"><ApplyForm role={tx(job.title)} /></div>
            </div>
          </aside>
        </div>
      )}

      {!loading && !error && !job && (
        <div className="mt-16">
          <h1 className={`${T.d2} max-w-[20ch]`}>That role is no longer open.</h1>
          <Link to="/careers" className={`${T.nav} ${TLINK} ${INK} mt-10 inline-block`}>See the open roles</Link>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- contact */

/**
 * The enquiry block. Rendered both as the home page's last section and as the
 * /contact page, so there is one implementation and one set of field names.
 * The caller supplies the gutter.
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
    <div id={id}>
      <h2 className={`${T.d1} max-w-[18ch]`}>{heading}</h2>

      <div className="mt-20 grid gap-16 lg:mt-24 lg:grid-cols-[0.85fr_1.15fr] lg:gap-24">
        <div>
          <div className="border-t border-luxury-linen pt-8">
            <Meta className={SOFT}>Address</Meta>
            <address className={`${T.d4} mt-4 max-w-[26ch] not-italic`}>{CONTACT.office}</address>
          </div>
          <div className="mt-12 border-t border-luxury-linen pt-8">
            <Meta className={SOFT}>Digital</Meta>
            <a href={`mailto:${CONTACT.email}`} className={`${T.d4} ${TLINK} mt-4 block w-fit`}>{CONTACT.email}</a>
          </div>
          <div className="mt-12 border-t border-luxury-linen pt-8">
            <Meta className={SOFT}>Direct</Meta>
            <a href={`tel:${CONTACT.phoneHref}`} className={`${T.d4} ${TLINK} mt-4 block w-fit`}>{CONTACT.phoneDisplay}</a>
            <p className={`${SOFT} mt-4 text-[0.9375rem]`}>{CONTACT.contactPerson}. Landline {CONTACT.landline}.</p>
          </div>
        </div>

        <div>
          {state === 'sent' ? (
            <div className="flex min-h-[320px] flex-col justify-center" role="status">
              <p className={`${T.d2} max-w-[22ch]`}>Thank you. We will come back to you within two working days.</p>
              <button type="button" onClick={reset} className={`${T.nav} ${TLINK} ${INK} mt-10 w-fit`}>Send another</button>
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate className="relative grid gap-10">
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
              {serverError && <p className="text-[0.875rem] text-danger" role="alert">{serverError}</p>}
              <button type="submit" disabled={state === 'sending'} className={`${T.nav} ${BTN_SOLID} mt-2`}>
                {state === 'sending' ? 'Sending' : 'Send Enquiry'}
                <ArrowUpRight size={14} strokeWidth={STROKE} aria-hidden="true" />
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
    <div className={`animate-rise ${GUTTER} pt-28 lg:pt-36`}>
      <ContactBlock heading="Bring us in at the drawing." id="contact-page" />
    </div>
  );
}

/* ------------------------------------------------------------------ shell */

const NAV = [
  { to: '/projects', label: 'Portfolio' },
  { to: '/expertise', label: 'Expertise' },
  { to: '/about', label: 'About' },
  // Out of the header bar by request. Still reachable from the footer and from
  // the home page's journal section, so nothing is orphaned.
  { to: '/journal', label: 'Journal', secondary: true },
  { to: '/careers', label: 'Careers' },
  { to: '/contact', label: 'Contact' },
];

const HEADER_NAV = NAV.filter((v) => !v.secondary);

/**
 * The header. Fixed rather than sticky: the home hero runs the full height of
 * the viewport beneath it, and a sticky header would sit in the flow and push
 * the hero's lower edge below the fold. It stays pinned either way.
 *
 * The desktop menu appears at lg, not md: six tracked uppercase labels plus
 * the wordmark need about 760px inside the 8vw gutters, which a 768px tablet
 * does not have. The gap opens from gap-x-8 to gap-x-12 at xl, where there is
 * room for it.
 *
 * The slide-out panel is a sibling of <header>, not a child: backdrop-filter
 * makes the header the containing block for fixed-position descendants, so a
 * panel inside it would be sized to the 69px bar instead of the viewport.
 */
function Header({ pathname }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const toggleRef = useRef(null);
  const closeRef = useRef(null);
  const panelRef = useRef(null);

  useScrollLock(open);

  // A link in the panel navigates; the panel should not still be open on the
  // page it leads to.
  useEffect(() => { setOpen(false); }, [pathname]);

  // The panel only exists below lg. Widening past it with the panel open would
  // leave the page scroll-locked behind a menu nobody can see.
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e) => { if (e.matches) setOpen(false); };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => { if (open) closeRef.current?.focus(); }, [open]);

  const close = () => { setOpen(false); toggleRef.current?.focus(); };

  const onPanelKeyDown = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;

    // Trap Tab inside the panel while it is open.
    const focusable = panelRef.current?.querySelectorAll('a[href], button');
    if (!focusable || !focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 border-b border-luxury-linen/40 bg-luxury-cream/80 backdrop-blur-md [@media(prefers-reduced-transparency:reduce)]:bg-luxury-cream">
        <div className="px-section py-6">
          <div className="flex h-5 items-center justify-between gap-8">
            <Link to="/" className="font-serif text-sm font-medium uppercase tracking-[0.2em] text-luxury-velvet">
              Bhanu Enterprise
            </Link>

            {/* The whisper link: velvet/60 warms to full velvet while a hairline
                draws out from the centre. */}
            <nav aria-label="Primary" className="hidden gap-x-8 font-sans text-xs font-light uppercase tracking-widest lg:flex xl:gap-x-12">
              {HEADER_NAV.map((v) => (
                <NavLink
                  key={v.to}
                  to={v.to}
                  className="group relative py-1 text-luxury-velvet/60 transition-colors duration-500 ease-out hover:text-luxury-velvet focus-visible:text-luxury-velvet aria-[current=page]:text-luxury-velvet"
                >
                  {v.label}
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[1px] origin-center scale-x-0 bg-luxury-velvet transition-transform duration-500 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 group-aria-[current=page]:scale-x-100"
                  />
                </NavLink>
              ))}
            </nav>

            {/* Two lines, the lower one shorter. */}
            <button
              ref={toggleRef}
              type="button"
              onClick={() => setOpen(true)}
              aria-expanded={open}
              aria-controls={panelId}
              aria-label="Open menu"
              className="-my-2 -mr-2 flex h-9 w-9 flex-col items-end justify-center gap-[7px] p-2 lg:hidden"
            >
              <span aria-hidden="true" className="block h-px w-6 bg-luxury-velvet" />
              <span aria-hidden="true" className="block h-px w-4 bg-luxury-velvet" />
            </button>
          </div>
        </div>
      </header>

      <div
        aria-hidden="true"
        onClick={close}
        className={`fixed inset-0 z-50 bg-luxury-velvet/20 transition-opacity duration-700 lg:hidden ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      />

      {/* The shadow is only on while the panel is in: at translate-x-full its
          blur would still bleed a strip into the right edge of the page. */}
      <div
        id={panelId}
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        inert={!open}
        data-lenis-prevent=""
        onKeyDown={onPanelKeyDown}
        className={`fixed right-0 top-0 z-50 flex h-screen w-[320px] max-w-full flex-col overflow-y-auto bg-luxury-cream transition-transform duration-700 ease-[cubic-bezier(0.76,0,0.24,1)] supports-[height:100dvh]:h-dvh lg:hidden ${
          open ? 'translate-x-0 shadow-2xl shadow-luxury-velvet/15' : 'translate-x-full'
        }`}
      >
        <div className="flex h-[69px] shrink-0 items-center justify-end px-8">
          <button ref={closeRef} type="button" onClick={close} aria-label="Close menu" className="relative -mr-2 h-9 w-9">
            <span aria-hidden="true" className="absolute left-1/2 top-1/2 block h-px w-6 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-luxury-velvet" />
            <span aria-hidden="true" className="absolute left-1/2 top-1/2 block h-px w-6 -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-luxury-velvet" />
          </button>
        </div>

        {/* Items rise in one after another. The animation class is only
            present while the panel is open, so every opening replays it. */}
        <nav aria-label="Primary mobile" className="flex flex-col gap-6 px-10 pt-8">
          {HEADER_NAV.map((v, i) => (
            <NavLink
              key={v.to}
              to={v.to}
              onClick={() => (pathname === v.to ? close() : setOpen(false))}
              style={{ '--i': i }}
              className={`w-fit font-serif text-[2rem] font-light leading-[1.1] text-luxury-velvet aria-[current=page]:italic ${
                open ? 'animate-menu-in [animation-delay:calc(180ms_+_var(--i)_*_70ms)]' : ''
              }`}
            >
              {v.label}
            </NavLink>
          ))}
        </nav>

        <div className={`mt-auto grid gap-2 border-t border-luxury-linen px-10 py-8 text-sm ${open ? 'animate-menu-in [animation-delay:640ms]' : ''}`}>
          <a href={`mailto:${CONTACT.email}`} className={`${TLINK} ${SOFT} w-fit`}>{CONTACT.email}</a>
          <a href={`tel:${CONTACT.phoneHref}`} className={`${TLINK} ${SOFT} w-fit`}>{CONTACT.phoneDisplay}</a>
        </div>
      </div>
    </>
  );
}

function Footer() {
  return (
    <footer className="border-t border-luxury-linen bg-luxury-creamSoft px-section py-16">
      <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-[1.2fr_0.9fr_0.9fr]">
        <div>
          <p className={T.d3}>Bhanu Enterprise</p>
          <address className={`${SOFT} mt-5 max-w-[26ch] text-[0.9375rem] not-italic leading-[1.7]`}>{CONTACT.office}</address>
        </div>
        <div>
          <Meta className={SOFT}>Contact</Meta>
          <div className="mt-5 grid gap-2 text-[0.9375rem]">
            <a href={`mailto:${CONTACT.email}`} className={`${TLINK} ${MID} w-fit`}>{CONTACT.email}</a>
            <a href={`tel:${CONTACT.phoneHref}`} className={`${TLINK} ${MID} w-fit`}>{CONTACT.phoneDisplay}</a>
          </div>
        </div>
        <div>
          <Meta className={SOFT}>Pages</Meta>
          <div className="mt-5 grid gap-2">
            {NAV.map((v) => (
              <Link key={v.to} to={v.to} className={`${TLINK} ${MID} w-fit text-[0.9375rem]`}>{v.label}</Link>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-16 flex flex-col gap-3 border-t border-luxury-linen pt-8 sm:flex-row sm:items-center sm:justify-between">
        <Meta className={SOFT}>Structural execution and contracting</Meta>
        <Meta className={SOFT}>Estd. {CONTACT.established}</Meta>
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
  const isHome = path === '/';

  useSmoothScroll();

  const go = useCallback((to) => {
    if (to === path) return;
    navigate(to);
  }, [navigate, path]);

  // A route change leaves the reader wherever they were scrolled, which reads
  // as a bug, and leaves focus in the old view for keyboard users.
  useEffect(() => {
    scrollToTop();
    window.requestAnimationFrame(() => mainRef.current?.focus({ preventScroll: true }));
  }, [path]);

  let view;
  if (isHome) view = <HomeView go={go} />;
  else if (path === '/projects') view = <PortfolioView />;
  else if (path.startsWith('/projects/')) view = <ProjectDetailView slug={slug} />;
  else if (path === '/expertise') view = <ExpertiseView />;
  else if (path === '/about') view = <AboutView />;
  else if (path === '/journal') view = <JournalView />;
  else if (path.startsWith('/journal/')) view = <JournalPostView slug={slug} />;
  else if (path === '/careers') view = <CareersView />;
  else if (path.startsWith('/careers/')) view = <JobDetailView slug={slug} />;
  else view = <ContactView />;

  return (
    <div id="bhm-root" className="min-h-dvh bg-luxury-cream font-sans font-light text-luxury-velvet">
      <Header pathname={path} />
      {/* key remounts on route change so the mount fade runs each time. The
          home hero sits under the header; every other view starts below it. */}
      <main ref={mainRef} tabIndex={-1} key={path} className={`outline-none ${isHome ? '' : `${HEADER_OFFSET} pb-32`}`}>
        {view}
      </main>
      <Footer />
    </div>
  );
}
