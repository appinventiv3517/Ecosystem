# Bloom Holding website: page types and section library

A recommendation for how Marketing builds and edits pages in Contentful. It answers the client's
feedback that "different layouts for the main page types, using flexible, reusable sections" are
expected, with "no fixed number of templates or variants in mind".

Character limits, item counts and section names below are recommendations to agree with Bloom.
They are not Bloom's own figures.

## The client's feedback, in short

1. **One website.** Every business has its own section of the main Bloom Holding site, with one
   design system and shared navigation. There are no subdomains.
2. **Flexible, reusable sections.** Each main page type gets its own layout, built from sections
   that Marketing can edit and reorder in Contentful.
3. **Marketing builds pages within the brand.** They add, remove and reorder approved sections.
   Layouts, colours and fonts stay within the brand guidelines.
4. **Audiences in priority order:**
   - Buyers and investors first, with property discovery and enquiries as the main actions.
   - Tenants need clear rental journeys.
   - Brokers and corporate stakeholders need information and contact points.
5. **Retail and Healthcare** each get their own section, like the other businesses. Content follows
   in discovery.

## The recommendation: page types built from one section library

There are three ways to set up the content model:

| Approach | What it means | Verdict |
|---|---|---|
| Fixed templates | One rigid layout per page, with fields in set places | Too rigid. Every new layout needs a developer |
| Free page builder | Any block, anywhere, with styling controls | Fast at first, but the brand drifts and pages break |
| **Page types and a section library** | A small set of page types, each allowing a chosen list of shared sections, which Marketing orders freely | **Recommended.** Flexible, and kept on brand by validation, not by policing |

How it works in Contentful:

- **Each page type is its own content type.** It carries the fields every page of that kind needs,
  such as title, address, search settings and the business it belongs to.
- **Each page has a `sections` field.** This is an ordered list of references, and Contentful's
  validation limits it to the sections that page type allows. Marketing drags sections into any
  order, adds or removes them, and can never place a section where it doesn't belong.
- **Each section is its own content type.** Its fields are content only: text, images, links and
  items. Its look is chosen from a short list of approved options (the background, for example),
  never set freely.
- **Global settings are managed once.** The header navigation, footer, "Start here" routes,
  enquiry topics and contact points are each a single entry that every page shares.

## Site structure: one domain

| Area | Address | Page type |
|---|---|---|
| Home | `/` | Home |
| Find a home | `/find-a-home` (buy or rent) | Property search |
| Communities | `/communities/{community}` | Community |
| Developments | `/communities/{community}/{development}` | Development |
| Our Businesses | `/businesses/{business}` | Business landing |
| Real Estate, Education, Hospitality, Retail, Healthcare, Facilities Management, Landscaping | `/businesses/real-estate` and so on | Business landing (7 pages) |
| Investors, brokers, tenants | `/investors`, `/brokers`, `/tenants` | Audience hub |
| About, careers, legal | `/about`, `/careers`, `/privacy` and so on | General content |
| News and media | `/news`, `/news/{article}` | News list, Article |
| Contact | `/contact` | Contact |

The prototype already uses these business addresses. Every "Our Businesses" link names its page,
for example `/businesses/retail`.

## Page types

| Page type | Purpose | Required fields | Sections allowed |
|---|---|---|---|
| **Home** | The front door; routes every audience | Title, search settings | Hero, Intro cards, Property search, Card rail, Business panels, Story band, Image band with figure, Figures grid, Service routes, Closing call to action |
| **Business landing** | One per business, all on the same layout | Business name, brand line, one-line summary, contact point | Hero, Intro cards, Text and image, Figures grid, Card rail, Gallery, Service routes, Contact points, Other businesses, Closing call to action |
| **Community** | A place and what it offers | Name, emirate, location, developments | Hero, Text and image, Card rail (developments), Amenities and location, Gallery, Figures grid, Property search (preset), Closing call to action |
| **Development** | A project for sale or lease | Name, community, status, unit types | Hero, Unit types and floor plans, Gallery, Amenities and location, Payment plan, Downloads, Construction updates, Enquiry call to action |
| **Property search** | Buy and rent listings | Default mode (buy or rent) | Property search, Results, Enquiry call to action |
| **Audience hub** | Investors, brokers, tenants | Audience, primary contact | Hero, Text and image, Figures grid, Downloads, Service routes, FAQ, Contact points |
| **General content** | About, careers, legal | Title | Hero (simple), Rich text, Text and image, Figures grid, FAQ |
| **News list and Article** | Corporate and media | Title, date, summary, image | Article body, Gallery, Video, Related articles |
| **Contact** | Every contact point in one place | None | Contact points, Enquiry form, Map |

Investors, brokers, tenants and corporate visitors each have a clear route through the global
settings: the "Start here" routes on the home page, a footer column, and enquiry topics. They also
have audience hubs once there is content for them. No investor content should be written until
Bloom supplies it.

## Section library

**In prototype** means the section is built and can be seen on the homepage today.

| Section | What it does | In prototype | Approved options | Content limits (proposed) | Motion |
|---|---|---|---|---|---|
| **Hero** | Headline on cream with a short introduction and two actions, then one large photograph carrying the "Start here" routes | Yes (home: "Welcome to Bloom World") | Photograph or video; routes on or off | Headline 2 short lines; summary 160 characters; 2 actions | Headline rises in; the photograph opens to full width on scroll; no loader |
| **Intro cards** | A question and 2 to 4 plain cards, each with a photo, a sentence, one figure and a link | Yes (Our philosophy) | 2, 3 or 4 cards | Sentence 140 characters; one verified figure per card | Cards rise in once |
| **Property search** | Buy or rent search | Yes (Find a Home) | Preset community or type | Uses listings data | Light arrival |
| **Card rail** | Horizontal strip of cards (communities, developments) | Yes (Communities) | Pinned on desktop or plain strip | 3 to 8 cards; name 40 characters | Pinned scroll on desktop; native swipe on touch |
| **Business panels** | Tall photo panels side by side; the one in focus opens wide with its name, words, one figure and a link | Yes (Our businesses) | None | 3 to 9 businesses; name 40 characters; description 180 characters | Not pinned; opens on pointer, click, tap or arrow keys; swipe on phones |
| **Story band** | Drifting photographs and a doorway that opens to a full-screen image | Yes (Life at Bloom) | None | Headline 2 lines; 4 to 6 photographs | Pinned; scrubbed |
| **Image band with figure** | Full-width photograph with one large figure | Yes (About Bloom) | None | One figure, with its source | Opens from an inset card |
| **Figures grid** | 3 to 9 figures with labels and small photographs | Yes (figures ledger) | 2 or 3 columns | Every figure needs a source note | Numbers roll in |
| **Service routes** | Numbered list of apps and services | Yes (Customer Services) | None | 3 to 8 routes | Preview follows the pointer |
| **Closing call to action** | Arch window, headline, enquiry and phone | Yes (footer) | Photograph | Headline 2 lines | Window opens on scroll |
| **Text and image** | A paragraph beside a photograph | No | Image left or right; cream, red or near-black background | 600 characters | Fade in |
| **Rich text** | Long-form copy for legal and about pages | No | None | No limit; headings H2 and H3 only | None |
| **Gallery** | Grid of photographs that opens full-screen | No | None | 4 to 24 images; alt text required | None |
| **Amenities and location** | Map with schools, parks and services nearby | No | None | Up to 20 points | None |
| **Unit types and floor plans** | Unit sizes and plans for a development | No | None | From sales data | None |
| **Payment plan** | Steps of a payment plan | No | None | From sales data | None |
| **Downloads** | Brochures and fact sheets | No | None | PDF only | None |
| **Construction updates** | Progress by date | No | None | From the Super App data | None |
| **FAQ** | Questions and answers | No | None | Up to 12 questions | None |
| **Contact points** | The right team for each audience or business | No | None | Name, phone, email, hours | None |
| **Other businesses** | Links to the other six business pages | No | None | Automatic | None |
| **Video** | One film with a poster image | No | None | Captions required | None |

## Guardrails for Marketing

- **Approved choices only:**
  - backgrounds come from cream `#F8F6EA`, brick red `#962B23` or near-black `#0E0D0C`;
  - fonts are fixed to DM Sans and Playfair Display;
  - there are no colour or font pickers anywhere.
- **The wordmark** comes from the brand files only. It is never typed, redrawn or uploaded per page.
- **Limits are enforced in Contentful:** character limits on headlines and summaries, item counts on
  lists and rails, and alt text required on every image.
- **Every image has a focal point,** so it crops well at every screen size.
- **Figures** need a source note, and the figures grid shows it.
- **Placeholder content** carries a visible "sample" tag until it is replaced, as Retail and
  Healthcare do in the prototype.
- **Preview before publishing:** an editor drafts and a publisher approves.
- **Arabic:** every section has English and Arabic fields, with the Arabic layout mirrored right to
  left.

## Why the big visual sections are safe to reorder and fill

The cinematic sections are the ones most likely to break when content changes. The prototype shows
they hold up:

- The **Business panels** are not pinned at all, so they work in any position on any page. They
  take any number of businesses and count their own. A long name still fits its closed panel, and a
  longer description still fits the open one.
- The **Card rail** sizes its cards to the screen height.
- The **`content` test suite** serves the page with an eighth business, a long name and a longer
  heading. At three laptop sizes it checks that the business panels still fit one screen, that the
  eighth business opens with its words inside its panel and the counter reads 08, and that the
  pinned stages still fit.

Recommendation: keep pinned, scroll-driven motion to a few signature moments on the home page,
with the limits above. Every other section flows normally, so any order works.

## Questions for Bloom

1. Do the businesses' current websites, booking engines or admissions portals move into this site,
   or are they linked out to? Which old addresses need redirects?
2. Where does property inventory live (Contentful, a CRM or a property system), and who updates it?
3. Is Arabic needed at launch, and for every page?
4. Is Leasing part of Real Estate, or a business of its own? This affects the tenant journey.
5. What investor content exists or is planned (reports, presentations, contacts)?
6. Who are the editors and publishers in Contentful, and what is the approval flow?
7. Are there separate contact points per business and per audience (sales, leasing, brokers,
   corporate and media)?
