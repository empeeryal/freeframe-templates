/* Conduit — site script
 * Vanilla JavaScript, no dependencies. Content and settings live in assets/js/data.js (window.CONDUIT).
 * Sections:
 *  1. Settings that aren't content (storage keys, the preview clock)
 *  2. Helpers (formatting, safe storage, URL parameters, announcements, dialogs)
 *  3. Time: Pacific "today", time zone math, business days and holidays
 *  4. Theme, menu, header, scroll reveal, copyright year, "what's new" note
 *  5. Workflow canvas: the scripted run on the home page (index.html)
 *  6. Product: building-block tabs, guardrail playground, eval gate (product.html)
 *  7. Integrations directory (integrations.html)
 *  8. Workflow gallery (templates.html)
 *  9. Pricing: billing switch and usage estimator (pricing.html)
 * 10. Changelog, status and the quick-start code tabs (changelog.html)
 * 11. Security: data retention (security.html)
 * 12. Company: team, office hours, open roles (company.html)
 * 13. Forms and the demo booking (demo.html)
 * 14. Boot
 */
(function () {
  'use strict';

  var D = window.CONDUIT;
  if (!D) return;

  /* ------------------------------------------------------------------
   * 1. Settings
   * ------------------------------------------------------------------ */
  // localStorage keys. Values are validated when read (see DOCS.md, "Saved data").
  var KEYS = {
    theme: 'conduit:theme',          // 'light' | 'dark' (no key: dark, the default)
    pricing: 'conduit:pricing',      // { billing: 'monthly' | 'annual', runs: 100..100000, steps: 1..30 }
    draft: 'conduit:demo-draft'      // { v: 1, first, last, email, company, size, uses: [], message }
  };

  // A preview parameter ?now=YYYY-MM-DDTHH:MM (Pacific) pretends it is another moment, for reviews and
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
  function num(n) { return groupThousands(String(Math.round(n))); }
  function plural(n, one, many) { return num(n) + ' ' + (n === 1 ? one : (many || one + 's')); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  // Dollars and cents: 67 -> "$67.00", 1284.5 -> "$1,284.50".
  function cents(n) { var c = Math.round(n * 100); return '$' + groupThousands(String(Math.floor(c / 100))) + '.' + pad(c % 100); }
  // Whole dollars: 2988 -> "$2,988".
  function money(n) { return '$' + num(n); }
  // Small amounts to four places: 0.015056 -> "$0.0151".
  function microDollars(n) { return '$' + (Math.round(n * 10000) / 10000).toFixed(4); }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }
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

  // Modal dialogs (<dialog>): open with showModal, close on the close button, Esc or a click on the backdrop,
  // and give focus back to whatever opened them.
  function openDialog(dlg, opener, onClose) {
    if (!dlg) return;
    dlg.__opener = opener || document.activeElement;
    dlg.__onClose = onClose || null;
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    var heading = $('h2', dlg);
    if (heading) { heading.tabIndex = -1; heading.focus(); }
  }
  function wireDialog(dlg) {
    if (!dlg || dlg.__wired) return;
    dlg.__wired = true;
    $$('[data-dialog-close]', dlg).forEach(function (b) { b.addEventListener('click', function () { closeDialog(dlg); }); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) closeDialog(dlg); });
    dlg.addEventListener('close', function () {
      if (dlg.__onClose) dlg.__onClose();
      var o = dlg.__opener;
      if (o && o.isConnected && typeof o.focus === 'function') o.focus();
    });
  }
  function closeDialog(dlg) {
    if (typeof dlg.close === 'function' && dlg.open) dlg.close();
    else { dlg.removeAttribute('open'); dlg.dispatchEvent(new Event('close')); }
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
  // A wall-clock time in a zone to a Date: zonedToDate(2026, 12, 14, 9, 0, 'America/Los_Angeles').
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
  // "13:00" -> "1:00 p.m."
  function clock12(s) {
    var t = hm(s), h = Math.floor(t / 60), m = t % 60;
    return (h % 12 || 12) + ':' + pad(m) + (h < 12 ? ' a.m.' : ' p.m.');
  }

  // "Now": the real time, or ?now=YYYY-MM-DDTHH:MM read as Pacific time.
  var NOW = (function () {
    var raw = ALLOW_NOW_PARAM ? params.get('now') : null;
    var m = raw && /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/.exec(raw);
    if (m) return zonedToDate(+m[1], +m[2], +m[3], +m[4], +m[5], ZONE);
    return new Date();
  })();
  var NOW_PARTS = zoneParts(NOW, ZONE);
  var TODAY = dayNumber(NOW_PARTS.y, NOW_PARTS.m, NOW_PARTS.d);
  var NOW_MIN = NOW_PARTS.hh * 60 + NOW_PARTS.mm;

  // US federal holidays (no demos, office closed). Rules, not dates, so they work for any year. A fixed date
  // on a Saturday is observed on the Friday before, on a Sunday the Monday after.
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
    var list = [
      observed(dayNumber(y, 1, 1)),       // New Year's Day
      nthWeekday(y, 1, 1, 3),             // Martin Luther King Jr. Day
      nthWeekday(y, 2, 1, 3),             // Washington's Birthday
      nthWeekday(y, 5, 1, -1),            // Memorial Day
      observed(dayNumber(y, 6, 19)),      // Juneteenth
      observed(dayNumber(y, 7, 4)),       // Independence Day
      nthWeekday(y, 9, 1, 1),             // Labor Day
      nthWeekday(y, 10, 1, 2),            // Columbus Day
      observed(dayNumber(y, 11, 11)),     // Veterans Day
      nthWeekday(y, 11, 4, 4),            // Thanksgiving
      observed(dayNumber(y, 12, 25))      // Christmas Day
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
  function isBusinessDay(day) { var w = weekdayOf(day); return w !== 0 && w !== 6 && !isHoliday(day); }
  // The next `count` business days strictly after `from`.
  function businessDaysAfter(from, count) {
    var out = [], day = from;
    while (out.length < count && day < from + 400) { day += 1; if (isBusinessDay(day)) out.push(day); }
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
  // "9:00 AM" (Intl may put a narrow space before AM) -> "9:00 a.m."
  function ampm(s) { return String(s).replace(/[\s\u202f]*AM\b/, ' a.m.').replace(/[\s\u202f]*PM\b/, ' p.m.'); }
  // The same wall-clock reading in two zones? (Visitors in Pacific time don't need a conversion.)
  function sameClock(date, a, b) {
    var p = zoneParts(date, a), q = zoneParts(date, b);
    return p.d === q.d && p.hh === q.hh && p.mm === q.mm;
  }
  // "12:00 p.m. EST" in the visitor's zone.
  function visitorTime(date) {
    var t = ampm(formatIn(date, VISITOR_ZONE, { hour: 'numeric', minute: '2-digit' }));
    return t + ' ' + zoneAbbr(date, VISITOR_ZONE);
  }

  /* ------------------------------------------------------------------
   * 4. Theme, menu, header, reveal, year, what's new
   * ------------------------------------------------------------------ */
  var root = document.documentElement;
  function applyTheme(light) {
    root.classList.toggle('light', light);
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', light ? '#eef2ec' : '#07110d');
    $$('[data-theme-toggle]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', light ? 'true' : 'false');
      var sun = $('[data-icon-sun]', btn), moon = $('[data-icon-moon]', btn);
      if (sun) sun.classList.toggle('hidden', light);
      if (moon) moon.classList.toggle('hidden', !light);
    });
  }
  function initTheme() {
    // Dark is the default. A saved choice wins; see DOCS.md, "Dark and light themes".
    applyTheme(safeStorage.getItem(KEYS.theme) === 'light' || (safeStorage.getItem(KEYS.theme) !== 'dark' && root.classList.contains('light')));
    $$('[data-theme-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = !root.classList.contains('light');
        applyTheme(next);
        safeStorage.setItem(KEYS.theme, next ? 'light' : 'dark');
        announce(next ? 'Light theme on.' : 'Dark theme on.');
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
      if (chip) chip.textContent = L.isNew ? 'New' : 'Latest';
      if (text) text.textContent = 'Conduit ' + L.release.version + ': ' + L.release.title;
    });
  }

  /* ------------------------------------------------------------------
   * 5. Workflow canvas (home)
   * A scripted, deterministic run: no model is called. Each step lights up for a moment scaled from its
   * compute time, prints a log line, and the run stops at the approval step until the visitor decides.
   * ------------------------------------------------------------------ */
  var KIND_LABEL = { trigger: 'Trigger', agent: 'Agent', tool: 'Tool', approval: 'Approval', branch: 'Branch' };
  function appName(id) {
    for (var i = 0; i < D.INTEGRATIONS.length; i++) if (D.INTEGRATIONS[i].id === id) return D.INTEGRATIONS[i].name;
    return id;
  }
  function integration(id) {
    for (var i = 0; i < D.INTEGRATIONS.length; i++) if (D.INTEGRATIONS[i].id === id) return D.INTEGRATIONS[i];
    return null;
  }
  // "00:04.288" from milliseconds.
  function stamp(ms) {
    var s = Math.floor(ms / 1000), rest = ms % 1000;
    return pad(Math.floor(s / 60)) + ':' + pad(s % 60) + '.' + ('00' + rest).slice(-3);
  }
  function seconds(ms) { return (Math.round(ms / 10) / 100).toFixed(2) + ' s'; }
  function stepMeta(s) {
    if (s.kind === 'agent') return D.MODELS[s.model].label + ' · ' + num(s.tokens) + ' tok';
    if (s.kind === 'approval') return 'Waits for a person';
    if (s.kind === 'branch') return 'Rule · ' + s.ms + ' ms';
    return appName(s.app) + ' · ' + s.ms + ' ms';
  }
  // Totals for a finished run: approve = the main path, reject = the path through the reject step.
  function runTotals(wf, decision) {
    var steps = wf.steps.slice(0, 6).concat(decision === 'reject' ? [wf.reject] : wf.steps.slice(6));
    var ms = 0, tokens = 0, cost = 0;
    steps.forEach(function (s) {
      ms += s.ms;
      if (s.kind === 'agent') { tokens += s.tokens; cost += s.tokens / 1000 * D.MODELS[s.model].per1k; }
    });
    return { steps: steps.length, ms: ms, tokens: tokens, cost: cost };
  }

  // Graph layout: two rows of four, read like a snake (left to right, then right to left), with the reject
  // step under the approval.
  var G = { W: 760, H: 392, w: 164, h: 68, cols: [16, 204, 392, 580], rows: [26, 166], reject: { x: 392, y: 300 } };
  function nodePos(i) {
    if (i === 'reject') return G.reject;
    return i < 4 ? { x: G.cols[i], y: G.rows[0] } : { x: G.cols[7 - i], y: G.rows[1] };
  }
  function wirePath(a, b) {
    var w = G.w, h = G.h;
    if (Math.abs(a.y - b.y) < 1) {
      if (b.x > a.x) return { d: 'M' + (a.x + w) + ' ' + (a.y + h / 2) + 'H' + b.x, p1: [a.x + w, a.y + h / 2], p2: [b.x, b.y + h / 2] };
      return { d: 'M' + a.x + ' ' + (a.y + h / 2) + 'H' + (b.x + w), p1: [a.x, a.y + h / 2], p2: [b.x + w, b.y + h / 2] };
    }
    var x = a.x + w / 2;
    return { d: 'M' + x + ' ' + (a.y + h) + 'V' + b.y, p1: [x, a.y + h], p2: [x, b.y] };
  }
  function clip(s, n) { return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function nodeSvg(s, i) {
    var p = nodePos(i);
    var kindText = KIND_LABEL[s.kind].toUpperCase() + (s.kind === 'agent' ? ' · ' + s.model.toUpperCase() : '');
    var meta = s.kind === 'agent' ? num(s.tokens) + ' tokens' : s.kind === 'approval' ? 'waits for you' : s.kind === 'branch' ? 'rule' : appName(s.app);
    return '<g class="node k-' + s.kind + '" data-node="' + i + '" transform="translate(' + p.x + ' ' + p.y + ')">' +
      '<rect class="node-box" width="' + G.w + '" height="' + G.h + '" rx="6"/>' +
      '<rect class="node-bar" x="0" y="0" width="5" height="' + G.h + '" rx="2"/>' +
      '<text class="node-kind" x="16" y="20">' + escapeHtml(kindText) + '</text>' +
      '<text class="node-label" x="16" y="41">' + escapeHtml(clip(s.title, 21)) + '</text>' +
      '<text class="node-meta" x="16" y="58">' + escapeHtml(clip(meta, 22)) + '</text>' +
      '</g>';
  }
  function graphSvg(wf) {
    var out = '<svg viewBox="0 0 ' + G.W + ' ' + G.H + '" class="wf h-auto w-full" aria-hidden="true" focusable="false">';
    var wires = '', ports = '';
    for (var i = 0; i < wf.steps.length - 1; i++) {
      var wp = wirePath(nodePos(i), nodePos(i + 1));
      wires += '<path class="wire" data-wire="' + i + '" d="' + wp.d + '"/>';
      ports += '<circle class="port" data-port-out="' + i + '" cx="' + wp.p1[0] + '" cy="' + wp.p1[1] + '" r="4.5"/><circle class="port" data-port-in="' + (i + 1) + '" cx="' + wp.p2[0] + '" cy="' + wp.p2[1] + '" r="4.5"/>';
    }
    // The reject path: from the approval's bottom edge down to the reject step.
    var a = nodePos(5), x = a.x + G.w / 2;
    wires += '<path class="wire is-off" data-wire="reject" d="M' + x + ' ' + (a.y + G.h) + 'V' + G.reject.y + '"/>';
    ports += '<circle class="port" cx="' + x + '" cy="' + (a.y + G.h) + '" r="4.5"/><circle class="port" cx="' + x + '" cy="' + G.reject.y + '" r="4.5"/>';
    out += wires;
    wf.steps.forEach(function (s, idx) { out += nodeSvg(s, idx); });
    out += nodeSvg(wf.reject, 'reject').replace('data-node="reject"', 'data-node="reject" opacity="0.55"');
    out += '<text x="' + (x + 10) + '" y="' + (a.y + G.h + 24) + '" class="node-meta">if rejected</text>';
    out += ports + '</svg>';
    return out;
  }

  function initCanvas() {
    var box = $('[data-canvas]');
    if (!box) return;
    var graph = $('[data-wf-graph]', box), list = $('[data-wf-steps]', box), log = $('[data-log]', box);
    var card = $('[data-approval]', box), runBtn = $('[data-run]', box), resetBtn = $('[data-reset]', box);
    var current = null, state = 'idle', timer = null, cursor = 0, elapsed = 0, decision = null;

    var fromUrl = params.get('wf');
    current = has(D.WORKFLOWS, fromUrl) ? fromUrl : D.WORKFLOW_ORDER[0];

    function wf() { return D.WORKFLOWS[current]; }
    function setStatus(text, tone) {
      var el = $('[data-sum-status]', box);
      el.textContent = text;
      el.className = 'font-semibold ' + (tone || 'text-fg');
    }
    function delayFor(s) { return clamp(Math.round(s.ms * 0.3), 420, 1100); }
    function nodeEl(i) { return $('[data-node="' + i + '"]', graph); }
    function itemEl(i) { return $('[data-step-item="' + i + '"]', list); }
    function mark(i, cls) {
      var n = nodeEl(i);
      if (n) { n.classList.remove('is-active', 'is-done', 'is-wait', 'is-skipped'); if (cls) n.classList.add(cls); }
      var li = itemEl(i);
      if (li) {
        var st = $('[data-step-state]', li);
        var s = i === 'reject' ? wf().reject : wf().steps[i];
        var text = { 'is-active': 'running', 'is-done': s.kind === 'approval' ? (decision === 'reject' ? 'rejected' : 'approved') : 'done · ' + (s.kind === 'agent' ? num(s.tokens) + ' tok · ' : '') + s.ms + ' ms', 'is-wait': 'waiting for you', 'is-skipped': 'skipped' }[cls] || 'queued';
        st.textContent = text;
        st.className = 'font-mono text-[13px] ' + ({ 'is-active': 'text-volt', 'is-done': 'text-copper', 'is-wait': 'text-rose', 'is-skipped': 'text-subtle' }[cls] || 'text-subtle');
        li.classList.toggle('opacity-60', cls === 'is-skipped');
      }
    }
    function wire(i, cls) {
      var w = $('[data-wire="' + i + '"]', graph);
      if (!w) return;
      w.classList.remove('is-live', 'is-done', 'is-off');
      if (cls) w.classList.add(cls);
    }
    function line(html) {
      var li = document.createElement('li');
      li.innerHTML = html;
      log.appendChild(li);
      var scroller = log.parentElement;
      scroller.scrollTop = scroller.scrollHeight;
    }
    function logStep(s, start) {
      var kindCls = { trigger: 't-info', agent: 't-cu', tool: 't-ok', approval: 't-rose', branch: 't-warn' }[s.kind];
      var meta = s.kind === 'agent' ? s.ms + ' ms · ' + num(s.tokens) + ' tok · ' + D.MODELS[s.model].label.toLowerCase() : s.ms + ' ms';
      line('<span class="t-dim">' + stamp(start) + '</span> <span class="t-ok">✓</span> <span class="' + kindCls + '">' + s.kind.padEnd(8, ' ').replace(/ /g, '&nbsp;') + '</span>' + escapeHtml(s.title) + ' <span class="t-dim">' + meta + '</span>');
      if (s.out) line('<span class="t-dim">&nbsp;&nbsp;└─ </span>' + escapeHtml(s.out));
    }

    function render() {
      clearTimeout(timer);
      state = 'idle'; cursor = 0; elapsed = 0; decision = null;
      var w = wf();
      $$('[data-wf]', box).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-wf') === current ? 'true' : 'false'); });
      $('[data-wf-name]', box).textContent = w.name;
      $('[data-wf-version]', box).textContent = w.version;
      $('[data-wf-blurb]', box).textContent = w.blurb;
      graph.innerHTML = graphSvg(w);
      list.innerHTML = w.steps.map(function (s, i) {
        return '<li class="flex items-start gap-3 py-2.5" data-step-item="' + i + '"><span class="mt-0.5 w-5 shrink-0 font-mono text-[13px] text-subtle">' + (i + 1) + '</span>' +
          '<span class="min-w-0 flex-1"><span class="k-' + s.kind + ' k-chip">' + KIND_LABEL[s.kind] + '</span> <span class="font-semibold">' + escapeHtml(s.title) + '</span>' +
          '<span class="block text-sm text-subtle">' + escapeHtml(s.kind === 'approval' ? s.rule : stepMeta(s)) + '</span></span>' +
          '<span class="font-mono text-[13px] text-subtle" data-step-state>queued</span></li>';
      }).join('') +
        '<li class="flex items-start gap-3 border-t border-dashed border-line py-2.5" data-step-item="reject"><span class="mt-0.5 w-5 shrink-0 font-mono text-[13px] text-subtle">6b</span>' +
        '<span class="min-w-0 flex-1"><span class="k-tool k-chip">If rejected</span> <span class="font-semibold">' + escapeHtml(w.reject.title) + '</span><span class="block text-sm text-subtle">' + escapeHtml(stepMeta(w.reject)) + '</span></span>' +
        '<span class="font-mono text-[13px] text-subtle" data-step-state>queued</span></li>';
      log.innerHTML = '';
      line('<span class="t-dim">$</span> conduit run <span class="t-cu">"' + escapeHtml(w.name) + '"</span> <span class="t-dim">--version ' + w.version + '</span>');
      line('<span class="t-dim">Ready. Press Run to start a test run with the sample input.</span>');
      card.hidden = true;
      runBtn.disabled = false;
      runBtn.querySelector('[data-run-label]').textContent = 'Run workflow';
      setStatus('Ready');
      $('[data-sum-time]', box).textContent = '0.00 s';
      $('[data-sum-tokens]', box).textContent = '0';
      $('[data-sum-cost]', box).textContent = '$0.0000';
      $('[data-sum-steps]', box).textContent = '0 of ' + w.steps.length;
    }

    function totalsSoFar(stepsDone) {
      var ms = 0, tokens = 0, cost = 0;
      stepsDone.forEach(function (s) { ms += s.ms; if (s.kind === 'agent') { tokens += s.tokens; cost += s.tokens / 1000 * D.MODELS[s.model].per1k; } });
      $('[data-sum-time]', box).textContent = seconds(ms);
      $('[data-sum-tokens]', box).textContent = num(tokens);
      $('[data-sum-cost]', box).textContent = microDollars(cost);
      $('[data-sum-steps]', box).textContent = stepsDone.length + ' of ' + (decision === 'reject' ? 7 : wf().steps.length);
    }
    var done = [];

    function runStep() {
      var w = wf();
      var isReject = cursor === 'reject';
      var s = isReject ? w.reject : w.steps[cursor];
      if (!s) return finish();
      var i = cursor;
      mark(i, 'is-active');
      if (i !== 0) wire(isReject ? 'reject' : i - 1, 'is-live');
      if (s.kind === 'approval') {
        mark(i, 'is-wait');
        if (i !== 0) wire(i - 1, 'is-done');
        state = 'waiting';
        line('<span class="t-dim">' + stamp(elapsed) + '</span> <span class="t-rose">⏸ approval</span> ' + escapeHtml(s.title) + ' <span class="t-dim">· ' + escapeHtml(s.rule) + '</span>');
        $('[data-approval-ask]', card).textContent = w.approval.ask;
        $('[data-approval-rule]', card).textContent = s.rule + '.';
        $('[data-approval-preview]', card).textContent = w.approval.preview;
        $('[data-approve-label]', card).textContent = w.approval.approve;
        $('[data-reject-label]', card).textContent = w.approval.reject;
        card.hidden = false;
        setStatus('Waiting for approval', 'text-rose');
        runBtn.disabled = true;
        announce('Step ' + (i + 1) + ': approval needed. ' + w.approval.ask);
        var focusTarget = $('[data-approval-heading]', card);
        if (focusTarget) { focusTarget.tabIndex = -1; focusTarget.focus({ preventScroll: true }); }
        return;
      }
      setStatus('Running step ' + (isReject ? 7 : i + 1), 'text-volt');
      timer = setTimeout(function () {
        mark(i, 'is-done');
        if (i !== 0) wire(isReject ? 'reject' : i - 1, 'is-done');
        logStep(s, elapsed);
        elapsed += s.ms;
        done.push(s);
        totalsSoFar(done);
        if (isReject) cursor = w.steps.length; else cursor += 1;
        runStep();
      }, delayFor(s));
    }

    function decide(choice) {
      if (state !== 'waiting') return;
      var w = wf();
      decision = choice;
      card.hidden = true;
      var appr = w.steps[5];
      mark(5, 'is-done');
      done.push(appr);
      line('<span class="t-dim">' + stamp(elapsed) + '</span> ' + (choice === 'approve' ? '<span class="t-ok">✓ approved by you</span>' : '<span class="t-warn">✗ rejected by you</span>') + ' <span class="t-dim">· wait time not counted</span>');
      state = 'running';
      if (choice === 'approve') { cursor = 6; }
      else {
        cursor = 'reject';
        mark(6, 'is-skipped'); mark(7, 'is-skipped');
        wire(5, 'is-off'); wire(6, 'is-off');
      }
      totalsSoFar(done);
      announce(choice === 'approve' ? 'Approved. The run continues.' : 'Rejected. The run takes the other path.');
      runBtn.focus({ preventScroll: true });
      runStep();
    }

    function finish() {
      var w = wf();
      var t = runTotals(w, decision);
      state = 'done';
      if (decision === 'approve') mark('reject', 'is-skipped');
      line('<span class="t-dim">' + stamp(t.ms) + '</span> <span class="t-ok">■ run finished</span> <span class="t-dim">·</span> ' + plural(t.steps, 'step') + ' <span class="t-dim">·</span> ' + seconds(t.ms) + ' compute <span class="t-dim">·</span> ' + num(t.tokens) + ' tokens <span class="t-dim">·</span> ' + microDollars(t.cost));
      line('<span class="t-dim">' + escapeHtml(w.done[decision]) + '</span>');
      setStatus(decision === 'approve' ? 'Succeeded' : 'Succeeded (rejected path)', 'text-volt');
      $('[data-sum-time]', box).textContent = seconds(t.ms);
      $('[data-sum-tokens]', box).textContent = num(t.tokens);
      $('[data-sum-cost]', box).textContent = microDollars(t.cost);
      $('[data-sum-steps]', box).textContent = t.steps + ' of ' + t.steps;
      runBtn.disabled = false;
      runBtn.querySelector('[data-run-label]').textContent = 'Run again';
      announce('Run finished: ' + plural(t.steps, 'step') + ', ' + seconds(t.ms) + ' of compute, ' + num(t.tokens) + ' tokens, ' + microDollars(t.cost) + '.');
    }

    function start() {
      if (state === 'running' || state === 'waiting') return;
      render();
      done = [];
      state = 'running';
      runBtn.disabled = true;
      line('<span class="t-dim">' + stamp(0) + '</span> <span class="t-info">▶ run started</span> <span class="t-dim">· test input from the last real event</span>');
      announce('Run started: ' + wf().name + '.');
      runStep();
    }

    $$('[data-wf]', box).forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-wf');
        if (!has(D.WORKFLOWS, id)) return;
        current = id;
        setParams({ wf: id === D.WORKFLOW_ORDER[0] ? null : id });
        render();
        announce(D.WORKFLOWS[id].name + ' loaded.');
      });
    });
    runBtn.addEventListener('click', start);
    resetBtn.addEventListener('click', function () { render(); announce('Canvas reset.'); });
    $('[data-approve]', card).addEventListener('click', function () { decide('approve'); });
    $('[data-reject]', card).addEventListener('click', function () { decide('reject'); });
    render();
  }

  /* ------------------------------------------------------------------
   * 6. Product: tabs, guardrails, evals
   * ------------------------------------------------------------------ */
  // ARIA tabs: arrow keys move between tabs, Home and End jump. The open tab follows the URL hash.
  function initTabs() {
    $$('[data-tabs]').forEach(function (group) {
      var tabs = $$('[role="tab"]', group);
      if (!tabs.length) return;
      function select(tab, focus) {
        tabs.forEach(function (t) {
          var on = t === tab;
          t.setAttribute('aria-selected', on ? 'true' : 'false');
          t.tabIndex = on ? 0 : -1;
          var panel = document.getElementById(t.getAttribute('aria-controls'));
          if (panel) panel.hidden = !on;
        });
        if (focus) tab.focus();
      }
      tabs.forEach(function (t, i) {
        t.addEventListener('click', function () {
          select(t);
          if (group.hasAttribute('data-tabs-hash')) { try { history.replaceState(null, '', '#' + t.getAttribute('data-tab')); } catch (e) { /* file:// */ } }
        });
        t.addEventListener('keydown', function (e) {
          var k = e.key, j = null;
          if (k === 'ArrowRight' || k === 'ArrowDown') j = (i + 1) % tabs.length;
          else if (k === 'ArrowLeft' || k === 'ArrowUp') j = (i - 1 + tabs.length) % tabs.length;
          else if (k === 'Home') j = 0;
          else if (k === 'End') j = tabs.length - 1;
          if (j === null) return;
          e.preventDefault();
          select(tabs[j], true);
        });
      });
      var hash = window.location.hash.slice(1);
      var fromHash = group.hasAttribute('data-tabs-hash') ? tabs.filter(function (t) { return t.getAttribute('data-tab') === hash; })[0] : null;
      select(fromHash || tabs[0]);
    });
  }

  // Guardrail playground: apply the chosen rules to a sample step and show the verdict.
  var EMAIL_FIND = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
  var PHONE_FIND = /\(?\b\d{3}\)?[ .-]?\d{3}[ .-]\d{4}\b/g;
  var CARD_FIND = /\b(?:\d[ -]?){12,15}(\d{4})\b/g;
  function guardCheck(sampleId, rules) {
    var s = D.GUARD.samples[sampleId];
    var text = s.text, counts = { email: 0, phone: 0, card: 0 };
    if (rules.card) text = text.replace(CARD_FIND, function (m, last) { counts.card++; return '[card ending ' + last + ']'; });
    if (rules.pii) {
      text = text.replace(EMAIL_FIND, function () { counts.email++; return '[email]'; });
      text = text.replace(PHONE_FIND, function () { counts.phone++; return '[phone]'; });
    }
    var tools = s.tools.map(function (t) {
      var name = t.split(' ')[0];
      return { call: t, allowed: !rules.tools || D.GUARD.allowlist.indexOf(name) !== -1 };
    });
    var blocked = tools.filter(function (t) { return !t.allowed; });
    var overSpend = rules.spend && s.spend > D.GUARD.spendCap;
    var verdict;
    if (blocked.length) verdict = { tone: 'danger', title: 'Blocked', text: blocked.map(function (t) { return t.call.split(' ')[0]; }).join(' and ') + (blocked.length === 1 ? ' isn’t' : ' aren’t') + ' on this workflow’s tool allowlist. The step stops and the run owner is told why.' };
    else if (overSpend) verdict = { tone: 'gold', title: 'Paused for review', text: 'This step would bring the run to ' + microDollars(s.spend) + ', over the ' + cents(D.GUARD.spendCap) + ' cap per run. A person can approve it or end the run.' };
    else verdict = { tone: 'volt', title: 'Passes', text: 'Nothing here breaks a rule, so the run continues.' };
    return { text: text, counts: counts, tools: tools, spend: s.spend, verdict: verdict };
  }
  function initGuard() {
    var box = $('[data-guard]');
    if (!box) return;
    var sample = 'intake';
    function rules() {
      var r = {};
      $$('[data-rule]', box).forEach(function (c) { r[c.getAttribute('data-rule')] = c.checked; });
      return r;
    }
    function draw() {
      var res = guardCheck(sample, rules());
      $$('[data-sample]', box).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-sample') === sample ? 'true' : 'false'); });
      $('[data-guard-text]', box).textContent = res.text;
      var redacted = res.counts.email + res.counts.phone + res.counts.card;
      $('[data-guard-redactions]', box).textContent = redacted ? plural(redacted, 'value') + ' redacted before the model saw them' : 'Nothing redacted';
      $('[data-guard-tools]', box).innerHTML = res.tools.map(function (t) {
        return '<li class="flex items-center justify-between gap-3 border-b border-line py-2 last:border-b-0"><code class="min-w-0 break-all text-[14px]">' + escapeHtml(t.call) + '</code>' +
          (t.allowed ? '<span class="tag tag-new shrink-0">Allowed</span>' : '<span class="tag shrink-0 border-danger/60 text-danger">Blocked</span>') + '</li>';
      }).join('');
      $('[data-guard-spend]', box).textContent = microDollars(res.spend) + ' estimated for this run';
      var v = $('[data-guard-verdict]', box);
      v.className = 'mt-5 rounded border-l-4 p-4 ' + { danger: 'border-danger bg-board-3', gold: 'border-gold bg-gold-soft', volt: 'border-volt bg-volt-soft' }[res.verdict.tone];
      $('[data-guard-verdict-title]', box).textContent = res.verdict.title;
      $('[data-guard-verdict-text]', box).textContent = res.verdict.text;
    }
    $$('[data-sample]', box).forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-sample');
        if (!has(D.GUARD.samples, id)) return;
        sample = id;
        draw();
        announce('Verdict: ' + $('[data-guard-verdict-title]', box).textContent + '.');
      });
    });
    $$('[data-rule]', box).forEach(function (c) { c.addEventListener('change', function () { draw(); announce('Verdict: ' + $('[data-guard-verdict-title]', box).textContent + '.'); }); });
    draw();
    // After Back or a reload the browser may put back rules the page never drew; start from the markup.
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) return;
      $$('[data-rule]', box).forEach(function (c) { c.checked = c.defaultChecked; });
      draw();
    });
  }
  // The option the markup marks as selected (or the first), for putting a select back after Back.
  function resetSelect(sel) {
    var def = Array.prototype.filter.call(sel.options, function (o) { return o.defaultSelected; })[0] || sel.options[0];
    if (def) sel.value = def.value;
  }

  // Eval gate: compare the live prompt with a candidate across suites; block if any suite drops too far.
  function pct(passes, cases) { return Math.round(passes / cases * 1000) / 10; }
  function evalGate(cand) {
    var E = D.EVALS, failed = [], totalCases = 0, live = 0, next = 0;
    var rows = E.suites.map(function (s) {
      var a = pct(s.live, s.cases), b = pct(s[cand], s.cases), d = Math.round((b - a) * 10) / 10;
      totalCases += s.cases; live += s.live; next += s[cand];
      var bad = d < -E.maxDrop || (s.mustPass && s[cand] < s.cases);
      if (bad) failed.push(s.name);
      return { name: s.name, cases: s.cases, live: a, cand: b, delta: d, bad: bad };
    });
    return { rows: rows, failed: failed, live: pct(live, totalCases), cand: pct(next, totalCases), cases: totalCases };
  }
  function signed(d) { return (d > 0 ? '+' : d < 0 ? '−' : '±') + Math.abs(d).toFixed(1); }
  function initEvals() {
    var box = $('[data-evals]');
    if (!box) return;
    var select = $('[data-eval-cand]', box);
    function draw() {
      var cand = has(D.EVALS.candidates, select.value) ? select.value : 'v8';
      var g = evalGate(cand);
      $('[data-eval-rows]', box).innerHTML = g.rows.map(function (r) {
        return '<tr><th scope="row" class="font-medium">' + escapeHtml(r.name) + '</th><td class="font-mono">' + num(r.cases) + '</td><td class="font-mono">' + r.live.toFixed(1) + '%</td><td class="font-mono">' + r.cand.toFixed(1) + '%</td>' +
          '<td class="font-mono ' + (r.bad ? 'text-danger' : r.delta > 0 ? 'text-volt' : 'text-muted') + '">' + signed(r.delta) + (r.bad ? ' <span class="sr-only">(fails the gate)</span><span aria-hidden="true">✗</span>' : '') + '</td></tr>';
      }).join('');
      $('[data-eval-live]', box).textContent = g.live.toFixed(1) + '%';
      $('[data-eval-next]', box).textContent = g.cand.toFixed(1) + '%';
      $('[data-eval-cost]', box).textContent = microDollars(D.EVALS.costs.live) + ' → ' + microDollars(D.EVALS.costs[cand]) + ' per run';
      var v = $('[data-eval-verdict]', box);
      if (g.failed.length) {
        v.className = 'rounded border-l-4 border-danger bg-board-3 p-4';
        $('[data-eval-verdict-title]', box).textContent = 'Deploy blocked';
        $('[data-eval-verdict-text]', box).textContent = plural(g.failed.length, 'suite') + ' dropped more than ' + D.EVALS.maxDrop + ' points: ' + g.failed.join(', ') + '. The live version keeps running.';
      } else {
        v.className = 'rounded border-l-4 border-volt bg-volt-soft p-4';
        $('[data-eval-verdict-title]', box).textContent = 'Ready to deploy';
        $('[data-eval-verdict-text]', box).textContent = 'Every suite held or improved across ' + num(g.cases) + ' cases. Deploying swaps versions between runs; nothing in flight changes.';
      }
    }
    select.addEventListener('change', function () { draw(); announce($('[data-eval-verdict-title]', box).textContent + '.'); });
    draw();
    window.addEventListener('pageshow', function (e) { if (!e.persisted) { resetSelect(select); draw(); } });
  }

  /* ------------------------------------------------------------------
   * 7. Integrations directory
   * ------------------------------------------------------------------ */
  var CAT_TONE = { comms: 'k-trigger', sales: 'k-agent', support: 'k-approval', finance: 'k-branch', data: 'k-tool', work: 'k-trigger', dev: 'k-tool', ai: 'k-agent' };
  function appIcon(app, cls) {
    return '<svg viewBox="0 0 32 32" class="' + (cls || 'size-7') + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + app.icon + '</svg>';
  }
  function normalize(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  function initIntegrations() {
    var grid = $('[data-int-grid]');
    if (!grid) return;
    var search = $('[data-int-search]'), count = $('[data-int-count]'), empty = $('[data-int-empty]');
    var cat = has(D.CATEGORIES, params.get('cat')) ? params.get('cat') : 'all';
    var q = (params.get('q') || '').slice(0, 60);
    search.value = q;
    var dlg = $('#int-dialog');
    wireDialog(dlg);

    var filters = $('[data-int-filters]');
    var catIds = ['all'].concat(Object.keys(D.CATEGORIES));
    filters.innerHTML = catIds.map(function (id) {
      var n = id === 'all' ? D.INTEGRATIONS.length : D.INTEGRATIONS.filter(function (a) { return a.cat === id; }).length;
      return '<button type="button" class="toggle" data-int-cat="' + id + '" aria-pressed="false">' + escapeHtml(id === 'all' ? 'All' : D.CATEGORIES[id]) + ' <span class="font-mono text-[13px] text-subtle">' + n + '</span></button>';
    }).join('');

    function matches(a) {
      if (cat !== 'all' && a.cat !== cat) return false;
      var nq = normalize(q);
      if (!nq) return true;
      var hay = normalize([a.name, a.desc, D.CATEGORIES[a.cat]].concat(a.triggers, a.actions).join(' '));
      return nq.split(' ').every(function (w) { return hay.indexOf(w) !== -1; });
    }
    function draw() {
      $$('[data-int-cat]', filters).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-int-cat') === cat ? 'true' : 'false'); });
      var list = D.INTEGRATIONS.filter(matches);
      grid.innerHTML = list.map(function (a) {
        return '<li><button type="button" class="panel group flex h-full w-full flex-col p-5 text-left transition hover:border-copper" data-int-open="' + a.id + '">' +
          '<span class="flex items-start justify-between gap-3"><span class="' + CAT_TONE[a.cat] + ' grid size-12 place-items-center rounded-md border border-line bg-board-3 k-text">' + appIcon(a) + '</span>' +
          (a.builtIn ? '<span class="tag tag-copper">Built in</span>' : '') + '</span>' +
          '<span class="mt-4 block text-lg font-bold group-hover:text-copper">' + escapeHtml(a.name) + '</span>' +
          '<span class="mt-1 block text-[15px] leading-relaxed text-muted">' + escapeHtml(a.desc) + '</span>' +
          '<span class="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-4 font-mono text-[13px] text-subtle"><span>' + escapeHtml(D.CATEGORIES[a.cat]) + '</span><span>' + plural(a.triggers.length, 'trigger') + '</span><span>' + plural(a.actions.length, 'action') + '</span></span>' +
          '</button></li>';
      }).join('');
      count.textContent = plural(list.length, 'integration') + (cat !== 'all' ? ' in ' + D.CATEGORIES[cat] : '') + (q ? ' matching “' + q + '”' : '');
      empty.hidden = list.length > 0;
      setParams({ cat: cat === 'all' ? null : cat, q: q || null });
    }
    function open(id, opener) {
      var a = integration(id);
      if (!a || !dlg) return;
      $('[data-dlg-icon]', dlg).innerHTML = appIcon(a, 'size-8');
      $('[data-dlg-icon]', dlg).className = CAT_TONE[a.cat] + ' grid size-14 shrink-0 place-items-center rounded-md border border-line bg-board-3 k-text';
      $('[data-dlg-name]', dlg).textContent = a.name;
      $('[data-dlg-cat]', dlg).textContent = D.CATEGORIES[a.cat] + (a.builtIn ? ' · built in' : '');
      $('[data-dlg-desc]', dlg).textContent = a.desc;
      function items(list, none) {
        return list.length ? list.map(function (t) { return '<li class="flex items-center gap-2"><span class="size-1.5 shrink-0 rotate-45 bg-copper" aria-hidden="true"></span>' + escapeHtml(t) + '</li>'; }).join('') : '<li class="text-subtle">' + none + '</li>';
      }
      $('[data-dlg-triggers]', dlg).innerHTML = items(a.triggers, 'Used as a step, not as a trigger.');
      $('[data-dlg-actions]', dlg).innerHTML = items(a.actions, 'None.');
      var used = D.TEMPLATES.filter(function (t) { return t.apps.indexOf(a.id) !== -1; });
      $('[data-dlg-templates]', dlg).innerHTML = used.length ? used.map(function (t) { return '<li><a class="link" href="templates.html?t=' + t.id + '">' + escapeHtml(t.name) + '</a></li>'; }).join('') : '<li class="text-subtle">No gallery workflow uses it yet.</li>';
      setParams({ app: a.id });
      openDialog(dlg, opener, function () { setParams({ app: null }); });
    }
    filters.addEventListener('click', function (e) {
      var b = e.target.closest('[data-int-cat]');
      if (!b) return;
      cat = b.getAttribute('data-int-cat');
      draw();
      announce(count.textContent + '.');
    });
    var t = null;
    search.addEventListener('input', function () {
      clearTimeout(t);
      t = setTimeout(function () { q = search.value.trim().slice(0, 60); draw(); announce(count.textContent + '.'); }, 200);
    });
    $('[data-int-form]').addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(t); q = search.value.trim().slice(0, 60); draw(); });
    $$('[data-int-clear]').forEach(function (b) {
      b.addEventListener('click', function () { cat = 'all'; q = ''; search.value = ''; draw(); search.focus(); announce(count.textContent + '.'); });
    });
    grid.addEventListener('click', function (e) {
      var b = e.target.closest('[data-int-open]');
      if (b) open(b.getAttribute('data-int-open'), b);
    });
    draw();
    var deep = params.get('app');
    if (deep && integration(deep)) open(deep, null);
  }

  /* ------------------------------------------------------------------
   * 8. Workflow gallery
   * ------------------------------------------------------------------ */
  var KIND_COLOR_CLASS = { trigger: 'k-trigger', agent: 'k-agent', tool: 'k-tool', approval: 'k-approval', branch: 'k-branch' };
  // A mini wiring diagram: one chip per step, joined by wires.
  function miniGraph(steps, cls) {
    var gap = 14, size = 26, w = steps.length * size + (steps.length - 1) * gap + 8;
    var out = '<svg viewBox="0 0 ' + w + ' 40" class="' + (cls || 'h-10 w-auto max-w-full') + '" aria-hidden="true" focusable="false">';
    steps.forEach(function (s, i) {
      var x = 4 + i * (size + gap);
      if (i) out += '<path d="M' + (x - gap) + ' 20H' + x + '" stroke="var(--color-line-strong)" stroke-width="2"/>';
      var kind = s[0];
      out += '<g class="' + KIND_COLOR_CLASS[kind] + '">';
      if (kind === 'approval') out += '<rect x="' + x + '" y="7" width="' + size + '" height="' + size + '" rx="13" fill="var(--k-soft)" stroke="var(--k)" stroke-width="2"/>';
      else if (kind === 'branch') out += '<path d="M' + (x + size / 2) + ' 6l13 14-13 14-13-14z" fill="var(--k-soft)" stroke="var(--k)" stroke-width="2"/>';
      else out += '<rect x="' + x + '" y="7" width="' + size + '" height="' + size + '" rx="4" fill="var(--k-soft)" stroke="var(--k)" stroke-width="2"/>';
      out += '<circle cx="' + (x + size / 2) + '" cy="20" r="3.5" fill="var(--k)"/></g>';
    });
    return out + '</svg>';
  }
  function templateAdded(t) { return TODAY - t.addedDaysAgo; }
  function templateIsNew(t) { return t.addedDaysAgo < D.NEW_DAYS; }
  function initGallery() {
    var grid = $('[data-tpl-grid]');
    if (!grid) return;
    var count = $('[data-tpl-count]'), filters = $('[data-tpl-filters]'), sortSel = $('[data-tpl-sort]');
    var team = has(D.TEAMS, params.get('team')) ? params.get('team') : 'all';
    var dlg = $('#tpl-dialog');
    wireDialog(dlg);
    var teamIds = ['all'].concat(Object.keys(D.TEAMS));
    filters.innerHTML = teamIds.map(function (id) {
      var n = id === 'all' ? D.TEMPLATES.length : D.TEMPLATES.filter(function (t) { return t.team === id; }).length;
      return '<button type="button" class="toggle" data-tpl-team="' + id + '" aria-pressed="false">' + (id === 'all' ? 'All teams' : D.TEAMS[id]) + ' <span class="font-mono text-[13px] text-subtle">' + n + '</span></button>';
    }).join('');
    function runsNum(t) { return parseInt(t.runs.replace(/,/g, ''), 10); }
    function draw() {
      $$('[data-tpl-team]', filters).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-tpl-team') === team ? 'true' : 'false'); });
      var list = D.TEMPLATES.filter(function (t) { return team === 'all' || t.team === team; });
      list.sort(sortSel.value === 'new' ? function (a, b) { return a.addedDaysAgo - b.addedDaysAgo; } : function (a, b) { return runsNum(b) - runsNum(a); });
      grid.innerHTML = list.map(function (t) {
        return '<li class="panel flex flex-col p-5">' +
          '<div class="flex items-center justify-between gap-3"><span class="label">' + D.TEAMS[t.team] + '</span>' + (templateIsNew(t) ? '<span class="tag tag-new">New</span>' : '') + '</div>' +
          '<div class="mt-4 rounded border border-line bg-board-3 px-3 py-2.5 vias">' + miniGraph(t.steps) + '</div>' +
          '<h3 class="mt-4 text-lg font-bold">' + escapeHtml(t.name) + '</h3>' +
          '<p class="mt-1.5 text-[15px] leading-relaxed text-muted">' + escapeHtml(t.summary) + '</p>' +
          '<p class="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-4 font-mono text-[13px] text-subtle"><span>' + plural(t.steps.length, 'step') + '</span><span>~' + t.avgSeconds.toFixed(1) + ' s a run</span><span>Added ' + monthDay(templateAdded(t)) + '</span></p>' +
          '<button type="button" class="btn-ghost btn-sm mt-4" data-tpl-open="' + t.id + '">See the steps <span class="sr-only">of ' + escapeHtml(t.name) + '</span></button>' +
          '</li>';
      }).join('');
      count.textContent = plural(list.length, 'workflow') + (team !== 'all' ? ' for ' + D.TEAMS[team] : '');
      setParams({ team: team === 'all' ? null : team });
    }
    function find(id) { for (var i = 0; i < D.TEMPLATES.length; i++) if (D.TEMPLATES[i].id === id) return D.TEMPLATES[i]; return null; }
    function open(id, opener) {
      var t = find(id);
      if (!t || !dlg) return;
      $('[data-tdlg-team]', dlg).textContent = D.TEAMS[t.team] + (templateIsNew(t) ? ' · new' : '');
      $('[data-tdlg-name]', dlg).textContent = t.name;
      $('[data-tdlg-summary]', dlg).textContent = t.summary;
      $('[data-tdlg-graph]', dlg).innerHTML = miniGraph(t.steps, 'h-12 w-auto max-w-full');
      $('[data-tdlg-steps]', dlg).innerHTML = t.steps.map(function (s, i) {
        return '<li class="flex items-center gap-3 py-2"><span class="w-5 font-mono text-[13px] text-subtle">' + (i + 1) + '</span><span class="' + KIND_COLOR_CLASS[s[0]] + ' k-chip">' + KIND_LABEL[s[0]] + '</span><span class="font-medium">' + escapeHtml(s[1]) + '</span></li>';
      }).join('');
      $('[data-tdlg-apps]', dlg).innerHTML = t.apps.map(function (id) {
        var a = integration(id);
        return a ? '<li class="flex items-center gap-2 rounded border border-line bg-board-3 px-2.5 py-1.5 text-sm"><span class="' + CAT_TONE[a.cat] + ' k-text">' + appIcon(a, 'size-5') + '</span>' + escapeHtml(a.name) + '</li>' : '';
      }).join('');
      $('[data-tdlg-stats]', dlg).textContent = t.avgSteps.toFixed(1) + ' steps and ' + t.avgSeconds.toFixed(1) + ' s of compute per run on average · ' + t.runs + ' workspaces run it · added ' + shortDate(templateAdded(t));
      var tryLink = $('[data-tdlg-try]', dlg);
      tryLink.hidden = !t.canvas;
      if (t.canvas) tryLink.setAttribute('href', 'index.html?wf=' + t.canvas + '#canvas');
      $('[data-tdlg-use]', dlg).setAttribute('href', 'demo.html?template=' + t.id);
      setParams({ t: t.id });
      openDialog(dlg, opener, function () { setParams({ t: null }); });
    }
    filters.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tpl-team]');
      if (!b) return;
      team = b.getAttribute('data-tpl-team');
      draw();
      announce(count.textContent + '.');
    });
    sortSel.addEventListener('change', function () { draw(); announce('Sorted. ' + count.textContent + '.'); });
    window.addEventListener('pageshow', function (e) { if (!e.persisted) { resetSelect(sortSel); draw(); } });
    grid.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tpl-open]');
      if (b) open(b.getAttribute('data-tpl-open'), b);
    });
    draw();
    var deep = params.get('t');
    if (deep && find(deep)) open(deep, null);
  }

  /* ------------------------------------------------------------------
   * 9. Pricing
   * Cost of a plan for a month: its base price (monthly, or annual billed yearly) plus every started block of
   * 1,000 steps over the included amount at the plan's overage rate. Starter has no overage: runs pause.
   * ------------------------------------------------------------------ */
  function planCost(id, billing, steps) {
    var p = D.PLANS[id];
    if (p.monthly === null) return { custom: true };
    var base = billing === 'annual' ? p.annual : p.monthly;
    var extra = Math.max(0, steps - p.included);
    if (extra > 0 && p.overage === null) return { base: base, fits: false, extra: extra };
    var blocks = Math.ceil(extra / 1000);
    return { base: base, fits: true, extra: extra, blocks: blocks, overage: blocks * (p.overage || 0), total: base + blocks * (p.overage || 0) };
  }
  function bestPlan(billing, steps) {
    var best = null;
    D.PLAN_ORDER.forEach(function (id) {
      var c = planCost(id, billing, steps);
      if (c.custom || !c.fits) return;
      if (!best || c.total < best.cost.total) best = { id: id, cost: c };
    });
    return best;
  }
  function initPricing() {
    var box = $('[data-pricing]');
    if (!box) return;
    var E = D.ESTIMATOR;
    var saved = readJSON(KEYS.pricing) || {};
    var state = {
      billing: saved.billing === 'monthly' || saved.billing === 'annual' ? saved.billing : E.billing,
      runs: typeof saved.runs === 'number' && saved.runs >= E.runsMin && saved.runs <= E.runsMax ? Math.round(saved.runs) : E.runs,
      steps: typeof saved.steps === 'number' && saved.steps >= E.stepsMin && saved.steps <= E.stepsMax ? Math.round(saved.steps) : E.steps
    };
    var pb = params.get('billing');
    if (pb === 'monthly' || pb === 'annual') state.billing = pb;
    var pr = intParam('runs', E.runsMin, E.runsMax), ps = intParam('steps', E.stepsMin, E.stepsMax);
    if (pr !== null) state.runs = pr;
    if (ps !== null) state.steps = ps;

    var runsRange = $('#est-runs'), runsNum = $('#est-runs-num'), stepsRange = $('#est-steps'), stepsNum = $('#est-steps-num');
    function save() {
      writeJSON(KEYS.pricing, state);
      setParams({ billing: state.billing === E.billing ? null : state.billing, runs: state.runs === E.runs ? null : state.runs, steps: state.steps === E.steps ? null : state.steps });
    }
    function draw() {
      $$('[data-billing]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-billing') === state.billing ? 'true' : 'false'); });
      var annual = state.billing === 'annual';
      D.PLAN_ORDER.forEach(function (id) {
        var p = D.PLANS[id];
        var priceEl = $('[data-price="' + id + '"]'), noteEl = $('[data-price-note="' + id + '"]');
        if (!priceEl || p.monthly === null) return;
        priceEl.textContent = money(annual ? p.annual : p.monthly);
        noteEl.textContent = p.monthly === 0 ? 'free, no card needed' : annual ? 'a month, billed yearly (' + money(p.annual * 12) + ')' : 'a month, billed monthly';
      });
      runsRange.value = String(state.runs); runsNum.value = String(state.runs);
      stepsRange.value = String(state.steps); stepsNum.value = String(state.steps);
      var steps = state.runs * state.steps;
      $('[data-est-steps]', box).textContent = num(steps) + ' steps a month';
      $('[data-est-formula]', box).textContent = num(state.runs) + ' runs × ' + plural(state.steps, 'step');
      var best = bestPlan(state.billing, steps);
      D.PLAN_ORDER.forEach(function (id) {
        var cell = $('[data-est-plan="' + id + '"]', box), why = $('[data-est-why="' + id + '"]', box);
        var row = cell && cell.closest('tr');
        if (!cell) return;
        var c = planCost(id, state.billing, steps), p = D.PLANS[id];
        if (c.custom) { cell.textContent = 'Custom'; why.textContent = 'Volume pricing, talk to us'; }
        else if (!c.fits) { cell.textContent = 'Not enough'; why.textContent = 'Runs pause at ' + num(p.included) + ' steps'; }
        else {
          cell.textContent = cents(c.total);
          why.textContent = c.blocks ? cents(c.base) + ' + ' + plural(c.blocks, 'block') + ' of 1,000 × ' + cents(p.overage) : cents(c.base) + ', within ' + num(p.included) + ' included';
        }
        if (row) row.classList.toggle('bg-copper-soft', !!best && best.id === id);
        var badge = $('[data-est-best="' + id + '"]', box);
        if (badge) badge.hidden = !(best && best.id === id);
      });
      if (best) {
        var bp = D.PLANS[best.id];
        $('[data-est-name]', box).textContent = bp.name;
        $('[data-est-total]', box).textContent = cents(best.cost.total);
        $('[data-est-overage]', box).textContent = best.cost.blocks ? num(best.cost.extra) + ' steps over the ' + num(bp.included) + ' included: ' + plural(best.cost.blocks, 'block') + ' of 1,000 × ' + cents(bp.overage) + ' = ' + cents(best.cost.overage) : 'Everything fits in the ' + num(bp.included) + ' included steps.';
        $('[data-est-year]', box).textContent = cents(best.cost.total * 12) + ' a year' + (annual && bp.annual ? ', with ' + money((bp.monthly - bp.annual) * 12) + ' saved by paying yearly' : '');
      } else {
        $('[data-est-name]', box).textContent = 'Enterprise';
        $('[data-est-total]', box).textContent = 'Custom';
        $('[data-est-overage]', box).textContent = 'Over our listed plans. We’ll quote a volume price.';
        $('[data-est-year]', box).textContent = '';
      }
      var link = $('[data-est-cta]', box);
      link.setAttribute('href', 'demo.html?plan=' + (best ? best.id : 'enterprise') + '&steps=' + steps);
    }
    function setBilling(b) { state.billing = b; draw(); save(); announce((b === 'annual' ? 'Yearly' : 'Monthly') + ' billing. Estimate ' + $('[data-est-total]', box).textContent + ' a month.'); }
    $$('[data-billing]').forEach(function (b) { b.addEventListener('click', function () { setBilling(b.getAttribute('data-billing')); }); });
    function bind(range, field, key, lo, hi) {
      range.addEventListener('input', function () { state[key] = clamp(parseInt(range.value, 10) || lo, lo, hi); draw(); save(); });
      field.addEventListener('change', function () {
        var v = parseInt(String(field.value).replace(/[^\d]/g, ''), 10);
        state[key] = clamp(isNaN(v) ? lo : v, lo, hi);
        draw(); save();
      });
    }
    bind(runsRange, runsNum, 'runs', E.runsMin, E.runsMax);
    bind(stepsRange, stepsNum, 'steps', E.stepsMin, E.stepsMax);
    $$('[data-preset]', box).forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-preset').split('x');
        state.runs = clamp(+p[0], E.runsMin, E.runsMax); state.steps = clamp(+p[1], E.stepsMin, E.stepsMax);
        draw(); save();
        announce('Estimate ' + $('[data-est-total]', box).textContent + ' a month on ' + $('[data-est-name]', box).textContent + '.');
      });
    });
    draw();
  }

  /* ------------------------------------------------------------------
   * 10. Changelog, status, code tabs
   * ------------------------------------------------------------------ */
  var TYPE_LABEL = { new: 'New', improved: 'Improved', fixed: 'Fixed' };
  function initChangelog() {
    var list = $('[data-releases]');
    if (!list) return;
    var type = 'all';
    var L = latestRelease();
    function draw() {
      $$('[data-rel-type]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-rel-type') === type ? 'true' : 'false'); });
      var shown = 0;
      list.innerHTML = D.RELEASES.map(function (r, idx) {
        var items = r.items.filter(function (it) { return type === 'all' || it[0] === type; });
        if (!items.length) return '';
        shown += items.length;
        var day = parseIsoDay(r.date);
        return '<li class="reveal grid gap-4 border-t border-line py-8 md:grid-cols-12" id="v' + r.version.replace('.', '-') + '">' +
          '<div class="md:col-span-3"><p class="font-mono text-sm text-copper">Conduit ' + r.version + '</p><p class="mt-1 text-[15px] text-muted"><time datetime="' + r.date + '">' + shortDate(day) + '</time></p>' +
          (idx === 0 ? '<span class="tag ' + (L.isNew ? 'tag-new' : '') + ' mt-2">' + (L.isNew ? 'New' : 'Latest') + '</span>' : '') + '</div>' +
          '<div class="md:col-span-9"><h3 class="text-xl font-bold">' + escapeHtml(r.title) + '</h3><ul class="mt-3 grid gap-2.5">' +
          items.map(function (it) {
            return '<li class="flex items-start gap-3"><span class="tag tag-' + it[0] + ' mt-0.5 w-[5.6rem] shrink-0 justify-center">' + TYPE_LABEL[it[0]] + '</span><span class="leading-relaxed text-muted">' + escapeHtml(it[1]) + '</span></li>';
          }).join('') + '</ul></div></li>';
      }).join('');
      $$('.reveal', list).forEach(function (el) { el.classList.add('is-visible'); });
      $('[data-rel-count]').textContent = plural(shown, 'change') + ' in ' + plural(D.RELEASES.filter(function (r) { return r.items.some(function (it) { return type === 'all' || it[0] === type; }); }).length, 'release');
    }
    $$('[data-rel-type]').forEach(function (b) {
      b.addEventListener('click', function () { type = b.getAttribute('data-rel-type'); if (type !== 'all' && !has(TYPE_LABEL, type)) type = 'all'; draw(); announce($('[data-rel-count]').textContent + '.'); });
    });
    draw();
  }

  // Uptime over the last STATUS_DAYS days, from the incident list: 1 - minutes down / minutes in the window.
  function uptime(minutes, components) { return 100 - minutes / (D.STATUS_DAYS * 1440 * (components || 1)) * 100; }
  function uptimeText(u) { return u >= 100 ? '100%' : u.toFixed(3) + '%'; }
  function initStatus() {
    var box = $('[data-status]');
    if (!box) return;
    var inWindow = D.INCIDENTS.filter(function (i) { return i.daysAgo >= 0 && i.daysAgo < D.STATUS_DAYS; });
    var total = 0;
    inWindow.forEach(function (i) { total += i.minutes; });
    var ongoing = D.INCIDENTS.filter(function (i) { return i.daysAgo < 0; }).length;
    $('[data-status-overall]', box).textContent = ongoing ? 'Some systems are affected' : 'All systems operational';
    $('[data-status-uptime]', box).textContent = uptimeText(uptime(total, D.COMPONENTS.length));
    $('[data-status-checked]', box).textContent = 'Checked ' + ampm(formatIn(NOW, ZONE, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })) + ' Pacific';
    var rows = $('[data-status-rows]', box);
    rows.innerHTML = D.COMPONENTS.map(function (c) {
      var mine = inWindow.filter(function (i) { return i.component === c.id; });
      var mins = 0;
      mine.forEach(function (i) { mins += i.minutes; });
      var u = uptime(mins, 1);
      var bars = '';
      for (var d = D.STATUS_DAYS - 1; d >= 0; d--) {
        var hit = mine.filter(function (i) { return i.daysAgo === d; })[0];
        var x = (D.STATUS_DAYS - 1 - d) * 4;
        var fill = !hit ? 'var(--color-volt)' : hit.severity === 'major' ? 'var(--color-danger)' : 'var(--color-gold)';
        bars += '<rect x="' + x + '" y="' + (hit ? 0 : 4) + '" width="3" height="' + (hit ? 24 : 20) + '" rx="1" fill="' + fill + '"' + (hit ? '' : ' opacity=".55"') + '/>';
      }
      return '<li class="py-4"><div class="flex flex-wrap items-baseline justify-between gap-2"><span class="font-semibold">' + escapeHtml(c.name) + '</span>' +
        '<span class="font-mono text-sm text-muted">' + uptimeText(u) + ' uptime · ' + (mine.length ? plural(mine.length, 'incident') : 'no incidents') + '</span></div>' +
        '<svg viewBox="0 0 ' + (D.STATUS_DAYS * 4 - 1) + ' 24" preserveAspectRatio="none" class="mt-2 h-6 w-full" aria-hidden="true">' + bars + '</svg></li>';
    }).join('');
    $('[data-status-from]', box).textContent = monthDay(TODAY - D.STATUS_DAYS + 1);
    var compName = {};
    D.COMPONENTS.forEach(function (c) { compName[c.id] = c.name; });
    $('[data-incidents]', box).innerHTML = inWindow.slice().sort(function (a, b) { return a.daysAgo - b.daysAgo; }).map(function (i) {
      var day = TODAY - i.daysAgo;
      return '<li class="border-t border-line py-5"><div class="flex flex-wrap items-center gap-2"><span class="tag ' + (i.severity === 'major' ? 'border-danger/60 text-danger' : 'tag-fixed') + '">' + (i.severity === 'major' ? 'Major' : 'Minor') + '</span>' +
        '<span class="tag">Resolved</span><span class="font-mono text-[13px] text-subtle">' + escapeHtml(compName[i.component] || i.component) + '</span></div>' +
        '<h3 class="mt-2 font-bold">' + escapeHtml(i.title) + '</h3>' +
        '<p class="mt-1 font-mono text-[13px] text-subtle"><time datetime="' + isoDay(day) + '">' + shortDate(day) + '</time>, ' + clock12(i.start) + ' Pacific · ' + plural(i.minutes, 'minute') + '</p>' +
        '<p class="mt-2 leading-relaxed text-muted">' + escapeHtml(i.note) + '</p></li>';
    }).join('');
  }
  // The small status pill in every footer.
  function initStatusPill() {
    $$('[data-status-pill]').forEach(function (el) {
      var ongoing = D.INCIDENTS.some(function (i) { return i.daysAgo < 0; });
      el.textContent = ongoing ? 'Some systems affected' : 'All systems operational';
    });
  }

  /* ------------------------------------------------------------------
   * 11. Security: retention by plan
   * ------------------------------------------------------------------ */
  function initRetention() {
    var box = $('[data-retention]');
    if (!box) return;
    var plan = 'team';
    var custom = $('#ret-custom'), customWrap = $('[data-ret-custom]', box), customOut = $('[data-ret-custom-out]', box);
    var R = D.RETENTION;
    custom.min = String(R.enterprise.min); custom.max = String(R.enterprise.max); custom.value = String(R.enterprise.preset);
    function days(n) { return n >= 730 ? Math.round(n / 365) + ' years' : plural(n, 'day'); }
    function draw() {
      $$('[data-ret-plan]', box).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-ret-plan') === plan ? 'true' : 'false'); });
      var r = R[plan];
      var logs = r.logs === null ? clamp(parseInt(custom.value, 10) || R.enterprise.preset, R.enterprise.min, R.enterprise.max) : r.logs;
      var io = r.io === null ? Math.min(logs, 30) : r.io;
      customWrap.hidden = plan !== 'enterprise';
      customOut.textContent = plural(logs, 'day');
      $('[data-ret="logs"]', box).textContent = days(logs) + (plan === 'enterprise' ? ' (you choose)' : '');
      $('[data-ret="io"]', box).textContent = days(io);
      $('[data-ret="audit"]', box).textContent = days(r.audit);
      $('[data-ret-date]', box).textContent = longDate(TODAY + logs);
      $('[data-ret-io-date]', box).textContent = longDate(TODAY + io);
      $('[data-ret-name]', box).textContent = D.PLANS[plan].name;
    }
    $$('[data-ret-plan]', box).forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-ret-plan');
        if (!has(R, id)) return;
        plan = id; draw();
        announce(D.PLANS[id].name + ': run logs deleted ' + $('[data-ret-date]', box).textContent + '.');
      });
    });
    custom.addEventListener('input', draw);
    draw();
    // After Back the browser may put back a slider value the page never drew; start from the preset.
    window.addEventListener('pageshow', function (e) { if (!e.persisted) { custom.value = String(R.enterprise.preset); draw(); } });
  }

  /* ------------------------------------------------------------------
   * 12. Company
   * ------------------------------------------------------------------ */
  // A drawn portrait from a few settings: skin, hair color and style, top color.
  function portrait(look) {
    var hair = {
      bun: '<circle cx="60" cy="30" r="11" fill="' + look.hair + '"/><path d="M36 54c0-18 10-26 24-26s24 8 24 26c-6-8-14-11-24-11s-18 3-24 11z" fill="' + look.hair + '"/>',
      short: '<path d="M35 52c0-17 11-25 25-25s25 8 25 24c-5-6-9-8-12-8-6 4-18 5-27 2-5 1-8 3-11 7z" fill="' + look.hair + '"/>',
      long: '<path d="M33 88V54c0-17 12-27 27-27s27 10 27 27v34h-9V58c-6-6-12-9-18-9s-12 3-18 9v30z" fill="' + look.hair + '"/>',
      curly: '<g fill="' + look.hair + '"><circle cx="42" cy="40" r="9"/><circle cx="52" cy="32" r="9"/><circle cx="64" cy="31" r="9"/><circle cx="75" cy="37" r="9"/><circle cx="80" cy="48" r="7"/><circle cx="38" cy="50" r="7"/></g>',
      bob: '<path d="M34 72V54c0-17 11-27 26-27s26 10 26 27v18h-8V56c-8 1-24-3-30-12-3 6-5 9-6 12v16z" fill="' + look.hair + '"/>',
      fade: '<path d="M37 50c0-14 10-21 23-21s23 7 23 21c-4-3-11-5-23-5s-19 2-23 5z" fill="' + look.hair + '"/>'
    }[look.style] || '';
    return '<svg viewBox="0 0 120 120" class="h-auto w-full" aria-hidden="true" focusable="false">' +
      '<rect width="120" height="120" fill="var(--color-board-3)"/>' +
      '<path d="M0 96h22l8-8h20M120 22h-24l-8 8H70" fill="none" stroke="var(--color-line-strong)" stroke-width="1.5"/><circle cx="50" cy="88" r="2.5" fill="var(--color-copper)"/><circle cx="70" cy="30" r="2.5" fill="var(--color-copper)"/>' +
      '<path d="M22 120c2-20 18-32 38-32s36 12 38 32z" fill="' + look.top + '"/>' +
      '<rect x="52" y="72" width="16" height="16" rx="6" fill="' + look.skin + '"/>' +
      '<ellipse cx="60" cy="56" rx="21" ry="24" fill="' + look.skin + '"/>' + hair +
      '<circle cx="52" cy="58" r="2" fill="#1a1410"/><circle cx="68" cy="58" r="2" fill="#1a1410"/><path d="M54 68c4 3 8 3 12 0" fill="none" stroke="#1a1410" stroke-width="1.6" stroke-linecap="round"/>' +
      '</svg>';
  }
  function initTeam() {
    var grid = $('[data-team]');
    if (!grid) return;
    grid.innerHTML = D.TEAM.map(function (p) {
      return '<li class="reveal panel overflow-hidden"><div class="border-b border-line">' + portrait(p.look) + '</div><div class="p-5"><h3 class="text-lg font-bold">' + escapeHtml(p.name) + '</h3>' +
        '<p class="font-mono text-[13px] tracking-wide text-copper uppercase">' + escapeHtml(p.role) + '</p><p class="mt-2 text-[15px] leading-relaxed text-muted">' + escapeHtml(p.bio) + '</p></div></li>';
    }).join('');
  }
  function officeStatus() {
    var H = D.COMPANY.hours, w = weekdayOf(TODAY);
    var open = H.days.indexOf(w) !== -1 && !isHoliday(TODAY) && NOW_MIN >= hm(H.open) && NOW_MIN < hm(H.close);
    if (open) return { open: true, text: 'Open now, until ' + clock12(H.close) + ' Pacific' };
    var day = TODAY;
    if (!(H.days.indexOf(w) !== -1 && !isHoliday(TODAY) && NOW_MIN < hm(H.open))) {
      day = TODAY + 1;
      while ((H.days.indexOf(weekdayOf(day)) === -1 || isHoliday(day)) && day < TODAY + 30) day++;
    }
    var when = day === TODAY ? 'today' : day === TODAY + 1 ? 'tomorrow' : WEEKDAYS[weekdayOf(day)];
    return { open: false, text: 'Closed now, opens ' + when + ' at ' + clock12(H.open) + ' Pacific' };
  }
  function initOffice() {
    $$('[data-office-status]').forEach(function (el) {
      var s = officeStatus();
      el.textContent = s.text;
      var dot = el.parentElement && $('[data-office-dot]', el.parentElement);
      if (dot) dot.className = 'dot ' + (s.open ? 'bg-volt' : 'bg-gold');
    });
  }
  function initRoles() {
    var list = $('[data-roles]');
    if (!list) return;
    list.innerHTML = D.ROLES.map(function (r) {
      return '<li class="grid gap-2 border-t border-line py-5 sm:grid-cols-12 sm:items-center"><div class="sm:col-span-6"><h3 class="font-bold">' + escapeHtml(r.title) + '</h3><p class="text-[15px] text-muted">' + escapeHtml(r.team) + '</p></div>' +
        '<p class="text-[15px] text-muted sm:col-span-3">' + escapeHtml(r.where) + '</p><p class="font-mono text-[14px] text-fg sm:col-span-3 sm:text-right">' + escapeHtml(r.pay) + '</p></li>';
    }).join('');
    var c = $('[data-roles-count]');
    if (c) c.textContent = plural(D.ROLES.length, 'open role');
  }

  /* ------------------------------------------------------------------
   * 13. Forms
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
  // extraCheck runs in document order: pass `before` to name the field it sits in front of.
  function setupForm(form, onSuccess, extraCheck) {
    form.setAttribute('novalidate', '');
    var fields = $$('input, select, textarea', form).filter(function (f) { return f.name && f.type !== 'hidden' && f.type !== 'radio' && !f.hasAttribute('data-no-validate'); });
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
      var invalid = [];
      fields.forEach(function (f) {
        var msg = fieldError(f);
        showError(f, msg);
        if (msg) invalid.push(f);
      });
      if (extraCheck) { var bad = extraCheck(); if (bad) invalid.push(bad); }
      // Focus the first invalid field in document order.
      invalid.sort(function (a, b) { return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1; });
      var summary = $('[data-form-summary]', form);
      if (invalid.length) {
        if (summary) { summary.hidden = false; summary.textContent = 'Please fix ' + (invalid.length === 1 ? 'the highlighted field' : 'the ' + invalid.length + ' highlighted fields') + ' and send again.'; }
        invalid[0].focus();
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

  // Demo slots: SLOT_TIMES (Pacific) on each of the next DAYS business days. A fixed rule marks some as taken
  // so the calendar looks lived-in and every visitor sees the same thing on the same day.
  function slotTaken(day, i) { return (day * 7 + i * 3) % 5 === 0; }
  function demoSlots() {
    return businessDaysAfter(TODAY, D.DEMO.DAYS).map(function (day) {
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

  function initDemo() {
    var form = $('[data-demo-form]');
    if (!form) return;
    var slotBox = $('[data-slots]', form), slotInput = form.elements.slot, slotError = $('#d-slot-error');
    var days = demoSlots();
    var slotByValue = {};
    days.forEach(function (d) { d.slots.forEach(function (s) { slotByValue[s.value] = s; }); });
    var otherZone = days.length && !sameClock(days[0].slots[0].at, ZONE, VISITOR_ZONE);
    var zoneNote = $('[data-zone-note]');
    if (zoneNote) {
      zoneNote.textContent = otherZone
        ? 'Times are Pacific (Medford, Oregon). The smaller line is the same time where you are, ' + zoneAbbr(NOW, VISITOR_ZONE) + '.'
        : 'Times are Pacific, the same as yours.';
    }
    slotBox.innerHTML = days.map(function (d) {
      return '<div class="min-w-0"><p class="text-[15px] font-semibold">' + WEEKDAYS[weekdayOf(d.day)].slice(0, 3) + ' <span class="font-normal text-muted">' + monthDay(d.day) + '</span></p>' +
        '<ul class="mt-2 grid gap-1.5">' + d.slots.map(function (s) {
          var local = otherZone ? visitorTime(s.at) : '';
          // The visible text is part of the accessible name; the date and "taken" are added for screen readers.
          return '<li><button type="button" class="slot" data-slot="' + s.value + '" aria-pressed="false"' + (s.taken ? ' disabled' : '') + '>' +
            '<span class="sr-only">' + escapeHtml(longDate(d.day)) + ', </span><span>' + clock12(s.time) + ' PT</span>' +
            (local ? '<span class="sr-only">, </span><span class="text-[12.5px] opacity-80">' + escapeHtml(local) + '</span><span class="sr-only"> your time</span>' : '') +
            (s.taken ? '<span class="sr-only">, taken</span>' : '') + '</button></li>';
        }).join('') + '</ul></div>';
    }).join('');
    var chosen = $('[data-slot-chosen]', form);
    function slotText(s) {
      return formatIn(s.at, ZONE, { weekday: 'long', month: 'long', day: 'numeric' }) + ' at ' + clock12(s.time) + ' Pacific' + (otherZone ? ' (' + visitorTime(s.at) + ' for you)' : '');
    }
    function pick(value) {
      slotInput.value = has(slotByValue, value) && !slotByValue[value].taken ? value : '';
      $$('[data-slot]', slotBox).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-slot') === slotInput.value ? 'true' : 'false'); });
      if (slotInput.value) {
        chosen.textContent = slotText(slotByValue[slotInput.value]) + ', ' + D.DEMO.LENGTH_MIN + ' minutes';
        slotError.hidden = true;
      } else chosen.textContent = 'No time picked yet.';
    }
    slotBox.addEventListener('click', function (e) {
      var b = e.target.closest('[data-slot]');
      if (!b || b.disabled) return;
      pick(b.getAttribute('data-slot'));
    });
    pick('');

    // Coming from pricing (?plan=team&steps=31500) or the gallery (?template=qualify-leads).
    var note = $('[data-context-note]');
    var plan = params.get('plan'), steps = intParam('steps', 1, 9999999), tpl = params.get('template');
    var tplObj = null;
    D.TEMPLATES.forEach(function (t) { if (t.id === tpl) tplObj = t; });
    var notes = [];
    if (plan && has(D.PLANS, plan)) notes.push('You were looking at the ' + D.PLANS[plan].name + ' plan' + (steps ? ' for about ' + num(steps) + ' steps a month' : '') + '.');
    if (tplObj) notes.push('We’ll set up “' + tplObj.name + '” with you on the call.');
    if (note && notes.length) { note.hidden = false; note.textContent = notes.join(' '); }

    // Draft: saved as you type (debounced), restored on your next visit, removed once the request is sent.
    var DRAFT_FIELDS = ['first', 'last', 'email', 'company', 'size', 'message'];
    function readDraft() {
      var d = readJSON(KEYS.draft);
      if (!d || d.v !== 1) return null;
      var out = { uses: [] };
      DRAFT_FIELDS.forEach(function (k) { out[k] = typeof d[k] === 'string' ? d[k].slice(0, 600) : ''; });
      if (!has(D.TEAM_SIZES, out.size)) out.size = '';
      if (Array.isArray(d.uses)) out.uses = d.uses.filter(function (s) { return has(D.USE_CASES, s); });
      return out;
    }
    function currentDraft() {
      var d = { v: 1, uses: $$('input[name="uses"]:checked', form).map(function (b) { return b.value; }) };
      DRAFT_FIELDS.forEach(function (k) { d[k] = String(form.elements[k].value || '').slice(0, 600); });
      return d;
    }
    var draftNote = $('[data-draft-note]');
    var restoring = false, saveTimer = null;
    function saveDraft() {
      if (restoring) return;
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () {
        var d = currentDraft();
        var empty = DRAFT_FIELDS.every(function (k) { return !d[k]; }) && !d.uses.length;
        writeJSON(KEYS.draft, empty ? null : d);
        if (draftNote && !empty) { draftNote.hidden = false; $('[data-draft-text]', draftNote).textContent = 'Draft saved in this browser.'; }
      }, 300);
    }
    function applyDraft(d) {
      restoring = true;
      DRAFT_FIELDS.forEach(function (k) { form.elements[k].value = d ? d[k] : ''; });
      $$('input[name="uses"]', form).forEach(function (b) { b.checked = !!d && d.uses.indexOf(b.value) !== -1; });
      if (!d && tplObj) {
        var box = $('input[name="uses"][value="' + tplObj.team + '"]', form);
        if (box) box.checked = true;
        form.elements.message.value = 'We’d like to start with “' + tplObj.name + '”.';
      }
      restoring = false;
      updateCount();
    }
    var msg = form.elements.message, counter = $('[data-count-chars]', form);
    function updateCount() { if (counter) counter.textContent = (+msg.getAttribute('maxlength') - msg.value.length) + ' characters left'; }
    msg.addEventListener('input', updateCount);
    form.addEventListener('input', saveDraft);
    form.addEventListener('change', saveDraft);
    function restore() {
      var d = readDraft();
      applyDraft(d);
      if (draftNote) {
        draftNote.hidden = !d;
        if (d) $('[data-draft-text]', draftNote).textContent = 'We kept your draft from last time.';
      }
    }
    $('[data-draft-clear]').addEventListener('click', function () {
      clearTimeout(saveTimer);
      writeJSON(KEYS.draft, null);
      applyDraft(null);
      pick('');
      $$('.field, [data-group]', form).forEach(function (f) { showError(f, ''); });
      draftNote.hidden = true;
      announce('Draft cleared.');
      form.elements.first.focus();
    });
    restore();
    // After Back or a reload the browser may refill fields itself; the saved draft wins.
    window.addEventListener('pageshow', function (e) { if (!e.persisted) restore(); });

    setupForm(form, function (data) {
      clearTimeout(saveTimer);
      var done = $('[data-demo-done]');
      var first = String(data.get('first')).trim();
      var s = slotByValue[slotInput.value];
      $('[data-dd-heading]', done).textContent = 'You’re booked, ' + first + '.';
      $('[data-dd-ref]', done).textContent = refCode('CD', 6);
      var email = String(data.get('email')).trim();
      $$('[data-dd-email]', done).forEach(function (el) { el.textContent = email; });
      $('[data-dd-when]', done).textContent = formatIn(s.at, ZONE, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) + ' at ' + clock12(s.time) + ' Pacific';
      $('[data-dd-local]', done).textContent = otherZone ? 'That’s ' + visitorTime(s.at) + ' where you are.' : 'That’s Pacific time, the same as yours.';
      var uses = data.getAll('uses').filter(function (u) { return has(D.USE_CASES, u); }).map(function (u) { return D.USE_CASES[u].toLowerCase(); });
      $('[data-dd-uses]', done).textContent = uses.length ? 'We’ll bring two or three ' + uses.join(' and ') + ' workflows from the gallery, built on sample data like yours.' : 'We’ll bring a few workflows from the gallery, built on sample data.';
      writeJSON(KEYS.draft, null);
      if (draftNote) draftNote.hidden = true;
      return done;
    }, function () {
      if (!slotInput.value) {
        slotError.hidden = false;
        slotError.textContent = 'Pick a time for your demo.';
        return $('[data-slot]:not([disabled])', slotBox);
      }
      slotError.hidden = true;
      return null;
    });
  }

  /* ------------------------------------------------------------------
   * 14. Boot
   * ------------------------------------------------------------------ */
  function boot() {
    initTheme();
    initMenu();
    initHeader();
    initYear();
    initWhatsNew();
    initStatusPill();
    initCanvas();
    initTabs();
    initGuard();
    initEvals();
    initIntegrations();
    initGallery();
    initPricing();
    initChangelog();
    initStatus();
    initRetention();
    initTeam();
    initOffice();
    initRoles();
    initDemo();
    initReveal();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
