/* Plotline — site script
 * Vanilla JavaScript, no dependencies. Content and settings live in assets/js/data.js (window.PLOTLINE).
 * Sections:
 *  1. Settings that aren't content (storage keys, the preview clock)
 *  2. Helpers (formatting, safe storage, URL parameters, announcements)
 *  3. Time: Eastern "today", time zone math, office days and holidays
 *  4. Menu, header, scroll reveal, copyright year, "what's new" note
 *  5. Chart drawing (SVG line, bar and stacked bar charts; HTML bar lists)
 *  6. Hero dashboard (index.html)
 *  7. Connectors and use cases (index.html)
 *  8. Query bar (product.html)
 *  9. Scheduled reports and alerts (product.html)
 * 10. Integrations directory (integrations.html)
 * 11. Pricing: billing switch and seat calculator (pricing.html)
 * 12. Customer stories (customers.html)
 * 13. Changelog (changelog.html)
 * 14. Company: team, office hours, careers (company.html)
 * 15. Security: what each connection mode stores (security.html)
 * 16. Forms and the demo or trial request (demo.html)
 * 17. Boot
 */
(function () {
  'use strict';

  var D = window.PLOTLINE;
  if (!D) return;

  /* ------------------------------------------------------------------
   * 1. Settings
   * ------------------------------------------------------------------ */
  // localStorage keys. Values are validated when read (see DOCS.md, "Saved data").
  var KEYS = {
    range: 'plotline:range',       // '7d' | '30d' | '90d': the hero dashboard's date range
    pricing: 'plotline:pricing',   // { billing: 'monthly' | 'yearly', seats: 1..100 }
    draft: 'plotline:demo-draft'   // { v: 1, kind, first, last, email, company, size, sources: [], message }
  };

  // A preview parameter ?now=YYYY-MM-DDTHH:MM (Eastern) pretends it is another moment, for reviews and
  // screenshots. Set to false on a live site if you'd rather not have it.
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
  function plural(n, one, many) { return groupThousands(String(n)) + ' ' + (n === 1 ? one : (many || one + 's')); }
  // Whole dollars: 15360 -> "$15,360".
  function money(n) { return '$' + groupThousands(String(Math.round(n))); }
  // Dollars and cents: 38.554 -> "$38.55".
  function cents(n) { var c = Math.round(n * 100); return '$' + groupThousands(String(Math.floor(c / 100))) + '.' + pad(c % 100); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }
  function sum(list) { var t = 0; for (var i = 0; i < list.length; i++) t += list[i]; return t; }
  function announce(msg) {
    var r = $('#live-region');
    if (!r) return;
    r.textContent = '';
    setTimeout(function () { r.textContent = msg; }, 40);
  }
  function refCode(prefix, length) {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
    for (var i = 0; i < length; i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
    return prefix + '-' + s;
  }
  // "+11.6%" / "-2.0%" for a change from `prev` to `cur`.
  function pctChange(cur, prev) {
    if (!prev) return { text: 'new', up: true };
    var p = (cur / prev - 1) * 100;
    var r = Math.round(p * 10) / 10;
    return { text: (r >= 0 ? '+' : '−') + Math.abs(r).toFixed(1) + '%', up: r >= 0 };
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
    try {
      var v = JSON.parse(safeStorage.getItem(key));
      return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
    } catch (e) { return null; }
  }
  function writeJSON(key, value) {
    if (value === null) safeStorage.removeItem(key);
    else safeStorage.setItem(key, JSON.stringify(value));
  }

  var params = new URLSearchParams(window.location.search);
  function intParam(name, lo, hi) {
    var raw = params.get(name);
    if (raw === null || !/^\d{1,6}$/.test(raw)) return null;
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
  // A wall-clock time in a zone to a Date: zonedToDate(2026, 12, 14, 10, 0, 'America/New_York').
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
  function weekdayOf(day) { return (day + 4) % 7; } // 1970-01-01 was a Thursday
  function longDate(day) { var p = ymdOf(day); return WEEKDAYS[weekdayOf(day)] + ', ' + MONTHS[p.m - 1] + ' ' + p.d + ', ' + p.y; }
  function shortDate(day) { var p = ymdOf(day); return MONTHS[p.m - 1].slice(0, 3) + ' ' + p.d + ', ' + p.y; }
  function monthDay(day) { var p = ymdOf(day); return MONTHS[p.m - 1].slice(0, 3) + ' ' + p.d; }
  function isoDay(day) { var p = ymdOf(day); return p.y + '-' + pad(p.m) + '-' + pad(p.d); }
  function parseIsoDay(s) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s); return m ? dayNumber(+m[1], +m[2], +m[3]) : null; }
  function hm(s) { var p = s.split(':'); return +p[0] * 60 + +p[1]; }
  // "10:00" -> "10:00 a.m."
  function clock12(s) {
    var t = hm(s), h = Math.floor(t / 60), m = t % 60;
    return (h % 12 || 12) + ':' + pad(m) + (h < 12 ? ' a.m.' : ' p.m.');
  }

  // "Now": the real time, or ?now=YYYY-MM-DDTHH:MM read as Eastern time.
  var NOW = (function () {
    var raw = ALLOW_NOW_PARAM ? params.get('now') : null;
    var m = raw && /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/.exec(raw);
    if (m) return zonedToDate(+m[1], +m[2], +m[3], +m[4], +m[5], ZONE);
    return new Date();
  })();
  var NOW_PARTS = zoneParts(NOW, ZONE);
  var TODAY = dayNumber(NOW_PARTS.y, NOW_PARTS.m, NOW_PARTS.d);

  // Company holidays (the office is closed and no demos are booked). Rules, not dates, so they work for any
  // year: New Year's Day, Memorial Day, Juneteenth, Independence Day, Labor Day, Thanksgiving and the day
  // after, Christmas Eve and Christmas Day. A fixed date on a weekend is observed on the Friday before or the
  // Monday after.
  function nthWeekday(y, m, weekday, n) { // n = 1..5, or -1 for the last
    if (n > 0) {
      var first = dayNumber(y, m, 1);
      return first + ((weekday - weekdayOf(first) + 7) % 7) + (n - 1) * 7;
    }
    var last = dayNumber(y, m + 1, 1) - 1;
    return last - ((weekdayOf(last) - weekday + 7) % 7);
  }
  function observed(day) { var w = weekdayOf(day); return w === 6 ? day - 1 : w === 0 ? day + 1 : day; }
  var holidayCache = {};
  function holidays(y) {
    if (holidayCache[y]) return holidayCache[y];
    var thanksgiving = nthWeekday(y, 11, 4, 4);
    var list = [
      observed(dayNumber(y, 1, 1)),
      nthWeekday(y, 5, 1, -1),
      observed(dayNumber(y, 6, 19)),
      observed(dayNumber(y, 7, 4)),
      nthWeekday(y, 9, 1, 1),
      thanksgiving, thanksgiving + 1,
      dayNumber(y, 12, 24), observed(dayNumber(y, 12, 25))
    ];
    var set = {};
    list.forEach(function (d) { set[d] = true; });
    holidayCache[y] = set;
    return set;
  }
  function isHoliday(day) {
    var y = ymdOf(day).y;
    return !!(holidays(y)[day] || holidays(y + 1)[day]); // Jan 1 on a Saturday is observed on Dec 31
  }
  function isOfficeDay(day) { var w = weekdayOf(day); return w !== 0 && w !== 6 && !isHoliday(day); }
  // The next `count` office days strictly after `from`.
  function officeDaysAfter(from, count) {
    var out = [], day = from;
    while (out.length < count && day < from + 400) { day += 1; if (isOfficeDay(day)) out.push(day); }
    return out;
  }

  var VISITOR_ZONE = (function () {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ZONE; } catch (e) { return ZONE; }
  })();
  function formatIn(date, zone, opts) {
    try { return new Intl.DateTimeFormat('en-US', Object.assign({ timeZone: zone }, opts)).format(date); } catch (e) { return date.toString(); }
  }
  function zoneAbbr(date, zone) {
    try {
      var p = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'short' }).formatToParts(date);
      for (var i = 0; i < p.length; i++) if (p[i].type === 'timeZoneName') return p[i].value;
    } catch (e) { /* fall through */ }
    return '';
  }

  /* ------------------------------------------------------------------
   * 4. Menu, header, reveal, year, what's new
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
    var onScroll = function () { header.classList.toggle('shadow-[0_1px_0_#141413]', window.scrollY > 8); };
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

  function initYear() {
    $$('[data-year]').forEach(function (el) { el.textContent = String(NOW_PARTS.y); });
  }

  // The newest release, and whether it still counts as new (less than NEW_DAYS old).
  function latestRelease() {
    var r = D.RELEASES[0];
    var day = parseIsoDay(r.date);
    return { release: r, day: day, isNew: day !== null && TODAY - day >= 0 && TODAY - day < D.NEW_DAYS };
  }
  function initWhatsNew() {
    var L = latestRelease();
    $$('[data-whatsnew]').forEach(function (el) {
      var chip = $('[data-whatsnew-chip]', el), text = $('[data-whatsnew-text]', el);
      if (chip) { chip.textContent = L.isNew ? 'New' : 'Latest'; }
      if (text) text.textContent = 'Plotline ' + L.release.version + ': ' + L.release.title;
    });
  }

  /* ------------------------------------------------------------------
   * 5. Charts
   * Every chart is drawn as inline SVG (or HTML bars) from numbers, sized to its container and redrawn on
   * resize. Charts are aria-hidden; each comes with a text equivalent (a table, a list or a live readout).
   * ------------------------------------------------------------------ */
  var COLOR = { c1: '#d63c1a', c2: '#141413', c3: '#2f5bd3', c4: '#b8860b', c5: '#237a6d', c6: '#a39d90' };
  var GRID = '#e7e3da', AXIS = '#66625a';
  // Each chart element keeps its latest draw function; on resize, the charts still on the page are redrawn.
  var redrawEls = [];
  function onResize(el, fn) {
    el.__redraw = fn;
    if (redrawEls.indexOf(el) === -1) redrawEls.push(el);
  }
  (function () {
    var t = null, lastW = window.innerWidth;
    window.addEventListener('resize', function () {
      clearTimeout(t);
      t = setTimeout(function () {
        if (window.innerWidth === lastW) return;
        lastW = window.innerWidth;
        redrawEls = redrawEls.filter(function (el) { return el.isConnected; });
        redrawEls.forEach(function (el) { el.__redraw(); });
      }, 120);
    });
  })();

  // A rounded axis top and step: niceScale(184200) -> { max: 200000, step: 50000 }.
  function niceScale(maxValue, ticks) {
    ticks = ticks || 4;
    if (!(maxValue > 0)) return { max: ticks, step: 1 };
    var raw = maxValue / ticks;
    var mag = Math.pow(10, Math.floor(Math.log10(raw)));
    var steps = [1, 2, 2.5, 5, 10];
    for (var i = 0; i < steps.length; i++) {
      if (steps[i] * mag * ticks >= maxValue) return { max: steps[i] * mag * ticks, step: steps[i] * mag };
    }
    return { max: 10 * mag * ticks, step: 10 * mag };
  }
  // Value formats by unit. `short` is for axis labels.
  function fmtValue(unit, v, short) {
    switch (unit) {
      case 'usd':
        if (short) return v >= 1e6 ? '$' + trim(v / 1e6) + 'M' : v >= 1e3 ? '$' + trim(v / 1e3) + 'k' : '$' + Math.round(v);
        return money(v);
      case 'usdk': return '$' + trim(v) + 'k';
      case 'k': return trim(v) + 'k';
      case 'pct': return trim(v) + '%';
      case 'days': return short ? String(v) : plural(v, 'day');
      case 'h': return trim(v) + ' h';
      default: return short && v >= 1e4 ? trim(v / 1e3) + 'k' : groupThousands(String(Math.round(v)));
    }
  }
  function trim(v) { return String(Math.round(v * 10) / 10); }
  // Up to `max` evenly spread tick indexes out of n points, always including the first and the last.
  function tickIndexes(n, max) {
    if (n <= max) return Array.apply(null, Array(n)).map(function (_, i) { return i; });
    var out = [];
    for (var k = 0; k < max; k++) out.push(Math.round(k * (n - 1) / (max - 1)));
    return out;
  }
  function textEl(x, y, s, anchor, extra) {
    return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + (anchor || 'start') + '" fill="' + AXIS + '" font-size="11" class="font-mono"' + (extra || '') + '>' + escapeHtml(s) + '</text>';
  }

  /* Line chart.
   * opts: values, labels (per point), compare (optional dashed series), unit, height, color, area (bool),
   * splitAt (index where the line turns from gray to the signal color), maxTicks, interactive (tooltip, arrows),
   * tip(i) -> HTML for the tooltip, readout(i) -> text for screen readers. */
  function lineChart(el, opts) {
    el.__kind = 'line';
    if (el.__line) { el.__line.update(opts, true); return el.__line; }
    var state = { index: null };
    function draw() {
      var W = Math.max(260, el.clientWidth || 600), H = opts.height || 220;
      var padL = 46, padR = 12, padT = 12, padB = 26;
      var all = opts.values.concat(opts.compare || []);
      var minV = opts.zero === false ? Math.min.apply(null, all) : 0;
      var scale = niceScale(Math.max.apply(null, all) - (opts.zero === false ? 0 : 0));
      var top = scale.max, bottom = 0;
      if (opts.zero === false) {
        var span = Math.max.apply(null, all) - minV;
        var s2 = niceScale(span * 1.15 || 1);
        bottom = Math.floor(minV / s2.step) * s2.step;
        top = bottom + s2.max;
        while (top < Math.max.apply(null, all)) top += s2.step;
        scale = { max: top, step: s2.step };
      }
      var n = opts.values.length;
      var x = function (i) { return padL + (n === 1 ? 0 : i * (W - padL - padR) / (n - 1)); };
      var y = function (v) { return padT + (H - padT - padB) * (1 - (v - bottom) / (top - bottom)); };
      var out = '';
      for (var t = bottom; t <= top + 1e-9; t += scale.step) {
        out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + y(t).toFixed(1) + '" y2="' + y(t).toFixed(1) + '" stroke="' + (t === bottom ? '#141413' : GRID) + '" stroke-width="1"/>';
        out += textEl(padL - 8, y(t) + 4, fmtValue(opts.unit, t, true), 'end');
      }
      tickIndexes(n, opts.maxTicks || (W < 480 ? 4 : 6)).forEach(function (i, k, arr) {
        var anchor = k === 0 ? 'start' : k === arr.length - 1 ? 'end' : 'middle';
        out += textEl(x(i), H - 6, opts.labels[i], anchor);
      });
      function path(vals) { return vals.map(function (v, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); }).join(''); }
      if (opts.compare) out += '<path d="' + path(opts.compare) + '" fill="none" stroke="' + COLOR.c6 + '" stroke-width="1.5" stroke-dasharray="4 4"/>';
      var color = COLOR[opts.color || 'c1'];
      if (opts.area) {
        out += '<path d="' + path(opts.values) + 'L' + x(n - 1).toFixed(1) + ' ' + y(bottom).toFixed(1) + 'L' + x(0).toFixed(1) + ' ' + y(bottom).toFixed(1) + 'Z" fill="' + color + '" fill-opacity=".09"/>';
      }
      if (typeof opts.splitAt === 'number') {
        var a = opts.values.slice(0, opts.splitAt + 1), b = opts.values.slice(opts.splitAt);
        out += '<path d="' + path(a) + '" fill="none" stroke="' + COLOR.c6 + '" stroke-width="2.5"/>';
        out += '<path d="' + b.map(function (v, i) { return (i ? 'L' : 'M') + x(i + opts.splitAt).toFixed(1) + ' ' + y(v).toFixed(1); }).join('') + '" fill="none" stroke="' + color + '" stroke-width="2.5"/>';
        out += '<line x1="' + x(opts.splitAt).toFixed(1) + '" x2="' + x(opts.splitAt).toFixed(1) + '" y1="' + padT + '" y2="' + (H - padB) + '" stroke="#141413" stroke-dasharray="2 3"/>';
      } else {
        out += '<path d="' + path(opts.values) + '" fill="none" stroke="' + color + '" stroke-width="2.25" stroke-linejoin="round"/>';
      }
      if (opts.interactive && state.index !== null) {
        var i = state.index, xi = x(i);
        out += '<line x1="' + xi.toFixed(1) + '" x2="' + xi.toFixed(1) + '" y1="' + padT + '" y2="' + (H - padB) + '" stroke="#141413" stroke-width="1"/>';
        if (opts.compare) out += '<circle cx="' + xi.toFixed(1) + '" cy="' + y(opts.compare[i]).toFixed(1) + '" r="3.5" fill="#fff" stroke="' + COLOR.c6 + '" stroke-width="2"/>';
        out += '<circle cx="' + xi.toFixed(1) + '" cy="' + y(opts.values[i]).toFixed(1) + '" r="4.5" fill="#fff" stroke="' + color + '" stroke-width="2.5"/>';
      }
      var svg = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" class="block" aria-hidden="true" focusable="false">' + out + '</svg>';
      var tip = '';
      if (opts.interactive && state.index !== null && opts.tip) {
        var left = clamp(x(state.index), 80, W - 80);
        tip = '<div class="tip" style="left:' + left.toFixed(0) + 'px;top:2px" data-chart-tip>' + opts.tip(state.index) + '</div>';
      }
      el.innerHTML = svg + tip;
      state.geom = { x: x, n: n, padL: padL, padR: padR, W: W };
    }
    function indexAt(clientX) {
      var g = state.geom, rect = el.getBoundingClientRect();
      var rel = (clientX - rect.left - g.padL) / (g.W - g.padL - g.padR);
      return clamp(Math.round(rel * (g.n - 1)), 0, g.n - 1);
    }
    function setIndex(i, speak) {
      state.index = i;
      draw();
      if (speak && i !== null && opts.readout) announce(opts.readout(i));
    }
    // Listeners are added once per element and only act while it shows an interactive line chart.
    var live = function () { return el.__kind === 'line' && opts.interactive; };
    el.addEventListener('pointermove', function (e) { if (live() && state.geom) setIndex(indexAt(e.clientX), false); });
    el.addEventListener('pointerleave', function () { if (live() && document.activeElement !== el) setIndex(null, false); });
    el.addEventListener('focus', function () { if (live() && state.index === null) setIndex(opts.values.length - 1, true); });
    el.addEventListener('blur', function () { if (live()) setIndex(null, false); });
    el.addEventListener('keydown', function (e) {
        if (!live()) return;
        var n = opts.values.length, i = state.index === null ? n - 1 : state.index;
        if (e.key === 'ArrowLeft') i -= 1;
        else if (e.key === 'ArrowRight') i += 1;
        else if (e.key === 'Home') i = 0;
        else if (e.key === 'End') i = n - 1;
        else if (e.key === 'Escape') { setIndex(null, false); return; }
        else return;
        e.preventDefault();
        setIndex(clamp(i, 0, n - 1), true);
    });
    draw();
    var api = {
      // update(next) merges settings; update(next, true) replaces them all.
      update: function (next, replace) {
        if (replace) opts = next; else Object.keys(next).forEach(function (k) { opts[k] = next[k]; });
        el.__kind = 'line';
        state.index = null;
        draw();
        onResize(el, draw);
      },
      redraw: draw
    };
    el.__line = api;
    onResize(el, draw);
    return api;
  }

  /* Vertical bar chart (one series, or stacked series).
   * opts: labels, values or series [{ name, color, values }], unit, height, color(i) -> palette key,
   * threshold (a dashed rule), maxTicks for labels. */
  function barChart(el, opts) {
    el.__kind = 'bar';
    function draw() {
      var W = Math.max(260, el.clientWidth || 600), H = opts.height || 220;
      var padL = 46, padR = 8, padT = 14, padB = 26;
      var n = opts.labels.length;
      var totals = opts.series
        ? opts.labels.map(function (_, i) { return sum(opts.series.map(function (s) { return s.values[i]; })); })
        : opts.values;
      var scale = niceScale(Math.max.apply(null, totals.concat(opts.threshold ? [opts.threshold] : [])));
      var y = function (v) { return padT + (H - padT - padB) * (1 - v / scale.max); };
      var band = (W - padL - padR) / n, bw = Math.max(3, Math.min(56, band * (n > 14 ? 0.7 : 0.58)));
      var out = '';
      for (var t = 0; t <= scale.max + 1e-9; t += scale.step) {
        out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + y(t).toFixed(1) + '" y2="' + y(t).toFixed(1) + '" stroke="' + (t === 0 ? '#141413' : GRID) + '"/>';
        out += textEl(padL - 8, y(t) + 4, fmtValue(opts.unit, t, true), 'end');
      }
      var ticks = {};
      tickIndexes(n, opts.maxTicks || (W < 480 ? 5 : 8)).forEach(function (i) { ticks[i] = true; });
      for (var i = 0; i < n; i++) {
        var cx = padL + band * i + band / 2, x0 = cx - bw / 2;
        if (opts.series) {
          var acc = 0;
          opts.series.forEach(function (s) {
            var v = s.values[i];
            out += '<rect x="' + x0.toFixed(1) + '" y="' + y(acc + v).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + (y(acc) - y(acc + v)).toFixed(1) + '" fill="' + COLOR[s.color] + '" stroke="#fff" stroke-width="1"/>';
            acc += v;
          });
        } else {
          var key = opts.color ? opts.color(i) : 'c2';
          out += '<rect x="' + x0.toFixed(1) + '" y="' + y(opts.values[i]).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + (y(0) - y(opts.values[i])).toFixed(1) + '" fill="' + COLOR[key] + '"/>';
          if (opts.valueLabels && W >= 420) out += textEl(cx, y(opts.values[i]) - 5, fmtValue(opts.unit, opts.values[i], true), 'middle', ' fill-opacity="1"');
        }
        if (ticks[i]) {
          // Long category names are shortened to fit their bar ("Mountain" -> "Moun."); the text table keeps them whole.
          var lab = String(opts.labels[i]), fit = Math.max(3, Math.floor((band - 4) / 6.8));
          if (n <= 12 && lab.length > fit) lab = lab.slice(0, fit - 1) + '.';
          var edge = n > 12 && i === 0 ? ['start', x0] : n > 12 && i === n - 1 ? ['end', x0 + bw] : ['middle', cx];
          out += textEl(edge[1], H - 6, lab, edge[0]);
        }
      }
      if (opts.threshold) {
        out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + y(opts.threshold).toFixed(1) + '" y2="' + y(opts.threshold).toFixed(1) + '" stroke="#d63c1a" stroke-width="1.5" stroke-dasharray="5 4"/>';
      }
      el.innerHTML = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" class="block" aria-hidden="true" focusable="false">' + out + '</svg>';
    }
    draw();
    onResize(el, draw);
    return { update: function (next) { Object.keys(next).forEach(function (k) { opts[k] = next[k]; }); el.__kind = 'bar'; draw(); onResize(el, draw); }, redraw: draw };
  }

  // Horizontal bars in HTML: [{ label, value, color, note }]; widths relative to the largest value.
  function barList(el, rows, unit) {
    var max = Math.max.apply(null, rows.map(function (r) { return r.value; })) || 1;
    el.innerHTML = rows.map(function (r) {
      return '<li class="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-1">' +
        '<span class="truncate text-sm font-medium">' + escapeHtml(r.label) + '</span>' +
        '<span class="num text-sm">' + escapeHtml(r.text || fmtValue(unit, r.value)) + (r.note ? ' <span class="text-ink-faint">' + escapeHtml(r.note) + '</span>' : '') + '</span>' +
        '<span class="col-span-2 block h-2.5 bg-stone"><span class="block h-2.5 transition-[width] duration-500" style="width:' + (r.value / max * 100).toFixed(1) + '%;background:' + COLOR[r.color || 'c2'] + '"></span></span>' +
        '</li>';
    }).join('');
  }

  // A tiny line for KPI tiles.
  function sparkline(values, color) {
    var W = 120, H = 30, min = Math.min.apply(null, values), max = Math.max.apply(null, values), span = max - min || 1;
    var pts = values.map(function (v, i) { return (i * W / Math.max(1, values.length - 1)).toFixed(1) + ',' + (H - 3 - (v - min) / span * (H - 6)).toFixed(1); });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" class="block h-7 w-full" aria-hidden="true" focusable="false"><polyline points="' + pts.join(' ') + '" fill="none" stroke="' + COLOR[color] + '" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>';
  }

  // A visually hidden table that says what a chart shows.
  function srTable(caption, head, rows) {
    return '<div class="sr-only"><table><caption>' + escapeHtml(caption) + '</caption><thead><tr>' + head.map(function (h) { return '<th scope="col">' + escapeHtml(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return i ? '<td>' + escapeHtml(c) + '</td>' : '<th scope="row">' + escapeHtml(c) + '</th>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }

  /* ------------------------------------------------------------------
   * 6. Hero dashboard
   * ------------------------------------------------------------------ */
  // Totals for the last `days` days (ending yesterday) and the `days` before them.
  function dashStats(days) {
    var A = D.DASH, n = A.REVENUE.length;
    function slice(list, from, to) { return list.slice(n - from, n - to); }
    var rev = slice(A.REVENUE, days, 0), prevRev = slice(A.REVENUE, days * 2, days);
    var ord = slice(A.ORDERS, days, 0), prevOrd = slice(A.ORDERS, days * 2, days);
    var ses = slice(A.SESSIONS, days, 0), prevSes = slice(A.SESSIONS, days * 2, days);
    var R = sum(rev), PR = sum(prevRev), O = sum(ord), PO = sum(prevOrd), S = sum(ses), PS = sum(prevSes);
    return {
      days: days, rev: rev, prevRev: prevRev, ord: ord, ses: ses,
      revenue: R, orders: O, aov: R / O, conversion: O / S * 100,
      prev: { revenue: PR, orders: PO, aov: PR / PO, conversion: PO / PS * 100 }
    };
  }
  function initDashboard() {
    var root = $('[data-dash]');
    if (!root) return;
    var A = D.DASH;
    var saved = safeStorage.getItem(KEYS.range);
    var range = has(A.RANGES, saved) ? saved : A.DEFAULT_RANGE;
    var chartEl = $('[data-dash-chart]', root);
    var chart = null;

    function render(announceIt) {
      var days = A.RANGES[range];
      var s = dashStats(days);
      var first = TODAY - days; // the first day shown; the last is yesterday
      $$('[data-range]', root).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-range') === range ? 'true' : 'false'); });
      $$('[data-dash-period]', root).forEach(function (el) { el.textContent = monthDay(first) + ' – ' + shortDate(TODAY - 1); });
      $$('[data-dash-compare]', root).forEach(function (el) { el.textContent = 'vs. the ' + days + ' days before'; });
      var kpis = {
        revenue: { value: money(s.revenue), cur: s.revenue, prev: s.prev.revenue, spark: s.rev },
        orders: { value: groupThousands(String(s.orders)), cur: s.orders, prev: s.prev.orders, spark: s.ord },
        aov: { value: cents(s.aov), cur: s.aov, prev: s.prev.aov, spark: s.rev.map(function (v, i) { return v / s.ord[i]; }) },
        conversion: { value: s.conversion.toFixed(2) + '%', cur: s.conversion, prev: s.prev.conversion, spark: s.ord.map(function (v, i) { return v / s.ses[i]; }) }
      };
      Object.keys(kpis).forEach(function (k) {
        var tile = $('[data-kpi="' + k + '"]', root);
        if (!tile) return;
        var K = kpis[k], ch = pctChange(K.cur, K.prev);
        $('[data-kpi-value]', tile).textContent = K.value;
        var delta = $('[data-kpi-delta]', tile);
        delta.textContent = ch.text;
        delta.className = 'num px-1.5 py-0.5 text-xs font-medium ' + (ch.up ? 'delta-up' : 'delta-down');
        $('[data-kpi-delta-sr]', tile).textContent = (ch.up ? 'up ' : 'down ') + ch.text.replace(/^[+−]/, '') + ' on the ' + days + ' days before';
        $('[data-kpi-spark]', tile).innerHTML = sparkline(K.spark, k === 'revenue' ? 'c1' : 'c2');
      });
      var labels = s.rev.map(function (_, i) { return monthDay(first + i); });
      var tip = function (i) {
        var ch = pctChange(s.rev[i], s.prevRev[i]);
        return '<p class="font-semibold">' + escapeHtml(longDate(first + i).replace(/, \d{4}$/, '')) + '</p>' +
          '<p class="mt-1 flex justify-between gap-4"><span class="flex items-center gap-1.5"><span class="legend-dot bg-c1"></span>Revenue</span><span class="num">' + money(s.rev[i]) + '</span></p>' +
          '<p class="flex justify-between gap-4 text-ink-faint"><span class="flex items-center gap-1.5"><span class="legend-dot bg-c6"></span>' + days + ' days earlier</span><span class="num">' + money(s.prevRev[i]) + '</span></p>' +
          '<p class="num mt-1 ' + (ch.up ? 'text-up' : 'text-down') + '">' + ch.text + '</p>';
      };
      var readout = function (i) { return longDate(first + i) + ': revenue ' + money(s.rev[i]) + ', ' + money(s.prevRev[i]) + ' ' + days + ' days earlier.'; };
      var opts = { values: s.rev, compare: s.prevRev, labels: labels, unit: 'usd', area: true, height: chartEl.getAttribute('data-height') ? +chartEl.getAttribute('data-height') : 230, interactive: true, tip: tip, readout: readout, maxTicks: days === 7 ? 7 : undefined };
      if (chart) chart.update(opts); else chart = lineChart(chartEl, opts);
      var shares = A.CHANNEL_SHARE[range];
      barList($('[data-dash-channels]', root), A.CHANNELS.map(function (c, i) {
        return { label: c.name, value: s.revenue * shares[i], color: c.color, text: money(s.revenue * shares[i]), note: Math.round(shares[i] * 100) + '%' };
      }), 'usd');
      $$('[data-dash-total]', root).forEach(function (el) { el.textContent = money(s.revenue); });
      if (announceIt) announce('Showing the last ' + days + ' days: revenue ' + money(s.revenue) + ', ' + pctChange(s.revenue, s.prev.revenue).text + '.');
    }
    $$('[data-range]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var r = b.getAttribute('data-range');
        if (!has(A.RANGES, r) || r === range) return;
        range = r;
        safeStorage.setItem(KEYS.range, range);
        render(true);
      });
    });
    render(false);
  }

  /* ------------------------------------------------------------------
   * 7. Connectors and use cases (home)
   * ------------------------------------------------------------------ */
  // A drawn glyph for each integration (24 x 24, stroked).
  var GLYPHS = {
    postgres: '<ellipse cx="12" cy="6" rx="7" ry="2.6"/><path d="M5 6v12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6"/><path d="M5 12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6"/>',
    mysql: '<ellipse cx="12" cy="6" rx="7" ry="2.6"/><path d="M5 6v12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6"/><path d="M9 11.5l3 3 3-3"/>',
    documents: '<path d="M8 4H6.5A1.5 1.5 0 0 0 5 5.5v4L3.5 12 5 14.5v4A1.5 1.5 0 0 0 6.5 20H8M16 4h1.5A1.5 1.5 0 0 1 19 5.5v4l1.5 2.5-1.5 2.5v4a1.5 1.5 0 0 1-1.5 1.5H16"/><path d="M10 9h4M10 12h4M10 15h2"/>',
    warehouse: '<path d="M3 10l9-6 9 6"/><path d="M5 9v11h14V9"/><path d="M9 20v-6h6v6M9 17h6"/>',
    lake: '<path d="M3 15c2 0 2-1.5 4.5-1.5S10 15 12 15s2-1.5 4.5-1.5S19 15 21 15"/><path d="M3 19c2 0 2-1.5 4.5-1.5S10 19 12 19s2-1.5 4.5-1.5S19 19 21 19"/><rect x="8" y="4" width="8" height="7"/><path d="M8 7.5h8"/>',
    events: '<path d="M3 12h3l2-6 4 12 2-6h7"/>',
    sheets: '<rect x="4" y="4" width="16" height="16"/><path d="M4 9h16M4 14h16M10 4v16"/>',
    xlsx: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 12l5 5M14 12l-5 5"/>',
    csv: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 12h7M9 15h7M9 18h4"/>',
    drive: '<path d="M3 7h6l2 2h10v10H3z"/><path d="M12 12v5M9.5 14.5L12 17l2.5-2.5"/>',
    api: '<path d="M8 6l-5 6 5 6M16 6l5 6-5 6M14 4l-4 16"/>',
    crm: '<circle cx="9" cy="8" r="3"/><path d="M3.5 19c.5-3.2 2.7-5 5.5-5s5 1.8 5.5 5"/><path d="M16 6h5M16 10h5M17.5 14H21"/>',
    storefront: '<path d="M4 9l1.5-5h13L20 9"/><path d="M4 9c0 1.7 1.3 2.5 2.7 2.5S9.3 10.7 9.3 9c0 1.7 1.3 2.5 2.7 2.5s2.7-.8 2.7-2.5c0 1.7 1.3 2.5 2.6 2.5S20 10.7 20 9"/><path d="M5.5 11.5V20h13v-8.5M10 20v-5h4v5"/>',
    pos: '<rect x="5" y="3" width="14" height="18"/><path d="M8 7h8v4H8z"/><path d="M8 14h1.5M11.25 14h1.5M14.5 14H16M8 17h1.5M11.25 17h1.5M14.5 17H16"/>',
    ads: '<path d="M4 10v4h3l6 4V6L7 10z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/>',
    email: '<rect x="3" y="5" width="18" height="14"/><path d="M3 6l9 7 9-7"/>',
    web: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.6 2.6 14.4 0 17M12 3.5c-2.6 2.6-2.6 14.4 0 17"/>',
    ledger: '<path d="M5 3h13v18H5z"/><path d="M9 3v18M12 8h4M12 12h4M12 16h3"/>',
    payments: '<rect x="3" y="6" width="18" height="12"/><path d="M3 10h18M7 15h4"/>',
    payroll: '<circle cx="12" cy="12" r="8.5"/><path d="M14.5 9.2c-.5-.9-1.4-1.4-2.5-1.4-1.5 0-2.6.8-2.6 2 0 2.8 5.3 1.5 5.3 4.3 0 1.2-1.1 2.1-2.7 2.1-1.2 0-2.2-.6-2.7-1.6M12 6.2v1.6M12 16.2v1.6"/>',
    helpdesk: '<path d="M4 13v-1a8 8 0 0 1 16 0v1"/><rect x="3" y="13" width="4" height="6"/><rect x="17" y="13" width="4" height="6"/><path d="M19 19c0 1.2-1.5 2-4 2h-2"/>',
    chat: '<path d="M4 5h16v11H10l-4 4v-4H4z"/><path d="M8 9.5h8M8 12.5h5"/>',
    tracking: '<path d="M5 3l12 8-5.5 1.2L14.5 19l-2.6 1.2-3-6.9L5 17z"/>',
    billing: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/><path d="M12 8v8M9.5 10.5h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4"/>'
  };
  function glyph(id, cls) {
    var inner = has(GLYPHS, id) ? GLYPHS[id] : '<circle cx="12" cy="12" r="8"/>';
    return '<svg viewBox="0 0 24 24" class="' + (cls || 'size-6') + '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }
  function initConnectors() {
    var el = $('[data-connectors]');
    if (!el) return;
    var ids = (el.getAttribute('data-connectors') || '').split(/\s+/);
    var byId = {};
    D.INTEGRATIONS.forEach(function (i) { byId[i.id] = i; });
    el.innerHTML = ids.filter(function (id) { return has(byId, id); }).map(function (id, k) {
      var it = byId[id];
      return '<li class="flex min-h-32 flex-col justify-between border-r border-b border-line p-4">' +
        '<span class="flex items-start justify-between gap-2"><span class="text-ink">' + glyph(id, 'size-7') + '</span><span class="label">' + pad(k + 1) + '</span></span>' +
        '<span><span class="block text-[15px] leading-tight font-semibold">' + escapeHtml(it.name) + '</span><span class="mt-1 block font-mono text-[11.5px] text-ink-faint">' + escapeHtml(D.INT_MODES[it.mode]) + '</span></span></li>';
    }).join('');
  }

  // Case charts: before (gray) and after (signal color).
  function caseChart(el, c, height) {
    var ch = c.chart;
    if (ch.type === 'line') {
      return lineChart(el, { values: ch.values, labels: ch.values.map(function (_, i) { return 'Wk ' + (i + 1); }), unit: ch.unit, splitAt: ch.switchAt, height: height || 180, zero: false, maxTicks: 4 });
    }
    return barChart(el, { labels: ch.labels, values: ch.values, unit: ch.unit, height: height || 180, color: function (i) { return i < ch.switchAt ? 'c6' : 'c1'; }, valueLabels: true });
  }
  function caseTable(c) {
    var ch = c.chart;
    var labels = ch.labels || ch.values.map(function (_, i) { return 'Week ' + (i + 1); });
    return srTable(ch.title + ' at ' + c.company, ['Period', 'Value', ''], labels.map(function (l, i) { return [l, fmtValue(ch.unit, ch.values[i]), i < ch.switchAt ? ch.before : ch.after]; }));
  }

  function initUseCases() {
    var root = $('[data-usecases]');
    if (!root) return;
    var tabs = $$('[role="tab"]', root);
    var panel = $('[data-usecase-panel]', root);
    var byId = {};
    D.CASES.forEach(function (c) { byId[c.id] = c; });
    var chart = null;
    function show(tab, focus) {
      var id = tab.getAttribute('data-case');
      if (!has(byId, id)) return;
      var c = byId[id];
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
      });
      panel.setAttribute('aria-labelledby', tab.id);
      $('[data-uc-team]', panel).textContent = D.TEAM_TYPES[c.team] + ' · ' + c.company + ', ' + c.place;
      $('[data-uc-headline]', panel).textContent = c.headline;
      $('[data-uc-quote]', panel).textContent = '“' + c.quote + '”';
      $('[data-uc-person]', panel).textContent = c.person + ', ' + c.role;
      $('[data-uc-stat]', panel).textContent = c.stats[0][0];
      $('[data-uc-stat-label]', panel).textContent = c.stats[0][1];
      $('[data-uc-chart-title]', panel).textContent = c.chart.title;
      $('[data-uc-table]', panel).innerHTML = caseTable(c);
      var el = $('[data-uc-chart]', panel);
      chart = caseChart(el, c, 190);
      if (focus) tab.focus();
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { show(tab, false); });
      tab.addEventListener('keydown', function (e) {
        var j = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = tabs.length - 1;
        if (j === null) return;
        e.preventDefault();
        show(tabs[j], true);
      });
    });
    show(tabs[0], false);
    return chart;
  }

  /* ------------------------------------------------------------------
   * 8. Query bar
   * ------------------------------------------------------------------ */
  function normalize(s) { return ' ' + String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' '; }
  // The query whose every `match` group has a word in the question; most groups wins, then list order.
  function matchQuery(text) {
    var q = normalize(text), best = null, bestScore = 0;
    D.QUERIES.forEach(function (Q) {
      var ok = Q.match.every(function (group) { return group.some(function (w) { return q.indexOf(w) !== -1; }); });
      if (ok && Q.match.length > bestScore) { best = Q; bestScore = Q.match.length; }
    });
    return best;
  }
  // Period labels and point labels worked out from today.
  function periodInfo(kind, count) {
    var p = ymdOf(TODAY);
    if (kind === 'lastQuarter') {
      var q = Math.floor((p.m - 1) / 3), y = p.y;
      q -= 1;
      if (q < 0) { q = 3; y -= 1; }
      var start = dayNumber(y, q * 3 + 1, 1), end = dayNumber(y, q * 3 + 4, 1) - 1;
      return { label: 'Q' + (q + 1) + ' ' + y + ' (' + monthDay(start) + ' – ' + shortDate(end) + ')', short: 'Q' + (q + 1) + ' ' + y };
    }
    if (kind === 'last6Months' || kind === 'last12Months') {
      var n = kind === 'last6Months' ? 6 : 12, labels = [];
      for (var i = n; i >= 1; i--) {
        var mm = p.m - i, yy = p.y;
        while (mm < 1) { mm += 12; yy -= 1; }
        labels.push({ m: mm, y: yy });
      }
      var a = labels[0], b = labels[labels.length - 1];
      return {
        label: MONTHS[a.m - 1].slice(0, 3) + ' ' + (a.y !== b.y ? a.y + ' ' : '') + '– ' + MONTHS[b.m - 1].slice(0, 3) + ' ' + b.y,
        short: 'last ' + n + ' months',
        points: labels.map(function (l) { return MONTHS[l.m - 1].slice(0, 3) + (l.m === 1 ? ' ’' + String(l.y).slice(2) : ''); })
      };
    }
    if (kind === 'last26Weeks') {
      var lastSunday = TODAY - 1;
      while (weekdayOf(lastSunday) !== 0) lastSunday -= 1;
      var firstMonday = lastSunday - 26 * 7 + 1;
      var pts = [];
      for (var w = 0; w < 26; w++) pts.push(monthDay(firstMonday + w * 7));
      return { label: monthDay(firstMonday) + ' – ' + shortDate(lastSunday), short: 'last 26 weeks', points: pts };
    }
    // last30Days
    return { label: monthDay(TODAY - 30) + ' – ' + shortDate(TODAY - 1), short: 'last 30 days' };
  }
  function initQuery() {
    var form = $('[data-query-form]');
    if (!form) return;
    var input = form.elements.q;
    var out = $('[data-query-out]'), empty = $('[data-query-empty]'), error = $('[data-query-error]');
    var chartEl = $('[data-query-chart]'), listEl = $('[data-query-list]');
    var chart = null;
    var suggest = $('[data-query-suggest]');
    function chips(target) {
      target.innerHTML = D.QUERIES.map(function (Q) {
        return '<li><button type="button" class="filter-btn text-left" data-ask="' + escapeHtml(Q.id) + '">' + escapeHtml(Q.question) + '</button></li>';
      }).join('');
    }
    chips(suggest);
    chips($('[data-query-empty-suggest]'));
    function render(Q) {
      var info = periodInfo(Q.period);
      out.hidden = false;
      empty.hidden = true;
      $('[data-query-title]').textContent = Q.question;
      $('[data-query-period]').textContent = info.label;
      $('[data-query-reads]').textContent = Q.reads.replace('{period}', info.short);
      $('[data-query-note]').textContent = Q.note;
      $('[data-query-workspace]').textContent = D.QUERY_WORKSPACE;
      var legend = $('[data-query-legend]');
      legend.innerHTML = '';
      legend.hidden = true;
      chartEl.hidden = false;
      listEl.hidden = true;
      chartEl.innerHTML = '';
      chartEl.tabIndex = Q.chart === 'line' ? 0 : -1;
      if (Q.chart !== 'line') chartEl.removeAttribute('tabindex');
      var table;
      if (Q.chart === 'hbar') {
        chartEl.hidden = true;
        listEl.hidden = false;
        barList(listEl, Q.labels.map(function (l, i) { return { label: l, value: Q.values[i], color: i === 0 ? 'c1' : 'c2' }; }), Q.unit);
        table = '';
      } else if (Q.chart === 'stack') {
        var pts = info.points;
        chart = barChart(chartEl, { labels: pts, series: Q.series, unit: Q.unit, height: 240 });
        legend.hidden = false;
        legend.innerHTML = Q.series.map(function (s) { return '<li class="flex items-center gap-1.5"><span class="legend-dot" style="background:' + COLOR[s.color] + '"></span>' + escapeHtml(s.name) + '</li>'; }).join('');
        table = srTable(Q.question, ['Month'].concat(Q.series.map(function (s) { return s.name; })), pts.map(function (p, i) { return [p].concat(Q.series.map(function (s) { return fmtValue(Q.unit, s.values[i]); })); }));
      } else if (Q.chart === 'line') {
        var lp = info.points || Q.values.map(function (_, i) { return String(i + 1); });
        chart = lineChart(chartEl, {
          values: Q.values, labels: lp, unit: Q.unit, area: true, height: 240, zero: false, interactive: true,
          tip: function (i) { return '<p class="font-semibold">' + escapeHtml(lp[i]) + '</p><p class="num mt-1">' + escapeHtml(fmtValue(Q.unit, Q.values[i])) + '</p>'; },
          readout: function (i) { return lp[i] + ': ' + fmtValue(Q.unit, Q.values[i]); }
        });
        table = srTable(Q.question, ['Period', 'Value'], lp.map(function (p, i) { return [p, fmtValue(Q.unit, Q.values[i])]; }));
      } else {
        var maxI = Q.values.indexOf(Math.max.apply(null, Q.values));
        chart = barChart(chartEl, { labels: Q.labels, values: Q.values, unit: Q.unit, height: 240, valueLabels: true, maxTicks: 12, color: function (i) { return i === maxI ? 'c1' : 'c2'; } });
        table = srTable(Q.question, ['Category', 'Value'], Q.labels.map(function (l, i) { return [l, fmtValue(Q.unit, Q.values[i])]; }));
      }
      $('[data-query-table]').innerHTML = table;
      $('[data-query-hint]').hidden = Q.chart !== 'line';
    }
    function ask(text, fromChip) {
      var t = String(text).trim();
      error.hidden = true;
      input.removeAttribute('aria-invalid');
      if (!t) {
        error.hidden = false;
        input.setAttribute('aria-invalid', 'true');
        input.focus();
        return;
      }
      var Q = matchQuery(t);
      if (Q) {
        render(Q);
        setParams({ q: Q.id === D.QUERIES[0].id && fromChip === 'initial' ? null : t });
        announce('Chart: ' + Q.question + ', ' + periodInfo(Q.period).label + '.');
      } else {
        out.hidden = true;
        empty.hidden = false;
        $('[data-query-asked]').textContent = '“' + t + '”';
        setParams({ q: t });
        announce('No chart matched that question. Suggestions follow.');
      }
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); ask(input.value, false); });
    document.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-ask]') : null;
      if (!b) return;
      var id = b.getAttribute('data-ask');
      var Q = D.QUERIES.filter(function (q) { return q.id === id; })[0];
      if (!Q) return;
      input.value = Q.question;
      ask(Q.question, true);
      if (b.closest('[data-query-empty]')) input.focus();
    });
    // ?q= from a shared link (a question up to 120 characters), otherwise the first question.
    var fromUrl = params.get('q');
    if (fromUrl && fromUrl.length <= 120 && fromUrl.trim()) { input.value = fromUrl; ask(fromUrl, false); }
    else { input.value = ''; render(D.QUERIES[0]); }
    // Browsers may put a typed question back after Back; keep the field in step with the chart shown.
    window.addEventListener('pageshow', function (e) { if (!e.persisted) input.value = fromUrl && fromUrl.length <= 120 ? fromUrl : ''; });
  }

  /* ------------------------------------------------------------------
   * 9. Scheduled reports and alerts
   * ------------------------------------------------------------------ */
  // The next `count` deliveries after now, for 'daily' (weekdays), 'weekly' (Mondays) or 'monthly' (first Monday).
  function nextDeliveries(freq, time, count) {
    var out = [], t = hm(time);
    for (var day = TODAY; day < TODAY + 800 && out.length < count; day++) {
      var w = weekdayOf(day), p = ymdOf(day);
      var ok = freq === 'daily' ? (w >= 1 && w <= 5) : freq === 'weekly' ? w === 1 : (w === 1 && p.d <= 7);
      if (!ok) continue;
      var at = zonedToDate(p.y, p.m, p.d, Math.floor(t / 60), t % 60, ZONE);
      if (at.getTime() > NOW.getTime()) out.push({ day: day, at: at });
    }
    return out;
  }
  function initReports() {
    var root = $('[data-report]');
    if (!root) return;
    var freq = D.REPORT.DEFAULT_FREQ;
    var select = $('[data-report-time]', root);
    select.innerHTML = D.REPORT.TIMES.map(function (t) { return '<option value="' + t + '"' + (t === D.REPORT.DEFAULT_TIME ? ' selected' : '') + '>' + clock12(t) + ' ET</option>'; }).join('');
    function render() {
      var time = D.REPORT.TIMES.indexOf(select.value) >= 0 ? select.value : D.REPORT.DEFAULT_TIME;
      $$('[data-freq]', root).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-freq') === freq ? 'true' : 'false'); });
      var list = nextDeliveries(freq, time, 3);
      $('[data-report-next]', root).innerHTML = list.map(function (d) {
        return '<li class="flex items-baseline justify-between gap-3 border-b border-line py-2.5 last:border-b-0"><span class="font-medium">' + escapeHtml(longDate(d.day)) + '</span><span class="num shrink-0 text-sm text-ink-soft">' + clock12(time) + '</span></li>';
      }).join('');
      var rule = { daily: 'every weekday', weekly: 'every Monday', monthly: 'on the first Monday of each month' }[freq];
      $('[data-report-rule]', root).textContent = 'Sends ' + rule + ' at ' + clock12(time) + ' Eastern.';
      $('[data-report-subject]', root).textContent = 'Plotline · Online store, ' + (freq === 'daily' ? 'daily' : freq === 'weekly' ? 'weekly' : 'monthly') + ' summary';
      $('[data-report-date]', root).textContent = list.length ? longDate(list[0].day) : '';
      return list.length ? longDate(list[0].day) + ' at ' + clock12(time) : '';
    }
    $$('[data-freq]', root).forEach(function (b) {
      b.addEventListener('click', function () { freq = b.getAttribute('data-freq'); var next = render(); if (next) announce('Next delivery ' + next); });
    });
    select.addEventListener('change', render);
    window.addEventListener('pageshow', function (e) { if (!e.persisted) { select.value = D.REPORT.DEFAULT_TIME; render(); } });
    render();
  }

  function initAlert() {
    var root = $('[data-alert]');
    if (!root) return;
    var A = D.ALERT, n = D.DASH.ORDERS.length;
    var values = D.DASH.ORDERS.slice(n - A.DAYS);
    var first = TODAY - A.DAYS;
    var labels = values.map(function (_, i) { return monthDay(first + i); });
    var slider = $('[data-alert-threshold]', root);
    slider.min = A.MIN; slider.max = A.MAX; slider.value = A.DEFAULT;
    var chart = null;
    function render() {
      var th = clamp(parseInt(slider.value, 10) || A.DEFAULT, A.MIN, A.MAX);
      var below = values.filter(function (v) { return v < th; }).length;
      $('[data-alert-value]', root).textContent = String(th);
      $('[data-alert-count]', root).textContent = below === 0 ? 'No days in the last ' + A.DAYS + ' would have sent an alert.' : plural(below, 'day') + ' in the last ' + A.DAYS + ' would have sent an alert.';
      var opts = { labels: labels, values: values, unit: 'count', height: 190, threshold: th, color: function (i) { return values[i] < th ? 'c1' : 'c6'; }, maxTicks: 4 };
      if (chart) chart.update(opts); else chart = barChart($('[data-alert-chart]', root), opts);
    }
    slider.addEventListener('input', render);
    window.addEventListener('pageshow', function (e) { if (!e.persisted) { slider.value = A.DEFAULT; render(); } });
    render();
  }

  /* ------------------------------------------------------------------
   * 10. Integrations directory
   * ------------------------------------------------------------------ */
  function initIntegrations() {
    var root = $('[data-integrations]');
    if (!root) return;
    var list = $('[data-int-list]', root), countEl = $('[data-int-count]', root), emptyEl = $('[data-int-empty]', root);
    var search = $('[data-int-search]', root), filters = $('[data-int-filters]', root);
    var cat = params.get('category');
    if (!has(D.INT_CATEGORIES, cat)) cat = 'all';
    var q = (params.get('q') || '').slice(0, 60);
    search.value = q;
    var counts = { all: D.INTEGRATIONS.length };
    D.INTEGRATIONS.forEach(function (i) { counts[i.cat] = (counts[i.cat] || 0) + 1; });
    filters.innerHTML = ['all'].concat(Object.keys(D.INT_CATEGORIES)).map(function (k) {
      var name = k === 'all' ? 'All' : D.INT_CATEGORIES[k];
      return '<li><button type="button" class="filter-btn" data-int-cat="' + k + '" aria-pressed="false">' + escapeHtml(name) + ' <span class="num text-xs opacity-70">' + (counts[k] || 0) + '</span></button></li>';
    }).join('');
    function render(announceIt) {
      var nq = normalize(q).trim();
      var shown = D.INTEGRATIONS.filter(function (i) {
        if (cat !== 'all' && i.cat !== cat) return false;
        if (!nq) return true;
        return normalize(i.name + ' ' + i.desc + ' ' + D.INT_CATEGORIES[i.cat] + ' ' + D.INT_MODES[i.mode]).indexOf(nq) !== -1;
      });
      $$('[data-int-cat]', root).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-int-cat') === cat ? 'true' : 'false'); });
      list.innerHTML = shown.map(function (i) {
        return '<li class="flex flex-col border-r border-b border-line bg-paper p-5">' +
          '<div class="flex items-start justify-between gap-3"><span class="grid size-12 place-items-center border border-ink">' + glyph(i.id, 'size-6') + '</span>' +
          '<span class="label text-right">' + escapeHtml(D.INT_CATEGORIES[i.cat]) + '</span></div>' +
          '<h3 class="mt-4 text-lg leading-snug font-semibold">' + escapeHtml(i.name) + '</h3>' +
          '<p class="mt-2 flex-1 text-[15px] leading-relaxed text-ink-soft">' + escapeHtml(i.desc) + '</p>' +
          '<p class="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3 font-mono text-xs text-ink-soft"><span class="' + (i.mode === 'live' ? 'chip-new' : 'chip-fixed') + '">' + escapeHtml(D.INT_MODES[i.mode]) + '</span>' + escapeHtml(i.refresh) + '</p></li>';
      }).join('');
      countEl.textContent = (shown.length === D.INTEGRATIONS.length ? 'All ' : '') + plural(shown.length, 'source') + (cat !== 'all' ? ' in ' + D.INT_CATEGORIES[cat] : '') + (nq ? ' matching “' + q.trim() + '”' : '');
      emptyEl.hidden = shown.length > 0;
      setParams({ category: cat === 'all' ? null : cat, q: q.trim() || null });
      if (announceIt) announce(countEl.textContent);
    }
    filters.addEventListener('click', function (e) {
      var b = e.target.closest('[data-int-cat]');
      if (!b) return;
      var k = b.getAttribute('data-int-cat');
      cat = k === 'all' || has(D.INT_CATEGORIES, k) ? k : 'all';
      render(true);
    });
    var timer = null;
    search.addEventListener('input', function () {
      q = search.value.slice(0, 60);
      clearTimeout(timer);
      timer = setTimeout(function () { render(true); }, 180);
    });
    $('[data-int-reset]', root).addEventListener('click', function () { cat = 'all'; q = ''; search.value = ''; render(true); search.focus(); });
    window.addEventListener('pageshow', function (e) { if (!e.persisted) search.value = q; });
    render(false);
  }

  /* ------------------------------------------------------------------
   * 11. Pricing
   * ------------------------------------------------------------------ */
  function initPricing() {
    var root = $('[data-pricing]');
    if (!root) return;
    var P = D.PLANS, S = D.SEATS;
    var saved = readJSON(KEYS.pricing) || {};
    var billing = saved.billing === 'monthly' || saved.billing === 'yearly' ? saved.billing : 'yearly';
    var seats = typeof saved.seats === 'number' && saved.seats % 1 === 0 && saved.seats >= S.MIN && saved.seats <= S.MAX ? saved.seats : S.DEFAULT;
    var pb = params.get('billing');
    if (pb === 'monthly' || pb === 'yearly') billing = pb;
    var ps = intParam('seats', S.MIN, S.MAX);
    if (ps !== null) seats = ps;
    var slider = $('[data-seats]', root);
    slider.min = S.MIN; slider.max = S.MAX;
    slider.value = seats;
    function render() {
      $$('[data-billing]', root).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-billing') === billing ? 'true' : 'false'); });
      $$('[data-seats-out]', root).forEach(function (el) { el.textContent = plural(seats, 'seat'); });
      slider.setAttribute('aria-valuetext', plural(seats, 'seat'));
      ['team', 'business'].forEach(function (k) {
        var plan = P[k], per = plan[billing];
        var monthly = per * seats;
        $('[data-plan-price="' + k + '"]', root).textContent = '$' + per;
        $('[data-plan-total="' + k + '"]', root).textContent = money(monthly) + ' a month for ' + plural(seats, 'seat');
        $('[data-plan-billed="' + k + '"]', root).textContent = billing === 'yearly' ? 'Billed ' + money(monthly * 12) + ' once a year' : 'Billed monthly, cancel any time';
        $('[data-plan-cta="' + k + '"]', root).setAttribute('href', 'demo.html?' + (k === 'team' ? 'kind=trial&' : '') + 'plan=' + k + '&seats=' + seats);
      });
      var starter = $('[data-plan-total="starter"]', root);
      starter.textContent = seats <= P.starter.maxSeats ? 'Free for ' + plural(seats, 'seat') : 'Starter covers up to ' + P.starter.maxSeats + ' seats';
      var ent = $('[data-plan-total="enterprise"]', root);
      ent.textContent = seats >= P.enterprise.fromSeats ? 'Volume pricing for ' + plural(seats, 'seat') : 'For teams of ' + P.enterprise.fromSeats + ' seats or more';
      $('[data-plan-cta="enterprise"]', root).setAttribute('href', 'demo.html?plan=enterprise&seats=' + seats);
      var save = (P.team.monthly - P.team.yearly) * seats * 12;
      $('[data-savings]', root).textContent = billing === 'yearly'
        ? 'Yearly billing saves ' + money(save) + ' a year on Team for ' + plural(seats, 'seat') + '.'
        : 'Switch to yearly billing to save ' + money(save) + ' a year on Team for ' + plural(seats, 'seat') + '.';
      $$('[data-per-label]', root).forEach(function (el) { el.textContent = billing === 'yearly' ? 'per seat / month, billed yearly' : 'per seat / month'; });
      writeJSON(KEYS.pricing, { billing: billing, seats: seats });
    }
    $$('[data-billing]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        billing = b.getAttribute('data-billing') === 'monthly' ? 'monthly' : 'yearly';
        render();
        announce((billing === 'yearly' ? 'Yearly' : 'Monthly') + ' billing. Team is ' + $('[data-plan-total="team"]', root).textContent + '.');
      });
    });
    slider.addEventListener('input', function () { seats = clamp(parseInt(slider.value, 10) || S.DEFAULT, S.MIN, S.MAX); render(); });
    window.addEventListener('pageshow', function (e) { if (!e.persisted) { slider.value = seats; render(); } });
    render();
  }

  /* ------------------------------------------------------------------
   * 12. Customer stories
   * ------------------------------------------------------------------ */
  // A drawn mark for each customer.
  var MARKS = {
    tallowmere: '<rect width="40" height="40" fill="#141413"/><path d="M8 26h24M8 20h16M8 14h8" stroke="#fff" stroke-width="3"/><circle cx="30" cy="14" r="3" fill="#d63c1a"/>',
    bellhaven: '<rect width="40" height="40" fill="#2f5bd3"/><path d="M10 30V16l10-7 10 7v14z" fill="none" stroke="#fff" stroke-width="2.5"/><path d="M17 30v-7h6v7" stroke="#fff" stroke-width="2.5" fill="none"/>',
    lindenfold: '<rect width="40" height="40" fill="#b8860b"/><ellipse cx="20" cy="20" rx="8" ry="11" fill="#141413"/><path d="M20 9c-3 6 3 16 0 22" stroke="#b8860b" stroke-width="2" fill="none"/>',
    greenmeadow: '<rect width="40" height="40" fill="#237a6d"/><path d="M20 31V17M20 22c-6 0-9-4-9-9 6 0 9 4 9 9zM20 19c0-5 3-8 9-8 0 5-3 8-9 8z" fill="#fff"/>',
    stonefly: '<rect width="40" height="40" fill="#f3f1ec" stroke="#141413"/><path d="M6 30l10-16 6 9 4-5 8 12z" fill="#141413"/><circle cx="29" cy="11" r="3" fill="#d63c1a"/>',
    petrel: '<rect width="40" height="40" fill="#d63c1a"/><circle cx="13" cy="25" r="6" fill="none" stroke="#fff" stroke-width="2.5"/><circle cx="28" cy="25" r="6" fill="none" stroke="#fff" stroke-width="2.5"/><path d="M13 25l5-10h7l3 10M18 15h-3" stroke="#fff" stroke-width="2.5" fill="none"/>'
  };
  function mark(id, cls) {
    return '<svg viewBox="0 0 40 40" class="' + (cls || 'size-10') + ' shrink-0" aria-hidden="true" focusable="false">' + (has(MARKS, id) ? MARKS[id] : '<rect width="40" height="40" fill="#141413"/>') + '</svg>';
  }
  function initCustomers() {
    var root = $('[data-cases]');
    if (!root) return;
    var list = $('[data-case-list]', root), filters = $('[data-case-filters]', root), countEl = $('[data-case-count]', root);
    var team = params.get('team');
    if (!has(D.TEAM_TYPES, team)) team = 'all';
    filters.innerHTML = ['all'].concat(Object.keys(D.TEAM_TYPES)).map(function (k) {
      return '<li><button type="button" class="filter-btn" data-case-filter="' + k + '" aria-pressed="false">' + (k === 'all' ? 'All teams' : escapeHtml(D.TEAM_TYPES[k])) + '</button></li>';
    }).join('');
    function render(announceIt) {
      var shown = D.CASES.filter(function (c) { return team === 'all' || c.team === team; });
      $$('[data-case-filter]', root).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-case-filter') === team ? 'true' : 'false'); });
      list.innerHTML = shown.map(function (c, k) {
        return '<li class="grid gap-8 border-t-2 border-ink py-10 lg:grid-cols-12" id="' + c.id + '">' +
          '<div class="lg:col-span-5">' +
            '<div class="flex items-center gap-3">' + mark(c.id, 'size-11') + '<div><p class="font-semibold">' + escapeHtml(c.company) + '</p><p class="label mt-0.5">' + escapeHtml(D.TEAM_TYPES[c.team] + ' · ' + c.place + ' · ' + c.size) + '</p></div></div>' +
            '<h2 class="mt-6 text-[1.7rem] leading-[1.08] font-bold tracking-[-0.025em] text-balance">' + escapeHtml(c.headline) + '</h2>' +
            '<blockquote class="mt-5 border-l-2 border-signal pl-4 text-[17px] leading-relaxed text-ink-soft"><p>“' + escapeHtml(c.quote) + '”</p><footer class="mt-3 text-sm font-semibold text-ink">' + escapeHtml(c.person) + ', ' + escapeHtml(c.role) + '</footer></blockquote>' +
          '</div>' +
          '<div class="min-w-0 lg:col-span-7">' +
            '<dl class="grid grid-cols-3 border-y border-line">' + c.stats.map(function (s, i) {
              return '<div class="' + (i ? 'border-l border-line ' : '') + 'p-3 sm:p-4"><dt class="sr-only">' + escapeHtml(s[1]) + '</dt><dd class="num text-xl font-semibold tracking-tight sm:text-3xl">' + escapeHtml(s[0]) + '</dd><dd class="mt-1 text-xs leading-snug text-ink-faint sm:text-sm" aria-hidden="true">' + escapeHtml(s[1]) + '</dd></div>';
            }).join('') + '</dl>' +
            '<div class="mt-6 flex flex-wrap items-baseline justify-between gap-2"><h3 class="text-sm font-semibold">' + escapeHtml(c.chart.title) + '</h3>' +
              '<ul class="flex gap-4 font-mono text-xs text-ink-soft"><li class="flex items-center gap-1.5"><span class="legend-dot bg-c6"></span>' + escapeHtml(c.chart.before) + '</li><li class="flex items-center gap-1.5"><span class="legend-dot bg-c1"></span>' + escapeHtml(c.chart.after) + '</li></ul></div>' +
            '<div class="relative mt-3"><div data-case-chart="' + c.id + '"></div>' + caseTable(c) + '</div>' +
          '</div></li>';
      }).join('');
      shown.forEach(function (c) { caseChart($('[data-case-chart="' + c.id + '"]', list), c, 200); });
      countEl.textContent = team === 'all' ? plural(shown.length, 'story', 'stories') : plural(shown.length, 'story', 'stories') + ' from ' + D.TEAM_TYPES[team] + ' teams';
      setParams({ team: team === 'all' ? null : team });
      if (announceIt) announce(countEl.textContent);
    }
    filters.addEventListener('click', function (e) {
      var b = e.target.closest('[data-case-filter]');
      if (!b) return;
      var k = b.getAttribute('data-case-filter');
      team = has(D.TEAM_TYPES, k) ? k : 'all';
      render(true);
    });
    render(false);
  }

  /* ------------------------------------------------------------------
   * 13. Changelog
   * ------------------------------------------------------------------ */
  function initChangelog() {
    var root = $('[data-changelog]');
    if (!root) return;
    var list = $('[data-release-list]', root);
    var type = params.get('type');
    if (!has(D.CHANGE_TYPES, type)) type = 'all';
    var L = latestRelease();
    $$('[data-latest-version]').forEach(function (el) { el.textContent = L.release.version; });
    $$('[data-latest-date]').forEach(function (el) { el.textContent = L.day !== null ? shortDate(L.day) : L.release.date; });
    $$('[data-latest-age]').forEach(function (el) {
      var age = TODAY - L.day;
      // "5 days ago" while the release is recent; after 60 days only the date shows.
      el.textContent = age <= 0 ? 'today' : age === 1 ? 'yesterday' : age < 14 ? plural(age, 'day') + ' ago' : plural(Math.floor(age / 7), 'week') + ' ago';
      var wrap = el.closest('[data-latest-age-wrap]');
      if (wrap) wrap.hidden = age >= 60;
    });
    var counts = { all: 0 };
    D.RELEASES.forEach(function (r) { r.items.forEach(function (it) { counts.all += 1; counts[it[0]] = (counts[it[0]] || 0) + 1; }); });
    $$('[data-change-filter]', root).forEach(function (b) {
      var k = b.getAttribute('data-change-filter');
      var c = $('[data-change-count]', b);
      if (c) c.textContent = String(counts[k] || 0);
    });
    function render(announceIt) {
      $$('[data-change-filter]', root).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-change-filter') === type ? 'true' : 'false'); });
      var shownItems = 0;
      list.innerHTML = D.RELEASES.map(function (r, idx) {
        var items = r.items.filter(function (it) { return type === 'all' || it[0] === type; });
        if (!items.length) return '';
        shownItems += items.length;
        var day = parseIsoDay(r.date);
        var badges = idx === 0 ? (L.isNew ? '<span class="chip-new">New</span>' : '') + '<span class="chip border-ink bg-ink text-paper">Latest</span>' : '';
        return '<li class="grid gap-4 border-t border-ink py-8 md:grid-cols-12" id="v' + r.version.replace('.', '-') + '">' +
          '<div class="md:col-span-3"><p class="text-4xl font-bold tracking-[-0.03em] tabular-nums">' + escapeHtml(r.version) + '</p><p class="mt-1 font-mono text-sm text-ink-soft"><time datetime="' + r.date + '">' + (day !== null ? shortDate(day) : r.date) + '</time></p>' +
          (badges ? '<p class="mt-3 flex gap-2">' + badges + '</p>' : '') + '</div>' +
          '<div class="md:col-span-9"><h2 class="text-2xl font-bold tracking-[-0.02em]">' + escapeHtml(r.title) + '</h2><ul class="mt-4 grid gap-3">' +
          items.map(function (it) {
            return '<li class="grid grid-cols-[6.5rem_minmax(0,1fr)] items-baseline gap-3"><span><span class="chip-' + it[0] + '">' + escapeHtml(D.CHANGE_TYPES[it[0]]) + '</span></span><span class="leading-relaxed text-ink-soft">' + escapeHtml(it[1]) + '</span></li>';
          }).join('') + '</ul></div></li>';
      }).join('');
      $('[data-change-total]', root).textContent = plural(shownItems, 'change') + (type === 'all' ? '' : ' marked ' + D.CHANGE_TYPES[type]);
      setParams({ type: type === 'all' ? null : type });
      if (announceIt) announce($('[data-change-total]', root).textContent);
    }
    $$('[data-change-filter]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-change-filter');
        type = has(D.CHANGE_TYPES, k) ? k : 'all';
        render(true);
      });
    });
    render(false);
  }

  /* ------------------------------------------------------------------
   * 14. Company
   * ------------------------------------------------------------------ */
  // A flat portrait from a few settings: hair style, colors, glasses.
  function portrait(look) {
    var hair = {
      bob: '<path d="M30 46c0-16 9-25 20-25s20 9 20 25v14h-6V44c-6-1-12-5-15-10-3 6-9 9-13 10v16h-6z" fill="HC"/>',
      short: '<path d="M32 40c0-12 8-19 18-19s18 7 18 19c-4-6-10-8-18-8s-14 2-18 8z" fill="HC"/>',
      long: '<path d="M28 82V46c0-16 10-25 22-25s22 9 22 25v36h-9V46c-7-2-11-6-13-11-2 5-6 9-13 11v36z" fill="HC"/>',
      curly: '<g fill="HC"><circle cx="36" cy="34" r="7"/><circle cx="45" cy="27" r="7"/><circle cx="55" cy="27" r="7"/><circle cx="64" cy="34" r="7"/><circle cx="33" cy="43" r="5"/><circle cx="67" cy="43" r="5"/></g>',
      bun: '<circle cx="50" cy="18" r="8" fill="HC"/><path d="M32 42c0-13 8-20 18-20s18 7 18 20c-5-5-11-8-18-8s-13 3-18 8z" fill="HC"/>',
      beard: '<path d="M33 40c0-12 8-18 17-18s17 6 17 18c-4-5-10-7-17-7s-13 2-17 7z" fill="HC"/><path d="M34 50c1 13 8 20 16 20s15-7 16-20c-3 5-8 6-16 6s-13-1-16-6z" fill="HC"/>'
    }[look.hair] || '';
    hair = hair.replace(/HC/g, look.hairColor);
    var glasses = look.glasses ? '<g fill="none" stroke="#141413" stroke-width="2"><circle cx="43" cy="49" r="5"/><circle cx="57" cy="49" r="5"/><path d="M48 49h4"/></g>' : '';
    return '<svg viewBox="0 0 100 100" class="block aspect-square w-full" aria-hidden="true" focusable="false">' +
      '<rect width="100" height="100" fill="' + look.bg + '"/>' +
      '<path d="M0 100h100V96H0z" fill="#141413"/>' +
      (look.hair === 'long' ? hair : '') +
      '<path d="M18 100c2-16 14-24 32-24s30 8 32 24z" fill="' + look.shirt + '"/>' +
      '<rect x="44" y="62" width="12" height="14" fill="' + look.skin + '"/>' +
      '<ellipse cx="50" cy="48" rx="17" ry="19" fill="' + look.skin + '"/>' +
      (look.hair !== 'long' ? hair : '') + glasses +
      '<path d="M45 58c3 2 7 2 10 0" stroke="#141413" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
      '</svg>';
  }
  function initTeam() {
    var el = $('[data-team]');
    if (!el) return;
    el.innerHTML = D.TEAM.map(function (p) {
      return '<li class="flex flex-col border-r border-b border-line bg-paper">' + portrait(p.look) +
        '<div class="flex flex-1 flex-col p-4"><h3 class="text-lg leading-tight font-semibold">' + escapeHtml(p.name) + '</h3><p class="label mt-1">' + escapeHtml(p.role) + '</p><p class="mt-3 text-sm leading-relaxed text-ink-soft">' + escapeHtml(p.bio) + '</p></div></li>';
    }).join('');
  }
  // Office hours: weekdays 9:00 a.m. to 5:30 p.m. Eastern, closed on company holidays.
  var OFFICE = { open: '09:00', close: '17:30' };
  function officeStatus() {
    var mins = NOW_PARTS.hh * 60 + NOW_PARTS.mm;
    if (isOfficeDay(TODAY) && mins >= hm(OFFICE.open) && mins < hm(OFFICE.close)) return { open: true, text: 'Open now, until ' + clock12(OFFICE.close) + ' Eastern' };
    var next = isOfficeDay(TODAY) && mins < hm(OFFICE.open) ? TODAY : officeDaysAfter(TODAY, 1)[0];
    var when = next === TODAY ? 'today' : next === TODAY + 1 ? 'tomorrow' : WEEKDAYS[weekdayOf(next)];
    return { open: false, text: 'Closed now, opens ' + when + ' at ' + clock12(OFFICE.open) + ' Eastern' };
  }
  function initOffice() {
    var el = $('[data-office-status]');
    if (!el) return;
    var s = officeStatus();
    $('[data-office-text]', el).textContent = s.text;
    $('[data-office-dot]', el).className = 'size-2.5 ' + (s.open ? 'bg-up' : 'bg-line-strong');
  }
  function initCareers() {
    var root = $('[data-careers]');
    if (!root) return;
    var team = 'all', place = 'all';
    var list = $('[data-job-list]', root), countEl = $('[data-job-count]', root), select = $('[data-job-place]', root);
    $('[data-job-teams]', root).innerHTML = ['all'].concat(Object.keys(D.JOB_TEAMS)).map(function (k) {
      return '<li><button type="button" class="filter-btn" data-job-team="' + k + '" aria-pressed="false">' + (k === 'all' ? 'All teams' : escapeHtml(D.JOB_TEAMS[k])) + '</button></li>';
    }).join('');
    select.innerHTML = '<option value="all">Anywhere</option>' + Object.keys(D.JOB_PLACES).map(function (k) { return '<option value="' + k + '">' + escapeHtml(D.JOB_PLACES[k]) + '</option>'; }).join('');
    function render(announceIt) {
      var shown = D.JOBS.filter(function (j) { return (team === 'all' || j.team === team) && (place === 'all' || j.place === place); });
      $$('[data-job-team]', root).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-job-team') === team ? 'true' : 'false'); });
      list.innerHTML = shown.map(function (j) {
        return '<li class="grid gap-2 border-b border-line py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-6">' +
          '<div class="min-w-0"><h3 class="text-lg font-semibold">' + escapeHtml(j.title) + '</h3><p class="mt-1 font-mono text-[13px] text-ink-faint">' + escapeHtml(D.JOB_TEAMS[j.team] + ' · ' + D.JOB_PLACES[j.place] + ' · Full time') + '</p></div>' +
          '<p class="num text-sm text-ink-soft sm:text-right">' + escapeHtml(j.pay) + '</p></li>';
      }).join('');
      $('[data-job-empty]', root).hidden = shown.length > 0;
      countEl.textContent = plural(shown.length, 'open role');
      if (announceIt) announce(countEl.textContent);
    }
    $$('[data-job-team]', root).forEach(function (b) {
      b.addEventListener('click', function () { var k = b.getAttribute('data-job-team'); team = has(D.JOB_TEAMS, k) ? k : 'all'; render(true); });
    });
    select.addEventListener('change', function () { place = has(D.JOB_PLACES, select.value) ? select.value : 'all'; render(true); });
    window.addEventListener('pageshow', function (e) { if (!e.persisted) { select.value = 'all'; place = 'all'; render(false); } });
    render(false);
  }

  /* ------------------------------------------------------------------
   * 15. Security: what each connection mode stores
   * ------------------------------------------------------------------ */
  function initStoreModes() {
    var root = $('[data-store]');
    if (!root) return;
    var buttons = $$('[data-store-mode]', root);
    function show(mode) {
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-store-mode') === mode ? 'true' : 'false'); });
      $$('[data-store-panel]', root).forEach(function (p) { p.hidden = p.getAttribute('data-store-panel') !== mode; });
    }
    buttons.forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-store-mode')); }); });
    show('live');
  }

  /* ------------------------------------------------------------------
   * 16. Forms
   * To connect a real endpoint (Formspree, your own API...), replace the onSuccess call in setupForm with a
   * fetch() to it and show the success panel only when it answers OK. See DOCS.md, "Forms".
   * ------------------------------------------------------------------ */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function fieldError(f) {
    if (f.type === 'checkbox' && f.hasAttribute('data-group')) {
      var group = $$('input[name="' + f.name + '"]', f.form);
      if (f.hasAttribute('data-group-required') && !group.some(function (g) { return g.checked; })) return f.getAttribute('data-error') || 'Choose at least one.';
      return '';
    }
    var v = (f.value || '').trim();
    if (f.required && !v) return f.getAttribute('data-error') || 'This field is required.';
    if (v && f.type === 'email' && !EMAIL_RE.test(v)) return 'Enter an email address like name@company.example.';
    if (v && f.minLength > 0 && v.length < f.minLength) return 'Please write at least ' + f.minLength + ' characters.';
    return '';
  }
  function showError(f, msg) {
    var id = f.getAttribute('data-error-id') || (f.id + '-error');
    var el = document.getElementById(id);
    if (msg) f.setAttribute('aria-invalid', 'true'); else f.removeAttribute('aria-invalid');
    if (el) { el.textContent = msg; el.hidden = !msg; }
  }
  function setupForm(form, onSuccess, extraCheck) {
    form.setAttribute('novalidate', '');
    var fields = $$('input, select, textarea', form).filter(function (f) { return f.name && f.type !== 'hidden' && f.type !== 'radio' && !f.hasAttribute('data-no-validate'); });
    // Checkbox groups are checked once, through their first box.
    var seenGroups = {};
    fields = fields.filter(function (f) {
      if (!f.hasAttribute('data-group')) return true;
      if (seenGroups[f.name]) return false;
      seenGroups[f.name] = true;
      return true;
    });
    fields.forEach(function (f) {
      var check = function () { if (f.getAttribute('aria-invalid') === 'true') showError(f, fieldError(f)); };
      if (f.hasAttribute('data-group')) {
        $$('input[name="' + f.name + '"]', form).forEach(function (g) { g.addEventListener('change', check); });
      } else {
        f.addEventListener('input', check);
        f.addEventListener('change', check);
        f.addEventListener('blur', function () { if (f.value) showError(f, fieldError(f)); });
      }
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = null;
      fields.forEach(function (f) {
        var msg = fieldError(f);
        showError(f, msg);
        if (msg && !first) first = f;
      });
      if (extraCheck) { var bad = extraCheck(); if (bad && !first) first = bad; }
      var summary = $('[data-form-summary]', form);
      if (first) {
        if (summary) { summary.hidden = false; summary.textContent = 'Please fix the highlighted fields and send again.'; }
        first.focus();
        return;
      }
      if (summary) summary.hidden = true;
      var done = onSuccess(new FormData(form));
      form.hidden = true;
      if (done) {
        done.hidden = false;
        var heading = $('h2, h3', done);
        if (heading) { heading.tabIndex = -1; heading.focus(); }
      }
    });
  }

  // Demo slots: SLOT_TIMES on each of the next DAYS office days. A fixed rule marks some as taken so the
  // calendar looks lived-in and every visitor sees the same thing on the same day.
  function slotTaken(day, i) { return (day * 3 + i * 5) % 7 === 0; }
  function demoSlots() {
    return officeDaysAfter(TODAY, D.DEMO.DAYS).map(function (day) {
      var p = ymdOf(day);
      return {
        day: day,
        slots: D.DEMO.SLOT_TIMES.map(function (t, i) {
          var m = hm(t);
          return { value: isoDay(day) + 'T' + t, time: t, taken: slotTaken(day, i), at: zonedToDate(p.y, p.m, p.d, Math.floor(m / 60), m % 60, ZONE) };
        })
      };
    });
  }
  function slugify(s) { return String(s).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30).replace(/-+$/g, '') || 'your-team'; }

  function initDemo() {
    var form = $('[data-demo-form]');
    if (!form) return;
    var slotBox = $('[data-slots]', form), slotInput = form.elements.slot, slotError = $('#d-slot-error');
    var days = demoSlots();
    var slotByValue = {};
    days.forEach(function (d) { d.slots.forEach(function (s) { slotByValue[s.value] = s; }); });
    var otherZone = VISITOR_ZONE !== ZONE;
    slotBox.innerHTML = days.map(function (d) {
      return '<div class="min-w-0"><p class="text-sm font-semibold">' + WEEKDAYS[weekdayOf(d.day)].slice(0, 3) + ' <span class="font-normal text-ink-soft">' + monthDay(d.day) + '</span></p>' +
        '<ul class="mt-2 grid gap-1.5">' + d.slots.map(function (s) {
          var label = longDate(d.day) + ' at ' + clock12(s.time) + ' Eastern' + (s.taken ? ', taken' : '');
          return '<li><button type="button" class="slot w-full" data-slot="' + s.value + '" aria-pressed="false" aria-label="' + escapeHtml(label) + '"' + (s.taken ? ' disabled' : '') + '>' + clock12(s.time) + '</button></li>';
        }).join('') + '</ul></div>';
    }).join('');
    var chosen = $('[data-slot-chosen]', form);
    function pick(value) {
      slotInput.value = has(slotByValue, value) && !slotByValue[value].taken ? value : '';
      $$('[data-slot]', slotBox).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-slot') === slotInput.value ? 'true' : 'false'); });
      if (slotInput.value) {
        var s = slotByValue[slotInput.value];
        chosen.textContent = formatIn(s.at, ZONE, { weekday: 'long', month: 'long', day: 'numeric' }) + ' at ' + clock12(s.time) + ' Eastern' +
          (otherZone ? ' (' + formatIn(s.at, VISITOR_ZONE, { hour: 'numeric', minute: '2-digit' }) + ' ' + zoneAbbr(s.at, VISITOR_ZONE) + ' for you)' : '') + ', ' + D.DEMO.LENGTH_MIN + ' minutes';
        slotError.hidden = true;
      } else chosen.textContent = 'No time picked yet.';
    }
    slotBox.addEventListener('click', function (e) {
      var b = e.target.closest('[data-slot]');
      if (!b || b.disabled) return;
      pick(b.getAttribute('data-slot'));
      saveDraft();
    });
    pick('');

    // Demo or trial: the slot picker only shows for a demo.
    function kind() { var k = $('input[name="kind"]:checked', form); return k && k.value === 'trial' ? 'trial' : 'demo'; }
    function syncKind() {
      var k = kind();
      $('[data-slot-group]', form).hidden = k !== 'demo';
      $('[data-submit-label]', form).textContent = k === 'demo' ? 'Book my demo' : 'Start my 14-day trial';
    }
    $$('input[name="kind"]', form).forEach(function (r) { r.addEventListener('change', function () { syncKind(); saveDraft(); }); });

    // Coming from pricing: ?plan=team&seats=12
    var plan = params.get('plan'), seats = intParam('seats', 1, 100);
    var note = $('[data-plan-note]');
    if (plan && has(D.PLANS, plan) && note) {
      note.hidden = false;
      note.textContent = 'You were looking at ' + D.PLANS[plan].name + (seats ? ' for ' + plural(seats, 'seat') : '') + '. We’ll bring that to the call.';
    }

    // ?kind=trial (from "Start a trial" links) picks the trial when there's no saved draft.
    var defaultKind = params.get('kind') === 'trial' ? 'trial' : 'demo';

    // Draft: saved as you type, restored on your next visit, removed once the request is sent.
    var DRAFT_FIELDS = ['first', 'last', 'email', 'company', 'size', 'message'];
    function readDraft() {
      var d = readJSON(KEYS.draft);
      if (!d || d.v !== 1) return null;
      var out = { kind: d.kind === 'trial' ? 'trial' : 'demo', sources: [] };
      DRAFT_FIELDS.forEach(function (k) { out[k] = typeof d[k] === 'string' ? d[k].slice(0, 600) : ''; });
      if (!has(D.TEAM_SIZES, out.size)) out.size = '';
      if (Array.isArray(d.sources)) out.sources = d.sources.filter(function (s) { return has(D.DEMO_SOURCES, s); });
      return out;
    }
    function currentDraft() {
      var d = { v: 1, kind: kind(), sources: $$('input[name="sources"]:checked', form).map(function (b) { return b.value; }) };
      DRAFT_FIELDS.forEach(function (k) { d[k] = String(form.elements[k].value || '').slice(0, 600); });
      return d;
    }
    var draftNote = $('[data-draft-note]');
    var restoring = false;
    function saveDraft() {
      if (restoring) return;
      var d = currentDraft();
      var empty = DRAFT_FIELDS.every(function (k) { return !d[k]; }) && !d.sources.length;
      writeJSON(KEYS.draft, empty ? null : d);
    }
    function applyDraft(d) {
      restoring = true;
      $$('input[name="kind"]', form).forEach(function (r) { r.checked = r.value === (d ? d.kind : defaultKind); });
      DRAFT_FIELDS.forEach(function (k) { form.elements[k].value = d ? d[k] : ''; });
      $$('input[name="sources"]', form).forEach(function (b) { b.checked = !!d && d.sources.indexOf(b.value) !== -1; });
      if (!d && plan && seats) form.elements.size.value = seats <= 10 ? 's1' : seats <= 50 ? 's2' : 's3';
      restoring = false;
      syncKind();
      updateCount();
    }
    var msg = form.elements.message, counter = $('[data-count-chars]', form);
    function updateCount() { if (counter) counter.textContent = (+msg.getAttribute('maxlength') - msg.value.length) + ' characters left'; }
    msg.addEventListener('input', updateCount);
    form.addEventListener('input', function (e) { if (e.target.name !== 'kind') saveDraft(); });
    form.addEventListener('change', function (e) { if (e.target.name === 'sources' || e.target.name === 'size') saveDraft(); });
    function restore() {
      var d = readDraft();
      applyDraft(d);
      if (draftNote) draftNote.hidden = !d;
    }
    $('[data-draft-clear]').addEventListener('click', function () {
      writeJSON(KEYS.draft, null);
      applyDraft(null);
      pick('');
      draftNote.hidden = true;
      announce('Draft cleared.');
      form.elements.first.focus();
    });
    restore();
    // After Back or a reload the browser may refill fields itself; the saved draft wins.
    window.addEventListener('pageshow', function (e) { if (!e.persisted) restore(); });

    setupForm(form, function (data) {
      var done = $('[data-demo-done]');
      var k = kind();
      var first = String(data.get('first')).trim();
      $('[data-dd-name]', done).textContent = first;
      $('[data-dd-ref]', done).textContent = refCode('PL', 6);
      var ddEmail = String(data.get('email')).trim();
      $$('[data-dd-email]', done).forEach(function (el) { el.textContent = ddEmail; });
      $('[data-dd-demo]', done).hidden = k !== 'demo';
      $('[data-dd-trial]', done).hidden = k !== 'trial';
      if (k === 'demo') {
        var s = slotByValue[slotInput.value];
        $('[data-dd-when]', done).textContent = formatIn(s.at, ZONE, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) + ' at ' + clock12(s.time) + ' Eastern';
        $('[data-dd-local]', done).textContent = otherZone ? 'That’s ' + formatIn(s.at, VISITOR_ZONE, { hour: 'numeric', minute: '2-digit' }) + ' ' + zoneAbbr(s.at, VISITOR_ZONE) + ' where you are.' : 'That’s our time in Roanoke too.';
      } else {
        $('[data-dd-workspace]', done).textContent = slugify(String(data.get('company'))) + '.plotline.example';
        $('[data-dd-trial-end]', done).textContent = longDate(TODAY + D.DEMO.TRIAL_DAYS);
      }
      $('[data-dd-heading]', done).textContent = k === 'demo' ? 'Your demo is booked, ' + first + '.' : 'Your trial workspace is on its way, ' + first + '.';
      writeJSON(KEYS.draft, null);
      if (draftNote) draftNote.hidden = true;
      return done;
    }, function () {
      if (kind() === 'demo' && !slotInput.value) {
        slotError.hidden = false;
        slotError.textContent = 'Pick a time for your demo.';
        return $('[data-slot]:not([disabled])', slotBox);
      }
      slotError.hidden = true;
      return null;
    });
  }

  /* ------------------------------------------------------------------
   * 17. Boot
   * ------------------------------------------------------------------ */
  function boot() {
    initMenu();
    initHeader();
    initYear();
    initWhatsNew();
    initDashboard();
    initConnectors();
    initUseCases();
    initQuery();
    initReports();
    initAlert();
    initIntegrations();
    initPricing();
    initCustomers();
    initChangelog();
    initTeam();
    initOffice();
    initCareers();
    initStoreModes();
    initDemo();
    initReveal();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
