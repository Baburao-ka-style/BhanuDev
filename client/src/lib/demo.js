/**
 * DEMO CONTENT. Frontend only, and built to be deleted.
 *
 * Why it exists: the site is deployed on its own (Vercel serving client/ as a
 * static site) with no API and no database behind it, so every /api request
 * answers with the host's HTML 404 page. lib/api.js notices the server is
 * unreachable and answers public GET requests from here instead, in exactly
 * the shape the real endpoints return, so the whole site renders for a client
 * demo. The moment a real API answers, its data is used and nothing in this
 * file is read.
 *
 * Everything here is SAMPLE CONTENT: the photographs are Unsplash stock images
 * standing in for the practice's own work. The server's seed script
 * (server/src/scripts/seed-content.js) writes the same content into the
 * database, so a local install with the API running looks like this demo. The
 * two are separate copies on purpose, so deleting this file breaks nothing.
 *
 * ---------------------------------------------------------------------------
 * HOW TO REMOVE IT, once the API is live
 *   1. Delete this file.
 *   2. In lib/api.js: delete the `demoGet` import and the `unreachable()`
 *      helper, and have the two call sites throw the ApiError directly.
 *   3. In pages/BhanuMonograph.jsx: delete the STOCK block and the `src={...}`
 *      props that read from it. Those plates then fall back to the tonal
 *      fields they were designed around.
 * Nothing else refers to any of it.
 * ---------------------------------------------------------------------------
 */

const photo = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=2000&q=80`;

const PUBLISHED = '2026-08-01T00:00:00.000Z';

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
].map((p, i) => ({
  id: i + 1,
  slug: slugOf(p.title),
  ...p,
  completedAt: null,
  // The first five feed the hero carousel and the home page gallery.
  featured: i < 5,
  status: 'published',
  order: i,
  createdAt: PUBLISHED,
  updatedAt: PUBLISHED,
}));

const BLOGS = [
  {
    kind: 'Material',
    title: 'On the honest edge of a stone',
    publishedAt: '2026-08-12T00:00:00.000Z',
    coverImage: photo('1556912173-3bb406ef7e77'),
    excerpt: 'Kota stone does not want to be mistaken for marble. The edge is where it tells you so.',
    content:
      'Kota stone does not want to be mistaken for marble. The edge is where it tells you so.\n\nA polished face can pass for something grander from across a room. The edge cannot. Cut it square and the layers show; round it over and the stone looks as if it is apologising. We cut Kota with a small chamfer and leave the edge honed rather than polished, so it reads as what it is.\n\nThe same rule holds for most materials we work with. Decide what the edge is going to say before the slab is ordered, because it is the part people touch.',
  },
  {
    kind: 'Practice',
    title: 'Why we still draw sections by hand',
    publishedAt: '2026-06-03T00:00:00.000Z',
    coverImage: photo('1600494603989-9650cf6ddd3d'),
    excerpt: 'A section drawn by hand is slower, and that is the point. You notice what you are drawing.',
    content:
      'A section drawn by hand is slower, and that is the point. You notice what you are drawing.\n\nOn screen, a wall is a pair of lines at whatever thickness the software offers. On paper, you have to decide how the plaster meets the skirting, where the waterproofing turns up, and how deep the shadow gap really is. Those decisions are cheap on a drawing board and expensive on site.\n\nEvery trade still gets CAD drawings from us. The hand section comes first, and it is where most site problems are solved before they happen.',
  },
  {
    kind: 'Light',
    title: 'Evening light in a west-facing room',
    publishedAt: '2026-04-21T00:00:00.000Z',
    coverImage: photo('1493809842364-78817add7ffb'),
    excerpt: 'West light arrives late, low and warm. Most rooms fight it. A few are built around it.',
    content:
      'West light arrives late, low and warm. Most rooms fight it. A few are built around it.\n\nThe usual response is heavy curtains and tinted glass, which leave the room dim at exactly the hour people use it most. We would rather set the depth of the window reveal so the low sun is caught and softened before it reaches the floor.\n\nA deep reveal, a pale lime plaster that takes the colour of the light, and a floor that does not throw glare back. That is usually enough.',
  },
].map((b, i) => ({
  id: i + 1,
  slug: slugOf(b.title),
  ...b,
  tags: [b.kind],
  author: 'Bhanu Enterprise',
  status: 'published',
  readingMinutes: Math.max(1, Math.ceil(b.content.split(/\s+/).length / 200)),
  createdAt: b.publishedAt,
  updatedAt: b.publishedAt,
}));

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
].map((j, i) => ({
  id: i + 1,
  slug: slugOf(j.title),
  ...j,
  status: 'published',
  closesAt: null,
  isClosed: false,
  publishedAt: PUBLISHED,
  order: i,
  createdAt: PUBLISHED,
  updatedAt: PUBLISHED,
}));

const SLIDES = [
  {
    id: 1,
    title: 'Built to the drawing',
    slug: 'built-to-the-drawing',
    caption: 'Structural execution and turnkey interiors, carried from bare shell to handover by our own teams.',
    image: photo('1600585154340-be6161a56a0c'),
    ctaLabel: 'See all work',
    ctaHref: '/projects',
    hasCta: true,
    startsAt: null,
    endsAt: null,
    status: 'published',
    order: 0,
    createdAt: PUBLISHED,
    updatedAt: PUBLISHED,
  },
];

/* The three bays on /expertise. A database row now, so the practice edits them
   in the dashboard; these stand in when there is no API behind the site. The
   number each one shows comes from its position in this list. */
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
].map((s, i) => ({
  id: i + 1,
  slug: slugOf(s.title),
  ...s,
  status: 'published',
  order: i,
  createdAt: PUBLISHED,
  updatedAt: PUBLISHED,
}));

/* What the About page offers for download. The file itself ships with the
   frontend (client/public/downloads), so it is there with or without an API. */
const DOCUMENTS = [
  {
    title: 'Company brochure',
    file: '/downloads/bhanu-enterprise-brochure.pdf',
    size: 191893,
  },
].map((d, i) => ({
  id: i + 1,
  slug: slugOf(d.title),
  ...d,
  status: 'published',
  order: i,
  createdAt: PUBLISHED,
  updatedAt: PUBLISHED,
}));

/* The home page's client marquee: the named clients behind the projects
   above, in the order a practice would list them. */
const CLIENTS = [
  { name: 'Kothari Family', caption: 'Residential. Ahmedabad' },
  { name: 'Amrai Hospitality', caption: 'Hospitality. Udaipur' },
  { name: 'Vistaar Workspaces', caption: 'Workplace. Ahmedabad' },
  { name: 'Casa Aldona', caption: 'Hospitality. Goa' },
  { name: 'Rukmini Retail', caption: 'Retail. Mumbai' },
  { name: 'Fennel Hospitality', caption: 'Hospitality. Ahmedabad' },
].map((c, i) => ({
  id: i + 1,
  slug: slugOf(c.name),
  ...c,
  logo: '',
  status: 'published',
  order: i,
  createdAt: PUBLISHED,
  updatedAt: PUBLISHED,
}));

/** Mirrors the server's slugify({ lower: true, strict: true }) for these titles. */
function slugOf(title) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/* Each public collection, with the list filters its real endpoint accepts. */
const COLLECTIONS = {
  projects: {
    rows: PROJECTS,
    filter: (row, q) =>
      (!q.get('featured') || String(row.featured) === q.get('featured')) &&
      (!q.get('discipline') || row.discipline === q.get('discipline')),
  },
  blogs: {
    rows: BLOGS,
    filter: (row, q) =>
      (!q.get('kind') || row.kind === q.get('kind')) && (!q.get('tag') || row.tags.includes(q.get('tag'))),
  },
  jobs: {
    rows: JOBS,
    filter: (row, q) =>
      (!q.get('department') || row.department === q.get('department')) &&
      (!q.get('employmentType') || row.employmentType === q.get('employmentType')),
  },
  slides: { rows: SLIDES, filter: () => true },
  services: { rows: SERVICES, filter: () => true },
  documents: { rows: DOCUMENTS, filter: () => true },
  clients: { rows: CLIENTS, filter: () => true },
  // Testimonials are a client's own words, so the demo has none to show.
  testimonials: { rows: [], filter: () => true },
};

/**
 * Answers a public GET the way the API would.
 *
 * @returns the response payload; `null` for a record that does not exist
 *          (the caller turns that into a 404); `undefined` for any path this
 *          file does not cover, such as /auth or /admin, which are never faked.
 */
export function demoGet(path) {
  const url = new URL(path, 'http://demo.local');
  const [, name, key, extra] = url.pathname.split('/');
  const source = COLLECTIONS[name];
  if (!source || extra !== undefined) return undefined;

  if (key) {
    const item = source.rows.find((row) => row.slug === key || String(row.id) === key);
    return item ? { item } : null;
  }

  const params = url.searchParams;
  const search = (params.get('q') ?? '').toLowerCase();
  const rows = source.rows.filter(
    (row) => source.filter(row, params) && (!search || (row.title ?? row.name).toLowerCase().includes(search)),
  );
  const limit = Math.min(100, Math.max(1, Number(params.get('limit')) || 12));
  const page = Math.max(1, Number(params.get('page')) || 1);

  return {
    items: rows.slice((page - 1) * limit, page * limit),
    total: rows.length,
    page,
    limit,
    pages: Math.ceil(rows.length / limit) || 1,
  };
}
