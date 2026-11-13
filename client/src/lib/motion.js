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
 * The home page adds a section pager on top (useSectionSnap): one wheel
 * gesture turns the page to the next section in a single eased move. A
 * section taller than the screen scrolls through like any other page first,
 * so nothing is ever trapped.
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
 * The section pager, when one is registered (the home page). Lenis asks it
 * about every wheel and touch event before acting on it; it answers false
 * when it has taken the event itself.
 */
let pager = null;
LENIS_OPTIONS.virtualScroll = (data) => (pager ? pager(data) : true);

/** A page turn: eases in and out, so it leaves and lands without a jolt. */
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const TURN_DURATION = 0.95;

/* One gesture is one page turn. A trackpad flick keeps firing inertial events
   for a second or more after its turn, and they must be swallowed rather than
   read as a second request. An inertial tail only ever decays, so a new
   gesture is one of:
     - a delta that rises sharply: a fresh swipe opens by accelerating;
     - a pause, then a delta no weaker than the last: a mouse wheel's notches
       are all the same size. A busy main thread can space a single flick's
       events this far apart, which is why the pause alone is not enough;
     - a long pause, whatever follows it. */
const GESTURE_GAP = 450;
const GESTURE_LONG_GAP = 1000;
const GESTURE_RISE = 1.6;
/* Ignore the sub-pixel noise some trackpads emit at rest. */
const MIN_DELTA = 2;
/* Slack, in px, for "fits the screen" and "is at its edge". */
const SLACK = 4;

/** The live instance, if one is running. There is only ever one. The pager
    reads it per event, so it does not matter which of the two loads first. */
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
 * Turns the page a section at a time on the wheel, between `[data-snap]`
 * sections.
 *
 * Lenis's snap plugin was the first attempt and read as buggy: it waits for
 * the wheel to go quiet, lets the glide run its full course, and then moves
 * the page a second time to the nearest boundary. Every scroll was a glide, a
 * pause and a correction. This takes the gesture itself instead: one wheel
 * gesture is one eased move straight to the next section, and nothing moves
 * after it lands.
 *
 * Only where it is safe to:
 *   - A section taller than the screen scrolls freely until its edge is
 *     reached, and only then does the next gesture turn the page, so nothing
 *     is ever trapped or skipped.
 *   - Outside the sections (the footer) the wheel scrolls as normal.
 *   - Touch is left to Lenis's own inertia. On a phone the sections are
 *     taller than the screen, and a swipe that lands where it was flung is
 *     what a phone reader expects.
 *   - The keyboard and the scrollbar keep their native behaviour.
 *
 * Sections are measured on each gesture, not cached, so content arriving
 * late or a resize never leaves a stale boundary. Does nothing at all under
 * reduced motion, where Lenis never loads.
 */
export function useSectionSnap(active, deps = []) {
  useEffect(() => {
    if (!active || typeof document === 'undefined' || prefersReducedMotion()) return undefined;

    let turning = false;
    let lastEvent = 0;
    let lastSize = 0;
    let gestureUsed = false;

    const sections = () => {
      const y = window.scrollY;
      return [...document.querySelectorAll('[data-snap]')].map((el) => {
        const r = el.getBoundingClientRect();
        return { top: Math.round(r.top + y), bottom: Math.round(r.bottom + y) };
      });
    };

    const turnTo = (lenis, target) => {
      const limit = lenis.limit;
      const to = Math.max(0, Math.min(target, limit));
      if (Math.abs(to - lenis.scroll) < 1) return false;
      turning = true;
      lenis.scrollTo(to, {
        duration: TURN_DURATION,
        easing: easeInOutCubic,
        lock: true,
        force: true,
        onComplete: () => { turning = false; },
      });
      return true;
    };

    pager = ({ deltaY, event }) => {
      if (!event.type.includes('wheel') || event.ctrlKey) return true;
      const lenis = activeLenis;
      // Stopped is the menu or the lightbox holding the page; Lenis handles it.
      if (!lenis || lenis.isStopped) return true;
      // A box that scrolls by itself, like the header's card menu, keeps its
      // wheel. Lenis asks the pager before it looks for data-lenis-prevent,
      // so without this the page turned and the box never moved.
      if (event.target instanceof Element && event.target.closest('[data-lenis-prevent], [data-lenis-prevent-wheel]')) return true;

      const now = performance.now();
      const size = Math.abs(deltaY);
      const gap = now - lastEvent;
      const newGesture = gap > GESTURE_LONG_GAP
        || size > lastSize * GESTURE_RISE + MIN_DELTA
        || (gap > GESTURE_GAP && size >= lastSize);
      lastEvent = now;
      lastSize = size;
      if (newGesture && !turning) gestureUsed = false;

      const take = () => {
        if (event.cancelable) event.preventDefault();
        return false;
      };

      // Mid-turn, or the tail of the gesture that started it: swallow.
      if (turning || gestureUsed) return take();
      if (Math.abs(deltaY) < MIN_DELTA) return true;

      const vh = window.innerHeight;
      const y = lenis.scroll;
      const list = sections();
      const down = deltaY > 0;
      const i = list.findIndex((s) => y >= s.top - SLACK && y < s.bottom - SLACK);
      if (i === -1) {
        // Above the first section, or in the footer: free, except that coming
        // up out of the footer lands on the last section rather than drifting.
        const last = list[list.length - 1];
        if (!down && last && y < last.bottom + vh && y > last.bottom - vh) {
          gestureUsed = true;
          return turnTo(lenis, Math.max(last.top, last.bottom - vh)) ? take() : true;
        }
        return true;
      }

      const s = list[i];
      if (down) {
        // Still more of a tall section below the screen: scroll it.
        if (s.bottom > y + vh + SLACK) return true;
        const next = list[i + 1];
        gestureUsed = true;
        // The next section, or past the last one onto whatever follows it.
        return turnTo(lenis, next && next.top <= s.bottom + SLACK ? next.top : s.bottom) ? take() : true;
      }

      // Up: within a tall section, scroll; at its top, turn back a page,
      // landing on the end of the previous section if that one is tall.
      if (y > s.top + SLACK && s.bottom - s.top > vh + SLACK) return true;
      gestureUsed = true;
      if (y > s.top + SLACK) return turnTo(lenis, s.top) ? take() : true;
      const prev = list[i - 1];
      if (!prev) return turnTo(lenis, 0) ? take() : true;
      return turnTo(lenis, Math.max(prev.top, prev.bottom - vh)) ? take() : true;
    };

    return () => {
      pager = null;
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

/**
 * Scrolls to whatever element a hash names, through Lenis when it is running so
 * the two never disagree about where the page is. Falls back to the browser's
 * own anchor behaviour, and to the top of the page when the id is not there.
 *
 * Clearance for the floating pill is the target's own `scroll-margin-top`,
 * which Lenis honours just as the browser does. An offset here as well would
 * count it twice and stop the page short of the target.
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
    activeLenis.scrollTo(target);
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
