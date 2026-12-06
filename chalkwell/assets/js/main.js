/* Chalkwell — site script
 * Vanilla JavaScript, no dependencies. Content and settings live in assets/js/data.js (window.CHALKWELL).
 * Sections:
 *  1. Settings that aren't content (storage keys, demo-date switch)
 *  2. Helpers (formatting, safe storage, URL parameters, announcements)
 *  3. Time: Eastern "today", federal holidays, business days
 *  4. Menu, header, scroll reveal, copyright year and date fills
 *  5. Drawn art: teacher portraits and course covers
 *  6. Course builder preview (index.html)
 *  7. Cohort calendar (index.html, courses.html)
 *  8. Revenue calculator (product.html)
 *  9. Pricing: billing switch and plan estimator (pricing.html)
 * 10. Teacher stories filter (teachers.html)
 * 11. Course showcase: filters, search and details (courses.html)
 * 12. Guides filter and newsletter form (guides.html)
 * 13. Support hours note (company.html, start.html)
 * 14. Form helper
 * 15. Start teaching: walkthrough slot picker and form (start.html)
 * 16. Boot
 */
(function () {
  'use strict';

  var D = window.CHALKWELL;
  if (!D) return;

  /* ------------------------------------------------------------------
   * 1. Settings
   * ------------------------------------------------------------------ */
  // localStorage keys. Values are validated when read (see DOCS.md, "Saved data").
  var KEYS = {
    outline: 'chalkwell:outline', // { title, drip, every, modules: [{ title, lessons: [{ title, min }] }] } from the home course builder
    pricing: 'chalkwell:pricing'  // { billing, courses, students, teachers } from the pricing estimator
  };

  // Demo dates. Everything a visitor reads as "upcoming" is worked out from today in Eastern time: the drip calendar,
  // cohort start dates, walkthrough slots, the trial end date, the newsletter date and the support hours note.
  // A preview parameter ?now=YYYY-MM-DDTHH:MM (Eastern) pretends it is another moment, for reviews and screenshots.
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
  function num(n) {
    var parts = String(n).split('.');
    return groupThousands(parts[0]) + (parts[1] ? '.' + parts[1] : '');
  }
  function plural(n, one, many) { return num(n) + ' ' + (n === 1 ? one : (many || one + 's')); }
  function money(n) {
    var r = Math.round(n);
    return (r < 0 ? '−$' : '$') + groupThousands(String(Math.abs(r)));
  }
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
  // A reference like "CW-4821" (four digits, never starting with 0).
  function refCode(prefix) { return prefix + '-' + (1000 + Math.floor(Math.random() * 9000)); }
  // "2 h 26 min", "47 min", "3 h".
  function runtime(min) {
    var h = Math.floor(min / 60), m = min % 60;
    if (!h) return m + ' min';
    return h + ' h' + (m ? ' ' + m + ' min' : '');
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
    if (raw === null || !/^\d{1,7}$/.test(raw)) return null;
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
  var ZONE = D.COMPANY.timeZone;
  var partsCache = {};
  function zoneParts(date, zone) {
    var fmt = partsCache[zone];
    if (fmt === undefined) {
      try {
        fmt = new Intl.DateTimeFormat('en-US', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
      } catch (e) { fmt = null; }
      partsCache[zone] = fmt;
    }
    if (!fmt) return { y: date.getFullYear(), m: date.getMonth() + 1, d: date.getDate(), hh: date.getHours(), mm: date.getMinutes() };
    var out = {};
    fmt.formatToParts(date).forEach(function (p) { out[p.type] = p.value; });
    return { y: +out.year, m: +out.month, d: +out.day, hh: +out.hour % 24, mm: +out.minute };
  }
  // A wall-clock time in a zone to a Date: zonedToDate(2026, 12, 8, 10, 30, 'America/New_York').
  function zonedToDate(y, m, d, hh, mm, zone) {
    var guess = Date.UTC(y, m - 1, d, hh, mm);
    for (var i = 0; i < 2; i++) {
      var p = zoneParts(new Date(guess), zone);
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
    return m ? dayNumber(+m[1], +m[2], +m[3]) : null;
  }
  function hm(s) { var p = s.split(':'); return +p[0] * 60 + +p[1]; }
  // "10:30 a.m." in the house style.
  function clock12(minutes) {
    var h = Math.floor(minutes / 60), m = minutes % 60;
    var suffix = h < 12 ? 'a.m.' : 'p.m.';
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + ':' + pad(m) + ' ' + suffix;
  }

  // "Now": the real time, or ?now=YYYY-MM-DDTHH:MM read as Eastern time.
  var NOW = (function () {
    var raw = ALLOW_NOW_PARAM ? params.get('now') : null;
    var m = raw && /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/.exec(raw);
    if (m) {
      var d = zonedToDate(+m[1], +m[2], +m[3], +m[4], +m[5], ZONE);
      if (!isNaN(d.getTime())) return d;
    }
    return new Date();
  })();
  var NOW_PARTS = zoneParts(NOW, ZONE);
  var TODAY = dayNumber(NOW_PARTS.y, NOW_PARTS.m, NOW_PARTS.d);
  var NOW_MIN = NOW_PARTS.hh * 60 + NOW_PARTS.mm;

  /* US federal holidays for any year, by rule. A holiday on a Saturday is observed on the Friday before, one on a
     Sunday on the Monday after (so New Year's Day can be observed on December 31 of the year before). */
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
    function fixed(month, d) {
      var day = dayNumber(year, month, d), wd = weekdayOf(day);
      return wd === 6 ? day - 1 : wd === 0 ? day + 1 : day;
    }
    var list = [
      fixed(1, 1),     // New Year's Day
      nth(1, 1, 3),    // Martin Luther King Jr. Day
      nth(2, 1, 3),    // Washington's Birthday
      last(5, 1),      // Memorial Day
      fixed(6, 19),    // Juneteenth
      fixed(7, 4),     // Independence Day
      nth(9, 1, 1),    // Labor Day
      nth(10, 1, 2),   // Columbus Day
      fixed(11, 11),   // Veterans Day
      nth(11, 4, 4),   // Thanksgiving
      fixed(12, 25)    // Christmas Day
    ];
    holidayCache[year] = list;
    return list;
  }
  function isFederalHoliday(day) {
    var y = ymdOf(day).y;
    return federalHolidays(y).indexOf(day) !== -1 || federalHolidays(y + 1).indexOf(day) !== -1;
  }
  var CLOSED = (D.CLOSED_DAYS || []).map(parseIso).filter(function (d) { return d !== null; });
  function isBusinessDay(day) {
    var wd = weekdayOf(day);
    if (wd === 0 || wd === 6) return false;
    if (isFederalHoliday(day)) return false;
    return CLOSED.indexOf(day) === -1;
  }
  // Business days strictly after `from`, `count` of them.
  function businessDaysAfter(from, count) {
    var out = [], day = from;
    while (out.length < count) { day += 1; if (isBusinessDay(day)) out.push(day); }
    return out;
  }
  var VISITOR_ZONE = (function () {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ZONE; } catch (e) { return ZONE; }
  })();
  function zoneAbbr(date, zone) {
    try {
      var p = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'short' }).formatToParts(date);
      for (var i = 0; i < p.length; i++) if (p[i].type === 'timeZoneName') return p[i].value;
    } catch (e) { /* fall through */ }
    return '';
  }
  function timeIn(date, zone) {
    try { return new Intl.DateTimeFormat('en-US', { timeZone: zone, hour: 'numeric', minute: '2-digit' }).format(date); } catch (e) { return ''; }
  }

  /* ------------------------------------------------------------------
   * 4. Menu, header, reveal, year and date fills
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
    var onScroll = function () { header.classList.toggle('shadow-[0_1px_0_0_#1b1a17]', window.scrollY > 8); };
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

  function initDates() {
    $$('[data-year]').forEach(function (el) { el.textContent = String(NOW_PARTS.y); });
    // Free trial: TRIAL_DAYS from today, e.g. "Saturday, December 19".
    $$('[data-trial-end]').forEach(function (el) { el.textContent = longDate(TODAY + D.TRIAL_DAYS); });
    $$('[data-trial-days]').forEach(function (el) { el.textContent = String(D.TRIAL_DAYS); });
    // Today's date in the masthead, e.g. "Saturday, December 5, 2026".
    $$('[data-today]').forEach(function (el) { el.textContent = longDate(TODAY) + ', ' + NOW_PARTS.y; });
  }

  /* ------------------------------------------------------------------
   * 5. Drawn art: teacher portraits and course covers
   * ------------------------------------------------------------------ */
  var HAIR = {
    // [behind the head, in front of the head]
    short: ['', '<path d="M21 27c-1-10 4-16 11-16s12 6 11 16c-2-5-6-8-11-8s-9 3-11 8z"/>'],
    crop: ['', '<path d="M21.5 24c0-7 4.5-11 10.5-11s10.5 4 10.5 11c-3-3-6.5-4.5-10.5-4.5S24.5 21 21.5 24z"/>'],
    bun: ['<circle cx="32" cy="11" r="5.5"/>', '<path d="M21 28c-1-10 4-15.5 11-15.5S44 18 43 28c-2-6-6-9-11-9s-9 3-11 9z"/>'],
    long: ['<path d="M19.5 28c0-11 5-17.5 12.5-17.5S44.5 17 44.5 28v18h-5V30h-15v16h-5z"/>', '<path d="M21 27c0-9 4.5-14.5 11-14.5S43 18 43 27c-4-4-8-6.5-13-6.5-3 0-6 2.5-9 6.5z"/>'],
    curly: ['<g><circle cx="22" cy="20" r="5.5"/><circle cx="28" cy="14" r="6"/><circle cx="36" cy="14" r="6"/><circle cx="42" cy="20" r="5.5"/><circle cx="20" cy="28" r="4.5"/><circle cx="44" cy="28" r="4.5"/></g>', '<path d="M23 21c3-3 6-4 9-4s6 1 9 4c-2-1-5-1.5-9-1.5s-7 .5-9 1.5z"/>'],
    bob: ['<path d="M19.5 31c-1-12 4.5-19.5 12.5-19.5S45.5 19 44.5 31c0 4-1 6-2.5 7H22c-1.5-1-2.5-3-2.5-7z"/>', '<path d="M21 26c1-8 5-12.5 11-12.5S42 18 43 26c-3-3-7-4-11-4.5-4 .5-8 1.5-11 4.5z"/>'],
    beard: ['', '<path d="M21.5 25c0-8 4.5-12 10.5-12s10.5 4 10.5 12c-2.5-3.5-6-5-10.5-5S24 21.5 21.5 25z"/><path d="M21.6 31.5c0 8 4.5 11.5 10.4 11.5s10.4-3.5 10.4-11.5c-1.2 2.4-3 3.8-5 3.8-1.6-1.3-3.2-1.8-5.4-1.8s-3.8.5-5.4 1.8c-2 0-3.8-1.4-5-3.8z"/>'],
    wave: ['<path d="M20 30c-1-11 4-18 12-18s13 7 12 18c-1 5 1 8 0 12h-4c1-4-1-7 0-12h-16c1 5-1 8 0 12h-4c-1-4 1-7 0-12z"/>', '<path d="M21 26c1-8 5-13 11-13 7 0 11 5 11 13-4-5-6-5-9-4-3 1-6-2-13 4z"/>']
  };
  // A drawn portrait from PEOPLE[id].portrait. Returns an SVG string.
  function portraitSvg(id, cls) {
    var person = has(D.PEOPLE, id) ? D.PEOPLE[id] : null;
    var p = person ? person.portrait : { skin: '#e3b894', hair: '#3a261b', style: 'short', top: '#5f6f58', bg: '#ece4d4' };
    var hair = has(HAIR, p.style) ? HAIR[p.style] : HAIR.short;
    return '<svg viewBox="0 0 64 64" class="' + (cls || 'size-14') + ' rounded-full" aria-hidden="true">' +
      '<circle cx="32" cy="32" r="32" fill="' + p.bg + '"/>' +
      '<g fill="' + p.hair + '">' + hair[0] + '</g>' +
      '<path d="M9 64c2-12 11-18.5 23-18.5S53 52 55 64z" fill="' + p.top + '"/>' +
      '<path d="M27 38h10v9c-1.5 2-3 3-5 3s-3.5-1-5-3z" fill="' + p.skin + '"/>' +
      '<ellipse cx="32" cy="29" rx="10.5" ry="12.5" fill="' + p.skin + '"/>' +
      '<g fill="' + p.hair + '">' + hair[1] + '</g>' +
      '<path d="M27.5 30.5h1.6M35 30.5h1.6" stroke="#1b1a17" stroke-width="1.5" stroke-linecap="round"/>' +
      '<path d="M29.5 36c1.5 1 3.5 1 5 0" fill="none" stroke="#1b1a17" stroke-width="1" stroke-linecap="round" opacity=".6"/>' +
      (p.glasses ? '<g fill="none" stroke="#1b1a17" stroke-width="1"><circle cx="28.3" cy="30.5" r="3.6"/><circle cx="35.7" cy="30.5" r="3.6"/><path d="M31.9 30.3h.2"/></g>' : '') +
      '</svg>';
  }
  function coverSvg(art, bg, cls) {
    return '<svg viewBox="0 0 200 130" class="' + (cls || 'block w-full') + '" aria-hidden="true"><rect width="200" height="130" fill="' + (bg || '#ece4d4') + '"/>' + (has(D.ART, art) ? D.ART[art] : '') + '</svg>';
  }
  function personName(id) { return has(D.PEOPLE, id) ? D.PEOPLE[id].name : ''; }

  function initArt() {
    $$('[data-portrait]').forEach(function (el) {
      el.innerHTML = portraitSvg(el.getAttribute('data-portrait'), el.getAttribute('data-portrait-class') || 'size-full');
    });
    $$('[data-cover]').forEach(function (el) {
      var c = courseById(el.getAttribute('data-cover'));
      if (c) el.innerHTML = coverSvg(c.art, c.bg, 'block h-auto w-full');
    });
  }

  /* ------------------------------------------------------------------
   * 6. Course builder preview (index.html)
   * The outline lives in `state`; the editor list is redrawn after structural changes (add, move, delete) and
   * only the preview is redrawn while typing, so the field being edited keeps focus. Every change is saved.
   * ------------------------------------------------------------------ */
  var L = D.OUTLINE_LIMITS;
  var nextId = 1;
  function uid(prefix) { return prefix + (nextId++); }
  function cleanTitle(s, fallback) {
    var t = typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, L.titleLength) : '';
    return t || fallback;
  }
  function okMinutes(n) { return typeof n === 'number' && Math.floor(n) === n && n >= L.minMinutes && n <= L.maxMinutes; }
  // Build a state from a plain outline (the default or a saved one). Returns null when the shape is wrong.
  function outlineFrom(src) {
    if (!src || typeof src !== 'object' || Array.isArray(src)) return null;
    if (typeof src.title !== 'string' || !Array.isArray(src.modules)) return null;
    if (src.modules.length < 1 || src.modules.length > L.modules) return null;
    var modules = [];
    for (var i = 0; i < src.modules.length; i++) {
      var m = src.modules[i];
      if (!m || typeof m !== 'object' || typeof m.title !== 'string' || !Array.isArray(m.lessons)) return null;
      if (m.lessons.length < 1 || m.lessons.length > L.lessons) return null;
      var lessons = [];
      for (var j = 0; j < m.lessons.length; j++) {
        var l = m.lessons[j];
        if (!l || typeof l !== 'object' || typeof l.title !== 'string' || !okMinutes(l.min)) return null;
        lessons.push({ id: uid('l'), title: cleanTitle(l.title, 'Untitled lesson'), min: l.min });
      }
      modules.push({ id: uid('m'), title: cleanTitle(m.title, 'Untitled module'), lessons: lessons });
    }
    return {
      title: cleanTitle(src.title, 'Untitled course'),
      drip: src.drip === true,
      every: src.every === 14 ? 14 : 7,
      modules: modules
    };
  }
  function outlinePlain(s) {
    return {
      title: s.title, drip: s.drip, every: s.every,
      modules: s.modules.map(function (m) { return { title: m.title, lessons: m.lessons.map(function (l) { return { title: l.title, min: l.min }; }) }; })
    };
  }
  function outlineTotals(s) {
    var lessons = 0, minutes = 0;
    s.modules.forEach(function (m) { m.lessons.forEach(function (l) { lessons += 1; minutes += l.min; }); });
    return { lessons: lessons, minutes: minutes };
  }
  // The day module i opens: today, then every `every` days. Null when drip is off (everything opens on enrollment).
  function moduleOpens(s, i) { return s.drip ? TODAY + i * s.every : null; }

  function initBuilder() {
    var root = $('[data-cb]');
    if (!root) return;
    var list = $('[data-cb-modules]', root);
    var titleField = $('[data-cb-title]', root);
    var status = $('[data-cb-status]', root);
    var saved = outlineFrom(readJSON(KEYS.outline));
    var state = saved || outlineFrom(D.OUTLINE_DEFAULT);
    if (status) status.textContent = saved ? 'Picked up your saved draft.' : 'Your outline is saved in this browser as you edit.';

    function save(note) {
      writeJSON(KEYS.outline, outlinePlain(state));
      if (status) status.textContent = note || 'Draft saved.';
    }
    function findModule(id) {
      for (var i = 0; i < state.modules.length; i++) if (state.modules[i].id === id) return i;
      return -1;
    }
    function findLesson(id) {
      for (var i = 0; i < state.modules.length; i++) {
        for (var j = 0; j < state.modules[i].lessons.length; j++) if (state.modules[i].lessons[j].id === id) return [i, j];
      }
      return null;
    }

    var ICON = {
      up: '<svg viewBox="0 0 20 20" class="size-4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 15V5M5.5 9.5 10 5l4.5 4.5"/></svg>',
      down: '<svg viewBox="0 0 20 20" class="size-4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 5v10M5.5 10.5 10 15l4.5-4.5"/></svg>',
      del: '<svg viewBox="0 0 20 20" class="size-4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M5.5 5.5l9 9M14.5 5.5l-9 9"/></svg>'
    };
    function iconBtn(attrs, label, icon, disabled) {
      return '<button type="button" class="btn-icon" ' + attrs + ' aria-label="' + escapeHtml(label) + '"' + (disabled ? ' disabled' : '') + '>' + icon + '</button>';
    }

    function renderEditor() {
      var html = '';
      state.modules.forEach(function (m, i) {
        var n = i + 1;
        html += '<li class="border-t border-rule py-4 first:border-t-0 first:pt-1" data-module="' + m.id + '">' +
          '<div class="flex flex-wrap items-center gap-1.5 sm:flex-nowrap">' +
            '<span class="basis-full font-serif text-[15px] text-mulberry italic sm:w-[4.6rem] sm:shrink-0 sm:basis-auto">Module ' + n + '</span>' +
            '<label class="sr-only" for="cb-' + m.id + '">Module ' + n + ' title</label>' +
            '<input id="cb-' + m.id + '" class="cb-input flex-1 font-serif text-lg font-semibold" type="text" maxlength="' + L.titleLength + '" value="' + escapeHtml(m.title) + '" data-cb-module-title="' + m.id + '" />' +
            iconBtn('data-cb-move-module="' + m.id + '" data-dir="-1"', 'Move module ' + n + ', ' + m.title + ', up', ICON.up, i === 0) +
            iconBtn('data-cb-move-module="' + m.id + '" data-dir="1"', 'Move module ' + n + ', ' + m.title + ', down', ICON.down, i === state.modules.length - 1) +
            iconBtn('data-cb-del-module="' + m.id + '"', 'Remove module ' + n + ', ' + m.title, ICON.del, state.modules.length === 1) +
          '</div><ol class="mt-1.5 grid gap-1">';
        m.lessons.forEach(function (l, j) {
          var label = 'lesson ' + n + '.' + (j + 1);
          html += '<li class="grid grid-cols-[2.25rem_minmax(0,1fr)] items-center gap-x-1.5 gap-y-1 border-t border-rule/60 py-1.5 first:border-t-0 sm:flex sm:border-t-0 sm:py-0" data-lesson="' + l.id + '">' +
            '<span class="pl-1 text-sm text-muted tnum sm:w-[4.6rem] sm:shrink-0">' + n + '.' + (j + 1) + '</span>' +
            '<label class="sr-only" for="cb-' + l.id + '">Title of ' + label + '</label>' +
            '<input id="cb-' + l.id + '" class="cb-input text-[15.5px]" type="text" maxlength="' + L.titleLength + '" value="' + escapeHtml(l.title) + '" data-cb-lesson-title="' + l.id + '" />' +
            '<span class="col-start-2 flex items-center gap-1 sm:gap-1.5">' +
            '<label class="sr-only" for="cb-' + l.id + '-min">Length of ' + label + ' in minutes</label>' +
            '<input id="cb-' + l.id + '-min" class="cb-min tnum" type="number" inputmode="numeric" min="' + L.minMinutes + '" max="' + L.maxMinutes + '" value="' + l.min + '" data-cb-lesson-min="' + l.id + '" />' +
            '<span class="mr-auto w-7 text-sm text-muted sm:mr-0" aria-hidden="true">min</span>' +
            iconBtn('data-cb-move-lesson="' + l.id + '" data-dir="-1"', 'Move ' + label + ', ' + l.title + ', up', ICON.up, j === 0) +
            iconBtn('data-cb-move-lesson="' + l.id + '" data-dir="1"', 'Move ' + label + ', ' + l.title + ', down', ICON.down, j === m.lessons.length - 1) +
            iconBtn('data-cb-del-lesson="' + l.id + '"', 'Remove ' + label + ', ' + l.title, ICON.del, m.lessons.length === 1) +
            '</span></li>';
        });
        html += '</ol>' +
          '<button type="button" class="mt-2 ml-9 inline-flex sm:ml-[4.6rem] min-h-9 items-center gap-1.5 px-2 text-sm font-semibold text-mulberry hover:underline disabled:cursor-not-allowed disabled:text-muted disabled:no-underline" data-cb-add-lesson="' + m.id + '"' + (m.lessons.length >= L.lessons ? ' disabled' : '') + '>' +
          '<span aria-hidden="true">+</span> Add a lesson<span class="sr-only"> to module ' + n + '</span></button></li>';
      });
      list.innerHTML = html;
      var addModule = $('[data-cb-add-module]', root);
      if (addModule) addModule.disabled = state.modules.length >= L.modules;
      $$('[data-cb-limit]', root).forEach(function (el) {
        el.textContent = 'Up to ' + plural(L.modules, 'module') + ' of ' + plural(L.lessons, 'lesson') + ' each in this preview.';
      });
    }

    function renderPreview() {
      var t = outlineTotals(state);
      var set = function (sel, v) { $$(sel, root).forEach(function (el) { el.textContent = v; }); };
      set('[data-cb-title-out]', state.title);
      set('[data-cb-lessons]', plural(t.lessons, 'lesson'));
      set('[data-cb-module-count]', plural(state.modules.length, 'module'));
      set('[data-cb-runtime]', runtime(t.minutes));
      var dripBtn = $('[data-cb-drip]', root);
      if (dripBtn) dripBtn.setAttribute('aria-pressed', state.drip ? 'true' : 'false');
      set('[data-cb-drip-label]', state.drip ? 'On' : 'Off');
      $$('[data-cb-every]', root).forEach(function (b) {
        b.setAttribute('aria-pressed', Number(b.getAttribute('data-cb-every')) === state.every ? 'true' : 'false');
        b.disabled = !state.drip;
      });
      var lastOpen = moduleOpens(state, state.modules.length - 1);
      set('[data-cb-schedule]', state.drip
        ? 'Starts today, ' + longDate(TODAY) + '. A module opens every ' + (state.every === 7 ? 'week' : 'two weeks') + (state.modules.length > 1 ? '; the last one on ' + longDate(lastOpen) + '.' : '.')
        : 'Drip is off: every module opens the day a student enrolls.');
      var rows = $('[data-cb-drip-list]', root);
      if (rows) {
        rows.innerHTML = state.modules.map(function (m, i) {
          var mins = 0;
          m.lessons.forEach(function (l) { mins += l.min; });
          var day = moduleOpens(state, i);
          return '<li class="grid grid-cols-[2rem_1fr_auto] items-baseline gap-x-3 border-t border-rule py-2.5">' +
            '<span class="font-serif text-xl leading-none text-mulberry italic">' + (i + 1) + '</span>' +
            '<span class="min-w-0"><span class="block truncate font-semibold">' + escapeHtml(m.title) + '</span><span class="block text-sm text-muted">' + plural(m.lessons.length, 'lesson') + ' · ' + runtime(mins) + '</span></span>' +
            '<span class="text-right text-sm font-semibold whitespace-nowrap tnum ' + (day === null ? 'text-muted' : 'text-ink') + '">' + (day === null ? 'On enrollment' : (day === TODAY ? 'Today' : shortDay(day))) + '</span></li>';
        }).join('');
      }
      renderCalendar(lastOpen);
    }

    // A small month-style calendar from the week of today to the week of the last release.
    function renderCalendar(lastOpen) {
      var cal = $('[data-cb-calendar]', root);
      if (!cal) return;
      cal.hidden = !state.drip;
      if (!state.drip) { cal.innerHTML = ''; return; }
      var opens = {};
      state.modules.forEach(function (m, i) { opens[moduleOpens(state, i)] = i + 1; });
      var start = TODAY - weekdayOf(TODAY);
      var end = lastOpen + (6 - weekdayOf(lastOpen));
      var head = '<div class="grid grid-cols-7 gap-px text-center text-[11px] font-semibold tracking-[0.12em] text-muted uppercase" aria-hidden="true">' +
        ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(function (d) { return '<span class="py-1">' + d + '</span>'; }).join('') + '</div>';
      var cells = '';
      for (var day = start; day <= end; day++) {
        var p = ymdOf(day);
        var mod = has(opens, String(day)) ? opens[day] : 0;
        var label = (p.d === 1 || day === start) ? MONTHS[p.m - 1].slice(0, 3) + ' ' + p.d : String(p.d);
        var cls = mod ? 'bg-mulberry text-card' : day === TODAY ? 'border border-ink' : day < TODAY ? 'text-muted/60' : 'text-ink-soft';
        cells += '<span class="grid min-h-9 place-items-center text-[13px] leading-none tnum ' + cls + '">' +
          '<span>' + label + (mod ? '<span class="block text-[10px] font-semibold tracking-wide">M' + mod + '</span>' : '') + '</span></span>';
      }
      cal.innerHTML = head + '<div class="grid grid-cols-7 gap-px bg-rule/40" role="img" aria-label="Release calendar: ' +
        state.modules.map(function (m, i) { return 'module ' + (i + 1) + ' opens ' + longDate(moduleOpens(state, i)); }).join('; ') + '">' + cells + '</div>';
    }

    function refocus(sel) {
      var el = $(sel, root);
      if (el && !el.disabled) { el.focus(); return true; }
      return false;
    }

    list.addEventListener('input', function (e) {
      var t = e.target;
      var id;
      if ((id = t.getAttribute('data-cb-module-title'))) {
        var i = findModule(id);
        if (i !== -1) state.modules[i].title = cleanTitle(t.value, 'Untitled module');
      } else if ((id = t.getAttribute('data-cb-lesson-title'))) {
        var at = findLesson(id);
        if (at) state.modules[at[0]].lessons[at[1]].title = cleanTitle(t.value, 'Untitled lesson');
      } else if ((id = t.getAttribute('data-cb-lesson-min'))) {
        var pos = findLesson(id);
        var n = Number(t.value);
        var bad = !/^\d{1,3}$/.test(t.value.trim()) || !okMinutes(n);
        t.setAttribute('aria-invalid', bad ? 'true' : 'false');
        if (pos && !bad) state.modules[pos[0]].lessons[pos[1]].min = n;
        if (bad) return;
      } else return;
      renderPreview();
      save();
    });
    // Put a cleaned-up value back when a field is left (an empty title becomes "Untitled", a bad length the last good one).
    list.addEventListener('change', function (e) {
      var t = e.target, id, at;
      if ((id = t.getAttribute('data-cb-module-title'))) {
        var i = findModule(id);
        if (i !== -1) t.value = state.modules[i].title;
      } else if ((id = t.getAttribute('data-cb-lesson-title'))) {
        at = findLesson(id);
        if (at) t.value = state.modules[at[0]].lessons[at[1]].title;
      } else if ((id = t.getAttribute('data-cb-lesson-min'))) {
        at = findLesson(id);
        if (at) { t.value = String(state.modules[at[0]].lessons[at[1]].min); t.setAttribute('aria-invalid', 'false'); }
      }
    });

    list.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b || b.disabled) return;
      var id, dir = Number(b.getAttribute('data-dir')) === -1 ? -1 : 1, i, at, msg = '';
      if ((id = b.getAttribute('data-cb-move-module'))) {
        i = findModule(id);
        var to = i + dir;
        if (i === -1 || to < 0 || to >= state.modules.length) return;
        var mod = state.modules.splice(i, 1)[0];
        state.modules.splice(to, 0, mod);
        msg = 'Moved ' + mod.title + ' ' + (dir < 0 ? 'up' : 'down') + '. It is now module ' + (to + 1) + '.';
        renderEditor(); renderPreview(); save();
        if (!refocus('[data-cb-move-module="' + id + '"][data-dir="' + dir + '"]')) refocus('[data-cb-move-module="' + id + '"][data-dir="' + (-dir) + '"]');
      } else if ((id = b.getAttribute('data-cb-move-lesson'))) {
        at = findLesson(id);
        if (!at) return;
        var lessons = state.modules[at[0]].lessons, j = at[1] + dir;
        if (j < 0 || j >= lessons.length) return;
        var les = lessons.splice(at[1], 1)[0];
        lessons.splice(j, 0, les);
        msg = 'Moved ' + les.title + ' ' + (dir < 0 ? 'up' : 'down') + '. It is now lesson ' + (at[0] + 1) + '.' + (j + 1) + '.';
        renderEditor(); renderPreview(); save();
        if (!refocus('[data-cb-move-lesson="' + id + '"][data-dir="' + dir + '"]')) refocus('[data-cb-move-lesson="' + id + '"][data-dir="' + (-dir) + '"]');
      } else if ((id = b.getAttribute('data-cb-del-module'))) {
        i = findModule(id);
        if (i === -1 || state.modules.length === 1) return;
        msg = 'Removed module ' + state.modules[i].title + '.';
        state.modules.splice(i, 1);
        renderEditor(); renderPreview(); save();
        var next = state.modules[Math.min(i, state.modules.length - 1)];
        refocus('#cb-' + next.id);
      } else if ((id = b.getAttribute('data-cb-del-lesson'))) {
        at = findLesson(id);
        if (!at || state.modules[at[0]].lessons.length === 1) return;
        var ls = state.modules[at[0]].lessons;
        msg = 'Removed lesson ' + ls[at[1]].title + '.';
        ls.splice(at[1], 1);
        renderEditor(); renderPreview(); save();
        refocus('#cb-' + ls[Math.min(at[1], ls.length - 1)].id);
      } else if ((id = b.getAttribute('data-cb-add-lesson'))) {
        i = findModule(id);
        if (i === -1 || state.modules[i].lessons.length >= L.lessons) return;
        var fresh = { id: uid('l'), title: 'New lesson', min: 15 };
        state.modules[i].lessons.push(fresh);
        msg = 'Added lesson ' + (i + 1) + '.' + state.modules[i].lessons.length + '.';
        renderEditor(); renderPreview(); save();
        var input = $('#cb-' + fresh.id, root);
        if (input) { input.focus(); input.select(); }
      }
      announce(msg);
    });

    var addModule = $('[data-cb-add-module]', root);
    if (addModule) addModule.addEventListener('click', function () {
      if (state.modules.length >= L.modules) return;
      var m = { id: uid('m'), title: 'Module ' + (state.modules.length + 1), lessons: [{ id: uid('l'), title: 'New lesson', min: 15 }] };
      state.modules.push(m);
      renderEditor(); renderPreview(); save();
      var input = $('#cb-' + m.id, root);
      if (input) { input.focus(); input.select(); }
      announce('Added module ' + state.modules.length + '.');
    });
    titleField.value = state.title;
    titleField.addEventListener('input', function () {
      state.title = cleanTitle(titleField.value, 'Untitled course');
      renderPreview(); save();
    });
    titleField.addEventListener('change', function () { titleField.value = state.title; });
    var dripBtn = $('[data-cb-drip]', root);
    if (dripBtn) dripBtn.addEventListener('click', function () {
      state.drip = !state.drip;
      renderPreview(); save();
      announce(state.drip ? 'Drip scheduling on. ' + $('[data-cb-schedule]', root).textContent : 'Drip scheduling off. Every module opens on enrollment.');
    });
    $$('[data-cb-every]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        state.every = b.getAttribute('data-cb-every') === '14' ? 14 : 7;
        renderPreview(); save();
        announce($('[data-cb-schedule]', root).textContent);
      });
    });
    var reset = $('[data-cb-reset]', root);
    if (reset) reset.addEventListener('click', function () {
      state = outlineFrom(D.OUTLINE_DEFAULT);
      writeJSON(KEYS.outline, null);
      titleField.value = state.title;
      renderEditor(); renderPreview();
      if (status) status.textContent = 'Back to the sample outline.';
      announce('Outline reset to the sample course.');
    });
    afterRestore(function () {
      titleField.value = state.title;
      renderEditor();
    });
    renderEditor();
    renderPreview();
  }

  /* ------------------------------------------------------------------
   * 7. Cohort calendar (index.html, courses.html)
   * Starts are Mondays at least COHORTS.leadDays after today, skipping Mondays that are US federal holidays.
   * Each Monday runs the course COHORTS.rotation[week index % length]; seats left come from the date.
   * ------------------------------------------------------------------ */
  var COURSE_BY_ID = {};
  D.COURSES.forEach(function (c, i) { COURSE_BY_ID[c.id] = c; c.index = i; });
  function courseById(id) { return has(COURSE_BY_ID, id) ? COURSE_BY_ID[id] : null; }
  function firstStartMonday() {
    var first = TODAY + D.COHORTS.leadDays;
    return first + ((1 - weekdayOf(first) + 7) % 7);
  }
  function rotationCourse(monday) {
    var r = D.COHORTS.rotation, week = Math.round((monday - 4) / 7);
    return courseById(r[((week % r.length) + r.length) % r.length]);
  }
  function seatsLeft(monday, course) {
    var taken = ((monday * 37 + course.index * 11) % course.seats + course.seats) % course.seats;
    return course.seats - taken; // 1 … seats
  }
  // The next `count` cohort starts: [{ day, course, left }].
  function cohortStarts(count) {
    var out = [], day = firstStartMonday();
    for (var guard = 0; out.length < count && guard < 200; guard++, day += 7) {
      if (isFederalHoliday(day)) continue;
      var c = rotationCourse(day);
      if (c) out.push({ day: day, course: c, left: seatsLeft(day, c) });
    }
    return out;
  }
  // The next `count` starts of one course.
  function courseStarts(course, count) {
    var out = [], day = firstStartMonday();
    if (course.format !== 'cohort') return out;
    for (var guard = 0; out.length < count && guard < 400; guard++, day += 7) {
      if (isFederalHoliday(day)) continue;
      var c = rotationCourse(day);
      if (c && c.id === course.id) out.push({ day: day, course: c, left: seatsLeft(day, c) });
    }
    return out;
  }
  function seatsText(left, cap) { return left === 1 ? '1 seat left of ' + cap : left + ' seats left of ' + cap; }

  function initCohorts() {
    $$('[data-cohorts]').forEach(function (root) {
      var starts = cohortStarts(D.COHORTS.count);
      root.innerHTML = starts.map(function (s, i) {
        var p = ymdOf(s.day), c = s.course;
        var pct = Math.round((c.seats - s.left) / c.seats * 100);
        return '<li class="grid grid-cols-[4.5rem_1fr] gap-x-4 gap-y-2 border-t border-rule py-5 sm:grid-cols-[5.5rem_1fr_13rem] sm:items-center' + (i === 0 ? ' border-t-ink' : '') + '">' +
          '<p class="row-span-2 sm:row-span-1"><span class="block text-[12.5px] font-semibold tracking-[0.16em] text-muted uppercase">' + WEEKDAYS[weekdayOf(s.day)].slice(0, 3) + ' · ' + MONTHS[p.m - 1].slice(0, 3) + '</span><span class="block font-serif text-[2.6rem] leading-none font-medium tnum">' + p.d + '</span></p>' +
          '<div class="min-w-0"><h3 class="font-serif text-xl leading-snug font-semibold"><a class="hover:text-mulberry hover:underline" href="courses.html?course=' + c.id + '">' + escapeHtml(c.title) + '</a></h3>' +
            '<p class="mt-0.5 text-[15px] text-ink-soft">' + escapeHtml(personName(c.teacher)) + ' · ' + plural(c.weeks, 'week') + ' · ' + money(c.price) + '</p></div>' +
          '<div class="col-start-2 sm:col-start-3"><p class="flex items-baseline justify-between gap-2 text-sm"><span class="font-semibold' + (s.left <= 3 ? ' text-mulberry' : '') + '">' + seatsText(s.left, c.seats) + '</span><span class="text-muted">' + (s.day - TODAY) + ' days away</span></p>' +
            '<span class="mt-1.5 block h-1.5 bg-rule" aria-hidden="true"><span class="block h-1.5 bg-ink" style="width:' + pct + '%"></span></span></div>' +
          '</li>';
      }).join('');
      var note = $('[data-cohorts-note]');
      if (note && starts.length) note.textContent = 'Next start ' + longDate(starts[0].day) + '. Cohorts begin on Mondays and skip federal holidays.';
    });
  }

  /* ------------------------------------------------------------------
   * 8. Revenue calculator (product.html)
   * gross = students × price × cohorts; Chalkwell fees = plan price × 12 (monthly billing) + plan fee × gross;
   * processing = seats sold × (price × rate + fixed); take-home = gross − fees − processing.
   * ------------------------------------------------------------------ */
  var PLAN_BY_ID = {};
  D.PLANS.forEach(function (p) { PLAN_BY_ID[p.id] = p; });
  var CALC_PLANS = D.PLANS.filter(function (p) { return p.monthly !== null; });
  function revenueFor(input, plan) {
    var seats = input.students * input.cohorts;
    var gross = seats * input.price;
    var subscription = plan.monthly * 12;
    var share = gross * plan.fee;
    var processing = input.price > 0 ? seats * (input.price * D.PROCESSING.rate + D.PROCESSING.fixed) : 0;
    return { seats: seats, gross: gross, subscription: subscription, share: share, fees: subscription + share, processing: processing, net: gross - subscription - share - processing, fits: input.students <= plan.students };
  }
  // The plan that leaves the most take-home among plans that fit the cohort size (ties go to the cheaper plan).
  function bestPlan(input) {
    var rows = CALC_PLANS.map(function (p) { return { plan: p, r: revenueFor(input, p) }; }).filter(function (x) { return x.r.fits; });
    rows.sort(function (a, b) { return Math.round(b.r.net * 100) - Math.round(a.r.net * 100) || CALC_PLANS.indexOf(a.plan) - CALC_PLANS.indexOf(b.plan); });
    var best = rows[0], second = rows[1] || null;
    var reason;
    if (!second) reason = 'Only ' + best.plan.name + ' fits ' + plural(input.students, 'student') + ' in a cohort.';
    else {
      var diff = Math.round(best.r.net) - Math.round(second.r.net);
      reason = diff > 0
        ? best.plan.name + ' leaves you ' + money(diff) + ' more a year than ' + second.plan.name + '.'
        : best.plan.name + ' and ' + second.plan.name + ' come out the same, so start on ' + best.plan.name + '.';
    }
    return { plan: best.plan, reason: reason };
  }

  function initRevenue() {
    var root = $('[data-revenue]');
    if (!root) return;
    var LIM = D.REVENUE_LIMITS;
    var input = { students: D.REVENUE_DEFAULT.students, price: D.REVENUE_DEFAULT.price, cohorts: D.REVENUE_DEFAULT.cohorts, plan: D.REVENUE_DEFAULT.plan };
    var fields = { students: $('#rev-students', root), price: $('#rev-price', root), cohorts: $('#rev-cohorts', root) };
    var planSel = $('#rev-plan', root);
    planSel.innerHTML = CALC_PLANS.map(function (p) {
      return '<option value="' + p.id + '"' + (p.id === input.plan ? ' selected' : '') + '>' + p.name + ' · ' + (p.monthly ? money(p.monthly) + ' a month + ' : 'free + ') + Math.round(p.fee * 100) + '% per seat</option>';
    }).join('');

    function readFields() {
      var ok = true;
      Object.keys(fields).forEach(function (k) {
        var raw = fields[k].value.trim().replace(/[,$]/g, ''), n = Number(raw);
        var bad = raw === '' || !/^\d+$/.test(raw) || n < LIM[k].min || n > LIM[k].max;
        fields[k].setAttribute('aria-invalid', bad ? 'true' : 'false');
        var err = $('[data-error-for="rev-' + k + '"]', root);
        if (err) { err.hidden = !bad; err.textContent = bad ? 'Enter a whole number from ' + num(LIM[k].min) + ' to ' + num(LIM[k].max) + '.' : ''; }
        if (bad) ok = false; else input[k] = n;
      });
      input.plan = has(PLAN_BY_ID, planSel.value) && PLAN_BY_ID[planSel.value].monthly !== null ? planSel.value : D.REVENUE_DEFAULT.plan;
      return ok;
    }
    function render() {
      var plan = PLAN_BY_ID[input.plan];
      var r = revenueFor(input, plan);
      var set = function (sel, v) { $$(sel, root).forEach(function (el) { el.textContent = v; }); };
      set('[data-rev-seats]', plural(r.seats, 'seat') + ' a year');
      set('[data-rev-gross]', money(r.gross));
      var minus = function (v) { return Math.round(v) === 0 ? '$0' : '−' + money(v); };
      set('[data-rev-fees]', minus(r.fees));
      set('[data-rev-fees-note]', (plan.monthly ? money(r.subscription) + ' plan' : 'No plan cost') + ' + ' + Math.round(plan.fee * 100) + '% of sales (' + money(r.share) + ')');
      set('[data-rev-processing]', minus(r.processing));
      set('[data-rev-net]', money(r.net));
      set('[data-rev-per-seat]', r.seats ? money(r.net / r.seats) + ' per seat after fees' : '');
      set('[data-rev-plan-name]', plan.name);
      var warn = $('[data-rev-warn]', root);
      if (warn) {
        warn.hidden = r.fits;
        warn.textContent = r.fits ? '' : plan.name + ' fits up to ' + plural(plan.students, 'student') + ' per cohort.';
      }
      // Proportion bar: take-home, Chalkwell, processing.
      var total = r.gross || 1;
      var w = function (v) { return r.gross ? Math.max(0, v / total * 100).toFixed(2) + '%' : '0%'; };
      var bar = function (k, v) { var el = $('[data-rev-bar="' + k + '"]', root); if (el) el.style.width = w(v); };
      bar('net', Math.max(r.net, 0)); bar('fees', r.fees > r.gross ? r.gross : r.fees); bar('processing', r.processing);
      var best = bestPlan(input);
      set('[data-rev-best]', best.plan.name);
      set('[data-rev-best-why]', best.reason);
      CALC_PLANS.forEach(function (p) {
        var rr = revenueFor(input, p);
        $$('[data-rev-plan-net="' + p.id + '"]', root).forEach(function (el) { el.textContent = rr.fits ? money(rr.net) : 'Over ' + num(p.students) + ' students'; });
        $$('[data-rev-plan-row="' + p.id + '"]', root).forEach(function (el) { el.classList.toggle('bg-mulberry-soft', p.id === best.plan.id); });
      });
    }
    Object.keys(fields).forEach(function (k) {
      fields[k].addEventListener('input', function () { if (readFields()) render(); });
      fields[k].addEventListener('change', function () { if (readFields()) { render(); announce('Take-home ' + $('[data-rev-net]', root).textContent + ' a year. Best fit: ' + bestPlan(input).plan.name + '.'); } });
    });
    planSel.addEventListener('change', function () { readFields(); render(); announce(PLAN_BY_ID[input.plan].name + ': take-home ' + $('[data-rev-net]', root).textContent + ' a year.'); });
    $$('[data-rev-use-best]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        planSel.value = bestPlan(input).plan.id;
        readFields(); render();
        announce('Switched to ' + PLAN_BY_ID[input.plan].name + '.');
      });
    });
    afterRestore(function () {
      fields.students.value = String(input.students); fields.price.value = String(input.price); fields.cohorts.value = String(input.cohorts);
      planSel.value = input.plan;
      readFields(); render();
    });
    readFields();
    render();
  }

  /* ------------------------------------------------------------------
   * 9. Pricing: billing switch and plan estimator (pricing.html)
   * ------------------------------------------------------------------ */
  function planPrice(plan, billing) {
    if (plan.monthly === null) return null;
    return billing === 'yearly' ? plan.yearly : plan.monthly;
  }
  function fits(plan, need) {
    if (plan.monthly === null) return true;
    return (plan.courses === null || need.courses <= plan.courses) && need.students <= plan.students && need.teachers <= plan.teachers;
  }
  // The first plan that covers every number, and the reason the plan before it didn't.
  function recommend(need) {
    var prev = null;
    for (var i = 0; i < D.PLANS.length; i++) {
      var p = D.PLANS[i];
      if (fits(p, need)) {
        var reason = '';
        if (prev) {
          if (prev.courses !== null && need.courses > prev.courses) reason = prev.name + ' includes ' + plural(prev.courses, 'published course') + '.';
          else if (need.students > prev.students) reason = prev.name + ' fits up to ' + plural(prev.students, 'student') + ' per cohort.';
          else reason = prev.name + ' includes ' + plural(prev.teachers, 'teacher seat') + '.';
        }
        return { plan: p, reason: reason };
      }
      prev = p;
    }
    return { plan: D.PLANS[D.PLANS.length - 1], reason: '' };
  }
  function loadPricing() {
    var v = { billing: D.DEFAULT_PRICING.billing, courses: D.DEFAULT_PRICING.courses, students: D.DEFAULT_PRICING.students, teachers: D.DEFAULT_PRICING.teachers };
    var LIM = D.ESTIMATE_LIMITS;
    var saved = readJSON(KEYS.pricing);
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
      if (saved.billing === 'monthly' || saved.billing === 'yearly') v.billing = saved.billing;
      ['courses', 'students', 'teachers'].forEach(function (k) {
        var n = has(saved, k) ? saved[k] : null;
        if (typeof n === 'number' && Math.floor(n) === n && n >= LIM[k].min && n <= LIM[k].max) v[k] = n;
      });
    }
    // URL parameters override what was saved, so an estimate can be shared.
    var b = params.get('billing');
    if (b === 'monthly' || b === 'yearly') v.billing = b;
    ['courses', 'students', 'teachers'].forEach(function (k) {
      var n = intParam(k, LIM[k].min, LIM[k].max);
      if (n !== null) v[k] = n;
    });
    return v;
  }
  function limitText(n, one, many) { return n === null ? 'unlimited ' + (many || one + 's') : plural(n, one, many); }

  function initPricing() {
    var root = $('[data-pricing]');
    if (!root) return;
    var LIM = D.ESTIMATE_LIMITS;
    var state = loadPricing();
    var fields = { courses: $('#est-courses'), students: $('#est-students'), teachers: $('#est-teachers') };

    function syncFields() { Object.keys(fields).forEach(function (k) { fields[k].value = String(state[k]); }); }
    function readFields() {
      var ok = true;
      Object.keys(fields).forEach(function (k) {
        var raw = fields[k].value.trim().replace(/,/g, ''), n = Number(raw);
        var bad = raw === '' || !/^\d+$/.test(raw) || n < LIM[k].min || n > LIM[k].max;
        fields[k].setAttribute('aria-invalid', bad ? 'true' : 'false');
        var err = $('[data-error-for="' + k + '"]');
        if (err) { err.hidden = !bad; err.textContent = bad ? 'Enter a whole number from ' + num(LIM[k].min) + ' to ' + num(LIM[k].max) + '.' : ''; }
        if (bad) ok = false; else state[k] = n;
      });
      return ok;
    }

    function render(save) {
      $$('[data-billing]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-billing') === state.billing ? 'true' : 'false'); });
      D.PLANS.forEach(function (p) {
        var price = planPrice(p, state.billing);
        $$('[data-plan-price="' + p.id + '"]').forEach(function (el) { el.textContent = price === null ? 'Custom' : money(price); });
        $$('[data-plan-note="' + p.id + '"]').forEach(function (el) {
          el.textContent = price === null ? 'For collectives and schools with more than five teachers'
            : price === 0 ? 'Free for good, plus ' + Math.round(p.fee * 100) + '% per seat sold'
            : state.billing === 'yearly' ? 'a month, ' + money(price * 12) + ' billed yearly' : 'a month, billed monthly';
        });
      });
      var rec = recommend(state);
      var p = rec.plan, price = planPrice(p, state.billing);
      $$('[data-plan-card]').forEach(function (card) {
        var match = card.getAttribute('data-plan-card') === p.id;
        card.classList.toggle('border-mulberry', match);
        card.classList.toggle('outline-mulberry', match);
        card.classList.toggle('outline-1', match);
        var badge = $('[data-fit-badge]', card);
        if (badge) badge.hidden = !match;
      });
      var set = function (sel, t) { $$(sel).forEach(function (el) { el.textContent = t; }); };
      set('[data-est-plan]', p.name);
      if (price === null) {
        set('[data-est-price]', 'Custom');
        set('[data-est-per]', '');
        set('[data-est-yearly]', 'We’ll quote for your teachers and students.');
        set('[data-est-saving]', '');
        set('[data-est-fee]', 'No per-seat fee.');
      } else {
        set('[data-est-price]', money(price));
        set('[data-est-per]', 'a month');
        set('[data-est-fee]', p.fee ? 'Plus ' + Math.round(p.fee * 100) + '% of each seat sold.' : 'No per-seat fee.');
        if (price === 0) {
          set('[data-est-yearly]', 'Nothing to pay until you sell a seat.');
          set('[data-est-saving]', '');
        } else {
          set('[data-est-yearly]', state.billing === 'yearly' ? money(price * 12) + ' billed yearly' : money(price * 12) + ' a year, billed monthly');
          set('[data-est-saving]', state.billing === 'yearly'
            ? 'Yearly billing saves ' + money((p.monthly - p.yearly) * 12) + ' a year.'
            : 'Switch to yearly billing and save ' + money((p.monthly - p.yearly) * 12) + ' a year.');
        }
      }
      var school = PLAN_BY_ID.school;
      var why = p.monthly === null
        ? 'More than ' + plural(school.teachers, 'teacher') + ' or ' + num(school.students) + ' students in a cohort: let’s talk.'
        : p.name + ' covers ' + limitText(p.courses, 'published course') + ', up to ' + plural(p.students, 'student') + ' per cohort and ' + plural(p.teachers, 'teacher') + '.';
      set('[data-est-why]', why + (rec.reason ? ' ' + rec.reason : ''));
      // Headroom bars
      ['courses', 'students', 'teachers'].forEach(function (k) {
        var row = $('[data-use="' + k + '"]');
        if (!row) return;
        var cap = p.monthly === null ? null : p[k];
        var unit = k === 'courses' ? 'course' : k === 'students' ? 'student' : 'teacher';
        $('[data-use-text]', row).textContent = cap === null ? plural(state[k], unit) + ', no limit' : num(state[k]) + ' of ' + plural(cap, unit);
        var pct = cap === null ? 12 : clamp(state[k] / cap * 100, 2, 100);
        $('[data-use-bar]', row).style.width = pct.toFixed(1) + '%';
      });
      var link = $('[data-est-start]');
      if (link) link.setAttribute('href', 'start.html?plan=' + p.id);
      if (save) {
        writeJSON(KEYS.pricing, { billing: state.billing, courses: state.courses, students: state.students, teachers: state.teachers });
        setParams({ billing: state.billing === D.DEFAULT_PRICING.billing ? null : state.billing });
      }
    }

    $$('[data-billing]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.billing = b.getAttribute('data-billing') === 'monthly' ? 'monthly' : 'yearly';
        render(true);
        announce(state.billing === 'yearly' ? 'Showing yearly billing prices' : 'Showing monthly billing prices');
      });
    });
    Object.keys(fields).forEach(function (k) {
      fields[k].addEventListener('input', function () { if (readFields()) render(true); });
      fields[k].addEventListener('change', function () { if (readFields()) { render(true); announce('Recommended plan: ' + recommend(state).plan.name); } });
    });
    $$('[data-step]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var k = btn.getAttribute('data-step-field');
        if (!has(fields, k)) return;
        var delta = Number(btn.getAttribute('data-step'));
        state[k] = clamp(state[k] + delta, LIM[k].min, LIM[k].max);
        syncFields();
        readFields();
        render(true);
        var label = fields[k].labels && fields[k].labels[0] ? fields[k].labels[0].textContent.trim() : k;
        announce(label + ': ' + num(state[k]) + '. Recommended plan: ' + recommend(state).plan.name);
      });
    });
    afterRestore(function () { syncFields(); readFields(); render(false); });
    syncFields();
    render(false);
  }

  /* ------------------------------------------------------------------
   * 10. Teacher stories (teachers.html)
   * ------------------------------------------------------------------ */
  function storyHtml(s) {
    var person = has(D.PEOPLE, s.person) ? D.PEOPLE[s.person] : { name: '', town: '' };
    var course = courseById(s.course);
    var stats = s.stats.map(function (st) {
      return '<div class="border-t border-rule pt-2"><dt class="text-[13px] font-semibold tracking-[0.12em] text-muted uppercase">' + escapeHtml(st.label) + '</dt><dd class="mt-0.5 font-serif text-[1.9rem] leading-none font-medium tnum">' + escapeHtml(st.value) + '</dd></div>';
    }).join('');
    return '<li class="grid gap-6 border-t border-ink py-10 md:grid-cols-[13rem_1fr] md:gap-10" data-story="' + s.id + '">' +
      '<div class="flex items-center gap-4 md:block">' +
        '<span class="block size-20 shrink-0 md:size-40">' + portraitSvg(s.person, 'size-full') + '</span>' +
        '<div class="md:mt-4"><p class="font-semibold">' + escapeHtml(person.name) + '</p><p class="text-[15px] text-muted">' + escapeHtml(person.town) + '</p>' +
        '<p class="mt-2"><span class="chip">' + escapeHtml(D.SUBJECTS[s.type]) + '</span></p></div>' +
      '</div>' +
      '<div class="min-w-0">' +
        '<p class="meta">On Chalkwell since ' + s.since + '</p>' +
        '<h3 class="mt-2 font-serif text-[2rem] leading-tight font-medium">' + escapeHtml(s.business) + '</h3>' +
        '<p class="mt-4 max-w-3xl text-ink-soft">' + escapeHtml(s.summary) + '</p>' +
        '<blockquote class="mt-6 max-w-3xl border-l-2 border-mulberry pl-5"><p class="font-serif text-[1.45rem] leading-snug italic">“' + escapeHtml(s.quote) + '”</p></blockquote>' +
        '<dl class="mt-7 grid max-w-3xl grid-cols-3 gap-4 sm:gap-6">' + stats + '</dl>' +
        (course ? '<p class="mt-6 text-[15px]"><a class="link" href="courses.html?course=' + course.id + '">' + escapeHtml(course.title) + '</a> <span class="text-muted">· ' + (course.format === 'cohort' ? 'live cohort' : 'self-paced') + ', ' + money(course.price) + '</span></p>' : '') +
      '</div></li>';
  }
  function storyLabel(n, type) {
    return type === 'all' ? 'All ' + plural(n, 'story', 'stories') : plural(n, 'story', 'stories') + ' from ' + D.SUBJECT_TEACHERS[type];
  }
  function initStories() {
    var list = $('[data-story-list]');
    if (!list) return;
    var type = params.get('type');
    if (!has(D.SUBJECTS, type)) type = 'all';
    function render(focus) {
      var shown = D.STORIES.filter(function (s) { return type === 'all' || s.type === type; });
      list.innerHTML = shown.map(storyHtml).join('');
      $$('[data-type-filter]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-type-filter') === type ? 'true' : 'false'); });
      var label = storyLabel(shown.length, type);
      $$('[data-story-count]').forEach(function (el) { el.textContent = label; });
      if (focus) announce(label);
    }
    $$('[data-type-filter]').forEach(function (b) {
      var t = b.getAttribute('data-type-filter');
      var n = t === 'all' ? D.STORIES.length : D.STORIES.filter(function (s) { return s.type === t; }).length;
      var c = $('.count', b);
      if (c) c.textContent = String(n);
      b.addEventListener('click', function () {
        type = has(D.SUBJECTS, t) ? t : 'all';
        setParams({ type: type === 'all' ? null : type });
        render(true);
      });
    });
    render(false);
  }

  /* ------------------------------------------------------------------
   * 11. Course showcase (courses.html): subject, format, search, details dialog. ?subject= ?format= ?q= ?course=
   * ------------------------------------------------------------------ */
  function courseLength(c) { return c.format === 'cohort' ? plural(c.weeks, 'week') + ', live' : plural(c.lessons, 'lesson') + ', any pace'; }
  function initCourses() {
    var list = $('[data-course-list]');
    if (!list) return;
    var search = $('#course-search');
    var subject = params.get('subject');
    if (!has(D.SUBJECTS, subject)) subject = 'all';
    var format = params.get('format');
    if (!has(D.FORMATS, format)) format = 'all';
    var q = (params.get('q') || '').slice(0, 60);
    search.value = q;
    var dialog = $('#course-dialog');
    var lastOpener = null;

    function matchesQuery(c) {
      if (!q.trim()) return true;
      var hay = (c.title + ' ' + c.blurb + ' ' + personName(c.teacher) + ' ' + D.SUBJECTS[c.subject] + ' ' + c.level + ' ' + c.modules.join(' ')).toLowerCase();
      return q.toLowerCase().trim().split(/\s+/).every(function (w) { return hay.indexOf(w) !== -1; });
    }
    function matches(c, ignoreSubject) {
      if (!ignoreSubject && subject !== 'all' && c.subject !== subject) return false;
      if (format !== 'all' && c.format !== format) return false;
      return matchesQuery(c);
    }
    function countLabel(n) {
      var noun = n === 1 ? 'course' : 'courses';
      var adj = format === 'cohort' ? 'live cohort ' : format === 'self' ? 'self-paced ' : '';
      return num(n) + ' ' + adj + noun + (subject === 'all' ? '' : ' in ' + D.SUBJECTS[subject]) + (q.trim() ? ' matching “' + q.trim() + '”' : '');
    }
    function card(c) {
      var next = c.format === 'cohort' ? courseStarts(c, 1)[0] : null;
      return '<li><article class="group flex h-full flex-col border border-rule bg-card transition hover:border-ink">' +
        '<div class="border-b border-rule">' + coverSvg(c.art, c.bg, 'block h-auto w-full') + '</div>' +
        '<div class="flex flex-1 flex-col p-5">' +
          '<p class="flex flex-wrap items-center gap-x-3 gap-y-1"><span class="meta text-mulberry">' + escapeHtml(D.SUBJECTS[c.subject]) + '</span><span class="text-[13px] text-muted">' + escapeHtml(c.level) + '</span></p>' +
          '<h2 class="mt-2 font-serif text-[1.45rem] leading-tight font-semibold">' + escapeHtml(c.title) + '</h2>' +
          '<p class="mt-2 flex items-center gap-2.5 text-[15px] text-ink-soft"><span class="block size-8 shrink-0">' + portraitSvg(c.teacher, 'size-full') + '</span>' + escapeHtml(personName(c.teacher)) + '</p>' +
          '<p class="mt-3 text-[15.5px] text-ink-soft">' + escapeHtml(c.blurb) + '</p>' +
          '<div class="mt-auto pt-5"><p class="flex items-baseline justify-between gap-3 border-t border-rule pt-3 text-[15px]"><span class="text-ink-soft">' + (c.format === 'cohort' ? 'Live cohort' : 'Self-paced') + ' · ' + courseLength(c).split(',')[0] + '</span><span class="font-serif text-xl font-semibold tnum">' + money(c.price) + '</span></p>' +
          (next ? '<p class="mt-1 text-sm text-muted">Next cohort ' + shortDay(next.day) + ' · <span class="' + (next.left <= 3 ? 'font-semibold text-mulberry' : '') + '">' + plural(next.left, 'seat') + ' left</span></p>' : '<p class="mt-1 text-sm text-muted">Start any day · lifetime access</p>') +
          '<button type="button" class="btn-rule btn-sm mt-4 w-full" data-course="' + c.id + '" aria-haspopup="dialog">Course details<span class="sr-only">: ' + escapeHtml(c.title) + '</span></button></div>' +
        '</div></article></li>';
    }
    function render() {
      var shown = D.COURSES.filter(function (c) { return matches(c, false); });
      list.innerHTML = shown.map(card).join('');
      var empty = $('[data-course-empty]');
      if (empty) empty.hidden = shown.length > 0;
      $$('[data-course-count]').forEach(function (el) { el.textContent = countLabel(shown.length); });
      $$('[data-subject]').forEach(function (b) {
        var k = b.getAttribute('data-subject');
        b.setAttribute('aria-pressed', k === subject ? 'true' : 'false');
        var n = D.COURSES.filter(function (c) { return (k === 'all' || c.subject === k) && matches(c, true); }).length;
        var cnt = $('.count', b);
        if (cnt) cnt.textContent = String(n);
      });
      $$('[data-format]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-format') === format ? 'true' : 'false'); });
    }
    var bar = $('[data-subject-bar]');
    if (bar) {
      bar.innerHTML = ['all'].concat(Object.keys(D.SUBJECTS)).map(function (k) {
        return '<button type="button" class="filter-btn" data-subject="' + k + '" aria-pressed="false">' + (k === 'all' ? 'All subjects' : escapeHtml(D.SUBJECTS[k])) + ' <span class="count">0</span></button>';
      }).join('');
      bar.addEventListener('click', function (e) {
        var b = e.target.closest('[data-subject]');
        if (!b) return;
        var k = b.getAttribute('data-subject');
        subject = has(D.SUBJECTS, k) ? k : 'all';
        setParams({ subject: subject === 'all' ? null : subject });
        render();
        announce($('[data-course-count]').textContent);
      });
    }
    $$('[data-format]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-format');
        format = has(D.FORMATS, k) ? k : 'all';
        setParams({ format: format === 'all' ? null : format });
        render();
        announce($('[data-course-count]').textContent);
      });
    });
    var debounce = null;
    search.addEventListener('input', function () {
      q = search.value.slice(0, 60);
      setParams({ q: q.trim() || null });
      render();
      clearTimeout(debounce);
      debounce = setTimeout(function () { announce($('[data-course-count]').textContent); }, 600);
    });
    $$('[data-course-clear]').forEach(function (clear) {
      clear.addEventListener('click', function () {
        q = ''; subject = 'all'; format = 'all'; search.value = '';
        setParams({ q: null, subject: null, format: null });
        render();
        search.focus();
      });
    });

    function openCourse(c, opener) {
      if (!dialog) return;
      lastOpener = opener || null;
      $('[data-dlg-cover]', dialog).innerHTML = coverSvg(c.art, c.bg, 'block h-auto w-full');
      $('#course-dialog-title').textContent = c.title;
      $('[data-dlg-subject]', dialog).textContent = D.SUBJECTS[c.subject] + ' · ' + c.level;
      $('[data-dlg-teacher]', dialog).textContent = personName(c.teacher);
      $('[data-dlg-town]', dialog).textContent = has(D.PEOPLE, c.teacher) ? D.PEOPLE[c.teacher].town : '';
      $('[data-dlg-portrait]', dialog).innerHTML = portraitSvg(c.teacher, 'size-full');
      $('[data-dlg-blurb]', dialog).textContent = c.blurb;
      $('[data-dlg-format]', dialog).textContent = D.FORMATS[c.format];
      $('[data-dlg-length]', dialog).textContent = c.format === 'cohort' ? plural(c.weeks, 'week') + ', ' + plural(c.seats, 'seat') : 'At your own pace';
      $('[data-dlg-lessons]', dialog).textContent = plural(c.lessons, 'lesson') + ', ' + plural(c.hours, 'hour');
      $('[data-dlg-price]', dialog).textContent = money(c.price);
      $('[data-dlg-modules]', dialog).innerHTML = c.modules.map(function (m, i) {
        return '<li class="grid grid-cols-[1.75rem_1fr] border-t border-rule py-2"><span class="font-serif text-mulberry italic">' + (i + 1) + '</span><span>' + escapeHtml(m) + '</span></li>';
      }).join('');
      var starts = courseStarts(c, 3);
      var when = $('[data-dlg-starts]', dialog);
      when.innerHTML = starts.length
        ? starts.map(function (s) { return '<li class="flex items-baseline justify-between gap-3 border-t border-rule py-2"><span class="font-semibold">' + longDate(s.day) + '</span><span class="text-sm ' + (s.left <= 3 ? 'font-semibold text-mulberry' : 'text-muted') + '">' + plural(s.left, 'seat') + ' left</span></li>'; }).join('')
        : '<li class="border-t border-rule py-2 text-ink-soft">Self-paced: students start the day they enroll and keep access for good.</li>';
      $('[data-dlg-starts-title]', dialog).textContent = starts.length ? 'Next cohorts' : 'When it starts';
      if (typeof dialog.showModal === 'function') { if (!dialog.open) dialog.showModal(); } else dialog.setAttribute('open', '');
      setParams({ course: c.id });
    }
    list.addEventListener('click', function (e) {
      var b = e.target.closest('[data-course]');
      if (!b) return;
      var c = courseById(b.getAttribute('data-course'));
      if (c) openCourse(c, b);
    });
    if (dialog) {
      $$('[data-dlg-close]', dialog).forEach(function (b) { b.addEventListener('click', function () { dialog.close(); }); });
      dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
      dialog.addEventListener('close', function () {
        setParams({ course: null });
        if (lastOpener && document.body.contains(lastOpener)) lastOpener.focus();
        else { var b = $('[data-course="' + dialog.getAttribute('data-last') + '"]'); if (b) b.focus(); }
      });
    }
    afterRestore(function () { search.value = q; });
    render();
    var deep = courseById(params.get('course'));
    if (deep) {
      dialog.setAttribute('data-last', deep.id);
      openCourse(deep, $('[data-course="' + deep.id + '"]'));
    }
  }

  /* ------------------------------------------------------------------
   * 12. Guides (guides.html): topic filter and newsletter form
   * ------------------------------------------------------------------ */
  function authorOf(g) {
    if (has(D.GUEST_AUTHORS, g.author)) return D.GUEST_AUTHORS[g.author].name + ', guest';
    return personName(g.author);
  }
  function initGuides() {
    var list = $('[data-guide-list]');
    if (!list) return;
    var topic = params.get('topic');
    if (!has(D.GUIDE_TOPICS, topic)) topic = 'all';
    function render(focus) {
      var shown = D.GUIDES.filter(function (g) { return topic === 'all' || g.topic === topic; });
      list.innerHTML = shown.map(function (g) {
        var day = parseIso(g.date);
        return '<li class="grid gap-x-8 gap-y-2 border-t border-rule py-7 sm:grid-cols-[6rem_1fr]" id="guide-' + g.id + '">' +
          '<p class="font-serif text-[2.4rem] leading-none font-medium text-mulberry italic tnum">' + g.no + '</p>' +
          '<div class="min-w-0"><p class="flex flex-wrap gap-x-3 gap-y-1 text-[13px] font-semibold tracking-[0.12em] text-muted uppercase"><span>' + escapeHtml(D.GUIDE_TOPICS[g.topic]) + '</span><span aria-hidden="true">·</span><time datetime="' + g.date + '">' + fullDate(day) + '</time><span aria-hidden="true">·</span><span>' + g.minutes + ' min read</span></p>' +
          '<h3 class="mt-2 font-serif text-[1.6rem] leading-tight font-semibold">' + escapeHtml(g.title) + '</h3>' +
          '<p class="mt-2 max-w-2xl text-ink-soft">' + escapeHtml(g.dek) + '</p>' +
          '<p class="mt-2 text-[15px] text-muted">By ' + escapeHtml(authorOf(g)) + '</p></div></li>';
      }).join('');
      $$('[data-topic-filter]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-topic-filter') === topic ? 'true' : 'false'); });
      var label = plural(shown.length, 'guide') + (topic === 'all' ? '' : ' on ' + D.GUIDE_TOPICS[topic].toLowerCase());
      $$('[data-guide-count]').forEach(function (el) { el.textContent = label; });
      if (focus) announce('Showing ' + label);
    }
    $$('[data-topic-filter]').forEach(function (b) {
      var t = b.getAttribute('data-topic-filter');
      var c = $('.count', b);
      if (c) c.textContent = String(t === 'all' ? D.GUIDES.length : D.GUIDES.filter(function (g) { return g.topic === t; }).length);
      b.addEventListener('click', function () {
        topic = has(D.GUIDE_TOPICS, t) ? t : 'all';
        setParams({ topic: topic === 'all' ? null : topic });
        render(true);
      });
    });
    render(false);
  }
  // The newsletter goes out on the first Thursday of each month; the next one strictly after today.
  function nextLetterDay() {
    var p = ymdOf(TODAY);
    for (var k = 0; k < 3; k++) {
      var y = p.y + Math.floor((p.m - 1 + k) / 12), m = ((p.m - 1 + k) % 12) + 1;
      var first = dayNumber(y, m, 1);
      var thu = first + ((4 - weekdayOf(first) + 7) % 7);
      if (thu > TODAY) return thu;
    }
    return TODAY + 7;
  }
  function initLetter() {
    $$('[data-letter-date]').forEach(function (el) { el.textContent = longDate(nextLetterDay()); });
    var form = $('[data-subscribe-form]');
    if (!form) return;
    setupForm(form, { email: emailCheck }, function () {
      var ok = $('[data-subscribe-success]');
      form.hidden = true;
      if (ok) { ok.hidden = false; ok.focus(); }
    });
  }

  /* ------------------------------------------------------------------
   * 13. Support hours note (company.html, start.html)
   * ------------------------------------------------------------------ */
  function initSupportStatus() {
    var els = $$('[data-support-status]');
    if (!els.length) return;
    var open = hm(D.COMPANY.supportHours.open), close = hm(D.COMPANY.supportHours.close);
    var isOpen = isBusinessDay(TODAY) && NOW_MIN >= open && NOW_MIN < close;
    var text;
    if (isOpen) text = 'Teacher support is open now, until ' + clock12(close) + ' Eastern.';
    else {
      var next = isBusinessDay(TODAY) && NOW_MIN < open ? TODAY : businessDaysAfter(TODAY, 1)[0];
      var when = next === TODAY ? 'today' : next === TODAY + 1 ? 'tomorrow' : WEEKDAYS[weekdayOf(next)];
      text = 'Teacher support opens ' + when + ' at ' + clock12(open) + ' Eastern.';
    }
    els.forEach(function (el) {
      el.textContent = text;
      var dot = el.previousElementSibling;
      if (dot && dot.hasAttribute('data-support-dot')) { dot.classList.toggle('bg-sage', isOpen); dot.classList.toggle('bg-ochre', !isOpen); }
    });
  }

  /* ------------------------------------------------------------------
   * 14. Form helper
   * setupForm(form, checks, onSuccess): checks is { fieldName: function (value, form) -> error message or '' }.
   * To connect a real endpoint (for example Formspree), send the data where onSuccess is called and show the
   * success state only when the service answers OK:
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
    Object.keys(checks).forEach(function (name) {
      var f = fieldOf(name);
      if (!f) return;
      var els = isGroup(f) ? Array.prototype.slice.call(f) : [f];
      els.forEach(function (el) {
        // Clear an error as soon as the value is fixed (while typing), so nothing moves when focus leaves the field.
        el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') === 'true' && !checks[name](valueOf(fieldOf(name)), form)) setError(name, ''); });
        el.addEventListener('blur', function () { if (el.value && el.type !== 'radio' && el.getAttribute('aria-invalid') !== 'true') check(name); });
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
        if (el && el.focus && el.type !== 'hidden') el.focus();
        else {
          var err = errorEl(first);
          var target = $('[data-focus-for="' + first + '"]', form);
          if (target) target.focus();
          if (err) err.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
        }
        announce('Please check the highlighted fields.');
        return;
      }
      onSuccess(form);
    });
  }
  function required(label) { return function (v) { return v ? '' : 'Enter ' + label + '.'; }; }
  function emailCheck(v) {
    if (!v) return 'Enter your email address.';
    return EMAIL_RE.test(v) ? '' : 'Enter an email address like name@yourstudio.example.';
  }

  /* ------------------------------------------------------------------
   * 15. Start teaching: walkthrough slot picker and form (start.html)
   * Slots are WALK_TIMES (Eastern) on the next WALK_DAYS business days after today: never today, never a weekend,
   * a US federal holiday or a CLOSED_DAYS date. Some slots show as taken, by a fixed pattern per date.
   * ------------------------------------------------------------------ */
  function slotTaken(day, i) { return ((day * 29 + i * 13) % 7) < 2; }
  function walkDays() {
    return businessDaysAfter(TODAY, D.WALK_DAYS).map(function (day) {
      var slots = D.WALK_TIMES.map(function (t, i) { return { time: t, taken: slotTaken(day, i) }; });
      // Keep at least three open slots each day.
      var open = slots.filter(function (s) { return !s.taken; }).length;
      for (var i = 0; open < 3 && i < slots.length; i++) if (slots[i].taken) { slots[i].taken = false; open++; }
      return { day: day, slots: slots };
    });
  }

  function initStart() {
    var form = $('[data-start-form]');
    if (!form) return;
    var days = walkDays();
    var dayBar = $('[data-walk-days]', form), timeBar = $('[data-walk-times]', form);
    var slotInput = form.elements.slot;
    var chosenDay = days[0].day, chosenTime = '';

    // From the pricing estimator: ?plan=
    var planParam = params.get('plan');
    var planNote = $('[data-start-plan]');
    if (planNote && has(PLAN_BY_ID, planParam)) {
      planNote.hidden = false;
      $('[data-start-plan-name]', planNote).textContent = PLAN_BY_ID[planParam].name;
      form.elements.plan.value = planParam;
    }
    // From a course or story: ?subject=
    var subj = params.get('subject');
    var subjSel = form.elements.subject;
    if (has(D.SUBJECTS, subj)) subjSel.value = subj;
    Array.prototype.forEach.call(subjSel.options, function (o) { o.defaultSelected = o.value === subjSel.value; });

    function renderDays() {
      dayBar.innerHTML = days.map(function (d) {
        var p = ymdOf(d.day), open = d.slots.filter(function (s) { return !s.taken; }).length;
        return '<button type="button" class="day-btn" data-day="' + d.day + '" aria-pressed="' + (d.day === chosenDay ? 'true' : 'false') + '">' +
          '<span class="text-[11px] font-semibold tracking-[0.14em] uppercase opacity-80">' + WEEKDAYS[weekdayOf(d.day)].slice(0, 3) + '</span>' +
          '<span class="font-serif text-[1.05rem] leading-none font-semibold sm:text-xl">' + MONTHS[p.m - 1].slice(0, 3) + ' ' + p.d + '</span><span class="sr-only">, ' + plural(open, 'open time') + '</span></button>';
      }).join('');
    }
    function renderTimes() {
      var d = null;
      days.forEach(function (x) { if (x.day === chosenDay) d = x; });
      var date = function (t) { var p = ymdOf(d.day), m = hm(t); return zonedToDate(p.y, p.m, p.d, Math.floor(m / 60), m % 60, ZONE); };
      timeBar.innerHTML = d.slots.map(function (s) {
        var when = clock12(hm(s.time));
        return '<button type="button" class="slot tnum" data-time="' + s.time + '"' + (s.taken ? ' disabled aria-label="' + when + ', taken"' : ' aria-pressed="' + (s.time === chosenTime ? 'true' : 'false') + '"') + '>' + when + '</button>';
      }).join('');
      var note = $('[data-zone-note]', form);
      if (note) {
        var sample = date(d.slots[0].time);
        var eastern = zoneAbbr(sample, ZONE) || 'Eastern';
        var visitorAbbr = zoneAbbr(sample, VISITOR_ZONE);
        note.textContent = 'Times are Eastern (' + eastern + '), ' + D.WALK_LENGTH_MIN + ' minutes on video.' +
          (visitorAbbr && visitorAbbr !== eastern ? ' ' + clock12(hm(d.slots[0].time)) + ' Eastern is ' + timeIn(sample, VISITOR_ZONE).replace(' AM', ' a.m.').replace(' PM', ' p.m.') + ' your time (' + visitorAbbr + ').' : '');
      }
    }
    function renderChoice() {
      var out = $('[data-slot-summary]', form);
      slotInput.value = chosenTime ? isoOf(chosenDay) + 'T' + chosenTime : '';
      if (out) out.textContent = chosenTime ? longDate(chosenDay) + ' at ' + clock12(hm(chosenTime)) + ' Eastern' : 'No time picked yet';
    }
    dayBar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-day]');
      if (!b) return;
      chosenDay = Number(b.getAttribute('data-day'));
      chosenTime = '';
      renderDays(); renderTimes(); renderChoice();
      var fresh = $('[data-day="' + chosenDay + '"]', dayBar);
      if (fresh) fresh.focus();
    });
    timeBar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-time]');
      if (!b || b.disabled) return;
      chosenTime = b.getAttribute('data-time');
      renderTimes(); renderChoice();
      var fresh = $('[data-time="' + chosenTime + '"]', timeBar);
      if (fresh) fresh.focus();
      var err = $('[data-error-for="slot"]', form);
      if (err) { err.hidden = true; err.textContent = ''; }
      announce('Picked ' + longDate(chosenDay) + ' at ' + clock12(hm(chosenTime)) + ' Eastern');
    });

    // Message counter
    var msg = form.elements.message, counter = $('[data-msg-count]', form);
    function count() { if (counter) counter.textContent = msg.value.length + ' / ' + msg.maxLength; }
    msg.addEventListener('input', count);

    setupForm(form, {
      slot: function () { return slotInput.value ? '' : 'Pick a day and a time for the walkthrough.'; },
      firstName: required('your first name'),
      lastName: required('your last name'),
      email: emailCheck,
      subject: function (v) { return v ? '' : 'Choose what you teach.'; },
      teaching: function (v) { return v ? '' : 'Choose how you teach today.'; }
    }, function () {
      var first = form.elements.firstName.value.trim();
      var ok = $('[data-start-success]');
      $('[data-ok-name]', ok).textContent = first;
      $('[data-ok-when]', ok).textContent = longDate(chosenDay) + ' at ' + clock12(hm(chosenTime)) + ' Eastern';
      $('[data-ok-ref]', ok).textContent = refCode('CW');
      $('[data-ok-email]', ok).textContent = form.elements.email.value.trim();
      var sv = form.elements.subject.value;
      $('[data-ok-subject]', ok).textContent = has(D.SUBJECTS, sv) ? D.SUBJECTS[sv] : 'Something else';
      form.hidden = true;
      ok.hidden = false;
      ok.focus();
      window.scrollTo({ top: Math.max(0, ok.getBoundingClientRect().top + window.scrollY - 110), behavior: reduceMotion ? 'auto' : 'smooth' });
    });

    var again = $('[data-start-again]');
    if (again) again.addEventListener('click', function () {
      form.reset();
      chosenTime = '';
      renderTimes(); renderChoice(); count();
      $('[data-start-success]').hidden = true;
      form.hidden = false;
      form.elements.firstName.focus();
    });

    afterRestore(function () {
      resetControls('[data-start-form] input:not([type="hidden"]), [data-start-form] textarea, [data-start-form] select');
      count();
    });
    renderDays(); renderTimes(); renderChoice(); count();
  }

  /* ------------------------------------------------------------------
   * 16. Boot
   * ------------------------------------------------------------------ */
  function boot() {
    initMenu();
    initHeader();
    initDates();
    initArt();
    initBuilder();
    initCohorts();
    initRevenue();
    initPricing();
    initStories();
    initCourses();
    initGuides();
    initLetter();
    initSupportStatus();
    initStart();
    initReveal();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
