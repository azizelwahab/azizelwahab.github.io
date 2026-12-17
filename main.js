'use strict';

const PROJECTS = {
  uptime: {
    name: 'Uptime Monitor', num: '01', image: 'img/uptime.webp', kind: 'sim',
    demo: 'demos/uptime-monitor.html',
    description: 'A backend monitoring project exploring scheduled checks, failure thresholds, incidents and alert delivery. The in-page experience is a browser simulation, not a running production backend.',
    chips: ['Node.js', 'Express', 'PostgreSQL', 'MongoDB', 'Redis', 'BullMQ'],
    external: 'https://github.com/azizelwahab/Uptime-Monitor', externalLabel: 'View repository ↗',
    note: 'Known backend limitation: alerts can be lost during a prolonged delivery outage. A fix has been tested but is not merged.',
    button: 'Run Uptime Monitor simulation ↗',
    flowTitle: 'How failed checks become an alert',
    flowIntro: 'A check, a threshold, an incident and a delivery system — each with its own failure modes.',
    steps: [
      ['Check', 'A worker makes a scheduled request. Address validation reduces SSRF risk.'],
      ['Count', 'Failed responses accumulate; one failure alone is not an incident.'],
      ['Open', 'The third consecutive failure opens an incident, using transaction controls.'],
      ['Record', 'Incident and alert-outbox records are persisted together.'],
      ['Deliver', 'A dispatcher attempts email or a signed webhook. An outage can still interrupt delivery.']
    ],
    notes: [
      ['Why use a worker?', 'Network checks may take time. A worker keeps monitoring tasks separate from interactive API requests.'],
      ['Why an outbox?', 'Saving alert intent alongside an incident avoids losing the intent if the process crashes before queueing delivery.'],
      ['What remains unsolved?', 'A prolonged delivery outage can still cause an alert to be lost. The repair is not merged into the source.']
    ]
  },
  safeops: {
    name: 'SafeOps', num: '02', image: 'img/safeops.webp', kind: 'sim', demo: 'demos/safeops.html',
    description: 'A safety-management application covering hazards, risk assessments and corrective actions across roles. This interactive portfolio version demonstrates the workflow in the browser.',
    chips: ['Node.js', 'Express', 'PostgreSQL', 'Prisma', 'JWT', 'RBAC'],
    external: 'https://github.com/azizelwahab/SafeOps-Public', externalLabel: 'View project ↗',
    note: 'Portfolio demo is simulated. The full application is not represented as a public production deployment.',
    button: 'Run SafeOps workflow ↗',
    flowTitle: 'How a hazard becomes a verified fix',
    flowIntro: 'An issue moves from reporting through review, responsibility and verification.',
    steps: [
      ['Report', 'An employee describes a safety hazard within their organization.'],
      ['Assess', 'An authorized reviewer evaluates risk and records the decision.'],
      ['Assign', 'A corrective action gets an owner and a tracked status.'],
      ['Resolve', 'The assigned work is completed and evidence can be supplied.'],
      ['Verify', 'An authorized role reviews the resolution before closure.']
    ],
    notes: [
      ['Why use roles?', 'Employees, Safety Officers and Administrators need different access to sensitive operations.'],
      ['Why organization scope?', 'Records and permissions must not leak between separate organizations.'],
      ['What does the demo prove?', 'It demonstrates intended roles and transitions, not that a live hosted backend is processing these actions.']
    ]
  },
  skycast: {
    name: 'SkyCast', num: '03', image: 'img/skycast.webp', kind: 'sim', demo: 'demos/skycast.html',
    description: 'A weather dashboard and API project using Open-Meteo. The demo tries live requests and clearly labels sample data when the upstream service cannot be reached.',
    chips: ['Node.js', 'Express', 'Open-Meteo', 'Caching', 'Validation'],
    external: 'https://github.com/azizelwahab/SkyCast', externalLabel: 'View repository ↗',
    note: 'Live weather is dependent on third-party availability. Saved locations inside this sandbox do not persist across demo sessions.',
    button: 'Explore SkyCast ↗',
    flowTitle: 'How a city search becomes a forecast',
    flowIntro: 'A location request moves through validation, lookup, caching and an honest fallback.',
    steps: [
      ['Search', 'A visitor enters a city or selects a location.'],
      ['Validate', 'Inputs are checked before requesting the external service.'],
      ['Request', 'The app asks Open-Meteo for location and forecast data.'],
      ['Cache', 'Repeat requests can reuse responses when appropriate.'],
      ['Display', 'Live data is labelled; unavailable requests use clearly marked samples.']
    ],
    notes: [
      ['Why validate?', 'Checking requests early makes errors clearer and protects backend endpoints from misuse.'],
      ['Why cache?', 'Caching can reduce repeated network calls and smooth out brief service disruptions.'],
      ['What is simulated?', 'When live weather fails, sample data is shown with an explicit label rather than presented as live.']
    ]
  },
  pixelquest: {
    name: 'PixelQuest 3D', num: '04', image: 'img/pixelquest.webp', kind: 'game',
    description: 'An in-development Unity fantasy dungeon game. The public browser playtest is hosted on itch.io; the game loads here only when you click Play.',
    chips: ['Unity', 'C#', 'WebGL', 'Game systems'],
    external: 'https://azizelwahab.itch.io/pixelquest-3d-phoenix-playtest', externalLabel: 'Open itch.io ↗',
    note: 'Early playtest, not a finished 11-level release. Actual gameplay performance varies by browser and device.',
    button: 'Play PixelQuest WebGL ↗',
    flowTitle: 'How the PixelQuest playtest works',
    flowIntro: 'Input, hero state, combat rules and a WebGL release form the game loop.',
    steps: [
      ['Launch', 'The browser loads an itch.io-hosted Unity WebGL build on request.'],
      ['Control', 'Keyboard and mouse input drive movement, camera and combat actions.'],
      ['Switch', 'Party systems manage hero styles and active abilities.'],
      ['Fight', 'Enemies and boss encounters respond to combat states and attacks.'],
      ['Review', 'Builds are tested and iterated; the full game remains in development.']
    ],
    notes: [
      ['Why WebGL?', 'It makes an early build accessible through a link, with browser and hardware limitations.'],
      ['Why load on demand?', 'Unity files can be large; the portfolio remains lightweight until the visitor opts in.'],
      ['What is the current scope?', 'A playable early release exists on itch.io. Do not confuse it with a completed campaign.']
    ]
  },
  budgify: {
    name: 'Budgify', num: '05', image: 'img/budgify-budget.webp', kind: 'gallery',
    description: 'A Java Swing desktop project exploring event budgeting, vendor management and object-oriented application structure. Browse screenshots in the portfolio.',
    chips: ['Java', 'Swing', 'OOP', 'Serialization'],
    external: 'https://github.com/azizelwahab/Budgify', externalLabel: 'View repository ↗',
    note: 'Desktop Java application. This website shows screenshots; it does not claim to run Java Swing in the browser.',
    button: 'Explore Budgify screenshots ↗',
    flowTitle: 'How an event becomes a managed budget',
    flowIntro: 'A desktop workflow for planning an event and tracking its associated costs.',
    steps: [
      ['Create', 'A user begins an event plan with basic information.'],
      ['Budget', 'Expected costs and spending limits are recorded.'],
      ['Choose', 'Vendors or services are evaluated for the event.'],
      ['Manage', 'Budget and booking details are updated in the application.'],
      ['Review', 'The user reviews planning details before the event.']
    ],
    notes: [
      ['Why Java Swing?', 'A desktop UI helps practise object-oriented modelling and event-driven interactions.'],
      ['Why validation?', 'Checking user input keeps budgeting data consistent and understandable.'],
      ['Is this a web demo?', 'No. The website provides screenshots and the repository link for the Java project.']
    ]
  }
};

const $ = (id) => document.getElementById(id);
const WORKFLOW_ORDER = ['uptime', 'safeops', 'skycast', 'pixelquest', 'budgify'];

// Navigation menu, with explicit expanded state for mobile users.
const menuToggle = $('menuToggle'), nav = $('navLinks');
menuToggle.addEventListener('click', () => {
  const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!expanded));
  nav.classList.toggle('open', !expanded);
});
nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  nav.classList.remove('open'); menuToggle.setAttribute('aria-expanded','false');
}));

// Responsive workflow switcher: each project has its own steps and decisions.
const flowSelect = $('flowProject');
WORKFLOW_ORDER.forEach((id) => {
  const option = document.createElement('option'); option.value = id; option.textContent = PROJECTS[id].name;
  flowSelect.append(option);
});
function renderFlow(id) {
  const project = PROJECTS[id];
  if (!project) return;
  flowSelect.value = id;
  $('flowTitle').textContent = project.flowTitle;
  $('flowIntro').textContent = project.flowIntro;
  $('flowSteps').replaceChildren(...project.steps.map(([title, info], i) => {
    const step = document.createElement('div'); step.className = 'flow-step';
    const n = document.createElement('span'); n.className = 'flow-number'; n.textContent = String(i + 1).padStart(2, '0');
    const h = document.createElement('h4'); h.textContent = title;
    const p = document.createElement('p'); p.textContent = info;
    step.append(n, h, p); return step;
  }));
  $('flowNotes').replaceChildren(...project.notes.map(([heading, copy]) => {
    const box = document.createElement('article'), h = document.createElement('h4'), p = document.createElement('p');
    h.textContent = heading; p.textContent = copy; box.append(h, p); return box;
  }));
  const link = $('flowLink'); link.href = project.external;
  link.textContent = project.kind === 'game' ? 'View the playtest ↗' : 'Explore the project ↗';
}
flowSelect.addEventListener('change', () => renderFlow(flowSelect.value));
renderFlow('uptime');

// On-demand project overlay. Every interaction and demo is usable without 3D/WebGL.
const modal = $('projectModal'), modalDialog = modal.querySelector('.modal-dialog');
let activeProject = null, previousFocus = null;
function stopDemo() {
  const mount = $('modalMount');
  mount.replaceChildren(); mount.hidden = true;
  $('modalPrompt').hidden = false;
  $('modalStop').hidden = true;
  modal.classList.remove('modal-full');
  $('modalFullscreen').textContent = 'Full screen ↗';
}
function closeProject() {
  if (modal.hidden) return;
  stopDemo(); modal.hidden = true; document.body.classList.remove('modal-open');
  activeProject = null;
  if (previousFocus && previousFocus.isConnected) previousFocus.focus();
}
function openProject(id) {
  const p = PROJECTS[id]; if (!p) return;
  previousFocus = document.activeElement; activeProject = id;
  stopDemo();
  $('modalKicker').textContent = `${p.num} / 05 — SELECTED PROJECT`;
  $('modalTitle').textContent = p.name; $('modalDescription').textContent = p.description;
  $('modalChips').replaceChildren(...p.chips.map(t => { const span=document.createElement('span');span.textContent=t;return span;}));
  $('modalPoster').src = p.image; $('modalPoster').alt = `${p.name} preview`;
  $('modalLaunch').textContent = p.button;
  $('modalDisclaimer').textContent = p.kind === 'sim' ? 'Interactive browser simulation — not a production backend' : p.kind === 'game' ? 'Official itch.io Unity WebGL playtest' : 'Desktop project screenshots';
  $('modalNote').textContent = p.note;
  $('modalExternal').href = p.external; $('modalExternal').textContent = p.externalLabel;
  modal.hidden = false; document.body.classList.add('modal-open');
  $('modalClose').focus();
}
for (const btn of document.querySelectorAll('[data-open]')) btn.addEventListener('click', () => openProject(btn.dataset.open));
$('modalClose').addEventListener('click', closeProject);
modal.querySelector('.modal-shade').addEventListener('click', closeProject);
$('modalStop').addEventListener('click', stopDemo);
$('modalLaunch').addEventListener('click', () => {
  const p = PROJECTS[activeProject]; if (!p) return;
  const mount = $('modalMount'); mount.replaceChildren();
  if (p.kind === 'gallery') {
    const gallery = document.createElement('div'); gallery.className = 'budgify-gallery';
    for (const [url, alt] of [['img/budgify-budget.webp','Budgify event budgeting screen'],['img/budgify-events.webp','Budgify events overview screen']]) {
      const img = document.createElement('img'); img.src = url; img.alt = alt; gallery.append(img);
    }
    mount.append(gallery);
  } else {
    const frame = document.createElement('iframe');
    frame.title = p.kind === 'game' ? 'PixelQuest 3D Unity WebGL game hosted by itch.io' : `${p.name} portfolio simulation`;
    frame.allow = p.kind === 'game' ? 'autoplay; fullscreen; gamepad' : '';
    if (p.kind === 'game') {
      frame.src = 'https://itch.io/embed-upload/21460630?color=333333';
      frame.allowFullscreen = true;
    } else {
      frame.src = p.demo;
      // Intentionally do not allow same-origin or modals for internal demos.
      frame.setAttribute('sandbox', 'allow-scripts allow-forms');
    }
    mount.append(frame);
  }
  $('modalPrompt').hidden = true; mount.hidden = false;
  $('modalStop').hidden = false;
});
$('modalFullscreen').addEventListener('click', () => {
  if (modal.hidden) return;
  modal.classList.toggle('modal-full');
  $('modalFullscreen').textContent = modal.classList.contains('modal-full') ? 'Exit full screen ↙' : 'Full screen ↗';
});
// Keyboard Escape and focus containment for the modal dialog.
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modal.hidden) { e.preventDefault(); closeProject(); return; }
  if (e.key !== 'Tab' || modal.hidden) return;
  const nodes = [...modalDialog.querySelectorAll('button:not([hidden]):not([disabled]), a[href]:not([hidden]), select:not([disabled])')].filter(el=>el.getClientRects().length);
  if (!nodes.length) return;
  const first = nodes[0], last = nodes[nodes.length - 1];
  if (e.shiftKey && document.activeElement === first) {e.preventDefault();last.focus();}
  else if (!e.shiftKey && document.activeElement === last) {e.preventDefault();first.focus();}
});
