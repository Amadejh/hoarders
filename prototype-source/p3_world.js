
buildTextures();

// ================= STATE =================
const SAVE_KEY = 'hoarders_save_v3';
const newState = () => ({
  v: 3, money: 150, rep: 50, heat: 0, crimesDone: 0, reports: 0, look: null, wardrobe: ['tee', 'jeans', 'sneakers'], photos: [], site: null, ads: [], wx: null, raidDay: -1, view: 'fp', created: false, day: 1, time: 7 * 60, jobsDone: 0, totalEarned: 0, cleanSum: 0,
  owned: { hands: true, sponge: true, broom: true }, hotbar: ['hands', 'sponge', 'broom', null],
  bagLvl: 0, cargoLvl: 0, engineLvl: 0, vanColor: '#f4f2ec', dolly: false, headlamp: false, belt: false, radar: false,
  bag: 0, cargo: 0, finds: [], furniture: [{ id: 'mattress', x: -5.6, z: 3.2, r: 0 }], furnStore: [],
  wall: '#e8dfcc', floor: '#9b7653', offers: [], active: null, player: null, van: null, log: [],
  sens: 1, vol: 0.7, rested: 1, tip: 0, paints: ['#f4f2ec'], walls: ['#e8dfcc'], floors: ['#9b7653']
});
let state = newState();
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
function save(quiet = true) {
  try {
    state.player = { x: P.pos.x, z: P.pos.z, yaw: P.yaw };
    state.van = { x: van.g.position.x, z: van.g.position.z, h: van.h };
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    if (!quiet) toast('Game saved', 'good');
  } catch (e) { if (!quiet) toast('Could not save in this browser', 'bad'); }
}
function loadSave() {
  try { let s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (!s) { s = JSON.parse(localStorage.getItem('hoarders_save_v2')); if (s) s.created = false; } if (s && s.v >= 2) { state = Object.assign(newState(), s); state.v = 3; return true; } } catch (e) { }
  return false;
}

// ================= ORIENTED COLLIDERS =================
const COLL = []; let FURNCOLL = [];
const RAY_STATIC = [];
const FOOTPRINTS = [];
function obb(x, z, hx, hz, ang = 0) { return { x, z, hx, hz, ang, c: Math.cos(ang), s: Math.sin(ang), r: Math.hypot(hx, hz) }; }
function inOBB(o, px, pz, m = 0) {
  const dx = px - o.x, dz = pz - o.z; if (dx * dx + dz * dz > (o.r + m) * (o.r + m)) return false;
  const lx = o.c * dx - o.s * dz, lz = o.s * dx + o.c * dz; return Math.abs(lx) < o.hx + m && Math.abs(lz) < o.hz + m;
}
function pushCircle(p, r, list) {
  let hit = false;
  for (const o of list) {
    const dx = p.x - o.x, dz = p.z - o.z, rr = o.r + r; if (dx * dx + dz * dz > rr * rr) continue;
    const lx = o.c * dx - o.s * dz, lz = o.s * dx + o.c * dz;
    const qx = clamp(lx, -o.hx, o.hx), qz = clamp(lz, -o.hz, o.hz); const ex = lx - qx, ez = lz - qz, d2 = ex * ex + ez * ez;
    if (d2 >= r * r) continue;
    let px, pz;
    if (d2 > 1e-9) { const d = Math.sqrt(d2); px = ex / d * (r - d); pz = ez / d * (r - d); }
    else { const ax = o.hx - Math.abs(lx), az = o.hz - Math.abs(lz); if (ax < az) { px = Math.sign(lx || 1) * (ax + r); pz = 0; } else { px = 0; pz = Math.sign(lz || 1) * (az + r); } }
    p.x += o.c * px + o.s * pz; p.z += -o.s * px + o.c * pz; hit = true;
  }
  return hit;
}
function obbOverlap(a, b, m = 0) {
  const ax = [[a.c, -a.s], [a.s, a.c], [b.c, -b.s], [b.s, b.c]], dx = b.x - a.x, dz = b.z - a.z;
  for (const [ux, uz] of ax) {
    const ra = (a.hx + m) * Math.abs(ux * a.c - uz * a.s) + (a.hz + m) * Math.abs(ux * a.s + uz * a.c);
    const rb2 = b.hx * Math.abs(ux * b.c - uz * b.s) + b.hz * Math.abs(ux * b.s + uz * b.c);
    if (Math.abs(ux * dx + uz * dz) > ra + rb2) return false;
  }
  return true;
}
function l2w(d, x, z) { const c = Math.cos(d.ang), s = Math.sin(d.ang); return [d.x + c * x + s * z, d.z - s * x + c * z]; }
function w2l(d, x, z) { const c = Math.cos(d.ang), s = Math.sin(d.ang), dx = x - d.x, dz = z - d.z; return [c * dx - s * dz, s * dx + c * dz]; }
function rectOBB(d, minX, minZ, maxX, maxZ, m = 0) { const [cx, cz] = l2w(d, (minX + maxX) / 2, (minZ + maxZ) / 2); return obb(cx, cz, (maxX - minX) / 2 + m, (maxZ - minZ) / 2 + m, d.ang); }
const blocked = (x, z, r) => COLL.some(o => inOBB(o, x, z, r));
const inRect = (r, x, z, m = 0) => x > r.minX - m && x < r.maxX + m && z > r.minZ - m && z < r.maxZ + m;

// ================= TERRAIN =================
const LIM = 165;
const HILL = { x: 95, z: 113, r0: 22, r1: 50, h: 8 };
const POND = { x: 9, z: 52, r: 10 };
const RIVER_W = 16;
function sampleCurve(pts, step = 1.5, closed = false) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), closed, 'centripetal');
  const L = c.getLength(), n = Math.max(2, Math.ceil(L / step)), out = [];
  for (let i = 0; i <= n; i++) { const t = i / n, p = c.getPointAt(t), tg = c.getTangentAt(t); out.push({ x: p.x, z: p.z, tx: tg.x, tz: tg.z, s: t * L }); }
  out.L = L; return out;
}
const RIVER = sampleCurve([[-185, -86], [-130, -80], [-85, -92], [-45, -102], [0, -95], [45, -106], [95, -104], [140, -116], [185, -110]], 2.5);
function riverDist(x, z) { if (z < -150 || z > -50) return 999; let m = 1e9; for (const p of RIVER) { const d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z); if (d < m) m = d; } return Math.sqrt(m); }
function baseH(x, z) { const d = Math.hypot(x - HILL.x, z - HILL.z); return HILL.h * smooth(clamp((HILL.r1 - d) / (HILL.r1 - HILL.r0), 0, 1)); }
function rawH(x, z) {
  let h = baseH(x, z);
  const rd = riverDist(x, z); if (rd < RIVER_W / 2 + 6) h -= 2.4 * smooth(clamp((RIVER_W / 2 + 6 - rd) / 6, 0, 1));
  const pd = Math.hypot(x - POND.x, z - POND.z); if (pd < POND.r + 3) h -= 1.1 * smooth(clamp((POND.r + 3 - pd) / 3.5, 0, 1));
  return h;
}
const BRIDGES = [];
function ground(x, z) { for (const b of BRIDGES) if (inOBB(b, x, z)) return baseH(x, z); return rawH(x, z); }

// ================= ROADS =================
const ROADS = [
  { id: 'main', w: 10, pts: [[-172, -22], [-120, -17], [-60, -24], [0, -20], [60, -25], [120, -18], [172, -22]] },
  { id: 'park', w: 9, pts: [[0, -20], [0, -3], [0, 14]] },
  { id: 'ring', w: 9, closed: true, pts: Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return [Math.sin(a) * 40, 48 - Math.cos(a) * 34]; }) },
  { id: 'lake', w: 8, pts: [[-40, 48], [-62, 44], [-84, 40]] },
  { id: 'maple', w: 8, pts: [[-75, -21], [-80, 8], [-84, 40], [-100, 70], [-108, 96]], cul: [-108, 104] },
  { id: 'elm', w: 8, pts: [[40, 48], [70, 52], [100, 60], [128, 80]] },
  { id: 'hill', w: 7, pts: [[128, 80], [146, 100], [142, 124], [120, 138], [99, 132]], cul: [96, 133, 8] },
  { id: 'east', w: 8, pts: [[120, -18], [126, 20], [128, 80]] },
  { id: 'oak', w: 8, pts: [[40, -24], [44, -50], [36, -72]] },
  { id: 'market', w: 8, pts: [[-30, -21], [-34, -48], [-26, -70]] },
  { id: 'dump', w: 8, pts: [[-55, -23], [-52, -60], [-50, -100], [-58, -128], [-94, -140]] },
  { id: 'north', w: 8, pts: [[100, -21], [98, -60], [96, -100], [98, -129]] },
  { id: 'trailer', w: 7, dirt: true, pts: [[68, -131], [98, -129], [154, -132]] },
  { id: 'south', w: 8, pts: [[0, 82], [2, 110], [-20, 135], [-60, 142]] },
];
const ROAD = {};
ROADS.forEach((r, i) => { r.i = i; r.hw = r.w / 2; r.S = sampleCurve(r.pts, 1.5, !!r.closed); ROAD[r.id] = r; });
const RGRID = new Map(), RCELL = 12;
const rkey = (ix, iz) => ix * 10000 + iz;
for (const r of ROADS) {
  const add = (x, z, hw) => { const k = rkey(Math.floor(x / RCELL), Math.floor(z / RCELL)); if (!RGRID.has(k)) RGRID.set(k, []); RGRID.get(k).push({ x, z, hw, ri: r.i }); };
  for (const p of r.S) add(p.x, p.z, r.hw);
  if (r.cul) { const [cx, cz, cr = 11] = r.cul; r.culR = cr; for (let a = 0; a < 6.28; a += .5) for (const rr of [0, cr * .5, cr * .9]) add(cx + Math.cos(a) * rr, cz + Math.sin(a) * rr, cr * .5); }
}
// distance from point to nearest road edge (negative = on the road)
function roadDist(x, z, except = -1) {
  const ix = Math.floor(x / RCELL), iz = Math.floor(z / RCELL); let m = 99;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = RGRID.get(rkey(ix + a, iz + b)); if (!L) continue; for (const p of L) { if (p.ri === except) continue; const d = Math.hypot(p.x - x, p.z - z) - p.hw; if (d < m) m = d; } }
  return m;
}
function alongRoad(id, frac, side, setback, depth) {
  const r = ROAD[id], S = r.S, p = S[Math.round(clamp(frac, 0, 1) * (S.length - 1))];
  const nx = -p.tz, nz = p.tx, dist = r.hw + (r.dirt ? .5 : 2.2) + setback + depth / 2;
  return { x: p.x + nx * side * dist, z: p.z + nz * side * dist, ang: Math.atan2(-nx * side, -nz * side) };
}
function stripGeo(S, o1, o2, yFn, keep, vertical = false) {
  const P = [], N = [];
  const tri = (a, b, c, n) => {
    if (!vertical) { const cy = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); if (cy < 0) [b, c] = [c, b]; }
    P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) N.push(...n);
  };
  for (let i = 0; i < S.length - 1; i++) {
    const a = S[i], b = S[i + 1], ma = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
    if (keep && !keep(ma, a)) continue;
    const pa = (p, o) => [p.x - p.tz * o, 0, p.z + p.tx * o];
    if (!vertical) {
      const a1 = pa(a, o1), a2 = pa(a, o2), b1 = pa(b, o1), b2 = pa(b, o2);
      for (const v of [a1, a2, b1, b2]) v[1] = yFn(v[0], v[2]);
      tri(a1, b1, b2, [0, 1, 0]); tri(a1, b2, a2, [0, 1, 0]);
    } else {
      const a1 = pa(a, o1), b1 = pa(b, o1), ya = yFn(a1[0], a1[2]), yb = yFn(b1[0], b1[2]);
      const n = [-a.tz * Math.sign(o1), 0, a.tx * Math.sign(o1)];
      const A0 = [a1[0], ya[0], a1[2]], A1 = [a1[0], ya[1], a1[2]], B0 = [b1[0], yb[0], b1[2]], B1 = [b1[0], yb[1], b1[2]];
      tri(A0, B0, B1, n); tri(A0, B1, A1, n);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); return g;
}
function buildRoads() {
  const asph = M('#55585f', { tex: 'asphalt', r: .92 }), dirtM = M('#8f7a5a', { tex: 'dirt' }), side = M('#cbc5b8', { tex: 'concrete' }), curb = M('#b8b2a6', { tex: 'concrete', side: THREE.DoubleSide }), dash = M('#efe2a2', { tex: 'asphalt', sc: 2, r: .7 });
  const add = (g, m, cast = false) => { const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.castShadow = cast; scene.add(o); return o; };
  for (const r of ROADS) {
    const yR = (x, z) => baseH(x, z) + .07 + r.i * .003;
    add(stripGeo(r.S, -r.hw, r.hw, yR), r.dirt ? dirtM : asph);
    if (r.cul) { const [cx, cz] = r.cul, cg = new THREE.CircleGeometry(r.culR, 40); cg.rotateX(-Math.PI / 2); const m = add(cg, asph); m.position.set(cx, baseH(cx, cz) + .075, cz); const sw = new THREE.RingGeometry(r.culR, r.culR + 2.2, 40); sw.rotateX(-Math.PI / 2); const m2 = add(sw, side); m2.position.set(cx, baseH(cx, cz) + .13, cz); }
    if (r.dirt) continue;
    for (const sd of [-1, 1]) {
      const keep = mp => roadDist(mp.x - 0, mp.z, r.i) > -.2 && roadDist(mp.x, mp.z, r.i) > -.2;
      const keepSide = (o) => (mp, a) => { const x = mp.x - a.tz * o, z = mp.z + a.tx * o; return roadDist(x, z, r.i) > .1; };
      add(stripGeo(r.S, sd * r.hw, sd * (r.hw + 2.2), (x, z) => baseH(x, z) + .14, keepSide(sd * (r.hw + 1.1))), side);
      add(stripGeo(r.S, sd * r.hw, 0, (x, z) => [baseH(x, z) + .07, baseH(x, z) + .14], keepSide(sd * (r.hw + 1.1)), true), curb);
    }
    // centre dashes
    const dg = [];
    for (let s = 3; s < r.S.L; s += 6) {
      const p = r.S[Math.round(s / r.S.L * (r.S.length - 1))]; if (roadDist(p.x, p.z, r.i) < 1.5) continue;
      const m = new THREE.Mesh(BOX, dash); m.scale.set(.16, .02, 2.4); m.position.set(p.x, baseH(p.x, p.z) + .085 + r.i * .003, p.z); m.rotation.y = Math.atan2(p.tx, p.tz); m.receiveShadow = true; scene.add(m);
    }
  }
}
function buildBridgesAndRiver() {
  const conc = M('#b9b4aa', { tex: 'concrete' }), rail = M('#5d636b', { tex: 'metal', r: .5, m: .5 });
  for (const r of ROADS) {
    let run = [];
    const flush = () => {
      if (run.length < 3) { run = []; return; }
      const a = run[0], b = run[run.length - 1], cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2, len = Math.hypot(b.x - a.x, b.z - a.z) + 8, ang = Math.atan2(b.x - a.x, b.z - a.z);
      const B = obb(cx, cz, r.hw + 2.6, len / 2, ang); BRIDGES.push(B);
      const d = { x: cx, z: cz, ang }, y = baseH(cx, cz);
      const g = new THREE.Group(); g.position.set(cx, y, cz); g.rotation.y = ang; scene.add(g);
      rb(g, r.w + 5.4, .9, len, conc, 0, -.38, 0, .08);
      for (const sd of [-1, 1]) {
        const x = sd * (r.hw + 2.45);
        rb(g, .3, .3, len, conc, x, .29, 0, .05);
        for (let zz = -len / 2 + .5; zz <= len / 2; zz += 2) cy(g, .045, .045, .9, rail, x, .85, zz, 8);
        rb(g, .1, .08, len, rail, x, 1.3, 0, .03); rb(g, .06, .05, len, rail, x, .95, 0, .02);
        COLL.push(rectOBB(d, x - .2, -len / 2, x + .2, len / 2));
      }
      for (const zz of [-len / 2 + 3, len / 2 - 3]) rb(g, r.w + 3, 2.6, 1.2, conc, 0, -1.9, zz, .1);
      shadowAll(g); run = [];
    };
    for (const p of r.S) { if (rawH(p.x, p.z) < baseH(p.x, p.z) - .25) run.push(p); else flush(); }
    flush();
  }
  // water
  const water = stdMat({ color: '#2f7f8c', roughness: .08, metalness: .15, transparent: true, opacity: .9 });
  const wg = stripGeo(RIVER, -RIVER_W / 2 - 4, RIVER_W / 2 + 4, () => -1.45);
  const w = new THREE.Mesh(wg, water); w.receiveShadow = true; scene.add(w);
  const pg = new THREE.CircleGeometry(POND.r + 1.5, 40); pg.rotateX(-Math.PI / 2);
  const pm = new THREE.Mesh(pg, water); pm.position.set(POND.x, -.72, POND.z); scene.add(pm);
  // keep-out banks (except at bridges)
  for (let i = 0; i < RIVER.length - 1; i += 2) {
    const p = RIVER[i], ang = Math.atan2(p.tx, p.tz);
    for (const sd of [-1, 1]) {
      const x = p.x - p.tz * sd * (RIVER_W / 2 + 1.5), z = p.z + p.tx * sd * (RIVER_W / 2 + 1.5);
      if (BRIDGES.some(b => inOBB(b, x, z, 3))) continue;
      COLL.push(obb(x, z, .4, 2.8, ang));
    }
  }
  // reeds / rocks on banks
  for (let i = 0; i < 160; i++) {
    const p = pick(RIVER), sd = Math.random() < .5 ? -1 : 1, o = rand(RIVER_W / 2 - 1, RIVER_W / 2 + 4);
    const x = p.x - p.tz * sd * o, z = p.z + p.tx * sd * o; if (BRIDGES.some(b => inOBB(b, x, z, 2)) || Math.abs(x) > LIM) continue;
    if (Math.random() < .5) { const rk = mesh(blobGeo(i % 5, .25, 10, 8), M('#8d8a82', { tex: 'noise' }), x, rawH(x, z) + .1, z, rand(.3, .8), rand(.2, .5), rand(.3, .8)); rk.castShadow = true; scene.add(rk); }
    else for (let k = 0; k < 5; k++) { const rd = mesh(CY(.02, .03, rand(.8, 1.5), 5), M('#6f8a3c'), x + rand(-.4, .4), rawH(x, z) + .5, z + rand(-.4, .4)); rd.rotation.set(rand(-.2, .2), 0, rand(-.2, .2)); scene.add(rd); }
  }
}
function buildGround() {
  const N = 230, size = LIM * 2 + 50;
  const g = new THREE.PlaneGeometry(size, size, N, N); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), gA = new THREE.Color('#7fae55'), gB = new THREE.Color('#93bd5c'), gC = new THREE.Color('#6f9e4d'), mud = new THREE.Color('#8b7a5a'), dirt = new THREE.Color('#a08a68');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, rawH(x, z));
    const n = Math.sin(x * .05) * Math.cos(z * .045) + .5 * Math.sin(x * .13 + z * .11);
    c.copy(gA).lerp(n > 0 ? gB : gC, Math.abs(n) * .6);
    const rd = riverDist(x, z); if (rd < RIVER_W / 2 + 6) c.lerp(mud, smooth(clamp((RIVER_W / 2 + 6 - rd) / 5, 0, 1)));
    if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 2.5) c.lerp(mud, .7);
    if (inRect(DUMP, x, z, 2) || inRect(TPARK, x, z, 1)) c.lerp(dirt, .75);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, M('#ffffff', { tex: 'grass', vc: true, r: .95 })); m.receiveShadow = true; m.userData.noMerge = true; scene.add(m);
  for (const [a, b, c2, d] of [[-LIM - 30, -LIM - 30, -LIM, LIM + 30], [LIM, -LIM - 30, LIM + 30, LIM + 30], [-LIM, -LIM - 30, LIM, -LIM], [-LIM, LIM, LIM, LIM + 30]]) COLL.push(obb((a + c2) / 2, (b + d) / 2, (c2 - a) / 2, (d - b) / 2, 0));
}

// ================= BUILDINGS =================
const GLASS = stdMat({ color: '#a8cde0', transparent: true, opacity: .32, roughness: .05, metalness: .1, emissive: '#ffcf7a', emissiveIntensity: 0, depthWrite: false });
const WINREF = M('#33495c', { tex: null, r: .12, m: .35, emissive: '#ffc86a', emissiveIntensity: 0 });
const homeWallMat = stdMat({ color: '#e8dfcc' }); triplanar(homeWallMat, TEX.plaster, 2);
const homeFloorMat = stdMat({ color: '#9b7653' }); triplanar(homeFloorMat, TEX.wood, 2.4);
// decorative window (frame + mullions + glass) on a solid face; centre (x,y), facing +z local inside group g
function decoWindow(g, x, y, z, w, h, frameM, ang = 0, shutters = null) {
  const wg = new THREE.Group(); wg.position.set(x, y, z); wg.rotation.y = ang; g.add(wg);
  bx(wg, w, h, .04, WINREF, 0, 0, 0);
  rb(wg, w + .16, .1, .1, frameM, 0, h / 2 + .03, .03, .02); rb(wg, w + .16, .1, .14, frameM, 0, -h / 2 - .03, .05, .02);
  rb(wg, .08, h, .1, frameM, -w / 2 - .02, 0, .03, .02); rb(wg, .08, h, .1, frameM, w / 2 + .02, 0, .03, .02);
  bx(wg, .05, h, .06, frameM, 0, 0, .03); bx(wg, w, .05, .06, frameM, 0, h * .1, .03);
  if (shutters) for (const sd of [-1, 1]) rb(wg, w * .45, h + .05, .05, shutters, sd * (w * .73 + .05), 0, .03, .02);
}
function buildWallLine(g, d, wl, h, t, matOut, matIn, outer, junctions, trim) {
  const horiz = Math.abs(wl.z1 - wl.z2) < 1e-6;
  const a = horiz ? Math.min(wl.x1, wl.x2) : Math.min(wl.z1, wl.z2), b = horiz ? Math.max(wl.x1, wl.x2) : Math.max(wl.z1, wl.z2);
  const ext = outer ? t / 2 : 0;
  const gaps = (wl.g || []).map(q2 => [q2[0], q2[1], q2[2] ?? 0, q2[3] ?? 2.15]);
  if (outer && wl.win) for (let p = a + 1.6; p <= b - 1.6; p += 3.2) {
    if (gaps.some(q2 => Math.abs(q2[0] - p) < q2[1] / 2 + 1.1)) continue;
    if (junctions.some(j => Math.abs(j - p) < 1.0)) continue;
    gaps.push([p, 1.25, .95, 2.05]);
  }
  gaps.sort((p, q2) => p[0] - q2[0]);
  const fixed = horiz ? wl.z1 : wl.x1;
  const mats = Array(6).fill(matIn); let inSide = 0;
  if (outer) { mats.fill(matOut); if (horiz) { mats[fixed > 0 ? 5 : 4] = matIn; inSide = fixed > 0 ? -1 : 1; } else { mats[fixed > 0 ? 1 : 0] = matIn; inSide = fixed > 0 ? -1 : 1; } }
  const put = (s, e, y0, y1, m, thick, off = 0) => {
    const o = new THREE.Mesh(BOX, m);
    if (horiz) { o.scale.set(e - s, y1 - y0, thick); o.position.set((s + e) / 2, (y0 + y1) / 2, fixed + off); }
    else { o.scale.set(thick, y1 - y0, e - s); o.position.set(fixed + off, (y0 + y1) / 2, (s + e) / 2); }
    o.castShadow = true; o.receiveShadow = true; g.add(o); return o;
  };
  const piece = (s, e, y0, y1) => {
    if (e - s < .01 || y1 - y0 < .01) return;
    const m = put(s, e, y0, y1, mats, t); m.userData.ia = { type: 'wall' }; RAY_STATIC.push(m);
    if (y0 === 0) { // baseboards
      const sides = outer ? [inSide] : [-1, 1];
      for (const sd of sides) put(s + (outer ? 0 : 0), e, 0, .11, trim, .025, sd * (t / 2 + .012));
    }
  };
  const coll = (s, e) => { if (e - s < .01) return; COLL.push(horiz ? rectOBB(d, s, fixed - t / 2, e, fixed + t / 2) : rectOBB(d, fixed - t / 2, s, fixed + t / 2, e)); };
  let p = a - ext, cs = p;
  for (const [c, w, y0, y1] of gaps) {
    const gs = c - w / 2, ge = c + w / 2;
    piece(p, gs, 0, h);
    if (y0 > 0) piece(gs, ge, 0, y0); else { coll(cs, gs); cs = ge; }
    piece(gs, ge, y1, h);
    const fr = (u, y, sx, sy, sz, off = 0) => { const o = new THREE.Mesh(RB(horiz ? sx : sz, sy, horiz ? sz : sx, .015), trim); if (horiz) o.position.set(u, y, fixed + off); else o.position.set(fixed + off, y, u); o.receiveShadow = true; g.add(o); };
    if (y0 > 0) {
      const gl = new THREE.Mesh(BOX, GLASS);
      if (horiz) { gl.scale.set(w, y1 - y0, .03); gl.position.set(c, (y0 + y1) / 2, fixed); } else { gl.scale.set(.03, y1 - y0, w); gl.position.set(fixed, (y0 + y1) / 2, c); }
      g.add(gl); RAY_STATIC.push(gl); gl.userData.ia = { type: 'wall' };
      const tt = t + .06;
      fr(c, y0 - .03, w + .14, .07, tt); fr(c, y1 + .03, w + .14, .07, tt); fr(gs - .03, (y0 + y1) / 2, .07, y1 - y0, tt); fr(ge + .03, (y0 + y1) / 2, .07, y1 - y0, tt);
      fr(c, (y0 + y1) / 2, .045, y1 - y0, .06); fr(c, y0 + (y1 - y0) * .55, w, .045, .06);
      if (outer) fr(c, y0 - .08, w + .3, .06, .22, -inSide * (t / 2 + .06));
    } else if (outer) {
      fr(gs - .04, y1 / 2, .1, y1, t + .1); fr(ge + .04, y1 / 2, .1, y1, t + .1); fr(c, y1 + .05, w + .2, .1, t + .1);
    }
    p = ge;
  }
  piece(p, b + ext, 0, h);
  coll(cs, b + ext);
}
// furniture validity inside a building interior (local coords)
function furnFits(d, f, list) {
  const def = FURNMAP[f.id], odd = f.r % 2, w = (odd ? def.d : def.w) / 2, dd = (odd ? def.w : def.d) / 2;
  const r = { minX: f.x - w, maxX: f.x + w, minZ: f.z - dd, maxZ: f.z + dd };
  if (r.minX < -d.w / 2 + .12 || r.maxX > d.w / 2 - .12 || r.minZ < -d.d / 2 + .12 || r.maxZ > d.d / 2 - .12) return null;
  for (const wr of d.innerRects) if (r.minX < wr.maxX + .02 && r.maxX > wr.minX - .02 && r.minZ < wr.maxZ + .02 && r.maxZ > wr.minZ - .02) return null;
  if (r.maxX > d.door - 1 && r.minX < d.door + 1 && r.maxZ > d.d / 2 - 1.5) return null;
  for (const gp of d.gapZones || []) if (r.minX < gp.maxX && r.maxX > gp.minX && r.minZ < gp.maxZ && r.maxZ > gp.minZ) return null;
  if (!def.flat) for (const o of list) if (r.minX < o.maxX && r.maxX > o.minX && r.minZ < o.maxZ && r.maxZ > o.minZ) return null;
  return r;
}
function buildBuilding(d) {
  const y0 = ground(d.x, d.z);
  const g = new THREE.Group(); g.position.set(d.x, y0, d.z); g.rotation.y = d.ang; scene.add(g); d.g = g; d.y = y0;
  const h = d.h || 2.8, t = .2, hw = d.w / 2, hd = d.d / 2;
  const matOut = M(d.out, { tex: d.outTex || 'siding' }), matIn = d.inMat || M(d.inner || '#ddd5c4', { tex: 'plaster' });
  const trim = M(d.trim || '#f4f1ea', { tex: 'plaster', r: .55 });
  const inner = d.inner_walls || [];
  const junc = (ax, val) => { const r = []; for (const w of inner) for (const [x, z] of [[w.x1, w.z1], [w.x2, w.z2]]) { if (ax === 'z' && Math.abs(z - val) < .01) r.push(x); if (ax === 'x' && Math.abs(x - val) < .01) r.push(z); } return r; };
  const doorW = d.doorW || 1.2;
  const outerWalls = [
    { x1: -hw, z1: hd, x2: hw, z2: hd, g: [[d.door, doorW]], win: true, j: junc('z', hd) },
    { x1: -hw, z1: -hd, x2: hw, z2: -hd, g: [], win: true, j: junc('z', -hd) },
    { x1: -hw, z1: -hd, x2: -hw, z2: hd, g: [], win: true, j: junc('x', -hw) },
    { x1: hw, z1: -hd, x2: hw, z2: hd, g: [], win: true, j: junc('x', hw) },
  ];
  for (const w of outerWalls) buildWallLine(g, d, w, h, t, matOut, matIn, true, w.j, trim);
  d.innerRects = []; d.gapZones = [];
  for (const w of inner) {
    buildWallLine(g, d, w, h, .14, matIn, matIn, false, [], trim);
    const horiz = Math.abs(w.z1 - w.z2) < 1e-6;
    d.innerRects.push(horiz ? { minX: Math.min(w.x1, w.x2), maxX: Math.max(w.x1, w.x2), minZ: w.z1 - .07, maxZ: w.z1 + .07 } : { minX: w.x1 - .07, maxX: w.x1 + .07, minZ: Math.min(w.z1, w.z2), maxZ: Math.max(w.z1, w.z2) });
    for (const [c, gw] of w.g || []) d.gapZones.push(horiz ? { minX: c - gw / 2 - .2, maxX: c + gw / 2 + .2, minZ: w.z1 - .9, maxZ: w.z1 + .9 } : { minX: w.x1 - .9, maxX: w.x1 + .9, minZ: c - gw / 2 - .2, maxZ: c + gw / 2 + .2 });
  }
  const fl = bx(g, d.w - t, .1, d.d - t, d.floorMat || M(d.floorC || '#8a6a4a', { tex: d.floorTex || 'wood' }), 0, .05, 0);
  fl.receiveShadow = true; fl.userData.ia = { type: 'floor' }; RAY_STATIC.push(fl);
  const ce = bx(g, d.w + .1, .12, d.d + .1, M('#f1ede6', { tex: 'plaster', emissive: '#4a463f' }), 0, h + .06, 0); ce.castShadow = true;
  // ceiling lamps
  for (const lx of [-d.w / 4, d.w / 4]) { const l = cy(g, .22, .26, .08, M('#fff6dc', { tex: null, emissive: '#ffe7b0', emissiveIntensity: .9 }), lx, h - .04, 0, 20); l.castShadow = false; }
  // exterior plinth
  const conc = M('#a9a49a', { tex: 'concrete' });
  bx(g, d.w + t + .16, .42, .1, conc, 0, .19, hd + t / 2 + .05); bx(g, d.w + t + .16, .42, .1, conc, 0, .19, -hd - t / 2 - .05);
  bx(g, .1, .42, d.d + t, conc, hw + t / 2 + .05, .19, 0); bx(g, .1, .42, d.d + t, conc, -hw - t / 2 - .05, .19, 0);
  // roof
  if (d.flat) {
    const s = d.stories || 1, brickM = matOut;
    for (let i = 1; i < s; i++) {
      const yy = h + .12 + 3 * (i - .5);
      const fb = bx(g, d.w + .2, 3, d.d + .2, brickM, 0, yy, 0); fb.castShadow = true; fb.receiveShadow = true;
      bx(g, d.w + .3, .14, d.d + .3, trim, 0, yy - 1.5, 0);
      for (let k = -hw + 1.6; k <= hw - 1.4; k += 2.6) { decoWindow(g, k, yy + .1, hd + .11, 1.1, 1.3, trim); decoWindow(g, k, yy + .1, -hd - .11, 1.1, 1.3, trim, Math.PI); }
    }
    const top = h + .12 + 3 * (s - 1);
    rb(g, d.w + .6, .45, d.d + .6, trim, 0, top + .2, 0, .05).castShadow = true;
    bx(g, d.w, .1, d.d, M('#5a5d63', { tex: 'asphalt' }), 0, top + .45, 0);
    for (const [ax, az] of [[-hw / 2, -hd / 3], [hw / 3, hd / 4]]) { rb(g, 1.4, .9, 1.1, M('#c9ccd1', { tex: 'metal', m: .4, r: .5 }), ax, top + .9, az, .06); }
  } else {
    const rh = Math.min(d.w, d.d) * (d.roofK || .32) + .4, along = d.w >= d.d, L = (along ? d.w : d.d) + .9, W = (along ? d.d : d.w) + .9;
    const rm = new THREE.Mesh(prismGeo(L, W, rh), [M(d.roof, { tex: 'shingle', side: THREE.DoubleSide }), M(d.out, { tex: d.outTex || 'siding', side: THREE.DoubleSide })]);
    rm.position.y = h + .12; if (!along) rm.rotation.y = Math.PI / 2; rm.castShadow = true; rm.receiveShadow = true; g.add(rm);
    const fg = new THREE.Group(); fg.position.y = h + .12; if (!along) fg.rotation.y = Math.PI / 2; g.add(fg);
    for (const sd of [-1, 1]) rb(fg, L + .1, .2, .08, trim, 0, .02, sd * W / 2, .02);
    rb(fg, L + .1, .12, .3, M(d.roof, { tex: 'noise' }), 0, rh + .02, 0, .04);
    if (d.chimney) { const cx = (along ? 1 : -1) * L * .25; rb(g, .8, rh + 1.6, .8, M('#9b5a46', { tex: 'brick' }), along ? cx : d.chimneyZ || 0, h + .12 + (rh + 1.6) / 2, along ? -W * .18 : cx, .03).castShadow = true; }
  }
  // step, path, mat, porch light
  rb(g, doorW + 1.4, .18, 1, conc, d.door, .09, hd + .55, .03).receiveShadow = true;
  bx(g, .9, .02, .6, M('#7a3b2e', { tex: 'fabric' }), d.door, .11, hd - .45);
  if (d.path) bx(g, 1.5, .06, d.path, M('#cfc8b9', { tex: 'concrete' }), d.door, .03, hd + 1.05 + d.path / 2).receiveShadow = true;
  rb(g, .14, .2, .1, M('#fff3c4', { tex: null, emissive: '#ffd27a', emissiveIntensity: .6 }), d.door + doorW / 2 + .35, 2.15, hd + .16, .03);
  // door leaf (open, swung inward against wall)
  const dl = new THREE.Group(); dl.position.set(d.door - doorW / 2 + .05, 0, hd - .12); dl.rotation.y = -Math.PI / 2 + .25; g.add(dl);
  const dm = M(d.doorC || '#7b4f32', { tex: 'wood', sc: 1.5 });
  rb(dl, doorW - .08, 2.08, .05, dm, (doorW - .08) / 2, 1.04, 0, .015);
  for (const yy of [.6, 1.5]) rb(dl, doorW - .4, .7, .07, dm, (doorW - .08) / 2, yy, 0, .02);
  sp(dl, .04, M('#d4af37', { tex: null, m: .8, r: .3 }), doorW - .2, 1.0, .06);
  // mailbox + number
  if (d.label) {
    const mb = new THREE.Group(); mb.position.set(d.door + 2.2, 0, hd + 2.8); g.add(mb);
    rb(mb, .1, 1.05, .1, M('#6b4a32', { tex: 'wood' }), 0, .52, 0, .02);
    rb(mb, .32, .3, .48, M(d.mailC || '#2f6fb0', { tex: 'metal', m: .4, r: .45 }), 0, 1.12, 0, .1);
    const s = signMesh(d.num, .5, .25, { w: 256, h: 128, bg: '#fffaf2', size: 80 }); s.position.set(0, .72, .06); mb.add(s);
    castBig(mb, .3);
  }
  // interior furnishing
  d.furnRects = [];
  for (const [id, x, z, r] of d.furnish || []) {
    const f = { id, x, z, r }; const rect = furnFits(d, f, d.furnRects); if (!rect) continue;
    const fg2 = new THREE.Group(); FURNMAP[id].b(fg2); shadowAll(fg2, false); fg2.position.set(x, .1, z); fg2.rotation.y = r * Math.PI / 2; g.add(fg2);
    if (!FURNMAP[id].flat) { d.furnRects.push(rect); COLL.push(rectOBB(d, rect.minX + .04, rect.minZ + .04, rect.maxX - .04, rect.maxZ - .04)); }
  }
  FOOTPRINTS.push(rectOBB(d, -hw - 1, -hd - 1, hw + 1, hd + 3.5));
  return g;
}

// exterior-only house shell (filler)
const HOUSE_COLS = ['#e8c27a', '#b6d0e2', '#9cc5a1', '#f1e3cf', '#e3b5a4', '#c9d6a3', '#d6c9e8', '#f2d48f', '#a9cbd9', '#e8c6c6', '#f4f1ea', '#c7b299'];
const ROOF_COLS = ['#5b3a32', '#3e4a5b', '#4b5a3a', '#4a3f5c', '#6b4a2c', '#334455', '#553333', '#2f3b4a', '#7b3f2f'];
function buildHouseShell(f) {
  const y0 = ground(f.x, f.z);
  const g = new THREE.Group(); g.position.set(f.x, y0, f.z); g.rotation.y = f.ang; scene.add(g);
  const h = f.h || 3, hw = f.w / 2, hd = f.d / 2;
  const wallM = M(f.c, { tex: f.tex || 'siding' }), trim = M('#f6f2ea', { tex: 'plaster', r: .55 }), conc = M('#a9a49a', { tex: 'concrete' });
  const body = bx(g, f.w, h, f.d, wallM, 0, h / 2, 0); body.castShadow = true; body.receiveShadow = true;
  bx(g, f.w + .12, .42, f.d + .12, conc, 0, .19, 0);
  const shut = Math.random() < .5 ? M(pick(['#2f4f6f', '#6b2f2f', '#2f5f3f', '#3b3b3b']), { tex: 'wood' }) : null;
  const rows = f.stories === 2 ? [1.5, 4.2] : [1.5];
  for (const yy of rows) {
    for (let x = -hw + 1.5; x <= hw - 1.3; x += 2.6) { if (yy < 2 && Math.abs(x - f.door) < 1.3) continue; decoWindow(g, x, yy, hd + .02, 1.1, 1.2, trim, 0, shut); decoWindow(g, x, yy, -hd - .02, 1.1, 1.2, trim, Math.PI, shut); }
    for (let z = -hd + 1.5; z <= hd - 1.3; z += 3) { decoWindow(g, hw + .02, yy, z, 1.0, 1.2, trim, Math.PI / 2); decoWindow(g, -hw - .02, yy, z, 1.0, 1.2, trim, -Math.PI / 2); }
  }
  const dm = M(f.doorC || pick(['#7b4f32', '#2f4f6f', '#6b2f2f', '#2f5f3f', '#d9a441']), { tex: 'wood', sc: 1.5 });
  rb(g, 1.1, 2.15, .08, dm, f.door, 1.08, hd + .03, .02); rb(g, .7, .7, .1, dm, f.door, 1.5, hd + .05, .03); rb(g, .7, .55, .1, dm, f.door, .6, hd + .05, .03);
  sp(g, .045, M('#d4af37', { tex: null, m: .8, r: .3 }), f.door + .38, 1.05, hd + .1);
  rb(g, 1.3, .12, .3, trim, f.door, 2.24, hd + .1, .02);
  rb(g, 2.4, .2, 1.1, conc, f.door, .1, hd + .55, .03);
  if (f.porch) {
    rb(g, 3.2, .14, 2.2, trim, f.door, 2.75, hd + 1.1, .03).castShadow = true;
    for (const sd of [-1, 1]) { cy(g, .08, .09, 2.7, trim, f.door + sd * 1.45, 1.38, hd + 2.05, 12); COLL.push(rectOBB({ x: f.x, z: f.z, ang: f.ang }, f.door + sd * 1.45 - .1, hd + 1.95, f.door + sd * 1.45 + .1, hd + 2.15)); }
  }
  if (f.path) bx(g, 1.5, .06, f.path, M('#cfc8b9', { tex: 'concrete' }), f.door, .03, hd + 1.1 + f.path / 2).receiveShadow = true;
  if (f.flat) { rb(g, f.w + .5, .4, f.d + .5, trim, 0, h + .2, 0, .05).castShadow = true; }
  else {
    const rh = Math.min(f.w, f.d) * .36 + .4, along = f.w >= f.d, L = (along ? f.w : f.d) + .9, W = (along ? f.d : f.w) + .9;
    const rm = new THREE.Mesh(prismGeo(L, W, rh), [M(f.roof, { tex: 'shingle', side: THREE.DoubleSide }), M(f.c, { tex: f.tex || 'siding', side: THREE.DoubleSide })]);
    rm.position.y = h; if (!along) rm.rotation.y = Math.PI / 2; rm.castShadow = true; rm.receiveShadow = true; g.add(rm);
    const fg = new THREE.Group(); fg.position.y = h; if (!along) fg.rotation.y = Math.PI / 2; g.add(fg);
    for (const sd of [-1, 1]) rb(fg, L + .1, .2, .08, trim, 0, .02, sd * W / 2, .02);
    if (Math.random() < .6) rb(g, .8, rh + 1.5, .8, M('#9b5a46', { tex: 'brick' }), along ? L * .25 : -W * .2, h + (rh + 1.5) / 2, along ? -W * .18 : L * .25, .03).castShadow = true;
  }
  castBig(g);
  // yard extras
  const d = { x: f.x, z: f.z, ang: f.ang };
  if (Math.random() < .7) { const bin = new THREE.Group(); const [bxp, bzp] = [f.door - 2.4, hd + 1.4]; bin.position.set(bxp, 0, bzp); g.add(bin); const bc = pick(['#2f6f45', '#3b4a5a', '#555']); rb(bin, .6, .95, .7, M(bc, { tex: 'noise', r: .6 }), 0, .55, 0, .06); rb(bin, .66, .07, .76, M(bc, { tex: 'noise', r: .6 }), 0, 1.05, 0, .03); for (const sd of [-1, 1]) cy(bin, .1, .1, .06, '#222', sd * .25, .1, -.32).rotation.z = Math.PI / 2; COLL.push(rectOBB(d, bxp - .35, bzp - .4, bxp + .35, bzp + .4)); }
  if (f.fence) { const fm = M('#f4f1ea', { tex: 'wood', sc: 1 }); const fz = hd + f.path + .7; for (const sd of [-1, 1]) { const x0 = f.door + sd * 1.2, x1 = sd * (hw + 1.5); const a = Math.min(x0, x1), b = Math.max(x0, x1); rb(g, b - a, .08, .05, fm, (a + b) / 2, .75, fz, .01); rb(g, b - a, .08, .05, fm, (a + b) / 2, .35, fz, .01); for (let x = a; x <= b; x += .35) rb(g, .09, .95, .04, fm, x, .47, fz + .03, .01); COLL.push(rectOBB(d, a, fz - .08, b, fz + .08)); } }
  COLL.push(rectOBB(d, -hw, -hd, hw, hd));
  FOOTPRINTS.push(rectOBB(d, -hw - 1, -hd - 1, hw + 1, hd + (f.path || 2) + 1.5));
  return g;
}
// downtown storefront
function buildShop(f) {
  const y0 = ground(f.x, f.z);
  const g = new THREE.Group(); g.position.set(f.x, y0, f.z); g.rotation.y = f.ang; scene.add(g);
  const h = f.h, hw = f.w / 2, hd = f.d / 2;
  const wallM = M(f.c, { tex: f.tex || 'brick' }), trim = M(f.trim || '#efe8da', { tex: 'plaster', r: .55 }), dark = M('#2b2f36', { tex: 'metal', m: .3, r: .45 });
  const body = bx(g, f.w, h, f.d, wallM, 0, h / 2, 0); body.castShadow = true; body.receiveShadow = true;
  rb(g, f.w + .4, .4, f.d + .4, trim, 0, h + .1, 0, .04).castShadow = true;
  rb(g, f.w + .1, .25, f.d + .1, trim, 0, 3.35, 0, .03);
  // storefront
  bx(g, f.w - 1, 2.2, .06, WINREF, -.4, 1.45, hd + .02);
  for (let x = -hw + .5; x <= hw - 1.3; x += (f.w - 1.8) / 3) rb(g, .1, 2.3, .14, dark, x, 1.45, hd + .06, .02);
  rb(g, f.w - .8, .12, .16, dark, -.4, .35, hd + .07, .02); rb(g, f.w - .8, .12, .16, dark, -.4, 2.55, hd + .07, .02);
  rb(g, 1.1, 2.3, .1, dark, hw - .85, 1.15, hd + .06, .02); bx(g, .85, 1.9, .04, WINREF, hw - .85, 1.2, hd + .12);
  // awning
  const aw = new THREE.Mesh(BOX, stdMat({ map: stripeTex(f.awn[0], f.awn[1]), roughness: .8 }));
  aw.scale.set(f.w - .6, .06, 1.5); aw.position.set(0, 2.95, hd + .7); aw.rotation.x = .38; aw.castShadow = true; g.add(aw);
  const val = new THREE.Mesh(BOX, aw.material); val.scale.set(f.w - .6, .3, .04); val.position.set(0, 2.55, hd + 1.4); g.add(val);
  // sign
  const s = signMesh(f.sign, Math.min(f.w - 1, 7), .85, { w: 1024, h: 128, bg: f.signBg || '#16191d', fg: f.signFg || '#fff', size: 92 }); s.position.set(0, 3.85, hd + .03); g.add(s);
  for (let yy = 5.2; yy < h - .8; yy += 3) for (let x = -hw + 1.4; x <= hw - 1.2; x += 2.5) { decoWindow(g, x, yy, hd + .02, 1.1, 1.4, trim); decoWindow(g, x, yy, -hd - .02, 1.1, 1.4, trim, Math.PI); }
  for (let yy = 2.0; yy < h - .8; yy += 3) for (let z = -hd + 1.6; z <= hd - 1.6; z += 2.8) { decoWindow(g, hw + .02, yy, z, 1.0, 1.3, trim, Math.PI / 2); decoWindow(g, -hw - .02, yy, z, 1.0, 1.3, trim, -Math.PI / 2); }
  for (let x = -hw + 1.6; x <= hw - 1.6; x += 3) decoWindow(g, x, 2.0, -hd - .02, 1.1, 1.2, trim, Math.PI);
  rb(g, 1.0, 2.1, .08, dark, hw - 1.5, 1.05, -hd - .03, .02);
  for (const [ax, az] of [[-hw / 2, -hd / 3], [hw / 3, hd / 5]]) rb(g, 1.4, .9, 1.1, M('#c9ccd1', { tex: 'metal', m: .4, r: .5 }), ax, h + .75, az, .06);
  castBig(g);
  const d = { x: f.x, z: f.z, ang: f.ang };
  COLL.push(rectOBB(d, -hw, -hd, hw, hd));
  FOOTPRINTS.push(rectOBB(d, -hw - .5, -hd - .5, hw + .5, hd + 1.6));
}
function buildTrailerShell(f) {
  const y0 = ground(f.x, f.z);
  const g = new THREE.Group(); g.position.set(f.x, y0, f.z); g.rotation.y = f.ang; scene.add(g);
  const m = M(f.c, { tex: 'siding', sc: 1.2, r: .5, m: .2 }), trim = M('#e9e9e9', { tex: 'metal', r: .5 });
  rb(g, f.w, 2.5, f.d, m, 0, 1.75, 0, .25).castShadow = true;
  bx(g, f.w - .2, .5, f.d - .2, M('#bdb6a8', { tex: 'concrete' }), 0, .25, 0);
  rb(g, f.w + .1, .18, f.d + .1, trim, 0, 3.02, 0, .08);
  for (let x = -f.w / 2 + 1.4; x <= f.w / 2 - 1.2; x += 2.4) { if (Math.abs(x - f.door) < 1.2) continue; decoWindow(g, x, 2.0, f.d / 2 + .02, .9, .8, trim); }
  rb(g, .9, 2.0, .08, M('#c9ccd1', { tex: 'metal', m: .4 }), f.door, 1.5, f.d / 2 + .03, .03);
  for (let i = 0; i < 3; i++) rb(g, 1.2, .2, .35, M('#8b8580', { tex: 'concrete' }), f.door, .1 + i * .2, f.d / 2 + .9 - i * .3, .03);
  castBig(g);
  const d = { x: f.x, z: f.z, ang: f.ang };
  COLL.push(rectOBB(d, -f.w / 2, -f.d / 2, f.w / 2, f.d / 2));
  FOOTPRINTS.push(rectOBB(d, -f.w / 2 - 1, -f.d / 2 - 1, f.w / 2 + 1, f.d / 2 + 3));
}

// ================= PROPERTY DEFINITIONS =================
const DUMP = { minX: -142, maxX: -98, minZ: -160, maxZ: -124, zone: { minX: -120, maxX: -104, minZ: -148, maxZ: -132 } };
const TPARK = { minX: 64, maxX: 158, minZ: -160, maxZ: -126 };
const PARKAREA = { x: 0, z: 48, rx: 34, rz: 28 };
const PROPS = [
  { id: 'maple', name: '12 Maple Lane', num: '12', tier: 1, pay: 210, at: ['maple', .6, -1, 5], w: 12, d: 9, door: -2, out: '#e8c27a', roof: '#7b3f2f', inner: '#ddd3bd', floorC: '#9a7a58', label: true, chimney: true,
    inner_walls: [{ x1: 2, z1: -4.5, x2: 2, z2: 4.5, g: [[2, 1.1]] }, { x1: 2, z1: -.5, x2: 6, z2: -.5, g: [[4, 1.1]] }],
    furnish: [['sofa', -1.0, -1.5, 3], ['tv', -5.55, -1.5, 1], ['coffee', -3.2, -1.5, 1], ['rug', -3.2, -1.5, 1], ['shelf', -4, -4.25, 0], ['counter', 5.68, 1.5, 3], ['fridge', 5.6, 3.7, 3], ['dtable', 3.6, 2.9, 0], ['bed', 4.6, -3.4, 0]] },
  { id: 'trailer', name: 'Lot 4, Sunny Acres', num: '4', tier: 1, pay: 180, at: ['trailer', .6, -1, 3], w: 14, d: 5, h: 2.5, roofK: .12, door: 1, out: '#d3dde1', outTex: 'metal', roof: '#8d9aa1', inner: '#d6cba9', floorC: '#8a7e66', floorTex: 'tiles', label: true, mailC: '#b0412f',
    inner_walls: [{ x1: -3, z1: -2.5, x2: -3, z2: 2.5, g: [[0, 1.1]] }, { x1: 4, z1: -2.5, x2: 4, z2: 2.5, g: [[.5, 1.1]] }],
    furnish: [['bed', -5.2, -1.3, 0], ['sofa', .5, -1.95, 0], ['tv', -1.8, 2.15, 2], ['counter', 2.8, -2.15, 0], ['fridge', 6.5, -2.05, 0], ['stove', 5.3, -2.15, 0]] },
  { id: 'duplex', name: '8 South Rd', num: '8', tier: 2, pay: 430, at: ['south', .45, 1, 5], w: 12, d: 10, door: 3, out: '#9cc5a1', roof: '#3e4a5b', inner: '#e6dcc2', floorC: '#6f5a44', label: true,
    inner_walls: [{ x1: 0, z1: -5, x2: 0, z2: 5, g: [[2, 1.1]] }, { x1: -6, z1: -1, x2: 0, z2: -1, g: [[-3, 1.1]] }],
    furnish: [['sofa', 3, -4.4, 0], ['coffee', 3, -3.1, 0], ['tv', 5.75, -1.5, 3], ['armchair', 1.0, -1.5, 1], ['counter', 5.68, 2.6, 3], ['fridge', 5.6, 4.35, 3], ['dtable', -3, 2.6, 0], ['bed', -3.5, -3.8, 0], ['shelf', -5.75, 3.2, 1]] },
  { id: 'birch', name: '7 Oak St', num: '7', tier: 2, pay: 480, at: ['oak', .55, 1, 5], w: 14, d: 11, door: 0, out: '#b6d0e2', roof: '#55413a', inner: '#efe6d4', floorC: '#94714f', label: true, chimney: true,
    inner_walls: [{ x1: -7, z1: 0, x2: 7, z2: 0, g: [[-4, 1.2], [4, 1.2]] }, { x1: 0, z1: -5.5, x2: 0, z2: 0, g: [] }],
    furnish: [['sofa', -1.8, .55, 0], ['coffee', -1.8, 1.9, 0], ['tv', -6.65, 3, 1], ['counter', 6.6, 3.6, 3], ['fridge', 6.5, 1.0, 3], ['dtable', 3.6, 3.2, 0], ['bed', -3.5, -4.3, 0], ['wardrobe', -6.6, -1.5, 1], ['bed', 3.5, -4.3, 0], ['desk', 6.6, -1.4, 3]] },
  { id: 'elm', name: '31 Elm Court', num: '31', tier: 3, pay: 960, at: ['elm', .5, -1, 6], w: 16, d: 12, door: 0, out: '#f1e3cf', roof: '#4a5a6a', inner: '#dfe6e0', floorC: '#7a6650', label: true,
    inner_walls: [{ x1: -8, z1: 1, x2: 8, z2: 1, g: [[-5, 1.3], [1, 1.3], [5.5, 1.3]] }, { x1: -2, z1: -6, x2: -2, z2: 1, g: [] }, { x1: 3, z1: -6, x2: 3, z2: 1, g: [] }],
    furnish: [['sofa', -3.5, 1.55, 0], ['coffee', -3.5, 2.9, 0], ['armchair', -6.8, 3.6, 1], ['tv', -3.5, 5.6, 2], ['counter', 6, 5.6, 2], ['fridge', 7.55, 3.4, 3], ['dtable', 3.8, 3.4, 0], ['bed', -5, -4.85, 0], ['wardrobe', -7.6, -2, 1], ['shelf', .5, -5.75, 0], ['desk', -.6, -3.0, 1], ['bed', 5.5, -4.85, 0]] },
  { id: 'mansion', name: 'Hilltop Manor', num: '1', tier: 4, pay: 2200, x: 95, z: 111, ang: 0, w: 22, d: 16, h: 3.2, door: 0, doorW: 1.8, out: '#efe9df', outTex: 'plaster', roof: '#2f3b4a', inner: '#e9e2f0', floorC: '#5e4636', label: true, doorC: '#2f3b4a', chimney: true, path: 4,
    inner_walls: [{ x1: -11, z1: 0, x2: 11, z2: 0, g: [[-7.5, 1.3], [0, 2], [7.5, 1.3]] }, { x1: -4, z1: -8, x2: -4, z2: 0, g: [] }, { x1: 4, z1: -8, x2: 4, z2: 0, g: [] }, { x1: -5, z1: 0, x2: -5, z2: 8, g: [[4, 1.2]] }, { x1: 5, z1: 0, x2: 5, z2: 8, g: [[4, 1.2]] }],
    furnish: [['rug', 0, 4.6, 0], ['bigplant', -4.4, 7.4, 0], ['bigplant', 4.4, 7.4, 0], ['sofa', -8, .55, 0], ['coffee', -8, 1.9, 0], ['tv', -8, 7.65, 2], ['armchair', -10.4, 3.5, 1], ['dtable', 8, 4.4, 0], ['counter', 10.6, 1.4, 3], ['stove', 10.6, 3.0, 3], ['fridge', 10.55, 6.5, 3], ['bed', -7.5, -6.85, 0], ['wardrobe', -10.6, -3, 1], ['shelf', -2, -7.75, 0], ['shelf', -.9, -7.75, 0], ['pc', 2, -7.4, 0], ['bed', 7.5, -6.85, 0], ['aquarium', 10.6, -3, 3], ['arcade', -3.4, -1.0, 1]] },
];
PROPS.push(
  { id: 'motel', name: 'Lucky Star Motel, Rm 6', num: '6', tier: 2, pay: 520, crimeOnly: true, at: ['east', .35, -1, 4], w: 10, d: 7, door: -2, out: '#e8d4b0', outTex: 'plaster', roof: '#8b3a2e', inner: '#d8cfb8', floorC: '#7a5a4a', floorTex: 'fabric', label: true, mailC: '#8b3a2e',
    inner_walls: [{ x1: 2.5, z1: -3.5, x2: 2.5, z2: 3.5, g: [[1.8, 1.0]] }], furnish: [['bed', -2, -2.4, 0], ['tv', -4.55, .6, 1], ['armchair', .9, 1.9, 3], ['lamp', .9, -3.1, 0]] },
  { id: 'warehouse', name: 'Dockside Warehouse', num: 'D2', tier: 3, pay: 900, crimeOnly: true, at: ['north', .28, 1, 5], w: 18, d: 12, h: 4, door: 0, doorW: 1.8, out: '#8d9aa1', outTex: 'metal', roof: '#5d636a', roofK: .15, inner: '#a9a49a', floorC: '#8a857c', floorTex: 'concrete', label: true, mailC: '#5d636a',
    inner_walls: [{ x1: -9, z1: -2, x2: -4, z2: -2, g: [[-6.5, 1.1]] }, { x1: -4, z1: -6, x2: -4, z2: -2, g: [] }], furnish: [['desk', -6.5, -5.4, 0], ['shelf', -8.5, -3.2, 1], ['shelf', 8.5, -3, 3], ['shelf', 8.5, -1.7, 3], ['shelf', 8.5, -.4, 3], ['ochair', -6.5, -4.4, 2]] });
const PROP = Object.fromEntries(PROPS.map(p => [p.id, p]));
const HOME = { id: 'home', name: 'Your Apartment', at: ['main', .585, 1, 3], w: 14, d: 10, door: 4, out: '#b5694c', outTex: 'brick', roof: '#4a3b36', inMat: homeWallMat, floorMat: homeFloorMat, flat: true, stories: 3, trim: '#efe7da', doorC: '#2f6f5e',
  inner_walls: [{ x1: -7, z1: -1.5, x2: -3, z2: -1.5, g: [[-5, 1.0]] }, { x1: -3, z1: -5, x2: -3, z2: -1.5, g: [] }] };
const PARK = {};
for (const d of [...PROPS, HOME]) if (d.at) { const [id, fr, sd, sb] = d.at; Object.assign(d, alongRoad(id, fr, sd, sb, d.d)); d.path = sb + .2; }
