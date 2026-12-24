# Ebola.help: notes for contributors and AI assistants

Independent multilingual public-information site about Ebola disease.
The owner is not a developer: keep things simple and explain choices in
plain language.

## Non-negotiable rules

- **Never invent or guess** a phone number, address, facility, figure or
  source. Every contact entry needs `source_url` and `verified_at`; anything
  unverified goes to `VERIFY_ME.md`, never onto the site.
- **Not official.** No WHO/UN names as branding, no emblems (including red
  cross or red crescent). Every page footer shows the non-affiliation
  disclaimer; the About page explains it.
- **News:** headline, source, date, short excerpt and link only. Never
  republish articles. Machine-translated text must be labelled as such.
- **Tone:** calm and factual, never alarmist.

## How the site is built

- Astro 7, fully static output (`dist/`), no server or database. Tailwind v4.
- Hosting: Cloudflare Workers static assets (`wrangler.jsonc`; not Cloudflare
  Pages), built by Workers Builds on every push to main (`npm run build`,
  then `npx wrangler deploy`). Headers in `public/_headers`. Owner setup
  steps: `DEPLOY.md`. CI runs `wrangler deploy --dry-run`.
  To check a deploy, a read-only Cloudflare key is saved on the owner's
  cloud environment (proxy-injected for api.cloudflare.com): builds are at
  `/client/v4/accounts/7122297e56d646482eda75f4031e8a47/builds/workers/d12371c201a54baf9e5aa5a23a2e8b4e/builds`,
  logs at `/client/v4/accounts/<same>/builds/builds/<build_uuid>/logs`. If a
  build failed, run the news workflow by hand: its next push rebuilds the site.
- Timer: `worker/index.ts` is the only server code. Cloudflare cron triggers
  (`wrangler.jsonc`) start the news job every hour and the figures job every
  three hours, because GitHub runs its own schedules hours late. It needs the
  Cloudflare secret `GITHUB_KEY` (owner setup: `DEPLOY.md`, step 9) and does
  nothing without it; GitHub's schedules stay as a fallback. `index.ts` may
  export only the handler: test with `npx wrangler dev`, as `--dry-run` misses
  that error.
- Languages: `src/i18n/locales.ts` (list) and `src/i18n/messages/*.json`
  (UI text). English is the reference; unit tests fail if a language is
  missing a key or a `{placeholder}`.
- Pages live under `src/pages/[locale]/` and are generated for every locale.
- Health pages: `src/content/health/<locale>/<slug>.md`. Every language has the
  same slugs and cites the same source ids (unit tests enforce this). Text is
  written by us from the sources (WHO website terms allow short extracts only,
  not copying), using WHO's official terminology in each language; where WHO
  publishes a source in a language, add that version to `sources.ts`.
  `metaTitle` is the search title when the page title lacks "Ebola".
- Source links: `[[sourceId]]` after a claim (body or key point) becomes a
  numbered link to the page's source list (`src/lib/citations.ts`, a Sätteri
  plugin in `astro.config.mjs`); numbers follow the `sources` order. Pages
  that use them must cite every listed source, in the same paragraphs in every
  language (unit tests). Check each claim against its source first.
- Drafts awaiting approval: `src/content/drafts/health/<locale>/<slug>.md`,
  never on the live site; `npm run build:drafts` (SHOW_DRAFTS=1) builds
  `dist-drafts/` with drafts in place of the live pages. Every draft
  paragraph, list item and key point must cite a source. To publish after the
  owner approves, move the files into `src/content/health/`.
- Corrections: optional `corrections` (date, note) on health pages and
  updates, shown at the end with a "Report an error" e-mail link; the
  editorial policy promises a note for any change of meaning.
- Situation updates (twice a week): `src/content/updates/<locale>/<YYYY-MM-DD>.md`
  (title, description, date, figuresAsOf, keyPoints, sources, optional
  corrections), listed at `/<locale>/updates/`, newest on the home page
  (`LatestUpdate`). Every language has the same dates, sources, links and
  number of key points (unit tests). Write only what the cited official
  reports say, with a `[[sourceId]]` link after every key point and
  paragraph. Each update ends with a Patreon note.
  Since 24 December 2026, at the owner's request, updates are written and
  published without waiting for approval. On Mondays and Thursdays a scheduled
  Claude task reads the latest official reports, writes the update in six
  languages, brings the country statuses in `outbreak.json` up to date,
  compares the figures with their sources (`npm run check-update -- <date>`,
  `scripts/updates/`), runs all the tests, pushes to main, checks the live
  page and tells the owner what was published. `tests/unit/updates-figures.test.ts`
  makes sure that updates give the same figures in every language and name a
  source after every paragraph. The owner's choice (24 December 2026): the
  site adds no statement about how updates are produced, and never claims that
  a person wrote, checked or approved one. The task never changes health
  pages, contacts or policy pages, and never publishes a figure that failed a
  check.
- Policy pages (editorial policy, privacy, contact):
  `src/content/info/<locale>/<slug>.md`, slugs in `src/lib/info-pages.ts`,
  linked from every footer. About, editorial policy and contact say the site
  is run by a journalist and translator based in Cairo. At the owner's
  request, never put the owner's name on the site. Other pages are signed
  "the Ebola.help Team". Describe the editor without gendered pronouns or
  word forms where the language allows. The
  privacy policy must match what the site does (cookies, ad pages, hosting):
  update it when that changes.
- Search indexing: `NOINDEX_PAGES` (`src/lib/indexing.ts`) are noindex and
  left out of the sitemaps: the news headline lists and the offline page.
- Sources: `src/data/sources.ts`, with each publisher's own language versions.
  Outbreak banner: `src/data/outbreak.json`, validated by `src/data/outbreak.ts`.
- Outbreak figures: `scripts/outbreak/` (run with `npm run outbreak`, every
  three hours in `.github/workflows/outbreak.yml`). It reads two sources, in
  this order: the DR Congo Ministry of Health's latest daily report
  (`lib/drc.ts`: RSS feed on insp.cd, PDF read with `unpdf`, DR Congo only;
  the totals sentence, "la RDC a enregistré … cas confirmés, dont … décès"
  or, since 7 December 2026, "Depuis le début de l’épidémie, … cas confirmés,
  dont … décès", must match a "Total" row) and the CDC current-situation page (`lib/cdc.ts`, every
  country). `scripts/outbreak/lib/plan.ts` checks each source on its own:
  totals never fall, deaths never exceed cases, no jump over 25%, no future
  date, every country a source covers must be readable, countries marked
  `ended` are left alone and a country not in `outbreak.json` is only
  reported. A source that fails a check writes nothing but does not stop the
  other. Published figures (owner-typed included) stand until a source shows
  a newer date (`asOf`); another source's different figures for the same
  date are only reported. `drcSitrep` in `sources.ts` is rewritten by the job
  (title, link, dates) to the report the figures came from; situation updates
  cite numbered reports (`drcSitrepNNN`). An issue opens for any failed
  check, a source it no longer understands, or headline figures over five
  days old (an unreachable site alone is only noted). `--dry` reports without
  writing, `--page=FILE` reads a saved CDC page, `--drc-pdf=FILE` a saved
  report (never writes); a PR touching the job runs the real sources through
  it (`outbreak-check.yml`).
- Quote YAML front matter values that contain `: `.
- News: `scripts/news/` (run with `npm run news`, hourly in
  `.github/workflows/news.yml`). Sources in `src/data/news-sources.ts`; output
  `src/data/news/items.json` validated by `src/data/news-schema.ts`; hide/pin
  in `src/data/news/overrides.json`. Excerpts are capped (200 chars, 90 for
  Chinese) and switched off while ads are on (`NEWS_EXCERPTS` in
  `src/config.ts`; WHO extracts are non-commercial only). Items are never translated; other-language items are labelled
  with their original language. In this container run it with
  `NODE_USE_ENV_PROXY=1` so Node's fetch uses the proxy.
- Social media: RSS feeds in `src/pages/feeds/`, built by
  `src/lib/social-feed.ts`, in the languages of `SOCIAL_FEED_LOCALES`
  (`src/config.ts`). `/feeds/social.xml`: official non-hidden news and situation
  updates (one post per language), a daily health tip from the guides'
  `keyPoints` (changes at 06:00 UTC, appears with the next build) and the
  banner figures when they change (all languages in one post).
  `/feeds/media.xml`: non-official news without alarming headlines (word lists
  in `social-feed.ts`). Zapier posts each new entry on the Facebook Page (owner
  setup: `SOCIAL.md`; Zapier's free plan allows 100 posts a month, so the
  media feed goes through Make.com's free plan, checked every 2 hours). Entry ids never change, so nothing is posted twice. Previews are
  always Ebola.help pages (Facebook rejects some sites). Footer links to the
  accounts: `SOCIAL_LINKS`; Patreon: `PATREON_URL` (both in `src/config.ts`).
- Contacts: `src/data/help/<ISO>.json` (schema `src/data/help-schema.ts`).
  Each entry has sourceUrl, sourceQuote, foundOn and a status. Only
  `verified` entries with `verifiedAt` reach the site (`src/data/help.ts`).
  Entries not from an official website need an `ownerNote`. After editing,
  run `npm run verify-me` (a test fails if VERIFY_ME.md is stale). A browser
  test scans every built page for unverified numbers and addresses.
- Editing page: Pages CMS (app.pagescms.org), configured in `.pages.yml`
  (outbreak.json, help/*.json, news/overrides.json; `/admin/` links to it).
  Forms may save empty fields as "" or null, so schemas treat those as
  absent. A unit test keeps the forms in sync with the schemas and the
  source ids: add a new source or field to `.pages.yml` too. CI regenerates
  VERIFY_ME.md on pushes to main.
- Map: SVG built at build time from world-atlas (Natural Earth) with d3-geo
  (`src/lib/africa-map.ts`); statuses and figures from `outbreak.json`.
  No map library is sent to visitors.
- Figures page (`/figures/`): the outbreak week by week, worked out by
  `src/lib/figures.ts` from `src/data/figures-history.json` (official totals,
  one line per date; the figures job adds each new one). The home page shows
  the last six weeks (`WeeklyBars`). Averages use the real number of days
  between published totals; nothing is estimated.
- Ads (Google AdSense, `ADS` in `src/config.ts`): only via `<AdSlot>` on the
  home, situation update, figures and map pages. Never on health, help,
  country, About or picker pages, and not on the news lists (headlines linking
  to other sites: AdSense refused the site for "low value content" in December
  2026, and does not want ads where the content is not ours). Browser tests
  enforce this. `AdLoader`
  loads Google's script after page load, near the slot, and never on
  Save-Data or 2G. About page carries Google's required privacy disclosures.
- Ezoic (`EZOIC` in `src/config.ts`, Incubator application from Dec 2026):
  `<EzoicHead>` puts Ezoic's consent window and scripts at the top of the
  `<head>`, only on pages whose `BaseLayout` has `ads` (the same pages as
  `<AdSlot>`). Ezoic requires them static, never delayed. No Ezoic ad
  spaces yet: AdSense fills the slots until Ezoic accepts the site. Ezoic's
  consent window is Google-certified, so AdSense reads its answers. Browser
  tests import `test` from `tests/e2e/fixtures.ts`, which blocks Ezoic's
  scripts. The privacy page
  describes Ezoic and links to its privacy information for ebola.help.
- Search engines: one `/sitemap.xml` (every page in every language plus the
  root, with last-changed dates), built from `localePages()` in
  `src/lib/site-pages.ts` (a browser test checks it matches the built pages);
  `/sitemap-index.xml` points to it for Search Console. hreflang links come
  from `src/lib/alternates.ts` for both pages and sitemap: x-default is the
  root picker for home pages and English elsewhere (the picker only links
  back to home pages). Titles: home pages show the outbreak year and
  description the latest figures, from `outbreak.json`; other pages use
  `metaTitle` messages so each title says "Ebola" (unique per language,
  browser test). Share images and app icons in `public/social/` and
  `public/icons/` are drawn by `npm run images`.
- Offline: hand-written service worker `src/pages/sw.js.ts` (network first,
  saved copy or `/<locale>/offline/` without a connection; saves
  `offlinePages()` per language; same-origin only, never ads). Browser tests
  block service workers except `tests/e2e/offline.spec.ts`.
- Design: shared classes in `src/styles/global.css` (`page-title`,
  `page-lead`, `section-title`, `eyebrow`, `card`, `card-title`, `btn`
  `btn-primary|outline|light|ghost`, `icon-chip`, `paper`, `check-list`,
  `note`). Every page has a heading band (`page-head`; the home page uses the
  dark `page-head-hero` with the figures card, `AlertBanner variant="card"`).
  Icons: `<Icon name>` from `src/lib/icons.ts` (Lucide, ISC, copied in; add an
  icon there), brand logos in `src/lib/brand-icons.ts` (Simple Icons, CC0).
  Arrows get `flip` so they point the right way in Arabic. Print styles hide
  menus, banner, footer and `.no-print`. A browser test checks nothing is
  wider than a 320px phone screen.
- Structured data for search engines: `<JsonLd>` with helpers in
  `src/lib/structured-data.ts` (organisation and website on home pages,
  `MedicalWebPage` on guides, `Article` on updates, breadcrumbs from
  `<Breadcrumbs>`). Share links (`<ShareLinks>`: WhatsApp, Facebook, X) are
  plain links on guides and updates: nothing is loaded from those networks.
- Use logical CSS (`ms-`, `pe-`, `start-`, `end-`, `border-s`), never
  `left`/`right`, so Arabic (RTL) mirrors automatically. Phone numbers and
  e-mail addresses get the `ltr-data` class.
- Arabic wording (the editor's choice): "outbreak" is تفشي, never فاشية;
  the plural is موجات التفشي and the map is خريطة التفشي. Adjust agreement
  (التفشي is masculine). A unit test fails if فاشية appears on an Arabic page.
- No web fonts except Noto Sans Arabic (Arabic pages only). Chinese uses
  system fonts.
- Keep pages free of JavaScript unless it is essential; small inline scripts
  only. Everything must work without JavaScript.

## Commands (Node 24, see `.nvmrc`)

- `npm run dev`: local preview with live reload
- `npm test`: unit tests (translations, helpers)
- `npm run build`: type check and build to `dist/`
- `npm run test:e2e`: browser tests against the build (needs `npm run build`
  first). In the Claude cloud container set
  `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium`.
