// Septième Ciel : retourner des cartes sans doublon, règles du Flip 7.
{
const STOP = 20, TROIS = 21, CHANCE = 22, FOIS2 = 30; // 32 à 40 : bonus +2 à +10.
const NOMS = { 20: 'Orage', 21: 'Rafale', 22: 'Parachute', 30: '×2' };
const libelle = v => v < 13 ? v : NOMS[v] || '+' + (v - 30);
// 94 cartes : un 0, un 1, deux 2… douze 12 ; trois de chaque action ; six bonus.
const PAQUET = [0]; for (let v = 1; v <= 12; v++) for (let k = 0; k < v; k++) PAQUET.push(v);
for (const a of [STOP, TROIS, CHANCE]) PAQUET.push(a, a, a);
PAQUET.push(FOIS2, 32, 34, 36, 38, 40);

const chiffres = l => l.map(i => PAQUET[i]).filter(v => v < 13);
const score = l => { const c = chiffres(l), v = l.map(i => PAQUET[i]); return somme(c) * (v.includes(FOIS2) ? 2 : 1) + somme(v.filter(x => x > FOIS2).map(x => x - 30)) + (c.length >= 7 ? 15 : 0); };
const actifs = r => serie(r.l.length).filter(j => r.e[j] === 0); // e : 0 en jeu, 1 à l'abri, 2 tombé.
const aChance = (r, j) => r.l[j].some(i => PAQUET[i] === CHANCE);

const debut = G => {
  G.pioche ||= melange(serie(94)); G.defausse ||= []; // Le paquet n'est pas remélangé entre deux manches.
  const d = (G.d0 + G.manche) % G.n;
  G.r = { l: serie(G.n).map(() => []), e: Array(G.n).fill(0), file: serie(G.n).map(k => ({ t: 'c', j: (d + k + 1) % G.n })), cote: [], tour: d, phase: 'auto', der: null, info: null, pts: Array(G.n).fill(0), donne: true };
};
const tire = G => { if (!G.pioche.length) { G.pioche = melange(G.defausse); G.defausse = []; } return G.pioche.pop(); };

const fin = G => {
  const r = G.r; r.pts = r.l.map((l, j) => r.e[j] === 2 ? 0 : score(l)); r.phase = 'fin'; r.file = [];
  G.defausse.push(...r.l.flat(), ...r.cote.map(x => x.i)); r.cote = [];
};
const suite = G => { // File vide : au joueur suivant encore en jeu.
  const r = G.r; r.donne = false;
  if (!actifs(r).length) return fin(G);
  do r.tour = (r.tour + 1) % G.n; while (r.e[r.tour]);
  r.phase = 'tour';
};
const cibles = (r, i) => PAQUET[i] === CHANCE ? actifs(r).filter(k => !aChance(r, k)) : actifs(r);
const demande = (G, j, i) => { // Le joueur j a tiré une action à attribuer.
  const r = G.r, L = cibles(r, i);
  if (!L.length) { G.defausse.push(i); return; }
  if (L.length === 1) return donne(G, j, i, L[0]);
  r.phase = 'cible'; r.action = { j, i };
};
const donne = (G, j, i, k) => {
  const r = G.r, v = PAQUET[i]; r.phase = 'auto';
  if (v === CHANCE) { r.l[k].push(i); r.info = [k, 'reçoit un parachute', 'recevez un parachute']; return; }
  G.defausse.push(i); r.der = { j: k, i, a: true };
  if (v === STOP) { r.e[k] = 1; r.info = [k, `est arrêté par l’orage avec ${pt(score(r.l[k]))}`, `êtes arrêté par l’orage avec ${pt(score(r.l[k]))}`]; }
  else { r.info = [k, 'prend une rafale de 3 cartes', 'prenez une rafale de 3 cartes']; r.file.unshift({ t: 'c', j: k, x: 1 }, { t: 'c', j: k, x: 1 }, { t: 'c', j: k, x: 1 }, { t: 'fin3', j: k }); }
};
const recoit = (G, t) => {
  const r = G.r, j = t.j; if (r.e[j]) return;
  const i = tire(G), v = PAQUET[i]; r.der = { j, i }; r.info = [j, `tire ${libelle(v)}`, `tirez ${libelle(v)}`];
  if (v === STOP || v === TROIS || v === CHANCE && aChance(r, j)) { if (t.x && v !== CHANCE) r.cote.push({ j, i }); else demande(G, j, i); return; }
  if (v < 13 && chiffres(r.l[j]).includes(v)) {
    const p = r.l[j].findIndex(x => PAQUET[x] === CHANCE);
    if (p >= 0) { G.defausse.push(i, r.l[j][p]); r.l[j].splice(p, 1); r.der.a = true; r.info = [j, `tire un deuxième ${v}, le parachute s’ouvre`, `tirez un deuxième ${v}, votre parachute s’ouvre`]; return; }
    r.l[j].push(i); r.e[j] = 2; r.info = [j, `tire un deuxième ${v} et tombe`, `tirez un deuxième ${v} et tombez`]; return;
  }
  r.l[j].push(i);
  if (chiffres(r.l[j]).length === 7) { r.info = [j, 'atteint le septième ciel : +15', 'atteignez le septième ciel : +15']; r.sept = j; fin(G); }
};
const avance = G => {
  const r = G.r, t = r.file.shift();
  if (!t) return suite(G);
  if (t.t === 'c') return recoit(G, t);
  if (t.t === 'a') return r.e[t.j] === 2 ? G.defausse.push(t.i) : demande(G, t.j, t.i);
  // Fin d'une rafale : les actions mises de côté prennent effet, sauf si le joueur est tombé.
  const l = r.cote.filter(x => x.j === t.j); r.cote = r.cote.filter(x => x.j !== t.j);
  if (r.e[t.j] === 2) G.defausse.push(...l.map(x => x.i)); else r.file.unshift(...l.map(x => ({ t: 'a', ...x })));
};
const applique = (G, j, a) => {
  const r = G.r;
  if (r.phase === 'cible') { if (a[0] !== 'c' || j !== r.action.j || !cibles(r, r.action.i).includes(a[1])) return false; donne(G, j, r.action.i, a[1]); return true; }
  if (r.phase !== 'tour' || j !== r.tour) return false;
  if (a[0] === 't') { r.phase = 'auto'; recoit(G, { j }); return true; }
  if (a[0] === 's' && r.l[j].length) { r.e[j] = 1; r.phase = 'auto'; r.der = null; r.info = [j, `s’arrête à ${pt(score(r.l[j]))}`, `vous arrêtez à ${pt(score(r.l[j]))}`]; return true; }
  return false;
};

// Risque de doublon. compte = vrai : tient compte de toutes les cartes déjà vues.
const risque = (G, j, compte) => {
  const vues = new Set(compte ? [...G.defausse, ...G.r.l.flat(), ...G.r.cote.map(x => x.i)] : G.r.l[j]), mien = chiffres(G.r.l[j]);
  let n = 0, d = 0; PAQUET.forEach((v, i) => { if (!vues.has(i)) { n++; if (mien.includes(v)) d++; } });
  return n ? d / n : 0;
};
const robot = (G, j, niv) => {
  const r = G.r, s = score(r.l[j]), T = totaux(G);
  if (r.phase === 'cible') {
    const L = cibles(r, r.action.i), v = PAQUET[r.action.i], autres = L.filter(k => k !== j);
    if (niv === 0) return ['c', (autres.length ? autres : L)[hasard(autres.length || L.length)]];
    if (v === CHANCE) return ['c', meilleur(L, k => -T[k] - score(r.l[k]))];
    if (v === TROIS) return ['c', meilleur(L, k => k === j ? chiffres(r.l[k]).length <= 1 && !aChance(r, k) ? 1 : -9 : aChance(r, k) ? -3 : risque(G, k, true) * 6 + T[k] / 200 - .5)];
    return ['c', meilleur(L, k => k === j ? -99 : T[k] / 4 + (chiffres(r.l[k]).length < 5 ? 12 - score(r.l[k]) * .5 : 20))];
  }
  if (!r.l[j].length || aChance(r, j)) return ['t'];
  if (niv === 0) return [s < 12 + hasard(18) ? 't' : 's'];
  const p = risque(G, j, niv === 2), k = chiffres(r.l[j]).length, double = r.l[j].some(i => PAQUET[i] === FOIS2) ? 2 : 1;
  let gain = 6.5 * double + (k === 6 ? 15 : k === 5 ? 4 : 0);
  if (niv === 2) { // Si un adversaire est sur le point de gagner la partie, il faut prendre des risques.
    const menace = Math.max(...T.map((t, x) => x === j || r.e[x] === 2 ? 0 : t + score(r.l[x])));
    if (G.fin.t === 's' && menace >= G.fin.n && T[j] + s < menace) return ['t'];
    if (G.fin.t === 's' && T[j] + s >= G.fin.n && T[j] + s > menace + 15) return ['s'];
  }
  return [(1 - p) * gain > p * s ? 't' : 's'];
};

// ---------- Dessin ----------
const IC = {
  20: '<path d="M10 22a7 7 0 0 1 1-14a9 9 0 0 1 17-1a7 7 0 0 1 2 15Z" fill="#e8ecff"/><path d="M22 17L14 28H20L17 38L28 25H21Z" fill="#ffe14d"/>',
  21: '<g fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"><path d="M4 13H26a5 5 0 1 0-5-6M4 21H33M4 29H24a5 5 0 1 1-5 6"/></g>',
  22: '<path d="M3 19Q5 3 20 3Q35 3 37 19Q31 14 26 19Q20 14 14 19Q9 14 3 19Z" fill="#ff5d7a"/><path d="M4 19L18 33M36 19L22 33M14 19L19 32M26 19L21 32" stroke="#fff" stroke-width="1.6"/><rect x="16" y="31" width="8" height="7" rx="2" fill="#fff"/>'
};
const icone = v => `<svg viewBox="0 0 40 40" aria-hidden="true">${IC[v]}</svg>`;
const carte = (i, k = '', attr = '') => { const v = PAQUET[i], a = v >= 20 && v < 30; return `<div class="carte ci ${v < 13 ? 'c' + v : a ? 'cact' : 'cbon'} ${k}" data-k="s${i}" role="img" ${attr} aria-label="${libelle(v)}">${a ? icone(v) + `<em>${NOMS[v]}</em>` : `<b>${libelle(v)}</b>`}</div>`; };
const range = l => [...l].sort((a, b) => PAQUET[a] - PAQUET[b]);

const vue = X => {
  const { G, r, moi, monTour } = X, cible = monTour && r.phase === 'cible' ? cibles(r, r.action.i) : null, finie = r.phase === 'fin';
  const etatJ = j => r.e[j] === 2 ? 'tombé' : r.e[j] ? 'à l’abri' : '';
  const ligne = j => { const b = cible?.includes(j), t = b ? 'button' : 'div', act2 = !finie && (r.phase === 'cible' ? r.action.j : r.phase === 'tour' ? r.tour : r.der?.j) === j;
    return `<${t} class="ligne e${r.e[j]} ${act2 ? 'actif' : ''} ${b ? 'visee' : ''}" ${b ? act(['c', j]) : ''} data-anc="j${j}">${X.tete(j, r.e[j] === 2 ? 40 : 0)}<span class="qui"><span class="nom">${X.nom(j)}</span><span class="pt">${etatJ(j)}</span></span><span class="puces">${range(r.l[j]).map(i => carte(i, 'jeton' + (r.e[j] === 2 && r.der?.i === i ? ' fatale' : ''), 'data-de="pioche"')).join('')}</span><strong>${r.e[j] === 2 ? 0 : score(r.l[j])}</strong></${t}>`; };
  const d = r.der && !finie ? r.der : null;
  const table = `<div class="lignes">${X.autres.map(ligne).join('')}</div><div class="tapis ciel"><div class="carte dosc" data-anc="pioche" role="img" aria-label="Pioche"><b>7</b><em>${G.pioche.length}</em></div>${d ? carte(d.i, 'grande', `data-de="pioche"`).replace(/data-k="s(\d+)"/, 'data-k="g$1"') : ''}${cible ? `<p class="bulle">À qui donnez-vous ${{ 20: 'l’orage ? Il arrête un joueur, qui garde ses points.', 21: 'la rafale ? Elle fait tirer 3 cartes.', 22: 'ce parachute ?' }[PAQUET[r.action.i]]}</p>` : ''}</div>`;
  const n = new Set(chiffres(r.l[moi])).size, s = r.e[moi] === 2 ? 0 : score(r.l[moi]);
  const main = `<div class="monciel e${r.e[moi]}" data-anc="j${moi}"><div class="echelle" aria-label="${n} cartes différentes sur 7">${serie(7).map(k => `<i class="${k < n ? 'plein' : ''}"></i>`).join('')}<span>${r.e[moi] ? etatJ(moi) + ', ' : ''}${pt(s)}</span></div><div class="mescartes">${range(r.l[moi]).map(i => carte(i, r.e[moi] === 2 && r.der?.i === i ? 'fatale' : '', 'data-de="pioche"')).join('') || '<p>Vos cartes arrivent ici.</p>'}</div>
${finie ? '' : cible?.includes(moi) ? `<button class="go" ${act(['c', moi])}>Pour moi</button>` : `<div class="duo"><button class="go" ${act(['t'])} ${monTour && r.phase === 'tour' ? '' : 'disabled'}>Encore une</button><button class="vert" ${act(['s'])} ${monTour && r.phase === 'tour' && r.l[moi].length ? '' : 'disabled'}>Je m’arrête</button></div>`}</div>`;
  let etat = X.dit(r.info);
  if (monTour && r.phase === 'tour') etat = r.l[moi].length ? `À vous : encore une carte, ou vous gardez ${pt(s)} ?` : 'À vous : tirez une carte';
  else if (monTour && cible) etat = `Vous avez tiré ${NOMS[PAQUET[r.action.i]].toLowerCase()} : touchez un joueur`;
  else if (r.phase === 'tour') etat = `${X.nom(r.tour)} réfléchit`;
  return { table, main, etat };
};

JEUX.ciel = {
  id: 'ciel', nom: 'Septième Ciel', esprit: 'Flip 7', accroche: 'Encore une carte, ou on s’arrête ? Un doublon et c’est la chute. Sept cartes différentes, et c’est le septième ciel.',
  min: 3, max: 8, n0: 4, sens: 1, departage: true, f0: 1, fins: [{ t: 's', n: 100 }, { t: 's', n: 200 }],
  debut, applique, robot, vue, PAQUET, score,
  masque: (r, j, G) => { G.pioche = G.pioche.map(() => 0); },
  attend: G => G.r.phase === 'tour' ? [G.r.tour] : G.r.phase === 'cible' ? [G.r.action.j] : [],
  auto: G => G.r.phase === 'auto' ? { ms: G.r.donne ? 520 : 1050, f: () => avance(G) } : null,
  regles: `<p>Le but : marquer le plus de points, en 200 points dans la règle d’origine.</p><ul>
<li><b>À votre tour,</b> tirez une carte de plus, ou arrêtez-vous et gardez vos points.</li>
<li><b>Le doublon.</b> Un chiffre que vous avez déjà : vous tombez et la manche vous rapporte 0. Il y a douze 12, onze 11, et ainsi de suite jusqu’à un seul 1 et un seul 0.</li>
<li><b>Le septième ciel.</b> Sept chiffres différents : +15 points et la manche s’arrête pour tout le monde.</li>
<li><b>Orage</b> arrête un joueur, qui garde ses points. <b>Rafale</b> fait tirer 3 cartes de suite. <b>Parachute</b> sauve d’un doublon, un seul par joueur.</li>
<li><b>Les points.</b> La somme des chiffres, doublée par ×2, puis les bonus de +2 à +10, puis les 15 points du septième ciel.</li>
<li><b>Égalité en tête</b> à la fin : on joue une manche de plus.</li></ul>`
};
}
