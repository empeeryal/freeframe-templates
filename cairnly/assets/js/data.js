/* Cairnly — content and settings read by main.js.
 * Everything interactive on the site is driven by this one object, window.CAIRNLY. Edit the values here;
 * main.js validates what it reads. See DOCS.md ("Content") for what each constant does.
 */
window.CAIRNLY = (function () {
  'use strict';

  /* ---------------------------------------------------------------
   * Company
   * --------------------------------------------------------------- */
  var COMPANY = {
    name: 'Cairnly',
    timeZone: 'America/New_York', // every date and time on the site is worked out in Eastern time
    phone: '(315) 555-0164',
    email: 'hello@cairnly.example',
    // Support hours for the "open now" note (24-hour clock, Eastern). Closed weekends and US federal holidays.
    supportHours: { open: '08:00', close: '18:00' }
  };

  // Extra closed days on top of weekends and US federal holidays, as 'YYYY-MM-DD' (e.g. a team offsite).
  var CLOSED_DAYS = [];

  // Free trial of the Team plan, in days from today.
  var TRIAL_DAYS = 14;

  /* ---------------------------------------------------------------
   * Pipeline stages, in board order. prob is the chance a deal in that stage closes, used for the weighted
   * forecast (value × prob). `open` stages count toward the open pipeline.
   * --------------------------------------------------------------- */
  var STAGES = [
    { id: 'lead', name: 'Lead', prob: 0.1, open: true, color: '#38bdf8' },
    { id: 'qualified', name: 'Qualified', prob: 0.25, open: true, color: '#2dd4bf' },
    { id: 'proposal', name: 'Proposal', prob: 0.5, open: true, color: '#7c6cf6' },
    { id: 'negotiation', name: 'Negotiation', prob: 0.75, open: true, color: '#ff9b7d' },
    { id: 'won', name: 'Won', prob: 1, open: false, color: '#10b981' },
    { id: 'lost', name: 'Lost', prob: 0, open: false, color: '#94a3b8' }
  ];

  /* ---------------------------------------------------------------
   * Hero pipeline board (index.html): the sample pipeline of Keelson Payroll Partners.
   * close: when the deal is expected to close, worked out from today so the board never goes stale:
   *   { month: 0, at: 0.35 }  this month, 35% of the way from today to the last day of the month (rounded up)
   *   { month: 1, day: 14 }   the 14th of next month (the last day if the month is shorter)
   *   { days: -4 }            4 days before today (closed deals)
   * owner: a key of OWNERS, the seller who owns the deal.
   * --------------------------------------------------------------- */
  var BOARD = {
    team: 'Keelson Payroll Partners',
    maxDeals: 24,       // the board holds up to this many deals
    maxValue: 5000000,  // largest deal value accepted in the add-a-deal form
    maxCloseDays: 365   // close dates from today up to this many days ahead
  };
  var OWNERS = {
    md: { name: 'Mirabel Draxler', initials: 'MD', color: '#5136d6' },
    et: { name: 'Evren Tolland', initials: 'ET', color: '#0b6aa8' },
    wp: { name: 'Wystan Pardee', initials: 'WP', color: '#b8461f' },
    you: { name: 'You', initials: 'You', color: '#131a33' } // deals added in the browser
  };
  var SAMPLE_DEALS = [
    { id: 'mapleford', name: 'Payroll for three offices', company: 'Mapleford Dental Group', value: 14800, stage: 'negotiation', close: { month: 0, at: 0.35 }, owner: 'md' },
    { id: 'cobblestone', name: 'Benefits admin, 40 staff', company: 'Cobblestone Property Management', value: 9800, stage: 'negotiation', close: { month: 0, at: 0.9 }, owner: 'wp' },
    { id: 'quarry-hill', name: 'Payroll and tip pooling', company: 'Quarry Hill Brewing', value: 6200, stage: 'proposal', close: { month: 0, at: 0.7 }, owner: 'et' },
    { id: 'ironwood', name: 'Payroll and time clocks', company: 'Ironwood Machine Shop', value: 18900, stage: 'proposal', close: { month: 1, day: 14 }, owner: 'md' },
    { id: 'wintergreen', name: 'Payroll and PTO tracking', company: 'Wintergreen Senior Living', value: 22000, stage: 'qualified', close: { month: 2, day: 2 }, owner: 'wp' },
    { id: 'fernbrook', name: 'Switch from in-house payroll', company: 'Fernbrook Veterinary', value: 7400, stage: 'qualified', close: { month: 1, day: 3 }, owner: 'et' },
    { id: 'foxglove', name: 'Payroll for two bakeries', company: 'Foxglove Bakery Co.', value: 3900, stage: 'qualified', close: { month: 1, day: 9 }, owner: 'md' },
    { id: 'redwing', name: 'Driver payroll and 1099s', company: 'Redwing Courier', value: 11500, stage: 'lead', close: { month: 1, day: 20 }, owner: 'et' },
    { id: 'gristmill', name: 'HR onboarding bundle', company: 'Gristmill Coffee Roasters', value: 4600, stage: 'lead', close: { month: 2, day: 6 }, owner: 'wp' },
    { id: 'alderbrook', name: 'Seasonal crew payroll', company: 'Alderbrook Landscaping', value: 5300, stage: 'lead', close: { month: 2, day: 18 }, owner: 'md' },
    { id: 'crestview', name: 'Payroll for two clinics', company: 'Crestview Urgent Care', value: 12600, stage: 'won', close: { days: -12 }, owner: 'wp' },
    { id: 'oxbow', name: 'Payroll for dock and shop staff', company: 'Oxbow Marina', value: 2800, stage: 'won', close: { days: -4 }, owner: 'et' },
    { id: 'marrowstone', name: 'Multi-state payroll', company: 'Marrowstone Charter School', value: 8600, stage: 'lost', close: { days: -9 }, owner: 'md' }
  ];

  /* ---------------------------------------------------------------
   * Forecast and quota calculator (product.html#forecast)
   * --------------------------------------------------------------- */
  var FORECAST_DEFAULTS = { reps: 8, quota: 30000, deal: 6000, winRate: 25, cycle: 45 };
  var FORECAST_LIMITS = {
    reps: { min: 1, max: 200 },
    quota: { min: 1000, max: 5000000 },   // dollars per rep per month
    deal: { min: 100, max: 5000000 },     // average deal size, dollars
    winRate: { min: 1, max: 100 },        // percent of opportunities won
    cycle: { min: 1, max: 365 }           // days from new opportunity to signed deal
  };
  var FORECAST_MONTHS = 3;     // months in the breakdown
  var SELLING_WEEKS = 4;       // weekly pace = opportunities per rep a month ÷ this

  /* ---------------------------------------------------------------
   * Plans and pricing (pricing.html). Prices are per seat per month in dollars.
   * maxSeats: the most seats the plan sells (null: no limit within the estimator).
   * --------------------------------------------------------------- */
  var PLANS = [
    { id: 'starter', name: 'Starter', monthly: 20, yearly: 15, maxSeats: 10, blurb: 'A first CRM for a small team.' },
    { id: 'team', name: 'Team', monthly: 40, yearly: 30, maxSeats: null, blurb: 'Pipelines, automations and calling for a growing team.' },
    { id: 'growth', name: 'Growth', monthly: 60, yearly: 45, maxSeats: null, blurb: 'Forecasts, territories and custom reports for several teams.' }
  ];
  // Volume pricing: seats in each band cost `off` less than the plan price. Applies to every plan.
  var SEAT_TIERS = [
    { from: 1, to: 10, off: 0 },
    { from: 11, to: 25, off: 0.1 },
    { from: 26, to: 50, off: 0.2 }
  ];
  var MAX_SEATS = 50; // above this the estimator asks visitors to talk to sales
  var DEFAULT_ESTIMATE = { billing: 'yearly', plan: 'team', seats: 12 };

  /* ---------------------------------------------------------------
   * People: customers in the stories and the Cairnly team. Avatars are drawn by main.js.
   * avatar: { skin, hair, style, top, bg: [two gradient colors], glasses }
   * Hair styles: crop, waves, bun, long, curls, bob, beard, shaved.
   * --------------------------------------------------------------- */
  var PEOPLE = {
    // Customers
    corisande: { name: 'Corisande Pomeroy', avatar: { skin: '#f0cfb4', hair: '#7a3b22', style: 'bob', top: '#5136d6', bg: ['#ffd6c9', '#ece9ff'] } },
    emmerich: { name: 'Emmerich Tennant', avatar: { skin: '#e9c2a0', hair: '#3a2a20', style: 'beard', top: '#0b7a6e', bg: ['#d9f7f1', '#dff3fe'] } },
    mirabel: { name: 'Mirabel Draxler', avatar: { skin: '#c68e67', hair: '#1e1714', style: 'long', top: '#7c6cf6', bg: ['#ece9ff', '#ffe9e1'], glasses: true } },
    amaris: { name: 'Amaris Esquibel', avatar: { skin: '#b07a54', hair: '#231a15', style: 'bun', top: '#2f55d4', bg: ['#dff3fe', '#ece9ff'] } },
    zebulon: { name: 'Zebulon Kittering', avatar: { skin: '#f2d6bf', hair: '#b48a55', style: 'crop', top: '#b8461f', bg: ['#fff4d6', '#ffe9e1'] } },
    vashti: { name: 'Vashti Okorafor', avatar: { skin: '#6f4530', hair: '#15110e', style: 'curls', top: '#0b7a6e', bg: ['#d9f7f1', '#fff4d6'] } },
    lazlo: { name: 'Lazlo Gallardo', avatar: { skin: '#cf9f78', hair: '#2a201a', style: 'waves', top: '#131a33', bg: ['#ffe9e1', '#ece9ff'], glasses: true } },
    leocadia: { name: 'Leocadia Brunswick', avatar: { skin: '#f3dcc8', hair: '#d9b77a', style: 'long', top: '#2dd4bf', bg: ['#dff3fe', '#d9f7f1'] } },
    caspian: { name: 'Caspian Nkemelu', avatar: { skin: '#5c3a28', hair: '#120e0c', style: 'shaved', top: '#ff9b7d', bg: ['#fff4d6', '#dff3fe'] } },
    seraphina: { name: 'Seraphina Petrakis', avatar: { skin: '#e2b48f', hair: '#4a2c1e', style: 'waves', top: '#5136d6', bg: ['#ece9ff', '#d9f7f1'] } },
    // Team (company.html)
    zofia: { name: 'Zofia Merriwether', avatar: { skin: '#f1d2b8', hair: '#5b3a28', style: 'bob', top: '#2f55d4', bg: ['#dff3fe', '#ece9ff'], glasses: true } },
    josiah: { name: 'Josiah Thibodaux', avatar: { skin: '#a9724e', hair: '#1c1512', style: 'beard', top: '#131a33', bg: ['#d9f7f1', '#dff3fe'] } },
    yewande: { name: 'Yewande Adeyemo', avatar: { skin: '#6a412c', hair: '#120e0c', style: 'bun', top: '#ff9b7d', bg: ['#ffe9e1', '#fff4d6'] } },
    oriel: { name: 'Oriel Tamaki', avatar: { skin: '#efd3b6', hair: '#17130f', style: 'crop', top: '#7c6cf6', bg: ['#ece9ff', '#ffe9e1'] } },
    gwendolyn: { name: 'Gwendolyn Prokop', avatar: { skin: '#f4dccb', hair: '#a2532e', style: 'long', top: '#0b7a6e', bg: ['#d9f7f1', '#fff4d6'] } },
    dashel: { name: 'Dashel Hollander', avatar: { skin: '#d8a67f', hair: '#3b2b21', style: 'waves', top: '#5136d6', bg: ['#dff3fe', '#d9f7f1'], glasses: true } },
    ludmila: { name: 'Ludmila Vandermolen', avatar: { skin: '#f0d0b8', hair: '#8f8a83', style: 'curls', top: '#2dd4bf', bg: ['#ece9ff', '#dff3fe'] } },
    nakoma: { name: 'Nakoma Sunderland', avatar: { skin: '#b9845e', hair: '#1f1712', style: 'long', top: '#2f55d4', bg: ['#fff4d6', '#ece9ff'] } }
  };

  /* ---------------------------------------------------------------
   * Customer logos: a mark (inner SVG for a 40×40 box) and colors. Used on the home page and in the stories.
   * --------------------------------------------------------------- */
  var LOGOS = {
    lanternfish: { color: '#5136d6', mark: '<path d="M8 21c6-9 17-11 25-3-7 9-18 10-25 3z" fill="#5136d6"/><path d="M8 21l-5-5v10z" fill="#5136d6"/><circle cx="26" cy="18" r="2" fill="#fff"/><path d="M21 9c3-4 8-4 10-1" fill="none" stroke="#ff9b7d" stroke-width="2.2" stroke-linecap="round"/><circle cx="32" cy="9" r="3" fill="#ffc857"/>' },
    wrenfield: { color: '#0b7a6e', mark: '<path d="M6 30c4-12 14-18 26-16-4 8-12 14-26 16z" fill="#0b7a6e"/><circle cx="27" cy="12" r="5" fill="#0b7a6e"/><path d="M31 12l6-1-5 4z" fill="#ffc857"/><circle cx="28" cy="11" r="1.2" fill="#fff"/><path d="M6 34h28" stroke="#2dd4bf" stroke-width="2.4" stroke-linecap="round"/>' },
    keelson: { color: '#2f55d4', mark: '<path d="M5 22h30l-5 10H10z" fill="#2f55d4"/><path d="M20 4v18" stroke="#2f55d4" stroke-width="2.4"/><path d="M20 6l11 13H20z" fill="#38bdf8"/><path d="M20 9l-8 10h8z" fill="#7c6cf6"/><path d="M4 36c4-2 8 2 12 0s8-2 12 0 6 1 8 0" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>' },
    stonebridge: { color: '#131a33', mark: '<path d="M4 30c4-10 9-14 16-14s12 4 16 14" fill="none" stroke="#131a33" stroke-width="3.4"/><path d="M4 30h32" stroke="#131a33" stroke-width="3.4" stroke-linecap="round"/><rect x="9" y="7" width="8" height="6" rx="2" fill="#2dd4bf"/><rect x="18" y="5" width="9" height="7" rx="2" fill="#38bdf8"/><rect x="25" y="9" width="7" height="5" rx="2" fill="#7c6cf6"/>' },
    haybale: { color: '#b8461f', mark: '<rect x="5" y="12" width="30" height="20" rx="5" fill="#ffc857"/><path d="M5 19h30M5 25h30" stroke="#b8461f" stroke-width="1.6"/><path d="M14 12v20M26 12v20" stroke="#b8461f" stroke-width="2.6"/><path d="M8 8c2-3 5-3 7 0M25 8c2-3 5-3 7 0" fill="none" stroke="#b8461f" stroke-width="1.8" stroke-linecap="round"/>' },
    ridgeback: { color: '#0b6aa8', mark: '<path d="M4 30l9-14 6 8 7-14 10 20z" fill="#0b6aa8"/><path d="M13 16l6 8 7-14" fill="none" stroke="#2dd4bf" stroke-width="2" stroke-linejoin="round"/><circle cx="31" cy="9" r="3.5" fill="#ffc857"/><path d="M4 34h32" stroke="#0b6aa8" stroke-width="2.4" stroke-linecap="round"/>' },
    copperline: { color: '#b8461f', mark: '<rect x="6" y="6" width="28" height="18" rx="4" fill="#b8461f"/><path d="M12 15h16" stroke="#ffe9e1" stroke-width="3" stroke-linecap="round"/><path d="M14 24v10M26 24v10" stroke="#131a33" stroke-width="2.6"/><path d="M8 34h24" stroke="#131a33" stroke-width="2.6" stroke-linecap="round"/>' },
    trelawny: { color: '#7a4a1f', mark: '<path d="M6 14l14-7 14 7v16l-14 7-14-7z" fill="#e8b874"/><path d="M6 14l14 7 14-7M20 21v16" fill="none" stroke="#7a4a1f" stroke-width="2"/><path d="M10 19l6 3v6M30 19l-6 3v6" fill="none" stroke="#7a4a1f" stroke-width="1.4"/><circle cx="20" cy="11" r="2" fill="#0b7a6e"/>' },
    sparrowhawk: { color: '#5136d6', mark: '<circle cx="20" cy="20" r="15" fill="#ffc857"/><path d="M4 26c8-2 14-8 16-16 2 8 8 14 16 16-6 2-11 2-16 0-5 2-10 2-16 0z" fill="#5136d6"/><path d="M14 31h12" stroke="#5136d6" stroke-width="2.2" stroke-linecap="round"/>' },
    tidewell: { color: '#0b7a6e', mark: '<path d="M20 5c7 9 11 15 11 21a11 11 0 0 1-22 0c0-6 4-12 11-21z" fill="#0b7a6e"/><path d="M13 27c3 2 5-2 8 0s5-2 7 0" fill="none" stroke="#d9f7f1" stroke-width="2" stroke-linecap="round"/><path d="M27 10l6-4M30 15l6-1" stroke="#2dd4bf" stroke-width="2" stroke-linecap="round"/>' }
  };

  /* ---------------------------------------------------------------
   * Customer stories (customers.html ?industry=)
   * metrics: label, before, after, unit ('%', '$k', 'days', 'h' or '' for a plain number)
   * --------------------------------------------------------------- */
  var INDUSTRIES = {
    agency: 'Agencies',
    services: 'B2B services',
    distribution: 'Distributors',
    manufacturing: 'Manufacturers',
    field: 'Field services'
  };
  // How the story count names each industry: "2 stories from agencies".
  var INDUSTRY_PHRASES = {
    agency: 'agencies',
    services: 'B2B service firms',
    distribution: 'distributors',
    manufacturing: 'manufacturers',
    field: 'field service companies'
  };
  var STORIES = [
    {
      id: 'lanternfish', company: 'Lanternfish Creative', town: 'Utica, NY', industry: 'agency', person: 'corisande', role: 'Managing partner', sellers: 6,
      summary: 'A branding agency that used to track proposals in a shared spreadsheet. Every pitch now lives on one pipeline, with each email and call logged under the client.',
      quote: 'Monday meetings went from forty minutes of “where are we with…” to ten minutes of what to do next.',
      metrics: [{ label: 'Proposal to signed', before: 31, after: 19, unit: 'days' }, { label: 'Win rate', before: 22, after: 34, unit: '%' }],
      since: 'On Cairnly since 2023'
    },
    {
      id: 'wrenfield', company: 'Wrenfield Digital', town: 'Greeley, CO', industry: 'agency', person: 'emmerich', role: 'Founder', sellers: 5,
      summary: 'A web and search agency for farm equipment dealers. Retainers renew on a schedule, so Wrenfield runs a second pipeline just for renewals, with reminders ninety days out.',
      quote: 'We used to find out a retainer was ending when the client told us. Now we know in October.',
      metrics: [{ label: 'Retainers renewed', before: 71, after: 92, unit: '%' }, { label: 'Hours on reporting a month', before: 14, after: 3, unit: 'h' }],
      since: 'On Cairnly since 2024'
    },
    {
      id: 'keelson', company: 'Keelson Payroll Partners', town: 'Scranton, PA', industry: 'services', person: 'mirabel', role: 'Director of sales', sellers: 9,
      summary: 'Payroll and HR for restaurants, clinics and trades in northeastern Pennsylvania. Keelson’s nine sellers each work a territory, with leads from the website form routed by ZIP code.',
      quote: 'A lead from the website lands with the right seller before they’ve finished their coffee.',
      metrics: [{ label: 'Time to first call', before: 27, after: 2, unit: 'h' }, { label: 'Deals a seller a month', before: 4, after: 7, unit: '' }],
      since: 'On Cairnly since 2022'
    },
    {
      id: 'stonebridge', company: 'Stonebridge IT Services', town: 'Racine, WI', industry: 'services', person: 'amaris', role: 'Sales manager', sellers: 7,
      summary: 'Managed IT for law firms and dental offices. Stonebridge logs every call from Cairnly’s dialer and uses call outcomes to decide which accounts get a site visit.',
      quote: 'I can hear what was promised on any call in the last year. That ended a lot of arguments.',
      metrics: [{ label: 'Calls logged by hand', before: 100, after: 0, unit: '%' }, { label: 'Win rate', before: 18, after: 27, unit: '%' }],
      since: 'On Cairnly since 2023'
    },
    {
      id: 'haybale', company: 'Haybale Farm & Feed Supply', town: 'Rapid City, SD', industry: 'distribution', person: 'zebulon', role: 'General manager', sellers: 12,
      summary: 'A feed, fencing and ranch supply distributor with twelve route sellers. Reps update deals from their phones between ranch visits, and reorders become new deals on their own.',
      quote: 'My reps are in pickups all day. If it doesn’t work on a phone with one bar, it doesn’t work.',
      metrics: [{ label: 'Repeat-order revenue', before: 410, after: 560, unit: '$k' }, { label: 'Accounts without a visit in 90 days', before: 63, after: 11, unit: '' }],
      since: 'On Cairnly since 2021'
    },
    {
      id: 'ridgeback', company: 'Ridgeback Janitorial Supply', town: 'Muncie, IN', industry: 'distribution', person: 'vashti', role: 'Owner', sellers: 8,
      summary: 'Cleaning supplies for schools, hospitals and office parks across east-central Indiana. Ridgeback quotes from Cairnly with its own price sheet and tracks school bids by deadline.',
      quote: 'School bids have hard deadlines. Cairnly puts them on everyone’s calendar the day the bid opens.',
      metrics: [{ label: 'Bids submitted on time', before: 78, after: 100, unit: '%' }, { label: 'Quote turnaround', before: 3, after: 1, unit: 'days' }],
      since: 'On Cairnly since 2024'
    },
    {
      id: 'copperline', company: 'Copperline Signworks', town: 'Abilene, TX', industry: 'manufacturing', person: 'lazlo', role: 'VP of sales', sellers: 11,
      summary: 'Monument signs, channel letters and wayfinding for builders and city governments. Copperline’s jobs take months, so the team forecasts by expected install date.',
      quote: 'The forecast finally matches what the shop floor sees coming. Production plans from it now.',
      metrics: [{ label: 'Forecast accuracy', before: 61, after: 89, unit: '%' }, { label: 'Open pipeline', before: 1900, after: 2700, unit: '$k' }],
      since: 'On Cairnly since 2022'
    },
    {
      id: 'trelawny', company: 'Trelawny Crate Co.', town: 'Yakima, WA', industry: 'manufacturing', person: 'leocadia', role: 'Sales lead', sellers: 5,
      summary: 'Wooden bins and pallets for orchards and packing houses. Orders come in waves before harvest, so Trelawny uses automations to start follow-ups the week blossoms open.',
      quote: 'We sell three months of the year and plan for the other nine. Cairnly remembers who to call in March.',
      metrics: [{ label: 'Pre-season orders', before: 38, after: 57, unit: '' }, { label: 'Follow-ups missed', before: 24, after: 2, unit: '' }],
      since: 'On Cairnly since 2025'
    },
    {
      id: 'sparrowhawk', company: 'Sparrowhawk Solar', town: 'Spartanburg, SC', industry: 'field', person: 'caspian', role: 'Co-owner', sellers: 14,
      summary: 'Rooftop solar for homes and small businesses in the Upstate. Site surveys book straight from a deal, and signed proposals move the job to the install crew’s board.',
      quote: 'A homeowner who signs on a Tuesday sees a crew date on Wednesday. That used to take a week of phone tag.',
      metrics: [{ label: 'Survey to signed', before: 23, after: 12, unit: 'days' }, { label: 'Close rate after survey', before: 29, after: 41, unit: '%' }],
      since: 'On Cairnly since 2023'
    },
    {
      id: 'tidewell', company: 'Tidewell Pest & Lawn', town: 'Waco, TX', industry: 'field', person: 'seraphina', role: 'Sales and service manager', sellers: 6,
      summary: 'Pest control and lawn programs for homes, apartment complexes and restaurants. Tidewell sells annual plans and uses Cairnly’s reports to see which neighborhoods are worth a door-hanger route.',
      quote: 'We knock on fewer doors and sign more plans, because we know which streets say yes.',
      metrics: [{ label: 'Annual plans sold a month', before: 46, after: 71, unit: '' }, { label: 'Cost to win a customer', before: 118, after: 74, unit: '$' }],
      since: 'On Cairnly since 2024'
    }
  ];

  /* ---------------------------------------------------------------
   * Integrations directory (integrations.html ?category= &q=)
   * mark: inner SVG for a 40×40 tile drawn on `bg`. plans: which plans include it.
   * --------------------------------------------------------------- */
  var INT_CATEGORIES = {
    email: 'Email and calendar',
    calling: 'Calling and video',
    billing: 'Accounting and billing',
    marketing: 'Marketing and forms',
    documents: 'Documents and e-signature',
    support: 'Chat and support',
    data: 'Data and automation'
  };
  var INTEGRATIONS = [
    { id: 'quillbox', name: 'Quillbox Mail', category: 'email', bg: '#2f55d4', direction: 'Two-way', setup: '2 minutes', plans: 'All plans',
      blurb: 'Send and receive from your own address inside Cairnly. Replies are logged under the right contact and deal.',
      syncs: ['Sent and received email, threaded by contact', 'Open and reply tracking', 'Email templates with merge fields'],
      mark: '<rect x="7" y="11" width="26" height="18" rx="3" fill="#fff"/><path d="M8 13l12 9 12-9" fill="none" stroke="#2f55d4" stroke-width="2.4" stroke-linejoin="round"/>' },
    { id: 'envelo', name: 'Envelo Mail', category: 'email', bg: '#0b6aa8', direction: 'Two-way', setup: '2 minutes', plans: 'All plans',
      blurb: 'For teams on Envelo work accounts. Shared inboxes such as sales@ can be split between sellers by rule.',
      syncs: ['Personal and shared inboxes', 'Inbound email to new leads', 'Sender signatures from Cairnly'],
      mark: '<path d="M6 14l14-6 14 6v14H6z" fill="#fff"/><path d="M6 14l14 9 14-9" fill="none" stroke="#0b6aa8" stroke-width="2.4" stroke-linejoin="round"/><circle cx="30" cy="10" r="4" fill="#ffc857"/>' },
    { id: 'datewise', name: 'Datewise Calendar', category: 'email', bg: '#0b7a6e', direction: 'Two-way', setup: '1 minute', plans: 'All plans',
      blurb: 'Meetings booked in Datewise show on the deal they belong to, and calls you schedule in Cairnly land on your calendar.',
      syncs: ['Meetings on deals and contacts', 'Free and busy times for booking links', 'Meeting notes back to the deal'],
      mark: '<rect x="8" y="10" width="24" height="22" rx="3" fill="#fff"/><path d="M8 16h24" stroke="#0b7a6e" stroke-width="2.4"/><path d="M14 7v6M26 7v6" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><rect x="13" y="20" width="5" height="4" rx="1" fill="#0b7a6e"/><rect x="22" y="20" width="5" height="4" rx="1" fill="#2dd4bf"/>' },
    { id: 'elmhollow', name: 'Elmhollow Scheduling', category: 'email', bg: '#5136d6', direction: 'Into Cairnly', setup: '5 minutes', plans: 'Team and Growth',
      blurb: 'Booking pages for discovery calls. A booked call creates the lead, the contact and a meeting in one go.',
      syncs: ['New bookings as leads', 'Answers to booking questions as contact fields', 'Cancellations and reschedules'],
      mark: '<circle cx="20" cy="20" r="12" fill="#fff"/><path d="M20 13v7l5 3" fill="none" stroke="#5136d6" stroke-width="2.6" stroke-linecap="round"/><path d="M30 28l5 5" stroke="#ffc857" stroke-width="3" stroke-linecap="round"/>' },
    { id: 'ringwell', name: 'Ringwell Voice', category: 'calling', bg: '#b8461f', direction: 'Two-way', setup: '10 minutes', plans: 'Team and Growth',
      blurb: 'Business phone numbers for your sellers. Calls and texts are logged with the recording and a summary.',
      syncs: ['Calls, recordings and voicemail', 'Text messages', 'Missed calls as follow-up tasks'],
      mark: '<path d="M12 8c2 0 4 5 4 7s-3 2-3 4 5 8 8 8 2-3 4-3 7 2 7 4-3 5-6 5C15 33 7 24 7 13c0-3 3-5 5-5z" fill="#fff"/><path d="M25 8a8 8 0 0 1 7 7M25 13a3 3 0 0 1 2 2" fill="none" stroke="#ffc857" stroke-width="2.2" stroke-linecap="round"/>' },
    { id: 'callgrove', name: 'Callgrove Dialer', category: 'calling', bg: '#131a33', direction: 'Two-way', setup: '10 minutes', plans: 'Growth',
      blurb: 'A power dialer for call blocks. Work through a list from a Cairnly view and log outcomes with one key.',
      syncs: ['Call lists from saved views', 'Outcomes and next steps on the deal', 'Talk time per seller in Reports'],
      mark: '<rect x="11" y="6" width="18" height="28" rx="4" fill="#fff"/><g fill="#131a33"><circle cx="16" cy="14" r="1.6"/><circle cx="20" cy="14" r="1.6"/><circle cx="24" cy="14" r="1.6"/><circle cx="16" cy="19" r="1.6"/><circle cx="20" cy="19" r="1.6"/><circle cx="24" cy="19" r="1.6"/><circle cx="16" cy="24" r="1.6"/><circle cx="20" cy="24" r="1.6"/><circle cx="24" cy="24" r="1.6"/></g><rect x="16" y="28" width="8" height="2.4" rx="1.2" fill="#2dd4bf"/>' },
    { id: 'huddlebay', name: 'Huddlebay Video', category: 'calling', bg: '#0ea5b7', direction: 'Into Cairnly', setup: '3 minutes', plans: 'All plans',
      blurb: 'Video call links on every meeting, with the recording and attendee list added to the deal afterward.',
      syncs: ['Meeting links on calendar invites', 'Recordings and transcripts', 'Who attended, and for how long'],
      mark: '<rect x="6" y="12" width="20" height="16" rx="4" fill="#fff"/><path d="M26 18l8-5v14l-8-5z" fill="#fff"/><circle cx="16" cy="20" r="3.5" fill="#0ea5b7"/>' },
    { id: 'tallyhawk', name: 'Tallyhawk Invoicing', category: 'billing', bg: '#10805a', direction: 'Two-way', setup: '5 minutes', plans: 'Team and Growth',
      blurb: 'Turn a won deal into an invoice, then see on the account whether it was paid, late or partly paid.',
      syncs: ['Invoices from won deals', 'Paid, overdue and partial status', 'Customer balances on the company record'],
      mark: '<path d="M10 6h20v28l-4-3-3 3-3-3-3 3-3-3-4 3z" fill="#fff"/><path d="M15 14h10M15 19h10M15 24h6" stroke="#10805a" stroke-width="2.2" stroke-linecap="round"/>' },
    { id: 'sumac', name: 'Sumac Ledger', category: 'billing', bg: '#7a2e5c', direction: 'Two-way', setup: '15 minutes', plans: 'Growth',
      blurb: 'Accounting for distributors and manufacturers. Price lists and customer terms come into quotes; orders go back to the books.',
      syncs: ['Price lists and products', 'Payment terms and credit limits', 'Sales orders from accepted quotes'],
      mark: '<rect x="8" y="8" width="24" height="24" rx="4" fill="#fff"/><path d="M13 27l5-7 4 4 6-10" fill="none" stroke="#7a2e5c" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' },
    { id: 'coinpost', name: 'Coinpost Payments', category: 'billing', bg: '#2f55d4', direction: 'Into Cairnly', setup: '5 minutes', plans: 'Team and Growth',
      blurb: 'Card and ACH payments on quotes. When a customer pays a deposit, the deal moves to Won on its own.',
      syncs: ['Payment links on quotes', 'Deposits and payments on the deal', 'Refunds and failed payments as tasks'],
      mark: '<circle cx="20" cy="20" r="13" fill="#fff"/><path d="M23.5 15.5c-1-1.4-2.4-2-4-2-2.4 0-4 1.3-4 3.2 0 4.3 8.5 2.4 8.5 6.6 0 2-1.8 3.3-4.3 3.3-1.8 0-3.4-.7-4.4-2.1M20 11v3M20 26v3" fill="none" stroke="#2f55d4" stroke-width="2.2" stroke-linecap="round"/>' },
    { id: 'brightsend', name: 'Brightsend Campaigns', category: 'marketing', bg: '#f2805f', direction: 'Two-way', setup: '5 minutes', plans: 'All plans',
      blurb: 'Newsletter and campaign email. See which contacts opened and clicked, and send a segment from a Cairnly view.',
      syncs: ['Contact lists and tags', 'Opens, clicks and unsubscribes on the contact', 'Campaign source on new leads'],
      mark: '<path d="M7 20 33 8l-8 26-6-10z" fill="#fff"/><path d="M19 24 33 8" stroke="#f2805f" stroke-width="2"/>' },
    { id: 'formstead', name: 'Formstead Forms', category: 'marketing', bg: '#0b7a6e', direction: 'Into Cairnly', setup: '3 minutes', plans: 'All plans',
      blurb: 'Contact and quote forms for your website. Each answer becomes a lead with the fields mapped where you want them.',
      syncs: ['Form answers as leads and contacts', 'Hidden fields for ad and page source', 'Round-robin assignment by rule'],
      mark: '<rect x="9" y="6" width="22" height="28" rx="3" fill="#fff"/><rect x="13" y="11" width="14" height="4" rx="1.5" fill="#2dd4bf"/><rect x="13" y="18" width="14" height="4" rx="1.5" fill="#d9f7f1" stroke="#0b7a6e" stroke-width="1"/><rect x="13" y="26" width="8" height="4" rx="2" fill="#0b7a6e"/>' },
    { id: 'sitewright', name: 'Sitewright Sites', category: 'marketing', bg: '#5136d6', direction: 'Into Cairnly', setup: '5 minutes', plans: 'Team and Growth',
      blurb: 'Website visits for known contacts. When a lead looks at your pricing page twice, their seller gets a nudge.',
      syncs: ['Page views for known contacts', 'Chat transcripts from the site', 'Visit alerts on hot deals'],
      mark: '<rect x="6" y="9" width="28" height="22" rx="3" fill="#fff"/><path d="M6 14h28" stroke="#5136d6" stroke-width="2"/><circle cx="10" cy="11.5" r="1" fill="#5136d6"/><circle cx="13.5" cy="11.5" r="1" fill="#5136d6"/><path d="M11 25l5-6 4 4 3-3 5 5" fill="none" stroke="#7c6cf6" stroke-width="2" stroke-linejoin="round"/>' },
    { id: 'paperkite', name: 'Paperkite Sign', category: 'documents', bg: '#131a33', direction: 'Two-way', setup: '5 minutes', plans: 'Team and Growth',
      blurb: 'Send a proposal or contract for e-signature from the deal. Signed documents are filed on the account.',
      syncs: ['Documents sent from deals', 'Viewed, signed and declined status', 'Signed PDFs on the company record'],
      mark: '<path d="M8 30 28 10l4 4-20 20H8z" fill="#fff"/><path d="M8 34c6-2 8-6 12-4s6 2 12-2" fill="none" stroke="#ffc857" stroke-width="2" stroke-linecap="round"/>' },
    { id: 'folderly', name: 'Folderly Docs', category: 'documents', bg: '#0b6aa8', direction: 'Two-way', setup: '3 minutes', plans: 'All plans',
      blurb: 'Attach files from Folderly to any deal or company, and keep a folder per account that the whole team can open.',
      syncs: ['Files on deals, contacts and companies', 'A folder created for each new account', 'Shared links with access kept in step'],
      mark: '<path d="M6 12a3 3 0 0 1 3-3h7l3 3h12a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z" fill="#fff"/><path d="M6 17h28" stroke="#0b6aa8" stroke-width="2"/>' },
    { id: 'bramblewood', name: 'Bramblewood Quotes', category: 'documents', bg: '#10805a', direction: 'Two-way', setup: '20 minutes', plans: 'Growth',
      blurb: 'Quotes with product options, volume pricing and approvals for discounts over the limit you set.',
      syncs: ['Products and price books', 'Quotes and line items on the deal', 'Discount approvals by manager'],
      mark: '<rect x="8" y="7" width="24" height="26" rx="3" fill="#fff"/><path d="M13 13h14M13 18h14M13 23h8" stroke="#10805a" stroke-width="2" stroke-linecap="round"/><circle cx="27" cy="27" r="5" fill="#ffc857"/><path d="M25 27h4" stroke="#10805a" stroke-width="1.8" stroke-linecap="round"/>' },
    { id: 'threadline', name: 'Threadline Chat', category: 'support', bg: '#7c3aed', direction: 'Out of Cairnly', setup: '2 minutes', plans: 'All plans',
      blurb: 'Post won deals, big moves and daily summaries to a team channel. Reply in the thread to add a note to the deal.',
      syncs: ['Won and lost deals to a channel', 'A daily pipeline summary', 'Thread replies as deal notes'],
      mark: '<path d="M7 11a4 4 0 0 1 4-4h18a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H17l-7 6v-6a4 4 0 0 1-3-4z" fill="#fff"/><path d="M13 15h14M13 20h9" stroke="#7c3aed" stroke-width="2.2" stroke-linecap="round"/>' },
    { id: 'ticketgrove', name: 'Ticketgrove Help Desk', category: 'support', bg: '#b8461f', direction: 'Into Cairnly', setup: '5 minutes', plans: 'Team and Growth',
      blurb: 'Open support tickets on the company record, so a seller knows about a problem before calling about a renewal.',
      syncs: ['Open and recent tickets on companies', 'Satisfaction scores', 'Urgent tickets as alerts for the account owner'],
      mark: '<path d="M6 13h28v4a3 3 0 0 0 0 6v4H6v-4a3 3 0 0 0 0-6z" fill="#fff"/><path d="M15 13v14" stroke="#b8461f" stroke-width="2" stroke-dasharray="2.5 2.5"/>' },
    { id: 'hookworks', name: 'Hookworks Automations', category: 'data', bg: '#131a33', direction: 'Two-way', setup: '10 minutes', plans: 'Team and Growth',
      blurb: 'Connect Cairnly to hundreds of apps without code: when a deal moves, add a row, send a text or create a project.',
      syncs: ['Triggers on new and changed records', 'Actions that create or update records', 'Multi-step flows with filters'],
      mark: '<circle cx="12" cy="20" r="5" fill="#2dd4bf"/><circle cx="28" cy="12" r="5" fill="#7c6cf6"/><circle cx="28" cy="28" r="5" fill="#ff9b7d"/><path d="M16 18l8-4M16 22l8 4" stroke="#fff" stroke-width="2.2"/>' },
    { id: 'sheetwell', name: 'Sheetwell Sheets', category: 'data', bg: '#10805a', direction: 'Two-way', setup: '3 minutes', plans: 'All plans',
      blurb: 'Import leads from a spreadsheet, or keep a live sheet of the pipeline for the person who still loves spreadsheets.',
      syncs: ['Import with column matching and duplicate checks', 'A live export of any saved view', 'Scheduled refresh every hour'],
      mark: '<rect x="8" y="7" width="24" height="26" rx="3" fill="#fff"/><path d="M8 15h24M8 22h24M17 7v26" stroke="#10805a" stroke-width="1.8"/>' },
    { id: 'prospectra', name: 'Prospectra Enrichment', category: 'data', bg: '#0ea5b7', direction: 'Into Cairnly', setup: '2 minutes', plans: 'Growth',
      blurb: 'Fills in company size, industry and address from a website or an email domain when a new lead arrives.',
      syncs: ['Company size, industry and address', 'Duplicate company detection', 'Refresh on demand from any record'],
      mark: '<circle cx="18" cy="18" r="9" fill="#fff"/><path d="M25 25l7 7" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/><path d="M14 18h8M18 14v8" stroke="#0ea5b7" stroke-width="2.2" stroke-linecap="round"/>' },
    { id: 'api', name: 'Cairnly API and webhooks', category: 'data', bg: '#5136d6', direction: 'Two-way', setup: 'Your developer', plans: 'Team and Growth',
      blurb: 'A REST API for every record and webhooks for every change, for the homegrown tools only your team has.',
      syncs: ['Deals, contacts, companies, activities and tasks', 'Webhooks on create, update and stage change', 'API keys per user with read-only keys'],
      mark: '<path d="M15 12l-7 8 7 8M25 12l7 8-7 8" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 10l-4 20" stroke="#ffc857" stroke-width="2.4" stroke-linecap="round"/>' },
    { id: 'csv', name: 'Spreadsheet import', category: 'data', bg: '#0b7a6e', direction: 'Into Cairnly', setup: '5 minutes', plans: 'All plans',
      blurb: 'Bring your old CRM or spreadsheet over in one go: CSV files with deals, contacts, companies and notes.',
      syncs: ['Deals, contacts, companies and notes', 'Owner matching by email address', 'A dry run that shows problems first'],
      mark: '<path d="M11 6h13l7 7v21H11z" fill="#fff"/><path d="M24 6v7h7" fill="none" stroke="#0b7a6e" stroke-width="1.8"/><path d="M20 17v11M15.5 23.5 20 28l4.5-4.5" fill="none" stroke="#0b7a6e" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' }
  ];

  /* ---------------------------------------------------------------
   * Resources (resources.html ?type=). Past dates stay as written.
   * --------------------------------------------------------------- */
  var RESOURCE_TYPES = {
    guide: 'Guides',
    template: 'Templates',
    checklist: 'Checklists',
    talk: 'Recorded talks'
  };
  var RESOURCES = [
    { id: 'stages', type: 'guide', title: 'Pipeline stages that mean something', date: '2026-11-17', minutes: 9, author: 'gwendolyn', art: 'stages',
      dek: 'How to write an exit rule for every stage, so “Proposal” means the same thing to every seller on the team.',
      inside: ['Five stages most small teams need, and two they don’t', 'An exit rule for each stage, written as a question', 'Setting stage probabilities from your own history'] },
    { id: 'followup', type: 'template', title: 'Seven follow-up emails that get replies', date: '2026-11-03', minutes: 6, author: 'yewande', art: 'emails',
      dek: 'Short, plain follow-ups for after a demo, after a proposal and after silence. Copy them into Cairnly as templates.',
      inside: ['After the first call', 'After a proposal goes quiet', 'The polite break-up email that often gets an answer'] },
    { id: 'forecast', type: 'guide', title: 'A monthly forecast in twenty minutes', date: '2026-10-20', minutes: 11, author: 'zofia', art: 'forecast',
      dek: 'The meeting we run on the first Monday of every month: commit, best case and the deals we’re worried about.',
      inside: ['Commit, best case and pipeline, defined', 'Three questions to ask about every deal over $10,000', 'What to do when the forecast and the quota disagree'] },
    { id: 'handoff', type: 'checklist', title: 'Sales-to-onboarding handoff checklist', date: '2026-10-06', minutes: 4, author: 'nakoma', art: 'handoff',
      dek: 'Twelve things a new customer should never have to tell you twice. Print it or add it to your Won stage as a task list.',
      inside: ['Who signs, who pays and who uses it', 'What was promised on the calls', 'The first date that matters to the customer'] },
    { id: 'discovery', type: 'template', title: 'Discovery call notes template', date: '2026-09-22', minutes: 5, author: 'gwendolyn', art: 'notes',
      dek: 'One page of questions that fill in the fields your pipeline needs: budget, timeline, decision makers and the problem.',
      inside: ['The six questions we ask on every first call', 'Matching notes to deal fields', 'When to move a deal to Qualified'] },
    { id: 'territories', type: 'guide', title: 'Splitting territories fairly', date: '2026-09-08', minutes: 12, author: 'josiah', art: 'territories',
      dek: 'By ZIP code, by industry or by account size: how to split leads between sellers without starting a feud.',
      inside: ['Three ways to split, with the trade-offs', 'Round-robin rules for inbound leads', 'Reviewing territories twice a year'] },
    { id: 'migrate', type: 'checklist', title: 'Moving from spreadsheets to a CRM', date: '2026-08-25', minutes: 7, author: 'dashel', art: 'migrate',
      dek: 'What to clean up before you import, what to leave behind, and how to get the team to stop updating the old sheet.',
      inside: ['A cleanup pass you can do in an afternoon', 'Columns to map and columns to drop', 'The day you lock the old spreadsheet'] },
    { id: 'pricing-talk', type: 'talk', title: 'Talking price without flinching', date: '2026-08-11', minutes: 38, author: 'zofia', art: 'talk',
      dek: 'A recorded session with three sales managers on discounts, payment terms and when to walk away.',
      inside: ['Why the first discount is the expensive one', 'Payment terms as a negotiating tool', 'Questions from the audience'] },
    { id: 'quota', type: 'guide', title: 'Setting quotas a small team can hit', date: '2026-07-28', minutes: 10, author: 'gwendolyn', art: 'quota',
      dek: 'Work back from the number: deals needed, opportunities needed, and the pipeline coverage that gets you there.',
      inside: ['Quota from capacity, not hope', 'Coverage ratios and win rates', 'Ramping a new seller over their first quarter'] },
    { id: 'automations', type: 'template', title: 'Ten automations for a five-seller team', date: '2026-07-14', minutes: 8, author: 'ludmila', art: 'automations',
      dek: 'Ready-made rules for reminders, handoffs and stale deals. Turn on the ones you like from Settings in Cairnly.',
      inside: ['Nudge the owner of a deal untouched for 14 days', 'Create onboarding tasks when a deal is won', 'Ask for a reason when a deal is lost'] },
    { id: 'renewals', type: 'talk', title: 'Renewals are a pipeline too', date: '2026-06-30', minutes: 41, author: 'yewande', art: 'renewals',
      dek: 'How agencies and service firms run a second pipeline for renewals and upsells, recorded at our customer day in Syracuse.',
      inside: ['Starting renewal conversations ninety days out', 'Upsell signals worth watching', 'Two customers on what changed for them'] },
    { id: 'weekly', type: 'checklist', title: 'The Friday pipeline review', date: '2026-06-16', minutes: 3, author: 'oriel', art: 'weekly',
      dek: 'A fifteen-minute checklist each seller runs before the weekend: close dates, next steps and anything stuck.',
      inside: ['Close dates in the past', 'Deals with no next step', 'Anything that moved backward this week'] }
  ];
  // The resources newsletter goes out every Monday; the next one strictly after today is shown.
  var NOTE_WEEKDAY = 1; // 0 Sunday … 6 Saturday

  /* ---------------------------------------------------------------
   * Book a demo (demo.html). Times are Eastern, on the next DEMO_DAYS business days strictly after today.
   * --------------------------------------------------------------- */
  var DEMO_DAYS = 5;
  var DEMO_TIMES = ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00'];
  var DEMO_LENGTH_MIN = 30;
  var TEAM_SIZES = { '1-4': '1 to 4 sellers', '5-10': '5 to 10 sellers', '11-25': '11 to 25 sellers', '26-50': '26 to 50 sellers', '50-plus': 'More than 50 sellers' };
  var CRM_TODAY = { sheets: 'Spreadsheets', other: 'Another CRM', inbox: 'Email and notes', none: 'Nothing yet' };

  return {
    COMPANY: COMPANY,
    CLOSED_DAYS: CLOSED_DAYS,
    TRIAL_DAYS: TRIAL_DAYS,
    STAGES: STAGES,
    BOARD: BOARD,
    OWNERS: OWNERS,
    SAMPLE_DEALS: SAMPLE_DEALS,
    FORECAST_DEFAULTS: FORECAST_DEFAULTS,
    FORECAST_LIMITS: FORECAST_LIMITS,
    FORECAST_MONTHS: FORECAST_MONTHS,
    SELLING_WEEKS: SELLING_WEEKS,
    PLANS: PLANS,
    SEAT_TIERS: SEAT_TIERS,
    MAX_SEATS: MAX_SEATS,
    DEFAULT_ESTIMATE: DEFAULT_ESTIMATE,
    PEOPLE: PEOPLE,
    LOGOS: LOGOS,
    INDUSTRIES: INDUSTRIES,
    INDUSTRY_PHRASES: INDUSTRY_PHRASES,
    STORIES: STORIES,
    INT_CATEGORIES: INT_CATEGORIES,
    INTEGRATIONS: INTEGRATIONS,
    RESOURCE_TYPES: RESOURCE_TYPES,
    RESOURCES: RESOURCES,
    NOTE_WEEKDAY: NOTE_WEEKDAY,
    DEMO_DAYS: DEMO_DAYS,
    DEMO_TIMES: DEMO_TIMES,
    DEMO_LENGTH_MIN: DEMO_LENGTH_MIN,
    TEAM_SIZES: TEAM_SIZES,
    CRM_TODAY: CRM_TODAY
  };
})();
