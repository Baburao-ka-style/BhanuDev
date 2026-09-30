/*
 * The way in: the wordmark over the whole screen, and the site entered by
 * scrolling through it.
 *
 * An overlay, not a section. The page underneath is held still and the gesture
 * is captured rather than performed, so the scroll never moves the document:
 * the reader pushes through the mark and arrives at the top of the site, not
 * 220vh down it. When it is done it unmounts, and there is nothing above the
 * landing page to scroll back into.
 *
 * That is the whole difference between entering a site and scrolling to it.
 * A tall section at the top of the page reads as the first thing on the page.
 * This reads as the door.
 *
 * Progress accumulates from wheel, touch drag and the keys that would
 * otherwise scroll, each normalised so a trackpad flick, a finger and the
 * space bar all cross it in about the same number of gestures. It only ever
 * goes forward: dragging back up would put the reader outside a door they
 * have already opened, which is not a state worth modelling.
 *
 * The mark is painted from the accumulated value inside a rAF, not on the
 * event, so a trackpad firing sixty times a second still costs one paint a
 * frame.
 *
 * Under reduced motion the page renders none of this, so nobody has to
 * perform a gesture to reach a page that was already there.
 */
import { useEffect, useRef, useState } from 'react';
import { useScrollLock } from '../../lib/motion.js';

/* How much gesture crosses the whole thing. Roughly two firm trackpad flicks,
 * or a finger drawn the height of the screen and a half. */
const TRAVEL = 1400;

/* Wheel deltas arrive in three units and browsers disagree about which. */
const LINE = 16;
const PAGE = 800;

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

export default function IntroReveal({ onDone }) {
  const markRef = useRef(null);
  const groundRef = useRef(null);
  const rootRef = useRef(null);
  const [leaving, setLeaving] = useState(false);

  // Held still underneath: Lenis is stopped and the document cannot scroll,
  // so the page is exactly where the reader will find it.
  useScrollLock(!leaving);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    let travelled = 0;
    let painted = -1;
    let frame = 0;
    let finished = false;

    const paint = () => {
      frame = 0;
      const p = clamp01(travelled / TRAVEL);
      if (p === painted) return;
      painted = p;

      if (markRef.current) {
        // Toward the reader and thinning out, so the site arrives from behind
        // the mark rather than from under it.
        markRef.current.style.transform = `scale(${1 + p * 5.5})`;
        markRef.current.style.opacity = String(clamp01(1 - p * 1.9));
      }
      if (groundRef.current) {
        // The cream goes a beat later, so the page is never briefly visible
        // behind a mark that is still solid.
        groundRef.current.style.opacity = String(clamp01(1 - Math.max(0, p - 0.25) * 1.9));
      }

      if (p >= 1 && !finished) {
        finished = true;
        // Unmounts on the next tick rather than inside the paint, so the last
        // frame is drawn before the overlay goes.
        setLeaving(true);
        onDone?.();
      }
    };

    const advance = (amount) => {
      if (finished || amount <= 0) return;
      travelled += amount;
      if (!frame) frame = window.requestAnimationFrame(paint);
    };

    const onWheel = (e) => {
      e.preventDefault();
      const unit = e.deltaMode === 1 ? LINE : e.deltaMode === 2 ? PAGE : 1;
      advance(Math.abs(e.deltaY * unit));
    };

    let touchY = null;
    const onTouchStart = (e) => { touchY = e.touches[0]?.clientY ?? null; };
    const onTouchMove = (e) => {
      e.preventDefault();
      const y = e.touches[0]?.clientY;
      if (y == null || touchY == null) return;
      // Doubled: a finger crossing the screen should do about what a flick of
      // the wheel does, and a screen is shorter than TRAVEL.
      advance(Math.max(0, touchY - y) * 2);
      touchY = y;
    };

    const KEYS = { ArrowDown: 120, PageDown: 400, ' ': 400, End: TRAVEL, Enter: TRAVEL, Escape: TRAVEL };
    const onKeyDown = (e) => {
      const step = KEYS[e.key];
      if (!step) return;
      e.preventDefault();
      advance(step);
    };

    // passive: false, because these have to be preventable: without that the
    // page underneath scrolls behind the overlay and the reader arrives part
    // way down it.
    root.addEventListener('wheel', onWheel, { passive: false });
    root.addEventListener('touchstart', onTouchStart, { passive: true });
    root.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('keydown', onKeyDown);

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      root.removeEventListener('wheel', onWheel);
      root.removeEventListener('touchstart', onTouchStart);
      root.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onDone]);

  if (leaving) return null;

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label="Bhanu Enterprise"
      className="fixed inset-0 z-50 grid place-items-center overflow-hidden overscroll-none touch-none"
    >
      {/* The ground the mark stands on, and what the site comes through. */}
      <div ref={groundRef} className="absolute inset-0 bg-luxury-cream" />

      <div ref={markRef} className="relative w-[min(78vw,64rem)] origin-center will-change-transform">
        <svg viewBox="0 0 2022.06 275.97" className="block h-auto w-full" role="img" aria-label="Bhanu Enterprise">
          <g fill="#00B1FF">
            <path d="M229.77,138.95c-0.69-7.5-24.7-13.36-24.7-13.36c28.16-8.44,24.24-16.18,24.24-16.18v-43.6l-11.08-7.97H109.74l-0.46,138.54h109.88l10.85-8.2C230,188.18,229.77,147.16,229.77,138.95z M193.76,179.04l-46.05-0.47c-1.04,0,0-42.55,0-42.55h30.47l15.58,7.74V179.04z M193.76,110l-15.58,7.74h-30.47c0,0-1.04-39.38,0-39.38h46.05V110z" />
            <path d="M258.16,58h38.78v56.67h48.01V58.11h36.93v138.27h-36.7v-60.94h-47.9v60.82h-39.01C258.28,196.27,258.45,57.71,258.16,58z" />
            <path d="M488.42,58.58l-39.47,0.35l-47.78,137.12l36.36,0.35l6.93-26.32h45.71l6.92,25.28h36.7L488.42,58.58z M449.64,152.41l18.01-58.52l17.31,58.69L449.64,152.41z" />
            <polygon points="553.86,196.38 553.86,58.23 587.79,58.23 641.46,137.52 641.46,58.58 679.55,58.58 679.55,196.04 644.93,196.04 590.56,116.05 590.56,196.04" />
            <polygon points="705.52,58.23 744.65,58.23 744.65,175.96 793.12,175.96 793.12,58.58 829.82,58.58 829.82,186.69 816.84,196.38 718.33,196.38 706.04,184.09" />
          </g>
          <g fill="#676767">
            <path d="M992.39,169.91l0.04,15.95h-42.74l0.01-30.12h56.43l7.33-3.75l-0.06-36.7l-8.89-5.48l-68.73-0.06l-8.89,5.48 l-0.2,75.8l8.83,5.54l68.82-0.26l9.18-5.8v-20.6H992.39z M992.17,122.1v23.01H949.7l-0.07-23.01H992.17z" />
            <path d="M1312.67,169.82l0.04,15.95h-42.74l0.01-30.12h56.43l7.33-3.75l-0.06-36.7l-8.89-5.48l-68.73-0.06l-8.89,5.48 l-0.2,75.8l8.83,5.54l68.82-0.26l9.18-5.8v-20.6H1312.67z M1312.46,122.01v23.01h-42.47l-0.07-23.01H1312.46z" />
            <path d="M1932.23,170l0.04,15.95h-41.81l0.01-30.12h55.19l7.17-3.75l-0.06-36.7l-8.69-5.48l-67.22-0.06l-8.69,5.48 l-0.2,75.8l8.64,5.54l67.31-0.26l8.97-5.8V170H1932.23z M1889.41,122.07h42.55v23.01h-42.47L1889.41,122.07z" />
            <path d="M1045.19,196.37v-86.68h23.08v3.81c0,0,52.4-4.5,58.29-3.46c5.89,1.04,7.16,6.12,7.16,6.12v80.33h-21.18 v-74.44l-44.28,1.84v72.49H1045.19z" />
            <polygon points="1174.39,109.75 1154.98,109.74 1155,122.12 1174.45,122.12 1174.45,189.82 1182.92,196.4 1222.21,196.4 1222.21,183.93 1195.64,183.93 1195.64,122.13 1222.13,122.13 1222.13,109.66 1195.73,109.66 1195.73,84.91 1174.52,84.91 " />
            <path d="M1365.65,196.31v-86.65l22.94,0.17v3.38c0,0,45.45-3.81,49.08-3.46c3.64,0.35,9.52,2.6,9.35,6.58 c-0.17,3.98,0,23.46,0,23.46h-23.03v-17.66l-35.49,1.73v72.63L1365.65,196.31z" />
            <path d="M1590.42,196.25v-86.65l22.94,0.17v3.38c0,0,45.45-3.81,49.08-3.46c3.64,0.35,9.52,2.6,9.35,6.58 c-0.17,3.98,0,23.46,0,23.46h-23.03v-17.66l-35.49,1.73v72.63L1590.42,196.25z" />
            <path d="M1551.3,110.04l-58.49,3.26v-3.38l-20.92-0.12v118.3l21.09,0.23v-32.03c0,0,32.55,0.26,46.22,0 c16.53-3.55,20.95-14.46,20.95-14.46v-66.48C1558.94,110.18,1551.3,110.04,1551.3,110.04z M1537.22,180.33c0,0-1.9,3.65-7.05,3.78 c-5.32,0-37.09,0-37.09,0l-0.17-60.45l44.32-1.85V180.33z" />
            {/* The I: a stem and its tittle, the only rects in the artwork. */}
            <rect x="1697.88" y="109.58" width="21.81" height="86.91" />
            <rect x="1697.88" y="77.95" width="21.81" height="15.7" />
            <path d="M1774.4,166.28v17.92h39.04l-0.09-14.2l-55.49-26.92c0,0-4.7-2.11-4.7-4.99c0-2.89,0.06-22.85,0.06-22.85 s0.63-4.91,9.46-5.48h64.58c0,0,6.69,0,8.94,5.54v22.77h-22.91V122.1h-38.84v10.85c0,0-0.4,1.73,2.06,2.86 c2.47,1.13,53.97,24.32,53.97,24.32s5.08,3.06,5.66,6.58c0.12,3.92,0,23.83,0,23.83s0.52,3.06-10.21,5.77c-10.39,0-64.92,0-64.92,0 s-8.14-0.98-9.64-6.41c0.06-10.16,0-23.49,0-23.49L1774.4,166.28z" />
          </g>
        </svg>
      </div>
    </div>
  );
}
