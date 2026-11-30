/* Lintel — site script
 * Vanilla JavaScript, no dependencies. Content and settings live in assets/js/data.js (window.LINTEL).
 * Sections:
 *  1. Settings (storage keys, the ?now= preview switch)
 *  2. Helpers (formatting, safe storage, URL parameters, announcements)
 *  3. Time: Central "today", day numbers, US federal holidays, design starts, meeting slots
 *  4. Theme, menu, header, scroll reveal, copyright year, live dates
 *  5. Drawings: plan, section, elevation, axonometric, county diagram (generated SVG)
 *  6. Starred projects
 *  7. Home (index.html)
 *  8. Projects index: filters, sort, county diagram (projects.html)
 *  9. Project detail and the drawing viewer (project.html)
 * 10. Practice: team, awards, publications (practice.html)
 * 11. Process: phases by project type (process.html)
 * 12. Brief builder and first meeting request (start.html)
 * 13. Journal (journal.html)
 * 14. Contact: hours and the contact form (contact.html)
 * 15. Boot
 */
(function () {
  'use strict';

  var D = window.LINTEL;
  if (!D) return;

  /* After Back or a reload the browser may restore values into fields once this script has run. afterRestore(fix)
     runs `fix` when the page was loaded afresh (not when it comes back whole from the back/forward cache). */
  function afterRestore(fix) {
    window.addEventListener('pageshow', function (e) { if (!e.persisted) fix(); });
  }

  /* ------------------------------------------------------------------
   * 1. Settings
   * ------------------------------------------------------------------ */
  // localStorage keys. Values are validated when read (see DOCS.md, "Saved data").
  var KEYS = {
    theme: 'lintel:theme',     // 'light' | 'dark'
    starred: 'lintel:starred', // ['trout-run-house', ...] project slugs
    brief: 'lintel:brief'      // { v: 1, step, type, site, size, budget, season, priorities: [] }
  };

  // Dates on the site (design starts, meeting slots, move-in seasons, opening hours, the title block date and the
  // copyright year) are worked out from today in Central time (D.STUDIO.timeZone). The preview parameter
  // ?now=YYYY-MM-DDTHH:MM (Central) pretends it is another moment. Set to false on a live site if you don't want it.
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

  function groupThousands(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function plural(n, one, many) { return groupThousands(n) + ' ' + (n === 1 ? one : (many || one + 's')); }
  function money(n) { return '$' + groupThousands(Math.round(n)); }
  function roundTo(n, step) { return Math.round(n / step) * step; }
  function sqft(n) { return groupThousands(n) + ' sq ft'; }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function listJoin(items) {
    if (items.length < 2) return items.join('');
    return items.slice(0, -1).join(', ') + (items.length > 2 ? ',' : '') + ' and ' + items[items.length - 1];
  }
  // Feet as a drawing dimension: 9.5 -> 9′-6″
  function feet(n) {
    var neg = n < 0; n = Math.abs(n);
    var f = Math.floor(n + 1e-9), i = Math.round((n - f) * 12);
    if (i === 12) { f += 1; i = 0; }
    return (neg ? '-' : '') + f + '′-' + i + '″';
  }
  function announce(msg) {
    var r = $('#live-region');
    if (!r) return;
    r.textContent = '';
    setTimeout(function () { r.textContent = msg; }, 40);
  }
  function firstName(s) { return String(s).trim().split(/\s+/)[0]; }

  // localStorage, or an in-memory stand-in when storage is blocked (sandboxed iframes, strict privacy settings):
  // saved state then lasts for this page view instead of the feature breaking.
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
  function setParams(values) {
    var url = new URL(window.location.href);
    Object.keys(values).forEach(function (k) {
      if (values[k] === null || values[k] === '') url.searchParams.delete(k);
      else url.searchParams.set(k, values[k]);
    });
    var search = url.searchParams.toString();
    try { window.history.replaceState(null, '', url.pathname + (search ? '?' + search : '') + url.hash); } catch (e) { /* file:// in some browsers */ }
  }

  var PROJECT_BY_SLUG = {};
  D.PROJECTS.forEach(function (p) { PROJECT_BY_SLUG[p.slug] = p; });
  var PEOPLE_BY_ID = {};
  D.PEOPLE.forEach(function (p) { PEOPLE_BY_ID[p.id] = p; });

  /* ------------------------------------------------------------------
   * 3. Time
   * Calendar dates are day numbers (days since 1970-01-01) so daylight saving never shifts them.
   * ------------------------------------------------------------------ */
  var ZONE = D.STUDIO.timeZone;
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
  function dayFromIso(iso) {
    var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso || '');
    return m ? dayNumber(+m[1], +m[2], +m[3]) : null;
  }
  // "Mon, Dec 21"
  function shortDay(day) { var p = ymdOf(day); return WEEKDAYS[weekdayOf(day)].slice(0, 3) + ', ' + MONTHS[p.m - 1].slice(0, 3) + ' ' + p.d; }
  // "Monday, Dec 21"
  function longDay(day) { var p = ymdOf(day); return WEEKDAYS[weekdayOf(day)] + ', ' + MONTHS[p.m - 1].slice(0, 3) + ' ' + p.d; }
  // "Dec 21, 2026"
  function usDate(day) { var p = ymdOf(day); return MONTHS[p.m - 1].slice(0, 3) + ' ' + p.d + ', ' + p.y; }
  // "Dec 2026"
  function monthYear(day) { var p = ymdOf(day); return MONTHS[p.m - 1].slice(0, 3) + ' ' + p.y; }
  // "Dec 2026–Feb 2027", "Jan–Mar 2027" or "Mar 2027"
  function monthRange(a, b) {
    var p = ymdOf(a), q = ymdOf(b);
    if (p.y === q.y && p.m === q.m) return monthYear(a);
    if (p.y === q.y) return MONTHS[p.m - 1].slice(0, 3) + '–' + MONTHS[q.m - 1].slice(0, 3) + ' ' + q.y;
    return monthYear(a) + '–' + monthYear(b);
  }
  function hm(s) { var p = s.split(':'); return +p[0] * 60 + +p[1]; }
  // "10:00 a.m.", "3:00 p.m."
  function clock(mins) {
    var h = Math.floor(mins / 60), m = mins % 60;
    return (h % 12 || 12) + ':' + (m < 10 ? '0' : '') + m + (h < 12 ? ' a.m.' : ' p.m.');
  }

  // "Now": the real time, or ?now=YYYY-MM-DDTHH:MM read as Central time.
  var NOW = (function () {
    var raw = ALLOW_NOW_PARAM ? params.get('now') : null;
    var m = raw && /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/.exec(raw);
    if (m && +m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= 31 && +m[4] < 24 && +m[5] < 60) return zonedToDate(+m[1], +m[2], +m[3], +m[4], +m[5]);
    return new Date();
  })();
  var NOW_PARTS = zoneParts(NOW);
  var TODAY = dayNumber(NOW_PARTS.y, NOW_PARTS.m, NOW_PARTS.d);
  var NOW_MINUTES = NOW_PARTS.hh * 60 + NOW_PARTS.mm;

  // US federal holidays by rule (observed dates: a Saturday holiday moves to Friday, a Sunday one to Monday).
  function nthWeekday(y, m, wd, n) { // n-th weekday `wd` of month m (n = -1 for the last)
    if (n > 0) {
      var first = dayNumber(y, m, 1);
      return first + ((wd - weekdayOf(first) + 7) % 7) + 7 * (n - 1);
    }
    var last = dayNumber(y, m + 1, 1) - 1;
    return last - ((weekdayOf(last) - wd + 7) % 7);
  }
  function observed(day) { var w = weekdayOf(day); return w === 6 ? day - 1 : w === 0 ? day + 1 : day; }
  function federalHolidays(y) {
    return [
      { day: observed(dayNumber(y, 1, 1)), name: 'New Year’s Day' },
      { day: nthWeekday(y, 1, 1, 3), name: 'Martin Luther King Jr. Day' },
      { day: nthWeekday(y, 2, 1, 3), name: 'Washington’s Birthday' },
      { day: nthWeekday(y, 5, 1, -1), name: 'Memorial Day' },
      { day: observed(dayNumber(y, 6, 19)), name: 'Juneteenth' },
      { day: observed(dayNumber(y, 7, 4)), name: 'Independence Day' },
      { day: nthWeekday(y, 9, 1, 1), name: 'Labor Day' },
      { day: nthWeekday(y, 10, 1, 2), name: 'Columbus Day' },
      { day: observed(dayNumber(y, 11, 11)), name: 'Veterans Day' },
      { day: nthWeekday(y, 11, 4, 4), name: 'Thanksgiving Day' },
      { day: observed(dayNumber(y, 12, 25)), name: 'Christmas Day' }
    ];
  }
  var holidayCache = {};
  function holidayName(day) {
    var y = ymdOf(day).y;
    for (var yy = y - 1; yy <= y + 1; yy++) {
      if (!holidayCache[yy]) holidayCache[yy] = federalHolidays(yy);
      for (var i = 0; i < holidayCache[yy].length; i++) if (holidayCache[yy][i].day === day) return holidayCache[yy][i].name;
    }
    return null;
  }
  function isWorkday(day) { var w = weekdayOf(day); return w >= 1 && w <= 5 && !holidayName(day); }
  function addWorkdays(day, n) { while (n > 0) { day += 1; if (isWorkday(day)) n -= 1; } return day; }
  function nextHoliday(from) {
    for (var d = from; d < from + 400; d++) { var n = holidayName(d); if (n) return { day: d, name: n }; }
    return null;
  }

  // New design work starts on a Monday at least CAPACITY.leadDays away (plus the type's queue); a Monday that is
  // a federal holiday moves to the next Monday.
  function designStart(type) {
    var q = has(D.CAPACITY.queueWeeks, type) ? D.CAPACITY.queueWeeks[type] : 0;
    var day = TODAY + D.CAPACITY.leadDays + 7 * q;
    while (weekdayOf(day) !== 1) day += 1;
    while (holidayName(day)) day += 7;
    return day;
  }

  // First-meeting slots (D.CONSULT): consult days and times at least `leadDays` ahead, skipping holidays.
  function meetingSlots() {
    var C = D.CONSULT, out = [];
    for (var day = TODAY + C.leadDays; out.length < C.count && day < TODAY + 120; day++) {
      if (C.days.indexOf(weekdayOf(day)) === -1 || holidayName(day)) continue;
      for (var i = 0; i < C.times.length && out.length < C.count; i++) {
        out.push({ id: ymdOf(day).y + '-' + ('0' + ymdOf(day).m).slice(-2) + '-' + ('0' + ymdOf(day).d).slice(-2) + 'T' + C.times[i], day: day, mins: hm(C.times[i]) });
      }
    }
    return out;
  }

  // Seasons for the move-in question. Spring Mar–May, summer Jun–Aug, fall Sep–Nov, winter Dec–Feb.
  var SEASON_NAMES = ['winter', 'spring', 'summer', 'fall'];
  function seasonOf(day) {
    var p = ymdOf(day), idx = Math.floor((p.m % 12) / 3); // Dec,Jan,Feb -> 0
    var year = p.m <= 2 ? p.y - 1 : p.y;
    return seasonAt(year, idx);
  }
  function seasonAt(year, idx) {
    var startMonth = idx === 0 ? 12 : idx * 3; // winter starts in December
    var start = dayNumber(year, startMonth, 1);
    var endY = idx === 0 ? year + 1 : year, endM = idx === 0 ? 3 : startMonth + 3;
    var end = dayNumber(endY, endM, 1) - 1;
    var name = SEASON_NAMES[idx];
    var label = name.charAt(0).toUpperCase() + name.slice(1) + ' ' + (idx === 0 ? year + '–' + String(year + 1).slice(2) : year);
    return { id: year + '-' + name, year: year, idx: idx, start: start, end: end, label: label };
  }
  function nextSeason(s) { return s.idx === 3 ? seasonAt(s.year, 0) : s.idx === 0 ? seasonAt(s.year + 1, 1) : seasonAt(s.year, s.idx + 1); }
  function seasonOptions() {
    var s = seasonOf(TODAY + D.BRIEF.seasonLeadDays), out = [];
    for (var i = 0; i < D.BRIEF.seasonCount; i++) { out.push(s); s = nextSeason(s); }
    return out;
  }

  /* ------------------------------------------------------------------
   * 4. Theme, menu, header, reveal, year, live dates
   * ------------------------------------------------------------------ */
  var root = document.documentElement;
  function applyTheme(dark) {
    root.classList.toggle('dark', dark);
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#11161d' : '#f4f1e9');
    $$('[data-theme-toggle]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
      var sun = $('[data-icon-sun]', btn), moon = $('[data-icon-moon]', btn);
      if (sun) sun.classList.toggle('hidden', !dark);
      if (moon) moon.classList.toggle('hidden', dark);
    });
  }
  function initTheme() {
    var saved = safeStorage.getItem(KEYS.theme);
    var dark = saved === 'dark' || (saved !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    applyTheme(dark);
    $$('[data-theme-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = !root.classList.contains('dark');
        applyTheme(next);
        safeStorage.setItem(KEYS.theme, next ? 'dark' : 'light');
      });
    });
  }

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
    var onScroll = function () { header.classList.toggle('shadow-[0_1px_0_var(--color-ink)]', window.scrollY > 8); };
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
    }, { rootMargin: '0px 0px -6% 0px' });
    items.forEach(function (el) { io.observe(el); });
  }

  // Copyright year, the title block date ("Nov 29, 2026"), years in practice and the next design start.
  function initLiveDates() {
    $$('[data-year]').forEach(function (el) { el.textContent = String(NOW_PARTS.y); });
    $$('[data-today]').forEach(function (el) { el.textContent = usDate(TODAY); });
    $$('[data-years-practice]').forEach(function (el) { el.textContent = String(NOW_PARTS.y - D.STUDIO.founded); });
    $$('[data-next-start]').forEach(function (el) {
      var type = el.getAttribute('data-next-start') || 'house';
      el.textContent = longDay(designStart(type));
    });
  }

  /* ------------------------------------------------------------------
   * 5. Drawings
   * Every sheet is drawn into a fixed 600 × 420 viewBox (axonometrics 600 × 380), scaled to fit.
   * Classes used here are styled in src/input.css under ".dwg".
   * ------------------------------------------------------------------ */
  var VB_W = 600, VB_H = 420;
  var uid = 0;
  function n1(v) { return Math.round(v * 10) / 10; }
  function bounds(points) {
    var b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    points.forEach(function (p) { b.x0 = Math.min(b.x0, p[0]); b.y0 = Math.min(b.y0, p[1]); b.x1 = Math.max(b.x1, p[0]); b.y1 = Math.max(b.y1, p[1]); });
    return b;
  }
  // Fit a box (feet) into an area of the viewBox; returns a mapper.
  function fitter(b, area, flipY) {
    var w = b.x1 - b.x0, h = b.y1 - b.y0;
    var u = Math.min(area.w / w, area.h / h);
    var ox = area.x + (area.w - w * u) / 2, oy = area.y + (area.h - h * u) / 2;
    return {
      u: u,
      x: function (x) { return n1(ox + (x - b.x0) * u); },
      y: function (y) { return n1(flipY ? oy + (b.y1 - y) * u : oy + (y - b.y0) * u); }
    };
  }
  function polyPts(points, M) { return points.map(function (p) { return M.x(p[0]) + ',' + M.y(p[1]); }).join(' '); }
  function svgOpen(label, w, h, extra) {
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" class="dwg block h-auto w-full' + (extra || '') + '" role="img" aria-label="' + escapeHtml(label) + '">';
  }
  // Graphic scale bar: 0, 4, 8 and 16 feet, at u units per foot.
  function scaleBar(x, y, u) {
    var s = '<g aria-hidden="true">';
    var marks = [0, 4, 8, 16];
    for (var i = 0; i < 3; i++) {
      s += '<rect x="' + n1(x + marks[i] * u) + '" y="' + y + '" width="' + n1((marks[i + 1] - marks[i]) * u) + '" height="3.5" class="' + (i % 2 ? 'paper' : 'accent-fill') + '" stroke="currentColor" stroke-width=".5"/>';
    }
    marks.forEach(function (m) { s += '<text x="' + n1(x + m * u) + '" y="' + (y + 12) + '" text-anchor="middle" class="t-dim">' + m + '</text>'; });
    s += '<text x="' + n1(x + 16 * u + 8) + '" y="' + (y + 4) + '" class="t-dim">Feet</text></g>';
    return s;
  }
  function northArrow(cx, cy, deg) {
    return '<g transform="translate(' + cx + ' ' + cy + ')" aria-hidden="true"><circle r="13" class="thin"/><g transform="rotate(' + (deg || 0) + ')"><path d="M0 -12 L5 6 L0 2 L-5 6 Z" class="accent-fill"/><text y="-16" text-anchor="middle" class="t-big">N</text></g></g>';
  }
  function hatchDefs(id) {
    var ink = 'var(--color-ink-faint)';
    return '<defs>' +
      '<pattern id="' + id + '-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="' + ink + '" stroke-width=".6"/></pattern>' +
      '</defs>';
  }

  // Plan: rooms, outline, windows, doors, dimensions, north arrow. Returns { svg, spots: [{ i, x, y }] }.
  function drawPlan(p, opts) {
    var P = p.plan, id = 'pl' + (++uid);
    var pts = P.outline.slice();
    P.rooms.forEach(function (r) { pts.push([r.x, r.y], [r.x + r.w, r.y + r.h]); });
    if (P.existing) pts.push([P.existing.x, P.existing.y], [P.existing.x + P.existing.w, P.existing.y + P.existing.h]);
    var b = bounds(pts);
    var pad = 7; // feet of margin for dimensions
    b = { x0: b.x0 - pad, y0: b.y0 - pad, x1: b.x1 + pad * 0.6, y1: b.y1 + pad * 0.6 };
    var M = fitter(b, { x: 16, y: 16, w: VB_W - 92, h: VB_H - 58 }, false);
    var s = svgOpen((opts && opts.label) || p.name + ', ' + P.label.toLowerCase(), VB_W, VB_H) + hatchDefs(id);
    // existing building
    if (P.existing) {
      var E = P.existing;
      s += '<rect x="' + M.x(E.x) + '" y="' + M.y(E.y) + '" width="' + n1(E.w * M.u) + '" height="' + n1(E.h * M.u) + '" class="exist"/>';
      s += '<rect x="' + M.x(E.x) + '" y="' + M.y(E.y) + '" width="' + n1(E.w * M.u) + '" height="' + n1(E.h * M.u) + '" fill="url(#' + id + '-hatch)"/>';
      s += '<text x="' + M.x(E.x + E.w / 2) + '" y="' + M.y(E.y + E.h / 2) + '" text-anchor="middle" class="t-room">' + escapeHtml(E.label) + '</text>';
      s += '<text x="' + M.x(E.x + E.w / 2) + '" y="' + n1(M.y(E.y + E.h / 2) + 9) + '" text-anchor="middle" class="t-area">Existing</text>';
    }
    var spots = [];
    P.rooms.forEach(function (r, i) {
      var x = M.x(r.x), y = M.y(r.y), w = n1(r.w * M.u), h = n1(r.h * M.u);
      if (r.outdoor) s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" class="out"/>';
      s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" class="room" data-room-rect="' + i + '"/>';
      if (!r.outdoor) s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" class="part"/>';
      var cx = n1(x + w / 2), cy = n1(y + h / 2);
      spots.push({ i: i, x: cx, y: cy - (w > 64 && h > 44 ? 7 : 0) });
      if (w > 64 && h > 44) {
        // Room names in wide drafting capitals take about 5.8 units a letter; a name that doesn't fit is left to the hotspot.
        if (r.name.length * 5.8 < w - 8) s += '<text x="' + cx + '" y="' + n1(cy + 16) + '" text-anchor="middle" class="t-room hidden sm:inline">' + escapeHtml(r.name) + '</text>';
        s += '<text x="' + cx + '" y="' + n1(cy + 24) + '" text-anchor="middle" class="t-area hidden sm:inline">' + (r.outdoor ? 'Outdoor' : groupThousands(r.w * r.h) + ' SF') + '</text>';
      }
    });
    s += '<polygon points="' + polyPts(P.outline, M) + '" class="wall"/>';
    (P.windows || []).forEach(function (wv) {
      var x1 = M.x(Math.min(wv[0], wv[2])), y1 = M.y(Math.min(wv[1], wv[3])), x2 = M.x(Math.max(wv[0], wv[2])), y2 = M.y(Math.max(wv[1], wv[3]));
      if (y1 === y2) s += '<rect x="' + x1 + '" y="' + n1(y1 - 2) + '" width="' + n1(x2 - x1) + '" height="4" class="win"/><line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y1 + '" class="thin"/>';
      else s += '<rect x="' + n1(x1 - 2) + '" y="' + y1 + '" width="4" height="' + n1(y2 - y1) + '" class="win"/><line x1="' + x1 + '" y1="' + y1 + '" x2="' + x1 + '" y2="' + y2 + '" class="thin"/>';
    });
    (P.doors || []).forEach(function (dv) {
      var a = dv[3] * Math.PI / 180, a2 = (dv[3] + 90) * Math.PI / 180, r = dv[2];
      var hx = M.x(dv[0]), hy = M.y(dv[1]);
      var lx = M.x(dv[0] + r * Math.cos(a)), ly = M.y(dv[1] + r * Math.sin(a));
      var ex = M.x(dv[0] + r * Math.cos(a2)), ey = M.y(dv[1] + r * Math.sin(a2));
      s += '<line x1="' + hx + '" y1="' + hy + '" x2="' + lx + '" y2="' + ly + '" class="thin"/><path d="M' + lx + ' ' + ly + ' A' + n1(r * M.u) + ' ' + n1(r * M.u) + ' 0 0 1 ' + ex + ' ' + ey + '" class="door" stroke-dasharray="2 1.5"/>';
    });
    // overall dimensions (outline)
    var ob = bounds(P.outline);
    var dy = n1(M.y(ob.y0) - 4 * M.u), dx = n1(M.x(ob.x0) - 4 * M.u);
    s += '<g aria-hidden="true"><line x1="' + M.x(ob.x0) + '" y1="' + dy + '" x2="' + M.x(ob.x1) + '" y2="' + dy + '" class="dim"/>';
    [ob.x0, ob.x1].forEach(function (x) { s += '<line x1="' + n1(M.x(x) - 3) + '" y1="' + n1(dy + 3) + '" x2="' + n1(M.x(x) + 3) + '" y2="' + n1(dy - 3) + '" class="dim"/><line x1="' + M.x(x) + '" y1="' + n1(dy - 4) + '" x2="' + M.x(x) + '" y2="' + n1(M.y(ob.y0) - 2) + '" class="hair"/>'; });
    s += '<text x="' + n1((M.x(ob.x0) + M.x(ob.x1)) / 2) + '" y="' + n1(dy - 4) + '" text-anchor="middle" class="t-dim">' + feet(ob.x1 - ob.x0) + '</text>';
    s += '<line x1="' + dx + '" y1="' + M.y(ob.y0) + '" x2="' + dx + '" y2="' + M.y(ob.y1) + '" class="dim"/>';
    [ob.y0, ob.y1].forEach(function (y) { s += '<line x1="' + n1(dx - 3) + '" y1="' + n1(M.y(y) + 3) + '" x2="' + n1(dx + 3) + '" y2="' + n1(M.y(y) - 3) + '" class="dim"/>'; });
    var my = n1((M.y(ob.y0) + M.y(ob.y1)) / 2);
    s += '<text x="' + n1(dx - 4) + '" y="' + my + '" text-anchor="middle" transform="rotate(-90 ' + n1(dx - 4) + ' ' + my + ')" class="t-dim">' + feet(ob.y1 - ob.y0) + '</text></g>';
    s += northArrow(VB_W - 34, 40, P.north);
    s += scaleBar(VB_W - 150, VB_H - 26, M.u);
    s += '</svg>';
    return { svg: s, spots: spots, u: M.u };
  }

  function levelMark(x, y, text, sub) {
    return '<g aria-hidden="true"><line x1="' + x + '" y1="' + y + '" x2="' + n1(x + 16) + '" y2="' + y + '" class="dim"/><path d="M' + n1(x + 16) + ' ' + y + ' l4 -5 h-8 z" class="accent-fill"/>' +
      '<text x="' + n1(x + 24) + '" y="' + n1(y - 1) + '" class="t-dim">' + escapeHtml(text) + '</text><text x="' + n1(x + 24) + '" y="' + n1(y + 7) + '" class="t-area">' + escapeHtml(sub) + '</text></g>';
  }
  function groundLine(points, M) {
    var s = '<polyline points="' + polyPts(points, M) + '" class="wall" fill="none"/>';
    // earth hatching under the ground line
    for (var i = 0; i < points.length - 1; i++) {
      var a = points[i], b = points[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(len / 1.6);
      for (var k = 0; k <= n; k++) {
        var t = k / Math.max(n, 1), x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
        s += '<line x1="' + M.x(x) + '" y1="' + n1(M.y(z) + 1.5) + '" x2="' + n1(M.x(x) - 4) + '" y2="' + n1(M.y(z) + 5.5) + '" class="hair"/>';
      }
    }
    return s;
  }
  function personFigure(x, z, M) {
    var u = M.u, X = M.x(x), Y = M.y(z);
    return '<g class="hair" aria-hidden="true"><circle cx="' + X + '" cy="' + n1(Y - 5.4 * u) + '" r="' + n1(0.45 * u) + '"/><path d="M' + X + ' ' + n1(Y - 4.9 * u) + ' V' + n1(Y - 2.6 * u) + ' M' + n1(X - 0.6 * u) + ' ' + Y + ' L' + X + ' ' + n1(Y - 2.6 * u) + ' L' + n1(X + 0.6 * u) + ' ' + Y + ' M' + n1(X - 0.9 * u) + ' ' + n1(Y - 3.4 * u) + ' L' + X + ' ' + n1(Y - 4.4 * u) + ' L' + n1(X + 0.9 * u) + ' ' + n1(Y - 3.4 * u) + '"/></g>';
  }

  // Section: cut profile, floors, ground with earth hatching, levels, spaces and a person for scale.
  function drawSection(p) {
    var S = p.section;
    var pts = S.profile.concat(S.ground || []);
    if (S.below) pts.push([S.below.from, S.below.z]);
    var b = bounds(pts);
    b = { x0: b.x0 - 1, y0: b.y0 - 2, x1: b.x1 + 1, y1: b.y1 + 3 };
    var M = fitter(b, { x: 16, y: 22, w: VB_W - 170, h: VB_H - 70 }, true);
    var s = svgOpen(p.name + ', building section', VB_W, VB_H);
    if (S.below) s += '<rect x="' + M.x(S.below.from) + '" y="' + M.y(0) + '" width="' + n1((S.below.to - S.below.from) * M.u) + '" height="' + n1(-S.below.z * M.u) + '" class="out"/><text x="' + M.x((S.below.from + S.below.to) / 2) + '" y="' + n1(M.y(S.below.z / 2) + 3) + '" text-anchor="middle" class="t-area">' + escapeHtml(S.below.label) + '</text>';
    s += '<polygon points="' + polyPts(S.profile, M) + '" class="cut-light"/>';
    (S.floors || []).forEach(function (z) {
      var xs = S.profile.map(function (q) { return q[0]; });
      s += '<line x1="' + M.x(Math.min.apply(null, xs)) + '" y1="' + M.y(z) + '" x2="' + M.x(Math.max.apply(null, xs)) + '" y2="' + M.y(z) + '" class="wall"/>';
    });
    (S.steps || []).forEach(function (l) { s += '<line x1="' + M.x(l[0]) + '" y1="' + M.y(l[1]) + '" x2="' + M.x(l[2]) + '" y2="' + M.y(l[3]) + '" class="wall"/>'; });
    var floorZ = Math.min.apply(null, S.profile.map(function (q) { return q[1]; }));
    (S.piers || []).forEach(function (x) { s += '<line x1="' + M.x(x) + '" y1="' + M.y(floorZ) + '" x2="' + M.x(x) + '" y2="' + M.y(-2) + '" class="wall"/>'; });
    s += groundLine(S.ground || [[b.x0, 0], [b.x1, 0]], M);
    (S.spaces || []).forEach(function (sp) { s += '<text x="' + M.x(sp.x) + '" y="' + M.y(sp.z) + '" text-anchor="middle" class="t-room">' + escapeHtml(sp.name) + '</text>'; });
    var first = S.spaces && S.spaces[0];
    if (first) {
      var fx = first.x + Math.min(6, (S.width || 20) / 4);
      var fz = 0; (S.levels || []).forEach(function (l) { if (Math.abs(l.z - first.z) < Math.abs(fz - first.z) && l.z <= first.z) fz = l.z; });
      s += personFigure(fx, floorZ > 0 ? floorZ : fz, M);
    }
    var right = M.x(b.x1) + 8;
    (S.levels || []).forEach(function (l) { s += levelMark(right, M.y(l.z), (l.z >= 0 ? '+' : '') + feet(l.z), l.label); });
    s += scaleBar(20, VB_H - 26, M.u);
    s += '</svg>';
    return { svg: s, u: M.u };
  }

  function claddingPattern(id, type, u) {
    var ink = 'var(--color-ink-faint)', s = '';
    var px = function (ft) { return n1(Math.max(ft * u, 1.6)); };
    if (type === 'board') { var w = px(0.75); s = '<pattern id="' + id + '" width="' + w + '" height="10" patternUnits="userSpaceOnUse"><line x1="0" y1="0" x2="0" y2="10" stroke="' + ink + '" stroke-width=".45"/></pattern>'; }
    else if (type === 'batten') { var wb = px(1.4); s = '<pattern id="' + id + '" width="' + wb + '" height="10" patternUnits="userSpaceOnUse"><rect x="0" y="0" width="' + n1(Math.max(wb * 0.18, 1)) + '" height="10" fill="' + ink + '" opacity=".55"/></pattern>'; }
    else if (type === 'lap') { var h = px(0.55); s = '<pattern id="' + id + '" width="10" height="' + h + '" patternUnits="userSpaceOnUse"><line x1="0" y1="' + h + '" x2="10" y2="' + h + '" stroke="' + ink + '" stroke-width=".5"/></pattern>'; }
    else if (type === 'metal') { var wm = px(1); s = '<pattern id="' + id + '" width="' + wm + '" height="10" patternUnits="userSpaceOnUse"><line x1="0" y1="0" x2="0" y2="10" stroke="' + ink + '" stroke-width=".7"/><line x1="1.2" y1="0" x2="1.2" y2="10" stroke="' + ink + '" stroke-width=".3"/></pattern>'; }
    else if (type === 'brick') { var bh = px(0.5), bw = n1(bh * 3); s = '<pattern id="' + id + '" width="' + bw + '" height="' + n1(bh * 2) + '" patternUnits="userSpaceOnUse"><path d="M0 ' + bh + ' H' + bw + ' M0 ' + n1(bh * 2) + ' H' + bw + ' M' + n1(bw / 2) + ' 0 V' + bh + ' M0 ' + bh + ' V' + n1(bh * 2) + '" stroke="' + ink + '" stroke-width=".4" fill="none"/></pattern>'; }
    else if (type === 'stone') { var st = px(1.2); s = '<pattern id="' + id + '" width="' + n1(st * 4) + '" height="' + n1(st * 2) + '" patternUnits="userSpaceOnUse"><path d="M0 ' + n1(st * 0.9) + ' H' + n1(st * 1.6) + ' V0 M' + n1(st * 1.6) + ' ' + n1(st * 0.9) + ' H' + n1(st * 4) + ' M' + n1(st * 2.7) + ' 0 V' + n1(st * 0.9) + ' M0 ' + n1(st * 2) + ' H' + n1(st * 4) + ' M' + n1(st * 0.8) + ' ' + n1(st * 0.9) + ' V' + n1(st * 2) + ' M' + n1(st * 3.1) + ' ' + n1(st * 0.9) + ' V' + n1(st * 2) + '" stroke="' + ink + '" stroke-width=".5" fill="none"/></pattern>'; }
    else if (type === 'concrete') { var c = px(2); s = '<pattern id="' + id + '" width="' + c + '" height="' + c + '" patternUnits="userSpaceOnUse"><circle cx="' + n1(c / 2) + '" cy="' + n1(c / 2) + '" r=".8" fill="' + ink + '"/><path d="M0 0 H' + c + '" stroke="' + ink + '" stroke-width=".3"/></pattern>'; }
    return s;
  }
  function openingSvg(o, M) {
    var x = M.x(o.x), y = M.y(o.z + o.h), w = n1(o.w * M.u), h = n1(o.h * M.u), s = '';
    if (o.kind === 'round') {
      var r = n1(o.w * M.u / 2), cx = n1(x + r), cy = n1(y + r);
      return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" class="glass"/><path d="M' + n1(cx - r) + ' ' + cy + ' H' + n1(cx + r) + ' M' + cx + ' ' + n1(cy - r) + ' V' + n1(cy + r) + '" class="thin"/>';
    }
    if (o.kind === 'door') {
      s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" class="paper" stroke="currentColor" stroke-width="1"/>';
      s += '<rect x="' + n1(x + w * 0.18) + '" y="' + n1(y + h * 0.1) + '" width="' + n1(w * 0.64) + '" height="' + n1(h * 0.38) + '" class="glass"/>';
      s += '<circle cx="' + n1(x + w * 0.82) + '" cy="' + n1(y + h * 0.56) + '" r="1.1" class="accent-fill"/>';
      return s;
    }
    if (o.kind === 'garage') {
      s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" class="paper" stroke="currentColor" stroke-width="1"/>';
      for (var g = 1; g < 4; g++) s += '<line x1="' + x + '" y1="' + n1(y + h * g / 4) + '" x2="' + n1(x + w) + '" y2="' + n1(y + h * g / 4) + '" class="hair"/>';
      return s;
    }
    if (o.kind === 'screen') {
      s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" class="paper" stroke="currentColor" stroke-width=".8"/>';
      for (var k = 1; k < 3; k++) s += '<line x1="' + n1(x + w * k / 3) + '" y1="' + y + '" x2="' + n1(x + w * k / 3) + '" y2="' + n1(y + h) + '" class="thin"/>';
      s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="currentColor" opacity=".08"/>';
      return s;
    }
    s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" class="glass"/>';
    var divs = o.kind === 'glass' ? Math.max(1, Math.round(o.w / 4)) : o.kind === 'transom' ? Math.max(1, Math.round(o.w / 2)) : 2;
    for (var i = 1; i < divs; i++) s += '<line x1="' + n1(x + w * i / divs) + '" y1="' + y + '" x2="' + n1(x + w * i / divs) + '" y2="' + n1(y + h) + '" class="thin"/>';
    if (o.kind === 'window') s += '<line x1="' + x + '" y1="' + n1(y + h / 2) + '" x2="' + n1(x + w) + '" y2="' + n1(y + h / 2) + '" class="thin"/>';
    return s;
  }
  // Elevation: cladding pattern clipped to the outline, openings, extra lines, piers, ground and material tags.
  function drawElevation(p, opts) {
    var E = p.elevation, id = 'el' + (++uid), compact = !!(opts && opts.compact);
    var b = bounds(E.profile.concat((E.lines || []).map(function (l) { return [l[0], l[1]]; }), (E.lines || []).map(function (l) { return [l[2], l[3]]; })));
    var zmin = Math.min(b.y0, 0);
    b = { x0: b.x0 - 4, y0: zmin - 2, x1: b.x1 + 4, y1: b.y1 + 2.5 };
    var M = fitter(b, compact ? { x: 12, y: 12, w: VB_W - 24, h: VB_H - 24 } : { x: 16, y: 22, w: VB_W - 150, h: VB_H - 72 }, true);
    var s = svgOpen(p.name + ', ' + E.label.toLowerCase(), VB_W, VB_H);
    s += '<defs><clipPath id="' + id + '-clip"><polygon points="' + polyPts(E.profile, M) + '"/></clipPath>' + claddingPattern(id + '-c', E.cladding, M.u) + (E.base ? claddingPattern(id + '-b', E.base.type, M.u) : '') + '</defs>';
    s += '<polygon points="' + polyPts(E.profile, M) + '" class="paper"/>';
    s += '<g clip-path="url(#' + id + '-clip)"><rect x="0" y="0" width="' + VB_W + '" height="' + VB_H + '" fill="url(#' + id + '-c)"/>';
    if (E.base) s += '<rect x="0" y="' + M.y(E.base.z) + '" width="' + VB_W + '" height="' + VB_H + '" class="paper"/><rect x="0" y="' + M.y(E.base.z) + '" width="' + VB_W + '" height="' + VB_H + '" fill="url(#' + id + '-b)"/><line x1="0" y1="' + M.y(E.base.z) + '" x2="' + VB_W + '" y2="' + M.y(E.base.z) + '" class="thin"/>';
    s += '</g>';
    (E.piers || []).forEach(function (x) { s += '<line x1="' + M.x(x) + '" y1="' + M.y(0) + '" x2="' + M.x(x) + '" y2="' + M.y(3.5) + '" class="wall"/>'; });
    (E.lines || []).forEach(function (l) { s += '<line x1="' + M.x(l[0]) + '" y1="' + M.y(l[1]) + '" x2="' + M.x(l[2]) + '" y2="' + M.y(l[3]) + '" class="thin"/>'; });
    (E.openings || []).forEach(function (o) { s += openingSvg(o, M); });
    s += '<polygon points="' + polyPts(E.profile, M) + '" class="wall"/>';
    var gz = Math.min(0, b.y0 + 2);
    s += '<line x1="' + M.x(b.x0) + '" y1="' + M.y(gz) + '" x2="' + M.x(b.x1) + '" y2="' + M.y(gz) + '" class="wall"/>';
    (E.tags || []).forEach(function (t) {
      var x = M.x(t.x), y = M.y(t.z);
      s += '<g data-tag="' + t.code + '"><circle cx="' + x + '" cy="' + y + '" r="8.5" class="paper" stroke="var(--color-blue)" stroke-width="1"/><text x="' + x + '" y="' + n1(y + 2.6) + '" text-anchor="middle" class="t-dim" style="fill:var(--color-blue);font-weight:700">' + t.code + '</text></g>';
    });
    if (compact) return { svg: s + '</svg>', u: M.u };
    var top = Math.max.apply(null, E.profile.map(function (q) { return q[1]; }));
    var right = M.x(b.x1) + 8;
    s += levelMark(right, M.y(top), '+' + feet(top), 'Top of roof');
    s += levelMark(right, M.y(0), '+' + feet(0), 'Floor');
    s += scaleBar(20, VB_H - 26, M.u);
    s += '</svg>';
    return { svg: s, u: M.u };
  }

  // Axonometric: the section profile extruded by axon.depth feet, seen from above and to the right.
  function drawAxon(p, opts) {
    var prof = p.section.profile, depth = p.axon.depth;
    var c = Math.cos(Math.PI / 6), sn = Math.sin(Math.PI / 6);
    var proj = function (u, v, z) { return [(v - u) * c, (u + v) * sn - z]; };
    var all = [];
    prof.forEach(function (q) { all.push(proj(q[0], 0, q[1]), proj(q[0], depth, q[1])); });
    var zmin = Math.min.apply(null, prof.map(function (q) { return q[1]; }));
    var uMax = Math.max.apply(null, prof.map(function (q) { return q[0]; })), uMin = Math.min.apply(null, prof.map(function (q) { return q[0]; }));
    // ground pad
    var pad = [[uMin - 4, -4], [uMax + 4, -4], [uMax + 4, depth + 4], [uMin - 4, depth + 4]];
    pad.forEach(function (q) { all.push(proj(q[0], q[1], zmin)); });
    var H = (opts && opts.h) || 380, W = 600;
    var b = bounds(all);
    var M = fitter(b, { x: 18, y: 18, w: W - 36, h: H - 36 }, false);
    var P2 = function (u, v, z) { var q = proj(u, v, z); return M.x(q[0]) + ',' + M.y(q[1]); };
    var s = svgOpen(p.name + ', axonometric', W, H, (opts && opts.cls) || '');
    // ground pad and grid
    s += '<polygon points="' + pad.map(function (q) { return P2(q[0], q[1], zmin); }).join(' ') + '" class="hair" fill="none" stroke-dasharray="3 2"/>';
    for (var gv = 0; gv <= depth; gv += Math.max(4, Math.round(depth / 8))) s += '<line x1="' + P2(uMin - 4, gv, zmin).split(',')[0] + '" y1="' + P2(uMin - 4, gv, zmin).split(',')[1] + '" x2="' + P2(uMax + 4, gv, zmin).split(',')[0] + '" y2="' + P2(uMax + 4, gv, zmin).split(',')[1] + '" class="hair" opacity=".5"/>';
    // faces: visible side quads (outward normal facing +u or +z), then the front end
    var area = 0;
    for (var i = 0; i < prof.length; i++) { var a = prof[i], bq = prof[(i + 1) % prof.length]; area += a[0] * bq[1] - bq[0] * a[1]; }
    var ccw = area > 0;
    var quads = [];
    for (var j = 0; j < prof.length; j++) {
      var p1 = prof[j], p2 = prof[(j + 1) % prof.length];
      var du = p2[0] - p1[0], dz = p2[1] - p1[1];
      var nu = ccw ? dz : -dz, nz = ccw ? -du : du; // outward normal
      if (nu + nz <= 0.0001) continue;
      quads.push({ p1: p1, p2: p2, nu: nu, nz: nz, key: (p1[0] + p2[0]) / 2 + ((p1[1] + p2[1]) / 2) * 0.01 });
    }
    quads.sort(function (x, y) { return x.key - y.key; });
    quads.forEach(function (q) {
      var len = Math.hypot(q.nu, q.nz), roof = q.nz / len > 0.35;
      s += '<polygon points="' + [P2(q.p1[0], 0, q.p1[1]), P2(q.p2[0], 0, q.p2[1]), P2(q.p2[0], depth, q.p2[1]), P2(q.p1[0], depth, q.p1[1])].join(' ') + '" class="' + (roof ? 'cut-light' : 'paper') + '" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/>';
      // seams on roofs, boards on walls
      var step = Math.max(2, depth / 22);
      for (var v = step; v < depth - 0.5; v += step) {
        var A = P2(q.p1[0], v, q.p1[1]).split(','), B = P2(q.p2[0], v, q.p2[1]).split(',');
        s += '<line x1="' + A[0] + '" y1="' + A[1] + '" x2="' + B[0] + '" y2="' + B[1] + '" class="hair" opacity="' + (roof ? '.8' : '.45') + '"/>';
      }
    });
    s += '<polygon points="' + prof.map(function (q) { return P2(q[0], depth, q[1]); }).join(' ') + '" class="paper" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>';
    // a window band on the front end, at a third of its width
    var fw = uMax - uMin, wz = zmin + Math.max(2, (Math.max.apply(null, prof.map(function (q) { return q[1]; })) - zmin) * 0.12);
    var wh = Math.min(7, Math.max(3, fw * 0.22));
    // keep the band over the lowest floor (a split-level profile only has it under part of the width)
    var low = prof.filter(function (q) { return Math.abs(q[1] - zmin) < 0.01; }).map(function (q) { return q[0]; });
    var lo = Math.min.apply(null, low), hi = Math.max.apply(null, low);
    var u1 = lo + (hi - lo) * 0.3, u2 = lo + (hi - lo) * 0.7;
    s += '<polygon points="' + [P2(u1, depth, wz), P2(u2, depth, wz), P2(u2, depth, wz + wh), P2(u1, depth, wz + wh)].join(' ') + '" class="glass"/>';
    s += '<line x1="' + P2(u1, depth, wz - 0.6).split(',')[0] + '" y1="' + P2(u1, depth, wz + wh + 0.6).split(',')[1] + '" x2="' + P2(u2, depth, wz + wh + 0.6).split(',')[0] + '" y2="' + P2(u2, depth, wz + wh + 0.6).split(',')[1] + '" class="accent" stroke-width="2.2"/>';
    s += '</svg>';
    return s;
  }

  // County diagram: counties, rivers, towns, the studio and numbered project pins.
  function drawCountyMap(shown) {
    var all = [];
    D.COUNTIES.forEach(function (c) { all = all.concat(c.points); });
    var b = bounds(all);
    b = { x0: b.x0 - 2, y0: b.y0 - 3, x1: b.x1 + 4, y1: b.y1 + 3 };
    var M = fitter(b, { x: 8, y: 8, w: 484, h: 344 }, false);
    var label = 'font-family:var(--font-label);text-transform:uppercase;';
    var s = '<svg viewBox="0 0 500 360" class="dwg block h-auto w-full" aria-labelledby="map-title"><title id="map-title">Project locations across six counties of northeast Iowa</title>';
    D.COUNTIES.forEach(function (c) { s += '<polygon points="' + polyPts(c.points, M) + '" class="paper" stroke="var(--color-line-strong)" stroke-width=".8"/>'; });
    D.RIVERS.forEach(function (r) { s += '<polyline points="' + polyPts(r.points, M) + '" fill="none" stroke="var(--color-glass)" stroke-width="' + (r.name.indexOf('Mississippi') === 0 ? 4 : 2) + '" stroke-linecap="round" stroke-linejoin="round"/>'; });
    s += '<g aria-hidden="true">';
    D.COUNTIES.forEach(function (c) {
      s += '<text x="' + M.x(c.label[0]) + '" y="' + M.y(c.label[1]) + '" text-anchor="middle" data-map-label class="text-[12px] sm:text-[8px]" style="' + label + 'letter-spacing:.12em;fill:var(--color-ink-faint)">' + escapeHtml(c.name) + '</text>';
    });
    D.TOWNS.forEach(function (t) {
      var x = M.x(t.at[0]), y = M.y(t.at[1]), lx = M.x(t.label[0]), ly = M.y(t.label[1]);
      if (t.studio) {
        s += '<line x1="' + x + '" y1="' + y + '" x2="' + n1(lx + 3) + '" y2="' + n1(ly - 3) + '" stroke="var(--color-blue)" stroke-width=".8"/>';
        s += '<rect x="' + n1(x - 4.5) + '" y="' + n1(y - 4.5) + '" width="9" height="9" class="accent-fill" data-map-mark/>';
        s += '<text x="' + lx + '" y="' + ly + '" text-anchor="' + t.anchor + '" data-map-label class="text-[14px] sm:text-[9.5px]" style="' + label + 'font-weight:700;letter-spacing:.08em;fill:var(--color-ink)">' + escapeHtml(t.name) + '</text>';
      } else {
        s += '<text x="' + lx + '" y="' + ly + '" text-anchor="' + t.anchor + '" data-map-label class="hidden sm:inline" style="' + label + 'font-size:7.5px;letter-spacing:.06em;fill:var(--color-ink-soft)">' + escapeHtml(t.name) + '</text>';
      }
    });
    s += '</g>';
    D.PROJECTS.forEach(function (p, i) {
      var on = !shown || shown.indexOf(p.slug) !== -1;
      var x = M.x(p.map[0]), y = M.y(p.map[1]);
      s += '<a href="project.html?p=' + p.slug + '" aria-label="' + (i + 1) + '. ' + escapeHtml(p.name + ', ' + p.town) + '" data-pin="' + p.slug + '" class="' + (on ? '' : 'opacity-25') + '">' +
        '<circle cx="' + x + '" cy="' + y + '" r="7.5" class="max-sm:[r:10px] ' + (on ? 'accent-fill' : 'paper') + '" stroke="var(--color-blue)" stroke-width="1.2"/>' +
        '<text x="' + x + '" y="' + n1(y + 2.8) + '" text-anchor="middle" class="text-[8px] max-sm:text-[11px]" style="fill:' + (on ? 'var(--color-on-blue)' : 'var(--color-blue)') + ';font-weight:700;letter-spacing:0">' + (i + 1) + '</text></a>';
    });
    // scale bar (10 miles) and north arrow, in the empty corner southwest of Clayton County
    var sy = M.y(57.5);
    s += '<g aria-hidden="true"><line x1="' + M.x(2) + '" y1="' + sy + '" x2="' + n1(M.x(2) + 10 * M.u) + '" y2="' + sy + '" class="wall"/><text x="' + n1(M.x(2) + 10 * M.u + 6) + '" y="' + n1(sy + 3) + '" data-map-label class="text-[12px] sm:text-[8px]" style="' + label + 'fill:var(--color-ink-faint)">10 miles</text></g>';
    s += northArrow(M.x(81), M.y(50), 0) + '</svg>';
    return s;
  }

  /* ------------------------------------------------------------------
   * 6. Starred projects (saved in KEYS.starred)
   * ------------------------------------------------------------------ */
  function readStarred() {
    var v = readJSON(KEYS.starred);
    if (!Array.isArray(v)) return [];
    var out = [];
    v.forEach(function (s) { if (has(PROJECT_BY_SLUG, s) && out.indexOf(s) === -1) out.push(s); });
    return out;
  }
  var starred = readStarred();
  var starListeners = [];
  function isStarred(slug) { return starred.indexOf(slug) !== -1; }
  function toggleStar(slug) {
    if (!has(PROJECT_BY_SLUG, slug)) return;
    if (isStarred(slug)) starred = starred.filter(function (s) { return s !== slug; });
    else starred = starred.concat([slug]);
    writeJSON(KEYS.starred, starred.length ? starred : null);
    syncStars();
    announce(isStarred(slug) ? PROJECT_BY_SLUG[slug].name + ' starred. ' + plural(starred.length, 'starred project') + '.' : PROJECT_BY_SLUG[slug].name + ' removed from your starred projects.');
    starListeners.forEach(function (fn) { fn(); });
  }
  function syncStars() {
    $$('[data-star]').forEach(function (btn) {
      var on = isStarred(btn.getAttribute('data-star'));
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      var t = $('[data-star-text]', btn);
      if (t) t.textContent = on ? 'Starred' : 'Star';
    });
    $$('[data-star-count]').forEach(function (el) { el.textContent = String(starred.length); });
  }
  function starButton(p, small) {
    return '<button type="button" data-star="' + p.slug + '" aria-pressed="false" class="group inline-flex min-h-10 items-center gap-1.5 border border-line-strong bg-card px-2.5 text-sm text-ink-soft transition hover:border-ink hover:text-ink aria-pressed:border-blue aria-pressed:text-blue">' +
      '<svg viewBox="0 0 20 20" class="size-4" aria-hidden="true"><path d="M10 2.5l2.3 4.8 5.2.7-3.8 3.6.9 5.2L10 14.3l-4.6 2.5.9-5.2L2.5 8l5.2-.7z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" class="group-aria-pressed:fill-current"/></svg>' +
      '<span data-star-text>Star</span><span class="sr-only"> ' + escapeHtml(p.name) + '</span></button>';
  }
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-star]');
    if (btn) toggleStar(btn.getAttribute('data-star'));
  });

  /* ------------------------------------------------------------------
   * 7. Home and shared project cards
   * ------------------------------------------------------------------ */
  function statusChip(p) {
    var color = p.status === 'built' ? 'bg-ink' : p.status === 'construction' ? 'bg-blue' : 'bg-line-strong';
    return '<span class="chip"><span class="dot ' + color + '" aria-hidden="true"></span>' + escapeHtml(D.STATUSES[p.status]) + '</span>';
  }
  function projectNumber(p) { return 'A-' + (101 + D.PROJECTS.indexOf(p)); }
  function projectCard(p, opts) {
    var when = p.year ? String(p.year) : D.STATUSES[p.status];
    return '<li class="sheet group relative flex flex-col" data-project="' + p.slug + '">' +
      '<div class="flex items-center justify-between border-b border-ink px-3 py-1.5"><span class="sheet-no">' + projectNumber(p) + '</span><span class="label">' + escapeHtml(D.TYPES[p.type]) + '</span></div>' +
      '<div class="drafting border-b border-line px-2 pt-2 text-ink">' + drawAxon(p, { h: 340 }) + '</div>' +
      '<div class="flex flex-1 flex-col p-4 sm:p-5">' +
      '<div class="flex flex-wrap items-center gap-2">' + statusChip(p) + '<span class="chip">' + escapeHtml(sqft(p.area)) + '</span></div>' +
      '<h3 class="mt-3 text-[1.45rem] leading-tight"><a href="project.html?p=' + p.slug + '" class="after:absolute after:inset-0 hover:text-blue">' + escapeHtml(p.name) + '</a></h3>' +
      '<p class="mt-1 text-sm text-ink-faint">' + escapeHtml(p.town) + ', ' + escapeHtml(p.county) + ' County · ' + escapeHtml(when) + '</p>' +
      (opts && opts.summary === false ? '' : '<p class="mt-3 text-[15px] leading-relaxed text-ink-soft">' + escapeHtml(p.summary) + '</p>') +
      '<div class="relative z-10 mt-auto pt-4">' + starButton(p) + '</div>' +
      '</div></li>';
  }

  function initHome() {
    var featured = $('[data-featured]');
    if (featured) featured.innerHTML = D.PROJECTS.filter(function (p) { return p.featured; }).map(function (p) { return projectCard(p, { summary: false }); }).join('');
    var boards = $('[data-on-boards]');
    if (boards) {
      boards.innerHTML = D.PROJECTS.filter(function (p) { return p.status !== 'built'; }).map(function (p) {
        return '<li class="sheet flex flex-col"><div class="drafting border-b border-line p-2">' + drawElevation(p, { compact: true }).svg + '</div><div class="p-4"><div class="flex flex-wrap gap-2">' + statusChip(p) + '<span class="chip">' + escapeHtml(D.TYPES[p.type]) + '</span></div>' +
          '<h3 class="mt-3 text-xl"><a class="hover:text-blue" href="project.html?p=' + p.slug + '">' + escapeHtml(p.name) + '</a></h3><p class="mt-1 text-sm text-ink-faint">' + escapeHtml(p.town) + '</p><p class="mt-2 text-[15px] text-ink-soft">' + escapeHtml(p.phase) + '</p></div></li>';
      }).join('');
    }
    var rec = $('[data-recognition]');
    if (rec) rec.innerHTML = D.AWARDS.slice(0, 3).map(awardRow).join('');
    var latest = $('[data-latest-posts]');
    if (latest) latest.innerHTML = sortedPosts().slice(0, 2).map(postCard).join('');
    $$('[data-count-projects]').forEach(function (el) { el.textContent = String(D.PROJECTS.length); });
    $$('[data-count-built]').forEach(function (el) { el.textContent = String(D.PROJECTS.filter(function (p) { return p.status === 'built'; }).length); });
    $$('[data-count-counties]').forEach(function (el) {
      var set = {}; D.PROJECTS.forEach(function (p) { set[p.county] = 1; });
      var n = Object.keys(set).length;
      el.textContent = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n] || String(n);
    });
    $$('[data-count-people]').forEach(function (el) { el.textContent = String(D.PEOPLE.length); });
  }
  function awardRow(a) {
    var p = PROJECT_BY_SLUG[a.project];
    return '<li class="grid grid-cols-[6.5rem_1fr] gap-3 border-b border-line py-3.5 sm:grid-cols-[8rem_1fr]"><span class="label pt-1">' + usDate(dayFromIso(a.date)) + '</span><span><span class="block font-display text-lg">' + escapeHtml(a.title) + ', ' + escapeHtml(a.body) + '</span>' +
      (p ? '<a class="link text-[15px]" href="project.html?p=' + p.slug + '">' + escapeHtml(p.name) + '</a>' : '') + '</span></li>';
  }

  /* ------------------------------------------------------------------
   * 8. Projects index
   * ------------------------------------------------------------------ */
  var SORTERS = {
    recent: function (a, b) { return rank(b) - rank(a) || a.name.localeCompare(b.name); },
    oldest: function (a, b) { return rank(a) - rank(b) || a.name.localeCompare(b.name); },
    largest: function (a, b) { return b.area - a.area; },
    name: function (a, b) { return a.name.localeCompare(b.name); }
  };
  // Work in progress counts as newest: in design > in construction > built by year.
  function rank(p) { return p.status === 'design' ? 10002 : p.status === 'construction' ? 10001 : p.year; }

  function initProjects() {
    var list = $('[data-project-list]');
    if (!list) return;
    var count = $('[data-project-count]'), empty = $('[data-project-empty]'), map = $('[data-county-map]'), sortSel = $('#sort');
    var state = { type: 'all', status: 'all', sort: 'recent', starred: false };
    function readUrl() {
      state.type = has(D.TYPES, params.get('type')) ? params.get('type') : 'all';
      state.status = has(D.STATUSES, params.get('status')) ? params.get('status') : 'all';
      state.sort = has(D.SORTS, params.get('sort')) ? params.get('sort') : 'recent';
      state.starred = params.get('starred') === '1';
    }
    function render(fromUser) {
      var shown = D.PROJECTS.filter(function (p) {
        return (state.type === 'all' || p.type === state.type) && (state.status === 'all' || p.status === state.status) && (!state.starred || isStarred(p.slug));
      }).sort(SORTERS[state.sort]);
      list.innerHTML = shown.map(function (p) { return projectCard(p); }).join('');
      empty.hidden = shown.length > 0;
      var emptyStar = $('[data-empty-starred]');
      if (emptyStar) emptyStar.hidden = !(state.starred && !starred.length);
      count.textContent = 'Showing ' + shown.length + ' of ' + plural(D.PROJECTS.length, 'project');
      if (map) map.innerHTML = drawCountyMap(shown.map(function (p) { return p.slug; }));
      var key = $('[data-map-key]');
      if (key) key.innerHTML = D.PROJECTS.map(function (p, i) {
        var on = shown.indexOf(p) !== -1;
        return '<li class="flex items-baseline gap-2' + (on ? '' : ' opacity-40') + '"><span class="inline-grid size-5 shrink-0 place-items-center rounded-full bg-blue font-label text-[9px] font-bold text-on-blue">' + (i + 1) + '</span><span>' + escapeHtml(p.name) + ' <span class="text-ink-faint">· ' + escapeHtml(p.town) + '</span></span></li>';
      }).join('');
      $$('[data-filter-type]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-filter-type') === state.type ? 'true' : 'false'); });
      $$('[data-filter-status]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-filter-status') === state.status ? 'true' : 'false'); });
      $$('[data-filter-starred]').forEach(function (b) { b.setAttribute('aria-pressed', state.starred ? 'true' : 'false'); });
      if (sortSel) sortSel.value = state.sort;
      syncStars();
      if (fromUser) {
        setParams({ type: state.type === 'all' ? null : state.type, status: state.status === 'all' ? null : state.status, sort: state.sort === 'recent' ? null : state.sort, starred: state.starred ? '1' : null });
        announce(count.textContent);
      }
    }
    $$('[data-filter-type]').forEach(function (b) { b.addEventListener('click', function () { state.type = b.getAttribute('data-filter-type'); render(true); }); });
    $$('[data-filter-status]').forEach(function (b) { b.addEventListener('click', function () { state.status = b.getAttribute('data-filter-status'); render(true); }); });
    $$('[data-filter-starred]').forEach(function (b) { b.addEventListener('click', function () { state.starred = !state.starred; render(true); }); });
    if (sortSel) sortSel.addEventListener('change', function () { if (has(D.SORTS, sortSel.value)) { state.sort = sortSel.value; render(true); } });
    $$('[data-clear-filters]').forEach(function (b) { b.addEventListener('click', function () { state = { type: 'all', status: 'all', sort: state.sort, starred: false }; render(true); }); });
    // Starring while "Starred only" is on removes the card right away.
    starListeners.push(function () { if (state.starred) render(false); });
    readUrl();
    render(false);
    afterRestore(function () { if (sortSel) sortSel.value = state.sort; });
  }

  /* ------------------------------------------------------------------
   * 9. Project detail and drawing viewer
   * ------------------------------------------------------------------ */
  var SHEETS = {
    plan: { no: 'A-101', name: 'Plan' },
    section: { no: 'A-301', name: 'Section' },
    elevation: { no: 'A-201', name: 'Elevation' }
  };
  var SHEET_ORDER = ['plan', 'section', 'elevation'];

  function initProject() {
    var host = $('[data-project-page]');
    if (!host) return;
    var raw = params.get('p');
    var slug = raw === null ? D.PROJECTS[0].slug : raw;
    if (!has(PROJECT_BY_SLUG, slug)) {
      $('[data-project-found]').remove();
      var nf = $('[data-project-missing]');
      nf.hidden = false;
      $('[data-missing-list]', nf).innerHTML = D.PROJECTS.map(function (p) { return '<li><a class="link" href="project.html?p=' + p.slug + '">' + escapeHtml(p.name) + '</a> <span class="text-ink-faint">· ' + escapeHtml(p.town) + '</span></li>'; }).join('');
      document.title = 'Project not found · Lintel Architecture';
      return;
    }
    $('[data-project-missing]').remove();
    var p = PROJECT_BY_SLUG[slug], idx = D.PROJECTS.indexOf(p);
    document.title = p.name + ', ' + p.town + ' · Lintel Architecture';
    var fill = function (sel, text) { $$(sel).forEach(function (el) { el.textContent = text; }); };
    fill('[data-p-name]', p.name);
    fill('[data-p-sheet]', projectNumber(p));
    fill('[data-p-place]', p.town + ', ' + p.county + ' County, Iowa');
    fill('[data-p-summary]', p.summary);
    fill('[data-p-crumb]', p.name);
    $('[data-p-chips]').innerHTML = statusChip(p) + '<span class="chip">' + escapeHtml(D.TYPES[p.type]) + '</span>';
    $('[data-p-star]').innerHTML = starButton(p);
    $('[data-p-axon]').innerHTML = drawAxon(p, { h: 380 });
    var facts = [
      ['Type', D.TYPES[p.type]],
      ['Status', p.year ? D.STATUSES[p.status] + ', ' + p.year : D.STATUSES[p.status]],
      ['Area', sqft(p.area)],
      ['Location', p.town + ', Iowa'],
      ['Client', p.client],
      ['Stories', p.facts.stories],
      ['Structure', p.facts.structure],
      ['Energy', p.facts.energy]
    ];
    $('[data-p-facts]').innerHTML = facts.map(function (f) { return '<div class="grid grid-cols-[6.5rem_1fr] gap-3 border-b border-line py-2.5"><dt class="label pt-1">' + f[0] + '</dt><dd class="text-[15px]">' + escapeHtml(f[1]) + '</dd></div>'; }).join('');
    var phase = $('[data-p-phase]');
    if (p.phase) { phase.hidden = false; $('[data-p-phase-text]').textContent = p.phase; }
    $('[data-p-story]').innerHTML = p.story.map(function (t) { return '<p>' + escapeHtml(t) + '</p>'; }).join('');
    $('[data-p-collab]').innerHTML = p.collaborators.map(function (c) { return '<li class="border-b border-line py-2">' + escapeHtml(c) + '</li>'; }).join('');
    var aw = $('[data-p-awards]');
    if (p.awards.length) aw.innerHTML = p.awards.map(function (a) { return '<li class="border-b border-line py-2">' + escapeHtml(a) + '</li>'; }).join('');
    else aw.innerHTML = '<li class="py-2 text-ink-faint">' + (p.status === 'built' ? 'None entered yet.' : 'Not yet built.') + '</li>';
    $('[data-p-materials]').innerHTML = p.materials.map(function (m) {
      return '<tr class="border-b border-line align-top" data-mat="' + m.code + '"><th scope="row" class="py-2.5 pr-3 text-left"><span class="inline-grid size-7 place-items-center rounded-full border border-blue font-label text-[9px] font-bold text-blue">' + m.code + '</span></th><td class="py-2.5 pr-3 font-bold">' + escapeHtml(m.name) + '</td><td class="py-2.5 pr-3 text-ink-soft">' + escapeHtml(m.spec) + '</td><td class="py-2.5 text-ink-soft">' + escapeHtml(m.where) + '</td></tr>';
    }).join('');
    var prev = D.PROJECTS[(idx - 1 + D.PROJECTS.length) % D.PROJECTS.length], next = D.PROJECTS[(idx + 1) % D.PROJECTS.length];
    var pl = $('[data-p-prev]'), nl = $('[data-p-next]');
    pl.href = 'project.html?p=' + prev.slug; $('[data-p-prev-name]').textContent = prev.name;
    nl.href = 'project.html?p=' + next.slug; $('[data-p-next-name]').textContent = next.name;
    var rel = $('[data-p-posts]');
    if (rel) {
      var posts = sortedPosts().filter(function (q) { return q.project === p.slug; });
      $('[data-p-posts-wrap]').hidden = !posts.length;
      rel.innerHTML = posts.map(function (q) { return '<li><a class="link" href="journal.html?post=' + q.slug + '">' + escapeHtml(q.title) + '</a> <span class="text-sm text-ink-faint">· ' + usDate(dayFromIso(q.date)) + '</span></li>'; }).join('');
    }
    initViewer(p);
    syncStars();
  }

  function initViewer(p) {
    var tabs = $$('[data-sheet-tab]'), panel = $('#sheet-panel'), stage = $('[data-sheet-stage]'), info = $('[data-room-info]'), rooms = $('[data-room-list]'), title = $('[data-sheet-title]');
    if (!panel) return;
    var current = has(SHEETS, params.get('sheet')) ? params.get('sheet') : 'plan';
    var selected = -1;
    var plan = drawPlan(p);
    var totals = p.plan.rooms.filter(function (r) { return !r.outdoor; }).reduce(function (a, r) { return a + r.w * r.h; }, 0);
    rooms.innerHTML = p.plan.rooms.map(function (r, i) {
      return '<li><button type="button" data-room="' + i + '" aria-pressed="false" class="grid w-full grid-cols-[2rem_1fr_auto] items-baseline gap-2 border-b border-line py-2 text-left text-[15px] transition hover:bg-paper-2 aria-pressed:bg-blue-soft"><span class="font-label text-[10px] font-bold text-blue">' + (i + 1) + '</span><span>' + escapeHtml(r.name) + '</span><span class="text-sm text-ink-faint tabular-nums">' + (r.outdoor ? 'Outdoor' : sqft(r.w * r.h)) + '</span></button></li>';
    }).join('');
    $('[data-room-total]').textContent = sqft(totals) + ' net on this floor · ' + sqft(p.area) + ' total';
    function showRoom(i) {
      selected = i;
      $$('[data-room]').forEach(function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-room') === i ? 'true' : 'false'); });
      $$('[data-room-rect]', stage).forEach(function (r) { r.classList.toggle('is-on', +r.getAttribute('data-room-rect') === i); });
      if (i < 0) { info.innerHTML = '<p class="text-ink-faint">Choose a numbered room on the plan or in the list to see its size and notes.</p>'; return; }
      var r = p.plan.rooms[i];
      info.innerHTML = '<p class="sheet-no">Room ' + (i + 1) + '</p><h3 class="mt-1 text-2xl">' + escapeHtml(r.name) + '</h3>' +
        '<dl class="mt-3 grid grid-cols-2 gap-3 border-y border-line py-3"><div><dt class="label">Area</dt><dd class="mt-1 font-bold">' + (r.outdoor ? 'Outdoor, ' + sqft(r.w * r.h) : sqft(r.w * r.h)) + '</dd></div><div><dt class="label">Size</dt><dd class="mt-1 font-bold">' + feet(r.w) + ' × ' + feet(r.h) + '</dd></div></dl>' +
        '<p class="mt-3 text-[15px] leading-relaxed text-ink-soft">' + escapeHtml(r.note) + '</p>';
    }
    function render(focusTab) {
      tabs.forEach(function (t) {
        var on = t.getAttribute('data-sheet-tab') === current;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        if (on) { panel.setAttribute('aria-labelledby', t.id); if (focusTab) t.focus(); }
      });
      var sheet = SHEETS[current];
      var label = current === 'plan' ? p.plan.label : current === 'section' ? 'Building section' : p.elevation.label;
      title.textContent = sheet.no + ' · ' + label;
      var svg = current === 'plan' ? plan.svg : current === 'section' ? drawSection(p).svg : drawElevation(p).svg;
      var spots = current === 'plan' ? plan.spots.map(function (s) {
        var r = p.plan.rooms[s.i];
        return '<button type="button" data-room="' + s.i + '" aria-pressed="false" aria-label="Room ' + (s.i + 1) + ': ' + escapeHtml(r.name) + '" class="absolute grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-blue bg-card font-label text-[9px] font-bold text-blue shadow-sm transition hover:bg-blue hover:text-on-blue aria-pressed:bg-blue aria-pressed:text-on-blue sm:size-7" style="left:' + n1(s.x / VB_W * 100) + '%;top:' + n1(s.y / VB_H * 100) + '%">' + (s.i + 1) + '</button>';
      }).join('') : '';
      stage.innerHTML = svg + spots;
      $('[data-plan-side]').hidden = current !== 'plan';
      $('[data-other-side]').hidden = current === 'plan';
      if (current !== 'plan') {
        $('[data-other-text]').textContent = current === 'section'
          ? 'The building cut through ' + (p.section.spaces || []).map(function (s) { return s.name.toLowerCase(); }).join(' and ') + ', with floor levels on the right and a six-foot figure for scale.'
          : 'The ' + p.elevation.label.toLowerCase().replace(/ \(.*\)$/, '') + '. Circled tags match the materials schedule below.';
      }
      if (current === 'plan') showRoom(selected);
      setParams({ sheet: current === 'plan' ? null : current });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { current = t.getAttribute('data-sheet-tab'); render(false); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, n = null;
        if (k === 'ArrowRight') n = (i + 1) % tabs.length;
        else if (k === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
        else if (k === 'Home') n = 0;
        else if (k === 'End') n = tabs.length - 1;
        if (n === null) return;
        e.preventDefault();
        current = tabs[n].getAttribute('data-sheet-tab');
        render(true);
      });
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-room]');
      if (!b) return;
      var i = +b.getAttribute('data-room');
      if (i >= 0 && i < p.plan.rooms.length) {
        if (current !== 'plan') { current = 'plan'; render(false); }
        showRoom(selected === i ? -1 : i);
        if (selected === i) announce('Room ' + (i + 1) + ', ' + p.plan.rooms[i].name + ', ' + sqft(p.plan.rooms[i].w * p.plan.rooms[i].h));
      }
    });
    render(false);
  }

  /* ------------------------------------------------------------------
   * 10. Practice
   * ------------------------------------------------------------------ */
  // A drawn monogram for each person: initials in a drafting frame with a small motif of their own.
  var MOTIFS = [
    'M18 86 L60 58 L102 86', // gable
    'M22 92 V70 A38 38 0 0 1 98 70 V92', // arch
    'M30 92 V58 M90 92 V58 M24 56 H96', // lintel on posts
    'M20 92 H44 V80 H68 V68 H92 V56', // stair
    'M60 52 A22 22 0 1 1 59.9 52', // circle
    'M20 92 L60 52 L100 92 Z' // pediment
  ];
  function monogram(person, i) {
    return '<svg viewBox="0 0 120 120" class="dwg block h-auto w-full" role="img" aria-label="Monogram for ' + escapeHtml(person.name) + '">' +
      '<rect x="6" y="6" width="108" height="108" class="paper" stroke="currentColor" stroke-width="1"/>' +
      '<path d="M6 60 H114 M60 6 V114" class="hair" stroke-dasharray="2 3"/>' +
      '<circle cx="60" cy="60" r="44" class="hair"/>' +
      '<path d="' + MOTIFS[i % MOTIFS.length] + '" class="accent" fill="none"/>' +
      '<text x="60" y="58" text-anchor="middle" style="font-family:var(--font-display);font-size:34px;letter-spacing:.04em;fill:var(--color-ink);text-transform:none">' + escapeHtml(person.initials) + '</text>' +
      '<text x="12" y="108" class="t-area">Since ' + person.since + '</text></svg>';
  }
  function initPractice() {
    var princ = $('[data-principals]'), team = $('[data-team]');
    if (princ) {
      princ.innerHTML = D.PEOPLE.filter(function (p) { return p.group === 'principal'; }).map(function (p) {
        var i = D.PEOPLE.indexOf(p);
        return '<li class="sheet grid gap-0 sm:grid-cols-[13rem_1fr]"><div class="border-b border-ink p-3 sm:border-r sm:border-b-0">' + monogram(p, i) + '</div><div class="p-5"><p class="sheet-no">' + escapeHtml(p.role) + '</p><h3 class="mt-2 text-2xl">' + escapeHtml(p.name) + '</h3><p class="mt-3 leading-relaxed text-ink-soft">' + escapeHtml(p.bio) + '</p><p class="mt-3 text-sm text-ink-faint">' + escapeHtml(p.fact) + '</p></div></li>';
      }).join('');
    }
    if (team) {
      team.innerHTML = D.PEOPLE.filter(function (p) { return p.group === 'team'; }).map(function (p) {
        var i = D.PEOPLE.indexOf(p);
        return '<li class="sheet flex flex-col"><div class="border-b border-ink p-3">' + monogram(p, i) + '</div><div class="p-4"><h3 class="text-xl">' + escapeHtml(p.name) + '</h3><p class="label mt-1">' + escapeHtml(p.role) + '</p><p class="mt-3 text-[15px] leading-relaxed text-ink-soft">' + escapeHtml(p.bio) + '</p></div></li>';
      }).join('');
    }
    var aw = $('[data-awards]');
    if (aw) aw.innerHTML = D.AWARDS.map(awardRow).join('');
    var pubs = $('[data-publications]');
    if (pubs) pubs.innerHTML = D.PUBLICATIONS.map(function (pb) {
      var p = PROJECT_BY_SLUG[pb.project];
      return '<li class="grid grid-cols-[6.5rem_1fr] gap-3 border-b border-line py-3.5 sm:grid-cols-[8rem_1fr]"><span class="label pt-1">' + usDate(dayFromIso(pb.date)) + '</span><span><span class="block font-display text-lg">“' + escapeHtml(pb.title) + '”</span><span class="text-[15px] text-ink-soft"><cite class="not-italic">' + escapeHtml(pb.outlet) + '</cite>, on <a class="link" href="project.html?p=' + p.slug + '">' + escapeHtml(p.name) + '</a></span></span></li>';
    }).join('');
  }

  /* ------------------------------------------------------------------
   * 11. Process
   * ------------------------------------------------------------------ */
  function phaseWeeks(type) { return D.PHASES.map(function (ph) { return ph.weeks[type]; }); }
  function weeksToMonths(w) { return Math.round(w * 7 / 30.4375); }
  function initProcess() {
    var host = $('[data-phase-list]');
    if (!host) return;
    var type = has(D.BRIEF.types, params.get('type')) ? params.get('type') : 'house';
    host.innerHTML = D.PHASES.map(function (ph, i) {
      return '<li class="sheet reveal grid lg:grid-cols-[14rem_1fr]" id="' + ph.id + '">' +
        '<div class="flex flex-col justify-between gap-4 border-b border-ink p-5 lg:border-r lg:border-b-0"><div><p class="sheet-no">' + ph.sheet + ' · Phase ' + (i + 1) + '</p><h3 class="mt-2 text-2xl">' + escapeHtml(ph.name) + '</h3></div>' +
        '<p><span class="block font-display text-4xl text-blue" data-phase-weeks="' + i + '"></span><span class="label">Typical weeks</span></p></div>' +
        '<div class="grid gap-5 p-5 md:grid-cols-2"><div><p class="label-strong">What we do</p><p class="mt-2 leading-relaxed text-ink-soft">' + escapeHtml(ph.studio) + '</p></div><div><p class="label-strong">What you do</p><p class="mt-2 leading-relaxed text-ink-soft">' + escapeHtml(ph.client) + '</p></div>' +
        '<p class="border-t border-line pt-3 text-[15px] md:col-span-2"><span class="label">You come away with</span><br>' + escapeHtml(ph.out) + '</p></div></li>';
    }).join('');
    var chart = $('[data-phase-chart]');
    function render(fromUser) {
      var w = phaseWeeks(type), total = w.reduce(function (a, b) { return a + b; }, 0), design = total - w[w.length - 1];
      $$('[data-phase-weeks]').forEach(function (el) { el.textContent = String(w[+el.getAttribute('data-phase-weeks')]); });
      $$('[data-process-type]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-process-type') === type ? 'true' : 'false'); });
      $('[data-total-weeks]').textContent = plural(total, 'week');
      $('[data-total-months]').textContent = 'about ' + plural(weeksToMonths(total), 'month');
      $('[data-design-weeks]').textContent = plural(design, 'week');
      var acc = 0;
      chart.innerHTML = w.map(function (wk, i) {
        var left = acc / total * 100, width = wk / total * 100; acc += wk;
        return '<li class="relative grid grid-cols-[9.5rem_1fr] items-center gap-3 py-2.5 text-sm sm:grid-cols-[15rem_1fr]"><span class="truncate">' + escapeHtml(D.PHASES[i].name) + '</span><span class="relative h-5 border-x border-line"><span class="absolute inset-y-0 ' + (i === w.length - 1 ? 'bg-blue' : 'bg-ink') + '" style="left:' + n1(left) + '%;width:' + n1(width) + '%"></span><span class="sr-only">' + plural(wk, 'week') + '</span></span></li>';
      }).join('');
      if (fromUser) { setParams({ type: type === 'house' ? null : type }); announce(D.BRIEF.types[type].label + ': ' + plural(total, 'week') + ' in all.'); }
    }
    $$('[data-process-type]').forEach(function (b) { b.addEventListener('click', function () { type = b.getAttribute('data-process-type'); render(true); }); });
    render(false);
    var faq = $('[data-faq]');
    if (faq) faq.innerHTML = D.FAQS.map(function (f) {
      return '<details class="group border-b border-ink py-1"><summary class="flex min-h-12 items-center justify-between gap-4 py-2 font-display text-lg">' + escapeHtml(f.q) + '<span class="font-label text-blue transition group-open:rotate-45" aria-hidden="true">+</span></summary><p class="pb-4 leading-relaxed text-ink-soft">' + escapeHtml(f.a) + '</p></details>';
    }).join('');
  }

  /* ------------------------------------------------------------------
   * 12. Brief builder and first meeting request
   * ------------------------------------------------------------------ */
  var BRIEF_STEPS = ['type', 'site', 'size', 'budget', 'season', 'priorities'];

  // Everything the result shows, worked out from the answers and today. Exported for review as window.lintelBrief.
  function computeBrief(a) {
    var B = D.BRIEF;
    var t = B.types[a.type], size = B.sizes[a.size], budget = B.budgets[a.budget], site = B.sites[a.site];
    var start = designStart(a.type);
    var day = start;
    var phases = D.PHASES.map(function (ph, i) {
      var w = Math.round(ph.weeks[a.type] * size.factor) + (i === 0 ? site.extraWeeks : 0);
      var p = { id: ph.id, name: ph.name, weeks: w, start: day, end: day + 7 * w - 1 };
      day += 7 * w;
      return p;
    });
    var finish = phases[phases.length - 1].end;
    var seasons = seasonOptions(), chosen = null;
    seasons.forEach(function (s) { if (s.id === a.season) chosen = s; });
    var realistic = seasonOf(finish);
    var cost = B.costPerSqFt[a.type];
    var low = roundTo(size.mid * cost[0], 5000), high = roundTo(size.mid * cost[1], 5000);
    var budgetFit = budget.mid < low ? 'tight' : budget.mid > high ? 'room' : 'aligned';
    var queue = D.CAPACITY.queueWeeks[a.type] || 0;
    var s = [a.type, a.site, a.size, a.budget, a.season, (a.priorities || []).join('+')].join('|'), h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9000;
    var p2 = function (n) { return (n < 10 ? '0' : '') + n; };
    var ref = 'LT-' + String(NOW_PARTS.y).slice(2) + p2(NOW_PARTS.m) + '-' + (1000 + h);
    return {
      type: t, start: start, phases: phases, finish: finish, chosen: chosen, realistic: realistic,
      fits: chosen ? finish <= chosen.end : false,
      low: low, high: high, budgetFit: budgetFit, queue: queue, ref: ref,
      totalWeeks: phases.reduce(function (x, q) { return x + q.weeks; }, 0)
    };
  }

  function readBrief() {
    var v = readJSON(KEYS.brief);
    var a = { step: 0, type: null, site: null, size: null, budget: null, season: null, priorities: [] };
    if (!v || typeof v !== 'object' || v.v !== 1) return a;
    var B = D.BRIEF;
    if (has(B.types, v.type)) a.type = v.type;
    if (has(B.sites, v.site)) a.site = v.site;
    if (has(B.sizes, v.size)) a.size = v.size;
    if (has(B.budgets, v.budget)) a.budget = v.budget;
    // A saved season that has rolled out of the list is dropped, so the brief never offers a past season.
    if (typeof v.season === 'string' && seasonOptions().some(function (s) { return s.id === v.season; })) a.season = v.season;
    if (Array.isArray(v.priorities)) v.priorities.forEach(function (p) { if (has(B.priorities, p) && a.priorities.indexOf(p) === -1 && a.priorities.length < B.maxPriorities) a.priorities.push(p); });
    // Kept in the order of BRIEF.priorities, as the checkboxes are, so the reference and the list never depend on how they were saved.
    a.priorities = Object.keys(B.priorities).filter(function (k) { return a.priorities.indexOf(k) !== -1; });
    var step = typeof v.step === 'number' && v.step >= 0 && v.step <= BRIEF_STEPS.length ? Math.floor(v.step) : 0;
    // Never land past a question that has no answer.
    for (var i = 0; i < Math.min(step, BRIEF_STEPS.length - 1); i++) { if (!a[BRIEF_STEPS[i]]) { step = i; break; } }
    a.step = step;
    return a;
  }

  function initBrief() {
    var form = $('#brief-form');
    if (!form) return;
    var B = D.BRIEF;
    var a = readBrief();
    var seasons = seasonOptions();
    function choiceHtml(name, id, label, hint, type) {
      return '<label class="choice"><input type="' + (type || 'radio') + '" name="' + name + '" value="' + id + '"><span><span class="block font-bold">' + escapeHtml(label) + '</span>' + (hint ? '<span class="block text-sm text-ink-faint">' + escapeHtml(hint) + '</span>' : '') + '</span></label>';
    }
    $('[data-options="type"]').innerHTML = Object.keys(B.types).map(function (k) { return choiceHtml('type', k, B.types[k].label, B.types[k].hint); }).join('');
    $('[data-options="site"]').innerHTML = Object.keys(B.sites).map(function (k) { return choiceHtml('site', k, B.sites[k].label, B.sites[k].extraWeeks ? 'Adds about ' + plural(B.sites[k].extraWeeks, 'week') + ' to pre-design' : ''); }).join('');
    $('[data-options="size"]').innerHTML = Object.keys(B.sizes).map(function (k) { return choiceHtml('size', k, B.sizes[k].label, ''); }).join('');
    $('[data-options="budget"]').innerHTML = Object.keys(B.budgets).map(function (k) { return choiceHtml('budget', k, B.budgets[k].label, ''); }).join('');
    $('[data-options="season"]').innerHTML = seasons.map(function (s) { return choiceHtml('season', s.id, s.label, monthRange(s.start, s.end)); }).join('');
    $('[data-options="priorities"]').innerHTML = Object.keys(B.priorities).map(function (k) { return choiceHtml('priorities', k, B.priorities[k].label, '', 'checkbox'); }).join('');

    var steps = $$('[data-step]', form), back = $('[data-brief-back]'), next = $('[data-brief-next]'), progress = $('[data-brief-progress]'), bar = $('[data-brief-bar]');
    var result = $('[data-brief-result]'), builder = $('[data-brief-builder]');
    function save() {
      writeJSON(KEYS.brief, { v: 1, step: a.step, type: a.type, site: a.site, size: a.size, budget: a.budget, season: a.season, priorities: a.priorities });
    }
    function syncInputs() {
      BRIEF_STEPS.forEach(function (name) {
        $$('input[name="' + name + '"]', form).forEach(function (inp) {
          inp.checked = name === 'priorities' ? a.priorities.indexOf(inp.value) !== -1 : a[name] === inp.value;
        });
      });
      limitPriorities();
    }
    function limitPriorities() {
      var full = a.priorities.length >= B.maxPriorities;
      $$('input[name="priorities"]', form).forEach(function (inp) { inp.disabled = full && !inp.checked; });
      $('[data-priority-count]').textContent = a.priorities.length + ' of ' + B.maxPriorities + ' chosen';
    }
    function showError(i, on) {
      var err = $('[data-step-error="' + i + '"]');
      if (err) err.hidden = !on;
    }
    function render(focus) {
      var done = a.step >= BRIEF_STEPS.length;
      builder.hidden = done;
      result.hidden = !done;
      if (done) { renderResult(); if (focus) $('#brief-result-title').focus(); return; }
      steps.forEach(function (s) { s.hidden = +s.getAttribute('data-step') !== a.step; });
      back.hidden = a.step === 0;
      next.textContent = a.step === BRIEF_STEPS.length - 1 ? 'See my timeline' : 'Next';
      progress.textContent = 'Step ' + (a.step + 1) + ' of ' + BRIEF_STEPS.length;
      bar.style.width = ((a.step + 1) / BRIEF_STEPS.length * 100) + '%';
      $$('[data-brief-dot]').forEach(function (d) { var i = +d.getAttribute('data-brief-dot'); d.className = 'h-1 flex-1 ' + (i <= a.step ? 'bg-blue' : 'bg-line'); });
      if (focus) { var lg = $('[data-step="' + a.step + '"] legend', form); if (lg) lg.focus(); }
    }
    form.addEventListener('change', function (e) {
      var t = e.target;
      if (!t || !t.name) return;
      if (t.name === 'priorities') {
        a.priorities = $$('input[name="priorities"]:checked', form).map(function (i) { return i.value; }).filter(function (v) { return has(B.priorities, v); }).slice(0, B.maxPriorities);
        limitPriorities();
      } else if (BRIEF_STEPS.indexOf(t.name) !== -1) {
        a[t.name] = t.value;
        showError(a.step, false);
      }
      save();
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = BRIEF_STEPS[a.step];
      if (name !== 'priorities' && !a[name]) { showError(a.step, true); var first = $('[data-step="' + a.step + '"] input', form); if (first) first.focus(); return; }
      a.step += 1;
      save();
      render(true);
    });
    back.addEventListener('click', function () { if (a.step > 0) { a.step -= 1; save(); render(true); } });
    $$('[data-brief-restart]').forEach(function (b) {
      b.addEventListener('click', function () {
        a = { step: 0, type: null, site: null, size: null, budget: null, season: null, priorities: [] };
        safeStorage.removeItem(KEYS.brief);
        syncInputs();
        resetConsult();
        render(true);
        announce('Brief cleared. Starting over.');
      });
    });
    $$('[data-brief-edit]').forEach(function (b) {
      b.addEventListener('click', function () { a.step = 0; save(); render(true); });
    });

    function renderResult() {
      var r = computeBrief(a);
      window.lintelBrief = r;
      $('[data-r-ref]').textContent = r.ref;
      $('[data-r-type]').textContent = r.type.label;
      $('[data-r-summary]').textContent = B.sites[a.site].label + ' · ' + B.sizes[a.size].label + ' · Budget: ' + B.budgets[a.budget].label;
      $('[data-r-start]').textContent = longDay(r.start) + ', ' + ymdOf(r.start).y;
      $('[data-r-finish]').textContent = monthYear(r.finish);
      $('[data-r-weeks]').textContent = plural(r.totalWeeks, 'week') + ', about ' + plural(weeksToMonths(r.totalWeeks), 'month');
      var max = r.totalWeeks;
      var acc = 0;
      $('[data-r-phases]').innerHTML = r.phases.map(function (ph, i) {
        var left = acc / max * 100, width = ph.weeks / max * 100; acc += ph.weeks;
        return '<li class="grid gap-1 border-b border-line py-3 sm:grid-cols-[13rem_9rem_1fr] sm:items-center sm:gap-4"><span><span class="sheet-no mr-2">' + (i + 1) + '</span>' + escapeHtml(ph.name) + '</span><span class="text-sm tabular-nums text-ink-soft" data-r-range="' + i + '">' + monthRange(ph.start, ph.end) + '</span>' +
          '<span class="relative block h-4 border-x border-line" aria-hidden="true"><span class="absolute inset-y-0 ' + (i === r.phases.length - 1 ? 'bg-blue' : 'bg-ink') + '" style="left:' + n1(left) + '%;width:' + n1(width) + '%"></span></span><span class="sr-only">' + plural(ph.weeks, 'week') + '</span></li>';
      }).join('');
      var moveIn = $('[data-r-movein]');
      if (r.fits) moveIn.innerHTML = '<span class="font-bold text-blue">On track.</span> A realistic finish is ' + monthYear(r.finish) + ', in time for ' + escapeHtml(r.chosen.label.toLowerCase()) + '.';
      else moveIn.innerHTML = '<span class="font-bold">Later than hoped.</span> ' + (r.chosen ? escapeHtml(r.chosen.label) + ' is earlier than a realistic finish of ' + monthYear(r.finish) + '. ' : '') + 'Plan on moving in during ' + escapeHtml(r.realistic.label.toLowerCase()) + ', or talk to us about a smaller first phase.';
      var bud = $('[data-r-budget]');
      var range = money(r.low) + ' to ' + money(r.high);
      bud.innerHTML = r.budgetFit === 'aligned' ? '<span class="font-bold text-blue">In range.</span> Projects like this in northeast Iowa usually cost ' + range + ' to build.'
        : r.budgetFit === 'tight' ? '<span class="font-bold">Tight.</span> Projects like this usually cost ' + range + ' to build. We would start pre-design by testing a smaller program.'
          : '<span class="font-bold text-blue">Room to spare.</span> Projects like this usually cost ' + range + ' to build, so your budget leaves room for the priorities below.';
      var cap = $('[data-r-capacity]');
      cap.innerHTML = r.queue === 0 ? '<span class="font-bold text-blue">We have room.</span> We can start pre-design the week of ' + longDay(r.start) + '. ' + escapeHtml(D.CAPACITY.note)
        : '<span class="font-bold">A short wait.</span> Our civic work is booked for the next ' + plural(r.queue, 'week') + ', so the earliest start is the week of ' + longDay(r.start) + '. ' + escapeHtml(D.CAPACITY.note);
      $('[data-r-priorities]').innerHTML = a.priorities.length ? a.priorities.map(function (k) { return '<li class="border-b border-line py-3"><span class="font-bold">' + escapeHtml(B.priorities[k].label) + '.</span> <span class="text-ink-soft">' + escapeHtml(B.priorities[k].note) + '</span></li>'; }).join('')
        : '<li class="py-3 text-ink-faint">No priorities chosen. We will ask about them at the first meeting.</li>';
      renderSlots();
    }

    /* First meeting request */
    var consult = $('#consult-form'), success = $('[data-consult-success]');
    function renderSlots() {
      var slots = meetingSlots();
      var host = $('[data-slots]');
      var current = (consult.querySelector('input[name="slot"]:checked') || {}).value;
      host.innerHTML = slots.map(function (s) {
        return '<label class="choice py-3"><input type="radio" name="slot" value="' + s.id + '"' + (s.id === current ? ' checked' : '') + '><span><span class="block font-bold">' + shortDay(s.day) + '</span><span class="block text-sm text-ink-faint">' + clock(s.mins) + ' Central</span></span></label>';
      }).join('');
    }
    function resetConsult() {
      consult.reset();
      consult.hidden = false;
      success.hidden = true;
      $$('[data-error]', consult).forEach(function (e) { e.hidden = true; });
      $$('[aria-invalid]', consult).forEach(function (f) { f.removeAttribute('aria-invalid'); });
    }
    function setErr(name, msg) {
      var err = $('[data-error="' + name + '"]', consult), field = consult.elements[name];
      if (err) { err.textContent = msg || ''; err.hidden = !msg; }
      if (field && field.setAttribute) { if (msg) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid'); }
      return !msg;
    }
    consult.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = consult.elements;
      var slot = (consult.querySelector('input[name="slot"]:checked') || {}).value;
      var mode = (consult.querySelector('input[name="mode"]:checked') || {}).value;
      var ok = true, firstBad = null;
      function check(name, msg) { if (!setErr(name, msg)) { ok = false; if (!firstBad) firstBad = name; } }
      check('slot', slot ? '' : 'Choose a time for the first meeting.');
      check('mode', mode && has(D.CONSULT.modes, mode) ? '' : 'Choose where to meet.');
      check('name', f.name.value.trim().length >= 2 ? '' : 'Enter your name.');
      check('email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim()) ? '' : 'Enter an email address like you@example.com.');
      check('phone', !f.phone.value.trim() || f.phone.value.replace(/\D/g, '').length >= 10 ? '' : 'Enter a 10-digit phone number, or leave it blank.');
      if (!ok) {
        var target = firstBad === 'slot' || firstBad === 'mode' ? consult.querySelector('input[name="' + firstBad + '"]') : f[firstBad];
        if (target) target.focus();
        return;
      }
      var s = null;
      meetingSlots().forEach(function (x) { if (x.id === slot) s = x; });
      if (!s) { setErr('slot', 'That time has passed. Choose another.'); renderSlots(); return; }
      var r = computeBrief(a);
      /* To connect a real form service (Formspree, Basin, your own endpoint), send the brief and this request with
         fetch(), and show the success panel only when it answers OK:
           fetch('https://formspree.io/f/your-id', { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(consult) })
             .then(function (res) { if (res.ok) showSuccess(); else showError(); });
         The brief answers are in KEYS.brief; add them to the FormData as hidden fields. */
      $('[data-c-name]').textContent = firstName(f.name.value);
      $('[data-c-when]').textContent = longDay(s.day) + ' at ' + clock(s.mins) + ' Central';
      $('[data-c-mode]').textContent = D.CONSULT.modes[mode].charAt(0).toLowerCase() + D.CONSULT.modes[mode].slice(1);
      $('[data-c-ref]').textContent = r.ref;
      $('[data-c-reply]').textContent = shortDay(addWorkdays(TODAY, 1));
      consult.hidden = true;
      success.hidden = false;
      $('#consult-success-title').focus();
    });
    $$('[data-consult-again]').forEach(function (b) { b.addEventListener('click', function () { resetConsult(); renderSlots(); }); });

    syncInputs();
    render(false);
    afterRestore(function () { syncInputs(); if (!result.hidden) renderSlots(); });
  }

  /* ------------------------------------------------------------------
   * 13. Journal
   * ------------------------------------------------------------------ */
  function sortedPosts() { return D.POSTS.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }); }
  // Art for a post: the project's axonometric when it has one, otherwise a small drawing for its subject.
  function postArt(post) {
    if (post.project && has(PROJECT_BY_SLUG, post.project)) return drawAxon(PROJECT_BY_SLUG[post.project], { h: 340 });
    var s = '<svg viewBox="0 0 600 340" class="dwg block h-auto w-full" role="img" aria-label="Drawing for ' + escapeHtml(post.title) + '">';
    if (post.tag === 'Practice') { // a wall section, footing to roof
      s += '<rect x="250" y="40" width="40" height="250" class="paper" stroke="currentColor" stroke-width="1.6"/><rect x="262" y="40" width="16" height="250" fill="var(--color-paper-2)"/>';
      for (var i = 0; i < 25; i++) s += '<path d="M262 ' + (46 + i * 10) + ' q4 -5 8 0 t8 0" class="hair"/>';
      s += '<path d="M200 40 L360 20 L360 30 L200 50 Z" class="cut-light"/><rect x="220" y="290" width="100" height="24" class="cut"/><line x1="120" y1="290" x2="480" y2="290" class="wall"/>';
      s += '<line x1="300" y1="120" x2="420" y2="100" class="accent"/><text x="424" y="103" class="t-dim">Vapor control layer</text><line x1="290" y1="200" x2="420" y2="190" class="accent"/><text x="424" y="193" class="t-dim">Rainscreen gap</text><line x1="230" y1="302" x2="120" y2="320" class="accent"/><text x="40" y="324" class="t-dim">Footing</text>';
    } else if (post.tag === 'Process') { // a phase diagram
      var w = [4, 6, 8, 10, 4], x = 60;
      w.forEach(function (n, k) { s += '<rect x="' + x + '" y="' + (80 + k * 40) + '" width="' + (n * 14) + '" height="22" class="' + (k === 0 ? 'accent-fill' : 'paper') + '" stroke="currentColor" stroke-width="1"/><text x="' + (x + n * 14 + 8) + '" y="' + (95 + k * 40) + '" class="t-dim">' + D.PHASES[k].name + '</text>'; x += n * 14; });
    } else { // a site plan with contours and a north arrow
      for (var c = 0; c < 7; c++) s += '<path d="M20 ' + (60 + c * 38) + ' C150 ' + (20 + c * 40) + ' 300 ' + (110 + c * 34) + ' 580 ' + (50 + c * 40) + '" class="hair"/>';
      s += '<rect x="250" y="140" width="110" height="60" class="paper" stroke="currentColor" stroke-width="1.6"/><path d="M380 120 q40 30 90 10 q30 -10 60 20" class="accent" stroke-dasharray="4 3"/><text x="440" y="118" class="t-dim">Drift line</text>';
      s += northArrow(540, 50, 20);
    }
    return s + '</svg>';
  }
  function postCard(post) {
    var author = PEOPLE_BY_ID[post.author];
    return '<li class="sheet group relative flex flex-col"><div class="drafting border-b border-line px-2 pt-2">' + postArt(post) + '</div><div class="flex flex-1 flex-col p-5"><p class="flex flex-wrap items-center gap-2"><span class="chip chip-blue">' + escapeHtml(post.tag) + '</span><time class="label" datetime="' + post.date + '">' + usDate(dayFromIso(post.date)) + '</time></p>' +
      '<h3 class="mt-3 text-[1.4rem] leading-tight"><a href="journal.html?post=' + post.slug + '" class="after:absolute after:inset-0 hover:text-blue">' + escapeHtml(post.title) + '</a></h3><p class="mt-2 text-[15px] leading-relaxed text-ink-soft">' + escapeHtml(post.dek) + '</p><p class="mt-auto pt-4 text-sm text-ink-faint">' + escapeHtml(author ? author.name : '') + '</p></div></li>';
  }
  function initJournal() {
    var list = $('[data-post-list]'), view = $('[data-post-view]'), index = $('[data-post-index]');
    if (!list) return;
    var posts = sortedPosts();
    var tags = ['All'];
    posts.forEach(function (p) { if (tags.indexOf(p.tag) === -1) tags.push(p.tag); });
    var tag = 'All';
    var raw = params.get('post');
    var post = null;
    posts.forEach(function (p) { if (p.slug === raw) post = p; });
    if (raw === null) { view.remove(); }
    else {
      index.remove();
      view.hidden = false;
      if (!post) {
        $('[data-post-missing]').hidden = false;
        $('[data-post-article]').remove();
        document.title = 'Post not found · Lintel journal';
        return;
      }
      $('[data-post-missing]').remove();
      var author = PEOPLE_BY_ID[post.author];
      document.title = post.title + ' · Lintel journal';
      $('[data-post-title]').textContent = post.title;
      $('[data-post-dek]').textContent = post.dek;
      $('[data-post-meta]').innerHTML = '<span class="chip chip-blue">' + escapeHtml(post.tag) + '</span><time class="label" datetime="' + post.date + '">' + usDate(dayFromIso(post.date)) + '</time><span class="label">' + escapeHtml(author ? author.name + ', ' + author.role : '') + '</span>';
      $('[data-post-art]').innerHTML = postArt(post);
      $('[data-post-body]').innerHTML = post.body.map(function (t) { return '<p>' + escapeHtml(t) + '</p>'; }).join('');
      var proj = $('[data-post-project]');
      if (post.project && has(PROJECT_BY_SLUG, post.project)) { proj.hidden = false; proj.innerHTML = 'Project: <a class="link" href="project.html?p=' + post.project + '">' + escapeHtml(PROJECT_BY_SLUG[post.project].name) + '</a>'; }
      var i = posts.indexOf(post), newer = posts[i - 1], older = posts[i + 1];
      $('[data-post-nav]').innerHTML = (older ? '<a class="sheet block p-4 hover:border-blue" href="journal.html?post=' + older.slug + '"><span class="label">Older</span><span class="mt-1 block font-display text-lg">' + escapeHtml(older.title) + '</span></a>' : '<span></span>') +
        (newer ? '<a class="sheet block p-4 text-right hover:border-blue" href="journal.html?post=' + newer.slug + '"><span class="label">Newer</span><span class="mt-1 block font-display text-lg">' + escapeHtml(newer.title) + '</span></a>' : '');
      return;
    }
    var tagHost = $('[data-post-tags]');
    tagHost.innerHTML = tags.map(function (t) { return '<button type="button" class="toggle" data-post-tag="' + escapeHtml(t) + '" aria-pressed="' + (t === 'All' ? 'true' : 'false') + '">' + escapeHtml(t) + '</button>'; }).join('');
    function render() {
      var shown = posts.filter(function (p) { return tag === 'All' || p.tag === tag; });
      list.innerHTML = shown.map(postCard).join('');
      $$('[data-post-tag]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-post-tag') === tag ? 'true' : 'false'); });
      $('[data-post-count]').textContent = plural(shown.length, 'note');
    }
    tagHost.addEventListener('click', function (e) {
      var b = e.target.closest('[data-post-tag]');
      if (!b) return;
      tag = b.getAttribute('data-post-tag');
      render();
      announce('Showing ' + $('[data-post-count]').textContent);
    });
    render();
  }

  /* ------------------------------------------------------------------
   * 14. Contact
   * ------------------------------------------------------------------ */
  function hoursFor(day) {
    if (holidayName(day)) return null;
    var w = weekdayOf(day), out = null;
    D.STUDIO.hours.forEach(function (h) { if (h.days.indexOf(w) !== -1) out = { open: hm(h.open), close: hm(h.close) }; });
    return out;
  }
  function openStatus() {
    var today = hoursFor(TODAY);
    if (today && NOW_MINUTES >= today.open && NOW_MINUTES < today.close) return { open: true, text: 'Open now, until ' + clock(today.close) + ' Central' };
    var day = TODAY, h = today;
    if (!(h && NOW_MINUTES < h.open)) { day += 1; h = hoursFor(day); while (!h) { day += 1; h = hoursFor(day); } }
    var when = day === TODAY ? 'today' : day === TODAY + 1 ? 'tomorrow' : WEEKDAYS[weekdayOf(day)];
    var why = holidayName(TODAY) ? 'Closed today for ' + holidayName(TODAY) : 'Closed now';
    return { open: false, text: why + '. Opens ' + when + ' at ' + clock(h.open) + ' Central' };
  }
  function initHours() {
    $$('[data-open-status]').forEach(function (el) {
      var s = openStatus();
      el.textContent = s.text;
      var dot = el.previousElementSibling;
      if (dot && dot.hasAttribute('data-open-dot')) dot.className = 'dot ' + (s.open ? 'bg-blue' : 'bg-line-strong');
    });
    $$('[data-next-holiday]').forEach(function (el) {
      var h = nextHoliday(TODAY);
      if (h) el.textContent = 'Closed ' + longDay(h.day) + ' for ' + h.name + '.';
    });
    $$('[data-reply-by]').forEach(function (el) { el.textContent = shortDay(addWorkdays(TODAY, 2)); });
  }
  function initContact() {
    var form = $('#contact-form');
    if (!form) return;
    var success = $('[data-contact-success]');
    function setErr(name, msg) {
      var err = $('[data-error="' + name + '"]', form), field = form.elements[name];
      if (err) { err.textContent = msg || ''; err.hidden = !msg; }
      if (field) { if (msg) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid'); }
      return !msg;
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements, bad = null;
      function check(name, msg) { if (!setErr(name, msg) && !bad) bad = name; }
      check('name', f.name.value.trim().length >= 2 ? '' : 'Enter your name.');
      check('email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim()) ? '' : 'Enter an email address like you@example.com.');
      check('phone', !f.phone.value.trim() || f.phone.value.replace(/\D/g, '').length >= 10 ? '' : 'Enter a 10-digit phone number, or leave it blank.');
      check('topic', f.topic.value ? '' : 'Choose what your message is about.');
      check('message', f.message.value.trim().length >= 20 ? '' : 'Tell us a little more: at least 20 characters.');
      if (bad) { f[bad].focus(); return; }
      /* Connect a real endpoint here (for example Formspree) and show the success panel only when it answers OK:
           fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) })
             .then(function (res) { if (res.ok) showSuccess(); });
         Until then the form only shows the success panel and sends nothing. */
      var s = 0, str = f.email.value.trim().toLowerCase();
      for (var i = 0; i < str.length; i++) s = (s * 31 + str.charCodeAt(i)) % 9000;
      $('[data-contact-name]').textContent = firstName(f.name.value);
      $('[data-contact-ref]').textContent = 'LT-M' + (1000 + s);
      form.hidden = true;
      success.hidden = false;
      $('#contact-success-title').focus();
    });
    $$('[data-contact-again]').forEach(function (b) { b.addEventListener('click', function () { form.reset(); form.hidden = false; success.hidden = true; form.elements.name.focus(); }); });
    // A topic can be preset with ?topic=project|existing|press|careers|other
    var topic = params.get('topic');
    if (topic && /^[a-z]+$/.test(topic) && $('option[value="' + topic + '"]', form)) form.elements.topic.value = topic;
  }

  /* ------------------------------------------------------------------
   * 15. Boot
   * ------------------------------------------------------------------ */
  initTheme();
  initMenu();
  initHeader();
  initLiveDates();
  initHome();
  initProjects();
  initProject();
  initPractice();
  initProcess();
  initBrief();
  initJournal();
  initHours();
  initContact();
  syncStars();
  initReveal();
})();
