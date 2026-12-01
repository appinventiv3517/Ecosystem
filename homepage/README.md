# Bloom Holding — homepage prototype

An interactive design prototype of the Bloom Holding homepage, built from the approved
discovery deck (`../discovery-deck/final`) and the brief in `../docs/homepage-ui-brief.md`.
Homepage only: inner pages, search results and the Arabic site are out of scope.

```sh
npm start          # http://localhost:4173
npm test           # browser checks: desktop, opening, laptop, phone, tablet, reduced motion
npm run images     # rebuild assets/img from assets/img/manifest.json
npm run artifact   # prepare the page for publishing as a Claude Artifact
npm run standalone # one self-contained file: dist/bloom-homepage.html
```

This cinematic redesign is published for review at <https://claude.ai/artifact/3ooRrhXXGpoZXkencD2EXu>.
The previous design (commit 434c635) stays at <https://claude.ai/artifact/DntWyZ7vHFeYHKbwEbYNL4>.
Both are private to the owner until shared from the page's Share menu.

`npm start` needs nothing installed. `npm test` needs Playwright with Chromium;
`npm run images` needs Python with Pillow.

Useful query string while reviewing: `?motion=off` renders the page as a visitor who has asked
for reduced motion sees it. There is no loading screen: the headline is in the page from the
first paint.

## Why this setup

The repository had no frontend framework: a static proposal page (`../src/proposal.html`,
built by `../build.py`) and the discovery deck generator (`../discovery-deck/`). Rather than
introduce a build step and a framework for one page, the prototype is static HTML, modern CSS
and ES modules, with GSAP vendored in `vendor/gsap/`. There is nothing to install or compile,
it opens from a plain static server, and every file can be read on its own. The existing
proposal and deck are untouched; everything here lives in this folder.

```
index.html              the whole page; sections are numbered in comments
css/tokens.css          colours, type, spacing, motion — change the brand here
css/base.css            reset, typography, buttons, arch frame
css/<section>.css       one file per section, in page order
js/main.js              entry point and the click router
js/lib/                 DOM helpers, GSAP setup
js/ui/                  reusable pieces: dropdown, reveals, enquiry panel, toast
js/sections/            one module per section
assets/img/manifest.json  every photograph, with the page it came from
tools/build_images.py   downloads and crops the photographs
tests/check.cjs         the browser checks
```

Sections talk to each other through page events (`bloom:find`, `bloom:community`,
`bloom:vertical`, `bloom:service`, `bloom:enquire`), so a community card can drive the search
and the footer can drive the ecosystem without the modules importing one another.

## How the design answers the discovery

| Discovery finding | In the design |
|---|---|
| Unclear brand positioning | The hero welcomes visitors to Bloom World on cream, with Curated Community Living beside the headline and one large photograph below; Our philosophy then answers "What does Curated Community Living mean?" in three plain cards, one per word, each backed by a verified figure and linked to the part of the page that shows it |
| Limited visibility of user journeys | Find a Home and Explore Communities are the hero's two actions and the next two sections; the always-visible header and its mega menu reach every part of the page |
| Fragmented property discovery | One search console with a Buy / Rent switch, community, type and bedrooms, replacing today's separate sales and leasing journeys |
| Disconnected ecosystem storytelling | "Seven businesses. One connected world.": all seven side by side as tall photo panels, so the group is seen at once; the one in focus opens wide with what it does, a verified figure and a link to its page |
| Limited community discovery | A horizontal gallery of the five communities in mixed proportions, with location, developments and a link into the search for each |
| Customer service discoverability | A full section of six numbered pathways (three apps, construction updates, phone, enquiry), followed by a closing enquiry screen |

## Client feedback: one website, a section library, and a route for every audience

| Feedback | In the prototype |
|---|---|
| All business verticals on the main site, one design system, shared navigation, no subdomains | "Our Businesses" is a top-level nav item. Its menu lists all seven business pages at their planned addresses on the main domain (`/businesses/retail` and so on), and each row in the businesses section links to its page. These are explained by a notice, since the prototype is the homepage only |
| Layouts per page type from flexible, reusable sections that Marketing reorders in Contentful | Recommended model: page types built from one section library, with guardrails. See [`docs/contentful-content-model.md`](../docs/contentful-content-model.md) |
| Stay within brand guidelines | Every section uses the shared tokens (colours, fonts, spacing). The big visual sections hold up when content changes: the business panels take any number of businesses and count their own, and the `content` test suite proves it with an eighth business and longer copy |
| Buyers and investors first; clear rental journeys; brokers and corporate contact points | "Start here" routes in the hero: Buy a home, Invest with Bloom, Rent a home, Brokers and agencies, Corporate and media. The same routes appear in an "I'm here to" footer column, About Bloom's menu covers investors, partners and the press, and the enquiry form has Investing and Corporate and media topics |
| Retail and Healthcare each get their own section | Both sit among the seven businesses with equal weight, each with its own business page link, and are tagged as sample content with full content and portfolio to follow in discovery |

## Motion

Each section moves in its own way, all driven by GSAP and ScrollTrigger over natural browser
scrolling (sticky CSS stages, no scroll hijacking):

| Section | Motion |
|---|---|
| Hero | "Welcome to Bloom World" rises out of line masks; the photograph opens upwards inside its rounded frame while it settles from a slow push-in; scrolling away, the frame opens out to the full width of the screen and the headline lifts away. No loader |
| 01 Our philosophy | Nothing pinned: one screen with a question, a one-line answer and three cards (Curated, Community, Living). The cards rise in one after another as they arrive and each photograph opens inside its arch; on hover the photograph eases closer and the arrow moves. The whole card is a link |
| 02 Find a Home | A search studio: a full-height photograph wipes in from the left and holds still (sticky) beside four numbered questions; Buy / Rent wipes the photograph and swaps the large word on it; rows slide in, lift onto ivory as they are answered, and the dropdowns open in place |
| 03 Communities | Sticky horizontal rail moved by the scroll (drag and sideways trackpad swipes scroll the page by the same amount); the crop slides inside each frame; the centred card scales up; custom progress. Phones and tablets swipe natively |
| 04 Our businesses | Nothing pinned. Seven photo panels rise in one after another; pointing at one (or clicking, tapping or using the arrow keys) opens it wide and brings its photograph into full colour while the others narrow to strips with their names set vertically. Phones and tablets swipe a row of cards |
| 05 Life at Bloom | Six photographs drift past the headline at different depths, then a doorway-shaped frame opens to the whole screen |
| 06 About Bloom | The largest figure across a full-bleed aerial photograph that opens from an inset card as it scrolls in; the other six in a ledger with their businesses' photographs; every number rolls into place like an odometer; hovering a cell fills it with brick red and brings its photograph into colour |
| 07 Customer Services | Rows slide in; hover fills a row with cream and a screenshot follows the pointer |
| 08 Closing | An arch window opens to full screen behind the enquiry headline |

The navigation has five destinations: Find a Home, Communities, Our Businesses, Customer Services
and About Bloom. Below 1440px wide the small numbers step aside, and below 1200px a menu button
takes over. The navigation bar never moves or changes size. Over the hero it is cream type on a soft shade with
nothing marked; past the hero a capsule of cream glass settles in behind it (only that surface
animates), a red rule marks the section being read, and a brick-red hairline along the top edge
shows reading progress.

Shared micro-interactions: rolling button labels, magnetic calls to action, arrows that pass
through and return, numbered section labels whose rule draws across.

`prefers-reduced-motion: reduce` (or `?motion=off`) turns all of it off: no sticky stages, no
reveals, and every element renders in its final state; the gallery and ecosystem still work by
buttons and clicks. The page never hides content that only a script can reveal: the `motion`
class that hides pre-animation state is set only when scripts run and motion is wanted, and a
timeout clears it if the scripts fail.

## Content: what is real and what is not

Verified from bloomholding.com (13 Nov 2026) and the Website RFP, via
`../docs/homepage-reference-notes.md`:

- The five communities, their locations, and which Bloom developments sit in each.
- The three e-service apps and what they do; construction updates; the phone numbers,
  email, head office address and social links in the footer.
- The seven figures in About, as stated in the RFP, and the master-developer statement.
- The Bloom wordmark (the supplied red, cream and charcoal PNGs, used unaltered) and all
  photography, which is Bloom's own.

Placeholder or unverified, and marked as such on the page:

- **Search results.** No inventory is connected. The search reports what it would look for and
  says so, under a "Prototype result" tag.
- **Retail and Healthcare.** Bloom's site shows five businesses, not seven. The brief names
  seven, so both appear, with one line of sample copy, no brand name, a "Sample copy and
  temporary image" tag, and a stand-in photograph (a Bloom Living town-centre render and a
  Bloom Living landscape render) noted in the image manifest.
- **Our philosophy card subtitles and sentences, and the Life at Bloom category captions**:
  written for this prototype from the discovery deck, not supplied by Bloom. The figures in Our
  philosophy are RFP figures (7 businesses, 5 communities, 8,500+ units managed).
- **Arabic.** The EN/AR switch is present and explains that the prototype is English only.
- Every destination outside the homepage (community pages, business pages, the apps, legal
  pages) says so when activated, rather than linking nowhere.

## Images

Every photograph is listed in `assets/img/manifest.json` with its source page on
bloomholding.com, the alt text, where it is used, and whether it is temporary. The build script
downloads each original into `tools/originals/` (git-ignored), crops it around a focal point and
writes the `.webp` sizes the page uses. To replace one, change its `source_url` (or drop a file
named `<name>.<ext>` into `tools/originals/`) and run `npm run images -- --force`.

## Publishing

`npm run artifact` writes three files into `dist/` (ignored by git): `artifact-index.html`,
the page without its document skeleton, which the artifact host supplies; `preview.html`, the
same content inside a copy of that skeleton so it can be tested locally; and `files.json`, the
supporting files to publish alongside it. To check that build before publishing:

```sh
npm start
PAGE_URL=http://localhost:4173/dist/preview.html npm test
```

Publishing is one `Artifact` call: `dist/artifact-index.html` as the page and the paths in
`dist/files.json` as its files. Republishing the same path updates the same URL.

## One-file copy

`npm run standalone` writes `dist/bloom-homepage.html`, a single file that opens straight from
disk with no server. Stylesheets, GSAP and the page's modules are inlined (the modules bundled
by a small built-in bundler in `tools/build_standalone.py`), and every picture is embedded once,
keeping the largest size up to 1400px wide. Only the Google Fonts request goes out; offline the
page uses the fallback fonts in `css/tokens.css`. To check it:

```sh
PAGE_URL=file://$PWD/dist/bloom-homepage.html npm test
```

## Checks

`npm test` drives a real browser through the page in nine suites (`node tests/check.cjs <suite>`
runs one): `desktop` (1440 x 900), `opening` (no loader; the headline is up within 1.5 s),
`laptop` (1440 x 900, 1536 x 730, 1366 x 768 and 1280 x 800: Find a Home and every sticky stage fit one screen),
`phone` (390 x 844, touch), `tablet` (834 x 1112, touch), `reducedMotion`, `clipping`, `audiences` (Our Businesses,
the business page links and every "Start here" route) and `content` (an eighth business and longer copy: every pinned stage
still fits at three laptop sizes). Between them they
cover the hero layers, header states and scroll spy, the mega menu by mouse and keyboard, the
mobile menu, the philosophy cards and their links, Buy / Rent, both dropdowns, bedroom chips, quick starts and the
demo search, the gallery by scroll, buttons, arrow keys, drag and native swipe, the ecosystem by
scroll and click with its wire and orbit, the Life frame opening, the counting figures, the
service pathways and pointer preview, the enquiry panel including validation, the closing screen,
and back to top. A `clipping` suite scrolls the whole page at five sizes, down to a
1536 x 730 laptop window, and fails if any line of text or any button is cut off by its container
(descenders included). They also assert no horizontal overflow, no broken images, no console
errors, touch targets of at least 40px, and that nothing stays hidden or pinned under reduced
motion.

`SHOTS=1 npm test` writes screenshots to `tests/output/`, and `PAGE_URL=…` points the same
checks at another build of the page, such as the artifact preview above.

## Known gaps

- Figures, copy and the image list are all editable in place, but there is no CMS: this is a
  prototype, not a production front end.
- The hero and Life at Bloom use photographs rather than video: Bloom's films are hosted on
  Vimeo, which the discovery capture could not reach. A `<video>` can take the place of the hero
  photograph or the Life closing frame without changing the layout.
- The footer wordmark is capped at 762px, the width of the supplied PNG; a vector logo would
  let it run the full width.
- Tested in Chromium only.
