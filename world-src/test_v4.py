"""New in 4.0: boost, roads, map, fast travel, time of day, weather, and how they behave together.
Run from the repo root: python3 world-src/test_v4.py
Keyboard, mouse and touch input are real browser events. The page's clock is stepped by hand, so a slow
machine gives the same answers as a fast one. Weather answers are MOCKED here: the real service is never called."""
import functools, http.server, json, os, sys, threading, time
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{srv.server_address[1]}/'; good = bad = 0; errors = []; meteo = []
def ok(name, v, info=''):
    global good, bad
    if v: good += 1
    else: bad += 1
    print(('  ok   ' if v else '  FAIL ') + name + (f'  [{info}]' if info != '' else ''), flush=True)
IDS = ['uptime', 'safeops', 'skycast', 'budgify', 'pixel']; ALL = IDS + ['start']
CLOCK = "(()=>{let t=0,q=[];window.requestAnimationFrame=f=>{q.push(f);return q.length};window.STEP=(n,d=1000/60)=>{for(let i=0;i<n;i++){t+=d;const r=q;q=[];r.forEach(f=>f(t))}}})()"
# Follow the road network between two points by pressing the same keys a person has. Counts every bump.
DRIVE = """(o) => { const C = city, pts = C.live.roads.flatMap(r => r.p.map(p => [p[0], p[1]])).filter(p => Math.hypot(...p) > 6.5).concat([...Array(40)].map((_, i) => [Math.sin(i / 40 * 6.2832) * 6.9, Math.cos(i / 40 * 6.2832) * 6.9])); /* roads meet at the roundabout, so drive round its lane */ const A = o.from, B = o.to; C.car.home(); pts.push(A, B); for (const p of Object.values(C.places)) if (p.stop) pts.push([p.x * .5 + p.stop[0] * .5, p.z * .5 + p.stop[1] * .5]);
  const from = pts.indexOf(A), to = pts.indexOf(B), D = pts.map(() => 1e9), P = [], done = new Set(); D[from] = 0;
  for (;;) { let u = -1; D.forEach((d, i) => { if (!done.has(i) && (u < 0 || d < D[u])) u = i; }); if (u < 0 || D[u] > 1e8 || u === to) break; done.add(u); pts.forEach((p, i) => { const d = Math.hypot(p[0] - pts[u][0], p[1] - pts[u][1]); if (d < 9 && D[u] + d * d < D[i]) { D[i] = D[u] + d * d; P[i] = u; } }); }
  const path = []; for (let i = to; i !== undefined; i = P[i]) path.unshift(pts[i]); if (path.length < 2) return { arrived: false, why: 'no road' };
  const n = path[Math.min(2, path.length - 1)]; if (o.place !== false) C.warp(A[0], A[1], o.yaw ?? Math.atan2(n[0] - A[0], n[1] - A[1])); let k = 0, time = 0, bumps = 0, was = 0, top = 0, rescue = 0, dist = 0, hit = null;
  while (time < 90) { while (k < path.length - 1 && Math.hypot(path[k][0] - C.c.x, path[k][1] - C.c.z) < 5) k++; const t = path[k], d = Math.hypot(B[0] - C.c.x, B[1] - C.c.z); if (d < 4) break; let e = Math.atan2(t[0] - C.c.x, t[1] - C.c.z) - C.c.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); C.keys.clear(); if (e > .06) C.keys.add('left'); if (e < -.06) C.keys.add('right');
    const max = Math.abs(e) > .5 ? 6 : d < 12 ? 6 : o.fast || 14; if (C.c.v < max) C.keys.add('up'); if (o.fast && C.keys.has('up') && Math.abs(e) < .2) C.keys.add('boost'); const x = C.c.x, z = C.c.z; C.run(1 / 30); time += 1 / 30; const s = Math.hypot(C.c.x - x, C.c.z - z); dist += s; if (s > 3) rescue++; top = Math.max(top, C.c.v); if (C.c.bump > was + .02) { bumps++; hit ??= [C.c.x, C.c.z].map(Math.round); } was = C.c.bump; }
  C.keys.clear(); return { arrived: Math.hypot(B[0] - C.c.x, B[1] - C.c.z) < 4.5, time: +time.toFixed(1), top: +top.toFixed(1), bumps, rescue, dist: Math.round(dist), hit }; }"""
def wx(code=0, temp=27.4, cover=10, wind=12, tz='Asia/Karachi', rise='2026-12-17T07:05', setting='2026-12-17T17:46'):
    return dict(timezone=tz, current=dict(temperature_2m=temp, weather_code=code, cloud_cover=cover, wind_speed_10m=wind, is_day=1), daily=dict(sunrise=[rise], sunset=[setting]))
CITY = dict(Karachi=[dict(name='Karachi', latitude=24.8608, longitude=67.0104, admin1='Sindh', country='Pakistan', timezone='Asia/Karachi')],
            London=[dict(name='London', latitude=51.5085, longitude=-.1257, admin1='England', country='United Kingdom', timezone='Europe/London'), dict(name='London', latitude=42.98, longitude=-81.23, admin1='Ontario', country='Canada', timezone='America/Toronto')])
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    def page(w=1280, h=760, touch=False, q='?test', answer=None, gates=True, go=True, keep=None, quiet=False, **ctx):
        c = keep or b.new_context(viewport=dict(width=w, height=h), has_touch=touch, is_mobile=touch, **ctx); g = c.new_page(); g.set_default_timeout(60000); g.answer = answer or (lambda u: wx())
        def net(r):
            u = r.request.url
            if 'geocoding-api' in u: meteo.append(u); n = u.split('name=')[1].split('&')[0]; return r.fulfill(json=dict(results=CITY[n]) if n in CITY else dict(generationtime_ms=.2))
            if 'open-meteo' in u:
                meteo.append(u); a = g.answer(u)
                if a == 'drop': return r.abort()
                if a == 'hang': return None
                return r.fulfill(status=a) if isinstance(a, int) else r.fulfill(body=a, content_type='application/json') if isinstance(a, str) else r.fulfill(json=a)
            if u.startswith((BASE, 'data:', 'blob:')): return r.continue_()
            return r.fulfill(status=200, content_type='text/html', body='<p>stub</p>')
        g.route('**/*', net); g.on('pageerror', lambda e: errors.append(str(e)[:300])); g.on('console', lambda m: m.type == 'error' and not any(x in m.text for x in ('focus-without-user', '429', '500', '503', 'ERR_FAILED')) and errors.append(m.text[:300]))
        g.add_init_script(CLOCK); g.goto(BASE + 'explore-3d.html' + q)
        if 'flat' not in q: g.wait_for_function('window.city?.renderer', polling=50); g.evaluate("window.REAL=city.renderer.render.bind(city.renderer);city.renderer.render=()=>{};STEP(5)"); go and (g.tap if touch else g.click)('#go')
        return g
    J = lambda g, s, *a: g.evaluate(s, *a); step = lambda g, n: J(g, f'STEP({n})'); SPAWN = "city.warp(3.4,47,Math.PI);STEP(5)"
    def settle(g): # wait out a fast-travel fade, which uses real time
        g.wait_for_function("!city.lock", polling=50); step(g, 4)

    print('Boost, with real keys'); g = page()
    def timed(hold, n=120):
        J(g, SPAWN); z = J(g, 'city.c.z')
        for k in hold: g.keyboard.down(k)
        step(g, n); r = J(g, "({v:city.c.v,fov:city.camera.fov,lit:document.body.classList.contains('boosting'),kmh:+document.querySelector('#kmh').textContent})"); r['m'] = z - J(g, 'city.c.z')
        for k in hold: g.keyboard.up(k)
        return r
    n = timed(['w']); f = timed(['w', 'Shift']); e = timed(['Shift']); u = timed(['ArrowUp', 'Shift'])
    show = lambda r: f"{r['v']:.1f} units/s, {r['m']:.1f} travelled, reads {r['kmh']} km/h"
    print(f"         after 2 s   normal: {show(n)}   boosted: {show(f)}   ({f['v']/n['v']:.2f}x speed, {f['m']/n['m']:.2f}x distance)")
    ok('W + Shift is at least 1.5x faster than W', f['v'] > n['v'] * 1.5 and f['m'] > n['m'] * 1.4); ok('Shift on its own drives forward, boosted', e['v'] > n['v'] * 1.4, show(e)); ok('works with the arrow keys too', u['v'] > n['v'] * 1.5)
    ok('you can see it: speed shown, boost light, wider view', f['lit'] and not n['lit'] and f['kmh'] > n['kmh'] * 1.4 and f['fov'] > n['fov'] + 4, [round(n['fov'], 1), round(f['fov'], 1)])
    J(g, SPAWN); g.keyboard.down('w'); g.keyboard.down('Shift'); step(g, 90); a = J(g, 'city.c.v'); g.keyboard.up('Shift'); step(g, 150); c = J(g, 'city.c.v'); g.keyboard.up('w'); ok('letting go of Shift returns to normal speed', a > 17 and c < 15.2, [round(a, 1), round(c, 1)])
    J(g, SPAWN); g.keyboard.down('Shift'); g.keyboard.down('s'); step(g, 90); v = J(g, 'city.c.v'); ok('Boost never turns reverse into a rocket', -9 < v < -2, round(v, 1)); g.keyboard.up('s'); g.keyboard.up('Shift')
    J(g, SPAWN); g.keyboard.down('w'); g.keyboard.down('Shift'); step(g, 60); J(g, "dispatchEvent(new Event('blur'))"); step(g, 180); ok('losing the window lets go of every key', abs(J(g, 'city.c.v')) < 3 and J(g, 'city.keys.size') == 0, round(J(g, 'city.c.v'), 1)); g.keyboard.up('w'); g.keyboard.up('Shift')
    J(g, SPAWN); g.keyboard.down('w'); step(g, 60); v = J(g, 'city.c.v'); g.keyboard.down('Space'); step(g, 40); ok('Space stops the truck', v > 8 and abs(J(g, 'city.c.v')) < 1.5); g.keyboard.up('Space'); g.keyboard.up('w')
    J(g, SPAWN); y = J(g, 'city.c.yaw'); g.keyboard.down('w'); g.keyboard.down('a'); step(g, 40); ok('steers while accelerating', J(g, f"Math.abs(Math.sin(city.c.yaw-({y})))") > .2); g.keyboard.up('a'); g.keyboard.up('w')
    for _ in range(6): g.keyboard.press('Shift'); step(g, 2)
    ok('tapping Shift quickly never leaves Boost stuck on', not J(g, "city.keys.has('boost')")); g.keyboard.press('r'); settle(g); ok('R brings the truck back to the start, standing still', J(g, "Math.hypot(city.c.x-3.4,city.c.z-45)<1&&Math.abs(city.c.v)<.1")); g.context.close()

    print('Boost, with real touches'); t = page(390, 844, True); t.wait_for_timeout(700); cd = t.context.new_cdp_session(t); T = lambda typ, pts: cd.send('Input.dispatchTouchEvent', dict(type=typ, touchPoints=[dict(x=x, y=y, id=i) for i, (x, y) in enumerate(pts)]))
    bx = t.locator('#boost').bounding_box(); B = (bx['x'] + bx['width'] / 2, bx['y'] + bx['height'] / 2); J(t, SPAWN); T('touchStart', [B]); step(t, 120); v1 = J(t, 'city.c.v'); T('touchEnd', []); step(t, 5); ok('the Boost button alone drives forward', v1 > 17, round(v1, 1)); ok('...and lets go when lifted', not J(t, "city.keys.has('boost')"))
    J(t, SPAWN); up = J(t, "(()=>{const a=city.cam.az0+city.cam.orbit,y=city.c.yaw;let best;for(let i=0;i<64;i++){const q=i/64*6.283,sx=Math.cos(q),sy=Math.sin(q),d=Math.atan2(sx*Math.cos(a)+sy*Math.sin(a),-sx*Math.sin(a)+sy*Math.cos(a))-y,e=Math.abs(Math.atan2(Math.sin(d),Math.cos(d)));if(!best||e<best[0])best=[e,sx*54,sy*54]}return best.slice(1)})()"); S0 = (130, 560); S1 = (130 + up[0], 560 + up[1])
    T('touchStart', [S0]); T('touchMove', [S1]); step(t, 100); v1 = J(t, 'city.c.v'); T('touchStart', [S1, B]); step(t, 60); v2 = J(t, 'city.c.v'); T('touchEnd', []); ok('thumbstick plus Boost is at least 1.5x the thumbstick', v2 > v1 * 1.5, [round(v1, 1), round(v2, 1)]); step(t, 200); ok('lifting both thumbs stops the truck', abs(J(t, 'city.c.v')) < 2.5 and not J(t, 'city.stick.on')); t.context.close()

    print('Every road is clear'); g = page()
    r = J(g, """() => { const C = city, L = C.live.roads, o = []; const ring = [...Array(61)].map((_, i) => [Math.sin(i / 60 * 6.2832) * 6.9, Math.cos(i / 60 * 6.2832) * 6.9]); [...L, { p: ring }].forEach((r, n) => r.p.forEach((p, i) => { if (r.p !== ring && Math.hypot(p[0], p[1]) < 6.5) return; const q = r.p[i + 1] || r.p[i - 1], s = r.p[i + 1] ? 1 : -1, tx = (q[0] - p[0]) * s, tz = (q[1] - p[1]) * s, l = Math.hypot(tx, tz) || 1; for (const k of [-1.2, 0, 1.2]) { const x = p[0] + tz / l * k, z = p[1] - tx / l * k, d = Math.hypot(...C.car.pushOut(x, z, 1.1)); if (d > .02 || !C.car.open(x, z)) o.push([n, i, k, +d.toFixed(2)]); } for (const c of C.car.loose) if (Math.hypot(c.home[0] - p[0], c.home[1] - p[1]) < 2.2) o.push([n, i, c.k]); })); return { roads: L.length, points: L.reduce((a, r) => a + r.p.length, 0), o: o.slice(0, 8) }; }"""); ok('nothing solid or loose on any driving line', not r['o'], r)
    for i in range(r['roads']):
        E = J(g, "(i)=>{const p=city.live.roads[i].p.filter(p=>Math.hypot(p[0],p[1])>6.5);return [[p[0][0],p[0][1]],[p[p.length-1][0],p[p.length-1][1]]]}", i)
        A = J(g, DRIVE, {'from': E[0], 'to': E[1]}); Z = J(g, DRIVE, {'from': E[1], 'to': E[0]}); ok(f'road {i}: driven both ways without touching anything', all(x['arrived'] and not x['bumps'] and not x['rescue'] for x in (A, Z)), [A, Z])
    P = J(g, "Object.fromEntries(Object.entries(city.places).filter(([k,p])=>p.stop).map(([k,p])=>[k,[p.stop[0],p.stop[1]]]))"); P['start'] = [3.4, 45]
    def route(a, b, **k): return J(g, DRIVE, {'from': P[a], 'to': P[b], **k})
    for i in IDS: A = route('start', i); Z = route(i, 'start'); ok(f'start to {i} and back', all(x['arrived'] and not x['rescue'] and not x['bumps'] for x in (A, Z)), [A, Z])
    bad2 = [(x, y, r) for x in IDS for y in IDS if x != y for r in [route(x, y)] if not r['arrived'] or r['rescue'] or r['bumps']]; ok('every district to every other district, 20 trips', not bad2, bad2[:3])
    bad2 = [r for _ in range(4) for x, y in (('start', 'pixel'), ('pixel', 'start')) for r in [route(x, y)] if not r['arrived'] or r['bumps']]; ok('start to PixelQuest and back four times over the bridge', not bad2, bad2[:2])
    res = [(i, r) for i in IDS for x, y in (('start', i), (i, 'start')) for r in [route(x, y, fast=21)]]; ok('the same routes flat out with Boost: always arrives', all(r['arrived'] for _, r in res), [(i, r['top'], r['bumps']) for i, r in res])
    r = J(g, """() => { const C = city, R = C.live.roads, o = []; let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 60; i++) { const q = R[rnd() * R.length | 0].p, p = q[rnd() * q.length | 0]; C.warp(p[0], p[1], rnd() * 6.283); const a = [C.c.x, C.c.z]; let far = 0, inside = 0; for (let j = 0; j < 30; j++) { const k = [rnd() < .75 ? 'up' : 'down']; if (rnd() < .5) k.push('boost'); if (rnd() < .6) k.push(rnd() < .5 ? 'left' : 'right'); C.run(.3, k); far = Math.max(far, Math.hypot(C.c.x - a[0], C.c.z - a[1])); if (Math.hypot(...C.car.pushOut(C.c.x, C.c.z, .9)) > .6 || !C.car.open(C.c.x, C.c.z) || !isFinite(C.c.x)) inside++; } if (far < 6 || inside) o.push([p.map(Math.round), far | 0, inside]); } return o; }"""); ok('60 random starts of wild driving: never trapped, inside a wall or in the sea', not r, r[:4])
    ring = J(g, "(()=>{const C=city,b=[...Array(41)].map((_,i)=>[Math.sin(i/40*6.2832)*6.9,Math.cos(i/40*6.2832)*6.9]);let bumps=0,w=0,k=2,laps=0;C.warp(b[0][0],b[0][1],Math.atan2(b[1][0]-b[0][0],b[1][1]-b[0][1]));for(let t=0;t<60*30&&laps<3;t++){while(Math.hypot(b[k][0]-C.c.x,b[k][1]-C.c.z)<2.6){k++;if(k>=b.length){k=1;laps++}}let e=Math.atan2(b[k][0]-C.c.x,b[k][1]-C.c.z)-C.c.yaw;e=Math.atan2(Math.sin(e),Math.cos(e));const K=[];if(e>.06)K.push('left');if(e<-.06)K.push('right');if(C.c.v<7)K.push('up');C.run(1/30,K);if(C.c.bump>w+.02)bumps++;w=C.c.bump}return {laps,bumps}})()"); ok('three laps of the roundabout without a touch', ring['laps'] == 3 and not ring['bumps'], ring)

    print('Map'); J(g, SPAWN); g.keyboard.down('w'); step(g, 40); g.keyboard.press('m'); ok('M opens the map', J(g, "city.mapBox.open")); step(g, 150); ok('the truck stops by itself while you read it', abs(J(g, 'city.c.v')) < .6, round(J(g, 'city.c.v'), 2)); g.keyboard.press('m'); ok('M closes it', not J(g, "city.mapBox.open")); z = J(g, 'city.c.z'); step(g, 60); ok('a key held since before the map does nothing until pressed again', abs(J(g, 'city.c.z') - z) < .6); g.keyboard.up('w'); g.keyboard.down('w'); step(g, 40); ok('...then drives again', J(g, 'city.c.v') > 5); g.keyboard.up('w')
    g.click('#miniBtn'); ok('the small map opens the big one', J(g, 'city.mapBox.open')); g.keyboard.press('Escape'); ok('Escape closes it', not J(g, 'city.mapBox.open')); J(g, 'city.openMap()'); g.mouse.click(4, 4); ok('clicking outside closes it', not J(g, 'city.mapBox.open')); J(g, 'city.openMap()')
    r = J(g, "(()=>{const b=document.querySelector('#mapPins').getBoundingClientRect(),B={x:-80,z:-99,w:164,h:160};return [...document.querySelectorAll('.pin')].map(p=>{const at=p.dataset.id==='start'?[3.4,45]:city.places[p.dataset.id].stop,i=p.getBoundingClientRect();return [p.dataset.id,Math.hypot(parseFloat(p.style.left)-(at[0]-B.x)/B.w*100,parseFloat(p.style.top)-(at[1]-B.z)/B.h*100),i.left>=b.left-8&&i.right<=b.right+8]})})()"); ok('six pins, each exactly where the place is in the world', len(r) == 6 and all(x[1] < .01 for x in r), r)
    for i in ALL: g.click(f'.pin[data-id={i}]'); n = g.inner_text('#mName'); ok(f'map: {n}', len(g.inner_text('#mText')) > 20 and g.is_visible('#mGo') and g.locator('#mOpen').is_visible() == (i != 'start'))
    g.focus('.pin[data-id=budgify]'); g.keyboard.press('Enter'); ok('pins work from the keyboard', g.inner_text('#mName') == 'Budgify'); g.click('#mOpen'); ok('Open project from the map', g.inner_text('#pName') == 'Budgify' and not J(g, 'city.mapBox.open')); g.click('#pClose')
    J(g, SPAWN); J(g, 'city.openMap()'); g.click('.pin[data-id=uptime]'); g.click('#mDrive'); ok('Guide me there sets a marker', J(g, "city.goal") == 'uptime' and 'Follow' in g.inner_text('#status')); r = route('start', 'uptime'); J(g, 'city.run(.3)'); ok('...which clears on arrival', J(g, 'city.goal') is None)

    print('Fast travel')
    AT = "({d:(()=>{const p=city.places[%s]?.stop||[3.4,45];return Math.hypot(city.c.x-p[0],city.c.z-p[1])})(),v:Math.abs(city.c.v),boost:city.c.boost,keys:city.keys.size,hit:Math.hypot(...city.car.pushOut(city.c.x,city.c.z,1.1)),open:city.car.open(city.c.x,city.c.z),cam:Math.hypot(city.cam.x-city.c.x,city.cam.z-city.c.z),y:Math.abs(city.c.y-city.c.ground),title:document.querySelector('#placeName').textContent})"
    def arrived(i, name): r = J(g, AT % json.dumps(i)); ok(name, r['d'] < 2 and r['v'] < .3 and r['boost'] < .05 and r['keys'] == 0 and r['hit'] < .02 and r['open'] and r['cam'] < 24 and r['y'] < .4, {k: round(v, 2) if isinstance(v, float) else v for k, v in r.items()})
    for i in ALL:
        J(g, SPAWN if i != 'start' else "city.warp(...city.places.pixel.stop,0)"); g.keyboard.down('w'); g.keyboard.down('Shift'); step(g, 60); J(g, 'city.openMap()'); g.click(f'.pin[data-id={i}]'); g.click('#mGo'); settle(g); arrived(i, f'boosting, then teleport to {i}: safe, still, camera there'); z = J(g, '[city.c.x,city.c.z]'); step(g, 60); ok('  held keys do not carry over', J(g, f"Math.hypot(city.c.x-({z[0]}),city.c.z-({z[1]}))") < .5)
        g.keyboard.up('w'); g.keyboard.up('Shift'); g.keyboard.down('w'); g.keyboard.down('Shift'); step(g, 75); v = J(g, 'city.c.v'); g.keyboard.up('w'); g.keyboard.up('Shift'); far = J(g, f"Math.hypot(city.c.x-({z[0]}),city.c.z-({z[1]}))"); ok('  fresh keys drive straight off with Boost, open road ahead', far > 11 and v > 14, [round(v, 1), round(far, 1)])
    for k in range(3):
        for i in ALL: J(g, '(i)=>city.teleport(i)', i); settle(g)
    arrived('start', 'eighteen teleports in a row still land cleanly'); J(g, "for(const i of ['uptime','pixel','budgify'])city.teleport(i)"); settle(g); ok('three at once: only the first counts, nothing breaks', J(g, "Math.hypot(city.c.x-city.places.uptime.stop[0],city.c.z-city.places.uptime.stop[1])") < 2)
    ok('arrival is announced', J(g, "document.querySelector('#live').textContent").startswith('Arrived:')); g.keyboard.press('e'); ok('E opens the project you arrived at', g.locator('#panel').evaluate('e=>e.open') and g.inner_text('#pName') == 'Uptime Monitor'); g.keyboard.press('Escape'); g.wait_for_timeout(150); ok('teleporting leaves the page address alone', '#' not in g.url)
    pix = "(()=>{const c=document.querySelector('#mini');return c.toDataURL().length+':'+c.toDataURL().slice(-400)})()"; J(g, SPAWN); step(g, 10); a = J(g, pix); J(g, "city.teleport('pixel')"); settle(g); step(g, 10); ok('the small map follows', J(g, pix) != a); g.click('#miniToggle'); ok('the small map can be hidden', not g.is_visible('#mini')); ok('...and M still works', (g.keyboard.press('m'), J(g, 'city.mapBox.open'))[1]); g.keyboard.press('Escape'); g.click('#miniToggle'); ok('...and shown again', g.is_visible('#mini'))
    n = J(g, "(()=>{let n=0;const r=city.renderer,o=r.render;r.render=()=>{n++};STEP(60);r.render=o;return n})()"); ok('the small map is a drawing, not a second 3D view', n == 60, f'{n} renders in 60 frames'); g.context.close()
    t = page(390, 844, True); t.wait_for_timeout(600); t.tap('#miniBtn'); t.tap('.pin[data-id=skycast]'); t.wait_for_timeout(250); r = J(t, "({w:document.querySelector('#map').scrollWidth<=document.querySelector('#map').clientWidth,b:document.querySelector('#mGo').getBoundingClientRect().toJSON(),pins:[...document.querySelectorAll('.pin')].map(p=>p.getBoundingClientRect()).every(r=>r.left>=0&&r.right<=innerWidth&&r.height>=43.5)})"); ok('phone: map fits, pins and button are thumb-sized', r['w'] and r['b']['height'] >= 44 and r['b']['bottom'] <= 844 and r['pins'], r); t.tap('#mGo'); t.wait_for_function('!city.lock', polling=50); step(t, 3); ok('phone: tap to teleport', J(t, 'city.near') == 'skycast'); t.context.close()
    g = page(reduced_motion='reduce'); J(g, "city.teleport('budgify')"); settle(g); ok('reduced motion: travel is instant, without the burst', J(g, 'city.near') == 'budgify' and J(g, "getComputedStyle(document.querySelector('#veil')).opacity") == '0'); g.context.close()

    print('Time of day')
    g = page(timezone_id='Asia/Karachi'); step(g, 90); r = J(g, "(()=>{const S=city.Sky,D=s=>new Date(s);return {khi:S.clock('Asia/Karachi',D('2026-12-17T12:00Z')).text,lonW:S.clock('Europe/London',D('2026-01-15T12:00Z')).text,lonS:S.clock('Europe/London',D('2026-07-15T12:00Z')).text,nyW:S.clock('America/New_York',D('2026-03-08T06:59Z')).text,nyS:S.clock('America/New_York',D('2026-03-08T07:01Z')).text,ktm:S.clock('Asia/Kathmandu',D('2026-12-17T12:00Z')).text}})()"); ok('time zones, half hours and daylight saving', r == dict(khi='17:00', lonW='12:00', lonS='13:00', nyW='01:59', nyS='03:01', ktm='17:45'), r)
    ok('starts from the visitor’s own clock', J(g, "city.sky.now.clock===city.Sky.clock('Asia/Karachi').text")); r = J(g, "[[0,'night'],[368,'dawn'],[480,'morning'],[785,'afternoon'],[1030,'golden'],[1092,'sunset'],[1300,'night']].map(([m,n])=>[city.Sky.dayState(m).name,n])"); ok('each part of the day falls where it should', all(a == b for a, b in r), r)
    ok('light changes smoothly all day', J(g, "(()=>{let w=0,p=null;for(let m=0;m<1440;m+=1){const s=city.Sky.dayState(m);if(p&&s.a===p.a&&s.b===p.b)w=Math.max(w,Math.abs(s.t-p.t));p=s}return w})()") < .05)
    J(g, 'REAL(city.scene,city.camera)'); lum = {}
    g.click('#now')
    for m in ('dawn', 'morning', 'afternoon', 'golden', 'sunset', 'night'):
        g.check(f'input[value={m}]', force=True); ok(f'{m}: picked', J(g, 'city.sky.now.name') == m and 'Simulated' not in g.inner_text('#nowTag'), g.inner_text('#nowText')); J(g, "city.warp(3.4,20,Math.PI);city.run(8)"); lum[m] = J(g, "(()=>{const r=city.renderer,w=320,h=190;city.draw=null;REAL(city.scene,city.camera);const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(r.domElement,0,0,w,h);const d=x.getImageData(w*.25,h*.3,w*.5,h*.5).data;let s=0;for(let i=0;i<d.length;i+=4)s+=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];return Math.round(s/(d.length/4))})()")
    ok('night is darker than day, and the road is still readable', 38 < lum['night'] < lum['afternoon'] * .8, lum); g.check('input[value=auto][name=tod]', force=True); g.click('#skyClose'); g.context.close()

    print('Simulated weather'); g = page(); g.click('#now'); n0 = len(meteo)
    for m, k in (('sunny', None), ('cloudy', 'cloud'), ('rainy', 'rain'), ('foggy', 'fog'), ('windy', 'wind'), ('snowy', 'snow')):
        g.check(f'input[name=wx][value={m}]', force=True); J(g, 'city.run(6)'); r = J(g, 'city.live.wx'); ok(f'{m}: sky changes and is labelled simulated', g.inner_text('#nowTag') == 'Simulated weather' and (k is None or r[k] > .7), {a: round(b, 2) for a, b in r.items()} if isinstance(r, dict) else r)
    ok('presets never call the weather service', len(meteo) == n0); g.click('#skyClose')
    J(g, "city.sky.set('rainy');city.run(5)"); J(g, "city.teleport('pixel')"); settle(g); ok('rain follows you to the next district', J(g, 'city.live.wx.rain') > .6); J(g, SPAWN); g.keyboard.down('w'); step(g, 60); ok('driving feels the same in the rain', abs(J(g, 'city.c.v') - 9) < 4); g.keyboard.up('w')
    g.reload(); g.wait_for_function('window.city?.renderer', polling=50); ok('the choice is remembered', J(g, 'city.sky.mode') == 'rainy'); J(g, "city.sky.set('default')"); g.context.close()

    print('Automatic live weather from the time zone (no permission prompt)')
    GEO = "window.GEO=0;const G=navigator.geolocation;if(G){G.getCurrentPosition=()=>{window.GEO++};G.watchPosition=()=>{window.GEO++;return 0}}"
    def auto(tz, answer=lambda u: wx(61, 19.6, 92, 14)):
        c = b.new_context(viewport=dict(width=1280, height=760), timezone_id=tz); c.add_init_script(GEO); return page(keep=c, answer=answer)
    n0 = len(meteo); g = auto('Asia/Karachi'); g.wait_for_function("city.sky.state==='ok'", polling=50); J(g, 'city.run(6)'); sent = meteo[n0:]
    ok('Karachi time zone: live weather on arrival', g.inner_text('#nowTag') == 'Live weather' and 'Karachi' in g.inner_text('#nowText') and '20°' in g.inner_text('#nowText') and J(g, 'city.live.wx.rain') > .4, g.inner_text('#nowText'))
    ok('no location prompt: geolocation never called', J(g, 'window.GEO') == 0)
    ok('only the time-zone city name is looked up', any('name=Karachi' in u for u in sent) and any('latitude=24.86&' in u for u in sent), [u.split('?')[1][:40] for u in sent])
    ok('real sunrise and sunset, and the clock of that zone', J(g, 'city.sky.now.solar') and J(g, "city.sky.now.clock===city.Sky.clock('Asia/Karachi').text"))
    g.click('#now'); ok('the dialog explains where it came from', 'time zone' in g.inner_text('#skyNow') and g.is_checked('input[name=wx][value=local]'), g.inner_text('#skyNow')[:160])
    ok('nothing about the place is saved', 'Karachi' not in J(g, "localStorage.getItem('sky')||''") and 'local' in J(g, "localStorage.getItem('sky')||'local'"))
    g.check('input[name=wx][value=default]', force=True); n1 = len(meteo); g.reload(); g.wait_for_function('window.city?.renderer', polling=50); g.wait_for_timeout(400)
    ok('picking Default turns it off and is remembered', J(g, 'city.sky.mode') == 'default' and len(meteo) == n1 and J(g, 'city.sky.wx') is None)
    J(g, "city.sky.set('local')"); g.wait_for_function("city.sky.state==='ok'", polling=50); ok('picking Live turns it back on', J(g, 'city.sky.wx.temp') == 20); g.context.close()
    g = auto('Asia/Karachi', answer=lambda u: 500); g.wait_for_function("city.sky.state==='error'", polling=50); J(g, 'city.run(2)')
    ok('service down: usual sky, nothing invented', g.inner_text('#nowTag') == 'Default weather' and J(g, 'city.sky.wx') is None); g.context.close()
    n0 = len(meteo); g = auto('America/Argentina/Ushuaia'); g.wait_for_function("city.sky.state!=='busy'", polling=50); J(g, 'city.run(2)')
    ok('a zone city the service does not know: usual sky, no forecast request', g.inner_text('#nowTag') == 'Default weather' and not any('forecast' in u for u in meteo[n0:])); g.context.close()
    ok('zone names: cities found, UTC-style zones skipped', J(g0 := page(go=False), "['Asia/Karachi','America/New_York','Asia/Kolkata','UTC','Etc/GMT+5','Europe/London'].map(z=>city.Sky.zoneCity(z))") == ['Karachi', 'New York', 'Kolkata', None, None, 'London']); g0.context.close()

    print('Real weather, with mocked answers')
    before = len(meteo); g = page(permissions=['geolocation'], geolocation=dict(latitude=24.860812, longitude=67.010398), answer=lambda u: wx(61, 19.6, 92, 14), timezone_id='UTC'); step(g, 60); step(g, 1500); ok('a time zone with no city (UTC): nothing is asked or sent before you choose', len(meteo) == before and J(g, 'city.sky.wx') is None); g.click('#now'); g.click('#skySync'); g.wait_for_function("city.sky.state==='ok'", polling=50); J(g, 'city.run(6)'); u = meteo[-1]
    ok('location allowed: city matches it', g.inner_text('#nowTag') == 'Live weather' and '20°' in g.inner_text('#nowText') and 'light rain' in g.inner_text('#nowText') and J(g, 'city.live.wx.rain') > .4, g.inner_text('#nowText')); ok('only a rounded position leaves the browser', 'latitude=24.86&' in u and 'longitude=67.01&' in u, u.split('?')[1][:60]); ok('real sunrise and sunset are used', J(g, 'city.sky.now.solar'))
    st = J(g, "JSON.stringify(localStorage)+document.cookie+location.href"); ok('no place or position is stored', not any(x in st for x in ('24.8', '67.0', 'Karachi', 'Your area')), st);
    g.click('#skyClose'); g.wait_for_timeout(50); J(g, "city.teleport('budgify')"); settle(g); ok('live weather survives fast travel', J(g, 'city.sky.now.real') and J(g, 'city.near') == 'budgify')
    J(g, "city.sky.wx.at-=16*60000"); n0 = len(meteo); g.answer = lambda u: wx(0, 25, 5, 8); J(g, 'city.run(11)'); g.wait_for_function("city.sky.state==='ok'&&city.sky.wx.temp===25", polling=50); ok('refreshes every 15 minutes, once', len(meteo) == n0 + 1)
    g.answer = lambda u: 500; J(g, "city.sky.wx.at-=16*60000;city.run(11)"); g.wait_for_function("city.sky.state==='error'", polling=50); ok('a failed refresh keeps the last reading', J(g, 'city.sky.now.real') and 'last reading' in J(g, "document.querySelector('#skyNote').textContent") and J(g, "document.querySelector('#nowTag').textContent").startswith('Last reading'), J(g, "document.querySelector('#nowTag').textContent"))
    J(g, "window.D0=Date.now;window.SH=0;Date.now=()=>D0()+SH"); tags = []
    for k in range(6): J(g, "SH+=20*60000;city.run(11)"); g.wait_for_timeout(250); tags.append(J(g, "document.querySelector('#nowTag').textContent"))
    ok('two hours of failures: never called live, and dropped after an hour', 'Live weather' not in tags and tags[-1] == 'Default weather', tags); g.context.close()
    g = page(timezone_id='UTC'); g.click('#now'); g.click('#skySync'); g.wait_for_function("city.sky.state==='error'", polling=50); ok('location refused: says so, offers a city, usual sky stays', 'type a city' in g.inner_text('#skyNote') and g.inner_text('#nowTag') == 'Default weather', g.inner_text('#skyNote'))
    def city(n): g.fill('#city', n); g.click('#cityGo'); g.wait_for_function("city.sky.state!=='busy'", polling=50)
    city('Karachi'); ok('choose a city by name', 'Karachi' in g.inner_text('#nowText') and g.inner_text('#nowTag') == 'Live weather', g.inner_text('#nowText')); g.answer = lambda u: wx(3, 8, 100, 20, 'Europe/London', '2026-12-17T08:02', '2026-12-17T15:52'); city('London'); ok('two Londons: asks which', g.locator('#cityList button').count() == 2); g.click('#cityList button >> nth=0'); g.wait_for_function("city.sky.state==='ok'", polling=50); ok('uses that city’s clock', J(g, "city.sky.now.clock===city.Sky.clock('Europe/London').text"), g.inner_text('#skyNow'))
    g.check('input[name=tod][value=night]', force=True); ok('a picked time of day works on top of live weather', 'Night' in g.inner_text('#nowText') and g.inner_text('#nowTag') == 'Live weather'); city('Zzqx'); ok('unknown city: clear message, working weather stays', 'No city' in g.inner_text('#skyNote') and g.inner_text('#nowTag') == 'Live weather', g.inner_text('#skyNote'))
    for what, a, word in (('busy (429)', 429, 'busy'), ('server error', 503, '503'), ('no connection', 'drop', 'reached'), ('broken answer', '{oops', 'unreadable'), ('missing numbers', dict(current=dict(temperature_2m=None)), 'incomplete'), ('impossible numbers', wx(0, 900), 'incomplete')):
        J(g, "city.sky.set('default')"); g.answer = lambda u, a=a: a; city('Karachi'); J(g, SPAWN); r = g.inner_text('#skyNote'); ok(f'{what}: explained, nothing invented', word in r and g.inner_text('#nowTag') == 'Default weather' and '°' not in g.inner_text('#nowText'), r)
    g.context.set_offline(True); city('Karachi'); ok('offline: explained', 'offline' in g.inner_text('#skyNote')); g.context.set_offline(False); g.answer = lambda u: 'hang'; ok('no answer: gives up by itself', J(g, "city.Sky.fetchWeather(1,1,300).then(()=>'?',e=>e.kind)") == 'timeout')
    g.click('#skyClose'); J(g, SPAWN); g.keyboard.down('w'); step(g, 60); ok('after all those failures the truck still drives', J(g, 'city.c.v') > 7); g.keyboard.up('w'); g.click('#dock li:nth-child(3) button'); ok('...and projects still open', g.inner_text('#pName') == 'SkyCast'); g.click('#pClose')
    r = J(g, "(()=>{const o={};for(let c=0;c<100;c++){const w=city.Sky.fromCode(c,80,10);o[c]=[w.known,w.text,w.kind]}return o})()"); known = [0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86, 95, 96, 99]; ok('every documented weather code is known, others fall back to cloud cover', all(r[str(c)][0] for c in known) and not r['42'][0] and 'cloud cover' in r['42'][1], r['42']); g.context.close()

    g = page(permissions=['geolocation'], geolocation=dict(latitude=69.65, longitude=18.96)); day = lambda h, light, r, q: [J(g, "(a)=>{const S=city.Sky,f=window.fetch;window.fetch=async()=>new Response(JSON.stringify(a));return S.fetchWeather(1,1).then(w=>{window.fetch=f;return w.dark?'night':S.dayState(m,w.rise??undefined,w.set??undefined).name})}".replace('dayState(m', f'dayState({h * 60}'), dict(wx(), current={**wx()['current'], 'is_day': light}, daily=dict(sunrise=[r], sunset=[q])))][0]
    far = [day(22, 1, '2026-06-21T00:00', '2026-06-21T00:00'), day(22, 1, '2026-05-17T01:40', '2026-05-18T00:47'), day(12, 0, '2026-12-17T00:00', '2026-12-17T00:00'), day(12, 1, '2026-12-17T07:05', '2026-12-17T17:46')]; ok('midnight sun is light, polar night is dark, Karachi is normal', far[0] != 'night' and far[1] != 'night' and far[2] == 'night' and far[3] in ('morning', 'afternoon'), far); g.context.close()

    print('Found in the 4.0 review'); g = page(); g.focus('#reset'); z = J(g, '[city.c.x,city.c.z]'); g.keyboard.down('Shift'); g.keyboard.press('Tab'); step(g, 60); g.keyboard.up('Shift'); ok('Shift+Tab does not drive the truck', J(g, f"Math.hypot(city.c.x-({z[0]}),city.c.z-({z[1]}))") < .5); J(g, "document.activeElement.blur();city.warp(3.4,47,Math.PI)")
    g.keyboard.down('w'); g.keyboard.down('Space'); J(g, "city.run(6)"); ok('holding the brake is not being stuck', 'stuck' not in g.inner_text('#status')); g.keyboard.up('Space'); g.keyboard.up('w')
    J(g, "city.teleport('pixel');document.querySelector('#dock li:nth-child(2) button').click()"); g.wait_for_timeout(700); J(g, 'city.run(1)'); ok('opening a project mid-teleport goes to that project', J(g, 'city.near') == 'safeops' and not J(g, 'city.lock')); g.click('#pClose')
    g.focus('#miniBtn'); g.keyboard.press('Enter'); g.keyboard.press('Escape'); g.wait_for_timeout(80); ok('closing the map gives focus back to its button', J(g, 'document.activeElement.id') == 'miniBtn')
    J(g, SPAWN); J(g, 'city.openMap()'); ok('the truck arrow sits on top of the pins', J(g, "getComputedStyle(document.querySelector('#mapTruck')).zIndex") == '2'); r = J(g, "(()=>{const b=document.querySelector('#mapPins').getBoundingClientRect();return Math.max(...[...document.querySelectorAll('.pin')].map(p=>{const i=p.querySelector('i').getBoundingClientRect(),at=p.dataset.id==='start'?[3.4,45]:city.places[p.dataset.id].stop;return Math.hypot(i.left+i.width/2-b.left-(at[0]+80)/164*b.width,i.top+i.height/2-b.top-(at[1]+99)/160*b.height)}))})()"); ok('every dot is drawn within 2 pixels of its place', r < 2, round(r, 2)); g.keyboard.press('Escape'); g.context.close()
    g = page(q='?test#safeops', go=False); g.wait_for_timeout(300); g.click('#pClose'); g.wait_for_timeout(100); g.click('#dock li:nth-child(4) button'); g.go_back(); g.wait_for_timeout(200); ok('after a shared link, Back closes the next project and stays', 'explore-3d' in g.url and not g.locator('#panel').evaluate('e=>e.open')); g.context.close()
    for w, h in ((568, 320), (320, 568), (390, 844), (667, 375), (820, 1180)):
        g = page(w, h, True, go=False); g.wait_for_timeout(400); g.tap('#go', timeout=6000); J(g, "city.settled=false;for(let i=0;i<60;i++)city.adapt(300);city.warp(...city.places.uptime.stop,1);city.run(2)"); g.wait_for_timeout(500)
        r = J(g, "(()=>{const a=document.querySelector('#slow a').getBoundingClientRect();return [.1,.5,.9].map(k=>document.elementFromPoint(a.left+a.width*k,a.top+a.height/2)?.closest('a')?.textContent||'covered')})()"); o = J(g, "(()=>{const a=document.querySelector('#open').getBoundingClientRect(),b=document.querySelector('#reset').getBoundingClientRect();return a.right<=b.left+1||a.bottom<=b.top+1||a.top>=b.bottom-1})()"); ok(f'{w}x{h}: starts with a tap, simple-version link can be tapped, Open and Reset are apart', 'covered' not in r and o, [r, o]); g.context.close()

    print('Everything together'); g = page()
    J(g, SPAWN); g.keyboard.down('w'); step(g, 50); g.keyboard.up('w'); g.keyboard.press('m'); g.click('.pin[data-id=safeops]'); g.click('#mGo'); settle(g); g.keyboard.press('e'); ok('drive, map, teleport, panel', g.inner_text('#pName') == 'SafeOps'); g.click('#pRun'); g.wait_for_timeout(400); ok('...demo', J(g, "document.querySelector('#dBody iframe').getAttribute('sandbox')") == 'allow-scripts allow-forms'); g.keyboard.press('Tab'); g.click('#dClose'); g.keyboard.press('Escape'); g.keyboard.down('w'); step(g, 60); ok('...close everything, drive on', J(g, 'city.c.v') > 6); g.keyboard.up('w')
    J(g, "city.sky.set('snowy')"); J(g, "city.teleport('uptime')"); settle(g); g.keyboard.down('w'); g.keyboard.down('Shift'); step(g, 50); ok('weather, teleport, drive', J(g, 'city.c.v') > 7); g.keyboard.press('m'); ok('M while boosting opens the map and drops Boost', J(g, 'city.mapBox.open') and J(g, 'city.keys.size') == 0); g.keyboard.up('w'); g.keyboard.up('Shift'); g.keyboard.press('Escape')
    J(g, "city.teleport('pixel')"); settle(g); g.keyboard.press('e'); g.click('#pRun'); ok('PixelQuest loads only when asked', 'itch.io/embed-upload/21460630' in J(g, "document.querySelector('#dBody iframe').src")); g.click('#dClose'); g.wait_for_timeout(120); ok('...and stops when closed', J(g, "!document.querySelector('#dBody').children.length")); g.click('#pClose'); J(g, "city.teleport('start')"); settle(g); ok('...and back to the start', J(g, "Math.hypot(city.c.x-3.4,city.c.z-45)") < 1)
    J(g, "city.sky.set('default')"); g.click('header nav a[href="./"]'); g.wait_for_url(BASE); ok('Switch experience goes to the welcome page', True); g.go_back(); g.wait_for_function("window.city||document.querySelector('#scene')", polling=50); g.context.close()
    g = page(); r = J(g, "(()=>{const o={};for(const k of ['low','medium','high','auto']){city.gfx(k);o[k]=[city.ratio,city.shadows,city.live.share]}return o})()"); ok('graphics modes differ', r['low'][1] is False and r['high'][1] and r['low'][2] < r['high'][2], r); g.context.close()
    g = page(q='?flat'); g.wait_for_selector('#flat:not([hidden])'); ok('simple version hides driving, map and weather controls', not any(g.is_visible(s) for s in ('#now', '#dash', '#boost', '#reset')));
    for i in range(5): g.click(f'#cards button:nth-child({i+1})'); ok(f'simple version opens {g.inner_text("#pName")}', g.locator('#pRun').is_visible()); g.click('#pClose')
    g.context.close()

    print('Layout')
    for w, h, tc in ((320, 568, 1), (390, 844, 1), (844, 390, 1), (768, 1024, 1), (1024, 768, 0), (1440, 900, 0), (1920, 1080, 0)):
        g = page(w, h, bool(tc)); J(g, "(()=>{const s=city.places.skycast.stop;city.warp(s[0],s[1],1.5);city.run(2)})()"); g.wait_for_timeout(500)
        r = J(g, "(()=>{const q=['#brand','header nav','#now','#dash','#open','#dock','#reset','#boost','#speed'].map(s=>[s,document.querySelector(s)]).filter(([s,e])=>e&&e.offsetWidth&&getComputedStyle(e).visibility!=='hidden').map(([s,e])=>[s,e.getBoundingClientRect()]),o=[];for(const [s,a] of q)if(a.left<-1||a.right>innerWidth+1||a.bottom>innerHeight+1)o.push(s+' off screen');for(let i=0;i<q.length;i++)for(let j=i+1;j<q.length;j++){const [s,a]=q[i],[t,b]=q[j];if(s==='#dash'&&t==='#speed')continue;if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)o.push(s+' over '+t)}return o})()"); ok(f'{w}x{h}: no control covers another', not r, r)
        for f, s in (("city.openMap()", '#map'), ("document.querySelector('#now').click()", '#skybox')):
            J(g, f); g.wait_for_timeout(350); r = J(g, "(s)=>{const d=document.querySelector(s),r=d.getBoundingClientRect(),x=d.querySelector('.x').getBoundingClientRect();return [d.open,r.left>=0,r.right<=innerWidth+1,r.top>=0,r.bottom<=innerHeight+1,x.height>=44,d.scrollWidth<=d.clientWidth+1]}", s); ok(f'{w}x{h}: {s[1:]} fits', all(r), r); J(g, f"document.querySelector('{s}').close()")
        g.context.close()
    for w, h in ((900, 560), (1000, 640), (1100, 620), (1180, 700)):
        g = page(w, h, go=False); g.click('#go', timeout=5000); ok(f'{w}x{h}: nothing invisible covers Start driving', J(g, "city.mode") == 'drive'); g.context.close()
    if os.environ.get('AXE'):
        g = page()
        for what, pre in (('driving', SPAWN), ('map', 'city.openMap()'), ('time and weather', "city.mapBox.close();document.querySelector('#now').click()")): J(g, pre); g.wait_for_timeout(400); g.add_script_tag(path=os.environ['AXE']); r = J(g, "axe.run({iframes:false}).then(r=>r.violations.map(v=>v.id+': '+v.nodes.map(n=>n.target).join(' ')))"); ok(f'axe: {what}', not r, r)
        g.context.close()

    print('Cost'); g = page(); out = {}
    for m, w in (('afternoon', 'sunny'), ('night', 'rainy'), ('night', 'snowy')):
        J(g, f"city.sky.set('{w}');city.sky.time='{m}';city.sky.apply();city.teleport('safeops')"); settle(g); J(g, 'city.run(4)'); out[f'{m} {w}'] = J(g, "(()=>{const t=performance.now();city.run(4);const s=(performance.now()-t)/240;REAL(city.scene,city.camera);const i=city.renderer.info;return {calls:i.render.calls,triangles:i.render.triangles,scriptMs:+s.toFixed(2)}})()")
    print('         ', json.dumps(out)); ok('weather adds only a handful of draw calls', max(v['calls'] for v in out.values()) - min(v['calls'] for v in out.values()) < 12)
    [(J(g, f"city.sky.set('{w}');city.run(3);REAL(city.scene,city.camera)")) for w in ('rainy', 'snowy', 'foggy')]; [(J(g, '(i)=>city.teleport(i)', i), settle(g), J(g, 'REAL(city.scene,city.camera)')) for i in ALL]; MEM = "[city.renderer.info.memory.geometries,city.renderer.info.memory.textures]"; m0 = J(g, "[city.renderer.info.memory.geometries,city.renderer.info.memory.textures]"); J(g, "for(let i=0;i<30;i++)city.sky.set(['rainy','snowy','sunny','foggy'][i%4])"); 
    for i in range(10): J(g, "(i)=>city.teleport(i)", ALL[i % 6]); settle(g)
    J(g, 'REAL(city.scene,city.camera)'); ok('no graphics memory leaks after 30 weather changes and 10 teleports', J(g, MEM) == m0, [m0, J(g, MEM)]); g.context.close(); b.close()
ok('no errors in the console', not errors, errors[:5] if errors else ''); print(f'\n{good} passed, {bad} failed'); sys.exit(bool(bad))
