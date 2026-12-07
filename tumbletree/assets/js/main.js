/* Tumbletree — site script
 * Vanilla JavaScript, no dependencies. Content lives in assets/js/data.js (window.TUMBLETREE).
 * Sections:
 *  1. Settings that aren't content (storage keys, the ?now= preview switch)
 *  2. Helpers (formatting, safe storage, URL parameters, announcements)
 *  3. Time: Central "now", federal holidays, center closures and family events
 *  4. Drawn art: scenes, rooms, people, icons and kid-art doodles
 *  5. Menu, header, scroll reveal, copyright year and the "open today" line
 *  6. Right now at Tumbletree (home and day pages)
 *  7. Daily rhythm: the schedule switcher (day page) and short rhythms (programs page)
 *  8. Tuition: the estimator and the rate table (tuition page)
 *  9. This week's menu (calendar page) and today's lunch (home)
 * 10. Calendar of closures and family events, and the next closure (home)
 * 11. Handbook search (families page)
 * 12. Form helper
 * 13. Tour and waitlist form: tour times, children, waitlist outlook, saved draft (visit page)
 * 14. Boot
 */
(function () {
  'use strict';

  var D = window.TUMBLETREE;
  if (!D) return;

  /* ------------------------------------------------------------------
   * 1. Settings
   * ------------------------------------------------------------------ */
  // localStorage keys. Values are validated when read (see DOCS.md, "Saved data").
  var KEYS = {
    estimate: 'tumbletree:estimate', // { birth, days, care, sibling, addon }: the tuition estimator
    draft: 'tumbletree:visit-draft'  // the tour and waitlist form, saved as it is filled in; removed on success
  };

  // Everything a visitor reads as "now" is worked out from the current time in Central time: what each room is
  // doing, whether the center is open, the menu week, the calendar, tour times and waitlist months.
  // A preview parameter ?now=YYYY-MM-DDTHH:MM (Central) pretends it is another moment, for reviews and screenshots.
  // Set to false on a live site if you prefer.
  var ALLOW_NOW_PARAM = true;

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
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); }
  function money(n) { return '$' + groupThousands(String(Math.round(n))); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function announce(msg) {
    var r = $('#live-region');
    if (!r) return;
    r.textContent = '';
    setTimeout(function () { r.textContent = msg; }, 40);
  }
  // "Mila, Theo and June"
  function listJoin(words) {
    if (words.length < 2) return words.join('');
    return words.slice(0, -1).join(', ') + ' and ' + words[words.length - 1];
  }
  // A reference like "TT-4821" (four digits, never starting with 0).
  function refCode(prefix) { return prefix + '-' + (1000 + Math.floor(Math.random() * 9000)); }
  function fold(s) {
    s = String(s).toLowerCase();
    try { s = s.normalize('NFD').replace(/[̀-ͯ]/g, ''); } catch (e) { /* old browsers */ }
    return s.replace(/[’']/g, "'");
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
  function isPlainObject(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function cleanText(v, max) { return typeof v === 'string' ? v.slice(0, max) : ''; }

  var params = new URLSearchParams(window.location.search);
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
  // "Tuesday, December 8"
  function longDate(day) { var p = ymdOf(day); return WEEKDAYS[weekdayOf(day)] + ', ' + MONTHS[p.m - 1] + ' ' + p.d; }
  // "Tue, Dec 8"
  // "March 15, 2024"
  function fullDate(day) { var p = ymdOf(day); return MONTHS[p.m - 1] + ' ' + p.d + ', ' + p.y; }
  // "December 8"
  function isoOf(day) { var p = ymdOf(day); return p.y + '-' + pad(p.m) + '-' + pad(p.d); }
  function parseIso(s) {
    var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(typeof s === 'string' ? s : '');
    if (!m) return null;
    var day = dayNumber(+m[1], +m[2], +m[3]);
    return isoOf(day) === s ? day : null;
  }
  function hm(s) { var p = s.split(':'); return +p[0] * 60 + +p[1]; }
  // "6:45 a.m." in the house style; noon is "12:00 p.m."
  function clock12(minutes) {
    var h = Math.floor(minutes / 60), m = minutes % 60;
    var suffix = h < 12 ? 'a.m.' : 'p.m.';
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + ':' + pad(m) + ' ' + suffix;
  }

  // "Now": the real time, or ?now=YYYY-MM-DDTHH:MM read as Central time.
  var FIXED_NOW = false;
  function readNow() {
    var raw = ALLOW_NOW_PARAM ? params.get('now') : null;
    var m = raw && /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/.exec(raw);
    if (m && +m[4] < 24 && +m[5] < 60 && parseIso(m[1] + '-' + m[2] + '-' + m[3]) !== null) {
      var d = zonedToDate(+m[1], +m[2], +m[3], +m[4], +m[5]);
      if (!isNaN(d.getTime())) { FIXED_NOW = true; return d; }
    }
    return new Date();
  }
  var NOW_PARTS = zoneParts(readNow());
  var TODAY = dayNumber(NOW_PARTS.y, NOW_PARTS.m, NOW_PARTS.d);
  var NOW_MIN = NOW_PARTS.hh * 60 + NOW_PARTS.mm;
  var OPEN_MIN = hm(D.SITE.open), CLOSE_MIN = hm(D.SITE.close);
  // The first day of the month `offset` months from this one: { y, m }.
  function monthFromNow(offset) {
    var i = NOW_PARTS.y * 12 + (NOW_PARTS.m - 1) + offset;
    return { y: Math.floor(i / 12), m: (i % 12) + 1 };
  }

  // Rule helpers for any year.
  function nthWeekday(year, month, weekday, n) {
    var first = dayNumber(year, month, 1);
    return first + ((weekday - weekdayOf(first) + 7) % 7) + (n - 1) * 7;
  }
  function lastWeekday(year, month, weekday) {
    var end = dayNumber(year, month + 1, 1) - 1;
    return end - ((weekdayOf(end) - weekday + 7) % 7);
  }
  // A fixed-date holiday as the weekday it is observed: Saturday moves to Friday, Sunday to Monday.
  function observed(year, month, d) {
    var day = dayNumber(year, month, d), wd = weekdayOf(day);
    return wd === 6 ? day - 1 : wd === 0 ? day + 1 : day;
  }

  /* US federal holidays for any year (used to skip tour days), with both the date itself and the day it is
     observed. */
  var holidayCache = {};
  function federalHolidays(year) {
    if (holidayCache[year]) return holidayCache[year];
    var list = [];
    function fixed(month, d) { list.push(dayNumber(year, month, d)); list.push(observed(year, month, d)); }
    fixed(1, 1);                              // New Year's Day
    list.push(nthWeekday(year, 1, 1, 3));     // Martin Luther King Jr. Day
    list.push(nthWeekday(year, 2, 1, 3));     // Washington's Birthday
    list.push(lastWeekday(year, 5, 1));       // Memorial Day
    fixed(6, 19);                             // Juneteenth
    fixed(7, 4);                              // Independence Day
    list.push(nthWeekday(year, 9, 1, 1));     // Labor Day
    list.push(nthWeekday(year, 10, 1, 2));    // Columbus Day
    fixed(11, 11);                            // Veterans Day
    list.push(nthWeekday(year, 11, 4, 4));    // Thanksgiving
    fixed(12, 25);                            // Christmas Day
    holidayCache[year] = list;
    return list;
  }
  function isFederalHoliday(day) {
    var y = ymdOf(day).y;
    return federalHolidays(y).indexOf(day) !== -1 || federalHolidays(y + 1).indexOf(day) !== -1;
  }

  /* Center closures (D.CLOSURES). Each rule returns the weekday the center is closed in a given year, or null. */
  var CLOSURE_RULES = {
    newYear: function (y) { return observed(y, 1, 1); },
    memorial: function (y) { return lastWeekday(y, 5, 1); },
    july4: function (y) { return observed(y, 7, 4); },
    fridayBeforeLabor: function (y) { return nthWeekday(y, 9, 1, 1) - 3; },
    labor: function (y) { return nthWeekday(y, 9, 1, 1); },
    thanksgiving: function (y) { return nthWeekday(y, 11, 4, 4); },
    dayAfterThanksgiving: function (y) { return nthWeekday(y, 11, 4, 4) + 1; },
    // December 24 when it is Monday to Thursday; Thursday the 23rd when the 24th is a Friday (Christmas is then
    // observed on the Friday); none on a weekend.
    christmasEve: function (y) {
      var day = dayNumber(y, 12, 24), wd = weekdayOf(day);
      return wd >= 1 && wd <= 4 ? day : wd === 5 ? day - 1 : null;
    },
    christmas: function (y) { return observed(y, 12, 25); },
    thirdFridayMarch: function (y) { return nthWeekday(y, 3, 5, 3); }
  };
  var EVENT_RULES = {
    secondThursdayDecember: function (y) { return nthWeekday(y, 12, 4, 2); },
    lastFridayJanuary: function (y) { return lastWeekday(y, 1, 5); },
    lastThursdayMay: function (y) { return lastWeekday(y, 5, 4); },
    secondThursdaySeptember: function (y) { return nthWeekday(y, 9, 4, 2); }
  };
  var EXTRA_CLOSED = (D.CLOSED_DAYS || []).map(parseIso).filter(function (d) { return d !== null; });
  var closureCache = {};
  // Closures in one calendar year: [{ day, id, name, note }], one entry per day, in date order.
  function closuresIn(year) {
    if (closureCache[year]) return closureCache[year];
    var seen = {}, out = [];
    // The previous year's rules too: New Year's Day on a Saturday closes Friday, December 31.
    [year - 1, year, year + 1].forEach(function (y) {
      D.CLOSURES.forEach(function (c) {
        if (!has(CLOSURE_RULES, c.rule)) return;
        var day = CLOSURE_RULES[c.rule](y);
        if (day === null || ymdOf(day).y !== year || has(seen, String(day))) return;
        seen[day] = true;
        out.push({ day: day, id: c.id, name: c.name, note: c.note || '' });
      });
    });
    EXTRA_CLOSED.forEach(function (day) {
      if (ymdOf(day).y === year && !has(seen, String(day))) { seen[day] = true; out.push({ day: day, id: 'closed-' + isoOf(day), name: 'Center closed', note: '' }); }
    });
    out.sort(function (a, b) { return a.day - b.day; });
    closureCache[year] = out;
    return out;
  }
  function closureOn(day) {
    var hit = null;
    closuresIn(ymdOf(day).y).forEach(function (c) { if (c.day === day) hit = c; });
    return hit;
  }
  function isOpenDay(day) { var wd = weekdayOf(day); return wd >= 1 && wd <= 5 && !closureOn(day); }
  function nextOpenDay(from) { var day = from, guard = 0; while (!isOpenDay(day) && guard++ < 30) day += 1; return day; }
  // Closures and events from `from` (inclusive) to `to` (exclusive), in date order.
  function calendarBetween(from, to) {
    var out = [], y0 = ymdOf(from).y, y1 = ymdOf(to).y;
    for (var y = y0; y <= y1; y++) {
      closuresIn(y).forEach(function (c) { if (c.day >= from && c.day < to) out.push({ kind: 'closed', day: c.day, id: c.id, name: c.name, note: c.note }); });
      D.EVENTS.forEach(function (e) {
        if (!has(EVENT_RULES, e.rule)) return;
        var day = EVENT_RULES[e.rule](y);
        if (day >= from && day < to && isOpenDay(day)) out.push({ kind: 'event', day: day, id: e.id, name: e.name, note: e.text, time: e.time });
      });
    }
    out.sort(function (a, b) { return a.day - b.day || (a.kind === 'closed' ? -1 : 1); });
    return out;
  }
  // The calendar covers today through the day before the same date next year.
  var YEAR_END = dayNumber(NOW_PARTS.y + 1, NOW_PARTS.m, NOW_PARTS.d);
  // "today", "tomorrow", "in 18 days"
  function relDays(day) {
    var n = day - TODAY;
    return n === 0 ? 'today' : n === 1 ? 'tomorrow' : 'in ' + n + ' days';
  }

  /* ------------------------------------------------------------------
   * 4. Drawn art
   * Every picture is inline SVG drawn here and placed into [data-art="<key>"] (optional data-art-label for a
   * text alternative; without one the picture is decorative). People have no faces on purpose.
   * Portraits go into [data-portrait="<key>"] and schedule icons into [data-icon="<key>"].
   * ------------------------------------------------------------------ */
  var INK = '#3b2f2b';
  var COL = {
    paper: '#fbf7f1', oat: '#f3eadb', sand: '#e9dcc6', clay: '#c9785a', clayDeep: '#9a4f36', apricot: '#e7b08f', peach: '#f6e0d3',
    sage: '#8fa98c', sageDeep: '#4e6b52', sageSoft: '#e1eadb', sageMid: '#b7c9a8', sky: '#9dbccb', skyDeep: '#3d6577', skySoft: '#e2edf1',
    butter: '#edcf8a', butterSoft: '#f8edd0', bark: '#8a6a54', barkDeep: '#6b4f3d', white: '#fffdf9'
  };
  var SKIN = ['#f1cfb5', '#e3b08c', '#c58b66', '#9a6747', '#6f4a36', '#f3d9c4'];
  var HAIR = ['#3b2f2b', '#6b4430', '#b98a55', '#2a2220', '#8f5a3a', '#d9b98a', '#a7a29c'];
  var LINE = 'stroke="' + INK + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
  var THIN = 'stroke="' + INK + '" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"';

  function C(cx, cy, r, fill, extra) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '"' + (extra ? ' ' + extra : '') + '/>'; }
  function E(cx, cy, rx, ry, fill, extra) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"' + (extra ? ' ' + extra : '') + '/>'; }
  function P(d, fill, extra) { return '<path d="' + d + '" fill="' + fill + '"' + (extra ? ' ' + extra : '') + '/>'; }
  function R(x, y, w, h, fill, extra) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '"' + (extra ? ' ' + extra : '') + '/>'; }
  function L(x1, y1, x2, y2, color, w) { return '<path d="M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + '" stroke="' + color + '" stroke-width="' + (w || 2) + '" stroke-linecap="round" fill="none"/>'; }
  function G(transform, inner) { return '<g transform="' + transform + '">' + inner + '</g>'; }
  function T(x, y, text, size, fill, extra) {
    return '<text x="' + x + '" y="' + y + '" font-family="&quot;Baloo 2&quot;, ui-rounded, sans-serif" font-weight="700" font-size="' + size + '" fill="' + fill + '"' + (extra ? ' ' + extra : '') + '>' + text + '</text>';
  }
  function rng(seed) {
    var s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }
  function f1(n) { return Math.round(n * 10) / 10; }
  // A soft, slightly wobbly round shape, the same every time for a given seed (canopies, bushes, rugs).
  function blob(cx, cy, rx, ry, seed, fill, extra) {
    var rand = rng(seed), n = 9, pts = [];
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2, k = 0.9 + rand() * 0.2;
      pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
    }
    var mid = function (a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
    var start = mid(pts[n - 1], pts[0]), d = 'M' + f1(start[0]) + ' ' + f1(start[1]);
    for (var j = 0; j < n; j++) {
      var p = pts[j], m = mid(p, pts[(j + 1) % n]);
      d += 'Q' + f1(p[0]) + ' ' + f1(p[1]) + ' ' + f1(m[0]) + ' ' + f1(m[1]);
    }
    return P(d + 'Z', fill, extra);
  }
  function leaf(x, y, s, a, fill, vein) {
    return G('translate(' + x + ' ' + y + ') rotate(' + a + ') scale(' + s + ')',
      P('M0 0C4-7 12-9 18-8C16-2 10 4 0 0Z', fill, 'stroke="' + (vein || INK) + '" stroke-width="1" stroke-linejoin="round"') +
      L(1, -0.5, 14, -6, vein || INK, 0.8));
  }
  function fallingLeaves(list) {
    var colors = [COL.clay, COL.butter, COL.sage, COL.apricot];
    return list.map(function (p, i) { return leaf(p[0], p[1], p[2] || 1, p[3] || (i * 47) % 360, colors[i % colors.length]); }).join('');
  }
  function sun(cx, cy, r) {
    var rays = '';
    for (var i = 0; i < 10; i++) {
      var a = (i / 10) * Math.PI * 2;
      rays += L(f1(cx + Math.cos(a) * (r + 7)), f1(cy + Math.sin(a) * (r + 7)), f1(cx + Math.cos(a) * (r + 15)), f1(cy + Math.sin(a) * (r + 15)), COL.butter, 4);
    }
    return rays + C(cx, cy, r, COL.butter, THIN);
  }
  function cloud(x, y, s) {
    return G('translate(' + x + ' ' + y + ') scale(' + s + ')', P('M0 20C-2 10 8 4 16 8C18-2 34-4 40 6C48 2 58 8 56 20Z', COL.white, THIN));
  }
  // A tree: trunk and a canopy of overlapping blobs.
  function tree(x, y, s, seed, colors) {
    var c = colors || [COL.sage, COL.sageMid, COL.sageDeep];
    return G('translate(' + x + ' ' + y + ') scale(' + s + ')',
      P('M-7 0C-5-20-6-40-3-58L3-58C6-40 5-20 8 0Z', COL.bark, THIN) +
      L(-2, -40, -16, -56, COL.bark, 5) + L(2, -46, 15, -60, COL.bark, 4) +
      blob(-14, -70, 26, 22, seed, c[1], THIN) + blob(14, -74, 26, 24, seed + 3, c[0], THIN) + blob(0, -92, 28, 22, seed + 7, c[0], THIN) +
      C(-8, -86, 3, c[2], 'opacity=".5"') + C(12, -70, 3, c[2], 'opacity=".5"') + C(-18, -66, 2.5, c[2], 'opacity=".5"'));
  }
  function bush(x, y, w, seed, fill) { return blob(x, y, w, w * 0.6, seed, fill || COL.sage, THIN); }

  /* People. person(x, y, o) stands with feet at (x, y). o: s (scale), kid, skin, hair, style (short, curly, bun,
     pony, long, puffs, cap, bald), shirt, pants, skirt, arms [left, right] in degrees from straight down. */
  function hairBack(style, hair, r) {
    if (style === 'long') return P('M' + (-r - 1) + ' -2C' + (-r - 3) + ' 14 ' + (-r + 2) + ' 22 ' + (-r + 5) + ' 24L' + (r - 5) + ' 24C' + (r - 2) + ' 22 ' + (r + 3) + ' 14 ' + (r + 1) + ' -2Z', hair, THIN);
    if (style === 'pony') return P('M' + (r - 2) + ' -4C' + (r + 10) + ' -2 ' + (r + 10) + ' 12 ' + (r + 4) + ' 18C' + (r + 6) + ' 10 ' + (r + 2) + ' 4 ' + (r - 2) + ' 2Z', hair, THIN);
    if (style === 'bun') return C(0, -r - 4, r * 0.45, hair, THIN);
    if (style === 'puffs') return C(-r + 1, -r + 2, r * 0.5, hair, THIN) + C(r - 1, -r + 2, r * 0.5, hair, THIN);
    return '';
  }
  function hairFront(style, hair, r) {
    if (style === 'bald') return '';
    if (style === 'curly') {
      var out = '';
      [[-0.8, -0.45], [-0.45, -0.85], [0, -0.98], [0.45, -0.85], [0.8, -0.45], [-0.95, 0], [0.95, 0]].forEach(function (p) { out += C(f1(p[0] * r), f1(p[1] * r), f1(r * 0.42), hair); });
      return out;
    }
    if (style === 'cap') return P('M' + (-r) + ' -1C' + (-r) + ' ' + (-r * 1.3) + ' ' + r + ' ' + (-r * 1.3) + ' ' + r + ' -1Z', hair, THIN) + P('M' + (r - 2) + ' -2L' + (r + 9) + ' 0L' + (r - 2) + ' 1Z', hair, THIN);
    return P('M' + (-r - 0.5) + ' 1C' + (-r - 1) + ' ' + (-r * 1.25) + ' ' + (r + 1) + ' ' + (-r * 1.25) + ' ' + (r + 0.5) + ' 1C' + (r * 0.5) + ' ' + (-r * 0.45) + ' ' + (-r * 0.4) + ' ' + (-r * 0.6) + ' ' + (-r - 0.5) + ' 1Z', hair, THIN);
  }
  function arm(x, y, len, deg, color, w) {
    var a = deg * Math.PI / 180, x2 = f1(x + Math.sin(a) * len), y2 = f1(y + Math.cos(a) * len);
    return L(x, y, x2, y2, INK, w + 2.6) + L(x, y, x2, y2, color, w) + C(x2, y2, w * 0.55, color);
  }
  function person(x, y, o) {
    var kid = !!o.kid, r = kid ? 10.5 : 9.5, legH = kid ? 20 : 30, bodyH = kid ? 20 : 28, skin = o.skin || SKIN[0];
    var top = -legH - bodyH, headY = top - r + 1, arms = o.arms || [8, -8], w = kid ? 10 : 12;
    var legs = o.skirt
      ? L(-4, -legH + 2, -4, -2, INK, 6.4) + L(-4, -legH + 2, -4, -2, skin, 3.8) + L(4, -legH + 2, 4, -2, INK, 6.4) + L(4, -legH + 2, 4, -2, skin, 3.8)
      : R(-8, -legH - 2, 7, legH, o.pants || COL.skyDeep, THIN + ' rx="3"') + R(1, -legH - 2, 7, legH, o.pants || COL.skyDeep, THIN + ' rx="3"');
    var shoes = E(-5, -1.5, 5, 2.6, INK) + E(5, -1.5, 5, 2.6, INK);
    var body = P('M' + (-w) + ' ' + top + 'Q0 ' + (top - 3) + ' ' + w + ' ' + top + 'L' + (w + 2) + ' ' + (-legH + 1) + 'Q0 ' + (-legH + 4) + ' ' + (-w - 2) + ' ' + (-legH + 1) + 'Z', o.shirt || COL.clay, THIN);
    var skirt = o.skirt ? P('M' + (-w - 1) + ' ' + (-legH - 4) + 'L' + (w + 1) + ' ' + (-legH - 4) + 'L' + (w + 5) + ' ' + (-legH + 9) + 'L' + (-w - 5) + ' ' + (-legH + 9) + 'Z', o.skirt, THIN) : '';
    var hb = G('translate(0 ' + headY + ')', hairBack(o.style, o.hair || HAIR[0], r));
    var head = G('translate(0 ' + headY + ')', C(0, 0, r, skin, THIN) + hairFront(o.style, o.hair || HAIR[0], r));
    return G('translate(' + x + ' ' + y + ') scale(' + (o.s || 1) + ')',
      legs + shoes + arm(-w + 2, top + 4, kid ? 17 : 23, arms[0], skin, 4.2) + arm(w - 2, top + 4, kid ? 17 : 23, arms[1], skin, 4.2) +
      hb + L(0, top + 1, 0, headY + r - 1, skin, 5) + body + skirt + head + (o.extra || ''));
  }
  // Sitting on the floor, legs forward.
  function sitter(x, y, o) {
    var r = o.r || 11, skin = o.skin || SKIN[0], dir = o.flip ? -1 : 1;
    return G('translate(' + x + ' ' + y + ') scale(' + (dir * (o.s || 1)) + ' ' + (o.s || 1) + ')',
      R(-4, -9, 28, 9, o.pants || COL.skyDeep, THIN + ' rx="4.5"') + E(25, -3, 4, 4.5, INK) +
      arm(6, -26, 16, o.arm || 60, skin, 4) +
      P('M-10-30Q2-34 12-30L14-4Q2-1-12-4Z', o.shirt || COL.clay, THIN) +
      G('translate(1 ' + (-30 - r + 1) + ')', hairBack(o.style, o.hair || HAIR[0], r) + C(0, 0, r, skin, THIN) + hairFront(o.style, o.hair || HAIR[0], r)));
  }
  function baby(x, y, o) {
    var skin = o.skin || SKIN[0];
    return G('translate(' + x + ' ' + y + ') scale(' + (o.s || 1) + ')',
      E(10, -4, 12, 6, o.suit || COL.butter, THIN) + E(-2, -14, 13, 15, o.suit || COL.butter, THIN) +
      arm(-10, -20, 10, 40, skin, 4) + arm(6, -20, 10, -45, skin, 4) +
      C(0, -37, 12, skin, THIN) + P('M-3-48C-1-53 5-52 4-47', 'none', 'stroke="' + (o.hair || HAIR[2]) + '" stroke-width="2.4" stroke-linecap="round"'));
  }
  function stackRings(x, y) {
    return G('translate(' + x + ' ' + y + ')', R(-2, -42, 4, 40, COL.bark, THIN) + E(0, -3, 16, 5, COL.clay, THIN) + E(0, -11, 13, 4.5, COL.butter, THIN) + E(0, -18, 10.5, 4, COL.sage, THIN) + E(0, -25, 8, 3.5, COL.sky, THIN) + C(0, -44, 4, COL.clay, THIN));
  }
  function block(x, y, s, fill, mark) {
    var m = mark === 'circle' ? C(x + s / 2, y + s / 2, s * 0.22, COL.white) : mark === 'tri' ? P('M' + (x + s / 2) + ' ' + (y + s * 0.25) + 'L' + (x + s * 0.75) + ' ' + (y + s * 0.72) + 'L' + (x + s * 0.25) + ' ' + (y + s * 0.72) + 'Z', COL.white) : mark ? T(x + s / 2, y + s * 0.74, mark, s * 0.62, COL.white, 'text-anchor="middle"') : '';
    return R(x, y, s, s, fill, THIN + ' rx="3"') + m;
  }
  function frame(w, h, bg) { return R(0, 0, w, h, bg); }
  function windowArt(x, y, w, h, inner) {
    return R(x, y, w, h, COL.skySoft, LINE + ' rx="6"') + (inner || '') + L(x + w / 2, y, x + w / 2, y + h, INK, 2) + L(x, y + h / 2, x + w, y + h / 2, INK, 2);
  }
  // A child's painting taped up: a sun, a house or a flower, in crayon colors.
  function kidPainting(x, y, w, kind, rot) {
    var h = w * 0.8, inner;
    if (kind === 'sun') inner = C(w / 2, h / 2, w * 0.18, COL.butter) + L(w * 0.15, h * 0.5, w * 0.27, h * 0.5, COL.butter, 2) + L(w * 0.73, h * 0.5, w * 0.85, h * 0.5, COL.butter, 2) + L(w / 2, h * 0.12, w / 2, h * 0.26, COL.butter, 2);
    else if (kind === 'house') inner = R(w * 0.3, h * 0.45, w * 0.4, h * 0.35, COL.clay) + P('M' + w * 0.24 + ' ' + h * 0.47 + 'L' + w / 2 + ' ' + h * 0.18 + 'L' + w * 0.76 + ' ' + h * 0.47 + 'Z', COL.skyDeep);
    else inner = L(w / 2, h * 0.85, w / 2, h * 0.45, COL.sageDeep, 2) + C(w / 2, h * 0.38, w * 0.08, COL.butter) + C(w * 0.38, h * 0.38, w * 0.1, COL.clay) + C(w * 0.62, h * 0.38, w * 0.1, COL.clay) + C(w / 2, h * 0.24, w * 0.1, COL.clay) + C(w / 2, h * 0.52, w * 0.1, COL.clay) + C(w / 2, h * 0.38, w * 0.07, COL.butter);
    return G('translate(' + x + ' ' + y + ') rotate(' + (rot || 0) + ')', R(0, 0, w, h, COL.white, THIN) + inner + R(w * 0.4, -3, w * 0.2, 6, COL.butterSoft, 'opacity=".9"'));
  }

  var ART = {
    hero: { vb: '0 0 600 480', draw: function () {
      return '<defs><clipPath id="hero-clip">' + blob(300, 244, 296, 236, 3, '#000') + '</clipPath></defs><g clip-path="url(#hero-clip)">' + R(0, 0, 600, 480, COL.skySoft) + C(300, 250, 230, COL.white, 'opacity=".55"') + sun(440, 128, 32) + cloud(96, 118, 1.3) + cloud(330, 52, 0.9) +
        P('M40 360C150 300 250 330 340 350C430 370 520 330 600 340L600 480L0 480L0 380Z', COL.sageMid) +
        P('M0 400C120 370 220 410 330 400C440 390 520 420 600 410L600 480L0 480Z', COL.sage) +
        // The big tree
        P('M226 380C232 330 228 280 238 230L262 230C270 280 266 330 276 380Z', COL.bark, LINE) +
        P('M240 270C220 250 196 240 170 238', 'none', 'stroke="' + COL.bark + '" stroke-width="12" stroke-linecap="round"') +
        P('M258 258C282 240 306 232 336 232', 'none', 'stroke="' + COL.bark + '" stroke-width="11" stroke-linecap="round"') +
        blob(170, 200, 70, 56, 5, COL.sageMid, LINE) + blob(330, 196, 74, 58, 9, COL.sage, LINE) + blob(250, 140, 92, 72, 13, COL.sage, LINE) +
        blob(205, 112, 46, 36, 21, COL.butter, THIN) + blob(318, 128, 40, 32, 27, COL.apricot, THIN) + blob(150, 176, 30, 24, 31, COL.apricot, THIN) +
        C(230, 160, 5, COL.sageDeep, 'opacity=".45"') + C(290, 110, 4, COL.sageDeep, 'opacity=".45"') + C(350, 210, 4, COL.sageDeep, 'opacity=".45"') + C(180, 220, 4, COL.sageDeep, 'opacity=".45"') +
        // The swing on the right branch
        L(306, 236, 306, 330, INK, 1.8) + L(340, 234, 340, 330, INK, 1.8) + R(298, 328, 50, 8, COL.clay, THIN + ' rx="4"') +
        sitter(312, 330, { skin: SKIN[3], hair: HAIR[3], style: 'puffs', shirt: COL.butter, pants: COL.skyDeep, arm: 175, s: 1 }) +
        // Children and a teacher on the hill
        person(110, 388, { kid: true, skin: SKIN[1], hair: HAIR[1], style: 'short', shirt: COL.sky, pants: COL.barkDeep, arms: [150, -20], s: 1.05 }) +
        person(150, 384, { kid: true, skin: SKIN[5], hair: HAIR[5], style: 'pony', shirt: COL.clay, skirt: COL.butter, arms: [20, -150], s: 1 }) +
        person(430, 400, { skin: SKIN[2], hair: HAIR[0], style: 'bun', shirt: COL.sageDeep, pants: COL.bark, arms: [10, -40], s: 1.25 }) +
        person(468, 398, { kid: true, skin: SKIN[4], hair: HAIR[3], style: 'curly', shirt: COL.butter, pants: COL.clay, arms: [40, -10], s: 0.85 }) +
        // A ball and the tumble of leaves
        C(512, 392, 9, COL.clay, THIN) + P('M503 392Q512 386 521 392', 'none', THIN) +
        fallingLeaves([[360, 280, 1.1, 20], [392, 250, 0.9, 120], [420, 300, 1, 200], [470, 270, 0.8, 60], [520, 230, 1, 300], [384, 336, 0.9, 160], [540, 300, 0.8, 30], [170, 290, 0.9, 250], [130, 260, 0.8, 80]]) + '</g>';
    } },
    acorns: { vb: '0 0 400 300', draw: function () {
      return frame(400, 300, COL.peach) + windowArt(250, 30, 110, 96, tree(305, 120, 0.7, 4)) +
        L(110, 0, 110, 40, INK, 1.4) + L(60, 40, 160, 40, INK, 2) + L(70, 40, 70, 64, INK, 1) + L(110, 40, 110, 70, INK, 1) + L(150, 40, 150, 60, INK, 1) +
        leaf(64, 64, 0.9, 80, COL.sage) + C(110, 74, 6, COL.butter, THIN) + leaf(146, 60, 0.9, 100, COL.clay) +
        P('M20 230L380 220L392 290L8 296Z', COL.oat, LINE) +
        P('M110 228L130 294M200 225L206 292M290 222L300 290M30 258L386 252', 'none', 'stroke="' + COL.apricot + '" stroke-width="3"') +
        baby(150, 262, { skin: SKIN[2], suit: COL.sky, s: 1.3 }) + stackRings(232, 262) +
        G('translate(320 266)', E(0, 0, 24, 9, COL.butter, THIN) + C(-24, -6, 10, SKIN[0], THIN) + P('M-28-14C-26-18-21-17-21-13', 'none', 'stroke="' + HAIR[1] + '" stroke-width="2.2" stroke-linecap="round"')) +
        sitter(40, 250, { skin: SKIN[4], hair: HAIR[3], style: 'bun', shirt: COL.sageDeep, pants: COL.bark, s: 1.3, arm: 70 }) +
        C(270, 250, 7, COL.clay, THIN) + C(285, 256, 5, COL.sky, THIN);
    } },
    saplings: { vb: '0 0 400 300', draw: function () {
      return frame(400, 300, COL.sageSoft) + sun(340, 50, 20) + cloud(40, 40, 0.9) +
        P('M0 220C80 190 180 200 260 215C320 226 360 214 400 206L400 300L0 300Z', COL.sageMid) +
        tree(360, 236, 0.9, 11) +
        // A wagon full of blocks
        G('translate(170 262)', R(-36, -26, 72, 22, COL.clay, LINE + ' rx="5"') + C(-22, 0, 8, INK) + C(-22, 0, 3, COL.oat) + C(22, 0, 8, INK) + C(22, 0, 3, COL.oat) + block(-28, -44, 18, COL.sky, 'circle') + block(-6, -40, 14, COL.butter, 'tri') + block(10, -46, 20, COL.sage, 'A') + L(36, -18, 62, -40, INK, 2.4)) +
        person(240, 262, { kid: true, skin: SKIN[1], hair: HAIR[2], style: 'curly', shirt: COL.butter, pants: COL.skyDeep, arms: [20, 130], s: 0.85 }) +
        person(90, 266, { skin: SKIN[3], hair: HAIR[0], style: 'short', shirt: COL.sky, pants: COL.barkDeep, arms: [10, -60], s: 1.2 }) +
        person(126, 270, { kid: true, skin: SKIN[0], hair: HAIR[5], style: 'pony', shirt: COL.clay, pants: COL.sageDeep, arms: [70, 10], s: 0.8 }) +
        block(300, 252, 22, COL.clay, 'B') + block(322, 252, 22, COL.sky, 'circle') + block(310, 230, 22, COL.butter, 'tri') +
        C(56, 266, 9, COL.butter, THIN);
    } },
    birches: { vb: '0 0 400 300', draw: function () {
      return frame(400, 300, COL.butterSoft) +
        L(20, 40, 380, 34, INK, 1.4) + kidPainting(40, 42, 54, 'sun', -4) + kidPainting(120, 40, 54, 'flower', 3) + kidPainting(300, 36, 54, 'house', -2) +
        R(0, 250, 400, 50, COL.oat) + L(0, 250, 400, 250, INK, 2) +
        // Easel with a painting in progress
        L(150, 270, 186, 100, COL.barkDeep, 5) + L(240, 270, 206, 100, COL.barkDeep, 5) + L(196, 100, 196, 272, COL.barkDeep, 4) +
        R(146, 110, 100, 90, COL.white, LINE) + C(176, 140, 13, COL.butter) + P('M160 186C180 160 205 170 230 150', 'none', 'stroke="' + COL.sky + '" stroke-width="7" stroke-linecap="round"') + P('M200 130l20 20', 'none', 'stroke="' + COL.clay + '" stroke-width="6" stroke-linecap="round"') +
        R(140, 200, 112, 8, COL.bark, THIN + ' rx="2"') +
        person(120, 272, { kid: true, skin: SKIN[2], hair: HAIR[1], style: 'pony', shirt: COL.clay, pants: COL.skyDeep, arms: [20, -130], s: 1.05 }) +
        // The sensory table with water and boats
        R(270, 200, 110, 34, COL.skySoft, LINE + ' rx="8"') + P('M282 214q8-5 16 0t16 0 16 0 16 0 16 0 16 0', 'none', 'stroke="' + COL.sky + '" stroke-width="2.4"') +
        P('M300 210l20 0-4 7-12 0z', COL.clay, THIN) + P('M342 212l18 0-4 6-10 0z', COL.butter, THIN) +
        L(282, 234, 278, 272, INK, 3) + L(368, 234, 372, 272, INK, 3) +
        person(330, 280, { kid: true, skin: SKIN[4], hair: HAIR[3], style: 'puffs', shirt: COL.sage, pants: COL.bark, arms: [140, -140], s: 0.95 }) +
        R(40, 224, 60, 26, COL.white, THIN + ' rx="4"') + C(54, 232, 5, COL.clay) + C(70, 232, 5, COL.sky) + C(86, 232, 5, COL.butter) + C(62, 242, 5, COL.sage);
    } },
    oaks: { vb: '0 0 400 300', draw: function () {
      return frame(400, 300, COL.skySoft) +
        R(24, 26, 150, 84, COL.white, LINE + ' rx="6"') + T(40, 66, 'A a', 30, COL.clayDeep) + T(102, 66, 'B b', 30, COL.skyDeep) + T(40, 100, 'C c', 26, COL.sageDeep) + T(102, 100, '1 2 3', 22, COL.barkDeep) +
        R(220, 30, 150, 80, COL.white, LINE + ' rx="6"') + [0, 1, 2, 3, 4].map(function (i) { return R(236 + i * 26, 92 - (i * 11 + 14), 16, i * 11 + 14, [COL.sage, COL.clay, COL.butter, COL.sky, COL.apricot][i], THIN + ' rx="2"'); }).join('') + L(232, 94, 360, 94, INK, 1.4) +
        // The table with sprouting beans and a magnifier
        R(60, 196, 290, 14, COL.bark, LINE + ' rx="4"') + L(84, 210, 84, 268, INK, 4) + L(326, 210, 326, 268, INK, 4) +
        [110, 146, 182].map(function (x, i) { return P('M' + (x - 11) + ' 196L' + (x - 8) + ' 176L' + (x + 8) + ' 176L' + (x + 11) + ' 196Z', COL.white, THIN) + L(x, 176, x, 160 - i * 6, COL.sageDeep, 2.4) + leaf(x, 160 - i * 6, 0.6, 200, COL.sage) + leaf(x, 164 - i * 6, 0.6, -20, COL.sage); }).join('') +
        C(248, 176, 13, COL.skySoft, 'stroke="' + INK + '" stroke-width="3" fill-opacity=".7"') + L(258, 186, 274, 196, INK, 4) + leaf(232, 190, 1.1, -10, COL.clay) +
        person(190, 280, { kid: true, skin: SKIN[0], hair: HAIR[2], style: 'short', shirt: COL.sky, pants: COL.barkDeep, arms: [140, -150], s: 1 }) +
        person(300, 284, { kid: true, skin: SKIN[3], hair: HAIR[0], style: 'long', shirt: COL.butter, pants: COL.sageDeep, arms: [150, 10], s: 1 }) +
        R(0, 268, 400, 32, COL.oat) + L(0, 268, 400, 268, INK, 2) +
        person(46, 292, { skin: SKIN[5], hair: HAIR[6], style: 'bun', shirt: COL.clay, pants: COL.skyDeep, arms: [30, -10], s: 1.05 });
    } },
    treehouse: { vb: '0 0 400 300', draw: function () {
      return frame(400, 300, COL.oat) + sun(70, 60, 22) +
        P('M0 240C100 226 260 236 400 228L400 300L0 300Z', COL.sageMid) +
        P('M250 250C256 200 252 140 262 60L288 60C294 140 290 200 300 250Z', COL.bark, LINE) +
        blob(236, 60, 60, 44, 41, COL.sage, LINE) + blob(318, 50, 58, 42, 43, COL.sageMid, LINE) + blob(276, 26, 60, 36, 47, COL.sage, LINE) + blob(340, 90, 30, 22, 49, COL.apricot, THIN) +
        // The treehouse
        R(214, 120, 120, 10, COL.barkDeep, LINE) + R(226, 82, 92, 40, COL.clay, LINE + ' rx="3"') + P('M218 84L272 52L326 84Z', COL.butter, LINE) + R(260, 92, 22, 30, COL.skyDeep, THIN + ' rx="11"') + R(236, 92, 16, 14, COL.skySoft, THIN) + R(294, 92, 16, 14, COL.skySoft, THIN) +
        L(224, 130, 214, 250, COL.barkDeep, 3) + L(244, 130, 234, 250, COL.barkDeep, 3) + [150, 172, 194, 216, 238].map(function (y) { return L(222 - (y - 130) / 12, y, 242 - (y - 130) / 12, y, COL.barkDeep, 3); }).join('') +
        person(232, 214, { kid: true, skin: SKIN[2], hair: HAIR[3], style: 'cap', shirt: COL.sky, pants: COL.barkDeep, arms: [160, -170], s: 0.9 }) +
        // Walking home from the bus with a backpack
        person(120, 262, { kid: true, skin: SKIN[0], hair: HAIR[1], style: 'pony', shirt: COL.clay, skirt: COL.skyDeep, arms: [15, -20], s: 1.05, extra: R(-15, -50, 9, 20, COL.butter, THIN + ' rx="3"') }) +
        person(80, 266, { kid: true, skin: SKIN[4], hair: HAIR[3], style: 'short', shirt: COL.sageDeep, pants: COL.bark, arms: [10, -30], s: 1.12, extra: R(-17, -56, 10, 22, COL.sky, THIN + ' rx="3"') }) +
        G('translate(350 260)', L(0, 0, 0, -70, INK, 3) + R(-16, -92, 32, 24, COL.butter, LINE + ' rx="5"') + R(-10, -86, 20, 10, COL.clay, 'rx="2"')) +
        fallingLeaves([[160, 140, 0.8, 30], [190, 180, 0.7, 140], [370, 160, 0.8, 250]]);
    } },
    building: { vb: '0 0 640 340', draw: function () {
      var windows = '';
      [[150, 'sun'], [228, 'flower'], [420, 'house'], [498, 'sun']].forEach(function (w) { windows += windowArt(w[0], 172, 58, 62, kidPainting(w[0] + 8, 180, 18, w[1], -4)); });
      return frame(640, 340, COL.skySoft) + sun(560, 60, 26) + cloud(60, 50, 1.1) + cloud(400, 34, 0.8) +
        P('M0 290C200 276 440 284 640 276L640 340L0 340Z', COL.sageMid) +
        tree(64, 298, 1.6, 51) + tree(590, 296, 1.4, 57, [COL.sageMid, COL.apricot, COL.clay]) +
        R(120, 150, 410, 140, COL.sand, LINE) + [170, 190, 210, 230, 250, 270].map(function (y) { return L(122, y, 528, y, COL.oat, 2); }).join('') +
        P('M104 156L240 92L326 132L412 92L548 156Z', COL.clay, LINE) + P('M326 132L326 150', 'none', LINE) +
        R(298, 196, 56, 94, COL.skyDeep, LINE + ' rx="28"') + C(326, 222, 10, COL.skySoft, THIN) + C(344, 250, 3, COL.butter) +
        R(282, 172, 88, 18, COL.white, THIN + ' rx="9"') + T(326, 186, 'Tumbletree', 14, COL.sageDeep, 'text-anchor="middle"') +
        windows + R(270, 290, 112, 8, COL.oat, THIN) +
        bush(140, 290, 26, 61, COL.sage) + bush(512, 290, 28, 63, COL.sage) + C(130, 280, 4, COL.clay) + C(150, 276, 4, COL.butter) + C(506, 278, 4, COL.clay) +
        P('M300 340C306 318 316 304 326 298L340 298C334 312 334 326 346 340Z', COL.oat, THIN);
    } },
    playground: { vb: '0 0 640 340', draw: function () {
      var fence = '';
      for (var x = 10; x < 640; x += 26) fence += P('M' + x + ' 150L' + x + ' 114L' + (x + 7) + ' 106L' + (x + 14) + ' 114L' + (x + 14) + ' 150Z', COL.white, THIN);
      return frame(640, 340, COL.skySoft) + cloud(500, 30, 1) + tree(80, 130, 1.2, 71) + tree(560, 126, 1, 73, [COL.sageMid, COL.butter, COL.sageDeep]) +
        R(0, 130, 640, 210, COL.sageMid) + fence + L(0, 132, 640, 132, INK, 2) +
        P('M70 300C60 230 230 200 320 220C420 240 600 220 580 300C560 340 90 350 70 300Z', COL.oat, THIN) +
        // Climbing dome
        G('translate(150 250)', P('M-60 0A60 60 0 0 1 60 0', 'none', 'stroke="' + COL.skyDeep + '" stroke-width="5"') + P('M-42 0A42 60 0 0 1 42 0M-18 0A18 60 0 0 1 18 0', 'none', 'stroke="' + COL.skyDeep + '" stroke-width="4"') + P('M-56-20L56-20M-44-40L44-40', 'none', 'stroke="' + COL.skyDeep + '" stroke-width="4"') +
          person(10, -40, { kid: true, skin: SKIN[3], hair: HAIR[0], style: 'puffs', shirt: COL.clay, pants: COL.sageDeep, arms: [150, -150], s: 0.8 })) +
        // Slide on a mound
        P('M240 260C250 200 330 190 350 260Z', COL.sage, THIN) + R(300, 190, 26, 12, COL.butter, THIN + ' rx="3"') + P('M322 196C350 200 372 236 404 252L398 262C366 246 344 214 316 208Z', COL.clay, THIN) +
        // Sandbox and mud kitchen
        R(420, 230, 110, 46, COL.butterSoft, LINE + ' rx="6"') + C(450, 250, 7, COL.sky, THIN) + P('M486 246l16 0-4 12-8 0z', COL.clay, THIN) +
        R(540, 196, 74, 30, COL.bark, LINE + ' rx="3"') + L(548, 226, 548, 262, COL.barkDeep, 4) + L(606, 226, 606, 262, COL.barkDeep, 4) + E(562, 194, 11, 5, COL.skyDeep, THIN) + E(592, 194, 9, 4, COL.clay, THIN) +
        // Garden boxes
        R(40, 286, 110, 26, COL.barkDeep, LINE + ' rx="3"') + [56, 80, 104, 128].map(function (x, i) { return leaf(x, 286, 0.7, 250 + i * 10, COL.sage) + leaf(x, 286, 0.7, 300 - i * 6, COL.sageDeep); }).join('') + C(80, 276, 4, COL.clay) + C(128, 274, 4, COL.butter) +
        person(260, 318, { kid: true, skin: SKIN[0], hair: HAIR[2], style: 'short', shirt: COL.butter, pants: COL.skyDeep, arms: [120, -20], s: 0.95 }) +
        G('translate(330 310)', C(-14, 0, 9, INK) + C(-14, 0, 4, COL.oat) + C(14, 0, 9, INK) + C(14, 0, 4, COL.oat) + P('M-14 0L0-18L14 0', 'none', 'stroke="' + COL.clay + '" stroke-width="4"') + L(0, -18, 6, -26, INK, 3));
    } },
    visit: { vb: '0 0 480 320', draw: function () {
      return frame(480, 320, COL.sageSoft) +
        R(250, 40, 200, 220, COL.sand, LINE) + P('M236 48L350 6L464 48Z', COL.clay, LINE) +
        R(312, 120, 76, 140, COL.skyDeep, LINE + ' rx="38"') + C(350, 156, 14, COL.skySoft, THIN) + C(372, 200, 4, COL.butter) +
        R(270, 70, 36, 40, COL.skySoft, THIN + ' rx="4"') + R(396, 70, 36, 40, COL.skySoft, THIN + ' rx="4"') +
        R(300, 260, 100, 10, COL.clay, THIN + ' rx="3"') + bush(272, 256, 22, 81, COL.sage) + bush(428, 256, 24, 83, COL.sageMid) +
        P('M0 320C60 300 170 282 300 272L400 272C300 290 220 304 200 320Z', COL.oat, THIN) +
        [[60, 304], [130, 292], [200, 284]].map(function (p, i) { return E(p[0], p[1], 20 - i * 2, 7 - i, COL.white, THIN); }).join('') +
        person(140, 286, { skin: SKIN[1], hair: HAIR[1], style: 'long', shirt: COL.sky, pants: COL.barkDeep, arms: [10, -45], s: 1.4 }) +
        person(178, 284, { kid: true, skin: SKIN[1], hair: HAIR[1], style: 'pony', shirt: COL.butter, skirt: COL.clay, arms: [40, -10], s: 1.1 }) +
        G('translate(60 230)', L(0, 0, 0, 60, COL.barkDeep, 4) + R(-16, -18, 34, 20, COL.sky, LINE + ' rx="9"')) +
        fallingLeaves([[220, 120, 0.9, 40], [190, 160, 0.8, 160], [80, 120, 0.8, 300]]);
    } },
    cubbies: { vb: '0 0 480 320', draw: function () {
      var out = frame(480, 320, COL.butterSoft) + R(40, 50, 400, 230, COL.bark, LINE + ' rx="8"');
      var bags = [[COL.clay, 'coat'], [COL.sky, 'bag'], [COL.sage, 'coat'], [COL.butter, 'bag'], [COL.apricot, 'bag'], [COL.skyDeep, 'coat'], [COL.clayDeep, 'bag'], [COL.sageMid, 'coat']];
      for (var i = 0; i < 4; i++) {
        var x = 52 + i * 96;
        out += R(x, 62, 84, 100, COL.oat, THIN + ' rx="5"') + R(x, 172, 84, 96, COL.oat, THIN + ' rx="5"');
        out += R(x + 22, 66, 40, 12, [COL.clay, COL.sky, COL.sage, COL.butter][i], THIN + ' rx="6"');
        out += C(x + 42, 92, 3, INK);
        var b = bags[i], b2 = bags[i + 4];
        out += b[1] === 'coat' ? P('M' + (x + 42) + ' 92L' + (x + 24) + ' 108L' + (x + 22) + ' 152L' + (x + 62) + ' 152L' + (x + 60) + ' 108Z', b[0], THIN) : R(x + 24, 100, 36, 46, b[0], THIN + ' rx="8"') + P('M' + (x + 32) + ' 100C' + (x + 32) + ' 88 ' + (x + 52) + ' 88 ' + (x + 52) + ' 100', 'none', THIN);
        out += b2[1] === 'coat' ? R(x + 14, 230, 22, 32, b2[0], THIN + ' rx="4"') + R(x + 44, 230, 22, 32, b2[0], THIN + ' rx="4"') : R(x + 18, 206, 48, 56, b2[0], THIN + ' rx="10"');
      }
      return out + R(0, 280, 480, 40, COL.oat) + L(0, 280, 480, 280, INK, 2) + P('M60 300l40 0 0-30-12 0 0 18-28 0z', COL.clay, THIN) + P('M110 300l40 0 0-30-12 0 0 18-28 0z', COL.clay, THIN) + P('M360 302l36 0 0-26-11 0 0 16-25 0z', COL.sky, THIN) + P('M404 302l36 0 0-26-11 0 0 16-25 0z', COL.sky, THIN);
    } },
    blocks: { vb: '0 0 480 320', draw: function () {
      return frame(480, 320, COL.peach) + R(0, 260, 480, 60, COL.oat) + L(0, 260, 480, 260, INK, 2) +
        R(390, 20, 40, 240, COL.white, LINE + ' rx="4"') + [40, 80, 120, 160, 200, 240].map(function (y, i) { return L(390, y, 404, y, INK, 2) + T(410, y + 5, String(4 - i * 0.5).replace('.5', '½'), 13, COL.barkDeep); }).join('') +
        leaf(424, 120, 1.2, 160, COL.clay) +
        block(70, 196, 64, COL.sky, 'circle') + block(134, 196, 64, COL.clay, 'T') + block(198, 196, 64, COL.sage, 'tri') + block(102, 132, 64, COL.butter, 'T') + block(166, 132, 64, COL.apricot, 'circle') + block(134, 68, 64, COL.skyDeep, 'T') +
        G('translate(300 262)', E(0, -30, 46, 32, COL.apricot, LINE) + C(-34, -44, 8, COL.apricot, THIN) + R(-30, -4, 12, 12, COL.apricot, THIN) + R(16, -4, 12, 12, COL.apricot, THIN) + R(-8, -64, 20, 4, INK, 'rx="2"') + C(26, -38, 6, COL.peach, THIN)) +
        C(250, 248, 8, COL.butter, THIN) + C(268, 252, 8, COL.butter, THIN);
    } },
    calendar: { vb: '0 0 480 320', draw: function () {
      var grid = '';
      for (var r = 0; r < 4; r++) for (var c = 0; c < 5; c++) grid += R(74 + c * 38, 118 + r * 34, 30, 26, (r === 2 && c === 3) ? COL.clay : (r === 0 && c === 1) ? COL.sage : COL.oat, 'rx="4"');
      return frame(480, 320, COL.skySoft) + R(56, 50, 226, 250, COL.white, LINE + ' rx="10"') + R(56, 50, 226, 54, COL.sageDeep, LINE + ' rx="10"') + C(100, 50, 6, COL.oat, THIN) + C(238, 50, 6, COL.oat, THIN) +
        T(169, 88, 'This year', 22, COL.white, 'text-anchor="middle"') + grid + leaf(258, 286, 1.6, 200, COL.clay) +
        G('translate(312 170)', R(0, 0, 140, 100, COL.sand, LINE + ' rx="10"') + R(10, 10, 56, 80, COL.white, THIN + ' rx="6"') + R(74, 10, 56, 38, COL.white, THIN + ' rx="6"') + R(74, 52, 56, 38, COL.white, THIN + ' rx="6"') +
          C(38, 44, 16, COL.clay, THIN) + L(38, 28, 40, 20, COL.barkDeep, 3) + leaf(40, 22, 0.6, -40, COL.sage) + R(84, 18, 36, 22, COL.butter, THIN + ' rx="4"') + C(94, 70, 7, COL.sage, THIN) + C(110, 72, 7, COL.sageMid, THIN)) +
        fallingLeaves([[330, 70, 1, 30], [380, 110, 0.9, 140], [430, 60, 1, 250]]);
    } },
    lost: { vb: '0 0 480 360', draw: function () {
      return frame(480, 360, COL.skySoft) + cloud(40, 40, 1) + cloud(330, 70, 0.8) +
        P('M0 300C120 286 360 292 480 284L480 360L0 360Z', COL.sageMid) +
        P('M226 300C232 250 228 200 238 150L262 150C270 200 266 250 276 300Z', COL.bark, LINE) +
        blob(190, 140, 70, 54, 91, COL.sageMid, LINE) + blob(310, 136, 72, 56, 93, COL.sage, LINE) + blob(250, 86, 86, 60, 97, COL.sage, LINE) +
        // A kite caught in the branches, its tail hanging down
        G('translate(320 74) rotate(18)', P('M0-34L24 0L0 40L-24 0Z', COL.clay, LINE) + L(0, -34, 0, 40, INK, 1.4) + L(-24, 0, 24, 0, INK, 1.4)) +
        P('M330 116C340 150 320 170 336 200C346 220 334 236 342 256', 'none', 'stroke="' + INK + '" stroke-width="1.6"') +
        [[336, 150], [332, 186], [344, 222]].map(function (p) { return P('M' + p[0] + ' ' + p[1] + 'l-8-5 0 10z', COL.butter, THIN) + P('M' + p[0] + ' ' + p[1] + 'l8-5 0 10z', COL.butter, THIN); }).join('') +
        person(140, 318, { kid: true, skin: SKIN[2], hair: HAIR[1], style: 'curly', shirt: COL.butter, pants: COL.skyDeep, arms: [160, 20], s: 1.25 }) +
        L(130, 240, 318, 84, INK, 1) +
        fallingLeaves([[380, 250, 1, 20], [410, 200, 0.9, 120], [90, 220, 0.9, 260]]);
    } },
    dayarc: { vb: '0 0 480 320', draw: function () {
      var stops = [[0.04, 'arrive'], [0.2, 'meal'], [0.36, 'outdoor'], [0.52, 'nap'], [0.7, 'art'], [0.86, 'outdoor'], [0.98, 'home']];
      var pt = function (t) { var a = Math.PI * (1 - t); return [f1(240 + Math.cos(a) * 200), f1(236 - Math.sin(a) * 170)]; };
      var icons = stops.map(function (s, i) {
        var p = pt(s[0]);
        return C(p[0], p[1], 19, [COL.clay, COL.butter, COL.sage, COL.sky, COL.apricot, COL.sageMid, COL.butterSoft][i], THIN) +
          '<g transform="translate(' + (p[0] - 11) + ' ' + (p[1] - 11) + ') scale(.92)" fill="none" stroke="' + INK + '" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + ICONS[s[1]] + '</g>';
      }).join('');
      return frame(480, 320, COL.butterSoft) + P('M40 236A200 170 0 0 1 440 236', 'none', 'stroke="' + COL.clay + '" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"') +
        sun(240, 120, 26) + icons +
        P('M0 262C120 246 330 256 480 244L480 320L0 320Z', COL.sageMid) +
        T(40, 296, '6:45 a.m.', 17, INK) + T(440, 296, '5:45 p.m.', 17, INK, 'text-anchor="end"') +
        person(200, 300, { kid: true, skin: SKIN[3], hair: HAIR[3], style: 'puffs', shirt: COL.clay, pants: COL.skyDeep, arms: [150, -20], s: 0.75 }) +
        person(250, 302, { skin: SKIN[0], hair: HAIR[1], style: 'pony', shirt: COL.sageDeep, pants: COL.bark, arms: [20, -30], s: 0.8 });
    } },
    'doodle-sun': { vb: '0 0 120 120', draw: function () {
      var rays = '';
      for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2; rays += L(f1(60 + Math.cos(a) * 30), f1(60 + Math.sin(a) * 30), f1(60 + Math.cos(a) * (44 + (i % 2) * 8)), f1(60 + Math.sin(a) * (44 + (i % 2) * 8)), COL.clay, 4); }
      return rays + P('M60 36C76 35 86 48 84 62C82 78 66 86 52 82C38 77 34 60 40 48C44 40 52 37 62 38', COL.butter, 'stroke="' + COL.clay + '" stroke-width="4" stroke-linecap="round"');
    } },
    'doodle-flower': { vb: '0 0 120 120', draw: function () {
      return P('M60 64C58 80 62 96 58 112', 'none', 'stroke="' + COL.sageDeep + '" stroke-width="4" stroke-linecap="round"') + leaf(60, 92, 1.5, 200, COL.sage, COL.sageDeep) +
        [0, 72, 144, 216, 288].map(function (a) { var r = a * Math.PI / 180; return E(f1(60 + Math.cos(r) * 17), f1(48 + Math.sin(r) * 17), 13, 9, COL.apricot, 'stroke="' + COL.clay + '" stroke-width="3" transform="rotate(' + a + ' ' + f1(60 + Math.cos(r) * 17) + ' ' + f1(48 + Math.sin(r) * 17) + ')"'); }).join('') + C(60, 48, 10, COL.butter, 'stroke="' + COL.clay + '" stroke-width="3"');
    } },
    'doodle-house': { vb: '0 0 120 120', draw: function () {
      return P('M24 58L60 22L96 58', 'none', 'stroke="' + COL.clay + '" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"') + P('M32 54L33 100L88 101L88 54', COL.butterSoft, 'stroke="' + COL.skyDeep + '" stroke-width="4" stroke-linejoin="round"') +
        R(52, 72, 16, 28, COL.sky, 'stroke="' + COL.skyDeep + '" stroke-width="3"') + R(38, 62, 12, 12, COL.white, 'stroke="' + COL.skyDeep + '" stroke-width="3"') + R(72, 62, 12, 12, COL.white, 'stroke="' + COL.skyDeep + '" stroke-width="3"');
    } },
    'doodle-rainbow': { vb: '0 0 120 120', draw: function () {
      return [[COL.clay, 44], [COL.butter, 34], [COL.sage, 24], [COL.sky, 14]].map(function (b) { return P('M' + (60 - b[1]) + ' 88A' + b[1] + ' ' + b[1] + ' 0 0 1 ' + (60 + b[1]) + ' 88', 'none', 'stroke="' + b[0] + '" stroke-width="9" stroke-linecap="round"'); }).join('') +
        blob(22, 90, 14, 9, 101, COL.white, THIN) + blob(98, 90, 14, 9, 103, COL.white, THIN);
    } },
    logo: { vb: '0 0 48 48', draw: function () { return LOGO_INNER; } }
  };
  var LOGO_INNER = '<path d="M21 44c1-7 1-12 2-18h3c1 6 1 11 2 18z" fill="#8a6a54" stroke="#3b2f2b" stroke-width="1.6" stroke-linejoin="round"/><circle cx="15" cy="21" r="10" fill="#c9785a" stroke="#3b2f2b" stroke-width="1.6"/><circle cx="33" cy="21" r="10" fill="#edcf8a" stroke="#3b2f2b" stroke-width="1.6"/><circle cx="24" cy="13" r="11" fill="#8fa98c" stroke="#3b2f2b" stroke-width="1.6"/>';

  // Portraits for the teachers page: [data-portrait="<key>"].
  var PEOPLE = {
    margo: { bg: COL.sageSoft, skin: SKIN[0], hair: HAIR[6], style: 'bun', shirt: COL.sageDeep, glasses: true, collar: COL.white },
    ebony: { bg: COL.peach, skin: SKIN[4], hair: HAIR[3], style: 'puffs', shirt: COL.clay, earrings: true },
    leota: { bg: COL.butterSoft, skin: SKIN[2], hair: HAIR[0], style: 'long', shirt: COL.sky },
    dot: { bg: COL.skySoft, skin: SKIN[5], hair: HAIR[5], style: 'short', shirt: COL.butter, glasses: true, collar: COL.clay },
    selam: { bg: COL.sageSoft, skin: SKIN[3], hair: HAIR[3], style: 'curly', shirt: COL.apricot, earrings: true },
    nils: { bg: COL.butterSoft, skin: SKIN[0], hair: HAIR[2], style: 'short', shirt: COL.skyDeep, beard: HAIR[2] },
    cordell: { bg: COL.peach, skin: SKIN[3], hair: HAIR[0], style: 'cap', shirt: COL.sage },
    shirin: { bg: COL.skySoft, skin: SKIN[1], hair: HAIR[1], style: 'pony', shirt: COL.white, apron: COL.clay }
  };
  function portrait(p) {
    var hr = 30;
    var shoulders = P('M28 160C28 124 52 108 80 108C108 108 132 124 132 160Z', p.shirt, LINE);
    var extras = '';
    if (p.collar) extras += P('M66 110L80 128L94 110', p.collar, THIN);
    if (p.apron) extras += P('M58 160L60 124Q80 132 100 124L102 160Z', p.apron, THIN) + L(62, 124, 70, 108, INK, 1.4) + L(98, 124, 90, 108, INK, 1.4);
    var head = G('translate(80 70)', hairBack(p.style, p.hair, hr) + C(0, 0, hr, p.skin, LINE) + hairFront(p.style, p.hair, hr) +
      (p.glasses ? C(-11, 4, 8, 'none', 'stroke="' + INK + '" stroke-width="2"') + C(11, 4, 8, 'none', 'stroke="' + INK + '" stroke-width="2"') + L(-3, 4, 3, 4, INK, 2) : '') +
      (p.earrings ? C(-hr + 1, 14, 3, COL.butter, THIN) + C(hr - 1, 14, 3, COL.butter, THIN) : '') +
      (p.beard ? P('M-20 10C-18 30 18 30 20 10C14 20-14 20-20 10Z', p.beard) : ''));
    return C(80, 80, 80, p.bg) + shoulders + extras + R(72, 92, 16, 20, p.skin, THIN) + head;
  }

  // Schedule icons: [data-icon="<key>"] (24 x 24, drawn in currentColor).
  var ICONS = {
    arrive: '<path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M2 21h20M12 12h.01M19 8l3 3-3 3M16 11h6"/>',
    meal: '<path d="M3 12h18a9 9 0 0 1-18 0zM8 8c0-2 2-2 2-4M13 8c0-2 2-2 2-4"/>',
    nap: '<path d="M20 15A8 8 0 1 1 10 4a6 6 0 0 0 10 11zM15 3h4l-4 4h4"/>',
    outdoor: '<circle cx="17" cy="6" r="3"/><path d="M8 21v-6M8 15a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM2 21h20"/>',
    circle: '<circle cx="12" cy="5" r="2.2"/><circle cx="5" cy="13" r="2.2"/><circle cx="19" cy="13" r="2.2"/><circle cx="12" cy="20" r="2.2"/><path d="M8 7.5l-1.5 3M16 7.5l1.5 3M7.5 16l2 2.5M16.5 16l-2 2.5"/>',
    art: '<path d="M12 3a9 9 0 0 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 0 0 4-4c0-4.5-4-8-9-8z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/>',
    story: '<path d="M2 5c3-1.5 7-1.5 10 1 3-2.5 7-2.5 10-1v14c-3-1.5-7-1.5-10 1-3-2.5-7-2.5-10-1zM12 6v14"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    learn: '<rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/><rect x="8" y="3" width="8" height="8" rx="1"/>',
    school: '<rect x="3" y="5" width="18" height="12" rx="3"/><path d="M3 11h18M7 17v2M17 17v2M8 5v6M16 5v6"/>',
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    play: '<circle cx="12" cy="12" r="9"/><path d="M3.5 9c5 2 12 2 17 0M3.5 15c5-2 12-2 17 0"/>'
  };
  function iconSvg(key, cls) {
    var body = has(ICONS, key) ? ICONS[key] : ICONS.play;
    return '<svg viewBox="0 0 24 24" class="' + (cls || 'size-5') + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }

  function svgWrap(vb, inner, label, cls) {
    var a11y = label ? ' role="img" aria-label="' + escapeHtml(label) + '"' : ' aria-hidden="true" focusable="false"';
    return '<svg viewBox="' + vb + '" class="' + (cls || 'block h-auto w-full') + '"' + a11y + '>' + inner + '</svg>';
  }
  function initArt() {
    $$('[data-art]').forEach(function (el) {
      var key = el.getAttribute('data-art');
      if (!has(ART, key)) return;
      el.innerHTML = svgWrap(ART[key].vb, ART[key].draw(), el.getAttribute('data-art-label'), el.getAttribute('data-art-class'));
    });
    $$('[data-portrait]').forEach(function (el) {
      var key = el.getAttribute('data-portrait');
      if (!has(PEOPLE, key)) return;
      el.innerHTML = svgWrap('0 0 160 160', portrait(PEOPLE[key]), el.getAttribute('data-art-label'));
    });
    $$('[data-icon]').forEach(function (el) { el.innerHTML = iconSvg(el.getAttribute('data-icon'), el.getAttribute('data-icon-class')); });
  }

  /* ------------------------------------------------------------------
   * 5. Menu, header, reveal, year and the "open today" line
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
    window.addEventListener('resize', function () { if (window.innerWidth >= 1280) set(false); });
  }

  function initHeader() {
    var header = $('#site-header');
    if (!header) return;
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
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

  // "Monday at 6:45 a.m.", "tomorrow at 6:45 a.m.", "Monday, December 28 at 6:45 a.m." (more than a week away).
  function whenOpen(day) {
    var n = day - TODAY, at = ' at ' + clock12(OPEN_MIN);
    if (n === 0) return 'today' + at;
    if (n === 1) return 'tomorrow' + at;
    return (n < 7 ? WEEKDAYS[weekdayOf(day)] : longDate(day)) + at;
  }
  /* The center right now: { open, reason, line }. reason: open, early (before opening), late (after closing),
     weekend or closure; `line` is the sentence shown in the header strip and on the "right now" board. */
  function centerStatus() {
    var wd = weekdayOf(TODAY), closure = closureOn(TODAY);
    // Times end in "a.m." or "p.m.", which already close the sentence.
    if (wd === 0 || wd === 6) return { open: false, reason: 'weekend', line: 'Closed for the weekend. We open ' + whenOpen(nextOpenDay(TODAY)) };
    if (closure) return { open: false, reason: 'closure', closure: closure, line: 'Closed today for ' + closure.name + '. We open again ' + whenOpen(nextOpenDay(TODAY + 1)) };
    if (NOW_MIN < OPEN_MIN) return { open: false, reason: 'early', line: 'Opening today at ' + clock12(OPEN_MIN) };
    if (NOW_MIN >= CLOSE_MIN) return { open: false, reason: 'late', line: 'Closed for the evening. We open ' + whenOpen(nextOpenDay(TODAY + 1)) };
    return { open: true, reason: 'open', line: 'Open today until ' + clock12(CLOSE_MIN) };
  }
  function initDates() {
    $$('[data-year]').forEach(function (el) { el.textContent = String(NOW_PARTS.y); });
    $$('[data-open-today]').forEach(function (el) { el.textContent = centerStatus().line; });
  }

  /* ------------------------------------------------------------------
   * 6. Right now at Tumbletree
   * [data-now] boards list every room's current block of the day (SCHEDULES), worked out from the time in Central
   * time. Outside opening hours, on weekends and on closure days every room reads "Closed".
   * ------------------------------------------------------------------ */
  function groupById(id) {
    var hit = null;
    D.GROUPS.forEach(function (g) { if (g.id === id) hit = g; });
    return hit;
  }
  function groupName(g) { return g.name + ' (' + g.kind + ')'; }
  // The block a room is in at `minutes` (or null before the first block): { index, block, until }.
  function blockAt(groupId, minutes) {
    var list = D.SCHEDULES[groupId], hit = null;
    list.forEach(function (b, i) {
      if (hm(b.at) <= minutes) hit = { index: i, block: b, until: i + 1 < list.length ? hm(list[i + 1].at) : CLOSE_MIN };
    });
    return hit;
  }
  // "Outdoor play until 10:30 a.m." / "At school until 3:15 p.m."
  function nowText(groupId) {
    var st = centerStatus();
    if (!st.open) return 'Closed';
    var b = blockAt(groupId, NOW_MIN);
    return b ? b.block.title + ' until ' + clock12(b.until) : 'Closed';
  }
  function renderNow() {
    var st = centerStatus();
    $$('[data-now]').forEach(function (board) {
      var stamp = $('[data-now-time]', board), status = $('[data-now-status]', board), list = $('[data-now-list]', board);
      if (stamp) stamp.textContent = WEEKDAYS[weekdayOf(TODAY)] + ', ' + clock12(NOW_MIN);
      if (status) {
        status.textContent = st.line;
        board.classList.toggle('is-closed', !st.open);
      }
      if (!list) return;
      list.innerHTML = D.GROUPS.map(function (g) {
        var b = st.open ? blockAt(g.id, NOW_MIN) : null;
        var icon = b ? b.block.icon : 'home';
        return '<li class="now-row" data-now-group="' + g.id + '">' +
          '<span class="now-icon now-icon-' + g.id + '">' + iconSvg(icon) + '</span>' +
          '<span class="min-w-0"><span class="block font-display text-[1.05rem] leading-tight font-bold text-ink">' + escapeHtml(g.name) + ' <span class="font-sans text-[14px] font-normal text-muted">' + escapeHtml(g.label) + '</span></span>' +
          '<span class="block text-[15.5px] leading-snug text-ink-soft" data-now-text>' + escapeHtml(nowText(g.id)) + '</span></span></li>';
      }).join('');
    });
  }
  function initNow() {
    if (!$('[data-now]')) return;
    renderNow();
    // Keep the board current while the page stays open (not when ?now= fixes the time).
    if (!FIXED_NOW) {
      setInterval(function () {
        var p = zoneParts(new Date());
        var day = dayNumber(p.y, p.m, p.d), min = p.hh * 60 + p.mm;
        if (day === TODAY && min === NOW_MIN) return;
        TODAY = day; NOW_MIN = min; NOW_PARTS = p;
        renderNow();
        initDates();
        refreshSchedule();
      }, 30000);
    }
  }

  /* ------------------------------------------------------------------
   * 7. Daily rhythm
   * day.html [data-schedule]: one button per room ([data-sched-pick="<group id>"], aria-pressed) and the room's day
   * in [data-sched-list], with the current block marked while the center is open. ?group=<id> picks a room.
   * programs.html [data-rhythm="<group id>"]: the same day as a short list.
   * ------------------------------------------------------------------ */
  var schedGroup = null;
  function scheduleRows(groupId, current) {
    var list = D.SCHEDULES[groupId];
    return list.map(function (b, i) {
      var until = i + 1 < list.length ? hm(list[i + 1].at) : CLOSE_MIN, now = current === i;
      return '<li class="sched-row' + (now ? ' is-now' : '') + (b.away ? ' is-away' : '') + '"' + (now ? ' aria-current="time"' : '') + ' data-sched-row="' + i + '">' +
        '<p class="sched-time tnum"><span class="block">' + clock12(hm(b.at)) + '</span><span class="block text-[13px] font-normal text-muted">to ' + clock12(until) + '</span></p>' +
        '<span class="sched-icon">' + iconSvg(b.icon) + '</span>' +
        '<div class="min-w-0"><h3 class="font-display text-[1.2rem] leading-tight font-bold">' + escapeHtml(b.title) + (now ? ' <span class="now-badge">Now</span>' : '') + '</h3>' +
        '<p class="mt-1 text-[16px] leading-snug text-ink-soft">' + escapeHtml(b.text) + '</p></div></li>';
    }).join('');
  }
  function refreshSchedule() {
    var root = $('[data-schedule]');
    if (!root || !schedGroup) return;
    var g = groupById(schedGroup), st = centerStatus();
    var b = st.open ? blockAt(g.id, NOW_MIN) : null;
    $$('[data-sched-pick]', root).forEach(function (btn) { btn.setAttribute('aria-pressed', btn.getAttribute('data-sched-pick') === g.id ? 'true' : 'false'); });
    $('[data-sched-title]', root).textContent = 'A day in ' + groupName(g);
    $('[data-sched-meta]', root).textContent = g.ages + ' · 1 teacher for every ' + g.ratio.split(':')[1] + ' children · groups of up to ' + g.size;
    $('[data-sched-note]', root).textContent = b
      ? 'Right now (' + clock12(NOW_MIN) + '): ' + b.block.title.toLowerCase() + '. It’s highlighted below.'
      : st.line + ' This is a usual weekday.';
    $('[data-sched-list]', root).innerHTML = scheduleRows(g.id, b ? b.index : -1);
  }
  function initSchedule() {
    var root = $('[data-schedule]');
    if (root) {
      var want = params.get('group');
      schedGroup = groupById(want) ? want : D.GROUPS[0].id;
      root.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-sched-pick]');
        if (!btn) return;
        schedGroup = btn.getAttribute('data-sched-pick');
        refreshSchedule();
        setParams({ group: schedGroup === D.GROUPS[0].id ? null : schedGroup });
        announce('Showing the day in ' + groupName(groupById(schedGroup)) + '.');
      });
      refreshSchedule();
    }
    $$('[data-rhythm]').forEach(function (el) {
      var id = el.getAttribute('data-rhythm');
      if (!has(D.SCHEDULES, id)) return;
      el.innerHTML = D.SCHEDULES[id].map(function (b) {
        return '<li class="flex gap-3 border-b border-dashed border-line py-2 last:border-b-0"><span class="w-[5.6rem] shrink-0 font-bold text-ink tnum">' + clock12(hm(b.at)) + '</span><span class="min-w-0 text-ink-soft">' + escapeHtml(b.title) + '</span></li>';
      }).join('');
    });
  }

  /* ------------------------------------------------------------------
   * 8. Tuition
   * The estimator (tuition.html [data-estimator]) works out the child's room from the birth date (or due date) and
   * today, then: weekly = TUITION[room][care][days] - sibling discount + Treehouse Club add-on - its sibling
   * discount (each discount is SIBLING_DISCOUNT of that amount, rounded to whole dollars);
   * monthly = round(weekly x WEEKS_PER_YEAR / 12); registration = REGISTRATION_FEE for each child, once.
   * Prices anywhere on the site come from data.js: [data-price="saplings:full:5"] shows "$340",
   * [data-monthly="saplings:full:5"] "$1,473" and [data-fee] "$95".
   * ------------------------------------------------------------------ */
  function priceOf(spec) {
    var p = String(spec).split(':');
    if (p.length !== 3 || !has(D.TUITION, p[0])) return null;
    var g = D.TUITION[p[0]];
    if (!has(g, p[1]) || !g[p[1]] || !has(g[p[1]], p[2])) return null;
    return g[p[1]][p[2]];
  }
  function monthlyOf(weekly) { return Math.round(weekly * D.WEEKS_PER_YEAR / 12); }
  function initPrices() {
    $$('[data-price]').forEach(function (el) { var v = priceOf(el.getAttribute('data-price')); if (v !== null) el.textContent = money(v); });
    $$('[data-monthly]').forEach(function (el) { var v = priceOf(el.getAttribute('data-monthly')); if (v !== null) el.textContent = money(monthlyOf(v)); });
    $$('[data-fee]').forEach(function (el) { el.textContent = money(D.REGISTRATION_FEE); });
  }
  function initRates() {
    var body = $('[data-rates]');
    if (body) {
      body.innerHTML = D.GROUPS.filter(function (g) { return g.id !== 'treehouse'; }).map(function (g) {
        var t = D.TUITION[g.id];
        var cells = D.DAYS_OPTIONS.slice().reverse().map(function (n) { return '<td class="tnum">' + money(t.full[n]) + '</td>'; }).join('');
        var half = t.half ? D.DAYS_OPTIONS.slice().reverse().map(function (n) { return '<td class="tnum">' + money(t.half[n]) + '</td>'; }).join('') : '<td colspan="3" class="text-[15px] text-muted">Full days only</td>';
        return '<tr><th scope="row"><span class="block font-display text-[1.1rem] font-bold">' + escapeHtml(g.name) + '</span><span class="block text-[14px] font-normal text-muted">' + escapeHtml(g.label) + ', ' + escapeHtml(g.ages) + '</span></th>' + cells + half + '</tr>';
      }).join('');
    }
    var school = $('[data-rates-school]');
    if (school) {
      var labels = { before: 'Before school', after: 'After school', both: 'Before and after school' };
      school.innerHTML = ['before', 'after', 'both'].map(function (k) {
        return '<tr><th scope="row" class="font-bold">' + labels[k] + '</th>' + D.DAYS_OPTIONS.slice().reverse().map(function (n) { return '<td class="tnum">' + money(D.TUITION.treehouse[k][n]) + '</td>'; }).join('') + '</tr>';
      }).join('');
    }
  }

  // Whole months from `birth` to `ref` (negative before birth).
  function monthsOld(birth, ref) {
    var b = ymdOf(birth), r = ymdOf(ref);
    return (r.y - b.y) * 12 + (r.m - b.m) - (r.d < b.d ? 1 : 0);
  }
  function groupForMonths(m) {
    var hit = null;
    D.GROUPS.forEach(function (g) { if (m >= g.minMonths && m < g.maxMonths) hit = g; });
    return hit;
  }
  // "2 years, 8 months old", "9 months old", "3 weeks old", "a few days old"
  function ageText(birth, ref) {
    var days = ref - birth, m = monthsOld(birth, ref);
    if (days < 7) return 'a few days old';
    if (days < 56) return plural(Math.floor(days / 7), 'week') + ' old';
    if (m < 24) return plural(m, 'month') + ' old';
    var y = Math.floor(m / 12), rest = m % 12;
    return plural(y, 'year') + (rest ? ', ' + plural(rest, 'month') : '') + ' old';
  }
  var SCHOOL_CARE = { before: 'before school', after: 'after school', both: 'before and after school' };
  var EST_DEFAULT = { birth: '', days: 5, care: 'full', school: 'both', sibling: false, addon: false };
  function readEstimate() {
    var raw = readJSON(KEYS.estimate), out = {};
    Object.keys(EST_DEFAULT).forEach(function (k) { out[k] = EST_DEFAULT[k]; });
    if (!isPlainObject(raw)) return out;
    if (parseIso(raw.birth) !== null) out.birth = raw.birth;
    if (D.DAYS_OPTIONS.indexOf(raw.days) !== -1) out.days = raw.days;
    if (raw.care === 'full' || raw.care === 'half') out.care = raw.care;
    if (has(SCHOOL_CARE, raw.school)) out.school = raw.school;
    out.sibling = raw.sibling === true;
    out.addon = raw.addon === true;
    return out;
  }
  // The estimate for a state: { error } or { group, age, lines: [[label, dollars]], weekly, monthly, fee, children, notes }.
  function estimate(s) {
    var birth = parseIso(s.birth);
    if (birth === null) return null;
    var days = birth - TODAY;
    if (days > D.MAX_DUE_DAYS) return { error: 'That due date is more than 40 weeks away. Enter a date in the next 40 weeks.' };
    var m = monthsOld(birth, TODAY);
    var g = groupForMonths(Math.max(0, m));
    if (!g) return { error: 'Treehouse Club is for children up to age 8. For older children, give us a call.' };
    var notes = [], lines = [], care, base;
    if (TODAY - birth < D.MIN_START_DAYS) notes.push('Babies can start at 6 weeks old, from ' + fullDate(birth + D.MIN_START_DAYS) + '.');
    if (g.id === 'treehouse') {
      care = s.school;
      base = D.TUITION.treehouse[care][s.days];
      lines.push([g.name + ', ' + SCHOOL_CARE[care] + ', ' + plural(s.days, 'day') + ' a week', base]);
    } else {
      care = s.care === 'half' && D.TUITION[g.id].half ? 'half' : 'full';
      if (s.care === 'half' && care === 'full') notes.push(g.name + ' come for full days, so this is the full-day rate.');
      base = D.TUITION[g.id][care][s.days];
      lines.push([g.name + ', ' + s.days + ' ' + care + ' days a week', base]);
    }
    if (s.sibling) lines.push(['Sibling discount, ' + Math.round(D.SIBLING_DISCOUNT * 100) + '%', -Math.round(base * D.SIBLING_DISCOUNT)]);
    var addon = s.addon && g.id !== 'treehouse';
    if (addon) {
      var extra = D.TUITION.treehouse.both[s.days];
      lines.push(['Treehouse Club for an older child, before and after school, ' + plural(s.days, 'day') + ' a week', extra]);
      lines.push(['Sibling discount on Treehouse Club, ' + Math.round(D.SIBLING_DISCOUNT * 100) + '%', -Math.round(extra * D.SIBLING_DISCOUNT)]);
    }
    var weekly = lines.reduce(function (sum, l) { return sum + l[1]; }, 0);
    var children = addon ? 2 : 1;
    return {
      group: g, care: care, age: days > 0 ? 'Due ' + fullDate(birth) : ageText(birth, TODAY) + ' today',
      lines: lines, weekly: weekly, monthly: monthlyOf(weekly), fee: D.REGISTRATION_FEE * children, children: children, notes: notes
    };
  }
  function signedMoney(n) { return n < 0 ? '−' + money(-n) : money(n); }
  function initEstimator() {
    var form = $('[data-estimator]');
    if (!form) return;
    var birth = form.elements.estBirth, err = $('[data-est-error]', form);
    var state = readEstimate(), touched = safeStorage.getItem(KEYS.estimate) !== null;
    birth.min = isoOf(dayNumber(NOW_PARTS.y - 9, NOW_PARTS.m, NOW_PARTS.d) + 1);
    birth.max = isoOf(TODAY + D.MAX_DUE_DAYS);
    function setRadio(name, value) { Array.prototype.forEach.call(form.elements[name], function (r) { r.checked = r.value === String(value); }); }
    function radioValue(name) { var v = ''; Array.prototype.forEach.call(form.elements[name], function (r) { if (r.checked) v = r.value; }); return v; }
    function fill() {
      birth.value = state.birth;
      setRadio('estDays', state.days);
      setRadio('estCare', state.care);
      setRadio('estSchool', state.school);
      form.elements.estSibling.checked = state.sibling;
      form.elements.estAddon.checked = state.addon;
    }
    function read() {
      state = {
        birth: parseIso(birth.value) !== null ? birth.value : '',
        days: +radioValue('estDays') || 5,
        care: radioValue('estCare') === 'half' ? 'half' : 'full',
        school: has(SCHOOL_CARE, radioValue('estSchool')) ? radioValue('estSchool') : 'both',
        sibling: form.elements.estSibling.checked,
        addon: form.elements.estAddon.checked
      };
    }
    function render() {
      var est = estimate(state);
      var result = $('[data-est-result]'), empty = $('[data-est-empty]');
      var isSchool = est && !est.error && est.group.id === 'treehouse';
      $('[data-est-care-young]', form).hidden = isSchool;
      $('[data-est-care-school]', form).hidden = !isSchool;
      $('[data-est-addon-wrap]', form).hidden = isSchool;
      var halfInput = $('input[name="estCare"][value="half"]', form);
      halfInput.disabled = !!(est && !est.error && est.group.id === 'acorns');
      err.hidden = !(est && est.error);
      err.textContent = est && est.error ? est.error : '';
      birth.setAttribute('aria-invalid', est && est.error ? 'true' : 'false');
      if (!est || est.error) { result.hidden = true; empty.hidden = false; return; }
      result.hidden = false; empty.hidden = true;
      $('[data-est-group]').textContent = groupName(est.group);
      $('[data-est-age]').textContent = est.age;
      $('[data-est-lines]').innerHTML = est.lines.map(function (l) {
        return '<li class="flex items-baseline justify-between gap-4 py-1.5"><span class="min-w-0">' + escapeHtml(l[0]) + '</span><span class="shrink-0 font-bold tnum' + (l[1] < 0 ? ' text-sage-ink' : '') + '">' + signedMoney(l[1]) + '</span></li>';
      }).join('');
      $('[data-est-weekly]').textContent = money(est.weekly);
      $('[data-est-monthly]').textContent = money(est.monthly);
      $('[data-est-fee]').textContent = money(est.fee);
      $('[data-est-fee-note]').textContent = est.children === 1 ? 'Once, when you accept a spot' : 'Once: ' + money(D.REGISTRATION_FEE) + ' for each of 2 children';
      var notes = $('[data-est-notes]');
      notes.innerHTML = est.notes.map(function (n) { return '<p>' + escapeHtml(n) + '</p>'; }).join('');
      notes.hidden = !est.notes.length;
      $('[data-est-visit]').setAttribute('href', 'visit.html?type=both&group=' + est.group.id);
    }
    function showSaved() { $('[data-est-saved]').hidden = !touched; }
    function save() {
      read();
      writeJSON(KEYS.estimate, state);
      touched = true;
      showSaved();
      render();
    }
    form.addEventListener('input', save);
    form.addEventListener('change', save);
    form.addEventListener('submit', function (e) { e.preventDefault(); save(); var r = $('[data-est-result]'); if (!r.hidden) announce('Weekly tuition ' + $('[data-est-weekly]').textContent + ', about ' + $('[data-est-monthly]').textContent + ' a month.'); });
    $('[data-est-reset]').addEventListener('click', function () {
      safeStorage.removeItem(KEYS.estimate);
      state = readEstimate();
      touched = false;
      fill(); showSaved(); render();
      birth.focus();
      announce('The estimate is cleared.');
    });
    fill(); showSaved(); render();
    afterRestore(function () { fill(); render(); });
  }

  /* ------------------------------------------------------------------
   * 9. This week's menu
   * MENUS has four weeks; the week shown is MENUS[week % 4], with week = whole weeks from Monday, January 5, 1970 to
   * the Monday of the week shown. Monday to Friday shows this week; Saturday and Sunday show the coming week.
   * ------------------------------------------------------------------ */
  function menuMonday() {
    var wd = weekdayOf(TODAY);
    if (wd === 6) return TODAY + 2;
    if (wd === 0) return TODAY + 1;
    return TODAY - (wd - 1);
  }
  function menuWeekIndex(monday) { return Math.floor((monday - 4) / 7) % D.MENUS.length; }
  function menuFor(day) {
    var wd = weekdayOf(day);
    if (wd === 0 || wd === 6) return null;
    var monday = day - (wd - 1);
    return D.MENUS[menuWeekIndex(monday)][wd - 1];
  }
  // "December 7 to 11", "November 30 to December 4"
  function weekRange(monday) {
    var a = ymdOf(monday), b = ymdOf(monday + 4);
    return MONTHS[a.m - 1] + ' ' + a.d + ' to ' + (a.m === b.m ? '' : MONTHS[b.m - 1] + ' ') + b.d;
  }
  function initMenuWeek() {
    var root = $('[data-menu]');
    if (root) {
      var monday = menuMonday(), idx = menuWeekIndex(monday);
      $$('[data-menu-heading]').forEach(function (el) { el.textContent = monday > TODAY ? 'Next week’s menu' : 'This week’s menu'; });
      $$('[data-menu-week]').forEach(function (el) { el.textContent = weekRange(monday); });
      $$('[data-menu-cycle]').forEach(function (el) { el.textContent = 'Week ' + (idx + 1) + ' of ' + D.MENUS.length; });
      root.innerHTML = D.MENUS[idx].map(function (meal, i) {
        var day = monday + i, closure = closureOn(day), today = day === TODAY;
        var head = '<h3 class="flex flex-wrap items-baseline justify-between gap-x-2 font-display text-[1.3rem] leading-tight font-bold">' + WEEKDAYS[weekdayOf(day)] +
          ' <span class="font-sans text-[15px] font-normal text-muted">' + MONTHS[ymdOf(day).m - 1].slice(0, 3) + ' ' + ymdOf(day).d + '</span></h3>' +
          (today ? '<p class="mt-1"><span class="now-badge">Today</span></p>' : '');
        if (closure) {
          return '<article class="menu-day is-closed" data-menu-day="' + isoOf(day) + '">' + head + '<p class="mt-3 font-bold text-clay-deep">Closed for ' + escapeHtml(closure.name) + '</p><p class="mt-1 text-[15px] text-ink-soft">No meals today. Enjoy the day at home.</p></article>';
        }
        return '<article class="menu-day' + (today ? ' is-today' : '') + '" data-menu-day="' + isoOf(day) + '"' + (today ? ' aria-current="date"' : '') + '>' + head +
          '<dl class="mt-3 grid gap-3 text-[15.5px] leading-snug">' +
          '<div><dt class="meal-label">Breakfast</dt><dd>' + escapeHtml(meal.breakfast) + '</dd></div>' +
          '<div><dt class="meal-label">Lunch' + (meal.v ? ' <span class="veg-tag">Vegetarian</span>' : '') + '</dt><dd>' + escapeHtml(meal.lunch) + '</dd></div>' +
          '<div><dt class="meal-label">Afternoon snack</dt><dd>' + escapeHtml(meal.snack) + '</dd></div></dl></article>';
      }).join('');
      $$('[data-menu-notes]').forEach(function (ul) { ul.innerHTML = D.MENU_NOTES.map(function (n) { return '<li>' + escapeHtml(n) + '</li>'; }).join(''); });
    }
    // Home: today's lunch, or the next open day's.
    $$('[data-lunch]').forEach(function (el) {
      var day = isOpenDay(TODAY) && NOW_MIN < CLOSE_MIN ? TODAY : nextOpenDay(TODAY + 1), meal = menuFor(day);
      var label = $('[data-lunch-label]', el), text = $('[data-lunch-text]', el);
      if (label) label.textContent = day === TODAY ? 'Today’s lunch' : (day - TODAY < 7 ? WEEKDAYS[weekdayOf(day)] + '’s lunch' : 'Lunch on ' + longDate(day));
      if (text && meal) text.textContent = meal.lunch + (meal.v ? ' (vegetarian)' : '') + '.';
    });
  }

  /* ------------------------------------------------------------------
   * 10. Calendar
   * calendar.html [data-calendar]: closures (D.CLOSURES, D.CLOSED_DAYS) and family events (D.EVENTS) from today
   * through the day before the same date next year, by month. Filters [data-cal-filter="all|closed|event"], also
   * ?show=closed or ?show=events. Home [data-next-closure]: the next closure (consecutive days together).
   * ------------------------------------------------------------------ */
  function nextClosureRun() {
    var list = calendarBetween(TODAY, YEAR_END + 14).filter(function (x) { return x.kind === 'closed'; });
    if (!list.length) return null;
    var run = [list[0]];
    for (var i = 1; i < list.length && list[i].day === run[run.length - 1].day + 1; i++) run.push(list[i]);
    return run;
  }
  function initNextClosure() {
    var els = $$('[data-next-closure]');
    if (!els.length) return;
    var run = nextClosureRun();
    if (!run) return;
    var names = [];
    run.forEach(function (c) { if (names.indexOf(c.name) === -1) names.push(c.name); });
    els.forEach(function (el) {
      var d = $('[data-next-closure-date]', el), n = $('[data-next-closure-name]', el), w = $('[data-next-closure-when]', el);
      if (d) d.textContent = listJoin(run.map(function (c) { return longDate(c.day); }));
      if (n) n.textContent = listJoin(names);
      if (w) w.textContent = relDays(run[0].day).replace(/^./, function (c) { return c.toUpperCase(); });
    });
  }
  function initCalendar() {
    var root = $('[data-calendar]');
    if (!root) return;
    var items = calendarBetween(TODAY, YEAR_END);
    var closed = items.filter(function (x) { return x.kind === 'closed'; }).length, events = items.length - closed;
    $$('[data-cal-count]').forEach(function (el) { el.textContent = plural(closed, 'closed day') + ' and ' + plural(events, 'family event') + ' in the next 12 months.'; });
    var html = '', month = '';
    items.forEach(function (x) {
      var p = ymdOf(x.day), key = p.y + '-' + p.m;
      if (key !== month) {
        html += (month ? '</ul></li>' : '') + '<li class="cal-month" data-cal-month><h3 class="font-display text-[1.35rem] font-bold">' + MONTHS[p.m - 1] + ' ' + p.y + '</h3><ul class="mt-3 grid gap-3">';
        month = key;
      }
      var soon = x.day - TODAY < 2 ? ' <span class="now-badge">' + (x.day === TODAY ? 'Today' : 'Tomorrow') + '</span>' : '';
      html += '<li class="cal-item cal-' + x.kind + '" data-cal-kind="' + x.kind + '" data-cal-day="' + isoOf(x.day) + '">' +
        '<p class="cal-date"><span class="block text-[12px] font-bold tracking-[0.14em] uppercase">' + WEEKDAYS[weekdayOf(x.day)].slice(0, 3) + '</span><span class="block font-display text-[1.6rem] leading-none font-bold">' + p.d + '</span></p>' +
        '<div class="min-w-0"><p class="font-display text-[1.15rem] leading-tight font-bold">' + escapeHtml(x.name) + soon + '</p>' +
        '<p class="mt-0.5 text-[15px] text-ink-soft">' + (x.kind === 'closed' ? '<span class="cal-tag">Center closed</span> ' : '<span class="cal-tag cal-tag-event">Family event, ' + clock12(hm(x.time)) + '</span> ') + escapeHtml(x.note || (x.kind === 'closed' ? 'Tumbletree is closed all day.' : '')) + '</p></div></li>';
    });
    root.innerHTML = html + (month ? '</ul></li>' : '');
    var show = params.get('show'), filter = show === 'closed' ? 'closed' : show === 'events' ? 'event' : 'all';
    function apply(f, user) {
      filter = f;
      $$('[data-cal-filter]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-cal-filter') === f ? 'true' : 'false'); });
      $$('[data-cal-kind]', root).forEach(function (li) { li.hidden = f !== 'all' && li.getAttribute('data-cal-kind') !== f; });
      $$('[data-cal-month]', root).forEach(function (m) { m.hidden = !$$('[data-cal-kind]', m).some(function (li) { return !li.hidden; }); });
      if (user) {
        setParams({ show: f === 'closed' ? 'closed' : f === 'event' ? 'events' : null });
        var n = $$('[data-cal-kind]', root).filter(function (li) { return !li.hidden; }).length;
        announce(f === 'all' ? 'Showing all ' + plural(n, 'date') + '.' : f === 'closed' ? 'Showing ' + plural(n, 'closed day') + '.' : 'Showing ' + plural(n, 'family event') + '.');
      }
    }
    $$('[data-cal-filter]').forEach(function (b) { b.addEventListener('click', function () { apply(b.getAttribute('data-cal-filter'), true); }); });
    apply(filter, false);
  }

  /* ------------------------------------------------------------------
   * 11. Handbook search (families.html)
   * [data-faq-search] filters the questions ([data-faq-item]) by every word typed, ignoring case and accents;
   * ?q= fills it when the page opens. Sections with no matches hide.
   * ------------------------------------------------------------------ */
  function initFaq() {
    var form = $('[data-faq-search]');
    if (!form) return;
    var input = form.elements.q, items = $$('[data-faq-item]'), total = items.length, timer = null;
    var count = $('[data-faq-count]'), empty = $('[data-faq-empty]');
    var texts = items.map(function (el) { return fold(el.textContent.replace(/\s+/g, ' ')); });
    function run(user) {
      var q = input.value.trim().slice(0, 60), words = fold(q).split(/\s+/).filter(Boolean), shown = 0;
      items.forEach(function (el, i) {
        var hit = words.every(function (w) { return texts[i].indexOf(w) !== -1; });
        el.hidden = !hit;
        if (hit) shown += 1;
      });
      $$('[data-faq-group]').forEach(function (g) { g.hidden = !$$('[data-faq-item]', g).some(function (el) { return !el.hidden; }); });
      count.textContent = words.length ? (shown ? 'Showing ' + shown + ' of ' + plural(total, 'question') + ' for “' + q + '”.' : '') : plural(total, 'question') + ' in the handbook.';
      empty.hidden = shown > 0;
      $('[data-faq-empty-q]', empty).textContent = q;
      if (user) {
        setParams({ q: words.length ? q : null });
        announce(words.length ? (shown ? plural(shown, 'question') + ' found.' : 'No questions found.') : 'Showing all questions.');
      }
    }
    var initial = params.get('q');
    if (typeof initial === 'string') input.value = initial.slice(0, 60);
    input.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { run(true); }, 180); });
    form.addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(timer); run(true); });
    $('[data-faq-clear]').addEventListener('click', function () { input.value = ''; run(true); input.focus(); });
    run(false);
    afterRestore(function () { input.value = typeof initial === 'string' ? initial.slice(0, 60) : ''; run(false); });
  }

  /* ------------------------------------------------------------------
   * 12. Form helper
   * setupForm(form, checks, onSuccess): checks is { fieldName: function (value, form) -> error message or '' }.
   * The form doesn't send anything yet. To connect a real endpoint (for example Formspree), send the data where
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
    form.clearErrors = function () { Object.keys(checks).forEach(function (name) { setError(name, ''); }); };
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
        var el = isGroup(f) ? Array.prototype.filter.call(f, function (x) { return !x.disabled; })[0] : f;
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
    return EMAIL_RE.test(v) ? '' : 'Enter an email address like name@family.example.';
  }
  function phoneDigits(v) { var d = String(v).replace(/\D/g, ''); return d.length === 11 && d.charAt(0) === '1' ? d.slice(1) : d; }
  function phoneCheck(v) {
    if (!v) return 'Enter a phone number so we can call you back.';
    return phoneDigits(v).length === 10 ? '' : 'Enter a 10-digit phone number, like (515) 555-0148.';
  }
  function showSuccess(form, ok) {
    form.hidden = true;
    ok.hidden = false;
    ok.focus();
    var top = ok.getBoundingClientRect().top + window.scrollY - 120;
    if (top < window.scrollY) window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  /* ------------------------------------------------------------------
   * 13. Tour and waitlist form (visit.html [data-visit-form])
   * Tour times: TOUR_WEEKDAYS (Tuesday, Thursday) at TOUR_TIMES, strictly after today, skipping federal holidays
   * (the day and the day observed) and center closures; TOUR_DAYS_SHOWN days. A time is full when
   * (day * 3 + time index * 5) % 7 === 0 (day = days since 1970-01-01).
   * Waitlist outlook: see WAIT_MONTHS in data.js. Start months: the 12 months after this one.
   * The form is saved as a draft (KEYS.draft) while it is filled in and cleared when it is sent.
   * URL: ?type=tour|waitlist|both, ?group=<room id>, ?slot=YYYY-MM-DDTHH:MM.
   * ------------------------------------------------------------------ */
  function tourSlots() {
    var out = [], day = TODAY + 1, guard = 0;
    while (out.length < D.TOUR_DAYS_SHOWN && guard++ < 120) {
      if (D.TOUR_WEEKDAYS.indexOf(weekdayOf(day)) !== -1 && !isFederalHoliday(day) && !closureOn(day)) {
        out.push({ day: day, times: D.TOUR_TIMES.map(function (t, i) { return { value: isoOf(day) + 'T' + t, label: clock12(hm(t)), full: (day * 3 + i * 5) % 7 === 0 }; }) });
      }
      day += 1;
    }
    return out;
  }
  function slotByValue(slots, value) {
    var hit = null;
    slots.forEach(function (s) { s.times.forEach(function (t) { if (t.value === value && !t.full) hit = { day: s.day, time: t }; }); });
    return hit;
  }
  function initNextTour() {
    var els = $$('[data-next-tour]');
    if (!els.length) return;
    var first = null;
    tourSlots().some(function (s) { return s.times.some(function (t) { if (!t.full) { first = { day: s.day, time: t }; return true; } return false; }); });
    if (!first) return;
    els.forEach(function (el) { el.textContent = longDate(first.day) + ' at ' + first.time.label; });
    $$('[data-next-tour-link]').forEach(function (a) { a.setAttribute('href', 'visit.html?slot=' + first.time.value); });
  }
  function startMonths() {
    var out = [];
    for (var i = 1; i <= 12; i++) { var m = monthFromNow(i); out.push({ value: m.y + '-' + pad(m.m), label: MONTHS[m.m - 1] + ' ' + m.y, y: m.y, m: m.m, offset: i }); }
    return out;
  }
  // { key, label, text, reason } for a room and a start month ({ y, m, offset, label }).
  function waitOutlook(groupId, month) {
    var g = groupById(groupId), wait = D.WAIT_MONTHS[groupId];
    var boost = D.MOVE_UP_MONTHS.indexOf(month.m) !== -1 ? D.MOVE_UP_BONUS[groupId] : 0;
    var score = month.offset - wait + boost;
    var key = score >= 2 ? 'likely' : score >= 0 ? 'possible' : 'waitlist';
    var reason = 'Families usually wait about ' + plural(wait, 'month') + ' for a spot in ' + g.name + ', and ' + month.label + ' is ' + plural(month.offset, 'month') + ' away.';
    if (boost) reason += ' August and September open extra spots, when children move up a room and Big Oaks heads to kindergarten.';
    return { key: key, label: D.OUTLOOKS[key].label, text: D.OUTLOOKS[key].text, reason: reason };
  }
  function birthCheck(v) {
    if (!v) return 'Enter a birth date or due date.';
    var day = parseIso(v);
    if (day === null) return 'Enter a date like 03/15/2024.';
    if (day - TODAY > D.MAX_DUE_DAYS || monthsOld(day, TODAY) >= 108) return 'Enter a birth date from the last 9 years or a due date in the next 40 weeks.';
    return '';
  }
  var REQUESTS = { tour: true, waitlist: true, both: true };
  function initVisit() {
    var form = $('[data-visit-form]');
    if (!form) return;
    var ok = $('[data-visit-success]'), slots = tourSlots(), months = startMonths(), kids = 1, manualGroup = false, saveTimer = null;
    var MAX = D.MAX_CHILDREN;

    // Tour times, grouped by day.
    $('[data-tour-slots]', form).innerHTML = slots.map(function (s, i) {
      return '<div class="slot-day" role="group" aria-labelledby="slot-day-' + i + '"><p class="slot-day-name" id="slot-day-' + i + '">' + longDate(s.day) + '</p><div class="mt-2 flex flex-wrap gap-2">' +
        s.times.map(function (t) {
          return '<label class="slot' + (t.full ? ' is-full' : '') + '"><input type="radio" name="tourSlot" value="' + t.value + '" class="sr-only"' + (t.full ? ' disabled' : '') + '><span>' + t.label + (t.full ? ' · Full' : '') + '</span></label>';
        }).join('') + '</div></div>';
    }).join('');
    // Start months and rooms.
    var startSel = form.elements.startMonth, groupSel = form.elements.waitGroup;
    startSel.innerHTML = '<option value="">Choose a month</option>' + months.map(function (m) { return '<option value="' + m.value + '">' + m.label + '</option>'; }).join('');
    groupSel.innerHTML = '<option value="">Choose a room</option>' + D.GROUPS.map(function (g) { return '<option value="' + g.id + '">' + escapeHtml(groupName(g)) + ', ' + escapeHtml(g.ages) + '</option>'; }).join('');
    $$('[data-child-birth]', form).forEach(function (inp) { inp.min = isoOf(dayNumber(NOW_PARTS.y - 9, NOW_PARTS.m, NOW_PARTS.d) + 1); inp.max = isoOf(TODAY + D.MAX_DUE_DAYS); });

    function monthByValue(v) { var hit = null; months.forEach(function (m) { if (m.value === v) hit = m; }); return hit; }
    function radioValue(name) { var v = ''; Array.prototype.forEach.call(form.elements[name], function (r) { if (r.checked) v = r.value; }); return v; }
    function setRadio(name, value) { Array.prototype.forEach.call(form.elements[name], function (r) { r.checked = r.value === value; }); }
    function request() { var v = radioValue('request'); return has(REQUESTS, v) ? v : 'tour'; }
    function wantsTour() { return request() !== 'waitlist'; }
    function wantsWait() { return request() !== 'tour'; }
    function row(i) { return $('[data-child-row="' + i + '"]', form); }
    function childVal(i, kind) { return form.elements['child' + kind + i].value.trim(); }

    function renderSections() {
      $('[data-tour-section]', form).hidden = !wantsTour();
      $('[data-wait-section]', form).hidden = !wantsWait();
    }
    function renderKids() {
      for (var i = 1; i <= MAX; i++) {
        var on = i <= kids, r = row(i);
        r.hidden = !on;
        $$('input', r).forEach(function (inp) { inp.disabled = !on; });
      }
      $('[data-child-add]', form).hidden = kids >= MAX;
    }
    function renderWait() {
      var box = $('[data-wait-result]', form), hint = $('[data-wait-age]', form);
      var month = monthByValue(startSel.value), birth = parseIso(childVal(1, 'Birth')), who = childVal(1, 'Name') || 'Your child';
      // Pick the room from the first child's age on the 1st of the start month, until a room is chosen by hand.
      hint.hidden = true;
      if (month && birth !== null && !birthCheck(childVal(1, 'Birth'))) {
        var start = dayNumber(month.y, month.m, 1);
        if (start - birth < D.MIN_START_DAYS) {
          hint.textContent = who + ' would be under 6 weeks old on ' + MONTHS[month.m - 1] + ' 1. Babies can start at 6 weeks, so a later month may fit better.';
          if (!manualGroup) groupSel.value = 'acorns';
        } else {
          var g = groupForMonths(monthsOld(birth, start));
          hint.textContent = g ? who + ' will be ' + ageText(birth, start) + ' on ' + MONTHS[month.m - 1] + ' 1, ' + month.y + ', so ' + groupName(g) + ' is the room.' : who + ' will be past our Treehouse Club age by then. Give us a call.';
          if (g && !manualGroup) groupSel.value = g.id;
        }
        hint.hidden = false;
      }
      if (!month || !groupById(groupSel.value)) { box.hidden = true; return; }
      var o = waitOutlook(groupSel.value, month);
      box.hidden = false;
      box.setAttribute('data-outlook', o.key);
      $('[data-wait-outlook]', box).textContent = o.label;
      $('[data-wait-text]', box).textContent = o.text;
      $('[data-wait-reason]', box).textContent = o.reason;
    }

    // The saved draft.
    var TEXT_FIELDS = { firstName: 60, lastName: 60, email: 120, phone: 30, notes: 600 };
    function collect() {
      var children = [];
      for (var i = 1; i <= kids; i++) children.push({ name: childVal(i, 'Name').slice(0, 40), birth: childVal(i, 'Birth').slice(0, 10) });
      var out = { request: request(), tourSlot: radioValue('tourSlot'), startMonth: startSel.value, waitGroup: groupSel.value, manualGroup: manualGroup, children: children };
      Object.keys(TEXT_FIELDS).forEach(function (k) { out[k] = form.elements[k].value.slice(0, TEXT_FIELDS[k]); });
      return out;
    }
    function isBlank(d) {
      return d.request === 'tour' && !d.tourSlot && !d.startMonth && !d.waitGroup && d.children.length === 1 && !d.children[0].name && !d.children[0].birth &&
        Object.keys(TEXT_FIELDS).every(function (k) { return !d[k]; });
    }
    function showDraft(on) { $('[data-draft-status]').hidden = !on; }
    function saveDraft() {
      var d = collect();
      if (isBlank(d)) { safeStorage.removeItem(KEYS.draft); showDraft(false); return; }
      writeJSON(KEYS.draft, d);
      showDraft(true);
    }
    function queueSave() { clearTimeout(saveTimer); saveTimer = setTimeout(saveDraft, 250); }
    function applyDraft() {
      var d = readJSON(KEYS.draft);
      if (!isPlainObject(d)) return false;
      if (has(REQUESTS, d.request)) setRadio('request', d.request);
      if (typeof d.tourSlot === 'string' && slotByValue(slots, d.tourSlot)) setRadio('tourSlot', d.tourSlot);
      if (typeof d.startMonth === 'string' && monthByValue(d.startMonth)) startSel.value = d.startMonth;
      if (typeof d.waitGroup === 'string' && groupById(d.waitGroup)) { groupSel.value = d.waitGroup; manualGroup = d.manualGroup === true; }
      if (Array.isArray(d.children) && d.children.length) {
        kids = Math.min(MAX, d.children.length);
        for (var i = 1; i <= kids; i++) {
          var c = isPlainObject(d.children[i - 1]) ? d.children[i - 1] : {};
          form.elements['childName' + i].value = cleanText(c.name, 40);
          form.elements['childBirth' + i].value = parseIso(c.birth) !== null ? c.birth : '';
        }
      }
      Object.keys(TEXT_FIELDS).forEach(function (k) { form.elements[k].value = cleanText(d[k], TEXT_FIELDS[k]); });
      return true;
    }
    function applyUrl() {
      var type = params.get('type'), group = params.get('group'), slot = params.get('slot');
      if (has(REQUESTS, type)) setRadio('request', type);
      if (groupById(group)) { groupSel.value = group; manualGroup = true; if (!has(REQUESTS, type)) setRadio('request', 'both'); }
      if (typeof slot === 'string' && slotByValue(slots, slot)) { setRadio('tourSlot', slot); if (!wantsTour()) setRadio('request', 'both'); }
    }
    function start() {
      resetControls('[data-visit-form] input, [data-visit-form] select, [data-visit-form] textarea');
      kids = 1; manualGroup = false;
      var had = applyDraft();
      applyUrl();
      renderKids(); renderSections(); renderWait();
      showDraft(had && !isBlank(collect()));
    }

    $('[data-child-add]', form).addEventListener('click', function () {
      if (kids >= MAX) return;
      kids += 1;
      renderKids();
      form.elements['childName' + kids].focus();
      announce('Child ' + kids + ' added.');
      queueSave();
    });
    form.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-child-remove]');
      if (!btn) return;
      var at = +btn.getAttribute('data-child-remove');
      // Move the children below up one row (with their error state), then drop the last row.
      var flagged = [];
      for (var i = 1; i <= MAX; i++) flagged[i] = form.elements['childBirth' + i].getAttribute('aria-invalid') === 'true';
      for (var j = at; j < kids; j++) {
        form.elements['childName' + j].value = form.elements['childName' + (j + 1)].value;
        form.elements['childBirth' + j].value = form.elements['childBirth' + (j + 1)].value;
        flagged[j] = flagged[j + 1];
      }
      form.elements['childName' + kids].value = '';
      form.elements['childBirth' + kids].value = '';
      flagged[kids] = false;
      kids -= 1;
      renderKids();
      for (var k = 1; k <= MAX; k++) {
        if (flagged[k] && k <= kids) { form.checkField('childBirth' + k); continue; }
        var err = $('[data-error-for="childBirth' + k + '"]', form);
        err.hidden = true; err.textContent = '';
        form.elements['childBirth' + k].setAttribute('aria-invalid', 'false');
      }
      (at <= kids ? form.elements['childName' + at] : $('[data-child-add]', form)).focus();
      announce('Child removed. ' + plural(kids, 'child', 'children') + ' on the form.');
      renderWait();
      queueSave();
    });
    form.addEventListener('change', function (e) {
      if (e.target === groupSel) manualGroup = !!groupSel.value;
      if (e.target.name === 'request') renderSections();
      renderWait();
      queueSave();
    });
    // A select fires input before change: mark a hand-picked room first, or renderWait() puts the age-based room back.
    form.addEventListener('input', function (e) { if (e.target === groupSel) manualGroup = !!groupSel.value; renderWait(); queueSave(); });
    $('[data-draft-clear]').addEventListener('click', function () {
      safeStorage.removeItem(KEYS.draft);
      form.clearErrors();
      resetControls('[data-visit-form] input, [data-visit-form] select, [data-visit-form] textarea');
      kids = 1; manualGroup = false;
      renderKids(); renderSections(); renderWait(); showDraft(false);
      form.elements.firstName.focus();
      announce('The form is cleared.');
    });

    function childBirthCheck(i) { return function (v) { return i <= kids ? birthCheck(v) : ''; }; }
    setupForm(form, {
      request: function (v) { return has(REQUESTS, v) ? '' : 'Choose a tour, the waitlist or both.'; },
      tourSlot: function (v) { return !wantsTour() || slotByValue(slots, v) ? '' : 'Choose a tour time.'; },
      childBirth1: childBirthCheck(1),
      childBirth2: childBirthCheck(2),
      childBirth3: childBirthCheck(3),
      startMonth: function (v) { return !wantsWait() || monthByValue(v) ? '' : 'Choose when you would like care to start.'; },
      waitGroup: function (v) { return !wantsWait() || groupById(v) ? '' : 'Choose a room.'; },
      firstName: required('your first name'),
      lastName: required('your last name'),
      email: emailCheck,
      phone: phoneCheck
    }, function () {
      var first = form.elements.firstName.value.trim(), tour = wantsTour() ? slotByValue(slots, radioValue('tourSlot')) : null;
      var names = [];
      for (var i = 1; i <= kids; i++) if (childVal(i, 'Name')) names.push(childVal(i, 'Name'));
      $('[data-ok-name]', ok).textContent = first;
      $('[data-ok-ref]', ok).textContent = refCode('TT');
      $('[data-ok-children]', ok).textContent = names.length === kids ? listJoin(names) : kids === 1 ? 'your child' : 'your ' + kids + ' children';
      $('[data-ok-tour-wrap]', ok).hidden = !tour;
      if (tour) $('[data-ok-tour]', ok).textContent = longDate(tour.day) + ' at ' + tour.time.label;
      $('[data-ok-wait-wrap]', ok).hidden = !wantsWait();
      if (wantsWait()) {
        var month = monthByValue(startSel.value), o = waitOutlook(groupSel.value, month);
        $('[data-ok-wait]', ok).textContent = groupName(groupById(groupSel.value)) + ', starting ' + month.label + '. Outlook: ' + o.label + '.';
      }
      var dg = phoneDigits(form.elements.phone.value);
      $('[data-ok-phone]', ok).textContent = '(' + dg.slice(0, 3) + ') ' + dg.slice(3, 6) + '-' + dg.slice(6);
      safeStorage.removeItem(KEYS.draft);
      clearTimeout(saveTimer);
      showDraft(false);
      showSuccess(form, ok);
    });
    $('[data-visit-again]').addEventListener('click', function () {
      form.clearErrors();
      resetControls('[data-visit-form] input, [data-visit-form] select, [data-visit-form] textarea');
      kids = 1; manualGroup = false;
      renderKids(); renderSections(); renderWait();
      ok.hidden = true;
      form.hidden = false;
      form.elements.firstName.focus();
    });
    start();
    afterRestore(start);
  }

  /* ------------------------------------------------------------------
   * 14. Boot
   * ------------------------------------------------------------------ */
  function boot() {
    initMenu();
    initHeader();
    initDates();
    initArt();
    initPrices();
    initRates();
    initNow();
    initSchedule();
    initEstimator();
    initMenuWeek();
    initNextClosure();
    initCalendar();
    initFaq();
    initNextTour();
    initVisit();
    initReveal();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
