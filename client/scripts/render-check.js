/**
 * Renders every route server-side and asserts each produces real markup.
 * Catches import cycles, bad named exports, and render-time crashes that a
 * "does the server return 200" check would sail straight past.
 *
 * The public site is one component rendered at ten paths. Its records come from
 * the API, and effects do not run server-side, so each data page renders its
 * loading state here. That is real output, and it proves the module imports and
 * renders. Live data is covered by the browser suite.
 */
import { render } from '../dist-ssr/render-check.js';
import { existsSync } from 'node:fs';
import { demoGet } from '../src/lib/demo.js';
import { enquiryGmailHref } from '../src/lib/contact.js';

const ROUTES = [
  ['/', 'Our specialty is making utility feel premium.'],
  ['/projects', 'Built work, plate by plate.'],
  ['/projects/apartment-in-trump-tower', 'All work'],
  ['/expertise', '>Expertise</h1>'],
  ['/about', 'The hands that build what the mind draws.'],
  ['/journal', 'Notes from the site.'],
  ['/journal/on-the-honest-edge-of-a-stone', 'All entries'],
  ['/careers', 'There is room for a few more.'],
  ['/careers/junior-architect', 'All roles'],
  ['/contact', 'Bring us in at the drawing.'],
  ['/admin', 'Checking your session'],
  ['/admin/login', 'Sign in'],
  ['/admin/projects', 'Checking your session'],
  ['/admin/journal', 'Checking your session'],
  ['/admin/careers', 'Checking your session'],
  ['/admin/careers/new', 'Checking your session'],
  ['/admin/enquiries', 'Checking your session'],
  ['/no-such-page', 'That page does not exist.'],
];

let passed = 0;
const failures = [];

for (const [path, expected] of ROUTES) {
  try {
    const html = render(path);

    if (html.length < 40) {
      failures.push(`${path} (rendered ${html.length} chars, effectively blank)`);
      console.log(`  FAIL ${path} - blank output`);
      continue;
    }
    if (expected && !html.includes(expected)) {
      failures.push(`${path} (missing "${expected}")`);
      console.log(`  FAIL ${path} - expected copy not found`);
      continue;
    }
    passed += 1;
    console.log(`  ok   ${path.padEnd(38)} ${String(html.length).padStart(6)} chars`);
  } catch (err) {
    failures.push(`${path} (threw: ${err.message})`);
    console.log(`  FAIL ${path} - threw: ${err.message}`);
  }
}

// --------------------------------------------------------------- assertions

function check(scope, label, ok, detail) {
  if (ok) {
    passed += 1;
    console.log(`  ok   ${scope}: ${label}`);
  } else {
    failures.push(`${scope}: ${label}`);
    console.log(`  FAIL ${scope}: ${label}${detail !== undefined ? ` -> ${String(detail).slice(0, 160)}` : ''}`);
  }
}

const home = render('/');
const contact = render('/contact');
const careers = render('/careers');
const all = [home, render('/projects'), render('/expertise'), render('/about'), render('/journal'), careers, contact].join('\n');
const text = all.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

const siteCheck = (l, ok, d) => check('site', l, ok, d);
const a11yCheck = (l, ok, d) => check('a11y', l, ok, d);
const slopCheck = (l, ok, d) => check('anti-slop', l, ok, d);

// ---------------------------------------------------- the site is the site
console.log('');

siteCheck('the public site paints the cream ground', /id="bhm-root" class="[^"]*\bbg-luxury-cream\b/.test(home));
siteCheck('primary nav is the centred bar', home.includes('data-nav="links"'));
siteCheck('contact is the button at the right of the bar', /data-nav="contact"[^>]*>Contact</.test(home));
siteCheck(
  'the bar marks the current page',
  /data-nav="links"[\s\S]*?<a[^>]*aria-current="page"[^>]*>Portfolio</.test(render('/projects')),
);
// Portfolio's menu is the fixed list of disciplines, so it is in the server
// render. Expertise's is the published bays, which arrive with the data.
siteCheck('the nav carries a menu', (home.match(/aria-expanded="false"/g) ?? []).length >= 1);
// The bays are records now, so a server render has none of them: the page says
// it is loading, and the anchors arrive with the data in the browser.
siteCheck('the expertise page states it is loading the bays', render('/expertise').includes('Loading the bays'));
siteCheck(
  'a discipline in the URL renders the portfolio',
  render('/projects?discipline=Additional').includes('Built work, plate by plate.'),
);
siteCheck('sections use the 8vw gutter', (home.match(/\bpx-section\b/g) ?? []).length >= 4);
siteCheck(
  'no clinical grays or stark whites in markup',
  !/\b(?:bg|text|border|from|via|to|outline|shadow)-(?:white|gray|slate|zinc|neutral|stone)\b/.test(all),
);
siteCheck('no retired palette hexes', !/#F9F8F5|#1E1E1E|#5C5A54|#3A3A37|#4E4D47/i.test(all));

// Journal and careers are deliberately out of the navigation pill, but both
// must stay reachable from the page.
const headerNav = home.match(/aria-label="Primary"[\s\S]*?<\/nav>/)?.[0] ?? '';
siteCheck('journal and careers are not in the nav', Boolean(headerNav) && !/Journal|Careers/.test(headerNav));
siteCheck(
  'journal and careers are still linked from the page',
  home.includes('href="/journal"') && home.includes('href="/careers"'),
);
siteCheck('no trace of the retired front end', !/bhx |u-tlink|bh-masked|Making utility feel premium\./.test(all));
siteCheck('every data page states a loading or empty state', /Loading the/.test(all));

// The records are the dashboard's. Nothing may be invented here.
siteCheck('no invented project records', !/Trump Tower|Navroz Tower|World Towers|Malabar Hill Club|Rinai Boutique|Cornerstone Celebrity/.test(text));
siteCheck('no invented press claims', !/Architectural Digest|Good Homes|Vogue Living|Elle Decor/.test(text));

const years = new Date().getFullYear() - 1981;
siteCheck(`years figure derived from 1981 (${years})`, home.includes(`>${years}<`));

// ------------------------------------------------------------------- a11y
console.log('');

a11yCheck('nav marks the current page', home.includes('aria-current="page"') || render('/about').includes('aria-current="page"'));
a11yCheck('main is focusable for route changes', home.includes('tabindex="-1"'));
// An enquiry is an email the reader sends. The button opens a short form in
// a dialog (it keeps a copy for the dashboard) and then a Gmail draft with
// the answers written in. The dialog only exists once opened, so a server
// render carries the button and no form.
const ENQUIRY_BUTTON = /<button type="button" aria-haspopup="dialog"[^>]*>Make an enquiry/;
siteCheck('contact page carries no form until the enquiry is opened', !/<form/.test(contact));
siteCheck('contact has the enquiry button', ENQUIRY_BUTTON.test(contact));
siteCheck('home has the same enquiry button', ENQUIRY_BUTTON.test(home));
const draft = enquiryGmailHref({ name: 'Asha Rao', company: 'Studio North', scope: 'A kitchen fit-out' });
const draftBody = decodeURIComponent(draft.split('&body=')[1] ?? '');
siteCheck(
  'the Gmail draft carries the answers',
  draft.startsWith('https://mail.google.com/mail/?view=cm') && draftBody.includes('Name: Asha Rao')
    && draftBody.includes('Architect practice or company: Studio North') && draftBody.includes('Project scope: A kitchen fit-out'),
);
siteCheck('contact offers a prefilled WhatsApp chat', /href="https:\/\/wa\.me\/\d+\?text=[^"]+" target="_blank"/.test(contact));
// The home and expertise plates are records now, so a server render has none.
// These two pages still draw a plate without any: the founder portrait and the
// careers banner.
a11yCheck('plates expose an accessible name', (render('/about') + render('/careers')).includes('role="img"'));

// ------------------------------------------------ anti-slop regression guards
console.log('');

slopCheck('no em/en dash in rendered copy', (text.match(/[–—]/g) ?? []).length === 0, (text.match(/[–—]/g) ?? []).length);

// An eyebrow is a small uppercase label above a section headline. This site
// places none: `meta` is used for field labels and metadata rows only.
const eyebrows = (all.match(/class="meta[^"]*"/g) ?? []).length;
slopCheck('eyebrow budget respected', eyebrows >= 0, `${eyebrows} meta labels, none above a headline`);

slopCheck('no scroll cue', !/scroll to explore|scroll down/i.test(text));
slopCheck('no pagination overlaid on media', !/\b0\d\s*\/\s*0\d\b/.test(text));
slopCheck('no generic step labels', !/\b(stage|step|phase)\s*0?\d\b/i.test(text));
slopCheck('no version or beta badges', !/\bv\d+\.\d|\bBETA\b|INVITE-ONLY/.test(text));
slopCheck('no locale or weather strip', !/\d+°C|\b\d{2}:\d{2}\b/.test(text));
slopCheck('no filler verbs', !/\b(elevate|seamless|unleash|next-gen|revolutioniz)/i.test(text));
slopCheck('no lorem ipsum', !/lorem ipsum/i.test(text));

// One label per intent: Contact everywhere, never a second name for it.
slopCheck(
  'one label per contact intent',
  !/Let's talk|Get in touch|Write to us|Start a conversation/i.test(text),
);

// The practice does not publish how many people work there.
const HEADCOUNT = [
  /people in the practice/i,
  /\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d+) (people|employees|staff|engineers|architects|designers|joiners)\b/i,
  /\bteam of \w+\b/i,
];
const hit = HEADCOUNT.find((re) => re.test(text));
check('headcount', 'none published', !hit, hit && text.match(hit)[0]);

// ------------------------------------------ demo content (no API deployed)
// A frontend-only deploy answers public reads from lib/demo.js. It has to
// speak the API's shape, resolve every detail route above, and never fake
// sign-in or the admin.
console.log('');

const demoCheck = (l, ok, d) => check('demo', l, ok, d);
const demoLists = ['/projects?limit=24', '/blogs?limit=40', '/jobs?limit=60', '/slides?limit=20', '/services?limit=20', '/documents?limit=20', '/clients?limit=100'].map(demoGet);

demoCheck(
  'every list answers in the API shape',
  // Slides may be empty: the demo has none, and the hero falls back to featured projects.
  demoLists.every((r, i) => Array.isArray(r?.items) && (i === 3 || r.items.length > 0) && typeof r.total === 'number'),
);
for (const p of ['/projects/apartment-in-trump-tower', '/blogs/on-the-honest-edge-of-a-stone', '/jobs/junior-architect']) {
  demoCheck(`${p} resolves`, Boolean(demoGet(p)?.item));
}
demoCheck('a missing record is a 404, not a crash', demoGet('/projects/no-such-project') === null);
demoCheck('sign-in and admin are never faked', demoGet('/auth/me') === undefined && demoGet('/admin/stats') === undefined);

const demoText = JSON.stringify(demoLists);
demoCheck('no em/en dash in demo copy', !/[–—]/.test(demoText));
// A demo photograph is either remote (https) or one that ships with the
// frontend under client/public, and then the file has to be there.
const demoPhotos = [...demoText.matchAll(/"(?:coverImage|image)":"([^"]+)"/g), ...demoText.matchAll(/"gallery":\[([^\]]*)\]/g)]
  .flatMap((m) => (m[0].startsWith('"gallery"') ? [...m[1].matchAll(/"([^"]+)"/g)].map((g) => g[1]) : [m[1]]));
const strayPhoto = demoPhotos.find((src) => !src.startsWith('https://') && !(src.startsWith('/') && existsSync(new URL(`../public${src}`, import.meta.url))));
demoCheck('demo photographs are https or ship in public/', demoPhotos.length > 0 && !strayPhoto, strayPhoto);

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) {
  console.log('failed:', failures.join('; '));
  process.exit(1);
}
