# Plotline documentation

## Overview

Plotline is a multi-page marketing website for a fictional business intelligence tool: it connects to a team's
spreadsheets, databases and business apps and turns plain-English questions into dashboards, scheduled reports and
alerts. The company, Plotline, Inc., is based at 310 Campbell Avenue SW in Roanoke, Virginia, and works in Eastern
time. The site is built with HTML5, Tailwind CSS v4 and a little vanilla JavaScript, in a light, editorial "Swiss
data" style: white and warm gray paper, ink rules, a twelve-column grid, one vermilion signal color and charts drawn
in inline SVG. This is version 1.0.0. See the template page at
[freeframe.dev/templates/plotline](https://freeframe.dev/templates/plotline), which links to the live demo.

## Quick start

1. Unzip the download.
2. Open `index.html` in a browser, or serve the folder so the pages load the way they will on a host:

   ```sh
   python3 -m http.server 8080
   # then open http://localhost:8080
   ```

No install or build step is needed to view or edit content. Fonts load from Google Fonts, so you need an internet
connection to see the real typefaces. Rebuilding the CSS (only needed after you use Tailwind classes that aren't in
the compiled file yet) needs Node 24; see [Building and deploying](#building-and-deploying).

## Pages

| File | Purpose | Notable sections and features |
|------|---------|-------------------------------|
| `index.html` | Home | "What's new" link, live dashboard with a 7/30/90 day switch, customer quotes, connectors grid, how it works, use case tabs, call to action |
| `product.html` | Product tour | Query bar demo, dashboard grid example, scheduled report preview, alert threshold demo, roles table and share settings |
| `integrations.html` | Integrations | Search, category filters, 24 sources with drawn glyphs, connection modes |
| `pricing.html` | Pricing | Monthly/yearly switch, seat slider, four plans, comparison table, billing FAQ |
| `customers.html` | Customer stories | Team type filter, six stories with a drawn mark, three stats and a before-and-after chart |
| `changelog.html` | Changelog | Latest release summary, type filter (New, Improved, Fixed), 12 dated releases |
| `company.html` | About | Story, principles, eight team portraits, office map with live hours, careers with filters |
| `security.html` | Security and privacy | What each connection mode stores, practices, IT questions, vulnerability reports |
| `demo.html` | Book a demo or start a trial | Demo or trial choice, time slot picker, validated form, saved draft, confirmation |
| `404.html` | Not found | A chart that drops off the axis, links to the main pages |

## Project structure

```text
plotline/
  index.html ... 404.html   the ten pages (header and footer are repeated in each)
  assets/
    css/style.css           compiled Tailwind CSS (generated; don't edit by hand)
    js/data.js              all content and settings the scripts read (window.PLOTLINE)
    js/main.js              every interaction: charts, dashboard, query bar, filters, pricing, forms
    img/favicon.svg         the Plotline mark
    img/og-image.svg        social image source
    img/og-image.png        social image (1200 x 630) used by og:image
  src/input.css             Tailwind source: design tokens (@theme) and a small set of components
  package.json              scripts to rebuild the CSS
  README.md                 short introduction
  DOCS.md                   this guide
  CHANGELOG.md              the template's own changelog
  LICENSE.txt               MIT license (in the download)
```

## Customizing

### Brand and colors

All colors are Tailwind theme tokens in the `@theme` block of `src/input.css`. The ones that matter most:

| Token | Default | Used for |
|-------|---------|----------|
| `--color-paper` | `#ffffff` | Page background and cards |
| `--color-stone` | `#f3f1ec` | Warm gray bands and panels |
| `--color-ink` | `#141413` | Text, rules, borders, the night band |
| `--color-ink-soft`, `--color-ink-faint` | `#45433e`, `#66625a` | Secondary text and captions (AA on paper and stone) |
| `--color-signal` | `#d63c1a` | Buttons, links, the highlighted series in charts |
| `--color-signal-strong` | `#b02f12` | Hover, small signal text on gray |
| `--color-c1` ... `--color-c6` | vermilion, ink, cobalt, ochre, teal, stone gray | The chart palette, used only in charts and legends |

To change the signal color, edit both the token and the matching value in `main.js`, because SVG charts are drawn
with literal colors:

```css
--color-signal: #2f5bd3;
--color-c1: #2f5bd3;
```

```js
var COLOR = { c1: '#2f5bd3', c2: '#141413', c3: '#2f5bd3', c4: '#b8860b', c5: '#237a6d', c6: '#a39d90' };
```

Check that white text on the new signal color still reaches 4.5:1. The favicon, logo marks and `og-image.svg` also
use the hex values directly.

### Typography

Two Google Fonts are loaded by a `<link>` in each page's `<head>`:

- **Pathway Extreme** (headings and UI). Headings use the narrower width axis through
  `font-variation-settings: "wdth" 88` in `src/input.css`.
- **Chivo Mono** (numbers, labels, axis text, code), applied with the `font-mono`, `num` and `label` classes.

To swap them, change the `<link>` URL in every page and the `--font-sans` and `--font-mono` tokens:

```css
--font-sans: "Your Sans", ui-sans-serif, system-ui, sans-serif;
--font-mono: "Your Mono", ui-monospace, monospace;
```

### Content

Page copy is plain HTML in each file. Everything the interactive parts read lives in `assets/js/data.js` on the
`window.PLOTLINE` object:

| Key | What it holds |
|-----|---------------|
| `COMPANY` | Name, address, phone, email and `timeZone` (`America/New_York`) |
| `DASH` | The hero dashboard: `REVENUE`, `ORDERS`, `SESSIONS` (180 daily values each, oldest first, the last one is yesterday), `RANGES`, `DEFAULT_RANGE`, `CHANNELS` and `CHANNEL_SHARE` |
| `QUERIES`, `QUERY_WORKSPACE` | The questions the query bar understands and the data for each chart |
| `REPORT`, `ALERT` | Delivery times for the report scheduler; the alert slider's range and default |
| `INTEGRATIONS`, `INT_CATEGORIES`, `INT_MODES` | The integrations directory |
| `PLANS`, `SEATS` | Per-seat prices (monthly and yearly) and the seat slider's range |
| `CASES`, `TEAM_TYPES` | Customer stories, their stats and chart data (also used by the home page tabs and quotes) |
| `RELEASES`, `CHANGE_TYPES`, `NEW_DAYS` | Changelog entries and the "New" badge window |
| `TEAM`, `JOBS`, `JOB_TEAMS`, `JOB_PLACES` | People, their portrait settings, and open roles |
| `DEMO`, `TEAM_SIZES`, `DEMO_SOURCES` | Demo slot rules and the form's choices |

Example: add an integration. Give it a new `id`, one of the `INT_CATEGORIES` keys and one of the `INT_MODES` keys:

```js
{ id: 'forms', name: 'Online forms', cat: 'marketing', mode: 'sync', refresh: 'Hourly', desc: 'Form responses as rows, one table per form.' }
```

Then add a glyph for it to `GLYPHS` in `main.js` (24 x 24, stroked paths); without one it gets a plain circle. The
count in the integrations hero ("24 kinds of data") and the "Live query / Scheduled / Upload" counts are written in
`integrations.html`, so update them too.

Example: add a release. Put the newest first in `RELEASES`; dates are `YYYY-MM-DD`:

```js
{ version: '4.7', date: '2027-01-12', title: 'Calendar heat maps', items: [['new', 'A heat map chart for any daily metric.']] },
```

Several numbers appear in both the data and the HTML so the page reads correctly before the script runs (the
dashboard's default 30-day KPIs, the first query's title, the latest release in the hero). If you change the data,
update those texts too, or leave them: the script replaces them on load.

### Images and artwork

There are no photos. Everything is drawn in SVG:

- Charts are generated by `main.js` from the data (`lineChart`, `barChart`, `barList`, `sparkline`).
- The "how it works" illustrations, the dashboard example on the product page, the office map and the 404 chart are
  inline SVG in the HTML.
- Integration glyphs (`GLYPHS`), customer marks (`MARKS`) and team portraits (`portrait()` from each person's
  `look` in `TEAM`) are drawn by `main.js`.

To use real headshots, replace `portrait(p.look)` in `initTeam()` with an `<img>` in a square frame (1:1, at least
400 x 400). Customer logos go in place of `mark()` at 44 x 44.

The social image is `assets/img/og-image.png` (1200 x 630), made from `og-image.svg`. Edit the SVG and export it
again with any SVG-to-PNG tool. The favicon is `assets/img/favicon.svg`.

### Navigation, header and footer

The header and footer are repeated in every page. To add a page, copy an existing page, change its `<title>`,
description and `<main>`, and add the link to the desktop nav (`nav-link`), the mobile menu (`m-link`) and the
footer in every file. Mark the current page with `aria-current="page"` on its links. Security is in the mobile menu
and footer only, to keep the desktop bar short.

## Features

### Hero dashboard

`initDashboard()` in `main.js`, markup in `index.html` under `[data-dash]`.

- The **7D / 30D / 90D** buttons (`[data-range]`) show the last 7, 30 or 90 values of `DASH.REVENUE`,
  `DASH.ORDERS` and `DASH.SESSIONS` and compare them with the same number of days before. Days are counted back
  from yesterday in Eastern time, so the dates on the axis are always current while the numbers stay the same.
- KPI tiles (`[data-kpi]`): revenue, orders, average order value (revenue / orders) and conversion
  (orders / sessions), each with the change on the previous period and a sparkline.
- The revenue chart draws this period as a filled line and the period before as a dashed gray line. Hover for a
  tooltip; focus the chart (Tab) and use Left, Right, Home and End to move day by day, with each day read out in a
  live region; Escape hides the tooltip.
- "Revenue by channel" splits the period's revenue by `CHANNEL_SHARE[range]`.
- The chosen range is saved (see [Saved data](#saved-data-localstorage)).

With the shipped data the values are:

| Range | Revenue | Change | Orders | Avg. order value | Conversion |
|-------|---------|--------|--------|------------------|------------|
| 7D | $30,547 | +1.8% | 801 | $38.14 | 3.05% |
| 30D | $136,434 | +11.6% | 3,539 | $38.55 | 2.98% |
| 90D | $374,114 | +29.7% | 9,688 | $38.62 | 2.91% |

To show your own product's numbers, replace the three arrays (keep 180 values, or at least twice the longest range).

### Use case tabs

`initUseCases()`. A tab list (arrow keys, Home and End) on the home page; each tab names a story id from `CASES`
in `data-case` and shows its headline, quote, first stat and chart.

### Query bar

`initQuery()`, markup in `product.html` under `[data-query-form]`. Type a question and press **Ask**, or pick a
suggestion. The question is lowercased, punctuation is dropped, and each entry in `QUERIES` matches when every group
in its `match` list has at least one word found in the question (a plain substring, so "region" also finds
"regions"). If several match, the one with the most groups wins; on a tie, the first in the list. Examples: "what
were sales by territory?" shows **Revenue by region last quarter**; "how many dogs" shows the no-match panel with
the suggestions. An empty question shows "Type a question, or pick one below."

Each entry sets `chart` (`bar`, `hbar`, `line` or `stack`), `unit` (`usd`, `usdk`, `pct`, `count`, `k`, `days`,
`h`), its data and a `period` worked out from today:

| `period` | Shown as (on Dec 13, 2026) |
|----------|---------------------------|
| `lastQuarter` | Q3 2026 (Jul 1 – Sep 30, 2026) |
| `last6Months` | Jun – Nov 2026, with month labels |
| `last12Months` | Dec 2025 – Nov 2026 |
| `last26Weeks` | Jun 8 – Dec 6, 2026 (weeks starting Monday, ending last Sunday) |
| `last30Days` | Nov 13 – Dec 12, 2026 |

`reads` is the line shown under "Plotline read this as", with `{period}` filled in. The question asked is kept in
the URL as `?q=` so a link opens the same chart (up to 120 characters). Line charts can be read with the arrow keys
like the dashboard; every chart also has a hidden data table for screen readers.

### Scheduled reports

`initReports()`. Choose **Daily** (weekdays), **Weekly** (Mondays) or **Monthly** (the first Monday of each month)
and a time from `REPORT.TIMES`; the next three deliveries after now, in Eastern time, are listed. On Sunday,
Dec 13, 2026 at 11:00 a.m. Eastern, weekly at 8:00 a.m. lists Monday, December 14, 21 and 28, 2026; daily lists
December 14, 15 and 16; monthly lists January 4, February 1 and March 1, 2027.

### Alerts

`initAlert()`. The slider (`ALERT.MIN` to `ALERT.MAX`, default `ALERT.DEFAULT` = 95) sets a line on the last 30 days
of `DASH.ORDERS`; bars below the line turn vermilion and the text counts them: 3 days at 95, 14 days at 110.

### Integrations directory

`initIntegrations()`. Search matches the name, description, category and connection mode. Category buttons show
their counts. The filters are kept in the URL (`?category=finance&q=spreadsheet`) and only known category keys are
accepted. "Show all sources" clears both.

### Pricing and seat calculator

`initPricing()`. The billing switch (`[data-billing]`, yearly by default) and the seat slider (`SEATS.MIN` to
`SEATS.MAX`, default 12) update every plan: Team and Business show the per-seat price, the monthly total and what is
billed. Starter is free up to `PLANS.starter.maxSeats` (3); Enterprise shows volume pricing from
`PLANS.enterprise.fromSeats` (50). With 12 seats: Team $180 a month yearly (billed $2,160 once a year) or $228 a
month monthly; Business $336 or $408. The savings line compares Team monthly and yearly ($576 a year for 12 seats).
The plan buttons carry the current values to the request form: `demo.html?kind=trial&plan=team&seats=12` for Team,
`demo.html?plan=business&seats=12` for Business and Enterprise. `?billing=monthly&seats=30` in
the URL sets both on load. The choice is saved.

### Customer stories

`initCustomers()`. Filter buttons come from `TEAM_TYPES`; `?team=nonprofit` opens filtered. Each story's chart is a
line (`type: 'line'`) or bars (`type: 'bar'`), gray before `switchAt` and vermilion after, with a hidden table.

### Changelog

`initChangelog()`. Releases render from `RELEASES` with type filters (`?type=fixed` works too). The newest release
always gets a **Latest** badge. It also gets a **New** badge, on the changelog and on the home page's "what's new"
link, only while it is less than `NEW_DAYS` (30) days old; after that the home link says "Latest". The hero shows
how long ago it shipped ("5 days ago") for its first 60 days, then just the date.

### Team, office hours and careers

`initTeam()` draws a portrait for each person from `look` (`hair`: `bob`, `short`, `long`, `curly`, `bun` or
`beard`; `skin`, `hairColor`, `shirt`, `bg`; optional `glasses`). `initOffice()` shows "Open now, until 5:30 p.m.
Eastern" or "Closed now, opens tomorrow at 9:00 a.m. Eastern" from `OFFICE` in `main.js` (weekdays 9:00 a.m. to
5:30 p.m.), skipping company holidays. `initCareers()` filters `JOBS` by team buttons and the location select.

### Security page modes

`initStoreModes()` switches the "What Plotline keeps" panels between **Live query**, **Scheduled sync** and **File
upload**. The text is in `security.html`.

### Menu, header and motion

The mobile menu button toggles `#mobile-menu` (`aria-expanded`, Escape closes it and returns focus). Sections with
`reveal` fade in once as they scroll into view; with reduced motion they show at once. The header gains a rule
once you scroll.

### Keeping the demo current

Nothing dated goes stale:

- **Dashboard and alert dates** count back from yesterday in Eastern time.
- **Query periods** (last quarter, last 6 or 12 months, last 26 weeks, last 30 days) are worked out from today.
- **Report deliveries** and **demo slots** are the next ones after now.
- **Company holidays** are rules, not dates (`holidays(year)` in `main.js`): New Year's Day, Memorial Day,
  Juneteenth, Independence Day, Labor Day, Thanksgiving and the day after, Christmas Eve and Christmas Day, with a
  weekend date observed on the Friday before or the Monday after. Demo slots and office hours skip them.
- **The "New" badge** follows `NEW_DAYS`; past releases keep their real dates.
- **The copyright year** is filled in from today (`[data-year]`).

`?now=YYYY-MM-DDTHH:MM` (read as Eastern time) on any page pretends it is another moment, which helps when
reviewing. Set `ALLOW_NOW_PARAM = false` at the top of `main.js` to turn it off on a live site.

## Forms

`demo.html` has one form (`[data-demo-form]`), handled by `setupForm()` and `initDemo()` in `main.js`.

- **What would you like?** A 45-minute demo call or a 14-day trial workspace. `?kind=trial` (used by every "Start
  a trial" link) preselects the trial.
- **Pick a time** (demo only): the next `DEMO.DAYS` (5) office days after today, with starts at `DEMO.SLOT_TIMES`
  (10:00 a.m. to 3:00 p.m. Eastern). Some slots show as taken by a fixed rule (`slotTaken(day, i)`), so every visitor
  sees the same calendar on the same day. Visitors in another time zone also see the time in their own zone. On
  Sunday, Dec 13, 2026 the days are Monday, Dec 14 to Friday, Dec 18, and the taken slots are Dec 15 at 2:00 p.m.,
  Dec 16 at 12:00 p.m., Dec 17 at 10:00 a.m. and Dec 18 at 3:00 p.m.
- **Required fields:** first and last name, work email (checked for a valid format), company, team size and at
  least one "Where does your data live today?" box. The question box is optional (600 characters, with a counter).
- Errors show under each field and in a summary at the top; focus moves to the first problem.
- **Success:** the form is replaced by a confirmation with a reference such as `PL-4RZCSE`. A demo shows the booked
  time ("Monday, December 14, 2026 at 10:00 a.m. Eastern") and what happens next; a trial shows the workspace address
  made from the company name (`stonefly-outfitters.plotline.example`) and the end date, 14 days from today.
- `?plan=team&seats=12` (from the pricing page) adds a note: "You were looking at Team for 12 seats."

The form doesn't send anything until you connect it. To use a form service such as Formspree, give the form an
`action` and replace the success step in `setupForm()` with a request, showing the confirmation only when it
answers OK:

```js
form.addEventListener('submit', async function (e) {
  // ...after validation passes:
  const res = await fetch('https://formspree.io/f/your-id', {
    method: 'POST',
    body: new FormData(form),
    headers: { Accept: 'application/json' }
  });
  if (res.ok) { /* show the [data-demo-done] panel, as onSuccess does now */ }
  else { /* show an error in [data-form-summary] */ }
});
```

The chosen slot is posted in the hidden `slot` field as `YYYY-MM-DDTHH:MM` Eastern. A real booking system should
check the slot is still free before confirming.

## Saved data (localStorage)

Every read and write goes through one `safeStorage` object in `main.js`. When storage is blocked (sandboxed frames,
strict privacy settings) it keeps values in memory for the page view, so nothing breaks.

| Key | Shape | Validated on read |
|-----|-------|-------------------|
| `plotline:range` | `'7d'`, `'30d'` or `'90d'` | Must be a key of `DASH.RANGES`, else `DEFAULT_RANGE` |
| `plotline:pricing` | `{ "billing": "monthly" \| "yearly", "seats": 1-100 }` | Billing must be one of the two; seats a whole number in range |
| `plotline:demo-draft` | `{ "v": 1, "kind", "first", "last", "email", "company", "size", "sources": [], "message" }` | Strings are cut to 600 characters, `size` must be a `TEAM_SIZES` key, `sources` are filtered to `DEMO_SOURCES` keys |

The draft is saved as you type, restored on the next visit with a "We kept the details you typed last time" note and
a **Clear draft** button, and removed when the request is sent. The picked time slot isn't saved, because slots
change from day to day. To reset everything, clear the site's storage in the browser, or run
`localStorage.removeItem('plotline:demo-draft')` in the console.

## SEO and sharing

Each page has its own `<title>`, meta description, Open Graph tags and `theme-color` in its `<head>`. `og:image`
points at `assets/img/og-image.png`; most social sites need an absolute URL, so on a live site change it to the full
address, for example `https://www.example.com/assets/img/og-image.png`, and add `<link rel="canonical">` and
`og:url` per page. Add a `sitemap.xml` listing the nine pages (not `404.html`) and a `robots.txt` that points to it.
Most hosts serve `404.html` for missing pages automatically; on others, set it as the error page.

## Accessibility

- A skip link, landmarks (`header`, `nav`, `main`, `footer`), one `h1` per page and a logical heading order.
- Visible focus outlines in the signal color, and text colors that meet WCAG AA on paper and stone.
- Toggle buttons use `aria-pressed`; the use case tabs follow the tabs pattern; the mobile menu uses
  `aria-expanded` and closes with Escape.
- Charts are `aria-hidden` SVG with a text equivalent: a hidden data table, a list, or (for the dashboard and line
  charts) keyboard reading with a live region.
- Filters, totals and form results are announced in a polite live region.
- Animations are off when the visitor prefers reduced motion.

When editing, keep one `h1` per page, give new inputs a `<label>`, keep `aria-describedby` pointing at error and hint
ids that exist, and check contrast if you change colors.

## Building and deploying

The compiled CSS is included, so you only need to rebuild after adding Tailwind classes that aren't used anywhere
yet. With Node 24:

```sh
npm install
npm run build    # writes assets/css/style.css
npm run watch    # rebuilds on every save
```

Tailwind scans the HTML and `assets/js/*.js`, so a class used only in a JavaScript string still has to be written
out in full there.

To publish, upload the folder (without `node_modules`) to any static host: Netlify Drop, Cloudflare Pages, GitHub
Pages or ordinary web hosting. There is no server code.

## Troubleshooting

- **Fonts look like Arial or Courier.** Google Fonts didn't load: check the connection, or that a content security
  policy allows `fonts.googleapis.com` and `fonts.gstatic.com`.
- **A new class has no effect.** It isn't in the compiled CSS yet. Run `npm run build`.
- **The dashboard opens on a different range than expected.** It remembers the last range picked. Remove
  `plotline:range` from local storage to see the default.
- **A demo slot shows as taken that you want free.** Change or remove `slotTaken()` in `main.js`; connect a real
  calendar for live availability.
- **Dates look a day off.** Everything is worked out in `COMPANY.timeZone`. Change it in `data.js` if your business is
  in another zone; holidays and office hours follow it.
- **A typed question doesn't match.** Add words to that entry's `match` groups in `QUERIES` (every group needs one
  word present).
- **The query bar link opens the no-match panel.** A `?q=` from an old link that no entry matches now; that's
  expected.

## License

MIT. The code and all included artwork are free for personal and commercial use; see `LICENSE.txt` in the
download.

Pathway Extreme and Chivo Mono are provided by Google Fonts under the SIL Open Font License.

Plotline, its customers, team, integrations and the people quoted are fictional; the customer marks, integration
glyphs and portraits are original drawings, not real logos or people.
