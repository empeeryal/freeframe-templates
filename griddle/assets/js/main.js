/* Mullet Moon (Griddle template) — all template JavaScript. Vanilla, no dependencies.
 *
 *  1. Data            business, places, weekly schedule, closures, special events, menu, ordering, catering, reviews
 *  2. Helpers         DOM, storage, money, Central time, dates, closed days
 *  3. Header          sticky header, accessible mobile menu, reveal, toast
 *  4. Truck schedule  stops on a date, "Where's the truck?" status, this week's stops
 *  5. Calendar files  .ics downloads for weekly stops and special events
 *  6. Schedule page   weekly rotation, the map, special events with filters
 *  7. Menu art        an SVG drawing for every dish, worked out from the menu data
 *  8. Cart            saved order lines, prices, the item dialog, cart badges
 *  9. Menu page       diet filters, sold-out badges, add to order
 * 10. Order ahead     stop and pickup time, cart editing, tip, tax, confirmation
 * 11. Catering        quote builder, inquiry form with date rules and a saved draft
 * 12. Reviews         topic filter, sort and the rating summary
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
  // Puts a <select> back on the option its markup selects (or the first one).
  function resetSelect(sel) {
    const def = Array.prototype.find.call(sel.options, (o) => o.defaultSelected) || sel.options[0];
    if (def) sel.value = def.value;
  }

  /* ------------------------------------------------------------------
   * 1. Data — times are "HH:MM" in TIME_ZONE. Weekday indexes: 0 = Sunday … 6 = Saturday.
   * ------------------------------------------------------------------ */
  const TIME_ZONE = 'America/Chicago';

  const BUSINESS = {
    name: 'Mullet Moon',
    phone: '(850) 555-0184',
    email: 'hello@mulletmoon.example',
    site: 'mulletmoon.example',
    catering: 'Sully'
  };

  // Every place the truck parks. x, y place the pin on the schedule page map (a 640 × 400 drawing); city is optional
  // (Pensacola when left out).
  const PLACES = {
    maritime: { name: 'Community Maritime Park', short: 'Maritime Park', area: 'Downtown', street: 'W Main St, on the bay trail side', zip: '32502', x: 286, y: 300 },
    hitzman: { name: 'Hitzman Park', short: 'Hitzman Park', area: 'North Pensacola', street: 'Langley Ave, by the ball fields', zip: '32504', x: 396, y: 62 },
    wayside: { name: 'Wayside Park', short: 'Wayside Park', area: 'Bayfront', street: 'Bayfront Pkwy at the bay bridge', zip: '32501', x: 470, y: 298 },
    ferdinand: { name: 'Plaza Ferdinand VII', short: 'Plaza Ferdinand', area: 'Downtown', street: 'S Palafox St at Government St', zip: '32502', x: 338, y: 262 },
    sanders: { name: 'Sanders Beach', short: 'Sanders Beach', area: 'West Side', street: 'S I St, at the bay', zip: '32502', x: 150, y: 296 },
    texar: { name: 'Bayou Texar boat launch', short: 'Bayou Texar', area: 'East Hill', street: 'Bayou Blvd, by the launch ramp', zip: '32503', x: 520, y: 150 },
    northhill: { name: 'Baylen Street block', short: 'Baylen Street', area: 'North Hill', street: 'N Baylen St at W Lee St', zip: '32501', x: 300, y: 178 },
    beach: { name: 'Quietwater Beach boardwalk', short: 'Quietwater Beach', area: 'Pensacola Beach', street: 'Via de Luna Dr, by the boardwalk', city: 'Pensacola Beach', zip: '32561', x: 592, y: 366 }
  };

  // The weekly rotation: the stops for each weekday, in time order. An empty list is a day off.
  const SCHEDULE = [
    [{ place: 'sanders', start: '11:00', end: '15:00' }],                                                // Sunday
    [],                                                                                                  // Monday
    [{ place: 'maritime', start: '11:00', end: '14:00' }],                                               // Tuesday
    [{ place: 'hitzman', start: '11:00', end: '14:00' }],                                                // Wednesday
    [{ place: 'wayside', start: '11:00', end: '14:00' }],                                                // Thursday
    [{ place: 'maritime', start: '11:00', end: '14:00' }, { place: 'ferdinand', start: '17:00', end: '21:30' }], // Friday
    [{ place: 'ferdinand', start: '10:00', end: '15:00' }]                                               // Saturday
  ];
  // Why a weekday has no stops, shown in the status and the schedule.
  const DAY_OFF_NOTE = 'Prep day at the commissary';

  // Holidays the truck stays home, worked out for any year in closedDays(). The truck closes on the day itself
  // (there's no observed Friday or Monday). Remove an id to work that day.
  const CLOSED_HOLIDAYS = ['new-year', 'easter', 'thanksgiving', 'christmas-eve', 'christmas'];
  // One-off days off on top of the holidays, as { date: 'YYYY-MM-DD', label }.
  // Example: { date: '2027-05-04', label: 'Truck in the shop for new tires' }
  const EXTRA_CLOSED = [];

  // Special events. The dates below are real; while KEEP_DEMO_CURRENT is true they move forward by the whole weeks
  // since DEMO_ANCHOR, so the list is always upcoming and weekdays never change. Set it to false once you enter your
  // own dates: past events then drop off the list on their own. An event that lands on a closed day isn't shown.
  const KEEP_DEMO_CURRENT = true;
  const DEMO_ANCHOR = '2026-12-13';
  const EVENT_TYPES = {
    market: 'Night markets',
    neighborhood: 'Neighborhood nights',
    festival: 'Festivals',
    sports: 'Races and rides'
  };
  const EVENTS = [
    { id: 'baylen-supper-dec', date: '2026-12-14', start: '17:00', end: '20:00', type: 'neighborhood', place: 'northhill', title: 'Monday Supper on Baylen Street', blurb: 'North Hill closes a block of Baylen Street for one Monday a month. Porch lights, lawn chairs and gumbo by the cup.' },
    { id: 'porch-night-dec', date: '2026-12-17', start: '17:30', end: '21:00', type: 'neighborhood', place: 'texar', title: 'East Hill Porch Night', blurb: 'Neighbors, a string band and the truck parked by the launch. Bring a chair; we bring the hushpuppies.' },
    { id: 'night-market-dec', date: '2026-12-19', start: '17:00', end: '21:00', type: 'market', place: 'wayside', title: 'Bayfront Night Market', blurb: 'Forty makers under lights along the water, with three trucks and a sunset over the bridge.' },
    { id: 'sound-sunset-dec', date: '2026-12-27', start: '16:00', end: '19:00', type: 'neighborhood', place: 'beach', title: 'Sound-Side Sunset Session', blurb: 'A slow Sunday supper on the island: Royal Red tacos, sweet tea and the sun going down over the sound.' },
    { id: 'night-market-jan', date: '2027-01-02', start: '17:00', end: '21:00', type: 'market', place: 'wayside', title: 'Bayfront Night Market', blurb: 'The first market of the month: makers, music and the truck at the east end of the lot.' },
    { id: 'waterfront-5k', date: '2027-01-09', start: '07:00', end: '09:30', type: 'sports', place: 'maritime', title: 'Waterfront 5K Finish Line', blurb: 'Runners finish by the bay and we open the window early with shrimp and grits and coffee-strength sweet tea.' },
    { id: 'porch-night-jan', date: '2027-01-14', start: '17:30', end: '21:00', type: 'neighborhood', place: 'texar', title: 'East Hill Porch Night', blurb: 'Second Thursday on the bayou. The string band takes requests; we take orders.' },
    { id: 'gumbo-cookoff', date: '2027-01-18', start: '11:00', end: '15:00', type: 'festival', place: 'maritime', title: 'Gumbo and Chili Cook-Off', blurb: 'Twenty pots, one wooden spoon trophy. Arlette defends her seafood gumbo title; tasting cups for everyone.' },
    { id: 'sound-sunset-jan', date: '2027-01-24', start: '16:00', end: '19:00', type: 'neighborhood', place: 'beach', title: 'Sound-Side Sunset Session', blurb: 'Back on the island for a Sunday sunset. The window stays open until the last light.' },
    { id: 'night-market-feb', date: '2027-02-06', start: '17:00', end: '21:00', type: 'market', place: 'wayside', title: 'Bayfront Night Market', blurb: 'Makers, a brass trio and a pop-up flower stand. Smoked mullet dip by the pint for the walk home.' },
    { id: 'porch-night-feb', date: '2027-02-11', start: '17:30', end: '21:00', type: 'neighborhood', place: 'texar', title: 'East Hill Porch Night', blurb: 'The porch-night regulars, the bayou breeze and a special Royal Red boil plate.' },
    { id: 'baylen-supper-feb', date: '2027-02-15', start: '17:00', end: '20:00', type: 'neighborhood', place: 'northhill', title: 'Monday Supper on Baylen Street', blurb: 'One Monday a month we skip prep day for North Hill. Kids eat free with a grown-up plate.' },
    { id: 'brass-band-afternoon', date: '2027-02-20', start: '16:00', end: '21:00', type: 'festival', place: 'ferdinand', title: 'Oysters and Brass on the Plaza', blurb: 'Three brass bands, an oyster bar from our friends on the bay and the truck turning out po’boys until dark.' },
    { id: 'paddle-race', date: '2027-02-28', start: '07:30', end: '10:30', type: 'sports', place: 'texar', title: 'Bayou Texar Paddle Race', blurb: 'Kayaks and paddleboards race the bayou. Breakfast bowls at the finish, before our Sunday stop.' },
    { id: 'night-market-mar', date: '2027-03-06', start: '17:00', end: '21:00', type: 'market', place: 'wayside', title: 'Bayfront Night Market', blurb: 'The market’s biggest month: sixty makers and three bands, with the truck at the east end.' },
    { id: 'porch-night-mar', date: '2027-03-11', start: '17:30', end: '21:00', type: 'neighborhood', place: 'texar', title: 'East Hill Porch Night', blurb: 'Longer evenings by the bayou. Bring a chair and a neighbor.' },
    { id: 'baylen-supper-mar', date: '2027-03-15', start: '17:00', end: '20:00', type: 'neighborhood', place: 'northhill', title: 'Monday Supper on Baylen Street', blurb: 'Gumbo, pea cake bowls and a block of North Hill porches lit up.' },
    { id: 'kite-day', date: '2027-03-20', start: '16:00', end: '20:00', type: 'festival', place: 'beach', title: 'Kite Day on the Island', blurb: 'Kites over the Gulf all afternoon, and the truck parked at the boardwalk with cold agua fresca.' },
    { id: 'saturday-spin', date: '2027-03-27', start: '07:00', end: '09:30', type: 'sports', place: 'maritime', title: 'Saturday Spin Breakfast Stop', blurb: 'A 30-mile group ride ends at the bay. Shrimp and grits for the riders before our Saturday stop.' },
    { id: 'night-market-apr', date: '2027-04-03', start: '17:00', end: '21:00', type: 'market', place: 'wayside', title: 'Bayfront Night Market', blurb: 'Spring market by the water, with string lights, makers and a long line for Royal Red tacos.' }
  ];

  // The menu. diet: keys of DIETS. status: null, 'low' (a "Few left" badge) or 'soldout' (can't be ordered).
  // mods: keys of MODS, the choices offered in the add-to-order dialog. Prices in dollars.
  const DIETS = { gf: 'Gluten-free', veg: 'Vegetarian', spicy: 'Spicy' };
  const MENU_SECTIONS = [
    { id: 'tacos', name: 'Tacos and bowls' },
    { id: 'poboys', name: 'Po’boys' },
    { id: 'combos', name: 'Combos' },
    { id: 'sides', name: 'Sides and snacks' },
    { id: 'sweets', name: 'Sweets' },
    { id: 'drinks', name: 'Drinks' }
  ];
  // Modifier groups. type 'one': pick one (the first choice is the default); 'many': any number, none by default.
  const MODS = {
    tortilla: { label: 'Tortillas', type: 'one', choices: [{ id: 'corn', label: 'Corn', price: 0 }, { id: 'flour', label: 'Flour', price: 0 }] },
    heat: { label: 'Heat', type: 'one', choices: [{ id: 'classic', label: 'Classic', price: 0 }, { id: 'mild', label: 'Mild', price: 0 }, { id: 'swamp', label: 'Swamp hot', price: 0 }] },
    dressed: { label: 'How it comes', type: 'one', choices: [{ id: 'dressed', label: 'Dressed: lettuce, tomato, pickles, remoulade', price: 0 }, { id: 'plain', label: 'Plain, remoulade on the side', price: 0 }] },
    bread: { label: 'Bread', type: 'one', choices: [{ id: 'french', label: 'French loaf', price: 0 }, { id: 'gfroll', label: 'Gluten-free roll', price: 1.5 }] },
    tacoextras: { label: 'Extras', type: 'many', choices: [{ id: 'avocado', label: 'Avocado', price: 2 }, { id: 'cotija', label: 'Extra cotija', price: 1 }, { id: 'jalapenos', label: 'Pickled jalapeños', price: 0.5 }] },
    poboyextras: { label: 'Extras', type: 'many', choices: [{ id: 'pepperjack', label: 'Pepper jack', price: 1 }, { id: 'bacon', label: 'Bacon', price: 2 }, { id: 'remoulade', label: 'Extra remoulade', price: 0.75 }] },
    cup: { label: 'Size', type: 'one', choices: [{ id: 'cup', label: 'Cup (8 oz)', price: 0 }, { id: 'bowl', label: 'Bowl (16 oz)', price: 4 }] },
    drink: { label: 'Size', type: 'one', choices: [{ id: 'regular', label: '16 oz', price: 0 }, { id: 'large', label: '32 oz', price: 1.5 }] }
  };
  const MENU = [
    { id: 'mahi-tacos', section: 'tacos', name: 'Blackened Mahi Tacos', price: 13, diet: ['gf', 'spicy'], status: null, mods: ['tortilla', 'heat', 'tacoextras'], blurb: 'Three tacos of blackened mahi, lime slaw, mango salsa and comeback sauce. Gluten-free on corn tortillas.' },
    { id: 'royal-red-tacos', section: 'tacos', name: 'Royal Red Shrimp Tacos', price: 15, diet: ['gf'], status: 'low', mods: ['tortilla', 'tacoextras'], blurb: 'Sweet deep-water Royal Reds, butter-griddled, with pickled onion, cotija and lime crema.' },
    { id: 'grits-bowl', section: 'tacos', name: 'Shrimp and Grits Bowl', price: 15, diet: ['gf'], status: null, mods: ['heat'], blurb: 'Stone-ground cheese grits, Gulf shrimp in tasso gravy, scallions and a griddled lemon.' },
    { id: 'pea-cake-bowl', section: 'tacos', name: 'Black-Eyed Pea Cake Bowl', price: 12, diet: ['veg', 'gf', 'spicy'], status: null, mods: ['heat'], blurb: 'Crisp cornmeal pea cakes on dirty rice with collards and pepper jelly.' },
    { id: 'shrimp-poboy', section: 'poboys', name: 'Gulf Shrimp Po’boy', price: 14, diet: [], status: null, mods: ['dressed', 'bread', 'poboyextras'], blurb: 'A pile of cornmeal-fried Gulf shrimp on a crackly French loaf. Dressed, as it should be.' },
    { id: 'grouper-poboy', section: 'poboys', name: 'Fried Grouper Po’boy', price: 16, diet: [], status: null, mods: ['dressed', 'bread', 'poboyextras'], blurb: 'A thick grouper fillet in a light beer batter, with house remoulade and bread-and-butter pickles.' },
    { id: 'softshell-poboy', section: 'poboys', name: 'Soft-Shell Crab Po’boy', price: 18, diet: [], status: 'soldout', mods: ['dressed', 'bread'], blurb: 'A whole fried soft-shell blue crab, legs and all. Only when the crabs are shedding.' },
    { id: 'pork-poboy', section: 'poboys', name: 'Lemongrass Pork Po’boy', price: 14, diet: ['spicy'], status: null, mods: ['bread', 'heat'], blurb: 'Quang’s grilled lemongrass pork with pickled carrot and daikon, cilantro, jalapeño and chili mayo.' },
    { id: 'green-tomato-poboy', section: 'poboys', name: 'Fried Green Tomato Po’boy', price: 12, diet: ['veg'], status: null, mods: ['dressed', 'bread', 'poboyextras'], blurb: 'Cornmeal-crusted green tomatoes, pimento cheese and pickled okra.' },
    { id: 'poboy-combo', section: 'combos', name: 'Po’boy Combo', price: 19, diet: [], status: null, mods: [], blurb: 'Any po’boy with a side and a drink.',
      combo: [{ id: 'main', label: 'Po’boy', items: ['shrimp-poboy', 'grouper-poboy', 'softshell-poboy', 'pork-poboy', 'green-tomato-poboy'] }, { id: 'side', label: 'Side', items: ['hushpuppies', 'street-corn'] }, { id: 'drink', label: 'Drink', items: ['sweet-tea', 'satsuma-lemonade', 'agua-fresca'] }] },
    { id: 'taco-combo', section: 'combos', name: 'Taco Plate Combo', price: 18, diet: [], status: null, mods: [], blurb: 'Tacos with a side and a drink.',
      combo: [{ id: 'main', label: 'Tacos', items: ['mahi-tacos', 'royal-red-tacos'] }, { id: 'side', label: 'Side', items: ['street-corn', 'hushpuppies'] }, { id: 'drink', label: 'Drink', items: ['sweet-tea', 'satsuma-lemonade', 'agua-fresca'] }] },
    { id: 'hushpuppies', section: 'sides', name: 'Jalapeño Hushpuppies', price: 6, diet: ['veg', 'spicy'], status: null, mods: [], blurb: 'A paper boat of eight, with honey butter for dunking.' },
    { id: 'street-corn', section: 'sides', name: 'Gulf Street Corn', price: 5, diet: ['veg', 'gf'], status: null, mods: [], blurb: 'Griddled corn on a stick with lime crema, cotija and Old Bay-style seasoning.' },
    { id: 'mullet-dip', section: 'sides', name: 'Smoked Mullet Dip', price: 9, diet: [], status: null, mods: [], blurb: 'Our namesake: mullet smoked over pecan wood, whipped with cream cheese, with saltines and pickled jalapeños.' },
    { id: 'gumbo', section: 'sides', name: 'Seafood Gumbo', price: 7, diet: ['spicy'], status: null, mods: ['cup'], blurb: 'Dark-roux gumbo with shrimp, crab and andouille over rice. Arlette’s grandmother’s recipe.' },
    { id: 'banana-pudding', section: 'sweets', name: 'Banana Pudding', price: 5, diet: ['veg'], status: null, mods: [], blurb: 'Vanilla custard, ripe bananas and wafers, made every morning.' },
    { id: 'key-lime-pie', section: 'sweets', name: 'Key Lime Hand Pie', price: 5, diet: ['veg'], status: 'low', mods: [], blurb: 'A flaky half-moon of tart key lime curd, dusted with sugar.' },
    { id: 'sweet-tea', section: 'drinks', name: 'Sweet Tea', price: 3, diet: ['gf', 'veg'], status: null, mods: ['drink'], blurb: 'Brewed strong, sweetened warm, poured over a mountain of ice.' },
    { id: 'satsuma-lemonade', section: 'drinks', name: 'Satsuma Lemonade', price: 4, diet: ['gf', 'veg'], status: null, mods: ['drink'], blurb: 'Fresh lemons and Panhandle satsumas, squeezed at the window.' },
    { id: 'agua-fresca', section: 'drinks', name: 'Watermelon Agua Fresca', price: 4, diet: ['gf', 'veg'], status: null, mods: ['drink'], blurb: 'Watermelon, lime and a little mint.' }
  ];

  // Ordering ahead. Pickup slots run every SLOT_STEP minutes from the start of a stop to LAST_PICKUP minutes before
  // it ends, never sooner than PREP_MINUTES from now. ORDER_DAYS: how many serving days are offered (today and the
  // next serving day).
  const SLOT_STEP = 10;
  const PREP_MINUTES = 15;
  const LAST_PICKUP = 10;
  const ORDER_DAYS = 2;
  const MAX_QTY = 20;
  // Sales tax: Florida's 6% state sales tax plus Escambia County's 1.5% discretionary sales surtax.
  const TAX_RATE = 0.075;
  const TIP_CHOICES = [0, 10, 15, 20];   // percent of the food subtotal
  const TIP_DEFAULT = 15;

  // Catering. Prices per guest; minGuests: the smallest party for that package.
  const CATERING_PACKAGES = {
    'taco-bar': { name: 'Gulf Taco Bar', price: 18, minGuests: 20, includes: 'Blackened mahi and Royal Red shrimp tacos, lime slaw, mango salsa, street corn, corn and flour tortillas' },
    'poboy-bar': { name: 'Po’boy Spread', price: 21, minGuests: 25, includes: 'Shrimp, grouper and fried green tomato po’boys, dressed to order, with hushpuppies and pickle bar' },
    'shrimp-boil': { name: 'Gulf Shrimp Boil', price: 27, minGuests: 40, includes: 'Royal Reds and Gulf shrimp boiled with andouille, red potatoes and corn, poured out on paper-covered tables' },
    'grits-bar': { name: 'Shrimp and Grits Brunch', price: 16, minGuests: 20, includes: 'Cheese grits, shrimp in tasso gravy, pea cakes, biscuits and a fruit board' }
  };
  // Add-ons, per guest.
  const CATERING_ADDONS = {
    drinks: { name: 'Sweet tea and satsuma lemonade', price: 2.5 },
    puppies: { name: 'Jalapeño hushpuppies', price: 3 },
    pudding: { name: 'Banana pudding cups', price: 3.5 },
    protein: { name: 'Extra protein (double the seafood)', price: 4 }
  };
  // fee: a flat charge. minimum: the smallest food total (package and add-ons) we cater; a smaller order is topped up.
  // extraHour: the price of each hour of service past the two included (truck only).
  const SERVICE_STYLES = {
    truck: { name: 'Truck on site', fee: 300, minimum: 1500, hours: 2, extraHour: 150, note: 'We park, open the window and serve to order for 2 hours.' },
    dropoff: { name: 'Drop-off', fee: 40, minimum: 450, hours: 0, extraHour: 0, note: 'Hot pans, serving tools and disposables, set up on your table.' }
  };
  const MAX_EXTRA_HOURS = 3;
  // Travel fee by ZIP code. Anything not listed is outside the catering area.
  const TRAVEL_BANDS = [
    { name: 'Pensacola', fee: 0, zips: ['32501', '32502', '32503', '32504', '32505', '32506', '32507', '32514', '32526', '32534'] },
    { name: 'Gulf Breeze, Pensacola Beach, Cantonment and Pace', fee: 60, zips: ['32561', '32563', '32533', '32571'] },
    { name: 'Milton, Molino and Navarre', fee: 125, zips: ['32570', '32583', '32577', '32566'] }
  ];
  const CATERING_MIN_GUESTS = 20;
  const CATERING_MAX_GUESTS = 300;
  const CATERING_LEAD_DAYS = 10;      // the earliest event date is this many days from today
  const CATERING_MAX_DAYS = 365;      // and the latest about a year ahead
  const DEPOSIT_RATE = 0.25;          // to hold the date
  // Dates we can't cater beyond holidays and the truck's own special events, as { date: 'YYYY-MM-DD', label }.
  // Example: { date: '2027-06-12', label: 'a wedding we’re already catering' }
  const CATERING_BLOCKED = [];
  const EVENT_KINDS = { wedding: 'Wedding or rehearsal dinner', office: 'Office lunch', party: 'Birthday or family party', school: 'School or church event', other: 'Something else' };
  const START_TIMES = ['08:00', '09:00', '10:00', '11:00', '11:30', '12:00', '13:00', '16:00', '17:00', '17:30', '18:00', '18:30', '19:00', '20:00'];

  // Reviews on reviews.html. Past reviews keep their real dates.
  const REVIEW_TOPICS = { all: 'All reviews', food: 'Food', catering: 'Catering', service: 'Ordering and service' };
  const REVIEWS = [
    { name: 'Tomasina R.', date: '2026-11-28', stars: 5, topic: 'food', title: 'The Royal Red tacos are the real deal', text: 'Sweet, buttery shrimp, pickled onion and that lime crema. I drove from Gulf Breeze on a Thursday just for these.' },
    { name: 'Linwood K.', date: '2026-11-14', stars: 5, topic: 'catering', title: 'Fed 120 at our rehearsal dinner', text: 'Sully planned the whole thing in two calls. The truck rolled into the yard, opened the window and the line never got long. Guests still talk about the shrimp boil.' },
    { name: 'Shoshana V.', date: '2026-11-02', stars: 4, topic: 'service', title: 'Order ahead actually works', text: 'Picked 12:20, walked past a long line and my bag was waiting with my name on it. Docking one star because the Friday line at Maritime Park is no joke.' },
    { name: 'Errol B.', date: '2026-10-19', stars: 5, topic: 'food', title: 'Smoked mullet dip, by the pint', text: 'I grew up on mullet dip and this is the best I’ve had outside a fish camp. Pecan smoke, not too much cream cheese.' },
    { name: 'Maybelle O.', date: '2026-10-05', stars: 5, topic: 'catering', title: 'Office lunch, no stress', text: 'Drop-off taco bar for 35. Hot, on time, labeled for gluten-free and vegetarian, and they took every pan back.' },
    { name: 'Vergil F.', date: '2026-09-21', stars: 4, topic: 'food', title: 'Pea cake bowl for the win', text: 'Finally a food truck where the vegetarian thing isn’t an afterthought. Pepper jelly on everything, please.' },
    { name: 'Lorenza S.', date: '2026-09-08', stars: 5, topic: 'service', title: 'They remember your order', text: 'Rocío at the window knows I want my po’boy plain with remoulade on the side. Every single Tuesday.' },
    { name: 'Dewitt D.', date: '2026-08-24', stars: 5, topic: 'food', title: 'Gumbo with a real roux', text: 'Dark as chocolate and full of crab. A cup is never enough; get the bowl.' },
    { name: 'Ysabel N.', date: '2026-08-10', stars: 3, topic: 'service', title: 'Sold out of soft-shells', text: 'Showed up at 1:30 and the soft-shell crab was gone. The shrimp po’boy was great, but come early on Fridays.' },
    { name: 'Garrison A.', date: '2026-07-27', stars: 5, topic: 'catering', title: 'Truck at our block party', text: 'Two hours of tacos for the whole street. Sully handled the permit questions and Dorsey parked a 22-foot truck in a cul-de-sac like it was nothing.' },
    { name: 'Tallulah H.', date: '2026-07-13', stars: 5, topic: 'food', title: 'Lemongrass pork po’boy', text: 'Banh mi meets po’boy and it works. Ask for swamp hot if you mean it.' },
    { name: 'Sherwood P.', date: '2026-06-29', stars: 4, topic: 'service', title: 'Easy to find', text: 'The schedule on the website is right every week, and the calendar button put the Wednesday stop in my phone.' },
    { name: 'Luella L.', date: '2026-06-15', stars: 5, topic: 'food', title: 'Banana pudding is mandatory', text: 'Made fresh that morning and you can tell. Cold, creamy, wafers just soft enough.' },
    { name: 'Annalise T.', date: '2026-05-30', stars: 5, topic: 'catering', title: 'Brunch for a baby shower', text: 'The shrimp and grits brunch for 40 was perfect, and they set up a pea cake option for our vegetarian guests without being asked.' }
  ];

  const STORE_CART = 'griddle:cart';
  const STORE_PICKUP = 'griddle:pickup';
  const STORE_DRAFT = 'griddle:catering-draft';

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
  const cents = (n) => Math.round(n * 100) / 100;
  // $5.00, $1,935.00
  const money = (n) => '$' + cents(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  // $5 for whole dollars, $2.50 otherwise (menu prices)
  const price = (n) => (n % 1 ? money(n) : '$' + n.toLocaleString('en-US'));

  function toMin(hhmm) { const p = hhmm.split(':'); return +p[0] * 60 + +p[1]; }
  // Minutes after midnight to 12-hour clock times: "11am", "9:30pm", "noon".
  function clock(min) {
    const h = Math.floor(min / 60) % 24, m = min % 60;
    if (h === 12 && !m) return 'noon';
    return (h % 12 || 12) + (m ? ':' + String(m).padStart(2, '0') : '') + (h < 12 ? 'am' : 'pm');
  }
  const span = (a, b) => clock(toMin(a)) + '–' + clock(toMin(b));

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
  const daysBetween = (a, b) => Math.round((dateOfKey(b) - dateOfKey(a)) / 864e5);
  const weekday = (key) => dateOfKey(key).getUTCDay();
  // A real calendar date in YYYY-MM-DD form (rejects 2026-02-30).
  function validKey(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const p = s.split('-');
    return +p[1] >= 1 && +p[1] <= 12 && keyOfDate(dateOfKey(s)) === s;
  }
  const shortDate = (key) => { const d = dateOfKey(key); return DAY[d.getUTCDay()] + ', ' + MONTH[d.getUTCMonth()] + ' ' + d.getUTCDate(); };
  const longDate = (key) => { const d = dateOfKey(key); return DAY_LONG[d.getUTCDay()] + ', ' + MONTH_LONG[d.getUTCMonth()] + ' ' + d.getUTCDate(); };
  const monthDay = (key) => { const d = dateOfKey(key); return MONTH[d.getUTCMonth()] + ' ' + d.getUTCDate(); };

  // Wall-clock time in Pensacola (TIME_ZONE), whatever the visitor's own time zone is.
  const tzParts = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  function partsAt(date) {
    const o = {};
    tzParts.formatToParts(date).forEach((p) => { o[p.type] = p.value; });
    return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour % 24, min: +o.minute };
  }
  // ?now=2027-03-15T10:30 previews the site at a Central date and time (status, schedule, events, pickup slots).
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
  // "today", "tomorrow", "Friday" (this week) or "Tue, Jan 5".
  function whenLabel(key) {
    const n = daysBetween(today.key, key);
    if (n === 0) return 'today';
    if (n === 1) return 'tomorrow';
    if (n > 1 && n < 7) return DAY_LONG[weekday(key)];
    return shortDate(key);
  }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  // The days the truck stays home in a year, as { "YYYY-MM-DD": name }, from CLOSED_HOLIDAYS and EXTRA_CLOSED.
  const closedCache = Object.create(null);
  function closedDays(y) {
    if (closedCache[y]) return closedCache[y];
    const out = Object.create(null);
    const on = (id) => CLOSED_HOLIDAYS.indexOf(id) !== -1;
    const put = (k, name) => { out[k] = out[k] ? out[k] + ' and ' + name : name; };
    const nthWeekday = (month, dow, n) => { let k = keyOf(y, month, 1); while (weekday(k) !== dow) k = addDays(k, 1); return addDays(k, (n - 1) * 7); };
    if (on('new-year')) put(keyOf(y, 1, 1), 'New Year’s Day');
    if (on('easter')) put(easter(y), 'Easter Sunday');
    if (on('thanksgiving')) put(nthWeekday(11, 4, 4), 'Thanksgiving');
    if (on('christmas-eve')) put(keyOf(y, 12, 24), 'Christmas Eve');
    if (on('christmas')) put(keyOf(y, 12, 25), 'Christmas Day');
    EXTRA_CLOSED.forEach((x) => { if (x && validKey(x.date) && x.date.slice(0, 4) === String(y)) put(x.date, x.label); });
    closedCache[y] = out;
    return out;
  }
  // Easter Sunday (Gregorian calendar, the anonymous algorithm).
  function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return keyOf(y, month, day);
  }
  function closedReason(key) {
    const c = closedDays(+key.slice(0, 4));
    return hasOwn(c, key) ? c[key] : null;
  }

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
  // A short reference like MM-7K2Q (no 0/O or 1/I).
  function reference(prefix) {
    const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    let s = '';
    for (let i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return prefix + s;
  }
  const firstName = (name) => name.trim().split(/\s+/)[0];
  const ICON_CAL = '<svg viewBox="0 0 24 24" class="size-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M12 13v4M10 15h4"/></svg>';
  const ICON_PIN = '<svg viewBox="0 0 24 24" class="size-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
  // A place's city: Pensacola unless the place says otherwise.
  const cityOf = (place) => place.city || 'Pensacola';
  const mapsUrl = (place) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(place.name + ', ' + place.street + ', ' + cityOf(place) + ', FL ' + place.zip);

  /* ------------------------------------------------------------------
   * 3. Header, reveal, toast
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

  // Reveal: everything above the fold edge is revealed on scroll too, so fast jumps never leave content hidden.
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

  // A short message at the bottom of the screen, also read out by screen readers.
  // The visible box is aria-hidden; the same text goes to an always-present [data-toast-live] region.
  let toastTimer = 0;
  function toast(text) {
    const el = $('[data-toast]'), live = $('[data-toast-live]');
    if (live) { live.textContent = ''; window.setTimeout(() => { live.textContent = text; }, 50); }
    if (!el) return;
    $('[data-toast-text]', el).textContent = text;
    el.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { el.hidden = true; }, 3200);
  }

  /* ------------------------------------------------------------------
   * 4. Truck schedule
   * ------------------------------------------------------------------ */
  // Special events, moved forward by whole weeks while KEEP_DEMO_CURRENT is on (see the data section).
  const SHIFT_DAYS = KEEP_DEMO_CURRENT ? Math.max(0, Math.floor(daysBetween(DEMO_ANCHOR, today.key) / 7) * 7) : 0;
  const events = EVENTS
    .filter((e) => validKey(e.date) && hasOwn(PLACES, e.place) && hasOwn(EVENT_TYPES, e.type))
    .map((e) => Object.assign({}, e, { date: addDays(e.date, SHIFT_DAYS) }))
    .filter((e) => !closedReason(e.date))
    .sort((a, b) => (a.date + a.start < b.date + b.start ? -1 : 1));
  // Events that haven't finished yet.
  const upcomingEvents = events.filter((e) => e.date > today.key || (e.date === today.key && toMin(e.end) > today.mins));

  // The stops on a date, in time order: the weekly rotation (unless it's a closed day) plus special events.
  // Each is { key, place, start, end, event } where event is the special event or null.
  function stopsOn(key) {
    const out = [];
    if (!closedReason(key)) SCHEDULE[weekday(key)].forEach((s) => { if (hasOwn(PLACES, s.place)) out.push({ key: key, place: s.place, start: s.start, end: s.end, event: null }); });
    events.forEach((e) => { if (e.date === key) out.push({ key: key, place: e.place, start: e.start, end: e.end, event: e }); });
    return out.sort((a, b) => toMin(a.start) - toMin(b.start));
  }
  // The first stop that starts after `mins` on `key`, or on a later day.
  function nextStop(key, mins) {
    for (let i = 0; i < 60; i++) {
      const k = addDays(key, i);
      const s = stopsOn(k).filter((x) => i > 0 || toMin(x.start) > mins);
      if (s.length) return s[0];
    }
    return null;
  }
  const stopName = (s) => (s.event ? s.event.title + ', ' + PLACES[s.place].short : PLACES[s.place].name);

  /* Where the truck is now: { state, label, line, stop, next }.
     state: 'serving' (at a stop now), 'later' (a stop later today), 'done' (today's stops are over),
     'closed' (no stops today). */
  function truckStatus() {
    const stops = stopsOn(today.key);
    const now = stops.find((s) => today.mins >= toMin(s.start) && today.mins < toMin(s.end));
    if (now) {
      const after = nextStop(today.key, today.mins);
      return { state: 'serving', label: 'Serving now', stop: now, next: after,
        line: 'Serving now at ' + PLACES[now.place].name + ' until ' + clock(toMin(now.end)) };
    }
    const later = stops.find((s) => toMin(s.start) > today.mins);
    if (later) {
      return { state: 'later', label: 'Opens at ' + clock(toMin(later.start)), stop: later, next: later,
        line: 'Opens at ' + clock(toMin(later.start)) + ' today at ' + PLACES[later.place].name };
    }
    const next = nextStop(today.key, 24 * 60);
    const when = next ? cap(whenLabel(next.key)) + ' ' + clock(toMin(next.start)) + ', ' + PLACES[next.place].name : '';
    if (stops.length) {
      return { state: 'done', label: 'Done for today', stop: next, next: next, line: 'Done for today · next stop ' + when };
    }
    const reason = closedReason(today.key) || (SCHEDULE[today.day].length ? 'closed' : DAY_OFF_NOTE.toLowerCase());
    return { state: 'closed', label: 'Closed today', reason: closedReason(today.key) || DAY_OFF_NOTE, stop: next, next: next,
      line: 'Closed today (' + reason + ') · next stop ' + when };
  }
  const status = truckStatus();

  // [data-status] badges in the top bar and footer.
  $$('[data-status]').forEach((el) => {
    el.setAttribute('data-state', status.state);
    const t = $('[data-status-text]', el);
    if (t) t.textContent = status.line;
  });

  // Home: the "Where's the truck?" board.
  (function () {
    const board = $('[data-where]');
    if (!board) return;
    const s = status.stop;
    board.setAttribute('data-state', status.state);
    const set = (sel, text) => $$(sel, board).forEach((el) => { el.textContent = text; });
    set('[data-where-label]', status.label);
    if (!s) return;
    const p = PLACES[s.place];
    set('[data-where-place]', p.name);
    set('[data-where-area]', p.area + ' · ' + p.street + ', ' + p.zip);
    let when;
    if (status.state === 'serving') when = 'Until ' + clock(toMin(s.end)) + ' today · window opened at ' + clock(toMin(s.start));
    else if (status.state === 'later') when = 'Today, ' + span(s.start, s.end);
    else when = (status.state === 'closed' ? (status.reason + '. ') : 'That’s a wrap for today. ') + 'Next stop: ' + whenLabel(s.key) + ', ' + span(s.start, s.end);
    set('[data-where-when]', when);
    set('[data-where-event]', s.event ? s.event.title : '');
    $$('[data-where-event-wrap]', board).forEach((el) => { el.hidden = !s.event; });
    $$('[data-where-directions]', board).forEach((a) => a.setAttribute('href', mapsUrl(p)));
    $$('[data-where-map]', board).forEach((a) => a.setAttribute('href', 'schedule.html?place=' + s.place + '#map'));
    // After the current stop: what's next.
    const after = status.state === 'serving' ? status.next : null;
    $$('[data-where-after]', board).forEach((el) => {
      el.hidden = !after;
      if (after) el.textContent = 'Then: ' + PLACES[after.place].name + ', ' + whenLabel(after.key) + ' at ' + clock(toMin(after.start));
    });
    // Ordering ahead makes sense while there's a stop today or tomorrow.
    $$('[data-where-order]', board).forEach((el) => { el.hidden = daysBetween(today.key, s.key) > 1; });
  })();

  // This week's stops: the next seven days, today first.
  (function () {
    const list = $('[data-week]');
    if (!list) return;
    const rows = [];
    for (let i = 0; i < 7; i++) {
      const k = addDays(today.key, i);
      const stops = stopsOn(k);
      const why = closedReason(k);
      const head = '<div class="day-chip w-[4.5rem] shrink-0 px-1"><span>' + DAY[weekday(k)] + '<br><span class="text-[0.75rem]">' + esc(monthDay(k)) + '</span></span></div>';
      let body;
      if (stops.length) {
        body = stops.map((s) => '<p class="leading-snug"><span class="font-bold">' + esc(PLACES[s.place].name) + '</span>' + (s.event ? ' <span class="tag tag-spicy ml-1 align-middle">' + esc(s.event.title) + '</span>' : '') + '<br><span class="text-ink-soft">' + esc(span(s.start, s.end)) + ' · ' + esc(PLACES[s.place].area) + '</span></p>').join('<div class="h-2"></div>');
      } else {
        body = '<p class="font-bold text-ink-soft">' + esc(why ? 'Closed for ' + why : DAY_OFF_NOTE) + '</p>';
      }
      rows.push('<li class="flex items-start gap-4 rounded-xl p-2' + (i === 0 ? ' bg-sun-soft' : '') + '">' + head + '<div class="min-w-0 pt-1">' + (i === 0 ? '<p class="text-xs font-bold uppercase tracking-[0.14em] text-flamingo-deep">Today</p>' : '') + body + '</div></li>');
    }
    list.innerHTML = rows.join('');
  })();

  // Home: the next special events.
  (function () {
    const list = $('[data-next-events]');
    if (!list) return;
    const n = +list.getAttribute('data-next-events') || 3;
    list.innerHTML = upcomingEvents.slice(0, n).map((e) => eventCard(e, true)).join('');
  })();

  /* ------------------------------------------------------------------
   * 5. Calendar files (.ics), made in the browser
   * ------------------------------------------------------------------ */
  const VTIMEZONE = ['BEGIN:VTIMEZONE', 'TZID:America/Chicago',
    'BEGIN:DAYLIGHT', 'TZOFFSETFROM:-0600', 'TZOFFSETTO:-0500', 'TZNAME:CDT', 'DTSTART:19700308T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU', 'END:DAYLIGHT',
    'BEGIN:STANDARD', 'TZOFFSETFROM:-0500', 'TZOFFSETTO:-0600', 'TZNAME:CST', 'DTSTART:19701101T020000', 'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU', 'END:STANDARD',
    'END:VTIMEZONE'];
  const icsText = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const icsTime = (key, hhmm) => key.replace(/-/g, '') + 'T' + hhmm.replace(':', '') + '00';
  // Lines longer than 75 characters are folded, as the format asks.
  const fold = (line) => { const out = []; while (line.length > 74) { out.push(line.slice(0, 74)); line = ' ' + line.slice(74); } out.push(line); return out.join('\r\n'); };
  function icsFile(ev) {
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const p = PLACES[ev.place];
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//' + BUSINESS.name + '//Truck schedule//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH']
      .concat(VTIMEZONE, ['BEGIN:VEVENT',
        'UID:' + ev.uid + '@' + BUSINESS.site,
        'DTSTAMP:' + stamp,
        'DTSTART;TZID=' + TIME_ZONE + ':' + icsTime(ev.key, ev.start),
        'DTEND;TZID=' + TIME_ZONE + ':' + icsTime(ev.key, ev.end)],
      ev.rrule ? ['RRULE:' + ev.rrule] : [],
      ['SUMMARY:' + icsText(ev.title),
        'LOCATION:' + icsText(p.name + ', ' + p.street + ', ' + cityOf(p) + ', FL ' + p.zip),
        'DESCRIPTION:' + icsText(ev.description),
        'END:VEVENT', 'END:VCALENDAR']);
    return lines.map(fold).join('\r\n') + '\r\n';
  }
  function downloadIcs(ev, filename) {
    const url = URL.createObjectURL(new Blob([icsFile(ev)], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast('Calendar file ready: ' + filename);
  }
  // A weekly stop: the next time that weekday comes round (today included), repeating every week.
  function weeklyIcs(day, index) {
    const s = SCHEDULE[day][index];
    let k = today.key;
    while (weekday(k) !== day) k = addDays(k, 1);
    const p = PLACES[s.place];
    downloadIcs({ uid: 'weekly-' + day + '-' + s.place, key: k, start: s.start, end: s.end, place: s.place,
      rrule: 'FREQ=WEEKLY;BYDAY=' + DAY[day].slice(0, 2).toUpperCase(),
      title: BUSINESS.name + ' at ' + p.name,
      description: 'Every ' + DAY_LONG[day] + ', ' + span(s.start, s.end) + '. Order ahead and check holiday closures at ' + BUSINESS.site + '.' },
    'mullet-moon-' + DAY_LONG[day].toLowerCase() + '-' + s.place + '.ics');
  }
  function eventIcs(id) {
    const e = events.find((x) => x.id === id);
    if (!e) return;
    downloadIcs({ uid: e.id + '-' + e.date, key: e.date, start: e.start, end: e.end, place: e.place,
      title: e.title + ' (' + BUSINESS.name + ')', description: e.blurb }, 'mullet-moon-' + e.id + '.ics');
  }
  document.addEventListener('click', (e) => {
    const w = e.target.closest('[data-ics-weekly]');
    if (w) { const p = w.getAttribute('data-ics-weekly').split('-'); if (SCHEDULE[+p[0]] && SCHEDULE[+p[0]][+p[1]]) weeklyIcs(+p[0], +p[1]); return; }
    const ev = e.target.closest('[data-ics-event]');
    if (ev) eventIcs(ev.getAttribute('data-ics-event'));
  });

  /* ------------------------------------------------------------------
   * 6. Schedule page — rotation, map, special events
   * ------------------------------------------------------------------ */
  function eventCard(e, compact) {
    const d = dateOfKey(e.date);
    const p = PLACES[e.place];
    return '<li class="plate-flat flex gap-4 p-4' + (compact ? '' : ' sm:p-5') + '" data-event="' + esc(e.id) + '">' +
      '<div class="grid w-16 shrink-0 self-start justify-items-center rounded-xl border-[3px] border-ink bg-sun py-1.5 text-center" aria-hidden="true"><span class="text-xs font-bold uppercase">' + MONTH[d.getUTCMonth()] + '</span><span class="font-display text-[1.75rem] leading-none">' + d.getUTCDate() + '</span><span class="text-xs font-bold uppercase">' + DAY[d.getUTCDay()] + '</span></div>' +
      '<div class="min-w-0 flex-1"><p class="text-sm font-bold uppercase tracking-[0.1em] text-flamingo-deep">' + esc(EVENT_TYPES[e.type]) + '</p>' +
      '<h3 class="mt-0.5 text-xl font-bold leading-tight">' + esc(e.title) + '</h3>' +
      '<p class="mt-1 text-ink-soft"><span class="font-semibold text-ink">' + esc(longDate(e.date)) + ', ' + esc(span(e.start, e.end)) + '</span><br>' + esc(p.name) + ', ' + esc(p.area) + '</p>' +
      (compact ? '' : '<p class="mt-2">' + esc(e.blurb) + '</p>') +
      '<div class="mt-3 flex flex-wrap gap-2"><button type="button" class="btn-white btn-sm" data-ics-event="' + esc(e.id) + '">' + ICON_CAL + 'Add to calendar<span class="sr-only">: ' + esc(e.title) + ', ' + esc(shortDate(e.date)) + '</span></button>' +
      (compact ? '' : '<button type="button" class="btn-white btn-sm" data-show-place="' + esc(e.place) + '">' + ICON_PIN + 'On the map<span class="sr-only">: ' + esc(p.name) + '</span></button>') + '</div></div></li>';
  }

  (function () {
    const page = $('[data-schedule-page]');
    if (!page) return;

    // Weekly rotation, Sunday to Saturday, today marked.
    const rot = $('[data-rotation]');
    rot.innerHTML = SCHEDULE.map((stops, day) => {
      const isToday = day === today.day;
      const body = stops.length ? stops.map((s, i) => {
        const p = PLACES[s.place];
        return '<div class="' + (i ? 'mt-3 ' : '') + 'flex flex-wrap items-start justify-between gap-3"><div><p class="text-lg font-bold leading-tight">' + esc(p.name) + '</p><p class="text-ink-soft">' + esc(span(s.start, s.end)) + ' · ' + esc(p.street) + ', ' + esc(p.zip) + '</p></div>' +
          '<div class="flex flex-wrap gap-2"><button type="button" class="btn-white btn-sm" data-show-place="' + s.place + '">' + ICON_PIN + 'Map<span class="sr-only">: ' + esc(p.name) + '</span></button><button type="button" class="btn-white btn-sm" data-ics-weekly="' + day + '-' + i + '">' + ICON_CAL + 'Every ' + DAY[day] + '<span class="sr-only">: add ' + esc(p.name) + ' to your calendar</span></button></div></div>';
      }).join('') : '<p class="font-bold text-ink-soft">' + esc(DAY_OFF_NOTE) + '. Catering and private events only.</p>';
      return '<li class="day-row"' + (isToday ? ' data-today' : '') + '><div class="day-chip"><span>' + DAY[day] + (isToday ? '<br><span class="text-[0.7rem]">Today</span>' : '') + '</span></div><div class="min-w-0 sm:col-span-2">' + body + '</div></li>';
    }).join('');
    const why = closedReason(today.key);
    $$('[data-today-closed]').forEach((el) => { el.hidden = !why; if (why) el.textContent = 'Heads up: the truck is closed today for ' + why + '.'; });

    // Upcoming closures: the next three closed days that would have had a stop.
    const cl = $('[data-closures]');
    if (cl) {
      const items = [];
      for (let i = 0; i < 400 && items.length < 3; i++) {
        const k = addDays(today.key, i), r = closedReason(k);
        if (r) items.push('<li class="flex items-baseline justify-between gap-4 border-b-2 border-dashed border-ink/15 py-2 last:border-0"><span class="font-semibold">' + esc(r) + '</span><span class="shrink-0 text-ink-soft">' + esc(shortDate(k)) + (k.slice(0, 4) !== today.key.slice(0, 4) ? ', ' + k.slice(0, 4) : '') + '</span></li>');
      }
      cl.innerHTML = items.join('');
    }

    // The map: a pin for every place, a list of places, and the details of the chosen one.
    const pins = $('[data-map-pins]');
    const used = Object.keys(PLACES);
    pins.innerHTML = used.map((id, i) => {
      const p = PLACES[id];
      const regular = SCHEDULE.some((d) => d.some((s) => s.place === id));
      // The label goes beside the pin (left of it near the right edge), or above it when another pin is in the way.
      const labelLeft = p.x > 500;
      const crowded = used.some((o) => o !== id && Math.abs(PLACES[o].y - p.y) < 24 && (labelLeft ? p.x - PLACES[o].x : PLACES[o].x - p.x) > 0 && Math.abs(PLACES[o].x - p.x) < 160);
      const lx = crowded ? p.x : labelLeft ? p.x - 18 : p.x + 18, ly = crowded ? p.y - 18 : p.y + 5;
      return '<g class="map-pin' + (regular ? '' : ' is-event') + '" data-pin="' + id + '"><circle cx="' + p.x + '" cy="' + p.y + '" r="11"/><text x="' + p.x + '" y="' + (p.y + 5) + '" text-anchor="middle" aria-hidden="true">' + (i + 1) + '</text>' +
        '<text class="map-label" x="' + lx + '" y="' + ly + '" text-anchor="' + (crowded ? 'middle' : labelLeft ? 'end' : 'start') + '">' + esc(p.short) + '</text></g>';
    }).join('');
    const list = $('[data-place-list]');
    list.innerHTML = used.map((id, i) => '<li><button type="button" class="chip w-full justify-start" aria-pressed="false" data-place="' + id + '"><span class="grid size-7 shrink-0 place-items-center rounded-full border-2 border-ink ' + (SCHEDULE.some((d) => d.some((s) => s.place === id)) ? 'bg-flamingo' : 'bg-sun') + ' font-display text-xs text-ink" aria-hidden="true">' + (i + 1) + '</span>' + esc(PLACES[id].name) + '</button></li>').join('');
    const panel = $('[data-place-panel]');
    function placeDays(id) {
      const out = [];
      SCHEDULE.forEach((d, day) => d.forEach((s) => { if (s.place === id) out.push(DAY_PLURAL[day] + ' ' + span(s.start, s.end)); }));
      return out;
    }
    function showPlace(id, focusMap) {
      if (!hasOwn(PLACES, id)) return;
      const p = PLACES[id];
      $$('[data-pin]', pins).forEach((g) => g.classList.toggle('is-on', g.getAttribute('data-pin') === id));
      // The chosen pin is drawn last, so it sits on top.
      const on = $('[data-pin="' + id + '"]', pins);
      if (on) pins.appendChild(on);
      $$('[data-place]', list).forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-place') === id)));
      const days = placeDays(id);
      const nextEv = upcomingEvents.find((e) => e.place === id);
      const nextVisit = (function () { for (let i = 0; i < 60; i++) { const k = addDays(today.key, i); const s = stopsOn(k).find((x) => x.place === id && (i > 0 || toMin(x.end) > today.mins)); if (s) return s; } return null; })();
      panel.innerHTML = '<p class="text-sm font-bold uppercase tracking-[0.12em] text-flamingo-deep">' + esc(p.area) + '</p><h3 class="mt-1 font-display text-2xl leading-tight">' + esc(p.name) + '</h3>' +
        '<p class="mt-1 text-ink-soft">' + esc(p.street) + ', ' + esc(cityOf(p)) + ', FL ' + esc(p.zip) + '</p>' +
        '<p class="mt-3"><span class="font-bold">' + (days.length ? 'Every week: ' : 'Special events only') + '</span>' + esc(days.join(' · ')) + '</p>' +
        (nextVisit ? '<p class="mt-1"><span class="font-bold">Next time here: </span>' + esc(cap(whenLabel(nextVisit.key))) + ', ' + esc(span(nextVisit.start, nextVisit.end)) + (nextVisit.event ? ' (' + esc(nextVisit.event.title) + ')' : '') + '</p>' : '') +
        (nextEv && (!nextVisit || nextVisit.event !== nextEv) ? '<p class="mt-1"><span class="font-bold">Next event here: </span>' + esc(nextEv.title) + ', ' + esc(shortDate(nextEv.date)) + '</p>' : '') +
        '<a class="link-arrow mt-3" href="' + esc(mapsUrl(p)) + '" target="_blank" rel="noopener">Directions<span class="sr-only"> to ' + esc(p.name) + ' (opens in a new tab)</span></a>';
      if (focusMap) $('#map').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }
    list.addEventListener('click', (e) => { const b = e.target.closest('[data-place]'); if (b) showPlace(b.getAttribute('data-place'), false); });
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-show-place]');
      if (!b) return;
      showPlace(b.getAttribute('data-show-place'), true);
      const chip = $('[data-place="' + b.getAttribute('data-show-place') + '"]', list);
      if (chip) chip.focus({ preventScroll: true });
    });
    const firstPlace = hasOwn(PLACES, params.get('place')) ? params.get('place') : (status.stop ? status.stop.place : 'maritime');
    showPlace(firstPlace, false);

    // Special events: type chips and a month menu, in date order.
    const evList = $('[data-events]');
    const typeBox = $('[data-event-types]');
    const monthSel = $('[data-event-month]');
    const months = [];
    upcomingEvents.forEach((e) => { const m = e.date.slice(0, 7); if (months.indexOf(m) === -1) months.push(m); });
    monthSel.innerHTML = '<option value="all">All months</option>' + months.map((m) => '<option value="' + m + '">' + MONTH_LONG[+m.slice(5) - 1] + ' ' + m.slice(0, 4) + '</option>').join('');
    let type = hasOwn(EVENT_TYPES, params.get('type')) ? params.get('type') : 'all';
    function renderEvents() {
      const month = monthSel.value;
      const shown = upcomingEvents.filter((e) => (type === 'all' || e.type === type) && (month === 'all' || e.date.slice(0, 7) === month));
      evList.innerHTML = shown.map((e) => eventCard(e, false)).join('');
      $$('[data-type]', typeBox).forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-type') === type)));
      $$('[data-event-count]').forEach((el) => { el.textContent = plural(shown.length, 'event') + (type === 'all' ? '' : ': ' + EVENT_TYPES[type].toLowerCase()) + (month === 'all' ? '' : ' in ' + MONTH_LONG[+month.slice(5) - 1]); });
      $('[data-events-empty]').hidden = shown.length > 0;
    }
    typeBox.innerHTML = ['all'].concat(Object.keys(EVENT_TYPES)).map((t) => '<button type="button" class="chip" aria-pressed="false" data-type="' + t + '">' + (t === 'all' ? 'All events' : esc(EVENT_TYPES[t])) + '</button>').join('');
    typeBox.addEventListener('click', (e) => {
      const b = e.target.closest('[data-type]');
      if (!b) return;
      type = b.getAttribute('data-type');
      renderEvents();
      const url = new URL(window.location.href);
      if (type === 'all') url.searchParams.delete('type'); else url.searchParams.set('type', type);
      window.history.replaceState(null, '', url);
    });
    monthSel.addEventListener('change', renderEvents);
    $('[data-events-reset]').addEventListener('click', () => {
      type = 'all'; monthSel.value = 'all'; renderEvents();
      const url = new URL(window.location.href);
      url.searchParams.delete('type');
      window.history.replaceState(null, '', url);
      $('[data-type="all"]', typeBox).focus();
    });
    $$('[data-upcoming-count]').forEach((el) => { el.textContent = String(upcomingEvents.length); });
    renderEvents();
    afterRestore(() => { resetSelect(monthSel); renderEvents(); });
  })();

  /* ------------------------------------------------------------------
   * 7. Menu art — every dish is drawn as a 160 × 120 SVG, in the truck's sign-painted style.
   *    Add a dish to MENU and give it a drawing in ART (or it gets the paper boat of its section).
   * ------------------------------------------------------------------ */
  const INK = '#10262e';
  const COL = { sun: '#ffcc29', pink: '#ff6b95', gulf: '#00736b', bread: '#e9a24a', crust: '#c9772c', corn: '#f6cf5c', lettuce: '#5fbf4a', tomato: '#e8473b', shrimp: '#ff8a5c', red: '#f0533d', fish: '#6b4a32', fried: '#d98d2f', cream: '#fff6dc', rice: '#fffaf0', roux: '#7a4520', grits: '#f7dc7a', green: '#7fb04a', lime: '#9ccd3a', melon: '#ff5f7e', tea: '#b5651d', ice: '#e7f7fb', paper: '#fff' };
  const ln = (d, fill, w) => '<path d="' + d + '" fill="' + (fill || 'none') + '" stroke="' + INK + '" stroke-width="' + (w || 3) + '" stroke-linejoin="round" stroke-linecap="round"/>';
  const dot = (cx, cy, r, fill) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '" stroke="' + INK + '" stroke-width="2.5"/>';
  // A curled shrimp: a thick C with a fanned tail.
  const shrimp = (x, y, color, flip) => {
    const s = flip ? -1 : 1;
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ' 1)">' +
      '<path d="M-8 -6a10 10 0 1 1 6 16" fill="none" stroke="' + INK + '" stroke-width="10" stroke-linecap="round"/>' +
      '<path d="M-8 -6a10 10 0 1 1 6 16" fill="none" stroke="' + color + '" stroke-width="5.5" stroke-linecap="round"/>' +
      ln('M-2 10l-8 5 2-8Z', color, 2.5) + '<path d="M-2 -4l6 3M2 -8l2 6" stroke="' + INK + '" stroke-width="1.5" opacity=".5"/></g>';
  };
  const shadow = '<ellipse cx="80" cy="104" rx="58" ry="7" fill="' + INK + '" opacity=".12"/>';
  // A taco seen from the side; `fill` is drawn along its open top edge.
  const taco = (x, y, fill) => ln('M' + (x - 34) + ' ' + y + 'a34 30 0 0 0 68 0', COL.corn) +
    '<path d="M' + (x - 22) + ' ' + (y + 10) + 'q4 6 10 7M' + (x + 4) + ' ' + (y + 18) + 'q8-2 14-8" stroke="' + COL.crust + '" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
    ln('M' + (x - 34) + ' ' + y + 'q6-8 12-2q6-8 12-1q6-8 12-1q6-8 12-1q6-8 12 0q4-6 6 5', COL.lettuce, 2.5) + fill;
  // A po'boy loaf with something sticking out between the halves.
  const loaf = (filling) => shadow +
    ln('M18 74q-4 22 22 24h80q26-2 22-24Z', COL.bread) + filling +
    ln('M16 56q0-28 64-28t64 28q0 8-10 8H26q-10 0-10-8Z', COL.bread) +
    '<path d="M48 40l10-6M74 36l10-6M100 38l10-5" stroke="' + COL.crust + '" stroke-width="3" stroke-linecap="round"/>';
  const lettuceRow = ln('M20 74q8-8 14 0q7-8 14 0q7-8 14 0q7-8 14 0q7-8 14 0q7-8 14 0q7-8 14 0q7-8 16 0', COL.lettuce, 2.5);
  const tomatoRow = dot(46, 72, 5, COL.tomato) + dot(80, 73, 5, COL.tomato) + dot(114, 72, 5, COL.tomato);
  // A paper boat (hushpuppies, sides).
  const boat = (inner) => shadow + inner + ln('M22 70h116l-12 30H34Z', COL.paper) + '<path d="M44 70v30M80 70v30M116 70v30" stroke="' + COL.pink + '" stroke-width="5"/>' + ln('M22 70h116l-12 30H34Z');
  // A bowl.
  const bowl = (inner, color) => shadow + inner + ln('M18 62h124q-4 38-62 38T18 62Z', color || COL.paper) + '<path d="M30 74q50 14 100 0" stroke="' + COL.pink + '" stroke-width="5" fill="none"/>' + ln('M18 62h124q-4 38-62 38T18 62Z');
  // A cup with a lid, a straw and a garnish.
  const cup = (drink, garnish) => shadow + ln('M54 30h52l-7 72H61Z', drink) + '<path d="M58 44h44" stroke="' + COL.ice + '" stroke-width="10" opacity=".75"/><rect x="62" y="52" width="12" height="12" rx="3" fill="' + COL.ice + '" opacity=".8" transform="rotate(-12 68 58)"/><rect x="84" y="60" width="12" height="12" rx="3" fill="' + COL.ice + '" opacity=".8" transform="rotate(10 90 66)"/>' +
    ln('M50 22h60v9H50Z', COL.paper) + ln('M88 22l10-18h10', 'none', 4) + '<path d="M88 22l10-18h10" stroke="' + COL.pink + '" stroke-width="2"/>' + (garnish || '');
  const ART = {
    'mahi-tacos': () => shadow + taco(50, 70, ln('M28 66l10-9 10 7 10-9 10 6', COL.fish, 4) + dot(36, 60, 3.5, COL.sun) + dot(58, 58, 3.5, '#ff9f1c')) +
      taco(110, 74, ln('M88 70l10-9 10 7 10-9 10 6', COL.fish, 4) + dot(98, 63, 3.5, COL.sun) + dot(120, 62, 3.5, '#ff9f1c')),
    'royal-red-tacos': () => shadow + taco(50, 72, shrimp(42, 56, COL.red) + shrimp(62, 58, COL.red, true)) + taco(110, 76, shrimp(102, 60, COL.red) + shrimp(122, 62, COL.red, true)) +
      '<path d="M30 60l6-4M94 64l6-4" stroke="#8a3ffc" stroke-width="3" stroke-linecap="round"/>',
    'grits-bowl': () => bowl(ln('M24 62q56-30 112 0', COL.grits) + shrimp(62, 46, COL.shrimp) + shrimp(92, 44, COL.shrimp, true) + '<path d="M50 56l4-4M104 56l4-3M78 54l2-5" stroke="' + COL.green + '" stroke-width="4" stroke-linecap="round"/>' + ln('M112 40l14-8 6 10-14 8Z', COL.sun)),
    'pea-cake-bowl': () => bowl(ln('M24 62q56-26 112 0', COL.green) + dot(60, 50, 13, COL.fried) + dot(94, 48, 13, COL.fried) + dot(77, 40, 11, COL.fried) + '<path d="M54 46h12M88 44h12M72 37h10" stroke="' + COL.crust + '" stroke-width="2"/>' + dot(77, 30, 4, COL.tomato)),
    'shrimp-poboy': () => loaf(lettuceRow + tomatoRow + shrimp(46, 66, COL.shrimp) + shrimp(80, 64, COL.shrimp, true) + shrimp(112, 66, COL.shrimp)),
    'grouper-poboy': () => loaf(lettuceRow + ln('M14 68q66-14 132 0v8q-66 8-132 0Z', COL.fried) + '<path d="M34 70l6 2M70 68l6 2M106 69l6 2" stroke="' + COL.crust + '" stroke-width="3" stroke-linecap="round"/>'),
    'softshell-poboy': () => loaf(lettuceRow + ln('M10 62l14 6M8 72l16 2M150 62l-14 6M152 72l-16 2', 'none', 4) + ln('M30 66q50-16 100 0v10q-50 8-100 0Z', COL.fried) + dot(60, 66, 3, INK) + dot(100, 66, 3, INK)),
    'pork-poboy': () => loaf(ln('M18 70q62-10 124 0v6q-62 6-124 0Z', '#a0522d') + '<path d="M30 68l8-10M52 66l6-12M100 66l8-11M124 68l6-10" stroke="#ff9f1c" stroke-width="4" stroke-linecap="round"/><path d="M70 62l4-8M88 62l-2-8" stroke="' + COL.green + '" stroke-width="4" stroke-linecap="round"/>' + dot(42, 64, 3.5, COL.lettuce) + dot(116, 63, 3.5, COL.lettuce)),
    'green-tomato-poboy': () => loaf(lettuceRow + dot(44, 68, 11, COL.lime) + dot(80, 68, 11, COL.lime) + dot(116, 68, 11, COL.lime) + '<path d="M38 66h12M74 66h12M110 66h12" stroke="' + COL.fried + '" stroke-width="3"/>'),
    'poboy-combo': () => '<g transform="translate(-14 10) scale(.78)">' + loaf(lettuceRow + shrimp(46, 66, COL.shrimp) + shrimp(80, 64, COL.shrimp, true) + shrimp(112, 66, COL.shrimp)) + '</g>' +
      '<g transform="translate(70 4) scale(.62)">' + cup('#c47a2c') + '</g>' + dot(120, 96, 7, COL.fried) + dot(134, 98, 7, COL.fried) + dot(127, 88, 7, COL.fried),
    'taco-combo': () => taco(48, 76, shrimp(42, 60, COL.red) + shrimp(60, 62, COL.red, true)) + '<g transform="translate(66 6) scale(.62)">' + cup(COL.melon) + '</g>' +
      '<g transform="rotate(-24 122 86)">' + ln('M98 86h44', 'none', 3) + ln('M104 78h34a5 8 0 0 1 0 16h-34a5 8 0 0 1 0-16Z', COL.corn) + '</g>',
    'hushpuppies': () => boat(dot(46, 62, 12, COL.fried) + dot(70, 58, 12, COL.fried) + dot(94, 60, 12, COL.fried) + dot(116, 62, 12, COL.fried) + dot(58, 46, 11, COL.fried) + dot(84, 44, 11, COL.fried) + dot(106, 48, 11, COL.fried) + '<path d="M66 58l3-3M90 42l3-3M112 58l3-3" stroke="' + COL.green + '" stroke-width="3" stroke-linecap="round"/>'),
    'street-corn': () => shadow + '<g transform="rotate(-28 80 62)">' + ln('M22 62h26', 'none', 5) + ln('M44 48h78a12 14 0 0 1 0 28H44a8 14 0 0 1 0-28Z', COL.corn) +
      '<path d="M58 50v24M72 50v24M86 50v24M100 50v24M114 52v20" stroke="' + COL.crust + '" stroke-width="2" opacity=".6"/>' + ln('M44 54q40-8 84 4', 'none', 0) +
      '<path d="M50 54q30 6 74-2" stroke="' + COL.cream + '" stroke-width="6" fill="none" stroke-linecap="round"/>' + dot(64, 60, 2.5, '#fff') + dot(84, 58, 2.5, '#fff') + dot(104, 61, 2.5, '#fff') + dot(76, 68, 2, COL.red) + dot(96, 66, 2, COL.red) + '</g>',
    'mullet-dip': () => shadow +
      // Saltines leaning on the tub, a tub of dip with paprika and scallions, pickled jalapeño rings in front.
      '<g transform="rotate(-14 124 58)">' + ln('M106 34h34v34h-34Z', '#f6e3b0') + dot(115, 43, 1.6, INK) + dot(131, 43, 1.6, INK) + dot(115, 59, 1.6, INK) + dot(131, 59, 1.6, INK) + '</g>' +
      '<g transform="rotate(10 130 70)">' + ln('M114 52h34v34h-34Z', '#f9ebc4') + dot(123, 61, 1.6, INK) + dot(139, 61, 1.6, INK) + dot(123, 77, 1.6, INK) + dot(139, 77, 1.6, INK) + '</g>' +
      ln('M34 54h80l-7 44H41Z', COL.paper) + '<path d="M37 76h74" stroke="' + COL.gulf + '" stroke-width="7"/>' + ln('M34 54h80l-7 44H41Z') +
      '<ellipse cx="74" cy="54" rx="40" ry="11" fill="' + COL.cream + '" stroke="' + INK + '" stroke-width="3"/>' +
      '<path d="M54 54q10-8 20 0t20 0" stroke="#d8b98c" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      dot(62, 50, 1.8, COL.red) + dot(84, 52, 1.8, COL.red) + dot(74, 57, 1.8, COL.red) + '<path d="M66 46l4-6M80 46l2-7" stroke="' + COL.green + '" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="30" cy="94" r="8" fill="none" stroke="' + INK + '" stroke-width="7"/><circle cx="30" cy="94" r="8" fill="none" stroke="' + COL.green + '" stroke-width="3.5"/>' +
      '<circle cx="46" cy="102" r="7" fill="none" stroke="' + INK + '" stroke-width="7"/><circle cx="46" cy="102" r="7" fill="none" stroke="' + COL.lime + '" stroke-width="3.5"/>',
    'gumbo': () => shadow +
      '<path d="M62 30q-6-8 0-14M80 26q-6-8 0-14M98 30q-6-8 0-14" stroke="' + INK + '" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".45"/>' +
      ln('M26 54h108q-2 48-54 48T26 54Z', COL.paper) + '<path d="M32 72q48 14 96 0" stroke="' + COL.gulf + '" stroke-width="6" fill="none"/>' + ln('M26 54h108q-2 48-54 48T26 54Z') +
      '<ellipse cx="80" cy="54" rx="54" ry="12" fill="' + COL.roux + '" stroke="' + INK + '" stroke-width="3"/>' +
      '<ellipse cx="84" cy="50" rx="18" ry="7" fill="' + COL.rice + '" stroke="' + INK + '" stroke-width="2.5"/>' +
      shrimp(52, 50, COL.shrimp) + dot(110, 54, 5, '#c0392b') + dot(122, 52, 4, '#c0392b') + '<path d="M78 44l3-5M90 44l2-6" stroke="' + COL.green + '" stroke-width="3" stroke-linecap="round"/>',
    'banana-pudding': () => shadow + ln('M48 34h64l-8 66H56Z', COL.ice) + '<path d="M50 50h60M51 64h58M53 80h54" stroke="' + COL.cream + '" stroke-width="10"/><path d="M52 57h56M54 72h52" stroke="#f3d27a" stroke-width="5"/>' +
      ln('M48 34h64l-8 66H56Z') + ln('M50 34q30-14 60 0', COL.cream) + '<rect x="60" y="16" width="20" height="12" rx="5" fill="#e8b768" stroke="' + INK + '" stroke-width="2.5" transform="rotate(-18 70 22)"/><rect x="82" y="18" width="20" height="12" rx="5" fill="#e8b768" stroke="' + INK + '" stroke-width="2.5" transform="rotate(14 92 24)"/>' + dot(80, 30, 4, '#fff3b0'),
    'key-lime-pie': () => shadow + ln('M26 84a54 50 0 0 1 108 0Z', '#f0c77d') + '<path d="M34 84q6-8 12 0q6-8 12 0q6-8 12 0q6-8 12 0q6-8 12 0q6-8 12 0q6-8 12 0q6-8 12 0" stroke="' + COL.crust + '" stroke-width="3" fill="none"/>' +
      '<path d="M56 60l4-4M76 52l4-4M96 58l4-4" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' + dot(118, 40, 14, COL.lime) + '<path d="M118 28v24M106 40h24M110 32l16 16M126 32l-16 16" stroke="#e9f7c8" stroke-width="2"/>' + dot(118, 40, 14, 'none'),
    'sweet-tea': () => cup(COL.tea, dot(104, 32, 11, '#ffe66d') + '<path d="M104 24v16M96 32h16" stroke="#f2c94c" stroke-width="2"/>'),
    'satsuma-lemonade': () => cup('#ffe66d', dot(104, 32, 11, '#ff9f1c') + '<path d="M104 22v20M95 28l18 8M95 36l18-8" stroke="#ffcf8a" stroke-width="2"/>'),
    'agua-fresca': () => cup(COL.melon, ln('M94 34l22-10a24 24 0 0 1-8 20Z', '#ff8fa3') + ln('M94 34l22-10', 'none') + '<path d="M101 33l1 3M107 31l1 3" stroke="' + INK + '" stroke-width="2"/>' + '<path d="M66 48l4 4M70 44l-4 4" stroke="#3a9d5d" stroke-width="3"/>')
  };
  const SECTION_TINT = { tacos: 'bg-sun-soft', poboys: 'bg-flamingo-soft', combos: 'bg-gulf-soft', sides: 'bg-sun-soft', sweets: 'bg-flamingo-soft', drinks: 'bg-gulf-soft' };
  function itemArt(item, cls) {
    const draw = hasOwn(ART, item.id) ? ART[item.id] : () => boat('');
    return '<svg viewBox="0 0 160 120" class="' + (cls || 'block h-auto w-full') + '" aria-hidden="true" focusable="false">' + draw() + '</svg>';
  }

  /* ------------------------------------------------------------------
   * 8. Cart — saved lines { id, qty, opts }, prices, the add-to-order dialog and the badges
   * ------------------------------------------------------------------ */
  const MENU_BY_ID = Object.create(null);
  MENU.forEach((m) => { MENU_BY_ID[m.id] = m; });
  const itemById = (id) => (hasOwn(MENU_BY_ID, id) ? MENU_BY_ID[id] : null);
  const available = (id) => { const it = itemById(id); return !!it && it.status !== 'soldout'; };

  // Clean a line from storage or the dialog: unknown items, sold-out items and bad options are dropped or reset.
  function normalizeLine(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const item = itemById(raw.id);
    if (!item || item.status === 'soldout') return null;
    const qty = Math.round(Number(raw.qty));
    if (!(qty >= 1)) return null;
    const src = raw.opts && typeof raw.opts === 'object' ? raw.opts : {};
    const opts = {};
    if (item.combo) {
      for (const slot of item.combo) {
        const pick = slot.items.indexOf(src[slot.id]) !== -1 && available(src[slot.id]) ? src[slot.id] : slot.items.find(available);
        if (!pick) return null;
        opts[slot.id] = pick;
      }
    } else {
      item.mods.forEach((key) => {
        const g = MODS[key];
        const ids = g.choices.map((c) => c.id);
        if (g.type === 'one') opts[key] = ids.indexOf(src[key]) !== -1 ? src[key] : ids[0];
        else opts[key] = ids.filter((id) => Array.isArray(src[key]) && src[key].indexOf(id) !== -1);
      });
    }
    return { id: item.id, qty: Math.min(MAX_QTY, qty), opts: opts };
  }
  const lineKey = (l) => l.id + '|' + JSON.stringify(l.opts);
  function unitPrice(l) {
    const item = itemById(l.id);
    let p = item.price;
    if (!item.combo) item.mods.forEach((key) => {
      MODS[key].choices.forEach((c) => {
        const v = l.opts[key];
        if (v === c.id || (Array.isArray(v) && v.indexOf(c.id) !== -1)) p += c.price;
      });
    });
    return cents(p);
  }
  // What the regular prices of a combo's picks add up to, minus the combo price.
  function comboSaving(l) {
    const item = itemById(l.id);
    return cents(item.combo.reduce((sum, slot) => sum + itemById(l.opts[slot.id]).price, 0) - item.price);
  }
  // "Flour · Swamp hot · + Avocado", or the combo's picks.
  function lineDetails(l) {
    const item = itemById(l.id);
    if (item.combo) return item.combo.map((slot) => itemById(l.opts[slot.id]).name).join(' · ');
    const out = [];
    item.mods.forEach((key) => {
      const g = MODS[key], v = l.opts[key];
      if (g.type === 'one') { if (v !== g.choices[0].id) out.push(g.choices.find((c) => c.id === v).label); }
      else g.choices.forEach((c) => { if (v.indexOf(c.id) !== -1) out.push('+ ' + c.label); });
    });
    return out.join(' · ');
  }

  let cart = readCart();
  function readCart() {
    const d = store.get(STORE_CART);
    if (!d || typeof d !== 'object' || d.v !== 1 || !Array.isArray(d.lines)) return [];
    const out = [];
    d.lines.slice(0, 50).forEach((raw) => {
      const l = normalizeLine(raw);
      if (!l) return;
      const same = out.find((x) => lineKey(x) === lineKey(l));
      if (same) same.qty = Math.min(MAX_QTY, same.qty + l.qty); else out.push(l);
    });
    return out;
  }
  const cartListeners = [];
  function saveCart() {
    if (cart.length) store.set(STORE_CART, { v: 1, lines: cart }); else store.remove(STORE_CART);
    cartListeners.forEach((fn) => fn());
  }
  const cartCount = () => cart.reduce((n, l) => n + l.qty, 0);
  const cartSubtotal = () => cents(cart.reduce((s, l) => s + unitPrice(l) * l.qty, 0));
  function addLine(line) {
    const l = normalizeLine(line);
    if (!l) return false;
    const same = cart.find((x) => lineKey(x) === lineKey(l));
    if (same) same.qty = Math.min(MAX_QTY, same.qty + l.qty); else cart.push(l);
    saveCart();
    return true;
  }

  // Badges: the header order button and the menu page's order bar.
  function renderBadges() {
    const n = cartCount();
    $$('[data-cart-count]').forEach((el) => { el.textContent = String(n); el.hidden = n === 0; });
    $$('[data-cart-link]').forEach((el) => el.setAttribute('aria-label', 'Your order, ' + plural(n, 'item')));
    $$('[data-order-bar]').forEach((bar) => {
      bar.hidden = n === 0;
      $$('[data-bar-summary]', bar).forEach((el) => { el.textContent = plural(n, 'item') + ' · ' + money(cartSubtotal()); });
    });
  }
  cartListeners.push(renderBadges);
  renderBadges();
  // Another tab changed the cart.
  window.addEventListener('storage', (e) => { if (e.key === STORE_CART) { cart = readCart(); cartListeners.forEach((fn) => fn()); } });

  // The add-to-order dialog (menu and order pages): options, combo picks, quantity and the live price.
  const itemDialog = (function () {
    const dlg = $('#item-dialog');
    if (!dlg) return null;
    const form = $('[data-item-form]', dlg);
    const body = $('[data-item-body]', dlg);
    let item = null, qty = 1, opener = null;

    function current() {
      const opts = {};
      if (item.combo) item.combo.forEach((slot) => { const r = $('input[name="c-' + slot.id + '"]:checked', form); opts[slot.id] = r ? r.value : ''; });
      else item.mods.forEach((key) => {
        if (MODS[key].type === 'one') { const r = $('input[name="m-' + key + '"]:checked', form); opts[key] = r ? r.value : ''; }
        else opts[key] = $$('input[name="m-' + key + '"]:checked', form).map((c) => c.value);
      });
      return normalizeLine({ id: item.id, qty: qty, opts: opts });
    }
    function update() {
      const l = current();
      $('[data-qty]', dlg).textContent = String(qty);
      $('[data-qty-minus]', dlg).disabled = qty <= 1;
      $('[data-qty-plus]', dlg).disabled = qty >= MAX_QTY;
      $('[data-item-submit]', dlg).textContent = 'Add ' + qty + ' to order · ' + money(unitPrice(l) * qty);
      const save = $('[data-item-saving]', dlg);
      if (save) save.textContent = item.combo ? 'You save ' + money(comboSaving(l)) + ' on the combo.' : '';
    }
    function choiceRow(type, name, value, label, extra, checked, disabled) {
      return '<label class="choice py-2.5"><input type="' + type + '" name="' + name + '" value="' + esc(value) + '"' + (checked ? ' checked' : '') + (disabled ? ' disabled' : '') + '><span class="flex flex-1 flex-wrap justify-between gap-x-3"><span class="font-semibold">' + esc(label) + '</span><span class="text-ink-soft">' + esc(extra) + '</span></span></label>';
    }
    function open(id, from) {
      const it = itemById(id);
      if (!it || it.status === 'soldout') return;
      item = it; qty = 1; opener = from || null;
      $('[data-item-title]', dlg).textContent = it.name;
      let html = '<div class="grid gap-4 sm:grid-cols-[9rem_1fr] sm:items-start"><div class="rounded-xl border-[3px] border-ink ' + SECTION_TINT[it.section] + '">' + itemArt(it) + '</div><div><p class="text-ink-soft">' + esc(it.blurb) + '</p><p class="mt-2 flex flex-wrap items-center gap-2"><span class="price-tag">' + price(it.price) + '</span>' + dietTags(it) + '</p></div></div>';
      if (it.combo) {
        it.combo.forEach((slot) => {
          const first = slot.items.find(available);
          html += '<fieldset class="mt-5"><legend class="label">' + esc(slot.label) + '</legend><div class="grid gap-2">' +
            slot.items.map((cid) => { const c = itemById(cid); return choiceRow('radio', 'c-' + slot.id, cid, c.name, c.status === 'soldout' ? 'Sold out' : 'Usually ' + price(c.price), cid === first, c.status === 'soldout'); }).join('') + '</div></fieldset>';
        });
        html += '<p class="mt-4 font-bold text-gulf-deep" data-item-saving aria-live="polite"></p>';
      } else {
        it.mods.forEach((key) => {
          const g = MODS[key];
          html += '<fieldset class="mt-5"><legend class="label">' + esc(g.label) + (g.type === 'many' ? ' <span class="font-normal text-ink-soft">(optional)</span>' : '') + '</legend><div class="grid gap-2">' +
            g.choices.map((c, i) => choiceRow(g.type === 'one' ? 'radio' : 'checkbox', 'm-' + key, c.id, c.label, c.price ? '+' + money(c.price) : (g.type === 'one' ? '' : 'Free'), g.type === 'one' && i === 0, false)).join('') + '</div></fieldset>';
        });
      }
      body.innerHTML = html;
      update();
      dlg.showModal();
      $('[data-item-close]', dlg).focus();
    }
    form.addEventListener('change', update);
    $('[data-qty-minus]', dlg).addEventListener('click', () => { qty = Math.max(1, qty - 1); update(); });
    $('[data-qty-plus]', dlg).addEventListener('click', () => { qty = Math.min(MAX_QTY, qty + 1); update(); });
    $('[data-item-close]', dlg).addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => { if (opener && document.contains(opener)) opener.focus(); opener = null; });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const l = current();
      if (!l || !addLine(l)) return;
      dlg.close();
      toast('Added ' + (l.qty > 1 ? l.qty + ' × ' : '') + item.name + ' to your order');
    });
    return { open: open };
  })();
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]');
    if (b && itemDialog) itemDialog.open(b.getAttribute('data-add'), b);
  });

  function dietTags(item) {
    return item.diet.filter((d) => hasOwn(DIETS, d)).map((d) => '<span class="tag tag-' + d + '">' + esc(DIETS[d]) + '</span>').join('');
  }
  function stockBadge(item) {
    if (item.status === 'soldout') return '<span class="badge-soldout">Sold out</span>';
    if (item.status === 'low') return '<span class="badge-low">Few left</span>';
    return '';
  }
  // The most a combo saves, over its available picks.
  function maxSaving(item) {
    return item.combo.reduce((sum, slot) => sum + Math.max.apply(null, slot.items.filter(available).map((id) => itemById(id).price)), 0) - item.price;
  }

  /* ------------------------------------------------------------------
   * 9. Menu page — [data-menu]: sections, diet filters (?diet=gf,veg), sold-out badges, add to order
   * ------------------------------------------------------------------ */
  function menuCard(item) {
    const out = item.status === 'soldout';
    const saving = item.combo ? maxSaving(item) : 0;
    return '<li class="plate flex flex-col overflow-hidden" data-item="' + item.id + '">' +
      '<div class="relative border-b-[3px] border-ink ' + SECTION_TINT[item.section] + (out ? ' grayscale-[.6]' : '') + '">' + itemArt(item) +
      '<span class="absolute right-3 top-3">' + stockBadge(item) + '</span></div>' +
      '<div class="flex flex-1 flex-col p-4"><div class="flex items-start justify-between gap-3"><h3 class="text-xl font-bold leading-tight">' + esc(item.name) + '</h3><span class="price-tag shrink-0">' + price(item.price) + '</span></div>' +
      '<p class="mt-1.5 text-ink-soft">' + esc(item.blurb) + '</p>' +
      (saving > 0 ? '<p class="mt-2 font-bold text-gulf-deep">Save up to ' + money(saving) + '</p>' : '') +
      (item.diet.length ? '<p class="mt-3 flex flex-wrap gap-1.5">' + dietTags(item) + '</p>' : '') +
      '<div class="mt-auto pt-4">' + (out
        ? '<button type="button" class="btn-white btn-sm w-full" disabled>Sold out today</button>'
        : '<button type="button" class="btn-sun btn-sm w-full" data-add="' + item.id + '">Add to order<span class="sr-only">: ' + esc(item.name) + '</span></button>') +
      '</div></div></li>';
  }
  (function () {
    const root = $('[data-menu]');
    if (!root) return;
    root.innerHTML = MENU_SECTIONS.map((s) => {
      const items = MENU.filter((m) => m.section === s.id);
      return '<section class="scroll-mt-40" id="menu-' + s.id + '" data-menu-section="' + s.id + '" aria-labelledby="menu-h-' + s.id + '"><div class="flex items-baseline gap-4"><h2 id="menu-h-' + s.id + '" class="display text-[clamp(1.7rem,3.4vw,2.4rem)]">' + esc(s.name) + '</h2><span class="h-[3px] flex-1 bg-ink/15" aria-hidden="true"></span></div>' +
        '<ul class="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">' + items.map(menuCard).join('') + '</ul></section>';
    }).join('');
    const chips = $$('[data-diet]');
    const hideBtn = $('[data-hide-soldout]');
    let diets = (params.get('diet') || '').split(',').filter((d) => hasOwn(DIETS, d));
    let hideOut = params.get('available') === '1';
    function apply() {
      let shown = 0;
      MENU.forEach((m) => {
        const on = diets.every((d) => m.diet.indexOf(d) !== -1) && !(hideOut && m.status === 'soldout');
        const card = $('[data-item="' + m.id + '"]', root);
        card.hidden = !on;
        if (on) shown++;
      });
      $$('[data-menu-section]', root).forEach((sec) => { sec.hidden = !$('[data-item]:not([hidden])', sec); });
      chips.forEach((c) => c.setAttribute('aria-pressed', String(diets.indexOf(c.getAttribute('data-diet')) !== -1)));
      if (hideBtn) hideBtn.setAttribute('aria-pressed', String(hideOut));
      $$('[data-menu-count]').forEach((el) => { el.textContent = 'Showing ' + shown + ' of ' + plural(MENU.length, 'dish', 'dishes'); });
      $('[data-menu-empty]').hidden = shown > 0;
      $$('[data-jump]').forEach((a) => { const sec = $('#menu-' + a.getAttribute('data-jump')); a.hidden = !sec || sec.hidden; });
      const url = new URL(window.location.href);
      if (diets.length) url.searchParams.set('diet', diets.join(',')); else url.searchParams.delete('diet');
      if (hideOut) url.searchParams.set('available', '1'); else url.searchParams.delete('available');
      window.history.replaceState(null, '', url);
    }
    chips.forEach((c) => c.addEventListener('click', () => {
      const d = c.getAttribute('data-diet');
      diets = diets.indexOf(d) === -1 ? diets.concat(d) : diets.filter((x) => x !== d);
      apply();
    }));
    if (hideBtn) hideBtn.addEventListener('click', () => { hideOut = !hideOut; apply(); });
    $('[data-menu-reset]').addEventListener('click', () => { diets = []; hideOut = false; apply(); chips[0].focus(); });
    $$('[data-soldout-count]').forEach((el) => { el.textContent = plural(MENU.filter((m) => m.status === 'soldout').length, 'dish', 'dishes'); });
    apply();
  })();

  // Home: featured dishes ([data-featured="id,id,…"]).
  (function () {
    const list = $('[data-featured]');
    if (!list) return;
    list.innerHTML = list.getAttribute('data-featured').split(',').map(itemById).filter(Boolean).map((m) =>
      '<li class="plate flex flex-col overflow-hidden"><div class="relative border-b-[3px] border-ink ' + SECTION_TINT[m.section] + '">' + itemArt(m) + '<span class="absolute right-3 top-3">' + stockBadge(m) + '</span></div>' +
      '<div class="flex flex-1 flex-col p-4"><div class="flex items-start justify-between gap-3"><h3 class="text-lg font-bold leading-tight">' + esc(m.name) + '</h3><span class="price-tag shrink-0">' + price(m.price) + '</span></div>' +
      '<p class="mt-1.5 text-ink-soft">' + esc(m.blurb) + '</p>' +
      (m.diet.length ? '<p class="mt-auto flex flex-wrap gap-1.5 pt-3">' + dietTags(m) + '</p>' : '') + '</div></li>').join('');
  })();

  /* ------------------------------------------------------------------
   * 10. Order ahead — [data-order]: stop and pickup time, the cart, tip, tax and the confirmation
   * ------------------------------------------------------------------ */
  // Pickup times for a stop, in minutes after midnight.
  function pickupSlots(stop) {
    let first = toMin(stop.start);
    if (stop.key === today.key) first = Math.max(first, today.mins + PREP_MINUTES);
    first = Math.ceil(first / SLOT_STEP) * SLOT_STEP;
    const out = [];
    for (let m = first; m <= toMin(stop.end) - LAST_PICKUP; m += SLOT_STEP) out.push(m);
    return out;
  }
  // The stops you can order for: every stop on the next ORDER_DAYS serving days that still has a pickup time.
  function orderStops() {
    const out = [];
    let days = 0;
    for (let i = 0; i < 21 && days < ORDER_DAYS; i++) {
      const k = addDays(today.key, i);
      const s = stopsOn(k).filter((x) => pickupSlots(x).length);
      if (s.length) { days++; s.forEach((x) => out.push(x)); }
    }
    return out;
  }
  const stopId = (s) => s.key + '|' + s.place + '|' + s.start;

  (function () {
    const form = $('[data-order]');
    if (!form) return;
    const stops = orderStops();
    const stopBox = $('[data-stops]', form);
    const slotBox = $('[data-slots]', form);
    const linesBox = $('[data-cart-lines]');
    const saved = store.get(STORE_PICKUP) || {};
    let tipTimer = 0;

    stopBox.innerHTML = stops.map((s, i) => {
      const p = PLACES[s.place];
      return '<label class="choice"><input type="radio" name="stop" value="' + esc(stopId(s)) + '"' + (i === 0 ? ' checked' : '') + '><span class="min-w-0"><span class="block text-sm font-bold uppercase tracking-[0.12em] text-flamingo-deep">' + esc(cap(whenLabel(s.key))) + ', ' + esc(shortDate(s.key)) + '</span><span class="block text-lg font-bold leading-tight">' + esc(s.event ? s.event.title : p.name) + '</span><span class="block text-ink-soft">' + esc(span(s.start, s.end)) + ' · ' + esc(s.event ? p.name : p.street) + '</span></span></label>';
    }).join('');
    if (typeof saved.stop === 'string' && stops.some((s) => stopId(s) === saved.stop)) $$('input[name="stop"]', form).forEach((r) => { r.checked = r.value === saved.stop; });

    const chosenStop = () => { const r = $('input[name="stop"]:checked', form); return r ? stops.find((s) => stopId(s) === r.value) : null; };
    function renderSlots(keep) {
      const s = chosenStop();
      const slots = s ? pickupSlots(s) : [];
      slotBox.innerHTML = slots.map((m, i) => '<label class="slot"><input type="radio" name="slot" value="' + m + '"' + ((keep === m || (keep == null && i === 0)) ? ' checked' : '') + '>' + clock(m) + '</label>').join('');
      if (keep != null && !$('input[name="slot"]:checked', slotBox) && slots.length) $('input[name="slot"]', slotBox).checked = true;
      $$('[data-slot-note]').forEach((el) => {
        el.textContent = s ? 'Pickup every ' + SLOT_STEP + ' minutes from ' + clock(slots[0]) + ' to ' + clock(slots[slots.length - 1]) + (s.key === today.key ? '. Orders need ' + PREP_MINUTES + ' minutes on the griddle.' : '.') : '';
      });
    }
    renderSlots(typeof saved.slot === 'number' ? saved.slot : null);

    // Tip choices.
    const tipBox = $('[data-tips]', form);
    tipBox.innerHTML = TIP_CHOICES.map((t) => '<label class="slot"><input type="radio" name="tip" value="' + t + '"' + (t === TIP_DEFAULT ? ' checked' : '') + '>' + (t ? t + '%' : 'No tip') + '</label>').join('') +
      '<label class="slot"><input type="radio" name="tip" value="custom">Other</label>';
    const customWrap = $('[data-tip-custom-wrap]', form);
    const customInput = form.elements.tipCustom;
    if (saved.tip === 'custom' || TIP_CHOICES.indexOf(saved.tip) !== -1) $$('input[name="tip"]', form).forEach((r) => { r.checked = r.value === String(saved.tip); });
    if (typeof saved.custom === 'string' && /^\d{1,3}(\.\d{1,2})?$/.test(saved.custom)) customInput.value = saved.custom;

    function tipChoice() { const r = $('input[name="tip"]:checked', form); return r ? r.value : String(TIP_DEFAULT); }
    function customTip() { const v = customInput.value.trim().replace(/^\$/, ''); return /^\d{1,3}(\.\d{1,2})?$/.test(v) ? cents(+v) : null; }
    function totals() {
      const sub = cartSubtotal();
      const tax = cents(sub * TAX_RATE);
      const t = tipChoice();
      const tip = t === 'custom' ? (customTip() || 0) : cents(sub * (+t) / 100);
      return { sub: sub, tax: tax, tip: tip, total: cents(sub + tax + tip) };
    }
    function savePickup() {
      const s = chosenStop(), slot = $('input[name="slot"]:checked', form);
      store.set(STORE_PICKUP, { stop: s ? stopId(s) : null, slot: slot ? +slot.value : null, tip: tipChoice() === 'custom' ? 'custom' : +tipChoice(), custom: customInput.value.trim().slice(0, 7) });
    }
    function renderTotals() {
      const t = totals();
      const set = (sel, v) => $$(sel).forEach((el) => { el.textContent = v; });
      set('[data-t-sub]', money(t.sub));
      set('[data-t-tax]', money(t.tax));
      set('[data-t-tip]', money(t.tip));
      set('[data-t-total]', money(t.total));
      set('[data-t-count]', plural(cartCount(), 'item'));
      customWrap.hidden = tipChoice() !== 'custom';
    }
    function renderLines() {
      linesBox.innerHTML = cart.map((l, i) => {
        const item = itemById(l.id), det = lineDetails(l);
        return '<li class="flex gap-3 py-4" data-line="' + i + '"><div class="w-20 shrink-0 rounded-lg border-2 border-ink ' + SECTION_TINT[item.section] + '">' + itemArt(item) + '</div>' +
          '<div class="min-w-0 flex-1"><div class="flex items-start justify-between gap-3"><p class="font-bold leading-tight">' + esc(item.name) + '</p><p class="shrink-0 font-bold">' + money(unitPrice(l) * l.qty) + '</p></div>' +
          (det ? '<p class="text-sm text-ink-soft">' + esc(det) + '</p>' : '') +
          '<div class="mt-2 flex items-center gap-2"><button type="button" class="qty-btn" data-line-minus="' + i + '"' + (l.qty <= 1 ? ' disabled' : '') + ' aria-label="One fewer ' + esc(item.name) + '">−</button>' +
          '<span class="min-w-6 text-center font-bold" aria-label="Quantity">' + l.qty + '</span>' +
          '<button type="button" class="qty-btn" data-line-plus="' + i + '"' + (l.qty >= MAX_QTY ? ' disabled' : '') + ' aria-label="One more ' + esc(item.name) + '">+</button>' +
          '<span class="text-sm text-ink-soft">' + money(unitPrice(l)) + ' each</span>' +
          '<button type="button" class="ml-auto text-sm font-bold text-flamingo-deep underline underline-offset-4" data-line-remove="' + i + '">Remove<span class="sr-only"> ' + esc(item.name) + '</span></button></div></div></li>';
      }).join('');
      $('[data-cart-empty]').hidden = cart.length > 0;
      if (cart.length) setError(form, 'cart', '');
      renderTotals();
    }
    cartListeners.push(renderLines);
    linesBox.addEventListener('click', (e) => {
      const minus = e.target.closest('[data-line-minus]'), plus = e.target.closest('[data-line-plus]'), rm = e.target.closest('[data-line-remove]');
      if (minus) { const i = +minus.getAttribute('data-line-minus'); cart[i].qty = Math.max(1, cart[i].qty - 1); saveCart(); const b = $('[data-line-minus="' + i + '"]', linesBox); (b && !b.disabled ? b : $('[data-line-plus="' + i + '"]', linesBox)).focus(); }
      if (plus) { const i = +plus.getAttribute('data-line-plus'); cart[i].qty = Math.min(MAX_QTY, cart[i].qty + 1); saveCart(); const b = $('[data-line-plus="' + i + '"]', linesBox); (b && !b.disabled ? b : $('[data-line-minus="' + i + '"]', linesBox)).focus(); }
      if (rm) {
        const i = +rm.getAttribute('data-line-remove');
        const name = itemById(cart[i].id).name;
        cart.splice(i, 1);
        saveCart();
        // Focus moves to the next line's Remove button, the one before it, or the order heading.
        const next = $('[data-line-remove="' + Math.min(i, cart.length - 1) + '"]', linesBox);
        (next || $('#order-items-title')).focus();
        toast('Removed ' + name);
      }
    });

    // Add more: every dish, with its Add button.
    const quick = $('[data-quick-add]');
    if (quick) quick.innerHTML = MENU.map((m) => '<li class="flex items-center gap-3 py-2.5"><div class="w-14 shrink-0 rounded-lg border-2 border-ink ' + SECTION_TINT[m.section] + '">' + itemArt(m) + '</div><div class="min-w-0 flex-1"><p class="font-bold leading-tight">' + esc(m.name) + '</p><p class="text-sm text-ink-soft">' + price(m.price) + (m.status === 'low' ? ' · Few left' : '') + '</p></div>' +
      (m.status === 'soldout' ? '<span class="badge-soldout">Sold out</span>' : '<button type="button" class="btn-white btn-sm" data-add="' + m.id + '">Add<span class="sr-only"> ' + esc(m.name) + '</span></button>') + '</li>').join('');

    form.addEventListener('change', (e) => {
      if (e.target.name === 'stop') { renderSlots(null); setError(form, 'slot', ''); }
      if (e.target.name === 'slot') setError(form, 'slot', '');
      if (e.target.name === 'tip') setError(form, 'tipCustom', '');
      renderTotals();
      if (e.target.name === 'tip' && tipChoice() === 'custom') customInput.focus();
      savePickup();
    });
    form.addEventListener('input', (e) => {
      if (e.target.getAttribute('aria-invalid') === 'true') setError(form, e.target.name, '');
      if (e.target === customInput) { renderTotals(); window.clearTimeout(tipTimer); tipTimer = window.setTimeout(savePickup, 300); }
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = (n) => String(form.elements[n].value || '').trim();
      const s = chosenStop();
      const slotEl = $('input[name="slot"]:checked', form);
      // The time may have passed while the page was open.
      const slotOk = s && slotEl && pickupSlots(s).indexOf(+slotEl.value) !== -1;
      let ok = true;
      ok = setError(form, 'stop', s ? '' : 'Choose where you’ll pick up.') && ok;
      if (s && !slotOk) renderSlots(null);
      ok = setError(form, 'slot', slotOk ? '' : 'That time has passed. Choose another pickup time.') && ok;
      const cartOk = cart.length > 0;
      if (!cartOk) $$('[data-error="cart"]', form).forEach((el) => { el.textContent = 'Your order is empty. Add something from the menu below.'; });
      ok = setError(form, 'name', v('name').length < 2 ? 'Enter the name for the order.' : '') && ok;
      ok = setError(form, 'phone', US_PHONE.test(v('phone').replace(/[\s().-]/g, '')) ? '' : 'Enter a 10-digit US phone number, so we can text you.') && ok;
      ok = setError(form, 'tipCustom', tipChoice() === 'custom' && customTip() === null ? 'Enter a tip in dollars, like 5 or 4.50.' : '') && ok;
      if (!cartOk || !ok) {
        // The first problem in page order: the pickup choices, then the order itself, then the details.
        if (!cartOk && !$('[name="stop"][aria-invalid="true"], [name="slot"][aria-invalid="true"]', form)) {
          const h = $('#order-items-title');
          h.focus({ preventScroll: true });
          h.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
        } else focusFirstError(form);
        return;
      }
      /* To take real orders, send the order to your point-of-sale or form service here and show the confirmation
         only when it answers OK. For example, with Formspree:
           fetch('https://formspree.io/f/your-id', { method: 'POST', body: JSON.stringify({ stop, slot, lines: cart, totals }),
             headers: { 'Content-Type': 'application/json', Accept: 'application/json' } })
             .then((r) => { if (r.ok) showConfirmation(); else showError(); });
         Until then, the confirmation below is shown straight away. */
      const t = totals();
      const p = PLACES[s.place];
      const done = $('[data-order-success]');
      const set = (sel, text) => $$(sel, done).forEach((el) => { el.textContent = text; });
      set('[data-o-number]', reference('MM-'));
      set('[data-o-name]', firstName(v('name')));
      set('[data-o-when]', clock(+slotEl.value) + ' ' + whenLabel(s.key) + (whenLabel(s.key) === 'today' || whenLabel(s.key) === 'tomorrow' ? ', ' + shortDate(s.key) : ''));
      set('[data-o-place]', (s.event ? s.event.title + ' at ' : '') + p.name + ', ' + p.street);
      set('[data-o-total]', money(t.total));
      set('[data-o-phone]', v('phone'));
      $('[data-o-items]', done).innerHTML = cart.map((l) => '<li class="flex justify-between gap-4 py-1"><span>' + l.qty + ' × ' + esc(itemById(l.id).name) + (lineDetails(l) ? '<span class="block text-sm text-ink-soft">' + esc(lineDetails(l)) + '</span>' : '') + '</span><span class="shrink-0 font-semibold">' + money(unitPrice(l) * l.qty) + '</span></li>').join('') +
        '<li class="mt-2 flex justify-between gap-4 border-t-2 border-dashed border-ink/20 pt-2"><span>Tax (' + (TAX_RATE * 100).toFixed(1) + '%) and tip</span><span class="font-semibold">' + money(t.tax + t.tip) + '</span></li>';
      $$('[data-o-directions]', done).forEach((a) => a.setAttribute('href', mapsUrl(p)));
      window.clearTimeout(tipTimer);
      cart = [];
      saveCart();
      store.remove(STORE_PICKUP);
      form.hidden = true;
      $$('[data-order-hide-on-done]').forEach((el) => { el.hidden = true; });
      done.hidden = false;
      const h = $('[data-o-title]', done);
      h.focus({ preventScroll: true });
      done.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });

    renderLines();
    afterRestore(() => { const r = $('input[name="slot"]:checked', form); renderSlots(r ? +r.value : null); renderTotals(); });
  })();

  /* ------------------------------------------------------------------
   * 11. Catering — [data-catering]: quote builder and inquiry form, saved as a draft as you go
   * ------------------------------------------------------------------ */
  // The travel band for a ZIP code: { kind: 'empty' | 'invalid' | 'out' | 'ok', zip, band }.
  function travelBand(raw) {
    const zip = String(raw || '').trim();
    if (!zip) return { kind: 'empty', zip: zip };
    if (!/^\d{5}$/.test(zip)) return { kind: 'invalid', zip: zip };
    const band = TRAVEL_BANDS.find((b) => b.zips.indexOf(zip) !== -1);
    return band ? { kind: 'ok', zip: zip, band: band } : { kind: 'out', zip: zip };
  }
  // Exact quote, in dollars and cents.
  function cateringQuote(f) {
    const pkg = hasOwn(CATERING_PACKAGES, f.package) ? CATERING_PACKAGES[f.package] : null;
    const style = hasOwn(SERVICE_STYLES, f.style) ? SERVICE_STYLES[f.style] : null;
    const guests = /^\d{1,4}$/.test(f.guests) ? +f.guests : 0;
    const addons = f.addons.filter((a) => hasOwn(CATERING_ADDONS, a));
    const perGuest = pkg ? pkg.price + addons.reduce((s, a) => s + CATERING_ADDONS[a].price, 0) : 0;
    const food = cents(guests * perGuest);
    const minAdj = style && guests && pkg ? cents(Math.max(0, style.minimum - food)) : 0;
    const hours = style && style.extraHour ? Math.min(MAX_EXTRA_HOURS, Math.max(0, Math.round(+f.hours) || 0)) : 0;
    const extra = style ? hours * style.extraHour : 0;
    const zone = travelBand(f.zip);
    const travel = zone.kind === 'ok' ? zone.band.fee : 0;
    const fee = style ? style.fee : 0;
    const subtotal = cents(food + minAdj + fee + extra + travel);
    const tax = cents(subtotal * TAX_RATE);
    const total = cents(subtotal + tax);
    return { pkg: pkg, style: style, guests: guests, perGuest: perGuest, food: food, minAdj: minAdj, hours: hours, extra: extra, zone: zone, travel: travel, fee: fee, subtotal: subtotal, tax: tax, total: total, deposit: cents(total * DEPOSIT_RATE) };
  }
  // Why a date can't be booked, or '' when it can.
  function cateringDateProblem(key) {
    if (!validKey(key)) return 'Choose the date of your event.';
    const earliest = addDays(today.key, CATERING_LEAD_DAYS), latest = addDays(today.key, CATERING_MAX_DAYS);
    if (key < earliest) return 'We need at least ' + CATERING_LEAD_DAYS + ' days to plan. Choose ' + longDate(earliest) + ' or later.';
    if (key > latest) return 'We book up to a year ahead. Choose a date before ' + longDate(addDays(latest, 1)) + ', ' + addDays(latest, 1).slice(0, 4) + '.';
    const why = blockedReason(key);
    return why ? 'We can’t cater on ' + longDate(key) + ' (' + why + '). Choose another date.' : '';
  }
  function blockedReason(key) {
    const closed = closedReason(key);
    if (closed) return 'closed for ' + closed;
    const ev = events.find((e) => e.date === key);
    if (ev) return 'the truck is at ' + ev.title;
    const b = CATERING_BLOCKED.find((x) => x && x.date === key);
    return b ? 'already booked for ' + b.label : '';
  }

  (function () {
    const form = $('[data-catering]');
    if (!form) return;
    const earliest = addDays(today.key, CATERING_LEAD_DAYS);

    // Choices from the data.
    $('[data-packages]', form).innerHTML = Object.keys(CATERING_PACKAGES).map((id, i) => {
      const p = CATERING_PACKAGES[id];
      return '<label class="choice"><input type="radio" name="package" value="' + id + '"' + (i === 0 ? ' checked' : '') + '><span class="min-w-0 flex-1"><span class="flex flex-wrap items-baseline justify-between gap-x-3"><span class="text-lg font-bold">' + esc(p.name) + '</span><span class="font-bold">' + money(p.price) + ' a guest</span></span><span class="block text-sm text-ink-soft">' + esc(p.includes) + '. From ' + p.minGuests + ' guests.</span></span></label>';
    }).join('');
    $('[data-addons]', form).innerHTML = Object.keys(CATERING_ADDONS).map((id) => '<label class="choice py-3"><input type="checkbox" name="addons" value="' + id + '"><span class="flex flex-1 flex-wrap justify-between gap-x-3"><span class="font-semibold">' + esc(CATERING_ADDONS[id].name) + '</span><span class="text-ink-soft">+' + money(CATERING_ADDONS[id].price) + ' a guest</span></span></label>').join('');
    $('[data-styles]', form).innerHTML = Object.keys(SERVICE_STYLES).map((id, i) => {
      const s = SERVICE_STYLES[id];
      return '<label class="choice"><input type="radio" name="style" value="' + id + '"' + (i === 0 ? ' checked' : '') + '><span><span class="block text-lg font-bold">' + esc(s.name) + '</span><span class="block text-sm text-ink-soft">' + esc(s.note) + ' ' + money(s.fee) + ' service fee; ' + money(s.minimum) + ' food minimum.</span></span></label>';
    }).join('');
    const hoursSel = form.elements.hours;
    hoursSel.innerHTML = Array.from({ length: MAX_EXTRA_HOURS + 1 }, (x, h) => '<option value="' + h + '">' + (h ? '+' + plural(h, 'hour') + ' (' + money(h * SERVICE_STYLES.truck.extraHour) + ')' : 'Two hours, included') + '</option>').join('');
    form.elements.time.innerHTML = '<option value="">Choose a time</option>' + START_TIMES.map((t) => '<option value="' + t + '">' + clock(toMin(t)) + '</option>').join('');
    form.elements.kind.innerHTML = '<option value="">Choose one</option>' + Object.keys(EVENT_KINDS).map((k) => '<option value="' + k + '">' + esc(EVENT_KINDS[k]) + '</option>').join('');
    const dateInput = form.elements.date;
    dateInput.min = earliest;
    dateInput.max = addDays(today.key, CATERING_MAX_DAYS);
    // First date we could actually take: the lead time, then past any closed or booked day.
    let firstOpen = earliest;
    for (let i = 0; i < 60 && blockedReason(firstOpen); i++) firstOpen = addDays(firstOpen, 1);
    $$('[data-earliest]').forEach((el) => { el.textContent = longDate(firstOpen); });
    // The next dates we can't take, after the earliest date.
    const blocked = [];
    for (let i = 0; i < 120 && blocked.length < 5; i++) {
      const k = addDays(earliest, i), why = blockedReason(k);
      if (why) blocked.push('<li><span class="font-semibold">' + esc(shortDate(k)) + '</span>: ' + esc(why) + '</li>');
    }
    $$('[data-blocked-dates]').forEach((el) => { el.innerHTML = blocked.join(''); });

    const val = (name) => { const el = form.elements[name]; return el ? String(el.value || '').trim() : ''; };
    const checked = (name) => { const el = $('input[name="' + name + '"]:checked', form); return el ? el.value : ''; };
    function fields() {
      return {
        guests: val('guests'), package: checked('package'), style: checked('style'), hours: val('hours'),
        addons: $$('input[name="addons"]:checked', form).map((c) => c.value).filter((v) => hasOwn(CATERING_ADDONS, v)),
        zip: val('zip'), date: val('date'), time: val('time'), kind: val('kind'),
        name: val('name'), email: val('email'), phone: val('phone'), notes: val('notes')
      };
    }
    function fill(f) {
      const setVal = (name, v) => { if (form.elements[name] && typeof v === 'string') form.elements[name].value = v.slice(0, 500); };
      ['guests', 'zip', 'date', 'name', 'email', 'phone', 'notes'].forEach((n) => setVal(n, f[n]));
      if (START_TIMES.indexOf(f.time) !== -1) form.elements.time.value = f.time;
      if (hasOwn(EVENT_KINDS, f.kind)) form.elements.kind.value = f.kind;
      if (/^[0-3]$/.test(f.hours)) hoursSel.value = f.hours;
      if (hasOwn(CATERING_PACKAGES, f.package)) $$('input[name="package"]', form).forEach((r) => { r.checked = r.value === f.package; });
      if (hasOwn(SERVICE_STYLES, f.style)) $$('input[name="style"]', form).forEach((r) => { r.checked = r.value === f.style; });
      $$('input[name="addons"]', form).forEach((c) => { c.checked = f.addons.indexOf(c.value) !== -1; });
    }

    function render() {
      const f = fields();
      const q = cateringQuote(f);
      const set = (sel, text) => $$(sel).forEach((el) => { el.textContent = text; });
      const showRow = (sel, on) => $$(sel).forEach((el) => { el.hidden = !on; });
      set('[data-q-package]', q.pkg ? q.pkg.name : '—');
      set('[data-q-guests]', q.guests ? plural(q.guests, 'guest') + ' × ' + money(q.perGuest) : 'Guests not set');
      set('[data-q-food]', money(q.food));
      set('[data-q-min]', money(q.minAdj));
      showRow('[data-q-min-row]', q.minAdj > 0);
      set('[data-q-min-label]', q.style ? 'Top-up to the ' + money(q.style.minimum) + ' ' + q.style.name.toLowerCase() + ' minimum' : '');
      set('[data-q-fee-label]', q.style ? q.style.name + ' service' : 'Service');
      set('[data-q-fee]', money(q.fee));
      set('[data-q-extra]', money(q.extra));
      set('[data-q-extra-label]', 'Extra time (' + plural(q.hours, 'hour') + ')');
      showRow('[data-q-extra-row]', q.extra > 0);
      set('[data-q-travel-label]', q.zone.kind === 'ok' ? 'Travel: ' + q.zone.band.name : 'Travel');
      set('[data-q-travel]', q.zone.kind === 'ok' ? (q.travel ? money(q.travel) : 'Free') : q.zone.kind === 'out' ? 'Outside our area' : 'Add your ZIP');
      set('[data-q-tax]', money(q.tax));
      set('[data-q-total]', money(q.total));
      set('[data-q-deposit]', money(q.deposit));
      set('[data-q-per-head]', q.guests ? money(q.total / q.guests) + ' a guest, all in' : '');
      // Extra hours only apply with the truck on site.
      $('[data-hours-wrap]', form).hidden = !(q.style && q.style.extraHour);
      // The ZIP answer under the field.
      const note = $('[data-zip-note]', form);
      note.className = 'mt-2 text-sm font-bold';
      if (q.zone.kind === 'ok') { note.textContent = q.zone.band.fee ? q.zone.band.name + ': ' + money(q.zone.band.fee) + ' travel fee.' : 'In Pensacola: no travel fee.'; note.classList.add('text-gulf-deep'); }
      else if (q.zone.kind === 'out') { note.textContent = 'We don’t cater in ' + q.zone.zip + ' yet. Call us and we’ll see what we can do.'; note.classList.add('text-flamingo-deep'); }
      else note.textContent = '';
      // Packages below their smallest party.
      $$('[data-min-note]').forEach((el) => { el.hidden = !(q.pkg && q.guests && q.guests < q.pkg.minGuests); el.textContent = q.pkg ? 'The ' + q.pkg.name + ' starts at ' + q.pkg.minGuests + ' guests.' : ''; });
    }

    function validate() {
      const f = fields();
      const q = cateringQuote(f);
      let ok = true;
      const g = /^\d{1,4}$/.test(f.guests) ? +f.guests : NaN;
      ok = setError(form, 'guests', !(g >= CATERING_MIN_GUESTS && g <= CATERING_MAX_GUESTS) ? 'Enter a guest count from ' + CATERING_MIN_GUESTS + ' to ' + CATERING_MAX_GUESTS + '.' : '') && ok;
      ok = setError(form, 'package', !q.pkg ? 'Choose a package.' : g < q.pkg.minGuests ? 'The ' + q.pkg.name + ' starts at ' + q.pkg.minGuests + ' guests. Choose another package or add guests.' : '') && ok;
      ok = setError(form, 'style', q.style ? '' : 'Choose how you’d like it served.') && ok;
      ok = setError(form, 'zip', q.zone.kind === 'ok' ? '' : q.zone.kind === 'out' ? 'Sorry, ' + q.zone.zip + ' is outside our catering area.' : 'Enter the 5-digit ZIP code of the event.') && ok;
      ok = setError(form, 'date', cateringDateProblem(f.date)) && ok;
      ok = setError(form, 'time', f.time ? '' : 'Choose a start time.') && ok;
      ok = setError(form, 'kind', f.kind ? '' : 'Tell us what kind of event it is.') && ok;
      ok = setError(form, 'name', f.name.length < 2 ? 'Enter your name.' : '') && ok;
      ok = setError(form, 'email', EMAIL.test(f.email) ? '' : 'Enter an email address, like you@example.com.') && ok;
      ok = setError(form, 'phone', US_PHONE.test(f.phone.replace(/[\s().-]/g, '')) ? '' : 'Enter a 10-digit US phone number.') && ok;
      return ok;
    }

    // The saved draft, validated on read: { v: 1, at, f } or null.
    function readDraft() {
      const d = store.get(STORE_DRAFT);
      if (!d || typeof d !== 'object' || d.v !== 1 || !d.f || typeof d.f !== 'object') return null;
      const at = new Date(d.at);
      if (isNaN(at)) return null;
      const f = {};
      ['guests', 'package', 'style', 'hours', 'zip', 'date', 'time', 'kind', 'name', 'email', 'phone', 'notes'].forEach((k) => { f[k] = typeof d.f[k] === 'string' ? d.f[k].slice(0, 500) : ''; });
      f.addons = Array.isArray(d.f.addons) ? d.f.addons.filter((a) => hasOwn(CATERING_ADDONS, a)) : [];
      const empty = !f.zip && !f.date && !f.name && !f.email && !f.phone && !f.notes;
      return empty ? null : { at: at, f: f };
    }
    const statusEl = $('[data-draft-status]');
    function saveDraft() {
      const now = new Date();
      store.set(STORE_DRAFT, { v: 1, at: now.toISOString(), f: fields() });
      if (statusEl) {
        const p = partsAt(now);
        statusEl.textContent = 'Draft saved at ' + clock(p.h * 60 + p.min) + '. It stays on this device until you send it.';
        statusEl.hidden = false;
      }
    }

    // ?package=shrimp-boil and ?guests=80 preset the builder.
    const pk = params.get('package');
    if (hasOwn(CATERING_PACKAGES, pk)) $$('input[name="package"]', form).forEach((r) => { r.checked = r.value === pk; });
    const gp = params.get('guests');
    if (gp && /^\d{1,3}$/.test(gp)) form.elements.guests.value = gp;

    const banner = $('[data-draft-banner]');
    let draft = readDraft();
    if (draft && banner) {
      const p = partsAt(draft.at);
      const dayKey = keyOf(p.y, p.m, p.d);
      $$('[data-draft-when]', banner).forEach((el) => { el.textContent = (dayKey === today.key ? 'today' : 'on ' + longDate(dayKey)) + ' at ' + clock(p.h * 60 + p.min); });
      banner.hidden = false;
    }
    let saveTimer = 0;
    function closeBanner() { if (banner) banner.hidden = true; draft = null; }
    if (banner) {
      $('[data-draft-restore]', banner).addEventListener('click', () => {
        if (!draft) return;
        fill(draft.f);
        closeBanner();
        render();
        saveDraft();
        form.elements.guests.focus();
      });
      $('[data-draft-discard]', banner).addEventListener('click', () => {
        window.clearTimeout(saveTimer);
        store.remove(STORE_DRAFT);
        closeBanner();
        if (statusEl) statusEl.hidden = true;
        form.elements.guests.focus();
      });
    }

    function changed(e) {
      const t = e && e.target;
      if (t && t.name === 'zip') t.value = t.value.replace(/\D/g, '').slice(0, 5);
      if (t && t.name === 'guests') t.value = t.value.replace(/\D/g, '').slice(0, 4);
      if (t && t.name && t.getAttribute('aria-invalid') === 'true' && !(e.type === 'change' && t === dateInput)) setError(form, t.name, '');
      if (t && (t.name === 'package' || t.name === 'style')) setError(form, t.name, '');
      if (t && t.name === 'guests') setError(form, 'package', '');
      render();
      // Typing into a fresh form starts a new draft instead of the old one.
      if (draft) closeBanner();
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(saveDraft, 300);
    }
    form.addEventListener('input', changed);
    form.addEventListener('change', changed);
    // Say at once when a chosen date can't be booked.
    dateInput.addEventListener('change', () => { if (dateInput.value) setError(form, 'date', cateringDateProblem(dateInput.value)); });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!validate()) { focusFirstError(form); return; }
      /* To receive inquiries, send the form to your form service or back end here and show the confirmation
         only when it answers OK. For example, with Formspree:
           fetch('https://formspree.io/f/your-id', { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
             .then((r) => { if (r.ok) showSuccess(); else showError(); });
         Until then, the confirmation below is shown straight away. */
      const f = fields();
      const q = cateringQuote(f);
      const done = $('[data-cat-success]');
      const set = (sel, text) => $$(sel, done).forEach((el) => { el.textContent = text; });
      set('[data-cat-ref]', reference('MMC-'));
      set('[data-cat-name]', firstName(f.name));
      set('[data-cat-date]', longDate(f.date) + ', ' + f.date.slice(0, 4) + ' at ' + clock(toMin(f.time)));
      set('[data-cat-summary]', q.pkg.name + ' for ' + plural(q.guests, 'guest') + ', ' + q.style.name.toLowerCase());
      set('[data-cat-total]', money(q.total));
      set('[data-cat-deposit]', money(q.deposit));
      set('[data-cat-contact]', BUSINESS.catering);
      // A save still waiting from the last keystroke would bring the sent inquiry back as a draft.
      window.clearTimeout(saveTimer);
      store.remove(STORE_DRAFT);
      form.hidden = true;
      if (banner) banner.hidden = true;
      $$('[data-cat-hide-on-done]').forEach((el) => { el.hidden = true; });
      done.hidden = false;
      const h = $('[data-cat-success-title]', done);
      h.focus({ preventScroll: true });
      done.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });

    render();
    afterRestore(render);
  })();

  /* ------------------------------------------------------------------
   * 12. Reviews — [data-reviews]: topic chips (?topic=), sort, rating summary
   * ------------------------------------------------------------------ */
  const stars = (n) => '<span class="inline-flex gap-0.5" aria-hidden="true">' + [1, 2, 3, 4, 5].map((i) => '<svg viewBox="0 0 20 20" class="size-5"><path d="M10 1.8l2.5 5.3 5.8.7-4.3 4 1.1 5.7L10 14.7l-5.1 2.8 1.1-5.7-4.3-4 5.8-.7Z" fill="' + (i <= n ? COL.sun : '#fff') + '" stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round"/></svg>').join('') + '</span>';
  (function () {
    const list = $('[data-reviews]');
    if (!list) return;
    const total = REVIEWS.length;
    const avg = REVIEWS.reduce((s, r) => s + r.stars, 0) / total;
    $$('[data-review-avg]').forEach((el) => { el.textContent = avg.toFixed(1); });
    $$('[data-review-total]').forEach((el) => { el.textContent = plural(total, 'review'); });
    $$('[data-review-stars]').forEach((el) => { el.innerHTML = stars(Math.round(avg)); });
    const bars = $('[data-review-bars]');
    if (bars) bars.innerHTML = [5, 4, 3, 2, 1].map((n) => {
      const c = REVIEWS.filter((r) => r.stars === n).length;
      return '<li class="flex items-center gap-3"><span class="w-14 shrink-0 font-semibold">' + plural(n, 'star') + '</span><span class="h-3.5 flex-1 overflow-hidden rounded-full border-2 border-ink bg-white"><span class="block h-full bg-sun" style="width:' + Math.round(c / total * 100) + '%"></span></span><span class="w-6 shrink-0 text-right">' + c + '</span></li>';
    }).join('');
    const chipBox = $('[data-review-topics]');
    const sortSel = $('[data-review-sort]');
    let topic = hasOwn(REVIEW_TOPICS, params.get('topic')) ? params.get('topic') : 'all';
    chipBox.innerHTML = Object.keys(REVIEW_TOPICS).map((t) => '<button type="button" class="chip" aria-pressed="false" data-topic="' + t + '">' + esc(REVIEW_TOPICS[t]) + '</button>').join('');
    function render() {
      const sort = sortSel.value;
      const shown = REVIEWS.filter((r) => topic === 'all' || r.topic === topic).slice().sort((a, b) =>
        sort === 'highest' ? b.stars - a.stars || (a.date < b.date ? 1 : -1) : sort === 'lowest' ? a.stars - b.stars || (a.date < b.date ? 1 : -1) : (a.date < b.date ? 1 : -1));
      list.innerHTML = shown.map((r) => '<li class="plate-flat p-5"><div class="flex flex-wrap items-center justify-between gap-2">' + stars(r.stars) + '<span class="sr-only">' + r.stars + ' out of 5 stars</span><span class="text-sm text-ink-soft">' + esc(MONTH_LONG[+r.date.slice(5, 7) - 1] + ' ' + (+r.date.slice(8)) + ', ' + r.date.slice(0, 4)) + '</span></div>' +
        '<h3 class="mt-3 text-xl font-bold leading-tight">' + esc(r.title) + '</h3><p class="mt-2">' + esc(r.text) + '</p><p class="mt-3 text-sm font-bold uppercase tracking-[0.1em] text-flamingo-deep">' + esc(r.name) + ' · ' + esc(REVIEW_TOPICS[r.topic]) + '</p></li>').join('');
      $$('[data-topic]', chipBox).forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-topic') === topic)));
      $$('[data-review-count]').forEach((el) => { el.textContent = 'Showing ' + plural(shown.length, 'review'); });
    }
    chipBox.addEventListener('click', (e) => {
      const b = e.target.closest('[data-topic]');
      if (!b) return;
      topic = b.getAttribute('data-topic');
      render();
      const url = new URL(window.location.href);
      if (topic === 'all') url.searchParams.delete('topic'); else url.searchParams.set('topic', topic);
      window.history.replaceState(null, '', url);
    });
    sortSel.addEventListener('change', render);
    render();
    afterRestore(() => { resetSelect(sortSel); render(); });
  })();

  /* ------------------------------------------------------------------
   * 13. Contact form — [data-contact-form] (?topic=catering preselects the topic)
   * ------------------------------------------------------------------ */
  (function () {
    const form = $('[data-contact-form]');
    if (!form) return;
    const topic = params.get('topic');
    if (topic && $$('option', form.elements.topic).some((o) => o.value === topic)) form.elements.topic.value = topic;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = (n) => String(form.elements[n].value || '').trim();
      let ok = true;
      ok = setError(form, 'name', v('name').length < 2 ? 'Enter your name.' : '') && ok;
      ok = setError(form, 'email', EMAIL.test(v('email')) ? '' : 'Enter an email address, like you@example.com.') && ok;
      ok = setError(form, 'phone', !v('phone') || US_PHONE.test(v('phone').replace(/[\s().-]/g, '')) ? '' : 'Enter a 10-digit US phone number, or leave it blank.') && ok;
      ok = setError(form, 'message', v('message').length < 10 ? 'Tell us a little more (10 characters or more).' : '') && ok;
      if (!ok) { focusFirstError(form); return; }
      /* Connect a form service here (see the catering form above for a Formspree example) and show the
         confirmation only when it answers OK. */
      const done = $('[data-contact-success]');
      $$('[data-contact-name]', done).forEach((el) => { el.textContent = firstName(v('name')); });
      $$('[data-contact-ref]', done).forEach((el) => { el.textContent = reference('MM-'); });
      form.hidden = true;
      done.hidden = false;
      $('[data-contact-success-title]', done).focus();
    });
    $$('input, textarea', form).forEach((el) => el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') setError(form, el.name, ''); }));
  })();

  // Footer year.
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
