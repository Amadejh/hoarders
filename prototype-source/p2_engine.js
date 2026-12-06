<script type="module">
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
{
// ================= UTILS =================
const $ = s => document.querySelector(s);
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const fmt = n => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const wrapA = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const setLoad = t => { const l = $('#loading'); if (l) l.textContent = t; };

// ================= RENDERER =================
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 700);
camera.rotation.order = 'YXZ';
scene.add(camera);
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// ================= PROCEDURAL DETAIL TEXTURES (grayscale multipliers) =================
function canvasTex(draw, S = 512, srgb = false) {
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'); draw(g, S);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function wrapDraw(g, S, x, y, r, f) { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { if (x + ox + r < 0 || x + ox - r > S || y + oy + r < 0 || y + oy - r > S) continue; f(x + ox, y + oy); } }
function speck(g, S, n, r0, r1, col, a0, a1) {
  g.fillStyle = col;
  for (let i = 0; i < n; i++) { const x = Math.random() * S, y = Math.random() * S, r = rand(r0, r1); g.globalAlpha = rand(a0, a1); wrapDraw(g, S, x, y, r, (px, py) => { g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); }); }
  g.globalAlpha = 1;
}
function grunge(g, S, k = 1) { speck(g, S, 40 * k, 30, 90, '#000', .015, .04); speck(g, S, 30 * k, 30, 90, '#fff', .02, .05); speck(g, S, 2500 * k, .5, 1.6, '#000', .03, .09); speck(g, S, 1200 * k, .5, 1.4, '#fff', .04, .1); }
const TEX = {}, TEXSCALE = {};
function buildTextures() {
  TEX.noise = canvasTex((g, S) => { g.fillStyle = '#ededed'; g.fillRect(0, 0, S, S); grunge(g, S); }); TEXSCALE.noise = 2;
  TEX.plaster = canvasTex((g, S) => { g.fillStyle = '#f3f3f3'; g.fillRect(0, 0, S, S); speck(g, S, 60, 20, 70, '#000', .004, .012); speck(g, S, 1500, .5, 1.2, '#000', .02, .05); }); TEXSCALE.plaster = 2;
  TEX.siding = canvasTex((g, S) => {
    g.fillStyle = '#eeeeee'; g.fillRect(0, 0, S, S); grunge(g, S, .6);
    for (let y = 0; y < S; y += 64) { const gr = g.createLinearGradient(0, y, 0, y + 64); gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(.85, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = gr; g.fillRect(0, y, S, 64); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y + 62, S, 2); }
  }); TEXSCALE.siding = 2;
  TEX.brick = canvasTex((g, S) => {
    g.fillStyle = '#c4c4c4'; g.fillRect(0, 0, S, S);
    const rh = 32, bw = 64;
    for (let r = 0; r < S / rh; r++) for (let c = -1; c < S / bw + 1; c++) { const x = c * bw + (r % 2 ? bw / 2 : 0), v = randi(200, 245); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x + 2, r * rh + 2, bw - 4, rh - 4); }
    grunge(g, S, .8);
  }); TEXSCALE.brick = 2;
  TEX.tiles = canvasTex((g, S) => {
    g.fillStyle = '#b8b8b8'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = randi(236, 250); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * 128 + 2, j * 128 + 2, 124, 124); }
    grunge(g, S, .5);
  }); TEXSCALE.tiles = 1.2;
  TEX.wood = canvasTex((g, S) => {
    const pw = 64;
    for (let i = 0; i < S / pw; i++) {
      const v = randi(195, 240); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * pw, 0, pw, S);
      g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1;
      for (let k = 0; k < 9; k++) { const x0 = i * pw + rand(4, pw - 4); g.beginPath(); g.moveTo(x0, 0); for (let y = 0; y <= S; y += 32) g.lineTo(x0 + Math.sin(y / 40 + k) * 3, y); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(i * pw, 0, 2, S); const j = rand(0, S); g.fillRect(i * pw, j, pw, 2);
    }
    grunge(g, S, .4);
  }); TEXSCALE.wood = 2.4;
  TEX.shingle = canvasTex((g, S) => {
    g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, S, S);
    const rh = 40, tw = 48;
    for (let r = 0; r < S / rh + 1; r++) for (let c = -1; c < S / tw + 1; c++) { const x = c * tw + (r % 2 ? tw / 2 : 0), v = randi(185, 235); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x + 1, r * rh, tw - 2, rh - 3); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 1, r * rh + rh - 6, tw - 2, 3); }
    grunge(g, S, .6);
  }); TEXSCALE.shingle = 2.5;
  TEX.asphalt = canvasTex((g, S) => { g.fillStyle = '#e4e4e4'; g.fillRect(0, 0, S, S); speck(g, S, 9000, .5, 1.6, '#000', .06, .2); speck(g, S, 5000, .5, 1.3, '#fff', .05, .15); speck(g, S, 50, 20, 80, '#000', .02, .06); }); TEXSCALE.asphalt = 4;
  TEX.concrete = canvasTex((g, S) => { g.fillStyle = '#ececec'; g.fillRect(0, 0, S, S); grunge(g, S); g.fillStyle = 'rgba(0,0,0,.25)'; for (const p of [0, 256]) { g.fillRect(p, 0, 3, S); g.fillRect(0, p, S, 3); } }); TEXSCALE.concrete = 3;
  TEX.grass = canvasTex((g, S) => {
    g.fillStyle = '#dedede'; g.fillRect(0, 0, S, S);
    speck(g, S, 90, 20, 80, '#000', .03, .09); speck(g, S, 90, 20, 80, '#fff', .04, .1); speck(g, S, 1500, 1, 3, '#000', .05, .14);
    for (let i = 0; i < 16000; i++) { const x = rand(0, S), y = rand(0, S), a = rand(-.6, .6) - Math.PI / 2, l = rand(3, 8); g.strokeStyle = Math.random() < .5 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.16)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  }); TEXSCALE.grass = 3;
  TEX.glow = canvasTex((g, S) => { const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, S); }, 128);
  TEX.fabric = canvasTex((g, S) => { g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, S, S); g.globalAlpha = .07; g.fillStyle = '#000'; for (let i = 0; i < S; i += 4) { g.fillRect(i, 0, 1, S); g.fillRect(0, i, S, 1); } g.globalAlpha = 1; grunge(g, S, .3); }); TEXSCALE.fabric = .7;
  TEX.dirt = canvasTex((g, S) => { g.fillStyle = '#e0e0e0'; g.fillRect(0, 0, S, S); speck(g, S, 120, 15, 60, '#000', .03, .08); speck(g, S, 6000, .6, 2.2, '#000', .05, .15); speck(g, S, 800, 1, 3, '#fff', .08, .2); }); TEXSCALE.dirt = 3;
  TEX.metal = canvasTex((g, S) => { g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, S, S); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${rand(.02, .07)})`; g.fillRect(0, rand(0, S), S, rand(.5, 2)); } speck(g, S, 600, .5, 1.2, '#000', .03, .08); }); TEXSCALE.metal = 1;
  TEX.cardboard = canvasTex((g, S) => { g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, S, S); for (let i = 0; i < S; i += 6) { g.fillStyle = 'rgba(0,0,0,.04)'; g.fillRect(i, 0, 2, S); } grunge(g, S, .5); }); TEXSCALE.cardboard = .8;
}

// ================= MATERIALS (triplanar detail map) =================
const ALLMATS = [];
const WIND = { time: { value: 0 }, strength: { value: .15 } };
function triplanar(mat, tex, scale, wind = false) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.tMap = { value: tex }; sh.uniforms.tScale = { value: 1 / scale }; sh.uniforms.uTime = WIND.time; sh.uniforms.uWindS = WIND.strength;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTP;\nvarying vec3 vTN;\nuniform float uTime;\nuniform float uWindS;')
      .replace('#include <begin_vertex>', wind ? '#include <begin_vertex>\n { vec4 wpw = modelMatrix * vec4(transformed, 1.0); float hh = clamp(wpw.y - 1.6, 0.0, 4.0); transformed.x += sin(uTime * 1.4 + wpw.x * .13 + wpw.z * .09) * uWindS * hh * .09; transformed.z += cos(uTime * 1.1 + wpw.x * .08 + wpw.z * .15) * uWindS * hh * .07; }' : '#include <begin_vertex>')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n vTP = (modelMatrix * vec4(transformed, 1.0)).xyz;\n vTN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tMap;\nuniform float tScale;\nvarying vec3 vTP;\nvarying vec3 vTN;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 tbw = pow(abs(normalize(vTN)), vec3(4.0)); tbw /= (tbw.x + tbw.y + tbw.z);
        vec3 tcol = texture2D(tMap, vTP.zy * tScale).rgb * tbw.x + texture2D(tMap, vTP.xz * tScale).rgb * tbw.y + texture2D(tMap, vTP.xy * tScale).rgb * tbw.z;
        diffuseColor.rgb *= tcol;`);
  };
  mat.customProgramCacheKey = () => wind ? 'tri1w' : 'tri1';
}
const matCache = {};
// M(color, {tex, sc, r, m, emissive, emissiveIntensity, transparent, opacity, side, vc})
function M(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (matCache[k]) return matCache[k];
  const mat = new THREE.MeshStandardMaterial({
    color, roughness: o.r ?? .82, metalness: o.m ?? 0,
    emissive: o.emissive || '#000000', emissiveIntensity: o.emissiveIntensity ?? 1,
    transparent: !!o.transparent, opacity: o.opacity ?? 1, side: o.side ?? THREE.FrontSide, vertexColors: !!o.vc,
    depthWrite: o.transparent ? !!o.dw : true,
  });
  const tex = o.tex === undefined ? 'noise' : o.tex;
  if (tex) triplanar(mat, TEX[tex], o.sc ?? TEXSCALE[tex], !!o.wind);
  ALLMATS.push(mat); matCache[k] = mat; return mat;
}
function stdMat(o) { const m = new THREE.MeshStandardMaterial(o); ALLMATS.push(m); return m; }

// ================= GEOMETRY HELPERS =================
const GC = {};
const geo = (k, f) => GC[k] || (GC[k] = f());
const q = v => Math.round(v * 1000) / 1000;
const BOX = new THREE.BoxGeometry(1, 1, 1);
const RB = (w, h, d, r = .03, s = 1) => { r = Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001); return geo(`rb${q(w)},${q(h)},${q(d)},${q(r)},${s}`, () => new RoundedBoxGeometry(w, h, d, s, Math.max(.001, r))); };
const CY = (rt, rb, h, s = 18) => geo(`cy${rt},${rb},${h},${s}`, () => new THREE.CylinderGeometry(rt, rb, h, s));
const SP = (r, w = 18, h = 12) => geo(`sp${r},${w},${h}`, () => new THREE.SphereGeometry(r, w, h));
const TO = (r, t, rs = 8, ts = 20, arc = Math.PI * 2) => geo(`to${r},${t},${rs},${ts},${arc}`, () => new THREE.TorusGeometry(r, t, rs, ts, arc));
const CO = (r, h, s = 12) => geo(`co${r},${h},${s}`, () => new THREE.ConeGeometry(r, h, s));
const CAP = (r, l, s = 10) => geo(`ca${r},${l},${s}`, () => new THREE.CapsuleGeometry(r, l, 6, s));
const HITMAT = new THREE.MeshBasicMaterial({ visible: false });
// blobby displaced sphere (trees, bags, bushes)
function blobGeo(seed, amp = .18, ws = 16, hs = 12) {
  return geo('blob' + seed + amp + ws, () => {
    const g = new THREE.SphereGeometry(1, ws, hs), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 3.1 + seed) * Math.sin(v.y * 2.7 + seed * 1.7) * Math.sin(v.z * 3.3 + seed * .6) + .5 * Math.sin(v.x * 6.3 - seed) * Math.sin(v.z * 5.1 + seed); v.multiplyScalar(1 + n * amp); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); return g;
  });
}
const mat = m => typeof m === 'string' ? M(m) : m;
function mesh(g, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) { const o = new THREE.Mesh(g, mat(m)); o.position.set(x, y, z); o.scale.set(sx, sy, sz); return o; }
function bx(p, w, h, d, m, x = 0, y = 0, z = 0) { const o = mesh(BOX, m, x, y, z, w, h, d); p.add(o); return o; }
function rb(p, w, h, d, m, x = 0, y = 0, z = 0, r = .03) { const o = mesh(RB(w, h, d, r), m, x, y, z); p.add(o); return o; }
function cy(p, rt, rbt, h, m, x = 0, y = 0, z = 0, s = 18) { const o = mesh(CY(rt, rbt, h, s), m, x, y, z); p.add(o); return o; }
function sp(p, r, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) { const o = mesh(SP(r), m, x, y, z, sx, sy, sz); p.add(o); return o; }
function shadowAll(o, cast = true) { o.traverse(m => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } }); }
function castBig(o, minR = .45) { o.updateMatrixWorld(true); const v = new THREE.Vector3(); o.traverse(m => { if (!m.isMesh) return; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); m.getWorldScale(v); m.castShadow = m.geometry.boundingSphere.radius * Math.max(v.x, v.y, v.z) > minR; m.receiveShadow = true; }); }

// gable prism: slopes use group 0, gable ends group 1
function prismGeo(L, W, H) {
  const hl = L / 2, hw = W / 2;
  const A0 = [-hl, 0, -hw], B0 = [-hl, 0, hw], C0 = [-hl, H, 0], A1 = [hl, 0, -hw], B1 = [hl, 0, hw], C1 = [hl, H, 0];
  const caps = [A0, B0, C0, A1, C1, B1], slopes = [A0, C0, C1, A0, C1, A1, B0, B1, C1, B0, C1, C0];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...caps, ...slopes].flat()), 3));
  g.computeVertexNormals(); g.addGroup(0, 6, 1); g.addGroup(6, 12, 0); return g;
}
function textTex(text, o = {}) {
  const { w = 512, h = 128, bg = null, fg = '#16191d', font = 'Lilita One', size = 70, sub = null, subSize = 30, stroke = null } = o;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${size}px "${font}", Nunito, sans-serif`;
  const y = sub ? h * .4 : h / 2;
  if (stroke) { g.lineWidth = 10; g.strokeStyle = stroke; g.strokeText(text, w / 2, y); }
  g.fillStyle = fg; g.fillText(text, w / 2, y);
  if (sub) { g.font = `800 ${subSize}px Nunito, sans-serif`; g.fillText(sub, w / 2, h * .78); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function signMesh(text, pw, ph, o = {}) {
  return new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), stdMat({ map: textTex(text, o), transparent: !o.bg, roughness: .6 }));
}
function stripeTex(c1, c2) { return canvasTex((g, S) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? c2 : c1; g.fillRect(i * S / 8, 0, S / 8, S); } speck(g, S, 800, .5, 1.5, '#000', .03, .08); }, 256, true); }

// ================= SKY, ENV, LIGHTS =================
const skyUni = { top: { value: new THREE.Color('#5aa7e8') }, hor: { value: new THREE.Color('#cfe6f5') }, bot: { value: new THREE.Color('#9fb7a0') } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyUni, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 bot; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(hor, top, pow(h, .55)) : mix(hor, bot, pow(-h, .4)); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n }',
}));
sky.renderOrder = -10; scene.add(sky);
scene.fog = new THREE.Fog('#cfe6f5', 90, 330);
{ // image based light from a simple sky scene
  const pm = new THREE.PMREMGenerator(renderer);
  const es = new THREE.Scene();
  es.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(vec3(.95,.97,1.0), vec3(.55,.72,.95), h) : mix(vec3(.75,.72,.62), vec3(.35,.38,.28), -h); gl_FragColor = vec4(c, 1.0); }',
  })));
  scene.environment = pm.fromScene(es, .04).texture;
}
const hemi = new THREE.HemisphereLight(0xdfeeff, 0x6f6a52, .6); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d6, 3.0);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 240 });
sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.035; sun.shadow.radius = 3;
scene.add(sun, sun.target);
const headlamp = new THREE.SpotLight(0xfff4dd, 0, 26, 0.55, 0.5, 1.2);
camera.add(headlamp); headlamp.position.set(0.1, 0, 0); camera.add(headlamp.target); headlamp.target.position.set(0, 0, -5);
const jobLights = [new THREE.PointLight(0xffe0b0, 0, 16, 1.2), new THREE.PointLight(0xffe0b0, 0, 16, 1.2)];
const homeLights = [new THREE.PointLight(0xffd9a6, 6, 14, 1.2), new THREE.PointLight(0xffd9a6, 4, 12, 1.2)];
jobLights.concat(homeLights).forEach(l => scene.add(l));
