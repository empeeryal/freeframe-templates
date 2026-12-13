/* Larkfield Financial Planning (Steward template) — all template JavaScript. Vanilla, no dependencies.
 *
 *  1. Data            firm details, hours, closures, intro calls, life stages, fees, tools, deadlines, articles, team
 *  2. Helpers         DOM, storage, money, Eastern time, dates, closed days
 *  3. Header          sticky header, accessible mobile menu
 *  4. Reveal          fade content in as it scrolls into view
 *  5. Open now        office status, hours table, upcoming closures
 *  6. Intro calls     open slots worked out from today; the home page list and the first-90-days timeline
 *  7. Life stages     who we help, as tabs
 *  8. Fees            fee calculator: AUM tiers blended, or a flat planning fee
 *  9. Tools           retirement projection with a chart, college savings goal, emergency fund
 * 10. Deadlines       tax and enrollment dates worked out by rule for any year
 * 11. Insights        articles, topic filter and the reading dialog
 * 12. Team            advisor portraits, bios and the focus filter
 * 13. Book            three-step intro call booking with a saved draft
 * 14. Contact form
 * 15. Back to top     (separate block at the end of the file)
 */
(function () {
  'use strict';

  /* After Back or a reload the browser may put values it remembers into fields once this script has run,
     without telling it. afterRestore(fix) runs `fix` when the page was loaded afresh (not when the browser
     brings it back whole from its back/forward cache), so what the page shows matches the controls. */
  function afterRestore(fix) {
    window.addEventListener('pageshow', function (e) { if (!e.persisted) fix(); });
  }

  /* ------------------------------------------------------------------
   * 1. Data — times are "HH:MM" in TIME_ZONE. Weekday indexes: 0 = Sunday … 6 = Saturday.
   * ------------------------------------------------------------------ */
  const TIME_ZONE = 'America/New_York';

  const BUSINESS = {
    name: 'Larkfield Financial Planning',
    phone: '(706) 555-0172',
    scheduler: 'Augustina'
  };

  // Office hours per weekday; null = closed all day.
  const HOURS = [
    null,               // Sunday
    ['08:30', '17:00'], // Monday
    ['08:30', '17:00'],
    ['08:30', '17:00'],
    ['08:30', '17:00'], // Thursday
    ['08:30', '15:00'], // Friday
    null                // Saturday
  ];

  // Holidays the office closes for, worked out for any year in closedDays(). Remove an id to work that day.
  const CLOSED_HOLIDAYS = ['new-year', 'mlk', 'memorial', 'juneteenth', 'independence', 'labor', 'thanksgiving', 'thanksgiving-friday', 'christmas-eve', 'christmas'];
  // One-off closures on top of the holidays, as { date: 'YYYY-MM-DD', label }.
  // Example: { date: '2027-03-12', label: 'Team planning day' }
  const EXTRA_CLOSED = [];

  // Free 30-minute intro calls: start times offered on each weekday (none on weekends or closed days).
  const INTRO_TIMES = [
    [],                                    // Sunday
    ['09:00', '10:30', '13:30', '15:00'],  // Monday
    ['09:00', '10:30', '13:30', '15:00'],
    ['09:00', '10:30', '13:30', '15:00'],
    ['09:00', '10:30', '13:30', '15:00'],  // Thursday
    ['09:00', '10:30'],                    // Friday
    []                                     // Saturday
  ];
  const INTRO_MINUTES = 30;
  // The booking page offers this many open days, starting with the next business day (never today).
  const INTRO_DAYS_SHOWN = 10;
  // Demo availability: about 3 in 10 times show as already booked, the same ones for everyone.
  // A real site loads its free times from its scheduling tool instead (see DOCS.md).
  const BOOKED_OUT_OF_10 = 3;
  const CALL_FORMATS = {
    video: 'Video call',
    phone: 'Phone call',
    office: 'At our Walton Way office'
  };

  // Who we help, on the home page tabs and in the booking questionnaire. advisor: the TEAM id who takes the call.
  const LIFE_STAGES = {
    early: {
      name: 'Starting out', ages: 'Usually 25–35', advisor: 'florentine',
      lead: 'Student loans, a first 401(k), maybe a first house. The habits you set now do most of the work later.',
      concerns: ['Paying down loans while still saving', 'Choosing 401(k) investments and Roth or pre-tax', 'Saving for a down payment', 'Disability and term life coverage once someone depends on you'],
      service: 'planning'
    },
    family: {
      name: 'Growing family', ages: 'Usually 30–45', advisor: 'florentine',
      lead: 'Childcare, college, two careers and a house that suddenly feels small. We help the pieces fit in one plan.',
      concerns: ['College savings without shortchanging retirement', 'Life and disability insurance that matches the mortgage', 'Wills and guardians for young children', 'A budget both partners can live with'],
      service: 'college'
    },
    owner: {
      name: 'Business owners', ages: 'Any age', advisor: 'lucius',
      lead: 'Irregular income, a business that is most of your net worth and a retirement plan you set up yourself.',
      concerns: ['Solo 401(k), SEP or SIMPLE: which fits', 'Paying yourself and setting aside quarterly taxes', 'Key-person and buy-sell insurance', 'A plan for selling or handing on the business'],
      service: 'planning'
    },
    preretire: {
      name: 'Five to ten years out', ages: 'Usually 50–62', advisor: 'lorraine',
      lead: 'Your peak earning years, and the last stretch to shape how retirement will actually work.',
      concerns: ['Catch-up contributions and where to put them', 'When to claim Social Security', 'Health coverage before Medicare at 65', 'Pensions, buyouts and stock plans'],
      service: 'retirement'
    },
    retired: {
      name: 'In retirement', ages: '60 and over', advisor: 'lorraine',
      lead: 'Turning savings into a paycheck, keeping taxes in check and making sure the plan still works at 90.',
      concerns: ['A monthly income from savings, pensions and Social Security', 'Required minimum distributions and Roth conversions', 'Medicare plan choices each fall', 'Beneficiaries, gifts and an estate plan that matches the accounts'],
      service: 'retirement'
    },
    transition: {
      name: 'After a loss or a windfall', ages: 'Any age', advisor: 'lorraine',
      lead: 'Widowhood, divorce, an inheritance or a sale. We go slowly, sort out what is urgent and leave the rest for later.',
      concerns: ['What must happen in the first 90 days, and what can wait', 'Retitling accounts and updating beneficiaries', 'Inherited IRA rules', 'Rebuilding the plan around one income or new money'],
      service: 'estate'
    }
  };

  // Topics on the booking questionnaire.
  const CALL_TOPICS = {
    retire: 'Am I on track for retirement?',
    income: 'Turning savings into income',
    invest: 'How my investments are set up',
    college: 'Saving for college',
    insurance: 'Life, disability or long-term care insurance',
    tax: 'Taxes and Roth conversions',
    estate: 'Wills, trusts and beneficiaries',
    business: 'My business'
  };
  const ASSET_RANGES = {
    under250: 'Under $250,000',
    to1m: '$250,000 to $1 million',
    to3m: '$1 million to $3 million',
    over3m: 'Over $3 million',
    skip: 'I’d rather say on the call'
  };
  const HAS_ADVISOR = { no: 'No', yes: 'Yes, and I’m looking for a second opinion', diy: 'I manage it myself' };

  /* Fees. AUM (assets under management) tiers are blended like tax brackets: each rate applies only to the dollars
     in its band. upTo: the top of the band in dollars (Infinity for the last). The annual fee is never below
     AUM_MIN_FEE, and it includes ongoing planning, so investment clients pay no separate planning fee. */
  const AUM_TIERS = [
    { upTo: 500000, rate: 1.00 },
    { upTo: 1000000, rate: 0.75 },
    { upTo: 2000000, rate: 0.50 },
    { upTo: Infinity, rate: 0.35 }
  ];
  const AUM_MIN_FEE = 2400;
  const AUM_BILLED_PER_YEAR = 4; // quarterly, in arrears
  // Flat-fee plans for planning without investment management.
  const PLANS = {
    foundations: { name: 'Foundations plan', fee: 2400, weeks: 6, note: 'Cash flow, debt, savings targets, insurance check and a written action list.' },
    comprehensive: { name: 'Comprehensive plan', fee: 3600, weeks: 8, note: 'Everything in Foundations plus retirement income, tax projections, college and estate coordination.' },
    owner: { name: 'Business owner plan', fee: 4800, weeks: 10, note: 'The comprehensive plan plus business retirement plans, entity questions and a succession outline.' }
  };
  const ONGOING_MONTHLY = 200; // optional ongoing planning after a flat-fee plan, per month
  const FEE_DEFAULTS = { mode: 'aum', assets: 750000, plan: 'comprehensive', ongoing: true };
  const ASSETS_MAX = 50000000;

  // Tool defaults. Ages and years are worked out from today, so the example always starts this year.
  const RETIRE_DEFAULTS = { age: 40, retireAge: 67, savings: 150000, monthly: 1000, rate: 6, inflation: 2.5 };
  const COLLEGE_DEFAULTS = { childAge: 4, cost: 26000, years: 4, costGrowth: 5, saved: 12000, rate: 5 };
  const COLLEGE_START_AGE = 18;
  const EMERGENCY_DEFAULTS = { housing: 1850, utilities: 320, food: 750, insurance: 410, transport: 480, other: 390, months: 6, saved: 9000, monthly: 600 };
  const EMERGENCY_MONTHS = {
    3: 'Two steady incomes, little debt',
    6: 'One income, or a family depends on you',
    9: 'Self-employed, commission pay or one specialized job'
  };

  /* Dates to know on the insights page, worked out by rule for any year by deadlinesFor(y). Tax dates that land on a
     weekend or a federal holiday (including Emancipation Day in Washington, DC, for the April date) move to the next
     business day, the way the IRS moves them. These are general dates for individual federal filers. */
  const DEADLINE_KINDS = { tax: 'Tax', retirement: 'Retirement', enrollment: 'Enrollment' };

  // Article topics (insights.html?topic=<id>).
  const TOPICS = {
    all: 'All topics',
    retirement: 'Retirement',
    tax: 'Tax',
    college: 'College',
    insurance: 'Insurance',
    estate: 'Estate',
    investing: 'Investing'
  };

  // Articles on insights.html (#<id> opens one). Past articles keep their real dates.
  const ARTICLES = [
    {
      id: 'open-enrollment-checklist', topic: 'insurance', date: '2026-11-18', minutes: 5, author: 'florentine',
      title: 'An open enrollment checklist for two-income households',
      summary: 'Two employers, two sets of benefits and about two weeks to choose. Five things to compare before you click submit.',
      body: [
        'Most employers hold open enrollment in November, and when both partners work, the choices multiply. The cheapest plan on one side can be the most expensive household choice once you add the spouse surcharge some employers charge.',
        'Start with the medical plans: compare the premium, the deductible and the out-of-pocket maximum for the whole family on each employer’s plan, not just yours. A high-deductible plan paired with a health savings account (HSA) can work well for a healthy family with cash set aside for the deductible.',
        'Next, look at disability coverage. Group long-term disability often replaces about 60% of base pay, and if the employer pays the premium, the benefit is usually taxable. Many families find the gap is bigger than they thought.',
        'Group life insurance is convenient but usually ends when the job does. Treat it as a top-up, not the whole plan. Finally, check the beneficiaries on every benefit while you are logged in; it takes a minute and it is the step most people skip.'
      ]
    },
    {
      id: 'medicare-fall-window', topic: 'retirement', date: '2026-10-06', minutes: 6, author: 'lorraine',
      title: 'Medicare’s fall enrollment window, in plain English',
      summary: 'From October 15 to December 7 you can change Medicare Advantage and Part D plans. What to check, and what to leave alone.',
      body: [
        'Every fall, Medicare’s annual enrollment period runs from October 15 to December 7. Changes you make take effect on January 1. If you are happy with your coverage, you can do nothing and it carries over, but plans change their drug lists, networks and costs every year.',
        'Read the Annual Notice of Change your plan mails in late September. If one of your prescriptions moved to a higher tier, or a doctor left the network, that is the year to compare.',
        'Use Medicare’s own plan finder with your exact prescriptions and pharmacy. The plan with the lowest premium is often not the plan with the lowest total cost.',
        'Switching from Medicare Advantage back to Original Medicare with a Medigap policy can be harder than it looks: outside certain situations, Medigap insurers in most states may ask health questions. Talk it through before you switch.'
      ]
    },
    {
      id: '529-basics-georgia', topic: 'college', date: '2026-08-25', minutes: 7, author: 'florentine',
      title: 'How a 529 plan works for Georgia families',
      summary: 'Tax-free growth for school costs, a state deduction for Georgia residents and what happens if your child skips college.',
      body: [
        'A 529 plan is an investment account for education. Contributions grow without federal tax, and withdrawals are tax-free when they pay for qualified costs such as tuition, fees, books and, for students enrolled at least half time, room and board.',
        'Georgia residents who use the state’s own plan can deduct some contributions from their Georgia income. The limit is set by the state and has changed over the years, so check the current figure before you plan around it.',
        'Grandparents can open accounts too, and current federal aid rules no longer count grandparent-owned 529 withdrawals as student income on the FAFSA.',
        'If your child gets a scholarship or chooses not to go, you have options: change the beneficiary to a sibling or yourself, withdraw an amount equal to the scholarship without the 10% penalty, or, within limits, roll part of a long-held account into the student’s Roth IRA.'
      ]
    },
    {
      id: 'bucket-approach', topic: 'retirement', date: '2026-06-09', minutes: 6, author: 'lorraine',
      title: 'The bucket approach to retirement income',
      summary: 'Splitting savings by when you will need the money can make market drops easier to live through. How it works, and its limits.',
      body: [
        'Once the paychecks stop, the question changes from “how much have we saved?” to “where does next month’s money come from?” A bucket approach is one way to answer it.',
        'The first bucket holds one to two years of withdrawals in cash and short-term bonds. The second holds the next several years in steadier bonds. The third, for money you won’t touch for a decade or more, stays invested for growth.',
        'When markets are down, you spend from the first bucket and leave the growth bucket alone. When they are up, you refill the near-term buckets from gains.',
        'The buckets are a way of seeing the plan, not magic: overall, the mix still has to fit your spending, your other income and how you feel when the market falls. We revisit the refill rules with each client every year.'
      ]
    },
    {
      id: 'after-tax-day', topic: 'tax', date: '2026-04-21', minutes: 4, author: 'lucius',
      title: 'After tax day: three things to do while your return is fresh',
      summary: 'Your return is the best planning document you will see all year. Spend twenty minutes with it before you file it away.',
      body: [
        'Look at the line for total tax, then divide it by your total income. That is your average tax rate, and it is usually lower than people expect. Your marginal rate, the rate on your next dollar, is the one that matters for decisions like Roth conversions.',
        'Check your withholding. A big refund means you lent the government money at no interest; a big balance due may mean an underpayment penalty next year. The IRS withholding estimator takes about fifteen minutes.',
        'Finally, list what changes this year: a new job, a child heading to college, a first required minimum distribution. Each one is easier to plan for in April than to fix next March.'
      ]
    },
    {
      id: 'beneficiary-forms', topic: 'estate', date: '2026-02-10', minutes: 5, author: 'lorraine',
      title: 'What a beneficiary form can do that a will can’t',
      summary: 'Retirement accounts and life insurance pass by beneficiary form, not by your will. Why that matters, and how to check yours.',
      body: [
        'Your 401(k), IRAs, life insurance and many bank accounts go to whoever is named on the account’s beneficiary form. Your will doesn’t change that, even if it says something different.',
        'That makes the forms powerful and easy to get wrong. An ex-spouse left on a 401(k), a parent named before you married, or no contingent beneficiary at all are common, and each can send money somewhere you didn’t intend or into probate.',
        'Once a year, pull up every account and read the names. Add contingent beneficiaries. If you have minor children, talk with your estate attorney about naming a trust rather than the children directly.',
        'We keep a beneficiary map for every client and check it against the estate plan whenever something changes. It’s one of the quiet jobs that matters most.'
      ]
    },
    {
      id: 'term-or-permanent', topic: 'insurance', date: '2025-12-02', minutes: 6, author: 'florentine',
      title: 'Term or permanent life insurance: the questions we ask first',
      summary: 'We don’t sell policies, so we can start with the question that matters: what is the insurance for, and for how long?',
      body: [
        'Most families need life insurance for a stretch of years: until the mortgage is paid, the children are grown or retirement savings can stand on their own. Term insurance is built for exactly that and costs far less per dollar of coverage.',
        'Permanent insurance, such as whole or universal life, lasts for life and builds cash value. It can make sense for specific needs, such as a lifelong dependent, a business buy-sell agreement or certain estate planning goals, and it is more complex to compare.',
        'Before talking about products, we work out how much income your family would need and for how long, then subtract what savings and survivor benefits would cover. The gap is the coverage to shop for.',
        'Because we are fee-only and take no commissions, our review ends with a recommendation and questions to ask; you buy from the insurer or an agent you choose.'
      ]
    },
    {
      id: 'rebalancing', topic: 'investing', date: '2025-10-14', minutes: 4, author: 'linus',
      title: 'Rebalancing without the drama',
      summary: 'A simple rule for keeping your mix of stocks and bonds where you meant it to be, without trying to time the market.',
      body: [
        'Over time, the parts of a portfolio that grow fastest take up more of it. A 60/40 mix of stocks and bonds can drift to 70/30 in a few good years, which quietly means more risk than you chose.',
        'Rebalancing puts it back. Some investors do it on a calendar, once or twice a year; others use bands, rebalancing only when a holding drifts five percentage points or more from its target. Both work; the point is to decide the rule in advance.',
        'Where you can, rebalance inside retirement accounts, where trades don’t create taxable gains, and use new contributions or withdrawals to nudge the mix before selling anything.',
        'Past performance doesn’t guarantee future results, and no rule removes risk. A written rule just takes one emotional decision off the table.'
      ]
    }
  ];

  // Advisors on team.html. focus: the FOCUS ids they work on. art: how their portrait is drawn (see portrait()).
  const FOCUS = {
    all: 'Everyone',
    retirement: 'Retirement income',
    families: 'Families and college',
    business: 'Business owners',
    tax: 'Tax planning',
    insurance: 'Insurance reviews'
  };
  const TEAM = [
    {
      id: 'lorraine', name: 'Lorraine Ravenel', creds: 'CFP®', role: 'Founder and lead planner', since: 2009,
      focus: ['retirement', 'insurance'],
      bio: ['Lorraine started Larkfield in 2009 after fourteen years at a large brokerage, where she grew tired of being paid by product. She works mostly with people in the last decade before retirement and the first decade after it.', 'She holds the CFP® certification and the Retirement Income Certified Professional® designation, and she sits on the board of a downtown Augusta literacy nonprofit.'],
      edu: 'BBA in finance, University of Georgia', outside: 'Rows on the Augusta Canal on Saturday mornings.',
      art: { hair: 'bob', glasses: true, tone: 2 }
    },
    {
      id: 'lucius', name: 'Lucius Elmore', creds: 'CFP®, CPA', role: 'Partner, tax-aware planning', since: 2014,
      focus: ['business', 'tax', 'retirement'],
      bio: ['Lucius spent nine years preparing returns before he joined Larkfield, and he still reads a tax return the way other people read a novel. He leads our work with business owners and with clients weighing Roth conversions.', 'He holds the CFP® certification and is a Certified Public Accountant licensed in Georgia. Larkfield doesn’t prepare tax returns; Lucius works alongside each client’s own preparer.'],
      edu: 'MAcc, Georgia State University', outside: 'Coaches a youth soccer team in Evans.',
      art: { hair: 'crop', beard: true, tone: 4 }
    },
    {
      id: 'florentine', name: 'Florentine Boatwright', creds: 'CFP®', role: 'Senior planner', since: 2017,
      focus: ['families', 'insurance'],
      bio: ['Florentine works with young families and two-career households: college savings, benefits elections, life and disability insurance, and the occasional spreadsheet about a kitchen renovation.', 'She holds the CFP® certification and leads our insurance reviews. She came to planning from a career as a high school math teacher, which shows in how she explains things.'],
      edu: 'BS in mathematics, Augusta University', outside: 'Grows more tomatoes than her family can eat.',
      art: { hair: 'curls', glasses: false, tone: 5 }
    },
    {
      id: 'linus', name: 'Linus Dacosta', creds: 'EA', role: 'Associate planner', since: 2022,
      focus: ['tax', 'families'],
      bio: ['Linus builds the cash flow and tax projections behind every plan and runs our quarterly rebalancing reviews. Clients usually meet him in the second meeting, with a binder of numbers.', 'He is an Enrolled Agent, licensed by the IRS to represent taxpayers, and he is studying for the CFP® exam.'],
      edu: 'BBA, Georgia Southern University', outside: 'Plays upright bass in a weekend jazz trio.',
      art: { hair: 'waves', glasses: true, tone: 3 }
    },
    {
      id: 'augustina', name: 'Augustina Sauls', creds: '', role: 'Client service manager', since: 2012,
      focus: [],
      bio: ['Augustina is the first voice most clients hear. She books intro calls, keeps account paperwork moving with the custodian and makes sure nothing waits on a signature.', 'If you call the office, she will usually answer by the second ring.'],
      edu: 'Paralegal certificate, Augusta Technical College', outside: 'Knows every bakery between here and Aiken.',
      art: { hair: 'bun', glasses: false, tone: 1 }
    }
  ];

  // The first 90 days with us on services.html: weeks after the intro call. Each lands on the same weekday, moved to
  // the next business day when the office is closed.
  const FIRST_90 = [
    { weeks: 0, title: 'Intro call', text: '30 minutes, free. We listen, answer questions about how we work and tell you honestly if we’re a fit.' },
    { weeks: 2, title: 'Discovery meeting', text: 'Ninety minutes on goals, worries and the paperwork. We send a secure upload list beforehand.' },
    { weeks: 6, title: 'Your plan, presented', text: 'A written plan with numbers, trade-offs and a short action list. You keep it whether you stay or not.' },
    { weeks: 12, title: 'Action check-in', text: 'We go through what’s done, what’s stuck and what we can do for you: accounts opened, beneficiaries fixed, insurance compared.' }
  ];

  const STORE_FEES = 'steward:fees';
  const STORE_DRAFT = 'steward:intro-draft';

  /* ------------------------------------------------------------------
   * 2. Helpers
   * ------------------------------------------------------------------ */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));
  const params = new URLSearchParams(window.location.search);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  // A US phone number with its punctuation stripped: 10 digits, with an optional leading 1 or +1.
  const US_PHONE = /^(\+?1)?[2-9]\d{2}[2-9]\d{6}$/;

  // localStorage, or an in-memory stand-in when the browser blocks it (a sandboxed iframe, strict
  // privacy settings): saved state then lasts for this page view instead of the feature doing nothing.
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
  const store = {
    get(key) { try { const raw = safeStorage.getItem(key); return raw === null ? null : JSON.parse(raw); } catch (e) { return null; } },
    set(key, value) { try { safeStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* full or blocked */ } },
    remove(key) { try { safeStorage.removeItem(key); } catch (e) { /* blocked */ } }
  };

  // Values from the URL or storage must be the data's own keys, so ?topic=constructor matches nothing.
  const hasOwn = (obj, key) => typeof key === 'string' && Object.prototype.hasOwnProperty.call(obj, key);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, one, many) => n.toLocaleString('en-US') + ' ' + (n === 1 ? one : (many || one + 's'));
  const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
  const cents = (n) => '$' + (Math.round(n * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  // Short money for chart labels: $850K, $1.2M.
  function moneyShort(n) {
    if (n >= 1e6) return '$' + (Math.round(n / 1e5) / 10).toLocaleString('en-US') + 'M';
    if (n >= 1e3) return '$' + Math.round(n / 1e3).toLocaleString('en-US') + 'K';
    return '$' + Math.round(n);
  }
  const pct = (n) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';

  function toMin(hhmm) { const p = hhmm.split(':'); return +p[0] * 60 + +p[1]; }
  // Minutes after midnight to 12-hour clock times: "8:30am", "5pm", "noon".
  function clock(min) {
    const h = Math.floor(min / 60) % 24, m = min % 60;
    if (h === 12 && !m) return 'noon';
    return (h % 12 || 12) + (m ? ':' + String(m).padStart(2, '0') : '') + (h < 12 ? 'am' : 'pm');
  }

  const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTH_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  // Calendar dates are "YYYY-MM-DD" keys, worked out in UTC so clock changes never shift a day.
  const keyOf = (y, m, d) => y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  function dateOfKey(key) { const p = key.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2], 12)); }
  const keyOfDate = (d) => keyOf(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  function addDays(key, n) { const d = dateOfKey(key); d.setUTCDate(d.getUTCDate() + n); return keyOfDate(d); }
  const weekday = (key) => dateOfKey(key).getUTCDay();
  const daysBetween = (a, b) => Math.round((dateOfKey(b) - dateOfKey(a)) / 864e5);
  // A real calendar date in YYYY-MM-DD form (rejects 2026-02-30).
  function validKey(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const p = s.split('-');
    return +p[1] >= 1 && +p[1] <= 12 && keyOfDate(dateOfKey(s)) === s;
  }
  const shortDate = (key) => { const d = dateOfKey(key); return DAY[d.getUTCDay()] + ', ' + MONTH[d.getUTCMonth()] + ' ' + d.getUTCDate(); };
  const longDate = (key) => { const d = dateOfKey(key); return DAY_LONG[d.getUTCDay()] + ', ' + MONTH_LONG[d.getUTCMonth()] + ' ' + d.getUTCDate(); };
  const fullDate = (key) => longDate(key) + ', ' + key.slice(0, 4);
  const monthDay = (key) => MONTH[+key.slice(5, 7) - 1] + ' ' + +key.slice(8, 10);
  const articleDate = (key) => MONTH[+key.slice(5, 7) - 1] + ' ' + +key.slice(8, 10) + ', ' + key.slice(0, 4);

  // Wall-clock time in Augusta (TIME_ZONE), whatever the visitor's own time zone is.
  const tzParts = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  function partsAt(date) {
    const o = {};
    tzParts.formatToParts(date).forEach((p) => { o[p.type] = p.value; });
    return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour % 24, min: +o.minute };
  }
  // ?now=2027-04-12T10:30 previews the site at an Eastern date and time (hours, intro calls, deadlines, tools).
  const NOW = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/.exec(params.get('now') || '');
  function nowLocal() {
    if (NOW && validKey(NOW[1]) && +NOW[2] < 24 && +NOW[3] < 60) {
      return { key: NOW[1], day: weekday(NOW[1]), mins: +NOW[2] * 60 + +NOW[3] };
    }
    const p = partsAt(new Date());
    const k = keyOf(p.y, p.m, p.d);
    return { key: k, day: weekday(k), mins: p.h * 60 + p.min };
  }
  const today = nowLocal();
  const thisYear = +today.key.slice(0, 4);

  const nthWeekday = (y, month, dow, n) => { let k = keyOf(y, month, 1); while (weekday(k) !== dow) k = addDays(k, 1); return addDays(k, (n - 1) * 7); };
  const lastWeekday = (y, month, dow) => { let k = addDays(keyOf(y, month + 1, 1), -1); while (weekday(k) !== dow) k = addDays(k, -1); return k; };

  // The days the office is closed in a year, as { "YYYY-MM-DD": name }. The office is closed on weekends, so a
  // holiday on a Saturday is taken on the Friday before and one on a Sunday on the Monday after. Christmas Eve is
  // only taken on a weekday.
  const closedCache = Object.create(null);
  function closedDays(y) {
    if (closedCache[y]) return closedCache[y];
    const out = Object.create(null);
    const on = (id) => CLOSED_HOLIDAYS.indexOf(id) !== -1;
    const put = (k, name) => { if (k.slice(0, 4) === String(y)) out[k] = out[k] ? out[k] + ' and ' + name : name; };
    const fixed = (yy, month, day, name) => {
      const k = keyOf(yy, month, day), d = weekday(k);
      if (d === 6) put(addDays(k, -1), name + ' (observed)');
      else if (d === 0) put(addDays(k, 1), name + ' (observed)');
      else put(k, name);
    };
    if (on('new-year')) { fixed(y, 1, 1, "New Year's Day"); fixed(y + 1, 1, 1, "New Year's Day"); }
    if (on('mlk')) put(nthWeekday(y, 1, 1, 3), 'Martin Luther King Jr. Day');
    if (on('memorial')) put(lastWeekday(y, 5, 1), 'Memorial Day');
    if (on('juneteenth')) fixed(y, 6, 19, 'Juneteenth');
    if (on('independence')) fixed(y, 7, 4, 'Independence Day');
    if (on('labor')) put(nthWeekday(y, 9, 1, 1), 'Labor Day');
    if (on('thanksgiving')) put(nthWeekday(y, 11, 4, 4), 'Thanksgiving');
    if (on('thanksgiving-friday')) put(addDays(nthWeekday(y, 11, 4, 4), 1), 'Day after Thanksgiving');
    if (on('christmas-eve')) { const k = keyOf(y, 12, 24); if (weekday(k) !== 0 && weekday(k) !== 6 && !(on('christmas') && weekday(k) === 5)) put(k, 'Christmas Eve'); }
    if (on('christmas')) fixed(y, 12, 25, 'Christmas Day');
    EXTRA_CLOSED.forEach((x) => { if (validKey(x.date) && x.date.slice(0, 4) === String(y)) put(x.date, x.label); });
    closedCache[y] = out;
    return out;
  }
  function closedReason(key) {
    const c = closedDays(+key.slice(0, 4));
    return hasOwn(c, key) ? c[key] : null;
  }
  // Office hours for a date as [openMin, closeMin], or null when closed.
  function hoursOn(key) {
    const h = HOURS[weekday(key)];
    if (!h || closedReason(key)) return null;
    return [toMin(h[0]), toMin(h[1])];
  }
  const isBusinessDay = (key) => !!hoursOn(key);
  function nextBusinessDay(key) { let k = addDays(key, 1); while (!isBusinessDay(k)) k = addDays(k, 1); return k; }
  function onOrAfterBusinessDay(key) { let k = key; while (!isBusinessDay(k)) k = addDays(k, 1); return k; }

  function setError(form, name, msg) {
    const el = $('[data-error="' + name + '"]', form);
    if (el) el.textContent = msg || '';
    $$('[name="' + name + '"]', form).forEach((input) => {
      if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    });
    return !msg;
  }
  // The first invalid field in document order.
  function focusFirstError(form) {
    const bad = $('[aria-invalid="true"]', form);
    if (bad) bad.focus();
  }
  // A short reference like IC-7K2Q (no 0/O or 1/I).
  function reference(prefix) {
    const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    let s = '';
    for (let i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return prefix + s;
  }
  const firstName = (name) => name.trim().split(/\s+/)[0];
  const teamById = (id) => TEAM.filter((p) => p.id === id)[0];

  // Fill every element that matches a selector.
  function fillAll(sel, text, root) { $$(sel, root).forEach((el) => { el.textContent = text; }); }

  /* ------------------------------------------------------------------
   * 3. Header
   * ------------------------------------------------------------------ */
  const header = $('#site-header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const menuBtn = $('#menu-toggle'), menu = $('#mobile-menu');
  function setMenu(open) {
    // The menu sits right under the header, whatever height the header has.
    if (open) menu.style.top = Math.max(0, header.getBoundingClientRect().bottom) + 'px';
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    $('[data-icon-open]', menuBtn).classList.toggle('hidden', open);
    $('[data-icon-close]', menuBtn).classList.toggle('hidden', !open);
    document.body.classList.toggle('menu-is-open', open);
  }
  menuBtn.addEventListener('click', () => setMenu(menu.hidden));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); }
  });
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  window.matchMedia('(min-width: 1280px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  /* ------------------------------------------------------------------
   * 4. Reveal — everything above the fold edge is revealed on scroll too,
   *    so fast jumps (End key, anchors) never leave content hidden.
   * ------------------------------------------------------------------ */
  const revealIO = ('IntersectionObserver' in window) ? new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-visible'); revealIO.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 }) : null;
  function watchReveal(els) {
    const show = (el) => el.classList.add('is-visible');
    if (reduceMotion || !revealIO) { els.forEach(show); return; }
    els.forEach((el, i) => { el.style.transitionDelay = Math.min(i % 4, 3) * 70 + 'ms'; revealIO.observe(el); });
  }
  watchReveal($$('.reveal'));
  if (!reduceMotion && revealIO) {
    let queued = false;
    const revealAbove = () => {
      queued = false;
      const limit = window.innerHeight * 0.92;
      $$('.reveal:not(.is-visible)').forEach((el) => {
        if (el.getBoundingClientRect().top < limit) { el.classList.add('is-visible'); revealIO.unobserve(el); }
      });
    };
    window.addEventListener('scroll', () => {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(revealAbove);
    }, { passive: true });
    if (window.location.hash) window.addEventListener('load', revealAbove);
  }

  /* ------------------------------------------------------------------
   * 5. Open now — [data-status] badges, the hours table and upcoming closures
   * ------------------------------------------------------------------ */
  function nextOpening(fromKey, fromMins) {
    for (let i = 0; i < 21; i++) {
      const k = addDays(fromKey, i), h = hoursOn(k);
      if (!h) continue;
      if (i === 0 && fromMins >= h[0]) continue;
      if (i === 0) return 'at ' + clock(h[0]) + ' today';
      return (i === 1 ? 'tomorrow' : DAY_LONG[weekday(k)]) + ' at ' + clock(h[0]);
    }
    return 'soon';
  }
  function officeStatus() {
    const h = hoursOn(today.key);
    if (h && today.mins >= h[0] && today.mins < h[1]) {
      return { open: true, text: 'Office open until ' + clock(h[1]) + ' today' };
    }
    const reason = closedReason(today.key);
    return { open: false, text: (reason ? 'Closed for ' + reason + ' · ' : 'Office closed · ') + 'opens ' + nextOpening(today.key, today.mins) };
  }
  (function () {
    const s = officeStatus();
    $$('[data-status]').forEach((el) => {
      el.setAttribute('data-state', s.open ? 'open' : 'closed');
      fillAll('[data-status-text]', s.text, el);
    });
    $$('[data-hours-day]').forEach((row) => {
      if (+row.getAttribute('data-hours-day') === today.day) {
        row.classList.add('bg-mist', 'font-semibold');
        const tag = $('[data-today-tag]', row);
        if (tag) tag.hidden = false;
      }
    });
    // Upcoming closures: the next four closed weekdays from today.
    $$('[data-closures]').forEach((list) => {
      const items = [];
      for (let i = 0; i < 400 && items.length < 4; i++) {
        const k = addDays(today.key, i), why = closedReason(k);
        if (why) items.push('<li class="flex items-baseline justify-between gap-4 border-b border-line py-2.5 last:border-0"><span>' + esc(why) + '</span><span class="shrink-0 tabular-nums text-muted">' + esc(shortDate(k)) + (k.slice(0, 4) !== today.key.slice(0, 4) ? ', ' + k.slice(0, 4) : '') + '</span></li>');
      }
      list.innerHTML = items.join('');
    });
  })();

  /* ------------------------------------------------------------------
   * 6. Intro calls — open times worked out from today
   * ------------------------------------------------------------------ */
  // Demo availability: a fixed share of times shows as booked, decided by a hash of the date and time.
  function slotTaken(key, time) {
    const s = key + 'T' + time;
    let h = 7;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h % 10 < BOOKED_OUT_OF_10;
  }
  // The next INTRO_DAYS_SHOWN business days from tomorrow, each with its times: [{ key, times: [{ time, taken }] }].
  function introDays() {
    const out = [];
    let k = today.key;
    for (let i = 0; i < 60 && out.length < INTRO_DAYS_SHOWN; i++) {
      k = addDays(k, 1);
      const times = INTRO_TIMES[weekday(k)];
      if (!isBusinessDay(k) || !times.length) continue;
      out.push({ key: k, times: times.map((t) => ({ time: t, taken: slotTaken(k, t) })) });
    }
    return out;
  }
  const INTRO = introDays();
  const openSlots = () => {
    const out = [];
    INTRO.forEach((d) => d.times.forEach((t) => { if (!t.taken) out.push(d.key + 'T' + t.time); }));
    return out;
  };
  const slotDate = (slot) => slot.slice(0, 10);
  const slotTime = (slot) => clock(toMin(slot.slice(11)));
  const slotLabel = (slot) => longDate(slotDate(slot)) + ' at ' + slotTime(slot);
  function relativeDay(key) {
    const n = daysBetween(today.key, key);
    return n === 1 ? 'Tomorrow' : DAY_LONG[weekday(key)];
  }

  // Home page: the next three open times, each linking to the booking page with the time chosen.
  $$('[data-next-slots]').forEach((list) => {
    const slots = openSlots().slice(0, 3);
    list.innerHTML = slots.map((s) => '<li><a href="book.html?slot=' + s + '" class="group flex items-center justify-between gap-4 border-b border-white/15 py-3.5 transition hover:border-brass-light">' +
      '<span><span class="block font-display text-xl">' + esc(relativeDay(slotDate(s))) + ', ' + esc(monthDay(slotDate(s))) + '</span><span class="block text-sm text-sage-light">' + esc(slotTime(s)) + ' Eastern · ' + INTRO_MINUTES + ' minutes</span></span>' +
      '<span class="text-sm font-semibold text-brass-light transition group-hover:translate-x-1" aria-hidden="true">Book →</span><span class="sr-only">Book this time</span></a></li>').join('');
  });
  const firstOpen = openSlots()[0];
  $$('[data-first-slot]').forEach((el) => { el.textContent = firstOpen ? slotLabel(firstOpen) : 'soon'; });
  $$('[data-open-count]').forEach((el) => { el.textContent = plural(openSlots().length, 'open time'); });

  // Services page: the first 90 days, dated from the first open intro call.
  $$('[data-first-90]').forEach((list) => {
    const start = firstOpen ? slotDate(firstOpen) : nextBusinessDay(today.key);
    list.innerHTML = FIRST_90.map((s, i) => {
      const k = i === 0 ? start : onOrAfterBusinessDay(addDays(start, s.weeks * 7));
      return '<li class="relative grid gap-1 pb-8 pl-10 last:pb-0">' +
        '<span class="absolute left-0 top-1 grid size-6 place-items-center rounded-full border border-brass bg-card font-display text-sm text-brass-ink" aria-hidden="true">' + (i + 1) + '</span>' +
        '<span class="text-xs font-semibold uppercase tracking-[0.14em] text-brass-ink">' + (i === 0 ? 'As early as ' : s.weeks + ' weeks later · around ') + esc(shortDate(k)) + '</span>' +
        '<span class="font-display text-xl">' + esc(s.title) + '</span><span class="text-muted">' + esc(s.text) + '</span></li>';
    }).join('');
  });

  /* ------------------------------------------------------------------
   * 7. Life stages — [data-stages] tabs on the home page
   * ------------------------------------------------------------------ */
  // Small fine-line drawings for each life stage (80 × 80).
  const STAGE_ART = {
    early: '<path d="M12 64h56" /><path d="M22 64V40l18-14 18 14v24" /><path d="M34 64V50h12v14" /><path d="M54 20l4-8 4 8M58 12v16" class="accent"/>',
    family: '<circle cx="28" cy="26" r="7"/><circle cx="52" cy="26" r="7"/><circle cx="40" cy="44" r="5" class="accent"/><path d="M16 64c0-12 5-22 12-22s12 10 12 22M40 64c0-12 5-22 12-22s12 10 12 22"/><path d="M33 64c0-6 3-11 7-11s7 5 7 11" class="accent"/>',
    owner: '<path d="M14 66V30h52v36"/><path d="M10 30l6-14h48l6 14"/><path d="M10 30h60"/><path d="M26 66V46h12v20M46 44h12v10H46z"/><path d="M22 16c4 4 8 4 12 0s8-4 12 0 8 4 12 0" class="accent"/>',
    preretire: '<path d="M10 66h60"/><path d="M14 66l12-16 10 8 14-20 16-14" /><circle cx="66" cy="16" r="4" class="accent"/><path d="M26 50v16M36 58v8M50 38v28" stroke-dasharray="2 3"/>',
    retired: '<path d="M12 60h56"/><path d="M18 60c4-14 14-22 22-22s18 8 22 22"/><circle cx="40" cy="24" r="8" class="accent"/><path d="M40 10v-4M54 24h4M22 24h4M50 14l3-3M27 14l-3-3" class="accent"/>',
    transition: '<path d="M14 60c10-18 22-26 26-26s16 8 26 26"/><path d="M40 34V14"/><path d="M40 20c-6 0-10-4-10-10 6 0 10 4 10 10zM40 24c6 0 10-4 10-10-6 0-10 4-10 10z" class="accent"/><path d="M10 66h60"/>'
  };
  (function () {
    const root = $('[data-stages]');
    if (!root) return;
    const ids = Object.keys(LIFE_STAGES);
    const tabs = $('[data-stage-tabs]', root), panel = $('[data-stage-panel]', root);
    tabs.innerHTML = ids.map((id, i) => '<button type="button" role="tab" id="stage-tab-' + id + '" aria-controls="stage-panel" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '" data-stage="' + id + '" class="stage-tab"><span class="block font-display text-lg leading-tight">' + esc(LIFE_STAGES[id].name) + '</span><span class="block text-xs text-muted">' + esc(LIFE_STAGES[id].ages) + '</span></button>').join('');
    const SERVICE_NAMES = { planning: 'Financial planning', retirement: 'Retirement income', college: 'College planning', insurance: 'Insurance review', estate: 'Estate coordination' };
    function show(id, focus) {
      const s = LIFE_STAGES[id], who = teamById(s.advisor);
      $$('[role="tab"]', tabs).forEach((t) => {
        const on = t.getAttribute('data-stage') === id;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        if (on && focus) t.focus();
      });
      panel.setAttribute('aria-labelledby', 'stage-tab-' + id);
      panel.innerHTML = '<div class="grid gap-8 md:grid-cols-[1fr_9rem] md:items-start">' +
        '<div><h3 class="font-display text-3xl">' + esc(s.name) + '</h3><p class="mt-3 text-lg text-muted">' + esc(s.lead) + '</p>' +
        '<ul class="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2">' + s.concerns.map((c) => '<li class="flex gap-3 border-t border-line pt-3"><span class="mt-2 size-1.5 shrink-0 rotate-45 bg-brass" aria-hidden="true"></span><span>' + esc(c) + '</span></li>').join('') + '</ul>' +
        '<p class="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3"><a class="link-rule" href="services.html#' + s.service + '">' + esc(SERVICE_NAMES[s.service]) + '</a><a class="link-rule" href="book.html?stage=' + id + '">Book an intro call with ' + esc(who.name.split(' ')[0]) + '</a></p></div>' +
        '<svg viewBox="0 0 80 80" class="line-art hidden size-36 md:block" aria-hidden="true" focusable="false">' + STAGE_ART[id] + '</svg></div>';
    }
    tabs.addEventListener('click', (e) => { const b = e.target.closest('[role="tab"]'); if (b) show(b.getAttribute('data-stage'), false); });
    tabs.addEventListener('keydown', (e) => {
      const cur = ids.indexOf($('[aria-selected="true"]', tabs).getAttribute('data-stage'));
      let n = -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (cur + 1) % ids.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (cur - 1 + ids.length) % ids.length;
      else if (e.key === 'Home') n = 0;
      else if (e.key === 'End') n = ids.length - 1;
      if (n < 0) return;
      e.preventDefault();
      show(ids[n], true);
    });
    show(ids[0], false);
  })();

  /* ------------------------------------------------------------------
   * 8. Fees — the fee calculator on fees.html and the fee figures elsewhere
   * ------------------------------------------------------------------ */
  // The annual AUM fee for an amount, blended across AUM_TIERS: { fee, lines: [{ from, to, rate, amount }], min }.
  function aumFee(assets) {
    const lines = [];
    let fee = 0, below = 0;
    AUM_TIERS.forEach((t) => {
      if (assets <= below) return;
      const top = Math.min(assets, t.upTo), amount = (top - below) * t.rate / 100;
      lines.push({ from: below, to: top, rate: t.rate, amount: amount });
      fee += amount;
      below = t.upTo;
    });
    const min = fee < AUM_MIN_FEE;
    return { fee: min ? AUM_MIN_FEE : fee, blended: fee, lines: lines, min: min };
  }
  const rateText = (r) => r.toFixed(2) + '%';

  // Fee figures used in copy: [data-fee="min"], [data-fee="plan-<id>"], [data-fee="ongoing"] and the tier table.
  $$('[data-fee]').forEach((el) => {
    const k = el.getAttribute('data-fee');
    if (k === 'min') el.textContent = money(AUM_MIN_FEE);
    else if (k === 'ongoing') el.textContent = money(ONGOING_MONTHLY);
    else if (k === 'ongoing-year') el.textContent = money(ONGOING_MONTHLY * 12);
    else if (k === 'top-rate') el.textContent = rateText(AUM_TIERS[0].rate);
    else if (k === 'plan-from') el.textContent = money(Math.min.apply(null, Object.keys(PLANS).map((p) => PLANS[p].fee)));
    else if (k.indexOf('plan-') === 0 && hasOwn(PLANS, k.slice(5))) el.textContent = money(PLANS[k.slice(5)].fee);
  });
  $$('[data-tier-rows]').forEach((tbody) => {
    let below = 0;
    tbody.innerHTML = AUM_TIERS.map((t, i) => {
      const band = t.upTo === Infinity ? 'Over ' + money(below) : (i === 0 ? 'First ' + money(t.upTo) : money(below) + ' to ' + money(t.upTo));
      below = t.upTo;
      return '<tr class="border-b border-line"><th scope="row" class="py-3 pr-4 text-left font-normal">' + esc(band) + '</th><td class="py-3 text-right font-display text-xl tabular-nums">' + rateText(t.rate) + '</td></tr>';
    }).join('');
  });
  // Fees page hero: the bands drawn as falling steps, from AUM_TIERS.
  $$('[data-tier-art]').forEach((box) => {
    const W = 360, H = 190, base = 160, top = 30, n = AUM_TIERS.length, w = (W - 40) / n;
    const maxRate = AUM_TIERS[0].rate;
    let below = 0, s = '';
    AUM_TIERS.forEach((t, i) => {
      const x = 20 + i * w, h = (base - top) * t.rate / maxRate;
      const label = t.upTo === Infinity ? 'Over ' + moneyShort(below) : (i === 0 ? 'First ' : 'To ') + moneyShort(t.upTo);
      below = t.upTo;
      s += '<rect x="' + (x + 6).toFixed(1) + '" y="' + (base - h).toFixed(1) + '" width="' + (w - 12).toFixed(1) + '" height="' + h.toFixed(1) + '"' + (i === 0 ? ' class="accent"' : '') + '/>' +
        '<path d="M' + (x + 12).toFixed(1) + ' ' + (base - h + 8).toFixed(1) + 'H' + (x + w - 12).toFixed(1) + '" stroke-opacity=".35"/>' +
        '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (base - h - 8).toFixed(1) + '" text-anchor="middle" stroke="none" class="fill-ink" font-family="var(--font-display)" font-size="15">' + rateText(t.rate) + '</text>' +
        '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (base + 18) + '" text-anchor="middle" stroke="none" class="fill-muted" font-size="10.5">' + esc(label) + '</text>';
    });
    box.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="line-art block h-auto w-full" role="img" aria-label="Yearly rates fall as assets grow: ' + AUM_TIERS.map((t) => rateText(t.rate)).join(', ') + '"><path d="M12 ' + base + 'H' + (W - 12) + '"/>' + s + '</svg>';
  });
  $$('[data-plan-rows]').forEach((list) => {
    list.innerHTML = Object.keys(PLANS).map((id) => {
      const p = PLANS[id];
      return '<li class="grid gap-1 border-b border-line py-4 sm:grid-cols-[1fr_auto] sm:gap-6"><span><span class="block font-display text-xl">' + esc(p.name) + '</span><span class="block text-sm text-muted">' + esc(p.note) + ' About ' + p.weeks + ' weeks.</span></span><span class="font-display text-2xl tabular-nums">' + money(p.fee) + '</span></li>';
    }).join('');
  });

  (function () {
    const form = $('[data-fee-calc]');
    if (!form) return;
    const assetsIn = form.elements.assets, slider = form.elements['assets-range'];
    // Starting state: the URL first (?mode=aum&assets=750000, ?mode=flat&plan=owner&ongoing=no), then the saved one.
    const saved = store.get(STORE_FEES);
    const st = { mode: FEE_DEFAULTS.mode, assets: FEE_DEFAULTS.assets, plan: FEE_DEFAULTS.plan, ongoing: FEE_DEFAULTS.ongoing };
    const okAssets = (n) => typeof n === 'number' && isFinite(n) && n >= 0 && n <= ASSETS_MAX && Math.floor(n) === n;
    if (saved && typeof saved === 'object' && saved.v === 1) {
      if (saved.mode === 'aum' || saved.mode === 'flat') st.mode = saved.mode;
      if (okAssets(saved.assets)) st.assets = saved.assets;
      if (hasOwn(PLANS, saved.plan)) st.plan = saved.plan;
      if (typeof saved.ongoing === 'boolean') st.ongoing = saved.ongoing;
    }
    const pm = params.get('mode'), pa = params.get('assets'), pp = params.get('plan'), po = params.get('ongoing');
    if (pm === 'aum' || pm === 'flat') st.mode = pm;
    if (pa !== null && /^\d{1,9}$/.test(pa) && okAssets(+pa)) st.assets = +pa;
    if (hasOwn(PLANS, pp)) st.plan = pp;
    if (po === 'yes' || po === 'no') st.ongoing = po === 'yes';

    const planBox = $('[data-plan-options]', form);
    planBox.innerHTML = Object.keys(PLANS).map((id) => '<label class="choice"><input type="radio" name="plan" value="' + id + '"><span class="grow"><span class="flex flex-wrap items-baseline justify-between gap-x-4"><span class="font-display text-lg">' + esc(PLANS[id].name) + '</span><span class="tabular-nums text-muted">' + money(PLANS[id].fee) + '</span></span><span class="block text-sm text-muted">' + esc(PLANS[id].note) + '</span></span></label>').join('');

    function apply() {
      $$('input[name="mode"]', form).forEach((r) => { r.checked = r.value === st.mode; });
      $$('input[name="plan"]', form).forEach((r) => { r.checked = r.value === st.plan; });
      form.elements.ongoing.checked = st.ongoing;
      assetsIn.value = String(st.assets);
      slider.value = String(Math.min(st.assets, +slider.max));
    }
    function render() {
      $$('[data-mode-panel]', form).forEach((p) => { p.hidden = p.getAttribute('data-mode-panel') !== st.mode; });
      const out = $('[data-fee-result]');
      if (st.mode === 'aum') {
        const r = aumFee(st.assets);
        const effective = st.assets ? r.fee / st.assets * 100 : 0;
        fillAll('[data-fee-annual]', cents(r.fee), out);
        fillAll('[data-fee-label]', 'Annual fee on ' + money(st.assets), out);
        fillAll('[data-fee-period]', cents(r.fee / AUM_BILLED_PER_YEAR) + ' a quarter', out);
        fillAll('[data-fee-effective]', st.assets ? 'Effective rate ' + pct(effective) + ' a year' : 'Effective rate not applicable', out);
        const rows = r.lines.map((l, i) => '<tr class="border-b border-line"><th scope="row" class="py-2.5 pr-3 text-left font-normal">' + (i === 0 ? 'First ' + money(l.to) : 'Next ' + money(l.to - l.from)) + ' at ' + rateText(l.rate) + '</th><td class="py-2.5 text-right tabular-nums">' + cents(l.amount) + '</td></tr>');
        if (r.min) rows.push('<tr class="border-b border-line"><th scope="row" class="py-2.5 pr-3 text-left font-normal">Annual minimum applies (' + money(AUM_MIN_FEE) + ')</th><td class="py-2.5 text-right tabular-nums">+' + cents(AUM_MIN_FEE - r.blended) + '</td></tr>');
        rows.push('<tr><th scope="row" class="pt-3 text-left font-semibold">Total a year</th><td class="pt-3 text-right font-semibold tabular-nums">' + cents(r.fee) + '</td></tr>');
        $('[data-fee-lines]', out).innerHTML = rows.join('');
        fillAll('[data-fee-note]', 'Includes ongoing planning. Billed quarterly in arrears on the account value at quarter end, so the dollar amount moves with your balance.', out);
        setError(form, 'assets', '');
      } else {
        const p = PLANS[st.plan];
        const later = st.ongoing ? ONGOING_MONTHLY * 12 : 0;
        fillAll('[data-fee-annual]', cents(p.fee), out);
        fillAll('[data-fee-label]', p.name + ', first year', out);
        fillAll('[data-fee-period]', st.ongoing ? 'Then ' + cents(later) + ' a year (' + money(ONGOING_MONTHLY) + ' a month)' : 'Then nothing: the plan is yours to keep', out);
        fillAll('[data-fee-effective]', 'Flat fee, whatever your assets', out);
        $('[data-fee-lines]', out).innerHTML = '<tr class="border-b border-line"><th scope="row" class="py-2.5 pr-3 text-left font-normal">' + esc(p.name) + ', about ' + p.weeks + ' weeks</th><td class="py-2.5 text-right tabular-nums">' + cents(p.fee) + '</td></tr>' +
          '<tr class="border-b border-line"><th scope="row" class="py-2.5 pr-3 text-left font-normal">Ongoing planning from year two</th><td class="py-2.5 text-right tabular-nums">' + (st.ongoing ? cents(later) + ' a year' : 'Not chosen') + '</td></tr>' +
          '<tr><th scope="row" class="pt-3 text-left font-semibold">First two years</th><td class="pt-3 text-right font-semibold tabular-nums">' + cents(p.fee + later) + '</td></tr>';
        fillAll('[data-fee-note]', 'Half is due when we start and half when we present the plan. Ongoing planning is billed monthly and you can stop it at any time.', out);
      }
      // Keep the address and the saved state in step, so the result can be shared or picked up later.
      const q = new URLSearchParams();
      q.set('mode', st.mode);
      if (st.mode === 'aum') q.set('assets', String(st.assets)); else { q.set('plan', st.plan); q.set('ongoing', st.ongoing ? 'yes' : 'no'); }
      if (NOW) q.set('now', params.get('now'));
      try { window.history.replaceState(null, '', window.location.pathname + '?' + q.toString() + window.location.hash); } catch (e) { /* file:// in some browsers */ }
      store.set(STORE_FEES, { v: 1, mode: st.mode, assets: st.assets, plan: st.plan, ongoing: st.ongoing });
    }
    form.addEventListener('input', (e) => {
      const t = e.target;
      if (t.name === 'mode' && (t.value === 'aum' || t.value === 'flat')) st.mode = t.value;
      else if (t.name === 'plan' && hasOwn(PLANS, t.value)) st.plan = t.value;
      else if (t.name === 'ongoing') st.ongoing = t.checked;
      else if (t.name === 'assets-range') { st.assets = +t.value; assetsIn.value = t.value; }
      else if (t.name === 'assets') {
        const raw = t.value.replace(/[$,\s]/g, '');
        if (!/^\d{1,9}$/.test(raw) || !okAssets(+raw)) { setError(form, 'assets', 'Enter a whole-dollar amount from $0 to ' + money(ASSETS_MAX) + '.'); return; }
        st.assets = +raw;
        slider.value = String(Math.min(st.assets, +slider.max));
      }
      render();
    });
    form.addEventListener('change', (e) => { if (e.target.name === 'mode' || e.target.name === 'plan' || e.target.name === 'ongoing') render(); });
    form.addEventListener('submit', (e) => e.preventDefault());
    $$('[data-assets-preset]', form).forEach((b) => b.addEventListener('click', () => {
      st.assets = +b.getAttribute('data-assets-preset');
      apply(); render();
    }));
    apply(); render();
    afterRestore(() => { apply(); render(); });
  })();

  /* ------------------------------------------------------------------
   * 9. Tools — retirement projection, college goal and emergency fund on tools.html
   * ------------------------------------------------------------------ */
  // Future value with monthly compounding: a starting balance plus a deposit at the end of every month.
  function futureValue(start, monthly, annualRate, months) {
    const r = annualRate / 100 / 12;
    if (!r) return start + monthly * months;
    const g = Math.pow(1 + r, months);
    return start * g + monthly * (g - 1) / r;
  }
  // Reads a number field: returns the value, or null after showing an error when it's out of range.
  function readNum(form, name, min, max, label) {
    const el = form.elements[name];
    const raw = String(el.value).replace(/[$,%\s]/g, '');
    const n = raw === '' ? NaN : Number(raw);
    if (!isFinite(n) || n < min || n > max) {
      setError(form, name, label + ' must be between ' + min.toLocaleString('en-US') + ' and ' + max.toLocaleString('en-US') + '.');
      return null;
    }
    setError(form, name, '');
    return n;
  }
  function syncOutputs(form) {
    $$('output[data-for]', form).forEach((o) => {
      const el = form.elements[o.getAttribute('data-for')];
      if (el) o.textContent = String(+Number(el.value).toFixed(2)) + '%';
    });
  }

  // Retirement: balance by year (nominal and in today's dollars), drawn as an SVG chart.
  function retirementSeries(v) {
    const years = v.retireAge - v.age, rows = [];
    for (let i = 0; i <= years; i++) {
      const nominal = futureValue(v.savings, v.monthly, v.rate, i * 12);
      rows.push({ year: thisYear + i, age: v.age + i, nominal: nominal, real: nominal / Math.pow(1 + v.inflation / 100, i) });
    }
    return rows;
  }
  function niceStep(max) {
    const raw = max / 4, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  }
  function retirementChart(rows) {
    const W = 640, H = 300, L = 58, R = 18, T = 18, B = 34;
    const max = Math.max(1, rows[rows.length - 1].nominal);
    const step = niceStep(max), top = Math.ceil(max / step) * step;
    const x = (i) => L + (rows.length === 1 ? 0 : i * (W - L - R) / (rows.length - 1));
    const y = (v) => T + (H - T - B) * (1 - v / top);
    let s = '';
    for (let v = 0; v <= top + 1; v += step) s += '<path d="M' + L + ' ' + y(v).toFixed(1) + 'H' + (W - R) + '" class="stroke-line" stroke-width="1"/><text x="' + (L - 8) + '" y="' + (y(v) + 4).toFixed(1) + '" text-anchor="end" class="fill-muted" font-size="11">' + moneyShort(v) + '</text>';
    const every = rows.length > 30 ? 10 : 5;
    rows.forEach((r, i) => {
      if ((i % every === 0 && rows.length - 1 - i >= every / 2) || i === rows.length - 1) {
        s += '<path d="M' + x(i).toFixed(1) + ' ' + (H - B) + 'v5" class="stroke-ink"/><text x="' + x(i).toFixed(1) + '" y="' + (H - B + 19) + '" text-anchor="middle" class="fill-muted" font-size="11">' + r.year + '</text>';
      }
    });
    const line = (key) => rows.map((r, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(r[key]).toFixed(1)).join('');
    s += '<path d="' + line('nominal') + 'L' + x(rows.length - 1).toFixed(1) + ' ' + (H - B) + 'L' + L + ' ' + (H - B) + 'Z" class="fill-brass" fill-opacity=".12"/>';
    s += '<path d="' + line('nominal') + '" fill="none" class="stroke-brass" stroke-width="2"/>';
    s += '<path d="' + line('real') + '" fill="none" class="stroke-forest" stroke-width="2" stroke-dasharray="6 4"/>';
    s += '<path d="M' + L + ' ' + (H - B) + 'H' + (W - R) + '" class="stroke-ink" stroke-width="1.2"/>';
    const last = rows[rows.length - 1], lx = x(rows.length - 1);
    s += '<circle cx="' + lx.toFixed(1) + '" cy="' + y(last.nominal).toFixed(1) + '" r="4" class="fill-card stroke-brass" stroke-width="2"/>';
    s += '<circle cx="' + lx.toFixed(1) + '" cy="' + y(last.real).toFixed(1) + '" r="4" class="fill-card stroke-forest" stroke-width="2"/>';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="block h-auto w-full" role="img" aria-label="Projected savings from ' + rows[0].year + ' to ' + last.year + ': ' + money(last.nominal) + ' at age ' + last.age + ', or ' + money(last.real) + ' in today’s dollars">' + s + '</svg>';
  }
  (function () {
    const form = $('[data-retire]');
    if (!form) return;
    const d = RETIRE_DEFAULTS;
    ['age', 'retireAge', 'savings', 'monthly', 'rate', 'inflation'].forEach((k) => { form.elements[k].value = String(d[k]); });
    function run() {
      syncOutputs(form);
      const age = readNum(form, 'age', 18, 79, 'Your age');
      const retireAge = readNum(form, 'retireAge', 19, 80, 'Retirement age');
      const savings = readNum(form, 'savings', 0, 20000000, 'Savings');
      const monthly = readNum(form, 'monthly', 0, 50000, 'Monthly saving');
      const rate = readNum(form, 'rate', 0, 12, 'Return');
      const inflation = readNum(form, 'inflation', 0, 8, 'Inflation');
      if (age !== null && retireAge !== null && retireAge <= age) { setError(form, 'retireAge', 'Retirement age must be after your age.'); return; }
      if ([age, retireAge, savings, monthly, rate, inflation].some((v) => v === null)) return;
      const v = { age: Math.round(age), retireAge: Math.round(retireAge), savings: savings, monthly: monthly, rate: rate, inflation: inflation };
      const rows = retirementSeries(v), last = rows[rows.length - 1];
      const out = $('[data-retire-result]');
      fillAll('[data-r-nominal]', money(last.nominal), out);
      fillAll('[data-r-real]', money(last.real), out);
      fillAll('[data-r-year]', String(last.year), out);
      fillAll('[data-r-age]', String(last.age), out);
      fillAll('[data-r-years]', plural(v.retireAge - v.age, 'year'), out);
      fillAll('[data-r-income]', money(last.real * 0.04 / 12), out);
      fillAll('[data-r-contrib]', money(v.savings + v.monthly * 12 * (v.retireAge - v.age)), out);
      $('[data-r-chart]', out).innerHTML = retirementChart(rows);
      // Milestones table: every five years and the last year.
      $('[data-r-rows]', out).innerHTML = rows.filter((r, i) => i % 5 === 0 || i === rows.length - 1).map((r) => '<tr class="border-b border-line"><td class="py-2 pr-3 tabular-nums">' + r.year + '</td><td class="py-2 pr-3 tabular-nums">' + r.age + '</td><td class="py-2 pr-3 text-right tabular-nums">' + money(r.nominal) + '</td><td class="py-2 text-right tabular-nums">' + money(r.real) + '</td></tr>').join('');
      fillAll('[data-r-assume]', rate + '% a year, compounded monthly; ' + money(monthly) + ' added at the end of each month; ' + inflation + '% inflation; no taxes, fees or withdrawals before ' + last.year + '.', out);
    }
    form.addEventListener('input', run);
    form.addEventListener('submit', (e) => e.preventDefault());
    $('[data-reset]', form).addEventListener('click', () => {
      ['age', 'retireAge', 'savings', 'monthly', 'rate', 'inflation'].forEach((k) => { form.elements[k].value = String(d[k]); });
      run();
    });
    run();
    afterRestore(run);
  })();

  // College: total projected cost and the monthly saving that reaches it by the first year of school.
  function collegePlan(v) {
    const yearsAway = Math.max(1, COLLEGE_START_AGE - v.childAge);
    let goal = 0;
    for (let k = 0; k < v.years; k++) goal += v.cost * Math.pow(1 + v.costGrowth / 100, yearsAway + k);
    const months = yearsAway * 12, r = v.rate / 100 / 12;
    const grown = futureValue(v.saved, 0, v.rate, months);
    const gap = Math.max(0, goal - grown);
    const monthly = gap ? (r ? gap * r / (Math.pow(1 + r, months) - 1) : gap / months) : 0;
    return { yearsAway: yearsAway, startYear: thisYear + yearsAway, goal: goal, grown: grown, monthly: monthly };
  }
  (function () {
    const form = $('[data-college]');
    if (!form) return;
    const d = COLLEGE_DEFAULTS;
    ['childAge', 'cost', 'years', 'costGrowth', 'saved', 'rate'].forEach((k) => { form.elements[k].value = String(d[k]); });
    function run() {
      syncOutputs(form);
      const childAge = readNum(form, 'childAge', 0, 17, 'Child’s age');
      const cost = readNum(form, 'cost', 1000, 150000, 'Yearly cost');
      const years = readNum(form, 'years', 1, 6, 'Years of school');
      const costGrowth = readNum(form, 'costGrowth', 0, 10, 'Cost growth');
      const saved = readNum(form, 'saved', 0, 2000000, 'Saved so far');
      const rate = readNum(form, 'rate', 0, 12, 'Return');
      if ([childAge, cost, years, costGrowth, saved, rate].some((v) => v === null)) return;
      const p = collegePlan({ childAge: Math.round(childAge), cost: cost, years: Math.round(years), costGrowth: costGrowth, saved: saved, rate: rate });
      const out = $('[data-college-result]');
      fillAll('[data-c-goal]', money(p.goal), out);
      fillAll('[data-c-monthly]', money(p.monthly), out);
      fillAll('[data-c-start]', String(p.startYear), out);
      fillAll('[data-c-grown]', money(p.grown), out);
      fillAll('[data-c-years]', plural(p.yearsAway, 'year'), out);
      fillAll('[data-c-assume]', 'costs grow ' + costGrowth + '% a year from today’s ' + money(cost) + '; savings earn ' + rate + '% a year, compounded monthly; the whole cost is counted as needed by fall ' + p.startYear + '; no financial aid, scholarships or taxes.', out);
      const bar = $('[data-c-bar]', out);
      if (bar) bar.style.width = Math.min(100, p.goal ? p.grown / p.goal * 100 : 100).toFixed(1) + '%';
      fillAll('[data-c-share]', (p.goal ? Math.min(100, Math.round(p.grown / p.goal * 100)) : 100) + '%', out);
    }
    form.addEventListener('input', run);
    form.addEventListener('submit', (e) => e.preventDefault());
    run();
    afterRestore(run);
  })();

  // Emergency fund: target, gap and the month you'd reach it.
  (function () {
    const form = $('[data-emergency]');
    if (!form) return;
    const d = EMERGENCY_DEFAULTS;
    $('[data-months-options]', form).innerHTML = Object.keys(EMERGENCY_MONTHS).map((m) => '<label class="choice"><input type="radio" name="months" value="' + m + '"><span><span class="block font-display text-lg">' + m + ' months</span><span class="block text-sm text-muted">' + esc(EMERGENCY_MONTHS[m]) + '</span></span></label>').join('');
    const fields = ['housing', 'utilities', 'food', 'insurance', 'transport', 'other', 'saved', 'monthly'];
    function defaults() {
      fields.forEach((k) => { form.elements[k].value = String(d[k]); });
      $$('input[name="months"]', form).forEach((r) => { r.checked = +r.value === d.months; });
    }
    defaults();
    function run() {
      const vals = {};
      let ok = true;
      fields.forEach((k) => { vals[k] = readNum(form, k, 0, 1000000, 'This amount'); if (vals[k] === null) ok = false; });
      const m = $('input[name="months"]:checked', form);
      if (!ok || !m) return;
      const months = +m.value;
      const essentials = vals.housing + vals.utilities + vals.food + vals.insurance + vals.transport + vals.other;
      const target = essentials * months, gap = Math.max(0, target - vals.saved);
      const out = $('[data-emergency-result]');
      fillAll('[data-e-essentials]', money(essentials), out);
      fillAll('[data-e-target]', money(target), out);
      fillAll('[data-e-gap]', money(gap), out);
      let when;
      if (!gap) when = 'You’re there already. Keep it somewhere safe and easy to reach.';
      else if (!vals.monthly) when = 'Add a monthly amount to see when you’d get there.';
      else {
        const n = Math.ceil(gap / vals.monthly);
        const total = (+today.key.slice(5, 7) - 1) + n;
        when = 'At ' + money(vals.monthly) + ' a month, about ' + plural(n, 'month') + ': ' + MONTH_LONG[total % 12] + ' ' + (thisYear + Math.floor(total / 12)) + '.';
      }
      fillAll('[data-e-when]', when, out);
      const bar = $('[data-e-bar]', out);
      if (bar) bar.style.width = (target ? Math.min(100, vals.saved / target * 100) : 100).toFixed(1) + '%';
    }
    form.addEventListener('input', run);
    form.addEventListener('submit', (e) => e.preventDefault());
    run();
    afterRestore(() => { defaults(); run(); });
  })();

  // Tool years in copy: [data-year-plus="27"] shows this year + 27.
  $$('[data-year-plus]').forEach((el) => { el.textContent = String(thisYear + (+el.getAttribute('data-year-plus') || 0)); });

  /* ------------------------------------------------------------------
   * 10. Deadlines — tax and enrollment dates worked out by rule
   * ------------------------------------------------------------------ */
  // Federal holidays (observed) plus Emancipation Day in Washington, DC, which can move the April tax date.
  const fedCache = Object.create(null);
  function federalHolidays(y) {
    if (fedCache[y]) return fedCache[y];
    const out = Object.create(null);
    const obs = (k) => { const d = weekday(k); out[d === 6 ? addDays(k, -1) : d === 0 ? addDays(k, 1) : k] = true; };
    obs(keyOf(y, 1, 1)); obs(keyOf(y, 6, 19)); obs(keyOf(y, 7, 4)); obs(keyOf(y, 11, 11)); obs(keyOf(y, 12, 25)); obs(keyOf(y, 4, 16));
    [nthWeekday(y, 1, 1, 3), nthWeekday(y, 2, 1, 3), lastWeekday(y, 5, 1), nthWeekday(y, 9, 1, 1), nthWeekday(y, 10, 1, 2), nthWeekday(y, 11, 4, 4)].forEach((k) => { out[k] = true; });
    fedCache[y] = out;
    return out;
  }
  // A due date moved past weekends and federal holidays.
  function dueDate(key) {
    let k = key;
    while (weekday(k) === 0 || weekday(k) === 6 || federalHolidays(+k.slice(0, 4))[k]) k = addDays(k, 1);
    return k;
  }
  // Every dated item for calendar year y: { id, kind, title, note, start, end }.
  function deadlinesFor(y) {
    const taxDay = dueDate(keyOf(y, 4, 15));
    return [
      { id: 'q4-' + y, kind: 'tax', start: dueDate(keyOf(y, 1, 15)), title: 'Fourth-quarter estimated tax for ' + (y - 1), note: 'The last estimated payment for the year before, if you pay quarterly (self-employed, retirees with little withholding).' },
      { id: 'filing-' + y, kind: 'tax', start: taxDay, title: 'Federal returns for ' + (y - 1) + ' due', note: 'An extension moves the filing date to October, not the payment date. Georgia’s deadline usually matches.' },
      { id: 'ira-' + y, kind: 'retirement', start: taxDay, title: 'Last day for ' + (y - 1) + ' IRA and HSA contributions', note: 'Prior-year contributions are due by the filing deadline, even if you file an extension.' },
      { id: 'q1-' + y, kind: 'tax', start: taxDay, title: 'First-quarter estimated tax for ' + y, note: 'Due the same day as the return.' },
      { id: 'q2-' + y, kind: 'tax', start: dueDate(keyOf(y, 6, 15)), title: 'Second-quarter estimated tax', note: 'Covers income from April and May.' },
      { id: 'q3-' + y, kind: 'tax', start: dueDate(keyOf(y, 9, 15)), title: 'Third-quarter estimated tax', note: 'Covers income from June through August.' },
      { id: 'extended-' + y, kind: 'tax', start: dueDate(keyOf(y, 10, 15)), title: 'Extended ' + (y - 1) + ' returns due', note: 'The last day to file if you requested an extension in April.' },
      { id: 'medicare-' + y, kind: 'enrollment', start: keyOf(y, 10, 15), end: keyOf(y, 12, 7), title: 'Medicare annual enrollment', note: 'Change Medicare Advantage or Part D plans for ' + (y + 1) + '. Changes start January 1.' },
      { id: 'marketplace-' + y, kind: 'enrollment', start: keyOf(y, 11, 1), end: keyOf(y + 1, 1, 15), title: 'Marketplace open enrollment', note: 'Health insurance on HealthCare.gov for ' + (y + 1) + '. Enroll by December 15 for coverage that starts January 1.' },
      { id: 'yearend-' + y, kind: 'retirement', start: keyOf(y, 12, 31), title: 'Year-end retirement deadlines', note: 'Last day for ' + y + ' 401(k) payroll deferrals, required minimum distributions and Roth conversions.' }
    ];
  }
  // Items that haven't ended yet, soonest first (open windows first of all).
  function upcomingDeadlines(n) {
    const all = deadlinesFor(thisYear - 1).concat(deadlinesFor(thisYear), deadlinesFor(thisYear + 1));
    return all.filter((d) => (d.end || d.start) >= today.key)
      .map((d) => Object.assign({ open: !!d.end && d.start <= today.key }, d))
      .sort((a, b) => (a.open ? today.key : a.start).localeCompare(b.open ? today.key : b.start) || (b.open - a.open))
      .slice(0, n);
  }
  function inDays(key) {
    const n = daysBetween(today.key, key);
    return n === 0 ? 'today' : n === 1 ? 'tomorrow' : 'in ' + plural(n, 'day');
  }
  $$('[data-deadlines]').forEach((list) => {
    const n = +list.getAttribute('data-deadlines') || 8;
    list.innerHTML = upcomingDeadlines(n).map((d) => {
      const when = d.end ? monthDay(d.start) + ' – ' + monthDay(d.end) + (d.end.slice(0, 4) !== today.key.slice(0, 4) || d.start.slice(0, 4) !== today.key.slice(0, 4) ? ', ' + d.end.slice(0, 4) : '') : shortDate(d.start) + (d.start.slice(0, 4) !== today.key.slice(0, 4) ? ', ' + d.start.slice(0, 4) : '');
      const status = d.open ? 'Open now · closes ' + inDays(d.end) : inDays(d.start).replace(/^in /, 'In ').replace(/^today$/, 'Today').replace(/^tomorrow$/, 'Tomorrow');
      return '<li class="grid gap-x-6 gap-y-1 border-b border-line py-4 @md:grid-cols-[10.5rem_1fr]" data-deadline="' + esc(d.id) + '">' +
        '<span class="flex flex-col"><span class="font-display text-base tabular-nums">' + esc(when) + '</span><span class="text-sm ' + (d.open ? 'font-semibold text-forest' : 'text-muted') + '">' + esc(status) + '</span></span>' +
        '<span><span class="mr-2 inline-block rounded-sm border border-line px-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-brass-ink">' + esc(DEADLINE_KINDS[d.kind]) + '</span><span class="font-semibold">' + esc(d.title) + '</span><span class="mt-1 block text-sm text-muted">' + esc(d.note) + '</span></span></li>';
    }).join('');
  });
  $$('[data-tax-day]').forEach((el) => {
    // The next federal filing deadline from today.
    let k = dueDate(keyOf(thisYear, 4, 15));
    if (k < today.key) k = dueDate(keyOf(thisYear + 1, 4, 15));
    el.textContent = fullDate(k);
  });

  /* ------------------------------------------------------------------
   * 11. Insights — article list, topic filter and reading dialog
   * ------------------------------------------------------------------ */
  // A small fine-line drawing for each topic (120 × 80).
  const TOPIC_ART = {
    retirement: '<path d="M10 66h100"/><path d="M20 66c8-26 24-40 40-40s32 14 40 40"/><circle cx="60" cy="26" r="8" class="accent"/><path d="M60 8v6M74 14l-4 4M46 14l4 4"/>',
    tax: '<rect x="32" y="10" width="56" height="62" rx="2"/><path d="M42 24h36M42 34h36M42 44h24"/><path d="M66 56h14M73 49v14" class="accent"/>',
    college: '<path d="M60 14 18 32l42 18 42-18z"/><path d="M32 38v16c8 8 20 10 28 10s20-2 28-10V38"/><path d="M98 32v20" class="accent"/><circle cx="98" cy="56" r="3" class="accent"/>',
    insurance: '<path d="M60 10c22 0 40 16 40 34H20c0-18 18-34 40-34z"/><path d="M60 44v20c0 6 8 6 8 0" /><path d="M40 44c0-8 8-14 20-14M80 44c0-8-8-14-20-14" class="accent"/>',
    estate: '<path d="M60 70V40"/><path d="M60 40c-16 0-26-10-26-22 10 0 26 6 26 22zM60 40c16 0 26-10 26-22-10 0-26 6-26 22z"/><path d="M38 70h44" /><circle cx="60" cy="20" r="5" class="accent"/>',
    investing: '<path d="M14 68h92M14 68V12"/><path d="M22 58l18-14 14 8 20-22 22-14" class="accent"/><path d="M30 68V52M48 68V46M66 68V36M84 68V26" stroke-dasharray="2 3"/>'
  };
  // Articles with their own drawing; the rest use their topic's.
  const ARTICLE_ART = {
    'open-enrollment-checklist': '<rect x="36" y="10" width="48" height="62" rx="2"/><path d="M50 10v-4h20v4"/><path d="m44 28 4 4 8-8M44 44l4 4 8-8M44 60l4 4 8-8" class="accent"/><path d="M62 30h14M62 46h14M62 62h10"/>',
    'medicare-fall-window': '<rect x="18" y="14" width="84" height="58" rx="2"/><path d="M18 28h84M38 8v12M82 8v12"/><path d="M30 40h12M50 40h12M70 40h12M90 40h4M30 54h12M50 54h12M70 54h12" stroke-opacity=".5"/><path d="M68 36h28M28 50h36" class="accent" stroke-width="5" stroke-opacity=".45"/>',
    'bucket-approach': '<path d="M14 30h24l-4 36H18zM48 24h24l-4 42H52zM82 18h24l-4 48H86z"/><path d="M17 50h18M51 44h18M85 36h18" class="accent"/><path d="M26 22c0-8 34-14 34-6M60 16c0-8 34-12 34-4" stroke-dasharray="2 4"/>',
    'term-or-permanent': '<path d="M14 62h92"/><path d="M14 62V40M58 62V40" class="accent"/><path d="M14 46h44" class="accent" stroke-dasharray="3 3"/><path d="M70 62V26"/><path d="M70 32h36" stroke-dasharray="3 3"/><path d="M106 26v36" stroke-opacity=".4"/><circle cx="36" cy="22" r="8"/><path d="M28 22h16"/>',
    'rebalancing': '<path d="M60 12v54M40 70h40"/><path d="M20 26h80"/><path d="M20 26 8 50h24zM100 26 88 50h24z"/><path d="M8 50c0 6 24 6 24 0M88 50c0 6 24 6 24 0" class="accent"/><circle cx="60" cy="12" r="4" class="accent"/>'
  };
  const topicArt = (t, cls, id) => '<svg viewBox="0 0 120 80" class="line-art ' + (cls || '') + '" aria-hidden="true" focusable="false">' + (id && hasOwn(ARTICLE_ART, id) ? ARTICLE_ART[id] : TOPIC_ART[t]) + '</svg>';
  const sortedArticles = ARTICLES.slice().sort((a, b) => b.date.localeCompare(a.date));
  function articleCard(a, small) {
    const who = teamById(a.author);
    return '<article class="group flex h-full flex-col border-t-2 border-ink pt-5" data-article="' + a.id + '" data-topic="' + a.topic + '">' +
      '<div class="flex items-center justify-between gap-4 text-xs font-semibold uppercase tracking-[0.14em] text-brass-ink"><span>' + esc(TOPICS[a.topic]) + '</span><time datetime="' + a.date + '" class="tabular-nums text-muted">' + esc(articleDate(a.date)) + '</time></div>' +
      topicArt(a.topic, 'mt-4 h-20 w-auto self-start', a.id) +
      '<h3 class="mt-4 font-display ' + (small ? 'text-xl' : 'text-2xl') + ' leading-snug"><a href="insights.html#' + a.id + '" data-open-article="' + a.id + '" class="decoration-brass decoration-1 underline-offset-4 hover:underline">' + esc(a.title) + '</a></h3>' +
      '<p class="mt-3 grow text-muted">' + esc(a.summary) + '</p>' +
      '<p class="mt-4 text-sm text-muted">' + esc(who.name) + (who.creds ? ', ' + esc(who.creds) : '') + ' · ' + a.minutes + ' min read</p></article>';
  }
  $$('[data-latest-articles]').forEach((box) => {
    box.innerHTML = sortedArticles.slice(0, 3).map((a) => '<li>' + articleCard(a, true) + '</li>').join('');
  });
  (function () {
    const list = $('[data-articles]');
    if (!list) return;
    const chips = $('[data-topic-chips]');
    const counts = {};
    ARTICLES.forEach((a) => { counts[a.topic] = (counts[a.topic] || 0) + 1; });
    chips.innerHTML = Object.keys(TOPICS).map((t) => '<button type="button" class="chip" data-topic-chip="' + t + '" aria-pressed="false">' + esc(TOPICS[t]) + ' <span class="text-xs opacity-70">' + (t === 'all' ? ARTICLES.length : counts[t] || 0) + '</span></button>').join('');
    let topic = hasOwn(TOPICS, params.get('topic')) ? params.get('topic') : 'all';
    function render(focusChip) {
      const shown = sortedArticles.filter((a) => topic === 'all' || a.topic === topic);
      list.innerHTML = shown.map((a) => '<li>' + articleCard(a, false) + '</li>').join('');
      $$('[data-topic-chip]', chips).forEach((c) => c.setAttribute('aria-pressed', String(c.getAttribute('data-topic-chip') === topic)));
      fillAll('[data-article-count]', plural(shown.length, 'article') + (topic === 'all' ? '' : ' on ' + TOPICS[topic].toLowerCase()));
      if (focusChip) { const c = $('[data-topic-chip="' + topic + '"]', chips); if (c) c.focus(); }
    }
    chips.addEventListener('click', (e) => {
      const c = e.target.closest('[data-topic-chip]');
      if (!c) return;
      topic = c.getAttribute('data-topic-chip');
      const q = new URLSearchParams(window.location.search);
      if (topic === 'all') q.delete('topic'); else q.set('topic', topic);
      const qs = q.toString();
      try { window.history.replaceState(null, '', window.location.pathname + (qs ? '?' + qs : '')); } catch (err) { /* file:// */ }
      render(false);
    });
    render(false);

    // The reading dialog: insights.html#<article-id> opens it, and closing it clears the hash.
    const dlg = $('#article-dialog');
    let opener = null;
    function open(id, from) {
      const a = ARTICLES.filter((x) => x.id === id)[0];
      if (!a || !dlg) return;
      const who = teamById(a.author);
      opener = from || null;
      $('[data-dlg-topic]', dlg).textContent = TOPICS[a.topic];
      $('[data-dlg-date]', dlg).textContent = articleDate(a.date);
      $('[data-dlg-date]', dlg).setAttribute('datetime', a.date);
      $('[data-dlg-title]', dlg).textContent = a.title;
      $('[data-dlg-by]', dlg).textContent = who.name + (who.creds ? ', ' + who.creds : '') + ' · ' + a.minutes + ' min read';
      $('[data-dlg-art]', dlg).innerHTML = topicArt(a.topic, 'h-24 w-auto', a.id);
      $('[data-dlg-body]', dlg).innerHTML = a.body.map((p) => '<p>' + esc(p) + '</p>').join('');
      if (!dlg.open) dlg.showModal();
      dlg.scrollTop = 0;
      if (window.location.hash !== '#' + id) { try { window.history.replaceState(null, '', '#' + id); } catch (e) { /* file:// */ } }
    }
    list.addEventListener('click', (e) => {
      const l = e.target.closest('[data-open-article]');
      if (!l) return;
      e.preventDefault();
      open(l.getAttribute('data-open-article'), l);
    });
    if (dlg) {
      $('[data-dlg-close]', dlg).addEventListener('click', () => dlg.close());
      dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
      dlg.addEventListener('close', () => {
        try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch (e) { /* file:// */ }
        if (opener && document.body.contains(opener)) opener.focus();
        else { const first = $('[data-open-article]', list); if (first) first.focus(); }
      });
    }
    const fromHash = window.location.hash.slice(1);
    if (fromHash && ARTICLES.some((a) => a.id === fromHash)) open(fromHash, null);
  })();

  /* ------------------------------------------------------------------
   * 12. Team — portraits, bios and the focus filter on team.html
   * ------------------------------------------------------------------ */
  // Fine-line portraits drawn from TEAM[].art: hair 'bob' | 'crop' | 'curls' | 'waves' | 'bun', glasses, beard, tone 1–5.
  const SKIN = ['#f1d6bd', '#e3b993', '#c99470', '#a06c4c', '#7a4f36'];
  function portrait(p, label) {
    const a = p.art, skin = SKIN[Math.min(4, Math.max(0, (a.tone || 1) - 1))];
    let hairBack = '', hairFront = '';
    if (a.hair === 'bob') { hairBack = '<path d="M58 70c0-26 14-40 42-40s42 14 42 40v34c-8 4-16 4-22 0V74H80v30c-6 4-14 4-22 0z" class="fill-ink" fill-opacity=".85"/>'; hairFront = '<path d="M64 66c10-14 26-20 44-16 10 2 18 8 26 16" fill="none" class="stroke-ink" stroke-width="10" stroke-linecap="round"/>'; }
    if (a.hair === 'crop') hairFront = '<path d="M66 70c0-22 14-34 34-34s34 12 34 34c-6-8-14-14-34-14s-28 6-34 14z" class="fill-ink" fill-opacity=".85"/>';
    if (a.hair === 'curls') { let c = ''; for (let i = 0; i < 13; i++) { const ang = Math.PI * (1.05 + i * 0.07); c += '<circle cx="' + (100 + 44 * Math.cos(ang)).toFixed(1) + '" cy="' + (78 + 46 * Math.sin(ang)).toFixed(1) + '" r="13"/>'; } hairBack = '<g class="fill-ink" fill-opacity=".85">' + c + '<circle cx="100" cy="34" r="16"/></g>'; }
    if (a.hair === 'waves') hairFront = '<path d="M64 72c-2-24 14-38 36-38s38 14 36 38c-4-10-10-16-18-18-6 6-18 8-30 4-8 2-18 6-24 14z" class="fill-ink" fill-opacity=".85"/>';
    if (a.hair === 'bun') { hairBack = '<circle cx="100" cy="28" r="15" class="fill-ink" fill-opacity=".85"/>'; hairFront = '<path d="M64 72c0-24 14-36 36-36s36 12 36 36c-10-12-22-18-36-18s-26 6-36 18z" class="fill-ink" fill-opacity=".85"/>'; }
    const glasses = a.glasses ? '<g fill="none" class="stroke-ink" stroke-width="2.2"><circle cx="86" cy="84" r="9"/><circle cx="114" cy="84" r="9"/><path d="M95 84h10M77 82l-9-3M123 82l9-3"/></g>' : '<g class="fill-ink"><circle cx="86" cy="84" r="2.4"/><circle cx="114" cy="84" r="2.4"/></g>';
    const beard = a.beard ? '<path d="M70 92c4 22 16 32 30 32s26-10 30-32c-6 8-16 12-30 12s-24-4-30-12z" class="fill-ink" fill-opacity=".8"/>' : '';
    return '<svg viewBox="0 0 200 220" class="block h-auto w-full" role="img" aria-label="' + esc(label) + '">' +
      '<rect width="200" height="220" class="fill-mist"/>' +
      '<g fill="none" class="stroke-forest" stroke-opacity=".18">' + [0, 1, 2, 3, 4, 5, 6].map((i) => '<path d="M0 ' + (40 + i * 26) + 'Q100 ' + (20 + i * 26) + ' 200 ' + (40 + i * 26) + '"/>').join('') + '</g>' +
      '<path d="M86 128v38h28v-38" fill="' + skin + '"/>' +
      '<path d="M28 220c4-40 34-60 72-60s68 20 72 60z" class="fill-forest"/><path d="M84 160l16 20 16-20" fill="' + skin + '"/><path d="M82 161l18 23 18-23" fill="none" class="stroke-paper" stroke-width="3"/>' +
      '<g transform="translate(-15 -5) scale(1.15)">' + hairBack +
      '<ellipse cx="100" cy="86" rx="34" ry="40" fill="' + skin + '"/>' +
      hairFront + beard + glasses +
      '<path d="M92 108c5 4 11 4 16 0" fill="none" class="' + (a.beard ? 'stroke-paper' : 'stroke-ink') + '" stroke-width="2.2" stroke-linecap="round"/></g>' +
      '</svg>';
  }
  (function () {
    const grid = $('[data-team]');
    if (!grid) return;
    const chips = $('[data-focus-chips]');
    chips.innerHTML = Object.keys(FOCUS).map((f) => '<button type="button" class="chip" data-focus-chip="' + f + '" aria-pressed="false">' + esc(FOCUS[f]) + '</button>').join('');
    grid.innerHTML = TEAM.map((p) => '<li data-person="' + p.id + '" data-focus="' + p.focus.join(' ') + '" class="reveal grid gap-6 border-t border-line pt-8 sm:grid-cols-[11rem_1fr] lg:grid-cols-[13rem_1fr]">' +
      '<div class="frame self-start">' + portrait(p, 'Portrait drawing of ' + p.name) + '</div>' +
      '<div><h3 class="font-display text-3xl">' + esc(p.name) + (p.creds ? '<span class="text-xl text-brass-ink">, ' + esc(p.creds) + '</span>' : '') + '</h3>' +
      '<p class="mt-1 text-sm font-semibold uppercase tracking-[0.14em] text-muted">' + esc(p.role) + ' · with Larkfield since ' + p.since + '</p>' +
      p.bio.map((b) => '<p class="mt-4">' + esc(b) + '</p>').join('') +
      '<dl class="mt-5 grid gap-x-8 gap-y-3 border-t border-line pt-4 text-sm sm:grid-cols-2"><div><dt class="text-muted">Education</dt><dd>' + esc(p.edu) + '</dd></div><div><dt class="text-muted">Outside the office</dt><dd>' + esc(p.outside) + '</dd></div></dl>' +
      (p.focus.length ? '<ul class="mt-4 flex flex-wrap gap-2" aria-label="Focus areas">' + p.focus.map((f) => '<li class="tag">' + esc(FOCUS[f]) + '</li>').join('') + '</ul>' : '') +
      '</div></li>').join('');
    watchReveal($$('.reveal', grid));
    let focus = hasOwn(FOCUS, params.get('focus')) ? params.get('focus') : 'all';
    function render() {
      let n = 0;
      $$('[data-person]', grid).forEach((li) => {
        const on = focus === 'all' || li.getAttribute('data-focus').split(' ').indexOf(focus) !== -1;
        li.hidden = !on;
        if (on) { n++; li.classList.add('is-visible'); }
      });
      $$('[data-focus-chip]', chips).forEach((c) => c.setAttribute('aria-pressed', String(c.getAttribute('data-focus-chip') === focus)));
      fillAll('[data-team-count]', focus === 'all' ? 'All ' + plural(n, 'person', 'people') + ' at Larkfield' : plural(n, 'planner') + ' focused on ' + FOCUS[focus].toLowerCase());
    }
    chips.addEventListener('click', (e) => {
      const c = e.target.closest('[data-focus-chip]');
      if (!c) return;
      focus = c.getAttribute('data-focus-chip');
      const q = new URLSearchParams(window.location.search);
      if (focus === 'all') q.delete('focus'); else q.set('focus', focus);
      const qs = q.toString();
      try { window.history.replaceState(null, '', window.location.pathname + (qs ? '?' + qs : '')); } catch (err) { /* file:// */ }
      render();
    });
    render();
  })();

  /* ------------------------------------------------------------------
   * 13. Book — [data-book]: time, questionnaire, contact; the draft is saved as you go
   * ------------------------------------------------------------------ */
  (function () {
    const form = $('[data-book]');
    if (!form) return;
    const steps = $$('[data-step]', form);
    const tabs = $$('[data-step-tab]');
    const STEPS = steps.length;
    let step = 1;
    let day = null; // the chosen day key

    const offered = (slot) => INTRO.some((d) => d.key === slotDate(slot) && d.times.some((t) => t.time === slot.slice(11) && !t.taken));
    const dayBox = $('[data-days]', form), timeBox = $('[data-times]', form);
    dayBox.innerHTML = INTRO.map((d) => {
      const open = d.times.filter((t) => !t.taken).length;
      return '<label class="day-choice' + (open ? '' : ' is-full') + '"><input type="radio" name="day" value="' + d.key + '"' + (open ? '' : ' disabled') + ' aria-describedby="err-day"><span class="block text-xs font-semibold uppercase tracking-[0.14em]">' + DAY[weekday(d.key)] + '</span><span class="block font-display text-2xl leading-tight">' + +d.key.slice(8, 10) + '</span><span class="block text-xs">' + MONTH[+d.key.slice(5, 7) - 1] + '</span><span class="mt-1 block text-[0.7rem]">' + (open ? plural(open, 'time') : 'Full') + '</span></label>';
    }).join('');
    $('[data-stage-options]', form).innerHTML = Object.keys(LIFE_STAGES).map((id) => '<label class="choice"><input type="radio" name="stage" value="' + id + '" aria-describedby="err-stage"><span><span class="block font-semibold">' + esc(LIFE_STAGES[id].name) + '</span><span class="block text-sm text-muted">' + esc(LIFE_STAGES[id].ages) + '</span></span></label>').join('');
    $('[data-topic-options]', form).innerHTML = Object.keys(CALL_TOPICS).map((id) => '<label class="choice"><input type="checkbox" name="topics" value="' + id + '" aria-describedby="err-topics"><span>' + esc(CALL_TOPICS[id]) + '</span></label>').join('');
    $('[data-asset-options]', form).innerHTML = '<option value="">Choose one</option>' + Object.keys(ASSET_RANGES).map((id) => '<option value="' + id + '">' + esc(ASSET_RANGES[id]) + '</option>').join('');

    function renderTimes(selected) {
      const d = INTRO.filter((x) => x.key === day)[0];
      if (!d) { timeBox.innerHTML = '<p class="text-muted">Choose a day to see its times.</p>'; return; }
      timeBox.innerHTML = '<fieldset><legend class="label">Times on ' + esc(longDate(d.key)) + ' (Eastern)</legend><div class="grid grid-cols-2 gap-2 sm:grid-cols-4">' + d.times.map((t) => {
        const v = d.key + 'T' + t.time;
        return '<label class="time-choice' + (t.taken ? ' is-full' : '') + '"><input type="radio" name="slot" value="' + v + '"' + (t.taken ? ' disabled' : '') + (selected === v ? ' checked' : '') + ' aria-describedby="err-slot"><span>' + esc(clock(toMin(t.time))) + '</span><span class="block text-[0.7rem]">' + (t.taken ? 'Booked' : 'Open') + '</span></label>';
      }).join('') + '</div></fieldset>';
    }
    function pickDay(k, selected) {
      day = k;
      $$('input[name="day"]', form).forEach((r) => { r.checked = r.value === k; });
      renderTimes(selected);
    }

    const val = (name) => { const el = form.elements[name]; return el && typeof el.value === 'string' ? el.value.trim() : ''; };
    const checked = (name) => { const el = $('input[name="' + name + '"]:checked', form); return el ? el.value : ''; };
    function fields() {
      return {
        slot: checked('slot'), format: checked('format'), stage: checked('stage'),
        topics: $$('input[name="topics"]:checked', form).map((c) => c.value).filter((v) => hasOwn(CALL_TOPICS, v)),
        assets: val('assets'), advisor: checked('advisor'),
        name: val('name'), email: val('email'), phone: val('phone'), notes: val('notes')
      };
    }
    function fill(f) {
      const setVal = (name, v) => { if (form.elements[name] && typeof v === 'string') form.elements[name].value = v.slice(0, 1000); };
      setVal('name', f.name); setVal('email', f.email); setVal('phone', f.phone); setVal('notes', f.notes);
      if (hasOwn(ASSET_RANGES, f.assets)) form.elements.assets.value = f.assets;
      const pick = (name, v, map) => { if (hasOwn(map, v)) $$('input[name="' + name + '"]', form).forEach((r) => { r.checked = r.value === v; }); };
      pick('format', f.format, CALL_FORMATS); pick('stage', f.stage, LIFE_STAGES); pick('advisor', f.advisor, HAS_ADVISOR);
      $$('input[name="topics"]', form).forEach((c) => { c.checked = f.topics.indexOf(c.value) !== -1; });
      if (f.slot && offered(f.slot)) pickDay(slotDate(f.slot), f.slot);
    }

    // The saved draft, validated on read: { v: 1, at, step, f } or null.
    function readDraft() {
      const d = store.get(STORE_DRAFT);
      if (!d || typeof d !== 'object' || d.v !== 1 || !d.f || typeof d.f !== 'object') return null;
      const at = new Date(d.at);
      if (isNaN(at)) return null;
      const f = {};
      ['slot', 'format', 'stage', 'assets', 'advisor', 'name', 'email', 'phone', 'notes'].forEach((k) => { f[k] = typeof d.f[k] === 'string' ? d.f[k].slice(0, 1000) : ''; });
      f.topics = Array.isArray(d.f.topics) ? d.f.topics.filter((t) => hasOwn(CALL_TOPICS, t)) : [];
      const st = Math.min(STEPS, Math.max(1, Math.round(Number(d.step)) || 1));
      const empty = !f.slot && !f.stage && !f.name && !f.email && !f.phone && !f.notes && !f.topics.length;
      return empty ? null : { at: at, step: st, f: f, stale: !!f.slot && !offered(f.slot) };
    }
    const statusEl = $('[data-draft-status]');
    function saveDraft() {
      const now = new Date();
      store.set(STORE_DRAFT, { v: 1, at: now.toISOString(), step: step, f: fields() });
      if (statusEl) {
        const p = partsAt(now);
        statusEl.textContent = 'Draft saved at ' + clock(p.h * 60 + p.min) + '. It stays on this device until you book.';
        statusEl.hidden = false;
      }
    }

    function summary() {
      const f = fields();
      const set = (sel, html) => $$(sel).forEach((el) => { el.innerHTML = html; });
      set('[data-sum-slot]', f.slot ? esc(slotLabel(f.slot)) + '<br><span class="text-sage-light">Eastern time · ' + INTRO_MINUTES + ' minutes</span>' : '<span class="text-sage-light">Not chosen yet</span>');
      set('[data-sum-format]', f.format ? esc(CALL_FORMATS[f.format]) : '<span class="text-sage-light">Not chosen yet</span>');
      const who = f.stage ? teamById(LIFE_STAGES[f.stage].advisor) : null;
      set('[data-sum-advisor]', who ? esc(who.name) + (who.creds ? ', ' + esc(who.creds) : '') : '<span class="text-sage-light">Matched to your answers</span>');
      set('[data-sum-topics]', f.topics.length ? plural(f.topics.length, 'topic') : '<span class="text-sage-light">None yet</span>');
    }

    function validate(n) {
      const f = fields();
      let ok = true;
      if (n === 1) {
        ok = setError(form, 'day', day ? '' : 'Choose a day, then a time.') && ok;
        ok = setError(form, 'slot', day && !f.slot ? 'Choose a time.' : '') && ok;
        ok = setError(form, 'format', f.format ? '' : 'Choose how you’d like to talk.') && ok;
      } else if (n === 2) {
        ok = setError(form, 'stage', f.stage ? '' : 'Choose the one that fits best.') && ok;
        ok = setError(form, 'topics', f.topics.length ? '' : 'Choose at least one topic.') && ok;
        ok = setError(form, 'assets', f.assets ? '' : 'Choose a range, or “I’d rather say on the call”.') && ok;
      } else if (n === 3) {
        ok = setError(form, 'name', f.name.length < 2 ? 'Enter your name.' : '') && ok;
        ok = setError(form, 'email', EMAIL.test(f.email) ? '' : 'Enter an email address, like name@company.example.') && ok;
        ok = setError(form, 'phone', US_PHONE.test(f.phone.replace(/[\s().-]/g, '')) ? '' : 'Enter a 10-digit US phone number.') && ok;
      }
      return ok;
    }

    function go(n, focus) {
      step = n;
      steps.forEach((s) => { s.hidden = +s.getAttribute('data-step') !== n; });
      tabs.forEach((t) => {
        const i = +t.getAttribute('data-step-tab');
        if (i === n) t.setAttribute('aria-current', 'step'); else t.removeAttribute('aria-current');
        if (i < n) t.setAttribute('data-done', ''); else t.removeAttribute('data-done');
      });
      fillAll('[data-step-count]', 'Step ' + n + ' of ' + STEPS);
      if (focus) {
        const h = $('[data-step="' + n + '"] [data-step-title]', form);
        if (h) { h.focus({ preventScroll: true }); form.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); }
      }
    }

    $$('[data-next]', form).forEach((b) => b.addEventListener('click', () => {
      if (!validate(step)) { focusFirstError(form); return; }
      go(Math.min(STEPS, step + 1), true);
      saveDraft();
    }));
    $$('[data-back]', form).forEach((b) => b.addEventListener('click', () => { go(Math.max(1, step - 1), true); saveDraft(); }));

    // URL presets: ?slot=2026-12-15T10:30 (an open time), ?stage=retired.
    const slotParam = params.get('slot');
    const stageParam = params.get('stage');
    function presets() {
      if (slotParam && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(slotParam) && offered(slotParam)) pickDay(slotDate(slotParam), slotParam);
      else pickDay(null, '');
      if (hasOwn(LIFE_STAGES, stageParam)) $$('input[name="stage"]', form).forEach((r) => { r.checked = r.value === stageParam; });
    }
    presets();

    // A saved draft: offer to pick it up again.
    const banner = $('[data-draft-banner]');
    let draft = readDraft();
    if (draft && banner) {
      const p = partsAt(draft.at);
      const dayKey = keyOf(p.y, p.m, p.d);
      fillAll('[data-draft-when]', (dayKey === today.key ? 'today' : 'on ' + longDate(dayKey)) + ' at ' + clock(p.h * 60 + p.min), banner);
      $$('[data-draft-stale]', banner).forEach((el) => { el.hidden = !draft.stale; });
      banner.hidden = false;
    }
    let saveTimer = 0;
    function closeBanner() { if (banner) banner.hidden = true; draft = null; }
    if (banner) {
      $('[data-draft-restore]', banner).addEventListener('click', () => {
        if (!draft) return;
        fill(draft.f);
        const st = draft.stale ? 1 : draft.step;
        closeBanner();
        summary();
        go(st, true);
        saveDraft();
      });
      $('[data-draft-discard]', banner).addEventListener('click', () => {
        window.clearTimeout(saveTimer);
        store.remove(STORE_DRAFT);
        closeBanner();
        if (statusEl) statusEl.hidden = true;
        const first = $('input[name="day"]:not(:disabled)', form);
        if (first) first.focus();
      });
    }

    function changed(e) {
      const t = e && e.target;
      if (t && t.name === 'day') { pickDay(t.value, ''); setError(form, 'day', ''); }
      if (t && t.name && t.getAttribute('aria-invalid') === 'true') setError(form, t.name, '');
      if (t && (t.name === 'slot' || t.name === 'format' || t.name === 'stage' || t.name === 'topics')) setError(form, t.name, '');
      summary();
      // Typing into a fresh form starts a new draft instead of the old one.
      if (draft) closeBanner();
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(saveDraft, 300);
    }
    form.addEventListener('input', changed);
    form.addEventListener('change', (e) => { if (e.target.name !== 'day') changed(e); });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (step !== STEPS) { $('[data-step="' + step + '"] [data-next]', form).click(); return; }
      for (let n = 1; n <= STEPS; n++) {
        if (!validate(n)) { go(n, false); focusFirstError(form); return; }
      }
      /* To receive bookings, send the form to your scheduling tool, form service or back end here and show the
         confirmation only when it answers OK. For example, with Formspree:
           fetch('https://formspree.io/f/your-id', { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
             .then((r) => { if (r.ok) showSuccess(); else showError(); });
         Until then, the confirmation below is shown straight away. */
      const f = fields();
      const who = teamById(LIFE_STAGES[f.stage].advisor);
      const ref = reference('IC-');
      const done = $('[data-book-success]');
      fillAll('[data-book-ref]', ref, done);
      fillAll('[data-book-name]', firstName(f.name), done);
      fillAll('[data-book-when]', slotLabel(f.slot) + ' Eastern', done);
      fillAll('[data-book-with]', who.name + (who.creds ? ', ' + who.creds : ''), done);
      fillAll('[data-book-format]', CALL_FORMATS[f.format], done);
      const confirmBy = nextBusinessDay(today.key);
      const how = f.format === 'video' ? 'a video link' : f.format === 'phone' ? 'the number ' + who.name.split(' ')[0] + ' will call' : 'directions and parking for our Walton Way office';
      const next = [
        [BUSINESS.scheduler + ' confirms by ' + longDate(confirmBy), 'You’ll get the time, ' + how + ' and a short note on what to have handy.'],
        ['Nothing to prepare', 'If it helps, jot down the two or three questions on your mind. No statements needed for a first call.'],
        ['Your call with ' + who.name.split(' ')[0], slotLabel(f.slot) + '. Thirty minutes, free, and no sales pitch. If we aren’t the right fit, we’ll say so and suggest where to look.']
      ];
      $('[data-book-next]', done).innerHTML = next.map((n, i) => '<li class="grid grid-cols-[2rem_1fr] gap-3"><span class="grid size-8 place-items-center rounded-full border border-brass font-display text-brass-ink" aria-hidden="true">' + (i + 1) + '</span><span><span class="block font-display text-xl">' + esc(n[0]) + '</span><span class="block text-muted">' + esc(n[1]) + '</span></span></li>').join('');
      // A save still waiting from the last keystroke would bring the booked call back as a draft.
      window.clearTimeout(saveTimer);
      store.remove(STORE_DRAFT);
      form.hidden = true;
      if (banner) banner.hidden = true;
      $$('[data-book-hide-on-done]').forEach((el) => { el.hidden = true; });
      done.hidden = false;
      const h = $('[data-book-success-title]', done);
      if (h) { h.focus({ preventScroll: true }); done.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); }
    });

    summary(); go(1, false);
    // The browser can bring back choices the script never made; start from the markup and the URL presets, as on a fresh load.
    afterRestore(() => { form.reset(); presets(); summary(); });
  })();

  /* ------------------------------------------------------------------
   * 14. Contact form — [data-contact]
   * ------------------------------------------------------------------ */
  (function () {
    const form = $('[data-contact]');
    if (!form) return;
    const val = (name) => String(form.elements[name].value || '').trim();
    form.addEventListener('input', (e) => { if (e.target.name && e.target.getAttribute('aria-invalid') === 'true') setError(form, e.target.name, ''); });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let ok = true;
      ok = setError(form, 'name', val('name').length < 2 ? 'Enter your name.' : '') && ok;
      ok = setError(form, 'email', EMAIL.test(val('email')) ? '' : 'Enter an email address, like name@company.example.') && ok;
      const phone = val('phone').replace(/[\s().-]/g, '');
      ok = setError(form, 'phone', !phone || US_PHONE.test(phone) ? '' : 'Enter a 10-digit US phone number, or leave it blank.') && ok;
      ok = setError(form, 'subject', val('subject') ? '' : 'Choose what this is about.') && ok;
      ok = setError(form, 'message', val('message').length < 10 ? 'Write a sentence or two so we can help.' : '') && ok;
      if (!ok) { focusFirstError(form); return; }
      /* Connect a form service or back end here and show the confirmation only when it answers OK, e.g.
           fetch('https://formspree.io/f/your-id', { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
         Until then, the confirmation below is shown straight away. */
      const done = $('[data-contact-success]');
      fillAll('[data-contact-ref]', reference('LF-'), done);
      fillAll('[data-contact-name]', firstName(val('name')), done);
      fillAll('[data-contact-by]', longDate(nextBusinessDay(today.key)), done);
      form.hidden = true;
      done.hidden = false;
      const h = $('[data-contact-success-title]', done);
      if (h) h.focus();
    });
  })();

  $$('[data-year]').forEach((el) => { el.textContent = today.key.slice(0, 4); });
})();

/* ---------- Back to top ----------
   A button that fades in after you scroll about one screen down. It returns to
   the top (instantly if the visitor prefers reduced motion) and moves keyboard
   focus to the main content. It lifts itself above toasts so they never overlap, and
   steps aside while an in-page "Back to top" link (e.g. in a footer) is on screen.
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
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg>';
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
