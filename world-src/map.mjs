// The island map. It's drawn once from the same heights, roads and collision shapes the truck drives on, so it can't disagree with the world.
export const BOX = { x: -80, z: -99, w: 164, h: 160 };
export const toMap = (x, z) => [(x - BOX.x) / BOX.w, (z - BOX.z) / BOX.h];
const PAPER = '#f7f2e6', INK = '#0d2f3a';
export function drawMap(city, live, scale = 7) {
  const c = document.createElement('canvas'), w = c.width = Math.round(BOX.w * scale), h = c.height = Math.round(BOX.h * scale), g = c.getContext('2d', { willReadFrequently: false }), N = 2, iw = Math.round(w / N), ih = Math.round(h / N), im = new ImageData(iw, ih), at = (i, j) => city.land(BOX.x + i * N / scale, BOX.z + j * N / scale);
  for (let j = 0; j < ih; j++) for (let i = 0; i < iw; i++) { const y = at(i, j), o = (j * iw + i) * 4, z = BOX.z + j * N / scale; if (y < .18) { const near = Math.max(0, 1 + y / 3.4); im.data.set([168 + near * 30, 205 + near * 12, 208 + near * 4, 255], o); continue; } // real shoreline
    const sh = Math.max(-1, Math.min(1, (at(i - 1, j) - at(i + 1, j) + at(i, j - 1) - at(i, j + 1)) * .55)), north = z < -47, base = y < .95 ? [238, 220, 178] : north ? [170, 166, 190] : [196, 214, 160], k = 1 - sh * .13; im.data.set([base[0] * k, base[1] * k, base[2] * k, 255], o); }
  const t = document.createElement('canvas'); t.width = iw; t.height = ih; t.getContext('2d').putImageData(im, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(t, 0, 0, w, h); g.scale(scale, scale); g.translate(-BOX.x, -BOX.z); g.lineCap = g.lineJoin = 'round';
  for (const [x, z] of city.trees()) { g.fillStyle = z < -47 ? '#7d7896' : '#8fb072'; g.beginPath(); g.arc(x, z, 1.15, 0, 7); g.fill(); }
  const roads = (wd, col) => { g.strokeStyle = col; g.lineWidth = wd; for (const r of live.roads) { g.beginPath(); r.p.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); } }; roads(7.4, INK);
  for (const [id, p] of Object.entries(city.head.places)) if (id !== 'start') { g.beginPath(); g.arc(p.x, p.z, p.r, 0, 7); g.fillStyle = id === 'pixel' ? '#b9b4d2' : '#efe3c6'; g.strokeStyle = INK; g.lineWidth = .7; g.fill(); g.stroke(); }
  roads(6, '#fffdf6'); const b = city.head.bridge; g.fillStyle = '#8d86ad'; g.fillRect(b.x - b.w, b.z1, b.w * 2, b.z0 - b.z1); g.strokeStyle = INK; g.lineWidth = .6; g.strokeRect(b.x - b.w, b.z1, b.w * 2, b.z0 - b.z1); g.setLineDash([1.6, 1.8]); roads(.45, '#c9b98f'); g.setLineDash([]);
  g.fillStyle = INK; for (const s of city.head.solids) { if (s.length === 3) { if (s[2] < 1.2 || s[1] < -84) continue; g.globalAlpha = .55; g.beginPath(); g.arc(s[0], s[1], s[2], 0, 7); g.fill(); } else { if (s[2] * s[3] < 1.1) continue; g.globalAlpha = .62; g.save(); g.translate(s[0], s[1]); g.rotate(-s[4]); g.fillRect(-s[2], -s[3], s[2] * 2, s[3] * 2); g.restore(); } } g.globalAlpha = 1;
  return { canvas: c, scale };
}
export function minimap(el, map, places, colours) {
  const g = el.getContext('2d'); let size = 0; const view = 62; // metres across
  return (x, z, yaw, goal, t) => {
    const css = el.clientWidth; if (!css) return; const d = Math.min(2, devicePixelRatio || 1), s = Math.round(css * d); if (s !== size) el.width = el.height = size = s; const k = s / view, c = s / 2; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#bfdcda'; g.fillRect(0, 0, s, s);
    const m = map.scale; g.drawImage(map.canvas, (x - view / 2 - BOX.x) * m, (z - view / 2 - BOX.z) * m, view * m, view * m, 0, 0, s, s);
    for (const [id, p] of Object.entries(places)) { if (!p.stop) continue; let dx = (p.stop[0] - x) * k, dz = (p.stop[1] - z) * k; const l = Math.hypot(dx, dz), R = c - 11 * d, far = l > R; if (far) { dx *= R / l; dz *= R / l; } const on = goal === id; g.beginPath(); g.arc(c + dx, c + dz, (on ? 7 + Math.sin(t * 5) * 1.2 : far ? 4.2 : 6) * d, 0, 7); g.fillStyle = colours[id]; g.strokeStyle = INK; g.lineWidth = (on ? 3 : 1.8) * d; g.fill(); g.stroke(); }
    g.save(); g.translate(c, c); g.rotate(Math.PI - yaw); g.beginPath(); g.moveTo(0, -10 * d); g.lineTo(7 * d, 8 * d); g.lineTo(0, 4.5 * d); g.lineTo(-7 * d, 8 * d); g.closePath(); g.fillStyle = '#ff6a3d'; g.strokeStyle = '#fff'; g.lineWidth = 2.4 * d; g.stroke(); g.fill(); g.restore();
  };
}
