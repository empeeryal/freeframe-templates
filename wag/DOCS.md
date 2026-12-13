# Wag documentation

## Overview

Wag is a complete website template for a dog grooming salon with daycare and boarding, built for the fictional
**Scruff & Suds Dog Club** on Wall Avenue in Ogden, Utah. It covers baths and full grooms priced by size and coat,
day passes and punch cards, five play groups, overnight boarding with holiday peak nights, a temperament evaluation
for new dogs and a four-step online booking. The look is bright and playful but tidy: raspberry, butter yellow and
periwinkle on warm cream, rounded Sniglet headings, and hand-drawn dogs of thirty breeds and sizes, all drawn in SVG
by one small function. It is plain HTML, Tailwind CSS v4 and one vanilla JavaScript file, version 1.0.0. See it live
from the template page at [freeframe.dev/templates/wag](https://freeframe.dev/templates/wag).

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
| `index.html` | Home | Hero with the tub, today at daycare (open now, drop-off window), spots left in each play group, grooming prices by size, a day at daycare, reviews, evaluation call to action |
| `grooming.html` | Grooming | What every groom includes, prices by size, five coat types and what each adds, the price estimator, good-to-know notes |
| `daycare.html` | Daycare and boarding | Today's spots, packages and the package finder, five play groups and the group finder, rooms, the boarding calculator, coming holiday peaks |
| `book.html` | Book a visit | Four-step booking (service, dog, day and time, review) with a live summary, vaccine checks, a saved draft and My dogs |
| `team.html` | Team | Eight people and their dogs, who's in today, a team filter, how we work |
| `new-clients.html` | New clients | Four steps to a first day, the temperament evaluation, the three vaccines and a vaccine date checker, what to bring, FAQ with topic filters |
| `gallery.html` | Before and after | Nine grooms with a before-and-after slider, a coat filter, a call to action |
| `contact.html` | Contact | Phone, text line and email, the week's hours with today marked, coming closures, a map, the contact form |
| `404.html` | Not found | Links back into the site |

## Project structure

```text
wag/
  index.html … contact.html, 404.html   the pages (header and footer are repeated in each)
  assets/css/style.css                  compiled Tailwind CSS (generated; don't edit by hand)
  assets/js/main.js                     all JavaScript: data at the top, then one section per feature
  assets/img/favicon.svg                the paw-print dog tag
  assets/img/og-image.svg               social image source
  assets/img/og-image.png               social image (1200 × 630) used by og:image
  src/input.css                         Tailwind source: brand tokens (@theme) and a few components
  package.json                          scripts to rebuild the CSS
  README.md                             short introduction
  DOCS.md                               this guide
  CHANGELOG.md                          version history
  LICENSE.txt                           MIT license (in the download)
```

`main.js` is split into numbered sections listed at the top of the file: data, helpers, dog drawings, header,
reveal, open now, grooming, daycare, boarding, booking, team, new clients, gallery, contact form, and a separate
back-to-top block at the end.

## Customizing

### Brand and colors

The design tokens are in the `@theme` block at the top of `src/input.css`:

| Token | Value | Used for |
|-------|-------|----------|
| `--color-cream` / `--color-cream-deep` | `#fff7ec` / `#fbead3` | Page background and alternate bands |
| `--color-line` | `#ead9c6` | Hairlines and choice-card borders |
| `--color-ink` / `--color-ink-deep` | `#2a1838` / `#1d0f29` | Text, outlines in the drawings, dark sections, footer |
| `--color-ink-soft` / `--color-lilac` | `#5a4868` / `#c9bcd6` | Secondary text on light and on dark |
| `--color-berry` / `-deep` / `-soft` | `#c2255c` / `#9c1848` / `#fde1ea` | Main buttons, links, accents |
| `--color-butter` / `-soft` | `#ffd166` / `#fff1c9` | Price tags, highlights, selected choices |
| `--color-peri` / `-deep` / `-soft` | `#6c7ee1` / `#3d4db0` / `#e4e8fc` | Bath water, the top bar, spots bars, art backgrounds |
| `--color-mint` / `-deep` / `-soft` | `#7fd1b0` / `#1f7a57` / `#dff5ea` | Open now, current vaccines, "In today" |

To change the brand color, edit the berry tokens and rebuild:

```css
@theme {
  --color-berry: #0f7b6c;
  --color-berry-deep: #0a5a4f;
  --color-berry-soft: #d9f2ee;
}
```

Keep white text on `berry` at 4.5:1 contrast or more. The drawings use plain hex colors from the breed specs in
`main.js` (`DOGS`), so a new palette doesn't recolor the dogs. The browser bar color is the `theme-color` meta tag
in each page's `<head>`.

### Typography

Headings use **Sniglet** (`--font-display`, the `display` utility and `font-display`), and body text uses **Livvic**
(`--font-sans`). Both load from Google Fonts with one `<link>` in each page's `<head>`:

```html
<link href="https://fonts.googleapis.com/css2?family=Livvic:wght@400;500;600;700&family=Sniglet:wght@400;800&display=swap" rel="stylesheet">
```

To swap a font, change that link on every page and the matching `--font-*` token in `src/input.css`, then rebuild.

### Content

Page text is in the HTML files. Everything that is calculated lives in the data section at the top of
`assets/js/main.js`:

| Constant | What it holds |
|----------|---------------|
| `BUSINESS` | Name, desk phone, text line, the desk person's first name |
| `TIME_ZONE` | `'America/Denver'`: every "now" on the site is Ogden time |
| `HOURS`, `BOARDING_ONLY_DAYS` | Desk hours per weekday (0 = Sunday); Sunday is boarding pick-ups and drop-offs only |
| `DROP_OFF` | Daycare drop-off window per weekday |
| `GROOM_SLOTS`, `LONG_SLOTS` | Grooming start times per weekday; long grooms only take the first two |
| `EVAL_SLOTS` | Temperament evaluation times, Monday to Friday |
| `BOARD_WINDOWS` | Boarding check-in windows, trimmed to each day's hours |
| `BOOK_LEAD_MIN`, `BOOK_DAYS` | Same-day times must be 60 minutes away; the booking offers 21 days |
| `CLOSED_HOLIDAYS`, `HOLIDAY_HOURS`, `EARLY_CLOSE`, `EXTRA_CLOSED` | Holiday closures, the holiday pick-up hours, early closings, one-off closures |
| `SIZES` | Small (up to 20 lb), medium (to 50), large (to 90), giant |
| `GROOM_SERVICES` | Bath & brush-out, full groom and puppy's first groom: price and minutes by size |
| `COATS` | Smooth, double, curly, long and silky, wire: what each adds in $ and minutes by size |
| `ADDONS` | Nail grind, teeth brushing, de-shed (not for curly coats), blueberry facial, paw pad trim |
| `ESTIMATE_DEFAULT` | The estimator's starting choice: a full groom for a medium, curly dog, with a nail grind |
| `PACKAGES`, `SIBLING_DISCOUNT` | Day pass $38, half day $26, 10-day card $340, 20-day card $640, monthly $595; 10% off a second dog |
| `PLAY_GROUPS`, `DAY_LOAD` | Five groups with their size of group (`cap`), and how full a day usually is |
| `ROOMS`, `EXTRA_DOG`, `MAX_DOGS`, `PEAK_FEE`, `PLAY_RATE`, `MAX_NIGHTS` | Cozy room $52, big-dog den $62, family suite $92 flat; $36 an extra dog, $12 a peak night, $18 a day of play |
| `PEAKS` | Holiday peak names and the shortest stay that includes one |
| `BOOK_SERVICES`, `VACCINES`, `VAX_WARN_DAYS` | What can be booked, the vaccines checked, and the 30-day "runs out soon" warning |
| `STAFF`, `TEAMS` | The team, the days each works, the year they started and their dog |
| `GALLERY` | The before-and-after grooms |

Prices shown on the pages are filled in from this data (`data-from="groom"`, `data-price="bath:small"`,
`data-addon-price="deshed"`), so a price change in `GROOM_SERVICES` shows everywhere. A few sentences quote prices
as text (the coat note on the home page says "$8 to $38", the FAQ answers mention fees): search the HTML for `$`
after changing prices.

### Adding a team member

Add an entry to `STAFF`. `team` is a `TEAMS` id, `days` lists the weekdays they work (0 = Sunday), and `dog.spec`
is a breed in `DOGS`:

```js
{ id: 'wenonah', name: 'Wenonah Pettersen', role: 'Groomer: terriers', team: 'grooming', days: [2, 3, 4], since: 2027,
  bio: 'Wenonah hand-strips wire coats and never rushes a nervous terrier.',
  dog: { name: 'Rascal', breed: 'Westie', spec: 'westie', note: 'Supervises the dryer.' } }
```

The page heading says "Eight people, eight dogs": update it if the number changes.

### Adding a groom to the gallery

Add an entry to `GALLERY`. `coat` is a `COATS` id (it drives the filter), `groomer` a `STAFF` id, `mins` the time
it took, and `before` and `after` are drawing options:

```js
{ id: 'clover', dog: 'Clover', breed: 'Maltese', spec: 'maltese', coat: 'silky', service: 'Full groom, top knot',
  groomer: 'inara', mins: 90, story: 'A long coat kept long, with a top knot and a bow.',
  before: { fluff: 1.8, extra: ['mud'] }, after: { fluff: 0.9, happy: true, extra: ['bow', 'sparkle'] } }
```

### Images and artwork

There are no photos. Every dog is drawn by `dogArt()` in section 3 of `main.js` from a breed spec in `DOGS`
(thirty breeds: body and leg size, head, snout, ears, tail, coat, color and markings). Put a dog anywhere with an
empty span:

```html
<span data-dog="corgi" data-label="A corgi with a ball" data-extra="ball,bandana" data-happy></span>
```

`data-label` makes it an image for screen readers (without it, the drawing is decorative), `data-scale` fixes its
size so a Chihuahua stays smaller than a Newfoundland, `data-fluff` changes the coat length, and `data-extra` adds
`bandana`, `bow`, `ball`, `tongue`, `bubbles`, `mud` or `sparkle`. Each drawing is 200 × 160. To use photos instead,
replace the span with an `<img>` with `alt` text and keep a similar aspect ratio (5:4).

Scenery (the tub, hills, map and footer ridge) is inline SVG in the pages. The favicon is `assets/img/favicon.svg`.
The social image is `assets/img/og-image.svg`; after editing it, export a 1200 × 630 PNG to
`assets/img/og-image.png` (any browser screenshot or SVG tool will do).

### Navigation, header and footer

The top bar, header, mobile menu and footer are repeated in every page. To add or remove a page, edit the
`<nav>` links, the mobile menu list and the footer columns in each HTML file. The current page's link has
`aria-current="page"`.

## Features

### Open now and today at daycare

Every `[data-status]` badge (the top bar, the footer, the contact page) shows whether the front desk is open now
in Ogden time and when it next opens, from `HOURS`, holidays and early closings. On the home and daycare pages,
"Today at daycare" (`[data-daycare-today]`) says whether drop-off is open, closes at, or opened already, with the
pick-up time; on Sundays and holidays it points to the next daycare day.

Spots left in each play group are worked out by `spotsLeft()` in section 6:

```js
const booked = Math.floor(cap * DAY_LOAD[weekday(key)]) + (hash(key + group) % 3) - 1;
return Math.max(1, Math.min(cap, cap - booked));
```

`hash()` makes the number stable for a date, so every visitor sees the same count. Once today's drop-off closes,
the spots are shown for the next daycare day. To show real numbers, replace `spotsLeft()` with a lookup from your
booking system.

### Grooming price estimator

`grooming.html#estimator` (`[data-estimator]`) prices a groom from a size, a coat, a service and add-ons with
`groomQuote()`, and shows the lines, the total and the time at the salon. The default (a full groom for a medium,
curly dog with a nail grind) is $88 + $20 + $15 = **$123**, about 2 hr 30 min. A giant, double-coated full groom
with a nail grind and a de-shed is $140 + $30 + $15 + $40 = $225, about 4 hr 5 min.

The de-shed treatment is disabled for curly coats, and a puppy's first groom ignores the coat. Choices are saved
(`wag:estimate`) and written to the address (`?size=giant&coat=double&service=groom&add=nails,deshed`), so a link
opens the same estimate. **Book this groom** carries the service, coat and add-ons to the booking.

### Package finder and play group finder

On `daycare.html`, the package finder (`[data-pack-finder]`) compares a day pass, the two punch cards and monthly
unlimited for a number of days a month (1 to 26) and picks the cheapest; at 8 days it's the 20-day card at
$256 a month, $32 a dog a day. Ticking "A second dog from the same home" applies `SIBLING_DISCOUNT` to the second
dog. The play group finder (`[data-group-finder]`) suggests a group from weight, age and play style (under 25 lb:
Pocket Pack; 25 to 55: Midway Crew; over 55: Big Yard Bunch; puppies: Puppy Hour Group; seniors and mellow dogs:
Mellow Club) and links to its card.

### Boarding calculator and holiday peaks

The calculator (`[data-boarding]` on `daycare.html`) prices a stay with `boardingQuote()`: nights × the room rate
(plus `EXTRA_DOG` for each extra dog in a cozy room or den; the family suite is flat for up to three dogs), plus
`PEAK_FEE` per night in a holiday peak, plus `PLAY_RATE` per dog per night with daycare play. It opens on the first
Friday at least seven days away, for three nights, in a big-dog den. It warns when a stay is shorter than a peak's
minimum, and shows the drop-off and pick-up hours for those dates (holiday hours included).

Peaks are worked out for any year by `peakNights()`; a night is named by the date it starts:

| Peak | Nights | Minimum stay |
|------|--------|--------------|
| Winter holidays | December 19 to January 1 | 3 nights |
| Thanksgiving | Wednesday to Saturday | 3 nights |
| Easter weekend | Thursday to Saturday before Easter | 1 |
| Memorial Day weekend | Friday to Sunday | 1 |
| Fourth of July | July 2 to 4 | 1 |
| Pioneer Day | July 22 to 24 | 1 |
| Labor Day weekend | Friday to Sunday | 1 |

The "Coming holiday peaks" list shows the next five. The calculator reads `?in=2027-07-02&nights=3&dogs=2&room=cozy&play=1`
(or `?out=` instead of `?nights=`), and **Book this stay** carries the stay to the booking.

### Booking

`book.html` (`[data-booking]`) is a four-step form: **Service**, **Your dog**, **Day & time**, **Review**. Step 3
depends on the service:

- Grooms: the start times in `GROOM_SLOTS` for the next 21 days (Tuesday to Saturday). Times less than an hour
  away show "Too soon", some show "Booked" (worked out from `hash()` so they're stable), long grooms (a full groom
  on a large dog, anything on a giant dog) only start in the first two times, and early-closing days drop the late
  ones.
- Daycare: half-hour drop-off windows from `DROP_OFF`.
- Boarding: a check-in date, a morning or evening window, nights, a room and daycare play.
- Evaluation: `EVAL_SLOTS`, Monday to Friday.

Closed days and holidays are never offered. The summary (`[data-sum-*]`) shows the service, dog, time and price as
you go. Step 2 asks for the dog's name, breed, weight, coat and the expiry dates of the three vaccines; each date is
checked against the last day of the visit (check-out for boarding) and marked current, "runs out soon" (within 30
days) or expired. An expired vaccine stops the booking with a message.

The form is saved as a draft on the device after each change (`wag:booking-draft`). On the next visit a banner
offers **Continue booking** or **Start over**. Sending the form clears the draft and shows a confirmation with a
reference (`SS-` and four characters), the price and what happens next.

The booking reads `?service=groom&coat=curly&add=nails`, `?service=boarding&in=2027-07-02&nights=3&room=den&play=1`
and similar links from the other pages.

### My dogs

With "Save this dog on this device" ticked, the dog from step 2 is kept in `wag:dogs` (up to six). The **My dogs**
panel lists them with a drawing chosen from their coat and size (`DOG_LOOK`); **Use** fills step 2 with that dog and
**Remove** deletes it. After a removal, focus moves to the next dog in the list, or to the empty-list message.

### Team

`team.html` builds the cards from `STAFF`. Each card says "In today", "Back tomorrow" or the next day the person
works, from their `days`; the intro counts who's in. The filter buttons (`aria-pressed`) show one team and
announce the count; `team.html?team=grooming` opens on a team.

### New clients

The vaccine date checker (`[data-vax-check]`) compares three expiry dates with a visit date (a week from today to
start) and says which have run out. The FAQ uses `<details>` elements; the topic buttons (`[data-faq-filter]`) show
one topic, and `new-clients.html?topic=boarding#faq` opens on a topic.

### Before-and-after gallery

`gallery.html` builds nine cards from `GALLERY`, each with the "before" and "after" drawings stacked and a slider
that wipes between them. The slider is a real range input: drag it, or focus it and use the arrow keys. The coat
filter (`?coat=curly`) shows one coat type.

### Hours and holidays

The contact page shows the week's hours with today marked and the next five closures. `closedDays()` works out the
closed days for any year from `CLOSED_HOLIDAYS`: New Year's Day, Memorial Day, Independence Day, Pioneer Day
(July 24), Labor Day, Thanksgiving and Christmas Day. We're open Saturdays, so a holiday on a Saturday is taken on
that Saturday; one on a Sunday is taken the Monday after. On closed days boarding dogs are cared for as usual and
the desk opens `HOLIDAY_HOURS` (8 to 10am) for pick-ups. `EARLY_CLOSE` closes at 2pm on Christmas Eve and 4pm on
New Year's Eve when they fall Monday to Saturday. Add one-off closures to `EXTRA_CLOSED`:

```js
const EXTRA_CLOSED = [{ date: '2027-03-12', label: 'Staff first-aid training' }];
```

To open on a holiday, remove its id from `CLOSED_HOLIDAYS`.

### Previewing another date

Add `?now=YYYY-MM-DDTHH:MM` (Mountain time) to any page to see it at another date and time: open now, spots left,
booking days and times, peaks, closures and who's in all follow it, for example
`book.html?now=2027-07-01T09:00`. Copyright years follow the real date (or `?now=`).

### Back to top

A round button appears after you scroll about one screen. It respects reduced motion and moves focus to the main
content. It is the separate block at the end of `main.js`; delete that block and the `.back-to-top` styles to
remove it.

## Forms

| Form | Where | Validates |
|------|-------|-----------|
| Booking | `book.html` | A service; the dog's name, weight (2 to 250 lb), coat and vaccine dates (none expired by the end of the visit); a day, a time and, for boarding, nights and a room; your name, a 10-digit US phone and an email |
| Contact | `contact.html` | Name, email, optional US phone, optional 5-digit ZIP code, a message of 10 characters or more |
| Estimator, finders, calculator, vaccine checker | Grooming, daycare and new-client pages | Calculators only: nothing is sent |

Errors are shown under each field (`[data-error]`, linked with `aria-describedby`), the field gets
`aria-invalid="true"` and focus moves to the first problem. **The forms don't send anything** until you connect
them. Connect them in `main.js` where the comment says so, and show the confirmation only when your service answers
OK. With [Formspree](https://formspree.io):

```js
fetch('https://formspree.io/f/your-id', {
  method: 'POST',
  body: new FormData(form),
  headers: { Accept: 'application/json' }
}).then((r) => { if (r.ok) showSuccess(); else showError(); });
```

For the booking, put this in the `submit` handler of section 10 before the confirmation is built (the fields are
named `service`, `evaluated`, `name`, `breed`, `weight`, `coat`, `rabies`, `dhpp`, `bordetella`, `savedog`, `date`,
`time`, `nights`, `room`, `play`, `add`, `owner`, `phone`, `email` and `notes`). For the contact form, do the same
in section 14 (`name`, `email`, `phone`, `zip`, `topic`, `dog`, `message`). `contact.html?topic=boarding`
preselects the topic.

## Saved data (localStorage)

| Key | Shape | Written by | Validated on read |
|-----|-------|-----------|-------------------|
| `wag:estimate` | `{ "size": "medium", "coat": "curly", "service": "groom", "add": ["nails"] }` | Price estimator | Each value must be a key of `SIZES`, `COATS`, `GROOM_SERVICES` and `ADDONS`; anything else falls back to `ESTIMATE_DEFAULT` |
| `wag:booking-draft` | `{ "v": 1, "at": "<ISO time>", "step": 2, "f": { "service": "bath", "name": "…", … } }` | Booking | Version 1 only, a valid time, a known service, step 1–4, text fields cut to 500 characters, add-ons must be known; dates and times are checked again against today's choices |
| `wag:dogs` | `[{ "id": "…", "name": "…", "breed": "…", "weight": 14, "coat": "silky", "rabies": "2027-06-01", "dhpp": "…", "bordetella": "…" }]` | My dogs | An array of up to six; ids unique, a name, a weight of 2 to 250, a known coat, real dates or empty |

All access goes through one `safeStorage` object: when the browser blocks storage (a sandboxed frame, strict
privacy settings) or it is full, values are kept in memory for the page view, so the features still work. To reset,
clear the site's data in the browser, or run `localStorage.removeItem('wag:booking-draft')` in the console. Saved
dogs include vaccine dates: if you connect the booking to a real system, say so in your privacy notice.

## SEO and sharing

Each page has its own `<title>`, meta description, Open Graph tags, `theme-color` and favicon in its `<head>`.
`og:image` points at `assets/img/og-image.png` with a relative path; social sites need an absolute URL, so change
it on every page once you know your domain:

```html
<meta property="og:image" content="https://www.example.com/assets/img/og-image.png">
```

Consider adding a `sitemap.xml`, a `robots.txt` and `LocalBusiness` (or `PetStore`) structured data (JSON-LD) with
your real address, phone and hours.

## Accessibility

- Skip link, landmarks, one `<h1>` per page and a logical heading order.
- The mobile menu sets `aria-expanded`, closes with Escape and returns focus to its button.
- Visible focus outlines; text and buttons meet WCAG AA contrast (white on berry is 5.7:1, `ink-soft` on cream 7.7:1).
- Choice cards, time slots and add-ons are real radio buttons and checkboxes inside labels; filter buttons use
  `aria-pressed`; unavailable times are disabled with the reason in the label.
- Results that change (prices, totals, spots, the likely group, counts, the booking step) are in polite live
  regions; the booking moves focus to each step's heading and to the confirmation.
- The before-and-after slider is a labeled range input that works with the arrow keys.
- Each dog drawing has an `aria-label`, or is hidden when it's decoration.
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

Tailwind finds classes in the HTML and in `main.js`; a class built from pieces in JavaScript won't be found, so
write classes out whole. To publish, upload the folder (without `node_modules`) to any static host: Netlify Drop,
GitHub Pages, Cloudflare Pages or your own server. There is nothing to build on the host.

## Troubleshooting

| Problem | Fix |
|---------|-----|
| A new Tailwind class has no effect | Rebuild the CSS with `npm run build`. Classes only written inside JavaScript strings must appear whole in `main.js`. |
| "Open now", spots or booking times look wrong | They use Ogden time (`TIME_ZONE`). Check with `?now=`, and change `TIME_ZONE` for another city. |
| A day you're open shows as closed | Check `CLOSED_HOLIDAYS` and `EXTRA_CLOSED`, and the weekday's entry in `HOURS`, `DROP_OFF` or `GROOM_SLOTS`. |
| The booking banner keeps offering an old draft | Click **Start over**, or remove `wag:booking-draft` from localStorage. |
| A price on a page doesn't match the estimator | Prices come from the data in `main.js`; a few sentences quote prices as text. Search the HTML for `$`. |
| A dog drawing doesn't appear | `data-dog` must be a key of `DOGS`, spelled exactly (for example `shihtzu`, `chocolab`). |
| Forms show the confirmation but nothing arrives | They aren't connected yet. See [Forms](#forms). |
| A shared link shows no image | Set an absolute `og:image` URL. |

## License

MIT. The code and all included artwork are free for personal and commercial use. See `LICENSE.txt`.

Sniglet and Livvic are licensed under the SIL Open Font License and served by Google Fonts.

Scruff & Suds Dog Club, its team, their dogs, clients, reviews and grooms are fictional. Any resemblance to real
people, pets or businesses is a coincidence.
