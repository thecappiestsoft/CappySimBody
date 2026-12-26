/* CappySimBody – tryb klasowy: co wolno wysłać na telefony i jak pokazać przypadek z gotowego przebiegu. Zasady są w core/klasa.js. © 2026 CappySoft.pl, licencja MIT */
(function () {
'use strict';
const KS = window.CappyCore, K = KS.kit, KB = window.KapiBody, M = KB.model, S = KB.S, P = KB.pages, { $, h, btn } = K, KEYS = Object.keys(M.q).concat(Object.keys(M.signals)), list = x => [].concat(x || []);
const text = (x, n) => typeof x === 'string' ? x.replace(/\|/g, '/').slice(0, n).trim() : '', plan = p => KB.cleanPlan(p).map(e => ({ t: e.t, id: e.id })), rules = loops => M.rules.filter(r => (!r.always || r.fault) && list(r.loop).some(l => loops.includes(l))).map(r => r.id);
const lab = (pub, o, extra) => { KB.open('case', Object.assign({ loops: pub.loops, plan: plan(pub.plan), palette: pub.probes, head: () => h('div', { class: 'panel story' }, o.brief()) }, extra)); if (extra.faults) { S.solved = true; KB.rebuild(KB.T1); } KB.go('lab'); };
KB.klasa = KS.klasa && KS.klasa({
  parts: [['Zadanie|Task', '.lab>.left>.story'], ['Mapa|Map', '.lab>.left>.mapbox,#lens'], ['Próby|Trials', '.lab>.left>.panel:not(.story):not(.mapbox)'], ['Wykresy|Charts', '.lab>.right>:not(#lens)']],
  app: 'kapisimbody', url: 'https://app.cappysoft.pl/CappySimBody/', keys: KEYS, modes: KB.MODES, go: v => KB.go(v), here: () => S.view === 'klasa', home: () => KB.go('day'), page: (...x) => $('page').replaceChildren(...x.flat(Infinity).filter(Boolean)),
  cases: () => KB.CASES.map((c, i) => ({ id: c.id, name: `${i + 1}. ` + K.L(c.title), c })), mine: () => P.mine ? P.mine() : null, random: () => KB.CASES[Math.floor(Math.random() * KB.CASES.length)],
  pub: c => ({ title: c.own ? text(c.title, 80) : '', story: c.own ? text(c.story, 400) : '', loops: c.loops, plan: plan(c.plan), probes: c.probes || KB.PROBES, rules: rules(c.loops) }),
  clean: p => { if (!p || typeof p !== 'object' || !Array.isArray(p.rules)) return null; return { title: text(p.title, 80) || 'Co się stało z kapibarą?|What happened to the capybara?', story: text(p.story, 400) || 'Jedna reguła w organizmie działa źle. Rób próby, badaj hormony i porównuj z przerywaną linią zdrowej kapibary, a potem wskaż tę regułę.|One rule in the body works badly. Run trials, test hormones and compare with the dashed line of a healthy capybara, then point to that rule.', loops: KB.cleanLoops(p.loops), plan: plan(p.plan), probes: KB.PROBES.filter(x => list(p.probes).includes(x)), rules: p.rules.filter(r => typeof r === 'string' && Object.prototype.hasOwnProperty.call(KB.RULE, r)) }; },
  known: r => typeof r === 'string' && KB.FAULTS.some(f => f.rule === r), ruleName: r => (KB.RULE[r] || { name: r }).name, ruleWhy: r => KB.RULE[r].why, group: r => M.parts[KB.RULE[r].part].name,
  /* prośba ucznia to nowy plan prób; pętle i usterka zostają z przypadku */
  run: (c, q) => KB.trace({ plan: q ? plan(q.p) : plan(c.plan), loops: c.loops, faults: [c.fault], every: 2 }), open: (pub, tr, o) => lab(pub, o, { ext: { tr, ok: plan(pub.plan), seq: 0, ask: p => o.ask({ p }) } }), solved: (pub, fault, o) => lab(pub, o, { faults: [fault] }),
  refresh: () => { const e = !$('lab').hidden && document.querySelector('.left>.story'); if (e && S.head) e.replaceWith(S.head()); }
});
if (KB.klasa) { P.klasa = () => KB.klasa.view(); KB.klasa.panel = () => h('section', { class: 'panel' }, h('h3', null, 'Pokój klasowy|Class room'), h('p', null, 'Wyślij klasie zepsutą regułę na telefony. Każdy bada ją u siebie i wysyła diagnozę, a rozkład odpowiedzi pokażesz jednym przyciskiem.|Send the class a broken rule on their phones. Everyone examines it and sends a diagnosis, and you show the distribution with one button.'), h('div', { class: 'row' }, btn('Otwórz pokój klasowy|Open the class room', () => KB.go('klasa'), { class: 'go' }))); }
})();
