/**
 * Seeds the portfolio, journal, roles and one hero slide, so a local install
 * renders with real rows and real photographs instead of empty states.
 *
 * These are the design's PLACEHOLDER names, locations and years, and the
 * photographs are Unsplash stock standing in for the practice's own work.
 * Replace them through the admin dashboard.
 *
 * Kept in step with client/src/lib/demo.js, which serves the same content to a
 * frontend-only deployment (Vercel, with no API behind it). They are
 * deliberately separate copies: demo.js is built to be deleted, and deleting it
 * must not break this script.
 *
 * Safe to re-run: rows are upserted by slug, so only these slugs are touched.
 * An image uploaded through the admin is never replaced by a stock one.
 */
import slugify from 'slugify';
import { prisma, connectDb, disconnectDb } from '../config/db.js';

const photo = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=2000&q=80`;

const PROJECTS = [
  {
    title: 'Worli Duplex',
    location: 'Mumbai',
    year: 2025,
    discipline: 'Residential',
    client: 'Private client',
    coverImage: photo('1600607687939-ce8a6c25118c'),
    gallery: [photo('1600573472550-8090b5e0745e'), photo('1600121848594-d8644e57abab')],
    summary: 'Two floors of a sea-facing apartment joined by a new stair, with teak panelling carried through both levels.',
    description:
      'The brief was to join two apartments into one home without losing the sea view from either floor. A new steel stair was cut through the slab, and the structure around it was strengthened before any finish went in.\n\nTeak panelling runs through both levels on a single datum, so the joinery reads as one piece from the entrance to the terrace.',
  },
  {
    title: 'The Bone House',
    location: 'Ahmedabad',
    year: 2024,
    discipline: 'Residential',
    client: 'Kothari Family',
    coverImage: photo('1618221195710-dd6b41faaea6'),
    gallery: [photo('1600210492486-724fe5c67fb0'), photo('1616486338812-3dadae4b4ace')],
    summary: 'A quiet family house in lime plaster and oak, arranged around a long clerestory.',
    description:
      'Every wall is finished in lime plaster, which is where the house takes its name. A clerestory along the living room brings in northern light without the heat of the afternoon sun.\n\nThe oak floor and the built-in seating were made in our workshop and fitted before the plaster was applied.',
  },
  {
    title: 'Kesar',
    location: 'Udaipur',
    year: 2024,
    discipline: 'Hospitality',
    client: 'Amrai Hospitality',
    coverImage: photo('1566073771259-6a8506099945'),
    gallery: [photo('1631049307264-da0ec9d70304')],
    summary: 'A lakeside retreat with a timber pool deck, built to open before the winter season.',
    description:
      'The deck and pool sit on an existing plinth, so the waterproofing was designed as a complete system before any timber went down. The guest rooms keep their original stone walls under new timber ceilings.\n\nThe programme was held to the week, and the property opened on its planned date.',
  },
  {
    title: 'Ashram Road Offices',
    location: 'Ahmedabad',
    year: 2023,
    discipline: 'Workplace',
    client: 'Vistaar Workspaces',
    coverImage: photo('1497366811353-6870744d04b2'),
    gallery: [photo('1497366216548-37526070297c')],
    summary: 'An open studio floor with exposed concrete ceilings and a glass meeting room at its centre.',
    description:
      'The existing slab was repaired and left exposed, with services run in the open along a strict grid. Full-height glazing on two sides lights the whole floor.\n\nThe meeting room is a steel and glass box set on the building grid, so it went in without touching the ceiling.',
  },
  {
    title: 'Panjim Guesthouse',
    location: 'Goa',
    year: 2023,
    discipline: 'Hospitality',
    client: 'Casa Aldona',
    coverImage: photo('1582719478250-c89cae4dc85b'),
    gallery: [photo('1615874959474-d609969a20ed')],
    summary: 'A restored Portuguese-era house, now six guest rooms with timber floors and louvred windows.',
    description:
      'The house had stood empty for a decade and the roof had failed. We rebuilt the roof structure, treated the laterite walls, and relaid the timber floors on the original joists wherever they could be saved.\n\nEach room keeps its louvred windows, repaired rather than replaced.',
  },
  {
    title: 'Stone Court',
    location: 'Bengaluru',
    year: 2022,
    discipline: 'Residential',
    client: 'Private client',
    coverImage: photo('1600566753190-17f0baa2a6c3'),
    gallery: [photo('1484154218962-a197022b5858')],
    summary: 'A courtyard house in timber and stone, with an upper floor cantilevered over the entrance.',
    description:
      'The upper floor cantilevers over the entrance court, so the RCC frame was designed and poured before any of the interior was drawn in detail.\n\nThe timber cladding and the stone paving were selected together, so the two finishes weather at the same rate.',
  },
  {
    title: 'Tanvi Atelier',
    location: 'Mumbai',
    year: 2022,
    discipline: 'Retail',
    client: 'Rukmini Retail',
    coverImage: photo('1600585154526-990dced4db0d'),
    gallery: [photo('1586023492125-27b2c045efd7')],
    summary: 'A fashion atelier behind a dark facade and a screen of timber slats.',
    description:
      'The facade was fabricated in our workshop in sections and installed over two nights to keep the street open. Behind it, the atelier is a single room with a fitting area and a cutting table.\n\nThe timber screen filters the street by day and gives the shopfront its rhythm at night.',
  },
  {
    title: 'The Long Table',
    location: 'Ahmedabad',
    year: 2021,
    discipline: 'Hospitality',
    client: 'Fennel Hospitality',
    coverImage: photo('1604014237800-1c9102c219da'),
    gallery: [photo('1617806118233-18e1de247200')],
    summary: 'A restaurant built around one long communal table, with a timber wall and an open fireplace.',
    description:
      'The room is organised around a single table that seats the whole restaurant. The fireplace needed a new flue through two floors of an occupied building, which set the order of every other trade.\n\nThe timber wall conceals the service door and the storage behind it.',
  },
];

const JOURNAL = [
  {
    kind: 'Material',
    title: 'On the honest edge of a stone',
    publishedAt: new Date('2026-08-12'),
    coverImage: photo('1556912173-3bb406ef7e77'),
    excerpt: 'Kota stone does not want to be mistaken for marble. The edge is where it tells you so.',
    content:
      'Kota stone does not want to be mistaken for marble. The edge is where it tells you so.\n\nA polished face can pass for something grander from across a room. The edge cannot. Cut it square and the layers show; round it over and the stone looks as if it is apologising. We cut Kota with a small chamfer and leave the edge honed rather than polished, so it reads as what it is.\n\nThe same rule holds for most materials we work with. Decide what the edge is going to say before the slab is ordered, because it is the part people touch.',
  },
  {
    kind: 'Practice',
    title: 'Why we still draw sections by hand',
    publishedAt: new Date('2026-06-03'),
    coverImage: photo('1600494603989-9650cf6ddd3d'),
    excerpt: 'A section drawn by hand is slower, and that is the point. You notice what you are drawing.',
    content:
      'A section drawn by hand is slower, and that is the point. You notice what you are drawing.\n\nOn screen, a wall is a pair of lines at whatever thickness the software offers. On paper, you have to decide how the plaster meets the skirting, where the waterproofing turns up, and how deep the shadow gap really is. Those decisions are cheap on a drawing board and expensive on site.\n\nEvery trade still gets CAD drawings from us. The hand section comes first, and it is where most site problems are solved before they happen.',
  },
  {
    kind: 'Light',
    title: 'Evening light in a west-facing room',
    publishedAt: new Date('2026-04-21'),
    coverImage: photo('1493809842364-78817add7ffb'),
    excerpt: 'West light arrives late, low and warm. Most rooms fight it. A few are built around it.',
    content:
      'West light arrives late, low and warm. Most rooms fight it. A few are built around it.\n\nThe usual response is heavy curtains and tinted glass, which leave the room dim at exactly the hour people use it most. We would rather set the depth of the window reveal so the low sun is caught and softened before it reaches the floor.\n\nA deep reveal, a pale lime plaster that takes the colour of the light, and a floor that does not throw glare back. That is usually enough.',
  },
];

const SLIDES = [
  {
    title: 'Built to the drawing',
    caption: 'Structural execution and turnkey interiors, carried from bare shell to handover by our own teams.',
    image: photo('1600585154340-be6161a56a0c'),
    ctaLabel: 'See all work',
    ctaHref: '/projects',
  },
];

/* The three bays on /expertise. This copy used to live in the page itself; it
   is a database row now, so the practice can edit it in the dashboard. The
   number each one shows comes from its position, not from anything stored. */
const SERVICES = [
  {
    title: 'Turnkey Contracting',
    body: 'Structural RCC framed structures, complex structural repairs, fabrication, and precision interior civil execution. One accountable team from bare shell to handover.',
    lines: ['RCC framed structures', 'Complex structural repair', 'Fabrication', 'Interior civil execution'],
    material: 'Concrete technology carried through from mix design to finished surface.',
    image: photo('1613490493576-7fde63acd811'),
  },
  {
    title: 'Project Consulting',
    body: 'Advanced on-site planning, technical guidance for civil works, multi-trade on-site coordination, and BOQ estimation. The drawing is read before it is priced.',
    lines: ['On-site planning', 'Technical guidance', 'Multi-trade coordination', 'BOQ estimation'],
    material: 'Sequencing held to the week so trades arrive in the order the build needs.',
    image: photo('1497366216548-37526070297c'),
  },
  {
    title: 'Engineering and Waterproofing',
    body: 'Advanced waterproofing solutions applied without breaking existing structures, structural rehabilitation, and long-lasting civil protection.',
    lines: ['Non-invasive waterproofing', 'Structural rehabilitation', 'Civil protection', 'Membrane systems'],
    material: 'Advanced systems chosen for structural durability, not for the first inspection.',
    image: photo('1512917774080-9991f1c4c750'),
  },
  {
    title: 'Interior Fit-Out',
    body: 'Joinery, stone, flooring and finishes set out against the shell as built rather than as drawn, so the last trade is not the one that finds the discrepancy.',
    lines: ['Joinery and millwork', 'Stone and tile', 'Flooring systems', 'Finish carpentry'],
    material: 'Setting out taken off the built shell, so nothing is discovered at the skirting.',
    image: photo('1586023492125-27b2c045efd7'),
  },
  {
    title: 'Restoration and Retrofit',
    body: 'Repair of ageing structures, strengthening to current code, and new services threaded through buildings that were never drawn to carry them.',
    lines: ['Structural strengthening', 'Facade repair', 'Code compliance', 'Services retrofit'],
    material: 'What can be kept is kept, and replacement is costed as the last resort it is.',
    image: photo('1604014237800-1c9102c219da'),
  },
  {
    title: 'Services Coordination',
    body: 'Mechanical, electrical and plumbing routed and clash checked against the frame before anything is cut, chased or cast.',
    lines: ['MEP routing', 'Clash detection', 'Sleeve and insert planning', 'Commissioning support'],
    material: 'Every penetration settled on the drawing before it is cut into the slab.',
    image: photo('1617806118233-18e1de247200'),
  },
  {
    title: 'Facade and Glazing',
    body: 'Glazing systems, cladding and weather sealing, set out to the frame and water tested in place before the interior behind them is closed up.',
    lines: ['Glazing systems', 'Cladding', 'Weather sealing', 'Water testing'],
    material: 'Tested on site, in position, while there is still access to put it right.',
    image: photo('1600494603989-9650cf6ddd3d'),
  },
];

/* What the About page offers for download. The file ships with the frontend
   (client/public/downloads) rather than living in server/uploads, so it exists
   on a frontend-only deploy too, where there is no API and no disk. Anything
   the practice uploads later lands in /uploads as usual. */
const DOCUMENTS = [
  {
    title: 'Company brochure',
    file: '/downloads/bhanu-enterprise-brochure.pdf',
    size: 191893,
  },
];

const JOBS = [
  {
    title: 'Junior architect',
    department: 'Design',
    employmentType: 'FullTime',
    location: 'Ahmedabad',
    experience: '1-3 years',
    openings: 2,
    summary: 'Draw with us. Plan, section and joinery detail on live residential and hospitality work.',
    description:
      'You will work beside two senior architects on two or three projects at a time, from first survey through to the 1:5 details the workshop builds from.\n\nWe draw more than most practices and we draw earlier. If you like resolving a room on paper before anyone cuts anything, you will recognise the way we work.',
    responsibilities: [
      'Plan, section and elevation packages under a project lead',
      'Reflected ceiling and lighting layouts',
      'Joinery details at 1:5 alongside the workshop',
      'Site measurement and as-built surveys',
    ],
    requirements: [
      'B.Arch or equivalent',
      'AutoCAD and SketchUp; Rhino welcome but not required',
      'A portfolio showing drawings, not only renders',
      'Willingness to spend a day a week on site',
    ],
  },
  {
    title: 'Site engineer',
    department: 'Site',
    employmentType: 'FullTime',
    location: 'Mumbai',
    experience: '3-6 years',
    openings: 1,
    summary: 'Hold the detail on site. One project at a time, reporting weekly.',
    description:
      'Our site engineers carry a single project at a time, which is unusual and deliberate. You are the person who makes sure what was drawn is what gets built.',
    responsibilities: [
      'Daily supervision of civil, MEP and finishing trades',
      'Weekly site report with photographs',
      'Vendor coordination and material inspection',
      'Snagging and handover',
    ],
    requirements: [
      'Diploma or degree in civil engineering',
      'Experience on high-specification interior fit-outs',
      'Comfortable reading joinery details',
      'Based in Mumbai, or willing to relocate',
    ],
  },
  {
    title: 'Joiner, solid timber',
    department: 'Workshop',
    employmentType: 'FullTime',
    location: 'Ahmedabad',
    experience: '5+ years',
    openings: 2,
    summary: 'Bench work in our own workshop. Solid timber, veneer and the occasional impossible curve.',
    description:
      'The workshop is the reason our details survive. We prototype before every production run, and we do not accept a substitute because it was easier to source.',
    responsibilities: [
      'Bench joinery from 1:5 drawings',
      'Prototyping ahead of production runs',
      'Finishing and pre-assembly before dispatch',
      'Site installation with the fitting team',
    ],
    requirements: [
      'Five years or more at a joinery bench',
      'Confident with solid timber and veneered panel work',
      'Able to read a detail drawing without an intermediary',
    ],
  },
  {
    title: 'Waterproofing supervisor',
    department: 'Site',
    employmentType: 'FullTime',
    location: 'Ahmedabad',
    experience: '4-8 years',
    openings: 1,
    summary: 'Own the half of the building nobody photographs: terraces, wet areas and basements.',
    description:
      'Waterproofing fails quietly and expensively, usually because it was treated as a coat rather than a system. This role owns the system, from substrate preparation to the flood test.',
    responsibilities: [
      'Substrate preparation and slope checks before any membrane',
      'Application supervision for terraces, wet areas and basements',
      'Flood testing and written sign-off on every zone',
      'Warranty paperwork with the material suppliers',
    ],
    requirements: [
      'Four years or more on waterproofing systems',
      'Familiar with membrane, crystalline and cementitious systems',
      'Willing to stop a trade that is working over a wet substrate',
    ],
  },
  {
    title: 'Studio coordinator',
    department: 'Operations',
    employmentType: 'FullTime',
    location: 'Ahmedabad',
    experience: '2-5 years',
    openings: 1,
    summary: 'Keep the studio, four sites and one workshop pointing the same way.',
    description:
      'A practice of our size runs on one person knowing where everything is. That is this role.',
    responsibilities: [
      'Project scheduling and studio calendar',
      'Client correspondence and meeting notes',
      'Procurement paperwork and vendor accounts',
      'Sample library and material archive',
    ],
    requirements: [
      'Two years in a design, architecture or construction studio',
      'Excellent written English',
      'Comfortable chasing people politely and repeatedly',
    ],
  },
  {
    title: 'Lighting design intern',
    department: 'Design',
    employmentType: 'Internship',
    location: 'Ahmedabad',
    experience: 'Final year or recent graduate',
    openings: 1,
    summary: 'Six months alongside our lighting designer, on live projects.',
    description:
      'A paid six-month placement. You will work on real reflected ceiling plans for real rooms, not exercises.',
    responsibilities: [
      'Lighting layouts and fixture schedules',
      'Mock-ups and on-site lux readings',
      'Maintaining the fixture library',
    ],
    requirements: [
      'Final-year student or recent graduate in architecture or lighting design',
      'Working knowledge of DIALux or a similar tool',
      'Available for six continuous months',
    ],
  },
];

const slugFor = (title) => slugify(title, { lower: true, strict: true });

/** A photograph uploaded through the admin always outranks the stock stand-in. */
const keepUploaded = (existing, fallback) => existing || fallback;

async function seedContent() {
  await connectDb();

  for (const [i, p] of PROJECTS.entries()) {
    const slug = slugFor(p.title);
    const existing = await prisma.project.findUnique({ where: { slug } });
    const data = {
      ...p,
      slug,
      coverImage: keepUploaded(existing?.coverImage, p.coverImage),
      gallery: existing?.gallery?.length ? existing.gallery : p.gallery,
      // Featured projects lead the hero carousel and fill the home gallery.
      featured: i < 5,
      status: 'published',
      order: i,
    };
    await prisma.project.upsert({ where: { slug }, update: data, create: data });
  }

  for (const j of JOURNAL) {
    const slug = slugFor(j.title);
    const existing = await prisma.blog.findUnique({ where: { slug } });
    const data = {
      ...j,
      slug,
      coverImage: keepUploaded(existing?.coverImage, j.coverImage),
      tags: [j.kind],
      author: 'Bhanu Enterprise',
      status: 'published',
    };
    await prisma.blog.upsert({ where: { slug }, update: data, create: data });
  }

  for (const [i, s] of SLIDES.entries()) {
    const slug = slugFor(s.title);
    const existing = await prisma.slide.findUnique({ where: { slug } });
    const data = {
      ...s,
      slug,
      image: keepUploaded(existing?.image, s.image),
      status: 'published',
      order: i,
    };
    await prisma.slide.upsert({ where: { slug }, update: data, create: data });
  }

  for (const [i, s] of SERVICES.entries()) {
    const slug = slugFor(s.title);
    const existing = await prisma.service.findUnique({ where: { slug } });
    const data = {
      ...s,
      slug,
      image: keepUploaded(existing?.image, s.image),
      status: 'published',
      order: i,
    };
    await prisma.service.upsert({ where: { slug }, update: data, create: data });
  }

  for (const [i, d] of DOCUMENTS.entries()) {
    const slug = slugFor(d.title);
    const existing = await prisma.document.findUnique({ where: { slug } });
    const data = {
      ...d,
      slug,
      // A file uploaded through the admin outranks the one that ships with the
      // frontend, the same way an uploaded photograph does.
      file: keepUploaded(existing?.file, d.file),
      size: existing?.file ? existing.size : d.size,
      status: 'published',
      order: i,
    };
    await prisma.document.upsert({ where: { slug }, update: data, create: data });
  }

  // The marquee's clients: the named ones behind the sample projects, once
  // each. "Private client" is a way of declining to name one, so it is left out.
  const CLIENTS = [...new Map(
    PROJECTS
      .filter((p) => p.client && p.client !== 'Private client')
      .map((p) => [p.client, { name: p.client, caption: [p.discipline, p.location].filter(Boolean).join('. ') }]),
  ).values()];

  for (const [i, c] of CLIENTS.entries()) {
    const slug = slugFor(c.name);
    const existing = await prisma.client.findUnique({ where: { slug } });
    const data = { ...c, slug, logo: existing?.logo ?? '', status: 'published', order: i };
    await prisma.client.upsert({ where: { slug }, update: data, create: data });
  }

  for (const [i, j] of JOBS.entries()) {
    const slug = slugFor(j.title);
    const data = { ...j, slug, status: 'published', publishedAt: new Date(), order: i };
    await prisma.job.upsert({ where: { slug }, update: data, create: data });
  }

  console.log(
    `[seed] ${PROJECTS.length} projects, ${JOURNAL.length} journal entries, ${SLIDES.length} slide, `
    + `${SERVICES.length} services, ${DOCUMENTS.length} download, ${CLIENTS.length} clients and ${JOBS.length} roles upserted`,
  );
  console.log("[seed] placeholder names and stock photography — replace them in the admin");

  await disconnectDb();
}

seedContent().catch(async (err) => {
  console.error('[seed] failed:', err.message);
  await disconnectDb().catch(() => {});
  process.exit(1);
});
