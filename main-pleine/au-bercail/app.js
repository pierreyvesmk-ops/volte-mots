// Écrans, déroulement de la partie et compteur de points.
const $ = i => document.getElementById(i);
const CLE = 'au-bercail-1', ROBOTS = ['Pompon', 'Flocon', 'Bouclette', 'Ficelle', 'Câline', 'Tricot', 'Réglisse', 'Nuage'];
const NIVEAUX = ['Facile', 'Normal', 'Redoutable'], RYTHME = [1.6, 1, .5];
const CARTES = { avance: ['#ffd23f', 'avance'], sort: ['#8ff0c0', 'sort ou avance'], recule: ['#ff9b85', 'recule'], partage: ['#8accff', 'se partage'], permute: ['#d3b1ff', 'permute'] };
const genre = v => v === 1 || v === 10 ? 'sort' : v === 4 ? 'recule' : v === 7 ? 'partage' : v === 'P' ? 'permute' : 'avance';
const signe = v => v === 4 ? '−4' : v === 'P' ? '⇄' : v === 7 ? '7×1' : String(v);
const propre = t => String(t ?? '').replace(/[^\p{L}\p{N} '’.-]/gu, '').replace(/'/g, '’').trim().slice(0, 12);
const pluriel = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;

// S est tout ce qui est enregistré : réglages, partie en cours, bilan.
let S = { n: 4, k: 4, but: 1, niveau: 1, mode: 0, nbh: 2, ens: 1, noms: [], son: 1, vitesse: 1, G: null, bilan: { j: 0, g: 0 } };
let G = null, moi = 0, ecran = '', minuteur = 0, vu = -1, U = {}, voile = -1, fini = false;
const garde = () => { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch {} };
const son = n => { if (S.son) Sons[n](); };
const apres = (ms, f) => { clearTimeout(minuteur); minuteur = setTimeout(f, ms); };
// Ordre des places : ensemble, le premier ami est mon partenaire ; sinon il joue contre moi.
const ordre = (n, ens) => ens ? M.serie(n / 2).flatMap(i => [i, i + n / 2]) : M.serie(n);
const seulIci = () => Ligne.actif() || G.humains.filter(Boolean).length < 2;
const nom = j => G.noms[j] + (Ligne.absent(j) ? ' (absent)' : '');
const toi = j => j === moi && seulIci() ? 'Vous' : G.noms[j];
const montre = e => { ecran = e; $('accueil').hidden = e === 'jeu'; $('jeu').hidden = e !== 'jeu'; };
const seg = (id, l, v) => `<div class="seg" role="group">${l.map(([x, t]) => `<button data-r="${id}" data-v="${x}" aria-pressed="${x === v}">${t}</button>`).join('')}</div>`;
const boite = h => { $('contenu').innerHTML = h; if (!$('boite').open) $('boite').showModal(); $('boite').scrollTop = 0; const t = $('contenu').querySelector('h2'); if (t) { t.tabIndex = -1; t.focus(); } };
const ferme = () => { if ($('boite').open) $('boite').close(); };
const tetes = l => `<svg class="troupe" viewBox="0 0 ${l.length * 40 + 20} 62" aria-hidden="true">${l.map(([c, k], i) => `<g transform="translate(${30 + i * 40} ${i % 2 ? 40 : 32}) scale(${i % 2 ? 2.3 : 2.6})">${mouton(c, k)}</g>`).join('')}</svg>`;

// ---------- Accueil ----------
const accueil = () => {
  clearTimeout(minuteur); Plateau.arrete(); G = null; voile = -1; $('voile').hidden = true; montre('accueil');
  const amis = S.mode === 1, n = S.n;
  $('accueil').innerHTML = `<div class="titre"><a class="versjeux" href="../">‹ Quinte Folle</a><h1>Au Bercail</h1>${tetes(M.serie(8).map(i => [TEINTES[i >> 1][i % 2], i % 2 === 0]))}</div><div class="regle"><div class="pile">
<div class="choix"><span>Avec qui</span>${seg('mode', [[0, 'Seul'], [1, 'Même téléphone'], [2, 'À distance']], S.mode)}</div>
<div class="choix"><span>Joueurs</span>${seg('n', [[4, '4'], [6, '6'], [8, '8']], n)}</div>
${amis ? `<div class="choix"><span>Humains</span>${seg('nbh', [2, 3, 4].map(x => [x, x]), S.nbh)}</div>` : ''}
${S.mode ? `<div class="choix"><span>Votre ami</span>${seg('ens', [[1, 'Partenaire'], [0, 'Adversaire']], S.ens)}</div>` : ''}
<div class="choix"><span>Robots</span>${seg('niveau', NIVEAUX.map((t, i) => [i, t]), S.niveau)}</div>
<div class="choix"><span>Partie</span>${seg('duree', [['4', 'Complète'], ['2', 'Courte']], String(S.k))}</div>
<div class="choix"><span>Victoire à</span>${seg('but', [[1, '1 point'], [2, '2 points'], [3, '3 points']], S.but)}</div>
${S.mode === 2 ? '<div class="duo"><button class="go" id="creer">Inviter</button><button class="gris" id="rejoindre">J’ai un code</button></div>' : `<button class="go" id="jouer">Jouer</button>`}
${S.ligne ? '<button class="gris" id="retourLigne">Revenir à la partie à distance</button>' : S.G ? `<button class="gris" id="reprendre">Reprendre la partie en cours</button>` : ''}
<div class="liens"><button id="regles">Règles</button><button id="partager">Partager, installer</button><button id="options">Réglages</button></div></div></div>`;
};
const regle = (r, v) => { const x = Number(v); if (r === 'duree') S.k = x; else S[r] = x; garde(); };
const lance = () => {
  const n = S.n, nh = S.mode === 1 ? S.nbh : 1, pl = ordre(n, S.ens).slice(0, nh);
  if (nh > 1) return saisie(pl);
  debute(pl, [propre(S.noms[0]) || 'Vous']);
};
const saisie = pl => boite(`<h2>Qui joue ?</h2>${pl.map((j, i) => `<label class="champ">Joueur ${i + 1}, ${i && j === M.ami({ n: S.n }, pl[0]) ? 'partenaire du joueur 1' : 'équipe ' + NOMS_EQ[j % (S.n / 2)].toLowerCase()}<input class="prenom" maxlength="12" autocomplete="off" value="${propre(S.noms[i])}" placeholder="Prénom"></label>`).join('')}<button class="go" id="okNoms">Commencer</button>`);
const nomsDe = (n, pl, l) => { const vus = [], r = M.serie(n).map(() => ''); pl.forEach((j, i) => { let x = l[i], k = 2; while (vus.includes(x)) x = l[i].slice(0, 10) + ' ' + k++; vus.push(x); r[j] = x; }); const b = ROBOTS.filter(x => !vus.includes(x)); return r.map(x => x || b.shift()); };
const debute = (pl, l) => {
  G = M.nouvelle({ n: S.n, k: S.k, but: S.but, niveau: S.niveau, humains: M.serie(S.n).map(j => pl.includes(j)), noms: nomsDe(S.n, pl, l) });
  S.G = G; entreEnJeu(pl[0]); son('distribue');
};
const entreEnJeu = j => { ferme(); moi = j; vu = G.r.seq; U = {}; fini = false; montre('jeu'); avance(); };

// ---------- Coups possibles pour la carte choisie ----------
const maMain = () => G.r.mains[moi], monTour = () => !G.scores && voile < 0 && M.attend(G).includes(moi) && G.humains[moi] && !U.envoi && !Plateau.bouge;
const choisit = i => {
  const v = maMain()[i]; U = { i }; if (G.r.phase === 'echange') return;
  const c = M.troupeau(G, moi); U.c = c; U.v = v; U.jouables = M.cartesJouables(G, moi);
  if (!U.jouables[i]) return;
  if (v === 7) { U.P = M.copie(G.r.P); U.s = []; return; }
  U.l = M.coups(G, G.r.P, c, v).map(x => ({ q: x.q, o: M.bouge(G, M.copie(G.r.P), c, v, x.q) })); U.pick = []; U.q = U.l.length === 1 ? 0 : -1;
};
const reste = () => 7 - U.s.length;
const pas7 = (k, e) => { const l = M.pas7(G, U.P, U.c, reste()).filter(x => x[0] === k), x = l.find(x => x[1] === e) || (e === undefined && l[0]); if (!x) return son('non'); U.s.push(x); refait7(); son('pas'); };
const refait7 = () => { U.P = M.copie(G.r.P); for (const [k, e] of U.s) { M.pas(G, U.P, U.c, k, e); const m = U.P[U.c][k]; if (m.z === 1) U.P.forEach((t, d) => t.forEach((x, i) => { if (x.z === 1 && x.p === m.p && !(d === U.c && i === k)) t[i] = { z: 0, p: i }; })); } };
const suite7 = () => { if (!U.s.length) return null; const k = U.s[U.s.length - 1][0]; let P = U.P, l = []; for (let r = reste(); r; r--) { const x = M.pas7(G, P, U.c, r).find(x => x[0] === k); if (!x) return null; l.push(x); const Q = M.copie(P); M.pas(G, Q, U.c, k, x[1]); const m = Q[U.c][k]; if (m.z === 1) Q.forEach((t, d) => t.forEach((y, i) => { if (y.z === 1 && y.p === m.p && !(d === U.c && i === k)) t[i] = { z: 0, p: i }; })); P = Q; } return l; };
const coupPret = () => G.r.phase === 'echange' ? U.i !== undefined : U.i === undefined ? false : U.s ? !reste() : U.l ? U.q >= 0 : !U.jouables?.some(Boolean);
const action = () => G.r.phase === 'echange' ? ['don', U.i] : U.s ? ['joue', U.i, ['7', U.s]] : U.l ? ['joue', U.i, U.l[U.q].q] : ['jette', U.i];

// Pions et arrivées à montrer ; « f » dit quoi faire si on touche l'endroit.
const cibles = () => {
  const l = []; if (!monTour() || U.i === undefined || G.r.phase !== 'jeu') return l;
  const P = U.P || G.r.P, au = (c, k) => Plateau.pos(P, c, k), c = U.c;
  if (U.s) {
    if (!reste()) return l; const p = M.pas7(G, P, c, reste());
    for (const k of new Set(p.map(x => x[0]))) { l.push({ ...au(c, k), t: U.s.length && U.s[U.s.length - 1][0] === k ? 'pris' : 'peut', f: () => pas7(k) }); if (p.filter(x => x[0] === k).length > 1) { const m = P[c][k]; l.push({ ...Plateau.lieu(c, 1, (m.p + 1) % M.tour(G)), t: 'autre', f: () => pas7(k, 0) }); } }
    return l;
  }
  if (!U.l) return l;
  const touche = id => () => { const a = x => x.q[0] === 'p' ? [[c, x.q[1]].join(), [x.q[2], x.q[3]].join()] : [[c, x.q[1]].join()], ok = pk => U.l.map((x, i) => pk.every(y => a(x).includes(y)) ? i : -1).filter(i => i >= 0);
    let pk = U.pick.includes(id) ? [id] : [...U.pick, id].slice(-2), r = ok(pk); if (!r.length) { pk = [id]; r = ok(pk); } U.pick = pk;
    if (U.l[0].q[0] === 'p') U.q = r.length === 1 ? r[0] : -1; else U.q = r[(r.indexOf(U.q) + 1) % r.length]; };
  const vus = new Set(), ch = U.l[U.q];
  U.l.forEach((x, i) => {
    const de = [[c, x.q[1]]]; if (x.q[0] === 'p') de.push([x.q[2], x.q[3]]);
    for (const [d, k] of de) { const id = [d, k].join(); if (vus.has(id)) continue; vus.add(id); const pris = ch ? de0(ch, c).includes(id) : U.pick.includes(id); l.push({ ...au(d, k), t: pris ? 'pris' : 'peut', f: touche(id) }); }
    if (x.q[0] !== 'p') { const f = x.o.traces[0].l, m = f[f.length - 1]; if (i === U.q) l.push({ ...Plateau.lieu(c, ...m), t: 'but', f: () => {} }); else if (ch && ch.q[1] === x.q[1] && ch.q[0] === x.q[0]) l.push({ ...Plateau.lieu(c, ...m), t: 'autre', f: () => { U.q = i; } }); }
  });
  if (ch) for (const [d, k] of ch.o.manges) l.push({ ...au(d, k), t: 'aie' });
  return l;
};
const de0 = (x, c) => x.q[0] === 'p' ? [[c, x.q[1]].join(), [x.q[2], x.q[3]].join()] : [[c, x.q[1]].join()];
const manges = () => { if (U.s) { const o = M.bouge(G, M.copie(G.r.P), U.c, 7, ['7', U.s]); if (o) return o.manges; const l = []; U.P.forEach((t, d) => t.forEach((m, k) => { if (m.z === 0 && G.r.P[d][k].z) l.push([d, k]); })); return l; } return U.l?.[U.q]?.o.manges || []; };

// ---------- Dessin de la partie ----------
const phrase = () => {
  const r = G.r, at = M.attend(G), b = M.ami(G, moi);
  if (G.scores || r.phase === 'fin') return `L’équipe ${NOMS_EQ[r.gagnant].toLowerCase()} a tout rentré.`;
  if (voile >= 0) return '';
  if (!at.includes(moi) || !G.humains[moi]) return r.phase === 'echange' ? 'Les autres choisissent leur carte à donner.' : `Au tour de ${nom(r.tour)}.`;
  if (U.envoi) return 'Envoi du coup…';
  if (r.phase === 'echange') return U.i === undefined ? `Donnez une carte à ${G.noms[b]}, votre partenaire.` : `Donner cette carte à ${G.noms[b]} ?`;
  const c = M.troupeau(G, moi), pour = c !== moi ? `Vous jouez pour ${G.noms[c]}. ` : '';
  if (U.i === undefined) return pour + (M.cartesJouables(G, moi).some(Boolean) ? 'À vous. Choisissez une carte.' : 'Aucune carte jouable : jetez-en une.');
  if (!U.jouables[U.i]) return U.jouables.some(Boolean) ? 'Cette carte n’est pas jouable maintenant.' : 'Jeter cette carte ?';
  const g = manges(), eq = M.equipe(G, moi), txt = !g.length ? '' : g.some(([d]) => M.equipe(G, d) === eq) ? `Attention, vous mangez ${g.some(([d]) => d === c) ? 'un de vos moutons' : 'un mouton de votre équipe'}. ` : `Vous mangez ${[...new Set(g.map(([d]) => G.noms[d]))].join(' et ')}. `;
  if (U.s) return reste() ? `${txt}Touchez un mouton pour l’avancer d’une case. Encore ${reste()}.` : txt + 'Les 7 cases sont réparties.';
  if (U.q >= 0) return txt || (U.v === 'P' ? 'Les deux moutons échangent leur place.' : 'Le mouton ira sur la case en pointillé.');
  return U.v === 'P' ? (U.pick.length ? 'Touchez l’autre mouton.' : 'Touchez les deux moutons à permuter.') : 'Touchez le mouton à bouger.';
};
const carte = (v, i, o = {}) => { const [k, t] = CARTES[genre(v)]; return `<button class="carte${o.non ? ' non' : ''}${o.recue ? ' recue' : ''}" style="--k:${k}" data-i="${i}" aria-pressed="${U.i === i}" aria-label="${v === 'P' ? 'Permuter' : v === 4 ? 'Reculer de 4' : v === 7 ? 'Sept fois une case' : v}, ${t}${o.non ? ', pas jouable' : ''}"><b>${signe(v)}</b><span>${t}</span></button>`; };
const eqCss = e => `--c1:${TEINTES[e][0]};--c2:${TEINTES[e][1]}`;
const dessine = () => {
  if (ecran !== 'jeu' || !G) return;
  const r = G.r, noms = M.serie(G.n).map(j => j === moi && seulIci() ? 'Vous' : G.noms[j]), pts = M.points(G), E = M.serie(G.n / 2);
  $('points').innerHTML = E.map(e => `<span class="eq${e === M.equipe(G, moi) && seulIci() ? ' nous' : ''}" style="${eqCss(e)}"><i></i><span><b>${pts[e]}</b> <small>${M.rentres(r.P, e) + M.rentres(r.P, e + G.n / 2)}/${2 * G.k}</small></span></span>`).join('');
  $('points').setAttribute('aria-label', 'Compteur : ' + E.map(e => `${NOMS_EQ[e]} ${pluriel(pts[e], 'point')}, ${M.rentres(r.P, e) + M.rentres(r.P, e + G.n / 2)} moutons rentrés sur ${2 * G.k}`).join(' ; '));
  if (Plateau.prepare(G, seulIci() ? moi : 0, noms)) {
    if (!Plateau.bouge) { Plateau.place(U.P || r.P); Plateau.marques(cibles()); }
    Plateau.tour(r.phase === 'jeu' ? [r.tour] : []);
    const d = r.dernier; Plateau.centre(d ? `<g text-anchor="middle"><rect x="-23" y="-34" width="46" height="50" rx="13" fill="${d.jete ? '#d5dfca' : CARTES[genre(d.v)][0]}" stroke="#10231d" stroke-width="2"/><circle cy="-25" r="3.2" fill="#10231d"/><text y="6" style="font-family:Bagel;font-weight:400" font-size="${d.v === 7 ? 19 : 25}">${signe(d.v)}</text><text y="33" font-size="13">${toi(d.j)}${d.jete ? (toi(d.j) === 'Vous' ? ' jetez' : ' jette') : ''}</text></g>` : '');
  }
  const cache = voile >= 0 || !seulIci() && !M.attend(G).includes(moi), H = maMain(), t = monTour(), jeu = t && r.phase === 'jeu' ? M.cartesJouables(G, moi) : null, rien = jeu && !jeu.some(Boolean);
  $('etat').textContent = phrase();
  $('main').innerHTML = cache ? '' : H.map((v, i) => carte(v, i, { non: jeu && !rien && !jeu[i], recue: r.phase === 'jeu' && H.length === 4 && r.don[moi] === i && r.recu[moi] === v })).join('');
  const b = []; if (G.scores) b.push('<button class="go" id="voirScores">Compteur de points</button>');
  else if (t) {
    const pret = coupPret(); b.push(`<button class="go" id="valide" ${pret ? '' : 'disabled'}>${r.phase === 'echange' ? 'Donner' : rien ? 'Jeter' : 'Jouer'}</button>`);
    if (U.s?.length) { b.push('<button class="gris" id="defait">Annuler le pas</button>'); if (reste() > 1 && suite7()) b.push('<button class="gris" id="tout">Finir avec lui</button>'); }
    else if (U.l?.length > 1) b.push('<button class="gris" id="autre">Autre coup</button>');
    if (!U.s?.length) b.push('<button class="gris" id="conseil">Conseil</button>');
  }
  $('gestes').innerHTML = b.join('');
};

// ---------- Déroulement ----------
const robotJoue = j => !G.humains[j] || Ligne.absent(j);
const avance = () => {
  clearTimeout(minuteur); if (!G) return;
  if (!Ligne.actif()) S.G = G; garde(); Ligne.diffuse();
  const r = G.r, at = M.attend(G), hum = at.filter(j => !robotJoue(j));
  if (!Ligne.actif()) { if (hum.length && !hum.includes(moi)) { if (seulIci()) moi = hum[0]; else voile = hum[0]; } else voile = -1; }
  anime(suite);
};
// Montre le dernier coup s'il est nouveau, puis continue.
const anime = f => {
  const d = G.r.dernier, neuf = d && d.seq > vu && G.r.seq - d.seq <= 1; vu = G.r.seq;
  if (!neuf) { rideau(); dessine(); return f(); }
  U = {}; dessine(); if (d.jete) son('carte'); $('main').inert = true;
  Plateau.rejoue(G, [1.4, 1, .55][S.vitesse], son, () => { $('main').inert = false; rideau(); dessine(); f(); }); dessine();
};
const rideau = () => {
  const v = $('voile'); v.hidden = voile < 0 || !!G.scores; if (v.hidden) return;
  v.innerHTML = `<svg viewBox="-15 -15 30 30" aria-hidden="true">${mouton(teinte(G.n, voile), voile < G.n / 2)}</svg><h2>Au tour de ${G.noms[voile]}</h2><p>Passez le téléphone, les cartes sont cachées.</p><button class="go" id="devoile">C’est moi</button>`;
};
const suite = () => {
  if (!G || Ligne.invite()) return; const r = G.r;
  if (r.phase === 'fin') { if (!G.scores) apres(700, () => { M.compte(G); if (M.partieFinie(G)) { S.bilan.j++; if (seulIci() && M.points(G)[M.equipe(G, moi)] >= G.but) S.bilan.g++; } garde(); Ligne.diffuse(); finDeManche(); }); return; }
  const bots = M.attend(G).filter(robotJoue); if (!bots.length) return;
  const lent = r.phase === 'echange' ? 350 : (r.dernier?.jete ? 900 : 620);
  apres(lent * RYTHME[S.vitesse], () => { if (document.querySelector('#boite[open]') && !Ligne.actif()) return apres(400, suite); for (const j of r.phase === 'echange' ? bots : bots.slice(0, 1)) M.applique(G, j, M.robot(G, j, G.niveau)); if (r.phase === 'jeu' && !r.dernier) son('distribue'); avance(); });
};
const finDeManche = () => { dessine(); son(M.points(G)[M.equipe(G, moi)] && G.r.gagnant === M.equipe(G, moi) ? 'gagne' : 'rentre'); scores(); };
const joue = a => {
  if (Ligne.invite()) { U.envoi = 1; dessine(); return Ligne.demande({ t: 'act', a }); }
  const s7 = !!U.s; if (!M.applique(G, moi, a)) { son('non'); U = {}; return dessine(); }
  U = {}; if (a[0] !== 'joue') son('carte'); if (s7) vu = G.r.seq; avance();
};
const montreAvis = a => { if (!a || !monTour()) return; choisit(a[1]); if (a[0] === 'joue') { if (U.s) { U.s = a[2][1]; refait7(); } else { const q = JSON.stringify(a[2]); U.q = U.l.findIndex(x => JSON.stringify(x.q) === q); if (U.q >= 0) U.pick = de0(U.l[U.q], U.c); } } dessine(); };

// ---------- Compteur de points ----------
const scores = () => {
  const E = M.serie(G.n / 2), pts = M.points(G), F = G.scores, bout = M.partieFinie(G), g = G.r.gagnant, titre = !F ? 'Compteur de points' : bout ? `${NOMS_EQ[g]} gagne la partie` : `${NOMS_EQ[g]} marque 1 point`;
  boite(`<h2>${titre}</h2>${F ? tetes([[TEINTES[g][0], 1], [TEINTES[g][1], 0]]) : ''}<table><thead><tr><th></th>${E.map(e => `<th scope="col" style="${eqCss(e)}"><i></i>${toi(e)}<br>${toi(e + G.n / 2)}</th>`).join('')}</tr></thead><tbody><tr><th scope="row">Points</th>${pts.map(p => `<td><b>${p}</b></td>`).join('')}</tr>${G.histo.map((h, i) => `<tr><th scope="row">Manche ${i + 1}</th>${h.r.map((x, e) => `<td>${h.g === e ? '1 point' : x + '/' + 2 * G.k}</td>`).join('')}</tr>`).join('')}${F ? '' : `<tr><th scope="row">En cours</th>${E.map(e => `<td>${M.rentres(G.r.P, e) + M.rentres(G.r.P, e + G.n / 2)}/${2 * G.k}</td>`).join('')}</tr>`}</tbody></table><p class="sm">La première équipe qui rentre ses ${2 * G.k} moutons marque 1 point. ${G.but > 1 ? `Il faut ${G.but} points pour gagner la partie.` : 'Un point suffit pour gagner la partie.'} Les fractions comptent les moutons rentrés.</p>${F ? Ligne.invite() ? `<p>${G.noms[0]} lance la suite.</p><button class="gris" id="quitter">Quitter</button>` : `<div class="duo"><button class="go" id="encore">${bout ? 'Rejouer' : 'Manche suivante'}</button><button class="gris" id="quitter">Accueil</button></div>` : '<button class="gris" data-ferme>Fermer</button>'}`);
};
const encore = () => { ferme(); if (M.partieFinie(G)) { const { n, k, but, niveau, humains, noms } = G; G = M.nouvelle({ n, k, but, niveau, humains, noms }); } else { G.scores = false; M.manche(G); } vu = G.r.seq; U = {}; son('distribue'); avance(); };

// ---------- Boîtes ----------
const REGLES = () => `<h2>Règles</h2><p>Chaque équipe de deux ramène ses moutons au bercail. Ils sortent de l’enclos, font un tour complet, puis rentrent dans les cases de leur couleur. Votre partenaire est assis en face de vous.</p>
<p><strong>À chaque donne</strong>, on reçoit quatre cartes et on en donne une à son partenaire sans rien dire. Puis chacun joue une carte à son tour.</p>
<ul><li><strong>1 et 10</strong> : sortir un mouton de l’enclos, ou avancer.</li><li><strong>2, 3, 5, 6, 8, 9, 12</strong> : avancer d’autant de cases.</li><li><strong>−4</strong> : reculer de quatre cases. Astuce : un mouton qui vient de sortir peut reculer, puis rentrer sans faire le tour.</li><li><strong>7×1</strong> : sept cases à répartir entre vos moutons. Ceux qu’ils dépassent sont mangés, même les vôtres.</li><li><strong>⇄</strong> : échanger la place d’un de vos moutons avec un autre mouton sur le chemin.</li></ul>
<p><strong>Manger</strong> : finir pile sur un mouton le renvoie à l’enclos, même celui d’un partenaire. Sinon, on dépasse sans dommage.</p>
<p><strong>Mouton au piquet</strong> : celui qui vient de sortir est derrière sa barrière tant qu’il n’a pas bougé. Personne ne peut le dépasser, le manger ni l’échanger. Seul son berger peut l’échanger.</p>
<p><strong>Rentrer</strong> : il faut une carte qui avance et le bon compte. Au bercail, on ne se dépasse pas et on ne risque plus rien. Une carte trop forte oblige à repartir pour un tour.</p>
<p><strong>Obligation</strong> : si une carte est jouable, il faut jouer, même à son désavantage. Sinon, on en jette une.</p>
<p><strong>Fin</strong> : quand tous vos moutons sont rentrés, vous jouez ceux de votre partenaire. La première équipe au complet marque 1 point.</p>
<p class="sm">Entre deux départs, il y a 16 cases à 4 joueurs, 12 à 6 et 10 à 8, pour garder des parties de durée proche. En partie courte, chacun a deux moutons au lieu de quatre.</p><button class="gris" data-ferme>Fermer</button>`;
const partage = () => { const q = qrcode(0, 'M'); q.addData(ADRESSE); q.make(); boite(`<h2>Partager le jeu</h2><div class="qr" role="img" aria-label="QR code du jeu">${q.createSvgTag({ scalable: true, margin: 0 })}</div><p class="lien">${ADRESSE}</p><button class="go" id="envoieJeu">Envoyer le lien</button><p><strong>Installer sur iPhone</strong> : dans Safari, touchez Partager, puis « Sur l’écran d’accueil ».</p><p><strong>Installer sur Android</strong> : dans Chrome, ouvrez le menu, puis « Ajouter à l’écran d’accueil ».</p><button class="gris" data-ferme>Fermer</button>`); };
const options = () => boite(`<h2>${G ? 'Menu' : 'Réglages'}</h2>${G ? '<button class="gris" id="regles">Règles</button>' : ''}<p>Sons</p>${seg('son', [[1, 'Avec'], [0, 'Sans']], S.son)}<p>Vitesse des robots</p>${seg('vitesse', [[0, 'Lente'], [1, 'Normale'], [2, 'Rapide']], S.vitesse)}<p class="sm">Bilan : ${pluriel(S.bilan.j, 'partie')} finie${S.bilan.j > 1 ? 's' : ''}, ${pluriel(S.bilan.g, 'victoire')}.</p>${G ? '<div class="duo"><button class="go" data-ferme>Continuer</button><button class="gris" id="quitter">Quitter la partie</button></div>' : `<p class="sm">Version ${VERSION}. Polices Bagel Fat One et Albert Sans, licence SIL Open Font License. QR code : Kazuhiko Arase, licence MIT.</p><button class="gris" data-ferme>Fermer</button>`}`);
const envoie = (texte, url, b) => { const fait = () => navigator.clipboard?.writeText(texte + '\n' + url).then(() => { b.textContent = 'Lien copié'; }, () => {}); if (navigator.share) navigator.share({ title: 'Au Bercail', text: texte, url }).catch(x => x.name === 'AbortError' || fait()); else fait(); };
const quitte = () => { ferme(); if (G && G.scores && M.partieFinie(G)) S.G = null; Ligne.quitte(); garde(); accueil(); };

const GESTES = {
  jouer: lance, okNoms: () => { const l = [...document.querySelectorAll('.prenom')].map((x, i) => propre(x.value) || 'Joueur ' + (i + 1)); l.forEach((x, i) => { S.noms[i] = /^Joueur \d$/.test(x) ? '' : x; }); const pl = ordre(S.n, S.ens).slice(0, l.length); debute(pl, l); },
  reprendre: () => { G = S.G; if (G.scores) { entreEnJeu(G.humains.indexOf(true)); return scores(); } entreEnJeu(G.humains.indexOf(true)); },
  regles: () => boite(REGLES()), partager: partage, options, menu: options, points: scores, voirScores: scores, encore, quitter: quitte, envoieJeu: b => envoie('Viens jouer Au Bercail !', ADRESSE, b),
  devoile: () => { moi = voile; voile = -1; U = {}; $('voile').hidden = true; dessine(); },
  valide: () => joue(action()), defait: () => { U.s.pop(); refait7(); dessine(); }, tout: () => { U.s.push(...suite7()); refait7(); son('pas'); dessine(); },
  autre: () => { U.q = (U.q + 1) % U.l.length; U.pick = de0(U.l[U.q], U.c); dessine(); },
  conseil: () => { if (Ligne.invite()) return Ligne.demande({ t: 'avis' }); montreAvis(M.robot(G, moi, 2)); },
  creer: () => Ligne.cree(), rejoindre: () => Ligne.saisie(''), entrer: () => Ligne.entre(), demarrer: () => Ligne.demarre(), inviter: b => Ligne.envoieLien(b), partir: () => { Ligne.quitte(); accueil(); }, retourLigne: () => Ligne.reprend()
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.ferme !== undefined) return ferme();
  if (b.dataset.r) { regle(b.dataset.r, b.dataset.v); if ($('boite').open) options(); else accueil(); return; }
  if (b.dataset.i !== undefined) { if (!monTour()) return; const i = +b.dataset.i; if (U.i === i && !U.s?.length) U = {}; else choisit(i); son('carte'); return dessine(); }
  GESTES[b.id]?.(b);
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); (($('boite').open ? $('okNoms') : $('entrer')))?.click(); } });
Plateau.svg.addEventListener('click', e => {
  if (!monTour() || !Plateau.D) return; const p = Plateau.touche(e); let m = null, d = Math.max(30, Plateau.D.r * 2.6);
  for (const c of cibles()) { if (!c.f) continue; const x = Math.hypot(c.x - p.x, c.y - p.y) + (c.t === 'but' ? 6 : 0); if (x < d) { d = x; m = c; } }
  if (m) { m.f(); dessine(); }
});
$('boite').addEventListener('click', e => { if (e.target === $('boite')) ferme(); });
let ajuste; const taille = () => { clearTimeout(ajuste); ajuste = setTimeout(() => { if (ecran === 'jeu') { dessine(); } }, 60); };
if (window.ResizeObserver) new ResizeObserver(taille).observe($('pre')); else addEventListener('resize', taille);

(() => {
  try { S = { ...S, ...JSON.parse(localStorage.getItem(CLE) || '{}') }; } catch {}
  accueil(); const c = location.hash.slice(1).toUpperCase();
  if (/^[A-Z0-9]{6}$/.test(c)) { history.replaceState(null, '', location.pathname + location.search); Ligne.saisie(c, true); }
  else if (S.ligne && Date.now() - S.ligne.t < 600000) Ligne.reprend();
  // Une nouvelle version s'affiche d'elle-même quand on est à l'accueil.
  const enLigne = location.hostname.endsWith('.github.io');
  const neuve = async () => { if (document.visibilityState !== 'visible' || ecran !== 'accueil' || $('boite').open) return; try { const v = (await (await fetch('../version.txt', { cache: 'no-store' })).text()).trim(); if (/^[0-9a-f]{8}$/.test(v) && v !== VERSION && sessionStorage.maj !== v && ecran === 'accueil' && !$('boite').open) { sessionStorage.maj = v; location.reload(); } } catch {} };
  if (enLigne) { document.addEventListener('visibilitychange', neuve); addEventListener('pageshow', neuve); }
  if (enLigne && 'serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js', { updateViaCache: 'none' }).catch(() => {});
})();
