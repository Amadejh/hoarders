
// ================= GRASS & FLOWERS (instanced, wind-swayed) =================
const GCELL = 2, GN = Math.ceil(LIM * 2 / GCELL);
let GRASS_OK = null, GRASS_H = null;
const grass = { lx: 1e9, lz: 1e9 };
function computeGrassGrid() {
  GRASS_OK = new Uint8Array(GN * GN); GRASS_H = new Float32Array(GN * GN);
  for (let i = 0; i < GN; i++) for (let j = 0; j < GN; j++) {
    const x = -LIM + (i + .5) * GCELL, z = -LIM + (j + .5) * GCELL, k = i * GN + j;
    GRASS_H[k] = rawH(x, z);
    if (roadDist(x, z) < 2.7) continue;
    if (FOOTPRINTS.some(f => inOBB(f, x, z, -1.1))) continue;
    if (riverDist(x, z) < RIVER_W / 2 + 3.5 || Math.hypot(x - POND.x, z - POND.z) < POND.r + 2.5) continue;
    if (inRect(DUMP, x, z, 1) || inRect(TPARK, x, z, -2) || BRIDGES.some(b => inOBB(b, x, z, 1))) continue;
    GRASS_OK[k] = inRect(TPARK, x, z, 0) ? 2 : 1;
  }
}
function grassMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .92 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uTime = WIND.time; sh.uniforms.uWindS = WIND.strength;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uWindS;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        #else
          vec3 ip = vec3(0.0);
        #endif
        float hy = position.y * position.y * 2.2;
        float w = sin(uTime * 1.9 + ip.x * .33 + ip.z * .21) * (.35 + uWindS * 2.2) + sin(uTime * 4.3 + ip.x * 1.7 + ip.z) * .12;
        transformed.x += w * hy * .45; transformed.z += w * hy * .3;`);
  };
  m.customProgramCacheKey = () => 'grassw'; ALLMATS.push(m); return m;
}
function grassClumpGeo(tall) {
  const P = [], C = [], N = [], base = new THREE.Color('#3f6b28'), tip = new THREE.Color('#b5d36a');
  for (let b = 0; b < 7; b++) {
    const a = rand(0, 6.28), rr = rand(0, .2), x0 = Math.cos(a) * rr, z0 = Math.sin(a) * rr, h = tall ? rand(.26, .45) : rand(.1, .22), w = rand(.022, .036), lean = rand(-.12, .12), ra = rand(0, 6.28);
    const dx = Math.cos(ra) * w, dz = Math.sin(ra) * w, lx = Math.cos(ra + 1.57) * lean, lz = Math.sin(ra + 1.57) * lean;
    const v = (t, sd) => [x0 + sd * dx * (1 - t * .85) + lx * t * t, h * t, z0 + sd * dz * (1 - t * .85) + lz * t * t];
    const A = v(0, -1), B = v(0, 1), Cc = v(.55, -1), D = v(.55, 1), T = v(1, 0);
    const col = t => { const c = base.clone().lerp(tip, t); return [c.r, c.g, c.b]; };
    for (const [p, t] of [[A, 0], [B, 0], [D, .55], [A, 0], [D, .55], [Cc, .55], [Cc, .55], [D, .55], [T, 1]]) { P.push(...p); C.push(...col(t)); N.push(0, 1, 0); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
}
function buildGrass() {
  const mat = grassMaterial();
  grass.short = new THREE.InstancedMesh(grassClumpGeo(false), mat, 8000);
  grass.tall = new THREE.InstancedMesh(grassClumpGeo(true), mat, 2000);
  const fg = new THREE.SphereGeometry(.045, 6, 4); fg.scale(1, .45, 1); fg.translate(0, .28, 0);
  grass.flow = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .6 }), 900);
  for (const m of [grass.short, grass.tall, grass.flow]) { m.frustumCulled = false; m.receiveShadow = true; m.count = 0; scene.add(m); m.userData.noMerge = true; }
  grass.dummy = new THREE.Object3D(); grass.col = new THREE.Color();
}
const FLOWER_COLS = ['#ffffff', '#f2c230', '#d8507a', '#8e44ad', '#e5483b', '#7fb3ff'].map(c => new THREE.Color(c));
function hash2(i, j) { let h = (i * 374761393 + j * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return (h ^ (h >>> 16)) >>> 0; }
function updateGrass(force) {
  if (!grass.short) return;
  const cx = camera.position.x, cz = camera.position.z;
  if (!force && Math.hypot(cx - grass.lx, cz - grass.lz) < 3) return;
  grass.lx = cx; grass.lz = cz;
  const R = 34, rc = Math.ceil(R / GCELL), ci = Math.floor((cx + LIM) / GCELL), cj = Math.floor((cz + LIM) / GCELL);
  let ns = 0, nt = 0, nf = 0; const d = grass.dummy, col = grass.col;
  for (let di = -rc; di <= rc; di++) for (let dj = -rc; dj <= rc; dj++) {
    const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= GN || j >= GN) continue;
    const k = i * GN + j, ok = GRASS_OK[k]; if (!ok) continue;
    const x0 = -LIM + i * GCELL, z0 = -LIM + j * GCELL, dist = Math.hypot(x0 + 1 - cx, z0 + 1 - cz); if (dist > R) continue;
    let h = hash2(i, j); const fade = dist > R - 8 ? (R - dist) / 8 : 1;
    const nK = ok === 2 ? 2 : 6;
    for (let q = 0; q < nK; q++) {
      h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; const r1 = (h & 1023) / 1023, r2 = ((h >>> 10) & 1023) / 1023, r3 = ((h >>> 20) & 1023) / 1023;
      const x = x0 + r1 * GCELL, z = z0 + r2 * GCELL;
      d.position.set(x, GRASS_H[k] - .02, z); d.rotation.set(0, r3 * 6.28, 0); const s = (.75 + r3 * .55) * fade; d.scale.set(s, s * (.8 + r1 * .5), s); d.updateMatrix();
      const tall = r3 > .95 && ns > 0;
      col.setHSL(.2 + (r1 - .5) * .08, .3 + r2 * .2, .78 + r3 * .17);
      if (tall && nt < grass.tall.instanceMatrix.count) { grass.tall.setMatrixAt(nt, d.matrix); grass.tall.setColorAt(nt, col); nt++; }
      else if (ns < grass.short.instanceMatrix.count) { grass.short.setMatrixAt(ns, d.matrix); grass.short.setColorAt(ns, col); ns++; }
      if (r2 > .93 && nf < grass.flow.instanceMatrix.count) { d.scale.setScalar(.8 + r1 * .5); d.updateMatrix(); grass.flow.setMatrixAt(nf, d.matrix); grass.flow.setColorAt(nf, FLOWER_COLS[h % FLOWER_COLS.length]); nf++; }
    }
  }
  for (const [m, n] of [[grass.short, ns], [grass.tall, nt], [grass.flow, nf]]) { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
}

// ================= WEATHER =================
const WX_TYPES = {
  clear: { n: 'Sunny', cover: .05, rain: 0, fog: 0, wind: .25, w: 34 }, cloudy: { n: 'Partly cloudy', cover: .45, rain: 0, fog: 0, wind: .45, w: 24 },
  overcast: { n: 'Overcast', cover: .85, rain: 0, fog: .15, wind: .5, w: 12 }, rain: { n: 'Rain', cover: .92, rain: .65, fog: .3, wind: .6, w: 15 },
  storm: { n: 'Thunderstorm', cover: 1, rain: 1, fog: .4, wind: 1, light: 1, w: 6 }, fog: { n: 'Foggy', cover: .6, rain: 0, fog: 1, wind: .08, w: 9 },
};
const WXP = { cover: .05, rain: 0, fog: 0, wind: .25, light: 0 }; let WET = 0, FLASH = 0, thunderAt = -1;
const absMin = () => (state.day - 1) * 1440 + state.time;
function wxPick(prev) { const ks = Object.keys(WX_TYPES).filter(k => k !== prev); let r = Math.random() * ks.reduce((a, k) => a + WX_TYPES[k].w, 0); for (const k of ks) { r -= WX_TYPES[k].w; if (r <= 0) return k; } return 'clear'; }
function initWeather() {
  if (!state.wx || !state.wx.q) { const t0 = absMin(); state.wx = { type: 'clear', q: [] }; let t = t0 + rand(150, 300), prev = 'clear'; for (let i = 0; i < 4; i++) { prev = wxPick(prev); state.wx.q.push({ type: prev, at: t }); t += rand(150, 320); } }
  Object.assign(WXP, WX_TYPES[state.wx.type]); WXP.light = WX_TYPES[state.wx.type].light || 0;
}
function updateWeather(dt) {
  const now = absMin();
  while (state.wx.q.length && state.wx.q[0].at <= now) { state.wx.type = state.wx.q.shift().type; const last = state.wx.q[state.wx.q.length - 1]; state.wx.q.push({ type: wxPick(last ? last.type : state.wx.type), at: (last ? last.at : now) + rand(150, 320) }); if (state.wx.type === 'rain' || state.wx.type === 'storm') toast(WX_TYPES[state.wx.type].n + ' rolling in. Roads get slippery-looking and the dump stays open.'); }
  const T = WX_TYPES[state.wx.type], k = 1 - Math.exp(-dt * .25);
  WXP.cover = lerp(WXP.cover, T.cover, k); WXP.rain = lerp(WXP.rain, T.rain, k); WXP.fog = lerp(WXP.fog, T.fog, k); WXP.wind = lerp(WXP.wind, T.wind, k); WXP.light = lerp(WXP.light, T.light || 0, k);
  WET = clamp(WET + (WXP.rain > .2 ? WXP.rain * dt * .08 : -dt * .006), 0, 1);
  WIND.time.value += dt; WIND.strength.value = .08 + WXP.wind * .32;
  // lightning
  FLASH = Math.max(0, FLASH - dt * 3);
  if (WXP.light > .5 && Math.random() < dt * .09) { FLASH = 1; thunderAt = performance.now() + rand(400, 2600); }
  if (thunderAt > 0 && performance.now() > thunderAt) { thunderAt = -1; sfx.thunder(); }
  // wet roads
  const asph = M('#55585f', { tex: 'asphalt', r: .92 }), side = M('#cbc5b8', { tex: 'concrete' });
  asph.roughness = lerp(.92, .2, WET); asph.color.set('#55585f').multiplyScalar(1 - WET * .25); side.roughness = lerp(.82, .35, WET);
  updateRain(dt);
}
const RAIN_N = 1700;
let rainMesh = null, rainP = null;
function buildRain() {
  rainMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(.012, .6, .012), new THREE.MeshBasicMaterial({ color: '#c3d6ea', transparent: true, opacity: .4, depthWrite: false }), RAIN_N);
  rainMesh.frustumCulled = false; rainMesh.visible = false; scene.add(rainMesh); rainMesh.userData.noMerge = true;
  rainP = new Float32Array(RAIN_N * 3); for (let i = 0; i < RAIN_N; i++) { rainP[i * 3] = rand(-22, 22); rainP[i * 3 + 1] = rand(-4, 18); rainP[i * 3 + 2] = rand(-22, 22); }
}
const indoorsAt = (x, z) => [...PROPS, HOME].some(d => insideBuilding(d, x, z, -.1));
const _m4 = new THREE.Matrix4();
function updateRain(dt) {
  if (!rainMesh) return;
  const on = WXP.rain > .05; rainMesh.visible = on && !indoorsAt(camera.position.x, camera.position.z);
  if (!rainMesh.visible) return;
  const cnt = Math.floor(RAIN_N * clamp(WXP.rain * 1.1, 0, 1)); rainMesh.count = cnt;
  const cx = camera.position.x, cy0 = camera.position.y, cz = camera.position.z, sp = 17 * dt, wx = WXP.wind * 3 * dt;
  for (let i = 0; i < cnt; i++) {
    const o = i * 3; rainP[o + 1] -= sp; rainP[o] += wx;
    if (rainP[o + 1] < -5) { rainP[o + 1] += 23; rainP[o] = rand(-22, 22); rainP[o + 2] = rand(-22, 22); }
    if (rainP[o] > 22) rainP[o] -= 44;
    _m4.makeTranslation(cx + rainP[o], cy0 + rainP[o + 1], cz + rainP[o + 2]); rainMesh.setMatrixAt(i, _m4);
  }
  rainMesh.instanceMatrix.needsUpdate = true;
}

// ================= STREET LIGHTS =================
const LAMPS = [];
const LAMP_LIGHTS = Array.from({ length: 6 }, () => { const l = new THREE.PointLight(0xffd29a, 0, 19, 1.5); scene.add(l); return l; });
let lampPool = null, lampGlow = null, lampT = 0, NIGHT = 0;
function buildLampFX() {
  const P = [], U = [], I = [];
  LAMPS.forEach((l, n) => { const r = 4.8, y = Math.max(baseH(l.x, l.z), 0) + .165, b = n * 4; P.push(l.x - r, y, l.z - r, l.x + r, y, l.z - r, l.x + r, y, l.z + r, l.x - r, y, l.z + r); U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(b, b + 2, b + 1, b, b + 3, b + 2); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  lampPool = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: TEX.glow, color: '#ffc27a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  lampPool.userData.noMerge = true; lampPool.renderOrder = 2; scene.add(lampPool);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(LAMPS.flatMap(l => [l.x, l.y - .08, l.z]), 3));
  lampGlow = new THREE.Points(pg, new THREE.PointsMaterial({ map: TEX.glow, color: '#ffdca8', size: 2.6, sizeAttenuation: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  lampGlow.userData.noMerge = true; scene.add(lampGlow);
}
function updateLamps(dt, day) {
  NIGHT = 1 - smooth(clamp((day - .2) / .35, 0, 1));
  const on = clamp(NIGHT + WXP.cover * .25 * (day < .7 ? 1 : 0), 0, 1);
  LAMP_ON.emissiveIntensity = on * 2.4; if (lampPool) { lampPool.material.opacity = on * .85; lampGlow.material.opacity = on * .9; }
  lampT -= dt; if (lampT > 0) return; lampT = .35;
  const cx = camera.position.x, cz = camera.position.z;
  const near = LAMPS.map(l => [l, (l.x - cx) ** 2 + (l.z - cz) ** 2]).sort((a, b) => a[1] - b[1]);
  LAMP_LIGHTS.forEach((L, i) => { const e = near[i]; if (!e || on < .05) { L.intensity = 0; return; } L.position.set(e[0].x, e[0].y - .3, e[0].z); L.intensity = on * 38; });
  HEADL.emissiveIntensity = .25 + on * 2.5; TAILL.emissiveIntensity = .25 + on * 1.5;
}

// ================= BIRDS & BUTTERFLIES =================
const BIRDS = [], FLIES = [];
function spawnCritters() {
  const bm = M('#2e2b28', { tex: 'noise', r: .7 });
  for (let i = 0; i < 12; i++) {
    const g = new THREE.Group(); g.add(mesh(SP(.07, 10, 8), bm, 0, 0, 0, .8, .7, 1.7)); g.add(mesh(SP(.045, 8, 6), bm, 0, .03, .12)); const bk = mesh(CO(.015, .05, 6), M('#e0a030', { tex: null }), 0, .025, .17); bk.rotation.x = Math.PI / 2; g.add(bk);
    const wings = []; for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.x = s * .04; g.add(p); const w = rb(p, .3, .012, .13, bm, s * .15, 0, 0, .005); wings.push(p); }
    scene.add(g); BIRDS.push({ g, wings, cx: rand(-120, 120), cz: rand(-120, 120), r: rand(12, 35), h: rand(14, 28), a: rand(0, 6.3), sp: rand(5, 8), ph: rand(0, 6) });
  }
  const anchors = [[-14, 42], [-2, 24], [-28, 38], [-18, 52], [20, 34], [-80, 30], [60, 50], [-30, 100]];
  for (let i = 0; i < 16; i++) {
    const g = new THREE.Group(), c = M(pick(['#ffd23f', '#ffffff', '#ff8a1f', '#7fb3ff', '#e5483b']), { tex: null, side: THREE.DoubleSide, r: .6 });
    const wings = []; for (const s of [-1, 1]) { const p = new THREE.Group(); g.add(p); const w = mesh(new THREE.CircleGeometry(.05, 8), c, s * .045, 0, 0, 1, 1.3, 1); w.rotation.x = -Math.PI / 2; p.add(w); wings.push(p); }
    const [ax, az] = pick(anchors); scene.add(g); FLIES.push({ g, wings, ax: ax + rand(-4, 4), az: az + rand(-4, 4), ph: rand(0, 99) });
  }
}
function updateCritters(dt, day) {
  const t = performance.now() / 1000, vis = day > .35 && WXP.rain < .3;
  for (const b of BIRDS) {
    b.g.visible = vis && day > .45; if (!b.g.visible) continue;
    b.a += b.sp * dt / b.r;
    const x = b.cx + Math.cos(b.a) * b.r, z = b.cz + Math.sin(b.a) * b.r, y = b.h + Math.sin(b.a * 2 + b.ph) * 2;
    b.g.position.set(x, y, z); b.g.rotation.y = Math.atan2(-Math.sin(b.a), Math.cos(b.a)) ; b.g.rotation.z = -.25;
    const glide = Math.sin(t * .6 + b.ph) > .55, f = glide ? .12 : Math.sin(t * 15 + b.ph) * .7;
    b.wings[0].rotation.z = -f; b.wings[1].rotation.z = f;
    if (Math.random() < dt * .02) { b.cx = rand(-120, 120); b.cz = rand(-120, 120); }
  }
  for (const f of FLIES) {
    f.g.visible = vis; if (!vis) continue;
    const tt = t * .5 + f.ph, x = f.ax + Math.sin(tt * 1.3) * 2.5 + Math.sin(tt * 3.1) * .6, z = f.az + Math.cos(tt * 1.1) * 2.5, y = Math.max(rawH(f.ax, f.az), 0) + .6 + Math.sin(tt * 2.3) * .35;
    f.g.position.set(x, y, z); f.g.rotation.y = tt * 1.3;
    const fl = Math.sin(t * 22 + f.ph) * 1.1; f.wings[0].rotation.z = fl; f.wings[1].rotation.z = -fl;
  }
}
