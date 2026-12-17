'use strict';
// Project facts used by this page's architecture explorer and by Backend City's panels.
// Each step: [name, what happens, what if it fails here, file in the repository]. Checked against the commits in `code`.
const PROJECTS = {
  uptime: {
    name: 'Uptime Monitor', image: 'img/uptime.webp', kind: 'sim', demo: 'demos/uptime-monitor.html',
    description: 'A backend that checks websites on a schedule, decides when a failure is real, and alerts the owner. The demo is a browser simulation, not a running production service.',
    chips: ['Node.js', 'Express', 'PostgreSQL', 'MongoDB', 'Redis', 'BullMQ', 'Docker'],
    external: 'https://github.com/azizelwahab/Uptime-Monitor', code: 'https://github.com/azizelwahab/Uptime-Monitor/blob/98f8a3ef7ad3da2a9ad7cecc8e1f19bf61433324/',
    note: 'Known limit: alerts can be lost during a long delivery outage. A fix has been tested but is not merged.',
    flowTitle: 'From failed check to alert',
    steps: [
      ['Schedule', 'PostgreSQL holds every monitor’s settings. A scheduler copies them into Redis and repairs any difference every 30 seconds.', 'If Redis loses its schedules, they are rebuilt from PostgreSQL.', 'src/queues/monitors.js'],
      ['Check', 'A worker requests the address with a time limit. It looks up the real IP address first and refuses private networks.', 'A site that never answers ends as a timeout, and that counts as a failed check.', 'src/utils/ssrf.js'],
      ['Count', 'The result is saved in MongoDB. Then the monitor’s row is locked in PostgreSQL while failures are counted.', 'If the worker crashes after saving, the job runs again and reuses the saved result.', 'src/repositories/incidents.js'],
      ['Open', 'The third failure in a row opens an incident. The alert to send is written in the same transaction.', 'Both are saved or neither is, so with alerts switched on, an incident can’t lose its alert here.', 'src/repositories/alertCapture.js'],
      ['Deliver', 'A dispatcher picks up waiting alerts and hands them to a queue that sends an email or a signed webhook.', 'This is the weak point. It stops after four tries, so a long outage can still lose an alert.', 'src/repositories/alertOutbox.js'],
    ],
    notes: [
      ['Why three failures?', 'One bad request isn’t an outage. Waiting for three in a row keeps a short network blip from waking someone up.'],
      ['Why save the alert in the same transaction?', 'If the process crashed between opening an incident and queueing its alert, nobody would be told. Writing both together closes that gap.'],
      ['What remains unsolved?', 'During a long delivery outage an alert can still be lost, because the sender gives up after four tries. The fix is tested but not merged.'],
    ],
  },
  safeops: {
    name: 'SafeOps', image: 'img/safeops.webp', kind: 'sim', demo: 'demos/safeops.html',
    description: 'A workplace safety system that follows a hazard from the first report to a verified fix, with separate permissions for employees, safety officers and administrators. The demo is simulated in the browser.',
    chips: ['Node.js', 'Express', 'PostgreSQL', 'Prisma', 'JWT', 'Zod'],
    external: 'https://github.com/azizelwahab/SafeOps-Public', code: 'https://github.com/azizelwahab/SafeOps-Public/blob/485e045b43a86b38654df65456b1799dbaedc977/',
    note: 'The demo is simulated. The full application has not been deployed for public use.',
    flowTitle: 'From hazard to verified fix',
    steps: [
      ['Report', 'An employee describes a hazard. It belongs to their organization, and every later query is limited to it.', 'Asking for another organization’s record returns “not found”, so its existence isn’t leaked.', 'src/services/hazardService.js'],
      ['Assess', 'A safety officer rates likelihood and severity from 1 to 5. Their product sets the level, from low to critical.', 'If two officers edit at once, the second gets a conflict and must reload instead of overwriting.', 'src/services/riskAssessmentService.js'],
      ['Assign', 'A corrective action gets one owner, who starts it and later submits it as done.', 'The assignee is checked and locked inside the transaction, so work can’t go to a suspended account.', 'src/services/correctiveActionService.js'],
      ['Verify', 'A second person checks the work. The assignee or the person who submitted it can’t verify it themselves.', 'Work that isn’t good enough goes back to “in progress”, with the reason kept.', 'src/services/correctiveActionWorkflow.js'],
      ['Close', 'The remaining risk is rated again. Only an administrator can accept a high or critical one.', 'Without that decision the hazard can’t close. It can be escalated instead.', 'src/services/hazardClosurePolicy.js'],
    ],
    notes: [
      ['Why can’t people verify their own work?', 'A safety fix should be confirmed by someone who didn’t do it. The server enforces the rule, not just the screen.'],
      ['Why version numbers on records?', 'Two people can open the same assessment. The version check stops the slower one from silently undoing the other’s change.'],
      ['What does the demo prove?', 'It shows the roles and steps. It doesn’t prove that a hosted backend is processing them.'],
    ],
  },
  skycast: {
    name: 'SkyCast', image: 'img/skycast.webp', kind: 'sim', demo: 'demos/skycast.html',
    description: 'A weather dashboard with a small Express server between the browser and Open-Meteo. The demo tries live requests first and clearly labels sample data when they fail.',
    chips: ['Node.js', 'Express', 'Open-Meteo', 'Caching', 'Rate limiting'],
    external: 'https://github.com/azizelwahab/SkyCast', code: 'https://github.com/azizelwahab/SkyCast/blob/995c9a72491744dbfd5eab516c0f710c40ce9d61/',
    note: 'Live weather depends on Open-Meteo being available. Places saved inside this demo are forgotten when it closes.',
    flowTitle: 'From city name to forecast',
    steps: [
      ['Limit', 'First, each visitor can make 60 requests a minute.', 'Past that, the server answers “too many requests” and says how long to wait.', 'src/rateLimit.js'],
      ['Validate', 'Then the server checks the city name or coordinates.', 'Bad input gets a clear message and never reaches the weather service.', 'src/validation.js'],
      ['Cache', 'A forecast is kept for 10 minutes. Identical requests at the same moment share one call.', 'If a refresh fails, the last good forecast is served instead of an error.', 'src/cache.js'],
      ['Request', 'On a cache miss, the server asks Open-Meteo, with an 8-second limit.', 'A slow or broken reply becomes its own error type, so the cause isn’t hidden.', 'src/weatherService.js'],
      ['Answer', 'The browser gets the forecast, or an error that says what went wrong.', 'Unknown city, too many requests, service down and service slow each get their own status.', 'src/app.js'],
    ],
    notes: [
      ['Why put a server in the middle?', 'It gives one place to check input, share cached answers and limit abuse. The browser never talks to the weather service directly.'],
      ['Why serve an old forecast?', 'A forecast from half an hour ago is more useful than an error page. There’s a gap, though: in a long outage the server has no firm age limit on it yet.'],
      ['What is simulated?', 'When live weather fails, the demo shows sample data with a label. It is never presented as live.'],
    ],
  },
  budgify: {
    name: 'Budgify', image: 'img/budgify-budget.webp', kind: 'gallery',
    description: 'A Java desktop app where event planners set budgets and book vendors, vendors manage their services, and an administrator looks after accounts. Shown here in screenshots.',
    chips: ['Java', 'Swing', 'Object-oriented design', 'Serialization'],
    external: 'https://github.com/azizelwahab/Budgify', code: 'https://github.com/azizelwahab/Budgify/blob/4c1edc02561d77f8f6cf743a6c070b03b8ded593/',
    note: 'A desktop Java application. This website shows screenshots and does not run it. Card payments in the app are simulated.',
    flowTitle: 'From event plan to booking',
    steps: [
      ['Plan', 'A planner creates an event with a date and a total budget.', 'Past events can’t take new bookings.', 'src/models/Event.java'],
      ['Budget', 'Every expense is checked against what’s left, and against a suggested share for its category.', 'An expense that doesn’t fit is refused, unless the planner chooses to go over.', 'src/services/BudgetEngine.java'],
      ['Book', 'Booking a vendor reserves the date and records the price as an expense.', 'A blocked date, a removed service or a duplicate booking is refused, with a message that says why.', 'src/services/BookingService.java'],
      ['Pay', 'A pretend card payment is checked and produces a one-page PDF receipt.', 'An invalid card number is rejected. No real money ever moves.', 'src/services/PaymentGatewayService.java'],
      ['Save', 'Data is written to a temporary file, then swapped into place.', 'A crash while saving leaves the last good file untouched.', 'src/services/DataManager.java'],
    ],
    notes: [
      ['Why keep the rules out of the screens?', 'Several windows can book or cancel. With the rules in one class, every screen behaves the same way.'],
      ['Why custom exceptions?', '“Over budget” and “date already taken” need different answers, so each has its own type.'],
      ['Is this a web demo?', 'No. It’s a desktop program, so the website shows screenshots and links to the source.'],
    ],
  },
  pixelquest: {
    name: 'PixelQuest 3D', image: 'img/pixelquest.webp', kind: 'game',
    description: 'A fantasy action game in development with Unity. An early playtest runs in the browser through itch.io, and loads only when you press Play.',
    chips: ['Unity', 'C#', 'WebGL'],
    external: 'https://azizelwahab.itch.io/pixelquest-3d-phoenix-playtest', code: null,
    note: 'An early playtest, not a finished game. How well it runs depends on your browser and device.',
    flowTitle: 'From Unity to your browser',
    steps: [
      ['Build', 'The Unity project is exported for the browser as WebGL.', 'A desktop-only feature can break here, so the browser version is tested separately.', null],
      ['Host', 'itch.io hosts the playtest, so updates don’t touch this website.', 'If the player can’t load here, the link opens the game’s own page.', null],
      ['Load', 'Nothing downloads until you press Play.', 'Closing the window removes the game completely and frees its memory.', null],
      ['Play', 'You explore and fight with a sword or a bow. Enemies react to what you do.', 'It needs WebGL and a fairly capable device. Older phones will struggle.', null],
    ],
    notes: [
      ['Why a browser version?', 'A link is easier to try than a download, which matters when you want feedback early.'],
      ['Why load it on demand?', 'Game files are large. The portfolio stays quick for everyone who doesn’t play.'],
      ['What is the current scope?', 'A playable early release. The planned levels and bosses aren’t all built yet.'],
    ],
  },
};
if (typeof document !== 'undefined') (() => {
  const $ = (id) => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };

  // Menu on small screens
  const menu = $('menu'), nav = $('links'); menu.onclick = () => { const on = menu.getAttribute('aria-expanded') !== 'true'; menu.setAttribute('aria-expanded', on); nav.classList.toggle('open', on); };
  const shut = () => { menu.setAttribute('aria-expanded', 'false'); nav.classList.remove('open'); }; nav.addEventListener('click', (e) => { if (e.target.closest('a')) shut(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { shut(); menu.focus(); } });

  // Architecture explorer: pick a project, then a step
  const order = ['uptime', 'safeops', 'skycast', 'budgify', 'pixelquest'], tabs = $('archTabs'), line = $('archSteps'); let id = 'uptime', step = 2;
  const roving = (box, sel, go) => box.addEventListener('keydown', (e) => { const list = [...box.querySelectorAll(sel)], i = list.indexOf(document.activeElement), n = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: list.length - 1 }[e.key]; if (i < 0 || n === undefined) return; e.preventDefault(); const t = list[(n + list.length) % list.length]; t.focus(); go(t); });
  function show() {
    const p = PROJECTS[id], s = p.steps[step]; for (const b of tabs.children) { const on = b.dataset.id === id; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; } $('archPanel').setAttribute('aria-labelledby', 'tab-' + id); $('archPanel').dataset.p = id; $('archTitle').textContent = p.flowTitle;
    line.replaceChildren(...p.steps.map(([name], i) => { const li = el('li'), b = el('button', '', name); b.type = 'button'; b.dataset.i = i; b.setAttribute('aria-pressed', i === step); b.onclick = () => { step = i; show(); line.querySelectorAll('button')[i].focus(); }; li.append(b); return li; })); line.style.setProperty('--n', p.steps.length); line.style.setProperty('--i', step);
    $('stepName').textContent = s[0]; $('stepDoes').textContent = s[1]; $('stepFails').textContent = s[2]; const a = $('stepCode'); a.hidden = !s[3]; if (s[3]) { a.href = p.code + s[3]; a.textContent = s[3]; } $('stepNone').hidden = !!s[3];
  }
  for (const k of order) { const b = el('button', '', PROJECTS[k].name); b.type = 'button'; b.id = 'tab-' + k; b.dataset.id = k; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'archPanel'); b.onclick = () => { id = k; step = 0; show(); }; tabs.append(b); } roving(tabs, 'button', (t) => t.click()); roving(line, 'button', () => {}); show();
  for (const a of document.querySelectorAll('[data-arch]')) a.addEventListener('click', () => { id = a.dataset.arch; step = 0; show(); });

  // Demos open in a window and unload when it closes. The page's own demos stay locked in a strict sandbox.
  const box = $('demo'), body = $('demoBody'); let now = null;
  const stop = () => { body.replaceChildren(); body.className = ''; $('demoStop').hidden = true; };
  const frame = () => { const p = PROJECTS[now], f = el('iframe'); if (p.kind === 'game') { f.title = 'PixelQuest 3D, hosted on itch.io'; f.allow = 'autoplay; fullscreen; gamepad'; f.allowFullscreen = true; f.src = 'https://itch.io/embed-upload/21460630?color=333333'; } else { f.title = `${p.name} demo`; f.setAttribute('sandbox', 'allow-scripts allow-forms'); f.src = p.demo; } body.replaceChildren(f); $('demoStop').hidden = p.kind !== 'game'; };
  const ready = () => { const b = el('button', 'btn', 'Load the playtest'), c = el('div', 'poster'), i = el('img'); i.src = PROJECTS.pixelquest.image; i.alt = 'Cover art for PixelQuest 3D, not gameplay'; b.type = 'button'; b.id = 'demoPlay'; b.onclick = frame; c.append(i, el('p', '', 'Cover art, not gameplay. The game is a large download and works best with a keyboard and mouse.'), b); body.replaceChildren(c); $('demoStop').hidden = true; };
  function open(k) {
    now = k; const p = PROJECTS[k]; $('demoName').textContent = p.name; $('demoNote').textContent = p.note; $('demoLink').href = p.external; $('demoLink').textContent = p.kind === 'game' ? 'Open on itch.io' : 'Code'; body.className = p.kind;
    if (p.kind === 'gallery') body.replaceChildren(...[['img/budgify-budget.webp', 'Budgify’s budget screen, with spending by category'], ['img/budgify-events.webp', 'Budgify’s list of events']].map(([s, a]) => { const i = el('img'); i.src = s; i.alt = a; return i; })); else if (p.kind === 'game') ready(); else frame();
    box.showModal(); document.documentElement.classList.add('locked'); $('demoClose').focus();
  }
  for (const b of document.querySelectorAll('[data-open]')) b.onclick = () => open(b.dataset.open); $('demoStop').onclick = () => { ready(); $('demoPlay').focus(); }; $('demoClose').onclick = () => box.close();
  box.addEventListener('close', () => { stop(); now = null; document.documentElement.classList.remove('locked'); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }); if (!document.fullscreenEnabled) $('demoFull').hidden = true; $('demoFull').onclick = () => document.fullscreenElement ? document.exitFullscreen() : box.requestFullscreen().catch(() => {}); document.addEventListener('fullscreenchange', () => { $('demoFull').textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen'; });
  addEventListener('message', (e) => { const f = body.querySelector('iframe[sandbox]'); if (f && e.source === f.contentWindow && e.data?.type === 'demo-close') box.close(); });
})();
