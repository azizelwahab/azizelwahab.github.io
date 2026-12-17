// Takes the project text from the professional portfolio's script, so both pages always say the same thing.
import { readFileSync, writeFileSync } from 'fs';
const src = readFileSync(new URL('../main.js', import.meta.url), 'utf8'), a = src.indexOf('const PROJECTS = {'), z = src.indexOf('\n};', a);
const P = new Function(src.slice(a, z + 3).replace('const PROJECTS =', 'return'))();
const extra = {
  uptime: { place: 'uptime', solves: 'Finds out that a service is down before its users do, without crying wolf over one bad request.', tip: 'Drive onto the red button to knock the service over.' },
  safeops: { place: 'safeops', solves: 'Keeps a safety hazard from being forgotten: every report gets an owner, a fix and a second person who checks it.', tip: 'Follow the four signs: report, assess, fix, verify.' },
  skycast: { place: 'skycast', solves: 'Turns a city name into a forecast, and stays honest when the weather service cannot be reached.', tip: 'It rains up here. That part is not live data.' },
  budgify: { place: 'budgify', solves: 'Puts an event’s budget, vendors and bookings in one desktop application.', tip: 'The bars by the tent are a budget, split four ways.' },
  pixelquest: { place: 'pixel', solves: 'A fantasy action game I’m building in Unity. The early playtest runs in the browser.', tip: 'The portal is where the game starts.' },
};
const order = ['uptime', 'safeops', 'skycast', 'budgify', 'pixelquest'];
writeFileSync(new URL('./projects.json', import.meta.url), JSON.stringify(order.map((id) => ({ id, ...extra[id], name: P[id].name, image: P[id].image, kind: P[id].kind, demo: P[id].demo || null, about: P[id].description, chips: P[id].chips, link: P[id].external, note: P[id].note, flowTitle: P[id].flowTitle, steps: P[id].steps, notes: P[id].notes })), null, 1));
