/**
 * End-to-end smoke test against a real listening server and the real database.
 * Creates a project, a post and an enquiry, asserts the public/admin visibility
 * rules, then deletes everything it made.
 *
 *   node src/scripts/smoke.js
 */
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

  const made = { projectId: null, blogId: null, jobId: null, enquiryId: null };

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
      discipline: 'Workplace',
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
  } finally {
    console.log('\ncleanup');
    if (made.projectId) await api('DELETE', `/api/admin/projects/${made.projectId}`);
    if (made.blogId) await api('DELETE', `/api/admin/blogs/${made.blogId}`);
    if (made.jobId) await api('DELETE', `/api/admin/jobs/${made.jobId}`);
    if (made.enquiryId) await api('DELETE', `/api/admin/enquiries/${made.enquiryId}`);
    await prisma.enquiry.deleteMany({ where: { email: { in: ['smoke@example.com', 'bot@example.com'] } } });
    console.log('  removed test rows');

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
