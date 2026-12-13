# Conduit documentation

## Overview

Conduit is a multi-page marketing website for a fictional AI workflow automation product: teams wire triggers, AI
agent steps, tool calls and human approvals into workflows that run on their own and stop for a person when it
matters. The company, Switchyard Labs, Inc., is based at 33 N Central Ave, Suite 210 in Medford, Oregon, and works
in Pacific time. The site is built with HTML5, Tailwind CSS v4 and vanilla JavaScript, in a dark "circuit board"
style: solder-mask green-black panels, copper traces, a volt-green signal for whatever is running, and a light
"printed schematic" theme one click away. This is version 1.0.0. See the template page at
[freeframe.dev/templates/conduit](https://freeframe.dev/templates/conduit), which links to the live demo.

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
| `index.html` | Home | "What's new" link, hero with an approval card and live log, interactive workflow canvas (three workflows, Run, approve or reject, run log and totals), building blocks, customer quotes, how it works, call to action |
| `product.html` | Product tour | Tabs for triggers, agents, tools, approvals and observability (with run replay), guardrail playground, eval gate, deploy history |
| `integrations.html` | Integrations | 32 integrations with drawn icons, category filters, search, a detail dialog per app, custom HTTP and webhook example |
| `templates.html` | Workflow gallery | 12 ready-made workflows, team filter, sort, "New" badges, a detail dialog with the steps and a deep link |
| `pricing.html` | Pricing | Monthly/yearly switch, four plans, usage estimator (runs × steps) with overage math, comparison table, billing FAQ |
| `changelog.html` | Changelog and status | Status widget with 90-day uptime per component and recent incidents, release list with type filters, quick start code tabs |
| `security.html` | Security and trust | Practices, data retention by plan with dates worked out from today, subprocessors, vulnerability reports |
| `company.html` | About | Story, principles, eight team portraits, office with live open/closed hours, open roles with pay ranges |
| `demo.html` | Book a demo | Time slots in Pacific time shown in the visitor's zone too, validated form, saved draft, confirmation with a reference |
| `404.html` | Not found | A wire that ends in nothing, links to the main pages |

## Project structure

```text
conduit/
  index.html ... 404.html   the ten pages (header and footer are repeated in each)
  assets/
    css/style.css           compiled Tailwind CSS (generated; don't edit by hand)
    js/data.js              all content and settings the scripts read (window.CONDUIT)
    js/main.js              every interaction: theme, canvas, filters, dialogs, pricing, status, forms
    img/favicon.svg         the Conduit mark
    img/og-image.svg        social image source
    img/og-image.png        social image (1200 x 630) used by og:image
  src/input.css             Tailwind source: design tokens (@theme), light theme and components
  package.json              scripts to rebuild the CSS
  README.md                 short introduction
  DOCS.md                   this guide
  CHANGELOG.md              the template's own changelog
  LICENSE.txt               MIT license (in the download)
```

## Customizing

### Brand and colors

All colors are Tailwind theme tokens in the `@theme` block of `src/input.css`; the light theme redefines the same
tokens under `:root.light` a few lines below. The ones that matter most:

| Token | Dark default | Light | Used for |
|-------|--------------|-------|----------|
| `--color-board` | `#07110d` | `#eef2ec` | Page background |
| `--color-board-2` | `#0c1913` | `#ffffff` | Panels and cards |
| `--color-board-3` | `#13251d` | `#e4ebe2` | Inputs, raised parts, hovered rows |
| `--color-line` | `#1f362c` | `#cfd9cc` | Hairlines and borders |
| `--color-fg` | `#e4eee8` | `#0d1c15` | Headings and body text |
| `--color-muted` / `--color-subtle` | `#a9bdb3` / `#8fa69b` | `#3b4f45` / `#4f6358` | Secondary text and captions |
| `--color-copper` | `#ec9a62` | `#a24b14` | The brand accent: buttons, links, wires |
| `--color-volt` | `#c8ec5a` | `#4c6a00` | The running step, success |
| `--color-sky` | `#82c9ff` | `#1d64a0` | Trigger steps |
| `--color-rose` | `#ffa3c2` | `#a82d63` | Human approval steps |
| `--color-gold` | `#f2cd5e` | `#7f5b00` | Branches and warnings |
| `--color-danger` | `#ff9384` | `#b3261e` | Errors (always with a word) |

Each step kind has a color pair (`--color-sky` and `--color-sky-soft` and so on), used through the `.k-trigger`,
`.k-agent`, `.k-tool`, `.k-approval` and `.k-branch` classes in `src/input.css`. To change the brand color, edit
copper in both themes and its hover and text-on colors, then rebuild:

```css
@theme {
  --color-copper: #5fc4b4;
  --color-copper-strong: #8ad8cb;
  --color-on-copper: #04201b;
}
```

Also update the `theme-color` values in `applyTheme()` in `main.js` and in each page's `<meta name="theme-color">`
if you change the background. Text colors were picked to meet WCAG AA on every surface; check contrast after
changing them.

### Typography

Exo 2 (headings and body, variable weight 400 to 800) and Inconsolata (logs, labels, numbers) load from Google Fonts
with one `<link>` in each page's `<head>`:

```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Exo+2:wght@400..800&amp;family=Inconsolata:wght@400..700&amp;display=swap" />
```

To swap them, change that link in every page and the `--font-sans` and `--font-mono` tokens in `src/input.css`,
then rebuild the CSS. The social image (`og-image.svg`) names Exo 2 too.

### Content

Page text lives in the HTML files. Everything the scripts draw comes from `assets/js/data.js`, which sets
`window.CONDUIT`:

| Constant | What it holds |
|----------|---------------|
| `COMPANY` | Name, address, time zone (`America/Los_Angeles`), phones, emails, office hours |
| `MODELS` | The two model tiers on the canvas and their price per 1,000 tokens |
| `WORKFLOWS`, `WORKFLOW_ORDER` | The three canvas workflows: eight steps each, the approval question, the reject step and the ending text |
| `CATEGORIES`, `INTEGRATIONS` | Integration categories and the 32 apps (description, triggers, actions, drawn icon) |
| `TEAMS`, `TEMPLATES` | Gallery teams and the 12 ready-made workflows |
| `PLANS`, `PLAN_ORDER`, `ESTIMATOR` | Plan prices, included steps, overage per 1,000 steps, estimator defaults and limits |
| `GUARD`, `EVALS` | Guardrail playground samples and the eval gate suites |
| `NEW_DAYS`, `RELEASES` | How long a release or template counts as new, and the changelog |
| `COMPONENTS`, `STATUS_DAYS`, `INCIDENTS` | Status widget components, the uptime window and the incident list |
| `DEMO`, `TEAM_SIZES`, `USE_CASES` | Demo booking days and slot times, and the form's choices |
| `RETENTION` | Days each plan keeps run logs, inputs and outputs, and audit events |
| `TEAM`, `ROLES` | Team portraits and open roles |

To add a workflow to the gallery, add an entry to `TEMPLATES`. `steps` are `[kind, label]` pairs drawn as the mini
diagram; `canvas` (optional) names a `WORKFLOWS` key so the dialog can open it on the home page:

```js
{ id: 'renewal-reminders', name: 'Send renewal reminders', team: 'sales', addedDaysAgo: 2, runs: '64',
  summary: 'Thirty days before a contract renews, drafts a note to the customer for the account owner to approve.',
  steps: [['trigger', 'Daily at 7:00 a.m.'], ['tool', 'Find renewals'], ['agent', 'Draft note'], ['approval', 'Owner reviews'], ['tool', 'Send email']],
  apps: ['schedule', 'crm', 'mail'], avgSteps: 5, avgSeconds: 3.1 },
```

`addedDaysAgo` counts back from today, so the "Added" date and the "New" badge never go stale. `apps` must be ids
from `INTEGRATIONS`. To add an integration, give it a unique `id`, a `cat` from `CATEGORIES`, `triggers`, `actions`
and an `icon`: the inside of a 32 × 32 SVG drawn with strokes (the outer `<svg>` is added for you).

### Images and artwork

Every picture is SVG drawn in the page or by `main.js`: the canvas graph and mini diagrams, integration icons,
team portraits (`portrait(look)` in `main.js`, set by each `TEAM` entry's `look`), the office map, the 404 wire and
the circuit traces in the background. To use photos for the team, replace the `portrait(p.look)` call in
`initTeam()` with an `<img>` and keep a 1:1 crop. The social image is `assets/img/og-image.png` (1200 × 630),
exported from `og-image.svg`; edit the SVG and export it again at the same size. The favicon is
`assets/img/favicon.svg`.

### Navigation, header and footer

The header and footer are repeated in each page. The header links Product, Integrations, Templates, Pricing,
Changelog and Company, with **Book a demo** as the button; the mobile menu (`#mobile-menu`) adds Security. Mark the
current page's link with `aria-current="page"`. To add a page, copy one that's close, change its `<title>`,
description and Open Graph tags, and add the link to the header, the mobile menu and the footer of every page.

### Dark and light themes

The site is dark by default for every visitor. The theme button in the header (`[data-theme-toggle]`,
`aria-pressed="true"` when light is on) switches to the light theme and saves the choice in `conduit:theme`. A small
script in each page's `<head>` adds the `light` class to `<html>` before the page paints, so a saved light choice
never flashes dark. Light styles use the same tokens, so most markup needs nothing; for the rare exception there
is a `light:` variant (`light:bg-white`).

Dark is the default on purpose, because the product's look is the dark board. To follow the visitor's system
setting when they haven't chosen, change the head script on every page to:

```html
<script>(function(){var d=document.documentElement,t=null;d.classList.add('js');try{t=window.localStorage.getItem('conduit:theme')}catch(e){}if(t==='light'||(t!=='dark'&&window.matchMedia('(prefers-color-scheme: light)').matches))d.classList.add('light')})();</script>
```

`initTheme()` already keeps whatever class the head script set when nothing is saved. To ship dark only, remove
the theme buttons and the head script's `light` line.

## Features

### Workflow canvas

The home page canvas (`[data-canvas]`, `initCanvas()` in `main.js`) shows one of three workflows from `WORKFLOWS`:
**Triage support emails**, **Qualify inbound leads** and **Reconcile invoices**. Pick one with the buttons above the
graph, then press **Run workflow**. Nothing is called: the run is scripted and the same every time. Each step lights
up in turn (for 0.3 × its time in `ms`, clamped to 0.42 to 1.1 seconds), the wire into it animates, and the
terminal log prints a timestamp, the step kind, the app or model, and the step's output.

The run stops at step 6, the approval, with a card asking the question from the workflow's `approval` settings.
The approve button finishes the main path; the reject button runs the workflow's `reject` step instead and ends
there. The summary shows the status, total time, tokens, model cost and steps:

| Workflow | Approved | Rejected |
|----------|----------|----------|
| Triage support emails | Succeeded, 4.29 s, 1,598 tokens, $0.0151, 8 of 8 | 3.74 s, 1,598 tokens, $0.0151, 7 of 7 |
| Qualify inbound leads | 3.78 s, 1,570 tokens, $0.0124, 8 of 8 | 3.44 s, 1,570 tokens, $0.0124, 7 of 7 |
| Reconcile invoices | 7.18 s, 4,470 tokens, $0.0431, 8 of 8 | 6.49 s, 4,470 tokens, $0.0431, 7 of 7 |

Time is the sum of each step's `ms`; cost is each agent step's `tokens / 1000 × MODELS[model].per1k` (fast model
$0.002, deep model $0.012). The approval wait doesn't count. `?wf=support`, `?wf=leads` or `?wf=invoices` opens a
workflow, and picking one updates the URL. **Reset** clears the run.

Screen readers hear each step and the approval question through a polite live region, focus moves to the approval
card when it appears, and the steps are also an ordered list (shown under the graph on small screens, read by screen readers on wide
ones). With reduced motion the wires
don't animate and the steps change without the glow.

### Product tabs

The product tour's five tabs (Triggers, Agents, Tools, Approvals, Observability) follow the tabs pattern: arrow
keys, Home and End move between tabs (`initTabs()`). Because that group has `data-tabs-hash`, picking a tab sets
the URL hash (`#approvals`) and a link with the hash opens that tab. The quick start code tabs on the changelog
page use the same script without the hash.

### Guardrail playground

`initGuard()` applies switchable rules to a sample agent step from `GUARD.samples` (Support reply, Customer intake,
Lead research): hide card numbers (keeps the last four), hide emails and phone numbers, a tool allowlist
(`GUARD.allowlist`) and a spend cap per run (`GUARD.spendCap`, $0.05). It shows the text as the next step would see
it, each tool call as allowed or blocked, and a verdict: **Passes**, **Paused for review** (over the cap) or
**Blocked** (a tool not on the list). With every rule on, Customer intake is blocked and reads "Customer wrote: my
card [card ending 7899] was charged twice. Reach me at [email] or [phone]."

### Eval gate

`initEvals()` compares a candidate change against the live prompt over six test suites in `EVALS`. A suite that
drops more than `EVALS.maxDrop` (2) points, or a must-pass suite that fails a case, blocks the deploy. "Prompt v8,
same model" scores 95.5% against 93.2% live and is **Ready to deploy**; "Prompt v8 on the fast model" scores 90.1%
and is blocked by Refund policy, Tool choice and Made-up facts.

### Integrations directory

`initIntegrations()` draws the apps in `INTEGRATIONS` with category filters (`aria-pressed` toggles with counts)
and a search box that matches every word against the name, description, category, triggers and actions. The state
is in the URL: `integrations.html?cat=finance&q=refund` shows "1 integration in Finance matching “refund”". Each
card opens a dialog (`#int-dialog`) with the app's triggers and actions; `?app=helpdesk` opens it directly, and
Escape or the close button returns focus to the card. Apps that are part of Conduit and need no account carry a **Built in**
tag.

### Workflow gallery

`initGallery()` lists `TEMPLATES` with a team filter (`?team=finance`) and a sort select (most used or newest).
Templates added in the last `NEW_DAYS` (30) days get a **New** badge. **See the steps** opens `#tpl-dialog` with the
full step list, the apps it uses and the averages, and sets `?t=<id>` so the dialog can be shared:
`templates.html?t=refund-requests`. The dialog links to the home canvas when the template has a `canvas`
workflow, and to `demo.html?template=<id>`, which mentions the template on the form.

### Pricing and usage estimator

`initPricing()` works out a month's cost for every plan: the plan price (monthly, or yearly billing shown per
month) plus every started block of 1,000 steps over the included amount at the plan's overage rate. Starter has no
overage (runs pause at 2,000 steps), and Enterprise is custom. The cheapest plan that fits is marked **Best fit**,
and a line spells out the math.

| Plan | Monthly | Yearly (per month) | Included steps | Extra 1,000 steps |
|------|---------|--------------------|----------------|-------------------|
| Starter | $0 | $0 | 2,000 | Runs pause |
| Team | $49 | $39 | 25,000 | $4.00 |
| Business | $299 | $249 | 250,000 | $2.50 |
| Enterprise | Custom | Custom | Custom | Volume pricing |

The defaults (`ESTIMATOR`) are 4,500 runs × 7 steps = 31,500 steps on yearly billing: Team at $67.00 a month
("6,500 steps over the 25,000 included: 7 blocks of 1,000 × $4.00 = $28.00"), $804.00 a year with $120 saved.
**Monthly** makes it $77.00. The presets set runs and steps in one click (**Company-wide** is 60,000 × 8 =
480,000 steps: Business at $874.00 on monthly billing). Runs go from 100 to 100,000 in steps of 100 and steps per
run from 1 to 30; each has a slider and a number box that stay in sync. The choice is saved in `conduit:pricing`
and in the URL (`?billing=monthly&runs=60000&steps=8`), and **Talk this through on a demo** carries the plan and step
count to the demo form.

### Changelog and status

`initStatus()` works out uptime from `INCIDENTS` over the last `STATUS_DAYS` (90) days: 1 − minutes affected ÷
minutes in the window, overall across the seven `COMPONENTS` and for each one. Incidents are given in `daysAgo`, so
the list and its dates move with today; the defaults show 99.980% overall. A negative `daysAgo` means an ongoing
incident and turns the header to "Some systems are affected". The status pill in the footer (`[data-status-pill]`)
reads the same data.

`initChangelog()` lists `RELEASES` with filters for New, Improved and Fixed ("23 changes in 9 releases" when
showing all). The newest release gets a **New** badge for `NEW_DAYS` after its date, and the "What's new" link on
the home page shows it; after that both read **Latest**. Past releases keep their real dates: add a release at the
top of `RELEASES` when you ship one.

### Retention, office hours and roles

On the security page, `initRetention()` shows how long the chosen plan keeps run logs, inputs and outputs, and
audit events, with the date the logs of a run made today would be deleted (Team: 30 days). Enterprise adds a slider
from 1 to 400 days. On the company page, `initOffice()` shows whether the Medford office is open now
(`COMPANY.hours`, Monday to Friday, 8:00 a.m. to 5:00 p.m. Pacific, closed on holidays), `initTeam()` draws the team
and `initRoles()` lists `ROLES` with pay ranges.

### Menu, header and motion

The mobile menu button toggles `#mobile-menu` (`aria-expanded`; Escape closes it and returns focus). The header
gains a border once you scroll. Sections with `reveal` fade in once as they come into view; with reduced motion
they show at once, and the wire, caret and pulse animations are off.

### Keeping the demo current

Nothing dated goes stale:

- **Templates, incidents and retention dates** count from today in Pacific time.
- **Demo slots** are the next five business days after today.
- **Holidays** are rules, not dates (`holidays(y)` in `main.js`): the US federal holidays, with a Saturday observed on
  the Friday before and a Sunday on the Monday after. Demo slots and office hours skip them.
- **"New" badges** follow `NEW_DAYS`; releases keep their real dates.
- **The copyright year** is filled in from today (`[data-year]`).

`?now=YYYY-MM-DDTHH:MM` (read as Pacific time) on any page pretends it is another moment, which helps when
reviewing. Set `ALLOW_NOW_PARAM = false` at the top of `main.js` to turn it off on a live site.

## Forms

`demo.html` has one form (`[data-demo-form]`), handled by `setupForm()` and `initDemo()` in `main.js`.

- **Pick a time:** the next `DEMO.DAYS` (5) business days after today, with 30-minute calls starting at
  `DEMO.SLOT_TIMES` (9:00 a.m. to 4:00 p.m. Pacific). Some slots show as taken by a fixed rule
  (`slotTaken(day, i)`), so every visitor sees the same calendar on the same day. Visitors in another time zone see
  their own time under each slot. On Sunday, Dec 13, 2026 the days are Monday, Dec 14 to Friday, Dec 18, and the
  taken slots are Dec 14 at 10:30 a.m., Dec 15 at 1:00 p.m., Dec 16 at 2:30 p.m., Dec 17 at 4:00 p.m. and Dec 18
  at 9:00 a.m.
- **Required fields:** a time, first and last name, work email (checked for a valid format), company, team size and
  at least one area to automate. "Anything we should know?" is optional (600 characters, with a counter).
- Errors show under each field and in a summary at the top; focus moves to the first problem in page order.
- **Success:** the form is replaced by a confirmation with a reference such as `CD-7KQ2MX`, the booked time ("Monday,
  December 14, 2026 at 9:00 a.m. Pacific", plus the visitor's own time when it differs) and what happens next.
- `?plan=team&steps=31500` (from the pricing page) adds "You were looking at the Team plan for about 31,500 steps a
  month." `?template=qualify-leads` (from the gallery) mentions the template and prefills the message.

The form doesn't send anything until you connect it. To use a form service such as Formspree, replace the success
step in `setupForm()` with a request, showing the confirmation only when it answers OK:

```js
form.addEventListener('submit', async function (e) {
  // ...after validation passes:
  const res = await fetch('https://formspree.io/f/your-form-id', {
    method: 'POST',
    body: new FormData(form),
    headers: { Accept: 'application/json' }
  });
  if (res.ok) { /* show the [data-demo-done] panel, as onSuccess does now */ }
  else { /* show an error in [data-form-summary] */ }
});
```

The chosen time is posted in the hidden `slot` field as `YYYY-MM-DDTHH:MM` Pacific. A real booking system should
check the slot is still free before confirming.

## Saved data (localStorage)

Every read and write goes through one `safeStorage` object in `main.js`. When storage is blocked (sandboxed frames,
strict privacy settings) it keeps values in memory for the page view, so nothing breaks.

| Key | Shape | Validated on read |
|-----|-------|-------------------|
| `conduit:theme` | `'light'` or `'dark'` | Only `'light'` turns the light theme on; anything else is dark |
| `conduit:pricing` | `{ "billing": "monthly" \| "annual", "runs": 100-100000, "steps": 1-30 }` | Billing must be one of the two; runs and steps whole numbers in range, else the `ESTIMATOR` defaults |
| `conduit:demo-draft` | `{ "v": 1, "first", "last", "email", "company", "size", "uses": [], "message" }` | Strings are cut to 600 characters, `size` must be a `TEAM_SIZES` key, `uses` are filtered to `USE_CASES` keys |

URL parameters win over the saved pricing. The draft is saved as you type, restored on the next visit with "We kept
your draft from last time" and a **Clear the form** button, and removed when the booking is sent. The picked slot
isn't saved, because slots change from day to day. To reset everything, clear the site's storage in the browser,
or run `localStorage.removeItem('conduit:demo-draft')` in the console.

## SEO and sharing

Each page has its own `<title>`, meta description, Open Graph tags and `theme-color` in its `<head>`. `og:image`
points at `assets/img/og-image.png`; most social sites need an absolute URL, so on a live site change it to the full
address, for example `https://www.example.com/assets/img/og-image.png`, and add `<link rel="canonical">` and
`og:url` per page. Add a `sitemap.xml` listing the nine pages (not `404.html`) and a `robots.txt` that points to it.
Most hosts serve `404.html` for missing pages automatically; on others, set it as the error page.

## Accessibility

- A skip link, landmarks (`header`, `nav`, `main`, `footer`), one `h1` per page and a logical heading order.
- Visible focus outlines in copper, and text colors that meet WCAG AA in both themes.
- Toggle buttons use `aria-pressed`; the product tabs follow the tabs pattern; dialogs use `<dialog>` with focus
  returned to the opener; the mobile menu uses `aria-expanded` and closes with Escape.
- Diagrams are `aria-hidden` SVG next to a text equivalent: the canvas step list, the template step lists and the
  status figures.
- Run steps, filter counts, totals and form results are announced in a polite live region.
- Demo slot buttons read the full date and say when a slot is taken.
- Animations are off when the visitor prefers reduced motion.

When editing, keep one `h1` per page, give new inputs a `<label>`, keep `aria-describedby` pointing at error and hint
ids that exist, and check contrast in both themes if you change colors.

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
- **The site opens in the light theme.** A light choice is saved. Press the theme button, or remove `conduit:theme`
  from local storage.
- **The estimator opens on other numbers than the defaults.** It remembers the last choice, and URL parameters win.
  Remove `conduit:pricing` or open `pricing.html` without parameters.
- **A demo slot shows as taken that you want free.** Change or remove `slotTaken()` in `main.js`; connect a real
  calendar for live availability.
- **Dates look a day off.** Everything is worked out in `COMPANY.timeZone`. Change it in `data.js` if your business
  is in another zone; holidays, slots and office hours follow it.
- **The canvas ignores a `?wf=` link.** The value must be a key of `WORKFLOWS`; anything else opens the first one.

## License

MIT. The code and all included artwork are free for personal and commercial use; see `LICENSE.txt` in the
download.

Exo 2 and Inconsolata are provided by Google Fonts under the SIL Open Font License.

Conduit, Switchyard Labs, their customers, team and integrations, and the people quoted are fictional; the
integration icons, diagrams and portraits are original drawings, not real logos or people.
