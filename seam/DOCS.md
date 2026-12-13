# Seam documentation

## Overview

Seam is an online store for an independent clothing label. The fictional label, Hemlowe, cuts and sews its pieces
in a studio in downtown Los Angeles and runs one shop at 41 N. Raymond Avenue in Pasadena, California, on Pacific
time. The template is plain HTML5 with Tailwind CSS v4 and vanilla JavaScript, with no dependencies and no build
step needed to view it. This guide covers version 1.0.0. The template page, with a link to the live demo, is at
[freeframe.dev/templates/seam](https://freeframe.dev/templates/seam).

The look is editorial: a warm bone ground, deep ink text, one muted dusty indigo for links and highlights, large
Italiana display type over Proza Libre body text, and asymmetric grids. There are no photos. Every garment, fabric
swatch, lookbook figure and team portrait is drawn in SVG from `assets/js/data.js`, so a new product or color draws
itself.

## Quick start

1. Unzip the download.
2. Open `index.html` in a browser, or serve the folder (any static server works):

   ```sh
   npx serve .
   ```

   or `python3 -m http.server 8080`, then visit `http://localhost:8080`.
3. Edit `assets/js/data.js` (products, looks, hours, shipping) and the HTML pages, then reload.

Requirements: a modern browser. Google Fonts load from the internet. Node 24 is needed only to rebuild the CSS
after adding Tailwind classes (see [Building and deploying](#building-and-deploying)).

## Pages

| File | Purpose | Notable sections and features |
|------|---------|-------------------------------|
| `index.html` | Home | Current collection panel (season, title, look and palette from today), next drop date, new arrivals, shop by category with counts, the studio story, lookbook teaser, shop visit with live open or closed status, reviews |
| `shop.html` | Shop | Category, color and size filters with counts, sort, result count, "Clear filters", empty state, product cards with a save heart |
| `product.html` | Product | `?id=` piece with front, detail and fabric views, color swatches, sizes with sold-out sizes disabled, stock note, "Add to bag", save, size guide dialog, fit, length, details, fabric and care, "Complete the look", "Worn in the lookbook", a not-found view |
| `bag.html` | Bag | Lines with quantity steppers, "Remove" and "Save for later", free-shipping progress, shipping choice, promo code, summary |
| `checkout.html` | Checkout | Contact, delivery address or pickup, state select for sales tax, delivery dates, payment fields, order summary, confirmation with an order number |
| `lookbook.html` | Lookbook | Seven looks, each a drawn figure with its pieces, colors, prices and total |
| `about.html` | About | Story, how a piece gets made, team of five, fabrics and the pieces that use them, where to find the shop |
| `visit.html` | Visit and fittings | Map drawing, weekly hours with today marked, upcoming holidays and short days, Mending Night dates, fitting booking form (`#fittings`) |
| `help.html` | Help | Shipping table, returns, size guide (`#size-guide`), FAQ accordion, contact form |
| `404.html` | Not found | Two pieces drawn askew, links to the shop and home, the shop's phone |

Every page also has the header with the Bag and Saved drawers, a newsletter signup in the footer and a back-to-top
button.

## Project structure

```text
seam/
  index.html, shop.html, product.html, bag.html, checkout.html,
  lookbook.html, about.html, visit.html, help.html, 404.html
  assets/
    css/style.css      compiled Tailwind CSS (generated; do not edit by hand)
    js/data.js         the store's data: shop, hours, holidays, fittings, shipping, promo, tax,
                       seasons, categories, colors, fabrics, sizes, products, looks, team
    js/main.js         all interactions and the SVG artwork, in 14 numbered sections
    img/favicon.svg    the hanger mark
    img/og-image.svg   social image source (1200×630)
    img/og-image.png   social image used by og:image
  src/input.css        Tailwind source: color and font tokens, buttons, fields, chips, reveal, back to top
  package.json         npm scripts to rebuild the CSS
  README.md            short introduction
  DOCS.md              this guide
  CHANGELOG.md         version history
```

`data.js` is loaded before `main.js` on every page and sets `window.HEMLOWE`. `main.js` reads it and does nothing
if it is missing.

## Customizing

### Brand and colors

Colors are tokens in the `@theme` block at the top of `src/input.css`, so each one is also a Tailwind class
(`bg-bone`, `text-muted`, `border-line`, `text-indigo`):

| Token | Value | Used for |
|-------|-------|----------|
| `--color-bone` | `#f3eee4` | Page background, text on dark panels |
| `--color-paper` | `#faf7f1` | Cards, fields, the drawer footers |
| `--color-oat` | `#e7dfd0` | Panels and hover backgrounds |
| `--color-line` | `#d6cbb8` | Borders and hairlines |
| `--color-ink` | `#1e1f29` | Text, dark buttons, the footer |
| `--color-muted` | `#5d5953` | Secondary text |
| `--color-indigo` / `--color-indigo-dark` | `#434f7e` / `#333d66` | The signature color: links, kickers, focus outlines, saved badge |
| `--color-mist` | `#e2e3ea` | Indigo-tinted panels |
| `--color-alert` | `#9c3423` | Errors, sold out, low stock (errors on the ink footer use the lighter `#f0a690`) |

To change the signature color, edit the two indigo tokens and rebuild the CSS:

```css
@theme {
  --color-indigo: #6b4a3a;
  --color-indigo-dark: #553a2d;
}
```

Garment colors are not tokens: they are the `hex` values in `COLORS` in `data.js`, used for the drawings, the
filter swatches and the product color picker. The drawings work out their own line and shadow tones from each hex
(`Art.tones` in `main.js`), so any color reads on light or dark cloth.

### Typography

Two Google Fonts are loaded by the `<link>` in the `<head>` of every page:

```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Italiana&amp;family=Proza+Libre:ital,wght@0,400;0,500;0,600;1,400&amp;display=swap">
```

`--font-display` (Italiana) is used through the `display` class and `font-display`; `--font-sans` (Proza Libre) is
the body font. To swap a font, change the family in the link on every page and the matching token in
`src/input.css`, then rebuild the CSS. Italiana has only one weight, so headings get their weight from size.

### Content

Store data lives in `assets/js/data.js`, in six numbered sections:

| Name | What it holds |
|------|---------------|
| `SHOP` | Name, street, city, state, ZIP, phone, fittings phone, email, studio line shown in product details |
| `TIMEZONE` | `'America/Los_Angeles'`: every date and time on the site is the shop's |
| `HOURS`, `DECEMBER_MONDAYS` | Weekly hours, Sunday first (`null` = closed); Monday hours used in December |
| `CLOSED_DAYS`, `SHORT_DAYS`, `EXTRA_CLOSURES` | Holidays by rule, early-closing days, one-off closures |
| `MENDING` | Mending Night: first Thursday of the month, 6 to 8pm |
| `FITTINGS` | Days offered, start times and the three appointment types with their length |
| `FREE_SHIPPING`, `SHIPPING`, `PROMO`, `TAX`, `MAX_QTY` | Free ground shipping from $150, the three shipping methods, the promo code, California sales tax, the most of one line |
| `SEASONS` | The four collections: month, title, the look that leads it, a line of copy, four colors |
| `CATEGORIES`, `COLORS`, `FABRICS` | Keys used by the products, with labels, swatch hex values and fabric notes |
| `SIZES`, `ONE_SIZE`, `SIZE_CHART` | `XS` to `XL`, `'One size'` for accessories, body measurements in inches |
| `PRODUCTS` | The 17 pieces |
| `LOOKS` | The seven lookbook looks |
| `TEAM` | The five people on the about page |

To add a product, add an object to `PRODUCTS`. The `id` is used in URLs (`product.html?id=...`); keys must exist in
`CATEGORIES`, `COLORS` and `FABRICS`:

```js
{ id: 'arroyo-skirt', name: 'Arroyo Skirt', category: 'dresses', art: 'wrap', price: 138, fabric: 'linen',
  colors: ['olive', 'natural'], isNew: true,
  stock: { XS: 2, S: 3, M: 3, L: 1, XL: 0 },
  blurb: 'A wrap skirt in washed linen with a long tie.',
  fit: 'Adjustable at the waist. Take your usual size.',
  length: '33 in. on size M',
  details: ['Long waist tie', 'One patch pocket'],
  care: ['Machine wash cold', 'Line dry'],
  pairs: ['atwater-shirt', 'opal-tote', 'halsey-hat'] },
```

| Field | Notes |
|-------|-------|
| `art` | Which drawing to use (see [Images and artwork](#images-and-artwork)) |
| `price`, `was` | Whole dollars. Add `was` (the earlier price) to put a piece on sale; the promo code skips sale pieces |
| `colors` | The first color is the default on cards and product pages |
| `stock` | Pieces left per size; `0` is sold out. Accessories use `{ 'One size': 9 }`. Give at least one size stock |
| `isNew`, `unisex` | "New this season" and "Unisex" tags; `isNew` pieces lead the "New first" sort and the home page |
| `pairs` | Product ids for "Complete the look" |

Product order in the array is the "Featured" sort. A look is `{ id, title, pose, skin, hair, hairStyle, ground,
note, items }`, where `items` is a list of `[productId, color]` pairs, `pose` is `'stand'`, `'walk'` or `'hip'`
and `hairStyle` is `'bob'`, `'bun'`, `'long'`, `'crop'` or `'curls'`. The FAQ, returns copy, reviews and the
about story are plain HTML in the pages.

### Images and artwork

All artwork is SVG generated in section 3 of `main.js` (`Art`):

| Function | Draws | Size (viewBox) |
|----------|-------|----------------|
| `Art.garment(type, hex)` | A flat garment | 300 × 360 |
| `Art.swatch(weave, hex)` | A fabric swatch with pinked edges | 120 × 120 |
| `Art.figure(look)` | A lookbook figure wearing the look's pieces | 220 × 540 |
| `Art.portrait(person)` | A team portrait | 160 × 160 |

Garment types for `art`: `shirt`, `camp`, `overshirt`, `slip`, `wrap`, `tiered`, `trouser`, `drawstring`,
`wideleg`, `cardigan`, `crew`, `vest`, `chore`, `trench`, `tote`, `scarf`, `hat`. Swatch weaves for `FABRICS`:
`slub`, `plain`, `crinkle`, `twill`, `canvas`, `rib`, `cable`.

In the HTML, `data-art="product-id" data-color="rust"` fills an element with that product's drawing (add
`data-ground` to tint its background), `data-swatch="linen" data-color="natural"` draws a swatch, and
`data-figure="look-id"` draws a look's figure.

To use photos instead, replace the drawing in `productArt()` (end of section 3 of `main.js`) with an `<img>` and keep
the 5:6 frames (`aspect-[5/6]` on cards, product pages and bag lines) or crop your photos to match. Lookbook
frames are 4:5.

The social image is `assets/img/og-image.png` (1200×630), exported from `assets/img/og-image.svg`. The favicon is
`assets/img/favicon.svg`.

### Navigation, header and footer

The header (announcement bar, logo, main nav, Saved and Bag buttons, mobile menu) and the footer (newsletter,
links, address, live open or closed status) are repeated in each HTML file. To add a page, copy an existing page, change its `<title>`,
description, `<main>` and `data-page` on `<body>`, and add the link to the desktop nav, the mobile menu and the
footer in every file. Mark the current page's links with `aria-current="page"`.

`data-page` tells `main.js` which page script to run (`home`, `shop`, `product`, `bag`, `checkout`, `lookbook`,
`about`, `visit`, `help`). The Bag and Saved drawers are built by `main.js`, so there is nothing to copy for them.

## Features

### Shop clock and preview

Every date on the site is worked out in `TIMEZONE` (Pacific), so a visitor in another state sees the shop's real
day. `shopNow()` in section 2 of `main.js` returns the shop's date and time. To preview another moment, add
`?now=YYYY-MM-DDTHH:MM` (shop time) to any page, for example `index.html?now=2027-06-12T10:15`; the preview clock
keeps ticking from there. The footer year, the collection, the open or closed status, holidays, Mending Night
dates, fitting days, delivery dates and the card expiry check all follow it.

### Seasons and the current collection

A collection drops on the first Thursday of its first month (March, June, September, December). `collections()`
picks the latest drop on or before today and the one after it, so the home page never shows a past season.

| Today (example) | Home page shows |
|-----------------|-----------------|
| Dec 13, 2026 | "Winter 2026/27", Blue Hour; next: "Spring 2027, Jacaranda, arrives Thursday, March 4." |
| Mar 4, 2027 | "Spring 2027", Jacaranda; next: Summer 2027, Long Shade, Thursday, June 3 |

Winter labels span two years ("Winter 2026/27"). Each season's `look` leads the home page panel, with its pieces
and four `colors` as the palette. Elements marked `data-season-label`, `data-season-title`, `data-season-line`
and `data-next-drop` are filled in on any page. There is no date to update each year.

### Shop status, hours and holidays

`dayInfo(date)` decides each day: `EXTRA_CLOSURES` first, then `CLOSED_DAYS`, then `HOURS` (with
`DECEMBER_MONDAYS` on Mondays in December) and `SHORT_DAYS`. Holiday rules are:

```js
{ name: 'Christmas Day', date: '12-25' },                      // fixed date
{ name: 'Easter Sunday', rule: 'easter' },                     // worked out for each year
{ name: 'Thanksgiving', month: 11, weekday: 4, nth: 4 },       // 4th Thursday (nth -1 = last)
```

Elements with `data-shop-status` show "Open now until 7pm", "Opens today at 11am" or "Closed today for Christmas
Day" with the next opening, and refresh every 30 seconds. The visit page lists the week's hours with today marked,
the next five holidays and short days (`upcomingExceptions`) and the next three Mending Nights (`mendingDates`,
skipping closed days). To close for a day, add it to `EXTRA_CLOSURES`:

```js
const EXTRA_CLOSURES = { '2027-02-08': 'Stocktaking' };
```

### Shop filters

`initShop()` (section 8) builds the filters from `CATEGORIES`, `COLORS` and the sizes. Category is one choice
(radio buttons); colors and sizes are toggle buttons with `aria-pressed`, and any of the chosen values matches. A
size filter shows only pieces with that size in stock. The state is kept in the URL with `history.replaceState`,
so filtered views can be shared:

| Parameter | Values |
|-----------|--------|
| `category` | A key of `CATEGORIES` |
| `color` | Comma list of `COLORS` keys, e.g. `color=rust,blush` |
| `size` | Comma list of `XS`, `S`, `M`, `L`, `XL`, `one-size` |
| `sort` | `featured` (default), `new`, `price-asc`, `price-desc`, `name` |

`shop.html?category=dresses&color=rust,blush&size=M&sort=price-desc` shows three dresses, Faye, Cove and Callie.
Unknown values are ignored. On small screens the filters fold behind a "Filters" button.

### Product page

`product.html?id=atwater-shirt` shows a piece; without `id` it shows the first product, and an unknown id shows
"We couldn’t find that piece". `?color=ink` picks a color and `?size=M` preselects a size in stock. Choosing a
color redraws the garment and its thumbnails and updates the URL. The three views are the full garment, a close
detail and the fabric swatch.

Sizes are radio buttons; sold-out sizes are disabled and announced as sold out. The note under them says "Only 2
left in M." when two or fewer are left, or which sizes are sold out. "Add to bag" without a size shows "Choose a
size first." and moves focus to the first size; with a size it adds one and opens the bag drawer. "Size guide"
opens a native `<dialog>` with `SIZE_CHART` and the piece's fit note (Esc or the backdrop closes it). Accessories
with `'One size'` hide the size guide link.

### Bag and drawers

The bag is a list of lines `{ id, color, size, qty }`. A line holds at most `MAX_QTY` (5) or the stock left,
whichever is lower; the "+" button disables at the cap. Adding more than is left shows a message instead. The bag
drawer shows each line with a stepper, free-shipping progress ("You’re $2 away from free ground shipping."),
the subtotal and links to the bag and checkout. Changes in another tab update the page.

Both drawers are `role="dialog"` with `aria-modal`, keep Tab inside while open, close with Esc or the backdrop, and
return focus to the button that opened them.

### Promo code, shipping and tax

`totals()` (section 4) does all the money:

| Step | Rule |
|------|------|
| Promo | `FIRSTFIT` takes 15% off full-price pieces only (pieces with `was` are left out) |
| Free shipping | Ground is free when the subtotal after the promo is at least `FREE_SHIPPING` ($150) |
| Shipping | Ground $8 (5 to 7 business days), 2-Day $18, pickup in Pasadena free |
| Tax | `TAX.rate` (10.25%) on the subtotal after the promo for California addresses and pickup; other states show $0 |

Worked example with one Atwater Shirt ($148): ground $8, estimated total $156. With `FIRSTFIT`: −$22.20,
$133.80. Two shirts: $296, −$44.40, ground free, $251.60. At checkout to a California address with one shirt and
the code: tax $12.89, total $146.69.

The tax rate is Pasadena's combined rate, used for every California address. A real store should use its payment
provider's tax calculation. The chosen shipping method and promo code are saved, so checkout matches the bag.

### Checkout

`initCheckout()` (section 11) fills the state select (California by default), shows the address or the pickup
details, and gives delivery dates in business days that skip weekends and holidays: "Arrives between Fri, Dec 18
and Tue, Dec 22." for ground on Dec 13, 2026, or "Ready to pick up from Monday, December 14 at 41 N. Raymond
Avenue." The card number is grouped in fours and checked with the Luhn rule (4242 4242 4242 4242 passes), the
expiry must be MM / YY and not in the past, and the code is 3 or 4 digits.

"Place order" validates, then shows "Thank you, {first name}." with an order number like `HL-204817`, the
delivery dates, the lines and totals, and "No payment is taken on this site, so your card hasn’t been charged."
The bag and promo code are cleared. An empty checkout names the last order placed on the device.

### Saved pieces

The heart on any card or product page saves a piece in the color shown and announces it with a toast ("See
saved" opens the drawer). The Saved drawer lists each piece with the sizes still in stock, "Choose a size" and
"Remove". "Save for later" on the bag page moves a line to Saved. The badge on the header heart shows the count.

### Lookbook

`initLookbook()` (section 12) draws each look in `LOOKS` with its title, note, pieces in their colors, prices and
the total, alternating sides on wide screens. Each look has an anchor (`lookbook.html#look-first-frost`); product
pages link to the looks a piece appears in.

### Fitting booking

The visit page's form (`#fit-form`) offers the three `FITTINGS.types` ("Try-on and fit" 45 minutes, "Hem or
alteration" 30, "Wardrobe session" 60), the next `daysAhead` (14) open days starting tomorrow, and the start times
in `FITTINGS.slots` that end at least 30 minutes before that day's closing. A few times show as booked
(`slotTaken()`, the same for every visitor on a given day, and never all of them); booked times are disabled. On
short days the form says when the shop closes. To use real availability, replace `slotTaken()` with your booking
system's data.

### Back to top

A button appears after about one screen of scrolling. It returns to the top (instantly with reduced motion) and
moves focus to the main content. Remove the "Back to top" block at the end of `main.js` and the `.back-to-top`
styles in `src/input.css` to drop it.

## Forms

Forms validate in the browser with inline messages linked by `aria-describedby`, focus the first problem in page
order, and then show a success state in the form's place. A message clears as soon as the field is fixed. No form
sends anything until you connect it, and no success message says an email was sent.

| Form | Page | Checks | Success |
|------|------|--------|---------|
| Checkout (`#checkout-form`) | `checkout.html` | Name, email, phone format if given, address, city, 5-digit ZIP (or ZIP+4) unless pickup, name on card, card, expiry, code | Order confirmation with an `HL-` order number |
| Fitting (`#fit-form`) | `visit.html` | A time, name, phone, email; notes up to the counted limit | "You’re booked in, {first name}.", the appointment and a reference like `FT-7K2Q` |
| Contact (`data-form="contact"`) | `help.html` | Name, email, message; order number like `HL-204817` if given | "Thanks, {first name}." and a reference like `HL-7K2Q` |
| Newsletter (`data-form="newsletter"`) | Footer of every page | Email | "You’re on the list." |
| Promo code (`data-promo-form`) | `bag.html` | The code matches `PROMO.code` (any case) | "Promo code FIRSTFIT applied." |

Validation rules come from `data-validate` (`email`, `tel`, `zip`, `order`, `card`, `expiry`, `cvc`), `required`,
`maxlength` and `minlength`; a radio group uses `data-group` with its message in `data-msg`.

To connect a form service such as Formspree, change the handler in `initForms()` or the `setupValidation(...)`
callback in `initFittings()` and `initCheckout()`, and show the success state only when the service answers OK:

```js
fetch('https://formspree.io/f/your-id', { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
  .then((r) => (r.ok ? successSwap(form, '<p>Thanks, we have it.</p>') : alert('Sorry, that didn’t send. Please call us.')));
```

For real payments, send the bag to your payment provider (for example a Stripe Checkout session created on your
server) from the checkout callback instead of showing the confirmation, and never post card numbers to a form
service.

## Saved data (localStorage)

All storage goes through `safeStorage` in section 1 of `main.js`, which falls back to memory when the browser
blocks localStorage (the bag and saved list then last for the page view) and keeps a change in memory when storage
is full.

| Key | Shape | Validation on read |
|-----|-------|--------------------|
| `hemlowe-bag` | `[{ "id": "atwater-shirt", "color": "natural", "size": "M", "qty": 1 }]` | `normalizeBag()`: the product, color and size must exist and the size be in stock; quantity is a whole number capped by `MAX_QTY` and stock; duplicates merge; at most 40 lines |
| `hemlowe-saved` | `[{ "id": "zuma-crew", "color": "oat" }]` | `normalizeSaved()`: known products only, one entry each, an unknown color falls back to the first; at most 60 |
| `hemlowe-checkout` | `{ "ship": "ground", "promo": "FIRSTFIT" }` | `readCheckout()`: `ship` must be a key of `SHIPPING`, `promo` must match `PROMO.code` |
| `hemlowe-last-order` | `{ "number": "HL-204817", "date": "2026-12-13", "total": 146.69, "ship": "ground", "count": 1 }` | Shown only when `number` looks like `HL-` and six digits |

Product lookups use own keys only, so ids such as `constructor` or `__proto__` in a URL or saved data are treated
as unknown. Empty lists remove their key. To reset, remove the keys in the browser's developer tools
(Application → Local Storage).

## SEO and sharing

Each page has its own `<title>`, meta description, Open Graph and Twitter tags in its `<head>`. The product page
sets the title and description from the product in `initProduct()`. `og:image` is a relative path
(`assets/img/og-image.png`); most social sites need an absolute URL, so set it to your domain on every page:

```html
<meta property="og:image" content="https://www.example.com/assets/img/og-image.png">
```

Add a `sitemap.xml` with the ten pages (leave out `404.html`) and a `robots.txt` pointing to it. Product pages
share one file, so list the product URLs you want found (`product.html?id=...`). Shop and product structured data
(`Product`, `ClothingStore`) can be added as JSON-LD in the `<head>` if you need it.

## Accessibility

- A skip link, landmarks (`header`, `nav`, `main`, `footer`) and one `h1` per page. The product page removes
  whichever of its two views (the piece or "not found") isn't used, so it also has one.
- Visible focus outlines in indigo, 44px touch targets on header and drawer controls.
- Filters, colors, sizes and fitting times are real radio buttons or `aria-pressed` buttons; sold-out sizes and
  booked times are disabled and say so to screen readers.
- Drawers and the menu trap focus while open, close with Esc and return focus. The size guide is a native
  `<dialog>`.
- Quantity changes, the toast and form results are announced with live regions; after a change focus stays on the
  same control, and removing the last piece in the bag moves focus to the empty state's link.
- Every drawing is either decorative (`aria-hidden`) or labeled, for example "Atwater Shirt in Natural, front view".
- Scroll reveals, drawer slides and smooth scrolling are turned off with `prefers-reduced-motion`.
- Text colors meet WCAG AA contrast on the bone and paper backgrounds and on the ink footer.

When editing, keep one `h1` per page, give new inputs a `<label>`, and keep the `aria-describedby` pattern for
messages.

## Building and deploying

The compiled CSS is included. After adding Tailwind classes, rebuild it (Node 24):

```sh
npm install
npm run build    # or: npm run watch
```

Tailwind scans the HTML pages and `assets/js/*.js`, so classes written inside JavaScript strings are included.

To deploy, upload the folder to any static host: Netlify Drop, GitHub Pages, Cloudflare Pages or your own server.
There is no server code. `404.html` is picked up automatically by most static hosts.

## Troubleshooting

- **New classes have no effect:** rebuild the CSS with `npm run build`.
- **The bag shows pieces you removed from the data:** they are dropped on the next load by `normalizeBag()`. A
  piece whose size is now sold out is dropped too.
- **The home page shows the wrong season:** seasons follow the shop's date. Check the computer's clock, or remove
  a `?now=` preview from the URL.
- **A date or "Open now" looks off by a day or a few hours:** everything is in `TIMEZONE`. Change it in `data.js`
  if the shop is in another zone, along with the "Pacific" wording in the pages.
- **A size can't be chosen:** its stock is `0` in `PRODUCTS`. Raise it to sell that size again.
- **The promo code doesn't change the total:** the bag holds only sale pieces, which the code skips.
- **A fitting day is missing:** the shop is closed that day (a Monday outside December, a holiday or an
  `EXTRA_CLOSURES` date).
- **Saved items don't persist in a preview frame:** some sandboxed frames block storage; the site then keeps the
  bag in memory for the page view only.

## License

MIT. The code and all included artwork are free for personal and commercial use; see `LICENSE.txt` in the
download.

Italiana and Proza Libre are provided by Google Fonts under the SIL Open Font License.

Hemlowe, its people, products, looks and reviews are fictional; the garments, swatches, figures and portraits are
original drawings.
