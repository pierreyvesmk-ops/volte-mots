// Écrans et déroulement de la partie. Les règles sont dans moteur.js.
{
const M = Moteur, $ = i => document.getElementById(i);
const FAMILLES = ['pique', 'cœur', 'trèfle', 'carreau', 'Woo'];
const DE = ['de pique', 'de cœur', 'de trèfle', 'de carreau', 'de Woo'];
const UN = ['un pique', 'un cœur', 'un trèfle', 'un carreau', 'une carte Woo'];
const NIVEAUX = ['Facile', 'Normal', 'Redoutable'];
const RYTHME = [1.7, 1, .5];
const NOMS = ['Vous', 'Goupil', 'Bruno', 'Minerve', 'Jeannot', 'Blaise', 'Sylvain', 'Filou'];
// Clé d'origine conservée pour ne pas perdre les parties et le bilan déjà enregistrés.
const CLE = 'gros-pepin-1';
const pt = n => n + (n > 1 ? ' points' : ' point');
const nomCarte = c => M.coul(c) === 4 ? 'Woo ' + M.val(c) : M.val(c) + ' ' + DE[M.coul(c)];
const signe = (s, k = '') => `<svg class="f${s} ${k}" aria-hidden="true"><use href="#f${s}"/></svg>`;
const reduit = matchMedia('(prefers-reduced-motion:reduce)').matches;

// S : réglages, bilan et partie en cours, en JSON simple pour être sauvegardés.
// S.G est la partie complète ; seul l'arbitre, plus bas, la modifie.
// V est ce que le joueur devant l'écran a le droit de voir : tout l'affichage part de V.
const SEUL = 0, PASSE = 1, COMPTE = 2;
let S = { n: 4, manches: 3, niveau: 1, jouees: 0, gagnees: 0, son: 1, vitesse: 1, mode: SEUL, nbh: 2, noms: [], G: null, C: null };
let V = null, moi = 0, voile = -1, ecran = '';
let choix = [], neuve = false, distribuee = false, conseil = 0, roule = false, emport = false, minuteur = 0;
const son = n => { if (S.son) Sons[n](); };
const garde = () => { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch {} };
const propre = t => String(t ?? '').replace(/[^\p{L}\p{N} '’.-]/gu, '').replace(/'/g, '’').trim().slice(0, 12);
const nom = j => j || partage() ? V.noms[j] : 'Vous';
const de = t => (/^[aeiouyhàâéèêëîïôöûü]/i.test(t) ? 'd’' : 'de ') + t;

// ---------- Personnages ----------
const corps = [
  '<circle cx="30" cy="32" r="24" fill="#ffe0bd"/><path d="M6 30Q8 5 30 6Q52 5 54 30Q46 17 30 18Q14 17 6 30Z" fill="#7a3b16"/>',
  '<path d="M7 4L25 15H35L53 4L55 32Q50 52 30 57Q10 52 5 32Z" fill="#f0702a"/><path d="M5 33Q20 34 30 57Q10 52 5 33ZM55 33Q40 34 30 57Q50 52 55 33Z" fill="#fffaf0"/>',
  '<circle cx="12" cy="14" r="9" fill="#7a4a26"/><circle cx="48" cy="14" r="9" fill="#7a4a26"/><circle cx="30" cy="33" r="24" fill="#96602f"/><ellipse cx="30" cy="44" rx="13" ry="10" fill="#e6bd8a"/>',
  '<path d="M7 5Q30 18 53 5Q58 34 48 48Q30 64 12 48Q2 34 7 5Z" fill="#b58a5a"/><circle cx="21" cy="32" r="11" fill="#fffaf0"/><circle cx="39" cy="32" r="11" fill="#fffaf0"/>',
  '<ellipse cx="19" cy="13" rx="7" ry="14" fill="#f4eef0"/><ellipse cx="41" cy="13" rx="7" ry="14" fill="#f4eef0"/><ellipse cx="19" cy="14" rx="3" ry="9" fill="#f59ab0"/><ellipse cx="41" cy="14" rx="3" ry="9" fill="#f59ab0"/><circle cx="30" cy="37" r="21" fill="#f4eef0"/>',
  '<circle cx="11" cy="17" r="7" fill="#24102e"/><circle cx="49" cy="17" r="7" fill="#24102e"/><circle cx="30" cy="34" r="24" fill="#fffaf0"/><path d="M14 16Q24 20 27 40H16Q8 28 14 16ZM46 16Q36 20 33 40H44Q52 28 46 16Z" fill="#7d8794"/>',
  '<path d="M20 18Q8 16 7 2M12 12L3 11M40 18Q52 16 53 2M48 12L57 11" stroke="#6b431f" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="30" cy="36" rx="18" ry="22" fill="#d08f52"/><ellipse cx="30" cy="48" rx="11" ry="9" fill="#f3d6b0"/>',
  '<path d="M8 5L24 14H36L52 5L54 32Q48 54 30 56Q12 54 6 32Z" fill="#a9b4bf"/><path d="M8 30Q18 23 30 32Q42 23 52 30Q48 41 36 39L30 35L24 39Q12 41 8 30Z" fill="#59636f"/><circle cx="22" cy="33" r="6" fill="#fff"/><circle cx="38" cy="33" r="6" fill="#fff"/>'
];
const tete = (j, p) => { j = V && ecran === 'jeu' ? V.sieges[j] : j; return `<svg class="tete" viewBox="0 0 60 60" aria-hidden="true">${corps[j]}<g fill="#24102e"><ellipse cx="22" cy="33" rx="3" ry="4.3"/><ellipse cx="38" cy="33" rx="3" ry="4.3"/></g>${p >= 40 ? '<path d="M23 48Q30 40 37 48" stroke="#24102e" stroke-width="3" fill="none" stroke-linecap="round"/>' : p >= 12 ? '<path d="M24 45H36" stroke="#24102e" stroke-width="3" stroke-linecap="round"/>' : '<path d="M22 41H38Q36 50 30 50Q24 50 22 41Z" fill="#24102e"/>'}</svg>`; };

// Sur les Woo, la lune grossit avec la valeur de la carte.
const lune = v => `<svg class="g" viewBox="0 0 40 40" aria-hidden="true"><circle cx="21" cy="19" r="${7 + v * .55}" fill="#ffe9a8"/><path d="M12 40Q10 28 15 22L13 14L19 17L28 7Q30 10 27 15L23 21Q30 28 29 40Z" fill="#2c1240"/></svg>`;
const carte = (c, k = '', attr = '') => {
  const s = M.coul(c), m = V && !roule && c === V.maudit * 100 + 7, b = attr ? 'button' : 'div';
  return `<${b} class="carte k${s} ${m ? 'maudite' : ''} ${k}" ${attr || 'role="img"'} aria-label="${nomCarte(c)}${m ? ', le Papawoo' : ''}"><b>${M.val(c)}</b>${signe(s, 'p')}${m ? signe(5, 'g') : s === 4 ? lune(M.val(c)) : signe(s, 'g')}${m ? '<i>40</i>' : ''}</${b}>`;
};

// ---------- Accueil ----------
const HERO = `<svg class="hero" viewBox="0 0 400 290" preserveAspectRatio="xMidYMax meet" role="img" aria-label="Un papa loup hurle devant la pleine lune, trois cartes en main">
<circle cx="200" cy="146" r="142" fill="#ffe9a8"/><g fill="#f4d27c"><circle cx="112" cy="80" r="17"/><circle cx="302" cy="120" r="12"/><circle cx="90" cy="172" r="11"/><circle cx="276" cy="48" r="9"/></g>
<path d="M-500 296V240L-470 200L-440 244L-400 190L-360 240L-320 204L-280 246L-240 192L-200 240L-160 202L-124 246L-84 188L-50 240L-24 206L0 240L22 190L44 236L66 200L92 254L330 262L346 206L368 244L384 196L406 240L430 204L462 246L500 190L540 240L580 202L620 246L660 192L700 240L740 204L780 246L820 190L860 240L900 206V296Z" fill="#17463c"/>
<path d="M92 290Q96 214 150 196H250Q304 214 308 290Z" fill="#4c5368"/>
<path d="M124 30L172 66H228L276 30L286 112L306 136L282 146L290 172L258 176Q230 206 200 206Q170 206 142 176L110 172L118 146L94 136L114 112Z" fill="#5d667f"/>
<path d="M136 50L162 70L140 92ZM264 50L238 70L260 92Z" fill="#f2a0ae"/>
<path d="M118 142Q150 118 172 134L200 92L228 134Q250 118 282 142L290 172L258 176Q230 208 200 208Q170 208 142 176L110 172Z" fill="#fffaf0"/>
<path d="M140 116Q154 128 170 118M230 118Q246 128 260 116" stroke="#24102e" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M142 98L168 92M258 98L232 92" stroke="#24102e" stroke-width="8" stroke-linecap="round"/>
<path d="M184 126Q200 116 216 126Q214 142 200 144Q186 142 184 126Z" fill="#24102e"/><path d="M200 150Q170 142 158 160Q178 164 200 154Q222 164 242 160Q230 142 200 150Z" fill="#4c5368"/>
<ellipse cx="200" cy="180" rx="16" ry="20" fill="#24102e"/><path d="M188 188Q200 178 212 188Q208 200 200 200Q192 200 188 188Z" fill="#e2566f"/>
${[[136, -15, 1, '3', '#d3172f', '#fff'], [200, 0, 0, '7', '#26233f', '#ffe14d'], [264, 15, 4, '20', '#6a2aa3', '#ffe9a8']].map(([x, r, s, v, f, k]) => `<g transform="translate(${x} ${r ? 252 : 246}) rotate(${r})" color="#fff"><rect x="-31" y="-40" width="62" height="88" rx="10" fill="${s ? '#fffaf0' : '#ffe14d'}" stroke="#24102e" stroke-width="2"/><rect x="-27" y="-36" width="54" height="80" rx="7" fill="${f}"/><text x="-22" y="-12" font-family="Figtree" font-weight="900" font-size="26" fill="${k}">${v}</text><use href="#f${s}" x="-15" y="-4" width="40" height="40"/></g>`).join('')}</svg>`;

const seg = (cle, titre, vals, noms = vals) => `<div class="seg" role="group" aria-label="${titre}"><span>${titre}</span><div>${vals.map((v, i) => `<button id="${cle}-${v}" data-r="${cle}" data-v="${v}" aria-pressed="${S[cle] === v}">${noms[i]}</button>`).join('')}</div></div>`;

const ADRESSE = 'https://pierreyvesmk-ops.github.io/volte-mots/papawoo/';
const MODES = ['Seul', 'Entre amis', 'Compteur'];

const montre = e => { if (e !== ecran) scrollTo(0, 0); ecran = e; $('jeu').hidden = e !== 'jeu'; $('accueil').hidden = e === 'jeu'; };
const page = (haut, bas) => { $('accueil').innerHTML = `<div class="haut in">${haut}</div><div class="bas"><div class="in">${bas}</div></div>`; };
const TITRE = '<h1>Papawoo</h1>';

const accueil = () => {
  clearTimeout(minuteur); V = null; montre('accueil');
  if (S.nbh > S.n) S.nbh = S.n;
  const compte = S.mode === COMPTE, enCours = compte ? S.C : S.G;
  page(`${TITRE}<p>${compte ? 'Vous jouez avec de vraies cartes ? Papawoo compte les points.' : 'Refilez vos Woo aux autres, et fuyez le 7 qui vaut 40 points.'}</p>${HERO}`,
    `${seg('mode', 'Jouer', [SEUL, PASSE, COMPTE], MODES)}${seg('n', 'Joueurs', [3, 4, 5, 6, 7, 8])}${S.mode === PASSE ? seg('nbh', 'Humains', [2, 3, 4, 5, 6, 7, 8].filter(x => x <= S.n)) : ''}${seg('manches', 'Manches', [1, 3, 5])}${compte ? '' : seg('niveau', 'Robots', [0, 1, 2], NIVEAUX)}
${enCours ? `<button class="go" id="reprendre">Reprendre ${compte ? 'le compteur' : 'la partie'}</button>` : ''}
<div class="duo">${enCours ? '<button class="vert" id="nouvelle">Nouvelle</button>' : `<button class="go" id="nouvelle">${S.mode ? 'Continuer' : 'Jouer'}</button>`}<button class="vert" id="aide">Règles</button><button class="vert" id="partage">Partager</button></div>
${S.jouees ? `<p class="sm c">Parties gagnées : ${S.gagnees} sur ${S.jouees}</p>` : ''}`);
};

const champ = (id, titre, v, plus = '') => `<label for="${id}">${titre}<input id="${id}" value="${propre(v)}" maxlength="12" autocomplete="off" ${plus}></label>`;

// ---------- Compteur pour les parties avec de vraies cartes ----------
// S.C : { noms, manches, tours: [[points]], saisie: { i, woo: [texte], papa } }. Une manche distribue 210 points de Woo et 40 de Papawoo.
const TOTAL_WOO = 210;
const sommes = () => S.C.noms.map((_, j) => S.C.tours.reduce((t, m) => t + m.woo[j] + (m.papa === j ? 40 : 0), 0));
const ptsManche = (m, j) => m.woo[j] + (m.papa === j ? 40 : 0);

const ecranJoueurs = () => {
  montre('joueurs');
  page(`${TITRE}<p>Qui joue ? Suivez l’ordre autour de la table.</p>${HERO}`,
    `<div class="saisies ${S.n > 4 ? 'deux' : ''}">${Array.from({ length: S.n }, (_, i) => champ('nom' + i, 'Joueur ' + (i + 1), S.noms[i], 'placeholder="Prénom"')).join('')}</div><button class="go" id="compter">Commencer à compter</button><button class="vert" id="retour">Retour</button>`);
};

const ecranCompteur = () => {
  const C = S.C, k = C.tours.length, T = sommes(), fin = k >= C.manches, max = Math.max(...T, 1);
  montre('compteur');
  const ordre = T.map((_, j) => j).sort((a, b) => T[a] - T[b] || a - b), tete1 = ordre.filter(j => T[j] === T[ordre[0]]);
  const titre = fin ? tete1.length > 1 ? 'Égalité en tête' : `${C.noms[tete1[0]]} gagne la partie` : k ? `Après ${k} manche${k > 1 ? 's' : ''} sur ${C.manches}` : `Partie en ${C.manches} manche${C.manches > 1 ? 's' : ''}`;
  page(`<h2>${titre}</h2><p>Le plus petit score est en tête.</p><ol class="scores">${ordre.map(j => `<li>${tete(j, k ? ptsManche(C.tours[k - 1], j) : 0)}<div>${C.noms[j]}<span class="barre" style="width:${T[j] / max * 100}%"></span></div><strong>${T[j]}</strong></li>`).join('')}</ol>`,
    `${k ? `<div class="scroll"><table><caption>Touchez une manche pour la corriger</caption><thead><tr><th scope="col">Manche</th>${C.noms.map((x, j) => `<th scope="col" aria-label="${x}">${tete(j, 0)}</th>`).join('')}</tr></thead><tbody>${C.tours.map((m, i) => `<tr><th scope="row"><button id="corrige-${i}" data-m="${i}" aria-label="Corriger la manche ${i + 1}">${i + 1}</button></th>${C.noms.map((_, j) => `<td class="${m.papa === j ? 'papa' : ''}">${ptsManche(m, j)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}
${fin ? '<button class="go" id="revanche">Nouvelle partie, mêmes joueurs</button><div class="duo"><button class="vert" id="encore">Une manche de plus</button><button class="vert" id="retour">Accueil</button></div>'
      : `<button class="go" id="ajoute">${C.saisie && C.saisie.i === k ? 'Continuer' : 'Compter'} la manche ${k + 1}</button><button class="vert" id="retour">Accueil</button>`}`);
};

const ecranSaisie = i => {
  const C = S.C, m = C.tours[i];
  if (C.saisie?.i !== i) C.saisie = { i, woo: m ? m.woo.map(String) : C.noms.map(() => ''), papa: m ? m.papa : -1 };
  montre('saisie');
  page(`<h2>Manche ${i + 1}</h2><p>Entrez la somme des Woo ramassés par chacun, puis touchez le loup de celui qui a pris le Papawoo.</p>`,
    `<div class="compte">${C.noms.map((x, j) => `<div><label for="woo${j}">${x}</label><input id="woo${j}" data-w="${j}" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" placeholder="0" value="${C.saisie.woo[j]}"><button id="papa${j}" data-p="${j}" aria-label="${x} a pris le Papawoo, 40 points">${signe(5)}+40</button><output id="tot${j}" for="woo${j}"></output></div>`).join('')}</div>
<p id="verif" role="status"></p><button class="vert" id="reste" hidden></button><button class="go" id="valide">Valider la manche</button><button class="vert" id="annule">Retour aux scores</button>`);
  verifie();
};

// Contrôle selon les règles : 210 points de Woo au total, et un seul Papawoo.
const verifie = () => {
  const { woo, papa } = S.C.saisie, n = woo.map(x => +x || 0), reste = TOTAL_WOO - n.reduce((a, b) => a + b, 0), vides = woo.flatMap((x, j) => x === '' ? [j] : []);
  n.forEach((x, j) => { $('tot' + j).textContent = x + (papa === j ? 40 : 0); $('papa' + j).setAttribute('aria-pressed', papa === j); });
  $('verif').textContent = reste > 0 ? `Il manque ${pt(reste)} de Woo sur ${TOTAL_WOO}.` : reste < 0 ? `Il y a ${pt(-reste)} de Woo en trop.` : papa < 0 ? 'Qui a pris le Papawoo ? Touchez son loup.' : 'Le compte est bon : 250 points.';
  $('verif').className = reste || papa < 0 ? '' : 'bon';
  $('valide').disabled = !!reste || papa < 0;
  const un = vides.length === 1 && reste > 0; $('reste').hidden = !un;
  if (un) { $('reste').textContent = `Donner les ${reste} restants à ${S.C.noms[vides[0]]}`; $('reste').dataset.j = vides[0]; }
};

document.addEventListener('input', e => {
  const j = e.target.dataset.w; if (j === undefined) return;
  const v = e.target.value.replace(/\D/g, '').slice(0, 3); if (v !== e.target.value) e.target.value = v;
  S.C.saisie.woo[j] = v; garde(); verifie();
});

const nouveauCompte = noms => { S.C = { noms, manches: S.manches, tours: [], saisie: null }; garde(); ecranCompteur(); };

const ecranNoms = () => {
  montre('noms');
  page(`${TITRE}<p>Chacun prend le téléphone à son tour. Un écran cache les cartes entre deux joueurs.</p>${HERO}`,
    `<div class="saisies">${Array.from({ length: S.nbh }, (_, i) => champ('nom' + i, 'Joueur ' + (i + 1), S.noms[i], `placeholder="Prénom"`)).join('')}</div><button class="go" id="passer">Distribuer</button><button class="vert" id="retour">Retour</button>`);
};

// ---------- Dessin de la partie ----------
const fini = () => V.phase === 'finManche' || V.phase === 'finPartie';
const partage = () => S.mode === PASSE;

const dessine = () => {
  if (!V) return;
  if (ecran !== 'jeu') montre('jeu');
  const actif = document.activeElement?.id, F = fini(), P = voile >= 0;
  $('manche').textContent = `Manche ${V.manche}/${V.manches}`;
  if (V.phase !== 'ecart' && (V.phase !== 'jeu' || V.tour)) conseil = 0;
  $('cible').innerHTML = V.maudit >= 0 && !roule ? `<span class="cible">${signe(V.maudit)}7 = 40 points</span>` : '';
  const T = M.totaux(V);
  $('score').innerHTML = F || P ? '' : `<button id="tableau"><b>Scores</b> ${partage() ? '' : `${V.pts[0]}${V.histo.length ? `, total ${T[0] + V.pts[0]}` : ''}`}</button><button id="revoir" ${V.dernier && ['jeu', 'finPli'].includes(V.phase) ? '' : 'disabled'}>Dernier pli</button><button id="conseiller" ${V.phase === 'ecart' && !V.prets[0] || V.phase === 'jeu' && !V.tour ? '' : 'disabled'}>Conseil</button>`;
  $('table').innerHTML = P ? tVoile() : V.phase === 'ecart' ? tEcart() : V.phase === 'lance' || V.phase === 'de' ? tDe() : F ? tScores(T) : tPli();
  $('table').className = V.n < 7 && !F ? 'large' : '';
  $('table').scrollTop = 0;
  $('etat').hidden = F;
  const e = F || P ? '' : etat(); if ($('etat').textContent !== e) $('etat').textContent = e;
  if (P) $('main').innerHTML = `<div class="dos"><button class="go" id="devoiler">Voir mes cartes</button></div>`; else main(F);
  neuve = distribuee = false;
  if (actif && actif !== document.activeElement?.id) $(actif)?.focus({ preventScroll: true });
};

const tVoile = () => { const j = (voile - moi + V.n) % V.n;
  return `<div class="voile">${tete(j, 0)}<h2>Passez le téléphone à ${V.noms[j]}</h2><p>${V.phase === 'ecart' ? 'C’est le moment de choisir les cartes à donner.' : 'C’est à son tour de jouer.'}</p></div>`; };

const tEcart = () => {
  const k = M.ECART[V.n], att = V.noms.filter((_, j) => j && !V.prets[j]);
  if (V.prets[0]) return `<div class="annonce">${tete(0, 0)}<h2>C’est donné</h2><p>${att.length ? 'On attend encore : ' + att.join(', ') : 'Tout le monde est prêt.'}</p></div>`;
  return `<div class="annonce">${tete(1, 0)}<h2>Donnez ${k} cartes à ${V.noms[1]}</h2><p>Touchez vos cartes les plus gênantes. ${V.noms[V.n - 1]} vous en donnera ${k} en échange.</p><button class="go" id="donner" ${choix.length === k ? '' : 'disabled'}>Donner ${choix.length} sur ${k}</button></div>`;
};

const tDe = () => {
  if (roule) return `<div class="annonce"><div class="de roule">${signe(Math.random() * 4 | 0)}</div><h2>Le dé roule</h2></div>`;
  const D = V.donneur;
  if (V.phase === 'lance') return D && !(partage() && V.humains[D])
    ? `<div class="annonce"><div class="de">${signe(5)}</div><h2>${V.noms[D]} va lancer le dé</h2></div>`
    : `<div class="annonce"><button class="de" id="de" aria-label="Lancer le dé">${signe(5)}</button><h2>${partage() ? V.noms[D] + ', lancez le dé' : 'À vous de lancer le dé'}</h2><p>Touchez-le pour désigner le Papawoo.</p></div>`;
  return `<div class="annonce"><div class="de">${signe(V.maudit)}</div><h2>Le Papawoo est le 7 ${DE[V.maudit]}</h2><p>Il vaut 40 points. ${D || partage() ? V.noms[D] + ' ouvre' : 'Vous ouvrez'} la manche.</p><button class="go" id="lancer">C’est parti</button></div>`;
};

const tPli = () => {
  const t = V.pli.length ? M.enTete(V.pli).j : -1, der = V.pli.length - 1;
  const place = j => { const i = V.pli.findIndex(x => x.j === j); return `<div class="trou" data-j="${j}">${i < 0 ? '' : carte(V.pli[i].c, (j === t ? 'tetepli ' : '') + (neuve && i === der ? 'neuve' : ''))}</div>`; };
  const prix = M.pointsPli(V), gain = j => V.phase === 'finPli' && j === t && prix ? `<span class="gain ${prix >= 40 ? 'gros' : ''}">+${prix}</span>` : '';
  const T = M.totaux(V), adv = []; for (let j = 1; j < V.n; j++) adv.push(`<div class="${V.phase === 'jeu' && V.tour === j ? 'actif' : ''}">${tete(j, V.pts[j])}<span class="nom">${V.noms[j]}</span><span class="pt">${V.histo.length ? `${V.pts[j]}, total ${T[j] + V.pts[j]}` : pt(V.pts[j])}</span>${place(j)}${gain(j)}</div>`);
  const s = V.pli.length ? M.coul(V.pli[0].c) : -1;
  return `<div class="adv ${V.n === 4 || V.n === 7 ? 'p3' : ''}">${adv.join('')}</div><div class="moi" style="--dy:14px">${place(0)}${gain(0)}<p>${s < 0 ? 'Votre carte ira ici.' : `Famille demandée : ${FAMILLES[s]}.<br>Dans le pli : ${pt(M.pointsPli(V))}.`}</p></div>`;
};

const tScores = T => {
  const ordre = T.map((t, j) => j).sort((a, b) => T[a] - T[b]), max = Math.max(...T, 1), h = V.histo.at(-1);
  const premiers = ordre.filter(j => T[j] === T[ordre[0]]);
  const titre = V.phase === 'finManche' ? `Fin de la manche ${V.manche}` : premiers.length > 1 ? 'Égalité en tête' : premiers[0] || partage() ? `${nom(premiers[0])} gagne la partie` : 'Vous gagnez la partie';
  return `<h2 class="c">${titre}</h2><p class="c">Le plus petit score est en tête.</p><ol class="scores" style="max-width:520px">${ordre.map(j => `<li class="${j || partage() ? '' : 'vous'}">${tete(j, h[j])}<div>${nom(j)} <span class="sm">(${V.histo.length > 1 ? V.histo.map(m => m[j]).join(' + ') : pt(h[j])})</span><span class="barre" style="width:${T[j] / max * 100}%"></span></div><strong>${T[j]}</strong></li>`).join('')}</ol>`;
};

// Tableau des scores, consultable à tout moment.
const tTableau = () => {
  const T = M.totaux(V), cours = !fini(), tot = T.map((t, j) => t + (cours ? V.pts[j] : 0));
  const ordre = tot.map((_, j) => j).sort((a, b) => tot[a] - tot[b] || a - b);
  return `<div class="scroll"><table><thead><tr><th scope="col">Joueur</th>${V.histo.map((_, i) => `<th scope="col">M${i + 1}</th>`).join('')}${cours ? `<th scope="col">M${V.manche}<br>en cours</th>` : ''}<th scope="col">Total</th></tr></thead><tbody>${ordre.map(j => `<tr class="${j || partage() ? '' : 'vous'}"><th scope="row">${tete(j, V.pts[j])}${nom(j)}</th>${V.histo.map(m => `<td>${m[j]}</td>`).join('')}${cours ? `<td>${V.pts[j]}</td>` : ''}<td><strong>${tot[j]}</strong></td></tr>`).join('')}</tbody></table></div>
<p class="sm">${cours ? `Déjà ramassés : ${V.pts.reduce((a, b) => a + b, 0)} points sur 250 dans cette manche. ` : ''}Le plus petit total gagne.</p>`;
};

const etat = () => {
  if (V.phase === 'ecart') return conseil ? 'Voici les cartes que je donnerais' : '';
  if (V.phase === 'lance' || V.phase === 'de') return roule || partage() || V.phase === 'lance' ? '' : `Cartes reçues ${de(V.noms[V.n - 1])} entourées en orange`;
  if (V.phase === 'finPli') { const g = M.enTete(V.pli).j, p = M.pointsPli(V); return `${g || partage() ? V.noms[g] + ' ramasse' : 'Vous ramassez'} ${p ? pt(p) : 'le pli, sans aucun point'}`; }
  if (V.tour) return V.humains[V.tour] ? `C’est à ${V.noms[V.tour]} de jouer` : `${V.noms[V.tour]} réfléchit`;
  if (conseil) return `Conseil : ${nomCarte(conseil)}`;
  if (!V.pli.length) return 'À vous d’ouvrir : jouez la carte de votre choix';
  const s = M.coul(V.pli[0].c);
  return V.mains[0].some(c => M.coul(c) === s) ? `À vous : il faut jouer ${UN[s]}` : `Vous n’avez pas ${DE[s]} : jouez ce que vous voulez`;
};

const main = F => {
  const el = $('main');
  if (F) { el.innerHTML = `<button class="go" id="suite">${V.phase === 'finPartie' ? 'Rejouer' : 'Manche suivante'}</button>`; return; }
  const m = V.mains[0], cw = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cw')), L = Math.min(innerWidth, 1100) - 20;
  const parRang = Math.max(1, Math.floor((L - cw) / 44) + 1), r = Math.ceil(m.length / parRang) || 1, k = Math.ceil(m.length / r);
  const pas = Math.min(cw + 5, k > 1 ? (L - cw) / (k - 1) : cw);
  const donne = V.phase === 'ecart' && !V.prets[0], monTour = V.phase === 'jeu' && !V.tour, ok = monTour ? M.legales(V) : [];
  const montreRecues = V.phase === 'de' && !roule || partage() && monTour && V.phase === 'jeu' && !V.dernier;
  const cachees = partage() && !donne && !monTour; // Téléphone partagé : la main ne se montre qu'à son tour.
  let h = '';
  for (let i = 0; i < r; i++) h += `<div class="rang" style="--pas:${pas}px">${m.slice(i * k, i * k + k).map(c => {
    if (cachees) return `<div class="carte verso">${signe(5)}</div>`;
    const jouable = donne || ok.includes(c);
    return carte(c, `${choix.includes(c) ? 'choisie' : ''} ${distribuee ? 'donnee' : ''} ${c === conseil ? 'conseil' : ''} ${monTour && V.pli.length ? jouable ? 'oui' : 'non' : ''} ${montreRecues && V.recues.includes(c) ? 'recue' : ''}`, `style="--i:${m.indexOf(c)}" id="c${c}" data-c="${c}" ${jouable ? '' : 'disabled'} ${donne ? `aria-pressed="${choix.includes(c)}"` : ''}`);
  }).join('')}</div>`;
  el.innerHTML = h;
};

// ---------- Réception d'un nouvel état : sons et mouvements, puis dessin ----------
const recoit = v => {
  const avant = V; V = v;
  if (emport) return;
  const trous = avant?.phase === 'finPli' && !v.pli.length && !reduit && ecran === 'jeu' ? document.querySelectorAll('.trou .carte') : [];
  if (!trous.length) return effets(avant);
  const g = M.enTete(avant.pli).j, but = document.querySelector(`.trou[data-j="${g}"]`).getBoundingClientRect();
  emport = true; son('ramasse');
  trous.forEach(el => { const r = el.getBoundingClientRect();
    el.animate({ transform: `translate(${but.left - r.left}px,${but.top - r.top - (g ? 60 : -60)}px) scale(.35)`, opacity: .3 }, { duration: 260, easing: 'ease-in', fill: 'forwards' }); });
  setTimeout(() => { emport = false; if (V) effets(avant); }, 260);
};

const effets = a => {
  const v = V, nouvelle = !a || a.partie !== v.partie || a.manche !== v.manche;
  if (v.phase === 'ecart' && nouvelle) { choix = []; conseil = 0; distribuee = true; son('distribue'); }
  if (v.phase !== 'ecart') choix = [];
  if (v.pli.length && a && (a.pli.length < v.pli.length || a.pli[0].c !== v.pli[0].c)) {
    neuve = true; son('carte');
    if (v.pli.at(-1).c === v.maudit * 100 + 7) { $('cri').innerHTML = '<span>Awooo !</span>'; setTimeout(() => $('cri').innerHTML = '', 1200); son('hurle'); }
  }
  if (v.phase === 'finPartie' && a && a.phase !== 'finPartie' && !partage()) {
    const T = M.totaux(v); S.jouees++; if (T[0] === Math.min(...T)) { S.gagnees++; son('gagne'); } garde();
  }
  if (v.phase === 'de' && a && !nouvelle && a.phase !== 'de' && !reduit) {
    roule = true; son('de'); let k = 0;
    const tour = () => { if (!V) { roule = false; return; } if (k++ < 7) { dessine(); setTimeout(tour, 150); } else { roule = false; dessine(); } };
    return tour();
  }
  dessine();
};

// ---------- Arbitre : fait avancer la partie complète S.G ----------
const apres = (ms, f) => { clearTimeout(minuteur); minuteur = setTimeout(f, ms); };
const rythme = ms => ms * RYTHME[S.vitesse];
const pause = () => $('regles').open || $('dernier').open || $('points').open;

const diffuse = () => {
  const G = S.G; garde();
  if (partage()) {
    const doit = G.phase === 'ecart' ? G.humains.findIndex((h, j) => h && !G.choix[j]) : G.phase === 'jeu' && G.humains[G.tour] && G.mains[G.tour].length > 1 ? G.tour : -1;
    voile = doit >= 0 && doit !== moi ? doit : -1;
  }
  recoit(M.vuePour(G, moi));
  avance();
};

const avance = () => {
  const G = S.G; clearTimeout(minuteur);
  if (!G || pause()) return;
  if (G.phase === 'ecart') { if (G.humains.every((h, j) => !h || G.choix[j])) apres(200, () => { M.ecart(G, G.choix); diffuse(); }); }
  else if (G.phase === 'lance') { if (!G.humains[G.donneur]) apres(700, () => { G.phase = 'de'; diffuse(); }); }
  else if (G.phase === 'finPli') apres(rythme(M.pointsPli(G) ? 1850 : 1350), releve);
  else if (G.phase === 'jeu') {
    if (!G.humains[G.tour]) apres(rythme(620), () => joue(M.robot(G)));
    else if (G.mains[G.tour].length === 1) apres(rythme(620), () => joue(G.mains[G.tour][0])); // Dernière carte : pas de choix.
  }
};

const joue = c => { const G = S.G; if (M.pose(G, c)) G.phase = 'finPli'; diffuse(); };
const releve = () => {
  const G = S.G, pli = G.pli;
  G.dernier = { pli, ...M.ramasse(G) };
  if (G.mains[0].length) G.phase = 'jeu'; else M.finManche(G);
  diffuse();
};

// Demande du joueur assis au siège j, vérifiée avant d'être appliquée.
const applique = (j, a) => {
  const G = S.G; if (!G) return;
  if (a.a === 'ecart' && G.phase === 'ecart' && !G.choix[j]) {
    const x = Array.isArray(a.x) ? [...new Set(a.x)] : [];
    if (x.length === M.ECART[G.n] && x.every(c => G.mains[j].includes(c))) { G.choix[j] = x; diffuse(); }
  } else if (a.a === 'lance' && G.phase === 'lance') { G.phase = 'de'; diffuse(); }
  else if (a.a === 'debut' && G.phase === 'de') { G.phase = 'jeu'; diffuse(); }
  else if (a.a === 'joue' && G.phase === 'jeu' && G.tour === j && G.mains[j].length === a.k && M.legales(G).includes(a.c)) joue(a.c);
  else if (a.a === 'suite' && G.phase === 'finManche') { M.distribue(G); moi = 0; diffuse(); }
  else if (a.a === 'suite' && G.phase === 'finPartie') commence(G.noms, G.humains);
};
const agit = a => applique(moi, a);

const avis = j => { const G = S.G;
  return G.phase === 'ecart' ? { x: M.choisitEcart(G.mains[j], M.ECART[G.n], 1) } : G.phase === 'jeu' && G.tour === j ? { c: M.robot(G, 2) } : {}; };
const montreAvis = r => { if (V.phase === 'ecart' && Array.isArray(r.x)) { choix = r.x; conseil = 1; } else if (r.c) conseil = r.c; dessine(); };

const commence = (noms, humains) => {
  const G = S.G = M.nouvellePartie(S.n, S.manches, S.niveau);
  G.partie = Date.now();
  G.humains = Array.from({ length: S.n }, (_, j) => !!humains[j]);
  G.noms = Array.from({ length: S.n }, (_, j) => noms[j] || NOMS[j]);
  moi = 0; V = null; diffuse();
};

// ---------- Boutons ----------
const passe = () => { // Toucher la table passe les attentes.
  const G = S.G; if (!G || emport || voile >= 0) return;
  if (G.phase === 'finPli') { clearTimeout(minuteur); releve(); }
  else if (G.phase === 'jeu' && !G.humains[G.tour]) { clearTimeout(minuteur); joue(M.robot(G)); }
};
const versAccueil = () => { voile = -1; garde(); accueil(); };

document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) { if (ecran === 'jeu' && e.target.closest('#table,#etat')) passe(); return; }
  if (b.dataset.r) { S[b.dataset.r] = +b.dataset.v; garde(); const id = b.id; if ($('regles').open) options(); else accueil(); $(id)?.focus(); if (id === 'son-1') son('hurle'); return; }
  if (b.dataset.m) return ecranSaisie(+b.dataset.m);
  if (b.dataset.p) { const j = +b.dataset.p, x = S.C.saisie; x.papa = x.papa === j ? -1 : j; garde(); verifie(); return; }
  if (b.dataset.c) {
    const c = +b.dataset.c;
    if (V.phase === 'ecart') { choix = choix.includes(c) ? choix.filter(x => x !== c) : choix.length < M.ECART[V.n] ? [...choix, c] : choix; conseil = 0; dessine(); }
    else agit({ a: 'joue', c, k: V.mains[0].length });
    return;
  }
  ({
    nouvelle: () => { if (S.mode === COMPTE) ecranJoueurs(); else if (S.mode === PASSE) ecranNoms(); else commence(['Vous'], [1]); },
    passer: () => { S.noms = Array.from({ length: S.nbh }, (_, i) => propre($('nom' + i).value)); commence(S.noms.map((x, i) => x || 'Joueur ' + (i + 1)), S.noms.map(() => 1)); },
    retour: versAccueil,
    reprendre: () => { if (S.mode === COMPTE) return ecranCompteur(); S.mode = S.G.humains.filter(Boolean).length > 1 ? PASSE : SEUL; moi = 0; V = null; diffuse(); },
    compter: () => { S.noms = Array.from({ length: S.n }, (_, i) => propre($('nom' + i).value)); nouveauCompte(S.noms.map((x, i) => x || 'Joueur ' + (i + 1))); },
    ajoute: () => ecranSaisie(S.C.tours.length),
    encore: () => { S.C.manches++; garde(); ecranSaisie(S.C.tours.length); },
    revanche: () => nouveauCompte(S.C.noms),
    annule: () => { if (S.C.saisie.i < S.C.tours.length) S.C.saisie = null; garde(); ecranCompteur(); },
    reste: () => { const j = +b.dataset.j, x = S.C.saisie; x.woo[j] = String(TOTAL_WOO - x.woo.reduce((a, v) => a + (+v || 0), 0)); $('woo' + j).value = x.woo[j]; garde(); verifie(); },
    valide: () => { const { i, woo, papa } = S.C.saisie; S.C.tours[i] = { woo: woo.map(x => +x || 0), papa }; S.C.saisie = null; garde(); ecranCompteur(); if (S.C.tours.length >= S.C.manches) son('gagne'); },
    tableau: () => { $('grille').innerHTML = tTableau(); $('points').showModal(); if (pause()) clearTimeout(minuteur); },
    fermer4: () => $('points').close(),
    aide: () => ouvreRegles(false),
    menu: () => { ouvreRegles(true); if (pause()) clearTimeout(minuteur); },
    fermer: () => $('regles').close(),
    quitter: () => { $('regles').close(); versAccueil(); },
    donner: () => agit({ a: 'ecart', x: choix }),
    de: () => agit({ a: 'lance' }),
    lancer: () => agit({ a: 'debut' }),
    suite: () => agit({ a: 'suite' }),
    devoiler: () => { moi = voile; voile = -1; V = null; choix = []; conseil = 0; diffuse(); },
    conseiller: () => montreAvis(avis(moi)),
    revoir: () => { const d = V.dernier; $('contenu').innerHTML = `<div class="plis">${d.pli.map(x => `<div>${nom(x.j)}${carte(x.c, x.j === d.g ? 'tetepli' : '')}</div>`).join('')}</div><p class="c">${d.g || partage() ? V.noms[d.g] + ' a' : 'Vous avez'} ramassé ${d.p ? pt(d.p) : 'ce pli, sans aucun point'}.</p>`; $('dernier').showModal(); if (pause()) clearTimeout(minuteur); },
    partage: () => { $('envoyer').textContent = 'Envoyer le lien'; $('partager').showModal(); $('partager').scrollTop = 0; },
    fermer3: () => $('partager').close(),
    envoyer: () => { const fait = () => navigator.clipboard?.writeText(ADRESSE).then(() => { b.textContent = 'Lien copié'; }, () => {});
      if (navigator.share) navigator.share({ title: 'Papawoo', text: 'Viens jouer à Papawoo', url: ADRESSE }).catch(x => x.name === 'AbortError' || fait()); else fait(); },
    fermer2: () => $('dernier').close()
  })[b.id]?.();
});
const options = () => $('options').innerHTML = seg('son', 'Sons', [1, 0], ['Avec', 'Sans']) + seg('vitesse', 'Vitesse', [0, 1, 2], ['Lente', 'Normale', 'Rapide']);
const ouvreRegles = enJeu => { options(); $('quitter').hidden = !enJeu; $('regles').showModal(); $('regles').scrollTop = 0; };
for (const d of ['regles', 'dernier', 'points']) $(d).addEventListener('close', () => { if (ecran === 'jeu') avance(); });
$('familles').innerHTML = FAMILLES.map((f, i) => `<div>${signe(i)}${i < 4 ? f[0].toUpperCase() + f.slice(1) : f}<br>1 à ${i < 4 ? 10 : 20}</div>`).join('');
addEventListener('resize', () => { if (ecran === 'jeu' && !emport) dessine(); });

const demarre = d => {
  try { S = { ...S, ...JSON.parse(localStorage.getItem(CLE) || '{}') }; } catch {}
  if (d?.S) S = { ...S, ...d.S };
  if (S.G?.phase === 'finPartie') S.G = null;
  if (S.G && !S.G.noms) { // Partie commencée avec une version précédente.
    const G = S.G; G.noms = NOMS.slice(0, G.n); G.humains = G.noms.map((_, j) => !j); G.choix = {};
    if (G.dernier === undefined) G.dernier = null;
  }
  if (d?.enJeu && S.G) { moi = 0; V = null; diffuse(); } else accueil();
};
const hot = window.claude?.hot;
hot?.snapshot(() => ({ S, enJeu: ecran === 'jeu' }));
hot?.ready ? hot.ready(demarre) : demarre(hot?.data);
if ('serviceWorker' in navigator && location.hostname.endsWith('.github.io')) navigator.serviceWorker.register('sw.js').catch(() => {});
}
