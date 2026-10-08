/*
 * The capability index as a stack that spreads.
 *
 * The cards begin gathered at the middle of a pinned screen, fanned like a
 * dealt hand, and travel out to their own places as the page scrolls. The
 * statement they were covering reads through once they have cleared it.
 *
 * Adapted from the Hyperiux "stack spread" pattern. What is kept: the tall
 * section with a sticky screen inside it, a clustered stack that scatters on
 * scroll progress, resting places given in viewport units, and a pointer
 * parallax that only engages once the spread has finished.
 *
 * What is changed, and why:
 *
 *   The cards carry capabilities, not photographs. The practice publishes no
 *   image per capability and inventing eight would be inventing record, so a
 *   card is a plate of the same linen and cream the rest of the site is cut
 *   from, with the field name and its line set in the site's own type.
 *
 *   GSAP drives it, not Motion. ScrollTrigger is already the scroll engine
 *   here and already drove the section this replaces; adding a second
 *   animation library would put two schedulers on the same frames for no
 *   gain. The scrub timeline stands in for useScroll/useTransform, and
 *   gsap.quickTo for the parallax spring.
 *
 *   There is no scroll hint. The reader is at the top of a page they arrived
 *   at by scrolling, and the site's own copy rules forbid the cue.
 *
 *   Corners are square and the background is cream, because the palette and
 *   the radius are the site's, not the component's.
 *
 *   Touch devices get the spread resolved into a grid rather than a pinned
 *   three-screen scrub. A phone has neither the pointer the parallax reads
 *   nor the width the scatter needs, and pinning that far on a touch screen
 *   is where this pattern usually comes apart.
 *
 * Imported dynamically by its caller, so gsap and ScrollTrigger stay out of
 * the main bundle and never reach the SSR pass.
 */
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { onSmoothScroll } from '../../lib/motion.js';

gsap.registerPlugin(ScrollTrigger);

/* Where the stack gathers before it spreads, and where each card ends up.
   `from` is the offset and angle while clustered, `to` the resting place,
   both in viewport units measured from the centre of the screen.

   The cards come to rest in two rails, four a side, and the middle of the
   screen stays empty for the statement. Scattering them all the way round it
   instead is what the original does, and it is the wrong shape here: the
   scatter is measured in vh and the statement is not, so on a short screen
   the top and bottom cards close on copy that has not moved. Rails hold at
   any height. The fan they arrive from is still a fan.

   Each rail is nudged a little off true so the two columns read as placed
   rather than tabulated. Four to a side is the composition: a ninth
   capability would need a ninth entry, and past the end of the table the
   cards fall back to an even ring, which keeps them visible and separated
   without pretending to be composed. */
const PLACEMENT = [
  { from: { x: -7, y: -5, rotate: -14 }, to: { x: -35, y: -32 } },
  { from: { x: 5, y: -8, rotate: 11 }, to: { x: -32, y: -10.7 } },
  { from: { x: -4, y: 6, rotate: -6 }, to: { x: -36, y: 10.7 } },
  { from: { x: 8, y: 3, rotate: 17 }, to: { x: -33, y: 32 } },
  { from: { x: -9, y: 2, rotate: -19 }, to: { x: 34, y: -32 } },
  { from: { x: 3, y: 9, rotate: 7 }, to: { x: 37, y: -10.7 } },
  { from: { x: 6, y: -3, rotate: -9 }, to: { x: 33, y: 10.7 } },
  { from: { x: -2, y: 7, rotate: 13 }, to: { x: 36, y: 32 } },
];

const placement = (i, total) => {
  if (i < PLACEMENT.length) return PLACEMENT[i];
  const angle = (i / total) * Math.PI * 2;
  return {
    from: { x: Math.cos(angle) * 7, y: Math.sin(angle) * 6, rotate: (i % 2 ? 12 : -12) },
    to: { x: Math.cos(angle) * 35, y: Math.sin(angle) * 33 },
  };
};

/* The stack holds still at the top of the pin, spreads across the middle of
   it, and holds again at the bottom, so the reader arrives and leaves on a
   settled composition rather than mid-flight. */
const SPREAD_START = 0.12;
const SPREAD_END = 0.9;

const STACK_SCALE = 0.84;
/* Four of these stack up each rail, so the height is what has to fit: four
   times 19vh leaves a little over 2vh between plates and a margin at both
   ends. The width is free. */
const CARD = { w: 17, h: 19 };

/* How far a card drifts against the pointer once it has come to rest. The
   back of the stack moves least, so the spread keeps a sense of depth. */
const DRIFT_X = 2.4;
const DRIFT_Y = 2;
const drift = (i, total) => (total <= 1 ? 1 : 0.5 + (i / (total - 1)) * 0.8);

const vwPx = (n) => (window.innerWidth * n) / 100;
const vhPx = (n) => (window.innerHeight * n) / 100;

/* Touch rather than width. A narrow window on a desktop still has a pointer
   and still has the room, and should keep the spread. */
function useCoarsePointer() {
  const [coarse, setCoarse] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    const read = () => setCoarse(mq.matches);
    read();
    mq.addEventListener('change', read);
    return () => mq.removeEventListener('change', read);
  }, []);
  return coarse;
}

/* One capability. The name sits at the foot of the plate with its line under
   it, the way the bays carry theirs, so the top of the card stays empty and
   the stack reads as a stack of card backs before it opens. */
function SkillCard({ item }) {
  return (
    <article className="flex h-full w-full flex-col justify-end border border-luxury-linen bg-luxury-creamSoft p-[1.4vw] max-md:p-5">
      <h3 className="font-serif text-[clamp(1.05rem,1.6vw,1.45rem)] font-light leading-[1.15] tracking-[-0.01em] text-luxury-velvet">
        {item.label}
      </h3>
      <p className="mt-2 font-sans text-[0.8125rem] leading-[1.6] text-luxury-velvet/65">
        {item.line}
      </p>
    </article>
  );
}

/* The statement the stack is sitting on. It carries the heading, the lede and
   the two figures the practice actually publishes, and it is the reason the
   cards move: they clear it.

   Centred under the spread, where the two rails of cards frame it and any
   other alignment would sit off the axis they are measured from. Left in the
   resolved version, where there is nothing either side of it and every other
   section on the site begins at the gutter. */
function Statement({ title, lede, stats, centred }) {
  const centre = centred ? 'mx-auto' : '';
  return (
    <>
      {title && (
        <h2 className={`${centre} max-w-[18ch] font-serif text-[clamp(1.8rem,3.3vw,2.8rem)] font-light leading-[1.1] tracking-[-0.014em] text-balance text-luxury-velvet`}>
          {title}
        </h2>
      )}
      {lede && (
        <p className={`${centre} mt-6 max-w-[46ch] font-sans text-[0.9375rem] leading-[1.8] text-luxury-velvet/80`}>
          {lede}
        </p>
      )}
      {stats.length > 0 && (
        <dl className={`mt-10 flex flex-wrap gap-x-16 gap-y-8 ${centred ? 'justify-center' : ''}`}>
          {stats.map((stat) => (
            <div key={stat.label}>
              <dt className="font-serif text-[clamp(2rem,3.8vw,3rem)] font-light leading-[0.92] tracking-[-0.02em] text-luxury-velvet">
                {stat.value}
              </dt>
              <dd className={`${centre} mt-3 max-w-[22ch] font-sans text-[0.8125rem] leading-[1.7] text-luxury-velvet/65`}>
                {stat.label}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );
}

export default function SkillsStack({
  items = [],
  title = '',
  stats = [],
  lede = '',
  reduced = false,
}) {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const coarse = useCoarsePointer();

  // The spread resolved rather than performed: a touch screen, or a reader who
  // has asked for less motion. Both get the same composition, laid out as a
  // grid instead of scattered across a pin.
  const still = coarse || reduced;

  useEffect(() => {
    const section = sectionRef.current;
    if (still || !section || items.length === 0) return undefined;

    // Lenis owns the scroll position here, and ScrollTrigger would otherwise
    // hear about it from the native event a frame late. This whole section is
    // scrubbed, so that lag reads as stutter.
    const unsubscribe = onSmoothScroll(() => ScrollTrigger.update());

    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray('[data-card]');
      // How far through the spread we are, read by the pointer parallax so the
      // drift arrives with the cards rather than tugging at the stack.
      const spread = { value: 0 };

      cards.forEach((card, i) => {
        const { from, to } = placement(i, cards.length);
        const inner = card.querySelector('[data-card-inner]');

        gsap.set(card, { xPercent: -50, yPercent: -50 });

        // Function values so a resize recomputes every position from the new
        // viewport instead of replaying the old pixels.
        gsap.fromTo(
          card,
          {
            x: () => vwPx(from.x),
            y: () => vhPx(from.y),
            rotate: from.rotate,
            scale: STACK_SCALE,
          },
          {
            x: () => vwPx(to.x),
            y: () => vhPx(to.y),
            rotate: 0,
            scale: 1,
            ease: 'none',
            immediateRender: true,
            scrollTrigger: {
              trigger: section,
              start: 'top top',
              end: 'bottom bottom',
              scrub: true,
              invalidateOnRefresh: true,
            },
          },
        );

        // The parallax rides on an inner element so it never contends with the
        // scrub for the same transform.
        const depth = drift(i, cards.length);
        const toX = gsap.quickTo(inner, 'x', { duration: 0.6, ease: 'power3.out' });
        const toY = gsap.quickTo(inner, 'y', { duration: 0.6, ease: 'power3.out' });
        card._parallax = (px, py) => {
          toX(-px * vwPx(DRIFT_X) * depth * spread.value);
          toY(-py * vhPx(DRIFT_Y) * depth * spread.value);
        };
      });

      // One timeline carries the hold, the spread and the hold again. Its
      // progress is what the cards, the statement and the parallax all read.
      gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress;
            spread.value = gsap.utils.clamp(
              0,
              1,
              (p - SPREAD_START) / (SPREAD_END - SPREAD_START),
            );
          },
        },
      });

      // The statement fades up once the cards are clear of it, not before, or
      // it reads through the stack it is meant to be hidden behind.
      gsap.fromTo(
        '[data-statement]',
        { autoAlpha: 0, scale: 0.94 },
        {
          autoAlpha: 1,
          scale: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: '34% top',
            end: '70% top',
            scrub: true,
            invalidateOnRefresh: true,
          },
        },
      );

      let pointerX = 0;
      let pointerY = 0;
      let frame = 0;
      const apply = () => {
        frame = 0;
        cards.forEach((card) => card._parallax?.(pointerX, pointerY));
      };
      const onMove = (event) => {
        pointerX = (event.clientX / window.innerWidth) * 2 - 1;
        pointerY = (event.clientY / window.innerHeight) * 2 - 1;
        if (!frame) frame = requestAnimationFrame(apply);
      };
      const onLeave = () => {
        pointerX = 0;
        pointerY = 0;
        if (!frame) frame = requestAnimationFrame(apply);
      };

      window.addEventListener('pointermove', onMove, { passive: true });
      document.addEventListener('pointerleave', onLeave);

      // A resize moves every resting place and every trigger position, and
      // ScrollTrigger caches both.
      const onResize = () => ScrollTrigger.refresh();
      window.addEventListener('resize', onResize);

      return () => {
        if (frame) cancelAnimationFrame(frame);
        window.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerleave', onLeave);
        window.removeEventListener('resize', onResize);
      };
    }, sectionRef);

    return () => {
      unsubscribe();
      ctx.revert();
    };
  }, [items, still]);

  if (items.length === 0) return null;

  // Resolved: the statement, then the capabilities as a grid of the same
  // plates, divided by the hairlines the rest of the site uses.
  if (still) {
    return (
      <section data-snap className="flex min-h-svh flex-col justify-center bg-luxury-cream px-section py-[max(2.5rem,4vw)]">
        <Statement title={title} lede={lede} stats={stats} centred={false} />
        {/* The spread, resolved. The plates keep their own edges and the grid
            closes the gap between them to a hairline, so the set reads the
            way the cards do once they have come to rest. Two to a row is a
            phone; a desktop asking for less motion has the width for four. */}
        <ul className="mt-14 grid grid-cols-2 gap-px bg-luxury-linen lg:grid-cols-4">
          {items.map((item) => (
            <li key={item.id} className="min-h-[9.5rem]">
              <SkillCard item={item} />
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <section ref={sectionRef} data-skills-stack className="relative h-[300vh] w-full bg-luxury-cream">
      <div ref={stageRef} className="sticky top-0 h-svh w-full overflow-hidden">
        {/* The rails rest 24.5vw out from the middle at their nearest edge, so
            the statement is held inside that to keep the centre column its
            own. */}
        <div
          data-statement
          className="pointer-events-none absolute inset-0 z-[5] flex flex-col items-center justify-center text-center"
        >
          <div className="w-[46vw] max-w-[46vw]">
            <Statement title={title} lede={lede} stats={stats} centred />
          </div>
        </div>

        <ul className="absolute inset-0 z-10">
          {items.map((item, i) => (
            <li
              key={item.id}
              data-card
              className="absolute left-1/2 top-1/2 will-change-transform"
              style={{ width: `${CARD.w}vw`, height: `${CARD.h}vh`, zIndex: i + 2 }}
            >
              <div data-card-inner className="h-full w-full">
                <SkillCard item={item} />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
