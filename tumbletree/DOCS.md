# Tumbletree documentation

## Overview

Tumbletree is a multi-page website for a child care center and preschool. The fictional center, Tumbletree
Early Learning, is a state-licensed center at 1418 Kellogg Avenue in Ames, Iowa, open weekdays from 6:45 a.m. to
5:45 p.m. for children from 6 weeks to 8 years old, in five rooms: Acorns (infants), Saplings (toddlers),
Birches (preschool), Big Oaks (pre-K) and Treehouse Club (before and after school). The site is plain HTML5 with
Tailwind CSS v4 and vanilla JavaScript, with no dependencies and no build step needed to view it. Everything
dated is worked out in Central time (America/Chicago). This guide covers version 1.0.0. The template page, with
a link to the live demo, is at [freeframe.dev/templates/tumbletree](https://freeframe.dev/templates/tumbletree).

The look is soft and calm: warm paper and oat backgrounds, sage as the main color with clay and butter accents,
rounded cards and blob shapes, and wavy section edges. There are no photos: the rooms, the yard, the building,
the teachers and the kid-art doodles are drawn in inline SVG, with no realistic faces. Headings are set in
Baloo 2 and body text in Andika, a typeface designed for people learning to read.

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
| `index.html` | Home | Hero with the "open today" line, Right now at Tumbletree, the five rooms, why families choose us, the next closure, today's lunch, the next tour time with "Book this time", three parent quotes, teachers and a visit invitation |
| `programs.html` | Programs | At a glance table, then one section per room with its drawing, ages, ratio, group size, full-time weekly tuition, a short daily rhythm, what they learn, what to bring and a link to the full day |
| `day.html` | A day at Tumbletree | Right now at Tumbletree, the schedule switcher (one button per room) and how drop-off, meals, naps, outdoor time, daily reports and potty learning work |
| `tuition.html` | Tuition and enrollment | Tuition estimator, weekly rate tables, what tuition includes, what to bring, billing and help paying, and how enrollment works |
| `families.html` | Parent handbook | Handbook search, 21 questions in five groups, and the sick policy (`#sick`, "When to keep your child home") |
| `calendar.html` | Menu and calendar | This week's breakfast, lunch and snack from the four-week menu, kitchen notes, and closed days and family events for the next 12 months with filters |
| `teachers.html` | Teachers and building | A note from the director, eight staff portraits, how teachers are hired and trained, and the building and yards |
| `visit.html` | Tours and waitlist | The tour and waitlist form with tour times, up to three children, the waitlist outlook and a saved draft; directions and how the waitlist works |
| `404.html` | Not found | Links back, a handbook search and a drawing of a kite stuck in a tree |

## Project structure

```text
tumbletree/
  index.html, programs.html, day.html, tuition.html, families.html,
  calendar.html, teachers.html, visit.html, 404.html
  assets/
    css/style.css      compiled Tailwind CSS (generated; do not edit by hand)
    js/data.js         content and settings: rooms, tuition, schedules, closures, events, tours, waitlist, menus
    js/main.js         all interactions and the drawn art, in 14 numbered sections
    img/favicon.svg    the three-leaf tree mark
    img/og-image.svg   social image source (1200×630)
    img/og-image.png   social image used by og:image
  src/input.css        Tailwind source: color tokens, fonts and the component layer
  package.json         the Tailwind CLI and the build and watch scripts
  template.json        name, version, pages and features (used by freeframe.dev)
  README.md, DOCS.md, CHANGELOG.md
```

## Customizing

### Brand and colors

The colors are Tailwind theme tokens in `src/input.css`, inside `@theme`:

| Token | Value | Used for |
|-------|-------|----------|
| `--color-paper` | `#fbf7f1` | Page background |
| `--color-oat` | `#f3eadb` | Alternate sections and the footer |
| `--color-card` | `#fffdf9` | Cards and form fields |
| `--color-ink` | `#3b2f2b` | Text and drawing outlines |
| `--color-sage` / `--color-sage-deep` / `--color-sage-ink` | `#8fa98c` / `#4e6b52` / `#34503a` | Main brand color, buttons, the top strip |
| `--color-clay` / `--color-clay-deep` | `#c9785a` / `#9a4f36` | Warm accent: "Book a tour", "Now", errors |
| `--color-sky-deep` | `#3d6577` | Some icons and the "Clear the form" link |
| `--color-butter` / `--color-butter-soft` | `#edcf8a` / `#f8edd0` | Soft highlights |

Each color has `-soft` and deeper variants; the comments in `src/input.css` say what each is for. To change the
main color, edit the sage tokens and rebuild:

```css
@theme {
  --color-sage: #8ea7b8;
  --color-sage-deep: #4a6478;
  --color-sage-ink: #33475a;
}
```

The drawings use their own palette, `COL` in section 4 of `assets/js/main.js`, so they keep working without
the CSS. Change the same values there if you change the brand colors. Keep `--color-sage-ink`,
`--color-clay-deep` and `--color-muted` dark enough for 4.5:1 contrast on paper and card.

### Typography

Two Google Fonts are loaded by the `<link rel="stylesheet">` in the `<head>` of every page:

- **Baloo 2** (500 to 800) for headings, buttons and numbers: `--font-display`, used as `font-display`.
- **Andika** (400 and 700, and italic 400) for body text: `--font-sans`, the default.

To swap a font, change the family in the Google Fonts URL on every page and the matching token in
`src/input.css`, then rebuild. The drawings set their text in Baloo 2 too (the `T()` helper in section 4 of
`main.js`). Quote a family name that contains a digit, like `"Baloo 2"`, or the browser ignores it.

### Content

Page text is in the HTML files. Everything the pages work out lives in one object, `window.TUMBLETREE`, in
`assets/js/data.js`:

| Name | What it holds |
|------|---------------|
| `SITE` | Name, time zone (`America/Chicago`), town, opening and closing times (`open: '06:45'`, `close: '17:45'`), phone, email and the tour host |
| `GROUPS` | The five rooms: `id`, `name`, `label`, `kind`, `ages`, `minMonths`, `maxMonths`, `ratio` and `size` |
| `MIN_START_DAYS`, `MAX_DUE_DAYS` | Infants start at 6 weeks (42 days); a due date can be up to 40 weeks (280 days) ahead |
| `TUITION` | Weekly rates by room, schedule (`full`, `half`; for `treehouse`: `before`, `after`, `both`) and days a week |
| `DAYS_OPTIONS`, `SIBLING_DISCOUNT`, `REGISTRATION_FEE`, `WEEKS_PER_YEAR` | 2, 3 or 5 days; 10%; $95 per child; 52 weeks |
| `SCHEDULES` | Each room's day as blocks: `at`, `icon`, `title`, `text` and, for time at school, `away: true` |
| `CLOSURES`, `CLOSED_DAYS` | Closed days by rule (holidays and two teacher training days) and one-off dates |
| `EVENTS` | Family events by rule, with a time and a line of text |
| `TOUR_WEEKDAYS`, `TOUR_TIMES`, `TOUR_DAYS_SHOWN`, `MAX_CHILDREN` | Tours on Tuesdays and Thursdays at 9:30 and 10:30 a.m., six tour days shown, up to three children per request |
| `WAIT_MONTHS`, `MOVE_UP_MONTHS`, `MOVE_UP_BONUS`, `OUTLOOKS` | The waitlist outlook (see [Tours and waitlist](#tours-and-waitlist)) |
| `MENUS`, `MENU_NOTES` | Four weeks of breakfast, lunch and snack for Monday to Friday, and the kitchen notes |

Times are 24-hour `"HH:MM"` in Central time and prices are whole dollars. The rate tables on `tuition.html`,
the prices on `programs.html` and the estimator all read `TUITION`, so a price change is one edit:

```js
saplings: { full: { 2: 164, 3: 228, 5: 340 }, half: { 2: 107, 3: 148, 5: 221 } },
```

Any element can show a price from the data: `<span data-price="saplings:full:5">$340</span>` shows the weekly
rate, `data-monthly="saplings:full:5"` the monthly figure and `data-fee` the registration fee. The text inside
is the fallback before the script runs.

To change a room's day, edit its list in `SCHEDULES`. Each block runs until the next one starts, and the last
one until `SITE.close`:

```js
{ at: '10:30', icon: 'outdoor', title: 'Outdoor play', text: 'The toddler yard, the sandbox and the little slide.' },
```

`icon` is one of `arrive`, `meal`, `nap`, `outdoor`, `circle`, `art`, `story`, `music`, `learn`, `school`,
`home` and `play` (`ICONS` in `main.js`). The room ids (`acorns`, `saplings`, `birches`, `oaks`, `treehouse`)
are used as keys in `TUITION`, `SCHEDULES`, `WAIT_MONTHS` and `MOVE_UP_BONUS`, so keep them in step if you rename
or add a room, and add its section to `programs.html` and its button to `day.html`.

To add a family event, add an entry to `EVENTS` with a `rule` that `EVENT_RULES` in section 3 of `main.js` knows
(`secondThursdayDecember`, `lastFridayJanuary`, `lastThursdayMay`, `secondThursdaySeptember`), or add a new rule
there. For a one-off closure such as a snow day, add the date to `CLOSED_DAYS`:

```js
CLOSED_DAYS: ['2027-01-18'],
```

The staff, parent quotes and handbook answers are plain HTML in `teachers.html`, `index.html` and
`families.html`.

### Images and artwork

All artwork is inline SVG drawn by `assets/js/main.js` (section 4) into placeholders:

- `data-art="<key>"` draws a scene from `ART`: `hero`, `acorns`, `saplings`, `birches`, `oaks`, `treehouse`,
  `building`, `playground`, `visit`, `cubbies`, `blocks`, `calendar`, `lost`, `dayarc`, the doodles
  (`doodle-sun`, `doodle-flower`, `doodle-house`, `doodle-rainbow`) and `logo`. `data-art-label` gives the drawing
  a text alternative; without it the drawing is hidden from screen readers.
- `data-portrait="<key>"` draws a staff portrait from `PEOPLE` (`margo`, `ebony`, `leota`, `dot`, `selam`, `nils`,
  `cordell`, `shirin`): a friendly shape with skin tone, hair style and shirt color, and no face.
- `data-icon="<key>"` draws one of the 24×24 schedule icons.

To use photos instead, replace the placeholder with an `<img>` and keep the shape: the room drawings are 4:3
(400×300), the hero is 5:4 (600×480), the building and yard are 640×340 and the portraits are square. Give
every photo a meaningful `alt`.

The social image is `assets/img/og-image.png` (1200×630); its source is `assets/img/og-image.svg`. After editing
the SVG, export it to PNG at 1200×630 with any SVG tool. The favicon is `assets/img/favicon.svg`.

### Navigation, header and footer

The header and footer are repeated in every page, so a change is made in each of the nine files. The main menu
is the `<nav aria-label="Main">` list (shown from the `xl` breakpoint) and the mobile menu is `#mobile-menu`;
the current page has `aria-current="page"`. To add a page, copy an existing one, change its `<title>`, meta
description, Open Graph tags and `<h1>`, and add a link to both menus and, if it fits, the footer. The
"Book a tour" button sits next to the menu on every page.

## Features

### Right now at Tumbletree

The board on `index.html` and `day.html` (`[data-now]`) lists every room and what it is doing at this moment,
from `SCHEDULES`: for example "Outdoor play until 10:30 a.m." or, for Treehouse Club in the school day, "At
school until 3:15 p.m.". Outside opening hours, at weekends and on closed days every room reads "Closed" and
the status line says why ("Closed for the weekend. We open tomorrow at 6:45 a.m."). The same line appears in the
top strip and the mobile menu (`[data-open-today]`). The board updates every 30 seconds while the page is open.
Code: `centerStatus()` and `renderNow()` in section 6 of `main.js`.

### Schedule switcher

`day.html` has one button per room (`[data-sched-pick="<id>"]`, with `aria-pressed`). The chosen room's day is
listed with start and end times; while the center is open the current block is highlighted, marked "Now" and
given `aria-current="time"`. The room is kept in the URL (`day.html?group=saplings`), so the links on
`programs.html` open the right room; Acorns is the default. Screen readers hear "Showing the day in Saplings
(toddlers)." when the room changes. `programs.html` shows each room's day as a short list
(`[data-rhythm="<id>"]`). Code: section 7.

### Tuition estimator

The estimator on `tuition.html` asks for a birth date or due date, days a week (2, 3 or 5), full or half days
(or before school, after school or both for Treehouse Club), whether a brother or sister already comes to
Tumbletree, and whether to add an older child in Treehouse Club. It works out the room from the child's age in
whole months today and shows the age ("2 years, 8 months old today"), each line of the bill, the weekly total,
the monthly figure and the registration fee. "Show my estimate" announces the result to screen readers and
"Start over" clears it.

- weekly = `TUITION[room][care][days]`, minus the sibling discount (10%, rounded to whole dollars); the Treehouse
  Club add-on adds the `both` rate for the same days, with its own 10% discount.
- monthly = weekly × 52 ÷ 12, rounded to whole dollars.
- registration = $95 for each child, once.

Acorns come for full days only, so a half-day choice shows the full-day rate with a note. A birth date less than
6 weeks ago adds "Babies can start at 6 weeks old, from …". A due date up to 40 weeks ahead is accepted ("Due
May 2, 2027"); dates further ahead or children older than 8 show a message instead. The choices are saved on the
device (`tumbletree:estimate`) and "Saved on this device, so it's here when you come back." appears. "Book a
tour and join the waitlist" opens the visit form with the room filled in. Code: section 8.

### This week's menu

`calendar.html` shows Monday to Friday of the current week from `MENUS`, one of four weeks in rotation ("Week 3
of 4"); on Saturdays and Sundays it shows the coming week and the heading reads "Next week's menu". The week is
`MENUS[week % 4]`, counting whole weeks since Monday, January 5, 1970, so every visitor sees the same week. Today
is highlighted and vegetarian lunches are marked. The home page shows today's lunch (`[data-lunch]`), or the
next weekday's after closing time and at weekends. Code: section 9.

### Calendar of closures and events

`calendar.html` lists the closed days and family events in the next 12 months, grouped by month, with a count
("10 closed days and 4 family events in the next 12 months.") and the filters "Everything", "Closed days" and
"Family events". The filter is kept in the URL (`?show=closed` or `?show=events`). The home page shows the next
closure with how far away it is ("In 16 days"); closures on following days are shown together ("Thursday,
December 24 and Friday, December 25").

Holidays are worked out by rule for any year, so the demo never goes stale: New Year's Day, Memorial Day,
Independence Day, Labor Day, Thanksgiving and the day after, Christmas Eve and Christmas Day, and teacher
training days on the third Friday in March and the Friday before Labor Day. A holiday on a Saturday closes the
Friday before and one on a Sunday the Monday after; Christmas Eve moves to the Thursday when Christmas is
observed on a Friday, and is skipped when it falls at the weekend. Code: section 3 (`CLOSURE_RULES`) and
section 10.

### Handbook search

The search on `families.html` filters the 21 questions by every word typed, ignoring case and accents, hides
groups with no matches and says how many match ("Showing 1 of 21 questions for “fever”."). When nothing matches
it suggests calling, with a "Show all questions" button. The search is kept in the URL (`families.html?q=nap`),
and the search on `404.html` uses the same parameter. Each question is a `<details>` element
(`[data-faq-item]`), so it opens with the keyboard and works without JavaScript. Code: section 11.

### Tours and waitlist

The form on `visit.html` has three choices: "Book a tour", "Join the waitlist" and "Do both".

- **Tour times:** the next six tour days (`TOUR_DAYS_SHOWN`) on Tuesday and Thursday mornings, strictly after
  today, at 9:30 and 10:30 a.m. Federal holidays (the date and the day observed) and center closures are
  skipped. Some times show as "Full" so the picker looks lived-in: a time is full when
  `(day × 3 + time index × 5) % 7 === 0`, with `day` counted from January 1, 1970. The home page shows the next
  open time with "Book this time", which links to `visit.html?slot=<date>T<time>`.
- **Children:** one child to start; "Add another child" adds up to three (`MAX_CHILDREN`) and "Remove" takes one
  away. Each child has a name and a birth date or due date.
- **Waitlist:** the start month (the next 12 months) and the room. The room is chosen from the first child's age
  on the first of the start month until you pick one yourself ("Mila will be 12 months old on March 1, 2027, so
  Acorns (infants) is the room."). The outlook is Likely, Possible or Waitlist:

  score = months until the start month − `WAIT_MONTHS[room]`, plus `MOVE_UP_BONUS[room]` for an August or
  September start. 2 or more is Likely, 0 or 1 is Possible and below 0 is Waitlist.

  With today in December 2026, Saplings in August 2027 is Likely and Acorns in January 2027 is Waitlist.

URL parameters fill the form: `?type=tour|waitlist|both`, `?group=<room id>` and `?slot=YYYY-MM-DDTHH:MM`. The
form is saved as a draft while it is filled in (see [Saved data](#saved-data-localstorage)) with "Saved on this
device, so you can finish later." and a "Clear the form" button. Code: section 13.

### Menu, header and motion

The mobile menu button (`#menu-toggle`) sets `aria-expanded`, closes with Escape and returns focus to the button.
The header gains a shadow after scrolling. Sections with the `reveal` class fade in as they scroll into view;
with reduced motion they are simply shown. Code: section 5.

### Keeping the demo current

Everything dated is worked out from today in Central time: the copyright year, the open-today line, the board,
the menu week, the calendar, tour times and the waitlist months. To preview another moment, add
`?now=YYYY-MM-DDTHH:MM` (read as Central time) to any page, for example `index.html?now=2027-07-01T09:00`. Set
`ALLOW_NOW_PARAM` to `false` in section 1 of `main.js` to turn this off on a live site.

## Forms

| Form | Page | Checks |
|------|------|--------|
| Tour and waitlist (`[data-visit-form]`) | `visit.html` | A tour time when booking a tour; a valid birth date or due date for each child added (within the last 9 years, or up to 40 weeks ahead); a start month and room for the waitlist; first and last name; an email address; a 10-digit phone number |
| Tuition estimator (`[data-estimator]`) | `tuition.html` | Works on the page only; nothing is sent |
| Handbook search | `families.html`, `404.html` | A plain `GET` form to `families.html?q=` |

Errors appear under each field, are linked with `aria-describedby`, and the first one gets focus on "Send my
request". A valid request shows "Thanks, {first name}. We have your request." with a reference such as
`TT-6551`, the children's names, the tour time, the waitlist room and outlook, and what happens next; "Start
another request" brings back an empty form.

**The demo form doesn't send anything.** To connect it, send the data where `setupForm()` (section 12 of
`main.js`) calls `onSuccess`, and show the success message only when the service answers OK. With Formspree:

```js
fetch('https://formspree.io/f/your-id', {
  method: 'POST',
  body: new FormData(form),
  headers: { Accept: 'application/json' }
}).then(function (r) { if (r.ok) onSuccess(form); else showError(); });
```

Field names are `request`, `tourSlot`, `childName1` to `childName3`, `childBirth1` to `childBirth3`,
`startMonth`, `waitGroup`, `firstName`, `lastName`, `email`, `phone` and `notes`. Child fields that aren't in use
are disabled, so `FormData` leaves them out.

## Saved data (localStorage)

| Key | Shape | Cleared by |
|-----|-------|------------|
| `tumbletree:estimate` | `{ birth: "YYYY-MM-DD" or "", days: 2/3/5, care: "full"/"half", school: "before"/"after"/"both", sibling: boolean, addon: boolean }` | "Start over" |
| `tumbletree:visit-draft` | `{ request, tourSlot, startMonth, waitGroup, manualGroup, children: [{ name, birth }], firstName, lastName, email, phone, notes }` | "Clear the form", or sending the request |

Every value is checked when it is read: unknown keys are ignored, dates must be real dates, a tour time must
still be one of the times on offer, a start month one of the months listed and a room one of `GROUPS`; text is
trimmed to the field's length. Anything else falls back to the default. If storage is blocked (some private
windows and sandboxed frames), the site keeps state in memory for the visit. To reset everything, remove both
keys in the browser's developer tools, or run `localStorage.clear()` on the site.

## SEO and sharing

Each page has its own `<title>`, meta description and Open Graph tags in its `<head>`. `og:image` points to
`assets/img/og-image.png`; on a live site, change it to an absolute URL on every page:

```html
<meta property="og:image" content="https://www.example.com/assets/img/og-image.png" />
```

Add a `sitemap.xml` listing the eight content pages and a `robots.txt` pointing to it. For a real center, add
`ChildCare` structured data (JSON-LD) with your address, phone and opening hours to `index.html`.

## Accessibility

- A skip link, `header`, `nav`, `main` and `footer` landmarks, one `h1` per page and visible focus styles.
- Buttons that switch views use `aria-pressed`; the current schedule block has `aria-current="time"`; the
  current page has `aria-current="page"`.
- Changes the script makes (estimate results, filters, search counts, children added or removed) are announced
  through a polite live region (`#live-region`).
- Every drawing has a text alternative or is hidden from screen readers; no information is shown by color alone
  ("Full" and "Now" are written out).
- Reduced motion turns off the scroll reveal and smooth scrolling.
- Text colors meet WCAG AA on the page backgrounds.

When editing, keep one `h1` per page, give every new input a `<label>` and keep `data-art-label` on drawings that
carry meaning.

## Building and deploying

The compiled CSS is included. After adding Tailwind classes, rebuild it (Node 24):

```sh
npm install
npm run build    # or: npm run watch
```

Classes used only inside JavaScript strings must appear in a file Tailwind scans (the HTML pages and
`assets/js/*.js` are scanned automatically; the Markdown and JSON files are excluded).

To deploy, upload the folder to any static host: Netlify Drop, GitHub Pages, Cloudflare Pages or your own server.
There is no server code.

## Troubleshooting

- **New classes have no effect:** rebuild the CSS with `npm run build`.
- **Every room says "Closed":** the center is closed right now (evening, weekend or a closed day) in Central
  time. Add `?now=2026-12-08T10:15` to see a weekday morning.
- **The times look wrong for my center:** change `SITE.timeZone`, `SITE.open` and `SITE.close` in `data.js`,
  and the blocks in `SCHEDULES`.
- **A tour day is missing:** it is a federal holiday (or the day it is observed), a closure in `CLOSURES` or a
  date in `CLOSED_DAYS`.
- **The estimate says Treehouse Club is for children up to age 8:** the birth date is 9 or more years ago;
  `maxMonths` of the last room sets the limit.
- **The form keeps old answers:** they are the saved draft. Click "Clear the form".
- **Saved choices don't persist in a preview frame:** some sandboxed frames block storage; the site then keeps
  state in memory for the visit only.
- **A drawing shows the wrong font:** quote family names with digits (`"Baloo 2"`) in SVG and CSS.

## License

MIT. The code and all included artwork are free for personal and commercial use; see `LICENSE.txt` in the
download.

Baloo 2 and Andika are provided by Google Fonts under the SIL Open Font License.

Tumbletree, its teachers and its families are fictional; the rooms, the yard, the building and the portraits are
original drawings.
