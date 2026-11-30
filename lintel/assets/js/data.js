/* Lintel: content and settings.
 * Every list on the site (projects, drawings, people, awards, process phases, journal posts, brief options)
 * is read from window.LINTEL by assets/js/main.js. Edit here, not in the HTML.
 * Units: feet for drawings and plans, square feet for areas, US dollars for budgets.
 * Drawing coordinates: plan x runs east, y runs south (down the sheet); section and elevation x runs along
 * the cut, z is height above the main floor (negative is below grade).
 */
window.LINTEL = (function () {
  'use strict';

  var STUDIO = {
    name: 'Lintel',
    legalName: 'Lintel Architecture',
    street: '206 Winnebago Street, Upstairs',
    city: 'Decorah',
    state: 'IA',
    zip: '52101',
    phone: '(563) 555-0147',
    phoneHref: 'tel:+15635550147',
    email: 'hello@lintel.example',
    timeZone: 'America/Chicago',
    founded: 2011,
    // Studio hours, Central time. Days: 0 Sunday ... 6 Saturday. Closed on US federal holidays (see main.js).
    hours: [
      { days: [1, 2, 3, 4], open: '08:30', close: '17:30' },
      { days: [5], open: '08:30', close: '15:00' }
    ]
  };

  var TYPES = {
    residential: 'Residential',
    civic: 'Civic',
    renovation: 'Renovation',
    small: 'Small buildings'
  };

  var STATUSES = {
    built: 'Built',
    construction: 'In construction',
    design: 'In design'
  };

  // Sort orders for the project index (?sort=). "recent" puts work in progress first, then built work by year.
  var SORTS = {
    recent: 'Most recent',
    oldest: 'Oldest first',
    largest: 'Largest first',
    name: 'Name, A to Z'
  };

  // The county diagram on projects.html. Coordinates are miles from the northwest corner of Howard County.
  // `label` is where the name sits (miles); counties are labeled in empty corners, clear of the project pins.
  var COUNTIES = [
    { id: 'howard', name: 'Howard', points: [[0, 0], [24, 0], [24, 24], [0, 24]], label: [12, 19.5] },
    { id: 'winneshiek', name: 'Winneshiek', points: [[24, 0], [54, 0], [54, 24], [24, 24]], label: [30.5, 22.6] },
    { id: 'allamakee', name: 'Allamakee', points: [[54, 0], [79, 0], [80, 5], [78, 11], [81, 17], [79, 24], [54, 24]], label: [66.5, 2.8] },
    { id: 'chickasaw', name: 'Chickasaw', points: [[0, 24], [24, 24], [24, 48], [0, 48]], label: [12, 37] },
    { id: 'fayette', name: 'Fayette', points: [[24, 24], [48, 24], [48, 54], [24, 54]], label: [36, 46] },
    { id: 'clayton', name: 'Clayton', points: [[48, 24], [79, 24], [77, 30], [80, 36], [77, 43], [74, 49], [70, 54], [48, 54]], label: [60, 50] }
  ];
  // The Upper Iowa, Turkey and Mississippi rivers on the diagram (polylines, same miles).
  var RIVERS = [
    { name: 'Upper Iowa River', points: [[0, 6], [10, 8], [22, 7], [32, 10], [41, 12], [50, 9], [60, 8], [70, 6], [79.5, 3]] },
    { name: 'Turkey River', points: [[20, 28], [30, 25], [38, 29], [50, 33], [58, 38], [66, 42], [72, 47], [76, 46]] },
    { name: 'Mississippi River', points: [[79, 0], [80, 5], [78, 11], [81, 17], [79, 24], [77, 30], [80, 36], [77, 43], [74, 49], [70, 54]] }
  ];
  // Town names next to the project pins. `label` is the text position (miles) and `anchor` its SVG text-anchor;
  // the studio is drawn as a square with a leader line to its label.
  var TOWNS = [
    { name: 'Decorah', at: [41.5, 11.5], studio: true, label: [33, 15.2], anchor: 'end' },
    { name: 'Cresco', at: [11, 9], label: [11, 12.8], anchor: 'middle' },
    { name: 'Burr Oak', at: [38, 3.5], label: [40.3, 4.3], anchor: 'start' },
    { name: 'Calmar', at: [36, 18], label: [34, 18.8], anchor: 'end' },
    { name: 'Castalia', at: [49.5, 21], label: [47.6, 21.8], anchor: 'end' },
    { name: 'Waukon', at: [67, 14], label: [68.8, 14.8], anchor: 'start' },
    { name: 'Harpers Ferry', at: [74, 20], label: [72.1, 20.8], anchor: 'end' },
    { name: 'McGregor', at: [76.5, 33.5], label: [74.6, 34.3], anchor: 'end' },
    { name: 'Elkader', at: [62, 40], label: [62, 37.3], anchor: 'middle' }
  ];

  /* ------------------------------------------------------------------
   * Projects. `slug` is used in project.html?p=<slug>. Areas are conditioned square feet (gross).
   * plan.rooms: { name, x, y, w, h, note } in feet; a room's area is w × h. `outdoor: true` rooms are
   *   drawn dashed and left out of the totals. plan.existing: an existing building drawn hatched.
   * plan.windows: wall segments [x1, y1, x2, y2]. plan.doors: [x, y, radius, startDegrees] swings.
   * section.profile and elevation.profile: closed outlines [x, z]. section.levels: floor levels.
   * elevation.openings: { x, z, w, h, kind: 'window' | 'door' | 'glass' }; elevation.lines: extra lines.
   * elevation.tags: material tags { code, x, z } keyed to `materials`.
   * axon: the section profile is extruded by `depth` feet to draw the axonometric.
   * ------------------------------------------------------------------ */
  var PROJECTS = [
    {
      slug: 'trout-run-house',
      name: 'Trout Run House',
      town: 'Decorah',
      county: 'Winneshiek',
      map: [44, 14.5],
      type: 'residential',
      status: 'built',
      year: 2024,
      area: 2480,
      featured: true,
      client: 'A retired couple moving back to Decorah',
      summary: 'A one-story house stepped into a wooded slope above Trout Run, with a single long window wall that faces south down the valley.',
      story: [
        'The site is a narrow shelf of oak and hickory above the trout stream, with the ground falling ten feet across the footprint. Rather than level it, the house sits on a concrete plinth that steps with the slope, so the bedrooms are three steps above the living room and every room keeps its view.',
        'One shed roof covers everything. It rises toward the valley to bring winter sun deep into the living room and drops toward the woods to keep the north wall short and quiet. The overhang is sized to the sun on the solstices: full shade in late June, full sun in late December.',
        'The owners asked for a house they could grow old in. There are no steps between the garage, the kitchen and the primary bedroom, the halls are 42 inches wide, and the shower has no curb.'
      ],
      facts: { stories: '1', structure: 'Wood frame on a stepped concrete plinth', energy: 'Air source heat pump, 9.6 kW solar array' },
      collaborators: ['Ostby Structural, structural engineer', 'Haugen & Fosse Builders, general contractor', 'Pinewater Landscape, landscape'],
      awards: ['Honor Award, Driftless Design Awards, 2026'],
      plan: {
        label: 'Main floor plan',
        north: 0,
        outline: [[0, 0], [74, 0], [74, 32], [0, 32]],
        rooms: [
          { name: 'Entry and mudroom', x: 0, y: 0, w: 12, h: 14, note: 'Bench, boot drying rack and a closet deep enough for skis.' },
          { name: 'Pantry and laundry', x: 0, y: 14, w: 12, h: 18, note: 'Opens to the garage path, so groceries never cross the living room.' },
          { name: 'Kitchen', x: 12, y: 0, w: 16, h: 14, note: 'White oak cabinets and a 9-foot island, lit from the clerestory above.' },
          { name: 'Dining', x: 12, y: 14, w: 16, h: 18, note: 'Seats ten. Sliding doors open to the south terrace.' },
          { name: 'Living room', x: 28, y: 0, w: 20, h: 32, note: 'Twelve-foot ceiling at the window wall, with a wood stove on a limestone hearth.' },
          { name: 'Primary bath', x: 48, y: 0, w: 8, h: 16, note: 'Curbless shower and blocking in the walls for future grab bars.' },
          { name: 'Primary bedroom', x: 56, y: 0, w: 18, h: 16, note: 'Three steps up from the living room, with a window seat facing the creek.' },
          { name: 'Guest room', x: 48, y: 16, w: 13, h: 16, note: 'Doubles as a sewing room most of the year.' },
          { name: 'Study', x: 61, y: 16, w: 13, h: 16, note: 'Built-in desk under a corner window aimed at the bluff.' },
          { name: 'South terrace', x: 12, y: 32, w: 36, h: 10, outdoor: true, note: 'Limestone pavers set on the plinth; the roof overhang shades it in summer.' }
        ],
        windows: [[14, 32, 46, 32], [50, 32, 59, 32], [63, 32, 72, 32], [74, 3, 74, 13], [30, 0, 46, 0], [58, 0, 66, 0]],
        doors: [[0, 4, 3, 0], [28, 32, 6, 270]]
      },
      section: {
        width: 32,
        profile: [[0, 0], [32, 0], [32, 13], [0, 9.5]],
        levels: [{ z: 0, label: 'Main floor' }, { z: 9.5, label: 'North eave' }, { z: 13, label: 'South eave' }],
        spaces: [{ x: 16, z: 4, name: 'Living room' }],
        ground: [[-8, 1.5], [0, 0], [32, -1], [42, -3.5]]
      },
      elevation: {
        label: 'South elevation',
        width: 74,
        profile: [[0, 0], [74, 0], [74, 13], [0, 13]],
        cladding: 'board',
        lines: [[-4, 13, 78, 13], [-4, 14.2, 78, 14.2]],
        openings: [
          { x: 14, z: 1, w: 32, h: 10, kind: 'glass' },
          { x: 50, z: 3, w: 9, h: 7, kind: 'window' },
          { x: 63, z: 3, w: 9, h: 7, kind: 'window' },
          { x: 3, z: 0, w: 6, h: 8, kind: 'door' }
        ],
        tags: [{ code: 'M1', x: 8, z: 11 }, { code: 'M2', x: 30, z: 14.2 }, { code: 'M3', x: 30, z: 6 }, { code: 'M4', x: 60, z: 1.5 }]
      },
      axon: { depth: 74 },
      materials: [
        { code: 'M1', name: 'Charred cedar siding', spec: '1×6 shou sugi ban, vertical, open joints', where: 'All exterior walls' },
        { code: 'M2', name: 'Standing seam roof', spec: '24-gauge steel, dark bronze, 18-inch panels', where: 'Shed roof and fascia' },
        { code: 'M3', name: 'Window wall', spec: 'Triple-glazed fir and aluminum, 4 sliding panels', where: 'South living and dining' },
        { code: 'M4', name: 'Board-formed concrete', spec: 'Rough-sawn 1×8 form boards, sealed', where: 'Stepped plinth and retaining wall' },
        { code: 'M5', name: 'White oak', spec: 'Rift-sawn, oil finish', where: 'Floors, kitchen and built-ins' }
      ]
    },
    {
      slug: 'canoe-creek-farmhouse',
      name: 'Canoe Creek Farmhouse',
      town: 'Decorah',
      county: 'Winneshiek',
      map: [47, 8],
      type: 'renovation',
      status: 'built',
      year: 2023,
      area: 2680,
      featured: true,
      client: 'A family of five and their grandparents',
      summary: 'An 1894 farmhouse kept whole, with a new one-story kitchen wing built where a failing lean-to used to be.',
      story: [
        'The original house had good bones and bad additions: a 1950s lean-to with no foundation, a porch enclosed with jalousie windows and a kitchen in the old summer room. We took the additions off and kept every original room.',
        'The new kitchen wing is a simple gable at a lower pitch, so the old house still reads first from the road. It is clad in the same lap siding at a slightly wider exposure, close enough to belong and different enough to be honest about its age.',
        'Inside the old house we rebuilt the stair, insulated from the inside with dense-pack cellulose, and restored the original two-over-two windows with new storms. Heating bills fell by about half.'
      ],
      facts: { stories: '2', structure: 'Balloon-frame original, new wood-frame wing', energy: 'Dense-pack cellulose, restored windows with storms' },
      collaborators: ['Ostby Structural, structural engineer', 'Ruud Millwork, windows and stair', 'Haugen & Fosse Builders, general contractor'],
      awards: [],
      plan: {
        label: 'Ground floor plan',
        north: 90,
        outline: [[0, 0], [26, 0], [26, 8], [44, 8], [44, 28], [26, 28], [26, 30], [0, 30]],
        rooms: [
          { name: 'Front parlor', x: 0, y: 0, w: 13, h: 14, note: 'Original plaster, picture rail and the 1894 window trim, stripped and repainted.' },
          { name: 'Living room', x: 13, y: 0, w: 13, h: 14, note: 'The old dining room, now open to the stair hall through a widened cased opening.' },
          { name: 'Stair hall', x: 0, y: 14, w: 9, h: 16, note: 'Rebuilt stair on the original stringers, with a new oak handrail.' },
          { name: 'Dining room', x: 9, y: 14, w: 17, h: 16, note: 'In the old summer kitchen; the brick chimney stays exposed.' },
          { name: 'Kitchen', x: 26, y: 8, w: 18, h: 13, note: 'The new wing: an 11-foot ceiling and windows on three sides.' },
          { name: 'Mudroom and bath', x: 26, y: 21, w: 18, h: 7, note: 'Coats, a dog shower and a full bath for the grandparents on the ground floor.' },
          { name: 'Porch', x: 0, y: -8, w: 26, h: 8, outdoor: true, note: 'The enclosure removed and the original turned posts copied from the one that survived.' }
        ],
        windows: [[2, 0, 6, 0], [8, 0, 11, 0], [15, 0, 19, 0], [21, 0, 24, 0], [44, 11, 44, 18], [30, 8, 40, 8], [0, 3, 0, 10], [14, 30, 22, 30]],
        doors: [[26, 23, 3, 90], [4, 0, 3, 0]]
      },
      section: {
        width: 26,
        profile: [[0, 0], [26, 0], [26, 18], [13, 27], [0, 18]],
        levels: [{ z: 0, label: 'Ground floor' }, { z: 9.5, label: 'Second floor' }, { z: 18, label: 'Eave' }],
        spaces: [{ x: 7, z: 4, name: 'Parlor' }, { x: 19, z: 4, name: 'Living' }, { x: 13, z: 13.5, name: 'Bedrooms' }],
        floors: [9.5],
        ground: [[-8, 0], [34, 0]],
        below: { z: -7, from: 1, to: 25, label: 'Fieldstone cellar' }
      },
      elevation: {
        label: 'West elevation',
        width: 44,
        profile: [[0, 0], [44, 0], [44, 15], [26, 15], [26, 18], [13, 27], [0, 18]],
        cladding: 'lap',
        lines: [[26, 11, 44, 11], [-1, 18, 27, 18]],
        openings: [
          { x: 3, z: 2.5, w: 3, h: 5.5, kind: 'window' },
          { x: 9, z: 0, w: 3.5, h: 7.5, kind: 'door' },
          { x: 18, z: 2.5, w: 3, h: 5.5, kind: 'window' },
          { x: 3, z: 11.5, w: 3, h: 5, kind: 'window' },
          { x: 18, z: 11.5, w: 3, h: 5, kind: 'window' },
          { x: 11.5, z: 20, w: 3, h: 3.5, kind: 'window' },
          { x: 30, z: 2, w: 10, h: 6.5, kind: 'glass' }
        ],
        tags: [{ code: 'M1', x: 7.5, z: 15 }, { code: 'M2', x: 36, z: 13 }, { code: 'M3', x: 19.5, z: 5 }, { code: 'M4', x: 35, z: 5 }]
      },
      axon: { depth: 30 },
      materials: [
        { code: 'M1', name: 'Original lap siding', spec: 'Pine, 4-inch exposure, repaired and painted', where: 'Original house' },
        { code: 'M2', name: 'New lap siding', spec: 'Fiber cement, 6-inch exposure, matched paint', where: 'Kitchen wing' },
        { code: 'M3', name: 'Restored windows', spec: 'Two-over-two sash, new interior storms', where: 'Original house, 22 windows' },
        { code: 'M4', name: 'Kitchen glazing', spec: 'Fir casements, double glazed', where: 'Kitchen wing' },
        { code: 'M5', name: 'Cedar shingle roof', spec: 'Number 1 red cedar, 5-inch exposure', where: 'Both roofs' }
      ]
    },
    {
      slug: 'turkey-river-library',
      name: 'Turkey River Library Addition',
      town: 'Elkader',
      county: 'Clayton',
      map: [62, 40],
      type: 'civic',
      status: 'construction',
      year: null,
      phase: 'Construction administration: steel is up and the roof deck goes on next.',
      area: 2490,
      featured: true,
      client: 'The library board and the City of Elkader',
      summary: 'A daylit reading hall added to a 1912 brick library, with a children’s room, a workroom and the town’s first accessible entrance.',
      story: [
        'The 1912 library is a single brick room with a raised entrance seven steps up from the sidewalk. The addition sits beside it at street level and becomes the new front door, with an elevator-free ramp up into the old building through a widened window opening.',
        'The reading hall is lit from a long roof monitor, so the stacks can line the outside walls and the middle of the room stays open for tables, story time and the town meetings the board hopes to hold there.',
        'The addition is brick to match the old building’s scale and color, laid in a stack bond so it reads as new. The board raised most of the budget locally; we phased the drawings so the shell could bid a season before the interiors.'
      ],
      facts: { stories: '1', structure: 'Steel frame, brick veneer over insulated stud walls', energy: 'Ground source heat pump, monitor daylighting' },
      collaborators: ['Ostby Structural, structural engineer', 'Coldwater Engineering, mechanical and electrical', 'Haugen & Fosse Builders, general contractor'],
      awards: [],
      plan: {
        label: 'Floor plan',
        north: 0,
        outline: [[0, 0], [62, 0], [62, 38], [0, 38]],
        existing: { x: -26, y: 6, w: 26, h: 26, label: '1912 library' },
        rooms: [
          { name: 'Reading hall', x: 0, y: 0, w: 40, h: 38, note: 'Tables for 36 under the roof monitor; stacks along the outside walls.' },
          { name: 'Children’s room', x: 40, y: 0, w: 22, h: 18, note: 'A low window seat along the street and a story-time step.' },
          { name: 'Workroom', x: 40, y: 18, w: 13, h: 20, note: 'Book returns, interlibrary loan and the staff break area.' },
          { name: 'Restrooms', x: 53, y: 18, w: 9, h: 20, note: 'Two single-user, all-gender restrooms with changing tables.' },
          { name: 'Entry porch', x: 10, y: 38, w: 20, h: 8, outdoor: true, note: 'The new street-level front door, under a deep brick-lined porch.' }
        ],
        windows: [[2, 38, 8, 38], [32, 38, 38, 38], [42, 0, 60, 0], [62, 3, 62, 15], [42, 38, 51, 38]],
        doors: [[16, 38, 4, 270], [0, 18, 4, 0]]
      },
      section: {
        width: 62,
        profile: [[0, 0], [62, 0], [62, 14], [30, 14], [30, 23], [10, 23], [10, 14], [0, 14]],
        levels: [{ z: 0, label: 'Floor' }, { z: 14, label: 'Roof' }, { z: 23, label: 'Monitor' }],
        spaces: [{ x: 20, z: 5, name: 'Reading hall' }, { x: 46, z: 5, name: 'Workroom' }],
        ground: [[-8, 0], [70, 0]]
      },
      elevation: {
        label: 'South elevation (street)',
        width: 62,
        profile: [[0, 0], [62, 0], [62, 14], [30, 14], [30, 23], [10, 23], [10, 14], [0, 14]],
        cladding: 'brick',
        lines: [[10, 21.5, 30, 21.5]],
        openings: [
          { x: 2, z: 2, w: 6, h: 9, kind: 'window' },
          { x: 13, z: 0, w: 14, h: 10, kind: 'glass' },
          { x: 32, z: 2, w: 6, h: 9, kind: 'window' },
          { x: 42, z: 1.5, w: 9, h: 9.5, kind: 'window' },
          { x: 11, z: 15.5, w: 18, h: 5, kind: 'glass' }
        ],
        tags: [{ code: 'M1', x: 5, z: 12.5 }, { code: 'M2', x: 20, z: 20 }, { code: 'M3', x: 20, z: 5 }, { code: 'M4', x: 56, z: 7 }]
      },
      axon: { depth: 38 },
      materials: [
        { code: 'M1', name: 'Face brick', spec: 'Wood-fired red blend, stack bond', where: 'Exterior walls' },
        { code: 'M2', name: 'Monitor glazing', spec: 'Fritted insulated glass, north and south', where: 'Roof monitor' },
        { code: 'M3', name: 'Storefront', spec: 'Thermally broken aluminum, bronze anodized', where: 'Entry porch' },
        { code: 'M4', name: 'Limestone sills', spec: 'Local dolomite, honed', where: 'All windows' },
        { code: 'M5', name: 'Cork flooring', spec: '12 × 24 tiles, matte finish', where: 'Reading hall and children’s room' }
      ]
    },
    {
      slug: 'burr-oak-meeting-house',
      name: 'Burr Oak Meeting House',
      town: 'Burr Oak',
      county: 'Winneshiek',
      map: [38, 3.5],
      type: 'civic',
      status: 'built',
      year: 2022,
      area: 1240,
      featured: true,
      client: 'The Burr Oak Community Association',
      summary: 'A steep-roofed hall for weddings, funerals, potlucks and township meetings, built by a village of 160 people.',
      story: [
        'The old hall burned in 2019. The association wanted something that felt like the chapel it replaced but could hold a square dance, so the room is a single tall volume with nothing fixed to the floor.',
        'The roof is pitched at 14 in 12, steep enough to shed snow and tall enough that one gable window lights the whole room. Volunteers framed the walls over three weekends from drawings we prepared for them, with a contractor for the roof trusses and the concrete.',
        'Board-and-batten siding in white pine was milled from trees cleared for the new septic field. It was left to weather silver.'
      ],
      facts: { stories: '1', structure: 'Scissor trusses on 2×8 walls', energy: 'Mini-split heat pumps, R-49 roof' },
      collaborators: ['Ostby Structural, structural engineer', 'Burr Oak volunteers, framing and finishes'],
      awards: ['Merit Award, Driftless Design Awards, 2023'],
      plan: {
        label: 'Floor plan',
        north: 180,
        outline: [[0, 0], [26, 0], [26, 44], [0, 44]],
        rooms: [
          { name: 'Hall', x: 0, y: 0, w: 26, h: 32, note: 'Seats 120 in rows or 80 at tables. Nothing is fixed to the floor.' },
          { name: 'Kitchen', x: 0, y: 32, w: 11, h: 12, note: 'A pass-through counter and a commercial dishwasher for the potlucks.' },
          { name: 'Restrooms', x: 11, y: 32, w: 9, h: 12, note: 'Two accessible single-user rooms.' },
          { name: 'Storage', x: 20, y: 32, w: 6, h: 12, note: 'Chairs, tables and the township’s ballot boxes.' },
          { name: 'Porch', x: 5, y: -8, w: 16, h: 8, outdoor: true, note: 'Under the extended gable, with a bench along each side.' }
        ],
        windows: [[0, 6, 0, 12], [0, 18, 0, 26], [26, 6, 26, 12], [26, 18, 26, 26], [3, 0, 9, 0], [17, 0, 23, 0]],
        doors: [[11, 0, 4, 270]]
      },
      section: {
        width: 26,
        profile: [[0, 0], [26, 0], [26, 11], [13, 26.2], [0, 11]],
        levels: [{ z: 0, label: 'Floor' }, { z: 11, label: 'Eave' }, { z: 26.2, label: 'Ridge' }],
        spaces: [{ x: 13, z: 5, name: 'Hall' }],
        ground: [[-8, 0], [34, 0]]
      },
      elevation: {
        label: 'North elevation (entry)',
        width: 26,
        profile: [[0, 0], [26, 0], [26, 11], [13, 26.2], [0, 11]],
        cladding: 'batten',
        lines: [[-1.5, 9.3, 13, 27.8], [13, 27.8, 27.5, 9.3]],
        openings: [
          { x: 10.5, z: 0, w: 5, h: 8.5, kind: 'door' },
          { x: 3, z: 2.5, w: 4, h: 6, kind: 'window' },
          { x: 19, z: 2.5, w: 4, h: 6, kind: 'window' },
          { x: 10, z: 12, w: 6, h: 9, kind: 'glass' }
        ],
        tags: [{ code: 'M1', x: 4, z: 10 }, { code: 'M2', x: 21, z: 16 }, { code: 'M3', x: 13, z: 16.5 }]
      },
      axon: { depth: 44 },
      materials: [
        { code: 'M1', name: 'White pine board and batten', spec: '1×10 boards, 1×3 battens, unfinished', where: 'All walls' },
        { code: 'M2', name: 'Standing seam roof', spec: '24-gauge steel, galvalume', where: 'Roof' },
        { code: 'M3', name: 'Gable window', spec: 'Fixed fir frame, 6 × 9 feet', where: 'North gable' },
        { code: 'M4', name: 'Maple floor', spec: 'Strip maple, gym finish', where: 'Hall' }
      ]
    },
    {
      slug: 'yellow-river-cabin',
      name: 'Yellow River Cabin',
      town: 'Harpers Ferry',
      county: 'Allamakee',
      map: [74, 20],
      type: 'small',
      status: 'built',
      year: 2021,
      area: 690,
      featured: false,
      client: 'Two schoolteachers from Cedar Falls',
      summary: 'A 690-square-foot cabin raised on eight steel piers above a flood-prone meadow, with a screened porch facing the river.',
      story: [
        'The meadow floods every few springs, so the cabin stands on eight galvanized steel piers with the floor three feet above the highest water anyone remembers. Nothing under it stops the water.',
        'Inside there is one main room, a bunk room and a bath, with a sleeping loft over the bunks reached by a ship’s ladder. The single shed roof drains toward the woods, away from the porch.',
        'It was built for a fixed budget the owners set on the first day, and finished within two percent of it.'
      ],
      facts: { stories: '1 and loft', structure: 'Wood frame on steel helical piers', energy: 'Wood stove, mini-split for shoulder seasons' },
      collaborators: ['Ostby Structural, structural engineer', 'Driftless Pier Co., helical piers'],
      awards: ['Small Project Citation, Driftless Design Awards, 2022'],
      plan: {
        label: 'Floor plan',
        north: 315,
        outline: [[0, 0], [18, 0], [18, 34], [0, 34]],
        rooms: [
          { name: 'Main room', x: 0, y: 0, w: 18, h: 20, note: 'Kitchen along one wall, a wood stove and a table for six.' },
          { name: 'Bunk room', x: 0, y: 20, w: 11, h: 14, note: 'Two built-in bunks, with the sleeping loft above.' },
          { name: 'Bath', x: 11, y: 20, w: 7, h: 14, note: 'Composting toilet and a shower fed from the well.' },
          { name: 'Screened porch', x: 18, y: 4, w: 12, h: 14, outdoor: true, note: 'Faces the river; the screens come down in winter.' }
        ],
        windows: [[0, 4, 0, 14], [4, 0, 14, 0], [18, 6, 18, 16], [0, 24, 0, 30]],
        doors: [[18, 2, 3, 90]]
      },
      section: {
        width: 18,
        profile: [[0, 3.5], [18, 3.5], [18, 18], [0, 13]],
        levels: [{ z: 3.5, label: 'Floor' }, { z: 13, label: 'Low eave' }, { z: 18, label: 'High eave' }],
        spaces: [{ x: 9, z: 7.5, name: 'Main room' }],
        piers: [2, 16],
        ground: [[-8, 0.5], [0, 0], [26, -0.5]]
      },
      elevation: {
        label: 'East elevation (river)',
        width: 30,
        profile: [[0, 3.5], [18, 3.5], [18, 18], [0, 13]],
        cladding: 'board',
        lines: [[18, 3.5, 30, 3.5], [30, 3.5, 30, 12], [18, 12, 30, 12], [18, 13.5, 31, 13.5]],
        openings: [
          { x: 4, z: 5.5, w: 10, h: 6, kind: 'glass' },
          { x: 19.5, z: 4.5, w: 9, h: 7, kind: 'screen' }
        ],
        piers: [1, 6, 12, 17, 24, 29],
        tags: [{ code: 'M1', x: 2.5, z: 12 }, { code: 'M2', x: 9, z: 16.5 }, { code: 'M3', x: 17, z: 1.5 }, { code: 'M4', x: 24, z: 8 }]
      },
      axon: { depth: 34 },
      materials: [
        { code: 'M1', name: 'Hemlock siding', spec: '1×8 vertical, bleaching oil', where: 'Walls' },
        { code: 'M2', name: 'Corrugated roof', spec: 'Galvanized steel, 7/8-inch profile', where: 'Roof and porch' },
        { code: 'M3', name: 'Helical piers', spec: 'Galvanized steel, 8 piers', where: 'Foundation' },
        { code: 'M4', name: 'Porch screens', spec: 'Bronze mesh in removable cedar frames', where: 'Screened porch' }
      ]
    },
    {
      slug: 'winnebago-alley-house',
      name: 'Winnebago Alley House',
      town: 'Decorah',
      county: 'Winneshiek',
      map: [38.5, 10],
      type: 'small',
      status: 'built',
      year: 2025,
      area: 650,
      featured: false,
      client: 'A Decorah family housing a parent close by',
      summary: 'A one-bedroom accessory dwelling over a garage on a downtown alley, one of the first permitted under the city’s new rules.',
      story: [
        'When the city allowed accessory dwellings in 2024, this family wanted to bring a parent home from a care facility in Waterloo. The lot is 50 feet wide, so the apartment goes over a two-car garage on the alley.',
        'An outside stair on the sunny side has a landing halfway up and a sturdy rail on both sides. The apartment itself is one room with a kitchen, a bedroom and a bath with room for a walker.',
        'Dark standing seam metal wraps the walls and roof so the little building reads as one object among the neighbors’ white garages.'
      ],
      facts: { stories: '2', structure: 'Wood frame on a slab', energy: 'All-electric, heat pump water heater' },
      collaborators: ['Ostby Structural, structural engineer', 'Haugen & Fosse Builders, general contractor'],
      awards: [],
      plan: {
        label: 'Upper floor plan',
        north: 0,
        outline: [[0, 0], [24, 0], [24, 26], [0, 26]],
        rooms: [
          { name: 'Living and kitchen', x: 0, y: 0, w: 24, h: 14, note: 'Windows on three sides and a galley kitchen along the north wall.' },
          { name: 'Bedroom', x: 0, y: 14, w: 14, h: 12, note: 'Room for a queen bed with a 36-inch clear path on both sides.' },
          { name: 'Bath', x: 14, y: 14, w: 10, h: 12, note: 'Curbless shower, a bench and a pocket door.' },
          { name: 'Stair landing', x: 24, y: 2, w: 6, h: 10, outdoor: true, note: 'Covered landing with rails on both sides.' }
        ],
        windows: [[3, 0, 11, 0], [0, 3, 0, 11], [0, 17, 0, 23], [24, 16, 24, 22], [4, 26, 10, 26]],
        doors: [[24, 4, 3, 90]]
      },
      section: {
        width: 24,
        profile: [[0, 0], [24, 0], [24, 21], [0, 21]],
        levels: [{ z: 0, label: 'Garage' }, { z: 10, label: 'Apartment' }, { z: 21, label: 'Parapet' }],
        spaces: [{ x: 12, z: 4, name: 'Garage' }, { x: 12, z: 14, name: 'Living' }],
        floors: [10],
        ground: [[-8, 0], [32, 0]]
      },
      elevation: {
        label: 'Alley elevation',
        width: 30,
        profile: [[0, 0], [24, 0], [24, 21], [0, 21]],
        cladding: 'metal',
        lines: [[24, 10, 30, 10], [30, 0, 30, 10], [24, 5, 30, 10]],
        openings: [
          { x: 3, z: 0, w: 18, h: 8, kind: 'garage' },
          { x: 3, z: 12.5, w: 8, h: 5.5, kind: 'window' },
          { x: 14, z: 12.5, w: 6, h: 5.5, kind: 'window' }
        ],
        tags: [{ code: 'M1', x: 22, z: 18 }, { code: 'M2', x: 12, z: 4 }, { code: 'M3', x: 27, z: 7.5 }]
      },
      axon: { depth: 26 },
      materials: [
        { code: 'M1', name: 'Standing seam wall and roof', spec: '24-gauge steel, charcoal, 12-inch panels', where: 'Walls and roof' },
        { code: 'M2', name: 'Garage door', spec: 'Flush steel, painted to match', where: 'Alley' },
        { code: 'M3', name: 'Stair', spec: 'Galvanized steel stringers, white oak treads', where: 'Outside stair' }
      ]
    },
    {
      slug: 'arcade-block-storefront',
      name: 'Arcade Block Storefront',
      town: 'Cresco',
      county: 'Howard',
      map: [11, 9],
      type: 'renovation',
      status: 'built',
      year: 2022,
      area: 2950,
      featured: false,
      client: 'A bookseller and the Cresco main street program',
      summary: 'An 1889 brick storefront brought back from a 1970s slipcover, with a bookshop below and an apartment above.',
      story: [
        'For fifty years the Arcade Block wore an aluminum slipcover. Underneath we found the cast iron columns, most of the pressed metal cornice and ghost marks of the original transom bars, enough to rebuild the front from evidence instead of guesswork.',
        'The storefront is new wood, drawn from an 1890s photograph the historical society lent us, with the recessed entry and the kick plates put back. The upper windows are restored originals.',
        'Upstairs is a two-bedroom apartment the bookseller rents out, which helped the project qualify for state historic tax credits.'
      ],
      facts: { stories: '2', structure: 'Load-bearing brick, cast iron storefront columns', energy: 'Interior storms, new high-efficiency furnace' },
      collaborators: ['Ruud Millwork, storefront and cornice', 'Ostby Structural, structural engineer'],
      awards: ['Preservation Award, Upper Iowa Preservation League, 2023'],
      plan: {
        label: 'Ground floor plan',
        north: 270,
        outline: [[0, 0], [25, 0], [25, 64], [0, 64]],
        rooms: [
          { name: 'Bookshop', x: 0, y: 4, w: 25, h: 36, note: 'Pressed tin ceiling restored; shelving on casters so the floor can clear for readings.' },
          { name: 'Children’s corner', x: 0, y: 40, w: 15, h: 12, note: 'Under the skylight that was roofed over in 1974.' },
          { name: 'Office', x: 15, y: 40, w: 10, h: 12, note: 'Receiving and the bookseller’s desk.' },
          { name: 'Restroom', x: 0, y: 52, w: 9, h: 12, note: 'Accessible, the building’s first.' },
          { name: 'Stair to apartment', x: 9, y: 52, w: 16, h: 12, note: 'The rear stair, with its own door to the alley.' },
          { name: 'Recessed entry', x: 7, y: 0, w: 11, h: 4, outdoor: true, note: 'Tile floor uncovered and repaired; the shop name is set in it.' }
        ],
        windows: [[0, 4, 7, 4], [18, 4, 25, 4]],
        doors: [[10.5, 4, 3, 270]]
      },
      section: {
        width: 25,
        profile: [[0, 0], [25, 0], [25, 34], [0, 34]],
        levels: [{ z: 0, label: 'Shop' }, { z: 15, label: 'Apartment' }, { z: 34, label: 'Cornice' }],
        spaces: [{ x: 12.5, z: 6, name: 'Bookshop' }, { x: 12.5, z: 20.5, name: 'Apartment' }],
        floors: [15, 30],
        ground: [[-8, 0], [33, 0]],
        below: { z: -8, from: 0, to: 25, label: 'Basement' }
      },
      elevation: {
        label: 'Main street elevation',
        width: 25,
        profile: [[0, 0], [25, 0], [25, 34], [0, 34]],
        cladding: 'brick',
        lines: [[-1, 30, 26, 30], [-1, 34, 26, 34], [-1, 31.5, 26, 31.5], [0, 14, 25, 14]],
        openings: [
          { x: 1, z: 1.5, w: 6, h: 9.5, kind: 'glass' },
          { x: 9.5, z: 0, w: 6, h: 9, kind: 'door' },
          { x: 18, z: 1.5, w: 6, h: 9.5, kind: 'glass' },
          { x: 1, z: 11, w: 23, h: 2.5, kind: 'transom' },
          { x: 3, z: 17, w: 4, h: 9, kind: 'window' },
          { x: 10.5, z: 17, w: 4, h: 9, kind: 'window' },
          { x: 18, z: 17, w: 4, h: 9, kind: 'window' }
        ],
        tags: [{ code: 'M1', x: 8.5, z: 22 }, { code: 'M2', x: 12.5, z: 32.8 }, { code: 'M3', x: 4, z: 6 }, { code: 'M4', x: 12.5, z: 12.2 }]
      },
      axon: { depth: 64 },
      materials: [
        { code: 'M1', name: 'Original brick', spec: 'Repointed with lime mortar matched to the 1889 mix', where: 'Front and side walls' },
        { code: 'M2', name: 'Pressed metal cornice', spec: 'Restored, missing pieces recast in zinc', where: 'Cornice' },
        { code: 'M3', name: 'Wood storefront', spec: 'Mahogany, single glazed, painted', where: 'Ground floor front' },
        { code: 'M4', name: 'Prism glass transom', spec: 'Salvaged and reset', where: 'Above the storefront' }
      ]
    },
    {
      slug: 'paint-creek-house',
      name: 'Paint Creek House',
      town: 'Waukon',
      county: 'Allamakee',
      map: [67, 14],
      type: 'residential',
      status: 'design',
      year: null,
      phase: 'Design development: the floor plan is settled and we are choosing stone with the owners.',
      area: 1680,
      featured: false,
      client: 'A veterinarian and a high school band director',
      summary: 'A low U-shaped house wrapped around a south-facing courtyard on a windswept ridge outside Waukon.',
      story: [
        'The ridge gets the full northwest wind all winter. The house turns its back to it: a solid stone wall on the north and west, and three wings that hold a sheltered courtyard where the owners can sit outside from April to November.',
        'Each wing has its own roof, a low gable with deep eaves, so the house steps down to the scale of the farm buildings around it.',
        'We are drawing it to a near-passive standard: thick walls, triple glazing, and almost no glass on the north.'
      ],
      facts: { stories: '1', structure: 'Double-stud walls, stone veneer on the north and west', energy: 'Designed toward Passive House levels' },
      collaborators: ['Ostby Structural, structural engineer', 'Coldwater Engineering, energy modeling'],
      awards: [],
      plan: {
        label: 'Floor plan',
        north: 0,
        outline: [[0, 0], [46, 0], [46, 44], [32, 44], [32, 18], [14, 18], [14, 44], [0, 44]],
        rooms: [
          { name: 'Living room', x: 0, y: 0, w: 22, h: 18, note: 'Faces the courtyard on the south and the long view on the east.' },
          { name: 'Kitchen and dining', x: 22, y: 0, w: 24, h: 18, note: 'One long room with a 12-foot table and a pantry wall.' },
          { name: 'Primary suite', x: 0, y: 18, w: 14, h: 26, note: 'Bedroom, dressing room and bath, at the quiet end of the house.' },
          { name: 'Music room', x: 32, y: 18, w: 14, h: 12, note: 'Acoustically separated, with room for a grand piano.' },
          { name: 'Guest room', x: 32, y: 30, w: 14, h: 14, note: 'With its own door to the courtyard.' },
          { name: 'Courtyard', x: 14, y: 18, w: 18, h: 26, outdoor: true, note: 'Sheltered from the northwest wind; a crabapple in the middle.' }
        ],
        windows: [[16, 18, 30, 18], [14, 22, 14, 40], [32, 32, 32, 42], [46, 4, 46, 14], [2, 44, 12, 44], [34, 44, 44, 44]],
        doors: [[20, 18, 4, 270], [32, 36, 3, 180]]
      },
      section: {
        width: 46,
        profile: [[0, 0], [46, 0], [46, 9], [23, 15.5], [0, 9]],
        levels: [{ z: 0, label: 'Floor' }, { z: 9, label: 'Eave' }, { z: 15.5, label: 'Ridge' }],
        spaces: [{ x: 11, z: 4, name: 'Living' }, { x: 34, z: 4, name: 'Kitchen' }],
        ground: [[-8, 0], [54, 0]]
      },
      elevation: {
        label: 'North elevation',
        width: 46,
        profile: [[0, 0], [46, 0], [46, 9], [23, 15.5], [0, 9]],
        cladding: 'stone',
        lines: [[-2.5, 8.3, 23, 16.2], [23, 16.2, 48.5, 8.3]],
        openings: [
          { x: 8, z: 3.5, w: 3, h: 3.5, kind: 'window' },
          { x: 21, z: 0, w: 4, h: 8, kind: 'door' },
          { x: 35, z: 3.5, w: 3, h: 3.5, kind: 'window' }
        ],
        tags: [{ code: 'M1', x: 14, z: 6 }, { code: 'M2', x: 35, z: 11 }, { code: 'M3', x: 23, z: 4 }]
      },
      axon: { depth: 44 },
      materials: [
        { code: 'M1', name: 'Dolomite veneer', spec: 'Split-face, from a quarry near Waukon, random ashlar', where: 'North and west walls' },
        { code: 'M2', name: 'Standing seam roof', spec: '24-gauge steel, weathered zinc color', where: 'All roofs' },
        { code: 'M3', name: 'Entry door', spec: 'Solid white oak, triple-glazed sidelight', where: 'North entry' },
        { code: 'M4', name: 'Cypress siding', spec: '1×6 lap, unfinished', where: 'Courtyard walls' }
      ]
    },
    {
      slug: 'mcgregor-bluff-house',
      name: 'McGregor Bluff House',
      town: 'McGregor',
      county: 'Clayton',
      map: [76.5, 33.5],
      type: 'residential',
      status: 'construction',
      year: null,
      phase: 'Construction administration: framing is complete and the windows arrive next.',
      area: 2040,
      featured: false,
      client: 'A river pilot and a family doctor',
      summary: 'A narrow house cut into the bluff above McGregor’s main street, three short levels following the slope down to a view of the Mississippi.',
      story: [
        'The lot is 30 feet wide and drops 18 feet from the alley to the street. The house steps down it in three half levels: the entry and kitchen at the alley, the living room half a level down, and two bedrooms under them opening onto a terrace.',
        'The lowest level is concrete set into the bluff; the two above are wood framed. A single roof slopes up toward the river so the living room gets the view over the rooftops of the town.',
        'Every window on the downhill side is placed to frame a piece of the river and keep the neighbors out of the picture.'
      ],
      facts: { stories: '3 split levels', structure: 'Concrete lower level, wood frame above', energy: 'Geothermal loop drilled in the alley' },
      collaborators: ['Ostby Structural, structural engineer', 'Coldwater Engineering, geothermal design', 'Haugen & Fosse Builders, general contractor'],
      awards: [],
      plan: {
        label: 'Entry level plan',
        north: 90,
        outline: [[0, 0], [30, 0], [30, 34], [0, 34]],
        rooms: [
          { name: 'Entry', x: 0, y: 0, w: 10, h: 10, note: 'From the alley, with a bench and a coat closet.' },
          { name: 'Kitchen', x: 10, y: 0, w: 20, h: 12, note: 'Open to the living room half a level down.' },
          { name: 'Stair', x: 0, y: 10, w: 10, h: 24, note: 'Half flights up and down, lit from a skylight.' },
          { name: 'Dining', x: 10, y: 12, w: 20, h: 10, note: 'Looks over the living room toward the river.' },
          { name: 'Living room (half level down)', x: 10, y: 22, w: 20, h: 12, note: 'Fourteen-foot ceiling at the river wall.' }
        ],
        windows: [[12, 34, 28, 34], [30, 24, 30, 32], [12, 0, 20, 0], [30, 4, 30, 10]],
        doors: [[3, 0, 3, 0]]
      },
      section: {
        width: 34,
        profile: [[0, -4.5], [0, 21], [34, 25], [34, -14], [18, -14], [18, -4.5]],
        levels: [{ z: 0, label: 'Entry' }, { z: -4.5, label: 'Living' }, { z: -14, label: 'Bedrooms' }, { z: 25, label: 'High eave' }],
        spaces: [{ x: 9, z: 4, name: 'Kitchen' }, { x: 26, z: -1, name: 'Living' }, { x: 26, z: -10, name: 'Bedrooms' }],
        floors: [],
        steps: [[0, 0, 18, 0], [18, -4.5, 34, -4.5]],
        ground: [[-8, 0.5], [0, 0], [0, -4.5], [18, -4.5], [18, -14], [34, -14], [46, -17]]
      },
      elevation: {
        label: 'East elevation (river)',
        width: 30,
        profile: [[0, -14], [30, -14], [30, 25], [0, 25]],
        cladding: 'lap',
        base: { z: -4.5, type: 'concrete' },
        lines: [[-1, 25, 31, 25]],
        openings: [
          { x: 3, z: -12.5, w: 10, h: 6.5, kind: 'glass' },
          { x: 17, z: -12.5, w: 10, h: 6.5, kind: 'glass' },
          { x: 3, z: -2.5, w: 24, h: 11, kind: 'glass' },
          { x: 6, z: 12, w: 5, h: 8, kind: 'window' },
          { x: 19, z: 12, w: 5, h: 8, kind: 'window' }
        ],
        tags: [{ code: 'M1', x: 15, z: 22 }, { code: 'M2', x: 15, z: -5.5 }, { code: 'M3', x: 15, z: 3 }]
      },
      axon: { depth: 30 },
      materials: [
        { code: 'M1', name: 'Cypress lap siding', spec: '1×8, 6-inch exposure, gray stain', where: 'Upper levels' },
        { code: 'M2', name: 'Cast-in-place concrete', spec: 'Exposed, sandblasted', where: 'Lower level' },
        { code: 'M3', name: 'River window wall', spec: 'Fir and aluminum, triple glazed', where: 'Living room' },
        { code: 'M4', name: 'Standing seam roof', spec: '24-gauge steel, dark gray', where: 'Roof' }
      ]
    },
    {
      slug: 'castalia-township-hall',
      name: 'Castalia Township Hall',
      town: 'Castalia',
      county: 'Winneshiek',
      map: [49.5, 21],
      type: 'renovation',
      status: 'design',
      year: null,
      phase: 'Schematic design: measured drawings are done and three options are with the township board.',
      area: 2310,
      featured: false,
      client: 'Castalia Township trustees',
      summary: 'A 1921 gambrel-roofed hall being made accessible, insulated and usable all winter, without losing the stage or the dance floor.',
      story: [
        'The hall has hosted dances, voting and 4-H shows for a hundred years, but only from May to October: it has no insulation, no restroom that works and seven steps at the only door.',
        'The scheme regrades the yard so the new entrance at the side is level with the floor, adds a small wing for restrooms and a kitchen, and insulates the gambrel roof from the inside so the trusses stay visible.',
        'The trustees are weighing three options for the stage. We drew all three to the same level of detail so the choice is about use, not about which drawing looks finished.'
      ],
      facts: { stories: '1 with stage loft', structure: 'Gambrel trusses, original 1921', energy: 'Proposed: insulated roof, heat pumps' },
      collaborators: ['Ostby Structural, structural assessment'],
      awards: [],
      plan: {
        label: 'Proposed floor plan',
        north: 0,
        outline: [[0, 0], [30, 0], [30, 50], [40, 50], [40, 62], [0, 62]],
        rooms: [
          { name: 'Dance floor', x: 0, y: 0, w: 30, h: 38, note: 'The original maple floor, sanded and refinished.' },
          { name: 'Stage', x: 0, y: 38, w: 30, h: 12, note: 'Option B shown: a lower stage with a ramp at the side.' },
          { name: 'Kitchen', x: 0, y: 50, w: 18, h: 12, note: 'In the new wing, with a serving window to the hall.' },
          { name: 'Restrooms', x: 18, y: 50, w: 12, h: 12, note: 'Two accessible single-user rooms.' },
          { name: 'Entry', x: 30, y: 50, w: 10, h: 12, note: 'Level with the yard after regrading.' }
        ],
        windows: [[0, 6, 0, 12], [0, 20, 0, 26], [30, 6, 30, 12], [30, 20, 30, 26], [10, 0, 20, 0]],
        doors: [[40, 54, 3, 90], [13, 0, 3, 270]]
      },
      section: {
        width: 30,
        profile: [[0, 0], [30, 0], [30, 12], [25, 22], [15, 27], [5, 22], [0, 12]],
        levels: [{ z: 0, label: 'Floor' }, { z: 12, label: 'Eave' }, { z: 27, label: 'Ridge' }],
        spaces: [{ x: 15, z: 5, name: 'Dance floor' }, { x: 15, z: 17, name: 'Open trusses' }],
        ground: [[-8, -2.5], [0, -2.5], [30, -2.5], [38, -2.5]],
        below: { z: -2.5, from: 0, to: 30, label: 'Crawl space' }
      },
      elevation: {
        label: 'South elevation',
        width: 30,
        profile: [[0, 0], [30, 0], [30, 12], [25, 22], [15, 27], [5, 22], [0, 12]],
        cladding: 'lap',
        lines: [[-1, 11, 5, 22], [25, 22, 31, 11]],
        openings: [
          { x: 12, z: 0, w: 6, h: 8, kind: 'door' },
          { x: 3, z: 3, w: 4, h: 6, kind: 'window' },
          { x: 23, z: 3, w: 4, h: 6, kind: 'window' },
          { x: 13, z: 17, w: 4, h: 4, kind: 'round' }
        ],
        tags: [{ code: 'M1', x: 8, z: 14 }, { code: 'M2', x: 24.5, z: 19 }, { code: 'M3', x: 15, z: 10 }]
      },
      axon: { depth: 50 },
      materials: [
        { code: 'M1', name: 'Original drop siding', spec: 'Fir, repaired and painted', where: 'Original hall' },
        { code: 'M2', name: 'Asphalt shingles', spec: 'Replaced with standing seam steel', where: 'Gambrel roof' },
        { code: 'M3', name: 'Entry doors', spec: 'New pair in the original opening', where: 'South gable' },
        { code: 'M4', name: 'Maple floor', spec: 'Original, refinished', where: 'Dance floor' }
      ]
    },
    {
      slug: 'calmar-seed-barn',
      name: 'Calmar Seed Barn Studio',
      town: 'Calmar',
      county: 'Winneshiek',
      map: [36, 18],
      type: 'small',
      status: 'built',
      year: 2020,
      area: 1010,
      featured: false,
      client: 'A potter and a furniture maker',
      summary: 'A 1940s gothic-arch seed barn turned into a pottery and woodworking studio, with a kiln room and a glazed barn door.',
      story: [
        'The barn’s laminated arch ribs were sound; the skin was not. We reclad it in new board siding over a ventilated, insulated wall, so the arched space inside stays exactly as it was.',
        'The big sliding barn door became a glazed wall with a new sliding door outside it: closed in winter, open all summer. The kiln room at the back has its own fire separation and a roof vent.',
        'It was our first project in the farm buildings around Calmar, and it led to most of the ones since.'
      ],
      facts: { stories: '1 with loft', structure: 'Laminated arch ribs, original 1946', energy: 'Radiant slab, wood stove' },
      collaborators: ['Ostby Structural, structural assessment'],
      awards: [],
      plan: {
        label: 'Floor plan',
        north: 0,
        outline: [[0, 0], [24, 0], [24, 40], [0, 40]],
        rooms: [
          { name: 'Studio', x: 0, y: 0, w: 24, h: 26, note: 'Two wheels, two workbenches and a 24-foot open span under the arch.' },
          { name: 'Kiln room', x: 0, y: 26, w: 14, h: 14, note: 'Fire-rated walls and a roof vent over the electric kiln.' },
          { name: 'Clay storage', x: 14, y: 26, w: 10, h: 7, note: 'Kept above freezing all winter by the radiant slab.' },
          { name: 'Washroom', x: 14, y: 33, w: 10, h: 7, note: 'Clay trap sink and a toilet.' }
        ],
        windows: [[4, 0, 20, 0], [0, 8, 0, 16], [24, 8, 24, 16]],
        doors: [[2, 0, 3, 0]]
      },
      section: {
        width: 24,
        profile: [[0, 0], [24, 0], [24, 6], [23, 12], [20.5, 17.5], [16.5, 21.5], [12, 23], [7.5, 21.5], [3.5, 17.5], [1, 12], [0, 6]],
        levels: [{ z: 0, label: 'Floor' }, { z: 23, label: 'Crown' }],
        spaces: [{ x: 12, z: 6, name: 'Studio' }],
        ground: [[-8, 0], [32, 0]]
      },
      elevation: {
        label: 'South elevation',
        width: 24,
        profile: [[0, 0], [24, 0], [24, 6], [23, 12], [20.5, 17.5], [16.5, 21.5], [12, 23], [7.5, 21.5], [3.5, 17.5], [1, 12], [0, 6]],
        cladding: 'board',
        lines: [[4, 11, 20, 11]],
        openings: [
          { x: 5, z: 0, w: 14, h: 10.5, kind: 'glass' },
          { x: 9.5, z: 13, w: 5, h: 5, kind: 'window' }
        ],
        tags: [{ code: 'M1', x: 2.5, z: 4 }, { code: 'M2', x: 12, z: 6 }, { code: 'M3', x: 18, z: 17 }]
      },
      axon: { depth: 40 },
      materials: [
        { code: 'M1', name: 'Board siding', spec: 'Rough-sawn white oak, vertical, barn red stain', where: 'Arched walls' },
        { code: 'M2', name: 'Glazed door wall', spec: 'Steel-framed glass behind a new sliding barn door', where: 'South gable' },
        { code: 'M3', name: 'Arch roof', spec: 'Standing seam steel, curved on site', where: 'Roof' }
      ]
    }
  ];

  var PEOPLE = [
    { id: 'sigrid', name: 'Sigrid Engebretson', role: 'Founding principal, AIA', group: 'principal', initials: 'SE', since: 2011, bio: 'Grew up on a dairy farm near Ridgeway, studied at Iowa State and spent nine years at a firm in La Crosse before moving home to start Lintel. She leads the houses and the farm buildings, and still draws every wall section by hand first.', fact: 'Has measured 41 barns.' },
    { id: 'oren', name: 'Oren Amadi', role: 'Principal, AIA', group: 'principal', initials: 'OA', since: 2015, bio: 'Came to Decorah to teach a studio at the college and stayed. Oren leads the civic and preservation work: libraries, halls, storefronts and the long public meetings that come with them.', fact: 'Sits on the city’s historic preservation commission.' },
    { id: 'berit', name: 'Berit Kvale', role: 'Project architect', group: 'team', initials: 'BK', since: 2018, bio: 'Runs projects from schematic design through permits. Berit wrote the studio’s detail library and is the person contractors call first.', fact: 'Licensed in Iowa and Minnesota.' },
    { id: 'leif', name: 'Leif Thorsrud', role: 'Architectural designer', group: 'team', initials: 'LT', since: 2022, bio: 'Builds the models, the energy models and most of the drawings you see on this site. On the path to licensure, four exams down.', fact: 'Builds a basswood model of every house.' },
    { id: 'dorota', name: 'Dorota Kasprzak', role: 'Construction administrator', group: 'team', initials: 'DK', since: 2019, bio: 'Spent fifteen years as a site superintendent before joining us. Dorota visits every site under construction each week and keeps the punch lists honest.', fact: 'Drives about 14,000 miles a year for site visits.' },
    { id: 'astrid', name: 'Astrid Wendt', role: 'Studio manager', group: 'team', initials: 'AW', since: 2016, bio: 'Keeps the schedule, the contracts and the books, and answers the phone. If you call the studio, you will most likely talk to Astrid first.', fact: 'Knows every county’s permit office by first name.' }
  ];

  // Past recognition. Dates are real dates in the past and are shown as written.
  var AWARDS = [
    { date: '2026-08-21', title: 'Honor Award', body: 'Driftless Design Awards', project: 'trout-run-house' },
    { date: '2023-10-14', title: 'Preservation Award', body: 'Upper Iowa Preservation League', project: 'arcade-block-storefront' },
    { date: '2023-08-18', title: 'Merit Award', body: 'Driftless Design Awards', project: 'burr-oak-meeting-house' },
    { date: '2022-08-26', title: 'Small Project Citation', body: 'Driftless Design Awards', project: 'yellow-river-cabin' }
  ];
  var PUBLICATIONS = [
    { date: '2026-04-01', outlet: 'Bluff Country Quarterly', title: 'Small rooms, long views', project: 'yellow-river-cabin' },
    { date: '2025-09-01', outlet: 'Midwest Dwelling', title: 'A farmhouse kept whole', project: 'canoe-creek-farmhouse' },
    { date: '2024-05-15', outlet: 'Prairie Lines', title: 'The hall a village built', project: 'burr-oak-meeting-house' }
  ];

  /* ------------------------------------------------------------------
   * The six phases of working with Lintel. `weeks` are typical durations by brief project type and are used
   * by the brief builder (start.html) after scaling by size.
   * ------------------------------------------------------------------ */
  var PHASES = [
    {
      id: 'predesign', sheet: 'G-001', name: 'Pre-design',
      weeks: { house: 4, renovation: 4, small: 3, civic: 8 },
      studio: 'We visit the site, measure what is there, check zoning and septic or sewer, and write a program: every room, its size and what it is for.',
      client: 'Walk the site with us, share a wish list, a budget and a schedule, and gather the survey, deed and any old drawings.',
      out: 'A program, a site analysis and a budget check'
    },
    {
      id: 'schematic', sheet: 'A-001', name: 'Schematic design',
      weeks: { house: 6, renovation: 5, small: 4, civic: 8 },
      studio: 'Two or three different plans and massing studies, drawn and modeled, with rough costs for each.',
      client: 'Live with the options, tell us what works and what doesn’t, and choose a direction.',
      out: 'A chosen plan, a model and a cost range'
    },
    {
      id: 'development', sheet: 'A-201', name: 'Design development',
      weeks: { house: 8, renovation: 6, small: 4, civic: 10 },
      studio: 'The chosen plan in detail: structure, windows, materials, kitchens and baths, heating and cooling, with the engineers.',
      client: 'Choose materials and fixtures with us, and review the updated cost estimate.',
      out: 'Material and fixture selections, an updated estimate'
    },
    {
      id: 'documents', sheet: 'A-501', name: 'Permits and construction documents',
      weeks: { house: 10, renovation: 8, small: 6, civic: 12 },
      studio: 'The full drawing set and specifications a builder prices and builds from, and the permit applications.',
      client: 'Answer questions as they come up and sign the permit applications.',
      out: 'A permit set and a bid set'
    },
    {
      id: 'bidding', sheet: 'G-101', name: 'Bidding and negotiation',
      weeks: { house: 4, renovation: 4, small: 3, civic: 6 },
      studio: 'We send the drawings to two to four builders, answer their questions and compare the bids line by line.',
      client: 'Meet the builders, pick one and sign the construction contract.',
      out: 'A construction contract'
    },
    {
      id: 'construction', sheet: 'A-901', name: 'Construction administration',
      weeks: { house: 40, renovation: 30, small: 20, civic: 48 },
      studio: 'Weekly site visits, answers to the builder’s questions, review of every payment request and the final punch list.',
      client: 'Make the decisions that come up on site and keep paying the builder on schedule.',
      out: 'A finished building and a set of as-built drawings'
    }
  ];

  var FAQS = [
    { q: 'How much does an architect cost?', a: 'For houses and renovations our fee is usually 10 to 15 percent of the construction cost, billed monthly by phase. Small buildings and studies can be a fixed fee. We write the fee into a proposal after the first meeting, before you commit to anything.' },
    { q: 'Do you work outside northeast Iowa?', a: 'Mostly within about an hour of Decorah, because we visit every site each week during construction. We have worked in southeast Minnesota and southwest Wisconsin when the project suits us.' },
    { q: 'Can you help us find land?', a: 'Yes. Before you buy, we can walk a site with you and look at slope, sun, access, septic and zoning. It is a short, fixed-fee study and it has saved clients from more than one bad lot.' },
    { q: 'Do you work with any builder?', a: 'We work with whoever you choose, and we can suggest builders we have worked with. Most of our projects are bid to two to four contractors.' },
    { q: 'How long does it all take?', a: 'A new house is usually eight to ten months of design and permits, then nine to twelve months of construction. The brief builder on our Start a project page works out a timeline for your project from today.' },
    { q: 'Will you design something small?', a: 'Yes. Cabins, accessory dwellings, studios and porches are some of our favorite projects. Our smallest so far is a 140-square-foot sauna.' }
  ];

  /* ------------------------------------------------------------------
   * Brief builder (start.html). See DOCS.md, "Brief builder", for the exact rules.
   * ------------------------------------------------------------------ */
  var BRIEF = {
    types: {
      house: { label: 'A new house', hint: 'On land you own or are buying' },
      renovation: { label: 'A renovation or addition', hint: 'An older house, farmhouse or storefront' },
      small: { label: 'A small building', hint: 'A cabin, studio, accessory dwelling or barn' },
      civic: { label: 'A civic or community building', hint: 'A library, hall, chapel or nonprofit space' }
    },
    sites: {
      owned: { label: 'We own the site', extraWeeks: 0 },
      contract: { label: 'We have a site under contract', extraWeeks: 2 },
      looking: { label: 'We are still looking', extraWeeks: 6 },
      existing: { label: 'It’s an existing building', extraWeeks: 3 }
    },
    sizes: {
      s: { label: 'Under 800 sq ft', mid: 600, factor: 0.75 },
      m: { label: '800 to 1,800 sq ft', mid: 1300, factor: 1 },
      l: { label: '1,800 to 3,000 sq ft', mid: 2400, factor: 1.25 },
      xl: { label: 'Over 3,000 sq ft', mid: 3600, factor: 1.5 }
    },
    budgets: {
      b1: { label: 'Under $350,000', mid: 275000 },
      b2: { label: '$350,000 to $700,000', mid: 525000 },
      b3: { label: '$700,000 to $1.2 million', mid: 950000 },
      b4: { label: 'Over $1.2 million', mid: 1500000 }
    },
    // Typical construction cost per square foot in northeast Iowa, by project type (low, high).
    costPerSqFt: { house: [325, 450], renovation: [210, 340], small: [300, 420], civic: [380, 520] },
    priorities: {
      energy: { label: 'Energy and comfort', note: 'We model the envelope in design development and aim for walls and windows that make a small heat pump enough.' },
      aging: { label: 'Aging in place', note: 'One-level living where the site allows, wide halls, curbless showers and blocking for grab bars from day one.' },
      daylight: { label: 'Daylight and views', note: 'We study the sun on your site in every season before placing a single window.' },
      upkeep: { label: 'Low upkeep', note: 'Materials that weather instead of needing paint: steel roofs, stone, untreated cedar and hemlock.' },
      craft: { label: 'Materials and craft', note: 'We draw the joints, the trim and the built-ins ourselves and work with local millworkers.' },
      certainty: { label: 'Budget certainty', note: 'A cost estimate at the end of every phase, and the option to bring a builder in early.' },
      outdoors: { label: 'Outdoor living', note: 'Porches, terraces and courtyards planned as rooms, sheltered from the northwest wind.' },
      history: { label: 'Historic character', note: 'Measured drawings of what is there, and new work that respects it without copying it.' }
    },
    maxPriorities: 3,
    // How many move-in seasons to offer, and how far ahead the first one starts (days from today).
    seasonCount: 8,
    seasonLeadDays: 182
  };

  // Studio capacity: new design work starts on a Monday at least `leadDays` from today, plus `queueWeeks`
  // for types the studio is currently busier with.
  var CAPACITY = {
    leadDays: 21,
    queueWeeks: { house: 0, renovation: 0, small: 0, civic: 8 },
    note: 'We take on four new projects a quarter, so we can give each one a principal.'
  };

  // First meetings: Tuesdays, Wednesdays and Thursdays at 10:00 a.m. and 3:00 p.m. Central, at least
  // `leadDays` from today, never on a US federal holiday.
  var CONSULT = {
    days: [2, 3, 4],
    times: ['10:00', '15:00'],
    leadDays: 3,
    count: 6,
    modes: {
      studio: 'At the studio in Decorah',
      site: 'On your site (within an hour of Decorah)',
      video: 'Video call'
    }
  };

  /* ------------------------------------------------------------------
   * Journal. Dates are real past dates. `body` paragraphs are plain text.
   * ------------------------------------------------------------------ */
  var POSTS = [
    {
      slug: 'steel-at-turkey-river', date: '2026-11-12', tag: 'Site visit', author: 'dorota', project: 'turkey-river-library',
      title: 'Steel day at the Turkey River Library',
      dek: 'The frame for the reading hall went up in two days, and the roof monitor finally has a shape you can stand under.',
      body: [
        'The crane arrived in Elkader at seven on a Tuesday, and by Wednesday afternoon every column and beam of the reading hall was set. Steel goes up fast; it is the months before that take the time, with shop drawings checked against ours connection by connection.',
        'The roof monitor is the part people have asked about most. On paper it is a 20-foot-wide box sitting on the roof. Standing under it on Wednesday, with the sky showing through the open frame, it was obvious how much light the room will get.',
        'Next comes the metal roof deck, then the brick. The board has asked for a hard-hat tour for donors once the building is closed in, and we will be there for it.',
        'If you drive past, the old library is open as usual. The temporary entrance is on the north side.'
      ]
    },
    {
      slug: 'why-we-draw-by-hand', date: '2026-10-03', tag: 'Practice', author: 'sigrid',
      title: 'Why we still draw the wall section by hand',
      dek: 'Every project here starts with one wall section drawn in pencil at full size. It’s slower, and that is the point.',
      body: [
        'Every project at Lintel starts the same way: one wall section, from footing to roof, drawn in pencil on a long sheet of vellum at full size. It takes most of a day.',
        'Drawing it by hand forces every decision. You cannot draw a line for the vapor control layer without knowing which side of the insulation it goes on, and you cannot draw the window sill without knowing what the water does when it reaches it.',
        'After that, everything goes into the computer like anywhere else. But the full-size section stays pinned to the wall by the project table until the building is done, and contractors who visit the studio always stop to look at it.',
        'We have 63 of them now, rolled up in a flat file. Someday we will hang them all in a row.'
      ]
    },
    {
      slug: 'trout-run-honor-award', date: '2026-08-21', tag: 'Award', author: 'oren', project: 'trout-run-house',
      title: 'Trout Run House wins an Honor Award',
      dek: 'The jury called it “a house that lets the slope keep its shape.” We couldn’t have put it better.',
      body: [
        'Trout Run House received an Honor Award at this year’s Driftless Design Awards, the highest of the three levels. The jury singled out the stepped plinth and the single roof that ties the house together.',
        'The award belongs to a lot of people: the owners, who let us keep the house to one floor and one roof; Haugen & Fosse, who poured a plinth that steps four times without a crack; and Ostby Structural, who made the long window wall work without a single post in it.',
        'It is our third award from the program, after Burr Oak Meeting House in 2023 and Yellow River Cabin in 2022.'
      ]
    },
    {
      slug: 'three-quarries', date: '2026-06-09', tag: 'Materials', author: 'berit', project: 'paint-creek-house',
      title: 'Limestone from three quarries',
      dek: 'Choosing the stone for Paint Creek House meant visiting three quarries in one day and bringing home a trunk full of samples.',
      body: [
        'The north wall of Paint Creek House is stone, and the owners wanted it to come from close by. Northeast Iowa sits on dolomite, a hard, buff limestone that has built barns, churches and bridges here for 170 years.',
        'We visited three quarries in one long day. One had beautiful color but stone that split thin. One cut a perfect ashlar but was a two-hour haul. The third, twelve miles from the site, had a split face with rust-colored seams the owners loved at first sight.',
        'Samples are now stacked against the studio wall, wet and dry, in morning and evening light. The choice is made, but we like to live with a material for a few weeks before we draw it into the specifications.'
      ]
    },
    {
      slug: 'arcade-block-four-years', date: '2026-04-17', tag: 'Revisit', author: 'oren', project: 'arcade-block-storefront',
      title: 'Four years on: the Arcade Block',
      dek: 'We went back to Cresco to see how the restored storefront is holding up, and to buy a few books.',
      body: [
        'We try to visit every finished building after a few years, without an agenda, just to see how it is used. The Arcade Block was due.',
        'The wood storefront has weathered well, with one sill that needs repainting on the side the snowplow sprays. The lime mortar has turned the color of the old mortar, which is exactly what it is supposed to do.',
        'Inside, the bookseller has moved the shelves around twice, which is why we put them on casters. The children’s corner under the old skylight is the busiest part of the shop.',
        'We left with a stack of books and one note for our detail library: on main streets, specify the sill paint for road salt.'
      ]
    },
    {
      slug: 'what-predesign-is', date: '2026-02-05', tag: 'Process', author: 'astrid',
      title: 'What pre-design is, and why it’s worth a month',
      dek: 'Before we draw a plan, we spend a few weeks learning the site, the rules and your life. Here is what happens in that time.',
      body: [
        'People are often surprised that the first month with an architect involves no drawings of the house. Pre-design is where we learn what the house has to be before we decide what it looks like.',
        'We walk the site in at least two seasons if we can, check the zoning, the septic or sewer, the soils and the setbacks, and find out what the county will and will not allow. On a renovation we measure everything and draw the building as it is.',
        'Then we write a program: every room, its size, what happens in it and what it is next to. It reads like a long letter, and clients tell us it is the first time they have seen their plans in one place.',
        'At the end we check the program against the budget. If they do not match, it is much cheaper to find out now than after the drawings are done.'
      ]
    },
    {
      slug: 'winter-site-visits', date: '2025-12-10', tag: 'Site visit', author: 'sigrid',
      title: 'What we look for on a winter site visit',
      dek: 'Snow tells you things about a site that summer never will: where the wind drifts, where the sun lands and where the water goes.',
      body: [
        'We ask every client with new land to let us visit it in winter. It is the season that tells the truth.',
        'Drifts show where the wind comes from and where a house would trap snow against its walls. The low sun shows which parts of the site get winter light and which sit in the shadow of a hill from November to February.',
        'Melt shows where the water goes. On one site near Calmar, the spot the owners loved for the house turned out to be where every spring thaw ran across the field.',
        'Bring boots. We bring the thermos.'
      ]
    }
  ];

  return {
    STUDIO: STUDIO,
    TYPES: TYPES,
    STATUSES: STATUSES,
    SORTS: SORTS,
    COUNTIES: COUNTIES,
    RIVERS: RIVERS,
    TOWNS: TOWNS,
    PROJECTS: PROJECTS,
    PEOPLE: PEOPLE,
    AWARDS: AWARDS,
    PUBLICATIONS: PUBLICATIONS,
    PHASES: PHASES,
    FAQS: FAQS,
    BRIEF: BRIEF,
    CAPACITY: CAPACITY,
    CONSULT: CONSULT,
    POSTS: POSTS
  };
})();
