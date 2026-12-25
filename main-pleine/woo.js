// Papawoo dans Quinte Folle : les règles et les adversaires viennent de moteur.js, inchangé.
{
const M = Moteur;
const FAM = ['pique', 'cœur', 'trèfle', 'carreau', 'Woo'], DE = ['de pique', 'de cœur', 'de trèfle', 'de carreau', 'de Woo'], UN = ['un pique', 'un cœur', 'un trèfle', 'un carreau', 'une carte Woo'];
const signe = (s, k = '') => `<svg class="f${s} ${k}" aria-hidden="true"><use href="#f${s}"/></svg>`;
const nomCarte = c => M.coul(c) === 4 ? 'Woo ' + M.val(c) : M.val(c) + ' ' + DE[M.coul(c)];
const lune = v => `<svg class="g" viewBox="0 0 40 40" aria-hidden="true"><circle cx="21" cy="19" r="${7 + v * .55}" fill="#ffe9a8"/><path d="M12 40Q10 28 15 22L13 14L19 17L28 7Q30 10 27 15L23 21Q30 28 29 40Z" fill="#2c1240"/></svg>`;
const carte = (r, c, k = '', attr = '') => {
  const s = M.coul(c), m = r.phase !== 'lance' && c === r.maudit * 100 + 7, t = attr.includes('data-') ? 'button' : 'div';
  return `<${t} class="carte wo k${s} ${m ? 'maudite' : ''} ${k}" data-k="w${c}" ${t === 'div' ? 'role="img"' : ''} ${attr} aria-label="${nomCarte(c)}${m ? ', le Papawoo' : ''}"><b>${M.val(c)}</b>${signe(s, 'p')}${m ? signe(5, 'g') : s === 4 ? lune(M.val(c)) : signe(s, 'g')}${m ? '<i>40</i>' : ''}</${t}>`;
};
const seul = G => G.humains.filter(Boolean).length === 1;

const debut = G => {
  const r = G.r = { n: G.n, manches: 99, niveau: G.niveau, manche: G.manche, donneur: (G.d0 + G.manche) % G.n, histo: [] };
  M.distribue(r); r.info = null;
};
const releve = G => {
  const r = G.r, pli = r.pli, x = M.ramasse(r); r.dernier = { pli, ...x };
  r.phase = r.mains[0].length ? 'jeu' : 'fin'; r.info = null;
};
const applique = (G, j, a) => {
  const r = G.r;
  if (r.phase === 'ecart' && a[0] === 'e' && !r.choix[j]) {
    const x = [...new Set(a[1])];
    if (x.length !== M.ECART[G.n] || !x.every(c => r.mains[j].includes(c))) return false;
    r.choix[j] = x;
    if (G.humains.every((h, k) => !h || r.choix[k])) M.ecart(r, r.choix);
    return true;
  }
  if (r.phase === 'lance' && a[0] === 'l' && j === r.donneur) { r.phase = 'de'; return true; }
  if (r.phase === 'de' && a[0] === 'ok') { r.phase = 'jeu'; return true; }
  if (r.phase !== 'jeu' || a[0] !== 'j' || j !== r.tour || !M.legales(r).includes(a[1])) return false;
  r.info = null;
  if (M.pose(r, a[1])) { r.phase = 'finPli'; const g = M.enTete(r.pli).j, p = M.pointsPli(r); r.info = [g, `ramasse ${p ? pt(p) : 'le pli, sans aucun point'}`, `ramassez ${p ? pt(p) : 'le pli, sans aucun point'}`]; }
  return true;
};

const vue = X => {
  const { G, r, moi, U, monTour, cache } = X, k = M.ECART[G.n], gauche = (moi + 1) % G.n, droite = (moi - 1 + G.n) % G.n, fin = r.phase === 'fin';
  const choix = U.choix || [], donne = monTour && r.phase === 'ecart';
  let table, etat = X.dit(r.info);
  if (r.phase === 'ecart') table = donne ? `<div class="bulle">${X.tete(gauche, 0)}<h2>Donnez ${k} cartes à ${X.nom(gauche)}</h2><p>${X.nom(droite)} vous en donnera ${k} en échange.</p><button class="go" ${act(['e', choix])} ${choix.length === k ? '' : 'disabled'}>Donner ${choix.length} sur ${k}</button></div>` : `<div class="bulle"><h2>Échange des cartes</h2><p>${X.ligne ? 'Les autres choisissent les cartes à donner.' : ''}</p></div>`;
  else if (r.phase === 'lance') table = `<div class="bulle"><${monTour ? 'button' : 'div'} class="de" ${monTour ? act(['l']) : ''} aria-label="Lancer le dé">${signe(5)}</${monTour ? 'button' : 'div'}><h2>${monTour ? 'À vous de lancer le dé' : X.nom(r.donneur) + ' lance le dé'}</h2></div>`;
  else if (r.phase === 'de') table = `<div class="bulle"><div class="de roule1">${signe(r.maudit)}</div><h2>Le Papawoo est le 7 ${DE[r.maudit]}</h2><p>Il vaut 40 points. ${X.nom(r.donneur)} ${r.donneur === moi && !X.passe ? 'ouvrez' : 'ouvre'} la manche.</p>${monTour ? `<button class="go" ${act(['ok'])}>C’est parti</button>` : ''}</div>`;
  else {
    const t = r.pli.length ? M.enTete(r.pli).j : -1, prix = M.pointsPli(r);
    const place = j => { const x = r.pli.find(x => x.j === j); return `<div class="trou">${x ? carte(r, x.c, j === t ? 'tetepli' : '', `role="img" ${j === moi ? '' : `data-de="j${j}"`}`).replace(/^<button/, '<div').replace(/button>$/, 'div>') : ''}</div>${r.phase === 'finPli' && j === t && prix ? `<span class="gain ${prix >= 40 ? 'gros' : ''}">+${prix}</span>` : ''}`; };
    table = `<div class="adv ${G.n < 5 ? 'gr' : ''} ${G.n === 4 || G.n === 7 ? 'p3' : ''}">${X.autres.map(j => `<div class="${r.phase === 'jeu' && r.tour === j ? 'actif' : ''}" data-anc="j${j}">${X.tete(j, r.pts[j])}<span class="nom">${X.nom(j)}</span><span class="pt">${pt(r.pts[j])}</span>${place(j)}</div>`).join('')}</div>
<div class="moi">${place(moi)}<p class="bulle"><span class="cible">${signe(r.maudit)} 7 = 40 points</span>${r.pli.length ? `Famille demandée : ${FAM[M.coul(r.pli[0].c)]}. Dans le pli : ${pt(prix)}.` : fin ? '' : 'Votre carte ira ici.'}</p></div>`;
  }
  const joue = monTour && r.phase === 'jeu', ok = joue ? M.legales(r) : [], recues = r.donnees.length && (r.phase === 'de' || X.passe && joue && !r.dernier) ? r.donnees[droite] : [];
  const main = X.rangs(r.mains[moi].map(c => {
    if (cache) return `<div class="carte verso">${signe(5)}</div>`;
    const oui = donne || ok.includes(c);
    return carte(r, c, `${choix.includes(c) ? 'choisie' : ''} ${joue && r.pli.length ? oui ? 'oui' : 'non' : ''} ${recues.includes(c) ? 'recue' : ''}`, `${donne ? `data-u="choix" data-v="${c}" aria-pressed="${choix.includes(c)}"` : act(['j', c])} ${oui ? '' : 'disabled'}`);
  }));
  if (r.phase === 'de' && !cache) etat = `Cartes reçues de ${X.nom(droite)} entourées en orange`;
  else if (donne) etat = 'Touchez vos cartes les plus gênantes';
  else if (joue) { const s = r.pli.length ? M.coul(r.pli[0].c) : -1; etat = s < 0 ? 'À vous d’ouvrir : jouez la carte de votre choix' : r.mains[moi].some(c => M.coul(c) === s) ? `À vous : il faut jouer ${UN[s]}` : `Vous n’avez pas ${DE[s]} : jouez ce que vous voulez`; }
  else if (r.phase === 'jeu') etat = `${X.nom(r.tour)} réfléchit`;
  else if (fin) etat = 'Toutes les cartes sont jouées';
  return { table, main, etat };
};

JEUX.woo = {
  id: 'woo', nom: 'Papawoo', esprit: 'Papayoo', accroche: 'Refilez vos Woo aux autres, et fuyez le 7 désigné par le dé : il vaut 40 points à lui seul.',
  min: 3, max: 8, n0: 4, sens: -1, secret: true, f0: 1, fins: [{ t: 'm', n: 1 }, { t: 'm', n: 3 }, { t: 'm', n: 5 }],
  debut, applique, vue,
  masque: (r, j, G) => { r.mains = r.mains.map((m, k) => k === j ? m : m.map(() => 0)); r.donnees = r.donnees.map((d, k) => k === j || k === (j - 1 + G.n) % G.n ? d : []); for (const k in r.choix) r.choix[k] = [1]; if (r.phase === 'ecart' || r.phase === 'lance') r.maudit = -1; delete r.reste; delete r.vides; },
  attend: G => { const r = G.r;
    if (r.phase === 'ecart') return serie(G.n).filter(j => G.humains[j] && !r.choix[j]);
    if (r.phase === 'lance') return seul(G) && G.humains[r.donneur] ? [r.donneur] : [];
    if (r.phase === 'de') return seul(G) ? [G.humains.indexOf(true)] : [];
    return r.phase === 'jeu' ? [r.tour] : []; },
  robot: (G, j, niv) => { const r = G.r; return r.phase === 'ecart' ? ['e', M.choisitEcart(r.mains[j], M.ECART[G.n], niv)] : r.phase === 'lance' ? ['l'] : r.phase === 'de' ? ['ok'] : ['j', M.robot(r, niv)]; },
  auto: G => { const r = G.r; return r.phase === 'ecart' ? { ms: 100, f: () => M.ecart(r, r.choix) } : r.phase === 'lance' ? { ms: 1000, f: () => { r.phase = 'de'; } } : r.phase === 'de' ? { ms: 3000, f: () => { r.phase = 'jeu'; } } : r.phase === 'finPli' ? { ms: M.pointsPli(r) ? 1850 : 1350, f: () => releve(G) } : null; },
  regles: `<p>Le but : ramasser le moins de points possible.</p><ul>
<li><b>L’écart.</b> Avant chaque manche, vous donnez quelques cartes à votre voisin de gauche et en recevez de votre voisin de droite.</li>
<li><b>Le dé</b> désigne pique, cœur, trèfle ou carreau : le 7 de cette famille devient le Papawoo et vaut 40 points.</li>
<li><b>Le pli.</b> Il faut jouer la même famille que la première carte. Si vous n’en avez pas, jouez ce que vous voulez.</li>
<li><b>Qui ramasse ?</b> La plus forte carte de la famille demandée prend le pli, puis ouvre le suivant.</li>
<li><b>Les points.</b> Chaque Woo, de 1 à 20, vaut son chiffre. Une manche distribue toujours 250 points.</li>
<li><b>À 7 ou 8 joueurs,</b> on retire les quatre 1.</li></ul>`
};
}
