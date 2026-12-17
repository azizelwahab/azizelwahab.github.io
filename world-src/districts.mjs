// The five districts, the hub and the start plaza. Local space: the centre of the terrace, +z is the front.
import * as T from 'three';
import { C } from './kit.mjs';
import { PLACES, BRIDGE, bridgeY, PATHS, height } from './layout.mjs';
const PI = Math.PI;

const name = (b, x, z, str, size, c, ry = 0) => b.at(x, 0, z, ry, () => { const w = b.width(str, size), up = /[gjpqy]/.test(str) ? size * .23 : 0; b.box(0, 0, .22, w + 1, .26, 1.25, C.concrete, { b: .06 }); if (up) b.box(0, .26, 0, w + .1, up, .3, C.cream, { b: .02 }); b.at(0, .26 + up, 0, () => b.text(str, size, .5, c, { r: .55 })); b.solid(0, .2, w + .8, 1.1); });
const lamp = (b, x, z, c = '#ffd9a0', h = 3.1) => b.at(x, 0, z, () => { b.cyl(0, 0, 0, .16, .3, C.dark, { seg: 8 }); b.cyl(0, .25, 0, .055, h, C.dark, { seg: 6, b: 0 }); b.cyl(0, h + .2, 0, .2, .1, C.dark, { seg: 8, b: .02 }); b.ball(0, h + .5, 0, .23, c, { e: 1, n: 1, seg: 9 }); b.cyl(0, h + .7, 0, .24, .06, C.dark, { seg: 8, b: 0 }); b.round(0, 0, .2); b.mark('lamp', 0, 0, 0); });
const planter = (b, x, z, w = 1.8, d = .8, f) => b.at(x, 0, z, () => { b.box(0, 0, 0, w, .45, d, C.cream); b.box(0, .4, 0, w - .18, .08, d - .18, '#5b4332', { b: 0 }); for (let i = 0; i < w * 2.2; i++) b.blob((b.rand() - .5) * (w - .5), .62 + b.rand() * .14, (b.rand() - .5) * (d - .45), .26 + b.rand() * .1, f && b.rand() < .4 ? f : b.rand() < .5 ? '#5d8f4c' : '#79a755', { d: 1 }); b.solid(0, 0, w, d); });
const bench = (b, x, z, r) => b.at(x, 0, z, r, () => { for (const s of [-.6, .6]) b.box(s, 0, 0, .12, .38, .42, C.dark, { b: .02 }); for (let i = 0; i < 3; i++) b.box(0, .38, -.15 + i * .16, 1.6, .07, .13, C.wood, { b: .02 }); b.box(0, .62, -.27, 1.6, .28, .06, C.wood, { b: .02 }); b.solid(0, 0, 1.6, .5); });
const win = (b, x, y, z, w, h, c = '#ffd9a0') => { b.box(x, y, z, w, h, .1, C.white, { b: .03 }); b.box(x, y + .09, z + .04, w - .18, h - .18, .06, '#27566a', { b: 0, r: .18, m: .2 }); b.box(x, y + .1, z + .045, w - .2, h - .2, .06, c, { b: 0, e: .75, n: 1 }); b.box(x, y, z + .05, .05, h, .08, C.white, { b: 0 }); b.box(x, y - .06, z + .06, w + .16, .08, .18, C.white, { b: .02 }); };
const fan = (b, x, y, z, r = .5) => { b.cyl(x, y, z, r, .24, C.steel, { seg: 14, r: .5, m: .4 }); b.cyl(x, y + .2, z, r * .84, .06, C.deep, { seg: 14, b: 0 }); for (let i = 0; i < 5; i++) b.at(x, y + .27, z, i * PI * .4, () => b.box(r * .4, 0, 0, r * .66, .03, .17, '#a9bcc1', { b: 0 })); b.cyl(x, y + .24, z, .09, .08, C.white, { seg: 8, b: 0 }); };

export function uptime(b) {
  // Operations hall with the server racks in view
  b.at(-3.2, 0, -5.6, () => {
    b.box(0, 0, 0, 15.6, .5, 7.2, C.concrete); b.solid(0, 0, 15.4, 7);
    b.box(0, .5, -2.9, 14.6, 4.3, .5, C.navy); for (const s of [-1, 1]) b.box(s * 7.1, .5, 0, .6, 4.3, 6.4, C.cream);
    b.box(0, .5, -.2, 13.8, .06, 5.6, '#31505e', { b: 0 });
    for (let i = 0; i < 9; i++) { const x = -5.9 + i * 1.48; b.box(x, .56, -.6, 1.06, 3.1, 1.5, '#0e2732', { b: .05, r: .45, m: .3 }); b.box(x, .7, .17, .88, 2.82, .03, '#091a22', { b: 0 }); for (let k = 0; k < 7; k++) { b.box(x - .08, .82 + k * .39, .2, .62, .2, .02, k % 3 === 1 ? '#1d4654' : '#163642', { b: 0 }); b.mark('led', x + .34, .92 + k * .39, .24); } }
    for (let i = 0; i < 6; i++) b.box(-6.9 + i * 2.76, .5, 2.72, .16, 4.2, .2, C.white, { b: .03 }); // glazing bars
    for (const y of [.5, 4.5]) b.box(0, y, 2.72, 14, .2, .26, C.white, { b: .03 });
    b.box(0, 4.8, .1, 16.4, .55, 7.5, C.white); b.box(0, 5.35, .1, 15.6, .12, 6.7, '#b9c4c2', { b: 0 }); b.box(0, 4.92, 3.86, 15.4, .14, .08, C.aqua, { e: .9, b: 0 });
    for (let i = 0; i < 4; i++) { const x = -5.8 + i * 2.7; b.box(x, 5.45, -.7, 2.1, 1, 2, '#dfe6e2', { b: .08 }); for (let k = 0; k < 6; k++) b.box(x, 5.6 + k * .13, .32, 1.7, .05, .05, C.steel, { b: 0 }); fan(b, x, 6.45, -.7, .7); }
    b.tube([[4.9, 5.9, -.7], [5.9, 5.9, -.7], [6.6, 5.7, -.4], [6.6, 5.5, 1.8]], .16, C.steel, { seg: 8, m: .4, r: .4 });
    b.box(5.2, 5.45, 1.9, 1.8, .7, 1, C.coral); b.cyl(6.9, 5.4, -2, .05, 2.6, C.dark, { b: 0, seg: 6 }); b.ball(6.9, 8.1, -2, .11, C.red, { e: 1 });
  });
  // Control tower
  b.at(8.6, 0, -4.6, () => {
    b.cyl(0, 0, 0, 2.5, .5, C.concrete, { seg: 8 }); b.round(0, 0, 2.5);
    b.lathe(0, .5, 0, [[1.75, 0], [1.35, 1.2], [1.1, 6.6], [1.5, 7.6]], C.cream, { seg: 8 }); for (let i = 0; i < 8; i += 2) b.at(0, 0, 0, i * PI / 4 + PI / 8, () => { b.box(0, 1.3, 1.3, .16, 5.5, .12, C.aqua, { e: .75, b: 0 }); }, 0);
    b.box(0, .5, 1.75, 1.1, 1.8, .3, C.navy); b.box(0, .5, 1.92, .74, 1.5, .06, C.aqua, { e: .5, n: 1, b: 0 });
    b.lathe(0, 8.1, 0, [[1.5, 0], [2.5, .45], [2.6, .75], [0, .75]], C.navy, { seg: 16 });
    b.lathe(0, 8.85, 0, [[2.25, 0], [2.72, 1.55]], '#2b7d94', { seg: 16, r: .12, m: .3, e: .16 }); for (let i = 0; i < 16; i++) { const a = i * PI / 8; b.beam([Math.sin(a) * 2.27, 8.85, Math.cos(a) * 2.27], [Math.sin(a) * 2.76, 10.4, Math.cos(a) * 2.76], .05, C.white); }
    b.lathe(0, 10.4, 0, [[2.2, 0], [3.1, .02], [3.15, .3], [1.2, .75], [0, .8]], C.white, { seg: 16 }); b.ring(0, 10.52, 0, 3.13, .07, C.coral, { seg: 32 });
    b.cyl(0, 11.1, 0, .32, .6, C.navy, { seg: 8 }); b.cyl(0, 11.6, 0, .1, 3.4, C.white, { seg: 6, r2: .04, b: 0 }); for (const [y, r] of [[12.5, .7], [13.2, .48], [13.8, .3]]) b.ring(0, y, 0, r, .045, C.steel, { m: .5, r: .4, seg: 18 });
    b.mark('beacon', 0, 15.15, 0);
  });
  // Status wall: the live chart is drawn by a shader
  b.at(-9.8, 0, 4.2, .5, () => { for (const s of [-2.6, 2.6]) { b.box(s, 0, 0, .4, 1.7, .5, C.dark); b.box(s, 0, 0, 1, .25, 1.5, C.concrete); } b.box(0, 1.5, 0, 7.4, 3.7, .42, C.deep, { b: .1 }); b.box(0, 1.5, -.3, 6.4, 3, .3, C.steel); b.mark('wall', 0, 3.35, .23); b.solid(0, 0, 7.2, 1.2); });
  // Three checks, then an incident
  for (let i = 0; i < 3; i++) b.at(4.6 + i * 1.75, 0, 5.3 - i * .35, () => { b.cyl(0, 0, 0, .6, .22, C.concrete, { seg: 12 }); b.cyl(0, .2, 0, .34, 1.5, C.navy, { seg: 12, r2: .28 }); b.cyl(0, 1.68, 0, .46, .16, C.white, { seg: 12 }); b.mark('check', 0, 2.22, 0); b.round(0, 0, .55); });
  b.at(11.4, 0, 8.2, () => { b.cyl(0, 0, 0, 1.75, .12, '#2f4450', { seg: 24, b: .04 }); b.ring(0, .13, 0, 1.55, .06, C.yellow, { seg: 32 }); for (let i = 0; i < 12; i++) b.at(0, .125, 0, i * PI / 6, () => b.box(0, 0, 1.35, .28, .03, .2, C.yellow, { b: 0 })); b.mark('button', 0, .12, 0); });
  // Network pylons
  const tops = [[-13.6, -.5], [13.6, -.2], [-12.6, -11.4], [12.4, -11.6]];
  tops.forEach(([x, z]) => b.at(x, 0, z, () => { b.box(0, 0, 0, 1, .4, 1, C.concrete); for (const [i, k] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.beam([i * .34, .3, k * .34], [i * .1, 5, k * .1], .05, C.steel, { m: .4 }); for (let k = 0; k < 4; k++) { const r = .34 - k * .06, y = .8 + k * 1.1; for (let q = 0; q < 4; q++) { const a = q * PI / 2 + PI / 4, e = a + PI / 2; b.beam([Math.cos(a) * r * 1.4, y, Math.sin(a) * r * 1.4], [Math.cos(e) * r * 1.2, y + 1, Math.sin(e) * r * 1.2], .03, C.steel); } } b.ball(0, 5.3, 0, .38, C.aqua, { e: .8 }); b.ring(0, 5.3, 0, .58, .035, C.white, { seg: 18 }); b.round(0, 0, .6); }));
  for (const [x, z] of tops) b.sag([8.6, 11.8, -4.6], [x, 5.3, z], 1.6, .035, '#2c4550');
  b.at(-13.2, 0, -6, PI / 2, () => { b.box(0, 0, 0, 4.4, 2.1, 1.9, C.coral, { b: .09 }); for (let k = 0; k < 14; k++) b.box(-1.95 + k * .3, .2, .96, .09, 1.7, .06, '#e5633f', { b: 0 }); b.solid(0, 0, 4.4, 1.9); });
  planter(b, -4.2, -.6, 3, .9); planter(b, 1.2, -.6, 3, .9); lamp(b, -5.4, 5.6, '#b9fff0'); lamp(b, 13.4, 6.4, '#b9fff0');
  b.person(-7.4, 7.2, -2.6, { top: C.navy, arm: .5 }); b.person(3.2, 3.1, 1.2, { top: C.coral, board: 1 }); b.person(2.1, 3.7, 2.2, { top: C.white });
  b.at(-3.2, 5.66, -2.35, () => { b.text('Uptime Monitor', 1.5, .42, C.coral, { r: .5 }); for (let i = 0; i < 6; i++) b.box(-5 + i * 2, -.42, -.25, .12, .62, .5, C.dark, { b: 0 }); b.box(0, -.02, -.3, 11.2, .12, .12, C.dark, { b: 0 }); });
}

export function safeops(b) {
  const stripe = (x, y, z, w, h, ry = 0) => b.at(x, y, z, ry, () => { const n = Math.round(w / .5); b.box(0, 0, 0, w, h, .06, C.yellow, { b: 0 }); for (let i = 0; i < n; i++) { const u = -w / 2 + i * w / n, k = w / n * .5; b.at(0, 0, .035, () => b.inlay([[u, 0], [u + k, 0], [Math.min(w / 2, u + k + h * .5), h], [Math.min(w / 2, u + h * .5), h]], '#1d2a30', { b: 0 })); } });
  // Headquarters
  b.at(-6.2, 0, -5.4, () => {
    b.box(0, 0, 0, 9.4, .45, 7.4, C.concrete); b.solid(0, 0, 9.2, 7.2); b.box(0, .45, 0, 8.6, 5.9, 6.4, C.cream, { b: .12 }); b.box(0, 3.25, 0, 8.74, .42, 6.54, C.green, { b: .04 });
    for (let i = 0; i < 4; i++) { if (i !== 1) win(b, -3.1 + i * 2.06, 1.15, 3.2, 1.35, 1.55); win(b, -3.1 + i * 2.06, 4.05, 3.2, 1.35, 1.55); } for (let i = 0; i < 3; i++) b.at(4.32, 0, -2 + i * 2, PI / 2, () => { win(b, 0, 1.15, 0, 1.3, 1.55); win(b, 0, 4.05, 0, 1.3, 1.55); });
    b.box(-1.04, .45, 3.25, 1.5, 2.35, .16, C.greenDark); b.box(-1.04, .5, 3.35, 1.2, 2.1, .06, '#9fd8c0', { b: 0, r: .15, e: .4, n: 1 }); b.box(-1.04, 2.85, 3.9, 2.3, .16, 1.6, C.white); for (const s of [-2, -.1]) b.cyl(s, .45, 4.5, .07, 2.45, C.white, { seg: 8, b: 0 });
    b.box(0, 6.35, 0, 9.1, .38, 6.9, C.white); b.box(0, 6.74, 0, 8.3, .06, 6.1, '#a9b8ae', { b: 0 }); b.box(-2.6, 6.7, -1, 2, .9, 1.7, '#dce3dc'); fan(b, -2.6, 7.58, -1, .6); b.box(2.4, 6.7, -1.2, 2.2, 1.6, 2, C.cream); b.box(2.4, 8.3, -1.2, 2.5, .18, 2.3, C.green);
    // Shield emblem
    b.at(2.3, 8.5, .9, () => { const s = new T.Shape(); s.moveTo(0, 2.5); s.bezierCurveTo(.7, 2.25, 1.1, 2.15, 1.35, 2.15); s.bezierCurveTo(1.4, 1, .95, .35, 0, -.1); s.bezierCurveTo(-.95, .35, -1.4, 1, -1.35, 2.15); s.bezierCurveTo(-1.1, 2.15, -.7, 2.25, 0, 2.5); b.poly(s, .34, C.green, { b: .07, r: .45 }); b.at(0, 0, .33, () => b.poly([[-.72, 1.28], [-.46, 1.54], [-.12, 1.2], [.58, 1.9], [.84, 1.64], [-.12, .68]], .14, C.white, { b: .02 })); b.box(0, -.3, .1, .2, .5, .16, C.dark); });
    b.cyl(-4.1, 6.5, 2.8, .05, 3.4, C.white, { seg: 6, b: 0 }); b.mark('flag', -4.1, 9.3, 2.8);
  });
  // Workshop with a saw-tooth roof
  b.at(7, 0, -6.8, () => {
    b.box(0, 0, 0, 11.4, .4, 7.4, C.concrete); b.solid(0, 0, 11.2, 7.2); b.box(0, .4, 0, 10.8, 3.7, 6.8, '#d5ded6', { b: .1 }); for (let i = 0; i < 26; i++) b.box(-5.2 + i * .416, .5, 3.4, .12, 3.5, .06, '#bccac1', { b: 0 });
    for (let i = 0; i < 4; i++) b.at(-4.05 + i * 2.7, 4.1, 3.5, () => { b.at(0, 0, 0, PI, () => b.at(0, 0, 0, () => b.poly([[-1.35, 0], [1.35, 0], [1.35, 1.75]], 7, C.greenDark, { b: .05 }))); b.box(-1.28, .18, -3.5, .07, 1.3, 6.2, '#ffe3ad', { b: 0, e: .6, n: 1 }); });
    for (const s of [-2.8, 1.2]) { b.box(s, .4, 3.46, 3, 2.9, .12, C.dark, { b: .04 }); for (let k = 0; k < 8; k++) b.box(s, .5 + k * .34, 3.53, 2.7, .28, .06, '#8ba39b', { b: .02 }); stripe(s, 3.3, 3.5, 3, .34); }
    win(b, 4.25, 1.4, 3.42, 1.3, 1.3);
  });
  // Tanks and pipe rack
  for (const [x, z, r, h] of [[12.8, 1, 1.5, 3.6], [12.9, -2.6, 1.3, 4.4]]) b.at(x, 0, z, () => { b.cyl(0, 0, 0, r + .25, .3, C.concrete, { seg: 20 }); b.lathe(0, .3, 0, [[r, 0], [r, h], [r * .7, h + .4], [0, h + .5]], C.white, { seg: 22, r: .45 }); b.lathe(0, h * .55, 0, [[r + .02, 0], [r + .02, .45]], C.green, { seg: 22 }); for (const y of [.9, h * .95]) b.ring(0, y, 0, r + .03, .04, C.steel, { seg: 24 }); for (let k = 0; k < h * 2.6; k++) b.box(-r - .12, .45 + k * .38, 0, .05, .05, .5, C.dark, { b: 0 }); for (const s of [-.25, .25]) b.beam([-r - .12, .3, s], [-r - .12, h + .9, s], .03, C.dark); b.round(0, 0, r + .2); });
  b.tube([[12.8, 3.4, -.5], [12.8, 4.9, -.9], [10.6, 5, -1.6], [10.4, 4.6, -3.4]], .15, C.yellow, { seg: 8 });
  // Checkpoint and barrier
  b.at(-12.4, 0, 6.6, () => { b.box(0, 0, 0, 2.2, .3, 2.2, C.concrete); b.box(0, .3, 0, 1.8, 1, 1.8, C.green); b.box(0, 1.3, 0, 1.7, 1.1, 1.7, '#3e7d86', { r: .15, b: .03, e: .12 }); for (const [i, k] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.box(i * .86, 1.3, k * .86, .1, 1.1, .1, C.white, { b: 0 }); b.box(0, 2.4, 0, 2.3, .26, 2.3, C.white); b.solid(0, 0, 2.1, 2.1); });
  b.at(-10.5, 0, 8, () => { b.box(0, 0, 0, .55, 1.15, .55, C.yellow); b.cyl(0, 1.15, 0, .16, .18, C.red, { e: .7, seg: 10 }); b.mark('barrier', 0, .95, 0); b.round(0, 0, .4); });
  // Report, assess, fix, verify
  for (let i = 0; i < 4; i++) b.at(-4 + i * 3.1, 0, 3.8 - (i % 2) * .1, () => { b.cyl(0, 0, 0, .5, .16, C.concrete, { seg: 12 }); b.cyl(0, .1, 0, .07, 1.5, C.dark, { seg: 6, b: 0 }); b.box(0, 1.45, 0, 1.7, 1.7, .22, C.white, { b: .09 }); b.box(0, 1.55, .09, 1.48, 1.48, .06, C.greenDark, { b: .05 }); b.at(0, 2.3, .16, () => icon(b, i)); b.mark('step', 0, 3.35, 0); b.round(0, 0, .45); if (i < 3) for (let k = 0; k < 3; k++) b.at(1.05 + k * .32, .05, 0, () => b.at(0, 0, 0, () => b.inlay([[-.1, -.16], [.1, 0], [-.1, .16]], C.yellow), -PI / 2)); });
  // Gantry crane
  b.at(5.4, 0, 8.4, -.5, () => { for (const s of [-2.6, 2.6]) { for (const k of [-.8, .8]) b.beam([s, .2, k], [s, 4.3, k * .2], .11, C.yellow, { seg: 4 }); b.box(s, 0, 0, .4, .3, 2.1, C.dark); b.round(s, 0, .9); } b.box(0, 4.2, 0, 6.6, .42, .5, C.yellow); stripe(0, 4.24, .27, 3, .34); b.box(.5, 3.9, 0, .8, .34, .8, C.dark); for (const s of [-.16, .16]) b.beam([.5 + s, 3.9, 0], [.5 + s, 2.6, 0], .02, C.dark); b.box(.5, 1.5, 0, 1.3, 1.1, 1.3, C.wood, { b: .04 }); for (const s of [-.4, 0, .4]) b.box(.5 + s, 1.48, 0, .06, 1.14, 1.34, C.woodDark, { b: 0 }); });
  for (const [x, z] of [[6, 6.9], [11.2, 3.2], [12.2, 2.4], [9.8, 5.2], [10.8, 5.9], [8.9, 6.1]]) b.mark('cone', x, 0, z);
  b.person(-9.2, 5.2, .6, { top: C.yellow, hat: C.yellow, arm: .6 }); b.person(-.8, 5.6, 2.8, { top: C.green, hat: C.white, board: 1 }); b.person(8.4, 2, -.4, { top: C.yellow, hat: C.red }); b.person(9.4, 2.5, -1.4, { top: C.navy, hat: C.yellow, board: 1 });
  lamp(b, -14.2, 1.5); lamp(b, 3.4, .2); planter(b, -10.6, -.4, 2.2, .8, C.yellow); planter(b, -2.2, -.6, 2.4, .8, C.white); b.at(7.2, 4.08, -2.95, () => { b.box(0, 0, 0, 8.2, .16, .7, C.dark, { b: .03 }); b.at(0, .16, -.1, () => b.text('SafeOps', 1.9, .42, C.yellow, { r: .5 })); });
}
function icon(b, i) {
  const w = C.white, o = { b: .015, e: .25, n: 1 };
  if (i === 0) { b.poly([[-.48, -.36], [.48, -.36], [0, .46]], .05, C.yellow, o); b.at(0, 0, .05, () => { b.box(0, -.06, 0, .1, .28, .03, C.dark, { b: 0 }); b.box(0, -.24, 0, .1, .1, .03, C.dark, { b: 0 }); }); }
  if (i === 1) { b.at(-.08, .08, 0, () => b.ring(0, 0, .03, .27, .06, w, { up: 1, seg: 18, e: .25, n: 1 })); b.at(.2, -.22, 0, 0, () => b.box(0, -.26, .03, .11, .34, .06, w, o), 0, .78); }
  if (i === 2) { b.at(0, 0, .02, 0, () => { b.box(0, -.42, 0, .15, .6, .06, w, o); b.ring(0, .24, .03, .19, .075, w, { up: 1, arc: PI * 1.5, seg: 12, e: .25, n: 1 }); }, 0, .7); }
  if (i === 3) b.poly([[-.45, .02], [-.29, .18], [-.1, 0], [.3, .4], [.46, .24], [-.1, -.32]], .06, C.aqua, o);
}

export function skycast(b) {
  // Observatory
  b.at(-4.4, 0, -4.2, () => {
    b.cyl(0, 0, 0, 4.9, .5, C.concrete, { seg: 28 }); b.round(0, 0, 4.7); b.cyl(0, .5, 0, 4.2, 3.2, C.white, { seg: 28 }); b.lathe(0, 1.7, 0, [[4.23, 0], [4.23, .3]], C.sky, { seg: 28 }); b.lathe(0, 3.7, 0, [[4.2, 0], [4.55, .1], [4.55, .4], [3.9, .5]], C.copper, { seg: 28, r: .4, m: .5 });
    const dome = []; for (let i = 0; i <= 9; i++) { const a = i / 9 * PI / 2; dome.push([Math.cos(a) * 3.85, Math.sin(a) * 3.7]); } b.lathe(0, 4.1, 0, dome, C.white, { seg: 28, smooth: true, r: .35, from: 0 });
    for (let i = 0; i < 12; i++) b.at(0, 4.1, 0, i * PI / 6 + .2, () => { const p = []; for (let k = 0; k <= 8; k++) { const a = k / 8 * PI / 2 * .95; p.push([0, Math.sin(a) * 3.73, Math.cos(a) * 3.88]); } b.tube(p, .035, '#d8dfe0', { seg: 4, n: 12 }); });
    b.at(0, 4.1, 0, .45, () => { // slit and telescope
      const n = 12; for (let k = 1; k < n - 1; k++) { const a = (k + .5) / n * PI / 2; b.at(0, Math.sin(a) * 3.74, Math.cos(a) * 3.9, 0, () => b.box(0, -.28, -.02, 1.3, .56, .08, C.deep, { b: 0 }), -a); } for (const s of [-.75, .75]) { const p = []; for (let k = 0; k <= 8; k++) { const a = .1 + k / 8 * 1.35; p.push([s, Math.sin(a) * 3.84, Math.cos(a) * 3.98]); } b.tube(p, .09, C.copper, { seg: 5, m: .5, r: .4, n: 16 }); }
      b.at(0, 2.2, 2.1, 0, () => { b.cyl(0, 0, 0, .5, 3.1, C.navy, { seg: 14 }); b.cyl(0, 2.9, 0, .6, .5, C.copper, { seg: 14, m: .6, r: .35 }); b.cyl(0, 3.35, 0, .48, .06, C.sky, { seg: 14, e: .7, b: 0 }); }, .78);
    });
    b.at(0, 0, 0, .45, () => { b.box(0, .5, 4.1, 1.5, 2.2, .5, C.navy); b.box(0, .55, 4.34, 1.1, 1.9, .05, '#ffe0ac', { b: 0, e: .6, n: 1 }); for (let i = 0; i < 3; i++) b.box(0, 0, 4.8 + i * .34, 2 - i * 0, .46 - i * .15, .36, C.concrete, { b: .03 }); });
    for (let i = 0; i < 5; i++) b.at(0, 0, 0, 1.25 + i * .5, () => win(b, 0, 2.15, 4.2, .9, .95)); for (let i = 0; i < 3; i++) b.at(0, 0, 0, -.35 - i * .5, () => win(b, 0, 2.15, 4.2, .9, .95));
  });
  // Radar tower
  b.at(6.4, 0, -5.8, () => {
    b.box(0, 0, 0, 3, .4, 3, C.concrete); b.solid(0, 0, 2.6, 2.6); const L = [[-1, -1], [1, -1], [1, 1], [-1, 1]], R = (y) => 1.1 - y * .075;
    for (const [i, k] of L) b.beam([i * 1.1, .4, k * 1.1], [i * R(7), 7, k * R(7)], .09, C.copper, { seg: 5, m: .4, r: .5 });
    for (let y = 0; y < 5; y++) for (let q = 0; q < 4; q++) { const [i, k] = L[q], [i2, k2] = L[(q + 1) % 4], a = .5 + y * 1.3, c = a + 1.3; b.beam([i * R(a), a, k * R(a)], [i2 * R(c), c, k2 * R(c)], .04, C.white); b.beam([i * R(c), c, k * R(c)], [i2 * R(c), c, k2 * R(c)], .045, C.white); }
    b.cyl(0, 7, 0, 1, .25, C.white, { seg: 16 }); b.cyl(0, 7.25, 0, .3, .5, C.navy, { seg: 12 }); b.mark('dish', 0, 7.75, 0);
  });
  // Radome
  b.at(8.9, 0, 1.6, () => { b.cyl(0, 0, 0, 1.75, .7, C.cream, { seg: 12 }); const g = new T.IcosahedronGeometry(1.85, 1); g.translate(0, 2.2, 0); b.add(g, (p, n) => n.y > .3 ? '#ffffff' : n.x > 0 ? '#eef5f6' : '#dbe9ee', { jit: 0, r: .5 }); b.round(0, 0, 1.8); });
  // A low fence closes the narrow corner between the radome and the rocks
  for (const [x, z, w, r] of [[12.5, -1.6, 4.2, .35], [12.9, 3.5, 3.6, -.25]]) b.at(x, 0, z, r, () => { for (const s of [-.5, 0, .5]) b.box(s * w, 0, 0, .16, .95, .16, C.white, { b: .03 }); for (const y of [.4, .72]) b.box(0, y, 0, w, .12, .07, C.sky, { b: .02 }); b.solid(0, 0, w, .3); });
  // Weather garden
  b.at(2.4, 0, 3.4, () => {
    for (const [x, z, h] of [[0, 0, 1.2], [1.8, .7, .9]]) b.at(x, 0, z, .3, () => { for (const [i, k] of [[-.3, -.25], [.3, -.25], [.3, .25], [-.3, .25]]) b.beam([i, 0, k], [i, h, k], .04, C.white); for (let s = 0; s < 6; s++) b.box(0, h + s * .13, 0, .84, .07, .66, C.white, { b: .02 }); b.box(0, h + .82, 0, 1, .09, .8, C.sky, { b: .02 }); b.round(0, 0, .5); });
    b.cyl(-1.5, 0, 1, .2, .6, C.copper, { seg: 12, m: .6, r: .35 }); b.lathe(-1.5, .6, 1, [[.18, 0], [.34, .22]], C.copper, { seg: 12, m: .6, r: .35 });
  });
  b.at(-10.6, 0, 3, () => { b.cyl(0, 0, 0, .3, .25, C.concrete, { seg: 10 }); b.cyl(0, .2, 0, .07, 5.2, C.white, { seg: 8, b: 0 }); for (let i = 0; i < 5; i++) b.lathe(0, .5 + i * .9, 0, [[.075, 0], [.075, .45]], C.red, { seg: 8 }); b.mark('sock', 0, 5.2, 0); b.round(0, 0, .3); });
  b.mark('turbine', 12.2, 0, -8.5); b.mark('turbine', -12.6, 0, -6.4); b.mark('anemo', 2.2, 0, 1); b.at(2.2, 0, 1, () => { b.cyl(0, 0, 0, .05, 3.4, C.white, { seg: 6, b: 0 }); b.box(0, 2.2, 0, 1, .05, .05, C.white, { b: 0 }); });
  for (let i = 0; i < 3; i++) b.at(10.2 + i * .1, 0, 6.2 + i * 1.75, -1.3, () => { b.beam([0, 0, -.2], [0, .8, -.2], .06, C.steel); b.at(0, .85, 0, 0, () => { b.box(0, 0, 0, 1.6, .08, 1.15, C.steel, { b: .02 }); for (let u = 0; u < 4; u++) for (let v = 0; v < 3; v++) b.box(-.57 + u * .38, .07, -.36 + v * .36, .34, .03, .32, '#1c3f78', { b: 0, r: .2, m: .4 }); }, .5); b.round(0, 0, .8); });
  for (const [x, y, z, s] of [[-4, 12.2, -5, 1.25], [5, 13.8, -3.5, 1], [10.5, 11, 3.5, .8], [-11, 10.6, 2.5, .75]]) b.mark('cloud', x, y, z), b.marks.cloud.at(-1).push(s);
  b.person(1, 6, .5, { top: C.sky, board: 1 }); b.person(4.8, 2.2, 2.4, { top: C.copper, arm: .7 }); lamp(b, -11.2, 3.6, '#dff3ff'); lamp(b, 13, 8.6, '#dff3ff'); b.at(9.8, 0, 6.2, -.5, () => { for (const s of [-2, 2]) { b.box(s, 0, 0, .24, 1.5, .3, C.dark, { b: .03 }); b.box(s, 0, 0, .7, .16, .9, C.concrete); } b.box(0, 1.35, 0, 5.5, 3.1, .34, C.dark, { b: .08 }); b.mark('screen', 0, 2.9, .19); b.solid(0, 0, 5.3, .8); }); bench(b, 10.4, -1.6, -1.3); name(b, -6.6, 5.2, 'SkyCast', 1.7, '#12567e', .42);
}

export function budgify(b) {
  const festoon = (a, c, drop, n = 9) => { b.sag(a, c, drop, .025, C.woodDark); for (let i = 1; i < n; i++) { const t = i / n; b.ball(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - Math.sin(t * PI) * drop - .13, a[2] + (c[2] - a[2]) * t, .11, '#ffcf7a', { e: 1, seg: 7 }); } };
  const bunting = (a, c, drop, n = 11) => { b.sag(a, c, drop, .02, C.woodDark); const K = [C.coral, C.yellow, C.aqua, C.white, C.red]; for (let i = 1; i < n; i++) { const t = i / n; b.at(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - Math.sin(t * PI) * drop, a[2] + (c[2] - a[2]) * t, Math.atan2(-(c[2] - a[2]), c[0] - a[0]), () => { b.inlay([[-.2, 0], [0, -.46], [.2, 0]], K[i % 5]); b.inlay([[.2, 0], [0, -.46], [-.2, 0]], K[i % 5]); }); } };
  // Striped marquee
  b.at(-3.4, 0, -5.6, () => {
    b.cyl(0, 0, 0, 6.2, .35, '#d9b98a', { seg: 32 }); b.round(0, 0, 5.6); const n = 24;
    for (let i = 0; i < n; i++) { const o = { seg: 2, from: i / n * PI * 2, arc: PI * 2 / n, r: .75 }, k = i % 2 ? C.coral : C.white; if (Math.abs(((i + .5) / n * 360 + 180) % 360 - 180 - 20) > 26) b.lathe(0, .35, 0, [[5.3, 0], [5.3, 2.7]], k, o); b.lathe(0, 3.05, 0, [[5.75, 0], [4.1, 1.15], [2.2, 2.75], [.75, 4.3], [.16, 5.3]], k, o); b.at(0, 3.05, 0, (i + .5) / n * PI * 2, () => b.at(0, 0, 5.72, () => { const s = new T.Shape(); s.moveTo(-.74, .04); s.lineTo(.74, .04); s.lineTo(.74, -.28); s.absarc(0, -.28, .74, 0, -PI, true); b.poly(s, .06, i % 2 ? C.white : C.coral, { b: 0, curve: 6 }); })); }
    b.cyl(0, 8.2, 0, .08, 1.7, C.gold, { seg: 8, m: .6, r: .35, b: 0 }); b.ball(0, 8.3, 0, .24, C.gold, { m: .6, r: .35 }); b.mark('flag', 0, 9.2, 0);
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + .2; b.beam([Math.sin(a) * 5.5, 3.1, Math.cos(a) * 5.5], [Math.sin(a) * 7.4, .05, Math.cos(a) * 7.4], .03, C.rope); b.cyl(Math.sin(a) * 7.4, 0, Math.cos(a) * 7.4, .08, .3, C.wood, { seg: 6, b: 0 }); }
    b.cyl(0, .35, 0, 4.6, .03, '#ffdf9e', { e: .55, b: 0, seg: 24 }); b.at(0, .35, 0, .35, () => { for (const x of [-1.6, 0, 1.6]) { b.cyl(x, 0, 2.8, .5, .7, C.white, { seg: 12 }); b.cyl(x, .7, 2.8, .12, .25, C.coral, { seg: 7 }); } });
  });
  // Stage
  b.at(7.2, 0, -6.4, -.25, () => {
    b.box(0, 0, 0, 8.4, .8, 4.6, C.wood, { b: .05 }); b.solid(0, 0, 8.2, 4.6); for (let i = 0; i < 14; i++) b.box(-3.9 + i * .6, .78, 0, .54, .06, 4.5, i % 2 ? '#b98355' : '#c48f60', { b: 0 }); for (let i = 0; i < 2; i++) b.box(0, 0, 2.55 + i * .35, 2, .54 - i * .27, .4, C.woodDark, { b: .02 });
    const arch = (r, z, c, t) => { const p = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * PI; p.push([Math.cos(a) * r, .8 + Math.sin(a) * r * .95, z]); } b.tube(p, t, c, { seg: 8, n: 36, r: .5 }); }; arch(3.8, 1.5, C.coral, .2); arch(3.4, 0, C.yellow, .18); arch(3, -1.4, C.aqua, .16);
    for (let i = 1; i < 14; i++) { const a = i / 14 * PI; b.ball(Math.cos(a) * 3.8, .8 + Math.sin(a) * 3.61, 1.74, .13, '#fff0c9', { e: 1, seg: 7 }); }
    b.box(0, .84, -1.5, 5.2, 2.6, .14, C.navy, { b: .05 }); b.at(0, 1.9, -1.4, () => b.text('Plan. Book. Budget.', .46, .07, C.yellow, { e: .5, b: .01 })); for (const s of [-3.3, 3.3]) { b.box(s, .84, .9, .8, 1.5, .7, C.dark); for (const y of [1.2, 1.85]) b.at(s, y, 1.26, 0, () => b.cyl(0, 0, 0, .25, .05, '#46565e', { seg: 12, b: 0 }), PI / 2); }
    b.cyl(.5, .84, .7, .03, 1.2, C.steel, { seg: 5, b: 0 }); b.ball(.5, 2.08, .74, .08, C.dark, { seg: 7 });
  });
  // Vendor booths
  [[-13, -2.6, 1.15, C.coral], [-13.1, 2, 1.35, C.yellow], [12.8, 1.4, -1.35, C.aqua], [12.3, 5.8, -1.15, C.red]].forEach(([x, z, r, c], q) => b.at(x, 0, z, r, () => {
    b.box(0, 0, .3, 3.1, 1, .9, C.wood, { b: .05 }); b.box(0, 1, .3, 3.3, .1, 1.1, C.cream); for (let i = 0; i < 6; i++) b.box(-1.28 + i * .51, .08, .78, .4, .84, .05, i % 2 ? c : C.white, { b: 0 }); for (const s of [-1.5, 1.5]) for (const k of [-1, .95]) b.beam([s, 0, k], [s, k > 0 ? 2.35 : 2.75, k], .06, C.woodDark);
    for (let i = 0; i < 8; i++) b.at(-1.575 + i * .45, 2.75, -1.1, 0, () => b.box(0, 0, 1.15, .45, .07, 2.45, i % 2 ? c : C.white, { b: 0 }), .17); for (let i = 0; i < 8; i++) b.at(-1.575 + i * .45, 2.33, 1.28, () => b.at(0, 0, 0, () => { const s = new T.Shape(); s.moveTo(-.225, .05); s.lineTo(.225, .05); s.absarc(0, -.1, .225, 0, -PI, true); b.poly(s, .04, i % 2 ? c : C.white, { b: 0, curve: 4 }); }));
    b.box(0, 0, -1, 3.1, 2.6, .1, C.cream, { b: .02 }); for (let i = 0; i < 4; i++) q % 2 ? b.ball(-1.1 + i * .72, 1.25, .3, .2, [C.red, C.yellow, C.coral, C.green][i], { seg: 9 }) : b.cyl(-1.1 + i * .72, 1.1, .3, .2, .34, [C.coral, C.navy, C.yellow, C.aqua][i], { seg: 10 }); b.solid(0, 0, 3.2, 2.2); b.person(0, -.4, 0, { top: c === C.aqua ? C.navy : C.white, arm: .2 });
  }));
  // Budget bars and a stack of coins
  b.at(3.6, 0, 2.4, -.2, () => { b.box(0, 0, 0, 5, .3, 1.8, C.cream); [1.3, 2.2, 1.7, 3].forEach((h, i) => { b.box(-1.75 + i * 1.05, .3, 0, .78, h, .78, [C.yellow, C.coral, C.aqua, C.green][i], { b: .07, r: .5 }); }); b.box(0, .3, .72, 4.5, .06, .06, C.navy, { b: 0 }); b.solid(0, 0, 4.9, 1.7); });
  b.at(-.6, 0, 3.4, () => { const s = (x, z, n) => { for (let i = 0; i < n; i++) { const o = (b.rand() - .5) * .12; b.cyl(x + o, i * .2, z + o * .6, .58, .19, i % 2 ? '#eeb23e' : C.gold, { seg: 18, m: .65, r: .32, b: .035 }); } }; s(0, 0, 9); s(1.15, .35, 5); s(.5, 1.1, 3); b.round(.5, .4, 1.3); });
  for (const [x, z, c] of [[-7.2, 4.4, C.coral], [-9.2, 7.6, C.yellow], [9, 9.4, C.aqua]]) b.at(x, 0, z, () => { b.cyl(0, 0, 0, .4, .08, C.dark, { seg: 10 }); b.cyl(0, 0, 0, .05, 2.6, C.woodDark, { seg: 6, b: 0 }); b.cyl(0, .8, 0, .75, .08, C.white, { seg: 16 }); for (let i = 0; i < 8; i++) b.lathe(0, 2.2, 0, [[1.5, 0], [.06, .62]], i % 2 ? c : C.white, { seg: 1, from: i * PI / 4, arc: PI / 4 }); for (let i = 0; i < 3; i++) { const a = i * 2.1 + .5; b.cyl(Math.sin(a) * 1.15, 0, Math.cos(a) * 1.15, .22, .45, C.wood, { seg: 10 }); } b.round(0, 0, .9); });
  const poles = [[-9.6, 1.4], [-5, 8.4], [5.4, 8], [10.4, -1.8]]; poles.forEach(([x, z]) => { b.cyl(x, 0, z, .09, 4.6, C.woodDark, { seg: 7, b: 0 }); b.ball(x, 4.65, z, .16, C.gold, { m: .6, r: .35, seg: 8 }); b.round(x, z, .2); });
  festoon([-9.6, 4.5, 1.4], [-5, 4.5, 8.4], .9); festoon([-5, 4.5, 8.4], [5.4, 4.5, 8], 1.1, 12); festoon([5.4, 4.5, 8], [10.4, 4.5, -1.8], 1, 11); bunting([-9.6, 4.3, 1.4], [-6.8, 5.2, -1.6], .6, 7); bunting([10.4, 4.3, -1.8], [4, 4.3, -4], .6, 8); bunting([-5, 4.1, 8.4], [5.4, 4.1, 8], 1.3, 14);
  b.mark('balloon', 13.4, 0, -9.4); for (const [x, z] of [[15.2, 3.6], [15.6, 2.4], [14.5, 1.9]]) b.mark('crate', x, 0, z);
  b.person(2.2, 5.6, -2.6, { top: C.yellow, arm: .6 }); b.person(3.2, 5.9, -3.2, { top: C.coral }); b.person(-6.4, 5.6, 2.4, { top: C.aqua }); b.person(-10.4, -1.3, -1.7, { top: C.red }); b.person(9.4, 2.4, 1.6, { top: C.green }); b.person(6.2, -1.6, 2.7, { top: C.navy, arm: .8 }); b.person(7.4, -1.2, 3.1, { top: C.coral }); b.person(-1.6, 1.2, 3, { top: C.white });
  planter(b, -15.4, 1.4, .9, 2, C.coral); planter(b, 14.6, 9.4, 1.6, .9, C.yellow); name(b, 7.7, 10.7, 'Budgify', 1.7, C.coral, -.12);
}

export function pixel(b) {
  const S = C.stone, L = C.stoneLight, D = C.stoneDark, cy = '#5ff2ff';
  const course = (w, h, d, o = {}) => { // dressed stone blocks with gaps, not a plain box
    b.box(0, 0, 0, w - .16, h, d - .16, D, { b: 0 }); const rows = Math.round(h / .62); for (let r = 0; r < rows; r++) { const n = Math.max(1, Math.round(w / 1.15)), off = r % 2 ? .5 : 0; for (let i = 0; i < n + (off ? 1 : 0); i++) { let x0 = -w / 2 + (i - off) * w / n, x1 = x0 + w / n; x0 = Math.max(-w / 2, x0); x1 = Math.min(w / 2, x1); if (x1 - x0 < .2 || b.rand() < (o.miss || .04)) continue; b.box((x0 + x1) / 2, r * h / rows + .02, 0, x1 - x0 - .06, h / rows - .05, d + b.rand() * .1, b.rand() < .2 ? L : b.rand() < .1 ? '#55664f' : b.rand() < .3 ? '#6b5f74' : S, { b: .06, jit: .2, r: .95 }); } } };
  const rune = (x, y, z, k, s = 1, rx = 0) => b.at(x, y, z, 0, () => { const R = [[[-.2, 0, -.2, .8], [-.2, .8, .2, .5], [.2, .5, -.2, .3]], [[0, 0, 0, .85], [-.22, .62, 0, .85], [.22, .62, 0, .85], [-.2, .3, .2, .3]], [[-.2, 0, .2, .8], [.2, 0, -.2, .8], [-.2, .8, .2, .8]], [[-.2, 0, 0, .42], [.2, 0, 0, .42], [0, .42, 0, .85]], [[-.2, 0, -.2, .8], [.2, 0, .2, .8], [-.2, .5, .2, .3]]][k % 5]; for (const [x0, y0, x1, y1] of R) b.beam([x0, y0, 0], [x1, y1, 0], .045, cy, { e: .62, seg: 4 }); }, rx, 0, s);
  // Steps and gate
  b.at(0, 0, -5.4, () => {
    for (let i = 0; i < 5; i++) b.box(0, i * .3, -i * .55 + 1.1, 11.6 - i * .7, .32, 6.5 - i * .4, i % 2 ? S : L, { b: .07, r: .95 }); b.solid(0, -.4, 11, 5.6);
    for (const s of [-1, 1]) {
      b.at(s * 4.5, 1.2, -1.6, () => { course(3.4, s > 0 ? 9.6 : 7.4, 3.2, { miss: .05 }); const H = s > 0 ? 9.6 : 7.4; b.box(0, H, 0, 3.9, .45, 3.7, L, { b: .1 }); for (let i = 0; i < 4; i++) for (const k of [-1.5, 1.5]) if (!(s < 0 && i > 1)) b.box(-1.5 + i, H + .42, k, .62, .85, .5, S, { b: .07 }); for (const k of [-.6, .6]) if (s > 0 || k < 0) for (const q of [-1.6, 1.6]) b.box(q, H + .42, k, .5, .85, .62, S, { b: .07 });
        b.box(0, 3.4, 1.62, .55, 1.7, .12, D, { b: .04 }); b.box(0, 3.5, 1.69, .34, 1.45, .05, '#ffb163', { e: .9, b: 0 }); if (s > 0) { b.lathe(0, H + .9, 0, [[1.9, 0], [1.1, 2.1], [0, 4]], '#2f4f74', { seg: 8 }); b.cyl(0, H + 4.7, 0, .05, 1.2, C.gold, { seg: 5, b: 0 }); b.mark('flag', 0, H + 5.5, 0); } });
      b.at(s * 4.5, 5.2, .12, () => { b.box(0, 2.3, .1, 1.5, .1, .12, C.woodDark, { b: 0 }); b.poly([[-.62, 2.3], [.62, 2.3], [.62, -.3], [0, -.9], [-.62, -.3]], .07, s > 0 ? '#2b5f8a' : '#8a2f3f', { b: 0 }); b.at(0, .5, .09, () => rune(0, 0, 0, s + 1, 1.1)); });
    }
    // Pointed arch made of wedge stones
    const A = (t) => { const a = t * PI, r = 2.75; return [Math.cos(a) * r, 3.9 + Math.sin(a) ** .8 * 3.5]; }; for (let i = 0; i < 13; i++) { const [x, y] = A((i + .5) / 13), [x1, y1] = A(i / 13), [x2, y2] = A((i + 1) / 13); b.at(x, y, -1.4, 0, () => b.box(0, -.5, 0, Math.hypot(x2 - x1, y2 - y1) - .05, 1, 2.2, i === 6 ? C.gold : i % 2 ? L : S, { b: .08, r: .9 }), 0, Math.atan2(y2 - y1, x2 - x1) + PI); }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.box(s * 2.75, 1.4 + i * .64, -1.4, 1, .6, 2.2, i % 2 ? S : L, { b: .08 }); b.box(0, 7.7, -1.4, 7, 1.5, 1.9, S, { b: .12 }); b.box(0, 9.15, -1.4, 7.6, .4, 2.4, L); for (let i = 0; i < 5; i++) rune(-2.2 + i * 1.1, 8.05, -.38, i, .95);
    b.mark('portal', 0, 4.1, -1.2);
  });
  // Broken walls
  for (const [x, z, r, w, h] of [[-10.4, -5, .35, 5.2, 4], [10.6, -4.8, -.4, 5, 3.2], [-13.6, .4, 1.2, 4, 2], [14.2, .2, -1.15, 4, 2.2]]) b.at(x, 0, z, r, () => { course(w, h, 1.3, { miss: .1 }); for (let i = 0; i < w / 1.15; i++) if (b.rand() < .55) b.box(-w / 2 + .5 + i * 1.15, h - .05, 0, .7, .35 + b.rand() * .8, 1.1, S, { b: .08 }); b.solid(0, 0, w, 1.5); });
  // Rune circle
  for (let i = 0; i < 7; i++) { const a = -1.15 + i * .42 + (i > 2 ? .35 : 0) + (i > 3 ? .2 : 0), x = Math.sin(a) * 11.5, z = Math.cos(a) * 9 - 1; if (Math.abs(x) < 4.5) continue; b.at(x, 0, z, a + PI, () => { const h = 2.2 + b.rand() * 1.4; b.at(0, 0, 0, 0, () => { b.poly([[-.62, -.3], [.62, -.3], [.5, h], [-.1, h + .42], [-.48, h * .9]], .6, b.rand() < .5 ? S : L, { b: .12, r: .95 }); rune(0, h * .35, .64, i, 1); b.at(0, 0, 0, PI, () => rune(0, h * .35, .05, i, 1)); }, (b.rand() - .5) * .16, (b.rand() - .5) * .2); b.round(0, .3, .75); }); }
  // The sword in the stone
  b.at(7.4, 0, 3.2, -.35, () => { b.rock(0, .5, 0, 1.7, S, { sy: .8 }); b.rock(1.1, .2, .7, .8, L); b.round(0, 0, 1.7); b.at(0, 1.2, 0, 0, () => { b.poly([[-.42, 0], [.42, 0], [.42, 4], [-.42, 4]], .2, '#cfe3ee', { b: .09, m: .75, r: .22 }); b.box(0, .4, .1, .1, 3.3, .26, cy, { e: .7, b: 0 }); b.box(0, 4, .1, 2.2, .34, .42, C.gold, { m: .7, r: .3 }); for (const s of [-1.15, 1.15]) b.ball(s, 4.17, .1, .26, C.gold, { m: .7, r: .3 }); b.cyl(0, 4.3, .1, .14, 1.2, '#6b3a2c', { seg: 8 }); b.ball(0, 5.65, .1, .28, cy, { e: .9 }); }, .06, .14); });
  for (const [x, z] of [[-3.6, .9], [3.6, .9], [-4.6, 7.4], [4.6, 7.4]]) b.at(x, 0, z, () => { b.cyl(0, 0, 0, .5, .3, S, { seg: 6 }); b.cyl(0, .3, 0, .2, 1.3, D, { seg: 6, b: 0 }); b.lathe(0, 1.55, 0, [[.2, 0], [.55, .45], [.45, .5], [0, .3]], D, { seg: 8, m: .5, r: .5 }); b.ball(0, 1.95, 0, .3, '#ff9a3c', { e: 1.5, seg: 7 }); b.mark('flame', 0, 2.05, 0); b.round(0, 0, .5); });
  for (const [x, z, s] of [[-9.4, 5.4, 1], [-12.4, -8.4, 1.4], [12.4, -8.6, 1.2], [11.8, 7, .9]]) b.at(x, 0, z, b.rand() * 6, () => { b.tube([[0, -.2, 0], [.1, 1.5, 0], [-.15, 2.8, .1], [.3, 4, 0]], .2, '#3a3040', { seg: 6 }); for (let i = 0; i < 6; i++) { const a = i * 1.1, y = 1.8 + i * .36; b.tube([[0, y, 0], [Math.sin(a) * .9, y + .6, Math.cos(a) * .9], [Math.sin(a + .4) * 1.5, y + 1.4, Math.cos(a + .4) * 1.5]], .07, '#3a3040', { seg: 4 }); } b.round(0, 0, .35); }, 0, 0, s);
  for (const [x, y, z, s] of [[-8.2, 7.4, -7, 1.2], [8.8, 9.5, -9, 1.5], [-5.5, 12.6, -10, .9], [4.4, 14.4, -9.5, 1.1], [-12, 5.4, -3, .7], [12.8, 6, -3.4, .8]]) b.mark('float', x, y, z), b.marks.float.at(-1).push(s);
  for (let i = 0; i < 16; i++) { const a = b.rand() * 6.3, r = 6 + b.rand() * 9, x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.abs(x) < 5 || z > 9) continue; b.rock(x, .1, z, .25 + b.rand() * .4, b.rand() < .4 ? L : S, { d: 0 }); }
  for (const [x, z, s] of [[-7.6, 1.4, 1], [-8.3, 2.1, .7], [9.8, -1.4, .9], [-11.6, 3.6, .8], [4.6, 10.8, .6]]) b.at(x, 0, z, 0, () => { for (let i = 0; i < 5; i++) b.at((b.rand() - .5) * .7, 0, (b.rand() - .5) * .7, b.rand() * 6, () => b.lathe(0, -.1, 0, [[.17, 0], [.24, .8 + b.rand() * .5], [0, 1.4 + b.rand() * .7]], '#58d9ee', { seg: 5, e: .55, r: .2 }), (b.rand() - .5) * .9, (b.rand() - .5) * .9); }, 0, 0, s);
  b.person(1.6, 4.4, 2.9, { top: '#2b5f8a', arm: .7 }); name(b, 8.2, 8.9, 'PixelQuest 3D', 1.25, '#59d8ea', -.1);
}

export function hub(b) {
  // Gateway: a ring every request passes, with five beams pointing at the districts
  b.cyl(0, 0, 0, 4.3, .34, C.cream, { seg: 40 }); b.lathe(0, .34, 0, [[3.9, 0], [3.9, .24], [3.45, .24], [3.45, 0]], C.navy, { seg: 40 }); b.cyl(0, .3, 0, 3.45, .16, '#3fb9b4', { seg: 36, r: .08, b: 0 }); b.round(0, 0, 4.2);
  b.cyl(0, .3, 0, 1.5, .7, C.cream, { seg: 5 }); b.lathe(0, 1, 0, [[1.1, 0], [.55, 4.4], [.34, 4.7]], C.navy, { seg: 5 }); for (let i = 0; i < 5; i++) b.at(0, 0, 0, (i + .5) * PI * .4 + PI / 5, () => { b.box(0, 1.3, .84, .12, 3.3, .06, C.aqua, { e: .9, b: 0 }); }, 0); b.mark('core', 0, 6.5, 0);
  for (const [i, k] of [0, 1, 2, 3, 4].entries()) { const a = i * PI * .4; b.tube([[Math.sin(a) * 1.4, .8, Math.cos(a) * 1.4], [Math.sin(a) * 2.1, 1.7, Math.cos(a) * 2.1], [Math.sin(a) * 2.8, .5, Math.cos(a) * 2.8]], .05, '#c8fff3', { seg: 5, e: .35 }); }
  // Finger post
  b.at(7.4, 0, 7, () => {
    b.cyl(0, 0, 0, .35, .25, C.concrete, { seg: 10 }); b.cyl(0, .2, 0, .09, 4.7, C.woodDark, { seg: 7, b: 0 }); b.ball(0, 4.95, 0, .18, C.gold, { m: .6, r: .35 }); b.round(0, 0, .4);
    [['Uptime Monitor', PLACES.uptime, C.navy], ['SafeOps', PLACES.safeops, C.greenDark], ['SkyCast', PLACES.skycast, '#2b7fa8'], ['Budgify', PLACES.budgify, '#d9552f'], ['PixelQuest 3D', PLACES.pixel, '#5b4b8a']].forEach(([s, p, c], i) => { const a = Math.atan2(-(p.z - 7), p.x - 7.4), left = Math.cos(a) < 0, w = b.width(s, .36) + .7; b.at(0, 4.25 - i * .58, 0, left ? a + PI : a, () => { const k = left ? -1 : 1; const pts = [[.1, 0], [w, 0], [w + .3, .24], [w, .48], [.1, .48]].map(([x, y]) => [x * k, y]); if (left) pts.reverse(); b.at(0, 0, -.05, () => b.poly(pts, .12, c, { b: .02 })); b.at(k * (w / 2 + .12), .12, .07, () => b.text(s, .36, .03, C.white, { b: 0 })); b.at(k * (w / 2 + .12), .12, -.05, PI, () => b.text(s, .36, .03, C.white, { b: 0 })); }); });
  });
  for (let i = 0; i < 5; i++) { const a = [1.28, 2.34, 3.66, 5.22, 5.72][i]; bench(b, Math.sin(a) * 9.6, Math.cos(a) * 9.6, a + PI); } for (const a of [.5, 2.6, 4.06, 5.02]) lamp(b, Math.sin(a) * 10.2, Math.cos(a) * 10.2);
  for (const a of [1.06, 3.88, 5.47]) b.at(Math.sin(a) * 10, 0, Math.cos(a) * 10, a, () => planter(b, 0, 0, 2.6, .9, C.coral)); b.person(-8.1, 5.9, 2, { top: C.coral }); b.person(-7.4, 6.9, 3.4, { top: C.navy, arm: .5 });
}

export function start(b) {
  // Name, set big beside the road, the way you would sign a place
  b.at(-14.6, height(-11.6, 30.6) - 1.5, -7.4, .34, () => { const w = b.width('Aziz El Wahab', 2.75), a = b.width('Aziz ', 2.75); b.box(0, -.6, .35, w + 2, 1, 3, '#d8c9a8', { b: .12 }); b.at(-w / 2, .4, -.1, () => b.text('Aziz', 2.75, .9, C.coral, { r: .5, left: 1 })); b.at(-w / 2 + a, .4, -.1, () => b.text('El Wahab', 2.75, .9, C.white, { r: .5, left: 1 })); b.solid(0, .35, w + 1.4, 2.4); });
  b.at(9.2, 0, -6.2, -.25, () => { for (const s of [-2.4, 2.4]) { b.cyl(s, 0, 0, .12, 2, C.woodDark, { seg: 7, b: 0 }); b.round(s, 0, .3); } b.box(0, 1.5, 0, 6.2, 2.5, .24, C.navy, { b: .08 }); b.box(0, 1.6, .1, 5.95, 2.3, .08, '#164a5e', { b: .04 }); b.at(0, 3.05, .18, () => b.text('Backend City', .72, .07, C.yellow, { b: .01 })); b.at(0, 2.4, .18, () => b.text('Every stop is a project', .39, .05, C.white, { b: 0 })); b.at(0, 1.85, .18, () => b.text('Five to visit', .39, .05, C.white, { b: 0 })); });
  lamp(b, 7.6, -2.7); lamp(b, -5.2, -2.4); for (const [x, z] of [[8.2, 6.9], [9.3, 7.2], [8.6, 8.1]]) b.mark('crate', x, 0, z);
  for (let i = 0; i < 6; i++) b.mark('cone', -5.0 + i * .02 - (i % 3) * .9, 0, 8.9 + Math.floor(i / 3) * 1.1);
}

export function bridge(b) {
  const { x, z0, z1, w } = BRIDGE, n = 18, S = C.stone, L = C.stoneLight; const Y = (t) => bridgeY(z0 + (z1 - z0) * t);
  for (let i = -2; i < n + 2; i++) { const t = (i + .5) / n, z = z0 + (z1 - z0) * t, y = Y(Math.max(0, Math.min(1, t))), r = Math.atan2(Y(Math.min(1, t + .03)) - Y(Math.max(0, t - .03)), .06 * (z0 - z1)); b.at(x, y, z, 0, () => { b.box(0, -.5, 0, w * 2 + .5, .5, .78, i % 2 ? '#77758f' : '#6a6883', { b: .05, jit: .12 }); for (const s of [-1, 1]) { b.box(s * (w + .1), 0, 0, .5, .75, .76, b.rand() < .3 ? L : S, { b: .07, jit: .14 }); if (i % 4 === 0) { b.box(s * (w + .1), .7, 0, .72, .5, .72, L, { b: .09 }); b.ball(s * (w + .1), 1.42, 0, .22, '#5ff2ff', { e: 1, seg: 8 }); } } }, r); }
  const s = new T.Shape(); s.moveTo(z1 - 1.5, Y(1) - .45); for (let i = n; i >= 0; i--) s.lineTo(z1 + (z0 - z1) * (1 - i / n), Y(i / n) - .45); s.lineTo(z0 + 1.5, Y(0) - .45); s.lineTo(z0 + 1.5, -3); s.lineTo(z0 - .5, -3); const c = (z0 + z1) / 2, R = (z0 - z1) / 2 - .7; s.lineTo(c + R, .2); s.absellipse(c, .2, R * .98, 4, 0, PI, false, 0); s.lineTo(z1 + .5, -3); s.lineTo(z1 - 1.5, -3);
  b.at(x + w, 0, 0, -PI / 2, () => b.poly(s, w * 2, S, { b: .12, curve: 14, r: .95 })); b.solid(x - w - .15, (z0 + z1) / 2, .5, z0 - z1 + 2.5); b.solid(x + w + .15, (z0 + z1) / 2, .5, z0 - z1 + 2.5);
}
