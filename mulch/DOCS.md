# Mulch documentation

## Overview

Mulch is a complete website template for a landscaping and lawn care company, built for the fictional **Bramlett &
Sons Landscape**, a family-run crew of fourteen in Greensboro, North Carolina. It covers design/build projects,
weekly mowing plans, seasonal cleanups, mulch and pine straw, aeration, leaf removal, irrigation checks and
drainage. The look is earthy and hand-drawn: loam browns, moss greens and a clay accent on a drafting-paper grid,
with planting-plan SVG drawings for every service and project. It is plain HTML, Tailwind CSS v4 and one vanilla
JavaScript file, version 1.0.0. See it live from the template page at
[freeframe.dev/templates/mulch](https://freeframe.dev/templates/mulch).

## Quick start

1. Unzip the download.
2. Open `index.html` in a browser. Everything works from the file system: no server, install or build step.
3. To serve it over HTTP instead (closer to a real host), run any static server in the folder, for example
   `npx serve .`, and open the address it prints.

You only need Node.js 24 if you change `src/input.css` or add Tailwind classes that aren't in the compiled CSS yet
(see [Building and deploying](#building-and-deploying)).

## Pages

| File | Purpose | Notable sections and features |
|------|---------|-------------------------------|
| `index.html` | Home | Hero with a planting plan, services overview, this season's work, how it works, three featured projects, ZIP check and crew days, reviews, crew, call to action |
| `services.html` | Services and prices | Price list, eight services with their own drawing, what's included, starting price, how often and best time |
| `lawn-plans.html` | Lawn plans | Plan picker (lawn size slider, frequency, add-ons, prices), month-by-month plan calendar, current season |
| `estimate.html` | Free estimate | Four-step estimate builder with live summary and ballpark, saved draft, confirmation with reference |
| `projects.html` | Projects | Type filter, eleven project cards with plan drawings, before-and-after dialog, build process |
| `service-area.html` | Service area | ZIP lookup, route map, ZIP list by crew day, project-only ZIP codes, how crew days work |
| `about.html` | About | Story and yard plan, eight crew members, equipment, licensing and insurance, values |
| `guide.html` | Seasonal guide and FAQ | Year wheel, twelve month cards with the current month marked, FAQ with topic filters |
| `contact.html` | Contact | Phone, text line and email, office hours with today marked, upcoming closures, map, contact form |
| `404.html` | Not found | Links back into the site |

## Project structure

```text
mulch/
  index.html … contact.html, 404.html   the pages (header and footer are repeated in each)
  assets/css/style.css                  compiled Tailwind CSS (generated; don't edit by hand)
  assets/js/main.js                     all JavaScript: data at the top, then one section per feature
  assets/img/favicon.svg                the leaf logo
  assets/img/og-image.svg               social image source
  assets/img/og-image.png               social image (1200 × 630) used by og:image
  src/input.css                         Tailwind source: brand tokens (@theme) and a few components
  package.json                          scripts to rebuild the CSS
  README.md                             short introduction
  DOCS.md                               this guide
  CHANGELOG.md                          version history
  LICENSE.txt                           MIT license (in the download)
```

`main.js` is split into numbered sections listed at the top of the file: data, helpers, header, reveal, open now,
seasons, lawn plans, plan calendar, service area, estimate, projects, seasonal guide, contact form, and a separate
back-to-top block at the end.

## Customizing

### Brand and colors

The colors live in the `@theme` block of `src/input.css` and become Tailwind utilities (`bg-moss`, `text-clay`,
`fill-sage` and so on). The inline SVG drawings use the same tokens through classes and `var(--color-…)`, so most
artwork follows a color change.

| Token | Default | Used for |
|-------|---------|----------|
| `--color-paper` | `#f6f1e7` | Page background |
| `--color-paper-deep` | `#ece3d2` | Alternate bands |
| `--color-card` | `#fffcf5` | Cards, form panels, drawing paper |
| `--color-line` | `#dccfb9` | Borders and hairlines |
| `--color-loam` | `#34261b` | Text and dark sections |
| `--color-loam-deep` | `#271c13` | Top bar and footer |
| `--color-bark` | `#6b5444` | Secondary text on paper |
| `--color-straw` | `#d8c9ac` | Secondary text on dark |
| `--color-moss` / `--color-moss-deep` | `#3f5a2c` / `#2e4320` | Selected states, links, green buttons |
| `--color-sage` / `--color-sage-soft` | `#a3b18a` / `#e3e8d3` | Plantings in the art, tinted panels |
| `--color-clay` / `--color-clay-deep` / `--color-clay-soft` | `#a64b25` / `#8a3d1d` / `#f1d9c8` | Primary buttons and accents |
| `--color-marigold` / `--color-marigold-soft` | `#e9a23b` / `#f8e3b8` | Highlights, this month, accents on dark |
| `--color-water` | `#4f7f99` | Water in the drainage and irrigation drawings |

To change the primary button color, edit the clay tokens and rebuild:

```css
@theme {
  --color-clay: #7a5c1e;
  --color-clay-deep: #5f4716;
}
```

Keep white text on `clay` and `moss` at 4.5:1 contrast or more. The crew-day colors on the route map and ZIP list
are the `.day-1` … `.day-5` classes in `src/input.css`.

### Typography

Headings use **Rokkitt** (a slab serif) and body text uses **Mukta**, loaded from Google Fonts with a `<link>` in
the `<head>` of every page:

```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Mukta:wght@400;500;600;700&amp;family=Rokkitt:wght@500..800&amp;display=swap">
```

The families are named in `--font-display` and `--font-sans` in `src/input.css`. To swap a font, change the link
on every page and the matching token, then rebuild the CSS.

### Content

Page text is in the HTML files. Data that drives the interactive features is at the top of `assets/js/main.js`:

| Constant | What it holds |
|----------|---------------|
| `TIME_ZONE` | `America/New_York`: all dates, hours and seasons are worked out in Greensboro time |
| `BUSINESS` | Name, phone and the office contact's first name used in confirmations |
| `HOURS` | Office hours per weekday (`null` = closed) |
| `CLOSED_HOLIDAYS`, `EXTRA_CLOSED` | Holidays taken off (worked out for any year) and one-off closures |
| `SEASONS` | The six seasons: start date, name, what's happening, tasks, booking line and button |
| `SERVICE_AREA`, `PROJECT_ONLY_AREA` | ZIP codes on weekly routes with their crew day, and ZIP codes for projects only |
| `LOT_MIN`, `LOT_MAX`, `LOT_STEP`, `LOT_DEFAULT`, `LOT_TIERS` | The lawn plan slider and prices by lawn size |
| `FREQUENCIES`, `VISITS`, `ADDONS`, `PAYMENTS_PER_YEAR` | Mowing frequencies, visits per month, add-ons, monthly billing |
| `LOT_SIZES`, `ESTIMATE_SERVICES` | Lot sizes and services in the estimate builder, with price ranges |
| `PROPERTY_TYPES`, `WALK_TIMES`, `CONTACT_BY` | Labels for the estimate builder's choices |
| `START_WEEKDAY`, `START_LEAD_DAYS`, `START_OPTIONS` | The start-date rule |
| `PROJECT_TYPES`, `PROJECTS` | Project filter types and the eleven projects with their plan drawings |

Adding a ZIP code to a route is one line (the day is 1 = Monday … 5 = Friday):

```js
'27406': { place: 'Greensboro', areas: 'Southside, Glenhaven, Randleman Road', day: 5 },
```

Prices also appear as text on `services.html`, the home page cards and the add-on labels on `lawn-plans.html`
(the add-on and frequency prices there are updated by the script). If you change a price in `ESTIMATE_SERVICES` or
`LOT_TIERS`, update those words too. Office hours appear in `HOURS` and in the hours table on `contact.html`.

### Adding a project

Add an object to `PROJECTS`. Each needs an `id` (used in the address, `projects.html#<id>`), `title`, `types` (keys
of `PROJECT_TYPES`), `area`, `zip`, `finished`, `weeks`, `range`, `size`, `summary`, `scope`, `plants`, `quote` and
two drawings, `before` and `after`:

```js
{
  id: 'kirkwood-steps', title: 'Granite steps and a shade bed', types: ['walls', 'planting'],
  area: 'Kirkwood', zip: '27408', finished: 'May 2026', weeks: 2, range: '$9,000–$12,000',
  size: '6 steps, 300 sq ft of beds', summary: 'A steep side path became six granite steps…',
  scope: ['Steps set on compacted stone', 'Shade bed planted'], plants: ['Hosta', 'Autumn fern'],
  quote: { text: 'We use the side gate every day now.', by: 'The Example family' },
  before: [['lawn', 'M0 0H400V280H0Z'], ['house', 40, 8, 320, 84], ['label', 200, 270, 'Existing: steep path']],
  after: [['lawn', 'M0 0H400V280H0Z'], ['house', 40, 8, 320, 84], ['steps', 180, 100, 40, 80, 6], ['label', 200, 270, 'New: granite steps']]
}
```

Drawings are lists of shapes on a 400 × 280 sheet, drawn by `planArt()`. The shapes are listed in the comment
above `PROJECTS`: the house, area fills (`lawn`, `bare`, `bed`, `straw`, `meadow`, `drive`, `gravel`, `flag`,
`brick`, `paver`, `bluestone`), lines (`wall`, `fence`, `drain`, `pipe`, `creek`, `stones`), `water`, `steps`, plant
symbols (`tree`, `ever`, `shrub`, `peren`, `grass`), `light`, `head` (sprinkler), `fire` and `label`. The text of the
`label` shapes also becomes the drawing's accessible name in the dialog. The home page shows the projects named in
`data-featured-projects` on `index.html`.

### Images and artwork

There are no photos. All artwork is SVG drawn for the template:

- The home hero planting plan, the company yard plan (`about.html`), the lawn on `lawn-plans.html`, the street map
  on `contact.html` and the 404 drawing are inline SVG in those pages.
- The eight service drawings on `services.html` and the eight crew portraits are inline SVG.
- Season drawings are in `SEASON_ART`, project plans come from `PROJECTS` through `planArt()`, and the route map is
  inline on `service-area.html`.

To use photos instead, keep the aspect ratios: service drawings are 320 × 200 (8:5), project plans 400 × 280
(10:7), the hero plan 560 × 400 (7:5) and portraits square. The social image is `assets/img/og-image.png`
(1200 × 630), made from `assets/img/og-image.svg`; the favicon is `assets/img/favicon.svg`.

### Navigation, header and footer

The header and footer are repeated in every page. To add a page, copy an existing page, change its `<title>`,
description and Open Graph tags, and add the link to the main menu (`<nav aria-label="Main">`), the mobile menu
(`<div id="mobile-menu">`) and, if you like, the footer, in every page. Mark the current page's links with
`aria-current="page"`.

## Features

### Open-now status and closures

Every page shows the office status in the top bar and footer (`[data-status]`): "Office open until 5:30pm today"
or, when closed, when it opens next ("Office closed · opens Monday at 7am", "Closed for Thanksgiving · opens
Monday at 7am"). It reads `HOURS` in `TIME_ZONE`. On `contact.html`, today's row in the hours table is marked
(`[data-hours-day]`) and `[data-closures]` lists the next four closed days.

Closed days come from `closedDays(year)`, worked out for any year: New Year's Day, Memorial Day, Independence Day,
Labor Day, Thanksgiving and the day after, Christmas Eve and Christmas Day. A holiday on a Saturday closes that day
and the Friday before, since the office opens on Saturdays, and one on a Sunday on the Monday after; Christmas Eve is
only taken when it falls on a weekday. Remove an id from `CLOSED_HOLIDAYS` to work that day, and add one-off closures
to `EXTRA_CLOSED`:

```js
const EXTRA_CLOSED = [{ date: '2027-03-12', label: 'Crew training day' }];
```

Update the closing sentence under "Coming closures" on `contact.html` if you change the holidays.

### This season's work

Blocks marked `[data-season]` (home page and lawn plans page) show the current season from `SEASONS`: its name,
months, what the crews are doing, tasks, a booking line and a button, plus what comes next and when. Seasons start
on fixed dates (`start: 'MM-DD'`) and repeat every year: spring cleanup from February 1, mowing and mulch from April
1, summer heat from July 1, aeration from September 1, leaf season from October 21 and the dormant season from
December 1.

In the booking line, `{y:M}` is replaced with the year of the next month `M` from today, so "Now booking spring
cleanups for late February and March {y:3}" always names a March that is still ahead (in December 2026 it reads
2027). The HTML holds the text for the day the template was built; the script replaces it on load.

### Lawn plan pricer

The form `[data-plan-form]` on `lawn-plans.html` has a lawn size slider (`name="lot"`, 2,000 to 43,500 square feet
in steps of 500), a frequency (`freq`: `weekly` or `biweekly`) and add-ons (`add`: `edge`, `fert`, `leaf`,
`aerate`). The price per visit comes from the `LOT_TIERS` row for that lawn size, plus $6 for hard edging. The year
is the mowing visits (34 weekly or 18 every other week, from `VISITS`) times the price per visit, plus each add-on
(`fert` six rounds, `leaf` five visits, `aerate` once, at that tier's price). The month is the year divided by
`PAYMENTS_PER_YEAR` (12), rounded to the dollar.

| Choice | Per visit | Per month | Per year |
|--------|-----------|-----------|----------|
| 8,000 sq ft, weekly | $50 | $142 | $1,700 |
| 8,000 sq ft, weekly, edging and fertilization | $56 | $186 | $2,234 |
| 20,000 sq ft, weekly, edging and fertilization | $78 | $260 | $3,120 |

The lawn on the drawing grows with the slider. "Get this plan in an estimate" opens `estimate.html` with
`service=mowing` and the matching lot size. Choices are saved (see [Saved data](#saved-data-localstorage)) and
written to the address, so a plan can be shared: `lawn-plans.html?lot=12000&freq=biweekly&add=fert,leaf`.

### Plan calendar

`[data-plan-calendar]` on `lawn-plans.html` shows twelve months with a bar for the mowing visits of the chosen
frequency and a mark for each chosen add-on in the months it happens (`ADDONS[id].months`). The current month is
highlighted and has `aria-current="date"`; each month has a screen-reader sentence with its visits and add-ons.

### Service area and ZIP lookup

Every `[data-zip-form]` (home page and `service-area.html`) checks a five-digit ZIP code and answers in
`[data-zip-result]` (a polite live region):

- On a route (`SERVICE_AREA`): "Yes, we're in 27408 every Monday", the neighborhoods and the next crew day. When
  the office is closed on that day, the visit moves to the next business day.
- Projects only (`PROJECT_ONLY_AREA`): "For projects, yes", with a link to plan a project.
- Anywhere else: "Not yet in 28202", with the office number.

The tile for a ZIP code found on a route is highlighted on the route map (`[data-map-zip]`) and in the list. The ZIP
list (`[data-area-list]`) and project-only list are built from the data. The last ZIP code checked is remembered
and filled in on the next visit and in the estimate builder; `service-area.html?zip=27410` checks a ZIP code on
load. The map is a schematic: its tiles are inline SVG on `service-area.html`, so update them if you change the
routes.

### Estimate builder

`estimate.html` has a four-step form (`[data-estimate]`):

1. **Property**: ZIP code (checked against the service area as you type), street address, lot size (`LOT_SIZES`)
   and property type.
2. **Services**: any of the eight `ESTIMATE_SERVICES`. For a project-only ZIP code, services that need a weekly
   route are switched off.
3. **Timing**: the start date and the walk-through time.
4. **Contact**: name, email, a US phone number, the best way to reach you and notes.

**Next** validates the current step and moves focus to the next step's heading; **Back** goes back without
checking. The summary beside the form shows the property, each service's range and a ballpark for one-time work:
each range is the service's `from`/`to` times the lot size's `factor` (when `scales` is true), rounded to $10.
Per-visit services (with a `unit`) are listed but not added to the ballpark, and the design/build service shows
"Priced at the walk-through". A spring cleanup and mulch on a lot under ¼ acre gives **$600–$1,050**.

**Start dates** follow a rule, not a list: count `START_LEAD_DAYS` (5) business days from today (weekdays that
aren't closed days), then offer the first `START_WEEKDAY` (Monday) on or after that day and the next
`START_OPTIONS - 1` Mondays, skipping closed Mondays, plus "I'm flexible". On Sunday, December 13, 2026 the choices
are December 21, December 28, January 4 and January 11. The earliest date also appears in the page introduction
(`[data-earliest-start]`).

`?zip=27408`, `?lot=small` and `?service=cleanup` (or several services, comma-separated) prefill the form.

**Draft:** every change is saved on the device after a short pause ("Draft saved at 3:42pm. It stays on this device
until you send it."). On the next visit a banner offers **Restore my draft** (fills every field and returns to the
saved step) or **Start over** (deletes it). Typing into the fresh form instead starts a new draft.

**Sending:** after the last step is valid, the form is replaced with "Thanks, Sam. Your estimate is on our list."
with a reference like `BL-7K2Q` and what happens next: when the office will call, text or email (the next business
day), the walk-through, the written estimate and the start date. The draft is deleted.

### Projects

`projects.html` builds the cards from `PROJECTS`. The filter buttons (`[data-project-filter]`, `aria-pressed`) show
the count per type from `PROJECT_TYPES`; the choice goes in the address (`projects.html?type=drainage`).
**See before and after** opens a `<dialog>` with the two plans, the scope, plants, size, time on site, price
range and the client's words, plus **Previous** and **Next** within the current filter. The address gets
`#<project-id>`, so `projects.html#oak-ridge-lighting` opens that project directly. Escape, the close button or a
click outside closes it, and focus returns to the button that opened it.

### Seasonal guide

On `guide.html`, the current month's card (`[data-month-card]`) is highlighted with a "This month" tag, the year
wheel marks the month (`[data-wheel-month]`) and names it in the center, and **Jump to this month** links to it.
The month tips are text in the page. The FAQ uses `<details>` elements; the topic buttons (`[data-faq-filter]`) show
one topic's questions and announce the count.

### Back to top

A round button appears after you scroll about one screen. It respects reduced motion and moves focus to the main
content. It is the separate block at the end of `main.js`; delete that block and the `.back-to-top` styles to
remove it.

### Previewing another date

Add `?now=YYYY-MM-DDTHH:MM` (Eastern time) to any page to see it at another date and time: seasons, office status,
closures, crew days, start dates and the current month all follow it, for example
`estimate.html?now=2027-12-15T10:00`.

## Forms

| Form | Where | Validates |
|------|-------|-----------|
| ZIP check | `index.html`, `service-area.html` | Five digits |
| Estimate builder | `estimate.html` | ZIP in the service area, address, lot size, at least one service, start date, walk-through time, name, email, US phone, contact method |
| Contact | `contact.html` | Name, email, optional US phone, a message of 10 characters or more |

Errors are shown under each field (`[data-error]`), the field gets `aria-invalid="true"` and focus moves to the
first problem. **The demo forms don't send anything** until you connect them. Connect them in `main.js` where the
comment says so, and show the confirmation only when your service answers OK. With [Formspree](https://formspree.io):

```js
fetch('https://formspree.io/f/your-id', {
  method: 'POST',
  body: new FormData(form),
  headers: { Accept: 'application/json' }
}).then((r) => { if (r.ok) showSuccess(); else showError(); });
```

For the estimate builder, put this in the `submit` handler of section 10 before the confirmation is built (the
fields are named `zip`, `address`, `lot`, `property`, `services`, `start`, `walk`, `name`, `email`, `phone`,
`contact` and `notes`). For the contact form, do the same in section 13 (`name`, `email`, `phone`, `topic`,
`message`). `contact.html?topic=billing` preselects the topic.

## Saved data (localStorage)

| Key | Shape | Written by | Validated on read |
|-----|-------|-----------|-------------------|
| `mulch:plan` | `{ "lot": 8000, "freq": "weekly", "add": ["edge"] }` | Lawn plan pricer | `lot` rounded to the step and clamped to the slider range; `freq` and each `add` must be keys of `FREQUENCIES` and `ADDONS` |
| `mulch:estimate-draft` | `{ "v": 1, "at": "<ISO time>", "step": 2, "f": { "zip": "27408", "services": ["cleanup"], … } }` | Estimate builder | Version 1 only, a valid time, step 1–4, text fields cut to 500 characters, services, lot, walk time and contact method must be known keys, start must be one of today's choices |
| `mulch:zip` | `"27408"` | ZIP checks | Five digits |

All access goes through one `safeStorage` object: when the browser blocks storage (a sandboxed frame, strict
privacy settings) or it is full, values are kept in memory for the page view, so the features still work. To reset,
clear the site's data in the browser, or run `localStorage.removeItem('mulch:estimate-draft')` in the console.

## SEO and sharing

Each page has its own `<title>`, meta description, Open Graph tags, `theme-color` and favicon in its `<head>`.
`og:image` points at `assets/img/og-image.png` with a relative path; social sites need an absolute URL, so change
it on every page once you know your domain:

```html
<meta property="og:image" content="https://www.example.com/assets/img/og-image.png">
```

Consider adding a `sitemap.xml`, a `robots.txt` and `LocalBusiness` structured data (JSON-LD) with your real
address, phone and hours.

## Accessibility

- Skip link, landmarks, one `<h1>` per page and a logical heading order.
- The mobile menu sets `aria-expanded`, closes with Escape and returns focus to its button.
- Visible focus outlines in the brand colors; text and buttons meet WCAG AA contrast.
- Choice cards are real radio buttons and checkboxes inside labels; filter buttons use `aria-pressed`.
- Results that change (ZIP answers, plan prices, the estimate ballpark, counts) are in polite live regions.
- The project dialog is a native `<dialog>` opened with `showModal()`, so focus stays inside it.
- Each SVG drawing has a title or `aria-label`, or is hidden when it's decoration.
- Scroll reveals and smooth scrolling are off when the visitor prefers reduced motion.

When you edit, keep one `<h1>` per page, give every new field a `<label>`, and keep `aria-describedby` ids pointing
at elements that exist.

## Building and deploying

The compiled CSS is included. To rebuild it after changing `src/input.css` or using new Tailwind classes (Node.js 24):

```sh
npm install
npm run build    # writes assets/css/style.css
npm run watch    # rebuilds on every change
```

To publish, upload the folder (without `node_modules`) to any static host: Netlify Drop, GitHub Pages, Cloudflare
Pages or your own server. There is nothing to build on the host.

## Troubleshooting

| Problem | Fix |
|---------|-----|
| A new Tailwind class has no effect | Rebuild the CSS with `npm run build`. Classes only written inside JavaScript strings must appear whole in `main.js`. |
| The season, start dates or "this month" look wrong | They use Greensboro time (`TIME_ZONE`). Check with `?now=`, and change `TIME_ZONE` for another city. |
| The estimate banner keeps offering an old draft | Click **Start over**, or remove `mulch:estimate-draft` from localStorage. |
| A ZIP code answers "Not yet" | Add it to `SERVICE_AREA` (with a crew day) or `PROJECT_ONLY_AREA`, and add a tile to the route map. |
| Prices on the services page don't match the estimate | Prices are in `ESTIMATE_SERVICES` and `LOT_TIERS` and also as text in the pages; update both. |
| Forms show the confirmation but nothing arrives | They aren't connected yet. See [Forms](#forms). |
| A shared link shows no image | Set an absolute `og:image` URL. |

## License

MIT. The code and all included artwork are free for personal and commercial use. See `LICENSE.txt`.

Rokkitt and Mukta are licensed under the SIL Open Font License and served by Google Fonts.

Bramlett & Sons Landscape, its crew, clients, reviews and projects are fictional. Any resemblance to real people or
businesses is a coincidence.
