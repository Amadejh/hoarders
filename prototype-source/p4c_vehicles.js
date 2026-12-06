
// ================= VEHICLES =================
function extrudeSide(shape, width, bevel = .06, smoothN = true) {
  const d = Math.max(.01, width - bevel * 2);
  let g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 14 });
  g.translate(0, 0, -d / 2); g.rotateY(-Math.PI / 2);
  if (smoothN) { g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-3); g.computeVertexNormals(); }
  return g;
}
function bodyShape(d) {
  const s = new THREE.Shape(), r = d.wr + .07, yb = d.yb;
  s.moveTo(-d.L / 2 + .14, yb + .04);
  s.lineTo(d.wb - r, yb); s.absarc(d.wb, yb, r, Math.PI, 0, true);
  s.lineTo(d.wf - r, yb); s.absarc(d.wf, yb, r, Math.PI, 0, true);
  s.lineTo(d.L / 2 - .14, yb + .04);
  for (const p of [...d.front, ...d.top, ...d.rear]) s.lineTo(p[0], p[1]);
  s.closePath(); return s;
}
const polyShape = pts => { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) s.lineTo(p[0], p[1]); s.closePath(); return s; };
const CAR_DEFS = {
  sedan: { L: 4.4, W: 1.8, wr: .36, wf: 1.38, wb: -1.32, yb: .3, front: [[2.2, .42], [2.25, .62], [2.18, .8], [1.9, .89], [1.02, .98]], top: [[-1.6, .99], [-2.05, .97]], rear: [[-2.21, .86], [-2.25, .6], [-2.19, .42]], cabin: [[1.02, .97], [.2, 1.41], [-.86, 1.42], [-1.62, .97]], bpil: -.32 },
  hatch: { L: 3.9, W: 1.74, wr: .34, wf: 1.22, wb: -1.2, yb: .3, front: [[1.95, .42], [2.0, .62], [1.93, .8], [1.66, .88], [.9, .98]], top: [[-1.75, 1.0]], rear: [[-1.94, .96], [-1.98, .6], [-1.93, .42]], cabin: [[.92, .97], [.15, 1.43], [-1.55, 1.43], [-1.86, 1.0]], bpil: -.4 },
  suv: { L: 4.6, W: 1.9, wr: .42, wf: 1.45, wb: -1.42, yb: .38, front: [[2.29, .52], [2.33, .76], [2.26, 1.0], [1.95, 1.1], [1.1, 1.16]], top: [[-2.1, 1.18]], rear: [[-2.28, 1.1], [-2.32, .72], [-2.27, .52]], cabin: [[1.12, 1.15], [.35, 1.76], [-2.02, 1.78], [-2.18, 1.18]], bpil: -.45 },
  pickup: { L: 5.2, W: 1.95, wr: .42, wf: 1.75, wb: -1.58, yb: .4, front: [[2.59, .52], [2.63, .78], [2.56, 1.0], [2.2, 1.12], [1.22, 1.16]], top: [[-2.45, 1.13]], rear: [[-2.6, 1.06], [-2.63, .7], [-2.58, .52]], cabin: [[1.24, 1.15], [.55, 1.76], [-.5, 1.77], [-.58, 1.15]], bpil: -.05, bed: true },
};
CAR_DEFS.police = { ...CAR_DEFS.sedan };
const CARMAT = {};
const paintM = c => CARMAT[c] || (CARMAT[c] = stdMat({ color: c, roughness: .26, metalness: .55 }));
const CARGLASS = stdMat({ color: '#1e2a36', roughness: .05, metalness: .6 });
const TRIM = M('#1c1e22', { tex: 'noise', r: .6 }), CHROME = stdMat({ color: '#dfe3e8', roughness: .15, metalness: .95 });
const HEADL = stdMat({ color: '#fff6d8', emissive: '#fff2c0', emissiveIntensity: .25, roughness: .1 }), TAILL = stdMat({ color: '#a8231d', emissive: '#ff2a1a', emissiveIntensity: .25, roughness: .2 });
const TIRE = M('#1b1c1f', { tex: 'noise', r: .85 });
const tireGeo = (r) => geo('tire' + r, () => { const w = .11, ri = r * .66; return lathe([[ri, -w], [r * .86, -w - .005], [r * .97, -w * .85], [r, -w * .4], [r, w * .4], [r * .97, w * .85], [r * .86, w + .005], [ri, w]], 26); });
function wheel(r) {
  const spin = new THREE.Group();
  const t = mesh(tireGeo(r), TIRE); t.rotation.z = Math.PI / 2; spin.add(t);
  const rim = cy(spin, r * .64, r * .64, .2, CHROME, 0, 0, 0, 22); rim.rotation.z = Math.PI / 2;
  const hub = cy(spin, r * .2, r * .2, .23, M('#8a8f96', { tex: null, m: .8, r: .3 }), 0, 0, 0, 12); hub.rotation.z = Math.PI / 2;
  for (let k = 0; k < 5; k++) { const sp2 = bx(spin, .215, r * .5, .05, M('#b9bec5', { tex: null, m: .8, r: .25 }), 0, 0, 0); sp2.rotation.x = k * 1.2566; sp2.translateY(r * .32); }
  return spin;
}
function buildCarModel(type, color) {
  const d = CAR_DEFS[type], g = new THREE.Group(), W = d.W, hw = W / 2;
  const pm = type === 'police' ? paintM('#16191d') : paintM(color);
  const body = mesh(extrudeSide(bodyShape(d), W, .07), pm); g.add(body);
  g.add(mesh(extrudeSide(polyShape(d.cabin), W - .22, .04, false), CARGLASS));
  const [c0, c1, c2, c3] = d.cabin;
  const roof = polyShape([[c1[0] + .04, c1[1] - .03], [c1[0] - .02, c1[1] + .04], [c2[0] + .02, c2[1] + .05], [c2[0] - .05, c2[1] - .03]]);
  g.add(mesh(extrudeSide(roof, W - .16, .04), pm));
  const pil = (a, b, z) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); const m = new THREE.Mesh(RB(.07, len + .05, .07, .02), pm); m.position.set(z, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2); m.rotation.x = Math.atan2(b[0] - a[0], b[1] - a[1]); g.add(m); };
  for (const sd of [-1, 1]) { const z = sd * (hw - .13); pil(c0, c1, z); pil(c3, c2, z); pil([d.bpil, c0[1]], [d.bpil, c1[1] + .01], z); }
  // details
  const front = d.L / 2, rear = -d.L / 2, by = d.yb + .25;
  rb(g, W - .05, .22, .2, TRIM, 0, d.yb + .1, front - .04, .06); rb(g, W - .05, .22, .2, TRIM, 0, d.yb + .1, rear + .04, .06);
  rb(g, W * .45, .14, .04, TRIM, 0, by + .22, front + .01, .03);
  for (const sd of [-1, 1]) {
    rb(g, .34, .12, .05, HEADL, sd * (hw - .3), by + .25, front - .05, .03);
    rb(g, .3, .13, .05, TAILL, sd * (hw - .28), by + .32, rear + .05, .03);
    const mi = rb(g, .14, .09, .05, pm, sd * (hw + .06), c0[1] + .05, c0[0] - .2, .02);
    for (const x of [c0[0] - .05, d.bpil]) bx(g, .006, .5, .004, TRIM, sd * (hw + .005), d.yb + .45, x).rotation.x = 0;
    bx(g, .004, .006, c0[0] - c3[0], TRIM, sd * (hw + .004), c0[1] - .02, (c0[0] + c3[0]) / 2);
    for (const x of [c0[0] - .35, d.bpil - .3]) rb(g, .02, .025, .12, CHROME, sd * (hw + .01), c0[1] - .12, x, .008);
  }
  rb(g, .34, .1, .02, M('#f4f4f0', { tex: null }), 0, d.yb + .14, rear + .02, .01);
  rb(g, .34, .1, .02, M('#f4f4f0', { tex: null }), 0, d.yb + .14, front + .04, .01);
  if (d.bed) { rb(g, W - .3, .1, 1.55, M('#2a2d31', { tex: 'metal' }), 0, d.top[0][1] - .06, -1.55, .02); rb(g, W - .2, .03, 1.7, TRIM, 0, d.top[0][1] + .015, -1.55, .01); }
  if (type === 'police') {
    const wh = paintM('#f4f4f0');
    for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.9, .42), wh); p.position.set(sd * (hw + .012), d.yb + .42, .05); p.rotation.y = sd * Math.PI / 2; g.add(p); const t = signMesh('POLICE', 1.6, .34, { w: 512, h: 110, fg: '#16191d', size: 84 }); t.position.set(sd * (hw + .016), d.yb + .42, .05); t.rotation.y = sd * Math.PI / 2; g.add(t); }
    const lb = new THREE.Group(); lb.position.set(0, c1[1] + .1, (c1[0] + c2[0]) / 2); g.add(lb);
    rb(lb, 1.1, .07, .26, TRIM, 0, 0, 0, .03);
    const red = stdMat({ color: '#c0392b', emissive: '#ff2020', emissiveIntensity: 0, roughness: .2 }), blue = stdMat({ color: '#2e5e9a', emissive: '#2a6bff', emissiveIntensity: 0, roughness: .2 });
    rb(lb, .46, .1, .22, red, -.27, .07, 0, .04); rb(lb, .46, .1, .22, blue, .27, .07, 0, .04);
    g.userData.siren = [red, blue];
  }
  const wheels = [];
  for (const [x, z] of [[d.wf, -1], [d.wf, 1], [d.wb, -1], [d.wb, 1]]) { const piv = new THREE.Group(); piv.position.set(z * (hw - .14), d.wr, x); g.add(piv); const w = wheel(d.wr); piv.add(w); wheels.push(w); }
  castBig(g, .3);
  g.userData.wheels = wheels; g.userData.def = d;
  return g;
}
const CAR_COLS = ['#c0392b', '#2e86de', '#f6c344', '#27ae60', '#ecf0f1', '#8e44ad', '#34495e', '#d35400', '#95a5a6', '#16191d', '#7f1d1d', '#1f3a5f'];
function buildCar(x, z, ang, type = pick(['sedan', 'sedan', 'hatch', 'suv', 'pickup'])) {
  const g = buildCarModel(type, pick(CAR_COLS)); g.position.set(x, ground(x, z), z); g.rotation.y = ang; scene.add(g);
  const d = CAR_DEFS[type]; COLL.push(obb(x, z, d.W / 2 + .05, d.L / 2 + .05, ang)); return g;
}

// ================= PLAYER VAN =================
const vanPaint = stdMat({ color: '#f4f2ec', roughness: .3, metalness: .35 });
const van = { g: new THREE.Group(), h: Math.PI / 2, speed: 0, steer: 0, wheels: [], fronts: [] };
const VAN_DEF = { L: 5.2, W: 2.1, wr: .42, wf: 1.72, wb: -1.68, yb: .38, front: [[2.58, .5], [2.62, .82], [2.55, 1.08], [2.3, 1.2], [1.95, 1.28], [1.44, 2.0], [1.25, 2.3], [.95, 2.43]], top: [[-2.48, 2.45]], rear: [[-2.6, 2.36], [-2.63, .62], [-2.58, .5]] };
function buildVan() {
  const g = van.g; scene.add(g);
  const d = VAN_DEF, hw = d.W / 2;
  g.add(mesh(extrudeSide(bodyShape(d), d.W, .08), vanPaint));
  g.add(mesh(extrudeSide(polyShape([[1.92, 1.33], [1.46, 1.98], [.85, 1.98], [.85, 1.33]]), d.W + .02, .01, false), CARGLASS));
  const ws = new THREE.Mesh(RB(d.W - .22, .9, .03, .02), CARGLASS); ws.position.set(0, 1.64, 1.7 + .015); ws.rotation.x = -.615; g.add(ws);
  ws.position.add(new THREE.Vector3(0, .577, .816).multiplyScalar(.018));
  const stripe = M('#ff8a1f', { tex: 'noise', r: .35 });
  for (const sd of [-1, 1]) {
    bx(g, .01, .16, 4.1, stripe, sd * (hw + .006), 1.08, -.55);
    const l = signMesh('HOARDERS', 3.0, .95, { w: 1024, h: 320, fg: '#16191d', size: 170, sub: 'JUNK REMOVAL · DEEP CLEANING', subSize: 44 }); l.position.set(sd * (hw + .012), 1.72, -.95); l.rotation.y = sd * Math.PI / 2; g.add(l);
    rb(g, .26, .12, .05, HEADL, sd * (hw - .3), 1.0, 2.6, .03);
    rb(g, .2, .42, .05, TAILL, sd * (hw - .22), 1.3, -2.63, .03);
    rb(g, .1, .22, .28, TRIM, sd * (hw + .1), 1.75, 1.75, .03);
    bx(g, .006, .85, .004, TRIM, sd * (hw + .005), 1.6, .82);
    rb(g, .02, .025, .14, CHROME, sd * (hw + .012), 1.3, .6, .008);
    bx(g, .006, 1.85, .004, TRIM, sd * (hw + .005), 1.45, -1.0);
  }
  rb(g, d.W - .05, .26, .22, TRIM, 0, .55, 2.58, .07); rb(g, d.W - .05, .26, .22, TRIM, 0, .55, -2.63, .07);
  rb(g, 1.1, .3, .05, TRIM, 0, 1.0, 2.62, .03);
  bx(g, .03, 1.85, .006, TRIM, 0, 1.45, -2.64);
  for (const sd of [-1, 1]) rb(g, .2, .05, .04, CHROME, sd * .2, 1.45, -2.66, .015);
  for (const sd of [-.6, .6]) cy(g, .03, .03, 3.2, CHROME, sd, 2.58, -.8, 8).rotation.x = Math.PI / 2;
  for (let zz = -2.2; zz <= .6; zz += .4) cy(g, .025, .025, 1.24, CHROME, 0, 2.58, zz, 6).rotation.z = Math.PI / 2;
  for (const [x, zs, front] of [[d.wf, -1, 1], [d.wf, 1, 1], [d.wb, -1, 0], [d.wb, 1, 0]]) {
    const piv = new THREE.Group(); piv.position.set(zs * (hw - .16), d.wr, x); g.add(piv);
    const w = wheel(d.wr); piv.add(w); van.wheels.push(w); if (front) van.fronts.push(piv);
  }
  castBig(g, .2);
  g.userData.ia = { type: 'van' };
  van.lamp = new THREE.SpotLight(0xfff2cc, 0, 40, .6, .5, 1.1); van.lamp.position.set(0, 1.1, 2.7); g.add(van.lamp); g.add(van.lamp.target); van.lamp.target.position.set(0, 0, 14);
}

// ================= TRAFFIC =================
const TRAFFIC = []; let TRAFFIC_COLL = [];
function buildRoadGraph() {
  for (const r of ROADS) {
    r.links = [[], []]; if (r.closed) continue;
    for (const [ei, p] of [[0, r.S[0]], [1, r.S[r.S.length - 1]]]) for (const o of ROADS) {
      if (o === r) continue; let best = null, bd = 1e9;
      for (const q2 of o.S) { const dd = Math.hypot(q2.x - p.x, q2.z - p.z); if (dd < bd) { bd = dd; best = q2; } }
      if (bd < o.hw + 3) r.links[ei].push({ r: o, s: best.s });
    }
  }
}
function spawnTraffic(n = 11) {
  const roads = ROADS.filter(r => !r.dirt);
  for (let i = 0; i < n; i++) {
    const r = pick(roads), type = pick(['sedan', 'sedan', 'hatch', 'suv', 'pickup']), g = buildCarModel(type, pick(CAR_COLS)); scene.add(g);
    const d = CAR_DEFS[type];
    TRAFFIC.push({ g, r, s: rand(0, r.S.L), dir: Math.random() < .5 ? 1 : -1, speed: 0, cruise: rand(8, 12.5), h: 0, w: d.W, l: d.L, init: true });
  }
}
function updateTraffic(dt) {
  const pv = van.g.position;
  for (const c of TRAFFIC) {
    const gp = c.g.position, fx = Math.sin(c.h), fz = Math.cos(c.h);
    let target = c.cruise;
    const check = (x, z, d0, wdt = 1.9) => { const dx = x - gp.x, dz = z - gp.z, al = dx * fx + dz * fz, sd = Math.abs(-dx * fz + dz * fx); if (al > 0 && al < d0 && sd < wdt) target = Math.min(target, Math.max(0, (al - 5) * 1.3)); };
    if (!driving) check(P.pos.x, P.pos.z, 14, 1.6);
    check(pv.x, pv.z, 16, 2.2);
    for (const o of TRAFFIC) if (o !== c) check(o.g.position.x, o.g.position.z, 13, 1.6);
    if (RAID.cars.length) for (const o of RAID.cars) check(o.position.x, o.position.z, 14, 2);
    c.speed += clamp(target - c.speed, -12 * dt, 4 * dt);
    c.s += c.dir * c.speed * dt;
    if (c.r.closed) c.s = ((c.s % c.r.S.L) + c.r.S.L) % c.r.S.L;
    else if (c.s < 0 || c.s > c.r.S.L) {
      const L = c.r.links[c.s < 0 ? 0 : 1].filter(l => !l.r.dirt);
      if (L.length) { const l = pick(L); c.r = l.r; c.s = l.s; c.dir = l.s < 6 ? 1 : l.s > l.r.S.L - 6 ? -1 : (Math.random() < .5 ? 1 : -1); }
      else { c.dir *= -1; c.s = clamp(c.s, 0, c.r.S.L); }
    }
    const q2 = roadPt(c.r, c.s), off = c.dir * c.r.hw * .5, tx = q2.x - q2.tz * off, tz = q2.z + q2.tx * off;
    const th = Math.atan2(q2.tx * c.dir, q2.tz * c.dir);
    if (c.init) { gp.set(tx, 0, tz); c.h = th; c.init = false; }
    const k = 1 - Math.exp(-dt * 7);
    gp.x = lerp(gp.x, tx, k); gp.z = lerp(gp.z, tz, k); gp.y = baseH(gp.x, gp.z) + .07;
    c.h = lerpAng(c.h, th, 1 - Math.exp(-dt * 5)); c.g.rotation.y = c.h;
    for (const w of c.g.userData.wheels) w.rotation.x += c.speed * dt / c.g.userData.def.wr;
  }
  TRAFFIC_COLL = TRAFFIC.map(c => obb(c.g.position.x, c.g.position.z, c.w / 2, c.l / 2, c.h));
}

// ================= POLICE RAID SCENE =================
const RAID = { cars: [], cops: [], t: 0 };
function clearRaidScene() { for (const o of [...RAID.cars, ...RAID.cops]) scene.remove(o); RAID.cars = []; RAID.cops = []; RAID.coll = []; }
function spawnRaidScene() {
  clearRaidScene(); RAID.coll = [];
  for (const [lx, lz, a] of [[-3, HOME.d / 2 + HOME.path + 3.5, Math.PI / 2 + .3], [5, HOME.d / 2 + HOME.path + 4.5, Math.PI / 2 - .2]]) {
    const [x, z] = l2w(HOME, lx, lz), g = buildCarModel('police'); g.position.set(x, ground(x, z), z); g.rotation.y = HOME.ang + a; scene.add(g); RAID.cars.push(g);
    RAID.coll.push(obb(x, z, 1, 2.3, HOME.ang + a));
  }
  for (const [lx, lz] of [[HOME.door - 1.2, HOME.d / 2 + 1.8], [HOME.door + 1.2, HOME.d / 2 + 1.6]]) {
    const L = { ...defaultLook(), top: 'jacket', topC: '#1f2a44', pants: 'joggers', pantsC: '#1f2a44', shoes: 'boots', shoesC: '#16191d', hat: 'cap', hatC: '#1f2a44', hair: pick(['short', 'buzz']), skin: pick(SKIN_TONES), body: Math.random() < .3 ? 'f' : 'm' };
    const [x, z] = l2w(HOME, lx, lz), g = buildHuman(L); g.position.set(x, ground(x, z), z); g.rotation.y = HOME.ang; scene.add(g); RAID.cops.push(g);
  }
}
function updateRaid(dt) {
  if (!RAID.cars.length) return; RAID.t += dt;
  const on = Math.floor(RAID.t * 6) % 2;
  for (const c of RAID.cars) { const [r, b] = c.userData.siren; r.emissiveIntensity = on ? 3 : .1; b.emissiveIntensity = on ? .1 : 3; }
  for (const cop of RAID.cops) animHuman(cop, 0, dt);
}
