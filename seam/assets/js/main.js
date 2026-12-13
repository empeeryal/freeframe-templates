/* Hemlowe — site script for the Seam template
 * Vanilla JavaScript, no dependencies. The store's data (products, looks, hours, shipping) is in
 * assets/js/data.js, loaded first. Sections:
 *  1. Helpers and saved data (safeStorage)
 *  2. Shop clock: Pacific time, hours, holidays, the current collection
 *  3. Artwork: garments, fabric swatches, lookbook figures, portraits (SVG drawn from the data)
 *  4. Bag and saved pieces
 *  5. Header, menu, drawers, toast, reveal
 *  6. Product cards
 *  7. Home              11. Checkout
 *  8. Shop              12. Lookbook, about
 *  9. Product page      13. Visit and fittings
 * 10. Bag page          14. Help, forms and boot
 */
document.documentElement.classList.add('js');

(function () {
  'use strict';

  const D = window.HEMLOWE;
  if (!D) return;
  const { SHOP, TIMEZONE, LOCALE, CURRENCY, HOURS, DECEMBER_MONDAYS, CLOSED_DAYS, SHORT_DAYS, EXTRA_CLOSURES, MENDING, FITTINGS,
    FREE_SHIPPING, SHIPPING, PROMO, TAX, MAX_QTY, SEASONS, CATEGORIES, COLORS, FABRICS, SIZES, ONE_SIZE, SIZE_CHART,
    PRODUCTS, LOOKS, TEAM } = D;

  /* After Back or a reload the browser may put values it remembers into fields, selects and checkboxes once this
     script has run, without telling it. afterRestore(fix) runs `fix` when the page was loaded afresh (not when the
     browser brings it back whole from its back/forward cache). */
  function afterRestore(fix) {
    window.addEventListener('pageshow', function (e) { if (!e.persisted) fix(); });
  }

  /* While the pointer is down on a submit button, a field of that form losing focus does not show its message yet: the
     message would push the button down before the click finishes, and the click would miss it. Submitting checks every
     field anyway. (Capture phase, so it runs before the page's own blur and change handlers.) */
  (function () {
    let pressedForm = null;
    document.addEventListener('pointerdown', function (e) {
      const b = e.target.closest && e.target.closest('button, input[type="submit"]');
      pressedForm = b && b.form && b.type === 'submit' ? b.form : null;
    }, true);
    ['pointerup', 'pointercancel', 'dragend'].forEach(function (type) {
      document.addEventListener(type, function () { pressedForm = null; }, true);
    });
    ['blur', 'focusout', 'change'].forEach(function (type) {
      document.addEventListener(type, function (e) {
        const t = e.target;
        if (!pressedForm || t.form !== pressedForm) return;
        if (type !== 'change' || t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && !/^(checkbox|radio|range|file|color)$/.test(t.type))) e.stopImmediatePropagation();
      }, true);
    });
  })();

  /* ------------------------------------------------------------------
   * 1. Helpers and saved data
   * ------------------------------------------------------------------ */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));
  // Own-key lookup, so ?id=constructor or a stored "__proto__" can never match an inherited property.
  const has = (obj, key) => typeof key === 'string' && Object.prototype.hasOwnProperty.call(obj, key);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const round2 = (n) => Math.round(n * 100) / 100;
  const money = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: CURRENCY });
  // $148, but $12.89 when there are cents.
  function price(n) {
    return Number.isInteger(round2(n)) ? money.format(n).replace(/\.00$/, '') : money.format(n);
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function listText(items) {
    if (items.length < 2) return items.join('');
    return items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1];
  }
  function urlParams() {
    const out = new URLSearchParams();
    new URLSearchParams(location.search).forEach((v, k) => out.append(k.toLowerCase(), v));
    return out;
  }
  function cleanText(value, max) {
    return typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) : '';
  }

  const PRODUCT_BY_ID = PRODUCTS.reduce((m, p) => { m[p.id] = p; return m; }, Object.create(null));
  const findProduct = (id) => (has(PRODUCT_BY_ID, id) ? PRODUCT_BY_ID[id] : null);
  const sizesOf = (p) => (has(p.stock, ONE_SIZE) ? [ONE_SIZE] : SIZES);
  const stockOf = (p, size) => (has(p.stock, size) ? Math.max(0, p.stock[size] | 0) : 0);
  const inStockSizes = (p) => sizesOf(p).filter((s) => stockOf(p, s) > 0);
  const colorOf = (p, color) => (p.colors.indexOf(color) !== -1 ? color : p.colors[0]);
  const productUrl = (p, color) => 'product.html?id=' + encodeURIComponent(p.id) + (color && color !== p.colors[0] ? '&color=' + encodeURIComponent(color) : '');

  // localStorage, or an in-memory stand-in when the browser blocks it (a sandboxed iframe, strict
  // privacy settings): the bag and saved list then last for this page view instead of doing nothing.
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
  const KEYS = { bag: 'hemlowe-bag', saved: 'hemlowe-saved', checkout: 'hemlowe-checkout', lastOrder: 'hemlowe-last-order' };
  function read(key) {
    try { return JSON.parse(safeStorage.getItem(key)); } catch (e) { return null; }
  }
  function write(key, value) {
    try {
      if (value === null) safeStorage.removeItem(key);
      else safeStorage.setItem(key, JSON.stringify(value));
    } catch (e) { /* the page keeps working without it */ }
  }

  /* ------------------------------------------------------------------
   * 2. Shop clock. Dates are 'YYYY-MM-DD' strings in TIMEZONE.
   *    Add ?now=2026-12-13T10:15 to any page to preview another time
   *    (shop time); the preview clock keeps ticking from there.
   * ------------------------------------------------------------------ */
  const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const pad = (n) => String(n).padStart(2, '0');
  const toMins = (t) => { const p = t.split(':'); return +p[0] * 60 + +p[1]; };
  const isIsoDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s + 'T12:00:00Z')) && new Date(s + 'T12:00:00Z').toISOString().slice(0, 10) === s;
  const dayOf = (iso) => new Date(iso + 'T12:00:00Z').getUTCDay();
  function addDays(iso, n) {
    const d = new Date(iso + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  // 1140 → "7pm", 690 → "11:30am", 720 → "noon"
  function clock(mins) {
    const h = Math.floor(mins / 60) % 24, m = mins % 60;
    if (h === 12 && m === 0) return 'noon';
    return (h % 12 || 12) + (m ? ':' + pad(m) : '') + (h < 12 ? 'am' : 'pm');
  }
  const LOADED_AT = Date.now();
  const PREVIEW = (function () {
    const v = urlParams().get('now');
    if (!v || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) || !isIsoDate(v.slice(0, 10))) return null;
    const h = +v.slice(11, 13), m = +v.slice(14, 16);
    return h < 24 && m < 60 ? Date.parse(v + ':00Z') : null;
  })();
  // { date: 'YYYY-MM-DD', day: 0-6, mins: minutes since midnight, year, month: 1-12 }
  function shopNow() {
    let y, mo, d, h, mi;
    if (PREVIEW !== null) {
      const t = new Date(PREVIEW + (Date.now() - LOADED_AT));
      y = t.getUTCFullYear(); mo = t.getUTCMonth() + 1; d = t.getUTCDate(); h = t.getUTCHours(); mi = t.getUTCMinutes();
    } else {
      const parts = {};
      new Intl.DateTimeFormat(LOCALE, { timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
        .formatToParts(new Date()).forEach((p) => { parts[p.type] = p.value; });
      y = +parts.year; mo = +parts.month; d = +parts.day; h = +parts.hour % 24; mi = +parts.minute;
    }
    const date = y + '-' + pad(mo) + '-' + pad(d);
    return { date: date, day: dayOf(date), mins: h * 60 + mi, year: y, month: mo };
  }
  function fmtDate(iso, opts) {
    return new Date(iso + 'T12:00:00Z').toLocaleDateString(LOCALE, Object.assign({ timeZone: 'UTC' }, opts));
  }
  const longDate = (iso) => fmtDate(iso, { weekday: 'long', month: 'long', day: 'numeric' });
  const shortDate = (iso) => fmtDate(iso, { weekday: 'short', month: 'short', day: 'numeric' });

  // The nth weekday of a month (nth -1 = the last one), as 'YYYY-MM-DD'.
  function nthWeekday(year, month, weekday, nth) {
    if (nth > 0) {
      const first = dayOf(year + '-' + pad(month) + '-01');
      return year + '-' + pad(month) + '-' + pad(1 + ((weekday - first + 7) % 7) + (nth - 1) * 7);
    }
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const last = year + '-' + pad(month) + '-' + pad(lastDay);
    return addDays(last, -((dayOf(last) - weekday + 7) % 7));
  }
  // Easter Sunday (Gregorian calendar, the anonymous algorithm).
  function easter(year) {
    const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return year + '-' + pad(month) + '-' + pad(day);
  }
  function ruleDate(rule, year) {
    if (rule.date) return year + '-' + rule.date;
    if (rule.rule === 'easter') return easter(year);
    return nthWeekday(year, rule.month, rule.weekday, rule.nth);
  }
  // What the shop does on a date: { open, close (minutes) } or { closed: reason }, plus a note.
  function dayInfo(iso) {
    const year = +iso.slice(0, 4);
    if (has(EXTRA_CLOSURES, iso)) return { closed: String(EXTRA_CLOSURES[iso]) };
    const holiday = CLOSED_DAYS.find((r) => ruleDate(r, year) === iso);
    if (holiday) return { closed: holiday.name };
    const dow = dayOf(iso);
    let hours = HOURS[dow];
    let note = '';
    if (!hours && dow === 1 && iso.slice(5, 7) === '12' && DECEMBER_MONDAYS) { hours = DECEMBER_MONDAYS; note = 'December Monday'; }
    if (!hours) return { closed: 'regular day off' };
    let close = toMins(hours[1]);
    const short = SHORT_DAYS.find((r) => ruleDate(r, year) === iso);
    if (short) { close = Math.min(close, toMins(short.close)); note = short.name; }
    return { open: toMins(hours[0]), close: close, note: note };
  }
  // "Open now until 7pm", "Opens at 11am today", "Closed today for Christmas Day. Open Saturday at 10am."
  function shopStatus() {
    const now = shopNow();
    const today = dayInfo(now.date);
    if (!today.closed && now.mins >= today.open && now.mins < today.close) {
      return { open: true, text: 'Open now until ' + clock(today.close), detail: today.note ? today.note + ' hours' : '' };
    }
    if (!today.closed && now.mins < today.open) {
      return { open: false, text: 'Opens today at ' + clock(today.open), detail: '' };
    }
    let next = now.date;
    for (let i = 1; i < 15; i++) {
      next = addDays(now.date, i);
      if (!dayInfo(next).closed) break;
    }
    const info = dayInfo(next);
    const when = next === addDays(now.date, 1) ? 'tomorrow' : DAY_NAMES[dayOf(next)];
    const lead = today.closed && today.closed !== 'regular day off' ? 'Closed today for ' + today.closed : 'Closed now';
    return { open: false, text: lead, detail: 'Opens ' + when + ' at ' + clock(info.open) };
  }
  // Holidays and short days from today on, for the visit page.
  function upcomingExceptions(count) {
    const today = shopNow().date, year = +today.slice(0, 4), list = [];
    [year, year + 1].forEach((y) => {
      CLOSED_DAYS.forEach((r) => list.push({ date: ruleDate(r, y), name: r.name, text: 'Closed' }));
      SHORT_DAYS.forEach((r) => list.push({ date: ruleDate(r, y), name: r.name, text: 'Open until ' + clock(toMins(r.close)) }));
    });
    Object.keys(EXTRA_CLOSURES).forEach((d) => { if (isIsoDate(d)) list.push({ date: d, name: String(EXTRA_CLOSURES[d]), text: 'Closed' }); });
    return list.filter((x) => x.date >= today).sort((a, b) => (a.date < b.date ? -1 : 1)).slice(0, count);
  }
  // Next Mending Night dates (first Thursday of the month), from today on.
  function mendingDates(count) {
    const now = shopNow(), out = [];
    let y = now.year, m = now.month;
    while (out.length < count) {
      const d = nthWeekday(y, m, MENDING.weekday, MENDING.nth);
      const past = d < now.date || (d === now.date && now.mins >= toMins(MENDING.end));
      if (!past && !dayInfo(d).closed) out.push(d);
      m++; if (m > 12) { m = 1; y++; }
    }
    return out;
  }

  // Collections drop on the first Thursday of the season's first month. The current collection is the
  // latest drop on or before today; the next one is the drop after it.
  function seasonDrops(year) {
    return SEASONS.map((s) => ({ season: s, year: year, date: nthWeekday(year, s.month, 4, 1) }));
  }
  function collections() {
    const today = shopNow().date, y = +today.slice(0, 4);
    const drops = seasonDrops(y - 1).concat(seasonDrops(y), seasonDrops(y + 1)).sort((a, b) => (a.date < b.date ? -1 : 1));
    let i = 0;
    while (i + 1 < drops.length && drops[i + 1].date <= today) i++;
    return { current: drops[i], next: drops[i + 1] };
  }
  // "Winter 2026/27", "Spring 2027"
  function collectionLabel(drop) {
    return drop.season.label + ' ' + drop.year + (drop.season.month === 12 ? '/' + pad((drop.year + 1) % 100) : '');
  }

  /* ------------------------------------------------------------------
   * 3. Artwork. Every drawing is built from the data, so a new product
   *    or color draws itself:
   *    Art.garment(type, hex)   flat garment, 300 × 360 (types below)
   *    Art.swatch(weave, hex)   fabric swatch with pinked edges, 120 × 120
   *    Art.figure(look)         lookbook figure wearing its pieces, 220 × 540
   *    Art.portrait(person)     team portrait, 160 × 160
   * ------------------------------------------------------------------ */
  const Art = (function () {
    let uid = 0;
    function rgb(hex) { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
    function mix(hex, to, t) {
      const a = rgb(hex), b = rgb(to);
      return '#' + a.map((v, i) => pad(Math.round(v + (b[i] - v) * t).toString(16))).join('');
    }
    function lum(hex) { const c = rgb(hex); return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; }
    // Line and shadow colors that read on the garment color: darker on light cloth, lighter on dark.
    function tones(hex) {
      const dark = lum(hex) < 0.3;
      return { fill: hex, line: dark ? mix(hex, '#ffffff', 0.32) : mix(hex, '#1e1f29', 0.42), inner: mix(hex, '#1e1f29', dark ? 0.35 : 0.2), hi: mix(hex, '#ffffff', 0.18) };
    }

    /* Garments. Each returns [outline paths (for the soft shadow), drawn markup]. */
    function garment(type, hex) {
      const t = tones(hex);
      const shapes = [], out = [];
      const sw = 'stroke="' + t.line + '" stroke-width="1.6" stroke-linejoin="round"';
      const body = (d) => { shapes.push(d); out.push('<path d="' + d + '" fill="' + t.fill + '" ' + sw + '/>'); };
      const inner = (d) => out.push('<path d="' + d + '" fill="' + t.inner + '" ' + sw + '/>');
      const band = (d) => out.push('<path d="' + d + '" fill="' + t.hi + '" ' + sw + '/>');
      const line = (d, w) => out.push('<path d="' + d + '" fill="none" stroke="' + t.line + '" stroke-width="' + (w || 1.4) + '" stroke-linecap="round"/>');
      const stitch = (d) => out.push('<path d="' + d + '" fill="none" stroke="' + t.line + '" stroke-width="1" stroke-dasharray="3 3" opacity=".75"/>');
      const dots = (pts, r) => pts.forEach((p) => out.push('<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (r || 2.8) + '" fill="' + t.line + '"/>'));
      const ribs = (x0, x1, y0, y1, step) => { let d = ''; for (let x = x0 + step; x < x1; x += step) d += 'M' + x + ' ' + y0 + 'V' + y1; line(d, 0.8); };
      const col = (x, y0, y1, n) => { const pts = []; for (let i = 0; i < n; i++) pts.push([x, Math.round(y0 + (y1 - y0) * i / (n - 1))]); return pts; };
      const longSleeves = (cuffY) => {
        body('M98 72C78 80 66 100 60 132L44 240L72 246L90 156L100 150Z');
        body('M202 72C222 80 234 100 240 132L256 240L228 246L210 156L200 150Z');
        if (cuffY) { line('M46 ' + cuffY + 'L73 ' + (cuffY + 6)); line('M254 ' + cuffY + 'L227 ' + (cuffY + 6)); }
      };
      switch (type) {
        case 'shirt':
          longSleeves(226);
          body('M128 58L98 72L100 150L101 290C120 292 135 312 150 312C165 312 180 292 199 290L200 150L202 72L172 58Q150 66 128 58Z');
          inner('M128 58Q150 50 172 58L170 64Q150 58 130 64Z');
          body('M130 60L118 88L150 84Z'); body('M170 60L182 88L150 84Z');
          line('M150 84V311');
          body('M164 112H190V138Q177 143 164 138Z');
          dots(col(150, 104, 284, 7), 2.6);
          break;
        case 'camp':
          body('M94 74L56 116L78 140L96 126Z'); body('M206 74L244 116L222 140L204 126Z');
          line('M62 110L84 134'); line('M238 110L216 134');
          body('M126 58L94 74L96 150L96 296H204V150L206 74L174 58Q150 66 126 58Z');
          inner('M128 60Q150 68 172 60L150 118Z');
          body('M127 58L108 82L132 92L150 120Z'); body('M173 58L192 82L168 92L150 120Z');
          line('M150 120V296'); line('M98 296V282'); line('M202 296V282');
          dots(col(150, 140, 268, 5), 2.6);
          break;
        case 'overshirt':
          longSleeves(228);
          body('M126 56L94 72L96 152V300H204V152L206 72L174 56Q150 64 126 56Z');
          inner('M126 56Q150 48 174 56L172 63Q150 56 128 63Z');
          body('M128 58L116 90L150 86Z'); body('M172 58L184 90L150 86Z');
          line('M150 86V300'); stitch('M98 290H202');
          body('M108 120H138V154H108Z'); body('M106 116H140V128L123 134L106 128Z');
          body('M162 120H192V154H162Z'); body('M160 116H194V128L177 134L160 128Z');
          dots(col(150, 106, 286, 7), 2.6);
          break;
        case 'slip':
          line('M126 30L121 98', 2.4); line('M174 30L179 98', 2.4);
          body('M118 96Q150 126 182 96L188 150Q200 240 224 334Q150 346 76 334Q100 240 112 150Z');
          line('M118 96Q150 126 182 96', 2.2);
          stitch('M80 326Q150 338 220 326');
          line('M128 170Q138 250 128 330', 0.8); line('M170 170Q160 250 172 330', 0.8);
          break;
        case 'wrap':
          body('M98 64L64 104L84 124L104 108Z'); body('M202 64L236 104L216 124L196 108Z');
          line('M68 98L88 118'); line('M232 98L212 118');
          body('M112 172H188Q214 250 232 336Q150 350 68 336Q88 250 112 172Z');
          body('M124 52L98 64L104 110L112 172H188L196 110L202 64L176 52Z');
          inner('M124 52Q150 60 176 52L160 140Z');
          line('M124 52L176 172'); line('M176 172Q194 260 206 340');
          band('M110 164H190V178H110Z');
          body('M186 174Q200 206 192 246L202 248Q212 206 196 174Z'); body('M192 174Q216 198 218 232L227 228Q224 194 200 172Z');
          break;
        case 'tiered':
          body('M118 30H130V66H118Z'); body('M170 30H182V66H170Z');
          body('M82 274H218L236 338Q150 348 64 338Z');
          body('M96 214H204L218 276H82Z');
          body('M110 156H190L204 216H96Z');
          body('M116 64Q150 84 184 64L190 158H110Z');
          line('M116 64Q150 84 184 64', 2);
          [[112, 188, 160], [98, 202, 218], [84, 216, 278]].forEach((r) => { let d = ''; for (let x = r[0] + 8; x < r[1]; x += 10) d += 'M' + x + ' ' + r[2] + 'v10'; line(d, 0.9); });
          break;
        case 'trouser':
          body('M98 58L84 336H142L150 132V58Z'); body('M202 58L216 336H158L150 132V58Z');
          band('M98 40H202V58H98Z');
          line('M150 58Q164 62 162 110Q160 124 150 132');
          line('M118 58L120 108'); line('M128 58L129 94'); line('M182 58L180 108'); line('M172 58L171 94');
          line('M114 112L112 334', 0.9); line('M186 112L188 334', 0.9);
          line('M100 62L112 100'); line('M200 62L188 100');
          [110, 136, 164, 190].forEach((x) => band('M' + (x - 3) + ' 37H' + (x + 3) + 'V61H' + (x - 3) + 'Z'));
          dots([[150, 49]], 3);
          break;
        case 'drawstring':
          body('M100 62L98 330L138 334L150 140V62Z'); body('M200 62L202 330L162 334L150 140V62Z');
          band('M100 40H200V62H100Z');
          ribs(100, 200, 42, 60, 7);
          line('M146 54Q140 84 134 100', 2); line('M154 54Q160 84 166 100', 2);
          dots([[134, 102], [166, 102]], 3.4);
          line('M102 68Q112 92 105 112'); line('M198 68Q188 92 195 112');
          stitch('M99 320L138 323'); stitch('M201 320L162 323');
          break;
        case 'wideleg':
          body('M104 56L66 336H146L150 120V56Z'); body('M196 56L234 336H154L150 120V56Z');
          band('M104 40H196V56H104Z');
          line('M112 150L94 330', 0.9); line('M134 150L128 330', 0.9); line('M188 150L206 330', 0.9); line('M166 150L172 330', 0.9);
          line('M106 60L114 96'); line('M194 60L186 96');
          stitch('M70 326H146'); stitch('M154 326H230');
          break;
        case 'cardigan':
          body('M94 68C76 78 64 100 58 136L46 252L74 256L86 160L94 150Z'); body('M206 68C224 78 236 100 242 136L254 252L226 256L214 160L206 150Z');
          band('M47 238L74 242L74 256L46 252Z'); band('M253 238L226 242L226 256L254 252Z');
          body('M124 54L94 68V290H206V68L176 54Z');
          inner('M124 54Q150 62 176 54L150 150Z');
          band('M94 270H206V290H94Z'); ribs(94, 206, 272, 288, 6);
          line('M124 54L147 152M176 54L153 152M150 150V290', 1.2);
          body('M106 200H136V234H106Z'); body('M164 200H194V234H164Z');
          dots(col(150, 166, 256, 4), 3);
          break;
        case 'crew':
          body('M92 70C74 80 62 102 56 138L44 254L72 258L84 162L92 152Z'); body('M208 70C226 80 238 102 244 138L256 254L228 258L216 162L208 152Z');
          band('M45 240L72 244L72 258L44 254Z'); band('M255 240L228 244L228 258L256 254Z');
          body('M120 56L92 70V288H208V70L180 56Z');
          inner('M120 56Q150 66 180 56Q150 84 120 56Z');
          band('M116 54Q150 74 184 54L180 62Q150 80 120 62Z');
          band('M92 268H208V288H92Z'); ribs(92, 208, 270, 286, 6);
          [120, 150, 180].forEach((x) => {
            let a = 'M' + (x - 6) + ' 90', b = 'M' + (x + 6) + ' 90';
            for (let y = 90; y < 262; y += 16) { a += 'Q' + (x + 10) + ' ' + (y + 8) + ' ' + (x - 6) + ' ' + (y + 16); b += 'Q' + (x - 10) + ' ' + (y + 8) + ' ' + (x + 6) + ' ' + (y + 16); }
            line(a, 1.1); line(b, 1.1);
          });
          ribs(92, 108, 90, 262, 5); ribs(192, 208, 90, 262, 5);
          break;
        case 'vest':
          body('M122 56L104 62Q108 112 94 134V284H206V134Q192 112 196 62L178 56Z');
          inner('M122 56Q150 64 178 56L150 164Z');
          line('M122 56L150 164L178 56', 3);
          line('M104 62Q108 112 94 134', 3); line('M196 62Q192 112 206 134', 3);
          band('M94 266H206V284H94Z'); ribs(94, 206, 268, 282, 6);
          break;
        case 'chore':
          body('M92 68C74 80 62 102 56 136L42 254L72 260L86 162L94 150Z'); body('M208 68C226 80 238 102 244 136L258 254L228 260L214 162L206 150Z');
          line('M44 238L73 244'); line('M256 238L227 244');
          body('M124 52L92 68L94 150V306H206V150L208 68L176 52Z');
          inner('M126 52Q150 44 174 52L170 60Q150 54 130 60Z');
          body('M126 52L108 94L150 100Z'); body('M174 52L192 94L150 100Z');
          line('M150 100V306');
          body('M106 122H138V152H106Z'); stitch('M108 128H136');
          body('M104 214H142V258H104Z'); body('M158 214H196V258H158Z'); stitch('M106 220H140'); stitch('M160 220H194');
          stitch('M96 298H204');
          dots(col(150, 120, 284, 6), 3.2);
          break;
        case 'trench':
          body('M90 66C72 80 60 104 54 140L40 262L70 268L84 166L92 150Z'); body('M210 66C228 80 240 104 246 140L260 262L230 268L216 166L208 150Z');
          band('M43 236L72 242L71 250L42 244Z'); band('M257 236L228 242L229 250L258 244Z');
          body('M124 50L90 66L92 150Q86 250 78 342H222Q214 250 208 150L210 66L176 50Z');
          inner('M124 50Q150 58 176 50L150 110Z');
          body('M124 50L102 92L118 96L144 146L150 110Z'); body('M176 50L198 92L182 96L156 146L150 110Z');
          body('M180 56L208 70L206 112L182 106Z');
          line('M170 146V342'); line('M150 300V342');
          band('M88 176H212V192H88Z'); band('M140 172H160V196H140Z');
          body('M160 186L174 240L184 238L172 186Z');
          dots([[132, 152], [182, 152], [132, 222], [182, 222]], 3.6);
          break;
        case 'tote':
          line('M112 122C112 40 188 40 188 122', 11); out.push('<path d="M112 122C112 40 188 40 188 122" fill="none" stroke="' + t.fill + '" stroke-width="7"/>');
          body('M84 120H216L226 322H74Z');
          band('M84 120H216L217 140H83Z'); stitch('M86 134H214');
          stitch('M78 304H222');
          out.push('<rect x="134" y="196" width="32" height="18" fill="' + (lum(hex) < 0.5 ? '#ece3d0' : '#22232d') + '"/>');
          break;
        case 'scarf':
          body('M108 74L140 82L136 292L102 298Z'); body('M160 82L192 74L198 296L164 290Z');
          body('M112 70Q150 30 188 70L176 84Q150 56 124 84Z');
          line('M104 270L137 266M106 278L137 274'); line('M163 264L197 270M163 272L197 278');
          { let d = ''; for (let x = 104; x <= 134; x += 5) d += 'M' + x + ' ' + (298 - (x - 102) * 0.18) + 'v16'; for (let x = 166; x <= 196; x += 5) d += 'M' + x + ' ' + (290 + (x - 164) * 0.19) + 'v16'; line(d, 1.2); }
          break;
        case 'hat':
          body('M106 168L114 104Q150 92 186 104L194 168Z');
          body('M66 200Q150 232 234 200L196 162Q150 178 104 162Z');
          band('M114 104Q150 92 186 104Q150 116 114 104Z');
          stitch('M84 196Q150 222 216 196'); stitch('M94 186Q150 210 206 186');
          line('M106 158Q150 172 194 158');
          dots([[126, 138], [174, 138]], 2.6);
          break;
      }
      const shadow = '<g transform="translate(7 9)" fill="#1e1f29" opacity=".08">' + shapes.map((d) => '<path d="' + d + '"/>').join('') + '</g>';
      return '<svg viewBox="0 0 300 360" role="presentation" aria-hidden="true" focusable="false">' + shadow + out.join('') + '</svg>';
    }

    /* Fabric swatches with a pinked (zigzag) edge. weave: slub | plain | crinkle | twill | canvas | rib | cable */
    function swatch(weave, hex) {
      const t = tones(hex), id = 'sw' + (++uid);
      let edge = 'M6 6H114';
      for (let y = 6; y < 114; y += 6) edge += 'L' + (y % 12 ? 114 : 119) + ' ' + (y + 6);
      for (let x = 114; x > 6; x -= 6) edge += 'L' + (x - 6) + ' ' + (x % 12 ? 114 : 119);
      edge += 'Z';
      let d = '';
      const seed = (n) => { const x = Math.sin(n * 91.7 + hex.length) * 10000; return x - Math.floor(x); };
      if (weave === 'slub') { for (let y = 8; y < 120; y += 4) d += 'M0 ' + y + 'H120'; for (let i = 0; i < 14; i++) d += 'M' + Math.round(seed(i) * 100) + ' ' + Math.round(8 + seed(i + 40) * 104) + 'h' + Math.round(8 + seed(i + 80) * 14); }
      if (weave === 'plain') { for (let v = 4; v < 120; v += 4) d += 'M0 ' + v + 'H120M' + v + ' 0V120'; }
      if (weave === 'crinkle') { for (let y = 6; y < 124; y += 7) { d += 'M0 ' + y; for (let x = 0; x < 120; x += 10) d += 'q5 -3 10 0'; } }
      if (weave === 'twill') { for (let v = -120; v < 120; v += 6) d += 'M' + v + ' 120L' + (v + 120) + ' 0'; }
      if (weave === 'canvas') { for (let v = 5; v < 120; v += 7) d += 'M0 ' + v + 'H120M' + v + ' 0V120'; }
      if (weave === 'rib') { for (let x = 5; x < 120; x += 6) d += 'M' + x + ' 0V120'; }
      if (weave === 'cable') { for (let x = 15; x < 120; x += 30) { let a = 'M' + (x - 6) + ' 0', b = 'M' + (x + 6) + ' 0'; for (let y = 0; y < 120; y += 14) { a += 'Q' + (x + 10) + ' ' + (y + 7) + ' ' + (x - 6) + ' ' + (y + 14); b += 'Q' + (x - 10) + ' ' + (y + 7) + ' ' + (x + 6) + ' ' + (y + 14); } d += a + b; } }
      const w = weave === 'canvas' || weave === 'cable' ? 1.4 : weave === 'rib' ? 2 : 0.8;
      return '<svg viewBox="0 0 125 125" role="presentation" aria-hidden="true" focusable="false"><defs><clipPath id="' + id + '"><path d="' + edge + '"/></clipPath></defs>' +
        '<path d="' + edge + '" transform="translate(3 4)" fill="#1e1f29" opacity=".1"/>' +
        '<g clip-path="url(#' + id + ')"><rect width="125" height="125" fill="' + t.fill + '"/><path d="' + d + '" fill="none" stroke="' + t.line + '" stroke-width="' + w + '" opacity=".4"/></g></svg>';
    }

    /* Figures. A limb is a polyline [[x, y], ...] drawn as a tapered band from width w0 to w1. */
    function limb(pts, w0, w1, upto) {
      let p = pts;
      if (upto !== undefined && upto < 1) {
        // Cut the polyline at a fraction of its length (short sleeves).
        const lens = [];
        let total = 0;
        for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); lens.push(l); total += l; }
        let want = total * upto;
        p = [pts[0]];
        for (let i = 1; i < pts.length; i++) {
          if (want <= lens[i - 1]) { const f = want / lens[i - 1]; p.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]); break; }
          want -= lens[i - 1]; p.push(pts[i]);
        }
      }
      const left = [], right = [];
      p.forEach((pt, i) => {
        const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)];
        const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
        const w = (w0 + (w1 - w0) * (i / Math.max(1, p.length - 1))) / 2;
        left.push([pt[0] - dy / len * w, pt[1] + dx / len * w]);
        right.push([pt[0] + dy / len * w, pt[1] - dx / len * w]);
      });
      const pts2 = left.concat(right.reverse());
      return 'M' + pts2.map((q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') + 'Z';
    }
    const POSES = {
      stand: { arms: [[[80, 104], [70, 186], [66, 262]], [[140, 104], [150, 186], [154, 262]]], legs: [[[99, 250], [97, 380], [97, 498]], [[121, 250], [123, 380], [123, 498]]] },
      walk: { arms: [[[80, 104], [66, 184], [56, 256]], [[140, 104], [152, 182], [166, 248]]], legs: [[[99, 250], [90, 378], [80, 496]], [[121, 250], [130, 378], [142, 494]]] },
      hip: { arms: [[[80, 104], [70, 186], [66, 262]], [[140, 104], [170, 168], [134, 214]]], legs: [[[99, 250], [95, 380], [93, 498]], [[121, 250], [131, 380], [138, 498]]] }
    };
    const TOPS = ['shirt', 'camp', 'overshirt', 'crew', 'vest'];
    const BOTTOMS = ['trouser', 'drawstring', 'wideleg'];
    const DRESSES = ['slip', 'wrap', 'tiered'];
    const OUTERS = ['chore', 'trench'];
    function hair(style, color, part) {
      const f = 'fill="' + color + '"';
      if (part === 'back') {
        if (style === 'long') return '<path d="M90 48Q90 24 110 24Q130 24 130 48L138 150Q110 160 82 150Z" ' + f + '/>';
        if (style === 'bob') return '<path d="M90 50Q90 26 110 26Q130 26 130 50L133 80Q110 86 87 80Z" ' + f + '/>';
        if (style === 'bun') return '<circle cx="110" cy="24" r="11" ' + f + '/>';
        if (style === 'curls') return [[92, 40], [100, 28], [112, 24], [124, 30], [130, 42], [132, 56], [88, 56], [94, 68], [127, 68]].map((c) => '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="10" ' + f + '/>').join('');
        return '';
      }
      if (style === 'crop') return '<path d="M93 52Q92 30 110 30Q128 30 127 52Q124 40 110 39Q96 40 93 52Z" ' + f + '/>';
      if (style === 'curls') return '<path d="M94 46Q96 32 110 32Q124 32 126 46Q118 40 110 40Q102 40 94 46Z" ' + f + '/>';
      return '<path d="M93 52Q92 30 110 30Q128 30 127 52Q122 38 112 37Q102 40 93 52Z" ' + f + '/>';
    }
    function head(skin, style, hairColor, noBack) {
      return (noBack ? '' : hair(style, hairColor, 'back')) +
        '<path d="M104 68H116L117 98H103Z" fill="' + skin + '"/><path d="M104 84Q110 90 116 84V92H104Z" fill="#1e1f29" opacity=".12"/>' +
        '<ellipse cx="110" cy="52" rx="16" ry="20" fill="' + skin + '"/>' + hair(style, hairColor, 'front');
    }
    function figure(look) {
      const pose = has(POSES, look.pose) ? POSES[look.pose] : POSES.stand;
      const pieces = look.items.map((it) => { const p = findProduct(it[0]); return p ? { p: p, hex: COLORS[colorOf(p, it[1])].hex, t: tones(COLORS[colorOf(p, it[1])].hex) } : null; }).filter(Boolean);
      const find = (kinds) => pieces.find((x) => kinds.indexOf(x.p.art) !== -1);
      const top = find(TOPS), bottom = find(BOTTOMS), dress = find(DRESSES);
      let outer = find(OUTERS);
      const cardigan = find(['cardigan']);
      if (cardigan && !outer) outer = cardigan;
      const vest = top && top.p.art === 'vest' ? top : null;
      const shirtUnder = pieces.find((x) => ['shirt', 'camp', 'overshirt', 'crew'].indexOf(x.p.art) !== -1);
      const realTop = shirtUnder || (vest && !shirtUnder ? vest : null);
      const tote = find(['tote']), scarf = find(['scarf']), hat = find(['hat']);
      const skin = look.skin, out = [];
      const P = (d, fill, line) => '<path d="' + d + '" fill="' + fill + '"' + (line ? ' stroke="' + line + '" stroke-width="1.2" stroke-linejoin="round"' : '') + '/>';
      const L = (d, c, w) => '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + (w || 1.1) + '" stroke-linecap="round"/>';
      out.push('<ellipse cx="110" cy="504" rx="58" ry="7" fill="#1e1f29" opacity=".09"/>');
      out.push(hair(look.hairStyle, look.hair, 'back'));
      out.push(P('M80 98H140L132 200H88Z', skin));
      // Legs and shoes
      pose.legs.forEach((leg) => {
        out.push(P(limb(leg, 17, 11), skin));
        const a = leg[2];
        out.push('<ellipse cx="' + (a[0] + 3) + '" cy="' + (a[1] + 4) + '" rx="12" ry="5.5" fill="#1e1f29"/>');
      });
      // Trousers
      if (bottom) {
        const w = bottom.p.art === 'wideleg' ? [30, 50] : bottom.p.art === 'drawstring' ? [28, 18] : [30, 26];
        out.push(P('M88 196H132L138 262H82Z', bottom.hex, bottom.t.line));
        pose.legs.forEach((leg) => out.push(P(limb([[leg[0][0], leg[0][1] - 18], leg[1], [leg[2][0], leg[2][1] - 6]], w[0], w[1]), bottom.hex, bottom.t.line)));
        out.push(P('M88 196H132L138 262H82Z', bottom.hex));
        out.push(L('M110 200V258', bottom.t.line));
        out.push(P('M88 194H132V204H88Z', bottom.t.inner));
      }
      // Dress
      if (dress) {
        const hem = dress.p.art === 'tiered' ? 420 : dress.p.art === 'slip' ? 440 : 428;
        const flare = dress.p.art === 'tiered' ? 62 : dress.p.art === 'wrap' ? 52 : 46;
        const look2 = look.pose === 'walk' ? 8 : 0;
        out.push(P('M90 196H130Q' + (140 + flare / 2) + ' 300 ' + (110 + flare + look2) + ' ' + hem + 'Q110 ' + (hem + 8) + ' ' + (110 - flare + look2) + ' ' + hem + 'Q' + (80 - flare / 2) + ' 300 90 196Z', dress.hex, dress.t.line));
        if (dress.p.art === 'tiered') {
          out.push(L('M' + (110 - 28) + ' 270Q110 276 ' + (110 + 28) + ' 270', dress.t.line, 1.2));
          out.push(L('M' + (110 - 46 + look2 / 2) + ' 346Q110 354 ' + (110 + 46 + look2 / 2) + ' 346', dress.t.line, 1.2));
        }
        if (dress.p.art === 'wrap') out.push(L('M124 200Q140 300 150 ' + (hem - 4), dress.t.line));
        const neck = dress.p.art === 'slip' ? 'M84 118Q110 140 136 118' : 'M86 100L110 138L134 100';
        out.push(P('M80 100L140 100L132 200H88Z'.replace('M80 100L140 100', dress.p.art === 'slip' ? 'M84 118L136 118' : 'M78 98L142 98'), dress.hex, dress.t.line));
        out.push(P(neck + 'Z', skin));
        if (dress.p.art === 'slip') out.push(L('M88 120L86 100M132 120L134 100', dress.t.line, 1.6));
        out.push(P('M86 192H134V204H86Z', dress.p.art === 'wrap' ? dress.t.inner : dress.hex, dress.t.line));
      }
      // Top (or a vest on its own)
      const topPiece = realTop;
      if (topPiece) {
        const tucked = !!bottom && bottom.p.art !== 'drawstring' && topPiece.p.art !== 'crew';
        const hem = tucked ? 204 : topPiece.p.art === 'crew' ? 236 : 258;
        out.push(P('M78 98H142L' + (tucked ? '132 ' + hem + 'H88' : '136 ' + hem + 'H84') + 'Z', topPiece.hex, topPiece.t.line));
        if (topPiece.p.art === 'crew') {
          out.push(P('M100 96Q110 106 120 96Z', skin));
          out.push(P('M84 ' + (hem - 10) + 'H136V' + hem + 'H84Z', topPiece.t.hi, topPiece.t.line));
          out.push(L('M100 112Q106 170 100 ' + (hem - 12) + 'M120 112Q114 170 120 ' + (hem - 12), topPiece.t.line));
        } else {
          out.push(P('M98 96L110 122L122 96Z', skin));
          out.push(P('M98 96L94 112L110 122Z', topPiece.hex, topPiece.t.line));
          out.push(P('M122 96L126 112L110 122Z', topPiece.hex, topPiece.t.line));
          out.push(L('M110 122V' + hem, topPiece.t.line));
        }
      }
      if (vest && shirtUnder) {
        out.push(P('M86 102L134 102L134 236H86Z', vest.hex, vest.t.line));
        out.push(P('M98 102L110 150L122 102Z', shirtUnder.hex, shirtUnder.t.line));
        out.push(P('M86 226H134V236H86Z', vest.t.hi, vest.t.line));
      }
      // Arms, then sleeves
      const sleeve = topPiece && topPiece.p.art !== 'vest' ? (topPiece.p.art === 'camp' ? 0.32 : 0.94) : dress && dress.p.art === 'wrap' ? 0.25 : 0;
      const sleeveColor = topPiece && topPiece.p.art !== 'vest' ? topPiece : dress;
      pose.arms.forEach((arm) => {
        out.push(P(limb(arm, 13, 9), skin));
        const w = arm[2];
        out.push('<circle cx="' + w[0] + '" cy="' + (w[1] + 3) + '" r="6.5" fill="' + skin + '"/>');
        if (sleeve && sleeveColor) out.push(P(limb(arm, 19, 15, sleeve), sleeveColor.hex, sleeveColor.t.line));
      });
      // Coat or cardigan over everything, open at the front
      if (outer) {
        const isCard = outer.p.art === 'cardigan';
        const hem = isCard ? 268 : outer.p.art === 'trench' ? 404 : 300;
        const spread = isCard ? 0 : outer.p.art === 'trench' ? 16 : 6;
        out.push(P('M76 96L100 94L104 150L104 ' + hem + 'L' + (78 - spread) + ' ' + hem + 'Z', outer.hex, outer.t.line));
        out.push(P('M144 96L120 94L116 150L116 ' + hem + 'L' + (142 + spread) + ' ' + hem + 'Z', outer.hex, outer.t.line));
        out.push(P('M100 94L90 122L104 150Z', outer.t.inner, outer.t.line));
        out.push(P('M120 94L130 122L116 150Z', outer.t.inner, outer.t.line));
        if (outer.p.art === 'trench') {
          out.push(P('M' + (78 - spread / 3) + ' 190H' + (142 + spread / 3) + 'V202H' + (78 - spread / 3) + 'Z', outer.t.hi, outer.t.line));
          out.push(P('M124 198L132 236L138 234L130 198Z', outer.t.hi, outer.t.line));
        }
        if (outer.p.art === 'chore') {
          out.push(P('M84 214H100V236H84Z', outer.hex, outer.t.line));
          out.push(P('M120 214H136V236H120Z', outer.hex, outer.t.line));
        }
        if (isCard) out.push(P('M76 258H104V268H76ZM116 258H144V268H116Z', outer.t.hi, outer.t.line));
        pose.arms.forEach((arm) => out.push(P(limb(arm, 21, 16, 0.95), outer.hex, outer.t.line)));
      }
      out.push(head(skin, look.hairStyle, look.hair, true));
      if (scarf) {
        out.push(P('M96 92Q110 106 124 92L128 100Q110 116 92 100Z', scarf.hex, scarf.t.line));
        out.push(P('M118 102L130 104L128 236L116 232Z', scarf.hex, scarf.t.line));
        out.push(L('M117 234V246M121 235V247M125 236V248', scarf.t.line, 1));
      }
      if (hat) {
        out.push(P('M94 40L98 20Q110 15 122 20L126 40Z', hat.hex, hat.t.line));
        out.push(P('M80 44Q110 56 140 44L126 34Q110 40 94 34Z', hat.hex, hat.t.line));
      }
      if (tote) {
        const arm = pose.arms[0], w = arm[2];
        out.push(L('M' + (w[0] - 9) + ' ' + (w[1] + 30) + 'Q' + w[0] + ' ' + (w[1] - 10) + ' ' + (w[0] + 9) + ' ' + (w[1] + 30), tote.t.line, 3));
        out.push(P('M' + (w[0] - 22) + ' ' + (w[1] + 26) + 'H' + (w[0] + 22) + 'L' + (w[0] + 25) + ' ' + (w[1] + 80) + 'H' + (w[0] - 25) + 'Z', tote.hex, tote.t.line));
        out.push('<circle cx="' + w[0] + '" cy="' + (w[1] + 3) + '" r="6.5" fill="' + skin + '"/>');
      }
      return '<svg viewBox="0 0 220 540" role="presentation" aria-hidden="true" focusable="false">' + out.join('') + '</svg>';
    }
    function portrait(person) {
      return '<svg viewBox="0 0 160 160" role="presentation" aria-hidden="true" focusable="false">' +
        '<path d="M22 160Q26 112 80 104Q134 112 138 160Z" fill="' + person.top + '"/>' +
        '<g transform="translate(-162 -52) scale(2.2)">' + head(person.skin, person.hairStyle, person.hair) + '</g>' +
        '<path d="M64 104Q80 122 96 104L92 100Q80 112 68 100Z" fill="' + mix(person.top, '#1e1f29', 0.25) + '"/></svg>';
    }
    return { garment: garment, swatch: swatch, figure: figure, portrait: portrait, mix: mix, tones: tones };
  })();
  // The drawing of a product in a color.
  function productArt(p, color) { return Art.garment(p.art, COLORS[colorOf(p, color)].hex); }
  // A pale ground for a product's panel, tinted by its color.
  function groundFor(p, color) { return Art.mix(COLORS[colorOf(p, color)].hex, '#f3eee4', 0.82); }

  /* ------------------------------------------------------------------
   * 4. Bag and saved pieces (safeStorage)
   *    hemlowe-bag       [{ id, color, size, qty }]
   *    hemlowe-saved     [{ id, color }]
   *    hemlowe-checkout  { ship: 'ground' | 'express' | 'pickup', promo: '' | PROMO.code }
   * ------------------------------------------------------------------ */
  const lineKey = (l) => l.id + '|' + l.color + '|' + l.size;
  const maxQty = (p, size) => Math.min(MAX_QTY, stockOf(p, size));
  function normalizeBag(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [], seen = Object.create(null);
    raw.slice(0, 40).forEach((l) => {
      if (!l || typeof l !== 'object') return;
      const p = findProduct(l.id);
      if (!p || typeof l.color !== 'string' || p.colors.indexOf(l.color) === -1) return;
      if (typeof l.size !== 'string' || sizesOf(p).indexOf(l.size) === -1 || stockOf(p, l.size) < 1) return;
      const qty = Math.floor(Number(l.qty));
      if (!isFinite(qty) || qty < 1) return;
      const line = { id: p.id, color: l.color, size: l.size, qty: Math.min(qty, maxQty(p, l.size)) };
      const k = lineKey(line);
      if (seen[k]) { seen[k].qty = Math.min(seen[k].qty + line.qty, maxQty(p, l.size)); return; }
      seen[k] = line;
      out.push(line);
    });
    return out;
  }
  const bagListeners = [];
  let bag = normalizeBag(read(KEYS.bag));
  function saveBag(next) {
    bag = normalizeBag(next);
    write(KEYS.bag, bag.length ? bag : null);
    bagListeners.forEach((fn) => fn());
  }
  const bagCount = () => bag.reduce((n, l) => n + l.qty, 0);
  // Adds a piece; returns how many were actually added (stock and MAX_QTY cap it).
  function addToBag(id, color, size, qty) {
    const p = findProduct(id);
    if (!p) return 0;
    const next = bag.map((l) => Object.assign({}, l));
    const k = lineKey({ id: id, color: color, size: size });
    const existing = next.find((l) => lineKey(l) === k);
    const before = existing ? existing.qty : 0;
    const after = Math.min(before + qty, maxQty(p, size));
    if (existing) existing.qty = after;
    else if (after > 0) next.push({ id: id, color: color, size: size, qty: after });
    saveBag(next);
    return after - before;
  }
  function setQty(key, qty) {
    saveBag(bag.map((l) => (lineKey(l) === key ? Object.assign({}, l, { qty: qty }) : l)).filter((l) => l.qty > 0));
  }

  function readCheckout() {
    const raw = read(KEYS.checkout) || {};
    return {
      ship: has(SHIPPING, raw.ship) ? raw.ship : 'ground',
      promo: typeof raw.promo === 'string' && raw.promo.toUpperCase() === PROMO.code ? PROMO.code : ''
    };
  }
  function saveCheckout(patch) { write(KEYS.checkout, Object.assign(readCheckout(), patch)); }

  // Money for a set of lines. state: two-letter state for tax ('' = not known yet).
  function totals(lines, opts) {
    const o = Object.assign({ ship: 'ground', promo: '', state: '' }, opts);
    let subtotal = 0, eligible = 0, count = 0;
    lines.forEach((l) => {
      const p = findProduct(l.id);
      if (!p) return;
      subtotal += p.price * l.qty;
      if (!p.was) eligible += p.price * l.qty;
      count += l.qty;
    });
    subtotal = round2(subtotal);
    const discount = o.promo === PROMO.code ? round2(eligible * PROMO.percent / 100) : 0;
    const merch = round2(subtotal - discount);
    const method = has(SHIPPING, o.ship) ? SHIPPING[o.ship] : SHIPPING.ground;
    const freeShip = method.free && merch >= FREE_SHIPPING;
    const shipping = count ? (freeShip ? 0 : method.price) : 0;
    const taxable = o.ship === 'pickup' || o.state === TAX.state;
    const tax = taxable ? round2(merch * TAX.rate) : 0;
    return { count: count, subtotal: subtotal, eligible: round2(eligible), discount: discount, merch: merch, shipping: shipping, freeShip: freeShip,
      tax: tax, taxKnown: o.ship === 'pickup' || !!o.state, total: round2(merch + shipping + tax), toFree: Math.max(0, round2(FREE_SHIPPING - merch)) };
  }

  const savedListeners = [];
  function normalizeSaved(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [], seen = Object.create(null);
    raw.slice(0, 60).forEach((s) => {
      const p = s && findProduct(s.id);
      if (!p || seen[p.id]) return;
      seen[p.id] = true;
      out.push({ id: p.id, color: colorOf(p, s.color) });
    });
    return out;
  }
  let saved = normalizeSaved(read(KEYS.saved));
  const isSaved = (id) => saved.some((s) => s.id === id);
  function setSaved(next) {
    saved = normalizeSaved(next);
    write(KEYS.saved, saved.length ? saved : null);
    savedListeners.forEach((fn) => fn());
  }
  function toggleSaved(id, color) {
    const on = !isSaved(id);
    setSaved(on ? saved.concat([{ id: id, color: color }]) : saved.filter((s) => s.id !== id));
    return on;
  }
  // Another tab changed the bag or the saved list.
  window.addEventListener('storage', (e) => {
    if (e.key === KEYS.bag) { bag = normalizeBag(read(KEYS.bag)); bagListeners.forEach((fn) => fn()); }
    if (e.key === KEYS.saved) { saved = normalizeSaved(read(KEYS.saved)); savedListeners.forEach((fn) => fn()); }
  });

  /* ------------------------------------------------------------------
   * 5. Header, menu, drawers, toast, reveal
   * ------------------------------------------------------------------ */
  function setMenu(open) {
    const btn = $('#menu-toggle'), menu = $('#mobile-menu');
    if (!btn || !menu) return;
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
    $$('[data-icon-open]', btn).forEach((i) => i.classList.toggle('hidden', open));
    $$('[data-icon-close]', btn).forEach((i) => i.classList.toggle('hidden', !open));
  }
  function initHeader() {
    const btn = $('#menu-toggle');
    if (btn) {
      btn.addEventListener('click', () => setMenu(btn.getAttribute('aria-expanded') !== 'true'));
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { setMenu(false); btn.focus(); }
      });
      window.matchMedia('(min-width: 1024px)').addEventListener('change', (m) => { if (m.matches) setMenu(false); });
    }
    const header = $('#site-header');
    if (header) {
      const onScroll = () => header.classList.toggle('shadow-[0_10px_30px_-24px_rgb(30_31_41/.5)]', window.scrollY > 8);
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
  }

  // Bag and Saved drawers: built here so every page shares one copy. Esc and the backdrop close them;
  // Tab stays inside while open; focus returns to the button that opened it.
  const drawers = {};
  let openDrawer = null, lastOpener = null;
  function buildDrawer(id, title) {
    const el = document.createElement('div');
    el.id = id;
    el.className = 'group fixed inset-0 z-50';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', id + '-title');
    el.innerHTML = '<div data-drawer-close class="absolute inset-0 bg-ink/45 opacity-0 transition-opacity duration-300 group-data-[open]:opacity-100"></div>' +
      '<div class="absolute inset-y-0 right-0 flex w-full max-w-[26rem] translate-x-full flex-col bg-bone shadow-2xl transition-transform duration-300 ease-out group-data-[open]:translate-x-0">' +
      '<div class="flex items-center justify-between border-b border-line px-6 py-5"><h2 id="' + id + '-title" class="display text-3xl">' + title + '</h2>' +
      '<button type="button" data-drawer-close class="grid h-11 w-11 place-items-center hover:bg-oat" aria-label="Close"><svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>' +
      '<div data-drawer-body class="flex-1 overflow-y-auto px-6 py-5"></div><div data-drawer-foot class="border-t border-line bg-paper px-6 py-5"></div></div>';
    document.body.appendChild(el);
    el.addEventListener('click', (e) => { if (e.target.closest('[data-drawer-close]')) closeDrawer(); });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); closeDrawer(); }
      if (e.key !== 'Tab') return;
      const f = $$('a[href], button:not([disabled]), input:not([disabled]), select, [tabindex="0"]', el).filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
    drawers[id] = el;
    return el;
  }
  function showDrawer(id, opener) {
    const el = drawers[id];
    if (!el) return;
    if (openDrawer && openDrawer !== el) closeDrawer(true);
    lastOpener = opener || document.activeElement;
    el.hidden = false;
    openDrawer = el;
    document.documentElement.classList.add('drawer-open');
    $$('[aria-controls="' + id + '"]').forEach((b) => b.setAttribute('aria-expanded', 'true'));
    requestAnimationFrame(() => requestAnimationFrame(() => el.setAttribute('data-open', '')));
    const title = $('#' + id + '-title');
    title.setAttribute('tabindex', '-1');
    title.focus();
  }
  function closeDrawer(quick) {
    const el = openDrawer;
    if (!el) return;
    openDrawer = null;
    el.removeAttribute('data-open');
    $$('[aria-controls="' + el.id + '"]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
    document.documentElement.classList.remove('drawer-open');
    const done = () => { if (!el.hasAttribute('data-open')) el.hidden = true; };
    if (quick || reduceMotion) done(); else setTimeout(done, 300);
    if (!quick && lastOpener && document.contains(lastOpener)) lastOpener.focus();
  }

  function stepper(key, qty, max, small) {
    const b = 'grid place-items-center hover:bg-oat disabled:cursor-not-allowed disabled:opacity-35 ' + (small ? 'h-9 w-9' : 'h-11 w-11');
    return '<div class="inline-flex items-center border border-line bg-paper" role="group" aria-label="Quantity">' +
      '<button type="button" class="' + b + '" data-qty="' + escapeHtml(key) + '" data-step="-1" aria-label="' + (qty === 1 ? 'Remove one (removes the piece)' : 'One fewer') + '">' +
      '<svg viewBox="0 0 20 20" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 10h10"/></svg></button>' +
      '<span class="min-w-8 text-center text-sm tabular-nums" aria-live="polite">' + qty + '</span>' +
      '<button type="button" class="' + b + '" data-qty="' + escapeHtml(key) + '" data-step="1" aria-label="One more"' + (qty >= max ? ' disabled' : '') + '>' +
      '<svg viewBox="0 0 20 20" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M10 5v10M5 10h10"/></svg></button></div>';
  }
  // Handle +, − and Remove anywhere in a container, keeping focus on the same control after re-rendering.
  function bindQty(root) {
    root.addEventListener('click', (e) => {
      const q = e.target.closest('[data-qty]'), r = e.target.closest('[data-remove]');
      if (q) {
        const key = q.getAttribute('data-qty'), step = +q.getAttribute('data-step');
        const line = bag.find((l) => lineKey(l) === key);
        if (!line) return;
        setQty(key, line.qty + step);
        const again = $('[data-qty="' + CSS.escape(key) + '"][data-step="' + step + '"]', root);
        if (again && !again.disabled) again.focus();
        else { const other = $('[data-qty="' + CSS.escape(key) + '"]', root); if (other) other.focus(); else focusAfterRemove(root); }
      }
      if (r) { setQty(r.getAttribute('data-remove'), 0); focusAfterRemove(root); }
    });
  }
  function focusAfterRemove(root) {
    // The bag page's empty state sits outside its list of lines, so look for its link in the drawer or the page.
    const next = $('[data-qty]', root) || $('[data-focus-empty]', root.closest('[role="dialog"], [data-bag-page]') || root) || $('h1, h2', root.closest('[role="dialog"]') || document);
    if (next) { if (!next.matches('a, button')) next.setAttribute('tabindex', '-1'); next.focus(); }
  }
  function shipBar(t) {
    const pct = Math.min(100, Math.round((t.merch / FREE_SHIPPING) * 100));
    const msg = t.toFree > 0 ? 'You’re <strong>' + price(t.toFree) + '</strong> away from free ground shipping.' : 'Your order ships free by ground.';
    return '<p class="text-sm">' + msg + '</p><div class="mt-2 h-1 bg-oat" role="progressbar" aria-label="Progress to free shipping" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><div class="h-1 bg-indigo transition-[width] duration-500" style="width:' + pct + '%"></div></div>';
  }
  function miniLine(l) {
    const p = findProduct(l.id);
    return '<li class="flex gap-4 py-4">' +
      '<a href="' + productUrl(p, l.color) + '" class="art block aspect-[5/6] w-20 shrink-0" style="background:' + groundFor(p, l.color) + '" tabindex="-1" aria-hidden="true">' + productArt(p, l.color) + '</a>' +
      '<div class="min-w-0 flex-1"><div class="flex justify-between gap-3"><a href="' + productUrl(p, l.color) + '" class="font-medium hover:text-indigo">' + escapeHtml(p.name) + '</a><span class="tabular-nums">' + price(p.price * l.qty) + '</span></div>' +
      '<p class="mt-0.5 text-sm text-muted">' + escapeHtml(COLORS[l.color].label) + ' · ' + escapeHtml(l.size) + '</p>' +
      '<div class="mt-2 flex items-center justify-between gap-3">' + stepper(lineKey(l), l.qty, maxQty(p, l.size), true) +
      '<button type="button" class="text-sm text-muted underline underline-offset-4 hover:text-alert" data-remove="' + escapeHtml(lineKey(l)) + '">Remove<span class="sr-only"> ' + escapeHtml(p.name) + '</span></button></div></div></li>';
  }
  function renderBagDrawer() {
    const el = drawers['bag-drawer'];
    if (!el) return;
    const body = $('[data-drawer-body]', el), foot = $('[data-drawer-foot]', el);
    if (!bag.length) {
      body.innerHTML = '<p class="display text-2xl">Your bag is empty.</p><p class="mt-2 text-muted">Start with the season’s new pieces, or the shirt everyone asks about.</p>' +
        '<div class="mt-6 flex flex-col gap-3"><a href="shop.html" class="btn-ink" data-focus-empty>Shop everything</a><a href="product.html?id=atwater-shirt" class="btn-line">See the Atwater Shirt</a></div>';
      foot.hidden = true;
      return;
    }
    const t = totals(bag, readCheckout());
    body.innerHTML = '<div class="pb-2">' + shipBar(t) + '</div><ul class="divide-y divide-line">' + bag.map(miniLine).join('') + '</ul>';
    foot.hidden = false;
    foot.innerHTML = '<div class="flex justify-between text-lg"><span>Subtotal</span><span class="tabular-nums" data-drawer-subtotal>' + price(t.subtotal) + '</span></div>' +
      '<p class="mt-1 text-sm text-muted">Shipping, any promo code and sales tax are worked out at checkout.</p>' +
      '<div class="mt-4 grid grid-cols-2 gap-3"><a href="bag.html" class="btn-line">View bag</a><a href="checkout.html" class="btn-ink">Checkout</a></div>';
  }
  function renderSavedDrawer() {
    const el = drawers['saved-drawer'];
    if (!el) return;
    const body = $('[data-drawer-body]', el), foot = $('[data-drawer-foot]', el);
    if (!saved.length) {
      body.innerHTML = '<p class="display text-2xl">Nothing saved yet.</p><p class="mt-2 text-muted">Tap the heart on any piece to keep it here while you decide.</p>' +
        '<a href="shop.html" class="btn-ink mt-6 w-full" data-focus-empty>Browse the shop</a>';
      foot.hidden = true;
      return;
    }
    body.innerHTML = '<ul class="divide-y divide-line">' + saved.map((s) => {
      const p = findProduct(s.id);
      const left = inStockSizes(p);
      return '<li class="flex gap-4 py-4"><a href="' + productUrl(p, s.color) + '" class="art block aspect-[5/6] w-20 shrink-0" style="background:' + groundFor(p, s.color) + '" tabindex="-1" aria-hidden="true">' + productArt(p, s.color) + '</a>' +
        '<div class="min-w-0 flex-1"><div class="flex justify-between gap-3"><a href="' + productUrl(p, s.color) + '" class="font-medium hover:text-indigo">' + escapeHtml(p.name) + '</a><span>' + price(p.price) + '</span></div>' +
        '<p class="mt-0.5 text-sm text-muted">' + escapeHtml(COLORS[s.color].label) + ' · ' + (left.length === 1 && left[0] === ONE_SIZE ? 'In stock' : 'In stock in ' + listText(left)) + '</p>' +
        '<div class="mt-2 flex gap-4 text-sm"><a href="' + productUrl(p, s.color) + '" class="link">Choose a size</a>' +
        '<button type="button" class="text-muted underline underline-offset-4 hover:text-alert" data-unsave="' + p.id + '">Remove<span class="sr-only"> ' + escapeHtml(p.name) + '</span></button></div></div></li>';
    }).join('') + '</ul>';
    foot.hidden = false;
    foot.innerHTML = '<p class="text-sm text-muted">' + plural(saved.length, 'piece', 'pieces') + ' saved on this device.</p>';
  }
  function renderBadges() {
    const n = bagCount();
    $$('[data-bag-count]').forEach((el) => {
      if (el.textContent !== String(n)) { el.textContent = n; el.classList.remove('badge-pop'); void el.offsetWidth; if (n) el.classList.add('badge-pop'); }
    });
    $$('[data-bag-open]').forEach((el) => el.setAttribute('aria-label', 'Bag, ' + plural(n, 'item', 'items')));
    const s = saved.length;
    $$('[data-saved-count]').forEach((el) => { el.textContent = s; el.hidden = !s; });
    $$('[data-saved-open]').forEach((el) => el.setAttribute('aria-label', 'Saved, ' + plural(s, 'piece', 'pieces')));
    $$('[data-save]').forEach((b) => {
      const on = isSaved(b.getAttribute('data-save'));
      b.setAttribute('aria-pressed', String(on));
    });
  }
  function initDrawers() {
    buildDrawer('bag-drawer', 'Your bag');
    buildDrawer('saved-drawer', 'Saved');
    bindQty(drawers['bag-drawer']);
    drawers['saved-drawer'].addEventListener('click', (e) => {
      const u = e.target.closest('[data-unsave]');
      if (u) { setSaved(saved.filter((s) => s.id !== u.getAttribute('data-unsave'))); focusAfterRemove(drawers['saved-drawer']); }
    });
    $$('[data-bag-open]').forEach((a) => {
      a.setAttribute('aria-controls', 'bag-drawer');
      a.setAttribute('aria-expanded', 'false');
      a.addEventListener('click', (e) => { e.preventDefault(); showDrawer('bag-drawer', a); });
    });
    $$('[data-saved-open]').forEach((a) => {
      a.setAttribute('aria-controls', 'saved-drawer');
      a.setAttribute('aria-expanded', 'false');
      a.addEventListener('click', (e) => { e.preventDefault(); showDrawer('saved-drawer', a); });
    });
    // Heart buttons anywhere on the page.
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-save]');
      if (!b) return;
      const p = findProduct(b.getAttribute('data-save'));
      if (!p) return;
      const on = toggleSaved(p.id, colorOf(p, b.getAttribute('data-color')));
      toast(on ? 'Saved ' + escapeHtml(p.name) + '. <button type="button" class="underline underline-offset-4" data-toast-saved>See saved</button>' : 'Removed ' + escapeHtml(p.name) + ' from saved.');
    });
    renderBagDrawer(); renderSavedDrawer(); renderBadges();
    bagListeners.push(renderBagDrawer, renderBadges);
    savedListeners.push(renderSavedDrawer, renderBadges);
  }

  let toastTimer = null;
  function toast(html) {
    let el = $('#toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.setAttribute('role', 'status');
      el.className = 'pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex justify-center px-4';
      el.innerHTML = '<p class="pointer-events-auto translate-y-4 bg-ink px-5 py-3 text-sm text-bone opacity-0 shadow-xl transition duration-300"></p>';
      document.body.appendChild(el);
      el.addEventListener('click', (e) => { if (e.target.closest('[data-toast-saved]')) showDrawer('saved-drawer', $('[data-saved-open]')); });
    }
    const p = $('p', el);
    p.innerHTML = html;
    p.classList.remove('translate-y-4', 'opacity-0');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => p.classList.add('translate-y-4', 'opacity-0'), 4000);
  }

  function reveal(root) {
    const items = $$('.reveal', root);
    if (!('IntersectionObserver' in window) || reduceMotion) { items.forEach((el) => el.classList.add('is-visible')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        // Reveal this one and everything above it, so a fast jump never leaves hidden content behind.
        const top = en.target.getBoundingClientRect().top;
        items.forEach((el) => { if (el.getBoundingClientRect().top <= top + 1) { el.classList.add('is-visible'); io.unobserve(el); } });
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach((el) => io.observe(el));
  }

  /* ------------------------------------------------------------------
   * 6. Product cards
   * ------------------------------------------------------------------ */
  function priceHtml(p) {
    return p.was
      ? '<span class="tabular-nums"><span class="sr-only">Sale price </span>' + price(p.price) + ' <s class="text-muted"><span class="sr-only">was </span>' + price(p.was) + '</s></span>'
      : '<span class="tabular-nums">' + price(p.price) + '</span>';
  }
  function productCard(p, opts) {
    const o = opts || {};
    const color = colorOf(p, o.color);
    const label = p.was ? 'Sale' : p.isNew ? 'New' : '';
    const sold = sizesOf(p).filter((s) => stockOf(p, s) === 0);
    const H = o.heading || 'h3';
    return '<article class="group/card relative" data-card="' + p.id + '">' +
      '<div class="relative">' +
      '<a href="' + productUrl(p, color) + '" class="art block aspect-[5/6] overflow-hidden transition duration-500" style="background:' + groundFor(p, color) + '" data-card-art tabindex="-1" aria-hidden="true">' +
      '<span class="block h-full w-full transition duration-700 ease-out group-hover/card:scale-[1.04]">' + productArt(p, color) + '</span></a>' +
      (label ? '<span class="absolute left-3 top-3 bg-paper px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] ' + (p.was ? 'text-alert' : 'text-indigo') + '">' + label + '</span>' : '') +
      '<button type="button" class="absolute right-2 top-2 grid h-11 w-11 place-items-center text-ink transition hover:text-indigo aria-pressed:text-indigo [&[aria-pressed=true]_path]:fill-current" data-save="' + p.id + '" data-color="' + color + '" aria-pressed="' + isSaved(p.id) + '" aria-label="Save ' + escapeHtml(p.name) + '">' +
      '<svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg></button></div>' +
      '<div class="mt-4 flex items-baseline justify-between gap-3"><' + H + ' class="text-[15px] font-medium"><a href="' + productUrl(p, color) + '" class="hover:text-indigo" data-card-link>' + escapeHtml(p.name) + '</a></' + H + '>' + priceHtml(p) + '</div>' +
      '<p class="mt-1 text-sm text-muted">' + escapeHtml(FABRICS[p.fabric].label) + (p.unisex ? ' · Unisex' : '') + (sold.length ? ' · Sold out in ' + escapeHtml(listText(sold)) : '') + '</p>' +
      '<div class="mt-3 flex gap-1.5" role="group" aria-label="Colors for ' + escapeHtml(p.name) + '">' + p.colors.map((c) =>
        '<button type="button" class="grid h-8 w-8 place-items-center rounded-full ring-1 ring-transparent transition hover:ring-line aria-pressed:ring-ink" data-card-color="' + c + '" aria-pressed="' + (c === color) + '" aria-label="' + escapeHtml(COLORS[c].label) + '">' +
        '<span class="h-5 w-5 rounded-full ring-1 ring-ink/15" style="background:' + COLORS[c].hex + '"></span></button>').join('') + '</div>' +
      '</article>';
  }
  // Color dots on cards swap the drawing and the links.
  function bindCards(root) {
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-card-color]');
      if (!b) return;
      const card = b.closest('[data-card]'), p = findProduct(card.getAttribute('data-card'));
      const c = colorOf(p, b.getAttribute('data-card-color'));
      $$('[data-card-color]', card).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      const art = $('[data-card-art]', card);
      art.style.background = groundFor(p, c);
      art.firstElementChild.innerHTML = productArt(p, c);
      art.href = productUrl(p, c);
      $('[data-card-link]', card).href = productUrl(p, c);
      $('[data-save]', card).setAttribute('data-color', c);
    });
  }

  /* ------------------------------------------------------------------
   * 7. Home and shared bits (season, status, art placeholders)
   * ------------------------------------------------------------------ */
  function lookById(id) { return LOOKS.find((l) => l.id === id) || LOOKS[0]; }
  function renderSeason() {
    const c = collections();
    const cur = c.current, next = c.next;
    $$('[data-season-label]').forEach((el) => { el.textContent = collectionLabel(cur); });
    $$('[data-season-title]').forEach((el) => { el.textContent = cur.season.title; });
    $$('[data-season-line]').forEach((el) => { el.textContent = cur.season.line; });
    $$('[data-next-drop]').forEach((el) => {
      el.textContent = collectionLabel(next) + ', ' + next.season.title + ', arrives ' + longDate(next.date) + '.';
    });
    const look = lookById(cur.season.look);
    $$('[data-season-art]').forEach((el) => { el.innerHTML = Art.figure(look); (el.closest('[data-season-panel]') || el).style.background = look.ground; });
    $$('[data-season-pieces]').forEach((el) => {
      el.innerHTML = look.items.map((it) => {
        const p = findProduct(it[0]);
        return p ? '<li><a href="' + productUrl(p, it[1]) + '" class="flex justify-between gap-4 hover:text-indigo"><span>' + escapeHtml(p.name) + ' <span class="text-muted">in ' + escapeHtml(COLORS[colorOf(p, it[1])].label) + '</span></span><span class="tabular-nums">' + price(p.price) + '</span></a></li>' : '';
      }).join('');
    });
    $$('[data-season-look-link]').forEach((el) => { el.href = 'lookbook.html#look-' + look.id; });
    $$('[data-season-look-title]').forEach((el) => { el.textContent = look.title; });
    $$('[data-season-palette]').forEach((el) => {
      el.innerHTML = cur.season.colors.map((k) => '<li class="flex items-center gap-2"><span class="h-4 w-4 rounded-full ring-1 ring-ink/15" style="background:' + COLORS[k].hex + '"></span>' + escapeHtml(COLORS[k].label) + '</li>').join('');
    });
  }
  function renderStatus() {
    const s = shopStatus();
    $$('[data-shop-status]').forEach((el) => {
      el.innerHTML = '<span class="inline-block h-2 w-2 rounded-full ' + (s.open ? 'bg-[#4c7a4f]' : 'bg-alert') + '" aria-hidden="true"></span> ' + escapeHtml(s.text) + (s.detail ? '<span class="text-muted"> · ' + escapeHtml(s.detail) + '</span>' : '');
    });
  }
  function fillArt() {
    // <div data-art="product-id" data-color="rust"> → that product's drawing.
    $$('[data-art]').forEach((el) => {
      const p = findProduct(el.getAttribute('data-art'));
      if (!p) return;
      const c = colorOf(p, el.getAttribute('data-color'));
      el.innerHTML = productArt(p, c);
      if (el.hasAttribute('data-ground')) el.style.background = groundFor(p, c);
    });
    // <div data-swatch="linen" data-color="natural"> → a fabric swatch.
    $$('[data-swatch]').forEach((el) => {
      const f = el.getAttribute('data-swatch'), c = el.getAttribute('data-color');
      if (has(FABRICS, f)) el.innerHTML = Art.swatch(FABRICS[f].weave, has(COLORS, c) ? COLORS[c].hex : COLORS.natural.hex);
    });
    // <div data-figure="look-id"> → that lookbook figure.
    $$('[data-figure]').forEach((el) => {
      const l = LOOKS.find((x) => x.id === el.getAttribute('data-figure'));
      if (l) { el.innerHTML = Art.figure(l); if (el.hasAttribute('data-ground')) el.style.background = l.ground; }
    });
  }
  function initHome() {
    const grid = $('[data-new-arrivals]');
    if (grid) {
      grid.innerHTML = PRODUCTS.filter((p) => p.isNew).slice(0, 4).map((p, i) => '<div class="reveal' + (i % 2 ? ' lg:mt-20' : '') + '">' + productCard(p) + '</div>').join('');
      bindCards(grid);
      reveal(grid);
    }
    $$('[data-category-count]').forEach((el) => {
      const k = el.getAttribute('data-category-count');
      if (has(CATEGORIES, k)) el.textContent = plural(PRODUCTS.filter((p) => p.category === k).length, 'piece', 'pieces');
    });
  }

  /* ------------------------------------------------------------------
   * 8. Shop: category, color and size filters, sort, all in the URL
   *    shop.html?category=dresses&color=rust,blush&size=M&sort=price-asc
   * ------------------------------------------------------------------ */
  const SORTS = {
    featured: { label: 'Featured', fn: null },
    new: { label: 'New first', fn: (a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0) },
    'price-asc': { label: 'Price, low to high', fn: (a, b) => a.price - b.price },
    'price-desc': { label: 'Price, high to low', fn: (a, b) => b.price - a.price },
    name: { label: 'Name, A to Z', fn: (a, b) => a.name.localeCompare(b.name) }
  };
  const ALL_SIZES = SIZES.concat([ONE_SIZE]);
  function initShop() {
    const grid = $('[data-results]');
    if (!grid) return;
    const state = { category: '', colors: [], sizes: [], sort: 'featured' };
    function fromUrl() {
      const q = urlParams();
      const cat = (q.get('category') || '').toLowerCase();
      state.category = has(CATEGORIES, cat) ? cat : '';
      state.colors = (q.get('color') || '').toLowerCase().split(',').filter((c, i, a) => has(COLORS, c) && a.indexOf(c) === i);
      state.sizes = (q.get('size') || '').split(',').map((s) => (s.toLowerCase() === 'one-size' ? ONE_SIZE : s.toUpperCase())).filter((s, i, a) => ALL_SIZES.indexOf(s) !== -1 && a.indexOf(s) === i);
      const sort = (q.get('sort') || '').toLowerCase();
      state.sort = has(SORTS, sort) ? sort : 'featured';
    }
    function toUrl() {
      const q = new URLSearchParams();
      if (state.category) q.set('category', state.category);
      if (state.colors.length) q.set('color', state.colors.join(','));
      if (state.sizes.length) q.set('size', state.sizes.map((s) => (s === ONE_SIZE ? 'one-size' : s)).join(','));
      if (state.sort !== 'featured') q.set('sort', state.sort);
      const s = q.toString();
      try { history.replaceState(null, '', location.pathname + (s ? '?' + s.replace(/%2C/g, ',') : '')); } catch (e) { /* file:// in some browsers */ }
    }
    const cats = $('[data-filter-categories]'), colors = $('[data-filter-colors]'), sizes = $('[data-filter-sizes]'), sort = $('#sort');
    cats.innerHTML = [['', 'Everything']].concat(Object.keys(CATEGORIES).map((k) => [k, CATEGORIES[k].label])).map((c) =>
      '<li><label class="flex cursor-pointer items-center justify-between gap-3 py-1.5 text-[15px] hover:text-indigo has-[:checked]:font-semibold has-[:checked]:text-indigo has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-indigo">' +
      '<span class="flex items-center gap-3"><input type="radio" name="category" value="' + c[0] + '" class="sr-only">' + escapeHtml(c[1]) + '</span>' +
      '<span class="text-sm tabular-nums text-muted">' + (c[0] ? PRODUCTS.filter((p) => p.category === c[0]).length : PRODUCTS.length) + '</span></label></li>').join('');
    colors.innerHTML = Object.keys(COLORS).map((k) =>
      '<button type="button" class="chip" data-filter-color="' + k + '" aria-pressed="false"><span class="h-4 w-4 rounded-full ring-1 ring-ink/20" style="background:' + COLORS[k].hex + '"></span>' + escapeHtml(COLORS[k].label) + '</button>').join('');
    sizes.innerHTML = ALL_SIZES.map((s) => '<button type="button" class="chip min-w-12 justify-center" data-filter-size="' + escapeHtml(s) + '" aria-pressed="false">' + escapeHtml(s) + '</button>').join('');
    sort.innerHTML = Object.keys(SORTS).map((k) => '<option value="' + k + '">' + SORTS[k].label + '</option>').join('');

    function matches(p) {
      if (state.category && p.category !== state.category) return false;
      if (state.colors.length && !p.colors.some((c) => state.colors.indexOf(c) !== -1)) return false;
      if (state.sizes.length && !state.sizes.some((s) => stockOf(p, s) > 0)) return false;
      return true;
    }
    function render(fromUser) {
      $$('input[name="category"]', cats).forEach((r) => { r.checked = r.value === state.category; });
      $$('[data-filter-color]', colors).forEach((b) => b.setAttribute('aria-pressed', String(state.colors.indexOf(b.getAttribute('data-filter-color')) !== -1)));
      $$('[data-filter-size]', sizes).forEach((b) => b.setAttribute('aria-pressed', String(state.sizes.indexOf(b.getAttribute('data-filter-size')) !== -1)));
      sort.value = state.sort;
      let list = PRODUCTS.filter(matches);
      if (SORTS[state.sort].fn) list = list.slice().sort(SORTS[state.sort].fn);
      grid.innerHTML = list.map((p) => '<li>' + productCard(p, { color: p.colors.find((c) => state.colors.indexOf(c) !== -1) }) + '</li>').join('');
      $('[data-empty]').hidden = list.length > 0;
      const title = state.category ? CATEGORIES[state.category].label : 'Everything';
      $$('[data-shop-title]').forEach((el) => { el.textContent = title; });
      $('[data-result-count]').textContent = plural(list.length, 'piece', 'pieces');
      const active = (state.category ? 1 : 0) + state.colors.length + state.sizes.length;
      $$('[data-clear-filters]').forEach((b) => { b.hidden = !active; });
      $$('[data-filter-count]').forEach((el) => { el.textContent = active ? '(' + active + ')' : ''; });
      if (fromUser) toUrl();
    }
    cats.addEventListener('change', (e) => { state.category = e.target.value; render(true); });
    colors.addEventListener('click', (e) => {
      const b = e.target.closest('[data-filter-color]');
      if (!b) return;
      const k = b.getAttribute('data-filter-color'), i = state.colors.indexOf(k);
      if (i === -1) state.colors.push(k); else state.colors.splice(i, 1);
      render(true);
    });
    sizes.addEventListener('click', (e) => {
      const b = e.target.closest('[data-filter-size]');
      if (!b) return;
      const k = b.getAttribute('data-filter-size'), i = state.sizes.indexOf(k);
      if (i === -1) state.sizes.push(k); else state.sizes.splice(i, 1);
      render(true);
    });
    sort.addEventListener('change', () => { state.sort = has(SORTS, sort.value) ? sort.value : 'featured'; render(true); });
    $$('[data-clear-filters]').forEach((b) => b.addEventListener('click', () => {
      state.category = ''; state.colors = []; state.sizes = [];
      render(true);
      $('#results-title').focus();
    }));
    const toggle = $('[data-filters-toggle]'), panel = $('#filters');
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      panel.classList.toggle('hidden', !open);
    });
    bindCards(grid);
    fromUrl();
    render(false);
    // Back/forward and a restored page: the URL is the truth.
    afterRestore(() => { fromUrl(); render(false); });
  }

  /* ------------------------------------------------------------------
   * 9. Product page: product.html?id=atwater-shirt&color=ink
   * ------------------------------------------------------------------ */
  function sizeChartHtml() {
    return '<table class="w-full min-w-[30rem] text-left text-sm"><caption class="sr-only">Body measurements in inches</caption><thead><tr class="border-b border-ink">' +
      '<th scope="col" class="py-2 pr-4 font-semibold">Size</th><th scope="col" class="py-2 pr-4 font-semibold">US numeric</th><th scope="col" class="py-2 pr-4 font-semibold">Bust (in.)</th><th scope="col" class="py-2 pr-4 font-semibold">Waist (in.)</th><th scope="col" class="py-2 font-semibold">Hip (in.)</th></tr></thead><tbody>' +
      SIZES.map((s) => { const r = SIZE_CHART[s]; return '<tr class="border-b border-line"><th scope="row" class="py-2.5 pr-4 font-semibold">' + s + '</th><td class="py-2.5 pr-4 tabular-nums">' + r.numeric + '</td><td class="py-2.5 pr-4 tabular-nums">' + r.bust + '</td><td class="py-2.5 pr-4 tabular-nums">' + r.waist + '</td><td class="py-2.5 tabular-nums">' + r.hip + '</td></tr>'; }).join('') +
      '</tbody></table>';
  }
  function looksWith(id) { return LOOKS.filter((l) => l.items.some((it) => it[0] === id)); }
  function initProduct() {
    const q = urlParams();
    const rawId = q.get('id');
    const p = rawId === null ? PRODUCTS[0] : findProduct(rawId);
    // Only one of the two views stays in the page, so there is always exactly one <h1>.
    if (!p) {
      $('[data-product]').remove();
      $('[data-product-missing]').hidden = false;
      document.title = 'Piece not found — Hemlowe';
      return;
    }
    $('[data-product-missing]').remove();
    let color = colorOf(p, (q.get('color') || '').toLowerCase());
    let size = sizesOf(p).length === 1 && stockOf(p, sizesOf(p)[0]) > 0 ? sizesOf(p)[0] : '';
    const wantSize = (q.get('size') || '').toUpperCase();
    if (sizesOf(p).indexOf(wantSize) !== -1 && stockOf(p, wantSize) > 0) size = wantSize;
    let view = 'front';
    const cat = CATEGORIES[p.category], fab = FABRICS[p.fabric];

    document.title = p.name + ' — ' + FABRICS[p.fabric].label + ' ' + cat.label.toLowerCase() + ' — Hemlowe';
    const meta = $('meta[name="description"]');
    if (meta) meta.setAttribute('content', p.blurb);
    $$('[data-p-name]').forEach((el) => { el.textContent = p.name; });
    $('[data-p-category]').textContent = cat.label;
    $('[data-p-category]').href = 'shop.html?category=' + p.category;
    $('[data-p-price]').innerHTML = priceHtml(p) + (p.was ? ' <span class="ml-2 text-sm text-alert">Last of the run. The promo code doesn’t apply.</span>' : '');
    $('[data-p-blurb]').textContent = p.blurb;
    $('[data-p-tag]').textContent = fab.label + (p.unisex ? ' · Unisex' : '') + (p.isNew ? ' · New this season' : '');
    $('[data-p-fit]').textContent = p.fit;
    $('[data-p-length]').textContent = p.length;
    $('[data-p-fabric]').textContent = fab.label + ', ' + fab.weight + '. ' + fab.from + '.';
    $('[data-p-care]').innerHTML = p.care.map((c) => '<li>' + escapeHtml(c) + '</li>').join('');
    $('[data-p-details]').innerHTML = p.details.concat([SHOP.studio]).map((c) => '<li>' + escapeHtml(c) + '</li>').join('');
    $('[data-p-sizeguide-wrap]').hidden = sizesOf(p)[0] === ONE_SIZE;

    const main = $('[data-p-art]'), thumbs = $('[data-p-thumbs]');
    const VIEWS = {
      front: { label: 'Front', draw: () => productArt(p, color) },
      detail: { label: 'Detail', draw: () => productArt(p, color).replace('viewBox="0 0 300 360"', 'viewBox="80 30 140 168"') },
      fabric: { label: 'Fabric', draw: () => Art.swatch(fab.weave, COLORS[color].hex) }
    };
    function renderArt() {
      main.style.background = groundFor(p, color);
      main.innerHTML = '<div class="h-full w-full ' + (view === 'fabric' ? 'p-[12%]' : '') + '">' + VIEWS[view].draw() + '</div>';
      main.setAttribute('aria-label', p.name + ' in ' + COLORS[color].label + ', ' + VIEWS[view].label.toLowerCase() + ' view');
      thumbs.innerHTML = Object.keys(VIEWS).map((k) =>
        '<button type="button" class="art group/t relative block aspect-[5/6] w-full ring-1 ring-transparent transition hover:ring-line aria-pressed:ring-ink" style="background:' + groundFor(p, color) + '" data-view="' + k + '" aria-pressed="' + (k === view) + '" aria-label="' + VIEWS[k].label + ' view">' +
        '<span class="block h-full w-full ' + (k === 'fabric' ? 'p-[14%]' : '') + '">' + VIEWS[k].draw() + '</span></button>').join('');
    }
    thumbs.addEventListener('click', (e) => {
      const b = e.target.closest('[data-view]');
      if (!b) return;
      view = b.getAttribute('data-view');
      renderArt();
      $('[data-view="' + view + '"]', thumbs).focus();
    });

    const colorsBox = $('[data-p-colors]');
    colorsBox.innerHTML = p.colors.map((c) =>
      '<label class="grid h-11 w-11 cursor-pointer place-items-center rounded-full ring-1 ring-transparent transition hover:ring-line has-[:checked]:ring-2 has-[:checked]:ring-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-indigo">' +
      '<input type="radio" name="color" value="' + c + '" class="sr-only"><span class="h-8 w-8 rounded-full ring-1 ring-ink/20" style="background:' + COLORS[c].hex + '"></span><span class="sr-only">' + escapeHtml(COLORS[c].label) + '</span></label>').join('');
    const sizesBox = $('[data-p-sizes]');
    sizesBox.innerHTML = sizesOf(p).map((s) => {
      const left = stockOf(p, s);
      return '<label class="relative flex h-12 min-w-14 cursor-pointer items-center justify-center border border-line bg-paper px-3 text-sm transition hover:border-ink has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-bone has-[:disabled]:cursor-not-allowed has-[:disabled]:text-muted has-[:disabled]:line-through has-[:disabled]:hover:border-line has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-indigo">' +
        '<input type="radio" name="size" value="' + escapeHtml(s) + '" class="sr-only"' + (left ? '' : ' disabled') + '>' + escapeHtml(s) + (left ? '' : '<span class="sr-only">, sold out</span>') + '</label>';
    }).join('');
    const sizeErr = $('[data-p-size-error]'), note = $('[data-p-size-note]'), addBtn = $('[data-add]'), saveBtn = $('[data-p-save]');
    function render() {
      $$('input[name="color"]', colorsBox).forEach((r) => { r.checked = r.value === color; });
      $$('input[name="size"]', sizesBox).forEach((r) => { r.checked = r.value === size; });
      $('[data-p-color-label]').textContent = COLORS[color].label;
      const sold = sizesOf(p).filter((s) => !stockOf(p, s));
      if (size) {
        const left = stockOf(p, size);
        note.textContent = left <= 2 ? 'Only ' + left + ' left in ' + size + '.' : 'In stock in ' + size + ', ready to ship.';
      } else {
        note.textContent = sold.length ? 'Sold out in ' + listText(sold) + '. We cut new runs each season.' : 'Every size is in stock.';
      }
      saveBtn.setAttribute('data-save', p.id);
      saveBtn.setAttribute('data-color', color);
      saveBtn.setAttribute('aria-pressed', String(isSaved(p.id)));
      renderArt();
      try { history.replaceState(null, '', location.pathname + '?id=' + encodeURIComponent(p.id) + (color !== p.colors[0] ? '&color=' + color : '')); } catch (e) { /* ignore */ }
    }
    colorsBox.addEventListener('change', (e) => { color = colorOf(p, e.target.value); render(); });
    sizesBox.addEventListener('change', (e) => {
      const s = e.target.value;
      size = sizesOf(p).indexOf(s) !== -1 && stockOf(p, s) > 0 ? s : '';
      sizeErr.textContent = '';
      render();
    });
    addBtn.addEventListener('click', () => {
      if (!size) {
        sizeErr.textContent = 'Choose a size first.';
        const first = $('input[name="size"]:not([disabled])', sizesBox);
        if (first) first.focus();
        return;
      }
      const added = addToBag(p.id, color, size, 1);
      if (!added) { toast('You already have all we have of ' + escapeHtml(p.name) + ' in ' + escapeHtml(size) + ' in your bag.'); return; }
      showDrawer('bag-drawer', addBtn);
    });

    // Size guide dialog
    const dlg = $('#size-guide');
    $('[data-size-chart]', dlg).innerHTML = sizeChartHtml();
    $('[data-size-guide-note]', dlg).textContent = p.name + ': ' + p.fit;
    $$('[data-size-guide-open]').forEach((b) => b.addEventListener('click', () => { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }));
    $$('[data-size-guide-close]', dlg).forEach((b) => b.addEventListener('click', () => dlg.close()));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

    // Complete the look, and the looks it appears in
    const pairs = p.pairs.map(findProduct).filter(Boolean);
    const pairBox = $('[data-p-pairs]');
    pairBox.innerHTML = pairs.map((x) => '<li>' + productCard(x) + '</li>').join('');
    bindCards(pairBox);
    const looks = looksWith(p.id);
    const lookBox = $('[data-p-looks]');
    lookBox.hidden = !looks.length;
    if (looks.length) {
      $('[data-p-looks-list]').innerHTML = looks.map((l) => '<li><a href="lookbook.html#look-' + l.id + '" class="group/l flex items-center gap-4"><span class="art block h-28 w-16 shrink-0" style="background:' + l.ground + '">' + Art.figure(l) + '</span>' +
        '<span><span class="block text-xs uppercase tracking-[0.2em] text-muted">Look ' + pad(LOOKS.indexOf(l) + 1) + '</span><span class="display block text-2xl group-hover/l:text-indigo">' + escapeHtml(l.title) + '</span></span></a></li>').join('');
    }
    render();
    afterRestore(render);
  }

  /* ------------------------------------------------------------------
   * 10. Bag page
   * ------------------------------------------------------------------ */
  function shipOptionsHtml(t, current, name) {
    return Object.keys(SHIPPING).map((k) => {
      const m = SHIPPING[k];
      const cost = k === 'pickup' ? 'Free' : m.free && t.merch >= FREE_SHIPPING ? 'Free' : price(m.price);
      return '<label class="flex cursor-pointer items-start gap-3 border border-line bg-paper p-4 transition hover:border-ink has-[:checked]:border-ink has-[:checked]:shadow-[inset_0_0_0_1px_var(--color-ink)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-indigo">' +
        '<input type="radio" name="' + name + '" value="' + k + '" class="mt-1 accent-[#1e1f29]"' + (k === current ? ' checked' : '') + '>' +
        '<span class="flex-1"><span class="flex justify-between gap-3 font-medium"><span>' + escapeHtml(m.label) + '</span><span class="tabular-nums">' + cost + '</span></span>' +
        '<span class="block text-sm text-muted">' + escapeHtml(k === 'pickup' ? SHOP.street + ', ' + SHOP.city + '. ' + m.note : m.note + (m.free ? ', free over ' + price(FREE_SHIPPING) : '')) + '</span></span></label>';
    }).join('');
  }
  function summaryRows(t, co, taxNote) {
    const row = (a, b, cls) => '<div class="flex justify-between gap-4 ' + (cls || '') + '"><dt>' + a + '</dt><dd class="tabular-nums">' + b + '</dd></div>';
    return row('Subtotal', price(t.subtotal)) +
      (t.discount ? row('Promo ' + escapeHtml(PROMO.code) + ' (' + PROMO.percent + '% off full price)', '−' + price(t.discount), 'text-indigo') : '') +
      row('Shipping: ' + escapeHtml(SHIPPING[co.ship].label), t.shipping ? price(t.shipping) : 'Free') +
      row(co.state && co.state !== TAX.state ? 'Sales tax' : escapeHtml(TAX.label), t.taxKnown ? (t.tax ? price(t.tax) : '$0') : taxNote) +
      '<div class="mt-2 flex justify-between gap-4 border-t border-ink pt-4 text-lg font-semibold"><dt>' + (t.taxKnown ? 'Total' : 'Estimated total') + '</dt><dd class="tabular-nums" data-total>' + price(t.total) + '</dd></div>';
  }
  function initBag() {
    const root = $('[data-bag-page]');
    if (!root) return;
    const linesBox = $('[data-bag-lines]'), side = $('[data-bag-summary]'), empty = $('[data-bag-empty]'), filled = $('[data-bag-filled]');
    const shipBox = $('[data-ship-options]'), promoForm = $('[data-promo-form]'), promoInput = $('#promo-code'), promoMsg = $('[data-promo-msg]');
    function line(l) {
      const p = findProduct(l.id);
      return '<li class="grid grid-cols-[6.5rem_1fr] gap-5 py-6 sm:grid-cols-[8.5rem_1fr]">' +
        '<a href="' + productUrl(p, l.color) + '" class="art block aspect-[5/6]" style="background:' + groundFor(p, l.color) + '" tabindex="-1" aria-hidden="true">' + productArt(p, l.color) + '</a>' +
        '<div class="flex min-w-0 flex-col"><div class="flex flex-wrap justify-between gap-x-4 gap-y-1"><h2 class="text-lg font-medium"><a href="' + productUrl(p, l.color) + '" class="hover:text-indigo">' + escapeHtml(p.name) + '</a></h2>' +
        '<p class="tabular-nums">' + price(p.price * l.qty) + '</p></div>' +
        '<p class="mt-1 text-sm text-muted">' + escapeHtml(COLORS[l.color].label) + ' · Size ' + escapeHtml(l.size) + ' · ' + price(p.price) + ' each' + (p.was ? ' · Sale' : '') + '</p>' +
        (stockOf(p, l.size) <= 2 ? '<p class="mt-1 text-sm text-alert">Only ' + stockOf(p, l.size) + ' left in ' + escapeHtml(l.size) + '.</p>' : '') +
        '<div class="mt-auto flex flex-wrap items-center gap-5 pt-4">' + stepper(lineKey(l), l.qty, maxQty(p, l.size)) +
        '<button type="button" class="text-sm underline underline-offset-4 hover:text-alert" data-remove="' + escapeHtml(lineKey(l)) + '">Remove<span class="sr-only"> ' + escapeHtml(p.name) + '</span></button>' +
        '<button type="button" class="text-sm underline underline-offset-4 hover:text-indigo" data-move-saved="' + escapeHtml(lineKey(l)) + '">Save for later<span class="sr-only">: ' + escapeHtml(p.name) + '</span></button></div></div></li>';
    }
    function render() {
      const co = readCheckout();
      empty.hidden = bag.length > 0;
      filled.hidden = !bag.length;
      $$('[data-bag-heading-count]').forEach((el) => { el.textContent = bag.length ? '(' + bagCount() + ')' : ''; });
      // Clear the old lines, so nothing hidden is left to take focus.
      if (!bag.length) { linesBox.innerHTML = ''; return; }
      const t = totals(bag, co);
      linesBox.innerHTML = bag.map(line).join('');
      $('[data-bag-ship]').innerHTML = shipBar(t);
      const focused = document.activeElement && document.activeElement.name === 'ship' ? document.activeElement.value : null;
      shipBox.innerHTML = shipOptionsHtml(t, co.ship, 'ship');
      if (focused) $('input[value="' + focused + '"]', shipBox).focus();
      const applied = co.promo === PROMO.code;
      promoForm.hidden = applied;
      $('[data-promo-applied]').hidden = !applied;
      $('[data-promo-applied-text]').textContent = PROMO.code + ': ' + PROMO.note + (applied && !t.eligible ? '. Nothing in your bag is full price yet.' : '.');
      side.innerHTML = summaryRows(t, co, 'At checkout');
    }
    bindQty(linesBox);
    linesBox.addEventListener('click', (e) => {
      const m = e.target.closest('[data-move-saved]');
      if (!m) return;
      const l = bag.find((x) => lineKey(x) === m.getAttribute('data-move-saved'));
      if (!l) return;
      if (!isSaved(l.id)) toggleSaved(l.id, l.color);
      setQty(lineKey(l), 0);
      toast('Moved ' + escapeHtml(findProduct(l.id).name) + ' to saved.');
      focusAfterRemove(linesBox);
    });
    shipBox.addEventListener('change', (e) => { if (has(SHIPPING, e.target.value)) { saveCheckout({ ship: e.target.value }); render(); } });
    promoForm.setAttribute('novalidate', '');
    promoForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const code = promoInput.value.trim().toUpperCase();
      if (!code) { showError(promoInput, 'Enter a promo code.'); promoInput.focus(); return; }
      if (code !== PROMO.code) { showError(promoInput, 'That code isn’t valid. Check the spelling, or ask us at ' + SHOP.email + '.'); promoInput.focus(); return; }
      showError(promoInput, '');
      promoInput.value = '';
      saveCheckout({ promo: PROMO.code });
      render();
      promoMsg.textContent = 'Promo code ' + PROMO.code + ' applied.';
      $('[data-promo-remove]').focus();
    });
    $('[data-promo-remove]').addEventListener('click', () => {
      saveCheckout({ promo: '' });
      render();
      promoMsg.textContent = 'Promo code removed.';
      promoInput.focus();
    });
    bagListeners.push(render);
    render();
    afterRestore(render);
  }

  /* ------------------------------------------------------------------
   * 11. Checkout. No payment is taken: the form validates, then shows
   *     the order confirmation and empties the bag.
   * ------------------------------------------------------------------ */
  const STATES = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware',
    DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas',
    KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi',
    MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York',
    NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island',
    SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington',
    WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming' };
  // Business days skip weekends and the days the shop is closed for a holiday.
  function addBusinessDays(iso, n) {
    let d = iso, left = n;
    while (left > 0) {
      d = addDays(d, 1);
      const dow = dayOf(d), info = dayInfo(d);
      if (dow !== 0 && dow !== 6 && !(info.closed && info.closed !== 'regular day off')) left--;
    }
    return d;
  }
  function nextOpenDay(iso) {
    let d = iso;
    for (let i = 0; i < 15; i++) { d = addDays(d, 1); if (!dayInfo(d).closed) return d; }
    return d;
  }
  function etaText(ship) {
    const today = shopNow().date, m = SHIPPING[ship];
    if (ship === 'pickup') return 'Ready to pick up from ' + longDate(nextOpenDay(today)) + ' at ' + SHOP.street + '.';
    const a = addBusinessDays(today, m.days[0]), b = addBusinessDays(today, m.days[1]);
    return a === b ? 'Arrives ' + longDate(a) + '.' : 'Arrives between ' + shortDate(a) + ' and ' + shortDate(b) + '.';
  }
  function orderNumber() { return 'HL-' + (100000 + Math.floor(Math.random() * 900000)); }
  function summaryLines(lines) {
    return '<ul class="divide-y divide-line">' + lines.map((l) => {
      const p = findProduct(l.id);
      return '<li class="flex items-center gap-4 py-3"><span class="art relative block aspect-[5/6] w-14 shrink-0" style="background:' + groundFor(p, l.color) + '">' + productArt(p, l.color) +
        '<span class="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[11px] text-bone">' + l.qty + '</span></span>' +
        '<span class="min-w-0 flex-1 text-sm"><span class="block font-medium">' + escapeHtml(p.name) + '</span><span class="text-muted">' + escapeHtml(COLORS[l.color].label) + ' · ' + escapeHtml(l.size) + ' · Qty ' + l.qty + '</span></span>' +
        '<span class="text-sm tabular-nums">' + price(p.price * l.qty) + '</span></li>';
    }).join('') + '</ul>';
  }
  function initCheckout() {
    const form = $('#checkout-form');
    if (!form) return;
    const stateSel = $('#co-state');
    stateSel.innerHTML = Object.keys(STATES).map((k) => '<option value="' + k + '"' + (k === TAX.state ? ' selected' : '') + '>' + STATES[k] + '</option>').join('');
    const shipBox = $('[data-co-ship]'), addr = $('[data-address]'), pickup = $('[data-pickup-info]'), sum = $('[data-co-summary]');
    function state() { return { ship: readCheckout().ship, promo: readCheckout().promo, state: readCheckout().ship === 'pickup' ? TAX.state : stateSel.value } ; }
    function render() {
      const empty = !bag.length;
      $('[data-co-empty]').hidden = !empty;
      $('[data-co-main]').hidden = empty;
      if (empty) {
        const last = read(KEYS.lastOrder);
        const lastBox = $('[data-co-last]');
        lastBox.hidden = !(last && typeof last.number === 'string' && /^HL-\d{6}$/.test(last.number));
        if (!lastBox.hidden) lastBox.textContent = 'Your last order on this device was ' + last.number + '.';
        return;
      }
      const s = state(), t = totals(bag, s);
      const focused = document.activeElement && document.activeElement.name === 'co-ship' ? document.activeElement.value : null;
      shipBox.innerHTML = shipOptionsHtml(t, s.ship, 'co-ship');
      if (focused) $('input[value="' + focused + '"]', shipBox).focus();
      addr.hidden = s.ship === 'pickup';
      pickup.hidden = s.ship !== 'pickup';
      $('[data-co-eta]').textContent = etaText(s.ship);
      sum.innerHTML = summaryLines(bag) + '<dl class="mt-4 space-y-2 border-t border-line pt-4 text-[15px]">' + summaryRows(t, s, '$0') + '</dl>' +
        (t.discount ? '' : '<p class="mt-3 text-sm text-muted">Have a promo code? Add it <a href="bag.html" class="link">in your bag</a>.</p>');
      $('[data-co-pay]').textContent = 'Place order · ' + price(t.total);
    }
    shipBox.addEventListener('change', (e) => { if (has(SHIPPING, e.target.value)) { saveCheckout({ ship: e.target.value }); render(); } });
    stateSel.addEventListener('change', render);
    // Card number in groups of four, expiry as MM / YY.
    const card = $('#co-card'), exp = $('#co-exp');
    card.addEventListener('input', () => { const d = card.value.replace(/\D/g, '').slice(0, 16); card.value = d.replace(/(\d{4})(?=\d)/g, '$1 '); });
    exp.addEventListener('input', (e) => {
      if (e.inputType && e.inputType.indexOf('delete') === 0) return;
      const d = exp.value.replace(/\D/g, '').slice(0, 4);
      exp.value = d.length > 2 ? d.slice(0, 2) + ' / ' + d.slice(2) : d;
    });
    setupValidation(form, () => {
      const s = state(), t = totals(bag, s), lines = bag.slice();
      const first = cleanText($('#co-first').value, 40).split(/\s+/)[0] || cleanText($('#co-card-name').value, 60).split(/\s+/)[0];
      const number = orderNumber();
      write(KEYS.lastOrder, { number: number, date: shopNow().date, total: t.total, ship: s.ship, count: t.count });
      const done = $('[data-co-done]');
      $('[data-co-title]').textContent = 'Thank you' + (first ? ', ' + first : '') + '.';
      $('[data-co-number]').textContent = number;
      $('[data-co-done-eta]').textContent = etaText(s.ship);
      $('[data-co-done-email]').textContent = cleanText($('#co-email').value, 120);
      $('[data-co-done-lines]').innerHTML = summaryLines(lines) + '<dl class="mt-4 space-y-2 border-t border-line pt-4 text-[15px]">' + summaryRows(t, s, '$0') + '</dl>';
      $('[data-co-main]').hidden = true;
      $('[data-co-steps]').hidden = true;
      done.hidden = false;
      saveCheckout({ promo: '' });
      saveBag([]);
      const title = $('[data-co-title]');
      title.setAttribute('tabindex', '-1');
      title.focus();
      window.scrollTo(0, 0);
    });
    bagListeners.push(() => { if ($('[data-co-done]').hidden) render(); });
    render();
    afterRestore(render);
  }

  /* ------------------------------------------------------------------
   * 12. Lookbook and about
   * ------------------------------------------------------------------ */
  function initLookbook() {
    const box = $('[data-looks]');
    if (!box) return;
    box.innerHTML = LOOKS.map((l, i) => {
      const flip = i % 2 === 1;
      const items = l.items.map((it) => { const p = findProduct(it[0]); return p ? { p: p, c: colorOf(p, it[1]) } : null; }).filter(Boolean);
      const total = items.reduce((n, x) => n + x.p.price, 0);
      return '<article id="look-' + l.id + '" class="reveal grid scroll-mt-28 gap-8 lg:grid-cols-12 lg:items-end lg:gap-12" aria-labelledby="look-' + l.id + '-title">' +
        '<div class="art relative aspect-[4/5] lg:col-span-6 ' + (flip ? 'lg:order-2 lg:col-start-7' : '') + (i % 3 === 2 ? ' lg:col-span-5' : '') + '" style="background:' + l.ground + '">' +
        '<div class="absolute inset-x-0 bottom-0 top-[6%]">' + Art.figure(l) + '</div>' +
        '<span class="display absolute left-5 top-4 text-6xl text-ink/80 sm:text-7xl" aria-hidden="true">' + pad(i + 1) + '</span></div>' +
        '<div class="lg:col-span-5 ' + (flip ? 'lg:order-1 lg:col-start-1 lg:text-right' : 'lg:col-start-8') + '">' +
        '<p class="kicker">Look ' + pad(i + 1) + '</p><h2 id="look-' + l.id + '-title" class="display mt-3 text-5xl sm:text-6xl">' + escapeHtml(l.title) + '</h2>' +
        '<p class="mt-4 text-lg leading-relaxed text-muted">' + escapeHtml(l.note) + '</p>' +
        '<ul class="mt-6 divide-y divide-line border-y border-line">' + items.map((x) =>
          '<li><a href="' + productUrl(x.p, x.c) + '" class="flex items-center gap-4 py-3 hover:text-indigo ' + (flip ? 'lg:flex-row-reverse' : '') + '"><span class="h-4 w-4 shrink-0 rounded-full ring-1 ring-ink/20" style="background:' + COLORS[x.c].hex + '"></span>' +
          '<span class="flex-1">' + escapeHtml(x.p.name) + ' <span class="text-muted">in ' + escapeHtml(COLORS[x.c].label) + '</span></span><span class="tabular-nums">' + price(x.p.price) + '</span></a></li>').join('') + '</ul>' +
        '<p class="mt-3 text-sm text-muted">' + plural(items.length, 'piece', 'pieces') + ', ' + price(total) + ' together.</p></div></article>';
    }).join('');
    reveal(box);
    if (location.hash && /^#look-[a-z-]+$/.test(location.hash)) {
      const target = document.getElementById(location.hash.slice(1));
      if (target) { target.classList.add('is-visible'); target.scrollIntoView(); }
    }
  }
  function initAbout() {
    const team = $('[data-team]');
    if (team) {
      team.innerHTML = TEAM.map((t) => '<li class="reveal"><div class="art aspect-square w-32 overflow-hidden rounded-full bg-oat sm:w-36">' + Art.portrait(t) + '</div>' +
        '<h3 class="display mt-5 text-3xl">' + escapeHtml(t.name) + '</h3><p class="mt-1 text-[12px] font-semibold uppercase tracking-[0.2em] text-indigo">' + escapeHtml(t.role) + '</p>' +
        '<p class="mt-3 leading-relaxed text-muted">' + escapeHtml(t.bio) + '</p></li>').join('');
      reveal(team);
    }
    const mats = $('[data-materials]');
    if (mats) {
      mats.innerHTML = Object.keys(FABRICS).map((k) => {
        const f = FABRICS[k], used = PRODUCTS.filter((p) => p.fabric === k);
        if (!used.length) return '';
        return '<li class="reveal grid grid-cols-[5.5rem_1fr] gap-5"><div class="art aspect-square">' + Art.swatch(f.weave, COLORS[used[0].colors[0]].hex) + '</div>' +
          '<div><h3 class="text-lg font-medium">' + escapeHtml(f.label) + ' <span class="text-sm font-normal text-muted">' + escapeHtml(f.weight) + '</span></h3><p class="mt-1 text-[15px] leading-relaxed text-muted">' + escapeHtml(f.from) + '.</p>' +
          '<p class="mt-1 text-sm">In ' + used.map((p) => '<a href="' + productUrl(p) + '" class="link">' + escapeHtml(p.name) + '</a>').reduce((acc, a, i, arr) => acc + (i === 0 ? '' : i === arr.length - 1 ? ' and ' : ', ') + a, '') + '</p></div></li>';
      }).join('');
      reveal(mats);
    }
  }

  /* ------------------------------------------------------------------
   * 13. Visit: hours, holidays, Mending Night and fittings
   * ------------------------------------------------------------------ */
  function hoursText(h) { return clock(toMins(h[0])) + ' – ' + clock(toMins(h[1])); }
  function initVisit() {
    const hours = $('[data-hours]');
    if (hours) {
      const today = shopNow();
      hours.innerHTML = [1, 2, 3, 4, 5, 6, 0].map((d) => {
        const h = HOURS[d];
        const txt = h ? hoursText(h) : 'Closed' + (d === 1 && DECEMBER_MONDAYS ? '<span class="block text-sm text-muted">Open ' + hoursText(DECEMBER_MONDAYS) + ' in December</span>' : '');
        const isToday = d === today.day;
        return '<tr class="border-b border-line ' + (isToday ? 'font-semibold' : '') + '"><th scope="row" class="py-3 pr-6 text-left font-[inherit]">' + DAY_NAMES[d] + (isToday ? ' <span class="ml-1 bg-indigo px-1.5 py-0.5 text-[10px] uppercase tracking-[0.15em] text-white">Today</span>' : '') + '</th><td class="py-3 text-right tabular-nums">' + txt + '</td></tr>';
      }).join('');
    }
    const ex = $('[data-exceptions]');
    if (ex) ex.innerHTML = upcomingExceptions(5).map((x) => '<li class="flex justify-between gap-4 border-b border-line py-3"><span><span class="font-medium">' + escapeHtml(x.name) + '</span><span class="block text-sm text-muted">' + longDate(x.date) + '</span></span><span class="text-right text-sm">' + escapeHtml(x.text) + '</span></li>').join('');
    const mend = $('[data-mending]');
    if (mend) mend.innerHTML = mendingDates(3).map((d) => '<li class="flex items-baseline justify-between gap-4 border-b border-bone/20 py-3"><span class="display text-2xl">' + fmtDate(d, { month: 'long', day: 'numeric' }) + '</span><span class="text-sm text-bone/75">' + DAY_NAMES[dayOf(d)] + ', ' + clock(toMins(MENDING.start)) + ' – ' + clock(toMins(MENDING.end)) + '</span></li>').join('');
    initFittings();
  }
  function fittingDays() {
    const out = [];
    let d = shopNow().date;
    for (let i = 0; i < 60 && out.length < FITTINGS.daysAhead; i++) { d = addDays(d, 1); if (!dayInfo(d).closed) out.push(d); }
    return out;
  }
  // A few slots already taken, the same ones for everyone on a given day.
  function slotTaken(date, slot) {
    let h = 0;
    const s = date + slot;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h % 3 === 0;
  }
  function fittingSlots(date, type) {
    const info = dayInfo(date), mins = FITTINGS.types[type] ? FITTINGS.types[type].minutes : 45;
    if (info.closed) return [];
    const list = FITTINGS.slots.filter((s) => toMins(s) >= info.open && toMins(s) + mins <= info.close - 30).map((s) => ({ time: s, taken: slotTaken(date, s) }));
    if (list.length && list.every((x) => x.taken)) list[0].taken = false;
    return list;
  }
  function initFittings() {
    const form = $('#fit-form');
    if (!form) return;
    const types = $('[data-fit-types]'), dateSel = $('#fit-date'), times = $('[data-fit-times]');
    types.innerHTML = Object.keys(FITTINGS.types).map((k, i) => {
      const t = FITTINGS.types[k];
      return '<label class="flex cursor-pointer gap-3 border border-line bg-paper p-4 transition hover:border-ink has-[:checked]:border-ink has-[:checked]:shadow-[inset_0_0_0_1px_var(--color-ink)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-indigo">' +
        '<input type="radio" name="fit-type" value="' + k + '" class="mt-1 accent-[#1e1f29]"' + (i === 0 ? ' checked' : '') + '>' +
        '<span><span class="block font-medium">' + escapeHtml(t.label) + ' <span class="font-normal text-muted">· ' + t.minutes + ' min</span></span><span class="mt-1 block text-sm text-muted">' + escapeHtml(t.note) + '</span></span></label>';
    }).join('');
    const days = fittingDays();
    dateSel.innerHTML = days.map((d) => '<option value="' + d + '">' + longDate(d) + '</option>').join('');
    const type = () => { const c = $('input[name="fit-type"]:checked', types); return c && has(FITTINGS.types, c.value) ? c.value : Object.keys(FITTINGS.types)[0]; };
    function renderTimes() {
      const keep = ($('input[name="fit-time"]:checked', times) || {}).value;
      const slots = fittingSlots(dateSel.value, type());
      times.innerHTML = slots.map((s) =>
        '<label class="flex min-h-12 cursor-pointer items-center justify-center border border-line bg-paper px-3 text-sm transition hover:border-ink has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-bone has-[:disabled]:cursor-not-allowed has-[:disabled]:text-muted has-[:disabled]:line-through has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-indigo">' +
        '<input type="radio" name="fit-time" value="' + s.time + '" class="sr-only"' + (s.taken ? ' disabled' : '') + (keep === s.time && !s.taken ? ' checked' : '') + '>' + clock(toMins(s.time)) + (s.taken ? '<span class="sr-only">, booked</span>' : '') + '</label>').join('');
      $('[data-fit-day-note]').textContent = dayInfo(dateSel.value).note ? dayInfo(dateSel.value).note + ': the shop closes at ' + clock(dayInfo(dateSel.value).close) + '.' : '';
    }
    types.addEventListener('change', renderTimes);
    dateSel.addEventListener('change', renderTimes);
    renderTimes();
    afterRestore(() => { if (days.indexOf(dateSel.value) === -1) dateSel.value = days[0]; renderTimes(); });
    setupValidation(form, () => {
      const first = cleanText($('#fit-name').value, 60).split(/\s+/)[0];
      const t = FITTINGS.types[type()], time = $('input[name="fit-time"]:checked', times).value;
      successSwap(form, '<p class="kicker">Appointment requested</p><p class="display mt-3 text-4xl">You’re booked in, ' + escapeHtml(first) + '.</p>' +
        '<p class="mt-4 text-lg">' + escapeHtml(t.label) + ', ' + longDate(dateSel.value) + ' at ' + clock(toMins(time)) + ' (' + t.minutes + ' minutes), at ' + escapeHtml(SHOP.street) + ', ' + escapeHtml(SHOP.city) + '.</p>' +
        '<p class="mt-3 text-muted">Your reference is <strong class="text-ink">' + makeRef('FT') + '</strong>. Wilder will text you the day before. Need to change it? Call ' + escapeHtml(SHOP.phoneFittings) + '.</p>');
    });
  }

  /* ------------------------------------------------------------------
   * 14. Help, forms and boot
   * ------------------------------------------------------------------ */
  function initHelp() {
    $$('[data-size-chart-inline]').forEach((el) => { el.innerHTML = sizeChartHtml(); });
    const ship = $('[data-ship-table]');
    if (ship) {
      ship.innerHTML = Object.keys(SHIPPING).map((k) => {
        const m = SHIPPING[k];
        return '<tr class="border-b border-line"><th scope="row" class="py-3 pr-4 text-left font-medium">' + escapeHtml(m.label) + '</th><td class="py-3 pr-4">' + escapeHtml(m.note) + '</td><td class="py-3 text-right tabular-nums">' +
          (k === 'pickup' ? 'Free' : price(m.price) + (m.free ? '<span class="block text-sm text-muted">Free over ' + price(FREE_SHIPPING) + '</span>' : '')) + '</td></tr>';
      }).join('');
    }
  }

  function luhn(num) {
    let sum = 0;
    for (let i = 0; i < num.length; i++) {
      let d = +num[num.length - 1 - i];
      if (i % 2) { d *= 2; if (d > 9) d -= 9; }
      sum += d;
    }
    return sum % 10 === 0;
  }
  function fieldMessage(el) {
    const v = el.value.trim();
    const label = el.getAttribute('data-label') || 'This field';
    if (el.type === 'checkbox') return el.required && !el.checked ? (el.getAttribute('data-msg') || 'Please check this box.') : '';
    if (el.required && !v) return el.getAttribute('data-required-msg') || label + ' is required.';
    if (!v) return '';
    const rule = el.getAttribute('data-validate') || el.type;
    if (rule === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Enter an email address like name@example.com.';
    if (rule === 'tel') {
      const digits = v.replace(/\D/g, '');
      if (!/^[+()\d\s.-]+$/.test(v) || digits.length < 10 || digits.length > 11) return 'Enter a phone number like (626) 555-0132.';
    }
    if (rule === 'zip' && !/^\d{5}(-\d{4})?$/.test(v)) return 'Enter a 5-digit ZIP code like 91103.';
    if (rule === 'order' && !/^HL-?\d{6}$/i.test(v)) return 'Order numbers look like HL-204817.';
    if (rule === 'card') {
      const d = v.replace(/\s/g, '');
      if (!/^\d{16}$/.test(d)) return 'Enter the 16-digit card number.';
      if (!luhn(d)) return 'That card number doesn’t look right. Check it, or use 4242 4242 4242 4242.';
    }
    if (rule === 'expiry') {
      const m = v.match(/^(\d{2})\s*\/\s*(\d{2})$/);
      if (!m || +m[1] < 1 || +m[1] > 12) return 'Use the format MM / YY.';
      const now = shopNow();
      if (2000 + +m[2] < now.year || (2000 + +m[2] === now.year && +m[1] < now.month)) return 'This card has expired.';
    }
    if (rule === 'cvc' && !/^\d{3,4}$/.test(v)) return 'Enter the 3 or 4 digit code on the back.';
    const max = +el.getAttribute('maxlength');
    if (max && v.length > max) return label + ' can be up to ' + max + ' characters.';
    const min = +el.getAttribute('minlength');
    if (min && v.length < min) return label + ' needs at least ' + plural(min, 'character', 'characters') + '.';
    return '';
  }
  function showError(el, msg) {
    const errId = el.id + '-error';
    let err = document.getElementById(errId);
    if (!err) {
      err = document.createElement('p');
      err.id = errId;
      err.className = 'field-error';
      (el.closest('[data-error-after]') || el).insertAdjacentElement('afterend', err);
    }
    err.textContent = msg;
    if (msg) {
      el.setAttribute('aria-invalid', 'true');
      const desc = (el.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
      if (desc.indexOf(errId) === -1) desc.push(errId);
      el.setAttribute('aria-describedby', desc.join(' '));
    } else {
      el.removeAttribute('aria-invalid');
    }
  }
  function isField(el) {
    return el.matches('input, select, textarea') && el.type !== 'radio' && el.type !== 'hidden' && el.type !== 'submit' && !!el.id && !el.closest('[data-group]') && !el.hasAttribute('data-no-validate');
  }
  function fieldsOf(root) {
    return $$('input, select, textarea', root).filter((el) => isField(el) && !el.closest('[hidden]'));
  }
  function groupMessage(group) {
    return $$('input:checked', group).length ? '' : group.getAttribute('data-msg') || 'Choose an option.';
  }
  function validate(form) {
    const bad = [];
    fieldsOf(form).forEach((el) => {
      const msg = fieldMessage(el);
      showError(el, msg);
      if (msg) bad.push(el);
    });
    $$('[data-group]', form).forEach((g) => {
      if (g.closest('[hidden]')) return;
      const msg = groupMessage(g);
      showError(g, msg);
      if (msg) bad.push(g);
    });
    const status = $('[data-form-status]', form);
    if (bad.length) {
      if (status) status.textContent = 'Please check the highlighted fields.';
      // Focus the first field with an error in page order; for a group, its first option (or the group itself).
      bad.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
      let firstBad = bad[0];
      if (firstBad.hasAttribute('data-group')) {
        const option = $('input:not([disabled])', firstBad);
        if (option) firstBad = option;
        else firstBad.setAttribute('tabindex', '-1');
      }
      firstBad.focus();
      return false;
    }
    if (status) status.textContent = '';
    return true;
  }
  function setupValidation(form, onValid) {
    if (!form) return;
    form.setAttribute('novalidate', '');
    form.addEventListener('focusout', (e) => {
      const el = e.target;
      if (isField(el) && (el.value.trim() || el.hasAttribute('aria-invalid'))) showError(el, fieldMessage(el));
    });
    form.addEventListener('input', (e) => {
      const el = e.target;
      if (isField(el) && el.hasAttribute('aria-invalid')) showError(el, fieldMessage(el));
    });
    form.addEventListener('change', (e) => {
      const g = e.target.closest('[data-group]');
      if (g && g.hasAttribute('aria-invalid')) showError(g, groupMessage(g));
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (validate(form)) onValid(form);
    });
  }
  // A short reference like HL-7K2Q (no 0/O or 1/I to misread over the phone).
  function makeRef(prefix) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 4; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
    return prefix + '-' + out;
  }
  function successSwap(form, html, dark) {
    const box = document.createElement('div');
    box.setAttribute('role', 'status');
    box.setAttribute('tabindex', '-1');
    // Keep the form's place in the page grid (lg:col-span-8 and the like), or the box shrinks to one column.
    const place = form.className.split(/\s+/).filter((c) => /^([a-z0-9]+:)?(col|row)-/.test(c));
    box.className = (dark ? 'text-bone focus:outline-none' : 'border border-line bg-paper p-6 focus:outline-none sm:p-10') + (place.length ? ' ' + place.join(' ') : '');
    box.innerHTML = html;
    form.replaceWith(box);
    box.focus();
  }

  // To connect a form: replace successSwap(...) below with a fetch() to your form service, e.g.
  // fetch('https://formspree.io/f/your-id', { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
  //   .then((r) => r.ok ? successSwap(form, '…') : alert('Sorry, that didn’t send. Please call us.'));
  // and show the success state only when the service answers OK.
  function initForms() {
    $$('[data-form="newsletter"]').forEach((form) => setupValidation(form, () => {
      successSwap(form, '<p class="display text-3xl">You’re on the list.</p><p class="mt-2 text-sm text-bone/80">Look out for our first letter around the next drop: new pieces, Mending Night dates and nothing else.</p>', true);
    }));
    $$('[data-form="contact"]').forEach((form) => setupValidation(form, () => {
      const first = cleanText($('#ct-name').value, 60).split(/\s+/)[0];
      successSwap(form, '<p class="kicker">Message received</p><p class="display mt-3 text-4xl">Thanks, ' + escapeHtml(first) + '.</p>' +
        '<p class="mt-4 leading-relaxed">Your message is with the studio. We answer within one business day, Tuesday to Saturday, and usually sooner.</p>' +
        '<p class="mt-3 text-sm text-muted">Your reference is <strong class="text-ink">' + makeRef('HL') + '</strong>.</p>');
    }));
    // Live character counters: <textarea id="x" maxlength="1000"> + <p data-count-for="x">.
    $$('[data-count-for]').forEach((out) => {
      const field = document.getElementById(out.getAttribute('data-count-for'));
      if (!field) return;
      const upd = () => { out.textContent = plural(field.maxLength - field.value.length, 'character', 'characters') + ' left'; };
      field.addEventListener('input', upd);
      upd();
      afterRestore(upd);
    });
  }

  $$('[data-year]').forEach((el) => { el.textContent = shopNow().year; });
  $$('[data-shop-phone]').forEach((el) => { el.textContent = SHOP.phone; });
  $$('[data-free-shipping]').forEach((el) => { el.textContent = price(FREE_SHIPPING); });
  fillArt();
  renderSeason();
  renderStatus();
  setInterval(renderStatus, 30000);
  initHeader();
  initDrawers();
  initForms();
  const page = document.body.getAttribute('data-page');
  if (page === 'home') initHome();
  if (page === 'shop') initShop();
  if (page === 'product') initProduct();
  if (page === 'bag') initBag();
  if (page === 'checkout') initCheckout();
  if (page === 'lookbook') initLookbook();
  if (page === 'about') initAbout();
  if (page === 'visit') initVisit();
  if (page === 'help') initHelp();
  reveal(document);
})();


/* ---------- Back to top ----------
   A button that fades in after you scroll about one screen down. It returns to
   the top (instantly if the visitor prefers reduced motion) and moves keyboard
   focus to the main content. It lifts itself above toasts so they never overlap, and
   steps aside while an in-page "Back to top" link (e.g. in the footer) is on screen.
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
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>';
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
