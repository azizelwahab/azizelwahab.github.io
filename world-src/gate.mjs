// Welcome page: the opening title, and the two halves that follow the pointer, a thumb or the keyboard. The page works without this file.
import { Sound } from './sound.mjs';
// How far the name has fallen back, t seconds after someone enters: it leans in, falls away fastest near the middle, and lands softly.
// sound/make.py shapes the whoosh with the same curve, so what you hear is the speed of what you see.
const T0 = .2, T1 = 1.5, depth = (t) => { const u = Math.min(1, Math.max(0, (t - T0) / (T1 - T0))), lean = -.09 * Math.sin(Math.PI / 2 * Math.min(1, Math.max(0, t / T0))) ** 2; return lean + (1 - lean) * (1 - (1 - u ** 1.75) ** 3.4); };
(() => {
  const stage = document.getElementById('stage'), box = stage.querySelector('.scene'), names = document.querySelectorAll('h1, .name'), scenes = document.querySelectorAll('.scene'), links = { a: document.getElementById('goPro'), b: document.getElementById('goCity') };
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), tall = matchMedia('(max-aspect-ratio: 4/5)');
  // The front road, measured from the 3D model: how far across the picture, and how far down
  const ROAD = [[.0848, .6459], [.1189, .6608], [.1577, .6721], [.2071, .6791], [.2621, .6819], [.3182, .6829], [.3811, .6813], [.4442, .6779], [.4862, .6767], [.5192, .6767], [.5784, .6781], [.6455, .6783], [.7068, .6744], [.7686, .6664], [.8312, .6557], [.8942, .6413]];
  const down = (u) => { let i = 1; while (i < ROAD.length - 1 && ROAD[i][0] < u) i++; const [a, b] = ROAD[i - 1], [c, d] = ROAD[i]; return b + (d - b) * (u - a) / (c - a); };
  let w = 0, left = 0, bw = 1, x = .5, goal = .5, px = 0, sx = 0, roll = 0, last = null, raf = 0, prev = 0, leaving = null, drag = null, cap = .66, was = null;
  const picks = document.querySelectorAll('.pick.world > div');
  const measure = () => { w = stage.clientWidth; if (was !== null && was !== tall.matches) { px = sx = 0; x = goal = .5; for (const e of [...names, ...scenes]) e.style.transform = ''; } was = tall.matches; cap = tall.matches ? .94 : Math.max(.5, Math.min(.66, (picks[0].getBoundingClientRect().left - 26) / w)); // never slide over the other side's words
    const t = box.style.transform; box.style.transform = 'none'; left = box.offsetLeft; box.style.transform = t; bw = box.offsetWidth; last = null; draw(); };
  function draw() {
    const at = x * w, u = (at - left - sx * -10) / bw, s = stage.style, moved = last === null ? 0 : at - last; last = at; roll += moved / (bw * .0174 * 2 * Math.PI) * 8; // the wheels turn as far as the truck travels
    const f = ((Math.round(roll) % 8) + 8) % 8; s.setProperty('--x', at.toFixed(1) + 'px'); s.setProperty('--tx', (u * 100).toFixed(3) + '%'); s.setProperty('--ty', (down(u) * 100).toFixed(3) + '%'); s.setProperty('--f', (f / 7 * 100).toFixed(2) + '%');
    if (!tall.matches) { for (const e of names) e.style.transform = `translateX(${(sx * 14).toFixed(1)}px)`; for (const e of scenes) e.style.transform = `translateX(${(sx * -10).toFixed(1)}px)`; } // far things drift one way, near things the other
  }
  function tick(now) {
    const dt = Math.min(.05, (now - prev) / 1000 || .016); prev = now; const k = 1 - Math.exp(-dt * (leaving ? 9 : drag ? 22 : 5)); x += (goal - x) * k; sx += (px - sx) * (1 - Math.exp(-dt * 4)); draw();
    if (Math.abs(goal - x) > .0004 || Math.abs(px - sx) > .003) raf = requestAnimationFrame(tick); else { x = goal; draw(); raf = 0; }
  }
  const wake = () => { if (!raf) { prev = performance.now(); raf = requestAnimationFrame(tick); } };
  const lean = (side) => { stage.classList.toggle('lean-a', side === 'a'); };
  const to = (v) => { goal = v; if (calm.matches) { x = v; draw(); } else wake(); };

  // Pointer: the side you lean towards opens up. Keyboard: the focused choice does.
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || tall.matches || calm.matches || leaving || (!e.clientX && !e.clientY)) return; const u = e.clientX / w, v = Math.max(0, Math.min(1, (u - .5) * 1.7 + .5)); px = (u - .5) * 2; lean(u < .47 ? 'a' : ''); to(cap - (cap - .34) * v); });
  document.documentElement.addEventListener('pointerleave', () => { if (leaving || tall.matches) return; px = 0; lean(''); to(.5); });
  for (const [k, a] of Object.entries(links)) { a.addEventListener('focus', () => { if (!a.matches(':focus-visible') || leaving) return; lean(k); to(k === 'a' ? cap : .36); }); a.addEventListener('blur', () => { if (!leaving) { lean(''); to(.5); } }); }
  // Touch: drag the truck across the picture
  stage.addEventListener('pointerdown', (e) => { if ((!tall.matches && e.pointerType === 'mouse') || leaving) return; drag = { id: e.pointerId, from: e.clientX, x }; });
  addEventListener('pointermove', (e) => { if (drag && e.pointerId === drag.id) to(Math.max(tall.matches ? .06 : .34, Math.min(cap, drag.x + (e.clientX - drag.from) / w))); });
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => { if (drag && e.pointerId === drag.id) drag = null; });

  // Choosing: the chosen half takes over the screen, then the page opens. Under half a second, and only for a plain click.
  for (const [k, a] of Object.entries(links)) a.addEventListener('click', (e) => {
    if (k === 'b') try { sessionStorage.setItem('arrive', String(Date.now())); } catch {}
    if (calm.matches || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); if (leaving) return; leaving = k; px = 0; document.body.classList.add('leaving'); to(k === 'a' ? 1.12 : -.12); if (tall.matches) scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => { location.href = a.href; setTimeout(back, 5000); }, k === 'a' ? 330 : 460);
  });
  // Leaving with sound on: let it fade before the next page
  for (const a of Object.values(links)) a.addEventListener('click', () => Sound.hush('leave', true));
  // Returning with Back, or a page that never arrived: put everything back
  const back = () => { Sound.hush('leave', false); leaving = null; document.body.classList.remove('leaving'); x = goal = .5; px = sx = 0; lean(''); measure(); };
  addEventListener('pageshow', (e) => { if (e.persisted) back(); });
  for (const i of document.images) { const hide = () => { i.style.visibility = 'hidden'; }; if (i.complete && i.src && !i.naturalWidth && i.loading !== 'lazy') hide(); i.addEventListener('error', hide); }
  new ResizeObserver(measure).observe(stage); measure();
  const root = document.documentElement, $ = (id) => document.getElementById(id), words = [...names].map((n) => [...n.children]), pics = [...document.querySelectorAll('.scene img')], ready = (ms) => Promise.race([Promise.all(pics.map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, ms))]);

  // ---- the opening title. The real heading plays the part, so it ends exactly where the page needs it.
  const CUT = [$('choose'), $('tools'), document.querySelector('header')], title = { on: false, run: 0, anims: [] }; let idle = 0;
  function pose() { // two big lines in the middle of the screen, measured against where each word finally sits
    for (const ws of words) for (const e of ws) e.style.transform = 'none'; const ref = words[0], R = ref.map((e) => e.getBoundingClientRect()), fs = parseFloat(getComputedStyle(ref[0]).fontSize), W = innerWidth, H = innerHeight, line = [R[1].right - R[0].left, R[2].width], gap = .84, k = Math.min(W * (tall.matches ? .84 : .9) / Math.max(...line), (H - (H < 460 ? 150 : 270)) / (fs * (gap + .92))), step = fs * k * gap, cy = H < 460 ? H * .5 - 34 : H * .43;
    title.k = k; title.from = R.map((r, i) => { const row = i < 2 ? 0 : 1, x = W / 2 - line[row] * k / 2 + (i === 1 ? R[1].left - R[0].left : 0) * k + r.width * k / 2, y = cy + (row ? step / 2 : -step / 2); return [x - (r.left + r.width / 2), y - (r.top + r.height / 2)]; }); for (const ws of words) ws.forEach((e, i) => { e.style.transform = place(i, 0); }); document.body.style.setProperty('--under', Math.min(H - (H < 460 ? 92 : 150), cy + step / 2 + fs * k * .46 + (H < 460 ? 4 : 22)) + 'px');
  }
  const place = (i, d) => { const [x, y] = title.from[i], z = 1 / title.k + (1 - 1 / title.k) * d, f = (1 / z - 1) / (title.k - 1 || 1); return `translate(${(x * f).toFixed(2)}px,${(y * f).toFixed(2)}px) scale(${(1 / z).toFixed(4)})`; }; // a real perspective divide: size and position both follow distance
  function open(again) {
    title.on = true; title.run++; root.classList.add('title'); root.classList.remove('flying'); x = goal = .5; px = sx = 0; draw(); pose(); for (const e of CUT) e.inert = true; if (again) scrollTo(0, 0); Sound.load('whoosh'); requestAnimationFrame(() => root.classList.add('lit')); if (again) $('enter').focus({ preventScroll: true }); clearTimeout(idle); idle = setTimeout(() => leave('wait'), again ? 12000 : 7500);
  }
  async function leave(how) { // 'sound', 'muted', 'skip', or 'wait' when nobody chose
    if (!title.on || title.going) return; title.going = true; clearTimeout(idle); const keyed = how !== 'wait' && $('title').contains(document.activeElement) && document.activeElement.matches(':focus-visible'); if (how === 'muted' || how === 'skip') Sound.mute(); try { sessionStorage.setItem('intro', '1'); } catch {}
    let wait = 0; title.sound = null; if (how === 'sound') { const buf = await Promise.race([Promise.all([Sound.enable(), Sound.load('whoosh')]).then(([yes, b]) => yes && b), new Promise((r) => setTimeout(() => r(null), 450))]); title.buf = buf; wait = buf ? .1 : 0; }
    // The movement starts first. Its true start time then places the sound, so a slow first frame can't pull them apart.
    const follow = (a) => a.ready.then(() => { const c = Sound.ctx, buf = title.buf, zero = a.startTime + wait * 1000, late = (zero - document.timeline.currentTime) / 1000; title.began = zero; title.buf = null; if (!buf || !c) return; const heard = Math.min(.15, c.outputLatency || c.baseLatency || 0), at = c.currentTime + late - heard, cut = Math.max(0, c.currentTime + .01 - at), [n] = Sound.source(buf, { gain: .9 }); n.start(at + cut, buf.lead + cut + (calm.matches ? T1 - .2 : 0)); title.sound = { at, heard, cut }; }).catch(() => {});
    const land = () => { title.anims = []; for (const ws of words) for (const e of ws) e.style.transform = ''; root.classList.remove('title', 'flying', 'lit'); title.on = title.going = false; for (const e of CUT) e.inert = false; if (keyed) $('choose').focus({ preventScroll: true }); measure(); };
    if (how === 'skip' || calm.matches) { const s = $('stage'); for (const ws of words) for (const e of ws) e.style.transform = ''; root.classList.add('flying', 'still'); const a = s.animate([{ opacity: 0 }, { opacity: 1 }], { duration: how === 'skip' ? 220 : 420, delay: wait * 1000, fill: 'backwards' }); follow(a); a.onfinish = a.oncancel = () => { root.classList.remove('still'); land(); }; return; }
    root.style.setProperty('--wait', wait + 's'); root.classList.add('flying'); const N = 60, D = T1 + .1, opt = { duration: D * 1000, delay: wait * 1000, fill: 'both', easing: 'linear' }, rich = (navigator.hardwareConcurrency || 4) > 4;
    const tint = (t) => { const k = Math.min(1, Math.max(0, (t - .62) / .34)); return `rgb(${[251, 246, 234].map((a, i) => Math.round(a + ([13, 47, 58][i] - a) * k)).join()})`; };
    for (const ws of words) ws.forEach((e, i) => { const K = []; for (let j = 0; j <= N; j++) { const t = j / N * D, v = (depth(t + .02) - depth(t - .02)) / .04; K.push({ transform: place(i, depth(t - i * .025)), ...(ws === words[0] ? { color: tint(t) } : {}), ...(rich ? { filter: `blur(${(Math.max(0, v - .7) * 2.2).toFixed(2)}px)` } : {}) }); } title.anims.push(e.animate(K, opt)); });
    for (const e of scenes) { const K = []; for (let j = 0; j <= N; j++) { const d = depth(j / N * D); K.push({ transform: `translateY(${((1 - d) * 11).toFixed(2)}%) scale(${(1 + (1 - d) * .2).toFixed(4)})` }); } title.anims.push(e.animate(K, opt)); } // the world comes up to meet it
    follow(title.anims[0]); title.anims[0].onfinish = () => { for (const a of title.anims) a.cancel(); land(); };
  }
  $('enter').onclick = () => leave('sound'); $('quiet').onclick = () => leave('muted'); $('skip').onclick = () => leave('skip'); addEventListener('keydown', (e) => { if (e.key === 'Escape' && title.on) leave('skip'); }); document.querySelector('.skip').addEventListener('click', () => { if (title.on) leave('skip'); });
  addEventListener('resize', () => { if (title.on && !title.going) pose(); }); $('replay').onclick = () => { if (!title.on) open(true); };
  const snd = $('mute'); Sound.watch(() => { const on = Sound.on || Sound.wanted && !Sound.broken; snd.setAttribute('aria-pressed', on); snd.querySelector('span').textContent = on ? 'Mute sound' : 'Enable sound'; snd.hidden = Sound.broken; }); snd.onclick = async () => { if (Sound.on || Sound.wanted) return Sound.mute(); if (await Sound.enable()) Sound.play('good', { gain: .5 }); };
  if (new URLSearchParams(location.search).has('test')) window.gate = { title, depth, leave, open, Sound, words, T1 };
  addEventListener('pageshow', (e) => { if (e.persisted && title.on) { title.going = false; for (const a of title.anims) a.cancel(); } });

  if (root.classList.contains('title')) { window.clearTimeout(window.titleGuard); (document.fonts?.load ? Promise.race([document.fonts.load('900 80px Figtree'), new Promise((r) => setTimeout(r, 900))]) : Promise.resolve()).then(() => open()); }
  // Every other visit: the drawing comes to life from the right, once the pictures are ready
  else if (!calm.matches) { if (!tall.matches) document.body.classList.add('opening'); x = goal = 1.02; draw(); ready(1500).then(() => { if (goal === 1.02) to(.5); setTimeout(() => document.body.classList.remove('opening'), 260); }); }
})();
