// Règles du jeu et adversaires. Aucun affichage ici : ce fichier se teste seul avec Node.
// Une carte est un nombre : couleur * 100 + valeur. Couleurs 0 à 3 : pique, cœur, trèfle, carreau ; 4 : les Woo.
const Moteur = (() => {
  const WOO = 4;
  const ECART = { 3: 5, 4: 5, 5: 4, 6: 3, 7: 3, 8: 3 };
  const coul = c => c / 100 | 0, val = c => c % 100;
  const bit = c => 1 << val(c);
  const compte = m => { let n = 0; while (m) { m &= m - 1; n++; } return n; };
  const melange = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = Math.random() * i-- | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const tri = m => [...m].sort((a, b) => a - b);
  const gros = E => E.maudit * 100 + 7;
  const points = (c, maudit) => coul(c) === WOO ? val(c) : c === maudit * 100 + 7 ? 40 : 0;
  const pointsPli = E => E.pli.reduce((t, x) => t + points(x.c, E.maudit), 0);

  // À 7 ou 8 joueurs, on retire les quatre 1.
  const paquet = n => {
    const p = [];
    for (let s = 0; s < 4; s++) for (let v = n > 6 ? 2 : 1; v <= 10; v++) p.push(s * 100 + v);
    for (let v = 1; v <= 20; v++) p.push(400 + v);
    return p;
  };

  const nouvellePartie = (n, manches, niveau) => {
    const G = { n, manches, niveau, manche: 0, donneur: (Math.random() * n | 0), histo: [], humains: Array.from({ length: n }, (_, j) => j === 0) };
    distribue(G);
    return G;
  };

  const distribue = G => {
    G.manche++;
    G.donneur = (G.donneur + 1) % G.n;
    const p = melange(paquet(G.n)), k = p.length / G.n;
    G.mains = Array.from({ length: G.n }, (_, j) => tri(p.slice(j * k, j * k + k)));
    G.reste = [0, 0, 0, 0, 0];
    p.forEach(c => G.reste[coul(c)] |= bit(c));
    G.vides = Array.from({ length: G.n }, () => [0, 0, 0, 0, 0]);
    G.pts = Array(G.n).fill(0);
    G.pli = []; G.maudit = -1; G.donnees = []; G.choix = {}; G.dernier = null;
    G.tour = G.donneur;
    G.phase = 'ecart';
  };

  // choix : { siège: cartes } pour les humains ; les robots choisissent seuls.
  // Chacun donne ses cartes à gauche avant de voir celles qu'il reçoit, puis le dé désigne le Papawoo.
  const ecart = (G, choix) => {
    if (Array.isArray(choix)) choix = { 0: choix };
    const don = G.mains.map((m, j) => choix[j] || choisitEcart(m, ECART[G.n], G.niveau));
    don.forEach((d, j) => {
      const g = (j + 1) % G.n;
      G.mains[j] = G.mains[j].filter(c => !d.includes(c));
      G.mains[g] = [...G.mains[g], ...d];
    });
    G.mains = G.mains.map(tri);
    G.donnees = don;
    G.maudit = Math.random() * 4 | 0;
    G.phase = 'lance';
  };

  const legales = E => {
    const m = E.mains[E.tour];
    if (!E.pli.length) return m;
    const s = coul(E.pli[0].c), f = m.filter(c => coul(c) === s);
    return f.length ? f : m;
  };

  const enTete = pli => {
    let b = pli[0];
    for (const x of pli) if (coul(x.c) === coul(b.c) && x.c > b.c) b = x;
    return b;
  };

  const pose = (E, c) => {
    const j = E.tour, m = E.mains[j];
    m.splice(m.indexOf(c), 1);
    if (E.pli.length) { const s = coul(E.pli[0].c); if (coul(c) !== s && E.vides) E.vides[j][s] = 1; }
    E.pli.push({ j, c });
    E.reste[coul(c)] &= ~bit(c);
    E.tour = (j + 1) % E.n;
    return E.pli.length === E.n;
  };

  const ramasse = E => {
    const g = enTete(E.pli).j, p = pointsPli(E);
    E.pts[g] += p; E.pli = []; E.tour = g;
    return { g, p };
  };

  // ---------- Adversaires ----------
  const choisitEcart = (m, k, niveau) => {
    const nb = [0, 0, 0, 0, 0]; m.forEach(c => nb[coul(c)]++);
    const abri = m.filter(c => coul(c) === WOO && val(c) < 8).length;
    const note = c => {
      const s = coul(c), v = val(c);
      if (niveau === 0) return Math.random() * 10 + v * .4;
      if (s === WOO) return v > 9 ? v * .7 - abri * 1.2 : v * .3;
      return (v === 7 ? 9 : v > 7 ? v - 1 : v * .3) + (nb[s] <= 3 ? 3 : 0);
    };
    return m.map(c => [note(c), c]).sort((a, b) => b[0] - a[0]).slice(0, k).map(x => x[1]);
  };

  const reflexe = E => {
    const L = legales(E);
    if (L.length === 1) return L[0];
    const G7 = gros(E), k = E.n - 1;
    const mien = s => { let m = 0; for (const c of E.mains[E.tour]) if (coul(c) === s) m |= bit(c); return m; };
    const dehors = s => E.reste[s] & ~mien(s);
    const meilleur = (l, f) => { let b = l[0], n = -1e9; for (const c of l) { const x = f(c); if (x > n) { n = x; b = c; } } return b; };

    if (!E.pli.length) return meilleur(L, c => {
      const s = coul(c), v = val(c), o = dehors(s), sous = compte(o & (1 << v) - 1), tot = compte(o);
      if (!tot) return -14 - v * .1;
      const p = Math.pow((sous + .3) / (tot + .3), Math.min(k, tot));
      const defausse = Math.max(0, 1 - tot / (k * 1.3)) * k * 5;
      let cout = p * (defausse + (s === WOO ? v + 8 * Math.min(k, tot) : 0));
      if (c === G7) cout += 40 * p;
      else if (s === E.maudit && v > 7 && o & 1 << 7) cout += 14;
      return v * .25 - cout;
    });

    const s = coul(E.pli[0].c);
    if (coul(L[0]) !== s) return meilleur(L, c => {
      const t = coul(c), v = val(c);
      if (c === G7) return 1000;
      if (t === WOO) return v > 4 ? 50 + v : v;
      return v + (t === E.maudit && v > 7 && E.reste[t] & 1 << 7 ? 45 : 0);
    });

    const b = enTete(E.pli).c, dessous = L.filter(c => c < b);
    if (dessous.includes(G7)) return G7;
    const dernier = E.pli.length === k, dessus = L.filter(c => c > b && c !== G7);
    if (dernier && dessus.length && (pointsPli(E) === 0 && s !== WOO || !dessous.length)) return dessus[dessus.length - 1];
    if (dessous.length) return dessous[dessous.length - 1];
    return dessus.length ? dessus[0] : G7;
  };

  // Répartit au hasard les cartes invisibles, en respectant ce que le joueur j peut savoir.
  const imagine = (G, j) => {
    const mains = G.mains.map((m, i) => i === j ? [...m] : []);
    const place = G.mains.map((m, i) => i === j ? 0 : m.length);
    const g = (j + 1) % G.n, inconnues = [];
    G.mains.forEach((m, i) => { if (i !== j) for (const c of m) {
      if (i === g && G.donnees[j].includes(c)) { mains[g].push(c); place[g]--; } else inconnues.push(c);
    } });
    const libres = (c, strict) => { const r = []; for (let i = 0; i < G.n; i++) if (place[i] > 0 && !(strict && G.vides[i][coul(c)])) r.push(i); return r; };
    const nbV = [0, 1, 2, 3, 4].map(s => G.vides.filter((v, i) => i !== j && v[s]).length);
    for (const c of melange(inconnues).sort((a, b) => nbV[coul(b)] - nbV[coul(a)])) {
      let r = libres(c, true); if (!r.length) r = libres(c, false);
      let t = Math.random() * r.reduce((x, i) => x + place[i], 0), i = 0;
      while (i < r.length - 1 && (t -= place[r[i]]) > 0) i++;
      mains[r[i]].push(c); place[r[i]]--;
    }
    return mains.map(tri);
  };

  // Le niveau redoutable joue la fin de manche en accéléré sur plusieurs répartitions possibles.
  const reflechi = (G, essais = 50) => {
    const j = G.tour, L = legales(G);
    if (L.length === 1) return L[0];
    const cout = L.map(() => 0);
    for (let e = 0; e < essais; e++) {
      const mains = imagine(G, j);
      L.forEach((c, x) => {
        const E = { n: G.n, maudit: G.maudit, mains: mains.map(m => [...m]), pli: [...G.pli], reste: [...G.reste], pts: Array(G.n).fill(0), tour: j };
        if (pose(E, c)) ramasse(E);
        while (E.pli.length || E.mains[E.tour].length) if (pose(E, reflexe(E))) ramasse(E);
        cout[x] += E.pts[j];
      });
    }
    let b = 0; cout.forEach((v, i) => { if (v < cout[b]) b = i; });
    return L[b];
  };

  const robot = (G, niveau = G.niveau) => {
    if (niveau === 2) return reflechi(G);
    const L = legales(G);
    if (niveau === 0 && Math.random() < .4) return L[Math.random() * L.length | 0];
    return reflexe(G);
  };

  const finManche = G => { G.histo.push([...G.pts]); G.phase = G.manche >= G.manches ? 'finPartie' : 'finManche'; };
  const totaux = G => G.histo.reduce((t, m) => t.map((x, j) => x + m[j]), Array(G.n).fill(0));

  // Ce que le joueur j a le droit de voir, sièges tournés pour qu'il soit toujours à la place 0.
  const vuePour = (G, j) => {
    const n = G.n, r = i => (i - j + n) % n, tourne = a => a.map((_, i) => a[(i + j) % n]);
    const pli = p => p.map(x => ({ j: r(x.j), c: x.c }));
    return {
      n, manches: G.manches, manche: G.manche, phase: G.phase, partie: G.partie || 0,
      maudit: G.phase === 'lance' ? -1 : G.maudit, donneur: r(G.donneur), tour: r(G.tour),
      mains: tourne(G.mains).map((m, i) => i ? Array(m.length).fill(0) : [...m]),
      pts: tourne(G.pts), histo: G.histo.map(tourne), pli: pli(G.pli),
      dernier: G.dernier && { ...G.dernier, pli: pli(G.dernier.pli), g: r(G.dernier.g) },
      recues: G.donnees.length ? G.donnees[(j - 1 + n) % n] : [],
      noms: tourne(G.noms), sieges: tourne(G.noms.map((_, i) => i)), humains: tourne(G.humains),
      prets: tourne(G.mains.map((_, i) => !G.humains[i] || !!G.choix?.[i]))
    };
  };

  return { vuePour, WOO, ECART, coul, val, points, pointsPli, paquet, nouvellePartie, distribue, ecart, choisitEcart, legales, enTete, pose, ramasse, robot, finManche, totaux };
})();
if (typeof module !== 'undefined') module.exports = Moteur;
