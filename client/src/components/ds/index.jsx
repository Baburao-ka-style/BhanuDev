/**
 * The Bhanu Enterprise design-system components.
 *
 * Styling stays on the design's CSS custom properties rather than hard-coded
 * values, so editing a token file in src/styles/tokens/ updates every component.
 * The composite `font:` shorthands (--type-eyebrow and friends) have no Tailwind
 * equivalent, so those stay as inline styles exactly as the design defines them.
 *
 * Two rules run through everything here:
 *   - Corners are cut, never rounded. The chamfer is the wordmark's own motif.
 *   - Champagne is structural, not decorative: it marks rules, numerals and the
 *     one action that matters in a section. Cyan identifies and never styles.
 */
import { useId, useState } from 'react';
import { Link } from 'react-router-dom';

/* ------------------------------------------------------------------ shared */

export const EYEBROW = {
  font: 'var(--type-eyebrow)',
  letterSpacing: 'var(--ls-eyebrow)',
  textTransform: 'uppercase',
};

export function Eyebrow({ children, tone = 'muted', rule = false, className = '', style }) {
  const colors = {
    muted: 'var(--text-muted)',
    accent: 'var(--accent)',
    bone: 'var(--bone-300)',
  };

  const label = (
    <span style={{ ...EYEBROW, color: colors[tone], flex: 'none' }}>{children}</span>
  );

  if (!rule) {
    return (
      <div className={className} style={{ ...EYEBROW, color: colors[tone], ...style }}>
        {children}
      </div>
    );
  }

  // The ruled variant is the section marker: a short champagne reveal, then the
  // label. It is what tells the eye a new chapter has started.
  return (
    <div className={`flex items-start gap-4 ${className}`} style={style}>
      {/* Pinned to the first line: on a narrow column the label wraps, and a
          centred rule would then sit between its two lines. */}
      <span
        aria-hidden="true"
        style={{ width: 34, height: 1, marginTop: '.45em', background: 'var(--accent)', flex: 'none' }}
      />
      {label}
    </div>
  );
}

/* ------------------------------------------------------------------ Button */

// The site's button type: Montserrat 500, title case (--font-brand is
// Montserrat in the Atelier tokens).
const BTN_BASE = {
  font: 'var(--w-medium) var(--fs-small)/1 var(--font-brand)',
  letterSpacing: '.04em',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 'var(--sp-3)',
  cursor: 'pointer',
  border: 'var(--border-w) solid transparent',
  borderRadius: 'var(--r-xs)',
  transition: 'var(--t-hover)',
  whiteSpace: 'nowrap',
  textDecoration: 'none',
};

const BTN_SIZES = {
  sm: { padding: '0 var(--sp-4)', height: 36, fontSize: 'var(--fs-eyebrow)' },
  md: { padding: '0 var(--sp-6)', height: 48 },
  lg: { padding: '0 var(--sp-10)', height: 58, fontSize: 'var(--fs-small)' },
};

// Primary, secondary and brass are all the site's solid bronze button, as
// every button on the public site is; ghost, link and danger keep their looks.
const BTN_SOLID = { background: 'var(--accent)', color: 'var(--text-on-accent)', borderColor: 'var(--accent)' };
const BTN_LOOKS = {
  primary: BTN_SOLID,
  secondary: BTN_SOLID,
  ghost: { background: 'transparent', color: 'var(--text-secondary)', borderColor: 'transparent', padding: '0 var(--sp-2)' },
  brass: BTN_SOLID,
  link: {
    background: 'transparent', color: 'var(--text-display)', borderColor: 'transparent',
    padding: 0, height: 'auto', borderBottom: '1px solid var(--line-strong)',
  },
  danger: { background: 'transparent', color: 'var(--red-500)', borderColor: 'rgba(216,99,90,.4)' },
};

// Hover sinks the bronze to the cocoa, as on the site.
const BTN_SOLID_HOVER = { background: 'var(--void)', borderColor: 'var(--void)', color: 'var(--text-on-accent)' };
const BTN_HOVERS = {
  primary: BTN_SOLID_HOVER,
  secondary: BTN_SOLID_HOVER,
  ghost: { color: 'var(--text-display)' },
  brass: BTN_SOLID_HOVER,
  link: { color: 'var(--accent)', borderBottomColor: 'var(--accent)' },
  danger: { background: 'rgba(216,99,90,.10)', borderColor: 'var(--red-500)' },
};

export function Button({
  variant = 'primary',
  size = 'md',
  disabled = false,
  chamfer = false,
  fullWidth = false,
  to,
  href,
  children,
  style,
  ...rest
}) {
  const [hover, setHover] = useState(false);

  const s = {
    ...BTN_BASE,
    ...BTN_SIZES[size],
    ...BTN_LOOKS[variant],
    ...(hover && !disabled ? BTN_HOVERS[variant] : null),
    ...(fullWidth ? { width: '100%' } : null),
    ...(chamfer ? { clipPath: 'var(--clip-chamfer-sm)' } : null),
    ...(disabled ? { opacity: 0.38, cursor: 'not-allowed', pointerEvents: 'none' } : null),
    ...style,
  };

  const handlers = { onMouseEnter: () => setHover(true), onMouseLeave: () => setHover(false) };

  if (to) return <Link to={to} style={s} {...handlers} {...rest}>{children}</Link>;
  if (href) return <a href={href} style={s} {...handlers} {...rest}>{children}</a>;
  return <button type="button" disabled={disabled} style={s} {...handlers} {...rest}>{children}</button>;
}

/* --------------------------------------------------------------- ArrowLink */

/**
 * The recurring "and there is more of this" link. The arrow is decorative —
 * the label carries the accessible name on its own.
 */
export function ArrowLink({ to, href, children, tone = 'accent', style }) {
  const color = tone === 'accent' ? 'var(--accent)' : 'var(--text-display)';
  const inner = (
    <>
      <span className="bh-underline">{children}</span>
      <span aria-hidden="true" style={{ transition: 'transform var(--dur-base) var(--ease-out)' }}>↗</span>
    </>
  );
  const s = {
    ...EYEBROW,
    letterSpacing: '.2em',
    color,
    display: 'inline-flex',
    alignItems: 'center',
    gap: 10,
    ...style,
  };

  if (href) return <a href={href} style={s}>{inner}</a>;
  return <Link to={to} style={s}>{inner}</Link>;
}

/* --------------------------------------------------------------------- Tag */

const TAG_TONES = {
  neutral: { color: 'var(--text-secondary)', borderColor: 'var(--line-hairline)', background: 'transparent' },
  accent: { color: 'var(--gold-300)', borderColor: 'var(--line-metal)', background: 'var(--gold-wash)' },
  brass: { color: 'var(--gold-300)', borderColor: 'var(--gold-700)', background: 'var(--gold-wash)' },
  solid: { color: 'var(--text-on-accent)', borderColor: 'var(--accent)', background: 'var(--accent)' },
  ok: { color: 'var(--green-500)', borderColor: 'rgba(111,185,138,.35)', background: 'rgba(111,185,138,.08)' },
  warn: { color: 'var(--amber-500)', borderColor: 'rgba(217,165,94,.35)', background: 'rgba(217,165,94,.08)' },
};

export function Tag({ tone = 'neutral', children, style, ...rest }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        height: 26,
        padding: '0 var(--sp-3)',
        border: '1px solid',
        font: 'var(--w-medium) var(--fs-eyebrow)/1 var(--font-brand)',
        letterSpacing: 'var(--ls-ui)',
        textTransform: 'uppercase',
        ...TAG_TONES[tone],
        ...style,
      }}
      {...rest}
    >
      {children}
    </span>
  );
}

/* ----------------------------------------------------------------- Divider */

export function Divider({ label, accent = false, style }) {
  const line = { flex: 1, height: 1, background: accent ? 'var(--accent)' : 'var(--line-hairline)' };
  if (!label) return <div style={{ ...line, width: '100%', flex: 'none', ...style }} />;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-4)', ...style }}>
      <span style={{ ...EYEBROW, color: 'var(--text-muted)' }}>{label}</span>
      <div style={line} />
    </div>
  );
}

/* ---------------------------------------------------------- SectionHeading */

const HEADING_SIZES = {
  h1: 'clamp(38px, 5.4vw, var(--fs-h1))',
  h2: 'clamp(30px, 4vw, var(--fs-h2))',
  h3: 'clamp(24px, 2.6vw, var(--fs-h3))',
};

/**
 * A section's opening. `masked` opts the title into the per-word reveal that
 * lib/motion.js drives — only ever pass plain-text titles, since splitting
 * markup that contains a link would destroy the link.
 */
export function SectionHeading({
  eyebrow,
  title,
  lede,
  align = 'left',
  size = 'h2',
  action,
  masked = true,
  as: As = 'h2',
  style,
}) {
  return (
    <header
      className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6"
      style={{
        textAlign: align,
        ...(align === 'center' ? { flexDirection: 'column', alignItems: 'center' } : null),
        ...style,
      }}
    >
      {/* Sized in px, deliberately. `ch` resolves against *this* element's font,
          which is the 16px UI face, not the 40px display face the title is set
          in — so a `ch` max-width here lands at roughly half the intended
          measure and folds every heading into a narrow column. */}
      <div style={{ maxWidth: 'min(100%, 660px)', flex: '1 1 420px' }}>
        {eyebrow && (
          <Eyebrow tone="accent" rule={align !== 'center'} style={{ marginBottom: 'var(--sp-6)' }}>
            {eyebrow}
          </Eyebrow>
        )}
        <As
          className={masked ? 'bh-masked' : undefined}
          data-masked={masked ? '' : undefined}
          style={{
            font: `var(--w-light) ${HEADING_SIZES[size]}/var(--lh-heading) var(--font-display)`,
            letterSpacing: 'var(--ls-heading)',
            color: 'var(--text-display)',
            textWrap: 'balance',
          }}
        >
          {title}
        </As>
        {lede && (
          <p
            style={{
              marginTop: 'var(--sp-6)',
              maxWidth: '46ch',
              font: 'var(--w-light) var(--fs-body-lg)/var(--lh-body) var(--font-ui)',
              color: 'var(--text-secondary)',
            }}
          >
            {lede}
          </p>
        )}
      </div>
      {action && <div style={{ flex: 'none', paddingBottom: 'var(--sp-2)' }}>{action}</div>}
    </header>
  );
}

/* -------------------------------------------------------------- ImagePlate */

/**
 * Plate grounds. Each is a warm dark field with an off-centre downlight, so an
 * empty plate still reads as a lit surface rather than a grey box — which is
 * what carries the layout until real photography is loaded through the admin.
 */
const PLATE_TONES = {
  dark: 'radial-gradient(120% 90% at 72% 8%, #38332B 0%, #201D18 44%, #131210 100%)',
  warm: 'radial-gradient(120% 90% at 28% 12%, #433826 0%, #241E15 46%, #14110C 100%)',
  cool: 'radial-gradient(120% 90% at 68% 10%, #2B3237 0%, #191D20 46%, #101315 100%)',
  stone: 'radial-gradient(120% 90% at 40% 6%, #3B3831 0%, #21201C 48%, #131311 100%)',
  metal: 'linear-gradient(146deg, #42381F 0%, #201B12 44%, #332B1D 74%, #14110C 100%)',
};

/**
 * Frames a photograph, and degrades to a composed placeholder when none exists.
 * The placeholder is deliberate: corner ticks, the plate's own material ground
 * and a label naming what belongs there. It is not a broken asset.
 */
export function ImagePlate({
  src,
  alt = '',
  caption,
  ratio = '4/5',
  tone = 'dark',
  overlay = false,
  chamfer = false,
  eager = false,
  style,
  children,
}) {
  return (
    <figure style={{ margin: 0, ...style }}>
      <div
        className="bh-media-frame"
        style={{
          // Reserving the ratio before the image arrives is what stops the
          // whole chapter from jumping as photography loads in.
          aspectRatio: ratio,
          background: PLATE_TONES[tone] ?? PLATE_TONES.dark,
          border: '1px solid var(--line-hairline)',
          clipPath: chamfer ? 'var(--clip-chamfer)' : 'none',
        }}
      >
        {src ? (
          <img
            src={src}
            alt={alt}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        ) : (
          <div className="bh-plate-fill" style={{ position: 'absolute', inset: 0 }}>
            {/* Corner ticks, drawn in champagne at low opacity. They register
                the frame as composed rather than merely empty. */}
            {[
              { top: 14, left: 14, borderTop: '1px solid', borderLeft: '1px solid' },
              { top: 14, right: 14, borderTop: '1px solid', borderRight: '1px solid' },
              { bottom: 14, left: 14, borderBottom: '1px solid', borderLeft: '1px solid' },
              { bottom: 14, right: 14, borderBottom: '1px solid', borderRight: '1px solid' },
            ].map((pos, i) => (
              <span
                key={i}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  width: 16,
                  height: 16,
                  borderColor: 'var(--line-metal)',
                  ...pos,
                }}
              />
            ))}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 'var(--sp-3)',
                padding: 'var(--sp-8)',
                textAlign: 'center',
              }}
            >
              <span style={{ ...EYEBROW, color: 'rgba(200,164,106,.55)' }}>Photography</span>
              {alt && (
                <span
                  style={{
                    font: 'var(--w-light) var(--fs-small)/1.5 var(--font-ui)',
                    color: 'rgba(242,236,225,.32)',
                    maxWidth: '24ch',
                  }}
                >
                  {alt}
                </span>
              )}
            </div>
          </div>
        )}

        {overlay && (
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'var(--bg-scrim)', zIndex: 2 }} />
        )}
        {children && <div style={{ position: 'absolute', inset: 0, zIndex: 3 }}>{children}</div>}
      </div>

      {caption && (
        <figcaption
          style={{
            marginTop: 'var(--sp-4)',
            font: 'var(--w-light) var(--fs-caption)/1.5 var(--font-ui)',
            letterSpacing: 'var(--ls-ui)',
            color: 'var(--text-muted)',
          }}
        >
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

/* --------------------------------------------------------------- StatBlock */

export function StatBlock({ value, label, suffix, style }) {
  return (
    <div style={style}>
      <div
        style={{
          font: 'var(--w-light) clamp(44px, 5vw, var(--fs-display-2))/1 var(--font-display)',
          color: 'var(--text-display)',
          letterSpacing: 'var(--ls-display)',
          display: 'flex',
          alignItems: 'flex-start',
        }}
      >
        {value}
        {suffix && (
          <span
            className="bh-leaf"
            style={{
              fontSize: '.34em',
              marginLeft: 4,
              marginTop: '.18em',
              fontFamily: 'var(--font-brand)',
            }}
          >
            {suffix}
          </span>
        )}
      </div>
      <div
        style={{
          marginTop: 'var(--sp-4)',
          paddingTop: 'var(--sp-4)',
          borderTop: '1px solid var(--line-hairline)',
          ...EYEBROW,
          color: 'var(--text-muted)',
        }}
      >
        {label}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------- Quote */

export function Quote({ children, attribution, role, accent = true, style }) {
  return (
    <blockquote
      style={{
        margin: 0,
        paddingLeft: accent ? 'var(--sp-10)' : 0,
        borderLeft: accent ? '1px solid var(--accent)' : 'none',
        ...style,
      }}
    >
      <p
        style={{
          font: 'var(--w-light) clamp(24px, 3vw, var(--fs-h2))/1.34 var(--font-display)',
          fontStyle: 'italic',
          color: 'var(--text-display)',
          letterSpacing: 'var(--ls-heading)',
          textWrap: 'balance',
        }}
      >
        {children}
      </p>
      {attribution && (
        <footer style={{ marginTop: 'var(--sp-8)', ...EYEBROW, color: 'var(--text-muted)' }}>
          {attribution}
          {role && <span style={{ color: 'var(--bone-500)' }}>{`, ${role}`}</span>}
        </footer>
      )}
    </blockquote>
  );
}

/* ------------------------------------------------------------- ProjectCard */

/**
 * One project, as an editorial panel.
 *
 * Title, discipline, location, year and the action are all present without
 * hover — hover only settles the media by 2%. Hiding a project's name until
 * the pointer arrives makes the grid unusable on touch and unreadable to a
 * keyboard, and it is the single most common failure of portfolio grids.
 */
export function ProjectCard({
  title,
  location,
  year,
  discipline,
  image,
  ratio = '4/5',
  index,
  to,
  tone = 'dark',
  eager = false,
}) {
  const body = (
    <article style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ position: 'relative' }}>
        <ImagePlate ratio={ratio} alt={title} src={image} tone={tone} chamfer eager={eager} />

        {index != null && (
          <span
            aria-hidden="true"
            className="bh-leaf"
            style={{
              position: 'absolute',
              top: 'var(--sp-5)',
              left: 'var(--sp-5)',
              zIndex: 4,
              font: 'var(--w-medium) var(--fs-caption)/1 var(--font-brand)',
              letterSpacing: '.18em',
            }}
          >
            {String(index).padStart(2, '0')}
          </span>
        )}
      </div>

      <div
        className="flex items-baseline justify-between gap-6"
        style={{ marginTop: 'var(--sp-6)' }}
      >
        <h3
          style={{
            font: 'var(--w-light) clamp(21px, 1.9vw, var(--fs-h3))/1.24 var(--font-display)',
            color: 'var(--text-display)',
            textWrap: 'balance',
          }}
        >
          <span className="bh-underline">{title}</span>
        </h3>
        {year && (
          <span
            style={{
              font: 'var(--w-regular) var(--fs-caption)/1 var(--font-brand)',
              letterSpacing: 'var(--ls-ui)',
              color: 'var(--text-muted)',
              flex: 'none',
            }}
          >
            {year}
          </span>
        )}
      </div>

      <div
        className="flex flex-wrap items-center gap-3"
        style={{ marginTop: 'var(--sp-4)' }}
      >
        {discipline && <Tag>{discipline}</Tag>}
        {location && (
          <span
            style={{
              font: 'var(--w-light) var(--fs-small)/1 var(--font-ui)',
              letterSpacing: 'var(--ls-ui)',
              color: 'var(--text-muted)',
            }}
          >
            {location}
          </span>
        )}
      </div>
    </article>
  );

  return to ? (
    <Link to={to} className="bh-panel" style={{ display: 'block', height: '100%' }}>
      {body}
    </Link>
  ) : (
    body
  );
}

/* ------------------------------------------------------------- ServiceRow */

/**
 * A capability, set as an oversized semantic row. Optional `details` open as a
 * real disclosure — a `<button>` with `aria-expanded` and a region it controls,
 * so the extra copy is reachable by keyboard and announced as expandable.
 */
export function ServiceRow({ number, title, lede, details, to }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  const head = (
    <>
      <span
        aria-hidden="true"
        className="bh-service-num bh-leaf"
        style={{
          font: 'var(--w-medium) var(--fs-caption)/1 var(--font-brand)',
          letterSpacing: '.22em',
          paddingTop: '.7em',
        }}
      >
        {number}
      </span>

      <span
        className="bh-service-title"
        style={{
          font: 'var(--w-light) clamp(28px, 4.4vw, 58px)/1.06 var(--font-display)',
          letterSpacing: 'var(--ls-display)',
          color: 'var(--text-display)',
          textWrap: 'balance',
        }}
      >
        {title}
      </span>

      <span
        className="bh-service-lede"
        style={{
          font: 'var(--w-light) var(--fs-body)/var(--lh-body) var(--font-ui)',
          color: 'var(--text-secondary)',
          maxWidth: '42ch',
        }}
      >
        {lede}
      </span>

      <span
        aria-hidden="true"
        className="bh-service-arrow"
        style={{ color: 'var(--text-muted)', fontSize: 20, lineHeight: 1 }}
      >
        {details ? (open ? '−' : '+') : '→'}
      </span>
    </>
  );

  return (
    <div className="bh-service-row" style={{ borderTop: '1px solid var(--line-hairline)' }}>
      {details ? (
        <>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls={panelId}
            className="bh-service-grid"
          >
            {head}
          </button>
          <div id={panelId} hidden={!open} className="bh-service-panel">
            <ul
              className="grid gap-x-12 gap-y-3 sm:grid-cols-2"
              style={{ listStyle: 'none', margin: 0, padding: 0, maxWidth: 780 }}
            >
              {details.map((d) => (
                <li
                  key={d}
                  style={{
                    font: 'var(--w-light) var(--fs-small)/1.6 var(--font-ui)',
                    color: 'var(--text-secondary)',
                    paddingLeft: 'var(--sp-5)',
                    position: 'relative',
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: '.72em',
                      width: 8,
                      height: 1,
                      background: 'var(--accent)',
                    }}
                  />
                  {d}
                </li>
              ))}
            </ul>
          </div>
        </>
      ) : (
        <Link to={to} className="bh-service-grid" style={{ textDecoration: 'none' }}>
          {head}
        </Link>
      )}
    </div>
  );
}

/* ----------------------------------------------------------------- Marquee */

/**
 * A seamless horizontal loop. The item list is rendered twice and the track
 * travels exactly -50%, so the seam lands where the two copies meet and is
 * never visible. The duplicate is `aria-hidden`, so the strip is announced once.
 *
 * For ambient labels only — never for copy a reader has to follow.
 */
export function Marquee({ items, duration = 46, separator = '/', style }) {
  const run = (hidden) =>
    items.map((item, i) => (
      <span
        key={`${hidden ? 'b' : 'a'}-${item}-${i}`}
        className="flex items-center"
        style={{ flex: 'none' }}
      >
        <span
          style={{
            ...EYEBROW,
            letterSpacing: '.26em',
            color: 'var(--bone-300)',
            padding: '0 var(--sp-8)',
          }}
        >
          {item}
        </span>
        <span aria-hidden="true" style={{ color: 'var(--gold-700)', fontSize: 11 }}>
          {separator}
        </span>
      </span>
    ));

  return (
    <div
      className="bh-marquee"
      style={{ '--marquee-dur': `${duration}s`, ...style }}
    >
      <div className="bh-marquee__track">
        <div className="flex items-center">{run(false)}</div>
        <div className="flex items-center" aria-hidden="true">{run(true)}</div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------- Input */

export function Input({
  label,
  error,
  hint,
  multiline = false,
  rows = 4,
  style,
  required,
  ...rest
}) {
  const [focused, setFocused] = useState(false);

  const borderColor = error
    ? 'var(--red-500)'
    : focused
      ? 'var(--accent)'
      : 'var(--line-hairline)';

  const field = {
    width: '100%',
    background: 'transparent',
    color: 'var(--text-display)',
    font: 'var(--w-light) var(--fs-body)/var(--lh-ui) var(--font-ui)',
    border: 'none',
    borderBottom: `1px solid ${borderColor}`,
    padding: 'var(--sp-3) 0',
    outline: 'none',
    transition: 'var(--t-hover)',
    resize: 'vertical',
  };

  const T = multiline ? 'textarea' : 'input';

  return (
    <label style={{ display: 'block', ...style }}>
      {label && (
        <span
          style={{
            display: 'block',
            ...EYEBROW,
            color: focused ? 'var(--accent)' : 'var(--text-muted)',
            marginBottom: 'var(--sp-2)',
            transition: 'var(--t-hover)',
          }}
        >
          {label}
          {required && <span style={{ color: 'var(--accent)' }}> *</span>}
        </span>
      )}
      <T
        rows={multiline ? rows : undefined}
        required={required}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={field}
        {...rest}
      />
      {(hint || error) && (
        <span
          style={{
            display: 'block',
            marginTop: 'var(--sp-2)',
            font: 'var(--w-light) var(--fs-caption)/1.4 var(--font-ui)',
            color: error ? 'var(--red-500)' : 'var(--text-muted)',
          }}
        >
          {error || hint}
        </span>
      )}
    </label>
  );
}

/* ------------------------------------------------------------------ Select */

export function Select({ label, options = [], style, ...rest }) {
  const [focused, setFocused] = useState(false);

  return (
    <label style={{ display: 'block', ...style }}>
      {label && (
        <span
          style={{
            display: 'block',
            ...EYEBROW,
            color: focused ? 'var(--accent)' : 'var(--text-muted)',
            marginBottom: 'var(--sp-2)',
          }}
        >
          {label}
        </span>
      )}
      <div style={{ position: 'relative' }}>
        <select
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            width: '100%',
            appearance: 'none',
            background: 'transparent',
            color: 'var(--text-display)',
            font: 'var(--w-light) var(--fs-body)/var(--lh-ui) var(--font-ui)',
            border: 'none',
            borderBottom: `1px solid ${focused ? 'var(--accent)' : 'var(--line-hairline)'}`,
            padding: 'var(--sp-3) var(--sp-6) var(--sp-3) 0',
            outline: 'none',
            cursor: 'pointer',
          }}
          {...rest}
        >
          {options.map((o) => {
            const value = typeof o === 'string' ? o : o.value;
            const text = typeof o === 'string' ? o : o.label;
            return (
              <option key={value} value={value} style={{ background: 'var(--ink-700)' }}>
                {text}
              </option>
            );
          })}
        </select>
        <span
          style={{
            position: 'absolute',
            right: 0,
            top: '50%',
            transform: 'translateY(-50%)',
            pointerEvents: 'none',
            color: 'var(--text-muted)',
            fontSize: 11,
          }}
        >
          ▾
        </span>
      </div>
    </label>
  );
}

/* ------------------------------------------------------------------ Notice */

const NOTICE_TONES = {
  info: { border: 'var(--line-metal)', bg: 'var(--gold-wash)', fg: 'var(--gold-300)' },
  success: { border: 'rgba(111,185,138,.35)', bg: 'rgba(111,185,138,.08)', fg: 'var(--green-500)' },
  danger: { border: 'rgba(216,99,90,.35)', bg: 'rgba(216,99,90,.08)', fg: 'var(--red-500)' },
};

export function Notice({ tone = 'info', children, style }) {
  const t = NOTICE_TONES[tone] ?? NOTICE_TONES.info;
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      style={{
        border: `1px solid ${t.border}`,
        background: t.bg,
        color: t.fg,
        padding: 'var(--sp-4) var(--sp-5)',
        font: 'var(--w-light) var(--fs-small)/1.5 var(--font-ui)',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ Spinner */

export function Loading({ label = 'Loading' }) {
  return (
    <div style={{ ...EYEBROW, color: 'var(--text-muted)', padding: 'var(--sp-16) 0' }}>
      {label}…
    </div>
  );
}
