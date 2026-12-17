"""Drives the real page in Chromium and checks it. Run from the repo root: python3 world-src/test.py
Needs: pip install playwright && playwright install chromium   (optional: AXE=path/to/axe.min.js)"""
import functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.environ.get('SHOTS')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{srv.server_address[1]}/'; good = bad = 0; errors = []
def ok(name, v, info=''):
    global good, bad
    if v: good += 1
    else: bad += 1
    print(('  ok   ' if v else '  FAIL ') + name + (f'  [{info}]' if info != '' else ''), flush=True)
PILOT = """(id) => { // follow the road network to a stop, pressing only the keys a person has
  const C = city, s = C.places[id].stop, pts = C.live.roads.flatMap(r => r.p.map(p => [p[0], p[1]])); pts.push([C.c.x, C.c.z], [s[0], s[1]]); for (const p of Object.values(C.places)) if (p.stop) pts.push([p.x * .5 + p.stop[0] * .5, p.z * .5 + p.stop[1] * .5]);
  const from = pts.findIndex(p => p[0] === C.c.x && p[1] === C.c.z), to = pts.findIndex(p => p[0] === s[0] && p[1] === s[1]), D = pts.map(() => 1e9), P = [], done = new Set(); D[from] = 0;
  for (;;) { let u = -1; D.forEach((d, i) => { if (!done.has(i) && (u < 0 || d < D[u])) u = i; }); if (u < 0 || D[u] > 1e8 || u === to) break; done.add(u); pts.forEach((p, i) => { const d = Math.hypot(p[0] - pts[u][0], p[1] - pts[u][1]); if (d < 9 && D[u] + d * d < D[i]) { D[i] = D[u] + d * d; P[i] = u; } }); }
  const path = []; for (let i = to; i !== undefined; i = P[i]) path.unshift(pts[i]); let k = 0, time = 0, top = 0, wet = 0, stuck = 0;
  while (time < 60) { while (k < path.length - 1 && Math.hypot(path[k][0] - C.c.x, path[k][1] - C.c.z) < 5) k++; const t = path[k], d = Math.hypot(s[0] - C.c.x, s[1] - C.c.z); if (d < 4) break; let e = Math.atan2(t[0] - C.c.x, t[1] - C.c.z) - C.c.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); C.keys.clear(); if (e > .06) C.keys.add('left'); if (e < -.06) C.keys.add('right'); if (Math.abs(C.c.v) < (Math.abs(e) > .5 ? 6 : d < 12 ? 6 : 14)) C.keys.add('up'); if (stuck > 1) { C.keys.delete('up'); C.keys.add('down'); } C.run(.05); time += .05; stuck = Math.abs(C.c.v) < .4 ? stuck + .05 : Math.max(0, stuck - .05); top = Math.max(top, C.c.v); if (!C.car.open(C.c.x, C.c.z)) wet++; }
  C.keys.clear(); C.run(1.2); return { near: C.near, time: +time.toFixed(1), top: +top.toFixed(1), wet, nodes: path.length }; }"""
IDS = ['uptime', 'safeops', 'skycast', 'budgify', 'pixel']
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    def page(w=1280, h=760, q='?test', touch=False, reduce=False, still=True, init=None):
        c = b.new_context(viewport=dict(width=w, height=h), has_touch=touch, is_mobile=touch, reduced_motion='reduce' if reduce else 'no-preference', accept_downloads=False); g = c.new_page(); g.set_default_timeout(90000)
        g.route('**/*', lambda r: r.continue_() if r.request.url.startswith((BASE, 'data:', 'blob:')) else r.fulfill(status=200, content_type='text/html', body='<p>stub</p>'))
        g.on('pageerror', lambda e: errors.append(str(e)[:300])); g.on('console', lambda m: m.type == 'error' and 'focus-without-user-activation' not in m.text and errors.append(m.text[:300])); g.on('response', lambda r: r.status >= 400 and errors.append(f'{r.status} {r.url}'))
        if init: g.add_init_script(init)
        g.goto(BASE + 'explore-3d.html' + q)
        if 'test' in q and still: g.wait_for_function('window.city?.renderer', polling=50); g.evaluate('window.requestAnimationFrame = () => 0')
        return g
    J = lambda g, s, *a: g.evaluate(s, *a)

    print('Driving'); g = page(); J(g, "city.run(1)"); ok('intro shows first', J(g, "city.mode==='intro' && document.querySelector('#open').hidden")); g.click('#go')
    J(g, "city.warp(3.4,45,Math.PI)"); r = J(g, "(()=>{const z=city.c.z;city.run(1.2,['up']);return [z-city.c.z,city.c.v]})()"); ok('W drives forward', r[0] > 5, [round(x, 1) for x in r])
    g.keyboard.down('w'); J(g, "city.run(.1)"); ok('real W key reaches the truck', J(g, "city.input.gas===1")); g.keyboard.up('w'); g.keyboard.down('ArrowLeft'); J(g, "city.run(.1)"); ok('real arrow key reaches the truck', J(g, "city.input.steer===-1")); g.keyboard.up('ArrowLeft')
    r = J(g, "(()=>{city.warp(0,12,Math.PI);const o=[];for(const k of ['left','right']){city.warp(3,40,Math.PI);city.run(1);const x=city.c.x,y=city.c.yaw;city.run(1.1,['up',k]);let d=city.c.yaw-y;d=Math.atan2(Math.sin(d),Math.cos(d));o.push(d)}return o})()"); ok('A turns left, D turns right', r[0] > .2 and r[1] < -.2, [round(x, 2) for x in r])
    r = J(g, "(()=>{city.warp(3.4,40,Math.PI);city.run(1.5,['down']);return city.c.v})()"); ok('S reverses', r < -2, round(r, 1))
    r = J(g, "(()=>{const o=[];for(const s of [['up'],['up','boost']]){city.warp(2.6,38,Math.PI);let m=0;for(let i=0;i<30;i++){city.run(.06,s);m=Math.max(m,city.c.v)}o.push(m)}return o})()"); ok('Shift is faster', r[1] > r[0] * 1.12, [round(x, 1) for x in r])
    r = J(g, "(()=>{city.warp(2.6,40,Math.PI);city.run(1.3,['up']);const v=city.c.v;city.run(.6,['brake']);return [v,city.c.v]})()"); ok('Space brakes', abs(r[1]) < 1.5 and r[0] > 6, [round(x, 1) for x in r])
    g.keyboard.press('r'); g.wait_for_function('!city.lock', polling=50); ok('R returns to the start', J(g, "Math.hypot(city.c.x-3.4,city.c.z-45)<.5"))

    print('Solid things')
    r = J(g, """() => { const C = city, B = [], L = Object.keys(C.places).filter(k => C.places[k].stop); let n = 0, through = 0, worst = 0;
      for (const id of L) for (let i = 0; i < 16; i++) { const p = C.places[id], a = i / 16 * Math.PI * 2, from = [p.stop[0], p.stop[1]]; C.warp(from[0], from[1], a); for (let j = 0; j < 50; j++) { C.run(.05, ['up', 'boost']); const [ox, oz] = C.car.pushOut(C.c.x, C.c.z, .95), d = Math.hypot(ox, oz); worst = Math.max(worst, d); if (d > .6) through++; if (!C.car.open(C.c.x, C.c.z)) B.push([id, i]); } n++; } return { n, through, worst: +worst.toFixed(2), off: B.length, nan: !isFinite(C.c.x) }; }"""); ok('80 full-speed runs in every direction: never inside a building, never in the sea', r['through'] == 0 and r['off'] == 0 and not r['nan'], r)
    r = J(g, """() => { const C = city; C.car.home(); const s = [...C.car.loose].find(o => o.k === 'cone' && [0, 1, 2, 3, 4, 5].every(d => C.car.open(o.x, o.z - d) && !C.car.pushOut(o.x, o.z - d, 1.3).some(Boolean))), x = s.x, z = s.z, yaw = 0; C.warp(x, z - 5, 0); C.run(1.1, ['up']); C.run(2.5); const d = Math.hypot(s.x - x, s.z - z); C.car.home(); return [d, Math.hypot(s.x - x, s.z - z)]; }"""); ok('cones get knocked over and reset', r[0] > .5 and r[1] < .01, [round(x, 2) for x in r])
    r = J(g, "(()=>{city.warp(-3,-34,Math.PI);let m=99;for(let i=0;i<60;i++){city.run(.05,['up']);if(city.c.z<-40&&city.c.z>-49)m=Math.min(m,city.c.ground)}return [city.c.z,m]})()"); ok('drives over the bridge', r[0] < -52 and r[1] > 4.8, [round(x, 1) for x in r])

    print('Reaching every project by road')
    for i in IDS: J(g, "city.car.reset()"); J(g, "city.warp(3.4,45,Math.PI)"); r = J(g, PILOT, i); ok(i, r['near'] == i and r['wet'] == 0, r)

    print('Panels')
    for i in IDS:
        J(g, "(i)=>{const s=city.places[i].stop;city.warp(s[0],s[1],1.5);city.run(1)}", i); g.keyboard.press('e' if i != 'skycast' else 'Enter'); n = g.inner_text('#pName'); ok(f'{i}: key opens the right panel', g.locator('#panel').evaluate('e=>e.open') and n == J(g, "document.querySelector('#openName').textContent"), n); g.keyboard.press('Escape'); ok(f'{i}: Esc closes', not g.locator('#panel').evaluate('e=>e.open'))
    for i, n in enumerate(g.locator('#dock button').all_inner_texts()):
        g.click(f'#dock li:nth-child({i+1}) button'); J(g, "city.run(2)"); ok(f'one tap opens {n} and moves the truck', g.inner_text('#pName') == n and J(g, "city.near") == IDS[i], J(g, "city.near")); ok('  image loaded, link is right', J(g, "(async()=>{const i=document.querySelector('#pImage');await i.decode();return i.naturalWidth>200&&/github.com\\/azizelwahab|itch.io/.test(document.querySelector('#pLink').href)})()"), J(g, "document.querySelector('#pLink').href"))
        g.click('#pRun'); f = J(g, "(()=>{const f=document.querySelector('#dBody iframe');return f?{s:f.getAttribute('sandbox'),src:f.src,allow:f.allow}:{img:document.querySelectorAll('#dBody img').length}})()")
        if n == 'Budgify': ok('  two screenshots', f.get('img') == 2)
        elif 'Pixel' in n: ok('  itch.io player address', f['src'] == 'https://itch.io/embed-upload/21460630?color=333333', f); ok('  calls it an early playtest', 'arly' in g.inner_text('#dNote') and 'laytest' in g.inner_text('#dNote'))
        else: g.wait_for_timeout(900); fr = [x for x in g.frames if '/demos/' in x.url]; ok('  demo runs, sandbox unchanged', f['s'] == 'allow-scripts allow-forms' and fr and len(fr[0].inner_text('body')) > 100, f['s'])
        g.click('#dClose'); g.wait_for_timeout(120); ok('  closing unloads it and returns focus', J(g, "!document.querySelector('#dBody').children.length && document.activeElement.id==='pRun'")); 
        if i == 0: g.click('#pNext'); ok('  Next moves on', g.inner_text('#pName') == 'SafeOps')
        g.click('#pClose')
    J(g, "document.querySelector('#dock button').focus()"); g.keyboard.press('Enter'); g.keyboard.press('Escape'); g.wait_for_timeout(100); ok('focus goes back to the list button', J(g, "document.activeElement.dataset.id") is not None)
    t = J(g, "(()=>{document.querySelector('#dock button').click();return document.querySelector('#panel').textContent})()"); ok('Uptime Monitor still states the alert-delivery issue', 'alert' in t.lower() and ('open' in t.lower() or 'not' in t.lower())); ok('says it is a simulation', 'simulation' in t.lower()); g.click('#pClose')

    print('Outage moment'); r = J(g, "(()=>{const b=city.live.button,o=[];city.run(1);city.warp(b.x,b.z,1);for(let i=0;i<8;i++){city.run(.8);o.push([city.live.fails,city.live.down])}city.run(10);o.push([city.live.fails,city.live.down]);return o})()"); ok('one failure is not an incident, three are, then it recovers', [1, 0] in r and [2, 0] in r and [3, 1] in r and r[-1] == [0, 0], r)

    if os.environ.get('AXE'):
        for what, pre in (('world', ''), ('panel', "document.querySelector('#dock button').click()")):
            if pre: J(g, pre)
            g.wait_for_timeout(500); g.add_script_tag(path=os.environ['AXE']); r = J(g, "axe.run({iframes:false}).then(r=>r.violations.map(v=>v.id+': '+v.nodes.map(n=>n.target).join(' ')))"); ok(f'axe: {what}', not r, r)
        g.click('#pClose')
    m = J(g, "(()=>{const C=city,o={};for(const i of ['start','uptime','safeops','skycast','budgify','pixel']){if(i==='start')C.warp(3.4,45,Math.PI);else{const s=C.places[i].stop;C.warp(s[0],s[1],1.5)}C.run(2);const t0=performance.now();C.run(1);const t=(performance.now()-t0)/60;C.draw();o[i]=[C.renderer.info.render.calls,C.renderer.info.render.triangles,+t.toFixed(2)]}return o})()"); print('  draw calls, triangles (with shadows), script ms per frame:', json.dumps(m)); g.context.close()

    print('Phones and sizes')
    for w, h, tc in ((320, 568, 1), (390, 844, 1), (768, 1024, 1), (844, 390, 1), (1024, 768, 0), (1440, 900, 0)):
        g = page(w, h, touch=bool(tc)); J(g, "city.run(.5)"); sel = "(s)=>{const e=document.querySelector(s);if(!e||!e.offsetWidth)return null;const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(Math.round)}"
        ov = J(g, "document.documentElement.scrollWidth-innerWidth"); it = J(g, sel, '#intro'); gr = J(g, sel, '#go'); dk = J(g, sel, '#projects'); ok(f'{w}x{h}: no sideways scroll, intro and button on screen and clear of the list', ov <= 0 and it[0] >= 0 and it[2] <= w and gr[3] <= h and it[3] <= dk[1] + 1 and it[1] >= 0, [ov, it, dk])
        if OUT: J(g, "city.cam.snap=true;city.run(.1);city.draw()"); g.screenshot(path=f'{OUT}/intro-{w}.png')
        (g.tap if tc else g.click)('#go'); J(g, "(()=>{const s=city.places.safeops.stop;city.warp(s[0],s[1],1.5);city.run(2);city.draw()})()"); g.wait_for_timeout(350); op = J(g, sel, '#open'); ok(f'{w}x{h}: Open button fits', op and op[0] >= 0 and op[2] <= w and op[3] <= J(g, sel, '#projects')[1] + 1, op)
        if OUT: g.screenshot(path=f'{OUT}/stop-{w}.png')
        (g.tap if tc else g.click)('#open'); J(g, "city.run(2);city.draw()"); g.wait_for_timeout(450); J(g, "document.getAnimations().forEach(a=>{try{a.finish()}catch{}})"); pn = J(g, sel, '#panel'); cl = J(g, sel, '#pClose'); ok(f'{w}x{h}: panel fits, close button is at least 44px', pn[0] >= 0 and pn[2] <= w and pn[3] <= h + 1 and cl[2] - cl[0] >= 44 and cl[3] - cl[1] >= 44 and J(g, "document.querySelector('#pScroll').scrollWidth<=document.querySelector('#pScroll').clientWidth"), [pn, cl])
        if OUT: g.screenshot(path=f'{OUT}/panel-{w}.png')
        if tc:
            sm = J(g, "[...document.querySelectorAll('button,header a,.row a')].filter(e=>e.offsetWidth&&e.getBoundingClientRect().height<43.5).map(e=>e.id||e.textContent)"); ok(f'{w}x{h}: touch targets', not sm, sm)
        g.click('#pClose')
        if w == 390:
            J(g, "city.warp(0,20,Math.PI);city.run(.5)"); r = J(g, """async () => { const c = document.querySelector('#scene'), e = (t, x, y, id = 5) => c.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true })); c.setPointerCapture = () => {}; const out = []; for (const [dx, dy] of [[0, -50], [50, 0], [0, 50], [-50, 0]]) { city.warp(0, 4, 0); city.c.x = 0; city.warp(3.4, 45, 2.2); e('pointerdown', 150, 600); e('pointermove', 150 + dx, 600 + dy); const a = { x: city.c.x, z: city.c.z }, V = city.camera.position.constructor, cam = city.camera; city.run(.2); const p0 = new V(city.c.x, 0, city.c.z); city.run(1.3); const az = city.cam.az0 + city.cam.orbit, mx = city.c.x - p0.x, mz = city.c.z - p0.z, sx = mx * Math.cos(az) - mz * Math.sin(az), sy = mx * Math.sin(az) + mz * Math.cos(az); out.push(+((sx * dx + sy * dy) / 50 / (Math.hypot(sx, sy) || 1)).toFixed(2)); e('pointerup', 150 + dx, 600 + dy); city.run(.1); out.push(city.stick.on); } return out; }"""); ok('thumb drag drives the truck that way on screen', all(v > .45 for v in r[::2]) and not any(r[1::2]), r)
            bx = g.locator('#boost').bounding_box(); ok('Boost button is thumb-sized', bx['width'] >= 56)
        g.context.close()

    print('Fallbacks'); g = page(reduce=True); J(g, "city.run(1)"); a = J(g, "city.cam.az0"); J(g, "city.run(5)"); ok('reduced motion: the intro camera holds still', abs(J(g, "city.cam.az0") - a) < .01); g.click('#dock button'); ok('reduced motion: panel does not animate', J(g, "getComputedStyle(document.querySelector('#panel')).animationName") == 'none' or J(g, "parseFloat(getComputedStyle(document.querySelector('#panel')).animationDuration)") < .02); g.context.close()
    g = page(390, 800, '?flat'); g.wait_for_selector('#flat:not([hidden])'); ok('simple version lists five projects', g.locator('#cards button').count() == 5); g.click('#cards button:nth-child(3)'); ok('simple version opens panels', g.inner_text('#pName') == 'SkyCast' and J(g, "document.documentElement.scrollWidth<=innerWidth")); 
    if OUT: g.click('#pClose'); g.wait_for_timeout(300); g.screenshot(path=f'{OUT}/flat-390.png')
    g.context.close()
    n = len(errors); g = page(1280, 760, '', init="HTMLCanvasElement.prototype.getContext=()=>null"); g.wait_for_selector('#flat:not([hidden])'); ok('no WebGL: simple version with a reason', len(g.inner_text('#why')) > 20, g.inner_text('#why')); del errors[n:]
    if OUT: g.screenshot(path=f'{OUT}/flat-1280.png')
    g.context.close(); g = page(); J(g, "city.renderer.getContext().getExtension('WEBGL_lose_context').loseContext()"); g.wait_for_selector('#flat:not([hidden])'); ok('3D view lost: simple version takes over', True); g.context.close()
    c = b.new_context(java_script_enabled=False); g = c.new_page(); g.goto(BASE + 'explore-3d.html'); ok('no JavaScript: points to the portfolio', 'professional portfolio' in g.inner_text('body')); c.close()
    g = page(q='?test', still=False); g.wait_for_function('window.city?.renderer', polling=50); g.wait_for_timeout(4000); ok('runs on its own loop without errors', J(g, "city.U?0:1") == 1 and J(g, "!document.body.classList.contains('loading')")); g.context.close()

    print('Found in review'); g = page(); g.click('#go'); g.click('#dock li:nth-child(2) button'); g.click('#pClose'); g.wait_for_timeout(120); g.keyboard.down('w'); J(g, "city.run(.3)"); g.keyboard.press('Space'); ok('Space after closing a project brakes, and does not reopen it', not g.locator('#panel').evaluate('e=>e.open')); g.keyboard.up('w')
    g.click('#reset'); g.wait_for_function('!city.lock', polling=50); g.keyboard.down('w'); J(g, "city.run(1)"); z = J(g, "city.c.z"); g.keyboard.press('Space'); ok('Space after the reset button does not reset again', J(g, "city.c.z") == z); g.keyboard.down('ArrowUp'); g.keyboard.up('w'); ok('W and Up together: letting go of one keeps driving', J(g, "city.keys.has('up')")); g.keyboard.up('ArrowUp'); ok('...and letting go of both stops', not J(g, "city.keys.has('up')")); g.context.close()
    g = page(); g.focus('#intro a'); g.keyboard.press('Shift+Tab'); ok('Shift+Tab in the intro does not start driving', J(g, "city.mode") == 'intro' and J(g, "document.activeElement.id") == 'go')
    n0 = J(g, "history.length"); g.click('#dock li:nth-child(2) button'); ok('a project has its own address', g.url.endswith('#safeops')); g.go_back(); g.wait_for_timeout(150); ok('Back closes the panel and stays on the page', not g.locator('#panel').evaluate('e=>e.open') and 'explore-3d' in g.url)
    for i in range(12): J(g, f"document.querySelector('#dock li:nth-child({i%5+1}) button').click()"); g.click('#pClose')
    g.wait_for_timeout(100); ok('opening and closing 12 times adds one history entry at most', J(g, "history.length") <= n0 + 1 and '#' not in g.url, J(g, "history.length") - n0); g.context.close()
    g = page(q='?test#budgify'); g.wait_for_timeout(200); ok('a shared project link opens that project', g.inner_text('#pName') == 'Budgify'); g.context.close()
    g = page(); J(g, "city.run(1)"); r = J(g, """() => { const out = []; for (const [x, z] of [[-8.7, -51.6], [-43, 4.9], [-17.4, -72.6]]) for (let a = 0; a < 4; a++) { city.warp(x, z, a * 1.6); let far = 0; for (let i = 0; i < 4 && far < 5; i++) { city.run(2.6, [i % 2 ? 'down' : 'up', i % 3 ? 'left' : 'right']); far = Math.max(far, Math.hypot(city.c.x - x, city.c.z - z)); } out.push(+far.toFixed(1)); } return out; }"""); ok('the three spots that trapped the truck now let it out', min(r) > 3, r)
    r = J(g, "(()=>{const o=[];city.settled=false;for(let i=0;i<400;i++)city.adapt(33.3);o.push(city.ratio,city.shadows);return o})()"); ok('a browser capped at 30 fps keeps full quality', r == [1, True], r); g.context.close()
    g = page(); r = J(g, "(()=>{city.settled=false;for(let i=0;i<60;i++)city.adapt(300);return [city.ratio,city.shadows,document.querySelector('#slow').hidden]})()"); ok('a very slow device gets lighter graphics and an offer of the simple version', r == [.8, False, False], r)
    J(g, "city.renderer.getContext().getExtension('WEBGL_lose_context').loseContext()"); g.wait_for_selector('#flat:not([hidden])'); g.keyboard.press('ArrowDown'); g.keyboard.press('Space'); g.wait_for_timeout(500); ok('keys scroll the simple version after the 3D view stops', J(g, "document.body.scrollTop + document.documentElement.scrollTop") > 0); g.context.close()
    for w, h in ((667, 375), (740, 360), (812, 375)):
        g = page(w, h, touch=True); r = J(g, "['#intro','#go','#projects'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.top,r.bottom].map(Math.round)})"); ok(f'{w}x{h}: landscape intro is whole', r[1][0] > r[0][0] and r[1][1] <= r[0][1] and r[0][1] <= r[2][0] + 1, r); g.context.close()
    for w, h in ((320, 568), (360, 740), (390, 844), (430, 932)):
        g = page(w, h, touch=True); r = J(g, "[...document.querySelectorAll('#dock button')].map(b=>b.getBoundingClientRect()).filter(r=>r.left>=0&&r.right<=innerWidth).length"); ok(f'{w}px: all five projects are visible in the list', r == 5, r); g.context.close()
    g = page(1280, 760); r = J(g, """() => { city.cam.snap = true; city.run(3); const V = city.camera.position.constructor, q = document.querySelector('#intro').getBoundingClientRect(); return Object.entries(city.places).filter(([k, p]) => p.stop).map(([k, p]) => { const v = new V(p.x, p.h, p.z).project(city.camera); return [k, Math.round((v.x + 1) * innerWidth / 2 - q.right), Math.round((1 - v.y) * innerHeight / 2)]; }); }"""); ok('1280px intro: every district is clear of the card and on screen', all(x[1] > 25 and x[1] + 474 < 1280 and 60 < x[2] < 700 for x in r), r); g.context.close()
    g = page(390, 844, touch=True); g.tap('#go'); r = J(g, """() => { const c = document.querySelector('#scene'), e = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: 5, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true })); c.setPointerCapture = () => {}; city.keys.add('boost'); e('pointerdown', 150, 500); e('pointermove', 150, 450); e('pointerup', 150, 450); return [city.keys.has('boost'), city.stick.on]; }"""); ok('lifting the steering thumb keeps Boost held', r == [True, False], r); g.context.close()
    c = b.new_context(); g = c.new_page(); g.route('**/world.js', lambda r: r.abort()); g.goto(BASE + 'explore-3d.html'); g.wait_for_url('**/professional.html', timeout=8000); ok('if the script fails to load, the portfolio opens instead', True); c.close()

    print('The rest of the site')
    for u, t in (('index.html', 'Aziz'), ('professional.html', 'Aziz'), ('classic.html', 'Aziz'), ('explore-3d-v1.html', '')):
        if not os.path.exists(os.path.join(ROOT, u)): continue
        k = b.new_context(); g = k.new_page(); g.on('pageerror', lambda e, u=u: errors.append(u + ' ' + str(e)[:200])); g.on('response', lambda r: r.status >= 400 and r.url.startswith(BASE) and errors.append(f'{r.status} {r.url}')); g.goto(BASE + u); g.wait_for_timeout(1200); ok(f'{u} loads', t in g.inner_text('body'))
        for h in J(g, "[...document.querySelectorAll('a[href]')].map(a=>a.href).filter(h=>h.startsWith(location.origin))"): 
            f = h.replace(BASE, '').split('#')[0].split('?')[0]
            if f and not os.path.exists(os.path.join(ROOT, f)): ok(f'{u} link {f}', False)
        k.close()
    size = sum(os.path.getsize(os.path.join(ROOT, f)) for f in ('explore-3d.html', 'world.css', 'world.js', 'world/city.bin', 'world/ground.webp', 'img/figtree.woff2')); print(f'  3D page download before compression: {size/1e6:.2f} MB')
    b.close()
ok('no console errors, failed requests or exceptions', not errors, errors[:6] if errors else ''); print(f'\n{good} passed, {bad} failed'); sys.exit(bool(bad))
