/* Cairnly — site script
 * Vanilla JavaScript, no dependencies. Content and settings live in assets/js/data.js (window.CAIRNLY).
 * Sections:
 *  1. Settings that aren't content (storage keys, the ?now= preview switch)
 *  2. Helpers (formatting, safe storage, URL parameters, announcements)
 *  3. Time: Eastern "today", federal holidays, business days
 *  4. Menu, header, scroll reveal, copyright year and date fills
 *  5. Drawn art: avatars, customer logos, integration tiles, resource covers
 *  6. Pipeline board (index.html)
 *  7. Forecast and quota calculator (product.html)
 *  8. Pricing: billing switch and seat estimator (pricing.html)
 *  9. Customer stories (customers.html)
 * 10. Integrations directory (integrations.html)
 * 11. Resources filter (resources.html)
 * 12. Support hours note (company.html, demo.html)
 * 13. Form helper and the Monday note signup (resources.html)
 * 14. Book a demo: slot picker and form (demo.html)
 * 15. Boot
 */
(function () {
  'use strict';

  var D = window.CAIRNLY;
  if (!D) return;

  /* ------------------------------------------------------------------
   * 1. Settings
   * ------------------------------------------------------------------ */
  // localStorage keys. Values are validated when read (see DOCS.md, "Saved data").
  var KEYS = {
    board: 'cairnly:board', // { v: 1, deals: [{ id, name, company, value, close: 'YYYY-MM-DD', stage, owner }] } from the home pipeline board
    seats: 'cairnly:seats'  // { billing, plan, seats } from the pricing seat estimator
  };

  // Everything a visitor reads as "upcoming" is worked out from today in Eastern time: sample close dates on the
  // pipeline board, the forecast months, the trial end date, demo slots, the next Monday note and the support note.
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
  // "$14,800"; amounts with cents keep them: "$29.50".
  function money(n) {
    var cents = Math.round(Math.abs(n) * 100);
    var whole = Math.floor(cents / 100), rest = cents % 100;
    return (n < 0 ? '−$' : '$') + groupThousands(String(whole)) + (rest ? '.' + (rest < 10 ? '0' : '') + rest : '');
  }
  // "$1.2M", "$960k", "$4,600" for tight spaces.
  function moneyShort(n) {
    if (n >= 1e6) return '$' + (Math.round(n / 1e5) / 10) + 'M';
    if (n >= 1e5) return '$' + Math.round(n / 1e3) + 'k';
    return money(n);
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
  // A reference like "CL-4821" (four digits, never starting with 0).
  function refCode(prefix) { return prefix + '-' + (1000 + Math.floor(Math.random() * 9000)); }
  // Whole dollars typed as "12500", "12,500" or "$12,500". Returns null when it isn't one.
  function parseDollars(s) {
    var t = String(s || '').trim().replace(/^\$/, '').replace(/,/g, '');
    if (!/^\d{1,9}$/.test(t)) return null;
    return parseInt(t, 10);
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
  function daysInMonth(y, m) { return dayNumber(y, m + 1, 1) - dayNumber(y, m, 1); }
  // The first day of the month `k` months after the month of `day`.
  function monthStart(day, k) {
    var p = ymdOf(day), idx = p.m - 1 + (k || 0);
    return dayNumber(p.y + Math.floor(idx / 12), ((idx % 12) + 12) % 12 + 1, 1);
  }
  function monthEnd(day) { var p = ymdOf(day); return dayNumber(p.y, p.m, daysInMonth(p.y, p.m)); }
  function longDate(day) { var p = ymdOf(day); return WEEKDAYS[weekdayOf(day)] + ', ' + MONTHS[p.m - 1] + ' ' + p.d; }
  function shortDay(day) { var p = ymdOf(day); return WEEKDAYS[weekdayOf(day)].slice(0, 3) + ', ' + MONTHS[p.m - 1].slice(0, 3) + ' ' + p.d; }
  function monthDay(day) { var p = ymdOf(day); return MONTHS[p.m - 1].slice(0, 3) + ' ' + p.d; }
  function fullDate(day) { var p = ymdOf(day); return MONTHS[p.m - 1].slice(0, 3) + ' ' + p.d + ', ' + p.y; }
  function monthYear(day) { var p = ymdOf(day); return MONTHS[p.m - 1] + ' ' + p.y; }
  function isoOf(day) { var p = ymdOf(day); return p.y + '-' + pad(p.m) + '-' + pad(p.d); }
  function parseIso(s) {
    var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(typeof s === 'string' ? s : '');
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    if (mo < 1 || mo > 12 || d < 1 || d > daysInMonth(y, mo)) return null;
    return dayNumber(y, mo, d);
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
  // The business day on or before `day`.
  function businessDayOnOrBefore(day) {
    while (!isBusinessDay(day)) day -= 1;
    return day;
  }
  function businessDaysIn(start, end) {
    var n = 0;
    for (var d = start; d <= end; d++) if (isBusinessDay(d)) n++;
    return n;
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

  function initDates() {
    $$('[data-year]').forEach(function (el) { el.textContent = String(NOW_PARTS.y); });
    // Free trial: TRIAL_DAYS from today, e.g. "Sunday, December 20".
    $$('[data-trial-end]').forEach(function (el) { el.textContent = longDate(TODAY + D.TRIAL_DAYS); });
    $$('[data-trial-days]').forEach(function (el) { el.textContent = String(D.TRIAL_DAYS); });
    // The current month, e.g. "December".
    $$('[data-this-month]').forEach(function (el) { el.textContent = MONTHS[NOW_PARTS.m - 1]; });
  }

  /* ------------------------------------------------------------------
   * 5. Drawn art: avatars, customer logos, integration tiles, resource covers
   * ------------------------------------------------------------------ */
  var HAIR = {
    // [behind the head, in front of the head]
    crop: ['', '<path d="M21.5 25c0-7.5 4.5-12 10.5-12s10.5 4.5 10.5 12c-3-3.5-6.5-5-10.5-5s-7.5 1.5-10.5 5z"/>'],
    waves: ['', '<path d="M21 27c-1-9 4-15 11-15 7.5 0 12 6 11 15-2-4-4-6-7-6-2 1.5-5 1.5-7 0-3 0-6 2-8 6z"/>'],
    bun: ['<circle cx="32" cy="10.5" r="6"/>', '<path d="M21 27c0-9 4.5-14.5 11-14.5S43 18 43 27c-3-4.5-6.5-6.5-11-6.5S24 22.5 21 27z"/>'],
    long: ['<path d="M19.5 29c0-11 5-17.5 12.5-17.5S44.5 18 44.5 29v19h-5.5V31h-14v17h-5.5z"/>', '<path d="M21 27c0-9 4.5-14.5 11-14.5S43 18 43 27c-4-4.5-8-6.5-12.5-6.5-3 0-6.5 2.5-9.5 6.5z"/>'],
    curls: ['<g><circle cx="21.5" cy="21" r="6"/><circle cx="28" cy="14.5" r="6.5"/><circle cx="36" cy="14.5" r="6.5"/><circle cx="42.5" cy="21" r="6"/><circle cx="20" cy="29" r="5"/><circle cx="44" cy="29" r="5"/></g>', '<path d="M23 22c3-3 6-4 9-4s6 1 9 4c-2-1-5-1.5-9-1.5s-7 .5-9 1.5z"/>'],
    bob: ['<path d="M19.5 32c-1-12.5 4.5-20 12.5-20s13.5 7.5 12.5 20c0 4-1 6-2.5 7H22c-1.5-1-2.5-3-2.5-7z"/>', '<path d="M21 27c1-8.5 5-13 11-13s10 4.5 11 13c-3-3.5-7-5-11-5.5-4 .5-8 2-11 5.5z"/>'],
    beard: ['', '<path d="M21.5 25c0-8 4.5-12 10.5-12s10.5 4 10.5 12c-2.5-3.5-6-5-10.5-5S24 21.5 21.5 25z"/><path d="M21.6 31.5c0 8 4.5 11.5 10.4 11.5s10.4-3.5 10.4-11.5c-1.2 2.4-3 3.8-5 3.8-1.6-1.3-3.2-1.8-5.4-1.8s-3.8.5-5.4 1.8c-2 0-3.8-1.4-5-3.8z"/>'],
    shaved: ['', '<path d="M21.8 25.5c.4-7 4.6-11 10.2-11s9.8 4 10.2 11c-2.6-2.6-6.2-3.8-10.2-3.8s-7.6 1.2-10.2 3.8z" opacity=".85"/>']
  };
  var gradId = 0;
  // A drawn avatar from PEOPLE[id].avatar. Returns an SVG string.
  function avatarSvg(id, cls) {
    var person = has(D.PEOPLE, id) ? D.PEOPLE[id] : null;
    var a = person ? person.avatar : { skin: '#e3b894', hair: '#3a261b', style: 'crop', top: '#2f55d4', bg: ['#dff3fe', '#ece9ff'] };
    var hair = has(HAIR, a.style) ? HAIR[a.style] : HAIR.crop;
    var g = 'av' + (++gradId);
    return '<svg viewBox="0 0 64 64" class="' + (cls || 'size-14') + ' rounded-full" aria-hidden="true">' +
      '<defs><linearGradient id="' + g + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + a.bg[0] + '"/><stop offset="1" stop-color="' + a.bg[1] + '"/></linearGradient></defs>' +
      '<circle cx="32" cy="32" r="32" fill="url(#' + g + ')"/>' +
      '<g fill="' + a.hair + '">' + hair[0] + '</g>' +
      '<path d="M10 64c2-11.5 10.5-18 22-18s20 6.5 22 18z" fill="' + a.top + '"/>' +
      '<path d="M27.5 38h9v9c-1.4 1.8-2.8 2.7-4.5 2.7s-3.1-.9-4.5-2.7z" fill="' + a.skin + '"/>' +
      '<ellipse cx="32" cy="29" rx="10.5" ry="12.3" fill="' + a.skin + '"/>' +
      '<g fill="' + a.hair + '">' + hair[1] + '</g>' +
      '<circle cx="28.2" cy="30" r="1.15" fill="#131a33"/><circle cx="35.8" cy="30" r="1.15" fill="#131a33"/>' +
      '<path d="M28.8 35.4c1.9 1.5 4.5 1.5 6.4 0" fill="none" stroke="#131a33" stroke-width="1.2" stroke-linecap="round"/>' +
      (a.glasses ? '<g fill="none" stroke="#131a33" stroke-width="1.1"><rect x="24.2" y="27" width="7.4" height="6" rx="2.6"/><rect x="32.4" y="27" width="7.4" height="6" rx="2.6"/><path d="M31.6 29.6h.8"/></g>' : '') +
      '</svg>';
  }
  function personName(id) { return has(D.PEOPLE, id) ? D.PEOPLE[id].name : ''; }
  function logoSvg(id, cls) {
    var l = has(D.LOGOS, id) ? D.LOGOS[id] : null;
    return '<svg viewBox="0 0 40 40" class="' + (cls || 'size-10') + '" aria-hidden="true">' + (l ? l.mark : '') + '</svg>';
  }
  function tileHtml(it, cls) {
    return '<span class="grid ' + cls + ' shrink-0 place-items-center rounded-2xl shadow-[inset_0_-2px_0_rgba(0,0,0,.12)]" style="background:' + it.bg + '"><svg viewBox="0 0 40 40" class="size-[72%]" aria-hidden="true">' + it.mark + '</svg></span>';
  }

  // Resource covers: inner SVG for a 160×100 box, one drawing per resource, on a soft gradient per type.
  var COVER_BG = {
    guide: ['#dff3fe', '#ece9ff'],
    template: ['#d9f7f1', '#dff3fe'],
    checklist: ['#fff4d6', '#ffe9e1'],
    talk: ['#ece9ff', '#ffe9e1']
  };
  var CARD = function (x, y, w, h, fill) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" fill="' + (fill || '#fff') + '"/>'; };
  var COVERS = {
    stages: CARD(14, 22, 30, 56) + CARD(50, 22, 30, 56) + CARD(86, 22, 30, 56) + CARD(122, 22, 24, 56) +
      '<g fill="#38bdf8"><rect x="19" y="30" width="20" height="9" rx="3"/><rect x="19" y="43" width="20" height="9" rx="3" opacity=".5"/></g><g fill="#2dd4bf"><rect x="55" y="30" width="20" height="9" rx="3"/></g><g fill="#7c6cf6"><rect x="91" y="30" width="20" height="9" rx="3"/><rect x="91" y="43" width="20" height="9" rx="3" opacity=".5"/><rect x="91" y="56" width="20" height="9" rx="3" opacity=".3"/></g><path d="M127 34l4 4 8-8" fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M40 86h80" stroke="#131a33" stroke-width="2" stroke-dasharray="2 5" stroke-linecap="round"/>',
    emails: '<g transform="rotate(-6 80 50)">' + CARD(30, 18, 86, 54) + '<path d="M30 24l43 26 43-26" fill="none" stroke="#2f55d4" stroke-width="2.4"/></g>' + CARD(52, 36, 86, 50, '#2f55d4') + '<path d="M62 50h50M62 58h62M62 66h40" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".9"/><circle cx="132" cy="34" r="10" fill="#ff9b7d"/><path d="M128 34h8M132 30v8" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>',
    forecast: CARD(18, 16, 124, 70) + '<path d="M30 70V58M48 70V50M66 70V44M84 70V38M102 70V34M120 70V26" stroke="#d6dcf0" stroke-width="10" stroke-linecap="round"/><path d="M30 64l18-8 18-4 18-8 18-6 18-10" fill="none" stroke="#5136d6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M102 38l18-10" stroke="#ff9b7d" stroke-width="3" stroke-dasharray="3 4" stroke-linecap="round"/><circle cx="120" cy="28" r="5" fill="#ff9b7d"/>',
    handoff: '<circle cx="54" cy="44" r="16" fill="#ff9b7d"/><circle cx="106" cy="44" r="16" fill="#2dd4bf"/><path d="M70 46h20" stroke="#131a33" stroke-width="3" stroke-linecap="round"/><path d="M84 40l6 6-6 6" fill="none" stroke="#131a33" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' + CARD(36, 68, 88, 22) + '<path d="M44 79l4 4 7-7" fill="none" stroke="#10b981" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M62 79h52" stroke="#131a33" stroke-width="2.4" stroke-linecap="round" opacity=".35"/>',
    notes: CARD(40, 10, 80, 84) + '<rect x="40" y="10" width="80" height="14" rx="6" fill="#0b7a6e"/><path d="M50 36h48M50 46h60M50 56h40M50 66h54M50 76h30" stroke="#131a33" stroke-width="2.4" stroke-linecap="round" opacity=".3"/><path d="M50 36h30" stroke="#0b7a6e" stroke-width="2.4" stroke-linecap="round"/><g transform="rotate(35 128 60)"><rect x="124" y="30" width="8" height="50" rx="2" fill="#ffc857"/><path d="M124 80h8l-4 8z" fill="#131a33"/></g>',
    territories: '<path d="M16 22l42-10 18 22-10 30-40 8z" fill="#2dd4bf" opacity=".85"/><path d="M58 12l50 6 6 34-38 12-10-30z" fill="#7c6cf6" opacity=".85"/><path d="M66 64l48-12 30 14-14 24-58-2z" fill="#ff9b7d" opacity=".9"/><path d="M114 18l28 8 2 40-30-14z" fill="#38bdf8" opacity=".85"/><g fill="#fff" stroke="#131a33" stroke-width="2"><circle cx="40" cy="42" r="5"/><circle cx="90" cy="38" r="5"/><circle cx="104" cy="76" r="5"/><circle cx="130" cy="44" r="5"/></g>',
    migrate: CARD(14, 24, 52, 56) + '<path d="M14 38h52M14 52h52M14 66h52M31 24v56M48 24v56" stroke="#10805a" stroke-width="1.6"/><path d="M74 52h20" stroke="#131a33" stroke-width="3" stroke-linecap="round"/><path d="M88 45l7 7-7 7" fill="none" stroke="#131a33" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' + CARD(102, 20, 44, 64) + '<circle cx="114" cy="34" r="6" fill="#7c6cf6"/><path d="M124 32h16M124 38h10" stroke="#131a33" stroke-width="2" stroke-linecap="round" opacity=".35"/><rect x="108" y="48" width="32" height="8" rx="3" fill="#2dd4bf"/><rect x="108" y="60" width="32" height="8" rx="3" fill="#38bdf8" opacity=".6"/><rect x="108" y="72" width="22" height="6" rx="3" fill="#ff9b7d" opacity=".7"/>',
    talk: CARD(22, 14, 116, 70, '#131a33') + '<circle cx="80" cy="44" r="16" fill="#ff9b7d"/><path d="M75 36l14 8-14 8z" fill="#fff"/><path d="M34 76h92" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".25"/><path d="M34 76h38" stroke="#2dd4bf" stroke-width="3" stroke-linecap="round"/><path d="M60 92h40" stroke="#131a33" stroke-width="4" stroke-linecap="round"/>',
    quota: '<circle cx="80" cy="50" r="34" fill="#fff"/><circle cx="80" cy="50" r="34" fill="none" stroke="#e2e6f0" stroke-width="10"/><path d="M80 16a34 34 0 0 1 32 46" fill="none" stroke="#5136d6" stroke-width="10" stroke-linecap="round"/><path d="M112 62a34 34 0 0 1-20 18" fill="none" stroke="#2dd4bf" stroke-width="10" stroke-linecap="round"/><circle cx="80" cy="50" r="8" fill="#ff9b7d"/><path d="M80 50l14-14" stroke="#131a33" stroke-width="3" stroke-linecap="round"/>',
    automations: CARD(12, 36, 36, 28) + CARD(62, 14, 36, 28) + CARD(62, 58, 36, 28) + CARD(112, 36, 36, 28) +
      '<path d="M48 50h7v-22h7M48 50h7v22h7M98 28h7v22h7M98 72h7V50" fill="none" stroke="#131a33" stroke-width="2" stroke-linejoin="round"/><circle cx="30" cy="50" r="6" fill="#ffc857"/><circle cx="80" cy="28" r="6" fill="#2dd4bf"/><circle cx="80" cy="72" r="6" fill="#ff9b7d"/><path d="M124 50l4 4 8-8" fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
    renewals: '<path d="M80 18a32 32 0 1 1-30 20" fill="none" stroke="#7c6cf6" stroke-width="8" stroke-linecap="round"/><path d="M42 26l8 12 12-8" fill="none" stroke="#7c6cf6" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>' + CARD(64, 36, 32, 30) + '<path d="M64 44h32" stroke="#ff9b7d" stroke-width="4"/><path d="M71 54h6M83 54h6M71 60h6" stroke="#131a33" stroke-width="2.4" stroke-linecap="round" opacity=".45"/>',
    weekly: CARD(28, 12, 104, 78) + '<g fill="none" stroke="#131a33" stroke-width="2"><rect x="40" y="26" width="10" height="10" rx="2.5"/><rect x="40" y="44" width="10" height="10" rx="2.5"/><rect x="40" y="62" width="10" height="10" rx="2.5"/></g><path d="M42 31l3 3 5-6M42 49l3 3 5-6" fill="none" stroke="#10b981" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M58 31h58M58 49h44M58 67h52" stroke="#131a33" stroke-width="3" stroke-linecap="round" opacity=".28"/><circle cx="126" cy="18" r="11" fill="#ffc857"/><path d="M126 12v6l4 3" fill="none" stroke="#131a33" stroke-width="2" stroke-linecap="round"/>'
  };
  function coverSvg(r, cls) {
    var bg = has(COVER_BG, r.type) ? COVER_BG[r.type] : COVER_BG.guide;
    var g = 'cv' + (++gradId);
    return '<svg viewBox="0 0 160 100" class="' + (cls || 'block h-auto w-full') + '" aria-hidden="true"><defs><linearGradient id="' + g + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + bg[0] + '"/><stop offset="1" stop-color="' + bg[1] + '"/></linearGradient></defs><rect width="160" height="100" fill="url(#' + g + ')"/>' + (has(COVERS, r.art) ? COVERS[r.art] : '') + '</svg>';
  }

  function initArt() {
    $$('[data-avatar]').forEach(function (el) {
      el.innerHTML = avatarSvg(el.getAttribute('data-avatar'), el.getAttribute('data-avatar-class') || 'size-full');
    });
    $$('[data-logo]').forEach(function (el) {
      el.innerHTML = logoSvg(el.getAttribute('data-logo'), el.getAttribute('data-logo-class') || 'size-full');
    });
    $$('[data-tile]').forEach(function (el) {
      var id = el.getAttribute('data-tile'), it = null;
      D.INTEGRATIONS.forEach(function (x) { if (x.id === id) it = x; });
      if (it) el.innerHTML = tileHtml(it, el.getAttribute('data-tile-class') || 'size-12');
    });
  }

  /* ------------------------------------------------------------------
   * 6. Pipeline board (index.html)
   * The board lives in `board.deals`. Every change re-renders the columns and the totals and saves the board.
   * Sample close dates are worked out from today (see SAMPLE_DEALS in data.js); a saved board keeps real dates.
   * ------------------------------------------------------------------ */
  var STAGE_BY_ID = {};
  D.STAGES.forEach(function (s, i) { STAGE_BY_ID[s.id] = s; s.index = i; });
  var OPEN_STAGES = D.STAGES.filter(function (s) { return s.open; });
  var B = D.BOARD;
  var REOPEN_DAYS = 14;

  function sampleClose(spec) {
    if (has(spec, 'days')) return TODAY + spec.days;
    if (spec.month === 0) {
      var left = monthEnd(TODAY) - TODAY;
      return TODAY + Math.ceil(clamp(spec.at, 0, 1) * left);
    }
    var start = monthStart(TODAY, spec.month), p = ymdOf(start);
    return start + Math.min(spec.day, daysInMonth(p.y, p.m)) - 1;
  }
  function sampleDeals() {
    return D.SAMPLE_DEALS.map(function (d) {
      return { id: d.id, name: d.name, company: d.company, value: d.value, close: sampleClose(d.close), stage: d.stage, owner: d.owner };
    });
  }
  function cleanText(s, max) { return typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, max) : ''; }
  // A saved board, checked field by field. Returns null when it can't be used, so the sample loads instead.
  function boardFrom(saved) {
    if (!isPlainObject(saved) || saved.v !== 1 || !Array.isArray(saved.deals) || saved.deals.length > B.maxDeals) return null;
    var seen = Object.create(null), out = [];
    saved.deals.forEach(function (d) {
      if (!isPlainObject(d)) return;
      if (typeof d.id !== 'string' || !/^[a-z0-9-]{1,40}$/.test(d.id) || seen[d.id]) return;
      var name = cleanText(d.name, 60), company = cleanText(d.company, 60), close = parseIso(d.close);
      if (!name || !company || close === null) return;
      if (typeof d.value !== 'number' || Math.floor(d.value) !== d.value || d.value < 1 || d.value > B.maxValue) return;
      if (!has(STAGE_BY_ID, d.stage) || !has(D.OWNERS, d.owner)) return;
      seen[d.id] = true;
      out.push({ id: d.id, name: name, company: company, value: d.value, close: close, stage: d.stage, owner: d.owner });
    });
    return out;
  }
  function boardPlain(deals) {
    return { v: 1, deals: deals.map(function (d) { return { id: d.id, name: d.name, company: d.company, value: d.value, close: isoOf(d.close), stage: d.stage, owner: d.owner }; }) };
  }
  // Totals for the board: per stage, open pipeline, weighted forecast, closing this month and won.
  function boardTotals(deals) {
    var t = { stages: {}, open: 0, openCount: 0, weighted: 0, month: 0, monthCount: 0, won: 0, wonCount: 0 };
    D.STAGES.forEach(function (s) { t.stages[s.id] = { count: 0, value: 0 }; });
    var end = monthEnd(TODAY);
    deals.forEach(function (d) {
      var s = STAGE_BY_ID[d.stage];
      t.stages[d.stage].count += 1;
      t.stages[d.stage].value += d.value;
      if (s.open) {
        t.open += d.value; t.openCount += 1;
        t.weighted += d.value * s.prob;
        if (d.close >= TODAY && d.close <= end) { t.month += d.value; t.monthCount += 1; }
      }
      if (d.stage === 'won') { t.won += d.value; t.wonCount += 1; }
    });
    t.weighted = Math.round(t.weighted);
    return t;
  }
  function dealWhen(d) {
    if (d.stage === 'won') return 'Won ' + monthDay(d.close);
    if (d.stage === 'lost') return 'Lost ' + monthDay(d.close);
    if (d.close < TODAY) return 'Overdue · ' + monthDay(d.close);
    if (d.close === TODAY) return 'Closes today';
    return 'Closes ' + monthDay(d.close);
  }

  function initBoard() {
    var root = $('[data-board]');
    if (!root) return;
    var saved = boardFrom(readJSON(KEYS.board));
    var board = { deals: saved || sampleDeals() };
    var status = $('[data-board-status]', root);

    function save(note) {
      writeJSON(KEYS.board, boardPlain(board.deals));
      if (status) status.textContent = note || 'Saved in this browser.';
    }
    function find(id) { for (var i = 0; i < board.deals.length; i++) if (board.deals[i].id === id) return board.deals[i]; return null; }

    function cardHtml(d) {
      var s = STAGE_BY_ID[d.stage], owner = D.OWNERS[d.owner];
      var prev = s.index === 0 ? null : d.stage === 'lost' ? STAGE_BY_ID.negotiation : D.STAGES[s.index - 1];
      var next = s.open ? D.STAGES[s.index + 1] : null;
      var late = s.open && d.close < TODAY;
      var name = escapeHtml(d.name);
      var options = D.STAGES.map(function (x) { return '<option value="' + x.id + '"' + (x.id === d.stage ? ' selected' : '') + '>' + x.name + '</option>'; }).join('');
      return '<li class="deal-card' + (d.stage === 'lost' ? ' is-lost' : '') + '" data-deal="' + d.id + '">' +
        '<div class="flex items-start justify-between gap-2"><p class="min-w-0 text-[14.5px] leading-snug font-semibold text-ink">' + name + '</p>' +
        '<button type="button" class="icon-btn -mt-1 -mr-1 size-7 border-transparent bg-transparent" data-remove aria-label="Remove ' + name + '"><svg viewBox="0 0 20 20" class="size-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15"/></svg></button></div>' +
        '<p class="mt-0.5 truncate text-[13px] text-muted">' + escapeHtml(d.company) + '</p>' +
        '<div class="mt-2.5 flex items-center justify-between gap-2"><span class="font-display text-[15px] font-bold text-ink tnum">' + money(d.value) + '</span>' +
        '<span class="grid size-6 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white" style="background:' + owner.color + '" title="' + escapeHtml(owner.name) + '"><span class="sr-only">Owner: </span>' + (d.owner === 'you' ? 'You' : owner.initials) + '</span></div>' +
        '<p class="mt-1 text-[12.5px] ' + (late ? 'font-semibold text-peach-deep' : 'text-muted') + ' tnum">' + dealWhen(d) + '</p>' +
        '<div class="mt-2.5 flex items-center gap-1.5 border-t border-line pt-2.5">' +
          '<button type="button" class="icon-btn" data-move="prev"' + (prev ? ' aria-label="Move ' + name + ' back to ' + prev.name + '"' : ' aria-label="' + name + ' is in the first stage" disabled') + '><svg viewBox="0 0 20 20" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5l-5 5 5 5"/></svg></button>' +
          '<select class="stage-select" data-stage-select aria-label="Stage for ' + name + '">' + options + '</select>' +
          '<button type="button" class="icon-btn" data-move="next"' + (next ? ' aria-label="Move ' + name + ' to ' + next.name + '"' : ' aria-label="' + name + ' is closed" disabled') + '><svg viewBox="0 0 20 20" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5l5 5-5 5"/></svg></button>' +
        '</div></li>';
    }

    function render() {
      var t = boardTotals(board.deals);
      D.STAGES.forEach(function (s) {
        var list = $('[data-stage-list="' + s.id + '"]', root);
        if (!list) return;
        var deals = board.deals.filter(function (d) { return d.stage === s.id; });
        // Open stages: soonest close first. Closed: most recent first.
        deals.sort(function (a, b) { return s.open ? a.close - b.close : b.close - a.close; });
        list.innerHTML = deals.length ? deals.map(cardHtml).join('') : '<li class="rounded-2xl border border-dashed border-line-strong/60 px-3 py-4 text-center text-[13px] text-muted">No deals here</li>';
        $$('[data-stage-count="' + s.id + '"]', root).forEach(function (el) { el.textContent = plural(t.stages[s.id].count, 'deal'); });
        $$('[data-stage-total="' + s.id + '"]', root).forEach(function (el) { el.textContent = money(t.stages[s.id].value); });
      });
      var set = function (sel, v) { $$(sel, root).forEach(function (el) { el.textContent = v; }); };
      set('[data-board-open]', money(t.open));
      set('[data-board-open-count]', plural(t.openCount, 'open deal'));
      set('[data-board-weighted]', money(t.weighted));
      set('[data-board-month]', plural(t.monthCount, 'deal'));
      set('[data-board-month-value]', money(t.month));
      set('[data-board-month-label]', 'Closing by ' + MONTHS[NOW_PARTS.m - 1] + ' ' + ymdOf(monthEnd(TODAY)).d);
      set('[data-board-won]', money(t.won));
      set('[data-board-won-count]', plural(t.wonCount, 'deal') + ' won');
      // Weighted forecast bar: each open stage's share of the weighted total.
      var bar = $('[data-board-bar]', root);
      if (bar) {
        bar.innerHTML = OPEN_STAGES.map(function (s) {
          var w = t.stages[s.id].value * s.prob;
          var pct = t.weighted ? w / t.weighted * 100 : 0;
          return pct > 0 ? '<span class="block h-full" style="width:' + pct.toFixed(2) + '%;background:' + s.color + '"></span>' : '';
        }).join('');
      }
      var full = board.deals.length >= B.maxDeals;
      var addBtn = $('[data-deal-toggle]', root);
      if (addBtn) addBtn.disabled = full;
      set('[data-board-limit]', full ? 'The board holds up to ' + B.maxDeals + ' deals. Remove one to add another.' : plural(board.deals.length, 'deal') + ' on the board.');
      var form = $('[data-deal-form]', root);
      if (form && full) form.hidden = true;
    }

    function moveTo(d, stageId, focusSel) {
      if (!has(STAGE_BY_ID, stageId) || d.stage === stageId) return;
      var wasOpen = STAGE_BY_ID[d.stage].open, from = STAGE_BY_ID[d.stage].name;
      d.stage = stageId;
      // A deal marked won or lost closes today. One reopened from won or lost gets a close date two weeks out
      // (REOPEN_DAYS) if its old date has passed.
      if (wasOpen && !STAGE_BY_ID[stageId].open) d.close = TODAY;
      else if (!wasOpen && STAGE_BY_ID[stageId].open && d.close < TODAY) d.close = TODAY + REOPEN_DAYS;
      render();
      save();
      var t = boardTotals(board.deals);
      announce('Moved ' + d.name + ' from ' + from + ' to ' + STAGE_BY_ID[stageId].name + '. Weighted forecast ' + money(t.weighted) + '.');
      var card = $('[data-deal="' + d.id + '"]', root);
      if (card) {
        var target = $(focusSel, card);
        if (!target || target.disabled) target = $('[data-stage-select]', card);
        if (target) target.focus();
        if (!reduceMotion) { card.classList.add('flash'); setTimeout(function () { card.classList.remove('flash'); }, 1300); }
      }
    }

    root.addEventListener('click', function (e) {
      var card = e.target.closest('[data-deal]');
      if (!card) return;
      var d = find(card.getAttribute('data-deal'));
      if (!d) return;
      var move = e.target.closest('[data-move]');
      if (move && !move.disabled) {
        var s = STAGE_BY_ID[d.stage];
        var dir = move.getAttribute('data-move');
        var to = dir === 'next' ? (s.open ? D.STAGES[s.index + 1] : null) : (d.stage === 'lost' ? STAGE_BY_ID.negotiation : D.STAGES[s.index - 1]);
        if (to) moveTo(d, to.id, '[data-move="' + dir + '"]');
        return;
      }
      if (e.target.closest('[data-remove]')) {
        var list = card.parentNode, items = $$('[data-deal]', list), i = items.indexOf(card);
        board.deals = board.deals.filter(function (x) { return x.id !== d.id; });
        render();
        save();
        announce('Removed ' + d.name + '. ' + plural(board.deals.length, 'deal') + ' left on the board.');
        var after = $$('[data-deal] [data-remove]', list);
        var focus = after[Math.min(i, after.length - 1)] || $('[data-deal-toggle]', root);
        if (focus) focus.focus();
      }
    });
    root.addEventListener('change', function (e) {
      var sel = e.target.closest('[data-stage-select]');
      if (!sel) return;
      var d = find(sel.closest('[data-deal]').getAttribute('data-deal'));
      if (d) moveTo(d, sel.value, '[data-stage-select]');
    });

    var reset = $('[data-board-reset]', root);
    if (reset) reset.addEventListener('click', function () {
      board.deals = sampleDeals();
      writeJSON(KEYS.board, null);
      render();
      if (status) status.textContent = 'Sample data restored. Your changes are saved in this browser.';
      announce('Sample pipeline restored.');
    });

    // Add a deal
    var toggle = $('[data-deal-toggle]', root), form = $('[data-deal-form]', root);
    if (toggle && form) {
      var closeField = form.elements.dealClose;
      closeField.min = isoOf(TODAY);
      closeField.max = isoOf(TODAY + B.maxCloseDays);
      toggle.addEventListener('click', function () {
        var open = form.hidden;
        form.hidden = !open;
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open) form.elements.dealName.focus();
      });
      var cancel = $('[data-deal-cancel]', form);
      if (cancel) cancel.addEventListener('click', function () {
        form.reset();
        $$('[aria-invalid]', form).forEach(function (f) { f.setAttribute('aria-invalid', 'false'); });
        $$('[data-error-for]', form).forEach(function (er) { er.hidden = true; er.textContent = ''; });
        form.hidden = true;
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      });
      setupForm(form, {
        dealName: function (v) { return v ? '' : 'Enter a name for the deal.'; },
        dealCompany: function (v) { return v ? '' : 'Enter the company.'; },
        dealValue: function (v) {
          if (!v) return 'Enter the deal value in dollars.';
          var n = parseDollars(v);
          return n !== null && n >= 1 && n <= B.maxValue ? '' : 'Enter a whole-dollar amount from $1 to ' + money(B.maxValue) + '.';
        },
        dealClose: function (v) {
          if (!v) return 'Choose an expected close date.';
          var day = parseIso(v);
          return day !== null && day >= TODAY && day <= TODAY + B.maxCloseDays ? '' : 'Choose a date from today to ' + fullDate(TODAY + B.maxCloseDays) + '.';
        }
      }, function () {
        var n = 1;
        board.deals.forEach(function (d) { var m = /^deal-(\d+)$/.exec(d.id); if (m) n = Math.max(n, +m[1] + 1); });
        var stage = form.elements.dealStage.value;
        var deal = {
          id: 'deal-' + n,
          name: cleanText(form.elements.dealName.value, 60),
          company: cleanText(form.elements.dealCompany.value, 60),
          value: parseDollars(form.elements.dealValue.value),
          close: parseIso(form.elements.dealClose.value),
          stage: has(STAGE_BY_ID, stage) ? stage : 'lead',
          owner: 'you'
        };
        // A deal added straight to Won or Lost closed today.
        if (!STAGE_BY_ID[deal.stage].open) deal.close = TODAY;
        board.deals.push(deal);
        render();
        save('Added ' + deal.name + '. Saved in this browser.');
        announce('Added ' + deal.name + ' to ' + STAGE_BY_ID[deal.stage].name + ', ' + money(deal.value) + '.');
        form.reset();
        form.hidden = true;
        toggle.setAttribute('aria-expanded', 'false');
        var card = $('[data-deal="' + deal.id + '"]', root);
        var focus = card ? $('[data-stage-select]', card) : toggle;
        if (focus) {
          focus.focus();
          var col = card && card.closest('[data-stage-col]');
          if (col && col.scrollIntoView) col.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
        }
      });
      afterRestore(function () { resetControls('[data-deal-form] input, [data-deal-form] select'); });
    }
    render();
  }

  /* ------------------------------------------------------------------
   * 7. Forecast and quota calculator (product.html#forecast)
   * Monthly quota per rep × reps = the team's number. Deals needed = number ÷ average deal (rounded up);
   * opportunities needed = deals ÷ win rate (rounded up); coverage = 1 ÷ win rate. The breakdown starts with the
   * first month that begins at least one sales cycle after today, so the pipeline for it can still be built.
   * ------------------------------------------------------------------ */
  function forecastPlan(v) {
    var win = v.winRate / 100;
    var team = v.reps * v.quota;
    var deals = Math.ceil(team / v.deal);
    var opps = Math.ceil(deals / win);
    var coverage = 1 / win;
    var months = [];
    var reach = TODAY + v.cycle;
    var start = monthStart(reach, ymdOf(reach).d === 1 ? 0 : 1);
    for (var i = 0; i < D.FORECAST_MONTHS; i++) {
      var ms = monthStart(start, i), me = monthEnd(ms);
      months.push({ start: ms, addBy: Math.max(TODAY, businessDayOnOrBefore(ms - v.cycle)), days: businessDaysIn(ms, me) });
    }
    return {
      team: team, deals: deals, opps: opps, coverage: coverage, pipeline: Math.round(team * coverage),
      dealsPerRep: Math.ceil(deals / v.reps), oppsPerRep: Math.ceil(opps / v.reps),
      weekly: Math.ceil(Math.ceil(opps / v.reps) / D.SELLING_WEEKS), months: months, reach: reach
    };
  }
  function cairnlyPlanFor(reps) { return reps <= 3 ? 'starter' : reps <= 25 ? 'team' : 'growth'; }

  function initForecast() {
    var root = $('[data-forecast]');
    if (!root) return;
    var L = D.FORECAST_LIMITS;
    var keys = ['reps', 'quota', 'deal', 'winRate', 'cycle'];
    var fields = {};
    keys.forEach(function (k) { fields[k] = $('[data-fc-field="' + k + '"]', root); });
    var state = {};
    keys.forEach(function (k) { state[k] = D.FORECAST_DEFAULTS[k]; });
    function fmtField(k, n) { return k === 'quota' || k === 'deal' ? num(n) : String(n); }
    function sync() { keys.forEach(function (k) { fields[k].value = fmtField(k, state[k]); }); }
    function read() {
      var ok = true;
      keys.forEach(function (k) {
        var raw = fields[k].value.trim().replace(/^\$/, '').replace(/%$/, '').replace(/,/g, '');
        var n = Number(raw);
        var bad = raw === '' || !/^\d+$/.test(raw) || n < L[k].min || n > L[k].max;
        fields[k].setAttribute('aria-invalid', bad ? 'true' : 'false');
        var err = $('[data-error-for="' + k + '"]', root);
        if (err) {
          var range = k === 'quota' || k === 'deal' ? money(L[k].min) + ' to ' + money(L[k].max) : k === 'winRate' ? L[k].min + '% to ' + L[k].max + '%' : num(L[k].min) + ' to ' + num(L[k].max);
          err.hidden = !bad;
          err.textContent = bad ? 'Enter a whole number from ' + range + '.' : '';
        }
        if (bad) ok = false; else state[k] = n;
      });
      return ok;
    }
    function render() {
      var r = forecastPlan(state);
      var set = function (sel, v) { $$(sel, root).forEach(function (el) { el.textContent = v; }); };
      set('[data-fc-team]', money(r.team));
      set('[data-fc-deals]', num(r.deals));
      set('[data-fc-opps]', num(r.opps));
      set('[data-fc-coverage]', r.coverage.toFixed(1) + '×');
      set('[data-fc-pipeline]', money(r.pipeline));
      set('[data-fc-per-rep]', 'Each rep: ' + plural(r.dealsPerRep, 'signed deal') + ' and ' + plural(r.oppsPerRep, 'new opportunity', 'new opportunities') + ' a month.');
      var first = r.months[0];
      set('[data-fc-start-note]', 'With a ' + num(state.cycle) + '-day sales cycle, a deal you start today closes around ' + longDate(r.reach) + '. The plan starts with ' + MONTHS[ymdOf(first.start).m - 1] + ', the first month you can still fill from scratch.');
      var rows = $('[data-fc-months]', root);
      if (rows) rows.innerHTML = r.months.map(function (m) {
        return '<tr><th scope="row" class="font-semibold text-ink">' + monthYear(m.start) + '</th><td class="tnum">' + money(r.team) + '</td><td class="tnum">' + num(r.deals) + '</td><td class="tnum">' + num(r.opps) + '</td><td class="tnum whitespace-nowrap">' + shortDay(m.addBy) + '</td><td class="tnum">' + m.days + '</td></tr>';
      }).join('');
      // The recommended plan: three steps, the third depending on what stands out.
      var third;
      if (state.winRate < 15) third = 'A win rate under 15% means a lot of pipeline for every deal. Tighten what counts as Qualified before adding volume.';
      else if (r.dealsPerRep > 10) third = plural(r.dealsPerRep, 'signed deal') + ' per rep a month is a heavy load for a small team. A larger average deal or another seller brings it down.';
      else if (state.cycle > 90) third = 'With a cycle this long, the pipeline for ' + MONTHS[ymdOf(first.start).m - 1] + ' has to be in by ' + longDate(first.addBy) + '. Start those conversations this week.';
      else third = 'These numbers are in a healthy range for a small team. Compare them with your real win rate in Reports at the end of each month.';
      var plan = $('[data-fc-plan]', root);
      if (plan) plan.innerHTML = [
        'Add ' + plural(r.opps, 'new opportunity', 'new opportunities') + ' a month: ' + num(r.oppsPerRep) + ' per rep, or about ' + num(r.weekly) + ' a week.',
        'Carry ' + money(r.pipeline) + ' of open pipeline, ' + r.coverage.toFixed(1) + '× the team’s monthly number, so one slow month doesn’t sink the quarter.',
        third
      ].map(function (t, i) { return '<li class="flex gap-3"><span class="grid size-6 shrink-0 place-items-center rounded-full bg-ink text-[12px] font-bold text-white">' + (i + 1) + '</span><span>' + escapeHtml(t) + '</span></li>'; }).join('');
      var pid = cairnlyPlanFor(state.reps), p = PLAN_BY_ID[pid];
      var link = $('[data-fc-pricing]', root);
      if (link) {
        if (state.reps > D.MAX_SEATS) {
          link.textContent = 'Talk to us about ' + num(state.reps) + ' seats';
          link.setAttribute('href', 'demo.html?seats=' + state.reps);
        } else {
          link.textContent = 'Price ' + plural(state.reps, 'seat') + ' on ' + p.name;
          link.setAttribute('href', 'pricing.html?plan=' + pid + '&seats=' + state.reps);
        }
      }
    }
    keys.forEach(function (k) {
      fields[k].addEventListener('input', function () { if (read()) render(); });
      fields[k].addEventListener('change', function () {
        if (read()) { fields[k].value = fmtField(k, state[k]); render(); announce('Opportunities needed: ' + num(forecastPlan(state).opps) + ' a month.'); }
      });
    });
    $$('[data-fc-step]', root).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var k = btn.getAttribute('data-fc-key');
        if (!has(fields, k)) return;
        state[k] = clamp(state[k] + Number(btn.getAttribute('data-fc-step')), L[k].min, L[k].max);
        sync(); read(); render();
        var r = forecastPlan(state);
        announce(btn.getAttribute('aria-label') + ': ' + fields[k].value + '. ' + plural(r.opps, 'opportunity', 'opportunities') + ' a month.');
      });
    });
    var reset = $('[data-fc-reset]', root);
    if (reset) reset.addEventListener('click', function () {
      keys.forEach(function (k) { state[k] = D.FORECAST_DEFAULTS[k]; });
      sync(); read(); render();
      announce('Calculator reset to the example team.');
    });
    afterRestore(function () { sync(); read(); render(); });
    sync();
    render();
  }

  /* ------------------------------------------------------------------
   * 8. Pricing: billing switch and seat estimator (pricing.html)
   * The monthly total is the plan price per seat for each band of SEAT_TIERS, less that band's discount.
   * ------------------------------------------------------------------ */
  var PLAN_BY_ID = {};
  D.PLANS.forEach(function (p) { PLAN_BY_ID[p.id] = p; });
  function seatPrice(plan, billing) { return billing === 'yearly' ? plan.yearly : plan.monthly; }
  // [{ from, to, seats, each, cost }] for `seats` seats on `plan`.
  function seatBands(plan, billing, seats) {
    var base = seatPrice(plan, billing), out = [];
    D.SEAT_TIERS.forEach(function (t) {
      if (seats < t.from) return;
      var n = Math.min(seats, t.to) - t.from + 1;
      var each = Math.round(base * (1 - t.off) * 100) / 100;
      out.push({ from: t.from, to: t.to, seats: n, each: each, off: t.off, cost: Math.round(n * each * 100) / 100 });
    });
    return out;
  }
  function seatTotal(plan, billing, seats) {
    return Math.round(seatBands(plan, billing, seats).reduce(function (s, b) { return s + b.cost; }, 0) * 100) / 100;
  }
  function loadEstimate() {
    var v = { billing: D.DEFAULT_ESTIMATE.billing, plan: D.DEFAULT_ESTIMATE.plan, seats: D.DEFAULT_ESTIMATE.seats };
    var saved = readJSON(KEYS.seats);
    if (isPlainObject(saved)) {
      if (saved.billing === 'monthly' || saved.billing === 'yearly') v.billing = saved.billing;
      if (has(PLAN_BY_ID, saved.plan)) v.plan = saved.plan;
      if (typeof saved.seats === 'number' && Math.floor(saved.seats) === saved.seats && saved.seats >= 1 && saved.seats <= 200) v.seats = saved.seats;
    }
    // URL parameters override what was saved, so an estimate can be shared (and the forecast can link here).
    var b = params.get('billing');
    if (b === 'monthly' || b === 'yearly') v.billing = b;
    var p = params.get('plan');
    if (has(PLAN_BY_ID, p)) v.plan = p;
    var s = intParam('seats', 1, 200);
    if (s !== null) v.seats = s;
    return v;
  }

  function initPricing() {
    var root = $('[data-pricing]');
    if (!root) return;
    var state = loadEstimate();
    var seatsField = $('#est-seats');
    var note = '';
    // Enter in the seats field would submit the estimator form and reload the page (losing ?billing=).
    if (seatsField && seatsField.form) seatsField.form.addEventListener('submit', function (e) { e.preventDefault(); });

    function fitPlan() {
      var p = PLAN_BY_ID[state.plan];
      if (p.maxSeats !== null && state.seats > p.maxSeats) {
        note = p.name + ' covers up to ' + plural(p.maxSeats, 'seat') + ', so this estimate uses Team.';
        state.plan = 'team';
      } else note = '';
    }
    function readSeats() {
      var raw = seatsField.value.trim(), n = Number(raw);
      var bad = !/^\d{1,3}$/.test(raw) || n < 1 || n > 200;
      seatsField.setAttribute('aria-invalid', bad ? 'true' : 'false');
      var err = $('[data-error-for="seats"]', root);
      if (err) { err.hidden = !bad; err.textContent = bad ? 'Enter a whole number of seats from 1 to 200.' : ''; }
      if (!bad) state.seats = n;
      return !bad;
    }
    function render(save) {
      var set = function (sel, t) { $$(sel, root).forEach(function (el) { el.textContent = t; }); };
      $$('[data-billing]', root).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-billing') === state.billing ? 'true' : 'false'); });
      D.PLANS.forEach(function (p) {
        set('[data-plan-price="' + p.id + '"]', money(seatPrice(p, state.billing)));
        set('[data-plan-note="' + p.id + '"]', state.billing === 'yearly' ? 'per seat a month, billed yearly' : 'per seat a month, billed monthly');
        set('[data-plan-saving="' + p.id + '"]', state.billing === 'yearly' ? 'Saves ' + money((p.monthly - p.yearly) * 12) + ' a seat each year' : money(p.yearly) + ' a seat with yearly billing');
      });
      $$('[data-est-plan-pick]', root).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-est-plan-pick') === state.plan ? 'true' : 'false'); });
      $$('[data-plan-card]', root).forEach(function (card) { card.classList.toggle('is-picked', card.getAttribute('data-plan-card') === state.plan); });
      var p = PLAN_BY_ID[state.plan];
      set('[data-est-plan-name]', p.name);
      set('[data-est-note]', note);
      $$('[data-est-note]', root).forEach(function (el) { el.hidden = !note; });
      set('[data-est-seats]', plural(state.seats, 'seat'));
      var tiers = $('[data-est-tiers]', root);
      if (state.seats > D.MAX_SEATS) {
        set('[data-est-total]', 'Custom');
        set('[data-est-per]', '');
        set('[data-est-yearly]', 'More than ' + D.MAX_SEATS + ' seats: we’ll quote volume pricing for your whole company.');
        set('[data-est-avg]', '');
        set('[data-est-saving]', '');
        if (tiers) tiers.innerHTML = '';
      } else {
        var total = seatTotal(p, state.billing, state.seats);
        var monthlyTotal = seatTotal(p, 'monthly', state.seats), yearlyTotal = seatTotal(p, 'yearly', state.seats);
        set('[data-est-total]', money(total));
        set('[data-est-per]', 'a month');
        set('[data-est-yearly]', state.billing === 'yearly' ? money(total * 12) + ' billed yearly' : money(total * 12) + ' a year, billed monthly');
        set('[data-est-avg]', money(Math.round(total / state.seats * 100) / 100) + ' a seat on average');
        set('[data-est-saving]', state.billing === 'yearly'
          ? 'Yearly billing saves ' + money((monthlyTotal - yearlyTotal) * 12) + ' a year.'
          : 'Switch to yearly billing and save ' + money((monthlyTotal - yearlyTotal) * 12) + ' a year.');
        if (tiers) tiers.innerHTML = seatBands(p, state.billing, state.seats).map(function (b) {
          var label = 'Seats ' + b.from + (b.seats > 1 ? '–' + (b.from + b.seats - 1) : '');
          return '<li class="flex items-baseline justify-between gap-3"><span>' + label + (b.off ? ' <span class="chip chip-mint ml-1">' + Math.round(b.off * 100) + '% off</span>' : '') + '</span><span class="tnum whitespace-nowrap text-ink">' + b.seats + ' × ' + money(b.each) + ' = <strong class="font-semibold">' + money(b.cost) + '</strong></span></li>';
        }).join('');
      }
      var link = $('[data-est-demo]', root);
      if (link) link.setAttribute('href', 'demo.html?plan=' + state.plan + '&seats=' + state.seats);
      if (save) {
        writeJSON(KEYS.seats, { billing: state.billing, plan: state.plan, seats: state.seats });
        setParams({ billing: state.billing === D.DEFAULT_ESTIMATE.billing ? null : state.billing, plan: null, seats: null });
      }
    }

    $$('[data-billing]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        state.billing = b.getAttribute('data-billing') === 'monthly' ? 'monthly' : 'yearly';
        render(true);
        announce(state.billing === 'yearly' ? 'Showing yearly billing prices. Estimate ' + $('[data-est-total]', root).textContent + ' a month.' : 'Showing monthly billing prices. Estimate ' + $('[data-est-total]', root).textContent + ' a month.');
      });
    });
    $$('[data-est-plan-pick]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-est-plan-pick');
        if (!has(PLAN_BY_ID, id)) return;
        state.plan = id;
        fitPlan();
        render(true);
        announce((note ? note + ' ' : '') + PLAN_BY_ID[state.plan].name + ' for ' + plural(state.seats, 'seat') + ': ' + $('[data-est-total]', root).textContent + '.');
      });
    });
    seatsField.addEventListener('input', function () { if (readSeats()) { fitPlan(); render(true); } });
    seatsField.addEventListener('change', function () { if (readSeats()) { fitPlan(); render(true); announce(plural(state.seats, 'seat') + ': ' + $('[data-est-total]', root).textContent + '.'); } });
    $$('[data-seat-step]', root).forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.seats = clamp(state.seats + Number(btn.getAttribute('data-seat-step')), 1, 200);
        seatsField.value = String(state.seats);
        readSeats(); fitPlan(); render(true);
        announce(plural(state.seats, 'seat') + ': ' + $('[data-est-total]', root).textContent + '.');
      });
    });
    // The plan is already fitted by now, so fitPlan() alone would clear the note that says it moved to Team: keep it.
    afterRestore(function () { var kept = note; seatsField.value = String(state.seats); readSeats(); fitPlan(); if (!note) note = kept; render(false); });
    seatsField.value = String(state.seats);
    fitPlan();
    render(false);
  }

  /* ------------------------------------------------------------------
   * 9. Customer stories (customers.html ?industry=)
   * ------------------------------------------------------------------ */
  function metricValue(m, v) {
    if (m.unit === '%') return num(v) + '%';
    if (m.unit === '$k') return v >= 1000 ? '$' + (Math.round(v / 100) / 10) + 'M' : '$' + num(v) + 'k';
    if (m.unit === '$') return money(v);
    if (m.unit === 'days') return plural(v, 'day');
    if (m.unit === 'h') return v + ' h';
    return num(v);
  }
  function storyHtml(c) {
    var metrics = c.metrics.map(function (m) {
      var max = Math.max(m.before, m.after) || 1;
      return '<div class="grid gap-2"><p class="text-[14px] font-semibold text-ink">' + escapeHtml(m.label) + '</p>' +
        '<div class="grid grid-cols-[4.5rem_1fr_4.5rem] items-center gap-2 text-[13px]"><span class="text-muted">Before</span><span class="h-2.5 rounded-full bg-cloud"><span class="block h-2.5 rounded-full bg-line-strong/70" style="width:' + Math.max(m.before / max * 100, 2).toFixed(1) + '%"></span></span><span class="text-right text-ink-soft tnum">' + metricValue(m, m.before) + '</span></div>' +
        '<div class="grid grid-cols-[4.5rem_1fr_4.5rem] items-center gap-2 text-[13px]"><span class="font-semibold text-ink">Cairnly</span><span class="h-2.5 rounded-full bg-cloud"><span class="block h-2.5 rounded-full bg-grad" style="width:' + Math.max(m.after / max * 100, 2).toFixed(1) + '%"></span></span><span class="text-right font-semibold text-ink tnum">' + metricValue(m, m.after) + '</span></div></div>';
    }).join('');
    return '<li class="card flex flex-col overflow-hidden" data-story="' + c.id + '">' +
      '<div class="flex items-center gap-4 border-b border-line p-6">' +
        '<span class="grid size-14 shrink-0 place-items-center rounded-2xl bg-mist ring-1 ring-line">' + logoSvg(c.id, 'size-9') + '</span>' +
        '<div class="min-w-0"><h3 class="font-display text-[1.3rem] leading-tight font-bold">' + escapeHtml(c.company) + '</h3>' +
        '<p class="mt-1 text-[14px] text-muted">' + escapeHtml(c.town) + ' · ' + escapeHtml(D.INDUSTRIES[c.industry]) + ' · ' + plural(c.sellers, 'seller') + '</p></div></div>' +
      '<div class="grid flex-1 content-start gap-5 p-6">' +
        '<p class="text-ink-soft">' + escapeHtml(c.summary) + '</p>' +
        '<figure class="rounded-2xl bg-mist p-4"><blockquote class="text-[1.05rem] leading-snug font-medium text-ink">“' + escapeHtml(c.quote) + '”</blockquote>' +
        '<figcaption class="mt-3 flex items-center gap-3">' + avatarSvg(c.person, 'size-10 shrink-0') + '<span class="text-[14px] leading-tight"><span class="block font-semibold text-ink">' + escapeHtml(personName(c.person)) + '</span><span class="text-muted">' + escapeHtml(c.role) + '</span></span></figcaption></figure>' +
        '<div class="grid gap-5 sm:grid-cols-2">' + metrics + '</div>' +
      '</div>' +
      '<p class="border-t border-line px-6 py-3 text-[13px] text-muted">' + escapeHtml(c.since) + '</p></li>';
  }
  function initStories() {
    var list = $('[data-story-list]');
    if (!list) return;
    var industry = params.get('industry');
    if (!has(D.INDUSTRIES, industry)) industry = 'all';
    function render(focus) {
      var shown = D.STORIES.filter(function (c) { return industry === 'all' || c.industry === industry; });
      list.innerHTML = shown.map(storyHtml).join('');
      $$('[data-industry-filter]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-industry-filter') === industry ? 'true' : 'false'); });
      var label = industry === 'all' ? 'All ' + plural(shown.length, 'story', 'stories') : plural(shown.length, 'story', 'stories') + ' from ' + D.INDUSTRY_PHRASES[industry];
      $$('[data-story-count]').forEach(function (el) { el.textContent = label; });
      if (focus) announce('Showing ' + label.charAt(0).toLowerCase() + label.slice(1));
    }
    $$('[data-industry-filter]').forEach(function (b) {
      var k = b.getAttribute('data-industry-filter');
      var n = k === 'all' ? D.STORIES.length : D.STORIES.filter(function (c) { return c.industry === k; }).length;
      var c = $('.count', b);
      if (c) c.textContent = String(n);
      b.addEventListener('click', function () {
        industry = has(D.INDUSTRIES, k) ? k : 'all';
        setParams({ industry: industry === 'all' ? null : industry });
        render(true);
      });
    });
    render(false);
  }

  /* ------------------------------------------------------------------
   * 10. Integrations directory (integrations.html ?category= &q=)
   * ------------------------------------------------------------------ */
  function initIntegrations() {
    var list = $('[data-int-list]');
    if (!list) return;
    var search = $('#int-search');
    var cat = params.get('category');
    if (!has(D.INT_CATEGORIES, cat)) cat = 'all';
    var q = (params.get('q') || '').slice(0, 60);
    search.value = q;
    var dialog = $('#int-dialog');
    var lastOpener = null;

    function words() { return q.toLowerCase().trim().split(/\s+/).filter(Boolean); }
    function textOf(it) { return (it.name + ' ' + it.blurb + ' ' + D.INT_CATEGORIES[it.category] + ' ' + it.syncs.join(' ')).toLowerCase(); }
    function matchesQuery(it) {
      var hay = textOf(it);
      return words().every(function (w) { return hay.indexOf(w) !== -1; });
    }
    function matches(it) { return (cat === 'all' || it.category === cat) && matchesQuery(it); }
    function countText(n) {
      return plural(n, 'integration') + (cat === 'all' ? '' : ' in ' + D.INT_CATEGORIES[cat]) + (q.trim() ? ' matching “' + q.trim() + '”' : '');
    }
    function render() {
      var shown = D.INTEGRATIONS.filter(matches);
      list.innerHTML = shown.map(function (it) {
        return '<li><button type="button" class="card group flex h-full w-full flex-col gap-4 p-5 text-left transition hover:-translate-y-0.5 hover:shadow-lift" data-int="' + it.id + '" aria-haspopup="dialog">' +
          '<span class="flex items-center gap-3">' + tileHtml(it, 'size-12') +
          '<span class="min-w-0"><span class="block font-display text-[1.05rem] leading-tight font-bold text-ink">' + escapeHtml(it.name) + '</span>' +
          '<span class="mt-0.5 block text-[13px] text-muted">' + escapeHtml(D.INT_CATEGORIES[it.category]) + '</span></span></span>' +
          '<span class="text-[15px] text-ink-soft">' + escapeHtml(it.blurb) + '</span>' +
          '<span class="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-[13px] text-muted"><span>' + escapeHtml(it.direction) + ' · ' + escapeHtml(it.plans) + '</span><span class="font-semibold text-cobalt group-hover:underline">Details <span aria-hidden="true">→</span></span></span>' +
          '</button></li>';
      }).join('');
      var empty = $('[data-int-empty]');
      if (empty) empty.hidden = shown.length > 0;
      $$('[data-int-count]').forEach(function (el) { el.textContent = countText(shown.length); });
      // Category counts follow the search, so a button never promises results that aren't there.
      $$('[data-int-cat]').forEach(function (b) {
        var k = b.getAttribute('data-int-cat');
        b.setAttribute('aria-pressed', k === cat ? 'true' : 'false');
        var c = $('.count', b);
        if (c) c.textContent = String(D.INTEGRATIONS.filter(function (it) { return (k === 'all' || it.category === k) && matchesQuery(it); }).length);
      });
    }
    var bar = $('[data-int-cats]');
    if (bar) {
      bar.innerHTML = ['all'].concat(Object.keys(D.INT_CATEGORIES)).map(function (k) {
        return '<button type="button" class="filter-btn" data-int-cat="' + k + '" aria-pressed="false">' + (k === 'all' ? 'All' : escapeHtml(D.INT_CATEGORIES[k])) + ' <span class="count">0</span></button>';
      }).join('');
      bar.addEventListener('click', function (e) {
        var b = e.target.closest('[data-int-cat]');
        if (!b) return;
        var k = b.getAttribute('data-int-cat');
        cat = has(D.INT_CATEGORIES, k) ? k : 'all';
        setParams({ category: cat === 'all' ? null : cat });
        render();
        announce('Showing ' + $('[data-int-count]').textContent);
      });
    }
    var debounce = null;
    search.addEventListener('input', function () {
      q = search.value.slice(0, 60);
      setParams({ q: q.trim() || null });
      render();
      clearTimeout(debounce);
      debounce = setTimeout(function () { announce($('[data-int-count]').textContent); }, 600);
    });
    var form = search.form;
    if (form) form.addEventListener('submit', function (e) { e.preventDefault(); });
    var clear = $('[data-int-clear]');
    if (clear) clear.addEventListener('click', function () {
      q = ''; cat = 'all'; search.value = '';
      setParams({ q: null, category: null });
      render();
      search.focus();
      announce('Showing ' + $('[data-int-count]').textContent);
    });
    list.addEventListener('click', function (e) {
      var b = e.target.closest('[data-int]');
      if (!b || !dialog) return;
      var it = null;
      D.INTEGRATIONS.forEach(function (x) { if (x.id === b.getAttribute('data-int')) it = x; });
      if (!it) return;
      lastOpener = b;
      $('[data-dlg-tile]', dialog).innerHTML = tileHtml(it, 'size-14');
      $('#int-dialog-title').textContent = it.name;
      $('[data-dlg-cat]', dialog).textContent = D.INT_CATEGORIES[it.category];
      $('[data-dlg-blurb]', dialog).textContent = it.blurb;
      $('[data-dlg-direction]', dialog).textContent = it.direction;
      $('[data-dlg-setup]', dialog).textContent = it.setup;
      $('[data-dlg-plans]', dialog).textContent = it.plans;
      $('[data-dlg-syncs]', dialog).innerHTML = it.syncs.map(function (s) { return '<li class="flex gap-2.5"><svg viewBox="0 0 20 20" class="mt-1 size-4 shrink-0 text-mint-deep" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 10.5l3.5 3.5 7.5-8"/></svg><span>' + escapeHtml(s) + '</span></li>'; }).join('');
      if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
    });
    if (dialog) {
      $$('[data-dlg-close]', dialog).forEach(function (b) { b.addEventListener('click', function () { dialog.close(); }); });
      dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
      dialog.addEventListener('close', function () { if (lastOpener) lastOpener.focus(); });
    }
    afterRestore(function () { search.value = q; });
    render();
  }

  /* ------------------------------------------------------------------
   * 11. Resources filter (resources.html ?type=)
   * ------------------------------------------------------------------ */
  function initResources() {
    var list = $('[data-resource-list]');
    if (!list) return;
    var type = params.get('type');
    if (!has(D.RESOURCE_TYPES, type)) type = 'all';
    var singular = { guide: 'guide', template: 'template', checklist: 'checklist', talk: 'recorded talk' };
    function render(focus) {
      var shown = D.RESOURCES.filter(function (r) { return type === 'all' || r.type === type; });
      list.innerHTML = shown.map(function (r) {
        var day = parseIso(r.date);
        var length = r.type === 'talk' ? r.minutes + '-minute talk' : r.minutes + ' min read';
        return '<li class="card flex flex-col overflow-hidden" id="resource-' + r.id + '">' +
          '<div class="border-b border-line">' + coverSvg(r) + '</div>' +
          '<div class="flex flex-1 flex-col p-5">' +
            '<p class="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted"><span class="chip chip-' + r.type + '">' + escapeHtml(singular[r.type].charAt(0).toUpperCase() + singular[r.type].slice(1)) + '</span><time datetime="' + r.date + '">' + fullDate(day) + '</time><span aria-hidden="true">·</span><span>' + length + '</span></p>' +
            '<h3 class="mt-3 font-display text-[1.2rem] leading-snug font-bold text-ink">' + escapeHtml(r.title) + '</h3>' +
            '<p class="mt-2 text-[15px] text-ink-soft">' + escapeHtml(r.dek) + '</p>' +
            '<details class="group mt-auto border-t border-line pt-3"><summary class="flex min-h-10 items-center justify-between gap-2 text-[14px] font-semibold text-cobalt">What’s inside<svg viewBox="0 0 20 20" class="size-4 transition group-open:rotate-180" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8l5 5 5-5"/></svg></summary>' +
            '<ul class="mt-2 grid gap-1.5 text-[14px] text-ink-soft">' + r.inside.map(function (x) { return '<li class="flex gap-2"><span class="mt-2 size-1.5 shrink-0 rounded-full bg-iris" aria-hidden="true"></span>' + escapeHtml(x) + '</li>'; }).join('') + '</ul>' +
            '<p class="mt-3 flex items-center gap-2 text-[13px] text-muted">' + avatarSvg(r.author, 'size-7 shrink-0') + 'By ' + escapeHtml(personName(r.author)) + '</p></details>' +
          '</div></li>';
      }).join('');
      $$('[data-type-filter]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-type-filter') === type ? 'true' : 'false'); });
      var label = type === 'all' ? plural(shown.length, 'resource') : plural(shown.length, singular[type]);
      $$('[data-resource-count]').forEach(function (el) { el.textContent = label; });
      if (focus) announce('Showing ' + label);
    }
    $$('[data-type-filter]').forEach(function (b) {
      var t = b.getAttribute('data-type-filter');
      var c = $('.count', b);
      if (c) c.textContent = String(t === 'all' ? D.RESOURCES.length : D.RESOURCES.filter(function (r) { return r.type === t; }).length);
      b.addEventListener('click', function () {
        type = has(D.RESOURCE_TYPES, t) ? t : 'all';
        setParams({ type: type === 'all' ? null : type });
        render(true);
      });
    });
    render(false);
  }
  // The Monday note goes out on NOTE_WEEKDAY; the next one strictly after today.
  function nextNoteDay() { return TODAY + (((D.NOTE_WEEKDAY - weekdayOf(TODAY) + 6) % 7) + 1); }

  /* ------------------------------------------------------------------
   * 12. Support hours note (company.html, demo.html)
   * ------------------------------------------------------------------ */
  function initSupportStatus() {
    var els = $$('[data-support-status]');
    if (!els.length) return;
    var open = hm(D.COMPANY.supportHours.open), close = hm(D.COMPANY.supportHours.close);
    var isOpen = isBusinessDay(TODAY) && NOW_MIN >= open && NOW_MIN < close;
    var text;
    if (isOpen) text = 'Support is open now, until ' + clock12(close) + ' Eastern.';
    else {
      var next = isBusinessDay(TODAY) && NOW_MIN < open ? TODAY : businessDaysAfter(TODAY, 1)[0];
      var when = next === TODAY ? 'today' : next === TODAY + 1 ? 'tomorrow' : WEEKDAYS[weekdayOf(next)];
      text = 'Support opens ' + when + ' at ' + clock12(open) + ' Eastern.';
    }
    els.forEach(function (el) {
      el.textContent = text;
      var dot = el.previousElementSibling;
      if (dot && dot.hasAttribute('data-support-dot')) { dot.classList.toggle('bg-emerald', isOpen); dot.classList.toggle('bg-sun', !isOpen); }
    });
  }

  /* ------------------------------------------------------------------
   * 13. Form helper and the Monday note signup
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
    function setError(name, msg) {
      var f = fieldOf(name), err = errorEl(name);
      if (err) { err.textContent = msg; err.hidden = !msg; }
      if (f && f.type !== 'hidden') f.setAttribute('aria-invalid', msg ? 'true' : 'false');
    }
    function valueOf(f) { return f && f.value !== undefined ? String(f.value).trim() : ''; }
    function check(name) {
      var msg = checks[name](valueOf(fieldOf(name)), form);
      setError(name, msg);
      return msg;
    }
    Object.keys(checks).forEach(function (name) {
      var el = fieldOf(name);
      if (!el || !el.addEventListener) return;
      // Clear an error as soon as the value is fixed (while typing), so nothing moves when focus leaves the field.
      el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') === 'true' && !checks[name](valueOf(el), form)) setError(name, ''); });
      el.addEventListener('blur', function () { if (el.value && el.getAttribute('aria-invalid') !== 'true') check(name); });
      el.addEventListener('change', function () { if (el.getAttribute('aria-invalid') === 'true') check(name); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = null;
      Object.keys(checks).forEach(function (name) {
        if (check(name) && !first) first = name;
      });
      if (first) {
        var f = fieldOf(first);
        if (f && f.focus && f.type !== 'hidden') f.focus();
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
    if (!v) return 'Enter your work email address.';
    return EMAIL_RE.test(v) ? '' : 'Enter an email address like name@yourcompany.example.';
  }

  function initNote() {
    $$('[data-note-date]').forEach(function (el) { el.textContent = longDate(nextNoteDay()); });
    var form = $('[data-note-form]');
    if (!form) return;
    setupForm(form, { noteEmail: emailCheck }, function () {
      var ok = $('[data-note-success]');
      form.hidden = true;
      if (ok) { ok.hidden = false; ok.focus(); }
    });
  }

  /* ------------------------------------------------------------------
   * 14. Book a demo: slot picker and form (demo.html)
   * Slots are DEMO_TIMES (Eastern) on the next DEMO_DAYS business days after today: never today, never a weekend,
   * a US federal holiday or a CLOSED_DAYS date. Some slots show as taken, by a fixed pattern per date.
   * ------------------------------------------------------------------ */
  function slotTaken(day, i) { return ((day * 31 + i * 17) % 7) < 2; }
  function demoDays() {
    return businessDaysAfter(TODAY, D.DEMO_DAYS).map(function (day) {
      var slots = D.DEMO_TIMES.map(function (t, i) { return { time: t, taken: slotTaken(day, i) }; });
      // Keep at least three open slots each day.
      var open = slots.filter(function (s) { return !s.taken; }).length;
      for (var i = 0; open < 3 && i < slots.length; i++) if (slots[i].taken) { slots[i].taken = false; open++; }
      return { day: day, slots: slots };
    });
  }
  function teamSizeFor(seats) { return seats <= 4 ? '1-4' : seats <= 10 ? '5-10' : seats <= 25 ? '11-25' : seats <= 50 ? '26-50' : '50-plus'; }

  function initDemo() {
    var form = $('[data-demo-form]');
    if (!form) return;
    var days = demoDays();
    var dayBar = $('[data-demo-days]', form), timeBar = $('[data-demo-times]', form);
    var slotInput = form.elements.slot;
    var chosenDay = days[0].day, chosenTime = '';

    // From the pricing estimator or the forecast: ?plan= and ?seats=
    var planParam = params.get('plan'), seatsParam = intParam('seats', 1, 9999);
    var planNote = $('[data-demo-plan]');
    if (planNote && (has(PLAN_BY_ID, planParam) || seatsParam !== null)) {
      var bits = [];
      if (has(PLAN_BY_ID, planParam)) { bits.push('the ' + PLAN_BY_ID[planParam].name + ' plan'); form.elements.plan.value = planParam; }
      if (seatsParam !== null) bits.push(plural(seatsParam, 'seat'));
      $('[data-demo-plan-text]', planNote).textContent = bits.join(', ');
      planNote.hidden = false;
    }
    var sizeSel = form.elements.teamSize;
    if (seatsParam !== null) sizeSel.value = teamSizeFor(seatsParam);
    Array.prototype.forEach.call(sizeSel.options, function (o) { o.defaultSelected = o.value === sizeSel.value; });

    function renderDays() {
      dayBar.innerHTML = days.map(function (d) {
        var p = ymdOf(d.day), open = d.slots.filter(function (s) { return !s.taken; }).length;
        return '<button type="button" class="day-btn" data-day="' + d.day + '" aria-pressed="' + (d.day === chosenDay ? 'true' : 'false') + '">' +
          '<span class="text-[11.5px] font-semibold tracking-[0.08em] uppercase opacity-80">' + WEEKDAYS[weekdayOf(d.day)].slice(0, 3) + '</span>' +
          '<span class="font-display text-[1.05rem] leading-none font-bold sm:text-lg">' + MONTHS[p.m - 1].slice(0, 3) + ' ' + p.d + '</span><span class="sr-only">, ' + plural(open, 'open time') + '</span></button>';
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
        note.textContent = 'Times are Eastern (' + eastern + '), ' + D.DEMO_LENGTH_MIN + ' minutes on video.' +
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

    var msg = form.elements.message, counter = $('[data-msg-count]', form);
    function count() { if (counter) counter.textContent = msg.value.length + ' / ' + msg.maxLength; }
    msg.addEventListener('input', count);

    setupForm(form, {
      slot: function () { return slotInput.value ? '' : 'Pick a day and a time for the demo.'; },
      firstName: required('your first name'),
      lastName: required('your last name'),
      email: emailCheck,
      company: required('your company name'),
      teamSize: function (v) { return has(D.TEAM_SIZES, v) ? '' : 'Choose how many people sell on your team.'; },
      crmToday: function (v) { return has(D.CRM_TODAY, v) ? '' : 'Choose what you track deals in today.'; }
    }, function () {
      var first = form.elements.firstName.value.trim();
      var ok = $('[data-demo-success]');
      $('[data-ok-name]', ok).textContent = first;
      $('[data-ok-when]', ok).textContent = longDate(chosenDay) + ' at ' + clock12(hm(chosenTime)) + ' Eastern';
      $('[data-ok-ref]', ok).textContent = refCode('CL');
      $('[data-ok-email]', ok).textContent = form.elements.email.value.trim();
      $('[data-ok-team]', ok).textContent = D.TEAM_SIZES[form.elements.teamSize.value];
      form.hidden = true;
      ok.hidden = false;
      ok.focus();
      window.scrollTo({ top: Math.max(0, ok.getBoundingClientRect().top + window.scrollY - 110), behavior: reduceMotion ? 'auto' : 'smooth' });
    });

    var again = $('[data-demo-again]');
    if (again) again.addEventListener('click', function () {
      form.reset();
      chosenTime = '';
      renderTimes(); renderChoice(); count();
      $('[data-demo-success]').hidden = true;
      form.hidden = false;
      form.elements.firstName.focus();
    });

    afterRestore(function () {
      resetControls('[data-demo-form] input:not([type="hidden"]), [data-demo-form] textarea, [data-demo-form] select');
      count();
    });
    renderDays(); renderTimes(); renderChoice(); count();
  }

  /* ------------------------------------------------------------------
   * 15. Boot
   * ------------------------------------------------------------------ */
  function boot() {
    initMenu();
    initHeader();
    initDates();
    initArt();
    initBoard();
    initForecast();
    initPricing();
    initStories();
    initIntegrations();
    initResources();
    initNote();
    initSupportStatus();
    initDemo();
    initReveal();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
