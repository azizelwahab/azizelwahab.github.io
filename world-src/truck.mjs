// The courier: a small Karachi truck. The painted panels are built from shapes, so they stay sharp up close.
import * as T from 'three';
import { C } from './kit.mjs';
const PI = Math.PI;
const flower = (b, x, y, r, a, k, q = C.yellow) => b.at(x, y, 0, () => { for (let i = 0; i < 8; i++) { const s = new T.Shape(); s.absellipse(0, r * .62, r * .22, r * .4, 0, PI * 2); b.at(0, 0, (i % 2) * .002, 0, () => b.inlay(s, i % 2 ? a : k, { curve: 5 }), 0, i * PI / 4); } const c = new T.Shape(); c.absarc(0, 0, r * .3, 0, PI * 2); b.at(0, 0, .005, () => b.inlay(c, q, { curve: 8 })); });
const diamonds = (b, x0, x1, y, h, cs) => { const n = Math.round((x1 - x0) / h / 1.1), w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * w; b.inlay([[x - w / 2, y], [x, y - h / 2], [x + w / 2, y], [x, y + h / 2]], cs[i % cs.length]); } };
const petals = (b, x0, x1, y, r, cs, up = 1) => { const n = Math.round((x1 - x0) / r / 2), w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const s = new T.Shape(); s.moveTo(x0 + i * w, y); s.quadraticCurveTo(x0 + i * w, y + up * w * .8, x0 + (i + .5) * w, y + up * w); s.quadraticCurveTo(x0 + (i + 1) * w, y + up * w * .8, x0 + (i + 1) * w, y); b.inlay(s, cs[i % cs.length], { curve: 4 }); } };

export function body(b) {
  const tq = '#12a5a0', mg = '#d8326b', bl = '#1f4fa8', or = '#ff7a2f', O = { r: .45 };
  b.box(0, .5, .05, 1.5, .24, 4.3, '#1c2a31', { b: .03 }); // frame
  // Cab
  b.at(0, 0, 1.28, () => {
    const s = new T.Shape(); s.moveTo(-.78, .66); s.lineTo(.86, .66); s.lineTo(.92, 1.18); s.quadraticCurveTo(.9, 1.4, .68, 1.43); s.lineTo(.5, 1.46); s.lineTo(.3, 2.22); s.lineTo(-.78, 2.28); s.closePath(); b.at(-1, 0, 0, PI / 2, () => b.at(0, 0, 0, () => b.poly(s, 2, or, { ...O, b: .09 })), 0, 0, [-1, 1, 1]);
    b.at(0, 1.5, .5, 0, () => { b.box(0, 0, 0, 1.66, .68, .05, '#14323e', { b: .02, r: .1, m: .3 }); b.box(0, 0, .03, .06, .68, .04, C.cream, { b: 0 }); petals(b, -.83, .83, .7, .06, [C.yellow, mg, C.aqua], -1); }, -.27);
    for (const k of [-1, 1]) b.at(k * 1.005, 0, 0, k * PI / 2, () => { b.at(0, 0, -.01, () => b.inlay([[-.62 * 1, 1.5], [.28 * 1, 1.5], [.14, 2.1], [-.62, 2.1]].map(([x, y]) => [k < 0 ? x : -x, y]).sort(() => 0), '#14323e', { r: .1, m: .3 })); b.box(k * .15, 1.36, .01, .16, .04, .04, C.cream, { b: 0 }); diamonds(b, -.7, .7, .8, .16, [C.yellow, tq]); flower(b, k * .12, 1.1, .2, C.white, mg); });
    b.box(0, .72, .95, 1.5, .5, .08, '#22343c', { b: .03 }); for (let i = 0; i < 7; i++) b.box(-.54 + i * .18, .76, 1, .06, .42, .05, C.gold, { b: 0, m: .7, r: .3 }); b.at(0, 1.3, .95, () => b.at(0, 0, 0, 0, () => flower(b, 0, 0, .13, C.yellow, C.white, mg), -.25));
    for (const k of [-.8, .8]) { b.at(k, 1, .93, 0, () => { b.cyl(0, 0, 0, .2, .1, C.gold, { seg: 14, m: .7, r: .3 }); b.cyl(0, .09, 0, .155, .04, '#fff4cf', { seg: 14, b: 0, e: .8 }); }, PI / 2); b.box(k, .64, .97, .24, .12, .05, or, { b: .01, e: .4 }); }
    b.box(0, .4, 1.04, 2.14, .24, .2, C.cream, { b: .05 }); b.at(0, .52, 1.146, () => diamonds(b, -1.02, 1.02, 0, .17, [mg, tq, C.yellow, bl]));
    for (const k of [-1, 1]) { b.beam([k * 1.02, 1.6, .5], [k * 1.28, 1.75, .56], .02, C.dark); b.box(k * 1.3, 1.6, .56, .07, .34, .2, C.gold, { b: .02, m: .6, r: .3 }); }
    // Crown above the cab
    b.at(0, 2.2, .36, 0, () => { const t = new T.Shape(); t.moveTo(-1.16, 0); t.lineTo(1.16, 0); t.lineTo(1.3, .58); t.quadraticCurveTo(1.0, .62, .88, .8); t.quadraticCurveTo(.6, .74, .48, .98); t.quadraticCurveTo(.2, .94, 0, 1.24); t.quadraticCurveTo(-.2, .94, -.48, .98); t.quadraticCurveTo(-.6, .74, -.88, .8); t.quadraticCurveTo(-1, .62, -1.3, .58); b.poly(t, .14, bl, { ...O, b: .04 }); b.at(0, 0, .146, () => { petals(b, -1.1, 1.1, .05, .08, [C.yellow, C.white]); flower(b, 0, .56, .28, mg, C.white); flower(b, -.62, .46, .19, C.yellow, or, mg); flower(b, .62, .46, .19, C.yellow, or, mg); diamonds(b, -1.14, 1.14, .24, .09, [C.aqua, or]); }); b.at(0, 0, -.004, PI, () => { petals(b, -1.1, 1.1, .05, .1, [C.yellow, mg]); flower(b, 0, .52, .26, or, C.white); }); for (const [x, y] of [[0, 1.26], [-.88, .84], [.88, .84], [-1.29, .62], [1.29, .62]]) b.ball(x, y, .07, .07, C.gold, { m: .6, r: .3, seg: 8 }); }, .1);
  });
  // Cargo box
  b.at(0, 0, -.8, () => {
    b.box(0, .74, 0, 2.2, 1.28, 2.5, tq, { ...O, b: .06 }); b.box(0, .7, 0, 2.3, .14, 2.6, C.gold, { b: .03, m: .5, r: .4 }); b.box(0, 1.98, 0, 2.32, .13, 2.62, C.yellow, { b: .04 });
    const panel = (w) => { b.inlay([[-w / 2, .9], [w / 2, .9], [w / 2, 1.96], [-w / 2, 1.96]], C.cream); b.at(0, 0, .004, () => { petals(b, -w / 2, w / 2, .9, .08, [mg, bl, or]); petals(b, -w / 2, w / 2, 1.96, .08, [tq, mg, C.yellow], -1); const n = Math.round(w / .74); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + .5) * w / n; flower(b, x, 1.43, .3, i % 2 ? bl : mg, i % 2 ? C.yellow : or, i % 2 ? or : C.yellow); } for (let i = 1; i < n; i++) diamonds(b, -w / 2 + i * w / n - .05, -w / 2 + i * w / n + .05, 1.43, .12, [tq]); }); };
    for (const k of [-1, 1]) b.at(k * 1.104, 0, 0, k * PI / 2, () => panel(2.3)); b.at(0, 0, -1.256, PI, () => { panel(2); }); for (const k of [-.92, .92]) b.box(k, .48, -1.34, .26, .16, .06, C.red, { b: .02, e: .5 }); b.box(0, .42, -1.32, 2.1, .16, .14, C.cream, { b: .03 });
    for (const x of [-1.1, 1.1]) for (const z of [-1.25, 1.25]) { b.cyl(x, 1.9, z, .05, .42, C.gold, { seg: 7, m: .6, r: .3, b: 0 }); b.ball(x, 2.36, z, .09, mg, { seg: 8 }); }
  });
  for (const k of [-1, 1]) for (const z of [1.42, -1.1]) { const g = new T.TorusGeometry(.53, .07, 5, 12, PI); g.rotateY(PI / 2); g.translate(k * .99, .46, z); b.add(g, '#1c2a31'); }
}
export function parcel(b) { // the request on board
  b.box(0, 0, 0, 1.15, .85, 1.15, '#d9a066', { b: .05 }); for (const r of [0, PI / 2]) b.at(0, 0, 0, r, () => b.box(0, -.01, 0, .2, .88, 1.18, C.coral, { b: .02 })); b.at(.18, .4, .585, () => { b.box(.15, -.18, 0, .46, .34, .02, C.white, { b: 0 }); b.at(.15, -.08, .015, () => b.text('GET', .17, .015, C.navy, { b: 0 })); });
}
export function wheel(b) { b.at(0, 0, 0, 0, () => { b.lathe(0, -.17, 0, [[.2, 0], [.4, 0], [.46, .05], [.46, .29], [.4, .34], [.2, .34]], '#20292d', { seg: 18, r: .95 }); for (const y of [-.13, .13]) { b.cyl(0, y - .03, 0, .27, .06, '#e9e2d0', { seg: 14, b: 0 }); b.cyl(0, y - .05, 0, .12, .1, '#d8326b', { seg: 8, b: 0 }); for (let i = 0; i < 6; i++) { const a = i * PI / 3; b.cyl(Math.sin(a) * .19, y - .04, Math.cos(a) * .19, .035, .08, C.gold, { seg: 5, b: 0 }); } } for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; b.at(Math.sin(a) * .455, -.14, Math.cos(a) * .455, a, () => b.box(0, 0, 0, .06, .28, .05, '#2b363a', { b: 0 })); } }, 0, PI / 2); }
export function chain(b) { for (let i = 0; i < 4; i++) b.box(0, -.07 * i - .07, 0, .035, .055, .015, C.gold, { b: 0, m: .7, r: .3 }); b.poly([[-.05, -.3], [.05, -.3], [.045, -.42], [0, -.46], [-.045, -.42]], .015, C.yellow, { b: 0, m: .4 }); }
