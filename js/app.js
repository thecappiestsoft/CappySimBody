/* CappySimBody – stan, przebieg i ekran ciała (dzień, piaskownica, diagnoza, zadania). © 2026 CappySoft.pl, licencja MIT */
(function () {
'use strict';
const KS = window.CappyCore, K = KS.kit, KB = window.KapiBody, M = KB.model, { h, btn, L, $, num, toast } = K, ic = KB.icon, RULE = {}; M.rules.forEach(r => { RULE[r.id] = r; });
const store = KB.store = K.store('kapisimbody', { lang: (navigator.language || 'pl').startsWith('pl') ? 'pl' : 'en', plan: KB.DAYS[0].plan, loops: Object.keys(KB.LOOPS), speed: 5, done: {}, cases: {}, own: [], big: false, seenIntro: false, minis: true });
/* zapis mógł powstać w innej wersji: bierzemy tylko to, co rozumiemy */
const cleanPlan = KB.cleanPlan = p => (Array.isArray(p) ? p : []).filter(e => e && Object.prototype.hasOwnProperty.call(M.events, e.id) && Number.isFinite(+e.t)).slice(0, 60).map(e => ({ t: KS.clamp(Math.round(+e.t), KB.T0, KB.T1 - 5), id: e.id }));
const cleanLoops = KB.cleanLoops = l => { const o = Object.keys(KB.LOOPS).filter(k => (l || []).includes(k)); return o.length ? o : Object.keys(KB.LOOPS); };
store.plan = cleanPlan(store.plan); store.loops = cleanLoops(store.loops); store.own = store.own.map((r, i) => KS.cleanRule(M, r, i)).filter(Boolean).map(r => r.own); K.lang = store.lang === 'en' ? 'en' : 'pl';

const SPEEDS = [[0.1 / 60, '0,1 s|0.1 s', 'Widać lot impulsu nerwowego|You can see a nerve impulse travel'], [1 / 60, '1 s', 'Czas rzeczywisty|Real time'], [1, '1 min', ''], [5, '5 min', ''], [20, '20 min', ''], [60, '1 godz.|1 h', '']];
const S = KB.S = { view: 'day', mode: 'day', plan: store.plan, loops: store.loops, faults: [], extra: [], drop: [], playing: false, cross: null, organ: null, sel: null, tested: {}, insert: null };
const all = () => S.mode !== 'case' || S.solved;
const rulesNow = () => M.rules.filter(r => !S.drop.includes(r.id)).concat(S.extra);
const save = () => { if (S.mode === 'day') { store.plan = S.plan; store.loops = S.loops; } store.save(); };

/* ---------- przebieg ---------- */
const KEYS = Object.keys(M.q).filter(k => !M.q[k].hidden).concat(Object.keys(M.signals)); let hist, ref, acc = 0;
const newHist = () => { const o = { t: [] }; KEYS.forEach(k => { o[k] = []; }); return o; };
const sample = (H, sim) => { H.t.push(sim.t); KEYS.forEach(k => H[k].push(sim.v[k])); };
const make = f => { const s = new KS.Sim(M, { t0: KB.T0, loops: S.loops, faults: f ? S.faults : [], extra: S.extra.map(r => Object.assign({}, r)), drop: S.drop }); if (S.mode !== 'sand') s.schedule(S.plan); return s; };
/* pokój klasowy: przebieg chorej kapibary przychodzi gotowy od prowadzącego (S.ext.tr), a zdarzenia i otoczenie liczymy na zdrowej, bo są te same */
const extSim = tr => { const s = make(false), n = tr.t.length, dt = (tr.t[n - 1] - tr.t[0]) / (n - 1), v = {}, sync = () => { Object.assign(v, s.v); const q = KS.clamp((s.t - tr.t[0]) / dt, 0, n - 1), i = Math.min(n - 2, Math.floor(q)); tr.keys.forEach(k => { v[k] = tr[k][i] + (tr[k][i + 1] - tr[k][i]) * (q - i); }); }; sync(); return { v, act: {}, last: {}, log: [], base: s.base, get t() { return s.t; }, get active() { return s.active; }, get done() { return s.done.filter(e => e.id !== 'wc'); }, step(d) { s.step(d); sync(); } }; };
const askExt = T => { const e = S.ext, id = ++e.seq, p = S.plan.map(x => ({ t: x.t, id: x.id })); S.playing = false; e.want = false; e.wait = true; transport(); toast('Pobieram wynik próby…|Fetching the trial result…'); e.ask(p).then(tr => { if (S.ext !== e || id !== e.seq) return; e.wait = false; e.tr = tr; e.ok = p; KB.rebuild(T); if (e.want) KB.play(true); }, er => { if (S.ext !== e || id !== e.seq) return; e.wait = false; S.plan = e.ok.map(x => Object.assign({}, x)); S.sel = null; KB.rebuild(T); buildLine(); transport(); toast(String(er.message || er)); }); };
const endT = () => S.mode === 'sand' ? Infinity : KB.T1;
/* odtwarza przebieg od rana do chwili T; plan można więc zmieniać także wstecz */
KB.rebuild = T => {
  T = Math.min(T == null ? KB.T0 : T, KB.T1); S.sim = S.ext ? extSim(S.ext.tr) : make(true); hist = newHist(); sample(hist, S.sim); let next = KB.T0 + 1; while (S.sim.t < T - 1e-6) { S.sim.step(Math.min(0.25, T - S.sim.t)); if (S.sim.t >= next) { sample(hist, S.sim); next = S.sim.t + 1; } } sample(hist, S.sim);
  ref = null; if (S.mode === 'case' || S.showRef) { const r = make(false); ref = newHist(); sample(ref, r); for (let t = KB.T0; t < KB.T1; t += 2) { r.runTo(t + 2); sample(ref, r); } } mapRules(); S.dirty = true;
};
let rulesOf = {}; const mapRules = () => { rulesOf = {}; Object.keys(M.parts).forEach(p => { rulesOf[p] = rulesNow().filter(r => r.part === p); }); };
const advance = min => { let left = Math.min(min, endT() - S.sim.t); const every = store.speed < 0.5 ? 0 : 0.5; while (left > 1e-9) { const d = Math.min(0.25, left); S.sim.step(d); left -= d; acc += d; if (acc >= every) { sample(hist, S.sim); acc = 0; } } if (hist.t.length > 24000) { KEYS.concat('t').forEach(k => hist[k].splice(0, 8000)); } S.dirty = true; if (S.sim.t >= endT() - 1e-6) { S.playing = false; transport(); if (window.announce) announce(L('Koniec dnia. |End of the day. ') + stan()); if (KB.onEnd) KB.onEnd(); } };
let last = 0; const frame = now => { const wall = Math.min(0.1, (now - last) / 1000 || 0); last = now; if (S.map && !$('lab').hidden && S.sim) { if (S.playing) advance(wall * store.speed); if (S.playing || S.dirty) paint(wall); } requestAnimationFrame(frame); };
KB.play = p => { if (S.ext && S.ext.wait) { S.ext.want = p; return; } if (p && S.sim.t >= endT() - 1e-6) KB.rebuild(KB.T0); S.playing = p; S.dirty = true; transport(); if (!p && window.announce) announce(KB.fmtT(Math.floor(S.sim.t)) + ': ' + stan()); };

/* ---------- mapa, tablica, objawy ---------- */
const badge = KB.badge = l => { const x = KB.LOOPS[[].concat(l)[0]]; return h('span', { class: 'bdg', style: '--c:' + (x ? x.color : '#495057') }, x ? x.l : '•'); };
const seen = k => all() || !!S.tested[k];
/* stan kapibary jednym zdaniem, dla czytnika ekranu */
const stan = () => { const v = S.sim.v, sy = symptoms(v).map(L), q = KB.shown(S.loops).filter(k => M.q[k].norm).map(k => { const n = M.q[k].norm, x = v[k]; return x < n[0] - 0.05 ? L(M.q[k].name) + L(': za mało|: too low') : x > n[1] + 0.05 ? L(M.q[k].name) + L(': za dużo|: too high') : ''; }).filter(Boolean); return sy.concat(q.length ? q : [L('wszystko w normie|everything is in range')]).join(', '); };
const VISIBLE = { sweat: 1, shiver: 1, wide: 1, narrow: 1 };
const symptoms = v => { const o = []; if (v.thirst > 0.25) o.push('pragnienie|thirst'); if (v.hunger > 0.25) o.push('głód|hunger'); if (v.sweat > 0.12) o.push('mokra skóra|wet skin'); if (v.shiver > 0.12) o.push('dreszcze|shivering'); if (v.wide > 0.3) o.push('zaczerwieniona skóra|flushed skin'); if (v.narrow > 0.3) o.push('blada skóra|pale skin'); if (v.breath > 68) o.push('szybki oddech|fast breathing'); if (v.pulse > 70) o.push('szybkie serce|fast heart'); return o; };
const paint = wall => {
  S.dirty = false; const sim = S.sim, v = sim.v; S.map.paint({ sim, wall, speed: store.speed, playing: S.playing, seen, hide: !all(), loops: S.loops, rulesOf });
  $('clock').textContent = store.speed < 0.5 ? KB.fmtT(Math.floor(sim.t)) + ':' + num(sim.t % 1 * 60, 1).padStart(4, '0') : KB.fmtT(Math.floor(sim.t));
  const sy = symptoms(v).map(L).join('|'); if (S.sy !== sy) { S.sy = sy; $('symp').replaceChildren(...(sy ? sy.split('|').map(x => h('span', { class: 'tag' }, x)) : [h('span', { class: 'dim' }, 'Kapibara czuje się zwyczajnie.|The capybara feels ordinary.')])); }
  const ev = sim.active.map(x => x.id).join(); if (S.ev !== ev) { S.ev = ev; $('now').replaceChildren(...sim.active.map(x => h('span', { class: 'pill' }, ic(M.events[x.id].icon), M.events[x.id].name))); }
  if ($('board')) { const lg = all() ? sim.log.filter(x => sim.t - x.t < 240).slice(-5).reverse() : [], key = lg.map(x => x.id + Math.round(x.t)).join(); if (S.lg !== key || !lg.length) { S.lg = key; $('board').replaceChildren(...(lg.length ? lg.map(x => { const r = rulesNow().find(q => q.id === x.id); return r ? h('li', null, h('time', null, KB.fmtT(Math.floor(x.t))), badge(r.loop), h('span', null, r.name)) : ''; }) : [h('li', { class: 'dim' }, 'Wciśnij start. Tu pojawią się reguły, które właśnie zadziałały.|Press play. Rules that have just acted will appear here.')])); } }
  const cur = $('cursor'); if (cur) cur.style.left = (sim.t - KB.T0) / (KB.T1 - KB.T0) * 100 + '%'; paintCharts(); paintLens();
};
/* ---------- wykresy ---------- */
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim(); let charts = [];
const sigs = () => Object.keys(M.signals).filter(k => [].concat(M.signals[k].loop).some(l => S.loops.includes(l)));
const buildCharts = () => {
  const box = $('charts'); charts = []; const list = KB.shown(S.loops).map(k => ({ k: [k], q: M.q[k], loop: [].concat(M.q[k].loop).find(l => S.loops.includes(l)) }));
  Object.keys(KB.LOOPS).filter(l => S.loops.includes(l)).forEach(l => { const ks = sigs().filter(k => [].concat(M.signals[k].loop)[0] === l); ['hormone', 'nerve'].forEach(kind => { const x = ks.filter(k => M.signals[k].kind === kind); if (x.length) list.push({ k: x, sig: true, loop: l, kind }); }); });
  if (S.keys) list.sort((a, b) => S.keys.some(k => b.k.includes(k)) - S.keys.some(k => a.k.includes(k)));
  box.replaceChildren(...list.map(c => {
    const cv = h('canvas', { role: 'img', 'aria-label': c.sig ? 'Wykres sygnałów|Signal chart' : L('Wykres: |Chart: ') + L(c.q.name) }), val = h('b', { class: 'val' }), st = h('span', { class: 'state' }); cv.addEventListener('pointermove', e => { S.cross = cv._inv(e.offsetX); S.dirty = true; }); cv.addEventListener('pointerleave', () => { S.cross = null; S.dirty = true; });
    const leg = c.sig ? h('div', { class: 'leg' }, c.k.map(k => { const open = seen(k); return open ? h('span', { title: M.signals[k].info }, h('i', { style: `background:${sigColor(c, k)}` }), M.signals[k].name) : h('button', { type: 'button', class: 'mini', onclick: () => { S.tested[k] = 1; S.cost = (S.cost || 0) + 1; buildCharts(); S.dirty = true; if (KB.caseCost) KB.caseCost(); } }, L('Zbadaj: |Test: ') + L(M.signals[k].name)); })) : null;
    charts.push(Object.assign(c, { cv, val, st })); return h('section', { class: 'chart' }, h('h3', null, badge(c.loop), h('span', { class: 'nm' }, c.sig ? (c.kind === 'hormone' ? 'Hormony|Hormones' : 'Sygnały nerwowe|Nerve signals') : c.q.name), val, st), cv, leg, h('small', { class: 'dim' }, 'model uproszczony, skala umowna|simplified model, arbitrary scale'));
  })); S.dirty = true;
};
const SC = ['#d9480f', '#1864ab', '#2b8a3e', '#862e9c']; const sigColor = (c, k) => SC[c.k.indexOf(k) % 4];
const range = () => { const t = S.sim.t; if (store.speed < 0.5) { const w = store.speed < 0.01 ? 0.2 : 2; return [t - w * 0.85, t + w * 0.15]; } if (S.mode === 'sand') return t - KB.T0 < 240 ? [KB.T0, KB.T0 + 240] : [t - 240, t]; return S.zoom ? [Math.max(KB.T0, Math.min(t - 90, KB.T1 - 120)), Math.max(KB.T0 + 120, Math.min(t + 30, KB.T1))] : [KB.T0, KB.T1]; };
const paintCharts = () => {
  const [t0, t1] = range(), sim = S.sim, col = { ink: css('--dim'), grid: css('--line'), bandColor: css('--band') }, big = store.big, ft = store.speed < 0.5 ? t => KB.fmtT(Math.floor(t + 1e-6)).slice(3) + ':' + num((t + 1e-6) % 1 * 60, store.speed < 0.01 ? 1 : 0).padStart(store.speed < 0.01 ? 4 : 2, '0') : KB.fmtT;
  const marks = sim.done.filter(e => e.end >= t0 && e.t <= t1).map(e => ({ t: e.t, end: Math.min(e.end, sim.t), color: e.id === 'wc' ? '#1971c2' : '#868e96' }));
  for (const c of charts) {
    const r = c.cv.getBoundingClientRect(); if (r.bottom < -50 || r.top > innerHeight + 50) continue; const at = S.cross, series = [];
    if (c.sig) c.k.forEach(k => { if (seen(k)) { if (ref && S.mode === 'case') series.push({ t: ref.t, y: ref[k], color: css('--ref'), w: 1.5, dash: [4, 3] }); series.push({ t: hist.t, y: hist[k], color: sigColor(c, k), w: big ? 4 : 2.4 }); } });
    else { if (ref) series.push({ t: ref.t, y: ref[c.k[0]], color: css('--ref'), w: 2, dash: [4, 3] }); series.push({ t: hist.t, y: hist[c.k[0]], color: KB.LOOPS[c.loop].color, w: big ? 4.5 : 2.6 }); }
    K.chart(c.cv, Object.assign({ t0, t1, y0: 0, y1: c.sig ? 1.15 : 100, band: c.sig ? null : c.q.norm, series, marks, now: at == null ? null : sim.t, cross: at, fmtT: ft, steps: store.speed < 0.5 ? [1 / 600, 1 / 300, 1 / 120, 1 / 60, 1 / 30, 1 / 12, 1 / 6, 0.5, 1] : null, gap: big ? 90 : 62, font: `${big ? 15 : 11}px ${css('--mono')}` }, col));
    if (!c.sig) { let x = sim.v[c.k[0]]; if (at != null) { const y = K.at({ t: hist.t, y: hist[c.k[0]] }, at); if (y != null) x = y; } c.val.textContent = num(x); if (!S.playing) { const y = hist[c.k[0]], a = L(`Wykres: |Chart: `) + L(c.q.name) + ', ' + L(`od ${KB.fmtT(Math.floor(hist.t[0]))} do ${KB.fmtT(Math.floor(sim.t))}: teraz ${num(sim.v[c.k[0]])}, najmniej ${num(Math.min(...y))}, najwięcej ${num(Math.max(...y))}|from ${KB.fmtT(Math.floor(hist.t[0]))} to ${KB.fmtT(Math.floor(sim.t))}: now ${num(sim.v[c.k[0]])}, lowest ${num(Math.min(...y))}, highest ${num(Math.max(...y))}`); if (c._a !== a) { c._a = a; c.cv.setAttribute('aria-label', a); } } const n = c.q.norm, w = !n ? '' : x < n[0] - 0.05 ? 'za mało|too low' : x > n[1] + 0.05 ? 'za dużo|too high' : 'w normie|normal'; if (c._w !== w + K.lang) { c._w = w + K.lang; c.st.textContent = L(w); c.st.className = 'state' + (w[0] === 'z' ? ' off' : ''); } }
  }
};
/* ---------- pod lupą ---------- */
const lens = KB.lens = id => { S.organ = S.organ === id ? null : id; S.map.select(S.organ); buildLens(); };
const buildLens = () => {
  const box = $('lens'); if (!box) return; if (!S.organ) { box.replaceChildren(h('p', { class: 'dim' }, 'Kliknij narząd na mapie, żeby zobaczyć jego reguły.|Click an organ on the map to see its rules.')); return; } const p = M.parts[S.organ];
  box.replaceChildren(h('h2', null, h('span', { class: 'orb' }, ic(S.organ)), p.name, btn('Zamknij|Close', () => lens(S.organ), { class: 'mini r' })), h('p', null, p.info), h('ul', { class: 'rules' }, rulesOf[S.organ].map(r => h('li', { 'data-r': r.id, class: r.loop && ![].concat(r.loop).some(l => S.loops.includes(l)) ? 'offl' : '' }, badge(r.loop), h('div', null, h('b', null, r.name), h('p', { class: 'dim' }, r.why || 'Reguła dopisana w edytorze.|A rule added in the editor.'), all() && !r.always ? h('div', { class: 'meter' }, h('i')) : null, h('small', { class: 'dim lst' }))))));
  S.dirty = true;
};
const paintLens = () => { const box = $('lens'); if (!box || !S.organ || !all()) return; const s = S.sim; box.querySelectorAll('[data-r]').forEach(li => { const id = li.dataset.r, i = li.querySelector('.meter i'); if (i) i.style.width = Math.min(100, (s.act[id] || 0) * 100) + '%'; const t = s.last[id], x = i ? (s.act[id] > 0.02 ? 'działa teraz|acting now' : t == null ? 'jeszcze nie zadziałała|has not acted yet' : '') : ''; li.querySelector('.lst').textContent = x ? L(x) : i ? L('ostatnio o |last at ') + KB.fmtT(Math.floor(t)) : L('działa stale|always at work'); }); };

/* ---------- oś dnia ---------- */
const X = t => (t - KB.T0) / (KB.T1 - KB.T0) * 100;
const replan = keep => { S.plan.sort((a, b) => a.t - b.t); save(); const t = keep === false ? KB.T0 : S.sim.t; if (S.ext) askExt(t); else KB.rebuild(t); buildLine(); if (KB.onPlan) KB.onPlan(); };
const locked = e => S.lock && S.lock.includes(e);
const buildLine = () => {
  const box = $('line'); if (!box) return; const lanes = [], evs = S.plan.slice().sort((a, b) => a.t - b.t), wide = box.clientWidth || 800, minw = 34 / wide * (KB.T1 - KB.T0);
  const tiles = evs.map(e => { const d = M.events[e.id], len = Math.max(d.dur, minw); let l = lanes.findIndex(x => x <= e.t); if (l < 0) { l = lanes.length; lanes.push(0); } lanes[l] = e.t + len; const lk = locked(e);
    const el = h('button', { type: 'button', class: 'ev' + (S.sel === e ? ' sel' : '') + (lk ? ' lk' : ''), style: `left:${X(e.t)}%;width:${len / (KB.T1 - KB.T0) * 100}%;top:${l * 38}px`, title: `${KB.fmtT(e.t)} ${L(d.name)}`, 'aria-label': `${KB.fmtT(e.t)} ${L(d.name)}`, 'aria-pressed': S.sel === e ? 'true' : 'false' }, ic(d.icon));
    let sx = null, st = 0, moved = false; el.addEventListener('pointerdown', ev => { if (lk) return; sx = ev.clientX; st = e.t; moved = false; el.setPointerCapture(ev.pointerId); });
    el.addEventListener('pointermove', ev => { if (sx == null) return; const dx = ev.clientX - sx; if (Math.abs(dx) > 4) moved = true; if (moved) { e.t = KS.clamp(Math.round((st + dx / box.clientWidth * (KB.T1 - KB.T0)) / 5) * 5, KB.T0, KB.T1 - 5); el.style.left = X(e.t) + '%'; $('seltime') && ($('seltime').textContent = KB.fmtT(e.t)); } });
    el.addEventListener('pointerup', () => { if (sx == null) return; sx = null; S.sel = e; if (moved) replan(); else { buildLine(); } }); el.addEventListener('pointercancel', () => { sx = null; });
    el.addEventListener('click', () => { if (S.sel !== e) { S.sel = e; buildLine(); const x = $('line').querySelector('.sel'); if (x) x.focus(); } }); el.addEventListener('keydown', ev => { if (lk) return; const k = { ArrowLeft: -5, ArrowRight: 5 }[ev.key]; if (k) { ev.preventDefault(); e.t = KS.clamp(e.t + k, KB.T0, KB.T1 - 5); S.sel = e; replan(); $('line').querySelector('.sel').focus(); } else if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); drop(e); } }); return el; });
  box.style.height = Math.max(1, lanes.length) * 38 + 4 + 'px'; box.replaceChildren(...tiles, h('i', { id: 'cursor' })); S.dirty = true;
  const sl = $('sel'); if (sl) { const e = S.sel && S.plan.includes(S.sel) ? S.sel : null; sl.replaceChildren(...(e ? [h('b', null, M.events[e.id].name), h('span', { id: 'seltime', class: 'mono' }, KB.fmtT(e.t)), h('span', { class: 'dim' }, M.events[e.id].info), locked(e) ? h('span', { class: 'dim' }, 'Ten kafelek jest częścią zadania.|This tile is part of the task.') : [btn('−15 min', () => przesun(e, -15), { class: 'mini' }), btn('+15 min', () => przesun(e, 15), { class: 'mini' }), btn('Usuń|Remove', () => drop(e), { class: 'mini' })]].flat() : [h('span', { class: 'dim' }, S.plan.length ? 'Przeciągnij kafelek, żeby zmienić godzinę. Kliknij pustą oś, żeby przeskoczyć w czasie.|Drag a tile to change its time. Click the empty line to jump in time.' : 'Plan jest pusty. Dodaj zdarzenie z listy.|The plan is empty. Add an event from the list.')])); }
};
const przesun = (e, d) => { e.t = KS.clamp(e.t + d, KB.T0, KB.T1 - 5); S.sel = e; replan(); if (window.announce) announce(`${L(M.events[e.id].name)}: ${KB.fmtT(e.t)}`); };
const drop = e => { S.plan.splice(S.plan.indexOf(e), 1); S.sel = null; replan(); };
const add = id => {
  if (S.mode === 'sand') { S.sim.fire(id); S.dirty = true; if (!S.playing) KB.play(true); return; }
  if (S.mode === 'case') { if (S.sim.t > KB.T1 - 60) { toast('Dzień się kończy. Cofnij czas albo zacznij dzień od nowa.|The day is ending. Go back in time or restart the day.'); return; } S.plan.push({ t: Math.ceil(S.sim.t), id }); S.cost = (S.cost || 0) + 1; replan(); if (KB.caseCost) KB.caseCost(); KB.play(true); return; }
  const free = S.plan.filter(e => !locked(e)).length; if (S.limit && free >= S.limit) { toast(L('W tym zadaniu limit kafelków to |In this task the tile limit is ') + S.limit); return; } if (S.plan.length >= 60) return;
  let t = Math.ceil(S.sim.t / 5) * 5; if (t > KB.T1 - 30 || (t === KB.T0 && !S.playing)) { const p = S.plan.filter(e => !locked(e)); t = p.length ? Math.min(KB.T1 - 30, Math.max(...p.map(e => e.t + M.events[e.id].dur)) + 15) : 480; t = Math.ceil(t / 5) * 5; } const e = { t, id }; S.plan.push(e); S.sel = e; replan();
};
const palette = ids => h('div', { class: 'pal', role: 'group', 'aria-label': 'Zdarzenia|Events' }, ids.map(id => h('button', { type: 'button', class: 'tile', title: M.events[id].info, onclick: () => add(id) }, ic(M.events[id].icon), h('span', null, M.events[id].name))));

/* ---------- sterowanie czasem ---------- */
const transport = () => {
  const b = $('play'); if (!b) return; const f = $('fab'); f.replaceChildren(ic(S.playing ? 'pause' : 'play')); f.setAttribute('aria-label', L(S.playing ? 'Pauza|Pause' : 'Start|Play')); b.replaceChildren(ic(S.playing ? 'pause' : 'play'), h('span', null, S.playing ? 'Pauza|Pause' : 'Start|Play')); $('speeds').querySelectorAll('button').forEach((x, i) => x.setAttribute('aria-pressed', SPEEDS[i][0] === store.speed));
};
const deck = () => h('div', { class: 'deck' }, h('button', { type: 'button', id: 'play', class: 'go', onclick: () => KB.play(!S.playing) }), h('output', { id: 'clock', class: 'mono' }), h('button', { type: 'button', class: 'sq', title: 'Od rana|From the morning', 'aria-label': 'Od rana|From the morning', onclick: () => { KB.rebuild(KB.T0); S.playing = false; transport(); } }, ic('back')), S.mode === 'sand' ? null : h('button', { type: 'button', class: 'sq', title: 'Do wieczora|To the evening', 'aria-label': 'Do wieczora|To the evening', onclick: () => { KB.rebuild(KB.T1); S.playing = false; transport(); if (KB.onEnd) KB.onEnd(); } }, ic('end')),
  h('div', { class: 'speeds', id: 'speeds', role: 'group', 'aria-label': 'Ile czasu modelu mija w sekundę|How much model time passes per second' }, h('span', { class: 'dim' }, 'w sekundę mija|one second is'), SPEEDS.map(([v, n, t]) => btn(n, () => { store.speed = v; store.save(); transport(); S.dirty = true; }, { title: t }))));
const loopBar = () => h('div', { class: 'loops', role: 'group', 'aria-label': 'Włączone pętle|Active loops' }, Object.keys(KB.LOOPS).map(l => h('button', { type: 'button', class: 'loop', style: '--c:' + KB.LOOPS[l].color, 'aria-pressed': S.loops.includes(l), title: KB.LOOPS[l].desc, disabled: S.mode === 'task' || !!S.ext, onclick: () => { let n = S.loops.includes(l) ? S.loops.filter(x => x !== l) : S.loops.concat(l); if (!n.length) n = Object.keys(KB.LOOPS); S.loops = Object.keys(KB.LOOPS).filter(x => n.includes(x)); save(); const t = S.sim.t; if (S.mode === 'sand') sandReset(); else KB.rebuild(t); KB.lab(); } }, h('span', { class: 'bdg' }, KB.LOOPS[l].l), KB.LOOPS[l].name)));
const sandReset = () => { KB.rebuild(KB.T0); };

const csv = () => { const ks = KB.shown(S.loops).concat(sigs().filter(seen)), rows = [[L('czas|time')].concat(ks.map(k => L((M.q[k] || M.signals[k]).name) + L(' (umownie)| (arbitrary)')))]; let lt = -9; hist.t.forEach((t, i) => { if (t - lt < (store.speed < 0.5 ? 0 : 0.99)) return; lt = t; rows.push([KB.fmtT(Math.floor(t)) + (store.speed < 0.5 ? ':' + (t % 1 * 60).toFixed(2) : '')].concat(ks.map(k => +hist[k][i].toFixed(3)))); }); K.download('kapisimbody.csv', K.csv(rows)); };
const SLIDE = { q: ['glucose', 'temp', 'water', 'co2', 'store'], i: ['ambient', 'effort', 'stressor', 'fever'] };
const sliders = () => h('div', { class: 'sliders' }, h('h3', { 'aria-level': 2 }, 'Otoczenie i zachowanie|Surroundings and behaviour'), SLIDE.i.map(k => { const sc = M.inputs[k].scale || 1, i = h('input', { type: 'range', min: 0, max: 100, value: S.sim.base[k] / sc * 100, oninput: e => { S.sim.set(k, e.target.value / 100 * sc); if (!S.playing) KB.play(true); } }); return h('label', null, M.inputs[k].name, i); }), h('h3', null, 'Ustaw wielkość|Set a quantity'), SLIDE.q.filter(k => KB.shown(S.loops).includes(k)).map(k => h('label', null, M.q[k].name, h('input', { type: 'range', min: 0, max: 100, value: S.sim.v[k], oninput: e => { S.sim.put(k, +e.target.value); if (!S.playing) KB.play(true); } }))));

/* ---------- ekran ciała ---------- */
KB.lab = () => {
  $('lab').hidden = false; $('page').hidden = true; const m = S.mode; if (!S.sim) KB.rebuild(KB.T0); mapRules(); S.sy = S.ev = S.lg = null;
  const ids = S.palette || Object.keys(M.events);
  $('lab').replaceChildren(
    h('div', { class: 'left' }, S.head ? S.head() : null, h('div', { class: 'panel mapbox' }, h('div', { class: 'maptop' }, loopBar(), h('div', { id: 'now', class: 'nowb' })), h('div', { id: 'map' }), h('div', { id: 'symp', class: 'symp', 'aria-live': 'off' })), h('div', { class: 'panel' }, deck(), m === 'sand' ? sliders() : h('div', { class: 'day' }, h('div', { class: 'hours', onclick: e => { const r = e.currentTarget.getBoundingClientRect(); KB.rebuild(KB.T0 + (e.clientX - r.left) / r.width * (KB.T1 - KB.T0)); } }, Array.from({ length: 9 }, (_, i) => h('span', { style: `left:${i * 12.5}%` }, String(6 + i * 2)))), h('input', { id: 'czas', class: 'a11y-czas', type: 'range', min: KB.T0, max: KB.T1, step: 15, value: S.sim.t, 'aria-label': 'Godzina na osi dnia|Time on the day line', 'aria-valuetext': KB.fmtT(Math.floor(S.sim.t)), onfocus: e => { e.target.value = S.sim.t; }, oninput: e => { const t = +e.target.value; S.playing = false; KB.rebuild(t); transport(); e.target.setAttribute('aria-valuetext', KB.fmtT(t) + ', ' + stan()); } }), h('div', { id: 'line', class: 'line', onclick: e => { if (e.target.id !== 'line') return; const r = e.currentTarget.getBoundingClientRect(); S.sel = null; KB.rebuild(KB.T0 + (e.clientX - r.left) / r.width * (KB.T1 - KB.T0)); buildLine(); } }), h('div', { id: 'sel', class: 'selrow' })), h('h3', null, m === 'sand' ? 'Uruchom zdarzenie|Start an event' : m === 'case' ? 'Nowa próba (od tej chwili)|New trial (from this moment)' : 'Dodaj do planu|Add to the plan'), palette(ids), m === 'day' ? dayTools() : null)),
    h('div', { class: 'right' }, all() ? h('div', { class: 'panel board' }, h('h2', null, 'Ostatnio zadziałało|Just acted'), h('ol', { id: 'board' })) : null, h('div', { class: 'panel', id: 'lens' }), h('div', { class: 'ctools' }, S.mode !== 'sand' ? h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: S.zoom, onchange: e => { S.zoom = e.target.checked; S.dirty = true; } }), 'Zbliżenie na 2 godziny|Zoom to 2 hours') : null, h('span', { class: 'dim' }, h('i', { class: 'bandkey' }), 'pole normy|normal range', ref ? [h('i', { class: 'refkey' }), 'zdrowa kapibara|healthy capybara'] : null), btn('Pobierz CSV|Download CSV', csv, { class: 'mini' })), h('div', { id: 'charts', class: 'charts' })));
  S.map = new KB.Map($('map'), lens); S.map.select(S.organ); buildCharts(); buildLens(); buildLine(); transport(); S.dirty = true; paint(0); stick(); if (window.ResizeObserver) { if (S.ro) S.ro.disconnect(); S.ro = new ResizeObserver(stick); S.ro.observe($('lab').querySelector('.left')); }
};
/* lewa kolumna zostaje na ekranie, gdy przewija się długą listę wykresów */
const stick = () => { const e = $('lab').querySelector('.left'); if (e) e.style.top = Math.min(14, innerHeight - e.offsetHeight - 14) + 'px'; };
const dayTools = () => h('div', { class: 'row' }, h('label', null, h('span', { class: 'vh' }, 'Gotowe dni|Ready-made days'), h('select', { onchange: e => { const d = KB.DAYS.find(x => x.id === e.target.value); e.target.value = ''; if (d) { S.plan = d.plan.map(x => Object.assign({}, x)); S.sel = null; S.playing = false; replan(false); transport(); toast(d.note); } } }, h('option', { value: '' }, 'Gotowe dni…|Ready-made days…'), KB.DAYS.map(d => h('option', { value: d.id }, d.name)))), btn('Wyczyść plan|Clear the plan', () => { const old = S.plan; S.plan = []; S.sel = null; replan(false); undo(() => { S.plan = old; replan(false); }); }), btn('Kopiuj link do dnia|Copy link to this day', async () => { toast(await K.copy(KB.link({ m: 'd', p: S.plan, l: S.loops, r: S.extra.map(r => r.own) })) ? 'Link skopiowany. Zawiera plan, pętle i dopisane reguły.|Link copied. It holds the plan, loops and added rules.' : 'Nie udało się skopiować linku.|Could not copy the link.'); }), S.extra.length ? h('span', { class: 'tag' }, L('dopisane reguły: |added rules: ') + S.extra.length) : null);
const undo = f => { const t = $('toast'); t.replaceChildren(L('Plan wyczyszczony. |Plan cleared. '), btn('Cofnij|Undo', () => { f(); t.classList.remove('on'); })); t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 20000); };
KB.link = o => location.href.split('#')[0] + '#k=' + K.pack(Object.assign({ v: 1 }, o));

/* przygotowuje ekran ciała dla danego trybu */
KB.open = (mode, o) => { S.playing = false; Object.assign(S, { mode, faults: [], extra: [], drop: [], palette: null, limit: 0, lock: null, head: null, keys: null, tested: {}, cost: 0, solved: false, sel: null, organ: null, zoom: false, showRef: false, plan: [], loops: Object.keys(KB.LOOPS), sim: null, ext: null }, o); KB.onEnd = KB.onPlan = KB.caseCost = null; KB.rebuild(KB.T0); };
const ownFrom = l => (Array.isArray(l) ? l : []).slice(0, 12).map((r, i) => KS.cleanRule(M, r, i)).filter(Boolean).map(r => Object.assign(r, { name: KB.ruleText(r.own) })), own = KB.own = () => ownFrom(store.own);
KB.ruleText = o => { const N = k => (M.q[k] || M.signals[k] || M.inputs[k]).name.split('|'), lv = o.k > 0.7 ? ['mocno', 'strongly'] : o.k > 0.35 ? ['średnio', 'moderately'] : ['słabo', 'weakly'], pt = M.parts[o.part].name.split('|'), sc = M.q[o.q] ? M.q[o.q].scale || 100 : M.inputs[o.q] ? M.inputs[o.q].scale || 1 : 1, v = Math.round(o.v / sc * 100), s = !!M.signals[o.to]; return `Gdy ${N(o.q)[0]} ${o.op === '>' ? 'powyżej' : 'poniżej'} ${v}, ${pt[0]}: ${s ? 'sygnał' : o.sign < 0 ? 'zmniejsza' : 'zwiększa'} ${N(o.to)[0]} (${lv[0]})|When ${N(o.q)[1]} ${o.op === '>' ? 'above' : 'below'} ${v}, ${pt[1]}: ${s ? 'signal' : o.sign < 0 ? 'lowers' : 'raises'} ${N(o.to)[1]} (${lv[1]})`; };

/* ---------- nawigacja ---------- */
const NAV = [['day', 'Dzień|Day'], ['sand', 'Piaskownica|Sandbox'], ['cases', 'Diagnoza|Diagnosis'], ['tasks', 'Zadania|Tasks'], ['rules', 'Reguły|Rules'], ['lizard', 'Jaszczurka|Lizard'], ['teacher', 'Dla nauczyciela|For teachers']];
KB.go = (v, arg) => {
  S.view = v; S.playing = false; if (v === 'day') { KB.open('day', Object.assign({ plan: store.plan, loops: store.loops, extra: own() }, arg)); KB.lab(); intro(); } else if (v === 'sand') { KB.open('sand', { loops: store.loops, extra: own() }); KB.lab(); } else if (v === 'lab') { KB.lab(); } else { $('lab').hidden = true; $('page').hidden = false; S.map = null; KB.pages[v](arg); }
  chrome(); scrollTo(0, 0); fab(); const cur = $('nav').querySelector('[aria-current]'); if (cur && $('nav').scrollWidth > $('nav').clientWidth) $('nav').scrollLeft = cur.offsetLeft - 40;
};
const chrome = KB.chrome = () => {
  document.documentElement.lang = K.lang; document.body.classList.toggle('big', store.big); document.title = L('CappySimBody – organizm kapibary jako układ reguł|CappySimBody – a capybara body as a system of rules');
  const cur = S.view === 'lab' ? (S.mode === 'case' ? 'cases' : 'tasks') : S.view; $('nav').replaceChildren(...NAV.map(([v, n]) => btn(n, () => { if (location.hash) history.replaceState(null, '', location.pathname + location.search); KB.go(v); }, { 'aria-current': cur === v ? 'page' : null })));
  $('tools').replaceChildren(h('button', { type: 'button', class: 'sq', title: 'Widok na rzutnik|Projector view', 'aria-label': 'Widok na rzutnik|Projector view', 'aria-pressed': store.big, onclick: () => { store.big = !store.big; store.save(); chrome(); S.dirty = true; } }, ic('big')), btn(K.lang === 'pl' ? 'EN' : 'PL', () => { store.lang = K.lang = K.lang === 'pl' ? 'en' : 'pl'; store.save(); relang(); }, { class: 'sq', 'aria-label': K.lang === 'pl' ? 'EN, English version' : 'PL, wersja polska', lang: K.lang === 'pl' ? 'en' : 'pl' }));
  $('note').textContent = L('Model uproszczony. Liczby są umowne i nie służą do oceny zdrowia.|A simplified model. The numbers are arbitrary and must not be used to judge health.');
};
const relang = () => { if (KB.klasa) KB.klasa.relang(); if (!$('lab').hidden) { if (S.mode !== 'case') S.extra.forEach(r => { r.name = KB.ruleText(r.own); }); KB.lab(); } else KB.pages[S.view](S.arg); chrome(); };
const intro = () => { if (store.seenIntro) return; const box = h('div', { class: 'panel intro' }, h('h2', null, 'Dzień z życia organizmu|A day in the life of a body'), h('p', null, 'Mapa pokazuje kapibarę jak plan linii metra: kółka to narządy, kolorowe kropki to hormony we krwi, a przerywane linie to nerwy. Wciśnij start i patrz, które wielkości wychodzą poza szare pole normy i jak wracają.|The map shows the capybara like a metro plan: circles are organs, coloured dots are hormones in the blood and dashed lines are nerves. Press play and watch which quantities leave the grey normal range and how they return.'), h('div', { class: 'row' }, btn('Uruchom dzień|Run the day', () => { done(); KB.play(true); }, { class: 'go' }), btn('Zacznij od jednej pętli|Start with one loop', () => { done(); S.loops = ['sugar']; S.plan = KB.DAYS[1].plan.map(x => Object.assign({}, x)); replan(false); KB.lab(); KB.play(true); }))), done = () => { store.seenIntro = true; store.save(); box.remove(); }; $('lab').querySelector('.left').prepend(box); };

/* na telefonie start i pauza są pod ręką także przy wykresach */
const fab = () => { const d = document.querySelector('.deck'), r = d && d.getBoundingClientRect(); $('fab').hidden = $('lab').hidden || !r || (r.bottom > 0 && r.top < innerHeight); };
KB.route = () => {
  if (KB.klasa && KB.klasa.route()) return;
  const m = /^#k=(.+)$/.exec(location.hash); if (!m) return KB.go('day'); const o = K.unpack(m[1]); if (!o) { toast('Ten link jest uszkodzony. Otwieram zwykły dzień.|This link is damaged. Opening an ordinary day.'); return KB.go('day'); }
  if (o.m === 'c') return KB.pages.linkCase(o); if (o.m === 't' && KB.TASKS.some(t => t.id === o.id)) return KB.pages.openTask(KB.TASKS.find(t => t.id === o.id));
  KB.go('day', { plan: cleanPlan(o.p), loops: cleanLoops(o.l), extra: ownFrom(o.r) }); toast('Wczytano dzień z linku.|The day from the link is loaded.');
};
KB.start = () => {
  addEventListener('hashchange', KB.route); addEventListener('resize', () => { S.dirty = true; if (!$('lab').hidden) { buildLine(); stick(); } }); addEventListener('scroll', () => { S.dirty = true; fab(); }, { passive: true }); $('fab').addEventListener('click', () => KB.play(!S.playing));
  addEventListener('keydown', e => { if (e.target.closest('input,select,textarea,button,a,[role=button]') || $('lab').hidden) return; if (e.key === ' ') { e.preventDefault(); KB.play(!S.playing); } });
  KB.route(); if (KB.klasa) KB.klasa.start(); requestAnimationFrame(frame);
};
Object.assign(KB, { RULE, buildLine, replan, rulesNow, hist: () => hist });
})();
