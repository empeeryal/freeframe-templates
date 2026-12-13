# Rafter documentation

## Overview

Rafter is a complete website template for a roofing, heating and cooling contractor, built for the fictional
**Vossberg Roof & Air**, a family-owned company of 23 people in Rockford, Illinois, since 1981. It covers roof
replacement and repair, storm and hail damage, flat roofs, gutters and attic ventilation, furnaces, boilers, air
conditioners, cold-climate heat pumps, ductwork and indoor air, maintenance plans and financing. The look is sturdy
and technical: navy blueprint panels, steel grays, signal red and safety amber, square corners, with a drawing in the
style of a construction sheet for every service and project. It is plain HTML, Tailwind CSS v4 and one vanilla
JavaScript file, version 1.0.0. See it live from the template page at
[freeframe.dev/templates/rafter](https://freeframe.dev/templates/rafter).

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
| `index.html` | Home | Hero with a house section drawing, 24/7 emergency block with the live arrival time and dispatch times, gas and CO safety note, this season's message, roofing and heating overview, four tools, ZIP check, reviews, plans call to action |
| `roofing.html` | Roofing | Six services with their own drawing, four-material comparison table, roof replacement estimator, storm damage checklist with the first 48 hours, how a tear-off day goes |
| `heating-cooling.html` | Heating and cooling | Six services with their own drawing, general price estimates, repair-or-replace helper ($5,000 rule), efficiency savings calculator, gas smell and CO safety |
| `maintenance.html` | Maintenance plans | Three plan tiers, the visit schedule for the next 12 months with a month strip, the checklist for each visit, FAQ |
| `financing.html` | Financing | Monthly payment calculator with a comparison of every term, how financing works, other ways to pay |
| `schedule.html` | Schedule service | Four-step service request with a live summary, saved draft, arrival windows and a confirmation with a reference |
| `projects.html` | Projects and reviews | Type filter, ten projects drawn as front elevations with the scope of work, ten reviews and the average rating |
| `about.html` | About | Story and timeline, licenses and insurance, warranties, six crew members, how we work |
| `contact.html` | Service area and contact | Phone numbers with live status, office hours with today marked, emergency dispatch rules with the one in force marked, upcoming closures and holiday rules, ZIP lookup, area map and ZIP lists, contact form |
| `404.html` | Not found | Links back into the site |

## Project structure

```text
rafter/
  index.html … contact.html, 404.html   the pages (header and footer are repeated in each)
  assets/css/style.css                  compiled Tailwind CSS (generated; don't edit by hand)
  assets/js/main.js                     all JavaScript: data at the top, then one section per feature
  assets/img/favicon.svg                the house logo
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
emergency, seasons, roofing, heating and cooling, maintenance plans, financing, service area, request, projects,
crew, contact form, and a separate back-to-top block at the end.

## Customizing

### Brand and colors

The colors live in the `@theme` block of `src/input.css` and become Tailwind utilities (`bg-blueprint`,
`text-signal`, `border-amber` and so on). Most inline SVG drawings use the same hex values, so search the HTML for
a color if you change it a lot.

| Token | Default | Used for |
|-------|---------|----------|
| `--color-paper` / `--color-paper-deep` | `#eef2f5` / `#dfe6ec` | Page background, alternate bands |
| `--color-card` | `#ffffff` | Cards, forms, drawing sheets |
| `--color-line` | `#c3cfda` | Borders and hairlines |
| `--color-ink` | `#0d1b2a` | Text, outlines, dark buttons |
| `--color-steel` / `--color-steel-soft` | `#4b5b6c` / `#dbe4ec` | Secondary text, tags and tinted panels |
| `--color-blueprint` / `--color-blueprint-deep` | `#15406b` / `#0c2c4d` | Blueprint panels, footer, links |
| `--color-blueprint-line` / `--color-frost` | `#6f9cc8` / `#a9cdea` | Grid lines and secondary text on blue |
| `--color-signal` / `--color-signal-deep` / `--color-signal-soft` | `#c0291a` / `#961d10` / `#fbe2dc` | Primary buttons, emergency bar, safety notes |
| `--color-amber` / `--color-amber-soft` | `#f3a817` / `#fdefcb` | Eyebrows on blue, highlights, "now" rows |
| `--color-go` / `--color-go-soft` | `#1c7343` / `#d8efe1` | Open now, core-area answers |

To change the primary color, edit the signal tokens and rebuild:

```css
@theme {
  --color-signal: #b3261e;
  --color-signal-deep: #8c1d17;
}
```

Keep white text on `signal`, `blueprint` and `ink` at 4.5:1 contrast or more. The blueprint grid behind the blue
panels is the `blueprint-grid` utility; the light grid on paper sections is `paper-grid`; the striped band above
the footer is `hazard`.

### Typography

Headings use **Oswald** (a condensed sans in the spirit of stenciled labels) and body text uses **PT Sans**, loaded
from Google Fonts with a `<link>` in the `<head>` of every page:

```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;600&amp;family=PT+Sans:ital,wght@0,400;0,700;1,400&amp;display=swap">
```

The families are named in `--font-display` and `--font-sans` in `src/input.css`; the drawings name Oswald in their
`font-family` attributes. To swap a font, change the link on every page and the matching token, then rebuild.

### Content

Page text is in the HTML files. Data that drives the interactive features is at the top of `assets/js/main.js`:

| Constant | What it holds |
|----------|---------------|
| `TIME_ZONE` | `America/Chicago`: every date, hour and arrival time is worked out in Rockford time |
| `BUSINESS` | Name, office and emergency numbers, and the dispatcher's first name used in confirmations |
| `HOURS` | Office hours per weekday (`null` = closed) |
| `CLOSED_HOLIDAYS`, `EXTRA_CLOSED` | Holidays the office closes (worked out for any year) and one-off closures |
| `DISPATCH`, `ON_CALL`, `ROUND_TO` | Who answers emergencies when, and how long they need to reach a core-area house |
| `SEASONS` | The five seasons: start date, name, what's happening, tasks, booking line and button |
| `ROOF_MATERIALS`, `PITCHES`, `STORIES`, `OVERHANG`, `TEAR_OFF`, `ROOF_FIXED`, `DECKING_SHEET`, `FOOTPRINT`, `ROUND_ESTIMATE` | The roof estimator's prices and factors |
| `STORM_SIGNS` | The nine items on the storm damage checklist |
| `SYSTEMS`, `REPLACE_AT`, `CLOSE_CALL_AT`, `R22_BEFORE` | System lifespans and the repair-or-replace thresholds |
| `PLANS`, `PLAN_VISITS`, `HEATING_MONTHS` | Plan tiers, prices and perks, and the rule for each visit's date |
| `FINANCE` | The payment calculator's range, default APR and terms |
| `ZONES`, `SERVICE_AREA` | Core and outer areas, and each ZIP code with its place, neighborhoods, zone and map tile |
| `REQUEST_SERVICES`, `URGENCY`, `CONTACT_BY` | Choices in the service request |
| `SLOT_WINDOWS`, `SATURDAY_WINDOWS`, `SLOT_DAYS`, `SLOT_LEAD`, `MAX_PHOTOS` | Arrival windows and photo limit |
| `PROJECT_TYPES`, `PROJECTS`, `REVIEWS` | Project filter types, the ten projects and their drawings, the reviews |
| `CREW` | The six people on the about page, with the settings for their portraits |

Adding a ZIP code is one line. `zone` is `core` or `ext`; `x` and `y` place its tile on the area map (columns 0–6,
rows −1 to 4):

```js
'61077': { place: 'Seward', areas: 'Seward', zone: 'ext', x: 0, y: 4 },
```

Prices also appear as text: the service cards on `roofing.html` and `heating-cooling.html`, the price table on
`heating-cooling.html`, the plan cards on `maintenance.html` and the diagnostic fee in the request summary. If you
change a price in `ROOF_MATERIALS` or `PLANS`, update those words too (the materials table and estimator labels are
built from the data). Office hours appear in `HOURS` and in the hours table on `contact.html`.

### Adding a project

Add an object to `PROJECTS`. Each needs an `id` (used as the card's anchor, `projects.html#<id>`), `title`, `type`
(a key of `PROJECT_TYPES`), `area`, `zip`, `month` (the month it was finished), `days` on site, `size`, `summary`,
`scope` and a `house` for the drawing:

```js
{
  id: 'edgebrook-gutters', title: 'Seamless gutters on a split-level', type: 'roof',
  area: 'Edgebrook', zip: '61103', month: 9, days: 1, size: '180 feet of 6-inch gutter',
  summary: 'Overflowing gutters had rotted the fascia. New fascia boards and seamless gutters with guards.',
  scope: ['Fascia replaced', 'Seamless 6-inch gutters', 'Downspouts piped away from the foundation'],
  house: { roof: 'gable', material: 'asphalt', stories: 2, equip: ['condenser'], fresh: ['roof'] }
}
```

`houseArt()` draws the house on a 400 × 250 sheet: `roof` is `gable`, `hip`, `flat` or `saltbox`, `material` a
`ROOF_MATERIALS` id, `stories` 1 or 2, `equip` any of `condenser`, `heatpump`, `furnace`, `boiler`, `ducts`,
`chimney`, `skylight` and `minisplit`, and `fresh` lists what was new on the job, drawn in red and named in the
"NEW:" label. A review belongs to the project with the same `area`; its `after` is the number of days after the 1st
of the project's month that it was written.

### Images and artwork

There are no photos. All artwork is SVG drawn for the template:

- The hero drawings on each page (house section, roof types, load calculation, service tag, payment ledger, shop
  elevation) and the 404 drawing are inline SVG in those pages.
- The six roofing and six heating and cooling service drawings are inline SVG (320 × 190).
- Season drawings are in `SEASON_ART`, project elevations come from `PROJECTS` through `houseArt()`, the area map
  is drawn from `SERVICE_AREA`, and crew portraits are drawn from `CREW` by `portrait()`.

To use photos instead, keep the aspect ratios: service drawings are 320 × 190, project elevations 400 × 250 (8:5),
crew portraits square, and the page heroes as drawn (600 × 450 on the home page, 600 × 300 on roofing, 600 × 340 on
heating and cooling, 440 × 300 on plans and financing, 520 × 280 on about). The social image is `assets/img/og-image.png`
(1200 × 630), made from `assets/img/og-image.svg`; the favicon is `assets/img/favicon.svg`.

### Navigation, header and footer

The header (with the red emergency bar) and the footer are repeated in every page. To add a page, copy an existing
page, change its `<title>`, description and Open Graph tags, and add the link to the main menu
(`<nav aria-label="Main">`), the mobile menu (`<div id="mobile-menu">`) and, if you like, the footer, in every page.
Mark the current page's links with `aria-current="page"`.

## Features

### Emergency arrival time

Every page shows "A tech can be there by 12:30pm today" in the red bar (`[data-eta]`), and the home and contact
pages show the crew on duty (`[data-eta-crew]`) and the drive time (`[data-eta-window]`). Section 6 of `main.js`
picks the first `DISPATCH` rule that matches today's weekday and time and isn't a closed day; otherwise the
`ON_CALL` rule applies. It adds the rule's minutes to the current Central time and rounds up to the next
`ROUND_TO` (15) minutes. With the defaults:

| When | Crew | Minutes | Example |
|------|------|---------|---------|
| Monday to Friday, 7am–6pm | Day crew | 90 | Monday 9:20am → 11am today |
| Saturday, 8am–2pm | Saturday crew | 120 | Saturday 9am → 11am today |
| Nights, Sundays and holidays | On-call tech | 150 | Sunday 10am → 12:30pm today; Sunday 9:10pm → 11:45pm today |

Outer-area ZIP codes add `ZONES.ext.extra` (45) minutes. Past midnight the time reads "tomorrow". The dispatch table
on `contact.html` marks the rule in force (`[data-dispatch-row]`).

### Open-now status and closures

The footer and the contact page show the office status (`[data-status]`): "Office open until 5:30pm today" or,
when closed, when it opens next ("Office closed · opens tomorrow at 7am"). It reads `HOURS` in `TIME_ZONE`. On
`contact.html`, today's row in the hours table is marked (`[data-hours-day]`) and `[data-closures]` lists the next
five closed days.

Closed days come from `closedDays(year)`, worked out for any year: New Year's Day, Memorial Day, Independence Day,
Labor Day, Thanksgiving and the day after, Christmas Eve and Christmas Day. A holiday on a Sunday is observed on the
Monday after. One on a Saturday closes that Saturday (the office opens Saturday mornings) and is observed on the
Friday before; New Year's Day on a Saturday closes December 31 of the year before. Christmas Eve is only taken on
a weekday. Remove an id from `CLOSED_HOLIDAYS` to work that day, and add one-off closures to `EXTRA_CLOSED`:

```js
const EXTRA_CLOSED = [{ date: '2027-02-19', label: 'Safety training day' }];
```

On Sunday, December 13, 2026 the list reads: Christmas Eve (Thu, Dec 24), Christmas Day (Fri, Dec 25), New Year's
Day (Fri, Jan 1, 2027), Memorial Day (Mon, May 31, 2027) and Independence Day observed (Mon, Jul 5, 2027). The
emergency line answers on every one of them.

### This season's message

`[data-season]` on the home page shows the current season from `SEASONS`: AC tune-up season from March 1, storm
season from May 15, cooling and roofing season from July 15, furnace tune-up season from September 1 and heating
season from December 1. Each has what's happening, four tasks, a booking line, a button and a small drawing, plus
"Next up" with the next season and its start date.

In the booking line, `{y:M}` becomes the year of the next month `M` from today, so "Spring AC tune-ups for April
{y:4} open on March 1" always names an April still ahead (in December 2026 it reads 2027). The HTML holds the text
for the day the template was built; the script replaces it on load.

### Roof replacement estimator

The form `[data-roof-form]` on `roofing.html` has the footprint (a number field and a slider, 600 to 6,000 sq ft in
steps of 50), a pitch (`PITCHES`), a material (`ROOF_MATERIALS`), stories (1–3) and layers to tear off (1–3).
Materials that don't suit the pitch are switched off: shingles and metal need 3/12 or more, membrane is for flat
and low roofs. Section 8 of `main.js` works out:

1. Roof area = footprint × the pitch `factor` × `OVERHANG` (1.08).
2. Squares of material = roof area × (1 + the material's `waste`) ÷ 100, rounded up; squares torn off = roof area
   ÷ 100, rounded up.
3. Material and labor = squares × the material's `low`/`high` price × the pitch's `labor` factor.
4. Tear-off = squares torn off × `TEAR_OFF` ($60–$75) × layers.
5. Staging for 2 or 3 stories adds `STORIES` (8% or 18%) to the lines above.
6. Permit, dumpster and magnet sweep: `ROOF_FIXED` ($650). The total is rounded to the nearest `ROUND_ESTIMATE`
   ($50).

| Choice | Roof area | Range |
|--------|-----------|-------|
| 1,600 sq ft, standard pitch, asphalt, 1 story, 1 layer (default) | 1,987 sq ft, 22 squares | **$11,750–$14,800** |
| 2,400 sq ft, steep, standing-seam metal, 2 stories, 2 layers | 3,240 sq ft, 35 squares | **$49,400–$65,250** |

The result panel lists each line, and **Monthly payments** opens `financing.html` with the midpoint as the amount.
**Price it** in the materials table (`[data-materials]`) loads that material into the estimator. Choices are saved
(see [Saved data](#saved-data-localstorage)) and can be set in the address:
`roofing.html?sqft=2400&pitch=steep&material=metal&stories=2&layers=2`.

### Storm damage checklist

`[data-storm]` lists `STORM_SIGNS` as checkboxes and gives one of four answers in a polite live region: nothing
ticked yet; "Worth a free look" (one or two outside signs); "Book a storm inspection soon" (three or more, or any
sign inside the house); "Call the emergency line now" (water dripping inside, the `urgent` item), with the live
arrival time. The ticks are kept on the device; **Clear the checklist** removes them and moves focus to the first
box.

### Repair or replace

`[data-rr-form]` on `heating-cooling.html` multiplies the system's age by the repair quote. Over `REPLACE_AT`
($5,000) it says "Lean toward replacing", from `CLOSE_CALL_AT` ($4,000) to $5,000 "It's a close call", and below
that "Repair it". It also notes the years left of the system's usual life from `SYSTEMS`, R-22 refrigerant for air
conditioners and heat pumps installed before `R22_BEFORE` (2010), and a heat exchanger check for furnaces 15 years or
older. A gas furnace, 14 years, a $325 quote gives 4,550: "It's a close call". The age must be a whole number from 0
to 40 and the quote $50 to $20,000; errors are shown under the field. The button under the result links to the
request form with a repair or an estimate preselected.

### Efficiency savings

`[data-save-form]` estimates yearly savings as yearly cost × (1 − old rating ÷ new rating), for cooling (SEER or
SEER2) and heating (AFUE). The defaults, SEER 10 to 16 on $480 a year and AFUE 80% to 96% on $1,150 a year, give
$180 + $192 = **$372 a year** and about $3,717 over ten years, with before and after bars ($1,630 → $1,258). It is
labeled as a general estimate.

### Maintenance plans and visit schedule

`maintenance.html` shows the three `PLANS` (Essential $17 a month or $189 a year, Comfort Plus $26 or $289, Whole
House $36 or $399). **See … dates** or the plan picker (`[data-plan-picker]`) shows every visit for the next 12
months (`[data-plan-schedule]`) and a month strip (`[data-plan-strip]`). Each visit in `PLAN_VISITS` falls on the
nth weekday of its months: AC tune-ups on the second Tuesday of April, furnace tune-ups on the second Tuesday of
October, filter deliveries on the first Monday of January, April, July and October, roof checks on the second
Thursday of May and the first Thursday of November. A visit on a closed day moves to the next business day. Every
plan starts with a safety check on the first Tuesday at least 7 days after joining, on the heating system in
`HEATING_MONTHS` and the cooling system otherwise.

Joining Whole House on Sunday, December 13, 2026 gives nine visits: Dec 22 (startup furnace safety check), Jan 4
(filters), Apr 5 (filters), Apr 13 (AC), May 13 (spring roof), Jul 6 (filters, moved from the observed July 5
holiday), Oct 4 (filters), Oct 12 (furnace) and Nov 4 (fall roof). Comfort Plus has eight and Essential three.
`?plan=essential|plus|whole` picks a plan; **Join and book the first visit** opens the request form with the plan.

### Payment calculator

`[data-pay-form]` on `financing.html` takes an amount ($1,000 to $60,000 in steps of $250), an APR (0 to 29.99%;
0 means a same-as-cash promotion) and a term from `FINANCE.terms`. The payment is the standard amortization formula,
rounded to the cent; the table compares every term. $12,000 at 8.99% for 60 months is **$249.04 a month**, $2,942.40
in interest and $14,942.40 in all; $20,000 for 84 months is $321.68 a month. `?amount=` and `?term=` prefill it. The
page says plainly that it is an estimate for planning, not an offer of credit.

### Service area and ZIP lookup

Every `[data-zip-form]` (home and contact pages) checks a five-digit ZIP code and answers in `[data-zip-result]` (a
polite live region): core area ("Yes, 61107 is in our core area", the neighborhoods, same-day service calls and the
emergency time), outer area (service calls from the next business day, the emergency time plus 45 minutes) or not
served yet, with the office number. Found tiles are highlighted on the area map (`[data-area-map]`), which is drawn from
`SERVICE_AREA`, and the ZIP lists (`[data-zip-list]`) are built from the same data. The last ZIP code checked is
remembered and filled in on the next visit and in the request form; `contact.html?zip=61008` checks one on load.

### Service request

`schedule.html` has a four-step form (`[data-request]`):

1. **Service**: one of `REQUEST_SERVICES` and how soon (Emergency is only offered for no heat, no cooling and roof
   leaks). Choosing no heat or Emergency shows the gas and CO safety note.
2. **Address**: street and ZIP code, checked against the service area as you type; the city fills in from the ZIP.
3. **Time**: an arrival window. The next `SLOT_DAYS` (6) open days are listed, Monday to Saturday, skipping closed
   days; Saturdays have the first `SATURDAY_WINDOWS` (2) windows. A window today needs `SLOT_LEAD` (120) minutes'
   notice, outer-area ZIP codes start the next day, and Emergency adds "As soon as possible" with the live arrival
   time. Some windows show as Booked in a fixed pattern per date. Photos can be added (up to `MAX_PHOTOS`); only
   their file names are kept and listed, each with a Remove button.
4. **Contact**: name, a US phone number, an optional email, call, text or email, and notes.

**Next** validates the step and moves focus to the next step's heading; **Back** goes back without checking. The
summary beside the form shows the service, address, arrival and photos. `?service=no-heat`, `?urgency=emergency`,
`?zip=61107` and `?plan=plus` prefill it.

**Draft:** every change is saved on the device after a short pause ("Draft saved at 9:42am. It stays on this
device until you send it."). On the next visit a banner offers **Restore my request** (fills every field and returns
to the saved step) or **Start over** (deletes it). Typing into the fresh form instead starts a new draft.

**Sending:** the form is replaced with "Thanks, Pat. You're on the board." with a reference like `VR-7K2Q`, the
arrival window and three next steps: for an emergency, the callback within 10 minutes and the arrival time; for
other requests, when Rosetta will confirm the window, the text before the tech arrives, and a price before any work
or a written estimate within two business days. The draft is deleted.

### Projects and reviews

`projects.html` builds the ten cards from `PROJECTS` with their front elevations, a scope of work in a `<details>`
element, the finish month, days on site and size. The filter buttons (`[data-filter]`, `aria-pressed`) show
one type and announce the count; the choice goes in the address (`projects.html?type=storm`). The reviews below are
filtered too. The home page shows the three newest five-star reviews, and `[data-review-avg]` the average.

Project and review dates roll forward: each project is dated in the latest year that puts its review before today,
so the newest work is always recent while a June hailstorm still finishes in June.

### Crew

`about.html` draws the six people in `CREW` with `portrait()`: skin and hair colors, a hair style, a cap or hard hat,
glasses, a beard and a shirt color. Years with the company are worked out from `since` and today.

### Back to top

A square amber button appears after you scroll about one screen. It respects reduced motion and moves focus to the main
content. It is the separate block at the end of `main.js`; delete that block and the `.back-to-top` styles to
remove it.

### Previewing another date

Add `?now=YYYY-MM-DDTHH:MM` (Central time) to any page to see it at another date and time: the arrival time,
office status, closures, season, plan dates, arrival windows, years and project dates all follow it, for example
`schedule.html?now=2027-07-05T09:00`. Without it, everything uses the visitor's current time converted to Central.

## Forms

| Form | Where | Validates |
|------|-------|-----------|
| ZIP check | `index.html`, `contact.html` | Five digits |
| Roof estimator | `roofing.html` | Footprint 600–6,000 sq ft (clamped) |
| Repair or replace | `heating-cooling.html` | Age 0–40 years, quote $50–$20,000 |
| Savings | `heating-cooling.html` | Yearly costs $0–$10,000; a saving only when the new rating is higher |
| Payment calculator | `financing.html` | Amount $1,000–$60,000, APR 0–29.99% |
| Service request | `schedule.html` | Service, urgency, street, a ZIP in the service area, an arrival window, name, US phone, optional email (required for email replies), contact method |
| Contact | `contact.html` | Name, email, optional US phone, a message of 10 characters or more |

Errors are shown under each field (`[data-error]`, tied to the field with `aria-describedby`), the field gets
`aria-invalid="true"` and focus moves to the first problem. **The demo forms don't send anything** until you
connect them. Connect them in `main.js` where the comment says so, and show the confirmation only when your service
answers OK. With [Formspree](https://formspree.io):

```js
const data = new FormData(form);
data.set('photos', photos.join(', '));
fetch('https://formspree.io/f/your-id', {
  method: 'POST',
  body: data,
  headers: { Accept: 'application/json' }
}).then((r) => { if (r.ok) showSuccess(); else showError(); });
```

For the service request, put this in the `submit` handler of section 13 before the confirmation is built (the
fields are named `service`, `urgency`, `street`, `zip`, `city`, `slot`, `name`, `phone`, `email`, `contact`, `notes`
and `plan`; the photo names are in `photos`). For the contact form, do the same in section 16 (`name`, `email`,
`phone`, `topic`, `message`). `contact.html?topic=billing` preselects the topic (`question`, `billing`, `plan`,
`warranty`, `careers`). To accept real photos, switch the request to a form service that takes file uploads.

## Saved data (localStorage)

| Key | Shape | Written by | Validated on read |
|-----|-------|-----------|-------------------|
| `rafter:roof-estimate` | `{ "footprint": 1600, "pitch": "standard", "material": "asphalt", "stories": 1, "layers": 1 }` | Roof estimator | Footprint rounded to the step and clamped; pitch and material must be known keys and the material must suit the pitch; stories and layers 1–3 |
| `rafter:storm-checklist` | `["granules", "stains"]` | Storm checklist | Must be an array; unknown ids are ignored |
| `rafter:request-draft` | `{ "v": 1, "at": "<ISO time>", "step": 2, "f": { "service": "no-heat", "zip": "61107", "photos": ["leak.jpg"], … } }` | Service request | Version 1 only, a valid time, step 1–4, text cut to 500 characters, up to 6 photo names of 120 characters; choices must be known keys and the slot must still be offered |
| `rafter:zip` | `"61107"` | ZIP checks | Five digits |

All access goes through one `safeStorage` object: when the browser blocks storage (a sandboxed frame, strict
privacy settings) or it is full, values are kept in memory for the page view, so the features still work. To reset,
clear the site's data in the browser, or run `localStorage.removeItem('rafter:request-draft')` in the console.

## SEO and sharing

Each page has its own `<title>`, meta description, Open Graph tags, `theme-color` and favicon in its `<head>`.
`og:image` points at `assets/img/og-image.png` with a relative path; social sites need an absolute URL, so change
it on every page once you know your domain:

```html
<meta property="og:image" content="https://www.example.com/assets/img/og-image.png">
```

Consider adding a `sitemap.xml`, a `robots.txt` and `RoofingContractor` or `HVACBusiness` structured data (JSON-LD)
with your real address, phone, hours and license numbers.

## Accessibility

- Skip link, landmarks, one `<h1>` per page and a logical heading order.
- The mobile menu sets `aria-expanded`, closes with Escape and returns focus to its button.
- Visible focus outlines in signal red; text and buttons meet WCAG AA contrast, on paper and on blue.
- Choice cards and segmented buttons are real radio buttons and checkboxes inside labels; filter buttons use
  `aria-pressed`; the current step has `aria-current="step"`.
- Results that change (arrival times, estimates, verdicts, savings, payments, ZIP answers, counts) are in polite live
  regions.
- Each SVG drawing has a title or `aria-label`, or is hidden when it's decoration.
- Removing a photo moves focus to the next Remove button, the one before, or the file picker.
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
| The arrival time, season or plan dates look wrong | They use Rockford time (`TIME_ZONE`). Check with `?now=`, and change `TIME_ZONE` for another city. |
| The emergency time is too short or long | Change the minutes in `DISPATCH` and `ON_CALL`, and the outer-area `ZONES.ext.extra`. |
| The request banner keeps offering an old draft | Click **Start over**, or remove `rafter:request-draft` from localStorage. |
| A ZIP code says "not yet" | Add it to `SERVICE_AREA` with a zone and a free tile position. |
| Prices on the cards don't match the estimator | The estimator reads `ROOF_MATERIALS`; the card and table text is in the HTML. Update both. |
| Forms show the confirmation but nothing arrives | They aren't connected yet. See [Forms](#forms). |
| A shared link shows no image | Set an absolute `og:image` URL. |

## License

MIT. The code and all included artwork are free for personal and commercial use. See `LICENSE.txt`.

Oswald and PT Sans are licensed under the SIL Open Font License and served by Google Fonts.

Vossberg Roof & Air, its crew, customers, reviews, projects and license numbers are fictional. Any resemblance to
real people or businesses is a coincidence.
