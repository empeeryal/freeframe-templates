/* Bramlett & Sons Landscape (Mulch template) — all template JavaScript. Vanilla, no dependencies.
 *
 *  1. Data            business details, hours, closures, seasons, service area, lawn plans, estimate, projects
 *  2. Helpers         DOM, storage, money, Eastern time, dates, closed days
 *  3. Header          sticky header, accessible mobile menu
 *  4. Reveal          fade content in as it scrolls into view
 *  5. Open now        office status, hours table, upcoming closures
 *  6. Seasons         "this season's work" callout, worked out from today
 *  7. Lawn plans      lot-size slider, frequency and add-ons -> price per visit, per month and per year
 *  8. Plan calendar   visits and add-ons month by month, current month marked
 *  9. Service area    ZIP lookup with the crew's visit day, the ZIP list and the route map
 * 10. Estimate        four-step estimate builder with a saved draft, ZIP check and start dates
 * 11. Projects        plan drawings, type filter and the before/after detail dialog
 * 12. Seasonal guide  this month highlighted on the calendar and the year wheel, FAQ topics
 * 13. Contact form
 * 14. Back to top     (separate block at the end of the file)
 */
(function () {
  'use strict';

  /* After Back or a reload the browser may put values it remembers into fields, selects and checkboxes once this
     script has run, without telling it. afterRestore(fix) runs `fix` when the page was loaded afresh (not when the
     browser brings it back whole from its back/forward cache), so what the page shows matches the controls. */
  function afterRestore(fix) {
    window.addEventListener('pageshow', function (e) { if (!e.persisted) fix(); });
  }

  /* ------------------------------------------------------------------
   * 1. Data — times are "HH:MM" in TIME_ZONE. Weekday indexes: 0 = Sunday … 6 = Saturday.
   * ------------------------------------------------------------------ */
  const TIME_ZONE = 'America/New_York';

  const BUSINESS = {
    name: 'Bramlett & Sons Landscape',
    phone: '(336) 555-0114',
    office: 'Verna'
  };

  // Office hours per weekday; null = closed all day. Crews work Monday to Friday, plus Saturdays in cleanup season.
  const HOURS = [
    null,               // Sunday
    ['07:00', '17:30'], // Monday
    ['07:00', '17:30'],
    ['07:00', '17:30'],
    ['07:00', '17:30'],
    ['07:00', '17:30'], // Friday
    ['08:00', '12:00']  // Saturday
  ];

  // Holidays the office and crews take off, worked out for any year in closedDays(). Remove an id to work that day.
  const CLOSED_HOLIDAYS = ['new-year', 'memorial', 'independence', 'labor', 'thanksgiving', 'thanksgiving-friday', 'christmas-eve', 'christmas'];
  // One-off closures on top of the holidays, as { date: 'YYYY-MM-DD', label }.
  // Example: { date: '2027-03-12', label: 'Crew training day' }
  const EXTRA_CLOSED = [];

  // The seasons on the home page and the lawn plans page. start: "MM-DD" the season begins (each runs to the
  // next one's start). In `booking`, {y:M} becomes the year of the next month M (1–12) from today, so the text
  // always names a month that is still ahead.
  const SEASONS = [
    {
      id: 'prespring', start: '02-01', name: 'Spring cleanup season', months: 'February and March',
      now: 'Crews are cutting back ornamental grasses and liriope, edging beds and putting down pre-emergent before the soil warms to 55°F.',
      tasks: ['Pre-emergent crabgrass control, timed to soil temperature', 'Beds edged, weeded and topped with mulch or pine straw', 'Ornamental grasses and liriope cut back before new growth', 'The first mow of the year as the fescue wakes up'],
      booking: 'Weekly mowing routes start the first week of April {y:4}, and a few still have room.',
      cta: { label: 'Price a mowing plan', href: 'lawn-plans.html' }
    },
    {
      id: 'growing', start: '04-01', name: 'Mowing and mulch season', months: 'April to June',
      now: 'Every route runs weekly. Fescue is mowed high, beds get fresh mulch and summer annuals go in after the mid-April frost date.',
      tasks: ['Weekly mowing at 3½ to 4 inches', 'Fresh hardwood mulch or long-leaf pine straw', 'Summer annuals and perennials planted', 'Irrigation zones checked for coverage'],
      booking: 'Fall core aeration and overseeding for September {y:9} is booking now. The calendar fills by August.',
      cta: { label: 'Book aeration', href: 'estimate.html?service=aeration' }
    },
    {
      id: 'summer', start: '07-01', name: 'Summer heat', months: 'July and August',
      now: 'Mowers are raised to 4 inches, irrigation gets checked for coverage and we fix drainage before the late-summer storms.',
      tasks: ['Mowing heights raised to protect the fescue', 'Sprinkler heads adjusted and leaks fixed', 'French drains and regrading before storm season', 'Soil tests for fall seeding'],
      booking: 'September {y:9} aeration and overseeding slots are going fast.',
      cta: { label: 'Book aeration', href: 'estimate.html?service=aeration' }
    },
    {
      id: 'aeration', start: '09-01', name: 'Aeration and overseeding', months: 'September to mid-October',
      now: 'The best window of the year for Piedmont fescue lawns: we core-aerate, overseed and keep the new seed watered.',
      tasks: ['Core aeration with a ride-on aerator', 'Overseeding with a three-way tall fescue blend', 'Starter fertilizer and a watering schedule', 'Trees and shrubs planted as the heat breaks'],
      booking: 'Leaf season visits run from late October through December {y:12}. Join a route now.',
      cta: { label: 'Book leaf removal', href: 'estimate.html?service=leaves' }
    },
    {
      id: 'leaves', start: '10-21', name: 'Leaf season', months: 'late October and November',
      now: 'Oaks, maples and sweetgums are dropping. Leaf crews visit weekly, mulch what they can back into the beds and haul the rest.',
      tasks: ['Weekly leaf removal, mulched or hauled', 'Gutters cleared on single-story homes', 'The last fertilizer round for fescue', 'Beds tidied and perennials cut back'],
      booking: 'Winter is building season: book a design walk-through now for a patio or planting this winter, finished before spring {y:3}.',
      cta: { label: 'Plan a project', href: 'estimate.html?service=design' }
    },
    {
      id: 'dormant', start: '12-01', name: 'Dormant season', months: 'December and January',
      now: 'The grass is asleep, so we are out pruning, building patios and planting trees and shrubs while the ground is workable.',
      tasks: ['Winter pruning of hollies, boxwoods and crape myrtles (never topped)', 'Patios, walls and drainage while lawns can take the traffic', 'Trees and shrubs planted with months to root in', 'Irrigation drained and backflow preventers covered'],
      booking: 'Now booking spring cleanups for late February and March {y:3}.',
      cta: { label: 'Book a spring cleanup', href: 'estimate.html?service=cleanup' }
    }
  ];

  // Where the crews go, by ZIP code. day: the weekday (1 = Monday … 5 = Friday) the maintenance crew is there.
  const SERVICE_AREA = {
    '27401': { place: 'Greensboro', areas: 'Fisher Park, College Hill, Downtown', day: 1 },
    '27408': { place: 'Greensboro', areas: 'Irving Park, Kirkwood, Hamilton Lakes', day: 1 },
    '27403': { place: 'Greensboro', areas: 'Sunset Hills, Lindley Park, Westerwood', day: 2 },
    '27405': { place: 'Greensboro', areas: 'Summit Avenue, Brightwood, Northeast Park', day: 2 },
    '27410': { place: 'Greensboro', areas: 'Guilford College, New Garden, Friendly West', day: 3 },
    '27409': { place: 'Greensboro', areas: 'Deep River, West Market', day: 3 },
    '27455': { place: 'Greensboro', areas: 'Lake Jeanette, Lake Brandt, Cardinal Lakes', day: 4 },
    '27358': { place: 'Summerfield', areas: 'Summerfield, Henson Forest', day: 4 },
    '27310': { place: 'Oak Ridge', areas: 'Oak Ridge, Linville Oaks', day: 4 },
    '27407': { place: 'Greensboro', areas: 'Adams Farm, Starmount, Sedgefield', day: 5 },
    '27406': { place: 'Greensboro', areas: 'Southside, Glenhaven, Randleman Road', day: 5 },
    '27282': { place: 'Jamestown', areas: 'Jamestown, Penny Road', day: 5 }
  };
  // ZIP codes we reach for design/build and drainage projects only (no weekly maintenance route).
  const PROJECT_ONLY_AREA = {
    '27214': 'Browns Summit',
    '27301': 'McLeansville',
    '27313': 'Pleasant Garden',
    '27357': 'Stokesdale',
    '27235': 'Colfax'
  };

  // Lawn plans: price per visit and seasonal add-ons by turf area (square feet of lawn, not the whole lot).
  const LOT_MIN = 2000, LOT_MAX = 43500, LOT_STEP = 500, LOT_DEFAULT = 8000;
  const LOT_TIERS = [
    { max: 5000, weekly: 40, biweekly: 48, fert: 45, leaf: 65, aerate: 145 },
    { max: 10000, weekly: 50, biweekly: 60, fert: 55, leaf: 80, aerate: 185 },
    { max: 15000, weekly: 60, biweekly: 72, fert: 65, leaf: 95, aerate: 225 },
    { max: 22000, weekly: 72, biweekly: 86, fert: 78, leaf: 115, aerate: 275 },
    { max: 30000, weekly: 85, biweekly: 102, fert: 92, leaf: 135, aerate: 325 },
    { max: 43560, weekly: 105, biweekly: 126, fert: 115, leaf: 165, aerate: 395 }
  ];
  const FREQUENCIES = { weekly: 'Weekly', biweekly: 'Every other week' };
  // Mowing visits per month, January to December. Weekly adds up to 34 a year, every other week to 18.
  const VISITS = {
    weekly: [0, 0, 3, 4, 5, 4, 4, 5, 4, 3, 2, 0],
    biweekly: [0, 0, 2, 2, 2, 2, 2, 3, 2, 2, 1, 0]
  };
  // Add-ons. perVisit: added to every mowing visit; tier: the LOT_TIERS price used; count: how many times a year;
  // months: when they happen (1–12), shown on the plan calendar.
  const ADDONS = {
    edge: { name: 'Hard edging every visit', note: 'Curbs, drive and walks edged with a blade, not just trimmed', perVisit: 6 },
    fert: { name: 'Fertilization and weed control', note: 'Six rounds a year for tall fescue', tier: 'fert', count: 6, months: [2, 4, 6, 9, 10, 11] },
    leaf: { name: 'Leaf season', note: 'Five visits in November and December', tier: 'leaf', count: 5, months: [11, 12] },
    aerate: { name: 'Core aeration and overseeding', note: 'Once a year, in September', tier: 'aerate', count: 1, months: [9] }
  };
  // Plans are billed in this many equal monthly payments.
  const PAYMENTS_PER_YEAR = 12;

  // The estimate builder. Lot sizes scale each service's range by `factor`.
  const LOT_SIZES = {
    small: { name: 'Under ¼ acre', factor: 1 },
    medium: { name: '¼ to ½ acre', factor: 1.5 },
    large: { name: '½ to 1 acre', factor: 2.2 },
    xl: { name: 'Over 1 acre', factor: 3.2 }
  };
  // from/to: the range in $ for a small lot. scales: false keeps the price the same on any lot. route: true when the
  // service needs a weekly maintenance route (not offered in PROJECT_ONLY_AREA). unit: shown after the range.
  // walkthrough: true when it's priced only after a site visit.
  const ESTIMATE_SERVICES = {
    design: { name: 'Design/build project', note: 'Patios, walls, plantings, lighting', walkthrough: true, from: 4500, scales: false, route: false },
    mowing: { name: 'Weekly or biweekly mowing', note: 'Priced per visit on a lawn plan', from: 40, to: 60, unit: 'a visit', scales: true, route: true },
    cleanup: { name: 'Spring or fall cleanup', note: 'Beds weeded, edged, cut back and hauled', from: 250, to: 450, scales: true, route: true },
    mulch: { name: 'Mulch or pine straw', note: 'Delivered and spread 2 to 3 inches deep', from: 350, to: 600, scales: true, route: true },
    aeration: { name: 'Aeration and overseeding', note: 'September and early October', from: 145, to: 185, scales: true, route: true },
    leaves: { name: 'Leaf removal', note: 'Per visit, October to December', from: 180, to: 320, unit: 'a visit', scales: true, route: true },
    irrigation: { name: 'Irrigation check', note: 'Every zone run and adjusted; parts extra', from: 95, to: 95, scales: false, route: true },
    drainage: { name: 'Drainage fix', note: 'French drains, regrading, downspout lines', from: 1200, to: 4800, scales: false, route: false }
  };
  const PROPERTY_TYPES = { house: 'Single-family home', townhome: 'Townhome or HOA common area', business: 'Small business or church' };
  const WALK_TIMES = { morning: 'Morning (8–11am)', afternoon: 'Afternoon (1–4pm)', either: 'Either is fine' };
  const CONTACT_BY = { call: 'Phone call', text: 'Text message', email: 'Email' };
  // Start dates: the first Monday at least START_LEAD_DAYS business days away, then the next START_OPTIONS - 1 Mondays.
  const START_WEEKDAY = 1;
  const START_LEAD_DAYS = 5;
  const START_OPTIONS = 4;

  // Project types for the filter on projects.html (?type=<id>).
  const PROJECT_TYPES = {
    all: 'All projects',
    patio: 'Patios',
    planting: 'Plantings',
    drainage: 'Drainage',
    walls: 'Walls and steps',
    lighting: 'Lighting',
    lawn: 'Lawn renovation'
  };

  const STORE_PLAN = 'mulch:plan';
  const STORE_DRAFT = 'mulch:estimate-draft';
  const STORE_ZIP = 'mulch:zip';

  /* Projects on projects.html. Each plan is drawn by planArt() from a list of shapes on a 400 × 280 sheet
     (north is up; the street, when there is one, is along the bottom). Shapes:
       ['house', x, y, w, h]          the house footprint, hatched
       ['lawn'|'bare'|'bed'|'straw'|'meadow'|'drive'|'gravel'|'flag'|'brick'|'paver'|'bluestone', d]   an area (SVG path)
       ['disc', fill, cx, cy, r]      a round area with one of the fills above
       ['stones', d]                  stepping stones along a line
       ['wall', d]  ['fence', d]  ['drain', d]  ['pipe', d]  ['creek', d]   lines
       ['water', d]                   standing water
       ['steps', x, y, w, h, n]       n treads across a w × h box
       ['tree'|'ever'|'shrub'|'peren'|'grass', cx, cy, r]   plant symbols
       ['light', x, y]  ['head', x, y]  ['fire', cx, cy, r]  ['label', x, y, text] */
  const PROJECTS = [
    {
      id: 'hamilton-lakes-terrace', title: 'Flagstone terrace and fire circle', types: ['patio'], area: 'Hamilton Lakes', zip: '27408',
      finished: 'March 2025', weeks: 4, range: '$26,000–$32,000', size: '620 sq ft of flagstone, 14 ft fire circle',
      summary: 'A cracked slab off the kitchen became a terrace of Tennessee flagstone, with a stepping-stone path to a gravel fire circle under the old willow oak.',
      scope: ['Old slab broken out and hauled', 'Flagstone set on a 4-inch compacted base with polymeric joints', 'Gravel fire circle with a curved fieldstone seat wall', 'Foundation beds replanted with hollies and hellebores'],
      plants: ['Dwarf yaupon holly', 'Lenten rose (hellebore)', 'Autumn fern', 'Creeping thyme between steppers'],
      quote: { text: 'We eat outside from March to November now. Truett laid every stone like it was his own patio.', by: 'The Hargetts' },
      before: [['lawn', 'M0 92H400V280H0Z'], ['house', 40, 8, 320, 84], ['paver', 'M170 92h60v26h-60Z'], ['bare', 'M150 118q50 22 100 0l10 22q-60 26-120 0Z'], ['tree', 320, 200, 46], ['shrub', 70, 108, 12], ['shrub', 330, 108, 12], ['label', 200, 270, 'Existing: slab and worn lawn']],
      after: [['lawn', 'M0 92H400V280H0Z'], ['house', 40, 8, 320, 84], ['bed', 'M40 92h80v22H40ZM280 92h80v22h-80Z'], ['shrub', 58, 103, 9], ['shrub', 82, 103, 9], ['shrub', 318, 103, 9], ['shrub', 342, 103, 9], ['peren', 104, 104, 7], ['peren', 296, 104, 7], ['flag', 'M120 92h160v54q-20 34-80 34t-80-34Z'], ['stones', 'M246 168Q266 186 288 196'], ['disc', 'gravel', 320, 206, 34], ['fire', 320, 206, 11], ['wall', 'M290 236A40 40 0 0 0 358 222'], ['tree', 352, 172, 34], ['label', 200, 270, 'New: flagstone terrace, fire circle']]
    },
    {
      id: 'fisher-park-courtyard', title: 'Herringbone brick courtyard', types: ['patio', 'planting'], area: 'Fisher Park', zip: '27401',
      finished: 'October 2024', weeks: 3, range: '$18,000–$23,000', size: '380 sq ft of reclaimed brick',
      summary: 'A shady side yard where grass would not grow is now a brick courtyard with a boxwood frame and a Japanese maple at its center.',
      scope: ['Moss, roots and a broken walk cleared', 'Reclaimed brick laid in herringbone on a sand-set base', 'Center bed with a Japanese maple and hostas', 'Low boxwood hedge on three sides, drip line under the mulch'],
      plants: ['Japanese maple', 'Boxwood', 'Hosta', 'Japanese forest grass'],
      quote: { text: 'It finally feels like part of the house. Cleta picked plants that like the shade instead of fighting it.', by: 'The Locklears' },
      before: [['house', 8, 8, 140, 264], ['bare', 'M148 8H392V272H148Z'], ['lawn', 'M300 8h92v264h-92Z'], ['tree', 330, 70, 56], ['bluestone', 'M148 200h170v14H148Z'], ['label', 270, 250, 'Existing: bare shade, broken walk']],
      after: [['house', 8, 8, 140, 264], ['brick', 'M160 30h180v210H160Z'], ['bed', 'M148 8h204v22H148ZM340 30h12v210h-12ZM148 240h204v22H148Z'], ['shrub', 168, 19, 8], ['shrub', 190, 19, 8], ['shrub', 212, 19, 8], ['shrub', 234, 19, 8], ['shrub', 256, 19, 8], ['shrub', 278, 19, 8], ['shrub', 300, 19, 8], ['shrub', 322, 19, 8], ['shrub', 168, 251, 8], ['shrub', 190, 251, 8], ['shrub', 212, 251, 8], ['shrub', 234, 251, 8], ['shrub', 256, 251, 8], ['shrub', 278, 251, 8], ['shrub', 300, 251, 8], ['shrub', 322, 251, 8], ['disc', 'bed', 250, 135, 34], ['tree', 250, 135, 24], ['peren', 226, 158, 7], ['peren', 274, 112, 7], ['lawn', 'M352 8h40v264h-40Z'], ['tree', 380, 60, 40], ['label', 250, 210, 'New: brick courtyard']]
    },
    {
      id: 'lake-jeanette-rain-garden', title: 'Rain garden and dry creek', types: ['drainage', 'planting'], area: 'Lake Jeanette', zip: '27455',
      finished: 'May 2025', weeks: 2, range: '$9,000–$12,000', size: '210 sq ft rain garden, 60 ft dry creek',
      summary: 'Two downspouts emptied into the same low corner of the backyard. Now they run down a river-rock creek into a planted rain garden that drains within a day.',
      scope: ['Downspouts tied into buried 4-inch lines', 'Dry creek bed of river rock and boulders', 'Rain garden dug 8 inches deep with amended soil', 'Native plants that take wet feet and summer drought'],
      plants: ['Swamp milkweed', 'Switchgrass', 'Joe Pye weed', 'Inkberry holly'],
      quote: { text: 'After the first big storm we stood at the window and watched it work. No more mud in the corner.', by: 'The Revels family' },
      before: [['lawn', 'M0 70H400V280H0Z'], ['house', 30, 8, 220, 62], ['drain', 'M60 70v20'], ['drain', 'M220 70v20'], ['water', 'M260 190q40-30 90-10t20 60q-40 20-90 0t-20-50Z'], ['bare', 'M60 90q80 40 200 100l-10 14Q130 150 50 100Z'], ['tree', 360, 60, 36], ['label', 200, 270, 'Existing: standing water after rain']],
      after: [['lawn', 'M0 70H400V280H0Z'], ['house', 30, 8, 220, 62], ['pipe', 'M60 70v24q0 20 30 30'], ['pipe', 'M220 70v20q0 20-20 34'], ['creek', 'M90 124Q150 150 200 124T300 200'], ['bed', 'M262 176q46-34 100-10t18 70q-50 26-100 4t-18-64Z'], ['grass', 290, 196, 12], ['grass', 352, 226, 12], ['peren', 318, 186, 10], ['peren', 334, 214, 10], ['peren', 300, 226, 9], ['shrub', 366, 186, 11], ['tree', 360, 60, 36], ['label', 200, 270, 'New: creek feeds a planted rain garden']]
    },
    {
      id: 'irving-park-border', title: 'Four-season mixed border', types: ['planting'], area: 'Irving Park', zip: '27408',
      finished: 'November 2024', weeks: 2, range: '$11,000–$15,000', size: '140 ft of border, 9 ft deep',
      summary: 'A long fence line with three lonely shrubs is now a layered border: evergreens for winter, a redbud for spring, and perennials and grasses from June to frost.',
      scope: ['Sod cut out and the border shaped with a steel edge', 'Soil amended with leaf compost', 'Layered planting of 120 plants, tall at the back', 'Three inches of double-shredded hardwood mulch'],
      plants: ['Eastern redbud', 'Arborvitae', 'Oakleaf hydrangea', 'Coneflower', 'Little bluestem'],
      quote: { text: 'Something is always happening out there. In February it is the hellebores; in October the grasses glow.', by: 'The Pryors' },
      before: [['lawn', 'M0 0H400V200H0Z'], ['fence', 'M8 12H392'], ['shrub', 80, 30, 14], ['shrub', 210, 30, 14], ['shrub', 330, 30, 14], ['house', 60, 200, 280, 80], ['label', 200, 120, 'Existing: open lawn to the fence']],
      after: [['lawn', 'M0 0H400V200H0Z'], ['fence', 'M8 12H392'], ['bed', 'M8 12H392V60Q330 100 260 76T120 90 8 70Z'], ['tree', 200, 40, 30], ['ever', 40, 34, 18], ['ever', 360, 34, 18], ['shrub', 100, 40, 15], ['shrub', 300, 42, 15], ['peren', 140, 66, 10], ['peren', 160, 76, 9], ['peren', 250, 70, 10], ['peren', 340, 70, 9], ['grass', 80, 70, 10], ['grass', 280, 80, 10], ['grass', 120, 78, 9], ['house', 60, 200, 280, 80], ['label', 200, 140, 'New: layered border, 120 plants']]
    },
    {
      id: 'sunset-hills-front-walk', title: 'Bluestone walk and front steps', types: ['walls'], area: 'Sunset Hills', zip: '27403',
      finished: 'April 2025', weeks: 3, range: '$14,000–$19,000', size: '58 ft of walk, 4 steps, 2 planter walls',
      summary: 'The straight concrete walk had heaved and cracked. A wider bluestone walk now curves up the slope with real steps and two low planter walls.',
      scope: ['Old walk removed and the slope regraded', 'Thermal bluestone walk, 5 feet wide', 'Four steps with fieldstone cheek walls', 'Planters of boxwood, liriope and spring bulbs'],
      plants: ['Boxwood', 'Variegated liriope', 'Daffodils', 'Japanese pieris'],
      quote: { text: 'Our neighbors stop to ask who did it. The steps are easier on my knees, too.', by: 'The Tisdales' },
      before: [['house', 60, 8, 280, 90], ['lawn', 'M0 98H400V250H0Z'], ['paver', 'M188 98h24v152h-24Z'], ['bare', 'M180 150h40v14h-40Z'], ['shrub', 90, 110, 13], ['shrub', 310, 110, 13], ['drive', 'M0 250H400V280H0Z'], ['label', 120, 200, 'Existing: cracked walk']],
      after: [['house', 60, 8, 280, 90], ['lawn', 'M0 98H400V250H0Z'], ['bed', 'M60 98h110v26H60ZM230 98h110v26H230Z'], ['bluestone', 'M170 98h60v40q0 30 40 50t20 62h-60q10-30-20-48t-40-62Z'], ['steps', 212, 196, 60, 30, 4], ['wall', 'M150 140Q150 180 200 196'], ['wall', 'M276 160Q300 180 290 200'], ['bed', 'M120 130q30 6 30 10-6 40 40 56-30 4-70-20Z'], ['shrub', 80, 110, 10], ['shrub', 104, 110, 10], ['shrub', 296, 110, 10], ['shrub', 320, 110, 10], ['peren', 140, 160, 8], ['peren', 154, 178, 8], ['drive', 'M0 250H400V280H0Z'], ['label', 100, 220, 'New: curved walk and steps']]
    },
    {
      id: 'summerfield-french-drain', title: 'French drain and regrade', types: ['drainage', 'lawn'], area: 'Summerfield', zip: '27358',
      finished: 'August 2025', weeks: 1, range: '$6,500–$8,500', size: '110 ft of French drain, 2 pop-up emitters',
      summary: 'Water ran toward the crawlspace every time it rained. We regraded the side yard, laid a French drain to daylight and seeded the disturbed lawn.',
      scope: ['Side yard regraded away from the foundation', 'Perforated pipe in washed stone, wrapped in fabric', 'Downspouts connected to solid lines and pop-up emitters', 'Disturbed lawn seeded and strawed'],
      plants: ['Tall fescue blend', 'Pine straw cover'],
      quote: { text: 'The crawlspace has been dry since August. They walked me through every step before digging.', by: 'The Fentresses' },
      before: [['lawn', 'M0 0H400V280H0Z'], ['house', 120, 60, 200, 120], ['water', 'M100 190q30-12 70 0t60 0 60 0 40 4v20q-60 8-120 0t-110-4Z'], ['water', 'M90 80q10 30 8 70l-20 4q-6-40 2-74Z'], ['drain', 'M120 180v20'], ['drain', 'M320 180v20'], ['bare', 'M40 230h120v24H40Z'], ['label', 200, 262, 'Existing: water at the foundation']],
      after: [['lawn', 'M0 0H400V280H0Z'], ['house', 120, 60, 200, 120], ['straw', 'M90 186h250v30H90Z'], ['creek', 'M100 200H340'], ['pipe', 'M340 200q40 10 40 60'], ['pipe', 'M120 180v10'], ['pipe', 'M100 200Q60 190 40 250'], ['head', 40, 252], ['head', 380, 262], ['label', 210, 245, 'New: French drain to daylight']]
    },
    {
      id: 'oak-ridge-lighting', title: 'Path and uplighting on a wooded lot', types: ['lighting'], area: 'Oak Ridge', zip: '27310',
      finished: 'December 2024', weeks: 1, range: '$5,800–$7,400', size: '18 brass fixtures, 2 zones',
      summary: 'A long gravel path through the oaks was pitch dark by five in winter. Low-voltage brass path lights and three uplights make the walk safe and the trees glow.',
      scope: ['Two-zone transformer with an astronomical timer', 'Twelve path lights and six uplights, solid brass', 'Wire buried 6 inches and mapped for the owners', 'Night-time aiming visit after install'],
      plants: ['Existing white and willow oaks', 'Native azaleas along the path'],
      quote: { text: 'Coming home in December used to mean a flashlight. Now it is my favorite part of the day.', by: 'The Sizemores' },
      before: [['lawn', 'M0 0H400V280H0Z'], ['house', 250, 20, 130, 90], ['gravel', 'M260 110q-40 60-120 80T20 270h-26q40-60 120-84t118-76Z'], ['tree', 80, 70, 44], ['tree', 180, 110, 34], ['tree', 330, 200, 42], ['shrub', 120, 230, 12], ['label', 290, 268, 'Existing: unlit path']],
      after: [['lawn', 'M0 0H400V280H0Z'], ['house', 250, 20, 130, 90], ['gravel', 'M260 110q-40 60-120 80T20 270h-26q40-60 120-84t118-76Z'], ['tree', 80, 70, 44], ['tree', 180, 110, 34], ['tree', 330, 200, 42], ['shrub', 120, 230, 12], ['light', 250, 140], ['light', 214, 166], ['light', 174, 188], ['light', 130, 204], ['light', 90, 220], ['light', 52, 244], ['light', 278, 124], ['light', 240, 112], ['light', 196, 150], ['light', 104, 70], ['light', 160, 118], ['light', 306, 196], ['label', 290, 268, 'New: 18 low-voltage fixtures']]
    },
    {
      id: 'westerwood-pollinator', title: 'Pollinator meadow from a front lawn', types: ['planting', 'lawn'], area: 'Westerwood', zip: '27403',
      finished: 'June 2025', weeks: 2, range: '$7,500–$10,000', size: '1,100 sq ft of meadow planting',
      summary: 'The owners were tired of mowing a sunny front lawn. Most of it is now a native meadow with a mown path, a bench and a strip of lawn kept along the sidewalk.',
      scope: ['Lawn smothered and the soil loosened', 'Plugs of native grasses and wildflowers, 900 in all', 'A mown path and a cedar bench', 'Two years of weeding visits in the plan'],
      plants: ['Black-eyed Susan', 'Butterfly weed', 'Little bluestem', 'Mountain mint', 'Aromatic aster'],
      quote: { text: 'Bees, finches, and kids from up the street on the bench. Best thing we have done to the house.', by: 'The Lacewells' },
      before: [['house', 80, 8, 240, 80], ['lawn', 'M0 88H400V250H0Z'], ['paver', 'M190 88h20v162h-20Z'], ['shrub', 100, 100, 11], ['shrub', 300, 100, 11], ['drive', 'M0 250H400V280H0Z'], ['label', 110, 180, 'Existing: all lawn']],
      after: [['house', 80, 8, 240, 80], ['meadow', 'M0 88H400V230H0Z'], ['lawn', 'M0 230H400V250H0Z'], ['paver', 'M190 88h20v162h-20Z'], ['lawn', 'M210 160q60-20 100 0t70 30v14q-40-30-70-30t-100 8Z'], ['paver', 'M330 168h24v10h-24Z'], ['grass', 60, 130, 11], ['grass', 140, 200, 11], ['peren', 100, 160, 12], ['peren', 40, 200, 11], ['peren', 260, 120, 12], ['peren', 350, 128, 11], ['grass', 300, 214, 11], ['shrub', 100, 100, 11], ['shrub', 300, 100, 11], ['drive', 'M0 250H400V280H0Z'], ['label', 110, 240, 'New: meadow and mown path']]
    },
    {
      id: 'guilford-college-wall', title: 'Fieldstone seat wall and terraced beds', types: ['walls', 'planting'], area: 'Guilford College', zip: '27410',
      finished: 'February 2025', weeks: 3, range: '$16,000–$21,000', size: '64 ft of dry-laid wall, two terraces',
      summary: 'An eroding bank behind the house is now two terraces held by dry-laid fieldstone, with steps between them and a seat wall at the top for evening sun.',
      scope: ['Bank cut back and drainage stone behind each wall', 'Dry-laid fieldstone walls, 24 and 18 inches tall', 'Stone steps linking the terraces', 'Terraces planted with shrubs and groundcover'],
      plants: ['Abelia', 'Creeping phlox', 'Dwarf fothergilla', 'Carex'],
      quote: { text: 'The bank used to wash onto the patio every storm. Now we sit up there with coffee.', by: 'The Pinckneys' },
      before: [['house', 40, 200, 320, 72], ['paver', 'M40 160h320v40H40Z'], ['bare', 'M0 0H400V160H0Z'], ['lawn', 'M0 0H400V60H0Z'], ['water', 'M60 150q60-10 120 0v8H60Z'], ['tree', 340, 30, 34], ['label', 200, 110, 'Existing: eroding bank']],
      after: [['house', 40, 200, 320, 72], ['paver', 'M40 160h320v40H40Z'], ['lawn', 'M0 0H400V56H0Z'], ['bed', 'M0 56H400V100H0Z'], ['bed', 'M0 108H400V152H0Z'], ['wall', 'M0 104H180M220 104H400'], ['wall', 'M0 154H180M220 154H400'], ['wall', 'M40 52H360'], ['steps', 182, 100, 36, 58, 4], ['shrub', 60, 78, 12], ['shrub', 130, 80, 12], ['shrub', 270, 78, 12], ['shrub', 340, 80, 12], ['peren', 80, 130, 9], ['peren', 140, 130, 9], ['peren', 260, 130, 9], ['peren', 320, 130, 9], ['grass', 30, 130, 8], ['grass', 370, 130, 8], ['tree', 340, 26, 30], ['label', 236, 36, 'New: two terraces, seat wall']]
    },
    {
      id: 'starmount-lawn-renovation', title: 'Lawn renovation with irrigation', types: ['lawn'], area: 'Starmount', zip: '27407',
      finished: 'October 2025', weeks: 2, range: '$9,500–$12,500', size: '7,800 sq ft of lawn, 6 irrigation zones',
      summary: 'Patchy lawn, wiregrass and a sprinkler system that only watered the street. We started over: killed and graded, put in new irrigation and seeded in the fall window.',
      scope: ['Weeds and wiregrass killed, lawn scalped and graded', 'Six-zone irrigation with matched rotors and a smart controller', 'Core aeration and a tall fescue blend', 'Three follow-up mows and a fertilizer round included'],
      plants: ['Three-way tall fescue blend'],
      quote: { text: 'The best lawn on the street, and the water bill went down. Lonzo still mows it every Friday.', by: 'The Overcashes' },
      before: [['house', 100, 8, 200, 80], ['bare', 'M0 88H400V250H0Z'], ['lawn', 'M20 100h120v60H20ZM230 120h140v90H230ZM60 190h120v50H60Z'], ['drive', 'M300 88h60v162h-60Z'], ['drive', 'M0 250H400V280H0Z'], ['head', 20, 248], ['head', 200, 248], ['label', 120, 180, 'Existing: patchy, weedy lawn']],
      after: [['house', 100, 8, 200, 80], ['lawn', 'M0 88H300V250H0Z'], ['lawn', 'M360 88h40v162h-40Z'], ['drive', 'M300 88h60v162h-60Z'], ['drive', 'M0 250H400V280H0Z'], ['pipe', 'M10 96H290M10 170H290M10 244H290M150 96V244'], ['head', 10, 96], ['head', 150, 96], ['head', 290, 96], ['head', 10, 170], ['head', 150, 170], ['head', 290, 170], ['head', 10, 244], ['head', 150, 244], ['head', 290, 244], ['label', 220, 210, 'New: seeded lawn, 6 zones']]
    },
    {
      id: 'adams-farm-patio', title: 'Paver patio with low-voltage lighting', types: ['patio', 'lighting'], area: 'Adams Farm', zip: '27407',
      finished: 'September 2024', weeks: 2, range: '$15,000–$19,500', size: '450 sq ft of pavers, 10 fixtures',
      summary: 'A rotting deck came down and a paver patio went in at grade, with a grill pad, a planting bed to screen the neighbors and lights for evenings outside.',
      scope: ['Deck removed and the footings pulled', 'Tumbled concrete pavers in a running bond with a soldier border', 'Grill pad and a screening bed of evergreens', 'Ten path and wall lights on a timer'],
      plants: ['Nellie R. Stevens holly', 'Loropetalum', 'Autumn fern'],
      quote: { text: 'Fast, tidy and exactly the price on the estimate. They even swept the street.', by: 'The Faircloths' },
      before: [['lawn', 'M0 90H400V280H0Z'], ['house', 30, 8, 340, 82], ['paver', 'M120 90h160v70H120Z'], ['bare', 'M110 160h180v20H110Z'], ['fence', 'M392 90V272'], ['label', 200, 230, 'Existing: rotting deck']],
      after: [['lawn', 'M0 90H400V280H0Z'], ['house', 30, 8, 340, 82], ['paver', 'M100 90h200v96H100Z'], ['paver', 'M300 120h40v40h-40Z'], ['bed', 'M352 90h40v182h-40Z'], ['ever', 372, 120, 14], ['ever', 372, 160, 14], ['ever', 372, 200, 14], ['shrub', 372, 240, 12], ['bed', 'M100 186h200v16H100Z'], ['peren', 130, 194, 7], ['peren', 200, 194, 7], ['peren', 270, 194, 7], ['light', 100, 186], ['light', 150, 202], ['light', 250, 202], ['light', 300, 186], ['light', 340, 160], ['light', 100, 100], ['label', 200, 240, 'New: patio, grill pad, lights']]
    }
  ];

  /* ------------------------------------------------------------------
   * 2. Helpers
   * ------------------------------------------------------------------ */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));
  const params = new URLSearchParams(window.location.search);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  // A US phone number with its punctuation stripped: 10 digits, with an optional leading 1 or +1.
  const US_PHONE = /^(\+?1)?[2-9]\d{2}[2-9]\d{6}$/;

  // localStorage, or an in-memory stand-in when the browser blocks it (a sandboxed iframe, strict
  // privacy settings): saved state then lasts for this page view instead of the feature doing nothing.
  const safeStorage = (function () {
    let local = null;
    try { local = window.localStorage; local.getItem('_'); } catch (e) { local = null; /* blocked */ }
    // A save that fails (storage full) stays in memory, and memory is read first, so the change isn't lost.
    const memory = Object.create(null);
    return {
      getItem: (key) => {
        if (key in memory) return memory[key];
        try { return local ? local.getItem(key) : null; } catch (e) { return null; }
      },
      setItem: (key, value) => {
        if (local) {
          try { local.setItem(key, String(value)); delete memory[key]; return; } catch (e) { /* full */ }
        }
        memory[key] = String(value);
      },
      removeItem: (key) => {
        delete memory[key];
        if (local) { try { local.removeItem(key); } catch (e) { /* blocked */ } }
      }
    };
  })();
  const store = {
    get(key) { try { const raw = safeStorage.getItem(key); return raw === null ? null : JSON.parse(raw); } catch (e) { return null; } },
    set(key, value) { try { safeStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* full or blocked */ } },
    remove(key) { try { safeStorage.removeItem(key); } catch (e) { /* blocked */ } }
  };

  // Values from the URL or storage must be the data's own keys, so ?type=constructor matches nothing.
  const hasOwn = (obj, key) => typeof key === 'string' && Object.prototype.hasOwnProperty.call(obj, key);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : (many || one + 's'));
  const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
  const num = (n) => Math.round(n).toLocaleString('en-US');

  function toMin(hhmm) { const p = hhmm.split(':'); return +p[0] * 60 + +p[1]; }
  // Minutes after midnight to 12-hour clock times: "7am", "5:30pm", "noon".
  function clock(min) {
    const h = Math.floor(min / 60) % 24, m = min % 60;
    if (h === 12 && !m) return 'noon';
    return (h % 12 || 12) + (m ? ':' + String(m).padStart(2, '0') : '') + (h < 12 ? 'am' : 'pm');
  }

  const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const DAY_PLURAL = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
  const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTH_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  // Calendar dates are "YYYY-MM-DD" keys, worked out in UTC so clock changes never shift a day.
  const keyOf = (y, m, d) => y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  function dateOfKey(key) { const p = key.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2], 12)); }
  const keyOfDate = (d) => keyOf(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  function addDays(key, n) { const d = dateOfKey(key); d.setUTCDate(d.getUTCDate() + n); return keyOfDate(d); }
  const weekday = (key) => dateOfKey(key).getUTCDay();
  // A real calendar date in YYYY-MM-DD form (rejects 2026-02-30).
  function validKey(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const p = s.split('-');
    return +p[1] >= 1 && +p[1] <= 12 && keyOfDate(dateOfKey(s)) === s;
  }
  const shortDate = (key) => { const d = dateOfKey(key); return DAY[d.getUTCDay()] + ', ' + MONTH[d.getUTCMonth()] + ' ' + d.getUTCDate(); };
  const longDate = (key) => { const d = dateOfKey(key); return DAY_LONG[d.getUTCDay()] + ', ' + MONTH_LONG[d.getUTCMonth()] + ' ' + d.getUTCDate(); };
  const fullDate = (key) => longDate(key) + ', ' + key.slice(0, 4);

  // Wall-clock time in Greensboro (TIME_ZONE), whatever the visitor's own time zone is.
  const tzParts = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  function partsAt(date) {
    const o = {};
    tzParts.formatToParts(date).forEach((p) => { o[p.type] = p.value; });
    return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour % 24, min: +o.minute };
  }
  // ?now=2027-03-15T10:30 previews the site at an Eastern date and time (seasons, hours, start dates).
  const NOW = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/.exec(params.get('now') || '');
  function nowLocal() {
    if (NOW && validKey(NOW[1]) && +NOW[2] < 24 && +NOW[3] < 60) {
      return { key: NOW[1], day: weekday(NOW[1]), mins: +NOW[2] * 60 + +NOW[3] };
    }
    const p = partsAt(new Date());
    const k = keyOf(p.y, p.m, p.d);
    return { key: k, day: weekday(k), mins: p.h * 60 + p.min };
  }
  const today = nowLocal();

  // The days the office and crews are closed in a year, as { "YYYY-MM-DD": name }. Holidays on a weekend are
  // also taken on the Friday before (Saturday) or the Monday after (Sunday); a Saturday holiday stays closed too,
  // since the office opens on Saturdays. Christmas Eve is only taken on a weekday.
  const closedCache = Object.create(null);
  function closedDays(y) {
    if (closedCache[y]) return closedCache[y];
    const out = Object.create(null);
    const on = (id) => CLOSED_HOLIDAYS.indexOf(id) !== -1;
    const put = (k, name) => { out[k] = out[k] ? out[k] + ' and ' + name : name; };
    const nthWeekday = (month, dow, n) => { let k = keyOf(y, month, 1); while (weekday(k) !== dow) k = addDays(k, 1); return addDays(k, (n - 1) * 7); };
    const lastMonday = (month) => { let k = addDays(keyOf(y, month + 1, 1), -1); while (weekday(k) !== 1) k = addDays(k, -1); return k; };
    const fixed = (month, day, name) => {
      const k = keyOf(y, month, day), d = weekday(k);
      if (d === 6) { put(addDays(k, -1), name + ' (observed)'); put(k, name); }
      else if (d === 0) put(addDays(k, 1), name + ' (observed)');
      else put(k, name);
    };
    if (on('new-year')) fixed(1, 1, "New Year's Day");
    if (on('memorial')) put(lastMonday(5), 'Memorial Day');
    if (on('independence')) fixed(7, 4, 'Independence Day');
    if (on('labor')) put(nthWeekday(9, 1, 1), 'Labor Day');
    if (on('thanksgiving')) put(nthWeekday(11, 4, 4), 'Thanksgiving');
    if (on('thanksgiving-friday')) put(addDays(nthWeekday(11, 4, 4), 1), 'Day after Thanksgiving');
    if (on('christmas-eve')) { const k = keyOf(y, 12, 24); if (weekday(k) !== 0 && weekday(k) !== 6) put(k, 'Christmas Eve'); }
    if (on('christmas')) fixed(12, 25, 'Christmas Day');
    // New Year's Day on a Saturday is taken on December 31 of the year before.
    if (on('new-year') && weekday(keyOf(y + 1, 1, 1)) === 6) put(keyOf(y, 12, 31), "New Year's Day (observed)");
    EXTRA_CLOSED.forEach((x) => { if (validKey(x.date) && x.date.slice(0, 4) === String(y)) put(x.date, x.label); });
    closedCache[y] = out;
    return out;
  }
  function closedReason(key) {
    const c = closedDays(+key.slice(0, 4));
    return hasOwn(c, key) ? c[key] : null;
  }
  // Office hours for a date as [openMin, closeMin], or null when closed.
  function hoursOn(key) {
    const h = HOURS[weekday(key)];
    if (!h || closedReason(key)) return null;
    return [toMin(h[0]), toMin(h[1])];
  }
  // A business day: Monday to Friday and not a closed day.
  const isBusinessDay = (key) => weekday(key) >= 1 && weekday(key) <= 5 && !closedReason(key);
  function nextBusinessDay(key) { let k = addDays(key, 1); while (!isBusinessDay(k)) k = addDays(k, 1); return k; }

  // The year of the next time month m (1–12) comes round, counting this month.
  function yearOfNext(m) { const y = +today.key.slice(0, 4); return m >= +today.key.slice(5, 7) ? y : y + 1; }
  const fillYears = (s) => s.replace(/\{y:(\d{1,2})\}/g, (all, m) => String(yearOfNext(+m)));

  function setError(form, name, msg) {
    const el = $('[data-error="' + name + '"]', form);
    if (el) el.textContent = msg || '';
    $$('[name="' + name + '"]', form).forEach((input) => {
      if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    });
    return !msg;
  }
  function focusFirstError(form) {
    const bad = $('[aria-invalid="true"]', form);
    if (bad) bad.focus();
  }
  // A short reference like BL-7K2Q for requests (no 0/O or 1/I).
  function reference(prefix) {
    const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    let s = '';
    for (let i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return prefix + s;
  }
  const firstName = (name) => name.trim().split(/\s+/)[0];

  /* ------------------------------------------------------------------
   * 3. Header
   * ------------------------------------------------------------------ */
  const header = $('#site-header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const menuBtn = $('#menu-toggle'), menu = $('#mobile-menu');
  function setMenu(open) {
    // The menu sits right under the header, whatever height the header has.
    if (open) menu.style.top = Math.max(0, header.getBoundingClientRect().bottom) + 'px';
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    $('[data-icon-open]', menuBtn).classList.toggle('hidden', open);
    $('[data-icon-close]', menuBtn).classList.toggle('hidden', !open);
    document.body.classList.toggle('menu-is-open', open);
  }
  menuBtn.addEventListener('click', () => setMenu(menu.hidden));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); }
  });
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  window.matchMedia('(min-width: 1280px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  /* ------------------------------------------------------------------
   * 4. Reveal — everything above the fold edge is revealed on scroll too,
   *    so fast jumps (End key, anchors) never leave content hidden.
   * ------------------------------------------------------------------ */
  function watchReveal(els) {
    const show = (el) => el.classList.add('is-visible');
    if (reduceMotion || !('IntersectionObserver' in window)) { els.forEach(show); return; }
    els.forEach((el, i) => { el.style.transitionDelay = Math.min(i % 4, 3) * 70 + 'ms'; revealIO.observe(el); });
  }
  const revealIO = ('IntersectionObserver' in window) ? new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-visible'); revealIO.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 }) : null;
  watchReveal($$('.reveal'));
  if (!reduceMotion && revealIO) {
    let queued = false;
    const revealAbove = () => {
      queued = false;
      const limit = window.innerHeight * 0.92;
      $$('.reveal:not(.is-visible)').forEach((el) => {
        if (el.getBoundingClientRect().top < limit) { el.classList.add('is-visible'); revealIO.unobserve(el); }
      });
    };
    window.addEventListener('scroll', () => {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(revealAbove);
    }, { passive: true });
    if (window.location.hash) window.addEventListener('load', revealAbove);
  }

  /* ------------------------------------------------------------------
   * 5. Open now — [data-status] badges, the hours table and upcoming closures
   * ------------------------------------------------------------------ */
  // When the office next opens after `from` (a date key and minutes), as text: "at 7am today", "Monday at 7am".
  function nextOpening(fromKey, fromMins) {
    for (let i = 0; i < 21; i++) {
      const k = addDays(fromKey, i), h = hoursOn(k);
      if (!h) continue;
      if (i === 0 && fromMins >= h[0]) continue;
      const when = i === 0 ? 'today' : i === 1 ? 'tomorrow' : DAY_LONG[weekday(k)];
      return (i === 0 ? 'at ' + clock(h[0]) + ' today' : when + ' at ' + clock(h[0]));
    }
    return 'soon';
  }
  function officeStatus() {
    const h = hoursOn(today.key);
    if (h && today.mins >= h[0] && today.mins < h[1]) {
      return { open: true, text: 'Office open until ' + clock(h[1]) + ' today' };
    }
    const reason = closedReason(today.key);
    const opens = nextOpening(today.key, today.mins);
    return { open: false, text: (reason ? 'Closed for ' + reason + ' · ' : 'Office closed · ') + 'opens ' + opens };
  }
  (function () {
    const s = officeStatus();
    $$('[data-status]').forEach((el) => {
      el.setAttribute('data-state', s.open ? 'open' : 'closed');
      const t = $('[data-status-text]', el);
      if (t) t.textContent = s.text;
    });
    // Hours table: today's row marked.
    $$('[data-hours-day]').forEach((row) => {
      if (+row.getAttribute('data-hours-day') === today.day) {
        row.classList.add('bg-sage-soft', 'font-semibold');
        const tag = $('[data-today-tag]', row);
        if (tag) tag.hidden = false;
      }
    });
    // Upcoming closures: the next four closed days from today.
    const list = $('[data-closures]');
    if (list) {
      const items = [];
      for (let i = 0; i < 400 && items.length < 4; i++) {
        const k = addDays(today.key, i), why = closedReason(k);
        if (why) items.push('<li class="flex items-baseline justify-between gap-4 border-b border-line py-2.5 last:border-0"><span class="font-semibold">' + esc(why) + '</span><span class="shrink-0 text-bark">' + esc(shortDate(k)) + (k.slice(0, 4) !== today.key.slice(0, 4) ? ', ' + k.slice(0, 4) : '') + '</span></li>');
      }
      list.innerHTML = items.join('');
    }
  })();

  /* ------------------------------------------------------------------
   * 6. Seasons — [data-season] blocks get the current season's text and art
   * ------------------------------------------------------------------ */
  // Small drawings for each season (64 × 64), in the brand colors.
  const SEASON_ART = {
    prespring: '<path d="M14 54 46 14" stroke="var(--color-bark)" stroke-width="4" stroke-linecap="round"/><path d="m40 10 14 14M44 6l14 14M36 14l14 14" stroke="var(--color-loam)" stroke-width="3" stroke-linecap="round"/><path d="M12 58c0-8 4-14 10-16" stroke="var(--color-moss)" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M22 42c-6-2-8-8-6-12 5 1 8 6 6 12Z" fill="var(--color-marigold)"/>',
    growing: '<path d="M4 50h56v8H4Z" fill="var(--color-sage)"/><path d="M8 50h12v8H8ZM32 50h12v8H32Z" fill="var(--color-moss)"/><rect x="18" y="28" width="30" height="16" rx="4" fill="var(--color-clay)"/><path d="M48 32h8l-4-16" stroke="var(--color-loam)" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="24" cy="46" r="5" fill="var(--color-loam)"/><circle cx="44" cy="46" r="5" fill="var(--color-loam)"/><circle cx="14" cy="14" r="7" fill="var(--color-marigold)"/>',
    summer: '<circle cx="46" cy="16" r="9" fill="var(--color-marigold)"/><path d="M46 2v4M46 26v4M32 16h4M56 16h4" stroke="var(--color-marigold)" stroke-width="3" stroke-linecap="round"/><path d="M20 56V40" stroke="var(--color-loam)" stroke-width="4"/><path d="M14 56h12" stroke="var(--color-loam)" stroke-width="4" stroke-linecap="round"/><path d="M20 38C8 34 4 26 4 18M20 38c12-4 16-12 16-20M20 38V14" stroke="var(--color-water)" stroke-width="2.5" stroke-dasharray="3 4" fill="none" stroke-linecap="round"/>',
    aeration: '<path d="M4 34h56v24H4Z" fill="var(--color-clay-soft)"/><path d="M4 34h56" stroke="var(--color-moss)" stroke-width="4"/><g fill="var(--color-bark)"><rect x="10" y="24" width="6" height="12" rx="3"/><rect x="26" y="20" width="6" height="12" rx="3"/><rect x="42" y="24" width="6" height="12" rx="3"/></g><g fill="var(--color-loam)"><rect x="12" y="38" width="4" height="12" rx="2"/><rect x="28" y="38" width="4" height="14" rx="2"/><rect x="44" y="38" width="4" height="10" rx="2"/></g><path d="M18 12l2 4M36 8l-2 4M50 12l2 3" stroke="var(--color-moss)" stroke-width="3" stroke-linecap="round"/>',
    leaves: '<path d="M8 58q24-16 48 0Z" fill="var(--color-clay)"/><path d="M14 22c10-10 22-6 22 6-10 8-20 6-22-6Z" fill="var(--color-marigold)"/><path d="M14 22 36 28" stroke="var(--color-loam)" stroke-width="1.5"/><path d="M40 8c8 0 14 8 10 16-8 0-14-8-10-16Z" fill="var(--color-clay)"/><path d="M40 8l10 16" stroke="var(--color-loam)" stroke-width="1.5"/><path d="M24 40c6-6 14-4 14 4-6 6-14 4-14-4Z" fill="var(--color-bark)"/>',
    dormant: '<path d="M32 60V30M32 40 18 24M32 34l14-16M18 24l-6-4M18 24v-8M46 18l6-6M46 18l2 8" stroke="var(--color-loam)" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M8 60h48" stroke="var(--color-bark)" stroke-width="3" stroke-linecap="round"/><path d="m48 40 10 10M58 40 48 50" stroke="var(--color-clay)" stroke-width="3.5" stroke-linecap="round"/><circle cx="46" cy="38" r="3" fill="none" stroke="var(--color-clay)" stroke-width="2"/><circle cx="46" cy="52" r="3" fill="none" stroke="var(--color-clay)" stroke-width="2"/>'
  };
  function seasonIndex(key) {
    const md = key.slice(5);
    let idx = SEASONS.length - 1; // before the first start: still the last season of the year before
    SEASONS.forEach((s, i) => { if (md >= s.start) idx = i; });
    return idx;
  }
  (function () {
    const blocks = $$('[data-season]');
    if (!blocks.length) return;
    const i = seasonIndex(today.key);
    const s = SEASONS[i], next = SEASONS[(i + 1) % SEASONS.length];
    const nextStart = (function () {
      const y = +today.key.slice(0, 4);
      let k = y + '-' + next.start;
      if (k <= today.key) k = (y + 1) + '-' + next.start;
      return k;
    })();
    blocks.forEach((root) => {
      const set = (sel, text) => $$(sel, root).forEach((el) => { el.textContent = text; });
      set('[data-season-name]', s.name);
      set('[data-season-months]', s.months);
      set('[data-season-now]', s.now);
      set('[data-season-booking]', fillYears(s.booking));
      set('[data-season-next]', next.name);
      set('[data-season-next-date]', MONTH_LONG[+nextStart.slice(5, 7) - 1] + ' ' + (+nextStart.slice(8)));
      $$('[data-season-art]', root).forEach((el) => { el.innerHTML = SEASON_ART[s.id]; });
      $$('[data-season-next-art]', root).forEach((el) => { el.innerHTML = SEASON_ART[next.id]; });
      const tasks = $('[data-season-tasks]', root);
      if (tasks) tasks.innerHTML = s.tasks.map((t) => '<li class="flex gap-3"><svg viewBox="0 0 20 20" class="mt-1 size-4 shrink-0 text-marigold" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m4 10 4 4 8-9"/></svg><span>' + esc(t) + '</span></li>').join('');
      const cta = $('[data-season-cta]', root);
      if (cta) { cta.textContent = s.cta.label; cta.setAttribute('href', s.cta.href); }
    });
  })();

  /* ------------------------------------------------------------------
   * 7. Lawn plans — [data-plan-form]: turf area, frequency and add-ons -> prices
   * ------------------------------------------------------------------ */
  const tierFor = (lot) => LOT_TIERS.find((t) => lot <= t.max) || LOT_TIERS[LOT_TIERS.length - 1];
  function cleanLot(v) {
    const n = Math.round(Number(v) / LOT_STEP) * LOT_STEP;
    if (!isFinite(n) || n <= 0) return null;
    return Math.min(LOT_MAX, Math.max(LOT_MIN, n));
  }
  // Prices for a plan: { perVisit, visits, mowing, lines: [{ name, amount }], year, month }.
  function planPrice(plan) {
    const tier = tierFor(plan.lot);
    const visits = VISITS[plan.freq].reduce((a, b) => a + b, 0);
    let perVisit = tier[plan.freq];
    plan.add.forEach((id) => { if (ADDONS[id].perVisit) perVisit += ADDONS[id].perVisit; });
    const mowing = perVisit * visits;
    const lines = [{ name: FREQUENCIES[plan.freq] + ' mowing, ' + plural(visits, 'visit') + ' at ' + money(perVisit), amount: mowing }];
    plan.add.forEach((id) => {
      const a = ADDONS[id];
      if (a.tier) lines.push({ name: a.name + (a.count > 1 ? ', ' + a.count + ' × ' + money(tier[a.tier]) : ''), amount: tier[a.tier] * a.count });
    });
    const year = lines.reduce((s, l) => s + l.amount, 0);
    return { tier: tier, perVisit: perVisit, visits: visits, mowing: mowing, lines: lines, year: year, month: Math.round(year / PAYMENTS_PER_YEAR) };
  }
  // Which estimate lot size a turf area belongs to (a quarter acre is 10,890 sq ft).
  const lotSizeFor = (sqft) => (sqft < 10890 ? 'small' : sqft < 21780 ? 'medium' : sqft < 43560 ? 'large' : 'xl');

  function readPlan(form) {
    const lot = cleanLot(form.elements.lot.value) || LOT_DEFAULT;
    const freqEl = $('input[name="freq"]:checked', form);
    const freq = freqEl && hasOwn(FREQUENCIES, freqEl.value) ? freqEl.value : 'weekly';
    const add = $$('input[name="add"]:checked', form).map((c) => c.value).filter((v) => hasOwn(ADDONS, v));
    return { lot: lot, freq: freq, add: add };
  }
  function writePlan(form, plan) {
    form.elements.lot.value = String(plan.lot);
    $$('input[name="freq"]', form).forEach((r) => { r.checked = r.value === plan.freq; });
    $$('input[name="add"]', form).forEach((c) => { c.checked = plan.add.indexOf(c.value) !== -1; });
  }
  // A saved or linked plan, validated: { lot, freq, add } or null.
  function cleanPlan(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const lot = cleanLot(raw.lot);
    if (!lot) return null;
    const freq = hasOwn(FREQUENCIES, raw.freq) ? raw.freq : 'weekly';
    const add = Array.isArray(raw.add) ? raw.add.filter((v, i, arr) => hasOwn(ADDONS, v) && arr.indexOf(v) === i) : [];
    return { lot: lot, freq: freq, add: add };
  }

  (function () {
    const form = $('[data-plan-form]');
    if (!form) return;
    const lotInput = form.elements.lot;
    lotInput.min = String(LOT_MIN); lotInput.max = String(LOT_MAX); lotInput.step = String(LOT_STEP);

    const fromUrl = params.has('lot') || params.has('freq') || params.has('add')
      ? cleanPlan({ lot: params.get('lot') || LOT_DEFAULT, freq: params.get('freq'), add: (params.get('add') || '').split(',') })
      : null;
    const start = fromUrl || cleanPlan(store.get(STORE_PLAN)) || { lot: LOT_DEFAULT, freq: 'weekly', add: [] };
    writePlan(form, start);

    const lawn = $('[data-plan-lawn]');
    function render(save) {
      const plan = readPlan(form);
      const p = planPrice(plan);
      const set = (sel, text) => $$(sel).forEach((el) => { el.textContent = text; });
      set('[data-plan-lot-out]', num(plan.lot) + ' sq ft');
      set('[data-plan-acres]', 'about ' + (plan.lot / 43560).toFixed(2) + ' acre of lawn');
      lotInput.setAttribute('aria-valuetext', num(plan.lot) + ' square feet');
      set('[data-plan-visit]', money(p.perVisit));
      set('[data-plan-visits]', plural(p.visits, 'visit') + ' a year, March to November');
      set('[data-plan-month]', money(p.month));
      set('[data-plan-year]', money(p.year));
      set('[data-plan-freq]', FREQUENCIES[plan.freq].toLowerCase());
      const lines = $('[data-plan-lines]');
      if (lines) lines.innerHTML = p.lines.map((l) => '<li class="flex items-baseline justify-between gap-4 py-1.5"><span>' + esc(l.name) + '</span><span class="shrink-0 font-semibold tabular-nums">' + money(l.amount) + '</span></li>').join('');
      // Add-on prices for this lot size.
      $$('[data-addon-price]', form).forEach((el) => {
        const a = ADDONS[el.getAttribute('data-addon-price')];
        if (!a) return;
        el.textContent = a.perVisit ? '+' + money(a.perVisit) + ' a visit' : a.count > 1 ? money(p.tier[a.tier]) + ' a round, ' + plural(a.count, 'time') + ' a year' : money(p.tier[a.tier]) + ' a year';
      });
      $$('[data-freq-price]', form).forEach((el) => {
        const f = el.getAttribute('data-freq-price');
        if (hasOwn(FREQUENCIES, f)) el.textContent = money(p.tier[f]) + ' a visit';
      });
      // The lawn on the plan grows with the slider (by area, so the sides grow with the square root).
      if (lawn) {
        const r = Math.sqrt(plan.lot / LOT_MAX);
        const w = Math.max(70, 270 * r), h = Math.max(46, 140 * r);
        lawn.setAttribute('x', String(190 - w / 2)); lawn.setAttribute('y', String(260 - h));
        lawn.setAttribute('width', String(w)); lawn.setAttribute('height', String(h));
      }
      const link = $('[data-plan-link]');
      if (link) link.setAttribute('href', 'estimate.html?service=mowing&lot=' + lotSizeFor(plan.lot));
      renderCalendar(plan);
      if (save) {
        store.set(STORE_PLAN, plan);
        const q = new URLSearchParams();
        q.set('lot', String(plan.lot)); q.set('freq', plan.freq);
        if (plan.add.length) q.set('add', plan.add.join(','));
        try { window.history.replaceState(null, '', '?' + q.toString() + window.location.hash); } catch (e) { /* file:// in some browsers */ }
      }
    }
    form.addEventListener('input', () => render(true));
    form.addEventListener('change', () => render(true));
    form.addEventListener('submit', (e) => e.preventDefault());
    render(!!fromUrl);
    afterRestore(() => render(false));
  })();

  /* ------------------------------------------------------------------
   * 8. Plan calendar — [data-plan-calendar]: visits a month and add-on rounds, this month marked
   * ------------------------------------------------------------------ */
  function renderCalendar(plan) {
    const root = $('[data-plan-calendar]');
    if (!root) return;
    const thisMonth = +today.key.slice(5, 7);
    const most = Math.max.apply(null, VISITS.weekly);
    root.innerHTML = MONTH.map((m, i) => {
      const n = VISITS[plan.freq][i];
      const current = i + 1 === thisMonth;
      const marks = plan.add.filter((id) => ADDONS[id].months && ADDONS[id].months.indexOf(i + 1) !== -1)
        .map((id) => '<span class="block rounded-sm px-1 text-[11px] font-semibold leading-5 ' + (id === 'fert' ? 'bg-sage-soft text-moss-deep' : id === 'leaf' ? 'bg-clay-soft text-clay-deep' : 'bg-marigold-soft text-loam') + '">' + (id === 'fert' ? 'Feed' : id === 'leaf' ? 'Leaves' : 'Aerate') + '</span>').join('');
      return '<li class="flex min-w-0 flex-col items-stretch gap-1 rounded-lg p-1.5 text-center ' + (current ? 'bg-marigold-soft ring-2 ring-marigold' : '') + '"' + (current ? ' aria-current="date"' : '') + '>' +
        '<span class="flex h-28 items-end justify-center rounded bg-paper-deep/70 p-1" aria-hidden="true"><span class="w-full rounded-sm bg-moss" style="height:' + (n ? Math.round((n / most) * 100) : 0) + '%"></span></span>' +
        '<span class="font-display text-lg font-bold leading-none">' + m + '</span>' +
        '<span class="text-sm text-bark">' + (n ? plural(n, 'mow') : 'Rest') + '</span>' +
        '<span class="sr-only">' + MONTH_LONG[i] + (current ? ' (this month)' : '') + ': ' + (n ? plural(n, 'mowing visit') : 'no mowing') + (marks ? ', plus ' + plan.add.filter((id) => ADDONS[id].months && ADDONS[id].months.indexOf(i + 1) !== -1).map((id) => ADDONS[id].name.toLowerCase()).join(' and ') : '') + '</span>' +
        '<span class="flex flex-col gap-0.5" aria-hidden="true">' + marks + '</span></li>';
    }).join('');
  }

  /* ------------------------------------------------------------------
   * 9. Service area — ZIP lookups ([data-zip-form]), the ZIP list and the route map
   * ------------------------------------------------------------------ */
  // The next date after today the crew is in a ZIP. When the office is closed on the crew day, the visit
  // moves to the next business day.
  function nextCrewDay(day) {
    for (let i = 1; i < 8; i++) {
      const k = addDays(today.key, i);
      if (weekday(k) === day) return closedReason(k) ? nextBusinessDay(k) : k;
    }
    return null;
  }
  function zipInfo(raw) {
    const zip = String(raw || '').trim();
    if (!/^\d{5}$/.test(zip)) return { kind: 'invalid', zip: zip };
    if (hasOwn(SERVICE_AREA, zip)) return { kind: 'route', zip: zip, area: SERVICE_AREA[zip] };
    if (hasOwn(PROJECT_ONLY_AREA, zip)) return { kind: 'project', zip: zip, place: PROJECT_ONLY_AREA[zip] };
    return { kind: 'out', zip: zip };
  }
  const ICON_YES = '<svg viewBox="0 0 24 24" class="size-7 shrink-0" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10"/><path d="m7.5 12.5 3 3 6-7"/></svg>';
  const ICON_MAYBE = '<svg viewBox="0 0 24 24" class="size-7 shrink-0" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10"/><path d="M8 12h8"/></svg>';
  const ICON_NO = '<svg viewBox="0 0 24 24" class="size-7 shrink-0" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10"/><path d="m9 9 6 6M15 9l-6 6"/></svg>';
  function zipAnswer(info) {
    if (info.kind === 'route') {
      const next = nextCrewDay(info.area.day);
      return '<div class="flex gap-3 text-moss">' + ICON_YES + '<div class="text-loam"><p class="font-display text-2xl font-bold leading-tight">Yes, we’re in ' + info.zip + ' every ' + DAY_LONG[info.area.day] + '.</p>' +
        '<p class="mt-1 text-bark">' + esc(info.area.areas) + (info.area.place !== 'Greensboro' ? ' (' + esc(info.area.place) + ')' : '') + '.' + (next ? ' The next crew day there is <strong class="text-loam">' + esc(longDate(next)) + '</strong>.' : '') + '</p>' +
        '<p class="mt-3"><a class="link-arrow" href="estimate.html?zip=' + info.zip + '">Get a free estimate</a></p></div></div>';
    }
    if (info.kind === 'project') {
      return '<div class="flex gap-3 text-clay">' + ICON_MAYBE + '<div class="text-loam"><p class="font-display text-2xl font-bold leading-tight">For projects, yes.</p>' +
        '<p class="mt-1 text-bark">' + info.zip + ' (' + esc(info.place) + ') is outside our weekly mowing routes, but we build patios, plantings, walls and drainage there.</p>' +
        '<p class="mt-3"><a class="link-arrow" href="estimate.html?zip=' + info.zip + '&amp;service=design">Plan a project</a></p></div></div>';
    }
    return '<div class="flex gap-3 text-bark">' + ICON_NO + '<div class="text-loam"><p class="font-display text-2xl font-bold leading-tight">Not yet in ' + info.zip + '.</p>' +
      '<p class="mt-1 text-bark">Our crews cover Greensboro, Summerfield, Oak Ridge and Jamestown. Call ' + BUSINESS.phone + ' and we can suggest someone closer.</p></div></div>';
  }
  (function () {
    const forms = $$('[data-zip-form]');
    const remembered = store.get(STORE_ZIP);
    forms.forEach((form) => {
      const input = form.elements.zip;
      const out = $('[data-zip-result]', form.parentNode) || $('[data-zip-result]');
      const fromUrl = params.get('zip');
      if (fromUrl && /^\d{5}$/.test(fromUrl)) input.value = fromUrl;
      else if (typeof remembered === 'string' && /^\d{5}$/.test(remembered) && !input.value) input.value = remembered;
      function answer(focus) {
        const info = zipInfo(input.value);
        if (info.kind === 'invalid') {
          setError(form, 'zip', 'Enter a 5-digit ZIP code, like 27408.');
          out.innerHTML = '';
          if (focus) input.focus();
          highlightZip(null);
          return;
        }
        setError(form, 'zip', '');
        out.innerHTML = zipAnswer(info);
        store.set(STORE_ZIP, info.zip);
        highlightZip(info.kind === 'route' ? info.zip : null);
      }
      form.addEventListener('submit', (e) => { e.preventDefault(); answer(true); });
      input.addEventListener('input', () => {
        input.value = input.value.replace(/\D/g, '').slice(0, 5);
        if (input.getAttribute('aria-invalid') === 'true') setError(form, 'zip', '');
      });
      if (fromUrl && /^\d{5}$/.test(fromUrl)) answer(false);
    });

    // The ZIP list, grouped by crew day.
    const list = $('[data-area-list]');
    if (list) {
      const days = [1, 2, 3, 4, 5];
      list.innerHTML = days.map((d) => {
        const zips = Object.keys(SERVICE_AREA).filter((z) => SERVICE_AREA[z].day === d);
        return '<div class="card p-5"><h3 class="flex items-center justify-between gap-3 font-display text-2xl font-bold"><span>' + DAY_PLURAL[d] + '</span><span class="day-swatch day-' + d + '" aria-hidden="true"></span></h3>' +
          '<ul class="mt-3 space-y-3">' + zips.map((z) => '<li data-area-zip="' + z + '" class="rounded-lg px-2 py-1 -mx-2"><span class="font-display text-lg font-bold tabular-nums">' + z + '</span> <span class="text-sm font-semibold text-moss">' + esc(SERVICE_AREA[z].place) + '</span><br><span class="text-sm text-bark">' + esc(SERVICE_AREA[z].areas) + '</span></li>').join('') + '</ul></div>';
      }).join('');
    }
    const projectList = $('[data-project-area-list]');
    if (projectList) {
      projectList.innerHTML = Object.keys(PROJECT_ONLY_AREA).map((z) => '<li class="tag tag-clay"><span class="tabular-nums">' + z + '</span> ' + esc(PROJECT_ONLY_AREA[z]) + '</li>').join('');
    }
    $$('[data-zip-count]').forEach((el) => { el.textContent = String(Object.keys(SERVICE_AREA).length); });
  })();
  function highlightZip(zip) {
    $$('[data-map-zip]').forEach((el) => el.classList.toggle('is-found', el.getAttribute('data-map-zip') === zip));
    $$('[data-area-zip]').forEach((el) => el.classList.toggle('bg-marigold-soft', el.getAttribute('data-area-zip') === zip));
  }

  /* ------------------------------------------------------------------
   * 10. Estimate — [data-estimate]: property, services, timing, contact; the draft is saved as you go
   * ------------------------------------------------------------------ */
  // The start dates offered: the first START_WEEKDAY at least START_LEAD_DAYS business days away, then the
  // same weekday in the following weeks, skipping closed days.
  function startDates() {
    let k = today.key, n = 0;
    while (n < START_LEAD_DAYS) { k = addDays(k, 1); if (isBusinessDay(k)) n++; }
    const out = [];
    for (let i = 0; i < 70 && out.length < START_OPTIONS; i++, k = addDays(k, 1)) {
      if (weekday(k) === START_WEEKDAY && !closedReason(k)) out.push(k);
    }
    return out;
  }
  // The ballpark for a set of services on a lot size: one-time work as a total, per-visit work and
  // walk-through work listed on their own.
  function ballpark(services, lot) {
    const f = hasOwn(LOT_SIZES, lot) ? LOT_SIZES[lot].factor : 1;
    const round10 = (v) => Math.round(v / 10) * 10;
    let lo = 0, hi = 0;
    const lines = [];
    services.forEach((id) => {
      const s = ESTIMATE_SERVICES[id];
      if (s.walkthrough) { lines.push({ id: id, text: 'Priced at the walk-through (from ' + money(s.from) + ')' }); return; }
      const k = s.scales ? f : 1;
      const a = round10(s.from * k), b = round10(s.to * k);
      const range = a === b ? money(a) : money(a) + '–' + money(b);
      lines.push({ id: id, text: range + (s.unit ? ' ' + s.unit : '') });
      if (!s.unit) { lo += a; hi += b; }
    });
    return { lines: lines, lo: lo, hi: hi };
  }

  (function () {
    const form = $('[data-estimate]');
    if (!form) return;
    const steps = $$('[data-step]', form);
    const tabs = $$('[data-step-tab]');
    let step = 1;

    // Start date choices, worked out from today.
    const dates = startDates();
    const startBox = $('[data-start-options]', form);
    startBox.innerHTML = dates.map((k, i) => '<label class="choice"><input type="radio" name="start" value="' + k + '"' + (i === 0 ? ' checked' : '') + '><span><span class="block font-semibold">' + esc(longDate(k)) + '</span><span class="block text-sm text-bark">' + (i === 0 ? 'Earliest start' : plural(i, 'week') + ' later') + '</span></span></label>').join('') +
      '<label class="choice"><input type="radio" name="start" value="flexible"><span><span class="block font-semibold">I’m flexible</span><span class="block text-sm text-bark">We’ll suggest a date at the walk-through</span></span></label>';
    $$('[data-earliest-start]').forEach((el) => { el.textContent = longDate(dates[0]); });

    const val = (name) => { const el = form.elements[name]; return el ? String(el.value || '').trim() : ''; };
    const checked = (name) => { const el = $('input[name="' + name + '"]:checked', form); return el ? el.value : ''; };
    function fields() {
      return {
        zip: val('zip'), address: val('address'), lot: checked('lot'), property: val('property'),
        services: $$('input[name="services"]:checked', form).map((c) => c.value).filter((v) => hasOwn(ESTIMATE_SERVICES, v)),
        start: checked('start'), walk: checked('walk'),
        name: val('name'), email: val('email'), phone: val('phone'), contact: checked('contact'), notes: val('notes')
      };
    }
    function fill(f) {
      const setVal = (name, v) => { if (form.elements[name] && typeof v === 'string') form.elements[name].value = v.slice(0, 500); };
      setVal('zip', f.zip); setVal('address', f.address); setVal('name', f.name); setVal('email', f.email); setVal('phone', f.phone); setVal('notes', f.notes);
      if (hasOwn(PROPERTY_TYPES, f.property)) form.elements.property.value = f.property;
      const pick = (name, v, map) => { if (map ? hasOwn(map, v) : true) $$('input[name="' + name + '"]', form).forEach((r) => { r.checked = r.value === v; }); };
      pick('lot', f.lot, LOT_SIZES); pick('walk', f.walk, WALK_TIMES); pick('contact', f.contact, CONTACT_BY);
      if (f.start === 'flexible' || dates.indexOf(f.start) !== -1) pick('start', f.start);
      if (Array.isArray(f.services)) $$('input[name="services"]', form).forEach((c) => { c.checked = f.services.indexOf(c.value) !== -1; });
    }

    // The saved draft, validated on read: { v: 1, at, step, f } or null.
    function readDraft() {
      const d = store.get(STORE_DRAFT);
      if (!d || typeof d !== 'object' || d.v !== 1 || !d.f || typeof d.f !== 'object') return null;
      const at = new Date(d.at);
      if (isNaN(at)) return null;
      const f = {};
      ['zip', 'address', 'lot', 'property', 'start', 'walk', 'name', 'email', 'phone', 'contact', 'notes'].forEach((k) => { f[k] = typeof d.f[k] === 'string' ? d.f[k].slice(0, 500) : ''; });
      f.services = Array.isArray(d.f.services) ? d.f.services.filter((s) => hasOwn(ESTIMATE_SERVICES, s)) : [];
      const st = Math.min(4, Math.max(1, Math.round(Number(d.step)) || 1));
      const empty = !f.zip && !f.address && !f.name && !f.email && !f.phone && !f.notes && !f.services.length;
      return empty ? null : { at: at, step: st, f: f };
    }
    const statusEl = $('[data-draft-status]');
    function saveDraft() {
      const now = new Date();
      store.set(STORE_DRAFT, { v: 1, at: now.toISOString(), step: step, f: fields() });
      if (statusEl) {
        const p = partsAt(now);
        statusEl.textContent = 'Draft saved at ' + clock(p.h * 60 + p.min) + '. It stays on this device until you send it.';
        statusEl.hidden = false;
      }
    }

    function zipState() {
      const info = zipInfo(val('zip'));
      const note = $('[data-est-zip-note]', form);
      if (note) {
        note.className = 'mt-2 text-sm font-semibold';
        if (info.kind === 'route') { note.textContent = 'In our area: the crew is in ' + info.zip + ' on ' + DAY_PLURAL[info.area.day] + '.'; note.classList.add('text-moss'); }
        else if (info.kind === 'project') { note.textContent = info.zip + ' (' + info.place + ') is project work only: design/build and drainage.'; note.classList.add('text-clay-deep'); }
        else if (info.kind === 'out' ) { note.textContent = 'We don’t reach ' + info.zip + ' yet.'; note.classList.add('text-clay-deep'); }
        else note.textContent = '';
      }
      // Route-only services are switched off outside the weekly routes.
      $$('input[name="services"]', form).forEach((c) => {
        const s = ESTIMATE_SERVICES[c.value];
        const off = !!(s && s.route && info.kind === 'project');
        c.disabled = off;
        if (off) c.checked = false;
        const row = c.closest('.choice');
        if (row) row.classList.toggle('opacity-50', off);
      });
      $$('[data-route-note]', form).forEach((el) => { el.hidden = info.kind !== 'project'; });
      return info;
    }

    function summary() {
      const f = fields();
      const info = zipInfo(f.zip);
      const set = (sel, html) => $$(sel).forEach((el) => { el.innerHTML = html; });
      set('[data-sum-property]', f.zip ? esc(f.zip) + (info.kind === 'route' ? ' · ' + esc(info.area.areas.split(',')[0]) : info.kind === 'project' ? ' · ' + esc(info.place) : '') + (f.lot ? '<br>' + esc(LOT_SIZES[f.lot].name) + ' lot' : '') : '<span class="text-straw/80">Not chosen yet</span>');
      const b = ballpark(f.services, f.lot);
      set('[data-sum-services]', b.lines.length ? b.lines.map((l) => '<li class="flex flex-col py-1"><span class="font-semibold text-white">' + esc(ESTIMATE_SERVICES[l.id].name) + '</span><span class="text-sm">' + esc(l.text) + '</span></li>').join('') : '<li class="text-straw/80">None chosen yet</li>');
      set('[data-est-range]', b.hi ? money(b.lo) + '–' + money(b.hi) : '—');
      $$('[data-est-range-wrap]').forEach((el) => { el.hidden = !b.hi; });
      set('[data-sum-start]', f.start ? (f.start === 'flexible' ? 'Flexible' : esc(longDate(f.start))) + (f.walk ? '<br>Walk-through: ' + esc(WALK_TIMES[f.walk]) : '') : '—');
    }

    function validate(n) {
      const f = fields();
      let ok = true;
      if (n === 1) {
        const info = zipInfo(f.zip);
        ok = setError(form, 'zip', info.kind === 'invalid' ? 'Enter your 5-digit ZIP code.' : info.kind === 'out' ? 'Sorry, ' + info.zip + ' is outside our service area.' : '') && ok;
        ok = setError(form, 'address', f.address.length < 5 ? 'Enter the street address, so we can find the property.' : '') && ok;
        ok = setError(form, 'lot', f.lot ? '' : 'Choose the size that’s closest.') && ok;
      } else if (n === 2) {
        ok = setError(form, 'services', f.services.length ? '' : 'Choose at least one service.') && ok;
      } else if (n === 3) {
        ok = setError(form, 'start', f.start ? '' : 'Choose a start date, or “I’m flexible”.') && ok;
        ok = setError(form, 'walk', f.walk ? '' : 'Choose a time for the walk-through.') && ok;
      } else if (n === 4) {
        ok = setError(form, 'name', f.name.length < 2 ? 'Enter your name.' : '') && ok;
        ok = setError(form, 'email', EMAIL.test(f.email) ? '' : 'Enter an email address, like you@example.com.') && ok;
        ok = setError(form, 'phone', US_PHONE.test(f.phone.replace(/[\s().-]/g, '')) ? '' : 'Enter a 10-digit US phone number.') && ok;
        ok = setError(form, 'contact', f.contact ? '' : 'Choose how we should reach you.') && ok;
      }
      return ok;
    }

    function go(n, focus) {
      step = n;
      steps.forEach((s) => { s.hidden = +s.getAttribute('data-step') !== n; });
      tabs.forEach((t) => {
        const i = +t.getAttribute('data-step-tab');
        if (i === n) t.setAttribute('aria-current', 'step'); else t.removeAttribute('aria-current');
        if (i < n) t.setAttribute('data-done', ''); else t.removeAttribute('data-done');
      });
      $$('[data-step-count]').forEach((el) => { el.textContent = 'Step ' + n + ' of 4'; });
      if (focus) {
        const h = $('[data-step="' + n + '"] [data-step-title]', form);
        if (h) { h.focus({ preventScroll: true }); form.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); }
      }
    }

    $$('[data-next]', form).forEach((b) => b.addEventListener('click', () => {
      if (!validate(step)) { focusFirstError(form); return; }
      go(Math.min(4, step + 1), true);
      saveDraft();
    }));
    $$('[data-back]', form).forEach((b) => b.addEventListener('click', () => { go(Math.max(1, step - 1), true); saveDraft(); }));

    // URL presets: ?zip=27408, ?lot=small, ?service=cleanup (or several, comma-separated).
    const zipParam = params.get('zip');
    if (zipParam && /^\d{5}$/.test(zipParam)) form.elements.zip.value = zipParam;
    else {
      const remembered = store.get(STORE_ZIP);
      if (typeof remembered === 'string' && /^\d{5}$/.test(remembered)) form.elements.zip.value = remembered;
    }
    const lotParam = params.get('lot');
    if (hasOwn(LOT_SIZES, lotParam)) $$('input[name="lot"]', form).forEach((r) => { r.checked = r.value === lotParam; });
    (params.get('service') || '').split(',').forEach((id) => {
      if (hasOwn(ESTIMATE_SERVICES, id)) { const c = $('input[name="services"][value="' + id + '"]', form); if (c) c.checked = true; }
    });

    // A saved draft: offer to pick it up again.
    const banner = $('[data-draft-banner]');
    let draft = readDraft();
    if (draft && banner) {
      const p = partsAt(draft.at);
      const dayKey = keyOf(p.y, p.m, p.d);
      $$('[data-draft-when]', banner).forEach((el) => { el.textContent = (dayKey === today.key ? 'today' : 'on ' + longDate(dayKey)) + ' at ' + clock(p.h * 60 + p.min); });
      banner.hidden = false;
    }
    function closeBanner() { if (banner) banner.hidden = true; draft = null; }
    if (banner) {
      $('[data-draft-restore]', banner).addEventListener('click', () => {
        if (!draft) return;
        fill(draft.f);
        const st = draft.step;
        closeBanner();
        zipState(); summary();
        go(st, true);
        saveDraft();
      });
      $('[data-draft-discard]', banner).addEventListener('click', () => {
        window.clearTimeout(saveTimer);
        store.remove(STORE_DRAFT);
        closeBanner();
        if (statusEl) statusEl.hidden = true;
        form.elements.zip.focus();
      });
    }

    let saveTimer = 0;
    function changed(e) {
      if (e && e.target && e.target.name === 'zip') e.target.value = e.target.value.replace(/\D/g, '').slice(0, 5);
      if (e && e.target && e.target.name && e.target.getAttribute('aria-invalid') === 'true') setError(form, e.target.name, '');
      if (e && e.target && (e.target.name === 'services' || e.target.name === 'lot' || e.target.name === 'start' || e.target.name === 'walk' || e.target.name === 'contact')) setError(form, e.target.name, '');
      zipState(); summary();
      // Typing into a fresh form starts a new draft instead of the old one.
      if (draft) closeBanner();
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(saveDraft, 300);
    }
    form.addEventListener('input', changed);
    form.addEventListener('change', changed);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (step !== 4) { $('[data-step="' + step + '"] [data-next]', form).click(); return; }
      for (let n = 1; n <= 4; n++) {
        if (!validate(n)) { go(n, false); focusFirstError(form); return; }
      }
      /* To receive requests, send the form to your form service or back end here and show the
         confirmation only when it answers OK. For example, with Formspree:
           fetch('https://formspree.io/f/your-id', { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
             .then((r) => { if (r.ok) showSuccess(); else showError(); });
         Until then, the confirmation below is shown straight away. */
      const f = fields();
      const ref = reference('BL-');
      const done = $('[data-est-success]');
      $$('[data-est-ref]', done).forEach((el) => { el.textContent = ref; });
      $$('[data-est-name]', done).forEach((el) => { el.textContent = firstName(f.name); });
      const callBy = nextBusinessDay(today.key);
      const how = f.contact === 'text' ? 'text you' : f.contact === 'email' ? 'email you' : 'call you';
      const next = [
        ['We’ll ' + how + ' by ' + longDate(callBy), BUSINESS.office + ' books a walk-through at ' + f.address + ', in the ' + (f.walk === 'either' ? 'morning or afternoon' : f.walk) + ' as you asked.'],
        ['A 30-minute walk-through', 'Boyce or Truett walks the property with you, measures up and listens. There’s no charge and no obligation.'],
        ['A written estimate in 3 business days', 'Itemized, with plants and materials named, and good for 30 days.'],
        [f.start === 'flexible' ? 'A start date that suits you' : 'Work can start ' + longDate(f.start), f.start === 'flexible' ? 'We’ll suggest dates at the walk-through.' : 'If you accept the estimate, that Monday is held for you.']
      ];
      const list = $('[data-est-next]', done);
      list.innerHTML = next.map((n, i) => '<li class="flex gap-4"><span class="key shrink-0" aria-hidden="true">' + (i + 1) + '</span><span><span class="block font-display text-xl font-bold leading-tight">' + esc(n[0]) + '</span><span class="block text-bark">' + esc(n[1]) + '</span></span></li>').join('');
      // A save still waiting from the last keystroke would bring the sent estimate back as a draft.
      window.clearTimeout(saveTimer);
      store.remove(STORE_DRAFT);
      form.hidden = true;
      if (banner) banner.hidden = true;
      $$('[data-est-hide-on-done]').forEach((el) => { el.hidden = true; });
      done.hidden = false;
      const h = $('[data-est-success-title]', done);
      if (h) { h.focus({ preventScroll: true }); done.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); }
    });

    zipState(); summary(); go(1, false);
    afterRestore(() => { zipState(); summary(); });
  })();

  /* ------------------------------------------------------------------
   * 11. Projects — plan drawings, the type filter and the detail dialog
   * ------------------------------------------------------------------ */
  // Fills and textures shared by every plan drawing on the page (added once, hidden).
  function ensurePlanDefs() {
    if ($('#mp-defs')) return;
    const holder = document.createElement('div');
    holder.innerHTML = '<svg id="mp-defs" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' +
      '<pattern id="mp-lawn" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="var(--color-sage-soft)"/><path d="M3 9l1-3 1 3M10 4l1-3 1 3" stroke="var(--color-moss)" stroke-opacity=".45" stroke-width="1" fill="none"/></pattern>' +
      '<pattern id="mp-bare" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="var(--color-clay-soft)"/><circle cx="4" cy="5" r="1" fill="var(--color-bark)" fill-opacity=".5"/><circle cx="13" cy="12" r="1.2" fill="var(--color-bark)" fill-opacity=".4"/><path d="M9 4l1-2 1 2" stroke="var(--color-moss)" stroke-opacity=".4" fill="none"/></pattern>' +
      '<pattern id="mp-bed" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#c9a98a"/><circle cx="2.5" cy="3" r="1" fill="var(--color-bark)"/><circle cx="7" cy="7.5" r="1.1" fill="var(--color-loam)" fill-opacity=".6"/></pattern>' +
      '<pattern id="mp-straw" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#e2c48e"/><path d="M0 3l12 3M0 9l12-4M2 12l8-12" stroke="#a87b3e" stroke-width=".8"/></pattern>' +
      '<pattern id="mp-meadow" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#dfe3c4"/><circle cx="4" cy="4" r="1.6" fill="var(--color-marigold)"/><circle cx="12" cy="10" r="1.4" fill="var(--color-clay)"/><path d="M8 14l1-4 1 4M2 12l1-3 1 3" stroke="var(--color-moss)" fill="none"/></pattern>' +
      '<pattern id="mp-drive" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="#e6e0d4"/><circle cx="6" cy="8" r=".8" fill="var(--color-bark)" fill-opacity=".4"/><circle cx="15" cy="15" r=".8" fill="var(--color-bark)" fill-opacity=".4"/></pattern>' +
      '<pattern id="mp-gravel" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#e9dfcc"/><circle cx="2" cy="2" r="1.4" fill="none" stroke="var(--color-bark)" stroke-width=".7"/><circle cx="6.5" cy="6" r="1.6" fill="none" stroke="var(--color-bark)" stroke-width=".7"/></pattern>' +
      '<pattern id="mp-flag" width="44" height="44" patternUnits="userSpaceOnUse"><rect width="44" height="44" fill="#d7cdbb"/><path d="M0 14 12 10 22 16 20 0M22 16 34 12 44 18M12 10 8 28 0 30M8 28 22 32 30 26 34 12M22 32 20 44M30 26 44 32M8 28 4 44" stroke="var(--color-loam)" stroke-opacity=".55" stroke-width="1" fill="none"/></pattern>' +
      '<pattern id="mp-brick" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#c9805e"/><path d="M0 0h8v4H0ZM8 4v8h-4V4M12 0v8h4M0 8h4v8M4 12h8v4M12 8h4v4" stroke="var(--color-clay-deep)" stroke-width=".9" fill="none"/></pattern>' +
      '<pattern id="mp-paver" width="20" height="12" patternUnits="userSpaceOnUse"><rect width="20" height="12" fill="#d9d2c3"/><path d="M0 0h20M0 6h20M5 0v6M15 6v6" stroke="var(--color-bark)" stroke-opacity=".6" stroke-width="1"/></pattern>' +
      '<pattern id="mp-bluestone" width="36" height="24" patternUnits="userSpaceOnUse"><rect width="36" height="24" fill="#b9c3c6"/><path d="M0 0h36M0 12h36M14 0v12M30 12v12M6 12v12" stroke="#5d6b70" stroke-width="1"/></pattern>' +
      '<pattern id="mp-house" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="var(--color-card)"/><path d="M0 0v8" stroke="var(--color-loam)" stroke-opacity=".35" stroke-width="1.4"/></pattern>' +
      '<marker id="mp-arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 10 5 0 10Z" fill="var(--color-water)"/></marker>' +
      '</defs></svg>';
    document.body.appendChild(holder.firstChild);
  }
  const AREA_FILLS = ['lawn', 'bare', 'bed', 'straw', 'meadow', 'drive', 'gravel', 'flag', 'brick', 'paver', 'bluestone'];
  function plantSymbol(kind, cx, cy, r) {
    if (kind === 'tree') {
      return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="var(--color-sage)" fill-opacity=".45" stroke="var(--color-moss)" stroke-width="2" stroke-dasharray="5 3"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.55) + '" fill="none" stroke="var(--color-moss)" stroke-opacity=".5"/>' +
        '<path d="M' + (cx - r * 0.7) + ' ' + cy + 'H' + (cx + r * 0.7) + 'M' + cx + ' ' + (cy - r * 0.7) + 'V' + (cy + r * 0.7) + '" stroke="var(--color-moss)" stroke-opacity=".4"/><circle cx="' + cx + '" cy="' + cy + '" r="2.5" fill="var(--color-loam)"/>';
    }
    if (kind === 'ever') {
      let d = '';
      for (let i = 0; i < 16; i++) {
        const a = (Math.PI * 2 * i) / 16, rr = i % 2 ? r * 0.62 : r;
        d += (i ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1);
      }
      return '<path d="' + d + 'Z" fill="var(--color-moss)" fill-opacity=".8" stroke="var(--color-moss-deep)"/><circle cx="' + cx + '" cy="' + cy + '" r="2" fill="var(--color-card)"/>';
    }
    if (kind === 'shrub') {
      return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="var(--color-moss)" fill-opacity=".65" stroke="var(--color-moss-deep)" stroke-width="1.2"/>' +
        '<path d="M' + (cx - r * 0.5) + ' ' + (cy - r * 0.5) + 'L' + (cx + r * 0.5) + ' ' + (cy + r * 0.5) + 'M' + (cx + r * 0.5) + ' ' + (cy - r * 0.5) + 'L' + (cx - r * 0.5) + ' ' + (cy + r * 0.5) + '" stroke="var(--color-sage-soft)" stroke-width="1"/>';
    }
    if (kind === 'peren') {
      let s = '';
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        s += '<circle cx="' + (cx + r * 0.6 * Math.cos(a)).toFixed(1) + '" cy="' + (cy + r * 0.6 * Math.sin(a)).toFixed(1) + '" r="' + (r * 0.32).toFixed(1) + '" fill="' + (i % 2 ? 'var(--color-clay)' : 'var(--color-marigold)') + '"/>';
      }
      return s + '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.3).toFixed(1) + '" fill="var(--color-moss)"/>';
    }
    if (kind === 'grass') {
      let d = '';
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI * 2 * i) / 10;
        d += 'M' + cx + ' ' + cy + 'L' + (cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1);
      }
      return '<path d="' + d + '" stroke="#8a7a3a" stroke-width="1.4" stroke-linecap="round"/>';
    }
    return '';
  }
  // Draws one plan (a PROJECTS before/after list) as an SVG string.
  function planArt(shapes, label) {
    let s = '<svg viewBox="0 0 400 280" class="block h-auto w-full" role="img" aria-label="' + esc(label) + '">';
    s += '<rect width="400" height="280" fill="var(--color-card)"/>';
    shapes.forEach((sh) => {
      const t = sh[0];
      if (t === 'house') s += '<rect x="' + sh[1] + '" y="' + sh[2] + '" width="' + sh[3] + '" height="' + sh[4] + '" fill="url(#mp-house)" stroke="var(--color-loam)" stroke-width="2.5"/>';
      else if (AREA_FILLS.indexOf(t) !== -1) s += '<path d="' + sh[1] + '" fill="url(#mp-' + t + ')" stroke="' + (t === 'lawn' || t === 'meadow' ? 'none' : 'var(--color-loam)') + '" stroke-opacity=".6" stroke-width="1.2"/>';
      else if (t === 'disc') s += '<circle cx="' + sh[2] + '" cy="' + sh[3] + '" r="' + sh[4] + '" fill="url(#mp-' + sh[1] + ')" stroke="var(--color-loam)" stroke-opacity=".6" stroke-width="1.2"/>';
      else if (t === 'stones') s += '<path d="' + sh[1] + '" fill="none" stroke="var(--color-loam)" stroke-opacity=".7" stroke-width="15" stroke-dasharray="1 15" stroke-linecap="round"/><path d="' + sh[1] + '" fill="none" stroke="#d7cdbb" stroke-width="12" stroke-dasharray="1 15" stroke-linecap="round"/>';
      else if (t === 'wall') s += '<path d="' + sh[1] + '" fill="none" stroke="var(--color-loam)" stroke-width="8" stroke-linecap="square"/><path d="' + sh[1] + '" fill="none" stroke="#d7cdbb" stroke-width="4" stroke-dasharray="7 3"/>';
      else if (t === 'fence') s += '<path d="' + sh[1] + '" fill="none" stroke="var(--color-bark)" stroke-width="2"/><path d="' + sh[1] + '" fill="none" stroke="var(--color-bark)" stroke-width="8" stroke-dasharray="1.5 12"/>';
      else if (t === 'drain') s += '<path d="' + sh[1] + '" fill="none" stroke="var(--color-water)" stroke-width="2.5" stroke-dasharray="5 4" marker-end="url(#mp-arrow)"/>';
      else if (t === 'pipe') s += '<path d="' + sh[1] + '" fill="none" stroke="var(--color-water)" stroke-width="2" stroke-dasharray="8 3 2 3"/>';
      else if (t === 'creek') s += '<path d="' + sh[1] + '" fill="none" stroke="var(--color-loam)" stroke-opacity=".5" stroke-width="18" stroke-linecap="round"/><path d="' + sh[1] + '" fill="none" stroke="url(#mp-gravel)" stroke-width="15" stroke-linecap="round"/><path d="' + sh[1] + '" fill="none" stroke="var(--color-water)" stroke-width="1.6" stroke-dasharray="3 6"/>';
      else if (t === 'water') s += '<path d="' + sh[1] + '" fill="var(--color-water)" fill-opacity=".35" stroke="var(--color-water)" stroke-width="1.5" stroke-dasharray="4 3"/>';
      else if (t === 'steps') {
        const x = sh[1], y = sh[2], w = sh[3], h = sh[4], n = sh[5];
        s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#d7cdbb" stroke="var(--color-loam)" stroke-width="1.5"/>';
        for (let i = 1; i < n; i++) s += '<path d="M' + x + ' ' + (y + (h / n) * i).toFixed(1) + 'h' + w + '" stroke="var(--color-loam)" stroke-width="1.2"/>';
      } else if (t === 'fire') s += '<circle cx="' + sh[1] + '" cy="' + sh[2] + '" r="' + sh[3] + '" fill="var(--color-loam)"/><circle cx="' + sh[1] + '" cy="' + sh[2] + '" r="' + (sh[3] * 0.55) + '" fill="var(--color-marigold)"/><circle cx="' + sh[1] + '" cy="' + sh[2] + '" r="' + (sh[3] * 0.25) + '" fill="var(--color-clay)"/>';
      else if (t === 'light') s += '<circle cx="' + sh[1] + '" cy="' + sh[2] + '" r="11" fill="var(--color-marigold)" fill-opacity=".25"/><circle cx="' + sh[1] + '" cy="' + sh[2] + '" r="4" fill="var(--color-marigold)" stroke="var(--color-loam)" stroke-width="1.2"/>';
      else if (t === 'head') s += '<path d="M' + sh[1] + ' ' + sh[2] + 'm-14 0a14 14 0 0 1 28 0" fill="var(--color-water)" fill-opacity=".18" stroke="var(--color-water)" stroke-width="1" stroke-dasharray="2 2"/><circle cx="' + sh[1] + '" cy="' + sh[2] + '" r="3" fill="var(--color-water)"/>';
      else if (t === 'label') s += '<text x="' + sh[1] + '" y="' + sh[2] + '" text-anchor="middle" font-family="Mukta, sans-serif" font-size="13" font-weight="600" fill="var(--color-loam)" paint-order="stroke" stroke="var(--color-card)" stroke-width="4" stroke-linejoin="round">' + esc(sh[3]) + '</text>';
      else s += plantSymbol(t, sh[1], sh[2], sh[3]);
    });
    // North arrow and scale bar.
    s += '<g transform="translate(378 22)"><circle r="12" fill="var(--color-card)" stroke="var(--color-loam)" stroke-width="1.2"/><path d="M0-9 5 6 0 2-5 6Z" fill="var(--color-loam)"/></g>';
    s += '<g transform="translate(10 24)"><rect x="-4" y="-12" width="88" height="18" rx="3" fill="var(--color-card)" fill-opacity=".9"/><path d="M0 0h40v-4H0ZM40 0h40v-4H40Z" fill="var(--color-loam)"/><path d="M40-4h40V0H40Z" fill="var(--color-card)" stroke="var(--color-loam)"/><text x="0" y="-6" font-family="Mukta, sans-serif" font-size="8" fill="var(--color-loam)">0</text><text x="68" y="-6" font-family="Mukta, sans-serif" font-size="8" fill="var(--color-loam)">20 ft</text></g>';
    return s + '</svg>';
  }
  const typeTags = (p) => p.types.map((t) => '<span class="tag">' + esc(PROJECT_TYPES[t]) + '</span>').join('');

  (function () {
    const grid = $('[data-projects]');
    const featured = $('[data-featured-projects]');
    if (!grid && !featured) return;
    ensurePlanDefs();

    if (featured) {
      const ids = (featured.getAttribute('data-featured-projects') || '').split(',');
      featured.innerHTML = ids.map((id) => PROJECTS.find((p) => p.id === id)).filter(Boolean).map((p) =>
        '<article class="reveal card overflow-hidden"><a href="projects.html#' + p.id + '" class="group block focus-visible:outline-offset-0">' +
        '<div class="border-b border-line bg-card p-2">' + planArt(p.after, 'Plan of the finished ' + p.title.toLowerCase() + ' in ' + p.area) + '</div>' +
        '<div class="p-5"><p class="text-sm font-semibold text-clay">' + esc(p.area) + ' · ' + esc(p.finished) + '</p><h3 class="mt-1 font-display text-2xl font-bold leading-tight group-hover:text-moss">' + esc(p.title) + '</h3><p class="mt-2 text-bark">' + esc(p.size) + '</p></div></a></article>').join('');
      watchReveal($$('.reveal', featured));
    }
    if (!grid) return;

    // Cards
    grid.innerHTML = PROJECTS.map((p) =>
      '<li data-project="' + p.id + '" class="reveal card flex flex-col overflow-hidden">' +
      '<div class="relative border-b border-line p-2">' + planArt(p.after, 'Plan of the finished ' + p.title.toLowerCase()) + '</div>' +
      '<div class="flex flex-1 flex-col p-5"><div class="flex flex-wrap gap-2">' + typeTags(p) + '</div>' +
      '<h3 class="mt-3 font-display text-2xl font-bold leading-tight">' + esc(p.title) + '</h3>' +
      '<p class="mt-1 text-sm font-semibold text-clay">' + esc(p.area) + ' · ' + esc(p.zip) + ' · ' + esc(p.finished) + '</p>' +
      '<p class="mt-3 flex-1 text-bark">' + esc(p.summary) + '</p>' +
      '<button type="button" class="btn-line btn-sm mt-5 self-start" data-open-project="' + p.id + '" aria-haspopup="dialog">See before and after<span class="sr-only">: ' + esc(p.title) + '</span></button></div></li>').join('');
    watchReveal($$('.reveal', grid));

    // Filter
    const chips = $('[data-project-filter]');
    const count = $('[data-project-count]');
    let type = hasOwn(PROJECT_TYPES, params.get('type')) ? params.get('type') : 'all';
    const countOf = (t) => (t === 'all' ? PROJECTS.length : PROJECTS.filter((p) => p.types.indexOf(t) !== -1).length);
    chips.innerHTML = Object.keys(PROJECT_TYPES).map((t) => '<button type="button" class="chip" data-type="' + t + '" aria-pressed="false">' + esc(PROJECT_TYPES[t]) + ' <span class="text-sm opacity-80">' + countOf(t) + '</span></button>').join('');
    function applyFilter(save) {
      $$('[data-type]', chips).forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-type') === type)));
      let shown = 0;
      PROJECTS.forEach((p) => {
        const on = type === 'all' || p.types.indexOf(type) !== -1;
        const li = $('[data-project="' + p.id + '"]', grid);
        li.hidden = !on;
        if (on) { shown++; li.classList.add('is-visible'); }
      });
      count.textContent = 'Showing ' + shown + ' of ' + plural(PROJECTS.length, 'project');
      if (save) {
        try { window.history.replaceState(null, '', (type === 'all' ? window.location.pathname : '?type=' + type)); } catch (e) { /* file:// */ }
      }
    }
    chips.addEventListener('click', (e) => {
      const b = e.target.closest('[data-type]');
      if (!b) return;
      type = b.getAttribute('data-type');
      applyFilter(true);
    });
    applyFilter(false);

    // Dialog
    const dialog = $('#project-dialog');
    let current = -1, opener = null;
    function visibleList() { return PROJECTS.filter((p) => type === 'all' || p.types.indexOf(type) !== -1); }
    function show(id) {
      const list = visibleList();
      let i = list.findIndex((p) => p.id === id);
      const p = PROJECTS.find((x) => x.id === id);
      if (!p) return;
      if (i === -1) { type = 'all'; applyFilter(false); i = PROJECTS.findIndex((x) => x.id === id); }
      current = i;
      const set = (sel, html) => { const el = $(sel, dialog); if (el) el.innerHTML = html; };
      set('[data-pd-title]', esc(p.title));
      set('[data-pd-meta]', esc(p.area) + ' · ' + esc(p.zip) + ' · Finished ' + esc(p.finished));
      set('[data-pd-tags]', typeTags(p));
      set('[data-pd-summary]', esc(p.summary));
      set('[data-pd-before]', planArt(p.before, 'Plan before: ' + p.before.filter((s) => s[0] === 'label').map((s) => s[3]).join('')));
      set('[data-pd-after]', planArt(p.after, 'Plan after: ' + p.after.filter((s) => s[0] === 'label').map((s) => s[3]).join('')));
      set('[data-pd-scope]', p.scope.map((x) => '<li class="flex gap-2.5"><span class="mt-2.5 size-1.5 shrink-0 rounded-full bg-clay" aria-hidden="true"></span><span>' + esc(x) + '</span></li>').join(''));
      set('[data-pd-plants]', p.plants.map((x) => '<li class="tag">' + esc(x) + '</li>').join(''));
      set('[data-pd-size]', esc(p.size));
      set('[data-pd-weeks]', plural(p.weeks, 'week'));
      set('[data-pd-range]', esc(p.range));
      set('[data-pd-quote]', '“' + esc(p.quote.text) + '”');
      set('[data-pd-by]', esc(p.quote.by) + ', ' + esc(p.area));
      const vis = visibleList();
      set('[data-pd-pos]', (current + 1) + ' of ' + vis.length);
      try { window.history.replaceState(null, '', window.location.pathname + window.location.search + '#' + p.id); } catch (e) { /* file:// */ }
    }
    function open(id, from) {
      opener = from || null;
      show(id);
      if (!dialog.open) { if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', ''); }
      const t = $('[data-pd-title]', dialog);
      if (t) t.focus();
    }
    function step(d) {
      const vis = visibleList();
      if (!vis.length) return;
      current = (current + d + vis.length) % vis.length;
      show(vis[current].id);
    }
    grid.addEventListener('click', (e) => {
      const b = e.target.closest('[data-open-project]');
      if (b) open(b.getAttribute('data-open-project'), b);
    });
    $('[data-pd-prev]', dialog).addEventListener('click', () => step(-1));
    $('[data-pd-next]', dialog).addEventListener('click', () => step(1));
    $('[data-pd-close]', dialog).addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => {
      try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch (e) { /* file:// */ }
      const back = opener || (current >= 0 && $('[data-open-project="' + visibleList()[current].id + '"]', grid));
      if (back) back.focus();
      opener = null;
    });
    const hash = decodeURIComponent(window.location.hash.slice(1));
    if (hash && PROJECTS.some((p) => p.id === hash)) open(hash, null);
  })();

  /* ------------------------------------------------------------------
   * 12. Seasonal guide — this month on the calendar and the year wheel, FAQ topics
   * ------------------------------------------------------------------ */
  (function () {
    const m = +today.key.slice(5, 7);
    const card = $('[data-month-card="' + m + '"]');
    if (card) {
      card.classList.add('ring-4', 'ring-marigold', 'bg-marigold-soft/40');
      $$('[data-this-month]', card).forEach((el) => { el.hidden = false; });
    }
    $$('[data-wheel-month]').forEach((el) => el.classList.toggle('is-now', +el.getAttribute('data-wheel-month') === m));
    $$('[data-month-name]').forEach((el) => { el.textContent = MONTH_LONG[m - 1]; });
    $$('[data-jump-month]').forEach((el) => el.setAttribute('href', '#month-' + String(m).padStart(2, '0')));

    const filter = $('[data-faq-filter]');
    if (filter) {
      const items = $$('[data-faq-topic]');
      filter.addEventListener('click', (e) => {
        const b = e.target.closest('[data-topic]');
        if (!b) return;
        const t = b.getAttribute('data-topic');
        $$('[data-topic]', filter).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        let shown = 0;
        items.forEach((it) => { const on = t === 'all' || it.getAttribute('data-faq-topic') === t; it.hidden = !on; if (on) shown++; });
        const c = $('[data-faq-count]');
        if (c) c.textContent = plural(shown, 'question');
      });
    }
  })();

  /* ------------------------------------------------------------------
   * 13. Contact form — [data-contact-form]
   * ------------------------------------------------------------------ */
  (function () {
    const form = $('[data-contact-form]');
    if (!form) return;
    const topic = params.get('topic');
    if (topic && $('option[value="' + CSS.escape(topic) + '"]', form.elements.topic)) form.elements.topic.value = topic;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = (n) => String(form.elements[n].value || '').trim();
      let ok = true;
      ok = setError(form, 'name', v('name').length < 2 ? 'Enter your name.' : '') && ok;
      ok = setError(form, 'email', EMAIL.test(v('email')) ? '' : 'Enter an email address, like you@example.com.') && ok;
      ok = setError(form, 'phone', !v('phone') || US_PHONE.test(v('phone').replace(/[\s().-]/g, '')) ? '' : 'Enter a 10-digit US phone number, or leave it blank.') && ok;
      ok = setError(form, 'message', v('message').length < 10 ? 'Tell us a little more (10 characters or more).' : '') && ok;
      if (!ok) { focusFirstError(form); return; }
      /* Connect a form service here (see the estimate form above for a Formspree example) and show the
         confirmation only when it answers OK. */
      const done = $('[data-contact-success]');
      $$('[data-contact-name]', done).forEach((el) => { el.textContent = firstName(v('name')); });
      $$('[data-contact-ref]', done).forEach((el) => { el.textContent = reference('BL-'); });
      $$('[data-contact-by]', done).forEach((el) => { el.textContent = longDate(nextBusinessDay(today.key)); });
      form.hidden = true;
      done.hidden = false;
      $('[data-contact-success-title]', done).focus();
    });
    $$('input, textarea', form).forEach((el) => el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') setError(form, el.name, ''); }));
  })();

  // Footer year
  $$('[data-year]').forEach((el) => { el.textContent = today.key.slice(0, 4); });
})();
/* ---------- Back to top ----------
   A button that fades in after you scroll about one screen down. It returns to
   the top (instantly if the visitor prefers reduced motion) and moves keyboard
   focus to the main content. It lifts itself above toasts so they never overlap, and
   steps aside while an in-page "Back to top" link (e.g. in a footer) is on screen.
   Mark your own UI with data-back-to-top-avoid (lift above it) or data-back-to-top-hide
   (hide while covering it). To remove the button: delete this block and the .back-to-top
   styles in src/input.css. */
(function () {
  'use strict';
  if (document.querySelector('.back-to-top')) return;

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'back-to-top';
  btn.setAttribute('aria-label', 'Back to top');
  btn.title = 'Back to top';
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>';
  document.body.appendChild(btn);

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Fixed UI the button should never sit on top of (toasts, snackbars...).
  var AVOID = '[data-toast], #toast, .toast, [data-back-to-top-avoid]';
  var queued = false;

  function isShown(el) {
    var cs = window.getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.05;
  }

  // Lift the button above any visible avoid-element in the bottom-right corner.
  function lift() {
    var offset = 0;
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    Array.prototype.forEach.call(document.querySelectorAll(AVOID), function (el) {
      if (!isShown(el)) return;
      var r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      if (r.bottom > vh - 140 && r.right > vw - 96 && r.top < vh) offset = Math.max(offset, vh - r.top + 4);
    });
    btn.style.setProperty('--btt-lift', offset + 'px');
  }

  // In-page "Back to top" links (e.g. in a footer): hide the button while one is on screen.
  var inlineLinks = Array.prototype.filter.call(document.querySelectorAll('a'), function (a) {
    return /back to top/i.test(a.textContent);
  });
  function inlineLinkInView() {
    return inlineLinks.some(function (a) {
      var r = a.getBoundingClientRect();
      return r.width > 0 && r.top < window.innerHeight && r.bottom > 0;
    });
  }

  // Elements marked data-back-to-top-hide (e.g. a sticky sidebar with a form) hide the
  // button while it would sit on top of them.
  function coversHideZone() {
    var b = btn.getBoundingClientRect();
    return Array.prototype.some.call(document.querySelectorAll('[data-back-to-top-hide]'), function (el) {
      // Only while the element is pinned (sticky/fixed); in normal flow it just scrolls past.
      var pos = window.getComputedStyle(el).position;
      if (pos !== 'sticky' && pos !== 'fixed') return false;
      var r = el.getBoundingClientRect();
      return r.width > 0 && r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top;
    });
  }

  function update() {
    queued = false;
    btn.classList.toggle('is-visible', window.scrollY > window.innerHeight * 0.9 && !inlineLinkInView() && !coversHideZone());
    lift();
  }
  function schedule() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(update);
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  // Toasts animate in and out; re-check the lift whenever another element transitions.
  document.addEventListener('transitionrun', function (e) { if (e.target !== btn) schedule(); }, true);
  document.addEventListener('transitionend', function (e) { if (e.target !== btn) schedule(); }, true);
  update();

  // Send focus to the skip-link target (or <main>) so keyboard users start at the top.
  function focusTop() {
    var skip = Array.prototype.find.call(document.querySelectorAll('a[href^="#"]'), function (a) {
      return /skip/i.test(a.textContent) && a.getAttribute('href').length > 1;
    });
    var target = (skip && document.getElementById(skip.getAttribute('href').slice(1))) || document.querySelector('main');
    if (!target) return;
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.classList.add('back-to-top-target');
    target.focus({ preventScroll: true });
  }

  btn.addEventListener('click', function () {
    if (reduceMotion.matches) {
      window.scrollTo({ top: 0, behavior: 'auto' });
      focusTop();
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // Move focus once the smooth scroll has finished (with a fallback for older browsers).
    var done = false;
    function finish() {
      if (done) return;
      done = true;
      window.removeEventListener('scrollend', finish);
      focusTop();
    }
    if ('onscrollend' in window) window.addEventListener('scrollend', finish);
    window.setTimeout(finish, 1500);
  });
})();
