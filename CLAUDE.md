# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm install                  # installs both workspaces from the root

npm run dev                  # API on :5000, site on :5173 (Vite proxies /api and /uploads)
npm run dev:server           # either half on its own
npm run dev:client
npm run build                # builds the client only (client/dist)

npm run db:migrate           # prisma migrate dev
npm run seed                 # the admin account, from ADMIN_* in server/.env
npm run admin:password       # set the admin's password to ADMIN_PASSWORD; signs out every session
npm run seed:content         # sample projects, journal, roles, services, hero slide
npm run db:studio            # browse the tables
npm run db:check -w server   # table list and row counts

npm run check:render         # SSR every route + a11y and anti-slop assertions
npm run check:api            # API suite against the real database
npm run check:e2e            # through the Vite proxy; needs `npm run dev` running
```

- **MySQL on this machine listens on 3307**, not 3306.
- **No suite supports running a single test.** Each is a plain script that runs start to finish:
  `client/scripts/render-check.js` (its `ROUTES` array drives the route pass), `server/src/scripts/smoke.js`
  (boots its own server on :5099, writes to the real database, deletes what it made), and
  `server/src/scripts/e2e.js`. To narrow a run, edit the script's own list.
- **Windows + Prisma:** `prisma generate` fails with `EPERM` while a dev server holds the query engine DLL.
  Stop `npm run dev` before a migration, or the running process keeps a stale client and the API answers
  `Cannot read properties of undefined (reading 'findMany')`.

## Architecture

npm workspaces: `client` (React 19, Vite, Tailwind v4) and `server` (Express, Prisma, MySQL).
Vercel deploys the client alone; `vercel.json` at the root and in `client/` name the workspace explicitly
in both the install and build commands, because a bare `vite build` cannot see hoisted binaries and a bare
`npm run build` tries to build every workspace.

### Server

`app.js` mounts each content type twice: a public router at `/api/<thing>` and an admin router at
`/api/admin/<thing>` behind `requireAuth`/`requireAdmin` (httpOnly cookie session).

Security, enforced by `check:api`'s security section: session tokens are HS256 only and carry the user's
`sessionVersion`, which logout and a password change bump, ending every older session. Sign-in is limited
per address and per account, and an unknown email costs the same bcrypt time as a wrong password.
Record URL fields (`coverImage`, `gallery`, `image`, `file`, `logo`, `ctaHref`) accept only `/path` or
`http(s)://` (`safeUrl` in `schemas.js`). Production refuses to start with a short or example `JWT_SECRET`, a
localhost `CLIENT_ORIGIN`, or an admin still on the example password. The hosted site's headers (CSP,
frame-ancestors, HSTS) live in both `vercel.json` files; `vite preview` serves the same set, so test a new
third-party origin there before adding it.

`controllers/crudFactory.js` generates list/read/create/update/delete for every content model. A route
file supplies only what differs:

- `buildWhere` — public callers see `status: 'published'` only; admins may filter either state.
- `prepare` — slug generation via `lib/slug.js`, unique per model.
- `transform` — computed fields the page reads: `hasCta` (slides), `isClosed` (jobs), `readingMinutes` (blogs).

`getOne` accepts an id or a slug, so public pages use pretty URLs. Validation is zod in `schemas.js`;
**a new list filter needs a key in the shared `listQuerySchema` or the query is stripped before it reaches
`buildWhere`.** Uploads go through multer to `server/uploads/` on local disk.

### Client

The entire public site is one component: `pages/BhanuMonograph.jsx` (~2000 lines). It renders every public
route, choosing the view from the URL rather than from state, so the dashboard's View buttons can deep link.
The admin is conventional separate pages under `pages/admin/` inside `AdminLayout`.

`lib/api.js` wraps fetch (always with credentials). `lib/useApi.js` adds loading and error state.

**Demo fallback.** When no server answers — a request that fails outright, or a response that is not JSON,
which is what a frontend-only Vercel deploy returns — `api.js` serves public GETs from `lib/demo.js`
instead, in the exact shape the API returns. A reachable API always wins, and writes, sign-in and admin
reads are never faked. `demo.js` documents its own removal in three deletions.

### Styling

Tailwind v4, configured by `client/tailwind.config.js` loaded through `@config` in `index.css` (v4 has no
`@tailwind base/components/utilities`; those directives compile to an empty stylesheet here).

- The `luxury` palette is the only palette. **Tailwind's gray families and `white` are removed from the
  theme**, so `bg-white` or `text-gray-500` generate nothing. Softer text is `text-luxury-velvet/65` etc.
- Its values are CSS variables from `src/styles/themes.css`, chosen by `data-theme` on `<html>` in
  `index.html`: `atelier` (Atelier, cocoa and bronze, from the website discussion deck, current), `slate-penthouse` (Slate Penthouse), `ivory-marble` (Ivory Marble), `marigold` (Marigold), `gilt` (Gilt, white and gold), `sapphire`
  (Sapphire Lounge) or `original` (the launch palette). New colour goes through a `--lx-*` variable in every theme, never a hex or `rgba()`
  in markup. The logo stays the brand cyan in all of them.
- Cards are separated by `border-luxury-linen` hairlines, not shadows. Radius is 0 everywhere on the public
  site except the navigation pill, its menu cards, and buttons.
- Colour follows a 60/30/10 split: `cream` grounds are the 60; `deep` and `velvet` are the 30 (the header
  bar off the hero, its menus, the footer, ordinary buttons); `accent` (`--lx-accent`, brass in Slate
  Penthouse) is the 10, for the main call to action, the current nav item's rule and short rules. Accent
  type on cream fails contrast, so on light grounds the accent is fills and rules only.
- Faces: Cormorant Garamond 400 for display (`font-serif`), Inter 400 for text (`font-sans`), Montserrat 500
  for the nav, labels and buttons (`font-label`), loaded from Google Fonts in `index.html`.
- Every public button is the deck's solid bronze rectangle with cream ink, `.btn-pill` in `index.css` (via
  `BTN_OUTLINE`, `BTN_CTA`, `BTN_SOLID`, `RAIL_BTN`, `LB_CTL`, typed by `BTN_TYPE`, title case), like Explore
  Our Work. The header's Contact button is the one outline (`.btn-light`). `.btn-round` is the round arrow control.
- The header is transparent over the hero and a solid `deep` band everywhere else, so it always shows the
  original wordmark artwork (`public/assets/logo-bhanu-enterprise-dark.png`).
- `ease-out`/`ease-in-out` are pinned in the config: the admin's design tokens define `--ease-out` on
  `:root`, which would otherwise silently replace Tailwind's curve.
- The admin keeps its own design system (`styles/tokens/*`), scoped to `.admin-theme` on its three
  shells so it cannot reach the public site. `tokens/atelier.css`, imported last, re-points those tokens to
  the site's Atelier theme and faces (the `ink` steps become the creams, `bone` the browns); drop its import
  in `index.css` to return to the dark dashboard. The header carries `.admin-band`, which turns the type back
  to cream on the cocoa band.

### Motion

Lenis is the only motion dependency (`lib/motion.js`), loaded dynamically inside an effect so the SSR pass
never touches `window` and reduced-motion readers never fetch it. Everything else is CSS transitions and
keyframes declared in the Tailwind config. **Use `scrollToTop()` and `scrollToHash()` rather than
`window.scrollTo`** — Lenis keeps its own scroll value and the two otherwise disagree on the next wheel event.

The home page also runs a section pager over every `[data-snap]` section (`useSectionSnap`, through
Lenis's `virtualScroll` hook): one wheel gesture turns the page to the next section in a single eased move,
and the rest of a trackpad flick is swallowed. A section taller than the viewport scrolls freely until its
edge, so nothing is ever trapped; touch, the keyboard and the footer keep normal scrolling. Lenis's own snap
plugin was tried first and replaced: it waits for the wheel to go quiet and then moves the page a second time.

### Content model, and where each one surfaces

| Model | Appears in |
| --- | --- |
| `Project` | Portfolio grid, home showcase, hero carousel (when `featured`), the nav's Portfolio menu (a cover and count per discipline) |
| `Service` | `/expertise`, the home service cards, the nav's Expertise menu |
| `Slide` | Leads the hero carousel, ahead of featured projects; `startsAt`/`endsAt` schedule it |
| `Blog` | Journal index and entry, home journal rows |
| `Job` | Careers list and detail |
| `Client` | The home page's client marquee (name, caption, optional logo; initials when there is no logo) |
| `Testimonial` | Nowhere on the public site: the section was removed; the dashboard still keeps the records |
| `Enquiry` | Written by the Make an enquiry dialog (home and `/contact`) and by the Apply form on a role's page; both open a Gmail draft and save a copy. The admin splits the table into two inboxes by `box`: Enquiries, and Applications (`source: careers`) |

Service bays are numbered by **position** in the published list (first published is `01`), never stored, so
deleting one renumbers the rest. The anchors the nav menu jumps to (`#bay-01`) follow the same rule.

## What `check:render` enforces

It is the frontend's test suite, and new work trips it easily. Beyond server-rendering all 18 routes in its
`ROUTES` array it asserts, among others: no em or en dashes in visible copy (`tx()` strips them from record text on the way to
the page), no gray or white utility classes, no retired palette hexes, `aria-current` on the current nav
item, real `<label for>` on every form field, the honeypot field, and a list of anti-slop copy rules
(no scroll cues, no version badges, no filler verbs, no invented project names or headcounts).

Data-driven sections render a loading state during SSR, so assertions target static copy or the loading
label rather than records.

## Conventions

- Visible copy uses the plain hyphen only; the dash rule is enforced, not stylistic.
- `.claude/skills/design-taste-frontend` is vendored and governs frontend design work here.
- **Do not `git add`, commit or push without the user's explicit approval.** They review the running site
  first and then say when it may go.
