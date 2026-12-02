# Bloom World — homepage v2 (editorial redesign)

A second homepage direction for Bloom Holding: an editorial, cinematic site with oversized
Playfair Display headlines, full-bleed photography, rounded image frames and restrained motion.
It reuses the first prototype's photographs, wordmarks and vendored GSAP (`assets` and `vendor`
are symlinks to `../homepage/`). The first prototype in `../homepage/` is unchanged.

Open it from any static server at the repository root, e.g. `/homepage-v2/`.
`?motion=off` shows the page as a visitor with reduced motion sees it.

## How it relates to the reference

Analysed from bloomholding.figma.site (27 screens at 1440 x 900) and rebuilt with Bloom's own
photography, all seven businesses and Real Estate first. Kept from the reference: the
burgundy-toned hero with a cascading serif headline, letter-spaced micro-labels and numbered
section markers, the floating section pill, the hero photograph shrinking into a card, the
word-by-word statement, the pinned What we do stage, the pinned horizontal rails, the map, the
pinned story timeline with a giant ghost year, the marquee, the phone in a red disc and the
rounded black footer with oversized type. Added: property search and audience routes straight
after the hero, Retail and Healthcare, verified figures, placeholder labelling.

## Page order

| # | Section | Behaviour | Contentful section type |
|---|---|---|---|
| — | Loader | Burgundy screen, wordmark, held until the hero photograph decodes (0.7–2.2 s) | — |
| — | Hero | "Welcome to Bloom World"; the seven businesses in a floating pill; on scroll the photograph shrinks into a rounded card | Hero |
| 01 | Real Estate | Buy / Rent, community, type, bedrooms, search; routes for buyers, investors, tenants, brokers and corporate | Property search |
| — | Communities to belong to | Pinned on desktop; scroll moves the cards sideways; 01 / 05 counter with dashes; native swipe on phones | Card rail |
| 02 | From the capital to the coast | Schematic map with pins, list and a card that follows the selection | Community map (new) |
| 03 | Who we are | Statement fills in word by word; tilted photograph straightens; four figures count up | Statement + Figures grid |
| 04 | What we do | Pinned: scrolling moves through the seven businesses; list, large photograph and copy change together; stacked on phones | Business feature ×7 |
| 05 | Our story | Pinned horizontal timeline with a giant ghost year and dotted progress line (dates from the reference, to be confirmed) | Story timeline (new) |
| 06 | E-Services | App cards; the phone in the red disc changes with the selection | Service routes |
| 07 | Announcements & achievements | Marquee, awards list, featured story and three items, all labelled placeholders | News feature + Awards list (new) |
| — | Footer | Rounded black panel, newsletter, social, four columns, oversized "Bloom World" | — |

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

## Motion (summary)

Transform and opacity only. Headlines rise line by line from masks (850 ms, 100 ms stagger);
photographs settle from a slight scale inside their frames (1.1 s); figures count up once; the
hero and About photographs drift with a light scrubbed parallax; the header never moves or
resizes, and its cream backdrop fades in after the hero. Our story is the only pinned section
(CSS sticky plus one ScrollTrigger); everything else scrolls normally. Reduced motion removes the
loader, reveals, parallax and pinning.
