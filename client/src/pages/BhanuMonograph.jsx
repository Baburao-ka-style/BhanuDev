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
import { Link, NavLink, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronDown, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';

import { api } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';
import { CONTACT, WHATSAPP_HREF } from '../lib/contact.js';
import { formatBytes } from '../lib/format.js';
import { prefersReducedMotion, scrollToHash, scrollToTop, useScrollLock, useSectionSnap, useSmoothScroll } from '../lib/motion.js';

const STROKE = 1.5;

/** How long a hero slide holds before the next one comes up. */
const CAROUSEL_MS = 6200;

/* ------------------------------------------------------------------ styles */

/* The site's Tailwind vocabulary, named once so every view shares one type
   scale. Each value is a complete literal string, so Tailwind's scanner sees
   every class. */

// px-section is the 8vw token from tailwind.config.js, identical to px-[8vw].
// Vertical rhythm is 8vw too, with a 5rem floor: 8vw of a phone is barely 30px.
const GUTTER = 'px-section';
const SECTION = 'px-section py-[max(5rem,8vw)]';

// A home section fills the screen and centres what it holds. min-height rather
// than height: a section with more in it than fits simply grows and scrolls
// through normally, instead of trapping the reader or cutting the bottom off.
// `data-snap` marks it as somewhere the scroll may settle (lib/motion.js).
//
// The vertical padding is lighter than a document section's on purpose. The
// screen height is already doing that work, and 8vw on top of it spent a
// seventh of the viewport before the heading had even started.
const SECTION_FULL = 'px-section py-[max(2.5rem,4vw)] flex min-h-svh flex-col justify-center';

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

// A home section's heading. Its own step between d3 and d2, because neither
// fits: on the home page the photographs carry the section, so the heading
// sits below a page title, but d3 is the size of a card title and read as one.
// Leading and tracking are interpolated between the two either side of it, so
// it still belongs to the scale. Pulled back out of most of the 8vw page
// gutter to sit 2vw off the edge, near the edge the full-bleed work row keeps
// below it. The measure stays with each heading, in ch, so every one keeps its
// own line breaks at any size.
const HOME_HEADING_TYPE =
  'font-serif font-light text-[clamp(1.8rem,3.3vw,2.8rem)] leading-[1.1] tracking-[-0.014em] text-balance';

// The pull out of the gutter belongs to a heading that runs the width of the
// page. One sitting in a column of its own keeps the type and drops the pull,
// or it hangs out over whatever shares the row with it.
const HOME_HEADING = `${HOME_HEADING_TYPE} -ml-[6vw]`;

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

// The portfolio's chips, which sit on a photograph rather than on cream.
const FILTER_ON_PLATE = `${T.nav} border-b border-transparent pb-1 text-luxury-cream/65 transition-colors duration-[380ms] hover:text-luxury-cream aria-pressed:border-luxury-cream aria-pressed:text-luxury-cream`;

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

/** Unsplash serves any width from the same URL, and a menu thumbnail has no use
 *  for a 2000px plate. An uploaded image has no such knob, so it passes through
 *  untouched. */
const thumb = (src) => (src && src.includes('images.unsplash.com') ? src.replace(/([?&])w=\d+/, '$1w=640') : src);

/* DEMO PHOTOGRAPHY. Stock stand-ins for the sections that hold no database
   records, so the client demo is not a page of empty plates. Delete this block
   and the `src={STOCK...}` props that read it once real photography exists;
   every plate is designed to fall back to its tonal field. See lib/demo.js. */
const STOCK = {
  bays: {
    '01': 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=2000&q=80',
    '02': 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=2000&q=80',
    '03': 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=2000&q=80',
    '04': 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=2000&q=80',
    '05': 'https://images.unsplash.com/photo-1604014237800-1c9102c219da?auto=format&fit=crop&w=2000&q=80',
    '06': 'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=2000&q=80',
    '07': 'https://images.unsplash.com/photo-1600494603989-9650cf6ddd3d?auto=format&fit=crop&w=2000&q=80',
  },
  careers: 'https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=2000&q=80',
  about: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=2000&q=80',
  // What a discipline's menu card shows until the real projects arrive, and
  // for any discipline that has none with a photograph of its own.
  disciplines: {
    Residential: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=640&q=80',
    Hospitality: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=640&q=80',
    Workplace: 'https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=640&q=80',
    Retail: 'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=640&q=80',
  },
};

/* The bays are records now, written in the dashboard (GET /api/services). A bay
   is numbered by where it sits in the published list rather than by anything
   stored, so deleting one renumbers the rest instead of leaving a gap. */
const bayNumber = (i) => String(i + 1).padStart(2, '0');

const COUNT_WORDS = { 1: 'One', 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight' };

/* The capability index behind the three service lines. Static brand copy: the
   schema has no model for it, so it claims no records. */
/* Each capability keeps the line it has always had, and gains a short field
   name to head it on the timeline. No dates: these are things the practice can
   do, not things that happened on a day, and it publishes no chronology for
   them. A year in that slot would be a year somebody made up. */
const SKILLS = [
  { id: 'concrete', label: 'Concrete', line: 'Reinforced concrete and RCC framing' },
  { id: 'repair', label: 'Repair', line: 'Structural repair and rehabilitation' },
  { id: 'waterproofing', label: 'Waterproofing', line: 'Advanced waterproofing systems' },
  { id: 'metal', label: 'Metal', line: 'Metal fabrication' },
  { id: 'stone', label: 'Stone', line: 'Stone selection, cutting and honing' },
  { id: 'joinery', label: 'Joinery', line: 'Joinery and veneer sequencing' },
  { id: 'coordination', label: 'Coordination', line: 'Multi-trade site coordination' },
  { id: 'cost', label: 'Cost', line: 'BOQ estimation and budget control' },
];

const SKILLS_LEDE =
  'Nothing on this list is subcontracted out and supervised from a distance. Our own people hold the trowel, the drawing and the programme.';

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
function Plate({ src, label, sublabel, toneKey = '', tone, ratio = '', className = '', large = false, bare = false, onFail }) {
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

      {/* `bare` is for a card that names the plate underneath it: the caption
          would only repeat the heading, and the scrim exists to carry it. */}
      {!bare && (
        <div
          className={`absolute inset-0 flex flex-col justify-end ${large ? 'p-10 md:p-16' : 'p-7 md:p-9'} ${
            showImage ? 'bg-linear-to-t from-luxury-velvet/55 to-transparent to-46%' : ''
          }`}
        >
          <span className={large ? T.d2 : T.d4}>{label}</span>
          {sublabel && <span className={`${T.meta} mt-4 block opacity-65`}>{sublabel}</span>}
        </div>
      )}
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
 * Autoplay is a plain interval, paused while focus is inside the carousel,
 * while the tab is hidden, and entirely under reduced motion. A pointer over
 * it does not pause it. The controls are one dot per slide: position without a
 * countdown.
 */
function Carousel({ projects, loading, onOpen, onNavigate }) {
  const slides = projects.slice(0, 5);
  const count = slides.length;
  const [index, setIndex] = useState(0);
  // Focus, not hover. A pointer resting over the hero is not an instruction
  // to stop it, and the hero is most of the first screen, so it stopped more
  // or less whenever the pointer was anywhere useful. Focus is different: a
  // keyboard reader who has tabbed to the title needs the slide under them to
  // hold still until they tab away.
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
    // Loading holds the hero's full height, so nothing jumps when the slides
    // arrive. An empty table gets a short, plain notice instead.
    return (
      <section
        data-snap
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

  return (
    <section
      data-snap
      aria-roledescription="carousel"
      aria-label="Selected work"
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
        <div key={current.id} className="min-w-0 animate-rise" aria-live={playing ? 'off' : 'polite'}>
          <h2 className={`max-w-[16ch] font-serif text-[clamp(2.75rem,6.4vw,6rem)] font-light leading-[0.98] tracking-[-0.02em] text-balance ${INK}`}>
            {current.slug ? (
              // No rule under this one. At six rem it read as a line across the
              // hero rather than as the hairline it is elsewhere. The title is
              // still a button, so it keeps an affordance, just a shift in ink
              // rather than a mark under the words; :focus-visible in index.css
              // gives the keyboard its own ring either way.
              <button
                type="button"
                onClick={() => onOpen(current.slug)}
                className="text-left transition-colors duration-[420ms] hover:text-luxury-velvet/70"
              >
                {tx(current.title)}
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

        {/* Lower right: one dot per slide. The documented shape exception on a
            site with no rounded corners, because a dot is round by definition. */}
        {count > 1 && (
          <div className="flex shrink-0 items-center gap-3 md:justify-self-end" role="tablist" aria-label="Choose a slide">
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
                <span
                  aria-hidden="true"
                  className={`block h-[7px] w-[7px] rounded-full border border-luxury-velvet transition-[background-color,transform] duration-[420ms] ease-out ${
                    i === index ? 'scale-125 bg-luxury-velvet' : 'bg-transparent'
                  }`}
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * One project in the showcase row. A tall photograph carrying its own name
 * inside it, so the row reads as three windows cut into the page rather than
 * three cards sitting on it.
 *
 * The caption is legible before the pointer arrives: a touch screen never
 * hovers, and a photograph nobody can name is a photograph nobody can file.
 * Hover and keyboard focus only deepen it, and every step is mirrored on
 * `group-focus-visible` so the two agree.
 */
function ShowcasePanel({ project: p }) {
  const [failed, setFailed] = useState(false);
  const photo = Boolean(p.coverImage) && !failed;
  const tone = toneFor(p.slug ?? p.title);
  const meta = tx(p.discipline || p.location);

  return (
    <article>
      <Link
        to={`/projects/${p.slug}`}
        className={`group relative block h-[60svh] min-h-[22rem] w-full overflow-hidden md:h-full md:min-h-0 ${tone.field} ${tone.ink}`}
      >
        {photo ? (
          // Keyed to the panel, not the image: the caption sits over the
          // photograph's lower edge, and a plain hover:scale on the img would
          // drop the zoom the moment the pointer crossed onto the text.
          <img
            src={p.coverImage}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-[1400ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06] group-focus-visible:scale-[1.06]"
          />
        ) : (
          <span
            aria-hidden="true"
            className="absolute inset-0 transition-transform duration-[1400ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
          >
            <span className={`absolute inset-x-0 bottom-0 h-[38%] ${tone.band}`} />
            <span className="absolute inset-x-0 bottom-[38%] h-px bg-current opacity-15" />
            <span className="absolute inset-y-0 left-[26%] w-px bg-current opacity-10" />
          </span>
        )}

        {/* The caption's contrast comes from the scrim, not from the
            photograph's luck: cream over velvet/85 clears AA whatever the
            frame underneath turns out to be. */}
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-luxury-velvet/85 via-luxury-velvet/40 to-transparent opacity-90 transition-opacity duration-[700ms] ease-out group-hover:opacity-100 group-focus-visible:opacity-100"
        />

        <div className="absolute inset-x-0 bottom-0 px-6 pb-9 text-center transition-transform duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1.5 group-focus-visible:-translate-y-1.5">
          <h3 className="font-serif text-[clamp(1.3rem,1.9vw,1.75rem)] font-light leading-[1.15] text-luxury-cream">
            {tx(p.title)}
          </h3>
          {meta && <p className={`${T.meta} mt-3 text-luxury-cream/75`}>{meta}</p>}
          {/* A rule drawn out from the centre. The row's one moving part that
              says which panel is live without borrowing a cursor. */}
          <span
            aria-hidden="true"
            className="mx-auto mt-5 block h-px w-12 origin-center scale-x-0 bg-luxury-cream/70 transition-transform duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100 group-focus-visible:scale-x-100"
          />
        </div>
      </Link>
    </article>
  );
}

/**
 * A link that arrives open and closes under the pointer, leaving the arrow.
 * The same button as the reference it came from, running backwards: there the
 * box is a w-12 circle that widens to w-32 on hover while the label fades in;
 * here it rests open and narrows to the circle, so the state with the words in
 * it is the one you get without doing anything. The arrow is absolute against
 * the right edge in both, which is what lets the box change width without the
 * arrow appearing to slide.
 *
 * w-44 rather than the reference's w-32: its label is one short word and this
 * one is three, and the arrow needs its 34px at the right kept clear.
 *
 * The hover target is the outer link, fixed at the open size. Inverting the
 * animation inverts a bug with it: a box that shrinks under the pointer takes
 * its own edge out from under the cursor, drops the hover, reopens, catches
 * the cursor again and flickers. Only the inner box moves.
 *
 * Only hover closes it. A touch screen cannot hover and stays open, which is
 * the state carrying the words, and keyboard focus is deliberately left out of
 * it: focus must not hide the label that says where the link goes.
 */
function ShrinkLink({ to, className = '', children }) {
  return (
    <Link to={to} className={`group block h-12 w-44 ${className}`}>
      <span className="relative inline-flex h-12 w-44 items-center justify-center overflow-hidden rounded-full border-2 border-luxury-velvet bg-linear-to-r from-luxury-velvet to-luxury-velvet/85 text-luxury-cream transition-all duration-300 group-hover:w-12 group-active:translate-y-px">
        <span className={`${T.nav} inline-flex -translate-x-3 whitespace-nowrap opacity-100 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-0`}>
          {children}
        </span>
        <span aria-hidden="true" className="absolute right-3.5">
          <ArrowRight size={20} strokeWidth={STROKE} />
        </span>
      </span>
    </Link>
  );
}

/* Selected work, between the bays and the count. Three photographs edge to
   edge: this is the page's widest moment, so the row escapes the 8vw gutter
   with -mx-section instead of sitting inside it. Three and not four, because
   a fourth column turns a window into a thumbnail, and the rest of the work
   is one link away.

   Measured against the screen rather than against its own contents. At md
   the section is exactly one screen split in two: a fifth for the heading and
   the link, which share the band and sit at either end of it, and four fifths
   for the photographs. Twenty and eighty are the whole hundred, so the
   section carries no vertical padding at that width and the two bands meet
   with no seam; the heading centres itself inside its own fifth instead.

   Below md the padding and the seam come back, the heading and the link are
   allowed to wrap onto separate lines with the band growing to hold them, and
   the panels stack at their own height, since three of them cannot be a
   screen. */
function ShowcaseSection({ projects, loading, error }) {
  const shown = projects.slice(0, 3);

  return (
    <section
      data-snap
      className="flex min-h-svh flex-col bg-luxury-creamSoft px-section py-[3svh] md:h-svh md:py-0"
    >
      {/* Heading and the way out of the section share the band, one at each
          end of it. The heading drops its measure at md, where the screen is
          wide enough to hold it on one line: the band is a fixed tenth of the
          screen and a second line would spend it twice over. Below md the two
          are allowed to wrap onto separate lines, and the band grows with
          them. */}
      <div className="flex min-h-[20svh] flex-wrap items-center justify-between gap-x-10 gap-y-4 md:h-[20svh] md:flex-nowrap">
        <h2 className={`${HOME_HEADING} max-w-[24ch] md:max-w-none`}>Projects</h2>

        {projects.length > 0 && (
          <ShrinkLink to="/projects" className="shrink-0">See all work</ShrinkLink>
        )}
      </div>

      <div className="mt-[2svh] md:mt-0 md:h-[80svh]">
        {loading && <Loading label="Loading the work" />}
        {error && <Failed error={error} />}
        {!loading && !error && shown.length === 0 && (
          <Empty>Nothing is published yet. Add a project in the dashboard and it appears here.</Empty>
        )}

        {/* A rule between panels, never around them: the photographs meet
            the page edge on both sides. There is no border property involved,
            the line being the grid's own background showing through the gap,
            so the gap width is what sets its thickness. */}
        {shown.length > 0 && (
          <div className="-mx-section grid grid-cols-1 gap-[2px] bg-luxury-linen/60 md:h-full md:grid-cols-3">
            {shown.map((p) => <ShowcasePanel key={p.id} project={p} />)}
          </div>
        )}
      </div>
    </section>
  );
}

/* The gallery, directly after the work. The same published projects again,
   but dragged and wheeled through rather than clicked: the row above is the
   edit, this is the archive behind it.

   CircularGallery is vendored under components/gallery and imported here
   dynamically, the way lib/motion.js loads Lenis, so neither it nor ogl ever
   enters the server bundle. Until the chunk lands, and through the SSR pass,
   the section renders the loading state every other data section renders.

   items is memoised deliberately. The component lists it as an effect
   dependency and rebuilds the whole WebGL scene when its identity changes, so
   a fresh array literal each render would tear the scene down and build it
   again on every render. */
function GallerySection({ projects, loading }) {
  const [Gallery, setGallery] = useState(null);

  const items = useMemo(
    () => projects
      .filter((p) => p.coverImage)
      .map((p) => ({ image: p.coverImage, text: tx(p.title) })),
    [projects],
  );

  useEffect(() => {
    let alive = true;
    import('../components/gallery/CircularGallery.jsx')
      .then((m) => { if (alive) setGallery(() => m.default); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  return (
    <section data-snap className="flex min-h-svh flex-col justify-center bg-luxury-cream px-section py-[3svh]">
      <div className="flex min-h-[10svh] items-center md:h-[10svh]">
        <h2 className={`${HOME_HEADING} max-w-[24ch] md:max-w-none`}>Gallery</h2>
      </div>

      {/* The vendored stylesheet draws a white focus ring, which on cream is
          no ring at all, and the canvas is keyboard navigable. Overridden
          here rather than in the vendored file, so refetching the registry
          never loses the fix. */}
      <div className="-mx-section mt-[2svh] h-[70svh] min-h-[24rem] [&_.circular-gallery:focus-visible]:outline-luxury-velvet">
        {Gallery && items.length > 0 ? (
          <Gallery
            items={items}
            bend={10}
            textColor="#1C1A17"
            borderRadius={0.5}
            scrollEase={0.07}
            scrollSpeed={2.8}
            // The weight is the boldest Cormorant Garamond index.html asks
            // Google for. The size is texture resolution only: the label's
            // size on screen comes from the plane it hangs under, so a bigger
            // number here just stops the canvas being upscaled and going soft,
            // which read as thin as much as the weight did.
            font="600 64px 'Cormorant Garamond'"
          />
        ) : (
          <div className="grid h-full place-items-center">
            {loading ? <Loading label="Loading the gallery" /> : null}
            {!loading && items.length === 0 && (
              <Empty>Nothing with a photograph is published yet. Add a project in the dashboard and it appears here.</Empty>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * A rail that loops: drag it, or page it with the arrows, and it never reaches
 * an end in either direction.
 *
 * The loop is three copies of the bays and a recentring. The rail opens on the
 * middle copy, and whenever the scroll wanders more than half a copy either
 * side of it, one copy's width is added or subtracted. What sits on both sides
 * is identical, so the jump lands on the same picture the reader was already
 * looking at and there is nothing to see. What they can do is keep going, in
 * either direction, from the first frame.
 *
 * A copy's width is measured between the first card of one copy and the first
 * card of the next, never as scrollWidth / 3: the gaps and the rail's own
 * padding do not divide evenly, and a width out by a few pixels drifts further
 * on every jump.
 *
 * Two things had to be right before any of it moved at all.
 *
 * The listeners attach through a callback ref, not through an effect reading a
 * ref object. The rail is rendered only once there are bays to put in it, so
 * on the first pass there is no element: an effect would find null, attach
 * nothing, and never run again, because the records arriving change no
 * dependency it has.
 *
 * And the drag begins by cancelling dragstart. Every card is a link wrapped
 * around an image, both natively draggable, so pressing one starts the
 * browser's own drag-and-drop and the pointer stream stops before a pixel of
 * scrolling happens.
 *
 * Touch is left alone: a finger already scrolls it natively with real inertia.
 * Lenis is not involved either, since it acts on vertical gestures, so the page
 * still scrolls normally while the pointer is over the rail.
 *
 * A drag that travelled swallows the click that follows, or letting go over a
 * card opens it.
 */
const RAIL_COPIES = 3;

function useLoopRail() {
  const el = useRef(null);
  const detach = useRef(null);
  const [dragging, setDragging] = useState(false);
  const drag = useRef({ down: false, startX: 0, startLeft: 0, moved: 0 });
  const SLOP = 4;

  // The distance from one copy to the next, taken off the laid-out cards.
  const copyWidth = useCallback((node) => {
    const count = Number(node.dataset.count || 0);
    const cards = node.children;
    if (!count || cards.length < count + 1) return 0;
    return cards[count].offsetLeft - cards[0].offsetLeft;
  }, []);

  // Position changes that must not animate, snap, or be seen.
  const silently = useCallback((node, move) => {
    const snap = node.style.scrollSnapType;
    const behavior = node.style.scrollBehavior;
    node.style.scrollSnapType = 'none';
    node.style.scrollBehavior = 'auto';
    move();
    node.style.scrollSnapType = snap;
    node.style.scrollBehavior = behavior;
  }, []);

  const recentre = useCallback((node) => {
    const width = copyWidth(node);
    if (!width) return;
    const delta = node.scrollLeft < width * 0.5
      ? width
      : node.scrollLeft > width * 1.5 ? -width : 0;
    if (!delta) return;
    silently(node, () => { node.scrollLeft += delta; });
    // A drag measures against where it began, so that origin moves too.
    if (drag.current.down) drag.current.startLeft += delta;
  }, [copyWidth, silently]);

  const page = useCallback((dir) => {
    const node = el.current;
    if (!node) return;
    const card = node.firstElementChild;
    const step = card ? card.getBoundingClientRect().width + 32 : node.clientWidth * 0.8;
    node.scrollBy({ left: dir * step, behavior: 'smooth' });
  }, []);

  const ref = useCallback((node) => {
    if (detach.current) { detach.current(); detach.current = null; }
    el.current = node;
    if (!node) return;

    const onScroll = () => recentre(node);
    const onDragStart = (e) => e.preventDefault();

    const onDown = (e) => {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      drag.current = { down: true, startX: e.clientX, startLeft: node.scrollLeft, moved: 0 };
      node.style.scrollSnapType = 'none';
      node.style.scrollBehavior = 'auto';
      setDragging(true);
    };

    const onMove = (e) => {
      if (!drag.current.down) return;
      const dx = e.clientX - drag.current.startX;
      drag.current.moved = Math.max(drag.current.moved, Math.abs(dx));
      if (drag.current.moved <= SLOP) return;
      node.scrollLeft = drag.current.startLeft - dx;
    };

    const onUp = () => {
      if (!drag.current.down) return;
      const travelled = drag.current.moved > SLOP;
      drag.current.down = false;
      node.style.scrollSnapType = '';
      node.style.scrollBehavior = '';
      setDragging(false);
      if (!travelled) return;
      const swallow = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
      node.addEventListener('click', swallow, { capture: true, once: true });
      // If no click follows, the listener would sit there and eat the next
      // real one, so it comes off at the end of the same task either way.
      setTimeout(() => node.removeEventListener('click', swallow, { capture: true }), 0);
    };

    node.addEventListener('dragstart', onDragStart);
    node.addEventListener('pointerdown', onDown);
    node.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('resize', onScroll);

    // Open on the middle copy, a frame later, once the cards have been laid
    // out and a copy can be measured.
    const opened = requestAnimationFrame(() => {
      const width = copyWidth(node);
      if (width) silently(node, () => { node.scrollLeft = width; });
    });

    detach.current = () => {
      cancelAnimationFrame(opened);
      node.removeEventListener('dragstart', onDragStart);
      node.removeEventListener('pointerdown', onDown);
      node.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('resize', onScroll);
    };
  }, [copyWidth, recentre, silently]);

  useEffect(() => () => { if (detach.current) detach.current(); }, []);

  return { ref, dragging, page };
}

// A rail control: square like everything else on the public site, filling on
// hover the way the outline button does.
const RAIL_BTN =
  'grid h-12 w-12 place-items-center border border-luxury-velvet text-luxury-velvet transition-colors duration-[420ms] hover:bg-luxury-velvet hover:text-luxury-cream';

/* Services, directly beneath the hero: each bay as a photograph with its name
   and a short line under it, in one even row. Four at most here, because a
   fifth would either crowd the row or leave a hole in it; the Expertise page
   carries the full chapters. Each card lands on its own bay there. */
function ServicesSection({ services, loading, error }) {
  const shown = services;
  const { ref: rail, dragging, page } = useLoopRail();

  return (
    <section
      data-snap
      className="flex min-h-svh flex-col bg-luxury-cream px-section py-[3svh] md:h-svh md:py-0"
    >
      {/* Split like the work section: a fifth of the screen for the heading
          and the controls, four fifths for the rail. Twenty and eighty are the
          whole hundred, so at md the section carries no vertical padding and
          the two bands meet with no seam, each centring its own contents.

          The heading shares its band with the way out of the section and the
          rail's own arrows. One size down from a page title, on a wider
          measure, so it lands in two lines instead of reading as a
          paragraph. */}
      <div className="flex min-h-[20svh] flex-wrap items-center justify-between gap-x-10 gap-y-6 md:h-[20svh] md:flex-nowrap">
        <h2 className={`${HOME_HEADING} max-w-[26ch]`}>Our specialty is making utility feel premium.</h2>

        <div className="flex shrink-0 flex-wrap items-center gap-3">
          {services.length > 0 && (
            <Link to="/expertise" className={`${T.nav} ${BTN_OUTLINE}`}>
              All expertise
              <ArrowUpRight size={13} strokeWidth={STROKE} aria-hidden="true" />
            </Link>
          )}

          {shown.length > 1 && (
            <>
              <button type="button" onClick={() => page(-1)} aria-label="Show the previous bays" className={RAIL_BTN}>
                <ArrowLeft size={16} strokeWidth={STROKE} aria-hidden="true" />
              </button>
              <button type="button" onClick={() => page(1)} aria-label="Show the next bays" className={RAIL_BTN}>
                <ArrowRight size={16} strokeWidth={STROKE} aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* The cards keep their own height rather than being stretched to the
          band: a 4:3 plate over two lines of text has a shape, and 80svh is
          not it. They sit centred in the four fifths instead. */}
      <div className="mt-8 flex flex-col justify-center md:mt-0 md:h-[80svh]">
        {loading && <Loading label="Loading what we carry" />}
        {error && <Failed error={error} />}
        {!loading && !error && services.length === 0 && (
          <Empty>Nothing here yet. Add a bay in the dashboard and it appears here.</Empty>
        )}

        {/* A rail rather than a grid, because there are more bays than a row
            will hold and the alternative is either four of them and a link to
            the rest, or cards too small to carry a photograph.

            -mx-section with px-section back on the inside lets the rail run to
            both screen edges while the first card still starts on the gutter,
            and scroll-padding puts a snapped card on that same line rather
            than hard against the edge. The native scrollbar is hidden: the
            part-visible next card is the affordance, and every card holds a
            link, so tabbing through them scrolls the rail without it.

            The bays are laid out three times over for the loop. Only the
            middle copy is real as far as the tab order and a screen reader are
            concerned; the outer two are its scenery, hidden from both, so the
            list is announced once. */}
        {shown.length > 0 && (
          <div
            ref={rail}
            data-count={shown.length}
            role="region"
            aria-label="What we carry, as a scrollable row"
            className={`-mx-section flex snap-x snap-mandatory gap-8 overflow-x-auto px-section [scroll-padding-left:8vw] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
              dragging ? 'cursor-grabbing select-none' : 'cursor-grab'
            }`}
          >
            {Array.from({ length: RAIL_COPIES }, (_, c) => c).flatMap((copy) => shown.map((bay, i) => (
              <article
                key={`${copy}-${bay.id}`}
                aria-hidden={copy === 1 ? undefined : true}
                className="w-[76vw] shrink-0 snap-start sm:w-[42vw] lg:w-[22rem]"
              >
                <Link
                  to={`/expertise#bay-${bayNumber(i)}`}
                  tabIndex={copy === 1 ? undefined : -1}
                  className="group block h-full border border-luxury-linen bg-luxury-creamSoft p-2"
                >
                  {/* At rest the card is a photograph and a name. The line
                      about the bay rides up over the plate on hover, rather
                      than growing the card downward: these sit in one flex
                      row, so a card that got taller would take the whole rail
                      and every other card with it.

                      A touch screen cannot hover, so there it simply stays
                      open, and keyboard focus on the card opens it too. */}
                  <div className="relative overflow-hidden">
                    <Plate
                      src={bay.image || STOCK.bays[bayNumber(i)]}
                      label={tx(bay.title)}
                      tone={i}
                      ratio="aspect-[4/3]"
                      bare
                    />
                    <div className="absolute inset-x-0 bottom-0 translate-y-full bg-luxury-velvet/90 px-4 py-4 transition-transform duration-[520ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0 group-focus-visible:translate-y-0 [@media(hover:none)]:translate-y-0">
                      <p className="line-clamp-4 text-[0.8125rem] leading-[1.7] text-luxury-cream">{tx(bay.body)}</p>
                    </div>
                  </div>
                  <div className="px-3 pb-3 pt-4">
                    <h3 className={T.d4}><span className={TLINK}>{tx(bay.title)}</span></h3>
                  </div>
                </Link>
              </article>
            )))}
          </div>
        )}

      </div>
    </section>
  );
}

/* Skills. A split: the two figures carry the left column, the capability index
   the right. Neither cards nor full-width rows. */
/* What we carry, in two parts: a screen that states it, and the index itself
   travelling past on a timeline.

   The timeline is a sticky run several screens tall driven by GSAP, imported
   dynamically the way the gallery and Lenis are, so gsap, ScrollTrigger and
   SplitText stay out of the main bundle and never reach the SSR pass. Until
   the chunk lands, and on a server render, the same capabilities are listed
   plainly underneath. A reader who has asked for reduced motion gets the
   timeline with its states already resolved rather than a run of scrubbed
   animations, which the component handles itself.

   The run carries no data-snap. It is deliberately taller than a screen and
   pinned, and a snap point inside it would fight the scrub that drives it. */
function SkillsSection({ published }) {
  const years = new Date().getFullYear() - CONTACT.established;
  const [Timeline, setTimeline] = useState(null);
  // Read on the first render, not in an effect, so the component is built with
  // the right behaviour rather than switching to it a frame later.
  const [reduced] = useState(prefersReducedMotion);

  useEffect(() => {
    let alive = true;
    import('../components/timeline/SkillsTimeline.jsx')
      .then((m) => { if (alive) setTimeline(() => m.default); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  return (
    <>
      {/* The plain version, and the only one a server render or a browser
          without the chunk ever sees. Once the timeline is in, it is the
          section: the heading, the two figures and the capabilities all
          travel in the run, so keeping this above it would state everything
          twice. */}
      {!Timeline && (
      <section data-snap className={`${SECTION_FULL} bg-luxury-cream`}>
        <div className="grid gap-16 lg:grid-cols-[0.8fr_1.2fr] lg:gap-24">
          <div>
            <h2 className={`${HOME_HEADING} max-w-[16ch]`}>What we carry ourselves.</h2>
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
            <p className={`${MID} ${T.lede} max-w-[52ch]`}>{SKILLS_LEDE}</p>

            <ul className="mt-14 grid gap-x-14 sm:grid-cols-2">
              {SKILLS.map((skill) => (
                <li key={skill.id} className={`${INK} border-b border-luxury-linen py-5 text-[0.9375rem]`}>
                  {skill.line}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      )}

      {Timeline && (
        <Timeline
          items={SKILLS}
          title="What we carry ourselves."
          stats={[
            { value: years, label: `Years continuously on site, since ${CONTACT.established}.` },
            { value: published, label: 'Projects published, every one managed in the studio dashboard.' },
          ]}
          image={STOCK.careers}
          imageAlt="Work in progress on one of our sites"
          lede={SKILLS_LEDE}
          reduced={reduced}
        />
      )}
    </>
  );
}

/* The practice: half a screen of photograph over half a screen of why.

   Stacked rather than side by side, so the picture keeps the full width of the
   page and the text underneath can use it too. Inside the lower half the
   heading and the copy take a column each, because a band half a screen tall
   has width to spare and not much height, and a single measure running down it
   would run out of room before the buttons did.

   Below md the halves stop being halves: the picture takes a fixed share of
   the screen and the text takes what it needs, since two exact halves of a
   phone leave the copy nowhere to go. */
function AboutSection() {
  return (
    <section
      data-snap
      className="flex min-h-svh flex-col bg-luxury-creamSoft md:h-svh"
    >
      {/* Three fifths of the screen, centred, so the picture sits as a plate on
          the page rather than as a band across it. Wider on a phone, where
          three fifths of the width is a column too narrow to read a room in. */}
      <div className="relative mx-auto h-[38svh] w-[82vw] shrink-0 overflow-hidden bg-luxury-travertine md:h-1/2 md:w-[60vw]">
        <img
          src={STOCK.about}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      </div>

      <div className="flex w-full flex-col justify-center px-section py-[5svh] md:h-1/2 md:py-0">
        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start lg:gap-20">
          <h2 className={`${HOME_HEADING_TYPE} max-w-[18ch]`}>The practice behind the work.</h2>

          <div>
            <p className={`${MID} ${T.body} max-w-[54ch]`}>
              An architect resolves a room on paper. Somebody has to hold that resolution while the
              building argues with it. We take the drawing set, survey what is really there, and
              carry the design through demolition, structure, services and finish without letting it
              drift.
            </p>
            <p className={`${SOFT} ${T.body} mt-5 max-w-[54ch]`}>
              Our own supervisors run the site, so accountability never fragments across vendors.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link to="/about" className={`${T.nav} ${BTN_OUTLINE}`}>
                About the practice
                <ArrowUpRight size={13} strokeWidth={STROKE} aria-hidden="true" />
              </Link>
              <Link to="/careers" className={`${T.nav} ${BTN_OUTLINE}`}>
                Join us
                <ArrowUpRight size={13} strokeWidth={STROKE} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* Clients, as a marquee.

   Driven by the client field on published projects, the same way every other
   section on this page is driven by its records. Nothing here is typed into
   the markup: a clients strip is a claim about who the practice has worked
   for, and a name invented to fill a row is a claim that is not true.

   "Private client" and the like are filtered out. They are legitimate values
   of the field and the dashboard should go on accepting them, but they are a
   way of declining to name the client, so a row of them is not a client list.

   There are no logos because there is nowhere to keep one. The model has a
   client name and no client mark, and an uploaded logo would need a column, a
   migration and a field in the project form. Each card carries a monogram of
   the name instead, set in the same serif as everything else, which is a mark
   the data can actually produce. */
const CLIENT_PLACEHOLDERS = new Set(['private client', 'private', 'confidential', 'undisclosed']);

// Card width and the gap-free border are one number, because the track's
// travel is computed from it rather than measured off the DOM.
const CLIENT_CARD_REM = 18;

const initialsOf = (name) => name
  .split(/\s+/)
  .filter(Boolean)
  .slice(0, 2)
  .map((word) => word[0])
  .join('')
  .toUpperCase();

/* One row of the marquee.
 *
 * The track repeats the set until it is at least one set wider than the screen
 * it has to cross, then travels exactly one set and restarts. Repeating twice
 * regardless, which is the usual shortcut, only works when two sets happen to
 * be wider than the viewport; three cards are 864px and a laptop is not.
 *
 * Under reduced motion the whole device collapses to a plain scrollable row.
 * The global rule in index.css would otherwise force the animation to its last
 * frame and park the track one set to the left. */
function MarqueeRow({ clients, back = false, reduced }) {
  const frame = useRef(null);
  const [copies, setCopies] = useState(2);

  const setRem = clients.length * CLIENT_CARD_REM;

  useEffect(() => {
    if (reduced) return undefined;
    const el = frame.current;
    if (!el || clients.length === 0) return undefined;

    const measure = () => {
      const root = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const setPx = setRem * root;
      if (setPx <= 0) return;
      setCopies(Math.max(2, Math.ceil(el.clientWidth / setPx) + 1));
    };

    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [clients.length, setRem, reduced]);

  if (clients.length === 0) return null;

  const cards = [];
  for (let copy = 0; copy < (reduced ? 1 : copies); copy += 1) {
    for (const client of clients) {
      cards.push(
        <div
          key={`${copy}-${client.name}`}
          aria-hidden={copy === 0 ? undefined : true}
          className="flex w-[18rem] shrink-0 items-center gap-5 border-r border-luxury-linen px-8 py-9"
        >
          {/* The mark the data can produce: the client's initials, set as type
              rather than drawn as a logo nobody supplied. */}
          <span
            aria-hidden="true"
            className="grid h-12 w-12 shrink-0 place-items-center border border-luxury-velvet/20 bg-luxury-creamSoft font-serif text-[1.0625rem] font-light tracking-[0.06em] text-luxury-velvet"
          >
            {initialsOf(client.name)}
          </span>
          <span className="min-w-0">
            <span className={`${T.d4} ${INK} block truncate`}>{client.name}</span>
            {client.meta && <span className={`${T.meta} ${SOFT} mt-2 block truncate`}>{client.meta}</span>}
          </span>
        </div>,
      );
    }
  }

  return (
    <div
      ref={frame}
      className={`group flex bg-luxury-cream ${reduced ? 'overflow-x-auto' : 'overflow-hidden'}`}
    >
      <div
        style={{
          '--marquee-set': `${setRem}rem`,
          '--marquee-duration': `${Math.max(24, clients.length * 9)}s`,
        }}
        className={`flex w-max ${
          reduced ? '' : `${back ? 'animate-marquee-back' : 'animate-marquee'} group-hover:[animation-play-state:paused]`
        }`}
      >
        {cards}
      </div>
    </div>
  );
}

function ClientsMarquee({ projects, loading, error }) {
  const [reduced] = useState(prefersReducedMotion);

  const clients = useMemo(() => {
    const seen = new Map();
    for (const p of projects) {
      const name = tx(p.client ?? '').trim();
      if (!name || CLIENT_PLACEHOLDERS.has(name.toLowerCase())) continue;
      if (seen.has(name)) continue;
      seen.set(name, { name, meta: [p.discipline, p.location].filter(Boolean).map(tx).join('. ') });
    }
    return [...seen.values()];
  }, [projects]);

  // Two rows only once each can hold its own; below that one row reads better
  // than a short row above an even shorter one.
  const half = Math.ceil(clients.length / 2);
  const rows = clients.length >= 6 ? [clients.slice(0, half), clients.slice(half)] : [clients];

  return (
    <section data-snap className="flex min-h-svh flex-col bg-luxury-cream md:h-svh">
      {/* Top half: who the work was for. */}
      <div className="flex flex-col justify-center px-section py-[5svh] md:h-1/2 md:py-0">
        <h2 className={`${HOME_HEADING} max-w-[24ch]`}>Who we build for.</h2>

        <div className="mt-8">
          {loading && <Loading label="Loading the client list" />}
          {error && <Failed error={error} />}
          {!loading && !error && clients.length === 0 && (
            <Empty>
              No client is named yet. Fill in the client field on a project in the dashboard and it
              appears here.
            </Empty>
          )}

          {clients.length > 0 && (
            <div className="-mx-section flex flex-col gap-px bg-luxury-linen/60">
              {rows.map((row, i) => (
                <MarqueeRow key={i} clients={row} back={i % 2 === 1} reduced={reduced} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom half: the page has said everything it has to say, so it asks.
          The line and the button carry the same pull out of the gutter as the
          heading above them, so all three stand on one left edge. */}
      <div className="flex flex-col justify-center border-t border-luxury-linen px-section py-[8svh] md:h-1/2 md:py-0">
        <p className={`${HOME_HEADING} max-w-[22ch]`}>Bring us in at the drawing.</p>

        <Link to="/contact" className={`${T.nav} ${BTN_OUTLINE} -ml-[6vw] mt-10 self-start`}>
          Make an enquiry
          <ArrowUpRight size={13} strokeWidth={STROKE} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

/* Beneath the hero, sections alternate cream and creamSoft, starting with the
   cream the hero dissolves into: services, work, gallery, skills, about,
   clients. */
function HomeView({ go, services, servicesLoading, servicesError }) {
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

  // Re-registered as the records arrive: a section's height is what decides
  // where the scroll is allowed to settle, and that is not known until the
  // carousel, the bays and the work have something in them.
  useSectionSnap(true, [hero.length, featured.length, services.length]);

  return (
    <div className="animate-rise">
      <Carousel projects={hero} loading={loading} onOpen={(slug) => go('/projects/' + slug)} onNavigate={go} />
      <ServicesSection services={services} loading={servicesLoading} error={servicesError} />
      <ShowcaseSection projects={featured} loading={loading} error={error} />
      <GallerySection projects={projects} loading={loading} />
      <SkillsSection published={published} />
      <AboutSection />
      <ClientsMarquee projects={projects} loading={loading} error={error} />
    </div>
  );
}

/* -------------------------------------------------------------- portfolio */

function PortfolioView() {
  const { data, error, loading, reload } = useApi('/projects?limit=60');
  const projects = data?.items ?? [];
  const [params, setParams] = useSearchParams();

  // The chosen discipline lives in the URL rather than in component state, so
  // the navigation menu can link straight to one, and the choice survives a
  // refresh, the back button and a shared link.
  const filter = params.get('discipline') ?? 'All';
  const setFilter = (next) => setParams(next === 'All' ? {} : { discipline: next }, { replace: true });

  // The chips come from the disciplines actually present, so they never offer a
  // category with nothing behind it. A discipline named in the URL is honoured
  // even when nothing matches it, and the page says so rather than silently
  // showing everything.
  const categories = useMemo(
    () => ['All', ...[...new Set(projects.map((p) => p.discipline).filter(Boolean))].sort()],
    [projects],
  );
  const shown = filter === 'All' ? projects : projects.filter((p) => p.discipline === filter);

  const ratios = ['aspect-[4/5]', 'aspect-[4/3]', 'aspect-[3/4]'];

  // What stands behind the title, and what changes when a chip is pressed: the
  // cover of the first project in whatever is on screen. Taken from the shown
  // list rather than from a table of one image per discipline, so a discipline
  // added in the dashboard arrives with a picture already, and pressing All
  // goes back to the newest work rather than to a stand-in.
  //
  // It holds its last good value while a filter with no photograph is chosen,
  // which is steadier than the banner emptying under the heading.
  const banner = useMemo(
    () => shown.find((p) => p.coverImage)?.coverImage || projects.find((p) => p.coverImage)?.coverImage || '',
    [shown, projects],
  );

  return (
    <div className="animate-rise">
      {/* The title sits on the work rather than above it. The photograph is
          full bleed and the heading rides over it, so the page opens on the
          discipline being looked at.

          Ink is cream over a velvet scrim rather than the page's velvet: a
          cover can be any photograph, and only a scrim of our own guarantees
          the contrast. */}
      <header className="relative isolate">
        <div className="absolute inset-0 -z-10 bg-luxury-velvet">
          {banner && (
            <img
              key={banner}
              src={banner}
              alt=""
              loading="eager"
              decoding="async"
              className="h-full w-full animate-fade object-cover object-center opacity-60"
            />
          )}
          <span
            aria-hidden="true"
            className="absolute inset-0 bg-linear-to-t from-luxury-velvet via-luxury-velvet/55 to-luxury-velvet/35"
          />
        </div>

        <div className={`${GUTTER} flex min-h-[52svh] flex-col justify-end pb-12 pt-36 lg:min-h-[58svh] lg:pt-44`}>
          <h1 className={`${T.d1} max-w-[18ch] text-luxury-cream`}>Built work, plate by plate.</h1>

          {categories.length > 1 && (
            <div className="mt-12 flex flex-wrap items-center gap-x-10 gap-y-4">
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setFilter(c)}
                  aria-pressed={filter === c}
                  className={FILTER_ON_PLATE}
                >
                  {c}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      <div className={`${GUTTER} pt-16 lg:pt-20`}>

      <div>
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

function ExpertiseView({ services, loading, error }) {
  // The headline counts what is actually published, so adding a fourth bay in
  // the dashboard cannot leave the page claiming there are three.
  const heading = services.length === 1
    ? 'One bay of capability.'
    : `${COUNT_WORDS[services.length] ?? 'Our'} bays of capability.`;

  return (
    <div className="animate-rise pt-28 lg:pt-36">
      <div className={GUTTER}>
        <h1 className={`${T.d1} max-w-[20ch]`}>{heading}</h1>
        <p className={`${SOFT} ${T.lede} mt-14 max-w-[56ch]`}>
          Read this the way you would read a catalog. Each bay is a body of work we carry ourselves,
          with our own supervisors on the floor.
        </p>

        {(loading || error || services.length === 0) && (
          <div className="mt-14">
            {loading && <Loading label="Loading the bays" />}
            {error && <Failed error={error} />}
            {!loading && !error && services.length === 0 && (
              <Empty>Nothing published yet. Add a bay in the dashboard and it appears here.</Empty>
            )}
          </div>
        )}
      </div>

      <div className="mt-20 lg:mt-28">
        {services.map((bay, i) => {
          const n = bayNumber(i);
          const lines = Array.isArray(bay.lines) ? bay.lines : [];
          return (
            // The id is what the navigation menu's Expertise entries land on.
            // scroll-mt clears the floating pill when the browser handles the
            // jump itself, before Lenis has loaded.
            <section
              key={bay.id}
              id={`bay-${n}`}
              className={`scroll-mt-32 ${SECTION} ${i % 2 === 0 ? 'bg-luxury-creamSoft' : 'bg-luxury-cream'}`}
            >
              <div className={`grid gap-12 lg:gap-20 ${i % 2 === 1 ? 'lg:grid-cols-[0.85fr_1.15fr]' : 'lg:grid-cols-[1.15fr_0.85fr]'}`}>
                <div className={i % 2 === 1 ? 'lg:order-2' : ''}>
                  <div className="flex items-baseline gap-6">
                    <span className={`${T.d3} ${SOFT}`}>{n}</span>
                    <h2 className={T.d2}>{tx(bay.title)}</h2>
                  </div>
                  <p className={`${MID} ${T.lede} mt-12 max-w-[54ch]`}>{tx(bay.body)}</p>
                  {lines.length > 0 && (
                    <ul className="mt-12 grid gap-x-10 gap-y-3 sm:grid-cols-2">
                      {lines.map((line) => (
                        <li key={line} className={`${SOFT} border-b border-luxury-linen pb-3 text-[0.9375rem]`}>{tx(line)}</li>
                      ))}
                    </ul>
                  )}
                  {bay.material && (
                    <p className={`${MID} mt-10 max-w-[48ch] font-serif text-[1.25rem] font-light italic leading-[1.5]`}>{tx(bay.material)}</p>
                  )}
                </div>
                <div className={i % 2 === 1 ? 'lg:order-1' : ''}>
                  <div className="border border-luxury-linen bg-luxury-cream p-2">
                    <Plate src={bay.image || STOCK.bays[n]} label={tx(bay.title)} sublabel={`Bay ${n}`} tone={i} ratio="aspect-[4/3]" />
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ about */

function AboutView() {
  const { data, error, loading } = useApi('/documents?limit=20');
  const documents = data?.items ?? [];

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

      {/* Downloads. Records, so the practice can replace the brochure without a
          deploy. The size is stated before the link is followed, because a
          brochure is a large thing to start by accident on a phone. */}
      <section className="mt-24 border-t border-luxury-linen pt-12 lg:mt-32" aria-labelledby="downloads">
        <Meta id="downloads" className={SOFT}>Downloads</Meta>

        {loading && <div className="mt-8"><Loading label="Loading the downloads" /></div>}
        {error && <div className="mt-8"><Failed error={error} /></div>}
        {!loading && !error && documents.length === 0 && (
          <div className="mt-8"><Empty>Nothing to download yet.</Empty></div>
        )}

        {documents.length > 0 && (
          <ul className="mt-8 border-t border-luxury-linen">
            {documents.map((d) => (
              <li key={d.id}>
                <a
                  href={d.file}
                  download
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 border-b border-luxury-linen py-6"
                >
                  <span className={T.d4}><span className={TLINK}>{tx(d.title)}</span></span>
                  <span className={`${T.meta} ${SOFT} shrink-0`}>
                    {['PDF', formatBytes(d.size)].filter(Boolean).join('. ')}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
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
  // `secondary` keeps a page out of the navigation pill without orphaning it:
  // both are still listed in the footer. Out by request.
  { to: '/journal', label: 'Journal', secondary: true },
  { to: '/careers', label: 'Careers', secondary: true },
  { to: '/contact', label: 'Contact' },
];

/* The disciplines are the schema's own Discipline enum, so the menu can never
   offer a category a project could not be filed under. There is deliberately no
   Commercial: Workplace and Retail are what the schema calls that work. */
const DISCIPLINES = ['Residential', 'Hospitality', 'Workplace', 'Retail'];

/* What the pill carries. Home is in it because there is no header bar and so no
   wordmark to click: without it an inner page has no way back to the front.
   Journal stays out, reached from the footer and the home page's own section.

   Portfolio and Expertise carry menus. A discipline is a query on the portfolio
   rather than a route of its own, so the filter is shareable and survives a
   refresh; a bay is an anchor on the expertise page. */
const PILL_NAV = [
  { to: '/', label: 'Home' },
  {
    to: '/projects',
    label: 'Portfolio',
    children: DISCIPLINES.map((d) => ({
      to: `/projects?discipline=${d}`,
      label: d,
      discipline: d,
      image: STOCK.disciplines[d],
    })),
  },
  // Expertise carries a menu too, but its children are the published bays, so
  // they are attached at render time from what the dashboard holds.
  { to: '/expertise', label: 'Expertise' },
  ...NAV.filter((v) => !v.secondary && v.to !== '/projects' && v.to !== '/expertise'),
];

/**
 * The practice's mark, from logo/Icon/Logo Trace-03.svg.
 *
 * Inline rather than an <img>, so it takes the ink around it through
 * currentColor: the pill goes transparent at rest over whatever the hero is
 * showing, and a flat file could not follow that. It also saves a request for
 * something smaller than its own headers.
 *
 * The supplied artwork is drawn on a 444 x 276 canvas with the mark occupying
 * the middle third, so the viewBox here is cropped to the paths' own bounds
 * and the glyph fills the space it is given. The 26 MB PNG beside it is the
 * same artwork at print size; at 20 px on a page this is the same picture for
 * a thousandth of the weight.
 *
 * currentColor rather than a fill, so the colour stays with the caller: the
 * pill asks for the brand cyan, and anywhere the mark has to sit on velvet it
 * can ask for cream instead without a second copy of the paths.
 */
function LogoMark({ className = '' }) {
  return (
    <svg viewBox="130 67 172 145" className={className} fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M130.21,67.7h34.04c0,0,22.43,1,22.43,19.22v27.54c0,0-1.3,15.13-19.77,18.43c-18.92,0-36.79,0-36.79,0S130.01,67.9,130.21,67.7z" />
      <path d="M130.11,147.51h34.04c0,0,22.43,0.98,22.43,18.78v26.92c0,0-1.3,14.78-19.77,18.01c-18.92,0-36.69,0-36.69,0S129.91,147.7,130.11,147.51z" />
      <path d="M301.91,67.7v65.48h-75.69V91.03c0,0-1.7-19.02,21.73-23.13L301.91,67.7z" />
      <path d="M301.91,211.47v-63.95h-75.69v41.17c0,0-1.7,18.58,21.73,22.59L301.91,211.47z" />
      <path d="M194.63,67.6h23.88c0,0-6.01,6.21-7.01,16.82c-0.1,41.55,0,108.93,0,108.93s0.4,10.41,6.51,17.82c-23.43,0.2-23.43,0.2-23.43,0.2s6.71-8.81,6.91-17.62c0.2-8.81,0-28.23,0-28.23s-0.3-14.72-14.42-25.23c0,0,12.31-7.01,14.32-23.83c0.1-21.33,0.1-32.04,0.1-32.04S201.34,76.71,194.63,67.6z" />
    </svg>
  );
}

const PILL_LABEL =
  'font-sans text-[11px] font-medium uppercase tracking-[0.18em] whitespace-nowrap [text-shadow:0_1px_0_rgba(255,253,248,0.95)]';

// A menu card's name wraps, so it drops the pill's whitespace-nowrap.
const PILL_CARD_LABEL = 'font-sans text-[10px] font-medium uppercase leading-[1.5] tracking-[0.16em]';

// The collapsed label stands on the page with nothing behind it, and on the
// home page that page is the hero photograph: its cream scrim covers the
// bottom of the frame, not the top, where the pill floats. A cream halo rather
// than the open pill's 1px emboss, so velvet type keeps an edge whatever the
// photograph underneath is doing.
// Semibold, where the pill's own links are medium. The collapsed label stands
// on the page with no ground behind it, so it carries weight the open pill
// gets from its material instead. 600 is requested in index.html; without
// that the browser would synthesise it and thicken the letterforms unevenly.
const PILL_LABEL_BARE =
  'font-sans text-[11px] font-semibold uppercase tracking-[0.18em] whitespace-nowrap [text-shadow:0_0_14px_rgba(255,253,248,0.95),0_0_5px_rgba(255,253,248,0.9),0_1px_0_rgba(255,253,248,0.95)]';

/**
 * The navigation pill. It floats centred over the page with no bar behind it:
 * collapsed it is the page's name and nothing else, the lozenge itself having
 * gone, and it materialises into the full set of links on hover, on keyboard
 * focus, or on a tap.
 *
 * Adapted from a chrome-and-black-shadow original into this palette. The
 * gradient runs cream into travertine, the speculars are warm rather than
 * white, and the drop shadow is tinted velvet. The expansion is a CSS width
 * transition on a slight overshoot curve rather than a spring library, so the
 * site keeps Lenis as its only motion dependency.
 *
 * The links stay in the DOM while it is collapsed, merely transparent, so the
 * first Tab lands on one and opens the pill through the focus handler. Touch
 * screens cannot hover, so a tap opens it and a tap anywhere else closes it.
 */
function PillNav({ pathname, services }) {
  const [open, setOpen] = useState(false);
  // Which parent's menu is showing. One at a time, and only while the pill
  // itself is open.
  const [menu, setMenu] = useState(null);
  const [params] = useSearchParams();
  const navRef = useRef(null);
  const closeTimer = useRef(null);

  // One request for the whole session: the pill is mounted once, outside the
  // view that remounts on navigation. It gives each discipline card the cover
  // of a real project and a count of the work behind it; the stock stand-ins
  // cover the moment before it arrives, and any discipline without a
  // photograph of its own.
  const { data: projectData } = useApi('/projects?limit=60');
  const byDiscipline = useMemo(() => {
    const out = {};
    for (const p of projectData?.items ?? []) {
      if (!p.discipline) continue;
      const entry = out[p.discipline] ?? (out[p.discipline] = { count: 0, image: '' });
      entry.count += 1;
      if (!entry.image && p.coverImage) entry.image = p.coverImage;
    }
    return out;
  }, [projectData]);

  // The Expertise menu is whatever the dashboard publishes, numbered by
  // position. Without any bays the item keeps its link and drops the menu,
  // rather than opening an empty panel.
  const items = useMemo(
    () => PILL_NAV.map((v) => (v.to !== '/expertise' ? v : {
      ...v,
      children: services.length
        ? services.map((s, i) => ({
          to: `/expertise#bay-${bayNumber(i)}`,
          label: tx(s.title),
          meta: `Bay ${bayNumber(i)}`,
          image: s.image || STOCK.bays[bayNumber(i)],
        }))
        : undefined,
    })),
    [services],
  );

  const discipline = params.get('discipline');
  const isCurrent = (to) => (to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`));
  const active = items.find((v) => isCurrent(v.to)) ?? items[0];
  // On the portfolio a chosen discipline answers "where am I" more precisely
  // than the section's own name does.
  const activeLabel = pathname === '/projects' && discipline ? discipline : active.label;
  const openMenu = items.find((v) => v.to === menu && v.children?.length);

  const cancelClose = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }, []);

  const closeAll = useCallback(() => { setOpen(false); setMenu(null); }, []);

  const openNow = () => { cancelClose(); setOpen(true); };
  // A grace period, so the pointer can cross the pill's edge on its way to an
  // item, or down into the menu, without the whole thing shutting underneath.
  const closeSoon = () => { cancelClose(); closeTimer.current = setTimeout(closeAll, 450); };

  useEffect(() => cancelClose, [cancelClose]);

  // Arriving at the page it points at should leave it closed.
  useEffect(() => { closeAll(); }, [pathname, closeAll]);

  // Touch has no pointer to move away, so a tap elsewhere closes it. Escape
  // does the same for the keyboard.
  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => { if (!navRef.current?.contains(e.target)) closeAll(); };
    const onKeyDown = (e) => { if (e.key === 'Escape') closeAll(); };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, closeAll]);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-5 z-40 flex justify-center px-4 sm:top-6">
      {/* The menu sits inside the nav but outside the pill: the pill clips its
          own contents while it grows, which would cut a dropdown off. The gap
          between them is inside the nav's box, so crossing it keeps the hover. */}
      <nav
        ref={navRef}
        data-nav="pill"
        aria-label="Primary"
        onMouseEnter={openNow}
        onMouseLeave={closeSoon}
        onFocusCapture={openNow}
        onBlurCapture={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) closeAll(); }}
        onClick={() => { if (!open) setOpen(true); }}
        className="pointer-events-auto flex flex-col items-center"
      >
        <div
          className={`relative isolate min-h-14 overflow-hidden border transition-[width,max-height,border-radius,box-shadow,border-color,backdrop-filter] duration-[550ms] ease-[cubic-bezier(0.34,1.3,0.64,1)] ${
            open
              ? 'w-[min(86vw,320px)] max-h-96 rounded-[28px] backdrop-blur-md border-luxury-linen/70 shadow-[0_2px_4px_rgba(28,26,23,0.05),0_10px_22px_rgba(28,26,23,0.09),0_22px_44px_rgba(28,26,23,0.07)] sm:w-[min(94vw,548px)] sm:max-h-14 sm:rounded-full'
              : 'w-[200px] max-h-14 rounded-full border-luxury-linen/25 shadow-none backdrop-blur-sm [@media(prefers-reduced-transparency:reduce)]:border-luxury-linen/45 [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-md'
          }`}
        >
          {/* Material: the cream ground, a lit top edge, one warm specular that
              stretches as the pill opens, and the ground falling away beneath.
              All of it inert, and all of it on one opacity: at rest it is
              down to a third, so the page reads straight through the pill and
              only a faint ground and a light frost mark where it is, and it
              fills in as the pill opens. The border and the blur move with it,
              so the object thickens as one thing rather than in pieces. A
              reader who has asked for reduced transparency keeps the solid
              pill throughout. */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-[550ms] ease-out [@media(prefers-reduced-transparency:reduce)]:opacity-100 ${
              open ? 'opacity-100' : 'opacity-30'
            }`}
          >
            <span className="absolute inset-0 rounded-[inherit] bg-[linear-gradient(135deg,#FDFBF7_0%,#F8F3EA_28%,#F1EADB_55%,#EAE2D0_80%,#E6DEC9_100%)]" />
            <span className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(255,253,248,0.9)_12%,rgba(255,253,248,1)_50%,rgba(255,253,248,0.9)_88%,transparent)]" />
            <span className="absolute inset-x-0 top-0 h-[55%] rounded-[inherit] bg-[linear-gradient(180deg,rgba(255,253,248,0.55)_0%,rgba(255,253,248,0.18)_45%,transparent_100%)]" />
            <span className="absolute inset-0 rounded-[inherit] bg-[linear-gradient(135deg,rgba(255,253,248,0.45)_0%,rgba(255,253,248,0.10)_38%,transparent_66%)]" />
            <span
              className={`absolute top-[15%] h-3.5 -rotate-12 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,253,248,0.8)_0%,rgba(255,253,248,0.3)_45%,transparent_72%)] blur-[4px] transition-all duration-500 ${open ? 'left-[16%] w-32' : 'left-[14%] w-14'}`}
            />
            <span className="absolute inset-x-0 bottom-0 h-1/2 rounded-[inherit] bg-[linear-gradient(0deg,rgba(28,26,23,0.10)_0%,rgba(28,26,23,0.04)_35%,transparent_100%)]" />
            <span className="absolute inset-0 rounded-[inherit] shadow-[inset_0_1px_0_rgba(255,253,248,0.95),inset_0_-2px_6px_rgba(28,26,23,0.07),inset_0_0_0_1px_rgba(28,26,23,0.04)]" />
          </span>

          {/* Collapsed: the page you are on, swapped through a blur when the
              route changes. Decorative, because the links below carry the
              accessible navigation whether or not they are visible. */}
          {/* The mark, in the brand's own cyan: the one colour on the site
              that is not from the luxury palette.

              Its own layer, on the left, and outside everything that fades.
              It used to sit beside the collapsed page name, which meant it
              went with it when the pill opened; the practice's mark is the
              one thing in here that belongs to the pill rather than to a
              state of it, so it stays put through both.

              Pinned to the top fourteen rather than to the whole box, because
              on a phone the open pill grows downward into a card and the mark
              belongs on its header line, not centred down the side of it.

              The halo is heavier than the label's: cyan on a pale photograph
              has less contrast to lose than velvet does, and at rest the pill
              has no ground of its own to sit the mark on. */}
          <span aria-hidden="true" className="pointer-events-none absolute left-5 top-0 flex h-14 items-center">
            <LogoMark className="h-[18px] w-[21px] shrink-0 text-brand [filter:drop-shadow(0_0_3px_rgba(255,253,248,1))_drop-shadow(0_0_12px_rgba(255,253,248,0.95))_drop-shadow(0_1px_0_rgba(255,253,248,0.9))]" />
          </span>

          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 top-0 grid h-14 place-items-center transition-opacity duration-300 ${open ? 'opacity-0' : 'opacity-100'}`}
          >
            <span key={activeLabel} className={`${PILL_LABEL_BARE} animate-label-in text-luxury-velvet`}>{activeLabel}</span>
          </span>

          <ul
            // The items are centred as a group rather than distributed: spacing
            // them apart pushes all the leftover width between them, which is
            // what opened gaps once there were five of them rather than six.
            // (Naming the other utility here would be enough for Tailwind's
            // scanner to emit it, comment or not.)
            // pt-14 on a phone and pl-10 on a wider screen: the mark holds
            // the top left of the box in both, and neither the stacked items
            // nor the row may run underneath it.
            className={`relative z-10 flex flex-col gap-1 p-2 pt-14 transition-opacity duration-300 sm:h-14 sm:flex-row sm:items-center sm:justify-center sm:gap-0 sm:p-0 sm:pl-10 sm:pr-2 ${
              open ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
          >
            {items.map((v, i) => (
              <li
                key={v.to}
                style={{ '--i': i }}
                onMouseEnter={() => setMenu(v.children ? v.to : null)}
                className={`flex items-center justify-between sm:justify-center ${
                  open ? 'animate-pill-item [animation-delay:calc(var(--i)_*_55ms)]' : ''
                }`}
              >
                <NavLink
                  to={v.to}
                  end={v.to === '/'}
                  onClick={closeAll}
                  onFocus={() => setMenu(v.children ? v.to : null)}
                  className={`${PILL_LABEL} block rounded-full px-3.5 py-3 text-center text-luxury-velvet/55 transition-colors duration-200 hover:text-luxury-velvet focus-visible:text-luxury-velvet aria-[current=page]:text-luxury-velvet sm:py-2`}
                >
                  {v.label}
                </NavLink>

                {/* Only where there is no hover to open the menu with. On a
                    pointer device the parent opens it on hover or on focus. */}
                {v.children && (
                  <button
                    type="button"
                    aria-expanded={menu === v.to}
                    aria-label={`${v.label} menu`}
                    onClick={(e) => { e.stopPropagation(); setMenu(menu === v.to ? null : v.to); }}
                    className="grid h-9 w-8 shrink-0 place-items-center text-luxury-velvet/55 transition-colors duration-200 hover:text-luxury-velvet sm:hidden"
                  >
                    <ChevronDown
                      size={13}
                      strokeWidth={STROKE}
                      aria-hidden="true"
                      className={`transition-transform duration-300 ${menu === v.to ? 'rotate-180' : ''}`}
                    />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>

        {/* One panel, reused. On a pointer device it is a wide dropdown holding
            every card in a single row, sized to how many there are. On a phone,
            where that row would leave four thumbnails 70px wide, the cards
            stack as rows with a thumbnail and the panel scrolls if it must. */}
        {open && openMenu && (
          <ul
            data-lenis-prevent=""
            className={`mt-2 grid max-h-[46vh] w-[min(86vw,320px)] animate-label-in grid-cols-1 gap-1.5 overflow-y-auto rounded-[20px] border border-luxury-linen/70 bg-[linear-gradient(135deg,#FDFBF7_0%,#F6F1E7_55%,#EDE5D4_100%)] p-2 shadow-[0_10px_24px_rgba(28,26,23,0.10),0_20px_40px_rgba(28,26,23,0.07)] sm:max-h-none sm:gap-3 sm:overflow-visible sm:rounded-[26px] sm:p-3 ${
              openMenu.children.length >= 4
                ? 'sm:w-[min(94vw,900px)] sm:grid-cols-4'
                : 'sm:w-[min(94vw,720px)] sm:grid-cols-3'
            }`}
          >
            {openMenu.children.map((c, i) => {
              const found = c.discipline ? byDiscipline[c.discipline] : null;
              const image = thumb(found?.image || c.image);
              const meta = c.meta ?? (found?.count ? `${found.count} ${found.count === 1 ? 'project' : 'projects'}` : null);

              return (
                <li key={c.to} style={{ '--i': i }} className="animate-pill-item [animation-delay:calc(var(--i)_*_45ms)]">
                  <Link
                    to={c.to}
                    onClick={closeAll}
                    aria-current={c.discipline && c.discipline === discipline && pathname === '/projects' ? 'page' : undefined}
                    className="group flex items-center gap-3 rounded-[16px] border border-luxury-linen/50 bg-luxury-cream/60 p-1.5 transition-colors duration-200 hover:border-luxury-linen hover:bg-luxury-cream focus-visible:bg-luxury-cream aria-[current=page]:border-luxury-velvet/30 aria-[current=page]:bg-luxury-cream sm:block sm:rounded-[20px] sm:p-2"
                  >
                    <span className="relative block aspect-[4/3] w-16 shrink-0 overflow-hidden rounded-[11px] bg-luxury-creamSoft sm:w-full sm:rounded-[14px]">
                      {image && (
                        <img
                          src={image}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-[900ms] ease-[cubic-bezier(0.25,1,0.5,1)] group-hover:scale-105"
                        />
                      )}
                    </span>

                    <span className="block min-w-0 px-1 pb-0.5 sm:mt-3 sm:px-1.5 sm:pb-1">
                      <span className={`${PILL_CARD_LABEL} block text-luxury-velvet/80 transition-colors duration-200 group-hover:text-luxury-velvet group-aria-[current=page]:text-luxury-velvet sm:text-[11px]`}>
                        {c.label}
                      </span>
                      {meta && (
                        <span className="mt-1 block font-sans text-[9px] uppercase tracking-[0.2em] text-luxury-velvet/45 sm:mt-1.5 sm:text-[10px]">
                          {meta}
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </nav>
    </div>
  );
}

/* A block that arrives as it is scrolled to.
 *
 * The reference does this with motion's whileInView. That would be a third
 * animation library in the bundle for one effect, so it is an IntersectionObserver
 * and the keyframe in the Tailwind config instead, which is the same blur, the
 * same 8px and the same 800ms.
 *
 * The animation is attached from the first render and held paused, rather than
 * added once the block is seen. Adding the class later means a frame rendered
 * at full opacity before the animation's first frame hides it again, which
 * reads as a flicker.
 *
 * Nothing special is needed for reduced motion: the global rule in index.css
 * collapses the duration, so the block simply appears when its turn comes. */
function Reveal({ delay = 0, className = '', children }) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return undefined;
    // No observer, no held-back content: show it rather than hide it forever.
    if (typeof IntersectionObserver === 'undefined') { setSeen(true); return undefined; }

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) { setSeen(true); io.disconnect(); }
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);

  return (
    <div
      ref={ref}
      style={{ animationDelay: `${delay}ms` }}
      className={`animate-reveal ${seen ? '' : '[animation-play-state:paused]'} ${className}`}
    >
      {children}
    </div>
  );
}

const FOOTER_LINK = `${TLINK} ${MID} inline-flex w-fit items-center gap-2 text-[0.9375rem]`;

function Footer() {
  const columns = [
    {
      title: 'Pages',
      links: NAV.map((v) => ({ label: v.label, to: v.to })),
    },
    {
      title: 'Contact',
      links: [
        { label: CONTACT.email, href: `mailto:${CONTACT.email}`, Icon: Mail },
        { label: CONTACT.phoneDisplay, href: `tel:${CONTACT.phoneHref}`, Icon: Phone },
        { label: CONTACT.landline, href: `tel:${CONTACT.landline.replace(/\s/g, '')}`, Icon: Phone },
      ],
    },
    {
      title: 'Elsewhere',
      links: [
        { label: 'WhatsApp', href: WHATSAPP_HREF, external: true, Icon: MessageCircle },
        { label: CONTACT.instagramHandle, href: CONTACT.instagram, external: true },
      ],
    },
  ];

  return (
    <footer className="border-t border-luxury-linen bg-luxury-creamSoft px-section py-20">
      <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.9fr_0.9fr_0.9fr] lg:gap-16">
        <Reveal>
          <p className={T.d3}>Bhanu Enterprise</p>
          <address className={`${SOFT} mt-5 flex max-w-[30ch] gap-3 text-[0.9375rem] not-italic leading-[1.7]`}>
            <MapPin size={15} strokeWidth={STROKE} aria-hidden="true" className="mt-[0.45em] shrink-0" />
            <span>{CONTACT.office}</span>
          </address>
        </Reveal>

        {columns.map((column, i) => (
          <Reveal key={column.title} delay={(i + 1) * 110}>
            <Meta className={SOFT}>{column.title}</Meta>
            <ul className="mt-5 grid gap-2.5">
              {column.links.map((link) => (
                <li key={link.label}>
                  {link.to ? (
                    <Link to={link.to} className={FOOTER_LINK}>{link.label}</Link>
                  ) : (
                    <a
                      href={link.href}
                      {...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                      className={FOOTER_LINK}
                    >
                      {link.Icon && <link.Icon size={14} strokeWidth={STROKE} aria-hidden="true" className="shrink-0" />}
                      {link.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </Reveal>
        ))}
      </div>

      <Reveal delay={480} className="mt-20 flex flex-col gap-3 border-t border-luxury-linen pt-8 sm:flex-row sm:items-center sm:justify-between">
        <Meta className={SOFT}>Structural execution and contracting</Meta>
        <Meta className={SOFT}>Estd. {CONTACT.established}</Meta>
      </Reveal>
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
  const hash = location.hash;
  const isHome = path === '/';

  useSmoothScroll();

  // The way in: the wordmark over the whole screen, pushed through to enter.
  //
  // It is an overlay that holds the page still underneath, so once it is done
  // it unmounts and leaves nothing above the landing page: the reader arrives
  // at the top of the site rather than part way down it.
  //
  // Only on a first arrival at the home page, and only in this tab. Not to
  // ration it, but because it is a door: coming back to the home page from
  // About is not arriving at the site, and being shown the door again on the
  // way through the house would be absurd. The flag is written when the
  // gesture completes and when any other route is opened.
  //
  // Decided on the first render rather than in an effect, so the hero is never
  // painted and then covered.
  const [entered, setEntered] = useState(() => {
    if (typeof window === 'undefined') return true;
    if (prefersReducedMotion()) return true;
    try {
      return window.sessionStorage.getItem('bhm.entered') === '1';
    } catch {
      // Private browsing can throw on access alone. Showing the door twice is
      // a smaller fault than a page that does not render.
      return false;
    }
  });

  const markEntered = useCallback(() => {
    setEntered(true);
    try { window.sessionStorage.setItem('bhm.entered', '1'); } catch { /* not worth failing over */ }
  }, []);

  // Opening any other route is its own way in, so the door is not shown after.
  useEffect(() => {
    if (path !== '/' && !entered) markEntered();
  }, [path, entered, markEntered]);

  const intro = path === '/' && !entered;

  // Loaded the way every other heavy piece here is, so it stays out of the
  // main bundle and out of the server render: an intro in the SSR output is a
  // screen of markup to scroll past before the page has decided to show it.
  const [IntroReveal, setIntroReveal] = useState(null);
  useEffect(() => {
    if (!intro || IntroReveal) return undefined;
    let alive = true;
    import('../components/intro/IntroReveal.jsx')
      .then((m) => { if (alive) setIntroReveal(() => m.default); })
      // Without the chunk the page opens on the hero, which is where it opened
      // before any of this existed.
      .catch(() => {});
    return () => { alive = false; };
  }, [intro, IntroReveal]);

  // One fetch for the bays, shared by the three places that render them: the
  // home page's services section, the expertise page, and the pill's Expertise
  // menu. Fetching it here rather than in each of them keeps it to one request.
  const { data: serviceData, error: servicesError, loading: servicesLoading } = useApi('/services?limit=20');
  const services = serviceData?.items ?? [];

  const go = useCallback((to) => {
    if (to === path) return;
    navigate(to);
  }, [navigate, path]);

  // A route change leaves the reader wherever they were scrolled, which reads
  // as a bug, and leaves focus in the old view for keyboard users. A hash is
  // the exception: it names where to land, so honour it instead of the top.
  useEffect(() => {
    if (hash) scrollToHash(hash);
    else scrollToTop();
    window.requestAnimationFrame(() => mainRef.current?.focus({ preventScroll: true }));
  }, [path, hash]);

  let view;
  if (isHome) view = <HomeView go={go} services={services} servicesLoading={servicesLoading} servicesError={servicesError} />;
  else if (path === '/projects') view = <PortfolioView />;
  else if (path.startsWith('/projects/')) view = <ProjectDetailView slug={slug} />;
  else if (path === '/expertise') view = <ExpertiseView services={services} loading={servicesLoading} error={servicesError} />;
  else if (path === '/about') view = <AboutView />;
  else if (path === '/journal') view = <JournalView />;
  else if (path.startsWith('/journal/')) view = <JournalPostView slug={slug} />;
  else if (path === '/careers') view = <CareersView />;
  else if (path.startsWith('/careers/')) view = <JobDetailView slug={slug} />;
  else view = <ContactView />;

  return (
    <div id="bhm-root" className="min-h-dvh bg-luxury-cream font-sans font-light text-luxury-velvet">
      {intro && IntroReveal && <IntroReveal onDone={markEntered} />}
      <PillNav pathname={path} services={services} />
      {/* key remounts on route change so the mount fade runs each time. There is
          no header bar to clear: the pill floats over the page, and each view's
          own top padding already starts below it. */}
      <main ref={mainRef} tabIndex={-1} key={path} className={`outline-none ${isHome ? '' : 'pb-32'}`}>
        {view}
      </main>
      <Footer />
    </div>
  );
}
