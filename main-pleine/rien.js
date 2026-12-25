// Moins Que Rien : douze cartes cachées à faire baisser, règles du Skyjo.
{
// 150 cartes : cinq −2, dix −1, quinze 0, dix de chaque de 1 à 12.
const PAQUET = []; for (let v = -2; v <= 12; v++) for (let k = 0; k < (v === -2 ? 5 : v === 0 ? 15 : 10); k++) PAQUET.push(v);
const V = i => PAQUET[i], MOY = 5.07;
// Une case : { i, o } avec o = 1 si la carte est visible, ou null si la colonne a été retirée.
const col = p => [p % 4, p % 4 + 4, p % 4 + 8];
const cachees = g => serie(12).filter(p => g[p] && !g[p].o);
const visible = g => somme(g.map(x => x?.o ? V(x.i) : 0));

const debut = G => {
  const p = melange(serie(150));
  G.r = { g: serie(G.n).map(() => p.splice(0, 12).map(i => ({ i, o: 0 }))), tas: [p.pop()], pioche: p, phase: 'ouvre', tour: -1, tenue: -1, fini: -1, info: null, pts: Array(G.n).fill(0), der: null };
};
const colonnes = (r, j) => { // Trois cartes identiques visibles dans une colonne : elles partent.
  let n = 0;
  for (let c = 0; c < 4; c++) { const t = col(c).map(p => r.g[j][p]); if (t.every(x => x?.o) && V(t[0].i) === V(t[1].i) && V(t[1].i) === V(t[2].i)) { col(c).forEach(p => { r.tas.push(r.g[j][p].i); r.g[j][p] = null; }); n = V(t[0].i) || 'zéro'; } }
  return n;
};
const suivant = (G, j) => {
  const r = G.r, c = colonnes(r, j);
  if (c) r.info = [j, `retire une colonne de ${moins(c)}`, `retirez une colonne de ${moins(c)}`];
  if (r.fini < 0 && !cachees(r.g[j]).length) { r.fini = j; r.info = [j, 'a tout retourné : dernier tour', 'avez tout retourné : dernier tour']; }
  r.tour = (j + 1) % G.n; r.phase = 'tour'; r.tenue = -1;
  if (r.tour === r.fini) {
    r.g.forEach((g, k) => { g.forEach(x => { if (x) x.o = 1; }); colonnes(r, k); });
    const s = r.g.map(visible), f = r.fini; r.brut = s[f]; r.pts = [...s];
    r.double = s[f] > 0 && s.some((x, k) => k !== f && x <= s[f]); // Celui qui finit doit avoir strictement le plus petit score.
    if (r.double) r.pts[f] *= 2;
    r.info = r.double ? [f, `n’a pas le plus petit score : ${s[f]} compte double`, `n’avez pas le plus petit score : ${s[f]} compte double`] : [f, 'termine la manche', 'terminez la manche'];
    r.phase = 'fin'; G.ouvreur = f;
  }
};
const prend = G => { const r = G.r; if (!r.pioche.length) { const t = r.tas.pop(); r.pioche = melange(r.tas); r.tas = [t]; } return r.pioche.pop(); };

const applique = (G, j, a) => {
  const r = G.r, g = r.g[j], p = a[1];
  if (r.phase === 'ouvre') {
    if (a[0] !== 'o' || cachees(g).length <= 10 || !g[p] || g[p].o) return false;
    g[p].o = 1; r.der = { j, p };
    if (r.g.every(x => cachees(x).length === 10)) {
      const s = r.g.map(visible); r.phase = 'tour';
      r.tour = G.ouvreur >= 0 ? G.ouvreur : s.indexOf(Math.max(...s)); // Ensuite, celui qui a terminé la manche précédente commence.
      r.info = [r.tour, 'commence', 'commencez'];
    }
    return true;
  }
  if (j !== r.tour) return false;
  if (r.phase === 'tour') {
    if (a[0] === 'd') { r.tenue = r.tas.pop(); r.source = 'd'; } else if (a[0] === 'p') { r.tenue = prend(G); r.source = 'p'; } else return false;
    r.phase = 'tenue'; r.info = null; r.der = null; return true;
  }
  if (r.phase === 'tenue' && a[0] === 'e' && g[p]) {
    const v = g[p]; r.tas.push(v.i); g[p] = { i: r.tenue, o: 1 }; r.der = { j, p };
    r.info = [j, `pose ${moins(V(r.tenue))} et jette ${moins(V(v.i))}`, `posez ${moins(V(r.tenue))} et jetez ${moins(V(v.i))}`];
    suivant(G, j); return true;
  }
  if (r.phase === 'tenue' && r.source === 'p' && a[0] === 'j') { r.tas.push(r.tenue); r.tenue = -1; r.phase = 'retourne'; return true; }
  if (r.phase === 'retourne' && a[0] === 'o' && g[p] && !g[p].o) { g[p].o = 1; r.der = { j, p }; r.info = [j, `retourne ${moins(V(g[p].i))}`, `retournez ${moins(V(g[p].i))}`]; suivant(G, j); return true; }
  return false;
};

// ---------- Adversaires : ils ne lisent que les cartes visibles. ----------
const vaut = x => !x ? 0 : x.o ? V(x.i) : MOY;
const estime = g => somme(g.map(vaut));
const interet = (G, j, p, v, niv) => { // Points gagnés en posant v sur la case p.
  const g = G.r.g[j], [a, b] = col(p).filter(q => q !== p).map(q => g[q]), cur = vaut(g[p]);
  let n = cur - v, apres = estime(g) - n;
  if (niv && a?.o && b?.o && V(a.i) === v && V(b.i) === v) { n = cur + 2 * v; apres = estime(g) - n; }
  else if (niv && v > 0) {
    if (a?.o && V(a.i) === v || b?.o && V(b.i) === v) n += v * .4;
    if (g[p].o && (a?.o && V(a.i) === cur || b?.o && V(b.i) === cur)) n -= cur * .4;
  }
  if (niv && !g[p].o) n += .4;
  if (!g[p].o && cachees(g).length === 1 && G.r.fini < 0) n += finir(G, j, apres, niv);
  if (niv < 2) n += (Math.random() - .5) * [11, 4][niv]; // Les niveaux plus faciles jugent moins bien.
  return n;
};
const finir = (G, j, moi, niv) => { const m = Math.min(...G.r.g.map((g, k) => k === j ? 99 : estime(g))); return moi < m - (niv === 2 ? 3 : 0) ? 4 : niv ? -Math.max(4, moi) : 0; };
const robot = (G, j, niv) => {
  const r = G.r, g = r.g[j], cases = serie(12).filter(p => g[p]), H = cachees(g);
  const choix = v => { const p = meilleur(cases, q => interet(G, j, q, v, niv)); return [p, interet(G, j, p, v, niv)]; };
  if (r.phase === 'ouvre') return ['o', H[hasard(H.length)]];
  if (r.phase === 'tour') { const [, n] = choix(V(r.tas.at(-1))); return [n > 2.8 ? 'd' : 'p']; }
  if (r.phase === 'retourne') return ['o', meilleur(H, q => { const [a, b] = col(q).filter(x => x !== q).map(x => g[x]); return a?.o && b?.o && V(a.i) === V(b.i) ? 5 : Math.random(); })];
  const [p, n] = choix(V(r.tenue));
  if (r.source === 'd') return ['e', p];
  const perte = H.length === 1 && r.fini < 0 ? finir(G, j, estime(g), niv) : 0; // Jeter la carte oblige à en retourner une.
  return !H.length || n > .3 + perte ? ['e', p] : ['j'];
};

// ---------- Dessin ----------
const ton = v => v < 0 ? 'r0' : v === 0 ? 'r1' : v < 5 ? 'r2' : v < 9 ? 'r3' : 'r4';
const carte = (x, k = '', attr = '') => {
  const t = attr.includes('data-a') ? 'button' : 'div';
  return !x ? '<div class="carte vide"></div>' : `<${t} class="carte ri ${x.o ? ton(V(x.i)) : 'dosr'} ${k}" data-k="r${x.i}" ${t === 'div' ? 'role="img"' : ''} ${attr} aria-label="${x.o ? moins(V(x.i)) : 'Carte cachée'}">${x.o ? `<i>${moins(V(x.i))}</i><b>${moins(V(x.i))}</b><i class="b2">${moins(V(x.i))}</i>` : ''}</${t}>`;
};
const vue = X => {
  const { G, r, moi, monTour } = X, fin = r.phase === 'fin';
  const score = j => fin ? r.pts[j] : visible(r.g[j]);
  const grille = j => `<div class="petite ${!fin && r.tour === j ? 'actif' : ''}" data-anc="j${j}"><span class="tt">${X.tete(j, 0)}<span class="nom">${X.nom(j)}</span><span class="pt">${moins(score(j))}</span></span><div class="g12">${r.g[j].map((x, p) => carte(x, r.der?.j === j && r.der.p === p ? 'der' : '')).join('')}</div></div>`;
  const haut = { i: r.tas.at(-1), o: 1 }, T = monTour && r.phase === 'tour', tient = r.phase === 'tenue';
  const table = `<div class="grilles q${G.n > 5 ? 4 : 3}">${X.autres.map(grille).join('')}</div>
<div class="tapis"><${T ? 'button' : 'div'} class="carte dosr" data-anc="pioche" ${T ? act(['p']) : ''} aria-label="Pioche"><em>Pioche</em></${T ? 'button' : 'div'}>
${r.tas.length ? carte(haut, '', T ? act(['d']) : '') : '<div class="carte vide"></div>'}
${tient ? `<div class="tenue">${carte({ i: r.tenue, o: 1 }, 'grande', r.source === 'p' ? 'data-de="pioche"' : '')}</div>${monTour && r.source === 'p' ? `<button class="vert" ${act(['j'])}>Jeter</button>` : ''}` : ''}</div>`;
  const g = r.g[moi], ouvre = monTour && (r.phase === 'ouvre' || r.phase === 'retourne');
  const main = `<div class="magrille">${g.map((x, p) => { const a = !x ? '' : ouvre && !x.o ? act(['o', p]) : monTour && tient ? act(['e', p]) : ''; return carte(x, `${a ? 'oui' : ''} ${r.der?.j === moi && r.der.p === p ? 'der' : ''}`, a); }).join('')}</div>`;
  let etat = X.dit(r.info);
  if (monTour) etat = { ouvre: `Retournez ${cachees(g).length === 12 ? 'deux cartes' : 'encore une carte'}`, tour: `${r.fini >= 0 ? 'Dernier tour ! ' : ''}À vous : piochez, ou prenez le ${moins(V(haut.i))}`, tenue: r.source === 'p' ? 'Touchez la carte à remplacer, ou jetez' : 'Touchez la carte à remplacer', retourne: 'Retournez une carte cachée' }[r.phase];
  else if (r.phase === 'ouvre') etat = 'Les autres retournent leurs cartes';
  else if (!etat && !fin) etat = `${X.nom(r.tour)} réfléchit`;
  return { table, main, etat, score: `${moins(score(moi))}` };
};

JEUX.rien = {
  id: 'rien', nom: 'Moins Que Rien', esprit: 'Skyjo', accroche: 'Douze cartes cachées devant vous. Échangez-les une à une pour finir avec le moins de points, même sous zéro.',
  min: 2, max: 8, n0: 4, sens: -1, f0: 2, fins: [{ t: 'm', n: 1 }, { t: 's', n: 50 }, { t: 's', n: 100 }],
  debut, applique, robot, vue, PAQUET, visible, cachees,
  masque: (r, j) => { r.pioche = r.pioche.map(() => 0); r.g = r.g.map((g, k) => g.map((x, p) => x && !x.o ? { i: -(k * 12 + p + 1), o: 0 } : x)); },
  attend: G => { const r = G.r; return r.phase === 'ouvre' ? serie(G.n).filter(j => cachees(r.g[j]).length > 10) : r.phase === 'fin' ? [] : [r.tour]; },
  auto: () => null,
  regles: `<p>Le but : avoir le moins de points. La partie s’arrête quand quelqu’un atteint 100 dans la règle d’origine.</p><ul>
<li><b>Au départ,</b> chacun retourne 2 de ses 12 cartes. La plus forte somme commence.</li>
<li><b>À votre tour,</b> prenez la carte visible au centre et posez-la à la place d’une des vôtres. Ou piochez : gardez la carte pour en remplacer une, ou jetez-la et retournez une carte cachée.</li>
<li><b>La colonne.</b> Trois cartes identiques l’une sous l’autre s’en vont et ne comptent plus.</li>
<li><b>La fin.</b> Dès qu’un joueur a tout retourné, les autres jouent une dernière fois, puis on dévoile tout.</li>
<li><b>Le risque.</b> Celui qui a terminé doit avoir le plus petit score à lui seul, sinon ses points sont doublés s’ils sont au-dessus de zéro.</li>
<li><b>Les cartes</b> vont de −2 à 12. Le 0 est le plus fréquent, le −2 le plus rare.</li></ul>`
};
}
