"""Renders the pictures for the welcome page from the real 3D city: colour, a cut-out mask and an ink drawing.
Run from the repo root: python3 world-src/gate.py [outdir] [--fast]   Needs playwright, numpy, opencv."""
import base64, functools, http.server, json, math, os, sys, threading
import cv2, numpy as np
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = [a for a in sys.argv[1:] if a[0] != '-']; OUT = A[0] if A else '/tmp/gate'; os.makedirs(OUT, exist_ok=True); FAST = '--fast' in sys.argv
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
VIEWS = json.load(open(os.path.join(ROOT, 'world-src/gate-views.json')))
SETUP = """([v, w, h]) => { const C = city, W = C.W, S = W.scene, V = C.camera.position.constructor; C.sky.time = 'golden'; C.sky.mode = 'default'; C.sky.apply(); C.car.loose.forEach(o => { o.home = [900, 900]; }); C.car.home(); C.car.reset(); C.warp(...v.truck); C.run(.5); C.car.root.visible = !!v.zoom; W.U.hole.value = 0; C.car.beams.forEach(b => b.visible = false); C.car.root.scale.setScalar(v.scale || 1); S.traverse(o => { if (o.isMesh && Math.hypot(o.position.x - 26, o.position.z - 58) < 8 && o.position.y < 1) o.visible = false; });
  if (!window.unsigned) { window.unsigned = 1; const p = C.places.start || { x: 3.4, z: 38 }, cx = window.SIGN[0], cz = window.SIGN[1], c = Math.cos(.34), s = Math.sin(.34), q = new V(); // the sky already carries the name, so leave the sign out
    S.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.geometry.index || !o.geometry.attributes.tint) return; const ix = o.geometry.index, P = o.geometry.attributes.position; let hit = 0; o.updateMatrixWorld(); for (let i = 0; i < ix.count; i += 3) { let x = 0, z = 0, y = 0; for (let k = 0; k < 3; k++) { q.fromBufferAttribute(P, ix.getX(i + k)).applyMatrix4(o.matrixWorld); x += q.x / 3; y += q.y / 3; z += q.z / 3; } const dx = x - cx, dz = z - cz, lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) < 10.6 && lz > -1.7 && lz < 2.4 && o.geometry !== C.city?.ground) { ix.setX(i + 1, ix.getX(i)); ix.setX(i + 2, ix.getX(i)); hit++; } } if (hit) ix.needsUpdate = true; }); }
  const r = C.renderer, cam = C.camera; r.setPixelRatio(1); r.setSize(w, h, false); cam.clearViewOffset(); cam.aspect = v.zoom ? v.zoom[0] / v.zoom[1] : w / h; cam.fov = v.fov; cam.position.set(...v.from); cam.near = 20; cam.far = 600; cam.lookAt(...v.at); if (v.zoom) cam.setViewOffset(...v.zoom); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); if (!v.zoom) { C.GCAM = cam.clone(); C.GCAM.updateMatrixWorld(); } else { C.c.spin = v.spin; C.car.pose(0, 0); } W.U.res.value.set(w, h); W.live.reach = 2.2; W.live.light(3, 45, 1, true); const sc = W.sun.shadow.camera; Object.assign(sc, { left: -78, right: 78, top: 78, bottom: -78 }); sc.updateProjectionMatrix(); W.live.sun(0, 2, 0); if (!W.sun.shadow.big) { W.sun.shadow.big = 1; W.sun.shadow.mapSize.set(4096, 4096); W.sun.shadow.map?.dispose(); W.sun.shadow.map = null; }
  window.dome = S.children.find(o => o.material?.uniforms?.uTop); dome.material.uniforms.uTop.value.set('#2f9cc4'); dome.material.uniforms.uFog.value.set('#ffd2a0'); window.sea = S.children.find(o => o.material?.uniforms?.uDeep); sea.material.uniforms.uDeep.value.set('#08718a'); }"""
SHOT = """(q) => { city.draw(); return city.renderer.domElement.toDataURL(q); }"""
def img(u): return cv2.imdecode(np.frombuffer(base64.b64decode(u.split(',')[1]), np.uint8), 1)
def main():
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); g = b.new_page(viewport=dict(width=800, height=500)); g.set_default_timeout(300000); g.on('pageerror', lambda e: print('ERR', e))
        g.add_init_script("window.SIGN = [%s, %s]" % tuple(VIEWS['sign'])); g.goto(f'http://127.0.0.1:{srv.server_address[1]}/explore-3d.html?test&q=high'); g.wait_for_function('window.city'); g.evaluate('window.requestAnimationFrame = () => 0')
        def passes(name, v, w, h):
            g.evaluate(SETUP, [v, w, h]); cv2.imwrite(f'{OUT}/{name}-colour.png', img(g.evaluate(SHOT, 'image/png')))
            g.evaluate("""(v) => { const S = city.scene; window.hid = []; S.traverse(o => { if ((o.isPoints || o.isLine || o.material?.transparent || o === dome || (o.isInstancedMesh && !o.castShadow) || (v.zoom && o === sea)) && o.visible) { o.visible = false; hid.push(o); } }); window.fog0 = S.fog; S.fog = null; }""", v)
            K = city_mats(); out = {}
            for kind in ('mask', 'normal', 'depth0', 'depth1'):
                g.evaluate(K[kind]); out[kind] = img(g.evaluate(SHOT, 'image/png'))
            g.evaluate("() => { const S = city.scene, W = city.W; S.overrideMaterial = null; city.renderer.toneMapping = window.tm0; S.fog = null; W.sun.intensity = 0; S.children.filter(o => o.isHemisphereLight).forEach(l => { l.color.set('#fff'); l.groundColor.set('#fff'); l.intensity = 2.6; }); }"); out['flat'] = img(g.evaluate(SHOT, 'image/png')); g.evaluate("() => { city.scene.fog = fog0; hid.forEach(o => o.visible = true); }")
            for kind, i in out.items(): cv2.imwrite(f'{OUT}/{name}-{kind}.png', i)
            print(name, w, h, flush=True)
        for name, v in VIEWS['views'].items():
            k = 1 if FAST else 1.5; passes(name, v, int(v['size'][0] * k), int(v['size'][1] * k))
            # where the road crosses the picture, so the truck layer can follow it
            T = v['lane']; pts = g.evaluate("""(L) => { const V = city.camera.position.constructor, o = []; for (const [x, z] of L) { city.warp(x, z, 1.57); const y = city.c.ground, p = new V(x, y, z); const c = city.GCAM; p.applyMatrix4(c.matrixWorldInverse).applyMatrix4(c.projectionMatrix); o.push([+((p.x + 1) / 2).toFixed(4), +((1 - p.y) / 2).toFixed(4), x, z]); } return o; }""", T); json.dump(pts, open(f'{OUT}/{name}-lane.json', 'w')); print(pts)
            t = v['sprite']; W0, H0 = v['size']; cx, cy = pts[t['at']][0] * W0, pts[t['at']][1] * H0; w, h = t['size']; box = [cx - w * t['ox'], cy - h * t['oy'], w, h]; u = {**v, 'truck': [pts[t['at']][2], pts[t['at']][3], t['yaw']], 'zoom': [W0, H0, *box]}
            g.evaluate("() => { city.scene.traverse(o => { let p = o, mine = false; while (p) { mine ||= p === city.car.root; p = p.parent; } if (!mine && (o.isMesh || o.isPoints || o.isLine)) o.visible = false; }); }")
            for i in range(t['frames']): u['spin'] = i / t['frames'] * 6.2832; passes(f'{name}-truck{i}', u, int(w * 3), int(h * 3))
        if '--places' in sys.argv or not FAST: # a pen drawing of each district, for the professional portfolio
            g.evaluate("() => { city.scene.traverse(o => { o.visible = true; }); city.car.root.visible = false; }")
            for id, (az, pitch, dist, lx, ly, lz) in VIEWS['places'].items():
                P = g.evaluate("(id) => { const p = city.places[id]; return [p.x, p.h, p.z, p.yaw || 0]; }", id); c, s_ = math.cos(P[3]), math.sin(P[3]); at = [P[0] + lx * c + lz * s_, P[1] + ly, P[2] - lx * s_ + lz * c]
                v = dict(at=at, fov=30, scale=1, truck=[3.4, 47, 1.8], **{'from': [at[0] + math.sin(az) * math.cos(pitch) * dist, at[1] + math.sin(pitch) * dist, at[2] + math.cos(az) * math.cos(pitch) * dist]}); passes('place-' + id, v, 2400, 1500)
        b.close()
def ink(name, pen=2):
    """Geometry edges become pen lines, real shadows become hatching."""
    R = lambda k: cv2.imread(f'{OUT}/{name}-{k}.png'); col, mask, nor, d0, d1, flat = (R(k) for k in ('colour', 'mask', 'normal', 'depth0', 'depth1', 'flat')); H, W = mask.shape[:2]; m = (mask.max(2) > 30).astype(np.uint8)
    a, c = d0.max(2) / 255., d1.max(2) / 255.; z = np.where(a < .96, 50 + a * 60, 105 + c * 195); z[m == 0] = 400
    def jump(a): return np.maximum.reduce([np.abs(a - np.roll(a, s, x)) for x in (0, 1) for s in (1, -1)])
    g = lambda a, b: np.clip((a - b[0]) / (b[1] - b[0]), 0, 1)
    lap = lambda a: np.maximum(np.abs(2 * a - np.roll(a, 1, 0) - np.roll(a, -1, 0)), np.abs(2 * a - np.roll(a, 1, 1) - np.roll(a, -1, 1)))
    sil = g(lap(z) / np.minimum(z, 300), (.008, .02)); n = nor.astype(np.float64); crease = g(np.max([jump(n[..., i]) for i in range(3)], 0), (34, 100)); f = cv2.GaussianBlur(flat, (0, 0), .8).astype(np.float64); paint = g(np.max([jump(f[..., i]) for i in range(3)], 0), (20, 62))
    far = 1 - .38 * g(z, (100, 200)); line = np.maximum.reduce([cv2.dilate(sil, np.ones((pen, pen))) * .95, *( [crease * .66, paint * .6] if pen < 3 else [cv2.dilate(crease, np.ones((3, 3))) * .7, cv2.dilate(paint, np.ones((2, 2))) * .7] )]) * m * far
    lum = lambda a: a.astype(np.float64).mean(2) + 8; shade = cv2.GaussianBlur((lum(col) / lum(flat)), (0, 0), 1.2); y, x = np.mgrid[:H, :W]; hatch = np.clip(1.15 - np.abs(((x + y) % 11) - 5.5) / 1., 0, 1) if not FAST else np.clip(1.1 - np.abs(((x + y) % 8) - 4), 0, 1)
    line[[0, 1, -1, -2], :] = 0; line[:, [0, 1, -1, -2]] = 0; line = np.maximum(line, hatch * g(.62 - shade, (0, .12)) * m * .34 * far); return line, m, col, flat
def compose(name, v):
    line, m, col, flat = ink(name); w, h = v['size']; H, W = m.shape; s = lambda a: cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA)
    for poly in v.get('mend', []): # the sign's baked shadow
        k = np.zeros((H, W), np.uint8); cv2.fillPoly(k, [(np.array(poly) * W / 1920).astype(np.int32)], 255)
        for a in (col, flat): # only the dark smear, not the bushes standing on it
            base = cv2.resize(cv2.inpaint(cv2.resize(a, (W // 4, H // 4)), cv2.resize(k, (W // 4, H // 4)), 7, cv2.INPAINT_TELEA), (W, H), interpolation=cv2.INTER_CUBIC); q = cv2.GaussianBlur(k, (0, 0), 3)[..., None] / 255.; a[:] = (a * (1 - q) + base * q).astype(np.uint8)
    hz = int(v['horizon'] * H); sky = (m == 0) & (np.arange(H)[:, None] < hz); sea = (m == 0) & ~sky
    c = col.astype(np.float32); yy = np.arange(H, dtype=np.float32)[:, None, None] / H; deep = np.array([0x4b, 0x3c, 0x0a][::1], np.float32); k = np.clip((yy - v['deep'][0]) / (v['deep'][1] - v['deep'][0]), 0, 1) ** .8 * .9; c = np.where(sea[..., None], c * (1 - k) + deep * k, c)
    far = np.clip(1 - (np.arange(H) - hz) / (H * .06), 0, 1)[:, None, None]; c = np.where(sea[..., None], c * (1 - far) + np.array([0xa9, 0xcf, 0xf6], np.float32) * far, c)
    al = s((~sky).astype(np.float32)); a = s(c); out = np.dstack([np.clip(a, 0, 255), al * 255]).astype(np.uint8); cv2.imwrite(f'{OUT}/{name}-city.png', out)
    L = s(line.astype(np.float32)) ** .78; M = s(m.astype(np.float32)); paper, pen = np.array([0xe6, 0xf2, 0xf7], np.float32), np.array([0x3a, 0x2f, 0x0d], np.float32); t = s(flat.astype(np.float32)); wash = paper * .9 + t * .1; rgb = wash * (1 - L[..., None]) + pen * L[..., None]
    cv2.imwrite(f'{OUT}/{name}-ink.png', np.dstack([np.clip(rgb, 0, 255), M * 255]).astype(np.uint8))
def sprites(name, v):
    t = v['sprite']; w, h = t['size'][0] * 2, t['size'][1] * 2; A, B = [], []; pen = np.array([0x3a, 0x2f, 0x0d], np.float32); paper = np.array([0xe6, 0xf2, 0xf7], np.float32)
    for i in range(t['frames']):
        line, m, col, flat = ink(f'{name}-truck{i}', 4); s = lambda a: cv2.resize(a.astype(np.float32), (w, h), interpolation=cv2.INTER_AREA); al = s(m)
        def edge(a): # keep colour clean at the cut-out's edge
            q = cv2.dilate(np.where(m[..., None] > 0, a, 0).astype(np.uint8), np.ones((5, 5))); return s(np.where(m[..., None] > 0, a, q))
        A.append(np.dstack([edge(col), al * 255])); L = s(line)[..., None] ** .8; B.append(np.dstack([(paper * .84 + edge(flat) * .16) * (1 - L) + pen * L, al * 255]))
    for k, f in (('city', A), ('ink', B)): cv2.imwrite(f'{OUT}/{name}-truck-{k}.png', np.clip(np.hstack(f), 0, 255).astype(np.uint8))
def city_mats():
    pre = "() => { const S = city.scene, r = city.renderer; window.tm0 ??= r.toneMapping; r.toneMapping = 0; const G = window.GATE; "
    return {'mask': pre + "r.setClearColor('#000'); const a = new G.MeshBasicMaterial({ color: '#fff' }), b = new G.MeshBasicMaterial({ color: '#000' }); window.was = []; S.traverse(o => { if (o.isMesh) { was.push([o, o.material]); o.material = o === sea ? b : a; } }); }", 'normal': pre + "was.forEach(([o, m]) => { o.material = m; }); S.overrideMaterial = new G.MeshNormalMaterial({ flatShading: true }); }", **{f'depth{i}': pre + "S.overrideMaterial = new G.MeshBasicMaterial({ color: '#000' }); S.fog = fog0.clone(); S.fog.color.set('#fff'); S.fog.near = %d; S.fog.far = %d; }" % r for i, r in enumerate(((50, 110), (105, 300)))}}
def places():
    from PIL import Image
    D = os.path.join(ROOT, 'img/ink'); os.makedirs(D, exist_ok=True); pen = np.array([0x3a, 0x2f, 0x0d], np.float32); paper = np.array([0xe6, 0xf2, 0xf7], np.float32)
    for id in VIEWS['places']:
        line, m, col, flat = ink('place-' + id, 2); w, h = 1200, 750; s = lambda a: cv2.resize(a.astype(np.float32), (w, h), interpolation=cv2.INTER_AREA); L = s(line)[..., None] ** .74; rgb = (paper * .84 + s(flat) * .16) * (1 - L) + pen * L; out = np.dstack([rgb, s(m) * 255]).clip(0, 255).astype(np.uint8)
        Image.fromarray(out[..., [2, 1, 0, 3]]).save(f'{D}/{id}.webp', quality=74, alpha_quality=80, method=6); print(id, os.path.getsize(f'{D}/{id}.webp') // 1024, 'KB')
if __name__ == '__main__':
    if '--ink' not in sys.argv: main()
    for n, v in VIEWS['views'].items():
        compose(n, v); sprites(n, v)
        from PIL import Image
        D = os.path.join(ROOT, 'img/gate'); os.makedirs(D, exist_ok=True)
        for k in ('city', 'ink', 'truck-city', 'truck-ink'):
            i = Image.open(f'{OUT}/{n}-{k}.png')
            for suffix, f in (('', 1), ('-s', .625)): i.resize((round(i.width * f), round(i.height * f)), Image.LANCZOS).save(f'{D}/{k}{suffix}.webp', quality=80, alpha_quality=90, method=6)

    places()
