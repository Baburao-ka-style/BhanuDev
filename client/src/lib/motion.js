/**
 * The site's motion system: one smooth-scroll engine (Lenis), one animation
 * library (GSAP + ScrollTrigger), and the two reveal primitives every page
 * uses.
 *
 * Everything here loads dynamically inside an effect. Three reasons:
 *
 *   1. `npm run check:render` server-renders every route. A top-level
 *      `import Lenis from 'lenis'` touches `window` during that build.
 *   2. GSAP and Lenis together are ~70KB gzipped that the first paint does
 *      not need — the page is designed to be complete before they arrive.
 *   3. Under `prefers-reduced-motion` neither is fetched at all, rather than
 *      fetched and then told to do nothing.
 *
 * The CSS contract, and the reason this file is shaped the way it is: the
 * *finished* state is always the default. Nothing is hidden until the code that
 * will reveal it exists and is running — `html.js` (set at the bottom of this
 * module, so it only lands if the module ran), plus a `[data-reveal-root]` for
 * section reveals, plus a per-element `.is-armed` for masked headings. A reader
 * with JavaScript off, a blocked chunk, or reduced motion therefore gets a
 * complete page, never the blank one that scroll-reveal systems usually fail to.
 */
import { useEffect, useRef } from 'react';

const REDUCED = '(prefers-reduced-motion: reduce)';

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia(REDUCED).matches;
}

/* --------------------------------------------------------------- the stack */

let stackPromise = null;

/**
 * Loads GSAP + ScrollTrigger once and hands the same instance to every caller.
 * Resolves to null when motion is unwanted or the chunk fails to load, and
 * every consumer treats null as "render the final state and stop".
 */
export function loadMotion() {
  if (typeof window === 'undefined' || prefersReducedMotion()) return Promise.resolve(null);

  if (!stackPromise) {
    stackPromise = Promise.all([import('gsap'), import('gsap/ScrollTrigger')])
      .then(([{ gsap }, { ScrollTrigger }]) => {
        gsap.registerPlugin(ScrollTrigger);
        return { gsap, ScrollTrigger };
      })
      .catch(() => null);
  }
  return stackPromise;
}

/* ------------------------------------------------------------------- Lenis */

/**
 * The live Lenis instance, if one is running.
 *
 * Module-level rather than context because exactly one exists for the whole
 * app and the only thing outside SiteLayout that needs it is scrollToTop.
 */
let activeLenis = null;

/**
 * Mounts Lenis for the lifetime of the app and drives it from GSAP's ticker,
 * so scroll position and animation share one clock. Two rAF loops reading the
 * same scroll value is the usual source of ScrollTrigger jitter.
 *
 * Lenis is the site's only smooth-scroll engine. Locomotive is deliberately
 * not installed: it wants to own a scroll container, which fights the
 * position:sticky header and the 100dvh hero.
 */
export function useSmoothScroll() {
  useEffect(() => {
    let lenis;
    let killed = false;
    let onTick;
    let onRefresh;
    let stack;

    (async () => {
      stack = await loadMotion();
      if (!stack || killed) return;

      const { gsap, ScrollTrigger } = stack;
      const { default: Lenis } = await import('lenis');
      if (killed) return;

      lenis = new Lenis({
        duration: 1.05,
        // Long, decelerating tail. Anything shorter feels like a scroll bug;
        // anything longer starts to feel like the page is resisting.
        easing: (t) => Math.min(1, 1.001 - 2 ** (-10 * t)),
        smoothWheel: true,
        // Touch scrolling is already smooth and momentum-tuned by the OS.
        // Overriding it makes the page feel detached from the finger.
        syncTouch: false,
      });

      lenis.on('scroll', ScrollTrigger.update);
      activeLenis = lenis;

      onTick = (time) => lenis.raf(time * 1000);
      gsap.ticker.add(onTick);
      gsap.ticker.lagSmoothing(0);

      // Late-loading photography changes every trigger's measurements.
      onRefresh = () => lenis.resize();
      ScrollTrigger.addEventListener('refreshInit', onRefresh);
      ScrollTrigger.refresh();
    })();

    return () => {
      killed = true;
      if (stack && onTick) stack.gsap.ticker.remove(onTick);
      if (stack && onRefresh) stack.ScrollTrigger.removeEventListener('refreshInit', onRefresh);
      if (lenis) {
        if (activeLenis === lenis) activeLenis = null;
        lenis.destroy();
      }
    };
  }, []);
}

/**
 * Sends the page back to the top on a route change.
 *
 * `window.scrollTo` alone is not enough once Lenis is running: Lenis keeps its
 * own animated scroll value and only reconciles it on the next frame it drives,
 * so a native jump leaves the two disagreeing and the first wheel event on the
 * new page snaps back to wherever the old one was left. Telling Lenis directly,
 * with `immediate`, moves both at once. Native scroll stays as the fallback for
 * the window before Lenis has loaded, and for reduced motion, where it never
 * loads at all.
 */
export function scrollToTop() {
  if (typeof window === 'undefined') return;
  if (activeLenis) {
    activeLenis.scrollTo(0, { immediate: true, force: true });
    return;
  }
  window.scrollTo(0, 0);
}

/* ----------------------------------------------------------- masked reveal */

function escapeHTML(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Splits a heading into per-word masks. The original string is put back as
 * `aria-label` and every generated span is `aria-hidden`, so a screen reader
 * announces one clean sentence rather than a stream of loose words.
 *
 * Only ever called on plain-text headings — splitting markup that contains a
 * link would destroy the link.
 */
function splitWords(el) {
  if (el.dataset.maskedReady === 'true') return;

  const text = el.textContent.replace(/\s+/g, ' ').trim();
  if (!text) return;

  el.setAttribute('aria-label', text);
  el.innerHTML = text
    .split(/(\s+)/)
    .map((part) =>
      part.trim()
        ? `<span class="word-mask" aria-hidden="true"><span class="word">${escapeHTML(part)}</span></span>`
        : part,
    )
    .join('');

  el.dataset.maskedReady = 'true';
}

/**
 * Reveals every `[data-masked]` heading inside `ref` word by word as it enters
 * the viewport. Returns nothing; cleanup is handled by the GSAP context.
 *
 * @param {object} ref      ref to the subtree to scan
 * @param {Array}  deps     re-run when async content arrives
 */
export function useMaskedReveal(ref, deps = []) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;

    let ctx;
    let killed = false;

    loadMotion().then((stack) => {
      if (!stack || killed || !ref.current) return;
      const { gsap, ScrollTrigger } = stack;

      ctx = gsap.context(() => {
        root.querySelectorAll('[data-masked]').forEach((el) => {
          splitWords(el);
          const words = el.querySelectorAll('.word');
          if (!words.length) return;

          // Arm and animate in the same tick. `.is-armed` is what applies the
          // hidden start state, so the copy is never hidden by anything that
          // is not already committed to revealing it.
          el.classList.add('is-armed');

          // fromTo, not to: `.is-armed` hides the words through a CSS
          // transform, which GSAP would read back as a pixel matrix. Animating
          // `yPercent` from that inferred value mixes units and can snap
          // straight to the end. Stating the start explicitly avoids it.
          gsap.fromTo(words, { yPercent: 110 }, {
            yPercent: 0,
            duration: 0.85,
            ease: 'power3.out',
            stagger: 0.035,
            scrollTrigger: { trigger: el, start: 'top 86%', once: true },
            // Clearing the inline transform hands the finished line back to the
            // document, so later reflows and font swaps do not fight GSAP.
            onComplete: () => {
              el.classList.remove('is-armed');
              gsap.set(words, { clearProps: 'transform,willChange' });
            },
          });
        });

        // Photography and the three webfonts all change where these headings
        // sit. Without this, a trigger measured against the pre-font layout can
        // sit above the fold and never fire.
        ScrollTrigger.refresh();
      }, root);
    });

    return () => {
      killed = true;
      if (ctx) ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/* ---------------------------------------------------------- section reveal */

/**
 * Adds `.is-in` to each `[data-reveal]` inside `ref` as it enters the viewport,
 * staggering siblings that share a `[data-reveal-group]` parent.
 *
 * Uses IntersectionObserver rather than ScrollTrigger: this is a one-shot class
 * toggle handed to CSS, so it needs neither GSAP's timeline nor a scrub, and it
 * keeps working if the GSAP chunk never arrives.
 */
export function useSectionReveals(ref, deps = []) {
  useEffect(() => {
    const root = ref.current;
    if (!root || typeof IntersectionObserver === 'undefined') return undefined;

    if (prefersReducedMotion()) {
      root.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-in'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        });
      },
      // A little past the fold, so the reveal reads as arrival rather than as
      // something the reader caught mid-animation.
      { rootMargin: '0px 0px -12% 0px', threshold: 0.08 },
    );

    root.querySelectorAll('[data-reveal]').forEach((el, i) => {
      // Group children cascade; standalone elements arrive on their own.
      const group = el.closest('[data-reveal-group]');
      if (group) {
        const siblings = [...group.querySelectorAll('[data-reveal]')];
        el.style.setProperty('--reveal-delay', `${siblings.indexOf(el) * 70}ms`);
      } else if (el.dataset.revealDelay) {
        el.style.setProperty('--reveal-delay', `${el.dataset.revealDelay}ms`);
      }
      void i;

      // This hook re-runs when async content arrives, which can happen after
      // the reader has already scrolled past where that content sits. An
      // IntersectionObserver only fires while an element *is* intersecting, so
      // anything already at or above the fold would never be observed
      // intersecting again and would stay at opacity 0 for good. Reveal those
      // immediately and only observe what is genuinely still below.
      const box = el.getBoundingClientRect();
      if (box.top < window.innerHeight) {
        el.classList.add('is-in');
        return;
      }

      observer.observe(el);
    });

    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/**
 * Convenience wrapper: one ref, both reveal systems. Most pages want exactly
 * this and nothing more.
 */
export function useEditorialMotion(deps = []) {
  const ref = useRef(null);
  useMaskedReveal(ref, deps);
  useSectionReveals(ref, deps);
  return ref;
}

/* ------------------------------------------------------------------ arming */

/* Set last, and only in a browser: everything above degrades to finished,
   static content without it. */
if (typeof document !== 'undefined') {
  document.documentElement.classList.add('js');
}
