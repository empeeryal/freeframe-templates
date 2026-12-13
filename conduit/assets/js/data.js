/* Conduit — content and settings
 * Everything the pages draw from lives here, in window.CONDUIT. Edit the lists to make the site yours;
 * assets/js/main.js reads them and builds the canvas, directory, gallery, estimator, status and booking.
 * See DOCS.md, "Content", for the shape of each list.
 */
window.CONDUIT = (function () {
  'use strict';

  var COMPANY = {
    product: 'Conduit',
    name: 'Switchyard Labs',
    street: '33 N Central Ave, Suite 210',
    city: 'Medford',
    state: 'OR',
    zip: '97501',
    timeZone: 'America/Los_Angeles', // every time on the site is Pacific
    zoneLabel: 'Pacific',
    zoneShort: 'PT',
    phone: '(541) 555-0190',
    salesPhone: '(541) 555-0191',
    supportPhone: '(541) 555-0192',
    securityPhone: '(541) 555-0193',
    email: 'hello@conduit.example',
    salesEmail: 'sales@conduit.example',
    securityEmail: 'security@conduit.example',
    careersEmail: 'careers@conduit.example',
    // Office hours, Pacific time. 0 = Sunday.
    hours: { days: [1, 2, 3, 4, 5], open: '08:00', close: '17:00' }
  };

  // Model tiers used by agent steps, with the price per 1,000 tokens the canvas uses for its cost line.
  var MODELS = {
    fast: { label: 'Fast model', per1k: 0.002 },
    deep: { label: 'Deep model', per1k: 0.012 }
  };

  /* Home canvas: three scripted runs. Each workflow has eight steps; step 6 (index 5) is the human approval.
   * ms = compute time of the step, tokens = model tokens (agent steps only), out = what the log prints.
   * reject = the step that runs instead of steps 7 and 8 when the visitor rejects. */
  var WORKFLOWS = {
    support: {
      name: 'Triage support emails',
      blurb: 'Reads each new support email, finds the customer, checks the payment record and drafts the reply. Refunds over $25 wait for a person.',
      version: 'v12',
      steps: [
        { kind: 'trigger', title: 'Email received', app: 'mail', ms: 38, out: 'from=ezio@cindermoss.example  subject="Charged twice for my last order"' },
        { kind: 'agent', title: 'Classify intent', model: 'fast', tokens: 412, ms: 820, out: 'intent=billing.duplicate_charge  confidence=0.94' },
        { kind: 'tool', title: 'Find customer', app: 'crm', ms: 240, out: 'account="Cindermoss Coffee"  plan=Wholesale  customer since 2023' },
        { kind: 'tool', title: 'Check payments', app: 'payments', ms: 310, out: '2 charges of $48.20 on one order  duplicate=1' },
        { kind: 'agent', title: 'Draft reply', model: 'deep', tokens: 1186, ms: 2140, out: 'draft=112 words  proposes refund $48.20' },
        { kind: 'approval', title: 'Approve refund', rule: 'Refunds over $25 need a person', ms: 0 },
        { kind: 'tool', title: 'Issue refund', app: 'payments', ms: 460, out: 'refund #4821  $48.20 back to the card ending 4417' },
        { kind: 'tool', title: 'Reply and close', app: 'helpdesk', ms: 280, out: 'reply sent  ticket #3170 closed  tag=billing' }
      ],
      approval: {
        ask: 'Refund $48.20 to Cindermoss Coffee?',
        preview: 'Hi Ezio, you’re right: your card was charged twice for the same order. I’ve refunded the extra $48.20, and it should be back on your card within 5 to 10 business days.',
        approve: 'Approve refund',
        reject: 'Send to billing team'
      },
      reject: { kind: 'tool', title: 'Hand to billing team', app: 'helpdesk', ms: 190, out: 'ticket #3170 assigned to Billing  draft kept as an internal note' },
      done: { approve: 'Refunded and answered in under five seconds of compute.', reject: 'Handed to the billing team with the draft attached.' }
    },
    leads: {
      name: 'Qualify inbound leads',
      blurb: 'Enriches every Contact sales form, scores the fit, and drafts a first email for the rep to approve before it goes out.',
      version: 'v7',
      steps: [
        { kind: 'trigger', title: 'Form submitted', app: 'forms', ms: 52, out: 'form=contact-sales  name="Iolanthe Mackey"  company="Ironleaf Builders"' },
        { kind: 'tool', title: 'Enrich company', app: 'companydata', ms: 380, out: 'employees=85  industry=construction  region=Pacific Northwest' },
        { kind: 'agent', title: 'Score fit', model: 'fast', tokens: 640, ms: 1060, out: 'fit=82/100  team size, 3 tools to replace, budget named' },
        { kind: 'branch', title: 'Score 70 or more?', ms: 4, out: '82 >= 70  route=sales' },
        { kind: 'agent', title: 'Write first email', model: 'deep', tokens: 930, ms: 1780, out: 'draft=96 words  offers two call times' },
        { kind: 'approval', title: 'Rep reviews email', rule: 'First emails to new leads get a rep’s OK', ms: 0 },
        { kind: 'tool', title: 'Create deal', app: 'crm', ms: 290, out: 'deal="Ironleaf Builders"  stage=Qualified  value=$2,988/yr' },
        { kind: 'tool', title: 'Send email', app: 'mail', ms: 210, out: 'sent from the rep’s mailbox  thread #8812' }
      ],
      approval: {
        ask: 'Send this first email to Iolanthe Mackey?',
        preview: 'Hi Iolanthe, thanks for reaching out about replacing your three scheduling tools. Crews your size usually start with one workflow for job intake. Would Tuesday or Thursday morning suit a 20-minute call?',
        approve: 'Approve and send',
        reject: 'Move to nurture'
      },
      reject: { kind: 'tool', title: 'Add to nurture list', app: 'crm', ms: 160, out: 'added to "Nurture: construction"  no email sent' },
      done: { approve: 'Qualified, logged in the CRM and emailed.', reject: 'Kept warm on the nurture list; nothing was sent.' }
    },
    invoices: {
      name: 'Reconcile invoices',
      blurb: 'Every weekday morning, reads new bills, matches them to purchase orders and explains the ones that don’t match before anything is posted.',
      version: 'v21',
      steps: [
        { kind: 'trigger', title: 'Weekdays at 6:00 a.m.', app: 'schedule', ms: 12, out: 'cron="0 6 * * 1-5"  tz=America/Los_Angeles' },
        { kind: 'tool', title: 'Fetch new bills', app: 'accounting', ms: 640, out: '14 new bills  total=$23,906.18' },
        { kind: 'agent', title: 'Read line items', model: 'deep', tokens: 3420, ms: 3880, out: '14 PDFs  61 line items extracted' },
        { kind: 'tool', title: 'Match purchase orders', app: 'spreadsheet', ms: 520, out: '12 matched  2 exceptions' },
        { kind: 'agent', title: 'Explain exceptions', model: 'fast', tokens: 1050, ms: 1240, out: 'Mossgate Supply: freight $84.50 not on PO  Pellston Paper: 40 cases billed, 36 ordered ($1,200.00)' },
        { kind: 'approval', title: 'Controller approves', rule: 'Exceptions over $500 need the controller', ms: 0 },
        { kind: 'tool', title: 'Post to ledger', app: 'accounting', ms: 710, out: '14 bills posted  batch AP-2291' },
        { kind: 'tool', title: 'Post summary', app: 'chat', ms: 180, out: 'summary posted to #finance-ops' }
      ],
      approval: {
        ask: 'Approve 2 exceptions totaling $1,284.50?',
        preview: 'Mossgate Supply added $84.50 freight that isn’t on the purchase order. Pellston Paper billed 40 cases against an order for 36, $1,200.00 more. Both match their delivery receipts.',
        approve: 'Approve both',
        reject: 'Hold for AP'
      },
      reject: { kind: 'tool', title: 'Hold and notify AP', app: 'chat', ms: 200, out: '12 bills posted, 2 held  AP team notified in #finance-ops' },
      done: { approve: 'All 14 bills posted with the exceptions explained.', reject: '12 bills posted; the 2 exceptions wait for AP.' }
    }
  };
  var WORKFLOW_ORDER = ['support', 'leads', 'invoices'];

  /* Integrations directory. icon = SVG markup inside a 32 x 32 box, drawn with currentColor.
   * triggers and actions are what Conduit can listen for and do. builtIn = part of Conduit, no account needed. */
  var CATEGORIES = {
    comms: 'Communication',
    sales: 'Sales & CRM',
    support: 'Support',
    finance: 'Finance',
    data: 'Data & files',
    work: 'Productivity',
    dev: 'Developer',
    ai: 'AI & models'
  };
  var INTEGRATIONS = [
    { id: 'mail', name: 'Mail', cat: 'comms', desc: 'Any IMAP and SMTP mailbox, or a shared inbox. Read, label, draft and send.', triggers: ['Email received', 'Email labeled'], actions: ['Send email', 'Draft reply', 'Add label', 'Move to folder'],
      icon: '<rect x="4" y="8" width="24" height="17" rx="2"/><path d="M5 10l11 8 11-8"/>' },
    { id: 'chat', name: 'Team chat', cat: 'comms', desc: 'Post updates, ask for approvals with buttons, and start runs from a message.', triggers: ['Message posted', 'Slash command', 'Button pressed'], actions: ['Post message', 'Ask for approval', 'Reply in thread'],
      icon: '<path d="M5 7h22v14H14l-6 5v-5H5z"/><path d="M10 13h12M10 17h7"/>' },
    { id: 'sms', name: 'SMS', cat: 'comms', desc: 'Send and receive text messages on a number you own, with opt-out handling built in.', triggers: ['Text received'], actions: ['Send text', 'Mark opted out'],
      icon: '<rect x="9" y="4" width="14" height="24" rx="2.5"/><path d="M14 24h4M12 10h8M12 14h6"/>' },
    { id: 'meetings', name: 'Video meetings', cat: 'comms', desc: 'Get the transcript when a call ends, then summarize it or pull out the action items.', triggers: ['Meeting ended', 'Transcript ready'], actions: ['Schedule meeting', 'Fetch transcript'],
      icon: '<rect x="4" y="9" width="17" height="14" rx="2"/><path d="M21 14l7-4v12l-7-4z"/>' },
    { id: 'crm', name: 'CRM', cat: 'sales', desc: 'Contacts, companies and deals in the CRM your team already uses.', triggers: ['Deal stage changed', 'Contact created'], actions: ['Find contact', 'Create deal', 'Update deal', 'Log activity'],
      icon: '<circle cx="12" cy="12" r="4"/><path d="M5 25c0-4 3-7 7-7s7 3 7 7"/><path d="M20 9h8M20 14h8M22 19h6"/>' },
    { id: 'forms', name: 'Web forms', cat: 'sales', desc: 'Start a run from any form on your site with a signed webhook, no plugin needed.', triggers: ['Form submitted'], actions: ['Mark as spam'],
      icon: '<rect x="6" y="4" width="20" height="24" rx="2"/><path d="M10 10h12M10 15h12M10 20h6"/><path d="M18 21l2 2 4-4"/>' },
    { id: 'companydata', name: 'Company data', cat: 'sales', desc: 'Look up a company’s size, industry and region from a domain or an email address.', triggers: [], actions: ['Enrich company', 'Enrich person'],
      icon: '<path d="M5 27V11l8-5v21M13 27V9l14 5v13"/><path d="M3 27h26M17 17h2M22 17h2M17 22h2M22 22h2"/>' },
    { id: 'esign', name: 'E-signature', cat: 'sales', desc: 'Send agreements for signature and continue the run once everyone has signed.', triggers: ['Envelope signed', 'Envelope declined'], actions: ['Send for signature', 'Download signed copy'],
      icon: '<path d="M7 4h13l6 6v18H7z"/><path d="M20 4v6h6"/><path d="M10 22c2-4 3 2 5-1s2 2 4 0 2 1 4 0"/>' },
    { id: 'helpdesk', name: 'Helpdesk', cat: 'support', desc: 'Tickets, tags and macros. Agents can draft, tag and route; people stay in charge of sending.', triggers: ['Ticket created', 'Ticket updated', 'Customer replied'], actions: ['Reply', 'Add note', 'Assign', 'Close ticket'],
      icon: '<path d="M6 17v-3a10 10 0 0 1 20 0v3"/><rect x="4" y="17" width="5" height="8" rx="1.5"/><rect x="23" y="17" width="5" height="8" rx="1.5"/><path d="M26 25c0 2-3 3-7 3"/>' },
    { id: 'livechat', name: 'Live chat widget', cat: 'support', desc: 'Answer website chats with an agent that hands over to a person when it should.', triggers: ['Chat started', 'Visitor asked for a person'], actions: ['Send chat message', 'Hand over to a person'],
      icon: '<circle cx="16" cy="15" r="10"/><path d="M9 25l-3 3M12 13h.01M16 13h.01M20 13h.01" stroke-width="2.6"/>' },
    { id: 'kb', name: 'Knowledge base', cat: 'support', desc: 'Search your help articles so replies quote the policy, not a guess.', triggers: ['Article published'], actions: ['Search articles', 'Draft article'],
      icon: '<path d="M4 7c4-2 8-2 12 1v18c-4-3-8-3-12-1z"/><path d="M28 7c-4-2-8-2-12 1v18c4-3 8-3 12-1z"/>' },
    { id: 'surveys', name: 'Surveys', cat: 'support', desc: 'Read survey answers as they arrive and follow up on low scores the same day.', triggers: ['Response received'], actions: ['Send survey'],
      icon: '<path d="M6 26V16M12 26V10M18 26V13M24 26V6"/><path d="M3 26h26"/>' },
    { id: 'payments', name: 'Payments', cat: 'finance', desc: 'Charges, refunds and disputes from your payment processor. Refunds can require approval.', triggers: ['Payment failed', 'Dispute opened'], actions: ['Find charge', 'Issue refund', 'Create payment link'],
      icon: '<rect x="3" y="8" width="26" height="17" rx="2.5"/><path d="M3 13h26M7 20h6"/>' },
    { id: 'accounting', name: 'Accounting ledger', cat: 'finance', desc: 'Bills, invoices and journal entries in your accounting system, posted in batches.', triggers: ['Bill created', 'Invoice overdue'], actions: ['Fetch bills', 'Post bill', 'Create journal entry'],
      icon: '<rect x="6" y="4" width="20" height="24" rx="2"/><path d="M10 10h12M10 15h12M10 20h12M16 10v14"/>' },
    { id: 'invoicing', name: 'Invoicing', cat: 'finance', desc: 'Create and send invoices, and chase the overdue ones politely.', triggers: ['Invoice paid'], actions: ['Create invoice', 'Send reminder'],
      icon: '<path d="M8 4h16v24l-4-2-4 2-4-2-4 2z"/><path d="M12 10h8M12 14h8M12 19h5"/>' },
    { id: 'expenses', name: 'Expense cards', cat: 'finance', desc: 'Card transactions and receipts, ready for policy checks before month end.', triggers: ['Transaction posted', 'Receipt missing'], actions: ['Request receipt', 'Flag transaction'],
      icon: '<rect x="3" y="10" width="22" height="14" rx="2"/><path d="M8 7h21v14"/><circle cx="14" cy="17" r="3"/>' },
    { id: 'spreadsheet', name: 'Spreadsheet', cat: 'data', desc: 'Read and write rows in shared spreadsheets, or start a run when a row is added.', triggers: ['Row added', 'Row updated'], actions: ['Find rows', 'Add row', 'Update row'],
      icon: '<rect x="4" y="5" width="24" height="22" rx="2"/><path d="M4 12h24M4 19h24M12 5v22M20 5v22"/>' },
    { id: 'sql', name: 'SQL database', cat: 'data', desc: 'Run read-only queries by default; writes need an explicit grant per workflow.', triggers: ['Query result changed'], actions: ['Run query', 'Insert row'],
      icon: '<ellipse cx="16" cy="8" rx="10" ry="3.5"/><path d="M6 8v16c0 2 4.5 3.5 10 3.5S26 26 26 24V8M6 16c0 2 4.5 3.5 10 3.5S26 18 26 16"/>' },
    { id: 'warehouse', name: 'Data warehouse', cat: 'data', desc: 'Pull metrics into a run, or land a workflow’s results in a table for reporting.', triggers: [], actions: ['Run query', 'Load rows'],
      icon: '<path d="M3 14L16 6l13 8v13H3z"/><path d="M8 27v-8h16v8M8 23h16"/>' },
    { id: 'files', name: 'File storage', cat: 'data', desc: 'Watch a folder, read documents, and save what a run produces next to the original.', triggers: ['File added'], actions: ['Read file', 'Save file', 'Share link'],
      icon: '<path d="M3 9h10l3 3h13v14H3z"/><path d="M3 13h26"/>' },
    { id: 'pdf', name: 'PDF and OCR', cat: 'data', desc: 'Turns scans, receipts and PDFs into text and tables an agent step can read.', triggers: [], actions: ['Extract text', 'Extract tables'],
      icon: '<path d="M7 4h13l6 6v18H7z"/><path d="M20 4v6h6"/><path d="M11 16h3a2 2 0 0 1 0 4h-3v-4zm0 4v3M18 16v7M18 16h3M18 19h2"/>' },
    { id: 'calendar', name: 'Calendar', cat: 'work', desc: 'Find free time, book meetings and react when an event is created or moved.', triggers: ['Event created', 'Event starting soon'], actions: ['Find free time', 'Create event'],
      icon: '<rect x="4" y="6" width="24" height="22" rx="2"/><path d="M4 12h24M10 3v6M22 3v6"/><path d="M9 17h3M15 17h3M21 17h3M9 22h3M15 22h3"/>' },
    { id: 'docs', name: 'Docs', cat: 'work', desc: 'Create documents from a run, or read a policy doc so the agent follows it.', triggers: ['Doc updated'], actions: ['Create doc', 'Append to doc', 'Read doc'],
      icon: '<path d="M7 4h13l6 6v18H7z"/><path d="M20 4v6h6M11 15h10M11 19h10M11 23h6"/>' },
    { id: 'tasks', name: 'Task board', cat: 'work', desc: 'Turn decisions into tasks with owners and due dates, and close them when work is done.', triggers: ['Task completed', 'Task overdue'], actions: ['Create task', 'Assign task', 'Comment'],
      icon: '<rect x="4" y="5" width="7" height="22" rx="1.5"/><rect x="13" y="5" width="7" height="15" rx="1.5"/><rect x="22" y="5" width="7" height="10" rx="1.5"/>' },
    { id: 'schedule', name: 'Schedule', cat: 'work', builtIn: true, desc: 'Run on a timetable in any time zone: every weekday at 6:00 a.m., the first Monday of the month.', triggers: ['On a schedule'], actions: ['Wait until'],
      icon: '<circle cx="16" cy="16" r="12"/><path d="M16 9v7l5 3"/>' },
    { id: 'webhooks', name: 'Webhooks', cat: 'dev', builtIn: true, desc: 'A signed URL for each workflow. Anything that can send an HTTP request can start a run.', triggers: ['Webhook received'], actions: ['Respond to webhook'],
      icon: '<circle cx="9" cy="22" r="4"/><circle cx="23" cy="22" r="4"/><circle cx="16" cy="9" r="4"/><path d="M13 12l-3 6M19 12l3 6M13 22h6"/>' },
    { id: 'http', name: 'HTTP request', cat: 'dev', builtIn: true, desc: 'Call any API on your allowlist, with secrets kept out of prompts and logs.', triggers: [], actions: ['GET', 'POST', 'PUT', 'DELETE'],
      icon: '<path d="M11 9l-7 7 7 7M21 9l7 7-7 7M18 6l-4 20"/>' },
    { id: 'repo', name: 'Code repository', cat: 'dev', desc: 'React to pull requests and releases, or open an issue from a run.', triggers: ['Pull request opened', 'Release published'], actions: ['Comment on pull request', 'Open issue'],
      icon: '<circle cx="9" cy="7" r="3"/><circle cx="9" cy="25" r="3"/><circle cx="23" cy="11" r="3"/><path d="M9 10v12M23 14c0 5-6 5-11 9"/>' },
    { id: 'issues', name: 'Issue tracker', cat: 'dev', desc: 'File bugs with steps to reproduce, and keep their status in sync with support tickets.', triggers: ['Issue created', 'Issue closed'], actions: ['Create issue', 'Update issue', 'Link ticket'],
      icon: '<circle cx="16" cy="16" r="11"/><circle cx="16" cy="16" r="3"/>' },
    { id: 'models', name: 'Model gateway', cat: 'ai', builtIn: true, desc: 'Use the models we host, or bring your own provider keys. Switch models per step without rewriting prompts.', triggers: [], actions: ['Run agent step', 'Classify', 'Extract'],
      icon: '<rect x="9" y="9" width="14" height="14" rx="2"/><path d="M13 4v5M19 4v5M13 23v5M19 23v5M4 13h5M4 19h5M23 13h5M23 19h5"/>' },
    { id: 'vector', name: 'Vector search', cat: 'ai', builtIn: true, desc: 'Index your docs and tickets so agent steps can cite the passage they used.', triggers: [], actions: ['Index documents', 'Search'],
      icon: '<circle cx="8" cy="9" r="2.5"/><circle cx="22" cy="7" r="2.5"/><circle cx="25" cy="22" r="2.5"/><circle cx="11" cy="24" r="2.5"/><circle cx="16" cy="15" r="3"/><path d="M10 10l4 3.5M20 8.5l-2.5 4.5M23 20.5l-4.5-3.5M12.5 22l2-4"/>' },
    { id: 'speech', name: 'Speech to text', cat: 'ai', builtIn: true, desc: 'Transcribe voicemails and call recordings so a run can read them.', triggers: [], actions: ['Transcribe audio'],
      icon: '<rect x="12" y="4" width="8" height="15" rx="4"/><path d="M7 15a9 9 0 0 0 18 0M16 24v4M12 28h8"/>' }
  ];

  /* Workflow gallery (templates.html). Each template's steps draw its mini graph.
   * addedDaysAgo: when it joined the gallery, counted back from today, so "New" badges stay current.
   * canvas: the home page workflow to try it on, when there is one. */
  var TEAMS = { support: 'Support', sales: 'Sales', finance: 'Finance', ops: 'Operations', eng: 'Engineering', people: 'People' };
  var TEMPLATES = [
    { id: 'triage-support', name: 'Triage support emails', team: 'support', canvas: 'support', addedDaysAgo: 214, runs: '1,940',
      summary: 'Classifies each email, finds the customer and their payments, drafts the reply, and asks a person before any refund over $25.',
      steps: [['trigger', 'Email received'], ['agent', 'Classify intent'], ['tool', 'Find customer'], ['tool', 'Check payments'], ['agent', 'Draft reply'], ['approval', 'Approve refund'], ['tool', 'Reply and close']],
      apps: ['mail', 'crm', 'payments', 'helpdesk'], avgSteps: 7.4, avgSeconds: 4.3 },
    { id: 'refund-requests', name: 'Handle refund requests', team: 'support', addedDaysAgo: 4, runs: '86',
      summary: 'Checks the order, the refund policy and the customer’s history, then refunds small amounts and routes the rest with a recommendation.',
      steps: [['trigger', 'Ticket tagged refund'], ['tool', 'Find order'], ['tool', 'Search policy'], ['branch', 'Under $25?'], ['approval', 'Lead approves'], ['tool', 'Issue refund']],
      apps: ['helpdesk', 'payments', 'kb'], avgSteps: 5.6, avgSeconds: 3.1 },
    { id: 'qualify-leads', name: 'Qualify inbound leads', team: 'sales', canvas: 'leads', addedDaysAgo: 183, runs: '1,215',
      summary: 'Enriches every Contact sales form, scores the fit against your rules and drafts a first email for the rep to approve.',
      steps: [['trigger', 'Form submitted'], ['tool', 'Enrich company'], ['agent', 'Score fit'], ['branch', 'Score 70+?'], ['agent', 'Write first email'], ['approval', 'Rep reviews'], ['tool', 'Create deal']],
      apps: ['forms', 'companydata', 'crm', 'mail'], avgSteps: 7.1, avgSeconds: 3.8 },
    { id: 'accounts-at-risk', name: 'Flag accounts at risk', team: 'sales', addedDaysAgo: 9, runs: '142',
      summary: 'Every Monday, reads usage, open tickets and survey scores per account and posts a short at-risk list with reasons to the account team.',
      steps: [['trigger', 'Mondays at 7:00 a.m.'], ['tool', 'Query usage'], ['tool', 'Open tickets'], ['agent', 'Rank risk'], ['tool', 'Post to chat']],
      apps: ['schedule', 'warehouse', 'helpdesk', 'surveys', 'chat'], avgSteps: 5, avgSeconds: 6.2 },
    { id: 'reconcile-invoices', name: 'Reconcile invoices', team: 'finance', canvas: 'invoices', addedDaysAgo: 161, runs: '688',
      summary: 'Reads new bills each weekday, matches them to purchase orders and explains the exceptions before the controller approves posting.',
      steps: [['trigger', 'Weekdays at 6:00 a.m.'], ['tool', 'Fetch new bills'], ['agent', 'Read line items'], ['tool', 'Match POs'], ['agent', 'Explain exceptions'], ['approval', 'Controller approves'], ['tool', 'Post to ledger']],
      apps: ['schedule', 'accounting', 'pdf', 'spreadsheet', 'chat'], avgSteps: 7.8, avgSeconds: 7.2 },
    { id: 'expense-reports', name: 'Check expense reports', team: 'finance', addedDaysAgo: 41, runs: '403',
      summary: 'Matches card transactions to receipts, checks them against your expense policy and asks for missing receipts by text.',
      steps: [['trigger', 'Transaction posted'], ['tool', 'Find receipt'], ['agent', 'Check policy'], ['branch', 'In policy?'], ['tool', 'Request receipt']],
      apps: ['expenses', 'pdf', 'docs', 'sms'], avgSteps: 4.6, avgSeconds: 2.4 },
    { id: 'weekly-digest', name: 'Write the weekly ops digest', team: 'ops', addedDaysAgo: 96, runs: '377',
      summary: 'Collects the week’s closed tasks, incidents and metrics and writes a one-page digest your team actually reads.',
      steps: [['trigger', 'Fridays at 3:00 p.m.'], ['tool', 'Closed tasks'], ['tool', 'Query metrics'], ['agent', 'Write digest'], ['tool', 'Create doc'], ['tool', 'Post to chat']],
      apps: ['schedule', 'tasks', 'warehouse', 'docs', 'chat'], avgSteps: 6, avgSeconds: 9.4 },
    { id: 'vendor-contracts', name: 'Review vendor contracts', team: 'ops', addedDaysAgo: 75, runs: '219',
      summary: 'Reads a new vendor agreement, compares it with your standard terms and lists what changed for a person to review.',
      steps: [['trigger', 'File added'], ['tool', 'Extract text'], ['agent', 'Compare terms'], ['approval', 'Ops lead reviews'], ['tool', 'Send for signature']],
      apps: ['files', 'pdf', 'docs', 'esign'], avgSteps: 5, avgSeconds: 11.6 },
    { id: 'meeting-tasks', name: 'Meeting notes to tasks', team: 'ops', addedDaysAgo: 138, runs: '1,052',
      summary: 'Turns each call transcript into a short summary and tasks with owners, then posts them where the team works.',
      steps: [['trigger', 'Meeting ended'], ['tool', 'Fetch transcript'], ['agent', 'Summarize'], ['agent', 'Pull out tasks'], ['tool', 'Create tasks']],
      apps: ['meetings', 'tasks', 'chat'], avgSteps: 5, avgSeconds: 5.5 },
    { id: 'incident-summary', name: 'Summarize an incident', team: 'eng', addedDaysAgo: 18, runs: '64',
      summary: 'When an incident closes, gathers the chat thread, alerts and deploys into a draft write-up with a timeline.',
      steps: [['trigger', 'Issue closed'], ['tool', 'Read chat thread'], ['tool', 'Fetch deploys'], ['agent', 'Draft timeline'], ['approval', 'On-call reviews'], ['tool', 'Create doc']],
      apps: ['issues', 'chat', 'repo', 'docs'], avgSteps: 6, avgSeconds: 8.1 },
    { id: 'bug-reports', name: 'Turn bug reports into issues', team: 'eng', addedDaysAgo: 58, runs: '590',
      summary: 'Reads support tickets that mention a bug, checks for a duplicate and files a clean issue with steps to reproduce.',
      steps: [['trigger', 'Ticket tagged bug'], ['tool', 'Search issues'], ['branch', 'Duplicate?'], ['agent', 'Write repro steps'], ['tool', 'Create issue'], ['tool', 'Link ticket']],
      apps: ['helpdesk', 'issues', 'vector'], avgSteps: 5.7, avgSeconds: 4.9 },
    { id: 'onboard-hire', name: 'Onboard a new hire', team: 'people', addedDaysAgo: 119, runs: '233',
      summary: 'From a signed offer, sets up the first-week calendar, the accounts checklist and a welcome note for the manager to send.',
      steps: [['trigger', 'Envelope signed'], ['tool', 'Create tasks'], ['tool', 'Book first week'], ['agent', 'Draft welcome'], ['approval', 'Manager sends']],
      apps: ['esign', 'tasks', 'calendar', 'mail'], avgSteps: 5, avgSeconds: 3.6 }
  ];

  /* Pricing (pricing.html). Prices are per workspace, in dollars a month. annual = the monthly price when
   * billed yearly. included = steps included each month. overage = dollars per extra 1,000 steps (null: runs
   * pause at the limit instead). */
  var PLANS = {
    starter: { name: 'Starter', monthly: 0, annual: 0, included: 2000, overage: null, seats: '2 builders', retention: 7 },
    team: { name: 'Team', monthly: 49, annual: 39, included: 25000, overage: 4, seats: '10 builders', retention: 30 },
    business: { name: 'Business', monthly: 299, annual: 249, included: 250000, overage: 2.5, seats: 'Unlimited builders', retention: 90 },
    enterprise: { name: 'Enterprise', monthly: null, annual: null, included: null, overage: null, seats: 'Unlimited builders', retention: 400 }
  };
  var PLAN_ORDER = ['starter', 'team', 'business', 'enterprise'];
  var ESTIMATOR = { runs: 4500, steps: 7, billing: 'annual', runsMin: 100, runsMax: 100000, runsStep: 100, stepsMin: 1, stepsMax: 30 };

  /* Product page: guardrail playground and eval gate. */
  var GUARD = {
    allowlist: ['helpdesk.reply', 'payments.refund', 'crm.lookup', 'companydata.enrich', 'mail.send'],
    spendCap: 0.05,
    samples: {
      reply: {
        label: 'Support reply',
        text: 'Hi Ezio, I’ve refunded $48.20 to your card. If anything else looks off, call our billing line at (541) 555-0196 or write to billing@kettlewick.example.',
        tools: ['helpdesk.reply', 'payments.refund'],
        spend: 0.0151
      },
      intake: {
        label: 'Customer intake',
        text: 'Customer wrote: my card 4000 0012 3456 7899 was charged twice. Reach me at lysander.quint@fernhollow.example or (541) 555-0197.',
        tools: ['crm.lookup', 'http.post files.unknown-host.example'],
        spend: 0.0094
      },
      research: {
        label: 'Lead research',
        text: 'Ironleaf Builders, 85 employees, construction. Main office (541) 555-0198. Asked about replacing three scheduling tools.',
        tools: ['companydata.enrich', 'web.search'],
        spend: 0.083
      }
    }
  };
  var EVALS = {
    live: 'Prompt v7 (live)',
    candidates: { v8: 'Prompt v8, same model', 'v8-fast': 'Prompt v8 on the fast model' },
    costs: { live: 0.0151, v8: 0.0156, 'v8-fast': 0.0049 },
    maxDrop: 2, // percentage points any suite may drop before the gate blocks a deploy
    suites: [
      { name: 'Intent classification', cases: 240, live: 226, v8: 231, 'v8-fast': 224 },
      { name: 'Refund policy', cases: 120, live: 109, v8: 113, 'v8-fast': 101 },
      { name: 'Tone and clarity', cases: 80, live: 71, v8: 74, 'v8-fast': 70 },
      { name: 'Personal data handling', cases: 60, live: 60, v8: 60, 'v8-fast': 60, mustPass: true },
      { name: 'Tool choice', cases: 150, live: 138, v8: 141, 'v8-fast': 129 },
      { name: 'Made-up facts', cases: 90, live: 86, v8: 88, 'v8-fast': 83 }
    ]
  };

  /* Changelog (changelog.html). Past releases keep their real dates. The newest one shows a "New" badge for
   * NEW_DAYS days after its date. */
  var NEW_DAYS = 30;
  var RELEASES = [
    { version: '3.14', date: '2026-12-08', title: 'Approve from team chat', items: [
      ['new', 'Approval steps can be answered from Team chat with Approve and Reject buttons; the person’s name and the time go in the run log.'],
      ['new', 'Reminders for approvals that have waited 30 minutes, then an escalation to a backup approver after two hours.'],
      ['improved', 'Searching run logs by customer, ticket or amount is about three times faster on large workspaces.'],
      ['fixed', 'Schedules set for 2:30 a.m. no longer skip a day when daylight saving time starts.']
    ] },
    { version: '3.13', date: '2026-11-17', title: 'Eval gates on deploy', items: [
      ['new', 'A workflow can require its eval suites to pass before a new version goes live, with a per-suite drop limit.'],
      ['improved', 'Eval results show the cases that changed between versions side by side.'],
      ['fixed', 'Branch steps with an empty value now take the “else” path instead of failing.']
    ] },
    { version: '3.12', date: '2026-10-27', title: 'Replay with edited inputs', items: [
      ['new', 'Replay any past run from any step, with the inputs edited, without sending anything to the outside world.'],
      ['improved', 'Token counts and costs are shown per step and per run in the log.']
    ] },
    { version: '3.11', date: '2026-10-06', title: 'Spend caps per workflow', items: [
      ['new', 'Set a spend cap per run and per month. A run that would go over pauses and asks a person.'],
      ['improved', 'Monthly usage emails now break steps down by workflow.'],
      ['fixed', 'The Spreadsheet trigger no longer fires twice when a row is pasted.']
    ] },
    { version: '3.10', date: '2026-09-15', title: 'Vector search as a tool', items: [
      ['new', 'Index help articles, tickets and docs; agent steps cite the passage they used.'],
      ['improved', 'Agent steps can call up to eight tools in one turn.']
    ] },
    { version: '3.9', date: '2026-08-25', title: 'Branches and retries', items: [
      ['new', 'Branch steps route a run on any value, with an “else” path drawn on the canvas.'],
      ['new', 'Per-step retry rules with backoff for flaky APIs.'],
      ['fixed', 'Long log lines wrap instead of widening the run page.']
    ] },
    { version: '3.8', date: '2026-08-04', title: 'Audit log export', items: [
      ['new', 'Export the audit log as CSV or stream it to your own storage every hour.'],
      ['improved', 'Single sign-on users are removed from the workspace within a minute of being removed upstream.']
    ] },
    { version: '3.7', date: '2026-07-14', title: 'Redaction rules', items: [
      ['new', 'Redact email addresses, phone numbers and card numbers before a model sees them, and in stored logs.'],
      ['fixed', 'The Mail trigger handles messages with more than 50 attachments.']
    ] },
    { version: '3.6', date: '2026-06-23', title: 'Signed webhooks', items: [
      ['new', 'Every webhook trigger has its own signing secret and rejects unsigned requests.'],
      ['improved', 'Webhook deliveries retry for up to 24 hours, in order.']
    ] }
  ];

  /* Status (changelog.html). Incidents are counted back from today (daysAgo), so the 90-day history and the
   * uptime figures stay current. minutes = how long the component was affected. start = Pacific time. */
  var COMPONENTS = [
    { id: 'api', name: 'API' },
    { id: 'runner', name: 'Workflow runner' },
    { id: 'triggers', name: 'Triggers and schedules' },
    { id: 'gateway', name: 'Model gateway' },
    { id: 'integrations', name: 'Integrations' },
    { id: 'webhooks', name: 'Webhook delivery' },
    { id: 'dashboard', name: 'Dashboard and run logs' }
  ];
  var STATUS_DAYS = 90;
  var INCIDENTS = [
    { daysAgo: 6, component: 'gateway', minutes: 23, severity: 'minor', start: '10:42', title: 'Slow agent steps on the deep model', note: 'A model provider answered slowly. Steps waited and retried; every run finished and none were lost.' },
    { daysAgo: 19, component: 'webhooks', minutes: 41, severity: 'minor', start: '03:15', title: 'Delayed webhook delivery', note: 'A queue worker stalled. Deliveries caught up in order within 41 minutes.' },
    { daysAgo: 33, component: 'runner', minutes: 12, severity: 'major', start: '14:06', title: 'Runs failed to start', note: 'A configuration change stopped new runs from starting. We rolled it back in 12 minutes and retried the 318 runs that were waiting.' },
    { daysAgo: 52, component: 'dashboard', minutes: 64, severity: 'minor', start: '09:20', title: 'Run logs loading slowly', note: 'A slow search index made large run logs take up to 30 seconds to open. Runs themselves were not affected.' },
    { daysAgo: 71, component: 'integrations', minutes: 37, severity: 'minor', start: '07:55', title: 'Mail trigger delays', note: 'New emails started runs up to 37 minutes late while a mail connection pool was rebuilt.' },
    { daysAgo: 84, component: 'api', minutes: 8, severity: 'major', start: '22:31', title: 'API errors during a database failover', note: 'Requests failed for 8 minutes during a planned failover that took longer than expected.' }
  ];

  /* Book a demo (demo.html). Slots are Pacific times on the next DAYS business days (weekdays that aren't US
   * federal holidays); the visitor also sees each one in their own time zone. */
  var DEMO = { DAYS: 5, SLOT_TIMES: ['09:00', '10:30', '13:00', '14:30', '16:00'], LENGTH_MIN: 30 };
  var TEAM_SIZES = { s1: '1–10 people', s2: '11–50 people', s3: '51–250 people', s4: '251 or more' };
  var USE_CASES = { support: 'Support', sales: 'Sales', finance: 'Finance', ops: 'Operations', eng: 'Engineering', people: 'People' };

  /* Security (security.html): how long each plan keeps data, in days. */
  var RETENTION = {
    starter: { logs: 7, io: 7, audit: 30 },
    team: { logs: 30, io: 30, audit: 365 },
    business: { logs: 90, io: 30, audit: 400 },
    enterprise: { logs: null, io: null, audit: 2555, min: 1, max: 400, preset: 180 }
  };

  /* Company (company.html). look = portrait settings: skin, hair color, hair style, top color. */
  var TEAM = [
    { name: 'Yevgenia Quaid', role: 'CEO and co-founder', bio: 'Ran support operations for a regional insurer for nine years and wrote her first automation to stop copying claims between three screens.', look: { skin: '#e8c3a0', hair: '#2c1d14', style: 'bun', top: '#ec9a62' } },
    { name: 'Emrys Vantassel', role: 'CTO and co-founder', bio: 'Built job schedulers for a payments company. Insists every run can be replayed, step by step, with the exact inputs it saw.', look: { skin: '#c99a76', hair: '#6b4a2b', style: 'short', top: '#82c9ff' } },
    { name: 'Faustina Kilbride', role: 'Head of agent runtime', bio: 'Leads the team behind agent steps, tool calls and evals. Previously worked on search ranking.', look: { skin: '#f0d2b8', hair: '#b4532a', style: 'long', top: '#c8ec5a' } },
    { name: 'Kanoa Ravel', role: 'Design lead', bio: 'Drew the canvas. Thinks a workflow should read like a wiring diagram you could explain to a new hire in a minute.', look: { skin: '#a8754f', hair: '#17110d', style: 'curly', top: '#ffa3c2' } },
    { name: 'Vesna Duquesne', role: 'Security and compliance', bio: 'Owns our controls, audits and the security questionnaire you send us. Answers security@ herself.', look: { skin: '#f1d6c0', hair: '#d9b46a', style: 'bob', top: '#f2cd5e' } },
    { name: 'Oluwaseun Brennholt', role: 'Integrations engineer', bio: 'Has connected Conduit to more accounting systems than he can name, and maintains the retry rules for each.', look: { skin: '#6e4a33', hair: '#120d0a', style: 'fade', top: '#ec9a62' } },
    { name: 'Marisa Whitlow', role: 'Customer engineering', bio: 'Helps new customers ship their first workflow in the first week. Runs the Thursday office hours.', look: { skin: '#d9a982', hair: '#3a2418', style: 'long', top: '#82c9ff' } },
    { name: 'Cosimo Hatfield', role: 'Developer relations', bio: 'Writes the docs, the API examples and the changelog. Former high school physics teacher in Grants Pass.', look: { skin: '#edc9a8', hair: '#8a6a4a', style: 'short', top: '#c8ec5a' } }
  ];
  var ROLES = [
    { title: 'Senior engineer, workflow runner', team: 'Engineering', where: 'Medford, OR or remote (US)', pay: '$168,000–$196,000' },
    { title: 'Integrations engineer', team: 'Engineering', where: 'Remote (US, Pacific or Mountain time)', pay: '$142,000–$165,000' },
    { title: 'Customer engineer', team: 'Customer engineering', where: 'Medford, OR', pay: '$118,000–$138,000' },
    { title: 'Product designer, run logs', team: 'Design', where: 'Remote (US)', pay: '$135,000–$158,000' }
  ];

  return {
    COMPANY: COMPANY, MODELS: MODELS, WORKFLOWS: WORKFLOWS, WORKFLOW_ORDER: WORKFLOW_ORDER,
    CATEGORIES: CATEGORIES, INTEGRATIONS: INTEGRATIONS, TEAMS: TEAMS, TEMPLATES: TEMPLATES,
    PLANS: PLANS, PLAN_ORDER: PLAN_ORDER, ESTIMATOR: ESTIMATOR, GUARD: GUARD, EVALS: EVALS,
    NEW_DAYS: NEW_DAYS, RELEASES: RELEASES, COMPONENTS: COMPONENTS, STATUS_DAYS: STATUS_DAYS, INCIDENTS: INCIDENTS,
    DEMO: DEMO, TEAM_SIZES: TEAM_SIZES, USE_CASES: USE_CASES, RETENTION: RETENTION, TEAM: TEAM, ROLES: ROLES
  };
})();
