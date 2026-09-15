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
          cream: '#FDFBF7', // primary backgrounds
          creamSoft: '#F4EFE6', // cards and alternate sections
          velvet: '#1C1A17', // crisp text and high-contrast lines
          travertine: '#E6DEC9', // organic accents
          linen: '#DFD7C3', // subtle borders
        },
        // Form errors only. A warm rust, so an error still belongs to the palette.
        danger: '#8C3A2E',
      },

      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', '"Times New Roman"', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', '"Segoe UI"', 'sans-serif'],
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
        progress: {
          from: { transform: 'scaleX(0)' },
          to: { transform: 'scaleX(1)' },
        },
      },

      animation: {
        rise: 'rise 900ms cubic-bezier(0.22, 1, 0.36, 1) both',
        fade: 'fade 240ms ease both',
        zoom: 'zoom 300ms cubic-bezier(0.22, 1, 0.36, 1) both',
        'menu-in': 'menu-in 700ms cubic-bezier(0.22, 1, 0.36, 1) both',
        'label-in': 'label-in 350ms cubic-bezier(0.4, 0, 0.2, 1) both',
        'pill-item': 'pill-item 300ms ease-out both',
        // The hero's slide timer. The carousel advances when this animation
        // ends, so its duration is how long each slide holds.
        progress: 'progress 6200ms linear forwards',
      },
    },
  },
};
