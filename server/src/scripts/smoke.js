/**
 * End-to-end smoke test against a real listening server and the real database.
 * Creates a project, a post and an enquiry, asserts the public/admin visibility
 * rules, then deletes everything it made.
 *
 *   node src/scripts/smoke.js
 */
import ExcelJS from 'exceljs';
import jwt from 'jsonwebtoken';
import { createApp } from '../app.js';
import { connectDb, disconnectDb, prisma } from '../config/db.js';
import { env } from '../config/env.js';

const PORT = 5099;
const base = `http://127.0.0.1:${PORT}`;

let cookie = '';
let rawSetCookie = '';
let passed = 0;
const failures = [];

function check(label, condition, detail) {
  if (condition) {
    passed += 1;
    console.log(`  ok   ${label}`);
  } else {
    failures.push(label);
    console.log(`  FAIL ${label}${detail ? ` -> ${JSON.stringify(detail)}` : ''}`);
  }
}

async function api(method, path, body) {
  const res = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const setCookie = res.headers.get('set-cookie');
  if (setCookie) {
    rawSetCookie = setCookie;
    cookie = setCookie.split(';')[0];
  }
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, body: json };
}

async function run() {
  await connectDb();
  const server = createApp().listen(PORT);
  await new Promise((r) => server.once('listening', r));

  const made = { projectId: null, blogId: null, jobId: null, enquiryId: null, clientId: null };

  try {
    console.log('\nhealth + auth');
    check('GET /api/health', (await api('GET', '/api/health')).status === 200);

    const unauth = await api('GET', '/api/admin/stats');
    check('admin route rejects anonymous', unauth.status === 401, unauth.body);

    const badLogin = await api('POST', '/api/auth/login', {
      email: env.admin.email,
      password: 'definitely-wrong',
    });
    check('wrong password -> 401', badLogin.status === 401, badLogin.body);

    const login = await api('POST', '/api/auth/login', {
      email: env.admin.email,
      password: env.admin.password,
    });
    check('login -> 200', login.status === 200, login.body);
    check('login response omits password hash', login.body.user?.password === undefined);
    check('session cookie is HttpOnly', /HttpOnly/i.test(rawSetCookie), rawSetCookie);
    check('session cookie sets SameSite', /SameSite/i.test(rawSetCookie), rawSetCookie);
    check('token is not in the JSON body', !JSON.stringify(login.body).includes('eyJ'));

    const me = await api('GET', '/api/auth/me');
    check('GET /api/auth/me -> 200', me.status === 200, me.body);

    console.log('\nprojects');
    const created = await api('POST', '/api/admin/projects', {
      title: 'Smoke Test Warehouse',
      discipline: 'Commercial',
      year: 2025,
      client: 'Acme',
      location: 'Pune',
      summary: 'A temporary row created by the smoke test.',
      description: 'Body copy.',
      gallery: ['/uploads/a.jpg'],
      featured: true,
    });
    made.projectId = created.body.item?.id;
    check('create project -> 201', created.status === 201, created.body);
    check('slug auto-generated', created.body.item?.slug === 'smoke-test-warehouse', created.body.item?.slug);
    check('defaults to draft', created.body.item?.status === 'draft');
    check('gallery round-trips as JSON array', Array.isArray(created.body.item?.gallery));

    const dupe = await api('POST', '/api/admin/projects', { title: 'Smoke Test Warehouse' });
    check('duplicate title gets -2 slug', dupe.body.item?.slug === 'smoke-test-warehouse-2', dupe.body.item?.slug);
    if (dupe.body.item?.id) await api('DELETE', `/api/admin/projects/${dupe.body.item.id}`);

    const pubList = await api('GET', '/api/projects');
    check('draft hidden from public list', !pubList.body.items?.some((p) => p.id === made.projectId));

    const pubOne = await api('GET', '/api/projects/smoke-test-warehouse');
    check('draft hidden from public detail -> 404', pubOne.status === 404, pubOne.body);

    await api('PATCH', `/api/admin/projects/${made.projectId}`, { status: 'published' });
    const pubList2 = await api('GET', '/api/projects');
    check('published project appears publicly', pubList2.body.items?.some((p) => p.id === made.projectId));

    const search = await api('GET', '/api/projects?q=WAREHOUSE');
    check('search is case-insensitive', search.body.items?.some((p) => p.id === made.projectId));

    const filtered = await api('GET', '/api/projects?featured=false');
    check('featured=false excludes it (no boolean coercion bug)', !filtered.body.items?.some((p) => p.id === made.projectId));

    console.log('\nblogs');
    const post = await api('POST', '/api/admin/blogs', {
      title: 'Smoke Test Post',
      content: 'word '.repeat(400).trim(),
      tags: ['smoke', 'test'],
    });
    made.blogId = post.body.item?.id;
    check('create post -> 201', post.status === 201, post.body);
    check('publishedAt null while draft', post.body.item?.publishedAt === null);
    check('readingMinutes computed', post.body.item?.readingMinutes === 2, post.body.item?.readingMinutes);

    const published = await api('PATCH', `/api/admin/blogs/${made.blogId}`, { status: 'published' });
    check('publishedAt stamped on publish', Boolean(published.body.item?.publishedAt));

    const byTag = await api('GET', '/api/blogs?tag=smoke');
    check('JSON tag filter works', byTag.body.items?.some((b) => b.id === made.blogId), byTag.body);

    const backToDraft = await api('PATCH', `/api/admin/blogs/${made.blogId}`, { status: 'draft' });
    check('publishedAt cleared on unpublish', backToDraft.body.item?.publishedAt === null);

    console.log('\ncareers');
    const role = await api('POST', '/api/admin/jobs', {
      title: 'Smoke Test Joiner',
      department: 'Workshop',
      employmentType: 'Contract',
      location: 'Ahmedabad',
      summary: 'Temporary row created by the smoke test.',
      description: 'Body copy.',
      responsibilities: ['Bench work', 'Prototyping'],
      requirements: ['Five years at a bench'],
      openings: 2,
    });
    made.jobId = role.body.item?.id;
    check('create role -> 201', role.status === 201, role.body);
    check('slug auto-generated', role.body.item?.slug === 'smoke-test-joiner', role.body.item?.slug);
    check('bullet arrays round-trip', Array.isArray(role.body.item?.responsibilities), role.body.item);
    check('defaults to draft', role.body.item?.status === 'draft');

    const jobsPublic = await api('GET', '/api/jobs');
    check('draft role hidden publicly', !jobsPublic.body.items?.some((j) => j.id === made.jobId));

    await api('PATCH', `/api/admin/jobs/${made.jobId}`, { status: 'published' });
    const jobsPublic2 = await api('GET', '/api/jobs');
    check('published role appears publicly', jobsPublic2.body.items?.some((j) => j.id === made.jobId));

    const byDept = await api('GET', '/api/jobs?department=Workshop');
    check('department filter works', byDept.body.items?.every((j) => j.department === 'Workshop'), byDept.body);

    // Regression guard: buildWhere uses OR for the closing-date rule, and the
    // search clause used to overwrite it, silently un-hiding closed roles.
    const closed = await api('PATCH', `/api/admin/jobs/${made.jobId}`, { closesAt: '2020-01-01' });
    check('closesAt accepted', closed.status === 200, closed.body);
    const afterClose = await api('GET', '/api/jobs');
    check('closed role drops off the public list', !afterClose.body.items?.some((j) => j.id === made.jobId));
    const closedSearch = await api('GET', '/api/jobs?q=Smoke Test Joiner');
    check(
      'closed role stays hidden when searching',
      !closedSearch.body.items?.some((j) => j.id === made.jobId),
      closedSearch.body.items?.length,
    );
    const adminSees = await api('GET', '/api/admin/jobs?q=Smoke Test Joiner');
    check('admin still sees the closed role', adminSees.body.items?.some((j) => j.id === made.jobId));
    check('admin sees it flagged isClosed', adminSees.body.items?.find((j) => j.id === made.jobId)?.isClosed === true);

    console.log('\nclients');
    const cl = await api('POST', '/api/admin/clients', { name: 'Smoke Test Client', caption: 'Workplace. Pune' });
    made.clientId = cl.body.item?.id;
    check('create client -> 201', cl.status === 201, cl.body);
    check('client slug auto-generated', cl.body.item?.slug === 'smoke-test-client', cl.body.item?.slug);
    check('client defaults to draft', cl.body.item?.status === 'draft');
    check('client logo defaults empty', cl.body.item?.logo === '');

    const clientsPublic = await api('GET', '/api/clients?limit=100');
    check('draft client hidden publicly', !clientsPublic.body.items?.some((c) => c.id === made.clientId));

    const clPub = await api('PATCH', `/api/admin/clients/${made.clientId}`, { status: 'published', logo: '/uploads/mark.png' });
    check('client update -> 200', clPub.status === 200, clPub.body);
    check('partial update keeps caption', clPub.body.item?.caption === 'Workplace. Pune', clPub.body.item?.caption);
    const clientsPublic2 = await api('GET', '/api/clients?limit=100');
    check('published client appears publicly', clientsPublic2.body.items?.some((c) => c.id === made.clientId));

    const noName = await api('POST', '/api/admin/clients', { name: '' });
    check('empty client name -> 422', noName.status === 422, noName.body);

    console.log('\ntestimonials');
    // Removed from the site and the API; the route must not come back by accident.
    const tmGone = await api('GET', '/api/testimonials');
    check('testimonials endpoint is gone -> 404', tmGone.status === 404, tmGone.status);

    console.log('\nenquiries');
    const enq = await api('POST', '/api/enquiries', {
      name: 'Smoke Tester',
      email: 'smoke@example.com',
      message: 'Testing the contact form.',
    });
    check('public enquiry -> 201', enq.status === 201, enq.body);

    const honeypot = await api('POST', '/api/enquiries', {
      name: 'Bot', email: 'bot@example.com', message: 'spam', website: 'http://spam.example',
    });
    // Must be a plain 201 â€” a 422 would tell the bot which field caught it.
    check('honeypot answers 201, not 422', honeypot.status === 201, honeypot.body);

    const badEmail = await api('POST', '/api/enquiries', { name: 'X', email: 'nope', message: 'y' });
    check('invalid email -> 422', badEmail.status === 422, badEmail.body);

    const list = await api('GET', '/api/admin/enquiries?q=Smoke Tester');
    made.enquiryId = list.body.items?.[0]?.id;
    check('admin sees the enquiry', Boolean(made.enquiryId), list.body);
    check('honeypot submission was not stored', list.body.items?.every((e) => e.email !== 'bot@example.com'));
    check('new enquiry counted as unread', list.body.unread >= 1);

    const read = await api('GET', `/api/admin/enquiries/${made.enquiryId}`);
    check('opening an enquiry marks it read', read.body.item?.status === 'read', read.body.item?.status);

    // The Excel export: a real workbook, filtered like the list, admin only.
    const xlsx = await fetch(`${base}/api/admin/enquiries/export?q=Smoke%20Tester`, { headers: { cookie } });
    check('export -> 200 xlsx', xlsx.status === 200 && xlsx.headers.get('content-type')?.includes('spreadsheetml'), xlsx.status);
    check('export is named as a file', /attachment; filename="bhanu-enquiries-\d{4}-\d{2}-\d{2}\.xlsx"/.test(xlsx.headers.get('content-disposition') ?? ''));
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(Buffer.from(await xlsx.arrayBuffer()));
    const sheet = book.getWorksheet('Enquiries');
    const header = sheet?.getRow(1).values.slice(1);
    const row = sheet?.getRow(2).values.slice(1);
    check('export has the columns', header?.join('|') === 'Received (IST)|Status|Name|Email|Phone|Subject|Message|Source|Notes', header);
    check('export carries the enquiry', sheet?.rowCount === 2 && row?.[2] === 'Smoke Tester' && row?.[3] === 'smoke@example.com', row);
    check('export dates are real dates', row?.[0] instanceof Date);
    // Applications and enquiries share a table but not an inbox.
    const applied = await api('POST', '/api/enquiries', {
      name: 'Smoke Applicant', email: 'smoke-apply@example.com', subject: 'Application: Smoke Role',
      message: 'Two years on site.', source: 'careers',
    });
    check('application -> 201', applied.status === 201, applied.body);
    const apps = await api('GET', '/api/admin/enquiries?box=applications&limit=100');
    const enqs = await api('GET', '/api/admin/enquiries?box=enquiries&limit=100');
    check('the application is in Applications', apps.body.items?.some((e) => e.email === 'smoke-apply@example.com'));
    check('and not in Enquiries', !enqs.body.items?.some((e) => e.email === 'smoke-apply@example.com'));
    check('the enquiry is in Enquiries, not Applications',
      enqs.body.items?.some((e) => e.email === 'smoke@example.com') && !apps.body.items?.some((e) => e.email === 'smoke@example.com'));
    const boxStats = await api('GET', '/api/admin/stats');
    check('stats count applications apart', boxStats.body.applications?.total >= 1 && boxStats.body.applications?.new >= 1, boxStats.body.applications);
    check('recent enquiries leave applications out', !boxStats.body.recentEnquiries?.some((e) => e.source === 'careers'));
    const appsXlsx = await fetch(`${base}/api/admin/enquiries/export?box=applications`, { headers: { cookie } });
    check('applications export is named as such', /bhanu-applications-/.test(appsXlsx.headers.get('content-disposition') ?? ''));
    await appsXlsx.arrayBuffer();

    // Admin CRUD: add by hand, edit, notes kept across a status change, bulk actions.
    const added = await api('POST', '/api/admin/enquiries', {
      name: 'Smoke Added', email: 'smoke-added@example.com', message: 'Called the studio.', adminNotes: 'Keep this note.',
    });
    check('admin adds an enquiry -> 201', added.status === 201 && added.body.item?.source === 'admin', added.body);
    const addedApp = await api('POST', '/api/admin/enquiries', {
      name: 'Smoke Added Applicant', email: 'smoke-added@example.com', subject: 'Application: Site engineer',
      message: 'CV by post.', source: 'careers',
    });
    const inApps = await api('GET', '/api/admin/enquiries?box=applications&limit=100');
    check('an application added by hand lands in Applications', inApps.body.items?.some((e) => e.id === addedApp.body.item?.id));
    const badAdd = await api('POST', '/api/admin/enquiries', { name: 'X', email: 'nope', message: 'y' });
    check('adding with a bad email -> 422', badAdd.status === 422, badAdd.status);

    const addedId = added.body.item?.id;
    const edited = await api('PATCH', `/api/admin/enquiries/${addedId}`, { name: 'Smoke Edited', phone: '+91 90000 00002' });
    check('details can be edited', edited.body.item?.name === 'Smoke Edited' && edited.body.item?.phone === '+91 90000 00002', edited.body);
    const statusOnly = await api('PATCH', `/api/admin/enquiries/${addedId}`, { status: 'responded' });
    check('a status change keeps the notes', statusOnly.body.item?.adminNotes === 'Keep this note.', statusOnly.body.item?.adminNotes);

    const both = [addedId, addedApp.body.item?.id];
    const marked = await api('POST', '/api/admin/enquiries/bulk', { ids: both, action: 'status', status: 'archived' });
    check('bulk status updates every selected entry', marked.status === 200 && marked.body.count === 2, marked.body);
    const noStatus = await api('POST', '/api/admin/enquiries/bulk', { ids: both, action: 'status' });
    check('bulk status without a status -> 422', noStatus.status === 422, noStatus.status);
    const anonBulk = await fetch(`${base}/api/admin/enquiries/bulk`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ids: both, action: 'delete' }) });
    check('bulk actions reject anonymous', anonBulk.status === 401, anonBulk.status);
    const wiped = await api('POST', '/api/admin/enquiries/bulk', { ids: both, action: 'delete' });
    check('bulk delete removes every selected entry', wiped.body.count === 2, wiped.body);
    const gone = await api('GET', `/api/admin/enquiries/${addedId}`);
    check('a deleted entry is gone', gone.status === 404, gone.status);

    const anon = await fetch(`${base}/api/admin/enquiries/export`);
    check('export needs a session', anon.status === 401, anon.status);

    console.log('\nstats + errors');
    const stats = await api('GET', '/api/admin/stats');
    check('stats -> 200', stats.status === 200, stats.body);
    check('stats counts projects', stats.body.projects?.total >= 1);

    const missing = await api('GET', '/api/projects/no-such-slug');
    check('unknown slug -> 404', missing.status === 404);

    const badBody = await api('POST', '/api/admin/projects', { title: '' });
    check('empty title -> 422', badBody.status === 422, badBody.body);

    const noRoute = await api('GET', '/api/nope');
    check('unknown route -> 404', noRoute.status === 404);

    console.log('\nsecurity');
    const health = await api('GET', '/api/health');
    check('health reveals nothing but ok', JSON.stringify(health.body) === '{"ok":true}', health.body);

    const noAccount = await api('POST', '/api/auth/login', { email: 'nobody@example.com', password: 'whatever-it-is' });
    check('unknown email and wrong password read the same',
      noAccount.status === 401 && noAccount.body.error === badLogin.body.error, noAccount.body);
    check('session cookie lives as long as its token', /Max-Age=\d+/i.test(rawSetCookie), rawSetCookie);

    const anonStatus = async (method, path) => (await fetch(base + path, { method })).status;
    const ADMIN = ['stats', 'projects', 'blogs', 'jobs', 'enquiries', 'enquiries/export', 'slides', 'services', 'documents', 'clients'];
    const anonReads = await Promise.all(ADMIN.map((r) => anonStatus('GET', `/api/admin/${r}`)));
    check('every admin read rejects anonymous', anonReads.every((st) => st === 401), anonReads);
    const anonWrites = await Promise.all([
      anonStatus('POST', '/api/admin/projects'),
      anonStatus('DELETE', '/api/admin/enquiries/1'),
      anonStatus('POST', '/api/admin/uploads'),
      anonStatus('POST', '/api/auth/change-password'),
    ]);
    check('admin writes and uploads reject anonymous', anonWrites.every((st) => st === 401), anonWrites);

    const forged = jwt.sign({ sub: '1', role: 'admin', sv: 0 }, 'not-the-real-secret');
    const unsigned = `${Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url')}.${Buffer.from('{"sub":"1","role":"admin","sv":0}').toString('base64url')}.`;
    const withToken = async (token) => (await fetch(`${base}/api/admin/stats`, { headers: { authorization: `Bearer ${token}` } })).status;
    check('a token signed with another secret is refused', (await withToken(forged)) === 401);
    check('an unsigned (alg none) token is refused', (await withToken(unsigned)) === 401);

    const badLinks = await Promise.all([
      api('POST', '/api/admin/slides', { title: 'Smoke', image: '/uploads/a.jpg', ctaLabel: 'Go', ctaHref: 'javascript:alert(1)' }),
      api('POST', '/api/admin/projects', { title: 'Smoke link', coverImage: '//evil.example/x.jpg' }),
      api('POST', '/api/admin/projects', { title: 'Smoke link', gallery: ['data:text/html,<script>alert(1)</script>'] }),
    ]);
    check('javascript:, data: and // links are rejected', badLinks.every((r) => r.status === 422), badLinks.map((r) => r.status));
  } finally {
    console.log('\ncleanup');
    if (made.projectId) await api('DELETE', `/api/admin/projects/${made.projectId}`);
    if (made.blogId) await api('DELETE', `/api/admin/blogs/${made.blogId}`);
    if (made.jobId) await api('DELETE', `/api/admin/jobs/${made.jobId}`);
    if (made.enquiryId) await api('DELETE', `/api/admin/enquiries/${made.enquiryId}`);
    if (made.clientId) await api('DELETE', `/api/admin/clients/${made.clientId}`);
    await prisma.enquiry.deleteMany({ where: { email: { in: ['smoke@example.com', 'bot@example.com', 'smoke-apply@example.com', 'smoke-added@example.com'] } } });
    console.log('  removed test rows');

    // Last, because it ends the session the cleanup above still needed.
    console.log('\nsession revocation');
    const stolen = cookie;
    const out = await api('POST', '/api/auth/logout');
    check('logout -> 200', out.status === 200, out.body);
    const replay = await fetch(`${base}/api/admin/stats`, { headers: { cookie: stolen } });
    check('a token copied before sign-out no longer works', replay.status === 401, replay.status);

    const tries = [];
    for (let i = 0; i < 6; i += 1) {
      tries.push((await api('POST', '/api/auth/login', { email: 'nobody@example.com', password: `guess-${i}` })).status);
    }
    check('repeated wrong passwords for one account are stopped', tries.at(-1) === 429, tries);

    server.close();
    await disconnectDb();
  }

  console.log(`\n${passed} passed, ${failures.length} failed`);
  if (failures.length) {
    console.log('failed:', failures.join('; '));
    process.exit(1);
  }
}

run().catch(async (err) => {
  console.error('smoke run crashed:', err);
  await disconnectDb().catch(() => {});
  process.exit(1);
});
