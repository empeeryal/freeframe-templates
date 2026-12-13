/* Vossberg Roof & Air (Rafter template) — all template JavaScript. Vanilla, no dependencies.
 *
 *  1. Data              business, hours, dispatch rules, seasons, roofing, heating and cooling, plans, financing,
 *                       service area, requests, projects, reviews, crew
 *  2. Helpers           DOM, storage, money, Central time, dates, closed days
 *  3. Header            sticky header, accessible mobile menu
 *  4. Reveal            fade content in as it scrolls into view
 *  5. Open now          office status, hours table, upcoming closures
 *  6. Emergency         "a tech can be there by …", worked out from now and the dispatch rules
 *  7. Seasons           this season's message, worked out from today
 *  8. Roofing           materials table, roof replacement estimator, storm damage checklist
 *  9. Heating/cooling   repair-or-replace helper, efficiency savings calculator
 * 10. Maintenance plans tier picker and the visit schedule for the next 12 months
 * 11. Financing         monthly payment calculator
 * 12. Service area      ZIP lookup, the ZIP list and the area map
 * 13. Request           four-step service request with a saved draft, ZIP check and time slots
 * 14. Projects          elevation drawings, type filter, reviews
 * 15. Crew              portraits on the about page
 * 16. Contact form
 * 17. Back to top       (separate block at the end of the file)
 */
(function () {
  'use strict';

  /* After Back or a reload the browser may put values it remembers into fields once this script has run, without
     telling it. afterRestore(fix) runs `fix` when the page was loaded afresh (not from the back/forward cache), so
     what the page shows matches the controls. */
  function afterRestore(fix) {
    window.addEventListener('pageshow', function (e) { if (!e.persisted) fix(); });
  }

  /* ------------------------------------------------------------------
   * 1. Data — times are "HH:MM" in TIME_ZONE. Weekday indexes: 0 = Sunday … 6 = Saturday.
   * ------------------------------------------------------------------ */
  const TIME_ZONE = 'America/Chicago';

  const BUSINESS = {
    name: 'Vossberg Roof & Air',
    phone: '(815) 555-0160',
    emergency: '(815) 555-0161',
    dispatcher: 'Rosetta'
  };

  // Office hours per weekday; null = closed all day. The emergency line answers around the clock, every day.
  const HOURS = [
    null,               // Sunday
    ['07:00', '17:30'], // Monday
    ['07:00', '17:30'],
    ['07:00', '17:30'],
    ['07:00', '17:30'],
    ['07:00', '17:30'], // Friday
    ['08:00', '12:00']  // Saturday
  ];

  // Holidays the office closes, worked out for any year in closedDays(). Emergency calls are still answered.
  const CLOSED_HOLIDAYS = ['new-year', 'memorial', 'independence', 'labor', 'thanksgiving', 'thanksgiving-friday', 'christmas-eve', 'christmas'];
  // One-off closures on top of the holidays, as { date: 'YYYY-MM-DD', label }.
  // Example: { date: '2027-02-19', label: 'Safety training day' }
  const EXTRA_CLOSED = [];

  // Emergency dispatch: who answers and how long they need to reach a core-area ZIP. The first rule that matches
  // the weekday and time (and isn't a closed day) wins; otherwise the on-call tech goes. The arrival time is
  // rounded up to the next quarter hour.
  const DISPATCH = [
    { days: [1, 2, 3, 4, 5], from: '07:00', to: '18:00', minutes: 90, crew: 'Day crew' },
    { days: [6], from: '08:00', to: '14:00', minutes: 120, crew: 'Saturday crew' }
  ];
  const ON_CALL = { minutes: 150, crew: 'On-call tech' };
  const ROUND_TO = 15;

  // The seasons on the home page. start: "MM-DD" the season begins (each runs to the next one's start).
  // In `booking`, {y:M} becomes the year of the next month M (1–12) from today, so it always names a month ahead.
  const SEASONS = [
    {
      id: 'spring', start: '03-01', name: 'AC tune-up season', months: 'March to mid-May',
      now: 'Condensers get cleaned and tested before the first 85-degree day, and roofs get looked over for what the winter did to them.',
      tasks: ['AC tune-ups: coils washed, refrigerant and capacitors checked', 'Roof inspections for lifted shingles and ice dam damage', 'Gutters cleared and downspouts reset', 'Heat pumps switched over and tested in cooling'],
      booking: 'Roof replacements for June {y:6} are booking now. The summer calendar fills by May.',
      cta: { label: 'Book an AC tune-up', href: 'schedule.html?service=tune-up' }
    },
    {
      id: 'storm', start: '05-15', name: 'Storm season', months: 'mid-May to mid-July',
      now: 'Hail and straight-line winds come through northern Illinois. After a storm we inspect roofs for free and take the photos your insurer will ask for.',
      tasks: ['Free storm and hail inspections with photos', 'Emergency tarping the same day', 'Missing shingles and torn flashing repaired', 'AC repairs during the first heat wave'],
      booking: 'Fall furnace tune-ups for October {y:10} are open to plan members now.',
      cta: { label: 'Book a storm inspection', href: 'schedule.html?service=storm' }
    },
    {
      id: 'summer', start: '07-15', name: 'Cooling and roofing season', months: 'mid-July to August',
      now: 'The busiest weeks for AC repair and for full roof replacements. No-cooling calls for older neighbors and babies go to the front of the line.',
      tasks: ['Same-day AC repair in the core area', 'Full tear-off roof replacements, most in one or two days', 'Attic ventilation added to cut upstairs heat', 'Heat pump and mini-split installs'],
      booking: 'Furnace tune-ups for September and October {y:10} are booking now.',
      cta: { label: 'Schedule an AC repair', href: 'schedule.html?service=no-cool' }
    },
    {
      id: 'fall', start: '09-01', name: 'Furnace tune-up season', months: 'September to November',
      now: 'Furnaces get cleaned, tested and checked for carbon monoxide before the first cold night. It is also the last good window to replace a roof before the snow.',
      tasks: ['Furnace and boiler tune-ups with a CO test', 'Heat exchangers inspected for cracks', 'Roof replacements before the snow flies', 'Humidifier pads, filters and thermostats changed'],
      booking: 'Winter roof repairs and ice dam visits run through February {y:2}. Plan members are seen first.',
      cta: { label: 'Book a furnace tune-up', href: 'schedule.html?service=tune-up' }
    },
    {
      id: 'winter', start: '12-01', name: 'Heating season', months: 'December to February',
      now: 'No-heat calls come first, day and night. We are also steaming ice dams off eaves and fixing the leaks they leave behind.',
      tasks: ['No-heat repairs answered around the clock', 'Furnace and boiler safety checks with a CO test', 'Ice dam steaming and attic ventilation fixes', 'Frozen condensate lines and flue pipes cleared'],
      booking: 'Spring AC tune-ups for April {y:4} open on March 1. Plan members are booked first.',
      cta: { label: 'Schedule a furnace repair', href: 'schedule.html?service=no-heat' }
    }
  ];

  /* Roofing. Prices are per square (100 sq ft of roof) installed, as a low and a high figure. waste: extra
     material for cuts, hips and starter rows. pitches: the roof pitches the material suits. */
  const ROOF_MATERIALS = {
    asphalt: {
      name: 'Architectural asphalt shingles', short: 'Asphalt shingles', low: 450, high: 575, waste: 0.10,
      pitches: ['low', 'standard', 'steep', 'vsteep'], life: '25–30 years', wind: '110–130 mph', hail: 'Class 3 on most lines',
      warranty: 'Lifetime limited (maker) + 10-year workmanship', best: 'Most Rockford homes. The best value per year of roof.'
    },
    impact: {
      name: 'Class 4 impact-resistant shingles', short: 'Impact-resistant shingles', low: 560, high: 700, waste: 0.10,
      pitches: ['low', 'standard', 'steep', 'vsteep'], life: '30–40 years', wind: '130 mph', hail: 'Class 4 (UL 2218)',
      warranty: 'Lifetime limited (maker) + 10-year workmanship', best: 'Streets that get hail. Many insurers give a premium discount.'
    },
    metal: {
      name: 'Standing-seam steel', short: 'Standing-seam metal', low: 1050, high: 1400, waste: 0.07,
      pitches: ['low', 'standard', 'steep', 'vsteep'], life: '40–60 years', wind: '140 mph and up', hail: 'Class 4; may dent',
      warranty: '40-year paint finish + 10-year workmanship', best: 'Sheds snow, lasts longest. Ranches, additions and cabins.'
    },
    membrane: {
      name: 'EPDM or TPO membrane', short: 'Flat-roof membrane', low: 700, high: 900, waste: 0.05,
      pitches: ['flat', 'low'], life: '20–30 years', wind: '90–120 mph (fully adhered)', hail: 'Good with a cover board',
      warranty: '20-year membrane + 10-year workmanship', best: 'Flat and low-slope roofs, porches and garages.'
    }
  };
  // factor: roof area per square foot of footprint at that pitch. labor: extra labor for steep work.
  const PITCHES = {
    flat: { name: 'Flat or low slope', detail: 'up to 2/12', factor: 1.00, labor: 1.00 },
    low: { name: 'Low', detail: '3/12 to 4/12', factor: 1.05, labor: 1.00 },
    standard: { name: 'Standard', detail: '5/12 to 7/12', factor: 1.15, labor: 1.00 },
    steep: { name: 'Steep', detail: '8/12 to 9/12', factor: 1.25, labor: 1.12 },
    vsteep: { name: 'Very steep', detail: '10/12 and up', factor: 1.42, labor: 1.25 }
  };
  // Staging, safety lines and the extra carry for taller houses, on the whole job.
  const STORIES = { 1: 1.00, 2: 1.08, 3: 1.18 };
  const OVERHANG = 1.08;                       // eaves and rakes add about 8% to the footprint
  const TEAR_OFF = { low: 60, high: 75 };      // per square, per layer torn off and hauled
  const ROOF_FIXED = 650;                      // City of Rockford permit, dumpster and cleanup
  const DECKING_SHEET = 95;                    // each sheet of rotten decking replaced (not in the range)
  const FOOTPRINT = { min: 600, max: 6000, step: 50, def: 1600 };
  const ROUND_ESTIMATE = 50;

  // The storm damage checklist on roofing.html. urgent: water is getting in, so call now.
  const STORM_SIGNS = [
    { id: 'granules', text: 'Shingle granules piled at the downspouts', where: 'outside' },
    { id: 'missing', text: 'Missing, lifted or creased shingles', where: 'outside' },
    { id: 'dents', text: 'Dents in gutters, vents or the AC condenser fins', where: 'outside' },
    { id: 'bruises', text: 'Dark round spots where hail knocked granules off', where: 'outside' },
    { id: 'flashing', text: 'Bent or loose flashing at the chimney or walls', where: 'outside' },
    { id: 'debris', text: 'Branches or a tree limb on the roof', where: 'outside' },
    { id: 'stains', text: 'New water stains on ceilings or upstairs walls', where: 'inside' },
    { id: 'attic', text: 'Daylight or damp insulation in the attic', where: 'inside' },
    { id: 'drip', text: 'Water dripping inside right now', where: 'inside', urgent: true }
  ];

  // Heating and cooling: typical service life in years, for the repair-or-replace helper.
  const SYSTEMS = {
    furnace: { name: 'Gas furnace', life: 18 },
    ac: { name: 'Central air conditioner', life: 15, refrigerant: true },
    heatpump: { name: 'Heat pump', life: 14, refrigerant: true },
    boiler: { name: 'Boiler', life: 25 }
  };
  // The $5,000 rule: age × repair cost. Over REPLACE_AT, replacing usually makes more sense; from CLOSE_CALL_AT
  // up to REPLACE_AT it's a close call. R22_BEFORE: systems installed before this year may use R-22 refrigerant.
  const REPLACE_AT = 5000;
  const CLOSE_CALL_AT = 4000;
  const R22_BEFORE = 2010;

  // Plans: membership tiers. visits: ids from PLAN_VISITS. discount: % off repairs.
  const PLANS = {
    essential: { name: 'Essential', month: 17, year: 189, discount: 10, visits: ['startup', 'ac', 'furnace'], perks: ['Spring AC and fall furnace tune-ups', 'CO test at every heating visit', '10% off repairs', 'Members booked first in a heat wave or cold snap'] },
    plus: { name: 'Comfort Plus', month: 26, year: 289, discount: 15, visits: ['startup', 'ac', 'furnace', 'filters', 'roof-fall'], perks: ['Everything in Essential', 'Filters delivered four times a year', 'Fall roof and gutter check', '15% off repairs', 'No after-hours trip charge'] },
    whole: { name: 'Whole House', month: 36, year: 399, discount: 20, visits: ['startup', 'ac', 'furnace', 'filters', 'roof-spring', 'roof-fall'], perks: ['Everything in Comfort Plus', 'Spring roof check after the thaw', '20% off repairs', 'Arrival within 2 hours, any time, in the core area', 'Two extra years of labor coverage on new equipment'] }
  };
  /* Plan visits. Each recurring one falls on the nth weekday of its months (moved to the next business day if
     that's a closed day). startup: the first `weekday` at least `days` days after joining. kind: the color on the
     calendar. */
  const PLAN_VISITS = {
    startup: { name: 'Startup safety check', kind: 'hvac', startup: { weekday: 2, days: 7 }, note: 'The system that’s in season, checked top to bottom' },
    ac: { name: 'Spring AC tune-up', kind: 'cool', months: [4], weekday: 2, n: 2, note: 'Coils washed, refrigerant, capacitor and drain checked' },
    furnace: { name: 'Fall furnace tune-up', kind: 'heat', months: [10], weekday: 2, n: 2, note: 'Burners, flame sensor, heat exchanger and a CO test' },
    filters: { name: 'Filter delivery', kind: 'filter', months: [1, 4, 7, 10], weekday: 1, n: 1, note: 'The right size, left at your door' },
    'roof-spring': { name: 'Spring roof check', kind: 'roof', months: [5], weekday: 4, n: 2, note: 'Shingles, flashing and vents after the thaw' },
    'roof-fall': { name: 'Fall roof and gutter check', kind: 'roof', months: [11], weekday: 4, n: 1, note: 'Gutters cleared, flashing sealed before snow' }
  };
  // Months the startup check looks at the heating system (the rest of the year, cooling).
  const HEATING_MONTHS = [10, 11, 12, 1, 2, 3, 4];

  // Financing calculator.
  const FINANCE = { min: 1000, max: 60000, step: 250, def: 12000, aprDef: 8.99, aprMax: 29.99, terms: [24, 36, 60, 84, 120], termDef: 60 };

  /* Service area by ZIP code. zone: 'core' (same-day service, 24/7 emergencies at the times in DISPATCH) or 'ext'
     (next-business-day service calls; emergencies add ZONES.ext.extra minutes). x, y: the tile on the area map. */
  const ZONES = {
    core: { name: 'Core area', extra: 0, note: 'Same-day service calls and 24/7 emergency response.' },
    ext: { name: 'Outer area', extra: 45, note: 'Service calls from the next business day; emergencies add about 45 minutes of drive time. Roofing works the same as in town.' }
  };
  const SERVICE_AREA = {
    '61111': { place: 'Loves Park', areas: 'Loves Park', zone: 'core', x: 3, y: 1 },
    '61115': { place: 'Machesney Park', areas: 'Machesney Park', zone: 'core', x: 3, y: 0 },
    '61103': { place: 'Rockford', areas: 'Sinnissippi, Edgebrook', zone: 'core', x: 2, y: 1 },
    '61101': { place: 'Rockford', areas: 'West Side, Ellis Heights', zone: 'core', x: 1, y: 2 },
    '61102': { place: 'Rockford', areas: 'Southwest, Montague', zone: 'core', x: 1, y: 3 },
    '61104': { place: 'Rockford', areas: 'Haight Village, Midtown', zone: 'core', x: 2, y: 3 },
    '61107': { place: 'Rockford', areas: 'Edgewater, East State', zone: 'core', x: 3, y: 2 },
    '61114': { place: 'Rockford', areas: 'Spring Creek, Northeast', zone: 'core', x: 4, y: 1 },
    '61108': { place: 'Rockford', areas: 'Rolling Green, Kimberwood', zone: 'core', x: 4, y: 3 },
    '61109': { place: 'Rockford', areas: 'Kishwaukee, Southeast', zone: 'core', x: 3, y: 4 },
    '61016': { place: 'Cherry Valley', areas: 'Cherry Valley', zone: 'core', x: 5, y: 3 },
    '61073': { place: 'Roscoe', areas: 'Roscoe', zone: 'ext', x: 3, y: -1 },
    '61072': { place: 'Rockton', areas: 'Rockton', zone: 'ext', x: 2, y: -1 },
    '61080': { place: 'South Beloit', areas: 'South Beloit', zone: 'ext', x: 4, y: -1 },
    '61065': { place: 'Poplar Grove', areas: 'Poplar Grove', zone: 'ext', x: 5, y: 0 },
    '61008': { place: 'Belvidere', areas: 'Belvidere', zone: 'ext', x: 6, y: 2 },
    '61063': { place: 'Pecatonica', areas: 'Pecatonica', zone: 'ext', x: 0, y: 2 },
    '61024': { place: 'Durand', areas: 'Durand', zone: 'ext', x: 0, y: 0 },
    '61011': { place: 'Caledonia', areas: 'Caledonia', zone: 'ext', x: 5, y: -1 }
  };

  /* The service request on schedule.html. group: 'hvac' or 'roof'. emergency: can be sent as an emergency.
     estimate: a free estimate visit (the slot is when we come to measure up). */
  const REQUEST_SERVICES = {
    'no-heat': { name: 'No heat or furnace repair', group: 'hvac', emergency: true },
    'no-cool': { name: 'No cooling or AC repair', group: 'hvac', emergency: true },
    'tune-up': { name: 'Tune-up or plan visit', group: 'hvac' },
    'hvac-estimate': { name: 'New furnace, AC or heat pump', group: 'hvac', estimate: true },
    'roof-leak': { name: 'Roof leak or repair', group: 'roof', emergency: true },
    'roof-estimate': { name: 'Roof replacement estimate', group: 'roof', estimate: true },
    storm: { name: 'Storm or hail inspection', group: 'roof', estimate: true }
  };
  const URGENCY = { emergency: 'Emergency', soon: 'This week', flexible: 'I’m flexible' };
  const CONTACT_BY = { call: 'Phone call', text: 'Text message', email: 'Email' };
  // Arrival windows. Saturday has the first two only. A window today needs SLOT_LEAD minutes' notice.
  const SLOT_WINDOWS = [['08:00', '10:00'], ['10:00', '12:00'], ['12:00', '14:00'], ['14:00', '16:00']];
  const SATURDAY_WINDOWS = 2;
  const SLOT_DAYS = 6;
  const SLOT_LEAD = 120;
  const MAX_PHOTOS = 6;

  const STORE_DRAFT = 'rafter:request-draft';
  const STORE_ZIP = 'rafter:zip';
  const STORE_STORM = 'rafter:storm-checklist';
  const STORE_ROOF = 'rafter:roof-estimate';

  // Project types for the filter on projects.html (?type=<id>).
  const PROJECT_TYPES = { all: 'All work', roof: 'Roofing', storm: 'Storm repair', heat: 'Heating', cool: 'Cooling' };

  /* Projects on projects.html, each drawn by houseArt() as a front elevation:
       roof: 'gable' | 'hip' | 'flat' | 'saltbox'    material: a ROOF_MATERIALS id    stories: 1 or 2
       equip: any of 'condenser', 'heatpump', 'furnace', 'boiler', 'ducts', 'chimney', 'skylight', 'minisplit'
       fresh: what was new on the job ('roof' and/or equipment ids), drawn in red.
     month: the month the job was finished; the year is worked out from today (see section 14). */
  const PROJECTS = [
    { id: 'churchills-grove-tearoff', title: 'Two-layer tear-off on a 1920s foursquare', type: 'roof', area: 'Churchill’s Grove', zip: '61104', month: 10, days: 2, size: '31 squares, 10/12 pitch',
      summary: 'Two layers of old shingles came off a steep foursquare. We replaced 14 sheets of decking, added ice and water shield at every eave and valley, and ridge-vented the attic.',
      scope: ['Two layers torn off to the boards', '14 sheets of rotten decking replaced', 'Ice and water shield 24 inches past the wall', 'Architectural shingles with a continuous ridge vent'],
      house: { roof: 'hip', material: 'asphalt', stories: 2, equip: ['chimney'], fresh: ['roof'] } },
    { id: 'edgewater-hail', title: 'Hail claim: roof, gutters and condenser fins', type: 'storm', area: 'Edgewater', zip: '61107', month: 7, days: 1, size: '24 squares, gutters, condenser coil',
      summary: 'A June hailstorm bruised the shingles and flattened the condenser fins. We photographed everything for the adjuster and replaced the roof with Class 4 shingles.',
      scope: ['Storm inspection with 60 dated photos', 'Met the adjuster on the roof', 'Class 4 impact-resistant shingles', 'Seamless gutters and the condenser coil combed and tested'],
      house: { roof: 'gable', material: 'impact', stories: 1, equip: ['condenser'], fresh: ['roof', 'condenser'] } },
    { id: 'haight-village-boiler', title: 'Boiler swap in a Haight Village two-flat', type: 'heat', area: 'Haight Village', zip: '61104', month: 1, days: 2, size: '96% AFUE condensing boiler',
      summary: 'A 1968 cast-iron boiler cracked in a January cold snap. We kept the radiators, put in a wall-hung condensing boiler and had heat back on by the second evening.',
      scope: ['Space heaters lent for the first night', 'Old boiler cut out and hauled', 'Condensing boiler with outdoor reset control', 'Every radiator bled and balanced'],
      house: { roof: 'gable', material: 'asphalt', stories: 2, equip: ['boiler', 'chimney'], fresh: ['boiler'] } },
    { id: 'rolling-green-heat-pump', title: 'Cold-climate heat pump with gas backup', type: 'heat', area: 'Rolling Green', zip: '61108', month: 11, days: 2, size: '3-ton heat pump, 80,000 BTU furnace',
      summary: 'A dual-fuel system for a ranch: the heat pump heats down to about 5°F and the furnace takes over below that. The first gas bills came in about a third lower.',
      scope: ['Load calculation room by room', 'Cold-climate heat pump on a raised pad above the snow line', 'Two-stage furnace as backup', 'Smart thermostat set for the switch-over point'],
      house: { roof: 'hip', material: 'asphalt', stories: 1, equip: ['heatpump', 'furnace', 'ducts'], fresh: ['heatpump', 'furnace'] } },
    { id: 'spring-creek-metal', title: 'Standing-seam roof on a lake-style ranch', type: 'roof', area: 'Spring Creek', zip: '61114', month: 9, days: 4, size: '27 squares of 24-gauge steel',
      summary: 'The owners wanted their last roof. Charcoal standing-seam steel with snow guards over the walk and a new skylight in the great room.',
      scope: ['One layer torn off, new synthetic underlayment', '24-gauge standing seam with hidden fasteners', 'Snow guards over the entry and the deck', 'New curb-mounted skylight, flashed in'],
      house: { roof: 'gable', material: 'metal', stories: 1, equip: ['skylight'], fresh: ['roof', 'skylight'] } },
    { id: 'midtown-flat-roof', title: 'TPO roof on a Midtown corner shop', type: 'roof', area: 'Midtown', zip: '61104', month: 5, days: 3, size: '18 squares, tapered insulation',
      summary: 'Ponding water had rotted the deck under a 30-year-old built-up roof. Tapered insulation now drains every square foot to new scuppers.',
      scope: ['Built-up roof torn off, deck repaired', 'Tapered polyiso insulation to the drains', 'Fully adhered white TPO', 'New scuppers and downspouts'],
      house: { roof: 'flat', material: 'membrane', stories: 2, equip: ['condenser'], fresh: ['roof'] } },
    { id: 'loves-park-ac', title: 'Central air for a house that never had it', type: 'cool', area: 'Loves Park', zip: '61111', month: 6, days: 3, size: '2.5-ton, 16 SEER2, new ductwork',
      summary: 'A 1950s Cape Cod with radiators and window units. We ran compact ducts through closets and the attic and set a quiet condenser on the side yard.',
      scope: ['Ductwork through two closets and the attic', 'Attic air handler with a float switch', 'Variable-speed condenser, 16 SEER2', 'Window units recycled for the owners'],
      house: { roof: 'saltbox', material: 'asphalt', stories: 2, equip: ['condenser', 'ducts'], fresh: ['condenser', 'ducts'] } },
    { id: 'machesney-ice-dam', title: 'Ice dam leak fixed at the source', type: 'storm', area: 'Machesney Park', zip: '61115', month: 2, days: 1, size: 'Eaves, attic baffles and insulation',
      summary: 'Water came through a bedroom ceiling every thaw. We steamed the dam, then fixed the cause: blocked soffit vents and thin attic insulation.',
      scope: ['Ice dam steamed off (never chipped)', 'Eave shingles lifted, ice and water shield added', 'Baffles at every rafter bay', 'Attic insulation brought up to R-49'],
      house: { roof: 'gable', material: 'asphalt', stories: 1, equip: ['ducts'], fresh: ['roof'] } },
    { id: 'cherry-valley-furnace', title: 'Furnace and AC replaced together', type: 'cool', area: 'Cherry Valley', zip: '61016', month: 4, days: 1, size: '96% AFUE furnace, 3-ton AC',
      summary: 'A 22-year-old furnace and AC on R-22. Both were replaced in one day with matched equipment and a new pad, line set and thermostat.',
      scope: ['Old R-22 refrigerant recovered', 'Variable-speed furnace, 96% AFUE', '3-ton condenser on a new composite pad', 'New line set, disconnect and thermostat'],
      house: { roof: 'hip', material: 'asphalt', stories: 2, equip: ['furnace', 'condenser', 'ducts'], fresh: ['furnace', 'condenser'] } },
    { id: 'south-beloit-garage', title: 'Mini-split and roof on a converted garage', type: 'cool', area: 'South Beloit', zip: '61080', month: 8, days: 3, size: 'Single-zone mini-split, 9 squares',
      summary: 'A detached garage became a studio. New shingles, a ridge vent and a single-zone ductless heat pump that heats and cools without touching the house system.',
      scope: ['Roof torn off and re-shingled', 'Ridge and soffit venting', '12,000 BTU ductless heat pump', 'Line set in a painted cover up the wall'],
      house: { roof: 'gable', material: 'asphalt', stories: 1, equip: ['minisplit'], fresh: ['roof', 'minisplit'] } }
  ];

  // Reviews on projects.html and the home page. after: days after the 1st of the month the job at that area was
  // finished; the year is worked out from today (see datedWork below), so the newest review is never years old.
  const REVIEWS = [
    { by: 'Hortense S.', area: 'Churchill’s Grove', type: 'roof', stars: 5, after: 27, text: 'Two layers off, fourteen sheets of decking, and they still finished in two days. Casimir sent photos of every rotten board before replacing it.' },
    { by: 'Desirée and Pat O.', area: 'Edgewater', type: 'storm', stars: 5, after: 20, text: 'Thora met our adjuster on the roof and had the photos ready. The claim was approved the same week. No pressure, no door-knocking.' },
    { by: 'Ruperta T.', area: 'Haight Village', type: 'heat', stars: 5, after: 18, text: 'Our boiler died on the coldest night of the year. Jovanni was here by eleven with space heaters and had the new one running the next evening.' },
    { by: 'Malachi W.', area: 'Rolling Green', type: 'heat', stars: 5, after: 31, text: 'They talked me out of the biggest unit and explained why. The heat pump runs quiet and our gas bill dropped a lot.' },
    { by: 'Birgit and Gordon K.', area: 'Spring Creek', type: 'roof', stars: 5, after: 29, text: 'The metal roof looks sharp and the snow slides right off. The crew cleaned the yard with a magnet twice a day.' },
    { by: 'Tavita L.', area: 'Midtown', type: 'roof', stars: 4, after: 34, text: 'No more puddles on the shop roof. It took a day longer than planned because of rain, but they called every morning to say where things stood.' },
    { by: 'Bernadine F.', area: 'Loves Park', type: 'cool', stars: 5, after: 25, text: 'Seventy years without central air in this house. They hid the ducts so well my daughter asked where the vents came from.' },
    { by: 'Eldon R.', area: 'Machesney Park', type: 'storm', stars: 5, after: 23, text: 'Other companies wanted to sell me heat cables. Vossberg went in the attic and fixed why the ice was forming. Dry ceiling all spring.' },
    { by: 'Fitzgerald D.', area: 'Cherry Valley', type: 'cool', stars: 5, after: 16, text: 'Both systems swapped in one day, and Viggo walked me through the thermostat before he left. The plan membership pays for itself.' },
    { by: 'Emeka J.', area: 'South Beloit', type: 'cool', stars: 4, after: 28, text: 'The studio stays comfortable even on the hottest days. The line cover took a second trip to match the siding, and they came back without charging.' }
  ];

  /* The crew on about.html, each drawn by portrait(). skin, hair: CSS colors; style: 'short' | 'long' | 'bun' |
     'curly' | 'bald'; hat: 'cap' | 'hard' | ''; glasses, beard: true/false; shirt: a CSS color. */
  const CREW = [
    { name: 'Ebba Vossberg', role: 'Owner, licensed roofing contractor', since: 1998, note: 'Gunnar’s daughter. Ebba runs the company, prices every roof herself and still climbs the ones with problems.', look: { skin: '#f1c9a5', hair: '#c9a15a', style: 'bun', hat: '', glasses: true, beard: false, shirt: '#dbe4ec' } },
    { name: 'Viggo Vossberg', role: 'Heating and cooling manager', since: 2001, note: 'NATE-certified in gas heat and heat pumps. Viggo trains every tech and takes the hardest diagnosis calls.', look: { skin: '#eebd96', hair: '#8a6a3a', style: 'short', hat: 'cap', glasses: false, beard: true, shirt: '#c0291a' } },
    { name: 'Casimir Kalinowski', role: 'Roofing foreman', since: 2006, note: 'Runs the tear-off crew. Casimir photographs every bad sheet of decking before it comes off, so you see what you pay for.', look: { skin: '#e0a985', hair: '#3b2a20', style: 'short', hat: 'hard', glasses: false, beard: false, shirt: '#f3a817' } },
    { name: 'Jovanni Ozuna', role: 'Lead service technician', since: 2012, note: 'EPA 608 Universal and NATE certified. Jovanni is the name you’ll hear most on cold January nights.', look: { skin: '#a9744f', hair: '#1d1712', style: 'curly', hat: '', glasses: false, beard: true, shirt: '#1c7343' } },
    { name: 'Thora Quill', role: 'Roof estimator and insurance claims', since: 2016, note: 'A former claims adjuster. Thora measures the roof, writes the estimate and meets your adjuster on the roof if you want her to.', look: { skin: '#7a4b31', hair: '#1a1210', style: 'long', hat: '', glasses: true, beard: false, shirt: '#0d1b2a' } },
    { name: 'Rosetta Dorrance', role: 'Dispatch and office', since: 2009, note: 'Answers the phone, books the windows and knows where every truck is. If you call before noon, Rosetta usually has you on today’s board.', look: { skin: '#c68b62', hair: '#6b6b6b', style: 'curly', hat: '', glasses: true, beard: false, shirt: '#4b5b6c' } }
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

  // localStorage, or an in-memory stand-in when the browser blocks it (a sandboxed iframe, strict privacy
  // settings): saved state then lasts for this page view instead of the feature doing nothing.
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
  const plural = (n, one, many) => n.toLocaleString('en-US') + ' ' + (n === 1 ? one : (many || one + 's'));
  const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
  const cents = (n) => '$' + (Math.round(n * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const num = (n) => Math.round(n).toLocaleString('en-US');
  const roundTo = (n, step) => Math.round(n / step) * step;
  const set = (sel, text, root) => $$(sel, root).forEach((el) => { el.textContent = text; });

  function toMin(hhmm) { const p = hhmm.split(':'); return +p[0] * 60 + +p[1]; }
  // Minutes after midnight to 12-hour clock times: "7am", "5:30pm", "noon", "midnight".
  function clock(min) {
    const h = Math.floor(min / 60) % 24, m = min % 60;
    if (h === 12 && !m) return 'noon';
    if (h === 0 && !m) return 'midnight';
    return (h % 12 || 12) + (m ? ':' + String(m).padStart(2, '0') : '') + (h < 12 ? 'am' : 'pm');
  }

  const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTH_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  // Calendar dates are "YYYY-MM-DD" keys, worked out in UTC so clock changes never shift a day.
  const keyOf = (y, m, d) => y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  function dateOfKey(key) { const p = key.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2], 12)); }
  const keyOfDate = (d) => keyOf(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  function addDays(key, n) { const d = dateOfKey(key); d.setUTCDate(d.getUTCDate() + n); return keyOfDate(d); }
  const weekday = (key) => dateOfKey(key).getUTCDay();
  const monthOf = (key) => +key.slice(5, 7);
  const yearOf = (key) => +key.slice(0, 4);
  // A real calendar date in YYYY-MM-DD form (rejects 2026-02-30).
  function validKey(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const p = s.split('-');
    return +p[1] >= 1 && +p[1] <= 12 && keyOfDate(dateOfKey(s)) === s;
  }
  const shortDate = (key) => { const d = dateOfKey(key); return DAY[d.getUTCDay()] + ', ' + MONTH[d.getUTCMonth()] + ' ' + d.getUTCDate(); };
  const longDate = (key) => { const d = dateOfKey(key); return DAY_LONG[d.getUTCDay()] + ', ' + MONTH_LONG[d.getUTCMonth()] + ' ' + d.getUTCDate(); };
  const monthDay = (key) => MONTH[monthOf(key) - 1] + ' ' + (+key.slice(8));
  const usDate = (key) => monthDay(key) + ', ' + key.slice(0, 4);

  // Wall-clock time in Rockford (TIME_ZONE), whatever the visitor's own time zone is.
  const tzParts = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  function partsAt(date) {
    const o = {};
    tzParts.formatToParts(date).forEach((p) => { o[p.type] = p.value; });
    return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour % 24, min: +o.minute };
  }
  // ?now=2027-03-15T10:30 previews the site at a Central date and time (seasons, dispatch, hours, slots, plans).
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

  // The days the office is closed in a year, as { "YYYY-MM-DD": name }. A holiday on a Sunday is observed on the
  // Monday after. One on a Saturday closes that Saturday (the office opens Saturday mornings) and is observed on
  // the Friday before. Christmas Eve is only taken on a weekday.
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
    // New Year's Day on a Saturday is observed on Friday, December 31 of the year before.
    if (on('new-year') && weekday(keyOf(y + 1, 1, 1)) === 6) put(keyOf(y, 12, 31), "New Year's Day (observed)");
    EXTRA_CLOSED.forEach((x) => { if (validKey(x.date) && x.date.slice(0, 4) === String(y)) put(x.date, x.label); });
    closedCache[y] = out;
    return out;
  }
  function closedReason(key) {
    const c = closedDays(yearOf(key));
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
  function yearOfNext(m) { const y = yearOf(today.key); return m >= monthOf(today.key) ? y : y + 1; }
  const fillYears = (s) => s.replace(/\{y:(\d{1,2})\}/g, (all, m) => String(yearOfNext(+m)));

  function setError(form, name, msg) {
    const el = $('[data-error="' + name + '"]', form);
    if (el) el.textContent = msg || '';
    $$('[name="' + name + '"]', form).forEach((input) => {
      if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    });
    return !msg;
  }
  // The first invalid field in document order.
  function focusFirstError(form) {
    const bad = $('[aria-invalid="true"]', form);
    if (bad) bad.focus();
  }
  // A short reference like VR-7K2Q for requests (no 0/O or 1/I).
  function reference(prefix) {
    const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    let s = '';
    for (let i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return prefix + s;
  }
  const firstName = (name) => name.trim().split(/\s+/)[0];
  // A ZIP code's place in the service area: { kind: 'core' | 'ext' | 'out' | 'invalid' | 'empty', zip, area }.
  function zipInfo(raw) {
    const zip = String(raw || '').trim();
    if (!zip) return { kind: 'empty', zip: '' };
    if (!/^\d{5}$/.test(zip)) return { kind: 'invalid', zip: zip };
    if (hasOwn(SERVICE_AREA, zip)) return { kind: SERVICE_AREA[zip].zone, zip: zip, area: SERVICE_AREA[zip] };
    return { kind: 'out', zip: zip };
  }
  const CHECK_ICON = '<svg viewBox="0 0 20 20" class="mt-1 size-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="square" aria-hidden="true" focusable="false"><path d="m4 10 4 4 8-9"/></svg>';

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
  const revealIO = ('IntersectionObserver' in window) ? new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-visible'); revealIO.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 }) : null;
  function watchReveal(els) {
    const show = (el) => el.classList.add('is-visible');
    if (reduceMotion || !revealIO) { els.forEach(show); return; }
    els.forEach((el, i) => { el.style.transitionDelay = Math.min(i % 4, 3) * 70 + 'ms'; revealIO.observe(el); });
  }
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
      if (i === 0) return 'at ' + clock(h[0]) + ' today';
      return (i === 1 ? 'tomorrow' : DAY_LONG[weekday(k)]) + ' at ' + clock(h[0]);
    }
    return 'soon';
  }
  function officeStatus() {
    const h = hoursOn(today.key);
    if (h && today.mins >= h[0] && today.mins < h[1]) return { open: true, text: 'Office open until ' + clock(h[1]) + ' today' };
    const reason = closedReason(today.key);
    return { open: false, text: (reason ? 'Office closed for ' + reason : 'Office closed') + ' · opens ' + nextOpening(today.key, today.mins) };
  }
  (function () {
    const s = officeStatus();
    $$('[data-status]').forEach((el) => {
      el.setAttribute('data-state', s.open ? 'open' : 'closed');
      set('[data-status-text]', s.text, el);
    });
    // Hours table: today's row marked.
    $$('[data-hours-day]').forEach((row) => {
      if (+row.getAttribute('data-hours-day') === today.day) {
        row.classList.add('bg-amber-soft');
        $$('[data-today-tag]', row).forEach((t) => { t.hidden = false; });
      }
    });
    // Upcoming closures: the next five closed days from today.
    $$('[data-closures]').forEach((list) => {
      const items = [];
      for (let i = 0; i < 400 && items.length < 5; i++) {
        const k = addDays(today.key, i), why = closedReason(k);
        if (why) items.push('<li class="flex items-baseline justify-between gap-4 border-b border-line py-2.5 last:border-0"><span class="font-bold">' + esc(why) + '</span><span class="shrink-0 text-steel">' + esc(shortDate(k)) + (yearOf(k) !== yearOf(today.key) ? ', ' + yearOf(k) : '') + '</span></li>');
      }
      list.innerHTML = items.join('');
    });
    // The holiday rules, written out for this year.
    $$('[data-holiday-year]').forEach((el) => { el.textContent = String(yearOf(today.key)); });
  })();

  /* ------------------------------------------------------------------
   * 6. Emergency — "a tech can be there by …" for a core-area ZIP, plus `extra` drive minutes
   * ------------------------------------------------------------------ */
  function dispatchNow() {
    if (!closedReason(today.key)) {
      for (let i = 0; i < DISPATCH.length; i++) {
        const r = DISPATCH[i];
        if (r.days.indexOf(today.day) !== -1 && today.mins >= toMin(r.from) && today.mins < toMin(r.to)) return r;
      }
    }
    return ON_CALL;
  }
  function eta(extra) {
    const rule = dispatchNow();
    const minutes = rule.minutes + (extra || 0);
    const at = Math.ceil((today.mins + minutes) / ROUND_TO) * ROUND_TO;
    const dayOffset = Math.floor(at / 1440);
    const when = dayOffset === 0 ? 'today' : dayOffset === 1 ? 'tomorrow' : DAY_LONG[weekday(addDays(today.key, dayOffset))];
    return { crew: rule.crew, minutes: minutes, time: clock(at % 1440), when: when, text: clock(at % 1440) + ' ' + when };
  }
  // 90 -> "90 minutes", 120 -> "2 hours", 150 -> "2½ hours", 195 -> "3 hours 15 minutes".
  function duration(m) {
    if (m < 120) return m + ' minutes';
    const h = Math.floor(m / 60), r = m % 60;
    return r === 0 ? h + ' hours' : r === 30 ? h + '½ hours' : h + ' hours ' + r + ' minutes';
  }
  (function () {
    const e = eta(0);
    set('[data-eta]', e.text);
    set('[data-eta-crew]', e.crew);
    set('[data-eta-window]', duration(e.minutes));
    // The dispatch rules table: the row in force now is marked.
    const active = dispatchNow();
    $$('[data-dispatch-row]').forEach((row) => {
      const id = row.getAttribute('data-dispatch-row');
      const on = id === 'oncall' ? active === ON_CALL : DISPATCH[+id] === active;
      row.classList.toggle('bg-amber-soft', on);
      $$('[data-now-tag]', row).forEach((t) => { t.hidden = !on; });
    });
  })();

  /* ------------------------------------------------------------------
   * 7. Seasons — [data-season] blocks get the current season's text and drawing
   * ------------------------------------------------------------------ */
  // Small line drawings for each season (64 × 64).
  const SEASON_ART = {
    spring: '<rect x="8" y="22" width="48" height="34" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="32" cy="39" r="12" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M32 39 32 28M32 39l10 5M32 39l-10 5" stroke="var(--color-signal)" stroke-width="3" stroke-linecap="square"/><path d="M14 22V14h36v8" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M4 60h56" stroke="currentColor" stroke-width="3"/>',
    storm: '<path d="M14 30a10 10 0 0 1 4-19 13 13 0 0 1 25 2 9 9 0 0 1 7 17Z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="m34 32-8 12h8l-6 12" fill="none" stroke="var(--color-signal)" stroke-width="3.5" stroke-linecap="square"/><g fill="currentColor"><circle cx="16" cy="42" r="3"/><circle cx="46" cy="40" r="3"/><circle cx="50" cy="52" r="3"/><circle cx="12" cy="54" r="3"/></g>',
    summer: '<circle cx="18" cy="16" r="8" fill="none" stroke="var(--color-signal)" stroke-width="3"/><path d="M18 2v4M18 26v4M4 16h4M28 16h4" stroke="var(--color-signal)" stroke-width="3"/><path d="M6 58 32 34l26 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linejoin="miter"/><path d="M14 51h36M20 45h24M26 39h12" stroke="currentColor" stroke-width="2"/>',
    fall: '<rect x="16" y="8" width="32" height="50" fill="none" stroke="currentColor" stroke-width="3"/><path d="M16 22h32" stroke="currentColor" stroke-width="2.5"/><path d="M32 52c-7 0-9-7-5-12 1 4 4 4 4 1 0-5 3-8 6-10-1 5 5 8 5 13 0 5-4 8-10 8Z" fill="var(--color-signal)"/><path d="M22 14h4M30 14h4M38 14h4" stroke="currentColor" stroke-width="2.5"/>',
    winter: '<path d="M32 4v56M8 18l48 28M8 46l48-28" stroke="currentColor" stroke-width="3"/><path d="M26 8l6 6 6-6M26 56l6-6 6 6M8 26l8-2-2-8M56 38l-8 2 2 8M8 38l8 2-2 8M56 26l-8-2 2-8" fill="none" stroke="var(--color-signal)" stroke-width="2.5"/>'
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
    let nextStart = yearOf(today.key) + '-' + next.start;
    if (nextStart <= today.key) nextStart = (yearOf(today.key) + 1) + '-' + next.start;
    blocks.forEach((root) => {
      set('[data-season-name]', s.name, root);
      set('[data-season-months]', s.months, root);
      set('[data-season-now]', s.now, root);
      set('[data-season-booking]', fillYears(s.booking), root);
      set('[data-season-next]', next.name, root);
      set('[data-season-next-date]', MONTH_LONG[monthOf(nextStart) - 1] + ' ' + (+nextStart.slice(8)), root);
      $$('[data-season-art]', root).forEach((el) => { el.innerHTML = SEASON_ART[s.id]; });
      $$('[data-season-tasks]', root).forEach((ul) => {
        ul.innerHTML = s.tasks.map((t) => '<li class="flex gap-3">' + CHECK_ICON.replace('class="', 'class="text-signal ') + '<span>' + esc(t) + '</span></li>').join('');
      });
      $$('[data-season-cta]', root).forEach((a) => { a.textContent = s.cta.label; a.setAttribute('href', s.cta.href); });
    });
  })();

  /* ------------------------------------------------------------------
   * 8. Roofing — the materials table, the replacement estimator and the storm checklist
   * ------------------------------------------------------------------ */
  // A small swatch of each roof covering (80 × 48).
  function materialSwatch(id) {
    const ink = 'var(--color-ink)', blue = 'var(--color-blueprint)';
    const parts = {
      asphalt: '<rect width="80" height="48" fill="#5d6876"/>' + [0, 1, 2, 3].map((r) => '<path d="M0 ' + (12 * r + 12) + 'H80" stroke="' + ink + '" stroke-width="1.5"/>' + [0, 1, 2, 3, 4].map((c) => '<path d="M' + (c * 20 + (r % 2 ? 10 : 0)) + ' ' + (12 * r) + 'v12" stroke="' + ink + '" stroke-width="1.2"/>').join('')).join(''),
      impact: '<rect width="80" height="48" fill="#3f4a57"/>' + [0, 1, 2, 3].map((r) => '<path d="M0 ' + (12 * r + 12) + 'H80" stroke="#1a222b" stroke-width="2"/>' + [0, 1, 2, 3, 4].map((c) => '<path d="M' + (c * 20 + (r % 2 ? 10 : 0)) + ' ' + (12 * r) + 'v12" stroke="#1a222b" stroke-width="1.4"/>').join('')).join('') + '<path d="M6 4h10M62 28h12" stroke="var(--color-amber)" stroke-width="2"/>',
      metal: '<rect width="80" height="48" fill="#8b98a6"/>' + [0, 1, 2, 3, 4].map((c) => '<path d="M' + (c * 18 + 6) + ' 0v48" stroke="' + ink + '" stroke-width="3"/><path d="M' + (c * 18 + 9) + ' 0v48" stroke="#c9d2dc" stroke-width="1"/>').join(''),
      membrane: '<rect width="80" height="48" fill="#f2f4f6"/><path d="M0 16h80M0 32h80" stroke="#b9c3cd" stroke-width="1.5"/><path d="M0 15h80M0 31h80" stroke="' + blue + '" stroke-width=".8" stroke-dasharray="2 3"/><circle cx="66" cy="38" r="5" fill="none" stroke="' + blue + '" stroke-width="1.5"/>'
    };
    return '<svg viewBox="0 0 80 48" class="block h-12 w-20 shrink-0 border-2 border-ink" aria-hidden="true" focusable="false">' + parts[id] + '</svg>';
  }

  function cleanFootprint(v) {
    const n = Math.round(Number(v) / FOOTPRINT.step) * FOOTPRINT.step;
    if (!isFinite(n) || n <= 0) return null;
    return Math.min(FOOTPRINT.max, Math.max(FOOTPRINT.min, n));
  }
  /* A roof replacement range: { area, squares, tearSquares, lines: [{ name, lo, hi }], lo, hi }.
     squares (material ordered) = roof area × (1 + waste) / 100, rounded up; tear-off is on the roof area alone. */
  function roofEstimate(r) {
    const p = PITCHES[r.pitch], m = ROOF_MATERIALS[r.material], storyF = STORIES[r.stories];
    const area = r.footprint * p.factor * OVERHANG;
    const squares = Math.ceil(area * (1 + m.waste) / 100);
    const tearSquares = Math.ceil(area / 100);
    const lines = [];
    lines.push({ name: m.short + ', ' + plural(squares, 'square') + ' installed' + (p.labor > 1 ? ' (steep-roof labor)' : ''), lo: squares * m.low * p.labor, hi: squares * m.high * p.labor });
    lines.push({ name: 'Tear-off and haul-away, ' + plural(r.layers, 'layer'), lo: tearSquares * r.layers * TEAR_OFF.low, hi: tearSquares * r.layers * TEAR_OFF.high });
    const sub = lines.reduce((a, l) => [a[0] + l.lo, a[1] + l.hi], [0, 0]);
    if (storyF > 1) lines.push({ name: r.stories + '-story staging and safety (+' + Math.round((storyF - 1) * 100) + '%)', lo: sub[0] * (storyF - 1), hi: sub[1] * (storyF - 1) });
    lines.push({ name: 'Permit, dumpster and magnet sweep', lo: ROOF_FIXED, hi: ROOF_FIXED });
    const lo = roundTo(lines.reduce((s, l) => s + l.lo, 0), ROUND_ESTIMATE);
    const hi = roundTo(lines.reduce((s, l) => s + l.hi, 0), ROUND_ESTIMATE);
    return { area: area, squares: squares, tearSquares: tearSquares, lines: lines, lo: lo, hi: hi };
  }
  const materialFits = (material, pitch) => ROOF_MATERIALS[material].pitches.indexOf(pitch) !== -1;
  // A saved or linked roof, validated: { footprint, pitch, material, stories, layers } or null.
  function cleanRoof(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const footprint = cleanFootprint(raw.footprint);
    if (!footprint) return null;
    const pitch = hasOwn(PITCHES, raw.pitch) ? raw.pitch : 'standard';
    let material = hasOwn(ROOF_MATERIALS, raw.material) ? raw.material : 'asphalt';
    if (!materialFits(material, pitch)) material = pitch === 'flat' ? 'membrane' : 'asphalt';
    const stories = hasOwn(STORIES, String(raw.stories)) ? +raw.stories : 1;
    const layers = [1, 2, 3].indexOf(+raw.layers) !== -1 ? +raw.layers : 1;
    return { footprint: footprint, pitch: pitch, material: material, stories: stories, layers: layers };
  }

  // The materials table.
  (function () {
    const body = $('[data-materials]');
    if (!body) return;
    body.innerHTML = Object.keys(ROOF_MATERIALS).map((id) => {
      const m = ROOF_MATERIALS[id];
      return '<tr><th scope="row"><span class="flex items-center gap-3">' + materialSwatch(id) + '<span><span class="block">' + esc(m.name) + '</span><span class="block text-sm font-normal text-steel">' + esc(m.best) + '</span></span></span></th>' +
        '<td class="tabular-nums whitespace-nowrap">' + money(m.low) + '–' + money(m.high) + '</td><td>' + esc(m.life) + '</td><td>' + esc(m.wind) + '</td><td>' + esc(m.hail) + '</td>' +
        '<td>' + (m.pitches.indexOf('flat') !== -1 ? 'Flat to 4/12' : '3/12 and steeper') + '</td><td>' + esc(m.warranty) + '</td>' +
        '<td><button type="button" class="btn-line btn-sm" data-use-material="' + id + '">Price it<span class="sr-only">: ' + esc(m.short) + '</span></button></td></tr>';
    }).join('');
  })();

  (function () {
    const form = $('[data-roof-form]');
    if (!form) return;
    const sqft = form.elements.footprint, range = form.elements.footprintRange;
    [sqft, range].forEach((el) => { el.min = String(FOOTPRINT.min); el.max = String(FOOTPRINT.max); el.step = String(FOOTPRINT.step); });

    const fromUrl = ['sqft', 'pitch', 'material', 'stories', 'layers'].some((k) => params.has(k))
      ? cleanRoof({ footprint: params.get('sqft') || FOOTPRINT.def, pitch: params.get('pitch'), material: params.get('material'), stories: params.get('stories'), layers: params.get('layers') })
      : null;
    const start = fromUrl || cleanRoof(store.get(STORE_ROOF)) || { footprint: FOOTPRINT.def, pitch: 'standard', material: 'asphalt', stories: 1, layers: 1 };
    const radio = (name, v) => $$('input[name="' + name + '"]', form).forEach((r) => { r.checked = r.value === String(v); });
    function write(r) {
      sqft.value = String(r.footprint); range.value = String(r.footprint);
      radio('pitch', r.pitch); radio('material', r.material); radio('stories', r.stories); radio('layers', r.layers);
    }
    function read() {
      const v = (name) => { const el = $('input[name="' + name + '"]:checked', form); return el ? el.value : ''; };
      return cleanRoof({ footprint: sqft.value, pitch: v('pitch'), material: v('material'), stories: v('stories'), layers: v('layers') }) ||
        cleanRoof({ footprint: FOOTPRINT.def, pitch: v('pitch'), material: v('material'), stories: v('stories'), layers: v('layers') });
    }
    write(start);

    function render(save) {
      const r0 = read();
      // Materials that don't suit the pitch are switched off; a choice that no longer fits moves to one that does.
      $$('input[name="material"]', form).forEach((c) => { c.disabled = !materialFits(c.value, r0.pitch); });
      const r = cleanRoof(r0);
      radio('material', r.material);
      const e = roofEstimate(r);
      set('[data-roof-range]', money(e.lo) + '–' + money(e.hi));
      set('[data-roof-area]', num(e.area) + ' sq ft of roof');
      set('[data-roof-squares]', plural(e.squares, 'square') + ' of material, waste included');
      set('[data-roof-material]', ROOF_MATERIALS[r.material].short);
      set('[data-roof-pitch]', PITCHES[r.pitch].name + ' (' + PITCHES[r.pitch].detail + ')');
      set('[data-footprint-out]', num(r.footprint) + ' sq ft');
      range.setAttribute('aria-valuetext', num(r.footprint) + ' square feet');
      $$('[data-roof-lines]').forEach((ul) => {
        ul.innerHTML = e.lines.map((l) => '<li class="flex items-baseline justify-between gap-4 border-b border-white/15 py-2 last:border-0"><span>' + esc(l.name) + '</span><span class="shrink-0 font-bold tabular-nums">' + (Math.round(l.lo) === Math.round(l.hi) ? money(l.lo) : money(l.lo) + '–' + money(l.hi)) + '</span></li>').join('');
      });
      const note = $('[data-roof-note]');
      if (note) {
        const msgs = [];
        if (r.pitch === 'flat') msgs.push('Shingles and standing seam need at least a 3/12 pitch, so a flat roof gets a membrane.');
        if (r.layers === 3) msgs.push('Illinois code allows two layers at most. With three, plan on some new decking.');
        note.textContent = msgs.join(' ');
        note.hidden = !msgs.length;
      }
      const mid = roundTo((e.lo + e.hi) / 2, FINANCE.step);
      $$('[data-roof-finance]').forEach((a) => a.setAttribute('href', 'financing.html?amount=' + mid));
      if (save) store.set(STORE_ROOF, r);
    }
    sqft.addEventListener('input', () => { const n = cleanFootprint(sqft.value); if (n) range.value = String(n); render(true); });
    sqft.addEventListener('change', () => { sqft.value = String(cleanFootprint(sqft.value) || FOOTPRINT.def); render(true); });
    range.addEventListener('input', () => { sqft.value = range.value; render(true); });
    form.addEventListener('change', (e) => { if (e.target !== sqft) render(true); });
    form.addEventListener('submit', (e) => e.preventDefault());
    $$('[data-use-material]').forEach((b) => b.addEventListener('click', () => {
      const id = b.getAttribute('data-use-material');
      if (!hasOwn(ROOF_MATERIALS, id)) return;
      const r = read();
      if (!materialFits(id, r.pitch)) radio('pitch', id === 'membrane' ? 'flat' : 'standard');
      $$('input[name="material"]', form).forEach((c) => { c.disabled = false; });
      radio('material', id);
      render(true);
      const target = $('input[name="material"][value="' + id + '"]', form);
      form.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      if (target) target.focus({ preventScroll: true });
    }));
    render(false);
    afterRestore(() => render(false));
  })();

  // The storm damage checklist: what was ticked is kept on this device.
  (function () {
    const root = $('[data-storm]');
    if (!root) return;
    const list = $('[data-storm-list]', root);
    list.innerHTML = STORM_SIGNS.map((s) => '<li><label class="choice"><input type="checkbox" name="storm" value="' + s.id + '"><span><span class="block font-bold">' + esc(s.text) + '</span><span class="block text-sm text-steel">' + (s.where === 'inside' ? 'Inside the house' : 'From the ground or a ladder') + '</span></span></label></li>').join('');
    const saved = store.get(STORE_STORM);
    if (Array.isArray(saved)) $$('input', list).forEach((c) => { c.checked = saved.indexOf(c.value) !== -1; });
    const result = $('[data-storm-result]', root);
    function render(save) {
      const ticked = $$('input:checked', list).map((c) => c.value);
      const urgent = STORM_SIGNS.some((s) => s.urgent && ticked.indexOf(s.id) !== -1);
      const inside = STORM_SIGNS.some((s) => s.where === 'inside' && ticked.indexOf(s.id) !== -1);
      let level, title, text;
      if (urgent) { level = 'signal'; title = 'Call the emergency line now'; text = 'Water is getting in. Move what you can, put a bucket under the drip and call ' + BUSINESS.emergency + '. A tech can be there by ' + eta(0).text + ' to tarp it.'; }
      else if (ticked.length >= 3 || inside) { level = 'amber'; title = 'Book a storm inspection soon'; text = plural(ticked.length, 'sign') + ' of damage. Hail damage can leak months later, and most insurers want claims filed promptly. The inspection is free and comes with photos.'; }
      else if (ticked.length) { level = 'blue'; title = 'Worth a free look'; text = plural(ticked.length, 'sign') + ' so far. Granules and a dent or two can be nothing, or the first sign of bruised shingles. We’ll check and tell you straight.'; }
      else { level = 'none'; title = 'Nothing ticked yet'; text = 'Walk around the house after the storm and tick what you see. Stay off the roof: we’ll go up.'; }
      result.setAttribute('data-level', level);
      set('[data-storm-title]', title, result);
      set('[data-storm-text]', text, result);
      set('[data-storm-count]', ticked.length + ' of ' + STORM_SIGNS.length, root);
      $$('[data-storm-cta]', result).forEach((a) => { a.hidden = level === 'none'; a.setAttribute('href', urgent ? 'tel:+18155550161' : 'schedule.html?service=storm'); a.textContent = urgent ? 'Call ' + BUSINESS.emergency : 'Book a free storm inspection'; });
      result.className = 'mt-6 border-l-8 p-5 ' + (level === 'signal' ? 'border-signal bg-signal-soft' : level === 'amber' ? 'border-amber bg-amber-soft' : level === 'blue' ? 'border-blueprint bg-steel-soft' : 'border-line bg-paper');
      if (save) store.set(STORE_STORM, ticked);
    }
    list.addEventListener('change', () => render(true));
    $('[data-storm-reset]', root).addEventListener('click', () => {
      $$('input', list).forEach((c) => { c.checked = false; });
      store.remove(STORE_STORM);
      render(false);
      const first = $('input', list);
      if (first) first.focus();
    });
    render(false);
  })();

  /* ------------------------------------------------------------------
   * 9. Heating and cooling — repair or replace, and efficiency savings
   * ------------------------------------------------------------------ */
  // The $5,000 rule: { score, verdict: 'repair' | 'close' | 'replace', notes: [] }.
  function repairOrReplace(system, age, cost) {
    const s = SYSTEMS[system];
    const score = age * cost;
    const verdict = score > REPLACE_AT ? 'replace' : score >= CLOSE_CALL_AT ? 'close' : 'repair';
    const notes = [];
    if (age >= s.life) notes.push('At ' + plural(age, 'year') + ', this ' + s.name.toLowerCase() + ' is past the usual ' + s.life + '-year life, so more repairs are likely.');
    else notes.push('A ' + s.name.toLowerCase() + ' usually lasts about ' + s.life + ' years; this one has roughly ' + plural(s.life - age, 'year') + ' left.');
    if (s.refrigerant && yearOf(today.key) - age < R22_BEFORE) notes.push('Installed before ' + R22_BEFORE + ', it probably runs on R-22 refrigerant, which is no longer made. Recharging it gets more expensive every year.');
    if (system === 'furnace' && age >= 15) notes.push('Older furnaces deserve a heat exchanger check: a crack can let carbon monoxide into the air.');
    return { score: score, verdict: verdict, notes: notes };
  }
  (function () {
    const form = $('[data-rr-form]');
    if (!form) return;
    const TEXT = {
      repair: ['Repair it', 'Age × repair cost is under ' + money(CLOSE_CALL_AT) + ', so the repair is usually the better buy.'],
      close: ['It’s a close call', 'Age × repair cost is between ' + money(CLOSE_CALL_AT) + ' and ' + money(REPLACE_AT) + '. Ask for both prices; efficiency and comfort may tip it.'],
      replace: ['Lean toward replacing', 'Age × repair cost is over ' + money(REPLACE_AT) + '. Money spent on this repair would usually go further toward a new system.']
    };
    function render() {
      const v = (n) => String(form.elements[n].value || '').trim();
      const system = hasOwn(SYSTEMS, v('system')) ? v('system') : 'furnace';
      const age = Number(v('age')), cost = Number(v('cost').replace(/[$,\s]/g, ''));
      const okAge = v('age') !== '' && Number.isInteger(age) && age >= 0 && age <= 40;
      const okCost = v('cost') !== '' && isFinite(cost) && cost >= 50 && cost <= 20000;
      setError(form, 'age', okAge || v('age') === '' ? '' : 'Enter the age in whole years, 0 to 40.');
      setError(form, 'cost', okCost || v('cost') === '' ? '' : 'Enter the repair quote in dollars, $50 to $20,000.');
      const out = $('[data-rr-out]');
      if (!okAge || !okCost) {
        out.setAttribute('data-verdict', 'none');
        set('[data-rr-verdict]', 'Enter the age and the repair quote');
        set('[data-rr-text]', 'We’ll multiply them and compare the result with ' + money(REPLACE_AT) + '.');
        set('[data-rr-score]', '—');
        $$('[data-rr-notes]').forEach((ul) => { ul.innerHTML = ''; });
        $$('[data-rr-meter]').forEach((m) => { m.style.width = '0%'; });
        return;
      }
      const r = repairOrReplace(system, age, Math.round(cost));
      out.setAttribute('data-verdict', r.verdict);
      set('[data-rr-verdict]', TEXT[r.verdict][0]);
      set('[data-rr-text]', TEXT[r.verdict][1]);
      set('[data-rr-score]', plural(age, 'year') + ' × ' + money(cost) + ' = ' + num(r.score));
      $$('[data-rr-meter]').forEach((m) => {
        m.style.width = Math.min(100, r.score / (REPLACE_AT * 2) * 100) + '%';
        m.className = 'block h-full transition-[width] duration-300 ' + (r.verdict === 'replace' ? 'bg-signal' : r.verdict === 'close' ? 'bg-amber' : 'bg-go');
      });
      $$('[data-rr-notes]').forEach((ul) => { ul.innerHTML = r.notes.map((n) => '<li class="flex gap-3">' + CHECK_ICON.replace('class="', 'class="text-blueprint ') + '<span>' + esc(n) + '</span></li>').join(''); });
      const book = $('[data-rr-book]');
      if (book) book.setAttribute('href', 'schedule.html?service=' + (r.verdict === 'repair' ? (system === 'ac' ? 'no-cool' : 'no-heat') : 'hvac-estimate'));
    }
    form.addEventListener('input', render);
    form.addEventListener('change', render);
    form.addEventListener('submit', (e) => { e.preventDefault(); render(); focusFirstError(form); });
    render();
    // The browser can put back values the script never chose; start from the markup, as on a fresh load.
    afterRestore(() => { form.reset(); render(); });
  })();

  // Rough yearly savings from a more efficient system: cost × (1 − old rating ÷ new rating).
  function savings(cost, oldRating, newRating) {
    if (!(cost > 0) || !(newRating > oldRating)) return 0;
    return cost * (1 - oldRating / newRating);
  }
  (function () {
    const form = $('[data-save-form]');
    if (!form) return;
    function render() {
      const n = (name) => Number(String(form.elements[name].value || '').replace(/[$,\s]/g, ''));
      const coolCost = n('coolCost'), heatCost = n('heatCost');
      const okCool = isFinite(coolCost) && coolCost >= 0 && coolCost <= 10000;
      const okHeat = isFinite(heatCost) && heatCost >= 0 && heatCost <= 10000;
      setError(form, 'coolCost', okCool ? '' : 'Enter a yearly cooling cost from $0 to $10,000.');
      setError(form, 'heatCost', okHeat ? '' : 'Enter a yearly heating cost from $0 to $10,000.');
      const cool = okCool ? savings(coolCost, n('oldSeer'), n('newSeer')) : 0;
      const heat = okHeat ? savings(heatCost, n('oldAfue'), n('newAfue')) : 0;
      set('[data-save-cool]', money(cool) + ' a year');
      set('[data-save-heat]', money(heat) + ' a year');
      set('[data-save-year]', money(cool + heat));
      set('[data-save-ten]', money((cool + heat) * 10));
      set('[data-save-cool-note]', n('newSeer') > n('oldSeer') ? 'SEER ' + n('oldSeer') + ' to ' + n('newSeer') : 'Pick a higher new rating to see a saving');
      set('[data-save-heat-note]', n('newAfue') > n('oldAfue') ? n('oldAfue') + '% to ' + n('newAfue') + '% AFUE' : 'Pick a higher new rating to see a saving');
      // Before-and-after bars, as a share of today's total.
      const before = (okCool ? coolCost : 0) + (okHeat ? heatCost : 0);
      const after = before - cool - heat;
      const w = (v) => (before > 0 ? Math.max(2, v / before * 100) : 2) + '%';
      $$('[data-save-bar="before"]').forEach((b) => { b.style.width = w(before); });
      $$('[data-save-bar="after"]').forEach((b) => { b.style.width = w(after); });
      set('[data-save-before]', money(before) + ' a year now');
      set('[data-save-after]', money(after) + ' a year after');
    }
    form.addEventListener('input', render);
    form.addEventListener('change', render);
    form.addEventListener('submit', (e) => { e.preventDefault(); render(); focusFirstError(form); });
    render();
    // The browser can put back values the script never chose; start from the markup, as on a fresh load.
    afterRestore(() => { form.reset(); render(); });
  })();

  /* ------------------------------------------------------------------
   * 10. Maintenance plans — the tier picker and the visit schedule for the next 12 months
   * ------------------------------------------------------------------ */
  function nthWeekdayOf(y, m, dow, n) { let k = keyOf(y, m, 1); while (weekday(k) !== dow) k = addDays(k, 1); return addDays(k, (n - 1) * 7); }
  // Every visit of a plan from tomorrow through the next 365 days, in date order: [{ key, id, name, note, kind }].
  function planSchedule(planId) {
    const end = addDays(today.key, 365);
    const out = [];
    PLANS[planId].visits.forEach((id) => {
      const v = PLAN_VISITS[id];
      if (v.startup) {
        let k = addDays(today.key, v.startup.days);
        while (weekday(k) !== v.startup.weekday || !isBusinessDay(k)) k = addDays(k, 1);
        const heating = HEATING_MONTHS.indexOf(monthOf(k)) !== -1;
        out.push({ key: k, id: id, name: heating ? 'Startup furnace safety check' : 'Startup AC check', note: heating ? 'Furnace checked top to bottom, with a CO test' : 'AC checked top to bottom before the heat', kind: heating ? 'heat' : 'cool' });
        return;
      }
      [yearOf(today.key), yearOf(today.key) + 1].forEach((y) => {
        v.months.forEach((m) => {
          let k = nthWeekdayOf(y, m, v.weekday, v.n);
          while (!isBusinessDay(k)) k = addDays(k, 1);
          if (k > today.key && k < end) out.push({ key: k, id: id, name: v.name, note: v.note, kind: v.kind });
        });
      });
    });
    return out.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  }
  const KIND_CLASS = { heat: 'bg-signal', cool: 'bg-blueprint', filter: 'bg-steel', roof: 'bg-amber', hvac: 'bg-ink' };
  const KIND_NAME = { heat: 'Heating', cool: 'Cooling', filter: 'Filters', roof: 'Roof', hvac: 'Safety check' };
  (function () {
    const picker = $('[data-plan-picker]');
    if (!picker) return;
    const urlPlan = params.get('plan');
    const start = hasOwn(PLANS, urlPlan) ? urlPlan : 'plus';
    const preset = () => $$('input[name="plan"]', picker).forEach((r) => { r.checked = r.value === start; });
    preset();
    function render() {
      const c = $('input[name="plan"]:checked', picker);
      const id = c && hasOwn(PLANS, c.value) ? c.value : 'plus';
      const plan = PLANS[id];
      const visits = planSchedule(id);
      set('[data-plan-name]', plan.name);
      set('[data-plan-price]', money(plan.month) + ' a month or ' + money(plan.year) + ' a year');
      set('[data-plan-count]', plural(visits.length, 'visit') + (visits.some((v) => v.kind === 'filter') ? ' and deliveries' : ''));
      set('[data-plan-from]', usDate(addDays(today.key, 1)) + ' to ' + usDate(addDays(today.key, 364)));
      $$('[data-plan-schedule]').forEach((ol) => {
        ol.innerHTML = visits.map((v) => '<li class="grid grid-cols-[5.5rem_1fr] gap-4 border-b border-line py-3 last:border-0 sm:grid-cols-[7rem_1fr]"><span class="font-display text-lg font-medium uppercase leading-tight tracking-[0.04em]"><span class="block text-sm text-steel">' + DAY[weekday(v.key)] + '</span>' + esc(monthDay(v.key)) + '<span class="block text-sm text-steel">' + yearOf(v.key) + '</span></span><span><span class="flex items-center gap-2 font-bold"><span class="size-3 shrink-0 ' + KIND_CLASS[v.kind] + '" aria-hidden="true"></span>' + esc(v.name) + '</span><span class="block text-steel">' + esc(v.note) + '</span></span></li>').join('');
      });
      // The 12-month strip, starting with this month.
      $$('[data-plan-strip]').forEach((strip) => {
        const cols = [];
        for (let i = 0; i < 12; i++) {
          const m = ((monthOf(today.key) - 1 + i) % 12) + 1;
          const y = yearOf(today.key) + Math.floor((monthOf(today.key) - 1 + i) / 12);
          const inMonth = visits.filter((v) => monthOf(v.key) === m && yearOf(v.key) === y);
          cols.push('<li class="flex min-h-24 flex-col border-l-2 border-ink/15 px-1.5 pt-1 first:border-l-0"><span class="font-display text-sm font-medium uppercase tracking-[0.08em]">' + MONTH[m - 1] + (i === 0 || m === 1 ? '<span class="block text-xs text-steel">' + y + '</span>' : '') + '</span><span class="mt-auto flex flex-col gap-1 pb-1">' +
            inMonth.map((v) => '<span class="block h-2.5 w-full ' + KIND_CLASS[v.kind] + '" title="' + esc(v.name + ', ' + monthDay(v.key)) + '"></span>').join('') + '</span>' +
            '<span class="sr-only">' + (inMonth.length ? inMonth.map((v) => v.name + ' on ' + monthDay(v.key)).join('; ') : 'No visits') + '</span></li>');
        }
        strip.innerHTML = cols.join('');
      });
      $$('[data-plan-card]').forEach((card) => {
        const on = card.getAttribute('data-plan-card') === id;
        card.classList.toggle('outline-4', on);
        card.classList.toggle('outline-signal', on);
        $$('[data-plan-chosen]', card).forEach((t) => { t.hidden = !on; });
      });
      $$('[data-plan-join]').forEach((a) => a.setAttribute('href', 'schedule.html?service=tune-up&plan=' + id));
      $$('[data-plan-legend]').forEach((ul) => {
        const kinds = visits.map((v) => v.kind).filter((k, i, a) => a.indexOf(k) === i);
        ul.innerHTML = kinds.map((k) => '<li class="flex items-center gap-2"><span class="size-3 ' + KIND_CLASS[k] + '" aria-hidden="true"></span>' + KIND_NAME[k] + '</li>').join('');
      });
    }
    picker.addEventListener('change', render);
    $$('[data-choose-plan]').forEach((b) => b.addEventListener('click', () => {
      const id = b.getAttribute('data-choose-plan');
      const r = $('input[name="plan"][value="' + id + '"]', picker);
      if (!r) return;
      r.checked = true;
      render();
      picker.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      r.focus({ preventScroll: true });
    }));
    render();
    afterRestore(() => { preset(); render(); });
  })();

  /* ------------------------------------------------------------------
   * 11. Financing — the monthly payment for an amount, APR and term
   * ------------------------------------------------------------------ */
  function monthlyPayment(amount, apr, months) {
    const r = apr / 100 / 12;
    const pay = r === 0 ? amount / months : amount * r / (1 - Math.pow(1 + r, -months));
    return Math.round(pay * 100) / 100;
  }
  const cleanAmount = (v) => {
    const n = Math.round(Number(String(v).replace(/[$,\s]/g, '')) / FINANCE.step) * FINANCE.step;
    return isFinite(n) && n > 0 ? Math.min(FINANCE.max, Math.max(FINANCE.min, n)) : null;
  };
  (function () {
    const form = $('[data-pay-form]');
    if (!form) return;
    const amount = form.elements.amount, range = form.elements.amountRange, apr = form.elements.apr;
    [amount, range].forEach((el) => { el.min = String(FINANCE.min); el.max = String(FINANCE.max); el.step = String(FINANCE.step); });
    const start = cleanAmount(params.get('amount') || '') || FINANCE.def;
    const urlTerm = +params.get('term');
    function preset() {
      amount.value = String(start); range.value = String(start);
      apr.value = String(FINANCE.aprDef);
      $$('input[name="term"]', form).forEach((r) => { r.checked = +r.value === (FINANCE.terms.indexOf(urlTerm) !== -1 ? urlTerm : FINANCE.termDef); });
    }
    preset();
    function render() {
      const P = cleanAmount(amount.value) || FINANCE.def;
      const a = Number(apr.value);
      const okApr = apr.value !== '' && isFinite(a) && a >= 0 && a <= FINANCE.aprMax;
      setError(form, 'apr', okApr ? '' : 'Enter an APR from 0 to ' + FINANCE.aprMax + '%.');
      const t = $('input[name="term"]:checked', form);
      const n = t && FINANCE.terms.indexOf(+t.value) !== -1 ? +t.value : FINANCE.termDef;
      set('[data-amount-out]', money(P));
      range.setAttribute('aria-valuetext', money(P));
      if (!okApr) { set('[data-pay-month]', '—'); set('[data-pay-total]', '—'); set('[data-pay-interest]', '—'); return; }
      const pay = monthlyPayment(P, a, n);
      const total = pay * n;
      set('[data-pay-month]', cents(pay));
      set('[data-pay-term]', n + ' months at ' + a + '% APR');
      set('[data-pay-total]', cents(total));
      set('[data-pay-interest]', cents(total - P));
      $$('[data-pay-table]').forEach((tb) => {
        tb.innerHTML = FINANCE.terms.map((m) => {
          const p = monthlyPayment(P, a, m);
          return '<tr class="' + (m === n ? 'bg-amber-soft font-bold' : '') + '"><th scope="row">' + m + ' months <span class="font-normal text-steel">(' + (m % 12 ? (m / 12).toFixed(1) : m / 12) + ' years)</span></th><td class="tabular-nums">' + cents(p) + '</td><td class="tabular-nums">' + cents(p * m - P) + '</td><td class="tabular-nums">' + cents(p * m) + '</td></tr>';
        }).join('');
      });
    }
    amount.addEventListener('input', () => { const v = cleanAmount(amount.value); if (v) range.value = String(v); render(); });
    // A typed amount that can't be used falls back to the default; the slider follows it.
    amount.addEventListener('change', () => { amount.value = String(cleanAmount(amount.value) || FINANCE.def); range.value = amount.value; render(); });
    range.addEventListener('input', () => { amount.value = range.value; render(); });
    apr.addEventListener('input', render);
    form.addEventListener('change', (e) => { if (e.target.name === 'term') render(); });
    form.addEventListener('submit', (e) => { e.preventDefault(); render(); focusFirstError(form); });
    render();
    afterRestore(() => { setError(form, 'apr', ''); preset(); render(); });
  })();

  /* ------------------------------------------------------------------
   * 12. Service area — ZIP lookups ([data-zip-form]), the ZIP list and the area map
   * ------------------------------------------------------------------ */
  // The answer for a ZIP code, as { tone, title, text }.
  function zipAnswer(info) {
    if (info.kind === 'core') {
      return { tone: 'go', title: 'Yes, ' + info.zip + ' is in our core area', text: info.area.areas + (info.area.place !== info.area.areas ? ', ' + info.area.place : '') + '. ' + ZONES.core.note + ' Right now an emergency tech can be there by ' + eta(0).text + '.' };
    }
    if (info.kind === 'ext') {
      return { tone: 'amber', title: 'Yes, ' + info.area.place + ' (' + info.zip + ') is in our outer area', text: 'Service calls from ' + longDate(nextBusinessDay(today.key)) + ', and an emergency tech can be there by ' + eta(ZONES.ext.extra).text + '. Roof estimates and replacements work the same as in town.' };
    }
    if (info.kind === 'out') return { tone: 'signal', title: 'Not yet: ' + info.zip + ' is outside our area', text: 'Call ' + BUSINESS.phone + ' about a roof: we travel for full replacements within about 40 miles of Rockford.' };
    return null;
  }
  function showZip(form, raw, save) {
    const info = zipInfo(raw);
    const out = $('[data-zip-result]', form.parentNode) || $('[data-zip-result]');
    const okFormat = info.kind !== 'invalid' && info.kind !== 'empty';
    setError(form, 'zip', okFormat ? '' : 'Enter a 5-digit ZIP code, like 61107.');
    $$('.map-tile').forEach((t) => t.classList.toggle('is-found', t.getAttribute('data-zip') === info.zip));
    if (!okFormat) { if (out) out.hidden = true; return false; }
    const a = zipAnswer(info);
    if (out) {
      out.hidden = false;
      out.className = 'mt-4 max-w-md border-l-8 p-4 ' + (a.tone === 'go' ? 'border-go bg-go-soft' : a.tone === 'amber' ? 'border-amber bg-amber-soft' : 'border-signal bg-signal-soft') + ' text-ink';
      set('[data-zip-title]', a.title, out);
      set('[data-zip-text]', a.text, out);
      $$('[data-zip-book]', out).forEach((l) => { l.hidden = info.kind === 'out'; l.setAttribute('href', 'schedule.html?zip=' + info.zip); });
    }
    if (save) store.set(STORE_ZIP, info.zip);
    return true;
  }
  (function () {
    // The ZIP list and the map come first, so a ZIP from the address or a saved one can light its tile.
    // The ZIP list, grouped by zone.
    $$('[data-zip-list]').forEach((el) => {
      const zone = el.getAttribute('data-zip-list');
      el.innerHTML = Object.keys(SERVICE_AREA).filter((z) => SERVICE_AREA[z].zone === zone).sort().map((z) => '<li class="flex items-baseline gap-3 border-b border-line py-2 last:border-0"><span class="font-display text-lg font-medium tracking-[0.06em]">' + z + '</span><span class="text-steel">' + esc(SERVICE_AREA[z].areas === SERVICE_AREA[z].place ? SERVICE_AREA[z].place : SERVICE_AREA[z].place + ': ' + SERVICE_AREA[z].areas) + '</span></li>').join('');
    });
    // The map: one tile per ZIP code over the Rock River, and the shop.
    $$('[data-area-map]').forEach((svg) => {
      const W = 112, H = 70, G = 8, X0 = 14, Y0 = 50;
      const tile = (z) => {
        const a = SERVICE_AREA[z];
        const x = X0 + a.x * (W + G), y = Y0 + (a.y + 1) * (H + G);
        return '<g class="map-tile ' + (a.zone === 'core' ? 'zone-core' : 'zone-ext') + '" data-zip="' + z + '"><rect x="' + x + '" y="' + y + '" width="' + W + '" height="' + H + '"/><text class="map-zip" x="' + (x + 10) + '" y="' + (y + 28) + '">' + z + '</text><text class="map-name" x="' + (x + 10) + '" y="' + (y + 50) + '">' + esc(a.areas.split(',')[0]) + '</text></g>';
      };
      const riverX = X0 + 3 * (W + G) - G / 2;
      svg.insertAdjacentHTML('beforeend', '<rect width="870" height="530" fill="#fff"/>' +
        '<path d="M' + (riverX - 8) + ' 40C' + (riverX + 30) + ' 120 ' + (riverX - 40) + ' 200 ' + (riverX) + ' 280S' + (riverX - 70) + ' 420 ' + (riverX - 150) + ' 520" fill="none" stroke="#6f9cc8" stroke-width="9" stroke-linecap="round" opacity=".85"/>' +
        Object.keys(SERVICE_AREA).map(tile).join('') +
        '<text x="' + (riverX - 128) + ' " y="512" class="map-name" fill="#15406b">Rock River</text>' +
        '<g transform="translate(' + (X0 + 3 * (W + G) + 88) + ' ' + (Y0 + 5 * (H + G) + 18) + ')"><rect x="-11" y="-11" width="22" height="22" fill="#c0291a" stroke="#0d1b2a" stroke-width="2"/><path d="M-6 3 0-4 6 3" fill="none" stroke="#fff" stroke-width="2.5"/></g>' +
        '<text x="' + (X0 + 3 * (W + G)) + '" y="' + (Y0 + 6 * (H + G) + 2) + '" class="map-name">Our shop, Kishwaukee St</text>' +
        '<g transform="translate(830 40)"><circle r="16" fill="#fff" stroke="#0d1b2a" stroke-width="1.5"/><path d="M0-11 7 9 0 3-7 9Z" fill="#0d1b2a"/><text y="-21" text-anchor="middle" class="map-name">N</text></g>');
    });
    $$('[data-zip-form]').forEach((form) => {
      const input = form.elements.zip;
      input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, '').slice(0, 5); if (input.getAttribute('aria-invalid') === 'true') setError(form, 'zip', ''); });
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!showZip(form, input.value, true)) input.focus();
      });
      function preset() {
        const fromUrl = params.get('zip');
        const remembered = store.get(STORE_ZIP);
        const start = fromUrl && /^\d{5}$/.test(fromUrl) ? fromUrl : typeof remembered === 'string' && /^\d{5}$/.test(remembered) ? remembered : '';
        input.value = start;
        if (start) showZip(form, start, false);
      }
      preset();
      afterRestore(preset);
    });
  })();

  /* ------------------------------------------------------------------
   * 13. Request — [data-request]: service, address, time, contact; the draft is saved as you go
   * ------------------------------------------------------------------ */
  // The arrival windows offered for a ZIP zone: [{ key, windows: [{ value, label, full }] }].
  function slotDays(zone) {
    const days = [];
    let k = today.key;
    for (let guard = 0; guard < 40 && days.length < SLOT_DAYS; guard++, k = addDays(k, 1)) {
      const d = weekday(k);
      if (d === 0 || closedReason(k)) continue;
      if (k === today.key && zone === 'ext') continue;
      const list = SLOT_WINDOWS.slice(0, d === 6 ? SATURDAY_WINDOWS : SLOT_WINDOWS.length);
      const dayNo = Math.round(dateOfKey(k).getTime() / 86400000);
      const windows = list.map((w, i) => ({
        value: k + '@' + w[0], label: clock(toMin(w[0])) + '–' + clock(toMin(w[1])),
        // Some windows are already taken; the pattern is fixed per date so it doesn't change on reload.
        full: (dayNo * 3 + i * 5) % 7 === 0
      })).filter((w) => k !== today.key || toMin(w.value.slice(11)) >= today.mins + SLOT_LEAD);
      if (windows.length) days.push({ key: k, windows: windows });
    }
    return days;
  }
  function slotText(value, zone) {
    if (value === 'asap') return 'As soon as possible (by ' + eta(zone === 'ext' ? ZONES.ext.extra : 0).text + ')';
    const m = /^(\d{4}-\d{2}-\d{2})@(\d{2}:\d{2})$/.exec(value || '');
    if (!m) return '';
    const w = SLOT_WINDOWS.find((x) => x[0] === m[2]);
    return longDate(m[1]) + ', ' + clock(toMin(w[0])) + '–' + clock(toMin(w[1]));
  }

  (function () {
    const form = $('[data-request]');
    if (!form) return;
    const steps = $$('[data-step]', form);
    const tabs = $$('[data-step-tab]');
    let step = 1;
    let photos = [];

    const val = (name) => { const el = form.elements[name]; return el && typeof el.value === 'string' ? el.value.trim() : ''; };
    const checked = (name) => { const el = $('input[name="' + name + '"]:checked', form); return el ? el.value : ''; };
    function fields() {
      return {
        service: checked('service'), urgency: checked('urgency'), zip: val('zip'), street: val('street'), city: val('city'),
        slot: checked('slot'), name: val('name'), phone: val('phone'), email: val('email'), contact: checked('contact'), notes: val('notes'),
        plan: hasOwn(PLANS, val('plan')) ? val('plan') : '', photos: photos.slice()
      };
    }

    // Urgency: Emergency only for services that can be one.
    function urgencyState() {
      const s = checked('service');
      const canRush = hasOwn(REQUEST_SERVICES, s) && !!REQUEST_SERVICES[s].emergency;
      const em = $('input[name="urgency"][value="emergency"]', form);
      em.disabled = !canRush;
      if (!canRush && em.checked) { em.checked = false; $('input[name="urgency"][value="soon"]', form).checked = true; }
      const isEm = checked('urgency') === 'emergency';
      $$('[data-emergency-panel]').forEach((p) => { p.hidden = !isEm; });
      $$('[data-gas-note]').forEach((p) => { p.hidden = !(s === 'no-heat' || isEm); });
    }
    // City and zone follow the ZIP; an invalid ZIP clears the city.
    function zipState() {
      const info = zipInfo(val('zip'));
      form.elements.city.value = info.area ? info.area.place + ', IL' : '';
      const note = $('[data-req-zip-note]', form);
      note.className = 'mt-2 text-sm font-bold';
      if (info.kind === 'core') { note.textContent = 'In our core area: same-day service calls.'; note.classList.add('text-go'); }
      else if (info.kind === 'ext') { note.textContent = info.area.place + ' is in our outer area: service calls from the next business day.'; note.classList.add('text-steel'); }
      else if (info.kind === 'out') { note.textContent = 'We don’t serve ' + info.zip + ' yet.'; note.classList.add('text-signal-deep'); }
      else note.textContent = '';
      return info;
    }
    // Time slots follow the zone and the urgency; a choice that's no longer offered is cleared.
    let slotKey = '';
    function slotState() {
      const info = zipInfo(val('zip'));
      const zone = info.kind === 'ext' ? 'ext' : 'core';
      const isEm = checked('urgency') === 'emergency';
      const key = zone + (isEm ? ':em' : '') + ':' + today.key;
      if (key === slotKey) return;
      slotKey = key;
      const prev = checked('slot');
      const box = $('[data-slots]', form);
      const days = slotDays(zone);
      let html = '';
      if (isEm) html += '<label class="slot mb-4 min-h-14 w-full justify-start gap-3 px-4 text-base"><input type="radio" name="slot" value="asap"><span>As soon as possible: a tech can be there by <span class="whitespace-nowrap">' + esc(eta(zone === 'ext' ? ZONES.ext.extra : 0).text) + '</span></span></label>';
      html += days.map((d) => '<div role="group" aria-label="' + esc(longDate(d.key)) + '" class="grid gap-2 border-t border-line py-3 sm:grid-cols-[9rem_1fr] sm:items-center"><span class="font-bold">' + esc(d.key === today.key ? 'Today, ' + monthDay(d.key) : shortDate(d.key)) + '</span><span class="grid grid-cols-2 gap-2 md:grid-cols-4">' +
        d.windows.map((w) => '<label class="slot"><input type="radio" name="slot" value="' + w.value + '"' + (w.full ? ' disabled' : '') + '><span>' + esc(w.label) + (w.full ? '<span class="block text-xs">Booked</span>' : '') + '</span></label>').join('') + '</span></div>').join('');
      box.innerHTML = html;
      const again = prev && $('input[name="slot"][value="' + CSS.escape(prev) + '"]:not(:disabled)', box);
      if (again) again.checked = true;
    }

    function renderPhotos() {
      const ul = $('[data-photo-list]', form);
      ul.innerHTML = photos.map((n, i) => '<li class="flex items-center justify-between gap-3 border-b border-line py-2 last:border-0"><span class="min-w-0 truncate"><svg viewBox="0 0 24 24" class="mr-2 inline size-5 align-[-4px] text-blueprint" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14"/><path d="m3 16 5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.5"/></svg>' + esc(n) + '</span><button type="button" class="btn-line btn-sm shrink-0" data-photo-remove="' + i + '">Remove<span class="sr-only"> ' + esc(n) + '</span></button></li>').join('');
      set('[data-photo-count]', photos.length ? plural(photos.length, 'photo') + ' added' : 'No photos added', form);
    }
    form.elements.photos.addEventListener('change', () => {
      const added = Array.prototype.map.call(form.elements.photos.files || [], (f) => String(f.name).slice(0, 120));
      added.forEach((n) => { if (photos.indexOf(n) === -1 && photos.length < MAX_PHOTOS) photos.push(n); });
      form.elements.photos.value = '';
      renderPhotos(); summary(); queueSave();
    });
    $('[data-photo-list]', form).addEventListener('click', (e) => {
      const b = e.target.closest('[data-photo-remove]');
      if (!b) return;
      const i = +b.getAttribute('data-photo-remove');
      photos.splice(i, 1);
      renderPhotos(); summary(); queueSave();
      // Focus the next photo's button, the one before, or the file picker when none are left.
      const btns = $$('[data-photo-remove]', form);
      (btns[i] || btns[i - 1] || form.elements.photos).focus();
    });

    function summary() {
      const f = fields();
      const info = zipInfo(f.zip);
      const sum = (sel, html) => $$(sel).forEach((el) => { el.innerHTML = html; });
      const none = '<span class="text-frost">Not chosen yet</span>';
      sum('[data-sum-service]', f.service ? esc(REQUEST_SERVICES[f.service].name) + (f.urgency ? '<br><span class="text-frost">' + esc(URGENCY[f.urgency]) + '</span>' : '') : none);
      sum('[data-sum-address]', f.street || f.zip ? esc(f.street) + (f.street ? '<br>' : '') + esc(f.city ? f.city + ' ' + f.zip : f.zip) : none);
      sum('[data-sum-when]', f.slot ? esc(slotText(f.slot, info.kind)) : none);
      sum('[data-sum-photos]', f.photos.length ? esc(plural(f.photos.length, 'photo')) : 'None');
      $$('[data-sum-plan-row]').forEach((el) => { el.hidden = !f.plan; });
      sum('[data-sum-plan]', f.plan ? esc(PLANS[f.plan].name) + ' plan' : '');
    }

    function validate(n) {
      const f = fields();
      let ok = true;
      if (n === 1) {
        ok = setError(form, 'service', f.service ? '' : 'Choose what you need help with.') && ok;
        ok = setError(form, 'urgency', f.urgency ? '' : 'Choose how soon you need us.') && ok;
      } else if (n === 2) {
        const info = zipInfo(f.zip);
        ok = setError(form, 'street', f.street.length < 5 ? 'Enter the street address, like 1408 Harlem Blvd.' : '') && ok;
        ok = setError(form, 'zip', info.kind === 'invalid' || info.kind === 'empty' ? 'Enter your 5-digit ZIP code.' : info.kind === 'out' ? 'Sorry, ' + info.zip + ' is outside our service area.' : '') && ok;
      } else if (n === 3) {
        ok = setError(form, 'slot', f.slot ? '' : 'Choose an arrival window.') && ok;
      } else if (n === 4) {
        ok = setError(form, 'name', f.name.length < 2 ? 'Enter your name.' : '') && ok;
        ok = setError(form, 'phone', US_PHONE.test(f.phone.replace(/[\s().-]/g, '')) ? '' : 'Enter a 10-digit US phone number.') && ok;
        ok = setError(form, 'email', !f.email || EMAIL.test(f.email) ? '' : 'Enter an email address, like you@example.com, or leave it blank.') && ok;
        ok = setError(form, 'contact', f.contact === 'email' && !f.email ? 'Add an email address, or choose a call or text.' : f.contact ? '' : 'Choose how we should reach you.') && ok;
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
      set('[data-step-count]', 'Step ' + n + ' of 4');
      if (focus) {
        const h = $('[data-step="' + n + '"] [data-step-title]', form);
        if (h) { h.focus({ preventScroll: true }); form.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); }
      }
    }

    // The saved draft, validated on read: { v: 1, at, step, f } or null.
    function readDraft() {
      const d = store.get(STORE_DRAFT);
      if (!d || typeof d !== 'object' || d.v !== 1 || !d.f || typeof d.f !== 'object') return null;
      const at = new Date(d.at);
      if (isNaN(at)) return null;
      const f = {};
      ['service', 'urgency', 'zip', 'street', 'slot', 'name', 'phone', 'email', 'contact', 'notes', 'plan'].forEach((k) => { f[k] = typeof d.f[k] === 'string' ? d.f[k].slice(0, 500) : ''; });
      f.photos = Array.isArray(d.f.photos) ? d.f.photos.filter((p) => typeof p === 'string').map((p) => p.slice(0, 120)).slice(0, MAX_PHOTOS) : [];
      const st = Math.min(4, Math.max(1, Math.round(Number(d.step)) || 1));
      const empty = !f.service && !f.zip && !f.street && !f.name && !f.phone && !f.email && !f.notes && !f.photos.length;
      return empty ? null : { at: at, step: st, f: f };
    }
    function fill(f) {
      const pick = (name, v, map) => { if (hasOwn(map, v)) $$('input[name="' + name + '"]', form).forEach((r) => { r.checked = r.value === v; }); };
      pick('service', f.service, REQUEST_SERVICES); pick('urgency', f.urgency, URGENCY); pick('contact', f.contact, CONTACT_BY);
      ['zip', 'street', 'name', 'phone', 'email', 'notes'].forEach((n) => { form.elements[n].value = f[n] || ''; });
      if (/^\d{0,5}$/.test(f.zip)) form.elements.zip.value = f.zip; else form.elements.zip.value = '';
      form.elements.plan.value = hasOwn(PLANS, f.plan) ? f.plan : '';
      photos = f.photos.slice();
      urgencyState(); zipState(); slotKey = ''; slotState();
      const s = f.slot && $('input[name="slot"][value="' + CSS.escape(f.slot) + '"]:not(:disabled)', form);
      if (s) s.checked = true;
      renderPhotos();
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
    let saveTimer = 0;
    function queueSave() {
      if (draft) closeBanner();
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(saveDraft, 300);
    }

    $$('[data-next]', form).forEach((b) => b.addEventListener('click', () => {
      if (!validate(step)) { focusFirstError(form); return; }
      go(Math.min(4, step + 1), true);
      saveDraft();
    }));
    $$('[data-back]', form).forEach((b) => b.addEventListener('click', () => { go(Math.max(1, step - 1), true); saveDraft(); }));

    // URL presets: ?service=no-heat, ?urgency=emergency, ?zip=61107, ?plan=plus.
    const sp = params.get('service');
    if (hasOwn(REQUEST_SERVICES, sp)) $$('input[name="service"]', form).forEach((r) => { r.checked = r.value === sp; });
    const up = params.get('urgency');
    if (hasOwn(URGENCY, up)) $$('input[name="urgency"]', form).forEach((r) => { r.checked = r.value === up; });
    const zp = params.get('zip');
    if (zp && /^\d{5}$/.test(zp)) form.elements.zip.value = zp;
    else {
      const remembered = store.get(STORE_ZIP);
      if (typeof remembered === 'string' && /^\d{5}$/.test(remembered)) form.elements.zip.value = remembered;
    }
    const pp = params.get('plan');
    if (hasOwn(PLANS, pp)) form.elements.plan.value = pp;

    // A saved draft: offer to pick it up again.
    const banner = $('[data-draft-banner]');
    let draft = readDraft();
    if (draft && banner) {
      const p = partsAt(draft.at);
      const dayKey = keyOf(p.y, p.m, p.d);
      set('[data-draft-when]', (dayKey === today.key ? 'today' : 'on ' + longDate(dayKey)) + ' at ' + clock(p.h * 60 + p.min), banner);
      banner.hidden = false;
    }
    function closeBanner() { if (banner) banner.hidden = true; draft = null; }
    if (banner) {
      $('[data-draft-restore]', banner).addEventListener('click', () => {
        if (!draft) return;
        const d = draft;
        closeBanner();
        fill(d.f);
        summary();
        go(d.step, true);
        saveDraft();
      });
      $('[data-draft-discard]', banner).addEventListener('click', () => {
        window.clearTimeout(saveTimer);
        store.remove(STORE_DRAFT);
        closeBanner();
        if (statusEl) statusEl.hidden = true;
        const first = $('input[name="service"]', form);
        if (first) first.focus();
      });
    }

    function changed(e) {
      const t = e && e.target;
      if (!t || !t.name || t.name === 'photos') return;
      if (t.name === 'zip') t.value = t.value.replace(/\D/g, '').slice(0, 5);
      if (t.getAttribute('aria-invalid') === 'true' || t.type === 'radio') setError(form, t.name, '');
      if (t.name === 'service') { setError(form, 'urgency', ''); }
      urgencyState(); zipState(); slotState(); summary();
      queueSave();
    }
    form.addEventListener('input', changed);
    form.addEventListener('change', changed);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (step !== 4) { $('[data-step="' + step + '"] [data-next]', form).click(); return; }
      for (let n = 1; n <= 4; n++) {
        if (!validate(n)) { go(n, false); focusFirstError(form); return; }
      }
      /* To receive requests, send the form to your form service or back end here and show the confirmation
         only when it answers OK. For example, with Formspree:
           const data = new FormData(form); data.set('photos', photos.join(', '));
           fetch('https://formspree.io/f/your-id', { method: 'POST', body: data, headers: { Accept: 'application/json' } })
             .then((r) => { if (r.ok) showSuccess(); else showError(); });
         Until then, the confirmation below is shown straight away. */
      const f = fields();
      const info = zipInfo(f.zip);
      const s = REQUEST_SERVICES[f.service];
      const done = $('[data-req-success]');
      set('[data-req-ref]', reference('VR-'), done);
      set('[data-req-name]', firstName(f.name), done);
      set('[data-req-when]', slotText(f.slot, info.kind), done);
      const office = officeStatus();
      const how = f.contact === 'text' ? 'text you' : f.contact === 'email' ? 'email you' : 'call you';
      let next;
      if (f.slot === 'asap') {
        const e1 = eta(info.kind === 'ext' ? ZONES.ext.extra : 0);
        next = [
          ['Dispatch calls you back within 10 minutes', 'If your phone hasn’t rung by then, call ' + BUSINESS.emergency + '. Someone answers day and night.'],
          ['The ' + e1.crew.toLowerCase() + ' heads your way', 'A tech can be there by ' + e1.text + ' at ' + f.street + '.'],
          ['A price before any work', 'The tech finds the problem, then gives you the price. You decide before anything is fixed.']
        ];
      } else {
        next = [
          [BUSINESS.dispatcher + ' confirms your window', 'We’ll ' + how + ' ' + (office.open ? 'today, before ' + clock(hoursOn(today.key)[1]) : 'by noon on ' + longDate(nextBusinessDay(today.key))) + ' to confirm ' + slotText(f.slot, info.kind) + '.'],
          ['A text when the tech is 30 minutes away', 'With their name and photo, so you know who’s at the door.'],
          s.estimate
            ? ['A written estimate within 2 business days', s.group === 'roof' ? 'With measurements, photos from the roof and the price for each option.' : 'With the equipment named, a load calculation and the price for each option.']
            : ['A price before any work', 'The tech finds the problem, then gives you the price. You decide before anything is fixed.']
        ];
      }
      $$('[data-req-next]', done).forEach((ol) => {
        ol.innerHTML = next.map((n, i) => '<li class="flex gap-4"><span class="callout" aria-hidden="true">' + (i + 1) + '</span><span><span class="block font-display text-xl font-medium uppercase leading-tight tracking-[0.02em]">' + esc(n[0]) + '</span><span class="block text-steel">' + esc(n[1]) + '</span></span></li>').join('');
      });
      // A save still waiting from the last keystroke would bring the sent request back as a draft.
      window.clearTimeout(saveTimer);
      store.remove(STORE_DRAFT);
      form.hidden = true;
      if (banner) banner.hidden = true;
      $$('[data-req-hide-on-done]').forEach((el) => { el.hidden = true; });
      done.hidden = false;
      const h = $('[data-req-success-title]', done);
      if (h) { h.focus({ preventScroll: true }); done.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); }
    });

    urgencyState(); zipState(); slotState(); renderPhotos(); summary(); go(1, false);
    afterRestore(() => { urgencyState(); zipState(); slotKey = ''; slotState(); summary(); });
  })();

  /* ------------------------------------------------------------------
   * 14. Projects — front elevations drawn from data, the type filter and reviews
   * ------------------------------------------------------------------ */
  const FRESH_NAMES = { roof: 'roof', condenser: 'condenser', heatpump: 'heat pump', furnace: 'furnace', boiler: 'boiler', ducts: 'ductwork', skylight: 'skylight', minisplit: 'mini-split' };
  /* A front elevation (400 × 250) of a house from a project's `house`: walls, windows, the roof in its material,
     equipment, a basement cut-away when there's a furnace or boiler, and what was new drawn in red. */
  function houseArt(h, uid) {
    const INK = '#0d1b2a', RED = '#c0291a', BLUE = '#15406b';
    const fresh = (id) => h.fresh.indexOf(id) !== -1;
    const has = (id) => h.equip.indexOf(id) !== -1;
    const x0 = 110, x1 = 290, ground = 196, story = 58;
    const top = ground - h.stories * story;
    const pid = 'rf-' + uid;
    const patterns = {
      asphalt: '<pattern id="' + pid + '" width="16" height="8" patternUnits="userSpaceOnUse"><rect width="16" height="8" fill="#6b7785"/><path d="M0 7.5H16M4 0v8" stroke="#2a3440" stroke-width="1"/></pattern>',
      impact: '<pattern id="' + pid + '" width="16" height="8" patternUnits="userSpaceOnUse"><rect width="16" height="8" fill="#47525f"/><path d="M0 7.5H16M8 0v8" stroke="#141c24" stroke-width="1.3"/></pattern>',
      metal: '<pattern id="' + pid + '" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#8995a3"/><path d="M5 0v10" stroke="#2a3440" stroke-width="2"/></pattern>',
      membrane: '<pattern id="' + pid + '" width="20" height="10" patternUnits="userSpaceOnUse"><rect width="20" height="10" fill="#eef1f4"/><path d="M0 9.5h20" stroke="#aeb9c4" stroke-width="1"/></pattern>'
    };
    // The roof outline, and where its left slope runs (for a skylight).
    let roof, slope = null;
    if (h.roof === 'gable') { roof = [[x0 - 14, top], [200, top - 60], [x1 + 14, top]]; slope = [[x0 - 14, top], [200, top - 60]]; }
    else if (h.roof === 'hip') { roof = [[x0 - 14, top], [x0 + 44, top - 46], [x1 - 44, top - 46], [x1 + 14, top]]; slope = [[x0 - 14, top], [x0 + 44, top - 46]]; }
    else if (h.roof === 'saltbox') { roof = [[x0 - 14, top], [x0 + 64, top - 62], [x1 + 14, top - 14], [x1 + 14, top]]; slope = [[x0 - 14, top], [x0 + 64, top - 62]]; }
    else roof = [[x0 - 6, top], [x0 - 6, top - 12], [x1 + 6, top - 12], [x1 + 6, top]];
    const pts = roof.map((p) => p.join(',')).join(' ');
    const roofStroke = fresh('roof') ? RED : INK;
    let s = '<defs>' + patterns[h.material] + '</defs><rect width="400" height="250" fill="#fff"/>';
    // Ground and basement
    s += '<path d="M0 ' + ground + 'H400" stroke="' + INK + '" stroke-width="2.5"/>';
    s += '<path d="' + Array.from({ length: 20 }, (_, i) => 'M' + (i * 20 + 4) + ' ' + (ground + 2) + 'l-8 8').join('') + '" stroke="' + INK + '" stroke-opacity=".35"/>';
    const basement = has('furnace') || has('boiler');
    if (basement) s += '<rect x="' + x0 + '" y="' + ground + '" width="' + (x1 - x0) + '" height="46" fill="#f3f6f9" stroke="' + BLUE + '" stroke-width="1.5" stroke-dasharray="5 4"/><text x="' + (x1 - 8) + '" y="' + (ground + 40) + '" text-anchor="end" font-size="9" letter-spacing="2" fill="' + BLUE + '">BASEMENT</text>';
    // Chimney behind the roof
    if (has('chimney')) s += '<rect x="' + (x1 - 62) + '" y="' + (top - 76) + '" width="20" height="72" fill="#b8a194" stroke="' + INK + '" stroke-width="2"/><path d="M' + (x1 - 66) + ' ' + (top - 76) + 'h28" stroke="' + INK + '" stroke-width="4"/>';
    // Walls, floors, windows and a door
    s += '<rect x="' + x0 + '" y="' + top + '" width="' + (x1 - x0) + '" height="' + (ground - top) + '" fill="#f7f9fb" stroke="' + INK + '" stroke-width="2.5"/>';
    for (let f = 0; f < h.stories; f++) {
      const fy = ground - (f + 1) * story;
      if (f > 0) s += '<path d="M' + x0 + ' ' + (fy + story) + 'H' + x1 + '" stroke="' + INK + '" stroke-opacity=".25" stroke-dasharray="3 3"/>';
      const wins = f === 0 ? [x0 + 22, x1 - 52] : [x0 + 22, 185, x1 - 52];
      wins.forEach((wx) => { s += '<rect x="' + wx + '" y="' + (fy + 14) + '" width="30" height="30" fill="#dbe7f2" stroke="' + INK + '" stroke-width="2"/><path d="M' + (wx + 15) + ' ' + (fy + 14) + 'v30M' + wx + ' ' + (fy + 29) + 'h30" stroke="' + INK + '" stroke-width="1"/>'; });
      if (f === 0) s += '<rect x="186" y="' + (ground - 44) + '" width="28" height="44" fill="#c9d4de" stroke="' + INK + '" stroke-width="2"/><circle cx="208" cy="' + (ground - 22) + '" r="1.8" fill="' + INK + '"/>';
    }
    // Ducts: risers from the basement, or a trunk in the attic
    if (has('ducts')) {
      const dc = fresh('ducts') ? RED : BLUE;
      if (basement) s += '<path d="M' + (x0 + 64) + ' ' + (ground + 14) + 'H' + (x1 - 20) + 'M' + (x0 + 96) + ' ' + (ground + 14) + 'V' + (top + 10) + 'M' + (x1 - 20) + ' ' + (ground + 14) + 'V' + (top + 10) + '" fill="none" stroke="' + dc + '" stroke-width="3" stroke-dasharray="7 4"/>';
      else s += '<path d="M' + (x0 + 16) + ' ' + (top - 8) + 'H' + (x1 - 16) + 'M' + (x0 + 50) + ' ' + (top - 8) + 'v14M' + (x1 - 50) + ' ' + (top - 8) + 'v14" fill="none" stroke="' + dc + '" stroke-width="3" stroke-dasharray="7 4"/>';
    }
    // Roof
    s += '<polygon points="' + pts + '" fill="url(#' + pid + ')" stroke="' + roofStroke + '" stroke-width="' + (fresh('roof') ? 3.5 : 2.5) + '" stroke-linejoin="round"/>';
    if (h.roof !== 'flat') s += '<path d="M' + (x0 - 16) + ' ' + (top + 1) + 'H' + (x1 + 16) + '" stroke="' + INK + '" stroke-width="4"/>';
    if (has('skylight') && slope) {
      const at = (t) => [slope[0][0] + (slope[1][0] - slope[0][0]) * t, slope[0][1] + (slope[1][1] - slope[0][1]) * t];
      const a = at(0.45), b = at(0.72);
      s += '<polygon points="' + a[0] + ',' + a[1] + ' ' + b[0] + ',' + b[1] + ' ' + (b[0] + 26) + ',' + b[1] + ' ' + (a[0] + 26) + ',' + a[1] + '" fill="#a9cdea" stroke="' + (fresh('skylight') ? RED : INK) + '" stroke-width="2.5"/>';
    }
    // Equipment outside
    const unit = (x, y, w, hh, c, label) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + hh + '" fill="#eef2f5" stroke="' + c + '" stroke-width="2.5"/>' +
      '<path d="' + Array.from({ length: 5 }, (_, i) => 'M' + (x + 5) + ' ' + (y + 7 + i * (hh - 12) / 4) + 'h' + (w - 10)).join('') + '" stroke="' + c + '" stroke-opacity=".5"/>' +
      '<circle cx="' + (x + w / 2) + '" cy="' + (y + hh / 2) + '" r="' + Math.min(w, hh) * 0.3 + '" fill="#fff" stroke="' + c + '" stroke-width="2"/>' +
      (label ? '<text x="' + (x + w / 2) + '" y="' + (y - 6) + '" text-anchor="middle" font-size="9" font-weight="700" letter-spacing="1.5" fill="' + c + '">' + label + '</text>' : '');
    if (has('condenser')) s += unit(x1 + 26, ground - 38, 48, 38, fresh('condenser') ? RED : INK, 'AC') + '<path d="M' + (x1 + 26) + ' ' + (ground - 20) + 'H' + x1 + '" stroke="' + INK + '" stroke-width="2"/>';
    if (has('heatpump')) s += '<path d="M' + (x1 + 30) + ' ' + ground + 'v-16M' + (x1 + 70) + ' ' + ground + 'v-16" stroke="' + INK + '" stroke-width="3"/>' + unit(x1 + 24, ground - 56, 52, 40, fresh('heatpump') ? RED : INK, 'HEAT PUMP') + '<path d="M' + (x1 + 24) + ' ' + (ground - 36) + 'H' + x1 + '" stroke="' + INK + '" stroke-width="2"/>';
    if (has('minisplit')) {
      const c = fresh('minisplit') ? RED : INK;
      s += '<rect x="' + (x0 + 20) + '" y="' + (top + 8) + '" width="44" height="12" rx="3" fill="#fff" stroke="' + c + '" stroke-width="2"/><path d="M' + (x0 + 64) + ' ' + (top + 14) + 'H' + (x1 + 10) + 'V' + (ground - 30) + '" fill="none" stroke="' + c + '" stroke-width="2" stroke-dasharray="4 3"/>' + unit(x1 + 22, ground - 34, 42, 34, c, 'MINI-SPLIT');
    }
    // Equipment in the basement
    if (has('furnace')) {
      const c = fresh('furnace') ? RED : INK;
      s += '<rect x="' + (x0 + 34) + '" y="' + (ground + 4) + '" width="30" height="38" fill="#fff" stroke="' + c + '" stroke-width="2.5"/><path d="M' + (x0 + 49) + ' ' + (ground + 36) + 'c-6 0-7-6-3-10 1 3 3 3 3 0 0-4 2-6 5-8-1 4 3 6 3 10 0 5-3 8-8 8Z" fill="' + RED + '"/><path d="M' + (x0 + 49) + ' ' + (ground + 4) + 'V' + (ground - 4) + '" stroke="' + c + '" stroke-width="3"/>';
    }
    if (has('boiler')) {
      const c = fresh('boiler') ? RED : INK;
      s += '<rect x="' + (x0 + 30) + '" y="' + (ground + 6) + '" width="34" height="34" rx="4" fill="#fff" stroke="' + c + '" stroke-width="2.5"/><circle cx="' + (x0 + 47) + '" cy="' + (ground + 23) + '" r="8" fill="none" stroke="' + c + '" stroke-width="2"/>';
      s += '<path d="M' + (x0 + 64) + ' ' + (ground + 14) + 'H' + (x1 - 24) + 'V' + (top + 46) + '" fill="none" stroke="' + c + '" stroke-width="2"/>';
      for (let f = 0; f < h.stories; f++) {
        const ry = ground - f * story - 20;
        s += '<rect x="' + (x1 - 42) + '" y="' + (ry - 4) + '" width="24" height="16" fill="#fff" stroke="' + c + '" stroke-width="1.5"/><path d="M' + (x1 - 38) + ' ' + (ry - 4) + 'v16M' + (x1 - 33) + ' ' + (ry - 4) + 'v16M' + (x1 - 28) + ' ' + (ry - 4) + 'v16M' + (x1 - 23) + ' ' + (ry - 4) + 'v16" stroke="' + c + '"/>';
      }
    }
    // What was new
    const newText = 'NEW: ' + h.fresh.map((id) => FRESH_NAMES[id]).join(' + ').toUpperCase();
    s += '<rect x="12" y="12" width="' + Math.round(newText.length * 7.9 + 20) + '" height="22" fill="' + RED + '"/><text x="22" y="27" font-size="11" font-weight="700" letter-spacing="1.2" fill="#fff">' + esc(newText) + '</text>';
    return s;
  }

  const stars = (n) => '<span class="text-amber" aria-hidden="true">' + '★'.repeat(n) + '</span><span class="text-line" aria-hidden="true">' + '★'.repeat(5 - n) + '</span><span class="sr-only">' + n + ' out of 5 stars</span>';
  function reviewCard(r) {
    return '<li class="card-soft flex flex-col p-6"><p class="text-lg">' + stars(r.stars) + '</p><blockquote class="mt-3 flex-1 text-[1.05rem] leading-relaxed">“' + esc(r.text) + '”</blockquote><p class="mt-4 border-t border-line pt-3 text-sm"><span class="font-bold">' + esc(r.by) + '</span><span class="text-steel">, ' + esc(r.area) + ' · ' + esc(PROJECT_TYPES[r.type]) + ' · ' + esc(usDate(r.date)) + '</span></p></li>';
  }
  // Each job is dated in the latest year that puts its review (or, with no review, the 1st of its month) before
  // today, so the work stays recent as the years go by and a June hailstorm is always finished in June.
  PROJECTS.forEach((p) => {
    const r = REVIEWS.find((x) => x.area === p.area);
    const offset = r ? r.after : 0;
    let y = yearOf(today.key);
    while (addDays(keyOf(y, p.month, 1), offset) >= today.key) y--;
    p.finished = MONTH_LONG[p.month - 1] + ' ' + y;
    if (r) r.date = addDays(keyOf(y, p.month, 1), offset);
  });
  REVIEWS.forEach((r) => { if (!r.date) r.date = addDays(today.key, -r.after); });
  (function () {
    const grid = $('[data-projects]');
    const reviewsEl = $('[data-reviews]');
    if (grid) {
      grid.innerHTML = PROJECTS.map((p) => '<li class="card flex flex-col" data-type="' + p.type + '" id="' + p.id + '"><svg viewBox="0 0 400 250" class="block h-auto w-full border-b-2 border-ink" role="img" aria-label="' + esc('Front elevation: ' + p.title) + '">' + houseArt(p.house, p.id) + '</svg>' +
        '<div class="flex flex-1 flex-col p-5 sm:p-6"><p class="flex flex-wrap gap-2"><span class="tag ' + (p.type === 'storm' ? 'tag-amber' : p.type === 'heat' ? 'tag-signal' : '') + '">' + esc(PROJECT_TYPES[p.type]) + '</span><span class="tag">' + esc(p.area) + ' · ' + p.zip + '</span></p>' +
        '<h3 class="mt-3 font-display text-2xl font-medium uppercase leading-tight tracking-[0.01em]">' + esc(p.title) + '</h3><p class="mt-2 text-steel">' + esc(p.summary) + '</p>' +
        '<details class="mt-4 border-t-2 border-line pt-3"><summary class="flex items-center justify-between gap-3 font-display font-medium uppercase tracking-[0.08em] text-blueprint">Scope of work<span class="faq-icon" aria-hidden="true"></span></summary><ul class="mt-3 space-y-2">' + p.scope.map((x) => '<li class="flex gap-3">' + CHECK_ICON.replace('class="', 'class="text-signal ') + '<span>' + esc(x) + '</span></li>').join('') + '</ul></details>' +
        '<dl class="mt-auto grid grid-cols-3 gap-3 border-t border-line pt-4 text-sm"><div class="pt-2"><dt class="text-steel">Finished</dt><dd class="font-bold">' + esc(p.finished) + '</dd></div><div class="pt-2"><dt class="text-steel">On site</dt><dd class="font-bold">' + plural(p.days, 'day') + '</dd></div><div class="pt-2"><dt class="text-steel">Size</dt><dd class="font-bold">' + esc(p.size) + '</dd></div></dl></div></li>').join('');
    }
    if (reviewsEl) reviewsEl.innerHTML = REVIEWS.slice().sort((a, b) => (a.date < b.date ? 1 : -1)).map((r) => reviewCard(r).replace('<li class="', '<li data-type="' + r.type + '" class="')).join('');
    const avg = REVIEWS.reduce((s, r) => s + r.stars, 0) / REVIEWS.length;
    set('[data-review-avg]', avg.toFixed(1));
    set('[data-review-count]', plural(REVIEWS.length, 'review'));
    $$('[data-reviews-home]').forEach((ul) => { ul.innerHTML = REVIEWS.filter((r) => r.stars === 5).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 3).map(reviewCard).join(''); });

    const chips = $$('[data-filter]');
    if (!chips.length) return;
    function apply(type, push) {
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c.getAttribute('data-filter') === type)));
      let shown = 0, shownReviews = 0;
      $$('[data-projects] > li').forEach((li) => { const on = type === 'all' || li.getAttribute('data-type') === type; li.hidden = !on; if (on) shown++; });
      $$('[data-reviews] > li').forEach((li) => { const on = type === 'all' || li.getAttribute('data-type') === type; li.hidden = !on; if (on) shownReviews++; });
      set('[data-project-count]', plural(shown, 'project') + ' and ' + plural(shownReviews, 'review') + (type === 'all' ? '' : ' in ' + PROJECT_TYPES[type].toLowerCase()));
      if (push) {
        const u = new URL(window.location.href);
        if (type === 'all') u.searchParams.delete('type'); else u.searchParams.set('type', type);
        window.history.replaceState(null, '', u);
      }
    }
    chips.forEach((c) => c.addEventListener('click', () => apply(c.getAttribute('data-filter'), true)));
    const t = params.get('type');
    apply(hasOwn(PROJECT_TYPES, t) ? t : 'all', false);
  })();

  /* ------------------------------------------------------------------
   * 15. Crew — portraits drawn from CREW
   * ------------------------------------------------------------------ */
  function portrait(c) {
    const L = c.look;
    const hair = {
      short: '<path d="M38 50c0-18 10-26 22-26s22 8 22 26c-4-8-12-12-22-12s-18 4-22 12Z" fill="' + L.hair + '"/>',
      long: '<path d="M38 50c2-14 10-22 22-22s20 8 22 22c-8-8-14-10-22-10s-14 2-22 10Z" fill="' + L.hair + '"/>',
      bun: '<circle cx="60" cy="22" r="9" fill="' + L.hair + '"/><path d="M38 52c0-18 10-26 22-26s22 8 22 26c-6-10-14-12-22-12s-16 2-22 12Z" fill="' + L.hair + '"/>',
      curly: '<g fill="' + L.hair + '"><circle cx="44" cy="40" r="9"/><circle cx="54" cy="32" r="10"/><circle cx="67" cy="32" r="10"/><circle cx="77" cy="41" r="9"/><circle cx="40" cy="52" r="6"/><circle cx="80" cy="52" r="6"/></g>',
      bald: ''
    };
    const hat = {
      cap: '<path d="M37 46c0-16 10-23 23-23s23 7 23 23Z" fill="#0d1b2a"/><path d="M60 46h30c0 4-4 6-10 6H60Z" fill="#0d1b2a"/><circle cx="60" cy="24" r="2.5" fill="#c0291a"/>',
      hard: '<path d="M34 48c0-18 12-27 26-27s26 9 26 27Z" fill="#f3a817" stroke="#0d1b2a" stroke-width="2"/><path d="M28 48h64v6H28Z" fill="#f3a817" stroke="#0d1b2a" stroke-width="2"/><path d="M60 22v26" stroke="#0d1b2a" stroke-width="2"/>',
      '': ''
    };
    return '<svg viewBox="0 0 120 120" class="block h-auto w-full" aria-hidden="true" focusable="false">' +
      '<rect width="120" height="120" fill="#15406b"/><path d="M0 20H120M0 40H120M0 60H120M0 80H120M0 100H120M20 0V120M40 0V120M60 0V120M80 0V120M100 0V120" stroke="#fff" stroke-opacity=".08"/>' +
      '<path d="M18 120c2-22 18-34 42-34s40 12 42 34Z" fill="' + L.shirt + '"/><path d="M50 86l10 12 10-12" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>' +
      '<rect x="52" y="70" width="16" height="18" fill="' + L.skin + '"/>' +
      // Long hair falls behind the face.
      (L.style === 'long' ? '<path d="M34 92c-6-30 0-66 26-66s32 36 26 66H76c4-18 2-38-16-40-18 2-20 22-16 40Z" fill="' + L.hair + '"/>' : '') +
      '<ellipse cx="60" cy="56" rx="21" ry="25" fill="' + L.skin + '"/>' +
      (L.beard ? '<path d="M40 60c2 16 10 22 20 22s18-6 20-22c-4 6-10 8-20 8s-16-2-20-8Z" fill="' + L.hair + '" opacity=".9"/>' : '') +
      '<circle cx="52" cy="56" r="2.2" fill="#0d1b2a"/><circle cx="68" cy="56" r="2.2" fill="#0d1b2a"/><path d="M54 68q6 4 12 0" fill="none" stroke="#0d1b2a" stroke-width="2" stroke-linecap="round"/>' +
      (L.glasses ? '<g fill="none" stroke="#0d1b2a" stroke-width="2"><circle cx="52" cy="56" r="6.5"/><circle cx="68" cy="56" r="6.5"/><path d="M58.5 56h3"/></g>' : '') +
      (L.hat && hasOwn(hat, L.hat) ? hat[L.hat] : hasOwn(hair, L.style) ? hair[L.style] : '') + '</svg>';
  }
  (function () {
    const ul = $('[data-crew]');
    if (!ul) return;
    const year = yearOf(today.key);
    ul.innerHTML = CREW.map((c) => '<li class="sheet flex flex-col"><div class="border-b-2 border-ink">' + portrait(c) + '</div><div class="flex flex-1 flex-col p-5"><h3 class="font-display text-2xl font-medium uppercase leading-tight">' + esc(c.name) + '</h3><p class="font-bold text-signal">' + esc(c.role) + '</p><p class="mt-2 flex-1 text-steel">' + esc(c.note) + '</p><p class="mt-4 border-t border-line pt-3 text-sm font-bold">With us ' + plural(year - c.since, 'year') + ' (since ' + c.since + ')</p></div></li>').join('');
  })();

  /* ------------------------------------------------------------------
   * 16. Contact form — [data-contact-form]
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
      /* Connect a form service here (see the request form above for a Formspree example) and show the
         confirmation only when it answers OK. */
      const done = $('[data-contact-success]');
      set('[data-contact-name]', firstName(v('name')), done);
      set('[data-contact-ref]', reference('VR-'), done);
      set('[data-contact-by]', officeStatus().open ? 'today' : longDate(nextBusinessDay(today.key)), done);
      form.hidden = true;
      done.hidden = false;
      $('[data-contact-success-title]', done).focus();
    });
    $$('input, textarea', form).forEach((el) => el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') setError(form, el.name, ''); }));
  })();

  // Footer year and "since 1981" counts
  set('[data-year]', String(yearOf(today.key)));
  $$('[data-years-since]').forEach((el) => { el.textContent = String(yearOf(today.key) - +el.getAttribute('data-years-since')); });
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
