# Griddle documentation

## Overview

Griddle is a complete website template for a food truck that also caters, built for the fictional **Mullet Moon**,
a teal step van with a pink awning that serves Gulf seafood po'boys, Royal Red shrimp tacos and smoked mullet dip
around Pensacola, Florida, and caters parties from 20 to 300 guests. The look is loud and sunny: sign-painted
Bungee headings, sunburst yellow, Gulf teal, flamingo pink and an awning stripe, with an SVG drawing of the truck
and of every dish. Under the paint are a live "Where's the truck?" status, a weekly stop schedule with a map and
calendar files, special events, a menu with diet filters, order-ahead pickup and a catering quote builder. It is
plain HTML, Tailwind CSS v4 and one vanilla JavaScript file, version 1.0.0. See it live from the template page at
[freeframe.dev/templates/griddle](https://freeframe.dev/templates/griddle).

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
| `index.html` | Home | Hero with the truck, "Where's the truck?" board, this week's stops, four featured dishes, order-ahead steps, the next special events, catering teaser, reviews, call to action |
| `schedule.html` | Find the truck | Weekly rotation with this week's dates and calendar buttons, stop map with a place list and details, special events with type and month filters |
| `menu.html` | Menu | Six sections of dishes drawn from data, diet filters, "Hide sold out", sold-out and few-left badges, add-to-order dialog, allergy notes |
| `order.html` | Order ahead | Stop and pickup time, cart with quantities and modifiers, a list of every dish to add, name and phone, tip, tax, total, confirmation |
| `catering.html` | Catering | Four packages, quote builder with a live quote, date rules and blocked dates, saved draft, confirmation, catering FAQ |
| `about.html` | About | Story and the truck, a timeline, five crew portraits, where the food comes from |
| `reviews.html` | Reviews and press | Rating summary, topic filters, sorting, press quotes |
| `contact.html` | Contact and FAQ | Truck line, catering line and email, current status, commissary address, contact form, FAQ |
| `404.html` | Not found | An empty parking spot and links back into the site |

## Project structure

```text
griddle/
  index.html … contact.html, 404.html   the pages (header and footer are repeated in each)
  assets/css/style.css                  compiled Tailwind CSS (generated; don't edit by hand)
  assets/js/main.js                     all JavaScript: data at the top, then one section per feature
  assets/img/favicon.svg                the moon-and-mullet logo
  assets/img/og-image.svg               social image source
  assets/img/og-image.png               social image (1200 × 630) used by og:image
  src/input.css                         Tailwind source: brand tokens (@theme) and the components
  package.json                          scripts to rebuild the CSS
  README.md                             short introduction
  DOCS.md                               this guide
  CHANGELOG.md                          version history
  LICENSE.txt                           MIT license (in the download)
```

`main.js` is split into numbered sections listed at the top of the file: data, helpers, header, truck schedule,
calendar files, schedule page, menu art, cart, menu page, order ahead, catering, reviews, contact form, and a
separate back-to-top block at the end.

## Customizing

### Brand and colors

The colors live in the `@theme` block of `src/input.css` and become Tailwind utilities (`bg-gulf`, `text-sun`,
`fill-flamingo` and so on). The inline SVG drawings use the same utilities, so most artwork follows a color change.
The dish drawings made in `main.js` use the hex values in the `COL` object in section 7.

| Token | Default | Used for |
|-------|---------|----------|
| `--color-shell` / `--color-shell-deep` | `#fff8e7` / `#ffeec4` | Page background, alternate bands |
| `--color-card` | `#ffffff` | Cards and form panels |
| `--color-line` | `#ead4a0` | Hairlines |
| `--color-ink` / `--color-ink-deep` | `#10262e` / `#0a1a20` | Text, outlines, the top bar and footer |
| `--color-ink-soft` | `#3b535b` | Secondary text |
| `--color-gulf` / `--color-gulf-deep` / `--color-gulf-soft` | `#00736b` / `#00524c` / `#d4f1ec` | The truck, teal buttons and bands, selected states |
| `--color-sun` / `--color-sun-soft` | `#ffcc29` / `#fff0b5` | Sunburst hero, primary buttons on dark, highlights, today |
| `--color-flamingo` / `--color-flamingo-deep` / `--color-flamingo-soft` | `#ff6b95` / `#b3174d` / `#ffdce7` | The awning, pink buttons, accents |
| `--color-tangerine` | `#ff8f2b` | Art accents |
| `--color-bay` / `--color-bay-soft` | `#4fb3d1` / `#bfe6f2` | Water on the map and in the art |
| `--color-foam` | `#cfe6e3` | Light text on dark |

To change the teal, edit the gulf tokens and rebuild:

```css
@theme {
  --color-gulf: #1d5fa8;
  --color-gulf-deep: #164a83;
}
```

Keep white text on `gulf`, `gulf-deep` and `flamingo-deep` at 4.5:1 contrast or more, and dark ink on `sun` and
`flamingo`. The hard offset shadows, the awning stripe (`.awning`), the sunburst (`.sunburst`) and the dotted
background (`.dots`) are utilities in `src/input.css`.

### Typography

Headings use **Bungee** (a sign-painter's display face) and body text uses **Signika**, loaded from Google Fonts
with a `<link>` in the `<head>` of every page:

```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bungee&amp;family=Signika:wght@400;500;600;700&amp;display=swap">
```

The families are named in `--font-display` and `--font-sans` in `src/input.css`. Bungee has one weight and is all
capitals, so use it for short headings and labels only. To swap a font, change the link on every page and the
matching token, then rebuild the CSS.

### Content

Page text is in the HTML files. Data that drives the interactive features is at the top of `assets/js/main.js`:

| Constant | What it holds |
|----------|---------------|
| `TIME_ZONE` | `America/Chicago`: every time, status and date is worked out in Pensacola time |
| `BUSINESS` | Name, phone, email, website and the catering manager's first name used in confirmations |
| `PLACES` | Every place the truck parks: name, short name, area, street, ZIP, optional `city`, and the pin position on the map |
| `SCHEDULE` | The weekly rotation: a list of stops (`place`, `start`, `end`) for each weekday, Sunday first; an empty list is a day off |
| `DAY_OFF_NOTE` | What a day off is called in the status and schedule |
| `CLOSED_HOLIDAYS`, `EXTRA_CLOSED` | Holidays the truck stays home (worked out for any year) and one-off days off |
| `KEEP_DEMO_CURRENT`, `DEMO_ANCHOR`, `EVENT_TYPES`, `EVENTS` | Special events and the switch that keeps the demo's dates upcoming |
| `DIETS`, `MENU_SECTIONS`, `MODS`, `MENU` | Diet tags, menu sections, modifier groups and the twenty dishes |
| `SLOT_STEP`, `PREP_MINUTES`, `LAST_PICKUP`, `ORDER_DAYS`, `MAX_QTY` | The pickup-time rules |
| `TAX_RATE`, `TIP_CHOICES`, `TIP_DEFAULT` | Sales tax (7.5%: Florida's 6% plus Escambia County's 1.5% surtax) and tip choices |
| `CATERING_PACKAGES`, `CATERING_ADDONS`, `SERVICE_STYLES`, `MAX_EXTRA_HOURS` | Catering prices per guest, add-ons, truck on site or drop-off with fees and food minimums |
| `TRAVEL_BANDS` | Catering travel fees by ZIP code; any ZIP not listed is outside the catering area |
| `CATERING_MIN_GUESTS`, `CATERING_MAX_GUESTS`, `CATERING_LEAD_DAYS`, `CATERING_MAX_DAYS`, `DEPOSIT_RATE` | Catering limits and the deposit |
| `CATERING_BLOCKED`, `EVENT_KINDS`, `START_TIMES` | Dates already booked, and the choices in the inquiry form |
| `REVIEW_TOPICS`, `REVIEWS` | Review topics and the fourteen reviews |

Changing a stop is one line. This moves Wednesday to Sanders Beach from 11am to 2pm:

```js
[{ place: 'sanders', start: '11:00', end: '14:00' }],                                                // Wednesday
```

A day can have more than one stop (Friday has lunch and dinner). Times are 24-hour `"HH:MM"` in Central time.

Catering prices appear in the data and also as text in a few places: the package cards on `catering.html`, the
"Taco bars from $18 a guest" line on the home page and the food minimum answer in the catering FAQ. If you change a
price in `CATERING_PACKAGES` or `SERVICE_STYLES`, update those words too. Menu prices on the menu,
order and home pages all come from `MENU`.

### Adding a dish

Add an object to `MENU`. Each needs an `id`, a `section` (an id from `MENU_SECTIONS`), `name`, `price` (dollars),
`diet` (keys of `DIETS`), `status` (`null`, `'low'` for a "Few left" badge, or `'soldout'`), `mods` (keys of
`MODS`, the choices in the add-to-order dialog) and a `blurb`:

```js
{ id: 'crab-cake', section: 'sides', name: 'Blue Crab Cake', price: 10, diet: [], status: null, mods: [],
  blurb: 'Lump blue crab, barely any filler, with a squeeze of lemon and remoulade.' },
```

Then give it a drawing: add a function with the same id to the `ART` object in section 7 (copy the closest dish
and change it). A dish without its own drawing shows a plain paper boat. A combo has `combo` instead of `mods`:
a list of slots, each with an `id`, a `label` and the dish ids to pick from.

To mark a dish sold out for the day, set its `status` to `'soldout'`: the menu shows the badge, the add button
goes away, the dish can't be picked in a combo and any saved cart line for it is dropped.

### Adding a special event

Add an object to `EVENTS` with an `id`, `date` (`YYYY-MM-DD`), `start`, `end`, `type` (a key of `EVENT_TYPES`),
`place` (a key of `PLACES`), `title` and `blurb`. Events show up on the schedule page, the home page, the
"Where's the truck?" status and the order page on their day, and block that date for catering. An event on a
closed day is not shown.

### Images and artwork

There are no photos. All artwork is SVG drawn for the template:

- The truck (home and about), the stop map (`schedule.html`), the crew portraits (`about.html`), the package
  drawings (`catering.html`) and the 404 drawing are inline SVG in those pages.
- Every dish is drawn by `itemArt()` from the `ART` object in section 7 of `main.js`, on a 160 × 120 canvas.
- The map is a 640 × 400 drawing; each place's `x` and `y` in `PLACES` set where its pin goes.

To use photos instead, keep the aspect ratios: dish drawings are 4:3, the truck 640 × 410 and portraits about
square. The social image is `assets/img/og-image.png` (1200 × 630), made from `assets/img/og-image.svg`; the
favicon is `assets/img/favicon.svg`.

### Navigation, header and footer

The header and footer are repeated in every page. To add a page, copy an existing page, change its `<title>`,
description and Open Graph tags, and add the link to the main menu (`<nav aria-label="Main">`), the mobile menu
(`<div id="mobile-menu">`) and, if you like, the footer, in every page. Mark the current page's links with
`aria-current="page"`. The cart button in the header shows the number of items in the saved order.

## Features

### Where's the truck?

Every page has a status in the top bar and the footer (`[data-status]`), and the home page has a larger board
(`[data-where]`). `truckStatus()` in section 4 works it out from `SCHEDULE`, `EVENTS` and the closed days, in
Central time:

| State | When | Example |
|-------|------|---------|
| `serving` | A stop is open now | "Serving now at Community Maritime Park until 2pm" |
| `later` | A stop opens later today | "Opens at 11am today at Hitzman Park" |
| `done` | Today's stops are over | "Done for today · next stop Tomorrow 11am, Hitzman Park" |
| `closed` | No stops today (a day off or a holiday) | "Closed today (prep day at the commissary) · next stop Tomorrow 11am, Community Maritime Park" |

The dot color follows `data-state` (styles in `.status-dot`). The home board also shows the address, the next stop
after the current one, directions (a Google Maps search) and a link to the place on the map.

### This week and the weekly rotation

The home page lists the next seven days (`[data-week]`), today first, with the stops and any special events. The
schedule page shows the rotation by weekday with this week's dates (`[data-rotation]`) and the next closed days
(`[data-closures]`).

### Holidays and days off

`closedDays(year)` works out the closed days for any year from `CLOSED_HOLIDAYS`: `new-year`, `easter` (computed
with the Gregorian Easter algorithm), `thanksgiving` (fourth Thursday of November), `christmas-eve` and
`christmas`. The truck closes on the day itself; there are no observed days, because a food truck that works
weekends has no reason to move a holiday. Remove an id to work that day, and add one-off days off to
`EXTRA_CLOSED`:

```js
const EXTRA_CLOSED = [{ date: '2027-05-04', label: 'Truck in the shop for new tires' }];
```

### Stop map

The map on `schedule.html` (`#map`) draws a numbered pin for every place in `PLACES`: pink for weekly stops, yellow
for event-only places. Choosing a place in the list (or a "Map" or "On the map" button anywhere on the page)
highlights its pin and shows its address, weekly times, next visit and directions. `schedule.html?place=texar`
opens on a place; otherwise the map shows the current or next stop. The place list is made of buttons with
`aria-pressed`, and the map has a title and description for screen readers.

### Calendar files

The "Every Tue" style buttons on the rotation download an `.ics` file with a weekly repeat (`RRULE`), and "Add to
calendar" on an event downloads that event. Times are written in `America/Chicago` with a `VTIMEZONE` block, so
calendar apps show the right local time anywhere. The code is section 5 (`icsFile`, `weeklyIcs`, `eventIcs`).
Weekly files don't know about holidays; the description points to the website for closures.

### Special events

Events are listed in date order with type chips (`?type=market` and so on, kept in the address) and a month menu
built from the months that have events. Finished events drop off on their own. "Show all events" clears both.

**Keeping the demo current.** While `KEEP_DEMO_CURRENT` is `true`, every event date moves forward by the whole
weeks between `DEMO_ANCHOR` and today, so the demo always shows upcoming events on the right weekdays. On the
anchor date the list is exactly as written. For a real site with fixed dates, set it to `false`:

```js
const KEEP_DEMO_CURRENT = false;
```

### Menu and filters

`menu.html` builds six sections from `MENU_SECTIONS` and `MENU`. The diet chips (Gluten-free, Vegetarian, Spicy)
show dishes that have every chosen tag, and "Hide sold out" hides sold-out dishes; both are kept in the address
(`menu.html?diet=gf,veg&available=1`). Sections with nothing left are hidden along with their jump link, and the
count reads "Showing 20 of 20 dishes"; "Clear filters" turns them all off. The chips are buttons with `aria-pressed`, and the count is a polite live
region.

### Add-to-order dialog

Every "Add to order" button (`[data-add]`) opens a native `<dialog>` (`#item-dialog`) with the dish's choices from
`MODS`: pick-one groups (tortillas, heat, bread, size) start on their first choice, and extras are checkboxes. Combos
offer a pick for each slot, skip sold-out picks and show what the combo saves against the regular prices (for
example $4.00 on the Po'boy Combo with a shrimp po'boy, hushpuppies and sweet tea). The button shows the live
price ("Add 2 to order · $32.00"). Focus starts on the close button, stays in the dialog and returns to the button
that opened it. Lines with the same dish and choices are merged.

### Order ahead

`order.html` offers every stop on today's and the next serving day (`ORDER_DAYS`) that still has a pickup time.
Pickup times (`pickupSlots()` in section 10) run every `SLOT_STEP` minutes from the start of the stop to
`LAST_PICKUP` minutes before it ends, and today never sooner than `PREP_MINUTES` from now, rounded up to the next
slot. For example, on a Tuesday at 12:15pm the Community Maritime Park stop (11am to 2pm) offers 12:30pm to 1:50pm,
nine times.

The cart lists each line with its choices, quantity buttons (1 to `MAX_QTY`) and Remove; removing a line moves
focus to the next line's Remove button, or to the "Your order" heading when the cart is empty. The summary shows
food, sales tax at `TAX_RATE` and the tip (`TIP_CHOICES` percent of the food, or "Other" in dollars). Two Gulf Shrimp
Po'boys with bacon ($16.00 each) and Jalapeño Hushpuppies ($6.00) come to $38.00, tax $2.85, a 15% tip of $5.70,
total $46.55.

Placing the order checks the stop, that the pickup time hasn't passed while the page was open, the cart, a name
and a 10-digit US phone, then shows a confirmation with an order number (`MM-` and four characters), the pickup
time and place, the items and the total, and clears the cart. Customers pay at the window; nothing is charged
online.

### Catering quote builder

The quote on `catering.html` updates as you type (`cateringQuote()` in section 11):

1. Food: guests × (package price + add-ons per guest).
2. A top-up to the service style's food minimum when the food comes to less.
3. The service fee, plus `extraHour` for each extra hour of truck service (up to `MAX_EXTRA_HOURS`).
4. The travel fee for the event ZIP from `TRAVEL_BANDS` ($0 in Pensacola, $60 for Gulf Breeze, Pensacola Beach,
   Cantonment and Pace, $125 for Milton, Molino and Navarre).
5. Sales tax at `TAX_RATE` on all of it, then the total, the deposit (`DEPOSIT_RATE`) and the price per guest.

With the defaults (50 guests, Gulf Taco Bar, truck on site, no ZIP yet): food $900.00, top-up to the $1,500.00
minimum $600.00, service $300.00, tax $135.00, total $1,935.00, deposit $483.75, $38.70 a guest. For 80 guests, the
Po'boy Spread, drinks and ZIP 32561: food $1,880.00, service $300.00, travel $60.00, tax $168.00, total $2,408.00,
deposit $602.00. `catering.html?package=shrimp-boil&guests=80` prefills the builder; the "Quote this" links on the
package cards use `?package=`.

### Catering dates

The event date must be at least `CATERING_LEAD_DAYS` days from today and within `CATERING_MAX_DAYS`, and not on a
closed day, a date the truck has a special event, or a date in `CATERING_BLOCKED`:

```js
const CATERING_BLOCKED = [{ date: '2027-06-12', label: 'a wedding we’re already catering' }];
```

The form names the first date that can be booked and lists the next five dates that can't, with the reason. A
blocked date is reported as soon as it's chosen.

### Catering draft

The inquiry is saved on the device as you type (300 ms after the last change). When you come back, a banner offers
**Restore it** or **Start over**. Sending the inquiry or starting over cancels the pending save and removes the
draft.

### Reviews

`reviews.html` shows the average and a bar for each star count, topic chips (`?topic=catering`, kept in the
address) and a sort menu (newest, highest, lowest). Reviews keep their real dates.

### Back to top

A round button appears after you scroll about one screen. It respects reduced motion and moves focus to the main
content. It is the separate block at the end of `main.js`; delete that block and the `.back-to-top` styles to
remove it.

### Previewing another date

Add `?now=YYYY-MM-DDTHH:MM` (Central time) to any page to see it at another date and time: the truck status, this
week, the events, the pickup times and the catering dates all follow it. For example,
`order.html?now=2026-12-15T12:15` shows Tuesday lunch at Community Maritime Park with pickup from 12:30pm.

## Forms

| Form | Where | Validates |
|------|-------|-----------|
| Order ahead | `order.html` | A stop, a pickup time that hasn't passed, at least one item, a name, a 10-digit US phone, a custom tip in dollars if chosen |
| Catering inquiry | `catering.html` | 20 to 300 guests and the package's minimum, a package, a service style, a ZIP in the catering area, the date rules, a start time, the kind of event, name, email, US phone |
| Contact | `contact.html` | Name, email, an optional US phone, a message of 10 characters or more |

Errors are shown under each field (`[data-error]`, linked with `aria-describedby`), the field gets
`aria-invalid="true"` and focus moves to the first problem in page order. **The demo forms don't send anything**
until you connect them. Connect them in `main.js` where the comments say so, and show the confirmation only when
your service answers OK. With [Formspree](https://formspree.io):

```js
fetch('https://formspree.io/f/your-id', {
  method: 'POST',
  body: new FormData(form),
  headers: { Accept: 'application/json' }
}).then((r) => { if (r.ok) showSuccess(); else showError(); });
```

For the catering inquiry, put this in the `submit` handler in section 11 before the confirmation is built (the
fields are named `guests`, `package`, `addons`, `style`, `hours`, `zip`, `date`, `time`, `kind`, `name`, `email`,
`phone` and `notes`). For the contact form, do the same in section 13 (`name`, `email`, `phone`, `topic`,
`message`); `contact.html?topic=private` preselects the topic. For orders, send the cart (`cart`, a list of lines)
with the stop, pickup time, name, phone and totals to your point-of-sale or order service in section 10; most
food trucks use their POS system's online ordering for real payments.

## Saved data (localStorage)

| Key | Shape | Written by | Validated on read |
|-----|-------|-----------|-------------------|
| `griddle:cart` | `{ "v": 1, "lines": [{ "id": "shrimp-poboy", "qty": 2, "opts": { "dressed": "dressed", "bread": "french", "poboyextras": ["bacon"] } }] }` | Add-to-order dialog, order page | Version 1 only, at most 50 lines, unknown and sold-out dishes dropped, quantities 1–20, every choice must exist in `MODS` or the combo (else the default), identical lines merged |
| `griddle:pickup` | `{ "stop": "2026-12-15\|maritime\|11:00", "slot": 750, "tip": 15, "custom": "" }` | Order page | The stop must be one offered now and the time one of its pickup times, otherwise the first is chosen; the tip must be one of `TIP_CHOICES` or `custom`, and a custom amount dollars and cents |
| `griddle:catering-draft` | `{ "v": 1, "at": "<ISO time>", "f": { "guests": "50", "package": "taco-bar", … } }` | Catering form | Version 1 only, a valid time, text cut to 500 characters, add-ons must be keys of `CATERING_ADDONS`; an empty draft is ignored |

All access goes through one `safeStorage` object: when the browser blocks storage (a sandboxed frame, strict
privacy settings) or it is full, values are kept in memory for the page view, so the features still work. The cart
also follows changes made in another tab. To reset, clear the site's data in the browser, or run
`localStorage.removeItem('griddle:cart')` in the console.

## SEO and sharing

Each page has its own `<title>`, meta description, Open Graph tags, `theme-color` and favicon in its `<head>`.
`og:image` points at `assets/img/og-image.png` with a relative path; social sites need an absolute URL, so change
it on every page once you know your domain:

```html
<meta property="og:image" content="https://www.example.com/assets/img/og-image.png">
```

Consider adding a `sitemap.xml`, a `robots.txt` and `FoodEstablishment` structured data (JSON-LD) with your real
phone, menu link and service area. Because the truck moves, keep the weekly schedule as text on the schedule page
so search engines can read it.

## Accessibility

- Skip link, landmarks, one `<h1>` per page and a logical heading order.
- The mobile menu sets `aria-expanded`, closes with Escape and returns focus to its button.
- Visible focus outlines; text and buttons meet WCAG AA contrast, including the yellow labels on dark panels.
- Choice cards and pickup times are real radio buttons and checkboxes inside labels; filter chips use
  `aria-pressed`.
- Totals, counts, the quote and messages ("Added Gulf Street Corn to your order") are announced through polite live
  regions.
- The add-to-order dialog is a native `<dialog>` opened with `showModal()`, so focus stays inside it.
- Each SVG drawing has a title or is hidden when it's decoration; the map has a description.
- Scroll reveals, the truck's bob and smooth scrolling are off when the visitor prefers reduced motion.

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
| The status says the wrong thing | It uses Pensacola time (`TIME_ZONE`) and `SCHEDULE`. Check with `?now=`, and change `TIME_ZONE` for another city. |
| Your real events move to other dates | `KEEP_DEMO_CURRENT` is still `true`. Set it to `false`. |
| A date can't be booked for catering and you don't know why | The list under the date field says why: a holiday, a special event or `CATERING_BLOCKED`. |
| A catering ZIP code says it's outside the area | Add it to a band in `TRAVEL_BANDS`. |
| A dish shows the wrong drawing | Add a function for its id to `ART` in section 7. |
| The order page has no pickup times | Every stop on the next two serving days has passed its last pickup, or the schedule is empty. Check `SCHEDULE` and the closed days. |
| Forms show the confirmation but nothing arrives | They aren't connected yet. See [Forms](#forms). |

## License

MIT. The code and all included artwork are free for personal and commercial use. See `LICENSE.txt`.

Bungee and Signika are licensed under the SIL Open Font License and served by Google Fonts.

Mullet Moon, its crew, customers, reviews, press and events are fictional. Any resemblance to real people or
businesses is a coincidence. Parks and streets in Pensacola are real places used only as settings.
