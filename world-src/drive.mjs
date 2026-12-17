// The truck, the things it can bump into, and the camera that follows it.
import { T, M4, Q, V, S, E, K, lerp, clamp, ease } from './world.mjs';
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), TAU = Math.PI * 2;
const START = { x: 3.4, z: 45, yaw: Math.PI };
export const SHOTS = { // how each place is framed when you stop there: angle, tilt, distance, and where to look (local x, height, z)
  uptime: [.30, .47, 43, 0, 4.4, -.5], safeops: [.36, .47, 43, .5, 3.8, -1], skycast: [.42, .44, 42, 0, 4.6, 0], budgify: [.42, .48, 42, 0, 4, 0], pixel: [.16, .34, 42, 0, 5.4, -2],
};

export function truck(city, world) {
  const { scene, live, one, mat } = world, root = new T.Group(), hull = new T.Group(); scene.add(root); root.add(hull);
  const part = (k, p = hull) => { const m = new T.Mesh(city.geo[k], world.matSolid); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  part('truck'); const parcel = part('parcel'); parcel.position.set(0, 2.1, -.8); parcel.rotation.y = .12;
  const wheels = [[-.98, 1.42], [.98, 1.42], [-.98, -1.1], [.98, -1.1]].map(([x, z]) => { const a = new T.Group(); a.position.set(x, .46, z); root.add(a); const m = part('wheel', a); m.rotation.order = 'YXZ'; return { a, m, x, z, y: 0 }; });
  const chains = []; for (let i = 0; i < 9; i++) { const c = part('chain'); c.position.set(-.92 + i * .23, .42, 2.38); chains.push(c); } for (let i = 0; i < 7; i++) { const c = part('chain'); c.position.set(-.84 + i * .28, .44, -2.18); chains.push(c); }
  const beam = new T.Mesh(new T.ConeGeometry(1.5, 7, 20, 1, true).translate(0, -3.5, 0).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { uN: world.U.night }, vertexShader: 'varying float vK; void main() { vK = 1. - position.z / 7.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float vK; uniform float uN; void main() { gl_FragColor = vec4(vec3(1., .85, .55) * vK * vK * .2 * smoothstep(.25, .9, uN), 1.); }' })); const beams = [-.78, .78].map((x) => { const b = beam.clone(); b.position.set(x, .98, 2.3); b.rotation.x = .1; hull.add(b); return b; });

  const c = { x: START.x, z: START.z, yaw: START.yaw, vx: 0, vz: 0, v: 0, steer: 0, spin: 0, y: 0, pitch: 0, roll: 0, vp: 0, vr: 0, bob: 0, vb: 0, bump: 0, road: 1, boost: 0 }, solids = city.head.solids, cells = new Map(), CELL = 8, NONE = [], cellKey = (x, z) => (Math.floor(x / CELL) + 64) * 256 + Math.floor(z / CELL) + 64;
  for (const s of solids) { const r = (s.length === 3 ? s[2] : Math.hypot(s[2], s[3])) + 2.4; for (let i = Math.floor((s[0] - r) / CELL); i <= Math.floor((s[0] + r) / CELL); i++) for (let j = Math.floor((s[1] - r) / CELL); j <= Math.floor((s[1] + r) / CELL); j++) { const k = (i + 64) * 256 + j + 64; cells.has(k) || cells.set(k, []); cells.get(k).push(s); } }
  // Loose objects
  const loose = []; const im = {}; for (const [k, r, h, m] of [['cone', .34, .4, .5], ['crate', .5, .43, 1.6]]) { const a = live.marks[k]; im[k] = world.many(k, a.length); a.forEach((p, i) => loose.push({ k, i, r, h, m, home: [p[0], p[2]], x: p[0], z: p[2], y: city.ground(p[0], p[2]) + h, vx: 0, vy: 0, vz: 0, q: new T.Quaternion().setFromEuler(new T.Euler(0, i * 1.7, 0)), w: new T.Vector3(), still: true })); }
  const drawLoose = (o) => { M4.compose(V.set(0, -o.h, 0).applyQuaternion(o.q).add(S.set(o.x, o.y, o.z)), o.q, S.set(1, 1, 1)); im[o.k].setMatrixAt(o.i, M4); im[o.k].instanceMatrix.needsUpdate = true; }; loose.forEach(drawLoose);
  const homeLoose = () => loose.forEach((o) => { o.x = o.home[0]; o.z = o.home[1]; o.y = city.ground(o.x, o.z) + o.h; o.vx = o.vy = o.vz = 0; o.w.set(0, 0, 0); o.q.setFromEuler(new T.Euler(0, o.i * 1.7, 0)); o.still = true; drawLoose(o); });

  function pushOut(px, pz, r) { // returns how far a circle must move to leave every solid
    let ox = 0, oz = 0; for (const s of cells.get(cellKey(px, pz)) || NONE) { const dx = px + ox - s[0], dz = pz + oz - s[1];
      if (s.length === 3) { const d = Math.hypot(dx, dz), m = s[2] + r; if (d < m && d > 1e-4) { ox += dx / d * (m - d); oz += dz / d * (m - d); } continue; }
      if (Math.abs(dx) > 14 || Math.abs(dz) > 14) continue; const k = Math.cos(s[4]), n = Math.sin(s[4]), lx = dx * k - dz * n, lz = dx * n + dz * k, qx = clamp(lx, -s[2], s[2]), qz = clamp(lz, -s[3], s[3]); let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez); if (d >= r) continue;
      if (d < 1e-4) { const a = s[2] - Math.abs(lx), b = s[3] - Math.abs(lz); if (a < b) { ex = Math.sign(lx) * (a + r); ez = 0; } else { ex = 0; ez = Math.sign(lz) * (b + r); } } else { const g = (r - d) / d; ex *= g; ez *= g; } ox += ex * k + ez * n; oz += -ex * n + ez * k; }
    return [ox, oz];
  }
  const open = (x, z) => city.onBridge(x, z) || (city.land(x, z) > .34 && Math.hypot(city.land(x + .7, z) - city.land(x - .7, z), city.land(x, z + .7) - city.land(x, z - .7)) / 1.4 < 1.15);

  function step(dt, input) {
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); let f = c.vx * fx + c.vz * fz, l = c.vx * fz - c.vz * fx; const top = input.boost ? 25 : 14.5, grass = c.road ? 1 : .84, gas = input.gas;
    const grade = (city.ground(c.x + fx * 1.2, c.z + fz * 1.2) - city.ground(c.x - fx * 1.2, c.z - fz * 1.2)) / 2.4;
    if (gas > .02) f += (f < -.4 ? 30 : (input.boost ? 36 : 17) * (1 - Math.max(0, f) / (top * grass * 1.06))) * gas * dt; else if (gas < -.02) f += (f > .4 ? -30 : -11 * (1 - Math.max(0, -f) / 7)) * -gas * dt; else f -= Math.sign(f) * Math.min(Math.abs(f), (2.2 + Math.abs(f) * .75) * dt);
    if (input.brake) f -= Math.sign(f) * Math.min(Math.abs(f), 34 * dt); if (f > top * grass) f = lerp(f, top * grass, ease(dt, 2.6)); c.boost = lerp(c.boost, input.boost && gas > 0 && f > 1 ? 1 : 0, ease(dt, input.boost ? 7 : 4)); if (Math.abs(f) > .2 || Math.abs(gas) > .02) f -= clamp(grade, -.6, .6) * 7 * dt;
    c.steer = lerp(c.steer, input.steer * lerp(.62, .3, clamp(Math.abs(f) / 18, 0, 1)), ease(dt, 9)); c.yaw = wrap(c.yaw - clamp(f * Math.tan(c.steer) / 2.05, -2.7, 2.7) * dt);
    l *= Math.exp(-dt * (input.brake ? 2.4 : input.boost ? 4.2 : c.road ? 7.5 : 5)); const gx = Math.sin(c.yaw), gz = Math.cos(c.yaw); c.vx = gx * f + gz * l; c.vz = gz * f - gx * l; const before = f;
    let nx = c.x + c.vx * dt, nz = c.z + c.vz * dt;
    // Keep to dry, drivable land, sliding along the edge rather than stopping dead
    const probe = (x, z) => open(x + gx * 1.75, z + gz * 1.75) && open(x - gx * 1.6, z - gz * 1.6) && open(x, z); if (!probe(nx, nz) && probe(c.x, c.z)) { if (probe(nx, c.z)) { nz = c.z; c.vz *= -.12; } else if (probe(c.x, nz)) { nx = c.x; c.vx *= -.12; } else { nx = c.x; nz = c.z; c.vx *= -.25; c.vz *= -.25; } if (Math.abs(before) > 5) c.bump = Math.max(c.bump, .25); }
    for (let n = 0; n < 2; n++) for (const o of [1.2, -1.15]) { const [ox, oz] = pushOut(nx + gx * o, nz + gz * o, 1.08), d = Math.hypot(ox, oz); if (d < 1e-4) continue; nx += ox; nz += oz; const ux = ox / d, uz = oz / d, into = c.vx * ux + c.vz * uz; if (into < 0) { c.vx -= ux * into * 1.28; c.vz -= uz * into * 1.28; if (into < -2.5) { c.bump = Math.max(c.bump, Math.min(1, -into / 14)); c.vb += into * .1; } const side = (gx * uz - gz * ux) * (o > 0 ? 1 : -1); c.yaw += side * Math.min(.02, -into * .004); } }
    if (!open(nx, nz) && open(c.x, c.z)) { nx = c.x; nz = c.z; c.vx *= .4; c.vz *= .4; }
    c.x = nx; c.z = nz; c.v = c.vx * gx + c.vz * gz; c.slip = c.vx * gz - c.vz * gx; c.spin += c.v * dt / .46;
    // Suspension: body follows the wheels on springs, leans in corners and dips under braking
    const hs = wheels.map((w) => city.ground(c.x + gz * w.x + gx * w.z, c.z - gx * w.x + gz * w.z)); wheels.forEach((w, i) => { w.h = hs[i]; }); const y = (hs[0] + hs[1] + hs[2] + hs[3]) / 4, gp = Math.atan2(hs[2] + hs[3] - hs[0] - hs[1], 2 * 2.52), gr = Math.atan2(hs[1] + hs[3] - hs[0] - hs[2], 2 * 1.96);
    c.ground = y; if (c.y === 0) c.y = y; const acc = (c.v - (c.pv ?? c.v)) / dt; c.pv = c.v; const tp = gp - clamp(acc * .0042, -.085, .085), tr = gr - clamp(c.v * Math.tan(c.steer) * Math.abs(c.v) * .0042, -.13, .13) ;
    c.vp += ((tp - c.pitch) * 150 - c.vp * 15) * dt; c.pitch += c.vp * dt; c.vr += ((tr - c.roll) * 130 - c.vr * 12) * dt; c.roll += c.vr * dt; c.vb += ((y - c.y) * 210 - c.vb * 19) * dt; c.y += c.vb * dt; c.y = clamp(c.y, y - .16, y + .5); c.bump = Math.max(0, c.bump - dt * 2.4);
    for (const o of loose) {
      for (const k of [1.2, -1.1]) { const dx = o.x - (c.x + gx * k), dz = o.z - (c.z + gz * k), d = Math.hypot(dx, dz), m = 1.1 + o.r; if (d < m && o.y - city.ground(o.x, o.z) < 1.9) { const ux = dx / (d || 1), uz = dz / (d || 1), rel = Math.max(0, (c.vx - o.vx) * ux + (c.vz - o.vz) * uz); o.x += ux * (m - d); o.z += uz * (m - d); if (rel > .3) { if (o.still || rel > 3) c.knock = { k: o.k, rel }; o.still = false; o.vx += ux * rel * 1.25 + c.vx * .15; o.vz += uz * rel * 1.25 + c.vz * .15; o.vy += Math.min(6, rel * .42 / o.m ** .5); o.w.set(o.vz, (Math.random() - .5) * 4, -o.vx).multiplyScalar(1.5 / o.m ** .3); c.vx -= ux * rel * .05 * o.m; c.vz -= uz * rel * .05 * o.m; } } }
      if (o.still) continue; const [ox, oz] = pushOut(o.x, o.z, o.r); if (ox || oz) { const d = Math.hypot(ox, oz), ux = ox / d, uz = oz / d, n = o.vx * ux + o.vz * uz; o.x += ox; o.z += oz; if (n < 0) { o.vx -= 1.4 * n * ux; o.vz -= 1.4 * n * uz; } }
      o.vy -= 19 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const a = o.w.length(); if (a > .01) o.q.premultiply(Q.setFromAxisAngle(V.copy(o.w).divideScalar(a), a * dt)); V.set(0, 1, 0).applyQuaternion(o.q); const rest = lerp(o.r * (o.k === 'cone' ? .78 : .86), o.h, Math.abs(V.y)), g = city.ground(o.x, o.z) + rest;
      if (o.y < g) { o.y = g; o.vy = o.vy < -2 ? -o.vy * .32 : 0; const fr = Math.exp(-dt * 3.4); o.vx *= fr; o.vz *= fr; o.w.multiplyScalar(Math.exp(-dt * 4.5)); if (o.k === 'crate') { const best = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => new T.Vector3(...v).applyQuaternion(o.q)).sort((a, b) => Math.abs(b.y) - Math.abs(a.y))[0]; V.set(0, Math.sign(best.y), 0); o.q.slerp(new T.Quaternion().setFromUnitVectors(best, V).multiply(o.q), ease(dt, 7)); } else if (Math.abs(V.y) < .97 || a > 1) { const ax = new T.Vector3(0, 1, 0).applyQuaternion(o.q); if (Math.abs(ax.y) < .93) { const fl = ax.clone().setY(.16).normalize(); o.q.slerp(new T.Quaternion().setFromUnitVectors(ax, fl).multiply(o.q), ease(dt, 8)); } } if (Math.hypot(o.vx, o.vz) < .06 && a < .08 && Math.abs(o.vy) < .1) { o.still = true; o.vx = o.vz = 0; } } o.y < -1 && (o.still = true); drawLoose(o);
    }
  }
  let sway = 0, vs = 0, last = 0, puffT = 0, fireT = 0;
  function pose(t, dt) {
    root.position.set(c.x, c.ground, c.z); root.rotation.set(0, c.yaw, 0); hull.position.y = c.y - c.ground + Math.abs(c.v) * .0007 * Math.sin(t * 31); hull.rotation.set(c.pitch, 0, c.roll, 'YXZ'); const gx = Math.sin(c.yaw), gz = Math.cos(c.yaw);
    wheels.forEach((w, i) => { w.a.position.y = .46 + clamp(w.h - c.ground, -.24, .24); w.m.rotation.set(c.spin, i < 2 ? -c.steer : 0, 0); });
    vs += (-(c.v - last) * 5 - sway * 60 - vs * 3.2) * Math.min(dt, .033); sway += vs * Math.min(dt, .033); last = c.v; chains.forEach((k, i) => { k.rotation.x = clamp(sway * .5 + Math.sin(t * 7 + i) * .03 * Math.min(1, Math.abs(c.v)), -.9, .9); k.rotation.z = Math.sin(t * 5 + i * .8) * .05 * Math.min(1, Math.abs(c.v)) - c.roll * 2; });
    if (c.boost > .3 && (fireT += dt) > .03) { fireT = 0; for (const s of [-.55, .55]) { live.puff(c.x - gx * 2.35 + gz * s, c.ground + .5, c.z - gz * 2.35 - gx * s, [1, .62, .26], .42 * c.boost, .25); live.puff(c.x - gx * 2.8 + gz * s, c.ground + .55, c.z - gz * 2.8 - gx * s, [.93, .9, .86], .6, .9); } }
    if ((puffT += dt) > .045 && (Math.abs(c.v) > 5 && !c.road || Math.abs(c.slip || 0) > 1.6)) { puffT = 0; const col = c.z < -52 ? [.35, .33, .48] : [.86, .76, .58]; for (const s of [-.9, .9]) live.puff(c.x - gx * 1.5 + gz * s, c.ground + .2, c.z - gz * 1.5 - gx * s, col, .62); }
  }
  const reset = (p = START) => { Object.assign(c, { x: p.x, z: p.z, yaw: p.yaw, vx: 0, vz: 0, v: 0, pv: 0, steer: 0, pitch: 0, roll: 0, vp: 0, vr: 0, vb: 0, bump: 0, boost: 0, slip: 0, y: city.ground(p.x, p.z) }); step(1e-4, { gas: 0, steer: 0 }); };
  return { c, step, pose, reset, home: homeLoose, root, loose, pushOut, open, beams };
}

const E2 = new T.Vector3();
export function rig(camera, city) {
  const r = { az: .5, az0: .5, pitch: .62, dist: 40, x: 3, y: 3, z: 40, orbit: 0, tilt: 0, idle: 9, arrive: 1, shot: null, shift: [0, 0], mode: 'intro', snap: true, t: 0 }, want = {};
  r.drag = (dx, dy) => { r.orbit = clamp(r.orbit - dx * .0052, -1.5, 1.5); r.tilt = clamp(r.tilt + dy * .0032, -.26, .42); r.idle = 0; };
  r.update = (dt, t, car, o) => {
    const tall = o.h > o.w, wide = clamp(o.w / o.h, .45, 2), far = tall ? lerp(1.62, 1.12, (wide - .45) / .55) : lerp(1.1, .96, (wide - 1)); r.idle += dt; if (r.idle > 2.2 && Math.abs(car.v) > 1.5) { r.orbit = lerp(r.orbit, 0, ease(dt, 1.5)); r.tilt = lerp(r.tilt, 0, ease(dt, 1.5)); }
    let k = 4.2; if (r.mode === 'intro') { Object.assign(want, { az: .56 + (o.still ? 0 : Math.sin(t * .07) * .3), pitch: tall ? .62 : .5, dist: tall ? 290 : clamp(152 * o.h / (.536 * .97 * o.room), 190, 330), x: 1, y: 2, z: -9 }); k = 1.5; }
    else {
      const v = Math.abs(car.v), id = r.shot || o.near, sh = id && SHOTS[id]; Object.assign(want, { az: .5, pitch: .63, dist: 33 + Math.min(v, 15) * .34, x: car.x + car.vx * .36, y: car.ground + 1.4, z: car.z + car.vz * .36 });
      if (sh) { const p = city.head.places[id], a = r.shot ? 1 : clamp(1 - v / 7, 0, 1) * .8, c = Math.cos(p.yaw), s = Math.sin(p.yaw), tx = p.x + sh[3] * c + sh[5] * s, tz = p.z - sh[3] * s + sh[5] * c; want.az = lerp(want.az, sh[0], a); want.pitch = lerp(want.pitch, sh[1], a); want.dist = lerp(want.dist, sh[2], a); want.x = lerp(want.x, tx, a * .82); want.y = lerp(want.y, p.h + sh[4], a); want.z = lerp(want.z, tz, a * .82); k = r.shot ? 2.1 : lerp(4.2, 1.9, a); }
      want.dist *= far;
    }
    const e = r.snap ? 1 : ease(dt, k), e2 = r.snap ? 1 : ease(dt, r.mode === 'intro' ? 1.4 : 2.3); r.snap = false; for (const q of ['x', 'y', 'z']) r[q] = lerp(r[q], want[q], e); r.az0 = lerp(r.az0, want.az, e2); r.pitch = lerp(r.pitch, want.pitch, e2); r.dist = lerp(r.dist, want.dist, e2);
    const az = r.az0 + r.orbit, pitch = clamp(r.pitch + r.tilt, .16, 1.15); let d = r.dist, cx, cy, cz; for (let i = 0; i < 4; i++) { cx = r.x + Math.sin(az) * Math.cos(pitch) * d; cz = r.z + Math.cos(az) * Math.cos(pitch) * d; cy = r.y + Math.sin(pitch) * d; if (cy > city.land(cx, cz) + 2.5) break; d *= .86; }
    const b = o.still ? 0 : car.bump * .22 + car.boost * .022; camera.position.set(cx + Math.sin(t * 61) * b, cy + Math.cos(t * 73) * b, cz); camera.lookAt(r.x, r.y, r.z);
    if (r.arrive < 1) { if (r.mode !== 'intro') { r.arrive = 1; r.cut = r.seen && { ...r.seen, k: 0 }; } else { r.arrive = Math.min(1, r.arrive + dt / 3.4); const k = r.arrive < .5 ? 4 * r.arrive ** 3 : 1 - (2 - 2 * r.arrive) ** 3 / 2; camera.position.lerpVectors(V.set(13.5, 19.5, 110), S.copy(camera.position), k); camera.lookAt(E2.set(lerp(3.2, r.x, k), lerp(8.2, r.y, k), lerp(30, r.z, k))); r.seen = { p: camera.position.clone(), l: E2.clone() }; } }
    if (r.cut) { r.cut.k = Math.min(1, r.cut.k + dt / .9); const k = r.cut.k * r.cut.k * (3 - 2 * r.cut.k); camera.position.lerpVectors(r.cut.p, S.copy(camera.position), k); camera.lookAt(E2.set(r.x, r.y, r.z).lerpVectors(r.cut.l, V.set(r.x, r.y, r.z), k)); if (k === 1) r.cut = null; } // interrupted: glide, don't jump
    const fov = 30 + (o.still ? 0 : car.boost * 6.5); if (Math.abs(camera.fov - fov) > .02) { camera.fov = fov; camera.updateProjectionMatrix(); }
    const sx = o.shift[0], sy = o.shift[1]; r.shift[0] = lerp(r.shift[0], sx, ease(dt, 5)); r.shift[1] = lerp(r.shift[1], sy, ease(dt, 5)); if (Math.abs(r.shift[0]) + Math.abs(r.shift[1]) > .5) camera.setViewOffset(o.w, o.h, r.shift[0], r.shift[1], o.w, o.h); else if (camera.view?.enabled) camera.clearViewOffset();
  };
  return r;
}
export { wrap, START };
