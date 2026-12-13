/* Scruff & Suds (Wag template) — all template JavaScript. Vanilla, no dependencies.
 *
 *  1. Data            business details, hours, holidays, grooming prices, daycare, play groups, boarding, team, gallery
 *  2. Helpers         DOM, storage, money, Mountain time, dates, closed days, holiday peaks
 *  3. Dog drawings    dogArt() draws every dog on the site from a breed spec in DOGS
 *  4. Header          sticky header, accessible mobile menu
 *  5. Reveal          fade content in as it scrolls into view
 *  6. Open now        front desk status, today at daycare (spots left), hours table, closures
 *  7. Grooming        price table, from-prices and the price estimator
 *  8. Daycare         package finder and play group finder
 *  9. Boarding        night calculator with holiday peaks, and the coming peaks list
 * 10. Booking         four-step booking with a saved draft, vaccine checks, time slots and My dogs
 * 11. Team            staff cards with their dogs, who's in today, team filter
 * 12. New clients     vaccine checker and FAQ topics
 * 13. Gallery         before-and-after grooms with a wipe slider and a coat filter
 * 14. Contact form
 * 15. Back to top     (separate block at the end of the file)
 */
(function () {
  'use strict';

  /* After Back or a reload the browser may put values it remembers into fields once this script has run, without
     telling it. afterRestore(fix) runs `fix` when the page was loaded afresh (not restored from the back/forward
     cache), so what the page shows matches the controls. */
  function afterRestore(fix) {
    window.addEventListener('pageshow', function (e) { if (!e.persisted) fix(); });
  }

  /* ------------------------------------------------------------------
   * 1. Data — times are "HH:MM" in TIME_ZONE. Weekday indexes: 0 = Sunday … 6 = Saturday.
   * ------------------------------------------------------------------ */
  const TIME_ZONE = 'America/Denver';

  const BUSINESS = {
    name: 'Scruff & Suds',
    phone: '(801) 555-0150',
    textLine: '(801) 555-0153',
    desk: 'Elva'
  };

  // Front desk hours per weekday (daycare pick-up runs to closing); null = closed all day.
  const HOURS = [
    ['16:00', '18:00'], // Sunday: boarding pick-ups and drop-offs only
    ['07:00', '18:30'], // Monday
    ['07:00', '18:30'],
    ['07:00', '18:30'],
    ['07:00', '18:30'],
    ['07:00', '18:30'], // Friday
    ['08:00', '17:00']  // Saturday
  ];
  // Weekdays when the desk is open for boarding only (no daycare or grooming).
  const BOARDING_ONLY_DAYS = [0];
  // Daycare drop-off window per weekday; null = no daycare that day.
  const DROP_OFF = [null, ['07:00', '09:30'], ['07:00', '09:30'], ['07:00', '09:30'], ['07:00', '09:30'], ['07:00', '09:30'], ['08:00', '10:00']];
  // Grooming appointment start times per weekday (Tuesday to Saturday).
  const GROOM_SLOTS = [[], [], ['08:00', '09:30', '11:00', '12:30', '14:00'], ['08:00', '09:30', '11:00', '12:30', '14:00'], ['08:00', '09:30', '11:00', '12:30', '14:00'], ['08:00', '09:30', '11:00', '12:30', '14:00'], ['08:00', '09:30', '11:00']];
  // Long grooms (a full groom on a large dog, anything on a giant dog) only start in the first LONG_SLOTS times of a day.
  const LONG_SLOTS = 2;
  // Temperament evaluations, Monday to Friday, while the play groups nap.
  const EVAL_SLOTS = [[], ['10:30', '13:30'], ['10:30', '13:30'], ['10:30', '13:30'], ['10:30', '13:30'], ['10:30', '13:30'], []];
  // Boarding check-in windows, trimmed to each day's desk hours.
  const BOARD_WINDOWS = { morning: ['07:00', '10:00'], evening: ['16:00', '18:00'] };
  // Same-day times must be at least this many minutes away; the form offers this many days ahead.
  const BOOK_LEAD_MIN = 60;
  const BOOK_DAYS = 21;

  // Holidays when daycare and grooming close, worked out for any year in closedDays(). Remove an id to open that day.
  // Boarding dogs are cared for as usual and the desk opens HOLIDAY_HOURS for pick-ups.
  const CLOSED_HOLIDAYS = ['new-year', 'memorial', 'independence', 'pioneer', 'labor', 'thanksgiving', 'christmas'];
  const HOLIDAY_HOURS = ['08:00', '10:00'];
  // Days that close early (when they fall Monday to Saturday and aren't closed anyway): month-day → closing time.
  const EARLY_CLOSE = { '12-24': ['14:00', 'Christmas Eve'], '12-31': ['16:00', "New Year's Eve"] };
  // One-off closures on top of the holidays, as { date: 'YYYY-MM-DD', label }.
  // Example: { date: '2027-03-12', label: 'Staff first-aid training' }
  const EXTRA_CLOSED = [];

  // Grooming. Sizes by weight; prices in $ by size; minutes by size.
  const SIZES = {
    small: { name: 'Small', range: 'Up to 20 lb', max: 20, dog: 'shihtzu' },
    medium: { name: 'Medium', range: '21 to 50 lb', max: 50, dog: 'cocker' },
    large: { name: 'Large', range: '51 to 90 lb', max: 90, dog: 'golden' },
    giant: { name: 'Giant', range: '91 lb and up', max: Infinity, dog: 'newfie' }
  };
  const GROOM_SERVICES = {
    bath: { name: 'Bath & brush-out', note: 'Bath, blow-dry, brush-out, ears, nail trim and a tidy of the feet and sanitary area', price: { small: 45, medium: 60, large: 78, giant: 98 }, mins: { small: 60, medium: 75, large: 90, giant: 120 } },
    groom: { name: 'Full groom', note: 'Everything in the bath, plus a haircut by hand and clipper in the style you ask for', price: { small: 68, medium: 88, large: 112, giant: 140 }, mins: { small: 90, medium: 120, large: 150, giant: 180 } },
    puppy: { name: 'Puppy’s first groom', note: 'For puppies under 6 months: a gentle bath, face and feet tidy and lots of treats', price: { small: 40, medium: 45, large: 50, giant: 55 }, mins: { small: 45, medium: 60, large: 60, giant: 75 }, noCoat: true }
  };
  // Coat types add time and $ by size (none for a puppy's first groom).
  const COATS = {
    smooth: { name: 'Smooth', examples: 'Labs, beagles, boxers, pit mixes', extra: { small: 0, medium: 0, large: 0, giant: 0 }, mins: { small: 0, medium: 0, large: 0, giant: 0 }, dog: 'lab' },
    double: { name: 'Double', examples: 'Huskies, shepherds, goldens, corgis', extra: { small: 8, medium: 15, large: 22, giant: 30 }, mins: { small: 10, medium: 15, large: 20, giant: 30 }, dog: 'husky' },
    curly: { name: 'Curly', examples: 'Poodles, doodles, bichons', extra: { small: 12, medium: 20, large: 28, giant: 38 }, mins: { small: 15, medium: 20, large: 30, giant: 40 }, dog: 'poodle' },
    silky: { name: 'Long and silky', examples: 'Shih tzus, Yorkies, Maltese, cockers', extra: { small: 10, medium: 16, large: 24, giant: 32 }, mins: { small: 10, medium: 15, large: 20, giant: 25 }, dog: 'yorkie' },
    wire: { name: 'Wire', examples: 'Schnauzers, Westies, wirehaired terriers', extra: { small: 10, medium: 16, large: 24, giant: 32 }, mins: { small: 15, medium: 20, large: 25, giant: 30 }, dog: 'schnauzer' }
  };
  // Add-ons: price is $ or $ by size; notFor lists coats it isn't offered for.
  const ADDONS = {
    nails: { name: 'Nail grind', note: 'Smooth, rounded edges instead of a clip', price: 15, mins: 10 },
    teeth: { name: 'Teeth brushing', note: 'Enzyme paste, chicken flavor', price: 12, mins: 5 },
    deshed: { name: 'De-shed treatment', note: 'Conditioner and a high-velocity blow-out of the undercoat', price: { small: 18, medium: 24, large: 32, giant: 40 }, mins: { small: 10, medium: 15, large: 20, giant: 25 }, notFor: ['curly'] },
    facial: { name: 'Blueberry facial', note: 'Tear-stain-safe face wash that smells like muffins', price: 10, mins: 5 },
    paws: { name: 'Paw pad trim and balm', note: 'For dry winter paws and salted sidewalks', price: 10, mins: 5 }
  };
  const ESTIMATE_DEFAULT = { size: 'medium', coat: 'curly', service: 'groom', add: ['nails'] };

  // Daycare packages. perDay: what one day costs on it (for the package finder); null for unlimited.
  const PACKAGES = {
    day: { name: 'Day pass', price: 38, perDay: 38, note: 'A full day of play, drop-off in the morning, pick-up by closing', dog: 'beagle' },
    half: { name: 'Half day', price: 26, perDay: null, note: 'Up to 5 hours, morning or afternoon, for puppies and seniors', dog: 'frenchie' },
    punch10: { name: '10-day punch card', price: 340, perDay: 34, note: 'Use within 6 months. Shareable between dogs in one home', dog: 'collie' },
    punch20: { name: '20-day punch card', price: 640, perDay: 32, note: 'Use within 9 months. Shareable between dogs in one home', dog: 'heeler' },
    monthly: { name: 'Monthly unlimited', price: 595, perDay: null, note: 'Every daycare day in a calendar month, Monday to Saturday', dog: 'chocolab' }
  };
  // A second dog from the same home gets this much off its daycare.
  const SIBLING_DISCOUNT = 0.1;

  // Play groups. cap: dogs per group per day. Each group plays in its own yard.
  const PLAY_GROUPS = {
    pocket: { name: 'Pocket Pack', who: 'Small dogs under 25 lb', yard: 'The turf yard by the front windows', cap: 14, dogs: ['chihuahua', 'pom'] },
    midway: { name: 'Midway Crew', who: 'Dogs from 25 to 55 lb who like to wrestle and chase', yard: 'The splash yard with the wading pools', cap: 18, dogs: ['heeler', 'beagle'] },
    bigyard: { name: 'Big Yard Bunch', who: 'Dogs over 55 lb with room to run', yard: 'The long gravel run along the back fence', cap: 16, dogs: ['shepherd', 'lab'] },
    mellow: { name: 'Mellow Club', who: 'Seniors over 8, shy dogs and anyone who would rather nap', yard: 'The quiet room with beds and a patio', cap: 8, dogs: ['basset', 'bernese'] },
    puppy: { name: 'Puppy Hour Group', who: 'Puppies from 12 weeks to 6 months', yard: 'The puppy room, with lessons in manners twice a day', cap: 6, dogs: ['corgi', 'doodle'] }
  };
  // Share of each group's spots usually booked, Sunday to Saturday.
  const DAY_LOAD = [0, 0.78, 0.7, 0.84, 0.74, 0.88, 0.6];

  // Boarding. rate: $ a night; flat: the rate covers up to MAX_DOGS dogs from one home.
  const ROOMS = {
    cozy: { name: 'Cozy room', note: 'A quiet room for dogs up to 40 lb', rate: 52, dog: 'westie' },
    den: { name: 'Big-dog den', note: 'Room to stretch out, for any size', rate: 62, dog: 'rottie' },
    suite: { name: 'Family suite', note: 'Up to 3 dogs from one home, a raised bed each', rate: 92, flat: true, dog: 'pyrenees' }
  };
  const EXTRA_DOG = 36;     // each extra dog sharing a cozy room or den, per night
  const MAX_DOGS = 3;
  const PEAK_FEE = 12;      // per room, per night that falls in a holiday peak
  const PLAY_RATE = 18;     // daycare play while boarding, per dog per night
  const MAX_NIGHTS = 30;
  // The default stay: the first Friday at least BOARD_LEAD days away, for BOARD_NIGHTS nights.
  const BOARD_LEAD = 7;
  const BOARD_NIGHTS = 3;
  // Holiday peaks, worked out for any year in peakNights(). min: the shortest stay that includes one of its nights.
  const PEAKS = {
    winter: { name: 'Winter holidays', min: 3 },
    thanksgiving: { name: 'Thanksgiving', min: 3 },
    easter: { name: 'Easter weekend', min: 1 },
    memorial: { name: 'Memorial Day weekend', min: 1 },
    july4: { name: 'Fourth of July', min: 1 },
    pioneer: { name: 'Pioneer Day', min: 1 },
    labor: { name: 'Labor Day weekend', min: 1 }
  };

  // Booking. kind decides step 3: groom (time slots), daycare (drop-off), boarding (nights), eval (time slots).
  const BOOK_SERVICES = {
    groom: { name: 'Full groom', kind: 'groom' },
    bath: { name: 'Bath & brush-out', kind: 'groom' },
    puppy: { name: 'Puppy’s first groom', kind: 'groom' },
    daycare: { name: 'Daycare day pass', kind: 'daycare', pkg: 'day' },
    halfday: { name: 'Half day of daycare', kind: 'daycare', pkg: 'half' },
    boarding: { name: 'Boarding', kind: 'boarding' },
    eval: { name: 'Temperament evaluation', kind: 'eval' }
  };
  const VACCINES = {
    rabies: { name: 'Rabies' },
    dhpp: { name: 'DHPP' },
    bordetella: { name: 'Bordetella' }
  };
  // A vaccine that runs out within this many days of the visit is flagged (but still accepted).
  const VAX_WARN_DAYS = 30;
  // How a dog on the My dogs list is drawn: a breed by coat and size.
  const DOG_LOOK = {
    smooth: { small: 'chihuahua', medium: 'beagle', large: 'lab', giant: 'rottie' },
    double: { small: 'pom', medium: 'corgi', large: 'husky', giant: 'bernese' },
    curly: { small: 'bichon', medium: 'poodle', large: 'doodle', giant: 'doodle' },
    silky: { small: 'yorkie', medium: 'cocker', large: 'golden', giant: 'newfie' },
    wire: { small: 'westie', medium: 'schnauzer', large: 'schnauzer', giant: 'schnauzer' }
  };
  const MAX_SAVED_DOGS = 6;

  const STORE_DRAFT = 'wag:booking-draft';
  const STORE_DOGS = 'wag:dogs';
  const STORE_ESTIMATE = 'wag:estimate';

  // The team. days: weekdays they work (0 = Sunday). dog: their own dog, drawn from DOGS[spec].
  const TEAMS = { all: 'Everyone', grooming: 'Groomers', daycare: 'Daycare and boarding', desk: 'Front desk' };
  const STAFF = [
    { id: 'romilly', name: 'Romilly Bergeson', role: 'Owner and head groomer', team: 'grooming', days: [2, 3, 4, 5, 6], since: 2013,
      bio: 'Romilly opened Scruff & Suds after eleven years grooming in Salt Lake City. She does the hard ones: matted coats, nervous seniors and the giant breeds nobody else will lift.',
      dog: { name: 'Moose', breed: 'Newfoundland', spec: 'newfie', note: 'Thinks the bathtub is his. Weighs 142 lb and is mostly drool.' } },
    { id: 'afton', name: 'Afton Christiansen', role: 'Groomer: poodles and doodles', team: 'grooming', days: [2, 3, 5, 6], since: 2017,
      bio: 'Afton can do a teddy bear face, a lamb clip or a proper continental, and will talk you out of shaving a doodle in January.',
      dog: { name: 'Noodle', breed: 'standard poodle', spec: 'poodle', note: 'Gets a new haircut every month. Currently: pompoms.' } },
    { id: 'inara', name: 'Inara Faleolo', role: 'Groomer: small breeds and scissoring', team: 'grooming', days: [3, 4, 5, 6], since: 2019,
      bio: 'Inara learned on her aunt’s Pomeranians in Roy. Shih tzus, Yorkies and Maltese ask for her by name (we assume).',
      dog: { name: 'Lulu', breed: 'Pomeranian', spec: 'pom', note: 'Five pounds of opinions. Supervises from a basket.' } },
    { id: 'orrin', name: 'Orrin Thorsby', role: 'Bather and de-shed specialist', team: 'grooming', days: [2, 3, 4, 6], since: 2021,
      bio: 'Orrin runs the tubs and the big dryer. Every spring he pulls enough husky undercoat out of the shop to stuff a couch.',
      dog: { name: 'Tater', breed: 'basset hound', spec: 'basset', note: 'Ears get washed separately. Takes two towels.' } },
    { id: 'sione', name: 'Sione Havili', role: 'Daycare manager', team: 'daycare', days: [1, 2, 3, 4, 5], since: 2016,
      bio: 'Sione builds the play groups, runs every temperament evaluation and knows which dogs can share a ball. Certified in canine first aid and CPR.',
      dog: { name: 'Kona', breed: 'pit bull mix', spec: 'pittie', note: 'Official greeter. Leans on everyone.' } },
    { id: 'kade', name: 'Kade Vandeventer', role: 'Play group lead', team: 'daycare', days: [1, 3, 4, 5, 6], since: 2022,
      bio: 'Kade leads the Big Yard Bunch and the Midway Crew. He calls nap time at noon and somehow everyone listens.',
      dog: { name: 'Banjo', breed: 'beagle', spec: 'beagle', note: 'Has never once found a ball he didn’t want.' } },
    { id: 'brinley', name: 'Brinley Rasband', role: 'Boarding lead, overnights', team: 'daycare', days: [0, 1, 4, 5, 6], since: 2018,
      bio: 'Brinley is here at bedtime and at breakfast. She sends the evening photo updates and reads the anxious ones a story. Really.',
      dog: { name: 'Pepper', breed: 'border collie', spec: 'collie', note: 'Herds the boarders to bed at 9pm.' } },
    { id: 'elva', name: 'Elva Holmquist', role: 'Front desk and scheduling', team: 'desk', days: [1, 2, 3, 4, 5], since: 2015,
      bio: 'Elva answers the phone, keeps the vaccine records and the waitlist, and remembers every dog’s name (and most of the owners’).',
      dog: { name: 'Pretzel', breed: 'dachshund', spec: 'dachshund', note: 'Sleeps under the front desk. Ankle inspector.' } }
  ];

  // Before-and-after grooms on gallery.html. coat: a COATS id (for the filter). groomer: a STAFF id.
  // before/after: options for dogArt() (fluff: coat length, extra: mud, bow, bandana, sparkle…).
  const GALLERY = [
    { id: 'gnocchi', dog: 'Gnocchi', breed: 'Shih tzu', spec: 'shihtzu', coat: 'silky', service: 'Full groom, puppy cut', groomer: 'inara', mins: 105,
      story: 'Six months since his last groom and a fondness for the sandbox. Cut down to an inch all over with a round, short face.',
      before: { fluff: 1.9, extra: ['mud'] }, after: { fluff: 0.5, happy: true, extra: ['sparkle'] } },
    { id: 'wilbur', dog: 'Wilbur', breed: 'Goldendoodle', spec: 'doodle', coat: 'curly', service: 'Full groom, teddy bear face', groomer: 'afton', mins: 165,
      story: 'Matting behind the ears and under the collar, brushed out where we could and clipped short where we couldn’t. Teddy bear face, fluffy tail.',
      before: { fluff: 1.8, extra: ['mud'] }, after: { fluff: 0.75, happy: true, extra: ['bandana', 'sparkle'] } },
    { id: 'dottie', dog: 'Dottie', breed: 'Cocker spaniel', spec: 'cocker', coat: 'silky', service: 'Full groom, field clip', groomer: 'romilly', mins: 130,
      story: 'Burrs from a hike up Waterfall Canyon. A short field clip that keeps the long ears, and a blueberry facial.',
      before: { fluff: 1.7, extra: ['mud'] }, after: { fluff: 0.6, happy: true, extra: ['bow', 'sparkle'] } },
    { id: 'chewie', dog: 'Chewie', breed: 'Siberian husky', spec: 'husky', coat: 'double', service: 'Bath and de-shed treatment', groomer: 'orrin', mins: 120,
      story: 'Spring coat blow. Two rounds of de-shed conditioner and forty minutes under the big dryer took out four grocery bags of undercoat.',
      before: { fluff: 1.8 }, after: { fluff: 0.7, happy: true, extra: ['sparkle'] } },
    { id: 'bonnie', dog: 'Bonnie', breed: 'Yorkshire terrier', spec: 'yorkie', coat: 'silky', service: 'Full groom, long skirt kept', groomer: 'inara', mins: 90,
      story: 'Her owners wanted the long coat kept, so it was a deep condition, a careful comb-out and a trim to just above the floor.',
      before: { fluff: 1.8, extra: ['mud'] }, after: { fluff: 0.9, happy: true, extra: ['sparkle'] } },
    { id: 'hank', dog: 'Hank', breed: 'Golden retriever', spec: 'golden', coat: 'double', service: 'Bath, de-shed and feet tidy', groomer: 'orrin', mins: 115,
      story: 'Back from the Ogden River with half of it in his coat. Bath, de-shed, feathers tidied and the feet trimmed round.',
      before: { fluff: 1.7, extra: ['mud'] }, after: { fluff: 0.8, happy: true, extra: ['bandana', 'sparkle'] } },
    { id: 'tofu', dog: 'Tofu', breed: 'Bichon frise', spec: 'bichon', coat: 'curly', service: 'Full groom, round head', groomer: 'afton', mins: 120,
      story: 'A classic bichon: fluffed and hand-scissored into one round head, with a blueberry facial for the tear stains.',
      before: { fluff: 1.8, extra: ['mud'] }, after: { fluff: 0.9, happy: true, extra: ['bow', 'sparkle'] } },
    { id: 'zeus', dog: 'Zeus', breed: 'Miniature schnauzer', spec: 'schnauzer', coat: 'wire', service: 'Full groom, schnauzer cut', groomer: 'romilly', mins: 100,
      story: 'Short on the back, skirt and leg furnishings kept, eyebrows shaped and the beard combed out (and washed twice).',
      before: { fluff: 1.8, extra: ['mud'] }, after: { fluff: 0.6, happy: true, extra: ['bandana', 'sparkle'] } },
    { id: 'kipper', dog: 'Kipper', breed: 'West Highland terrier', spec: 'westie', coat: 'wire', service: 'Full groom, Westie head', groomer: 'inara', mins: 95,
      story: 'A grubby gray Westie came in, a white one went home. The round Westie head, a nail grind and teeth brushing.',
      before: { fluff: 1.7, extra: ['mud'] }, after: { fluff: 0.6, happy: true, extra: ['sparkle'] } }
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

  // Values from the URL or storage must be the data's own keys, so ?coat=constructor matches nothing.
  const hasOwn = (obj, key) => typeof key === 'string' && Object.prototype.hasOwnProperty.call(obj, key);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : (many || one + 's'));
  const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
  // A small, stable number from a string: "spots left" and booked time slots are worked out from it, so every
  // visitor sees the same numbers for the same day.
  function hash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }

  function toMin(hhmm) { const p = hhmm.split(':'); return +p[0] * 60 + +p[1]; }
  // Minutes after midnight to 12-hour clock times: "7am", "6:30pm", "noon".
  function clock(min) {
    const h = Math.floor(min / 60) % 24, m = min % 60;
    if (h === 12 && !m) return 'noon';
    return (h % 12 || 12) + (m ? ':' + String(m).padStart(2, '0') : '') + (h < 12 ? 'am' : 'pm');
  }
  // A range like "7–9:30am" or "11am–2pm".
  function span(a, b) {
    const x = clock(a), y = clock(b);
    const same = (a < 720) === (b < 720) && x !== 'noon' && y !== 'noon';
    return (same ? x.replace(/am|pm/, '') : x) + '–' + y;
  }
  // "2 hr 30 min", "45 min"
  function duration(mins) {
    const h = Math.floor(mins / 60), m = mins % 60;
    return (h ? h + ' hr' : '') + (h && m ? ' ' : '') + (m ? m + ' min' : '');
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
  const daysBetween = (a, b) => Math.round((dateOfKey(b) - dateOfKey(a)) / 864e5);
  // A real calendar date in YYYY-MM-DD form (rejects 2026-02-30).
  function validKey(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const p = s.split('-');
    return +p[1] >= 1 && +p[1] <= 12 && keyOfDate(dateOfKey(s)) === s;
  }
  const shortDate = (key) => { const d = dateOfKey(key); return DAY[d.getUTCDay()] + ', ' + MONTH[d.getUTCMonth()] + ' ' + d.getUTCDate(); };
  const longDate = (key) => { const d = dateOfKey(key); return DAY_LONG[d.getUTCDay()] + ', ' + MONTH_LONG[d.getUTCMonth()] + ' ' + d.getUTCDate(); };
  const monthDay = (key) => { const d = dateOfKey(key); return MONTH[d.getUTCMonth()] + ' ' + d.getUTCDate(); };
  const fullDate = (key) => monthDay(key) + ', ' + key.slice(0, 4);

  // Wall-clock time in Ogden (TIME_ZONE), whatever the visitor's own time zone is.
  const tzParts = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  function partsAt(date) {
    const o = {};
    tzParts.formatToParts(date).forEach((p) => { o[p.type] = p.value; });
    return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour % 24, min: +o.minute };
  }
  // ?now=2027-03-15T10:30 previews the site at a Mountain date and time (hours, spots, slots, peaks).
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
  const tomorrowish = (key) => key === today.key ? 'today' : key === addDays(today.key, 1) ? 'tomorrow' : longDate(key);

  const nthWeekday = (y, month, dow, n) => { let k = keyOf(y, month, 1); while (weekday(k) !== dow) k = addDays(k, 1); return addDays(k, (n - 1) * 7); };
  const lastWeekday = (y, month, dow) => { let k = addDays(keyOf(month === 12 ? y + 1 : y, month === 12 ? 1 : month + 1, 1), -1); while (weekday(k) !== dow) k = addDays(k, -1); return k; };
  // Easter Sunday (Gregorian), for the Easter weekend boarding peak.
  function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return keyOf(y, month, day);
  }

  // The days daycare and grooming are closed in a year, as { "YYYY-MM-DD": name }. We're open on Saturdays, so a
  // holiday on a Saturday is taken on the Saturday itself; one on a Sunday is taken the Monday after.
  const closedCache = Object.create(null);
  function closedDays(y) {
    if (closedCache[y]) return closedCache[y];
    const out = Object.create(null);
    const on = (id) => CLOSED_HOLIDAYS.indexOf(id) !== -1;
    const put = (k, name) => { out[k] = out[k] ? out[k] + ' and ' + name : name; };
    const fixed = (month, day, name) => {
      const k = keyOf(y, month, day);
      if (weekday(k) === 0) put(addDays(k, 1), name + ' (observed)'); else put(k, name);
    };
    if (on('new-year')) fixed(1, 1, "New Year's Day");
    if (on('memorial')) put(lastWeekday(y, 5, 1), 'Memorial Day');
    if (on('independence')) fixed(7, 4, 'Independence Day');
    if (on('pioneer')) fixed(7, 24, 'Pioneer Day');
    if (on('labor')) put(nthWeekday(y, 9, 1, 1), 'Labor Day');
    if (on('thanksgiving')) put(nthWeekday(y, 11, 4, 4), 'Thanksgiving');
    if (on('christmas')) fixed(12, 25, 'Christmas Day');
    EXTRA_CLOSED.forEach((x) => { if (validKey(x.date) && x.date.slice(0, 4) === String(y)) put(x.date, x.label); });
    closedCache[y] = out;
    return out;
  }
  function closedReason(key) {
    const c = closedDays(+key.slice(0, 4));
    return hasOwn(c, key) ? c[key] : null;
  }
  // An early closing on this date, as { time, name }, or null.
  function earlyClose(key) {
    const md = key.slice(5);
    if (!hasOwn(EARLY_CLOSE, md) || weekday(key) === 0 || closedReason(key)) return null;
    return { time: toMin(EARLY_CLOSE[md][0]), name: EARLY_CLOSE[md][1] };
  }
  // Desk hours for a date: { open, close, kind } in minutes, where kind is 'normal', 'boarding' (Sundays) or
  // 'holiday' (pick-ups only); null when the desk doesn't open at all.
  function hoursOn(key) {
    if (closedReason(key)) return { open: toMin(HOLIDAY_HOURS[0]), close: toMin(HOLIDAY_HOURS[1]), kind: 'holiday' };
    const h = HOURS[weekday(key)];
    if (!h) return null;
    const early = earlyClose(key);
    const close = early ? Math.min(early.time, toMin(h[1])) : toMin(h[1]);
    return { open: toMin(h[0]), close: close, kind: BOARDING_ONLY_DAYS.indexOf(weekday(key)) !== -1 ? 'boarding' : 'normal' };
  }
  // Daycare drop-off window for a date as [startMin, endMin], or null when there's no daycare.
  function dropOffOn(key) {
    const d = DROP_OFF[weekday(key)];
    if (!d || closedReason(key)) return null;
    return [toMin(d[0]), toMin(d[1])];
  }
  function nextDaycareDay(key) { for (let i = 1; i < 30; i++) { const k = addDays(key, i); if (dropOffOn(k)) return k; } return null; }
  function groomOpen(key) { return GROOM_SLOTS[weekday(key)].length > 0 && !closedReason(key); }

  // Holiday peak nights in a year, as { "YYYY-MM-DD": peak id }. A night is named by the date it starts.
  const peakCache = Object.create(null);
  function peakNights(y) {
    if (peakCache[y]) return peakCache[y];
    const out = Object.create(null);
    const put = (k, id, n) => { for (let i = 0; i < n; i++) out[addDays(k, i)] = id; };
    put(keyOf(y, 1, 1), 'winter', 1);                                   // the last night of last year's winter peak
    put(addDays(easter(y), -3), 'easter', 3);                           // Thursday to Saturday nights
    put(addDays(lastWeekday(y, 5, 1), -3), 'memorial', 3);              // Friday to Sunday nights
    put(keyOf(y, 7, 2), 'july4', 3);                                    // July 2, 3 and 4
    put(keyOf(y, 7, 22), 'pioneer', 3);                                 // July 22, 23 and 24
    put(addDays(nthWeekday(y, 9, 1, 1), -3), 'labor', 3);               // Friday to Sunday nights
    put(addDays(nthWeekday(y, 11, 4, 4), -1), 'thanksgiving', 4);       // Wednesday to Saturday nights
    put(keyOf(y, 12, 19), 'winter', 13);                                // December 19 to 31
    peakCache[y] = out;
    return out;
  }
  function peakOn(key) { const p = peakNights(+key.slice(0, 4)); return hasOwn(p, key) ? p[key] : null; }

  // The size group for a weight in lb.
  function sizeOf(lb) { return Object.keys(SIZES).find((s) => lb <= SIZES[s].max); }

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
    const bad = $$('[aria-invalid="true"]', form).filter((el) => !el.disabled && el.offsetParent !== null)[0];
    if (bad) bad.focus();
  }
  // A short reference like SS-7K2Q for requests (no 0/O or 1/I).
  function reference(prefix) {
    const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    let s = '';
    for (let i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return prefix + s;
  }
  const firstName = (name) => name.trim().split(/\s+/)[0];

  /* ------------------------------------------------------------------
   * 3. Dog drawings
   * ------------------------------------------------------------------ */
  // A spec: body [length, height], legs (length), head (radius), snout [length, height], ears, tail, coat,
  // color, marks [[kind, color]...], and optional neck, legW, fluff, nose, ear (ear color), collar, extra.
  // ears: prick | bat | fold | flop | long | rose      tail: otter | saber | whip | stub | plume | curl | pom
  // coat: smooth | fluffy | curly | silky | wire       marks: saddle | bib | points | patch | spots | mask | blaze
  // extra: bandana | bow | ball | tongue | bubbles | mud | sparkle (an array).
  const INK = '#2a1838';
  let dogCount = 0;
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.min(255, Math.round(v * (1 - amt)));
    return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join('');
  }
  const r1 = (n) => Math.round(n * 10) / 10;
  // Shapes as [tag, attrs]; drawn twice (a thick ink outline, then the fill) so overlapping parts merge cleanly.
  function shp(list, fill, stroke) {
    return list.map((s) => {
      const a = s[1];
      let attr = '';
      Object.keys(a).forEach((k) => { attr += ' ' + k + '="' + (typeof a[k] === 'number' ? r1(a[k]) : a[k]) + '"'; });
      if (s[2]) { // a stroked part (a thin tail): width in s[2]
        return '<' + s[0] + attr + ' fill="none" stroke="' + (stroke ? INK : (s[3] || fill)) + '" stroke-width="' + (stroke ? s[2] + 6 : s[2]) + '" stroke-linecap="round"/>';
      }
      return '<' + s[0] + attr + (s[3] && !stroke ? ' fill="' + s[3] + '"' : '') + '/>';
    }).join('');
  }
  function layer(list, fill) {
    if (!list.length) return '';
    return '<g fill="' + INK + '" stroke="' + INK + '" stroke-width="6" stroke-linejoin="round">' + shp(list, fill, true) + '</g>' +
      '<g fill="' + fill + '">' + shp(list, fill, false) + '</g>';
  }
  // A seeded wobble so the same dog is always drawn the same way.
  function wobble(seed) { let s = seed; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

  function dogArt(sp, opt) {
    opt = opt || {};
    const id = 'dg' + (++dogCount);
    const L = sp.body[0], H = sp.body[1], leg = sp.legs, hr = sp.head, sl = sp.snout[0], sh = sp.snout[1];
    const fluff = opt.fluff != null ? opt.fluff : (sp.fluff || 1);
    const base = sp.color;
    const rnd = wobble(L * 7 + H * 13 + hr * 3 + leg);
    const top = -(leg + H);
    const lw = sp.legW || Math.max(8, Math.round(H * 0.3));
    const neck = sp.neck || 0;
    const hx = L / 2 + hr * 0.1, hy = top - hr * 0.35 - neck;
    const scy = hy + hr * 0.32, sx0 = hx + hr * 0.15, sx1 = hx + hr * 0.62 + sl;
    const coat = sp.coat;
    const sil = [], far = [], over = [];

    // Far-side legs (behind, a shade darker)
    const legRect = (x, list, c) => {
      list.push(['rect', { x: x - lw / 2, y: top + H * 0.45, width: lw, height: leg + H * 0.55, rx: lw / 2 }, 0, c]);
      list.push(['ellipse', { cx: x + lw * 0.22, cy: -lw * 0.3, rx: lw * 0.62, ry: lw * 0.4 }, 0, c]);
    };
    const xFront = L / 2 - lw * 1.05, xRear = -L / 2 + lw * 1.0;
    legRect(xFront - lw * 1.1, far); legRect(xRear + lw * 1.1, far);

    // Tail (part of the silhouette, behind the body)
    const tx = -L / 2 + 4, ty = top + 6;
    const t = sp.tail;
    if (t === 'otter') sil.push(['path', { d: 'M' + (tx) + ' ' + (ty - 2) + 'Q' + (tx - 20) + ' ' + (ty + 2) + ' ' + (tx - 28) + ' ' + (ty + 26) + 'L' + (tx - 22) + ' ' + (ty + 28) + 'Q' + (tx - 12) + ' ' + (ty + 14) + ' ' + (tx + 2) + ' ' + (ty + 12) + 'Z' }]);
    else if (t === 'saber') sil.push(['path', { d: 'M' + tx + ' ' + (ty - 2) + 'Q' + (tx - 22) + ' ' + (ty - 4) + ' ' + (tx - 24) + ' ' + (ty - 30) + 'Q' + (tx - 14) + ' ' + (ty - 12) + ' ' + (tx + 2) + ' ' + (ty + 10) + 'Z' }]);
    else if (t === 'whip') sil.push(['path', { d: 'M' + tx + ' ' + ty + 'Q' + (tx - 24) + ' ' + (ty + 2) + ' ' + (tx - 26) + ' ' + (ty - 22) }, 4]);
    else if (t === 'stub') sil.push(['circle', { cx: tx - 2, cy: ty - 1, r: 5 }]);
    else if (t === 'pom') { sil.push(['path', { d: 'M' + tx + ' ' + ty + 'Q' + (tx - 12) + ' ' + (ty - 6) + ' ' + (tx - 14) + ' ' + (ty - 22) }, 4]); sil.push(['circle', { cx: tx - 15, cy: ty - 26, r: 7 + fluff * 2.5 }]); }
    else if (t === 'curl') sil.push(['path', { d: 'M' + (tx + 4) + ' ' + (ty + 4) + 'C' + (tx - 16) + ' ' + (ty - 4) + ' ' + (tx - 6) + ' ' + (ty - 34) + ' ' + (tx + 18) + ' ' + (ty - 20) + 'C' + (tx + 8) + ' ' + (ty - 16) + ' ' + (tx + 4) + ' ' + (ty - 8) + ' ' + (tx + 16) + ' ' + (ty + 2) + 'Z' }]);
    else { // plume
      const f = 1 + (fluff - 1) * 0.5;
      sil.push(['path', { d: 'M' + (tx + 2) + ' ' + (ty - 2) + 'C' + (tx - 22 * f) + ' ' + (ty - 4) + ' ' + (tx - 30 * f) + ' ' + (ty - 30 * f) + ' ' + (tx - 14 * f) + ' ' + (ty - 40 * f) + 'C' + (tx - 18) + ' ' + (ty - 22) + ' ' + (tx - 8) + ' ' + (ty - 6) + ' ' + (tx + 4) + ' ' + (ty + 14) + 'Z' }]);
      for (let i = 0; i < 4; i++) sil.push(['circle', { cx: tx - 8 * f - i * 4 * f, cy: ty - 4 - i * 9 * f, r: 4 * f }]);
    }

    // Body
    if (coat === 'curly') {
      sil.push(['rect', { x: -L / 2 + 2, y: top + 2, width: L - 4, height: H - 4, rx: H * 0.4 }]);
      const r = H * 0.27 * (0.85 + fluff * 0.2);
      for (let x = -L / 2 + r * 0.8; x <= L / 2 - r * 0.6; x += r * 1.1) {
        sil.push(['circle', { cx: x, cy: top + r * 0.9, r: r }]);
        sil.push(['circle', { cx: x + r * 0.5, cy: top + H - r * 0.9, r: r }]);
      }
    } else {
      sil.push(['rect', { x: -L / 2, y: top, width: L, height: H, rx: H * 0.48 }]);
      sil.push(['ellipse', { cx: -L / 2 + H * 0.45, cy: top + H * 0.55, rx: H * 0.45, ry: H * 0.5 }]);
    }
    if (coat === 'fluffy') {
      const r = H * 0.16 * fluff, n = Math.max(4, Math.round(L / (r * 1.5)));
      for (let i = 0; i <= n; i++) {
        const x = -L / 2 + H * 0.3 + (L - H * 0.5) * i / n;
        sil.push(['circle', { cx: x, cy: top + 3 + (rnd() - 0.5) * 2, r: r * (0.8 + rnd() * 0.4) }]);
        sil.push(['circle', { cx: x, cy: top + H - 2, r: r * (0.9 + rnd() * 0.5) }]);
      }
      // chest ruff
      for (let i = 0; i < 4; i++) sil.push(['circle', { cx: L / 2 - 2 + i * 2, cy: top + H * 0.15 + i * H * 0.25, r: r * 1.25 }]);
    }
    if (coat === 'silky') {
      const drop = Math.min(leg * (0.55 + fluff * 0.3), leg - 2);
      let d = 'M' + (-L / 2) + ' ' + (top + H * 0.45) + 'L' + (L / 2) + ' ' + (top + H * 0.45) + 'L' + (L / 2 + 2) + ' ' + (top + H + drop);
      const n = 6;
      for (let i = 0; i < n; i++) {
        const x0 = L / 2 + 2 - (L + 4) * i / n, x1 = L / 2 + 2 - (L + 4) * (i + 1) / n;
        d += 'Q' + ((x0 + x1) / 2) + ' ' + (top + H + drop + 6 + rnd() * 4 * fluff) + ' ' + x1 + ' ' + (top + H + drop - 2 * fluff);
      }
      sil.push(['path', { d: d + 'Z' }]);
    }
    // Neck
    sil.push(['path', { d: 'M' + (L / 2 - H * 0.75) + ' ' + (top + H * 0.6) + 'L' + (L / 2 - H * 0.55) + ' ' + (top + 1) + 'L' + (hx - hr * 0.7) + ' ' + (hy + hr * 0.1) + 'L' + (hx + hr * 0.45) + ' ' + (hy + hr * 0.55) + 'L' + (L / 2 + 4) + ' ' + (top + H * 0.7) + 'Z' }]);

    // Near legs
    if (coat === 'curly') {
      [xRear, xFront].forEach((x) => {
        const r = lw * 0.62 * (0.9 + fluff * 0.15);
        for (let y = top + H * 0.6; y < -r; y += r * 1.2) sil.push(['circle', { cx: x, cy: y, r: r }]);
        sil.push(['ellipse', { cx: x + 2, cy: -r * 0.8, rx: r * 1.15, ry: r * 0.95 }]);
      });
    } else {
      legRect(xRear, sil); legRect(xFront, sil);
      if (coat === 'wire' || coat === 'fluffy') {
        // furnishings: a ragged fringe on the legs
        [xRear, xFront].forEach((x) => {
          const w = lw * (coat === 'wire' ? 0.85 : 0.75) * (0.8 + fluff * 0.25);
          sil.push(['path', { d: 'M' + (x - w) + ' ' + (top + H * 0.7) + 'L' + (x + w) + ' ' + (top + H * 0.7) + 'L' + (x + w * 0.9) + ' ' + (-leg * 0.35) + 'L' + (x + w * 0.4) + ' ' + (-leg * 0.22) + 'L' + x + ' ' + (-leg * 0.34) + 'L' + (x - w * 0.5) + ' ' + (-leg * 0.2) + 'L' + (x - w * 0.95) + ' ' + (-leg * 0.36) + 'Z' }]);
        });
      }
    }

    // Head and snout
    if (coat === 'curly') {
      const r = hr * 0.42 * (0.85 + fluff * 0.2);
      sil.push(['circle', { cx: hx, cy: hy, r: hr * 0.95 }]);
      for (let a = 0; a < 6; a++) {
        const ang = Math.PI * (1.05 + a * 0.16);
        sil.push(['circle', { cx: hx + Math.cos(ang) * hr * 0.8, cy: hy + Math.sin(ang) * hr * 0.8, r: r }]);
      }
    } else sil.push(['circle', { cx: hx, cy: hy, r: hr }]);
    sil.push(['rect', { x: sx0, y: scy - sh / 2, width: sx1 - sx0, height: sh, rx: sh * 0.46 }]);
    if (coat === 'wire') {
      const b = sh * (0.9 + fluff * 0.4);
      sil.push(['path', { d: 'M' + (sx0 + 2) + ' ' + scy + 'L' + (sx1) + ' ' + (scy + 1) + 'L' + (sx1 - 3) + ' ' + (scy + b) + 'L' + (sx1 - (sx1 - sx0) * 0.35) + ' ' + (scy + b * 0.8) + 'L' + (sx1 - (sx1 - sx0) * 0.6) + ' ' + (scy + b * 1.05) + 'L' + (sx0 + 4) + ' ' + (scy + b * 0.7) + 'Z' }]);
    }

    // Ears that stand up are part of the silhouette
    const e = sp.ears, earC = sp.ear || (sp.marks && sp.marks.length && sp.marks[0][0] === 'saddle' ? sp.marks[0][1] : base);
    if (e === 'prick' || e === 'bat') {
      const k = e === 'bat' ? 1.08 : 0.92;
      sil.push(['path', { d: 'M' + (hx - hr * 0.62) + ' ' + (hy - hr * 0.35) + 'Q' + (hx - hr * 0.6 * k) + ' ' + (hy - hr * 1.4 * k) + ' ' + (hx - hr * 0.3) + ' ' + (hy - hr * 1.62 * k) + 'Q' + (hx + hr * 0.1) + ' ' + (hy - hr * 1.2) + ' ' + (hx + hr * 0.12) + ' ' + (hy - hr * 0.75) + 'Z' }, 0, earC]);
    } else if (e === 'fold') {
      sil.push(['path', { d: 'M' + (hx - hr * 0.55) + ' ' + (hy - hr * 0.55) + 'Q' + (hx - hr * 0.3) + ' ' + (hy - hr * 1.35) + ' ' + (hx + hr * 0.05) + ' ' + (hy - hr * 1.25) + 'Q' + (hx + hr * 0.5) + ' ' + (hy - hr * 1.0) + ' ' + (hx + hr * 0.4) + ' ' + (hy - hr * 0.6) + 'Z' }, 0, earC]);
    } else if (e === 'rose') {
      sil.push(['path', { d: 'M' + (hx - hr * 0.7) + ' ' + (hy - hr * 0.4) + 'Q' + (hx - hr * 0.9) + ' ' + (hy - hr * 1.2) + ' ' + (hx - hr * 0.15) + ' ' + (hy - hr * 1.05) + 'Q' + (hx - hr * 0.5) + ' ' + (hy - hr * 0.8) + ' ' + (hx - hr * 0.2) + ' ' + (hy - hr * 0.55) + 'Z' }, 0, earC]);
    }

    // Floppy ears hang over the head: drawn after it with their own outline
    if (e === 'flop' || e === 'long') {
      const len = e === 'long' ? hr * (1.55 + (fluff - 1) * 0.3) : hr * 0.95;
      const w = e === 'long' ? hr * 0.62 : hr * 0.5;
      const ex = hx - hr * 0.3, ey = hy - hr * 0.7;
      const list = [['path', { d: 'M' + (ex + w * 0.5) + ' ' + ey + 'C' + (ex - w * 1.1) + ' ' + (ey - 2) + ' ' + (ex - w * 1.2) + ' ' + (ey + len) + ' ' + (ex - w * 0.4) + ' ' + (ey + len + 2) + 'C' + (ex + w * 0.3) + ' ' + (ey + len + 2) + ' ' + (ex + w * 0.7) + ' ' + (ey + len * 0.5) + ' ' + (ex + w * 0.5) + ' ' + ey + 'Z' }]];
      if (coat === 'curly' || coat === 'silky' || (e === 'long' && coat === 'fluffy')) {
        for (let i = 0; i < 3; i++) list.push(['circle', { cx: ex - w * 0.6 + i * w * 0.45, cy: ey + len - 1 + (i % 2) * 3, r: w * 0.32 * (0.8 + fluff * 0.25) }]);
      }
      over.push(list);
    }

    // Markings, clipped to the near-side silhouette
    const marks = [];
    (sp.marks || []).forEach((m) => {
      const k = m[0], c = m[1];
      if (k === 'saddle') marks.push('<ellipse cx="' + r1(-L * 0.08) + '" cy="' + r1(top + H * 0.12) + '" rx="' + r1(L * 0.42) + '" ry="' + r1(H * 0.55) + '" fill="' + c + '"/>');
      if (k === 'bib') marks.push('<ellipse cx="' + r1(L / 2 + 2) + '" cy="' + r1(top + H * 0.72) + '" rx="' + r1(H * 0.42) + '" ry="' + r1(H * 0.62) + '" fill="' + c + '"/><rect x="' + r1(sx0 + 2) + '" y="' + r1(scy) + '" width="' + r1(sx1 - sx0) + '" height="' + r1(sh) + '" fill="' + c + '"/>');
      if (k === 'mask') marks.push('<ellipse cx="' + r1((sx0 + sx1) / 2 + 2) + '" cy="' + r1(scy - sh * 0.2) + '" rx="' + r1((sx1 - sx0) / 2 + hr * 0.25) + '" ry="' + r1(sh * 0.85) + '" fill="' + c + '"/>');
      if (k === 'points') {
        marks.push('<rect x="' + r1(-L) + '" y="' + r1(-leg * 0.6) + '" width="' + r1(L * 2) + '" height="' + r1(leg) + '" fill="' + c + '"/>');
        marks.push('<rect x="' + r1(sx0 + 2) + '" y="' + r1(scy) + '" width="' + r1(sx1 - sx0) + '" height="' + r1(sh) + '" fill="' + c + '"/>');
        marks.push('<ellipse cx="' + r1(hx + hr * 0.2) + '" cy="' + r1(hy - hr * 0.42) + '" rx="' + r1(hr * 0.22) + '" ry="' + r1(hr * 0.12) + '" fill="' + c + '"/>');
        marks.push('<ellipse cx="' + r1(L / 2 - 4) + '" cy="' + r1(top + H * 0.5) + '" rx="' + r1(H * 0.3) + '" ry="' + r1(H * 0.38) + '" fill="' + c + '"/>');
      }
      if (k === 'patch') {
        marks.push('<circle cx="' + r1(hx + hr * 0.3) + '" cy="' + r1(hy - hr * 0.15) + '" r="' + r1(hr * 0.42) + '" fill="' + c + '"/>');
        marks.push('<ellipse cx="' + r1(-L * 0.12) + '" cy="' + r1(top + H * 0.35) + '" rx="' + r1(L * 0.18) + '" ry="' + r1(H * 0.38) + '" fill="' + c + '"/>');
      }
      if (k === 'spots') {
        const sr = wobble(L + H);
        for (let i = 0; i < 7; i++) marks.push('<circle cx="' + r1(-L / 2 + H * 0.4 + sr() * (L - H * 0.6)) + '" cy="' + r1(top + 4 + sr() * (H - 6)) + '" r="' + r1(2 + sr() * H * 0.12) + '" fill="' + c + '"/>');
      }
      if (k === 'blaze') {
        marks.push('<path d="M' + r1(hx + hr * 0.02) + ' ' + r1(hy - hr) + 'L' + r1(hx + hr * 0.18) + ' ' + r1(hy - hr) + 'L' + r1(hx + hr * 0.4) + ' ' + r1(scy) + 'L' + r1(hx - hr * 0.1) + ' ' + r1(scy) + 'Z" fill="' + c + '"/>');
        marks.push('<rect x="' + r1(sx0) + '" y="' + r1(scy - sh / 2) + '" width="' + r1(sx1 - sx0 + 4) + '" height="' + r1(sh + 4) + '" fill="' + c + '"/>');
        marks.push('<ellipse cx="' + r1(L / 2 + 2) + '" cy="' + r1(top + H * 0.72) + '" rx="' + r1(H * 0.4) + '" ry="' + r1(H * 0.6) + '" fill="' + c + '"/>');
        marks.push('<rect x="' + r1(-L) + '" y="' + r1(-leg * 0.28) + '" width="' + r1(L * 2) + '" height="' + r1(leg) + '" fill="' + c + '"/>');
      }
    });

    // Details: eyes, nose, mouth, brows
    const ex = hx + hr * 0.34, ey = hy - hr * 0.1, er = Math.max(2.6, hr * 0.13);
    let face = '';
    if (opt.happy) face += '<path d="M' + r1(ex - er * 1.3) + ' ' + r1(ey + er * 0.4) + 'Q' + r1(ex) + ' ' + r1(ey - er * 1.6) + ' ' + r1(ex + er * 1.3) + ' ' + r1(ey + er * 0.4) + '" fill="none" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/>';
    else face += '<circle cx="' + r1(ex) + '" cy="' + r1(ey) + '" r="' + r1(er) + '" fill="' + INK + '"/><circle cx="' + r1(ex + er * 0.35) + '" cy="' + r1(ey - er * 0.35) + '" r="' + r1(er * 0.38) + '" fill="#fff"/>';
    if (coat === 'wire' || sp.brows) face += '<path d="M' + r1(ex - er * 2.2) + ' ' + r1(ey - er * 2) + 'L' + r1(ex + er * 2.6) + ' ' + r1(ey - er * 2.4) + 'L' + r1(ex + er * 1.2) + ' ' + r1(ey - er * 1.3) + 'Z" fill="' + (sp.browColor || shade(base, -0.1)) + '" stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round"/>';
    const nr = Math.max(3.4, sh * 0.24);
    face += '<path d="M' + r1(sx1 - 4) + ' ' + r1(scy + sh * 0.12) + 'Q' + r1(sx1 - (sx1 - sx0) * 0.45) + ' ' + r1(scy + sh * 0.42) + ' ' + r1(sx0 + (sx1 - sx0) * 0.25) + ' ' + r1(scy + sh * 0.18) + '" fill="none" stroke="' + INK + '" stroke-width="2" stroke-linecap="round"/>';
    if ((sp.extra || []).indexOf('tongue') !== -1 || opt.tongue) face += '<path d="M' + r1(sx1 - (sx1 - sx0) * 0.55) + ' ' + r1(scy + sh * 0.34) + 'q2 ' + r1(sh * 0.55) + ' 6 0" fill="#f07a98" stroke="' + INK + '" stroke-width="1.6"/>';
    face += '<ellipse cx="' + r1(sx1 - nr * 0.55) + '" cy="' + r1(scy - sh * 0.3) + '" rx="' + r1(nr) + '" ry="' + r1(nr * 0.78) + '" fill="' + (sp.nose || INK) + '" stroke="' + INK + '" stroke-width="1.5"/>';

    // Accessories
    const extra = (sp.extra || []).concat(opt.extra || []);
    let acc = '';
    const cx0 = hx - hr * 0.55, cy0 = hy + hr * 0.72, cx1 = hx + hr * 0.35, cy1 = hy + hr * 1.0;
    if (sp.collar) acc += '<path d="M' + r1(cx0) + ' ' + r1(cy0) + 'Q' + r1((cx0 + cx1) / 2) + ' ' + r1(cy1 + 6) + ' ' + r1(cx1) + ' ' + r1(cy1) + '" fill="none" stroke="' + INK + '" stroke-width="8" stroke-linecap="round"/><path d="M' + r1(cx0) + ' ' + r1(cy0) + 'Q' + r1((cx0 + cx1) / 2) + ' ' + r1(cy1 + 6) + ' ' + r1(cx1) + ' ' + r1(cy1) + '" fill="none" stroke="' + sp.collar + '" stroke-width="4.5" stroke-linecap="round"/><circle cx="' + r1((cx0 + cx1) / 2) + '" cy="' + r1(cy1 + 8) + '" r="3.6" fill="#ffd166" stroke="' + INK + '" stroke-width="1.6"/>';
    if (extra.indexOf('bandana') !== -1) acc += '<path d="M' + r1(cx0 - 2) + ' ' + r1(cy0 - 1) + 'Q' + r1((cx0 + cx1) / 2) + ' ' + r1(cy1 + 6) + ' ' + r1(cx1 + 3) + ' ' + r1(cy1 - 2) + 'L' + r1((cx0 + cx1) / 2 + 4) + ' ' + r1(cy1 + hr * 0.75) + 'Z" fill="' + (sp.bandana || '#6c7ee1') + '" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/><circle cx="' + r1((cx0 + cx1) / 2 - 2) + '" cy="' + r1(cy1 + 4) + '" r="1.6" fill="#fff"/><circle cx="' + r1((cx0 + cx1) / 2 + 5) + '" cy="' + r1(cy1 + 10) + '" r="1.6" fill="#fff"/>';
    if (extra.indexOf('bow') !== -1) { const bx = hx - hr * 0.15, by = hy - hr * 0.95; acc += '<path d="M' + r1(bx) + ' ' + r1(by) + 'l-9 -6v12Zm0 0l9 -6v12Z" fill="#ff8fab" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/><circle cx="' + r1(bx) + '" cy="' + r1(by) + '" r="2.6" fill="#ff8fab" stroke="' + INK + '" stroke-width="1.6"/>'; }
    if (extra.indexOf('ball') !== -1) acc += '<circle cx="' + r1(sx1 + 12) + '" cy="-8" r="8" fill="#c6e05a" stroke="' + INK + '" stroke-width="2.4"/><path d="M' + r1(sx1 + 5) + ' -11q7 4 14 0" fill="none" stroke="#fff" stroke-width="1.8"/>';
    let fx = '';
    const fr = wobble(hr * 11 + L);
    if (extra.indexOf('sparkle') !== -1) for (let i = 0; i < 4; i++) {
      const x = -L / 2 + fr() * (L + hr * 2), y = top - hr - fr() * 18, s = 4 + fr() * 4;
      fx += '<path d="M' + r1(x) + ' ' + r1(y - s) + 'Q' + r1(x) + ' ' + r1(y) + ' ' + r1(x + s) + ' ' + r1(y) + 'Q' + r1(x) + ' ' + r1(y) + ' ' + r1(x) + ' ' + r1(y + s) + 'Q' + r1(x) + ' ' + r1(y) + ' ' + r1(x - s) + ' ' + r1(y) + 'Q' + r1(x) + ' ' + r1(y) + ' ' + r1(x) + ' ' + r1(y - s) + 'Z" fill="#ffd166" stroke="' + INK + '" stroke-width="1.4" stroke-linejoin="round"/>';
    }
    if (extra.indexOf('bubbles') !== -1) for (let i = 0; i < 6; i++) {
      fx += '<circle cx="' + r1(-L / 2 + fr() * L) + '" cy="' + r1(top - 4 - fr() * 26) + '" r="' + r1(3 + fr() * 6) + '" fill="#e3e7fb" fill-opacity=".8" stroke="#6c7ee1" stroke-width="1.8"/>';
    }
    if (extra.indexOf('mud') !== -1) for (let i = 0; i < 7; i++) {
      marks.push('<circle cx="' + r1(-L / 2 + fr() * L) + '" cy="' + r1(top + H * 0.5 + fr() * (leg + H * 0.5)) + '" r="' + r1(1.6 + fr() * 3) + '" fill="#8a6a4f"/>');
    }

    // Center the drawing in a 200 × 160 box, standing on y = 150
    const tailX = { otter: 30, saber: 26, whip: 30, stub: 8, pom: 24, curl: 4, plume: 30 }[t] || 20;
    const minX = -L / 2 - tailX, maxX = Math.max(sx1 + (extra.indexOf('ball') !== -1 ? 22 : 4), L / 2 + 8);
    const minY = Math.min(top - hr * 1.7 - neck * 0.2, hy - hr * 1.7);
    const span = Math.max(maxX - minX, (0 - minY) * 1.18);
    // opt.scale draws at a fixed size (so a Chihuahua stays smaller than a Newfoundland); otherwise fit the box.
    const scale = opt.scale || Math.min(1.25, 176 / span);
    const ox = 100 - (minX + maxX) / 2 * scale;
    const farFill = shade(base, 0.22);
    const clip = '<clipPath id="' + id + '-c">' + shp(sil.filter((s) => !s[2]), base, false).replace(/ fill="[^"]*"/g, '') + '</clipPath>';
    return '<defs>' + clip + '</defs><g transform="translate(' + r1(ox) + ' 150) scale(' + r1(scale * 100) / 100 + ')">' +
      '<ellipse cx="' + r1((minX + maxX) / 2) + '" cy="1" rx="' + r1((maxX - minX) * 0.46) + '" ry="5" fill="' + INK + '" fill-opacity=".12"/>' +
      layer(far, farFill) + layer(sil, base) +
      '<g clip-path="url(#' + id + '-c)">' + marks.join('') + '</g>' +
      over.map((list) => layer(list, earC === base ? shade(base, 0.12) : earC)).join('') +
      face + acc + fx + '</g>';
  }
  // Breed specs for dogArt(). Colors are plain hex so the drawings look the same in every stack.
  const DOGS = {
    yorkie: { body: [44, 24], legs: 16, head: 15, snout: [8, 9], ears: 'prick', tail: 'stub', coat: 'silky', color: '#7d7590', marks: [['points', '#d9a15e']], ear: '#d9a15e', extra: ['bow'] },
    shihtzu: { body: [50, 26], legs: 14, head: 17, snout: [5, 10], ears: 'long', tail: 'plume', coat: 'silky', color: '#fffaf2', marks: [['patch', '#e2b36a']], ear: '#e2b36a', extra: ['bow'] },
    maltese: { body: [44, 24], legs: 14, head: 16, snout: [7, 9], ears: 'long', tail: 'plume', coat: 'silky', color: '#fffaf2' },
    bichon: { body: [48, 28], legs: 20, head: 18, snout: [8, 10], ears: 'long', tail: 'plume', coat: 'curly', color: '#fffaf2' },
    poodle: { body: [60, 32], legs: 40, head: 18, snout: [16, 10], ears: 'long', tail: 'pom', coat: 'curly', color: '#3a3140', neck: 8, nose: '#3a3140' },
    doodle: { body: [74, 40], legs: 34, head: 22, snout: [14, 14], ears: 'long', tail: 'plume', coat: 'curly', color: '#e8b46a' },
    cocker: { body: [60, 34], legs: 26, head: 19, snout: [12, 13], ears: 'long', tail: 'stub', coat: 'fluffy', color: '#cf8f4f', fluff: 0.9 },
    golden: { body: [86, 42], legs: 36, head: 23, snout: [20, 15], ears: 'flop', tail: 'plume', coat: 'fluffy', color: '#e3ad57', fluff: 0.8 },
    newfie: { body: [98, 52], legs: 34, head: 28, snout: [16, 18], ears: 'flop', tail: 'plume', coat: 'fluffy', color: '#3a3140', nose: '#1d1226' },
    pyrenees: { body: [96, 50], legs: 38, head: 27, snout: [18, 17], ears: 'flop', tail: 'plume', coat: 'fluffy', color: '#fffaf2', ear: '#f1e3c8' },
    lab: { body: [86, 40], legs: 36, head: 22, snout: [20, 16], ears: 'flop', tail: 'otter', coat: 'smooth', color: '#f0cf8e', ear: '#e3b970' },
    chocolab: { body: [86, 40], legs: 36, head: 22, snout: [20, 16], ears: 'flop', tail: 'otter', coat: 'smooth', color: '#7b4a32', nose: '#3d2418' },
    beagle: { body: [62, 32], legs: 24, head: 18, snout: [14, 13], ears: 'flop', tail: 'saber', coat: 'smooth', color: '#d9a15e', marks: [['saddle', '#3a3140'], ['blaze', '#fffaf2']], ear: '#b87a3a' },
    dachshund: { body: [72, 24], legs: 10, head: 16, snout: [17, 10], ears: 'flop', tail: 'whip', coat: 'smooth', color: '#c46a3c', ear: '#a3552e' },
    corgi: { body: [72, 32], legs: 12, head: 19, snout: [13, 12], ears: 'prick', tail: 'stub', coat: 'fluffy', color: '#d9813f', marks: [['blaze', '#fffaf2']], fluff: 0.6 },
    husky: { body: [80, 40], legs: 34, head: 22, snout: [16, 14], ears: 'prick', tail: 'curl', coat: 'fluffy', color: '#8f8aa3', marks: [['bib', '#fffaf2'], ['mask', '#fffaf2']], fluff: 0.7, nose: '#2a1838' },
    shepherd: { body: [88, 40], legs: 36, head: 22, snout: [22, 14], ears: 'prick', tail: 'plume', coat: 'fluffy', color: '#c98a4b', marks: [['saddle', '#3a3140']], fluff: 0.5, ear: '#3a3140' },
    collie: { body: [72, 34], legs: 32, head: 19, snout: [16, 12], ears: 'fold', tail: 'plume', coat: 'fluffy', color: '#3a3140', marks: [['blaze', '#fffaf2']], fluff: 0.7 },
    frenchie: { body: [50, 30], legs: 14, head: 19, snout: [5, 13], ears: 'bat', tail: 'stub', coat: 'smooth', color: '#e2bd8a', marks: [['mask', '#5b4a52']] },
    pom: { body: [40, 28], legs: 10, head: 17, snout: [6, 8], ears: 'prick', tail: 'curl', coat: 'fluffy', color: '#e9944a', fluff: 1.5 },
    chihuahua: { body: [38, 22], legs: 18, head: 16, snout: [7, 8], ears: 'bat', tail: 'whip', coat: 'smooth', color: '#e9c48f', marks: [['bib', '#fffaf2']] },
    schnauzer: { body: [66, 32], legs: 30, head: 19, snout: [18, 13], ears: 'fold', tail: 'stub', coat: 'wire', color: '#8f8aa3', browColor: '#e6e3ee' },
    westie: { body: [54, 30], legs: 16, head: 18, snout: [10, 11], ears: 'prick', tail: 'saber', coat: 'wire', color: '#fffaf2', browColor: '#fffaf2' },
    rottie: { body: [88, 44], legs: 36, head: 24, snout: [16, 16], ears: 'flop', tail: 'stub', coat: 'smooth', color: '#3a3140', marks: [['points', '#b5562e']] },
    basset: { body: [84, 32], legs: 12, head: 22, snout: [20, 15], ears: 'long', tail: 'saber', coat: 'smooth', color: '#d9a15e', marks: [['saddle', '#3a3140'], ['blaze', '#fffaf2']], ear: '#b87a3a' },
    boxer: { body: [80, 38], legs: 42, head: 21, snout: [9, 16], ears: 'fold', tail: 'stub', coat: 'smooth', color: '#d49a5c', marks: [['bib', '#fffaf2'], ['mask', '#4a3a42']] },
    bernese: { body: [94, 48], legs: 34, head: 26, snout: [16, 16], ears: 'flop', tail: 'plume', coat: 'fluffy', color: '#3a3140', marks: [['points', '#b5562e'], ['blaze', '#fffaf2']], fluff: 0.8 },
    pittie: { body: [78, 40], legs: 32, head: 22, snout: [16, 16], ears: 'rose', tail: 'whip', coat: 'smooth', color: '#8e8aa3', marks: [['bib', '#fffaf2']] },
    heeler: { body: [72, 36], legs: 32, head: 20, snout: [16, 13], ears: 'prick', tail: 'saber', coat: 'smooth', color: '#8d9bb8', marks: [['patch', '#3a3140'], ['spots', '#5f6b86']] },
    aussie: { body: [76, 38], legs: 32, head: 20, snout: [16, 13], ears: 'fold', tail: 'stub', coat: 'fluffy', color: '#a8aec4', marks: [['spots', '#3a3140'], ['blaze', '#fffaf2']], fluff: 0.8 }
  };

  // <span data-dog="corgi"> gets the drawing. data-label: what a screen reader hears (decorative without one);
  // data-scale: a fixed size, so small dogs stay small; data-fluff, data-extra="ball,bandana", data-happy.
  function drawDog(el, spec, opt) {
    const label = el.getAttribute('data-label');
    el.innerHTML = '<svg viewBox="0 0 200 160" class="block h-auto w-full"' + (label ? ' role="img" aria-label="' + esc(label) + '"' : ' aria-hidden="true" focusable="false"') + '>' + dogArt(spec, opt) + '</svg>';
  }
  function drawDogs(root) {
    $$('[data-dog]', root).forEach((el) => {
      const id = el.getAttribute('data-dog');
      if (!hasOwn(DOGS, id)) return;
      const opt = {};
      if (el.hasAttribute('data-scale')) opt.scale = +el.getAttribute('data-scale') || undefined;
      if (el.hasAttribute('data-fluff')) opt.fluff = +el.getAttribute('data-fluff') || undefined;
      if (el.hasAttribute('data-extra')) opt.extra = el.getAttribute('data-extra').split(',');
      if (el.hasAttribute('data-happy')) opt.happy = true;
      drawDog(el, DOGS[id], opt);
    });
  }
  drawDogs(document);

  /* ------------------------------------------------------------------
   * 4. Header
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
   * 5. Reveal — everything above the fold edge is revealed on scroll too,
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
   * 6. Open now — [data-status] badges, today at daycare, the hours table and coming closures
   * ------------------------------------------------------------------ */
  // When the desk next opens after `from` (a date key and minutes), as text: "at 7am today", "Monday at 7am".
  function nextOpening(fromKey, fromMins) {
    for (let i = 0; i < 21; i++) {
      const k = addDays(fromKey, i), h = hoursOn(k);
      if (!h) continue;
      if (i === 0 && fromMins >= h.open) continue;
      if (i === 0) return 'at ' + clock(h.open) + ' today';
      return (i === 1 ? 'tomorrow' : DAY_LONG[weekday(k)]) + ' at ' + clock(h.open);
    }
    return 'soon';
  }
  function deskStatus() {
    const h = hoursOn(today.key);
    if (h && today.mins >= h.open && today.mins < h.close) {
      if (h.kind === 'holiday') return { open: true, text: 'Closed for ' + closedReason(today.key) + ' · boarding pick-ups until ' + clock(h.close) };
      if (h.kind === 'boarding') return { open: true, text: 'Open until ' + clock(h.close) + ' for boarding pick-ups' };
      return { open: true, text: 'Open now until ' + clock(h.close) };
    }
    const reason = closedReason(today.key);
    return { open: false, text: (reason ? 'Closed for ' + reason : 'Closed now') + ' · opens ' + nextOpening(today.key, today.mins) };
  }
  (function () {
    const s = deskStatus();
    $$('[data-status]').forEach((el) => {
      el.setAttribute('data-state', s.open ? 'open' : 'closed');
      const t = $('[data-status-text]', el);
      if (t) t.textContent = s.text;
    });
    // Hours table: today's row marked.
    $$('[data-hours-day]').forEach((row) => {
      if (+row.getAttribute('data-hours-day') === today.day) {
        row.classList.add('bg-butter-soft');
        const tag = $('[data-today-tag]', row);
        if (tag) tag.hidden = false;
      }
    });
    // Coming closures and early closings: the next five from today.
    const list = $('[data-closures]');
    if (list) {
      const items = [];
      for (let i = 0; i < 400 && items.length < 5; i++) {
        const k = addDays(today.key, i), why = closedReason(k), early = earlyClose(k);
        if (!why && !early) continue;
        const what = why ? esc(why) : esc(early.name);
        const when = why ? 'Closed · boarding pick-ups ' + span(toMin(HOLIDAY_HOURS[0]), toMin(HOLIDAY_HOURS[1])) : 'Closing at ' + clock(early.time);
        items.push('<li class="flex items-start justify-between gap-4 border-b-2 border-dashed border-line py-3 last:border-0"><span><span class="block font-bold">' + what + '</span><span class="block text-sm text-ink-soft">' + when + '</span></span><span class="pill shrink-0">' + esc(shortDate(k)) + (k.slice(0, 4) !== today.key.slice(0, 4) ? ', ' + k.slice(0, 4) : '') + '</span></li>');
      }
      list.innerHTML = items.join('');
    }
    $$('[data-holiday-hours]').forEach((el) => { el.textContent = span(toMin(HOLIDAY_HOURS[0]), toMin(HOLIDAY_HOURS[1])); });
  })();

  // Spots left in a play group on a date, from the group's size and how busy that weekday usually is.
  function spotsLeft(key, group) {
    const cap = PLAY_GROUPS[group].cap;
    const booked = Math.floor(cap * DAY_LOAD[weekday(key)]) + (hash(key + group) % 3) - 1;
    return Math.max(1, Math.min(cap, cap - booked));
  }
  function spotsTotal(key) { return Object.keys(PLAY_GROUPS).reduce((n, g) => n + spotsLeft(key, g), 0); }

  // Today at daycare: open or closed now, the drop-off window, and spots left (today, or the next daycare day
  // once today's drop-off has closed).
  function daycareToday() {
    const k = today.key, m = today.mins, d = dropOffOn(k), h = hoursOn(k);
    const nextDay = nextDaycareDay(k);
    const windowText = (key) => { const w = dropOffOn(key); return span(w[0], w[1]); };
    const nextText = nextDay ? 'Next drop-off: ' + tomorrowish(nextDay) + ', ' + windowText(nextDay) : '';
    if (d) {
      const pick = 'pick-up by ' + clock(h.close);
      if (m < d[0]) return { state: 'before', open: false, title: 'Opens at ' + clock(d[0]) + ' today', sub: 'Drop-off ' + span(d[0], d[1]) + ', ' + pick + '.', day: k };
      if (m < d[1]) return { state: 'dropoff', open: true, title: 'Open now · drop-off until ' + clock(d[1]), sub: 'Pick-up by ' + clock(h.close) + ' today.', day: k };
      if (m < h.close) return { state: 'open', open: true, title: 'Open until ' + clock(h.close), sub: 'Drop-off has closed for today. ' + nextText + '.', day: nextDay };
      return { state: 'after', open: false, title: 'Closed for the night', sub: nextText + '.', day: nextDay };
    }
    const reason = closedReason(k);
    const extra = h && h.kind !== 'normal' && m < h.close ? ' Boarding pick-ups ' + span(h.open, h.close) + '.' : '';
    return { state: 'closed', open: false, title: reason ? 'Closed today for ' + reason : 'No daycare on ' + DAY_LONG[weekday(k)] + 's', sub: nextText + '.' + extra, day: nextDay };
  }
  (function () {
    const boxes = $$('[data-daycare-today]');
    if (!boxes.length) return;
    const s = daycareToday();
    boxes.forEach((box) => {
      box.setAttribute('data-state', s.open ? 'open' : 'closed');
      $$('[data-dc-title]', box).forEach((el) => { el.textContent = s.title; });
      $$('[data-dc-sub]', box).forEach((el) => { el.textContent = s.sub; });
      if (!s.day) return;
      $$('[data-dc-when]', box).forEach((el) => { el.textContent = s.day === today.key ? 'Spots left today' : 'Spots left ' + (s.day === addDays(today.key, 1) ? 'tomorrow' : 'on ' + longDate(s.day)); });
      $$('[data-dc-total]', box).forEach((el) => { el.textContent = plural(spotsTotal(s.day), 'spot'); });
      const list = $('[data-dc-groups]', box);
      if (list) {
        list.innerHTML = Object.keys(PLAY_GROUPS).map((g) => {
          const left = spotsLeft(s.day, g), cap = PLAY_GROUPS[g].cap;
          return '<li><div class="flex items-baseline justify-between gap-3 text-sm"><span class="font-bold">' + esc(PLAY_GROUPS[g].name) + '</span><span class="text-ink-soft">' + plural(left, 'spot') + ' left of ' + cap + '</span></div>' +
            '<div class="bar mt-1" aria-hidden="true"><span style="width:' + Math.round(left / cap * 100) + '%"></span></div></li>';
        }).join('');
      }
    });
  })();

  /* ------------------------------------------------------------------
   * 7. Grooming — price tables, [data-price] / [data-from] prices and the estimator
   * ------------------------------------------------------------------ */
  const addonPrice = (id, size) => { const p = ADDONS[id].price; return typeof p === 'number' ? p : p[size]; };
  const addonMins = (id, size) => { const p = ADDONS[id].mins; return typeof p === 'number' ? p : p[size]; };
  const addonOk = (id, coat) => hasOwn(ADDONS, id) && (ADDONS[id].notFor || []).indexOf(coat) === -1;
  // A groom's price and time: { lines: [{ label, amount }], total, mins }.
  function groomQuote(service, size, coat, adds) {
    const s = GROOM_SERVICES[service];
    const lines = [{ label: s.name + ', ' + SIZES[size].name.toLowerCase() + ' dog', amount: s.price[size] }];
    let mins = s.mins[size];
    if (!s.noCoat) {
      const c = COATS[coat];
      if (c.extra[size]) lines.push({ label: c.name + ' coat', amount: c.extra[size] });
      mins += c.mins[size];
    }
    adds.filter((a) => addonOk(a, coat)).forEach((a) => {
      lines.push({ label: ADDONS[a].name, amount: addonPrice(a, size) });
      mins += addonMins(a, size);
    });
    return { lines: lines, total: lines.reduce((n, l) => n + l.amount, 0), mins: mins };
  }
  const linesHtml = (lines) => lines.map((l) => '<li class="flex items-baseline justify-between gap-4 py-1.5"><span>' + esc(l.label) + '</span><span class="font-bold tabular-nums">' + (l.amount < 0 ? '−' + money(-l.amount) : money(l.amount)) + '</span></li>').join('');

  (function () {
    // "From" prices and single prices anywhere on the site: data-from="groom", data-price="groom:large".
    $$('[data-from]').forEach((el) => {
      const id = el.getAttribute('data-from');
      if (hasOwn(GROOM_SERVICES, id)) el.textContent = money(Math.min.apply(null, Object.keys(SIZES).map((s) => GROOM_SERVICES[id].price[s])));
      else if (hasOwn(PACKAGES, id)) el.textContent = money(PACKAGES[id].price);
      else if (id === 'boarding') el.textContent = money(Math.min.apply(null, Object.keys(ROOMS).map((r) => ROOMS[r].rate)));
    });
    $$('[data-price]').forEach((el) => {
      const p = el.getAttribute('data-price').split(':');
      if (hasOwn(GROOM_SERVICES, p[0]) && hasOwn(SIZES, p[1])) el.textContent = money(GROOM_SERVICES[p[0]].price[p[1]]);
    });
    $$('[data-addon-price]').forEach((el) => {
      const id = el.getAttribute('data-addon-price');
      if (!hasOwn(ADDONS, id)) return;
      const p = ADDONS[id].price;
      el.textContent = typeof p === 'number' ? money(p) : money(p.small) + '–' + money(p.giant);
    });
    const table = $('[data-price-table]');
    if (table) {
      table.innerHTML = Object.keys(SIZES).map((s) => '<tr class="border-t-2 border-dashed border-line"><th scope="row" class="py-3 pr-4 text-left"><span class="block font-display text-xl font-normal">' + esc(SIZES[s].name) + '</span><span class="block text-sm font-normal text-ink-soft">' + esc(SIZES[s].range) + '</span></th>' +
        Object.keys(GROOM_SERVICES).map((g) => '<td class="px-3 py-3 text-right font-bold tabular-nums">' + money(GROOM_SERVICES[g].price[s]) + '</td>').join('') + '</tr>').join('');
    }
    const coats = $('[data-coat-table]');
    if (coats) {
      coats.innerHTML = Object.keys(COATS).map((c) => '<tr class="border-t-2 border-dashed border-line"><th scope="row" class="py-3 pr-2 text-left sm:pr-4"><span class="block font-display text-lg font-normal sm:text-xl">' + esc(COATS[c].name) + '</span><span class="block text-sm font-normal text-ink-soft">' + esc(COATS[c].examples) + '</span></th>' +
        Object.keys(SIZES).map((s) => '<td class="px-1.5 py-3 text-right font-bold tabular-nums sm:px-3">' + (COATS[c].extra[s] ? '+' + money(COATS[c].extra[s]) : '<span class="font-normal text-ink-soft">—</span>') + '</td>').join('') + '</tr>').join('');
    }
  })();

  (function () {
    const form = $('[data-estimator]');
    if (!form) return;
    const checked = (name) => { const el = $('input[name="' + name + '"]:checked', form); return el ? el.value : ''; };
    const set = (name, v) => $$('input[name="' + name + '"]', form).forEach((r) => { r.checked = r.value === v; });
    // Start from the URL (?size=large&coat=double&service=bath&add=nails,deshed), then the last estimate, then defaults.
    const saved = store.get(STORE_ESTIMATE);
    const from = (k, map) => hasOwn(map, params.get(k)) ? params.get(k) : (saved && hasOwn(map, saved[k]) ? saved[k] : ESTIMATE_DEFAULT[k]);
    set('size', from('size', SIZES)); set('coat', from('coat', COATS)); set('service', from('service', GROOM_SERVICES));
    const addList = params.has('add') ? (params.get('add') || '').split(',') : (saved && Array.isArray(saved.add) ? saved.add : ESTIMATE_DEFAULT.add);
    $$('input[name="add"]', form).forEach((c) => { c.checked = addList.indexOf(c.value) !== -1; });
    const pic = $('[data-est-dog]');

    function render(save) {
      const size = checked('size'), coat = checked('coat'), service = checked('service');
      if (!hasOwn(SIZES, size) || !hasOwn(COATS, coat) || !hasOwn(GROOM_SERVICES, service)) return;
      // A coat that doesn't take an add-on (curly coats don't shed) switches it off.
      $$('input[name="add"]', form).forEach((c) => {
        const off = !addonOk(c.value, coat);
        if (off) c.checked = false;
        c.disabled = off;
      });
      $$('[data-addon-note]', form).forEach((el) => { el.hidden = addonOk(el.getAttribute('data-addon-note'), coat); });
      $$('[data-coat-fieldset]', form).forEach((el) => { el.toggleAttribute('data-muted', !!GROOM_SERVICES[service].noCoat); });
      $$('[data-puppy-note]', form).forEach((el) => { el.hidden = !GROOM_SERVICES[service].noCoat; });
      const adds = $$('input[name="add"]:checked', form).map((c) => c.value);
      const q = groomQuote(service, size, coat, adds);
      $$('[data-est-total]').forEach((el) => { el.textContent = money(q.total); });
      $$('[data-est-time]').forEach((el) => { el.textContent = duration(q.mins); });
      $$('[data-est-lines]').forEach((el) => { el.innerHTML = linesHtml(q.lines); });
      $$('[data-est-summary]').forEach((el) => { el.textContent = GROOM_SERVICES[service].name + ' for a ' + SIZES[size].name.toLowerCase() + ', ' + COATS[coat].name.toLowerCase() + '-coated dog'; });
      if (pic) {
        const look = DOG_LOOK[coat][size];
        pic.setAttribute('data-label', 'A ' + SIZES[size].name.toLowerCase() + ' dog with a ' + COATS[coat].name.toLowerCase() + ' coat, freshly groomed');
        drawDog(pic, DOGS[look], { happy: true, extra: ['sparkle', 'bandana'], scale: { small: 1.1, medium: 0.95, large: 0.8, giant: 0.72 }[size] });
      }
      const q2 = 'size=' + size + '&coat=' + coat + '&service=' + service + (adds.length ? '&add=' + adds.join(',') : '');
      $$('[data-est-book]').forEach((a) => { a.href = 'book.html?service=' + service + '&coat=' + coat + (adds.length ? '&add=' + adds.join(',') : ''); });
      if (save) {
        store.set(STORE_ESTIMATE, { size: size, coat: coat, service: service, add: adds });
        try { window.history.replaceState(null, '', '?' + q2 + window.location.hash); } catch (e) { /* file:// in some browsers */ }
      }
    }
    form.addEventListener('change', () => render(true));
    form.addEventListener('submit', (e) => e.preventDefault());
    render(false);
    afterRestore(() => render(false));
  })();

  /* ------------------------------------------------------------------
   * 8. Daycare — packages, the package finder, play groups and the play group finder
   * ------------------------------------------------------------------ */
  (function () {
    const box = $('[data-packages]');
    if (box) {
      box.innerHTML = Object.keys(PACKAGES).map((id) => {
        const p = PACKAGES[id];
        return '<li class="reveal card flex flex-col overflow-hidden"><div class="border-b-2 border-ink bg-peri-soft px-3 pt-2 sm:px-4"><span data-dog="' + p.dog + '"></span></div><div class="flex flex-1 flex-col p-4 sm:p-5"><h3 class="font-display text-xl leading-tight sm:text-2xl">' + esc(p.name) + '</h3><p class="mt-1 flex-1 text-ink-soft">' + esc(p.note) + '</p><p class="mt-4 flex flex-wrap items-center gap-2"><span class="dog-tag">' + money(p.price) + '</span>' + (p.perDay && p.price !== p.perDay ? '<span class="text-sm font-bold text-ink-soft">' + money(p.perDay) + ' a day</span>' : '') + '</p></div></li>';
      }).join('');
      drawDogs(box);
      watchReveal($$('.reveal', box));
    }
    $$('[data-sibling-off]').forEach((el) => { el.textContent = Math.round(SIBLING_DISCOUNT * 100) + '%'; });

    const finder = $('[data-pack-finder]');
    if (finder) {
      const days = finder.elements.days, two = finder.elements.second;
      const render = () => {
        const n = Math.min(26, Math.max(1, Math.round(+days.value) || 8));
        const k = two.checked ? 2 - SIBLING_DISCOUNT : 1;
        const opts = ['day', 'punch10', 'punch20', 'monthly'].map((id) => ({ id: id, cost: (PACKAGES[id].perDay ? PACKAGES[id].perDay * n : PACKAGES[id].price) * k }));
        const best = opts.reduce((a, b) => (b.cost < a.cost ? b : a));
        $$('[data-pack-days]', finder).forEach((el) => { el.textContent = plural(n, 'day'); });
        $('[data-pack-result]', finder).innerHTML = '<span class="block text-sm font-bold uppercase tracking-[0.12em] text-ink-soft">Best value</span><span class="block font-display text-3xl leading-tight">' + esc(PACKAGES[best.id].name) + '</span><span class="block text-lg"><strong>' + money(best.cost) + '</strong> a month' + (two.checked ? ' for both dogs' : '') + ', ' + money(best.cost / n / (two.checked ? 2 : 1)) + ' a dog a day</span>';
        $('[data-pack-compare]', finder).innerHTML = opts.map((o) => '<li class="flex items-baseline justify-between gap-4 py-1.5' + (o.id === best.id ? ' font-bold' : '') + '"><span>' + esc(PACKAGES[o.id].name) + '</span><span class="tabular-nums">' + money(o.cost) + '</span></li>').join('');
      };
      finder.addEventListener('input', render);
      finder.addEventListener('submit', (e) => e.preventDefault());
      render();
      // The browser can put back a value the script never chose; start from the markup, as on a fresh load.
      afterRestore(() => { finder.reset(); render(); });
    }

    const groups = $('[data-groups]');
    const spotDay = dropOffOn(today.key) && today.mins < dropOffOn(today.key)[1] ? today.key : nextDaycareDay(today.key);
    const spotWhen = spotDay === today.key ? 'today' : spotDay === addDays(today.key, 1) ? 'tomorrow' : 'on ' + DAY_LONG[weekday(spotDay)];
    if (groups) {
      groups.innerHTML = Object.keys(PLAY_GROUPS).map((id) => {
        const g = PLAY_GROUPS[id];
        return '<li id="group-' + id + '" class="reveal card flex flex-col overflow-hidden"><div class="grid grid-cols-2 border-b-2 border-ink bg-butter-soft px-2 pt-2">' + g.dogs.map((d) => '<span data-dog="' + d + '" data-scale="' + (id === 'pocket' ? 1.15 : id === 'bigyard' ? 0.82 : 0.95) + '"></span>').join('') + '</div><div class="flex flex-1 flex-col p-5"><h3 class="font-display text-2xl leading-tight">' + esc(g.name) + '</h3><p class="mt-1 font-bold">' + esc(g.who) + '</p><p class="mt-1 flex-1 text-ink-soft">' + esc(g.yard) + '</p><p class="mt-4"><span class="pill">' + plural(spotsLeft(spotDay, id), 'spot') + ' left ' + spotWhen + '</span></p></div></li>';
      }).join('');
      drawDogs(groups);
      watchReveal($$('.reveal', groups));
    }

    const gf = $('[data-group-finder]');
    if (gf) {
      const out = $('[data-group-result]', gf);
      const pick = () => {
        const lb = +gf.elements.weight.value, age = gf.elements.age.value, energy = ($('input[name="energy"]:checked', gf) || {}).value;
        if (!(lb >= 2 && lb <= 250)) { out.innerHTML = '<span class="text-ink-soft">Enter a weight between 2 and 250 lb.</span>'; return; }
        let id = lb < 25 ? 'pocket' : lb <= 55 ? 'midway' : 'bigyard';
        let why = 'by size';
        if (age === 'puppy') { id = 'puppy'; why = 'puppies under 6 months start here'; }
        else if (age === 'senior' || energy === 'mellow') { id = 'mellow'; why = age === 'senior' ? 'dogs over 8 get the quiet room' : 'for dogs who like a slower day'; }
        else if (energy === 'rowdy') why = 'by size, with lots of chase games';
        const g = PLAY_GROUPS[id];
        out.innerHTML = '<span class="block text-sm font-bold uppercase tracking-[0.12em] text-ink-soft">Likely group</span><a class="block font-display text-3xl leading-tight text-berry underline decoration-2 underline-offset-4" href="#group-' + id + '">' + esc(g.name) + '</a><span class="block">' + esc(g.who) + ' (' + esc(why) + '). ' + plural(spotsLeft(spotDay, id), 'spot') + ' left ' + spotWhen + '.</span><span class="mt-1 block text-sm text-ink-soft">Sione confirms the group at the temperament evaluation.</span>';
      };
      gf.addEventListener('input', pick);
      gf.addEventListener('change', pick);
      gf.addEventListener('submit', (e) => e.preventDefault());
      pick();
      afterRestore(() => { gf.reset(); pick(); });
    }
  })();

  /* ------------------------------------------------------------------
   * 9. Boarding — rooms, the night calculator and the coming holiday peaks
   * ------------------------------------------------------------------ */
  // A boarding stay's price: nights from inKey; dogs 1–3; room a ROOMS id; play: daycare play each day.
  function boardingQuote(inKey, nights, dogs, room, play) {
    const r = ROOMS[room];
    const nightly = r.flat ? r.rate : r.rate + (dogs - 1) * EXTRA_DOG;
    const lines = [{ label: plural(nights, 'night') + ' in a ' + r.name.toLowerCase() + (r.flat ? '' : dogs > 1 ? ' (' + dogs + ' dogs)' : ''), amount: nightly * nights }];
    const peaks = Object.create(null), order = [];
    for (let i = 0; i < nights; i++) {
      const p = peakOn(addDays(inKey, i));
      if (!p) continue;
      if (!peaks[p]) { peaks[p] = 0; order.push(p); }
      peaks[p]++;
    }
    const peakCount = order.reduce((n, p) => n + peaks[p], 0);
    if (peakCount) lines.push({ label: 'Holiday peak, ' + plural(peakCount, 'night') + ' × ' + money(PEAK_FEE), amount: peakCount * PEAK_FEE });
    if (play) lines.push({ label: 'Daycare play, ' + plural(dogs, 'dog') + ' × ' + plural(nights, 'day'), amount: dogs * nights * PLAY_RATE });
    const short = order.filter((p) => nights < PEAKS[p].min);
    return { lines: lines, total: lines.reduce((n, l) => n + l.amount, 0), peaks: order.map((p) => ({ id: p, nights: peaks[p] })), short: short };
  }
  // Pick-up (or drop-off) times on a date, as text.
  function deskWindow(key) {
    const h = hoursOn(key);
    if (!h) return 'by arrangement';
    return span(h.open, h.close) + (h.kind === 'holiday' ? ' (holiday hours)' : '');
  }
  function defaultStay() {
    let k = addDays(today.key, BOARD_LEAD);
    while (weekday(k) !== 5) k = addDays(k, 1);
    return k;
  }

  (function () {
    const rooms = $('[data-rooms]');
    if (rooms) {
      rooms.innerHTML = Object.keys(ROOMS).map((id) => {
        const r = ROOMS[id];
        return '<li class="reveal card flex flex-col overflow-hidden"><div class="border-b-2 border-ink bg-peri-soft px-4 pt-2"><span class="mx-auto block max-w-60 md:max-w-none" data-dog="' + r.dog + '" data-happy data-scale="' + (id === 'cozy' ? 1.05 : 0.85) + '"></span></div><div class="flex flex-1 flex-col p-5"><h3 class="font-display text-2xl leading-tight">' + esc(r.name) + '</h3><p class="mt-1 flex-1 text-ink-soft">' + esc(r.note) + '</p><p class="mt-4 flex flex-wrap items-center gap-2"><span class="dog-tag">' + money(r.rate) + '</span><span class="text-sm font-bold text-ink-soft">a night' + (r.flat ? ', up to ' + MAX_DOGS + ' dogs' : ', +' + money(EXTRA_DOG) + ' for each extra dog') + '</span></p></div></li>';
      }).join('');
      drawDogs(rooms);
      watchReveal($$('.reveal', rooms));
    }
    $$('[data-peak-fee]').forEach((el) => { el.textContent = money(PEAK_FEE); });
    $$('[data-play-rate]').forEach((el) => { el.textContent = money(PLAY_RATE); });

    // The next five holiday peaks, each with its first and last night.
    const list = $('[data-peaks]');
    if (list) {
      const items = [];
      let cur = null;
      // A peak that's under way is listed from its first night.
      let start = today.key;
      while (peakOn(start) && peakOn(addDays(start, -1)) === peakOn(start)) start = addDays(start, -1);
      for (let i = 0; i < 420 && items.length < 6; i++) {
        const k = addDays(start, i), p = peakOn(k);
        if (cur && p === cur.id && k === addDays(cur.last, 1)) { cur.last = k; continue; }
        if (cur) { items.push(cur); cur = null; }
        if (p) cur = { id: p, first: k, last: k };
      }
      if (cur && items.length < 6) items.push(cur);
      list.innerHTML = items.slice(0, 5).map((x) => {
        const n = daysBetween(x.first, x.last) + 1;
        return '<li class="flex items-start justify-between gap-4 border-b-2 border-dashed border-line py-3 last:border-0"><span><span class="block font-bold">' + esc(PEAKS[x.id].name) + '</span><span class="block text-sm text-ink-soft">' + plural(n, 'night') + ' from ' + esc(shortDate(x.first)) + (PEAKS[x.id].min > 1 ? ' · ' + PEAKS[x.id].min + '-night minimum' : '') + '</span></span><span class="pill pill-butter shrink-0">' + esc(monthDay(x.first)) + (x.first !== x.last ? '–' + esc(x.first.slice(5, 7) === x.last.slice(5, 7) ? String(+x.last.slice(8)) : monthDay(x.last)) : '') + (x.last.slice(0, 4) !== today.key.slice(0, 4) ? ', ' + x.last.slice(0, 4) : '') + '</span></li>';
      }).join('');
    }

    const form = $('[data-boarding]');
    if (!form) return;
    const f = form.elements;
    const maxKey = addDays(today.key, 365);
    f.checkin.min = today.key; f.checkin.max = maxKey;
    f.checkout.min = addDays(today.key, 1); f.checkout.max = addDays(maxKey, MAX_NIGHTS);
    // ?in=2027-07-02&nights=3&dogs=2&room=suite&play=1 (or &out=YYYY-MM-DD)
    const pin = params.get('in');
    const inKey = validKey(pin) && pin >= today.key && pin <= maxKey ? pin : defaultStay();
    const pn = Math.round(+params.get('nights'));
    const pout = params.get('out');
    const outKey = validKey(pout) && pout > inKey && daysBetween(inKey, pout) <= MAX_NIGHTS ? pout : addDays(inKey, pn >= 1 && pn <= MAX_NIGHTS ? pn : BOARD_NIGHTS);
    const pd = Math.round(+params.get('dogs'));
    const proom = params.get('room');
    function preset() {
      f.checkin.value = inKey; f.checkout.value = outKey;
      if (pd >= 1 && pd <= MAX_DOGS) f.dogs.value = String(pd);
      if (hasOwn(ROOMS, proom)) $$('input[name="room"]', form).forEach((r) => { r.checked = r.value === proom; });
      if (params.get('play') === '1') f.play.checked = true;
    }
    preset();
    const errEl = $('[data-board-error]', form);

    function render() {
      const a = f.checkin.value, b = f.checkout.value;
      const room = ($('input[name="room"]:checked', form) || {}).value;
      const dogs = Math.min(MAX_DOGS, Math.max(1, +f.dogs.value || 1));
      let err = '';
      if (!validKey(a) || a < today.key) err = 'Choose a check-in date from today on.';
      else if (!validKey(b) || b <= a) err = 'Check-out has to be after check-in.';
      else if (daysBetween(a, b) > MAX_NIGHTS) err = 'For stays over ' + MAX_NIGHTS + ' nights, call us at ' + BUSINESS.phone + '.';
      else if (!hasOwn(ROOMS, room)) err = 'Choose a room.';
      const out = $('[data-board-out]');
      if (err) {
        errEl.textContent = err;
        out.hidden = true;
        return;
      }
      errEl.textContent = '';
      out.hidden = false;
      const nights = daysBetween(a, b);
      const q = boardingQuote(a, nights, dogs, room, f.play.checked);
      $$('[data-board-nights]').forEach((el) => { el.textContent = plural(nights, 'night') + ', ' + shortDate(a) + ' to ' + shortDate(b); });
      $$('[data-board-lines]').forEach((el) => { el.innerHTML = linesHtml(q.lines); });
      $$('[data-board-total]').forEach((el) => { el.textContent = money(q.total); });
      $$('[data-board-peaks]').forEach((el) => {
        el.hidden = !q.peaks.length;
        el.innerHTML = q.peaks.map((p) => esc(PEAKS[p.id].name) + ': ' + plural(p.nights, 'peak night')).join(' · ');
      });
      $$('[data-board-short]').forEach((el) => {
        el.hidden = !q.short.length;
        el.textContent = q.short.length ? q.short.map((p) => PEAKS[p].name + ' stays are ' + PEAKS[p].min + ' nights or more').join('. ') + '. Add a night or two to book these dates.' : '';
      });
      $$('[data-board-dropoff]').forEach((el) => { el.textContent = shortDate(a) + ', ' + deskWindow(a); });
      $$('[data-board-pickup]').forEach((el) => { el.textContent = shortDate(b) + ', ' + deskWindow(b); });
      $$('[data-board-book]').forEach((link) => {
        link.href = 'book.html?service=boarding&in=' + a + '&nights=' + nights + '&room=' + room + (f.play.checked ? '&play=1' : '');
        link.classList.toggle('pointer-events-none', q.short.length > 0);
        link.classList.toggle('opacity-50', q.short.length > 0);
        if (q.short.length) link.setAttribute('aria-disabled', 'true'); else link.removeAttribute('aria-disabled');
      });
    }
    f.checkin.addEventListener('change', () => {
      // Moving check-in past check-out keeps the same number of nights.
      if (validKey(f.checkin.value) && validKey(f.checkout.value) && f.checkout.value <= f.checkin.value) f.checkout.value = addDays(f.checkin.value, BOARD_NIGHTS);
    });
    form.addEventListener('input', render);
    form.addEventListener('change', render);
    form.addEventListener('submit', (e) => e.preventDefault());
    render();
    afterRestore(() => { form.reset(); preset(); render(); });
  })();

  /* ------------------------------------------------------------------
   * 10. Booking — [data-booking]: service → dog → day and time → review, with a saved draft and My dogs
   * ------------------------------------------------------------------ */
  // Vaccine status for an expiry date against the day a visit ends: 'none' | 'expired' | 'soon' | 'ok'.
  function vaxStatus(exp, onKey) {
    if (!validKey(exp)) return 'none';
    if (exp < onKey) return 'expired';
    return daysBetween(onKey, exp) <= VAX_WARN_DAYS ? 'soon' : 'ok';
  }
  function vaxText(exp, onKey, which) {
    const s = vaxStatus(exp, onKey);
    if (s === 'none') return 'No date yet';
    if (s === 'expired') return 'Expired ' + fullDate(exp);
    if (s === 'soon') return 'Runs out ' + fullDate(exp) + ', soon after ' + which;
    return 'Current until ' + fullDate(exp);
  }

  // The saved My dogs list, validated on read: [{ id, name, breed, weight, coat, rabies, dhpp, bordetella }].
  function readDogs() {
    const raw = store.get(STORE_DOGS);
    if (!Array.isArray(raw)) return [];
    const out = [];
    raw.forEach((d) => {
      if (!d || typeof d !== 'object' || out.length >= MAX_SAVED_DOGS) return;
      if (typeof d.id !== 'string' || !/^[a-z0-9-]{1,40}$/.test(d.id) || out.some((x) => x.id === d.id)) return;
      if (typeof d.name !== 'string' || !d.name.trim() || !hasOwn(COATS, d.coat)) return;
      const w = Math.round(Number(d.weight));
      if (!(w >= 2 && w <= 250)) return;
      const dog = { id: d.id, name: d.name.trim().slice(0, 40), breed: typeof d.breed === 'string' ? d.breed.trim().slice(0, 60) : '', weight: w, coat: d.coat };
      Object.keys(VACCINES).forEach((v) => { dog[v] = validKey(d[v]) ? d[v] : ''; });
      out.push(dog);
    });
    return out;
  }
  const dogLook = (dog) => DOGS[DOG_LOOK[dog.coat][sizeOf(dog.weight)]];

  (function () {
    const form = $('[data-booking]');
    if (!form) return;
    const steps = $$('[data-step]', form);
    const tabs = $$('[data-step-tab]');
    const live = $('[data-dogs-live]');
    let step = 1;
    let dogs = readDogs();

    const val = (name) => { const el = form.elements[name]; return el && typeof el.value === 'string' ? el.value.trim() : ''; };
    const checked = (name) => { const el = $('input[name="' + name + '"]:checked', form); return el ? el.value : ''; };
    const pick = (name, v) => $$('input[name="' + name + '"]', form).forEach((r) => { r.checked = r.value === v; });
    const kind = () => { const s = checked('service'); return hasOwn(BOOK_SERVICES, s) ? BOOK_SERVICES[s].kind : ''; };
    function fields() {
      const f = {
        service: checked('service'), evaluated: checked('evaluated'), dogpick: checked('dogpick'),
        add: $$('input[name="add"]:checked', form).map((c) => c.value).filter((v) => hasOwn(ADDONS, v)),
        name: val('name'), breed: val('breed'), weight: val('weight'), coat: val('coat'), savedog: form.elements.savedog.checked,
        date: checked('date'), time: checked('time'), nights: val('nights'), room: checked('room'), play: form.elements.play.checked,
        owner: val('owner'), phone: val('phone'), email: val('email'), notes: val('notes')
      };
      Object.keys(VACCINES).forEach((v) => { f[v] = val(v); });
      return f;
    }
    const weightOf = (f) => { const w = Math.round(Number(f.weight)); return w >= 2 && w <= 250 ? w : 0; };
    const nightsOf = (f) => { const n = Math.round(Number(f.nights)); return n >= 1 && n <= MAX_NIGHTS ? n : 0; };
    // The last day of the visit (check-out for boarding): vaccines must be current through it.
    const visitEnd = (f) => (kind() === 'boarding' && validKey(f.date) && nightsOf(f) ? addDays(f.date, nightsOf(f)) : f.date);

    /* --- Step 3: the days and times on offer, worked out from the hours and today --- */
    function timesFor(key, f) {
      const k = kind(), dow = weekday(key);
      const lead = key === today.key ? today.mins + BOOK_LEAD_MIN : -1;
      if (k === 'groom') {
        if (!groomOpen(key)) return [];
        const size = sizeOf(weightOf(f) || 30);
        const long = size === 'giant' || (size === 'large' && f.service === 'groom');
        const early = earlyClose(key);
        return GROOM_SLOTS[dow].map((t, i) => {
          const m = toMin(t);
          let why = '';
          if (m < lead) why = 'Too soon';
          else if (early && m > early.time - 120) why = 'Closing early';
          else if (hash(key + 'T' + t) % 4 === 0) why = 'Booked';
          else if (long && i >= LONG_SLOTS) why = 'Too late for a long groom';
          return { value: t, label: clock(m), why: why };
        });
      }
      if (k === 'eval') {
        if (closedReason(key)) return [];
        const early = earlyClose(key);
        return EVAL_SLOTS[dow].map((t) => {
          const m = toMin(t);
          const why = m < lead ? 'Too soon' : early && m > early.time - 90 ? 'Closing early' : hash(key + 'E' + t) % 4 === 0 ? 'Booked' : '';
          return { value: t, label: clock(m), why: why };
        });
      }
      if (k === 'daycare') {
        const d = dropOffOn(key);
        if (!d) return [];
        const out = [];
        for (let m = d[0]; m < d[1]; m += 30) out.push({ value: String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'), label: span(m, m + 30), why: m < lead ? 'Too soon' : '' });
        return out;
      }
      if (k === 'boarding') {
        const h = hoursOn(key);
        if (!h) return [];
        return Object.keys(BOARD_WINDOWS).map((w) => {
          const a = Math.max(toMin(BOARD_WINDOWS[w][0]), h.open), b = Math.min(toMin(BOARD_WINDOWS[w][1]), h.close);
          if (b - a < 30) return null;
          return { value: w, label: (w === 'morning' ? 'Morning ' : 'Evening ') + span(a, b), why: b <= lead ? 'Too soon' : '' };
        }).filter(Boolean);
      }
      return [];
    }
    function daysOffered(f) {
      const out = [];
      for (let i = 0; i < BOOK_DAYS; i++) {
        const k = addDays(today.key, i);
        const open = timesFor(k, f).filter((t) => !t.why).length;
        if (open) out.push({ key: k, open: open });
      }
      return out;
    }
    const dateBox = $('[data-date-options]', form), timeBox = $('[data-time-options]', form);
    function renderDates(keep) {
      const f = fields();
      const days = daysOffered(f);
      const k = kind();
      const group = k === 'daycare' && weightOf(f) ? (weightOf(f) < 25 ? 'pocket' : weightOf(f) <= 55 ? 'midway' : 'bigyard') : '';
      dateBox.innerHTML = days.map((d) => {
        const sub = k === 'daycare' && group ? plural(spotsLeft(d.key, group), 'spot') + ' left' : k === 'boarding' ? (peakOn(d.key) ? 'Holiday peak' : DAY_LONG[weekday(d.key)]) : plural(d.open, 'time');
        return '<label class="slot flex-col !items-start !justify-start rounded-2xl px-3 py-2"><input type="radio" class="sr-only" name="date" value="' + d.key + '"' + (keep === d.key ? ' checked' : '') + '><span class="font-display text-lg leading-tight">' + (d.key === today.key ? 'Today' : d.key === addDays(today.key, 1) ? 'Tomorrow' : esc(DAY[weekday(d.key)])) + '</span><span class="text-sm">' + esc(monthDay(d.key)) + '</span><span class="text-xs font-normal text-ink-soft">' + esc(sub) + '</span></label>';
      }).join('');
      $$('[data-date-label]', form).forEach((el) => { el.textContent = k === 'boarding' ? 'Check-in day' : k === 'daycare' ? 'Daycare day' : 'Day'; });
      $$('[data-time-label]', form).forEach((el) => { el.textContent = k === 'boarding' ? 'Check-in time' : k === 'daycare' ? 'Drop-off time' : 'Start time'; });
      $$('[data-boarding-only]', form).forEach((el) => { el.hidden = k !== 'boarding'; });
      $$('[data-group-note]', form).forEach((el) => { el.hidden = !(k === 'daycare' && group); el.textContent = group ? 'Spots shown are for the ' + PLAY_GROUPS[group].name + ', the group for a dog of ' + weightOf(f) + ' lb.' : ''; });
      renderTimes(f.time);
    }
    function renderTimes(keep) {
      const f = fields();
      if (!validKey(f.date)) { timeBox.innerHTML = '<p class="col-span-full text-ink-soft">Choose a day first.</p>'; return; }
      const times = timesFor(f.date, f);
      timeBox.innerHTML = times.map((t) => '<label class="slot"><input type="radio" class="sr-only" name="time" value="' + t.value + '"' + (t.why ? ' disabled' : keep === t.value ? ' checked' : '') + '><span>' + esc(t.label) + (t.why ? '<span class="block text-xs">' + esc(t.why) + '</span>' : '') + '</span></label>').join('');
      $$('[data-long-note]', form).forEach((el) => { el.hidden = !times.some((t) => t.why === 'Too late for a long groom'); });
    }

    /* --- Vaccine badges in step 2 and the check against the visit in step 3 --- */
    function renderVax() {
      const f = fields();
      const on = validKey(visitEnd(f)) ? visitEnd(f) : today.key;
      const which = on === today.key ? 'today' : 'this visit';
      Object.keys(VACCINES).forEach((v) => {
        $$('[data-vax-status="' + v + '"]', form).forEach((el) => { el.setAttribute('data-vax', vaxStatus(f[v], on)); el.textContent = vaxText(f[v], on, which); });
      });
      const warn = $('[data-vax-visit]', form);
      if (warn) {
        const bad = Object.keys(VACCINES).filter((v) => validKey(f[v]) && validKey(f.date) && vaxStatus(f[v], visitEnd(f)) === 'expired');
        warn.hidden = !bad.length;
        warn.textContent = bad.length ? bad.map((v) => VACCINES[v].name).join(' and ') + (bad.length === 1 ? ' runs' : ' run') + ' out before this visit ends (' + fullDate(visitEnd(f)) + '). Pick an earlier day, or go back to step 2 and enter the new date from your vet.' : '';
      }
    }

    /* --- Summary (sidebar and step 4) --- */
    function priceOf(f) {
      const k = kind();
      if (k === 'groom') {
        const w = weightOf(f);
        if (!w || !hasOwn(COATS, f.coat)) return { text: 'From ' + money(Math.min.apply(null, Object.keys(SIZES).map((s) => GROOM_SERVICES[f.service].price[s]))), lines: [] };
        const q = groomQuote(f.service, sizeOf(w), f.coat, f.add);
        return { text: money(q.total), lines: q.lines, mins: q.mins };
      }
      if (k === 'daycare') return { text: money(PACKAGES[BOOK_SERVICES[f.service].pkg].price), lines: [] };
      if (k === 'boarding') {
        if (!validKey(f.date) || !nightsOf(f) || !hasOwn(ROOMS, f.room)) return { text: 'From ' + money(ROOMS.cozy.rate) + ' a night', lines: [] };
        const q = boardingQuote(f.date, nightsOf(f), 1, f.room, f.play);
        return { text: money(q.total), lines: q.lines, short: q.short };
      }
      if (k === 'eval') return { text: 'Free', lines: [] };
      return { text: '—', lines: [] };
    }
    function whenText(f) {
      if (!validKey(f.date)) return '';
      const k = kind();
      const t = f.time ? timesFor(f.date, f).find((x) => x.value === f.time) : null;
      if (k === 'boarding') return 'Check in ' + longDate(f.date) + (t ? ', ' + t.label.toLowerCase() : '') + (nightsOf(f) ? ' · pick up ' + longDate(addDays(f.date, nightsOf(f))) + ', ' + deskWindow(addDays(f.date, nightsOf(f))) : '');
      return longDate(f.date) + (t ? (k === 'daycare' ? ', drop-off ' : ' at ') + t.label : '');
    }
    function summary() {
      const f = fields();
      const set = (sel, html) => $$(sel).forEach((el) => { el.innerHTML = html; });
      const none = '<span class="text-lilac">Not chosen yet</span>';
      set('[data-sum-service]', hasOwn(BOOK_SERVICES, f.service) ? esc(BOOK_SERVICES[f.service].name) + (kind() === 'groom' && f.add.length ? '<span class="block text-sm text-lilac">+ ' + esc(f.add.filter((a) => addonOk(a, f.coat)).map((a) => ADDONS[a].name.toLowerCase()).join(', ')) + '</span>' : '') : none);
      set('[data-sum-dog]', f.name ? esc(f.name) + (f.breed ? ', ' + esc(f.breed) : '') + (weightOf(f) ? '<span class="block text-sm text-lilac">' + weightOf(f) + ' lb · ' + esc(SIZES[sizeOf(weightOf(f))].name.toLowerCase()) + (hasOwn(COATS, f.coat) ? ' · ' + esc(COATS[f.coat].name.toLowerCase()) + ' coat' : '') + '</span>' : '') : none);
      set('[data-sum-when]', whenText(f) ? esc(whenText(f)) : none);
      const p = hasOwn(BOOK_SERVICES, f.service) ? priceOf(f) : { text: '—', lines: [] };
      set('[data-sum-price]', esc(p.text));
      set('[data-sum-lines]', linesHtml(p.lines));
      $$('[data-sum-time]').forEach((el) => { el.hidden = !p.mins; el.textContent = p.mins ? 'About ' + duration(p.mins) + ' at the salon' : ''; });
    }

    /* --- Showing the parts of step 1 and 2 that fit the service --- */
    function serviceParts() {
      const k = kind();
      $$('[data-groom-only]', form).forEach((el) => { el.hidden = k !== 'groom'; });
      $$('[data-eval-question]', form).forEach((el) => { el.hidden = !(k === 'daycare' || k === 'boarding'); });
      $$('[data-eval-note]', form).forEach((el) => { el.hidden = !((k === 'daycare' || k === 'boarding') && checked('evaluated') === 'no'); });
      // A curly coat doesn't take a de-shed.
      const coat = val('coat');
      $$('input[name="add"]', form).forEach((c) => { const off = !addonOk(c.value, coat); if (off) c.checked = false; c.disabled = off; });
    }

    /* --- My dogs --- */
    const list = $('[data-dog-list]'), empty = $('[data-dogs-empty]');
    function announce(msg) { if (live) { live.textContent = ''; window.setTimeout(() => { live.textContent = msg; }, 50); } }
    function renderDogs() {
      $$('[data-dog-count]').forEach((el) => { el.textContent = String(dogs.length); });
      if (empty) empty.hidden = dogs.length > 0;
      if (list) {
        list.innerHTML = dogs.map((d) => {
          const vs = Object.keys(VACCINES).map((v) => vaxStatus(d[v], today.key));
          const worst = vs.indexOf('expired') !== -1 || vs.indexOf('none') !== -1 ? 'expired' : vs.indexOf('soon') !== -1 ? 'soon' : 'ok';
          const vtxt = worst === 'ok' ? 'Vaccines current' : worst === 'soon' ? 'A vaccine runs out soon' : 'Vaccines need updating';
          return '<li class="flex items-center gap-3 border-b-2 border-dashed border-line py-3 last:border-0" data-dog-id="' + d.id + '"><span class="w-20 shrink-0 rounded-2xl bg-peri-soft" data-dog-pic></span><span class="min-w-0 flex-1"><span class="block font-display text-xl leading-tight [overflow-wrap:anywhere]">' + esc(d.name) + '</span><span class="block text-sm text-ink-soft">' + esc(d.breed || COATS[d.coat].name + ' coat') + ', ' + d.weight + ' lb</span><span class="vax mt-1" data-vax="' + worst + '">' + vtxt + '</span></span><span class="flex shrink-0 flex-col gap-1.5"><button type="button" class="btn-white btn-sm" data-dog-use>Use<span class="sr-only"> ' + esc(d.name) + ' for this booking</span></button><button type="button" class="btn-white btn-sm" data-dog-remove>Remove<span class="sr-only"> ' + esc(d.name) + '</span></button></span></li>';
        }).join('');
        $$('[data-dog-id]', list).forEach((li) => {
          const d = dogs.find((x) => x.id === li.getAttribute('data-dog-id'));
          const pic = $('[data-dog-pic]', li);
          if (d && pic) drawDog(pic, dogLook(d), { scale: { small: 1.05, medium: 0.9, large: 0.75, giant: 0.66 }[sizeOf(d.weight)] });
        });
      }
      // The "who's coming?" choice in step 2.
      const box = $('[data-dogpick]', form);
      const keep = checked('dogpick');
      $$('[data-saved-pick]', form).forEach((el) => { el.hidden = !dogs.length; });
      if (box) {
        box.innerHTML = dogs.map((d) => '<label class="slot !justify-start gap-2 px-4"><input type="radio" class="sr-only" name="dogpick" value="' + d.id + '"' + (keep === d.id ? ' checked' : '') + '><span class="[overflow-wrap:anywhere]">' + esc(d.name) + '</span></label>').join('') +
          '<label class="slot !justify-start gap-2 px-4"><input type="radio" class="sr-only" name="dogpick" value="new"' + (keep === 'new' || !dogs.some((d) => d.id === keep) ? ' checked' : '') + '><span>Someone new</span></label>';
      }
    }
    function fillDog(d) {
      ['name', 'breed'].forEach((k) => { form.elements[k].value = d ? d[k] : ''; });
      form.elements.weight.value = d ? String(d.weight) : '';
      form.elements.coat.value = d ? d.coat : '';
      Object.keys(VACCINES).forEach((v) => { form.elements[v].value = d ? d[v] : ''; });
      ['name', 'breed', 'weight', 'coat'].concat(Object.keys(VACCINES)).forEach((k) => setError(form, k, ''));
    }
    function saveDog(f) {
      const w = weightOf(f);
      const existing = dogs.find((d) => d.id === f.dogpick) || dogs.find((d) => d.name.toLowerCase() === f.name.toLowerCase());
      const dog = { id: existing ? existing.id : (f.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'dog') + '-' + Date.now().toString(36), name: f.name.slice(0, 40), breed: f.breed.slice(0, 60), weight: w, coat: f.coat };
      Object.keys(VACCINES).forEach((v) => { dog[v] = validKey(f[v]) ? f[v] : ''; });
      if (existing) dogs = dogs.map((d) => (d.id === existing.id ? dog : d));
      else if (dogs.length < MAX_SAVED_DOGS) dogs = dogs.concat([dog]);
      else { announce('My dogs is full (' + MAX_SAVED_DOGS + ' dogs). Remove one to save ' + dog.name + '.'); return; }
      store.set(STORE_DOGS, dogs);
      renderDogs();
      pick('dogpick', dog.id);
      announce(dog.name + (existing ? ' is updated in My dogs.' : ' is saved in My dogs.'));
    }
    if (list) {
      list.addEventListener('click', (e) => {
        const btn = e.target.closest('button');
        const li = btn && btn.closest('[data-dog-id]');
        if (!li) return;
        const id = li.getAttribute('data-dog-id');
        const d = dogs.find((x) => x.id === id);
        if (!d) return;
        if (btn.hasAttribute('data-dog-use')) {
          renderDogs();
          pick('dogpick', id);
          fillDog(d);
          changed();
          announce(d.name + ' is filled in for this booking.');
          if (step === 2) form.elements.name.focus();
          return;
        }
        if (btn.hasAttribute('data-dog-remove')) {
          const items = $$('[data-dog-id]', list), i = items.indexOf(li);
          const nextId = items[i + 1] ? items[i + 1].getAttribute('data-dog-id') : items[i - 1] ? items[i - 1].getAttribute('data-dog-id') : null;
          const wasPicked = checked('dogpick') === id;
          dogs = dogs.filter((x) => x.id !== id);
          if (dogs.length) store.set(STORE_DOGS, dogs); else store.remove(STORE_DOGS);
          renderDogs();
          if (wasPicked) pick('dogpick', 'new');
          announce(d.name + ' is removed from My dogs.');
          // Focus moves to the next dog's Remove button, or the previous one's, or the empty list note.
          const next = nextId && $('[data-dog-id="' + nextId + '"] [data-dog-remove]', list);
          if (next) next.focus(); else if (empty) empty.focus();
          changed();
        }
      });
    }

    /* --- The draft, validated on read: { v: 1, at, step, f } or null --- */
    const TEXT_KEYS = ['service', 'evaluated', 'dogpick', 'name', 'breed', 'weight', 'coat', 'date', 'time', 'nights', 'room', 'owner', 'phone', 'email', 'notes'].concat(Object.keys(VACCINES));
    function readDraft() {
      const d = store.get(STORE_DRAFT);
      if (!d || typeof d !== 'object' || d.v !== 1 || !d.f || typeof d.f !== 'object') return null;
      const at = new Date(d.at);
      if (isNaN(at)) return null;
      const f = {};
      TEXT_KEYS.forEach((k) => { f[k] = typeof d.f[k] === 'string' ? d.f[k].slice(0, 500) : ''; });
      f.add = Array.isArray(d.f.add) ? d.f.add.filter((a) => hasOwn(ADDONS, a)) : [];
      f.savedog = d.f.savedog !== false;
      f.play = d.f.play === true;
      if (!hasOwn(BOOK_SERVICES, f.service)) return null;
      const st = Math.min(4, Math.max(1, Math.round(Number(d.step)) || 1));
      return { at: at, step: st, f: f };
    }
    const statusEl = $('[data-draft-status]');
    function saveDraft() {
      const f = fields();
      if (!f.service) return;
      const now = new Date();
      store.set(STORE_DRAFT, { v: 1, at: now.toISOString(), step: step, f: f });
      if (statusEl) {
        const p = partsAt(now);
        statusEl.textContent = 'Draft saved at ' + clock(p.h * 60 + p.min) + ' on this device.';
        statusEl.hidden = false;
      }
    }
    function fill(f) {
      pick('service', f.service); pick('evaluated', f.evaluated);
      $$('input[name="add"]', form).forEach((c) => { c.checked = f.add.indexOf(c.value) !== -1; });
      ['name', 'breed', 'weight', 'owner', 'phone', 'email', 'notes'].concat(Object.keys(VACCINES)).forEach((k) => { form.elements[k].value = f[k]; });
      if (hasOwn(COATS, f.coat)) form.elements.coat.value = f.coat;
      if (/^\d{1,2}$/.test(f.nights) && nightsOf(f)) form.elements.nights.value = String(nightsOf(f));
      pick('room', f.room);
      form.elements.play.checked = f.play;
      form.elements.savedog.checked = f.savedog;
      renderDogs();
      if (dogs.some((d) => d.id === f.dogpick)) pick('dogpick', f.dogpick);
      serviceParts();
      renderDates(f.date);
      renderTimes(f.time);
    }

    /* --- Validation, one step at a time --- */
    function validate(n) {
      const f = fields();
      let ok = true;
      if (n === 1) {
        ok = setError(form, 'service', hasOwn(BOOK_SERVICES, f.service) ? '' : 'Choose what you’d like to book.') && ok;
        const k = kind();
        ok = setError(form, 'evaluated', (k === 'daycare' || k === 'boarding') && !f.evaluated ? 'Let us know if your dog has been here before.' : '') && ok;
      } else if (n === 2) {
        ok = setError(form, 'name', f.name.length < 1 ? 'Enter your dog’s name.' : '') && ok;
        ok = setError(form, 'breed', f.breed.length < 2 ? 'Enter the breed, or “mix” and a best guess.' : '') && ok;
        ok = setError(form, 'weight', weightOf(f) ? '' : 'Enter a weight in pounds, from 2 to 250.') && ok;
        ok = setError(form, 'coat', hasOwn(COATS, f.coat) ? '' : 'Choose the closest coat type.') && ok;
        const latest = addDays(today.key, 3 * 366 + 31);
        Object.keys(VACCINES).forEach((v) => {
          const x = f[v], nm = VACCINES[v].name;
          ok = setError(form, v, !validKey(x) ? 'Enter the date ' + nm + ' runs out (it’s on the vet record).' : x < today.key ? nm + ' expired on ' + fullDate(x) + '. We need a current record before the visit.' : x > latest ? 'Check the date: ' + nm + ' shots last up to 3 years.' : '') && ok;
        });
      } else if (n === 3) {
        const k = kind();
        let dateMsg = validKey(f.date) ? '' : 'Choose a day.';
        if (!dateMsg && Object.keys(VACCINES).some((v) => vaxStatus(f[v], visitEnd(f)) === 'expired')) dateMsg = 'A vaccine runs out before this visit ends. Pick an earlier day or update the date in step 2.';
        if (!dateMsg && k === 'boarding') {
          const q = boardingQuote(f.date, nightsOf(f) || 1, 1, hasOwn(ROOMS, f.room) ? f.room : 'cozy', false);
          if (q.short.length) dateMsg = q.short.map((p) => PEAKS[p].name + ' stays are ' + PEAKS[p].min + ' nights or more').join('. ') + '.';
        }
        ok = setError(form, 'date', dateMsg) && ok;
        ok = setError(form, 'time', f.time ? '' : (k === 'boarding' ? 'Choose a check-in time.' : k === 'daycare' ? 'Choose a drop-off time.' : 'Choose a time.')) && ok;
        if (k === 'boarding') {
          ok = setError(form, 'nights', nightsOf(f) ? '' : 'Choose how many nights.') && ok;
          ok = setError(form, 'room', f.room === 'cozy' && weightOf(f) > 40 ? 'Cozy rooms are for dogs up to 40 lb. Choose a big-dog den or a family suite.' : hasOwn(ROOMS, f.room) ? '' : 'Choose a room.') && ok;
        }
      } else if (n === 4) {
        ok = setError(form, 'owner', f.owner.length < 2 ? 'Enter your name.' : '') && ok;
        ok = setError(form, 'phone', US_PHONE.test(f.phone.replace(/[\s().-]/g, '')) ? '' : 'Enter a 10-digit US phone number, so we can text you.') && ok;
        ok = setError(form, 'email', EMAIL.test(f.email) ? '' : 'Enter an email address, like you@example.com.') && ok;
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
      if (n === 3) renderDates(checked('date'));
      if (n === 4) review();
      if (focus) {
        const h = $('[data-step="' + n + '"] [data-step-title]', form);
        if (h) { h.focus({ preventScroll: true }); form.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); }
      }
    }
    function review() {
      const f = fields();
      const rows = [
        ['Booking', BOOK_SERVICES[f.service].name + (kind() === 'groom' && f.add.length ? ' + ' + f.add.map((a) => ADDONS[a].name.toLowerCase()).join(', ') : '')],
        ['Dog', f.name + ', ' + f.breed + ', ' + weightOf(f) + ' lb'],
        ['Vaccines', Object.keys(VACCINES).map((v) => VACCINES[v].name + ' to ' + monthDay(f[v]) + ', ' + f[v].slice(0, 4)).join(' · ')],
        ['When', whenText(f)],
        ['Estimate', priceOf(f).text + (kind() === 'eval' ? '' : ', paid at pick-up')]
      ];
      const box = $('[data-review]', form);
      if (box) box.innerHTML = rows.map((r) => '<div class="grid gap-1 border-b-2 border-dashed border-line py-3 last:border-0 sm:grid-cols-[8rem_1fr]"><dt class="font-bold">' + esc(r[0]) + '</dt><dd class="text-ink-soft">' + esc(r[1]) + '</dd></div>').join('');
    }

    $$('[data-next]', form).forEach((b) => b.addEventListener('click', () => {
      if (!validate(step)) { focusFirstError(form); return; }
      if (step === 2 && form.elements.savedog.checked) saveDog(fields());
      go(Math.min(4, step + 1), true);
      saveDraft();
    }));
    $$('[data-back]', form).forEach((b) => b.addEventListener('click', () => { go(Math.max(1, step - 1), true); saveDraft(); }));
    $$('[data-goto]', form).forEach((b) => b.addEventListener('click', () => { go(+b.getAttribute('data-goto'), true); saveDraft(); }));

    // URL presets: ?service=groom&coat=curly&add=nails,teeth, or ?service=boarding&in=YYYY-MM-DD&nights=3&room=den&play=1
    const ps = params.get('service');
    if (hasOwn(BOOK_SERVICES, ps)) pick('service', ps);
    const pc = params.get('coat');
    if (hasOwn(COATS, pc)) form.elements.coat.value = pc;
    (params.get('add') || '').split(',').forEach((a) => { if (hasOwn(ADDONS, a)) { const c = $('input[name="add"][value="' + a + '"]', form); if (c) c.checked = true; } });
    const pn = Math.round(+params.get('nights'));
    if (pn >= 1 && pn <= MAX_NIGHTS) form.elements.nights.value = String(pn);
    if (hasOwn(ROOMS, params.get('room'))) pick('room', params.get('room'));
    if (params.get('play') === '1') form.elements.play.checked = true;
    const presetDate = validKey(params.get('in')) ? params.get('in') : '';

    // A saved draft: offer to pick it up again.
    const banner = $('[data-draft-banner]');
    let draft = readDraft();
    if (draft && banner) {
      const p = partsAt(draft.at);
      const dayKey = keyOf(p.y, p.m, p.d);
      $$('[data-draft-when]', banner).forEach((el) => { el.textContent = (dayKey === today.key ? 'today' : 'on ' + longDate(dayKey)) + ' at ' + clock(p.h * 60 + p.min); });
      $$('[data-draft-what]', banner).forEach((el) => { el.textContent = BOOK_SERVICES[draft.f.service].name.toLowerCase() + (draft.f.name ? ' for ' + draft.f.name : ''); });
      banner.hidden = false;
    }
    let saveTimer = 0;
    function closeBanner() { if (banner) banner.hidden = true; draft = null; }
    if (banner) {
      $('[data-draft-restore]', banner).addEventListener('click', () => {
        if (!draft) return;
        const d = draft;
        closeBanner();
        fill(d.f);
        summary(); renderVax();
        go(d.step, true);
        saveDraft();
      });
      $('[data-draft-discard]', banner).addEventListener('click', () => {
        // A save still waiting from the last change would bring the draft back.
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
      if (t && t.name && t.getAttribute('aria-invalid') === 'true' && t.type !== 'radio') setError(form, t.name, '');
      if (t && t.type === 'radio' && t.name) setError(form, t.name, '');
      if (t && t.name === 'dogpick') {
        const d = dogs.find((x) => x.id === t.value);
        fillDog(d || null);
      }
      if (t && t.name === 'service') { form.elements.time && pick('time', ''); }
      if (t && (t.name === 'service' || t.name === 'weight' || t.name === 'coat')) renderDates(checked('date'));
      if (t && t.name === 'date') renderTimes('');
      if (t && (t.name === 'date' || t.name === 'nights' || t.name === 'room')) setError(form, 'date', '');
      serviceParts(); summary(); renderVax();
      if (draft) closeBanner();
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(saveDraft, 300);
    }
    form.addEventListener('change', changed);
    form.addEventListener('input', (e) => { if (e.target.type !== 'radio' && e.target.type !== 'checkbox') changed(e); });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (step !== 4) { const nb = $('[data-step="' + step + '"] [data-next]', form); if (nb) nb.click(); return; }
      for (let n = 1; n <= 4; n++) {
        if (!validate(n)) { go(n, false); focusFirstError(form); return; }
      }
      /* To receive bookings, send the form to your booking system or form service here and show the
         confirmation only when it answers OK. For example, with Formspree:
           fetch('https://formspree.io/f/your-id', { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
             .then((r) => { if (r.ok) showSuccess(); else showError(); });
         Until then, the confirmation below is shown straight away. */
      const f = fields();
      const k = kind();
      const ref = reference('SS-');
      const done = $('[data-book-success]');
      $$('[data-book-ref]', done).forEach((el) => { el.textContent = ref; });
      $$('[data-book-name]', done).forEach((el) => { el.textContent = firstName(f.owner); });
      $$('[data-book-dog]', done).forEach((el) => { el.textContent = f.name; });
      const deskNow = hoursOn(today.key);
      const confirmDay = deskNow && deskNow.kind === 'normal' && today.mins < deskNow.close - 60 ? today.key : (function () { let x = addDays(today.key, 1); while (!(hoursOn(x) && hoursOn(x).kind === 'normal')) x = addDays(x, 1); return x; })();
      const t = timesFor(f.date, f).find((x) => x.value === f.time);
      const next = [[BUSINESS.desk + ' confirms by text ' + (confirmDay === today.key ? 'today' : 'by ' + tomorrowish(confirmDay)), 'You’ll get a text at ' + f.phone + ' with the booking and reference ' + ref + '. Reply to change anything.']];
      if ((k === 'daycare' || k === 'boarding') && f.evaluated === 'no') next.push(['A free temperament evaluation first', 'New daycare and boarding dogs meet the play groups for two hours before their first day. We’ll offer you a time on a weekday before ' + longDate(f.date) + '.']);
      if (k === 'groom') next.push(['Drop-off ' + longDate(f.date) + ' at ' + (t ? t.label : clock(toMin(f.time))), 'Plan on about ' + duration(priceOf(f).mins || 60) + '. We text a photo when ' + f.name + ' is ready for pick-up.']);
      if (k === 'daycare') next.push(['Drop-off ' + longDate(f.date) + ', ' + (t ? t.label : ''), 'Pick-up is by ' + clock(hoursOn(f.date).close) + '. Bring a leash and nothing else: we have the toys, water and treats.']);
      if (k === 'boarding') next.push(['Check-in ' + longDate(f.date) + ', ' + (t ? t.label.toLowerCase() : ''), 'Bring food portioned in labeled bags and any medicine. Pick-up is ' + longDate(addDays(f.date, nightsOf(f))) + ', ' + deskWindow(addDays(f.date, nightsOf(f))) + '.']);
      if (k === 'eval') next.push(['Your evaluation, ' + longDate(f.date) + ' at ' + (t ? t.label : ''), 'Plan on two hours. Sione introduces ' + f.name + ' to one calm dog, then a small group, and tells you which play group fits.']);
      next.push(['Bring the vet records', 'A photo of the record from your vet is fine. We check ' + Object.keys(VACCINES).map((v) => VACCINES[v].name).join(', ').replace(/, ([^,]*)$/, ' and $1') + ' at the front desk.']);
      const nl = $('[data-book-next]', done);
      nl.innerHTML = next.map((n, i) => '<li class="flex gap-4"><span class="num" aria-hidden="true">' + (i + 1) + '</span><span><span class="block font-display text-xl leading-tight">' + esc(n[0]) + '</span><span class="block text-ink-soft">' + esc(n[1]) + '</span></span></li>').join('');
      $$('[data-book-total]', done).forEach((el) => { el.textContent = priceOf(f).text; });
      // A save still waiting from the last keystroke would bring the sent booking back as a draft.
      window.clearTimeout(saveTimer);
      store.remove(STORE_DRAFT);
      form.hidden = true;
      if (banner) banner.hidden = true;
      $$('[data-hide-on-done]').forEach((el) => { el.hidden = true; });
      done.hidden = false;
      const h = $('[data-success-title]', done);
      if (h) { h.focus({ preventScroll: true }); done.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); }
    });

    renderDogs();
    serviceParts();
    renderDates(presetDate);
    summary(); renderVax();
    go(1, false);
    afterRestore(() => { serviceParts(); renderDates(checked('date') || presetDate); summary(); renderVax(); });
  })();

  /* ------------------------------------------------------------------
   * 11. Team — staff cards from STAFF, who's in today, and the team filter (?team=grooming)
   * ------------------------------------------------------------------ */
  (function () {
    const grid = $('[data-team]');
    if (!grid) return;
    // Today if they work today (and we're open), else the next day they're in.
    function inText(s) {
      for (let i = 0; i < 14; i++) {
        const k = addDays(today.key, i);
        const open = BOARDING_ONLY_DAYS.indexOf(weekday(k)) !== -1 || closedReason(k) ? s.team === 'daycare' : true;
        if (s.days.indexOf(weekday(k)) === -1 || !open) continue;
        if (i === 0) return { now: true, text: 'In today' };
        return { now: false, text: 'Back ' + (i === 1 ? 'tomorrow' : DAY_LONG[weekday(k)]) };
      }
      return { now: false, text: '' };
    }
    const years = (y) => +today.key.slice(0, 4) - y;
    grid.innerHTML = STAFF.map((s) => {
      const st = inText(s);
      return '<li class="reveal card flex flex-col overflow-hidden" data-team-member="' + s.team + '" id="' + s.id + '">' +
        '<div class="relative border-b-2 border-ink bg-peri-soft px-6 pt-3"><span class="mx-auto block max-w-64 sm:max-w-none" data-dog="' + s.dog.spec + '" data-happy data-label="' + esc(s.dog.name + ', ' + s.name.split(' ')[0] + '’s ' + s.dog.breed) + '"></span>' +
        '<span class="absolute left-3 top-3 pill ' + (st.now ? 'pill-mint' : 'pill-butter') + '">' + esc(st.text) + '</span></div>' +
        '<div class="flex flex-1 flex-col p-5"><h2 class="font-display text-2xl leading-tight">' + esc(s.name) + '</h2><p class="font-bold text-berry">' + esc(s.role) + '</p>' +
        '<p class="mt-2 flex-1 text-ink-soft">' + esc(s.bio) + '</p>' +
        '<p class="mt-4 rounded-2xl bg-butter-soft p-3 text-sm"><span class="font-bold">' + esc(s.dog.name) + '</span>, ' + esc(s.dog.breed) + '. ' + esc(s.dog.note) + '</p>' +
        '<p class="mt-3 text-sm text-ink-soft">Works ' + esc(s.days.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => DAY[d]).join(', ')) + ' · with us ' + plural(years(s.since), 'year') + '</p></div></li>';
    }).join('');
    drawDogs(grid);
    watchReveal($$('.reveal', grid));
    $$('[data-team-in]').forEach((el) => { el.textContent = plural(STAFF.filter((s) => inText(s).now).length, 'person', 'people'); });

    const chips = $$('[data-team-filter]');
    let team = hasOwn(TEAMS, params.get('team')) ? params.get('team') : 'all';
    function apply(save) {
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c.getAttribute('data-team-filter') === team)));
      let n = 0;
      $$('[data-team-member]', grid).forEach((li) => { const on = team === 'all' || li.getAttribute('data-team-member') === team; li.hidden = !on; if (on) n++; });
      $$('[data-team-count]').forEach((el) => { el.textContent = 'Showing ' + plural(n, 'person', 'people') + (team === 'all' ? '' : ': ' + TEAMS[team].toLowerCase()); });
      if (save) { try { window.history.replaceState(null, '', team === 'all' ? window.location.pathname : '?team=' + team); } catch (e) { /* file:// */ } }
    }
    chips.forEach((c) => c.addEventListener('click', () => { team = c.getAttribute('data-team-filter'); apply(true); }));
    apply(false);
  })();

  /* ------------------------------------------------------------------
   * 12. New clients — the vaccine checker and FAQ topics (?topic=boarding)
   * ------------------------------------------------------------------ */
  (function () {
    const form = $('[data-vax-check]');
    if (form) {
      const visit = form.elements.visit;
      visit.min = today.key;
      visit.max = addDays(today.key, 365);
      const preset = () => { if (!validKey(visit.value)) visit.value = addDays(today.key, 7); };
      preset();
      const render = () => {
        const on = validKey(visit.value) && visit.value >= today.key ? visit.value : today.key;
        let bad = 0, missing = 0;
        Object.keys(VACCINES).forEach((v) => {
          const s = vaxStatus(form.elements[v].value, on);
          if (s === 'expired') bad++;
          if (s === 'none') missing++;
          $$('[data-vax-status="' + v + '"]', form).forEach((el) => { el.setAttribute('data-vax', s); el.textContent = vaxText(form.elements[v].value, on, 'the visit'); });
        });
        const out = $('[data-vax-result]', form);
        out.setAttribute('data-vax', bad ? 'expired' : missing ? 'none' : 'ok');
        out.textContent = bad ? plural(bad, 'vaccine') + ' will have run out by ' + longDate(on) + '. Ask your vet for a booster before then.' : missing ? 'Enter all three dates to check them against ' + longDate(on) + '.' : 'All set for ' + longDate(on) + '. Bring the record (a photo is fine) on the first visit.';
      };
      form.addEventListener('input', render);
      form.addEventListener('change', render);
      form.addEventListener('submit', (e) => e.preventDefault());
      render();
      afterRestore(() => { form.reset(); preset(); render(); });
    }

    const chips = $$('[data-faq-filter]');
    if (!chips.length) return;
    const items = $$('[data-faq-topic]');
    const topics = chips.map((c) => c.getAttribute('data-faq-filter'));
    let t = topics.indexOf(params.get('topic')) !== -1 ? params.get('topic') : 'all';
    function apply(save) {
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c.getAttribute('data-faq-filter') === t)));
      let shown = 0;
      items.forEach((it) => { const on = t === 'all' || it.getAttribute('data-faq-topic').split(' ').indexOf(t) !== -1; it.hidden = !on; if (on) shown++; });
      $$('[data-faq-count]').forEach((el) => { el.textContent = plural(shown, 'question'); });
      if (save) { try { window.history.replaceState(null, '', (t === 'all' ? window.location.pathname : '?topic=' + t) + '#faq'); } catch (e) { /* file:// */ } }
    }
    chips.forEach((c) => c.addEventListener('click', () => { t = c.getAttribute('data-faq-filter'); apply(true); }));
    apply(false);
  })();

  /* ------------------------------------------------------------------
   * 13. Gallery — before-and-after cards from GALLERY, a wipe slider on each, and the coat filter (?coat=curly)
   * ------------------------------------------------------------------ */
  (function () {
    const grid = $('[data-gallery]');
    if (!grid) return;
    const groomer = (id) => STAFF.find((s) => s.id === id) || { name: '' };
    grid.innerHTML = GALLERY.map((g) => {
      const spec = DOGS[g.spec];
      const scale = Math.min(1.2, 150 / (spec.body[0] + spec.head + spec.snout[0] + 64));
      return '<li class="reveal card flex flex-col overflow-hidden" data-coat="' + g.coat + '" id="' + g.id + '">' +
        '<div class="wipe border-b-2 border-ink" style="--wipe:50%"><div class="bg-cream-deep" data-g-before aria-hidden="true"></div><div class="wipe-after absolute inset-0 bg-peri-soft" data-g-after aria-hidden="true"></div>' +
        '<span class="absolute left-3 top-3 pill pill-butter">Before</span><span class="absolute right-3 top-3 pill pill-mint">After</span><span class="wipe-line" aria-hidden="true"></span>' +
        '<input type="range" class="wipe-range" min="0" max="100" value="50" aria-label="Compare before and after: ' + esc(g.dog) + '" aria-valuetext="50% after" data-scale="' + scale.toFixed(2) + '"></div>' +
        '<div class="flex flex-1 flex-col p-5"><h2 class="font-display text-2xl leading-tight">' + esc(g.dog) + ' <span class="text-base text-ink-soft">' + esc(g.breed) + '</span></h2>' +
        '<p class="font-bold text-berry">' + esc(g.service) + '</p><p class="mt-2 flex-1 text-ink-soft">' + esc(g.story) + '</p>' +
        '<p class="mt-4 flex flex-wrap gap-2 text-sm"><span class="pill">' + esc(COATS[g.coat].name) + ' coat</span><span class="pill pill-butter">' + duration(g.mins) + '</span><span class="pill pill-berry">By ' + esc(groomer(g.groomer).name.split(' ')[0]) + '</span></p></div></li>';
    }).join('');
    GALLERY.forEach((g) => {
      const li = $('#' + g.id, grid);
      const scale = +$('.wipe-range', li).getAttribute('data-scale');
      drawDog($('[data-g-before]', li), DOGS[g.spec], Object.assign({ scale: scale }, g.before));
      drawDog($('[data-g-after]', li), DOGS[g.spec], Object.assign({ scale: scale }, g.after));
    });
    const wipe = (range) => {
      const v = +range.value;
      range.closest('.wipe').style.setProperty('--wipe', (100 - v) + '%');
      range.setAttribute('aria-valuetext', v + '% after');
    };
    grid.addEventListener('input', (e) => { if (e.target.classList.contains('wipe-range')) wipe(e.target); });
    // A slider the browser puts back moved would disagree with its picture; start each one halfway, as on a fresh load.
    afterRestore(() => $$('.wipe-range', grid).forEach((r) => { r.value = r.defaultValue; wipe(r); }));
    watchReveal($$('.reveal', grid));

    const chips = $$('[data-coat-filter]');
    let coat = params.get('coat');
    if (!(coat === 'all' || (hasOwn(COATS, coat) && chips.some((c) => c.getAttribute('data-coat-filter') === coat)))) coat = 'all';
    function apply(save) {
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c.getAttribute('data-coat-filter') === coat)));
      let n = 0;
      $$('[data-coat]', grid).forEach((li) => { const on = coat === 'all' || li.getAttribute('data-coat') === coat; li.hidden = !on; if (on) n++; });
      $$('[data-gallery-count]').forEach((el) => { el.textContent = plural(n, 'groom') + (coat === 'all' ? '' : ', ' + COATS[coat].name.toLowerCase() + ' coats'); });
      if (save) { try { window.history.replaceState(null, '', coat === 'all' ? window.location.pathname : '?coat=' + coat); } catch (e) { /* file:// */ } }
    }
    chips.forEach((c) => c.addEventListener('click', () => { coat = c.getAttribute('data-coat-filter'); apply(true); }));
    apply(false);
  })();

  /* ------------------------------------------------------------------
   * 14. Contact form — [data-contact-form] (?topic=boarding preselects the topic)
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
      ok = setError(form, 'zip', !v('zip') || /^\d{5}$/.test(v('zip')) ? '' : 'Enter a 5-digit ZIP code, or leave it blank.') && ok;
      ok = setError(form, 'message', v('message').length < 10 ? 'Tell us a little more (10 characters or more).' : '') && ok;
      if (!ok) { focusFirstError(form); return; }
      /* Connect a form service here (see the booking form in this file for a Formspree example) and show the
         confirmation only when it answers OK. */
      const done = $('[data-contact-success]');
      const h = hoursOn(today.key);
      let replyDay = today.key;
      if (!(h && h.kind === 'normal' && today.mins < h.close - 60)) { replyDay = addDays(today.key, 1); while (!(hoursOn(replyDay) && hoursOn(replyDay).kind === 'normal')) replyDay = addDays(replyDay, 1); }
      $$('[data-contact-name]', done).forEach((el) => { el.textContent = firstName(v('name')); });
      $$('[data-contact-ref]', done).forEach((el) => { el.textContent = reference('SS-'); });
      $$('[data-contact-by]', done).forEach((el) => { el.textContent = replyDay === today.key ? 'today' : tomorrowish(replyDay); });
      form.hidden = true;
      done.hidden = false;
      $('[data-contact-success-title]', done).focus();
    });
    $$('input, textarea, select', form).forEach((el) => el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') setError(form, el.name, ''); }));
  })();

  // Years: the footer copyright and "now booking" years.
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
