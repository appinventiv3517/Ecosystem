# Bloom World — homepage v2

An original homepage direction for Bloom Holding, built around the brief's five points. It
reuses the first prototype's photographs, wordmarks and vendored GSAP (`assets` and `vendor` are
symlinks to `../homepage/`); the first prototype in `../homepage/` is unchanged. Open it from a
static server at the repository root (`/homepage-v2/`). `?motion=off` shows the reduced-motion page.

## The five points, and where they are

| Point | On the page |
|---|---|
| 1. All client feedback | See the table below. The **Brief check** button (bottom right, review aid only) lists every point and outlines each section with its Contentful section type |
| 2. Hero says "Welcome to Bloom World" with all domains | The hero headline sits beside an index of all seven businesses (photo, number, name, brand), all with equal weight; each row jumps to its section |
| 3. Each domain has its own section | 01 Real Estate to 07 Landscaping, each a separate section with its own number, address on the main site and layout |
| 4. Real Estate and Find a property first | Section 01 comes straight after the hero and is the largest: full search, Buy or invest and Rent journeys, contact points per audience, five communities. The hero itself has no search and gives all seven businesses equal weight |
| 5. Announcements & achievements after the domains | Directly after 07 Landscaping (placeholder items, clearly labelled) |

## Client feedback

| Feedback | In the design |
|---|---|
| One website, consistent design, shared navigation, no subdomains | One header and menu; a domain rail on the right while reading the business sections; every business shows its page address, e.g. bloomholding.com/businesses/retail |
| Different layouts from flexible, reusable sections | One "Business feature" section type with four layouts (Split, Split reversed, Wide image, Gallery) on a light or dark background, plus Hero, Property search, Journey cards, Card rail, News feature, Service routes |
| Marketing adds, removes and reorders approved sections within the brand | Sections map one-to-one to Contentful section types (see `../docs/contentful-content-model.md`); colours and fonts come from `css/tokens.css` |
| Buyers and investors first; property discovery and enquiries | Hero search, section 01 search, Homes for sale, Talk to sales |
| Tenants need clear rental journeys | Rent a home card: search rentals, enquire and view, move in and renew in the Community App |
| Brokers and corporate stakeholders need information and contact points | Contact points in 01, How can we help, menu and footer |
| Retail and Healthcare get their own sections | 04 and 05, marked as sample copy and images |

## Page order

Hero → 01 Real Estate → 02 Education → 03 Hospitality → 04 Retail → 05 Healthcare →
06 Facilities Management → 07 Landscaping → Announcements & achievements → How can we help → Footer.

## Content and motion

Only verified figures. Retail and Healthcare copy and images are samples; announcements and
awards are placeholders. Motion uses transform and opacity only: a short burgundy loader while
the hero photograph decodes, masked headline reveals, image rises, counting figures and a light
parallax. Nothing is pinned or scrolls sideways on desktop; on phones the communities swipe natively. Reduced motion turns all of it off.

## One-file copy

`python3 tools/build_standalone.py` writes `dist/bloom-world-homepage.html` (git-ignored): one
self-contained file that opens straight from disk, with styles, GSAP, the page's modules and every
picture embedded. Only Google Fonts is fetched; offline the page uses fallback fonts.
