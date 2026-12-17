import { CRUISE_BETA } from './relativity.mjs';
import { createRide, ridePose, skyProjection } from './ride.js';
// Light Takes Time — real-time 3D scene (three.js). The page owns timing; this module only draws a given progress value.
const VERT = `
varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

const EARTH_FRAG = `
uniform sampler2D dayMap; uniform sampler2D nightMap; uniform float dayMix; uniform float nightMix; uniform vec3 sunDir;
varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main(){
  vec3 n = normalize(vN); vec3 v = normalize(cameraPosition - vW);
  float ndl = dot(n, sunDir);
  float day = smoothstep(-0.10, 0.25, ndl);
  vec3 base = mix(vec3(0.05, 0.11, 0.22), texture2D(dayMap, vUv).rgb, dayMix);
  vec3 col = base * (0.015 + 1.12 * max(ndl, 0.0) + 0.05 * day) * day;
  float night = 1.0 - smoothstep(-0.22, 0.05, ndl);
  col += texture2D(nightMap, vUv).rgb * nightMix * vec3(1.0, 0.78, 0.5) * 1.15 * night;
  float ocean = smoothstep(0.03, 0.14, base.b - base.r) * dayMix;
  vec3 h = normalize(sunDir + v);
  col += vec3(1.0, 0.9, 0.76) * pow(max(dot(n, h), 0.0), 70.0) * ocean * 0.5 * day;
  float fr = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.6);
  col += vec3(0.28, 0.52, 1.0) * fr * 0.8 * smoothstep(-0.25, 0.45, ndl);
  col += vec3(0.5, 0.2, 0.05) * exp(-49.0 * ndl * ndl) * 0.1;
  gl_FragColor = vec4(col, 1.0);
}`;

const CLOUD_FRAG = `
uniform sampler2D cloudMap; uniform float mixA; uniform vec3 sunDir;
varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main(){
  vec3 n = normalize(vN); float ndl = dot(n, sunDir);
  float day = smoothstep(-0.12, 0.3, ndl);
  float a = texture2D(cloudMap, vUv).r * mixA;
  vec3 c = vec3(0.95, 0.96, 1.0) * (0.02 + 1.05 * max(ndl, 0.0)) * day;
  gl_FragColor = vec4(c, a * (0.12 + 0.82 * day));
}`;

const ATMO_FRAG = `
uniform vec3 sunDir; uniform vec3 color; uniform float strength; uniform float edge;
varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main(){
  vec3 n = normalize(vN); vec3 v = normalize(cameraPosition - vW);
  float k = smoothstep(0.0, edge, -dot(n, v));
  float lit = smoothstep(-0.35, 0.55, dot(n, sunDir));
  gl_FragColor = vec4(color * pow(k, 1.8) * lit * strength, 1.0);
}`;

const PLANET_FRAG = `
uniform sampler2D map; uniform float mapMix; uniform vec3 baseColor; uniform vec3 sunDir; uniform vec3 rimColor; uniform float rimAmt; uniform float soft; uniform float limb;
varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main(){
  vec3 n = normalize(vN); vec3 v = normalize(cameraPosition - vW);
  vec3 c = mix(baseColor, texture2D(map, vUv).rgb, mapMix);
  float ndl = dot(n, sunDir); float lit = smoothstep(-soft, soft * 1.6, ndl);
  vec3 col = c * (0.01 + lit * (0.06 + 1.08 * max(ndl, 0.0)));
  float mu = clamp(dot(n, v), 0.0, 1.0);
  col *= mix(1.0, 0.55 + 0.45 * mu, limb);
  col += rimColor * pow(1.0 - mu, 2.5) * rimAmt * lit;
  gl_FragColor = vec4(col, 1.0);
}`;

const SUN_FRAG = `
uniform sampler2D map; uniform float mapMix; uniform float time;
varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main(){
  vec3 n = normalize(vN); vec3 v = normalize(cameraPosition - vW);
  vec2 uv = vUv;
  vec2 o = vec2(sin(uv.y * 38.0 + time * 0.16), cos(uv.x * 54.0 + time * 0.13)) * 0.0016;
  vec3 t1 = texture2D(map, uv + o + vec2(time * 0.0016, 0.0)).rgb;
  vec3 t2 = texture2D(map, uv * vec2(1.0, 1.0) - o + vec2(-time * 0.0011, 0.002)).rgb;
  vec3 t3 = texture2D(map, uv * 3.0 + o * 2.0 + vec2(time * 0.003, 0.0)).rgb;
  float g = mix(0.55, dot(mix(t1, t2, 0.5), vec3(0.33, 0.55, 0.12)) * 0.7 + dot(t3, vec3(0.33, 0.55, 0.12)) * 0.3, mapMix);
  float mu = clamp(dot(n, v), 0.0, 1.0);
  vec3 deep = vec3(0.62, 0.18, 0.03), warm = vec3(0.98, 0.56, 0.2), hot = vec3(1.0, 0.88, 0.68);
  vec3 col = mix(deep, warm, smoothstep(0.2, 0.6, g));
  col = mix(col, hot, smoothstep(0.5, 0.9, g) * 0.6);
  col *= 0.52 + 0.66 * pow(mu, 0.5);
  col += hot * pow(mu, 5.0) * 0.16;
  gl_FragColor = vec4(col, 1.0);
}`;

const CORONA_VERT = `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const CORONA_FRAG = `
uniform float time; uniform float intensity; uniform vec3 center; uniform float radius; uniform vec3 camRight; uniform vec3 camUp; uniform float outer; varying vec3 vW;
void main(){
  vec3 dir = normalize(vW - cameraPosition); vec3 oc = center - cameraPosition;
  float t = max(dot(oc, dir), 0.0);
  vec3 q = oc - dir * t; float b = length(q); float r = b / radius;
  float a = atan(dot(q, camUp), dot(q, camRight));
  float s = 0.72 + 0.28 * sin(a * 6.0 + sin(a * 2.0 + time * 0.04) * 2.5) * sin(a * 11.0 - time * 0.025 + 1.3);
  float x = max(r - 1.0, 0.0);
  float c1 = exp(-x * 3.4) * s;
  float c2 = exp(-x * 1.35);
  float inside = smoothstep(0.975, 1.0, r);
  float edge = 1.0 - smoothstep(1.0, outer, r); edge *= edge;
  vec3 col = vec3(1.0, 0.72, 0.42) * (c1 * 0.5 + c2 * 0.06) * inside * edge * intensity;
  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  col += (n - 0.5) * (1.5 / 255.0) * step(0.002, edge);
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}`;

const TRAIL_VERT = `attribute float t; varying float vT; void main(){ vT = t; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const TRAIL_FRAG = `uniform float opacity; varying float vT; void main(){ float a = pow(1.0 - vT, 2.2) * opacity; gl_FragColor = vec4(vec3(1.0, 0.86, 0.64) * a, 1.0); }`;

const BODY = {
  earth: { R: 1, k: 30, km0: 3e5 },
  moon: { R: 0.2727, k: 9, km0: 3e5 },
  mars: { R: 0.53, k: 22, km0: 3e5 },
  jupiter: { R: 8, k: 120, km0: 3e5 }
};
const RS = 40;
const OV = { sun: 3.2, earth: 1.1, mars: 0.9, jupiter: 2.4, moon: 0.2727 };
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const easeIO = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;

function radialTexture(THREE, stops, size) {
  const c = document.createElement('canvas'); c.width = c.height = size || 128;
  const g = c.getContext('2d'); const h = c.width / 2;
  const gr = g.createRadialGradient(h, h, 0, h, h, h);
  stops.forEach(([o, col]) => gr.addColorStop(o, col));
  g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}

export function createEngine(THREE, container, labelLayer, onUnavailable = () => {}) {
  const V3 = THREE.Vector3;
  let disposed = false;
  const aborter = new AbortController();
  const timers = new Set();
  const later = (fn, delay) => { const id = setTimeout(() => { timers.delete(id); if (!disposed) fn(); }, delay); timers.add(id); return id; };
  const phone = Math.min(window.innerWidth, window.innerHeight) < 600;

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: !phone, powerPreference: 'high-performance', preserveDrawingBuffer: false }); } catch (e) { return null; }
  if (!renderer || !renderer.getContext()) return null;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setClearColor(0x06070c, 1);
  const cvs = renderer.domElement;
  cvs.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
  cvs.setAttribute('aria-hidden', 'true');
  const onContextLost = event => { event.preventDefault(); if (!disposed) onUnavailable(); };
  cvs.addEventListener('webglcontextlost', onContextLost);
  container.appendChild(cvs);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.005, 40000);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const blank = new THREE.DataTexture(new Uint8Array([40, 40, 48, 255]), 1, 1); blank.needsUpdate = true;
  const loader = new THREE.TextureLoader();
  const T = {}; const fades = [];
  function tex(key, uMap, uMix) {
    const apply = t => { if (uMap.value === t) return; uMap.value = t; if (uMix) fades.push(uMix); };
    if (T[key] && !T[key].failed) { if (T[key].ok) apply(T[key].tex); else if (!T[key].cbs.length) T[key].cbs.push(apply); return; }
    const rec = T[key] = { cbs: [apply], ok: false };
    loader.load('/tex/' + (phone ? 'mobile/' : '') + key + '.webp', t => {
      if (disposed) { t.dispose(); return; }
      t.anisotropy = Math.min(phone ? 4 : 8, maxAniso); t.colorSpace = THREE.NoColorSpace; if (key === 'sun') { t.wrapS = t.wrapT = THREE.RepeatWrapping; } rec.tex = t; rec.ok = true;
      rec.cbs.forEach(f => f(t)); rec.cbs = [];
    }, undefined, () => { rec.failed = true; });
  }

  const geoHi = new THREE.SphereGeometry(1, phone ? 64 : 128, phone ? 48 : 80);
  const geoMid = new THREE.SphereGeometry(1, phone ? 48 : 72, phone ? 32 : 48);
  const sh = (frag, uniforms, extra) => new THREE.ShaderMaterial(Object.assign({ vertexShader: VERT, fragmentShader: frag, uniforms }, extra || {}));

  // Earth
  const earth = new THREE.Group(); const earthTilt = new THREE.Group(); earthTilt.rotation.z = 0.41; earth.add(earthTilt);
  const eU = { dayMap: { value: blank }, nightMap: { value: blank }, dayMix: { value: 0 }, nightMix: { value: 0 }, sunDir: { value: new V3(-1, 0, 0) } };
  const earthMesh = new THREE.Mesh(geoHi, sh(EARTH_FRAG, eU)); earthTilt.add(earthMesh);
  const cU = { cloudMap: { value: blank }, mixA: { value: 0 }, sunDir: eU.sunDir };
  const clouds = new THREE.Mesh(geoHi, sh(CLOUD_FRAG, cU, { transparent: true, depthWrite: false })); clouds.scale.setScalar(1.006); earthTilt.add(clouds);
  const aU = { sunDir: eU.sunDir, color: { value: new V3(0.32, 0.58, 1.0) }, strength: { value: 0.9 }, edge: { value: 0.26 } };
  const atmo = new THREE.Mesh(geoMid, sh(ATMO_FRAG, aU, { side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  atmo.scale.setScalar(1.035); earth.add(atmo);
  scene.add(earth);

  function planet(key, base, rim, rimAmt, soft, limb) {
    const u = { map: { value: blank }, mapMix: { value: 0 }, baseColor: { value: new V3(...base) }, sunDir: { value: new V3(-1, 0, 0) }, rimColor: { value: new V3(...rim) }, rimAmt: { value: rimAmt }, soft: { value: soft }, limb: { value: limb } };
    const g = new THREE.Group(); const m = new THREE.Mesh(geoMid, sh(PLANET_FRAG, u)); g.add(m); g.userData = { u, mesh: m, key }; scene.add(g); return g;
  }
  const moon = planet('moon', [0.5, 0.5, 0.5], [0.4, 0.4, 0.42], 0.05, 0.05, 0.0);
  const mars = planet('mars', [0.6, 0.32, 0.18], [0.9, 0.55, 0.38], 0.22, 0.1, 0.15);
  const jupiter = planet('jupiter', [0.75, 0.65, 0.52], [0.5, 0.45, 0.4], 0.06, 0.09, 0.6);
  jupiter.rotation.z = 0.05; mars.rotation.z = 0.44;
  const bodies = { earth, moon, mars, jupiter };

  // Sun
  const sU = { map: { value: blank }, mapMix: { value: 0 }, time: { value: 0 } };
  const sun = new THREE.Mesh(geoMid, sh(SUN_FRAG, sU)); scene.add(sun);
  const coU = { time: sU.time, intensity: { value: 1 }, center: { value: new V3() }, radius: { value: 1 }, camRight: { value: new V3(1, 0, 0) }, camUp: { value: new V3(0, 1, 0) }, outer: { value: 6 } };
  const corona = new THREE.Mesh(geoMid, new THREE.ShaderMaterial({ vertexShader: CORONA_VERT, fragmentShader: CORONA_FRAG, uniforms: coU, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.BackSide }));
  scene.add(corona);

  // Pulse
  const glowTex = radialTexture(THREE, [[0, 'rgba(255,246,228,1)'], [0.12, 'rgba(255,226,180,0.85)'], [0.34, 'rgba(255,196,128,0.22)'], [1, 'rgba(255,180,110,0)']]);
  const pulse = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, sizeAttenuation: false }));
  scene.add(pulse);
  const tGeo = new THREE.BufferGeometry();
  tGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
  tGeo.setAttribute('t', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 1]), 1));
  tGeo.setIndex([0, 1, 2, 2, 1, 3]);
  const tU = { opacity: { value: 0.85 } };
  const trail = new THREE.Mesh(tGeo, new THREE.ShaderMaterial({ vertexShader: TRAIL_VERT, fragmentShader: TRAIL_FRAG, uniforms: tU, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  trail.frustumCulled = false; scene.add(trail);

  // Hero light leak (sunlight entering from upper-left, sun itself is off-frame)
  const leak = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(THREE, [[0, 'rgba(255,214,160,0.55)'], [0.25, 'rgba(255,180,110,0.16)'], [1, 'rgba(255,160,90,0)']], 256), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false, sizeAttenuation: false }));
  scene.add(leak);

  // Sky: real star positions (Hipparcos/Tycho, with a bright subset on phones) and a Milky Way glow placed by galactic coordinates.
  // Scene frame = ecliptic frame: x -> ecliptic longitude 0, y -> ecliptic north, z -> -(ecliptic y).
  const EPS = 23.4393 * Math.PI / 180, cE = Math.cos(EPS), sE = Math.sin(EPS);
  const eqToScene = (x, y, z) => { const Y = y * cE + z * sE, Z = -y * sE + z * cE; return [x, Z, -Y]; };
  const sceneToEq = (sx, sy, sz) => { const X = sx, Y = -sz, Z = sy; return [X, Y * cE - Z * sE, Y * sE + Z * cE]; };
  const eqToGal = (x, y, z) => [-0.0548755604 * x - 0.8734370902 * y - 0.4838350155 * z, 0.4941094279 * x - 0.4448296300 * y + 0.7469822445 * z, -0.8676661490 * x - 0.1980763734 * y + 0.4559837762 * z];
  const sky = new THREE.Group(); scene.add(sky);
  { // orient the sky (equivalent to choosing a date): galactic centre sits behind and left of the opening Earth
    const d = Math.PI / 180, ra = 266.405 * d, de = -28.936 * d;
    const g = eqToScene(Math.cos(de) * Math.cos(ra), Math.cos(de) * Math.sin(ra), Math.sin(de));
    const want = Math.atan2(-0.34, -1), have = Math.atan2(g[0], g[2]);
    sky.rotation.y = want - have;
  }
  const skyBase = sky.quaternion.clone(), skyTurn = new THREE.Euler(0, 0, 0, 'ZXY');
  const STAR_VERT = skyProjection + 'attribute float size; attribute vec3 color; varying vec3 vC; uniform float pr, lift; void main(){ vC = color * (1.0 + lift * 1.65); vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectSky(mv); gl_PointSize = size * pr * (1.0 + lift * 0.42); }';
  const STAR_FRAG = 'varying vec3 vC; void main(){ vec2 p = gl_PointCoord * 2.0 - 1.0; float r = dot(p, p); if (r > 1.0) discard; float a = exp(-r * 4.5) + 0.35 * exp(-r * 40.0); gl_FragColor = vec4(vC * a, 1.0); }';
  const bend = { value:0 };
  const starU = { bend, pr: { value: 1 }, lift: { value: 0 } };
  fetch(phone ? '/stars-mobile.bin' : '/stars.bin', { signal: aborter.signal })
    .then(r => { if (!r.ok) throw new Error('Stars unavailable'); return r.arrayBuffer(); })
    .then(buffer => {
    if (disposed) return;
    const data = new DataView(buffer);
    const n = Math.floor(buffer.byteLength / 6), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n), d = Math.PI / 180;
    const bvCol = bv => bv < 0 ? [0.72, 0.82, 1] : bv < 0.4 ? [0.88, 0.92, 1] : bv < 0.8 ? [1, 0.96, 0.88] : bv < 1.3 ? [1, 0.86, 0.68] : [1, 0.76, 0.54];
    for (let i = 0; i < n; i++) {
      const k = i * 6;
      const ra = data.getUint16(k, true) / 100, de = data.getInt16(k + 2, true) / 100;
      const m = data.getInt8(k + 4) / 10, bv = data.getInt8(k + 5) / 10;
      const v = eqToScene(Math.cos(de * d) * Math.cos(ra * d), Math.cos(de * d) * Math.sin(ra * d), Math.sin(de * d));
      pos.set([v[0] * 9000, v[1] * 9000, v[2] * 9000], i * 3);
      const br = Math.min(1.25, Math.max(m > 6 ? 0.045 : 0.08, Math.pow(10, -0.4 * (m - 1.6)))) * 0.95;
      const c = bvCol(bv); col.set([c[0] * br, c[1] * br, c[2] * br], i * 3);
      size[i] = Math.max(m > 6 ? 1.3 : 1.6, 5.2 - 0.62 * m);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('size', new THREE.BufferAttribute(size, 1));
    const m = new THREE.ShaderMaterial({ vertexShader: STAR_VERT, fragmentShader: STAR_FRAG, uniforms: starU, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; sky.add(pts);
  }).catch(() => {});
  later(() => {
    const N = Math.min(window.innerWidth, window.innerHeight) < 600 ? 14000 : 42000, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N);
    let s = 424242; const R = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    let i = 0, guard = 0;
    while (i < N && guard++ < N * 8) {
      const u = R() * 2 - 1, th = R() * Math.PI * 2, q = Math.sqrt(1 - u * u), sx = q * Math.cos(th), sy = u, sz = q * Math.sin(th);
      const e = sceneToEq(sx, sy, sz), G = eqToGal(e[0], e[1], e[2]), b = Math.asin(Math.max(-1, Math.min(1, G[2]))), l = Math.atan2(G[1], G[0]);
      const p = 0.16 + 0.84 * Math.exp(-(b * b) / 0.045) * (0.55 + 0.45 * Math.exp(-(l * l) / 1.4));
      if (R() > p) continue;
      pos.set([sx * 8800, sy * 8800, sz * 8800], i * 3);
      const k = 0.04 + Math.pow(R(), 3) * 0.11, w = R();
      const c = w < 0.2 ? [1, 0.88, 0.74] : w > 0.85 ? [0.8, 0.87, 1] : [0.92, 0.92, 0.96];
      col.set([c[0] * k, c[1] * k, c[2] * k], i * 3); size[i] = 1.15 + R() * 0.45; i++;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos.subarray(0, i * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(col.subarray(0, i * 3), 3)); g.setAttribute('size', new THREE.BufferAttribute(size.subarray(0, i), 1));
    const m = new THREE.ShaderMaterial({ vertexShader: STAR_VERT, fragmentShader: STAR_FRAG, uniforms: starU, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; sky.add(pts);
  }, 900);
  const MOTE_VERT = 'attribute float seed; uniform float off; uniform float pr; varying float vA; void main(){ vec3 p = position; p.z = mod(p.z + off, 260.0) - 262.0; float d = -p.z; vA = smoothstep(2.0, 14.0, d) * (1.0 - smoothstep(150.0, 255.0, d)) * (0.45 + 0.55 * seed); vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(110.0 / d, 1.0, 3.4) * pr; }';
  const MOTE_FRAG = 'uniform float amt; varying float vA; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard; gl_FragColor = vec4(vec3(0.86, 0.9, 1.0) * exp(-r * 3.5) * vA * amt, 1.0); }';
  const moteU = { off: { value: 0 }, pr: starU.pr, amt: { value: 0 } };
  const motes = (() => {
    const N = phone ? 500 : 1400, p = new Float32Array(N * 3), sd = new Float32Array(N); let s = 777; const R = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < N; i++) { p.set([(R() * 2 - 1) * 90, (R() * 2 - 1) * 55, R() * 260], i * 3); sd[i] = R(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.BufferAttribute(sd, 1));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: MOTE_VERT, fragmentShader: MOTE_FRAG, uniforms: moteU, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    m.frustumCulled = false; return m;
  })();
  scene.add(camera); camera.add(motes);
  // The original procedural sky is precomputed at build time, avoiding seconds
  // of noise generation on visitors' phones while retaining the same sky.
  let galaxy;
  const glow = { value: 0 };
  later(() => {
    loader.load('/tex/milky-way.webp', t => {
      if (disposed) { t.dispose(); return; }
      t.colorSpace = THREE.NoColorSpace;
      const mw = new THREE.Mesh(new THREE.SphereGeometry(8000, 128, 72), new THREE.ShaderMaterial({
        uniforms: { bend, band:{value:t}, opacity:{value:0} },
        vertexShader: skyProjection + 'varying vec2 coords; void main(){ coords=uv; gl_Position=projectSky(modelViewMatrix*vec4(position,1.)); }',
        fragmentShader: 'varying vec2 coords; uniform sampler2D band; uniform float opacity; void main(){ gl_FragColor=vec4(texture2D(band,coords).rgb*opacity,1.); }',
        side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      mw.frustumCulled = false; sky.add(mw);
      galaxy = mw; fades.push(glow);
    });
  }, 400);

  // Overview diagram
  const lineMat = (c, o) => new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false });
  const ovGroup = new THREE.Group(); scene.add(ovGroup);
  const mkLine = (mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)); const l = new THREE.Line(g, mat); l.frustumCulled = false; ovGroup.add(l); return l; };
  const trajLine = mkLine(lineMat(0xe9e6de, 0.16)), litLine = mkLine(lineMat(0xffd59a, 0.55));
  const ringGeo = new THREE.BufferGeometry(); { const p = []; for (let i = 0; i <= 256; i++) { const a = i / 256 * Math.PI * 2; p.push(Math.cos(a), 0, Math.sin(a)); } ringGeo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); }
  const destRing = new THREE.Line(ringGeo, lineMat(0xe9e6de, 0.2)); ovGroup.add(destRing);
  const mRings = [0, 1, 2].map(() => { const l = new THREE.Line(ringGeo, lineMat(0xe9e6de, 0.08)); ovGroup.add(l); return l; });
  const setLine = (l, a, b) => { const p = l.geometry.attributes.position; p.setXYZ(0, a.x, a.y, a.z); p.setXYZ(1, b.x, b.y, b.z); p.needsUpdate = true; };

  // Labels (DOM, positioned each frame)
  function mkLabel(kind) {
    const el = document.createElement('div');
    el.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;white-space:nowrap;font-family:Inter,system-ui,sans-serif;color:#efe7d6;opacity:0;transition:opacity .6s ease;will-change:transform;';
    const mark = document.createElement('span');
    mark.style.cssText = kind === 'marker' ? 'position:absolute;left:-6px;top:-6px;width:12px;height:12px;border-radius:50%;border:1px solid rgba(239,231,214,0.55);' : 'display:none';
    const name = document.createElement('div'); name.style.cssText = 'font-size:12px;letter-spacing:0.16em;text-transform:uppercase;font-weight:500;text-shadow:0 0 12px rgba(0,0,0,.8);';
    const sub = document.createElement('div'); sub.style.cssText = 'font-size:11.5px;color:#a8aab8;margin-top:3px;font-variant-numeric:tabular-nums;text-shadow:0 0 12px rgba(0,0,0,.8);';
    const box = document.createElement('div'); box.style.cssText = 'position:absolute;left:0;top:0;transform:translate(14px,-50%);';
    box.appendChild(name); box.appendChild(sub); el.appendChild(mark); el.appendChild(box);
    labelLayer.appendChild(el);
    return { el, name, sub, box, mark, on: false, set(x, y, n, s, show, dx) {
      if (show) { if (this.name.textContent !== n) { this.name.textContent = n; this.w = 0; } if (this.sub.textContent !== s) { this.sub.textContent = s; this.w = 0; } if (!this.w) this.w = this.box.offsetWidth || 120; const d = dx == null ? 14 : dx; const flip = x + d + this.w > st.W - 14 && d >= 0; this.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; this.box.style.transform = 'translate(' + (flip ? -(d + this.w) : d) + 'px,-50%)'; this.box.style.textAlign = flip ? 'right' : 'left'; }
      if (show !== this.on) { this.on = show; this.el.style.opacity = show ? '1' : '0'; }
    } };
  }
  const destLabel = mkLabel('marker'), originLabel = mkLabel('plain'), ringLabels = [0, 1, 2].map(() => mkLabel('plain'));
  ringLabels.forEach(l => { l.name.style.fontSize = '10.5px'; l.name.style.color = '#9fa2b2'; l.name.style.letterSpacing = '0.12em'; });

  // State
  const st = { reading: false, frameH: 1, mode: 'hero', view: 'cine', route: null, narrow: false, reduced: false, intro: 0, snap: true, W: 1, H: 1, pr: 1, maxPR: 2, shift: 0, progress: 0, travel: 0, px: 0, py: 0, sil: null, anchor: null };
  const cam = { pos: new V3(0, 0, 5), look: new V3(), tpos: new V3(), tlook: new V3(), up: new V3(0, 1, 0), tau: 0.4 };
  let last = 0, time = 0, ft = 16, frames = 0;
  const heroSun = new V3(-0.72, 0.26, 0.62).normalize();
  const moonSun = new V3(-0.6, 0.35, 0.72).normalize();
  const tmp = new V3(), tmp2 = new V3();

  function preload(keys) {
    keys.forEach(k => {
      if (k === 'earth') { tex('earth_day', eU.dayMap, eU.dayMix); later(() => { tex('earth_clouds', cU.cloudMap, cU.mixA); tex('earth_night', eU.nightMap, eU.nightMix); }, 400); }
      else if (k === 'sun') tex('sun', sU.map, sU.mapMix);
      else if (bodies[k]) tex(k, bodies[k].userData.u.map, bodies[k].userData.u.mapMix);
    });
  }
  preload(['earth']);

  function resize(W, H, frameH = H) {
    const ratio = Math.min(window.devicePixelRatio || 1, st.maxPR, Math.sqrt((phone ? 1600000 : 5000000) / Math.max(1, W * H)));
    if (st.W === W && st.H === H && st.pr === ratio) {
      if (frameH !== st.frameH) {
        st.frameH = frameH;
        camera.aspect = W / frameH; camera.updateProjectionMatrix();
      }
      return;
    }
    const changedRatio = st.pr !== ratio;
    st.W = W; st.H = H; st.frameH = frameH; st.pr = ratio;
    if (changedRatio) renderer.setPixelRatio(st.pr);
    renderer.setSize(W, H, false);
    camera.aspect = W / frameH; camera.updateProjectionMatrix();
    starU.pr.value = st.pr;
  }
  function setSunDir(obj, d) { if (obj === earth) eU.sunDir.value.copy(d); else obj.userData.u.sunDir.value.copy(d); }
  function show(obj, on) { obj.visible = on; }
  function project(p) { tmp.copy(p).project(camera); return { x: (tmp.x + 1) / 2 * st.W, y: (1 - tmp.y) / 2 * st.H, front: tmp.z < 1 && tmp.z > -1 }; }
  const fmtKm = v => v >= 1e6 ? (v / 1e6).toFixed(1) + ' million km' : Math.round(v).toLocaleString('en-US') + ' km';

  function layoutHero(travel) {
    const n = st.narrow, fov = n ? 56 : 38; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    show(earth, true); earth.position.set(0, 0, 0); earth.scale.setScalar(1); eU.sunDir.value.copy(heroSun);
    // Drift back from the limb, then pass the planet on the way into deep space.
    const orbit = ss(0, 0.64, travel), depart = ss(0.62, 0.86, travel);
    const d = (n ? 2.05 : 3.68) + orbit * 1.65 + depart * 3.4;
    const th = Math.tan(fov * Math.PI / 360);
    let cx = n ? 0.32 : 0.585;
    const cy = (n ? -1.3 + 1.32 * orbit : -0.05 + 0.22 * orbit) + 0.52 * depart;
    if (!n && st.anchor != null) { // place Earth's left limb at the anchor (just over the end of the headline)
      const ta = th * camera.aspect, L = st.anchor / st.W * 2 - 1; let D = d;
      for (let i = 0; i < 3; i++) { const al = Math.atan(L * ta) + Math.asin(1 / D); const ox0 = d * Math.tan(al); D = Math.sqrt(d * d + ox0 * ox0); cx = ox0 / (d * ta); }
      cx = Math.min(0.75, Math.max(0.3, cx));
    }
    cx += (0.78 - cx) * orbit + 1.35 * depart;
    const ox = cx * d * th * camera.aspect, oy = cy * d * th;
    const k = easeIO(Math.min(1, st.intro));
    const drift = st.reduced ? 0 : 0.045 * Math.sin(time * 0.045);
    const pos = new V3(-ox - k * 0.5, -oy + k * 0.35, d * (1 + 1.6 * k));
    const look = new V3(-ox - k * 1.1, -oy + k * 1.0, 0);
    const c = Math.cos(drift), s = Math.sin(drift);
    const rot = v => v.set(v.x * c + v.z * s, v.y, -v.x * s + v.z * c);
    rot(pos); rot(look);
    cam.tpos.copy(pos); cam.tlook.copy(look); cam.up.set(0, 1, 0); cam.tau = travel > 0 || st.intro > 0 ? 0.09 : 0.3;
    show(leak, false);
  }

  function arrivalPose(D, R, out) {
    const n = st.narrow, drift = st.reduced ? 0 : 0.05 * Math.sin(time * 0.05);
    const o = n ? new V3(-5.6, 0.6, 6.2) : new V3(-4.0, 1.0, 3.9);
    const c = Math.cos(drift), s = Math.sin(drift); o.set(o.x * c + o.z * s, o.y, -o.x * s + o.z * c);
    out.pos.copy(D).addScaledVector(o, R);
    out.look.copy(D).addScaledVector(n ? new V3(0, -1.9, 0) : new V3(0, 0.05, 0), R);
  }

  function layoutCine(sim) {
    const r = st.route, n = st.narrow, fov = n ? 56 : 40; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    const p = sim.p, B = BODY[r.to], dest = bodies[r.to];
    show(dest, true); dest.scale.setScalar(B.R);
    let O = new V3(), L = new V3(), D = new V3(), originPos = new V3(), originR = 1, trailMax;
    if (r.from === 'sun') {
      const t = p * r.km, rem = r.km - t;
      const fs = RS + 400 * Math.log(1 + t / 1.5e7);
      const fd = B.R + B.k * Math.log(1 + rem / B.km0);
      show(sun, true); show(corona, true); sun.position.set(-fs, 0, 0); sun.scale.setScalar(RS); originPos.copy(sun.position); originR = RS;
      corona.position.copy(sun.position); corona.scale.setScalar(RS * 6); coU.radius.value = RS; coU.intensity.value = 1;
      D.set(fd, 0, 0); dest.position.copy(D); setSunDir(dest, new V3(-1, 0, 0));
      const wT = easeIO(ss(RS * 1.15, RS * 4.5, fs)), wA = 1 - ss(B.R * 5, B.R * 45, fd);
      const e = fs - RS;
      const Od = new V3(-0.12 * e, 6, 75 + 0.12 * e), Ld = new V3(8 - 0.25 * e, 0, 0);
      const Ot = new V3(-9, 1.4, 2.6), Lt = new V3(40, 0, 0);
      const Oa = new V3(-7, 1.0, 2.2).multiplyScalar(Math.max(1, B.R * 0.35)), La = new V3(Math.min(fd, 40), 0, 0);
      O.lerpVectors(Od, Ot, wT).lerp(Oa, wA); L.lerpVectors(Ld, Lt, wT).lerp(La, wA);
      trailMax = e;
      originLabel.set(0, 0, '', '', false);
      sim._fd = fd; sim._rem = rem;
    } else {
      show(sun, false); show(corona, false);
      const S = 60.34 - 1 - B.R; const ex = -(1 + p * S);
      show(earth, true); earth.position.set(ex, 0, 0); earth.scale.setScalar(1); eU.sunDir.value.copy(moonSun);
      D.set(B.R + (1 - p) * S, 0, 0); dest.position.copy(D); setSunDir(dest, moonSun);
      O.set(ex - 3.5, 1.1, 2.4); L.set(ex + 30, 0, 0);
      trailMax = p * S; originPos.copy(earth.position);
      sim._rem = r.km * (1 - p);
    }
    if (sim.arrived) { const o = { pos: O, look: L }; arrivalPose(D, B.R, o); cam.tau = 1.25; }
    else cam.tau = 0.85;
    cam.tpos.copy(O); cam.tlook.copy(L); cam.up.set(0, 1, 0);
    pulse.position.set(0, 0, 0);
    return { D, R: B.R, trailMax, axisFrom: originPos };
  }

  let ride, rideTime = 0, visualRapidity = null;
  const north = new V3(...eqToScene(-.867666149, -.1980763734, .4559837762)).normalize();
  const rideBase = new THREE.Quaternion().setFromUnitVectors(north, new V3(0,0,-1));
  const rideTurn = new THREE.Euler();
  const rideSun = new V3(-.54,.34,.78).normalize();
  function layoutRide(sim, dt) {
    const p = sim.p;
    const route = st.route, dest = bodies[route.to], R = BODY[route.to].R;
    if (p === 0) rideTime = 0;
    // Ease only the sky. The simulated clocks change rate immediately.
    const target = Math.atanh(sim.beta ?? CRUISE_BETA);
    if (st.reduced || visualRapidity === null || Math.abs(target-visualRapidity) < .00001) {
      visualRapidity = target;
    } else {
      visualRapidity += (target - visualRapidity) * -Math.expm1(-dt / .18);
    }
    if (sim.playing && !sim.arrived && !st.reduced) {
      rideTime += dt * (.15 + .85 * visualRapidity / Math.atanh(CRUISE_BETA));
    }
    const phase = st.reduced ? 0 : rideTime + 4*p;
    const pose = ridePose(p, camera.aspect, phase, st.reduced, Math.tanh(visualRapidity));
    if (camera.fov !== 72) { camera.fov = 72; camera.updateProjectionMatrix(); }
    const distance = R / Math.sin(pose.radius);
    dest.visible = true;
    dest.scale.setScalar(R);
    dest.position.set(0, st.narrow ? distance*.23*ss(.9,1,p) : 0, -distance);
    setSunDir(dest, rideSun);
    cam.tpos.set(0,0,0); cam.tlook.set(0,0,-1); cam.up.set(0,1,0);
    st.snap = true;
    bend.value = pose.bend;
    sky.quaternion.setFromEuler(rideTurn.set(pose.tilt, .17, pose.roll, 'ZXY')).multiply(rideBase);
    starU.lift.value = (st.narrow ? .65 : .9) + .55 * (1-pose.warp);
    if (galaxy) galaxy.material.uniforms.opacity.value = glow.value * 1.5;
    if (!ride && !st.reduced) {
      ride = createRide(THREE, phone);
      scene.add(ride.group);
    }
    if (ride) {
      ride.group.visible = pose.strength > 0;
      ride.uniforms.strength.value = pose.strength;
      ride.uniforms.warp.value = pose.warp;
      ride.uniforms.phase.value = phase;
      ride.uniforms.pixel.value = 1.45/st.frameH;
      ride.uniforms.shortAxis.value = Math.min(1,camera.aspect);
    }
    // Hold the entire ride still while paused, including the target.
    const spin = st.reduced ? 0 : phase * .012;
    earthMesh.rotation.y = 2.45 + spin; clouds.rotation.y = 2.45 + spin*1.1;
    if (dest !== earth) dest.userData.mesh.rotation.y = spin;
    [originLabel,destLabel,...ringLabels].forEach(l=>l.set(0,0,'','',false));
  }

  function layoutOverview(sim) {
    const r = st.route, n = st.narrow, fov = n ? 52 : 36; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    const B = BODY[r.to], dest = bodies[r.to];
    let L, x0, x1, oR;
    if (r.from === 'sun') {
      L = 100; show(sun, true); show(corona, true); sun.position.set(0, 0, 0); sun.scale.setScalar(OV.sun); corona.position.set(0, 0, 0); corona.scale.setScalar(OV.sun * 6); coU.radius.value = OV.sun; coU.intensity.value = 0.8;
      x0 = 0; oR = OV.sun; dest.scale.setScalar(OV[r.to]); dest.position.set(L, 0, 0);
    } else {
      L = 60.34; show(sun, false); show(corona, false); show(earth, true); earth.position.set(0, 0, 0); earth.scale.setScalar(1); eU.sunDir.value.copy(moonSun);
      x0 = 1; oR = 1; dest.scale.setScalar(B.R); dest.position.set(L, 0, 0);
    }
    show(dest, true); setSunDir(dest, r.from === 'sun' ? new V3(-1, 0, 0) : moonSun);
    x1 = L - dest.scale.x;
    const px = x0 + (x1 - x0) * sim.p;
    pulse.position.set(px, 0, 0);
    show(ovGroup, true);
    setLine(trajLine, new V3(x0, 0, 0), new V3(x1, 0, 0)); setLine(litLine, new V3(x0, 0, 0), new V3(px, 0, 0));
    destRing.scale.setScalar(L);
    const ms = r.milestones || [];
    mRings.forEach((ring, i) => { const m = ms[i]; ring.visible = !!m; if (m) ring.scale.setScalar(m[1] / r.km * L); });
    const target = new V3(L * 0.5, 0, 0);
    const drift = st.reduced ? 0 : 0.03 * Math.sin(time * 0.04);
    if (n) { cam.tpos.set(L * 0.5 - L * 0.42, L * 1.35, L * 0.14 + drift * L); cam.up.set(1, 0, 0); }
    else { const k = sim.arrived ? 1.32 : 1; cam.tpos.set(target.x - L * 0.06 + drift * L, L * 0.42 * k, L * 1.16 * k); cam.up.set(0, 1, 0); }
    cam.tlook.copy(target); cam.tau = 0.9;
    return { L, x0, x1, px, oR };
  }

  function frame(now, sim) {
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016; last = now; time += st.reduced ? 0 : dt; sU.time.value = time;
    for (let i = fades.length - 1; i >= 0; i--) { fades[i].value = Math.min(1, fades[i].value + dt * 1.4); if (fades[i].value >= 1) fades.splice(i, 1); }
    if (!st.reduced && (st.mode === 'hero' || st.view !== 'ride')) { mars.rotation.y += dt * 0.006; jupiter.rotation.y += dt * 0.012; }
    [earth, moon, mars, jupiter, sun, corona, pulse, trail, leak, ovGroup].forEach(o => { o.visible = false; });
    // Integrate a bounded, reversible path instead of translating the camera
    // by raw page pixels. Overscroll and Safari chrome cannot bounce the planet.
    const flight = st.mode === 'hero' || !st.route;
    const target = st.reduced ? 0 : st.progress;
    st.travel += (target - st.travel) * (st.snap || st.reduced ? 1 : -Math.expm1(-dt / 0.13));
    const travel = flight ? st.travel : 0;
    const longitude = 2.05 + 5.2 * travel;
    earthMesh.rotation.y = longitude + time * 0.006;
    clouds.rotation.y = longitude + time * 0.0075;
    let info = null;
    const riding = !flight && st.view === 'ride';
    if (ride) ride.group.visible = false;
    bend.value = 0;
    if (flight) layoutHero(travel);
    else if (riding) layoutRide(sim, dt);
    else if (st.view === 'overview') info = layoutOverview(sim);
    else info = layoutCine(sim);

    if (st.snap || st.reduced) { cam.pos.copy(cam.tpos); cam.look.copy(cam.tlook); st.snap = false; }
    else { const a = 1 - Math.exp(-dt / cam.tau); cam.pos.lerp(cam.tpos, a); cam.look.lerp(cam.tlook, a); }
    const wantShift = !flight && st.route && sim && sim.arrived && !st.narrow ? 0.19 : 0;
    st.shift += (wantShift - st.shift) * (st.reduced ? 1 : 1 - Math.exp(-dt / 1.1));
    if (st.H !== st.frameH || Math.abs(st.shift) > 0.001) {
      camera.setViewOffset(st.W, st.frameH, -st.shift * st.W, 0, st.W, st.H);
    } else if (camera.view?.enabled) camera.clearViewOffset();
    camera.up.copy(cam.up); camera.position.copy(cam.pos);
    if ((st.mode === 'hero' || !st.route) && (st.px || st.py)) {
      const rgt = tmp2.set(1, 0, 0).applyQuaternion(camera.quaternion), upv = new V3(0, 1, 0).applyQuaternion(camera.quaternion);
      camera.position.addScaledVector(rgt, st.px * 0.055).addScaledVector(upv, -st.py * 0.035);
    }
    camera.lookAt(cam.look);
    camera.updateMatrixWorld();
    sky.position.copy(camera.position);
    // Keep the catalogue and galactic band on one sphere. Roll into the
    // brighter galactic centre as Earth recedes, with nearer dust moving faster.
    const sweep = ss(0.52, 1, travel);
    skyTurn.set(-0.25 * Math.sin(Math.PI * travel) + 0.30 * sweep,
      -0.52 * travel, 0.52 * travel + 0.72 * sweep, 'ZXY');
    if (!riding) sky.quaternion.setFromEuler(skyTurn).multiply(skyBase);
    // Bring out individual stars through the reading overlay without adding particles.
    if (!riding) starU.lift.value = ss(0, 0.56, travel);
    if (!riding && galaxy) galaxy.material.uniforms.opacity.value = glow.value * (0.26 + 0.27 * ss(0.25, 0.81, travel));
    motes.visible = !st.reduced && flight;
    moteU.off.value = time * 0.9 + travel * 540 + sweep * 180;
    moteU.amt.value += ((flight ? 0.42 + ss(0, 0.4, travel) * 0.45 : 0) - moteU.amt.value) * Math.min(1, dt * 2);
    coU.center.value.copy(corona.position);
    coU.camRight.value.set(1, 0, 0).applyQuaternion(camera.quaternion); coU.camUp.value.set(0, 1, 0).applyQuaternion(camera.quaternion);

    if (flight) {
      const th = Math.tan(camera.fov * Math.PI / 360);
      tmp.set(-th * camera.aspect * 1.02, th * 1.08, -1).applyMatrix4(camera.matrixWorld);
      leak.position.copy(tmp); leak.scale.setScalar(st.narrow ? 1.6 : 1.25);
      [destLabel, originLabel, ...ringLabels].forEach(l => l.set(0, 0, '', '', false));
    } else if (info) {
      // pulse & trail
      let intensity = 1;
      if (sim.arrived) intensity = sim.method === 'natural' ? Math.max(0, 1 - (now - sim.arriveAt) / 1300) : 0;
      const pp = pulse.position; const camDist = camera.position.distanceTo(pp);
      if (intensity > 0.01) {
        show(pulse, true); pulse.material.opacity = intensity;
        pulse.scale.setScalar((st.narrow ? 0.05 : 0.036) * (st.reduced ? 1 : 1 + 0.05 * Math.sin(time * 3)));
        const len = st.view === 'overview' ? Math.min(pp.x - info.x0, info.L * 0.14) : Math.min(info.trailMax, camDist * 0.75);
        if (len > 0.001) {
          show(trail, true); tU.opacity.value = 0.8 * intensity;
          const head = pp, tail = tmp2.set(pp.x - len, pp.y, pp.z);
          const perp = new V3(1, 0, 0).cross(tmp.copy(camera.position).sub(head)).normalize().multiplyScalar(camDist * 0.0017);
          const pa = trail.geometry.attributes.position;
          pa.setXYZ(0, head.x + perp.x, head.y + perp.y, head.z + perp.z); pa.setXYZ(1, head.x - perp.x, head.y - perp.y, head.z - perp.z);
          const tailPerp = perp.clone().multiplyScalar(0.4);
          pa.setXYZ(2, tail.x + tailPerp.x, tail.y + tailPerp.y, tail.z + tailPerp.z); pa.setXYZ(3, tail.x - tailPerp.x, tail.y - tailPerp.y, tail.z - tailPerp.z);
          pa.needsUpdate = true;
        }
      }
      // labels
      const r = st.route, destName = r.toName, originName = r.fromName;
      if (st.view === 'overview') {
        const dpos = bodies[r.to].position, pr = projRadius(dpos, bodies[r.to].scale.x);
        const a = project(dpos); destLabel.set(a.x, a.y, destName, fmtKm(r.km) + ' from ' + originName, a.front, pr + 12);
        const o = project(new V3(0, 0, 0)); originLabel.set(o.x, o.y, originName, 'Origin', o.front, projRadius(new V3(0, 0, 0), info.oR) + 12);
        const ms = r.milestones || [];
        ringLabels.forEach((l, i) => { const m = ms[i]; if (!m) return l.set(0, 0, '', '', false); const q = project(new V3(m[1] / r.km * info.L, 0, 0)); l.set(q.x, q.y + 16, m[0] + ' orbit (avg.)', '', q.front, -30); });
      } else {
        ringLabels.forEach(l => l.set(0, 0, '', '', false)); originLabel.set(0, 0, '', '', false);
        const D = info.D, a = project(D), pr = projRadius(D, info.R);
        const inView = a.front && a.x > -40 && a.x < st.W + 40 && a.y > -40 && a.y < st.H + 40;
        destLabel.mark.style.display = pr < 5 ? 'block' : 'none';
        destLabel.set(a.x, a.y, destName, fmtKm(sim._rem || 0) + ' ahead', inView && !sim.arrived, pr < 5 ? 14 : pr + 14);
      }
    }
    st.sil = !st.narrow && !st.reading && flight && earth.visible ? silhouette(earth.position, 1) : null;
    renderer.render(scene, camera);
    // adaptive quality
    // Do not treat intentionally throttled frames as GPU overload.
    if (sim.throttled) { ft = 16; frames = 0; return; }
    frames++; ft = ft * 0.94 + dt * 1000 * 0.06;
    if (frames > 120 && ft > 26 && st.maxPR > 1) { st.maxPR = Math.max(1, st.maxPR - 0.5); frames = 0; resize(st.W, st.H, st.frameH); }
  }
  function silhouette(C, R) {
    const toC = new V3().copy(C).sub(camera.position), D = toC.length(); if (D <= R * 1.001) return null;
    const dir = toC.divideScalar(D), cc = new V3().copy(C).addScaledVector(dir, -R * R / D), rr = R * Math.sqrt(1 - R * R / (D * D));
    const upW = new V3(0, 1, 0).applyQuaternion(camera.quaternion);
    const u = new V3().crossVectors(dir, upW).normalize(), v = new V3().crossVectors(u, dir).normalize();
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const q = new V3();
    for (let i = 0; i < 32; i++) {
      const a = i / 32 * Math.PI * 2; q.copy(cc).addScaledVector(u, Math.cos(a) * rr).addScaledVector(v, Math.sin(a) * rr).project(camera);
      const x = (q.x + 1) / 2 * st.W, y = (1 - q.y) / 2 * st.H; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, rx: (x1 - x0) / 2, ry: (y1 - y0) / 2 };
  }
  function projRadius(p, R) { const d = camera.position.distanceTo(p); if (d <= R) return st.H; return Math.asin(Math.min(1, R / d)) / (camera.fov * Math.PI / 360) * st.H / 2; }

  return {
    ok: true,
    resize, preload, frame,
    setRoute(r) { rideTime = 0; st.route = r; preload([r.from, r.to]); },
    setMode(m) { if (st.mode !== m) { st.mode = m; } },
    setView(v) { if (v !== st.view) { rideTime = 0; visualRapidity = null; } st.view = v; },
    setNarrow(b) { st.narrow = b; if (b) { st.maxPR = Math.min(st.maxPR, 1.5); st.px = st.py = 0; st.anchor = null; } },
    setReduced(b) { st.reduced = b; },
    setIntro(k) { st.intro = k; },
    setScroll(progress, reading) {
      st.progress = Math.max(0, Math.min(1, progress));
      st.reading = reading;
    },
    setHeroAnchor(px) { st.anchor = px; },
    setPointer(x, y) { st.px = x; st.py = y; },
    heroEarth() { return st.sil; },
    cut() { st.snap = true; },
    establish() { // wide opening shot of the Sun before settling near the pulse
      cam.pos.set(70, 26, 150); cam.look.set(-40, 0, 0);
    },
    dispose() {
      disposed = true; cvs.removeEventListener('webglcontextlost', onContextLost); aborter.abort(); timers.forEach(clearTimeout); timers.clear();
      const geometries = new Set(), materials = new Set(), textures = new Set([blank]);
      Object.values(T).forEach(rec => { if (rec.tex) textures.add(rec.tex); rec.cbs = []; });
      scene.traverse(obj => {
        if (obj.geometry) geometries.add(obj.geometry);
        const mats = obj.material ? (Array.isArray(obj.material) ? obj.material : [obj.material]) : [];
        mats.forEach(mat => { materials.add(mat); if (mat.map) textures.add(mat.map); Object.values(mat.uniforms || {}).forEach(u => { if (u.value?.isTexture) textures.add(u.value); }); });
      });
      textures.forEach(t => t.dispose()); materials.forEach(m => m.dispose()); geometries.forEach(g => g.dispose());
      renderer.dispose(); renderer.forceContextLoss(); cvs.remove(); labelLayer.innerHTML = '';
    }
  };
}
