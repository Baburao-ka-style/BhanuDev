/**
 * Design tokens for the public site. Tailwind v4 loads this file through the
 * `@config` line in src/index.css; v4 finds its source files on its own, so
 * there is no `content` array.
 *
 * The default palette is trimmed, not just extended: the cool gray families
 * and pure white are removed, so a stray `bg-white` or `text-gray-500`
 * generates nothing instead of slipping a clinical tone onto the page. Every
 * neutral on the site comes from `luxury`; softer text is velvet at reduced
 * opacity, never a gray.
 */
const CLINICAL = ['slate', 'gray', 'zinc', 'neutral', 'stone', 'white'];

/** @type {import('tailwindcss').Config} */
export default {
  theme: {
    colors: ({ colors }) =>
      Object.fromEntries(Object.entries(colors).filter(([name]) => !CLINICAL.includes(name))),

    extend: {
      colors: {
        luxury: {
          // Values come from the active theme (src/styles/themes.css), so a
          // theme change never touches the markup.
          cream: 'var(--lx-cream)', // primary backgrounds
          creamSoft: 'var(--lx-cream-soft)', // cards and alternate sections
          velvet: 'var(--lx-velvet)', // crisp text and high-contrast lines
          deep: 'var(--lx-deep)', // large dark fields
          travertine: 'var(--lx-travertine)', // organic accents
          linen: 'var(--lx-linen)', // subtle borders
          // The mat around a framed photograph, on a cream section and on a
          // creamSoft one.
          frame: 'var(--lx-frame)',
          frameAlt: 'var(--lx-frame-alt)',
          // The frosted band behind the header on an inner page.
          glass: 'var(--lx-glass)',
          // The 10%: the main call to action and the current page marker,
          // and the ink that sits on it.
          accent: 'var(--lx-accent)',
          accentInk: 'var(--lx-accent-ink)',
          // The header's dropdowns and the ink on them. A theme may set them
          // apart from the deep field; otherwise they are deep with cream.
          menu: 'var(--lx-menu, var(--lx-deep))',
          menuInk: 'var(--lx-menu-ink, var(--lx-cream))',
          // A chosen item in a list (the expertise page's bays). A theme may
          // set it; otherwise it is the cream-soft tint.
          select: 'var(--lx-select, var(--lx-cream-soft))',
        },
        // Form errors only. A warm rust, so an error still belongs to the palette.
        danger: 'var(--lx-danger)',

        // The practice's mark, and nothing else. The logo is drawn in this
        // cyan (logo/Icon/Logo Trace-03.svg) and it is the one colour on the
        // site that does not come from the luxury palette, because it is not
        // a design choice: it is the brand's own. Do not reach for it to
        // accent anything.
        // Over a photograph the header asks for brand-photo, which a theme can
        // set lighter so the mark holds on a dark image.
        brand: { DEFAULT: 'var(--lx-brand)', photo: 'var(--lx-brand-photo)' },
      },

      fontFamily: {
        // The faces the website discussion deck specifies: Cormorant Garamond
        // for display (font-serif), Inter for text (font-sans), Montserrat for
        // the navigation, labels and buttons (font-label). index.html loads
        // all three. Magreb, the face before them, is still in index.css.
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', '"Segoe UI"', 'sans-serif'],
        label: ['Montserrat', 'system-ui', '-apple-system', '"Segoe UI"', 'sans-serif'],
        // The nav dropdowns' card names only (MENU_CARD_LABEL), weight 500.
        menu: ['"Playfair Display"', 'Georgia', 'serif'],
      },

      // The page gutter: px-section, py-section, and so on.
      spacing: {
        section: '8vw',
      },

      // Tailwind's `ease-out` and `ease-in-out` read --ease-out and
      // --ease-in-out, and the admin dashboard's tokens (styles/tokens/motion.css)
      // define variables with exactly those names on :root, which would quietly
      // swap in the dashboard's curves. Values set here compile straight into
      // the utilities, so the site always gets Tailwind's own curves.
      transitionTimingFunction: {
        out: 'cubic-bezier(0, 0, 0.2, 1)',
        'in-out': 'cubic-bezier(0.4, 0, 0.2, 1)',
      },

      keyframes: {
        rise: {
          from: { opacity: '0', transform: 'translateY(12px)' },
          to: { opacity: '1', transform: 'none' },
        },

        // A block arriving as its section comes into view: down from a little
        // above, out of a slight blur. Used by the footer's columns, one after
        // the other.
        reveal: {
          from: { opacity: '0', transform: 'translateY(-8px)', filter: 'blur(4px)' },
          to: { opacity: '1', transform: 'none', filter: 'blur(0px)' },
        },
        fade: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        zoom: {
          from: { opacity: '0', transform: 'scale(0.985)' },
          to: { opacity: '1', transform: 'none' },
        },
        'menu-in': {
          from: { opacity: '0', transform: 'translateY(14px)' },
          to: { opacity: '1', transform: 'none' },
        },
        // The navigation pill: the collapsed label swapping on a route change,
        // and the items arriving one after another as it opens.
        'label-in': {
          from: { opacity: '0', transform: 'translateY(6px)', filter: 'blur(4px)' },
          to: { opacity: '1', transform: 'none', filter: 'blur(0px)' },
        },
        'pill-item': {
          from: { opacity: '0', transform: 'translateX(-8px)' },
          to: { opacity: '1', transform: 'none' },
        },
        // The portfolio's dimension line, drawn out from its label. The
        // element's transform-origin decides which way each half runs.
        draw: {
          from: { transform: 'scaleX(0)' },
          to: { transform: 'scaleX(1)' },
        },

        // The clients marquee. The track travels exactly one set of cards and
        // starts again, which lands on an identical card and shows no seam.
        //
        // One set, not half the track: how many sets the track needs depends
        // on how wide the screen is, and -50% is only one set when there are
        // exactly two of them. A row of three cards is 864px, so two sets fell
        // short of a laptop and the row ran out mid-screen.
        marquee: {
          from: { transform: 'translateX(0)' },
          to: { transform: 'translateX(calc(-1 * var(--marquee-set, 50%)))' },
        },
        'marquee-back': {
          from: { transform: 'translateX(calc(-1 * var(--marquee-set, 50%)))' },
          to: { transform: 'translateX(0)' },
        },
      },

      animation: {
        rise: 'rise 900ms cubic-bezier(0.22, 1, 0.36, 1) both',
        reveal: 'reveal 800ms cubic-bezier(0.22, 1, 0.36, 1) both',
        fade: 'fade 240ms ease both',
        zoom: 'zoom 300ms cubic-bezier(0.22, 1, 0.36, 1) both',
        'menu-in': 'menu-in 700ms cubic-bezier(0.22, 1, 0.36, 1) both',
        'label-in': 'label-in 350ms cubic-bezier(0.4, 0, 0.2, 1) both',
        'pill-item': 'pill-item 300ms ease-out both',
        draw: 'draw 1100ms cubic-bezier(0.22, 1, 0.36, 1) both',

        // Linear, because a marquee that eases is a marquee that visibly
        // restarts. The duration is per row, through a custom property.
        marquee: 'marquee var(--marquee-duration, 48s) linear infinite',
        'marquee-back': 'marquee-back var(--marquee-duration, 48s) linear infinite',
      },
    },
  },
};
