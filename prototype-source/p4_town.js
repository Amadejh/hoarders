
// ================= TOWN ASSEMBLY =================
const CLOUDS = [], SHOP_POINTS = [];
const CLOUD_M = () => M('#ffffff', { tex: null, emissive: '#ffffff', emissiveIntensity: .35, r: 1 });
const BILLBOARD = {};
function buildBillboard() {
  for (const [id, fr, sd] of [['main', .26, -1], ['main', .24, 1], ['main', .78, -1], ['east', .2, 1], ['main', .2, -1]]) {
    const p = alongRoad(id, fr, sd, 1.5, 1.2), o = obb(p.x, p.z, 4.6, 1.2, p.ang); if (!siteOK(o, .3)) continue;
    const g = new THREE.Group(); g.position.set(p.x, ground(p.x, p.z), p.z); g.rotation.y = p.ang; scene.add(g);
    const st = M('#4a4f57', { tex: 'metal', m: .5, r: .45 });
    for (const x of [-2.6, 2.6]) cy(g, .14, .16, 5, st, x, 2.5, -.2, 12);
    rb(g, 8.6, 4.4, .25, st, 0, 6.2, -.25, .05);
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 4.0), stdMat({ map: tex, roughness: .55, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0 })); pm.position.set(0, 6.2, -.11); g.add(pm);
    for (const x of [-2.4, 2.4]) { rb(g, .5, .12, .3, st, x, 8.55, .3, .04); bx(g, .4, .03, .2, LAMP_ON, x, 8.49, .3); }
    rb(g, 8.6, .12, .9, st, 0, 3.95, .2, .03);
    castBig(g); COLL.push(obb(p.x, p.z, 2.9, .4, p.ang)); FOOTPRINTS.push(o);
    Object.assign(BILLBOARD, { c, ctx: c.getContext('2d'), tex, mat: pm.material, pos: p }); return;
  }
}
const LAMP_ON = M('#fff3c4', { tex: null, emissive: '#ffd27a', emissiveIntensity: 0 });
function siteOK(o, roadM = .8) {
  if (Math.abs(o.x) > LIM - 10 || Math.abs(o.z) > LIM - 10) return false;
  for (const f of FOOTPRINTS) if (obbOverlap(o, f, .4)) return false;
  for (const [a, b] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const lx = a * o.hx, lz = b * o.hz, x = o.x + o.c * lx + o.s * lz, z = o.z - o.s * lx + o.c * lz;
    if (roadDist(x, z) < roadM) return false;
    if (riverDist(x, z) < RIVER_W / 2 + 6) return false;
    if (inRect(DUMP, x, z, 4) || inRect(TPARK, x, z, 2)) return false;
    if (((x - PARKAREA.x) / (PARKAREA.rx + 2)) ** 2 + ((z - PARKAREA.z) / (PARKAREA.rz + 2)) ** 2 < 1) return false;
    if (Math.hypot(x - HILL.x, z - HILL.z) < HILL.r0 + 4) return false;
    if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 4) return false;
  }
  return true;
}
const SHOPS = [
  ['TOOLDEPOT', '#ff8a1f', ['#ff8a1f', '#fff3e0'], '#e9e2d6', 'plaster'], ['PIZZA PETE', '#c43d2f', ['#c43d2f', '#f6efe2'], '#b5694c', 'brick'], ['SUDS LAUNDRY', '#2e86de', ['#2e86de', '#f2f7fb'], '#d9d2c4', 'plaster'],
  ['PAWN & GO', '#d9a441', ['#16191d', '#d9a441'], '#8f4e3a', 'brick'], ['BEAN CAFE', '#5b3a28', ['#2f6f5e', '#f3efe4'], '#c9a27c', 'brick'], ['CORNER MARKET', '#2f9e6a', ['#2f9e6a', '#f2f2ea'], '#a35a44', 'brick'],
  ['PHARMACY', '#2f9e6a', ['#2f9e6a', '#ffffff'], '#ece6da', 'plaster'],
  ['DINER', '#e5483b', ['#e5483b', '#fff7e6'], '#c8bba4', 'plaster'], ['BOOKS', '#3e4a5b', ['#3e4a5b', '#efe7d6'], '#9b5a46', 'brick'], ['FLOWERS', '#d8507a', ['#d8507a', '#fff0f5'], '#e8dfd0', 'plaster'],
];
async function buildTown() {
  setLoad('Paving roads…'); await tick(); buildRoads(); buildBridgesAndRiver(); buildGround();
  setLoad('Building houses…'); await tick();
  buildBuilding(HOME);
  { const s = signMesh('MAPLEWOOD APTS', 6, .9, { w: 1024, h: 150, bg: '#2f6f5e', fg: '#fff', size: 100 }); s.position.set(0, 3.45, HOME.d / 2 + .13); HOME.g.add(s); }
  // parking spot next to home
  { const [px, pz] = l2w(HOME, HOME.w / 2 + 2.9, HOME.d / 2 - 2.4); Object.assign(PARK, { x: px, z: pz, h: HOME.ang });
    const pad = new THREE.Mesh(BOX, M('#5d6067', { tex: 'asphalt' })); pad.scale.set(3.4, .06, HOME.d / 2 + HOME.path + 4); const [cx, cz] = l2w(HOME, HOME.w / 2 + 2.9, (HOME.d / 2 + HOME.path + 1) / 2 - .5); pad.position.set(cx, .05, cz); pad.rotation.y = PARK.h; pad.receiveShadow = true; scene.add(pad);
    for (const sd of [-1, 1]) { const ln = new THREE.Mesh(BOX, M('#f2f2f2', { tex: null })); ln.scale.set(.12, .07, 5.5); const [lx, lz] = l2w(HOME, HOME.w / 2 + 2.9 + sd * 1.6, HOME.d / 2 - 2.4); ln.position.set(lx, .06, lz); ln.rotation.y = PARK.h; scene.add(ln); }
    FOOTPRINTS.push(rectOBB(HOME, HOME.w / 2 + .4, -HOME.d / 2 + .5, HOME.w / 2 + 5.4, HOME.d / 2 + HOME.path + 1.5)); }
  PROPS.forEach(buildBuilding);
  // downtown storefronts along Main Street
  const main = ROAD.main; let shopI = 0;
  const tryShop = (frac, side, first) => {
    const sh = SHOPS[shopI % SHOPS.length], w = first ? 15 : rand(9.5, 13), d = rand(10, 13), h = first ? 6.4 : pick([6.4, 6.4, 9.4, 12.4]);
    const p = alongRoad('main', frac, side, .3, d), o = obb(p.x, p.z, w / 2 + .5, d / 2 + 1, p.ang);
    if (!siteOK(o, .2)) return false;
    buildShop({ ...p, w, d, h, sign: sh[0], signBg: sh[1], awn: sh[2], c: sh[3], tex: sh[4] }); shopI++; return true;
  };
  const placeSpecial = (name, type, fr0, sd, bg, awn, c, tex, w = 12) => { for (let k = 0; k < 40; k++) { const fr = fr0 + (k % 2 ? 1 : -1) * Math.floor((k + 1) / 2) * .007, d = 11, p = alongRoad('main', fr, sd, .3, d), o = obb(p.x, p.z, w / 2 + .5, d / 2 + 1, p.ang); if (!siteOK(o, .2)) continue; buildShop({ ...p, w, d, h: 6.4, sign: name, signBg: bg, awn, c, tex }); const [dx, dz] = l2w(p, w / 2 - .85, d / 2 + 1.1); SHOP_POINTS.push({ type, name, x: dx, z: dz }); return; } };
  placeSpecial('TOOLDEPOT', 'tooldepot', .5, -1, '#ff8a1f', ['#ff8a1f', '#fff3e0'], '#e9e2d6', 'plaster', 15);
  placeSpecial('THREADS', 'threads', .45, 1, '#16191d', ['#16191d', '#f2c230'], '#d9cbe8', 'plaster');
  placeSpecial('BARBER', 'barber', .62, -1, '#16191d', ['#c0392b', '#f4f4f4'], '#e3d8c3', 'plaster');
  for (let fr = .31; fr < .72; fr += 12 / main.S.L) for (const sd of [-1, 1]) tryShop(fr + rand(-.004, .004), sd, false);
  // residential fillers
  setLoad('Planting the suburbs…'); await tick();
  const resRoads = ['maple', 'lake', 'elm', 'oak', 'market', 'south', 'ring', 'east', 'north', 'dump', 'main', 'park'];
  for (const id of resRoads) {
    const r = ROAD[id];
    for (let s = 8; s < r.S.L - 6; s += rand(17, 24)) for (const sd of [-1, 1]) {
      const w = rand(8.5, 12), d = rand(7.5, 10), sb = rand(4, 7), frac = s / r.S.L;
      const p = alongRoad(id, frac, sd, sb, d); const o = obb(p.x, p.z, w / 2 + 1, d / 2 + 1, p.ang);
      const ext = rectOBB(p, -w / 2 - 1, -d / 2 - 1, w / 2 + 1, d / 2 + sb + 1);
      if (!siteOK(ext, .4)) continue;
      const two = Math.random() < .3;
      buildHouseShell({ ...p, w, d, h: two ? 5.6 : 3, stories: two ? 2 : 1, c: pick(HOUSE_COLS), roof: pick(ROOF_COLS), tex: Math.random() < .2 ? 'brick' : 'siding', door: rand(-w / 4, w / 4), porch: Math.random() < .45, fence: Math.random() < .35, path: sb + .2 });
    }
  }
  buildTrailerPark(); buildDump(); buildParkArea(); buildBillboard();
  setLoad('Growing trees…'); await tick(); buildDecor();
}
function buildTrailerPark() {
  const cols = ['#d3dde1', '#e8dcc0', '#c9d6c3', '#e3c7b8', '#d6d0e8'];
  for (const fr of [.12, .3, .45, .78, .93]) {
    const w = rand(11, 14), d = 4.6, p = alongRoad('trailer', fr, -1, 3, d); const o = obb(p.x, p.z, w / 2 + 1, d / 2 + 1.5, p.ang);
    if (FOOTPRINTS.some(f => obbOverlap(o, f, .5))) continue;
    buildTrailerShell({ ...p, w, d, c: pick(cols), door: rand(-2, 2) });
  }
  // junk piles & washing lines
  for (let i = 0; i < 14; i++) {
    const x = rand(TPARK.minX + 4, TPARK.maxX - 4), z = rand(-158, -136); if (FOOTPRINTS.some(f => inOBB(f, x, z, 1))) continue;
    const y = ground(x, z);
    if (Math.random() < .5) { for (let k = 0; k < 4; k++) { const b = rb(scene, rand(.4, .9), rand(.3, .7), rand(.4, .9), M(pick(['#b98d5a', '#5a5e66', '#8b5a33', '#2f6f45']), { tex: 'noise' }), x + rand(-.8, .8), y + .3, z + rand(-.8, .8), .04); b.rotation.y = rand(0, 3); b.castShadow = true; } }
    else { const t = mesh(TO(.34, .12, 10, 22), M('#1f2124', { tex: null, r: .8 }), x, y + .12, z); t.rotation.x = Math.PI / 2; t.castShadow = true; scene.add(t); }
  }
}
function buildDump() {
  const fence = M('#9aa0a6', { tex: 'metal', m: .5, r: .5 }), post = M('#5d636a', { tex: 'metal', m: .5, r: .45 });
  const seg = (x1, z1, x2, z2) => {
    const L = Math.hypot(x2 - x1, z2 - z1), horiz = Math.abs(z1 - z2) < .01;
    bx(scene, horiz ? L : .06, 1.9, horiz ? .06 : L, fence, (x1 + x2) / 2, 1.05, (z1 + z2) / 2).castShadow = true;
    bx(scene, horiz ? L : .08, .08, horiz ? .08 : L, post, (x1 + x2) / 2, 2.05, (z1 + z2) / 2);
    for (let s = 0; s <= L; s += 3) { const px = horiz ? Math.min(x1, x2) + s : x1, pz = horiz ? z1 : Math.min(z1, z2) + s; cy(scene, .07, .07, 2.3, post, px, 1.15, pz, 8).castShadow = true; }
    COLL.push(obb((x1 + x2) / 2, (z1 + z2) / 2, horiz ? L / 2 : .1, horiz ? .1 : L / 2, 0));
  };
  const { minX, maxX, minZ, maxZ } = DUMP;
  seg(minX, minZ, maxX, minZ); seg(minX, maxZ, maxX, maxZ); seg(minX, minZ, minX, maxZ);
  seg(maxX, minZ, maxX, -146); seg(maxX, -134, maxX, maxZ);
  const flo = bx(scene, maxX - minX, .05, maxZ - minZ, M('#8d8270', { tex: 'dirt' }), (minX + maxX) / 2, .03, (minZ + maxZ) / 2); flo.receiveShadow = true;
  const z = DUMP.zone;
  const zm = new THREE.Mesh(new THREE.PlaneGeometry(z.maxZ - z.minZ, z.maxX - z.minX), stdMat({ map: textTex('UNLOAD HERE', { w: 1024, h: 1024, bg: '#f2c230', fg: '#16191d', size: 150 }), roughness: .8 }));
  zm.rotation.x = -Math.PI / 2; zm.rotation.z = -Math.PI / 2; zm.position.set((z.minX + z.maxX) / 2, .07, (z.minZ + z.maxZ) / 2); zm.receiveShadow = true; scene.add(zm);
  const gs = new THREE.Group(); gs.position.set(maxX + .2, 0, -140); gs.rotation.y = Math.PI / 2; scene.add(gs);
  cy(gs, .18, .18, 5.2, post, -6.6, 2.6, 0, 12); cy(gs, .18, .18, 5.2, post, 6.6, 2.6, 0, 12);
  const s = signMesh('CITY DUMP', 12.6, 1.5, { w: 1024, h: 128, bg: '#2f9e6a', fg: '#fff', size: 100 }); s.position.set(0, 4.5, .2); gs.add(s);
  const s2 = s.clone(); s2.rotation.y = Math.PI; s2.position.z = -.2; gs.add(s2); shadowAll(gs);
  const tc = ['#6e6455', '#5c5446', '#7d6f5c', '#4f4a42', '#8a7a62'];
  for (let i = 0; i < 8; i++) {
    const x = rand(-138, -112), zz = rand(-157, -150) + (i % 2 ? 0 : 3), r = rand(3, 5);
    const m = mesh(blobGeo(i, .2, 20, 14), M(pick(tc), { tex: 'dirt' }), x, -r * .15, zz, r * 1.2, r * .55, r); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    for (let k = 0; k < 14; k++) { const ang = rand(0, 6.28), rr = rand(.2, .9); const b = rb(scene, rand(.3, .8), rand(.3, .7), rand(.3, .8), M(pick(['#b98d5a', '#1f2326', '#e6e1d3', '#c0392b', '#2e86de', '#7f8c8d']), { tex: 'noise' }), x + Math.cos(ang) * r * rr * 1.1, r * .45 * (1 - rr * .8), zz + Math.sin(ang) * r * rr * .8, .05); b.rotation.set(rand(0, 3), rand(0, 3), 0); b.castShadow = true; }
    COLL.push(obb(x, zz, r * 1.0, r * .8, 0));
  }
  for (let i = 0; i < 4; i++) {
    const x = -138 + i * 3.4, zz = -128;
    const g = new THREE.Group(); g.position.set(x, 0, zz); scene.add(g);
    const c = M(pick(['#2f7a4a', '#2e5e9a']), { tex: 'metal', m: .4, r: .5 });
    rb(g, 2.6, 1.4, 1.6, c, 0, .85, 0, .08); rb(g, 2.7, .1, 1.7, M('#22262b', { tex: 'noise' }), 0, 1.6, .02, .03).rotation.x = -.12;
    for (const sd of [-1, 1]) cy(g, .1, .1, .08, '#222', sd * 1.1, .12, .7).rotation.x = Math.PI / 2;
    shadowAll(g); COLL.push(obb(x, zz, 1.35, .85, 0));
  }
  buildHouseShell({ x: -132, z: -138, ang: Math.PI / 2, w: 6, d: 5, h: 2.8, c: '#e9e4d8', roof: '#2f9e6a', flat: true, door: 0, path: .5 });
  const bd = new THREE.Group(); bd.position.set(-124, 0, -141); bd.rotation.y = .6; scene.add(bd);
  const yel = M('#f2b51d', { tex: 'metal', m: .3, r: .5 });
  rb(bd, 2.2, 1.2, 3, yel, 0, 1.1, 0, .12); rb(bd, 1.6, 1.3, 1.4, yel, 0, 2.25, -.5, .1); rb(bd, 1.5, .9, 1.2, M('#33495e', { tex: null, r: .1, m: .3 }), 0, 2.3, -.5, .06);
  for (const sd of [-1, 1]) { rb(bd, .6, .8, 3.4, M('#2a2d31', { tex: 'noise' }), sd * 1.2, .4, 0, .3); }
  rb(bd, 3.0, 1.1, .25, M('#c99a14', { tex: 'metal', m: .4 }), 0, .6, 2.1, .05);
  shadowAll(bd); COLL.push(obb(-124, -141, 1.8, 2.3, .6));
}
function bench(x, z, ang) {
  const g = new THREE.Group(); g.position.set(x, ground(x, z), z); g.rotation.y = ang; scene.add(g);
  const w = M('#8b5a33', { tex: 'wood', sc: 1 }), m = M('#2b2f36', { tex: 'metal', m: .6, r: .4 });
  for (let i = 0; i < 3; i++) rb(g, 1.8, .05, .12, w, 0, .45, -.12 + i * .14, .015);
  for (let i = 0; i < 2; i++) rb(g, 1.8, .11, .04, w, 0, .7 + i * .16, -.24, .015);
  for (const sd of [-1, 1]) { rb(g, .06, .45, .45, m, sd * .8, .22, 0, .02); rb(g, .06, .5, .05, m, sd * .8, .65, -.25, .02); }
  shadowAll(g); COLL.push(obb(x, z, .9, .3, ang));
}
function buildParkArea() {
  const gravel = M('#d6c8aa', { tex: 'dirt' });
  const paths = [[[0, 14.5], [-6, 28], [-14, 42]], [[-40, 48], [-26, 46], [-14, 42]], [[-14, 42], [-12, 60], [-6, 81]], [[-14, 42], [2, 36], [24, 30], [38, 40]]];
  for (const pts of paths) { const S = sampleCurve(pts, 1.2); const m = new THREE.Mesh(stripGeo(S, -1.3, 1.3, (x, z) => Math.max(rawH(x, z), 0) + .05), gravel); m.receiveShadow = true; scene.add(m); }
  // fountain
  const f = new THREE.Group(); f.position.set(-14, 0, 42); scene.add(f);
  const stone = M('#cfc8b9', { tex: 'concrete' });
  cy(f, 2.7, 2.8, .55, stone, 0, .27, 0, 32); cy(f, 2.4, 2.4, .1, stdMat({ color: '#4aa3b5', roughness: .05, metalness: .2 }), 0, .5, 0, 32);
  cy(f, .3, .4, 1.6, stone, 0, 1.2, 0, 16); cy(f, 1.1, .5, .35, stone, 0, 2.0, 0, 24); cy(f, .95, .95, .05, stdMat({ color: '#4aa3b5', roughness: .05 }), 0, 2.15, 0, 24); sp(f, .25, stone, 0, 2.45, 0);
  shadowAll(f); COLL.push(obb(-14, 42, 2.7, 2.7, 0));
  // benches
  for (const [x, z, a] of [[-6.5, 31, -.4], [-21, 41, Math.PI / 2 + .2], [-12, 54, Math.PI], [8, 36, 2.6], [20, 32, 2.8], [-27, 47.5, Math.PI]]) bench(x, z, a);
  // playground
  const pg = new THREE.Group(); pg.position.set(-22, 0, 62); pg.rotation.y = .4; scene.add(pg);
  const red = M('#e5483b', { tex: 'metal', m: .3, r: .4 }), blu = M('#2e86de', { tex: 'metal', m: .3, r: .4 }), yel = M('#f2c230', { tex: 'metal', m: .3, r: .4 });
  rb(pg, 1.6, .12, 1.6, M('#8b5a33', { tex: 'wood' }), 0, 1.5, 0, .02); for (const [x, z] of [[-.75, -.75], [.75, -.75], [-.75, .75], [.75, .75]]) cy(pg, .06, .06, 2.4, blu, x, 1.2, z, 10);
  rb(pg, 1.7, .9, 1.7, red, 0, 2.6, 0, .05).rotation.y = Math.PI / 4;
  const sl = rb(pg, .7, .06, 2.8, yel, 0, .82, 2.0, .03); sl.rotation.x = .55;
  for (let i = 0; i < 5; i++) rb(pg, .6, .05, .1, blu, 0, .25 + i * .28, -1.0 - i * .02, .02);
  shadowAll(pg); COLL.push(obb(-22, 62, 1.2, 2.2, .4));
  const sw = new THREE.Group(); sw.position.set(-4, 0, 70); sw.rotation.y = -.2; scene.add(sw);
  for (const sd of [-1, 1]) { const a = cy(sw, .06, .06, 2.6, red, sd * 1.6, 1.2, -.5, 10); a.rotation.x = .2; const b = cy(sw, .06, .06, 2.6, red, sd * 1.6, 1.2, .5, 10); b.rotation.x = -.2; }
  cy(sw, .07, .07, 3.4, red, 0, 2.45, 0, 10).rotation.z = Math.PI / 2;
  for (const sd of [-.7, .7]) { cy(sw, .01, .01, 1.8, '#888', sd - .2, 1.5, 0, 4); cy(sw, .01, .01, 1.8, '#888', sd + .2, 1.5, 0, 4); rb(sw, .5, .05, .2, M('#2b2f36', { tex: null }), sd, .6, 0, .02); }
  shadowAll(sw); COLL.push(obb(-4, 70, 1.8, .7, -.2));
  // flower beds
  for (const [x, z] of [[-2, 24], [-28, 38], [-18, 52]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    rb(g, 3, .3, 1.4, M('#a9a49a', { tex: 'concrete' }), 0, .15, 0, .05); bx(g, 2.8, .05, 1.2, M('#5a4030', { tex: 'dirt' }), 0, .3, 0);
    for (let i = 0; i < 18; i++) { sp(g, .09, M(pick(['#e5483b', '#f2c230', '#d8507a', '#ffffff', '#8e44ad']), { tex: null }), rand(-1.3, 1.3), .42, rand(-.55, .55)); cy(g, .01, .01, .15, '#3f7a3a', 0, .35, 0, 3); }
    shadowAll(g); COLL.push(obb(x, z, 1.5, .7, 0));
  }
  const sgn = signMesh('MAPLEWOOD PARK', 3.2, .6, { w: 512, h: 96, bg: '#2f6f5e', fg: '#fff', size: 56 }); sgn.position.set(3, 1.4, 16.6); scene.add(sgn);
  rb(scene, .12, 1.7, .12, M('#5e3d27', { tex: 'wood' }), 1.5, .85, 16.55, .02); rb(scene, .12, 1.7, .12, M('#5e3d27', { tex: 'wood' }), 4.5, .85, 16.55, .02);
}
// trees, bushes, lamps, cars, hydrants
const LEAF = ['#5f9e4a', '#6aa84f', '#4f8f45', '#7cb35a', '#3f7d45'].map(c => M(c, { tex: 'grass', sc: 1.6, r: .9 }));
const PINE = ['#2f6f45', '#3a7d4e', '#285e3c'].map(c => M(c, { tex: 'grass', sc: 1.6, r: .9 }));
const BARK = M('#6b4a32', { tex: 'wood', sc: .8 });
function tree(x, z, s = rand(.85, 1.35), pine = Math.random() < .3) {
  const y = ground(x, z); const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rand(0, 6.28); scene.add(g);
  if (pine) { cy(g, .14 * s, .24 * s, 1.6 * s, BARK, 0, .8 * s, 0, 10); const c = pick(PINE); for (let i = 0; i < 3; i++) g.add(mesh(CO((1.6 - i * .4) * s, (2.0 - i * .25) * s, 14), c, 0, (2.0 + i * 1.05) * s, 0)); }
  else {
    cy(g, .15 * s, .27 * s, 2.6 * s, BARK, 0, 1.3 * s, 0, 10);
    const br = cy(g, .07 * s, .1 * s, 1.2 * s, BARK, .35 * s, 2.3 * s, 0, 8); br.rotation.z = -.7;
    const c = pick(LEAF);
    g.add(mesh(blobGeo(randi(1, 6), .14, 13, 9), c, 0, 3.2 * s, 0, 1.6 * s, 1.35 * s, 1.6 * s));
    g.add(mesh(blobGeo(randi(1, 6), .14, 13, 9), c, .9 * s, 2.7 * s, .3 * s, 1.05 * s, .9 * s, 1.05 * s));
    g.add(mesh(blobGeo(randi(1, 6), .14, 13, 9), c, -.7 * s, 3.6 * s, -.4 * s, 1.0 * s, .85 * s, 1.0 * s));
  }
  shadowAll(g); COLL.push(obb(x, z, .3, .3, 0));
}
function buildDecor() {
  const okSpot = (x, z, m = 1.5) => !FOOTPRINTS.some(f => inOBB(f, x, z, m)) && !inRect(DUMP, x, z, 3) && !inRect(TPARK, x, z, 1) && riverDist(x, z) > RIVER_W / 2 + 3 && Math.hypot(x - POND.x, z - POND.z) > POND.r + 3 && Math.abs(x) < LIM - 3 && Math.abs(z) < LIM - 3;
  // park trees
  for (let i = 0; i < 30; i++) { const a = rand(0, 6.28), r = Math.sqrt(Math.random()); const x = PARKAREA.x + Math.cos(a) * r * (PARKAREA.rx - 3), z = PARKAREA.z + Math.sin(a) * r * (PARKAREA.rz - 3); if (roadDist(x, z) > 3 && okSpot(x, z) && !blocked(x, z, 1.5)) tree(x, z); }
  // town & forest
  let n = 0;
  for (let i = 0; i < 4000 && n < 330; i++) {
    const x = rand(-LIM + 4, LIM - 4), z = rand(-LIM + 4, LIM - 4);
    const forest = z < -118 || Math.abs(x) > 140 || z > 145;
    if (!forest && Math.random() < .6) continue;
    if (roadDist(x, z) < 3.5 || !okSpot(x, z) || blocked(x, z, 1.2)) continue;
    if (((x - PARKAREA.x) / PARKAREA.rx) ** 2 + ((z - PARKAREA.z) / PARKAREA.rz) ** 2 < 1.1) continue;
    if (Math.hypot(x - HILL.x, z - HILL.z) < HILL.r0) continue;
    tree(x, z, rand(.85, 1.4), forest ? Math.random() < .55 : Math.random() < .25); n++;
  }
  // bushes
  for (let i = 0; i < 260; i++) {
    const x = rand(-LIM + 4, LIM - 4), z = rand(-LIM + 4, LIM - 4); if (roadDist(x, z) < 2.6 || !okSpot(x, z, .3) || blocked(x, z, .8)) continue;
    const b = mesh(blobGeo(randi(1, 6), .2, 12, 9), pick(LEAF), x, ground(x, z) + .25, z, rand(.45, .8), rand(.35, .55), rand(.45, .8)); b.castShadow = true; b.receiveShadow = true; scene.add(b);
  }
  // street lamps
  const pole = M('#3b3f46', { tex: 'metal', m: .6, r: .4 });
  for (const r of ROADS) {
    if (r.dirt) continue; let k = 0;
    for (let s = 10; s < r.S.L - 5; s += 30) {
      const p = r.S[Math.round(s / r.S.L * (r.S.length - 1))], sd = (k++ % 2) ? 1 : -1, o = r.hw + 1.7;
      const x = p.x - p.tz * sd * o, z = p.z + p.tx * sd * o;
      if (roadDist(x, z, r.i) < 1.5 || FOOTPRINTS.some(f => inOBB(f, x, z, .3)) || BRIDGES.some(b => inOBB(b, x, z, 1))) continue;
      const g = new THREE.Group(); g.position.set(x, baseH(x, z) + .12, z); g.rotation.y = Math.atan2(p.tz * sd, -p.tx * sd); scene.add(g);
      LAMPS.push({ x: x + Math.cos(g.rotation.y) * 1.25, y: g.position.y + 4.71, z: z - Math.sin(g.rotation.y) * 1.25 });
      cy(g, .09, .12, .3, pole, 0, .15, 0, 12); cy(g, .06, .07, 4.8, pole, 0, 2.5, 0, 10);
      const arm = cy(g, .04, .04, 1.4, pole, .6, 4.85, 0, 8); arm.rotation.z = Math.PI / 2;
      rb(g, .6, .16, .32, pole, 1.25, 4.8, 0, .06); bx(g, .46, .03, .24, LAMP_ON, 1.25, 4.71, 0);
      shadowAll(g); COLL.push(obb(x, z, .15, .15, 0));
    }
  }
  // hydrants
  for (let i = 0; i < 18; i++) { const r = pick(ROADS.filter(q2 => !q2.dirt)), p = pick(r.S), sd = Math.random() < .5 ? 1 : -1, o = r.hw + .6, x = p.x - p.tz * sd * o, z = p.z + p.tx * sd * o; if (roadDist(x, z, r.i) < 1 || BRIDGES.some(b => inOBB(b, x, z, 1))) continue; const g = new THREE.Group(); g.position.set(x, baseH(x, z) + .12, z); scene.add(g); const rd = M('#c8372d', { tex: 'metal', m: .3, r: .45 }); cy(g, .13, .15, .55, rd, 0, .28, 0, 14); sp(g, .13, rd, 0, .56, 0, 1, .6, 1); cy(g, .05, .05, .42, rd, 0, .38, 0, 10).rotation.z = Math.PI / 2; cy(g, .17, .17, .06, rd, 0, .05, 0, 14); shadowAll(g); COLL.push(obb(x, z, .18, .18, 0)); }
  // parked cars
  let cars = 0;
  for (let i = 0; i < 200 && cars < 18; i++) {
    const r = pick(ROADS.filter(q2 => !q2.dirt && q2.id !== 'hill')), p = pick(r.S), sd = Math.random() < .5 ? 1 : -1, o = r.hw - 1.25;
    const x = p.x - p.tz * sd * o, z = p.z + p.tx * sd * o;
    if (roadDist(x, z, r.i) < 4 || BRIDGES.some(b => inOBB(b, x, z, 4)) || blocked(x, z, 3) || Math.hypot(x - PARK.x, z - PARK.z) < 12) continue;
    buildCar(x, z, Math.atan2(p.tx, p.tz) + (sd > 0 ? 0 : Math.PI)); cars++;
  }
  // clouds
  for (let i = 0; i < 34; i++) {
    const c = new THREE.Group(); c.position.set(rand(-260, 260), rand(70, 100), rand(-260, 260));
    const cm = CLOUD_M();
    for (let k = 0; k < 5; k++) c.add(mesh(blobGeo(k + 1, .12, 12, 8), cm, rand(-10, 10), rand(-1.5, 1.5), rand(-5, 5), rand(5, 9), rand(3, 4.5), rand(4, 7)));
    c.userData.v = rand(.6, 1.4); scene.add(c); CLOUDS.push(c);
  }
}
// ================= STATIC MERGING =================
function meshChunks(o, mtx) {
  const g0 = o.geometry, g = g0.index ? g0.toNonIndexed() : g0.clone(); g.applyMatrix4(mtx);
  const P = g.attributes.position.array, N = g.attributes.normal.array;
  if (!Array.isArray(o.material)) return [{ m: o.material, P, N }];
  return g.groups.map(gr => ({ m: o.material[gr.materialIndex], P: P.slice(gr.start * 3, (gr.start + gr.count) * 3), N: N.slice(gr.start * 3, (gr.start + gr.count) * 3) }));
}
function mergeInto(parent, meshes, ia) {
  parent.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(parent.matrixWorld).invert(), mtx = new THREE.Matrix4();
  const B = new Map(), done = [];
  for (const o of meshes) {
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (o.userData.noMerge || o.userData.screen || mats.some(m => m.map || m.transparent || !m.visible || m.vertexColors || !m.isMeshStandardMaterial) || !o.geometry.attributes.normal) continue;
    mtx.multiplyMatrices(inv, o.matrixWorld);
    for (const c of meshChunks(o, mtx)) {
      const k = c.m.uuid + (o.castShadow ? 1 : 0);
      if (!B.has(k)) B.set(k, { m: c.m, cast: o.castShadow, P: [], N: [], n: 0 });
      const b = B.get(k); b.P.push(c.P); b.N.push(c.N); b.n += c.P.length;
    }
    done.push(o);
  }
  const out = [];
  for (const b of B.values()) {
    const P = new Float32Array(b.n), N = new Float32Array(b.n); let off = 0;
    b.P.forEach((p, i) => { P.set(p, off); N.set(b.N[i], off); off += p.length; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.computeBoundingSphere(); g.computeBoundingBox();
    const m = new THREE.Mesh(g, b.m); m.castShadow = b.cast; m.receiveShadow = true; if (ia) m.userData.ia = ia; parent.add(m); out.push(m);
  }
  for (const o of done) o.parent.remove(o);
  return { out, done };
}
function mergeWorld() {
  for (const d of [...PROPS, HOME]) {
    const list = []; d.g.traverse(o => { if (o.isMesh) list.push(o); });
    const r = mergeInto(d.g, list, { type: 'wall' }), ds = new Set(r.done);
    for (let i = RAY_STATIC.length - 1; i >= 0; i--) if (ds.has(RAY_STATIC[i])) RAY_STATIC.splice(i, 1);
    RAY_STATIC.push(...r.out);
  }
  const skip = new Set([...PROPS.map(d => d.g), HOME.g, ...CLOUDS, ...PART.map(p => p.m), beam, beamTop, camera, sky]);
  const list = [];
  for (const top of scene.children) { if (skip.has(top)) continue; top.traverse(o => { if (o.isMesh) list.push(o); }); }
  mergeInto(scene, list);
  // big merged meshes: split shadow casting cost is fine; keep frustum culling off issues away
}

