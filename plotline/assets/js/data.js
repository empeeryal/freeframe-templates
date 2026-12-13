/* Plotline — site content and settings (window.PLOTLINE).
 * Everything the interactive parts read lives here: the hero dashboard's numbers, the questions the query bar
 * understands, integrations, plans, customer stories, releases, people and open roles.
 * Edit freely; main.js validates what it reads. See DOCS.md, "Content".
 */
window.PLOTLINE = {
  COMPANY: {
    name: 'Plotline',
    legal: 'Plotline, Inc.',
    timeZone: 'America/New_York', // every date and time on the site is worked out in Eastern time
    city: 'Roanoke',
    street: '310 Campbell Avenue SW, Suite 500',
    cityLine: 'Roanoke, VA 24011',
    phone: '(540) 555-0142',
    email: 'hello@plotline.example'
  },

  /* ---- Hero dashboard (index.html) ----
   * A sample workspace: the online store of Lindenfold Coffee Roasters. Daily totals for the last 180 days,
   * oldest first; the last value is yesterday. A range of N days shows the last N values and compares them with
   * the N days before. Dates on the axis are worked out from today, so the dashboard never goes stale. */
  DASH: {
    workspace: 'Lindenfold Coffee Roasters',
    board: 'Online store, daily',
    RANGES: { '7d': 7, '30d': 30, '90d': 90 },
    DEFAULT_RANGE: '30d',
    REVENUE: [2838,2730,2399,2325,2802,2627,3086,2998,2289,2376,2630,2906,2857,3601,3173,2795,2533,2737,2747,3397,3136,3116,2333,2655,3113,2873,2770,3919,3612,2851,2701,3007,3155,3230,3692,3834,2724,3156,2595,3134,3057,3701,3670,2952,2688,2746,3047,3633,4118,3439,3202,2775,3214,3443,3219,3726,3836,2995,3366,2824,2886,3581,3796,3963,2769,2950,2993,3449,3285,4254,3956,3018,3009,3087,3481,3806,4504,3998,3216,2891,3508,3478,3306,4076,4220,3142,3635,3777,3428,3908,4027,4383,3053,3403,3770,3362,4203,4025,4003,3690,3311,3169,3614,3683,4499,4617,3272,3898,3493,3704,3743,4888,4042,3292,3660,3824,3369,3900,5037,4518,3433,3316,3978,3548,3798,5067,4129,3397,3457,4104,3766,4346,4622,4858,3802,3602,4261,3978,3978,4289,4234,3946,4155,3551,4296,4755,4484,5342,3724,4012,5971,5383,5339,7023,6448,3729,3609,4181,3881,4229,4848,5313,3753,4043,4373,3761,4995,4577,4431,3853,4385,3943,3819,4826,4727,4872,3917,3859,3861,4485],
    ORDERS: [77,72,63,65,75,69,80,78,63,58,69,74,74,102,83,73,73,67,69,93,87,78,62,67,87,73,79,99,94,73,75,79,77,79,94,106,69,77,65,81,86,100,95,72,74,67,81,93,105,93,89,80,81,88,81,105,103,78,88,71,78,95,101,96,68,73,83,91,84,120,101,82,86,87,87,101,117,109,78,76,85,86,84,114,111,83,94,95,86,98,96,124,83,85,95,85,119,111,105,94,81,78,95,91,119,110,90,105,92,100,90,126,107,85,100,93,83,104,134,108,94,79,102,93,106,141,104,84,86,109,94,103,126,122,91,89,110,100,110,118,118,101,111,92,117,113,115,137,93,103,156,151,145,179,170,98,86,100,96,115,135,126,95,107,111,93,129,127,119,100,106,104,90,118,127,132,104,104,100,116],
    SESSIONS: [2916,2408,2586,2495,2692,2503,2794,2770,2116,2040,2343,3035,3050,4190,3237,2615,2427,2304,2383,3433,2977,3153,2400,2422,3040,2585,2918,3820,3445,2698,3021,2909,3105,2862,3621,4023,2342,2830,2377,3151,2916,3385,3381,2446,2763,2226,2960,3481,3736,3465,3083,2786,2868,3294,2962,3762,3338,2631,3170,2549,2588,3086,3742,3314,2447,2413,2687,3310,3276,4466,3716,3010,3336,2873,3230,3320,3952,4149,2673,2624,2864,3162,2817,4243,3547,3169,3386,3493,3196,3206,3392,4759,2702,2917,3032,2908,3932,4164,3646,3105,2628,2722,3105,3023,3855,3716,3390,3359,3031,3458,3379,4539,3508,2881,3243,3586,2647,3896,5149,3435,3426,2522,3908,3164,3982,5197,3741,2742,3155,3685,3324,3608,3916,3930,2883,3322,3866,3361,4113,3856,4348,3587,3821,2992,4174,3690,4276,5137,3343,3222,5153,5080,4833,6223,5481,3672,3029,3349,3249,3727,4196,4128,3319,3896,4110,3060,4651,3975,3920,3368,3803,3654,2811,3633,4132,4640,3307,3317,3584,3654],
    // Revenue by sales channel, as shares of the range's revenue (each list adds up to 1).
    CHANNELS: [
      { id: 'subs', name: 'Subscriptions', color: 'c1' },
      { id: 'shop', name: 'Web shop', color: 'c2' },
      { id: 'wholesale', name: 'Wholesale', color: 'c3' },
      { id: 'gifts', name: 'Gift cards', color: 'c4' },
      { id: 'pickup', name: 'Café pickup', color: 'c5' }
    ],
    CHANNEL_SHARE: {
      '7d': [0.38, 0.27, 0.18, 0.11, 0.06],
      '30d': [0.41, 0.26, 0.19, 0.08, 0.06],
      '90d': [0.43, 0.25, 0.2, 0.06, 0.06]
    }
  },

  /* ---- Query bar (product.html) ----
   * A question matches a chart when every group in `match` has at least one of its words in the question
   * (lowercase, punctuation ignored, plain substring match, so "region" also finds "regions").
   * When several match, the one with the most groups wins; on a tie, the first in this list.
   * `period` is filled in from today: lastQuarter, last6Months, last12Months, last26Weeks, last30Days. */
  QUERY_WORKSPACE: 'Stonefly Outfitters',
  QUERIES: [
    {
      id: 'region-revenue',
      question: 'Revenue by region last quarter',
      match: [['revenue', 'sales', 'income'], ['region', 'territor', 'area']],
      chart: 'bar', unit: 'usd', period: 'lastQuarter',
      reads: 'sum(order_total) · group by region · {period}',
      labels: ['Mountain', 'Southwest', 'Pacific', 'Midwest', 'Southeast', 'Northeast'],
      values: [184200, 152900, 121400, 98600, 87300, 54100],
      note: 'Mountain states brought in 26% of the quarter. The Northeast is the only region below last year.'
    },
    {
      id: 'weekly-users',
      question: 'Weekly active members, last 26 weeks',
      match: [['active', 'wau', 'member', 'user'], ['week']],
      chart: 'line', unit: 'count', period: 'last26Weeks',
      reads: 'count(distinct member_id) · by week · {period}',
      values: [4120, 4185, 4210, 4302, 4268, 4390, 4455, 4512, 4498, 4620, 4705, 4688, 4801, 4875, 4932, 4910, 5046, 5122, 5208, 5185, 5290, 5371, 5418, 5506, 5584, 5662],
      note: 'Up 37% across the period. Every week since the spring catalog has been higher than the same week last year.'
    },
    {
      id: 'top-products',
      question: 'Top 5 products by margin',
      match: [['product', 'item', 'sku'], ['margin', 'profit']],
      chart: 'hbar', unit: 'pct', period: 'last30Days',
      reads: 'avg(gross_margin) · by product · top 5 · {period}',
      labels: ['Trailhead 30L pack', 'Switchback rain shell', 'Cinder camp stove', 'Ridge merino crew', 'Lantern bivy'],
      values: [48.2, 44.7, 41.3, 39.8, 36.5],
      note: 'The Trailhead pack keeps the top spot. Margins on the bivy dipped after the November freight increase.'
    },
    {
      id: 'tickets-channel',
      question: 'Support tickets by channel per month',
      match: [['ticket', 'support', 'case'], ['channel', 'source', 'month']],
      chart: 'stack', unit: 'count', period: 'last6Months',
      reads: 'count(ticket_id) · by month, channel · {period}',
      series: [
        { name: 'Email', color: 'c2', values: [412, 398, 376, 351, 342, 330] },
        { name: 'Chat', color: 'c1', values: [188, 214, 236, 262, 281, 305] },
        { name: 'Phone', color: 'c3', values: [96, 92, 88, 81, 77, 70] }
      ],
      note: 'Chat now takes 43% of tickets, up from 27% six months ago, while total volume held steady.'
    },
    {
      id: 'churn-plan',
      question: 'Member churn rate by plan',
      match: [['churn', 'cancel', 'retention'], ['plan', 'tier', 'member']],
      chart: 'bar', unit: 'pct', period: 'lastQuarter',
      reads: 'cancelled / active at start · by plan · {period}',
      labels: ['Basecamp', 'Summit', 'Expedition'],
      values: [4.1, 2.6, 1.4],
      note: 'Members on the yearly Expedition plan cancel a third as often as Basecamp members.'
    },
    {
      id: 'orders-weekday',
      question: 'Orders by day of the week',
      match: [['order', 'purchase', 'sale'], ['day of', 'weekday', 'day']],
      chart: 'bar', unit: 'count', period: 'last12Months',
      reads: 'count(order_id) · by weekday · {period}',
      labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      values: [6420, 5980, 6110, 6390, 7240, 8930, 9310],
      note: 'Weekends bring 39% of orders. Sunday evening is the busiest hour of the week.'
    },
    {
      id: 'cash-month',
      question: 'Cash on hand by month',
      match: [['cash', 'bank', 'balance'], ['month', 'hand', 'runway', 'balance']],
      chart: 'line', unit: 'usd', period: 'last12Months',
      reads: 'end_of_month(balance) · all accounts · {period}',
      values: [612000, 588000, 571000, 603000, 655000, 702000, 688000, 671000, 694000, 731000, 768000, 812000],
      note: 'The balance closed higher in eight of the last twelve months, helped by the summer catalog.'
    }
  ],

  /* ---- Scheduled reports and alerts (product.html) ---- */
  REPORT: {
    // Delivery times offered (Eastern). Daily = weekdays; weekly = Mondays; monthly = the first Monday.
    TIMES: ['07:00', '08:00', '09:00', '12:00'],
    DEFAULT_TIME: '08:00',
    DEFAULT_FREQ: 'weekly'
  },
  ALERT: { MIN: 70, MAX: 130, DEFAULT: 95, DAYS: 30 }, // threshold on daily orders, checked against the last 30 days

  /* ---- Integrations (integrations.html) ---- */
  INT_CATEGORIES: {
    databases: 'Databases',
    warehouses: 'Warehouses and lakes',
    files: 'Spreadsheets and files',
    sales: 'Sales and commerce',
    marketing: 'Marketing',
    finance: 'Finance',
    support: 'Support',
    product: 'Product and billing'
  },
  INTEGRATIONS: [
    { id: 'postgres', name: 'PostgreSQL databases', cat: 'databases', mode: 'live', refresh: 'Live queries', desc: 'Read-only connection to any PostgreSQL 12 or later, hosted or on your own servers, over TLS or an SSH tunnel.' },
    { id: 'mysql', name: 'MySQL and MariaDB', cat: 'databases', mode: 'live', refresh: 'Live queries', desc: 'Point Plotline at a read replica and ask questions without touching the database your app writes to.' },
    { id: 'documents', name: 'Document databases', cat: 'databases', mode: 'sync', refresh: 'Every 15 minutes', desc: 'Flattens nested JSON documents into tables you can chart, with arrays split into their own rows.' },
    { id: 'warehouse', name: 'Cloud data warehouses', cat: 'warehouses', mode: 'live', refresh: 'Live queries', desc: 'Queries run inside your warehouse, so large tables stay where they are and costs stay predictable.' },
    { id: 'lake', name: 'Parquet on object storage', cat: 'warehouses', mode: 'sync', refresh: 'Hourly', desc: 'Read partitioned Parquet and CSV files from a storage bucket, with new partitions picked up automatically.' },
    { id: 'events', name: 'Event streams', cat: 'warehouses', mode: 'sync', refresh: 'Every 5 minutes', desc: 'Land clickstream or IoT events in a Plotline table and roll them up by minute, hour or day.' },
    { id: 'sheets', name: 'Online spreadsheets', cat: 'files', mode: 'sync', refresh: 'Every 15 minutes', desc: 'Connect a shared spreadsheet and Plotline treats each tab as a table, header row and all.' },
    { id: 'xlsx', name: 'Spreadsheet files (.xlsx)', cat: 'files', mode: 'upload', refresh: 'On upload', desc: 'Drop in a workbook and pick the sheets to keep. Re-upload to refresh every chart built on it.' },
    { id: 'csv', name: 'CSV upload', cat: 'files', mode: 'upload', refresh: 'On upload', desc: 'Up to 2 GB per file. Plotline guesses column types and lets you fix any it gets wrong.' },
    { id: 'drive', name: 'Shared drive folders', cat: 'files', mode: 'sync', refresh: 'Hourly', desc: 'Watch a folder for new exports, such as a nightly report from an old system, and append them.' },
    { id: 'api', name: 'REST and JSON APIs', cat: 'files', mode: 'sync', refresh: 'You choose', desc: 'Pull from any API that returns JSON, with paging, an API key or token, and a schedule you set.' },
    { id: 'crm', name: 'CRM systems', cat: 'sales', mode: 'sync', refresh: 'Every 30 minutes', desc: 'Deals, stages, owners and activities, so pipeline and win rate charts update through the day.' },
    { id: 'storefront', name: 'E-commerce storefronts', cat: 'sales', mode: 'sync', refresh: 'Every 15 minutes', desc: 'Orders, line items, refunds and customers from hosted storefronts, with returns netted out.' },
    { id: 'pos', name: 'Point-of-sale systems', cat: 'sales', mode: 'sync', refresh: 'Hourly', desc: 'In-store sales by register, location and hour, ready to sit next to your online numbers.' },
    { id: 'ads', name: 'Ad platforms', cat: 'marketing', mode: 'sync', refresh: 'Every 6 hours', desc: 'Spend, clicks and conversions by campaign, with currency and time zone lined up for you.' },
    { id: 'email', name: 'Email marketing', cat: 'marketing', mode: 'sync', refresh: 'Every 6 hours', desc: 'Sends, opens, clicks and unsubscribes per campaign and list, plus revenue when you tag it.' },
    { id: 'web', name: 'Web analytics', cat: 'marketing', mode: 'sync', refresh: 'Daily', desc: 'Sessions, sources and landing pages, joined to orders so you can see what actually sells.' },
    { id: 'ledger', name: 'Accounting ledgers', cat: 'finance', mode: 'sync', refresh: 'Nightly', desc: 'Chart of accounts, journal lines and invoices from small-business accounting software.' },
    { id: 'payments', name: 'Payment processors', cat: 'finance', mode: 'sync', refresh: 'Hourly', desc: 'Charges, fees, disputes and payouts, matched to the orders and invoices they belong to.' },
    { id: 'payroll', name: 'Payroll exports', cat: 'finance', mode: 'upload', refresh: 'Each pay period', desc: 'Upload the payroll register after every run for labor cost by team, location and week.' },
    { id: 'helpdesk', name: 'Help desks', cat: 'support', mode: 'sync', refresh: 'Every 15 minutes', desc: 'Tickets, tags, first reply and resolution times, and satisfaction scores by agent and queue.' },
    { id: 'chat', name: 'Live chat', cat: 'support', mode: 'sync', refresh: 'Every 15 minutes', desc: 'Conversations, wait times and handoffs, so you can staff chat for the hours people use it.' },
    { id: 'tracking', name: 'Product event tracking', cat: 'product', mode: 'sync', refresh: 'Hourly', desc: 'Sign-ups, feature use and retention cohorts from the events your app already sends.' },
    { id: 'billing', name: 'Subscription billing', cat: 'product', mode: 'sync', refresh: 'Hourly', desc: 'Plans, upgrades, failed payments and monthly recurring revenue, with churn split by reason.' }
  ],
  INT_MODES: { live: 'Live query', sync: 'Scheduled sync', upload: 'File upload' },

  /* ---- Pricing (pricing.html) ----
   * Prices are per seat per month. `yearly` is the per-seat monthly price when billed once a year. */
  PLANS: {
    starter: { name: 'Starter', monthly: 0, yearly: 0, maxSeats: 3 },
    team: { name: 'Team', monthly: 19, yearly: 15, maxSeats: 100 },
    business: { name: 'Business', monthly: 34, yearly: 28, maxSeats: 100 },
    enterprise: { name: 'Enterprise', fromSeats: 50 }
  },
  SEATS: { MIN: 1, MAX: 100, DEFAULT: 12 },

  /* ---- Customer stories (customers.html, and the use cases on index.html) ---- */
  TEAM_TYPES: { operations: 'Operations', finance: 'Finance', marketing: 'Marketing', nonprofit: 'Nonprofit', ecommerce: 'E-commerce', support: 'Support' },
  CASES: [
    {
      id: 'tallowmere', company: 'Tallowmere Freight', team: 'operations', place: 'Lynchburg, VA', size: '140 people',
      headline: 'A morning board that replaced four spreadsheets and a 9:00 a.m. phone call.',
      person: 'Radhika Wolcott', role: 'Director of Operations',
      quote: 'Dispatch used to start the day reconciling yesterday. Now the on-time board is on the wall when the first driver clocks in, and we spend that hour fixing lanes instead of arguing about numbers.',
      stats: [['94%', 'on-time pickups, up from 86%'], ['4 hrs', 'saved every Monday'], ['31', 'lanes watched by alerts']],
      chart: { type: 'line', title: 'On-time pickups, % by week', unit: 'pct', before: 'Before Plotline', after: 'With Plotline', switchAt: 6,
        values: [85.2, 86.1, 85.4, 86.8, 85.9, 86.3, 88.4, 89.9, 91.2, 92.0, 93.1, 93.8] }
    },
    {
      id: 'bellhaven', company: 'Bellhaven Property Group', team: 'finance', place: 'Charlottesville, VA', size: '62 people',
      headline: 'Month-end close went from nine working days to five.',
      person: 'Leopoldo Kincaid', role: 'Controller',
      quote: 'We manage 1,900 units across eleven buildings. Plotline reads the ledger and the rent roll together, so variance questions get answered in the meeting, not the week after.',
      stats: [['5 days', 'to close, down from 9'], ['11', 'buildings on one board'], ['$0', 'spent on extra licenses for owners']],
      chart: { type: 'bar', title: 'Working days to close the month', unit: 'days', before: 'Before Plotline', after: 'With Plotline', switchAt: 3,
        labels: ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8'], values: [9, 9, 8, 7, 6, 6, 5, 5] }
    },
    {
      id: 'lindenfold', company: 'Lindenfold Coffee Roasters', team: 'marketing', place: 'Allentown, PA', size: '38 people',
      headline: 'Subscription revenue up 41% once every campaign had a number next to it.',
      person: 'Hanneke Pickering', role: 'Marketing Lead',
      quote: 'I stopped exporting from five tools every Friday. I ask “subscriptions by campaign this month” and the chart is there, and so is the answer to the question my owner asks next.',
      stats: [['+41%', 'subscription revenue in a year'], ['5', 'tools joined in one place'], ['Fri', 'report sends itself at 8:00']],
      chart: { type: 'line', title: 'Monthly subscription revenue, thousands', unit: 'usdk', before: 'Before Plotline', after: 'With Plotline', switchAt: 4,
        values: [38, 39, 38.5, 40, 42.5, 44, 46.2, 48, 50.5, 52, 54.1, 56.4] }
    },
    {
      id: 'greenmeadow', company: 'Greenmeadow Food Bank', team: 'nonprofit', place: 'Topeka, KS', size: '24 staff, 600 volunteers',
      headline: 'Board reports that build themselves, and a pantry map donors understand.',
      person: 'Mehmet Strathmore', role: 'Executive Director',
      quote: 'Our grant reports needed pounds distributed by county and by month. That was two volunteers for a week. Now it is a dashboard we share with the board and the funders, read-only, with a link.',
      stats: [['2.8M', 'pounds of food tracked last year'], ['23', 'partner pantries reporting'], ['1 link', 'for the board and funders']],
      chart: { type: 'bar', title: 'Pounds distributed per quarter, thousands', unit: 'k', before: 'Before Plotline', after: 'With Plotline', switchAt: 4,
        labels: ['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7', 'Q8'], values: [520, 548, 590, 612, 655, 684, 702, 731] }
    },
    {
      id: 'stonefly', company: 'Stonefly Outfitters', team: 'ecommerce', place: 'Pueblo, CO', size: '85 people',
      headline: 'Reorder before the bestsellers run out, not after.',
      person: 'Sigrun Underwood', role: 'Head of E-commerce',
      quote: 'Our stock alert fires when a top seller has less than three weeks of cover. Last season it caught the rain shell in August. We reordered in time and had our best October.',
      stats: [['-62%', 'stockouts on top 50 items'], ['3 wks', 'of cover triggers a reorder alert'], ['18', 'people asking their own questions']],
      chart: { type: 'bar', title: 'Stockouts on top 50 items, per month', unit: 'count', before: 'Before Plotline', after: 'With Plotline', switchAt: 4,
        labels: ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8'], values: [21, 19, 23, 20, 13, 10, 9, 8] }
    },
    {
      id: 'petrel', company: 'Petrel Cycle Works', team: 'support', place: 'Morgantown, WV', size: '46 people',
      headline: 'First replies in under two hours, with chat staffed for the hours people actually write.',
      person: 'Teagan Fitzhugh', role: 'Support Manager',
      quote: 'Plotline showed us that half our chats came in after 6 p.m. We moved two shifts later and our first reply time fell by more than half in a month.',
      stats: [['1 h 48 m', 'median first reply, from 4 h 10 m'], ['2', 'shifts moved later'], ['4.8', 'out of 5 satisfaction']],
      chart: { type: 'line', title: 'Median first reply, hours by week', unit: 'h', before: 'Before Plotline', after: 'With Plotline', switchAt: 5,
        values: [4.3, 4.1, 4.4, 4.0, 4.2, 3.4, 2.7, 2.2, 2.0, 1.9, 1.8, 1.8] }
    }
  ],

  /* ---- Changelog (changelog.html) ----
   * Past releases keep their real dates. The newest release is marked "Latest"; it also gets a "New" badge, here
   * and on the home page, only while it is less than NEW_DAYS old. */
  NEW_DAYS: 30,
  RELEASES: [
    { version: '4.6', date: '2026-12-08', title: 'Alert digests and quieter nights', items: [
      ['new', 'Alert digests: bundle every alert from a dashboard into one message at the time you choose.'],
      ['new', 'Quiet hours per person, so an alert at 2:00 a.m. waits until morning unless it is marked urgent.'],
      ['improved', 'Threshold alerts can compare with the same day last week instead of a fixed number.'],
      ['fixed', 'Scheduled reports sent on the first Monday of a month now respect the workspace time zone.']] },
    { version: '4.5', date: '2026-11-17', title: 'Questions that remember the last one', items: [
      ['new', 'Follow-up questions: ask “and by region?” and the query bar keeps the rest of the previous question.'],
      ['improved', 'Bar charts with more than twelve categories group the rest into “Other” automatically.'],
      ['fixed', 'Fiscal quarters that start in July now label correctly in every chart.']] },
    { version: '4.4', date: '2026-10-27', title: 'Shared links with an expiry date', items: [
      ['new', 'Public dashboard links can expire after a date you pick, and you can revoke one at any time.'],
      ['improved', 'Viewers on a shared link see the time the data was last refreshed.'],
      ['fixed', 'Sparkline tooltips no longer clip at the right edge of narrow tiles.']] },
    { version: '4.3', date: '2026-10-06', title: 'Spreadsheet files, properly', items: [
      ['new', 'Upload .xlsx workbooks and choose which sheets become tables.'],
      ['improved', 'Column type guesses now recognize US ZIP codes and phone numbers as text, not numbers.']] },
    { version: '4.2', date: '2026-09-15', title: 'Goals on every chart', items: [
      ['new', 'Add a goal line to any line or bar chart and color the bars that miss it.'],
      ['improved', 'Dashboards load about 40% faster on workspaces with more than fifty charts.'],
      ['fixed', 'Dates in CSV files written as 9/1/26 are no longer read as January 9.']] },
    { version: '4.1', date: '2026-08-18', title: 'Roles for guests', items: [
      ['new', 'Guest viewers: invite people outside your company to one dashboard without a paid seat.'],
      ['fixed', 'Editors can no longer remove the last admin of a workspace.']] },
    { version: '4.0', date: '2026-07-21', title: 'Plotline 4: the query bar', items: [
      ['new', 'Ask questions in plain English and get a chart, with the query Plotline ran shown underneath.'],
      ['new', 'Every answer can be saved to a dashboard with one click.'],
      ['improved', 'A new chart engine draws crisper axes and labels and prints cleanly.']] },
    { version: '3.9', date: '2026-06-23', title: 'Point-of-sale data', items: [
      ['new', 'Connect point-of-sale systems for in-store sales by register and hour.'],
      ['improved', 'Sync status now shows rows added and the time of the last change per table.']] },
    { version: '3.8', date: '2026-05-26', title: 'Scheduled reports as PDF', items: [
      ['new', 'Scheduled reports can attach a PDF of the dashboard as well as the email summary.'],
      ['fixed', 'Weekly reports set for Monday no longer slip a day after daylight saving time ends.']] },
    { version: '3.7', date: '2026-04-28', title: 'Audit log export', items: [
      ['new', 'Admins on Business and Enterprise can export the audit log as CSV.'],
      ['improved', 'Single sign-on setup now checks your identity provider settings before saving.']] },
    { version: '3.6', date: '2026-03-31', title: 'Dark charts for wall screens', items: [
      ['new', 'TV mode: a full-screen, high-contrast dashboard that refreshes itself every five minutes.'],
      ['fixed', 'Long dashboard names wrap instead of overlapping the share button.']] },
    { version: '3.5', date: '2026-02-24', title: 'Faster spreadsheets', items: [
      ['improved', 'Online spreadsheets with more than 50,000 rows sync in a third of the time.'],
      ['fixed', 'Percent columns imported from spreadsheets no longer show as 0.42 instead of 42%.']] }
  ],
  CHANGE_TYPES: { new: 'New', improved: 'Improved', fixed: 'Fixed' },

  /* ---- People and careers (company.html) ----
   * `look` drives the drawn portrait: hair style, skin tone, shirt and background colors. */
  TEAM: [
    { name: 'Ondine Brennick', role: 'Co-founder and CEO', bio: 'Ran reporting for a regional grocery chain for nine years and got tired of emailing spreadsheets.', look: { hair: 'bob', skin: '#e8b48f', hairColor: '#2b1d14', shirt: '#d63c1a', bg: '#f3f1ec' } },
    { name: 'Nnamdi Prewitt', role: 'Co-founder and CTO', bio: 'Built query engines at two database companies. Writes the parser that turns questions into SQL.', look: { hair: 'short', skin: '#7a4a2e', hairColor: '#141413', shirt: '#141413', bg: '#e7e3da', glasses: true } },
    { name: 'Benedetta Ruvalcaba', role: 'Head of Design', bio: 'Draws every chart type by hand before it is built. Formerly a newspaper graphics editor.', look: { hair: 'long', skin: '#c98d66', hairColor: '#4a2c1a', shirt: '#2f5bd3', bg: '#f3f1ec' } },
    { name: 'Silvan Odhiambo', role: 'Data Engineering Lead', bio: 'Keeps 24 kinds of connections syncing on time. Runs the Roanoke data meetup.', look: { hair: 'curly', skin: '#5e3a24', hairColor: '#141413', shirt: '#237a6d', bg: '#e7e3da' } },
    { name: 'Ezinne Wickersham', role: 'Customer Success Lead', bio: 'Sets up most new workspaces herself and answers the phone when you call.', look: { hair: 'bun', skin: '#8a5434', hairColor: '#1d1410', shirt: '#b8860b', bg: '#f3f1ec' } },
    { name: 'Jorunn Barrientos', role: 'Head of Sales', bio: 'Prefers a demo on your own data to a slide deck. Previously sold accounting software to clinics.', look: { hair: 'short', skin: '#efc6a4', hairColor: '#c9a46a', shirt: '#141413', bg: '#e7e3da' } },
    { name: 'Florentyna Hesketh', role: 'Security and Infrastructure', bio: 'Owns access reviews, backups and the incident runbook. Ask her about least privilege.', look: { hair: 'long', skin: '#f0cfb2', hairColor: '#8a3b1c', shirt: '#45433e', bg: '#f3f1ec', glasses: true } },
    { name: 'Peregrine Zubiri', role: 'Developer Relations', bio: 'Writes the docs and the example queries, and reads every piece of feedback in the app.', look: { hair: 'beard', skin: '#d29f78', hairColor: '#3b2a1e', shirt: '#d63c1a', bg: '#e7e3da' } }
  ],
  JOB_TEAMS: { engineering: 'Engineering', design: 'Design', customers: 'Customers', sales: 'Sales' },
  JOB_PLACES: { roanoke: 'Roanoke, VA', hybrid: 'Hybrid, Roanoke', remote: 'Remote (US)' },
  JOBS: [
    { id: 'eng-connectors', title: 'Senior Software Engineer, Connectors', team: 'engineering', place: 'remote', pay: '$148,000 to $176,000' },
    { id: 'eng-charts', title: 'Software Engineer, Chart Engine', team: 'engineering', place: 'hybrid', pay: '$124,000 to $150,000' },
    { id: 'eng-sre', title: 'Site Reliability Engineer', team: 'engineering', place: 'remote', pay: '$140,000 to $168,000' },
    { id: 'design-product', title: 'Product Designer, Dashboards', team: 'design', place: 'hybrid', pay: '$112,000 to $138,000' },
    { id: 'cs-onboarding', title: 'Onboarding Specialist', team: 'customers', place: 'roanoke', pay: '$64,000 to $78,000' },
    { id: 'cs-support', title: 'Support Engineer', team: 'customers', place: 'remote', pay: '$82,000 to $98,000' },
    { id: 'sales-ae', title: 'Account Executive, Mid-Market', team: 'sales', place: 'roanoke', pay: '$78,000 base, $156,000 on target' }
  ],

  /* ---- Demo and trial request (demo.html) ----
   * Demo slots: the next DAYS office days after today (weekdays that aren't company holidays), at SLOT_TIMES
   * Eastern. A few are shown as taken by a fixed rule (see main.js, slotTaken). */
  DEMO: {
    DAYS: 5,
    SLOT_TIMES: ['10:00', '11:00', '12:00', '13:00', '14:00', '15:00'],
    LENGTH_MIN: 45,
    TRIAL_DAYS: 14
  },
  TEAM_SIZES: { s1: '1 to 10', s2: '11 to 50', s3: '51 to 200', s4: '201 to 1,000' },
  DEMO_SOURCES: { sheets: 'Spreadsheets', database: 'A database', warehouse: 'A data warehouse', saas: 'Business apps (CRM, store, ads)', other: 'Not sure yet' }
};
