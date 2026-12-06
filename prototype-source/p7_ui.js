const wxName = (t = state.wx.type, min = state.time) => { const h = (min % 1440) / 60; return t === 'clear' && (h < 6.5 || h > 19.5) ? 'Clear' : WX_TYPES[t].n; };

// ================= HUD =================
function renderHotbar() {
  let h = '';
  for (let i = 0; i < slots(); i++) { const t = state.hotbar[i]; h += `<div class="slot ${i === slot ? 'sel' : ''} ${t ? '' : 'empty'}"><b>${i + 1}</b>${t ? svg(TOOL_ICON[t]) + TOOLS[t].short : 'empty'}</div>`; }
  $('#hotbar').innerHTML = h;
}
const DIRS = [['N', 0], ['NE', -Math.PI / 4], ['E', -Math.PI / 2], ['SE', -3 * Math.PI / 4], ['S', Math.PI], ['SW', 3 * Math.PI / 4], ['W', Math.PI / 2], ['NW', Math.PI / 4]];
const wxTemp = () => Math.round(9 + 9 * DAY - 5 * WXP.cover - 3 * WXP.rain);
function updateHUD() {
  $('#money').textContent = fmt(state.money);
  $('#clock').textContent = `Day ${state.day} · ${clockStr()} · ${wxName()} ${wxTemp()}°` + (state.time / 60 >= 22 ? ' · getting late' : '');
  const pe = Math.round(popEff()), hc = state.heat < 15 ? '#9dff8a' : state.heat < 40 ? '#ffd23f' : state.heat < 70 ? '#ff9a3c' : '#ff5a4a';
  $('#status2').innerHTML = `<span>Popularity <b>${pe}</b></span><span style="color:${hc}">Heat <b>${heatLabel(state.heat)}</b></span>`;
  $('#buff').textContent = state.rested > 1 ? `Well rested +${Math.round((state.rested - 1) * 100)}%` : '';
  const yaw = driving ? van.h + Math.PI : P.yaw;
  let ch = '';
  for (const [n, a] of DIRS) { const rel = wrapA(a - yaw); if (Math.abs(rel) < 1.4) ch += `<span style="left:${50 - rel / 1.4 * 50}%;${n.length > 1 ? 'opacity:.55;font-size:11px;top:7px' : ''}">${n}</span>`; }
  const pos = driving ? van.g.position : P.pos;
  if (waypoint) {
    const dx = waypoint.x - pos.x, dz = waypoint.z - pos.z, dist = Math.hypot(dx, dz), rel = wrapA(Math.atan2(-dx, -dz) - yaw);
    ch += `<span class="wp" style="left:${clamp(50 - rel / 1.4 * 50, 4, 96)}%">◆ ${Math.round(dist)}m</span>`;
    if (dist < 6) waypoint = null;
  }
  $('#compass').innerHTML = ch;
  beam.visible = beamTop.visible = !!waypoint;
  let jc = '';
  if (state.active && job) {
    const s = jobStats(), d = PROP[state.active.prop], pct = Math.round(s.clean * 100), cr = state.active.crime;
    jc = `<h4 style="${cr ? 'color:#ff8f8f' : ''}">${cr ? '⚠ ' : ''}${esc(d.name)}</h4><small>${cr ? 'Off the books · cash' : esc(state.active.client)} · ${fmt(state.active.pay)}</small><div class="pbar"><i style="width:${pct}%;${cr ? 'background:linear-gradient(90deg,#c0392b,#ff8f8f)' : ''}"></i></div><small><b>${pct}% clean</b>${pct >= 90 ? ' · talk to ' + (cr ? 'contact' : 'client') : ' · need 90%'}</small><small>Trash ${s.c.trash}${cr ? ` · <span style="color:#ff8f8f">Evidence ${s.ev}</span>` : ''} · Stains ${s.c.stain} · Dust ${s.c.dust} · Bulky ${s.c.bulky}${s.c.val ? ` · <span style="color:#ffd23f">✦ ${s.c.val}</span>` : ''}</small>`;
    if (state.radar) {
      let best = null, bd = 1e9; for (const e of job.ents) { if (e.done || e.kind === 'val') continue; const dd = e.wp.distanceTo(pos); if (dd < bd) { bd = dd; best = e; } }
      if (best) { const rel = wrapA(Math.atan2(-(best.wp.x - pos.x), -(best.wp.z - pos.z)) - yaw), arrows = ['↑', '↖', '←', '↙', '↓', '↘', '→', '↗'], idx = ((Math.round(rel / (Math.PI / 4)) % 8) + 8) % 8; jc += `<small id="radar">Radar: nearest mess ${bd.toFixed(1)}m ${arrows[idx]}</small>`; }
    }
  } else jc = `<h4>No active job</h4><small>Press <b>Tab</b> and open <b>Gigs</b> to find a client.</small>`;
  $('#jobcard').innerHTML = jc;
  const bp = state.bag / bagCap() * 100; $('#bagfill').style.width = bp + '%'; $('#bagbar').classList.toggle('full', bp >= 100); $('#bagtxt').textContent = `${state.bag}/${bagCap()}`;
  $('#drivehud').classList.toggle('hidden', !driving); $('#bottom').classList.toggle('hidden', driving);
  $('#cross').classList.toggle('hidden', driving || ui === 'phone');
  if (driving) { $('#speed').textContent = Math.round(Math.abs(van.speed) * 3.6); const cp = state.cargo / cargoCap() * 100; $('#cargofill').style.width = cp + '%'; $('#cargobar').classList.toggle('full', cp >= 100); $('#cargotxt').textContent = `${state.cargo}/${cargoCap()}`; }
  $('#keys').innerHTML = driving ? '' : `<kbd>Tab</kbd> Phone · <kbd>E</kbd> Interact · <kbd>V</kbd> ${state.view === 'fp' ? '3rd' : '1st'} person · <kbd>1-${slots()}</kbd> Tools${state.headlamp ? ' · <kbd>F</kbd> Lamp' : ''}${carrying ? ' · <kbd>G</kbd> Drop' : ''}<br>Van cargo ${state.cargo}/${cargoCap()}${state.finds.length ? ` · ${state.finds.length} finds to sell` : ''}`;
}
// ---------- minimap
const MMS = 3; let MMC = null;
function drawMapBase(g, S, mx, mz, labels) {
  g.fillStyle = '#7fae55'; g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  g.fillStyle = '#6a9a48'; g.beginPath(); g.ellipse(mx(PARKAREA.x), mz(PARKAREA.z), PARKAREA.rx * S, PARKAREA.rz * S, 0, 0, 7); g.fill();
  g.fillStyle = '#b8a27c'; for (const r of [DUMP, TPARK]) g.fillRect(mx(r.minX), mz(r.minZ), (r.maxX - r.minX) * S, (r.maxZ - r.minZ) * S);
  g.fillStyle = 'rgba(80,120,60,.35)'; g.beginPath(); g.arc(mx(HILL.x), mz(HILL.z), HILL.r1 * S, 0, 7); g.fill();
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = '#4a9fc0'; g.lineWidth = RIVER_W * S; g.beginPath(); RIVER.forEach((p, i) => i ? g.lineTo(mx(p.x), mz(p.z)) : g.moveTo(mx(p.x), mz(p.z))); g.stroke();
  g.fillStyle = '#4a9fc0'; g.beginPath(); g.arc(mx(POND.x), mz(POND.z), POND.r * S, 0, 7); g.fill();
  for (const pass of [0, 1]) for (const r of ROADS) {
    g.strokeStyle = pass ? (r.dirt ? '#b49c72' : '#585c64') : '#d8d2c4'; g.lineWidth = (r.w + (pass ? 0 : 4.4)) * S; g.beginPath(); r.S.forEach((p, i) => i ? g.lineTo(mx(p.x), mz(p.z)) : g.moveTo(mx(p.x), mz(p.z))); g.stroke();
    if (r.cul && pass) { g.fillStyle = '#585c64'; g.beginPath(); g.arc(mx(r.cul[0]), mz(r.cul[1]), r.culR * S, 0, 7); g.fill(); }
  }
  g.fillStyle = '#ece4d4'; g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1;
  for (const f of FOOTPRINTS) { g.save(); g.translate(mx(f.x), mz(f.z)); g.rotate(-f.ang); g.fillRect(-(f.hx - 1) * S, -(f.hz - 1.5) * S, (f.hx - 1) * 2 * S, (f.hz - 1.5) * 2 * S); g.restore(); }
  if (labels) { g.font = `bold ${Math.round(6 * S)}px Nunito, sans-serif`; g.textAlign = 'center'; g.fillStyle = '#16191d'; g.fillText('City Dump', mx(-120), mz(-142)); g.fillText('Sunny Acres', mx(110), mz(-150)); g.fillText('Park', mx(-14), mz(48)); }
}
function buildMinimap() { MMC = document.createElement('canvas'); MMC.width = MMC.height = LIM * 2 * MMS; const g = MMC.getContext('2d'); drawMapBase(g, MMS, x => (x + LIM) * MMS, z => (z + LIM) * MMS, true); for (const s of SHOP_POINTS) { g.fillStyle = s.type === 'threads' ? '#d8507a' : s.type === 'barber' ? '#c0392b' : '#ff8a1f'; g.beginPath(); g.arc((s.x + LIM) * MMS, (s.z + LIM) * MMS, 9, 0, 7); g.fill(); } }
function drawMinimap() {
  const c = $('#minimap'); if (!c || !MMC) return; const g = c.getContext('2d'), W = c.width, R = W / 2, Z = 1.25;
  const p = driving ? van.g.position : P.pos, yaw = driving ? van.h + Math.PI : P.yaw;
  g.save(); g.clearRect(0, 0, W, W); g.beginPath(); g.arc(R, R, R - 2, 0, 7); g.clip();
  g.translate(R, R); g.rotate(yaw); g.scale(Z, Z); g.drawImage(MMC, -(p.x + LIM) * MMS, -(p.z + LIM) * MMS);
  const dot = (x, z, col, r = 7) => { g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc((x - p.x) * MMS, (z - p.z) * MMS, r, 0, 7); g.fill(); g.stroke(); };
  dot(HOME.x, HOME.z, '#2f6f5e'); if (!driving) { g.fillStyle = '#2e5e9a'; g.fillRect((van.g.position.x - p.x) * MMS - 7, (van.g.position.z - p.z) * MMS - 7, 14, 14); }
  for (const c2 of TRAFFIC) { g.fillStyle = 'rgba(30,30,30,.6)'; g.fillRect((c2.g.position.x - p.x) * MMS - 3, (c2.g.position.z - p.z) * MMS - 3, 6, 6); }
  g.restore();
  // edge markers (job, waypoint)
  const edge = (x, z, col, sz) => { let dx = (x - p.x) * MMS * Z, dz = (z - p.z) * MMS * Z; const c0 = Math.cos(yaw), s0 = Math.sin(yaw); let rx = dx * c0 - dz * s0, rz = dx * s0 + dz * c0; const d = Math.hypot(rx, rz), lim = R - 10; if (d > lim) { rx *= lim / d; rz *= lim / d; } g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(R + rx, R + rz, sz, 0, 7); g.fill(); g.stroke(); };
  if (state.active) { const d = PROP[state.active.prop]; edge(d.x, d.z, state.active.crime ? '#c0392b' : '#ff8a1f', 9); }
  if (waypoint) edge(waypoint.x, waypoint.z, '#ffd23f', 7);
  g.fillStyle = '#fff'; g.strokeStyle = '#16191d'; g.lineWidth = 3; g.beginPath(); g.moveTo(R, R - 12); g.lineTo(R + 9, R + 9); g.lineTo(R, R + 4); g.lineTo(R - 9, R + 9); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 4; g.beginPath(); g.arc(R, R, R - 2, 0, 7); g.stroke();
  const nx = R - Math.sin(-yaw) * (R - 14), ny = R - Math.cos(-yaw) * (R - 14); g.fillStyle = '#16191d'; g.font = 'bold 22px Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('N', nx, ny);
}

// ================= PHONE =================
const APPS = [
  { id: 'gigs', n: 'Gigs', c: '#2f9e6a', i: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 13h18"/>' },
  { id: 'shop', n: 'ToolDepot', c: '#ff8a1f', i: '<path d="M14.5 5.5a4 4 0 0 0 4.9 4.9L11 18.8a2.1 2.1 0 0 1-3-3l8.4-8.4a4 4 0 0 0-1.9-1.9z"/>' },
  { id: 'van', n: 'VanTune', c: '#2e5e9a', i: '<rect x="2" y="7" width="12" height="9" rx="1"/><path d="M14 10h4l3 3v3h-7z"/><circle cx="6" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>' },
  { id: 'home', n: 'Nestly', c: '#d8507a', i: '<path d="M4 11V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3"/><rect x="2" y="11" width="20" height="6" rx="2"/><path d="M5 17v2M19 17v2"/>' },
  { id: 'camera', n: 'Camera', c: '#3b3f46', i: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>' },
  { id: 'site', n: 'SiteForge', c: '#6a4cc7', i: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M7 6.5h.01M10 6.5h.01"/>' },
  { id: 'ads', n: 'BuzzAds', c: '#e5483b', i: '<path d="M3 11v3l11 4V7z"/><path d="M14 9a4 4 0 0 1 0 6M6 14l1 5h3l-1-4"/>' },
  { id: 'weather', n: 'Weather', c: '#3a8fd1', i: '<path d="M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 18z"/>' },
  { id: 'flipr', n: 'Flipr', c: '#e0a800', i: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>' },
  { id: 'map', n: 'Maps', c: '#16a085', i: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>' },
  { id: 'bank', n: 'Bank', c: '#34495e', i: '<path d="M3 10l9-6 9 6"/><path d="M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18"/>' },
  { id: 'settings', n: 'Settings', c: '#7b8088', i: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>' },
];
let phoneApp = 'home', homeTab = 'Living', resetArm = false, adPhoto = null, lastApp = '';
function openPhone(app) { ui = 'phone'; releaseLock(); if (app) phoneApp = app; renderPhone(); $('#phone').classList.add('open'); $('#phonehint').classList.remove('hidden'); sfx.click(); }
function closePhone(silent) { $('#phone').classList.remove('open'); $('#phonehint').classList.add('hidden'); rmb = false; if (ui === 'phone') ui = null; if (!silent) grabLock(); }
const SHOP = [
  { id: 'grabber', cat: 'Tools', n: 'Grabber Stick', p: 180, d: 'Pick up trash from 4 m away, twice as fast as hands.', tool: 1 },
  { id: 'mop', cat: 'Tools', n: 'Mop & Bucket', p: 140, d: 'Scrubs stains about 2.5× faster than the sponge.', tool: 1 },
  { id: 'vac', cat: 'Tools', n: 'Shop-Vac', p: 550, d: 'Hold LMB to suck up dust piles and small trash in a cone.', tool: 1 },
  { id: 'washer', cat: 'Tools', n: 'Pressure Washer', p: 1200, d: 'Blasts stains and dust in a wide area from 5 m away.', tool: 1 },
  { id: 'dolly', cat: 'Gear', n: 'Hand Truck Dolly', p: 220, d: 'Carry bulky junk at full speed. Needed for dead fridges and washers.' },
  { id: 'headlamp', cat: 'Gear', n: 'Headlamp', p: 80, d: 'Press F to light up dark rooms and night shifts.' },
  { id: 'belt', cat: 'Gear', n: 'Tool Belt XL', p: 350, d: 'Carry 5 tools at once instead of 3.' },
  { id: 'radar', cat: 'Gear', n: 'Clutter Radar', p: 300, d: 'Job card shows distance and direction to the nearest leftover mess.' },
  { id: 'bag1', cat: 'Bags', n: 'Heavy-Duty Bags', p: 90, d: 'Trash bag holds 28 instead of 15.', lvl: 1 },
  { id: 'bag2', cat: 'Bags', n: 'Contractor Bags', p: 320, d: 'Trash bag holds 45. Fewer trips to the van.', lvl: 2 },
];
function owns(it) { if (it.lvl) return state.bagLvl >= it.lvl; if (it.tool) return !!state.owned[it.id]; return !!state[it.id]; }
const head = (t, c) => `<div class="apphead" style="background:${c}"><button data-act="home" aria-label="Back">‹</button><h2>${t}</h2></div>`;
const TAGLINES = ['No mess too big.', 'We clean what others won\'t.', 'From hoard to home.', 'Fast, discreet, spotless.', 'Your clutter, our problem.'];
const SERVICES = { junk: 'Junk removal', deep: 'Deep cleaning', hoard: 'Hoarder clean-outs', odd: 'Odd jobs', bio: 'Biohazard & trauma cleanup' };
const ADS = [
  { id: 'flyer', n: 'Flyer drop', p: 120, days: 2, power: 6, d: 'Paper flyers in mailboxes around town. Cheap, small boost.' },
  { id: 'social', n: 'Social media ad', p: 350, days: 3, power: 14, photo: 1, site: 1, d: 'Sponsored post with one of your photos. Better photos and a better website mean better results.' },
  { id: 'billboard', n: 'Downtown billboard', p: 1200, days: 5, power: 26, photo: 1, site: 1, d: 'Your photo and business name on the big billboard in town.' },
];
const ensureSite = () => state.site || (state.site = { name: 'Hoarders Cleaning Co.', tagline: TAGLINES[0], theme: '#ff8a1f', layout: 'clean', services: { junk: true, deep: true, hoard: true, odd: false, bio: false }, photos: [], published: false });
function adPower(a, ph) {
  let pw = a.power;
  if (a.photo) { const pair = ph && ph.job && state.photos.some(q => q.job === ph.job && q.id !== ph.id && q.tag !== ph.tag && (q.tag === 'before' || q.tag === 'after')); pw *= .5 + (ph ? PHOTO_Q[ph.tag] : 0) * .7 + (pair ? .2 : 0); }
  if (a.site) pw *= .6 + siteScore() / 250;
  return Math.round(pw);
}
function renderPhone() {
  const scr = $('#phscreen'), st = scr.querySelector('.appbody')?.scrollTop || 0;
  const status = () => `<div class="notch"></div><div class="status"><span>${clockStr()}</span><span>${fmt(state.money)}</span></div>`;
  let h = '';
  const app = APPS.find(a => a.id === phoneApp);
  if (phoneApp === 'home') h = `<div class="homebg"></div>${status()}<div class="hometitle">${clockStr()}<small>Day ${state.day} · ${wxName()} ${wxTemp()}° · ${state.jobsDone} jobs</small></div><div class="apps">${APPS.map(a => `<button class="app" data-act="open" data-arg="${a.id}"><i style="background:${a.c}"><svg viewBox="0 0 24 24">${a.i}</svg></i>${a.n}${a.id === 'gigs' && state.offers.length && !state.active ? `<em>${state.offers.length}</em>` : ''}${a.id === 'flipr' && state.finds.length ? `<em>${state.finds.length}</em>` : ''}</button>`).join('')}</div><div class="dock">${state.active ? `Active job: <b>${esc(PROP[state.active.prop].name)}</b>` : 'No active job. Open Gigs to find work.'}<br>Popularity ${Math.round(popEff())} · Heat ${heatLabel(state.heat)} · Cargo ${state.cargo}/${cargoCap()}</div>`;
  else h = status() + head(app.n, app.c) + '<div class="appbody">' + APP_RENDER[phoneApp]() + '</div>';
  h += '<button class="phhome" data-act="home" aria-label="Home"></button>';
  scr.innerHTML = h;
  const ab = scr.querySelector('.appbody'); if (ab && phoneApp === lastApp) ab.scrollTop = st; lastApp = phoneApp;
  if (phoneApp === 'map') drawMap();
  const sens = $('#sens'); if (sens) sens.oninput = () => { state.sens = +sens.value; };
  const vol = $('#vol'); if (vol) vol.oninput = () => { state.vol = +vol.value; if (AC.master) AC.master.gain.value = state.vol; };
  const sn = $('#siteName'); if (sn) sn.oninput = () => { state.site.name = sn.value.slice(0, 32); $('#siteScore') && ($('#siteScore').textContent = siteScore(true)); };
  const tg = $('#siteTag'); if (tg) tg.onchange = () => { state.site.tagline = tg.value; };
}
const stars = n => '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n);
const thumb = (p, act, on) => `<button class="ph ${on ? 'on' : ''}" data-act="${act}" data-arg="${p.id}"><img src="${p.data}" alt=""><span class="tg ${p.tag}">${p.tag === 'general' ? 'snap' : p.tag}</span></button>`;
const APP_RENDER = {
  gigs() {
    let h = `<div class="card"><div class="row"><span><b>Popularity ${Math.round(popEff())}</b><br><span class="muted">${offersMax()} offer slots · pay ×${payMult().toFixed(2)}</span></span><span class="muted" style="text-align:right">Heat<br><b style="color:${state.heat < 40 ? '#2f9e6a' : '#e5483b'}">${heatLabel(state.heat)}</b></span></div></div>`;
    if (state.active) { const a = state.active, d = PROP[a.prop], s = jobStats(); h += `<div class="sec">Active job</div><div class="card ${a.crime ? 'crime' : ''}"><div class="row"><div class="av" style="background:${a.col}">${a.crime ? '?' : esc(a.client[0])}</div><div style="flex:1"><h3>${esc(d.name)}</h3><div class="muted">${esc(a.client)} · Tier ${d.tier}</div></div><div class="price">${fmt(a.pay)}</div></div><p><b>${Math.round((s ? s.clean : 0) * 100)}% clean.</b> ${a.crime ? 'Get rid of all evidence, then talk to the contact outside.' : 'Reach 90%, then talk to the client at the front door.'}</p><div class="row"><button class="btn or" data-act="wpjob">Waypoint</button><button class="btn ghost" data-act="cancel">Cancel job</button></div></div>`; }
    h += `<div class="sec">New messages</div>`;
    if (!state.offers.length) h += `<p class="muted" style="text-align:center">No messages. Raise your popularity with a website and ads.</p>`;
    for (const o of state.offers) {
      const d = PROP[o.prop];
      if (o.crime) h += `<div class="card crime"><div class="row"><div class="av" style="background:#16191d">?</div><div style="flex:1"><h3>Unknown number</h3><div class="muted">${esc(d.name)}</div></div><div class="price" style="color:#ff6b5a">${fmt(o.pay)}</div></div><p>"${esc(o.msg)}"</p><p class="muted" style="color:#ff9b8f">Illegal: taking it raises police heat. Heat can lead to a raid, a fine and lost popularity.</p><div class="row"><button class="btn ghost" data-act="report" data-arg="${o.id}">Report to police</button><button class="btn red" data-act="accept" data-arg="${o.id}" ${state.active ? 'disabled' : ''}>Take it</button></div></div>`;
      else h += `<div class="card"><div class="row"><div class="av" style="background:${o.col}">${esc(o.client[0])}</div><div style="flex:1"><h3>${esc(o.client)}</h3><div class="muted">${esc(d.name)} · ${d.w * d.d} m²</div></div><div class="price">${fmt(o.pay)}</div></div><p>"${esc(o.msg)}"</p><div class="row"><span class="muted">Mess <span class="dots">${'●'.repeat(o.dirt)}${'○'.repeat(3 - o.dirt)}</span> · T${d.tier}</span><button class="btn gr" data-act="accept" data-arg="${o.id}" ${state.active ? 'disabled' : ''}>Accept</button></div></div>`;
    }
    const next = [[2, 'Tier 2 houses'], [5, 'Tier 3 houses'], [9, 'Hilltop Manor']].find(x => state.jobsDone < x[0]);
    if (next) h += `<p class="muted" style="text-align:center">Finish ${next[0] - state.jobsDone} more job${next[0] - state.jobsDone > 1 ? 's' : ''} to unlock ${next[1]}.</p>`;
    return h;
  },
  shop() {
    let h = `<p class="muted">Tools are delivered to your van. Grab them from its back doors.</p>`;
    for (const cat of ['Tools', 'Gear', 'Bags']) { h += `<div class="sec">${cat}</div>`; for (const it of SHOP.filter(s => s.cat === cat)) { const own = owns(it), lk = it.lvl && state.bagLvl < it.lvl - 1; h += `<div class="card"><div class="row"><h3>${it.n}</h3><div class="price">${own ? '✓' : fmt(it.p)}</div></div><p>${it.d}</p><div class="row"><span></span><button class="btn or" data-act="buy" data-arg="${it.id}" ${own || lk || state.money < it.p ? 'disabled' : ''}>${own ? 'Owned' : lk ? 'Needs previous' : 'Buy'}</button></div></div>`; } }
    return h;
  },
  van() {
    const cl = state.cargoLvl, el = state.engineLvl, cp = [0, 450, 1400], ep = [0, 600, 1500];
    let h = `<div class="card"><h3>Your van</h3><p>Cargo ${state.cargo} / ${cargoCap()} · Top speed ${Math.round(maxSpeed() * 3.6)} km/h</p><div class="row"><button class="btn or" data-act="wpvan">Find van</button><button class="btn ghost" data-act="tow">Tow home $50</button></div></div>`;
    h += `<div class="sec">Upgrades</div><div class="card"><div class="row"><h3>Cargo box ${'I'.repeat(cl + 1)}</h3><div class="price">${cl < 2 ? fmt(cp[cl + 1]) : 'MAX'}</div></div><p>${cl < 2 ? `Capacity ${cargoCap()} → ${[100, 180, 320][cl + 1]}.` : 'Biggest box on the market.'}</p><div class="row"><span></span><button class="btn or" data-act="upcargo" ${cl >= 2 || state.money < cp[cl + 1] ? 'disabled' : ''}>Upgrade</button></div></div>`;
    h += `<div class="card"><div class="row"><h3>Engine ${'I'.repeat(el + 1)}</h3><div class="price">${el < 2 ? fmt(ep[el + 1]) : 'MAX'}</div></div><p>${el < 2 ? `Top speed → ${Math.round([17, 24, 31][el + 1] * 3.6)} km/h.` : 'She flies.'}</p><div class="row"><span></span><button class="btn or" data-act="upengine" ${el >= 2 || state.money < ep[el + 1] ? 'disabled' : ''}>Upgrade</button></div></div>`;
    h += `<div class="sec">Paint · $80 per new colour</div><div class="card"><div class="swrow">${VAN_PAINTS.map(c => `<button data-act="paint" data-arg="${c}" aria-label="Paint ${c}"><span class="sw ${state.vanColor === c ? 'on' : ''}" style="background:${c}"></span></button>`).join('')}</div></div>`;
    return h;
  },
  home() {
    const inside = insideBuilding(HOME, P.pos.x, P.pos.z) && !driving, cmf = comfort();
    let h = `<div class="card"><div class="row"><h3>Comfort ${cmf}</h3><span class="muted">Rested +${Math.round((restedFor(cmf) - 1) * 100)}%</span></div><p class="muted">${inside ? 'You\'re home: purchases are placed right away. Look at furniture and press X to move it.' : 'Not home: purchases go to storage.'} Comfort 20 / 45 / 80 = +8 / 15 / 25% speed after sleeping.</p></div>`;
    if (state.furnStore.length) { h += `<div class="sec">In storage</div>`; state.furnStore.forEach((id, i) => { h += `<div class="card"><div class="row"><h3>${FURNMAP[id].n}</h3><button class="btn or" data-act="place" data-arg="${i}" ${inside ? '' : 'disabled'}>Place</button></div></div>`; }); }
    const cats = ['Living', 'Bedroom', 'Kitchen', 'Office', 'Decor', 'Fun', 'Walls', 'Floors'];
    h += `<div class="tabs">${cats.map(c => `<button class="${c === homeTab ? 'on' : ''}" data-act="htab" data-arg="${c}">${c}</button>`).join('')}</div>`;
    if (homeTab === 'Walls' || homeTab === 'Floors') {
      const list = homeTab === 'Walls' ? WALL_PAINTS : FLOORS, cur = homeTab === 'Walls' ? state.wall : state.floor, ownedL = homeTab === 'Walls' ? state.walls : state.floors, price = homeTab === 'Walls' ? 60 : 150;
      h += list.map(([c, n]) => `<div class="card"><div class="row"><span style="display:flex;gap:8px;align-items:center"><span class="sw ${cur === c ? 'on' : ''}" style="background:${c}"></span><h3>${n}</h3></span><button class="btn or" data-act="${homeTab === 'Walls' ? 'wall' : 'floor'}" data-arg="${c}" ${cur === c || (!ownedL.includes(c) && state.money < price) ? 'disabled' : ''}>${cur === c ? 'Current' : ownedL.includes(c) ? 'Apply' : fmt(price)}</button></div></div>`).join('');
    } else h += FURN.filter(f => f.cat === homeTab && f.id !== 'mattress').map(f => `<div class="card"><div class="row"><h3>${f.n}</h3><div class="price">${fmt(f.p)}</div></div><div class="row"><span class="muted">Comfort +${f.c}${f.sleep ? ' · sleep' : ''}${f.act ? ' · switch on' : ''}</span><button class="btn or" data-act="furn" data-arg="${f.id}" ${state.money < f.p ? 'disabled' : ''}>Buy</button></div></div>`).join('');
    return h;
  },
  camera() {
    return `<div class="card"><p>Frame the shot in the game view, then snap. Inside a job house, photos are tagged <b>BEFORE</b> (under 30% clean) or <b>AFTER</b> (90%+). A before/after pair from the same job makes the best ad.</p><button class="btn or" style="width:100%" data-act="snap">Snap photo (C)</button></div><div class="sec">Gallery ${state.photos.length}/18</div>${state.photos.length ? `<div class="gal">${state.photos.map(p => `<div class="phw">${thumb(p, 'noop')}<button class="x" data-act="delph" data-arg="${p.id}" aria-label="Delete">×</button><small>${esc(p.place)} · day ${p.day}</small></div>`).join('')}</div>` : '<p class="muted" style="text-align:center">No photos yet.</p>'}`;
  },
  site() {
    const s = ensureSite(), sc = siteScore(true);
    let h = `<div class="card"><div class="row"><span><b>Website score <span id="siteScore">${sc}</span>/100</b><br><span class="muted">${s.published ? 'Live at ' + esc(s.name.toLowerCase().replace(/[^a-z0-9]+/g, '')) + '.biz' : 'Not published yet'}</span></span><button class="btn ghost" data-act="sitepv">Preview</button></div><p class="muted">Score raises popularity (more and better-paid offers) and boosts ad campaigns. Add after photos and before/after pairs from real jobs.</p></div>`;
    h += `<div class="sec">Business</div><div class="card"><label class="muted">Name</label><input id="siteName" class="inp" value="${esc(s.name)}" maxlength="32"><label class="muted">Tagline</label><select id="siteTag" class="inp">${TAGLINES.map(t => `<option ${t === s.tagline ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>`;
    h += `<div class="sec">Look</div><div class="card"><div class="swrow">${['#ff8a1f', '#2f9e6a', '#2e5e9a', '#6a4cc7', '#c0392b', '#16191d'].map(c => `<button data-act="sitetheme" data-arg="${c}"><span class="sw ${s.theme === c ? 'on' : ''}" style="background:${c}"></span></button>`).join('')}</div><div class="tabs" style="margin-top:8px">${['clean', 'bold', 'classic'].map(l => `<button class="${s.layout === l ? 'on' : ''}" data-act="sitelayout" data-arg="${l}">${l[0].toUpperCase() + l.slice(1)}</button>`).join('')}</div></div>`;
    h += `<div class="sec">Services</div><div class="card"><div class="tabs">${Object.entries(SERVICES).map(([k, n]) => `<button class="${s.services[k] ? 'on' : ''}" data-act="sitesvc" data-arg="${k}">${n}</button>`).join('')}</div>${s.services.bio ? '<p class="muted" style="color:#c0392b">Listing biohazard cleanup attracts more shady "no questions asked" offers.</p>' : ''}</div>`;
    h += `<div class="sec">Gallery · ${s.photos.length}/6 picked</div>${state.photos.length ? `<div class="gal">${state.photos.map(p => thumb(p, 'sitephoto', s.photos.includes(p.id))).join('')}</div>` : '<p class="muted">Take photos with the Camera app first.</p>'}`;
    h += `<div class="card" style="margin-top:8px"><button class="btn ${s.published ? 'gr' : 'or'}" style="width:100%" data-act="publish" ${!s.published && state.money < 150 ? 'disabled' : ''}>${s.published ? 'Changes are live ✓' : 'Publish website · $150'}</button></div>`;
    return h;
  },
  ads() {
    const s = state.site, live = s && s.published;
    let h = `<div class="card"><p>Campaigns raise popularity while they run: more offers, better pay. Ads with photos need a published website.</p><p class="muted">Current boost from ads: +${adBoost()} popularity</p></div>`;
    const act = state.ads.filter(a => a.until >= state.day);
    if (act.length) h += `<div class="sec">Running</div>` + act.map(a => `<div class="card"><div class="row"><h3>${ADS.find(x => x.id === a.type).n}</h3><span class="price">+${a.power}</span></div><p class="muted">Ends after day ${a.until}</p></div>`).join('');
    h += `<div class="sec">Pick an ad photo</div>${state.photos.length ? `<div class="gal">${state.photos.map(p => thumb(p, 'adphoto', adPhoto === p.id)).join('')}</div>` : '<p class="muted">No photos yet. Use the Camera app on a job.</p>'}`;
    const ph = state.photos.find(p => p.id === adPhoto);
    h += `<div class="sec">Campaigns</div>` + ADS.map(a => { const running = act.some(x => x.type === a.id), need = (a.photo && !ph) || (a.site && !live); return `<div class="card"><div class="row"><h3>${a.n}</h3><div class="price">${fmt(a.p)}</div></div><p>${a.d}</p><div class="row"><span class="muted">${a.days} days · est. +${adPower(a, ph)} popularity</span><button class="btn or" data-act="runad" data-arg="${a.id}" ${running || need || state.money < a.p ? 'disabled' : ''}>${running ? 'Running' : need ? (a.site && !live ? 'Need website' : 'Pick photo') : 'Launch'}</button></div></div>`; }).join('');
    return h;
  },
  weather() {
    const fc = state.wx.q.slice(0, 4).map(f => { const m = f.at - (state.day - 1) * 1440, t = ((m % 1440) + 1440) % 1440, dd = Math.floor(m / 1440); return `<div class="stat"><span>${dd > 0 ? 'Tomorrow ' : ''}${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}</span><b>${WX_TYPES[f.type].n}</b></div>`; }).join('');
    return `<div class="card wxc"><div class="price" style="font-size:40px;color:#3a8fd1">${wxTemp()}°</div><h3>${wxName()}</h3><p class="muted">Wind ${Math.round(5 + WXP.wind * 40)} km/h · Rain ${Math.round(WXP.rain * 100)}% · Visibility ${WXP.fog > .5 ? 'poor' : 'good'}</p></div><div class="sec">Forecast</div><div class="card">${fc}</div><p class="muted">Wet roads look slick after rain. Storms bring thunder and lightning.</p>`;
  },
  flipr() {
    if (!state.finds.length) return `<div class="card"><h3>Nothing to sell</h3><p>Valuables hide in the mess: look for gold sparkles while cleaning.</p></div>`;
    const tot = state.finds.reduce((s, f) => s + f.v, 0);
    let h = `<div class="card"><div class="row"><h3>${state.finds.length} item${state.finds.length > 1 ? 's' : ''}</h3><button class="btn gr" data-act="sellall">Sell all ${fmt(tot)}</button></div></div>`;
    state.finds.forEach((f, i) => { h += `<div class="card"><div class="row"><div><h3>${esc(f.n)}</h3><div class="muted">${(i * 7 + 3) % 12 + 2} people watching</div></div><button class="btn or" data-act="sell" data-arg="${i}">Sell ${fmt(f.v)}</button></div></div>`; });
    return h;
  },
  map() { return `<canvas id="mapc" width="600" height="600"></canvas><div class="tabs" style="margin-top:8px"><button data-act="wp" data-arg="home">Home</button><button data-act="wp" data-arg="van">Van</button><button data-act="wp" data-arg="dump">Dump</button><button data-act="wp" data-arg="threads">Threads</button><button data-act="wp" data-arg="barber">Barber</button>${state.active ? '<button data-act="wp" data-arg="job">Job</button>' : ''}<button data-act="wp" data-arg="clear">Clear</button></div>`; },
  bank() {
    const avg = state.jobsDone ? state.cleanSum / state.jobsDone : 0, rating = state.jobsDone ? Math.round(avg * 5) : 0;
    let h = `<div class="card"><div class="muted">Balance</div><div class="price" style="font-size:28px;margin:4px 0">${fmt(state.money)}</div><div class="stat"><span>Total earned</span><b>${fmt(state.totalEarned)}</b></div><div class="stat"><span>Jobs done</span><b>${state.jobsDone}</b></div><div class="stat"><span>Client rating</span><b style="color:#e0a800">${stars(rating)}</b></div><div class="stat"><span>Popularity</span><b>${Math.round(state.rep)} base · ${Math.round(popEff())} total</b></div><div class="stat"><span>Website score</span><b>${siteScore()}</b></div><div class="stat"><span>Police heat</span><b>${Math.round(state.heat)} (${heatLabel(state.heat)})</b></div><div class="stat"><span>Shady jobs / reports</span><b>${state.crimesDone} / ${state.reports}</b></div></div><div class="sec">Recent activity</div>`;
    h += state.log.length ? `<div class="card">${state.log.slice(0, 12).map(l => `<div class="stat"><span>Day ${l.d} · ${esc(l.t)}</span><b style="color:${l.a >= 0 ? '#2f9e6a' : '#e5483b'}">${l.a >= 0 ? '+' : '−'}${fmt(Math.abs(l.a))}</b></div>`).join('')}</div>` : '<p class="muted">No transactions yet.</p>';
    return h;
  },
  settings() { return `<div class="card"><div class="row"><h3>Camera view</h3><button class="btn or" data-act="view">${state.view === 'fp' ? 'First person' : 'Third person'}</button></div><p class="muted">Or press V any time.</p></div><div class="card"><h3>Mouse sensitivity</h3><input type="range" id="sens" min="0.3" max="2.5" step="0.05" value="${state.sens}"></div><div class="card"><h3>Volume</h3><input type="range" id="vol" min="0" max="1" step="0.05" value="${state.vol}"></div><div class="card"><div class="row"><h3>Body &amp; face</h3><button class="btn ghost" data-act="recreate">Edit</button></div></div><div class="card"><div class="row"><h3>Save game</h3><button class="btn or" data-act="save">Save now</button></div></div><div class="card"><div class="row"><h3>Start over</h3><button class="btn red" data-act="reset">${resetArm ? 'Tap again to wipe' : 'Reset'}</button></div></div>`; },
};
function drawMap() {
  const c = $('#mapc'); if (!c) return; const g = c.getContext('2d'), S = 600 / (LIM * 2), mx = x => (x + LIM) * S, mz = z => (z + LIM) * S;
  drawMapBase(g, S, mx, mz, true);
  g.font = 'bold 17px Nunito, sans-serif'; g.textAlign = 'center';
  const lab = (t, x, z, col) => { g.fillStyle = col; g.beginPath(); g.arc(mx(x), mz(z), 8, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.strokeText(t, mx(x), mz(z) - 13); g.fillStyle = '#16191d'; g.fillText(t, mx(x), mz(z) - 13); };
  lab('Home', HOME.x, HOME.z, '#2f6f5e');
  for (const s of SHOP_POINTS) lab(s.name[0] + s.name.slice(1).toLowerCase(), s.x, s.z, s.type === 'threads' ? '#d8507a' : s.type === 'barber' ? '#c0392b' : '#ff8a1f');
  if (state.active) { const d = PROP[state.active.prop]; lab(d.name, d.x, d.z, state.active.crime ? '#c0392b' : '#ff8a1f'); }
  g.fillStyle = '#2e5e9a'; g.fillRect(mx(van.g.position.x) - 7, mz(van.g.position.z) - 7, 14, 14);
  const p = driving ? van.g.position : P.pos, yaw = driving ? van.h + Math.PI : P.yaw;
  g.save(); g.translate(mx(p.x), mz(p.z)); g.rotate(-yaw); g.fillStyle = '#fff'; g.strokeStyle = '#16191d'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 9); g.lineTo(-9, 9); g.closePath(); g.fill(); g.stroke(); g.restore();
  if (waypoint) { g.strokeStyle = '#ff8a1f'; g.lineWidth = 4; g.beginPath(); g.arc(mx(waypoint.x), mz(waypoint.z), 15, 0, 7); g.stroke(); }
}
function sitePreview() {
  const s = ensureSite(), ph = s.photos.map(id => state.photos.find(p => p.id === id)).filter(Boolean), dark = s.layout === 'bold', serif = s.layout === 'classic';
  const reviews = state.log.filter(l => l.t.startsWith('Job:')).slice(0, 3);
  const body = `<div class="site ${s.layout}" style="--th:${s.theme}">
    <header><b style="${serif ? 'font-family:Georgia,serif' : ''}">${esc(s.name)}</b><span>Call 555-0142</span></header>
    <div class="hero">${ph[0] ? `<img src="${ph[0].data}" alt="">` : '<div class="noimg">Add photos in SiteForge</div>'}<div class="ht"><h2 style="${serif ? 'font-family:Georgia,serif' : ''}">${esc(s.tagline)}</h2><span class="cta">Get a free quote</span></div></div>
    <div class="svc">${Object.entries(SERVICES).filter(([k]) => s.services[k]).map(([, n]) => `<div>${esc(n)}</div>`).join('')}</div>
    ${ph.length > 1 ? `<h4>Our work</h4><div class="sg">${ph.slice(1).map(p => `<figure><img src="${p.data}" alt=""><figcaption>${p.tag === 'general' ? esc(p.place) : p.tag.toUpperCase() + ' · ' + esc(p.place)}</figcaption></figure>`).join('')}</div>` : ''}
    <h4>Happy clients</h4><div class="rv">${reviews.length ? reviews.map(r => `<div>★★★★★ "${pick(['Spotless. Unreal.', 'Saved my deposit!', 'Fast and friendly.', 'I can see my floor again.'])}"<br><small>${esc(r.t.slice(5))}</small></div>`).join('') : '<div>Reviews appear after your first jobs.</div>'}</div>
    <footer>© ${esc(s.name)} · Maplewood</footer></div>`;
  modal('Website preview', body, [['Close', 'or']], true);
}
function updateBillboard() {
  if (!BILLBOARD.ctx) return;
  const g = BILLBOARD.ctx, W = 1024, H = 512, ad = state.ads.find(a => a.type === 'billboard' && a.until >= state.day), s = state.site;
  const draw = img => {
    g.fillStyle = '#16191d'; g.fillRect(0, 0, W, H);
    if (img) { g.drawImage(img, 0, 0, W, W * 9 / 16); const gr = g.createLinearGradient(0, H * .45, 0, H); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.85)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = s?.theme || '#ff8a1f'; g.fillRect(0, H - 22, W, 22); g.fillStyle = '#fff'; g.font = '78px "Lilita One", sans-serif'; g.fillText(s?.name || 'Hoarders Cleaning Co.', 40, H - 120); g.font = '800 38px Nunito, sans-serif'; g.fillText((s?.tagline || '') + '  ·  Call 555-0142', 42, H - 62); }
    else { g.fillStyle = '#e5483b'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.font = '110px "Lilita One", sans-serif'; g.textAlign = 'center'; g.fillText('YOUR AD HERE', W / 2, H / 2 + 10); g.font = '800 40px Nunito, sans-serif'; g.fillText('BuzzAds · from $1,200 · 555-0100', W / 2, H / 2 + 80); g.textAlign = 'left'; }
    BILLBOARD.tex.needsUpdate = true;
  };
  const ph = ad && state.photos.find(p => p.id === ad.photo);
  if (ph) { const im = new Image(); im.onload = () => draw(im); im.src = ph.data; } else draw(null);
}
const ACTIONS = {
  home: () => { phoneApp = 'home'; }, open: a => { phoneApp = a; if (a === 'site') ensureSite(); }, noop: () => { },
  accept: id => {
    const o = state.offers.find(x => x.id === id); if (!o || state.active) return;
    state.active = o; state.offers = state.offers.filter(x => x !== o); spawnJob(); jobWaypoint(); sfx.cash();
    if (o.crime) { state.heat = clamp(state.heat + 22, 0, 100); toast(`You took the shady job. Police heat: ${heatLabel(state.heat)}. Keep it quiet and leave no evidence.`, 'bad'); }
    else toast(`Accepted: ${PROP[o.prop].name}. Drive there in your van!`, 'good');
    if (state.tip < 1) { state.tip = 1; setTimeout(() => toast('Tip: walk to the FRONT of your van and press E to drive. You can keep the phone open while you move.'), 1200); }
  },
  report: id => { const o = state.offers.find(x => x.id === id); if (!o) return; state.offers = state.offers.filter(x => x !== o); const r = randi(120, 220); addMoney(r, 'Police tip reward'); state.reports++; state.heat = Math.max(0, state.heat - 15); changeRep(6, 'you did the right thing'); toast(`Reported the offer. Detectives paid a ${fmt(r)} tip reward.`, 'good'); sfx.cash(); refillOffers(); },
  wpjob: () => jobWaypoint(),
  cancel: () => { if (!state.active) return; const cr = state.active.crime; toast(cr ? 'You walked away from the shady job. They won\'t forget.' : 'Job cancelled. ' + state.active.client + ' is disappointed.', 'bad'); if (cr) state.heat = clamp(state.heat + 6, 0, 100); else changeRep(-5); state.active = null; clearJobWorld(); waypoint = null; refillOffers(); },
  buy: id => {
    const it = SHOP.find(s => s.id === id); if (!it || owns(it) || state.money < it.p) return;
    addMoney(-it.p, 'Bought ' + it.n); sfx.cash();
    if (it.tool) { state.owned[it.id] = true; toast(it.n + ' delivered to your van. Open the van\'s back doors to take it.', 'good'); }
    else if (it.lvl) { state.bagLvl = it.lvl; toast('Bag capacity is now ' + bagCap(), 'good'); }
    else { state[it.id] = true; toast(it.n + ' unlocked!', 'good'); if (it.id === 'belt') { while (state.hotbar.length < 6) state.hotbar.push(null); renderHotbar(); } }
    save();
  },
  upcargo: () => { const p = [0, 450, 1400][state.cargoLvl + 1]; if (state.cargoLvl >= 2 || state.money < p) return; addMoney(-p, 'Cargo upgrade'); state.cargoLvl++; sfx.cash(); save(); },
  upengine: () => { const p = [0, 600, 1500][state.engineLvl + 1]; if (state.engineLvl >= 2 || state.money < p) return; addMoney(-p, 'Engine upgrade'); state.engineLvl++; sfx.cash(); save(); },
  paint: c => { if (state.vanColor === c) return; if (!state.paints.includes(c)) { if (state.money < 80) { toast('Not enough money', 'bad'); return; } addMoney(-80, 'Van paint'); state.paints.push(c); } state.vanColor = c; vanPaint.color.set(c); sfx.cash(); },
  wpvan: () => setWaypoint(van.g.position.x, van.g.position.z, 'Your van'),
  tow: () => { if (driving) { toast('Get out of the van first'); return; } if (state.money < 50) { toast('Not enough money', 'bad'); return; } addMoney(-50, 'Tow service'); van.g.position.set(PARK.x, ground(PARK.x, PARK.z), PARK.z); van.h = PARK.h; van.speed = 0; toast('Van towed back to your parking spot.'); },
  htab: c => { homeTab = c; },
  furn: id => { const f = FURNMAP[id]; if (state.money < f.p) return; addMoney(-f.p, 'Bought ' + f.n); sfx.cash(); if (insideBuilding(HOME, P.pos.x, P.pos.z) && !driving) { closePhone(); startPlacing(id); return 'closed'; } state.furnStore.push(id); toast(f.n + ' delivered to your apartment storage.', 'good'); save(); },
  place: i => { const id = state.furnStore[+i]; if (!id) return; state.furnStore.splice(+i, 1); closePhone(); startPlacing(id); return 'closed'; },
  wall: c => { if (!state.walls.includes(c)) { if (state.money < 60) return; addMoney(-60, 'Wall paint'); state.walls.push(c); } state.wall = c; homeWallMat.color.set(c); sfx.cash(); save(); },
  floor: c => { if (!state.floors.includes(c)) { if (state.money < 150) return; addMoney(-150, 'New floor'); state.floors.push(c); } state.floor = c; homeFloorMat.color.set(c); sfx.cash(); save(); },
  sell: i => { const f = state.finds[+i]; if (!f) return; state.finds.splice(+i, 1); addMoney(f.v, 'Sold ' + f.n); sfx.cash(); toast(`Sold ${f.n} for ${fmt(f.v)}`, 'good'); },
  sellall: () => { const tot = state.finds.reduce((s, f) => s + f.v, 0); if (!tot) return; addMoney(tot, `Sold ${state.finds.length} finds`); state.finds = []; sfx.cash(); toast('Sold everything for ' + fmt(tot), 'good'); save(); },
  snap: () => takePhoto(),
  delph: id => { state.photos = state.photos.filter(p => p.id !== id); if (state.site) state.site.photos = state.site.photos.filter(i => i !== id); if (adPhoto === id) adPhoto = null; save(); },
  sitetheme: c => { state.site.theme = c; }, sitelayout: l => { state.site.layout = l; }, sitesvc: k => { state.site.services[k] = !state.site.services[k]; },
  sitephoto: id => { const s = state.site, i = s.photos.indexOf(id); if (i >= 0) s.photos.splice(i, 1); else if (s.photos.length < 6) s.photos.push(id); else toast('Gallery holds 6 photos'); },
  sitepv: () => { sitePreview(); return 'closed'; },
  publish: () => { const s = state.site; if (s.published) return; if (state.money < 150) return; addMoney(-150, 'Website launch'); s.published = true; sfx.done(); toast(`${s.name} is live! Website score ${siteScore()}.`, 'good'); refillOffers(); save(); },
  adphoto: id => { adPhoto = adPhoto === id ? null : id; },
  runad: id => { const a = ADS.find(x => x.id === id), ph = state.photos.find(p => p.id === adPhoto); if (!a || state.money < a.p) return; const pw = adPower(a, ph); addMoney(-a.p, a.n); state.ads.push({ type: id, until: state.day + a.days - 1, power: pw, photo: ph?.id }); sfx.cash(); toast(`${a.n} launched: +${pw} popularity for ${a.days} days.`, 'good'); if (id === 'billboard') updateBillboard(); refillOffers(); save(); },
  wp: a => {
    if (a === 'home') { const [x, z] = l2w(HOME, HOME.door, HOME.d / 2 + 3); setWaypoint(x, z, 'Home'); }
    if (a === 'van') setWaypoint(van.g.position.x, van.g.position.z, 'Your van');
    if (a === 'dump') setWaypoint((DUMP.zone.minX + DUMP.zone.maxX) / 2, (DUMP.zone.minZ + DUMP.zone.maxZ) / 2, 'City Dump');
    if (a === 'threads' || a === 'barber') { const s = SHOP_POINTS.find(q2 => q2.type === a); if (s) setWaypoint(s.x, s.z, s.name); }
    if (a === 'job') jobWaypoint();
    if (a === 'clear') waypoint = null;
  },
  view: () => setView(state.view === 'fp' ? 'tp' : 'fp'),
  recreate: () => { openStyle('create'); return 'closed'; },
  save: () => save(false),
  reset: () => { if (!resetArm) { resetArm = true; setTimeout(() => { resetArm = false; }, 3000); return; } resetArm = false; try { localStorage.removeItem(SAVE_KEY); } catch (e) { } state = newState(); applyState(true); closePhone(); toast('Fresh start!', 'good'); openStyle('create'); return 'closed'; },
};
$('#phscreen').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  sfx.click(); const r = ACTIONS[b.dataset.act]?.(b.dataset.arg);
  if (r !== 'closed' && ui === 'phone') renderPhone();
  if (document.activeElement && document.activeElement !== document.body && !['range', 'text'].includes(document.activeElement.type) && document.activeElement.tagName !== 'SELECT') document.activeElement.blur();
});

// ================= STYLE: creator, Threads, Barber, closet =================
let PV = null, draft = null, styleMode = null, styleTab = null;
function ensurePV() {
  if (PV) return;
  const c = document.createElement('canvas'); c.width = 440; c.height = 600; c.className = 'pvc';
  const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true }); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping;
  const s = new THREE.Scene(); s.add(new THREE.HemisphereLight(0xffffff, 0x8a7a6a, 1.5)); const dl = new THREE.DirectionalLight(0xfff2e0, 2.6); dl.position.set(2, 4, 3); s.add(dl); const dl2 = new THREE.DirectionalLight(0xc8d8ff, 1.0); dl2.position.set(-3, 2, -2); s.add(dl2);
  const fl = mesh(new THREE.CylinderGeometry(.6, .6, .04, 40), M('#d8d2c4', { tex: 'concrete' }), 0, -.02, 0); s.add(fl);
  const cam = new THREE.PerspectiveCamera(26, 440 / 600, .1, 20); cam.position.set(0, 1.05, 4.2); cam.lookAt(0, .92, 0);
  PV = { c, r, s, cam, av: null, run: false, rot: .4, drag: null };
  c.addEventListener('pointerdown', e => { PV.drag = e.clientX; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => { if (PV.drag !== null) { PV.rot += (e.clientX - PV.drag) * .012; PV.drag = e.clientX; } });
  c.addEventListener('pointerup', () => { PV.drag = null; });
  c.addEventListener('wheel', e => { e.preventDefault(); const z = clamp(PV.cam.position.z + Math.sign(e.deltaY) * .3, 1.4, 4.6); PV.cam.position.set(0, z < 2.5 ? 1.45 : 1.05, z); PV.cam.lookAt(0, z < 2.5 ? 1.5 : .92, 0); }, { passive: false });
}
function setPreview(look) { ensurePV(); if (PV.av) PV.s.remove(PV.av); PV.av = buildHuman(look); PV.s.add(PV.av); }
function startPreview() { if (PV.run) return; PV.run = true; const loop = () => { if (!PV.run) return; if (PV.drag === null) PV.rot += .004; PV.av.rotation.y = PV.rot; animHuman(PV.av, 0, .016); PV.r.render(PV.s, PV.cam); requestAnimationFrame(loop); }; loop(); }
function stopPreview() { if (PV) PV.run = false; }
const STYLE_TABS = { create: ['Body', 'Skin', 'Hair', 'Face', 'Outfit'], threads: ['Tops', 'Pants', 'Shoes', 'Hats', 'Glasses', 'Extras'], closet: ['Tops', 'Pants', 'Shoes', 'Hats', 'Glasses', 'Extras'], barber: ['Hair', 'Color', 'Beard'] };
const TAB_CAT = { Tops: 'top', Pants: 'pants', Shoes: 'shoes', Hats: 'hat', Glasses: 'glasses', Extras: 'acc' };
const LOOK_KEY = { top: ['top', 'topC'], pants: ['pants', 'pantsC'], shoes: ['shoes', 'shoesC'], hat: ['hat', 'hatC'], glasses: ['glasses'] };
function styleCost() {
  if (styleMode === 'barber') { const L = state.look; return (draft.hair !== L.hair ? HAIRSTYLES[draft.hair][1] : 0) + (draft.hairC !== L.hairC ? 35 : 0) + (draft.beard !== L.beard ? BEARDS[draft.beard][1] : 0); }
  if (styleMode === 'threads') return styleCart().reduce((s, c) => s + c.p, 0);
  return 0;
}
function styleCart() { const ids = [draft.top, draft.pants, draft.shoes, draft.hat, draft.glasses, ...draft.acc].filter(Boolean); return [...new Set(ids)].filter(id => !state.wardrobe.includes(id)).map(id => CLOTHMAP[id]); }
const SWS = (key, cols, cur) => `<div class="swrow">${cols.map(c => `<button data-s="set" data-k="${key}" data-v="${c}" aria-label="${c}"><span class="sw ${cur === c ? 'on' : ''}" style="background:${c}"></span></button>`).join('')}</div>`;
const CHIP = (key, v, label, on, extra = '') => `<button class="chip ${on ? 'on' : ''}" data-s="set" data-k="${key}" data-v="${v}">${label}${extra}</button>`;
function renderStyleOpts() {
  const L = draft, t = styleTab; let h = '';
  if (styleMode === 'create') {
    if (t === 'Body') h = `<p class="muted">Build</p>${CHIP('body', 'm', 'Masculine', L.body === 'm')}${CHIP('body', 'f', 'Feminine', L.body === 'f')}<p class="muted">Height</p>${[[.95, 'Short'], [1, 'Average'], [1.05, 'Tall']].map(([v, n]) => CHIP('height', v, n, Math.abs(L.height - v) < .01)).join('')}`;
    if (t === 'Skin') h = `<p class="muted">Skin tone</p>${SWS('skin', SKIN_TONES, L.skin)}`;
    if (t === 'Hair') h = `<p class="muted">Style</p>${Object.entries(HAIRSTYLES).map(([k, [n]]) => CHIP('hair', k, n, L.hair === k)).join('')}<p class="muted">Colour</p>${SWS('hairC', HAIR_COLS, L.hairC)}`;
    if (t === 'Face') h = `<p class="muted">Facial hair</p>${Object.entries(BEARDS).map(([k, [n]]) => CHIP('beard', k, n, L.beard === k)).join('')}<p class="muted">Eyes</p>${SWS('eyes', EYE_COLS, L.eyes)}`;
    if (t === 'Outfit') h = `<p class="muted">Starter tee</p>${SWS('topC', CLOTH_COLS, L.topC)}<p class="muted">Jeans</p>${SWS('pantsC', CLOTH_COLS, L.pantsC)}<p class="muted">Sneakers</p>${SWS('shoesC', CLOTH_COLS, L.shoesC)}<p class="muted">More clothes, hats, glasses and accessories are sold at Threads downtown.</p>`;
  } else if (styleMode === 'barber') {
    if (t === 'Hair') h = Object.entries(HAIRSTYLES).map(([k, [n, p]]) => CHIP('hair', k, n, L.hair === k, ` <small>${k === state.look.hair ? 'current' : fmt(p)}</small>`)).join('');
    if (t === 'Color') h = `<p class="muted">Colour · $35</p>${SWS('hairC', HAIR_COLS, L.hairC)}`;
    if (t === 'Beard') h = Object.entries(BEARDS).map(([k, [n, p]]) => CHIP('beard', k, n, L.beard === k, ` <small>${k === state.look.beard ? 'current' : fmt(p)}</small>`)).join('');
  } else {
    const cat = TAB_CAT[t], items = CLOTHES.filter(c => c.cat === cat && (styleMode === 'threads' || state.wardrobe.includes(c.id)));
    const optional = ['hat', 'glasses'].includes(cat);
    if (cat === 'acc') h = items.map(c => `<button class="chip ${L.acc.includes(c.id) ? 'on' : ''}" data-s="acc" data-v="${c.id}">${c.n} <small>${state.wardrobe.includes(c.id) ? 'owned' : fmt(c.p)}</small></button>`).join('');
    else h = (optional ? CHIP(LOOK_KEY[cat][0], '', 'None', !L[LOOK_KEY[cat][0]]) : '') + items.map(c => CHIP(LOOK_KEY[cat][0], c.id, c.n, L[LOOK_KEY[cat][0]] === c.id, ` <small>${state.wardrobe.includes(c.id) ? 'owned' : fmt(c.p)}</small>`)).join('');
    if (!items.length) h += '<p class="muted">Nothing owned in this category yet. Shop at Threads downtown.</p>';
    if (LOOK_KEY[cat] && LOOK_KEY[cat][1] && L[LOOK_KEY[cat][0]] && L[LOOK_KEY[cat][0]] !== 'hazmat') h += `<p class="muted">Colour (free)</p>${SWS(LOOK_KEY[cat][1], CLOTH_COLS, L[LOOK_KEY[cat][1]])}`;
  }
  $('#soptbody').innerHTML = h;
  $('#stabs').innerHTML = STYLE_TABS[styleMode].map(x => `<button class="${x === t ? 'on' : ''}" data-s="tab" data-v="${x}">${x}</button>`).join('');
  const cost = styleCost(), btn = $('#mbtns .btn:last-child');
  if (btn) { btn.textContent = cost ? `Pay ${fmt(cost)}` : (styleMode === 'create' ? 'Start cleaning' : 'Done'); btn.disabled = cost > state.money; }
  $('#scost').textContent = styleMode === 'threads' && styleCart().length ? `In cart: ${styleCart().map(c => c.n).join(', ')}` : (styleMode === 'barber' && cost ? 'Pay to keep this look.' : '');
}
function openStyle(mode) {
  styleMode = mode; styleTab = STYLE_TABS[mode][0]; draft = JSON.parse(JSON.stringify(state.look));
  const titles = { create: 'Create your cleaner', threads: 'Threads · clothing & accessories', barber: 'Barber · cuts & colour', closet: 'Your closet' };
  modal(titles[mode], `<div class="style"><div class="pvwrap"></div><div class="sopts"><div class="tabs" id="stabs"></div><div id="soptbody"></div><p class="muted" id="scost"></p></div></div>`,
    [...(mode === 'create' ? [] : [['Cancel', 'ghost']]), ['Done', 'or', () => {
      const cost = styleCost(); if (cost > state.money) { toast('Not enough money', 'bad'); return false; }
      if (cost) { addMoney(-cost, mode === 'barber' ? 'Barber' : 'Threads'); sfx.cash(); }
      if (mode === 'threads') for (const c of styleCart()) state.wardrobe.push(c.id);
      state.look = draft; rebuildAvatar(); save();
      if (mode === 'create' && !state.created) { state.created = true; begin(true, true); }
    }]], true);
  setPreview(draft); $('#mbody .pvwrap').appendChild(PV.c); startPreview(); renderStyleOpts();
}
$('#mbody').addEventListener('click', e => {
  const b = e.target.closest('[data-s]'); if (!b || !draft) return; sfx.click();
  const s = b.dataset.s, k = b.dataset.k, v = b.dataset.v;
  if (s === 'tab') styleTab = v;
  if (s === 'set') { draft[k] = k === 'height' ? +v : (v === '' ? null : v); if (k === 'top' && v === 'hazmat') draft.pants = draft.pants; setPreview(draft); }
  if (s === 'acc') { const i = draft.acc.indexOf(v); if (i >= 0) draft.acc.splice(i, 1); else draft.acc.push(v); setPreview(draft); }
  renderStyleOpts();
});

// ================= STATE APPLY =================
function applyState(fresh) {
  if (!state.look) state.look = defaultLook();
  vanPaint.color.set(state.vanColor); homeWallMat.color.set(state.wall); homeFloorMat.color.set(state.floor);
  while (state.hotbar.length < slots()) state.hotbar.push(null);
  if (state.van) { van.g.position.set(state.van.x, ground(state.van.x, state.van.z), state.van.z); van.h = state.van.h; } else { van.g.position.set(PARK.x, ground(PARK.x, PARK.z), PARK.z); van.h = PARK.h; }
  van.g.rotation.set(0, van.h, 0, 'YXZ'); van.speed = 0;
  if (state.player && !fresh) { P.pos.set(state.player.x, 0, state.player.z); P.yaw = state.player.yaw; }
  else { const [x, z] = l2w(HOME, 3, 1); P.pos.set(x, 0, z); P.yaw = HOME.ang + Math.PI; }
  P.pos.y = ground(P.pos.x, P.pos.z); avYaw = P.yaw + Math.PI;
  P.pitch = 0; driving = false; carrying = null; slot = 0;
  if (!state.offers.length) { state.offers.push(genOffer('maple', 1)); refillOffers(); }
  initWeather(); rebuildFurniture(); clearJobWorld(); if (state.active) spawnJob();
  rebuildAvatar(); renderHotbar(); for (const k in VM) VM[k].visible = k === curTool();
  if (state.raidDay === state.day) spawnRaidScene(); else clearRaidScene();
  waypoint = null; updateBillboard();
}

// ================= START SCREEN =================
function showStart() {
  const has = hasSave(); let armed = false;
  $('#sbtns').innerHTML = (has ? '<button class="big" id="bcont">Continue</button>' : '') + `<button class="big ${has ? 'alt' : ''}" id="bnew">New game</button>`;
  $('#start').classList.remove('hidden');
  const go = () => { if (!state.created) { started = true; $('#start').classList.add('hidden'); $('#hud').classList.remove('hidden'); audioInit(); openStyle('create'); } else begin(); };
  if (has) $('#bcont').onclick = () => { loadSave(); applyState(false); go(); };
  $('#bnew').onclick = () => { if (has && !armed) { armed = true; $('#bnew').textContent = 'Click again to overwrite save'; return; } state = newState(); applyState(true); go(); };
}
function begin(first, fromCreator) {
  audioInit(); started = true; $('#start').classList.add('hidden'); $('#hud').classList.remove('hidden');
  if (!fromCreator) grabLock();
  if (first || (state.jobsDone === 0 && !state.active)) {
    setTimeout(() => toast('Welcome to Hoarders Cleaning Co. You have a van, a sponge, a broom and $150.'), 500);
    setTimeout(() => toast('Press Tab for your phone, open Gigs and accept your first client. You can keep walking with the phone up.', 'gold'), 3200);
    setTimeout(() => toast('V switches first/third person. Threads and the Barber are downtown: check the minimap.'), 7500);
  }
}

// ================= MAIN LOOP =================
const clock = new THREE.Clock();
let hudT = 0, saveT = 0, sparkT = 0, menuT = 0;
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), .05);
  if (!started) {
    menuT += dt * .04;
    const cx = HOME.x - 20, cz = HOME.z + 10;
    camera.position.set(cx + Math.cos(menuT) * 46, 22, cz + Math.sin(menuT) * 46); camera.lookAt(cx, 0, cz);
    updateSky(0); updateWeather(dt); updateWalkers(dt); updateTraffic(dt); updateCritters(dt, DAY); updateGrass(); renderer.render(scene, camera); return;
  }
  if (!paused) {
    updateSky(dt); updateWeather(dt); toolCd -= dt;
    updateTraffic(dt); updateVan(dt); if (!driving) updatePlayer(dt);
    updateView(dt);
    lastHit = !driving && !ui ? castRay() : null;
    updatePlacing(); useTool(dt); updateFlying(dt); updateParticles(dt); updateNPCs(dt); updateCritters(dt, DAY); updateGrass(); updateAmbient(dt, DAY);
    sparkT -= dt;
    if (sparkT < 0 && job) { sparkT = .5; for (const e of job.ents) if (!e.done && !e.flying && e.kind === 'val' && e.wp.distanceTo(P.pos) < 14) spawnP(e.wp.clone().add(new THREE.Vector3(rand(-.1, .1), .15, rand(-.1, .1))), new THREE.Vector3(0, .5, 0), 'gold', .9, -.2, 1.3); }
    if (waypoint) { beamTop.rotation.y += dt * 2; beamTop.position.set(waypoint.x, waypoint.y + 4 + Math.sin(performance.now() / 300) * .3, waypoint.z); }
    if (BILLBOARD.mat) BILLBOARD.mat.emissiveIntensity = NIGHT * .55;
    drawMinimap();
    hudT -= dt;
    if (hudT < 0) {
      hudT = .1; updateHUD();
      const pr = driving || ui ? '' : promptFor(lastHit); $('#prompt').innerHTML = pr; $('#cross').classList.toggle('act', !!pr && !placing);
      if (ui === 'phone') { document.querySelectorAll('#phscreen .status span:first-child').forEach(e => e.textContent = clockStr()); if (phoneApp === 'map') drawMap(); }
    }
    saveT += dt; if (saveT > 45) { saveT = 0; save(); }
    if (!driving && AC.eng) loopGain(AC.eng.g, 0);
  } else sky.position.copy(camera.position);
  renderer.render(scene, camera);
}

// ================= BOOT =================
const tick = () => new Promise(r => setTimeout(r, 20));
await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]);
try { await document.fonts.load('70px "Lilita One"'); } catch (e) { }
await buildTown();
setLoad('Polishing…'); await tick();
{ const g = HOME.g, por = M('#f6f6f4', { tex: 'plaster', r: .25 });
  const toilet = new THREE.Group(); toilet.position.set(-6.3, .1, -4.4); g.add(toilet); rb(toilet, .42, .4, .55, por, 0, .2, .02, .12); rb(toilet, .44, .45, .18, por, 0, .6, -.24, .05); rb(toilet, .4, .04, .48, por, 0, .42, .05, .1); shadowAll(toilet);
  const sink = new THREE.Group(); sink.position.set(-4.0, .1, -4.6); g.add(sink); rb(sink, .6, .85, .45, por, 0, .425, 0, .04); rb(sink, .4, .03, .3, M('#9aa0a6', { tex: 'metal', m: .6 }), 0, .86, .02, .02); rb(sink, .55, .7, .03, stdMat({ color: '#cfe8f2', roughness: .02, metalness: .9 }), 0, 1.6, -.2, .01); shadowAll(sink);
  for (const r of [[-6.85, -4.85, -6.0, -3.95], [-4.35, -4.85, -3.65, -4.35]]) COLL.push(rectOBB(HOME, ...r)); }
mergeWorld();
{ // built-in closet (interactable)
  const cl = new THREE.Group(); cl.position.set(-1.9, .1, -4.55); HOME.g.add(cl);
  const wm = M('#e9e2d6', { tex: 'wood', sc: 1.2, r: .5 }); rb(cl, 1.3, 2.1, .58, wm, 0, 1.05, 0, .02); bx(cl, .01, 1.95, .02, '#9a8f80', 0, 1.06, .29);
  for (const s of [-1, 1]) sp(cl, .025, M('#c9ccd1', { tex: null, m: .8, r: .3 }), s * .08, 1.1, .31);
  shadowAll(cl); cl.userData.ia = { type: 'closet' }; EXTRA_IA.push(cl); COLL.push(rectOBB(HOME, -2.55, -4.85, -1.25, -4.25));
}
setLoad('Starting traffic…'); await tick();
buildVan(); buildRoadGraph(); spawnTraffic(); spawnWalkers(); buildLampFX(); spawnCritters();
setLoad('Growing grass…'); await tick();
computeGrassGrid(); buildGrass(); buildRain(); buildMinimap();
{ const [a, b] = l2w(HOME, -1, 1); homeLights[0].position.set(a, HOME.y + 2.4, b); const [c, d] = l2w(HOME, 4, -2.5); homeLights[1].position.set(c, HOME.y + 2.4, d); }
if (!loadSave()) state = newState();
applyState(!state.player);
$('#loading').remove();
showStart();
frame();
window.__H = { info: () => renderer.info.render, rebuildFurniture, state: () => state, job: () => job, P, van, ACTIONS, openPhone, closePhone, spawnJob, setDriving: v => v ? enterVan() : exitVan(), keys, begin: () => { started = true; $('#start').classList.add('hidden'); $('#hud').classList.remove('hidden'); fallbackLook = true; }, collect, interact, castRay: () => lastHit, primaryHold: v => { mouseDown = v; }, selectSlot, renderPhone, startPlacing, confirmPlacing, PROPS, HOME, ROAD, roadDist, ground, FOOTPRINTS, COLL, setView, openStyle, takePhoto, policeRaid, TRAFFIC, SHOP_POINTS, WXP, setWx: t => { state.wx.type = t; Object.assign(WXP, WX_TYPES[t]); WXP.light = WX_TYPES[t].light || 0; }, newDay, finishJob, closeModal, genOffer, PROP };
}
</script>
</body>
</html>
