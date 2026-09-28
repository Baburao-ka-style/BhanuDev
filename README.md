# Bhanu Enterprise

The public site for a luxury interior-architecture practice, plus a private admin
dashboard for the portfolio, the journal, and contact-form enquiries.

Architectural editorial: a warm cream ground, velvet-black type in Cormorant
Garamond over Inter, hairline borders in place of shadows, and wide 8vw margins.
The admin dashboard keeps its own dark theme.

```
bhanuapp/
├── server/          Express + Prisma + MySQL API
├── client/          React + Vite + Tailwind (public site + admin dashboard)
├── design/          The original Claude Design export, kept for reference
└── .claude/skills/  Vendored design/motion skills — see its own README
```

## The design

**The public site's tokens live in `client/tailwind.config.js`**, which
Tailwind v4 loads through `@config` in `client/src/index.css`.

| Token | Value | Use |
| --- | --- | --- |
| `luxury.cream` | `#FDFBF7` | Page ground |
| `luxury.creamSoft` | `#F4EFE6` | Card frames, alternate sections |
| `luxury.velvet` | `#1C1A17` | Type and high-contrast lines |
| `luxury.travertine` | `#E6DEC9` | Organic accents |
| `luxury.linen` | `#DFD7C3` | Borders |
| `font-serif` | Cormorant Garamond | Headings |
| `font-sans` | Inter | Body |
| `section` (spacing) | `8vw` | The page gutter, `px-section` |

Tailwind's gray families and `white` are removed from the palette, so a stray
`bg-white` or `text-gray-500` generates nothing. Secondary text is velvet at
reduced opacity, which keeps every neutral warm. Cards are separated by linen
hairlines, never shadows.

**The home page** runs hero, selected work, services, skills, journal and
contact, with the sections beneath the hero alternating `bg-luxury-cream` and
`bg-luxury-creamSoft`.

**The admin dashboard keeps the dark design system** in
`client/src/styles/tokens/`. Its element defaults are scoped to `.admin-theme`,
the class on the dashboard's shells, so they never reach the public site.

## Motion

**Lenis** is the one smooth-scroll engine (`client/src/lib/motion.js`): a 1.4s
duration on an easeOutQuart curve for wheel and programmatic scrolls, with touch
routed through Lenis too (`syncTouch`), so a swipe glides like a wheel. On the home page, where every
section fills the screen, Lenis's snap plugin settles the page onto a section's
start once scrolling comes to rest near one. It is set to `proximity` with a
threshold under half a screen, so it never takes the viewport away mid-gesture
and never traps a section taller than the screen. Lenis loads dynamically inside
an effect, which keeps `check:render`'s server render away from `window` and
keeps it out of first paint. Under `prefers-reduced-motion` it is never loaded, and native scrolling is
left alone.

Everything else is CSS: hover and focus states, the carousel crossfade and its
slide timer, the navigation pill's expansion and its staggered items, and a slow
fade when a view mounts. There are no scroll listeners and no scroll-triggered
reveals.

**Navigation is a floating pill**, centred over the page, with no header bar
behind it. Collapsed it names the current page; hover, keyboard focus or a tap
expands it to the full set of links. It carries Home, because without a header
there is no wordmark to return from an inner page.

## Prerequisites

- Node 20+
- MySQL 8 — **this machine's install listens on port 3307**, not the usual 3306

## Setup

```bash
npm install                      # installs both workspaces

cp server/.env.example server/.env
# edit DATABASE_URL (port 3307), JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD

npm run db:migrate               # creates the database and tables
npm run seed                     # creates the admin account from ADMIN_* vars
npm run seed:content             # sample portfolio, journal, roles and hero slide, with photographs

npm run dev                      # API on :5000, site on :5173
```

Then: the site at http://localhost:5173, the dashboard at http://localhost:5173/admin.

`npm run db:studio` opens Prisma Studio to browse the tables directly.

## Verifying it works

| Command | What it checks |
| --- | --- |
| `npm run check:api` | 49 end-to-end API assertions against the real database. Creates rows, asserts behaviour, deletes them. |
| `npm run check:render` | Server-renders all 19 routes plus the hero carousel's markup and ARIA. Catches import errors and render crashes that an HTTP 200 hides. |
| `npm run check:e2e` | 30 checks through the Vite proxy — the exact path a browser takes. Needs `npm run dev` running. |

## Deploying the frontend on its own (Vercel)

On a static host only `client/` is deployed, so nothing answers `/api`.
`client/src/lib/api.js` detects that (the request fails, or comes back as the
host's HTML page instead of JSON) and answers public reads from
`client/src/lib/demo.js`: eight projects with photographs and galleries, three
journal entries, five open roles and a hero slide, all with Unsplash stock
photography standing in for the practice's own. The contact and application
forms explain that they cannot send, and the admin cannot sign in, until a real
API is reachable. A reachable API is always used instead, with no code change.

**Removing the demo content** takes three deletions, all in `client/src`:

1. Delete `lib/demo.js`.
2. In `lib/api.js`, delete the `demoGet` import and the `unreachable()` helper,
   and throw the `ApiError` at its two call sites instead.
3. In `pages/BhanuMonograph.jsx`, delete the `STOCK` block and the
   `src={STOCK...}` props on the expertise and careers plates. Those plates
   fall back to the tonal fields they were designed around.

`vercel.json` sets the build and rewrites every non-API path to `index.html`, so
deep links such as `/projects/worli-duplex` survive a refresh. There is one at
the repository root and one in `client/`; Vercel reads whichever sits in the
project's Root Directory, and its settings override the dashboard's.

Both commands in the root file name the workspace explicitly, because this is an
npm workspaces repository and the two obvious commands both fail:

| Command | Why it fails |
| --- | --- |
| `vite build` | The install hoists `vite` to the root `node_modules/.bin`, which a bare command cannot see. `exited with 127` |
| `npm run build` | npm runs the script in every workspace, and `server` has no `build` script. `Missing script: "build"` |

So the install is `npm install --workspace client --include-workspace-root
--include=dev` and the build is `npm run build --workspace client`. Naming the
workspace also keeps the server's dependencies (Prisma and its engines, which
the frontend never touches) out of the deployment: 71 packages instead of the
whole repository. `--include=dev` is needed because Vercel builds with
`NODE_ENV=production`, which would otherwise drop `vite` itself.

Once the API is deployed somewhere, proxy to it from the same file and the demo
content is never read again:

```json
{ "source": "/api/:path*", "destination": "https://YOUR-API-HOST/api/:path*" }
```

## The site

| Route | Page |
| --- | --- |
| `/` | Home — the six chapters above |
| `/studio` | The practice, process, materials |
| `/services` | Four services as expanding rows, engagement terms |
| `/projects` | Portfolio grid, filtered by discipline |
| `/projects/:slug` | Project detail with spec table and gallery |
| `/journal` · `/journal/:slug` | Journal index and entry |
| `/careers` · `/careers/:slug` | Open roles, filtered by department, and role detail |
| `/contact` | Enquiry form — writes to the `enquiries` table |

`/admin` holds the dashboard: overview, Projects CRUD, Journal CRUD, Careers CRUD,
and the enquiry inbox with status, internal notes and a mailto reply.

**Applications reuse the enquiry inbox.** "Apply for this role" links to
`/contact?role=<title>`, which prefills the subject and tags the submission
`source: 'careers'`. There is no separate applications table or CV upload — filter
the inbox by source to find them. If you want real applications with file uploads,
that's a `JobApplication` model and an upload endpoint, not a big change.

**The hero carousel** fills the viewport (`100dvh`, so mobile browser chrome
doesn't crop the calls to action) and cycles up to six featured projects
every 5.2s. The headline — *Making utility feel premium* — stays fixed; only the
backdrop and the caption change. Mark a project **Featured** in the admin to put
it in the rotation; the showcase below still shows the first three.

The three scrims over the imagery are sized for a photograph, and thin out when a
slide has no `coverImage` — stacked at full strength over an empty plate they
crush an already dark ground into a flat black rectangle.

It holds when the pointer is over the hero, when a control has focus, and when the
tab is in the background. Under `prefers-reduced-motion` it does not autoplay at
all — the design system zeroes every duration, and a carousel that kept advancing
would ignore that. Slides stay reachable via the indicators and arrow keys.

**Roles close themselves.** A role with `closesAt` in the past drops off the public
list automatically without anyone unpublishing it. It stays in the admin flagged
`closed`, and a direct link to it still resolves — showing a notice rather than a
dead apply button.

## API

Public — no auth:

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Liveness check |
| GET | `/api/projects` | Published projects; `?discipline`, `?featured`, `?q`, `?page` |
| GET | `/api/projects/:idOrSlug` | One published project |
| GET | `/api/blogs` | Published entries; `?kind`, `?tag`, `?q`, `?page` |
| GET | `/api/blogs/:idOrSlug` | One published entry |
| GET | `/api/jobs` | Open roles; `?department`, `?employmentType`, `?q`, `?page` |
| GET | `/api/jobs/:idOrSlug` | One role |
| POST | `/api/enquiries` | Submit the contact or application form |

Auth:

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/auth/login` | Sets an httpOnly session cookie |
| POST | `/api/auth/logout` | Clears it |
| GET | `/api/auth/me` | Current admin |
| POST | `/api/auth/change-password` | Rotate the password |

Admin — all require the session cookie:

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/admin/stats` | Dashboard counts and recent enquiries |
| GET/POST | `/api/admin/projects` | List including drafts / create |
| PATCH/DELETE | `/api/admin/projects/:id` | Update / delete |
| GET/POST | `/api/admin/blogs` | List including drafts / create |
| PATCH/DELETE | `/api/admin/blogs/:id` | Update / delete |
| GET/POST | `/api/admin/jobs` | List including drafts and closed / create |
| PATCH/DELETE | `/api/admin/jobs/:id` | Update / delete |
| GET | `/api/admin/enquiries` | Inbox; `?status`, `?q` |
| GET | `/api/admin/enquiries/:id` | Read one — marks it read |
| PATCH/DELETE | `/api/admin/enquiries/:id` | Set status/notes, or delete |
| POST | `/api/admin/uploads` | Upload one image (field `file`) |

## Notes

**Security.** Passwords are bcrypt-hashed and every query that builds a response
uses an explicit Prisma `select`, so the hash is never fetched. The session is an
httpOnly cookie, not `localStorage`, so an XSS bug cannot read the token. Login is
rate-limited to 10 attempts per 15 minutes and returns identical text for a wrong
email and a wrong password, so it cannot be used to enumerate accounts. The public
contact form is limited to 8 per hour and carries a `website` honeypot — filled
submissions get a normal 201 and are discarded, so a bot never learns it was caught.
Uploads are stored under server-generated filenames with a MIME allowlist.

**Anti-slop guards.** The site was audited against `design-taste-frontend`
(see `.claude/skills/README.md`) and six of its findings are now enforced by
`check:render` rather than left as prose:

| Guard | Why |
| --- | --- |
| Zero em/en dashes in rendered text on every public route | The single most recognisable generated-copy tell. Comments in source are fine, they never reach the page |
| At most 3 section eyebrows on the home page | Budget is `ceil(sections / 3)`; the hero spends one. Counted by the champagne rule that precedes one, not by the eyebrow type style, which is shared with 23 unrelated micro-labels |
| No scroll cue, no decoration strip at the hero's foot | Both are portfolio-template cliches |
| The hero offers a call to action | It had none above the fold |
| One label per intent | `Enquire` for contact, `See all projects` for the work. There were six labels for the first of those |
| Exactly one fixed grain layer | It used to be a pseudo-element on each dark section, which put a noise tile inside a scrolling container and repainted it every frame |

Not fixed, and deliberately so: the twelve-competency list still uses a hairline
per row where the skill wants a different component, and the site still ships no
photography.

**No headcount is published.** The practice does not state how many people work
there. It had leaked in three ways — a stat block on `/studio` and `/careers`,
prose on `/studio`, and a seeded job summary — so `check:render` now scans the
rendered text of every public route for headcount phrasing and fails on a match.
The stat rows describe the work instead: founded, projects delivered, projects a
year.

**Contact details live in one file.** `client/src/lib/contact.js` is the single
source for the email, number, office and workshop addresses and the prefilled
WhatsApp link. They had drifted apart across the footer, the contact page and the
home page; now all three read from it.

**Fonts are linked from `index.html`.** `client/src/styles/tokens/fonts.css`
originally held an `@import` that landed after Tailwind's rules once bundled,
where the CSS spec ignores it, so the fonts silently never loaded. The file now
only explains this.

**Placeholders are composed, not broken.** No photography is wired up yet, so
every image renders as an `ImagePlate`: a lit warm ground, champagne corner ticks,
and a label naming what belongs there. The layout reserves each plate's aspect
ratio before anything loads, so adding real photography through the admin shifts
nothing. The seeded project names, locations and years are still the original
placeholders, not the real portfolio.

The practice's own brochure (`supporting data/BHANU enterprise brochure '26.pdf`)
holds ~130 photographs of the real work, page-mapped to project names. They are
not seeded here.

Chakra Petch stands in for the wordmark's licensed face (Eurostile / Zekton);
swap it in `index.html` and `tokens/typography.css`.

**Storage.** Uploads go to `server/uploads/` on local disk. Swap the multer
storage for S3 or Cloudinary before deploying anywhere with an ephemeral
filesystem.
