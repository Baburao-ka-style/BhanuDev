/**
 * Seeds the portfolio and journal entries from the design mockup so the site
 * renders with real rows instead of empty states.
 *
 * These are the design's PLACEHOLDER names, locations and years — per the
 * design system's "Open asks", they are not Bhanu's actual portfolio. Replace
 * them through the admin dashboard.
 *
 * Safe to re-run: rows are upserted by slug, so edits made in the admin are
 * overwritten only for these specific seeded slugs.
 */
import slugify from 'slugify';
import { prisma, connectDb, disconnectDb } from '../config/db.js';

const PROJECTS = [
  { title: 'Worli Duplex', location: 'Mumbai', year: 2025, discipline: 'Residential' },
  { title: 'The Bone House', location: 'Ahmedabad', year: 2024, discipline: 'Residential' },
  { title: 'Kesar', location: 'Udaipur', year: 2024, discipline: 'Hospitality' },
  { title: 'Ashram Road Offices', location: 'Ahmedabad', year: 2023, discipline: 'Workplace' },
  { title: 'Panjim Guesthouse', location: 'Goa', year: 2023, discipline: 'Hospitality' },
  { title: 'Stone Court', location: 'Bengaluru', year: 2022, discipline: 'Residential' },
  { title: 'Tanvi Atelier', location: 'Mumbai', year: 2022, discipline: 'Retail' },
  { title: 'The Long Table', location: 'Ahmedabad', year: 2021, discipline: 'Hospitality' },
];

const JOURNAL = [
  {
    kind: 'Material',
    title: 'On the honest edge of a stone',
    publishedAt: new Date('2026-08-12'),
    excerpt: 'Kota stone does not want to be mistaken for marble. The edge is where it tells you so.',
  },
  {
    kind: 'Practice',
    title: 'Why we still draw sections by hand',
    publishedAt: new Date('2026-06-03'),
    excerpt: 'A section drawn by hand is slower, and that is the point. You notice what you are drawing.',
  },
  {
    kind: 'Light',
    title: 'Evening light in a west-facing room',
    publishedAt: new Date('2026-04-21'),
    excerpt: 'West light arrives late, low and warm. Most rooms fight it. A few are built around it.',
  },
];

const JOBS = [
  {
    title: 'Junior architect',
    department: 'Design',
    employmentType: 'FullTime',
    location: 'Ahmedabad',
    experience: '1–3 years',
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
    experience: '3–6 years',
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
    title: 'Joiner — solid timber',
    department: 'Workshop',
    employmentType: 'FullTime',
    location: 'Ahmedabad',
    experience: '5+ years',
    openings: 2,
    summary: 'Bench work in our own workshop. Solid timber, veneer and the occasional impossible curve.',
    description:
      'The workshop is the reason our details survive. We prototype before every production run and we do not accept a substitute because it was easier to source.',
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
    title: 'Studio coordinator',
    department: 'Operations',
    employmentType: 'FullTime',
    location: 'Ahmedabad',
    experience: '2–5 years',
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
      'DIALux or dialogue with someone who knows it',
      'Available for six continuous months',
    ],
  },
];

async function seedContent() {
  await connectDb();

  for (const [i, p] of PROJECTS.entries()) {
    const slug = slugify(p.title, { lower: true, strict: true });
    const data = {
      ...p,
      slug,
      summary: `${p.discipline} interior in ${p.location}, completed ${p.year}.`,
      description:
        'Placeholder description from the design mockup. Three sentences at most; the photography does the rest.',
      gallery: [],
      // Featured projects feed the hero carousel (up to six) and the home
      // page's three-up grid (the first three).
      featured: i < 5,
      status: 'published',
      order: i,
    };
    await prisma.project.upsert({ where: { slug }, update: data, create: data });
  }

  for (const j of JOURNAL) {
    const slug = slugify(j.title, { lower: true, strict: true });
    const data = {
      ...j,
      slug,
      content: `${j.excerpt}\n\nPlaceholder body copy from the design mockup. Replace it through the admin dashboard.`,
      tags: [j.kind],
      author: 'Bhanu Enterprise',
      status: 'published',
    };
    await prisma.blog.upsert({ where: { slug }, update: data, create: data });
  }

  for (const [i, j] of JOBS.entries()) {
    const slug = slugify(j.title, { lower: true, strict: true });
    const data = { ...j, slug, status: 'published', publishedAt: new Date(), order: i };
    await prisma.job.upsert({ where: { slug }, update: data, create: data });
  }

  console.log(
    `[seed] ${PROJECTS.length} projects, ${JOURNAL.length} journal entries and ${JOBS.length} roles upserted`,
  );
  console.log('[seed] these are the design\'s placeholder names — replace them in the admin');

  await disconnectDb();
}

seedContent().catch(async (err) => {
  console.error('[seed] failed:', err.message);
  await disconnectDb().catch(() => {});
  process.exit(1);
});
