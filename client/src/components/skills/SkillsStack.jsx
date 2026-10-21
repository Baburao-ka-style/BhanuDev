/*
 * The capability index, laid open.
 *
 * One screen: the statement in the middle and the capabilities on two rails
 * of cards either side of it, four a side, already at rest. Nothing is pinned
 * and nothing moves with the scroll; the page simply scrolls past it like any
 * other section.
 *
 * This was a stack that spread across a three-screen pinned scrub. The
 * composition it came to rest in is kept, because that was the part worth
 * having; the scrub, the pin and the pointer parallax are gone, and with them
 * the need for GSAP.
 *
 * The cards carry capabilities, not photographs. The practice publishes no
 * image per capability and inventing eight would be inventing record, so a
 * card is a plate of the same linen and cream the rest of the site is cut
 * from, with the field name and its line set in the site's own type.
 *
 * Below md there is not the width for two rails and a statement between them,
 * so the statement leads and the cards follow as a grid that takes the rest
 * of the screen in four equal rows. The lede gives way there, so the whole
 * section is still one screen on a phone.
 */

/* Where each card rests: `x` in vw from the centre of the screen, `row` one of
   the four rail positions. Each rail is nudged a little off true so the two
   columns read as placed rather than tabulated. Four to a side is the
   composition; past the end of the table a card takes the next free row of
   alternate rails, which keeps it visible without pretending to be composed. */
const PLACEMENT = [
  { x: -35, row: 0 },
  { x: -32, row: 1 },
  { x: -36, row: 2 },
  { x: -33, row: 3 },
  { x: 34, row: 0 },
  { x: 37, row: 1 },
  { x: 33, row: 2 },
  { x: 36, row: 3 },
];

const placement = (i) => PLACEMENT[i] ?? { x: i % 2 ? 34 : -34, row: i % 4 };

/* The rails share the screen below the navigation, split into four equal
   rows; a card is a little shorter than its row so the plates keep a gap. */
const CARD_W = '17vw';
const CARD_H = '21%';

/* One capability. The name sits at the foot of the plate with its line under
   it, the way the bays carry theirs. On a short phone the plates are too low
   for both, and the name stays. */
function SkillCard({ item }) {
  return (
    <article className="flex h-full w-full flex-col justify-end overflow-hidden border border-luxury-linen bg-luxury-creamSoft p-[1.4vw] max-md:p-4">
      <h3 className="font-serif text-[clamp(1.05rem,1.6vw,1.45rem)] font-light leading-[1.15] tracking-[-0.01em] text-luxury-velvet">
        {item.label}
      </h3>
      <p className="mt-1.5 font-sans text-[0.75rem] max-md:[@media(max-height:760px)]:hidden leading-[1.5] text-luxury-velvet/65 md:mt-2 md:text-[0.8125rem] md:leading-[1.6]">
        {item.line}
      </p>
    </article>
  );
}

/* The heading, the lede and the two figures the practice actually publishes.
   Centred between the rails, where any other alignment would sit off the axis
   they are measured from; left-aligned on a phone, where there is nothing
   either side of it and every other section begins at the gutter. */
function Statement({ title, lede, stats }) {
  return (
    <>
      {title && (
        <h2 className="max-w-[18ch] font-serif text-[clamp(1.8rem,3.3vw,2.8rem)] font-light leading-[1.1] tracking-[-0.014em] text-balance text-luxury-velvet md:mx-auto">
          {title}
        </h2>
      )}
      {lede && (
        <p className="mt-6 hidden max-w-[46ch] font-sans text-[0.9375rem] leading-[1.8] text-luxury-velvet/80 md:mx-auto md:block">
          {lede}
        </p>
      )}
      {stats.length > 0 && (
        <dl className="mt-[clamp(1rem,3svh,2.5rem)] max-md:[@media(max-height:600px)]:hidden flex flex-wrap gap-x-6 gap-y-8 md:mt-10 md:gap-x-16 md:justify-center">
          {stats.map((stat) => (
            <div key={stat.label}>
              <dt className="font-serif text-[clamp(2rem,3.8vw,3rem)] font-light leading-[0.92] tracking-[-0.02em] text-luxury-velvet">
                {stat.value}
              </dt>
              <dd className="mt-3 max-w-[16ch] font-sans md:max-w-[22ch] text-[0.8125rem] leading-[1.7] text-luxury-velvet/65 md:mx-auto">
                {stat.label}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );
}

export default function SkillsStack({ items = [], title = '', stats = [], lede = '' }) {
  if (items.length === 0) return null;

  return (
    <section
      data-snap
      className="relative flex h-svh min-h-[36rem] flex-col bg-luxury-cream px-section pb-[3svh] pt-[calc(var(--nav-h)+2svh)] md:block md:min-h-[40rem] md:px-0 md:py-0"
    >
      {/* The stage: everything below the navigation, so the top rail never
          slides under the pill. */}
      <div className="flex min-h-0 flex-1 flex-col md:absolute md:inset-x-0 md:bottom-[2svh] md:top-[calc(var(--nav-h)+1svh)] md:block">
        {/* The rails rest 23.5vw out from the middle at their nearest edge, so
            the statement is held inside that to keep the centre column its
            own. */}
        <div className="md:absolute md:inset-0 md:flex md:items-center md:justify-center md:text-center">
          <div className="md:w-[46vw]">
            <Statement title={title} lede={lede} stats={stats} />
          </div>
        </div>

        <ul className="mt-[clamp(1rem,3svh,3.5rem)] grid min-h-0 flex-1 auto-rows-fr grid-cols-2 gap-px bg-luxury-linen md:contents">
          {items.map((item, i) => {
            const { x, row } = placement(i);
            return (
              <li
                key={item.id}
                className="min-h-0 md:absolute md:-translate-x-1/2 md:-translate-y-1/2 md:[height:var(--h)] md:[left:var(--l)] md:[top:var(--t)] md:[width:var(--w)]"
                style={{
                  '--l': `calc(50% + ${x}vw)`,
                  '--t': `${12.5 + row * 25}%`,
                  '--w': CARD_W,
                  '--h': CARD_H,
                }}
              >
                <SkillCard item={item} />
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
