// Welcome page. Everything works without this file: it only lets the two halves follow the pointer, a thumb or the keyboard.
(() => {
  const root = document.documentElement, stage = document.getElementById('stage'), box = stage.querySelector('.scene'), names = document.querySelectorAll('h1, .name'), scenes = document.querySelectorAll('.scene'), links = { a: document.getElementById('goPro'), b: document.getElementById('goCity') };
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), tall = matchMedia('(max-aspect-ratio: 1/1)');
  // The front road, measured from the 3D model: how far across the picture, and how far down
  const ROAD = [[.0848, .6459], [.1189, .6608], [.1577, .6721], [.2071, .6791], [.2621, .6819], [.3182, .6829], [.3811, .6813], [.4442, .6779], [.4862, .6767], [.5192, .6767], [.5784, .6781], [.6455, .6783], [.7068, .6744], [.7686, .6664], [.8312, .6557], [.8942, .6413]];
  const down = (u) => { let i = 1; while (i < ROAD.length - 1 && ROAD[i][0] < u) i++; const [a, b] = ROAD[i - 1], [c, d] = ROAD[i]; return b + (d - b) * (u - a) / (c - a); };
  let w = 0, left = 0, bw = 1, x = .5, goal = .5, px = 0, sx = 0, roll = 0, last = null, raf = 0, prev = 0, leaving = null, drag = null;
  const measure = () => { w = stage.clientWidth; const t = box.style.transform; box.style.transform = 'none'; left = box.offsetLeft; box.style.transform = t; bw = box.offsetWidth; last = null; draw(); };
  function draw() {
    const at = x * w, u = (at - left - sx * -10) / bw, s = root.style, moved = last === null ? 0 : at - last; last = at; roll += moved / (bw * .0174 * 2 * Math.PI) * 8; // the wheels turn as far as the truck travels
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
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || tall.matches || calm.matches || leaving || (!e.clientX && !e.clientY)) return; const u = e.clientX / w, v = Math.max(0, Math.min(1, (u - .5) * 1.7 + .5)); px = (u - .5) * 2; lean(u < .47 ? 'a' : ''); to(.66 - .32 * v); });
  document.documentElement.addEventListener('pointerleave', () => { if (leaving || tall.matches) return; px = 0; lean(''); to(.5); });
  for (const [k, a] of Object.entries(links)) { a.addEventListener('focus', () => { if (!a.matches(':focus-visible') || leaving) return; lean(k); to(k === 'a' ? .64 : .36); }); a.addEventListener('blur', () => { if (!leaving) { lean(''); to(.5); } }); }
  // Touch: drag the truck across the picture
  stage.addEventListener('pointerdown', (e) => { if (!tall.matches || leaving) return; drag = { id: e.pointerId, from: e.clientX, x }; });
  addEventListener('pointermove', (e) => { if (drag && e.pointerId === drag.id) to(Math.max(.06, Math.min(.94, drag.x + (e.clientX - drag.from) / w))); });
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => { if (drag && e.pointerId === drag.id) drag = null; });

  // Choosing: the chosen half takes over the screen, then the page opens. Under half a second, and only for a plain click.
  for (const [k, a] of Object.entries(links)) a.addEventListener('click', (e) => {
    if (k === 'b') try { sessionStorage.setItem('arrive', String(Date.now())); } catch {}
    if (calm.matches || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); if (leaving) return; leaving = k; px = 0; document.body.classList.add('leaving'); to(k === 'a' ? 1.12 : -.12); if (tall.matches) scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => { location.href = a.href; }, k === 'a' ? 330 : 460);
  });
  addEventListener('pageshow', (e) => { if (!e.persisted) return; leaving = null; document.body.classList.remove('leaving'); x = goal = .5; px = sx = 0; lean(''); measure(); });
  new ResizeObserver(measure).observe(stage); measure();
  // First look: the drawing comes to life from the right, once the pictures are ready
  if (!calm.matches) { const pics = [...document.querySelectorAll('.scene img')]; if (!tall.matches) document.body.classList.add('opening'); x = goal = 1.02; draw(); Promise.race([Promise.all(pics.map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 1500))]).then(() => { if (goal === 1.02) to(.5); setTimeout(() => document.body.classList.remove('opening'), 260); }); }
})();
