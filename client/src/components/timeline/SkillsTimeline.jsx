/*
 * The capability index as a horizontal timeline, adapted from the 21st.dev
 * Timeline component (React Bits family, GSAP variant).
 *
 * What is kept from the original: a tall section with a sticky screen inside
 * it, a wide slider pulled leftward on xPercent as the page scrolls, a rule
 * that draws itself across the middle, and items alternating above and below
 * it, each with a stalk, a dot and text that rises into place. The scroll
 * positions, the slide distance and the mobile breakpoint are its numbers.
 *
 * What is changed, and why:
 *
 *   Dates are gone. The original keys every item to a year and a month. These
 *   are capabilities, not events, and the practice publishes no dates for
 *   them, so inventing a chronology to fill the slot would be inventing
 *   record. Each item carries a short field name where the year sat.
 *
 *   Colour comes from the luxury palette rather than from props. The original
 *   takes a #ff5f00 accent and CSS variables that do not exist here; velvet on
 *   cream, with linen for the rule, is the site's own contrast.
 *
 *   useGSAP is replaced by useEffect and gsap.context. @gsap/react is not a
 *   dependency here and one hook does not justify adding it; context gives the
 *   same scoping and the same revert on cleanup.
 *
 *   Corners are square and the labels are set in the site's serif.
 *
 * The whole module is imported dynamically by its caller, so gsap, ScrollTrigger
 * and SplitText stay out of the main bundle and out of the SSR pass.
 */
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

import { onSmoothScroll } from '../../lib/motion.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

const MOBILE = 600;

export default function SkillsTimeline({
  items = [],
  title = '',
  stats = [],
  image,
  imageAlt = '',
  lede = '',
  reduced = false,
}) {
  const sectionRef = useRef(null);
  const sliderRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    const slider = sliderRef.current;
    if (!section || !slider || items.length === 0) return undefined;

    // Lenis owns the scroll position on this site, and ScrollTrigger would
    // otherwise learn about it from the native event a frame later. Every
    // trigger here is scrubbed, so that lag reads as stutter.
    const unsubscribe = onSmoothScroll(() => ScrollTrigger.update());

    const ctx = gsap.context(() => {
      const isMobile = window.innerWidth < MOBILE;
      const slidePercent = isMobile ? -57 : -65;
      const ruleWidth = isMobile ? '65%' : '98%';

      gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: isMobile ? '82% 50%' : '92% bottom',
          scrub: true,
        },
        defaults: { ease: 'none' },
      }).fromTo(slider, { xPercent: 0 }, { xPercent: slidePercent });

      if (reduced) {
        gsap.set('.tl-rule', { width: ruleWidth });
        items.forEach((item) => {
          gsap.set(`.tl-stalk-${item.id}`, { scaleY: 1 });
          gsap.set(`.tl-dot-${item.id}`, { scale: 1 });
        });
        return;
      }

      gsap.to('.tl-rule', {
        width: ruleWidth,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: isMobile ? 'top 30%' : 'top 25%',
          end: isMobile ? '80% 50%' : '92% bottom',
          scrub: true,
        },
      });

      // The original hard-codes seven start/end pairs. Spreading them across
      // the run instead means the index can grow or shrink without anyone
      // having to retype the table.
      const first = isMobile ? 22 : 6;
      const last = isMobile ? 69 : 65;
      const span = items.length > 1 ? (last - first) / (items.length - 1) : 0;

      const splits = [];

      items.forEach((item, i) => {
        const start = first + span * i;
        const stalk = `.tl-stalk-${item.id}`;
        const dot = `.tl-dot-${item.id}`;
        // Odd items hang under the rule, even ones over it, exactly as the
        // markup below alternates them.
        const isAbove = i % 2 === 0;

        gsap.set(stalk, { scaleY: 0, transformOrigin: isAbove ? 'bottom bottom' : 'top top' });
        gsap.set(dot, { scale: 0 });

        const label = new SplitText(`.tl-label-${item.id}`, { type: 'chars, words, lines', mask: 'lines' });
        const body = new SplitText(`.tl-body-${item.id}`, { type: 'chars, words, lines', mask: 'lines' });
        splits.push(label, body);

        gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: `${start}% 30%`,
            end: `${start + (isMobile ? 10 : 20)}% 50%`,
            scrub: true,
          },
        })
          .to(stalk, { scaleY: 1, duration: 0.48 })
          .to(dot, { scale: 1, duration: 0.48 }, '<')
          .fromTo(label.lines, { y: 100 }, { y: 0, delay: -0.96, duration: 1.2, stagger: 0.02, ease: 'power2.out' })
          .fromTo(body.lines, { y: 100 }, { y: 0, duration: 1.2, stagger: 0.02, ease: 'power2.out' }, '<');
      });

      // A resize changes the breakpoint, the slide distance and every trigger
      // position, and ScrollTrigger caches all of them.
      const onResize = () => ScrollTrigger.refresh();
      window.addEventListener('resize', onResize);

      return () => {
        splits.forEach((split) => split?.revert?.());
        window.removeEventListener('resize', onResize);
      };
    }, sectionRef);

    return () => {
      unsubscribe();
      ctx.revert();
    };
  }, [items, reduced]);

  if (items.length === 0) return null;

  return (
    <section
      ref={sectionRef}
      data-skills-timeline
      className="relative h-[260vh] w-full bg-luxury-cream max-[600px]:h-[340vh]"
    >
      <div className="sticky top-0 flex h-svh w-full flex-col justify-center overflow-hidden">
        {/* The heading holds still in the page gutter while the index travels
            past underneath it. Set to the same step of the scale the other
            home headings use, and pulled out of the gutter the same way. */}
        {title && (
          <div className="px-section">
            <h2 className="-ml-[6vw] font-serif text-[clamp(1.8rem,3.3vw,2.8rem)] font-light leading-[1.1] tracking-[-0.014em] text-balance text-luxury-velvet">
              {title}
            </h2>
          </div>
        )}

        <div
          ref={sliderRef}
          className="mt-[5vh] flex h-[34vw] w-[230vw] items-center gap-[5vw] px-section max-[600px]:h-[62vh] max-[600px]:w-[760vw] max-[600px]:px-[7vw]"
        >
          {/* The plate that opens the run, at the same 4:3 the bays use. */}
          <div className="h-full w-[30vw] shrink-0 overflow-hidden border border-luxury-linen bg-luxury-creamSoft max-[600px]:h-[62vw] max-[600px]:w-[82vw]">
            {image ? (
              <img
                src={image}
                alt={imageAlt}
                draggable={false}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            ) : (
              <span aria-hidden="true" className="block h-full w-full bg-luxury-travertine" />
            )}
          </div>

          {(lede || stats.length > 0) && (
            <div className="w-[26vw] shrink-0 max-[600px]:w-[70vw]">
              {lede && (
                <p className="font-sans text-[0.9375rem] leading-[1.8] text-luxury-velvet/80">{lede}</p>
              )}

              {/* The two figures the practice does publish, carried into the
                  run rather than left behind on a screen of their own. */}
              {stats.length > 0 && (
                <dl className="mt-[3vh] grid gap-[3vh]">
                  {stats.map((stat) => (
                    <div key={stat.label}>
                      <dt className="font-serif text-[clamp(2.2rem,4.4vw,3.4rem)] font-light leading-[0.92] tracking-[-0.02em] text-luxury-velvet">
                        {stat.value}
                      </dt>
                      <dd className="mt-3 max-w-[24ch] font-sans text-[0.8125rem] leading-[1.7] text-luxury-velvet/65">
                        {stat.label}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          )}

          <div className="relative h-full w-full">
            {/* The rule the index hangs off. It draws itself across as the
                slider travels, so the line arrives with the work. */}
            <div className="absolute left-0 top-1/2 flex h-fit w-full -translate-y-1/2 items-center">
              <div className="tl-rule h-px w-0 bg-luxury-linen" />
            </div>

            {/* Each item is anchored to the rule rather than padded away from
                it. The stack is absolute, and the edge that meets the centre
                line is the one the dot sits on: bottom-1/2 for an item above
                the rule, top-1/2 for one below. Laying them out inside a
                full-height cell instead, which is what the original does with
                its own fixed heights, put the body copy straight through the
                line at this type size. */}
            <ol className="relative flex h-full items-stretch gap-[6vw]">
              {items.map((item, i) => {
                const isAbove = i % 2 === 0;

                const label = (
                  <p className={`tl-label-${item.id} font-serif text-[clamp(1.1rem,1.7vw,1.5rem)] font-light leading-[1.15] text-luxury-velvet`}>
                    {item.label}
                  </p>
                );
                const body = (
                  <p className={`tl-body-${item.id} mt-3 max-w-[22ch] font-sans text-[0.8125rem] leading-[1.7] text-luxury-velvet/65`}>
                    {item.line}
                  </p>
                );
                const stalk = (
                  <span
                    aria-hidden="true"
                    className={`tl-stalk-${item.id} block h-[4.5vw] w-px shrink-0 bg-luxury-velvet/45 max-[600px]:h-[11vw]`}
                  />
                );
                // Half the dot hangs past the edge of the stack, so it sits
                // centred on the rule rather than resting against it.
                const dot = (
                  <span
                    aria-hidden="true"
                    className={`tl-dot-${item.id} -ml-[3px] block h-[7px] w-[7px] shrink-0 bg-luxury-velvet ${
                      isAbove ? '-mb-[3px]' : '-mt-[3px]'
                    }`}
                  />
                );

                return (
                  <li key={item.id} className="relative h-full w-[20vw] shrink-0 max-[600px]:w-[58vw]">
                    <div
                      className={`absolute left-0 flex w-full flex-col items-start ${
                        isAbove ? 'bottom-1/2' : 'top-1/2'
                      }`}
                    >
                      {isAbove ? (
                        <>
                          {label}
                          {body}
                          <span className="mt-5 flex flex-col items-start">
                            {stalk}
                            {dot}
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="mb-5 flex flex-col items-start">
                            {dot}
                            {stalk}
                          </span>
                          {label}
                          {body}
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
