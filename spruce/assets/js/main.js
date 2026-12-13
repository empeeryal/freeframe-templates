/* Spruce (Tidybird Home Cleaning) — site scripts. Vanilla JavaScript, no dependencies.
   All business data (hours, holidays, arrival windows, prices, add-ons, service area ZIP codes and the
   room-by-room checklists) lives at the top of this file. Keep it in step with the HTML pages; see
   DOCS.md, "Content". */
(function () {
  'use strict';

  /* After Back or a reload the browser may put values it remembers into fields once this script has run,
     without telling it. afterRestore(fix) runs `fix` when the page was loaded afresh (not when it comes back
     whole from the back/forward cache); resetControls(selector) puts controls back to their markup values. */
  function afterRestore(fix) {
    window.addEventListener('pageshow', function (e) { if (!e.persisted) fix(); });
  }
  function resetControls(selector) {
    Array.prototype.forEach.call(document.querySelectorAll(selector), function (el) {
      if (el.tagName === 'SELECT') Array.prototype.forEach.call(el.options, function (o) { o.selected = o.defaultSelected; });
      else if (el.type === 'checkbox' || el.type === 'radio') el.checked = el.defaultChecked;
      else el.value = el.defaultValue;
    });
  }

  /* ======================================================================
     1. Business settings
     ====================================================================== */

  /* Tempe uses Arizona time (America/Phoenix): no daylight saving time, UTC-7 all year. */
  var BUSINESS = {
    name: 'Tidybird Home Cleaning',
    timeZone: 'America/Phoenix',
    zoneName: 'Arizona time',
    phone: '(480) 555-0124',
    refPrefix: 'TB'
  };

  /* Office (phone and email) hours, 24-hour wall-clock times in Tempe. Day 0 is Sunday; null = closed.
     Keep in step with the hours lists in the HTML (data-hours). */
  var OFFICE_HOURS = {
    0: null,
    1: ['07:30', '17:30'],
    2: ['07:30', '17:30'],
    3: ['07:30', '17:30'],
    4: ['07:30', '17:30'],
    5: ['07:30', '17:30'],
    6: ['08:00', '12:00']
  };

  /* Holidays the teams take off, worked out for every year from these rules so the demo never shows a
     past date. A fixed date: { month, day }. "The nth weekday of a month": { month, weekday (0 = Sunday),
     nth } where nth -1 means the last one. */
  var HOLIDAYS = [
    { name: 'New Year’s Day', month: 1, day: 1 },
    { name: 'Memorial Day', month: 5, weekday: 1, nth: -1 },
    { name: 'Independence Day', month: 7, day: 4 },
    { name: 'Labor Day', month: 9, weekday: 1, nth: 1 },
    { name: 'Thanksgiving', month: 11, weekday: 4, nth: 4 },
    { name: 'Christmas Day', month: 12, day: 25 }
  ];
  // One-off closures as 'YYYY-MM-DD' (Tempe date), e.g. a team training day.
  var EXTRA_CLOSED = [];

  /* Arrival windows. Each clean starts within a 2-hour window. `days` lists the weekdays it's offered
     (no Sundays); `long: false` windows are too late for deep and move-out cleans, which need the day. */
  var WINDOWS = {
    '08:00': { label: '8–10 am', days: [1, 2, 3, 4, 5, 6], long: true },
    '10:00': { label: '10 am–12 pm', days: [1, 2, 3, 4, 5, 6], long: true },
    '12:00': { label: '12–2 pm', days: [1, 2, 3, 4, 5], long: true },
    '14:00': { label: '2–4 pm', days: [1, 2, 3, 4, 5], long: false }
  };
  var BOOKING = {
    cutoff: '14:00',      // book before 2 pm (Tempe time) for a clean the next working day; after that, the day after
    daysPerPage: 7,       // days shown at once in the day picker
    pages: 3,             // pages of days: 3 x 7 = the next 21 days
    lookAhead: 60,        // days searched for "earliest opening"
    demoBusyShare: 0.3,   // share of windows shown as booked so the demo looks real. Set to 0 when connected.
    draftKey: 'spruce-booking'
  };

  /* ---------- Prices (pricing.html, book.html, home and plans) ----------
     A standard clean is base + bedrooms x perBedroom + bathrooms x perBathroom + the size band's extra.
     Deep and move-out cleans multiply that by `factor` (never below `min`). Whole US dollars. */
  var PRICING = { base: 89, perBedroom: 18, perBathroom: 24 };
  var BEDROOMS = [0, 1, 2, 3, 4, 5, 6];               // 0 = studio
  var BATHROOMS = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]; // a half bath counts as half
  var SIZES = {
    'under-1000': { label: 'Under 1,000 sq ft', extra: 0 },
    '1000-1499': { label: '1,000–1,499 sq ft', extra: 0 },
    '1500-1999': { label: '1,500–1,999 sq ft', extra: 15 },
    '2000-2499': { label: '2,000–2,499 sq ft', extra: 35 },
    '2500-2999': { label: '2,500–2,999 sq ft', extra: 55 },
    '3000-3499': { label: '3,000–3,499 sq ft', extra: 80 },
    '3500-4000': { label: '3,500–4,000 sq ft', extra: 110 }
  };
  var CLEAN_TYPES = {
    standard: { label: 'Standard clean', short: 'Standard', factor: 1, min: 119, includes: [] },
    deep: { label: 'Deep clean', short: 'Deep', factor: 1.6, min: 219, includes: ['baseboards'] },
    moveout: { label: 'Move-in/move-out clean', short: 'Move-out', factor: 1.85, min: 269, includes: ['oven', 'fridge', 'cabinets', 'baseboards'] }
  };
  /* Recurring plans are standard cleans; the discount comes off the clean, not the add-ons. */
  var FREQUENCIES = {
    weekly: { label: 'Weekly', every: 'every week', discount: 0.20, perYear: 52, weeks: 1 },
    biweekly: { label: 'Every two weeks', every: 'every two weeks', discount: 0.15, perYear: 26, weeks: 2 },
    monthly: { label: 'Every four weeks', every: 'every four weeks', discount: 0.10, perYear: 13, weeks: 4 },
    once: { label: 'One time', every: 'one time', discount: 0, perYear: 1, weeks: 0 }
  };
  var ADDONS = {
    oven: { label: 'Inside the oven', price: 35, note: 'Racks, walls and door glass degreased' },
    fridge: { label: 'Inside the fridge', price: 35, note: 'Shelves out, washed, dried and back' },
    windows: { label: 'Interior windows', price: 45, note: 'Glass, sills and tracks, up to 20 panes' },
    laundry: { label: 'Laundry, wash and fold', price: 25, note: 'One load, folded and left on the bed' },
    baseboards: { label: 'Baseboards by hand', price: 40, note: 'Every room, wiped by hand' },
    cabinets: { label: 'Inside cabinets', price: 50, note: 'Empty kitchen cabinets and drawers' }
  };
  var PETS = {
    none: { label: 'No pets', price: 0 },
    one: { label: 'One pet', price: 15 },
    more: { label: 'Two or more pets', price: 25 }
  };
  var ECO = { label: 'Eco product kit', price: 12, note: 'Plant-based, fragrance-free products' };
  var DEFAULT_HOME = { type: 'standard', freq: 'biweekly', beds: 3, baths: 2, size: '1500-1999', pets: 'none', addons: [], eco: false };

  /* ---------- Service area (service-area.html, book.html, home) ----------
     Each ZIP belongs to a zone; a zone's teams visit on `days` (0 = Sunday). */
  var ZONES = {
    tempe: { label: 'Tempe', days: [1, 2, 3, 4, 5, 6], color: 'glass' },
    east: { label: 'Mesa and Gilbert', days: [1, 3, 5], color: 'lemon' },
    south: { label: 'Chandler and Ahwatukee', days: [2, 4, 6], color: 'coral' },
    north: { label: 'South Scottsdale', days: [2, 5], color: 'plain' }
  };
  var ZIPS = {
    '85281': { city: 'Tempe', zone: 'tempe', area: 'Downtown, Mill Avenue and north Tempe' },
    '85282': { city: 'Tempe', zone: 'tempe', area: 'Central Tempe and Broadway' },
    '85283': { city: 'Tempe', zone: 'tempe', area: 'South Tempe and Guadalupe' },
    '85284': { city: 'Tempe', zone: 'tempe', area: 'Far south Tempe and Warner Ranch' },
    '85201': { city: 'Mesa', zone: 'east', area: 'West Mesa' },
    '85202': { city: 'Mesa', zone: 'east', area: 'Dobson Ranch' },
    '85203': { city: 'Mesa', zone: 'east', area: 'North-central Mesa' },
    '85204': { city: 'Mesa', zone: 'east', area: 'Central Mesa' },
    '85210': { city: 'Mesa', zone: 'east', area: 'Southwest Mesa' },
    '85213': { city: 'Mesa', zone: 'east', area: 'Lehi and northeast Mesa' },
    '85233': { city: 'Gilbert', zone: 'east', area: 'North Gilbert' },
    '85234': { city: 'Gilbert', zone: 'east', area: 'Northeast Gilbert' },
    '85224': { city: 'Chandler', zone: 'south', area: 'North-central Chandler' },
    '85225': { city: 'Chandler', zone: 'south', area: 'East Chandler' },
    '85226': { city: 'Chandler', zone: 'south', area: 'West Chandler' },
    '85286': { city: 'Chandler', zone: 'south', area: 'South Chandler' },
    '85044': { city: 'Ahwatukee', zone: 'south', area: 'East Ahwatukee' },
    '85045': { city: 'Ahwatukee', zone: 'south', area: 'Club West' },
    '85048': { city: 'Ahwatukee', zone: 'south', area: 'Mountain Park Ranch' },
    '85250': { city: 'Scottsdale', zone: 'north', area: 'South-central Scottsdale' },
    '85251': { city: 'Scottsdale', zone: 'north', area: 'Old Town Scottsdale' },
    '85257': { city: 'Scottsdale', zone: 'north', area: 'South Scottsdale' }
  };

  /* ---------- Room-by-room checklists (services.html) ----------
     Each task lists the lightest clean that includes it: standard < deep < moveout. `addon` names the
     add-on that adds it to a lighter clean. */
  var LEVELS = { standard: 1, deep: 2, moveout: 3 };
  var CHECKLIST = {
    kitchen: {
      label: 'Kitchen',
      tasks: [
        { text: 'Counters and backsplash wiped and sanitized', level: 'standard' },
        { text: 'Sink scrubbed and faucet shined', level: 'standard' },
        { text: 'Stovetop, knobs and drip pans cleaned', level: 'standard' },
        { text: 'Microwave wiped inside and out', level: 'standard' },
        { text: 'Outside of appliances and the dishwasher front', level: 'standard' },
        { text: 'Cabinet fronts and handles spot-wiped', level: 'standard' },
        { text: 'Trash emptied and a fresh liner put in', level: 'standard' },
        { text: 'Floor vacuumed and mopped', level: 'standard' },
        { text: 'Range hood and filter degreased', level: 'deep' },
        { text: 'Cabinet fronts washed top to bottom', level: 'deep' },
        { text: 'Baseboards, light switches and door frames wiped by hand', level: 'deep' },
        { text: 'Inside the oven', level: 'moveout', addon: 'oven' },
        { text: 'Inside the fridge and freezer', level: 'moveout', addon: 'fridge' },
        { text: 'Inside every cabinet and drawer', level: 'moveout', addon: 'cabinets' }
      ]
    },
    bathrooms: {
      label: 'Bathrooms',
      tasks: [
        { text: 'Toilet cleaned inside, outside and behind the base', level: 'standard' },
        { text: 'Tub and shower scrubbed, glass squeegeed', level: 'standard' },
        { text: 'Sink, counter and faucet cleaned and shined', level: 'standard' },
        { text: 'Mirrors polished streak-free', level: 'standard' },
        { text: 'Towels straightened or folded', level: 'standard' },
        { text: 'Trash emptied and floor mopped', level: 'standard' },
        { text: 'Hard-water spots and soap scum treated', level: 'deep' },
        { text: 'Grout lines scrubbed with a brush', level: 'deep' },
        { text: 'Exhaust fan cover and light fixtures dusted', level: 'deep' },
        { text: 'Baseboards and door wiped by hand', level: 'deep' },
        { text: 'Inside vanity drawers and the medicine cabinet', level: 'moveout' }
      ]
    },
    bedrooms: {
      label: 'Bedrooms',
      tasks: [
        { text: 'Beds made (or fresh sheets on, if you leave them out)', level: 'standard' },
        { text: 'Surfaces, nightstands and lamps dusted', level: 'standard' },
        { text: 'Mirrors and glass polished', level: 'standard' },
        { text: 'Floors vacuumed, hard floors mopped', level: 'standard' },
        { text: 'Trash emptied', level: 'standard' },
        { text: 'Ceiling fan blades and vents dusted', level: 'deep' },
        { text: 'Window sills and blinds dusted', level: 'deep' },
        { text: 'Baseboards and door frames wiped by hand', level: 'deep' },
        { text: 'Under the bed vacuumed (where we can reach)', level: 'deep' },
        { text: 'Inside closets: shelves, rods and floor', level: 'moveout' },
        { text: 'Interior window glass and tracks', level: 'moveout', addon: 'windows' }
      ]
    },
    living: {
      label: 'Living areas',
      tasks: [
        { text: 'Surfaces, shelves and decor dusted', level: 'standard' },
        { text: 'Sofa cushions straightened and vacuumed', level: 'standard' },
        { text: 'Glass tables and TV stand wiped (not screens)', level: 'standard' },
        { text: 'Floors vacuumed and mopped, rugs vacuumed', level: 'standard' },
        { text: 'Stairs and railings wiped', level: 'standard' },
        { text: 'Ceiling fans, vents and light fixtures dusted', level: 'deep' },
        { text: 'Blinds and window sills dusted', level: 'deep' },
        { text: 'Baseboards and door frames wiped by hand', level: 'deep', addon: 'baseboards' },
        { text: 'Under and behind movable furniture', level: 'deep' },
        { text: 'Inside built-ins and the laundry room shelves', level: 'moveout' },
        { text: 'Interior window glass and tracks', level: 'moveout', addon: 'windows' }
      ]
    }
  };

  /* ======================================================================
     2. Helpers
     ====================================================================== */
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // Own-key lookups, so URL or stored values like "constructor" never match built-in properties.
  function has(obj, key) { return typeof key === 'string' && Object.prototype.hasOwnProperty.call(obj, key); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); }
  function money(n) { return '$' + Number(n).toLocaleString('en-US'); }
  function param(name) { try { return new URLSearchParams(window.location.search).get(name); } catch (e) { return null; } }
  function setParams(values) {
    try {
      var url = new URL(window.location.href);
      Object.keys(values).forEach(function (k) {
        if (values[k]) url.searchParams.set(k, values[k]); else url.searchParams.delete(k);
      });
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch (e) { /* file:// in some browsers: the page still works without the URL update */ }
  }
  function listJoin(items) {
    if (items.length < 2) return items.join('');
    return items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1];
  }

  /* localStorage, or an in-memory stand-in when it's blocked (sandboxed iframes, strict privacy
     settings). The booking draft then lasts for the page view instead of breaking the form. */
  var safeStorage = (function () {
    var local = null;
    try { local = window.localStorage; local.getItem('_'); } catch (e) { local = null; /* blocked */ }
    // A save that fails (storage full) stays in memory, and memory is read first, so the change isn't lost.
    var memory = Object.create(null);
    return {
      getItem: function (key) {
        if (key in memory) return memory[key];
        try { return local ? local.getItem(key) : null; } catch (e) { return null; }
      },
      setItem: function (key, value) {
        if (local) {
          try { local.setItem(key, String(value)); delete memory[key]; return; } catch (e) { /* full */ }
        }
        memory[key] = String(value);
      },
      removeItem: function (key) {
        delete memory[key];
        if (local) { try { local.removeItem(key); } catch (e) { /* blocked */ } }
      },
      // True when the value for key is in the browser's storage, not just in memory for this visit.
      lasts: function (key) { return !!local && !(key in memory); }
    };
  })();
  function readJSON(key) { try { return JSON.parse(safeStorage.getItem(key)); } catch (e) { return null; } }
  function writeJSON(key, value) { try { safeStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* full or blocked */ } }

  var toastTimer;
  function toast(msg) {
    var t = $('[data-toast]');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-visible'); }, 3200);
  }

  var ICON = {
    check: '<svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7"/></svg>',
    plus: '<svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    dash: '<svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 12h12"/></svg>',
    sparkle: '<svg class="size-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1c.9 6.2 4.8 10.1 11 11-6.2.9-10.1 4.8-11 11-.9-6.2-4.8-10.1-11-11 6.2-.9 10.1-4.8 11-11Z"/></svg>',
    pin: '<svg class="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    cal: '<svg class="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
    alert: '<svg class="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5V13M12 16.5v.01"/></svg>'
  };

  /* ======================================================================
     3. Dates and times (everything in Tempe's time zone)
     ====================================================================== */
  function toMin(hhmm) { var p = hhmm.split(':'); return Number(p[0]) * 60 + Number(p[1]); }
  function fmtTime(mins) {
    var h = Math.floor(mins / 60), m = mins % 60, ap = h < 12 ? 'am' : 'pm';
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + (m ? ':' + String(m).padStart(2, '0') : '') + ' ' + ap;
  }
  function partsIn(date, zone) {
    var out = {};
    new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
      .formatToParts(date).forEach(function (p) { if (p.type !== 'literal') out[p.type] = parseInt(p.value, 10); });
    if (out.hour === 24) out.hour = 0;
    return out;
  }
  function keyOf(y, m, d) { return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0'); }
  function addDays(key, n) {
    var d = key.split('-').map(Number), x = new Date(Date.UTC(d[0], d[1] - 1, d[2] + n));
    return keyOf(x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate());
  }
  function weekday(key) { var d = key.split('-').map(Number); return new Date(Date.UTC(d[0], d[1] - 1, d[2])).getUTCDay(); }
  function dateLabel(key, opts) {
    var d = key.split('-').map(Number);
    return new Date(Date.UTC(d[0], d[1] - 1, d[2], 12)).toLocaleDateString('en-US', Object.assign({ timeZone: 'UTC' }, opts));
  }
  function shortDate(key) { return dateLabel(key, { weekday: 'short', month: 'short', day: 'numeric' }); }
  function longDate(key) { return dateLabel(key, { weekday: 'long', month: 'long', day: 'numeric' }); }
  function validKey(key) {
    if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
    var d = key.split('-').map(Number);
    return addDays(key, 0) === key && d[0] > 2000;
  }

  /* "Now" in Tempe. For reviews and screenshots, ?now=2027-03-09T15:30 (Tempe wall-clock time) sets it. */
  var NOW_OVERRIDE = (function () {
    var v = param('now');
    if (!v || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) || !validKey(v.slice(0, 10))) return null;
    var h = Number(v.slice(11, 13)), m = Number(v.slice(14, 16));
    if (h > 23 || m > 59) return null;
    return { key: v.slice(0, 10), mins: h * 60 + m };
  })();
  function localNow() {
    if (NOW_OVERRIDE) {
      return { key: NOW_OVERRIDE.key, year: Number(NOW_OVERRIDE.key.slice(0, 4)), day: weekday(NOW_OVERRIDE.key), mins: NOW_OVERRIDE.mins };
    }
    var p = partsIn(new Date(), BUSINESS.timeZone);
    var key = keyOf(p.year, p.month, p.day);
    return { key: key, year: p.year, day: weekday(key), mins: p.hour * 60 + p.minute };
  }
  function relativeDay(key, today) {
    if (key === today) return 'Today';
    if (key === addDays(today, 1)) return 'Tomorrow';
    return shortDate(key);
  }
  // A short reference for confirmations, like TB-7K2Q (no 0/O or 1/I to misread over the phone).
  function makeRef(prefix) {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', out = '';
    for (var i = 0; i < 4; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
    return prefix + '-' + out;
  }
  // A stable pseudo-random number per string, so demo "booked" windows don't change between renders.
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967295; }

  /* ---------- Holidays ---------- */
  function holidayKey(rule, year) {
    if (rule.day) return keyOf(year, rule.month, rule.day);
    if (rule.nth > 0) {
      var first = weekday(keyOf(year, rule.month, 1));
      return keyOf(year, rule.month, 1 + ((rule.weekday - first + 7) % 7) + (rule.nth - 1) * 7);
    }
    var lastDay = new Date(Date.UTC(year, rule.month, 0)).getUTCDate();
    var last = weekday(keyOf(year, rule.month, lastDay));
    return keyOf(year, rule.month, lastDay - ((last - rule.weekday + 7) % 7));
  }
  var holidayCache = {};
  function holidayOn(key) {
    var year = Number(key.slice(0, 4));
    if (!holidayCache[year]) {
      holidayCache[year] = {};
      HOLIDAYS.forEach(function (rule) { holidayCache[year][holidayKey(rule, year)] = rule.name; });
    }
    if (has(holidayCache[year], key)) return holidayCache[year][key];
    if (EXTRA_CLOSED.indexOf(key) !== -1) return 'a team day';
    return null;
  }
  function isWorkDay(key) { return weekday(key) !== 0 && !holidayOn(key); }

  /* ---------- Availability ---------- */
  // The first day that can be booked: the next day if it's before the cutoff, otherwise the day after.
  function firstBookableKey(now) {
    return addDays(now.key, now.mins < toMin(BOOKING.cutoff) ? 1 : 2);
  }
  function windowsOn(key, type) {
    var day = weekday(key), longClean = type === 'deep' || type === 'moveout';
    return Object.keys(WINDOWS).filter(function (start) {
      var w = WINDOWS[start];
      return w.days.indexOf(day) !== -1 && (!longClean || w.long);
    });
  }
  function windowTaken(key, start, zone) { return hash(key + '|' + start + '|' + (zone || '')) < BOOKING.demoBusyShare; }
  // Why a day can't be booked ('' when it can), for the day picker.
  function dayProblem(key, zone, type, now) {
    if (key < firstBookableKey(now)) return 'past';
    if (weekday(key) === 0) return 'Closed';
    if (holidayOn(key)) return 'Holiday';
    if (zone && has(ZONES, zone) && ZONES[zone].days.indexOf(weekday(key)) === -1) return 'Not in area';
    var open = windowsOn(key, type).filter(function (s) { return !windowTaken(key, s, zone); });
    return open.length ? '' : 'Full';
  }
  function openWindows(key, zone, type) {
    return windowsOn(key, type).filter(function (s) { return !windowTaken(key, s, zone); });
  }
  function earliestOpening(zone, type) {
    var now = localNow(), key = firstBookableKey(now);
    for (var i = 0; i < BOOKING.lookAhead; i++, key = addDays(key, 1)) {
      if (dayProblem(key, zone, type, now)) continue;
      return { key: key, start: openWindows(key, zone, type)[0] };
    }
    return null;
  }
  function openingText(o, today) {
    return relativeDay(o.key, today) + ', ' + WINDOWS[o.start].label;
  }
  function zoneDaysText(zone) {
    var days = ZONES[zone].days;
    if (days.length === 6 && days[0] === 1) return 'Monday to Saturday';
    var long = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return listJoin(days.map(function (d) { return long[d] + 's'; }));
  }

  /* ======================================================================
     4. Prices
     ====================================================================== */
  function bedLabel(n) { return n === 0 ? 'Studio' : plural(n, 'bedroom'); }
  function bathLabel(n) { return n + ' ' + (n === 1 ? 'bathroom' : 'bathrooms'); }
  function standardBase(sel) {
    return PRICING.base + sel.beds * PRICING.perBedroom + sel.baths * PRICING.perBathroom + SIZES[sel.size].extra;
  }
  // Cleans every input so a quote can't be built from bad URL or stored values.
  function cleanSelection(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    var sel = {};
    sel.type = has(CLEAN_TYPES, raw.type) ? raw.type : DEFAULT_HOME.type;
    sel.freq = has(FREQUENCIES, raw.freq) ? raw.freq : DEFAULT_HOME.freq;
    if (sel.type !== 'standard') sel.freq = 'once';
    var beds = Number(raw.beds), baths = Number(raw.baths);
    sel.beds = BEDROOMS.indexOf(beds) !== -1 ? beds : DEFAULT_HOME.beds;
    sel.baths = BATHROOMS.indexOf(baths) !== -1 ? baths : DEFAULT_HOME.baths;
    sel.size = has(SIZES, raw.size) ? raw.size : DEFAULT_HOME.size;
    sel.pets = has(PETS, raw.pets) ? raw.pets : DEFAULT_HOME.pets;
    var addons = Array.isArray(raw.addons) ? raw.addons : [];
    sel.addons = Object.keys(ADDONS).filter(function (k) { return addons.indexOf(k) !== -1; });
    sel.eco = raw.eco === true;
    return sel;
  }
  /* The itemized price for a selection: { lines: [{ label, detail, amount, kind }], clean, discount,
     total, hours }. Add-ons already included in the clean type are listed as included, at $0. */
  function quote(raw) {
    var sel = cleanSelection(raw), type = CLEAN_TYPES[sel.type], freq = FREQUENCIES[sel.freq];
    var clean = Math.max(Math.round(standardBase(sel) * type.factor), type.min);
    var lines = [{ label: type.label, detail: bedLabel(sel.beds) + ', ' + bathLabel(sel.baths) + ', ' + SIZES[sel.size].label, amount: clean, kind: 'clean' }];
    var extras = 0;
    sel.addons.forEach(function (k) {
      if (type.includes.indexOf(k) !== -1) return;
      extras += ADDONS[k].price;
      lines.push({ label: ADDONS[k].label, detail: 'Add-on', amount: ADDONS[k].price, kind: 'addon' });
    });
    type.includes.forEach(function (k) {
      lines.push({ label: ADDONS[k].label, detail: 'Included in a ' + type.short.toLowerCase() + ' clean', amount: 0, kind: 'included' });
    });
    if (PETS[sel.pets].price) {
      extras += PETS[sel.pets].price;
      lines.push({ label: 'Pet hair care', detail: PETS[sel.pets].label, amount: PETS[sel.pets].price, kind: 'pets' });
    }
    if (sel.eco) {
      extras += ECO.price;
      lines.push({ label: ECO.label, detail: ECO.note, amount: ECO.price, kind: 'eco' });
    }
    var discount = Math.round(clean * freq.discount);
    if (discount) lines.push({ label: freq.label + ' plan discount', detail: Math.round(freq.discount * 100) + '% off the clean', amount: -discount, kind: 'discount' });
    var total = clean - discount + extras;
    // Rough time on site for a team of two: about $50 of work per cleaner-hour, in half hours.
    var hours = Math.max(1.5, Math.round((clean + extras) / 100 * 2) / 2);
    return { sel: sel, lines: lines, clean: clean, discount: discount, extras: extras, total: total, hours: hours, yearlySaving: discount * freq.perYear };
  }
  function hoursText(h) { return 'About ' + (h % 1 ? h : String(h)) + ' hours with a team of two'; }
  function selectionToParams(sel) {
    return {
      type: sel.type, freq: sel.type === 'standard' ? sel.freq : '', beds: String(sel.beds), baths: String(sel.baths), size: sel.size,
      pets: sel.pets === 'none' ? '' : sel.pets, addons: sel.addons.join(','), eco: sel.eco ? '1' : ''
    };
  }
  function selectionFromParams() {
    if (!param('type') && !param('beds') && !param('baths') && !param('freq')) return null;
    return cleanSelection({
      type: param('type'), freq: param('freq'), beds: param('beds'), baths: param('baths'), size: param('size'),
      pets: param('pets'), addons: (param('addons') || '').split(','), eco: param('eco') === '1'
    });
  }
  function bookHref(sel, extra) {
    var p = selectionToParams(sel), q = [];
    Object.keys(p).forEach(function (k) { if (p[k]) q.push(k + '=' + encodeURIComponent(p[k])); });
    if (extra) q.push(extra);
    return 'book.html?' + q.join('&');
  }
  function renderLines(dl, q) {
    dl.innerHTML = q.lines.map(function (l) {
      var amount = l.kind === 'included' ? 'Included' : (l.amount < 0 ? '−' + money(-l.amount) : money(l.amount));
      return '<div class="price-row' + (l.kind === 'discount' ? ' is-discount' : '') + '"><dt><span class="block font-semibold text-ink">' + esc(l.label) + '</span>' +
        '<span class="block text-sm text-muted">' + esc(l.detail) + '</span></dt><dd>' + amount + '</dd></div>';
    }).join('');
  }

  /* Steppers: [data-stepper] with data-values (comma list), a hidden input and an <output>. */
  function setupStepper(el, labelFn, onChange) {
    var values = el.getAttribute('data-values').split(',').map(Number);
    var input = $('input', el), out = $('output', el), down = $('[data-step-down]', el), up = $('[data-step-up]', el);
    function set(v, silent) {
      var i = values.indexOf(Number(v));
      if (i === -1) i = values.indexOf(Number(input.defaultValue));
      if (i === -1) i = 0;
      input.value = String(values[i]);
      out.textContent = labelFn(values[i]);
      down.disabled = i === 0;
      up.disabled = i === values.length - 1;
      if (!silent && onChange) onChange();
    }
    down.addEventListener('click', function () { set(values[Math.max(0, values.indexOf(Number(input.value)) - 1)]); });
    up.addEventListener('click', function () { set(values[Math.min(values.length - 1, values.indexOf(Number(input.value)) + 1)]); });
    set(input.value, true);
    return { set: set, get: function () { return Number(input.value); } };
  }

  /* ======================================================================
     5. Header, reveal, footer year, back to top
     ====================================================================== */
  var header = $('[data-header]');
  if (header) {
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 20); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    var menuBtn = $('[data-menu-button]', header), menu = $('[data-mobile-menu]', header);
    if (menuBtn && menu) {
      var setMenu = function (open, returnFocus) {
        menuBtn.setAttribute('aria-expanded', String(open));
        menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        menu.hidden = !open;
        $('[data-icon-open]', menuBtn).hidden = open;
        $('[data-icon-close]', menuBtn).hidden = !open;
        if (!open && returnFocus) menuBtn.focus();
      };
      menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') setMenu(false, true);
      });
      document.addEventListener('click', function (e) {
        if (menuBtn.getAttribute('aria-expanded') === 'true' && !header.contains(e.target)) setMenu(false);
      });
      $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
      window.matchMedia('(min-width: 1280px)').addEventListener('change', function (e) { if (e.matches) setMenu(false); });
    }
  }

  // Scroll reveal. Revealing an element also reveals everything before it, so fast jumps never leave gaps.
  var reveals = $$('.reveal');
  if (!('IntersectionObserver' in window) || reduceMotion.matches) {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var index = reveals.indexOf(entry.target);
        reveals.slice(0, index + 1).forEach(function (el) { el.classList.add('is-visible'); io.unobserve(el); });
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  }

  $$('[data-year]').forEach(function (el) { el.textContent = String(localNow().year); });

  // Back to top: a button that appears after scrolling down two screens.
  (function () {
    var main = $('#main');
    if (!main) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'back-to-top';
    btn.setAttribute('aria-label', 'Back to top');
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/></svg>';
    document.body.appendChild(btn);
    var update = function () { btn.classList.toggle('is-visible', window.scrollY > window.innerHeight * 2); };
    update();
    window.addEventListener('scroll', update, { passive: true });
    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
      main.classList.add('back-to-top-target');
      main.focus({ preventScroll: true });
    });
  })();

  /* ======================================================================
     6. Office hours: today's row, open-now pill, next holiday, earliest opening badges
     ====================================================================== */
  function officeStatus() {
    var now = localNow(), h = holidayOn(now.key) ? null : OFFICE_HOURS[now.day];
    if (h && now.mins >= toMin(h[0]) && now.mins < toMin(h[1])) {
      return { open: true, text: 'Office open · until ' + fmtTime(toMin(h[1])) };
    }
    for (var i = 0; i < 10; i++) {
      var key = addDays(now.key, i), hh = holidayOn(key) ? null : OFFICE_HOURS[weekday(key)];
      if (!hh || (i === 0 && now.mins >= toMin(hh[0]))) continue;
      var when = i === 0 ? 'today' : i === 1 ? 'tomorrow' : dateLabel(key, { weekday: 'long' });
      return { open: false, text: 'Office opens ' + when + ' at ' + fmtTime(toMin(hh[0])) };
    }
    return { open: false, text: 'Call for office hours' };
  }
  function nextHoliday(days) {
    var now = localNow();
    for (var i = 0; i <= days; i++) {
      var key = addDays(now.key, i), name = holidayOn(key);
      if (name && weekday(key) !== 0) return { key: key, name: name, inDays: i };
    }
    return null;
  }
  function renderStatus() {
    var now = localNow(), s = officeStatus();
    $$('[data-hours] [data-day]').forEach(function (row) {
      row.setAttribute('data-today', String(Number(row.getAttribute('data-day')) === now.day && !holidayOn(now.key)));
    });
    $$('[data-open-status]').forEach(function (el) {
      el.hidden = false;
      el.setAttribute('data-open', String(s.open));
      $('[data-open-text]', el).textContent = s.text;
    });
    var hol = nextHoliday(21);
    $$('[data-holiday-note]').forEach(function (el) {
      if (!hol) { el.hidden = true; return; }
      el.hidden = false;
      $('[data-holiday-text]', el).textContent = (hol.inDays === 0 ? 'Today' : longDate(hol.key)) + ' is ' + hol.name +
        ': our teams and office take the day off. Cleans that would fall on it move to the next working day.';
    });
    $$('[data-earliest]').forEach(function (el) {
      var zone = el.getAttribute('data-earliest');
      var o = earliestOpening(has(ZONES, zone) ? zone : 'tempe', 'standard');
      var text = $('[data-earliest-text]', el);
      if (!o) { el.hidden = true; return; }
      el.hidden = false;
      text.textContent = openingText(o, now.key);
    });
    $$('[data-cutoff]').forEach(function (el) { el.textContent = fmtTime(toMin(BOOKING.cutoff)); });
  }
  renderStatus();
  setInterval(renderStatus, 60000);

  /* ======================================================================
     7. Home: quick price widget
     ====================================================================== */
  (function () {
    var box = $('[data-quick-price]');
    if (!box) return;
    var beds, baths;
    function update() {
      var sel = { type: 'standard', freq: 'once', beds: beds.get(), baths: baths.get(), size: 'under-1000', pets: 'none', addons: [], eco: false };
      var one = quote(sel);
      var plan = quote(Object.assign({}, sel, { freq: 'biweekly' }));
      $('[data-quick-total]', box).textContent = money(one.total);
      $('[data-quick-plan]', box).textContent = money(plan.total);
      // Square footage is left for the booking form's home step, so it starts on the usual size.
      $('[data-quick-book]', box).setAttribute('href', 'book.html?beds=' + plan.sel.beds + '&baths=' + plan.sel.baths + '&freq=biweekly');
      $('[data-quick-more]', box).setAttribute('href', 'pricing.html?beds=' + plan.sel.beds + '&baths=' + plan.sel.baths);
    }
    beds = setupStepper($('[data-stepper="beds"]', box), bedLabel, update);
    baths = setupStepper($('[data-stepper="baths"]', box), bathLabel, update);
    afterRestore(function () { resetControls('[data-quick-price] input'); beds.set(beds.get(), true); baths.set(baths.get(), true); update(); });
    update();
  })();

  /* ======================================================================
     8. Pricing page: instant estimate
     ====================================================================== */
  function fillSelect(select, entries, value) {
    select.innerHTML = entries.map(function (e) {
      return '<option value="' + esc(e[0]) + '"' + (String(e[0]) === String(value) ? ' selected' : '') + '>' + esc(e[1]) + '</option>';
    }).join('');
    Array.prototype.forEach.call(select.options, function (o) { o.defaultSelected = o.selected; });
  }
  function sizeEntries() { return Object.keys(SIZES).map(function (k) { return [k, SIZES[k].label]; }); }

  // Prices written into the markup (data-price-of="addon:oven", "pets:one", "eco", "discount:weekly", "min:deep").
  $$('[data-price-of]').forEach(function (el) {
    var v = el.getAttribute('data-price-of').split(':');
    if (v[0] === 'addon' && has(ADDONS, v[1])) el.textContent = money(ADDONS[v[1]].price);
    else if (v[0] === 'pets' && has(PETS, v[1])) el.textContent = PETS[v[1]].price ? '+' + money(PETS[v[1]].price) : 'No charge';
    else if (v[0] === 'eco') el.textContent = '+' + money(ECO.price);
    else if (v[0] === 'discount' && has(FREQUENCIES, v[1])) el.textContent = Math.round(FREQUENCIES[v[1]].discount * 100) + '%';
    else if (v[0] === 'min' && has(CLEAN_TYPES, v[1])) el.textContent = money(CLEAN_TYPES[v[1]].min);
    else if (v[0] === 'from' && has(CLEAN_TYPES, v[1])) el.textContent = money(quote({ type: v[1], freq: 'once', beds: 1, baths: 1, size: 'under-1000' }).clean);
  });

  (function () {
    var form = $('[data-estimator]');
    if (!form) return;
    var size = $('#q-size', form);
    var beds, baths;
    function read() {
      return cleanSelection({
        type: ($('input[name="q-type"]:checked', form) || {}).value,
        freq: ($('input[name="q-freq"]:checked', form) || {}).value,
        beds: beds.get(), baths: baths.get(), size: size.value,
        pets: ($('input[name="q-pets"]:checked', form) || {}).value,
        addons: $$('input[name="q-addons"]:checked', form).map(function (i) { return i.value; }),
        eco: $('#q-eco', form).checked
      });
    }
    function apply(sel) {
      beds.set(sel.beds, true); baths.set(sel.baths, true); size.value = sel.size;
      $$('input[name="q-type"]', form).forEach(function (i) { i.checked = i.value === sel.type; });
      $$('input[name="q-freq"]', form).forEach(function (i) { i.checked = i.value === (sel.type === 'standard' ? sel.freq : 'once'); });
      $$('input[name="q-pets"]', form).forEach(function (i) { i.checked = i.value === sel.pets; });
      $$('input[name="q-addons"]', form).forEach(function (i) { i.checked = sel.addons.indexOf(i.value) !== -1; });
      $('#q-eco', form).checked = sel.eco;
    }
    function update(fromUser) {
      var raw = read(), q = quote(raw), sel = q.sel, type = CLEAN_TYPES[sel.type];
      // Recurring plans are standard cleans: other types are one-time visits.
      $$('input[name="q-freq"]', form).forEach(function (i) {
        i.disabled = sel.type !== 'standard' && i.value !== 'once';
        if (sel.type !== 'standard') i.checked = i.value === 'once';
      });
      $('[data-freq-note]', form).hidden = sel.type === 'standard';
      $$('input[name="q-addons"]', form).forEach(function (i) {
        var inc = type.includes.indexOf(i.value) !== -1;
        i.disabled = inc;
        var note = $('[data-included="' + i.value + '"]', form);
        if (note) note.hidden = !inc;
        var price = $('[data-price-of="addon:' + i.value + '"]', form);
        if (price) price.hidden = inc;
      });
      renderLines($('[data-est-lines]'), q);
      $('[data-est-total]').textContent = money(q.total);
      $('[data-est-per]').textContent = sel.freq === 'once' ? 'for this clean' : 'per visit, ' + FREQUENCIES[sel.freq].every;
      $('[data-est-hours]').textContent = hoursText(q.hours);
      var save = $('[data-est-save]');
      save.hidden = !q.discount;
      if (q.discount) save.textContent = 'You save ' + money(q.discount) + ' a visit, about ' + money(q.yearlySaving) + ' a year.';
      $('[data-est-book]').setAttribute('href', bookHref(sel));
      $('[data-est-summary]').textContent = type.label + ' · ' + bedLabel(sel.beds) + ', ' + bathLabel(sel.baths);
      if (fromUser) setParams(selectionToParams(sel));
    }
    fillSelect(size, sizeEntries(), DEFAULT_HOME.size);
    beds = setupStepper($('[data-stepper="beds"]', form), bedLabel, function () { update(true); });
    baths = setupStepper($('[data-stepper="baths"]', form), bathLabel, function () { update(true); });
    form.addEventListener('change', function () { update(true); });
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    var fromUrl = selectionFromParams();
    afterRestore(function () {
      resetControls('[data-estimator] input, [data-estimator] select');
      apply(fromUrl || cleanSelection(DEFAULT_HOME));
      update(false);
    });
    apply(fromUrl || cleanSelection(DEFAULT_HOME));
    update(false);
  })();

  /* ======================================================================
     9. Service area lookup (service-area.html, home)
     ====================================================================== */
  function zipAnswer(zip, type) {
    zip = String(zip || '').trim();
    if (!/^\d{5}$/.test(zip)) return { ok: false, invalid: true, text: 'Enter a 5-digit ZIP code, like 85283.' };
    if (!has(ZIPS, zip)) {
      return { ok: false, zip: zip, text: 'We don’t clean in ' + zip + ' yet. Our teams stay close to Tempe so they’re never late; call us and we’ll tell you if a team is nearby.' };
    }
    var z = ZIPS[zip], o = earliestOpening(z.zone, type || 'standard');
    return {
      ok: true, zip: zip, city: z.city, zone: z.zone, area: z.area,
      days: zoneDaysText(z.zone), opening: o,
      text: 'Yes, we clean in ' + zip + ' (' + z.city + ').'
    };
  }
  function renderZipResult(el, a, compact) {
    if (a.invalid) {
      el.innerHTML = '<p class="flex items-start gap-2 font-semibold text-coral-700">' + ICON.alert + '<span>' + esc(a.text) + '</span></p>';
      return;
    }
    if (!a.ok) {
      el.innerHTML = '<div class="rounded-2xl bg-lemon-50 p-4 ring-1 ring-lemon-200"><p class="flex items-start gap-2 font-semibold text-ink">' + ICON.pin + '<span>' + esc(a.text) + '</span></p>' +
        (compact ? '' : '<p class="mt-2 text-[.97rem]">Nearby ZIP codes we cover are listed below. <a class="text-link" href="contact.html?topic=area">Ask about your area</a></p>') + '</div>';
      return;
    }
    var today = localNow().key;
    el.innerHTML = '<div class="rounded-2xl bg-glass-50 p-4 ring-1 ring-glass-200"><p class="flex items-start gap-2 font-bold text-glass-800">' + ICON.check.replace('size-4', 'size-5 mt-0.5 shrink-0') + '<span>' + esc(a.text) + '</span></p>' +
      '<p class="mt-1.5 text-[.97rem]"><span class="font-semibold text-ink">' + esc(a.area) + '.</span> Teams visit ' + esc(a.city) + ' ' + esc(a.days) + '.</p>' +
      (a.opening ? '<p class="mt-2 flex items-center gap-2 text-[.97rem] text-ink">' + ICON.cal + '<span>Earliest opening: <strong data-zip-earliest>' + esc(openingText(a.opening, today)) + '</strong></span></p>' : '') +
      '<a class="btn btn-primary btn-sm mt-3" href="book.html?zip=' + a.zip + '">Book in ' + a.zip + '</a></div>';
  }
  $$('[data-zip-check]').forEach(function (form) {
    var input = $('input', form), out = $('[data-zip-result]', form), compact = form.hasAttribute('data-compact');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var a = zipAnswer(input.value);
      input.setAttribute('aria-invalid', String(!!a.invalid));
      renderZipResult(out, a, compact);
      out.hidden = false;
      if (!compact && a.zip) setParams({ zip: a.zip });
    });
    input.addEventListener('input', function () { input.value = input.value.replace(/\D/g, '').slice(0, 5); });
    var z = param('zip');
    if (!compact && z && /^\d{5}$/.test(z)) {
      input.value = z;
      renderZipResult(out, zipAnswer(z), compact);
      out.hidden = false;
    } else {
      afterRestore(function () { input.value = ''; });
    }
  });
  // ZIP chips on the service area page, grouped by zone.
  $$('[data-zone-zips]').forEach(function (el) {
    var zone = el.getAttribute('data-zone-zips');
    if (!has(ZONES, zone)) return;
    el.innerHTML = Object.keys(ZIPS).filter(function (z) { return ZIPS[z].zone === zone; }).map(function (z) {
      return '<li><a class="chip" href="service-area.html?zip=' + z + '#check" title="' + esc(ZIPS[z].area) + '"><span class="font-bold text-ink">' + z + '</span><span class="text-sm text-muted">' + esc(ZIPS[z].city) + '</span></a></li>';
    }).join('');
  });
  $$('[data-zone-days]').forEach(function (el) {
    var zone = el.getAttribute('data-zone-days');
    if (has(ZONES, zone)) el.textContent = zoneDaysText(zone);
  });
  $$('[data-zone-next]').forEach(function (el) {
    var zone = el.getAttribute('data-zone-next');
    if (!has(ZONES, zone)) return;
    var o = earliestOpening(zone, 'standard');
    el.textContent = o ? openingText(o, localNow().key) : 'Call us';
  });
  $$('[data-zip-count]').forEach(function (el) { el.textContent = String(Object.keys(ZIPS).length); });

  /* ======================================================================
     10. Services: room-by-room checklists with a clean-type filter, expand all and print
     ====================================================================== */
  (function () {
    var wrap = $('[data-checklists]');
    if (!wrap) return;
    var level = has(LEVELS, param('level')) ? param('level') : 'standard';
    function render() {
      var want = LEVELS[level];
      $$('[data-room]', wrap).forEach(function (room) {
        var key = room.getAttribute('data-room');
        if (!has(CHECKLIST, key)) return;
        var tasks = CHECKLIST[key].tasks, count = 0;
        $('[data-room-tasks]', room).innerHTML = tasks.map(function (t) {
          var ok = LEVELS[t.level] <= want;
          if (ok) count++;
          var badge = ok ? '' : t.addon
            ? '<span class="tag tag-lemon ml-auto shrink-0">Add-on ' + money(ADDONS[t.addon].price) + '</span>'
            : '<span class="tag tag-plain ml-auto shrink-0">' + (t.level === 'deep' ? 'Deep' : 'Move-out') + '</span>';
          return '<li class="flex items-start gap-3 py-2.5' + (ok ? '' : ' text-muted') + '">' +
            '<span class="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full ' + (ok ? 'bg-glass-600 text-white' : 'bg-mist-dark text-muted') + '">' + (ok ? ICON.check : ICON.dash) + '</span>' +
            '<span class="min-w-0 flex-1' + (ok ? ' text-ink' : '') + '">' + esc(t.text) + '<span class="sr-only">' + (ok ? ': included' : ': not included') + '</span></span>' + badge + '</li>';
        }).join('');
        $('[data-room-count]', room).textContent = count + ' of ' + plural(tasks.length, 'task');
      });
      $$('[data-level]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-level') === level)); });
      $$('[data-level-name]').forEach(function (el) { el.textContent = CLEAN_TYPES[level].label.toLowerCase(); });
    }
    $$('[data-level]').forEach(function (b) {
      b.addEventListener('click', function () {
        level = b.getAttribute('data-level');
        setParams({ level: level === 'standard' ? '' : level });
        render();
      });
    });
    var rooms = $$('details[data-room]', wrap);
    $('[data-expand-all]').addEventListener('click', function () {
      var open = rooms.some(function (r) { return !r.open; });
      rooms.forEach(function (r) { r.open = open; });
      this.textContent = open ? 'Collapse all' : 'Expand all';
    });
    $('[data-print]').addEventListener('click', function () {
      rooms.forEach(function (r) { r.open = true; });
      $('[data-expand-all]').textContent = 'Collapse all';
      window.print();
    });
    render();
  })();

  /* ======================================================================
     11. Recurring plans: savings by home size and the next visits preview
     ====================================================================== */
  (function () {
    var box = $('[data-plan-savings]');
    if (!box) return;
    var size = $('#p-size', box), beds, baths;
    function update() {
      var base = { type: 'standard', beds: beds.get(), baths: baths.get(), size: size.value, pets: 'none', addons: [], eco: false };
      var once = quote(Object.assign({}, base, { freq: 'once' }));
      $('[data-plan-once]', box).textContent = money(once.total);
      ['weekly', 'biweekly', 'monthly'].forEach(function (f) {
        var q = quote(Object.assign({}, base, { freq: f }));
        $('[data-plan-price="' + f + '"]', box).textContent = money(q.total);
        $('[data-plan-save="' + f + '"]', box).textContent = money(q.yearlySaving);
        $('[data-plan-book="' + f + '"]', box).setAttribute('href', bookHref(q.sel));
      });
    }
    fillSelect(size, sizeEntries(), DEFAULT_HOME.size);
    beds = setupStepper($('[data-stepper="beds"]', box), bedLabel, update);
    baths = setupStepper($('[data-stepper="baths"]', box), bathLabel, update);
    size.addEventListener('change', update);
    afterRestore(function () { resetControls('[data-plan-savings] input, [data-plan-savings] select'); beds.set(beds.get(), true); baths.set(baths.get(), true); update(); });
    update();
  })();

  /* Next visits for a plan: the first chosen weekday on or after the first bookable day, then every 1, 2
     or 4 weeks. A visit that falls on a holiday moves to the next working day (never a Sunday). */
  function planVisits(freq, day, count) {
    var now = localNow(), key = firstBookableKey(now);
    while (weekday(key) !== day) key = addDays(key, 1);
    var out = [];
    for (var i = 0; i < count; i++) {
      var planned = addDays(key, i * FREQUENCIES[freq].weeks * 7), actual = planned;
      while (!isWorkDay(actual)) actual = addDays(actual, 1);
      out.push({ planned: planned, actual: actual, reason: actual !== planned ? holidayOn(planned) : '' });
    }
    return out;
  }
  (function () {
    var box = $('[data-plan-visits]');
    if (!box) return;
    var freqSel = $('#v-freq', box), daySel = $('#v-day', box), list = $('[data-visit-list]', box);
    function update() {
      var freq = has(FREQUENCIES, freqSel.value) && freqSel.value !== 'once' ? freqSel.value : 'biweekly';
      var day = Number(daySel.value);
      if (!(day >= 1 && day <= 6)) day = 2;
      var visits = planVisits(freq, day, 6), today = localNow().key;
      list.innerHTML = visits.map(function (v, i) {
        return '<li class="flex items-center gap-4 rounded-2xl bg-white p-3.5 ring-1 ring-line">' +
          '<span class="grid size-12 shrink-0 place-items-center rounded-xl ' + (i === 0 ? 'bg-lemon-200 text-ink' : 'bg-glass-50 text-glass-800') + ' font-display text-lg">' + Number(v.actual.slice(8)) + '</span>' +
          '<span class="min-w-0"><span class="block font-bold text-ink">' + esc(i === 0 ? 'First visit · ' + relativeDay(v.actual, today) : 'Visit ' + (i + 1)) + '</span>' +
          '<span class="block text-[.95rem]">' + esc(longDate(v.actual)) + '</span>' +
          (v.reason ? '<span class="mt-0.5 block text-sm font-semibold text-coral-700">Moved from ' + esc(shortDate(v.planned)) + ' (' + esc(v.reason) + ')</span>' : '') +
          '</span></li>';
      }).join('');
      $('[data-visit-summary]', box).textContent = FREQUENCIES[freq].label + ' on ' + dateLabel(visits[0].planned, { weekday: 'long' }) + 's';
    }
    freqSel.addEventListener('change', update);
    daySel.addEventListener('change', update);
    afterRestore(function () { resetControls('[data-plan-visits] select'); update(); });
    update();
  })();

  /* ======================================================================
     12. FAQ: topic filter and search
     ====================================================================== */
  (function () {
    var wrap = $('[data-faq]');
    if (!wrap) return;
    var items = $$('[data-faq-item]', wrap), search = $('#faq-search'), status = $('[data-faq-status]'), empty = $('[data-faq-empty]');
    var topics = $$('[data-topic-filter]').map(function (b) { return b.getAttribute('data-topic-filter'); });
    var topic = param('topic');
    if (topics.indexOf(topic) === -1) topic = 'all';
    function render(fromUser) {
      var q = search.value.trim().toLowerCase(), shown = 0;
      items.forEach(function (it) {
        var okTopic = topic === 'all' || it.getAttribute('data-faq-item') === topic;
        var okText = !q || it.textContent.toLowerCase().indexOf(q) !== -1;
        it.hidden = !(okTopic && okText);
        if (!it.hidden) shown++;
        if (q && !it.hidden && fromUser) it.open = true;
      });
      $$('[data-topic-filter]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-topic-filter') === topic)); });
      empty.hidden = shown > 0;
      status.textContent = shown === items.length ? 'Showing all ' + plural(items.length, 'question')
        : shown ? 'Showing ' + shown + ' of ' + plural(items.length, 'question') : 'No questions match';
    }
    $$('[data-topic-filter]').forEach(function (b) {
      b.addEventListener('click', function () {
        topic = b.getAttribute('data-topic-filter');
        setParams({ topic: topic === 'all' ? '' : topic });
        render(true);
      });
    });
    search.addEventListener('input', function () { render(true); });
    $('[data-faq-clear]').addEventListener('click', function () {
      search.value = ''; topic = 'all'; setParams({ topic: '' }); render(false); search.focus();
    });
    afterRestore(function () { search.value = ''; render(false); });
    render(false);
  })();

  /* ======================================================================
     13. Booking: five steps, live summary, availability, ZIP check and a saved draft
     ====================================================================== */
  (function () {
    var form = $('[data-booking]');
    if (!form) return;
    var steps = $$('[data-step]', form), tabs = $$('[data-step-tab]'), current = 1, dayPage = 0;
    var beds = $('#b-beds', form), baths = $('#b-baths', form), size = $('#b-size', form);
    var zipInput = $('#b-zip', form), dateInput = $('#b-date', form), windowInput = $('#b-window', form);
    var TEXT_FIELDS = ['street', 'unit', 'name', 'email', 'phone', 'access-notes', 'notes'];
    var restoring = false;

    fillSelect(beds, BEDROOMS.map(function (n) { return [n, bedLabel(n)]; }), DEFAULT_HOME.beds);
    fillSelect(baths, BATHROOMS.map(function (n) { return [n, bathLabel(n)]; }), DEFAULT_HOME.baths);
    fillSelect(size, sizeEntries(), DEFAULT_HOME.size);

    function radio(name) { var r = $('input[name="' + name + '"]:checked', form); return r ? r.value : ''; }
    function setRadio(name, value) { $$('input[name="' + name + '"]', form).forEach(function (i) { i.checked = i.value === value; }); }
    function selection() {
      return cleanSelection({
        type: radio('type'), freq: radio('freq'), beds: beds.value, baths: baths.value, size: size.value, pets: radio('pets'),
        addons: $$('input[name="addons"]:checked', form).map(function (i) { return i.value; }), eco: $('#b-eco', form).checked
      });
    }
    function applySelection(sel) {
      setRadio('type', sel.type); setRadio('freq', sel.freq); setRadio('pets', sel.pets);
      beds.value = String(sel.beds); baths.value = String(sel.baths); size.value = sel.size;
      $$('input[name="addons"]', form).forEach(function (i) { i.checked = sel.addons.indexOf(i.value) !== -1; });
      $('#b-eco', form).checked = sel.eco;
    }
    function zipInfo() { var z = zipInput.value.trim(); return has(ZIPS, z) ? { zip: z, city: ZIPS[z].city, zone: ZIPS[z].zone } : null; }

    /* ---------- Errors ---------- */
    function setError(field, msg) {
      var id = field.id + '-error', el = document.getElementById(id);
      if (!msg) {
        field.removeAttribute('aria-invalid');
        if (el) el.remove();
        var d = (field.getAttribute('aria-describedby') || '').split(' ').filter(function (x) { return x && x !== id; }).join(' ');
        if (d) field.setAttribute('aria-describedby', d); else field.removeAttribute('aria-describedby');
        return;
      }
      field.setAttribute('aria-invalid', 'true');
      if (!el) {
        el = document.createElement('p');
        el.id = id;
        el.className = 'field-error';
        var anchor = field.closest('[data-field]') || field;
        anchor.appendChild(el);
      }
      el.innerHTML = ICON.alert + '<span>' + esc(msg) + '</span>';
      var ids = (field.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
      if (ids.indexOf(id) === -1) ids.push(id);
      field.setAttribute('aria-describedby', ids.join(' '));
    }
    function groupError(name, msg) {
      var box = $('[data-group-error="' + name + '"]', form);
      if (!box) return;
      box.hidden = !msg;
      box.innerHTML = msg ? ICON.alert + '<span>' + esc(msg) + '</span>' : '';
    }

    /* ---------- Step 1 and 3: options that depend on the clean type ---------- */
    function syncOptions() {
      var sel = selection(), type = CLEAN_TYPES[sel.type];
      $$('input[name="freq"]', form).forEach(function (i) {
        i.disabled = sel.type !== 'standard' && i.value !== 'once';
      });
      if (sel.type !== 'standard') setRadio('freq', 'once');
      $('[data-freq-note]', form).hidden = sel.type === 'standard';
      $$('input[name="addons"]', form).forEach(function (i) {
        var inc = type.includes.indexOf(i.value) !== -1;
        i.disabled = inc;
        if (inc) i.checked = false;
        var note = $('[data-included="' + i.value + '"]', form);
        if (note) note.hidden = !inc;
        var price = $('[data-price-of="addon:' + i.value + '"]', form);
        if (price) price.hidden = inc;
      });
    }

    /* ---------- Step 4: ZIP, days and windows ---------- */
    function renderZip() {
      var out = $('[data-booking-zip]', form), z = zipInput.value.trim();
      var picker = $('[data-when]', form);
      // The city comes from the ZIP code, so clear it until the ZIP is one we clean in.
      $('#b-city', form).value = '';
      if (!z) { out.hidden = true; picker.hidden = true; return; }
      var a = zipAnswer(z, selection().type);
      out.hidden = false;
      if (a.invalid) {
        out.innerHTML = '';
        picker.hidden = true;
        return;
      }
      if (!a.ok) {
        out.innerHTML = '<p class="flex items-start gap-2 rounded-2xl bg-lemon-50 p-3.5 font-semibold text-ink ring-1 ring-lemon-200">' + ICON.pin + '<span>' + esc(a.text) + ' <a class="text-link" href="service-area.html">See where we clean</a></span></p>';
        picker.hidden = true;
        return;
      }
      out.innerHTML = '<p class="flex items-start gap-2 rounded-2xl bg-glass-50 p-3.5 font-semibold text-glass-800 ring-1 ring-glass-200">' + ICON.check.replace('size-4', 'size-5 mt-0.5 shrink-0') +
        '<span>' + esc(a.city) + ', ' + esc(a.area) + '. Teams visit ' + esc(a.days) + '.</span></p>';
      picker.hidden = false;
      $('#b-city', form).value = a.city;
    }
    function renderDays() {
      var grid = $('[data-days]', form), info = zipInfo();
      if (!info) { grid.innerHTML = ''; return; }
      var now = localNow(), type = selection().type, start = addDays(firstBookableKey(now), 0);
      // Start the pages on the first bookable day.
      var first = addDays(start, dayPage * BOOKING.daysPerPage);
      var html = '';
      for (var i = 0; i < BOOKING.daysPerPage; i++) {
        var key = addDays(first, i), problem = dayProblem(key, info.zone, type, now);
        var n = problem ? 0 : openWindows(key, info.zone, type).length;
        var label = longDate(key) + (problem ? ', ' + (problem === 'Not in area' ? 'no team in your area that day' : problem.toLowerCase()) : ', ' + plural(n, 'opening'));
        html += '<button type="button" class="day" data-day="' + key + '" aria-pressed="' + String(dateInput.value === key) + '" aria-label="' + esc(label) + '"' + (problem ? ' disabled' : '') + '>' +
          '<small aria-hidden="true">' + esc(dateLabel(key, { weekday: 'short' })) + '</small><span class="day-num" aria-hidden="true">' + Number(key.slice(8)) + '</span>' +
          '<small aria-hidden="true">' + esc(problem ? (problem === 'Not in area' ? 'No team' : problem) : dateLabel(key, { month: 'short' })) + '</small></button>';
      }
      grid.innerHTML = html;
      $('[data-days-range]', form).textContent = shortDate(first) + ' – ' + shortDate(addDays(first, BOOKING.daysPerPage - 1));
      $('[data-days-prev]', form).disabled = dayPage === 0;
      $('[data-days-next]', form).disabled = dayPage >= BOOKING.pages - 1;
    }
    function renderWindows() {
      var box = $('[data-windows]', form), info = zipInfo(), key = dateInput.value;
      var label = $('[data-windows-label]', form);
      if (!info || !key) { box.innerHTML = ''; label.textContent = 'Pick a day to see arrival windows.'; return; }
      var type = selection().type;
      label.textContent = 'Arrival windows on ' + longDate(key);
      box.innerHTML = windowsOn(key, type).map(function (s) {
        var taken = windowTaken(key, s, info.zone);
        return '<button type="button" class="slot px-3" data-window="' + s + '" aria-pressed="' + String(windowInput.value === s) + '"' + (taken ? ' disabled aria-label="' + esc(WINDOWS[s].label + ', booked') + '"' : '') + '>' + esc(WINDOWS[s].label) + '</button>';
      }).join('');
    }
    // Drop a chosen day or window that no longer fits (a new ZIP, clean type or date).
    function checkWhen() {
      var info = zipInfo(), type = selection().type, now = localNow();
      if (dateInput.value && (!info || !validKey(dateInput.value) || dayProblem(dateInput.value, info.zone, type, now))) { dateInput.value = ''; windowInput.value = ''; }
      if (windowInput.value && (!dateInput.value || openWindows(dateInput.value, info ? info.zone : '', type).indexOf(windowInput.value) === -1)) windowInput.value = '';
    }
    $('[data-days]', form).addEventListener('click', function (e) {
      var b = e.target.closest('[data-day]');
      if (!b || b.disabled) return;
      dateInput.value = b.getAttribute('data-day');
      windowInput.value = '';
      groupError('date', '');
      renderDays(); renderWindows(); update();
      var first = $('[data-window]:not(:disabled)', form);
      if (first) first.focus();
    });
    $('[data-windows]', form).addEventListener('click', function (e) {
      var b = e.target.closest('[data-window]');
      if (!b || b.disabled) return;
      windowInput.value = b.getAttribute('data-window');
      groupError('window', '');
      renderWindows(); update();
    });
    $('[data-days-prev]', form).addEventListener('click', function () { dayPage = Math.max(0, dayPage - 1); renderDays(); });
    $('[data-days-next]', form).addEventListener('click', function () { dayPage = Math.min(BOOKING.pages - 1, dayPage + 1); renderDays(); });
    zipInput.addEventListener('input', function () {
      zipInput.value = zipInput.value.replace(/\D/g, '').slice(0, 5);
      setError(zipInput, '');
      checkWhen(); renderZip(); renderDays(); renderWindows(); update();
    });

    /* ---------- Summary ---------- */
    function update() {
      var q = quote(selection()), sel = q.sel;
      renderLines($('[data-sum-lines]'), q);
      $$('[data-sum-total]').forEach(function (el) { el.textContent = money(q.total); });
      $('[data-sum-per]').textContent = sel.freq === 'once' ? 'for this clean' : 'per visit, ' + FREQUENCIES[sel.freq].every;
      $('[data-sum-hours]').textContent = hoursText(q.hours);
      var info = zipInfo();
      $('[data-sum-when]').textContent = dateInput.value && windowInput.value
        ? longDate(dateInput.value) + ', arriving ' + WINDOWS[windowInput.value].label
        : dateInput.value ? longDate(dateInput.value) + ', pick a window' : 'Not picked yet';
      $('[data-sum-where]').textContent = info ? info.city + ' ' + info.zip : 'Add your ZIP code in step 4';
      if (!restoring) saveDraft();
    }

    /* ---------- Draft ---------- */
    function draftData() {
      var data = { v: 1, step: current, sel: selection(), zip: zipInput.value.trim(), date: dateInput.value, window: windowInput.value, access: radio('access'), saved: Date.now() };
      TEXT_FIELDS.forEach(function (f) { var el = $('#b-' + f, form); data[f] = el ? el.value.slice(0, 500) : ''; });
      return data;
    }
    function isBlankDraft(d) {
      return d.step === 1 && !d.zip && TEXT_FIELDS.every(function (f) { return !d[f]; });
    }
    function saveDraft() {
      var d = draftData();
      if (isBlankDraft(d)) return;
      writeJSON(BOOKING.draftKey, d);
      var st = $('[data-draft-status]');
      st.hidden = false;
      $('[data-draft-where]').textContent = safeStorage.lasts(BOOKING.draftKey) ? 'Draft saved on this device at' : 'Draft kept for this visit only, at';
      $('[data-draft-time]').textContent = fmtTime(localNowMinutes());
    }
    function localNowMinutes() { return localNow().mins; }
    function loadDraft() {
      var d = readJSON(BOOKING.draftKey);
      if (!d || typeof d !== 'object' || d.v !== 1) return null;
      var out = { sel: cleanSelection(d.sel) };
      out.step = [1, 2, 3, 4, 5].indexOf(d.step) !== -1 ? d.step : 1;
      out.zip = typeof d.zip === 'string' && has(ZIPS, d.zip) ? d.zip : '';
      out.date = typeof d.date === 'string' && validKey(d.date) ? d.date : '';
      out.window = typeof d.window === 'string' && has(WINDOWS, d.window) ? d.window : '';
      out.access = typeof d.access === 'string' && $$('input[name="access"]', form).some(function (i) { return i.value === d.access; }) ? d.access : '';
      out.saved = typeof d.saved === 'number' && isFinite(d.saved) ? d.saved : 0;
      TEXT_FIELDS.forEach(function (f) { out[f] = typeof d[f] === 'string' ? d[f].slice(0, 500) : ''; });
      return out;
    }
    function applyDraft(d) {
      restoring = true;
      applySelection(d.sel);
      syncOptions();
      zipInput.value = d.zip;
      dateInput.value = d.date;
      windowInput.value = d.window;
      setRadio('access', d.access || 'home');
      TEXT_FIELDS.forEach(function (f) { var el = $('#b-' + f, form); if (el) el.value = d[f]; });
      checkWhen();
      if (dateInput.value) {
        var diff = Math.round((Date.UTC.apply(null, ymd(dateInput.value)) - Date.UTC.apply(null, ymd(firstBookableKey(localNow())))) / 864e5);
        dayPage = Math.max(0, Math.min(BOOKING.pages - 1, Math.floor(diff / BOOKING.daysPerPage)));
      }
      renderZip(); renderDays(); renderWindows();
      restoring = false;
      // A date that's gone takes the visitor back to step 4 at most.
      var step = d.step;
      if (d.date && !dateInput.value && step > 4) step = 4;
      showStep(step, false);
      update();
    }
    function ymd(key) { var d = key.split('-').map(Number); return [d[0], d[1] - 1, d[2]]; }
    function draftSummary(d) {
      var parts = [CLEAN_TYPES[d.sel.type].label, bedLabel(d.sel.beds) + ', ' + bathLabel(d.sel.baths)];
      if (d.zip) parts.push(ZIPS[d.zip].city + ' ' + d.zip);
      if (d.date) parts.push(shortDate(d.date));
      return parts.join(' · ');
    }

    /* ---------- Steps ---------- */
    function showStep(n, focus) {
      current = n;
      steps.forEach(function (s) { s.hidden = Number(s.getAttribute('data-step')) !== n; });
      tabs.forEach(function (t) {
        var i = Number(t.getAttribute('data-step-tab'));
        t.setAttribute('data-state', i === n ? 'current' : i < n ? 'done' : 'todo');
        if (i === n) t.setAttribute('aria-current', 'step'); else t.removeAttribute('aria-current');
      });
      $('[data-step-count]').textContent = 'Step ' + n + ' of ' + steps.length;
      if (focus) {
        var h = $('[data-step="' + n + '"] [data-step-title]', form);
        if (h) { h.focus({ preventScroll: true }); form.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' }); }
      }
    }
    function validate(n) {
      var firstBad = null;
      function bad(field, msg) { setError(field, msg); if (!firstBad) firstBad = field; }
      if (n === 1) {
        if (!radio('type')) { groupError('type', 'Choose a type of clean.'); firstBad = $('input[name="type"]', form); } else groupError('type', '');
      }
      if (n === 4) {
        var z = zipInput.value.trim();
        if (!/^\d{5}$/.test(z)) bad(zipInput, 'Enter your 5-digit ZIP code.');
        else if (!has(ZIPS, z)) bad(zipInput, 'We don’t clean in ' + z + ' yet. Check the service area page for nearby ZIP codes.');
        else setError(zipInput, '');
        if (!firstBad) {
          if (!dateInput.value) { groupError('date', 'Pick a day for your clean.'); firstBad = $('[data-day]:not(:disabled)', form); }
          else if (!windowInput.value) { groupError('window', 'Pick an arrival window.'); firstBad = $('[data-window]:not(:disabled)', form); }
        }
      }
      if (n === 5) {
        var street = $('#b-street', form), name = $('#b-name', form), email = $('#b-email', form), phone = $('#b-phone', form), agree = $('#b-agree', form);
        if (street.value.trim().length < 4) bad(street, 'Enter the street address.'); else setError(street, '');
        if (name.value.trim().length < 2) bad(name, 'Enter your name.'); else setError(name, '');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) bad(email, 'Enter an email address like you@example.com.'); else setError(email, '');
        if (phone.value.replace(/\D/g, '').length < 10) bad(phone, 'Enter a phone number with area code.'); else setError(phone, '');
        if (!agree.checked) bad(agree, 'Please confirm you’ve read the change and cancellation terms.'); else setError(agree, '');
      }
      if (firstBad) { firstBad.focus(); return false; }
      return true;
    }
    form.addEventListener('click', function (e) {
      var next = e.target.closest('[data-next]'), back = e.target.closest('[data-back]');
      if (next) {
        if (!validate(current)) return;
        if (current === 3) { renderZip(); renderDays(); renderWindows(); }
        showStep(Math.min(steps.length, current + 1), true);
        update();
      } else if (back) {
        showStep(Math.max(1, current - 1), true);
        update();
      }
    });
    form.addEventListener('change', function (e) {
      if (e.target.name === 'type') { syncOptions(); checkWhen(); renderZip(); renderDays(); renderWindows(); groupError('type', ''); }
      if (e.target.type === 'checkbox' || e.target.type === 'radio') setError(e.target, '');
      update();
    });
    form.addEventListener('input', function (e) {
      if (e.target.getAttribute('aria-invalid') === 'true' && e.target !== zipInput) setError(e.target, '');
      if (TEXT_FIELDS.indexOf((e.target.id || '').replace('b-', '')) !== -1) update();
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      for (var s = 1; s <= steps.length; s++) {
        if (!validate(s)) { showStep(s, false); validate(s); return; }
      }
      var q = quote(selection()), ref = makeRef(BUSINESS.refPrefix);
      /* Connect here: send new FormData(form) (plus the quote) to your booking system or a form service with
         fetch(), and show the confirmation below only when it answers OK. See DOCS.md, "Forms". */
      var name = $('#b-name', form).value.trim().split(/\s+/)[0];
      var done = $('[data-booking-done]');
      $('[data-done-ref]', done).textContent = ref;
      $('[data-done-name]', done).textContent = name;
      $('[data-done-when]', done).textContent = longDate(dateInput.value) + ', arriving ' + WINDOWS[windowInput.value].label;
      $('[data-done-what]', done).textContent = CLEAN_TYPES[q.sel.type].label + (q.sel.freq !== 'once' ? ', ' + FREQUENCIES[q.sel.freq].every : '');
      $('[data-done-total]', done).textContent = money(q.total);
      $('[data-done-where]', done).textContent = $('#b-street', form).value.trim() + ', ' + ZIPS[zipInput.value].city + ', AZ ' + zipInput.value;
      $('[data-done-email]', done).textContent = $('#b-email', form).value.trim();
      safeStorage.removeItem(BOOKING.draftKey);
      $('[data-booking-wrap]').hidden = true;
      $('[data-draft-banner]').hidden = true;
      done.hidden = false;
      var title = $('[data-done-title]', done);
      title.focus({ preventScroll: true });
      done.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
    });

    /* ---------- Start: URL values, then an offer to restore a saved draft ---------- */
    function start() {
      restoring = true;
      resetControls('[data-booking] input, [data-booking] select, [data-booking] textarea');
      var fromUrl = selectionFromParams();
      applySelection(fromUrl || cleanSelection(DEFAULT_HOME));
      var z = param('zip');
      if (z && /^\d{5}$/.test(z)) zipInput.value = z;
      dateInput.value = ''; windowInput.value = '';
      syncOptions();
      renderZip(); renderDays(); renderWindows();
      restoring = false;
      showStep(1, false);
      var draft = loadDraft(), banner = $('[data-draft-banner]');
      if (draft) {
        banner.hidden = false;
        $('[data-draft-text]', banner).textContent = draftSummary(draft);
        $('[data-draft-resume]', banner).onclick = function () { applyDraft(draft); banner.hidden = true; toast('Welcome back. Your booking is just as you left it.'); };
        $('[data-draft-discard]', banner).onclick = function () { safeStorage.removeItem(BOOKING.draftKey); banner.hidden = true; $('[data-draft-status]').hidden = true; toast('Draft cleared. Starting fresh.'); };
      } else banner.hidden = true;
      restoring = true; update(); restoring = false;
    }
    afterRestore(start);
    start();
  })();

  /* ======================================================================
     14. Simple forms: contact, apply, newsletter
     ====================================================================== */
  function fieldError(field, msg) {
    var id = field.id + '-error', el = document.getElementById(id);
    if (!msg) {
      field.removeAttribute('aria-invalid');
      if (el) el.remove();
      if (field.getAttribute('aria-describedby') === id) field.removeAttribute('aria-describedby');
      return;
    }
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', id);
    if (!el) {
      el = document.createElement('p');
      el.id = id;
      el.className = 'field-error';
      (field.closest('[data-field]') || field.parentNode).appendChild(el);
    }
    el.innerHTML = ICON.alert + '<span>' + esc(msg) + '</span>';
  }
  function checkField(f) {
    var v = (f.value || '').trim();
    if (f.type === 'checkbox') return f.required && !f.checked ? 'Please tick this box to continue.' : '';
    if (f.required && !v) return f.getAttribute('data-required-msg') || 'This field is required.';
    if (v && f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Enter an email address like you@example.com.';
    if (v && f.type === 'tel' && v.replace(/\D/g, '').length < 10) return 'Enter a phone number with area code.';
    var min = Number(f.getAttribute('data-minlength') || 0);
    if (v && min && v.length < min) return 'Please write at least ' + min + ' characters.';
    return '';
  }
  $$('form[data-validate]').forEach(function (form) {
    var fields = $$('input, select, textarea', form).filter(function (f) { return f.type !== 'hidden' && f.type !== 'submit'; });
    var ok = $('[data-success]', form.parentNode) || $('[data-success]', form);
    fields.forEach(function (f) {
      f.addEventListener('input', function () { if (f.getAttribute('aria-invalid') === 'true') fieldError(f, checkField(f)); });
      f.addEventListener('change', function () { if (f.getAttribute('aria-invalid') === 'true') fieldError(f, checkField(f)); });
    });
    // Groups of checkboxes where at least one is needed (data-need-one on the fieldset).
    function groupsOk() {
      var good = true;
      $$('[data-need-one]', form).forEach(function (g) {
        var any = $$('input[type="checkbox"]', g).some(function (c) { return c.checked; });
        var msg = $('[data-need-one-error]', g);
        msg.hidden = any;
        msg.innerHTML = any ? '' : ICON.alert + '<span>' + esc(g.getAttribute('data-need-one')) + '</span>';
        if (!any && good) { good = false; $('input[type="checkbox"]', g).focus(); }
      });
      return good;
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = null;
      fields.forEach(function (f) { var m = checkField(f); fieldError(f, m); if (m && !first) first = f; });
      if (first) { first.focus(); return; }
      if (!groupsOk()) return;
      /* Connect here: send new FormData(form) to your form service with fetch() and show the success
         message only when it answers OK. See DOCS.md, "Forms". */
      var nameField = $('[name="name"]', form);
      var first_ = nameField ? nameField.value.trim().split(/\s+/)[0] : '';
      var msg = (form.getAttribute('data-success-text') || 'Thanks!').replace('{ref}', makeRef(BUSINESS.refPrefix)).replace('{name}', first_);
      if (form.hasAttribute('data-replace')) {
        var panel = $('[data-success-panel]', form.parentNode);
        $('[data-success-message]', panel).textContent = msg;
        form.hidden = true;
        panel.hidden = false;
        $('[data-success-title]', panel).focus();
      } else {
        ok.textContent = msg;
        ok.hidden = false;
        form.reset();
      }
    });
  });
  // ?topic= preselects the contact form topic.
  (function () {
    var sel = $('#c-topic');
    if (!sel) return;
    var t = param('topic');
    var match = Array.prototype.some.call(sel.options, function (o) { return o.value === t; });
    afterRestore(function () { resetControls('[data-contact-form] input, [data-contact-form] select, [data-contact-form] textarea'); if (match) sel.value = t; });
    if (match) sel.value = t;
  })();
})();
