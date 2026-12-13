# Spruce documentation

## Overview

Spruce is a ten-page website for a residential house cleaning and maid service. The demo business is
Tidybird Home Cleaning, a fictional team of twelve cleaners with an office on McClintock Drive in Tempe,
Arizona, cleaning homes in Tempe, Mesa, Gilbert, Chandler, Ahwatukee and south Scottsdale. It is built
with plain HTML5, Tailwind CSS v4 and one vanilla JavaScript file, with no framework and no build step
needed to view it. Visitors get an instant itemized price, compare cleans room by room, see what a
recurring plan saves, check their ZIP code for the earliest open day and book a clean in five steps. This
guide covers version 1.0.0. See the template page at https://freeframe.dev/templates/spruce for the live
demo.

## Quick start

1. Unzip the download.
2. Open `index.html` in a browser, or serve the folder so links behave as they will online:

```sh
python3 -m http.server 8080
```

3. Visit `http://localhost:8080`.

The fonts load from Google Fonts, so they need an internet connection. To change styles you rebuild the
CSS with Node 24 (see [Building and deploying](#building-and-deploying)); viewing and editing HTML and
JavaScript needs nothing installed.

## Pages

| File | Purpose | Notable sections and features |
|------|---------|-------------------------------|
| `index.html` | Home | Quick price widget, next opening badge, three cleans, add-ons, how it works, promise, reviews, ZIP check |
| `services.html` | Services | Standard, deep and move-in/move-out cleans, side-by-side comparison table, room-by-room checklists with a clean filter, print, what we don't do |
| `pricing.html` | Pricing | Instant estimate with every option, itemized total, shareable link, how prices are worked out, payment and cancellation terms |
| `plans.html` | Recurring plans | Weekly, every two weeks and every four weeks, savings by home size, next six visits with holiday moves, skips and pauses, plan questions |
| `book.html` | Book a clean | Five-step booking, live summary, ZIP check, team days, arrival windows, saved draft, confirmation |
| `team.html` | Our team | Team portraits and bios, why the same cleaner matters, hiring steps, job application form |
| `service-area.html` | Service area | ZIP code lookup, area map, every ZIP code by area with its days and earliest opening |
| `faq.html` | FAQ | Twenty questions with search and topic filters |
| `contact.html` | Contact | Phone, email and office, open-now status, office hours, next holiday note, contact form, key drop-off |
| `404.html` | Page not found | Friendly message and links to the main pages |

## Project structure

```text
spruce/
  index.html              Home page
  services.html           Cleans, comparison table and checklists
  pricing.html            Instant price estimate
  plans.html              Recurring plans and next visits
  book.html               Five-step booking
  team.html               Team and job application
  service-area.html       ZIP code lookup and areas
  faq.html                Searchable questions
  contact.html            Contact form and office hours
  404.html                Missing-page recovery
  assets/
    css/style.css         Compiled Tailwind stylesheet (generated, don't edit)
    js/main.js            Business data, prices, dates and every interaction
    img/                  SVG artwork, team portraits, favicon and social image
  src/input.css           Tailwind import, design tokens and shared components
  template.json           Catalog metadata and version
  package.json            CSS build and watch commands
  README.md               Short introduction and quick start
  CHANGELOG.md            Release notes
  DOCS.md                 This guide
  LICENSE.txt             MIT license
```

## Customizing

### Brand and colors

The design tokens live in the `@theme` block at the top of `src/input.css`. The colors that matter:

| Token | Use |
|-------|-----|
| `--color-glass-50` to `--color-glass-900` | Sea-glass teal, the primary color. `glass-600` and `glass-700` are buttons and links |
| `--color-lemon-50` to `--color-lemon-400`, `--color-lemon-700` | Lemon accent: highlighters, sparkles, the lemon button |
| `--color-coral-50` to `--color-coral-400`, `--color-coral-700` | Coral touches in art, tags and warnings |
| `--color-ink`, `--color-body`, `--color-muted` | Headings, body text and secondary text |
| `--color-line`, `--color-mist`, `--color-mist-dark`, `--color-paper` | Borders and light backgrounds |

To change the brand color, replace the `glass` scale with your own, keeping light values at 50 and dark
values at 900 so text contrast stays the same:

```css
@theme {
  --color-glass-600: #0f7f72;
  --color-glass-700: #0f665d;
}
```

Shared components (`.btn`, `.card`, `.choice`, `.day`, `.slot`, `.faq`, `.tag`, `.stepper` and more) are
in the `@layer components` block in the same file. Run `npm run build` after any change.

The SVG artwork uses the same colors as fixed hex values. If you change the palette, search the files in
`assets/img/` and the inline icons for the old hex codes (for example `#0f7f72` and `#fbd11e`).

### Typography

Headings use Varela Round and body text uses Assistant. Both load from Google Fonts with a `<link>` in the
`<head>` of every page:

```html
<link href="https://fonts.googleapis.com/css2?family=Assistant:wght@400..700&amp;family=Varela+Round&amp;display=swap" rel="stylesheet">
```

To swap fonts, change that link on every page and the `--font-display` and `--font-sans` tokens in
`src/input.css`, then rebuild the CSS.

### Content

Text lives in the HTML files. The data the interactive parts use lives at the top of `assets/js/main.js`,
in section 1, "Business settings":

| Constant | What it holds |
|----------|---------------|
| `BUSINESS` | Name, time zone (`America/Phoenix`), phone and the `TB` prefix for references |
| `OFFICE_HOURS` | Office hours per weekday (0 is Sunday, `null` is closed) |
| `HOLIDAYS`, `EXTRA_CLOSED` | Holiday rules worked out for every year, plus one-off closed dates |
| `WINDOWS` | Arrival windows, the weekdays each is offered and whether a long clean can start in it |
| `BOOKING` | The 2 pm cutoff, days shown in the day picker, the demo's share of booked windows, the draft key |
| `PRICING`, `BEDROOMS`, `BATHROOMS`, `SIZES` | The standard clean price and the choices for each home detail |
| `CLEAN_TYPES` | Standard, deep and move-out: price factor, minimum and add-ons they include |
| `FREQUENCIES` | Plan discounts and visits a year |
| `ADDONS`, `PETS`, `ECO` | Extras and their prices |
| `DEFAULT_HOME` | The home the calculators start with |
| `ZONES`, `ZIPS` | Service areas, their cleaning days and every ZIP code covered |
| `LEVELS`, `CHECKLIST` | Room-by-room tasks and the lightest clean that includes each one |

Prices show in many places in the HTML too. Elements with `data-price-of` (for example
`data-price-of="addon:oven"`, `data-price-of="pets:one"`, `data-price-of="from:deep"`) are filled from the
constants when the page loads, so a price change in `main.js` reaches them. Prose prices, such as "A
standard clean starts at $89" on `pricing.html`, are plain text: search the HTML when you change prices.

To add an add-on, add it to `ADDONS` and add a matching checkbox to the add-on lists in `pricing.html`
(`name="q-addons"`) and `book.html` (`name="addons"`):

```js
var ADDONS = {
  // ...
  fans: { label: 'Ceiling fans up close', price: 20, note: 'Blades wiped one by one' }
};
```

```html
<label class="choice"><input type="checkbox" name="addons" value="fans"><span class="choice-box flex items-center gap-3"><span class="min-w-0 flex-1 font-bold text-ink">Ceiling fans up close</span><span class="font-bold text-glass-700" data-price-of="addon:fans">$20</span><span class="tag tag-glass" data-included="fans" hidden>Included</span></span></label>
```

To add a ZIP code, add it to `ZIPS` with its city, zone and a short area name. To add an area with its own
days, add a zone to `ZONES` and a card for it on `service-area.html` (copy one with `data-zone-next`).

Team members are written into `team.html` as cards; the portraits are `assets/img/team/*.svg`. Reviews are
on `index.html`.

### Images and artwork

All artwork is SVG and included: the hero house (`hero-home.svg`), one scene per clean
(`clean-standard.svg`, `clean-deep.svg`, `clean-moveout.svg`), recurring plans (`plan-recurring.svg`),
one per room (`room-kitchen.svg`, `room-bathroom.svg`, `room-bedroom.svg`, `room-living.svg`) and the team
portraits in `assets/img/team/`. The small add-on icons are inline SVG in the HTML.

To use photos instead, keep the shapes the layout expects: the hero art is about 6:5, the clean scenes
and room art sit in wide rounded tiles (about 3:2 and 1:1), and portraits are square. Give every content
image a useful `alt`.

The social image is `assets/img/og-image.png` (1200 by 630), made from `assets/img/og-image.svg`. Edit the
SVG, export a 1200 by 630 PNG with any editor or browser screenshot, and replace the PNG. The favicon is
`assets/img/favicon.svg`.

### Navigation, header and footer

The header (top bar, logo, menu, "Book a clean" button) and the footer (office hours, address, newsletter)
are repeated in every HTML file. To add a page, copy a similar page, then add a link to the desktop menu
(`.nav-link`) and the mobile menu (`.mobile-link`) on every page. Mark the current page's links with
`aria-current="page"`.

The footer and contact page office hours are lists with `data-hours`; each row has `data-day` (0 to 6).
Keep them in step with `OFFICE_HOURS` in `main.js`, which highlights today's row.

## Features

### Dates, time zone and holidays

Everything about time is worked out in Tempe's time zone, `America/Phoenix`, which has no daylight saving
time. Holidays come from rules in `HOLIDAYS` (New Year's Day, Memorial Day, Independence Day, Labor Day,
Thanksgiving and Christmas Day), so they're right for any year and the demo never shows a past date. The
footer year, the "next opening" badges (`data-earliest`), the open-now pill (`data-open-status`) and the
holiday note on the contact page (`data-holiday-note`, shown when a holiday is within 21 days) all update
from today's date.

For testing, add `?now=YYYY-MM-DDTHH:MM` to any page URL to set "now" in Tempe wall-clock time, for
example `book.html?now=2027-11-24T15:30`.

### Availability rules

The booking form, the ZIP lookup and the "next opening" badges share these rules in `main.js` section 3:

- A booking made before `BOOKING.cutoff` (2 pm) can be for the next day; after it, the day after.
- No cleans on Sundays or holidays.
- Tempe gets teams Monday to Saturday; Mesa and Gilbert Monday, Wednesday and Friday; Chandler and
  Ahwatukee Tuesday, Thursday and Saturday; south Scottsdale Tuesday and Friday (`ZONES`).
- Windows from `WINDOWS`: 8 to 10 am and 10 am to 12 pm Monday to Saturday, 12 to 2 pm and 2 to 4 pm
  on weekdays. Deep and move-out cleans can't start in the 2 to 4 pm window.
- So the demo looks real, about 30 percent of windows show as booked, picked by a stable hash of the day,
  window and area (`windowTaken`). Set `BOOKING.demoBusyShare` to `0` when you connect real availability,
  or replace `windowTaken` with a lookup in your booking system.

### Instant price

`quote()` in `main.js` section 4 builds the itemized price that every calculator uses:

- Standard clean: `PRICING.base` ($89) + $18 a bedroom + $24 a bathroom (a half bath is $12) + the size
  band's extra.
- Deep and move-out cleans multiply that by `factor` (1.6 and 1.85) with a minimum of $219 and $269. Add-ons
  a clean includes are listed as included.
- Add-ons, pets and the eco kit are added at full price. A plan discount (20, 15 or 10 percent) comes off
  the clean only, not the extras.
- The time estimate assumes a team of two and rounds to half hours.

For the default home (3 bedrooms, 2 bathrooms, 1,500 to 1,999 sq ft, standard clean every two weeks) the
clean is $206, the discount $31 and the total $175 a visit, saving about $806 a year.

The pricing page (`[data-estimator]`) updates as you change anything, writes the choices into the URL with
`history.replaceState` so the link can be shared, and links "Book this clean" to `book.html` with the same
choices. The URL parameters are `type`, `freq`, `beds`, `baths`, `size`, `pets`, `addons` (comma-separated),
and `eco=1`. Unknown values fall back to the defaults.

The home page quick price (`[data-quick-price]`) uses the bedroom and bathroom steppers only and shows
the smallest size band, which is why it says "Standard clean from".

### Booking

`book.html` holds a five-step form (`[data-booking]`), `main.js` section 13:

1. Clean: type and how often. Deep and move-out cleans are one-time, so the plan choices are turned off for
   them.
2. Home: bedrooms, bathrooms, size and pets.
3. Extras: add-ons (ones included in the chosen clean show "Included") and the eco kit.
4. When: ZIP code, then a day from a 7-day picker (three pages, 21 days), then an arrival window. Days
   outside the area's team days, Sundays, holidays and full days are disabled with a reason read out to
   screen readers.
5. Details: address, access (home, lockbox, door code or key at the office), name, email, phone and the
   change and cancellation terms checkbox.

The summary beside the form updates with every change. "Continue" checks the current step and moves focus
to the first problem. On submit every step is checked again; the confirmation shows a reference like
`TB-7K2Q`, the clean, arrival window, address and price. `book.html?zip=85224` fills in the ZIP code, and
the pricing URL parameters prefill the clean.

### Room-by-room checklists

On `services.html`, `[data-checklists]` renders the tasks for the kitchen, bathrooms, bedrooms and living
areas from `CHECKLIST`. The "Show tasks for" buttons (`data-level`) switch between standard, deep and
move-out and set `?level=deep` or `?level=moveout` in the URL. Tasks a lighter clean leaves out show
"Deep", "Move-out" or the add-on price. "Expand all" and "Collapse all" open and close the rooms, which
are `<details>` elements; "Print checklist" opens them all and prints a clean layout without the header,
footer and buttons.

To add a task, add `{ text, level }` to a room in `CHECKLIST`, with `addon` naming an `ADDONS` key when an
add-on adds it to a lighter clean.

### Recurring plans

On `plans.html`, `[data-plan-savings]` shows the price and yearly saving of each plan for the home you set,
and `[data-plan-visits]` lists the next six visits for a plan and weekday. The first visit is the first
chosen weekday on or after the first bookable day; a visit that lands on a holiday moves to the next
working day and says so.

### Service area lookup

The ZIP check (`[data-zip-check]`) appears on the home page and `service-area.html`. It tells the visitor
whether the ZIP code is covered, which days teams visit and the earliest opening, with a link to book in
that ZIP code. `service-area.html?zip=85048` runs the check on load. Each area card shows its earliest
opening in `[data-zone-next]`.

### FAQ search and topics

On `faq.html` each question is a `<details data-faq-item="topic">`. The topic buttons
(`data-topic-filter`: `supplies`, `pets`, `access`, `cancel`, `tipping`, `products`, or `all`) and the search
box (`#faq-search`) filter the list, and a status line reads out how many questions match.
`faq.html?topic=pets` opens with a topic selected. To add a question, copy a `<details>` element and give
it one of the topics.

### Menu and motion

The mobile menu button toggles `aria-expanded`, closes with Escape and returns focus to the button. Cards
fade in as they scroll into view (`.reveal`), and the hero sparkles twinkle; both are turned off when the
visitor prefers reduced motion. A "Back to top" button appears after scrolling down two screens.

## Forms

None of the forms send anything until you connect them. They validate in the browser and show a success
message, so the demo works without a server.

| Form | Where | Checks |
|------|-------|--------|
| Booking | `book.html` | Clean type, ZIP code covered, day and window, street, name, email, phone, terms |
| Contact | `contact.html` | Name, email, message, consent box; `?topic=quote` (or `booking`, `area`, `feedback`, `other`) preselects the topic |
| Job application | `team.html` | Name, phone, email, at least one day (`data-need-one`) |
| Newsletter | Footer of every page | Email |

The contact, application and newsletter forms use `form[data-validate]` in `main.js` section 14. To
connect them to a form service such as Formspree, set the form's `action` and send it with `fetch` where
the code says "Connect here":

```html
<form action="https://formspree.io/f/your-id" method="POST" data-validate data-replace data-contact-form ...>
```

```js
fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
  .then(function (res) { if (!res.ok) throw new Error(); /* show the success panel here */ })
  .catch(function () { toast('Sorry, that didn’t send. Please call us.'); });
```

Move the lines that show the success message into the `then` so it only appears after the service
answers. The booking form has its own "Connect here" comment in its submit handler; send
`new FormData(form)` there (the price is in `quote(selection())`), or post to your booking software's API.

## Saved data (localStorage)

The booking form saves a draft so a visitor who leaves can pick up where they stopped.

| Key | Shape | When |
|-----|-------|------|
| `spruce-booking` | `{ v: 1, step, sel: { type, freq, beds, baths, size, pets, addons, eco }, zip, date, window, access, saved, street, unit, name, email, phone, "access-notes", notes }` | Saved on every change once past step 1 or once anything is typed; removed after booking or "Start over" |

When the draft is read, every value is checked: unknown clean types, ZIP codes, windows and access
choices are dropped, dates are checked, text is cut to 500 characters and a day that's no longer bookable
sends the visitor back to step 4. When the page loads with a draft, a banner offers "Resume booking" or
"Start over".

If the browser blocks storage (private modes, sandboxed frames), the draft is kept in memory for the
visit and the summary says "Draft kept for this visit only". The draft holds the visitor's contact
details on their own device; if you'd rather not, remove the text fields from `TEXT_FIELDS` in section 13.
To clear it while testing, run `localStorage.removeItem('spruce-booking')` in the browser console.

## SEO and sharing

Each page has its own `<title>`, meta description and Open Graph tags in its `<head>`. Set `og:image` to
an absolute URL once you know your domain, since social networks don't read relative paths:

```html
<meta property="og:image" content="https://www.example.com/assets/img/og-image.png">
```

Add a `<link rel="canonical">` with each page's full URL, a `sitemap.xml` listing the pages and a
`robots.txt` when you deploy. A local business site also benefits from `LocalBusiness` structured data
with your real address, phone and hours.

## Accessibility

- A skip link, one `h1` per page, and `header`, `nav`, `main` and `footer` landmarks.
- Visible focus styles on every control, including the custom choice cards, day and window buttons.
- Day and window buttons use `aria-pressed`; disabled days have an `aria-label` that gives the reason.
- Form errors are linked with `aria-describedby` and `aria-invalid`, and focus moves to the first problem.
- Live regions announce the booking step, the estimate, FAQ results and ZIP results.
- Reduced motion turns off reveal animations, sparkles and smooth scrolling.
- Text colors meet WCAG AA on their backgrounds.

When editing, keep one `h1` per page, give new inputs a `<label>`, and keep alt text on content images.

## Building and deploying

The compiled `assets/css/style.css` is included. To change styles, install Node 24 and run:

```sh
npm install
npm run build
```

Use `npm run watch` to rebuild while you edit. Tailwind scans the HTML and `assets/js/main.js` for class
names, so classes added in either are picked up.

To publish, upload the whole folder to any static host: Netlify Drop, Cloudflare Pages, GitHub Pages or
your own server. No server code is needed. Leave out `node_modules/` and `src/` if you like; the site only
needs the HTML files and `assets/`.

## Troubleshooting

- **Fonts look plain.** Google Fonts didn't load. Check the internet connection or host the fonts
  yourself and update the `<link>` and `@font-face` rules.
- **Style changes don't show.** Rebuild the CSS with `npm run build`; `style.css` is generated.
- **A new class doesn't work.** Tailwind only builds classes it finds in the HTML and `main.js`. Write
  class names in full rather than joining strings.
- **The price in the HTML doesn't match.** Prices in `data-price-of` elements come from `main.js`, but prose
  prices are plain text. Search the HTML for the old amount.
- **Every day shows as unavailable.** Check that the ZIP code is in `ZIPS`, the zone's `days` and
  `WINDOWS` overlap, and `BOOKING.demoBusyShare` is below 1.
- **The booking form starts with old details.** That's the saved draft. Choose "Start over" or remove
  the `spruce-booking` key.
- **Dates look a day off.** All dates use `BUSINESS.timeZone`. Change it to your own time zone, and
  `zoneName` to match.

## License

MIT. The code and all included artwork are free for personal and commercial use under
[LICENSE.txt](LICENSE.txt).
Varela Round and Assistant are served by Google Fonts under the SIL Open Font License.
Tidybird Home Cleaning, its team, reviews, contact details and business content are fictional.
