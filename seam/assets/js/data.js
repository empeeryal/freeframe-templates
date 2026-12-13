/* Hemlowe — store data for the Seam template.
 * Everything the pages list (products, colors, sizes, looks, seasons, hours, shipping) lives here,
 * so you can make the store yours without touching assets/js/main.js. Plain JavaScript, no build step.
 * Sections:
 *  1. Shop settings: name, address, time zone, hours, holidays, fittings
 *  2. Shipping, promo code and sales tax
 *  3. Seasons (the current collection is worked out from today)
 *  4. Catalog: categories, colors, fabrics, sizes, size chart, products
 *  5. Lookbook
 *  6. Team
 */
window.HEMLOWE = (function () {
  'use strict';

  /* ------------------------------------------------------------------
   * 1. Shop settings. Times are in TIMEZONE, so a visitor in another
   *    state still sees the Pasadena shop's real clock.
   * ------------------------------------------------------------------ */
  const SHOP = {
    name: 'Hemlowe',
    street: '41 N. Raymond Avenue',
    city: 'Pasadena',
    state: 'CA',
    zip: '91103',
    phone: '(626) 555-0134',
    phoneFittings: '(626) 555-0137',
    email: 'hello@hemlowe.example',
    studio: 'Cut and sewn in our studio in downtown Los Angeles'
  };
  const TIMEZONE = 'America/Los_Angeles';
  const LOCALE = 'en-US';
  const CURRENCY = 'USD';

  // Shop hours, Sunday first: ['open', 'close'] in 24-hour time, or null when closed.
  const HOURS = [
    ['11:00', '17:00'], // Sunday
    null,               // Monday (open in December, see DECEMBER_MONDAYS)
    ['11:00', '19:00'], // Tuesday
    ['11:00', '19:00'], // Wednesday
    ['11:00', '19:00'], // Thursday
    ['11:00', '19:00'], // Friday
    ['10:00', '19:00']  // Saturday
  ];
  // Holiday shopping: every Monday in December the shop opens with these hours.
  const DECEMBER_MONDAYS = ['11:00', '17:00'];

  // Closed all day, every year. Fixed dates are 'MM-DD'; 'easter' is worked out for each year;
  // { month, weekday, nth } is a moving holiday (weekday 0 = Sunday, nth -1 = last).
  const CLOSED_DAYS = [
    { name: 'New Year’s Day', date: '01-01' },
    { name: 'Easter Sunday', rule: 'easter' },
    { name: 'Independence Day', date: '07-04' },
    { name: 'Thanksgiving', month: 11, weekday: 4, nth: 4 },
    { name: 'Christmas Day', date: '12-25' }
  ];
  // Open but closing early.
  const SHORT_DAYS = [
    { name: 'Christmas Eve', date: '12-24', close: '16:00' },
    { name: 'New Year’s Eve', date: '12-31', close: '16:00' }
  ];
  // One-off closures (stocktaking, a private event): 'YYYY-MM-DD' → reason. Empty by default.
  const EXTRA_CLOSURES = {};

  // Mending night at the shop: the first Thursday of every month (weekday 4, nth 1).
  const MENDING = { weekday: 4, nth: 1, start: '18:00', end: '20:00' };

  // Fittings at the shop, by appointment.
  //  daysAhead: how many open days the booking form offers (starting tomorrow)
  //  slots: start times; a slot shows only when it ends at least 30 minutes before closing
  const FITTINGS = {
    daysAhead: 14,
    slots: ['11:30', '13:00', '14:30', '16:00', '17:30'],
    types: {
      'try-on': { label: 'Try-on and fit', minutes: 45, note: 'Try the season’s pieces with Wilder, who knows every cut by heart.' },
      alterations: { label: 'Hem or alteration', minutes: 30, note: 'Hems, sleeves and waists for anything you bought from us. Free for the first year.' },
      wardrobe: { label: 'Wardrobe session', minutes: 60, note: 'Bring three things you love and three you never wear. We’ll build around them.' }
    }
  };

  /* ------------------------------------------------------------------
   * 2. Shipping, promo code and sales tax (dollars)
   * ------------------------------------------------------------------ */
  const FREE_SHIPPING = 150; // Ground shipping is free from this subtotal (after any discount)
  const SHIPPING = {
    ground: { label: 'Ground', price: 8, free: true, days: [5, 7], note: '5 to 7 business days' },
    express: { label: '2-Day', price: 18, free: false, days: [2, 2], note: '2 business days' },
    pickup: { label: 'Pick up in Pasadena', price: 0, free: false, days: [1, 1], note: 'Ready the next day the shop is open' }
  };
  // One working promo code. percent off full-price items; sale items are left out.
  const PROMO = { code: 'FIRSTFIT', percent: 15, note: '15% off full-price pieces' };
  // California sales tax. Rates depend on the delivery address; this is Pasadena's combined rate, used for
  // every California address and for pickup. Out-of-state orders show no tax. A real store should use its
  // payment provider's tax calculation instead.
  const TAX = { state: 'CA', rate: 0.1025, label: 'California sales tax' };
  const MAX_QTY = 5; // most of one item in a bag line (also capped by stock)

  /* ------------------------------------------------------------------
   * 3. Seasons. A collection drops on the first Thursday of its first
   *    month; the current collection is the latest drop on or before
   *    today, so the home page never shows a past season.
   * ------------------------------------------------------------------ */
  const SEASONS = [
    { id: 'spring', label: 'Spring', month: 3, title: 'Jacaranda', look: 'market-run',
      line: 'Light cottons and the first linen of the year, in colors taken from the purple trees along our block.',
      colors: ['blush', 'chambray', 'natural', 'indigo'] },
    { id: 'summer', label: 'Summer', month: 6, title: 'Long Shade', look: 'low-sun',
      line: 'Loose linen, gauze and open collars for afternoons that refuse to cool down.',
      colors: ['natural', 'rust', 'sand', 'chambray'] },
    { id: 'fall', label: 'Fall', month: 9, title: 'Dry Grass', look: 'late-lunch',
      line: 'Twill, heavier linen and the first knits, in the colors of the hills before the rain.',
      colors: ['olive', 'sand', 'rust', 'oat'] },
    { id: 'winter', label: 'Winter', month: 12, title: 'Blue Hour', look: 'first-frost',
      line: 'Gabardine, cotton-cashmere and dark ink for the short, bright days of a Southern California winter.',
      colors: ['ink', 'indigo', 'oat', 'charcoal'] }
  ];

  /* ------------------------------------------------------------------
   * 4. Catalog
   * ------------------------------------------------------------------ */
  const CATEGORIES = {
    shirts: { label: 'Shirts', blurb: 'Linen and cotton, cut roomy.' },
    dresses: { label: 'Dresses', blurb: 'Slip, wrap and tiered.' },
    trousers: { label: 'Trousers', blurb: 'Pleats, drawstrings, wide legs.' },
    knitwear: { label: 'Knitwear', blurb: 'Cotton-cashmere and merino.' },
    outerwear: { label: 'Outerwear', blurb: 'Chore coats and a trench.' },
    accessories: { label: 'Accessories', blurb: 'Totes, scarves and hats.' }
  };

  // Colors, with the hex used to draw the garments and the filter swatches.
  const COLORS = {
    natural: { label: 'Natural', hex: '#ece3d0' },
    oat: { label: 'Oat', hex: '#cdbb9c' },
    sand: { label: 'Sand', hex: '#c7a57a' },
    rust: { label: 'Rust', hex: '#a4553a' },
    blush: { label: 'Blush', hex: '#dcab9d' },
    olive: { label: 'Olive', hex: '#6c6a3c' },
    chambray: { label: 'Chambray', hex: '#9fb2c8' },
    indigo: { label: 'Indigo', hex: '#3f4a78' },
    charcoal: { label: 'Charcoal', hex: '#45444a' },
    ink: { label: 'Ink', hex: '#22232d' }
  };

  // Fabrics: how the swatch is drawn (weave) and what to say about it.
  const FABRICS = {
    linen: { label: 'Linen', weave: 'slub', from: 'European flax, woven and garment-washed for us in small runs', weight: '5.3 oz' },
    poplin: { label: 'Cotton poplin', weave: 'plain', from: 'Organic cotton grown in the Texas High Plains', weight: '3.8 oz' },
    gauze: { label: 'Cotton gauze', weave: 'crinkle', from: 'Double-layer cotton, washed until it’s cloud-soft', weight: '3.2 oz' },
    voile: { label: 'Silk-cotton voile', weave: 'plain', from: 'A fine blend that drapes on the bias and breathes', weight: '2.6 oz' },
    twill: { label: 'Cotton twill', weave: 'twill', from: 'Brushed organic cotton with a soft diagonal', weight: '8 oz' },
    canvas: { label: 'Cotton canvas', weave: 'canvas', from: 'Heavy duck canvas that softens with every wash', weight: '12 oz' },
    gabardine: { label: 'Cotton gabardine', weave: 'twill', from: 'A tight, water-resistant weave, the classic trench cloth', weight: '7 oz' },
    'wool-linen': { label: 'Wool-linen', weave: 'twill', from: 'Fine wool and linen, cool enough for a Pasadena October', weight: '7.5 oz' },
    'cotton-cashmere': { label: 'Cotton-cashmere', weave: 'rib', from: 'Knitted in Los Angeles from 85% cotton, 15% cashmere', weight: '7-gauge' },
    'cotton-knit': { label: 'Organic cotton knit', weave: 'cable', from: 'Chunky organic cotton, cabled by hand-frame', weight: '5-gauge' },
    merino: { label: 'Merino', weave: 'rib', from: 'Fine-gauge merino that doesn’t itch', weight: '12-gauge' }
  };

  const SIZES = ['XS', 'S', 'M', 'L', 'XL'];
  const ONE_SIZE = 'One size';
  // Body measurements in inches. Each product's fit note says how it sits on these.
  const SIZE_CHART = {
    XS: { numeric: '0–2', bust: '32–33', waist: '25–26', hip: '35–36' },
    S: { numeric: '4–6', bust: '34–35', waist: '27–28', hip: '37–38' },
    M: { numeric: '8–10', bust: '36–37', waist: '29–30', hip: '39–40' },
    L: { numeric: '12–14', bust: '38–40', waist: '31–33', hip: '41–43' },
    XL: { numeric: '16', bust: '41–43', waist: '34–36', hip: '44–46' }
  };

  // Products. stock: pieces left in each size (0 = sold out); every product must have stock in at
  // least one size. was: the earlier price for sale pieces (the promo code skips them). art: the
  // garment drawing (see section 3 of main.js). pairs: "Complete the look" suggestions.
  const PRODUCTS = [
    { id: 'atwater-shirt', name: 'Atwater Shirt', category: 'shirts', art: 'shirt', price: 148, fabric: 'linen',
      colors: ['natural', 'chambray', 'ink'], isNew: true, unisex: true,
      stock: { XS: 4, S: 0, M: 6, L: 3, XL: 2 },
      blurb: 'Our everyday linen button-up, with a soft collar and a long shirttail hem.',
      fit: 'Relaxed through the body with a dropped shoulder. Unisex: most people take their usual size.',
      length: '30 in. on size M',
      details: ['Corozo buttons', 'Single chest pocket', 'Shirttail hem, longer at the back'],
      care: ['Machine wash cold', 'Line dry', 'Iron warm while damp, or wear it rumpled'],
      pairs: ['wilshire-trouser', 'opal-tote', 'tilde-vest'] },
    { id: 'ojai-camp-shirt', name: 'Ojai Camp Shirt', category: 'shirts', art: 'camp', price: 96, was: 128, fabric: 'poplin',
      colors: ['natural', 'rust', 'olive'], unisex: true,
      stock: { XS: 0, S: 2, M: 1, L: 0, XL: 3 },
      blurb: 'A boxy short-sleeve shirt with an open camp collar. Last of the summer run.',
      fit: 'Boxy and cropped a little shorter, to wear untucked. Size down for a closer fit.',
      length: '27 in. on size M',
      details: ['Open camp collar', 'Straight hem with side vents', 'Mother-of-pearl buttons'],
      care: ['Machine wash cold', 'Tumble dry low', 'Warm iron'],
      pairs: ['topanga-pant', 'halsey-hat', 'bruno-chore-coat'] },
    { id: 'mariner-overshirt', name: 'Mariner Overshirt', category: 'shirts', art: 'overshirt', price: 168, fabric: 'twill',
      colors: ['olive', 'indigo', 'sand'], unisex: true,
      stock: { XS: 2, S: 4, M: 0, L: 5, XL: 1 },
      blurb: 'Half shirt, half jacket: brushed twill with two flap pockets, for the cool end of the day.',
      fit: 'Roomy enough to layer over a knit. Take your usual size.',
      length: '29 in. on size M',
      details: ['Two flap chest pockets', 'Button cuffs', 'Flat-felled seams'],
      care: ['Machine wash cold, inside out', 'Line dry'],
      pairs: ['topanga-pant', 'zuma-crew', 'halsey-hat'] },
    { id: 'callie-slip-dress', name: 'Callie Slip Dress', category: 'dresses', art: 'slip', price: 178, fabric: 'voile',
      colors: ['ink', 'blush', 'oat'], isNew: true,
      stock: { XS: 3, S: 5, M: 2, L: 0, XL: 1 },
      blurb: 'Cut on the bias so it skims rather than clings, with adjustable straps and a V neckline.',
      fit: 'Skims the body. If you’re between sizes, take the larger one.',
      length: '46 in. from the shoulder on size M (mid-calf)',
      details: ['Cut on the bias', 'Adjustable straps', 'Fully lined'],
      care: ['Hand wash cold or dry clean', 'Dry flat in the shade', 'Cool iron on the reverse'],
      pairs: ['alta-cardigan', 'mendocino-trench', 'fleur-scarf'] },
    { id: 'faye-wrap-dress', name: 'Faye Wrap Dress', category: 'dresses', art: 'wrap', price: 198, fabric: 'linen',
      colors: ['rust', 'indigo', 'natural'],
      stock: { XS: 1, S: 3, M: 4, L: 2, XL: 0 },
      blurb: 'A true wrap in washed linen, with short sleeves and a long tie that goes twice around.',
      fit: 'Adjustable at the waist; fits a wide range of sizes. Take your usual size.',
      length: '48 in. from the shoulder on size M (midi)',
      details: ['True wrap with an inside button', 'Long waist tie', 'Side seam pockets'],
      care: ['Machine wash cold', 'Line dry', 'Iron warm while damp'],
      pairs: ['halsey-hat', 'opal-tote', 'alta-cardigan'] },
    { id: 'cove-tiered-dress', name: 'Cove Tiered Dress', category: 'dresses', art: 'tiered', price: 188, fabric: 'gauze',
      colors: ['blush', 'natural', 'chambray'], isNew: true,
      stock: { XS: 2, S: 0, M: 3, L: 4, XL: 2 },
      blurb: 'Three gathered tiers of double gauze, with wide straps and room to move.',
      fit: 'Loose from the bust down. Size down if you prefer less volume.',
      length: '47 in. from the shoulder on size M',
      details: ['Three gathered tiers', 'Wide straps', 'Side seam pockets'],
      care: ['Machine wash cold', 'Line dry; no ironing needed'],
      pairs: ['fleur-scarf', 'opal-tote', 'alta-cardigan'] },
    { id: 'wilshire-trouser', name: 'Wilshire Pleated Trouser', category: 'trousers', art: 'trouser', price: 168, fabric: 'wool-linen',
      colors: ['charcoal', 'ink', 'sand'],
      stock: { XS: 3, S: 4, M: 4, L: 0, XL: 2 },
      blurb: 'High-rise, double-pleated trousers with a pressed crease and a little sway at the hem.',
      fit: 'High rise, roomy through the thigh, full length. Take your waist size from the chart.',
      length: '31 in. inseam on size M; we hem for free at the shop',
      details: ['Double forward pleats', 'Hook-and-bar waistband', 'Slant pockets and a back welt'],
      care: ['Dry clean or hand wash cold', 'Press on the crease with a cloth'],
      pairs: ['atwater-shirt', 'tilde-vest', 'mendocino-trench'] },
    { id: 'topanga-pant', name: 'Topanga Drawstring Pant', category: 'trousers', art: 'drawstring', price: 128, fabric: 'linen',
      colors: ['natural', 'ink', 'olive'], unisex: true,
      stock: { XS: 2, S: 6, M: 5, L: 3, XL: 0 },
      blurb: 'An easy linen pant with a covered elastic waist, a real drawstring and a gently tapered leg.',
      fit: 'Mid rise and relaxed, tapering to the ankle. Unisex: take your usual size.',
      length: '29 in. inseam on size M',
      details: ['Covered elastic waist with drawstring', 'Side pockets and one back patch pocket', 'Tapered leg'],
      care: ['Machine wash cold', 'Line dry'],
      pairs: ['ojai-camp-shirt', 'mariner-overshirt', 'bruno-chore-coat'] },
    { id: 'elysian-wide-leg', name: 'Elysian Wide-Leg', category: 'trousers', art: 'wideleg', price: 158, fabric: 'twill',
      colors: ['olive', 'oat', 'ink'], isNew: true,
      stock: { XS: 0, S: 3, M: 2, L: 3, XL: 1 },
      blurb: 'Sailor-wide legs in brushed twill that move like a skirt when you walk.',
      fit: 'High rise, very wide leg. If you’re between sizes, take the smaller one.',
      length: '32 in. inseam on size M',
      details: ['Flat front with a side zip', 'Deep side pockets', 'Wide, straight hem'],
      care: ['Machine wash cold, inside out', 'Line dry', 'Warm iron'],
      pairs: ['zuma-crew', 'atwater-shirt', 'halsey-hat'] },
    { id: 'alta-cardigan', name: 'Alta Cardigan', category: 'knitwear', art: 'cardigan', price: 178, fabric: 'cotton-cashmere',
      colors: ['oat', 'ink', 'blush'], isNew: true,
      stock: { XS: 2, S: 2, M: 0, L: 4, XL: 3 },
      blurb: 'A V-neck cardigan in cotton-cashmere, the one you keep on the back of a chair all year.',
      fit: 'Easy fit that sits at the hip. Take your usual size; size up to wear it over a dress.',
      length: '24 in. on size M',
      details: ['Horn buttons', 'Ribbed hem, cuffs and front band', 'Knitted in Los Angeles'],
      care: ['Hand wash cold', 'Dry flat', 'Never hang to dry'],
      pairs: ['callie-slip-dress', 'cove-tiered-dress', 'elysian-wide-leg'] },
    { id: 'zuma-crew', name: 'Zuma Fisherman Crew', category: 'knitwear', art: 'crew', price: 188, fabric: 'cotton-knit',
      colors: ['natural', 'olive', 'indigo'], unisex: true,
      stock: { XS: 1, S: 3, M: 3, L: 0, XL: 2 },
      blurb: 'A chunky cabled crewneck in organic cotton: warm on a beach evening, never itchy.',
      fit: 'Relaxed with a slightly cropped body. Unisex: most people take their usual size.',
      length: '25 in. on size M',
      details: ['Cable panels front and back', 'Folded crew neck', 'Ribbed cuffs and hem'],
      care: ['Hand wash cold', 'Dry flat'],
      pairs: ['elysian-wide-leg', 'mariner-overshirt', 'topanga-pant'] },
    { id: 'tilde-vest', name: 'Tilde Sweater Vest', category: 'knitwear', art: 'vest', price: 118, fabric: 'merino',
      colors: ['olive', 'oat', 'charcoal'],
      stock: { XS: 3, S: 4, M: 2, L: 2, XL: 0 },
      blurb: 'A fine merino V-neck vest to wear over a shirt or on its own.',
      fit: 'Close but not tight. Take your usual size.',
      length: '22 in. on size M',
      details: ['Deep V neck', 'Fine rib trims', 'Fully fashioned shoulders'],
      care: ['Hand wash cold', 'Dry flat'],
      pairs: ['atwater-shirt', 'wilshire-trouser', 'mendocino-trench'] },
    { id: 'bruno-chore-coat', name: 'Bruno Chore Coat', category: 'outerwear', art: 'chore', price: 228, fabric: 'canvas',
      colors: ['indigo', 'sand', 'olive'], unisex: true,
      stock: { XS: 0, S: 2, M: 3, L: 2, XL: 1 },
      blurb: 'A workwear chore coat in heavy canvas with three patch pockets. Gets better every year.',
      fit: 'Boxy and roomy for layering. Unisex: take your usual size.',
      length: '30 in. on size M',
      details: ['Three patch pockets', 'Corduroy-lined collar', 'Antique brass buttons'],
      care: ['Machine wash cold, inside out', 'Line dry; it will fade and soften'],
      pairs: ['ojai-camp-shirt', 'topanga-pant', 'zuma-crew'] },
    { id: 'mendocino-trench', name: 'Mendocino Trench', category: 'outerwear', art: 'trench', price: 298, fabric: 'gabardine',
      colors: ['sand', 'ink', 'olive'], isNew: true,
      stock: { XS: 1, S: 2, M: 2, L: 1, XL: 0 },
      blurb: 'A double-breasted trench in water-resistant gabardine, long enough to cover a dress.',
      fit: 'Classic fit with room for a knit underneath. Take your usual size.',
      length: '42 in. on size M',
      details: ['Double-breasted with a storm flap', 'Belt with a covered buckle', 'Back vent'],
      care: ['Dry clean only'],
      pairs: ['callie-slip-dress', 'wilshire-trouser', 'tilde-vest'] },
    { id: 'opal-tote', name: 'Opal Market Tote', category: 'accessories', art: 'tote', price: 58, fabric: 'canvas',
      colors: ['natural', 'indigo', 'rust'],
      stock: { 'One size': 12 },
      blurb: 'A heavy canvas tote made from our coat offcuts, with long handles and an inside pocket.',
      fit: '16 in. wide, 15 in. tall, 5 in. deep. Handles fit over a coat sleeve.',
      length: '11 in. handle drop',
      details: ['Made from coat offcuts', 'Inside zip pocket', 'Reinforced base'],
      care: ['Spot clean, or machine wash cold and reshape'],
      pairs: ['atwater-shirt', 'cove-tiered-dress', 'faye-wrap-dress'] },
    { id: 'fleur-scarf', name: 'Fleur Linen Scarf', category: 'accessories', art: 'scarf', price: 48, fabric: 'linen',
      colors: ['indigo', 'blush', 'oat'],
      stock: { 'One size': 9 },
      blurb: 'A long, light linen scarf with hand-knotted fringe. Wear it on your neck or in your hair.',
      fit: '74 in. long, 18 in. wide.',
      length: '74 in. long',
      details: ['Hand-knotted fringe', 'Washed for softness'],
      care: ['Machine wash cold in a bag', 'Line dry'],
      pairs: ['cove-tiered-dress', 'callie-slip-dress', 'mendocino-trench'] },
    { id: 'halsey-hat', name: 'Halsey Bucket Hat', category: 'accessories', art: 'hat', price: 40, was: 54, fabric: 'twill',
      colors: ['sand', 'olive', 'ink'],
      stock: { 'One size': 4 },
      blurb: 'A soft twill bucket hat with a stitched brim. Last of the summer run.',
      fit: 'Fits a 22 to 23 in. head. The inside band has a little stretch.',
      length: '2.4 in. brim',
      details: ['Stitched brim', 'Two eyelets each side'],
      care: ['Hand wash cold', 'Reshape and dry flat'],
      pairs: ['faye-wrap-dress', 'ojai-camp-shirt', 'elysian-wide-leg'] }
  ];

  /* ------------------------------------------------------------------
   * 5. Lookbook. Each look is drawn as a figure wearing its pieces:
   *    items are [product id, color]. pose: 'stand' | 'walk' | 'hip'.
   *    skin, hair and hairStyle ('bob' | 'bun' | 'long' | 'crop' | 'curls') set the figure.
   * ------------------------------------------------------------------ */
  const LOOKS = [
    { id: 'saturday-raymond', title: 'Saturday on Raymond', pose: 'walk', skin: '#d9a582', hair: '#2b211c', hairStyle: 'bob', ground: '#e4dccd',
      note: 'The shirt everyone asks about, tucked into pleats, with a tote for the farmers market.',
      items: [['atwater-shirt', 'natural'], ['wilshire-trouser', 'charcoal'], ['opal-tote', 'indigo']] },
    { id: 'low-sun', title: 'Low sun', pose: 'hip', skin: '#8f5a3e', hair: '#1b1512', hairStyle: 'curls', ground: '#ead6c7',
      note: 'Rust linen and a bucket hat: our answer to a ninety-degree afternoon in the San Gabriel Valley.',
      items: [['faye-wrap-dress', 'rust'], ['halsey-hat', 'sand']] },
    { id: 'studio-day', title: 'Studio day', pose: 'stand', skin: '#f0cfb6', hair: '#a5683d', hairStyle: 'crop', ground: '#dde0e6',
      note: 'What the sewing room actually wears: canvas, a camp collar and pants you can kneel in.',
      items: [['bruno-chore-coat', 'indigo'], ['ojai-camp-shirt', 'natural'], ['topanga-pant', 'natural']] },
    { id: 'late-lunch', title: 'Late lunch', pose: 'walk', skin: '#c48c6a', hair: '#3a2a20', hairStyle: 'long', ground: '#e2dfcc',
      note: 'A cabled crew and sailor-wide legs, swishing down Green Street after two.',
      items: [['zuma-crew', 'natural'], ['elysian-wide-leg', 'olive']] },
    { id: 'first-frost', title: 'First frost', pose: 'stand', skin: '#e8bd9c', hair: '#1f1a17', hairStyle: 'bun', ground: '#dcd9e3',
      note: 'The bias slip in ink, with the cardigan we keep on the shop chair, for December evenings.',
      items: [['callie-slip-dress', 'ink'], ['alta-cardigan', 'oat']] },
    { id: 'rain-check', title: 'Rain check', pose: 'hip', skin: '#6e432d', hair: '#120f0d', hairStyle: 'crop', ground: '#e6dfd1',
      note: 'Three days of rain a year, and the trench is ready for all of them. Vest and chambray underneath.',
      items: [['mendocino-trench', 'sand'], ['tilde-vest', 'olive'], ['atwater-shirt', 'chambray'], ['wilshire-trouser', 'ink']] },
    { id: 'market-run', title: 'Market run', pose: 'walk', skin: '#f2d3c0', hair: '#c7a06a', hairStyle: 'long', ground: '#efdcd6',
      note: 'Tiered gauze in blush and a linen scarf in indigo, the season’s jacaranda colors.',
      items: [['cove-tiered-dress', 'blush'], ['fleur-scarf', 'indigo'], ['opal-tote', 'natural']] }
  ];

  /* ------------------------------------------------------------------
   * 6. Team (about.html). The FAQ is plain HTML in help.html.
   * ------------------------------------------------------------------ */
  const TEAM = [
    { name: 'Araceli Bramhall', role: 'Founder and designer', skin: '#c48c6a', hair: '#1f1712', hairStyle: 'bun', top: '#3f4a78',
      bio: 'Spent ten years cutting samples for bigger labels downtown before starting Hemlowe at her kitchen table in 2019. Still drafts every first pattern by hand.' },
    { name: 'Kiyomi Renfrew', role: 'Head of pattern and samples', skin: '#edc9ad', hair: '#141210', hairStyle: 'bob', top: '#6c6a3c',
      bio: 'Turns Araceli’s sketches into patterns that fit five sizes, and argues for an extra inch of ease every time.' },
    { name: 'Oriana Vasquez', role: 'Sewing room lead', skin: '#a86b4c', hair: '#2a1d17', hairStyle: 'long', top: '#a4553a',
      bio: 'Runs our six-person sewing room in the Fashion District. Every seam is finished under her eye before it leaves.' },
    { name: 'Wilder Restrepo', role: 'Shop manager and fittings', skin: '#7a4a33', hair: '#15110f', hairStyle: 'crop', top: '#22232d',
      bio: 'Knows every cut by heart and will tell you, kindly, when something isn’t right. Runs fittings and Mending Night.' },
    { name: 'Annick Sotelo', role: 'Fabric and materials', skin: '#e2b08f', hair: '#7a4b2a', hairStyle: 'curls', top: '#c7a57a',
      bio: 'Finds the linen, canvas and yarn, visits the mills when she can, and keeps our offcuts turning into totes.' }
  ];

  return {
    SHOP, TIMEZONE, LOCALE, CURRENCY, HOURS, DECEMBER_MONDAYS, CLOSED_DAYS, SHORT_DAYS, EXTRA_CLOSURES, MENDING, FITTINGS,
    FREE_SHIPPING, SHIPPING, PROMO, TAX, MAX_QTY, SEASONS,
    CATEGORIES, COLORS, FABRICS, SIZES, ONE_SIZE, SIZE_CHART, PRODUCTS, LOOKS, TEAM
  };
})();
