// A small modelling kit. Every shape in the city is built from these, then merged into a few meshes.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import opentype from 'opentype.js';
import { readFileSync } from 'fs';
import { rng } from './layout.mjs';

export const C = {
  cream: '#f5ecdb', white: '#fbf7ee', navy: '#12384a', deep: '#0b2530', steel: '#8fa6ad', dark: '#26363e', glass: '#1b4a5c',
  coral: '#ff7a52', aqua: '#7fe6cb', yellow: '#f7b93f', gold: '#e5a531', brick: '#c25a3d', wood: '#a8744a', woodDark: '#6f4a33',
  green: '#22a06d', greenDark: '#14684c', sky: '#63b7dc', copper: '#c9784a', red: '#e2402e', stone: '#5a5972', stoneLight: '#8482a0', stoneDark: '#3b3a50', moss: '#6b8a4e',
  concrete: '#cfc7b6', asphalt: '#59636b', rope: '#e9dcc0',
};
const ttf = (w) => { const b = readFileSync(new URL(`./figtree-${w}.ttf`, import.meta.url)); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const font = ttf(900);
const V = T.Vector3, col = new T.Color();

// mat: e = glow, n = glow only after dark, r = roughness, m = metal, sway = moves in the wind
export class Build {
  constructor(seed = 1) { this.p = []; this.n = []; this.c = []; this.s = []; this.stack = [new T.Matrix4()]; this.rand = rng(seed); this.solids = []; this.marks = {}; }
  get m() { return this.stack[this.stack.length - 1]; }
  at(x, y, z, ry, fn, rx = 0, rz = 0, sc = 1) {
    if (typeof ry === 'function') { fn = ry; ry = 0; }
    const k = new T.Matrix4().compose(new V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), typeof sc === 'number' ? new V(sc, sc, sc) : new V(...sc));
    this.stack.push(this.m.clone().multiply(k)); fn(this); this.stack.pop(); return this;
  }
  add(g, c = '#fff', mat = {}) {
    g = g.index ? g.toNonIndexed() : g; const P = g.attributes.position, N = g.attributes.normal, nm = new T.Matrix3().getNormalMatrix(this.m), flip = this.m.determinant() < 0;
    const v = new V(), q = new V(), jit = 1 + (this.rand() - .5) * (mat.jit ?? .05), fixed = typeof c === 'string' ? col.set(c).clone() : null;
    const order = flip ? [0, 2, 1] : [0, 1, 2];
    for (let i = 0; i < P.count; i += 3) for (const o of order) {
      v.fromBufferAttribute(P, i + o); q.fromBufferAttribute(N, i + o);
      const k = fixed || col.set(c(v, q)); this.c.push(k.r * jit, k.g * jit, k.b * jit);
      v.applyMatrix4(this.m); q.applyMatrix3(nm).normalize(); this.p.push(v.x, v.y, v.z); this.n.push(q.x, q.y, q.z);
      this.s.push(mat.e || 0, mat.r ?? .82, mat.m || 0, mat.n ? 1 : mat.sway ? .5 : 0);
    }
    g.dispose(); return this;
  }
  // Boxes sit on y, like objects on a table.
  box(x, y, z, w, h, d, c, mat = {}) {
    const b = Math.min(mat.b ?? .07, w * .3, h * .3, d * .3), g = b > .015 && !mat.flat ? new RoundedBoxGeometry(w, h, d, 1, b) : new T.BoxGeometry(w, h, d);
    g.translate(x, y + h / 2, z); return this.add(g, c, mat);
  }
  cyl(x, y, z, r, h, c, mat = {}) {
    const r2 = mat.r2 ?? r, n = mat.seg || 16, b = Math.min(mat.b ?? .05, h * .3, Math.max(r, r2) * .3);
    const pts = b > .01 ? [[0, 0], [r - b, 0], [r, b], [r2, h - b], [Math.max(0, r2 - b), h], [0, h]] : [[0, 0], [r, 0], [r2, h], [0, h]];
    return this.lathe(x, y, z, pts, c, { ...mat, seg: n });
  }
  lathe(x, y, z, pts, c, mat = {}) { // each facet ring keeps hard edges unless mat.smooth
    const n = mat.seg || 20;
    if (mat.smooth) { const g = new T.LatheGeometry(pts.map((p) => new T.Vector2(...p)), n); g.translate(x, y, z); return this.add(g, c, mat); }
    for (let i = 0; i < pts.length - 1; i++) {
      if (pts[i][0] === pts[i + 1][0] && pts[i][1] === pts[i + 1][1]) continue;
      const g = new T.LatheGeometry([new T.Vector2(...pts[i]), new T.Vector2(...pts[i + 1])], n, mat.from || 0, mat.arc || Math.PI * 2); g.translate(x, y, z); this.add(g, Array.isArray(c) ? c[i % c.length] : c, { ...mat, jit: 0 });
    }
    return this;
  }
  ball(x, y, z, r, c, mat = {}) { const g = new T.SphereGeometry(r, mat.seg || 14, Math.ceil((mat.seg || 14) * .7), 0, Math.PI * 2, 0, mat.cut || Math.PI); g.scale(1, mat.sy || 1, 1); g.translate(x, y, z); return this.add(g, c, mat); }
  rock(x, y, z, r, c, mat = {}) {
    const g = new T.IcosahedronGeometry(r, mat.d ?? 1), P = g.attributes.position, seen = new Map(), v = new V();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const k = `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`; if (!seen.has(k)) seen.set(k, 1 + (this.rand() - .5) * (mat.j ?? .5)); v.multiplyScalar(seen.get(k)); P.setXYZ(i, v.x * (mat.sx || 1), v.y * (mat.sy || .75), v.z * (mat.sz || 1)); }
    g.computeVertexNormals(); g.rotateY(this.rand() * 6.3); g.translate(x, y, z); return this.add(g, c, { r: .95, ...mat });
  }
  blob(x, y, z, r, c, mat = {}) { // soft foliage or cloud puff
    const g = new T.IcosahedronGeometry(r, mat.d ?? 2), P = g.attributes.position, v = new V(), o = this.rand() * 20;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const k = 1 + .13 * Math.sin(v.x * 3.1 / r + o) * Math.cos(v.z * 2.7 / r + o * 2) + .08 * Math.sin(v.y * 5 / r + o); P.setXYZ(i, v.x * k, v.y * k * (mat.sy || .85), v.z * k); }
    const N = g.attributes.normal; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); N.setXYZ(i, v.x, v.y, v.z); }
    g.translate(x, y, z); return this.add(g, c, { r: .95, ...mat });
  }
  poly(pts, depth, c, mat = {}) { // flat outline pushed along z, with a bevel
    const s = pts instanceof T.Shape ? pts : new T.Shape(pts.map((p) => new T.Vector2(...p))), b = mat.b ?? .05;
    const g = new T.ExtrudeGeometry(s, { depth: Math.max(.001, depth - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: mat.bs ?? b, bevelOffset: -(mat.bs ?? b), bevelSegments: 1, curveSegments: mat.curve || 8, steps: 1 });
    g.translate(0, 0, b); return this.add(g, c, mat);
  }
  inlay(pts, c, mat = {}) { const g = new T.ShapeGeometry(pts instanceof T.Shape ? pts : new T.Shape(pts.map((p) => new T.Vector2(...p))), mat.curve || 8); return this.add(g, c, mat); }
  tube(pts, r, c, mat = {}) { const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new V(...p)), false, 'centripetal'), mat.n || pts.length * 5, r, mat.seg || 6, false); return this.add(g, c, mat); }
  beam(a, b, r, c, mat = {}) { const A = new V(...a), B = new V(...b), d = B.clone().sub(A), g = new T.CylinderGeometry(r, r, d.length(), mat.seg || 6); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.clone().normalize())); const o = A.add(B).multiplyScalar(.5); g.translate(o.x, o.y, o.z); return this.add(g, c, mat); }
  ring(x, y, z, r, t, c, mat = {}) { const g = new T.TorusGeometry(r, t, mat.k || 6, mat.seg || 28, mat.arc || Math.PI * 2); if (!mat.up) g.rotateX(Math.PI / 2); g.translate(x, y, z); return this.add(g, c, mat); }
  sag(a, b, drop, r, c, mat) { const p = []; for (let i = 0; i <= 8; i++) { const t = i / 8; p.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * drop, a[2] + (b[2] - a[2]) * t]); } return this.tube(p, r, c, { n: 12, seg: 4, ...mat }); }
  gable(x, y, z, w, h, d, c, mat = {}) { return this.at(x, y, z - d / 2, () => this.poly([[-w / 2, 0], [w / 2, 0], [0, h]], d, c, mat)); }
  text(str, size, depth, c, mat = {}) { // real 3D letters, centred on x
    const path = font.getPath(str, 0, 0, size), sp = new T.ShapePath(); let x = 0, y = 0;
    for (const k of path.commands) { if (k.type === 'M') sp.moveTo(k.x, -k.y); else if (k.type === 'L') sp.lineTo(k.x, -k.y); else if (k.type === 'Q') sp.quadraticCurveTo(k.x1, -k.y1, k.x, -k.y); else if (k.type === 'C') sp.bezierCurveTo(k.x1, -k.y1, k.x2, -k.y2, k.x, -k.y); }
    const w = font.getAdvanceWidth(str, size); return this.at(mat.left ? 0 : -w / 2, 0, 0, () => sp.toShapes(true).forEach((s) => this.poly(s, depth, c, { b: Math.min(.05, size * .03), bs: size * .012, curve: 5, ...mat })));
  }
  width(str, size) { return font.getAdvanceWidth(str, size); }
  // People: small, simple and the same family everywhere.
  person(x, z, ry, o = {}) {
    return this.at(x, 0, z, ry, () => {
      this.round(0, 0, .3); const skin = ['#c98d63', '#a86b45', '#8b5636', '#dba878'][Math.floor(this.rand() * 4)], top = o.top || C.coral, leg = o.leg || '#2d3f4b';
      this.cyl(-.11, 0, 0, .1, .52, leg, { seg: 7, b: .02 }).cyl(.11, 0, 0, .1, .52, leg, { seg: 7, b: .02 });
      this.lathe(0, .48, 0, [[0, 0], [.24, 0], [.27, .25], [.2, .58], [.09, .66], [0, .66]], top, { seg: 9, smooth: true });
      const arm = o.arm ?? .3; for (const s of [-1, 1]) this.beam([s * .22, 1.04, 0], [s * (.32 + (s > 0 ? arm * .3 : 0)), s > 0 ? .7 + arm : .7, s > 0 ? arm * .9 : .05], .07, top, { seg: 6 });
      this.ball(0, 1.33, 0, .2, skin, { seg: 10 });
      if (o.hat) { this.ball(0, 1.38, 0, .235, o.hat, { seg: 10, cut: Math.PI / 2 }); this.cyl(0, 1.37, .05, .27, .04, o.hat, { seg: 10, b: 0 }); } else this.ball(0, 1.37, -.02, .212, o.hair || '#2a201c', { seg: 9, cut: Math.PI * .46 });
      if (o.board) this.at(.3, .92, .34, .1, () => { this.box(0, 0, 0, .34, .44, .04, C.wood, { b: 0 }); this.box(0, .04, .03, .27, .34, .01, C.white, { b: 0 }); }, -.5);
    });
  }
  solid(x, z, w, d, ry = 0) { const e = new V(x, 0, z).applyMatrix4(this.m), f = new V(Math.cos(ry), 0, -Math.sin(ry)).transformDirection(this.m); this.solids.push([e.x, e.z, w / 2, d / 2, Math.atan2(-f.z, f.x)]); return this; }
  round(x, z, r) { const e = new V(x, 0, z).applyMatrix4(this.m); this.solids.push([e.x, e.z, r]); return this; }
  mark(name, x, y, z) { const e = new V(x, y, z).applyMatrix4(this.m), f = new V(0, 0, 1).transformDirection(this.m); (this.marks[name] ||= []).push([e.x, e.y, e.z, Math.atan2(f.x, f.z)].map((v) => +v.toFixed(3))); return this; }
  get tris() { return this.p.length / 9; }
}
