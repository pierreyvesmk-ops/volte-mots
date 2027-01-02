// Règles de Faux Frère (celles d'Undercover), sans affichage.
// Rôles : 0 frère, 1 faux frère (mot voisin, sans le savoir), 2 tête en l'air (aucun mot).
// Points : 2 par frère si tous les intrus sont démasqués ; sinon 10 par faux frère et 6 par tête en l'air encore en jeu.
// Une tête en l'air démasquée qui trouve le mot des frères gagne seule, 6 points.
const Frere = {
  PTS: [2, 10, 6],
  maxIntrus: n => Math.floor((n - 1) / 2),
  conseil: n => [n < 7 ? 1 : n < 10 ? 2 : 3, n < 5 ? 0 : n < 11 ? 1 : 2],
  nouvelle: (noms, ff, ta, manches) => ({ noms, ff, ta, manches, manche: 0, histo: [], d0: hasard(noms.length) }),
  manche: (G, paire) => {
    const n = G.noms.length, roles = melange([...serie(G.ff).map(() => 1), ...serie(G.ta).map(() => 2), ...serie(n - G.ff - G.ta).map(() => 0)]);
    G.manche++; G.r = { roles, mots: hasard(2) ? [...paire] : [...paire].reverse(), vu: 0, tour: 1, out: [], phase: 'mots', pts: null };
    G.r.premier = Frere.premier(G, G.d0 + G.manche, true);
  },
  vivants: G => serie(G.noms.length).filter(j => !G.r.out.includes(j)),
  // La tête en l'air n'ouvre jamais la manche : elle n'aurait rien entendu.
  premier: (G, k, debut) => { const n = G.noms.length; for (k %= n; G.r.out.includes(k) || debut && G.r.roles[k] === 2;) k = (k + 1) % n; return k; },
  ordre: G => { const v = Frere.vivants(G), i = v.indexOf(G.r.premier); return [...v.slice(i), ...v.slice(0, i)]; },
  mot: (G, j) => G.r.mots[G.r.roles[j]] ?? null,
  vu: G => { if (G.r.phase !== 'mots') return false; if (++G.r.vu === G.noms.length) G.r.phase = 'parle'; },
  vote: G => { if (G.r.phase !== 'parle') return false; G.r.phase = 'vote'; },
  egalite: G => { if (G.r.phase !== 'vote') return false; Frere.encore(G); },
  encore: G => { G.r.tour++; G.r.premier = Frere.premier(G, G.r.premier + 1); G.r.phase = 'parle'; },
  elimine: (G, j) => { if (G.r.phase !== 'vote' || G.r.out.includes(j)) return false; G.r.out.push(j); G.r.phase = G.r.roles[j] === 2 ? 'devine' : 'revele'; },
  net: t => String(t).toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^\s*(les? |la |l['’]|une? |des |du )/, '').replace(/[^a-z0-9]/g, ''),
  // Accents, article et une faute de frappe sont pardonnés.
  pareil: (a, b) => {
    a = Frere.net(a); b = Frere.net(b); if (!a) return false; if (a === b || a === b + 's' || b === a + 's') return true; if (b.length < 5) return false;
    let p = serie(b.length + 1); for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; }
    return p[b.length] < 2;
  },
  devine: (G, texte) => {
    if (G.r.phase !== 'devine') return false; const j = G.r.out.at(-1);
    G.r.essai = { j, ok: Frere.pareil(texte, G.r.mots[0]) && !Frere.pareilStrict(texte, G.r.mots[1]) };
    if (G.r.essai.ok) Frere.finit(G, 'tete', k => k === j ? 6 : 0); else G.r.phase = 'revele';
  },
  pareilStrict: (a, b) => Frere.net(a) === Frere.net(b),
  suite: G => {
    if (G.r.phase !== 'revele') return false; const v = Frere.vivants(G), R = G.r.roles, freres = v.filter(j => !R[j]).length;
    if (freres === v.length) return Frere.finit(G, 'freres', j => R[j] ? 0 : 2);
    if (freres <= 1) return Frere.finit(G, 'intrus', j => R[j] && v.includes(j) ? Frere.PTS[R[j]] : 0);
    Frere.encore(G);
  },
  finit: (G, qui, f) => { G.r.gagne = qui; G.r.pts = serie(G.noms.length).map(f); G.r.phase = 'fin'; G.histo.push(G.r.pts); },
  totaux: G => G.noms.map((_, j) => somme(G.histo.map(h => h[j]))),
  finie: G => G.r.phase === 'fin' && G.manche >= G.manches
};
