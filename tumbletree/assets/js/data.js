/* Tumbletree — site data
 * Everything the pages work out (tuition, the daily rhythm, menus, closures, tours, waitlist outlooks) reads from
 * this one object. Edit the values here; assets/js/main.js does the rest. See DOCS.md, "Content".
 * Times are 24-hour "HH:MM" in the center's time zone (SITE.timeZone). Prices are whole US dollars.
 */
window.TUMBLETREE = {
  SITE: {
    name: 'Tumbletree',
    timeZone: 'America/Chicago',
    town: 'Ames, Iowa',
    open: '06:45',   // doors open, Monday to Friday
    close: '17:45',  // last pickup
    phone: '(515) 555-0148',
    email: 'hello@tumbletree.example',
    tourHost: 'Ebony Pruett'
  },

  /* Age groups (rooms), youngest first. `kind` is the label inside a sentence ("Big Oaks (pre-K)"). A child's group comes from their age in whole months:
     minMonths <= age < maxMonths. Babies can start at 6 weeks (MIN_START_DAYS). */
  GROUPS: [
    { id: 'acorns', name: 'Acorns', label: 'Infants', kind: 'infants', ages: '6 weeks to 15 months', minMonths: 0, maxMonths: 15, ratio: '1:4', size: 8 },
    { id: 'saplings', name: 'Saplings', label: 'Toddlers', kind: 'toddlers', ages: '15 months to 3 years', minMonths: 15, maxMonths: 36, ratio: '1:5', size: 10 },
    { id: 'birches', name: 'Birches', label: 'Preschool', kind: 'preschool', ages: '3-year-olds', minMonths: 36, maxMonths: 48, ratio: '1:7', size: 14 },
    { id: 'oaks', name: 'Big Oaks', label: 'Pre-K', kind: 'pre-K', ages: '4-year-olds, the year before kindergarten', minMonths: 48, maxMonths: 60, ratio: '1:9', size: 18 },
    { id: 'treehouse', name: 'Treehouse Club', label: 'School-age', kind: 'school-age', ages: '5 to 8, before and after school', minMonths: 60, maxMonths: 108, ratio: '1:12', size: 24 }
  ],
  MIN_START_DAYS: 42,     // infants start at 6 weeks old
  MAX_DUE_DAYS: 280,      // a due date may be up to 40 weeks ahead

  /* Weekly tuition by group, schedule and days a week (2, 3 or 5).
     full = up to 10 hours between 6:45 a.m. and 5:45 p.m.; half = 7:30 a.m. to 12:30 p.m. with lunch.
     Acorns come for full days only (half: null). Treehouse Club is priced by before school, after school or both. */
  TUITION: {
    acorns: { full: { 2: 175, 3: 245, 5: 365 }, half: null },
    saplings: { full: { 2: 164, 3: 228, 5: 340 }, half: { 2: 107, 3: 148, 5: 221 } },
    birches: { full: { 2: 142, 3: 198, 5: 295 }, half: { 2: 92, 3: 129, 5: 192 } },
    oaks: { full: { 2: 135, 3: 188, 5: 280 }, half: { 2: 88, 3: 122, 5: 182 } },
    treehouse: { before: { 2: 30, 3: 42, 5: 65 }, after: { 2: 48, 3: 68, 5: 105 }, both: { 2: 70, 3: 98, 5: 150 } }
  },
  DAYS_OPTIONS: [2, 3, 5],
  SIBLING_DISCOUNT: 0.1,  // 10% off for every child after the first (rounded to whole dollars)
  REGISTRATION_FEE: 95,   // once per child, when a spot is offered
  WEEKS_PER_YEAR: 52,     // monthly = weekly x 52 / 12, rounded to whole dollars

  /* The day, room by room. Each block runs from `at` until the next block (the last one until SITE.close). */
  SCHEDULES: {
    acorns: [
      { at: '06:45', icon: 'arrive', title: 'Arrivals and cuddles', text: 'A warm hand-off at the door. Bottles and breakfast as each baby is ready.' },
      { at: '08:30', icon: 'play', title: 'Floor play and tummy time', text: 'Rattles, mirrors and soft blocks on the big quilt, with a teacher on the floor too.' },
      { at: '09:30', icon: 'nap', title: 'Morning naps', text: 'Babies sleep when they are tired, on their backs in their own crib. Awake babies get songs and lap time.' },
      { at: '10:30', icon: 'outdoor', title: 'Buggy walk or porch time', text: 'Six-seat buggy rides around the block, or blankets on the shady porch.' },
      { at: '11:15', icon: 'meal', title: 'Lunch and bottles', text: 'Purees, soft finger foods and bottles, following each family’s feeding plan.' },
      { at: '12:15', icon: 'nap', title: 'Afternoon naps', text: 'Lights low and white noise on. Teachers check on sleeping babies every few minutes.' },
      { at: '14:30', icon: 'music', title: 'Songs, books and sensory play', text: 'Board books, scarves, water mats and the crinkly basket.' },
      { at: '15:30', icon: 'meal', title: 'Snack and bottles', text: 'A soft snack for eaters and bottles on each baby’s own timing.' },
      { at: '16:00', icon: 'outdoor', title: 'Outdoor time or play gym', text: 'The infant yard, or crawling tunnels in the play gym when it’s cold.' },
      { at: '17:00', icon: 'home', title: 'Quiet play and pickup', text: 'Calm toys, a fresh diaper and the day’s notes ready for you.' }
    ],
    saplings: [
      { at: '06:45', icon: 'arrive', title: 'Arrivals and free play', text: 'Blocks, trucks and the play kitchen while friends arrive.' },
      { at: '07:45', icon: 'meal', title: 'Breakfast', text: 'Family-style at the low tables, pouring from little pitchers.' },
      { at: '08:30', icon: 'circle', title: 'Morning circle', text: 'A hello song, the weather and who is here today.' },
      { at: '08:45', icon: 'art', title: 'Art and messy play', text: 'Painting with brushes, sponges and sometimes hands. Smocks on.' },
      { at: '09:30', icon: 'outdoor', title: 'Outdoor play', text: 'Sandbox, push wagons and the little hill in the toddler yard.' },
      { at: '10:30', icon: 'story', title: 'Stories and potty break', text: 'Two short books, then diapers, potty tries and handwashing.' },
      { at: '11:00', icon: 'meal', title: 'Lunch', text: 'Spoons, forks and plenty of practice. Teachers sit and eat with the children.' },
      { at: '11:45', icon: 'nap', title: 'Nap', text: 'Cots, their own blanket and lovey, and back rubs if they like.' },
      { at: '14:30', icon: 'meal', title: 'Wake up and snack', text: 'Children wake at their own pace, then potty and snack.' },
      { at: '15:00', icon: 'music', title: 'Music and movement', text: 'Shakers, dancing and the parachute.' },
      { at: '15:45', icon: 'outdoor', title: 'Outdoor play', text: 'Back outside, or the play gym when it’s too cold or wet.' },
      { at: '16:45', icon: 'home', title: 'Quiet play and pickup', text: 'Puzzles and books until you arrive.' }
    ],
    birches: [
      { at: '06:45', icon: 'arrive', title: 'Arrivals and free play', text: 'Table toys and drawing while friends arrive.' },
      { at: '07:45', icon: 'meal', title: 'Breakfast', text: 'Family-style, with helpers who set the table.' },
      { at: '08:30', icon: 'circle', title: 'Morning meeting', text: 'Songs, the job chart and a plan for the day.' },
      { at: '08:45', icon: 'play', title: 'Learning centers', text: 'Blocks, dramatic play, sensory table, art, books and the science shelf.' },
      { at: '10:00', icon: 'outdoor', title: 'Outdoor play', text: 'Bikes, the climbing dome, mud kitchen and garden boxes.' },
      { at: '11:00', icon: 'learn', title: 'Small groups', text: 'Letters, counting and fine-motor games in groups of four or five.' },
      { at: '11:30', icon: 'meal', title: 'Lunch', text: 'Serving themselves and talking about their morning.' },
      { at: '12:15', icon: 'nap', title: 'Rest time', text: 'Cots and soft music. Children who don’t sleep get quiet books after 45 minutes.' },
      { at: '14:30', icon: 'meal', title: 'Snack', text: 'Afternoon snack and a story.' },
      { at: '15:00', icon: 'art', title: 'Art studio and science', text: 'Clay, collage, magnets, seeds and this month’s project.' },
      { at: '15:45', icon: 'outdoor', title: 'Outdoor play', text: 'Back outside, or the play gym in bad weather.' },
      { at: '16:45', icon: 'home', title: 'Stories and pickup', text: 'Read-alouds on the big rug until you arrive.' }
    ],
    oaks: [
      { at: '06:45', icon: 'arrive', title: 'Arrivals and free play', text: 'Games, drawing and building while friends arrive.' },
      { at: '07:45', icon: 'meal', title: 'Breakfast', text: 'Family-style, with this week’s table helpers.' },
      { at: '08:30', icon: 'circle', title: 'Morning meeting', text: 'The calendar, the weather graph and the plan for the day.' },
      { at: '08:45', icon: 'story', title: 'Reading and writing', text: 'Letter sounds, name writing, journals and a shared big book.' },
      { at: '09:30', icon: 'learn', title: 'Math and building', text: 'Counting, patterns, shapes and measuring with unit blocks.' },
      { at: '10:15', icon: 'outdoor', title: 'Outdoor play', text: 'Bikes, the climbing dome, the garden and running games.' },
      { at: '11:15', icon: 'learn', title: 'Science and projects', text: 'Long projects the class chooses: birds, bridges, the life of a pumpkin.' },
      { at: '11:45', icon: 'meal', title: 'Lunch', text: 'Serving themselves and cleaning up after.' },
      { at: '12:30', icon: 'nap', title: 'Rest and quiet time', text: 'Thirty minutes on cots, then quiet books and puzzles for children who are awake.' },
      { at: '14:00', icon: 'meal', title: 'Snack', text: 'Afternoon snack and a chapter book.' },
      { at: '14:15', icon: 'learn', title: 'Choice time and clubs', text: 'Art studio, games club, dramatic play and the listening center.' },
      { at: '15:15', icon: 'outdoor', title: 'Outdoor play', text: 'Back outside, or the play gym in bad weather.' },
      { at: '16:30', icon: 'home', title: 'Stories, journals and pickup', text: 'A last story and journal drawings to share at pickup.' }
    ],
    treehouse: [
      { at: '06:45', icon: 'arrive', title: 'Before school', text: 'Breakfast, quiet games and a last look at homework.' },
      { at: '08:05', icon: 'school', title: 'Off to school', text: 'Teachers walk children to the school bus stop at the corner and wait until every bus has left.' },
      { at: '08:20', icon: 'school', title: 'At school', text: 'Treehouse Club meets again when school lets out.', away: true },
      { at: '15:15', icon: 'school', title: 'Back from school and snack', text: 'A teacher meets the bus at the corner. Snack and a chance to talk about the day.' },
      { at: '15:45', icon: 'story', title: 'Homework and reading', text: 'A quiet table, help when they ask for it, and a stack of library books.' },
      { at: '16:30', icon: 'outdoor', title: 'Clubs and outdoor play', text: 'Building club, art, board games or the big yard.' },
      { at: '17:15', icon: 'home', title: 'Pickup', text: 'Tidy up and a game of cards until you arrive.' }
    ]
  },

  /* Center closures. Holidays are worked out by rule for any year (see main.js, section 3):
     a holiday on a Saturday closes the Friday before, one on a Sunday the Monday after.
     `rule` names a rule in main.js; edit `name` freely. */
  CLOSURES: [
    { id: 'new-year', rule: 'newYear', name: 'New Year’s Day' },
    { id: 'memorial', rule: 'memorial', name: 'Memorial Day' },
    { id: 'july4', rule: 'july4', name: 'Independence Day' },
    { id: 'pd-summer', rule: 'fridayBeforeLabor', name: 'Teacher training day', note: 'Our staff spend the day on CPR, first aid and planning for the new school year.' },
    { id: 'labor', rule: 'labor', name: 'Labor Day' },
    { id: 'thanksgiving', rule: 'thanksgiving', name: 'Thanksgiving' },
    { id: 'thanksgiving-fri', rule: 'dayAfterThanksgiving', name: 'Day after Thanksgiving' },
    { id: 'christmas-eve', rule: 'christmasEve', name: 'Christmas Eve' },
    { id: 'christmas', rule: 'christmas', name: 'Christmas Day' },
    { id: 'pd-spring', rule: 'thirdFridayMarch', name: 'Teacher training day', note: 'Our staff spend the day on training and spring planning.' }
  ],
  // One-off closures as YYYY-MM-DD (a snow day, a move). Leave empty for none.
  CLOSED_DAYS: [],

  /* Family events, by rule as well (see EVENT_RULES in main.js, section 3). */
  EVENTS: [
    { id: 'sing-along', rule: 'secondThursdayDecember', time: '16:30', name: 'Winter sing-along', text: 'Every room sings two songs in the play gym. Cocoa after.' },
    { id: 'pajama', rule: 'lastFridayJanuary', time: '07:30', name: 'Pajama and pancake morning', text: 'Come in pajamas; pancakes for children and grown-ups at drop-off.' },
    { id: 'moving-up', rule: 'lastThursdayMay', time: '16:30', name: 'Big Oaks moving-up celebration', text: 'Our pre-K class says goodbye before kindergarten. Families of every room are welcome.' },
    { id: 'picnic', rule: 'secondThursdaySeptember', time: '17:00', name: 'Fall family picnic', text: 'Bring a blanket; we bring the food. Meet new families before the year gets going.' }
  ],

  /* Tours: Tuesday and Thursday mornings, strictly after today, skipping federal holidays (the day and the day
     observed) and center closures. A time is shown as full when (day * 3 + time index * 5) % 7 === 0,
     with day = days since 1970-01-01, so the picker looks lived-in. */
  TOUR_WEEKDAYS: [2, 4],
  TOUR_TIMES: ['09:30', '10:30'],
  TOUR_DAYS_SHOWN: 6,
  MAX_CHILDREN: 3,

  /* Waitlist outlook: score = months until the start month - WAIT_MONTHS[group]
     (+ MOVE_UP_BONUS[group] when the start month is in MOVE_UP_MONTHS).
     2 or more: Likely; 0 or 1: Possible; below 0: Waitlist. */
  WAIT_MONTHS: { acorns: 9, saplings: 6, birches: 4, oaks: 3, treehouse: 2 },
  MOVE_UP_MONTHS: [8, 9],
  MOVE_UP_BONUS: { acorns: 0, saplings: 2, birches: 3, oaks: 3, treehouse: 3 },
  OUTLOOKS: {
    likely: { label: 'Likely', text: 'A spot is likely by then.' },
    possible: { label: 'Possible', text: 'A spot is possible by then. Joining the waitlist now holds your place.' },
    waitlist: { label: 'Waitlist', text: 'Expect a wait. Join the waitlist and we’ll call you as spots open.' }
  },

  /* Four-week menu cycle. The week shown is MENUS[week % 4], with week = whole weeks since Monday, January 5, 1970.
     On Saturdays and Sundays the coming week is shown. tags: v = vegetarian. */
  MENUS: [
    [
      { breakfast: 'Oatmeal with cinnamon apples, milk', lunch: 'Turkey and bean chili, cornbread, green beans, pears', snack: 'Cheese cubes and whole-grain crackers' },
      { breakfast: 'Whole-wheat pancakes, strawberries, milk', lunch: 'Baked chicken drumsticks, brown rice, steamed carrots, orange wedges', snack: 'Yogurt with blueberries' },
      { breakfast: 'Scrambled eggs, whole-wheat toast, bananas', lunch: 'Spinach and ricotta lasagna rolls, side salad, peaches', snack: 'Hummus, cucumber coins and pita', v: true },
      { breakfast: 'Toasted oat cereal, milk, cantaloupe', lunch: 'Pork carnitas in soft corn tortillas, black beans, corn, mango', snack: 'Apple slices with sunflower seed butter' },
      { breakfast: 'Banana bread muffins (baked here), milk', lunch: 'Baked fish sticks, sweet potato wedges, peas, applesauce', snack: 'Graham crackers and milk' }
    ],
    [
      { breakfast: 'Cream of wheat with raisins, milk', lunch: 'Beef and vegetable stew, whole-wheat roll, pineapple', snack: 'String cheese and grapes (cut in quarters)' },
      { breakfast: 'Yogurt parfait with granola (nut-free) and berries', lunch: 'Black bean and cheese quesadillas, salsa, corn, kiwi', snack: 'Carrot sticks and ranch dip', v: true },
      { breakfast: 'French toast sticks, applesauce, milk', lunch: 'Chicken noodle soup, crackers, cheese, melon', snack: 'Pumpkin muffins (baked here)' },
      { breakfast: 'Egg and cheese breakfast burritos, pears', lunch: 'Turkey meatballs, whole-wheat spaghetti, broccoli, peaches', snack: 'Banana and milk' },
      { breakfast: 'Whole-grain waffles, blueberries, milk', lunch: 'Tuna salad sandwiches, tomato soup, cucumber slices, oranges', snack: 'Pretzels and cheese' }
    ],
    [
      { breakfast: 'Oatmeal with peaches, milk', lunch: 'Sloppy joes on whole-wheat buns, coleslaw, apple slices', snack: 'Yogurt and strawberries' },
      { breakfast: 'Bagels with cream cheese, melon, milk', lunch: 'Lentil and vegetable soup, cheese toast, pears', snack: 'Apple slices and cheese', v: true },
      { breakfast: 'Scrambled eggs, toast, orange wedges', lunch: 'Chicken and rice casserole, green beans, mandarin oranges', snack: 'Zucchini bread (baked here) and milk' },
      { breakfast: 'Toasted oat cereal, milk, bananas', lunch: 'Bean and cheese enchiladas, Spanish rice, corn, pineapple', snack: 'Whole-grain crackers and hummus', v: true },
      { breakfast: 'Blueberry pancakes, milk', lunch: 'Iowa pork loin, mashed potatoes, peas, applesauce', snack: 'Cottage cheese and peaches' }
    ],
    [
      { breakfast: 'Cream of rice with cinnamon, milk, pears', lunch: 'Chicken tortilla soup, cornbread, melon', snack: 'Cheese and whole-grain crackers' },
      { breakfast: 'English muffins with sunflower seed butter, bananas', lunch: 'Macaroni and cheese with broccoli, white beans, apple slices', snack: 'Yogurt and blueberries', v: true },
      { breakfast: 'Egg muffins with spinach, toast, oranges', lunch: 'Ground turkey tacos, lettuce, cheese, black beans, mango', snack: 'Oat bars (baked here) and milk' },
      { breakfast: 'Whole-wheat pancakes, peaches, milk', lunch: 'Baked salmon bites, brown rice, carrots, pears', snack: 'Cucumber and bell pepper strips with ranch' },
      { breakfast: 'Toasted oat cereal, milk, strawberries', lunch: 'Homemade cheese pizza on whole-wheat crust, salad, grapes (cut in quarters)', snack: 'Banana muffins (baked here)', v: true }
    ]
  ],
  MENU_NOTES: [
    'Our kitchen is peanut-free and tree-nut-free. Seed butters stand in for peanut butter.',
    'Milk at breakfast and lunch: whole milk until age 2, then 1%. Water is always out.',
    'Children with a food allergy or a diet from their doctor get a safe swap at every meal. Bring us the care plan and we post it in the kitchen and the classroom.',
    'Grapes, cherry tomatoes and meatballs are cut small for children under 4. We never serve popcorn, whole nuts or hard candy.',
    'Babies get breast milk or formula from home and foods from your family’s list, introduced one at a time with you.'
  ]
};
