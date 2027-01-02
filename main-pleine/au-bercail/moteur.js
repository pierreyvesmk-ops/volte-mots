// Règles du jeu, sans affichage. Le même fichier sert à l'application et aux tests (Node).
// Un mouton : { z, p, pieu }. z = 0 à l'enclos, 1 sur le chemin (p = case), 2 au bercail (p = 0 près de l'entrée).
// Un « pieu » vient de sortir et n'a pas bougé de sa case de départ : on ne peut ni le dépasser, ni le manger, ni le permuter.
const M = (() => {
  const hasard = n => Math.random() * n | 0, serie = n => Array.from({ length: n }, (_, i) => i);
  const melange = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = hasard(i--); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // 48 cartes : quatre de chaque. 4 recule, 7 se partage, P permute.
  const VALEURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 'P'];
  const CASES = { 4: 16, 6: 12, 8: 10 }; // Cases entre deux départs : le tour reste comparable (64, 72 ou 80 cases).
  const tour = G => G.n * G.L, depart = (G, c) => c * G.L, ami = (G, j) => (j + G.n / 2) % G.n, equipe = (G, j) => j % (G.n / 2);
  const copie = P => P.map(t => t.map(m => ({ ...m })));
  const rentres = (P, c) => P[c].filter(m => m.z === 2).length;
  const fini = (P, c) => P[c].every(m => m.z === 2);
  // Un joueur qui a tout rentré joue pour son partenaire.
  const troupeau = (G, j) => fini(G.r.P, j) ? ami(G, j) : j;

  const sur = (P, x) => { for (let c = 0; c < P.length; c++) for (let k = 0; k < P[c].length; k++) if (P[c][k].z === 1 && P[c][k].p === x) return [c, k]; return null; };
  const mange = (P, x, c, k, o) => { for (let d = 0; d < P.length; d++) for (let i = 0; i < P[d].length; i++) { const m = P[d][i]; if (m.z === 1 && m.p === x && !(d === c && i === k)) { P[d][i] = { z: 0, p: i }; o?.manges.push([d, i]); } } };
  // Fait un pas en avant. e = 1 : tourner vers le bercail en quittant sa case de départ. Renvoie false si c'est bloqué.
  const pas = (G, P, c, k, e) => {
    const m = P[c][k];
    if (m.z === 2) { if (m.p + 1 >= P[c].length || P[c].some(x => x.z === 2 && x.p === m.p + 1)) return false; m.p++; return true; }
    if (m.z !== 1) return false;
    if (e && m.p === depart(G, c) && !m.pieu) { if (P[c].some(x => x.z === 2 && x.p === 0)) return false; m.z = 2; m.p = 0; return true; }
    const x = (m.p + 1) % tour(G), o = sur(P, x);
    if (o && P[o[0]][o[1]].pieu) return false;
    m.p = x; m.pieu = 0; return true;
  };
  const lieu = m => [m.z, m.p];
  // Joue un coup sur P. Renvoie { traces, manges } ou null s'il est interdit.
  // Coups : ['s',k] sortir · ['a',k,e] avancer · ['r',k] reculer · ['p',k,c2,k2] permuter · ['7',[[k,e],…]] sept pas.
  const bouge = (G, P, c, v, q) => {
    const o = { traces: [], manges: [] }, m = P[c][q[1]];
    if (q[0] === '7') {
      if (v !== 7 || !Array.isArray(q[1]) || q[1].length !== 7) return null;
      for (const [k, e] of q[1]) {
        const x = P[c][k]; if (!x) return null; const de = lieu(x);
        if (e && !(x.z === 1 && x.p === depart(G, c) && !x.pieu)) return null;
        if (!pas(G, P, c, k, e)) return null;
        const av = o.manges.length; if (x.z === 1) mange(P, x.p, c, k, o);
        let t = o.traces[o.traces.length - 1]; if (!t || t.k !== k) o.traces.push(t = { c, k, l: [de], m: [] }); t.l.push(lieu(x)); for (const y of o.manges.slice(av)) t.m.push([t.l.length - 1, ...y]);
      }
      return o;
    }
    if (!m) return null;
    if (q[0] === 's') {
      if (v !== 1 && v !== 10 || m.z !== 0) return null;
      const x = depart(G, c), y = sur(P, x); if (y && P[y[0]][y[1]].pieu) return null;
      const de = lieu(m); P[c][q[1]] = { z: 1, p: x, pieu: 1 }; mange(P, x, c, q[1], o);
      o.traces.push({ c, k: q[1], l: [de, [1, x]], m: o.manges.map(y => [1, ...y]) }); return o;
    }
    if (q[0] === 'a') {
      if (typeof v !== 'number' || v === 4 || v === 7) return null;
      const l = [lieu(m)], z0 = m.z; let entre = 0;
      for (let i = 0; i < v; i++) { const a = m.z; if (!pas(G, P, c, q[1], q[2])) return null; if (a === 1 && m.z === 2) entre = 1; l.push(lieu(m)); }
      if (q[2] && !entre || z0 === 2 && q[2]) return null;
      if (m.z === 1) mange(P, m.p, c, q[1], o);
      o.traces.push({ c, k: q[1], l, m: o.manges.map(y => [v, ...y]) }); return o;
    }
    if (q[0] === 'r') {
      if (v !== 4 || m.z !== 1) return null;
      const l = [lieu(m)];
      for (let i = 0; i < 4; i++) { const x = (m.p + tour(G) - 1) % tour(G), y = sur(P, x); if (y && P[y[0]][y[1]].pieu) return null; m.p = x; m.pieu = 0; l.push(lieu(m)); }
      mange(P, m.p, c, q[1], o); o.traces.push({ c, k: q[1], l, m: o.manges.map(y => [4, ...y]) }); return o;
    }
    if (q[0] === 'p') {
      const b = P[q[2]]?.[q[3]]; if (v !== 'P' || !b || b === m || m.z !== 1 || b.z !== 1 || b.pieu && q[2] !== c) return null;
      const x = m.p; o.traces.push({ c, k: q[1], l: [lieu(m), lieu(b)], m: [], saut: 1 }, { c: q[2], k: q[3], l: [lieu(b), lieu(m)], m: [], saut: 1 });
      m.p = b.p; b.p = x; m.pieu = b.pieu = 0; return o;
    }
    return null;
  };

  // Pour le 7 : premiers pas permis depuis P quand il en reste « reste », c'est-à-dire ceux qui permettent de finir le compte.
  const cleP = (P, c) => P.map((t, d) => d === c ? t.map(m => m.z + '.' + m.p + (m.pieu ? 'x' : '')).join() : t.map(m => m.z === 1 ? m.p : '').join()).join('|');
  const pas7 = (G, P, c, reste, memo = {}) => {
    const l = [];
    for (let k = 0; k < P[c].length; k++) for (const e of [1, 0]) {
      const m = P[c][k]; if (e && !(m.z === 1 && m.p === depart(G, c) && !m.pieu)) continue;
      const Q = copie(P); if (!pas(G, Q, c, k, e)) continue; if (Q[c][k].z === 1) mange(Q, Q[c][k].p, c, k);
      if (finit(G, Q, c, reste - 1, memo)) l.push([k, e]);
    }
    return l;
  };
  const finit = (G, P, c, reste, memo) => { if (!reste) return true; const q = reste + '/' + cleP(P, c); return memo[q] ??= pas7(G, P, c, reste, memo).length > 0; };
  // Tous les résultats différents d'un 7, pour les robots.
  const fins7 = (G, P, c) => {
    let l = new Map([['', { P, s: [] }]]);
    for (let i = 0; i < 7; i++) { const n = new Map();
      for (const { P, s } of l.values()) for (let k = 0; k < P[c].length; k++) for (const e of [1, 0]) {
        const m = P[c][k]; if (e && !(m.z === 1 && m.p === depart(G, c) && !m.pieu)) continue;
        const Q = copie(P); if (!pas(G, Q, c, k, e)) continue; if (Q[c][k].z === 1) mange(Q, Q[c][k].p, c, k);
        const q = cleP(Q, c); if (!n.has(q)) n.set(q, { P: Q, s: [...s, [k, e]] });
      }
      l = n; }
    return [...l.values()].map(x => ({ q: ['7', x.s], P: x.P }));
  };
  // Coups permis avec une carte : [{ q, P }], P étant le plateau obtenu.
  const coups = (G, P, c, v) => {
    if (v === 7) return fins7(G, P, c);
    const essais = [], l = [];
    let sorti = 0; P[c].forEach((m, k) => {
      if (m.z === 0) { if ((v === 1 || v === 10) && !sorti++) essais.push(['s', k]); return; }
      if (v === 'P') { if (m.z === 1) P.forEach((t, d) => t.forEach((_, i) => { if (d !== c || i > k) essais.push(['p', k, d, i]); })); }
      else if (v === 4) essais.push(['r', k]); else essais.push(['a', k, 1], ['a', k, 0]);
    });
    for (const q of essais) { const Q = copie(P); if (bouge(G, Q, c, v, q)) l.push({ q, P: Q }); }
    return l;
  };
  const jouable = (G, P, c, v) => v === 7 ? finit(G, P, c, 7, {}) : coups(G, P, c, v).length > 0;
  const cartesJouables = (G, j) => { const c = troupeau(G, j), vu = {}; return G.r.mains[j].map(v => vu[v] ??= jouable(G, G.r.P, c, v)); };

  // ---------- Déroulement ----------
  const nouvelle = o => { const G = { manche: 0, histo: [], d0: hasard(o.n), partie: Date.now(), L: CASES[o.n], ...o }; manche(G); return G; };
  const manche = G => {
    G.manche++; const d = (G.d0 + G.manche - 1) % G.n;
    G.r = { P: serie(G.n).map(() => serie(G.k).map(k => ({ z: 0, p: k }))), mains: [], pioche: [], donneur: (d + G.n - 1) % G.n, phase: '', tour: d, don: [], recu: [], seq: 0, dernier: null, gagnant: -1 };
    donne(G);
  };
  const donne = G => {
    const r = G.r; r.donneur = (r.donneur + 1) % G.n; r.melange = 0;
    if (r.pioche.length < 4 * G.n) { r.pioche = melange(VALEURS.flatMap(v => [v, v, v, v])); r.melange = 1; }
    r.mains = serie(G.n).map(() => r.pioche.splice(0, 4)); r.don = serie(G.n).map(() => null); r.recu = serie(G.n).map(() => null);
    r.phase = 'echange'; r.tour = (r.donneur + 1) % G.n; r.seq++;
  };
  const attend = G => G.r.phase === 'echange' ? serie(G.n).filter(j => G.r.don[j] === null) : G.r.phase === 'jeu' ? [G.r.tour] : [];
  // Actions : ['don', i] · ['joue', i, coup] · ['jette', i]. Renvoie false si elle est interdite.
  const applique = (G, j, a) => {
    const r = G.r, H = r.mains[j]; if (!attend(G).includes(j) || !Number.isInteger(a?.[1]) || a[1] < 0 || a[1] >= H.length) return false;
    if (a[0] === 'don') {
      if (r.phase !== 'echange') return false; r.don[j] = a[1];
      if (r.don.every(x => x !== null)) {
        const d = r.don.map((i, s) => r.mains[s][i]);
        d.forEach((v, s) => { const b = ami(G, s); r.mains[b][r.don[b]] = v; r.recu[b] = v; }); r.phase = 'jeu';
      }
      r.seq++; return true;
    }
    if (r.phase !== 'jeu') return false;
    const v = H[a[1]], c = troupeau(G, j);
    if (a[0] === 'jette') { if (cartesJouables(G, j).some(Boolean)) return false; r.dernier = { j, v, jete: 1, traces: [] }; }
    else if (a[0] === 'joue' && Array.isArray(a[2])) { const Q = copie(r.P), o = bouge(G, Q, c, v, a[2]); if (!o) return false; r.dernier = { j, v, avant: r.P, traces: o.traces, manges: o.manges }; r.P = Q; }
    else return false;
    H.splice(a[1], 1); r.seq++; r.dernier.seq = r.seq;
    if (fini(r.P, c) && fini(r.P, ami(G, c))) { r.phase = 'fin'; r.gagnant = equipe(G, c); return true; }
    if (r.mains.every(m => !m.length)) donne(G); else do r.tour = (r.tour + 1) % G.n; while (!r.mains[r.tour].length);
    return true;
  };
  // Ce que le siège k a le droit de voir.
  const masque = (G, k) => { const g = JSON.parse(JSON.stringify(G)), r = g.r; r.pioche = r.pioche.length; r.mains = r.mains.map((m, j) => j === k ? m : m.map(() => 0)); r.recu = r.recu.map((v, j) => j === k ? v : null); r.don = r.don.map((v, j) => v === null || j === k ? v : -1); return g; };

  // ---------- Compteur de points ----------
  // Une manche gagnée vaut 1 point pour l'équipe ; la partie va à la première équipe qui atteint G.but.
  const compte = G => { G.histo.push({ g: G.r.gagnant, r: serie(G.n / 2).map(e => rentres(G.r.P, e) + rentres(G.r.P, e + G.n / 2)) }); G.scores = true; };
  const points = G => serie(G.n / 2).map(e => G.histo.filter(h => h.g === e).length);
  const partieFinie = G => points(G).some(p => p >= G.but);

  // ---------- Robots : ils ne regardent que leurs cartes et le plateau ----------
  const cote = (G, P, c, fin) => {
    const N = tour(G), K = P[c].length; let s = 0, dehors = 0;
    P[c].forEach(m => {
      if (m.z === 2) { s += 150 + m.p * 6; return; }
      if (m.z === 0) return;
      dehors++; const d = m.pieu ? N : (depart(G, c) - m.p + N) % N;
      let v = 34 + 70 * (1 - d / N) + (d <= 11 ? 12 : 0);
      if (fin && !m.pieu) { // Risque d'être mangé : adversaires qui suivent, ou qui sortent sur cette case.
        let q = 0;
        for (let o = 0; o < G.n; o++) if (equipe(G, o) !== equipe(G, c)) { for (const x of P[o]) if (x.z === 1) { const g = (m.p - x.p + N) % N; if (g && g <= 12) q += g <= 7 ? .11 : g === 11 ? .02 : .07; else if (N - g === 4) q += .06; } if (m.p === depart(G, o) && P[o].some(x => x.z === 0)) q += .16; }
        v -= Math.min(.75, q) * v;
      }
      s += v;
    });
    if (!dehors && rentres(P, c) < K) s -= 14;
    return s;
  };
  const note = (G, P, j, fin) => {
    const e = equipe(G, j), t = serie(G.n / 2).map(x => cote(G, P, x, fin) + cote(G, P, x + G.n / 2, fin)), autres = t.filter((_, i) => i !== e);
    return t[e] + (fini(P, j) && fini(P, ami(G, j)) ? 1e4 : 0) - .75 * Math.max(...autres) - .25 * autres.reduce((a, b) => a + b, 0) / autres.length;
  };
  const GARDE = { 1: 16, 10: 14, 7: 12, 4: 9, P: 9 };
  const robot = (G, j, niveau) => {
    const r = G.r, H = r.mains[j], c = troupeau(G, j);
    if (r.phase === 'echange') {
      if (!niveau) return ['don', hasard(H.length)];
      const b = ami(G, j), a = troupeau(G, b), sorties = H.filter(v => v === 1 || v === 10).length, jeSors = r.P[c].some(m => m.z === 1), ilSort = r.P[a].some(m => m.z === 1), ilAttend = r.P[a].some(m => m.z === 0);
      const n = H.map((v, i) => {
        const s = v === 1 || v === 10; let x = hasard(100) / 50;
        if (s) x += ilAttend && !ilSort && (jeSors || sorties > 1) ? 50 : sorties > 1 ? 4 : -25;
        else { x += jouable(G, r.P, a, v) ? 8 : 0; x += jouable(G, r.P, c, v) ? -8 : 6; if (jeSors && H.indexOf(v) === i && (v === 4 || v === 7)) x -= 5; }
        return x; });
      return ['don', n.indexOf(Math.max(...n))];
    }
    const l = [], vu = {}; H.forEach((v, i) => { if (!vu[v]) { vu[v] = 1; for (const x of coups(G, r.P, c, v)) l.push({ i, v, ...x }); } });
    if (!l.length) { const n = H.map(v => GARDE[v] || 0); return ['jette', n.indexOf(Math.min(...n))]; }
    if (!niveau && hasard(3)) { const x = l[hasard(l.length)]; return ['joue', x.i, x.q]; }
    for (const x of l) x.n = note(G, x.P, j, niveau > 0) - (niveau ? (GARDE[x.v] || 0) * .5 : 0);
    l.sort((a, b) => b.n - a.n);
    if (niveau > 1 && l.length > 1) return reflechit(G, j, l);
    return ['joue', l[0].i, l[0].q];
  };
  // Le plus fort essaie ses meilleurs coups dans des suites de partie imaginées. Les cartes qu'il ne voit pas y sont redistribuées au hasard.
  const reflechit = (G, j, l) => {
    const t = l.slice(0, 7).filter(x => x.n > l[0].n - 45), r = G.r, fin = Date.now() + 260; if (t.length < 2) return ['joue', t[0].i, t[0].q];
    const caches = [...r.pioche, ...r.mains.flatMap((m, s) => s === j ? [] : m)]; let tours = 0;
    for (const x of t) x.s = 0;
    while (tours < 40 && (tours < 4 || Date.now() < fin)) {
      const c = melange(caches);
      for (const x of t) {
        let i = 0; const g = { ...G, histo: [], r: { ...r, P: copie(r.P), don: [...r.don], recu: [...r.recu], mains: r.mains.map((m, s) => s === j ? [...m] : m.map(() => c[i++])) } }; g.r.pioche = c.slice(i);
        applique(g, j, ['joue', x.i, x.q]);
        for (let k = 0; k < 2 * G.n && g.r.phase === 'jeu'; k++) applique(g, g.r.tour, robot(g, g.r.tour, 1));
        x.s += note(G, g.r.P, j, true);
      }
      tours++;
    }
    for (const x of t) x.s = x.s / tours + .3 * x.n;
    const b = t.reduce((a, x) => x.s > a.s ? x : a); return ['joue', b.i, b.q];
  };
  return { VALEURS, CASES, serie, hasard, tour, depart, ami, equipe, copie, rentres, fini, troupeau, sur, bouge, pas, pas7, coups, jouable, cartesJouables, nouvelle, manche, donne, attend, applique, masque, compte, points, partieFinie, robot };
})();
if (typeof module !== 'undefined') module.exports = M;
