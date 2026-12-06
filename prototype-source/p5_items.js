
// ================= ITEMS =================
const CAN_COLS = ['#d62828', '#2a9d8f', '#e9c46a', '#3a86ff', '#8ac926', '#f3722c'];
const CLOTH = ['#c0392b', '#2980b9', '#8e44ad', '#16a085', '#d35400', '#7f8c8d', '#f1c40f'];
const cardM = M('#c49a66', { tex: 'cardboard' }), tapeM = M('#e0cf9e', { tex: null, r: .4 }), paperM = M('#eeeadf', { tex: 'plaster' });
const TRASH = [
  { n: 'Soda Can', vol: 1, w: 7, s: .12, make(g) { const m = M(pick(CAN_COLS), { tex: 'metal', m: .6, r: .3 }); const c = new THREE.Group(); c.add(mesh(CY(.033, .033, .12, 16), m, 0, .06), mesh(CY(.028, .033, .012, 16), M('#c9ccd1', { tex: 'metal', m: .8, r: .3 }), 0, .125)); if (Math.random() < .3) c.scale.y = .55; if (Math.random() < .6) { c.rotation.z = Math.PI / 2; c.position.y = .033; } g.add(c); } },
  { n: 'Bottle', vol: 1, w: 5, s: .14, make(g) { const col = M(pick(['#2f6b3a', '#7a4a1e', '#5aa6b8']), { tex: null, r: .08, m: .1 }); const gg = new THREE.Group(); gg.add(mesh(CY(.038, .038, .15, 16), col, 0, .075), mesh(CY(.016, .038, .05, 16), col, 0, .175), mesh(CY(.016, .016, .05, 12), col, 0, .22), mesh(CY(.018, .018, .015, 12), M('#d4af37', { tex: null, m: .7 }), 0, .25), mesh(CY(.039, .039, .06, 16), M(pick(['#f4f1ea', '#e5483b', '#f2c230']), { tex: 'plaster' }), 0, .08)); if (Math.random() < .7) { gg.rotation.z = Math.PI / 2; gg.position.y = .038; } g.add(gg); } },
  { n: 'Crumpled Paper', vol: 1, w: 6, s: .12, make(g) { g.add(mesh(blobGeo(randi(1, 6), .35, 10, 8), paperM, 0, .06, 0, .07, .06, .07)); } },
  { n: 'Pizza Box', vol: 2, w: 5, s: .25, make(g) { rb(g, .36, .045, .36, cardM, 0, .025, 0, .008); cy(g, .07, .07, .003, M('#b53a2c', { tex: null }), 0, .049, 0, 16); } },
  { n: 'Takeout Box', vol: 1, w: 4, s: .12, make(g) { const b = mesh(CY(.08, .055, .1, 4), M('#f4f1ea', { tex: 'cardboard' }), 0, .05); b.rotation.y = Math.PI / 4; g.add(b); const h = mesh(TO(.04, .004, 4, 10, Math.PI), M('#c9ccd1', { tex: null, m: .8 }), 0, .1, 0); g.add(h); } },
  { n: 'Newspaper Stack', vol: 4, w: 4, s: .3, make(g) { const h = rand(.14, .5); rb(g, .32, h, .24, paperM, 0, h / 2, 0, .01); for (let k = 1; k < 5; k++) bx(g, .326, .008, .246, '#9a978c', 0, h * k / 5, 0); rb(g, .34, h + .01, .015, M('#b98d5a', { tex: null }), 0, h / 2, 0, .004); } },
  { n: 'Cardboard Box', vol: 3, w: 5, s: .35, make(g) { const s = rand(.35, .6); rb(g, s, s * .8, s * .9, cardM, 0, s * .4, 0, .01); bx(g, .07, s * .8 + .006, s * .9 + .006, tapeM, 0, s * .4, 0); if (Math.random() < .5) { const f = rb(g, s, .01, s * .45, cardM, 0, s * .8 + .08, s * .45, .004); f.rotation.x = -1.1; } } },
  { n: 'Garbage Bag', vol: 5, w: 5, s: .35, make(g) { const c = M(pick(['#1f2326', '#2c3e2a', '#26303a', '#3b3f2a']), { tex: 'noise', r: .3, m: .1 }); g.add(mesh(blobGeo(randi(1, 6), .16), c, 0, .24, 0, .32, .27, .3), mesh(SP(.06, 10, 8), c, 0, .5, 0, 1, 1.3, 1)); for (const sd of [-1, 1]) { const e = mesh(CAP(.02, .08, 6), c, sd * .05, .58, 0); e.rotation.z = sd * .7; g.add(e); } } },
  { n: 'Banana Peel', vol: 1, w: 3, s: .12, make(g) { const m = M('#d6b52e', { tex: 'noise', r: .5 }); for (let k = 0; k < 3; k++) { const p = mesh(CAP(.018, .09, 6), m, Math.cos(k * 2.1) * .04, .02, Math.sin(k * 2.1) * .04); p.rotation.set(Math.PI / 2 - .2, k * 2.1, 0); g.add(p); } sp(g, .03, M('#6b4a20'), 0, .025, 0); } },
  { n: 'Pile of Clothes', vol: 3, w: 4, s: .3, make(g) { for (let i = 0; i < 4; i++) g.add(mesh(blobGeo(randi(1, 6), .25, 12, 8), M(pick(CLOTH), { tex: 'fabric' }), rand(-.12, .12), .04 + i * .04, rand(-.12, .12), rand(.18, .24), .05, rand(.14, .2))); } },
  { n: 'Old Shoe', vol: 1, w: 3, s: .15, make(g) { const c = M(pick(['#3b2a20', '#ecf0f1', '#c0392b', '#2c3e50']), { tex: 'fabric' }); rb(g, .11, .03, .28, M('#e8e8e8', { tex: null }), 0, .015, 0, .012); rb(g, .1, .08, .2, c, 0, .065, -.03, .035); rb(g, .1, .06, .12, c, 0, .05, .08, .03); } },
  { n: 'Plastic Bag', vol: 2, w: 4, s: .18, make(g) { g.add(mesh(blobGeo(randi(1, 6), .3, 10, 8), M(pick(['#f3f3f3', '#4f7cc9', '#e5e1d8']), { tex: null, r: .4 }), 0, .1, 0, .14, .1, .17)); } },
  { n: 'Magazine Pile', vol: 3, w: 3, s: .25, make(g) { let y = 0; for (let i = 0; i < randi(3, 7); i++) { const m = rb(g, .24, .022, .32, M(pick(['#e74c3c', '#f1c40f', '#3498db', '#ecf0f1', '#9b59b6']), { tex: 'plaster' }), rand(-.03, .03), y + .011, rand(-.03, .03), .004); m.rotation.y = rand(-.4, .4); y += .023; } } },
  { n: 'Coffee Cup', vol: 1, w: 4, s: .12, make(g) { g.add(mesh(CY(.045, .033, .11, 16), M('#f1ede4', { tex: 'plaster' }), 0, .055), mesh(CY(.048, .048, .015, 16), M('#3a2a20', { tex: null }), 0, .115), mesh(CY(.046, .04, .04, 16), M('#8b5a33', { tex: 'cardboard' }), 0, .06)); } },
  { n: 'Chip Bag', vol: 1, w: 3, s: .14, make(g) { rb(g, .17, .03, .24, M(pick(['#f2c230', '#e5483b', '#2e86de']), { tex: null, r: .25, m: .3 }), 0, .015, 0, .014); } },
];
const TRASH_W = TRASH.reduce((a, t) => a + t.w, 0);
const pickTrash = () => { let r = Math.random() * TRASH_W; for (const t of TRASH) { r -= t.w; if (r <= 0) return t; } return TRASH[0]; };
const BULKY = [
  { n: 'Stained Mattress', vol: 18, make(g) { rb(g, 1.9, .24, .95, M('#ddd3b8', { tex: 'fabric' }), 0, .12, 0, .08); for (const [x, z, s] of [[.3, .1, .35], [-.5, -.2, .22], [.6, -.25, .15]]) cy(g, s, s, .005, M('#a88f5a', { tex: 'noise', transparent: false }), x, .243, z, 14); } },
  { n: 'Broken Chair', vol: 6, make(g) { const w = M('#8b5a33', { tex: 'wood' }); rb(g, .5, .06, .5, w, 0, .45, 0, .02); rb(g, .5, .55, .06, w, 0, .75, -.22, .02).rotation.x = -.35; for (const [x, z] of [[-.2, -.2], [.2, -.2], [-.2, .2]]) cy(g, .025, .025, .45, w, x, .22, z, 8); const l = cy(g, .025, .025, .45, w, .3, .03, .3, 8); l.rotation.z = Math.PI / 2; } },
  { n: 'Old CRT TV', vol: 8, make(g) { rb(g, .62, .52, .56, M('#6a6a6e', { tex: 'noise', r: .5 }), 0, .26, 0, .05); rb(g, .5, .4, .05, M('#1b2a2a', { tex: null, r: .1 }), 0, .28, .27, .04); } },
  { n: 'Old Tire', vol: 5, make(g) { const t = mesh(TO(.32, .12, 12, 24), M('#1f2124', { tex: 'noise', r: .8 }), 0, .12); t.rotation.x = Math.PI / 2; g.add(t); const r2 = mesh(CY(.2, .2, .14, 16), M('#9aa0a6', { tex: 'metal', m: .7 }), 0, .12); g.add(r2); } },
  { n: 'Rolled Carpet', vol: 10, make(g) { const c = mesh(CY(.2, .2, 2, 16), M(pick(['#8e2c2c', '#2c5e8e', '#7a6a2c']), { tex: 'fabric' }), 0, .2); c.rotation.z = Math.PI / 2; g.add(c); } },
  { n: 'Moldy Armchair', vol: 12, make(g) { const c = M(pick(['#6b8e23', '#8b4513', '#7a5c8a']), { tex: 'fabric' }); rb(g, .9, .45, .85, c, 0, .25, 0, .08); rb(g, .9, .55, .2, c, 0, .72, -.33, .08); rb(g, .18, .3, .85, c, -.36, .6, 0, .07); rb(g, .18, .3, .85, c, .36, .6, 0, .07); cy(g, .14, .14, .01, M('#3d4a2a'), .1, .48, .1, 12); } },
  { n: 'Dead Fridge', vol: 22, dolly: true, make(g) { const m = M('#e8e4da', { tex: 'metal', m: .2, r: .4 }); rb(g, .8, 1.7, .7, m, 0, .85, 0, .05); bx(g, .82, .02, .72, '#999', 0, 1.15, 0); rb(g, .04, .5, .05, M('#999', { tex: 'metal', m: .6 }), .32, 1.4, .37, .015); } },
  { n: 'Busted Washer', vol: 16, dolly: true, make(g) { rb(g, .7, .85, .65, M('#f0efe9', { tex: 'metal', m: .2, r: .4 }), 0, .425, 0, .05); const d = mesh(TO(.2, .035, 10, 22), M('#9aa0a6', { tex: 'metal', m: .6 }), 0, .42, .33); g.add(d); const gl = mesh(CY(.18, .18, .02, 20), M('#4a5a6a', { tex: null, r: .1, m: .3 }), 0, .42, .33); gl.rotation.x = Math.PI / 2; g.add(gl); } },
];
const VALUABLES = [
  { n: 'Vintage Watch', v: [180, 420], make(g) { const t = mesh(TO(.06, .014, 8, 20), M('#d4af37', { tex: null, m: .9, r: .25, emissive: '#3a2a05' }), 0, .02); t.rotation.x = Math.PI / 2; g.add(t); g.add(mesh(CY(.045, .045, .015, 20), M('#f5f0dc', { tex: null }), 0, .025)); } },
  { n: 'Old Film Camera', v: [90, 260], make(g) { rb(g, .2, .12, .08, M('#1e1e1e', { tex: 'fabric' }), 0, .06, 0, .015); rb(g, .19, .03, .085, M('#c9ccd1', { tex: 'metal', m: .8 }), 0, .11, 0, .01); const l = mesh(CY(.04, .04, .06, 16), M('#333', { tex: null, m: .5 }), 0, .06, .06); l.rotation.x = Math.PI / 2; g.add(l); } },
  { n: 'Rare Comic Book', v: [120, 600], make(g) { rb(g, .2, .01, .28, M('#e63946', { tex: 'plaster' }), 0, .006, 0, .003); bx(g, .12, .002, .1, '#ffd23f', 0, .012, .03); } },
  { n: 'Jar of Old Coins', v: [40, 160], make(g) { g.add(mesh(CY(.08, .08, .18, 18), M('#a8d8ea', { tex: null, transparent: true, opacity: .45, r: .05 }), 0, .09), mesh(CY(.07, .07, .1, 18), M('#d4af37', { tex: 'noise', m: .8, r: .35 }), 0, .05), mesh(CY(.082, .082, .03, 18), M('#c9ccd1', { tex: null, m: .8 }), 0, .19)); } },
  { n: 'Signed Vinyl Record', v: [60, 300], make(g) { g.add(mesh(CY(.15, .15, .01, 28), M('#111', { tex: null, r: .2 }), 0, .006), mesh(CY(.05, .05, .012, 18), M('#e9c46a', { tex: null }), 0, .008)); } },
  { n: 'Retro Console', v: [150, 380], make(g) { rb(g, .3, .07, .22, M('#9aa0a6', { tex: 'noise', r: .4 }), 0, .035, 0, .02); rb(g, .14, .03, .07, M('#5b2a4e', { tex: null }), 0, .08, 0, .01); } },
  { n: 'Gold Ring', v: [200, 700], make(g) { const t = mesh(TO(.035, .01, 8, 18), M('#ffd23f', { tex: null, m: 1, r: .15, emissive: '#3a2a05' }), 0, .012); t.rotation.x = Math.PI / 2; g.add(t); sp(g, .014, M('#bfe9ff', { tex: null, r: .05, m: .2 }), 0, .045, 0); } },
  { n: 'Envelope of Cash', v: [50, 300], cash: true, make(g) { rb(g, .22, .02, .12, M('#f4ecd6', { tex: 'plaster' }), 0, .01, 0, .004); bx(g, .1, .022, .04, '#7fb069', 0, .012, 0); } },
];

const CRIME_TRASH = [
  { n: 'Broken Glass', vol: 1, w: 5, s: .14, make(g) { const gm = M('#bfe3ee', { tex: null, r: .05, m: .2, transparent: true, opacity: .55, dw: false }); for (let i = 0; i < 4; i++) { const t = mesh(new THREE.CircleGeometry(rand(.03, .07), 3), gm, rand(-.1, .1), .012, rand(-.1, .1)); t.rotation.set(-Math.PI / 2, 0, rand(0, 6)); g.add(t); } } },
  { n: 'Burner Phone', vol: 1, w: 3, s: .12, ev: true, make(g) { rb(g, .06, .015, .12, M('#1d1f22', { tex: null, r: .3 }), 0, .008, 0, .006); bx(g, .045, .002, .06, '#3a6ea5', 0, .016, -.015); } },
  { n: 'Torn Ledger', vol: 1, w: 3, s: .14, ev: true, make(g) { rb(g, .17, .03, .23, M('#5b2a1e', { tex: 'fabric' }), 0, .015, 0, .006); rb(g, .16, .02, .22, paperM, .005, .016, 0, .004); } },
  { n: 'Ski Mask', vol: 1, w: 2, s: .14, ev: true, make(g) { g.add(mesh(blobGeo(3, .2, 10, 8), M('#16191d', { tex: 'fabric' }), 0, .03, 0, .12, .035, .1)); } },
  { n: 'Coil of Rope', vol: 2, w: 2, s: .16, ev: true, make(g) { const t = mesh(TO(.09, .022, 8, 18), M('#b8a37a', { tex: 'fabric' }), 0, .022, 0); t.rotation.x = Math.PI / 2; g.add(t); } },
  { n: 'Bleach Jug', vol: 2, w: 3, s: .14, make(g) { rb(g, .12, .22, .1, M('#f4f4f0', { tex: 'noise', r: .4 }), 0, .11, 0, .03); cy(g, .02, .02, .04, M('#2e86de', { tex: null }), .03, .24, 0, 10); } },
];
const CRIME_BULKY = [{ n: 'Mystery Duffel Bag', vol: 7, ev: true, make(g) { const c = M('#1f2a20', { tex: 'fabric' }); g.add(mesh(CAP(.17, .5, 12), c, 0, .17, 0, 1, 1, .85)).children; g.children[0].rotation.z = Math.PI / 2; const h = mesh(TO(.08, .012, 6, 14, Math.PI), M('#111', { tex: null }), 0, .33, 0); g.add(h); } }];
const STAIN_COLS = ['#5b4636', '#6b6b2e', '#3f3a2a', '#7a5230', '#4d5c3a', '#6a3a2a'];
const STAIN_GEOS = Array.from({ length: 6 }, () => { const pts = []; for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, r = .7 + .25 * Math.sin(a * 3 + Math.random() * 6) + rand(-.08, .08); pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)); } return new THREE.ShapeGeometry(new THREE.Shape(pts), 2); });
const DUST_MAT = M('#8a8174', { tex: 'dirt', sc: .6, r: 1 });

// ================= TOOLS =================
const TOOLS = {
  hands: { n: 'Hands', short: 'Hands', reach: 2.4, cd: .28, kind: 'pick' },
  grabber: { n: 'Grabber Stick', short: 'Grabber', reach: 4.2, cd: .12, kind: 'pick' },
  sponge: { n: 'Sponge', short: 'Sponge', reach: 2.3, power: 1, radius: .5, kind: 'scrub', t: ['stain'] },
  mop: { n: 'Mop & Bucket', short: 'Mop', reach: 2.9, power: 2.6, radius: .85, kind: 'scrub', t: ['stain'] },
  broom: { n: 'Broom', short: 'Broom', reach: 2.6, power: 1.3, radius: .85, kind: 'scrub', t: ['dust'] },
  vac: { n: 'Shop-Vac', short: 'Shop-Vac', reach: 3.8, power: 4, kind: 'vac' },
  washer: { n: 'Pressure Washer', short: 'Washer', reach: 5.5, power: 6, radius: 1.35, kind: 'scrub', t: ['stain', 'dust'] },
};
const TOOL_ICON = {
  hands: '<path d="M8 13V6a1.5 1.5 0 0 1 3 0v5M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-1a5 5 0 0 1-4-2l-3-4a1.5 1.5 0 0 1 2.3-2L8 14"/>',
  grabber: '<path d="M4 20L17 7M15 4l5 5M17 7l3-1M17 7l1-3"/>',
  sponge: '<rect x="4" y="8" width="16" height="9" rx="2"/><path d="M4 12h16"/>',
  mop: '<path d="M16 3L9 14M5 14h8l2 6H3z"/>',
  broom: '<path d="M17 3l-6 10M7 13h8l1 8H4z"/>',
  vac: '<rect x="3" y="10" width="8" height="10" rx="3"/><path d="M11 13c4 0 4-7 9-7"/><path d="M18 4l3 3"/>',
  washer: '<path d="M3 14h7l2-3h3v6h-3l-2-2H3zM15 13h6"/><path d="M8 14v5"/>',
};
const svg = (p, c = 'currentColor') => `<svg viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const viewmodel = new THREE.Group(); camera.add(viewmodel); viewmodel.position.set(.3, -.29, -.52); viewmodel.scale.setScalar(.8); viewmodel.visible = false;
const VM = {};
// hand rig in "limb frame": wrist at origin, fingers toward -y, palm faces -x, width along z (curl axis)
function buildHandRig(gm) {
  const hand = new THREE.Group(), fingers = [];
  rb(hand, .034, .1, .084, gm, 0, -.05, 0, .016);
  rb(hand, .03, .03, .08, gm, .004, -.096, 0, .013);
  [-.03, -.01, .01, .03].forEach((z, i) => {
    const sc = [.92, 1, .97, .82][i]; let cur = new THREE.Group(); cur.position.set(-.002, -.1, z); hand.add(cur);
    [.045, .03, .024].forEach((l, k) => { l *= sc; const seg = mesh(CAP(.0108 - k * .0012, Math.max(.004, l - .018), 7), gm, 0, -l / 2, 0); cur.add(seg); fingers.push({ g: cur, k }); const nx = new THREE.Group(); nx.position.y = -l; cur.add(nx); cur = nx; });
  });
  const th = new THREE.Group(); th.position.set(-.016, -.028, .046); th.rotation.set(.75, 0, -.35); hand.add(th);
  th.add(mesh(CAP(.0125, .022, 7), gm, 0, -.022, 0)); const th2 = new THREE.Group(); th2.position.y = -.042; th.add(th2); th2.add(mesh(CAP(.011, .016, 7), gm, 0, -.018, 0)); fingers.push({ g: th2, k: 9 });
  const cuff = mesh(CY(.04, .037, .04, 16), gm, 0, .015, 0); hand.add(cuff);
  hand.userData.fingers = fingers; return hand;
}
function setCurl(hand, grip) { for (const f of hand.userData.fingers) { if (f.k === 9) { f.g.rotation.z = grip ? -.7 : -.2; continue; } f.g.rotation.z = -(grip ? [1.2, 1.35, .95][f.k] : [.22, .18, .12][f.k]); } }
function orient(obj, F, H) { const y = F.clone().negate().normalize(), z = H.clone().normalize(); z.sub(y.clone().multiplyScalar(z.dot(y))).normalize(); const x = new THREE.Vector3().crossVectors(y, z); obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); }
// tool models: grip at origin, handle along +z/-z, business end toward -z
function toolModel(id) {
  const g = new THREE.Group(), metal = M('#c9ccd1', { tex: 'metal', m: .8, r: .3 }), plast = c => M(c, { tex: 'noise', r: .45 });
  const stick = (r, z0, z1, m) => { const c = cy(g, r, r, Math.abs(z1 - z0), m, 0, 0, (z0 + z1) / 2, 12); c.rotation.x = Math.PI / 2; return c; };
  if (id === 'grabber') { stick(.012, .12, -.85, metal); rb(g, .04, .035, .1, plast('#ff8a1f'), 0, -.02, .02, .012); for (const s of [-1, 1]) { const j = rb(g, .012, .05, .06, plast('#ff8a1f'), s * .02, 0, -.88, .006); j.rotation.y = s * .25; } }
  if (id === 'sponge') { rb(g, .1, .065, .075, M('#f2d32e', { tex: 'noise', r: 1 }), -.045, -.03, 0, .02); rb(g, .1, .022, .075, M('#2f9e6a', { tex: 'fabric', r: 1 }), -.045, .015, 0, .008); }
  if (id === 'mop') { stick(.014, .25, -1.0, M('#8b5a33', { tex: 'wood' })); cy(g, .03, .03, .05, plast('#2e86de'), 0, 0, -1.0, 12).rotation.x = Math.PI / 2; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28, st = cy(g, .009, .007, .22, M('#e8e4da', { tex: 'fabric' }), Math.cos(a) * .035, -.1, -1.02 + Math.sin(a) * .035, 5); st.rotation.set(rand(-.4, .4), 0, rand(-.4, .4)); } }
  if (id === 'broom') { stick(.014, .25, -1.0, plast('#c0392b')); const hd = rb(g, .3, .05, .07, plast('#2b2f36'), 0, -.03, -1.0, .02); rb(g, .29, .11, .045, M('#d8b26e', { tex: 'fabric', r: 1 }), 0, -.11, -1.0, .01); }
  if (id === 'vac') { stick(.024, .15, -.75, plast('#3a3f47')); rb(g, .17, .04, .1, plast('#2b2f36'), 0, -.02, -.78, .015); rb(g, .05, .05, .09, plast('#f2c230'), 0, 0, .1, .02); }
  if (id === 'washer') { rb(g, .05, .16, .07, plast('#2b2f36'), 0, -.04, .02, .02); rb(g, .07, .07, .26, plast('#f2c230'), 0, .05, -.05, .025); stick(.01, -.17, -.8, metal); cy(g, .018, .012, .06, plast('#2b2f36'), 0, .05, -.82, 10).rotation.x = Math.PI / 2; }
  return g;
}
const VM_POSE = { hands: { F: [-.3, -.25, -1], H: [.9, -.35, -.2], grip: false }, sponge: { F: [-.2, -.6, -.8], H: [1, -.1, 0], grip: true }, default: { F: [-1, -.25, .05], H: [0, -.28, -1], grip: true } };
function buildViewmodels() {
  for (const k in VM) viewmodel.remove(VM[k]);
  const L = Object.assign(defaultLook(), state.look || {}), gm = L.top === 'hazmat' ? M('#2f7fe0', { tex: 'fabric', r: .35 }) : M('#2f7fe0', { tex: 'fabric', r: .35 });
  const sleeve = L.top === 'hazmat' ? M('#f2c230', { tex: 'fabric' }) : M(L.topC, { tex: 'fabric' });
  for (const id of Object.keys(TOOLS)) {
    const root = new THREE.Group(); viewmodel.add(root); VM[id] = root; root.visible = false;
    const hand = buildHandRig(gm); root.add(hand);
    const pose = VM_POSE[id] || VM_POSE.default; setCurl(hand, pose.grip);
    orient(hand, new THREE.Vector3(...pose.F), new THREE.Vector3(...pose.H));
    const fa = mesh(limbGeo(.044, .05, .34), ['tee', 'tank', 'polo'].includes(L.top) ? M(L.skin, { tex: 'plaster', r: .5 }) : sleeve); fa.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(.55, -.75, .45).normalize()); fa.position.set(.01, -.01, .02); fa.scale.set(.85, 1, .85); root.add(fa);
    if (id !== 'hands') { const t = toolModel(id); t.position.set(-.035, -.075, 0); hand.add(t); }
    if (id === 'hands') root.position.set(-.04, -.02, -.04);
    root.traverse(m => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; } });
  }
  for (const k in VM) VM[k].visible = k === curTool();
}
// ================= FURNITURE =================
const WOOD = '#9c6b43', DWOOD = '#5e3d27';
const fab = c => M(c, { tex: 'fabric' }), wd = c => M(c, { tex: 'wood', sc: 1.2, r: .6 }), mtl = (c, r = .35) => M(c, { tex: 'metal', m: .6, r }), pls = c => M(c, { tex: 'noise', r: .4 });
const screenMat = c => { const m = stdMat({ color: '#0d0f12', emissive: c, emissiveIntensity: 0, roughness: .15 }); return m; };
const FURN = [
  { id: 'mattress', n: 'Floor Mattress', p: 40, c: 2, w: 1.0, d: 2.0, sleep: 1, cat: 'Bedroom', b(g) { rb(g, 1, .22, 2, fab('#e9e4d8'), 0, .11, 0, .08); rb(g, .7, .12, .38, fab('#ffffff'), 0, .27, -.75, .06); rb(g, .96, .07, 1.05, fab('#7f8c8d'), 0, .245, .4, .03); } },
  { id: 'bed', n: 'Double Bed', p: 380, c: 16, w: 1.6, d: 2.1, sleep: 1, cat: 'Bedroom', b(g) { rb(g, 1.6, .3, 2.1, wd(WOOD), 0, .2, 0, .04); for (const [x, z] of [[-.75, -1], [.75, -1], [-.75, 1], [.75, 1]]) cy(g, .04, .04, .1, wd(DWOOD), x, .05, z, 10); rb(g, 1.5, .22, 2.0, fab('#f4f1ea'), 0, .45, 0, .08); rb(g, 1.54, .09, 1.35, fab('#3a6ea5'), 0, .58, .32, .04); for (const s of [-1, 1]) rb(g, .6, .14, .36, fab('#ffffff'), s * .38, .6, -.76, .07); rb(g, 1.66, .95, .1, wd(DWOOD), 0, .55, -1.03, .04); } },
  { id: 'wardrobe', n: 'Wardrobe', p: 290, c: 4, w: 1.2, d: .6, cat: 'Bedroom', b(g) { rb(g, 1.2, 2, .6, wd(WOOD), 0, 1, 0, .03); bx(g, .01, 1.85, .02, '#3a2a1e', 0, 1.02, .3); for (const s of [-1, 1]) { rb(g, .5, 1.75, .02, wd('#a87550'), s * .29, 1.02, .305, .01); sp(g, .025, mtl('#d4af37'), s * .07, 1.1, .33); } } },
  { id: 'sofa', n: 'Comfy Sofa', p: 420, c: 12, w: 2.2, d: .9, cat: 'Living', b(g) { const c = fab('#d9653b'), c2 = fab('#e9805a'); rb(g, 2.2, .3, .9, c, 0, .25, 0, .06); rb(g, 2.2, .62, .24, c, 0, .62, -.33, .1); for (const s of [-1, 1]) { rb(g, .22, .58, .9, c, s * .99, .39, 0, .09); rb(g, .9, .16, .64, c2, s * .45, .48, .08, .07); rb(g, .9, .42, .16, c2, s * .45, .76, -.18, .07); } for (const [x, z] of [[-1, -.35], [1, -.35], [-1, .35], [1, .35]]) cy(g, .035, .03, .1, wd(DWOOD), x, .05, z, 10); } },
  { id: 'armchair', n: 'Armchair', p: 180, c: 5, w: 1, d: .9, cat: 'Living', b(g) { const c = fab('#3f7f6e'), c2 = fab('#4f9480'); rb(g, 1, .3, .9, c, 0, .25, 0, .06); rb(g, 1, .62, .22, c, 0, .64, -.34, .1); for (const s of [-1, 1]) rb(g, .18, .56, .9, c, s * .41, .38, 0, .08); rb(g, .64, .16, .64, c2, 0, .48, .08, .07); for (const [x, z] of [[-.42, -.36], [.42, -.36], [-.42, .36], [.42, .36]]) cy(g, .03, .025, .1, wd(DWOOD), x, .05, z, 10); } },
  { id: 'coffee', n: 'Coffee Table', p: 90, c: 3, w: 1.1, d: .6, cat: 'Living', b(g) { rb(g, 1.1, .06, .6, wd(WOOD), 0, .42, 0, .02); rb(g, 1.0, .03, .5, wd(DWOOD), 0, .15, 0, .01); for (const [x, z] of [[-.48, -.24], [.48, -.24], [-.48, .24], [.48, .24]]) cy(g, .025, .02, .4, wd(DWOOD), x, .2, z, 10); cy(g, .04, .035, .09, pls('#e74c3c'), .25, .5, .05, 14); rb(g, .22, .015, .3, pls('#f1c40f'), -.2, .46, 0, .004); } },
  { id: 'tv', n: 'Big TV + Stand', p: 650, c: 10, w: 1.7, d: .5, cat: 'Living', act: 'tv', b(g) { rb(g, 1.7, .48, .45, wd(DWOOD), 0, .26, 0, .02); for (const s of [-1, 1]) rb(g, .78, .34, .02, wd('#6f4a30'), s * .41, .26, .225, .01); rb(g, .3, .05, .2, mtl('#151719'), 0, .52, 0, .015); cy(g, .03, .03, .2, mtl('#151719'), 0, .6, 0, 10); rb(g, 1.5, .86, .06, M('#151719', { tex: null, r: .3 }), 0, 1.1, 0, .02); const s = mesh(BOX, screenMat('#4fc1ff'), 0, 1.1, .032, 1.42, .78, .01); s.userData.screen = true; g.add(s); } },
  { id: 'rug', n: 'Patterned Rug', p: 70, c: 4, w: 2.4, d: 1.6, flat: 1, cat: 'Living', b(g) { rb(g, 2.4, .015, 1.6, fab('#b5502a'), 0, .008, 0, .005); rb(g, 2.0, .017, 1.2, fab('#f2c230'), 0, .009, 0, .005); rb(g, 1.5, .019, .7, fab('#2f6f5e'), 0, .01, 0, .005); } },
  { id: 'lamp', n: 'Floor Lamp', p: 65, c: 4, w: .4, d: .4, cat: 'Living', b(g) { cy(g, .18, .2, .05, mtl('#2b2f36'), 0, .03, 0, 20); cy(g, .018, .018, 1.5, mtl('#2b2f36'), 0, .78, 0, 10); cy(g, .15, .26, .34, M('#fff1c9', { tex: 'fabric', emissive: '#ffcf7a', emissiveIntensity: .8 }), 0, 1.6, 0, 22); } },
  { id: 'plant', n: 'Potted Plant', p: 40, c: 3, w: .5, d: .5, cat: 'Decor', b(g) { cy(g, .2, .15, .36, M('#c8643b', { tex: 'noise' }), 0, .18, 0, 20); cy(g, .18, .18, .02, M('#4a3426', { tex: 'dirt' }), 0, .35, 0, 18); g.add(mesh(blobGeo(2, .2), LEAF[0], 0, .62, 0, .3, .28, .3), mesh(blobGeo(4, .2), LEAF[1], .12, .8, .05, .2, .2, .2)); } },
  { id: 'bigplant', n: 'Monstera', p: 95, c: 5, w: .6, d: .6, cat: 'Decor', b(g) { cy(g, .25, .2, .45, pls('#f4f1ea'), 0, .23, 0, 20); for (let i = 0; i < 8; i++) { const a = i * .8, l = mesh(SP(.18, 12, 8), LEAF[(i % 3) + 1], Math.cos(a) * .28, .75 + i * .07, Math.sin(a) * .28, 1, .12, 1.6); l.rotation.set(Math.sin(a) * .5, -a, Math.cos(a) * .5); g.add(l); cy(g, .012, .012, .6 + i * .07, LEAF[3], Math.cos(a) * .12, .5 + i * .03, Math.sin(a) * .12, 5); } } },
  { id: 'shelf', n: 'Bookshelf', p: 160, c: 5, w: 1.0, d: .35, cat: 'Decor', b(g) { const w2 = wd(WOOD); rb(g, .04, 1.8, .35, w2, -.48, .9, 0, .01); rb(g, .04, 1.8, .35, w2, .48, .9, 0, .01); bx(g, .96, 1.8, .02, wd(DWOOD), 0, .9, -.165); for (let r = 0; r < 5; r++) { rb(g, .96, .03, .33, w2, 0, .02 + r * .44, 0, .01); if (r === 4) continue; let x = -.42; while (x < .38) { const w = rand(.035, .07), h = rand(.22, .34); rb(g, w, h, .22, pls(pick(['#c0392b', '#2980b9', '#f1c40f', '#27ae60', '#8e44ad', '#ecf0f1', '#d35400'])), x + w / 2, .04 + r * .44 + h / 2, .02, .005); x += w + .008; } } } },
  { id: 'desk', n: 'Work Desk', p: 150, c: 3, w: 1.4, d: .7, cat: 'Office', b(g) { rb(g, 1.4, .05, .7, wd('#e8e4da'), 0, .74, 0, .015); for (const s of [-1, 1]) rb(g, .05, .72, .66, mtl('#2b2f36'), s * .66, .36, 0, .015); rb(g, .4, .5, .6, wd('#e8e4da'), .45, .44, 0, .015); rb(g, .44, .28, .03, M('#151719', { tex: null }), -.2, 1.0, -.2, .01); rb(g, .38, .12, .03, M('#151719', { tex: null }), -.2, .82, -.2, .01); } },
  { id: 'pc', n: 'Gaming Setup', p: 1200, c: 15, w: 1.6, d: .8, cat: 'Office', act: 'tv', b(g) { rb(g, 1.6, .05, .8, M('#16191d', { tex: 'noise', r: .4 }), 0, .74, 0, .015); for (const s of [-1, 1]) rb(g, .05, .72, .76, mtl('#16191d'), s * .76, .36, 0, .015); for (const s of [-1, 1]) { rb(g, .62, .38, .04, M('#0d0f12', { tex: null }), s * .33, 1.06, -.22, .015); const sc = mesh(BOX, screenMat('#ff4fd8'), s * .33, 1.06, -.198, .57, .33, .008); sc.userData.screen = true; g.add(sc); cy(g, .02, .02, .2, mtl('#16191d'), s * .33, .86, -.24, 8); } rb(g, .22, .46, .46, M('#1d2024', { tex: 'metal', m: .4 }), .62, 1.0, .05, .02); bx(g, .01, .4, .4, M('#4fffc1', { tex: null, emissive: '#4fffc1', emissiveIntensity: 1 }), .505, 1.0, .05); rb(g, .48, .025, .16, M('#2b2f36', { tex: null }), 0, .775, .15, .008); rb(g, .07, .025, .1, M('#2b2f36', { tex: null }), .35, .775, .15, .02); } },
  { id: 'ochair', n: 'Office Chair', p: 130, c: 3, w: .6, d: .6, cat: 'Office', b(g) { const f = fab('#2b2f36'); rb(g, .5, .08, .5, f, 0, .5, 0, .03); rb(g, .46, .58, .07, f, 0, .86, -.22, .03); cy(g, .025, .025, .4, mtl('#888'), 0, .27, 0, 10); for (let i = 0; i < 5; i++) { const a = i * 1.2566, l = rb(g, .28, .03, .04, mtl('#555'), Math.cos(a) * .14, .06, Math.sin(a) * .14, .01); l.rotation.y = -a; sp(g, .03, M('#222', { tex: null }), Math.cos(a) * .27, .03, Math.sin(a) * .27); } } },
  { id: 'fridge', n: 'Fridge', p: 500, c: 6, w: .8, d: .7, cat: 'Kitchen', b(g) { const m = M('#e8eef2', { tex: 'metal', m: .3, r: .35 }); rb(g, .8, 1.8, .7, m, 0, .9, 0, .04); bx(g, .79, .012, .02, '#aab', 0, 1.2, .35); for (const y of [1.45, .8]) rb(g, .035, .38, .04, mtl('#999', .3), .32, y, .37, .012); } },
  { id: 'counter', n: 'Kitchen Counter', p: 300, c: 5, w: 1.8, d: .62, cat: 'Kitchen', b(g) { rb(g, 1.8, .84, .58, wd('#f4f1ea'), 0, .42, -.02, .015); rb(g, 1.84, .05, .64, M('#3a3f47', { tex: 'noise', r: .3 }), 0, .865, 0, .015); rb(g, .5, .02, .36, mtl('#9aa0a6', .2), .4, .89, 0, .02); const fau = cy(g, .015, .015, .25, mtl('#c9ccd1', .2), .4, 1.0, -.2, 8); const sp2 = cy(g, .012, .012, .14, mtl('#c9ccd1', .2), .4, 1.12, -.14, 8); sp2.rotation.x = Math.PI / 2; for (let i = -1; i <= 1; i++) { rb(g, .55, .7, .02, wd('#e6e0d4'), i * .59, .43, .28, .01); sp(g, .018, mtl('#888'), i * .59 + .2, .7, .3); } } },
  { id: 'stove', n: 'Stove', p: 380, c: 5, w: .7, d: .62, cat: 'Kitchen', b(g) { rb(g, .7, .86, .6, M('#ecf0f1', { tex: 'metal', m: .2, r: .35 }), 0, .43, 0, .02); rb(g, .7, .03, .6, M('#1d2024', { tex: null, r: .2 }), 0, .875, 0, .01); for (const [x, z] of [[-.16, -.14], [.16, -.14], [-.16, .14], [.16, .14]]) { const b = mesh(TO(.07, .012, 6, 16), mtl('#555'), x, .9, z); b.rotation.x = Math.PI / 2; g.add(b); } rb(g, .5, .32, .02, M('#1d2024', { tex: null, r: .1 }), 0, .42, .3, .02); for (let i = 0; i < 4; i++) cy(g, .02, .02, .03, mtl('#333'), -.24 + i * .16, .78, .31, 10).rotation.x = Math.PI / 2; } },
  { id: 'dtable', n: 'Dining Set', p: 260, c: 5, w: 1.6, d: 1.6, cat: 'Kitchen', b(g) { rb(g, 1.2, .05, .8, wd(WOOD), 0, .75, 0, .02); for (const [x, z] of [[-.55, -.35], [.55, -.35], [-.55, .35], [.55, .35]]) cy(g, .03, .025, .73, wd(DWOOD), x, .37, z, 10); for (const s of [-1, 1]) for (const xx of [-.3, .3]) { rb(g, .4, .04, .4, wd(DWOOD), xx, .45, s * .62, .015); rb(g, .4, .42, .04, wd(DWOOD), xx, .68, s * .8, .015); for (const [lx, lz] of [[-.17, -.17], [.17, -.17], [-.17, .17], [.17, .17]]) cy(g, .015, .015, .44, wd(DWOOD), xx + lx, .22, s * .62 + lz, 6); } } },
  { id: 'neon', n: 'Neon Tubes', p: 250, c: 8, w: .6, d: .3, cat: 'Decor', b(g) { rb(g, .6, .06, .3, mtl('#2b2f36'), 0, .03, 0, .02); cy(g, .035, .035, 1.6, M('#ff4fd8', { tex: null, emissive: '#ff4fd8', emissiveIntensity: 1.6 }), -.15, .86, 0, 12); cy(g, .035, .035, 1.3, M('#4fc1ff', { tex: null, emissive: '#4fc1ff', emissiveIntensity: 1.6 }), .15, .71, 0, 12); } },
  { id: 'aquarium', n: 'Aquarium', p: 700, c: 12, w: 1.3, d: .5, cat: 'Decor', b(g) { rb(g, 1.3, .7, .5, wd(DWOOD), 0, .35, 0, .02); const gl = mesh(BOX, stdMat({ color: '#58b8e0', transparent: true, opacity: .45, emissive: '#1a6080', emissiveIntensity: .5, roughness: .05 }), 0, 1.0, 0, 1.2, .6, .42); gl.userData.noMerge = true; g.add(gl); for (let i = 0; i < 6; i++) sp(g, .04, M(pick(['#ff8a1f', '#ffd23f', '#e5483b']), { tex: null }), rand(-.45, .45), rand(.85, 1.2), rand(-.12, .12), 1.6, .8, .5); g.add(mesh(blobGeo(3, .2), LEAF[3], -.4, .8, 0, .12, .1, .12)); bx(g, 1.2, .04, .42, M('#d8c79a', { tex: 'dirt' }), 0, .72, 0); } },
  { id: 'arcade', n: 'Arcade Cabinet', p: 900, c: 12, w: .7, d: .7, cat: 'Fun', act: 'tv', b(g) { rb(g, .7, 1.8, .7, pls('#5b2a4e'), 0, .9, 0, .03); rb(g, .62, .14, .4, pls('#2b2f36'), 0, 1.05, .25, .02); for (let i = 0; i < 3; i++) sp(g, .03, M(pick(['#e5483b', '#f2c230', '#2e86de']), { tex: null }), -.12 + i * .12, 1.13, .3); const s = mesh(BOX, screenMat('#ffd23f'), 0, 1.42, .3, .55, .45, .02); s.userData.screen = true; g.add(s); rb(g, .7, .2, .06, M('#ff8a1f', { tex: null, emissive: '#ff8a1f', emissiveIntensity: 1 }), 0, 1.72, .33, .02); } },
  { id: 'beanbag', n: 'Bean Bag', p: 110, c: 4, w: .9, d: .9, cat: 'Fun', b(g) { g.add(mesh(blobGeo(5, .12, 20, 14), fab('#ff8a1f'), 0, .3, 0, .48, .32, .48)); } },
  { id: 'speaker', n: 'Tower Speakers', p: 280, c: 6, w: 1.6, d: .4, cat: 'Fun', b(g) { for (const s of [-1, 1]) { rb(g, .32, 1.1, .32, M('#1d2024', { tex: 'wood' }), s * .64, .55, 0, .02); for (const y of [.35, .8]) { const c = mesh(CY(.11, .11, .02, 20), M('#555', { tex: 'fabric' }), s * .64, y, .17); c.rotation.x = Math.PI / 2; g.add(c); } } } },
  { id: 'bag', n: 'Punching Bag', p: 190, c: 6, w: .8, d: .8, cat: 'Fun', b(g) { rb(g, .7, .06, .7, mtl('#2b2f36'), 0, .03, 0, .02); cy(g, .03, .03, 2.1, mtl('#2b2f36'), -.3, 1.05, 0, 10); rb(g, .4, .05, .05, mtl('#2b2f36'), -.1, 2.1, 0, .01); g.add(mesh(CAP(.17, .6, 14), M('#c0392b', { tex: 'fabric', r: .4 }), .08, 1.38, 0)); } },
];
const FURNMAP = Object.fromEntries(FURN.map(f => [f.id, f]));
const WALL_PAINTS = [['#e8dfcc', 'Rental Beige'], ['#f4f1ea', 'Gallery White'], ['#b9d6c4', 'Sage'], ['#a9c6e8', 'Sky'], ['#f2c6b6', 'Peach'], ['#3d4a5c', 'Midnight'], ['#f2d48f', 'Mustard'], ['#c9b6e4', 'Lilac']];
const FLOORS = [['#9b7653', 'Oak Laminate'], ['#5e4636', 'Walnut'], ['#cfc8b9', 'Concrete'], ['#e8e4da', 'White Tile'], ['#3a6e6e', 'Teal Carpet'], ['#7a2e2e', 'Red Carpet']];
const VAN_PAINTS = ['#f4f2ec', '#ff8a1f', '#2f9e6a', '#2e5e9a', '#c0392b', '#16191d', '#f2c230', '#8e44ad'];
