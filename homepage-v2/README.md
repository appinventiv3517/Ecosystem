# Bloom World — homepage v2 (editorial redesign)

A second homepage direction for Bloom Holding: an editorial, cinematic site with oversized
Playfair Display headlines, full-bleed photography, rounded image frames and restrained motion.
It reuses the first prototype's photographs, wordmarks and vendored GSAP (`assets` and `vendor`
are symlinks to `../homepage/`). The first prototype in `../homepage/` is unchanged.

Open it from any static server at the repository root, e.g. `/homepage-v2/`.
`?motion=off` shows the page as a visitor with reduced motion sees it.

## Page order

| # | Section | Layout | Contentful section type (see `../docs/contentful-content-model.md`) |
|---|---|---|---|
| — | Loader | Burgundy screen, centred wordmark, held until the hero photograph decodes (0.7–2.2 s); skipped with reduced motion | — |
| 1 | Hero | Full-screen photograph; "Welcome to Bloom World" lower left; all seven businesses in the bottom navigation; Find a property lower right | Hero |
| 2 | Real Estate · Find a property | Headline, Buy / Rent, community, type, bedrooms, search; five audience routes (buy, invest, rent, brokers, corporate); tall photograph that swaps with Buy / Rent and its verified figure. Fits one laptop screen | Property search |
| 3 | Communities | Two-line headline; horizontal rail of the five communities with location tags, 01 / 05 counter, progress line and arrows; native swipe and trackpad scroll | Card rail |
| 4 | About Bloom | Photograph left; statement and three oversized figures that count up | Text and image + Figures grid |
| 5 | What we do | Near-black band; sticky category rail on the left follows the business in view; one section per business (Education, Hospitality, Retail, Healthcare, Facilities Management, Landscaping) with a large photograph on the right | Business feature (repeatable) |
| 6 | Our story | Burgundy, pinned on desktop: scrolling moves through five chapters with an oversized figure, a changing photograph and a bottom timeline with progress. Tap or swipe on touch screens | Story timeline (new) |
| 7 | E-Services | Service list left, phone right; choosing a service changes the screen | Service routes |
| 8 | Announcements & achievements | Large featured story and three smaller items, all labelled placeholder | News feature (new) |
| — | Full-screen menu | Burgundy overlay, large serif links left, photograph right that follows the link in focus, business, audience and contact links | — |
| — | Footer | Newsletter, four link columns, social links, wordmark, and "Bloom World" set very large | — |

## Client feedback

- One website: every business is a section of this page and has a planned page at
  `/businesses/{business}` on the main domain (shown in a notice, as this is the homepage only).
- Marketing builds pages from approved sections (page types plus a section library). Each
  section above maps to a section type in the content model; all of them use the shared tokens in
  `css/tokens.css`, so colours and fonts cannot drift.
- Buyers and investors come first: Real Estate is the first section and the hero's main action.
  Tenants get Rent in the search and a "Rent a home" route; brokers get the Partners App; corporate
  and media get contact points in the routes, menu and footer.
- Retail and Healthcare each have their own section, marked as sample copy and images with full
  content and portfolio to follow in discovery.

## Content

Figures are the verified ones only. Announcements, achievements and story dates do not exist yet:
the news items are labelled placeholders, and the story tells Bloom's progress through verified
figures until Bloom supplies dated milestones. The phone shows an illustrative screen listing each
app's verified features. The footer's large "Bloom World" is set in Playfair Display. It does not
redraw the logo: the supplied wordmark PNG appears above it at 160px.

## Motion

Transform and opacity only. Headlines rise line by line from masks (850 ms, 100 ms stagger);
photographs settle from a slight scale inside their frames (1.1 s); figures count up once; the
hero and About photographs drift with a light scrubbed parallax; the header never moves or
resizes, and its cream backdrop fades in after the hero. Our story is the only pinned section
(CSS sticky plus one ScrollTrigger); everything else scrolls normally. Reduced motion removes the
loader, reveals, parallax and pinning.
