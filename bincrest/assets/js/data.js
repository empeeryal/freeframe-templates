/* Bincrest — content and settings read by main.js.
 * Everything interactive on the site is driven by this one object, window.BINCREST. Edit the values here;
 * main.js validates what it reads. See DOCS.md ("Content") for what each constant does.
 */
window.BINCREST = (function () {
  'use strict';

  /* ---------------------------------------------------------------
   * Product art: one drawing per product type, inner SVG for a 48×48 box.
   * Used by the stock board, the bin label maker and customer stories.
   * --------------------------------------------------------------- */
  var ART = {
    lantern: '<path d="M17 12a7 7 0 0 1 14 0" fill="none" stroke="#c3bcb1" stroke-width="2"/><rect x="15" y="12" width="18" height="5" rx="1.5" fill="#c9a45c"/><path d="M17 17h14l-1.5 19h-11z" fill="#2c1611" stroke="#c9a45c" stroke-width="2" stroke-linejoin="round"/><path d="M21 17v19M27 17v19" stroke="#c9a45c" stroke-width="1.1"/><path d="M24 21.5c3 3.5 3 7 0 9.5-3-2.5-3-6 0-9.5z" fill="#ff4d2e"/><path d="M24 25.5c1.3 1.6 1.3 3.3 0 4.5-1.3-1.2-1.3-2.9 0-4.5z" fill="#f0c04f"/><rect x="14" y="36" width="20" height="5" rx="1.5" fill="#c9a45c"/>',
    hat: '<circle cx="24" cy="9.5" r="4.5" fill="#ede4cf"/><path d="M10 32c0-10.5 6.3-19 14-19s14 8.5 14 19z" fill="#b8452c"/><path d="M17 18.5v12M24 14.5v16M31 18.5v12" stroke="#d9694f" stroke-width="1.2"/><rect x="8" y="31" width="32" height="9" rx="2" fill="#93361f"/><path d="M12 33v5M16 33v5M20 33v5M24 33v5M28 33v5M32 33v5M36 33v5" stroke="#d9694f" stroke-width="1.4"/>',
    tire: '<circle cx="24" cy="24" r="19" fill="none" stroke="#35322d" stroke-width="6"/><circle cx="24" cy="24" r="19" fill="none" stroke="#6b655c" stroke-width="6" stroke-dasharray="2.4 3"/><circle cx="24" cy="24" r="14.5" fill="none" stroke="#c3bcb1" stroke-width="1.8"/><path d="M24 10v28M10 24h28M14 14l20 20M34 14 14 34" stroke="#6b655c" stroke-width=".9"/><circle cx="24" cy="24" r="3.2" fill="#ff4d2e"/>',
    tea: '<rect x="13" y="12" width="22" height="30" rx="3" fill="#2f5d4a"/><rect x="12" y="7.5" width="24" height="6" rx="2" fill="#c3bcb1"/><rect x="13" y="19" width="22" height="14" fill="#ede4cf"/><path d="M19.5 30.5c0-5.5 4-8.5 9-8.5 0 5.5-4 8.5-9 8.5z" fill="#2f5d4a"/><path d="M19.5 30.5l6-5.5" stroke="#ede4cf" stroke-width="1"/><rect x="13" y="36" width="22" height="2" fill="#ff4d2e"/>',
    mug: '<path d="M32 18h3a5 5 0 0 1 0 10h-3" fill="none" stroke="#e9e3d6" stroke-width="3"/><path d="M10 14h22v20a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6z" fill="#e9e3d6"/><rect x="9" y="12" width="24" height="4" rx="2" fill="#2b4a6b"/><circle cx="16" cy="24" r="1" fill="#2b4a6b"/><circle cx="23" cy="30" r="1" fill="#2b4a6b"/><circle cx="27" cy="21" r="1" fill="#2b4a6b"/><circle cx="17" cy="34" r="1" fill="#2b4a6b"/><path d="M14 20l4 6 3-4 5 7" fill="none" stroke="#2b4a6b" stroke-width="1.3" stroke-linejoin="round"/>',
    bottle: '<path d="M30 7a4 4 0 0 1 5 4" fill="none" stroke="#6b655c" stroke-width="2"/><rect x="18" y="5" width="12" height="7" rx="2" fill="#6b655c"/><path d="M17 12h14v2a3 3 0 0 0 2 3v22a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4V17a3 3 0 0 0 2-3z" fill="#ff4d2e"/><rect x="15" y="23" width="18" height="9" fill="#c03a22"/><path d="M20 26l2.5 3 2-2 3.5 4" fill="none" stroke="#ede4cf" stroke-width="1.2" stroke-linejoin="round"/>',
    socks: '<path d="M15 6h13v19l7 5a5 5 0 0 1-3 9h-7a6 6 0 0 1-4.5-2L15 33z" fill="#7d8c66"/><rect x="15" y="9" width="13" height="3" fill="#ede4cf"/><rect x="15" y="15" width="13" height="3" fill="#ff4d2e"/><path d="M32 39a5 5 0 0 0 3-9l-3-2-2 6z" fill="#5e6b4c"/><path d="M15 29l4 4.5" stroke="#5e6b4c" stroke-width="2"/>',
    map: '<path d="M6 12l11-4 14 4 11-4v28l-11 4-14-4-11 4z" fill="#ede4cf"/><path d="M17 8v28M31 12v28" stroke="#c9bd9f" stroke-width="1"/><path d="M33 22l4-7 4 7z" fill="#2f5d4a"/><path d="M9 32c4-2 5-8 10-9s7 6 12 3 3-6 5-7" fill="none" stroke="#ff4d2e" stroke-width="1.8" stroke-dasharray="3 2"/><circle cx="9" cy="32" r="2" fill="#1c1a17"/>',
    coffee: '<path d="M14 10h20l3 31H11z" fill="#6b4a32"/><path d="M14 10h20v5H14z" fill="#4f3624"/><rect x="16" y="19" width="16" height="13" rx="1" fill="#ede4cf"/><ellipse cx="24" cy="25.5" rx="3.2" ry="4.3" fill="#6b4a32"/><path d="M24.6 21.5c-1.4 2.4 1 5.4-.6 8" fill="none" stroke="#ede4cf" stroke-width="1"/><circle cx="24" cy="36.5" r="1.6" fill="#4f3624"/>',
    paddle: '<path d="M12 36 36 12" stroke="#c3bcb1" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="10.5" cy="37.5" rx="4.6" ry="8.5" transform="rotate(45 10.5 37.5)" fill="#ff4d2e"/><ellipse cx="37.5" cy="10.5" rx="4.6" ry="8.5" transform="rotate(45 37.5 10.5)" fill="#ff4d2e"/><path d="M18 30l3 3M27 21l3 3" stroke="#1c1a17" stroke-width="2.2"/>',
    candle: '<path d="M24 5.5c2.6 3 2.6 6 0 8.2-2.6-2.2-2.6-5.2 0-8.2z" fill="#f0c04f"/><path d="M24 13.5v4" stroke="#1c1a17" stroke-width="1.5"/><rect x="12" y="16" width="24" height="4" rx="1.5" fill="#c3bcb1"/><rect x="13" y="19" width="22" height="23" rx="4" fill="#4a2f4f"/><rect x="16" y="25" width="16" height="11" rx="1" fill="#ede4cf"/><path d="M24 34v-6M24 30l-3-2.5M24 31l3-2.5" stroke="#4a2f4f" stroke-width="1.2" stroke-linecap="round"/>',
    honey: '<rect x="14" y="8" width="20" height="6" rx="1.5" fill="#6b655c"/><path d="M14 14h20l2 5v18a5 5 0 0 1-5 5H17a5 5 0 0 1-5-5V19z" fill="#e0a63a"/><path d="M24 22l5 3v6l-5 3-5-3v-6z" fill="#ede4cf"/><path d="M24 25l2.4 1.4v2.8L24 30.6l-2.4-1.4v-2.8z" fill="#e0a63a"/><path d="M15 17h18" stroke="#b7811f" stroke-width="1.2"/>',
    helmet: '<path d="M14 31c0 5 3 8.5 7 9.5M35 31c0 5-3 8.5-7 9.5" stroke="#6b655c" stroke-width="1.6" fill="none"/><path d="M6 30c0-11 8.5-19 19-19 9.5 0 17 7.5 17 17v2z" fill="#3f6fb0"/><path d="M14 17.5l4 7M22.5 13.5l1.5 8M31.5 14.5l-1.5 8" stroke="#121110" stroke-width="2.6" stroke-linecap="round"/><path d="M4.5 30h38" stroke="#c3bcb1" stroke-width="3" stroke-linecap="round"/>',
    tee: '<path d="M17 8 6 14l4 8 5-2v21h18V20l5 2 4-8-11-6c-1 3-4 5-7 5s-6-2-7-5z" fill="#4a6b8a"/><path d="M18 31l4-6 3 4 2-2 3 4z" fill="#ede4cf"/><circle cx="28" cy="25.5" r="1.6" fill="#ff4d2e"/>'
  };

  /* ---------------------------------------------------------------
   * Company
   * --------------------------------------------------------------- */
  var COMPANY = {
    name: 'Bincrest',
    timeZone: 'America/Chicago', // every date and time on the site is worked out in Central time
    phone: '(319) 555-0147',
    email: 'hello@bincrest.example',
    // Support hours for the "open now" note (24-hour clock, Central). Closed weekends and US federal holidays.
    supportHours: { open: '07:00', close: '19:00' }
  };

  /* ---------------------------------------------------------------
   * Hero stock board (index.html)
   * --------------------------------------------------------------- */
  var CHANNELS = [
    { id: 'store', name: 'Storefront', short: 'Store' },
    { id: 'web', name: 'Online shop', short: 'Online' },
    { id: 'market', name: 'Marketplace', short: 'Market' },
    { id: 'wholesale', name: 'Wholesale', short: 'Whsl' }
  ];

  var BOARD = {
    shop: 'Cairnfield Outfitters',
    tickMs: 2400,    // time between simulated orders
    leadTicks: 6,    // a drafted purchase order arrives this many orders later
    firstOrder: 4127,
    ordersToday: 31, // orders already in today when the page loads
    firstPo: 1048,
    // Purchase orders already open when the page loads: sku → { po, age (orders since drafted) }
    openPos: { 'CF-TIR-650': { po: 1047, age: 2 } }
  };

  // on hand: units on the shelf; reorderAt: reorder point; restock: units on each purchase order;
  // sold: units sold today per channel (in CHANNELS order).
  var SKUS = [
    { sku: 'CF-LNT-204', name: 'Brass camp lantern', art: 'lantern', bin: 'A-03-2', onHand: 18, reorderAt: 12, restock: 24, sold: { store: 2, web: 1, market: 1, wholesale: 0 } },
    { sku: 'CF-HAT-118', name: 'Merino watch cap, rust', art: 'hat', bin: 'B-11-4', onHand: 41, reorderAt: 20, restock: 36, sold: { store: 3, web: 4, market: 2, wholesale: 6 } },
    { sku: 'CF-TIR-650', name: 'Gravel tire, 650b × 47', art: 'tire', bin: 'C-02-1', onHand: 9, reorderAt: 10, restock: 20, sold: { store: 1, web: 2, market: 0, wholesale: 0 } },
    { sku: 'CF-TEA-031', name: 'Campfire chai, 4 oz tin', art: 'tea', bin: 'D-07-3', onHand: 63, reorderAt: 30, restock: 48, sold: { store: 4, web: 3, market: 2, wholesale: 12 } },
    { sku: 'CF-MUG-012', name: 'Enamel camp mug, 12 oz', art: 'mug', bin: 'A-05-1', onHand: 27, reorderAt: 18, restock: 36, sold: { store: 2, web: 1, market: 3, wholesale: 0 } },
    { sku: 'CF-BTL-024', name: 'Insulated bottle, 24 oz', art: 'bottle', bin: 'A-06-2', onHand: 16, reorderAt: 14, restock: 30, sold: { store: 1, web: 2, market: 1, wholesale: 0 } },
    { sku: 'CF-SCK-220', name: 'Wool hiking socks, M', art: 'socks', bin: 'B-04-6', onHand: 72, reorderAt: 40, restock: 60, sold: { store: 5, web: 3, market: 4, wholesale: 0 } },
    { sku: 'CF-MAP-007', name: 'Black Hills trail map', art: 'map', bin: 'E-01-1', onHand: 34, reorderAt: 15, restock: 40, sold: { store: 3, web: 0, market: 1, wholesale: 0 } }
  ];

  // Orders the board plays in a loop: which SKU, which channel, how many units.
  var ORDER_SCRIPT = [
    { sku: 'CF-BTL-024', channel: 'web', qty: 1 },
    { sku: 'CF-HAT-118', channel: 'store', qty: 2 },
    { sku: 'CF-LNT-204', channel: 'market', qty: 1 },
    { sku: 'CF-TEA-031', channel: 'wholesale', qty: 12 },
    { sku: 'CF-BTL-024', channel: 'store', qty: 1 },
    { sku: 'CF-SCK-220', channel: 'web', qty: 3 },
    { sku: 'CF-MUG-012', channel: 'market', qty: 2 },
    { sku: 'CF-LNT-204', channel: 'web', qty: 2 },
    { sku: 'CF-MAP-007', channel: 'store', qty: 1 },
    { sku: 'CF-HAT-118', channel: 'wholesale', qty: 6 },
    { sku: 'CF-TIR-650', channel: 'store', qty: 2 },
    { sku: 'CF-BTL-024', channel: 'market', qty: 1 },
    { sku: 'CF-LNT-204', channel: 'store', qty: 1 },
    { sku: 'CF-TEA-031', channel: 'web', qty: 2 },
    { sku: 'CF-MUG-012', channel: 'store', qty: 1 },
    { sku: 'CF-SCK-220', channel: 'market', qty: 2 },
    { sku: 'CF-LNT-204', channel: 'wholesale', qty: 4 },
    { sku: 'CF-HAT-118', channel: 'web', qty: 1 },
    { sku: 'CF-TIR-650', channel: 'web', qty: 1 },
    { sku: 'CF-MAP-007', channel: 'market', qty: 2 }
  ];

  // What the activity feed shows before the first simulated order (newest first).
  var FEED_START = [
    { kind: 'order', order: 4126, sku: 'CF-TEA-031', channel: 'wholesale', qty: 12 },
    { kind: 'order', order: 4125, sku: 'CF-HAT-118', channel: 'web', qty: 1 },
    { kind: 'po', po: 1047, sku: 'CF-TIR-650', qty: 20 },
    { kind: 'order', order: 4124, sku: 'CF-TIR-650', channel: 'web', qty: 1 }
  ];

  /* ---------------------------------------------------------------
   * Product tour (product.html)
   * --------------------------------------------------------------- */
  // Reorder point calculator: starting values and allowed ranges. Formula in DOCS.md and main.js (initReorder).
  var REORDER_DEFAULTS = { daily: 3.5, lead: 10, safety: 12, cover: 30, pack: 6 };
  var REORDER_LIMITS = {
    daily: { min: 0, max: 999, step: 0.1 },
    lead: { min: 1, max: 180, step: 1 },
    safety: { min: 0, max: 9999, step: 1 },
    cover: { min: 7, max: 180, step: 1 },
    pack: { min: 1, max: 500, step: 1 }
  };

  // Bin label maker: zones and ranges for a Zone-Aisle-Shelf code like "B-07-3".
  var BIN_ZONES = [
    { id: 'A', name: 'Zone A · Sales floor' },
    { id: 'B', name: 'Zone B · Apparel wall' },
    { id: 'C', name: 'Zone C · Service bench' },
    { id: 'D', name: 'Zone D · Back room' },
    { id: 'E', name: 'Zone E · Mezzanine' },
    { id: 'W', name: 'Zone W · Wholesale cage' }
  ];
  var BIN_LIMITS = { aisle: 24, shelf: 8 };
  var BIN_DEFAULT = { zone: 'B', aisle: 7, shelf: 3, sku: 'CF-HAT-118' };

  /* ---------------------------------------------------------------
   * Pricing (pricing.html)
   * --------------------------------------------------------------- */
  // monthly: price per month on monthly billing, in dollars (null = custom quote).
  // Limits: skus, locations, channels (null = no limit), users.
  var PLANS = [
    { id: 'stockroom', name: 'Stockroom', monthly: 50, skus: 1000, locations: 1, channels: 2, users: 2, blurb: 'One shop, a register and an online store.' },
    { id: 'shopfloor', name: 'Shopfloor', monthly: 125, skus: 5000, locations: 3, channels: 4, users: 8, blurb: 'A growing shop selling in three or four places.' },
    { id: 'multistore', name: 'Multistore', monthly: 275, skus: 25000, locations: 10, channels: null, users: 25, blurb: 'Several stores, a back room and wholesale.' },
    { id: 'warehouse', name: 'Warehouse', monthly: null, skus: null, locations: null, channels: null, users: null, blurb: 'Over 25,000 SKUs or more than 10 locations.' }
  ];
  var ANNUAL_DISCOUNT = 0.2;   // yearly billing takes 20% off
  var TRIAL_DAYS = 14;
  var ESTIMATE_LIMITS = { skus: { min: 1, max: 200000 }, locations: { min: 1, max: 99 }, channels: { min: 1, max: 12 } };
  var DEFAULT_PRICING = { billing: 'annual', skus: 1800, locations: 2, channels: 3 };

  /* ---------------------------------------------------------------
   * Customer stories (customers.html)
   * --------------------------------------------------------------- */
  var SHOP_TYPES = {
    bike: 'Bike shops',
    beverage: 'Tea and coffee',
    outdoor: 'Outdoor',
    gifts: 'Gift shops',
    apparel: 'Apparel'
  };
  var CASES = [
    { id: 'gearhollow', shop: 'Gearhollow Bicycle Co.', town: 'Laramie, WY', type: 'bike', art: 'tire', owner: 'Tibor Gorecki', role: 'Owner',
      skus: 2400, channels: ['Storefront', 'Online shop', 'Marketplace'], since: 'Customer since 2023',
      summary: 'Tubes, tires and drivetrain parts in four sizes each, plus a service bench that eats parts all day. Bench work now takes stock out of the same count the website sells from.',
      quote: 'We used to sell the last 700c tube online while a mechanic was putting it on a customer’s bike. That hasn’t happened once since the bench started scanning parts out.',
      metrics: [{ label: 'Oversold orders a month', before: 14, after: 0 }, { label: 'Hours a week on counts', before: 9, after: 2 }] },
    { id: 'ferrule', shop: 'Ferrule Cycle & Ski', town: 'Winona, MN', type: 'bike', art: 'helmet', owner: 'Henrike Tollefson', role: 'Co-owner',
      skus: 3900, channels: ['Storefront', 'Online shop', 'Wholesale'], since: 'Customer since 2024',
      summary: 'Bikes from April to October, skis from November to March. Seasonal bins swap twice a year, and reorder points change with them.',
      quote: 'The switch from bike season to ski season used to be a weekend with clipboards. Now we move bins with a scanner on Tuesday afternoon and the reorder points follow.',
      metrics: [{ label: 'Season changeover, hours', before: 30, after: 6 }, { label: 'Dead stock at season end', before: 18, after: 7, unit: '%' }] },
    { id: 'steepwell', shop: 'Steepwell Tea Merchants', town: 'Port Townsend, WA', type: 'beverage', art: 'tea', owner: 'Kezia Truong', role: 'Founder',
      skus: 640, channels: ['Storefront', 'Online shop', 'Wholesale'], since: 'Customer since 2022',
      summary: 'Loose tea sold by the tin in the shop, by the pound to cafes and by subscription online. One bulk bag feeds all three, so Bincrest tracks it in ounces.',
      quote: 'I buy tea in 5-pound bags and sell it in 4-ounce tins. Bincrest finally does that math for me, and it tells me to reorder a first flush before the harvest sells out.',
      metrics: [{ label: 'Stockouts a quarter', before: 11, after: 2 }, { label: 'Wholesale orders shipped late', before: 9, after: 1 }] },
    { id: 'hollin', shop: 'Hollin Bean Coffee Co.', town: 'Oberlin, OH', type: 'beverage', art: 'coffee', owner: 'Anders Fenstermaker', role: 'Owner and roaster',
      skus: 210, channels: ['Storefront', 'Online shop', 'Marketplace', 'Wholesale'], since: 'Customer since 2025',
      summary: 'A roaster with a cafe counter, a web shop, a marketplace listing and eleven wholesale accounts. Green coffee is tracked in pounds, roasted bags in units.',
      quote: 'Roast day used to start with a guess. Now it starts with a list of what each channel needs by Friday, and I roast to that.',
      metrics: [{ label: 'Bags written off as stale', before: 120, after: 35 }, { label: 'Roast planning, hours a week', before: 5, after: 1 }] },
    { id: 'cairnfield', shop: 'Cairnfield Outfitters', town: 'Spearfish, SD', type: 'outdoor', art: 'lantern', owner: 'Junia Mapes', role: 'General manager',
      skus: 5200, channels: ['Storefront', 'Online shop', 'Marketplace', 'Wholesale'], since: 'Customer since 2022',
      summary: 'Camping gear, wool clothing, maps and a small line of their own camp goods sold wholesale to lodges. Two buildings, one back room and a mezzanine.',
      quote: 'Our counts used to be right on the first of the month and wrong by the fifth. Now the number on the screen is the number on the shelf, and our buyers trust it.',
      metrics: [{ label: 'Count accuracy', before: 91, after: 99.4, unit: '%' }, { label: 'Cash tied up in stock', before: 410, after: 330, unit: '$k' }] },
    { id: 'pinemark', shop: 'Pinemark Paddle & Pack', town: 'Stowe, VT', type: 'outdoor', art: 'paddle', owner: 'Lennart Ebersole', role: 'Owner',
      skus: 1700, channels: ['Storefront', 'Online shop', 'Marketplace'], since: 'Customer since 2024',
      summary: 'Paddles, packs and rental boats. Rentals come back into stock each evening, and demo boats are sold at the end of the season.',
      quote: 'Rental boats used to show up as for sale on our website. Bincrest keeps them in their own location, so they only sell when I move them.',
      metrics: [{ label: 'Marketplace cancellations', before: 22, after: 1 }, { label: 'End-of-season boats unsold', before: 9, after: 2 }] },
    { id: 'bramblecote', shop: 'Bramblecote Gifts', town: 'Galena, IL', type: 'gifts', art: 'candle', owner: 'Constance Albee', role: 'Owner',
      skus: 3100, channels: ['Storefront', 'Online shop'], since: 'Customer since 2023',
      summary: 'Candles, cards and local goods in a busy tourist town. Half the shelf is consignment, tracked by maker so payouts are a report, not a weekend.',
      quote: 'Thirty-one makers, each paid monthly. I used to count their shelves by hand. Now I print one report and write the checks.',
      metrics: [{ label: 'Consignment payout, hours a month', before: 12, after: 1 }, { label: 'Holiday stockouts', before: 26, after: 5 }] },
    { id: 'tinlantern', shop: 'Tinlantern Mercantile', town: 'Lewes, DE', type: 'gifts', art: 'honey', owner: 'Merritt Hollister', role: 'Owner',
      skus: 880, channels: ['Storefront', 'Online shop', 'Marketplace'], since: 'Customer since 2025',
      summary: 'Pantry goods, honey from three local apiaries and beach-town gifts. Gift boxes are kits built from single items, and selling one takes stock from each.',
      quote: 'Our holiday gift box has six things in it. When one runs low, Bincrest tells me how many boxes I can still build, not just that the honey is low.',
      metrics: [{ label: 'Gift boxes sold in December', before: 140, after: 310 }, { label: 'Kits that couldn’t ship', before: 17, after: 0 }] },
    { id: 'fieldbrae', shop: 'Fieldbrae Knitwear', town: 'Viroqua, WI', type: 'apparel', art: 'hat', owner: 'Petronella Tesch', role: 'Founder',
      skus: 960, channels: ['Online shop', 'Marketplace', 'Wholesale'], since: 'Customer since 2023',
      summary: 'Wool hats, scarves and sweaters in eight colors and four sizes, knit in small runs. Every color and size is its own SKU, so 120 styles become 960 SKUs.',
      quote: 'A wholesale buyer can now see what we have in every color before they order. We stopped emailing spreadsheets back and forth for a week.',
      metrics: [{ label: 'Wholesale order turnaround, days', before: 8, after: 2 }, { label: 'Sizes reknit too late', before: 15, after: 4 }] },
    { id: 'quillby', shop: 'Quillby Apparel', town: 'Bisbee, AZ', type: 'apparel', art: 'tee', owner: 'Bastian Quartey', role: 'Co-founder',
      skus: 540, channels: ['Storefront', 'Online shop', 'Marketplace'], since: 'Customer since 2026',
      summary: 'Screen-printed tees and hoodies from a two-person studio with a storefront on Main Street. Blanks are tracked separately from printed stock.',
      quote: 'We print to order now. Bincrest shows the blanks we have in each size, so we never promise a 2XL we can’t print.',
      metrics: [{ label: 'Blank shirts on the shelf', before: 1400, after: 650 }, { label: 'Refunds for missing sizes', before: 12, after: 1 }] }
  ];

  /* ---------------------------------------------------------------
   * Integrations directory (integrations.html)
   * --------------------------------------------------------------- */
  var INT_CATEGORIES = {
    storefront: 'Online storefronts',
    marketplace: 'Marketplaces',
    pos: 'Point of sale',
    accounting: 'Accounting',
    shipping: 'Shipping',
    wholesale: 'Wholesale',
    hardware: 'Scanners and labels',
    data: 'Data and alerts'
  };
  // mark: inner SVG for a 40×40 tile, drawn in white; bg: tile color.
  var INTEGRATIONS = [
    { id: 'cartwell', name: 'Cartwell', category: 'storefront', bg: '#2b5f8a', setup: '5 minutes', direction: 'Two-way',
      blurb: 'Your online storefront. Stock levels, prices and new products sync both ways.',
      syncs: ['Available quantity per product and variant', 'New orders and cancellations', 'Product titles, SKUs and barcodes'],
      mark: '<path d="M9 12h3l3 14h14l3-10H14" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/><circle cx="17" cy="30" r="2.4" fill="#fff"/><circle cx="27" cy="30" r="2.4" fill="#fff"/>' },
    { id: 'pagestall', name: 'Pagestall', category: 'storefront', bg: '#5b4a8a', setup: '5 minutes', direction: 'Two-way',
      blurb: 'A second storefront builder for pop-up brands and gift shops.',
      syncs: ['Available quantity', 'Orders and refunds', 'Collections by bin zone'],
      mark: '<rect x="9" y="10" width="22" height="20" rx="2" fill="none" stroke="#fff" stroke-width="2.6"/><path d="M9 16h22" stroke="#fff" stroke-width="2.6"/><rect x="13" y="20" width="6" height="6" fill="#fff"/>' },
    { id: 'bazaarline', name: 'Bazaarline', category: 'marketplace', bg: '#a3472a', setup: '10 minutes', direction: 'Two-way',
      blurb: 'Marketplace listings for handmade and vintage goods. Listings pause at zero.',
      syncs: ['Listing quantity', 'Sold orders', 'Listing paused or renewed'],
      mark: '<path d="M8 17l4-7h16l4 7z" fill="#fff"/><path d="M10 17v13h20V17" fill="none" stroke="#fff" stroke-width="2.6"/><rect x="17" y="22" width="6" height="8" fill="#fff"/>' },
    { id: 'stallway', name: 'Stallway', category: 'marketplace', bg: '#8a6a1f', setup: '10 minutes', direction: 'Two-way',
      blurb: 'A general marketplace with fulfilled and self-shipped listings.',
      syncs: ['Available quantity per listing', 'Orders, returns and cancellations', 'Fulfilled stock as its own location'],
      mark: '<path d="M8 28c6-14 18-14 24 0" fill="none" stroke="#fff" stroke-width="2.6"/><path d="M12 28h16" stroke="#fff" stroke-width="2.6"/><circle cx="20" cy="15" r="3" fill="#fff"/>' },
    { id: 'swapyard', name: 'Swapyard', category: 'marketplace', bg: '#3f6b4a', setup: '10 minutes', direction: 'One-way out',
      blurb: 'Resale and used gear listings. Trade-ins come in as their own condition grade.',
      syncs: ['Used and demo stock by condition', 'Sold listings'],
      mark: '<path d="M11 15h16l-4-4M29 25H13l4 4" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' },
    { id: 'tillmark', name: 'Tillmark', category: 'pos', bg: '#1f6b6b', setup: '15 minutes', direction: 'Two-way',
      blurb: 'Point of sale for the counter. Every sale and return updates stock as it rings up.',
      syncs: ['Sales and returns by register', 'Stock per store location', 'Barcodes printed from Bincrest'],
      mark: '<rect x="10" y="9" width="20" height="13" rx="2" fill="none" stroke="#fff" stroke-width="2.6"/><path d="M8 31h24l-2-6H10z" fill="#fff"/>' },
    { id: 'popstand', name: 'Popstand', category: 'pos', bg: '#8a3a5c', setup: '5 minutes', direction: 'Two-way',
      blurb: 'A phone point of sale for markets, festivals and pop-ups. Works offline and catches up.',
      syncs: ['Sales from a pop-up location', 'Stock moved to and from the event'],
      mark: '<rect x="13" y="7" width="14" height="26" rx="3" fill="none" stroke="#fff" stroke-width="2.6"/><circle cx="20" cy="28" r="1.8" fill="#fff"/><path d="M16 13h8" stroke="#fff" stroke-width="2.2"/>' },
    { id: 'ledgerpine', name: 'Ledgerpine', category: 'accounting', bg: '#2f5d4a', setup: '10 minutes', direction: 'One-way out',
      blurb: 'Accounting ledger. Purchase orders become bills; cost of goods posts daily.',
      syncs: ['Bills from received purchase orders', 'Daily cost of goods sold', 'Inventory asset value'],
      mark: '<path d="M20 7l8 11h-5l6 8h-6v7h-6v-7h-6l6-8h-5z" fill="#fff"/>' },
    { id: 'sumfold', name: 'Sumfold', category: 'accounting', bg: '#4a5568', setup: '10 minutes', direction: 'One-way out',
      blurb: 'Bookkeeping for small shops, with a monthly inventory valuation journal.',
      syncs: ['Monthly inventory journal', 'Vendor bills', 'Write-offs and shrink'],
      mark: '<path d="M27 11H13l8 9-8 9h14" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>' },
    { id: 'parcelbay', name: 'Parcelbay', category: 'shipping', bg: '#9a5b1a', setup: '5 minutes', direction: 'Two-way',
      blurb: 'Shipping labels and packing slips with bin locations printed in pick order.',
      syncs: ['Orders ready to ship', 'Tracking numbers back to every channel', 'Pick lists sorted by bin'],
      mark: '<path d="M8 14l12-6 12 6v12l-12 6-12-6z" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/><path d="M8 14l12 6 12-6M20 20v12" stroke="#fff" stroke-width="2.6"/>' },
    { id: 'routeloft', name: 'Routeloft', category: 'shipping', bg: '#2b4a6b', setup: '5 minutes', direction: 'One-way in',
      blurb: 'Carrier rate shopping for heavy and oversized items like bikes and boats.',
      syncs: ['Package weights and sizes from product records', 'Shipping cost per order'],
      mark: '<path d="M8 26h4l4-12h8l4 12h4" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/><circle cx="14" cy="30" r="2.4" fill="#fff"/><circle cx="26" cy="30" r="2.4" fill="#fff"/>' },
    { id: 'wholesmith', name: 'Wholesmith', category: 'wholesale', bg: '#6b3f2b', setup: '20 minutes', direction: 'Two-way',
      blurb: 'A wholesale order portal for your accounts, with case packs and price lists.',
      syncs: ['Wholesale orders by case pack', 'Price list per account', 'Allocated stock held for accounts'],
      mark: '<rect x="8" y="10" width="11" height="9" fill="#fff"/><rect x="21" y="10" width="11" height="9" fill="#fff"/><rect x="14.5" y="21" width="11" height="9" fill="#fff"/>' },
    { id: 'lineshelf', name: 'Lineshelf', category: 'wholesale', bg: '#5a6b2b', setup: '15 minutes', direction: 'One-way out',
      blurb: 'Line sheets for trade shows and buyers, filled with live availability.',
      syncs: ['Available to sell by color and size', 'Ship windows from open purchase orders'],
      mark: '<path d="M10 9h20v22H10z" fill="none" stroke="#fff" stroke-width="2.6"/><path d="M14 15h12M14 20h12M14 25h7" stroke="#fff" stroke-width="2.2"/>' },
    { id: 'labelry', name: 'Labelry', category: 'hardware', bg: '#7a2f24', setup: '10 minutes', direction: 'One-way out',
      blurb: 'Thermal label printers for shelf tags, bin labels and price stickers.',
      syncs: ['Bin labels, 2 × 1 and 4 × 6 in.', 'Price tags with barcodes', 'Reprints after a price change'],
      mark: '<path d="M11 10h18v20H11z" fill="none" stroke="#fff" stroke-width="2.6"/><path d="M15 15v10M18 15v10M20 15v10M23 15v10M26 15v10" stroke="#fff" stroke-width="1.6"/>' },
    { id: 'scanpath', name: 'Scanpath', category: 'hardware', bg: '#2b2f6b', setup: '2 minutes', direction: 'Two-way',
      blurb: 'Bluetooth and phone camera scanners for receiving, counts and bin moves.',
      syncs: ['Scans for receiving and counts', 'Bin moves', 'Offline queue that uploads when back online'],
      mark: '<path d="M9 14V9h5M26 9h5v5M31 26v5h-5M14 31H9v-5" fill="none" stroke="#fff" stroke-width="2.6"/><path d="M9 20h22" stroke="#fff" stroke-width="2.2"/>' },
    { id: 'supplydock', name: 'Supplydock', category: 'wholesale', bg: '#3a5f6b', setup: '30 minutes', direction: 'Two-way',
      blurb: 'Supplier catalogs and order confirmations for the brands you buy from.',
      syncs: ['Supplier catalogs and case costs', 'Purchase order confirmations', 'Expected ship dates'],
      mark: '<path d="M8 26h24M10 26V15l10-6 10 6v11" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/><rect x="16" y="18" width="8" height="8" fill="#fff"/>' },
    { id: 'gridlet', name: 'Gridlet', category: 'data', bg: '#2f6b3f', setup: '2 minutes', direction: 'One-way out',
      blurb: 'Spreadsheet export that refreshes every morning, for owners who live in rows and columns.',
      syncs: ['Stock by SKU and location', 'Sales by channel', 'Open purchase orders'],
      mark: '<rect x="9" y="9" width="22" height="22" rx="2" fill="none" stroke="#fff" stroke-width="2.6"/><path d="M9 16h22M9 23h22M17 9v22" stroke="#fff" stroke-width="2"/>' },
    { id: 'pingroom', name: 'Pingroom', category: 'data', bg: '#6b2b5a', setup: '2 minutes', direction: 'One-way out',
      blurb: 'Team chat alerts for low stock, late purchase orders and big wholesale orders.',
      syncs: ['Low-stock alerts', 'Purchase orders past their expected date', 'Orders over a set size'],
      mark: '<path d="M9 11h22v14H18l-6 5v-5H9z" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/><circle cx="20" cy="18" r="2" fill="#fff"/>' },
    { id: 'webhooks', name: 'Webhooks and API', category: 'data', bg: '#3b3833', setup: 'Developer', direction: 'Two-way',
      blurb: 'A REST API and webhooks for anything not on this page.',
      syncs: ['Stock changes as events', 'Products, locations and purchase orders', 'Rate limit of 10 requests a second'],
      mark: '<path d="M15 12l-7 8 7 8M25 12l7 8-7 8" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>' }
  ];

  /* ---------------------------------------------------------------
   * Product updates (updates.html). Past entries keep their real dates.
   * --------------------------------------------------------------- */
  var UPDATE_TAGS = { new: 'New', improved: 'Improved', fixed: 'Fixed' };
  var UPDATES = [
    { date: '2026-11-30', tag: 'new', title: 'Holiday sell-through report',
      body: 'A new report shows how fast each SKU sold between Thanksgiving and today, by channel, next to the same weeks last year.',
      items: ['Sorts by weeks of stock left at the current pace', 'Exports to a spreadsheet or prints on one page'] },
    { date: '2026-11-16', tag: 'improved', title: 'Marketplace sync every 15 seconds',
      body: 'Marketplace listings now update every 15 seconds instead of every minute, which matters most on the busiest weekend of the year.',
      items: ['Listings pause within 15 seconds of reaching zero', 'Sync status shows on each listing'] },
    { date: '2026-11-02', tag: 'new', title: 'Bundles and kits',
      body: 'Build a gift box, a tune-up kit or a sampler from single items. Selling one takes stock from each part, and Bincrest shows how many you can still build.',
      items: ['Up to 20 parts per kit', 'Kits sell on every channel like any other product'] },
    { date: '2026-10-19', tag: 'fixed', title: 'Bin moves on Android scanners',
      body: 'Moving an item between bins on some Android scanners could save the move twice. Moves now save once, even on a slow connection.',
      items: [] },
    { date: '2026-10-05', tag: 'new', title: 'Receiving partial shipments',
      body: 'Receive what arrived and leave the rest open on the purchase order. The supplier’s backorder shows as expected stock with its own date.',
      items: ['Receive by scanning or by typing counts', 'Backorders keep the original order number'] },
    { date: '2026-09-14', tag: 'improved', title: 'Low-stock alert digests',
      body: 'Choose a morning digest instead of one alert per SKU. The digest groups items by supplier so it reads like a shopping list.',
      items: ['Send to email or team chat', 'Skip weekends if your buyer is off'] },
    { date: '2026-08-24', tag: 'new', title: 'Wholesale price lists',
      body: 'Give each wholesale account its own price list and case packs. Orders from the wholesale portal use them automatically.',
      items: ['Tiered pricing by order size', 'Hold stock for an account until a date'] },
    { date: '2026-08-03', tag: 'fixed', title: 'Rounding in landed cost',
      body: 'Freight split across many lines could leave a cent off the purchase order total. Landed cost now rounds the last line to match.',
      items: [] },
    { date: '2026-07-13', tag: 'new', title: 'Cycle counts by zone',
      body: 'Count one zone a week instead of closing for a full count. Bincrest schedules the zones and flags SKUs that keep coming up short.',
      items: ['Blind counts hide the expected number', 'Variance report after each count'] },
    { date: '2026-06-15', tag: 'improved', title: 'Purchase order PDFs with your logo',
      body: 'Purchase orders now carry your logo, your ship-to address and the supplier’s item numbers next to yours.',
      items: [] },
    { date: '2026-05-18', tag: 'new', title: 'A second online storefront',
      body: 'Connect two online storefronts to one Bincrest account, for shops that run a separate site for a brand of their own.',
      items: ['Separate prices, shared stock', 'Choose which locations each store sells from'] },
    { date: '2026-04-20', tag: 'fixed', title: 'Duplicate SKUs on spreadsheet import',
      body: 'Importing a spreadsheet with the same SKU in two rows created two products. The import now merges them and lists what it merged.',
      items: [] },
    { date: '2026-03-09', tag: 'new', title: 'Suggested reorder points',
      body: 'Bincrest now suggests a reorder point for each SKU from the last 90 days of sales and your supplier’s lead time. Accept it, edit it or ignore it.',
      items: ['Uses the same formula as our reorder calculator', 'Seasonal items look at the same season last year'] },
    { date: '2026-01-26', tag: 'improved', title: 'Labels for 2 × 1 inch printers',
      body: 'Bin and price labels now fit 2 × 1 inch thermal labels as well as 4 × 6, with a larger barcode for scanners that struggle with small ones.',
      items: [] }
  ];

  /* ---------------------------------------------------------------
   * Book a demo (demo.html)
   * --------------------------------------------------------------- */
  // Demo slots: start times (Central, 24-hour) on business days, for DEMO_DAYS business days after today.
  var DEMO_TIMES = ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00'];
  var DEMO_DAYS = 5;
  var DEMO_LENGTH_MIN = 30;
  // Days the office is closed besides weekends and US federal holidays: 'YYYY-MM-DD' strings.
  var CLOSED_DAYS = [];

  return {
    ART: ART, COMPANY: COMPANY,
    CHANNELS: CHANNELS, BOARD: BOARD, SKUS: SKUS, ORDER_SCRIPT: ORDER_SCRIPT, FEED_START: FEED_START,
    REORDER_DEFAULTS: REORDER_DEFAULTS, REORDER_LIMITS: REORDER_LIMITS,
    BIN_ZONES: BIN_ZONES, BIN_LIMITS: BIN_LIMITS, BIN_DEFAULT: BIN_DEFAULT,
    PLANS: PLANS, ANNUAL_DISCOUNT: ANNUAL_DISCOUNT, TRIAL_DAYS: TRIAL_DAYS, ESTIMATE_LIMITS: ESTIMATE_LIMITS, DEFAULT_PRICING: DEFAULT_PRICING,
    SHOP_TYPES: SHOP_TYPES, CASES: CASES,
    INT_CATEGORIES: INT_CATEGORIES, INTEGRATIONS: INTEGRATIONS,
    UPDATE_TAGS: UPDATE_TAGS, UPDATES: UPDATES,
    DEMO_TIMES: DEMO_TIMES, DEMO_DAYS: DEMO_DAYS, DEMO_LENGTH_MIN: DEMO_LENGTH_MIN, CLOSED_DAYS: CLOSED_DAYS
  };
})();
