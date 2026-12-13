# Steward documentation

## Overview

Steward is a complete website template for an independent, fee-only financial planning practice, built for the
fictional **Larkfield Financial Planning**, a five-person firm at 1847 Walton Way in Augusta, Georgia. It covers
financial planning, retirement income, college planning, insurance reviews and estate coordination. The look is calm
and editorial: deep evergreen and ink on warm paper, fine brass rules, Libre Caslon Text headings and fine-line SVG
engravings for every service, life stage and article. It is plain HTML, Tailwind CSS v4 and one vanilla JavaScript
file, version 1.0.0. See it live from the template page at
[freeframe.dev/templates/steward](https://freeframe.dev/templates/steward).

Everything on the demo site is general education, not personalized advice. Calculator results are labeled as
estimates with their assumptions written underneath, no returns are promised, and the footer of every page carries a
"not investment, tax or legal advice" note. The fees shown are the fictional firm's own fee schedule.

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
| `index.html` | Home | Savannah River hero drawing, next three open intro calls, life-stage tabs, how fee-only works with a comparison table, services index, fees in brief, dates to know, latest articles, call to action with the next open time |
| `services.html` | Services | Five services, each with its own engraving, what's included, who it's for and how long it takes; a first-90-days timeline dated from the next open intro call |
| `fees.html` | Fees | Fee bands drawn as falling steps, fee calculator (investment management or flat-fee plan) with a shareable address, full fee schedule, what's included and never charged, fee FAQ |
| `tools.html` | Planning tools | Retirement savings projection with an SVG chart and milestone table, college savings goal, emergency fund helper, each with its assumptions |
| `team.html` | Team | Firm figures, five drawn portraits with bios and a focus filter, credentials explained (CFP®, CPA, EA, RICP®), how we work |
| `insights.html` | Insights | Next federal filing deadline, eight dated articles with topic filters and a reading dialog, dates to know |
| `book.html` | Book an intro call | Three-step booking: day and time, a short questionnaire, contact details; live summary, saved draft, confirmation with a reference |
| `contact.html` | Contact | Office phone and status, contact form, street map, office hours with today marked, upcoming closures |
| `404.html` | Not found | Links back into the site |

## Project structure

```text
steward/
  index.html … contact.html, 404.html   the pages (header and footer are repeated in each)
  assets/css/style.css                  compiled Tailwind CSS (generated; don't edit by hand)
  assets/js/main.js                     all JavaScript: data at the top, then one section per feature
  assets/img/favicon.svg                the logo mark
  assets/img/og-image.svg               social image source
  assets/img/og-image.png               social image (1200 × 630) used by og:image
  src/input.css                         Tailwind source: brand tokens (@theme) and components
  package.json                          scripts to rebuild the CSS
  README.md                             short introduction
  DOCS.md                               this guide
  CHANGELOG.md                          version history
  LICENSE.txt                           MIT license (in the download)
```

`main.js` is split into numbered sections listed at the top of the file: data, helpers, header, reveal, open now,
intro calls, life stages, fees, tools, deadlines, insights, team, book, contact form, and a separate back-to-top
block at the end.

## Customizing

### Brand and colors

The colors live in the `@theme` block of `src/input.css` and become Tailwind utilities (`bg-forest`,
`text-brass-ink`, `border-line` and so on). The fine-line drawings use the `.line-art` class, which strokes in
`--color-forest` with `.accent` strokes in `--color-brass`, so most artwork follows a color change.

| Token | Default | Used for |
|-------|---------|----------|
| `--color-paper` / `--color-paper-deep` | `#f5f0e6` / `#ece4d4` | Page background, alternate bands |
| `--color-card` | `#fcfaf4` | Cards, forms, the reading dialog |
| `--color-line` | `#dcd2bf` | Hairlines on paper |
| `--color-ink` | `#17261f` | Text |
| `--color-forest` / `--color-forest-deep` | `#1f4537` / `#163428` | Dark bands and buttons / top bar and footer |
| `--color-mist` | `#e3ebe4` | Soft green tint: selected choices, tags, today's row |
| `--color-muted` | `#545b55` | Secondary text on paper |
| `--color-sage-light` | `#c2d2c6` | Secondary text on forest |
| `--color-brass` | `#b38b45` | Fine rules, art accents, focus ring (never body text) |
| `--color-brass-ink` / `--color-brass-light` | `#7a5b23` / `#dcc28c` | Brass text on paper / on forest |
| `--color-danger` | `#9c3b26` | Form errors |

To move from evergreen to a deep navy, change the forest tokens and rebuild:

```css
@theme {
  --color-forest: #1f3550;
  --color-forest-deep: #15263b;
}
```

Keep white text on `forest` at 4.5:1 contrast or more, and use `brass-ink` (not `brass`) for brass-colored text on
paper.

### Typography

Headings use **Libre Caslon Text** and body text uses **Noto Sans**, loaded from Google Fonts with a `<link>` in the
`<head>` of every page:

```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Libre+Caslon+Text:ital,wght@0,400;0,700;1,400&amp;family=Noto+Sans:wght@400;500;600&amp;display=swap">
```

The families are named in `--font-display` and `--font-sans` in `src/input.css`. To swap a font, change the link
on every page and the matching token, then rebuild the CSS.

### Content

Page text is in the HTML files. Data that drives the interactive features is at the top of `assets/js/main.js`:

| Constant | What it holds |
|----------|---------------|
| `TIME_ZONE` | `America/New_York`: hours, intro calls, deadlines and tool years are worked out in Augusta time |
| `BUSINESS` | Firm name, phone and the first name of the person who confirms intro calls |
| `HOURS` | Office hours per weekday (`null` = closed): Monday to Thursday 8:30am–5pm, Friday 8:30am–3pm |
| `CLOSED_HOLIDAYS`, `EXTRA_CLOSED` | Holidays the office closes for (worked out for any year) and one-off closures |
| `INTRO_TIMES`, `INTRO_MINUTES`, `INTRO_DAYS_SHOWN`, `BOOKED_OUT_OF_10` | Intro call start times per weekday, call length, days offered and the demo's share of booked times |
| `CALL_FORMATS` | Video, phone or at the office |
| `LIFE_STAGES` | The six life stages: name, ages, the planner who takes the call, a lead, four concerns, the matching service |
| `CALL_TOPICS`, `ASSET_RANGES`, `HAS_ADVISOR` | Choices on the booking questionnaire |
| `AUM_TIERS`, `AUM_MIN_FEE`, `AUM_BILLED_PER_YEAR` | Investment management fee bands, the annual minimum and quarterly billing |
| `PLANS`, `ONGOING_MONTHLY` | Flat-fee plans and the optional monthly fee for ongoing planning |
| `FEE_DEFAULTS`, `ASSETS_MAX` | The calculator's starting values and the largest amount it accepts |
| `RETIRE_DEFAULTS`, `COLLEGE_DEFAULTS`, `COLLEGE_START_AGE`, `EMERGENCY_DEFAULTS`, `EMERGENCY_MONTHS` | Starting values for the three tools |
| `DEADLINE_KINDS` | Labels for tax, retirement and enrollment dates |
| `TOPICS`, `ARTICLES` | Article topics and the eight articles |
| `FOCUS`, `TEAM` | Team focus areas and the five people, with how each portrait is drawn |
| `FIRST_90` | The first-90-days timeline on `services.html` |
| `STORE_FEES`, `STORE_DRAFT` | The localStorage keys |

Fee figures in the page copy that are marked `data-fee` (`min`, `ongoing`, `ongoing-year`, `top-rate`, `plan-from`,
`plan-<id>`) and the fee tables (`[data-tier-rows]`, `[data-plan-rows]`) are filled from the data, so they follow a
price change. Other copy, such as the fee FAQ answers and the home page fee summary, is plain text: update it too.
Office hours appear in `HOURS` and in the hours table on `contact.html`.

### Adding an article

Add an object to `ARTICLES`. The list is sorted by date, newest first, and the three newest also appear on the home
page:

```js
{
  id: 'roth-conversion-basics', topic: 'tax', date: '2027-01-12', minutes: 5, author: 'lucius',
  title: 'Roth conversions, step by step',
  summary: 'What a conversion is, who it tends to suit and what to check before you convert.',
  body: ['First paragraph.', 'Second paragraph.']
}
```

`topic` must be a key of `TOPICS` and `author` an `id` in `TEAM`. The `id` becomes the address of the article
(`insights.html#roth-conversion-basics`). The drawing is the topic's from `TOPIC_ART`, unless the id has its own in
`ARTICLE_ART`.

### Adding a team member

Add an object to `TEAM` with `id`, `name`, `creds` (empty for none), `role`, `since`, `focus` (keys of `FOCUS`),
`bio` (paragraphs), `edu`, `outside` and `art`, which describes the drawn portrait: `hair` (`bob`, `crop`, `curls`,
`waves` or `bun`), `glasses`, `beard` and `tone` (1–5). Only use credential marks the person really holds; the CFP®
mark notice in the footer must stay as long as anyone on the site uses it.

### Images and artwork

There are no photos. All artwork is SVG drawn for the template:

- The home hero (the Savannah River at sunrise with a path of milestones), the five service engravings on
  `services.html`, the street map on `contact.html` and the 404 drawing are inline SVG in those pages.
- Life-stage drawings are in `STAGE_ART`, article drawings in `TOPIC_ART` and `ARTICLE_ART`, portraits come from
  `portrait()`, the fee bands from `AUM_TIERS` (`[data-tier-art]`) and the retirement chart from
  `retirementChart()`.

To use photos instead, keep the aspect ratios: service engravings are 320 × 240 (4:3), portraits 200 × 220 (10:11)
and article drawings 120 × 80 (3:2). The social image is `assets/img/og-image.png` (1200 × 630), made from
`assets/img/og-image.svg`; the favicon is `assets/img/favicon.svg`.

### Navigation, header and footer

The header and footer are repeated in every page. To add a page, copy an existing page, change its `<title>`,
description and Open Graph tags, and add the link to the main menu (`<nav aria-label="Main">`), the mobile menu
(`<div id="mobile-menu">`) and, if you like, the footer, in every page. Mark the current page's links with
`aria-current="page"`. The full menu shows from 1280px wide; below that the menu button opens the mobile menu.

The footer carries the general-education disclaimer, the CFP® certification mark notice and the fictional-firm line.
Replace them with your own compliance text; your regulator or compliance adviser decides the exact wording.

## Features

### Open-now status and closures

Every page shows the office status in the top bar and footer (`[data-status]`): "Office open until 5pm today" or,
when closed, when it opens next ("Office closed · opens tomorrow at 8:30am", "Closed for Christmas Day · opens
Monday at 8:30am"). It reads `HOURS` in `TIME_ZONE`. On `contact.html`, today's row in the hours table is marked
(`[data-hours-day]`) and `[data-closures]` lists the next four closed days.

Closed days come from `closedDays(year)`, worked out for any year: New Year's Day, Martin Luther King Jr. Day,
Memorial Day, Juneteenth, Independence Day, Labor Day, Thanksgiving and the day after, Christmas Eve and Christmas
Day. The office is closed on weekends, so a fixed-date holiday on a Saturday is taken on the Friday before and one on
a Sunday on the Monday after (New Year's Day on a Saturday closes Friday, December 31). Christmas Eve is taken only
on a weekday, and not when it is already the observed Christmas holiday. Remove an id from `CLOSED_HOLIDAYS` to work
that day, and add one-off closures to `EXTRA_CLOSED`:

```js
const EXTRA_CLOSED = [{ date: '2027-03-12', label: 'Team planning day' }];
```

### Intro call times

Intro calls are offered at `INTRO_TIMES` on each business day, starting tomorrow (never today), for the next
`INTRO_DAYS_SHOWN` (10) business days. Weekends and closed days are skipped. In the demo, about three in ten times
show as already booked: `slotTaken()` picks them with a hash of the date and time, so everyone sees the same ones.
For a real site, replace `slotTaken()` with the free times from your scheduling tool.

- `[data-next-slots]` (home page) lists the next three open times, each linking to `book.html?slot=…`.
- `[data-first-slot]` names the first open time ("Monday, December 14 at 9am") and `[data-open-count]` counts them.
- `[data-first-90]` on `services.html` dates the first-90-days timeline from the first open time: each step in
  `FIRST_90` lands that many weeks later, moved to the next business day when the office is closed.

On Sunday, December 13, 2026, the days offered are December 14, 15, 16, 17, 18, 21, 22, 23, 28 and 29 (Christmas
Eve and Christmas Day are closed), and the first open times are Monday, December 14 at 9am, 10:30am and 1:30pm.

### Life stages

`[data-stages]` on the home page shows `LIFE_STAGES` as tabs (`role="tablist"`). Each panel lists the stage's
concerns, links to its service and to `book.html?stage=<id>`, and names the planner who takes those calls. Arrow
keys, Home and End move between tabs.

### Fee calculator

The form `[data-fee-calc]` on `fees.html` has two modes:

- **Planning and investment management** (`mode=aum`): the annual fee is blended across `AUM_TIERS` like tax
  brackets: 1.00% on the first $500,000, 0.75% from $500,000 to $1,000,000, 0.50% from $1,000,000 to $2,000,000 and
  0.35% above. It is never below `AUM_MIN_FEE` ($2,400), is billed quarterly (`AUM_BILLED_PER_YEAR`) and includes
  ongoing planning. The result shows the annual fee to the cent, the quarterly amount, the effective rate and a line
  per band.
- **Planning only** (`mode=flat`): one of the `PLANS` (Foundations $2,400, Comprehensive $3,600, Business owner
  $4,800), plus optional ongoing planning at `ONGOING_MONTHLY` ($200 a month) from year two.

| Choice | Annual fee | Per quarter | Effective rate |
|--------|-----------|-------------|----------------|
| $100,000 | $2,400.00 (minimum applies) | $600.00 | 2.40% |
| $250,000 | $2,500.00 | $625.00 | 1.00% |
| $750,000 | $6,875.00 | $1,718.75 | 0.92% |
| $1,500,000 | $11,250.00 | $2,812.50 | 0.75% |
| $3,000,000 | $17,250.00 | $4,312.50 | 0.58% |

A Comprehensive plan with ongoing planning shows $3,600.00 for the first year, then $2,400.00 a year, and $6,000.00
for the first two years.

The amount can be typed (whole dollars up to `ASSETS_MAX`, $50,000,000), set with the slider (up to $5,000,000) or
picked from the preset buttons (`data-assets-preset`). Every change is written to the address and saved (see
[Saved data](#saved-data-localstorage)), so a result can be shared: `fees.html?mode=aum&assets=1500000` or
`fees.html?mode=flat&plan=owner&ongoing=no`. The address wins over the saved choice.

### Retirement projection

`[data-retire]` on `tools.html` projects savings from today's age to the retirement age: the starting balance and a
monthly deposit at the end of each month, growing at the yearly return divided by 12 (`futureValue()`). The result
shows the balance in future dollars and in today's dollars (divided by inflation for each year), the years from now,
the total you put in, and a 4% first-year withdrawal in today's dollars per month, as a rule of thumb only. The chart
(`retirementChart()`) draws both lines with year ticks, and the milestone table lists every fifth year. The assumptions
line under the result is written from the inputs.

With `RETIRE_DEFAULTS` (age 40, retiring at 67, $150,000 saved, $1,000 a month, 6% return, 2.5% inflation) in 2026,
the estimate is **$1,561,457** at 67 in 2053, **$801,652** in today's dollars, $474,000 of it put in yourself, and
about $2,672 a month from a 4% withdrawal. Years follow today's date, so in 2027 the same inputs end in 2054.
**Reset to the example** restores the defaults.

### College savings goal

`[data-college]` adds up each year of school at today's yearly cost grown by the cost growth rate until that year
(school starts at `COLLEGE_START_AGE`, 18), grows what is already saved at the return rate, and works out the monthly
deposit that closes the gap by the first year of school. With `COLLEGE_DEFAULTS` (a 4-year-old, $26,000 a year, four
years, 5% cost growth, $12,000 saved, 5% return) in 2026: save **$815 a month** for 14 years until fall 2040, an
estimated total cost of $221,878, and today's savings growing to $24,130 (11%).

### Emergency fund helper

`[data-emergency]` adds six monthly essentials, multiplies them by 3, 6 or 9 months (`EMERGENCY_MONTHS`) and shows
the gap after what is set aside, and the month you'd reach it at the monthly amount. With `EMERGENCY_DEFAULTS` in
December 2026: essentials $4,200 a month, a target of **$25,200**, $16,200 still to save, and at $600 a month about
27 months, March 2029.

All three tools validate each field (an error under the field, `aria-invalid`), keep the last good result while a
field is invalid, and print years with `[data-year-plus]` from today's year.

### Dates to know

`[data-deadlines="n"]` (four on the home page, eight on `insights.html`) lists the next tax, retirement and
enrollment dates from `deadlinesFor(year)`, worked out by rule for any year:

- Estimated taxes on January 15, April 15, June 15 and September 15; federal returns, prior-year IRA and HSA
  contributions on April 15; extended returns on October 15. Each moves past weekends and federal holidays
  (`dueDate()`), including Emancipation Day in Washington, DC (April 16, observed), the way the IRS moves them.
- Medicare annual enrollment from October 15 to December 7 and Marketplace open enrollment from November 1 to
  January 15, shown as "Open now · closes in 33 days" while they run.
- Year-end retirement deadlines on December 31.

`[data-tax-day]` names the next federal filing deadline. On December 13, 2026, the lists start with Marketplace open
enrollment (open now, closes in 33 days), Thursday, December 31 (in 18 days), Friday, January 15, 2027 (in 33 days)
and Thursday, April 15, 2027 (in 123 days). These are general dates for individual federal filers; the page says so.

### Insights

`insights.html` builds the article list from `ARTICLES`. The topic buttons (`[data-topic-chip]`, `aria-pressed`)
show a count per topic, and the choice goes in the address (`insights.html?topic=retirement`). An article's title
opens it in a native `<dialog>` and sets the address to `#<article-id>`, so `insights.html#bucket-approach` opens
that article directly. Escape, the close button or a click outside closes it, clears the hash and returns focus to
the link that opened it. The home page shows the three newest in `[data-latest-articles]`.

### Team

`team.html` builds the people from `TEAM`, with portraits drawn by `portrait()`. The focus buttons filter by
`FOCUS` and write `?focus=<id>` to the address (`team.html?focus=tax`); `[data-team-count]` announces how many are
shown.

### Intro call booking

`book.html` has a three-step form (`[data-book]`):

1. **When and how**: a day from the next ten business days, then an open time on that day, and a call format
   (`CALL_FORMATS`). Changing the day clears the time.
2. **About you**: the life stage that fits (`LIFE_STAGES`), at least one topic (`CALL_TOPICS`), the range of savings
   and investments (`ASSET_RANGES`) and whether you have an adviser now (`HAS_ADVISOR`, optional).
3. **How we reach you**: name, email, a US phone number and optional notes.

**Continue** validates the step, shows an error under each problem and moves focus to the first one; when the step
is valid, focus moves to the next step's heading. **Back** goes back without checking. The summary beside the form
shows the time, format, the matched planner (from the life stage's `advisor`) and the number of topics.

`?slot=2026-12-14T09:00` (only an open time that is offered) chooses the day and time, and `?stage=retired` chooses
the life stage. The home page and life-stage tabs link to the form this way.

**Draft:** every change is saved on the device after a short pause ("Draft saved at 3:42pm. It stays on this device
until you book."). On the next visit a banner offers **Pick up where I left off** (fills every field and returns to the saved
step) or **Start over** (deletes it). If the saved time is no longer open, the banner says so and restoring returns
to step 1. Typing into the fresh form instead starts a new draft.

**Booking:** after the last step is valid, the form is replaced with a confirmation: a reference like `IC-7K2Q`, the
time in Eastern time, the planner, the format, and three next steps, starting with the day the office confirms (the
next business day). The draft is deleted.

### Previewing another date

Add `?now=YYYY-MM-DDTHH:MM` (Eastern time) to any page to see it at another date and time: office status, closures,
intro call times, deadlines, tool years and the footer year all follow it, for example
`book.html?now=2027-11-24T10:00`. The fee calculator keeps `now` in the address when it rewrites it.

### Back to top

A round button appears after you scroll about one screen. It respects reduced motion and moves focus to the main
content. It is the separate block at the end of `main.js`; delete that block and the `.back-to-top` styles to
remove it.

## Forms

| Form | Where | Validates |
|------|-------|-----------|
| Intro call booking | `book.html` | Day and open time, call format, life stage, at least one topic, asset range, name, email, US phone |
| Contact | `contact.html` | Name, email, optional US phone, a subject, a message of 10 characters or more |
| Fee calculator and tools | `fees.html`, `tools.html` | Each number within its range; nothing is sent |

Errors are shown under each field (`[data-error]`, tied to the field with `aria-describedby`), the field gets
`aria-invalid="true"` and focus moves to the first problem. **The demo forms don't send anything** until you connect
them. Connect them in `main.js` where the comment says so, and show the confirmation only when your service answers
OK. With [Formspree](https://formspree.io):

```js
fetch('https://formspree.io/f/your-id', {
  method: 'POST',
  body: new FormData(form),
  headers: { Accept: 'application/json' }
}).then((r) => { if (r.ok) showSuccess(); else showError(); });
```

For the booking form, put this in the `submit` handler of section 13 before the confirmation is built (the fields
are named `slot`, `format`, `stage`, `topics`, `assets`, `advisor`, `name`, `email`, `phone` and `notes`; `slot` is
`YYYY-MM-DDTHH:MM` in Eastern time). Many firms send bookings to their scheduling tool instead; then load the open
times from it too (see [Intro call times](#intro-call-times)). For the contact form, do the same in section 14
(`name`, `email`, `phone`, `subject`, `message`).

Don't ask for account or Social Security numbers in a web form; the contact page already tells visitors not to send
them.

## Saved data (localStorage)

| Key | Shape | Written by | Validated on read |
|-----|-------|-----------|-------------------|
| `steward:fees` | `{ "v": 1, "mode": "aum", "assets": 750000, "plan": "comprehensive", "ongoing": true }` | Fee calculator | Version 1 only; `mode` must be `aum` or `flat`, `assets` a whole number from 0 to `ASSETS_MAX`, `plan` a key of `PLANS`, `ongoing` a boolean; anything else falls back to `FEE_DEFAULTS` |
| `steward:intro-draft` | `{ "v": 1, "at": "<ISO time>", "step": 2, "f": { "slot": "2026-12-14T09:00", "stage": "retired", "topics": ["income"], … } }` | Booking form | Version 1 only, a valid time, step 1–3, text fields cut to 1,000 characters, topics, stage, format, assets and advisor must be known keys, and a slot that is no longer open is dropped |

All access goes through one `safeStorage` object: when the browser blocks storage (a sandboxed frame, strict
privacy settings) or it is full, values are kept in memory for the page view, so the features still work. To reset,
clear the site's data in the browser, or run `localStorage.removeItem('steward:intro-draft')` in the console.

## SEO and sharing

Each page has its own `<title>`, meta description, Open Graph tags, `theme-color` and favicon in its `<head>`.
`og:image` points at `assets/img/og-image.png` with a relative path; social sites need an absolute URL, so change
it on every page once you know your domain:

```html
<meta property="og:image" content="https://www.example.com/assets/img/og-image.png">
```

Consider adding a `sitemap.xml`, a `robots.txt` and `FinancialService` structured data (JSON-LD) with your real
address, phone and hours.

## Accessibility

- Skip link, landmarks, one `<h1>` per page and a logical heading order.
- The mobile menu sets `aria-expanded`, closes with Escape and returns focus to its button.
- Visible focus outlines; text and buttons meet WCAG AA contrast (brass text uses `brass-ink` on paper and
  `brass-light` on forest).
- Life stages are an ARIA tab list with arrow-key, Home and End support.
- Choice cards, days and times are real radio buttons and checkboxes inside labels; filter buttons use
  `aria-pressed`; booking steps mark the current one with `aria-current="step"`.
- Every form error has a visible message tied to its field with `aria-describedby`, and focus moves to the first
  invalid field.
- Results that change (fees, tool results, counts) are in polite live regions; charts and drawings have an
  accessible name or are hidden when they are decoration.
- The article dialog is a native `<dialog>` opened with `showModal()`, so focus stays inside it.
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
| Open times, deadlines or "opens tomorrow" look wrong | They use Augusta time (`TIME_ZONE`). Check with `?now=`, and change `TIME_ZONE` for another city. |
| The booking banner keeps offering an old draft | Click **Start over**, or remove `steward:intro-draft` from localStorage. |
| The fee calculator opens with old numbers | The address or the saved choice wins over `FEE_DEFAULTS`. Open `fees.html` without parameters and remove `steward:fees`. |
| Fees in the FAQ don't match the calculator | The calculator reads `AUM_TIERS` and `PLANS`; FAQ answers are plain text. Update both. |
| Forms show the confirmation but nothing arrives | They aren't connected yet. See [Forms](#forms). |
| A shared link shows no image | Set an absolute `og:image` URL. |

## License

MIT. The code and all included artwork are free for personal and commercial use. See `LICENSE.txt`.

Libre Caslon Text and Noto Sans are licensed under the SIL Open Font License and served by Google Fonts.

Larkfield Financial Planning, its people, clients and articles are fictional. Any resemblance to real people or
businesses is a coincidence. The articles are sample content for general education, not advice.
