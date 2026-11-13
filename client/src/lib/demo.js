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
 * The projects, bays and clients are the practice's own, from its 2026
 * brochure, with the brochure's photographs (served from client/public/work,
 * so they ship with the frontend). The journal entries and the roles are
 * still sample content on Unsplash stock. The server's seed script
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

/* The brochure's photographed projects first, then every other project its
   lists name, without a cover image. Slugs are written out because the
   server's slugify drops the dots in initials (M.K.N. to mkn), which slugOf
   below would not. */
const PROJECTS = [
  {
    title: 'Apartment in Trump Tower',
    slug: 'apartment-in-trump-tower',
    discipline: 'Residential',
    location: 'Worli, Mumbai',
    year: 2024,
    client: '',
    summary: '1,600 sq ft. Featured in Architectural Digest, April 2025.',
    description: '',
    coverImage: '/work/apartment-in-trump-tower/01.jpg',
    gallery: [
      '/work/apartment-in-trump-tower/02.jpg',
      '/work/apartment-in-trump-tower/03.jpg',
      '/work/apartment-in-trump-tower/04.jpg',
    ],
    featured: true,
  },
  {
    title: 'Apartment in Navroz',
    slug: 'apartment-in-navroz',
    discipline: 'Residential',
    location: 'Pali Hill, Bandra, Mumbai',
    year: 2023,
    client: '',
    summary: '1,400 sq ft. Featured in Architectural Digest, August 2023.',
    description: '',
    coverImage: '/work/apartment-in-navroz/01.jpg',
    gallery: [
      '/work/apartment-in-navroz/02.jpg',
      '/work/apartment-in-navroz/03.jpg',
      '/work/apartment-in-navroz/04.jpg',
      '/work/apartment-in-navroz/05.jpg',
      '/work/apartment-in-navroz/06.jpg',
      '/work/apartment-in-navroz/07.jpg',
      '/work/apartment-in-navroz/08.jpg',
      '/work/apartment-in-navroz/09.jpg',
      '/work/apartment-in-navroz/10.jpg',
      '/work/apartment-in-navroz/11.jpg',
    ],
    featured: true,
  },
  {
    title: 'Apartment in World Towers',
    slug: 'apartment-in-world-towers',
    discipline: 'Residential',
    location: 'Lower Parel, Mumbai',
    year: 2022,
    client: '',
    summary: '2,400 sq ft. Featured in Good Homes, October 2023.',
    description: '',
    coverImage: '/work/apartment-in-world-towers/01.jpg',
    gallery: [
      '/work/apartment-in-world-towers/02.jpg',
      '/work/apartment-in-world-towers/03.jpg',
      '/work/apartment-in-world-towers/04.jpg',
      '/work/apartment-in-world-towers/05.jpg',
      '/work/apartment-in-world-towers/06.jpg',
      '/work/apartment-in-world-towers/07.jpg',
      '/work/apartment-in-world-towers/08.jpg',
      '/work/apartment-in-world-towers/09.jpg',
      '/work/apartment-in-world-towers/10.jpg',
      '/work/apartment-in-world-towers/11.jpg',
    ],
    featured: true,
  },
  {
    title: 'Affirma Capital',
    slug: 'affirma-capital',
    discipline: 'Commercial',
    location: 'Worli, Mumbai',
    year: 2024,
    client: 'Affirma Capital',
    summary: 'Office in Avighna House. 2,500 sq ft.',
    description: '',
    coverImage: '/work/affirma-capital/01.jpg',
    gallery: [
      '/work/affirma-capital/02.jpg',
      '/work/affirma-capital/03.jpg',
      '/work/affirma-capital/04.jpg',
      '/work/affirma-capital/05.jpg',
      '/work/affirma-capital/06.jpg',
      '/work/affirma-capital/07.jpg',
      '/work/affirma-capital/08.jpg',
      '/work/affirma-capital/09.jpg',
      '/work/affirma-capital/10.jpg',
    ],
    featured: true,
  },
  {
    title: 'Terrace Lounge, The Malabar Hill Club',
    slug: 'terrace-lounge-the-malabar-hill-club',
    discipline: 'Hospitality',
    location: 'Malabar Hill, Mumbai',
    year: 2015,
    client: 'The Malabar Hill Club',
    summary: '',
    description: '',
    coverImage: '/work/terrace-lounge-the-malabar-hill-club/01.jpg',
    gallery: [
      '/work/terrace-lounge-the-malabar-hill-club/02.jpg',
      '/work/terrace-lounge-the-malabar-hill-club/03.jpg',
      '/work/terrace-lounge-the-malabar-hill-club/04.jpg',
      '/work/terrace-lounge-the-malabar-hill-club/05.jpg',
      '/work/terrace-lounge-the-malabar-hill-club/06.jpg',
    ],
    featured: true,
  },
  {
    title: 'Duplex Penthouse in Le Pepellion',
    slug: 'duplex-penthouse-in-le-pepellion',
    discipline: 'Residential',
    location: 'Mount Mary, Bandra, Mumbai',
    year: 2017,
    client: '',
    summary: '3,500 sq ft.',
    description: '',
    coverImage: '/work/duplex-penthouse-in-le-pepellion/01.jpg',
    gallery: [
      '/work/duplex-penthouse-in-le-pepellion/02.jpg',
      '/work/duplex-penthouse-in-le-pepellion/03.jpg',
      '/work/duplex-penthouse-in-le-pepellion/04.jpg',
      '/work/duplex-penthouse-in-le-pepellion/05.jpg',
      '/work/duplex-penthouse-in-le-pepellion/06.jpg',
      '/work/duplex-penthouse-in-le-pepellion/07.jpg',
      '/work/duplex-penthouse-in-le-pepellion/08.jpg',
      '/work/duplex-penthouse-in-le-pepellion/09.jpg',
    ],
    featured: false,
  },
  {
    title: 'Apartment in IndiaBulls Sky',
    slug: 'apartment-in-indiabulls-sky',
    discipline: 'Residential',
    location: 'Lower Parel, Mumbai',
    year: 2022,
    client: '',
    summary: '2,200 sq ft.',
    description: '',
    coverImage: '/work/apartment-in-indiabulls-sky/01.jpg',
    gallery: [
      '/work/apartment-in-indiabulls-sky/02.jpg',
      '/work/apartment-in-indiabulls-sky/03.jpg',
      '/work/apartment-in-indiabulls-sky/04.jpg',
      '/work/apartment-in-indiabulls-sky/05.jpg',
      '/work/apartment-in-indiabulls-sky/06.jpg',
      '/work/apartment-in-indiabulls-sky/07.jpg',
      '/work/apartment-in-indiabulls-sky/08.jpg',
      '/work/apartment-in-indiabulls-sky/09.jpg',
      '/work/apartment-in-indiabulls-sky/10.jpg',
    ],
    featured: false,
  },
  {
    title: 'Apartment in Lady Ratan Tower',
    slug: 'apartment-in-lady-ratan-tower',
    discipline: 'Residential',
    location: 'Worli, Mumbai',
    year: 2021,
    client: '',
    summary: '1,600 sq ft.',
    description: '',
    coverImage: '/work/apartment-in-lady-ratan-tower/01.jpg',
    gallery: [
      '/work/apartment-in-lady-ratan-tower/02.jpg',
      '/work/apartment-in-lady-ratan-tower/03.jpg',
      '/work/apartment-in-lady-ratan-tower/04.jpg',
      '/work/apartment-in-lady-ratan-tower/05.jpg',
      '/work/apartment-in-lady-ratan-tower/06.jpg',
      '/work/apartment-in-lady-ratan-tower/07.jpg',
      '/work/apartment-in-lady-ratan-tower/08.jpg',
      '/work/apartment-in-lady-ratan-tower/09.jpg',
    ],
    featured: false,
  },
  {
    title: 'Apartment in Madhu Sagar',
    slug: 'apartment-in-madhu-sagar',
    discipline: 'Residential',
    location: 'Kemps Corner, Mumbai',
    year: 2022,
    client: '',
    summary: '1,500 sq ft.',
    description: '',
    coverImage: '/work/apartment-in-madhu-sagar/01.jpg',
    gallery: [
      '/work/apartment-in-madhu-sagar/02.jpg',
      '/work/apartment-in-madhu-sagar/03.jpg',
      '/work/apartment-in-madhu-sagar/04.jpg',
      '/work/apartment-in-madhu-sagar/05.jpg',
      '/work/apartment-in-madhu-sagar/06.jpg',
      '/work/apartment-in-madhu-sagar/07.jpg',
      '/work/apartment-in-madhu-sagar/08.jpg',
      '/work/apartment-in-madhu-sagar/09.jpg',
      '/work/apartment-in-madhu-sagar/10.jpg',
    ],
    featured: false,
  },
  {
    title: 'Apartment in Phoenix Towers',
    slug: 'apartment-in-phoenix-towers',
    discipline: 'Residential',
    location: 'Lower Parel, Mumbai',
    year: 2018,
    client: '',
    summary: '3,000 sq ft.',
    description: '',
    coverImage: '/work/apartment-in-phoenix-towers/01.jpg',
    gallery: [
      '/work/apartment-in-phoenix-towers/02.jpg',
      '/work/apartment-in-phoenix-towers/03.jpg',
      '/work/apartment-in-phoenix-towers/04.jpg',
      '/work/apartment-in-phoenix-towers/05.jpg',
      '/work/apartment-in-phoenix-towers/06.jpg',
      '/work/apartment-in-phoenix-towers/07.jpg',
      '/work/apartment-in-phoenix-towers/08.jpg',
      '/work/apartment-in-phoenix-towers/09.jpg',
      '/work/apartment-in-phoenix-towers/10.jpg',
    ],
    featured: false,
  },
  {
    title: 'Rinai Boutique',
    slug: 'rinai-boutique',
    discipline: 'Additional',
    location: 'Todi Mill Compound, Lower Parel, Mumbai',
    year: 2016,
    client: 'Rinai',
    summary: 'Boutique at Todi Mill Compound. 1,500 sq ft.',
    description: '',
    coverImage: '/work/rinai-boutique/01.jpg',
    gallery: [
      '/work/rinai-boutique/02.jpg',
      '/work/rinai-boutique/03.jpg',
      '/work/rinai-boutique/04.jpg',
      '/work/rinai-boutique/05.jpg',
    ],
    featured: false,
  },
  {
    title: 'Cornerstone',
    slug: 'cornerstone',
    discipline: 'Commercial',
    location: 'Bandra, Mumbai',
    year: 2024,
    client: 'Cornerstone',
    summary: 'Celebrity management offices.',
    description: '',
    coverImage: '/work/cornerstone/01.jpg',
    gallery: [
      '/work/cornerstone/02.jpg',
      '/work/cornerstone/03.jpg',
      '/work/cornerstone/04.jpg',
      '/work/cornerstone/05.jpg',
      '/work/cornerstone/06.jpg',
      '/work/cornerstone/07.jpg',
      '/work/cornerstone/08.jpg',
    ],
    featured: false,
  },
  {
    title: 'Gymnasium, The P. J. Hindu Gymkhana',
    slug: 'gymnasium-the-p-j-hindu-gymkhana',
    discipline: 'Hospitality',
    location: 'Marine Lines, Mumbai',
    year: null,
    client: 'The P. J. Hindu Gymkhana',
    summary: '',
    description: '',
    coverImage: '/work/gymnasium-the-p-j-hindu-gymkhana/01.jpg',
    gallery: [
      '/work/gymnasium-the-p-j-hindu-gymkhana/02.jpg',
      '/work/gymnasium-the-p-j-hindu-gymkhana/03.jpg',
    ],
    featured: false,
  },
  {
    title: 'Apartment in Rustomjee Paramount',
    slug: 'apartment-in-rustomjee-paramount',
    discipline: 'Residential',
    location: 'Khar, Mumbai',
    year: 2022,
    client: 'Rani Mukherjee (Actress)',
    summary: '4,500 sq ft. For Rani Mukherjee (Actress).',
    description: '',
    coverImage: '/work/apartment-in-rustomjee-paramount/01.jpg',
    gallery: [
      '/work/apartment-in-rustomjee-paramount/02.jpg',
      '/work/apartment-in-rustomjee-paramount/03.jpg',
    ],
    featured: false,
  },
  {
    title: 'Apartment in Sonawala Building',
    slug: 'apartment-in-sonawala-building',
    discipline: 'Residential',
    location: 'Marine Drive, Mumbai',
    year: 2024,
    client: '',
    summary: '2,000 sq ft.',
    description: '',
    coverImage: '/work/apartment-in-sonawala-building/01.jpg',
    gallery: [
      '/work/apartment-in-sonawala-building/02.jpg',
      '/work/apartment-in-sonawala-building/03.jpg',
      '/work/apartment-in-sonawala-building/04.jpg',
    ],
    featured: false,
  },
  {
    title: 'Apartment in Shanudeep',
    slug: 'apartment-in-shanudeep',
    discipline: 'Residential',
    location: 'Altamount Road, Mumbai',
    year: 2016,
    client: '',
    summary: '3,500 sq ft.',
    description: 'Photographed: the den room.',
    coverImage: '/work/apartment-in-shanudeep/01.jpg',
    gallery: [
      '/work/apartment-in-shanudeep/02.jpg',
      '/work/apartment-in-shanudeep/03.jpg',
    ],
    featured: false,
  },
  {
    title: 'Residence in IndiaBulls Sky, Prabhadevi',
    slug: 'residence-in-indiabulls-sky-prabhadevi',
    discipline: 'Residential',
    location: 'Prabhadevi, Mumbai',
    year: null,
    client: '',
    summary: '',
    description: '',
    coverImage: '/work/residence-in-indiabulls-sky-prabhadevi/01.jpg',
    gallery: [
      '/work/residence-in-indiabulls-sky-prabhadevi/02.jpg',
      '/work/residence-in-indiabulls-sky-prabhadevi/03.jpg',
      '/work/residence-in-indiabulls-sky-prabhadevi/04.jpg',
    ],
    featured: false,
  },
  {
    title: 'Residence in Island City Centre',
    slug: 'residence-in-island-city-centre',
    discipline: 'Residential',
    location: 'Wadala, Mumbai',
    year: null,
    client: '',
    summary: '',
    description: '',
    coverImage: '/work/residence-in-island-city-centre/01.jpg',
    gallery: [
      '/work/residence-in-island-city-centre/02.jpg',
    ],
    featured: false,
  },
].map((p, i) => ({
  id: i + 1,
  ...p,
  completedAt: null,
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

/* No demo slides: the hero carousel runs on the featured projects alone. */
const SLIDES = [];

/* The nine bays on /expertise, as the practice listed them in November 2026.
   A database row now, so the practice edits them in the dashboard; these
   stand in when there is no API behind the site. The number each one
   shows comes from its position in this list. */
const SERVICES = [
  {
    title: 'Architecture & Interior Design',
    body: 'Planning a space and designing its interior, then developing that design into the details, drawings and specifications a site builds from.',
    lines: ['Space planning and layout development', 'Interior design and conceptualization', 'Design development and detailing', 'Construction drawings and specifications'],
    material: '',
    image: '/work/duplex-penthouse-in-le-pepellion/01.jpg',
  },
  {
    title: 'Civil & Structural Works',
    body: 'The structure behind the interior: RCC framing and concrete, masonry and civil construction, and repairs to existing structures.',
    lines: ['RCC framing and concrete works', 'Masonry and civil construction', 'Structural repairs'],
    material: '',
    image: '/work/gymnasium-the-p-j-hindu-gymkhana/01.jpg',
  },
  {
    title: 'Turnkey Contracting',
    body: 'Interior contracting carried through to handover, with the design coordinated and implemented on site by one team.',
    lines: ['Interior contracting', 'Complete project execution', 'Design coordination and implementation'],
    material: '',
    image: '/work/affirma-capital/01.jpg',
  },
  {
    title: 'Carpentry & Joinery Works',
    body: 'Custom furniture, cabinetry and joinery, from bespoke pieces to semi-modular furniture, along with the interior finishes around them.',
    lines: ['Custom furniture and joinery', 'Furniture and cabinetry', 'Interior finishes', 'Bespoke installations', 'Semi-modular furniture'],
    material: '',
    image: '/work/apartment-in-navroz/01.jpg',
  },
  {
    title: 'Stone & Surface Works',
    body: 'Natural and composite stone installed on walls and floors, existing surfaces restored, and stone protected with coatings.',
    lines: ['Natural and composite stone installation', 'Wall and floor finishes', 'Surface restoration', 'Stone protection coatings'],
    material: '',
    image: '/work/apartment-in-trump-tower/01.jpg',
  },
  {
    title: 'Metal & Fabrication Works',
    body: 'Structural and custom metal work fabricated to the drawing, from railings and fixtures to architectural metal detailing.',
    lines: ['Structural metal works', 'Custom metal fabrication', 'Railings and fixtures', 'Architectural metal detailing'],
    material: '',
    image: '/work/rinai-boutique/01.jpg',
  },
  {
    title: 'Waterproofing & Restoration',
    body: 'Waterproofing systems and leakage treatment, including advanced waterproofing that needs no breaking, with leaks traced by thermal scanning.',
    lines: ['Waterproofing systems', 'Leakage treatment', 'Advanced waterproofing without breaking, with thermal scanning'],
    material: '',
    image: '/work/terrace-lounge-the-malabar-hill-club/01.jpg',
  },
  {
    title: 'Project Management & Coordination',
    body: 'Supervising the site and coordinating the contractors on it, with the execution planned ahead and the quality checked as work proceeds.',
    lines: ['Site supervision', 'Contractor coordination', 'Execution planning', 'Quality control'],
    material: '',
    image: '/work/residence-in-island-city-centre/01.jpg',
  },
  {
    title: 'Technical Consulting & Cost Management',
    body: 'Technical advice, quantities and cost planning before work begins, with recommendations on materials and how to execute them.',
    lines: ['Technical consultation', 'Quantity estimation', 'Cost planning', 'Material and execution recommendations'],
    material: '',
    image: '/work/apartment-in-phoenix-towers/01.jpg',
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

/* The home page's client marquee: the brochure's Valuable Clients and
   Architects page, in its order. */
const CLIENTS = [
  { name: 'Shivani Shah', caption: 'Architect. Studio SSJ' },
  { name: 'Swati Sheth', caption: 'Architect. Artline Creation' },
  { name: 'Urvi Singhania', caption: 'Architect' },
  { name: 'Mansi Bhatt', caption: 'Architect' },
  { name: 'Bobby Mukherji', caption: 'Architect. BM&A' },
  { name: 'P. B. Dandekar', caption: 'Engineer' },
  { name: 'Ravi Kapadia', caption: 'Architect. Kapadia Consultants' },
  { name: 'Milind Chindarkar', caption: 'Consultant engineer' },
  { name: 'Esmail Fatehi', caption: 'Architect. Regency Architect' },
  { name: 'Dhiren Merchant', caption: 'Architect' },
  { name: 'Hemendra Dalal', caption: 'Architect. Dalal & Joshi Associates' },
  { name: 'Khimji Poonja Freight Forwarders Pvt. Ltd.', caption: 'Freight forwarders' },
  { name: 'Tulsidas Khimji & Co.', caption: 'Warehouse and clearing agents' },
  { name: 'Vishwas Dattar', caption: 'Architect' },
  { name: 'Encore Natural Polymer Pvt. Ltd.', caption: 'Sudhir Merchant' },
  { name: 'Sartorius Mechatronics India Pvt Ltd', caption: 'Manufacturer of weighing scales' },
  { name: 'Janak Sangvi', caption: 'BMC D and C ward Chairman. Marine Lines' },
  { name: 'Standard Industries', caption: 'Vijayalakshmi Mafatlal Group' },
  { name: 'R. K. Sinha', caption: 'Former Rajya Sabha MP' },
  { name: 'Hemant Bhatia', caption: 'Architect. Justwin Consultants' },
  { name: 'Sharman Joshi', caption: 'Actor' },
  { name: 'Rani Mukherjee', caption: 'Actress' },
  { name: 'Bunty Sujdeh', caption: 'Cornerstone' },
  { name: 'Jatin Sapru', caption: 'Cricket commentator' },
  { name: 'Dipti Mehta', caption: 'Lumex Diamonds Pvt. Ltd.' },
  { name: 'Chandrasen (Babaseth) Merchant', caption: 'Blossoms School' },
  { name: 'Mr. Chokhani', caption: '' },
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
