/**
 * Seeds the portfolio, the expertise bays, the client marquee, the journal,
 * roles and one hero slide, so a local install renders with real rows.
 *
 * The projects, bays and clients are the practice's own, taken from its 2026
 * brochure (supporting data/BHANU enterprise brochure '26.pdf): every name,
 * location, year and area below is as the brochure gives it, and the
 * photographs are the brochure's, under client/public/work. Where the
 * brochure's project lists and its feature pages disagree, the lists win.
 * The journal entries and the roles are still sample copy.
 *
 * Kept in step with client/src/lib/demo.js, which serves the same content to a
 * frontend-only deployment (Vercel, with no API behind it). They are
 * deliberately separate copies: demo.js is built to be deleted, and deleting it
 * must not break this script.
 *
 * Safe to re-run: rows are upserted by slug, so only these slugs are touched,
 * apart from the sample rows in RETIRED, which are deleted. An image uploaded
 * through the admin is never replaced by a brochure one.
 */
import slugify from 'slugify';
import { prisma, connectDb, disconnectDb } from '../config/db.js';

const photo = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=2000&q=80`;

/* The work, in the order the portfolio shows it: the brochure's photographed
   projects first, then every other project its lists name. A project with no
   photograph has no cover image, which keeps it out of the photographic grids
   and in the portfolio's full list. */
const PROJECTS = [
  {
    title: 'Apartment in Trump Tower',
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
];

/* The sample rows this script used to write, before the brochure's content
   replaced them. Deleted on every run, so an install seeded earlier is left
   with the real content only. */
const RETIRED = {
  'projects': [
    'worli-duplex',
    'the-bone-house',
    'kesar',
    'ashram-road-offices',
    'panjim-guesthouse',
    'stone-court',
    'tanvi-atelier',
    'the-long-table'
  ],
  'services': [
    'consulting',
    'waterproofing',
    'project-consulting',
    'engineering-and-waterproofing',
    'interior-fit-out',
    'restoration-and-retrofit',
    'services-coordination',
    'facade-and-glazing'
  ],
  'clients': [
    'kothari-family',
    'amrai-hospitality',
    'vistaar-workspaces',
    'casa-aldona',
    'rukmini-retail',
    'fennel-hospitality'
  ]
};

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

/* No sample slides: the hero carousel runs on the featured projects alone. */
const SLIDES = [];

/* The nine bays on /expertise, as the practice listed them in November 2026.
   This copy used to live in the page itself; it is a database row now, so
   the practice can edit it in the dashboard. The number each one shows
   comes from its position, not from anything stored. */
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
];

/* The home page's client marquee: the brochure's Valuable Clients and
   Architects page, in its order. A professional title (Arch., Engg.) moves
   into the caption with the practice named after it. */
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
];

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

  await prisma.project.deleteMany({ where: { slug: { in: RETIRED.projects } } });
  await prisma.service.deleteMany({ where: { slug: { in: RETIRED.services } } });
  await prisma.client.deleteMany({ where: { slug: { in: RETIRED.clients } } });

  for (const [i, p] of PROJECTS.entries()) {
    const slug = slugFor(p.title);
    const existing = await prisma.project.findUnique({ where: { slug } });
    const data = {
      ...p,
      slug,
      coverImage: keepUploaded(existing?.coverImage, p.coverImage),
      gallery: existing?.gallery?.length ? existing.gallery : p.gallery,
      // Featured projects lead the hero carousel and the home showcase.
      featured: p.featured,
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
    `[seed] ${PROJECTS.length} projects, ${JOURNAL.length} journal entries, ${SLIDES.length} slides, `
    + `${SERVICES.length} services, ${DOCUMENTS.length} download, ${CLIENTS.length} clients and ${JOBS.length} roles upserted`,
  );
  console.log('[seed] projects, bays and clients from the 2026 brochure; journal and roles are sample copy');

  await disconnectDb();
}

seedContent().catch(async (err) => {
  console.error('[seed] failed:', err.message);
  await disconnectDb().catch(() => {});
  process.exit(1);
});
