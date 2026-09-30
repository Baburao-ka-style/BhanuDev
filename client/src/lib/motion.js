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
 * The home page adds Lenis's snap plugin on top, in its gentlest setting: the
 * page settles onto a section's start only when scrolling comes to rest near
 * one. It never takes the viewport away mid-gesture, and a section taller than
 * the screen scrolls through like any other page, so nothing is ever trapped.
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

/**
 * How the page settles between sections.
 *
 * `proximity` snaps only when the scroll comes to rest close to a boundary,
 * and the threshold is kept well under half a screen: stop in the middle of a
 * tall section, like the contact form or the work grid, and the page stays
 * exactly where it was put. `mandatory` would drag the viewport off it.
 */
export const SNAP_OPTIONS = {
  type: 'proximity',
  // Half a screen, the plugin's own default. Tighter than this and the snap
  // almost never fires: the glide routinely comes to rest further than that
  // from a boundary, and nothing happens. Half a screen still leaves the
  // middle of a tall section alone, which is the part that matters.
  distanceThreshold: '50%',
  duration: 1,
  easing: easeOutQuart,
  debounce: 400,
};

/** The live instance, if one is running. There is only ever one. */
let activeLenis = null;

/**
 * Waits for the instance to exist, rather than for a particular promise.
 *
 * React runs effects child first, so a view registering snap points runs
 * *before* the shell's effect has created Lenis at all. Waiting on a promise
 * assigned in that later effect therefore resolves with nothing. Polling a
 * frame at a time sidesteps the ordering entirely, and gives up rather than
 * waiting forever when Lenis is never coming (reduced motion, failed chunk).
 */
function whenLenis(timeoutMs = 4000) {
  if (activeLenis) return Promise.resolve(activeLenis);
  if (typeof window === 'undefined') return Promise.resolve(null);

  return new Promise((resolve) => {
    const start = Date.now();
    const tick = () => {
      if (activeLenis) return resolve(activeLenis);
      if (Date.now() - start > timeoutMs) return resolve(null);
      window.requestAnimationFrame(tick);
    };
    tick();
  });
}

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
        scrollWatchers.forEach((fn) => lenis.on('scroll', fn));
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

/* Anything that needs to hear about the scroll as Lenis performs it, rather
   than from the browser afterwards. Lenis does move the window natively, so a
   listener on the native event does fire, but a frame late and unevenly, which
   a scrubbed animation shows as stutter.
 *
 * Kept as a set rather than handed the instance directly, because Lenis
 * arrives asynchronously and may never arrive at all: a subscriber registered
 * before it loads is attached when it does, and one registered under reduced
 * motion simply waits for an instance that is never created. */
const scrollWatchers = new Set();

export function onSmoothScroll(fn) {
  scrollWatchers.add(fn);
  if (activeLenis) activeLenis.on('scroll', fn);
  return () => {
    scrollWatchers.delete(fn);
    if (activeLenis) activeLenis.off('scroll', fn);
  };
}

/**
 * Lets the page settle on the start of each `[data-snap]` section.
 *
 * Registered after the sections have rendered, and again whenever `deps`
 * change, because what decides a snap position is a section's height and that
 * only settles once its content has arrived. Lenis's own ResizeObserver takes
 * care of the rest, such as photography loading in late.
 *
 * Does nothing at all under reduced motion, where Lenis never loads.
 */
export function useSectionSnap(active, deps = []) {
  useEffect(() => {
    if (!active || typeof document === 'undefined' || prefersReducedMotion()) return undefined;

    let snap = null;
    let cancelled = false;

    (async () => {
      const lenis = await whenLenis();
      if (!lenis || cancelled) return;

      const { default: Snap } = await import('lenis/snap').catch(() => ({ default: null }));
      if (!Snap || cancelled) return;

      snap = new Snap(lenis, SNAP_OPTIONS);

      // One retry on the next frame: this can land in the tick before the
      // sections themselves are in the document.
      const register = () => {
        if (cancelled || !snap) return 0;
        const targets = [...document.querySelectorAll('[data-snap]')];
        if (targets.length) snap.addElements(targets, { align: ['start'] });
        return targets.length;
      };
      if (!register()) window.requestAnimationFrame(register);
    })();

    return () => {
      cancelled = true;
      snap?.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, ...deps]);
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

/** Clearance for the floating navigation pill above a hash target. */
const HASH_OFFSET = 112;

/**
 * Scrolls to whatever element a hash names, through Lenis when it is running so
 * the two never disagree about where the page is. Falls back to the browser's
 * own anchor behaviour, and to the top of the page when the id is not there.
 */
export function scrollToHash(hash) {
  if (typeof document === 'undefined') return;

  const id = hash.startsWith('#') ? hash.slice(1) : hash;
  const target = id && document.getElementById(id);
  if (!target) {
    scrollToTop();
    return;
  }

  if (activeLenis) {
    activeLenis.scrollTo(target, { offset: -HASH_OFFSET });
    return;
  }
  target.scrollIntoView({ block: 'start' });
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
