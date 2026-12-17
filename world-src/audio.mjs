// What Backend City sounds like, moment to moment: where you are, what the sky does, and what the truck does.
import { Sound } from './sound.mjs';
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ease = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const TOPS = [5.2, 10, 16, 26]; // speed at the top of each gear
export function cityAudio(city, live, places, cam, c) {
  const Y = {}; Y.island = Sound.layer('island', 'music', { keep: 1 }); Y.portal = Sound.layer('portal', 'music', { far: 1 }); for (const k of ['uptime', 'safeops', 'skycast', 'budgify']) Y[k] = Sound.layer(k, 'fx', { pan: 1, far: 1 }); for (const k of ['sea', 'night', 'wind', 'rain']) Y[k] = Sound.layer(k, 'fx', { far: k === 'rain' || k === 'night' }); Y.engine = Sound.layer('engine', 'fx', { tone: 1 }); Y.turbo = Sound.layer('turbo', 'fx'); Y.chains = Sound.layer('chains', 'fx');
  let slow = 9, quick = 0, gear = 0, rpm = 0, rest = 9, bump = 0, hitT = 0, boostT = 9, boosted = false, coast = .5, first = 0; const seen = {};
  const panTo = (x, z) => { const a = cam.az0 + cam.orbit, dx = x - c.x, dz = z - c.z; return clamp((dx * Math.cos(a) - dz * Math.sin(a)) / 34, -.8, .8); };
  live.strike = () => Sound.play('thunder', { gain: .9, pan: Math.random() * .8 - .4 });
  return { Y, get gear() { return gear; }, get rpm() { return rpm; },
    tick(dt, input, o) { // o: driving, reading, near
      if (!Sound.on || !Sound.running) { bump = c.bump; c.knock = null; slow = 9; return; } first += dt; hitT += dt; boostT += dt; const v = Math.abs(c.v), open = Math.min(1, first / 5); // the world fades in over a few seconds
      if ((slow += dt) > .12) { slow = 0; const intro = !o.driving, P = places.pixel, por = intro ? 0 : 1 - ease(17, 44, Math.hypot(c.x - P.x, c.z - P.z)), wx = live.wx;
        if (!intro) { let n = 0; for (let i = 0; i < 8; i++) if (city.land(c.x + Math.sin(i * .785) * 15, c.z + Math.cos(i * .785) * 15) < .3) n++; coast = n / 8; } else coast = .7; const dark = live.night?.() ?? 0, calm = 1 - .55 * clamp(wx.rain + wx.storm);
        Y.island.set((1 - por) * open, 1.1); Y.portal.set(por * open, 1.1); Y.sea.set((.28 + .72 * coast) * (1 - .5 * dark) * open * (1 - .6 * por) * calm, .9); Y.night.set(dark > .45 ? ease(.45, .9, dark) * calm * open * (1 - por * .7) : 0, 1.4);
        Y.wind.set(clamp((wx.wind - .14) * 1.25 + wx.snow * .25 + (o.driving ? ease(11, 25, v) * .22 : 0)) * open, .8); Y.rain.set(Math.max(wx.rain, live.mix.skycast * live.local * .4) * open, 1);
        for (const k of ['uptime', 'safeops', 'skycast', 'budgify']) { const p = places[k], d = intro ? 99 : Math.hypot(c.x - p.x, c.z - p.z), g = 1 - ease(10, 36, d); if (d < 42 && d >= 36) Sound.load(k); Y[k].set(g * open, .7, panTo(p.x, p.z)); } }
      if ((quick += dt) > .033) { quick = 0; const run = o.driving && !o.reading; rest = v < .4 && !input.gas ? rest + .033 : 0; while (gear < 3 && v > TOPS[gear] * .97) gear++; while (gear && v < TOPS[gear - 1] * .78) gear--; const want = clamp(v / TOPS[gear]) * .8 + Math.abs(input.gas) * .12 + (c.boost > .2 ? .1 : 0); rpm += (want - rpm) * .28;
        Y.engine.speed(.82 + rpm * 1.75 + gear * .07); if (Y.engine.tone) Y.engine.tone.frequency.setTargetAtTime(500 + rpm * 1500 + Math.abs(input.gas) * 900, Sound.ctx.currentTime, .06); Y.engine.set(run ? rest > 6 ? .1 : .3 + rpm * .42 + Math.abs(input.gas) * .16 : 0, .12); Y.turbo.set(run && c.boost > .05 ? c.boost * (.35 + v / 25 * .5) : 0, .1); Y.chains.set(run && v > 1.2 ? clamp(v / 22) * .4 + Math.min(.4, Math.abs(c.slip || 0) * .08) : 0, .12); }
      if (!o.driving || o.reading) { bump = c.bump; c.knock = null; return; }
      if (c.boost > .2 && !boosted) { boosted = true; if (boostT > 1.2) { boostT = 0; Sound.play('boost', { gain: .75 }); } } else if (c.boost < .08) boosted = false;
      if (c.bump > bump + .03 && hitT > .16) { hitT = 0; const f = clamp(c.bump * 1.1, .12, 1); Sound.play('bump', { gain: f, rate: 1.16 - f * .28 + Math.random() * .06 }); } bump = c.bump;
      if (c.knock) { const { k, rel } = c.knock; c.knock = null; if (rel > 1.2) Sound.play(k === 'cone' ? 'cone' : 'crate', { gain: clamp(rel / 13, .15, .9), rate: .92 + Math.random() * .2 }); } },
    arrive(id) { const t = performance.now(); if (id && t - (seen[id] || -1e9) > 25000) { seen[id] = t; Sound.play('arrive', { gain: .6 }); } } };
}
