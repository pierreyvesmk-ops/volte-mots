// Outils communs à tous les jeux. Chaque jeu s'inscrit dans JEUX avec la même forme :
//   debut(G)            distribue une manche dans G.r
//   attend(G)           sièges dont on attend un choix
//   applique(G, j, a)   joue l'action a du siège j, renvoie false si elle est interdite
//   robot(G, j, niveau) action choisie par l'ordinateur, sans regarder les cartes cachées
//   auto(G)             étape qui se joue seule : { ms, f, fixe }
//   vue(X)              { table, main, etat } en HTML
// Une manche est finie quand G.r.phase vaut 'fin' ; G.r.pts contient alors les points de chacun.
const JEUX = {};
const hasard = n => Math.random() * n | 0;
const melange = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = hasard(i--); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const meilleur = (l, f) => { let b = l[0], n = -Infinity; for (const x of l) { const v = f(x); if (v > n) { n = v; b = x; } } return b; };
const somme = l => l.reduce((a, b) => a + b, 0);
const serie = n => Array.from({ length: n }, (_, i) => i);
const moins = v => String(v).replace('-', '−');
const pt = n => moins(n) + (Math.abs(n) > 1 ? ' points' : ' point');
const act = a => `data-a='${JSON.stringify(a)}'`;

const totaux = G => serie(G.n).map(j => somme(G.histo.map(m => m[j])));
// La partie s'arrête à un score ou après un nombre de manches. « strict » : il faut dépasser le score.
const partieFinie = G => {
  const T = totaux(G), F = G.fin, J = JEUX[G.jeu];
  if (F.t === 'm') return G.histo.length >= F.n;
  if (!T.some(t => J.strict ? t > F.n : t >= F.n)) return false;
  return !J.departage || T.filter(t => t === Math.max(...T)).length === 1;
};
const premiers = G => { const T = totaux(G), b = (JEUX[G.jeu].sens > 0 ? Math.max : Math.min)(...T); return serie(G.n).filter(j => T[j] === b); };
const nouvelle = (jeu, o) => { const G = { jeu, manche: 0, histo: [], d0: hasard(o.n), partie: Date.now(), ...o }; manche(G); return G; };
const manche = G => { G.manche++; G.scores = false; JEUX[G.jeu].debut(G); };
const compte = G => { G.histo.push([...G.r.pts]); G.scores = true; };
