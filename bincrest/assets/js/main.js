/* Bincrest — site script
 * Vanilla JavaScript, no dependencies. Content and settings live in assets/js/data.js (window.BINCREST).
 * Sections:
 *  1. Settings that aren't content (storage keys, demo-date switches)
 *  2. Helpers (formatting, safe storage, URL parameters, announcements)
 *  3. Time: Central "today", federal holidays, business days
 *  4. Menu, header, scroll reveal, accordions, copyright year and date fills
 *  5. Live stock board and watchlist (index.html)
 *  6. Reorder point calculator (product.html)
 *  7. Bin label maker (product.html)
 *  8. Pricing: billing switch and plan estimator (pricing.html)
 *  9. Customer stories filter (customers.html)
 * 10. Integrations directory (integrations.html)
 * 11. Product updates filter and subscribe form (updates.html)
 * 12. Support hours note (company.html, demo.html)
 * 13. Form helper
 * 14. Book a demo: slot picker and form (demo.html)
 * 15. Boot
 */
(function () {
  'use strict';

  var D = window.BINCREST;
  if (!D) return;

  /* ------------------------------------------------------------------
   * 1. Settings
   * ------------------------------------------------------------------ */
  // localStorage keys. Values are validated when read (see DOCS.md, "Saved data").
  var KEYS = {
    watchlist: 'bincrest:watchlist', // ["CF-LNT-204", ...] SKUs starred on the home page stock board
    pricing: 'bincrest:pricing'      // { billing, skus, locations, channels } from the pricing estimator
  };

  // Demo dates. Everything a visitor reads as "upcoming" is worked out from today in Central time: demo slots,
  // the trial end date and the support hours note. A preview parameter ?now=YYYY-MM-DDTHH:MM (Central) pretends
  // it is another moment, for reviews and screenshots. Set to false on a live site if you prefer.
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
  function money(n) { return '$' + groupThousands(String(Math.round(n))); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }
  function round1(n) { return Math.round(n * 10) / 10; }
  function announce(msg) {
    var r = $('#live-region');
    if (!r) return;
    r.textContent = '';
    setTimeout(function () { r.textContent = msg; }, 40);
  }
  // A reference like "BC-4821" (four digits, never starting with 0).
  function refCode(prefix) { return prefix + '-' + (1000 + Math.floor(Math.random() * 9000)); }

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
  // A wall-clock time in a zone to a Date: zonedToDate(2026, 12, 8, 10, 0, 'America/Chicago').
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
  function longDate(day) { var p = ymdOf(day); return WEEKDAYS[weekdayOf(day)] + ', ' + MONTHS[p.m - 1] + ' ' + p.d; }
  function shortDate(day) { var p = ymdOf(day); return MONTHS[p.m - 1].slice(0, 3) + ' ' + p.d + ', ' + p.y; }
  function isoOf(day) { var p = ymdOf(day); return p.y + '-' + pad(p.m) + '-' + pad(p.d); }
  function parseIso(s) {
    var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || '');
    return m ? dayNumber(+m[1], +m[2], +m[3]) : null;
  }
  function hm(s) { var p = s.split(':'); return +p[0] * 60 + +p[1]; }
  // "10:00 a.m." in the house style.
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
  var CLOSED = (D.CLOSED_DAYS || []).map(parseIso).filter(function (d) { return d !== null; });
  function isBusinessDay(day) {
    var wd = weekdayOf(day);
    if (wd === 0 || wd === 6) return false;
    var y = ymdOf(day).y;
    if (federalHolidays(y).indexOf(day) !== -1 || federalHolidays(y + 1).indexOf(day) !== -1) return false;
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
    try { return new Intl.DateTimeFormat('en-US', { timeZone: zone, weekday: 'short', hour: 'numeric', minute: '2-digit' }).format(date); } catch (e) { return ''; }
  }

  /* ------------------------------------------------------------------
   * 4. Menu, header, reveal, accordions, year and date fills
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
    var onScroll = function () { header.classList.toggle('bg-ink/95', window.scrollY > 8); };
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

  // Accordion: a button with .acc-btn opens the panel named in its aria-controls.
  function initAccordions() {
    $$('.acc-btn').forEach(function (btn) {
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      if (!panel) return;
      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') !== 'true';
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        panel.hidden = !open;
      });
    });
  }

  function initDates() {
    $$('[data-year]').forEach(function (el) { el.textContent = String(NOW_PARTS.y); });
    // Free trial: TRIAL_DAYS from today, e.g. "Saturday, December 19".
    $$('[data-trial-end]').forEach(function (el) { el.textContent = longDate(TODAY + D.TRIAL_DAYS); });
    $$('[data-trial-days]').forEach(function (el) { el.textContent = String(D.TRIAL_DAYS); });
  }

  /* ------------------------------------------------------------------
   * 5. Live stock board and watchlist (index.html)
   * Orders from ORDER_SCRIPT play in a loop. Each order takes units off the shelf and counts toward its channel;
   * when on hand reaches the reorder point a purchase order is drafted, and it arrives BOARD.leadTicks orders later.
   * ------------------------------------------------------------------ */
  var SKU_BY_ID = {};
  D.SKUS.forEach(function (s) { SKU_BY_ID[s.sku] = s; });
  var CHANNEL_BY_ID = {};
  D.CHANNELS.forEach(function (c) { CHANNEL_BY_ID[c.id] = c; });
  var CHANNEL_ICON = {
    store: '<path d="M3 7.5 4.5 3h11L17 7.5zM4.5 7.5V16h11V7.5M8.5 16v-4h3v4"/>',
    web: '<rect x="2.5" y="3.5" width="15" height="12" rx="1.5"/><path d="M2.5 7h15M9 11h5"/>',
    market: '<path d="M2 8.5 10 3l8 5.5M4 8.5V16h12V8.5M8 16v-4.5h4V16"/>',
    wholesale: '<rect x="4" y="4" width="12" height="8.5"/><path d="M2 16h16M4 12.5V16M10 12.5V16M16 12.5V16M10 4v3"/>'
  };
  function channelIcon(id, cls) {
    return '<svg viewBox="0 0 20 20" class="' + (cls || 'size-4') + ' shrink-0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true">' + (has(CHANNEL_ICON, id) ? CHANNEL_ICON[id] : '') + '</svg>';
  }
  function artSvg(key, cls) {
    return '<svg viewBox="0 0 48 48" class="' + cls + '" aria-hidden="true">' + (has(D.ART, key) ? D.ART[key] : '') + '</svg>';
  }

  function loadWatchlist() {
    var saved = readJSON(KEYS.watchlist), out = [];
    if (Array.isArray(saved)) {
      saved.forEach(function (id) { if (has(SKU_BY_ID, id) && out.indexOf(id) === -1) out.push(id); });
    }
    return out;
  }

  // The board's state machine, kept separate from the DOM so the numbers are easy to follow and test.
  function boardState() {
    var s = { onHand: {}, sold: {}, pos: {}, nextPo: D.BOARD.firstPo, nextOrder: D.BOARD.firstOrder, orders: D.BOARD.ordersToday, step: 0 };
    D.SKUS.forEach(function (k) {
      s.onHand[k.sku] = k.onHand;
      s.sold[k.sku] = {};
      D.CHANNELS.forEach(function (c) { s.sold[k.sku][c.id] = has(k.sold, c.id) ? k.sold[c.id] : 0; });
    });
    Object.keys(D.BOARD.openPos).forEach(function (id) {
      if (has(SKU_BY_ID, id)) s.pos[id] = { po: D.BOARD.openPos[id].po, age: D.BOARD.openPos[id].age };
    });
    return s;
  }
  // One order. Returns the feed entries it produced (an order, then any purchase orders received or drafted).
  function boardTick(s) {
    var ev = D.ORDER_SCRIPT[s.step % D.ORDER_SCRIPT.length];
    s.step += 1;
    var out = [];
    var qty = Math.min(ev.qty, s.onHand[ev.sku]);
    if (qty > 0) {
      s.onHand[ev.sku] -= qty;
      s.sold[ev.sku][ev.channel] += qty;
      s.orders += 1;
      out.push({ kind: 'order', order: s.nextOrder++, sku: ev.sku, channel: ev.channel, qty: qty });
    }
    Object.keys(s.pos).forEach(function (id) {
      s.pos[id].age += 1;
      if (s.pos[id].age >= D.BOARD.leadTicks) {
        s.onHand[id] += SKU_BY_ID[id].restock;
        out.push({ kind: 'received', po: s.pos[id].po, sku: id, qty: SKU_BY_ID[id].restock });
        delete s.pos[id];
      }
    });
    D.SKUS.forEach(function (k) {
      if (s.onHand[k.sku] <= k.reorderAt && !has(s.pos, k.sku)) {
        s.pos[k.sku] = { po: s.nextPo++, age: 0 };
        out.push({ kind: 'po', po: s.pos[k.sku].po, sku: k.sku, qty: k.restock });
      }
    });
    return out;
  }
  function stockStatus(s, id) {
    var n = s.onHand[id];
    if (n <= 0) return 'out';
    return n <= SKU_BY_ID[id].reorderAt ? 'low' : 'ok';
  }

  function initBoard() {
    var root = $('[data-board]');
    var watchButtons = $$('[data-watch-count]');
    if (!root) return;
    var body = $('[data-board-body]', root);
    var feed = $('[data-board-feed]', root);
    var state = boardState();
    var watch = loadWatchlist();
    var filter = 'all';
    var timer = null;
    var playing = false;
    var visible = true;

    function feedHtml(e, fresh) {
      var k = SKU_BY_ID[e.sku];
      var icon, head, line;
      if (e.kind === 'order') {
        icon = channelIcon(e.channel, 'size-4 text-dust');
        head = CHANNEL_BY_ID[e.channel].name + ' <span class="text-ash">#' + e.order + '</span>';
        line = '−' + e.qty + ' · ' + escapeHtml(k.name);
      } else if (e.kind === 'po') {
        icon = '<svg viewBox="0 0 20 20" class="size-4 shrink-0 text-low" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 2.5h7l3 3v12H5z"/><path d="M8 9h5M8 12h5"/></svg>';
        head = 'PO-' + e.po + ' drafted';
        line = e.qty + ' × ' + escapeHtml(k.name);
      } else {
        icon = '<svg viewBox="0 0 20 20" class="size-4 shrink-0 text-ok" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M3 7l7-4 7 4v7l-7 4-7-4z"/><path d="m7 10 2 2 4-4"/></svg>';
        head = 'PO-' + e.po + ' received';
        line = '+' + e.qty + ' · ' + escapeHtml(k.name);
      }
      return '<li class="flex gap-2.5 border-t border-line py-2.5 first:border-t-0' + (fresh ? ' qty-tick' : '') + '">' + icon +
        '<span class="min-w-0"><span class="block truncate text-[13px] font-semibold text-bone">' + head + '</span>' +
        '<span class="block truncate font-mono text-xs text-ash">' + line + '</span></span></li>';
    }
    var feedItems = D.FEED_START.slice();
    function renderFeed(freshCount) {
      if (!feed) return;
      feed.innerHTML = feedItems.slice(0, 5).map(function (e, i) { return feedHtml(e, i < freshCount); }).join('');
    }

    function rowHtml(k) {
      var on = watch.indexOf(k.sku) !== -1;
      return '<tr class="board-row" data-row="' + k.sku + '">' +
        '<th scope="row" class="text-left font-normal"><span class="flex items-center gap-3">' +
          '<span class="hidden size-10 shrink-0 place-items-center rounded-[3px] border border-line bg-ink sm:grid">' + artSvg(k.art, 'size-8') + '</span>' +
          '<span class="min-w-0 max-w-[8.5rem] sm:max-w-none"><span class="block truncate text-sm font-semibold text-bone">' + escapeHtml(k.name) + '</span>' +
          '<span class="block font-mono text-[11.5px] text-ash">' + k.sku + '</span></span></span></th>' +
        '<td class="hidden md:table-cell"><span class="tag">' + k.bin + '</span></td>' +
        D.CHANNELS.map(function (c) {
          return '<td class="hidden text-right font-mono text-sm text-dust lg:table-cell" data-sold="' + c.id + '">' + state.sold[k.sku][c.id] + '</td>';
        }).join('') +
        '<td class="text-right"><span class="font-mono text-lg font-semibold text-bone" data-onhand>' + state.onHand[k.sku] + '</span>' +
          '<span class="mt-1 ml-auto block h-1 w-10 rounded-full bg-panel-2 sm:w-14"><span class="block h-1 rounded-full transition-[width] duration-500" data-bar></span></span></td>' +
        '<td data-status></td>' +
        '<td class="w-10 text-right"><button type="button" class="grid size-10 place-items-center rounded-[3px] text-ash transition hover:bg-panel-2 hover:text-bone aria-pressed:text-signal" data-watch="' + k.sku + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="Watch ' + escapeHtml(k.name) + '">' +
          '<svg viewBox="0 0 20 20" class="size-5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M10 2.8l2.2 4.6 5 .6-3.7 3.4 1 5-4.5-2.5-4.5 2.5 1-5L2.8 8l5-.6z"/></svg></button></td>' +
        '</tr>';
    }
    body.innerHTML = D.SKUS.map(rowHtml).join('');

    function updateRow(id, hit) {
      var row = $('[data-row="' + id + '"]', body);
      if (!row) return;
      var k = SKU_BY_ID[id];
      var st = stockStatus(state, id);
      var n = $('[data-onhand]', row);
      if (n.textContent !== String(state.onHand[id])) {
        n.textContent = String(state.onHand[id]);
        if (hit && !reduceMotion) { n.classList.remove('qty-tick'); void n.offsetWidth; n.classList.add('qty-tick'); }
      }
      D.CHANNELS.forEach(function (c) { $('[data-sold="' + c.id + '"]', row).textContent = String(state.sold[id][c.id]); });
      var bar = $('[data-bar]', row);
      bar.style.width = clamp(Math.round(state.onHand[id] / (k.reorderAt * 3) * 100), 3, 100) + '%';
      bar.className = 'block h-1 rounded-full transition-[width] duration-500 ' + (st === 'ok' ? 'bg-ok' : st === 'low' ? 'bg-low' : 'bg-signal');
      var po = has(state.pos, id) ? state.pos[id].po : null;
      var label = st === 'ok' ? 'In stock' : st === 'low' ? 'Low' : 'Out';
      $('[data-status]', row).innerHTML = '<span class="chip st-' + st + '">' + label + '</span>' +
        '<span class="mt-1 hidden font-mono text-[11px] whitespace-nowrap text-ash sm:block">' + (po ? 'PO-' + po + ' open' : 'reorder at ' + k.reorderAt) + '</span>';
      row.classList.toggle('is-low', st !== 'ok');
      row.hidden = (filter === 'low' && st === 'ok') || (filter === 'watch' && watch.indexOf(id) === -1);
    }
    function renderTotals() {
      var units = 0, low = 0;
      D.SKUS.forEach(function (k) { units += state.onHand[k.sku]; if (stockStatus(state, k.sku) !== 'ok') low += 1; });
      var set = function (sel, v) { $$(sel, root).forEach(function (el) { el.textContent = v; }); };
      set('[data-board-units]', num(units));
      set('[data-board-orders]', num(state.orders));
      set('[data-board-low]', plural(low, 'SKU'));
      set('[data-board-pos]', String(Object.keys(state.pos).length));
      D.CHANNELS.forEach(function (c) {
        var t = 0;
        D.SKUS.forEach(function (k) { t += state.sold[k.sku][c.id]; });
        set('[data-channel-total="' + c.id + '"]', num(t));
      });
      var empty = $('[data-board-empty]', root);
      if (empty) {
        var shown = $$('[data-row]', body).filter(function (r) { return !r.hidden; }).length;
        empty.hidden = shown > 0;
        empty.textContent = filter === 'watch' ? 'Star an item to add it to your watchlist.' : 'Nothing is low right now.';
      }
    }
    function renderWatchCount() {
      watchButtons.forEach(function (el) { el.textContent = String(watch.length); });
    }
    function renderAll() {
      D.SKUS.forEach(function (k) { updateRow(k.sku, false); });
      renderTotals();
      renderWatchCount();
    }

    function step(manual) {
      var events = boardTick(state);
      events.forEach(function (e) { updateRow(e.sku, true); });
      // Flash the row that just sold.
      var hitId = events.length ? events[0].sku : null;
      if (hitId && !reduceMotion) {
        var row = $('[data-row="' + hitId + '"]', body);
        if (row) { row.classList.add('is-hit'); setTimeout(function () { row.classList.remove('is-hit'); }, 700); }
      }
      feedItems = events.slice().reverse().concat(feedItems).slice(0, 8);
      renderFeed(events.length);
      renderTotals();
      var sync = $('[data-board-sync]', root);
      if (sync) sync.textContent = (0.4 + (state.step % 5) * 0.1).toFixed(1) + ' s';
      if (manual && events.length) {
        var e = events[0], k = SKU_BY_ID[e.sku];
        announce(CHANNEL_BY_ID[e.channel] ? CHANNEL_BY_ID[e.channel].name + ' order: ' + e.qty + ' ' + k.name + '. ' + state.onHand[e.sku] + ' left.' : '');
      }
    }

    // Play and pause. Reduced motion starts paused; the board also rests while scrolled away or in a hidden tab.
    var playBtn = $('[data-board-play]', root);
    function schedule() {
      clearInterval(timer);
      timer = null;
      if (playing && visible && !document.hidden) timer = setInterval(function () { step(false); }, D.BOARD.tickMs);
    }
    function setPlaying(on) {
      playing = on;
      if (playBtn) {
        $('[data-play-label]', playBtn).textContent = on ? 'Pause' : 'Play';
        $('[data-icon-pause]', playBtn).classList.toggle('hidden', !on);
        $('[data-icon-play]', playBtn).classList.toggle('hidden', on);
      }
      $$('[data-board-live]', root).forEach(function (el) { el.textContent = on ? 'Live' : 'Paused'; });
      $$('[data-live-dot]', root).forEach(function (el) { el.classList.toggle('live-dot', on); el.classList.toggle('bg-ok', on); el.classList.toggle('bg-ash', !on); });
      schedule();
    }
    if (playBtn) playBtn.addEventListener('click', function () { setPlaying(!playing); announce(playing ? 'Orders playing' : 'Orders paused'); });
    var stepBtn = $('[data-board-step]', root);
    if (stepBtn) stepBtn.addEventListener('click', function () { step(true); });
    document.addEventListener('visibilitychange', schedule);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; schedule(); }).observe(root);
    }

    // Filters: all, low stock, watching.
    $$('[data-board-filter]', root).forEach(function (btn) {
      btn.addEventListener('click', function () {
        filter = btn.getAttribute('data-board-filter');
        $$('[data-board-filter]', root).forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
        D.SKUS.forEach(function (k) { updateRow(k.sku, false); });
        renderTotals();
      });
    });

    // Watchlist stars, saved between visits.
    body.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-watch]');
      if (!btn) return;
      var id = btn.getAttribute('data-watch');
      if (!has(SKU_BY_ID, id)) return;
      var i = watch.indexOf(id);
      if (i === -1) watch.push(id); else watch.splice(i, 1);
      btn.setAttribute('aria-pressed', i === -1 ? 'true' : 'false');
      writeJSON(KEYS.watchlist, watch);
      updateRow(id, false);
      renderTotals();
      renderWatchCount();
      announce((i === -1 ? 'Watching ' : 'Stopped watching ') + SKU_BY_ID[id].name + '. ' + plural(watch.length, 'item') + ' on your watchlist.');
    });

    renderFeed(0);
    renderAll();
    setPlaying(!reduceMotion);
  }

  /* ------------------------------------------------------------------
   * 6. Reorder point calculator (product.html)
   * Reorder point = ceil(daily sales × lead time days + safety stock)
   * Suggested order = daily sales × days of cover, rounded up to whole case packs
   * ------------------------------------------------------------------ */
  function reorderMath(v) {
    var leadDemand = round1(v.daily * v.lead);
    var rop = Math.ceil(v.daily * v.lead + v.safety - 1e-9);
    var need = v.daily * v.cover;
    var cases = Math.ceil(need / v.pack - 1e-9);
    var qty = cases * v.pack;
    var safetyDays = v.daily > 0 ? round1(v.safety / v.daily) : null;
    var weeks = v.daily > 0 ? round1(qty / v.daily / 7) : null;
    return { leadDemand: leadDemand, rop: rop, need: round1(need), cases: cases, qty: qty, safetyDays: safetyDays, weeks: weeks };
  }

  function initReorder() {
    var root = $('[data-reorder]');
    if (!root) return;
    var L = D.REORDER_LIMITS;
    var inputs = {};
    Object.keys(D.REORDER_DEFAULTS).forEach(function (k) { inputs[k] = $('[name="' + k + '"]', root); });

    function read() {
      var v = {}, ok = true;
      Object.keys(inputs).forEach(function (k) {
        var el = inputs[k], raw = el.value.trim(), n = Number(raw);
        var bad = raw === '' || !isFinite(n) || n < L[k].min || n > L[k].max || (L[k].step === 1 && Math.floor(n) !== n);
        el.setAttribute('aria-invalid', bad ? 'true' : 'false');
        var err = $('[data-error-for="' + k + '"]', root);
        if (err) {
          err.hidden = !bad;
          err.textContent = bad ? 'Enter ' + (L[k].step === 1 ? 'a whole number' : 'a number') + ' from ' + num(L[k].min) + ' to ' + num(L[k].max) + '.' : '';
        }
        if (bad) ok = false; else v[k] = n;
      });
      return ok ? v : null;
    }
    function render() {
      var v = read();
      var out = $('[data-reorder-out]', root);
      out.classList.toggle('opacity-40', !v);
      if (!v) return;
      var r = reorderMath(v);
      var set = function (sel, t) { var el = $(sel, root); if (el) el.textContent = t; };
      set('[data-rop]', num(r.rop));
      set('[data-order-qty]', num(r.qty));
      set('[data-order-cases]', plural(r.cases, 'case') + ' of ' + num(v.pack));
      var why = $('[data-reorder-why]', root);
      if (v.daily === 0) {
        set('[data-rop]', num(v.safety));
        set('[data-order-qty]', '0');
        set('[data-order-cases]', 'No sales, no order');
        why.innerHTML = '<li>With no daily sales, nothing leaves the shelf, so Bincrest only holds your safety stock of <b class="font-mono text-bone">' + num(v.safety) + '</b>.</li>';
        drawChart(v, { rop: v.safety, qty: 0 });
        return;
      }
      why.innerHTML =
        '<li>While a new order is on its way, you sell <b class="font-mono text-bone">' + num(v.daily) + ' × ' + plural(v.lead, 'day') + ' = ' + num(r.leadDemand) + '</b> units.</li>' +
        '<li>Add <b class="font-mono text-bone">' + num(v.safety) + '</b> safety stock for a slow truck or a busy week: that covers about <b class="font-mono text-bone">' + plural(r.safetyDays, 'day') + '</b> of sales.</li>' +
        '<li>So reorder when you’re down to <b class="font-mono text-signal">' + num(r.rop) + '</b>' + (r.rop !== v.daily * v.lead + v.safety ? ' (rounded up)' : '') + '.</li>' +
        '<li>Each order covers <b class="font-mono text-bone">' + plural(v.cover, 'day') + '</b> of sales (' + num(r.need) + ' units), rounded up to <b class="font-mono text-bone">' + plural(r.cases, 'case') + '</b> of ' + num(v.pack) + ': order <b class="font-mono text-signal">' + num(r.qty) + '</b>, about ' + plural(r.weeks, 'week') + ' of stock.</li>';
      drawChart(v, r);
    }
    // A sawtooth of stock on hand over two order cycles, with the reorder point and safety stock lines.
    function drawChart(v, r) {
      var svg = $('[data-reorder-chart]', root);
      if (!svg) return;
      var W = 560, H = 220, padL = 44, padR = 12, padT = 14, padB = 30;
      var peak = Math.max(r.qty + v.safety, r.rop, 1);
      var top = Math.ceil(peak * 1.12);
      var y = function (q) { return padT + (H - padT - padB) * (1 - q / top); };
      var pts = [], days = 0, level = v.safety + r.qty;
      var cycleDays = v.daily > 0 ? Math.max((level - r.rop) / v.daily, 0) + v.lead : 30;
      var span = cycleDays * 2.15;
      var x = function (d) { return padL + (W - padL - padR) * (d / span); };
      var orders = [];
      if (v.daily > 0 && r.qty > 0) {
        pts.push([0, level]);
        for (var c = 0; c < 3 && days < span; c++) {
          var toRop = Math.max((level - r.rop) / v.daily, 0);
          orders.push(days + toRop);
          days += toRop + v.lead;
          level = Math.max(level - v.daily * (toRop + v.lead), 0);
          pts.push([Math.min(days, span), level + (days > span ? v.daily * (days - span) : 0)]);
          if (days >= span) break;
          level += r.qty;
          pts.push([days, level]);
        }
      } else {
        pts = [[0, r.rop], [span, r.rop]];
      }
      var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + x(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1); }).join(' ');
      var ticks = [0, Math.round(top / 2), top];
      svg.innerHTML =
        ticks.map(function (t) { return '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + y(t) + '" y2="' + y(t) + '" stroke="#2e2b27"/><text x="' + (padL - 8) + '" y="' + (y(t) + 4) + '" text-anchor="end" font-size="11" fill="#948d82" font-family="Kode Mono, monospace">' + t + '</text>'; }).join('') +
        '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + y(v.safety) + '" y2="' + y(v.safety) + '" stroke="#6fd39b" stroke-dasharray="3 4"/>' +
        '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + y(r.rop) + '" y2="' + y(r.rop) + '" stroke="#ff4d2e" stroke-dasharray="6 4"/>' +
        orders.filter(function (o) { return o <= span; }).map(function (o) { return '<line x1="' + x(o) + '" x2="' + x(o) + '" y1="' + y(r.rop) + '" y2="' + (H - padB) + '" stroke="#ff4d2e" stroke-width="1"/><circle cx="' + x(o) + '" cy="' + y(r.rop) + '" r="4" fill="#ff4d2e"/>'; }).join('') +
        '<path d="' + d + '" fill="none" stroke="#efe9df" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<text x="' + (W - padR) + '" y="' + (y(r.rop) - 6) + '" text-anchor="end" font-size="11" fill="#ff6f55" font-family="Kode Mono, monospace">reorder at ' + r.rop + '</text>' +
        '<text x="' + (W - padR) + '" y="' + (y(v.safety) + 15) + '" text-anchor="end" font-size="11" fill="#6fd39b" font-family="Kode Mono, monospace">safety ' + v.safety + '</text>' +
        '<text x="' + padL + '" y="' + (H - 8) + '" font-size="11" fill="#948d82" font-family="Kode Mono, monospace">day 0</text>' +
        '<text x="' + (W - padR) + '" y="' + (H - 8) + '" text-anchor="end" font-size="11" fill="#948d82" font-family="Kode Mono, monospace">day ' + Math.round(span) + '</text>';
    }
    Object.keys(inputs).forEach(function (k) { inputs[k].addEventListener('input', render); });
    var form = $('form', root);
    if (form) form.addEventListener('submit', function (e) { e.preventDefault(); render(); });
    var reset = $('[data-reorder-reset]', root);
    if (reset) reset.addEventListener('click', function () {
      Object.keys(inputs).forEach(function (k) { inputs[k].value = String(D.REORDER_DEFAULTS[k]); });
      render();
      announce('Calculator reset');
    });
    afterRestore(function () { resetControls('[data-reorder] input'); render(); });
    render();
  }

  /* ------------------------------------------------------------------
   * 7. Bin label maker (product.html)
   * ------------------------------------------------------------------ */
  // Bars for the label, worked out from the code's characters. Drawn for the picture: not a real symbology.
  function barsFor(code) {
    var out = [], x = 0;
    var seq = ('*' + code + '*').split('');
    seq.forEach(function (ch, i) {
      var c = ch.charCodeAt(0) + i * 7;
      for (var b = 0; b < 5; b++) {
        var w = ((c >> b) & 1) ? 2.4 : 1.2;
        if (b % 2 === 0) out.push([x, w]);
        x += w + 1.1;
      }
      x += 1.6;
    });
    return { bars: out, width: x };
  }
  function initBinLabel() {
    var root = $('[data-binlabel]');
    if (!root) return;
    var zone = $('[name="zone"]', root), aisle = $('[name="aisle"]', root), shelf = $('[name="shelf"]', root), item = $('[name="item"]', root);
    zone.innerHTML = D.BIN_ZONES.map(function (z) { return '<option value="' + z.id + '"' + (z.id === D.BIN_DEFAULT.zone ? ' selected' : '') + '>' + escapeHtml(z.name) + '</option>'; }).join('');
    item.innerHTML = D.SKUS.map(function (k) { return '<option value="' + k.sku + '"' + (k.sku === D.BIN_DEFAULT.sku ? ' selected' : '') + '>' + escapeHtml(k.name) + '</option>'; }).join('');
    function fill(sel, max, def) {
      var h = '';
      for (var i = 1; i <= max; i++) h += '<option value="' + i + '"' + (i === def ? ' selected' : '') + '>' + pad(i) + '</option>';
      sel.innerHTML = h;
    }
    fill(aisle, D.BIN_LIMITS.aisle, D.BIN_DEFAULT.aisle);
    fill(shelf, D.BIN_LIMITS.shelf, D.BIN_DEFAULT.shelf);
    shelf.innerHTML = shelf.innerHTML.replace(/>0(\d)</g, '>$1<');
    function render() {
      var z = zone.value, a = clamp(parseInt(aisle.value, 10) || 1, 1, D.BIN_LIMITS.aisle), s = clamp(parseInt(shelf.value, 10) || 1, 1, D.BIN_LIMITS.shelf);
      var k = has(SKU_BY_ID, item.value) ? SKU_BY_ID[item.value] : D.SKUS[0];
      var code = z + '-' + pad(a) + '-' + s;
      $('[data-bin-code]', root).textContent = code;
      $('[data-bin-item]', root).textContent = k.name;
      $('[data-bin-sku]', root).textContent = k.sku;
      $('[data-bin-art]', root).innerHTML = has(D.ART, k.art) ? D.ART[k.art] : '';
      var zoneName = '';
      D.BIN_ZONES.forEach(function (zz) { if (zz.id === z) zoneName = zz.name.split('·')[1].trim(); });
      $('[data-bin-where]', root).textContent = zoneName + ', aisle ' + a + ', shelf ' + s;
      var b = barsFor(code), svg = $('[data-bin-bars]', root);
      svg.setAttribute('viewBox', '0 0 ' + b.width.toFixed(1) + ' 30');
      svg.innerHTML = b.bars.map(function (p) { return '<rect x="' + p[0].toFixed(1) + '" y="0" width="' + p[1] + '" height="30" fill="#1c1a17"/>'; }).join('');
    }
    [zone, aisle, shelf, item].forEach(function (el) { el.addEventListener('change', render); });
    afterRestore(function () {
      zone.value = D.BIN_DEFAULT.zone; aisle.value = String(D.BIN_DEFAULT.aisle); shelf.value = String(D.BIN_DEFAULT.shelf); item.value = D.BIN_DEFAULT.sku;
      render();
    });
    render();
  }

  /* ------------------------------------------------------------------
   * 8. Pricing: billing switch and plan estimator (pricing.html)
   * ------------------------------------------------------------------ */
  var PLAN_BY_ID = {};
  D.PLANS.forEach(function (p) { PLAN_BY_ID[p.id] = p; });
  function planPrice(plan, billing) {
    if (plan.monthly === null) return null;
    return billing === 'annual' ? Math.round(plan.monthly * (1 - D.ANNUAL_DISCOUNT) * 100) / 100 : plan.monthly;
  }
  function fits(plan, need) {
    if (plan.monthly === null) return true;
    return need.skus <= plan.skus && need.locations <= plan.locations && (plan.channels === null || need.channels <= plan.channels);
  }
  // The first plan that covers every number, and the reason the plan before it didn't.
  function recommend(need) {
    var prev = null;
    for (var i = 0; i < D.PLANS.length; i++) {
      var p = D.PLANS[i];
      if (fits(p, need)) {
        var reason = '';
        if (prev) {
          if (need.skus > prev.skus) reason = prev.name + ' tops out at ' + num(prev.skus) + ' SKUs.';
          else if (need.locations > prev.locations) reason = prev.name + ' covers ' + plural(prev.locations, 'location') + '.';
          else reason = prev.name + ' connects ' + plural(prev.channels, 'sales channel') + '.';
        }
        return { plan: p, reason: reason };
      }
      prev = p;
    }
    return { plan: D.PLANS[D.PLANS.length - 1], reason: '' };
  }
  function loadPricing() {
    var v = { billing: D.DEFAULT_PRICING.billing, skus: D.DEFAULT_PRICING.skus, locations: D.DEFAULT_PRICING.locations, channels: D.DEFAULT_PRICING.channels };
    var L = D.ESTIMATE_LIMITS;
    var saved = readJSON(KEYS.pricing);
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
      if (saved.billing === 'monthly' || saved.billing === 'annual') v.billing = saved.billing;
      ['skus', 'locations', 'channels'].forEach(function (k) {
        var n = saved[k];
        if (typeof n === 'number' && Math.floor(n) === n && n >= L[k].min && n <= L[k].max) v[k] = n;
      });
    }
    // URL parameters override what was saved, so an estimate can be shared.
    var b = params.get('billing');
    if (b === 'monthly' || b === 'annual') v.billing = b;
    ['skus', 'locations', 'channels'].forEach(function (k) {
      var n = intParam(k, L[k].min, L[k].max);
      if (n !== null) v[k] = n;
    });
    return v;
  }

  function initPricing() {
    var root = $('[data-pricing]');
    if (!root) return;
    var L = D.ESTIMATE_LIMITS;
    var state = loadPricing();
    var fields = { skus: $('#est-skus'), locations: $('#est-locations'), channels: $('#est-channels') };

    function syncFields() { Object.keys(fields).forEach(function (k) { fields[k].value = String(state[k]); }); }
    function readFields() {
      var ok = true;
      Object.keys(fields).forEach(function (k) {
        var raw = fields[k].value.trim().replace(/,/g, ''), n = Number(raw);
        var bad = raw === '' || !/^\d+$/.test(raw) || n < L[k].min || n > L[k].max;
        fields[k].setAttribute('aria-invalid', bad ? 'true' : 'false');
        var err = $('[data-error-for="' + k + '"]');
        if (err) { err.hidden = !bad; err.textContent = bad ? 'Enter a whole number from ' + num(L[k].min) + ' to ' + num(L[k].max) + '.' : ''; }
        if (bad) ok = false; else state[k] = n;
      });
      return ok;
    }

    function render(save) {
      // Billing switch
      $$('[data-billing]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-billing') === state.billing ? 'true' : 'false'); });
      D.PLANS.forEach(function (p) {
        var price = planPrice(p, state.billing);
        $$('[data-plan-price="' + p.id + '"]').forEach(function (el) { el.textContent = price === null ? 'Custom' : money(price); });
        $$('[data-plan-note="' + p.id + '"]').forEach(function (el) {
          el.textContent = price === null ? 'Priced for your locations and volume'
            : state.billing === 'annual' ? 'a month, ' + money(price * 12) + ' billed yearly' : 'a month, billed monthly';
        });
      });
      var rec = recommend(state);
      var p = rec.plan, price = planPrice(p, state.billing);
      $$('[data-plan-card]').forEach(function (card) {
        var match = card.getAttribute('data-plan-card') === p.id;
        card.classList.toggle('ticks', match);
        card.classList.toggle('border-signal-line', match);
        var badge = $('[data-fit-badge]', card);
        if (badge) badge.hidden = !match;
      });
      var set = function (sel, t) { $$(sel).forEach(function (el) { el.textContent = t; }); };
      set('[data-est-plan]', p.name);
      if (price === null) {
        set('[data-est-price]', 'Custom');
        set('[data-est-per]', '');
        set('[data-est-yearly]', 'We’ll quote for your locations, SKUs and channels.');
        set('[data-est-saving]', '');
      } else {
        set('[data-est-price]', money(price));
        set('[data-est-per]', 'a month');
        set('[data-est-yearly]', state.billing === 'annual' ? money(price * 12) + ' billed yearly' : money(price * 12) + ' a year, billed monthly');
        set('[data-est-saving]', state.billing === 'annual'
          ? 'Yearly billing saves ' + money((p.monthly - price) * 12) + ' a year.'
          : 'Switch to yearly billing and save ' + money(p.monthly * D.ANNUAL_DISCOUNT * 12) + ' a year.');
      }
      var why = p.monthly === null
        ? 'More than ' + num(D.PLANS[2].skus) + ' SKUs, ' + plural(D.PLANS[2].locations, 'location') + ' or a warehouse of your own: let’s talk.'
        : p.name + ' covers up to ' + num(p.skus) + ' SKUs, ' + plural(p.locations, 'location') + ' and ' + (p.channels === null ? 'every sales channel' : plural(p.channels, 'sales channel')) + '.';
      set('[data-est-why]', why + (rec.reason ? ' ' + rec.reason : ''));
      // Headroom bars
      ['skus', 'locations', 'channels'].forEach(function (k) {
        var row = $('[data-use="' + k + '"]');
        if (!row) return;
        var cap = p[k];
        var unit = k === 'skus' ? 'SKU' : k === 'locations' ? 'location' : 'channel';
        $('[data-use-text]', row).textContent = cap === null ? plural(state[k], unit) + ', no limit' : num(state[k]) + ' of ' + plural(cap, unit);
        var pct = cap === null ? 12 : clamp(state[k] / cap * 100, 2, 100);
        $('[data-use-bar]', row).style.width = pct.toFixed(1) + '%';
      });
      var link = $('[data-est-demo]');
      if (link) link.setAttribute('href', 'demo.html?plan=' + p.id + '&skus=' + state.skus);
      if (save) {
        writeJSON(KEYS.pricing, { billing: state.billing, skus: state.skus, locations: state.locations, channels: state.channels });
        setParams({ billing: state.billing === D.DEFAULT_PRICING.billing ? null : state.billing });
      }
    }

    $$('[data-billing]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.billing = b.getAttribute('data-billing') === 'monthly' ? 'monthly' : 'annual';
        render(true);
        announce(state.billing === 'annual' ? 'Showing yearly billing prices' : 'Showing monthly billing prices');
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
        state[k] = clamp(state[k] + delta, L[k].min, L[k].max);
        syncFields();
        readFields();
        render(true);
        announce(fields[k].labels && fields[k].labels[0] ? fields[k].labels[0].textContent.trim() + ': ' + num(state[k]) + '. Recommended plan: ' + recommend(state).plan.name : '');
      });
    });
    afterRestore(function () { syncFields(); readFields(); render(false); });
    syncFields();
    render(false);
  }

  /* ------------------------------------------------------------------
   * 9. Customer stories (customers.html)
   * ------------------------------------------------------------------ */
  function metricValue(m, v) {
    if (m.unit === '%') return num(v) + '%';
    if (m.unit === '$k') return '$' + num(v) + 'k';
    return num(v);
  }
  function caseHtml(c) {
    var metrics = c.metrics.map(function (m) {
      var max = Math.max(m.before, m.after) || 1;
      return '<div class="grid gap-1.5"><p class="text-sm text-dust">' + escapeHtml(m.label) + '</p>' +
        '<div class="grid grid-cols-[4.2rem_1fr_4.5rem] items-center gap-2 text-xs"><span class="font-mono text-ash">Before</span><span class="h-2 rounded-[2px] bg-panel-2"><span class="block h-2 rounded-[2px] bg-line-strong" style="width:' + (m.before / max * 100).toFixed(1) + '%"></span></span><span class="text-right font-mono text-dust">' + metricValue(m, m.before) + '</span></div>' +
        '<div class="grid grid-cols-[4.2rem_1fr_4.5rem] items-center gap-2 text-xs"><span class="font-mono text-ash">Bincrest</span><span class="h-2 rounded-[2px] bg-panel-2"><span class="block h-2 rounded-[2px] bg-signal" style="width:' + Math.max(m.after / max * 100, 1.5).toFixed(1) + '%"></span></span><span class="text-right font-mono font-semibold text-bone">' + metricValue(m, m.after) + '</span></div></div>';
    }).join('');
    return '<li class="panel flex flex-col overflow-hidden" data-case="' + c.id + '">' +
      '<div class="flex items-start gap-4 border-b border-line p-5">' +
        '<span class="grid size-16 shrink-0 place-items-center rounded-[3px] border border-line bg-ink">' + artSvg(c.art, 'size-12') + '</span>' +
        '<div class="min-w-0"><h3 class="text-xl leading-tight font-bold">' + escapeHtml(c.shop) + '</h3>' +
        '<p class="mt-1 text-sm text-dust">' + escapeHtml(c.town) + ' · ' + escapeHtml(D.SHOP_TYPES[c.type]) + '</p>' +
        '<p class="mt-2 flex flex-wrap gap-1.5"><span class="tag">' + num(c.skus) + ' SKUs</span><span class="tag">' + plural(c.channels.length, 'channel') + '</span></p></div></div>' +
      '<div class="grid flex-1 gap-5 p-5">' +
        '<p class="text-dust">' + escapeHtml(c.summary) + '</p>' +
        '<blockquote class="border-l-2 border-signal pl-4"><p class="text-lg leading-snug text-bone">“' + escapeHtml(c.quote) + '”</p>' +
        '<footer class="mt-2 text-sm text-ash">' + escapeHtml(c.owner) + ', ' + escapeHtml(c.role) + '</footer></blockquote>' +
        '<div class="grid gap-4 sm:grid-cols-2">' + metrics + '</div>' +
      '</div>' +
      '<p class="border-t border-line px-5 py-3 font-mono text-xs text-ash">' + c.channels.map(escapeHtml).join(' · ') + ' — ' + escapeHtml(c.since) + '</p></li>';
  }
  function initCustomers() {
    var list = $('[data-case-list]');
    if (!list) return;
    var type = params.get('type');
    if (!has(D.SHOP_TYPES, type)) type = 'all';
    function render(focus) {
      var shown = D.CASES.filter(function (c) { return type === 'all' || c.type === type; });
      list.innerHTML = shown.map(caseHtml).join('');
      $$('[data-type-filter]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-type-filter') === type ? 'true' : 'false'); });
      var label = type === 'all' ? 'All ' + plural(shown.length, 'story', 'stories') : plural(shown.length, 'story', 'stories') + ' from ' + D.SHOP_TYPES[type].toLowerCase().replace(/^tea and coffee$/, 'tea and coffee merchants').replace(/^outdoor$/, 'outdoor stores').replace(/^apparel$/, 'apparel brands');
      $$('[data-case-count]').forEach(function (el) { el.textContent = label; });
      if (focus) announce(label);
    }
    // Counts on each filter button
    $$('[data-type-filter]').forEach(function (b) {
      var t = b.getAttribute('data-type-filter');
      var n = t === 'all' ? D.CASES.length : D.CASES.filter(function (c) { return c.type === t; }).length;
      var c = $('.count', b);
      if (c) c.textContent = String(n);
      b.addEventListener('click', function () {
        type = has(D.SHOP_TYPES, t) ? t : 'all';
        setParams({ type: type === 'all' ? null : type });
        render(true);
      });
    });
    render(false);
  }

  /* ------------------------------------------------------------------
   * 10. Integrations directory (integrations.html)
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

    function matches(it) {
      if (cat !== 'all' && it.category !== cat) return false;
      if (!q.trim()) return true;
      var hay = (it.name + ' ' + it.blurb + ' ' + D.INT_CATEGORIES[it.category] + ' ' + it.syncs.join(' ')).toLowerCase();
      return q.toLowerCase().trim().split(/\s+/).every(function (w) { return hay.indexOf(w) !== -1; });
    }
    function tile(it, cls) {
      return '<span class="grid ' + cls + ' shrink-0 place-items-center rounded-[3px]" style="background:' + it.bg + '"><svg viewBox="0 0 40 40" class="size-[70%]" aria-hidden="true">' + it.mark + '</svg></span>';
    }
    function render() {
      var shown = D.INTEGRATIONS.filter(matches);
      list.innerHTML = shown.map(function (it) {
        return '<li><button type="button" class="panel group flex h-full w-full flex-col gap-4 p-5 text-left transition hover:border-line-strong" data-int="' + it.id + '" aria-haspopup="dialog">' +
          '<span class="flex items-center gap-3">' + tile(it, 'size-11') +
          '<span class="min-w-0"><span class="block font-display text-lg font-bold text-bone">' + escapeHtml(it.name) + '</span>' +
          '<span class="block text-sm text-ash">' + escapeHtml(D.INT_CATEGORIES[it.category]) + '</span></span></span>' +
          '<span class="text-[15px] text-dust">' + escapeHtml(it.blurb) + '</span>' +
          '<span class="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 font-mono text-xs text-ash"><span>' + escapeHtml(it.direction) + ' · ' + escapeHtml(it.setup) + '</span><span class="font-sans text-sm font-semibold text-bone group-hover:text-signal-strong">Details <span aria-hidden="true">→</span></span></span>' +
          '</button></li>';
      }).join('');
      var empty = $('[data-int-empty]');
      if (empty) empty.hidden = shown.length > 0;
      $$('[data-int-count]').forEach(function (el) {
        el.textContent = plural(shown.length, 'integration') + (cat === 'all' ? '' : ' in ' + D.INT_CATEGORIES[cat]) + (q.trim() ? ' matching “' + q.trim() + '”' : '');
      });
      $$('[data-int-cat]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-int-cat') === cat ? 'true' : 'false'); });
    }
    // Category buttons with counts
    var bar = $('[data-int-cats]');
    if (bar) {
      bar.innerHTML = ['all'].concat(Object.keys(D.INT_CATEGORIES)).map(function (k) {
        var n = k === 'all' ? D.INTEGRATIONS.length : D.INTEGRATIONS.filter(function (it) { return it.category === k; }).length;
        return '<button type="button" class="filter-btn" data-int-cat="' + k + '" aria-pressed="false">' + (k === 'all' ? 'All' : escapeHtml(D.INT_CATEGORIES[k])) + ' <span class="count">' + n + '</span></button>';
      }).join('');
      bar.addEventListener('click', function (e) {
        var b = e.target.closest('[data-int-cat]');
        if (!b) return;
        var k = b.getAttribute('data-int-cat');
        cat = has(D.INT_CATEGORIES, k) ? k : 'all';
        setParams({ category: cat === 'all' ? null : cat });
        render();
        announce($('[data-int-count]').textContent);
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
    var clear = $('[data-int-clear]');
    if (clear) clear.addEventListener('click', function () {
      q = ''; cat = 'all'; search.value = '';
      setParams({ q: null, category: null });
      render();
      search.focus();
    });
    // Detail dialog
    list.addEventListener('click', function (e) {
      var b = e.target.closest('[data-int]');
      if (!b || !dialog) return;
      var it = null;
      D.INTEGRATIONS.forEach(function (x) { if (x.id === b.getAttribute('data-int')) it = x; });
      if (!it) return;
      lastOpener = b;
      $('[data-dlg-tile]', dialog).innerHTML = tile(it, 'size-14');
      $('#int-dialog-title').textContent = it.name;
      $('[data-dlg-cat]', dialog).textContent = D.INT_CATEGORIES[it.category];
      $('[data-dlg-blurb]', dialog).textContent = it.blurb;
      $('[data-dlg-direction]', dialog).textContent = it.direction;
      $('[data-dlg-setup]', dialog).textContent = it.setup;
      $('[data-dlg-syncs]', dialog).innerHTML = it.syncs.map(function (s) { return '<li class="flex gap-2"><span class="mt-2 size-1.5 shrink-0 bg-signal" aria-hidden="true"></span>' + escapeHtml(s) + '</li>'; }).join('');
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
   * 11. Product updates (updates.html)
   * ------------------------------------------------------------------ */
  function initUpdates() {
    var list = $('[data-updates-list]');
    if (!list) return;
    var tag = params.get('tag');
    if (!has(D.UPDATE_TAGS, tag)) tag = 'all';
    var tagClass = { new: 'bg-signal text-tag-ink', improved: 'bg-tag text-tag-ink', fixed: 'st-muted' };
    function render() {
      var shown = D.UPDATES.filter(function (u) { return tag === 'all' || u.tag === tag; });
      var html = '', month = '';
      shown.forEach(function (u) {
        var day = parseIso(u.date);
        var p = ymdOf(day);
        var m = MONTHS[p.m - 1] + ' ' + p.y;
        if (m !== month) {
          if (month) html += '</ol></li>';
          html += '<li class="grid gap-4 md:grid-cols-[11rem_1fr] md:gap-8"><h2 class="font-mono text-sm font-medium tracking-wide text-ash uppercase md:sticky md:top-24 md:self-start md:pt-6">' + m + '</h2><ol class="grid gap-4">';
          month = m;
        }
        html += '<li class="panel p-5 sm:p-6" id="update-' + u.date + '">' +
          '<p class="flex flex-wrap items-center gap-3"><span class="chip ' + tagClass[u.tag] + '">' + D.UPDATE_TAGS[u.tag] + '</span><time class="font-mono text-sm text-ash" datetime="' + u.date + '">' + shortDate(day) + '</time></p>' +
          '<h3 class="mt-3 text-xl font-bold">' + escapeHtml(u.title) + '</h3>' +
          '<p class="mt-2 text-dust">' + escapeHtml(u.body) + '</p>' +
          (u.items.length ? '<ul class="mt-3 grid gap-1.5 text-[15px] text-dust">' + u.items.map(function (i) { return '<li class="flex gap-2"><span class="mt-2.5 h-px w-3 shrink-0 bg-signal" aria-hidden="true"></span>' + escapeHtml(i) + '</li>'; }).join('') + '</ul>' : '') +
          '</li>';
      });
      if (month) html += '</ol></li>';
      list.innerHTML = html;
      $$('[data-update-tag]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-update-tag') === tag ? 'true' : 'false'); });
      $$('[data-update-count]').forEach(function (el) { el.textContent = plural(shown.length, 'update'); });
    }
    $$('[data-update-tag]').forEach(function (b) {
      var t = b.getAttribute('data-update-tag');
      var c = $('.count', b);
      if (c) c.textContent = String(t === 'all' ? D.UPDATES.length : D.UPDATES.filter(function (u) { return u.tag === t; }).length);
      b.addEventListener('click', function () {
        tag = has(D.UPDATE_TAGS, t) ? t : 'all';
        setParams({ tag: tag === 'all' ? null : tag });
        render();
        announce('Showing ' + $('[data-update-count]').textContent);
      });
    });
    render();
  }

  /* ------------------------------------------------------------------
   * 12. Support hours note (company.html, demo.html)
   * ------------------------------------------------------------------ */
  function initSupportStatus() {
    var els = $$('[data-support-status]');
    if (!els.length) return;
    var open = hm(D.COMPANY.supportHours.open), close = hm(D.COMPANY.supportHours.close);
    var isOpen = isBusinessDay(TODAY) && NOW_MIN >= open && NOW_MIN < close;
    var text;
    if (isOpen) text = 'Support is open now, until ' + clock12(close) + ' Central.';
    else {
      var next = isBusinessDay(TODAY) && NOW_MIN < open ? TODAY : businessDaysAfter(TODAY, 1)[0];
      var when = next === TODAY ? 'today' : next === TODAY + 1 ? 'tomorrow' : WEEKDAYS[weekdayOf(next)];
      text = 'Support opens ' + when + ' at ' + clock12(open) + ' Central.';
    }
    els.forEach(function (el) {
      el.textContent = text;
      var dot = el.previousElementSibling;
      if (dot && dot.hasAttribute('data-support-dot')) { dot.classList.toggle('bg-ok', isOpen); dot.classList.toggle('bg-low', !isOpen); }
    });
  }

  /* ------------------------------------------------------------------
   * 13. Form helper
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
      var target = f && f.length !== undefined && !f.tagName ? f[0] : f;
      if (err) { err.textContent = msg; err.hidden = !msg; }
      if (f && f.length !== undefined && !f.tagName) {
        Array.prototype.forEach.call(f, function (x) { if (msg) x.setAttribute('aria-invalid', 'true'); else x.removeAttribute('aria-invalid'); });
      } else if (target) {
        target.setAttribute('aria-invalid', msg ? 'true' : 'false');
      }
    }
    function check(name) {
      var f = fieldOf(name);
      var value = f && f.value !== undefined ? String(f.value).trim() : '';
      var msg = checks[name](value, form);
      setError(name, msg);
      return msg;
    }
    Object.keys(checks).forEach(function (name) {
      var f = fieldOf(name);
      if (!f) return;
      var els = f.length !== undefined && !f.tagName ? Array.prototype.slice.call(f) : [f];
      els.forEach(function (el) {
        // Clear an error as soon as the value is fixed (while typing), so nothing moves when focus leaves the field.
        el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') === 'true' && !checks[name](String(el.value).trim(), form)) setError(name, ''); });
        el.addEventListener('blur', function () { if (el.value && el.getAttribute('aria-invalid') !== 'true') check(name); });
        el.addEventListener('change', function () { if (el.getAttribute('aria-invalid') === 'true' || el.type === 'checkbox') check(name); });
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
        var el = f && f.length !== undefined && !f.tagName ? f[0] : f;
        if (el && el.focus) el.focus(); else { var err = errorEl(first); if (err) err.scrollIntoView({ block: 'center' }); }
        announce('Please check the highlighted fields.');
        return;
      }
      onSuccess(form);
    });
  }
  function required(label) { return function (v) { return v ? '' : 'Enter ' + label + '.'; }; }
  function emailCheck(v) {
    if (!v) return 'Enter your email address.';
    return EMAIL_RE.test(v) ? '' : 'Enter an email address like name@yourshop.example.';
  }

  function initSubscribe() {
    var form = $('[data-subscribe-form]');
    if (!form) return;
    setupForm(form, { email: emailCheck }, function () {
      var ok = $('[data-subscribe-success]');
      form.hidden = true;
      if (ok) { ok.hidden = false; ok.focus(); }
    });
  }

  /* ------------------------------------------------------------------
   * 14. Book a demo: slot picker and form (demo.html)
   * Slots are DEMO_TIMES (Central) on the next DEMO_DAYS business days after today: never today, never a
   * weekend, a US federal holiday or a CLOSED_DAYS date. Some slots show as taken, by a fixed pattern per date.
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

  function initDemo() {
    var form = $('[data-demo-form]');
    if (!form) return;
    var days = demoDays();
    var dayBar = $('[data-demo-days]', form), timeBar = $('[data-demo-times]', form);
    var slotInput = form.elements.slot;
    var chosenDay = days[0].day, chosenTime = '';

    var bandSel = form.elements.skuBand;

    // From the pricing estimator: ?plan=&skus=
    var fromSkus = intParam('skus', 1, D.ESTIMATE_LIMITS.skus.max);
    if (fromSkus !== null) {
      var band = fromSkus < 500 ? 'u500' : fromSkus <= 2000 ? '500-2k' : fromSkus <= 10000 ? '2k-10k' : '10k-plus';
      bandSel.value = band;
    }
    Array.prototype.forEach.call(bandSel.options, function (o) { o.defaultSelected = o.value === bandSel.value; });
    var planParam = params.get('plan');
    var planNote = $('[data-demo-plan]');
    if (planNote && has(PLAN_BY_ID, planParam)) {
      planNote.hidden = false;
      $('[data-demo-plan-name]', planNote).textContent = PLAN_BY_ID[planParam].name;
      form.elements.plan.value = planParam;
    }

    function renderDays() {
      dayBar.innerHTML = days.map(function (d) {
        var p = ymdOf(d.day), open = d.slots.filter(function (s) { return !s.taken; }).length;
        return '<button type="button" class="day-btn" data-day="' + d.day + '" aria-pressed="' + (d.day === chosenDay ? 'true' : 'false') + '">' +
          '<span class="font-mono text-[11px] tracking-wide uppercase opacity-80">' + WEEKDAYS[weekdayOf(d.day)].slice(0, 3) + '</span>' +
          '<span class="font-display text-[15px] leading-none font-bold sm:text-lg">' + MONTHS[p.m - 1].slice(0, 3) + ' ' + p.d + '</span><span class="sr-only">, ' + plural(open, 'open time') + '</span></button>';
      }).join('');
    }
    function renderTimes() {
      var d = null;
      days.forEach(function (x) { if (x.day === chosenDay) d = x; });
      var date = function (t) { var p = ymdOf(d.day), m = hm(t); return zonedToDate(p.y, p.m, p.d, Math.floor(m / 60), m % 60, ZONE); };
      timeBar.innerHTML = d.slots.map(function (s) {
        var when = clock12(hm(s.time));
        return '<button type="button" class="slot" data-time="' + s.time + '"' + (s.taken ? ' disabled aria-label="' + when + ', taken"' : ' aria-pressed="' + (s.time === chosenTime ? 'true' : 'false') + '"') + '>' + when + '</button>';
      }).join('');
      var note = $('[data-zone-note]', form);
      if (note) {
        var sample = date(d.slots[0].time);
        var central = zoneAbbr(sample, ZONE) || 'Central';
        var visitorAbbr = zoneAbbr(sample, VISITOR_ZONE);
        note.textContent = 'Times are Central (' + central + '), ' + D.DEMO_LENGTH_MIN + ' minutes on video.' +
          (visitorAbbr && visitorAbbr !== central ? ' ' + clock12(hm(d.slots[0].time)) + ' Central is ' + timeIn(sample, VISITOR_ZONE).replace(/^\w+ /, '').replace(' AM', ' a.m.').replace(' PM', ' p.m.') + ' your time (' + visitorAbbr + ').' : '');
      }
    }
    function renderChoice() {
      var out = $('[data-slot-summary]', form);
      slotInput.value = chosenTime ? isoOf(chosenDay) + 'T' + chosenTime : '';
      if (out) out.textContent = chosenTime ? longDate(chosenDay) + ' at ' + clock12(hm(chosenTime)) + ' Central' : 'No time picked yet';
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
      announce('Picked ' + longDate(chosenDay) + ' at ' + clock12(hm(chosenTime)) + ' Central');
    });

    // Message counter
    var msg = form.elements.message, counter = $('[data-msg-count]', form);
    function count() { if (counter) counter.textContent = msg.value.length + ' / ' + msg.maxLength; }
    msg.addEventListener('input', count);

    setupForm(form, {
      firstName: required('your first name'),
      lastName: required('your last name'),
      email: emailCheck,
      shop: required('your shop’s name'),
      shopType: function (v) { return v ? '' : 'Choose what kind of shop you run.'; },
      skuBand: function (v) { return v ? '' : 'Choose roughly how many SKUs you carry.'; },
      channels: function () { return $$('[name="channels"]:checked', form).length ? '' : 'Pick at least one place you sell.'; },
      slot: function () { return slotInput.value ? '' : 'Pick a day and a time for the demo.'; }
    }, function () {
      var first = form.elements.firstName.value.trim();
      var ref = refCode('BC');
      var ok = $('[data-demo-success]');
      $('[data-ok-name]', ok).textContent = first;
      $('[data-ok-when]', ok).textContent = longDate(chosenDay) + ' at ' + clock12(hm(chosenTime)) + ' Central';
      $('[data-ok-ref]', ok).textContent = ref;
      $('[data-ok-email]', ok).textContent = form.elements.email.value.trim();
      var picked = $$('[name="channels"]:checked', form).map(function (c) { return c.value; });
      $('[data-ok-channels]', ok).textContent = picked.join(', ');
      form.hidden = true;
      ok.hidden = false;
      ok.focus();
      window.scrollTo({ top: Math.max(0, ok.getBoundingClientRect().top + window.scrollY - 100), behavior: reduceMotion ? 'auto' : 'smooth' });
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
      resetControls('[data-demo-form] input:not([type="hidden"]), [data-demo-form] textarea');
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
    initReveal();
    initAccordions();
    initDates();
    initBoard();
    initReorder();
    initBinLabel();
    initPricing();
    initCustomers();
    initIntegrations();
    initUpdates();
    initSubscribe();
    initSupportStatus();
    initDemo();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
