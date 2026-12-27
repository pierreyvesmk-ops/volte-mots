// Calculs purs, sans affichage : testés par tests/calculs.test.js.
const Calculs = (() => {
  // r = répétitions maximales possibles (faites + en réserve). Pour r = 1, le 1RM est la charge elle-même.
  const FORMULES = {
    epley: ['Epley', (c, r) => c * (1 + r / 30)],
    brzycki: ['Brzycki', (c, r) => c * 36 / (37 - r)],
    lombardi: ['Lombardi', (c, r) => c * r ** .1],
    mayhew: ['Mayhew', (c, r) => 100 * c / (52.2 + 41.9 * Math.exp(-.055 * r))],
    wathan: ['Wathan', (c, r) => 100 * c / (48.8 + 53.8 * Math.exp(-.075 * r))],
    oconner: ["O'Conner", (c, r) => c * (1 + .025 * r)]
  };
  const unRM = (charge, r) => {
    const t = Object.fromEntries(Object.entries(FORMULES).map(([k, [, f]]) => [k, r <= 1 ? charge : f(charge, r)])), v = Object.values(t);
    return { ...t, moyenne: v.reduce((a, b) => a + b) / v.length, min: Math.min(...v), max: Math.max(...v) };
  };
  const arrondi = (x, pas) => Math.round(Math.round(x / pas) * pas * 100) / 100;
  // Répétitions possibles à un pourcentage du 1RM : formule d'Epley inversée.
  const repsA = p => p >= 100 ? 1 : Math.max(1, Math.round(30 * (100 / p - 1)));
  const DISQUES = [25, 20, 15, 10, 5, 2.5, 1.25];
  const disques = (charge, barre) => {
    let reste = Math.round((charge - barre) / 2 * 100) / 100; const l = [];
    if (reste < 0) return { l, reste };
    for (const d of DISQUES) while (reste >= d) { l.push(d); reste = Math.round((reste - d) * 100) / 100; }
    return { l, reste };
  };
  // Une séance est une suite de phases ; le dernier repos d'une série est retiré.
  const plan = (mode, o) => {
    const l = o.prep ? [{ type: 'prep', d: o.prep }] : [], n = mode === 'emom' ? 1 : o.series;
    for (let s = 1; s <= n; s++) {
      for (let t = 1; t <= o.tours; t++) {
        l.push({ type: 'travail', d: o.travail, t, s });
        if (mode !== 'emom' && t < o.tours && o.repos) l.push({ type: 'repos', d: o.repos, t, s });
      }
      if (s < n && o.pause) l.push({ type: 'pause', d: o.pause, t: o.tours, s });
    }
    let x = 0; for (const p of l) { p.debut = x; x += p.d; } return l;
  };
  // Tempo à 4 temps : excentrique, pause en bas, concentrique, pause en haut. Concentrique 0 = « X », explosif, compté 1 s.
  const TEMPS = ['exc', 'bas', 'conc', 'haut'];
  const dureeTemps = (o, i) => i === 2 ? o.t[2] || 1 : o.t[i];
  const planTempo = o => {
    const l = o.prep ? [{ type: 'prep', d: o.prep }] : [], ordre = o.debut === 'conc' ? [2, 3, 0, 1] : [0, 1, 2, 3];
    for (let s = 1; s <= o.series; s++) {
      for (let r = 1; r <= o.reps; r++) for (const i of ordre) { const d = dureeTemps(o, i); if (d) l.push({ type: TEMPS[i], d, r, s, x: i === 2 && !o.t[2] }); }
      if (s < o.series && o.repos) l.push({ type: 'pause', d: o.repos, s });
    }
    let x = 0; for (const p of l) { p.debut = x; x += p.d; } return l;
  };
  const tension = o => o.reps * [0, 1, 2, 3].reduce((a, i) => a + dureeTemps(o, i), 0);
  const duree = l => l.reduce((a, p) => a + p.d, 0);
  const situe = (l, e) => { const i = l.findIndex(p => e < p.debut + p.d); return i < 0 ? { i: l.length, reste: 0 } : { i, reste: l[i].debut + l[i].d - e }; };
  const mmss = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
  // Tempo tapé : moyenne des intervalles récents.
  const tape = ts => ts.length < 2 ? null : Math.round(60000 * (ts.length - 1) / (ts.at(-1) - ts[0]));
  return { FORMULES, unRM, arrondi, repsA, disques, plan, planTempo, tension, duree, situe, mmss, tape };
})();
if (typeof module !== 'undefined') module.exports = Calculs;
