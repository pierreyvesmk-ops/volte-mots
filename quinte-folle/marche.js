// Quatre à Quatre : vider son talon sur quatre piles communes qui montent de 1 à 12, règles du Skip-Bo.
{
// 162 cartes, numérotées à partir de 1 : douze de chaque de 1 à 12, dix-huit jokers (valeur 0) qui remplacent n'importe quel nombre.
const PAQUET = [null]; for (let v = 0; v <= 12; v++) for (let k = 0; k < (v ? 12 : 18); k++) PAQUET.push(v);
const V = i => PAQUET[i], QUATRE = [0, 1, 2, 3];
// Une carte se joue depuis le talon (-1), une défausse (-2 à -5) ou la main (son numéro).
const TALON = -1, res = i => -2 - i;
const source = (r, j, s) => s === TALON ? r.talons[j].at(-1) : s < 0 ? r.res[j][-2 - s]?.at(-1) : r.mains[j].includes(s) ? s : undefined;
const va = (r, c, k) => c !== undefined && (!V(c) || V(c) === r.piles[k]?.length + 1);
const cibles = (r, c) => QUATRE.filter(k => va(r, c, k));

const debut = G => {
  const p = melange(serie(162).map(i => i + 1)), t = G.fin.c || (G.n < 5 ? 30 : 20);
  G.r = { talons: serie(G.n).map(() => p.splice(0, t)), mains: serie(G.n).map(() => []), res: serie(G.n).map(() => [[], [], [], []]), piles: [[], [], [], []], finies: [], pioche: p, phase: 'tour', tour: (G.d0 + G.manche - 1) % G.n, passes: 0, der: 0, info: null, pts: Array(G.n).fill(0) };
  for (let j = 0; j < G.n; j++) complete(G.r, j);
};
const complete = (r, j) => { // La pioche vide se refait avec les piles terminées.
  while (r.mains[j].length < 5) { if (!r.pioche.length) { if (!r.finies.length) return; r.pioche = melange(r.finies); r.finies = []; } r.mains[j].push(r.pioche.pop()); }
};
const suivant = G => {
  const r = G.r; r.tour = (r.tour + 1) % G.n; complete(r, r.tour);
  if (r.mains[r.tour].length || cartesJouables(r, r.tour).length) { r.passes = 0; return; }
  if (++r.passes <= G.n) return suivant(G);
  r.passes = 0; r.pioche = melange(r.res.flat(2)); r.res = r.res.map(() => [[], [], [], []]); r.talons.forEach(t => t.unshift(t.pop())); r.bloque = true; complete(r, r.tour); // Plus personne ne peut jouer : les défausses refont une pioche et chaque talon montre une autre carte.
};
const refus = (r, j, s, p) => { // Dit pourquoi une carte ne va pas à cet endroit.
  const c = source(r, j, s); if (c === undefined) return '';
  if (p[0] === 'd') return 'Seule une carte de votre main peut aller à la défausse';
  const n = r.piles[+p[1]].length; return n ? `Cette pile est à ${n} : il faut un ${n + 1} ou un joker` : 'Une pile vide commence par un 1 ou un joker';
};
const peut = (r, j, [t, s, k]) => t === 'p' ? va(r, source(r, j, s), k) : s > 0 && r.mains[j].includes(s);
const cartesJouables = (r, j) => [TALON, ...QUATRE.map(res), ...r.mains[j]].filter(s => cibles(r, source(r, j, s)).length);

const applique = (G, j, a) => {
  const r = G.r, [t, s, k] = a;
  if (r.phase !== 'tour' || j !== r.tour) return false;
  const bloque = r.bloque; r.bloque = false;
  if (t === 'p') {
    const c = source(r, j, s); if (!QUATRE.includes(k) || !va(r, c, k)) { r.bloque = bloque; return false; }
    if (s === TALON) r.talons[j].pop(); else if (s < 0) r.res[j][-2 - s].pop(); else r.mains[j] = r.mains[j].filter(x => x !== c);
    r.piles[k].push(c); r.der = c; r.par = j; r.fait = null;
    const n = r.piles[k].length, quoi = `${V(c) ? 'un' : 'un joker en'} ${n}${s === TALON ? ' du talon' : ''}`;
    r.info = [j, `pose ${quoi}`, `posez ${quoi}`];
    if (n === 12) { r.finies.push(...r.piles[k]); r.piles[k] = []; r.fait = { k, c }; r.info = [j, 'termine une pile', 'terminez une pile']; }
    if (!r.talons[j].length) { r.gagnant = j; r.pts[j] = 25 + 5 * somme(r.talons.map(x => x.length)); r.info = [j, 'a vidé son talon', 'avez vidé votre talon']; r.phase = 'fin'; }
    else if (!r.mains[j].length) { complete(r, j); if (!r.mains[j].length && !cartesJouables(r, j).length) suivant(G); }
    return true;
  }
  if (t === 'd') {
    if (!r.mains[j].includes(s) || !QUATRE.includes(k)) return false;
    r.mains[j] = r.mains[j].filter(x => x !== s); r.res[j][k].push(s); r.der = s; r.par = j; r.fait = null;
    const quoi = V(s) ? `un ${V(s)}` : 'un joker'; r.info = [j, `défausse ${quoi}`, `défaussez ${quoi}`];
    suivant(G); return true;
  }
  if (t === 'f' && !r.mains[j].length) { r.info = [j, 'passe', 'passez']; suivant(G); return true; }
  return false;
};

// ---------- Adversaires : ils ne lisent que leur main, les défausses et le dessus des talons. ----------
// Cherche la suite de coups la plus courte qui atteint le but avec au plus « jok » jokers ; renvoie le premier coup.
const chemin = (r, j, jok, but) => {
  const file = [{ h: r.piles.map(p => p.length), m: [...r.mains[j]], d: r.res[j].map(x => x.length), n: 0, un: null }], vus = new Set();
  for (let q = 0; q < file.length && q < 2500; q++) {
    const e = file[q]; if (e.un && but(e)) return e.un;
    const S = [...QUATRE.filter(i => e.d[i]).map(i => [res(i), r.res[j][i][e.d[i] - 1]]), ...e.m.map(c => [c, c])];
    for (const [s, c] of S) { const v = V(c); if (!v && e.n >= jok) continue;
      const hauts = new Set();
      for (const k of QUATRE) { if (v ? v !== e.h[k] + 1 : hauts.has(e.h[k])) continue; if (hauts.has(e.h[k])) continue; hauts.add(e.h[k]);
        const h = [...e.h], d = [...e.d]; h[k] = (h[k] + 1) % 12; if (s < 0) d[-2 - s]--;
        const m = s < 0 ? e.m : e.m.filter(x => x !== c), cle = [...h].sort() + '|' + m.map(V).sort() + '|' + d;
        if (vus.has(cle)) continue; vus.add(cle); file.push({ h, m, d, n: e.n + !v, un: e.un || ['p', s, k] }); } }
  }
  return null;
};
// Une pile de hauteur h aide-t-il le joueur suivant à jouer son talon ?
const aide = (G, j, h) => V(G.r.talons[(j + 1) % G.n].at(-1)) === h + 1;
const range = (G, j, niv) => { // Quelle carte garder pour plus tard, et sur quelle défausse.
  const r = G.r, m = r.mains[j]; let b = null, n = -Infinity;
  for (const c of m) for (const i of QUATRE) {
    const v = V(c), d = r.res[j][i], h = d.length ? V(d.at(-1)) : 0; let x = Math.random() * (niv ? .3 : 9);
    if (!v) x -= 40;
    if (niv) {
      x += !d.length ? 2 : h === v + 1 ? 7 : h === v ? 5 : h > v ? 2.5 - (h - v) * .3 : -2 - (v - h) * .3;
      if (d.length && !h) x -= 20;
      x += v * .12 + (m.filter(y => V(y) === v).length > 1 ? 1 : 0);
    }
    if (x > n) { n = x; b = ['d', c, i]; }
  }
  return b;
};
const robot = (G, j, niv) => {
  const r = G.r, c = source(r, j, TALON), K = cibles(r, c), bas = k => -r.piles[k].length;
  if (K.length) return ['p', TALON, meilleur(K, k => niv && aide(G, j, r.piles[k].length + 1) ? -50 : bas(k))];
  const t = V(c), joks = r.mains[j].filter(x => !V(x)).length + r.res[j].flat().filter(x => !V(x)).length;
  // Bien dépenser ses jokers fait presque toute la différence : les niveaux plus faciles en oublient.
  const jok = niv > 1 || Math.random() < .3 * niv ? 2 : 0;
  if (niv || Math.random() < .45) for (let n = 0; n <= Math.min(joks, jok); n++) { const a = chemin(r, j, n, e => e.h.includes(t - 1)); if (a) return a; }
  if (niv) { const a = chemin(r, j, 0, e => !e.m.length); if (a) return a; }
  const S = cartesJouables(r, j).filter(s => V(source(r, j, s))), sec = !r.pioche.length;
  for (const s of S) {
    const k = cibles(r, source(r, j, s))[0], h = r.piles[k].length + 1;
    if (niv ? sec || !aide(G, j, h % 12) && (s > 0 || r.res[j][-2 - s].length === 1) : s > 0 && Math.random() < .6) return ['p', s, k];
  }
  if (r.mains[j].length) return range(G, j, niv);
  const s = cartesJouables(r, j)[0]; return s === undefined ? ['f'] : ['p', s, cibles(r, source(r, j, s))[0]];
};

// ---------- Dessin ----------
// Une couleur par groupe de quatre nombres, grand numéro au centre, rappel dans les coins pour lire les défausses étalées.
const ton = v => 'mt' + Math.ceil(v / 4);
const degres = '<svg class="deg" viewBox="0 0 48 36" preserveAspectRatio="none" aria-hidden="true"><path d="M0 36V30H8V24H16V18H24V12H32V6H40V0H48V36Z"/></svg>';
// v : le nombre que remplace un joker une fois posé.
const carte = (c, k = '', attr = '', v = V(c)) => { const t = /data-[aus]=/.test(attr) ? 'button' : 'div', j = !V(c), x = v || '★';
  return `<${t} class="carte mx ${j ? 'mt0' : ton(v)} ${k}" data-k="m${c}" ${t === 'div' ? 'role="img"' : ''} ${attr} aria-label="${j ? 'Joker' + (v ? ', vaut ' + v : '') : v}">${degres}<i>${x}</i><b>${x}</b>${j ? '<em>Joker</em>' : ''}<i class="bas2">${x}</i></${t}>`; };
const fond = (c, v = V(c)) => `<div class="carte mx dessous ${V(c) ? ton(v) : 'mt0'}" aria-hidden="true">${degres}<i>${v || '★'}</i><b>${v || '★'}</b></div>`;
const vide = (k, attr, nom, n = '') => { const t = attr ? 'button' : 'div'; return `<${t} class="carte vide ${k}" ${attr} aria-label="${nom}">${n}</${t}>`; };
const vue = X => {
  const { G, r, moi, U, monTour, cache } = X, fin = r.phase === 'fin', bouge = monTour && !cache;
  const sel = bouge && U.s !== undefined && source(r, moi, U.s) !== undefined ? U.s : null, cs = sel === null ? undefined : source(r, moi, sel), ou = cs === undefined ? [] : cibles(r, cs);
  // Une carte venue de la main d'un autre joueur part de son panneau.
  const de = c => c === r.der && r.par !== undefined && r.par !== moi ? `data-de="j${r.par}"` : '';
  const adv = j => { const t = r.talons[j]; return `<div class="petite ${!fin && r.tour === j ? 'actif' : ''}" data-anc="j${j}"><span class="tt">${X.tete(j, 0)}<span class="nom">${X.nom(j)}</span><span class="nb" aria-label="${t.length} cartes au talon">${t.length}</span></span><div class="g5"><div class="paquet">${t.length ? carte(t.at(-1)) : '<div class="carte vide"></div>'}</div>${r.res[j].map(d => d.length ? carte(d.at(-1), d.at(-1) === r.der ? 'der' : '', de(d.at(-1))) : '<div class="carte vide"></div>').join('')}</div></div>`; };
  const unique = K => new Set(K.map(k => r.piles[k].length)).size === 1;
  const pile = (p, k) => { const a = ou.includes(k) ? act(['p', sel, k]) : '', c = p.at(-1), n = p.length;
    return `<div class="col ${n > 1 ? 'epais' : ''}" data-p="p${k}">${n > 1 ? fond(p[n - 2], n - 1) : ''}${n ? carte(c, `${a ? 'oui' : ''} ${c === r.der ? 'der' : ''}`, a + de(c), n) : vide(a ? 'oui' : '', a, 'Pile vide, attend un 1', '<b>1</b><em>ou ★</em>')}${r.fait?.k === k ? carte(r.fait.c, 'fait', de(r.fait.c), 12) : ''}</div>`; };
  // Toucher le talon ou une défausse joue la carte quand il n'y a qu'un endroit possible ; toucher deux fois une carte de la main aussi.
  const prise = (s, c) => { if (!bouge) return ''; const K = cibles(r, c), g = `data-s="${s}" `; return !K.length ? '' : g + (unique(K) && (s < 0 || sel === s) ? act(['p', s, K[0]]) : `data-u="s" data-v="${sel === s ? -9 : s}"`); };
  const T = r.talons[moi], at = T.length ? prise(TALON, T.at(-1)) : '', montre = G.n > 4 ? 3 : 4;
  const defausse = (d, i) => { const a = sel > 0 ? act(['d', sel, i]) : d.length ? prise(res(i), d.at(-1)) : '', k = `${a ? 'oui' : ''} ${sel === res(i) ? 'choisie' : ''}`, L = d.slice(-montre), plus = d.length - L.length;
    return `<div class="col cascade" data-p="d${i}">${L.length ? L.map((c, n) => `<div class="cran" style="--i:${n}">${n < L.length - 1 ? fond(c) + (plus && !n ? `<span class="plus">+${plus}</span>` : '') : carte(c, k, a)}</div>`).join('') : vide(k, a, 'Défausse vide')}</div>`; };
  const table = `<div class="grilles q3">${X.autres.map(adv).join('')}</div>
<div class="etages centre m${montre}"><p>${r.piles.some(p => !p.length) ? G.n > 4 ? 'Pile vide : d’abord un 1 ou un joker' : 'Au centre : une pile vide commence par un 1 ou un joker' : G.n > 4 ? 'Le nombre suivant, ou un joker' : 'Au centre : toujours le nombre suivant, ou un joker'}</p><div class="col epais"><div class="carte dosm" data-anc="pioche" role="img" aria-label="Pioche"><em>Pioche</em></div></div>${r.piles.map(pile).join('')}</div>
<div class="etages miens m${montre}"><div><p>Talon ${T.length}</p><div class="col paquet ${T.length > 1 ? 'epais' : ''}">${T.length ? carte(T.at(-1), `${at ? 'oui' : ''} ${sel === TALON ? 'choisie' : ''}`, at) : vide('', '', 'Talon vide')}</div></div><div><p>${sel > 0 ? 'Défausser ici termine le tour' : passeNom(X)}</p><div class="quatre4">${r.res[moi].map(defausse).join('')}</div></div></div>`;
  const M = [...r.mains[moi]].sort((a, b) => (V(a) || 13) - (V(b) || 13) || a - b), mil = (M.length - 1) / 2;
  const main = fin ? '' : M.length ? `<div class="poignee">${M.map((c, i) => { const place = `style="--a:${(i - mil) * 3}deg;--h:${(i - mil) ** 2 * 1.6}px"`; return cache ? `<div class="carte dosm" ${place}></div>` : carte(c, sel === c ? 'choisie' : '', `${place} data-de="pioche" ${bouge ? prise(c, c) || `data-s="${c}" data-u="s" data-v="${sel === c ? -9 : c}"` : ''}`); }).join('')}</div>` : monTour ? `<button class="go" ${act(['f'])}>Passer</button>` : '';
  let etat = X.dit(r.info);
  if (monTour) etat = sel > 0 ? ou.length ? 'Touchez une pile au centre, ou une défausse pour finir votre tour' : 'Touchez une défausse : votre tour sera fini' : sel !== null ? 'Touchez la pile de votre choix' : at ? 'À vous : la carte de votre talon peut partir' : cartesJouables(r, moi).length ? 'À vous : posez vos cartes au centre' : r.piles.every(p => !p.length) ? 'Ni 1 ni joker : défaussez une carte pour passer la main' : 'Rien à poser : défaussez une carte de votre main';
  else if (!etat && !fin) etat = `${X.nom(r.tour)} réfléchit`;
  if (r.bloque) etat = 'Plus personne ne pouvait jouer : défausses mélangées, nouvelle carte sur chaque talon';
  return { table, main, etat };
};
const passeNom = X => X.passe ? 'Défausses' : 'Vos défausses';

JEUX.marche = {
  id: 'marche', nom: 'Quatre à Quatre', esprit: 'Skip-Bo', accroche: 'Quatre piles à monter de 1 à 12, un nombre après l’autre. Le premier qui vide son talon gagne la manche.',
  min: 2, max: 6, n0: 3, sens: 1, secret: true, f0: 1, fins: [{ t: 'm', n: 1, c: 10, lib: '1 manche courte' }, { t: 'm', n: 1 }, { t: 's', n: 500 }],
  debut, applique, robot, vue, PAQUET, cartesJouables, peut, refus,
  masque: (r, j) => { r.pioche = r.pioche.map(() => 0); r.mains = r.mains.map((m, k) => k === j ? m : m.map(() => 0)); r.talons = r.talons.map(t => t.map((c, i) => i === t.length - 1 ? c : 0)); },
  attend: G => G.r.phase === 'tour' ? [G.r.tour] : [],
  auto: () => null,
  regles: `<p>Le but : vider son talon avant les autres.</p><ul>
<li><b>Au départ,</b> chacun reçoit un talon de 30 cartes, ou 20 à partir de cinq joueurs. Seule la carte du dessus est visible. La manche courte se joue avec 10 cartes.</li>
<li><b>À votre tour,</b> votre main est complétée à 5 cartes. Posez ensuite autant de cartes que vous voulez sur les quatre piles du centre.</li>
<li><b>Les piles du centre</b> commencent toujours par un 1 ou un joker, jamais par une autre carte, et montent un par un jusqu’à 12. Une pile terminée s’en va et laisse sa place.</li>
<li><b>D’où viennent les cartes ?</b> De votre main, du dessus de votre talon ou du dessus de vos quatre défausses. Pensez d’abord au talon : c’est lui qui fait gagner.</li>
<li><b>Le joker</b> remplace n’importe quel nombre. Il y en a 18.</li>
<li><b>Main vide ?</b> Vous piochez 5 nouvelles cartes et continuez.</li>
<li><b>Pour finir,</b> mettez une carte de votre main sur une de vos quatre défausses. Seule celle du dessus pourra être rejouée.</li>
<li><b>Les gestes.</b> Glissez les cartes avec le doigt, ou touchez la carte puis l’endroit où la poser. Toucher le talon joue sa carte directement.</li>
<li><b>Tout est bloqué ?</b> C’est très rare. Les défausses refont alors une pioche, et la carte visible de chaque talon passe dessous.</li>
<li><b>Les points.</b> Celui qui vide son talon marque 25 points, plus 5 par carte restée dans les talons des autres. La partie d’origine se joue en 500 points.</li></ul>`
};
}
