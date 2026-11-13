/**
 * Bhanu Enterprise - the public site.
 *
 * DESIGN READ
 * Architectural-editorial portfolio for a structural execution firm addressing
 * high-end architects. Gallery whitespace, a warm cream ground, Magreb
 * throughout, display and text alike. Styled entirely with Tailwind utilities; the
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
 * SHAPE    Radius 0, except the gallery's dock and its thumbnails.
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
import { Link, NavLink, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronDown, MapPin, MessageCircle, Plus } from 'lucide-react';

import { api } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';
import { CONTACT, applicationGmailHref, enquiryGmailHref, WHATSAPP_HREF } from '../lib/contact.js';
import { formatBytes } from '../lib/format.js';
import { prefersReducedMotion, scrollToHash, scrollToTop, useScrollLock, useSectionSnap, useSmoothScroll } from '../lib/motion.js';

const STROKE = 1.5;

/** How long a hero slide holds before the next one comes up. */
const CAROUSEL_MS = 6200;

/* ------------------------------------------------------------------ styles */

/* The site's Tailwind vocabulary, named once so every view shares one type
   scale. Each value is a complete literal string, so Tailwind's scanner sees
   every class. */

// px-section is the 8vw token from tailwind.config.js; from md the gutter is the header's 2vw, so every page's copy stands on the logo's left edge.
// Vertical rhythm is 8vw too, with a 5rem floor: 8vw of a phone is barely 30px.
const GUTTER = 'px-section md:px-[2vw]';

// A home section fills the screen and centres what it holds. Its top padding
// carries the fixed header's height (--nav-h, index.css) as well, so the
// section is a full screen behind the bar but its content starts below it.
// min-height rather than height: a section with more in it than fits simply grows and scrolls
// through normally, instead of trapping the reader or cutting the bottom off.
// `data-snap` marks it as somewhere the scroll may settle (lib/motion.js).
//
// The vertical padding is lighter than a document section's on purpose. The
// screen height is already doing that work, and 8vw on top of it spent a
// seventh of the viewport before the heading had even started.
const SECTION_FULL = 'px-section pt-[calc(var(--nav-h)+max(2.5rem,4vw))] pb-[max(2.5rem,4vw)] flex min-h-svh flex-col justify-center';

const T = {
  d1: 'font-serif font-normal text-[clamp(2.6rem,6vw,5rem)] leading-[1.02] tracking-[-0.018em] text-balance',
  d2: 'font-serif font-normal text-[clamp(2.1rem,4.4vw,3.6rem)] leading-[1.06] tracking-[-0.015em] text-balance',
  d3: 'font-serif font-normal text-[clamp(1.5rem,2.6vw,2.2rem)] leading-[1.12] tracking-[-0.012em]',
  d4: 'font-serif font-normal text-[clamp(1.2rem,1.9vw,1.5rem)] leading-[1.18]',
  num: 'font-serif font-normal text-[clamp(3rem,7vw,5.5rem)] leading-[0.92] tracking-[-0.02em]',
  // Tracked-out sans for metadata and field labels. Never above a headline.
  meta: 'font-label text-[10px] font-medium uppercase tracking-[0.3em]',
  nav: 'font-label text-[11px] font-medium uppercase tracking-[0.16em]',
  body: 'text-[1.1875rem] leading-[1.75]',
  lede: 'text-[1.3125rem] leading-[1.75]',
};

// A home section's heading. Its own step between d3 and d2, because neither
// fits: on the home page the photographs carry the section, so the heading
// sits below a page title, but d3 is the size of a card title and read as one.
// Leading and tracking are interpolated between the two either side of it, so
// it still belongs to the scale. The measure stays with each heading, in ch,
// so every one keeps its own line breaks at any size.
//
// The home sections, the header bar and the footer narrow the 8vw page gutter
// to 2vw from md (`md:px-[2vw]` beside each `px-section`), so every heading,
// every section's content and the logo share one left edge. On a phone the
// gutter stays 8vw: 2vw of a phone is 8px.
const HOME_HEADING_TYPE =
  'font-serif font-normal text-[clamp(1.8rem,3.3vw,2.8rem)] leading-[1.1] tracking-[-0.014em] text-balance';

// Ink. /65 keeps small text above 4.5:1 on both creams.
const INK = 'text-luxury-velvet';
const MID = 'text-luxury-velvet/80';
const SOFT = 'text-luxury-velvet/65';

// A hairline under the text that withdraws on hover. `box-decoration-clone`
// gives each wrapped line its own rule.
const TLINK =
  'bg-[linear-gradient(currentColor,currentColor)] bg-[length:100%_1px] bg-[position:0_100%] bg-no-repeat pb-0.5 box-decoration-clone transition-[background-size] duration-[520ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[length:0%_1px] group-hover:bg-[length:0%_1px]';

// Every button is the deck's solid bronze rectangle (`.btn-pill` in
// index.css), set in Montserrat 500, title case: BTN_TYPE carries the type,
// so a button never takes T.nav's uppercase. BTN_OUTLINE and BTN_CTA are now
// the same button, kept as two names so the callers still read the same;
// BTN_SOLID is it as a form's submit, full width on a phone.
const BTN_TYPE = 'font-label text-[14px] font-medium tracking-[0.04em] whitespace-nowrap';
const BTN_OUTLINE = `btn-pill inline-flex items-center gap-3 px-7 py-3.5 ${BTN_TYPE}`;
const BTN_CTA = BTN_OUTLINE;
const BTN_SOLID =
  `btn-pill flex w-full items-center justify-between gap-12 px-8 py-4 ${BTN_TYPE} sm:w-fit`;

const FILTER = `${T.nav} border-b border-transparent pb-1 text-luxury-velvet/65 transition-colors duration-[380ms] hover:text-luxury-velvet aria-pressed:border-luxury-velvet aria-pressed:text-luxury-velvet`;


const BACK_LINK = `${T.nav} ${TLINK} ${MID} inline-flex items-center gap-2`;

const PROSE_P = `mb-6 last:mb-0 ${MID} ${T.lede}`;

const LB_CTL = `btn-pill ${BTN_TYPE} focus-visible:outline-luxury-cream`;

/* ----------------------------------------------------------------- helpers */

/** House style permits only the plain hyphen. Records are normalised on the
 *  way to the page; the stored value is never modified. */
const tx = (v) => String(v ?? '').replace(/[–—]/g, '-');

/* Plate fields, all in the palette. The hairlines take the ink colour through
   `bg-current`, so each field carries its own contrast. */
const TONES = [
  { field: 'bg-luxury-creamSoft', band: 'bg-luxury-travertine', ink: 'text-luxury-velvet' },
  { field: 'bg-luxury-deep', band: 'bg-luxury-cream/5', ink: 'text-luxury-cream' },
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
const UNSPLASH = 'images.unsplash.com';
// Quality 72 rather than the records' 80: a fifth lighter, and the difference
// does not survive the photographs being shown at screen size.
const sized = (src, w) => (src && src.includes(UNSPLASH)
  ? src.replace(/([?&])w=\d+/, `$1w=${w}`).replace(/([?&])q=\d+/, '$1q=72')
  : src);
const thumb = (src) => sized(src, 640);

/** The props for a photograph's <img>: a srcset of widths Unsplash renders on
 *  request, and `sizes` saying how wide the slot is, so the browser fetches
 *  what the screen needs rather than the 2000px the records ask for. Every
 *  photograph used to arrive at 2000px; the hero alone was megabytes. An
 *  uploaded image passes through as it is. */
const PHOTO_WIDTHS = [480, 828, 1280, 1920];
const fit = (src, sizes) => (src && src.includes(UNSPLASH)
  ? { src: sized(src, 1280), srcSet: PHOTO_WIDTHS.map((w) => `${sized(src, w)} ${w}w`).join(', '), sizes }
  : { src });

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
  // One per capability, keyed by its id, for the spine that opens on it.
  skills: {
    concrete: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1400&q=80',
    repair: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=1400&q=80',
    waterproofing: 'https://images.unsplash.com/photo-1632759145351-1d592919f522?auto=format&fit=crop&w=1400&q=80',
    metal: 'https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?auto=format&fit=crop&w=1400&q=80',
    stone: 'https://images.unsplash.com/photo-1588854337236-6889d631faa8?auto=format&fit=crop&w=1400&q=80',
    joinery: 'https://images.unsplash.com/photo-1611021061285-16c871740efa?auto=format&fit=crop&w=1400&q=80',
    coordination: 'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=1400&q=80',
    cost: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1400&q=80',
  },
  careers: 'https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=2000&q=80',
  // The practice's own photograph, from its brochure, not stock.
  about: '/work/duplex-penthouse-in-le-pepellion/06.jpg',
  // What a discipline's menu card shows until the real projects arrive, and
  // for any discipline that has none with a photograph of its own.
  disciplines: {
    Residential: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=640&q=80',
    Commercial: 'https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=640&q=80',
    Hospitality: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=640&q=80',
    Additional: 'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=640&q=80',
  },
};

/* The bays are records now, written in the dashboard (GET /api/services). A bay
   is numbered by where it sits in the published list rather than by anything
   stored, so deleting one renumbers the rest instead of leaving a gap. */
const bayNumber = (i) => String(i + 1).padStart(2, '0');

/** A bay's capability lines as one sentence: joined by commas, each after the
 *  first lowered at its start (unless it opens on an acronym, like RCC), with
 *  one full stop at the end. */
const asSentence = (lines) => `${lines
  .map((line, i) => {
    const t = tx(line).trim().replace(/[.;,]+$/, '');
    return i > 0 && /^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t;
  })
  .join(', ')}.`;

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

// The brochure's Skills and Tools page, cut to two lines.
const SKILLS_LEDE =
  'Large, time-bound civil works, backed by modern machinery and experienced engineers and supervisors.';

/* The brochure's Core Competencies and Software Proficiency, shown on the
   expertise page under the bays. Static brand copy, like SKILLS. */
const COMPETENCIES = [
  'Design and technical development',
  'Construction detailing and documentation',
  'RCC and structural works',
  'Hand sketching and presentation',
  'BOQ, estimation and cost management',
  'Project management',
  'Design development and execution',
  'Technical problem solving',
  'Site execution and multi-trade coordination',
  'Material and finish knowledge',
  'Design-to-execution expertise',
  'Client and architect collaboration',
];
const SOFTWARE = [
  { name: 'AutoCAD', use: 'Precision drafting' },
  { name: 'Autodesk 3ds Max', use: 'BIM modelling' },
  { name: 'SketchUp', use: 'Conceptual modelling' },
  { name: 'Adobe Creative', use: 'Graphics and layouts' },
];

/* -------------------------------------------------------------- primitives */

function Meta({ children, className = '' }) {
  return <span className={`${T.meta} ${className}`}>{children}</span>;
}
function Rule({ className = '' }) {
  return <span className={`block h-px w-full bg-luxury-linen ${className}`} />;
}
function Loading({ label }) {
  return <p className={`${SOFT} text-[1.1875rem]`} role="status">{label}</p>;
}
function Empty({ children }) {
  return <p className={`${SOFT} text-[1.1875rem]`}>{children}</p>;
}
function Failed({ error, onRetry }) {
  return (
    <div role="alert">
      <p className="text-[1.1875rem] text-danger">{error?.message ?? 'Something went wrong.'}</p>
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
          {...fit(src, large ? '100vw' : '(min-width: 1024px) 50vw, 100vw')}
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
function Field({ label, name, type = 'text', textarea = false, required = false, error, autoComplete, hint, rows = 3, grow = false }) {
  const id = useId();
  const errId = `${id}-err`;
  const hintId = `${id}-hint`;
  const shared = {
    id, name, required, autoComplete,
    'aria-invalid': error ? 'true' : undefined,
    'aria-describedby': [error ? errId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined,
    // velvet/50 keeps the underline at 3:1 against the cream, the minimum for
    // a field's visible boundary.
    className: `w-full border-0 border-b bg-transparent pb-3 pt-1 text-[1rem] font-normal ${INK} outline-none transition-colors duration-500 focus:border-luxury-velvet ${
      error ? 'border-danger' : 'border-luxury-velvet/50'
    } ${grow ? 'min-h-[4.5rem] flex-1 resize-none' : ''}`,
  };
  // `grow`: the field takes whatever height its column leaves, so a form held
  // to one screen stretches its message box rather than running off the end.
  return (
    <div className={`flex flex-col gap-2 ${grow ? 'min-h-0 flex-1' : ''}`}>
      <label htmlFor={id} className={`${T.meta} ${SOFT}`}>{label}</label>
      {textarea ? <textarea rows={rows} {...shared} /> : <input type={type} {...shared} />}
      {hint && !error && <p id={hintId} className={`${SOFT} text-[0.8125rem]`}>{hint}</p>}
      {error && <p id={errId} className="text-[0.8125rem] text-danger">{error}</p>}
    </div>
  );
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

/**
 * Every Make an enquiry button. It opens EnquiryDialog rather than going
 * straight to Gmail, so the studio keeps a copy of the enquiry on the site.
 */
function EnquiryButton({ className, source, children }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className={className}>
        {children}
      </button>
      {open && <EnquiryDialog source={source} onClose={() => setOpen(false)} />}
    </>
  );
}

/**
 * The enquiry, taken on the site and then handed to the reader's own email.
 *
 * Gmail is opened in the submit handler itself, before the request to the
 * API, because a window opened after an await is no longer the reader's
 * click and a popup blocker stops it. The copy is then posted to the same
 * inbox the dashboard reads (Enquiries), which stamps the date and time it
 * arrived. What the reader goes on to change in Gmail is beyond the site's
 * reach; the copy is what they typed here.
 *
 * A native <dialog> opened with showModal(): it sits in the top layer above
 * the fixed header, keeps focus inside, closes on Escape, and hands focus
 * back to the button. The page behind it is held still.
 */
function EnquiryDialog({ source, onClose }) {
  const ref = useRef(null);
  const [state, setState] = useState('idle');
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(null);
  const [href, setHref] = useState('');
  useScrollLock(true);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    // showModal() focuses the first control, which is Close; start on Name.
    dialog?.querySelector('input[name="name"]')?.focus();
  }, []);

  const onSubmit = async (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const get = (k) => String(data.get(k) ?? '').trim();

    const next = {};
    if (!get('name')) next.name = 'Please tell us your name.';
    if (!get('email')) next.email = 'We need an address to reply to.';
    else if (!emailOk(get('email'))) next.email = 'Enter a valid email address.';
    if (!get('scope')) next.scope = 'A line on the project is enough to begin.';
    setErrors(next);
    if (Object.keys(next).length) return;

    const details = {
      name: get('name'),
      email: get('email'),
      phone: get('phone'),
      company: get('company'),
      location: get('location'),
      scope: get('scope'),
    };
    const draft = enquiryGmailHref(details);
    setHref(draft);
    window.open(draft, '_blank', 'noopener');

    setState('sending');
    try {
      await api.post('/enquiries', {
        name: details.name,
        email: details.email,
        phone: details.phone,
        subject: details.company ? `Project enquiry: ${details.company}` : 'Project enquiry',
        // The two optional answers head the message, a blank line under them.
        message: [
          ...[
            details.company && `Architect practice or company: ${details.company}`,
            details.location && `Project location: ${details.location}`,
          ].filter(Boolean).flatMap((v, i, all) => (i === all.length - 1 ? [v, ''] : [v])),
          details.scope,
        ].join('\n'),
        source,
        website: get('website'),
      });
      setSaved(new Date());
    } catch {
      // No API behind the site (a frontend-only deploy), or it refused: the
      // email is already open, so the reader is told to send it from there.
      setSaved(false);
    }
    setState('sent');
  };

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="enquiry-title"
      data-lenis-prevent=""
      className="m-auto max-h-[92svh] w-[min(92vw,42rem)] overflow-y-auto border border-luxury-linen bg-luxury-cream p-8 text-luxury-velvet md:p-12 backdrop:bg-luxury-velvet/60 backdrop:backdrop-blur-sm"
    >
      <div className="flex items-start justify-between gap-6">
        <h2 id="enquiry-title" className={`${T.d3} heading-rule`}>Make an enquiry</h2>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Close the enquiry"
          className={`${T.nav} ${TLINK} ${SOFT} shrink-0 pt-2`}
        >
          Close
        </button>
      </div>

      {state !== 'sent' ? (
        <>
          <p className={`${SOFT} ${T.body} mt-8 max-w-[46ch]`}>
            We keep a copy, then open it in Gmail written out, ready for you to send.
          </p>
          <form onSubmit={onSubmit} noValidate className="relative mt-10 grid gap-8">
            <div className="grid gap-8 sm:grid-cols-2">
              <Field label="Name" name="name" required error={errors.name} autoComplete="name" />
              <Field label="Email" name="email" type="email" required error={errors.email} autoComplete="email" />
              <Field label="Phone" name="phone" type="tel" autoComplete="tel" />
              <Field label="Architect practice or company" name="company" autoComplete="organization" />
            </div>
            <Field label="Project location" name="location" />
            <Field label="Project scope" name="scope" textarea rows={4} required error={errors.scope} />
            <Honeypot id="enquiry-website" />
            <button type="submit" disabled={state === 'sending'} className={`${BTN_SOLID}`}>
              {state === 'sending' ? 'Opening Gmail' : 'Continue in Gmail'}
              <ArrowUpRight size={14} strokeWidth={STROKE} aria-hidden="true" />
            </button>
          </form>
        </>
      ) : (
        <div role="status" className="mt-8">
          <p className={`${INK} ${T.d4}`}>
            {saved
              ? `Thank you. We have your enquiry, received ${saved.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}.`
              : 'Your enquiry is written out in Gmail.'}
          </p>
          <p className={`${SOFT} ${T.body} mt-4 max-w-[46ch]`}>
            {saved
              ? 'Gmail has opened in a new tab with it written out. Send it from there and we reply within two working days.'
              : 'We could not keep a copy on the site just now, so please send the email from Gmail.'}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-6">
            <a href={href} target="_blank" rel="noopener noreferrer" className={`${BTN_OUTLINE}`}>
              Open Gmail again
              <ArrowUpRight size={13} strokeWidth={STROKE} aria-hidden="true" />
            </a>
            <button type="button" onClick={() => ref.current?.close()} className={`${T.nav} ${TLINK} ${INK}`}>
              Done
            </button>
          </div>
        </div>
      )}
    </dialog>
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
 * After the website discussion deck the words are static: the eyebrow, the
 * headline, the line under it and Explore Our Work hold still while only the
 * photograph behind them changes. The slides are the dashboard's slides and
 * the featured projects, as before, but now only as backgrounds. A shade
 * from the left keeps the cream type on any of them.
 *
 * Autoplay is a plain interval, paused while focus is inside the carousel,
 * while the tab is hidden, and entirely under reduced motion. A pointer over
 * it does not pause it. The controls are the deck's two round arrows at the
 * lower right, back and forward; the numbered progress bar is gone.
 */
function Carousel({ projects, loading }) {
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

  // Only the slide on screen and the one after it fetch their photographs, so
  // the first paint is not queued behind every slide in the deck. Each later
  // one starts loading a full hold before it is shown, and once fetched a
  // photograph stays.
  const [near, setNear] = useState(() => new Set([0, 1]));
  useEffect(() => {
    if (!count) return;
    const next = (index + 1) % count;
    setNear((prev) => (prev.has(index) && prev.has(next) ? prev : new Set([...prev, index, next])));
  }, [index, count]);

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

  const current = count ? slides[Math.min(index, count - 1)] : null;

  // The shade under the words is dark on every slide, so the header over it
  // always sets its type light.
  return (
    <section
      data-snap
      data-hero
      data-hero-ink="light"
      aria-roledescription="carousel"
      aria-label="Selected work"
      onFocusCapture={() => setHeld(true)}
      onBlurCapture={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHeld(false); }}
      onKeyDown={onKeyDown}
      className="relative h-screen min-h-[34rem] w-full overflow-hidden bg-luxury-deep supports-[height:100svh]:h-svh"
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
            className={`absolute inset-0 transition-[opacity,visibility] duration-[1400ms] ease-[cubic-bezier(0.4,0,0.2,1)] ${tone.field} ${
              active ? 'visible opacity-100' : 'invisible opacity-0'
            }`}
          >
            {photo && near.has(i) && (
              // The active photograph settles from a slight enlargement over
              // the length of its hold, which marks it as the live slide.
              <img
                {...fit(p.coverImage, '100vw')}
                alt=""
                decoding="async"
                fetchPriority={i === 0 ? 'high' : 'low'}
                onError={() => markBroken(p.id)}
                className={`absolute inset-0 h-full w-full object-cover object-center transition-transform duration-[7000ms] ease-out ${
                  active ? 'scale-100' : 'scale-[1.06]'
                }`}
              />
            )}
          </div>
        );
      })}

      {/* The deck's shade: deep from the left edge, where the words are,
          clearing towards the right, and a little from the top for the
          header. Cream type on velvet/75 clears AA whatever the photograph. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-linear-to-r from-luxury-velvet/80 via-luxury-velvet/45 to-luxury-velvet/5"
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-linear-to-b from-luxury-velvet/45 to-transparent" />

      {/* The header's gutter, so the words stand on the logo's left edge. */}
      <div className="absolute inset-0 flex flex-col justify-center px-section pt-[var(--nav-h)] md:px-[2vw]">
        <p className="font-label text-[11px] font-medium uppercase tracking-[0.3em] text-luxury-cream/90 sm:text-[13px]">
          Contracting<span aria-hidden="true" className="mx-3 sm:mx-5">|</span>Execution<span aria-hidden="true" className="mx-3 sm:mx-5">|</span>Interiors
        </p>
        <h1 className="mt-[clamp(0.75rem,3svh,1.5rem)] max-w-[16ch] font-serif text-[clamp(2.75rem,min(6vw,11svh),6rem)] font-normal leading-[1.02] tracking-[-0.01em] text-luxury-cream text-balance">
          Building Thoughtful Spaces
        </h1>
        <p className="mt-[clamp(0.75rem,3svh,1.5rem)] max-w-[40ch] text-[1.125rem] leading-[1.6] text-luxury-cream/90 sm:text-[1.375rem]">
          A contracting and execution partner for architects and designers, delivering precision, quality and lasting value.
        </p>
        <Link to="/projects" className={`${BTN_CTA} mt-[clamp(1.25rem,5svh,2.5rem)] w-fit`}>
          Explore Our Work
          <ArrowRight size={15} strokeWidth={STROKE} aria-hidden="true" />
        </Link>
        {loading && !count && <div className="mt-8 [&_p]:text-luxury-cream/80"><Loading label="Loading the featured work" /></div>}
      </div>

      {/* Lower right: the deck's two round arrows, back as a cream outline,
          forward in the buttons' solid bronze. On the header's gutter, so the
          forward arrow's edge is under the Contact button's. */}
      {count > 1 && (
        <div className="absolute bottom-[max(1.5rem,4svh)] right-section flex items-center gap-3 md:right-[2vw]">
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label="Show the previous photograph"
            className="btn-pill btn-light btn-round grid h-12 w-12 place-items-center"
          >
            <ArrowLeft size={17} strokeWidth={STROKE} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label="Show the next photograph"
            className="btn-pill btn-round grid h-12 w-12 place-items-center"
          >
            <ArrowRight size={17} strokeWidth={STROKE} aria-hidden="true" />
          </button>
        </div>
      )}
      {current && <span className="sr-only" aria-live={playing ? 'off' : 'polite'}>{tx(current.title)}</span>}
    </section>
  );
}

/**
 * One project in the showcase grid. A photograph carrying its own name
 * inside it, so the grid reads as windows cut into the page rather than
 * cards sitting on it.
 *
 * The caption is legible before the pointer arrives: a touch screen never
 * hovers, and a photograph nobody can name is a photograph nobody can file.
 * Hover and keyboard focus only deepen it, and every step is mirrored on
 * `group-focus-visible` so the two agree.
 */
function ShowcasePanel({
  project: p,
  to,
  height = 'h-full',
  heading: Heading = 'h3',
  className = '',
  sizes = '(min-width: 768px) 34vw, 100vw',
}) {
  const [failed, setFailed] = useState(false);
  const photo = Boolean(p.coverImage) && !failed;
  const tone = toneFor(p.slug ?? p.title);
  const meta = tx(p.discipline || p.location);

  return (
    <article className={`min-h-0 ${className}`}>
      <Link
        to={to ?? `/projects/${p.slug}`}
        className={`group relative block w-full overflow-hidden ${height} ${tone.field} ${tone.ink}`}
      >
        {photo ? (
          // Keyed to the panel, not the image: the caption sits over the
          // photograph's lower edge, and a plain hover:scale on the img would
          // drop the zoom the moment the pointer crossed onto the text.
          <img
            {...fit(p.coverImage, sizes)}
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
          className="absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-luxury-velvet/90 via-luxury-velvet/50 to-transparent opacity-90 transition-opacity duration-[700ms] ease-out group-hover:opacity-100 group-focus-visible:opacity-100"
        />

        {/* Tight to the bottom edge, where the scrim is darkest, so the name
            never floats up into its thin top half on a short tile. */}
        <div className="absolute inset-x-0 bottom-0 px-3 pb-3 text-center sm:px-6 sm:pb-4 md:pb-5 transition-transform duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1.5 group-focus-visible:-translate-y-1.5">
          <Heading className="font-serif text-[clamp(1.3rem,1.9vw,1.75rem)] font-normal leading-[1.15] text-luxury-cream">
            {tx(p.title)}
          </Heading>
          {meta && <p className={`${T.meta} mt-1.5 text-luxury-cream/75`}>{meta}</p>}
          {/* A rule drawn out from the centre. The row's one moving part that
              says which panel is live without borrowing a cursor. It sits in
              the bottom padding, so it takes no height from the caption. */}
          <span
            aria-hidden="true"
            className="absolute bottom-2 left-1/2 hidden h-px w-12 -translate-x-1/2 origin-center scale-x-0 md:block bg-luxury-cream/70 transition-transform duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100 group-focus-visible:scale-x-100"
          />
        </div>
      </Link>
    </article>
  );
}

/* Selected work, directly after the hero. One photograph per category, so
   four as two rows of two, at every width, inside the same gutter as the heading, so the tiles
   and the heading share one left and right edge.

   Measured against the screen rather than against its own contents. At md
   the section is exactly one screen: a band for the heading and the link,
   close under the header, and the rest for the photographs, which stop the
   gutter's width short of the bottom edge so they are framed on three sides
   alike.

   With three published the first tile takes both rows of the left column,
   so the grid never shows a hole; with two they stand side by side, and one
   fills the band alone. */
function ShowcaseSection({ projects, loading, error }) {
  // One tile per category, in the site's order (DISCIPLINES): the category's
  // featured project if it has one, otherwise its first in the dashboard's
  // order. A category with no photographed project leaves no tile.
  const shown = DISCIPLINES
    .map((d) => {
      const inCategory = projects.filter((p) => p.discipline === d);
      return inCategory.find((p) => p.featured) ?? inCategory[0];
    })
    .filter(Boolean);

  return (
    <section
      data-snap
      className="flex h-svh min-h-[34rem] flex-col bg-luxury-creamSoft px-section md:px-[2vw] pb-[3svh] pt-[var(--nav-h)] md:pb-[2vw]"
    >
      {/* Heading and the way out of the section share the band, one at each
          end of it. Below md the two are allowed to wrap onto separate lines,
          and the band grows with them. */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-10 gap-y-3 py-[2svh] md:h-[14svh] md:flex-nowrap md:py-0">
        {/* The deck's heading row: Portfolio, a hairline, and the line that
            says what is in it. */}
        <div className="flex min-w-0 flex-wrap items-center gap-x-8 gap-y-2 md:flex-nowrap">
          <h2 className={`${HOME_HEADING_TYPE} shrink-0`}>Portfolio</h2>
          <span aria-hidden="true" className="hidden h-12 w-px shrink-0 bg-luxury-velvet/30 md:block" />
          <p className={`${MID} max-w-[44ch] text-[1rem] leading-[1.5]`}>
            A curated selection of spaces across residential, hospitality, workplace and retail.
          </p>
        </div>

        {projects.length > 0 && (
          <Link to="/projects" className={`${BTN_CTA} shrink-0`}>
            See All Work
            <ArrowRight size={13} strokeWidth={STROKE} aria-hidden="true" />
          </Link>
        )}
      </div>

      <div className="min-h-0 flex-1">
        {loading && <Loading label="Loading the work" />}
        {error && <Failed error={error} />}
        {!loading && !error && shown.length === 0 && (
          <Empty>Nothing is published yet. Add a project in the dashboard and it appears here.</Empty>
        )}

        {/* A narrow gap between the photographs, in the section's own ground. */}
        {shown.length > 0 && (
          <div
            className={`grid h-full gap-1.5 ${
              shown.length > 1 ? 'grid-cols-2' : 'grid-cols-1'
            } ${shown.length > 2 ? 'grid-rows-2' : 'grid-rows-1'}`}
          >
            {/* On the home page a panel opens its discipline on the portfolio,
                the same link the nav's Portfolio menu uses, rather than the one
                project. A project with no discipline still opens itself. */}
            {shown.map((p, i) => (
              <ShowcasePanel
                key={p.id}
                project={p}
                className={shown.length === 3 && i === 0 ? 'row-span-2' : ''}
                sizes="(min-width: 768px) 50vw, 42vw"
                to={p.discipline ? `/projects?discipline=${encodeURIComponent(p.discipline)}` : undefined}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* The gallery, directly after the services: one photograph at a time, whole, with a dock of every photograph beneath it.

   The photograph fills the full width between the gutters and as much height
   as the dock leaves, cropped from its centre, so it is as large as the
   screen allows rather than letterboxed. The dock is after the macOS one: a frosted bar of
   rounded thumbnails that swell under the pointer, the nearest most and its
   neighbours less, with a dot under the one showing. The show moves on by
   itself, one photograph every few seconds, while the section is on screen;
   it holds while the pointer is on the dock or keyboard focus is in it, and does not run at
   all for a reader who has asked for reduced motion.

   The swell is set straight on each thumbnail's style from the pointer
   position, not through state, so moving the pointer re-renders nothing. */
const DOCK_MS = 3800;
const DOCK_BASE = 32; // a thumbnail at rest, in px: h-8 w-8 below
const DOCK_PEAK = 64; // the one under the pointer
const DOCK_REACH = 120; // how far, in px, the swell spreads either side

function GalleryDock({ projects, loading }) {
  // A photograph that fails to load leaves the show rather than holding an
  // empty frame on screen for its turn.
  const [broken, setBroken] = useState(() => new Set());
  const items = projects.filter((p) => p.coverImage && !broken.has(p.id));
  const count = items.length;
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [reduced] = useState(prefersReducedMotion);
  const section = useRef(null);
  const thumbs = useRef([]);
  const at = count ? Math.min(index, count - 1) : 0;

  // The photograph showing and the one after it are fetched; the rest wait
  // their turn, so opening the page does not download the whole show. Keyed
  // by id, because a broken photograph leaving the list shifts every index.
  const [near, setNear] = useState(() => new Set());
  const nowId = items[at]?.id;
  const nextId = items[(at + 1) % (count || 1)]?.id;
  useEffect(() => {
    if (nowId == null) return;
    setNear((prev) => (prev.has(nowId) && prev.has(nextId) ? prev : new Set([...prev, nowId, nextId])));
  }, [nowId, nextId]);

  // Only runs while the section is actually being looked at.
  useEffect(() => {
    const node = section.current;
    if (!node || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.5 });
    io.observe(node);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (reduced || held || !onScreen || count < 2) return undefined;
    const id = window.setTimeout(() => setIndex((i) => (i + 1) % count), DOCK_MS);
    return () => window.clearTimeout(id);
  }, [reduced, held, onScreen, count, at]);

  const swell = (e) => {
    if (e.pointerType !== 'mouse') return;
    thumbs.current.forEach((el) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      const d = Math.abs(e.clientX - (r.left + r.width / 2));
      const t = Math.max(0, 1 - d / DOCK_REACH);
      // A cosine falloff, so the swell is round at the top like the original.
      const size = DOCK_BASE + (DOCK_PEAK - DOCK_BASE) * (0.5 - 0.5 * Math.cos(Math.PI * t));
      el.style.transitionDuration = '90ms';
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
    });
  };
  const settle = () => {
    thumbs.current.forEach((el) => {
      if (!el) return;
      el.style.transitionDuration = '';
      el.style.width = '';
      el.style.height = '';
    });
  };

  return (
    <section
      ref={section}
      data-snap
      onFocusCapture={() => setHeld(true)}
      onBlurCapture={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHeld(false); }}
      className="flex h-svh min-h-[30rem] flex-col bg-luxury-cream px-section md:px-[2vw] pb-[2svh] pt-[calc(var(--nav-h)+1svh)]"
    >
      <h2 className={`${HOME_HEADING_TYPE} heading-rule shrink-0 pb-[clamp(0.75rem,2svh,1.25rem)]`}>Gallery</h2>

      {count === 0 ? (
        <div className="grid flex-1 place-items-center">
          {loading ? <Loading label="Loading the gallery" /> : (
            <Empty>Nothing with a photograph is published yet. Add a project in the dashboard and it appears here.</Empty>
          )}
        </div>
      ) : (
        <>
          {/* Every photograph is in the markup and only its opacity changes,
              so a switch never waits on a download it could have started. */}
          <div className="relative min-h-0 flex-1 overflow-hidden bg-luxury-travertine">
            {items.map((p, i) => (near.has(p.id) || i === at) && (
              <img
                key={p.id}
                {...fit(p.coverImage, '100vw')}
                alt={i === at ? tx(p.title) : ''}
                aria-hidden={i === at ? undefined : true}
                loading="lazy"
                decoding="async"
                draggable="false"
                onError={() => setBroken((b) => new Set(b).add(p.id))}
                className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-[900ms] ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none ${
                  i === at && !broken.has(p.id) ? 'opacity-100' : 'opacity-0'
                }`}
              />
            ))}

          {/* The dock floats on the photograph's lower edge, small at rest.
              The bar keeps a fixed height, so a swelling thumbnail rises out
              of it, as on the Mac, without resizing the bar. */}
          <div className="pointer-events-none absolute inset-x-0 bottom-[clamp(0.75rem,2.5svh,1.5rem)] flex justify-center px-3">
            <div
              role="tablist"
              aria-label="Choose a photograph"
              onPointerEnter={() => setHeld(true)}
              onPointerMove={swell}
              onPointerLeave={() => { settle(); setHeld(false); }}
              className="pointer-events-auto flex h-[46px] max-w-full items-end gap-1.5 overflow-x-auto rounded-[15px] border border-luxury-cream/40 bg-luxury-cream/55 px-2 pb-[7px] pt-[7px] shadow-[0_8px_24px_rgb(var(--lx-velvet-rgb)/0.22)] backdrop-blur-md [scrollbar-width:none] md:overflow-visible [&::-webkit-scrollbar]:hidden [@media(prefers-reduced-transparency:reduce)]:bg-luxury-cream"
            >
              {items.map((p, i) => {
                const on = i === at;
                return (
                  <div key={p.id} className="relative flex shrink-0 flex-col items-center">
                    <button
                      ref={(el) => { thumbs.current[i] = el; }}
                      type="button"
                      role="tab"
                      aria-selected={on}
                      aria-label={`Show ${tx(p.title)}`}
                      onClick={() => setIndex(i)}
                      className={`h-8 w-8 overflow-hidden rounded-[8px] border bg-luxury-travertine transition-[width,height,border-color] duration-[260ms] ease-out ${
                        on ? 'border-luxury-velvet/60' : 'border-luxury-linen'
                      }`}
                    >
                      {!broken.has(p.id) && (
                        <img src={thumb(p.coverImage)} alt="" loading="lazy" decoding="async" draggable="false" className="h-full w-full object-cover" />
                      )}
                    </button>
                    {/* The running-app dot. */}
                    <span
                      aria-hidden="true"
                      className={`absolute -bottom-[5px] h-[3px] w-[3px] rounded-full bg-luxury-velvet transition-opacity duration-300 ${on ? 'opacity-100' : 'opacity-0'}`}
                    />
                  </div>
                );
              })}
            </div>
          </div>
          </div>
        </>
      )}
    </section>
  );
}

// A step control: square like everything else on the public site, filling on
// hover the way the outline button does.
// The round arrows: back is the outline, forward the solid bronze, as in the deck.
const RAIL_BTN = 'btn-pill btn-round grid h-12 w-12 place-items-center';
const RAIL_BTN_BACK = `${RAIL_BTN} btn-line`;

/* Services, between the showcase and the gallery: the bays as a numbered list beside one
   photograph, a plain rectangle with a hairline border.

   Each row is a link to that bay's chapter on the Expertise page. Pointing at
   a bay, focusing it or stepping to it with the arrows makes it the current
   one: its row fills, the photograph crossfades to it, and its line appears
   under the list.

   Every photograph is in the markup from the start and only its opacity
   changes, so a crossfade never waits on a download.

   Grid areas place the heading, the list and the photograph: one column below
   lg, heading then photograph then list, so the photograph a tap changes is
   never off screen; two at lg, with the photograph beside both.

   One screen at every width. Below lg the photograph takes whatever height the
   heading and the list leave, so the section fits the phone it is on instead
   of running past the bottom of it. At every width it fills its column's
   width, cropped from the centre. */
function ServicesSection({ services, loading, error }) {
  const [active, setActive] = useState(0);
  const count = services.length;
  const at = count ? Math.min(active, count - 1) : 0;
  const bay = services[at];
  const figureId = useId();

  const step = (d) => setActive((i) => (((Math.min(i, count - 1) + d) % count) + count) % count);
  const photo = (b, i) => b.image || STOCK.bays[bayNumber(i)];

  // The frame holds a photograph per bay and shows one. Until the section is
  // on screen only the showing bay and the next are fetched; the rest follow
  // when a reader arrives, ahead of any hover that would call for them.
  const sectionRef = useRef(null);
  const [warm, setWarm] = useState(false);
  useEffect(() => {
    const node = sectionRef.current;
    if (warm || !node) return undefined;
    if (typeof IntersectionObserver === 'undefined') { setWarm(true); return undefined; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setWarm(true); }, { threshold: 0.2 });
    io.observe(node);
    return () => io.disconnect();
  }, [warm]);
  const show = (i) => warm || i === at || i === (at + 1) % count;

  return (
    <section
      ref={sectionRef}
      data-snap
      className="flex h-svh min-h-[36rem] flex-col justify-center bg-luxury-cream px-section md:px-[2vw] pb-[4svh] pt-[calc(var(--nav-h)+2svh)] md:pb-[3svh]"
    >
      <div className="grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)_auto] gap-x-20 gap-y-[3svh] [grid-template-areas:'head'_'fig'_'list'] lg:flex-none lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:[grid-template-areas:'head_fig'_'list_fig']">
        {/* The section's name at the home heading size, with the statement
            under it a step smaller (d4) so the name leads. */}
        <div className="[grid-area:head]">
          <h2 className={`${HOME_HEADING_TYPE} heading-rule`}>Expertise</h2>
          <p className={`${T.d4} ${MID} mt-[clamp(0.5rem,1.5svh,1rem)] max-w-[32ch]`}>Our specialty is making utility feel premium.</p>
        </div>

        <div className="[grid-area:list]">
          {loading && <Loading label="Loading what we carry" />}
          {error && <Failed error={error} />}
          {!loading && !error && count === 0 && (
            <Empty>Nothing here yet. Add a bay in the dashboard and it appears here.</Empty>
          )}

          {count > 0 && (
            <>
              <ul className="border-t border-luxury-linen">
                {services.map((b, i) => {
                  const on = i === at;
                  return (
                    <li key={b.id} className="border-b border-luxury-linen">
                      <Link
                        to={`/expertise#bay-${bayNumber(i)}`}
                        onFocus={() => setActive(i)}
                        onPointerEnter={(e) => { if (e.pointerType === 'mouse') setActive(i); }}
                        className={`flex w-full items-baseline gap-3 px-4 py-[clamp(0.3rem,1.1svh,0.85rem)] text-left font-serif text-[clamp(1.05rem,min(1.9vw,3.1svh),1.6rem)] font-normal leading-[1.2] transition-colors duration-[420ms] ${
                          on ? 'bg-luxury-travertine text-luxury-velvet' : 'text-luxury-velvet/80 hover:bg-luxury-creamSoft hover:text-luxury-velvet'
                        }`}
                      >
                        <span className={`shrink-0 whitespace-nowrap tabular-nums ${on ? 'text-luxury-velvet/70' : 'text-luxury-velvet/50'}`}>{bayNumber(i)} /</span>
                        <span className="min-w-0">{tx(b.title)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>

              {/* Keyed on the bay, so the line arrives with a short fade each
                  time rather than snapping over the last one. On a short
                  screen it gives way, at lg from 760px down, so the Explore
                  row stays inside the section. */}
              <p key={bay.id} className={`${MID} ${T.body} mt-[clamp(0.75rem,2.5svh,1.5rem)] max-w-[52ch] line-clamp-2 max-md:[@media(max-height:720px)]:hidden md:line-clamp-3 animate-fade motion-reduce:animate-none lg:line-clamp-2 lg:[@media(max-height:760px)]:hidden`}>
                {tx(bay.body)}
              </p>

              <div className="mt-[clamp(0.75rem,2.5svh,1.5rem)] flex flex-wrap items-center gap-3">
                <Link to={`/expertise#bay-${bayNumber(at)}`} className={`${BTN_OUTLINE} mr-auto`}>
                  Explore
                  <ArrowRight size={13} strokeWidth={STROKE} aria-hidden="true" />
                </Link>
                {count > 1 && (
                  <>
                    <button type="button" onClick={() => step(-1)} aria-controls={figureId} aria-label="Show the previous bay" className={RAIL_BTN_BACK}>
                      <ArrowLeft size={16} strokeWidth={STROKE} aria-hidden="true" />
                    </button>
                    <button type="button" onClick={() => step(1)} aria-controls={figureId} aria-label="Show the next bay" className={RAIL_BTN}>
                      <ArrowRight size={16} strokeWidth={STROKE} aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>

        {count > 0 && (
          <figure id={figureId} className="relative flex min-h-0 justify-center pt-3 [grid-area:fig] lg:block lg:self-center lg:pt-0">
            {/* The frame: a narrow mat (the theme's frame), its edge the same colour.
                Under the pointer the photograph grows out over the mat and
                the edge (-inset-px reaches past the padding box onto the
                border), so the frame disappears behind it. */}
            <div className="group relative h-full max-h-[22rem] w-full border border-luxury-frame bg-luxury-frame lg:h-[min(calc(100svh-var(--nav-h)-5svh-5.5rem),36rem)] lg:max-h-none">
              <div className={`absolute inset-1 overflow-hidden transition-[inset] duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-inset-px motion-reduce:transition-none md:inset-1.5 md:group-hover:-inset-px ${TONES[at % TONES.length].field}`}>
                {services.map((b, i) => show(i) && (
                  <img
                    key={b.id}
                    {...fit(photo(b, i), '(min-width: 1024px) 46vw, 90vw')}
                    alt={i === at ? tx(b.title) : ''}
                    aria-hidden={i === at ? undefined : true}
                    loading="lazy"
                    decoding="async"
                    className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                      i === at ? 'scale-100 opacity-100' : 'scale-[1.04] opacity-0'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* From lg only: below it the list sits right under the photograph
                with the same bay highlighted, and the photograph needs the height. */}
            <figcaption className="mx-auto mt-6 hidden items-baseline lg:flex gap-3 border-b border-luxury-linen pb-3 font-serif text-[clamp(1.15rem,1.6vw,1.4rem)] font-normal text-luxury-velvet lg:mt-[2svh] lg:w-full">
              <span className="shrink-0 whitespace-nowrap tabular-nums text-luxury-velvet/55">{bayNumber(at)} /</span>
              <span key={bay.id} className="animate-fade motion-reduce:animate-none">{tx(bay.title)}</span>
            </figcaption>
          </figure>
        )}
      </div>
    </section>
  );
}

/* What we carry ourselves: the capabilities as a row of spines, one open.

   A closed capability is a narrow block in one of the palette's four fields
   with its number and name running up it. Pointing at one, focusing it or
   tapping it opens it to a photograph of the trade and its line, and the one
   that was open closes into a spine again. Only flex-grow is animated.

   Below md the row turns into a column: the closed ones are compact rows of
   their own with the name read the ordinary way, and the open one takes the
   height they leave for its photograph, so the section is still one screen.
   The lede gives way on a phone, where it would push the list off the bottom,
   and on a short one the figures and the open line do too: the figures are
   repeated in the section that follows. */
const SPINES = [
  { field: 'bg-luxury-deep', ink: 'text-luxury-cream', soft: 'text-luxury-cream/90' },
  { field: 'bg-luxury-travertine', ink: 'text-luxury-velvet', soft: 'text-luxury-velvet/80' },
  { field: 'bg-luxury-linen', ink: 'text-luxury-velvet', soft: 'text-luxury-velvet/90' },
  { field: 'bg-luxury-cream', ink: 'text-luxury-velvet', soft: 'text-luxury-velvet/65' },
];

function SkillsSection({ published }) {
  const years = new Date().getFullYear() - CONTACT.established;
  const [open, setOpen] = useState(0);
  const baseId = useId();

  return (
    <section
      data-snap
      className="flex h-svh min-h-[36rem] flex-col bg-luxury-creamSoft px-section md:px-[2vw] pb-[3svh] pt-[calc(var(--nav-h)+2svh)] md:min-h-0 md:pb-[4svh] md:pt-[calc(var(--nav-h)+3svh)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-16 gap-y-[clamp(1rem,2.5svh,2.5rem)]">
        <div>
          <h2 className={`${HOME_HEADING_TYPE} heading-rule max-w-[16ch] md:max-w-none md:whitespace-nowrap`}>What we carry ourselves.</h2>
          <p className={`${MID} ${T.body} mt-[clamp(0.75rem,2svh,1.25rem)] hidden max-w-[47ch] md:block`}>{SKILLS_LEDE}</p>
        </div>

        <div className="flex gap-12 max-md:[@media(max-height:760px)]:hidden">
          <div>
            <span className={`${INK} block font-serif text-[clamp(2.4rem,4.2vw,3.6rem)] font-normal leading-none`}><SlidingNumber to={years} /></span>
            <p className={`${SOFT} mt-3 max-w-[20ch] text-[1.0625rem] leading-[1.55]`}>Years continuously on site, since {CONTACT.established}.</p>
          </div>
          <div>
            <span className={`${INK} block font-serif text-[clamp(2.4rem,4.2vw,3.6rem)] font-normal leading-none`}><SlidingNumber to={published} /></span>
            <p className={`${SOFT} mt-3 max-w-[20ch] text-[1.0625rem] leading-[1.55]`}>Projects published, every one managed in the studio dashboard.</p>
          </div>
        </div>
      </div>

      <ul className="mt-[clamp(1rem,3svh,2.5rem)] flex min-h-0 flex-1 flex-col gap-1 md:mt-[clamp(1.25rem,3.5svh,2.5rem)] md:gap-1.5 md:flex-row">
        {SKILLS.map((skill, i) => {
          const on = i === open;
          const s = SPINES[i % SPINES.length];
          const panel = `${baseId}-${skill.id}`;
          return (
            <li
              key={skill.id}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') setOpen(i); }}
              className={`relative flex min-h-0 min-w-0 flex-col overflow-hidden border border-luxury-linen ${s.field} ${s.ink} transition-[flex-grow] duration-[800ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none md:min-w-[3.5rem] ${
                on ? 'grow md:grow-[7]' : 'shrink-0 md:shrink md:grow'
              } md:basis-0`}
            >
              <h3 className={on ? '' : 'md:absolute md:inset-0'}>
                <button
                  type="button"
                  aria-expanded={on}
                  aria-controls={panel}
                  onClick={() => setOpen(i)}
                  onFocus={() => setOpen(i)}
                  className={`flex w-full items-baseline gap-2 px-4 py-2 text-left font-serif text-[clamp(1.05rem,1.5vw,1.35rem)] md:px-5 md:py-4 font-normal leading-tight ${
                    on
                      ? ''
                      : 'md:h-full md:items-center md:[writing-mode:vertical-rl] md:rotate-180'
                  }`}
                >
                  <span className={`shrink-0 whitespace-nowrap tabular-nums ${s.soft}`}>{bayNumber(i)} /</span>
                  <span className="whitespace-nowrap">{skill.label}</span>
                </button>
              </h3>

              <div id={panel} hidden={!on} className="flex min-h-0 flex-1 flex-col px-4 pb-4 animate-fade md:px-5 md:pb-5 motion-reduce:animate-none">
                <div className={`relative min-h-0 flex-1 overflow-hidden ${TONES[(i + 2) % TONES.length].field}`}>
                  <img
                    {...fit(STOCK.skills[skill.id], '(min-width: 768px) 60vw, 100vw')}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                </div>
                <p className="mt-3 font-serif text-[clamp(1.05rem,1.7vw,1.5rem)] font-normal leading-snug max-md:[@media(max-height:760px)]:hidden md:mt-4">{skill.line}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* The practice: a photograph beside what the practice does.

   The photograph takes the left column and the copy the right, with a short
   rule under the heading to start the text.

   Below md the columns stack, photograph first.

   Not SECTION_FULL: that centres the content in the screen below a generous
   top margin, which left this section sitting low. It starts right under the
   header instead. From md the section is exactly one screen and the
   photograph fills all of it between the header and the bottom margin, with
   the copy centred beside it.

   The copy's spacing, heading and body size answer to the screen's height
   as well as its width, so a short laptop and a tall desktop show the same
   proportions rather than one cramped and one with the copy floating. */
const ABOUT_BODY = 'text-[1.1875rem] leading-[1.75] md:text-[clamp(1.0625rem,2.6svh,1.3125rem)] md:leading-[1.65]';

function AboutSection() {
  return (
    <section
      data-snap
      className="flex min-h-svh flex-col justify-start bg-luxury-creamSoft px-section md:px-[2vw] pb-[max(2.5rem,4vw)] pt-[var(--nav-h)] md:h-svh md:min-h-[36rem] md:pb-[3svh] md:pt-[calc(var(--nav-h)+1svh)]"
    >
      <div className="grid items-start gap-12 md:min-h-0 md:flex-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-stretch md:gap-[clamp(2.5rem,5vw,6rem)]">
        {/* The same frame as the expertise photograph, its mat the theme's
            frame-alt because this section is on creamSoft. */}
        <div className="group relative aspect-[4/3] border border-luxury-frameAlt bg-luxury-frameAlt md:aspect-auto md:h-full">
          <div className="absolute inset-1 overflow-hidden bg-luxury-travertine transition-[inset] duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-inset-px motion-reduce:transition-none md:inset-1.5 md:group-hover:-inset-px">
            <img
              {...fit(STOCK.about, '(min-width: 768px) 50vw, 100vw')}
              alt=""
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          </div>
        </div>

        <div className="max-w-[54ch] md:self-center lg:max-w-[60ch]">
          <h2 className={`${EXP_HEADING} heading-rule`}>What we do.</h2>

          <p className={`${MID} ${ABOUT_BODY} mt-[clamp(1.25rem,3.5svh,2.25rem)]`}>
            Bhanu Enterprise is a contracting and execution team that partners with architects and
            designers to bring concepts to life. We manage on-site execution, coordination and
            finishing, with a strong commitment to quality, precision and timely delivery.
          </p>
          <h3 className={`${INK} font-serif font-semibold text-[clamp(1.4rem,min(2.4vw,4svh),1.875rem)] leading-[1.18] mt-[clamp(1rem,2.6svh,1.75rem)]`}>
            Execution partner for Architects and Interior Designers
          </h3>
          {/* The same gap as above the line, so it sits midway between the two. */}
          <p className={`${MID} ${ABOUT_BODY} mt-[clamp(1rem,2.6svh,1.75rem)]`}>
            Most of what decides a room is settled before anything is visible: a slab cut cleanly,
            the fall of a floor set before tiling, waterproofing applied as a system rather than a
            coat.
          </p>
          <p className={`${MID} ${ABOUT_BODY} mt-[clamp(0.75rem,2svh,1.25rem)]`}>
            Our own supervisors run the site, so accountability never fragments across vendors.
          </p>

          <div className="mt-[clamp(1.5rem,4svh,2.5rem)] flex flex-wrap items-center gap-3">
            <Link to="/about" className={`${BTN_OUTLINE}`}>
              About the practice
              <ArrowUpRight size={13} strokeWidth={STROKE} aria-hidden="true" />
            </Link>
            <Link to="/careers" className={`${BTN_OUTLINE}`}>
              Join us
              <ArrowUpRight size={13} strokeWidth={STROKE} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* Clients, as a marquee.

   Driven by Client records from the dashboard (Clients), the same way every
   other section on this page is driven by its records. Nothing here is typed
   into the markup: a clients strip is a claim about who the practice has
   worked for, and a name invented to fill a row is a claim that is not true.

   A client can carry an uploaded logo. One without shows a monogram of its
   name instead, set in the same serif as everything else. */
// Card width and the gap-free border are one number, because the track's
// travel is computed from it rather than measured off the DOM. The second
// row is logos alone, so its cards are narrower.
const CLIENT_CARD_REM = 14;
const CLIENT_LOGO_REM = 10;

const initialsOf = (name) => name
  .split(/\s+/)
  .filter(Boolean)
  .slice(0, 2)
  .map((word) => word[0])
  .join('')
  .toUpperCase();

/* The square at the head of a card. A logo that fails to load falls back to
   the initials rather than leaving a broken image in a moving row. */
function ClientMark({ client, large = false }) {
  const [failed, setFailed] = useState(false);
  // Large is the logo row's mark: the logo alone, bigger, with no box around it.
  const box = large
    ? 'grid h-16 w-32 shrink-0 place-items-center'
    : 'grid h-9 w-9 shrink-0 place-items-center border border-luxury-velvet/20 bg-luxury-creamSoft';

  if (client.logo && !failed) {
    return (
      <span aria-hidden="true" className={`${box} overflow-hidden p-1`}>
        <img
          src={client.logo}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${box} font-serif ${large ? 'text-[1.75rem]' : 'text-[0.875rem]'} font-normal tracking-[0.06em] text-luxury-velvet`}
    >
      {initialsOf(client.name)}
    </span>
  );
}

/* One row of the marquee.
 *
 * The track repeats the set until it is at least one set wider than the screen
 * it has to cross, then travels exactly one set and restarts. Repeating twice
 * regardless, which is the usual shortcut, only works when two sets happen to
 * be wider than the viewport; three cards are 864px and a laptop is not.
 *
 * Under reduced motion the whole device collapses to a plain scrollable row.
 * The global rule in index.css would otherwise force the animation to its last
 * frame and park the track one set to the left.
 *
 * `logos` makes it the logo row: each client's mark alone, no name, no caption. */
function MarqueeRow({ clients, back = false, logos = false, reduced }) {
  const frame = useRef(null);
  const [copies, setCopies] = useState(2);

  const setRem = clients.length * (logos ? CLIENT_LOGO_REM : CLIENT_CARD_REM);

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
      if (logos) {
        // The name stays with the screen reader, which cannot see the mark.
        cards.push(
          <div
            key={`${copy}-${client.id}`}
            aria-hidden={copy === 0 ? undefined : true}
            className="flex w-[10rem] shrink-0 items-center justify-center px-4 py-3"
          >
            <ClientMark client={client} large />
            <span className="sr-only">{client.name}</span>
          </div>,
        );
        continue;
      }
      cards.push(
        <div
          key={`${copy}-${client.id}`}
          aria-hidden={copy === 0 ? undefined : true}
          className="flex w-[14rem] shrink-0 items-center gap-3.5 px-5 py-3"
        >
          {/* The client's logo when one was uploaded, otherwise its initials
              set as type rather than a mark nobody supplied. */}
          <ClientMark client={client} />
          {/* Name and caption wrap rather than truncate: the card's width is
              fixed for the marquee's arithmetic, and an ellipsis cut the
              caption mid-word. */}
          <span className="min-w-0">
            <span className={`font-serif text-[1.0625rem] font-normal leading-[1.2] ${INK} block`}>{client.name}</span>
            {client.caption && <span className={`${T.meta} ${SOFT} mt-1 block text-[9px] leading-[1.6]`}>{client.caption}</span>}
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

function ClientsMarquee() {
  const [reduced] = useState(prefersReducedMotion);
  const { data, error, loading } = useApi('/clients?limit=100');

  const clients = useMemo(
    () => (data?.items ?? [])
      .map((c) => ({ id: c.id, name: tx(c.name ?? '').trim(), caption: tx(c.caption ?? '').trim(), logo: c.logo ?? '' }))
      .filter((c) => c.name),
    [data],
  );

  // Two rows only once each can hold its own; below that one row reads better
  // than a short row above an even shorter one.
  const half = Math.ceil(clients.length / 2);
  const rows = clients.length >= 6 ? [clients.slice(0, half), clients.slice(half)] : [clients];

  // The section is only as tall as its content, which starts right under the
  // header, and it writes that height to --closing-h. The footer takes the
  // rest of the screen from it (Footer, `closing`), so when the pager settles
  // here the two read as one closing screen. On a short laptop screen the
  // content may need more than a screen; the footer then keeps its own height
  // and the pager scrolls freely, as it does any section taller than the screen.
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const root = document.documentElement;
    const ro = new ResizeObserver(() => root.style.setProperty('--closing-h', `${el.offsetHeight}px`));
    ro.observe(el);
    return () => { ro.disconnect(); root.style.removeProperty('--closing-h'); };
  }, []);

  return (
    <section ref={ref} data-snap className="flex flex-col bg-luxury-cream pt-[var(--nav-h)]">
      {/* Top: who the work was for. */}
      <div className="flex flex-col px-section md:px-[2vw] py-[4svh] md:pb-[2svh] md:pt-[1svh]">
        <h2 className={`${HOME_HEADING_TYPE} heading-rule max-w-[24ch]`}>Who we build for.</h2>

        <div className="mt-6 md:mt-[clamp(0.75rem,2svh,1.5rem)]">
          {loading && <Loading label="Loading the client list" />}
          {error && <Failed error={error} />}
          {!loading && !error && clients.length === 0 && (
            <Empty>
              No client is listed yet. Add one under Clients in the dashboard and it appears here.
            </Empty>
          )}

          {clients.length > 0 && (
            <div className="-mx-section md:-mx-[2vw] flex flex-col">
              {rows.map((row, i) => (
                <MarqueeRow key={i} clients={row} back={i % 2 === 1} logos={i === 1} reduced={reduced} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom: the page has said everything it has to say, so it asks.
          Centred on the page with no rule above it, so it reads as the close
          rather than another row; centred, it drops the heading's gutter pull.
          A size under the section headings, so it closes rather than opens.
          The button always stands under the line, at every screen height. */}
      <div className="flex shrink-0 flex-col items-center justify-center px-section md:px-[2vw] pb-[5svh] pt-[3svh] text-center md:pb-[4svh] md:pt-[1svh]">
        <p className="max-w-[22ch] text-balance font-serif text-[clamp(1.6rem,2.7vw,2.4rem)] font-normal leading-[1.15] tracking-[-0.01em]">Bring us in at the drawing.</p>

        {/* Takes the enquiry in a short form, keeps a copy for the dashboard,
            then opens it as a Gmail draft written out (EnquiryDialog). */}
        <EnquiryButton
          source="enquiry-home"
          className={`${BTN_CTA} mt-5 md:mt-[clamp(0.75rem,2.5svh,1.5rem)]`}
        >
          Make an enquiry
          <ArrowUpRight size={13} strokeWidth={STROKE} aria-hidden="true" />
        </EnquiryButton>
      </div>
    </section>
  );
}

/* Beneath the hero, sections alternate creamSoft and cream, starting with the
   creamSoft the hero dissolves into: work, services, gallery, skills,
   about, clients. The clients section and the footer share the last
   screen. */
function HomeView({ services, servicesLoading, servicesError }) {
  const { data, error, loading } = useApi('/projects?limit=24');
  // Every section here is photographic, so a project listed without a
  // photograph (the portfolio's full list carries those) stays out of them.
  // The count is every published project, photographed or not.
  const projects = (data?.items ?? []).filter((p) => p.coverImage);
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
      <Carousel projects={hero} loading={loading} />
      <ShowcaseSection projects={projects} loading={loading} error={error} />
      <ServicesSection services={services} loading={servicesLoading} error={servicesError} />
      <GalleryDock projects={projects} loading={loading} />
      <SkillsSection published={published} />
      <AboutSection />
      <ClientsMarquee />
    </div>
  );
}

/* -------------------------------------------------------------- portfolio */

function PortfolioView() {
  const { data, error, loading, reload } = useApi('/projects?limit=100');
  const projects = data?.items ?? [];
  const [params, setParams] = useSearchParams();

  // The chosen discipline lives in the URL rather than in component state, so
  // the navigation menu can link straight to one, and the choice survives a
  // refresh, the back button and a shared link.
  const filter = params.get('discipline') ?? 'All';
  const setFilter = (next) => setParams(next === 'All' ? {} : { discipline: next }, { replace: true });

  // The chips come from the disciplines actually present, so they never offer a
  // category with nothing behind it, in the site's own order (DISCIPLINES).
  // A discipline named in the URL is honoured even when nothing matches it,
  // and the page says so rather than silently showing everything.
  const categories = useMemo(
    () => ['All', ...DISCIPLINES.filter((d) => projects.some((p) => p.discipline === d))],
    [projects],
  );
  const listed = filter === 'All' ? projects : projects.filter((p) => p.discipline === filter);
  // The grid is photographs, so a project without one stays out of it.
  const shown = listed.filter((p) => p.coverImage);

  // The band under the header, and what changes when a chip is pressed: the
  // cover of the first project in whatever is on screen. Taken from the shown
  // list rather than from a table of one image per discipline, so a discipline
  // added in the dashboard arrives with a picture already, and pressing All
  // goes back to the newest work rather than to a stand-in.
  //
  // It holds its last good value while a filter with no photograph is chosen,
  // which is steadier than the band emptying.
  const banner = useMemo(
    () => shown.find((p) => p.coverImage)?.coverImage || projects.find((p) => p.coverImage)?.coverImage || '',
    [shown, projects],
  );

  return (
    <div className="animate-rise">
      {/* A short photographic band under the header: the discipline being
          looked at. The velvet scrim keeps the header's pill legible over
          whatever photograph it is. */}
      <div aria-hidden="true" className="relative h-[calc(var(--nav-h)+7rem)] bg-luxury-velvet">
        {banner && (
          <img
            key={banner}
            {...fit(banner, '100vw')}
            alt=""
            loading="eager"
            decoding="async"
            className="h-full w-full animate-fade object-cover object-center opacity-60"
          />
        )}
        <span className="absolute inset-0 bg-linear-to-t from-luxury-velvet via-luxury-velvet/55 to-luxury-velvet/35" />
      </div>

      {/* The heading and the filters share one row on the page beneath the
          band, so the first projects are on screen without scrolling. On the
          header's gutter, so the heading stands on the logo's left edge. */}
      <header className={`${GUTTER} flex flex-wrap items-end justify-between gap-x-12 gap-y-6 py-8 lg:py-10`}>
        <h1 className={`${T.d3} heading-rule`}>Built work, plate by plate.</h1>

        {categories.length > 1 && (
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setFilter(c)}
                aria-pressed={filter === c}
                className={FILTER}
              >
                {c}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* The same windows as the home page's Portfolio row, with a narrow gap
          in the page's own cream between them and the same narrow margin at
          the page's edges, continuing for as many rows as there is work. */}
      <div className="px-1.5">
        {listed.length === 0 && (
          <div className="pt-16 px-section">
            {loading && <Loading label="Loading the work" />}
            {error && <Failed error={error} onRetry={reload} />}
            {!loading && !error && projects.length === 0 && (
              <Empty>Nothing is published yet. Add a project in the dashboard and it appears here.</Empty>
            )}
            {!loading && projects.length > 0 && listed.length === 0 && (
              <Empty>No work published under that category yet.</Empty>
            )}
          </div>
        )}

        {shown.length > 0 && (
          <div className="grid grid-cols-1 gap-1.5 md:grid-cols-2 lg:grid-cols-3">
            {shown.map((p) => (
              <ShowcasePanel key={p.id} project={p} height="h-[60svh] min-h-[22rem] md:h-[62svh]" heading="h2" />
            ))}
          </div>
        )}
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
        <button ref={closeRef} type="button" onClick={onClose} className={`${LB_CTL} px-5 py-2.5`} aria-label="Close the photograph">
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
            <button type="button" onClick={() => onIndex((index - 1 + count) % count)} className={`${LB_CTL} btn-round grid h-11 w-11 place-items-center`} aria-label="Previous photograph">
              <ArrowLeft size={16} strokeWidth={STROKE} />
            </button>
            <button type="button" onClick={() => onIndex((index + 1) % count)} className={`${LB_CTL} btn-round grid h-11 w-11 place-items-center`} aria-label="Next photograph">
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
          {/* The title, its details and the summary are centred on the page;
              the long description below stays ranged left for reading. */}
          {/* The title is one line from md. Titles come from the dashboard at
              any length, so it is set at d1's size or, for a long one, the size
              at which its characters fit the page (about half an em each in
              Cormorant), whichever is smaller. On a phone it wraps instead. */}
          <header className="mx-auto mt-14 max-w-[24ch] text-center md:max-w-none">
            <h1
              style={{ '--title-len': Math.max(tx(project.title).length, 1) }}
              className={`${T.d1} md:whitespace-nowrap md:text-[length:min(5rem,6vw,calc(92vw/(var(--title-len)*0.5)))]`}
            >
              {tx(project.title)}
            </h1>
            <p className={`${SOFT} mt-8 text-[1.1875rem]`}>{projectMeta(project)}</p>
          </header>

          {project.summary && (
            <p className={`${MID} ${T.lede} mx-auto mt-12 max-w-[58ch] text-center text-balance`}>{tx(project.summary)}</p>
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
  return (
    <div className="animate-rise">
      {/* One word close under the header, then the bays straight after it,
          the two together exactly one screen from lg so nothing needs
          scrolling to read. BayScroller sizes its list to the screen's height
          so every bay fits, and on a screen too short even for that the list
          scrolls inside itself rather than running over the section below.
          With bays published the
          heading is drawn by BayScroller, on one line with the chosen bay's
          title. Both share the header's 2vw gutter from md, so they stand on
          the logo's left edge. */}
      <div className="flex flex-col pt-[calc(var(--nav-h)+1rem)] lg:h-svh">
        {services.length > 0 ? <BayScroller services={services} /> : (
          <div className={`${GUTTER}`}>
            <h1 className={T.d2}>Expertise</h1>
            <div className="mt-14">
              {loading && <Loading label="Loading the bays" />}
              {error && <Failed error={error} />}
              {!loading && !error && (
                <Empty>Nothing published yet. Add a bay in the dashboard and it appears here.</Empty>
              )}
            </div>
          </div>
        )}
      </div>

      <CompetenciesSection />
      <ProcessSection />
      <FaqSection />
    </div>
  );
}

/* The brochure's Skills and Tools page: what the practice is competent in,
   and the software it draws in. Taller than a screen on a phone, so it is not
   held to one the way the sections around it are. */
function CompetenciesSection() {
  return (
    <section className="px-section py-[max(4rem,10svh)]" aria-labelledby="competencies">
      <div className="grid gap-[5svh] lg:grid-cols-[0.8fr_1.2fr] lg:gap-24">
        <div>
          <h2 id="competencies" className={`${EXP_HEADING} heading-rule max-w-[16ch]`}>Skills and tools.</h2>
          <p className={`${MID} ${T.body} mt-8 max-w-[44ch]`}>
            We continuously adopt the latest technologies, materials, systems and processes to
            strengthen construction, protection and the rehabilitation of existing structures.
          </p>
        </div>

        <div className="grid gap-12">
          <div>
            <Meta className={`${SOFT} block`}>Core competencies</Meta>
            <ul className="mt-5 grid border-t border-luxury-linen sm:grid-cols-2 sm:gap-x-10">
              {COMPETENCIES.map((c) => (
                <li key={c} className={`${MID} ${T.body} border-b border-luxury-linen py-3`}>{c}</li>
              ))}
            </ul>
          </div>
          <div>
            <Meta className={`${SOFT} block`}>Software</Meta>
            <dl className="mt-5 grid border-t border-luxury-linen sm:grid-cols-2 sm:gap-x-10">
              {SOFTWARE.map((t) => (
                <div key={t.name} className="flex items-baseline justify-between gap-6 border-b border-luxury-linen py-3">
                  <dt className={`${INK} ${T.body} whitespace-nowrap font-normal`}>{t.name}</dt>
                  <dd className={`${SOFT} ${T.body} text-right`}>{t.use}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}

/* How a project runs, in the order it runs. Numbered like the bays rather than
   labelled "Phase 1", which the render check rejects as a generic step label;
   the number is a figure and the name says what happens. */
const PROCESS = [
  {
    title: 'Discovery & Consultation',
    body: 'We walk through your home, evaluate its structural potential, define your aesthetic goals, and establish a clear budget framework.',
  },
  {
    title: 'Design Concept & Development',
    body: 'We present comprehensive spatial floor plans, curated material swatches, and custom mood boards to lock in the creative vision.',
  },
  {
    title: 'Detailed Sourcing & Specification',
    body: 'Our team designs detailed cabinetry drawings, selects exact fixtures, and renders 3D views so you can visualize every final detail.',
  },
  {
    title: 'Construction Oversight & Installation',
    body: 'We coordinate directly with builders, manage freight logistics, and handle full-service white-glove installation right up to reveal day.',
  },
];

function ProcessSection() {
  return (
    <section className={`${EXP_SCREEN} bg-luxury-creamSoft`} aria-labelledby="process">
      <h2 id="process" className={`${EXP_HEADING} heading-rule max-w-[20ch]`}>The signature process.</h2>

      {/* The rules between phases are the list's own background showing
          through a one pixel gap, so they meet cleanly at every breakpoint. */}
      <ol className="mt-[5svh] grid gap-px border border-luxury-linen bg-luxury-linen md:min-h-0 md:flex-1 md:grid-cols-2 md:grid-rows-2 lg:grid-cols-4 lg:grid-rows-1">
        {PROCESS.map((phase, i) => (
          <li key={phase.title} className="flex flex-col bg-luxury-creamSoft px-[clamp(1.25rem,2.2vw,2rem)] py-[3.5svh]">
            <span className={`${SOFT} font-serif text-[clamp(1.4rem,4.5svh,2.2rem)] font-normal leading-none`}>{bayNumber(i)}</span>
            <h3 className="mt-[3svh] font-serif text-[clamp(1.1rem,3.2svh,1.5rem)] font-normal leading-[1.2] md:mt-auto">{phase.title}</h3>
            <p className={`${MID} mt-[1.6svh] text-[clamp(1rem,2.7svh,1.1875rem)] leading-[1.55]`}>{phase.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

const FAQS = [
  {
    q: 'When should I bring you onto the project?',
    a: 'The earlier, the better. Hiring us before or alongside your architect ensures spatial layouts and electrical planning align perfectly with your interior goals.',
  },
  {
    q: 'Do you work with my preferred contractor?',
    a: 'Absolutely. We regularly collaborate with external builders, architects, and trades, providing comprehensive design documentation to make their jobs easier.',
  },
  {
    q: 'How do you charge for your design services?',
    a: 'Depending on the scope, we utilize a flat design fee based on square footage or a transparent hourly rate for custom consultations. We outline all costs clearly in our initial proposal.',
  },
];

/* Native <details>, so the answers are in the server render, open without
   script, and the browser handles the keyboard and the expanded state. */
function FaqSection() {
  return (
    <section className={`${EXP_SCREEN} justify-center`} aria-labelledby="faq">
      <div className="grid gap-[5svh] lg:grid-cols-[0.8fr_1.2fr] lg:gap-24">
        <h2 id="faq" className={`${EXP_HEADING} heading-rule max-w-[14ch] md:max-w-none md:whitespace-nowrap`}>Questions, answered.</h2>

        <div className="border-t border-luxury-linen">
          {FAQS.map((item) => (
            <details key={item.q} className="group border-b border-luxury-linen">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-8 py-[3svh] [&::-webkit-details-marker]:hidden">
                <span className="font-serif text-[clamp(1.1rem,3.2svh,1.5rem)] font-normal leading-[1.25]">{item.q}</span>
                <Plus
                  size={18}
                  strokeWidth={STROKE}
                  aria-hidden="true"
                  className="shrink-0 transition-transform duration-[420ms] ease-out group-open:rotate-45"
                />
              </summary>
              <p className={`${MID} max-w-[60ch] pb-[3svh] text-[clamp(1rem,2.8svh,1.1875rem)] leading-[1.6]`}>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

// Each section added around the bays is exactly one screen from md up: the
// header's height is paid for in the top padding, the rest of the spacing is
// in svh, and the content shares what is left. Phones stack too much to fit a
// screen, so there it is at least one and grows with what it holds.
const EXP_SCREEN = 'flex min-h-svh flex-col px-section pt-[calc(var(--nav-h)+5svh)] pb-[6svh] md:h-svh md:min-h-0 md:overflow-hidden';
// Display type that also answers to the screen's height, so a short laptop
// window shrinks the heading instead of pushing the content off the bottom.
const EXP_HEADING = 'font-serif font-normal text-[clamp(1.8rem,min(3.3vw,6.5svh),2.8rem)] leading-[1.1] tracking-[-0.014em] text-balance';

/* The bays as the deck's list and detail, one bay at a time.
 *
 * From lg the published bays are a list of names down the left, behind a
 * hairline, standing still in the page; the chosen one fills the right in
 * full: its title, its photograph, its text, and what it covers, set off by
 * a bronze rule. Choosing another name swaps the detail in place. The deck
 * leaves the numbers out of the list and puts no heading over it. Below lg
 * the list sits above the detail, and choosing a bay brings the detail up.
 *
 * The nav's Expertise menu links `#bay-01` and so on. Each bay keeps an
 * empty anchor of that name at the top of the block, so the page lands on
 * it, and the hash chooses which bay shows. Before hydration, and in the
 * SSR pass, the first bay is the one shown. */
function BayScroller({ services }) {
  const { hash } = useLocation();
  const [active, setActive] = useState(0);

  useEffect(() => {
    const m = /^#bay-(\d+)$/.exec(hash);
    if (!m) return;
    const i = Number(m[1]) - 1;
    if (i >= 0 && i < services.length) setActive(i);
  }, [hash, services.length]);

  const choose = (i) => {
    setActive(i);
    // On a phone the detail is below the list, out of sight.
    if (window.matchMedia?.('(max-width: 1023px)').matches) scrollToHash('#bay-detail');
  };

  const at = Math.min(active, services.length - 1);
  const bay = services[at];
  const n = bayNumber(at);
  const lines = Array.isArray(bay.lines) ? bay.lines : [];

  return (
    <div className={`${GUTTER} relative pb-[max(5rem,8vw)] lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:pb-[4svh]`}>
      {services.map((s, i) => (
        <span key={s.id} id={`bay-${bayNumber(i)}`} aria-hidden="true" className="absolute top-0 scroll-mt-[calc(var(--nav-h)+2rem)]" />
      ))}

      {/* Two rows from lg, after the reference picture: the page's heading
          and the chosen bay's title on one line, then the list beside the rest
          of the bay, with one bronze hairline between the columns from the
          title line down. Below lg it reads heading, list, title, bay. */}
      <div className="relative grid gap-y-6 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(14rem,21rem)_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:gap-y-[3svh]">
        <span aria-hidden="true" className="pointer-events-none hidden border-l border-luxury-accent/60 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:block" />

        <h1 className={`${T.d2} lg:col-start-1 lg:row-start-1 lg:self-end`}>Expertise</h1>

        <h2 key={`t-${bay.id}`} className={`${T.d2} order-3 mt-6 animate-fade lg:order-none lg:col-start-2 lg:row-start-1 lg:mt-0 lg:self-end lg:pl-12`}>{tx(bay.title)}</h2>

        {/* From lg the rows are sized by the screen's height, so all nine
            bays fit beside the photograph on a laptop. The column is wide
            enough that the longest title stays on one line. On a screen too
            short even for that, the list scrolls inside itself:
            data-lenis-prevent gives it the wheel. */}
        <ul role="tablist" aria-label="Our expertise" aria-orientation="vertical" data-lenis-prevent="" className="scroll-pill order-2 lg:order-none lg:col-start-1 lg:row-start-2 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:pr-8">
          {services.map((s, i) => (
            <li key={s.id} className="border-b border-luxury-linen py-1 lg:py-[clamp(0.0625rem,0.4svh,0.25rem)]">
              <button
                type="button"
                role="tab"
                id={`bay-tab-${bayNumber(i)}`}
                aria-selected={i === at}
                aria-controls="bay-detail"
                onClick={() => choose(i)}
                className={`w-full rounded-[6px] px-3.5 py-2.5 text-left font-serif text-[1.125rem] font-normal leading-[1.3] transition-colors duration-300 lg:py-[clamp(0.25rem,0.9svh,0.625rem)] lg:text-[clamp(0.95rem,2.6svh,1.125rem)] ${
                  i === at ? 'bg-luxury-select text-luxury-velvet' : 'text-luxury-velvet/85 hover:bg-luxury-select/50 hover:text-luxury-velvet'
                }`}
              >
                {tx(s.title)}
              </button>
            </li>
          ))}
        </ul>

        <article
          id="bay-detail"
          role="tabpanel"
          aria-label={tx(bay.title)}
          key={bay.id}
          className="order-4 min-w-0 scroll-mt-[calc(var(--nav-h)+2rem)] animate-fade lg:order-none lg:col-start-2 lg:row-start-2 lg:flex lg:min-h-0 lg:flex-col lg:pl-12"
        >
          {/* Softly rounded and centred over the words, with no mat, as in
              the reference picture. From lg it takes whatever height the
              words leave, so the whole bay fits the screen. */}
          <div className="mx-auto w-full max-w-[48rem] lg:min-h-[4.5rem] lg:flex-1">
            <Plate src={bay.image || STOCK.bays[n]} label={tx(bay.title)} sublabel={`Bay ${n}`} tone={at} ratio="aspect-[12/5] lg:aspect-auto lg:h-full" className="rounded-[10px]" bare />
          </div>

          <p className={`${MID} mt-8 max-w-[72ch] shrink-0 text-[1.125rem] leading-[1.65] lg:mt-[2.5svh] lg:text-[clamp(0.95rem,2.1svh,1.125rem)]`}>{tx(bay.body)}</p>

          {(lines.length > 0 || bay.material) && (
            <div className="mt-8 shrink-0 border-l-2 border-luxury-accent pl-6 lg:mt-[2.5svh]">
              <h3 className="font-label text-[13px] font-medium uppercase tracking-[0.24em] text-luxury-velvet">
                Our {tx(bay.title)} capabilities
              </h3>
              {/* What the bay covers, as one sentence, as in the picture. */}
              {lines.length > 0 && (
                <p className={`${MID} mt-2 max-w-[80ch] text-[1.0625rem] leading-[1.6] lg:mt-[1svh] lg:text-[clamp(0.95rem,2.1svh,1.0625rem)]`}>{asSentence(lines)}</p>
              )}
              {bay.material && (
                <p className={`${MID} mt-5 max-w-[60ch] font-serif text-[1.25rem] font-normal italic leading-[1.5]`}>{tx(bay.material)}</p>
              )}
            </div>
          )}
        </article>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ about */

function AboutView() {
  const { data, error, loading } = useApi('/documents?limit=20');
  const documents = data?.items ?? [];

  return (
    // The About page keeps the wider 8vw gutter at every width, rather than
    // the header's 2vw that GUTTER takes from md.
    <div className="animate-rise px-section pt-28 lg:pt-36">
      {/* One line from md: at the d1 size it is wider than a laptop screen,
          so from md it is sized to the width it has to fit. */}
      <h1 className={`${T.d1} heading-rule max-w-[20ch] md:max-w-none md:whitespace-nowrap md:text-[min(5rem,4.3vw)]`}>The hands that build what the mind draws.</h1>

      <div className="mt-20 grid gap-16 lg:mt-24 lg:grid-cols-[1.1fr_0.9fr] lg:gap-24">
        <div className="max-w-[66ch]">
          {/* The brochure's About Us page, in its words. */}
          <p className={PROSE_P}>
            We are a professional company of interior designers and civil consultants, established
            in {CONTACT.established}, with a proven track record of excellence and trust.
          </p>
          <p className={PROSE_P}>
            Bhanu Enterprise is a contracting and execution team that partners with architects and
            designers to bring concepts to life. We manage on-site execution, coordination and
            finishing, with a strong commitment to quality, precision and timely delivery.
          </p>
          <p className={PROSE_P}>
            With experience across residential and commercial projects, we handle complex civil works
            through skilled manpower, well-equipped machinery, and experienced engineers and
            supervisors. From planning to completion, we ensure every project is delivered with care,
            accuracy and consistency.
          </p>
          <p className={PROSE_P}>
            We are committed to using the latest technologies, materials, systems and construction
            methods to improve quality, strengthen durability, and support the rehabilitation of
            existing structures.
          </p>
          <p className={`${INK} ${T.d4} mt-10`}>
            Our specialty is making utility feel premium. Quality is our legacy: we build quality
            that outlives cost.
          </p>
        </div>

        <aside>
          <div className="border border-luxury-linen bg-luxury-creamSoft p-2">
            <Plate src="/work/team/anil-chitroda.jpg" label="Anil Chitroda" sublabel="Founder" toneKey="founder" ratio="aspect-[4/5]" />
          </div>
          <div className="mt-8 border-t border-luxury-linen pt-8">
            <p className={`${INK} ${T.d4}`}>Anil Chitroda, Founder</p>
            <p className={`${MID} mt-4 text-[1.25rem] leading-[1.75]`}>
              Design and execution expertise: interior detailing, from lighting and materials to
              finishes and space planning, with a focus on practical, polished execution.
            </p>
            <dl className="mt-10 grid gap-6">
              <div>
                <dt className={`${T.meta} ${SOFT}`}>Founded</dt>
                <dd className={`${T.d4} mt-2`}>{CONTACT.established}</dd>
              </div>
              <div>
                <dt className={`${T.meta} ${SOFT}`}>Practice</dt>
                <dd className={`${T.d4} mt-2`}>Interior designers and civil consultants</dd>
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

      <div className="mx-auto mt-24 flex max-w-[54ch] flex-col items-center text-center lg:mt-32">
        <h2 className={`${T.d3} heading-rule`}>Work with us.</h2>
        <p className={`${MID} ${T.body} mt-6`}>
          We look for site engineers, supervisors and craftspeople who care about the half of the job
          nobody sees. You learn on live sites, next to people who have done it for years, and you
          are trusted with the detail as soon as you show you can hold it.
        </p>
        <Link to="/careers" className={`${BTN_OUTLINE} mt-9`}>
          Join us
          <ArrowUpRight size={13} strokeWidth={STROKE} aria-hidden="true" />
        </Link>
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
      <h1 className={`${T.d1} heading-rule max-w-[20ch]`}>Notes from the site.</h1>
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
                    {post.excerpt && <p className={`${SOFT} mt-3 max-w-[42ch] text-[1.125rem] leading-[1.7]`}>{tx(post.excerpt)}</p>}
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
          {/* Set as a project's title is: centred with its details, one line
              from md at d1's size or the size a long title fits at. */}
          <header className="mx-auto mt-14 max-w-[28ch] text-center md:max-w-none">
            <h1
              style={{ '--title-len': Math.max(tx(post.title).length, 1) }}
              className={`${T.d1} md:whitespace-nowrap md:text-[length:min(5rem,6vw,calc(92vw/(var(--title-len)*0.5)))]`}
            >
              {tx(post.title)}
            </h1>
            <p className={`${SOFT} mt-8 text-[1.1875rem]`}>
              {[tx(post.kind), tx(post.author), post.publishedAt ? formatDate(post.publishedAt) : null].filter(Boolean).join('. ')}
            </p>
          </header>

          <div className="mt-16">
            <Plate src={post.coverImage} label={tx(post.kind)} toneKey={post.slug} ratio="aspect-[16/9]" large />
          </div>

          {/* The entry's words stand in a column centred under its title, set
              justified so each paragraph is a squared block. Hyphenation
              (the page is lang="en") keeps the word spacing even; the last
              line of a paragraph stays ranged left, as justified text does. */}
          {post.excerpt && <p className={`${MID} mx-auto mt-16 max-w-[58ch] text-justify hyphens-auto text-[1.375rem] leading-[1.75]`}>{tx(post.excerpt)}</p>}
          {post.content && <div className="mt-12"><Prose text={post.content} className="mx-auto text-justify hyphens-auto" /></div>}

          {tags.length > 0 && (
            <div className="mt-20 flex flex-wrap justify-center gap-x-8 gap-y-3 border-t border-luxury-linen pt-8">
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
      <h1 className={`${T.d1} heading-rule max-w-[20ch] md:max-w-none md:whitespace-nowrap`}>There is room for a few more.</h1>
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
                <p className={`${SOFT} text-[1.1875rem]`}>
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

/**
 * A role application, taken the way an enquiry is (EnquiryDialog): Gmail is
 * opened in the submit handler, before the request, so no popup blocker
 * stops it, with the application written out for the applicant to attach a
 * CV and send. The copy goes to the dashboard's Applications inbox
 * (source `careers`), stamped with the time it arrived.
 */
function ApplyForm({ role, className = '' }) {
  const [state, setState] = useState('idle');
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(null);
  const [href, setHref] = useState('');

  const onSubmit = async (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const get = (k) => String(data.get(k) ?? '').trim();

    const next = {};
    if (!get('name')) next.name = 'Please tell us your name.';
    if (!get('email')) next.email = 'We need an address to reply to.';
    else if (!emailOk(get('email'))) next.email = 'Enter a valid email address.';
    if (!get('message')) next.message = 'A short note about your experience is enough.';
    setErrors(next);
    if (Object.keys(next).length) return;

    const details = { role, name: get('name'), email: get('email'), phone: get('phone'), experience: get('message') };
    const draft = applicationGmailHref(details);
    setHref(draft);
    window.open(draft, '_blank', 'noopener');

    setState('sending');
    try {
      await api.post('/enquiries', {
        name: details.name,
        email: details.email,
        phone: details.phone,
        subject: `Application: ${role}`,
        message: details.experience,
        source: 'careers',
        website: get('website'),
      });
      setSaved(new Date());
    } catch {
      // No API behind the site, or it refused: the email is open regardless.
      setSaved(false);
    }
    setState('sent');
  };

  if (state === 'sent') {
    return (
      <div role="status" className={className}>
        <p className={`${INK} ${T.d4}`}>
          {saved
            ? `Thank you. We have your application, received ${saved.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}.`
            : 'Your application is written out in Gmail.'}
        </p>
        <p className={`${SOFT} ${T.body} mt-4 max-w-[40ch]`}>
          {saved
            ? 'Gmail has opened in a new tab with it written out. Attach your CV and send it from there.'
            : 'We could not keep a copy on the site just now, so please attach your CV and send the email from Gmail.'}
        </p>
        <a href={href} target="_blank" rel="noopener noreferrer" className={`${BTN_OUTLINE} mt-8`}>
          Open Gmail again
          <ArrowUpRight size={13} strokeWidth={STROKE} aria-hidden="true" />
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className={`relative flex flex-col gap-[clamp(0.9rem,2.6svh,2rem)] ${className}`}>
      <div className="grid gap-[clamp(0.9rem,2.6svh,2rem)] sm:grid-cols-2 sm:gap-x-8">
        <Field label="Name" name="name" required error={errors.name} autoComplete="name" />
        <Field label="Email" name="email" type="email" required error={errors.email} autoComplete="email" />
        <Field label="Phone" name="phone" type="tel" autoComplete="tel" />
      </div>
      <Field label="Where you have worked" name="message" textarea rows={4} grow required error={errors.message} />
      <Honeypot id="apply-website" />
      <button type="submit" disabled={state === 'sending'} className={`${BTN_SOLID} shrink-0`}>
        {state === 'sending' ? 'Opening Gmail' : 'Apply in Gmail'}
        <ArrowUpRight size={14} strokeWidth={STROKE} aria-hidden="true" />
      </button>
    </form>
  );
}

/**
 * A role, with the application beside it. From lg the Apply panel starts at
 * the top of the page and is held to exactly one screen below the header,
 * sticky while the description scrolls, so the whole form is always in view;
 * its message box takes the height the fields leave. Below lg the panel
 * follows the description, and an Apply button near the top jumps to it.
 */
function JobDetailView({ slug }) {
  const { data, error, loading, reload } = useApi(`/jobs/${slug}`);
  const job = data?.item ?? null;
  const list = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);

  const back = (
    <Link to="/careers" className={BACK_LINK}>
      <ArrowLeft size={13} strokeWidth={STROKE} aria-hidden="true" />
      All roles
    </Link>
  );

  return (
    <div className={`animate-rise ${GUTTER} pt-28 lg:pt-[calc(var(--nav-h)+2rem)]`}>
      {!job && back}
      {loading && <div className="mt-16"><Loading label="Loading the role" /></div>}
      {error && <div className="mt-16"><Failed error={error} onRetry={reload} /></div>}

      {job && (
        <div className="grid gap-16 lg:grid-cols-[1.15fr_0.85fr] lg:gap-24">
          <div className="lg:pt-8">
            {back}
            <header className="mt-14 max-w-[24ch]">
              <h1 className={T.d1}>{tx(job.title)}</h1>
              <p className={`${SOFT} mt-8 text-[1.1875rem]`}>
                {[job.department, job.employmentType, job.location, tx(job.experience),
                  job.openings > 1 ? `${job.openings} openings` : null].filter(Boolean).join('. ')}
              </p>
              {job.closesAt && <p className={`${SOFT} mt-3 text-[1.125rem]`}>Applications close {formatDate(job.closesAt)}.</p>}
              <a
                href="#apply"
                onClick={(e) => { e.preventDefault(); scrollToHash('#apply'); }}
                className={`${BTN_OUTLINE} mt-10 lg:hidden`}
              >
                Apply for this role
                <ArrowRight size={13} strokeWidth={STROKE} aria-hidden="true" />
              </a>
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

          <aside
            id="apply"
            className="scroll-mt-[calc(var(--nav-h)+1rem)] lg:sticky lg:top-[calc(var(--nav-h)+2rem)] lg:flex lg:h-[calc(100svh-var(--nav-h)-3rem)] lg:flex-col lg:self-start"
          >
            <div className="flex min-h-0 flex-1 flex-col border-t border-luxury-linen pt-[clamp(1rem,3svh,2rem)]">
              <h2 className={`${T.d3} heading-rule shrink-0`}>Apply</h2>
              <p className={`${SOFT} mt-[clamp(0.75rem,2svh,1rem)] max-w-[40ch] shrink-0 text-[1.0625rem] leading-[1.6] lg:[@media(max-height:720px)]:hidden`}>
                Tell us where you have worked. Gmail opens with it written out, ready for your CV.
              </p>
              <ApplyForm role={tx(job.title)} className="mt-[clamp(1rem,3svh,2.5rem)] min-h-0 flex-1" />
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
 * The /contact page's content. The enquiry is an email the reader sends: the
 * button takes their details in a short form, keeps a copy for the dashboard,
 * and opens it as a Gmail draft written out (EnquiryDialog). The details on
 * the left stay for anyone who would rather call or visit. The caller
 * supplies the gutter.
 */
function ContactBlock({ heading, id }) {
  return (
    <div id={id}>
      <h2 className={`${T.d1} heading-rule max-w-[18ch] md:max-w-none md:whitespace-nowrap`}>{heading}</h2>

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
            <p className={`${SOFT} mt-4 text-[1.1875rem]`}>{CONTACT.contactPerson}. Landline {CONTACT.landline}.</p>
          </div>
        </div>

        <div className="border-t border-luxury-linen pt-8">
          <Meta className={SOFT}>Enquiry</Meta>
          <p className={`${T.d3} mt-4 max-w-[24ch]`}>Tell us about the project in an email.</p>
          <p className={`${SOFT} mt-6 max-w-[42ch] text-[1.1875rem] leading-[1.65]`}>
            The button asks for the name of your practice, where the project sits and a line on
            its scope, keeps a copy, and opens it in Gmail ready to send. We reply within two
            working days.
          </p>
          <EnquiryButton source="enquiry-contact" className={`${BTN_SOLID} mt-10`}>
            Make an enquiry
            <ArrowUpRight size={14} strokeWidth={STROKE} aria-hidden="true" />
          </EnquiryButton>

          {/* The same enquiry for readers who would rather message than write.
              Opens a WhatsApp chat with the first line already typed
              (WHATSAPP_HREF, lib/contact.js). */}
          <div className="mt-16 border-t border-luxury-linen pt-8">
            <Meta className={SOFT}>WhatsApp</Meta>
            <p className={`${T.d3} mt-4 max-w-[24ch]`}>Or send us a message.</p>
            <p className={`${SOFT} mt-6 max-w-[42ch] text-[1.1875rem] leading-[1.65]`}>
              The chat opens with the first line already written. Add a photograph or a drawing
              if you have one to hand.
            </p>
            <a
              href={WHATSAPP_HREF}
              target="_blank"
              rel="noopener noreferrer"
              className={`${BTN_OUTLINE} mt-10`}
            >
              Message on WhatsApp
              <MessageCircle size={14} strokeWidth={STROKE} aria-hidden="true" />
            </a>
          </div>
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
   offer a category a project could not be filed under, in the order the site
   lists them: Residential, Commercial, Hospitality, then Additional for
   everything else. */
const DISCIPLINES = ['Residential', 'Commercial', 'Hospitality', 'Additional'];

/* What the pill carries. Home stays in it alongside the header's logo: the
   collapsed pill names the page you are on, and Home is that name on the front.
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
  'font-label text-[11px] font-medium uppercase tracking-[0.18em] whitespace-nowrap';

// A menu card's name wraps, so it drops the pill's whitespace-nowrap.
const PILL_CARD_LABEL = 'font-label text-[10px] font-medium uppercase leading-[1.5] tracking-[0.16em]';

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
  'font-label text-[11px] font-semibold uppercase tracking-[0.18em] whitespace-nowrap [text-shadow:0_0_14px_rgb(var(--lx-light-rgb)/0.95),0_0_5px_rgb(var(--lx-light-rgb)/0.9),0_1px_0_rgb(var(--lx-light-rgb)/0.95)]';

/**
 * The main navigation bar: the practice's logo on the left, then the links
 * (BarNav) and Contact as a button together on the right. Fixed, with a
 * frosted white ground at the top of the page, so
 * the home hero still reads through it but the logo keeps a surface to sit on
 * whatever the photograph is doing; once the page has moved the ground
 * thickens. It has no bottom edge: a mask fades the ground (and its blur)
 * out over its last 112px, running 48px past the bar into a section's top
 * padding. The stops ease the fall-off rather than running a straight ramp,
 * which reads as a band with two visible ends.
 *
 * The logo is the inline mark plus the name set in type, not the supplied
 * PNG: that file's "enterprise" is cream, drawn for a dark ground, and would
 * vanish on this one. The full name shows at every width; on a
 * phone it is set a size smaller and a little tighter so it clears the
 * hamburger down to a 320px screen.
 *
 * Over the home hero (`[data-hero]`) there is no ground at all: the carousel
 * runs clear to the top edge, and the ground fades in once the hero's bottom
 * has passed under the bar. Pages without a hero keep it from the start.
 * With no ground, the type takes its ink from the slide under it (BAR_INK):
 * cream over a photograph or the velvet plate, velvet over the light plates.
 *
 * The bar's ground is pointer-events-none, and only the logo, the links and
 * the button take the pointer, so the strip between them never blocks the page.
 */
function SiteHeader({ pathname, services }) {
  const [scrolled, setScrolled] = useState(false);
  const [overHero, setOverHero] = useState(pathname === '/');
  // The hero says on `data-hero-ink` whether its current slide wants light
  // type over it. It changes with every slide, not with the scroll, so an
  // observer picks it up as well as the scroll handler.
  const [heroInk, setHeroInk] = useState('dark');
  const barRef = useRef(null);

  useEffect(() => {
    const sync = () => {
      setScrolled(window.scrollY > 24);
      const hero = document.querySelector('[data-hero]');
      const barBottom = barRef.current ? barRef.current.getBoundingClientRect().bottom : 0;
      setOverHero(Boolean(hero) && hero.getBoundingClientRect().bottom > barBottom);
      setHeroInk(hero?.getAttribute('data-hero-ink') === 'light' ? 'light' : 'dark');
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-hero-ink'] });
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
    };
  }, [pathname]);

  // Off the hero the bar stands on its translucent cream ground, so it takes the page ink.
  const ink = overHero && heroInk === 'light' ? BAR_INK.photo : BAR_INK.page;

  return (
    <header data-nav="bar" className="pointer-events-none fixed inset-x-0 top-0 z-40">
      <span
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-[calc(var(--nav-h)+36px)] transition-[opacity,background-color,backdrop-filter] duration-500 ease-out [mask-image:linear-gradient(to_bottom,#000_0,#000_calc(100%-80px),rgba(0,0,0,0.92)_calc(100%-64px),rgba(0,0,0,0.74)_calc(100%-48px),rgba(0,0,0,0.5)_calc(100%-33px),rgba(0,0,0,0.26)_calc(100%-19px),rgba(0,0,0,0.08)_calc(100%-7px),transparent_100%)] ${
          overHero
            ? 'opacity-0'
            : scrolled
            ? 'bg-[rgb(var(--lx-light-rgb)/0.62)] backdrop-blur-md [@media(prefers-reduced-transparency:reduce)]:bg-luxury-cream'
            : 'bg-[rgb(var(--lx-light-rgb)/0.48)] backdrop-blur-sm [@media(prefers-reduced-transparency:reduce)]:bg-luxury-cream'
        }`}
      />

      <div ref={barRef} className="relative mt-2.5 grid h-11 grid-cols-[1fr_auto] items-center gap-2 px-section md:px-[2vw] sm:mt-3 lg:grid-cols-[1fr_auto_auto] lg:gap-4">
        <Link
          to="/"
          aria-label="Bhanu Enterprise, home"
          className="pointer-events-auto flex items-center gap-3 justify-self-start py-1"
        >
          <LogoMark className={`h-[30px] w-[36px] shrink-0 ${ink.mark}`} />
          {/* The original wordmark artwork, as the deck asks, in the version
              drawn for the ground under it: cream "enterprise" over a
              photograph, the supplied grey one (Logo Trace-02.svg) on the
              cream bar. */}
          <img
            src={ink.wordmark}
            alt=""
            width={ink === BAR_INK.photo ? 4213 : 1860}
            height={ink === BAR_INK.photo ? 575 : 186}
            // The PNG carries wide margins round its letters and the SVG is
            // cropped to them, so the SVG is set shorter and nudged right:
            // the letters then land at the same size and place as on the hero.
            className={`w-auto ${ink === BAR_INK.photo ? '-ml-1 h-[22px] sm:h-[26px]' : 'ml-1 h-[15px] sm:ml-1.5 sm:h-[17.5px]'}`}
          />
        </Link>

        <BarNav pathname={pathname} services={services} ink={ink} />

        <Link to="/contact" data-nav="contact" className={`${NAV_BTN} ${ink.button} pointer-events-auto hidden justify-self-end lg:inline-flex`}>
          Contact
          <ArrowUpRight size={14} strokeWidth={STROKE} aria-hidden="true" />
        </Link>
      </div>

      {/* The floating pill, retired for the centred bar. Restore it by
          uncommenting PillNav below, dropping BarNav and the Contact button
          above, and putting the bar back to a plain flex row.
      <PillNav pathname={pathname} services={services} /> */}
    </header>
  );
}

/* The bar's type stands on the page with no ground behind it while it is over
   the hero, so it comes in two inks. `page` is velvet with a cream halo, for
   the cream sections and the travertine ground. `photo` is cream with a soft
   velvet halo, for a photograph or the velvet plate. The Contact button keeps
   its own material either way and needs neither. */
const BAR_TYPE = 'font-label text-[14px] font-medium tracking-[0.02em] whitespace-nowrap';
const BAR_INK = {
  // On the bar's own deep field, off the hero. The current page is cream with
  // an accent rule under it: accent type on deep falls short of 4.5:1.
  deep: {
    halo: '',
    strong: 'text-luxury-cream',
    soft: 'text-luxury-cream/75',
    link: 'text-luxury-cream/80 hover:text-luxury-cream focus-visible:text-luxury-cream aria-[current=page]:text-luxury-cream aria-[current=page]:after:bg-luxury-accent',
    mark: 'text-brand-photo',
  },
  page: {
    halo: '',
    strong: 'text-luxury-velvet',
    soft: 'text-luxury-velvet/70',
    link: 'text-luxury-velvet/70 hover:text-luxury-velvet focus-visible:text-luxury-velvet aria-[current=page]:text-luxury-velvet aria-[current=page]:after:bg-luxury-accent',
    mark: 'text-brand',
    wordmark: '/assets/logo-bhanu-enterprise-light.svg',
    button: 'btn-line',
  },
  photo: {
    halo: '[text-shadow:0_0_14px_rgb(var(--lx-velvet-rgb)/0.55),0_0_4px_rgb(var(--lx-velvet-rgb)/0.45),0_1px_1px_rgb(var(--lx-velvet-rgb)/0.5)]',
    strong: 'text-luxury-cream',
    soft: 'text-luxury-cream/80',
    link: 'text-luxury-cream/85 hover:text-luxury-cream focus-visible:text-luxury-cream aria-[current=page]:text-luxury-cream aria-[current=page]:after:bg-luxury-accent',
    mark: 'text-brand-photo [filter:drop-shadow(0_0_6px_rgb(var(--lx-velvet-rgb)/0.45))]',
    wordmark: '/assets/logo-bhanu-enterprise-dark.png',
    button: 'btn-light',
  },
};

// The Contact button, in the deck's Get in Touch style: a bronze hairline, with cream type over the hero
// (btn-light) and velvet on the cream bar (btn-line); the ink set adds which.
// Below lg there is no button: Contact is the last row of the
// hamburger's list instead, so the display is set where it is used.
const NAV_BTN =
  `btn-pill border-2 border-luxury-accent h-10 items-center gap-2.5 px-5 ${BTN_TYPE}`;

// The dropdowns' type: the hamburger's rows and the menu cards' names, a size
// up on the pill's labels and set in the bar's weight.
const MENU_LABEL = 'font-label text-[15px] font-semibold tracking-[0.02em] whitespace-nowrap';
// A card's name is display type in Playfair Display (font-menu), title case.
const MENU_CARD_LABEL = 'font-menu text-[1.25rem] font-medium leading-[1.25]';

// Contact is the button at the right of the bar, so the row leaves
// Contact out.
const BAR_NAV = PILL_NAV.filter((v) => v.to !== '/contact');

/**
 * The navigation in the middle of the header bar. On a wide screen it is the
 * links in a row; Portfolio and Expertise open the same card menus the pill
 * carried, on hover or on focus, centred under the bar. Below lg the row would
 * crowd the logo and the Contact button, so it folds into a hamburger at the
 * far right that drops the links as a card, with Contact as the last row in
 * the same style (the button itself is hidden below lg).
 */
function BarNav({ pathname, services, ink }) {
  // Which parent's card menu is showing on a wide screen, and whether the
  // phone's list is down.
  const [menu, setMenu] = useState(null);
  const [open, setOpen] = useState(false);
  const [params] = useSearchParams();
  const navRef = useRef(null);
  const closeTimer = useRef(null);

  // One request for the session, as the pill made: a cover for each
  // discipline card. The deck drops the project counts, so only the cover
  // is read.
  const { data: projectData } = useApi('/projects?limit=100');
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

  const items = useMemo(
    () => BAR_NAV.map((v) => (v.to !== '/expertise' ? v : {
      ...v,
      children: services.length
        ? services.map((s, i) => ({
          to: `/expertise#bay-${bayNumber(i)}`,
          label: tx(s.title),
          image: s.image || STOCK.bays[bayNumber(i)],
        }))
        : undefined,
    })),
    [services],
  );

  const discipline = params.get('discipline');
  const openMenu = items.find((v) => v.to === menu && v.children?.length);

  const cancelClose = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }, []);

  const closeAll = useCallback(() => { setMenu(null); setOpen(false); }, []);

  // A grace period, so the pointer can cross the gap down into the cards.
  const closeSoon = () => { cancelClose(); closeTimer.current = setTimeout(closeAll, 450); };

  useEffect(() => cancelClose, [cancelClose]);
  useEffect(() => { closeAll(); }, [pathname, closeAll]);

  useEffect(() => {
    if (!open && !menu) return undefined;
    const onPointerDown = (e) => { if (!navRef.current?.contains(e.target)) closeAll(); };
    const onKeyDown = (e) => { if (e.key === 'Escape') closeAll(); };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, menu, closeAll]);

  return (
    <nav
      ref={navRef}
      data-nav="links"
      aria-label="Primary"
      onMouseEnter={cancelClose}
      onMouseLeave={closeSoon}
      onBlurCapture={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) closeAll(); }}
      // Below lg the nav is only the hamburger, at the far right; from lg it
      // is the row just left of the Contact button.
      className="pointer-events-auto relative order-last flex justify-end lg:order-none"
    >
      <ul className="hidden items-center lg:flex">
        {items.map((v) => (
          <li key={v.to} onMouseEnter={() => { cancelClose(); setMenu(v.children ? v.to : null); }}>
            <NavLink
              to={v.to}
              end={v.to === '/'}
              onClick={closeAll}
              onFocus={() => setMenu(v.children ? v.to : null)}
              className={`${BAR_TYPE} ${ink.halo} ${ink.link} relative block px-4 py-2 transition-colors duration-300 after:absolute after:inset-x-4 after:-bottom-1 after:h-[2px] after:bg-transparent after:content-['']`}
            >
              {v.label}
            </NavLink>
          </li>
        ))}
      </ul>

      <button
        type="button"
        aria-expanded={open}
        aria-controls="bar-nav-list"
        aria-label="Menu"
        onClick={() => setOpen((o) => !o)}
        className={`grid h-11 w-11 place-items-center transition-colors duration-300 lg:hidden ${ink.strong} ${ink.mark}`}
      >
        {/* Three bars that fold into a cross while the list is down. Drawn in
            spans on currentColor, so they take the bar's ink and its halo
            (a drop-shadow, since text-shadow does not reach a box). */}
        <span aria-hidden="true" className="relative block h-3 w-5">
          <span className={`absolute left-0 top-0 h-[1.5px] w-full bg-current transition-transform duration-300 ease-out ${open ? 'translate-y-[5.25px] rotate-45' : ''}`} />
          <span className={`absolute left-0 top-[5.25px] h-[1.5px] w-full bg-current transition-opacity duration-200 ${open ? 'opacity-0' : ''}`} />
          <span className={`absolute bottom-0 left-0 h-[1.5px] w-full bg-current transition-transform duration-300 ease-out ${open ? '-translate-y-[5.25px] -rotate-45' : ''}`} />
        </span>
      </button>

      {open && (
        <ul
          id="bar-nav-list"
          className="absolute right-0 top-full mt-3 grid w-[min(86vw,320px)] animate-label-in gap-1 rounded-[20px] border border-luxury-accent/40 bg-luxury-menu p-2 shadow-[0_10px_24px_rgb(var(--lx-velvet-rgb)/0.10),0_20px_40px_rgb(var(--lx-velvet-rgb)/0.07)] lg:hidden"
        >
          {[...items, { to: '/contact', label: 'Contact' }].map((v, i) => (
            <li key={v.to} style={{ '--i': i }} className="animate-pill-item [animation-delay:calc(var(--i)_*_55ms)]">
              <NavLink
                to={v.to}
                end={v.to === '/'}
                onClick={closeAll}
                className={`${MENU_LABEL} block rounded-[14px] px-4 py-3 text-luxury-menuInk/90 transition-colors duration-200 hover:bg-luxury-menuInk/10 hover:text-luxury-menuInk focus-visible:text-luxury-menuInk aria-[current=page]:bg-luxury-accent aria-[current=page]:text-luxury-accentInk`}
              >
                {v.label}
              </NavLink>
            </li>
          ))}
        </ul>
      )}

      {/* No taller than the screen leaves below the header: past that the
          cards scroll inside the menu (nine Expertise bays run to three rows,
          more than a laptop shows). data-lenis-prevent hands the wheel to the
          menu rather than the page, and overscroll-contain keeps the page
          still when the menu reaches its end. */}
      {openMenu && (
        <ul
          data-lenis-prevent=""
          className={`scroll-pill scroll-pill-menu absolute right-0 top-full mt-3 hidden max-h-[calc(100svh-var(--nav-h)-1.5rem)] overflow-y-auto overscroll-contain animate-label-in rounded-[26px] border border-luxury-accent/40 bg-luxury-menu p-3 shadow-[0_10px_24px_rgb(var(--lx-velvet-rgb)/0.10),0_20px_40px_rgb(var(--lx-velvet-rgb)/0.07)] lg:grid ${
            openMenu.children.length >= 4 ? 'w-[min(84vw,900px)] grid-cols-4' : 'w-[min(84vw,720px)] grid-cols-3'
          }`}
        >
          {openMenu.children.map((c, i) => {
            const found = c.discipline ? byDiscipline[c.discipline] : null;
            const image = thumb(found?.image || c.image);
            // A short hairline between neighbouring cards, in the middle of
            // the gutter and centred on the card: on the left of every card
            // but a row's first. No rule between rows when the menu wraps;
            // the gap alone separates them.
            const cols = openMenu.children.length >= 4 ? 4 : 3;
            const divider = `${
              i % cols ? "before:absolute before:left-0 before:top-1/2 before:h-[75%] before:w-px before:-translate-y-1/2 before:bg-luxury-menuInk/15 before:content-['']" : ''
            } ${i >= cols ? 'pt-1.5' : ''}`;

            return (
              <li
                key={c.to}
                style={{ '--i': i }}
                className={`animate-pill-item relative px-1.5 [animation-delay:calc(var(--i)_*_45ms)] ${divider}`}
              >
                <Link
                  to={c.to}
                  onClick={closeAll}
                  aria-current={c.discipline && c.discipline === discipline && pathname === '/projects' ? 'page' : undefined}
                  className="group block rounded-[20px] p-2"
                >
                  <span className="relative block aspect-[4/3] w-full overflow-hidden rounded-[14px] bg-luxury-menuInk/15">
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

                  {/* The name, and the deck's round arrow beside it. The card has
                      no ground or edge of its own, so the arrow filling bronze
                      is what marks the hovered, focused or current one. */}
                  <span className="mt-3 flex min-w-0 items-center gap-3 px-1.5 pb-1">
                    <span className="min-w-0 flex-1">
                      <span className={`${MENU_CARD_LABEL} block text-luxury-menuInk transition-colors duration-200`}>
                        {c.label}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-luxury-accent text-luxury-menuInk transition-colors duration-200 group-hover:bg-luxury-accent group-hover:text-luxury-accentInk group-focus-visible:bg-luxury-accent group-focus-visible:text-luxury-accentInk group-aria-[current=page]:bg-luxury-accent group-aria-[current=page]:text-luxury-accentInk"
                    >
                      <ArrowRight size={15} strokeWidth={STROKE} />
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </nav>
  );
}

// RETIRED: the floating navigation pill, kept for a return. Uncomment this
// whole block (strip the leading "// " from each line), then restore the
// <PillNav /> call in SiteHeader. PILL_NAV, PILL_LABEL, PILL_CARD_LABEL and
// PILL_LABEL_BARE are still defined, so nothing else needs bringing back.
//
// /**
//  * The navigation pill. It sits at the right of the header bar: collapsed it
//  * is the page's name and nothing else, the lozenge itself having
//  * gone, and it materialises into the full set of links on hover, on keyboard
//  * focus, or on a tap.
//  *
//  * Adapted from a chrome-and-black-shadow original into this palette. The
//  * gradient runs cream into travertine, the speculars are warm rather than
//  * white, and the drop shadow is tinted velvet. The expansion is a CSS width
//  * transition on a slight overshoot curve rather than a spring library, so the
//  * site keeps Lenis as its only motion dependency.
//  *
//  * The links stay in the DOM while it is collapsed, merely transparent, so the
//  * first Tab lands on one and opens the pill through the focus handler. Touch
//  * screens cannot hover, so a tap opens it and a tap anywhere else closes it.
//  */
// function PillNav({ pathname, services }) {
//   const [open, setOpen] = useState(false);
//   // Which parent's menu is showing. One at a time, and only while the pill
//   // itself is open.
//   const [menu, setMenu] = useState(null);
//   const [params] = useSearchParams();
//   const navRef = useRef(null);
//   const closeTimer = useRef(null);
//
//   // One request for the whole session: the pill is mounted once, outside the
//   // view that remounts on navigation. It gives each discipline card the cover
//   // of a real project and a count of the work behind it; the stock stand-ins
//   // cover the moment before it arrives, and any discipline without a
//   // photograph of its own.
//   const { data: projectData } = useApi('/projects?limit=60');
//   const byDiscipline = useMemo(() => {
//     const out = {};
//     for (const p of projectData?.items ?? []) {
//       if (!p.discipline) continue;
//       const entry = out[p.discipline] ?? (out[p.discipline] = { count: 0, image: '' });
//       entry.count += 1;
//       if (!entry.image && p.coverImage) entry.image = p.coverImage;
//     }
//     return out;
//   }, [projectData]);
//
//   // The Expertise menu is whatever the dashboard publishes, numbered by
//   // position. Without any bays the item keeps its link and drops the menu,
//   // rather than opening an empty panel.
//   const items = useMemo(
//     () => PILL_NAV.map((v) => (v.to !== '/expertise' ? v : {
//       ...v,
//       children: services.length
//         ? services.map((s, i) => ({
//           to: `/expertise#bay-${bayNumber(i)}`,
//           label: tx(s.title),
//           meta: `Bay ${bayNumber(i)}`,
//           image: s.image || STOCK.bays[bayNumber(i)],
//         }))
//         : undefined,
//     })),
//     [services],
//   );
//
//   const discipline = params.get('discipline');
//   const isCurrent = (to) => (to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`));
//   const active = items.find((v) => isCurrent(v.to)) ?? items[0];
//   // On the portfolio a chosen discipline answers "where am I" more precisely
//   // than the section's own name does.
//   const activeLabel = pathname === '/projects' && discipline ? discipline : active.label;
//   const openMenu = items.find((v) => v.to === menu && v.children?.length);
//
//   const cancelClose = useCallback(() => {
//     if (closeTimer.current) clearTimeout(closeTimer.current);
//     closeTimer.current = null;
//   }, []);
//
//   const closeAll = useCallback(() => { setOpen(false); setMenu(null); }, []);
//
//   const openNow = () => { cancelClose(); setOpen(true); };
//   // A grace period, so the pointer can cross the pill's edge on its way to an
//   // item, or down into the menu, without the whole thing shutting underneath.
//   const closeSoon = () => { cancelClose(); closeTimer.current = setTimeout(closeAll, 450); };
//
//   useEffect(() => cancelClose, [cancelClose]);
//
//   // Arriving at the page it points at should leave it closed.
//   useEffect(() => { closeAll(); }, [pathname, closeAll]);
//
//   // Touch has no pointer to move away, so a tap elsewhere closes it. Escape
//   // does the same for the keyboard.
//   useEffect(() => {
//     if (!open) return undefined;
//     const onPointerDown = (e) => { if (!navRef.current?.contains(e.target)) closeAll(); };
//     const onKeyDown = (e) => { if (e.key === 'Escape') closeAll(); };
//     document.addEventListener('pointerdown', onPointerDown);
//     document.addEventListener('keydown', onKeyDown);
//     return () => {
//       document.removeEventListener('pointerdown', onPointerDown);
//       document.removeEventListener('keydown', onKeyDown);
//     };
//   }, [open, closeAll]);
//
//   return (
//     <div className="pointer-events-none absolute right-section top-2.5 z-10 flex justify-end sm:top-3">
//       {/* The menu sits inside the nav but outside the pill: the pill clips its
//           own contents while it grows, which would cut a dropdown off. The gap
//           between them is inside the nav's box, so crossing it keeps the hover. */}
//       <nav
//         ref={navRef}
//         data-nav="pill"
//         aria-label="Primary"
//         onMouseEnter={openNow}
//         onMouseLeave={closeSoon}
//         onFocusCapture={openNow}
//         onBlurCapture={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) closeAll(); }}
//         onClick={() => { if (!open) setOpen(true); }}
//         className="pointer-events-auto flex flex-col items-end"
//       >
//         <div
//           className={`relative isolate min-h-11 overflow-hidden border transition-[width,max-height,border-radius,box-shadow,border-color,backdrop-filter] duration-[550ms] ease-[cubic-bezier(0.34,1.3,0.64,1)] ${
//             open
//               ? 'w-[min(86vw,320px)] max-h-96 rounded-[28px] backdrop-blur-md border-luxury-linen/70 shadow-[0_2px_4px_rgba(28,26,23,0.05),0_10px_22px_rgba(28,26,23,0.09),0_22px_44px_rgba(28,26,23,0.07)] sm:w-[min(84vw,548px)] sm:max-h-11 sm:rounded-full'
//               : 'w-36 sm:w-[200px] max-h-11 rounded-full border-luxury-linen/25 shadow-none backdrop-blur-sm [@media(prefers-reduced-transparency:reduce)]:border-luxury-linen/45 [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-md'
//           }`}
//         >
//           {/* Material: the cream ground, a lit top edge, one warm specular that
//               stretches as the pill opens, and the ground falling away beneath.
//               All of it inert, and all of it on one opacity: at rest it is
//               down to a third, so the page reads straight through the pill and
//               only a faint ground and a light frost mark where it is, and it
//               fills in as the pill opens. The border and the blur move with it,
//               so the object thickens as one thing rather than in pieces. A
//               reader who has asked for reduced transparency keeps the solid
//               pill throughout. */}
//           <span
//             aria-hidden="true"
//             className={`pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-[550ms] ease-out [@media(prefers-reduced-transparency:reduce)]:opacity-100 ${
//               open ? 'opacity-100' : 'opacity-30'
//             }`}
//           >
//             <span className="absolute inset-0 rounded-[inherit] bg-[linear-gradient(135deg,#FDFBF7_0%,#F8F3EA_28%,#F1EADB_55%,#EAE2D0_80%,#E6DEC9_100%)]" />
//             <span className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(255,253,248,0.9)_12%,rgba(255,253,248,1)_50%,rgba(255,253,248,0.9)_88%,transparent)]" />
//             <span className="absolute inset-x-0 top-0 h-[55%] rounded-[inherit] bg-[linear-gradient(180deg,rgba(255,253,248,0.55)_0%,rgba(255,253,248,0.18)_45%,transparent_100%)]" />
//             <span className="absolute inset-0 rounded-[inherit] bg-[linear-gradient(135deg,rgba(255,253,248,0.45)_0%,rgba(255,253,248,0.10)_38%,transparent_66%)]" />
//             <span
//               className={`absolute top-[15%] h-3.5 -rotate-12 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,253,248,0.8)_0%,rgba(255,253,248,0.3)_45%,transparent_72%)] blur-[4px] transition-all duration-500 ${open ? 'left-[16%] w-32' : 'left-[14%] w-14'}`}
//             />
//             <span className="absolute inset-x-0 bottom-0 h-1/2 rounded-[inherit] bg-[linear-gradient(0deg,rgba(28,26,23,0.10)_0%,rgba(28,26,23,0.04)_35%,transparent_100%)]" />
//             <span className="absolute inset-0 rounded-[inherit] shadow-[inset_0_1px_0_rgba(255,253,248,0.95),inset_0_-2px_6px_rgba(28,26,23,0.07),inset_0_0_0_1px_rgba(28,26,23,0.04)]" />
//           </span>
//
//           {/* Collapsed: the page you are on, swapped through a blur when the
//               route changes. Decorative, because the links below carry the
//               accessible navigation whether or not they are visible. */}
//           <span
//             aria-hidden="true"
//             className={`pointer-events-none absolute inset-x-0 top-0 grid h-11 place-items-center transition-opacity duration-300 ${open ? 'opacity-0' : 'opacity-100'}`}
//           >
//             <span key={activeLabel} className={`${PILL_LABEL_BARE} animate-label-in text-luxury-velvet`}>{activeLabel}</span>
//           </span>
//
//           <ul
//             // The items are centred as a group rather than distributed: spacing
//             // them apart pushes all the leftover width between them, which is
//             // what opened gaps once there were five of them rather than six.
//             // (Naming the other utility here would be enough for Tailwind's
//             // scanner to emit it, comment or not.)
//             // pt-14 on a phone: the open card keeps its first fourteen as a
//             // header line, where the collapsed label was.
//             className={`relative z-10 flex flex-col gap-1 p-2 pt-11 transition-opacity duration-300 sm:h-11 sm:flex-row sm:items-center sm:justify-center sm:gap-0 sm:p-0 sm:px-2 ${
//               open ? 'opacity-100' : 'pointer-events-none opacity-0'
//             }`}
//           >
//             {items.map((v, i) => (
//               <li
//                 key={v.to}
//                 style={{ '--i': i }}
//                 onMouseEnter={() => setMenu(v.children ? v.to : null)}
//                 className={`flex items-center justify-between sm:justify-center ${
//                   open ? 'animate-pill-item [animation-delay:calc(var(--i)_*_55ms)]' : ''
//                 }`}
//               >
//                 <NavLink
//                   to={v.to}
//                   end={v.to === '/'}
//                   onClick={closeAll}
//                   onFocus={() => setMenu(v.children ? v.to : null)}
//                   className={`${PILL_LABEL} block rounded-full px-3.5 py-3 text-center text-luxury-velvet/55 transition-colors duration-200 hover:text-luxury-velvet focus-visible:text-luxury-velvet aria-[current=page]:text-luxury-velvet sm:py-2`}
//                 >
//                   {v.label}
//                 </NavLink>
//
//                 {/* Only where there is no hover to open the menu with. On a
//                     pointer device the parent opens it on hover or on focus. */}
//                 {v.children && (
//                   <button
//                     type="button"
//                     aria-expanded={menu === v.to}
//                     aria-label={`${v.label} menu`}
//                     onClick={(e) => { e.stopPropagation(); setMenu(menu === v.to ? null : v.to); }}
//                     className="grid h-9 w-8 shrink-0 place-items-center text-luxury-velvet/55 transition-colors duration-200 hover:text-luxury-velvet sm:hidden"
//                   >
//                     <ChevronDown
//                       size={13}
//                       strokeWidth={STROKE}
//                       aria-hidden="true"
//                       className={`transition-transform duration-300 ${menu === v.to ? 'rotate-180' : ''}`}
//                     />
//                   </button>
//                 )}
//               </li>
//             ))}
//           </ul>
//         </div>
//
//         {/* One panel, reused. On a pointer device it is a wide dropdown holding
//             every card in a single row, sized to how many there are. On a phone,
//             where that row would leave four thumbnails 70px wide, the cards
//             stack as rows with a thumbnail and the panel scrolls if it must. */}
//         {open && openMenu && (
//           <ul
//             data-lenis-prevent=""
//             className={`mt-2 grid max-h-[46vh] w-[min(86vw,320px)] animate-label-in grid-cols-1 gap-1.5 overflow-y-auto rounded-[20px] border border-luxury-linen/70 bg-[linear-gradient(135deg,#FDFBF7_0%,#F6F1E7_55%,#EDE5D4_100%)] p-2 shadow-[0_10px_24px_rgba(28,26,23,0.10),0_20px_40px_rgba(28,26,23,0.07)] sm:max-h-none sm:gap-3 sm:overflow-visible sm:rounded-[26px] sm:p-3 ${
//               openMenu.children.length >= 4
//                 ? 'sm:w-[min(84vw,900px)] sm:grid-cols-4'
//                 : 'sm:w-[min(84vw,720px)] sm:grid-cols-3'
//             }`}
//           >
//             {openMenu.children.map((c, i) => {
//               const found = c.discipline ? byDiscipline[c.discipline] : null;
//               const image = thumb(found?.image || c.image);
//               const meta = c.meta ?? (found?.count ? `${found.count} ${found.count === 1 ? 'project' : 'projects'}` : null);
//
//               return (
//                 <li key={c.to} style={{ '--i': i }} className="animate-pill-item [animation-delay:calc(var(--i)_*_45ms)]">
//                   <Link
//                     to={c.to}
//                     onClick={closeAll}
//                     aria-current={c.discipline && c.discipline === discipline && pathname === '/projects' ? 'page' : undefined}
//                     className="group flex items-center gap-3 rounded-[16px] border border-luxury-linen/50 bg-luxury-cream/60 p-1.5 transition-colors duration-200 hover:border-luxury-linen hover:bg-luxury-cream focus-visible:bg-luxury-cream aria-[current=page]:border-luxury-velvet/30 aria-[current=page]:bg-luxury-cream sm:block sm:rounded-[20px] sm:p-2"
//                   >
//                     <span className="relative block aspect-[4/3] w-16 shrink-0 overflow-hidden rounded-[11px] bg-luxury-creamSoft sm:w-full sm:rounded-[14px]">
//                       {image && (
//                         <img
//                           src={image}
//                           alt=""
//                           loading="lazy"
//                           decoding="async"
//                           className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-[900ms] ease-[cubic-bezier(0.25,1,0.5,1)] group-hover:scale-105"
//                         />
//                       )}
//                     </span>
//
//                     <span className="block min-w-0 px-1 pb-0.5 sm:mt-3 sm:px-1.5 sm:pb-1">
//                       <span className={`${PILL_CARD_LABEL} block text-luxury-velvet/80 transition-colors duration-200 group-hover:text-luxury-velvet group-aria-[current=page]:text-luxury-velvet sm:text-[11px]`}>
//                         {c.label}
//                       </span>
//                       {meta && (
//                         <span className="mt-1 block font-label text-[9px] uppercase tracking-[0.2em] text-luxury-velvet/45 sm:mt-1.5 sm:text-[10px]">
//                           {meta}
//                         </span>
//                       )}
//                     </span>
//                   </Link>
//                 </li>
//               );
//             })}
//           </ul>
//         )}
//       </nav>
//     </div>
//   );
// }

/* A figure whose digits slide up from 0 the first time it is scrolled to.
 *
 * After animate-ui's SlidingNumber, without its motion dependency: every digit
 * is a column of 0 to 9 in a one-line window, and only the column's transform
 * moves, so the browser runs it on the compositor. The curve overshoots a
 * touch and settles, which stands in for the spring, and the columns start a
 * beat apart from the left.
 *
 * The server pass and a reader without script get the real figure. The effect
 * parks the columns at 0 with the transition off, then turns it on and rolls
 * them once the figure is half on screen. A figure that changes later (the
 * published total arriving from the API) rolls from where it stands; a new
 * leading place simply appears. Screen readers get the figure alone, and
 * the global reduced-motion rule collapses the roll to a cut. */
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

function SlidingNumber({ to }) {
  const ref = useRef(null);
  const [armed, setArmed] = useState(false);
  const [seen, setSeen] = useState(true);

  useEffect(() => {
    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') return undefined;
    setSeen(false);
    // Two frames: the parked 0 has to be painted before the transition is
    // switched on, or the columns would slide down to 0 on the way in.
    let raf = requestAnimationFrame(() => { raf = requestAnimationFrame(() => setArmed(true)); });
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) { setSeen(true); io.disconnect(); }
      },
      { threshold: 0.5 },
    );
    io.observe(ref.current);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, []);

  const digits = String(to).split('').map(Number);

  return (
    <span ref={ref} className="inline-flex">
      <span aria-hidden="true" className="inline-flex tabular-nums lining-nums">
        {digits.map((d, i) => (
          // Keyed by place from the right, so a new leading digit mounts fresh.
          <span key={digits.length - i} className="relative inline-block h-[1.1em] overflow-hidden leading-none">
            <span
              style={{
                transform: `translate3d(0, ${-(seen ? d : 0) * 1.1}em, 0)`,
                transitionDelay: `${i * 90}ms`,
              }}
              className={`flex flex-col will-change-transform ${
                armed ? 'transition-transform duration-[1400ms] ease-[cubic-bezier(0.34,1.28,0.64,1)]' : ''
              }`}
            >
              {DIGITS.map((n) => <span key={n} className="block h-[1.1em] leading-[1.1em]">{n}</span>)}
            </span>
          </span>
        ))}
      </span>
      <span className="sr-only">{to}</span>
    </span>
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

// The footer stands on the deep field, so its type is cream rather than MID
// and SOFT, and fuller than elsewhere: a lighter deep (Gilt's gold) leaves
// thin cream short of 4.5:1.
const FOOT_SOFT = 'text-luxury-cream/85';
// One type style for everything in the footer: the name, the address, the
// column titles, the links and the line of record.
const FOOT_TYPE = 'font-sans text-[0.8125rem] font-normal leading-[1.6] normal-case tracking-normal';
const FOOTER_LINK = `${TLINK} ${FOOT_TYPE} text-luxury-cream/90 transition-colors duration-300 hover:text-luxury-cream inline-flex w-fit items-center gap-1.5`;

/* A single compact band: the name and the office, the pages, and the outside
   links in one row, with the line of record beneath. Elsewhere its height is
   whatever its content needs. On the home page (`closing`) it shares the last
   screen with the clients section: from md it is at least a screen less that
   section's measured height (--closing-h, from ClientsMarquee), with the line
   of record pinned to its foot. index.css holds a starting value for the
   server render. The phone numbers and email live on the contact page, not
   here. */
function Footer({ closing = false }) {
  const columns = [
    {
      title: 'Pages',
      links: NAV.map((v) => ({ label: v.label, to: v.to })),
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
    <footer
      className={`border-t-2 border-luxury-accent bg-luxury-deep px-section text-luxury-cream md:px-[2vw] py-6 md:py-5 ${
        closing ? 'flex flex-col justify-between md:min-h-[calc(100svh-var(--closing-h))] md:pt-[clamp(1.25rem,5svh,3.5rem)]' : ''
      }`}
    >
      <div className="grid gap-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.4fr)_auto] md:gap-12">
        <div>
          <p className={FOOT_TYPE}>Bhanu Enterprise</p>
          <address className={`${FOOT_TYPE} ${FOOT_SOFT} mt-2 flex max-w-[44ch] gap-2 not-italic`}>
            <MapPin size={12} strokeWidth={STROKE} aria-hidden="true" className="mt-[0.3em] shrink-0" />
            <span>{CONTACT.office}</span>
          </address>
        </div>

        {columns.map((column) => (
          <div key={column.title}>
            <p className={`${FOOT_TYPE} ${FOOT_SOFT}`}>{column.title}</p>
            <ul className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5">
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
                      {link.Icon && <link.Icon size={12} strokeWidth={STROKE} aria-hidden="true" className="shrink-0" />}
                      {link.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-col gap-1.5 border-t border-luxury-cream/15 pt-3 sm:flex-row sm:items-center sm:justify-between md:mt-4">
        <p className={`${FOOT_TYPE} ${FOOT_SOFT}`}>Structural execution and contracting</p>
        <p className={`${FOOT_TYPE} ${FOOT_SOFT}`}>Estd. {CONTACT.established}</p>
      </div>
    </footer>
  );
}

/* ------------------------------------------------------------------- page */

export default function BhanuMonograph() {
  const location = useLocation();
  const { slug } = useParams();
  const mainRef = useRef(null);
  const path = location.pathname;
  const hash = location.hash;
  const isHome = path === '/';

  useSmoothScroll();

  // One fetch for the bays, shared by the three places that render them: the
  // home page's services section, the expertise page, and the pill's Expertise
  // menu. Fetching it here rather than in each of them keeps it to one request.
  const { data: serviceData, error: servicesError, loading: servicesLoading } = useApi('/services?limit=20');
  const services = serviceData?.items ?? [];

  // A route change leaves the reader wherever they were scrolled, which reads
  // as a bug, and leaves focus in the old view for keyboard users. A hash is
  // the exception: it names where to land, so honour it instead of the top.
  useEffect(() => {
    if (hash) scrollToHash(hash);
    else scrollToTop();
    window.requestAnimationFrame(() => mainRef.current?.focus({ preventScroll: true }));
  }, [path, hash]);

  let view;
  if (isHome) view = <HomeView services={services} servicesLoading={servicesLoading} servicesError={servicesError} />;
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
    <div id="bhm-root" className="min-h-dvh bg-luxury-cream font-sans font-normal text-luxury-velvet">
      <SiteHeader pathname={path} services={services} />
      {/* key remounts on route change so the mount fade runs each time. The
          header is fixed and out of flow; each view's own top padding already
          starts below it, and the home hero runs up underneath it. */}
      <main ref={mainRef} tabIndex={-1} key={path} className={`outline-none ${isHome ? '' : 'pb-32'}`}>
        {view}
      </main>
      <Footer closing={isHome} />
    </div>
  );
}
