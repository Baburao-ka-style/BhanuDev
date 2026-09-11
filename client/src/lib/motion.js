/**
 * Smooth scrolling for the public site: one Lenis instance, and the two helpers
 * that have to know about it (scroll to top, scroll lock).
 *
 * Lenis loads dynamically inside an effect, for three reasons:
 *
 *   1. `npm run check:render` server-renders every route, and Lenis touches
 *      `window` as soon as it is imported.
 *   2. The page is complete without it, so it stays out of first paint.
 *   3. Under `prefers-reduced-motion` it is never fetched at all, and the
 *      browser's own scrolling is left exactly as the reader set it.
 *
 * There is no scroll snapping anywhere on the site, by design: snap points
 * yank the viewport to fixed positions, which is the opposite of the
 * continuous glide this is here to produce.
 */
import { useEffect } from 'react';

const REDUCED = '(prefers-reduced-motion: reduce)';

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.(REDUCED).matches);
}

/**
 * The deceleration curve for wheel and programmatic scrolls: easeOutQuart.
 *
 * Lenis restarts the curve from the current position on every wheel tick, so
 * the curve's opening slope decides whether a run of ticks reads as one motion.
 * Lenis's default, easeOutExpo, opens very steeply and lurches at each tick.
 * easeOutQuart opens gently and spends most of the 1.4s settling, so a
 * continuous scroll floats and a single flick glides to a stop.
 */
export const easeOutQuart = (t) => 1 - (1 - t) ** 4;

export const LENIS_OPTIONS = {
  duration: 1.4,
  easing: easeOutQuart,
  smoothWheel: true,
  wheelMultiplier: 1,

  // Touch goes through Lenis as well, so a swipe and a wheel land with the same
  // weight. Lenis always drives touch inertia by interpolation, never by the
  // duration/easing pair above (see onVirtualScroll in lenis.mjs), so the lerp
  // and exponent here are tuned to decay over roughly the same window.
  syncTouch: true,
  syncTouchLerp: 0.06,
  touchInertiaExponent: 1.7,
  touchMultiplier: 1,

  autoRaf: true,
};

/** The live instance, if one is running. There is only ever one. */
let activeLenis = null;

/**
 * Runs Lenis for as long as the calling component is mounted. Mounted once, in
 * the public site's shell.
 *
 * If the reader turns reduced motion on mid-visit, Lenis (1.3+) notices by
 * itself and drops smoothing, so nothing here needs to listen.
 */
export function useSmoothScroll() {
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;

    let lenis = null;
    let cancelled = false;

    import('lenis')
      .then(({ default: Lenis }) => {
        if (cancelled) return;
        lenis = new Lenis(LENIS_OPTIONS);
        activeLenis = lenis;
      })
      // A chunk that fails to load leaves native scrolling in place, which is
      // still a complete page.
      .catch(() => {});

    return () => {
      cancelled = true;
      if (!lenis) return;
      if (activeLenis === lenis) activeLenis = null;
      lenis.destroy();
    };
  }, []);
}

/**
 * Sends the page back to the top on a route change.
 *
 * `window.scrollTo` alone is not enough once Lenis is running: Lenis keeps its
 * own animated scroll value, so a native jump leaves the two disagreeing, and
 * the first wheel event on the new page would snap back to where the old one
 * was left. Telling Lenis directly, with `immediate`, moves both at once.
 */
export function scrollToTop() {
  if (typeof window === 'undefined') return;
  if (activeLenis) {
    activeLenis.scrollTo(0, { immediate: true, force: true });
    return;
  }
  // `instant`: <html> carries scroll-behavior: smooth as the no-Lenis
  // fallback, and a route change should land, not glide.
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
}

/**
 * Holds the page still while `locked` is true (the mobile menu, the lightbox).
 *
 * Stopping Lenis alone is not enough: the keyboard, a dragged scrollbar, or a
 * browser where Lenis never loaded would still move the page underneath.
 * Overflow on <html> covers those, and `scrollbar-gutter` in index.css keeps
 * the layout from shifting when the scrollbar goes away.
 */
export function useScrollLock(locked) {
  useEffect(() => {
    if (!locked) return undefined;

    const lenis = activeLenis;
    const html = document.documentElement;
    const previous = html.style.overflow;

    lenis?.stop();
    html.style.overflow = 'hidden';

    return () => {
      html.style.overflow = previous;
      lenis?.start();
    };
  }, [locked]);
}
