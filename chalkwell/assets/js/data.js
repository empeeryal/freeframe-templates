/* Chalkwell — content and settings read by main.js.
 * Everything interactive on the site is driven by this one object, window.CHALKWELL. Edit the values here;
 * main.js validates what it reads. See DOCS.md ("Content") for what each constant does.
 */
window.CHALKWELL = (function () {
  'use strict';

  /* ---------------------------------------------------------------
   * Company
   * --------------------------------------------------------------- */
  var COMPANY = {
    name: 'Chalkwell',
    timeZone: 'America/New_York', // every date and time on the site is worked out in Eastern time
    phone: '(802) 555-0138',
    email: 'hello@chalkwell.example',
    // Teacher support hours for the "open now" note (24-hour clock, Eastern). Closed weekends and US federal holidays.
    supportHours: { open: '09:00', close: '17:30' }
  };

  // Extra closed days on top of weekends and US federal holidays, as 'YYYY-MM-DD' (e.g. a team retreat).
  var CLOSED_DAYS = [];

  // Free trial of a paid plan, in days from today.
  var TRIAL_DAYS = 14;

  /* ---------------------------------------------------------------
   * Course covers: one drawing per course, inner SVG for a 200×130 box (the card supplies the background color).
   * --------------------------------------------------------------- */
  var ART = {
    wheel: '<ellipse cx="100" cy="106" rx="62" ry="11" fill="#3d4a57"/><ellipse cx="100" cy="100" rx="56" ry="9" fill="#5f6f58"/><path d="M78 98c-4-10-6-22 0-34 4-8 6-12 4-18h36c-2 6 0 10 4 18 6 12 4 24 0 34z" fill="#c47a59"/><ellipse cx="100" cy="46" rx="18" ry="4" fill="#a8603f"/><path d="M85 60c8 2 22 2 30 0M83 74c10 2 24 2 34 0M85 87c9 2 21 2 30 0" fill="none" stroke="#a8603f" stroke-width="1.5"/><path d="M30 98c-7-8-7-19 2-27M170 98c7-8 7-19-2-27" fill="none" stroke="#7a2948" stroke-width="2" stroke-linecap="round"/>',
    bindery: '<rect x="50" y="80" width="100" height="16" fill="#7a2948"/><rect x="56" y="64" width="90" height="16" fill="#5f6f58"/><rect x="46" y="48" width="104" height="16" fill="#d1a253"/><path d="M58 48v16M74 48v16M90 48v16M106 48v16M122 48v16M138 48v16" stroke="#1b1a17" stroke-width="1.3" stroke-dasharray="3 2.5"/><path d="M150 84h-4M146 68h-4M150 52h-4" stroke="#fbf9f4" stroke-width="1"/><rect x="40" y="96" width="120" height="4" fill="#1b1a17"/><path d="M152 32 180 18" stroke="#3d4a57" stroke-width="2.2" stroke-linecap="round"/><circle cx="177.5" cy="19.3" r="1.2" fill="#e8e1d3"/><path d="M152 32c-20 6-34-10-56-4s-30 20-46 16" fill="none" stroke="#7a2948" stroke-width="1.6"/>',
    kitchen: '<rect x="18" y="100" width="164" height="6" fill="#3d4a57"/><path d="M50 78h24v14a8 8 0 0 1-8 8h-8a8 8 0 0 1-8-8z" fill="#c47a59"/><path d="M74 82h4a5 5 0 0 1 0 10h-4" fill="none" stroke="#c47a59" stroke-width="3"/><path d="M128 78h24v14a8 8 0 0 1-8 8h-8a8 8 0 0 1-8-8z" fill="#5f6f58"/><path d="M128 82h-4a5 5 0 0 0 0 10h4" fill="none" stroke="#5f6f58" stroke-width="3"/><path d="M58 72c-3-5 3-8 0-13M66 72c-3-5 3-8 0-13" fill="none" stroke="#a8603f" stroke-width="1.5" stroke-linecap="round"/><rect x="98" y="16" width="80" height="38" rx="19" fill="#fbf9f4" stroke="#1b1a17" stroke-width="1.2"/><path d="M118 53.4 110 66l20-12.6" fill="#fbf9f4" stroke="#1b1a17" stroke-width="1.2" stroke-linejoin="round"/><text x="138" y="41" text-anchor="middle" font-family="Ibarra Real Nova, Georgia, serif" font-size="18" font-style="italic" fill="#7a2948">¿y tú?</text><rect x="22" y="26" width="58" height="28" rx="14" fill="#7a2948"/><text x="51" y="45" text-anchor="middle" font-family="Ibarra Real Nova, Georgia, serif" font-size="16" font-style="italic" fill="#fbf9f4">hola</text>',
    ticket: '<path d="M118 50l22-8 22 8 22-8v62l-22 8-22-8-22 8z" fill="#a3b096"/><path d="M140 42v62M162 50v62" stroke="#5f6f58" stroke-width="1"/><path d="M126 102c10-14 22-6 30-22s18-14 26-26" fill="none" stroke="#1b1a17" stroke-width="1.6" stroke-dasharray="4 3"/><circle cx="182" cy="54" r="3" fill="#7a2948"/><rect x="22" y="34" width="104" height="56" rx="4" fill="#fbf9f4" stroke="#1b1a17" stroke-width="1.2"/><path d="M100 34v56" stroke="#1b1a17" stroke-width="1" stroke-dasharray="3 3"/><circle cx="60" cy="62" r="15" fill="#7a2948"/><path d="M32 82h56" stroke="#1b1a17" stroke-width="1"/><path d="M108 48h10M108 58h10M108 68h10M108 78h6" stroke="#3d4a57" stroke-width="2"/>',
    film: '<g transform="rotate(-7 100 65)"><rect x="14" y="38" width="172" height="54" fill="#1b1a17"/><path d="M18 44h164M18 86h164" stroke="#e7dccd" stroke-width="4" stroke-dasharray="5 6"/><rect x="26" y="52" width="44" height="26" fill="#d1a253"/><path d="M48 76c-4-8-2-16 0-20 2 4 4 12 0 20z" fill="#3d4a57"/><rect x="78" y="52" width="44" height="26" fill="#c47a59"/><circle cx="100" cy="65" r="7" fill="#f3d9b0"/><rect x="130" y="52" width="44" height="26" fill="#a8bccb"/><path d="M130 70c8-4 14 4 22 0s14-4 22 0" fill="none" stroke="#3d4a57" stroke-width="1.6"/></g><circle cx="40" cy="112" r="8" fill="none" stroke="#7a2948" stroke-width="2"/><circle cx="40" cy="112" r="2" fill="#7a2948"/><circle cx="160" cy="18" r="8" fill="none" stroke="#7a2948" stroke-width="2"/><circle cx="160" cy="18" r="2" fill="#7a2948"/>',
    fiddle: '<path d="M38 118 170 22" stroke="#3d4a57" stroke-width="2.4" stroke-linecap="round"/><path d="M43 120 172 26" stroke="#fbf9f4" stroke-width="1"/><rect x="96" y="12" width="8" height="36" rx="1" fill="#1b1a17"/><circle cx="100" cy="10" r="5" fill="#1b1a17"/><path d="M100 44c-15 0-22 9-20 19 1 6-5 9-5 15 0 13 11 22 25 22s25-9 25-22c0-6-6-9-5-15 2-10-5-19-20-19z" fill="#a8603f" stroke="#1b1a17" stroke-width="1.2"/><path d="M90 70c-2 4 2 8 0 12M110 70c2 4-2 8 0 12" fill="none" stroke="#1b1a17" stroke-width="1.4"/><rect x="93" y="76" width="14" height="3" fill="#ece0cc"/><path d="M98 14v80M102 14v80" stroke="#ece0cc" stroke-width=".6"/><path d="M146 66v-18l12-3v18" fill="none" stroke="#7a2948" stroke-width="1.6"/><ellipse cx="143" cy="67" rx="4" ry="3" fill="#7a2948"/><ellipse cx="155" cy="64" rx="4" ry="3" fill="#7a2948"/>',
    voice: '<path d="M18 42h164M18 52h164M18 62h164M18 72h164M18 82h164" stroke="#1b1a17" stroke-width=".8" opacity=".55"/><g fill="#7a2948"><ellipse cx="42" cy="77" rx="5.5" ry="4" transform="rotate(-20 42 77)"/><ellipse cx="66" cy="72" rx="5.5" ry="4" transform="rotate(-20 66 72)"/><ellipse cx="90" cy="62" rx="5.5" ry="4" transform="rotate(-20 90 62)"/><ellipse cx="114" cy="57" rx="5.5" ry="4" transform="rotate(-20 114 57)"/><ellipse cx="138" cy="47" rx="5.5" ry="4" transform="rotate(-20 138 47)"/><ellipse cx="162" cy="52" rx="5.5" ry="4" transform="rotate(-20 162 52)"/></g><path d="M47 76V50M71 71V45M95 61V35M119 56V30M143 46V20M167 51V25" stroke="#1b1a17" stroke-width="1.3"/><path d="M40 104c40-14 90-14 128 0" fill="none" stroke="#7a2948" stroke-width="1.8" stroke-linecap="round"/><path d="M26 30c-4 4-4 10 0 14M20 26c-7 7-7 15 0 22" fill="none" stroke="#5f6f58" stroke-width="1.6" stroke-linecap="round"/>',
    ledger: '<rect x="38" y="14" width="118" height="104" fill="#fbf9f4" stroke="#1b1a17" stroke-width="1.2"/><rect x="38" y="14" width="118" height="12" fill="#5f6f58"/><path d="M38 38h118M38 50h118M38 62h118M38 74h118M38 86h118M38 98h118M38 110h118" stroke="#a3b096" stroke-width=".7"/><path d="M66 26v92M124 26v92" stroke="#7a2948" stroke-width=".9"/><g fill="#1b1a17"><rect x="44" y="33" width="16" height="2.4"/><rect x="72" y="33" width="38" height="2.4"/><rect x="134" y="33" width="16" height="2.4"/><rect x="44" y="45" width="16" height="2.4"/><rect x="72" y="45" width="30" height="2.4"/><rect x="138" y="45" width="12" height="2.4"/><rect x="44" y="57" width="16" height="2.4"/><rect x="72" y="57" width="44" height="2.4"/><rect x="132" y="57" width="18" height="2.4"/><rect x="44" y="69" width="16" height="2.4"/><rect x="72" y="69" width="26" height="2.4"/><rect x="136" y="69" width="14" height="2.4"/></g><path d="M128 92h22" stroke="#7a2948" stroke-width="1.2"/><rect x="130" y="102" width="20" height="3" fill="#7a2948"/><g transform="rotate(32 172 70)"><rect x="168" y="34" width="9" height="58" fill="#d1a253"/><rect x="168" y="28" width="9" height="7" fill="#c47a59"/><path d="M168 92h9l-4.5 10z" fill="#f3d9b0"/><path d="M171.3 99.5h2.4l-1.2 2.5z" fill="#1b1a17"/></g>',
    grant: '<rect x="56" y="12" width="88" height="108" fill="#fbf9f4" stroke="#1b1a17" stroke-width="1.2"/><rect x="66" y="22" width="50" height="5" fill="#1b1a17"/><g fill="none" stroke="#1b1a17" stroke-width="1.1"><rect x="66" y="40" width="9" height="9"/><rect x="66" y="58" width="9" height="9"/><rect x="66" y="76" width="9" height="9"/></g><path d="M67.5 44.5l3 3 5-7M67.5 62.5l3 3 5-7" fill="none" stroke="#7a2948" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M82 45h46M82 63h40M82 81h48" stroke="#3d4a57" stroke-width="2"/><path d="M66 98h40" stroke="#a3b096" stroke-width="2"/><path d="M124 104l-6 20 10-6 6 8 4-20z" fill="#5e1f37"/><path d="M140 104l6 20-10-6-6 8-4-20z" fill="#7a2948"/><circle cx="132" cy="100" r="13" fill="#7a2948"/><circle cx="132" cy="100" r="8" fill="none" stroke="#f3d9b0" stroke-width="1.2"/>',
    nib: '<g fill="#3d4a57"><rect x="22" y="22" width="96" height="5"/><rect x="22" y="36" width="78" height="5"/><rect x="22" y="64" width="88" height="5"/><rect x="22" y="78" width="60" height="5"/><rect x="22" y="92" width="92" height="5"/><rect x="22" y="106" width="44" height="5"/></g><rect x="22" y="50" width="104" height="5" fill="#a3b096"/><path d="M18 52.5h112" stroke="#7a2948" stroke-width="2"/><path d="M110 38c6-10 14-12 20-10" fill="none" stroke="#7a2948" stroke-width="1.6" stroke-linecap="round"/><path d="M144 18l36 36-34 50-24-24z" fill="#1b1a17"/><path d="M122 80l-12 32 32-12z" fill="#d1a253"/><path d="M132 90l-20 20" stroke="#1b1a17" stroke-width="1.4"/><circle cx="134" cy="88" r="3.5" fill="#d1a253"/>',
    dye: '<path d="M14 24h124" stroke="#1b1a17" stroke-width="2" stroke-linecap="round"/><rect x="24" y="24" width="15" height="54" rx="7.5" fill="#d1a253"/><rect x="47" y="24" width="15" height="46" rx="7.5" fill="#a3b096"/><rect x="70" y="24" width="15" height="58" rx="7.5" fill="#c47a59"/><rect x="93" y="24" width="15" height="40" rx="7.5" fill="#7a2948"/><path d="M27 44h9M27 54h9M50 40h9M50 50h9M73 44h9M73 56h9M96 38h9M96 48h9" stroke="#1b1a17" stroke-width=".8" opacity=".35"/><rect x="112" y="72" width="76" height="8" rx="4" fill="#1b1a17"/><path d="M116 80h68v22a14 14 0 0 1-14 14h-40a14 14 0 0 1-14-14z" fill="#3d4a57"/><ellipse cx="150" cy="80" rx="32" ry="3" fill="#7a2948"/><path d="M134 64c4-10 10-12 16-10-2 7-8 11-16 10zM166 62c-4-10-10-12-16-10 2 7 8 11 16 10z" fill="#5f6f58"/><path d="M150 54v24" stroke="#5f6f58" stroke-width="1.5"/>',
    sketch: '<rect x="22" y="20" width="156" height="94" fill="#fbf9f4" stroke="#1b1a17" stroke-width="1.2"/><path d="M100 20v94" stroke="#1b1a17" stroke-width="1"/><circle cx="58" cy="48" r="9" fill="#d1a253"/><path d="M28 92c14-18 30-22 46-12 8 5 14 4 22-2v32H28z" fill="#a3b096"/><path d="M40 96l6-14 6 14zM54 98l5-11 5 11z" fill="#5f6f58"/><path d="M106 72c12-8 26-6 38-12s20-2 30 2v48h-68z" fill="#a8bccb"/><path d="M110 86c16-6 30 2 44-2s14-4 20-2" fill="none" stroke="#3d4a57" stroke-width="1.2"/><path d="M122 40h22M118 48h34" stroke="#c47a59" stroke-width="1.4" stroke-linecap="round" opacity=".7"/><path d="M168 124 192 98" stroke="#3d4a57" stroke-width="3" stroke-linecap="round"/><path d="M168 124l-8 4 3-8z" fill="#7a2948"/>',
    loaf: '<rect x="28" y="104" width="144" height="8" rx="4" fill="#8a5a3a"/><path d="M40 96c0-28 26-44 60-44s60 16 60 44c0 6-6 8-12 8H52c-6 0-12-2-12-8z" fill="#c47a59"/><path d="M66 70c14 6 28 6 42-2M90 62c10 10 28 14 46 10" fill="none" stroke="#f3d9b0" stroke-width="3" stroke-linecap="round"/><path d="M52 98c30 4 66 4 96 0" fill="none" stroke="#a8603f" stroke-width="1.5"/><path d="M178 116 186 26" stroke="#d1a253" stroke-width="1.6"/><g fill="#d1a253"><ellipse cx="181" cy="34" rx="3" ry="6" transform="rotate(-30 181 34)"/><ellipse cx="190" cy="36" rx="3" ry="6" transform="rotate(30 190 36)"/><ellipse cx="180" cy="46" rx="3" ry="6" transform="rotate(-30 180 46)"/><ellipse cx="189" cy="48" rx="3" ry="6" transform="rotate(30 189 48)"/><ellipse cx="179" cy="58" rx="3" ry="6" transform="rotate(-30 179 58)"/><ellipse cx="188" cy="60" rx="3" ry="6" transform="rotate(30 188 60)"/></g><path d="M24 40c4-4 10-4 14 0M20 30c6-6 16-6 22 0" fill="none" stroke="#7a2948" stroke-width="1.4" stroke-linecap="round"/>',
    jar: '<rect x="62" y="22" width="76" height="12" rx="3" fill="#3d4a57"/><rect x="66" y="34" width="68" height="84" rx="12" fill="#e9efe6" stroke="#1b1a17" stroke-width="1.2"/><path d="M67 62h66v44a11 11 0 0 1-11 11H78a11 11 0 0 1-11-11z" fill="#a3b096"/><path d="M72 74c8 4 16-4 24 0s16-4 24 0 10-2 10-2M72 90c8 4 16-4 24 0s16-4 24 0 10-2 10-2" fill="none" stroke="#5f6f58" stroke-width="1.5"/><g fill="none" stroke="#fbf9f4" stroke-width="1.2"><circle cx="84" cy="56" r="3"/><circle cx="110" cy="50" r="2"/><circle cx="118" cy="58" r="3.5"/><circle cx="96" cy="46" r="2"/></g><rect x="74" y="40" width="5" height="60" rx="2.5" fill="#fbf9f4" opacity=".55"/><path d="M152 108c0-12 6-20 12-20s12 8 12 20z" fill="#f3e8d8" stroke="#1b1a17" stroke-width="1"/><path d="M164 88v-8M160 96c2 6 2 10 0 12M168 96c-2 6-2 10 0 12" stroke="#1b1a17" stroke-width="1" fill="none"/><path d="M26 106c4-14 14-20 26-18-2 12-12 18-26 18z" fill="#7a2948"/><path d="M26 106l18-12" stroke="#f3d9b0" stroke-width="1"/>',
  };

  /* ---------------------------------------------------------------
   * People: teachers on Chalkwell and the Chalkwell team.
   * portrait: drawn by main.js (skin, hair color, hair style, top color, glasses, background).
   * Hair styles: short, crop, bun, long, curly, bob, beard, wave.
   * --------------------------------------------------------------- */
  var PEOPLE = {
    // Teachers
    bridget: { name: 'Bridget Lisowski', town: 'Lanesboro, MN', portrait: { skin: '#e8c4a6', hair: '#8a4b2a', style: 'bun', top: '#5f6f58', bg: '#ece4d4' } },
    fiorella: { name: 'Fiorella Vasko', town: 'Mineral Point, WI', portrait: { skin: '#d9a982', hair: '#2b211c', style: 'bob', top: '#7a2948', bg: '#e8e1d3', glasses: true } },
    rosalba: { name: 'Rosalba Quiroga', town: 'Silver City, NM', portrait: { skin: '#b9825c', hair: '#1f1814', style: 'long', top: '#c47a59', bg: '#f0e2d6' } },
    sachiko: { name: 'Sachiko Lunden', town: 'Sisters, OR', portrait: { skin: '#efd2b6', hair: '#1b1a17', style: 'crop', top: '#3d4a57', bg: '#dfe4e6' } },
    hamish: { name: 'Hamish Kirchwey', town: 'Floyd, VA', portrait: { skin: '#eac7aa', hair: '#a0643a', style: 'beard', top: '#a8603f', bg: '#ece0cc' } },
    severine: { name: 'Severine Moravec', town: 'Chestertown, MD', portrait: { skin: '#f0d3bd', hair: '#c9a15f', style: 'wave', top: '#7a2948', bg: '#eadde2' } },
    prudence: { name: 'Prudence Haddix', town: 'Cazenovia, NY', portrait: { skin: '#8d5a3c', hair: '#1b1a17', style: 'curly', top: '#5f6f58', bg: '#e3e6dc', glasses: true } },
    nicanor: { name: 'Nicanor Etxeberria', town: 'Paonia, CO', portrait: { skin: '#cf9e78', hair: '#4a3a30', style: 'short', top: '#3d4a57', bg: '#ece3d2' } },
    zuzana: { name: 'Zuzana Szilagyi', town: 'Hermann, MO', portrait: { skin: '#f2d7c2', hair: '#6b3f26', style: 'long', top: '#d1a253', bg: '#efe2cd' } },
    yannick: { name: 'Yannick Sowande', town: 'Water Valley, MS', portrait: { skin: '#6e4530', hair: '#1b1a17', style: 'crop', top: '#5f6f58', bg: '#e2e8dc', glasses: true } },
    kalinda: { name: 'Kalinda Brisbois', town: 'Bayfield, WI', portrait: { skin: '#c48d68', hair: '#2b211c', style: 'bun', top: '#a3b096', bg: '#e5e6d6' } },
    serafina: { name: 'Serafina Castellucci', town: 'Nevada City, CA', portrait: { skin: '#e3b894', hair: '#3a261b', style: 'wave', top: '#3d4a57', bg: '#e7dccd' } },
    torvald: { name: 'Torvald Lindgard', town: 'Eureka Springs, AR', portrait: { skin: '#f0d0b4', hair: '#b8b0a2', style: 'beard', top: '#5f6f58', bg: '#dfe6e8', glasses: true } },
    xiomara: { name: 'Xiomara Tierney', town: 'Lewisburg, WV', portrait: { skin: '#a8714e', hair: '#1f1814', style: 'curly', top: '#7a2948', bg: '#e6e1d9' } },
    // Team (company.html)
    honora: { name: 'Honora Valcourt', town: 'Montpelier, VT', portrait: { skin: '#f0d3bd', hair: '#5a3b2b', style: 'bob', top: '#7a2948', bg: '#ece4d4', glasses: true } },
    matthieu: { name: 'Matthieu Okereke', town: 'Montpelier, VT', portrait: { skin: '#6e4530', hair: '#1b1a17', style: 'crop', top: '#3d4a57', bg: '#e3e6dc' } },
    pernille: { name: 'Pernille Arvidsen', town: 'Montpelier, VT', portrait: { skin: '#f2d7c2', hair: '#d8b878', style: 'long', top: '#a3b096', bg: '#e8e1d3' } },
    amadou: { name: 'Amadou Pendleford', town: 'Barre, VT', portrait: { skin: '#7a4c33', hair: '#1b1a17', style: 'beard', top: '#c47a59', bg: '#efe2cd' } },
    margit: { name: 'Margit Toivonen', town: 'Montpelier, VT', portrait: { skin: '#efd2b6', hair: '#9c9488', style: 'short', top: '#5f6f58', bg: '#dfe4e6', glasses: true } },
    cyprian: { name: 'Cyprian Ruhl', town: 'Middlesex, VT', portrait: { skin: '#e3b894', hair: '#6b3f26', style: 'wave', top: '#3d4a57', bg: '#eadde2' } }
  };

  /* ---------------------------------------------------------------
   * Subjects (course catalog ?subject= and teacher stories ?type=)
   * --------------------------------------------------------------- */
  var SUBJECTS = {
    making: 'Making',
    languages: 'Languages',
    music: 'Music',
    work: 'Work skills',
    food: 'Food'
  };
  // How the teacher stories count reads when filtered: "2 stories from language teachers".
  var SUBJECT_TEACHERS = {
    making: 'makers',
    languages: 'language teachers',
    music: 'music teachers',
    work: 'work-skills teachers',
    food: 'food teachers'
  };
  var FORMATS = {
    cohort: 'Live cohort',
    self: 'Self-paced'
  };

  /* ---------------------------------------------------------------
   * Course catalog (courses.html). Example courses built by teachers on Chalkwell.
   * format 'cohort': runs in cohorts of `seats` students for `weeks` weeks; next start from COHORTS below.
   * format 'self': open any time. price in dollars. modules: the syllabus shown in the detail dialog.
   * --------------------------------------------------------------- */
  var COURSES = [
    { id: 'wheel-foundations', title: 'Wheel-Throwing Foundations', teacher: 'bridget', subject: 'making', format: 'cohort', weeks: 6, lessons: 18, hours: 9, price: 340, seats: 12, level: 'Beginner', art: 'wheel', bg: '#e9dfcf',
      blurb: 'Center, open, pull and trim your first set of cylinders and bowls, with weekly video feedback on your own throws.',
      modules: ['Wedging and centering', 'Opening and pulling walls', 'Cylinders that stand up', 'Bowls and curves', 'Trimming a foot ring', 'Glazing your first set'] },
    { id: 'coptic-binding', title: 'Bound by Hand: Coptic and Long-Stitch Books', teacher: 'fiorella', subject: 'making', format: 'self', weeks: null, lessons: 12, hours: 5, price: 95, seats: null, level: 'Beginner', art: 'bindery', bg: '#e8e1d3',
      blurb: 'Fold, punch and sew three journals from one kit list, from a single-signature pamphlet to an exposed Coptic spine.',
      modules: ['Tools, paper grain and folding', 'The pamphlet stitch', 'Long-stitch through a soft cover', 'Coptic stitch with hard covers'] },
    { id: 'spanish-table', title: 'Spanish for the Kitchen Table', teacher: 'rosalba', subject: 'languages', format: 'cohort', weeks: 8, lessons: 16, hours: 16, price: 260, seats: 10, level: 'Beginner', art: 'kitchen', bg: '#f0e2d6',
      blurb: 'Two live conversation hours a week in a group of ten, built around food, family and the things you actually talk about.',
      modules: ['Greetings, names and family', 'Around the table: food and drink', 'Telling a story in the past', 'Plans, invitations and the future', 'Recipes and directions', 'Your own story, in Spanish'] },
    { id: 'japanese-trip', title: 'Japanese for Your First Trip', teacher: 'sachiko', subject: 'languages', format: 'cohort', weeks: 6, lessons: 12, hours: 10, price: 210, seats: 14, level: 'Beginner', art: 'ticket', bg: '#dfe4e6',
      blurb: 'Hiragana, katakana and the two hundred phrases that get you through trains, inns, restaurants and a polite apology.',
      modules: ['Hiragana in a week', 'Katakana and menus', 'Trains, tickets and directions', 'Checking in and asking for help', 'Ordering and paying', 'Thank-yous, apologies and small talk'] },
    { id: 'italian-film', title: 'Italian Through Film', teacher: 'serafina', subject: 'languages', format: 'cohort', weeks: 8, lessons: 16, hours: 14, price: 240, seats: 12, level: 'Intermediate', art: 'film', bg: '#e7dccd',
      blurb: 'One classic film a week, watched at home and talked through live, with scene-by-scene vocabulary and listening drills.',
      modules: ['Neorealism and the everyday', 'Comedy, Italian style', 'Families on screen', 'Cities and dialects', 'Love stories', 'Your own scene review'] },
    { id: 'oldtime-fiddle', title: 'Old-Time Fiddle by Ear', teacher: 'hamish', subject: 'music', format: 'self', weeks: null, lessons: 20, hours: 7, price: 120, seats: null, level: 'All levels', art: 'fiddle', bg: '#ece0cc',
      blurb: 'Twelve Blue Ridge tunes taught phrase by phrase at three speeds, with bowing patterns you can hear before you read.',
      modules: ['Holding the bow and the shuffle', 'Your first tune, by ear', 'Cross-tuning in A', 'Drones and double stops', 'Playing with others'] },
    { id: 'speaking-voice', title: 'Finding Your Singing Voice', teacher: 'severine', subject: 'music', format: 'cohort', weeks: 5, lessons: 10, hours: 8, price: 185, seats: 8, level: 'Beginner', art: 'voice', bg: '#eadde2',
      blurb: 'Breath, resonance and pitch for adults who were once told not to sing, in a small group that meets twice a week.',
      modules: ['Breath you can lean on', 'Finding the pitch', 'Resonance and range', 'Learning a song', 'Singing for each other'] },
    { id: 'freelance-books', title: 'Bookkeeping for Freelancers', teacher: 'prudence', subject: 'work', format: 'cohort', weeks: 4, lessons: 8, hours: 6, price: 150, seats: 20, level: 'Beginner', art: 'ledger', bg: '#e3e6dc',
      blurb: 'Set up your books once, keep them in twenty minutes a week and hand your tax preparer something they can use.',
      modules: ['Accounts, categories and a separate card', 'Invoices, payments and the weekly habit', 'Receipts, mileage and the home office', 'Quarterly estimates and the year-end packet'] },
    { id: 'first-grant', title: 'Your First Federal Grant', teacher: 'nicanor', subject: 'work', format: 'cohort', weeks: 6, lessons: 12, hours: 12, price: 395, seats: 16, level: 'Intermediate', art: 'grant', bg: '#ece3d2',
      blurb: 'Read a funding notice, build a logic model and draft a full narrative with line-by-line feedback before the deadline.',
      modules: ['Reading a funding notice', 'Need, goals and the logic model', 'The project narrative', 'Budgets and the budget justification', 'Letters of support', 'Review, polish and submit'] },
    { id: 'plain-writing', title: 'Plain-Language Writing for Work', teacher: 'xiomara', subject: 'work', format: 'self', weeks: null, lessons: 14, hours: 5, price: 140, seats: null, level: 'All levels', art: 'nib', bg: '#e6e1d9',
      blurb: 'Rewrite real emails, notices and reports so people read them once and know what to do, with before-and-after examples.',
      modules: ['Who is reading, and what they need', 'Short sentences, active voice', 'Headings, lists and white space', 'Numbers, dates and deadlines', 'Editing your own work'] },
    { id: 'garden-dye', title: 'Natural Dyeing with Garden Plants', teacher: 'kalinda', subject: 'making', format: 'self', weeks: null, lessons: 15, hours: 6, price: 110, seats: null, level: 'Beginner', art: 'dye', bg: '#e5e6d6',
      blurb: 'Grow, gather and simmer your own dye pots, with mordant charts for wool, cotton and silk and a season-by-season plan.',
      modules: ['Fibers and mordants', 'Yellows from marigold and weld', 'Reds and pinks from madder', 'Blues from an indigo vat', 'Overdyeing and keeping records'] },
    { id: 'field-sketching', title: 'Watercolor Field Sketching', teacher: 'torvald', subject: 'making', format: 'cohort', weeks: 4, lessons: 8, hours: 6, price: 165, seats: 15, level: 'All levels', art: 'sketch', bg: '#dfe6e8',
      blurb: 'A pocket kit, a walk and twenty minutes: quick landscapes, trees and weather, shared and critiqued each week.',
      modules: ['A kit that fits a pocket', 'Skies and washes', 'Trees, rocks and water', 'Buildings and people for scale'] },
    { id: 'sourdough-seasons', title: 'Sourdough Through the Seasons', teacher: 'zuzana', subject: 'food', format: 'self', weeks: null, lessons: 16, hours: 6, price: 75, seats: null, level: 'All levels', art: 'loaf', bg: '#efe2cd',
      blurb: 'Keep a starter alive and bake a weekly loaf in any kitchen, with timings for a cold January and a humid August.',
      modules: ['A starter from scratch', 'The everyday country loaf', 'Shaping and scoring', 'Rye, spelt and whole wheat', 'Winter and summer timings'] },
    { id: 'home-ferment', title: 'Fermentation at Home', teacher: 'yannick', subject: 'food', format: 'cohort', weeks: 3, lessons: 9, hours: 5, price: 120, seats: 18, level: 'Beginner', art: 'jar', bg: '#e2e8dc',
      blurb: 'Sauerkraut, kimchi, hot sauce and a ginger soda, started together live and checked jar by jar in week three.',
      modules: ['Salt, jars and safety', 'Krauts and kimchi', 'Hot sauce and pickles', 'Sodas and what went wrong'] }
  ];

  /* ---------------------------------------------------------------
   * Cohort calendar (index.html, courses.html)
   * Cohorts start on Mondays at least COHORTS.leadDays after today. A Monday that is a US federal holiday is skipped.
   * Each start Monday runs one course from COHORTS.rotation, picked by the week (the same Monday always shows the
   * same course). Seats left are worked out from the date, so they are the same for every visitor.
   * --------------------------------------------------------------- */
  var COHORTS = {
    leadDays: 7,
    count: 6,
    rotation: ['wheel-foundations', 'spanish-table', 'freelance-books', 'japanese-trip', 'speaking-voice', 'first-grant', 'field-sketching', 'italian-film', 'home-ferment']
  };

  /* ---------------------------------------------------------------
   * Home course builder (index.html). The starting outline; visitors' edits are saved in the browser.
   * Lesson lengths are in minutes.
   * --------------------------------------------------------------- */
  var OUTLINE_DEFAULT = {
    title: 'Wheel-Throwing Foundations',
    drip: false,
    every: 7,
    modules: [
      { title: 'Getting centered', lessons: [
        { title: 'Wedging and preparing clay', min: 18 },
        { title: 'Centering on the wheel', min: 24 },
        { title: 'Opening and pulling walls', min: 22 }
      ] },
      { title: 'Forms', lessons: [
        { title: 'Cylinders that stand up', min: 26 },
        { title: 'Bowls and curves', min: 21 }
      ] },
      { title: 'Finishing', lessons: [
        { title: 'Trimming a foot ring', min: 19 },
        { title: 'Glazing your first set', min: 16 }
      ] }
    ]
  };
  var OUTLINE_LIMITS = { modules: 6, lessons: 8, titleLength: 70, minMinutes: 1, maxMinutes: 240 };

  /* ---------------------------------------------------------------
   * Plans (pricing.html, product.html revenue calculator, start.html)
   * monthly / yearly: price per month in dollars on each billing; null = custom quote.
   * fee: Chalkwell's share of each seat sold. courses / students (per cohort) / teachers: limits, null = no limit.
   * --------------------------------------------------------------- */
  var PLANS = [
    { id: 'slate', name: 'Slate', monthly: 0, yearly: 0, fee: 0.08, courses: 1, students: 20, teachers: 1 },
    { id: 'studio', name: 'Studio', monthly: 39, yearly: 32, fee: 0.02, courses: 10, students: 60, teachers: 1 },
    { id: 'school', name: 'School', monthly: 99, yearly: 82, fee: 0, courses: null, students: 250, teachers: 5 },
    { id: 'guild', name: 'Guild', monthly: null, yearly: null, fee: 0, courses: null, students: null, teachers: null }
  ];

  // Card processing on every seat sold (charged by the card processor, not by Chalkwell).
  var PROCESSING = { rate: 0.029, fixed: 0.30, label: '2.9% + 30¢ per seat' };

  // Pricing estimator defaults and limits.
  var DEFAULT_PRICING = { billing: 'yearly', courses: 3, students: 14, teachers: 1 };
  var ESTIMATE_LIMITS = {
    courses: { min: 1, max: 100 },
    students: { min: 1, max: 1000 },
    teachers: { min: 1, max: 50 }
  };

  // Revenue calculator defaults and limits (product.html). Plans are costed on monthly billing.
  var REVENUE_DEFAULT = { students: 14, price: 240, cohorts: 5, plan: 'studio' };
  var REVENUE_LIMITS = {
    students: { min: 1, max: 250 },
    price: { min: 0, max: 5000 },
    cohorts: { min: 1, max: 52 }
  };

  /* ---------------------------------------------------------------
   * Teacher stories (teachers.html, ?type= filter). Types are SUBJECTS keys.
   * --------------------------------------------------------------- */
  var STORIES = [
    { id: 'lisowski', business: 'Lisowski Clay Studio', person: 'bridget', type: 'making', course: 'wheel-foundations', since: 2024,
      summary: 'Bridget ran six-week wheel classes in a converted creamery for eleven years, with a waitlist she kept on paper. She moved the waitlist, the lesson videos and the glaze notes to Chalkwell, and now runs a mixed cohort: Tuesday nights in the studio, weekly feedback on video for students who throw at home.',
      quote: 'My students film one pull a week and I mark it up on the frame. People who live two hours away finish the course now.',
      stats: [{ label: 'Students taught', value: '412' }, { label: 'Cohorts run', value: '23' }, { label: 'Waitlist to seat', value: '9 days' }] },
    { id: 'vasko', business: 'Vasko Bindery', person: 'fiorella', type: 'making', course: 'coptic-binding', since: 2025,
      summary: 'Fiorella taught bookbinding at a folk school two weekends a year and sold kits at craft fairs. She filmed her three-journal course in her kitchen, sells it self-paced with a kit list, and ships the kits herself.',
      quote: 'The course sells the kits and the kits sell the course. I check the sales page on Sunday nights and that’s it.',
      stats: [{ label: 'Students taught', value: '1,280' }, { label: 'Course rating', value: '4.9' }, { label: 'Kits shipped', value: '940' }] },
    { id: 'quiroga', business: 'Mesa Larga Spanish', person: 'rosalba', type: 'languages', course: 'spanish-table', since: 2023,
      summary: 'Rosalba had been teaching Spanish over video calls with a spreadsheet of who had paid. On Chalkwell, each eight-week cohort has its own room, a shared vocabulary list and a recording of every live hour.',
      quote: 'I stopped chasing payments. If you’re in the room, you paid, and if you missed Tuesday, the recording is there by dinner.',
      stats: [{ label: 'Students taught', value: '356' }, { label: 'Returning students', value: '44%' }, { label: 'Cohorts run', value: '31' }] },
    { id: 'lunden', business: 'Lunden Japanese', person: 'sachiko', type: 'languages', course: 'japanese-trip', since: 2025,
      summary: 'Sachiko teaches travelers in the months before their trip. Cohorts start every few weeks, each with drip-released kana drills and a final live role-play of checking in at an inn.',
      quote: 'Drip scheduling keeps everyone on the same page. Nobody skips ahead to restaurants before they can read the menu.',
      stats: [{ label: 'Students taught', value: '218' }, { label: 'Completion rate', value: '87%' }, { label: 'Cohorts run', value: '15' }] },
    { id: 'kirchwey', business: 'Kirchwey Fiddle School', person: 'hamish', type: 'music', course: 'oldtime-fiddle', since: 2024,
      summary: 'Hamish recorded every tune at three speeds on the porch where he teaches on Friday nights. Students around the world learn the same tunes, and the local jam picks them up on their next visit.',
      quote: 'A student from Ketchikan played “Sally Ann” with us in October. She learned it from the slow take in lesson four.',
      stats: [{ label: 'Students taught', value: '2,040' }, { label: 'Course rating', value: '4.8' }, { label: 'Countries', value: '23' }] },
    { id: 'moravec', business: 'Moravec Voice Studio', person: 'severine', type: 'music', course: 'speaking-voice', since: 2023,
      summary: 'Severine keeps groups to eight so every singer is heard twice a session. Chalkwell runs the schedule, the practice tracks and the private feedback threads between sessions.',
      quote: 'Small groups were always the point. Chalkwell made eight people worth my evening without raising the price.',
      stats: [{ label: 'Students taught', value: '264' }, { label: 'Cohorts run', value: '33' }, { label: 'Returning students', value: '51%' }] },
    { id: 'haddix', business: 'Haddix Books Lab', person: 'prudence', type: 'work', course: 'freelance-books', since: 2024,
      summary: 'Prudence, a bookkeeper for twenty years, teaches freelancers to keep their own books. Her four-week cohort fills every January and April, and the templates students download are part of the course.',
      quote: 'Tax season used to be my busiest month for clients. Now it’s my busiest month for students, and I sleep.',
      stats: [{ label: 'Students taught', value: '688' }, { label: 'Cohorts run', value: '19' }, { label: 'Completion rate', value: '91%' }] },
    { id: 'etxeberria', business: 'Etxeberria Grant Workshop', person: 'nicanor', type: 'work', course: 'first-grant', since: 2025,
      summary: 'Nicanor writes grants for rural nonprofits and teaches small teams to write their own. Each cohort drafts a real narrative, and he reviews every draft inside the lesson before the funding deadline.',
      quote: 'Line comments on a draft, in the lesson, next to the video that explains the fix. That’s the whole course.',
      stats: [{ label: 'Students taught', value: '142' }, { label: 'Drafts reviewed', value: '310' }, { label: 'Cohorts run', value: '9' }] },
    { id: 'szilagyi', business: 'Szilagyi Bread School', person: 'zuzana', type: 'food', course: 'sourdough-seasons', since: 2023,
      summary: 'Zuzana bakes for a farmers’ market and teaches sourdough the rest of the week. Her self-paced course has a starter-tracking sheet and a question thread she answers every morning before the market.',
      quote: 'I answer questions with flour on my hands. Students can see I’m real, and I can see who’s stuck.',
      stats: [{ label: 'Students taught', value: '3,150' }, { label: 'Course rating', value: '4.9' }, { label: 'Questions answered', value: '5,800' }] },
    { id: 'sowande', business: 'Sowande Ferments', person: 'yannick', type: 'food', course: 'home-ferment', since: 2025,
      summary: 'Yannick runs a three-week live cohort that starts every jar on the same night. Week three is a group check where everyone holds their jar up to the camera.',
      quote: 'Fermenting is waiting together. A cohort with a start date gives people a reason to start.',
      stats: [{ label: 'Students taught', value: '476' }, { label: 'Cohorts run', value: '21' }, { label: 'Returning students', value: '38%' }] }
  ];

  /* ---------------------------------------------------------------
   * Guides (guides.html, ?topic= filter). Past articles keep their real dates.
   * --------------------------------------------------------------- */
  var GUIDE_TOPICS = {
    pricing: 'Pricing',
    teaching: 'Teaching online',
    growing: 'Finding students',
    running: 'Running a school'
  };
  var GUIDES = [
    { id: 'price-a-cohort', no: 31, topic: 'pricing', date: '2026-11-24', author: 'margit', minutes: 9, title: 'How to Price a Cohort Course Without Guessing',
      dek: 'Start from the hours you put in, add the cost of a seat, and check it against what a private lesson costs in your town.' },
    { id: 'first-video', no: 30, topic: 'teaching', date: '2026-11-10', author: 'pernille', minutes: 7, title: 'Filming Your First Lesson With a Phone and a Window',
      dek: 'Light from the side, sound from close up, and a frame that shows your hands. Everything else can wait.' },
    { id: 'waitlist', no: 29, topic: 'growing', date: '2026-10-27', author: 'amadou', minutes: 6, title: 'Turn a Paper Waitlist Into Your Next Cohort',
      dek: 'A waitlist is a promise. Here is how to write to it, open seats in order and keep the people who can’t make this round.' },
    { id: 'drip-or-not', no: 28, topic: 'teaching', date: '2026-10-13', author: 'honora', minutes: 8, title: 'Drip Scheduling: When to Hold Lessons Back',
      dek: 'Releasing a module a week keeps a cohort together. For self-paced courses it usually gets in the way.' },
    { id: 'refunds', no: 27, topic: 'running', date: '2026-09-29', author: 'margit', minutes: 5, title: 'A Refund Policy Students Trust',
      dek: 'Short, specific and generous in the first week. A sample policy you can copy and adjust.' },
    { id: 'sliding-scale', no: 26, topic: 'pricing', date: '2026-09-15', author: 'cyprian', minutes: 7, title: 'Sliding-Scale Seats That Still Pay the Rent',
      dek: 'Three ways teachers on Chalkwell offer pay-what-you-can seats, and the numbers behind each.' },
    { id: 'local-first', no: 25, topic: 'growing', date: '2026-08-25', author: 'amadou', minutes: 6, title: 'Your First Twenty Students Live Nearby',
      dek: 'The library board, the farmers’ market and the community college catalog still beat any ad you can buy.' },
    { id: 'live-hour', no: 24, topic: 'teaching', date: '2026-08-11', author: 'severine-guest', minutes: 10, title: 'Running a Live Hour for Eight People',
      dek: 'A guest guide from a voice teacher: who speaks when, how to give feedback in public, and when to end early.' },
    { id: 'taxes-teachers', no: 23, topic: 'running', date: '2026-07-21', author: 'margit', minutes: 8, title: 'Taxes for Independent Teachers: The Short Version',
      dek: 'Course income, kit sales, 1099-Ks and quarterly estimates, in plain language. General information, not tax advice.' },
    { id: 'course-page', no: 22, topic: 'growing', date: '2026-06-30', author: 'pernille', minutes: 6, title: 'What to Put on a Course Page',
      dek: 'Who it is for, what they’ll make, when it starts and what it costs, in that order. Then one honest photo.' }
  ];
  // Guest authors (not on the team list).
  var GUEST_AUTHORS = { 'severine-guest': { name: 'Severine Moravec', role: 'Moravec Voice Studio' } };

  /* ---------------------------------------------------------------
   * Start teaching: walkthrough slot picker (start.html)
   * Slots are WALK_TIMES (Eastern) on the next WALK_DAYS business days strictly after today.
   * --------------------------------------------------------------- */
  var WALK_DAYS = 5;
  var WALK_TIMES = ['09:30', '10:30', '11:30', '13:00', '14:00', '15:00', '16:00'];
  var WALK_LENGTH_MIN = 20;

  return {
    COMPANY: COMPANY,
    CLOSED_DAYS: CLOSED_DAYS,
    TRIAL_DAYS: TRIAL_DAYS,
    ART: ART,
    PEOPLE: PEOPLE,
    SUBJECTS: SUBJECTS,
    SUBJECT_TEACHERS: SUBJECT_TEACHERS,
    FORMATS: FORMATS,
    COURSES: COURSES,
    COHORTS: COHORTS,
    OUTLINE_DEFAULT: OUTLINE_DEFAULT,
    OUTLINE_LIMITS: OUTLINE_LIMITS,
    PLANS: PLANS,
    PROCESSING: PROCESSING,
    DEFAULT_PRICING: DEFAULT_PRICING,
    ESTIMATE_LIMITS: ESTIMATE_LIMITS,
    REVENUE_DEFAULT: REVENUE_DEFAULT,
    REVENUE_LIMITS: REVENUE_LIMITS,
    STORIES: STORIES,
    GUIDE_TOPICS: GUIDE_TOPICS,
    GUIDES: GUIDES,
    GUEST_AUTHORS: GUEST_AUTHORS,
    WALK_DAYS: WALK_DAYS,
    WALK_TIMES: WALK_TIMES,
    WALK_LENGTH_MIN: WALK_LENGTH_MIN
  };
})();
