# Cairnly documentation

## Overview

Cairnly is a multi-page marketing website for a CRM and sales pipeline app made for small sales teams: 5 to 50
sellers at agencies, B2B service firms, local distributors, manufacturers and field service companies. The
fictional Cairnly, Inc. is based in Syracuse, New York, and works in Eastern time. The site is plain HTML5 with
Tailwind CSS v4 and vanilla JavaScript, with no dependencies and no build step needed to view it. This guide covers
version 1.0.0. The template page, with a link to the live demo, is at
[freeframe.dev/templates/cairnly](https://freeframe.dev/templates/cairnly).

The look is modern and bright: soft mint, sky, iris and peach gradients on a cool off-white page, rounded cards,
crisp product mockups drawn in SVG, drawn avatars and logos, and a dark navy panel for contrast. Headings and
numbers are set in Parkinsans and body text in Heebo.

## Quick start

1. Unzip the download.
2. Open `index.html` in a browser, or serve the folder (any static server works):

   ```sh
   python3 -m http.server 8080
   ```

   Then visit `http://localhost:8080`.
3. Edit the HTML pages and `assets/js/data.js`, then reload.

Requirements: a modern browser. Google Fonts load from the internet. Node 24 is needed only to rebuild the CSS
after adding Tailwind classes (see [Building and deploying](#building-and-deploying)).

## Pages

| File | Purpose | Notable sections and features |
|------|---------|-------------------------------|
| `index.html` | Home | Hero with the live pipeline board, customer logos, five tools, forecast teaser, a customer quote, numbers, integration tiles, call to action |
| `product.html` | Product tour | Pipeline, contacts and companies, email and calls, automations and reports, each with a drawn mockup; the forecast and quota calculator (`#forecast`) |
| `pricing.html` | Pricing | Monthly / yearly switch, three per-seat plans, seat estimator with volume pricing, comparison table (`#compare`), FAQ (`#faq`) |
| `customers.html` | Customer stories | Featured story, industry filter with counts, ten stories with drawn logos, avatars and before-and-after numbers, survey results |
| `integrations.html` | Integrations directory | Search, category filters with counts, 23 integrations with drawn app marks, detail dialog, API and webhooks panel |
| `resources.html` | Resources | The Small-Team Sales Playbook (seven chapters), a library of 12 resources with a type filter, the Monday note signup |
| `company.html` | Company | Story, office drawing, four values, team of eight, timeline, open roles, address and support hours note |
| `demo.html` | Book a demo | Slot picker in Eastern time, validated form, success panel with a `CL-1234` style reference |
| `404.html` | Not found | A tipped-over cairn and links back to the main pages |

## Project structure

```text
cairnly/
  index.html, product.html, pricing.html, customers.html, integrations.html,
  resources.html, company.html, demo.html, 404.html
  assets/
    css/style.css      compiled Tailwind CSS (generated; do not edit by hand)
    js/data.js         content and settings: stages, sample deals, plans, stories, integrations, resources, people
    js/main.js         all interactions, in 15 numbered sections
    img/favicon.svg    the logo mark
    img/og-image.svg   social image source (1200×630)
    img/og-image.png   social image used by og:image
  src/input.css        Tailwind source: color tokens, fonts, gradients and the component layer
  package.json         npm scripts to rebuild the CSS
  README.md            short introduction
  DOCS.md              this guide
  CHANGELOG.md         version history
```

## Customizing

### Brand and colors

Colors are tokens in the `@theme` block at the top of `src/input.css`, so each one is also a Tailwind class
(`bg-mist`, `text-muted`, `ring-line`, `bg-mint-soft`):

| Token | Value | Used for |
|-------|-------|----------|
| `--color-mist` / `--color-cloud` | `#f6f7fb` / `#eceff7` | Page background / track and chip backgrounds |
| `--color-card` | `#ffffff` | Cards, inputs and table rows |
| `--color-ink`, `--color-ink-soft`, `--color-muted` | `#131a33`, `#424a66`, `#5a6280` | Text: headings and body, secondary, captions; `ink` is also the dark panel and selected buttons |
| `--color-line` / `--color-line-strong` | `#e2e6f0` / `#8a92aa` | Hairlines and card rings / input borders |
| `--color-mint`, `--color-mint-deep`, `--color-mint-soft` | `#2dd4bf`, `#0b7a6e`, `#d9f7f1` | Gradient start, the accent text color, tinted chips |
| `--color-sky`, `--color-iris`, `--color-peach` (with `-deep` and `-soft`) | `#38bdf8`, `#7c6cf6`, `#ff9b7d` | The other gradient stops, stage colors and drawings |
| `--color-cobalt` | `#2f55d4` | Links and focus outlines |
| `--color-sun`, `--color-emerald` | `#ffc857`, `#10b981` | Drawings and the support status dot |

The gradients are defined once in the same file: the `bg-grad` utility (115°, mint → sky → iris → peach) for
badges and highlight cards, `.btn-grad` (deep mint → cobalt → iris) for primary buttons, and `.grad-text` for the
colored words in each `<h1>`. To change the brand, edit the stops there and the matching tokens, for example:

```css
.btn-grad { background-image: linear-gradient(110deg, #9a3412 0%, #c2410c 55%, #be185d 100%); }
```

Button text on `.btn-grad` is white, so keep its stops dark. The logo mark in each page header and footer,
`favicon.svg`, `og-image.svg`, the stage colors in `STAGES` and the drawings use hex values directly; change them
too. The component classes (`.btn-grad`, `.btn-ink`, `.btn-ghost`, `.card`, `.eyebrow`, `.chip`, `.filter-btn`,
`.seg`, `.deal-card`, `.slot`, `.day-btn` and the rest) are in the `@layer components` block.

### Typography

Headings, prices and big numbers use **Parkinsans**; body text, labels and buttons use **Heebo**. They load from
Google Fonts with a `<link>` in each page's `<head>`:

```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;600;700&amp;family=Parkinsans:wght@500;600;700;800&amp;display=swap" />
```

The families are set as `--font-display` and `--font-sans` in `src/input.css`. To swap fonts, change the link on
every page and those two variables, then rebuild the CSS.

### Content

Page text is in the HTML files. Everything interactive reads from `assets/js/data.js`, which sets one object,
`window.CAIRNLY`. The main structures:

| Constant | What it holds |
|----------|---------------|
| `COMPANY` | Name, `timeZone` (`America/New_York`), phone, email and `supportHours` (`08:00` to `18:00`, Eastern) |
| `CLOSED_DAYS`, `TRIAL_DAYS` | Extra closed days (`'YYYY-MM-DD'`); free trial length (14 days) |
| `STAGES` | The six board stages in order, with `prob` (Lead 0.1, Qualified 0.25, Proposal 0.5, Negotiation 0.75, Won 1, Lost 0), `open` and a color |
| `BOARD` | The sample team name and limits: `maxDeals` 24, `maxValue` $5,000,000, `maxCloseDays` 365 |
| `OWNERS`, `SAMPLE_DEALS` | Deal owners with initials and colors; the 13 sample deals, with close dates relative to today |
| `FORECAST_DEFAULTS`, `FORECAST_LIMITS`, `FORECAST_MONTHS`, `SELLING_WEEKS` | The calculator's example team, allowed ranges, the three-month breakdown and the weekly pace divisor |
| `PLANS`, `SEAT_TIERS`, `MAX_SEATS`, `DEFAULT_ESTIMATE` | Per-seat prices, volume discounts, the 50-seat estimator limit and the default estimate (Team, 12 seats, yearly) |
| `PEOPLE` | Customers and team: name and avatar settings (`skin`, `hair`, `style`, `top`, `bg`, `glasses`) |
| `LOGOS` | Customer logo marks, inner SVG for a 40×40 box |
| `INDUSTRIES`, `INDUSTRY_PHRASES`, `STORIES` | Story filters, how the count names each industry, the ten stories (two per industry) |
| `INT_CATEGORIES`, `INTEGRATIONS` | Seven categories and the 23 integrations with blurb, direction, setup time, plans, what syncs and a drawn mark |
| `RESOURCE_TYPES`, `RESOURCES`, `NOTE_WEEKDAY` | Resource types, the 12 resources (fixed past dates) and the Monday note's weekday |
| `DEMO_DAYS`, `DEMO_TIMES`, `DEMO_LENGTH_MIN`, `TEAM_SIZES`, `CRM_TODAY` | The demo slot picker and the demo form's menus |

Example: add an integration. Give it a unique `id`, a `category` from `INT_CATEGORIES` and a mark drawn for a
40×40 box:

```js
{ id: 'mapwise', name: 'Mapwise Routes', category: 'data', bg: '#0b6aa8', direction: 'Into Cairnly', setup: '5 minutes', plans: 'Growth',
  blurb: 'Plan a day of visits from a Cairnly view and log each stop as an activity.',
  syncs: ['Visit routes from saved views', 'Check-ins logged as activities'],
  mark: '<circle cx="20" cy="17" r="8" fill="#fff"/><path d="M20 33l-7-11h14z" fill="#fff"/>' }
```

Search, the category counts and the detail dialog pick it up automatically. The home page tiles and the "See all
23 integrations" button are HTML; update them by hand.

Example: change the sample board. Each deal in `SAMPLE_DEALS` has a `close` rule instead of a date, so the demo never
goes stale: `{ month: 0, at: 0.35 }` means 35% of the way from today to the end of this month, `{ month: 1, day: 14 }`
means the 14th of next month, and `{ days: -12 }` means 12 days ago (for won and lost deals).

The plan cards, comparison table and FAQ on `pricing.html` are HTML. If you change a price in `PLANS`, update the
cards' starting prices and the last two rows of the comparison table to match. The numbers in the static HTML
(the board totals, the forecast example on the home page) are what the scripts show on first load; they are
replaced as soon as JavaScript runs.

### Images and artwork

All artwork is inline SVG drawn for this template: the product mockups, the customer logos in `LOGOS`, the
integration marks in `INTEGRATIONS`, the avatars (drawn by `avatarSvg` in `main.js` from `PEOPLE`), the resource
covers (`COVERS` in `main.js`, 160×100), the Syracuse office, the integrations hub and the 404 cairn. There are no
photos. Elements with `data-avatar="<person id>"`, `data-logo="<logo id>"` or `data-tile="<integration id>"` are
filled in by `initArt`. If you use photos instead, keep avatars square (shown in a circle) and covers at about 8:5.

The social image is `assets/img/og-image.png` (1200×630), rendered from `og-image.svg`. After editing the SVG,
regenerate the PNG with any SVG renderer. The favicon is `assets/img/favicon.svg`.

### Navigation, header and footer

The header and footer are repeated in every HTML page. To add a page, copy an existing one, change its `<title>`,
description, Open Graph tags, `data-page` on `<body>` and `<main>` content, and add a link to the desktop menu
(`nav[aria-label="Main"]`), the mobile menu (`#mobile-menu`) and the footer in every page. Mark the current page
with `aria-current="page"` on its menu links. The site is light only.

## Features

### Pipeline board

`index.html`, section 6 of `main.js` (`initBoard`, `boardTotals`, `boardFrom`). The board shows the sample team,
Keelson Payroll Partners, with 13 deals: 3 in Lead, 3 in Qualified, 2 in Proposal, 2 in Negotiation, 2 Won and 1
Lost.

- **Moving deals:** every card has a back arrow, a stage menu and a forward arrow. The arrows are labeled for
  screen readers ("Move Payroll and tip pooling to Negotiation", "Move … back to Qualified"), focus stays on the
  button you pressed, and the move is announced with the new weighted forecast. Lost moves back to Negotiation;
  Won and Lost have no forward step. Dragging is not needed for anything.
- **Close dates:** moving an open deal to Won or Lost closes it today. Reopening a deal whose date has passed gives
  it a close date 14 days out (`REOPEN_DAYS`). An open deal with a past date reads "Overdue · Dec 3" in orange.
- **Adding:** "Add a deal" opens a form with Deal name, Company, Value ($), Expected close and Stage. The value
  takes whole dollars from $1 to $5,000,000 (`$5,000` and `5000` both work), and the date must be from today to
  365 days out. "Add to pipeline" adds the deal with the owner "You"; "Cancel" closes the form. The board holds
  up to 24 deals.
- **Removing:** the × on each card removes it.
- **Reset sample data** restores the 13 sample deals and clears the saved board.

The totals above the board:

```text
Open pipeline       = sum of deals in Lead, Qualified, Proposal and Negotiation
Weighted forecast   = sum of open deal value × stage probability (10%, 25%, 50%, 75%), rounded to the dollar
Closing by <date>   = open deals with a close date from today to the last day of this month
Won                 = sum of deals in Won
```

With the sample data the board reads: Open pipeline **$104,400** (10 open deals), Weighted forecast **$41,465**,
Closing by December 31 **$30,800** (3 deals) and Won **$15,400** (2 deals won) on any day in December 2026.
Stage totals: Lead $21,400, Qualified $33,300, Proposal $25,100, Negotiation $24,600, Won $15,400, Lost $8,600.
Moving Quarry Hill Brewing ($6,200) from Proposal to Negotiation makes Negotiation "3 deals", $30,800, and the
weighted forecast **$43,015**. The weighted bar under the forecast shows each open stage's share in its color.

The board is saved as `cairnly:board`. Sample deals get their close dates from today (see `SAMPLE_DEALS`); a saved
board keeps real dates.

### Forecast and quota calculator

`product.html#forecast`, section 7 (`forecastPlan`, `initForecast`). Inputs, with − and + buttons for the first
three: sales reps (1 to 200), monthly quota per rep ($1,000 to $5,000,000), average deal size ($100 to
$5,000,000), win rate (1% to 100%) and sales cycle (1 to 365 days).

```text
Team number   = reps × quota
Deals         = team number ÷ average deal, rounded up
Opportunities = deals ÷ win rate, rounded up
Coverage      = 1 ÷ win rate
Pipeline      = team number × coverage
```

The breakdown lists three months, starting with the first month that begins at least one sales cycle after today
(a month you can still fill from scratch). "In the pipeline by" is the start of that month minus the cycle, moved
back to a business day; "Selling days" counts weekdays in the month that aren't federal holidays.

| Reps / quota / deal / win / cycle | Result on Sunday, December 6, 2026 |
|-----------------------------------|-------------------------------------|
| 8 / $30,000 / $6,000 / 25% / 45 (default) | $240,000, 40 deals, 160 opportunities, 4.0×, $960,000; February 2027 (by Fri, Dec 18, 19 selling days), March (Fri, Jan 15, 23), April (Fri, Feb 12, 22; Monday, February 15 is Washington's Birthday) |
| 3 / $20,000 / $4,000 / 20% / 30 | $60,000, 15 deals, 75 opportunities, 5.0×, $300,000; "Price 3 seats on Starter" |
| Default with a 10% win rate | 400 opportunities, 10.0×, $2,400,000; third step about tightening Qualified |
| Default with a 120-day cycle | Starts with May 2027, in the pipeline by Thu, Dec 31 (New Year's Day is a holiday) |
| Default with 60 reps | "Talk to us about 60 seats", linking to `demo.html?seats=60` |

The recommended plan has three steps: the opportunities to add (per rep and per week), the pipeline to carry, and
a third step that depends on what stands out (a win rate under 15%, more than 10 deals per rep, a cycle over 90
days, or "These numbers are in a healthy range for a small team."). The pricing link picks Starter for up to 3
reps, Team up to 25 and Growth above that, as `pricing.html?plan=<id>&seats=<reps>`. "Reset to the example team"
restores the defaults. A value out of range is marked invalid with its range ("Enter a whole number from 1 to
200.") and the results keep the last good value.

### Pricing and seat estimator

`pricing.html`, section 8 (`seatBands`, `seatTotal`, `loadEstimate`, `initPricing`). Prices are per seat per month
in `PLANS`: Starter $20 monthly or $15 billed yearly (up to 10 seats), Team $40 or $30, Growth $60 or $45. Volume
pricing in `SEAT_TIERS` applies to every plan: seats 1–10 at the plan price, seats 11–25 10% off, seats 26–50 20%
off. The billing switch ("Monthly" / "Yearly") changes the cards and the estimate. The trial line shows today plus
`TRIAL_DAYS` (14): on Sunday, December 6, 2026 it reads "Sunday, December 20".

| Plan / seats | Billing | Estimate |
|--------------|---------|----------|
| Team / 12 (default) | Yearly | $354 a month: 10 × $30 + 2 × $27; $4,248 billed yearly, $29.50 a seat on average, saves $1,416 a year |
| Team / 12 | Monthly | $472 a month, $5,664 a year |
| Starter / 5 | Yearly | $75 a month, $900 billed yearly |
| Starter / 12 | Any | Switches to Team: "Starter covers up to 10 seats, so this estimate uses Team." |
| Growth / 30 | Yearly | $1,237.50 a month: 10 × $45 + 15 × $40.50 + 5 × $36 |
| Team / 50 | Yearly | $1,305 a month, $26.10 a seat on average |
| Any / 51 to 200 | Any | "Custom", with a note that volume pricing is quoted for the whole company |

Seats can be typed (1 to 200) or changed with − and +. The estimate is saved (`cairnly:seats`). URL parameters
override it: `?billing=monthly|yearly`, `?plan=starter|team|growth` and `?seats=1–200`, so the forecast
calculator can link here. After a change the page keeps only `billing=monthly` in the address bar. "Book a demo
with this estimate" links to `demo.html?plan=<id>&seats=<n>`. The FAQ uses native `<details>` elements.

### Customer stories

`customers.html`, section 9 (`initStories`). Industry buttons filter `STORIES`; the URL keeps the choice as
`?industry=` (a key of `INDUSTRIES`: `agency`, `services`, `distribution`, `manufacturing`, `field`). Each industry
has 2 of the 10 stories, and the count reads "All 10 stories" or, for example, "2 stories from field service
companies". Unknown values show all stories. Each story's before-and-after bars are drawn from its `metrics`.

### Integrations directory

`integrations.html`, section 10 (`initIntegrations`). Search matches the name, description, category and what
syncs; every word must match. The category buttons are drawn by the script into `[data-int-cats]` with counts that
follow the search: All 23, Email and calendar 4, Calling and video 3, Accounting and billing 3, Marketing and
forms 3, Documents and e-signature 3, Chat and support 2, Data and automation 5. The count line reads, for
example, "4 integrations in Email and calendar" or "1 integration matching “invoice”". The URL keeps `?category=`
and `?q=` (up to 60 characters). When nothing matches, "Clear search and filters" resets both.

Each card opens a native `<dialog>` with the mark, category, description, sync direction, setup time, plans and
what syncs. "Close", the × button, Escape or a click on the backdrop closes it and returns focus to the card.

### Resources and the Monday note

`resources.html`, section 11 (`initResources`) and section 13 (`initNote`). Type buttons (All 12, Guides 4,
Templates 3, Checklists 3, Recorded talks 2) keep the choice as `?type=`, and the count reads "12 resources", "4
guides" or "2 recorded talks". Each card has a "What’s inside" disclosure. Resources keep their real past dates.
The Monday note goes out every Monday (`NOTE_WEEKDAY`); the page names the next one strictly after today
(`nextNoteDay`): "Monday, December 7" on Sunday, December 6, 2026 and "Monday, December 14" on Monday, December 7.

### Support hours note

`company.html` and `demo.html`, section 12 (`initSupportStatus`). Using `COMPANY.supportHours` and Eastern time,
it reads "Support is open now, until 6:00 p.m. Eastern." on business days from 8:00 a.m. to 6:00 p.m., and
otherwise "Support opens today/tomorrow/Monday at 8:00 a.m. Eastern.", skipping weekends, federal holidays and
`CLOSED_DAYS`. The dot beside it is green when open and yellow when closed.

### Demo slot picker

`demo.html`, section 14 (`demoDays`, `initDemo`). Days are the next `DEMO_DAYS` (5) business days strictly after
today in Eastern time: never today, never a Saturday or Sunday, a US federal holiday or a date in `CLOSED_DAYS`.
Each day offers `DEMO_TIMES` (9:00, 10:00 and 11:00 a.m., 1:00, 2:00, 3:00 and 4:00 p.m. Eastern). Some times show
as taken by a fixed pattern per date (`slotTaken`), and every day keeps at least three open; on Monday, December 7,
2026 the 10:00 a.m. and 1:00 p.m. slots are taken. A note above the days says times are Eastern and, when the
visitor's zone is different, gives the first time in their zone ("9:00 a.m. Eastern is 8:00 a.m. your time
(CST).").

Examples: on Sunday, December 6, 2026 the days are Monday, December 7 to Friday, December 11. On Wednesday,
December 23, 2026 they are December 24, 28, 29, 30 and 31 (Christmas Day is skipped). On Thursday, December 31,
2026 they start on Monday, January 4, 2027, because New Year's Day falls on a Friday.

Day and time buttons use `aria-pressed`; each day button tells screen readers how many times are open, and picking
a time is announced.

### Menu, header and motion

The mobile menu button toggles `#mobile-menu` (`aria-expanded`, Escape closes). The header gets a shadow once the
page scrolls. Sections with `reveal` fade in once as they scroll into view; with reduced motion they show
immediately, and the board's highlight after a move is skipped.

### Keeping the demo current

Nothing dated goes stale. Everything "upcoming" is computed from today in Eastern time (`COMPANY.timeZone`):

| Content | Rule | Switch |
|---------|------|--------|
| Sample close dates | Relative to today and this month | `SAMPLE_DEALS` |
| Closing this month | Open deals closing from today to the end of the month | `boardTotals` |
| Forecast months | First month at least one sales cycle away, then the next two | `FORECAST_MONTHS` |
| Demo days | Next 5 business days after today | `DEMO_DAYS`, `DEMO_TIMES`, `CLOSED_DAYS` |
| Trial end date | Today plus 14 days | `TRIAL_DAYS` |
| Next Monday note | Next Monday after today | `NOTE_WEEKDAY` |
| Support note | Open now, or the next business day's opening time | `COMPANY.supportHours` |
| Copyright year | Today | `[data-year]` |

Federal holidays are worked out for any year by rule (`federalHolidays` in section 3): New Year's Day, Martin
Luther King Jr. Day, Washington's Birthday, Memorial Day, Juneteenth, Independence Day, Labor Day, Columbus Day,
Veterans Day, Thanksgiving and Christmas Day. A holiday on a Saturday is observed the Friday before, one on a
Sunday the Monday after. Add office closures as `'YYYY-MM-DD'` strings in `CLOSED_DAYS`.

Resources, the playbook date, the company timeline and the stories' "On Cairnly since" years keep their fixed past
dates. For reviews and screenshots, `?now=YYYY-MM-DDTHH:MM` (read as Eastern time) pretends it is another moment,
for example `demo.html?now=2026-12-23T10:00`; turn it off with `ALLOW_NOW_PARAM = false` at the top of `main.js`.

## Forms

All forms validate in the browser with inline messages linked by `aria-describedby`, focus the first problem and
then show a success state. A message clears as soon as the field is fixed. No form sends anything until you connect
it, and the success panels don't claim an email was sent.

| Form | Page | Checks | Success |
|------|------|--------|---------|
| Demo request (`data-demo-form`) | `demo.html` | A day and time, first and last name, email format, company, people who sell, where deals live today | "Thanks, {first name}. Your demo request is in.", the time in Eastern, a reference like `CL-4821`, the email and the team size |
| Monday note (`data-note-form`) | `resources.html` | Email format | "You’re on the list." with the next note's date |
| Add a deal (`data-deal-form`) | `index.html` | Name, company, whole-dollar value, close date in range | The deal appears on the board (nothing is sent) |

`demo.html` reads `?plan=starter|team|growth` and `?seats=` from the pricing page or the calculator, shows "We’ll
tailor the demo to the Growth plan, 30 seats." and preselects the matching team size. Phone and the message (up to
600 characters, counted) are optional.

To connect a form service such as Formspree, add the request inside `setupForm` in `main.js` (section 13, "Form
helper"), where it calls `onSuccess`, and show the success state only when the service answers OK:

```js
fetch('https://formspree.io/f/your-id', { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
  .then(function (r) { if (r.ok) onSuccess(form); else showError(); });
```

The demo's chosen slot is in the hidden `slot` field as `YYYY-MM-DDTHH:MM` in Eastern time, and the plan from the
pricing page in the hidden `plan` field. The add-a-deal form uses the same helper but only updates the board; leave
it unconnected.

## Saved data (localStorage)

All storage goes through `safeStorage` in `main.js`, which falls back to memory when the browser blocks
localStorage, so the page keeps working for the visit.

| Key | Shape | Validation |
|-----|-------|------------|
| `cairnly:board` | `{ "v": 1, "deals": [{ "id": "mapleford", "name": "…", "company": "…", "value": 14800, "close": "2026-12-15", "stage": "negotiation", "owner": "md" }] }` | `v` must be 1 and at most 24 deals; each deal needs a unique id of lowercase letters, digits and hyphens, a name and company (trimmed to 60 characters), a whole value from 1 to 5,000,000, a real date, and a stage and owner that exist; bad deals are dropped, and a bad board falls back to the sample |
| `cairnly:seats` | `{ "billing": "yearly", "plan": "team", "seats": 12 }` | `billing` must be `monthly` or `yearly`, `plan` a key of `PLANS`, `seats` a whole number from 1 to 200; anything else keeps the default |

"Reset sample data" on the board removes `cairnly:board`. To clear either key, remove it in the browser's
developer tools (Application → Local Storage).

## SEO and sharing

Each page has its own `<title>`, meta description and Open Graph tags in its `<head>`. `og:image` points at
`assets/img/og-image.png` with a relative URL; set it to an absolute URL on your domain when you deploy
(`https://www.example.com/assets/img/og-image.png`), since most social sites require that. Add a `sitemap.xml`
and `robots.txt` at your site root if your host doesn't create them.

## Accessibility

- Skip link, landmarks, one `<h1>` per page and `aria-current="page"` in the menus.
- Visible cobalt focus outlines, AA contrast on every background, and reduced motion respected.
- Board moves, filter results, estimator results and slot choices are announced in a polite live region
  (`#live-region`).
- Every board action works from the keyboard: move buttons and the stage menu are labeled with the deal's name.
- Filters, the billing switch, plan picks and slot buttons use `aria-pressed`; the integration dialog is a native
  `<dialog>`; the FAQ and open roles use `<details>`.
- The board and the wide tables scroll sideways inside focusable regions on small screens.
- Keep one `h1` per page and label new inputs.

## Building and deploying

The compiled CSS is included. After adding Tailwind classes, rebuild it (Node 24):

```sh
npm install
npm run build    # or: npm run watch
```

Classes used only inside JavaScript strings must appear in a file Tailwind scans (the HTML pages and
`assets/js/*.js` are scanned automatically).

To deploy, upload the folder to any static host: Netlify Drop, GitHub Pages, Cloudflare Pages or your own server.
There is no server code.

## Troubleshooting

- **New classes have no effect:** rebuild the CSS with `npm run build`.
- **The board shows old deals:** it's saved in `cairnly:board`. Click "Reset sample data" or remove the key.
- **The pricing estimate isn't the default:** it's saved in `cairnly:seats`, and URL parameters override it. Remove
  the key or open `pricing.html` without parameters.
- **"Add a deal" is grayed out:** the board holds up to 24 deals (`BOARD.maxDeals`); remove one to add another.
- **A demo day is missing:** it is a federal holiday (or its observed day), a weekend, or in `CLOSED_DAYS`.
- **Dates look a day off:** dates are computed in Eastern time. Change `COMPANY.timeZone` in `data.js` for another
  home zone, and the "Eastern" wording in `main.js` and the pages.
- **Fonts look different offline:** Parkinsans and Heebo come from Google Fonts and need a connection.
- **Saved choices don't persist in a preview frame:** some sandboxed frames block storage; the site then keeps
  state in memory for the visit only.

## License

MIT. The code and all included artwork are free for personal and commercial use; see `LICENSE.txt` in the
download.

Parkinsans and Heebo are provided by Google Fonts under the SIL Open Font License.

Cairnly, its customers, integrations, deals and people are fictional; the logos, app marks, avatars and mockups
are original drawings.
