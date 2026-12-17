// Builds the whole city once: models, land, shading and colliders. Run: node bake.mjs
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { gzipSync } from 'fflate';
import { writeFileSync, mkdirSync } from 'fs';
import * as L from './layout.mjs';
import { Build, C } from './kit.mjs';
import * as D from './districts.mjs';
import { PROPS } from './props.mjs';
import { body, parcel, wheel, chain } from './truck.mjs';

const OUT = new URL('../world/', import.meta.url).pathname; mkdirSync(OUT, { recursive: true });
const FAST = process.argv.includes('--fast'), t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);
const TEX = { x0: -78, z0: -98, size: 160 }, GRID = { x0: -78, z0: -98, n: 161 };

// ---- heights
const H = new Float32Array(GRID.n * GRID.n); for (let j = 0; j < GRID.n; j++) for (let i = 0; i < GRID.n; i++) H[j * GRID.n + i] = L.height(GRID.x0 + i, GRID.z0 + j);
const hAt = (x, z) => { const u = L.clamp(x - GRID.x0, 0, GRID.n - 1.001), v = L.clamp(z - GRID.z0, 0, GRID.n - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, g = (p, q) => H[(j + q) * GRID.n + i + p]; return a + b < 1 ? g(0, 0) + (g(1, 0) - g(0, 0)) * a + (g(0, 1) - g(0, 0)) * b : g(1, 1) + (g(0, 1) - g(1, 1)) * (1 - a) + (g(1, 0) - g(1, 1)) * (1 - b); };
const slope = (x, z) => Math.hypot(hAt(x + .8, z) - hAt(x - .8, z), hAt(x, z + .8) - hAt(x, z - .8)) / 1.6;

// ---- static models, one mesh per district so off-screen ones are skipped
const chunks = {}, solids = [], marks = {};
const place = (id, fn, seed) => { const p = L.PLACES[id] || { x: 0, z: 0, h: 0 }, b = new Build(seed); b.at(p.x, p.h, p.z, p.yaw || 0, () => fn(b)); chunks[id] = b; solids.push(...b.solids); for (const k in b.marks) (marks[k] ||= []).push(...b.marks[k].map((m) => [...m, id])); };
place('uptime', D.uptime, 3); place('safeops', D.safeops, 5); place('skycast', D.skycast, 7); place('budgify', D.budgify, 9); place('pixel', D.pixel, 13); place('hub', D.hub, 17); place('start', D.start, 19); place('bridge', D.bridge, 23);
const R = L.rng(77), rocks = new Build(29), road = new Build(31);
for (const m of marks.turbine) { chunks.skycast.at(m[0], m[1], m[2], .5, () => PROPS.tower(chunks.skycast)); solids.push([m[0], m[2], .5]); }

// ---- cliffs: stacked rocks where the land falls into the sea
const pads = Object.values(L.PLACES), clear = (x, z, m) => pads.every((p) => Math.hypot(x - p.x, z - p.z) > p.r + m) && L.nearRoad(x, z)[0] > m;
for (let i = 0; i < 5200; i++) {
  const x = -76 + R() * 156, z = -97 + R() * 154, h = hAt(x, z), s = slope(x, z); if (h < -1.6 || h > 16 || L.nearRoad(x, z)[0] < 1.4 || pads.some((p) => Math.hypot(x - p.x, z - p.z) < p.r)) continue; if (s < 1.05 && !(h < .5 && R() < .05)) continue;
  const north = z < -50, r = .55 + R() * 1.15 + Math.min(1, s * .3), cs = north ? ['#57556f', '#6d6a86', '#474560'] : ['#c79a73', '#b5835e', '#d8b08a', '#a87452']; if (r > .62 && h > .3) solids.push([x, z, r * .72]); rocks.rock(x, h - r * .25, z, r, cs[Math.floor(R() * cs.length)], { sy: .8 + R() * .7, d: R() < .25 ? 1 : 0, j: .55, jit: .12 });
}
for (let i = 0; i < 26; i++) { const a = -2.9 + i * .111 + R() * .05, rr = 17 + R() * 5, x = -3 + Math.cos(a) * rr * 1.05, z = -71 + Math.sin(a) * rr; if (hAt(x, z) < 1) continue; const k = 2.4 + R() * 2.6; rocks.rock(x, hAt(x, z) + k * .2, z, k, ['#4b4964', '#5e5b78', '#3d3b54'][i % 3], { sy: 1.9 + R() * 1.4, d: 1, j: .4 }); solids.push([x, z, k * .85]); }
say('models', Object.entries(chunks).map(([k, b]) => `${k} ${b.tris}`).join(', '), 'rocks', rocks.tris);

// ---- road markings and kerbs. The road surface itself is drawn by the ground shader.
L.PATHS.forEach((r, q) => { let run = 0; for (let i = 1; i < r.pts.length - 1; i++) {
  const [x, z, y] = r.pts[i], [ax, az] = r.pts[i - 1], [cx, cz] = r.pts[i + 1], l = Math.hypot(cx - ax, cz - az) || 1, tx = (cx - ax) / l, tz = (cz - az) / l, a = Math.atan2(tx, tz), onBridge = z < L.BRIDGE.z0 + 1.2 && z > L.BRIDGE.z1 - 1.2; run += Math.hypot(x - ax, z - az);
  const others = (px, pz) => L.PATHS.some((o, k) => k !== q && o.pts.some((p) => Math.hypot(p[0] - px, p[1] - pz) < o.w + .45)), inPad = (px, pz, m) => pads.some((p) => p !== L.PLACES.start && Math.hypot(px - p.x, pz - p.z) < p.r + m);
  if (run % 4.2 < 1.9 && !inPad(x, z, 1) && !others(x, z)) { const yy = onBridge ? L.bridgeY(z) : hAt(x, z), p2 = r.pts[i + 1], y2 = onBridge ? L.bridgeY(p2[1]) : hAt(p2[0], p2[1]); road.at(x, yy + .045, z, a, () => { const g = new T.PlaneGeometry(.17, l * .52); g.rotateX(-Math.PI / 2); road.add(g, '#fff3d4', { jit: 0 }); }, Math.atan2(yy - y2, l / 2)); }
  if (!onBridge) for (const s of [-1, 1]) { const px = x + tz * s * (r.w + .2), pz = z - tx * s * (r.w + .2); if (inPad(px, pz, -.4) || others(px, pz)) continue; const y0 = hAt(px, pz), qx = r.pts[i + 1][0] + tz * s * (r.w + .2), qz = r.pts[i + 1][1] - tx * s * (r.w + .2); road.at(px, y0 - .06, pz, a, () => road.box(0, 0, 0, .3, .2, l / 2 * 1.04, i % 6 < 3 ? '#f3e9d5' : '#e2d3b8', { flat: 1, jit: .03 }), Math.atan2(y0 - hAt(qx, qz), l / 2)); }
} });

// ---- plants and loose stones, placed once and stored as instances
const inst = {}; const loose = [...marks.cone, ...marks.crate], bx = L.PLACES.start.x + 9.2, bz = L.PLACES.start.z - 6.2; // keep cones, crates and the billboard clear
const put = (k, x, z, s, o = 0) => loose.some((m) => Math.hypot(m[0] - x, m[2] - z) < (k === 'grass' || k === 'bloom' ? .8 : 2.1)) || (inst[k] ||= []).push([x, hAt(x, z) + o, z, R() * 6.28, s]);
const trunks = []; const tree = (k, x, z, s) => { if (trunks.some((t) => Math.hypot(t[0] - x, t[1] - z) < 1.5) || Math.hypot(x - bx - 1.6, z - bz - 3) < 6.2) return; put(k, x, z, s); trunks.push([x, z, s, k]); solids.push([x, z, .32 * s]); };
for (let i = 0; i < 2600 && trunks.length < 250; i++) {
  const x = -74 + R() * 150, z = -95 + R() * 150, h = hAt(x, z); if (h < 1 || slope(x, z) > .75 || !clear(x, z, 2.2)) continue; if (L.fbm(x * .06 + 9, z * .06, 2) < -.12 && R() < .85) continue;
  if (Math.abs(x + 3) < 8 && z < -33 && z > -54) continue; const s = .75 + R() ** 1.6 * .95; if (Math.hypot(x + 10, z - 33) < 13 || (Math.hypot(x, z) < 19 && R() < .6)) continue;
  if (z < -50) { if (R() < .5) tree('pine', x, z, s); } else if (h < 1.7 && z > 12) tree('palm', x, z, s); else if (x > 36 && z > -8) tree(R() < .75 ? 'pine' : 'tree', x, z, s); else if (x < -22 && z > 6) tree(R() < .35 ? 'blossom' : R() < .5 ? 'palm' : 'tree', x, z, s); else tree(R() < .22 ? 'cypress' : R() < .08 ? 'blossom' : 'tree', x, z, s);
}
L.PATHS.slice(0, 3).forEach((r) => { let run = 0; for (let i = 1; i < r.pts.length; i++) { const [x, z] = r.pts[i], [ax, az] = r.pts[i - 1], l = Math.hypot(x - ax, z - az) || 1; run += l; if (run > 5.2) { run = 0; for (const s of [-1, 1]) { const px = x - (z - az) / l * s * 5, pz = z + (x - ax) / l * s * 5; if (clear(px, pz, 1.2) && hAt(px, pz) > 1 && slope(px, pz) < .5 && Math.hypot(px + 10, pz - 33) > 13) tree('cypress', px, pz, 1 + R() * .2); } } } });
for (let i = 0; i < 9000; i++) { const x = -75 + R() * 152, z = -95 + R() * 150, h = hAt(x, z); if (h < .95 || slope(x, z) > .8 || !clear(x, z, .5)) continue; const g = L.fbm(x * .09, z * .09 + 30, 2); if (z < -50 && R() < .8) continue; if (g > .05) { if (inst.grass?.length > 2600) continue; put('grass', x, z, .8 + R() * .9); if (R() < .16) put('bloom', x + .3, z + .2, .8 + R() * .7); } else if (R() < .05) put('bush', x, z, .7 + R() * .8); }

// ---- the rule for roads: nothing solid inside the lanes, or this build stops here
{
  const bad = [], G = (p, d) => bad.push(`${p}: ${d}`), gap = (s, x, z) => { const dx = x - s[0], dz = z - s[1]; if (s.length === 3) return Math.hypot(dx, dz) - s[2]; const k = Math.cos(s[4]), n = Math.sin(s[4]); return Math.hypot(Math.max(0, Math.abs(dx * k - dz * n) - s[2]), Math.max(0, Math.abs(dx * n + dz * k) - s[3])); };
  const walk = (name, pts, room, skip = () => false) => { const seen = new Set(); for (const [x, z] of pts) { if (skip(x, z)) continue; for (const s of solids) if (gap(s, x, z) < room && !seen.has(s)) { seen.add(s); G(name, `solid at ${s.slice(0, 3).map((v) => v.toFixed(1))}, ${gap(s, x, z).toFixed(2)} from the middle`); } for (const k of ['cone', 'crate']) for (const m of marks[k]) if (Math.hypot(m[0] - x, m[2] - z) < room + .7 && !seen.has(m)) { seen.add(m); G(name, `${k} at ${m[0].toFixed(1)}, ${m[2].toFixed(1)}`); } } };
  L.PATHS.forEach((r, i) => walk('road ' + i, r.pts, 2.5, (x, z) => Math.hypot(x, z) < 7)); walk('roundabout', [...Array(72)].map((_, i) => [Math.sin(i / 72 * 6.283) * 6.9, Math.cos(i / 72 * 6.283) * 6.9]), 1.7);
  for (const id in L.STOPS) { const [sx, sz] = L.at(id, ...L.STOPS[id]); for (const i of [0, 1, 2, 3, 4, 5, 6, 7]) for (const e of [L.PATHS[i].pts[0], L.PATHS[i].pts.at(-1)]) if (Math.hypot(e[0] - sx, e[1] - sz) < 14) walk(`${id}, road ${i} to the stop`, [...Array(12)].map((_, k) => [e[0] + (sx - e[0]) * k / 11, e[1] + (sz - e[1]) * k / 11]), 1.7); }
  if (bad.length) { console.error('ROADS BLOCKED\n' + bad.join('\n')); process.exit(1); } say('roads clear'); if (process.argv.includes('--check')) process.exit(0);
}
say('plants', Object.entries(inst).map(([k, a]) => `${k} ${a.length}`).join(', '));

// ---- everything that blocks light, for the soft shading
const soup = []; for (const b of [...Object.values(chunks), rocks, road]) soup.push(b.p);
const land = []; for (let j = 0; j < GRID.n - 1; j++) for (let i = 0; i < GRID.n - 1; i++) { const a = j * GRID.n + i, y = [H[a], H[a + 1], H[a + GRID.n], H[a + GRID.n + 1]]; if (Math.max(...y) < -3) continue; const x = GRID.x0 + i, z = GRID.z0 + j, P = [[x, y[0], z], [x + 1, y[1], z], [x, y[2], z + 1], [x + 1, y[3], z + 1]]; land.push(...P[0], ...P[2], ...P[1], ...P[1], ...P[2], ...P[3]); } soup.push(land);
const blobs = new Build(1); for (const [x, z, s, k] of trunks) { const y = hAt(x, z), tall = k === 'cypress' || k === 'pine'; blobs.ball(x + (k === 'palm' ? .9 * s : 0), y + (tall ? 2 : k === 'palm' ? 4.6 : 2) * s, z, (tall ? .75 : 1.25) * s, '#fff', { seg: 6, sy: tall ? 2.2 : k === 'palm' ? .3 : .8 }); } for (const [x, y, z, , s] of inst.bush) blobs.ball(x, y + .2, z, .55 * s, '#fff', { seg: 5 }); soup.push(blobs.p);
const total = soup.reduce((n, a) => n + a.length, 0), all = new Float32Array(total); { let o = 0; for (const a of soup) { all.set(a, o); o += a.length; } }
const og = new T.BufferGeometry(); og.setAttribute('position', new T.BufferAttribute(all, 3)); const bvh = new MeshBVH(og, { maxLeafSize: 8 }); say('light blockers', total / 9 | 0);
const ray = new T.Ray(), up = new T.Vector3(), tv = new T.Vector3(), bv = new T.Vector3();
const DIRS = (n) => [...Array(n).keys()].map((i) => { const u = (i + .5) / n, a = i * 2.399963, r = Math.sqrt(u); return [Math.cos(a) * r, Math.sin(a) * r, Math.sqrt(1 - u)]; });
function ao(tree, x, y, z, nx, ny, nz, dirs, far) { up.set(nx, ny, nz); tv.set(Math.abs(ny) > .9 ? 1 : 0, Math.abs(ny) > .9 ? 0 : 1, 0).cross(up).normalize(); bv.crossVectors(up, tv); let s = 0; for (const [a, b, c] of dirs) { ray.direction.set(tv.x * a + bv.x * b + up.x * c, tv.y * a + bv.y * b + up.y * c, tv.z * a + bv.z * b + up.z * c); ray.origin.set(x + nx * .03, y + ny * .03, z + nz * .03); const h = tree.raycastFirst(ray, T.DoubleSide, 0, far); s += h ? Math.min(1, h.distance / far) ** .7 * .55 : 1; } return s / dirs.length; }

// ---- pack a mesh: split long edges, shade, weld, store small
const meshes = []; const blob = []; let size = 0; const push = (ta) => { const pad = (4 - size % 4) % 4; if (pad) { blob.push(new Uint8Array(pad)); size += pad; } const o = size, u = new Uint8Array(ta.buffer, ta.byteOffset, ta.byteLength); blob.push(u); size += u.length; return [o, ta.length]; };
function pack(name, b, { split = 0, tree = null, far = 5, rays = 40, q = 256 } = {}) {
  let { p, n, c, s } = b; if (split) { const P = [], N = [], K = [], S = []; const go = (v, d) => { let m = 0, e = -1; for (let i = 0; i < 3; i++) { const a = v[i][0], k = v[(i + 1) % 3][0], l = (a[0] - k[0]) ** 2 + (a[1] - k[1]) ** 2 + (a[2] - k[2]) ** 2; if (l > m) { m = l; e = i; } } if (d < 7 && m > split * split) { const A = v[e], B = v[(e + 1) % 3], O = v[(e + 2) % 3], M = A.map((x, i) => x.map((y, j) => (y + B[i][j]) / 2)); go([A, M, O], d + 1); go([M, B, O], d + 1); } else for (const w of v) { P.push(...w[0]); N.push(...w[1]); K.push(...w[2]); S.push(...w[3]); } }; for (let i = 0; i < p.length; i += 9) { const v = [0, 1, 2].map((k) => { const a = i + k * 3, d = (i / 3 + k) * 4; return [[p[a], p[a + 1], p[a + 2]], [n[a], n[a + 1], n[a + 2]], [c[a], c[a + 1], c[a + 2]], [s[d], s[d + 1], s[d + 2], s[d + 3]]]; }); go(v, 0); } p = P; n = N; c = K; s = S; }
  let t = tree; if (!t) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); t = new MeshBVH(g); }
  const dirs = DIRS(FAST ? 10 : rays), map = new Map(), vp = [], vn = [], vc = [], vs = [], ix = []; const cen = [0, 1, 2].map((k) => { let a = 1e9, z = -1e9; for (let i = k; i < p.length; i += 3) { a = Math.min(a, p[i]); z = Math.max(z, p[i]); } return [a, z]; });
  const origin = cen.map(([a, z]) => Math.round((a + z) / 2)), reach = Math.max(...cen.map(([a, z], k) => Math.max(z - origin[k], origin[k] - a))); q = Math.min(4096, Math.floor(32000 / reach));
  for (let i = 0; i < p.length / 3; i++) {
    const a = i * 3, P = [0, 1, 2].map((k) => Math.round((p[a + k] - origin[k]) * q)), N = [0, 1, 2].map((k) => Math.round(n[a + k] * 127)), K = [0, 1, 2].map((k) => Math.round(Math.sqrt(L.clamp(c[a + k], 0, 1)) * 255)), S = [Math.round(L.clamp(s[i * 4] / 2, 0, 1) * 255), Math.round(s[i * 4 + 1] * 255), Math.round(s[i * 4 + 2] * 255), Math.round(s[i * 4 + 3] * 255)];
    const key = P.join() + '|' + N.join() + '|' + K.join() + '|' + S[0]; let id = map.get(key); if (id === undefined) { id = vp.length / 4; map.set(key, id); vp.push(...P, 0); vn.push(...N, 0); vs.push(...S); const o = S[0] > 90 ? 1 : ao(t, p[a], p[a + 1], p[a + 2], n[a], n[a + 1], n[a + 2], dirs, far); vc.push(...K, Math.round(L.clamp(o, 0, 1) * 255)); } ix.push(id);
  }
  // Order vertices by first use, then store indexes as steps, which compress far better
  const big = vp.length / 4 > 65535, I = big ? new Uint32Array(ix) : new Uint16Array(ix), st = new (big ? Int32Array : Int16Array)(I.length); let pv = 0; for (let i = 0; i < I.length; i++) { st[i] = I[i] - pv; pv = I[i]; }
  meshes.push({ name, q, o: origin, v: vp.length / 4, t: ix.length / 3, p: push(new Int16Array(vp)), n: push(new Int8Array(vn)), c: push(new Uint8Array(vc)), s: push(new Uint8Array(vs)), i: push(st), b: big ? 1 : 0 });
}
for (const [k, b] of Object.entries(chunks)) pack('s_' + k, b, { split: 1.7, tree: bvh, far: 6 }); pack('s_rocks', rocks, { tree: bvh, far: 5, rays: 24 }); pack('s_road', road, { tree: bvh, far: 2, rays: 10 }); say('district shading');
for (const [k, fn] of Object.entries(PROPS)) { const b = new Build(41); fn(b); pack(k, b, { far: 2.5, rays: 32 }); } for (const [k, fn] of Object.entries({ truck: body, parcel, wheel, chain })) { const b = new Build(43); fn(b); pack(k, b, { split: k === 'truck' ? .7 : 0, far: 1.4, rays: 48 }); } say('props');

// ---- land mesh
{ const id = new Int32Array(GRID.n * GRID.n).fill(-1), P = [], N = [], I = []; const v = (i, j) => { const k = j * GRID.n + i; if (id[k] < 0) { id[k] = P.length; P.push(i, j, Math.round(H[k] * 512)); const x = GRID.x0 + i, z = GRID.z0 + j, nx = hAt(x - 1, z) - hAt(x + 1, z), nz = hAt(x, z - 1) - hAt(x, z + 1), l = Math.hypot(nx, 2, nz); N.push(Math.round(nx / l * 127), Math.round(2 / l * 127), Math.round(nz / l * 127), 0); } return id[k] / 3; };
  for (let j = 0; j < GRID.n - 1; j++) for (let i = 0; i < GRID.n - 1; i++) { const a = j * GRID.n + i; if (Math.max(H[a], H[a + 1], H[a + GRID.n], H[a + GRID.n + 1]) < -3) continue; const A = v(i, j), B = v(i + 1, j), c = v(i, j + 1), d = v(i + 1, j + 1); I.push(A, c, B, B, c, d); }
  const st = new Int16Array(I.length); let pv = 0; I.forEach((x, i) => { st[i] = x - pv; pv = x; }); meshes.push({ name: 'land', v: P.length / 3, t: I.length / 3, p: push(new Int16Array(P)), n: push(new Int8Array(N)), i: push(st) }); }

// ---- ground maps: road and paving edges as distances (always sharp), plus water depth
const SN = 800, sd = new Uint8Array(SN * SN * 4); for (let j = 0; j < SN; j++) for (let i = 0; i < SN; i++) { const x = TEX.x0 + (i + .5) / SN * TEX.size, z = TEX.z0 + (j + .5) / SN * TEX.size; let pd = 1e9; for (const [k, p] of Object.entries(L.PLACES)) if (k !== 'start') pd = Math.min(pd, Math.hypot(x - p.x, z - p.z) - (p.r - 1.6)); const e = (d) => L.clamp(Math.round(128 + d * 32), 0, 255), o = (j * SN + i) * 4; sd[o] = e(L.nearRoad(x, z)[0]); sd[o + 1] = e(pd); sd[o + 2] = L.clamp(Math.round((hAt(x, z) + 3.4) * 52), 0, 255); sd[o + 3] = 255; } const sdf = push(sd); say('ground maps');

// ---- painted ground with baked soft shadows
const GN = FAST ? 768 : 1536, px = Buffer.alloc(GN * GN * 3), dirs = DIRS(FAST ? 8 : 28), hex = (h) => new T.Color(h).toArray(), mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const K = Object.fromEntries(Object.entries({ g1: '#86a850', g2: '#a9bd5d', g3: '#6c9148', dry: '#d0bb6b', sand: '#f0dcae', wet: '#cfb283', rock: '#b98d69', dirt: '#b99a6c', dark: '#4e5a55', moss: '#6a7a55', heath: '#9db872', warm: '#b9bd5c', cliffN: '#5c5974' }).map(([k, v]) => [k, hex(v)])), E = (x) => x; let hits = 0;
for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) {
  const x = TEX.x0 + (i + .5) / GN * TEX.size, z = TEX.z0 + (j + .5) / GN * TEX.size, h = hAt(x, z), o = (j * GN + i) * 3; if (h < -2.6) { px[o] = 150; px[o + 1] = 150; px[o + 2] = 120; continue; }
  const s = slope(x, z), n = L.fbm(x * .12, z * .12, 4), m = L.noise(x * .9, z * .9), f = L.noise(x * 3.1, z * 3.1); let c = mixc(K.g1, K.g2, L.smooth(-.25, .45, n + m * .12)); c = mixc(c, K.g3, L.smooth(.05, .4, L.fbm(x * .07 + 50, z * .07, 3)) * .8); c = mixc(c, K.dry, L.smooth(.18, .5, L.fbm(x * .1 - 20, z * .1 + 8, 3) + m * .08) * .75);
  c = mixc(c, K.heath, L.smooth(26, 12, Math.hypot(x - 57, z - 21)) * .7); c = mixc(c, K.warm, L.smooth(30, 14, Math.hypot(x + 41, z - 27)) * .5); c = mixc(c, mixc(K.dark, K.moss, L.smooth(-.1, .3, n + m * .2)), L.smooth(-40, -54, z));
  const rd = L.nearRoad(x, z)[0]; c = mixc(c, K.dirt, L.smooth(1.7 + m * .5, .4, rd) * .75 * (z < -50 ? .3 : 1)); c = mixc(c, z < -46 ? K.cliffN : K.rock, L.smooth(.75, 1.25, s + m * .15)); c = mixc(c, z < -50 ? K.cliffN : K.sand, L.smooth(1.15 + m * .22, .7, h)); c = mixc(c, K.wet, L.smooth(.42, .1, h));
  const tone = 1 + f * .05 + m * .035; let a = 1; if (h > -1) { const nx = hAt(x - .6, z) - hAt(x + .6, z), nz = hAt(x, z - .6) - hAt(x, z + .6), l = Math.hypot(nx, 1.2, nz); a = ao(bvh, x, h + .03, z, nx / l, 1.2 / l, nz / l, dirs, 6.5); hits++; }
  // Colour is stored without the shading; shading goes to its own channel set below
  const cc = new T.Color(...c.map((v) => L.clamp(v * tone, 0, 1))).convertLinearToSRGB(); const k = .30 + .70 * a; px[o] = cc.r * 255 * k ** .75; px[o + 1] = cc.g * 255 * k ** .7; px[o + 2] = cc.b * 255 * k ** .62;
}
writeFileSync('/tmp/ground.ppm', Buffer.concat([Buffer.from(`P6 ${GN} ${GN} 255\n`), px])); say('ground paint', hits);

const heights = push(Int16Array.from(H, (h) => Math.round(h * 512))), r3 = (v) => Math.round(v * 1000) / 1000, ins = {}; for (const [k, a] of Object.entries(inst)) ins[k] = [push(Int16Array.from(a.flatMap((q) => [q[0] * 200, q[1] * 200, q[2] * 200, q[3] * 1000, q[4] * 1000]))), a.length].flat();
const paths = L.PATHS.map((r) => r.pts.filter((_, i) => i % 3 === 0 || i === r.pts.length - 1).map((p) => p.map(r3)).flat());
const head = Buffer.from(JSON.stringify({ meshes, tex: TEX, grid: GRID, heights, sdf, sn: SN, inst: ins, marks, paths, solids: solids.map((s) => s.map(r3)), stops: L.STOPS, places: L.PLACES, bridge: L.BRIDGE })), out = new Uint8Array(8 + head.length + (4 - head.length % 4) % 4 + size), dv = new DataView(out.buffer); const start = out.length - size; dv.setUint32(0, head.length, true); dv.setUint32(4, start, true); out.set(head, 8); { let o = start; for (const b of blob) { out.set(b, o); o += b.length; } }
const gz = gzipSync(out, { level: 9 }); writeFileSync(OUT + 'city.bin', gz); say('city.bin', (gz.length / 1024 | 0) + ' KB from', (out.length / 1024 | 0) + ' KB;', 'triangles', meshes.reduce((n, m) => n + m.t, 0));
console.log(meshes.filter((m) => m.t > 1500).map((m) => `${m.name}:${m.t}/${m.v}`).join(' '));
