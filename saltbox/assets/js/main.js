/* Saltbox — site script
 * Vanilla JavaScript, no dependencies. Content lives in assets/js/data.js (window.SALTBOX).
 * Sections:
 *  1. Settings that aren't content (storage keys, the ?now= preview switch)
 *  2. Helpers (formatting, safe storage, URL parameters, announcements)
 *  3. Time: Central "today", federal holidays
 *  4. Quantities: fractions, scaling, US and metric units
 *  5. Drawn art: dishes, produce and portraits
 *  6. Menu, header, scroll reveal, copyright year and date fills
 *  7. Saved recipes (hearts, header count, saved.html)
 *  8. Recipe cards and lists
 *  9. The recipe card: servings, units, checklists, timers, nutrition, print
 * 10. Cook mode (with the Screen Wake Lock API)
 * 11. Recipe page (recipe.html?r=<id>)
 * 12. Recipe index: filters, search and counts (recipes.html)
 * 13. Home: dinner picker, in season now, latest recipes, next class
 * 14. Meal plan and shopping list (plan.html)
 * 15. Form helper
 * 16. Classes, newsletter and comment forms
 * 17. Boot
 */
(function () {
  'use strict';

  var D = window.SALTBOX;
  if (!D) return;

  /* ------------------------------------------------------------------
   * 1. Settings
   * ------------------------------------------------------------------ */
  // localStorage keys. Values are validated when read (see DOCS.md, "Saved data").
  var KEYS = {
    saved: 'saltbox:saved', // ["gumbo", "pralines"]: saved recipe ids, newest first
    plan: 'saltbox:plan',   // { "2026-12-08": { "r": "gumbo", "s": 8 } }: the meal plan, by date
    list: 'saltbox:list',   // { "checked": ["onion|c", "flour|v"] }: ticked shopping-list items
    units: 'saltbox:units'  // "us" or "metric": the unit switch on recipe cards and the shopping list
  };

  // Everything a visitor reads as "now" is worked out from today in Central time: the date in the header, what is in
  // season, the dinner pick, the meal-plan week, class dates and the next newsletter date.
  // A preview parameter ?now=YYYY-MM-DDTHH:MM (Central) pretends it is another moment, for reviews and screenshots.
  // Set to false on a live site if you prefer.
  var ALLOW_NOW_PARAM = true;

  var MAX_SERVINGS = 48;   // the servings scaler and the meal plan accept 1 to 48
  var PLAN_DAYS = 7;       // the meal plan covers today and the next six days

  var WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  /* ------------------------------------------------------------------
   * 2. Helpers
   * ------------------------------------------------------------------ */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var has = function (obj, key) { return typeof key === 'string' && Object.prototype.hasOwnProperty.call(obj, key); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function groupThousands(s) { return s.replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function num(n) {
    var parts = String(n).split('.');
    return groupThousands(parts[0]) + (parts[1] ? '.' + parts[1] : '');
  }
  function plural(n, one, many) { return num(n) + ' ' + (n === 1 ? one : (many || one + 's')); }
  function money(n) { return '$' + groupThousands(String(Math.round(n))); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }
  function announce(msg) {
    var r = $('#live-region');
    if (!r || !msg) return;
    r.textContent = '';
    setTimeout(function () { r.textContent = msg; }, 40);
  }
  // A reference like "SB-4821" (four digits, never starting with 0).
  function refCode(prefix) { return prefix + '-' + (1000 + Math.floor(Math.random() * 9000)); }
  // "35 min", "1 hr 30 min", "3 hr".
  function duration(min) {
    var h = Math.floor(min / 60), m = min % 60;
    if (!h) return m + ' min';
    return h + ' hr' + (m ? ' ' + m + ' min' : '');
  }
  // For screen readers and long labels: "1 hour 30 minutes".
  function durationLong(min) {
    var h = Math.floor(min / 60), m = min % 60;
    var out = [];
    if (h) out.push(plural(h, 'hour'));
    if (m || !h) out.push(plural(m, 'minute'));
    return out.join(' ');
  }
  // Lowercase, accents removed: "Étouffée" matches "etouffee".
  function fold(s) {
    s = String(s).toLowerCase();
    try { s = s.normalize('NFD').replace(/[̀-ͯ]/g, ''); } catch (e) { /* old browsers */ }
    return s;
  }

  /* After Back or a reload the browser may put values it remembers into fields once this script has run, without
     telling it. afterRestore(fix) runs `fix` when the page was loaded afresh (not when it comes back whole from the
     back/forward cache); resetControls(selector) sets those controls back to the values in the markup. */
  function afterRestore(fix) {
    window.addEventListener('pageshow', function (e) { if (!e.persisted) fix(); });
  }
  function resetControls(selector) {
    $$(selector).forEach(function (el) {
      if (el.tagName === 'SELECT') Array.prototype.forEach.call(el.options, function (o) { o.selected = o.defaultSelected; });
      else if (el.type === 'checkbox' || el.type === 'radio') el.checked = el.defaultChecked;
      else el.value = el.defaultValue;
    });
  }

  // localStorage, or an in-memory stand-in when storage is blocked (sandboxed iframes, strict privacy).
  var safeStorage = (function () {
    var local = null;
    try { local = window.localStorage; local.getItem('_'); } catch (e) { local = null; }
    var memory = Object.create(null);
    return {
      getItem: function (key) {
        if (key in memory) return memory[key];
        try { return local ? local.getItem(key) : null; } catch (e) { return null; }
      },
      setItem: function (key, value) {
        if (local) {
          try { local.setItem(key, String(value)); delete memory[key]; return; } catch (e) { /* full or blocked */ }
        }
        memory[key] = String(value);
      },
      removeItem: function (key) {
        delete memory[key];
        if (local) { try { local.removeItem(key); } catch (e) { /* blocked */ } }
      }
    };
  })();
  function readJSON(key) {
    try { return JSON.parse(safeStorage.getItem(key)); } catch (e) { return null; }
  }
  function writeJSON(key, value) {
    if (value === null) safeStorage.removeItem(key);
    else safeStorage.setItem(key, JSON.stringify(value));
  }

  var params = new URLSearchParams(window.location.search);
  function intParam(name, lo, hi) {
    var raw = params.get(name);
    if (raw === null || !/^\d{1,4}$/.test(raw)) return null;
    var n = parseInt(raw, 10);
    return n >= lo && n <= hi ? n : null;
  }
  function setParams(values) {
    var url = new URL(window.location.href);
    Object.keys(values).forEach(function (k) {
      if (values[k] === null || values[k] === '') url.searchParams.delete(k);
      else url.searchParams.set(k, values[k]);
    });
    try { window.history.replaceState(null, '', url.pathname + url.search + url.hash); } catch (e) { /* file:// in some browsers */ }
  }

  /* ------------------------------------------------------------------
   * 3. Time
   * Calendar dates are day numbers (days since 1970-01-01) so daylight saving never shifts them.
   * ------------------------------------------------------------------ */
  var ZONE = D.SITE.timeZone;
  var zoneFmt = null;
  try {
    zoneFmt = new Intl.DateTimeFormat('en-US', { timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  } catch (e) { zoneFmt = null; }
  function zoneParts(date) {
    if (!zoneFmt) return { y: date.getFullYear(), m: date.getMonth() + 1, d: date.getDate(), hh: date.getHours(), mm: date.getMinutes() };
    var out = {};
    zoneFmt.formatToParts(date).forEach(function (p) { out[p.type] = p.value; });
    return { y: +out.year, m: +out.month, d: +out.day, hh: +out.hour % 24, mm: +out.minute };
  }
  // A wall-clock time in Central time to a Date.
  function zonedToDate(y, m, d, hh, mm) {
    var guess = Date.UTC(y, m - 1, d, hh, mm);
    for (var i = 0; i < 2; i++) {
      var p = zoneParts(new Date(guess));
      guess += Date.UTC(y, m - 1, d, hh, mm) - Date.UTC(p.y, p.m - 1, p.d, p.hh, p.mm);
    }
    return new Date(guess);
  }
  function dayNumber(y, m, d) { return Math.round(Date.UTC(y, m - 1, d) / 864e5); }
  function ymdOf(day) { var t = new Date(day * 864e5); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; }
  function weekdayOf(day) { return ((day + 4) % 7 + 7) % 7; } // 1970-01-01 was a Thursday
  function longDate(day) { var p = ymdOf(day); return WEEKDAYS[weekdayOf(day)] + ', ' + MONTHS[p.m - 1] + ' ' + p.d; }
  function shortDay(day) { var p = ymdOf(day); return WEEKDAYS[weekdayOf(day)].slice(0, 3) + ', ' + MONTHS[p.m - 1].slice(0, 3) + ' ' + p.d; }
  function fullDate(day) { var p = ymdOf(day); return MONTHS[p.m - 1].slice(0, 3) + ' ' + p.d + ', ' + p.y; }
  function isoOf(day) { var p = ymdOf(day); return p.y + '-' + pad(p.m) + '-' + pad(p.d); }
  function parseIso(s) {
    var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || '');
    if (!m) return null;
    var day = dayNumber(+m[1], +m[2], +m[3]);
    return isoOf(day) === s ? day : null;
  }
  function hm(s) { var p = s.split(':'); return +p[0] * 60 + +p[1]; }
  // "6:00 p.m." in the house style.
  function clock12(minutes) {
    var h = Math.floor(minutes / 60), m = minutes % 60;
    var suffix = h < 12 ? 'a.m.' : 'p.m.';
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + ':' + pad(m) + ' ' + suffix;
  }

  // "Now": the real time, or ?now=YYYY-MM-DDTHH:MM read as Central time.
  var NOW = (function () {
    var raw = ALLOW_NOW_PARAM ? params.get('now') : null;
    var m = raw && /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/.exec(raw);
    if (m) {
      var d = zonedToDate(+m[1], +m[2], +m[3], +m[4], +m[5]);
      if (!isNaN(d.getTime())) return d;
    }
    return new Date();
  })();
  var NOW_PARTS = zoneParts(NOW);
  var TODAY = dayNumber(NOW_PARTS.y, NOW_PARTS.m, NOW_PARTS.d);
  var MONTH = NOW_PARTS.m;

  /* US federal holidays for any year, by rule, with both the date itself and the day it is observed
     (a Saturday holiday is observed on the Friday before, a Sunday one on the Monday after). */
  var holidayCache = {};
  function federalHolidays(year) {
    if (holidayCache[year]) return holidayCache[year];
    function nth(month, weekday, n) {
      var first = dayNumber(year, month, 1);
      return first + ((weekday - weekdayOf(first) + 7) % 7) + (n - 1) * 7;
    }
    function last(month, weekday) {
      var end = dayNumber(year, month + 1, 1) - 1;
      return end - ((weekdayOf(end) - weekday + 7) % 7);
    }
    var list = [];
    function fixed(month, d) {
      var day = dayNumber(year, month, d), wd = weekdayOf(day);
      list.push(day);
      if (wd === 6) list.push(day - 1);
      if (wd === 0) list.push(day + 1);
    }
    fixed(1, 1);              // New Year's Day
    list.push(nth(1, 1, 3));  // Martin Luther King Jr. Day
    list.push(nth(2, 1, 3));  // Washington's Birthday
    list.push(last(5, 1));    // Memorial Day
    fixed(6, 19);             // Juneteenth
    fixed(7, 4);              // Independence Day
    list.push(nth(9, 1, 1));  // Labor Day
    list.push(nth(10, 1, 2)); // Columbus Day
    fixed(11, 11);            // Veterans Day
    list.push(nth(11, 4, 4)); // Thanksgiving
    fixed(12, 25);            // Christmas Day
    holidayCache[year] = list;
    return list;
  }
  function isFederalHoliday(day) {
    var y = ymdOf(day).y;
    return federalHolidays(y).indexOf(day) !== -1 || federalHolidays(y + 1).indexOf(day) !== -1;
  }
  var CLOSED = (D.CLOSED_DAYS || []).map(parseIso).filter(function (d) { return d !== null; });
  function isClassDayOpen(day) {
    if (isFederalHoliday(day) || CLOSED.indexOf(day) !== -1) return false;
    var p = ymdOf(day);
    return (D.CLOSED_EVERY_YEAR || []).indexOf(pad(p.m) + '-' + pad(p.d)) === -1;
  }

  /* ------------------------------------------------------------------
   * 4. Quantities
   * Volumes are added up in teaspoons, weights in ounces. Rounding (documented in DOCS.md, "Scaling and units"):
   *   US volume: under 3 tsp -> tsp to the nearest 1/4 (1/8 at the smallest); 3 tsp to under 1/4 cup -> Tbsp + tsp;
   *              1/4 cup and up -> cups when within 1/2 tsp of a quarter or third, else whole or half Tbsp under a cup,
   *              else cups + the rest ("1 cup + 2 Tbsp").
   *   US weight: under 1 lb -> whole ounces; 1 lb and up -> pounds to the nearest 1/4.
   *   Counts: halves (quarters under 1), or whole numbers when the ingredient says whole: true.
   *   Metric: 1 tsp = 4.92892 mL, 1 oz = 28.3495 g. Under 15 mL to the nearest 1 mL, then the nearest 5 mL;
   *           1,000 mL and up in liters to 1 decimal. Grams to the nearest 5 g; 1,000 g and up in kilograms to 1 decimal.
   *   Temperatures: Celsius to the nearest 5 degrees. Inches: centimeters to the nearest whole cm (mm under 1 cm).
   * ------------------------------------------------------------------ */
  var TSP = { tsp: 1, tbsp: 3, cup: 48 };
  var OZ = { oz: 1, lb: 16 };
  function kindOf(u) { return has(TSP, u) ? 'v' : has(OZ, u) ? 'w' : 'c'; }
  function roundTo(v, step) { return Math.round(v / step + 1e-9) * step; }
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  // A number made of a whole part and a half, third, quarter or eighth: { w, n, d }.
  function mixed(v) {
    var w = Math.floor(v + 1e-9), rem = v - w;
    if (rem < 1e-6) return { w: w, n: 0, d: 1 };
    var dens = [2, 3, 4, 8];
    for (var i = 0; i < dens.length; i++) {
      var n = Math.round(rem * dens[i]);
      if (Math.abs(rem * dens[i] - n) < 1e-4) {
        if (n === dens[i]) return { w: w + 1, n: 0, d: 1 };
        var g = gcd(n, dens[i]);
        return { w: w, n: n / g, d: dens[i] / g };
      }
    }
    return { w: Math.round(v * 100) / 100, n: 0, d: 1 };
  }
  // "1 1/2" for text and clipboard.
  function fracText(v) {
    var m = mixed(v);
    if (!m.n) return String(m.w);
    return (m.w ? m.w + ' ' : '') + m.n + '/' + m.d;
  }
  // The same as HTML, with a raised numerator: "1 <sup>1</sup>⁄<sub>2</sub>" (textContent "1 1⁄2").
  function fracHtml(v) {
    var m = mixed(v);
    if (!m.n) return String(m.w);
    return (m.w ? m.w + ' ' : '') + '<span class="frac"><sup>' + m.n + '</sup>⁄<sub>' + m.d + '</sub></span>';
  }

  var CUP_FRACTIONS = [0, 1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4, 1];
  function niceCups(c, below) {
    var w = Math.floor(c + 1e-9), best = null;
    CUP_FRACTIONS.forEach(function (f) {
      var v = w + f;
      if (below) { if (v <= c + 1e-9 && (best === null || v > best)) best = v; }
      else if (best === null || Math.abs(v - c) < Math.abs(best - c) - 1e-9) best = v;
    });
    return best;
  }
  function tspPart(t) { return { v: t < 0.1875 ? 0.125 : roundTo(t, 0.25), u: 'tsp' }; }
  function tbspTsp(t) {
    var tb = Math.floor(t / 3 + 1e-9), rem = roundTo(t - tb * 3, 0.25);
    if (rem >= 3) { tb += 1; rem = 0; }
    var out = [];
    if (tb) out.push({ v: tb, u: 'tbsp' });
    if (rem) out.push({ v: rem, u: 'tsp' });
    return out;
  }
  // Teaspoons to US parts: [{ v: 1, u: 'cup' }, { v: 2, u: 'tbsp' }].
  function usVolume(t) {
    if (t < 3 - 1e-9) return [tspPart(t)];
    var halfTbsp = Math.abs(t / 1.5 - Math.round(t / 1.5)) * 1.5 <= 0.25 + 1e-9;
    if (t < 12 - 1e-9) return halfTbsp ? [{ v: Math.round(t / 1.5) / 2, u: 'tbsp' }] : tbspTsp(t);
    var nice = niceCups(t / 48, false);
    if (Math.abs(nice * 48 - t) <= 0.5 + 1e-9) return [{ v: nice, u: 'cup' }];
    if (t < 48 && halfTbsp) return [{ v: Math.round(t / 1.5) / 2, u: 'tbsp' }];
    var below = niceCups(t / 48, true), rest = t - below * 48;
    var parts = below > 0 ? [{ v: below, u: 'cup' }] : [];
    if (roundTo(rest, 0.25) > 0) parts = parts.concat(rest < 3 - 1e-9 ? [tspPart(rest)] : tbspTsp(rest));
    return parts;
  }
  function usWeight(oz) {
    if (oz < 16 - 1e-9) return [{ v: oz < 1 ? Math.max(0.5, roundTo(oz, 0.5)) : Math.round(oz), u: 'oz' }];
    return [{ v: roundTo(oz / 16, 0.25), u: 'lb' }];
  }
  function metricVolume(t) {
    var ml = t * 4.92892;
    if (ml < 15) return [{ v: Math.max(1, Math.round(ml)), u: 'mL' }];
    var r = roundTo(ml, 5);
    if (r < 1000) return [{ v: r, u: 'mL' }];
    return [{ v: Math.round(ml / 100) / 10, u: 'L' }];
  }
  function metricWeight(oz) {
    var g = oz * 28.3495, r = Math.max(5, roundTo(g, 5));
    if (r < 1000) return [{ v: r, u: 'g' }];
    return [{ v: Math.round(g / 100) / 10, u: 'kg' }];
  }
  function countValue(v, whole) {
    if (whole) return Math.max(1, Math.round(v));
    if (v < 1) return Math.max(0.25, roundTo(v, 0.25));
    return roundTo(v, 0.5);
  }
  var UNIT_LABEL = { tsp: 'tsp', tbsp: 'Tbsp', oz: 'oz', lb: 'lb', mL: 'mL', L: 'L', g: 'g', kg: 'kg' };
  function unitLabel(p) {
    if (p.u === 'cup') return p.v > 1 ? 'cups' : 'cup';
    return UNIT_LABEL[p.u];
  }
  function partsText(parts, html) {
    return parts.map(function (p) { return (html ? fracHtml(p.v) : fracText(p.v)) + ' ' + unitLabel(p); }).join(' + ');
  }
  /* An amount in base units ({ kind: 'v' (tsp) | 'w' (oz) | 'c', value, unit for counts, whole }) to display parts.
     Returns { html, text, count } where count is the rounded number for counted things (for singular and plural). */
  function formatAmount(a, units, html) {
    if (a.kind === 'v' || a.kind === 'w') {
      var parts = a.kind === 'v' ? (units === 'metric' ? metricVolume(a.value) : usVolume(a.value)) : (units === 'metric' ? metricWeight(a.value) : usWeight(a.value));
      return { html: partsText(parts, true), text: partsText(parts, false), count: null };
    }
    var v = countValue(a.value, a.whole);
    var u = a.unit && has(D.COUNT_UNITS, a.unit) ? ' ' + D.COUNT_UNITS[a.unit][v > 1 ? 1 : 0] : '';
    return { html: fracHtml(v) + u, text: fracText(v) + u, count: v };
  }
  function baseAmount(ing, factor) {
    var kind = kindOf(ing.u);
    var value = kind === 'v' ? ing.q * TSP[ing.u] : kind === 'w' ? ing.q * OZ[ing.u] : ing.q;
    return { kind: kind, value: value * factor, unit: kind === 'c' ? ing.u : '', whole: !!ing.whole };
  }

  // Unit-aware tokens in ingredient text and steps (see data.js): {t:350} {in:10} {len:0.5} {qt:7}.
  function lengthText(inches, units, html, adjective) {
    if (units === 'metric') {
      var cm = inches * 2.54;
      if (cm < 1) return Math.round(cm * 10) + (adjective ? '-mm' : ' mm');
      return Math.round(cm) + (adjective ? '-cm' : ' cm');
    }
    var n = html ? fracHtml(inches) : fracText(inches);
    return n + (adjective ? '-inch' : inches > 1 ? ' inches' : ' inch');
  }
  function fillTokens(s, units, html, count) {
    s = s.replace(/\{(t|in|len|qt):([\d.]+)\}/g, function (all, kind, raw) {
      var n = parseFloat(raw);
      if (kind === 't') return units === 'metric' ? roundTo((n - 32) * 5 / 9, 5) + '°C' : n + '°F';
      if (kind === 'in') return lengthText(n, units, html, true);
      if (kind === 'len') return lengthText(n, units, html, false);
      return units === 'metric' ? String(roundTo(n * 0.946353, 0.5)) + '-liter' : n + '-quart';
    });
    var many = typeof count === 'number' && count > 1;
    s = s.replace(/\{s\}/g, many ? 's' : '');
    return s.replace(/\{([^{}|]*)\|([^{}]*)\}/g, function (all, one, more) { return many ? more : one; });
  }

  var unitsPref = (function () {
    var v = safeStorage.getItem(KEYS.units);
    return v === 'metric' ? 'metric' : 'us';
  })();
  var unitListeners = [];
  function setUnits(u) {
    if (u !== 'us' && u !== 'metric') return;
    unitsPref = u;
    if (u === 'us') safeStorage.removeItem(KEYS.units);
    else safeStorage.setItem(KEYS.units, u);
    $$('[data-units]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-units') === u ? 'true' : 'false'); });
    unitListeners.forEach(function (fn) { fn(u); });
  }
  function initUnitButtons() {
    $$('[data-units]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-units') === unitsPref ? 'true' : 'false');
      b.addEventListener('click', function () {
        var u = b.getAttribute('data-units');
        if (u === unitsPref) return;
        setUnits(u);
        announce(u === 'metric' ? 'Showing metric measurements.' : 'Showing US measurements.');
      });
    });
  }

  /* ------------------------------------------------------------------
   * 5. Drawn art
   * dishSvg(art) draws each recipe's dish from above on its own tablecloth (viewBox 200 x 150);
   * produceSvg(id) draws the produce calendar icons (48 x 48); portraitSvg(id) draws the cooks (64 x 64).
   * ------------------------------------------------------------------ */
  var INK = '#26211c', CREAM = '#fbf6ec', TEAL = '#17595a', CAY = '#b8401f', GREEN = '#5c7a34', BUTTER = '#f1c24b', PECAN = '#8a5a33';
  var artSeq = 0;
  function rng(seed) {
    var s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }
  function C(cx, cy, r, fill, extra) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '"' + (extra ? ' ' + extra : '') + '/>'; }
  function E(cx, cy, rx, ry, fill, extra) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"' + (extra ? ' ' + extra : '') + '/>'; }
  function P(d, fill, extra) { return '<path d="' + d + '" fill="' + fill + '"' + (extra ? ' ' + extra : '') + '/>'; }
  function R(x, y, w, h, fill, extra) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '"' + (extra ? ' ' + extra : '') + '/>'; }
  function rot(deg, cx, cy) { return 'transform="rotate(' + deg + ' ' + cx + ' ' + cy + ')"'; }
  var LINE = 'stroke="' + INK + '" stroke-width="1.4"';
  // Points scattered inside a circle, the same every time for a given seed.
  function scatter(n, cx, cy, r, seed) {
    var rand = rng(seed), out = [];
    for (var i = 0; i < n; i++) {
      var a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * r;
      out.push({ x: +(cx + Math.cos(a) * d).toFixed(1), y: +(cy + Math.sin(a) * d).toFixed(1), a: Math.round(rand() * 360), k: rand() });
    }
    return out;
  }
  // Tablecloths and boards behind the dishes.
  function backdrop(kind, id) {
    if (kind === 'wood') {
      return R(0, 0, 200, 150, '#c99a68') + [22, 50, 78, 106, 134].map(function (y) { return R(0, y, 200, 1.2, '#a87a4c'); }).join('') +
        P('M0 12c40-4 80 6 120 0s60 2 80-2M0 64c50 4 90-6 130 0s50 2 70 0M0 120c30-4 70 4 110 0s70 2 90-2', 'none', 'stroke="#b5875a" stroke-width="1"');
    }
    if (kind === 'linen') {
      return R(0, 0, 200, 150, '#efe3cf') + [12, 30, 48, 66, 84, 102, 120, 138].map(function (y) { return R(0, y, 200, 0.8, '#e2d3b9'); }).join('') +
        R(0, 0, 200, 9, '#b8401f', 'opacity=".8"') + R(0, 141, 200, 9, '#b8401f', 'opacity=".8"');
    }
    var color = kind === 'red' ? CAY : kind === 'green' ? GREEN : kind === 'butter' ? '#d89a1c' : TEAL;
    return '<defs><pattern id="' + id + '" width="18" height="18" patternUnits="userSpaceOnUse">' + R(0, 0, 18, 18, CREAM) +
      R(0, 0, 9, 18, color, 'opacity=".22"') + R(0, 0, 18, 9, color, 'opacity=".22"') + '</pattern></defs>' + R(0, 0, 200, 150, 'url(#' + id + ')');
  }
  function shadow(cx, cy, r) { return C(cx + 4, cy + 5, r, INK, 'opacity=".16"'); }
  function plate(cx, cy, r, rim) {
    return shadow(cx, cy, r) + C(cx, cy, r, '#fdfaf3', LINE) + C(cx, cy, r - 4, 'none', 'stroke="' + (rim || TEAL) + '" stroke-width="2"') + C(cx, cy, r * 0.72, '#f6efe2', 'stroke="#e6dac5" stroke-width="1"');
  }
  function bowl(cx, cy, r, glaze, inner) {
    return shadow(cx, cy, r) + C(cx, cy, r, glaze, LINE) + C(cx, cy, r - 3.5, 'none', 'stroke="' + CREAM + '" stroke-width="1.2" opacity=".7"') + C(cx, cy, r * 0.82, inner, 'stroke="' + INK + '" stroke-width="1"');
  }
  function skillet(cx, cy, r, handleAngle) {
    return '<g ' + rot(handleAngle || 0, cx, cy) + '>' + R(cx + r - 4, cy - 6, 44, 12, '#2b2a2a', 'rx="6"') + C(cx + r + 34, cy, 3, CREAM) + '</g>' +
      shadow(cx, cy, r) + C(cx, cy, r, '#2f2d2c', LINE) + C(cx, cy, r - 6, '#3d3a38');
  }
  function riceMound(cx, cy, s, seed) {
    var out = P('M' + (cx - 20 * s) + ' ' + (cy + 4 * s) + 'c-2-12 8-20 20-20s23 6 21 18c-2 9-12 12-21 12s-18-2-20-10z', '#fcf8ef', 'stroke="#ddd0b8" stroke-width="1"');
    scatter(14, cx, cy, 12 * s, seed).forEach(function (p) { out += E(p.x, p.y, 1.9, 0.8, '#e9dfcc', rot(p.a, p.x, p.y)); });
    return out;
  }
  function greenBits(n, cx, cy, r, seed, color) {
    return scatter(n, cx, cy, r, seed).map(function (p) { return C(p.x, p.y, 1.7, '#d6e6a8', 'stroke="' + (color || '#5f8f2f') + '" stroke-width="1"'); }).join('');
  }
  function sausage(x, y, r) { return C(x, y, r, '#8e2f1b', 'stroke="' + INK + '" stroke-width=".8"') + C(x, y, r * 0.62, '#c45f3f') + C(x - r * 0.2, y - r * 0.1, r * 0.12, '#f0c9a8') + C(x + r * 0.25, y + r * 0.2, r * 0.1, '#f0c9a8'); }
  function shrimp(x, y, s, a) {
    return '<g ' + rot(a, x, y) + '>' + P('M' + x + ' ' + y + 'm-9 ' + (-2 * s) + 'c0-7 6-11 12-10s9 7 7 12c-1 4-5 6-8 5', 'none', 'stroke="#e98a63" stroke-width="' + (6 * s) + '" stroke-linecap="round"') +
      P('M' + x + ' ' + y + 'm-9 ' + (-2 * s) + 'c0-7 6-11 12-10s9 7 7 12', 'none', 'stroke="#f7c3a6" stroke-width="' + (2 * s) + '" stroke-linecap="round" opacity=".8"') +
      P('M' + x + ' ' + y + 'm-1 ' + (4 * s) + 'l-4 3 1-5z', '#c95a3a') + '</g>';
  }
  function crawTail(x, y, a) {
    return '<g ' + rot(a, x, y) + '>' + P('M' + (x - 6) + ' ' + y + 'c0-6 5-9 10-8s7 6 4 10', 'none', 'stroke="#d9673f" stroke-width="5" stroke-linecap="round"') +
      P('M' + (x - 3) + ' ' + (y - 5) + 'l2 3M' + (x + 1) + ' ' + (y - 7) + 'l1 3M' + (x + 5) + ' ' + (y - 5) + 'l-1 3', 'none', 'stroke="#a8402a" stroke-width=".8"') + '</g>';
  }
  function okraRound(x, y, r) {
    var star = '';
    for (var i = 0; i < 5; i++) { var a = i * 72 * Math.PI / 180; star += C(+(x + Math.cos(a) * r * 0.45).toFixed(1), +(y + Math.sin(a) * r * 0.45).toFixed(1), r * 0.16, '#f4f1dc'); }
    return C(x, y, r, '#7fa64a', 'stroke="#4f7330" stroke-width="1"') + C(x, y, r * 0.7, '#c9dc93') + star;
  }
  function okraPod(x, y, len, a, color) {
    return '<g ' + rot(a, x, y) + '>' + P('M' + x + ' ' + y + 'c3-1 5 1 5 4l-2 ' + len + 'c-1 3-5 3-6 0l-2-' + len + 'c0-3 2-5 5-4z', color || '#6d9a3e', 'stroke="#3f5f26" stroke-width=".9"') +
      P('M' + (x + 0.5) + ' ' + (y + 2) + 'l0 ' + (len + 1), 'none', 'stroke="#4f7a2e" stroke-width=".8"') + R(x - 1.5, y - 4, 4, 4, '#4f6f2a', 'rx="1"') + '</g>';
  }
  function berry(x, y, s, a) {
    return '<g ' + rot(a, x, y) + '>' + P('M' + x + ' ' + (y - 7 * s) + 'c' + (6 * s) + ' 0 ' + (8 * s) + ' ' + (4 * s) + ' ' + (6 * s) + ' ' + (9 * s) + 'c' + (-2 * s) + ' ' + (4 * s) + ' ' + (-4 * s) + ' ' + (7 * s) + ' ' + (-6 * s) + ' ' + (7 * s) + 's' + (-6 * s) + ' ' + (-3 * s) + ' ' + (-6 * s) + ' ' + (-7 * s) + 'c' + (-2 * s) + ' ' + (-5 * s) + ' 0 ' + (-9 * s) + ' ' + (6 * s) + ' ' + (-9 * s) + 'z', '#d23a35', 'stroke="#8f1f1f" stroke-width=".8"') +
      P('M' + (x - 4 * s) + ' ' + (y - 7 * s) + 'l' + (4 * s) + ' ' + (2 * s) + ' ' + (4 * s) + ' ' + (-2 * s) + 'l' + (-4 * s) + ' ' + (-3 * s) + 'z', '#4f8a33') +
      C(x - 2 * s, y - 1 * s, 0.6 * s, '#f7d36a') + C(x + 2 * s, y + 1 * s, 0.6 * s, '#f7d36a') + C(x, y + 4 * s, 0.6 * s, '#f7d36a') + '</g>';
  }
  function eggTop(x, y, s) {
    return P('M' + (x - 12 * s) + ' ' + y + 'c0-9 7-13 13-12s12 5 11 12-6 11-13 11-11-4-11-11z', '#fffdf6', 'stroke="#d8ccb4" stroke-width="1"') + C(x + 1, y + 1, 5 * s, '#f2a41f', 'stroke="#d3830f" stroke-width=".8"') + C(x - 0.5, y - 1, 1.6 * s, '#f9d27b');
  }
  function lemonWedge(x, y, a, color) {
    return '<g ' + rot(a, x, y) + '>' + P('M' + (x - 10) + ' ' + y + 'a10 10 0 0 0 20 0z', color || '#f2cf4a', 'stroke="' + INK + '" stroke-width="1"') +
      P('M' + (x - 7) + ' ' + (y + 0.5) + 'a7 7 0 0 0 14 0z', '#fbeaa0') + P('M' + x + ' ' + y + 'l-5 5M' + x + ' ' + y + 'l0 7M' + x + ' ' + y + 'l5 5', 'none', 'stroke="' + (color || '#f2cf4a') + '" stroke-width=".8"') + '</g>';
  }

  var DISHES = {
    gumbo: function (id) {
      var out = backdrop('teal', id) + bowl(92, 78, 60, '#f4ecdc', '#5b2f16');
      out += P('M58 70c10-16 30-24 50-20M122 104c-10 8-26 12-40 8', 'none', 'stroke="#8a4d24" stroke-width="2.4" stroke-linecap="round" opacity=".7"');
      scatter(8, 92, 78, 38, 11).forEach(function (p) { out += E(p.x, p.y, 3.2, 1.6, '#a8652d', 'opacity=".55"'); });
      out += riceMound(98, 72, 1.15, 3);
      [[70, 62], [118, 92], [76, 100], [122, 64], [64, 84], [100, 106]].forEach(function (p, i) { out += sausage(p[0], p[1], i % 2 ? 6.5 : 5.8); });
      [[84, 92], [108, 56], [130, 80], [62, 72]].forEach(function (p, i) { out += P('M' + p[0] + ' ' + p[1] + 'c3-4 9-4 11 0s-1 8-6 8-7-4-5-8z', '#c99257', 'stroke="#8a5a33" stroke-width=".8" ' + rot(i * 40, p[0], p[1])); });
      out += greenBits(14, 92, 78, 40, 7);
      out += P('M156 30c8-2 14 4 12 12s-10 10-14 4zM160 44l22 58', '#d9dcdf', 'stroke="#8f959a" stroke-width="5" stroke-linecap="round"') + E(161, 37, 7, 9, '#e8ebee', 'stroke="#8f959a" stroke-width="1.2"');
      out += shadow(170, 124, 15) + C(170, 124, 15, '#fdfaf3', LINE) + C(170, 124, 10, '#7d8a4a');
      scatter(10, 170, 124, 8, 5).forEach(function (p) { out += C(p.x, p.y, 0.9, '#5f6a32'); });
      return out;
    },
    redbeans: function (id) {
      var out = backdrop('red', id) + bowl(92, 76, 58, '#fdfaf3', '#7c2f1f');
      scatter(70, 92, 76, 44, 21).forEach(function (p) { out += E(p.x, p.y, 3.4, 2.1, p.k > 0.5 ? '#9b3a26' : '#83301f', 'stroke="#5e1f14" stroke-width=".6" ' + rot(p.a, p.x, p.y)) + E(p.x - 0.8, p.y - 0.6, 1.1, 0.5, '#d9826a', rot(p.a, p.x, p.y)); });
      out += riceMound(82, 70, 1.25, 9);
      [[110, 58], [120, 88], [96, 104], [66, 96]].forEach(function (p) { out += sausage(p[0], p[1], 6.2); });
      out += greenBits(12, 92, 76, 38, 13);
      out += R(156, 24, 18, 52, '#c03a22', 'rx="4" ' + LINE) + R(160, 12, 10, 14, '#f4ecdc', 'rx="2" ' + LINE) + R(159, 38, 12, 20, CREAM, 'rx="2"') + P('M162 44h6M162 49h6', 'none', 'stroke="' + CAY + '" stroke-width="1.6"');
      out += shadow(168, 118, 16) + R(152, 104, 32, 28, '#e7b25a', 'rx="3" ' + LINE) + P('M152 112h32M152 120h32', 'none', 'stroke="#c78c34" stroke-width="1"');
      return out;
    },
    figcake: function (id) {
      var out = backdrop('butter', id);
      out += E(100, 128, 70, 10, INK, 'opacity=".15"') + P('M44 124h112l-8 8H52z', '#fdfaf3', LINE) + R(94, 130, 12, 12, '#fdfaf3', LINE) + E(100, 143, 26, 4, '#fdfaf3', LINE);
      out += P('M50 122c0-30 8-58 24-70h52c16 12 24 40 24 70z', '#9b5a2e', LINE);
      [64, 80, 96, 112, 128, 140].forEach(function (x, i) { out += P('M' + x + ' 56c-' + (i < 3 ? 4 : 0) + ' 22-' + (i < 3 ? 6 : 0) + ' 44-' + (i < 3 ? 4 : 0) + ' 66', 'none', 'stroke="#7a4220" stroke-width="1.2" opacity=".7"'); });
      out += E(100, 54, 26, 7, '#7a4220', LINE) + E(100, 54, 10, 3, '#4a2a14');
      out += P('M74 54c4 10 0 18 4 26s6 4 6-6 4-14 6-6 2 14 6 6 2-18 6-12 4 16 8 4 0-14 6-6 4 10 6 0 2-6 4-6', '#f7e8cc', 'stroke="#d9c39a" stroke-width="1"');
      scatter(16, 100, 98, 30, 4).forEach(function (p) { out += C(p.x, p.y, 1.6, '#4a2342') + C(p.x + 0.6, p.y + 0.4, 0.6, '#e8c87a'); });
      out += P('M150 84l30-6 4 34-30 8z', '#9b5a2e', LINE) + P('M150 84l30-6-4-8-28 6z', '#f7e8cc', LINE);
      scatter(5, 166, 98, 10, 8).forEach(function (p) { out += C(p.x, p.y, 1.5, '#4a2342'); });
      out += C(30, 40, 10, '#6e3a5a', LINE) + P('M30 30c2-6 6-8 10-8', 'none', 'stroke="' + GREEN + '" stroke-width="2"') + C(20, 58, 8, '#6e3a5a', LINE) + P('M17 55a4 4 0 0 1 6 0', 'none', 'stroke="#e87a7a" stroke-width="2"');
      return out;
    },
    pralines: function (id) {
      var out = backdrop('wood', id) + '<g ' + rot(-6, 100, 75) + '>' + R(24, 18, 152, 114, INK, 'opacity=".14" transform="translate(4 5)"') + R(24, 18, 152, 114, '#f6efdf', 'stroke="#d8c8a6" stroke-width="1"') + '</g>';
      [[60, 50], [104, 44], [146, 56], [56, 100], [100, 94], [144, 104]].forEach(function (p, i) {
        out += P('M' + (p[0] - 18) + ' ' + p[1] + 'c0-12 10-17 19-17s18 6 17 17-9 16-18 16-18-5-18-16z', '#c48a4a', 'stroke="#8a5a2a" stroke-width="1"') + E(p[0], p[1] - 2, 13, 9, '#d8a463', 'opacity=".7"');
        scatter(4, p[0], p[1], 9, 30 + i).forEach(function (q) { out += E(q.x, q.y, 4.5, 2.6, '#6b3f1d', 'stroke="#4a2a12" stroke-width=".6" ' + rot(q.a, q.x, q.y)) + P('M' + (q.x - 3) + ' ' + q.y + 'h6', 'none', 'stroke="#8a5a33" stroke-width=".6" ' + rot(q.a, q.x, q.y)); });
      });
      return out;
    },
    marmalade: function (id) {
      var out = backdrop('linen', id);
      out += E(84, 132, 34, 6, INK, 'opacity=".15"') + P('M56 50h56v72c0 6-4 10-10 10H66c-6 0-10-4-10-10z', '#e98b2a', LINE) + P('M60 56h48v12H60z', '#f4ad55', 'opacity=".6"');
      scatter(16, 84, 96, 22, 17).forEach(function (p) { out += R(p.x, p.y, 10, 1.8, '#c4601a', 'rx=".9" ' + rot(p.a, p.x, p.y)); });
      out += R(60, 64, 6, 52, '#fff', 'opacity=".35" rx="3"') + R(54, 40, 60, 12, '#c9cdd1', 'rx="2" ' + LINE);
      out += P('M48 42c10-10 62-10 72 0l-6 12c-16-6-44-6-60 0z', '#fbf6ec', LINE) + '<defs><pattern id="' + id + 'c" width="8" height="8" patternUnits="userSpaceOnUse">' + R(0, 0, 4, 8, CAY, 'opacity=".35"') + R(0, 0, 8, 4, CAY, 'opacity=".35"') + '</pattern></defs>' +
        P('M48 42c10-10 62-10 72 0l-6 12c-16-6-44-6-60 0z', 'url(#' + id + 'c)') + P('M52 50c18-4 46-4 64 0', 'none', 'stroke="' + INK + '" stroke-width="1.6"');
      out += R(66, 82, 36, 22, '#fbf6ec', 'rx="2" ' + LINE) + '<text x="84" y="96" text-anchor="middle" font-family="Nothing You Could Do, cursive" font-size="8" fill="' + INK + '">Satsuma</text>';
      out += shadow(150, 98, 22) + C(150, 98, 22, '#ee8a23', LINE) + C(144, 90, 5, '#f6b061', 'opacity=".8"') + P('M150 76c4-8 14-10 20-6-6 6-14 8-20 6z', GREEN, LINE);
      out += C(160, 136, 12, '#fbd9a6', LINE) + C(160, 136, 9, '#f19a3a');
      for (var i = 0; i < 8; i++) { var a = i * 45 * Math.PI / 180; out += P('M160 136l' + (Math.cos(a) * 9).toFixed(1) + ' ' + (Math.sin(a) * 9).toFixed(1), 'none', 'stroke="#fbd9a6" stroke-width="1"'); }
      return out;
    },
    hash: function (id) {
      var out = backdrop('green', id) + skillet(86, 76, 60, -20);
      scatter(40, 86, 76, 44, 41).forEach(function (p) { out += R(p.x - 3.5, p.y - 3.5, 7, 7, p.k > 0.4 ? '#e38a3a' : '#c96a24', 'rx="1.6" stroke="#8a3f14" stroke-width=".6" ' + rot(p.a, p.x, p.y)); });
      scatter(14, 86, 76, 44, 42).forEach(function (p) { out += R(p.x - 2.5, p.y - 2, 5, 4, '#5f8f2f', 'rx="1" ' + rot(p.a, p.x, p.y)); });
      scatter(10, 86, 76, 42, 43).forEach(function (p) { out += E(p.x, p.y, 3, 2.2, '#f4ecd6', 'stroke="#6b5a3a" stroke-width=".6"') + C(p.x + 1, p.y, 0.8, INK); });
      [[66, 60], [106, 60], [70, 96], [108, 94]].forEach(function (p) { out += eggTop(p[0], p[1], 1); });
      out += greenBits(10, 86, 76, 40, 44);
      out += R(166, 26, 14, 40, '#c03a22', 'rx="3" ' + LINE) + R(169, 16, 8, 12, '#f4ecdc', 'rx="2" ' + LINE);
      return out;
    },
    sheetpan: function (id) {
      var out = backdrop('teal', id) + R(26, 24, 156, 108, INK, 'rx="8" opacity=".16"') + R(20, 18, 156, 108, '#b9bec2', 'rx="8" ' + LINE) + R(28, 26, 140, 92, '#8f6a43', 'rx="4"');
      scatter(16, 98, 72, 50, 51).forEach(function (p) { out += R(p.x - 5, p.y - 5, 11, 10, '#e17a2f', 'rx="3" stroke="#9a4614" stroke-width=".7" ' + rot(p.a, p.x, p.y)) + R(p.x - 4, p.y - 4, 5, 3, '#f3a25d', 'rx="1.5" ' + rot(p.a, p.x, p.y)); });
      [[46, 40], [148, 102], [60, 108], [140, 42]].forEach(function (p, i) { out += '<g ' + rot(i * 50, p[0], p[1]) + '>' + P('M' + (p[0] - 10) + ' ' + p[1] + 'a10 10 0 0 1 20 0z', '#7a2f5a', 'stroke="#4a1a38" stroke-width=".8"') + P('M' + (p[0] - 6) + ' ' + p[1] + 'a6 6 0 0 1 12 0', 'none', 'stroke="#d8a6c6" stroke-width="1"') + '</g>'; });
      [[66, 60], [104, 52], [132, 78], [78, 90], [112, 96]].forEach(function (p, i) {
        out += P('M' + (p[0] - 16) + ' ' + (p[1] + 2) + 'c-2-12 8-18 18-17s17 7 15 16-8 13-17 13-14-4-16-12z', '#c9792f', 'stroke="#6b3a14" stroke-width="1.1" ' + rot(i * 35, p[0], p[1])) +
          P('M' + (p[0] - 8) + ' ' + (p[1] - 6) + 'c4 3 10 2 14-2M' + (p[0] - 10) + ' ' + (p[1] + 3) + 'c5 2 12 2 17-2', 'none', 'stroke="#8a3f14" stroke-width="1.1" opacity=".7" ' + rot(i * 35, p[0], p[1])) +
          E(p[0] - 3, p[1] - 4, 6, 3, '#f0b86a', 'opacity=".6" ' + rot(i * 35, p[0], p[1]));
      });
      out += greenBits(16, 98, 72, 48, 52, '#3f6b2a');
      return out;
    },
    pickles: function (id) {
      var out = backdrop('linen', id);
      [[48, 'a'], [112, 'b']].forEach(function (j, n) {
        var x = j[0];
        out += E(x + 26, 136, 32, 5, INK, 'opacity=".14"') + R(x, 34, 52, 100, '#e9eed2', 'rx="8" ' + LINE) + R(x + 4, 52, 44, 78, '#d7e0a8', 'rx="5" opacity=".75"');
        [6, 14, 22, 30, 38].forEach(function (dx, i) { out += okraPod(x + dx + 2, 58 + (i % 2) * 8, 52 - (i % 2) * 8, (i - 2) * 3, i % 2 ? '#7aa34a' : '#5f8f36'); });
        out += P('M' + (x + 10) + ' 70c2 12 0 30 2 44', 'none', 'stroke="#c0312a" stroke-width="3.4" stroke-linecap="round"') + C(x + 38, 120, 3, '#f4efe0', 'stroke="#c9b98f" stroke-width=".6"');
        scatter(10, x + 26, 112, 16, 60 + n).forEach(function (p) { out += C(p.x, p.y, 0.9, '#c9a93a'); });
        out += R(x + 6, 40, 6, 86, '#fff', 'opacity=".35" rx="3"') + R(x - 3, 24, 58, 14, '#c9a454', 'rx="3" ' + LINE) + R(x - 3, 30, 58, 2, '#9f7d33');
      });
      out += okraPod(180, 104, 26, 70);
      return out;
    },
    maquechoux: function (id) {
      var out = backdrop('butter', id) + skillet(84, 78, 58, 200);
      scatter(110, 84, 78, 44, 71).forEach(function (p) { out += R(p.x - 2.4, p.y - 2, 4.8, 4, p.k > 0.15 ? '#f4cc4a' : '#e9b52c', 'rx="1.6" stroke="#c8961e" stroke-width=".5" ' + rot(p.a, p.x, p.y)); });
      scatter(14, 84, 78, 40, 72).forEach(function (p) { out += R(p.x - 3, p.y - 2, 6, 4, '#c8382c', 'rx="1" ' + rot(p.a, p.x, p.y)); });
      scatter(10, 84, 78, 40, 73).forEach(function (p) { out += R(p.x - 3, p.y - 3, 6, 6, '#e05a3c', 'rx="1.5" opacity=".9" ' + rot(p.a, p.x, p.y)); });
      out += greenBits(14, 84, 78, 42, 74);
      out += '<g ' + rot(-28, 168, 80) + '>' + P('M160 30c10 0 16 10 16 50s-6 56-16 56-16-16-16-56 6-50 16-50z', '#f1c84a', LINE);
      for (var y = 40; y < 128; y += 7) out += P('M148 ' + y + 'h24', 'none', 'stroke="#d29f22" stroke-width=".8"');
      for (var x2 = 152; x2 < 172; x2 += 6) out += P('M' + x2 + ' 34v96', 'none', 'stroke="#d29f22" stroke-width=".8"');
      out += P('M150 112c-12-14-14-50-4-78M170 112c12-14 14-50 4-78', 'none', 'stroke="#8fae4a" stroke-width="4" stroke-linecap="round"') + '</g>';
      return out;
    },
    okra: function (id) {
      var out = backdrop('red', id) + shadow(94, 78, 62) + R(18, 70, 20, 14, CAY, 'rx="5" ' + LINE) + R(150, 70, 20, 14, CAY, 'rx="5" ' + LINE) + C(94, 78, 62, CAY, LINE) + C(94, 78, 54, '#a3361a') + C(94, 78, 50, '#7c8a3a', LINE);
      scatter(34, 94, 78, 40, 81).forEach(function (p) { out += okraRound(p.x, p.y, 5 + p.k * 1.5); });
      scatter(12, 94, 78, 38, 82).forEach(function (p) { out += P('M' + p.x + ' ' + p.y + 'c3-4 9-3 10 1s-4 7-8 5-4-3-2-6z', '#d6402c', 'stroke="#8f2116" stroke-width=".6"'); });
      out += P('M170 108c6 0 10 6 6 12l-24 26', 'none', 'stroke="#8a5a33" stroke-width="5" stroke-linecap="round"') + E(166, 112, 9, 12, '#b07a46', 'stroke="#6b3f1d" stroke-width="1.2"');
      return out;
    },
    tomatopie: function (id) {
      var out = backdrop('green', id) + shadow(92, 76, 62) + C(92, 76, 62, '#e8e1d4', LINE) + C(92, 76, 56, '#d39b55', 'stroke="#a8692e" stroke-width="1.4"');
      for (var i = 0; i < 28; i++) { var a = i * (360 / 28) * Math.PI / 180; out += C(+(92 + Math.cos(a) * 52).toFixed(1), +(76 + Math.sin(a) * 52).toFixed(1), 4.6, '#e2ad66', 'stroke="#a8692e" stroke-width=".7"'); }
      out += C(92, 76, 46, '#e6b85a', 'stroke="#c48c2e" stroke-width="1"');
      scatter(30, 92, 76, 40, 91).forEach(function (p) { out += C(p.x, p.y, 3 + p.k * 3, '#d9963a', 'opacity=".55"'); });
      [[74, 60], [108, 62], [92, 88], [70, 92], [114, 92]].forEach(function (p) { out += C(p[0], p[1], 10, '#d6402c', 'stroke="#8f2116" stroke-width="1"') + C(p[0], p[1], 6, '#ef7a5a') + C(p[0] - 2, p[1] - 1, 1.2, '#f7d3a0') + C(p[0] + 2, p[1] + 2, 1.2, '#f7d3a0'); });
      [[90, 60, 20], [80, 76, -40], [104, 78, 60]].forEach(function (p) { out += P('M' + p[0] + ' ' + p[1] + 'c4-6 10-6 12 0-4 6-10 6-12 0z', '#3f7a2e', 'stroke="#2a5a1e" stroke-width=".6" ' + rot(p[2], p[0], p[1])); });
      out += P('M92 76L152 50A62 62 0 0 1 154 80z', '#e8e1d4');
      out += '<g transform="translate(18 18)">' + P('M150 66l-36-12 2 24z', '#e6b85a', LINE) + P('M150 66l-36-12 0 6 36 12z', '#d39b55') + C(128, 64, 4, '#d6402c') + '</g>';
      return out;
    },
    shrimpgrits: function (id) {
      var out = backdrop('teal', id) + bowl(94, 76, 60, '#2f5f6a', '#f3dc8e');
      scatter(30, 94, 76, 44, 101).forEach(function (p) { out += C(p.x, p.y, 1.1, '#e3c46a'); });
      out += P('M64 58c14-8 36-8 52 0', 'none', 'stroke="#fff3c4" stroke-width="3" stroke-linecap="round" opacity=".8"');
      out += P('M70 80c10 10 40 14 56 2', 'none', 'stroke="#c66a3a" stroke-width="6" stroke-linecap="round" opacity=".45"');
      [[80, 66, 0], [104, 64, 40], [118, 82, 100], [96, 88, 180], [74, 88, 250], [92, 76, 300]].forEach(function (p) { out += shrimp(p[0], p[1], 1, p[2]); });
      scatter(10, 94, 76, 40, 102).forEach(function (p) { out += R(p.x - 2.5, p.y - 2, 5, 4, '#8a3a24', 'rx="1" ' + rot(p.a, p.x, p.y)); });
      out += greenBits(14, 94, 76, 40, 103);
      out += lemonWedge(170, 120, -20);
      return out;
    },
    tacos: function (id) {
      var out = backdrop('wood', id) + R(16, 22, 168, 108, INK, 'rx="10" opacity=".15" transform="translate(4 4)"') + R(16, 22, 168, 108, '#e0b27a', 'rx="10" ' + LINE) + C(170, 76, 4, '#b88454');
      [[56, 80, -14], [100, 74, 6], [140, 82, 22]].forEach(function (t, i) {
        out += '<g ' + rot(t[2], t[0], t[1]) + '>' + P('M' + (t[0] - 26) + ' ' + (t[1] + 18) + 'a26 26 0 0 1 52 0z', '#f1d9a0', LINE) + P('M' + (t[0] - 22) + ' ' + (t[1] + 18) + 'a22 18 0 0 1 44 0', 'none', 'stroke="#d8b26a" stroke-width="1"');
        scatter(8, t[0], t[1] - 2, 12, 110 + i).forEach(function (p) { out += R(p.x - 4, p.y - 1, 9, 2, p.k > 0.5 ? '#8a5aa0' : '#b9d38a', 'rx="1" ' + rot(p.a, p.x, p.y)); });
        [[-8, -6], [4, -10], [12, -2]].forEach(function (d) { out += P('M' + (t[0] + d[0]) + ' ' + (t[1] + d[1]) + 'c4-4 10-3 11 1s-4 6-8 5-5-3-3-6z', '#7a4a26', 'stroke="#3f2412" stroke-width=".8"') + C(t[0] + d[0] + 4, t[1] + d[1] + 1, 1.8, '#f3e6cc'); });
        out += E(t[0] - 10, t[1] + 4, 5, 3, '#9cc25a', 'stroke="#5f8a2e" stroke-width=".8"') + greenBits(3, t[0], t[1], 10, 120 + i, '#3f7a2e') + '</g>';
      });
      out += lemonWedge(34, 40, 30, '#8fc04a') + lemonWedge(166, 118, -40, '#8fc04a');
      return out;
    },
    etouffee: function (id) {
      var out = backdrop('butter', id) + plate(94, 76, 62, CAY);
      out += P('M50 66c4-22 30-36 56-30s38 26 32 48-34 30-58 24-34-22-30-42z', '#d9772f', 'stroke="#a34e1a" stroke-width="1"');
      out += P('M60 72c6-12 24-20 44-16', 'none', 'stroke="#f0a24e" stroke-width="3" stroke-linecap="round" opacity=".7"');
      [[74, 64, 20], [100, 58, 80], [118, 78, 140], [86, 92, 200], [64, 84, 300], [104, 96, 250], [92, 74, 10]].forEach(function (p) { out += crawTail(p[0], p[1], p[2]); });
      out += riceMound(118, 52, 1.05, 31) + greenBits(12, 92, 76, 34, 32) + lemonWedge(150, 104, -30);
      out += P('M160 22l-8 36', 'none', 'stroke="#c8ccd0" stroke-width="3" stroke-linecap="round"') + P('M156 18v14M160 18v14M164 18v14', 'none', 'stroke="#c8ccd0" stroke-width="1.6" stroke-linecap="round"');
      return out;
    },
    shortcake: function (id) {
      var out = backdrop('red', id) + plate(98, 82, 56, '#d23a35');
      out += P('M58 96c0-10 18-14 40-14s40 4 40 14-18 14-40 14-40-4-40-14z', '#e1ac62', 'stroke="#a8692e" stroke-width="1.2"');
      out += P('M60 88c8-10 70-10 78 0 4 8-2 12-6 10-6 6-14 2-18 6-8-4-16 4-24 0-8 4-14-2-20 0-6-2-14-4-10-16z', '#fffaf0', 'stroke="#e0d5c0" stroke-width="1"');
      [[72, 84, -20], [92, 80, 10], [112, 84, 30], [126, 90, 60], [82, 92, -50]].forEach(function (b) { out += berry(b[0], b[1], 1.1, b[2]); });
      out += P('M64 74c4-18 22-26 36-26s30 8 34 26c-10 6-60 6-70 0z', '#e8b56c', 'stroke="#a8692e" stroke-width="1.2"') + P('M74 62c8-8 30-8 40 0', 'none', 'stroke="#f6d49c" stroke-width="3" stroke-linecap="round"');
      scatter(10, 98, 62, 14, 141).forEach(function (p) { out += C(p.x, p.y, 0.8, '#fff6e0'); });
      out += berry(162, 36, 1.3, 20) + berry(176, 52, 1.2, -30) + berry(28, 120, 1.3, 40) + P('M168 30c2-4 6-6 10-4', 'none', 'stroke="' + GREEN + '" stroke-width="2"');
      return out;
    },
    soup: function (id) {
      var out = backdrop('green', id) + bowl(90, 76, 58, '#d8e3d9', '#b78a4e');
      out += P('M58 70c10-12 30-18 50-14', 'none', 'stroke="#d4a868" stroke-width="3" stroke-linecap="round" opacity=".7"');
      scatter(30, 90, 76, 42, 151).forEach(function (p) { out += E(p.x, p.y, 3, 2.2, '#efe6cf', 'stroke="#8a7a52" stroke-width=".6" ' + rot(p.a, p.x, p.y)) + C(p.x + 0.8, p.y, 0.9, INK); });
      scatter(9, 90, 76, 38, 152).forEach(function (p) { out += P('M' + (p.x - 8) + ' ' + p.y + 'c4-6 12-6 16 0-4 5-12 5-16 0z', '#2f5a2a', 'stroke="#1e3f1a" stroke-width=".7" ' + rot(p.a, p.x, p.y)); });
      scatter(10, 90, 76, 38, 153).forEach(function (p) { out += R(p.x - 2.5, p.y - 2.5, 5, 5, '#a3412a', 'rx="1" ' + rot(p.a, p.x, p.y)); });
      out += scatter(8, 90, 76, 36, 154).map(function (p) { return C(p.x, p.y, 2.4, '#e88a3a', 'stroke="#b8601a" stroke-width=".6"'); }).join('');
      out += P('M150 92l34 6-8 34-32-10z', '#e7b25a', LINE) + P('M150 92l34 6-2 6-34-6z', '#c78c34');
      return out;
    },
    cornbread: function (id) {
      var out = backdrop('teal', id) + skillet(90, 76, 60, 30);
      out += C(90, 76, 52, '#e4a944', 'stroke="#b27a22" stroke-width="1.4"');
      scatter(30, 90, 76, 46, 161).forEach(function (p) { out += C(p.x, p.y, 1.2 + p.k, '#d49231', 'opacity=".7"'); });
      for (var i = 0; i < 8; i++) { var a = (i * 45 + 10) * Math.PI / 180; out += P('M90 76l' + (Math.cos(a) * 52).toFixed(1) + ' ' + (Math.sin(a) * 52).toFixed(1), 'none', 'stroke="#a86b1a" stroke-width="1.2"'); }
      out += P('M90 76L' + (90 + Math.cos(10 * Math.PI / 180) * 52).toFixed(1) + ' ' + (76 + Math.sin(10 * Math.PI / 180) * 52).toFixed(1) + 'A52 52 0 0 1 ' + (90 + Math.cos(55 * Math.PI / 180) * 52).toFixed(1) + ' ' + (76 + Math.sin(55 * Math.PI / 180) * 52).toFixed(1) + 'z', '#3d3a38');
      out += R(150, 110, 26, 18, '#f7e7a6', 'rx="2" ' + LINE) + R(150, 110, 26, 5, '#fbf2c8', 'rx="2"');
      out += P('M80 58c4-2 8-2 12 0', 'none', 'stroke="#f7d27c" stroke-width="2.4" stroke-linecap="round"');
      return out;
    },
    biscuits: function (id) {
      var out = backdrop('red', id) + P('M18 40l80-22 86 30-20 90-128-6z', '#f6efdf', 'stroke="#d8c8a6" stroke-width="1"');
      out += '<defs><pattern id="' + id + 't" width="10" height="10" patternUnits="userSpaceOnUse">' + R(0, 0, 5, 10, TEAL, 'opacity=".25"') + R(0, 0, 10, 5, TEAL, 'opacity=".25"') + '</pattern></defs>' + P('M18 40l80-22 6 14-80 22z', 'url(#' + id + 't)');
      [[60, 66], [104, 58], [146, 72], [76, 108], [122, 106]].forEach(function (p, i) {
        out += shadow(p[0], p[1], 20) + P('M' + (p[0] - 20) + ' ' + p[1] + 'c-2-12 8-20 20-20s22 8 20 20-10 18-20 18-18-6-20-18z', '#e0a04e', 'stroke="#9a5f1e" stroke-width="1.2"');
        out += P('M' + (p[0] - 12) + ' ' + (p[1] - 6) + 'c4-6 12-8 18-4M' + (p[0] - 6) + ' ' + (p[1] + 4) + 'c4 2 10 2 14-2', 'none', 'stroke="#f4c983" stroke-width="3" stroke-linecap="round"');
        scatter(5, p[0], p[1], 12, 170 + i).forEach(function (q) { out += C(q.x, q.y, 1.4, '#b8742a', 'opacity=".7"'); });
      });
      out += shadow(176, 120, 12) + R(166, 106, 22, 28, '#e8a62a', 'rx="4" ' + LINE) + R(164, 100, 26, 8, '#c9a454', 'rx="2" ' + LINE);
      return out;
    }
  };
  function dishSvg(art, cls, label) {
    var draw = has(DISHES, art) ? DISHES[art] : DISHES.gumbo;
    var id = 'sb' + (++artSeq);
    return '<svg viewBox="0 0 200 150" class="' + (cls || 'block h-auto w-full') + '"' + (label ? ' role="img" aria-label="' + escapeHtml(label) + '"' : ' aria-hidden="true"') + ' focusable="false">' + draw(id) + '</svg>';
  }

  var PRODUCE_SHAPES = {
    citrus: function (c) { return C(24, 26, 15, c, LINE) + C(19, 21, 4, '#fff', 'opacity=".35"') + P('M24 11c2-5 7-7 12-5-3 5-8 6-12 5z', GREEN, LINE) + C(24, 11, 1.4, '#3f5f26'); },
    greens: function (c) { return P('M24 42c-10-6-16-18-12-30 6 4 10 12 12 20 2-10 6-18 12-22 4 12-2 26-12 32z', c, LINE) + P('M24 42V16M24 30l-6-8M24 26l6-8', 'none', 'stroke="#e9f0d6" stroke-width="1.2"'); },
    cabbage: function (c) { return C(24, 26, 15, c, LINE) + P('M14 22c6-8 14-8 20 0M12 30c8-6 16-6 24 0M24 12v28', 'none', 'stroke="#e4f0c8" stroke-width="1.4"'); },
    bulb: function (c) { return P('M24 42c-9 0-13-8-12-14s6-10 12-10 13 4 12 10-3 14-12 14z', c, LINE) + P('M18 30c2-4 6-6 10-5', 'none', 'stroke="#fff" stroke-width="1.6" opacity=".4"') + P('M24 18c-2-6-6-10-10-12M24 18c1-6 4-11 9-13M24 18v-12', 'none', 'stroke="' + GREEN + '" stroke-width="2.4" stroke-linecap="round"'); },
    tuber: function (c) { return P('M8 30c0-8 10-14 20-14s14 6 12 12-10 12-20 12-12-4-12-10z', c, LINE) + C(18, 26, 1.2, INK, 'opacity=".4"') + C(28, 30, 1.2, INK, 'opacity=".4"') + C(22, 34, 1, INK, 'opacity=".4"'); },
    root: function (c) { return P('M14 14c6-2 12 2 14 8l10 20c-8-4-16-10-22-16-4-4-6-10-2-12z', c, LINE) + P('M18 20l4-2M22 26l4-2M27 31l3-2', 'none', 'stroke="' + INK + '" stroke-width="1" opacity=".5"') + P('M14 14c-2-4-6-6-8-6M16 12c0-4-2-8-4-8M18 12c2-4 4-6 8-6', 'none', 'stroke="' + GREEN + '" stroke-width="2.2" stroke-linecap="round"'); },
    berry: function () { return berry(24, 27, 2.2, 0); },
    blueberries: function (c) { return [[17, 20], [29, 19], [23, 30], [33, 31], [14, 32]].map(function (p) { return C(p[0], p[1], 7, c, LINE) + P('M' + (p[0] - 2) + ' ' + (p[1] - 2) + 'l2 2 2-2', 'none', 'stroke="#c8d0ea" stroke-width="1"'); }).join(''); },
    crawfish: function (c) { return P('M14 20c4-4 10-4 12 0l8 10c4 4 6 10 2 12s-8-2-12-6L14 26c-3-2-3-4 0-6z', c, LINE) + P('M14 20c-4-6-2-12 2-14M12 24c-6-2-8-8-6-12', 'none', 'stroke="' + c + '" stroke-width="3" stroke-linecap="round"') + P('M30 34l4-2M26 30l4-2M22 26l4-2', 'none', 'stroke="' + INK + '" stroke-width="1" opacity=".5"') + C(16, 21, 1.2, INK); },
    shrimp: function () { return shrimp(26, 24, 1.6, 20); },
    onion: function (c) { return P('M16 42c-4-4-4-10 2-12h12c6 2 6 8 2 12z', c, LINE) + P('M20 30c-2-10 0-20 2-26M24 30V4M28 30c2-10 2-20 0-26', 'none', 'stroke="#6f9a3c" stroke-width="3" stroke-linecap="round"') + P('M18 42l-2 4M24 42v4M30 42l2 4', 'none', 'stroke="#c9b98f" stroke-width="1"'); },
    peas: function (c) { return P('M8 30c8-14 24-20 34-16-4 12-18 22-34 16z', c, LINE) + [16, 23, 30].map(function (x, i) { return C(x, 25 - i * 2.5, 3.6, '#b9d77a', 'stroke="#5f8f2f" stroke-width=".8"'); }).join(''); },
    pod: function (c) { return okraPod(18, 10, 26, -20, c) + okraPod(28, 12, 24, 10, c); },
    tomato: function (c) { return C(24, 27, 15, c, LINE) + P('M16 22c2-6 8-8 12-6', 'none', 'stroke="#fff" stroke-width="2" opacity=".35"') + P('M24 13l-6-3 4 5-6 2 7 1-1 5 4-4 4 4-1-5 7-1-6-2 4-5z', GREEN, 'stroke="#3f5f26" stroke-width=".8"'); },
    squash: function (c) { return P('M10 36c-4-6 0-12 8-12 6 0 8-6 12-12 3-4 8-4 9 0s-2 10-6 16c-4 8-10 14-16 14-3 0-6-2-7-6z', c, LINE) + P('M36 10l4-4', 'none', 'stroke="' + GREEN + '" stroke-width="3" stroke-linecap="round"'); },
    corn: function (c) { var o = P('M24 6c6 0 9 8 9 18s-3 18-9 18-9-8-9-18 3-18 9-18z', c, LINE); for (var y = 12; y < 40; y += 5) o += P('M16 ' + y + 'h16', 'none', 'stroke="#d29f22" stroke-width=".8"'); return o + P('M16 42c-6-6-8-20-4-30M32 42c6-6 8-20 4-30', 'none', 'stroke="#8fae4a" stroke-width="3" stroke-linecap="round"'); },
    peach: function (c) { return C(24, 27, 15, c, LINE) + P('M24 14c-4 6-4 20 0 28', 'none', 'stroke="#d27a3a" stroke-width="1.2"') + C(18, 22, 6, '#f7c48a', 'opacity=".6"') + P('M24 13c2-4 8-6 12-4-4 4-8 5-12 4z', GREEN, LINE); },
    melon: function (c) { return P('M6 18a18 18 0 0 0 36 0z', '#3f7f3a', LINE) + P('M9 18a15 15 0 0 0 30 0z', c) + [[16, 23], [24, 27], [31, 23], [20, 30], [28, 31]].map(function (p) { return E(p[0], p[1], 1, 1.6, INK); }).join(''); },
    eggplant: function (c) { return P('M30 10c8 6 10 18 4 26s-18 10-24 4 0-16 8-22 6-10 12-8z', c, LINE) + P('M28 8c4 0 8 4 8 6-4 0-6-2-8-6zM30 10l4-6', '#4f7a2e', 'stroke="#3f5f26" stroke-width="1"') + P('M16 30c2-4 6-8 10-10', 'none', 'stroke="#fff" stroke-width="1.6" opacity=".3"'); },
    fig: function (c) { return P('M24 8c4 4 4 6 8 10 6 6 8 14 4 20s-20 6-24 0 0-14 6-20c4-4 2-6 6-10z', c, LINE) + P('M24 8l1-4', 'none', 'stroke="#4f7a2e" stroke-width="2.4" stroke-linecap="round"') + P('M18 26c2-4 4-6 8-7', 'none', 'stroke="#fff" stroke-width="1.6" opacity=".3"'); },
    grapes: function (c) { return [[18, 16], [28, 16], [14, 25], [24, 25], [34, 25], [19, 34], [29, 34], [24, 42]].map(function (p) { return C(p[0], p[1], 5.5, c, 'stroke="' + INK + '" stroke-width="1"') + C(p[0] - 1.5, p[1] - 1.5, 1.4, '#c8a0c0', 'opacity=".7"'); }).join('') + P('M23 10c0-4 2-6 6-7', 'none', 'stroke="#6b4a2a" stroke-width="2"'); },
    pepper: function (c) { return P('M12 18c4-6 20-6 24 0 4 8 2 18-4 22-3 2-5 0-8-2-3 2-5 4-8 2-6-4-8-14-4-22z', c, LINE) + P('M24 16v-6c0-2 2-4 4-4', 'none', 'stroke="#4f6f2a" stroke-width="3" stroke-linecap="round"') + P('M18 22c-1 6 0 12 2 16', 'none', 'stroke="#fff" stroke-width="1.6" opacity=".35"'); },
    nut: function (c) { return E(24, 25, 10, 15, c, LINE) + P('M24 10v30M18 16c2 6 2 12 0 18M30 16c-2 6-2 12 0 18', 'none', 'stroke="#5a3418" stroke-width="1.2"'); },
    pumpkin: function (c) { return E(24, 28, 17, 13, c, LINE) + P('M24 15c-6 4-6 22 0 26M24 15c6 4 6 22 0 26M14 18c-4 6-4 14 0 20M34 18c4 6 4 14 0 20', 'none', 'stroke="#b8601a" stroke-width="1.2"') + P('M24 15c0-4 2-8 6-10', 'none', 'stroke="#6b4a2a" stroke-width="3" stroke-linecap="round"'); },
    mirliton: function (c) { return P('M24 8c8 0 14 10 14 20s-6 14-14 14-14-4-14-14 6-20 14-20z', c, LINE) + P('M18 38c2-4 4-6 6-6s4 2 6 6', 'none', 'stroke="#5f8f2f" stroke-width="1.4"') + P('M20 16c-2 6-2 12 0 16M28 16c2 6 2 12 0 16', 'none', 'stroke="#6f9a3c" stroke-width="1"'); },
    cane: function (c) { return [14, 24, 34].map(function (x, i) { return R(x - 3, 6 + i * 2, 6, 38 - i * 2, c, 'rx="2" ' + LINE) + P('M' + (x - 3) + ' 16h6M' + (x - 3) + ' 27h6M' + (x - 3) + ' 37h6', 'none', 'stroke="#6b6a2a" stroke-width="1.4"'); }).join(''); }
  };
  function produceSvg(id, cls) {
    var p = has(D.PRODUCE, id) ? D.PRODUCE[id] : null;
    if (!p || !has(PRODUCE_SHAPES, p.shape)) return '';
    return '<svg viewBox="0 0 48 48" class="' + (cls || 'size-12') + '" aria-hidden="true" focusable="false">' + PRODUCE_SHAPES[p.shape](p.color) + '</svg>';
  }

  var HAIR = {
    // [behind the head, in front of the head]
    curls: ['<circle cx="20" cy="24" r="9"/><circle cx="44" cy="24" r="9"/><circle cx="24" cy="15" r="9"/><circle cx="40" cy="15" r="9"/><circle cx="32" cy="12" r="9"/><circle cx="18" cy="34" r="7"/><circle cx="46" cy="34" r="7"/>', '<path d="M22 24c2-7 6-10 10-10s8 3 10 10c-3-3-6-4-10-4s-7 1-10 4z"/>'],
    bob: ['<path d="M18 40c-2-14 2-26 14-26s16 12 14 26z"/>', '<path d="M21 27c0-8 5-12 11-12s11 4 11 12c-4-4-7-6-11-6s-7 2-11 6z"/>'],
    cap: ['', '<path d="M20 22c1-7 6-11 12-11s11 4 12 11z"/><path d="M42 21c4 0 8 1 9 3H40z"/>'],
    bun: ['<circle cx="32" cy="10" r="6"/>', '<path d="M21 28c-1-10 4-15 11-15s12 5 11 15c-2-6-6-9-11-9s-9 3-11 9z"/>']
  };
  function portraitSvg(id, cls) {
    var p = has(D.PEOPLE, id) ? D.PEOPLE[id] : null;
    if (!p) return '';
    var hair = has(HAIR, p.hairStyle) ? HAIR[p.hairStyle] : HAIR.bob;
    return '<svg viewBox="0 0 64 64" class="' + (cls || 'size-16') + '" aria-hidden="true" focusable="false">' +
      '<circle cx="32" cy="32" r="32" fill="#efe3cf"/><g fill="' + p.hair + '">' + hair[0] + '</g>' +
      '<path d="M12 64c1-12 9-18 20-18s19 6 20 18z" fill="' + p.shirt + '"/><path d="M27 42h10v7c-3 3-7 3-10 0z" fill="' + p.skin + '"/>' +
      '<ellipse cx="32" cy="29" rx="11" ry="13" fill="' + p.skin + '"/><g fill="' + p.hair + '">' + hair[1] + '</g>' +
      '<circle cx="27.5" cy="30" r="1.3" fill="' + INK + '"/><circle cx="36.5" cy="30" r="1.3" fill="' + INK + '"/>' +
      '<path d="M28.5 36.5c2 1.6 5 1.6 7 0" fill="none" stroke="' + INK + '" stroke-width="1.3" stroke-linecap="round"/>' +
      '<circle cx="24.5" cy="34" r="2" fill="' + CAY + '" opacity=".18"/><circle cx="39.5" cy="34" r="2" fill="' + CAY + '" opacity=".18"/>' +
      (p.glasses ? '<g fill="none" stroke="' + INK + '" stroke-width="1.1"><circle cx="27.5" cy="30" r="3.6"/><circle cx="36.5" cy="30" r="3.6"/><path d="M31.1 30h1.8"/></g>' : '') +
      '</svg>';
  }
  function personName(id) { return has(D.PEOPLE, id) ? D.PEOPLE[id].name : ''; }
  function initArt() {
    $$('[data-portrait]').forEach(function (el) { el.innerHTML = portraitSvg(el.getAttribute('data-portrait'), 'block h-full w-full'); });
    $$('[data-dish]').forEach(function (el) { el.innerHTML = dishSvg(el.getAttribute('data-dish'), 'block h-auto w-full', el.getAttribute('data-dish-label') || ''); });
    $$('[data-produce]').forEach(function (el) { el.innerHTML = produceSvg(el.getAttribute('data-produce'), 'block h-full w-full'); });
  }

  /* ------------------------------------------------------------------
   * 6. Menu, header, reveal, year and date fills
   * ------------------------------------------------------------------ */
  function initMenu() {
    var btn = $('#menu-toggle'), menu = $('#mobile-menu');
    if (!btn || !menu) return;
    function set(open) {
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      menu.hidden = !open;
      $('[data-icon-open]', btn).classList.toggle('hidden', open);
      $('[data-icon-close]', btn).classList.toggle('hidden', !open);
    }
    btn.addEventListener('click', function () { set(btn.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { set(false); btn.focus(); }
    });
    window.addEventListener('resize', function () { if (window.innerWidth >= 1024) set(false); });
  }

  function initHeader() {
    var header = $('#site-header');
    if (!header) return;
    var onScroll = function () { header.classList.toggle('shadow-[0_2px_0_0_#26211c]', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function initReveal() {
    var items = $$('.reveal');
    if (!items.length) return;
    if (reduceMotion || !('IntersectionObserver' in window)) { items.forEach(function (el) { el.classList.add('is-visible'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        // Reveal this element and everything above it, so fast jumps never leave hidden content behind.
        var top = entry.target.getBoundingClientRect().top;
        items.forEach(function (el) {
          if (!el.classList.contains('is-visible') && el.getBoundingClientRect().top <= top + 1) { el.classList.add('is-visible'); io.unobserve(el); }
        });
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { io.observe(el); });
  }

  // The next Sunday letter: the first LETTER_WEEKDAY strictly after today.
  function nextLetterDay() {
    var day = TODAY + 1;
    while (weekdayOf(day) !== D.LETTER_WEEKDAY) day += 1;
    return day;
  }
  function seasonOfMonth(m) {
    var out = 'winter';
    Object.keys(D.SEASONS).forEach(function (k) { if (D.SEASONS[k].months.indexOf(m) !== -1) out = k; });
    return out;
  }
  function listJoin(words) {
    if (words.length < 2) return words.join('');
    return words.slice(0, -1).join(', ') + ' and ' + words[words.length - 1];
  }
  function initDates() {
    $$('[data-year]').forEach(function (el) { el.textContent = String(NOW_PARTS.y); });
    // "Sunday, December 6, 2026" in the header.
    $$('[data-today]').forEach(function (el) { el.textContent = longDate(TODAY) + ', ' + NOW_PARTS.y; });
    $$('[data-weekday]').forEach(function (el) { el.textContent = WEEKDAYS[weekdayOf(TODAY)]; });
    $$('[data-month-name]').forEach(function (el) { el.textContent = MONTHS[MONTH - 1]; });
    // "satsumas, pecans and collard greens": the first three things in season this month.
    $$('[data-season-short]').forEach(function (el) {
      el.textContent = listJoin((D.SEASONAL[MONTH] || []).slice(0, 3).map(function (id) { return D.PRODUCE[id].name.toLowerCase(); }));
    });
    $$('[data-letter-date]').forEach(function (el) { el.textContent = longDate(nextLetterDay()); });
  }

  /* ------------------------------------------------------------------
   * 7. Saved recipes
   * ------------------------------------------------------------------ */
  var RECIPES = D.RECIPES;
  var RECIPE_BY_ID = {};
  RECIPES.forEach(function (r) { RECIPE_BY_ID[r.id] = r; });
  function recipeById(id) { return has(RECIPE_BY_ID, id) ? RECIPE_BY_ID[id] : null; }
  function recipeUrl(r) { return r.post || 'recipe.html?r=' + encodeURIComponent(r.id); }
  function totalTime(r) { return (r.times.prep || 0) + (r.times.cook || 0) + (r.times.rest || 0); }
  function allYear(r) { return r.months.length >= 12; }
  function inSeasonNow(r) { return !allYear(r) && r.months.indexOf(MONTH) !== -1; }
  function yieldWord(r, n) { return n === 1 ? r.yield[0] : r.yield[1]; }

  function readSaved() {
    var raw = readJSON(KEYS.saved), out = [];
    if (Array.isArray(raw)) raw.forEach(function (id) { if (recipeById(id) && out.indexOf(id) === -1) out.push(id); });
    return out;
  }
  var saved = readSaved();
  var savedListeners = [];
  function isSaved(id) { return saved.indexOf(id) !== -1; }
  function syncSaved() {
    $$('[data-save]').forEach(function (b) { b.setAttribute('aria-pressed', isSaved(b.getAttribute('data-save')) ? 'true' : 'false'); });
    $$('[data-saved-count]').forEach(function (el) { el.textContent = String(saved.length); });
    $$('[data-saved-link]').forEach(function (el) { var w = el.querySelector('[data-saved-word]'); if (w) w.textContent = saved.length === 1 ? 'recipe' : 'recipes'; });
    savedListeners.forEach(function (fn) { fn(); });
  }
  function setSaved(id, on) {
    var r = recipeById(id);
    if (!r) return;
    var i = saved.indexOf(id);
    if (on && i === -1) saved.unshift(id);
    if (!on && i !== -1) saved.splice(i, 1);
    writeJSON(KEYS.saved, saved.length ? saved : null);
    syncSaved();
    announce(on ? 'Saved ' + r.title + '. ' + plural(saved.length, 'saved recipe') + '.' : 'Removed ' + r.title + ' from your saved recipes.');
  }
  function initSaveButtons() {
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-save]');
      if (b) { setSaved(b.getAttribute('data-save'), !isSaved(b.getAttribute('data-save'))); return; }
      var u = e.target.closest('[data-unsave]');
      if (u) setSaved(u.getAttribute('data-unsave'), false);
    });
    syncSaved();
  }

  function initSavedPage() {
    var root = $('[data-saved-page]');
    if (!root) return;
    var list = $('[data-saved-list]', root), empty = $('[data-saved-empty]', root), total = $('[data-saved-total]', root);
    var suggest = $('[data-saved-suggest]', root);
    function render() {
      var items = saved.map(recipeById).filter(Boolean);
      total.textContent = items.length ? plural(items.length, 'saved recipe') : 'No saved recipes yet';
      empty.hidden = items.length > 0;
      list.hidden = !items.length;
      list.innerHTML = items.map(function (r) {
        return '<li class="flex min-w-0 flex-col">' + recipeCardHtml(r, { heading: 'h2', noSave: true }) +
          '<div class="flex items-center justify-between gap-3 border-x-2 border-b-2 border-ink bg-card px-4 py-3">' +
          '<a class="link text-[15px]" href="plan.html?add=' + encodeURIComponent(r.id) + '">Add to meal plan<span class="sr-only">: ' + escapeHtml(r.title) + '</span></a>' +
          '<button type="button" class="btn-line btn-sm" data-unsave="' + r.id + '">Remove<span class="sr-only"> ' + escapeHtml(r.title) + '</span></button></div></li>';
      }).join('');
      if (suggest) {
        var picks = RECIPES.filter(inSeasonNow).slice(0, 3);
        suggest.innerHTML = picks.map(function (r) { return '<li class="flex min-w-0">' + recipeCardHtml(r, { heading: 'h3' }) + '</li>'; }).join('');
        syncSaveButtonsIn(suggest);
      }
    }
    savedListeners.push(function () {
      var active = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('data-unsave');
      render();
      if (active) { var next = $('[data-unsave]', list); if (next) next.focus(); else $('h1').focus(); }
    });
    render();
  }

  /* ------------------------------------------------------------------
   * 8. Recipe cards for lists (home, recipes, saved, related)
   * ------------------------------------------------------------------ */
  var HEART = '<svg viewBox="0 0 24 24" class="size-5" aria-hidden="true"><path class="heart-fill" d="M12 20.5s-7.5-4.6-9.3-9.6C1.5 7.4 3.7 4 7.2 4c2.1 0 3.6 1.2 4.8 2.9C13.2 5.2 14.7 4 16.8 4c3.5 0 5.7 3.4 4.5 6.9-1.8 5-9.3 9.6-9.3 9.6z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  function dietChips(r) {
    return r.diets.map(function (d) { return '<span class="chip">' + escapeHtml(D.DIETS[d]) + '</span>'; }).join('');
  }
  function recipeCardHtml(r, opts) {
    opts = opts || {};
    var h = opts.heading || 'h3';
    return '<article class="recipe-tile group relative flex w-full min-w-0 flex-col">' +
      '<div class="relative overflow-hidden border-b-2 border-ink">' + dishSvg(r.art, 'block h-auto w-full transition duration-500 group-hover:scale-[1.03]') +
      (opts.noSave ? '' : '<button type="button" class="heart-btn absolute top-2.5 right-2.5 z-10" data-save="' + r.id + '" aria-pressed="' + (isSaved(r.id) ? 'true' : 'false') + '" aria-label="Save ' + escapeHtml(r.title) + '">' + HEART + '</button>') +
      '</div><div class="flex flex-1 flex-col p-4">' +
      '<p class="meta">' + escapeHtml(D.COURSES[r.course]) + ' <span aria-hidden="true">·</span> <span class="tnum">' + duration(totalTime(r)) + '</span></p>' +
      '<' + h + ' class="mt-1.5 font-display text-[1.35rem] leading-tight text-ink"><a class="after:absolute after:inset-0 hover:text-cayenne-deep" href="' + recipeUrl(r) + '">' + escapeHtml(r.title) + '</a></' + h + '>' +
      (opts.blurb === false ? '' : '<p class="mt-2 text-[15.5px] leading-snug text-ink-soft">' + escapeHtml(r.blurb) + '</p>') +
      (r.diets.length ? '<p class="mt-auto flex flex-wrap gap-1.5 pt-3">' + dietChips(r) + '</p>' : '') +
      '</div></article>';
  }
  function syncSaveButtonsIn(root) {
    $$('[data-save]', root).forEach(function (b) { b.setAttribute('aria-pressed', isSaved(b.getAttribute('data-save')) ? 'true' : 'false'); });
  }
  // Up to `count` other recipes: same course first, then shared months, newest first.
  function relatedTo(r, count) {
    return RECIPES.filter(function (x) { return x.id !== r.id; }).map(function (x, i) {
      var shared = x.months.filter(function (m) { return r.months.indexOf(m) !== -1; }).length;
      return { r: x, score: (x.course === r.course ? 2 : 0) + (shared && !allYear(x) ? 1 : 0), i: i };
    }).sort(function (a, b) { return b.score - a.score || a.i - b.i; }).slice(0, count).map(function (x) { return x.r; });
  }
  function initRelated() {
    $$('[data-related]').forEach(function (root) {
      var r = recipeById(root.getAttribute('data-related'));
      if (!r) return;
      root.innerHTML = relatedTo(r, 3).map(function (x) { return '<li class="flex min-w-0">' + recipeCardHtml(x, { heading: 'h3' }) + '</li>'; }).join('');
    });
  }

  /* ------------------------------------------------------------------
   * 9. The recipe card
   * renderCard(root, recipe) builds the card into [data-recipe-card="<id>"]: servings scaler, US / metric switch,
   * checkable ingredients and steps, step timers, nutrition per serving and for the whole batch, print and cook mode.
   * ------------------------------------------------------------------ */
  var TIMERS = {};       // step index -> { total, left, running, endAt, done, label }
  var timerLoop = null;
  var cardRecipe = null; // the recipe on this page
  var cardServings = 0;

  function clockText(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return h ? h + ':' + pad(m) + ':' + pad(sec) : m + ':' + pad(sec);
  }
  function timerButtonText(t) {
    if (t.done) return 'Restart';
    if (t.running) return 'Pause';
    return t.left < t.total ? 'Resume' : 'Start timer';
  }
  function syncTimer(i) {
    var t = TIMERS[i];
    if (!t) return;
    $$('[data-timer-display="' + i + '"]').forEach(function (el) { el.textContent = t.done ? 'Done' : clockText(t.left); });
    $$('[data-timer-toggle="' + i + '"]').forEach(function (b) { b.textContent = timerButtonText(t); b.setAttribute('aria-pressed', t.running ? 'true' : 'false'); });
    $$('[data-timer-reset="' + i + '"]').forEach(function (b) { b.hidden = !t.done && t.left === t.total; });
    $$('[data-timer-bar="' + i + '"]').forEach(function (b) { b.style.width = ((1 - t.left / t.total) * 100).toFixed(2) + '%'; });
    $$('[data-timer="' + i + '"]').forEach(function (el) { el.classList.toggle('is-running', t.running); el.classList.toggle('is-done', t.done); });
  }
  function tickTimers() {
    var any = false, now = Date.now();
    Object.keys(TIMERS).forEach(function (i) {
      var t = TIMERS[i];
      if (!t.running) return;
      t.left = Math.max(0, t.endAt - now);
      if (t.left === 0) {
        t.running = false; t.done = true;
        announce('Time is up: ' + t.label + ' (step ' + (+i + 1) + ').');
      } else any = true;
      syncTimer(i);
    });
    if (!any && timerLoop) { clearInterval(timerLoop); timerLoop = null; }
  }
  function toggleTimer(i) {
    var t = TIMERS[i];
    if (!t) return;
    if (t.done) { t.done = false; t.left = t.total; }
    if (t.running) {
      t.running = false;
      t.left = Math.max(0, t.endAt - Date.now());
      announce('Timer paused with ' + clockText(t.left) + ' left.');
    } else {
      t.running = true;
      t.endAt = Date.now() + t.left;
      announce(t.left === t.total ? 'Timer started: ' + durationLong(Math.round(t.total / 60000)) + ' for ' + t.label + '.' : 'Timer resumed with ' + clockText(t.left) + ' left.');
      if (!timerLoop) timerLoop = setInterval(tickTimers, 250);
    }
    syncTimer(i);
  }
  function resetTimer(i) {
    var t = TIMERS[i];
    if (!t) return;
    t.running = false; t.done = false; t.left = t.total;
    syncTimer(i);
    announce('Timer reset to ' + clockText(t.total) + '.');
  }
  function timerHtml(i, step) {
    var t = TIMERS[i];
    return '<div class="timer mt-3" data-timer="' + i + '">' +
      '<div class="flex flex-wrap items-center gap-x-3 gap-y-2">' +
      '<span class="timer-face tnum" data-timer-display="' + i + '">' + clockText(t.left) + '</span>' +
      '<button type="button" class="btn-teal btn-sm" data-timer-toggle="' + i + '" aria-pressed="false" aria-describedby="timer-label-' + i + '-' + step + '">' + timerButtonText(t) + '</button>' +
      '<button type="button" class="btn-line btn-sm" data-timer-reset="' + i + '" hidden>Reset</button>' +
      '<span class="text-sm text-muted" id="timer-label-' + i + '-' + step + '">' + escapeHtml(t.label) + ', ' + durationLong(Math.round(t.total / 60000)) + '</span></div>' +
      '<span class="mt-2 block h-1 bg-rule"><span class="timer-bar block h-1 bg-teal" data-timer-bar="' + i + '" style="width:0%"></span></span></div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-timer-toggle]');
    if (b) { toggleTimer(b.getAttribute('data-timer-toggle')); return; }
    var r = e.target.closest('[data-timer-reset]');
    if (r) {
      resetTimer(r.getAttribute('data-timer-reset'));
      var tg = $('[data-timer-toggle="' + r.getAttribute('data-timer-reset') + '"]', r.parentNode);
      if (tg) tg.focus();
    }
  });

  function ingredientHtml(ing, factor, units, i) {
    if (ing.q === null) return '<span data-ing-text>' + escapeHtml(fillTokens(ing.t, units, false, 1)) + '</span>';
    var a = formatAmount(baseAmount(ing, factor), units, true);
    var count = a.count === null ? 1 : a.count;
    var text = fillTokens(escapeHtml(ing.t), units, true, count);
    return '<strong class="font-semibold text-ink" data-amount="' + i + '">' + a.html + '</strong> <span data-ing-text>' + text + '</span>';
  }
  function stepHtml(step, units) { return fillTokens(escapeHtml(step.text), units, true, 1); }
  function firstName(id) { return personName(id).split(' ')[0]; }

  function renderCard(root, r) {
    cardRecipe = r;
    var base = r.serves;
    var fromUrl = intParam('servings', 1, MAX_SERVINGS);
    cardServings = fromUrl || base;
    TIMERS = {};
    r.steps.forEach(function (s, i) { if (s.timer) TIMERS[i] = { total: s.timer * 60000, left: s.timer * 60000, running: false, done: false, label: s.label || 'Step ' + (i + 1) }; });
    var t = r.times;
    var timeRows = [['Prep', t.prep], ['Cook', t.cook]].concat(t.rest ? [['Rest', t.rest]] : []).concat([['Total', totalTime(r)]]);
    var label = r.yield[1].charAt(0).toUpperCase() + r.yield[1].slice(1);

    root.innerHTML =
      '<div class="recipe-card">' +
      '<div class="grid gap-6 border-b-2 border-ink p-5 sm:p-8 md:grid-cols-[1fr_15rem] md:items-start">' +
      '<div class="min-w-0"><p class="hand text-[1.5rem] leading-none text-cayenne">The recipe</p>' +
      '<h2 id="recipe-title" class="mt-2 font-display text-[2rem] leading-[1.08] text-ink sm:text-[2.5rem]">' + escapeHtml(r.title) + '</h2>' +
      '<p class="mt-3 max-w-2xl text-ink-soft">' + escapeHtml(r.blurb) + '</p>' +
      '<p class="mt-3 flex items-center gap-2.5 text-[15px] text-ink-soft"><span class="block size-9 shrink-0 overflow-hidden rounded-full border-2 border-ink">' + portraitSvg(r.by, 'block h-full w-full') + '</span>By ' + escapeHtml(personName(r.by)) + '</p>' +
      '<dl class="mt-5 flex flex-wrap gap-x-6 border-y-2 border-ink">' +
      timeRows.map(function (row) { return '<div class="py-2.5"><dt class="meta">' + row[0] + '</dt><dd class="mt-0.5 font-display text-[1.2rem] whitespace-nowrap tnum">' + duration(row[1]) + '</dd></div>'; }).join('') +
      '<div class="py-2.5"><dt class="meta">Makes</dt><dd class="mt-0.5 font-display text-[1.2rem] whitespace-nowrap tnum" data-yield>' + plural(cardServings, r.yield[0], r.yield[1]) + '</dd></div></dl></div>' +
      '<div class="hidden md:block">' + dishSvg(r.art, 'block h-auto w-full border-2 border-ink') + '</div></div>' +

      '<div class="no-print flex flex-wrap items-center gap-2 border-b border-rule px-5 py-4 sm:px-8">' +
      '<button type="button" class="btn-line btn-sm save-btn" data-save="' + r.id + '" aria-pressed="' + (isSaved(r.id) ? 'true' : 'false') + '">' + HEART + 'Save recipe</button>' +
      '<button type="button" class="btn-line btn-sm" data-cook-open><svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M10 18.5h4"/></svg>Cook mode</button>' +
      '<button type="button" class="btn-line btn-sm" data-print><svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z"/></svg>Print recipe</button>' +
      '<a class="btn-line btn-sm" data-plan-add href="plan.html?add=' + r.id + '"><svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="1.5"/><path d="M3.5 10h17M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/></svg>Add to meal plan</a></div>' +

      '<div class="no-print flex flex-wrap items-end justify-between gap-4 border-b border-rule bg-linen px-5 py-4 sm:px-8">' +
      '<div><label class="field-label" for="servings-input">' + escapeHtml(label) + '</label>' +
      '<div class="flex items-center gap-1.5"><button type="button" class="stepper" data-servings-step="-1" aria-label="Fewer ' + escapeHtml(r.yield[1]) + '"><svg viewBox="0 0 20 20" class="size-4" aria-hidden="true"><path d="M4 10h12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>' +
      '<input id="servings-input" class="field w-20 text-center tnum" type="number" inputmode="numeric" min="1" max="' + MAX_SERVINGS + '" step="1" value="' + cardServings + '" data-servings aria-describedby="servings-hint">' +
      '<button type="button" class="stepper" data-servings-step="1" aria-label="More ' + escapeHtml(r.yield[1]) + '"><svg viewBox="0 0 20 20" class="size-4" aria-hidden="true"><path d="M4 10h12M10 4v12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>' +
      '<button type="button" class="link ml-2 text-[15px]" data-servings-reset hidden>Back to ' + base + '</button></div>' +
      '<p class="field-hint" id="servings-hint" data-servings-hint>Written for ' + plural(base, r.yield[0], r.yield[1]) + '. Choose 1 to ' + MAX_SERVINGS + '.</p></div>' +
      '<div><p class="field-label" id="units-label">Measurements</p><div class="seg" role="group" aria-labelledby="units-label"><button type="button" data-units="us" aria-pressed="true">US</button><button type="button" data-units="metric" aria-pressed="false">Metric</button></div></div></div>' +
      '<p class="no-print border-b border-rule bg-butter-soft px-5 py-3 text-[15.5px] text-ink sm:px-8" data-scale-note hidden></p>' +

      '<div class="grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">' +
      '<div class="min-w-0 border-b border-rule p-5 sm:p-8 md:border-r md:border-b-0"><div class="flex items-baseline justify-between gap-3"><h3 class="font-display text-[1.6rem]">Ingredients</h3>' +
      '<button type="button" class="link no-print text-sm" data-ing-reset hidden>Uncheck all</button></div><div data-ingredients></div></div>' +
      '<div class="min-w-0 p-5 sm:p-8"><h3 class="font-display text-[1.6rem]">Steps</h3><ol class="mt-3" data-steps></ol></div></div>' +

      (r.notes && r.notes.length ? '<div class="border-t-2 border-ink p-5 sm:p-8"><h3 class="font-display text-[1.6rem]">' + escapeHtml(firstName(r.by)) + '’s notes</h3><ul class="mt-3 grid gap-2.5" data-notes></ul></div>' : '') +
      '<div class="border-t-2 border-ink p-5 sm:p-8"><div class="flex flex-wrap items-baseline justify-between gap-2"><h3 class="font-display text-[1.6rem]">Nutrition</h3><p class="text-sm text-muted">Estimated from the ingredients; not lab tested.</p></div>' +
      '<div class="relative mt-3 overflow-x-auto"><table class="nutri w-full min-w-[20rem] text-left tnum" data-nutrition></table></div></div>' +
      '</div>';

    var input = $('[data-servings]', root), hint = $('[data-servings-hint]', root);
    var resetBtn = $('[data-servings-reset]', root);
    var hintText = hint.textContent;
    var announceTimer = null;

    function renderIngredients() {
      var factor = cardServings / base, html = '', open = false, n = 0;
      r.ingredients.forEach(function (ing, i) {
        if (ing.h) {
          if (open) html += '</ul>';
          html += '<h4 class="mt-5 mb-1 hand text-[1.25rem] text-teal">' + escapeHtml(ing.h) + '</h4><ul class="grid">';
          open = true;
          return;
        }
        if (!open) { html += '<ul class="mt-2 grid">'; open = true; }
        n++;
        html += '<li class="ing-row"><label class="flex cursor-pointer items-start gap-3 py-2"><input type="checkbox" class="check mt-1" data-ing-check="' + i + '"><span class="min-w-0">' + ingredientHtml(ing, factor, unitsPref, i) + '</span></label></li>';
      });
      if (open) html += '</ul>';
      var box = $('[data-ingredients]', root);
      var checked = $$('[data-ing-check]:checked', box).map(function (c) { return c.getAttribute('data-ing-check'); });
      box.innerHTML = html;
      checked.forEach(function (k) { var c = $('[data-ing-check="' + k + '"]', box); if (c) { c.checked = true; c.closest('.ing-row').classList.add('is-checked'); } });
      return n;
    }
    function renderSteps() {
      var ol = $('[data-steps]', root);
      var checked = $$('[data-step-check]:checked', ol).map(function (c) { return c.getAttribute('data-step-check'); });
      ol.innerHTML = r.steps.map(function (s, i) {
        return '<li class="step-row border-b border-rule py-4 last:border-b-0" data-step-row="' + i + '"><div class="flex items-start gap-3">' +
          '<input type="checkbox" class="check mt-1.5" id="step-check-' + i + '" data-step-check="' + i + '">' +
          '<div class="min-w-0 flex-1"><label for="step-check-' + i + '" class="hand cursor-pointer text-[1.3rem] leading-none text-cayenne">Step ' + (i + 1) + '</label>' +
          '<p class="step-text mt-1.5 text-[17px] leading-relaxed" data-step-text>' + stepHtml(s, unitsPref) + '</p>' + (s.timer ? timerHtml(i, 'card') : '') + '</div></div></li>';
      }).join('');
      checked.forEach(function (k) { var c = $('[data-step-check="' + k + '"]', ol); if (c) { c.checked = true; c.closest('.step-row').classList.add('is-checked'); } });
      Object.keys(TIMERS).forEach(syncTimer);
    }
    function renderNotes() {
      var ul = $('[data-notes]', root);
      if (ul) ul.innerHTML = r.notes.map(function (n) { return '<li class="flex gap-3"><span class="mt-2.5 block size-2 shrink-0 rotate-45 bg-cayenne" aria-hidden="true"></span><span>' + fillTokens(escapeHtml(n), unitsPref, true, 1) + '</span></li>'; }).join('');
    }
    function renderNutrition() {
      var n = r.nutrition, s = cardServings;
      var rows = [['Calories', n.cal, ''], ['Fat', n.fat, ' g'], ['Carbohydrates', n.carbs, ' g'], ['Protein', n.protein, ' g'], ['Sodium', n.sodium, ' mg']];
      $('[data-nutrition]', root).innerHTML = '<thead><tr><th scope="col" class="w-2/5"><span class="sr-only">Nutrient</span></th><th scope="col">Per ' + escapeHtml(r.yield[0]) + '</th><th scope="col" data-nutri-all>All ' + plural(s, r.yield[0], r.yield[1]) + '</th></tr></thead><tbody>' +
        rows.map(function (row) { return '<tr><th scope="row">' + row[0] + '</th><td>' + num(row[1]) + row[2] + '</td><td data-nutri-total>' + num(row[1] * s) + row[2] + '</td></tr>'; }).join('') + '</tbody>';
    }
    function renderScale(fromUser) {
      input.value = String(cardServings);
      input.removeAttribute('aria-invalid');
      hint.textContent = hintText;
      hint.classList.remove('field-error');
      $('[data-servings-step="-1"]', root).disabled = cardServings <= 1;
      $('[data-servings-step="1"]', root).disabled = cardServings >= MAX_SERVINGS;
      resetBtn.hidden = cardServings === base;
      $('[data-yield]', root).textContent = plural(cardServings, r.yield[0], r.yield[1]);
      var note = $('[data-scale-note]', root);
      note.hidden = !(r.scaleNote && cardServings !== base);
      if (r.scaleNote) note.innerHTML = fillTokens(escapeHtml(r.scaleNote), unitsPref, true, 1);
      $$('[data-plan-add]').forEach(function (a) { a.setAttribute('href', 'plan.html?add=' + r.id + (cardServings !== base ? '&s=' + cardServings : '')); });
      renderIngredients();
      renderNutrition();
      setParams({ servings: cardServings !== base ? String(cardServings) : null });
      if (fromUser) {
        clearTimeout(announceTimer);
        announceTimer = setTimeout(function () { announce('Ingredients scaled for ' + plural(cardServings, r.yield[0], r.yield[1]) + '.'); }, 400);
      }
    }
    function setServings(n, fromUser) {
      cardServings = clamp(n, 1, MAX_SERVINGS);
      renderScale(fromUser);
    }

    $$('[data-servings-step]', root).forEach(function (b) {
      b.addEventListener('click', function () { setServings(cardServings + Number(b.getAttribute('data-servings-step')), true); });
    });
    resetBtn.addEventListener('click', function () { setServings(base, true); input.focus(); });
    input.addEventListener('input', function () {
      var v = input.value.trim();
      if (/^\d{1,2}$/.test(v) && +v >= 1 && +v <= MAX_SERVINGS) {
        cardServings = +v;
        var pos = input.value;
        renderScale(true);
        input.value = pos;
      } else if (v !== '') {
        input.setAttribute('aria-invalid', 'true');
        hint.textContent = 'Enter a whole number from 1 to ' + MAX_SERVINGS + '.';
        hint.classList.add('field-error');
      }
    });
    input.addEventListener('change', function () { renderScale(false); });

    root.addEventListener('change', function (e) {
      var c = e.target;
      if (c.matches('[data-ing-check]')) {
        c.closest('.ing-row').classList.toggle('is-checked', c.checked);
        $('[data-ing-reset]', root).hidden = !$('[data-ing-check]:checked', root);
      }
      if (c.matches('[data-step-check]')) c.closest('.step-row').classList.toggle('is-checked', c.checked);
    });
    $('[data-ing-reset]', root).addEventListener('click', function () {
      $$('[data-ing-check]', root).forEach(function (c) { c.checked = false; c.closest('.ing-row').classList.remove('is-checked'); });
      this.hidden = true;
      announce('All ingredients unchecked.');
    });
    $('[data-print]', root).addEventListener('click', function () {
      document.body.classList.add('print-recipe');
      window.print();
    });
    window.addEventListener('afterprint', function () { document.body.classList.remove('print-recipe'); });

    unitListeners.push(function () { renderIngredients(); renderSteps(); renderNotes(); renderScale(false); });
    renderSteps();
    renderNotes();
    renderScale(false);
    afterRestore(function () { input.value = String(cardServings); $$('input[type="checkbox"]', root).forEach(function (c) { c.checked = false; }); });
  }
  function initCards() {
    var root = $('[data-recipe-card]');
    if (!root) return;
    var r = recipeById(root.getAttribute('data-recipe-card'));
    if (!r) return;
    renderCard(root, r);
    $$('[data-jump]').forEach(function (a) {
      a.addEventListener('click', function () { var h = $('#recipe-title'); if (h) setTimeout(function () { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }, 0); });
    });
  }

  /* ------------------------------------------------------------------
   * 10. Cook mode
   * A full-screen dialog with one step at a time. Left and right arrow keys move between steps; Escape closes it.
   * While it is open the page asks the browser to keep the screen on (Screen Wake Lock API) and says whether it could.
   * ------------------------------------------------------------------ */
  var WAKE_TEXT = {
    on: 'Your screen will stay on while cook mode is open.',
    unsupported: 'This browser can’t keep your screen on. Tap it now and then, or turn up the screen timeout while you cook.',
    refused: 'Your screen may still turn off: the browser didn’t allow it to stay on (battery saver can do this).'
  };
  function initCookMode() {
    var dlg = $('#cook-mode');
    if (!dlg || !cardRecipe) return;
    var r = cardRecipe, step = 0, opener = null, lock = null;
    var status = $('[data-wake-status]', dlg);
    $('[data-cook-recipe]', dlg).textContent = r.title;
    $('[data-cook-total]', dlg).textContent = String(r.steps.length);

    function requestWake() {
      if (!('wakeLock' in navigator) || !navigator.wakeLock || typeof navigator.wakeLock.request !== 'function') { status.textContent = WAKE_TEXT.unsupported; return; }
      navigator.wakeLock.request('screen').then(function (l) {
        lock = l;
        status.textContent = WAKE_TEXT.on;
        l.addEventListener('release', function () { lock = null; });
      }).catch(function () { status.textContent = WAKE_TEXT.refused; });
    }
    function releaseWake() {
      if (lock) { try { lock.release(); } catch (e) { /* already released */ } lock = null; }
    }
    function render(move) {
      var s = r.steps[step];
      $('[data-cook-num]', dlg).textContent = String(step + 1);
      $('[data-cook-text]', dlg).innerHTML = stepHtml(s, unitsPref);
      $('[data-cook-timer]', dlg).innerHTML = s.timer ? timerHtml(step, 'cook') : '';
      if (s.timer) syncTimer(step);
      $('[data-cook-prev]', dlg).disabled = step === 0;
      $('[data-cook-next]', dlg).textContent = step === r.steps.length - 1 ? 'Finish' : 'Next step';
      $('[data-cook-progress]', dlg).style.width = ((step + 1) / r.steps.length * 100).toFixed(2) + '%';
      $$('[data-cook-dot]', dlg).forEach(function (d, i) { d.classList.toggle('bg-cayenne', i <= step); });
      if (move) announce('Step ' + (step + 1) + ' of ' + r.steps.length + '.');
    }
    function go(delta) {
      var next = step + delta;
      if (next < 0) return;
      if (next >= r.steps.length) { dlg.close(); return; }
      step = next;
      render(true);
    }
    $('[data-cook-dots]', dlg).innerHTML = r.steps.map(function () { return '<span class="h-1.5 flex-1 bg-rule" data-cook-dot></span>'; }).join('');
    function open(e) {
      opener = e && e.currentTarget ? e.currentTarget : null;
      // Start at the first step that isn't checked off on the card.
      step = 0;
      for (var i = 0; i < r.steps.length; i++) { var c = $('[data-step-check="' + i + '"]'); if (!c || !c.checked) { step = i; break; } }
      render(false);
      if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
      document.documentElement.classList.add('overflow-hidden');
      requestWake();
      $('[data-cook-next]', dlg).focus();
    }
    $$('[data-cook-open]').forEach(function (b) { b.addEventListener('click', open); });
    $('[data-cook-prev]', dlg).addEventListener('click', function () { go(-1); });
    $('[data-cook-next]', dlg).addEventListener('click', function () { go(1); });
    $('[data-cook-close]', dlg).addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    });
    dlg.addEventListener('close', function () {
      releaseWake();
      document.documentElement.classList.remove('overflow-hidden');
      if (opener) opener.focus();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' && dlg.open && !lock) requestWake();
    });
    unitListeners.push(function () { if (dlg.open) render(false); });
  }

  /* ------------------------------------------------------------------
   * 11. Recipe page: recipe.html?r=<id> shows any recipe from data.js (red beans when there is no valid id).
   * ------------------------------------------------------------------ */
  var DEFAULT_RECIPE = 'red-beans';
  function initRecipePage() {
    var page = $('[data-recipe-page]');
    if (!page) return;
    var id = params.get('r');
    var r = recipeById(id) || recipeById(DEFAULT_RECIPE);
    var set = function (sel, v) { $$(sel, page).forEach(function (el) { el.textContent = v; }); };
    set('[data-r-title]', r.title);
    set('[data-r-blurb]', r.blurb);
    set('[data-r-course]', D.COURSES[r.course]);
    set('[data-r-by]', personName(r.by));
    set('[data-r-role]', D.PEOPLE[r.by].role + ', ' + D.PEOPLE[r.by].town);
    set('[data-r-date]', fullDate(parseIso(r.date)));
    set('[data-r-total]', duration(totalTime(r)));
    $$('[data-r-date]', page).forEach(function (el) { el.setAttribute('datetime', r.date); });
    $$('[data-r-portrait]', page).forEach(function (el) { el.innerHTML = portraitSvg(r.by, 'block h-full w-full'); });
    $$('[data-r-art]', page).forEach(function (el) { el.innerHTML = dishSvg(r.art, 'block h-auto w-full', r.title); });
    $$('[data-r-course-link]', page).forEach(function (a) { a.setAttribute('href', 'recipes.html?course=' + r.course); });
    $$('[data-r-post]', page).forEach(function (a) { a.hidden = !r.post; if (r.post) a.setAttribute('href', r.post); });
    $$('[data-r-season]', page).forEach(function (el) {
      el.textContent = allYear(r) ? 'Good all year' : 'Best in ' + listJoin(Object.keys(D.SEASONS).filter(function (k) { return D.SEASONS[k].months.some(function (m) { return r.months.indexOf(m) !== -1; }); }).map(function (k) { return D.SEASONS[k].label.toLowerCase(); }));
    });
    document.title = r.title + ' | Saltbox';
    var meta = $('meta[name="description"]');
    if (meta) meta.setAttribute('content', r.blurb);
    $('[data-recipe-card]').setAttribute('data-recipe-card', r.id);
    var rel = $('[data-related]');
    if (rel) rel.setAttribute('data-related', r.id);
    // Keep a valid ?r= and drop an invalid one.
    if (id !== null && !recipeById(id)) setParams({ r: null });
  }

  /* ------------------------------------------------------------------
   * 12. Recipe index (recipes.html)
   * Filters: course, diets (all must match), total time bucket and season, plus a word search. Each option shows how
   * many recipes it would leave with the other filters kept. The state is in the URL:
   * ?course=main&diet=vegetarian,gluten-free&time=quick&season=winter&q=okra
   * ------------------------------------------------------------------ */
  function bucketOf(r) {
    var t = totalTime(r), out = '';
    Object.keys(D.TIMES).forEach(function (k) { var b = D.TIMES[k]; if (!out && t >= (b.min || 0) && (b.max === undefined || t <= b.max)) out = k; });
    return out;
  }
  function inSeason(r, season) { return D.SEASONS[season].months.some(function (m) { return r.months.indexOf(m) !== -1; }); }
  var SEARCH_TEXT = {};
  RECIPES.forEach(function (r) {
    SEARCH_TEXT[r.id] = fold([r.title, r.short, r.blurb, D.COURSES[r.course], personName(r.by)].concat(r.ingredients.map(function (i) { return i.t || ''; })).concat(r.diets.map(function (d) { return D.DIETS[d]; })).join(' ').replace(/\{[^}]*\}/g, ' '));
  });
  function matches(r, st) {
    if (st.course && r.course !== st.course) return false;
    for (var i = 0; i < st.diets.length; i++) if (r.diets.indexOf(st.diets[i]) === -1) return false;
    if (st.time && bucketOf(r) !== st.time) return false;
    if (st.season && !inSeason(r, st.season)) return false;
    if (st.q) {
      var words = fold(st.q).split(/\s+/).filter(Boolean), hay = SEARCH_TEXT[r.id];
      for (var w = 0; w < words.length; w++) if (hay.indexOf(words[w]) === -1) return false;
    }
    return true;
  }
  function countWith(st, change) {
    var s = { course: st.course, diets: st.diets.slice(), time: st.time, season: st.season, q: st.q };
    Object.keys(change).forEach(function (k) { s[k] = change[k]; });
    return RECIPES.filter(function (r) { return matches(r, s); }).length;
  }
  function initRecipeIndex() {
    var root = $('[data-recipe-index]');
    if (!root) return;
    var grid = $('[data-recipe-grid]', root), countEl = $('[data-recipe-count]', root), empty = $('[data-recipe-empty]', root);
    var search = $('[data-f-q]', root);
    var st = { course: '', diets: [], time: '', season: '', q: '' };
    var p = params.get('course'); if (has(D.COURSES, p)) st.course = p;
    p = params.get('time'); if (has(D.TIMES, p)) st.time = p;
    p = params.get('season'); if (has(D.SEASONS, p)) st.season = p;
    (params.get('diet') || '').split(',').forEach(function (d) { if (has(D.DIETS, d) && st.diets.indexOf(d) === -1) st.diets.push(d); });
    p = params.get('q'); if (p) st.q = p.slice(0, 60);
    search.value = st.q;
    var now = seasonOfMonth(MONTH);
    $$('[data-season-now]', root).forEach(function (el) { el.hidden = el.getAttribute('data-season-now') !== now; });

    function render(announceIt) {
      var list = RECIPES.filter(function (r) { return matches(r, st); });
      grid.innerHTML = list.map(function (r) { return '<li class="flex min-w-0">' + recipeCardHtml(r, { heading: 'h2' }) + '</li>'; }).join('');
      empty.hidden = list.length > 0;
      var text = plural(list.length, 'recipe') + (st.q ? ' matching “' + st.q + '”' : '');
      countEl.textContent = text;
      $$('[data-f-course]', root).forEach(function (b) {
        var v = b.getAttribute('data-f-course');
        b.setAttribute('aria-pressed', v === st.course ? 'true' : 'false');
        $('[data-count]', b).textContent = String(countWith(st, { course: v }));
      });
      $$('[data-f-diet]', root).forEach(function (b) {
        var v = b.getAttribute('data-f-diet'), on = st.diets.indexOf(v) !== -1;
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        $('[data-count]', b).textContent = String(countWith(st, { diets: on ? st.diets : st.diets.concat([v]) }));
      });
      $$('[data-f-time]', root).forEach(function (b) {
        var v = b.getAttribute('data-f-time');
        b.setAttribute('aria-pressed', v === st.time ? 'true' : 'false');
        $('[data-count]', b).textContent = String(countWith(st, { time: v }));
      });
      $$('[data-f-season]', root).forEach(function (b) {
        var v = b.getAttribute('data-f-season');
        b.setAttribute('aria-pressed', v === st.season ? 'true' : 'false');
        $('[data-count]', b).textContent = String(countWith(st, { season: v }));
      });
      var active = !!(st.course || st.diets.length || st.time || st.season || st.q);
      $$('[data-recipe-clear-top]', root).forEach(function (b) { b.hidden = !active; });
      setParams({ course: st.course, diet: st.diets.join(','), time: st.time, season: st.season, q: st.q });
      if (announceIt) announce(text + '.');
    }
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-f-course],[data-f-diet],[data-f-time],[data-f-season]');
      if (b) {
        if (b.hasAttribute('data-f-course')) st.course = b.getAttribute('data-f-course');
        else if (b.hasAttribute('data-f-time')) st.time = b.getAttribute('data-f-time');
        else if (b.hasAttribute('data-f-season')) st.season = b.getAttribute('data-f-season');
        else {
          var d = b.getAttribute('data-f-diet'), i = st.diets.indexOf(d);
          if (i === -1) st.diets.push(d); else st.diets.splice(i, 1);
        }
        render(true);
        return;
      }
      if (e.target.closest('[data-recipe-clear],[data-recipe-clear-top]')) {
        st = { course: '', diets: [], time: '', season: '', q: '' };
        search.value = '';
        render(true);
        search.focus();
      }
    });
    var t = null;
    search.addEventListener('input', function () {
      clearTimeout(t);
      t = setTimeout(function () { st.q = search.value.trim().slice(0, 60); render(true); }, 180);
    });
    $('[data-f-form]', root).addEventListener('submit', function (e) { e.preventDefault(); st.q = search.value.trim().slice(0, 60); render(true); });
    afterRestore(function () { search.value = st.q; });
    render(false);
  }

  /* ------------------------------------------------------------------
   * 13. Home: dinner picker, in season now, latest recipes, next class
   * ------------------------------------------------------------------ */
  // Dinner candidates: mains and stews. In-season recipes come first, then the rest, each newest first.
  function dinnerList(time, diet) {
    var list = RECIPES.filter(function (r) {
      if (r.course !== 'main' && r.course !== 'stew') return false;
      if (time !== 'any' && totalTime(r) > D.TIMES[time].max) return false;
      if (diet !== 'any' && r.diets.indexOf(diet) === -1) return false;
      return true;
    });
    return list.filter(inSeasonNow).concat(list.filter(function (r) { return !inSeasonNow(r); }));
  }
  function initDinner() {
    var root = $('[data-dinner]');
    if (!root) return;
    var time = 'any', diet = 'any', index = 0, list = [];
    var out = $('[data-dinner-result]', root), next = $('[data-dinner-next]', root), count = $('[data-dinner-count]', root);
    function pick(reset) {
      list = dinnerList(time, diet);
      if (reset) index = list.length ? TODAY % list.length : 0;
      $$('[data-dinner-time]', root).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-dinner-time') === time ? 'true' : 'false'); });
      $$('[data-dinner-diet]', root).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-dinner-diet') === diet ? 'true' : 'false'); });
      next.disabled = list.length < 2;
      if (!list.length) {
        count.textContent = 'No ideas';
        out.innerHTML = '<p class="p-6 text-ink-soft" data-dinner-none>Nothing on the blog fits both of those yet. Try a longer cooking time or another diet.</p>';
        return;
      }
      var r = list[index];
      count.textContent = 'Idea ' + (index + 1) + ' of ' + list.length;
      out.innerHTML = '<div class="grid gap-0 sm:grid-cols-[13rem_1fr]"><div class="border-b-2 border-ink sm:border-r-2 sm:border-b-0">' + dishSvg(r.art, 'block h-full w-full object-cover') + '</div>' +
        '<div class="min-w-0 p-5"><p class="hand text-[1.3rem] leading-none text-cayenne">' + (inSeasonNow(r) ? 'In season now' : 'Good any night') + '</p>' +
        '<h3 class="mt-2 font-display text-[1.6rem] leading-tight"><a class="hover:text-cayenne-deep" href="' + recipeUrl(r) + '" data-dinner-title>' + escapeHtml(r.title) + '</a></h3>' +
        '<p class="mt-2 text-[15.5px] text-ink-soft">' + escapeHtml(r.blurb) + '</p>' +
        '<p class="mt-3 text-[15px] font-semibold tnum" data-dinner-meta>Ready in ' + duration(totalTime(r)) + ' · Serves ' + r.serves + '</p></div></div>';
    }
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-dinner-time],[data-dinner-diet]');
      if (b) {
        if (b.hasAttribute('data-dinner-time')) time = b.getAttribute('data-dinner-time');
        else diet = b.getAttribute('data-dinner-diet');
        pick(true);
        announce(list.length ? 'Tonight: ' + list[index].title + '.' : 'No dinner ideas match.');
      }
    });
    next.addEventListener('click', function () {
      if (list.length < 2) return;
      index = (index + 1) % list.length;
      pick(false);
      announce('Tonight: ' + list[index].title + '.');
    });
    pick(true);
  }
  function initSeasonal() {
    $$('[data-season-produce]').forEach(function (ul) {
      ul.innerHTML = (D.SEASONAL[MONTH] || []).map(function (id) {
        return '<li class="flex flex-col items-center gap-2 text-center"><span class="block size-16 rounded-full border-2 border-ink bg-card p-2">' + produceSvg(id, 'block h-full w-full') + '</span><span class="text-[15px] leading-tight font-semibold">' + escapeHtml(D.PRODUCE[id].name) + '</span></li>';
      }).join('');
    });
    $$('[data-season-note]').forEach(function (el) { el.textContent = D.MONTH_NOTES[MONTH] || ''; });
    $$('[data-season-recipes]').forEach(function (ul) {
      ul.innerHTML = RECIPES.filter(inSeasonNow).slice(0, 3).map(function (r) { return '<li class="flex min-w-0">' + recipeCardHtml(r, { heading: 'h3', blurb: false }) + '</li>'; }).join('');
    });
    $$('[data-season-link]').forEach(function (a) { a.setAttribute('href', 'recipes.html?season=' + seasonOfMonth(MONTH)); });
  }
  function initLatest() {
    $$('[data-latest]').forEach(function (ul) {
      var n = +ul.getAttribute('data-latest') || 6;
      ul.innerHTML = RECIPES.slice(0, n).map(function (r) { return '<li class="flex min-w-0">' + recipeCardHtml(r, { heading: 'h3' }) + '</li>'; }).join('');
    });
  }

  /* ------------------------------------------------------------------
   * 14. Meal plan and shopping list (plan.html)
   * Today and the next six days (Central time). Each day takes one recipe and a number of servings. The shopping list
   * adds up every planned recipe's ingredients scaled to its servings, merges the same item (volumes in teaspoons,
   * weights in ounces, counts by unit), and groups them by store aisle.
   * ------------------------------------------------------------------ */
  function planWindow() { var out = []; for (var i = 0; i < PLAN_DAYS; i++) out.push(TODAY + i); return out; }
  function readPlan() {
    var raw = readJSON(KEYS.plan), out = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    planWindow().forEach(function (day) {
      var key = isoOf(day);
      if (!has(raw, key)) return;
      var v = raw[key];
      if (!v || typeof v !== 'object' || !recipeById(v.r)) return;
      var s = typeof v.s === 'number' && Math.floor(v.s) === v.s && v.s >= 1 && v.s <= MAX_SERVINGS ? v.s : recipeById(v.r).serves;
      out[key] = { r: v.r, s: s };
    });
    return out;
  }
  var LIST_ID = /^[a-z-]+\|(v|w|n|c:[a-z]+)$/;
  function readChecked() {
    var raw = readJSON(KEYS.list), out = [];
    if (raw && typeof raw === 'object' && Array.isArray(raw.checked)) raw.checked.forEach(function (id) { if (typeof id === 'string' && LIST_ID.test(id) && out.indexOf(id) === -1 && out.length < 300) out.push(id); });
    return out;
  }
  // The combined list: [{ aisle, label, items: [{ id, text, html, recipes: [short names] }] }].
  function buildList(plan, units) {
    var items = {}, order = [];
    Object.keys(plan).sort().forEach(function (date) {
      var r = recipeById(plan[date].r), factor = plan[date].s / r.serves;
      r.ingredients.forEach(function (ing) {
        if (!ing.k || !has(D.ITEMS, ing.k) || D.ITEMS[ing.k].shop === false) return;
        var kind = ing.q === null ? 'n' : kindOf(ing.u);
        var id = ing.k + '|' + (kind === 'c' ? 'c:' + (ing.u || 'each') : kind);
        if (!has(items, id)) { items[id] = { id: id, key: ing.k, kind: kind, unit: kind === 'c' ? ing.u : '', value: 0, whole: true, recipes: [] }; order.push(id); }
        var it = items[id];
        if (kind !== 'n') { it.value += baseAmount(ing, factor).value; if (!ing.whole) it.whole = false; }
        if (it.recipes.indexOf(r.short) === -1) it.recipes.push(r.short);
      });
    });
    // "As needed" items are dropped when the same thing is also on the list with an amount.
    var quantified = {};
    order.forEach(function (id) { if (items[id].kind !== 'n') quantified[items[id].key] = true; });
    var groups = {};
    order.forEach(function (id) {
      var it = items[id], cat = D.ITEMS[it.key];
      if (it.kind === 'n' && has(quantified, it.key)) return;
      var text, html;
      if (it.kind === 'n') { text = cat.name + ' (as needed)'; html = escapeHtml(cat.name) + ' <span class="text-muted">(as needed)</span>'; }
      else {
        var a = formatAmount({ kind: it.kind, value: it.value, unit: it.unit, whole: it.whole }, units, true);
        var name = it.kind === 'c' && !it.unit && a.count > 1 && cat.plural ? cat.plural : cat.name;
        text = a.text + ' ' + name; html = '<strong class="font-semibold">' + a.html + '</strong> ' + escapeHtml(name);
      }
      if (!has(groups, cat.aisle)) groups[cat.aisle] = [];
      groups[cat.aisle].push({ id: id, text: text, html: html, sort: cat.name.toLowerCase(), recipes: it.recipes });
    });
    return Object.keys(D.AISLES).filter(function (a) { return has(groups, a); }).map(function (a) {
      return { aisle: a, label: D.AISLES[a], items: groups[a].sort(function (x, y) { return x.sort < y.sort ? -1 : x.sort > y.sort ? 1 : 0; }) };
    });
  }
  function recipeOptions() {
    return Object.keys(D.COURSES).map(function (c) {
      var rs = RECIPES.filter(function (r) { return r.course === c; });
      return '<optgroup label="' + escapeHtml(D.COURSES[c]) + '">' + rs.map(function (r) { return '<option value="' + r.id + '">' + escapeHtml(r.title) + '</option>'; }).join('') + '</optgroup>';
    }).join('');
  }
  function initPlan() {
    var root = $('[data-plan]');
    if (!root) return;
    var plan = readPlan(), checked = readChecked();
    var days = planWindow();
    var dayList = $('[data-plan-days]', root), note = $('[data-plan-note]', root);
    var listRoot = $('[data-list]', root), listEmpty = $('[data-list-empty]', root), status = $('[data-list-status]', root);
    var lastList = [];
    $$('[data-plan-week]', root).forEach(function (el) { el.textContent = longDate(days[0]) + ' to ' + longDate(days[days.length - 1]); });

    function save() { writeJSON(KEYS.plan, Object.keys(plan).length ? plan : null); }
    function saveChecked() { writeJSON(KEYS.list, checked.length ? { checked: checked } : null); }
    function dayLabel(i) { return i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : WEEKDAYS[weekdayOf(days[i])]; }
    function say(msg) { note.textContent = msg; note.hidden = !msg; announce(msg); }

    dayList.innerHTML = days.map(function (day, i) {
      var iso = isoOf(day);
      return '<li class="plan-day grid gap-3 border-b border-rule py-4 sm:grid-cols-[8.5rem_1fr]" data-plan-day="' + iso + '">' +
        '<div><p class="hand text-[1.35rem] leading-none text-cayenne">' + dayLabel(i) + '</p><p class="mt-1 text-[15px] font-semibold text-ink-soft">' + shortDay(day) + '</p></div>' +
        '<div class="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">' +
        '<div class="min-w-0"><label class="sr-only" for="plan-r-' + i + '">Dinner for ' + longDate(day) + '</label><select id="plan-r-' + i + '" class="field" data-plan-select><option value="">Nothing planned</option>' + recipeOptions() + '</select></div>' +
        '<div class="flex items-center gap-2"><label class="text-[15px] font-semibold" for="plan-s-' + i + '">Servings</label><input id="plan-s-' + i + '" class="field w-20 text-center tnum" type="number" inputmode="numeric" min="1" max="' + MAX_SERVINGS + '" data-plan-servings disabled>' +
        '<button type="button" class="btn-icon" data-plan-clear aria-label="Clear ' + longDate(day) + '" disabled><svg viewBox="0 0 20 20" class="size-4" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>' +
        '<p class="text-[15px] sm:col-span-2" data-plan-link hidden></p></div></li>';
    }).join('');

    function syncRow(row) {
      var iso = row.getAttribute('data-plan-day'), p = has(plan, iso) ? plan[iso] : null;
      var sel = $('[data-plan-select]', row), srv = $('[data-plan-servings]', row), clr = $('[data-plan-clear]', row), link = $('[data-plan-link]', row);
      sel.value = p ? p.r : '';
      srv.disabled = !p; clr.disabled = !p;
      srv.value = p ? String(p.s) : '';
      srv.removeAttribute('aria-invalid');
      link.hidden = !p;
      if (p) { var r = recipeById(p.r); link.innerHTML = '<a class="link" href="' + recipeUrl(r) + (p.s !== r.serves ? (r.post ? '?' : '&') + 'servings=' + p.s : '') + '">Open the recipe<span class="sr-only">: ' + escapeHtml(r.title) + '</span></a> <span class="text-muted">· ' + duration(totalTime(r)) + ', written for ' + plural(r.serves, r.yield[0], r.yield[1]) + '</span>'; }
    }
    function syncAll() {
      $$('[data-plan-day]', dayList).forEach(syncRow);
      var n = Object.keys(plan).length;
      $$('[data-plan-summary]', root).forEach(function (el) { el.textContent = n + ' of ' + PLAN_DAYS + ' dinners planned'; });
      renderList();
    }
    function renderList() {
      lastList = buildList(plan, unitsPref);
      var total = 0, left = 0;
      listRoot.innerHTML = lastList.map(function (g) {
        return '<div class="list-aisle"><h3 class="mt-5 hand text-[1.3rem] text-teal">' + escapeHtml(g.label) + '</h3><ul class="mt-1 grid">' + g.items.map(function (it) {
          total++;
          var on = checked.indexOf(it.id) !== -1;
          if (!on) left++;
          return '<li class="ing-row' + (on ? ' is-checked' : '') + '"><label class="flex cursor-pointer items-start gap-3 py-1.5"><input type="checkbox" class="check mt-1" data-list-item="' + escapeHtml(it.id) + '"' + (on ? ' checked' : '') + '><span class="min-w-0"><span data-list-text>' + it.html + '</span><span class="block text-[13.5px] text-muted">for ' + escapeHtml(it.recipes.join(', ')) + '</span></span></label></li>';
        }).join('') + '</ul></div>';
      }).join('');
      listEmpty.hidden = total > 0;
      $$('[data-list-count]', root).forEach(function (el) { el.textContent = plural(total, 'item'); });
      $$('[data-list-left]', root).forEach(function (el) { el.textContent = !total ? 'Plan a dinner to start' : !left ? 'Everything is checked off' : plural(left, 'item') + ' left to buy'; });
      $$('[data-list-copy],[data-list-uncheck]', root).forEach(function (b) { b.disabled = !total; });
    }

    dayList.addEventListener('change', function (e) {
      var row = e.target.closest('[data-plan-day]');
      if (!row) return;
      var iso = row.getAttribute('data-plan-day');
      if (e.target.matches('[data-plan-select]')) {
        var r = recipeById(e.target.value);
        if (r) { plan[iso] = { r: r.id, s: has(plan, iso) && plan[iso].r === r.id ? plan[iso].s : r.serves }; announce(r.title + ' planned for ' + longDate(parseIso(iso)) + '.'); }
        else { delete plan[iso]; announce('Nothing planned for ' + longDate(parseIso(iso)) + '.'); }
        save(); syncRow(row); syncAll();
      }
    });
    dayList.addEventListener('input', function (e) {
      if (!e.target.matches('[data-plan-servings]')) return;
      var row = e.target.closest('[data-plan-day]'), iso = row.getAttribute('data-plan-day'), v = e.target.value.trim();
      if (!has(plan, iso)) return;
      if (/^\d{1,2}$/.test(v) && +v >= 1 && +v <= MAX_SERVINGS) {
        e.target.removeAttribute('aria-invalid');
        plan[iso].s = +v; save(); renderList();
        syncPlanLink(row);
      } else e.target.setAttribute('aria-invalid', 'true');
    });
    function syncPlanLink(row) { var keep = $('[data-plan-servings]', row).value; syncRow(row); $('[data-plan-servings]', row).value = keep; }
    dayList.addEventListener('focusout', function (e) { if (e.target.matches('[data-plan-servings]')) syncRow(e.target.closest('[data-plan-day]')); });
    dayList.addEventListener('click', function (e) {
      var b = e.target.closest('[data-plan-clear]');
      if (!b) return;
      var row = b.closest('[data-plan-day]'), iso = row.getAttribute('data-plan-day');
      delete plan[iso]; save(); syncAll();
      $('[data-plan-select]', row).focus();
      announce('Cleared ' + longDate(parseIso(iso)) + '.');
    });

    listRoot.addEventListener('change', function (e) {
      var c = e.target.closest('[data-list-item]');
      if (!c) return;
      var id = c.getAttribute('data-list-item'), i = checked.indexOf(id);
      if (c.checked && i === -1) checked.push(id);
      if (!c.checked && i !== -1) checked.splice(i, 1);
      saveChecked();
      c.closest('.ing-row').classList.toggle('is-checked', c.checked);
      var total = $$('[data-list-item]', listRoot).length, left = $$('[data-list-item]:not(:checked)', listRoot).length;
      $$('[data-list-left]', root).forEach(function (el) { el.textContent = !total ? 'Plan a dinner to start' : !left ? 'Everything is checked off' : plural(left, 'item') + ' left to buy'; });
    });
    $('[data-list-uncheck]', root).addEventListener('click', function () {
      checked = []; saveChecked(); renderList();
      announce('Every item is unchecked.');
    });
    function listText() {
      var lines = ['Saltbox shopping list, ' + longDate(days[0]) + ' to ' + longDate(days[days.length - 1])], n = 0;
      lastList.forEach(function (g) {
        var rows = g.items.filter(function (it) { return checked.indexOf(it.id) === -1; });
        if (!rows.length) return;
        lines.push('', g.label);
        rows.forEach(function (it) { lines.push('- ' + it.text); n++; });
      });
      return { text: lines.join('\n'), count: n };
    }
    function copyFallback(text) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.className = 'fixed top-0 left-0 opacity-0';
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      return ok;
    }
    $('[data-list-copy]', root).addEventListener('click', function () {
      var out = listText(), btn = this;
      function done(ok) {
        var msg = !out.count ? 'Everything is checked off, so there is nothing to copy.' : ok ? 'Copied ' + plural(out.count, 'item') + ' to your clipboard.' : 'Copying didn’t work in this browser. Select the list and copy it instead.';
        status.textContent = msg;
        announce(msg);
        btn.focus();
      }
      if (!out.count) { done(false); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(out.text).then(function () { done(true); }, function () { done(copyFallback(out.text)); });
      else done(copyFallback(out.text));
    });
    $('[data-plan-fill]', root).addEventListener('click', function () {
      var planned = Object.keys(plan).map(function (k) { return plan[k].r; });
      var queue = saved.filter(function (id) { return planned.indexOf(id) === -1; }), added = 0;
      if (!saved.length) { say('You have no saved recipes yet. Tap the heart on any recipe to save it.'); return; }
      days.forEach(function (day) {
        var iso = isoOf(day);
        if (!has(plan, iso) && queue.length) { var r = recipeById(queue.shift()); plan[iso] = { r: r.id, s: r.serves }; added++; }
      });
      save(); syncAll();
      say(added ? 'Added ' + plural(added, 'saved recipe') + ' to your week.' : queue.length ? 'Every day already has a dinner.' : 'Your saved recipes are already on the plan.');
    });
    $('[data-plan-reset]', root).addEventListener('click', function () {
      plan = {}; save(); syncAll();
      say('Your week is cleared.');
    });

    // From a recipe card: plan.html?add=<id>&s=<servings> puts it on the first open day.
    var addId = params.get('add');
    if (addId !== null) {
      var r = recipeById(addId);
      if (r) {
        var s = intParam('s', 1, MAX_SERVINGS) || r.serves, already = null, free = null;
        days.forEach(function (day) { var iso = isoOf(day); if (has(plan, iso) && plan[iso].r === r.id && already === null) already = day; if (!has(plan, iso) && free === null) free = day; });
        if (already !== null) say(r.title + ' is already on your plan for ' + longDate(already) + '.');
        else if (free !== null) { plan[isoOf(free)] = { r: r.id, s: s }; save(); say('Added ' + r.title + ' to ' + longDate(free) + '.'); }
        else say('Your week is full. Choose a day below to swap in ' + r.title + '.');
      }
      setParams({ add: null, s: null });
    }
    unitListeners.push(renderList);
    afterRestore(syncAll);
    syncAll();
  }

  /* ------------------------------------------------------------------
   * 15. Form helper
   * setupForm(form, checks, onSuccess): checks is { fieldName: function (value, form) -> error message or '' }.
   * The forms don't send anything yet. To connect a real endpoint (for example Formspree), send the data where
   * onSuccess is called and show the success state only when the service answers OK:
   *
   *   fetch('https://formspree.io/f/your-id', { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
   *     .then(function (r) { if (r.ok) onSuccess(form); else showError(); });
   * ------------------------------------------------------------------ */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function setupForm(form, checks, onSuccess) {
    form.setAttribute('novalidate', '');
    function fieldOf(name) { return form.elements[name]; }
    function errorEl(name) { return $('[data-error-for="' + name + '"]', form); }
    function isGroup(f) { return f && f.length !== undefined && !f.tagName; }
    function setError(name, msg) {
      var f = fieldOf(name), err = errorEl(name);
      if (err) { err.textContent = msg; err.hidden = !msg; }
      if (isGroup(f)) {
        Array.prototype.forEach.call(f, function (x) { if (msg) x.setAttribute('aria-invalid', 'true'); else x.removeAttribute('aria-invalid'); });
      } else if (f && f.type !== 'hidden') {
        f.setAttribute('aria-invalid', msg ? 'true' : 'false');
      }
    }
    function valueOf(f) {
      if (isGroup(f)) { var v = ''; Array.prototype.forEach.call(f, function (x) { if (x.checked) v = x.value; }); return v; }
      return f && f.value !== undefined ? String(f.value).trim() : '';
    }
    function check(name) {
      var msg = checks[name](valueOf(fieldOf(name)), form);
      setError(name, msg);
      return msg;
    }
    form.checkField = check;
    Object.keys(checks).forEach(function (name) {
      var f = fieldOf(name);
      if (!f) return;
      var els = isGroup(f) ? Array.prototype.slice.call(f) : [f];
      els.forEach(function (el) {
        // Clear an error as soon as the value is fixed (while typing), so nothing moves when focus leaves the field.
        el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') === 'true' && !checks[name](valueOf(fieldOf(name)), form)) setError(name, ''); });
        el.addEventListener('blur', function () { if (el.value && el.type !== 'radio' && el.type !== 'checkbox' && el.getAttribute('aria-invalid') !== 'true') check(name); });
        el.addEventListener('change', function () { if (el.getAttribute('aria-invalid') === 'true' || el.type === 'radio') check(name); });
      });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = null;
      Object.keys(checks).forEach(function (name) {
        if (check(name) && !first) first = name;
      });
      if (first) {
        var f = fieldOf(first);
        var el = isGroup(f) ? f[0] : f;
        if (el && el.focus) el.focus();
        announce('Please check the highlighted fields.');
        return;
      }
      onSuccess(form);
    });
  }
  function required(label) { return function (v) { return v ? '' : 'Enter ' + label + '.'; }; }
  function emailCheck(v) {
    if (!v) return 'Enter your email address.';
    return EMAIL_RE.test(v) ? '' : 'Enter an email address like name@example.com.';
  }
  function showSuccess(form, ok) {
    form.hidden = true;
    ok.hidden = false;
    ok.focus();
    var top = ok.getBoundingClientRect().top + window.scrollY - 120;
    if (top < window.scrollY) window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  /* ------------------------------------------------------------------
   * 16. Classes, newsletter and comment forms
   * Class dates: Thursdays 6:00 p.m. and Saturdays 10:00 a.m. (CLASS_SLOTS, Central), from CLASS_LEAD_DAYS after
   * today, skipping federal holidays (the day and the day observed), CLOSED_EVERY_YEAR and CLOSED_DAYS.
   * Topic: CLASS_TOPICS[(week * 2 + (Saturday ? 1 : 0)) % 6], week = floor((day + 4) / 7) with day numbers counted from
   * 1970-01-01. Seats left: seats - ((day * 37 + topic index * 11) % seats), so always 1 to seats.
   * ------------------------------------------------------------------ */
  function classDates(count) {
    var out = [], day = TODAY + D.CLASS_LEAD_DAYS, guard = 0;
    while (out.length < count && guard++ < 400) {
      var wd = weekdayOf(day);
      if (has(D.CLASS_SLOTS, String(wd)) && isClassDayOpen(day)) {
        var week = Math.floor((day + 4) / 7);
        var idx = (week * 2 + (wd === 6 ? 1 : 0)) % D.CLASS_TOPICS.length;
        var topic = D.CLASS_TOPICS[idx], slot = D.CLASS_SLOTS[String(wd)];
        out.push({ day: day, iso: isoOf(day), topic: topic, slot: slot, left: topic.seats - ((day * 37 + idx * 11) % topic.seats) });
      }
      day += 1;
    }
    return out;
  }
  function slotText(c) { return clock12(hm(c.slot.start)) + ' to ' + clock12(hm(c.slot.end)); }
  function seatsLeftText(n) { return n === 1 ? '1 seat left' : n + ' seats left'; }
  function initNextClass() {
    var els = $$('[data-next-class]');
    if (!els.length) return;
    var c = classDates(1)[0];
    els.forEach(function (el) { el.textContent = longDate(c.day) + ' at ' + clock12(hm(c.slot.start)) + ': ' + c.topic.title + '. ' + seatsLeftText(c.left) + '.'; });
    $$('[data-next-class-link]').forEach(function (a) { a.setAttribute('href', 'classes.html?class=' + c.iso); });
  }
  function initClasses() {
    var listEl = $('[data-classes]'), form = $('[data-class-form]');
    if (!listEl || !form) return;
    var classes = classDates(D.CLASS_COUNT);
    listEl.innerHTML = classes.map(function (c) {
      var p = ymdOf(c.day), low = c.left <= 3;
      return '<li class="class-row grid gap-4 border-b-2 border-ink py-5 sm:grid-cols-[6.5rem_1fr_auto] sm:items-center">' +
        '<div class="date-tag"><span class="block text-[12px] font-bold tracking-[0.16em] uppercase">' + WEEKDAYS[weekdayOf(c.day)].slice(0, 3) + '</span><span class="block font-display text-[1.7rem] leading-none">' + MONTHS[p.m - 1].slice(0, 3) + ' ' + p.d + '</span></div>' +
        '<div class="min-w-0"><h3 class="font-display text-[1.35rem] leading-tight">' + escapeHtml(c.topic.title) + '</h3>' +
        '<p class="mt-1 text-[15.5px] text-ink-soft">' + escapeHtml(c.topic.blurb) + '</p>' +
        '<p class="mt-1.5 text-[15px] font-semibold tnum">' + escapeHtml(c.slot.label) + ', ' + slotText(c) + ' · ' + money(c.topic.price) + ' a seat · <span class="' + (low ? 'text-cayenne-deep' : 'text-teal') + '" data-class-left>' + seatsLeftText(c.left) + '</span></p></div>' +
        '<button type="button" class="btn-ink btn-sm" data-class-pick="' + c.iso + '">Save me a seat<span class="sr-only"> on ' + longDate(c.day) + '</span></button></li>';
    }).join('');

    var opts = $('[data-class-options]', form);
    opts.innerHTML = classes.map(function (c, i) {
      return '<label class="choice"><input type="radio" name="classDate" value="' + c.iso + '" class="check"' + (i === 0 ? ' data-first' : '') + '><span class="min-w-0"><span class="block font-semibold">' + shortDay(c.day) + ' · ' + escapeHtml(c.topic.title) + '</span><span class="block text-sm text-ink-soft">' + slotText(c) + ', ' + money(c.topic.price) + ' a seat, ' + seatsLeftText(c.left) + '</span></span></label>';
    }).join('');
    function byIso(iso) { var hit = null; classes.forEach(function (c) { if (c.iso === iso) hit = c; }); return hit; }
    function choose(iso, focus) {
      var r = $('input[name="classDate"][value="' + iso + '"]', form);
      if (!r) return;
      r.checked = true;
      r.dispatchEvent(new Event('change', { bubbles: true }));
      if (focus) { r.focus(); r.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' }); }
    }
    listEl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-class-pick]');
      if (!b) return;
      if (form.hidden) $('[data-class-again]').click();
      choose(b.getAttribute('data-class-pick'), true);
      var c = byIso(b.getAttribute('data-class-pick'));
      announce('Chose ' + c.topic.title + ' on ' + longDate(c.day) + '.');
    });
    // ?class=YYYY-MM-DD or ?topic=<id> picks a class when the page opens.
    var want = params.get('class'), topic = params.get('topic');
    function pickFromUrl() {
      if (byIso(want)) choose(want, false);
      else if (typeof topic === 'string') classes.some(function (c) { if (c.topic.id === topic) { choose(c.iso, false); return true; } return false; });
    }
    pickFromUrl();

    setupForm(form, {
      classDate: function (v) { return byIso(v) ? '' : 'Choose a class.'; },
      seats: function (v, f) {
        var c = byIso(valueOf(f.elements.classDate)), n = +v;
        if (!(n >= 1 && n <= 4)) return 'Choose how many seats.';
        if (c && n > c.left) return c.left === 1 ? 'Only 1 seat is left in that class.' : 'Only ' + c.left + ' seats are left in that class.';
        return '';
      },
      firstName: required('your first name'),
      lastName: required('your last name'),
      email: emailCheck
    }, function () {
      var c = byIso(valueOf(form.elements.classDate)), seats = +form.elements.seats.value;
      var ok = $('[data-class-success]');
      $('[data-ok-name]', ok).textContent = form.elements.firstName.value.trim();
      $('[data-ok-class]', ok).textContent = c.topic.title;
      $('[data-ok-when]', ok).textContent = longDate(c.day) + ', ' + slotText(c);
      $('[data-ok-seats]', ok).textContent = plural(seats, 'seat');
      $('[data-ok-total]', ok).textContent = money(c.topic.price * seats);
      $('[data-ok-ref]', ok).textContent = refCode('SB');
      $('[data-ok-email]', ok).textContent = form.elements.email.value.trim();
      showSuccess(form, ok);
    });
    function valueOf(group) { var v = ''; Array.prototype.forEach.call(group, function (x) { if (x.checked) v = x.value; }); return v; }
    // Changing the class re-checks the seat count against what is left.
    opts.addEventListener('change', function () { if (form.elements.seats.getAttribute('aria-invalid') === 'true' && form.checkField) form.checkField('seats'); });
    $('[data-class-again]').addEventListener('click', function () {
      form.reset();
      $('[data-class-success]').hidden = true;
      form.hidden = false;
      $('input[name="classDate"]', form).focus();
    });
    afterRestore(function () { resetControls('[data-class-form] input, [data-class-form] select, [data-class-form] textarea'); pickFromUrl(); });
  }
  function initLetter() {
    $$('[data-letter-form]').forEach(function (form) {
      var ok = form.parentNode.querySelector('[data-letter-success]');
      setupForm(form, { letterFirst: required('your first name'), letterEmail: emailCheck }, function () {
        $('[data-letter-name]', ok).textContent = form.elements.letterFirst.value.trim();
        $('[data-letter-next]', ok).textContent = longDate(nextLetterDay());
        showSuccess(form, ok);
      });
    });
  }
  function initComments() {
    var form = $('[data-comment-form]');
    if (!form) return;
    var ok = $('[data-comment-success]');
    var msg = form.elements.comment, counter = $('[data-comment-count]', form);
    function count() { if (counter) counter.textContent = msg.value.length + ' / ' + msg.maxLength; }
    msg.addEventListener('input', count);
    setupForm(form, {
      name: required('your name'),
      email: emailCheck,
      comment: function (v) { return !v ? 'Write your comment.' : v.length < 10 ? 'Write a little more, at least 10 characters.' : ''; }
    }, function () {
      $('[data-comment-name]', ok).textContent = form.elements.name.value.trim().split(/\s+/)[0];
      showSuccess(form, ok);
    });
    $('[data-comment-again]').addEventListener('click', function () { form.reset(); count(); ok.hidden = true; form.hidden = false; form.elements.name.focus(); });
    afterRestore(function () { resetControls('[data-comment-form] input, [data-comment-form] textarea'); count(); });
    count();
  }

  /* ------------------------------------------------------------------
   * 17. Boot
   * ------------------------------------------------------------------ */
  function boot() {
    initMenu();
    initHeader();
    initDates();
    initArt();
    initRecipePage();
    initSaveButtons();
    initSavedPage();
    initCards();
    initCookMode();
    initRelated();
    initRecipeIndex();
    initDinner();
    initSeasonal();
    initLatest();
    initPlan();
    initNextClass();
    initClasses();
    initLetter();
    initComments();
    initUnitButtons();
    syncSaved();
    initReveal();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
