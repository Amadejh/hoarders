
// ================= GAME RUNTIME =================
const P = { pos: new THREE.Vector3(), vy: 0, yaw: 0, pitch: 0, bob: 0, onGround: true, moved: 0, speed: 0 };
let started = false, paused = false, ui = null, driving = false, locked = false, fallbackLook = false, everLocked = false;
let slot = 0, toolCd = 0, mouseDown = false, rmb = false, carrying = null, placing = null;
let job = null, npc = null, lastHit = null, using = 0, avatar = null, avatarTool = null, avYaw = 0;
const keys = {};
const ray = new THREE.Raycaster(); ray.far = 10;
const fwd = new THREE.Vector3(), tmpV = new THREE.Vector3();
const slots = () => state.belt ? 6 : 4;
const curTool = () => TOOLS[state.hotbar[slot]] ? state.hotbar[slot] : 'hands';
const bagCap = () => [15, 28, 45][state.bagLvl];
const cargoCap = () => [100, 180, 320][state.cargoLvl];
const maxSpeed = () => [17, 24, 31][state.engineLvl];
const unlockedTier = () => 1 + (state.jobsDone >= 2) + (state.jobsDone >= 5) + (state.jobsDone >= 9);
function insideBuilding(d, x, z, m = 0) { const [lx, lz] = w2l(d, x, z); return Math.abs(lx) < d.w / 2 - m && Math.abs(lz) < d.d / 2 - m; }
const canMove = () => !paused && (ui === null || ui === 'phone');
const tp = () => state.view === 'tp' && !driving;
const eye = () => tmpV.set(P.pos.x, P.pos.y + 1.6, P.pos.z);
// ---------- popularity, site, ads
const PHOTO_Q = { after: 1, before: .65, progress: .45, general: .3 };
function siteScore(force) {
  const s = state.site; if (!s || (!s.published && !force)) return 0;
  let sc = 10; if (s.name && s.name.trim().length > 2) sc += 10; if (s.tagline) sc += 5; sc += Math.min(15, Object.values(s.services).filter(Boolean).length * 5);
  const ph = s.photos.map(id => state.photos.find(p => p.id === id)).filter(Boolean);
  sc += Math.min(30, ph.reduce((a, p) => a + PHOTO_Q[p.tag] * 8, 0));
  const jobsWithPair = new Set(ph.filter(p => p.tag === 'before').map(p => p.job).filter(j => ph.some(q => q.tag === 'after' && q.job === j))); sc += Math.min(15, jobsWithPair.size * 8);
  sc += Math.min(15, state.jobsDone * 2);
  return Math.min(100, Math.round(sc));
}
const adBoost = () => state.ads.filter(a => a.until >= state.day).reduce((s, a) => s + a.power, 0);
const popEff = () => clamp(state.rep + adBoost() + siteScore() * .15, 0, 100);
const payMult = () => .6 + popEff() / 100 * .8;
const offersMax = () => { const p = popEff(); return p < 20 ? 1 : p < 45 ? 2 : p < 75 ? 3 : 4; };
const heatLabel = h => h < 15 ? 'None' : h < 40 ? 'Low' : h < 70 ? 'High' : 'Extreme';
function changeRep(d, why) { state.rep = clamp(state.rep + d, 0, 100); if (why) toast(`Popularity ${d > 0 ? '+' : ''}${d}: ${why}`, d > 0 ? 'good' : 'bad'); }

// ---------- toasts / modal
function toast(msg, cls = '') {
  const t = document.createElement('div'); t.className = 'toast ' + cls; t.textContent = msg;
  const box = $('#toasts'); box.appendChild(t); while (box.children.length > 5) box.firstChild.remove();
  setTimeout(() => t.remove(), 4600);
}
function modal(title, body, buttons, wide = false) {
  if (ui === 'phone') closePhone(true);
  ui = 'modal'; releaseLock();
  $('#modal .mcard').classList.toggle('wide', wide);
  $('#mtitle').textContent = title; $('#mbody').innerHTML = body;
  const b = $('#mbtns'); b.innerHTML = '';
  for (const [label, cls, fn] of buttons) { const e = document.createElement('button'); e.className = 'btn ' + (cls || ''); e.textContent = label; e.onclick = () => { sfx.click(); if (fn && fn() === false) return; closeModal(); }; b.appendChild(e); }
  $('#modal').classList.remove('hidden');
}
function closeModal() { $('#modal').classList.add('hidden'); stopPreview(); if (ui === 'modal' || ui === 'van') { ui = null; grabLock(); } }
function addMoney(a, label) { state.money += a; if (a > 0) state.totalEarned += a; state.log.unshift({ d: state.day, t: label, a: Math.round(a) }); state.log.length = Math.min(state.log.length, 25); }

// ---------- audio
const AC = {};
function audioInit() {
  if (AC.ctx) return;
  try {
    AC.ctx = new (window.AudioContext || window.webkitAudioContext)();
    AC.master = AC.ctx.createGain(); AC.master.gain.value = state.vol; AC.master.connect(AC.ctx.destination);
    const b = AC.ctx.createBuffer(1, AC.ctx.sampleRate * 2, AC.ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    AC.noise = b;
    const loop = (f, q2, type = 'bandpass') => { const s = AC.ctx.createBufferSource(); s.buffer = b; s.loop = true; const fl = AC.ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q2; const g = AC.ctx.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(AC.master); s.start(); return g; };
    AC.scrub = loop(1400, .9); AC.vac = loop(520, 1.6); AC.rain = loop(2500, .4, 'highpass'); AC.wind = loop(320, .7, 'lowpass');
    const o = AC.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 40;
    const f = AC.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380;
    const g = AC.ctx.createGain(); g.gain.value = 0; o.connect(f).connect(g).connect(AC.master); o.start(); AC.eng = { o, g };
  } catch (e) { }
}
function tone(freq, dur = .12, type = 'sine', vol = .2, slide = 0, delay = 0) {
  if (!AC.ctx) return;
  const t = AC.ctx.currentTime + delay, o = AC.ctx.createOscillator(), g = AC.ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g).connect(AC.master); o.start(t); o.stop(t + dur + .02);
}
function noiseBurst(dur, freq, vol, type = 'lowpass') { if (!AC.ctx) return; const s = AC.ctx.createBufferSource(); s.buffer = AC.noise; const f = AC.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; const g = AC.ctx.createGain(), t = AC.ctx.currentTime; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f).connect(g).connect(AC.master); s.start(t); s.stop(t + dur); }
const sfx = {
  pick: () => tone(480 + Math.random() * 160, .09, 'triangle', .16, 1.7),
  full: () => tone(170, .28, 'square', .07, .7),
  cash: () => { tone(880, .1, 'triangle', .16); tone(1320, .2, 'triangle', .16, 0, .09); },
  click: () => tone(720, .04, 'square', .04),
  horn: () => { tone(330, .4, 'sawtooth', .1); tone(415, .4, 'sawtooth', .08); },
  thud: () => tone(95, .22, 'sine', .3, .5),
  sparkle: () => { tone(1250, .12, 'sine', .12, 1.5); tone(1700, .16, 'sine', .1, 1.4, .08); },
  done: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .18, 'triangle', .14, 0, i * .09)),
  thunder: () => { noiseBurst(2.8, 140, .9); noiseBurst(1.2, 420, .35); },
  shutter: () => { noiseBurst(.06, 3000, .4, 'highpass'); tone(2400, .03, 'square', .05, 0, .07); },
  siren: () => { for (let i = 0; i < 4; i++) { tone(700, .32, 'sawtooth', .07, 1.35, i * .65); tone(945, .32, 'sawtooth', .07, .74, i * .65 + .32); } },
  chirp: () => { const f = rand(2600, 4200); tone(f, .07, 'sine', .05, 1.3); tone(f * 1.1, .06, 'sine', .04, .8, .09); if (Math.random() < .5) tone(f * .9, .08, 'sine', .04, 1.4, .2); },
  cricket: () => { for (let i = 0; i < 3; i++) tone(4600, .025, 'square', .012, 0, i * .05); },
};
function loopGain(g, v) { if (g) g.gain.setTargetAtTime(v, AC.ctx.currentTime, .15); }
let ambT = 0;
function updateAmbient(dt, day) {
  if (!AC.ctx) return;
  const inside = indoorsAt(P.pos.x, P.pos.z) && !driving, att = inside ? .3 : 1;
  loopGain(AC.rain, WXP.rain * .28 * att); loopGain(AC.wind, (.02 + WXP.wind * .1) * att);
  ambT -= dt; if (ambT > 0) return; ambT = rand(.4, 1.6);
  if (inside || WXP.rain > .25) return;
  if (day > .5 && Math.random() < .5) sfx.chirp(); else if (day < .2 && Math.random() < .7) sfx.cricket();
}

// ---------- particles
const PART = [];
const PMATS = { bubble: new THREE.MeshBasicMaterial({ color: '#dff4ff' }), dust: new THREE.MeshBasicMaterial({ color: '#b5aa98' }), gold: new THREE.MeshBasicMaterial({ color: '#ffd23f' }), water: new THREE.MeshBasicMaterial({ color: '#9fd8ff' }), red: new THREE.MeshBasicMaterial({ color: '#c04848' }) };
for (let i = 0; i < 160; i++) { const m = new THREE.Mesh(SP(.025, 6, 4), PMATS.bubble); m.visible = false; scene.add(m); PART.push({ m, life: 0, v: new THREE.Vector3(), g: 0 }); }
let pIdx = 0;
function spawnP(pos, vel, mt, life = .6, grav = 2, s = 1) { const p = PART[pIdx = (pIdx + 1) % PART.length]; p.m.material = PMATS[mt]; p.m.position.copy(pos); p.v.copy(vel); p.life = life; p.max = life; p.g = grav; p.s = s; p.m.visible = true; }
function updateParticles(dt) { for (const p of PART) { if (p.life <= 0) continue; p.life -= dt; if (p.life <= 0) { p.m.visible = false; continue; } p.v.y -= p.g * dt; p.m.position.addScaledVector(p.v, dt); p.m.scale.setScalar(p.s * (.4 + .6 * p.life / p.max)); } }

// ---------- jobs
const FLYING = [];
function clearJobWorld() {
  if (job) for (const e of job.ents) { if (e.obj.parent) e.obj.parent.remove(e.obj); }
  job = null;
  if (npc) { scene.remove(npc); npc = null; }
  jobLights.forEach(l => l.intensity = 0);
  if (carrying && carrying.job) { carrying.e.obj.parent?.remove(carrying.e.obj); carrying = null; }
}
function spawnJob() {
  clearJobWorld();
  const a = state.active; if (!a) return;
  const d = PROP[a.prop], dm = [0, .7, 1, 1.35][a.dirt], area = d.w * d.d, ents = [], crime = !!a.crime;
  const hw = d.w / 2 - .45, hd = d.d / 2 - .45;
  const ok = (x, z, r) => {
    if (Math.abs(x) > hw - r || Math.abs(z) > hd - r) return false;
    for (const w of d.innerRects) if (x > w.minX - r - .15 && x < w.maxX + r + .15 && z > w.minZ - r - .15 && z < w.maxZ + r + .15) return false;
    for (const w of d.furnRects) if (x > w.minX - r && x < w.maxX + r && z > w.minZ - r && z < w.maxZ + r) return false;
    if (Math.abs(x - d.door) < 1 && z > d.d / 2 - 1.3) return false;
    return true;
  };
  const randPos = r => { for (let i = 0; i < 50; i++) { const x = rand(-hw, hw), z = rand(-hd, hd); if (ok(x, z, r)) return [x, z]; } return null; };
  const place = (obj, x, z, y = .1) => { obj.position.set(x, y, z); d.g.add(obj); obj.updateMatrixWorld(true); return obj.getWorldPosition(new THREE.Vector3()); };
  const addHit = (g, r, y) => g.add(mesh(SP(r, 6, 4), HITMAT, 0, y, 0));
  const addTrash = (t, pos, kind = 'trash') => { const g = new THREE.Group(); t.make(g); g.rotation.y = rand(0, 6.28); addHit(g, Math.max(.13, t.s * .7), .08); g.traverse(m => { if (m.isMesh) m.receiveShadow = true; }); const wp = place(g, pos[0], pos[1]); const e = { kind: t.ev ? 'evidence' : kind, obj: g, wp, vol: t.vol, n: t.n }; g.userData.ia = { type: 'item', e }; ents.push(e); };
  const nTrash = Math.round(area * (crime ? .25 : .62) * dm);
  const clusters = Array.from({ length: Math.max(4, Math.round(area / 14)) }, () => { const p = randPos(.3); if (p && Math.random() < .6) { const q2 = [...p]; if (Math.abs(q2[0]) / hw > Math.abs(q2[1]) / hd) q2[0] = Math.sign(q2[0]) * (hw - .5); else q2[1] = Math.sign(q2[1]) * (hd - .5); if (ok(q2[0], q2[1], .2)) return q2; } return p; }).filter(Boolean);
  for (let i = 0; i < nTrash; i++) {
    let pos = null;
    if (Math.random() < .8 && clusters.length) { const c = pick(clusters); for (let k = 0; k < 8; k++) { const x = c[0] + rand(-1.1, 1.1) * Math.random(), z = c[1] + rand(-1.1, 1.1) * Math.random(); if (ok(x, z, .15)) { pos = [x, z]; break; } } }
    if (!pos) pos = randPos(.15); if (!pos) continue;
    addTrash(pickTrash(), pos);
  }
  if (crime) {
    const nEv = 5 + d.tier * 2;
    for (let i = 0; i < nEv * 2; i++) { const pos = randPos(.15); if (!pos) continue; const t = i < nEv ? pick(CRIME_TRASH.filter(c => c.ev)) : pick(CRIME_TRASH.filter(c => !c.ev)); addTrash(t, pos); }
  }
  const nSt = Math.round(area * (crime ? .1 : .07) * dm) + 2;
  for (let i = 0; i < nSt; i++) {
    const pos = randPos(.4); if (!pos) continue;
    const r = rand(.35, .85), cr = crime && Math.random() < .75;
    const m = new THREE.Mesh(pick(STAIN_GEOS), stdMat({ color: cr ? pick(['#5a1414', '#4a0f12', '#6b1d16']) : pick(STAIN_COLS), transparent: true, opacity: .9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: cr ? .15 : .35 }));
    m.rotation.x = -Math.PI / 2; m.rotation.z = rand(0, 6.28); m.scale.setScalar(r); m.receiveShadow = true;
    const wp = place(m, pos[0], pos[1], .102 + i * .0004);
    const e = { kind: 'stain', obj: m, wp, hp: (2.6 + r * 2) * (cr ? 1.7 : 1), r, n: cr ? 'Suspicious Stain' : 'Stain', cr }; e.max = e.hp; m.userData.ia = { type: 'item', e }; ents.push(e);
  }
  const nDu = Math.round(area * (crime ? .04 : .09) * dm) + 2;
  for (let i = 0; i < nDu; i++) {
    const pos = randPos(.3); if (!pos) continue;
    const s = rand(.7, 1.3), m = mesh(blobGeo(randi(1, 6), .3, 12, 8), DUST_MAT, 0, 0, 0, .28 * s, .09 * s, .28 * s); m.rotation.y = rand(0, 6); m.receiveShadow = true;
    const wp = place(m, pos[0], pos[1], .1);
    const e = { kind: 'dust', obj: m, wp, hp: 2 * s, s }; e.max = e.hp; m.userData.ia = { type: 'item', e }; ents.push(e);
  }
  const nBu = crime ? 2 : Math.max(1, Math.round(area / 45 * dm));
  for (let i = 0; i < nBu; i++) {
    const pos = randPos(1.0); if (!pos) continue;
    const b = crime && i === 0 ? CRIME_BULKY[0] : pick(d.tier >= 2 ? BULKY : BULKY.filter(b2 => !b2.dolly)), g = new THREE.Group(); b.make(g); g.rotation.y = rand(0, 6.28); shadowAll(g);
    const wp = place(g, pos[0], pos[1]);
    const e = { kind: 'bulky', obj: g, wp, vol: b.vol, n: b.n, dolly: !!b.dolly, ev: !!b.ev }; g.userData.ia = { type: 'item', e }; ents.push(e);
  }
  const nVa = randi(1, 2) + (d.tier - 1) + (crime ? 1 : 0);
  for (let i = 0; i < nVa; i++) {
    const pos = randPos(.2); if (!pos) continue;
    const v = crime && i === 0 ? VALUABLES[7] : pick(VALUABLES), g = new THREE.Group(); v.make(g); addHit(g, .16, .06);
    const wp = place(g, pos[0], pos[1]);
    const e = { kind: 'val', obj: g, wp, n: v.n, value: randi(v.v[0], v.v[1]) * (crime ? 2 : 1), cash: !!v.cash }; g.userData.ia = { type: 'item', e }; ents.push(e);
  }
  const W = { trash: 1, evidence: 2, stain: 1.5, dust: 1, bulky: 3, val: 0 };
  job = { d, ents, W, crime, total: ents.reduce((s, e) => s + W[e.kind], 0) };
  npc = buildHuman(crime ? { ...randomLook(), top: 'hoodie', topC: '#1d1f22', pants: 'joggers', pantsC: '#2c2f33', hat: 'cap', hatC: '#16191d', glasses: 'shades', beard: pick(['stubble', 'none']), body: 'm' } : randomLook());
  const [nx, nz] = l2w(d, d.door + 1.6, d.d / 2 + 2.4); npc.position.set(nx, ground(nx, nz), nz); npc.rotation.y = d.ang; scene.add(npc);
  npc.userData.ia = { type: 'npc' };
  const [l1x, l1z] = l2w(d, -d.w / 4, 0), [l2x, l2z] = l2w(d, d.w / 4, 0), ly = d.y + (d.h || 2.8) - .4;
  jobLights[0].position.set(l1x, ly, l1z); jobLights[1].position.set(l2x, ly, l2z);
  jobLights.forEach(l => { l.intensity = 6; l.distance = Math.max(14, d.w); l.color.set(crime ? '#ffd0b0' : '#ffe0b0'); });
}
function jobStats() {
  if (!job) return null;
  let rem = 0; const c = { trash: 0, evidence: 0, stain: 0, dust: 0, bulky: 0, val: 0 }; let ev = 0;
  for (const e of job.ents) { if (e.done) continue; c[e.kind]++; rem += job.W[e.kind]; if (e.kind === 'evidence' || e.ev) ev++; }
  return { clean: clamp(1 - rem / job.total, 0, 1), c, ev };
}

// ---------- offers
const CLIENTS = ['Gary P.', 'Mrs. Henderson', 'Dale "Two Sheds"', 'Linda K.', 'Uncle Bob', 'Marjorie', 'Prof. Pickles', 'Sandra B.', 'Big Mike', 'Rita M.', 'Old Man Jenkins', 'Brenda', 'Chad (landlord)', 'Nana Rose', 'Vince', 'Dr. Fennimore', 'Tammy', 'Kev'];
const MSGS = [[],
  ['Had a few friends over... for a few weeks. Could use a hand.', 'My son moved out and left his room like a crime scene. No questions please.', 'Just a bit of clutter. My wife says it\'s a problem. I say it\'s a collection.', 'Spring cleaning, but I\'m three springs late.', 'Moving out Friday. Want my deposit back. Help.'],
  ['I keep things in case I need them. I have not needed them.', 'There\'s a path from the door to the couch. Please keep the path. Lose everything else.', 'The pizza boxes are load-bearing at this point. Be careful.', 'Landlord inspection on Friday. I am begging you.', 'My cat stopped coming inside. That\'s when I knew.'],
  ['My late uncle kept EVERYTHING. Nobody has seen the floor since 2009.', 'Something lives under the newspapers. It has a name now. It\'s Kevin.', 'The smell is... strong. Bring the good gloves.', 'The neighbours called the city. The city called you.', 'I opened the door and a wave of bottles came out. Please come quickly.']];
const CRIME_MSGS = ['Need a place cleaned tonight. No questions, no cops. Cash on completion.', 'There was an... incident. Make it disappear and you get paid triple.', 'A friend of a friend says you\'re discreet. Prove it.', 'Things got messy. You clean, you forget, you get paid.', 'Bring bleach. Lots of it. Don\'t talk to anyone.'];
const AV_COLS = ['#ff8a1f', '#2f9e6a', '#2e5e9a', '#c0392b', '#8e44ad', '#d35400', '#16a085'];
function genOffer(prop, dirt, forceCrime) {
  const tier = unlockedTier();
  const taken = new Set([state.active?.prop, ...state.offers.map(o => o.prop)]);
  const crimeCh = state.jobsDone >= 1 ? .17 + (state.site?.services?.bio ? .15 : 0) : 0;
  const crime = forceCrime || (!prop && Math.random() < crimeCh);
  const avail = PROPS.filter(p => !taken.has(p.id) && (crime ? p.tier <= Math.max(2, tier) : !p.crimeOnly && p.tier <= tier));
  if (!avail.length && !prop) return null;
  const p = prop ? PROP[prop] : (Math.random() < .55 ? avail.reduce((a, b) => b.tier > a.tier ? b : a) : pick(avail));
  const dt = dirt || randi(1, 3);
  if (crime) return { id: Math.random().toString(36).slice(2), prop: p.id, crime: true, client: 'Unknown number', msg: pick(CRIME_MSGS), dirt: 2, pay: Math.round(p.pay * 3.2 * rand(.9, 1.2) / 10) * 10, col: '#16191d' };
  return { id: Math.random().toString(36).slice(2), prop: p.id, client: pick(CLIENTS), msg: pick(MSGS[dt]), dirt: dt, pay: Math.round(p.pay * (.7 + .3 * dt) * payMult() * rand(.92, 1.12) / 5) * 5, col: pick(AV_COLS) };
}
function refillOffers() { const mx = offersMax(); while (state.offers.length > mx) state.offers.pop(); while (state.offers.length < mx) { const o = genOffer(); if (!o) break; state.offers.push(o); } }

// ---------- waypoint
let waypoint = null;
const beam = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, 80, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#ff8a1f', transparent: true, opacity: .35, depthWrite: false, side: THREE.DoubleSide }));
beam.visible = false; scene.add(beam);
const beamTop = mesh(new THREE.OctahedronGeometry(.6), new THREE.MeshBasicMaterial({ color: '#ffd23f' })); beamTop.visible = false; scene.add(beamTop);
function setWaypoint(x, z, label) { waypoint = { x, z, label, y: ground(x, z) }; beam.position.set(x, waypoint.y + 40, z); toast('Waypoint: ' + label); }
function jobWaypoint() { if (!state.active) return; const d = PROP[state.active.prop]; const [x, z] = l2w(d, d.door, d.d / 2 + 2); setWaypoint(x, z, d.name); }

// ---------- player furniture
const furnObjs = [];
function buildFurnObj(f) { const def = FURNMAP[f.id]; const g = new THREE.Group(); def.b(g); shadowAll(g); g.position.set(f.x, .1, f.z); g.rotation.y = f.r * Math.PI / 2; HOME.g.add(g); g.userData.ia = { type: 'furn', f }; return g; }
function footprint(f) { const def = FURNMAP[f.id], odd = f.r % 2, w = (odd ? def.d : def.w) / 2, d = (odd ? def.w : def.d) / 2; return { minX: f.x - w, maxX: f.x + w, minZ: f.z - d, maxZ: f.z + d }; }
function rebuildFurniture() {
  for (const o of furnObjs) HOME.g.remove(o); furnObjs.length = 0;
  for (const f of state.furniture) furnObjs.push(buildFurnObj(f));
  FURNCOLL = state.furniture.filter(f => !FURNMAP[f.id].flat).map(f => { const r = footprint(f); return rectOBB(HOME, r.minX + .05, r.minZ + .05, r.maxX - .05, r.maxZ - .05); });
}
const comfort = () => state.furniture.reduce((s, f) => s + FURNMAP[f.id].c, 0) + (state.wall !== '#e8dfcc' ? 3 : 0) + (state.floor !== '#9b7653' ? 3 : 0);
const restedFor = c => c >= 80 ? 1.25 : c >= 45 ? 1.15 : c >= 20 ? 1.08 : 1;
function placementValid(f) {
  const r = footprint(f), def = FURNMAP[f.id];
  if (r.minX < -6.85 || r.maxX > 6.85 || r.minZ < -4.85 || r.maxZ > 4.85) return false;
  for (const w of HOME.innerRects) if (r.minX < w.maxX && r.maxX > w.minX && r.minZ < w.maxZ && r.maxZ > w.minZ) return false;
  if (r.minX < -2.95 && r.minZ < -1.45) return false;
  if (r.maxX > -2.65 && r.minX < -1.15 && r.minZ < -4.15) return false;
  if (r.maxX > HOME.door - .8 && r.minX < HOME.door + .8 && r.maxZ > 3.8) return false;
  if (def.flat) return true;
  for (const o of state.furniture) { if (FURNMAP[o.id].flat) continue; const q2 = footprint(o); if (r.minX < q2.maxX - .02 && r.maxX > q2.minX + .02 && r.minZ < q2.maxZ - .02 && r.maxZ > q2.minZ + .02) return false; }
  return true;
}
const GHOST_OK = new THREE.MeshBasicMaterial({ color: '#3fd47f', transparent: true, opacity: .45, depthWrite: false });
const GHOST_BAD = new THREE.MeshBasicMaterial({ color: '#e5483b', transparent: true, opacity: .45, depthWrite: false });
function startPlacing(id, from = null) {
  if (placing) cancelPlacing();
  const g = new THREE.Group(); FURNMAP[id].b(g); g.traverse(m => { if (m.isMesh) { m.material = GHOST_OK; m.castShadow = false; } });
  HOME.g.add(g);
  placing = { id, g, rot: from ? from.r : 0, from, ok: false, f: { id, x: 0, z: 0, r: 0 } };
  toast('Placing ' + FURNMAP[id].n + ': LMB place · R rotate · RMB cancel · Backspace sell', 'gold');
}
function updatePlacing() {
  if (!placing) return;
  camera.getWorldDirection(fwd);
  const fy = HOME.y + .1, t = (fy - camera.position.y) / fwd.y;
  let lx = 0, lz = 0, ok = false;
  if (fwd.y < -.05 && t > 0 && t < 12) {
    [lx, lz] = w2l(HOME, camera.position.x + fwd.x * t, camera.position.z + fwd.z * t); lx = Math.round(lx * 4) / 4; lz = Math.round(lz * 4) / 4;
    placing.f = { id: placing.id, x: lx, z: lz, r: placing.rot }; ok = placementValid(placing.f);
  }
  placing.ok = ok; placing.g.visible = fwd.y < -.05;
  placing.g.position.set(lx, .1, lz); placing.g.rotation.y = placing.rot * Math.PI / 2;
  const m = ok ? GHOST_OK : GHOST_BAD; placing.g.traverse(o => { if (o.isMesh) o.material = m; });
}
function confirmPlacing() { if (!placing) return; if (!placing.ok) { toast("Can't place it there", 'bad'); sfx.full(); return; } state.furniture.push(placing.f); HOME.g.remove(placing.g); placing = null; rebuildFurniture(); sfx.thud(); save(); }
function cancelPlacing() { if (!placing) return; HOME.g.remove(placing.g); if (placing.from) state.furniture.push(placing.from); else { state.furnStore.push(placing.id); toast(FURNMAP[placing.id].n + ' put in storage (Nestly app)'); } placing = null; rebuildFurniture(); }
function sellPlacing() { if (!placing) return; const def = FURNMAP[placing.id], r = Math.round(def.p * .5); HOME.g.remove(placing.g); placing = null; addMoney(r, 'Sold ' + def.n); toast('Sold ' + def.n + ' for ' + fmt(r), 'good'); sfx.cash(); rebuildFurniture(); save(); }

// ================= INPUT =================
function grabLock() { if (fallbackLook || !started) return; try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => lockFailed()); } catch (e) { lockFailed(); } }
function lockFailed() { if (!everLocked) enableFallback(); else if (!ui) showPause(); }
function releaseLock() { if (document.pointerLockElement) document.exitPointerLock(); mouseDown = false; }
function enableFallback() { if (fallbackLook) return; fallbackLook = true; hidePause(); toast('Mouse lock is blocked here: hold the right mouse button and drag to look (arrow keys turn too). Open the page in its own tab for full mouse look.', 'gold'); }
document.addEventListener('pointerlockerror', () => lockFailed());
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === canvas; if (locked) everLocked = true; if (!locked && started && !ui && !fallbackLook) showPause(); else hidePause(); });
function showPause() { paused = true; $('#pause').classList.remove('hidden'); }
function hidePause() { paused = false; $('#pause').classList.add('hidden'); }
$('#pause').addEventListener('click', () => { hidePause(); grabLock(); });
const typing = e => e.target && (e.target.tagName === 'INPUT' && e.target.type !== 'range' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT');
addEventListener('keydown', e => {
  if (typing(e)) { if (e.code === 'Escape') e.target.blur(); return; }
  if (e.code === 'Tab') e.preventDefault();
  if (['Space', 'ArrowUp', 'ArrowDown', 'Enter'].includes(e.code) && started) e.preventDefault();
  keys[e.code] = true; if (!e.repeat) onKey(e.code);
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouseDown = false; rmb = false; });
canvas.addEventListener('mousedown', e => {
  audioInit(); if (!started) return;
  if (e.button === 2) rmb = true;
  if (ui) return;
  if (paused) { hidePause(); grabLock(); return; }
  if (!locked && !fallbackLook) grabLock();
  if (e.button === 0) { mouseDown = true; if (placing) confirmPlacing(); else if (!driving) primary(true); }
  if (e.button === 2 && placing) cancelPlacing();
});
addEventListener('mouseup', e => { if (e.button === 0) mouseDown = false; if (e.button === 2) rmb = false; });
addEventListener('contextmenu', e => { if (started) e.preventDefault(); });
addEventListener('mousemove', e => {
  if (!started || paused || (ui && ui !== 'phone')) return;
  const free = ui === 'phone' ? rmb : (locked || (fallbackLook && (rmb || mouseDown)));
  if (!free) return;
  const s = .0022 * state.sens;
  if (driving) { van.camYaw = (van.camYaw || 0) - e.movementX * s; return; }
  P.yaw -= e.movementX * s; P.pitch = clamp(P.pitch - e.movementY * s, -1.45, 1.45);
});
addEventListener('wheel', e => { if (!started || ui || driving || placing) return; let n = slot; const dir = Math.sign(e.deltaY); for (let i = 0; i < slots(); i++) { n = (n + dir + slots()) % slots(); if (state.hotbar[n]) break; } selectSlot(n); }, { passive: true });
function onKey(c) {
  if (!started) return;
  if (c === 'Tab' || c === 'KeyP') { if (ui === 'phone') closePhone(); else if (!ui && !paused) openPhone(); return; }
  if (c === 'Escape') { if (ui === 'phone') closePhone(); else if (ui) closeModal(); else if (placing) cancelPlacing(); return; }
  if (paused || (ui && ui !== 'phone')) return;
  if (c === 'KeyV') { setView(state.view === 'fp' ? 'tp' : 'fp'); return; }
  if (c === 'KeyF') { if (!state.headlamp) toast('No headlamp yet: buy one in ToolDepot'); else { headlamp.intensity = headlamp.intensity ? 0 : 40; sfx.click(); } return; }
  if (c === 'KeyC' && ui === 'phone' && phoneApp === 'camera') { takePhoto(); return; }
  if (driving) { if (c === 'KeyH') sfx.horn(); if (c === 'KeyE' && !ui) exitVan(); return; }
  if (c === 'Space' && P.onGround) { P.vy = 5.2; P.onGround = false; }
  if (ui) return;
  if (placing) { if (c === 'KeyR') { placing.rot = (placing.rot + 1) % 4; sfx.click(); } if (c === 'Backspace' || c === 'Delete') sellPlacing(); return; }
  if (c.startsWith('Digit')) { const n = +c.slice(5) - 1; if (n >= 0 && n < slots() && state.hotbar[n]) selectSlot(n); }
  if (c === 'KeyE') interact();
  if (c === 'KeyX') moveFurniture();
  if (c === 'KeyG' && carrying) dropCarry();
}
function selectSlot(n) { slot = n; sfx.click(); renderHotbar(); for (const k in VM) VM[k].visible = k === curTool(); attachAvatarTool(); }

// ================= AVATAR / VIEW =================
function rebuildAvatar() {
  if (avatar) scene.remove(avatar);
  avatar = buildHuman(state.look); avatar.position.copy(P.pos); scene.add(avatar);
  avatar.visible = tp(); avatarTool = null; attachAvatarTool(); buildViewmodels();
}
function attachAvatarTool() {
  if (!avatar) return; const hand = avatar.userData.hands[0];
  if (avatarTool) hand.remove(avatarTool); avatarTool = null;
  const id = curTool(); if (id === 'hands') return;
  avatarTool = toolModel(id); avatarTool.position.set(.0, -.07, 0); hand.add(avatarTool); shadowAll(avatarTool);
}
function setView(v) {
  state.view = v; sfx.click();
  if (carrying) { const o = carrying.e.obj; if (v === 'tp') { avatar.attach(o); o.position.set(0, 1.05, .62); o.rotation.set(0, Math.PI / 2, 0); } else { camera.attach(o); o.position.set(0, -.95, -1.55); o.rotation.set(0, Math.PI / 2, 0); } }
  toast(v === 'tp' ? 'Third person (V to switch back)' : 'First person');
}
const camTarget = new THREE.Vector3();
function updateView(dt) {
  if (!avatar) return;
  avatar.visible = tp() || driving ? !driving && tp() : false;
  viewmodel.visible = !tp() && !driving && started;
  if (driving) return;
  // avatar follow
  avatar.position.copy(P.pos);
  const movingYaw = P.speed > .2 ? Math.atan2(P.mvx, P.mvz) : null;
  const target = (using || mouseDown || placing) ? P.yaw + Math.PI : movingYaw ?? avYaw;
  avYaw = lerpAng(avYaw, target, 1 - Math.exp(-dt * 10)); avatar.rotation.y = avYaw;
  animHuman(avatar, P.onGround ? P.speed : 0, dt, curTool() !== 'hands' ? .8 : (using ? .6 : 0));
  if (using && curTool() !== 'hands') { const u = avatar.userData, t = performance.now() / 1000; u.arms[0].rotation.x = -1.05 + Math.sin(t * 16) * .18; }
  if (tp()) {
    const head = new THREE.Vector3(P.pos.x, P.pos.y + 1.55, P.pos.z);
    const dir = new THREE.Vector3(-Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch));
    const right = new THREE.Vector3(Math.cos(P.yaw), 0, -Math.sin(P.yaw));
    let dist = 3.1;
    for (let t = .4; t <= 3.1; t += .2) { const x = head.x - dir.x * t + right.x * .45 * t / 3.1, z = head.z - dir.z * t + right.z * .45 * t / 3.1, y = head.y - dir.y * t; if (COLL.some(o => o.r > .8 && o.r < 60 && inOBB(o, x, z, .25)) || (indoorsAt(P.pos.x, P.pos.z) && !indoorsAt(x, z))) { dist = Math.max(.4, t - .3); break; } if (y < ground(x, z) + .3) { dist = Math.max(.4, t - .2); break; } }
    camTarget.copy(head).addScaledVector(dir, -dist).addScaledVector(right, .45 * dist / 3.1);
    camera.position.lerp(camTarget, 1 - Math.exp(-dt * 18)); camera.rotation.set(P.pitch, P.yaw, 0, 'YXZ');
    if (indoorsAt(P.pos.x, P.pos.z)) { const d = [...PROPS, HOME].find(b => insideBuilding(b, P.pos.x, P.pos.z)); if (d) camera.position.y = Math.min(camera.position.y, d.y + (d.h || 2.8) - .25); }
  }
}

// ================= INTERACTION =================
const rayList = [], EXTRA_IA = [];
function castRay() {
  rayList.length = 0;
  for (const m of RAY_STATIC) rayList.push(m);
  if (job) for (const e of job.ents) if (!e.done && !e.flying && (!carrying || carrying.e !== e)) rayList.push(e.obj);
  rayList.push(van.g); if (npc) rayList.push(npc);
  for (const o of furnObjs) rayList.push(o); for (const o of EXTRA_IA) rayList.push(o);
  ray.setFromCamera({ x: 0, y: 0 }, camera); ray.far = tp() ? 13 : 7;
  const hits = ray.intersectObjects(rayList, true), e0 = eye().clone(); camera.getWorldDirection(fwd);
  for (const h of hits) {
    if (tp() && h.point.clone().sub(e0).dot(fwd) < .1) continue;
    let o = h.object; while (o && !o.userData.ia) o = o.parent; if (!o) continue;
    return { ia: o.userData.ia, obj: o, point: h.point, dist: tp() ? h.point.distanceTo(e0) : h.distance };
  }
  return null;
}
function nearShop() { if (driving) return null; for (const s of SHOP_POINTS) if (Math.hypot(s.x - P.pos.x, s.z - P.pos.z) < 2.6) return s; return null; }
function vanPart(point) { const l = van.g.worldToLocal(point.clone()); return l.z < .6 ? 'back' : 'front'; }
function promptFor(h) {
  const tool = TOOLS[curTool()];
  if (placing) return placing.ok ? '<b>LMB</b> place · <b>R</b> rotate · <b>RMB</b> cancel' : 'Find a free spot inside your apartment';
  if (carrying) { if (h && h.ia.type === 'van' && h.dist < 3.6 && vanPart(h.point) === 'back') return '<b>E</b> Load ' + esc(carrying.e.n) + ' into van'; return 'Carrying ' + esc(carrying.e.n) + ' · <b>G</b> drop · take it to the van'; }
  const sh = nearShop(); if (sh) return `<b>E</b> Enter ${esc(sh.name[0] + sh.name.slice(1).toLowerCase())}`;
  if (!h) return '';
  const t = h.ia.type;
  if (t === 'item') {
    const e = h.ia.e;
    if (e.kind === 'trash' || e.kind === 'evidence') { const nm = (e.kind === 'evidence' ? '<span style="color:#ff8f8f">' : '<span>') + esc(e.n) + '</span>'; if (tool.kind === 'pick' && h.dist <= tool.reach) return '<b>LMB</b> Pick up ' + nm + ` <span style="opacity:.7">(${e.vol})</span>`; if (h.dist < 4.5) return tool.kind === 'pick' ? nm + ' · get closer' : nm + ' · switch to Hands [1]' + (state.owned.grabber ? ' or Grabber' : ''); }
    if (e.kind === 'val' && h.dist < 4.5) { if (tool.kind === 'pick' && h.dist <= tool.reach) return '<b>LMB</b> Pick up <span style="color:#ffd23f">✦ ' + esc(e.n) + '</span>'; return '<span style="color:#ffd23f">✦ ' + esc(e.n) + '</span> · ' + (tool.kind === 'pick' ? 'get closer' : 'use Hands'); }
    if (e.kind === 'bulky' && h.dist < 3.4) { if (e.dolly && !state.dolly) return esc(e.n) + ' · too heavy, buy a Dolly'; return '<b>E</b> Carry ' + esc(e.n) + ` <span style="opacity:.7">(${e.vol})</span>`; }
    if (e.kind === 'stain' && h.dist < 5.6) { if (tool.t && tool.t.includes('stain')) return h.dist <= tool.reach ? 'Hold <b>LMB</b> to scrub' + (e.cr ? ' (tough)' : '') : 'Get closer to scrub'; return esc(e.n) + ' · use Sponge' + (state.owned.mop ? ' or Mop' : ''); }
    if (e.kind === 'dust' && h.dist < 5.6) { if ((tool.t && tool.t.includes('dust')) || tool.kind === 'vac') return h.dist <= tool.reach ? 'Hold <b>LMB</b> to ' + (tool.kind === 'vac' ? 'vacuum' : 'sweep') : 'Get closer'; return 'Dust pile · use Broom' + (state.owned.vac ? ' or Shop-Vac' : ''); }
  }
  if (t === 'van' && h.dist < 3.6) return vanPart(h.point) === 'back' ? '<b>E</b> Open van (empty bag, swap tools)' : '<b>E</b> Drive van';
  if (t === 'npc' && h.dist < 3.5) return '<b>E</b> Talk to ' + esc(state.active?.crime ? 'the contact' : state.active?.client || 'client');
  if (t === 'closet' && h.dist < 3) return '<b>E</b> Open closet (change outfit)';
  if (t === 'furn' && h.dist < 3.2) { const def = FURNMAP[h.ia.f.id]; let s = esc(def.n) + ' · '; if (def.sleep) s += '<b>E</b> Sleep · '; if (def.act) s += '<b>E</b> Turn on/off · '; return s + '<b>X</b> Move'; }
  return '';
}
function interact() {
  const h = lastHit;
  if (carrying) { if (h && h.ia.type === 'van' && h.dist < 3.6 && vanPart(h.point) === 'back') loadCarry(); else dropCarry(); return; }
  const sh = nearShop(); if (sh) { if (sh.type === 'tooldepot') openPhone('shop'); else openStyle(sh.type); return; }
  if (!h) return;
  const t = h.ia.type;
  if (t === 'item' && h.ia.e.kind === 'bulky' && h.dist < 3.4) {
    const e = h.ia.e; if (e.dolly && !state.dolly) { toast('Too heavy to lift alone. Buy a Hand Truck Dolly in ToolDepot.', 'bad'); sfx.full(); return; }
    carrying = { e, job: true };
    if (tp()) { avatar.attach(e.obj); e.obj.position.set(0, 1.05, .62); } else { camera.attach(e.obj); e.obj.position.set(0, -.95, -1.55); }
    e.obj.rotation.set(0, Math.PI / 2, 0); e.obj.scale.setScalar(Math.max(.55, Math.min(1, 1.1 / Math.max(.5, e.vol / 10)))); sfx.thud(); return;
  }
  if (t === 'van' && h.dist < 3.6) { if (vanPart(h.point) === 'back') openVanPanel(); else enterVan(); return; }
  if (t === 'npc' && h.dist < 3.5) { talkClient(); return; }
  if (t === 'closet' && h.dist < 3) { openStyle('closet'); return; }
  if (t === 'furn' && h.dist < 3.2) {
    const def = FURNMAP[h.ia.f.id];
    if (def.sleep) return trySleep();
    if (def.act) { h.obj.traverse(m => { if (m.userData.screen) m.material.emissiveIntensity = m.material.emissiveIntensity ? 0 : 1.2; }); sfx.click(); }
  }
}
function moveFurniture() { const h = lastHit; if (!h || h.ia.type !== 'furn' || h.dist > 3.2) return; const f = h.ia.f; state.furniture = state.furniture.filter(x => x !== f); rebuildFurniture(); startPlacing(f.id, f); }
function dropCarry() {
  const e = carrying.e; scene.attach(e.obj);
  const fx = -Math.sin(tp() ? avYaw + Math.PI : P.yaw), fz = -Math.cos(tp() ? avYaw + Math.PI : P.yaw);
  const p = new THREE.Vector3(P.pos.x + fx * 1.1, 0, P.pos.z + fz * 1.1);
  const y = job && insideBuilding(job.d, p.x, p.z) ? job.d.y + .1 : ground(p.x, p.z);
  e.obj.position.set(p.x, y, p.z); e.obj.rotation.set(0, P.yaw, 0); e.obj.scale.setScalar(1);
  e.wp = e.obj.position.clone(); carrying = null; sfx.thud();
}
function loadCarry() {
  const e = carrying.e;
  if (state.cargo + e.vol > cargoCap()) { toast(`Van is full (${state.cargo}/${cargoCap()}). Drive to the City Dump to unload.`, 'bad'); sfx.full(); return; }
  state.cargo += e.vol; e.obj.parent?.remove(e.obj); e.done = true; carrying = null; sfx.thud(); toast(`Loaded ${e.n} (+${e.vol} cargo)`, 'good'); checkJobTip();
}
function primary(click) {
  const tool = TOOLS[curTool()], h = lastHit;
  if (tool.kind !== 'pick' || toolCd > 0 || !h || h.ia.type !== 'item') return;
  const e = h.ia.e; if (h.dist > tool.reach) return;
  if (e.kind === 'trash' || e.kind === 'evidence') { if (state.bag + e.vol > bagCap()) { if (click) { toast('Bag is full! Empty it at the back of your van.', 'bad'); sfx.full(); } return; } collect(e); toolCd = tool.cd / state.rested; }
  else if (e.kind === 'val') { collect(e); toolCd = tool.cd; }
}
function collect(e) {
  e.flying = true; scene.attach(e.obj); FLYING.push({ e, t: 0, from: e.obj.position.clone(), s: e.obj.scale.x });
  if (e.kind === 'trash' || e.kind === 'evidence') { state.bag += e.vol; sfx.pick(); }
  if (e.kind === 'val') {
    sfx.sparkle();
    if (e.cash) { addMoney(e.value, 'Found cash'); toast(`Found ${e.n}: ${fmt(e.value)} cash!`, 'gold'); }
    else { state.finds.push({ n: e.n, v: e.value }); toast(`Found ${e.n}! Sell it on Flipr (~${fmt(e.value)})`, 'gold'); }
    for (let i = 0; i < 12; i++) spawnP(e.wp.clone().setY(e.wp.y + .2), new THREE.Vector3(rand(-1, 1), rand(1, 3), rand(-1, 1)), 'gold', .8, 4);
  }
}
function updateFlying(dt) {
  const target = tp() ? new THREE.Vector3(P.pos.x, P.pos.y + 1, P.pos.z) : (camera.getWorldDirection(fwd), camera.position.clone().addScaledVector(fwd, .5).add(new THREE.Vector3(0, -.35, 0)));
  for (let i = FLYING.length - 1; i >= 0; i--) {
    const f = FLYING[i]; f.t += dt / .22;
    f.e.obj.position.lerpVectors(f.from, target, Math.min(1, f.t * f.t));
    f.e.obj.scale.setScalar(f.s * Math.max(.05, 1 - f.t));
    if (f.t >= 1) { scene.remove(f.e.obj); f.e.done = true; FLYING.splice(i, 1); checkJobTip(); }
  }
}
function checkJobTip() { if (!job) return; const s = jobStats(); if (s.clean >= .9 && !job.told) { job.told = true; toast(job.crime ? `${Math.round(s.clean * 100)}% clean. Talk to your contact outside${s.ev ? `, but ${s.ev} piece(s) of evidence are still lying around!` : '.'}` : `${Math.round(s.clean * 100)}% clean! Talk to ${state.active.client} outside to get paid (or keep going for a bonus).`, 'good'); sfx.done(); } }
function useTool(dt) {
  const id = curTool(), tool = TOOLS[id];
  using = Math.max(0, using - dt * 4);
  let scrubbing = 0, vacuum = 0;
  if (mouseDown && !ui && !paused && !driving && !placing) {
    if (tool.kind === 'pick') primary(false);
    else if (tool.kind === 'scrub' && job) {
      using = 1; const h = lastHit;
      if (h && h.dist <= tool.reach) {
        const p = h.point; let hit = 0;
        for (const e of job.ents) {
          if (e.done || !(e.kind === 'stain' || e.kind === 'dust') || !tool.t.includes(e.kind)) continue;
          const dx = e.wp.x - p.x, dz = e.wp.z - p.z, rr = tool.radius + (e.r || .3) * .5;
          if (dx * dx + dz * dz > rr * rr || Math.abs(e.wp.y - p.y) > 1.2) continue;
          e.hp -= tool.power * state.rested * dt; hit++;
          if (e.kind === 'stain') e.obj.material.opacity = .9 * Math.max(0, e.hp / e.max);
          else { const k = Math.max(.05, e.hp / e.max); e.obj.scale.set(.28 * e.s * k, .09 * e.s * k, .28 * e.s * k); }
          if (Math.random() < .35) spawnP(e.wp.clone().setY(e.wp.y + .05), new THREE.Vector3(rand(-.8, .8), rand(.5, 1.6), rand(-.8, .8)), e.kind === 'stain' ? (e.cr ? 'red' : 'bubble') : 'dust', .5, 3);
          if (e.hp <= 0) { e.done = true; e.obj.parent.remove(e.obj); tone(900, .06, 'sine', .08, 1.4); checkJobTip(); }
        }
        if (hit) scrubbing = 1;
        if (id === 'washer') { camera.getWorldDirection(fwd); const o = (tp() ? new THREE.Vector3(P.pos.x, P.pos.y + 1.3, P.pos.z) : camera.position.clone()).addScaledVector(fwd, .6); o.y -= .2; for (let i = 0; i < 2; i++) { const v = p.clone().sub(o).normalize().multiplyScalar(14).add(new THREE.Vector3(rand(-.6, .6), rand(-.6, .6), rand(-.6, .6))); spawnP(o, v, 'water', p.distanceTo(o) / 14, 0, .8); } scrubbing = 1; }
      }
    } else if (tool.kind === 'vac' && job) {
      using = 1; vacuum = 1; camera.getWorldDirection(fwd); const e0 = eye().clone();
      for (const e of job.ents) {
        if (e.done || e.flying || !(e.kind === 'dust' || ((e.kind === 'trash' || e.kind === 'evidence') && e.vol <= 2))) continue;
        tmpV.copy(e.wp).sub(e0); const d = tmpV.length(); if (d > tool.reach || tmpV.normalize().dot(fwd) < .88) continue;
        if (e.kind === 'dust') {
          e.hp -= tool.power * state.rested * dt; const k = Math.max(.05, e.hp / e.max); e.obj.scale.set(.28 * e.s * k, .09 * e.s * k, .28 * e.s * k);
          if (Math.random() < .5) spawnP(e.wp.clone().setY(e.wp.y + .1), e0.clone().sub(e.wp).normalize().multiplyScalar(4), 'dust', .3, 0);
          if (e.hp <= 0) { e.done = true; e.obj.parent.remove(e.obj); checkJobTip(); }
        } else if (toolCd <= 0 && state.bag + e.vol <= bagCap()) { collect(e); toolCd = .12; }
      }
    }
  }
  if (AC.ctx) { loopGain(AC.scrub, scrubbing && id !== 'washer' ? .22 : 0); loopGain(AC.vac, vacuum || (scrubbing && id === 'washer') ? .25 : 0); }
  const vm = VM[id]; if (vm) { const t = performance.now() / 1000, base = id === 'hands' ? [-.04, -.02, -.04] : [0, 0, 0]; vm.position.set(base[0] + Math.sin(t * 18) * .025 * using, base[1] + Math.cos(t * 36) * .018 * using + Math.sin(P.bob) * .01, base[2] + Math.sin(t * 18) * .035 * using); vm.rotation.x = -.15 * using; }
}

// ---------- client / completion / crime
function talkClient() {
  const a = state.active; if (!a || !job) return;
  const s = jobStats(), pct = Math.round(s.clean * 100);
  if (a.crime) {
    if (s.clean < .9) { modal('Your contact', `<p>"You're not done. ${pct}% isn't clean. Finish it. And don't leave anything behind."</p><p class="muted">${s.ev} evidence item(s) still on site · ${s.c.stain} stains left</p>`, [['Back to work', 'or']]); return; }
    modal('Your contact', `<p>"Good. Real good. Here's your envelope. We never met."</p><p><b>${fmt(a.pay)}</b> in cash${s.ev ? `<br><span style="color:#e5483b">${s.ev} evidence item(s) left behind: police heat will rise more.</span>` : ''}</p><p class="muted">Police heat now ${Math.round(state.heat)} · raids get likelier the hotter you are.</p>`, [['Not yet', 'ghost'], ['Take the cash', 'red', () => finishJob(a.pay, s.clean, s.ev)]]);
    return;
  }
  if (s.clean < .9) { modal(a.client, `<p>"Hmm. It's only <b>${pct}%</b> clean. I need it at least <b>90%</b> before I pay."</p><p class="muted">Left: ${s.c.trash} trash · ${s.c.stain} stains · ${s.c.dust} dust · ${s.c.bulky} bulky</p>`, [['Back to work', 'or']]); return; }
  const perfect = s.clean >= .999, base = Math.round(a.pay * s.clean), bonus = perfect ? Math.round(a.pay * .15) : 0;
  modal(a.client, `<p>"${pick(['Oh my god. I can see the floor!', 'Is this... my house? It\'s beautiful.', 'I forgot the carpet was blue!', 'You\'re a miracle worker.'])}"</p><p><b>${pct}% clean</b> · Pay ${fmt(base)}${bonus ? ` + spotless bonus ${fmt(bonus)}` : ''}</p><p class="muted">Tip: snap an "after" photo with your phone camera for your website before you leave.</p>`,
    [['Not yet', 'ghost'], ['Get paid ' + fmt(base + bonus), 'gr', () => finishJob(base + bonus, s.clean, 0)]]);
}
function finishJob(pay, clean, evLeft) {
  const a = state.active; addMoney(pay, a.crime ? 'Cash envelope' : 'Job: ' + PROP[a.prop].name);
  const prevTier = unlockedTier();
  if (a.crime) { state.crimesDone++; state.heat = clamp(state.heat + 10 + evLeft * 6 + (clean < .97 ? 6 : 0), 0, 100); toast(`Took ${fmt(pay)} cash. Police heat: ${heatLabel(state.heat)} (${Math.round(state.heat)})`, 'bad'); }
  else { state.jobsDone++; state.cleanSum += clean; changeRep(clean >= .999 ? 5 : clean >= .95 ? 3 : 1, 'happy client'); toast(`Paid ${fmt(pay)} for ${PROP[a.prop].name}!`, 'good'); }
  state.active = null; clearJobWorld(); waypoint = null; sfx.cash();
  if (unlockedTier() > prevTier) setTimeout(() => toast('Reputation up! Bigger, messier houses unlocked in Gigs.', 'gold'), 900);
  state.offers = state.offers.filter(o => o.prop !== a.prop); refillOffers(); save();
}
function policeRaid() {
  const fine = Math.max(400, Math.round(state.money * .35)), lost = state.finds.length;
  state.money -= fine; state.log.unshift({ d: state.day, t: 'Police fine', a: -fine }); state.finds = [];
  changeRep(-30); state.heat = 12; state.raidDay = state.day; spawnRaidScene(); sfx.siren();
  setTimeout(() => modal('POLICE RAID', `<p>Detectives traced the off-the-books cleanups back to you. They searched your apartment at dawn.</p><p><b style="color:#e5483b">Fined ${fmt(fine)}</b>${lost ? ` · ${lost} unsold valuable(s) confiscated as evidence` : ''}</p><p>Word got around. <b>Popularity −30</b>: fewer clients will call, and the ones who do will pay less.</p><p class="muted">Reporting shady offers to the police instead earns a reward and repairs your reputation.</p>`, [['Ouch', 'red']]), 1200);
}

// ---------- van
function enterVan() { if (carrying) { toast('Load or drop what you are carrying first'); return; } driving = true; viewmodel.visible = false; if (avatar) avatar.visible = false; van.camYaw = 0; sfx.thud(); if (state.cargo >= cargoCap()) toast('Van is full: head to the City Dump (Maps app)', 'bad'); }
function exitVan() {
  if (Math.abs(van.speed) > 3) { toast('Slow down first!'); return; }
  const h = van.h, c = Math.cos(h), s = Math.sin(h), vp = van.g.position;
  P.pos.set(vp.x - Math.sin(h) * 3.6, 0, vp.z - Math.cos(h) * 3.6);
  for (const side of [1, -1]) { const lx = 1.9 * side, lz = .9, x = vp.x + lx * c + lz * s, z = vp.z - lx * s + lz * c; if (!blocked(x, z, .35)) { P.pos.set(x, 0, z); break; } }
  P.pos.y = ground(P.pos.x, P.pos.z); P.yaw = h + Math.PI; P.pitch = -.1; driving = false; van.speed = 0;
  if (AC.eng) loopGain(AC.eng.g, 0);
}
function updateVan(dt) {
  const ctl = driving && canMove();
  const thr = ctl ? (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) : 0;
  const st = ctl ? (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0) : 0;
  const brake = ctl && keys.Space, max = maxSpeed();
  if (thr > 0) van.speed += (van.speed < 0 ? 22 : 9 + state.engineLvl * 2) * dt;
  else if (thr < 0) van.speed -= (van.speed > 0 ? 22 : 7) * dt;
  else van.speed *= Math.pow(.45, dt);
  if (brake) van.speed *= Math.pow(.02, dt);
  van.speed = clamp(van.speed, -7, max); if (Math.abs(van.speed) < .05 && !thr) van.speed = 0;
  van.steer = lerp(van.steer, st * .55, 1 - Math.exp(-dt * 8));
  van.h += van.steer * dt * clamp(van.speed / 5, -1, 1) * 1.5;
  const g = van.g.position;
  g.x += Math.sin(van.h) * van.speed * dt; g.z += Math.cos(van.h) * van.speed * dt;
  let bumped = false;
  for (const off of [1.6, -1.6]) {
    const p = { x: g.x + Math.sin(van.h) * off, z: g.z + Math.cos(van.h) * off }, bx0 = p.x, bz0 = p.z;
    if (pushCircle(p, 1.15, COLL) | pushCircle(p, 1.15, TRAFFIC_COLL) | pushCircle(p, 1.15, RAID.coll || [])) { g.x += p.x - bx0; g.z += p.z - bz0; bumped = true; }
  }
  if (bumped && Math.abs(van.speed) > 4) { if (Math.abs(van.speed) > 8) sfx.thud(); van.speed *= -.25; } else if (bumped) van.speed *= .6;
  const hf = ground(g.x + Math.sin(van.h) * 1.7, g.z + Math.cos(van.h) * 1.7), hb = ground(g.x - Math.sin(van.h) * 1.7, g.z - Math.cos(van.h) * 1.7);
  g.y = lerp(g.y, (hf + hb) / 2 + .03, 1 - Math.exp(-dt * 12));
  van.g.rotation.set(-Math.atan2(hf - hb, 3.4), van.h, 0, 'YXZ');
  for (const w of van.wheels) w.rotation.x += van.speed * dt / .42;
  for (const f of van.fronts) f.rotation.y = van.steer;
  if (driving) {
    van.camYaw = (van.camYaw || 0) * Math.pow(.25, dt);
    const a = van.h + van.camYaw; let cd = 9.5;
    for (let t = 2.8; t <= 9.5; t += .4) { const x = g.x - Math.sin(a) * t, z = g.z - Math.cos(a) * t; if (COLL.some(o => o.r > 1.4 && o.r < 60 && inOBB(o, x, z, .4))) { cd = Math.max(2.8, t - .6); break; } }
    const tx = g.x - Math.sin(a) * cd, tz = g.z - Math.cos(a) * cd, k = 1 - Math.exp(-dt * (cd < 9 ? 12 : 6));
    camera.position.x = lerp(camera.position.x, tx, k); camera.position.z = lerp(camera.position.z, tz, k);
    camera.position.y = lerp(camera.position.y, Math.max(g.y + 4.6, ground(camera.position.x, camera.position.z) + 1.5), k);
    camera.lookAt(g.x, g.y + 1.8, g.z);
    if (AC.eng) { AC.eng.o.frequency.setTargetAtTime(38 + Math.abs(van.speed) * 4.2, AC.ctx.currentTime, .1); loopGain(AC.eng.g, .07 + Math.abs(thr) * .04); }
    if (inRect(DUMP.zone, g.x, g.z) && Math.abs(van.speed) < 2 && state.cargo > 0) {
      van.dumpT = (van.dumpT || 0) + dt;
      if (van.dumpT > .6) {
        const amt = state.cargo, pay = Math.round(amt * 1.2);
        state.cargo = 0; addMoney(pay, 'Recycling payout'); sfx.cash(); toast(`Unloaded ${amt} cargo. Recycling paid ${fmt(pay)}.`, 'good');
        for (let i = 0; i < 30; i++) spawnP(new THREE.Vector3(g.x - Math.sin(van.h) * 2.6, g.y + 1.2, g.z - Math.cos(van.h) * 2.6), new THREE.Vector3(rand(-2, 2), rand(1, 4), rand(-2, 2)), 'dust', 1, 6, 3);
        van.dumpT = 0; save();
      }
    } else van.dumpT = 0;
  }
}
function openVanPanel() {
  let msg = '';
  if (state.bag > 0) {
    const room = cargoCap() - state.cargo, mv = Math.min(room, state.bag);
    if (mv > 0) { state.cargo += mv; state.bag -= mv; msg = `<p>Emptied <b>${mv}</b> from your bag into the van.</p>`; sfx.thud(); }
    if (state.bag > 0) msg += `<p style="color:#e5483b"><b>Van is full!</b> Drive to the City Dump to unload, then come back.</p>`;
  }
  ui = 'van'; releaseLock(); renderVanPanel(msg);
}
function renderVanPanel(msg = '') {
  const tools = Object.keys(TOOLS).filter(t => t !== 'hands' && state.owned[t]);
  const rows = tools.map(t => { const on = state.hotbar.includes(t); return `<div class="trow"><span style="display:flex;align-items:center;gap:8px"><span style="width:22px;height:22px;display:inline-block">${svg(TOOL_ICON[t])}</span><b>${TOOLS[t].n}</b></span><button class="btn ${on ? 'ghost' : 'or'}" data-tool="${t}">${on ? 'Put in van' : 'Take'}</button></div>`; }).join('');
  const pct = state.cargo / cargoCap() * 100;
  modal('Your Van', `${msg}<div style="font-weight:800">Cargo ${state.cargo} / ${cargoCap()}</div><div class="bar ${pct >= 100 ? 'full' : ''}" style="width:100%;margin:6px 0 12px"><i style="width:${pct}%"></i></div><div class="muted">Tool belt: ${state.hotbar.filter(Boolean).length - 1} / ${slots() - 1} slots used</div>${rows || '<p class="muted">Buy more tools in the ToolDepot app. They get delivered here.</p>'}`, [['Done', 'or']]);
  ui = 'van';
  $('#mbody').querySelectorAll('[data-tool]').forEach(b => b.onclick = () => {
    const t = b.dataset.tool, i = state.hotbar.indexOf(t);
    if (i >= 0) { state.hotbar[i] = null; if (slot === i) selectSlot(0); }
    else { const j = state.hotbar.findIndex((x, k) => k > 0 && k < slots() && !x); if (j < 0) { toast('Tool belt is full. Put something back first.', 'bad'); return; } state.hotbar[j] = t; }
    sfx.click(); renderHotbar(); renderVanPanel();
  });
}

// ---------- sleep, days, sky
function trySleep() {
  const hr = state.time / 60;
  if (hr < 18) { modal('Not tired yet', `<p>You can sleep after 18:00. It's ${clockStr()} now.</p>`, [['OK', 'or']]); return; }
  modal('Sleep?', `<p>Sleep until 7:00 tomorrow. New job offers arrive in the morning and the game saves.</p><p class="muted">Apartment comfort ${comfort()} gives a ${Math.round((restedFor(comfort()) - 1) * 100)}% "Well rested" speed boost tomorrow.${state.heat >= 15 ? ` Police heat is ${heatLabel(state.heat).toLowerCase()}: a raid could come at dawn.` : ''}</p>`, [['Cancel', 'ghost'], ['Sleep', 'or', () => { newDay(7, 'You slept well.'); }]]);
}
function newDay(hour, msg) {
  state.day++; state.time = hour * 60; state.rested = restedFor(comfort());
  const raidCh = Math.pow(state.heat / 100, 1.5) * .42;
  const raid = state.heat >= 20 && Math.random() < raidCh;
  state.heat = Math.max(0, state.heat - 5);
  if (state.raidDay !== state.day) clearRaidScene();
  state.ads = state.ads.filter(a => a.until >= state.day);
  state.offers = state.offers.filter(o => !o.crime).slice(0, 1); refillOffers();
  const fade = document.createElement('div'); fade.style.cssText = 'position:fixed;inset:0;background:#000;z-index:60;opacity:1;transition:opacity 1.2s;pointer-events:none'; document.body.appendChild(fade);
  setTimeout(() => { fade.style.opacity = 0; setTimeout(() => fade.remove(), 1300); }, 400);
  toast(`Day ${state.day}. ${msg}${state.rested > 1 ? ` Well rested: +${Math.round((state.rested - 1) * 100)}% speed.` : ''}`, 'good');
  if (raid) policeRaid();
  updateBillboard(); save();
}
const clockStr = () => { const t = state.time % 1440; return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(Math.floor(t % 60)).padStart(2, '0'); };
function passOut() { if (driving) exitVan(); if (carrying) dropCarry(); const [x, z] = l2w(HOME, 2, 2); P.pos.set(x, HOME.y, z); newDay(9, 'You passed out at 2 AM and woke up at home. Sleep before then!'); }
const C_TOP = [new THREE.Color('#0b1430'), new THREE.Color('#4a90d8'), new THREE.Color('#5a6fb0')], C_HOR = [new THREE.Color('#1b2744'), new THREE.Color('#cfe6f5'), new THREE.Color('#f5a56b')];
const GREY_D = new THREE.Color('#8a939d'), GREY_N = new THREE.Color('#151a22');
let envLvl = -1, DAY = 1;
function updateSky(dt) {
  state.time += dt * 1.6;
  if (state.time >= 26 * 60) passOut();
  const hrs = (state.time / 60) % 24, elev = Math.sin((hrs - 6) / 14 * Math.PI);
  const day = clamp(elev * 3 + .3, 0, 1), dusk = clamp(1 - Math.abs(elev) * 3.5, 0, 1) * (day > .05 ? 1 : .3); DAY = day;
  const cv = WXP.cover, grey = GREY_N.clone().lerp(GREY_D, day);
  skyUni.top.value.copy(C_TOP[0]).lerp(C_TOP[1], day).lerp(C_TOP[2], dusk * .4 * (1 - cv)).lerp(grey, cv * .85);
  skyUni.hor.value.copy(C_HOR[0]).lerp(C_HOR[1], day).lerp(C_HOR[2], dusk * .7 * (1 - cv)).lerp(grey, cv * .7);
  if (FLASH > 0) { skyUni.top.value.lerp(new THREE.Color('#dfe8ff'), FLASH * .7); skyUni.hor.value.lerp(new THREE.Color('#dfe8ff'), FLASH * .6); }
  skyUni.bot.value.copy(skyUni.hor.value).multiplyScalar(.75);
  scene.fog.color.copy(skyUni.hor.value); scene.fog.near = lerp(90, 8, WXP.fog); scene.fog.far = lerp(330, 75, WXP.fog) * (1 - WXP.rain * .25);
  sun.intensity = 3.0 * clamp(elev * 2.2, 0, 1) * (1 - cv * .82); sun.color.setHSL(.09, .6, .7 + .2 * clamp(elev, 0, 1));
  hemi.intensity = (.15 + .55 * day) * (1 - cv * .2) + FLASH * 2.5;
  const lv = Math.round((.18 + .82 * day) * (1 - cv * .35) * 20) / 20; if (lv !== envLvl) { envLvl = lv; for (const m of ALLMATS) m.envMapIntensity = lv; }
  const az = (hrs - 6) / 14 * Math.PI, focus = driving ? van.g.position : P.pos;
  sun.position.set(focus.x + Math.cos(az) * 60, focus.y + 25 + Math.max(.15, elev) * 70, focus.z + 30);
  sun.target.position.set(focus.x, focus.y, focus.z);
  sky.position.copy(camera.position);
  GLASS.emissiveIntensity = NIGHT * .5; WINREF.emissiveIntensity = NIGHT * .45; van.lamp.intensity = driving && day < .45 ? 60 : 0;
  const cm = CLOUD_M(); cm.color.setRGB(1 - cv * .45, 1 - cv * .43, 1 - cv * .4); cm.emissiveIntensity = (.35 - cv * .25) * (.2 + day * .8);
  CLOUDS.forEach((cl, i) => { cl.visible = i / CLOUDS.length < .35 + cv * .65; cl.position.x += cl.userData.v * dt * (1 + WXP.wind * 2); if (cl.position.x > 280) cl.position.x = -280; });
  updateLamps(dt, day);
}

// ---------- player
function collideVan(p, r) {
  const h = van.h, c = Math.cos(h), s = Math.sin(h), dx = p.x - van.g.position.x, dz = p.z - van.g.position.z;
  let lx = c * dx - s * dz, lz = s * dx + c * dz; const hx = 1.15 + r, hz = 2.65 + r;
  if (Math.abs(lx) < hx && Math.abs(lz) < hz) { if (hx - Math.abs(lx) < hz - Math.abs(lz)) lx = Math.sign(lx || 1) * hx; else lz = Math.sign(lz || 1) * hz; p.x = van.g.position.x + lx * c + lz * s; p.z = van.g.position.z - lx * s + lz * c; }
}
function updatePlayer(dt) {
  let fx = 0, fz = 0;
  if (canMove()) {
    fx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0); fz = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0);
    if (keys.ArrowLeft) P.yaw += 2 * dt; if (keys.ArrowRight) P.yaw -= 2 * dt;
    if (keys.ArrowUp) P.pitch = clamp(P.pitch + 1.5 * dt, -1.45, 1.45); if (keys.ArrowDown) P.pitch = clamp(P.pitch - 1.5 * dt, -1.45, 1.45);
  }
  const len = Math.hypot(fx, fz); if (len) { fx /= len; fz /= len; }
  const sp2 = (keys.ShiftLeft || keys.ShiftRight ? 6.8 : 4.2) * state.rested * (carrying && !state.dolly ? .62 : 1);
  const s = Math.sin(P.yaw), c = Math.cos(P.yaw), ox = P.pos.x, oz = P.pos.z;
  P.pos.x += (fx * c + fz * s) * sp2 * dt; P.pos.z += (-fx * s + fz * c) * sp2 * dt;
  pushCircle(P.pos, .32, COLL); pushCircle(P.pos, .32, FURNCOLL); pushCircle(P.pos, .35, TRAFFIC_COLL); if (RAID.coll) pushCircle(P.pos, .32, RAID.coll); collideVan(P.pos, .32);
  const mvx = P.pos.x - ox, mvz = P.pos.z - oz; P.speed = Math.hypot(mvx, mvz) / Math.max(dt, 1e-4); if (P.speed > .2) { P.mvx = mvx; P.mvz = mvz; }
  const gy = ground(P.pos.x, P.pos.z);
  P.vy -= 16 * dt; P.pos.y += P.vy * dt;
  if (P.pos.y <= gy || (P.onGround && P.vy <= 0 && P.pos.y - gy < .4)) { P.pos.y = gy; P.vy = 0; P.onGround = true; } else P.onGround = false;
  if (len && P.onGround) P.bob += dt * sp2 * 2.1;
  if (!tp()) { camera.position.set(P.pos.x, P.pos.y + 1.62 + Math.sin(P.bob) * .04, P.pos.z); camera.rotation.set(P.pitch, P.yaw, 0, 'YXZ'); }
}
function updateNPCs(dt) {
  if (npc) { const dx = P.pos.x - npc.position.x, dz = P.pos.z - npc.position.z; npc.rotation.y += wrapA(Math.atan2(dx, dz) - npc.rotation.y) * Math.min(1, dt * 3); animHuman(npc, 0, dt); }
  updateWalkers(dt); updateRaid(dt);
}

// ---------- photos
function takePhoto() {
  const was = viewmodel.visible; viewmodel.visible = false;
  renderer.render(scene, camera);
  const src = renderer.domElement, c = document.createElement('canvas'); c.width = 384; c.height = 216;
  const g = c.getContext('2d'), sw = src.width, sh = src.height, ar = 16 / 9; let w = sw, h = sw / ar; if (h > sh) { h = sh; w = sh * ar; }
  g.drawImage(src, (sw - w) / 2, (sh - h) / 2, w, h, 0, 0, 384, 216);
  viewmodel.visible = was;
  let tag = 'general', place = 'Around town', jobId = null;
  if (job && insideBuilding(job.d, P.pos.x, P.pos.z, -1)) { const s = jobStats(); tag = s.clean < .3 ? 'before' : s.clean >= .9 ? 'after' : 'progress'; place = job.d.name; jobId = state.active?.id; if (job.crime) { tag = 'general'; place = 'Somewhere you shouldn\'t post'; } }
  else if (insideBuilding(HOME, P.pos.x, P.pos.z)) place = 'Your apartment';
  const p = { id: Math.random().toString(36).slice(2), data: c.toDataURL('image/jpeg', .72), tag, place, job: jobId, day: state.day };
  state.photos.unshift(p); if (state.photos.length > 18) { const gone = state.photos.pop(); if (state.site) state.site.photos = state.site.photos.filter(i => i !== gone.id); }
  sfx.shutter(); const fl = $('#flash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
  toast(`Photo saved: ${tag === 'general' ? 'snapshot' : tag.toUpperCase() + ' shot'} · ${place}`, tag === 'after' ? 'good' : '');
  save(); if (ui === 'phone') renderPhone();
}
