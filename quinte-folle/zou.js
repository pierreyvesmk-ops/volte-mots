// Zou : se défausser le premier, règles du Uno.
{
const COUL = ['rose', 'orange', 'turquoise', 'violet'];
const PASSE = 10, SENS = 11, DEUX = 12, JOKER = 13, QUATRE = 14;
// 108 cartes : par couleur, un 0, deux de chaque de 1 à 9, deux de chaque action ; 4 jokers et 4 jokers +4.
const C = [];
for (let c = 0; c < 4; c++) for (let v = 0; v <= DEUX; v++) for (let k = 0; k < (v ? 2 : 1); k++) C.push({ c, v });
for (let k = 0; k < 4; k++) C.push({ c: 4, v: JOKER }, { c: 4, v: QUATRE });
const valeur = i => C[i].v < 10 ? C[i].v : C[i].v < JOKER ? 20 : 50;
const nom = i => { const { c, v } = C[i]; return v === JOKER ? 'joker' : v === QUATRE ? 'joker +4' : `${v < 10 ? v : { 10: 'passe', 11: 'changement de sens', 12: '+2' }[v]} ${COUL[c]}`; };
const tri = m => m.sort((a, b) => a - b);
const jouable = (r, i) => { const x = C[i], t = C[r.tas.at(-1)]; return x.c === 4 || x.c === r.coul || t.c < 4 && x.v === t.v; };
const suivant = (G, k = 1) => (G.r.tour + G.r.sens * k + G.n * 2) % G.n;

const pioche = (G, j, k) => {
  const r = G.r; let n = 0;
  while (n < k) {
    if (!r.pioche.length) { const t = r.tas.pop(); r.pioche = melange(r.tas); r.tas = [t]; if (!r.pioche.length) break; }
    r.mains[j].push(r.pioche.pop()); n++;
  }
  tri(r.mains[j]);
  return n;
};
const cartes = n => n + (n > 1 ? ' cartes' : ' carte');

const debut = G => {
  const d = (G.d0 + G.manche) % G.n, p = melange(serie(108));
  const r = G.r = { mains: serie(G.n).map(() => tri(p.splice(0, 7))), sens: 1, tour: d, phase: 'tour', tiree: -1, info: null, pts: Array(G.n).fill(0) };
  while (C[p.at(-1)].v === QUATRE) p.unshift(p.pop()); // Un +4 retourné au départ est remis dans la pioche.
  r.tas = [p.pop()]; r.pioche = p;
  const t = C[r.tas[0]], s = suivant(G); r.coul = t.c;
  if (t.v === PASSE) { r.info = [s, 'passe son tour', 'passez votre tour']; r.tour = suivant(G, 2); }
  else if (t.v === DEUX) { pioche(G, s, 2); r.info = [s, 'pioche 2 cartes et passe', 'piochez 2 cartes et passez']; r.tour = suivant(G, 2); }
  else if (t.v === SENS) r.sens = -1; // Le donneur commence, dans l'autre sens.
  else r.tour = s;
  if (t.c === 4) r.phase = 'couleur';
};

const finit = (G, j) => {
  const r = G.r;
  if (r.mains[j].length) return false;
  r.pts = r.mains.map(() => 0); r.pts[j] = somme(r.mains.flat().map(valeur));
  r.info = [j, 'n’a plus de cartes', 'n’avez plus de cartes', `: +${r.pts[j]}`]; r.phase = 'fin'; r.gagnant = j;
  return true;
};

const effet = G => {
  const r = G.r, j = r.tour, v = C[r.tas.at(-1)].v, s = suivant(G);
  r.phase = 'tour'; r.tiree = -1;
  if (v === QUATRE) { r.phase = 'defi'; r.vise = s; return; }
  if (v === DEUX) { const n = pioche(G, s, 2); r.info = [s, `pioche ${cartes(n)} et passe`, `piochez ${cartes(n)} et passez`]; r.tour = suivant(G, 2); }
  else if (v === PASSE) { r.info = [s, 'passe son tour', 'passez votre tour']; r.tour = suivant(G, 2); }
  else if (v === SENS) { r.sens *= -1; if (G.n > 2) r.tour = suivant(G); else r.info = [s, 'passe son tour', 'passez votre tour']; } // À deux, changer de sens fait rejouer.
  else r.tour = s;
  finit(G, j);
};

const applique = (G, j, a) => {
  const r = G.r, m = r.mains[j];
  if (a[0] === 'z' && r.phase === 'zou' && r.zou.j === j && !r.zou.dit) { r.zou.dit = true; r.info = [j, 'crie Zou !', 'criez Zou !']; return true; }
  if (a[0] === 'c' && r.phase === 'zou' && r.zou.j !== j && !r.zou.dit) { puni(G); return true; }
  if (r.phase === 'defi') {
    if (a[0] !== 'd' || j !== r.vise) return false;
    const x = r.tour;
    if (!a[1]) { const n = pioche(G, j, 4); r.info = [j, `pioche ${cartes(n)} et passe`, `piochez ${cartes(n)} et passez`]; r.tour = suivant(G, 2); }
    else if (r.bluff) { const n = pioche(G, x, 4); r.info = [x, `bluffait et pioche ${cartes(n)}`, `bluffiez et piochez ${cartes(n)}`]; r.tour = j; }
    else { const n = pioche(G, j, 6); r.info = [j, `s’est trompé et pioche ${cartes(n)}`, `vous êtes trompé et piochez ${cartes(n)}`]; r.tour = suivant(G, 2); }
    r.phase = 'tour'; finit(G, x);
    return true;
  }
  if (j !== r.tour) return false;
  if (r.phase === 'couleur' && a[0] === 'k' && a[1] >= 0 && a[1] < 4) { r.coul = a[1]; r.phase = 'tour'; return true; }
  if (r.phase === 'tour' && a[0] === 'p') {
    const avant = [...m];
    if (!pioche(G, j, 1)) { r.tour = suivant(G); return true; }
    const neuve = m.find(i => !avant.includes(i));
    r.info = [j, 'pioche', 'piochez'];
    if (jouable(r, neuve)) { r.tiree = neuve; r.phase = 'piochee'; } else r.tour = suivant(G);
    return true;
  }
  if (r.phase === 'piochee' && a[0] === 'g') { r.phase = 'tour'; r.tiree = -1; r.info = [j, 'garde la carte piochée', 'gardez la carte piochée']; r.tour = suivant(G); return true; }
  if (a[0] !== 'j' || !['tour', 'piochee'].includes(r.phase) || !m.includes(a[1]) || !jouable(r, a[1]) || r.phase === 'piochee' && a[1] !== r.tiree) return false;
  const x = C[a[1]]; if (x.c === 4 && !(a[2] >= 0 && a[2] < 4)) return false;
  r.bluff = x.v === QUATRE && m.some(i => C[i].c === r.coul);
  m.splice(m.indexOf(a[1]), 1); r.tas.push(a[1]); r.par = j; r.avantCoul = r.coul; r.coul = x.c === 4 ? a[2] : x.c; r.info = null;
  if (m.length === 1) { r.phase = 'zou'; r.zou = { j, dit: !G.humains[j] && Math.random() > [.35, .15, .05][G.niveau] }; if (r.zou.dit) r.info = [j, 'crie Zou !', '']; }
  else effet(G);
  return true;
};
const puni = G => { const r = G.r, j = r.zou.j; pioche(G, j, 2); effet(G); r.info = [j, 'a oublié Zou et pioche 2 cartes', 'avez oublié Zou et piochez 2 cartes']; };

const nb = (m, c) => m.filter(i => C[i].c === c).length;
const robot = (G, j, niv) => {
  const r = G.r, m = r.mains[j], coul = l => meilleur(serie(4), c => nb(l, c) + Math.random() * .5);
  if (r.phase === 'defi') return ['d', niv && Math.random() < .08 + .03 * r.mains[r.tour].length ? 1 : 0];
  if (r.phase === 'couleur') return ['k', coul(m)];
  const L = (r.phase === 'piochee' ? [r.tiree] : m).filter(i => jouable(r, i));
  const honnete = !nb(m, r.coul), bluff = niv === 1 && Math.random() < .12;
  const ok = L.filter(i => C[i].v !== QUATRE || honnete || bluff);
  if (!ok.length) return [r.phase === 'piochee' ? 'g' : 'p'];
  const presse = r.mains[suivant(G)].length <= 2, fin = Math.min(...r.mains.map((x, i) => i === j ? 99 : x.length)) <= 2;
  const i = niv === 0 || niv === 1 && Math.random() < .15 ? ok[hasard(ok.length)] : meilleur(ok, i => {
    const x = C[i], reste = m.filter(y => y !== i);
    if (x.c === 4) return m.length <= 2 ? 30 : presse && x.v === QUATRE ? 40 : fin && niv === 2 ? 18 : -10;
    return nb(reste, x.c) * 1.5 + valeur(i) * (niv === 2 && fin ? .8 : .25) + (x.v >= 10 && presse ? 22 : 0) + Math.random();
  });
  return C[i].c === 4 ? ['j', i, coul(m.filter(y => y !== i))] : ['j', i];
};

const auto = G => {
  const r = G.r;
  if (r.phase !== 'zou') return null;
  if (r.zou.dit) return { ms: 900, f: () => effet(G) };
  return { ms: 3000, fixe: true, f: () => { if (G.humains[r.zou.j]) puni(G); else effet(G); } };
};

// ---------- Dessin ----------
const FORMES = ['<circle cx="20" cy="20" r="15"/>', '<path d="M20 4L37 34H3Z" stroke-width="4" stroke-linejoin="round"/>', '<rect x="6" y="6" width="28" height="28" rx="4"/>', '<path d="M13 3A10 10 0 0 1 20 6A10 10 0 0 1 34 20A10 10 0 0 1 20 34A10 10 0 0 1 6 20A10 10 0 0 1 13 3Z" transform="translate(0 1)"/>'];
const forme = (c, k = '') => `<svg class="${k}" viewBox="0 0 40 40" fill="currentColor" stroke="currentColor" stroke-width="0" aria-hidden="true">${FORMES[c]}</svg>`;
const quatre = k => `<span class="quatre ${k}">${serie(4).map(c => `<i class="z${c}">${forme(c)}</i>`).join('')}</span>`;
const SIGNES = { 10: '<svg class="z" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"><path d="M9 6V34M20 8L34 20L20 32"/></svg>', 11: '<svg class="z" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 14H32L24 6M34 27H8L16 35"/></svg>' };
const carte = (i, k = '', attr = '') => {
  const { c, v } = C[i], t = attr.includes('data-') ? 'button' : 'div', s = v < 10 ? v : v === DEUX ? '+2' : v === QUATRE ? '+4' : '';
  return `<${t} class="carte zo z${c} ${k}" data-k="z${i}" ${attr} aria-label="${nom(i)}">${s === '' ? '' : `<b>${s}</b>`}${v === PASSE || v === SENS ? `<b class="s">${SIGNES[v]}</b><span class="coeur">${forme(c)}<u>${SIGNES[v]}</u></span>` : c === 4 ? quatre(v === JOKER ? 'grand' : '') : `<span class="coeur">${forme(c)}<u>${s}</u></span><i class="b2">${s}</i>`}${c < 4 ? forme(c, 'f') : ''}</${t}>`;
};

const vue = X => {
  const { G, r, moi, U, monTour, cache } = X, fin = r.phase === 'fin', T = r.tas.at(-1);
  const adv = X.autres.map(j => `<div class="${r.tour === j && !fin ? 'actif' : ''}">${X.tete(j, j === r.gagnant ? 0 : fin ? 40 : 0)}<span class="nom">${X.nom(j)}</span><span class="paq" data-anc="j${j}" aria-label="${cartes(r.mains[j].length)}"><i></i>${r.mains[j].length}</span></div>`).join('');
  const zou = r.phase === 'zou' && !r.zou.dit && !(X.ligne && G.humains[r.zou.j] && r.zou.j !== moi), z = zou && G.humains[r.zou.j];
  const quiCrie = z ? r.zou.j : moi;
  const joker = U.joker >= 0 && monTour, choix = joker || monTour && r.phase === 'couleur';
  let centre;
  if (choix) {
    const nq = joker && C[U.joker].v === QUATRE && nb(r.mains[moi], r.coul);
    centre = `<div class="bulle"><h2>Quelle couleur ?</h2>${nq ? `<p>Vous avez encore du ${COUL[r.coul]} : c’est un bluff, ${X.nom(suivant(G))} peut le contester.</p>` : ''}<div class="couleurs">${COUL.map((x, c) => `<button class="z${c}" ${act(joker ? ['j', U.joker, c] : ['k', c])}>${forme(c)}${x}</button>`).join('')}</div>${joker ? '<button class="vert" data-u="joker" data-v="-1">Choisir une autre carte</button>' : ''}</div>`;
  } else if (monTour && r.phase === 'defi') {
    centre = `<div class="bulle"><h2>${X.nom(r.tour)} pose un +4</h2><p>Permis seulement sans carte ${COUL[r.avantCoul]} en main, et il lui reste ${cartes(r.mains[r.tour].length)}. Si c’est un bluff, ${X.nom(r.tour)} pioche les 4 cartes. Sinon, vous en piochez 6.</p><div class="duo"><button class="go" ${act(['d', 0])}>Piocher 4</button><button class="vert" ${act(['d', 1])}>Contester</button></div></div>`;
  } else centre = `<div class="tapis"><${monTour && r.phase === 'tour' ? `button ${act(['p'])}` : 'div'} class="carte dosz" data-anc="pioche" aria-label="Piocher">${forme(r.pioche.length % 4)}<em>Pioche</em></${monTour && r.phase === 'tour' ? 'button' : 'div'}>
<div class="tas z${r.coul}">${r.tas.length > 1 ? carte(r.tas.at(-2), 'sous').replace('data-k', 'data-x') : ''}${carte(T, 'dessus', `role="img" ${r.par >= 0 ? `data-de="j${r.par}"` : ''}`).replace(/^<button/, '<div').replace(/button>$/, 'div>')}</div>
<div class="demande"><span class="z${r.coul}">${forme(r.coul)}</span>${COUL[r.coul]}<svg viewBox="0 0 40 40" class="sens ${r.sens < 0 ? 'inv' : ''}" role="img" aria-label="Sens du jeu"><path d="M8 26A14 14 0 1 1 30 31M30 31L31 21M30 31L20 31" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div></div>
${zou ? `<button class="go cri" id="zou" data-j="${quiCrie}" ${act([z ? 'z' : 'c'])}>${z ? 'Zou !' : `${X.nom(r.zou.j)} a oublié Zou !`}</button>` : ''}
${monTour && r.phase === 'piochee' ? `<button class="vert" ${act(['g'])}>Garder la carte</button>` : ''}`;
  const m = r.mains[moi];
  const main = fin ? r.mains.map((x, j) => x.length ? `<div class="reste"><span>${X.nom(j)}</span>${x.map(i => carte(i, 'mini')).join('')}</div>` : '').join('')
    : X.rangs(m.map((i, k) => cache ? `<div class="carte dosz"></div>` : (() => { const ok = monTour && !choix && ['tour', 'piochee'].includes(r.phase) && jouable(r, i) && (r.phase === 'tour' || i === r.tiree); return carte(i, `${monTour && !choix ? ok ? 'oui' : 'non' : ''} ${i === U.joker ? 'choisie' : ''}`, `${C[i].c === 4 ? `data-u="joker" data-v="${i}" data-c='${JSON.stringify(['j', i])}'` : act(['j', i])} data-de="pioche" ${ok ? '' : 'disabled'}`); })()));
  let etat = X.dit(r.info);
  if (monTour) {
    const ouv = r.mains[moi].some(i => jouable(r, i)), t = r.phase === 'piochee' ? 'Jouez la carte piochée ou gardez-la' : r.phase === 'tour' ? ouv ? `À vous : ${COUL[r.coul]}${C[T].c < 4 ? C[T].v < 10 ? ', un ' + C[T].v : ', le même symbole' : ''} ou un joker` : 'Rien à jouer : piochez une carte' : 'À vous de choisir';
    etat = (etat ? etat + '. ' : '') + t;
  } else if (!etat && !fin) etat = r.phase === 'zou' ? '' : `${X.nom(r.phase === 'defi' ? r.vise : r.tour)} réfléchit`;
  const seul = choix || monTour && r.phase === 'defi'; // La question prend toute la place sur un petit écran.
  return { table: `${seul ? '' : `<div class="adv ${G.n === 4 || G.n === 7 ? 'p3' : ''}">${adv}</div>`}${centre}`, main, etat };
};

JEUX.zou = {
  id: 'zou', nom: 'Zou', esprit: 'Uno', accroche: 'Même couleur ou même chiffre : débarrassez-vous de tout, et criez Zou à l’avant-dernière carte.',
  min: 2, max: 8, n0: 4, sens: 1, secret: true, f0: 2, fins: [{ t: 'm', n: 1 }, { t: 's', n: 200 }, { t: 's', n: 500 }],
  debut, applique, robot, auto, vue, C, valeur, jouable,
  // Ce que le siège j a le droit de recevoir sur son téléphone.
  masque: (r, j) => { r.pioche = r.pioche.map(() => 0); delete r.bluff; if (r.phase !== 'fin') r.mains = r.mains.map((m, k) => k === j ? m : m.map(() => -1)); if (r.tour !== j) r.tiree = -1; },
  attend: G => { const r = G.r; return r.phase === 'defi' ? [r.vise] : ['tour', 'piochee', 'couleur'].includes(r.phase) ? [r.tour] : []; },
  regles: `<p>Le but : ne plus avoir de cartes avant les autres. Le plus de points gagne.</p><ul>
<li><b>À votre tour,</b> posez une carte de la couleur demandée, ou du même chiffre ou symbole que la carte du dessus. Sinon, piochez : si la carte convient, vous pouvez la jouer aussitôt.</li>
<li><b>Les actions.</b> +2 : le suivant pioche 2 cartes et passe. La flèche contre un mur : le suivant passe. Les deux flèches : on change de sens, et à deux joueurs vous rejouez.</li>
<li><b>Le joker</b> choisit la couleur. Le joker +4 fait aussi piocher 4 cartes, mais il n’est permis que si vous n’avez plus la couleur demandée.</li>
<li><b>Contester un +4.</b> Si c’était un bluff, son auteur pioche les 4 cartes. Sinon, celui qui conteste en pioche 6.</li>
<li><b>Zou !</b> Quand il vous reste une seule carte, touchez vite le bouton Zou, sinon vous en piochez 2. Un adversaire peut oublier aussi : dénoncez-le.</li>
<li><b>Les points.</b> Le gagnant marque les cartes restées chez les autres : le chiffre des cartes, 20 par action, 50 par joker. Partie en 500 points dans la règle d’origine.</li></ul>`
};
}
