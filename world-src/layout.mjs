// The map: where everything is, how high the land is, and where the roads run.
// Used by the bake step only. The browser reads the baked heights instead.
export const SEA = 0;
export const PLACES = {
  hub:      { x: 0,   z: 0,   h: 2.2, r: 12 },
  start:    { x: 3,   z: 38,  h: 1.5, r: 9 },
  uptime:   { x: -45, z: -22, h: 4.2, r: 17, yaw: 0.42 },
  safeops:  { x: 42,  z: -27, h: 3.2, r: 17, yaw: 0.12 },
  skycast:  { x: 57,  z: 21,  h: 8.6, r: 14, yaw: 0.15 },
  budgify:  { x: -41, z: 27,  h: 1.8, r: 17, yaw: 0.55 },
  pixel:    { x: -3,  z: -70, h: 5.4, r: 18, yaw: 0.10 },
};
export const at = (id, lx, lz) => {
  const p = PLACES[id], c = Math.cos(p.yaw || 0), s = Math.sin(p.yaw || 0);
  return [p.x + lx * c + lz * s, p.z - lx * s + lz * c];
};
// Where the truck stops at each place (local x, z)
export const STOPS = { uptime: [0, 10], safeops: [-1.5, 11], skycast: [2, 8.6], budgify: [-2, 10.6], pixel: [0, 8] };
const P = PLACES;
// Control points: [x, z, height]
export const ROADS = [
  { w: 3.1, p: [[4, 50, 1.2], [3.5, 42, 1.4], [2, 26, 1.8], [0, 11, 2.2], [0, 5, 2.2]] },
  { w: 2.9, p: [[-5, -1, 2.2], [-14, -3, 2.3], [-25, -8, 3.2], [...at('uptime', 8, 10.5), 4.2], [...at('uptime', 0, 10.5), 4.2]] },
  { w: 2.9, p: [[5, -1, 2.2], [15, -5, 2.3], [25, -11, 2.9], [...at('safeops', -8, 11), 3.2], [...at('safeops', 0, 11), 3.2]] },
  { w: 2.9, p: [[0, -5, 2.2], [0, -13, 2.2], [-2, -26, 3.0], [-3, -36, 4.2], [-3, -50, 4.9], [...at('pixel', 0, 10.5), 5.4]] },
  { w: 2.8, p: [[...at('safeops', 2, 11), 3.2], [51, -9, 4.2], [48, 2, 6.0], [40.6, 13, 7.4], [41.4, 24.5, 8.4], [47.2, 33.4, 8.6], [...at('skycast', -1, 10.4), 8.6]] },
  { w: 2.8, p: [[...at('skycast', -2, 10), 8.6], [47, 37, 7.4], [33, 41, 4.4], [18, 40, 1.9], [3.5, 40, 1.5]] },
  { w: 2.8, p: [[3.5, 40, 1.5], [-9, 43, 1.5], [-21, 43, 1.7], [...at('budgify', 1, 11), 1.8], [...at('budgify', -3, 10.5), 1.8]] },
  { w: 2.8, p: [[...at('budgify', -3, 11.2), 1.8], [-45.4, 43.2, 1.8], [-55, 42, 1.8], [-62, 33, 1.9], [-64, 21, 2.4], [-61.5, 7, 3.5], [-55, -4, 4.2], [...at('uptime', 0, 10.5), 4.2]] },
];
export const BRIDGE = { x: -3, z0: -37.5, z1: -50.5, w: 3.5 };

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
export const mix = (a, b, t) => a + (b - a) * t;

// Repeatable random numbers, so every bake gives the same island.
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const perm = (() => { const r = rng(11), a = [...Array(256).keys()]; for (let i = 255; i; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return Uint8Array.from([...a, ...a]); })();
export function noise(x, z) {
  const X = Math.floor(x), Z = Math.floor(z), u = x - X, v = z - Z, f = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const g = (i, j) => { const h = perm[perm[(X + i) & 255] + ((Z + j) & 255)] / 255 * Math.PI * 2; return Math.cos(h) * (u - i) + Math.sin(h) * (v - j); };
  return mix(mix(g(0, 0), g(1, 0), f(u)), mix(g(0, 1), g(1, 1), f(u)), f(v)) * 1.5;
}
export const fbm = (x, z, o = 4) => { let a = 0, k = 1, t = 0; for (let i = 0; i < o; i++) { a += noise(x, z) * k; t += k; x = x * 2.03 + 17.1; z = z * 2.03 - 9.7; k *= .5; } return a / t; };

// Roads as evenly spaced samples of a Catmull-Rom curve.
export const PATHS = ROADS.map(({ w, p }) => {
  const g = (i) => p[clamp(i, 0, p.length - 1)], out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)], n = Math.max(6, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / .7));
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0, 1, 2].map((q) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))); }
  }
  out.push(p[p.length - 1].slice()); return { w, pts: out };
});
const bins = new Map(), key = (x, z) => `${Math.floor(x / 8)},${Math.floor(z / 8)}`;
PATHS.forEach((r) => r.pts.forEach((p) => { const k = key(p[0], p[1]); bins.has(k) || bins.set(k, []); bins.get(k).push([p[0], p[1], p[2], r.w]); }));
export function nearRoad(x, z) { // distance from the road edge, and the road height there
  let best = 1e9, sumH = 0, sumW = 0;
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of bins.get(key(x + i * 8, z + j * 8)) || []) {
    const d = Math.hypot(p[0] - x, p[1] - z) - p[3]; if (d < best) best = d;
    const w = 1 / (.05 + Math.max(0, d + p[3]) ** 4); sumW += w; sumH += w * p[2];
  }
  return [best, sumW ? sumH / sumW : 0];
}
const smin = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h); };
const BLOBS = [[0, 0, 25], [2, 34, 17], [-45, -20, 22], [-24, -10, 15], [42, -26, 23], [22, -12, 14], [55, 20, 21], [34, 38, 10], [-41, 27, 23], [-18, 40, 12], [-57, 4, 11], [-62, 30, 9], [-55, 42, 8], [-62, 14, 9], [56, -4, 11], [14, 16, 14], [-14, 14, 15], [34, 8, 13], [-2, -28, 11]];
const ISLET = [[-3, -71, 22], [-14, -80, 13], [10, -80, 13], [-3, -54, 9]];
export function shore(x, z) { // below zero is land
  const wob = fbm(x * .055, z * .055, 3) * 5.5 + noise(x * .22, z * .22) * 1.1;
  let d = 1e9; for (const [a, b, r] of BLOBS) d = smin(d, Math.hypot(x - a, z - b) - r, 7);
  let e = 1e9; for (const [a, b, r] of ISLET) e = smin(e, Math.hypot(x - a, z - b) - r, 5);
  return Math.min(d, e) + wob;
}
export function height(x, z) {
  const s = shore(x, z), n = fbm(x * .04 + 40, z * .04, 4);
  let h = 2.3 + n * 2.6, sw = .0001, sh = 0;
  for (const p of Object.values(PLACES)) { const w = 1 / (1 + (Math.max(0, Math.hypot(x - p.x, z - p.z) - p.r) / 7) ** 3); sw += w * w * w; sh += w * w * w * p.h; }
  h = mix(h, sh / sw + n * 1.3, clamp(sw * .95, 0, .92));
  // Mountains behind PixelQuest
  const m = smooth(13, 21, Math.hypot(x + 3, z + 70)) * smooth(-70, -80, z); h += m * (5 + 9 * Math.max(0, fbm(x * .11, z * .11 + 5, 3) + .35));
  const edge = smooth(1.6, -3.4, s); // steep coast: cliffs where the land is high, beaches where it is low
  h = mix(-3.4, h, edge);
  for (const p of Object.values(PLACES)) h = mix(p.h, h, smooth(p.r - 1.5, p.r + 5, Math.hypot(x - p.x, z - p.z) + noise(x * .2, z * .2)));
  if (!(Math.abs(x - BRIDGE.x) < 7 && z < BRIDGE.z0 && z > BRIDGE.z1)) { const [d, rh] = nearRoad(x, z); if (d < 7) h = mix(rh, h, smooth(1.0, 6.5, d)); }
  else { const [d, rh] = nearRoad(x, z), gap = smooth(-38.2, -40.2, z) * smooth(-49.8, -47.8, z); h = mix(mix(Math.min(rh - .25, h + 9), h, smooth(1, 6.5, d)), -3.2, gap); }
  return h;
}
export const bridgeY = (z) => { const t = clamp((z - BRIDGE.z0) / (BRIDGE.z1 - BRIDGE.z0), 0, 1); return mix(4.25, 4.95, t) + Math.sin(t * Math.PI) * 1.15; };
