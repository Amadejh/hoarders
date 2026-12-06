
// ================= HUMANS =================
function lathe(pts, seg = 18) { return new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg); }
function limbGeo(r1, r2, len, seg = 12) {
  return geo(`limb${r1},${r2},${len},${seg}`, () => {
    const pts = [];
    for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i / 5 * Math.PI / 2; pts.push([Math.max(.0005, Math.cos(a) * r2), -len + Math.sin(a) * r2]); }
    for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; pts.push([Math.max(.0005, Math.cos(a) * r1), Math.sin(a) * r1]); }
    return lathe(pts, seg);
  });
}
const TORSO_M = [[0, .88], [.12, .89], [.16, .93], [.165, 1.0], [.155, 1.08], [.15, 1.14], [.165, 1.24], [.185, 1.33], [.195, 1.4], [.18, 1.46], [.13, 1.51], [.06, 1.535], [0, 1.54]];
const TORSO_F = [[0, .88], [.13, .89], [.176, .95], [.168, 1.02], [.138, 1.1], [.128, 1.15], [.15, 1.25], [.168, 1.31], [.163, 1.4], [.15, 1.46], [.11, 1.51], [.05, 1.535], [0, 1.54]];
const HEAD_P = [[0, 0], [.03, .002], [.058, .018], [.077, .05], [.089, .09], [.095, .13], [.094, .165], [.085, .2], [.065, .228], [.035, .244], [0, .248]];
const torsoGeo = f => geo('torso' + f, () => lathe(f ? TORSO_F : TORSO_M, 22));
const headGeo = () => geo('head', () => lathe(HEAD_P, 24));
const SKIN_TONES = ['#f6d3b8', '#eec29e', '#d9a47e', '#c68863', '#a86f4c', '#7a4a2f', '#5a3522'];
const HAIR_COLS = ['#1a1410', '#3b2414', '#6b4226', '#a8743f', '#d8b26e', '#e8d7a8', '#9a9a9a', '#b5502a', '#7a2d6e', '#2e5e9a'];
const EYE_COLS = ['#4a3020', '#2e5e9a', '#3f7a3a', '#6b5a3a', '#1a1a1a'];
const CLOTH_COLS = ['#e74c3c', '#c0392b', '#3498db', '#2e5e9a', '#2ecc71', '#2f6f45', '#f39c12', '#f2c230', '#9b59b6', '#1abc9c', '#ecf0f1', '#9aa0a6', '#2c3e50', '#16191d', '#7f6a52', '#d8507a', '#556b2f', '#8b4513', '#b5a27a'];
const HAIRSTYLES = { short: ['Short Crop', 45], buzz: ['Buzz Cut', 30], sidepart: ['Side Part', 60], long: ['Long', 70], pony: ['Ponytail', 65], bun: ['Top Bun', 65], curly: ['Curls', 80], mohawk: ['Mohawk', 90], mullet: ['Mullet', 75], bald: ['Shaved', 25] };
const BEARDS = { none: ['Clean shave', 15], stubble: ['Stubble', 20], goatee: ['Goatee', 25], mustache: ['Mustache', 25], full: ['Full Beard', 35] };
const CLOTHES = [
  { id: 'tee', cat: 'top', n: 'Basic Tee', p: 25 }, { id: 'longtee', cat: 'top', n: 'Long Sleeve', p: 35 }, { id: 'polo', cat: 'top', n: 'Polo Shirt', p: 45 }, { id: 'tank', cat: 'top', n: 'Tank Top', p: 20 },
  { id: 'hoodie', cat: 'top', n: 'Hoodie', p: 60 }, { id: 'jacket', cat: 'top', n: 'Work Jacket', p: 90 }, { id: 'hazmat', cat: 'top', n: 'Hazmat Suit', p: 250 },
  { id: 'jeans', cat: 'pants', n: 'Jeans', p: 40 }, { id: 'joggers', cat: 'pants', n: 'Joggers', p: 45 }, { id: 'cargo', cat: 'pants', n: 'Cargo Pants', p: 55 }, { id: 'shorts', cat: 'pants', n: 'Shorts', p: 30 },
  { id: 'sneakers', cat: 'shoes', n: 'Sneakers', p: 50 }, { id: 'boots', cat: 'shoes', n: 'Work Boots', p: 85 }, { id: 'slides', cat: 'shoes', n: 'Slides', p: 20 },
  { id: 'cap', cat: 'hat', n: 'Baseball Cap', p: 25 }, { id: 'beanie', cat: 'hat', n: 'Beanie', p: 20 }, { id: 'bucket', cat: 'hat', n: 'Bucket Hat', p: 30 }, { id: 'hardhat', cat: 'hat', n: 'Hard Hat', p: 40 },
  { id: 'round', cat: 'glasses', n: 'Round Glasses', p: 60 }, { id: 'square', cat: 'glasses', n: 'Square Frames', p: 55 }, { id: 'shades', cat: 'glasses', n: 'Sunglasses', p: 45 }, { id: 'aviator', cat: 'glasses', n: 'Aviators', p: 90 },
  { id: 'chain', cat: 'acc', n: 'Gold Chain', p: 300 }, { id: 'watch', cat: 'acc', n: 'Wristwatch', p: 150 }, { id: 'earrings', cat: 'acc', n: 'Earrings', p: 80 }, { id: 'backpack', cat: 'acc', n: 'Backpack', p: 70 }, { id: 'mask', cat: 'acc', n: 'Respirator', p: 120 },
];
const CLOTHMAP = Object.fromEntries(CLOTHES.map(c => [c.id, c]));
const defaultLook = () => ({ body: 'm', height: 1, skin: '#d9a47e', eyes: '#4a3020', hair: 'short', hairC: '#3b2414', beard: 'none', top: 'tee', topC: '#2f6f45', pants: 'jeans', pantsC: '#2e5e9a', shoes: 'sneakers', shoesC: '#ecf0f1', hat: null, hatC: '#16191d', glasses: null, acc: [] });
function randomLook() {
  const f = Math.random() < .5;
  return {
    body: f ? 'f' : 'm', height: rand(.94, 1.05), skin: pick(SKIN_TONES), eyes: pick(EYE_COLS),
    hair: f ? pick(['long', 'pony', 'bun', 'curly', 'short', 'sidepart']) : pick(['short', 'buzz', 'sidepart', 'curly', 'bald', 'mullet', 'short']), hairC: pick(HAIR_COLS.slice(0, 8)),
    beard: f ? 'none' : pick(['none', 'none', 'stubble', 'full', 'mustache', 'goatee']), top: pick(['tee', 'tee', 'longtee', 'polo', 'hoodie', 'jacket', 'tank']), topC: pick(CLOTH_COLS),
    pants: pick(['jeans', 'jeans', 'joggers', 'cargo', 'shorts']), pantsC: pick(['#2e5e9a', '#2c3e50', '#16191d', '#7f6a52', '#9aa0a6', '#556b2f', '#b5a27a']), shoes: pick(['sneakers', 'sneakers', 'boots', 'slides']), shoesC: pick(['#ecf0f1', '#16191d', '#8b4513', '#c0392b', '#9aa0a6']),
    hat: Math.random() < .25 ? pick(['cap', 'beanie', 'bucket']) : null, hatC: pick(CLOTH_COLS), glasses: Math.random() < .2 ? pick(['round', 'square', 'shades']) : null, acc: Math.random() < .2 ? [pick(['watch', 'backpack', 'chain', 'earrings'])] : [],
  };
}
const darker = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
function buildHuman(L) {
  L = Object.assign(defaultLook(), L || {});
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.scale.setScalar(L.height || 1);
  const f = L.body === 'f', haz = L.top === 'hazmat';
  const skin = M(L.skin, { tex: 'plaster', r: .5 }), skinD = M(darker(L.skin, .85), { tex: 'plaster', r: .5 });
  const topM = haz ? M('#f2c230', { tex: 'fabric', r: .55 }) : M(L.topC, { tex: 'fabric' });
  const pantsM = haz ? topM : M(L.pantsC, { tex: 'fabric' });
  const shoeM = M(L.shoesC, { tex: 'noise', r: .5 }), soleM = M('#efefea', { tex: 'noise', r: .7 });
  const hairM = M(L.hairC, { tex: 'fabric', r: .7, sc: .25 });
  const glove = haz ? M('#2f7fe0', { tex: 'fabric', r: .35 }) : null;
  const top = haz ? 'long' : L.top;
  const longSleeve = ['longtee', 'hoodie', 'jacket', 'long'].includes(top), tank = top === 'tank';
  // hips & legs
  const hips = new THREE.Group(); hips.position.y = .95; body.add(hips);
  hips.add(mesh(SP(.1, 18, 12), pantsM, 0, -.015, 0, f ? 1.75 : 1.62, .95, 1.12));
  const legs = [], knees = [], arms = [], elbows = [], hands = [];
  for (const s of [-1, 1]) {
    const th = new THREE.Group(); th.position.set(s * .095, -.02, 0); hips.add(th);
    if (L.pants === 'shorts' && !haz) { th.add(mesh(limbGeo(.08, .062, .43), skin)); th.add(mesh(limbGeo(.09, .078, .25), pantsM)); }
    else { th.add(mesh(limbGeo(.082, .062, .43), pantsM)); if (L.pants === 'cargo') rb(th, .03, .12, .1, pantsM, s * .08, -.26, 0, .015); }
    const kn = new THREE.Group(); kn.position.y = -.43; th.add(kn);
    kn.add(mesh(limbGeo(.06, .046, .42), L.pants === 'shorts' && !haz ? skin : pantsM));
    const ft = new THREE.Group(); ft.position.y = -.42; kn.add(ft);
    if (L.shoes === 'boots') { rb(ft, .11, .17, .25, shoeM, 0, -.0, .03, .04); rb(ft, .118, .035, .27, M('#2a2420', { tex: 'noise' }), 0, -.075, .04, .012); }
    else if (L.shoes === 'slides') { rb(ft, .085, .05, .22, skin, 0, -.04, .04, .025); rb(ft, .1, .02, .26, shoeM, 0, -.075, .04, .008); rb(ft, .1, .03, .06, shoeM, 0, -.05, .07, .012); }
    else { rb(ft, .102, .085, .26, shoeM, 0, -.035, .045, .038); rb(ft, .108, .03, .27, soleM, 0, -.075, .045, .012); }
    legs.push(th); knees.push(kn);
  }
  // torso
  const torso = new THREE.Group(); hips.add(torso);
  const tm = mesh(torsoGeo(f), topM, 0, -.95, 0, haz || top === 'hoodie' || top === 'jacket' ? 1.05 : 1, 1, .66); torso.add(tm);
  if (tank) { const sk = mesh(torsoGeo(f), skin, 0, -.95, 0, .985, 1.005, .655); sk.scale.y = 1; torso.add(sk); tm.scale.set(1.01, .9, .67); tm.position.y = -.95 + .09; }
  if (top === 'polo') { rb(torso, .2, .04, .16, topM, 0, .58, .0, .02).rotation.x = -.2; rb(torso, .015, .12, .02, M('#e8e8e8', { tex: null }), 0, .5, .125, .006); }
  if (top === 'hoodie') { const hd = mesh(TO(.085, .035, 8, 18), topM, 0, .56, -.07); hd.rotation.x = Math.PI / 2.4; torso.add(hd); rb(torso, .2, .1, .03, topM, 0, .17, .118, .02); cy(torso, .004, .004, .14, M('#ecf0f1', { tex: null }), -.03, .48, .12, 4); cy(torso, .004, .004, .14, M('#ecf0f1', { tex: null }), .03, .48, .12, 4); }
  if (top === 'jacket') { rb(torso, .03, .5, .01, M(darker(L.topC, .6), { tex: 'fabric' }), 0, .25, .123, .005); for (const s of [-1, 1]) { const c = rb(torso, .09, .08, .03, topM, s * .06, .57, .07, .015); c.rotation.z = s * .4; rb(torso, .07, .07, .02, M(darker(L.topC, .8), { tex: 'fabric' }), s * .09, .28, .118, .01); } }
  // shoulders, arms
  for (const s of [-1, 1]) {
    sp(torso, .066, tank ? skin : topM, s * .19, .48, 0, 1, .9, .95);
    const sh = new THREE.Group(); sh.position.set(s * .205, .485, 0); sh.rotation.z = s * .07; torso.add(sh);
    sh.add(mesh(limbGeo(.052, .044, .27), longSleeve ? topM : skin));
    if (!longSleeve && !tank) sh.add(mesh(limbGeo(.064, .058, .13), topM));
    const el = new THREE.Group(); el.position.y = -.27; el.rotation.x = -.18; sh.add(el);
    el.add(mesh(limbGeo(.043, .034, .245), longSleeve ? topM : skin));
    if (longSleeve) el.add(mesh(limbGeo(.036, .036, .03), skin, 0, -.235, 0));
    const hd = new THREE.Group(); hd.position.y = -.25; el.add(hd);
    const hm = glove || skin;
    rb(hd, .03, .085, .062, hm, 0, -.045, .002, .014);
    const fi = rb(hd, .026, .055, .056, hm, -s * .003, -.105, .006, .012); fi.rotation.x = .25;
    const thb = mesh(CAP(.012, .035, 6), hm, -s * .012, -.05, .036); thb.rotation.set(-.6, 0, s * .2); hd.add(thb);
    if (L.acc.includes('watch') && s === 1) { const w = mesh(TO(.038, .009, 6, 16), M('#c9ccd1', { tex: 'metal', m: .8, r: .3 }), 0, -.21, 0); w.rotation.x = Math.PI / 2; el.add(w); rb(el, .02, .03, .03, M('#16191d', { tex: null }), 0, -.21, .04, .006); }
    arms.push(sh); elbows.push(el); hands.push(hd);
  }
  if (L.acc.includes('backpack')) { const bp = M('#3b4a5a', { tex: 'fabric' }); rb(torso, .27, .34, .13, bp, 0, .3, -.2, .05); rb(torso, .2, .12, .05, bp, 0, .17, -.28, .03); for (const s of [-1, 1]) rb(torso, .035, .34, .02, bp, s * .1, .33, .12, .01).rotation.x = .12; }
  // neck & head
  cy(torso, .046, .052, .12, skin, 0, .61, 0, 14);
  if (L.acc.includes('chain')) { const c = mesh(TO(.065, .006, 6, 24), M('#ffd23f', { tex: null, m: 1, r: .2 }), 0, .55, .03); c.rotation.x = Math.PI / 2 + .45; torso.add(c); }
  const head = new THREE.Group(); head.position.set(0, .645, .005); torso.add(head);
  head.add(mesh(headGeo(), skin, 0, 0, 0, 1, 1, 1.12));
  for (const s of [-1, 1]) {
    head.add(mesh(SP(.018, 12, 8), M('#f8f6f0', { tex: null, r: .25 }), s * .034, .127, .086, 1, 1, .55));
    head.add(mesh(SP(.0095, 10, 6), M(L.eyes, { tex: null, r: .2 }), s * .034, .127, .094, 1, 1, .5));
    head.add(mesh(SP(.0048, 6, 4), M('#050505', { tex: null, r: .1 }), s * .034, .127, .0985));
    const lid = mesh(new THREE.SphereGeometry(.0195, 12, 6, 0, Math.PI * 2, 0, Math.PI * .42), skin, s * .034, .128, .085, 1, 1, .6); lid.rotation.x = -.25; head.add(lid);
    const br = rb(head, .034, .0075, .012, hairM, s * .036, .153, .096, .003); br.rotation.z = s * -.12;
    head.add(mesh(SP(.022, 10, 8), skin, s * .093, .118, .002, .35, 1, .65));
    if (L.acc.includes('earrings')) head.add(mesh(SP(.006, 6, 4), M('#ffd23f', { tex: null, m: 1, r: .2 }), s * .095, .09, .006));
  }
  rb(head, .017, .04, .022, skin, 0, .112, .103, .008).rotation.x = -.25;
  head.add(mesh(SP(.016, 10, 8), skin, 0, .093, .108, 1.15, .85, 1));
  for (const s of [-1, 1]) head.add(mesh(SP(.007, 6, 4), skinD, s * .009, .087, .112));
  const lip = M(darker(L.skin, .72), { tex: null, r: .4 });
  rb(head, .036, .008, .012, lip, 0, .066, .1, .004); rb(head, .03, .009, .012, lip, 0, .057, .097, .0045);
  // beard
  if (L.beard === 'stubble') { const st = mesh(new THREE.SphereGeometry(.097, 20, 10, 0, Math.PI * 2, Math.PI * .5, Math.PI * .32), M(L.hairC, { tex: 'noise', r: .9, transparent: true, opacity: .35, dw: false }), 0, .13, .0, 1, 1.15, 1.13); head.add(st); }
  if (L.beard === 'full') { const fb = mesh(new THREE.SphereGeometry(.1, 20, 10, -Math.PI * .1, Math.PI * 1.2, Math.PI * .5, Math.PI * .36), hairM, 0, .13, .003, 1, 1.25, 1.16); head.add(fb); rb(head, .06, .014, .02, hairM, 0, .077, .103, .006); }
  if (L.beard === 'mustache') rb(head, .055, .014, .02, hairM, 0, .077, .104, .006);
  if (L.beard === 'goatee') { rb(head, .03, .045, .03, hairM, 0, .035, .09, .012); rb(head, .045, .012, .02, hairM, 0, .077, .104, .005); }
  // hair
  const cap = (r = .104, sy = 1.12, th = .46) => { const m = mesh(new THREE.SphereGeometry(r, 26, 12, 0, Math.PI * 2, 0, Math.PI * th), hairM, 0, .138, -.008, 1.03, sy, 1.15); m.rotation.x = -.34; head.add(m); return m; };
  const backHair = () => head.add(mesh(SP(.099, 18, 12), hairM, 0, .13, -.03, 1.01, 1.02, .98));
  if (L.hair !== 'bald') {
    if (L.hair === 'buzz' || L.hair === 'mohawk') { cap(.1, 1.08, .44); head.add(mesh(SP(.097, 18, 12), hairM, 0, .13, -.025, 1, 1, .96)); }
    else { cap(); backHair(); for (const s of [-1, 1]) rb(head, .007, .03, .018, hairM, s * .087, .128, .045, .003); }
    if (L.hair === 'sidepart') { const fl = rb(head, .13, .035, .07, hairM, .012, .222, .05, .017); fl.rotation.z = .12; }
    if (L.hair === 'long') { rb(head, .19, .32, .06, hairM, 0, .02, -.07, .03); for (const s of [-1, 1]) rb(head, .035, .25, .09, hairM, s * .088, .045, .005, .016); }
    if (L.hair === 'pony') { const p = mesh(limbGeo(.032, .016, .22), hairM, 0, .17, -.1); p.rotation.x = .55; head.add(p); }
    if (L.hair === 'bun') head.add(mesh(SP(.045, 14, 10), hairM, 0, .248, -.03));
    if (L.hair === 'curly') for (let i = 0; i < 22; i++) { const a = i * 2.4, r = .085; head.add(mesh(SP(.03, 8, 6), hairM, Math.cos(a) * r * (.5 + (i % 3) * .2), .19 + (i % 4) * .018, Math.sin(a) * r * .9 - .01)); }
    if (L.hair === 'mohawk') rb(head, .03, .07, .21, hairM, 0, .235, -.005, .012);
    if (L.hair === 'mullet') rb(head, .13, .14, .05, hairM, 0, .05, -.088, .02);
  }
  // hats
  const hatM = M(L.hatC, { tex: 'fabric' });
  if (L.hat === 'cap') { head.add(mesh(new THREE.SphereGeometry(.106, 24, 10, 0, Math.PI * 2, 0, Math.PI * .5), hatM, 0, .14, -.004, 1, .95, 1.14)); const b = rb(head, .14, .012, .1, hatM, 0, .158, .115, .006); b.rotation.x = .12; }
  if (L.hat === 'beanie') { head.add(mesh(new THREE.SphereGeometry(.107, 24, 10, 0, Math.PI * 2, 0, Math.PI * .55), hatM, 0, .14, -.004, 1, 1.05, 1.14)); const t = mesh(TO(.1, .016, 8, 24), hatM, 0, .145, -.004, 1, 1, 1.12); t.rotation.x = Math.PI / 2; head.add(t); }
  if (L.hat === 'bucket') { cy(head, .1, .115, .08, hatM, 0, .23, -.004, 22); cy(head, .165, .165, .01, hatM, 0, .19, -.004, 24); }
  if (L.hat === 'hardhat') { const hh = M('#f2c230', { tex: 'noise', r: .35 }); head.add(mesh(new THREE.SphereGeometry(.112, 24, 10, 0, Math.PI * 2, 0, Math.PI * .5), hh, 0, .15, -.004, 1, .95, 1.12)); cy(head, .145, .145, .012, hh, 0, .155, .01, 24); rb(head, .03, .02, .2, hh, 0, .255, -.004, .01); }
  // glasses
  if (L.glasses) {
    const fm = M(L.glasses === 'aviator' ? '#d4af37' : '#1d1f22', { tex: null, m: L.glasses === 'aviator' ? .9 : .2, r: .3 });
    const lens = L.glasses === 'shades' || L.glasses === 'aviator' ? M('#151820', { tex: null, r: .05, m: .5 }) : M('#cfe8f2', { tex: null, r: .05, transparent: true, opacity: .3, dw: false });
    for (const s of [-1, 1]) {
      if (L.glasses === 'round') { const r = mesh(TO(.019, .0028, 6, 18), fm, s * .035, .125, .108); head.add(r); head.add(mesh(CY(.018, .018, .002, 14), lens, s * .035, .125, .108)).children; }
      else if (L.glasses === 'square') { rb(head, .042, .03, .006, fm, s * .036, .126, .108, .004); rb(head, .036, .024, .004, lens, s * .036, .126, .11, .002); }
      else if (L.glasses === 'shades') { rb(head, .044, .028, .008, lens, s * .036, .126, .108, .008); }
      else { const l = mesh(SP(.021, 12, 8), lens, s * .035, .122, .106, 1, 1.05, .25); head.add(l); const r = mesh(TO(.021, .0022, 6, 18), fm, s * .035, .122, .108, 1, 1.05, 1); head.add(r); }
      rb(head, .003, .004, .1, fm, s * .094, .128, .055, .001);
    }
    rb(head, .022, .004, .004, fm, 0, .132, .109, .001);
    if (L.glasses === 'round') head.children.forEach(c => { if (c.geometry && c.geometry.type === 'CylinderGeometry' && c.material === lens) c.rotation.x = Math.PI / 2; });
  }
  if (L.acc.includes('mask')) { const mk = M('#2b2f36', { tex: 'noise', r: .5 }); rb(head, .07, .062, .045, mk, 0, .072, .1, .02); for (const s of [-1, 1]) { const fl = cy(head, .022, .022, .03, M('#e8a33a', { tex: 'noise' }), s * .045, .058, .115, 14); fl.rotation.set(Math.PI / 2, 0, s * .5); } }
  castBig(root, .03);
  root.userData = { body, hips, torso, head, legs, knees, arms, elbows, hands, phase: rand(0, 6), amp: 0, look: L };
  return root;
}
function animHuman(h, speed, dt, hold = 0) {
  const u = h.userData; if (!u.legs) return;
  u.amp = lerp(u.amp, clamp(speed / 1.45, 0, 1.35), 1 - Math.exp(-dt * 7));
  u.phase += speed * dt / .78 * Math.PI;
  const a = u.amp, ph = u.phase, t = performance.now() / 1000;
  for (let i = 0; i < 2; i++) {
    const o = i ? Math.PI : 0, sw = Math.sin(ph + o);
    u.legs[i].rotation.x = -sw * .48 * a;
    u.knees[i].rotation.x = (Math.max(0, Math.cos(ph + o + .35)) * .95 * a) + .04;
    u.arms[i].rotation.x = sw * .42 * a + (1 - a) * Math.sin(t * 1.3 + i) * .025;
    u.elbows[i].rotation.x = -.18 - (.25 + .2 * sw) * a;
  }
  if (hold) { u.arms[0].rotation.x = lerp(u.arms[0].rotation.x, -1.0, hold); u.elbows[0].rotation.x = lerp(u.elbows[0].rotation.x, -.55, hold); }
  u.body.position.y = (Math.cos(ph * 2) * .5 + .5) * .028 * a - .02 * a;
  u.torso.rotation.y = Math.sin(ph) * .07 * a; u.hips.rotation.y = -Math.sin(ph) * .05 * a;
  u.torso.rotation.x = .05 * a;
  u.torso.scale.y = 1 + Math.sin(t * 2.1 + u.phase * .01) * .006 * (1 - a);
  u.head.rotation.y = lerp(u.head.rotation.y, u.look2 || 0, .05);
}
function roadPt(r, s) {
  const S = r.S, n = S.length - 1; let f = s / r.S.L * n;
  f = r.closed ? ((f % n) + n) % n : clamp(f, 0, n);
  const i = Math.min(n - 1, Math.floor(f)), t = f - i, a = S[i], b = S[i + 1];
  return { x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), tx: lerp(a.tx, b.tx, t), tz: lerp(a.tz, b.tz, t) };
}
const lerpAng = (a, b, t) => a + wrapA(b - a) * t;
const WALKERS = [];
function spawnWalkers() {
  const ids = ['main', 'main', 'main', 'main', 'ring', 'ring', 'ring', 'maple', 'elm', 'oak', 'south', 'lake', 'park', 'market', 'east'];
  for (const id of ids) {
    const r = ROAD[id], a = rand(.05, .55) * r.S.L, b = Math.min(r.S.L * .97, a + rand(.15, .4) * r.S.L);
    const g = buildHuman(randomLook()); scene.add(g);
    WALKERS.push({ g, r, a, b, s: rand(a, b), dir: Math.random() < .5 ? 1 : -1, sd: Math.random() < .5 ? -1 : 1, sp: rand(1.1, 1.55), wait: 0, h: 0 });
  }
  // chatting pairs downtown
  for (let k = 0; k < 3; k++) {
    const r = ROAD.main, s = rand(.38, .66) * r.S.L, sd = Math.random() < .5 ? -1 : 1, p = roadPt(r, s), o = r.hw + 1.4;
    const x = p.x - p.tz * sd * o, z = p.z + p.tx * sd * o;
    for (const d of [-.55, .55]) { const g = buildHuman(randomLook()); const xx = x + p.tx * d, zz = z + p.tz * d; g.position.set(xx, baseH(xx, zz) + .14, zz); g.rotation.y = Math.atan2(-p.tx * d, -p.tz * d); scene.add(g); WALKERS.push({ g, idle: true, talk: rand(0, 6) }); }
  }
}
function updateWalkers(dt) {
  const t = performance.now() / 1000;
  for (const w of WALKERS) {
    if (w.idle) { animHuman(w.g, 0, dt); const u = w.g.userData; u.arms[1].rotation.x = Math.sin(t * 2 + w.talk) * .25 - .3; u.elbows[1].rotation.x = -.8 + Math.sin(t * 3 + w.talk) * .2; u.head.rotation.x = Math.sin(t * .7 + w.talk) * .05; continue; }
    let speed = 0;
    if (w.wait > 0) w.wait -= dt;
    else { speed = w.sp; w.s += w.dir * speed * dt; if (w.s > w.b || w.s < w.a) { w.s = clamp(w.s, w.a, w.b); w.dir *= -1; w.wait = rand(.6, 2.5); } }
    const p = roadPt(w.r, w.s), o = w.r.hw + 1.1, x = p.x - p.tz * w.sd * o, z = p.z + p.tx * w.sd * o;
    w.g.position.set(x, baseH(x, z) + .14, z);
    w.h = lerpAng(w.h, Math.atan2(p.tx * w.dir, p.tz * w.dir), 1 - Math.exp(-dt * 5)); w.g.rotation.y = w.h;
    animHuman(w.g, speed, dt);
  }
}
