// Loads the baked city and draws it: materials, light, sea, sky and everything that moves by itself.
import * as T from 'three';
import { gunzipSync } from 'fflate';

export const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = (dt, k) => 1 - Math.exp(-dt * k);
const M4 = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), S = new T.Vector3(), E = new T.Euler(), K = new T.Color();

export async function load(url, onProgress) {
  const r = await fetch(url); if (!r.ok) throw Error(`city.bin: ${r.status}`);
  const size = +r.headers.get('content-length') || 2.4e6, parts = []; let got = 0; const rd = r.body.getReader();
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onProgress(Math.min(1, got / size)); }
  let raw; const packed = new Blob(parts);
  if (self.DecompressionStream) raw = await new Response(packed.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  else { const u = gunzipSync(new Uint8Array(await packed.arrayBuffer())); raw = u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength); }
  const dv = new DataView(raw), n = dv.getUint32(0, true), base = dv.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 8, n)));
  const take = (A, [o, l]) => new A(raw, base + o, l), undo = (A, B, [o, l]) => { const s = new A(raw, base + o, l), out = new B(l); let v = 0; for (let i = 0; i < l; i++) out[i] = v += s[i]; return out; };
  const geo = {}, info = {};
  for (const m of head.meshes) {
    const g = new T.BufferGeometry(); info[m.name] = m;
    if (m.name === 'land') {
      const s = take(Int16Array, m.p), p = new Float32Array(m.v * 3); for (let i = 0; i < m.v; i++) { p[i * 3] = head.grid.x0 + s[i * 3]; p[i * 3 + 1] = s[i * 3 + 2] / 512; p[i * 3 + 2] = head.grid.z0 + s[i * 3 + 1]; } g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(take(Int8Array, m.n), 4, true)); g.setIndex(new T.BufferAttribute(undo(Int16Array, Uint16Array, m.i), 1));
    } else {
      const s = take(Int16Array, m.p), p = new Float32Array(m.v * 3); for (let i = 0; i < m.v; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = s[i * 4 + k] / m.q + m.o[k];
      g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(take(Int8Array, m.n), 4, true)); g.setAttribute('tint', new T.BufferAttribute(take(Uint8Array, m.c), 4, true)); g.setAttribute('surf', new T.BufferAttribute(take(Uint8Array, m.s), 4, true)); g.setIndex(new T.BufferAttribute(m.b ? undo(Int32Array, Uint32Array, m.i) : undo(Int16Array, Uint16Array, m.i), 1));
    } geo[m.name] = g;
  }
  const H = Float32Array.from(take(Int16Array, head.heights), (v) => v / 512), G = head.grid;
  const land = (x, z) => { const u = clamp(x - G.x0, 0, G.n - 1.001), v = clamp(z - G.z0, 0, G.n - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * G.n + i, h00 = H[o], h10 = H[o + 1], h01 = H[o + G.n], h11 = H[o + G.n + 1]; return a + b < 1 ? h00 + (h10 - h00) * a + (h01 - h00) * b : h11 + (h01 - h11) * (1 - a) + (h10 - h11) * (1 - b); };
  const B = head.bridge, onBridge = (x, z) => z < B.z0 + 1.4 && z > B.z1 - 1.4 && Math.abs(x - B.x) < B.w + .6;
  const ground = (x, z) => { if (!onBridge(x, z)) return land(x, z); const t = clamp((z - B.z0) / (B.z1 - B.z0), 0, 1); return Math.max(land(x, z), lerp(4.25, 4.95, t) + Math.sin(t * Math.PI) * 1.15 + .02); };
  return { head, geo, info, land, ground, onBridge, sdf: take(Uint8Array, head.sdf).slice(), trees: () => ['tree', 'palm', 'cypress', 'pine', 'blossom'].flatMap((k) => { if (!head.inst[k]) return []; const [o, l, n] = head.inst[k], a = take(Int16Array, [o, l]); return [...Array(n)].map((_, i) => [a[i * 5] / 200, a[i * 5 + 2] / 200]); }), inst: (k) => { const [o, l, n] = head.inst[k]; return [take(Int16Array, [o, l]), n]; } };
}

// The look of each place: s = sun, g = light bounced from the ground, f = haze, t = top of the sky, n = how dark it is, w = water
const mood = (s, si, k, g, hi, f, t, n, deep, shal, near, far) => ({ s: K.set(s).clone(), si, k: K.set(k).clone(), g: K.set(g).clone(), hi, f: K.set(f).clone(), t: K.set(t).clone(), n, deep: K.set(deep).clone(), shal: K.set(shal).clone(), near, far });
export const MOODS = {
  day: mood('#ffd096', 4.1, '#a9d8f2', '#dcae78', 1.15, '#fbdcb0', '#2f93b8', .12, '#0b8296', '#58d6c6', 150, 520),
  uptime: mood('#ffd9ac', 3.9, '#a6dcf6', '#cfae80', 1.2, '#f0dcc0', '#62b4da', .2, '#0b7e94', '#58d6c6', 140, 480),
  safeops: mood('#ffe9bd', 4.1, '#bfe4f0', '#dcc08c', 1.2, '#f6e6c4', '#7fcbe2', .08, '#0b8296', '#5fd8c8', 150, 500),
  skycast: mood('#dfeaf2', 1.9, '#c6dae6', '#93a39c', 1.75, '#b4c9d4', '#8aa9bd', .34, '#2f6f86', '#7fb9bd', 46, 190),
  budgify: mood('#ffbb78', 3.5, '#ffd9c0', '#d99c66', 1.15, '#ffc893', '#e59a78', .5, '#1c7484', '#7fcdb5', 60, 215),
  pixel: mood('#b9a6ff', 1.9, '#7d7fc4', '#7a4a6a', 1.25, '#5a4b86', '#221f4e', 1, '#1b2c5c', '#2f86a6', 46, 180),
};
// The same island through the day. 'golden' is the look the districts were tuned for, so each district shifts these by its own difference from it.
export const DAY = {
  dawn: mood('#ffb993', 2.7, '#aebbe8', '#b98f88', 1.35, '#f3c4ab', '#5f80bd', .42, '#2b718f', '#7cc4c6', 130, 440),
  morning: mood('#ffeccb', 3.9, '#b4dcf7', '#cdb88a', 1.2, '#e6ebe0', '#3a9ccf', .06, '#0c86a0', '#66dccb', 170, 560),
  afternoon: mood('#fff0d2', 4.3, '#b0dcf8', '#d2bb86', 1.2, '#e2ece4', '#2a8fcb', .04, '#0a86a2', '#5fdccc', 180, 600),
  golden: MOODS.day,
  sunset: mood('#ff9258', 3.4, '#b9a3da', '#ab6f60', 1.2, '#ffa87c', '#5d529e', .55, '#2a5580', '#86a9b8', 120, 420),
  night: mood('#b4c6ff', 1.75, '#6a82cf', '#46527c', 1.5, '#2a3b66', '#0c1738', 1, '#0e2d52', '#2c859d', 95, 360),
};
const GREY = new T.Color('#c3ccd0'), GREYTOP = new T.Color('#8798a3');
const U = { wet: { value: 0 }, lamp: { value: new T.Vector4(0, 999, 0, 1) }, snow: { value: 0 }, cloud: { value: 0 }, time: { value: 0 }, night: { value: 0 }, car: { value: new T.Vector3() }, hole: { value: 0 }, wind: { value: 1 }, res: { value: new T.Vector2(1, 1) } };

function surface(o = {}) {
  const m = new T.MeshStandardMaterial({ roughness: 1, metalness: 1, side: o.double ? T.DoubleSide : T.FrontSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime: U.time, uNight: U.night, uCar: U.car, uHole: U.hole, uWind: U.wind, uRes: U.res, uSnow: U.snow, uWet: U.wet });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 tint; attribute vec4 surf; varying vec4 vTint; varying vec4 vSurf; varying float vUp; uniform float uTime, uWind;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vTint = tint; vSurf = surf; { vec3 wn = normal;
        #ifdef USE_INSTANCING
          wn = mat3(instanceMatrix) * wn;
        #endif
        vUp = normalize(mat3(modelMatrix) * wn).y; }
      if (surf.w > .3 && surf.w < .7) { vec3 o = vec3(0.);
        #ifdef USE_INSTANCING
          o = instanceMatrix[3].xyz;
        #endif
        float k = max(0., position.y) ; transformed.x += sin(uTime * 1.5 + o.x * .35 + o.z * .2 + position.y * .6) * .022 * k * uWind; transformed.z += cos(uTime * 1.2 + o.z * .4 + position.x) * .016 * k * uWind; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vTint; varying vec4 vSurf; varying float vUp; uniform float uNight, uHole, uSnow, uWet; uniform vec3 uCar; uniform vec2 uRes; vec3 glowC;
      float bayer(vec2 p) { p = floor(mod(p, 4.)); float a = mod(p.x, 2.) * 2. + mod(p.x + p.y, 2.) ; vec2 q = floor(p / 2.); return (a * 4. + mod(q.x, 2.) * 2. + mod(q.x + q.y, 2.) + .5) / 16.; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      ${o.cut === false ? '' : `{ float d = length((gl_FragCoord.xy / uRes - uCar.xy) * vec2(uRes.x / uRes.y, 1.)); if (vViewPosition.z < uCar.z - 2.2 && d < .15 && smoothstep(.15, .085, d) * uHole > bayer(gl_FragCoord.xy)) discard; }`}
      diffuseColor.rgb *= vTint.rgb * vTint.rgb; glowC = diffuseColor.rgb; float occ = vTint.a;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.82, .87, .93), smoothstep(.42, .8, vUp) * uSnow * .86 * (1. - step(.02, vSurf.x))); diffuseColor.rgb *= mix(vec3(.46, .38, .42), vec3(1.), occ);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(vSurf.y, vSurf.y * .62, uWet);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.z;')
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += glowC * vSurf.x * 1.35 * mix(1. + uNight * .9, uNight * 2.1, step(.85, vSurf.w));`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      reflectedLight.indirectDiffuse *= occ; reflectedLight.indirectSpecular *= occ;`);
  };
  m.customProgramCacheKey = () => 'surface' + (o.cut === false ? 1 : 0); return m;
}

export function build(renderer, city, textures, q) {
  const { head, geo } = city, scene = new T.Scene(), live = { tick: [], wx: { cloud: 0, rain: 0, snow: 0, fog: 0, wind: .12, storm: 0 }, local: 1, focus: { x: 0, z: 0, y: 2 }, share: 1 }, still = q.still;
  scene.fog = new T.Fog('#f5dcbd', 70, 235);
  const sun = new T.DirectionalLight('#ffdcae', 3.5), sky = new T.HemisphereLight('#bfe3f5', '#d9b98c', 1.25), spot = new T.PointLight('#5ff2ff', 0, 46, 1.6); scene.add(sun, sun.target, sky, spot);
  sun.castShadow = true; sun.shadow.mapSize.set(q.shadow, q.shadow); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06; sun.shadow.radius = 3.2; Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 10, far: 190 });
  const SUN = new T.Vector3(-.60, .60, .52).normalize();

  // Soft reflections from a simple painted sky
  { const env = new T.Scene(), g = new T.SphereGeometry(40, 24, 12), c = []; for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / 40, x = g.attributes.position.getX(i) / 40; K.set(y > 0 ? '#ffe9cf' : '#b59a78').lerp(new T.Color(y > 0 ? '#8ccbe6' : '#6f6a5c'), Math.min(1, Math.abs(y) * 1.5)); if (x < -.35 && y > .15) K.multiplyScalar(2.2); c.push(K.r, K.g, K.b); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); env.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide }))); const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, .03).texture; scene.environmentIntensity = .42; pm.dispose(); }

  // Land: painted colour, with roads and paving drawn from distances so their edges stay crisp
  const sd = new T.DataTexture(city.sdf, head.sn, head.sn, T.RGBAFormat); sd.magFilter = sd.minFilter = T.LinearFilter; sd.needsUpdate = true;
  const tx = head.tex, map = textures.ground; map.colorSpace = T.SRGBColorSpace; map.flipY = false; map.anisotropy = 4; map.needsUpdate = true;
  const landM = new T.MeshStandardMaterial({ roughness: .96, metalness: 0 });
  landM.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uMap: { value: map }, uSd: { value: sd }, uTex: { value: new T.Vector3(tx.x0, tx.z0, tx.size) }, uNight: U.night, uWet: U.wet, uSnow: U.snow, uCloud: U.cloud, uTime: U.time, uWind: U.wind, uLamp: U.lamp });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; uniform sampler2D uMap, uSd; uniform vec3 uTex; uniform float uNight, uWet, uSnow, uCloud, uTime, uWind; uniform vec4 uLamp; float wetK;
      float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `
      vec2 uv = (vW.xz - uTex.xy) / uTex.z; vec3 base = texture2D(uMap, uv).rgb; vec4 sd = texture2D(uSd, uv); float rd = (sd.r * 255. - 128.) / 32., pd = (sd.g * 255. - 128.) / 32.; float w = max(.03, fwidth(rd)), w2 = max(.03, fwidth(pd));
      float shade = clamp(dot(base, vec3(.333)) * 3.1, .34, 1.); // the painted ground carries the soft shadows
      float grain = vn(vW.xz * 3.) * .6 + vn(vW.xz * 11.) * .4; base *= .93 + grain * .14;
      bool north = vW.z < -46.;
      vec3 road = (north ? vec3(.135, .125, .2) : vec3(.158, .163, .170)) * (.86 + grain * .28); road = mix(road, road * 1.35, smoothstep(.5, 0., abs(rd + 1.35)) * .35);
      base = mix(base, road * shade, smoothstep(w, -w, rd));
      vec2 g = vW.xz; float row = floor(g.y / 1.1); vec2 cell = vec2(g.x / 1.7 + mod(row, 2.) * .5, g.y / 1.1), ce = abs(fract(cell) - .5); float gap = smoothstep(.455, .49, max(ce.x * 1.02, ce.y * .965)); float tone = h21(floor(cell) + 3.);
      vec3 slab = north ? mix(vec3(.12, .115, .19), vec3(.2, .19, .29), tone) : mix(vec3(.60, .51, .39), vec3(.74, .65, .5), tone); slab *= .92 + grain * .16; slab *= 1. - gap * .32;
      float inside = smoothstep(w2, -w2, pd), edge = smoothstep(w2, -w2, abs(pd + .22) - .2); slab = mix(slab, north ? vec3(.27, .26, .4) : vec3(.86, .78, .64), edge);
      float onroad = smoothstep(w, -w, rd) * smoothstep(-1.2, -.6, pd);
      base = mix(base, slab * mix(.55, 1., smoothstep(.34, .85, shade)) , inside * (1. - onroad));
      base = mix(base, base * vec3(.62, .56, .5), smoothstep(.55, .05, vW.y));
      float paved = max(smoothstep(w, -w, rd), inside), puddle = smoothstep(.56, .7, vn(vW.xz * .55) * .7 + grain * .3);
      base *= 1. - uCloud * .30 * smoothstep(.42, .72, vn(vW.xz * .05 + vec2(uTime * (.06 + uWind * .05), uTime * .03)) * .7 + vn(vW.xz * .13 + uTime * .05) * .3); // cloud shadows drifting over the land
      base = mix(base, vec3(.80, .86, .93) * mix(.55, 1., shade), uSnow * mix(.92, .5 + grain * .25, paved) * smoothstep(.3, .7, vW.y));
      wetK = uWet * mix(.5, .75 + puddle * .25, paved); base *= 1. - wetK * .42;
      vec2 hd = vW.xz - uLamp.xy; float ahead = dot(hd, uLamp.zw), side = abs(dot(hd, vec2(uLamp.w, -uLamp.z))); // headlights on the ground
      base += (base + .02) * vec3(3.1, 2.5, 1.7) * smoothstep(.3, .75, uNight) * smoothstep(1.8, 4.5, ahead) * smoothstep(19., 6., ahead) * smoothstep(1.5 + ahead * .3, ahead * .06, side);
      diffuseColor.rgb = base;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, mix(.5, .16, smoothstep(.75, 1., wetK)), wetK);');
  };
  const land = new T.Mesh(geo.land, landM); land.receiveShadow = true; land.castShadow = true; scene.add(land);

  // Sea
  const seaU = { uTime: U.time, uSd: { value: sd }, uTex: { value: new T.Vector3(tx.x0, tx.z0, tx.size) }, uDeep: { value: new T.Color() }, uShal: { value: new T.Color() }, uFog: { value: new T.Color() }, uSun: { value: new T.Color() }, uDir: { value: SUN }, uFogR: { value: new T.Vector2() }, uNight: U.night };
  const sea = new T.Mesh(new T.PlaneGeometry(2600, 2600, 1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: seaU, vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `
    varying vec3 vW; uniform float uTime, uNight; uniform sampler2D uSd; uniform vec3 uTex, uDeep, uShal, uFog, uSun, uDir; uniform vec2 uFogR;
    float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main() {
      vec2 uv = (vW.xz - uTex.xy) / uTex.z, e = abs(uv - .5); float edge = smoothstep(.5, .46, max(e.x, e.y)); float bed = texture2D(uSd, clamp(uv, .002, .998)).b * 255. / 52. - 3.4; float depth = mix(3.4, -bed, edge);
      float t = uTime; vec2 p = vW.xz; float a = n(p * .22 + vec2(t * .16, t * .1)), b = n(p * .5 - vec2(t * .2, -t * .13)), c = n(p * 1.3 + vec2(-t * .3, t * .22)); float wave = a * .55 + b * .3 + c * .15;
      vec3 col = mix(uShal, uDeep, smoothstep(.1, 3., depth + (wave - .5) * .9)); col *= .86 + wave * .3;
      float lines = smoothstep(.035, .0, abs(fract(wave * 3.2) - .5) - .012) * smoothstep(3.2, .9, depth); col += uShal * lines * .22;
      float surf = depth + (b - .5) * .42 + sin(t * .9 + a * 7.) * .09; float foam = smoothstep(.34, .16, surf) + smoothstep(.06, 0., abs(surf - .62)) * .55 + smoothstep(.045, 0., abs(surf - .98)) * .3 * step(.45, c);
      col = mix(col, mix(vec3(1., .98, .93), vec3(.45, .62, .9), uNight * .7), clamp(foam, 0., 1.) * .85);
      vec3 vd = normalize(cameraPosition - vW), nr = normalize(vec3((n(p * .9 + t * .4) - .5) * .5, 1., (n(p * .9 + 9. - t * .35) - .5) * .5)); float sp = pow(max(dot(nr, normalize(vd + uDir)), 0.), 190.); col += uSun * sp * 1.1 * smoothstep(.5, .9, c + b * .4);
      float fr = pow(1. - max(vd.y, 0.), 3.); col = mix(col, uFog, fr * .35);
      col = mix(col, uFog, smoothstep(uFogR.x, uFogR.y, length(cameraPosition - vW)));
      gl_FragColor = vec4(col, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); sea.position.y = 0; scene.add(sea);

  const skyU = { uTop: { value: new T.Color() }, uFog: { value: new T.Color() }, uSun: { value: new T.Color() }, uDir: { value: SUN }, uNight: U.night };
  const dome = new T.Mesh(new T.SphereGeometry(1100, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: skyU, vertexShader: 'varying vec3 vD; void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 vD; uniform vec3 uTop, uFog, uSun, uDir; uniform float uNight; float h(vec3 p) { return fract(sin(dot(p, vec3(12.9, 78.2, 37.7))) * 43758.5); } void main() { float y = max(0., vD.y); vec3 c = mix(uFog, uTop, smoothstep(0., .26, y)); c += uSun * pow(max(0., dot(normalize(vD), uDir)), 90.) * .25; c += step(.9975, h(floor(vD * 130.))) * uNight * smoothstep(.1, .5, y) * .7; gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); scene.add(dome);

  // Buildings
  const mat = surface(), matSolid = surface({ cut: false }), matLeaf = surface();
  for (const k in geo) if (k.startsWith('s_')) { const m = new T.Mesh(geo[k], k === 's_road' ? matSolid : mat); m.castShadow = k !== 's_road'; m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); }
  const one = (k, o = {}) => { const m = new T.Mesh(geo[k], o.mat || mat); m.castShadow = o.cast !== false; m.receiveShadow = true; scene.add(m); return m; };
  const many = (k, n, o = {}) => { const m = new T.InstancedMesh(geo[k], o.mat || mat, n); m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; m.frustumCulled = !!o.cull; scene.add(m); return m; };
  const put = (m, i, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => m.setMatrixAt(i, M4.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), typeof s === 'number' ? S.set(s, s, s) : S.set(...s)));

  // Plants, split into blocks so only nearby ones are drawn
  const blooms = ['#ffffff', '#ffd25e', '#ff8f7a', '#f7b7d0'];
  for (const k of Object.keys(head.inst)) { const [a, n] = city.inst(k), small = k === 'grass' || k === 'bloom'; if (small && q.low) continue; const cells = new Map(); for (let i = 0; i < n; i++) { const c = `${Math.floor(a[i * 5] / 200 / 40)},${Math.floor(a[i * 5 + 2] / 200 / 40)}`; cells.has(c) || cells.set(c, []); cells.get(c).push(i); } for (const list of cells.values()) { const m = many(k, list.length, { cull: true, cast: !small, mat: matLeaf }); list.forEach((i, j) => { const s = a[i * 5 + 4] / 1000; put(m, j, a[i * 5] / 200, a[i * 5 + 1] / 200 - .04, a[i * 5 + 2] / 200, a[i * 5 + 3] / 1000, s); if (k === 'bloom') m.setColorAt(j, K.set(blooms[i % 4])); else if (!small) { const u = (i * .618) % 1, v = (i * .381) % 1; m.setColorAt(j, k === 'blossom' ? K.setRGB(1, .86 + u * .2, .9 + v * .15) : K.setRGB(.74 + u * .62, .80 + v * .26, .72 + (1 - u) * .34)); } }); m.computeBoundingSphere(); m.boundingSphere.radius += 1; } }

  const marks = head.marks; live.marks = marks;
  // Moving parts
  const dish = one('dish'); dish.position.set(...marks.dish[0].slice(0, 3)); live.tick.push((t) => { dish.rotation.y = t * .55; });
  const rotors = marks.turbine.map((m, i) => { const r = one('rotor'); r.position.set(m[0] + Math.sin(m[3] + .2) * .5, m[1] + 8.86, m[2] + Math.cos(m[3] + .2) * .5); r.rotation.order = 'YXZ'; r.rotation.y = m[3] + .2; live.tick.push((t) => { r.rotation.z = t * (1.5 + i * .25) + i; }); return r; });
  const sock = one('sock'); sock.position.set(...marks.sock[0].slice(0, 3)); live.tick.push((t) => { const w = live.wx.wind; sock.rotation.set(0, .5 + Math.sin(t * .6) * .35 * (1 - w * .7), -.75 + w * .78 + Math.sin(t * (2 + w * 5)) * (.04 + w * .06)); });
  const cups = one('cups'); cups.position.set(marks.anemo[0][0], marks.anemo[0][1] + 3.45, marks.anemo[0][2]); let spin = 0; live.tick.push((t, dt) => { cups.rotation.y = spin += dt * (1.5 + live.wx.wind * 16); });
  const bal = one('balloon'); const bm = marks.balloon[0]; live.tick.push((t) => { bal.position.set(bm[0] + Math.sin(t * .24) * .9, bm[1] + 9.6 + Math.sin(t * .5) * .7, bm[2] + Math.cos(t * .2) * .7); bal.rotation.set(Math.sin(t * .4) * .03, t * .05, Math.cos(t * .35) * .035); });
  const rope = new T.Line(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3)), new T.LineBasicMaterial({ color: '#6f4a33' })); rope.frustumCulled = false; scene.add(rope); live.tick.push(() => { const p = rope.geometry.attributes.position; p.setXYZ(0, bm[0], bm[1], bm[2]); p.setXYZ(1, bal.position.x, bal.position.y - 1.7, bal.position.z); p.needsUpdate = true; });
  const boats = [[-66, 46, 1.1, 2.2], [26, 58, .9, -.6], [78, -22, 1, 1.4]].map(([x, z, s, r], i) => { const m = one('boat'); m.scale.setScalar(s * 1.5); live.tick.push((t) => { const a = t * .03 + i; m.position.set(x + Math.sin(a) * 4, .12 + Math.sin(t * .9 + i) * .1, z + Math.cos(a) * 3); m.rotation.set(Math.sin(t * .7 + i) * .05, r + Math.sin(a) * .3, Math.sin(t * .9 + i * 2) * .06); }); return m; });
  const clouds = many('cloud', marks.cloud.length, { cast: true }); live.tick.push((t) => { marks.cloud.forEach((c, i) => put(clouds, i, c[0] + Math.sin(t * .11 + i * 2) * 1.9, c[1] + Math.sin(t * .3 + i) * .25, c[2] + Math.cos(t * .09 + i) * 1.4, i * 1.3, c[4])); clouds.instanceMatrix.needsUpdate = true; });
  const floats = many('float', marks.float.length); live.tick.push((t) => { marks.float.forEach((c, i) => put(floats, i, c[0], c[1] + Math.sin(t * .6 + i * 1.7) * .45, c[2], t * .12 + i, c[4])); floats.instanceMatrix.needsUpdate = true; });
  const arm = one('arm'); { const m = marks.barrier[0]; arm.position.set(m[0], m[1], m[2]); arm.rotation.order = 'YXZ'; arm.rotation.y = m[3]; } live.arm = arm;

  // Flags ripple in the vertex shader
  const flagU = { uTime: U.time }; marks.flag.forEach((m, i) => { const fm = new T.MeshStandardMaterial({ color: ['#22a06d', '#ff7a52', '#39c6da'][i % 3], side: T.DoubleSide, roughness: .8 }); fm.onBeforeCompile = (s) => { s.uniforms.uTime = U.time; s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nfloat k = position.x; transformed.z += sin(k * 3.6 - uTime * 4.5 + ${i}.) * .14 * k; transformed.y += sin(k * 2. - uTime * 3.) * .05 * k;`); }; const f = new T.Mesh(new T.PlaneGeometry(1.7, 1, 12, 3).translate(.87, 0, 0), fm); f.position.set(m[0], m[1], m[2]); f.rotation.y = -.45; f.castShadow = true; scene.add(f); });

  // Portal
  const pm = marks.portal[0], portal = new T.Mesh(new T.PlaneGeometry(5.2, 6.4), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uTime: U.time, uNight: U.night }, vertexShader: 'varying vec2 vU; void main() { vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 vU; uniform float uTime, uNight; float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main() { vec2 p = vU; float top = p.y > .0 ? length(vec2(p.x, p.y * .98)) : max(abs(p.x), -p.y * .995); float m = smoothstep(1., .9, top); float r = length(p * vec2(1., 1.15)), a = atan(p.y, p.x); float sw = n(vec2(a * 1.6 + r * 5. - uTime * .9, r * 5. - uTime * .8)) * .6 + n(vec2(a * 3.2 - r * 7. + uTime * .6, r * 9. + uTime * .4)) * .4; float core = smoothstep(.75, 0., r); vec3 c = mix(vec3(.02, .10, .32), vec3(.05, .62, .95), sw); c = mix(c, vec3(.75, 1., 1.), core * core * .62 + pow(sw, 5.) * 1.1); c += vec3(.2, .9, 1.) * smoothstep(.8, .98, top) * .9; gl_FragColor = vec4(c * 1.08, m);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); portal.position.set(pm[0], pm[1], pm[2]); portal.rotation.y = pm[3]; scene.add(portal);

  // Status wall: a heartbeat that flattens when the service goes down
  const wm = marks.wall[0], wallU = { uTime: U.time, uDown: { value: 0 }, uFails: { value: 0 } }; live.wall = wallU; const wall = new T.Mesh(new T.PlaneGeometry(6.9, 3.2), new T.ShaderMaterial({ uniforms: wallU, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 vU; uniform float uTime, uDown, uFails;
    float beat(float x) { float p = fract(x); return exp(-pow((p - .42) * 26., 2.)) * .9 - exp(-pow((p - .49) * 24., 2.)) * .45 + exp(-pow((p - .65) * 13., 2.)) * .2; }
    void main() { vec2 u = vU * vec2(6.9, 3.2); vec3 ok = vec3(.25, 1., .78), bad = vec3(1., .2, .12), c = vec3(.012, .06, .085); vec2 g = abs(fract(u * 2.) - .5); c += vec3(.02, .09, .11) * smoothstep(.47, .5, max(g.x, g.y)); float bx = step(.25, u.x) * step(u.x, 6.65); float head = fract(uTime * .16) * 6.9; float y = 1.95 + beat(u.x * .72) * .95 * (1. - uDown) + sin(u.x * 30. + uTime * 9.) * .02 * uDown; float d = abs(u.y - y); float age = mod(head - u.x + 6.9, 6.9) / 6.9; vec3 lc = mix(ok, bad, uDown); c += lc * (smoothstep(.06, .015, d) * 1.5 + smoothstep(.4, 0., d) * .16) * (1. - age * .75) * bx; c += lc * smoothstep(.12, 0., length(vec2(u.x - head, u.y - y))) * 2.;
      for (int i = 0; i < 24; i++) { float x = .42 + float(i) * .262; float f = step(23.5 - uFails, float(i)); vec2 q = abs(u - vec2(x, .55)) - vec2(.085, .24); c += mix(ok * .55, bad * 1.3, f) * step(max(q.x, q.y), 0.); } gl_FragColor = vec4(c * 1.25, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); wall.position.set(wm[0], wm[1], wm[2]); wall.rotation.y = wm[3]; wall.position.x += Math.sin(wm[3]) * .02; wall.position.z += Math.cos(wm[3]) * .02; scene.add(wall);

  // SkyCast's board: a radar that shows the sky the island is using, and says whether it's live
  if (marks.screen) { const sm = marks.screen[0], cn = document.createElement('canvas'); cn.width = 768; cn.height = 420; const g = cn.getContext('2d'), tex = new T.CanvasTexture(cn); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; const board = new T.Mesh(new T.PlaneGeometry(5.1, 2.79), new T.MeshBasicMaterial({ map: tex })); board.position.set(sm[0] + Math.sin(sm[3]) * .03, sm[1], sm[2] + Math.cos(sm[3]) * .03); board.rotation.y = sm[3]; scene.add(board);
    let st = { real: false, mode: 'default', title: 'SkyCast', temp: '', text: 'Not live data', clock: '', look: { cloud: 0, rain: 0, snow: 0, fog: 0, wind: 0 } }, n = 9; const blobs = [...Array(22)].map((_, i) => [(i * .618) % 1 * 6.283, .2 + (i * .381) % 1 * .72, 16 + (i * 7) % 30]);
    const paint = (t) => { const C = st.look, wet = Math.max(C.rain, C.snow); g.fillStyle = '#06222c'; g.fillRect(0, 0, 768, 420); const x = 196, y = 210, R = 162; g.strokeStyle = '#1d5565'; g.lineWidth = 3; for (const k of [1, .66, .33]) { g.beginPath(); g.arc(x, y, R * k, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(x - R, y); g.lineTo(x + R, y); g.moveTo(x, y - R); g.lineTo(x, y + R); g.stroke();
      g.save(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip(); blobs.forEach(([a, d, r], i) => { const on = i / blobs.length < Math.max(wet, C.cloud * .55, C.fog * .7); if (!on) return; g.globalAlpha = .75; g.fillStyle = C.snow > .2 ? '#dff3ff' : wet > .2 ? (i % 3 ? '#39c98f' : '#ffc53a') : '#6f97a3'; g.beginPath(); g.arc(x + Math.cos(a + t * .02) * d * R, y + Math.sin(a + t * .02) * d * R, r, 0, 7); g.fill(); }); g.globalAlpha = 1; const a = t * 1.3, sw = g.createConicGradient(a - 1.1, x, y); sw.addColorStop(0, '#4fd9bd00'); sw.addColorStop(.175, '#4fd9bdaa'); sw.addColorStop(.176, '#4fd9bd00'); g.fillStyle = sw; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.restore();
      g.fillStyle = st.real ? '#35e0a8' : '#ffc53a'; g.beginPath(); g.roundRect(396, 46, st.real ? 118 : 206, 50, 12); g.fill(); g.fillStyle = '#06222c'; g.font = '900 31px Figtree, sans-serif'; g.fillText(st.real ? 'Live' : st.mode === 'default' ? 'Default sky' : 'Simulated', 412, 82); g.fillStyle = '#fbf6ea'; let f = 56; do { g.font = `900 ${f}px Figtree, sans-serif`; f -= 3; } while (g.measureText(st.title).width > 340 && f > 24); g.fillText(st.title, 396, 170); g.font = '900 76px Figtree, sans-serif'; if (st.temp) g.fillText(st.temp, 396, 260); g.font = '700 34px Figtree, sans-serif'; g.fillStyle = '#a9ccd4'; g.fillText(st.text.slice(0, 22), 396, st.temp ? 312 : 226); g.fillText(st.clock, 396, st.temp ? 360 : 276); tex.needsUpdate = true; };
    live.screen = (s) => { st = s; n = 9; }; live.tick.push((t, dt) => { const far = Math.hypot(live.focus.x - sm[0], live.focus.z - sm[2]) > 58; if ((n += dt) < (far || still ? 6 : .14)) return; n = 0; paint(t); }); }

  // Lights that change colour: server LEDs, the three checks, the beacon, the four SafeOps steps, the gateway core
  const leds = many('led', marks.led.length, { cast: false, recv: false }), ledC = marks.led.map(() => Math.random()); marks.led.forEach((m, i) => put(leds, i, m[0], m[1], m[2], m[3])); leds.computeBoundingSphere(); leds.frustumCulled = true; const OK = new T.Color('#35e0a8'), WARM = new T.Color('#ffb53d'), BAD = new T.Color('#ff3b26'), DIM = new T.Color('#24404b');
  const spots = [...marks.check.map((m) => [m, .42]), [marks.beacon[0], .4], ...marks.step.map((m) => [m, .2]), [marks.core[0], .62]], orbs = many('orb', spots.length, { cast: false, recv: false }); spots.forEach(([m, s], i) => { put(orbs, i, m[0], m[1], m[2], 0, s); orbs.setColorAt(i, OK); }); orbs.material = mat.clone(); orbs.material.onBeforeCompile = mat.onBeforeCompile; orbs.material.customProgramCacheKey = mat.customProgramCacheKey; orbs.material.emissiveIntensity = 1;
  live.down = 0; live.fails = 0; let ledT = 0;
  live.tick.push((t, dt) => {
    for (let i = 0; i < 3; i++) orbs.setColorAt(i, K.copy(i < live.fails ? (live.fails === 3 ? BAD : WARM) : OK).multiplyScalar(i < live.fails && live.fails === 3 ? .75 + .4 * Math.sin(t * 8) : 1));
    orbs.setColorAt(3, K.copy(live.down ? BAD : OK).multiplyScalar(live.down ? .7 + .6 * Math.sin(t * 8) : .85 + .2 * Math.sin(t * 2))); const st = Math.floor(t * .8) % 5; for (let i = 0; i < 4; i++) orbs.setColorAt(4 + i, i < st || (st === 4) ? (i === 3 ? OK : WARM) : DIM); orbs.setColorAt(8, K.set('#8ffbe0').multiplyScalar(1 + .25 * Math.sin(t * 2.4))); orbs.instanceColor.needsUpdate = true;
    if ((ledT += dt) > .12) { ledT = 0; for (let i = 0; i < ledC.length; i++) { if (Math.random() < .12) ledC[i] = Math.random(); leds.setColorAt(i, live.down ? (ledC[i] < .75 ? BAD : DIM) : ledC[i] < .62 ? OK : ledC[i] < .8 ? DIM : WARM); } leds.instanceColor.needsUpdate = true; }
  }); if (still) { leds.setColorAt(0, OK); }
  const bt = marks.button[0], button = many('button', 1); put(button, 0, bt[0], bt[1], bt[2]); button.setColorAt(0, K.set('#ff3d2a')); live.button = { x: bt[0], z: bt[2], press(v) { put(button, 0, bt[0], bt[1] - v * .15, bt[2]); button.instanceMatrix.needsUpdate = true; } };

  // Requests travelling along the roads
  const roads = head.paths.map((f) => { const p = []; for (let i = 0; i < f.length; i += 3) p.push([f[i], f[i + 1], f[i + 2]]); const l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { p, l, len: l[l.length - 1] }; });
  const along = (r, d) => { let i = 1; while (i < r.l.length - 1 && r.l[i] < d) i++; const a = r.p[i - 1], b = r.p[i], t = clamp((d - r.l[i - 1]) / (r.l[i] - r.l[i - 1] || 1), 0, 1), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), dx / l, dz / l]; }; live.roads = roads; live.along = along;
  const N = 34, pack = many('packet', N, { cast: false }), pk = [...Array(N)].map((_, i) => { const r = roads[i % roads.length]; return { r, d: (i * 7.7) % r.len, v: 3.4 + (i % 5) * .45, s: i % 2 ? 1 : -1 }; }); pk.forEach((_, i) => pack.setColorAt(i, K.set(['#7ff5dc', '#ffcf6b', '#ff9478'][i % 3])));
  live.tick.push((t, dt) => { pk.forEach((k, i) => { k.d += k.v * dt * (live.down && k.r === roads[1] ? 0 : 1); if (k.d > k.r.len) k.d = 0; const d = k.s > 0 ? k.d : k.r.len - k.d, [x, z, dx, dz] = along(k.r, d), o = k.s * (2.35), px = x + dz * o, pz = z - dx * o, fade = Math.min(1, k.d / 2, (k.r.len - k.d) / 2); put(pack, i, px, city.ground(px, pz) + .035, pz, Math.atan2(dx, dz), [.42 * Math.max(.01, fade), .08, 2.1 * Math.max(.01, fade)]); }); pack.instanceMatrix.needsUpdate = true; });

  // Flames and sparks, rain, dust: one small particle system each
  const points = (n, o) => { const g = new T.BufferGeometry(), p = new Float32Array(n * 3), a = new Float32Array(n * 4); g.setAttribute('position', new T.BufferAttribute(p, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('look', new T.BufferAttribute(a, 4).setUsage(T.DynamicDrawUsage)); g.setAttribute('size', new T.BufferAttribute(new Float32Array(n), 1).setUsage(T.DynamicDrawUsage)); const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending, uniforms: { uH: live.uH }, vertexShader: 'attribute vec4 look; attribute float size; varying vec4 vL; uniform float uH; void main() { vL = look; vec4 v = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; gl_PointSize = size * uH / -v.z; }', fragmentShader: `varying vec4 vL; void main() { float d = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., ${o.soft ? '.0' : '.55'}, d) * vL.a; if (a < .01) discard; gl_FragColor = vec4(vL.rgb, a);
    #include <colorspace_fragment>
    }` })); m.frustumCulled = false; scene.add(m); return { m, p, a, s: g.attributes.size.array, up() { for (const k of ['position', 'look', 'size']) g.attributes[k].needsUpdate = true; } }; };
  live.uH = { value: 800 };
  const fire = points(marks.flame.length * 9 + 60, { add: 1, soft: 1 }), NF = marks.flame.length * 9;
  live.tick.push((t) => { for (let i = 0; i < NF; i++) { const m = marks.flame[i / 9 | 0], k = (t * (1.1 + (i % 4) * .18) + i * .37) % 1; fire.p.set([m[0] + Math.sin(t * 5 + i * 2.1) * .1 * (1 - k), m[1] + k * 1.05, m[2] + Math.cos(t * 4.3 + i) * .1 * (1 - k)], i * 3); fire.a.set([1, .55 - k * .35, .14, (1 - k) * .75], i * 4); fire.s[i] = (1 - k * .75) * 1.25; }
    for (let i = 0; i < 60; i++) { const k = (t * .13 + i * .618) % 1, a = i * 2.4; fire.p.set([pm[0] + Math.sin(a + t * .2) * (2 + (i % 7) * 1.6), pm[1] - 3.6 + k * 11, pm[2] + 3 + Math.cos(a * 1.3 + t * .15) * (1 + (i % 5) * 2)], (NF + i) * 3); fire.a.set(i % 3 ? [.3, .95, 1, Math.sin(k * Math.PI) * .9] : [1, .7, .3, Math.sin(k * Math.PI) * .8], (NF + i) * 4); fire.s[NF + i] = .2 + (i % 3) * .07; } fire.up(); fire.m.visible = live.mix.pixel > .02; });
  const pools = [...marks.flame.map((m) => [m, 6.4, '#ff8a3a']), ...(marks.lamp || []).map((m) => [m, 4.2, '#ffc27a'])], pool = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, blending: T.AdditiveBlending, uniforms: { uNight: U.night, uTime: U.time }, vertexShader: 'varying vec2 vU; varying vec3 vC; void main() { vU = uv * 2. - 1.; vC = instanceColor; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vU; varying vec3 vC; uniform float uNight, uTime; void main() { float d = max(0., 1. - length(vU)); gl_FragColor = vec4(vC * d * d * (.55 + .06 * sin(uTime * 9.)) * smoothstep(.15, .9, uNight), 1.); }' }), pools.length); pools.forEach(([m, r, c], i) => { pool.setMatrixAt(i, M4.compose(V.set(m[0], city.land(m[0], m[2]) + .09, m[2]), Q.identity(), S.set(r * 2, 1, r * 2))); pool.setColorAt(i, K.set(c)); }); pool.frustumCulled = false; scene.add(pool);
  const RN = q.low ? 380 : 900, rp = new Float32Array(RN * 6), rainG = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(rp, 3).setUsage(T.DynamicDrawUsage)), rainM = new T.LineBasicMaterial({ color: '#dff1fb', transparent: true, opacity: 0, depthWrite: false }), rain = new T.LineSegments(rainG, rainM); rain.frustumCulled = false; scene.add(rain); const sc = head.places.skycast, rs = [...Array(RN)].map((_, i) => [Math.random(), Math.random(), Math.random(), 13 + Math.random() * 5]);
  
  live.tick.push((t) => { // the default sky keeps a shower over SkyCast only; real or chosen rain falls wherever you are
    const wide = live.wx.rain > .03, k = wide ? live.wx.rain : live.mix.skycast * live.local * .6; rainM.opacity = Math.min(.85, .34 + k * .55) * Math.min(1, k * 8); rain.visible = k > .02; if (!rain.visible) return; const c = wide ? live.focus : { x: sc.x, z: sc.z, y: sc.h }, R = wide ? 30 : 17, n = Math.floor(RN * live.share * (wide ? .35 + k * .65 : .45)), lean = .1 + live.wx.wind * .3; rainG.setDrawRange(0, n * 2);
    for (let i = 0; i < n; i++) { const r = rs[i], y = 15.5 - ((t * r[3] * 1.25 + r[1] * 17) % 16.5), a = r[0] * 6.283, d = Math.sqrt(r[2]) * R, x = c.x + Math.cos(a) * d + y * lean, z = c.z + Math.sin(a) * d; rp.set([x, c.y + y, z, x + lean * .95, c.y + y + 1.1, z], i * 6); } rainG.attributes.position.needsUpdate = true; });
  const SN = q.low ? 260 : 620, flakes = points(SN, { soft: 1 }), fs = [...Array(SN)].map(() => [Math.random(), Math.random(), Math.random(), 1.1 + Math.random() * 1.1]);
  live.tick.push((t) => { flakes.m.visible = live.wx.snow > .03; if (!flakes.m.visible) return; const n = SN * live.share * live.wx.snow, w = live.wx.wind; for (let i = 0; i < SN; i++) { if (i > n) { flakes.s[i] = 0; continue; } const r = fs[i], y = 14 - ((t * r[3] + r[1] * 15) % 15), a = r[0] * 6.283, d = Math.sqrt(r[2]) * 30; flakes.p.set([live.focus.x + Math.cos(a) * d + Math.sin(t * .7 + i) * .6 + y * w * .8, live.focus.y + y, live.focus.z + Math.sin(a) * d + Math.cos(t * .6 + i * 2) * .5], i * 3); flakes.a.set([1, 1, 1, .85], i * 4); flakes.s[i] = .17 + (i % 4) * .05; } flakes.up(); });
  const dust = points(90, { soft: 1 }), dl = [...Array(90)].map(() => ({ t: 1 })); let di = 0; live.puff = (x, y, z, c, s = 1, up = .6) => { const d = dl[di++ % 90]; Object.assign(d, { t: 0, x, y, z, vx: (Math.random() - .5) * 1.2, vy: up * (.6 + Math.random() * .7), vz: (Math.random() - .5) * 1.2, c, s }); };
  live.tick.push((t, dt) => { dl.forEach((d, i) => { if (d.t >= 1) { dust.s[i] = 0; return; } d.t += dt * 1.25; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; dust.p.set([d.x, d.y, d.z], i * 3); dust.a.set([...d.c, (1 - d.t) * .42], i * 4); dust.s[i] = (.5 + d.t * 1.9) * d.s; }); dust.up(); });
  // Ring that marks where to stop
  const ringU = { uTime: U.time, uC: { value: new T.Color() }, uOn: { value: 0 } }; live.ring = ringU; const rings = []; for (const [id, p] of Object.entries(head.places)) if (p.yaw !== undefined) { const c = Math.cos(p.yaw), s = Math.sin(p.yaw), [lx, lz] = head.stops[id]; p.stop = [p.x + lx * c + lz * s, p.z - lx * s + lz * c]; const m = new T.Mesh(new T.RingGeometry(2.5, 3.1, 48).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, uniforms: { uTime: U.time, uOn: { value: 0 }, uC: { value: new T.Color({ uptime: '#7ff5dc', safeops: '#ffd04a', skycast: '#bfeaff', budgify: '#fff0c9', pixel: '#5ff2ff' }[id]) } }, vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 vP; uniform float uTime, uOn; uniform vec3 uC; void main() { float a = atan(vP.z, vP.x) / 6.28318 * 18. + uTime * .35; float d = smoothstep(.5, .46, abs(fract(a) - .5) * 1.45); gl_FragColor = vec4(uC, d * (.62 + .38 * uOn)); \n#include <colorspace_fragment>\n }' })); m.position.set(p.stop[0], city.land(...p.stop) + .06, p.stop[1]); scene.add(m); rings.push(m); p.ring = m.material.uniforms; }

  // Blend the weather and light by how close the truck is to each place
  live.mix = { day: 1, uptime: 0, safeops: 0, skycast: 0, budgify: 0, pixel: 0 }; const now = mood('#fff', 1, '#fff', '#fff', 1, '#fff', '#fff', 0, '#fff', '#fff', 1, 2), base = mood('#fff', 1, '#fff', '#fff', 1, '#fff', '#fff', 0, '#fff', '#fff', 1, 2);
  // live.day is set by the clock: two looks and how far between them. live.want is the weather to drift towards.
  live.day = { a: 'golden', b: 'golden', t: 0, sun: .88 }; live.want = live.wx; let flash = 0, nextFlash = 5, first = true; const sunTo = new T.Vector3();
  live.night = () => now.n;
  live.light = (x, z, dt, hard) => {
    let sum = 0; const w = {}; for (const id of Object.keys(MOODS)) if (id !== 'day') { const p = head.places[id], R0 = id === 'pixel' ? 15 : 13, R1 = id === 'pixel' ? 38 : 33; const d = Math.hypot(x - p.x, z - p.z), k = clamp((R1 - d) / (R1 - R0), 0, 1); w[id] = k * k * (3 - 2 * k); sum += w[id]; } w.day = Math.max(0, 1 - sum); const n = Math.max(1, sum); for (const id in w) live.mix[id] = hard ? w[id] / n : lerp(live.mix[id], w[id] / n, ease(dt, 1.8));
    const D = live.day, A = DAY[D.a], B = DAY[D.b], G = MOODS.day, hardDay = hard || first, kd = hardDay ? 1 : ease(dt, 1.3), wx = live.wx; first = false; for (const q of Object.keys(wx)) if (wx !== live.want) wx[q] = hardDay ? live.want[q] : lerp(wx[q], live.want[q], ease(dt, 1.1));
    const own = (id) => id === 'skycast' ? live.local : 1; // with real or chosen weather SkyCast shares the island's sky
    for (const k of ['s', 'k', 'g', 'f', 't', 'deep', 'shal']) { K.copy(A[k]).lerp(B[k], D.t); let r = 0, g = 0, b = 0; for (const id in MOODS) { const c = MOODS[id][k], a = live.mix[id], o = own(id), q = (v, ref, m) => id === 'pixel' ? v * (1 - .12 * (1 - live.mix.pixel)) : lerp(m, m * clamp(v / Math.max(.02, ref), .45, 1.7), o); r += q(c.r, G[k].r, K.r) * a; g += q(c.g, G[k].g, K.g) * a; b += q(c.b, G[k].b, K.b) * a; } K.setRGB(r, g, b); base[k].lerp(K, hardDay ? 1 : ease(dt, 2.4)); now[k].copy(base[k]); }
    for (const k of ['si', 'hi', 'n', 'near', 'far']) { const m = lerp(A[k], B[k], D.t); let v = 0; for (const id in MOODS) { const c = MOODS[id][k], o = own(id); v += live.mix[id] * (id === 'pixel' ? c : k === 'n' ? lerp(m, Math.max(m, c), o) : lerp(m, m * clamp(c / G[k], .3, 1.6), o)); } base[k] = hardDay ? v : lerp(base[k], v, ease(dt, 2.4)); now[k] = base[k]; }
    // Weather on top: clouds take the sun down, rain and fog close the view in
    const veil = clamp(wx.cloud * .8 + wx.fog * .3, 0, 1), lum = Math.max(.12, (now.f.r + now.f.g + now.f.b) / 2.1); now.si *= (1 - veil * .7) * (1 - wx.rain * .45); now.hi *= (1 + veil * .3) * (1 - wx.rain * .4 * (1 - now.n * .6)); now.s.lerp(K.copy(GREY), veil * .6); now.f.lerp(K.copy(GREY).multiplyScalar(lum), veil * .85); now.t.lerp(K.copy(GREYTOP).multiplyScalar(lum), veil * .88); now.k.lerp(K.copy(GREY).multiplyScalar(Math.max(.4, lum)), veil * .5 + wx.rain * .25); now.g.lerp(K.copy(GREYTOP), wx.rain * .5); now.deep.lerp(K.copy(GREYTOP).multiplyScalar(.28 * lum), veil * .5); now.n = Math.max(now.n, veil * .34, wx.storm * .5);
    const shut = clamp(wx.fog + wx.rain * .6 + wx.snow * .5, 0, 1); now.near = lerp(now.near, 10, shut); now.far = lerp(now.far, lerp(74, 60, wx.fog), shut);
    flash = Math.max(0, flash - dt * 3.2); if (wx.storm > .4 && !still && (nextFlash -= dt) < 0) { flash = 1; live.strike?.(); nextFlash = 6 + Math.random() * 7; } now.hi += flash * 1.1;
    U.wet.value = Math.max(wx.rain, live.mix.skycast * live.local * .55); U.snow.value = wx.snow; U.cloud.value = wx.cloud * (1 - now.n * .6); U.wind.value = .55 + wx.wind * 3.4;
    { const d = clamp(D.sun, 0, 1), up = D.a === 'night' && D.b === 'night', x = Math.PI * d; if (up) sunTo.set(-.42, .74, .5); else sunTo.set(Math.cos(x) * .95, .34 + Math.sin(x) * .62, .34 + Math.sin(x) * .22); SUN.lerp(sunTo.normalize(), kd).normalize(); }
    sun.color.copy(now.s); sun.intensity = now.si; sky.color.copy(now.k); sky.groundColor.copy(now.g); sky.intensity = now.hi; scene.fog.color.copy(now.f); scene.fog.near = now.near * live.reach; scene.fog.far = now.far * live.reach; U.night.value = now.n; seaU.uDeep.value.copy(now.deep); seaU.uShal.value.copy(now.shal); seaU.uFog.value.copy(now.f); seaU.uSun.value.copy(now.s); seaU.uFogR.value.set(scene.fog.near, scene.fog.far); skyU.uTop.value.copy(now.t); skyU.uFog.value.copy(now.f); skyU.uSun.value.copy(now.s); scene.environmentIntensity = .42 * (1 - now.n * .55) * (1 - wx.rain * .3);
    const pix = live.mix.pixel, bud = live.mix.budgify; if (pix > bud) { spot.color.set('#4fe3ff'); spot.position.set(pm[0] + Math.sin(pm[3]) * 2.6, pm[1] + .4, pm[2] + Math.cos(pm[3]) * 2.6); spot.intensity = pix * 190; } else { const b = head.places.budgify; spot.color.set('#ffb765'); spot.position.set(b.x, b.h + 5, b.z + 3); spot.intensity = bud * 70; }
  }; live.reach = 1;
  live.sun = (x, y, z) => { const k = 92 / q.shadow, r = new T.Vector3(x, y, z); r.x = Math.round(r.x / k / 4) * k * 4; r.z = Math.round(r.z / k / 4) * k * 4; sun.target.position.copy(r); sun.position.copy(r).addScaledVector(SUN, 95); dome.position.set(x, 0, z); };
  return { scene, live, sun, mat, matSolid, many, one, put, U, textures };
}
export { T, M4, Q, V, S, E, K };
