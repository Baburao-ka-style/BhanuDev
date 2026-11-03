/**
 * Checks the running Vite dev server and the API behind its proxy — the exact
 * path a browser takes. Run both dev servers first, then:
 *   node src/scripts/e2e.js
 */
const CLIENT = 'http://localhost:5173';

let passed = 0;
const failures = [];

function check(label, ok, detail) {
  if (ok) {
    passed += 1;
    console.log(`  ok   ${label}`);
  } else {
    failures.push(label);
    console.log(`  FAIL ${label}${detail ? ` -> ${String(detail).slice(0, 200)}` : ''}`);
  }
}

async function get(path, headers = {}) {
  const res = await fetch(CLIENT + path, { headers, redirect: 'manual' });
  const text = await res.text();
  return { status: res.status, text, type: res.headers.get('content-type') ?? '' };
}

async function run() {
  console.log('\ndev server + SPA shell');
  const root = await get('/');
  check('GET / serves the app shell', root.status === 200 && root.text.includes('<div id="root">'), root.status);
  check('brand fonts are linked in the head', root.text.includes('fonts.googleapis.com/css2'), 'missing font link');
  check('title is set', root.text.includes('Bhanu Enterprise'), root.status);

  // A client-routed URL must still return the shell, not a 404.
  for (const path of ['/studio', '/services', '/projects', '/journal', '/careers', '/contact', '/admin/login']) {
    const r = await get(path);
    check(`GET ${path} serves the shell`, r.status === 200 && r.text.includes('<div id="root">'), r.status);
  }

  console.log('\napi through the vite proxy');
  const health = await get('/api/health');
  check('/api/health proxies to the API', health.status === 200 && health.text.includes('"ok":true'), health.text);

  const projects = await get('/api/projects');
  const pj = JSON.parse(projects.text);
  // Whatever is published; a list answers 20 a page by default.
  check('published projects are returned', pj.total > 0 && pj.items.length === Math.min(pj.total, 20), pj.total);
  check('projects carry discipline and year', Boolean(pj.items[0].discipline && pj.items[0].year), pj.items[0]);
  check('drafts are not leaked', pj.items.every((p) => p.status === 'published'));

  // The hero carousel takes up to six of these; the grid below shows three.
  const featured = await get('/api/projects?featured=true&limit=6');
  const fe = JSON.parse(featured.text);
  check('featured projects feed the carousel', fe.items.length === 5, fe.items.length);
  check('featured are all published', fe.items.every((p) => p.status === 'published'));
  check('featured carry what the caption needs', fe.items.every((p) => p.slug && p.title && p.discipline));

  const filtered = await get('/api/projects?discipline=Hospitality');
  const fj = JSON.parse(filtered.text);
  check(
    'discipline filter works',
    fj.total > 0 && fj.items.every((p) => p.discipline === 'Hospitality'),
    fj.items.map((p) => p.discipline),
  );

  const detail = await get('/api/projects/apartment-in-trump-tower');
  check('project detail resolves by slug', JSON.parse(detail.text).item.title === 'Apartment in Trump Tower', detail.text);

  const blogs = await get('/api/blogs');
  const bj = JSON.parse(blogs.text);
  check('journal entries are returned', bj.items.length === 3, bj.total);
  check('entries carry kind and readingMinutes', Boolean(bj.items[0].kind && bj.items[0].readingMinutes), bj.items[0]);

  const jobs = await get('/api/jobs');
  const jj = JSON.parse(jobs.text);
  check('open roles are returned', jj.items.length === 5, jj.total);
  check('roles carry department and type', Boolean(jj.items[0].department && jj.items[0].employmentType), jj.items[0]);
  check('bullet arrays are arrays', Array.isArray(jj.items[0].responsibilities), jj.items[0].responsibilities);

  const workshop = await get('/api/jobs?department=Workshop');
  const wj = JSON.parse(workshop.text);
  check(
    'department filter works',
    wj.items.length > 0 && wj.items.every((j) => j.department === 'Workshop'),
    wj.items.map((j) => j.department),
  );

  const jobDetail = await get('/api/jobs/junior-architect');
  check('role detail resolves by slug', JSON.parse(jobDetail.text).item.title === 'Junior architect', jobDetail.text);

  const clients = await get('/api/clients?limit=100');
  const cj = JSON.parse(clients.text);
  check('marquee clients are returned', cj.items.length > 0, cj.total);
  check('clients are all published', cj.items.every((c) => c.status === 'published'), cj.items.map((c) => c.status));

  console.log('\nadmin is sealed off');
  const stats = await get('/api/admin/stats');
  check('admin stats rejects anonymous', stats.status === 401, stats.status);
  const adminProjects = await get('/api/admin/projects');
  check('admin projects rejects anonymous', adminProjects.status === 401, adminProjects.status);
  const adminJobs = await get('/api/admin/jobs');
  check('admin jobs rejects anonymous', adminJobs.status === 401, adminJobs.status);
  const adminClients = await get('/api/admin/clients');
  check('admin clients rejects anonymous', adminClients.status === 401, adminClients.status);

  console.log('\nassets');
  const logo = await fetch(`${CLIENT}/assets/logo-bhanu-enterprise-dark.png`);
  check('dark wordmark is served', logo.status === 200 && logo.headers.get('content-type')?.includes('image'), logo.status);

  console.log(`\n${passed} passed, ${failures.length} failed`);
  if (failures.length) {
    console.log('failed:', failures.join('; '));
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('e2e run crashed:', err.message);
  process.exit(1);
});
