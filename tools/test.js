#!/usr/bin/env node
/* Testy zachowania modelu, zadań i przypadków. Użycie: node tools/test.js – wszystko (części równolegle), albo node tools/test.js model|usterki|tresc */
const fs = require('fs'), path = require('path'), as = require('assert'), ROOT = path.join(__dirname, '..'), CORE = path.join(ROOT, '..', 'CappySimCore', 'js'), dev = fs.existsSync(CORE);
const KS = require(dev ? path.join(CORE, 'engine.js') : '../js/core/engine.js'); const KB = require('../js/model.js'); require('../js/content.js');
const PART = process.argv[2];
if (!PART) { const { spawn } = require('child_process'); Promise.all(['model', 'usterki', 'tresc'].map(p => new Promise(ok => { let out = ''; const c = spawn(process.execPath, [__filename, p]); c.stdout.on('data', d => { out += d; }); c.stderr.on('data', d => { out += d; }); c.on('close', code => { console.log(`[${p}]\n${out}`); ok(code); }); }))).then(r => process.exit(r.some(Boolean) ? 1 : 0)); return; }
let n = 0, bad = 0; const T = (name, f) => { try { f(); n++; console.log('  ok ' + name); } catch (e) { bad++; console.log('  BŁĄD ' + name + '\n     ' + String(e.message).split('\n').join('\n     ')); } };
const M = KB.model, S = (tr, k, a, b) => KS.stats(tr, k, a == null ? 360 : a, b == null ? 1320 : b, M.q[k] && M.q[k].norm);
if (PART === 'model') {
if (dev) T('kopia silnika w js/core jest aktualna', () => ['engine.js', 'kit.js', 'klasa.js'].forEach(f => as.equal(fs.readFileSync(path.join(ROOT, 'js', 'core', f), 'utf8'), fs.readFileSync(path.join(CORE, f), 'utf8'), 'uruchom node tools/bundle.js')));
T('model bez literówek', () => as.deepEqual(KS.lint(M), []));
T('spoczynek jest równowagą', () => { const t = KB.trace({ plan: [], t1: 480 }); for (const k of ['glucose', 'temp', 'pulse', 'co2', 'breath']) as.ok(Math.abs(S(t, k, 360, 480).end - 50) < 1.5, k + ' ' + S(t, k, 360, 480).end); });
T('po każdym zdarzeniu organizm wraca do normy', () => { for (const id in M.events) { const t = KB.trace({ plan: [{ t: 480, id }, { t: 420, id: 'drink' }] }), end = 480 + M.events[id].dur + 100; for (const k of ['glucose', 'temp', 'pulse', 'co2', 'breath']) { const s = S(t, k, end, 1100); as.equal(s.ok, 1, `${id}: ${k} ${s.lo.toFixed(1)}–${s.hi.toFixed(1)}`); } } });
T('cukier po posiłku rośnie, lekko przestrzeliwuje i wraca', () => { const t = KB.trace({ plan: KB.P('8:00=meal') }), s = S(t, 'glucose'); as.ok(s.hi > 62 && s.lo < 49 && s.lo > 42 && Math.abs(s.end - 50) < 2, JSON.stringify(s)); });
T('nerw jest szybszy niż adrenalina, a ta niż kortyzol', () => { const t = KB.trace({ plan: KB.P('9:00=test'), t0: 530, t1: 700, every: 0.05, dt: 0.05 }), at = k => t.t[t[k].findIndex(x => x > 0.3 * Math.max(...t[k]))]; as.ok(at('alarm') < at('adrenaline') && at('adrenaline') < at('cortisol'), [at('alarm'), at('adrenaline'), at('cortisol')].join()); as.ok(at('alarm') - 540 < 0.8); const f = KB.trace({ plan: KB.P('9:00=fright'), t0: 539.9, t1: 540.2, every: 0.001, dt: 0.001 }), i = f.t.findIndex((x, j) => f.alarm[j] > 0.3); as.ok((f.t[i] - 540) * 60 < 1, 'nerw po ' + (f.t[i] - 540) * 60 + ' s'); });
T('pętle wpływają na siebie: stres podnosi cukier, pot zabiera wodę', () => { as.ok(S(KB.trace({ plan: KB.P('9:00=test') }), 'glucose').hi > 57); const a = KB.trace({ plan: KB.P('9:00=run'), t1: 620 }), b = KB.trace({ plan: [], t1: 620 }); as.ok(S(a, 'water').lo < S(b, 'water').lo - 2); });
T('każda pętla działa sama', () => { for (const l in KB.LOOPS) { const t = KB.trace({ loops: [l], plan: KB.DAYS[4].plan }); for (const k in M.q) if (M.q[k].loop && ![].concat(M.q[k].loop).includes(l) && !M.q[k].hidden) as.ok(t[k].every(x => x === M.q[k].v), l + ' rusza ' + k); } });
T('wszystko mieści się w skali, bez NaN', () => { KB.FAULTS.concat([null]).forEach(f => { const t = KB.trace({ plan: KB.DAYS[4].plan, faults: f ? [f] : [] }); t.keys.forEach(k => t[k].forEach(x => as.ok(Number.isFinite(x) && x >= -100 && x <= 100, k))); }); });
}
/* standardowy zestaw prób: każda usterka musi zostawić ślad inny niż zdrowy organizm i niż każda inna usterka */
const BAT = KB.P('7:00=meal 7:01=drink 7:20=drink 7:40=drink 10:00=run 12:00=test 14:00=frost 16:00=heat 18:00=fright 19:00=dive'), KEYS = Object.keys(M.q).filter(k => !M.q[k].hidden).concat(Object.keys(M.signals));
const dist = (a, b) => { let m = 0, w = ''; for (const k of KEYS) { const sc = M.q[k] ? 100 : 1; let s = 0; for (let i = 0; i < a.t.length; i++) s = Math.max(s, Math.abs(a[k][i] - b[k][i]) / sc); if (s > m) { m = s; w = k; } } return [m, w]; };
if (PART === 'usterki') {
const traces = KB.FAULTS.map(f => KB.trace({ plan: BAT, faults: [f], every: 4 })), ok = KB.trace({ plan: BAT, every: 4 });
T(`${KB.FAULTS.length} usterek: każda daje objawy`, () => KB.FAULTS.forEach((f, i) => { const d = dist(traces[i], ok); as.ok(d[0] > 0.1, `${f.rule}/${f.mode}: ${d}`); }));
T('każde dwie usterki da się odróżnić', () => { const er = []; KB.FAULTS.forEach((f, i) => KB.FAULTS.forEach((g, j) => { if (i < j) { const d = dist(traces[i], traces[j]); if (d[0] < 0.1) er.push(`${f.rule}/${f.mode} ~ ${g.rule}/${g.mode}: ${d[0].toFixed(3)} ${d[1]}`); } })); as.equal(er.length, 0, er.join('\n')); });
}
if (PART === 'tresc') {
T('gotowe dni używają istniejących zdarzeń', () => KB.DAYS.forEach(d => d.plan.forEach(e => as.ok(M.events[e.id], d.id + ' ' + e.id))));
KB.TASKS.forEach(t => T(`zadanie ${t.id} (${t.type}) da się rozwiązać`, () => {
  if (t.type === 'plan') {
    const all = p => t.goal.map(c => { const r = KB.check(KB.trace({ loops: t.loops, plan: t.start.concat(p) }), c); return [r.ok, c.text.split('|')[0] + ' = ' + r.x.toFixed(2)]; });
    as.ok(t.sol.length <= t.limit && t.sol.every(e => t.palette.includes(e.id))); const a = all(t.sol); as.ok(a.every(x => x[0]), a.join(' ; ')); as.ok(!all([]).every(x => x[0]), 'zaliczone bez ruchu');
  } else if (t.type === 'predict') { const tr = KB.trace({ loops: t.loops, plan: t.plan, faults: t.faults }); t.proof.forEach(c => { const r = KB.check(tr, c); as.ok(r.ok, `${c.k} ${c.stat} = ${r.x.toFixed(3)}, ma być ${c.op} ${c.v}`); }); as.ok(t.opts[t.ans] && t.keys.every(k => M.q[k] || M.signals[k])); }
  else if (t.type === 'repair') {
    const go = extra => t.goal.map(c => { const r = KB.check(KB.trace({ loops: t.loops, plan: t.plan, drop: t.drop, extra }), c); return [r.ok, c.text.split('|')[0] + ' = ' + r.x.toFixed(2)]; }), a = go([KS.cleanRule(M, t.sol, 0)]); as.ok(a.every(x => x[0]), a.join(' ; ')); as.ok(!go([]).every(x => x[0]), 'zaliczone bez reguły');
  } else as.ok(t.steps.length >= 4 && t.extra.length);
}));
KB.CASES.forEach(c => T(`przypadek ${c.id} (${c.fault.rule}) widać już w opisie dnia`, () => { as.ok(KB.FAULTS.some(f => f.rule === c.fault.rule && f.mode === c.fault.mode)); const o = { loops: c.loops, plan: c.plan, every: 2 }, d = dist(KB.trace(Object.assign({ faults: [c.fault] }, o)), KB.trace(o)); as.ok(d[0] > 0.1, d.join()); }));
T('jaszczurka: temperatura idzie za otoczeniem, a zachowanie pomaga', () => { for (const w in KB.WEATHER) { const a = KB.compare(w, []), b = KB.compare(w, KB.lizardSol[w]), sp = x => Math.max(...x) - Math.min(...x); as.ok(sp(a.liz) > 3 * sp(a.capy), w); as.ok(b.ok >= 0.8 && b.ok > a.ok + 0.2, w + ' ' + b.ok); as.ok(a.el[480] < a.ec[480] / 4); } });
T('każdy napis ma wersję polską i angielską', () => { const miss = []; const walk = (o, p) => { if (typeof o === 'string') { if (/[ąćęłńóśźż]/i.test(o) && !o.includes('|') && !/^(Inaka|ZPE)/.test(o)) miss.push(p + ': ' + o); const s = o.split('|'); if (s.length > 2 || (s.length === 2 && (!s[0].trim() || !s[1].trim() || (/[ąćęłńśźż]/i.test(s[1]) && !/Ignaś|Róża/.test(s[1]))))) miss.push(p + ': ' + o); } else if (o && typeof o === 'object') for (const k in o) walk(o[k], p + '.' + k); }; ['LOOPS', 'model', 'TASKS', 'CASES', 'DAYS', 'LESSONS', 'REVIEW', 'MODES', 'WEATHER'].forEach(k => walk(KB[k], k)); as.equal(miss.length, 0, miss.join('\n')); });
T('sprzężenia ujemne w grafie', () => { const c = KS.cycles(KS.graph(M), 5); const has = (...k) => c.some(x => x.sign < 0 && k.every(y => x.nodes.includes(y))); as.ok(has('glucose', 'insulin') && has('glucose', 'glucagon') && has('temp', 'gap', 'sweat') && has('co2', 'inhale', 'breath') && has('acth', 'cortisol')); });
}
/* pokój klasowy: na telefon idzie przebieg, ale nie usterka ani wskazówka, który to przypadek z listy */
if (PART === 'tresc') {
  require(dev ? path.join(CORE, 'klasa.js') : '../js/core/klasa.js'); let A = null; globalThis.window = globalThis; KS.klasa = a => { A = a; return {}; }; KS.kit = { $: () => null, h: () => null, btn: () => null, L: x => x };
  KB.RULE = {}; M.rules.forEach(r => { KB.RULE[r.id] = r; }); Object.assign(KB, { S: {}, pages: {}, cleanPlan: p => p, cleanLoops: l => l });
  require('../js/klasa.js');
  T('pokój: kopia CappyRoom jest niezmieniona', () => { const f = path.join(ROOT, '..', 'CappyRoom', 'kapi-room.js'); if (fs.existsSync(f)) as.equal(fs.readFileSync(path.join(ROOT, 'js', 'kapi-room.js'), 'utf8'), fs.readFileSync(f, 'utf8')); });
  T('pokój: dane dla telefonów nie zdradzają usterki', () => KB.CASES.forEach(c => { const pub = A.pub(c), s = JSON.stringify(pub); as.ok(!/fault|"mode"|"id":"c\d/.test(s), s.slice(0, 300)); as.ok(!pub.title && !pub.story); as.ok(pub.rules.includes(c.fault.rule) && pub.rules.length >= 3, c.id + ' ' + pub.rules); as.ok(!('fault' in A.clean(JSON.parse(s)))); }));
  T('pokój: spakowany przebieg jest wierny i mieści się w jednej wiadomości', () => KB.CASES.forEach(c => { const tr = A.run(c, null), z = KS.packTrace(tr, A.keys), s = JSON.stringify(z), o = KS.unpackTrace(JSON.parse(s), A.keys); as.ok(s.length < 60000, c.id + ' ' + s.length); as.ok(!/"(fault|faults|act)"/.test(s)); A.keys.forEach(k => { const span = Math.max(...tr[k]) - Math.min(...tr[k]); tr[k].forEach((x, i) => as.ok(Math.abs(x - o[k][i]) <= span / 4000 + 2e-4, c.id + ' ' + k)); }); }));
}
console.log(bad ? `${bad} błędów, ${n} w porządku` : `${n} testów: w porządku`); process.exit(bad ? 1 : 0);
