// Accueil, déroulement des parties et compteur de points, communs à tous les jeux.
{
const $ = i => document.getElementById(i);
// APPLI vient de config.js : un seul jeu (solo) ou tous, avec son adresse et sa propre sauvegarde.
const CLE = APPLI.cle, EXT = APPLI.solo || typeof AILLEURS === 'undefined' ? {} : AILLEURS, ORDRE = ['zou', 'marche', 'rien', 'woo', 'goutte', ...Object.keys(EXT)];
const NIVEAUX = ['Facile', 'Normal', 'Redoutable'], RYTHME = [1.7, 1, .5], TEINTE = { zou: '#f2492f', ciel: '#6cc5ff', rien: '#c3dc3f', woo: '#8f9dff', goutte: '#f7b733', marche: '#ff9cc2' };
const NOMS = ['Vous', 'Goupil', 'Bruno', 'Minerve', 'Jeannot', 'Blaise', 'Sylvain', 'Filou'];
const reduit = matchMedia('(prefers-reduced-motion:reduce)').matches;

// S est tout ce qui est enregistré : une partie par jeu, les réglages et les bilans.
// S.jeu reste toujours un jeu de cartes ; S.ext est la carte choisie quand le jeu a sa propre page (ailleurs.js).
let S = { jeu: 'zou', mode: 0, nbh: 2, noms: [], son: 1, vitesse: 1, ext: '', reg: {}, G: {}, bilan: {} };
let G = null, moi = 0, voile = -1, U = {}, ecran = '', minuteur = 0, avis = null, verrou = 0;
const J = () => JEUX[G ? G.jeu : S.jeu];
const reg = (id = S.jeu) => ({ n: JEUX[id].n0, f: JEUX[id].f0, niveau: 1, ...S.reg[id] });
const garde = () => { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch {} };
const son = n => { if (S.son) Sons[n](); };
const propre = t => String(t ?? '').replace(/[^\p{L}\p{N} '’.-]/gu, '').replace(/'/g, '’').trim().slice(0, 12);
const libFin = (f, id) => f.lib || (f.t === 'm' ? `${f.n} manche${f.n > 1 ? 's' : ''}` : `${f.n} ${JEUX[id].unite ? JEUX[id].unite + 's' : 'points'}`);
const unite = n => J().unite ? `${moins(n)} ${J().unite}${Math.abs(n) > 1 ? 's' : ''}` : pt(n);

// ---------- Personnages ----------
const corps = [
  '<circle cx="30" cy="32" r="24" fill="#ffe0bd"/><path d="M6 30Q8 5 30 6Q52 5 54 30Q46 17 30 18Q14 17 6 30Z" fill="#7a3b16"/>',
  '<path d="M7 4L25 15H35L53 4L55 32Q50 52 30 57Q10 52 5 32Z" fill="#e8631c"/><path d="M5 33Q20 34 30 57Q10 52 5 33ZM55 33Q40 34 30 57Q50 52 55 33Z" fill="#fffaf0"/>',
  '<circle cx="12" cy="14" r="9" fill="#7a4a26"/><circle cx="48" cy="14" r="9" fill="#7a4a26"/><circle cx="30" cy="33" r="24" fill="#96602f"/><ellipse cx="30" cy="44" rx="13" ry="10" fill="#e6bd8a"/>',
  '<path d="M7 5Q30 18 53 5Q58 34 48 48Q30 64 12 48Q2 34 7 5Z" fill="#b58a5a"/><circle cx="21" cy="32" r="11" fill="#fffaf0"/><circle cx="39" cy="32" r="11" fill="#fffaf0"/>',
  '<ellipse cx="19" cy="13" rx="7" ry="14" fill="#f4eef0"/><ellipse cx="41" cy="13" rx="7" ry="14" fill="#f4eef0"/><ellipse cx="19" cy="14" rx="3" ry="9" fill="#f59ab0"/><ellipse cx="41" cy="14" rx="3" ry="9" fill="#f59ab0"/><circle cx="30" cy="37" r="21" fill="#f4eef0"/>',
  '<circle cx="11" cy="17" r="7" fill="#24102e"/><circle cx="49" cy="17" r="7" fill="#24102e"/><circle cx="30" cy="34" r="24" fill="#fffaf0"/><path d="M14 16Q24 20 27 40H16Q8 28 14 16ZM46 16Q36 20 33 40H44Q52 28 46 16Z" fill="#7d8794"/>',
  '<path d="M20 18Q8 16 7 2M12 12L3 11M40 18Q52 16 53 2M48 12L57 11" stroke="#6b431f" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="30" cy="36" rx="18" ry="22" fill="#d08f52"/><ellipse cx="30" cy="48" rx="11" ry="9" fill="#f3d6b0"/>',
  '<path d="M8 5L24 14H36L52 5L54 32Q48 54 30 56Q12 54 6 32Z" fill="#a9b4bf"/><path d="M8 30Q18 23 30 32Q42 23 52 30Q48 41 36 39L30 35L24 39Q12 41 8 30Z" fill="#59636f"/><circle cx="22" cy="33" r="6" fill="#fff"/><circle cx="38" cy="33" r="6" fill="#fff"/>'
];
const tete = (j, p) => `<svg class="tete" viewBox="0 0 60 60" aria-hidden="true">${corps[j]}<g fill="#24102e"><ellipse cx="22" cy="33" rx="3" ry="4.3"/><ellipse cx="38" cy="33" rx="3" ry="4.3"/></g>${p >= 40 ? '<path d="M23 48Q30 40 37 48" stroke="#24102e" stroke-width="3" fill="none" stroke-linecap="round"/>' : p >= 12 ? '<path d="M24 45H36" stroke="#24102e" stroke-width="3" stroke-linecap="round"/>' : '<path d="M22 41H38Q36 50 30 50Q24 50 22 41Z" fill="#24102e"/>'}</svg>`;

// ---------- Accueil : une main de cartes, une par jeu ----------
const ART = {
  zou: '<rect width="100" height="150" fill="#fffaf0"/><path d="M0 0H100V40Z" fill="#ff7fb0"/><path d="M100 40V104L0 0Z" fill="#ffb02e"/><path d="M100 104V150H62L0 0Z" fill="#2fd0c0"/><path d="M62 150H0V0Z" fill="#a68bff"/><g transform="rotate(-14 58 80)"><path d="M30 62H86L52 104H88" fill="none" stroke="#24102e" stroke-width="21" stroke-linejoin="round" stroke-linecap="round"/><path d="M30 62H86L52 104H88" fill="none" stroke="#fffaf0" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"/></g>',
  ciel: '<rect width="100" height="150" fill="#1f5fd0"/><circle cx="60" cy="62" r="60" fill="#3f86ea"/><circle cx="60" cy="62" r="42" fill="#ffe14d"/><text x="60" y="87" text-anchor="middle" font-family="Shrikhand" font-size="70" fill="#1b2f7a">7</text><path d="M0 150V118Q12 98 30 108Q42 88 62 102Q82 92 100 112V150Z" fill="#fff"/><path d="M0 150V134Q20 120 40 131Q64 118 100 134V150Z" fill="#cfe4ff"/>',
  rien: `<rect width="100" height="150" fill="#24543c"/>${[[28, 14, '#24543c'], [64, 14, '#ffb488'], [28, 60, '#b9a2ff'], [64, 60, '#fff'], [28, 106, '#8fe3b4'], [64, 106, '#24543c']].map(([x, y, f], i) => `<rect x="${x}" y="${y}" width="30" height="40" rx="5" fill="${f}" stroke="#fffaf0" stroke-width="2.5"/>${['', '7', '−2', '0', '3', ''][i] ? `<text x="${x + 15}" y="${y + 29}" text-anchor="middle" font-family="Figtree" font-weight="900" font-size="24" fill="#24102e">${['', '7', '−2', '0', '3', ''][i]}</text>` : `<path d="M${x + 8} ${y + 20}H${x + 22}" stroke="#c3dc3f" stroke-width="5" stroke-linecap="round"/>`}`).join('')}`,
  woo: '<rect width="100" height="150" fill="#4a2590"/><circle cx="60" cy="58" r="46" fill="#ffe9a8"/><circle cx="82" cy="40" r="7" fill="#f4d27c"/><path d="M0 150V120L14 96L28 122L46 100L60 122L78 94L92 118L100 104V150Z" fill="#17463c"/><use href="#f5" x="20" y="34" width="80" height="70"/>',
  goutte: '<rect width="100" height="150" fill="#0e4f8f"/><g fill="#5fd0ff"><path d="M60 6Q76 28 76 40A16 16 0 0 1 44 40Q44 28 60 6Z"/><path d="M24 78Q30 70 38 70H84Q92 70 96 78L92 104H28Z"/></g><path d="M30 82H92L84 142H38Z" fill="#fff" opacity=".35"/><path d="M33 100H88L82 138H40Z" fill="#5fd0ff"/><path d="M30 82H92L84 142H38Z" fill="none" stroke="#fffaf0" stroke-width="4" stroke-linejoin="round"/><path d="M22 96Q28 104 28 109A6 6 0 0 1 16 109Q16 104 22 96Z" fill="#5fd0ff"/><path d="M54 32Q50 38 52 44" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>',
  marche: `<rect width="100" height="150" fill="#b3245f"/><circle cx="66" cy="34" r="22" fill="#ffe14d"/><text x="66" y="42" text-anchor="middle" font-family="Figtree" font-weight="900" font-size="22" fill="#24102e">★</text>${[['#1d63c4', 112, 4], ['#157f45', 86, 8], ['#cf2636', 60, 12]].map(([f, y, n], i) => `<path d="M${25 + i * 25} 150V${y}H100V150Z" fill="${f}" stroke="#fffaf0" stroke-width="3"/><text x="${38 + i * 25}" y="${y + 24}" text-anchor="middle" font-family="Shrikhand" font-size="20" fill="#fff">${n}</text>`).join('')}`
};
const FONDC = { zou: '#a68bff', ciel: '#1f5fd0', rien: '#24543c', woo: '#4a2590', goutte: '#0e4f8f', marche: '#b3245f' };
const montre = e => { if (e !== ecran) scrollTo(0, 0); ecran = e; $('jeu').hidden = e !== 'jeu'; $('accueil').hidden = e === 'jeu'; };
const theme = id => { document.body.className = 't-' + id; document.querySelector('meta[name=theme-color]').content = TEINTE[id] || EXT[id].teinte; };
const seg = (cle, titre, vals, noms, v) => `<div class="seg" role="group" aria-label="${titre}"><span>${titre}</span><div>${vals.map((x, i) => `<button id="${cle}-${x}" data-r="${cle}" data-v="${x}" aria-pressed="${v === x}">${noms[i]}</button>`).join('')}</div></div>`;

let codeTape = '';
// Un jeu qui a sa propre page : on montre où il en est, puis on l'ouvre.
const ailleurs = x => {
  let s = {}; try { s = JSON.parse(localStorage.getItem(x.cle)) || {}; } catch {}
  const b = x.bilan(s);
  return `<div class="bas"><div class="in"><div><h2>${x.nom}</h2><p class="sm">${x.regles}</p></div><p class="acc">${x.accroche.replace(/ ([:?])/g, '\u00a0$1')}</p>
<a class="go" id="ouvrir" href="${x.dossier}">${x.enCours(s) ? 'Reprendre' : 'Jouer'}</a><div class="liens sm"><button id="partage">Partager l’application</button></div>${b ? `<p class="sm c">${b}</p>` : ''}</div></div>`;
};
const accueil = () => {
  clearTimeout(minuteur); G = null; voile = -1; montre('accueil'); if (!EXT[S.ext]) S.ext = ''; const choisi = S.ext || S.jeu, x = EXT[S.ext]; theme(choisi);
  const solo = APPLI.solo, j = JEUX[S.jeu], R = reg(), sel = ORDRE.indexOf(choisi), b = S.bilan[S.jeu], enCours = S.G[S.jeu];
  // Deux rangs de cartes, larges de 25 % : cinq au premier, le reste au second, centré.
  const place = i => { const b = i > 4, k = b ? ORDRE.length - 5 : 5, c = (b ? i - 5 : i) - (k - 1) / 2; return `left:${37.5 + c * 18.6}%;top:${b ? 50 : 5}%;--r:${c * 3}deg;--y:${c * c * 1.2}%;z-index:${i}`; };
  $('accueil').innerHTML = `<div class="haut in"><h1${solo ? ' class="long"' : ''}>${APPLI.nom}</h1>${solo ? `<div class="affiche"><svg viewBox="0 0 100 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${ART[solo]}</svg></div></div>` : `<div class="eventail" role="group" aria-label="Choisir un jeu">${ORDRE.map((id, i) => `<button id="jeu-${id}" data-jeu="${id}" aria-pressed="${i === sel}" aria-label="${(EXT[id] || JEUX[id]).nom}" style="${place(i)}"><svg viewBox="0 0 100 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${EXT[id]?.art || ART[id]}</svg><span style="background:${EXT[id]?.fond || FONDC[id]}">${(EXT[id] || JEUX[id]).nom}</span></button>`).join('')}</div></div>`}
${x ? ailleurs(x) : `<div class="bas"><div class="in"><div>${solo ? '' : `<h2>${j.nom}</h2>`}<p class="sm">Avec les règles du ${j.esprit}</p></div><p class="acc">${j.accroche}</p>
<button class="vert reglage" id="reglages"><span>${S.mode ? `${Math.min(S.nbh, R.n)} amis${R.n > S.nbh ? ` et ${R.n - S.nbh} robot${R.n - S.nbh > 1 ? 's' : ''}` : ''}, un seul téléphone` : `Seul contre ${R.n - 1} robot${R.n > 2 ? 's' : ''}`}, partie en ${libFin(j.fins[R.f], S.jeu)}</span><b>Changer</b></button>
${enCours ? `<button class="go" id="reprendre">Reprendre, manche ${enCours.manche}</button>` : ''}${S.ligne ? '<button class="go" id="retourLigne">Revenir à la partie en ligne</button>' : ''}<div class="duo egal"><button class="${enCours ? 'vert' : 'go'}" id="nouvelle">${enCours ? 'Nouvelle partie' : S.mode ? 'Jouer' : 'Jouer seul'}</button><button class="blanc" id="creer">Inviter des amis</button></div>
<div class="recu"><div class="duo"><input id="codeRecu" aria-label="Code reçu d’un ami" value="${codeTape}" maxlength="6" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="Code d’un ami" enterkeyhint="go"><button class="vert" id="rejoindre">Rejoindre</button></div></div>
<div class="liens sm"><button id="aide">Règles du jeu</button><button id="partage">Partager l’application</button></div>
${b ? `<p class="sm c">Parties gagnées : ${b[1]} sur ${b[0]}</p>` : ''}</div></div>`}`;
};

const reglages = () => {
  const j = JEUX[S.jeu], R = reg(), N = serie(j.max - j.min + 1).map(i => i + j.min);
  $('dreg').querySelector('div').innerHTML = `<h2 tabindex="-1" autofocus>${j.nom}</h2><div class="options">${seg('mode', 'Jouer', [0, 1], ['Seul', 'Un seul téléphone'], S.mode)}${seg('n', 'Joueurs', N, N, R.n)}
${S.mode ? seg('nbh', 'Humains', N.concat(j.min > 2 ? [2] : []).sort().filter(x => x <= R.n), N.concat(j.min > 2 ? [2] : []).sort().filter(x => x <= R.n), Math.min(S.nbh, R.n)) : ''}${seg('f', 'Partie en', serie(j.fins.length), j.fins.map(f => libFin(f, S.jeu)), R.f)}${seg('niveau', 'Robots', [0, 1, 2], NIVEAUX, R.niveau)}
${S.mode ? `<div class="saisies">${serie(Math.min(S.nbh, R.n)).map(i => `<label for="nom${i}">Joueur ${i + 1}<input id="nom${i}" data-nom="${i}" value="${propre(S.noms[i])}" maxlength="12" autocomplete="off" placeholder="Prénom"></label>`).join('')}</div><p class="sm">Le téléphone passe de main en main.${j.secret ? ' Un écran cache les cartes entre deux joueurs.' : ''}</p>` : ''}</div>`;
};

// ---------- Dessin de la partie ----------
// En ligne, chacun a son écran : on dit « Vous » et rien n'est à cacher avant de passer le téléphone.
const passe = () => !Ligne.actif() && G.humains.filter(Boolean).length > 1;
const nom = j => j === moi && !passe() ? 'Vous' : G.noms[j] + (Ligne.absent(j) ? ' (absent)' : '');
const dit = i => !i ? '' : i[0] === moi && !passe() ? `Vous ${i[2]}${i[3] ? ' ' + i[3] : ''}` : `${G.noms[i[0]]} ${i[1]}${i[3] ? ' ' + i[3] : ''}`;
// Range la main sur une ou plusieurs lignes qui se chevauchent.
const rangs = (l, une) => {
  const cw = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cw')), L = Math.min($('main').clientWidth || innerWidth, 1100) - 20;
  const par = Math.max(1, Math.floor((L - cw) / (une ? 33 : 40)) + 1), n = Math.ceil(l.length / par) || 1, k = Math.ceil(l.length / n), pas = Math.min(cw + 5, k > 1 ? (L - cw) / (k - 1) : cw);
  return serie(n).map(i => `<div class="rang" style="--pas:${pas}px">${l.slice(i * k, i * k + k).join('')}</div>`).join('');
};
const contexte = () => { const at = J().attend(G); return { G, r: G.r, moi, U, attend: at, monTour: at.includes(moi) && G.humains[moi], passe: passe(), ligne: Ligne.actif(), cache: passe() && J().secret && !at.includes(moi) && G.r.phase !== 'fin', autres: serie(G.n - 1).map(k => (moi + k + 1) % G.n), nom, tete, dit, rangs }; };

const positions = () => { const m = new Map(); if (!reduit) for (const e of document.querySelectorAll('#jeu [data-k]')) m.set(e.dataset.k, e.getBoundingClientRect()); return m; };
// Chaque carte garde un nom d'un dessin à l'autre : elle glisse de son ancienne place à la nouvelle.
const glisse = avant => {
  if (reduit) return;
  const mv = [];
  for (const e of document.querySelectorAll('#jeu [data-k]')) {
    let a = avant.get(e.dataset.k); const b = e.getBoundingClientRect();
    if (!a && e.dataset.de) { const o = document.querySelector(`#jeu [data-anc="${e.dataset.de}"]`); if (o) { const r = o.getBoundingClientRect(); a = { left: r.left + r.width / 2 - b.width / 2, top: r.top + r.height / 2 - b.height / 2, width: b.width * .7 }; } }
    if (a && (Math.abs(a.left - b.left) > 3 || Math.abs(a.top - b.top) > 3)) mv.push([e, a.left - b.left, a.top - b.top, a.width / b.width]);
  }
  for (const [e, x, y, s] of mv) { e.style.transformOrigin = '0 0'; e.animate([{ transform: `translate(${x}px,${y}px) scale(${s})`, zIndex: 5 }, { transform: getComputedStyle(e).transform === 'none' ? 'none' : getComputedStyle(e).transform, zIndex: 5 }], { duration: 300, easing: 'cubic-bezier(.2,.8,.3,1)' }); }
};

const dessine = () => {
  if (!G) return;
  const avant = ecran === 'jeu' ? positions() : new Map(), actif = document.activeElement?.dataset?.a;
  if (ecran !== 'jeu') montre('jeu');
  theme(G.jeu);
  const F = G.scores, P = voile >= 0, X = contexte(), T = totaux(G), t = $('table');
  $('manche').innerHTML = `<b>${J().nom}</b> Manche ${G.manche}`;
  const v = F || P ? null : J().vue(X);
  t.innerHTML = F ? tScores(T) : P ? `<div class="bulle voile">${tete(voile, 0)}<h2>Passez le téléphone à ${G.noms[voile]}</h2><p>C’est à son tour.</p></div>` : v.table;
  t.className = G.n > 6 && !F && !P ? 'serre' : '';
  $('etat').hidden = F || P; const e = (v?.etat || '').replace(/ ([:?!])/g, '\u00a0$1'); if ($('etat').textContent !== e) $('etat').textContent = e;
  const cours = J().sens && G.r.pts[moi] !== undefined && ['woo', 'goutte'].includes(G.jeu) ? G.r.pts[moi] : v?.score;
  $('score').innerHTML = v ? `<button id="tableau"><b>Scores</b> ${passe() ? '' : `${cours !== undefined ? `${cours}${G.histo.length ? `, ` : ''}` : ''}${G.histo.length || cours === undefined ? `total ${moins(T[moi])}` : ''}`}</button>${G.jeu === 'woo' ? `<button id="revoir" ${G.r.dernier ? '' : 'disabled'}>Dernier pli</button>` : ''}<button id="conseiller" ${X.monTour ? '' : 'disabled'}>Conseil</button>` : '';
  $('main').innerHTML = F ? Ligne.invite() ? `<p>${G.noms[0]} lance la suite.</p>` : `<button class="go" id="suite">${partieFinie(G) ? 'Rejouer' : 'Manche suivante'}</button>` : P ? '<button class="go" id="devoiler">Je suis prêt</button>' : v.main + (G.r.phase === 'fin' ? Ligne.invite() ? `<p>${G.noms[0]} va compter les points.</p>` : '<button class="go" id="compter">Compter les points</button>' : '');
  $('main').className = v && G.r.phase === 'fin' ? 'finie' : '';
  if (avis) { const b = [...document.querySelectorAll('#jeu [data-a],#jeu [data-c]')].find(b => (b.dataset.c || b.dataset.a) === avis); if (b) b.classList.add('conseil'); }
  t.classList.toggle('defile', t.scrollHeight > t.clientHeight + 1);
  if (actif) [...document.querySelectorAll('#jeu [data-a]')].find(b => b.dataset.a === actif)?.focus({ preventScroll: true });
  glisse(avant);
};

const tScores = T => {
  const h = G.histo.at(-1), s = J().sens, ordre = serie(G.n).sort((a, b) => (T[b] - T[a]) * s || a - b), max = Math.max(...T.map(Math.abs), 1), P = premiers(G), fini = partieFinie(G);
  const titre = !fini ? `Fin de la manche ${G.manche}` : P.length > 1 ? 'Égalité en tête' : P[0] === moi && !passe() ? 'Vous gagnez la partie' : `${G.noms[P[0]]} gagne la partie`;
  return `${fini ? `<div class="fete" aria-hidden="true">${serie(26).map(i => `<i style="left:${(i * 37) % 100}%;--c:${['#ffe14d', '#ff7fb0', '#2fd0c0', '#a68bff', '#fffaf0'][i % 5]};--d:${(i * 7 % 13) / 10}s;--v:${2.2 + (i % 5) * .35}s"></i>`).join('')}</div>` : ''}<div class="bulle large"><h2>${titre}</h2><p class="sm">${s > 0 ? 'Le plus' : 'Le moins'} de ${J().unite ? J().unite + 's' : 'points'} gagne. ${fini ? '' : G.fin.t === 'm' ? `Partie en ${libFin(G.fin, G.jeu)}.` : `Fin de partie ${J().strict ? 'au-dessus de' : 'à'} ${G.fin.n}.`}</p><ol class="scores">${ordre.map(j => `<li class="${j === moi && !passe() ? 'vous' : ''}">${tete(j, P.includes(j) ? 0 : 12)}<div>${nom(j)} <span class="sm">(${h[j] > 0 ? '+' : ''}${moins(h[j])}${G.jeu === 'rien' && G.r.double && G.r.fini === j ? ', doublé' : ''})</span><span class="barre" style="width:${Math.max(0, T[j]) / max * 100}%"></span></div><strong>${moins(T[j])}</strong></li>`).join('')}</ol></div>`;
};
const tTableau = () => {
  const T = totaux(G), s = J().sens, ordre = serie(G.n).sort((a, b) => (T[b] - T[a]) * s || a - b), k0 = Math.max(0, G.histo.length - 6), vues = G.histo.slice(k0);
  const enC = ['woo', 'goutte'].includes(G.jeu);
  return `<div class="scroll"><table><thead><tr><th scope="col">Joueur</th>${vues.map((_, i) => `<th scope="col">M${k0 + i + 1}</th>`).join('')}${enC ? '<th scope="col">En cours</th>' : ''}<th scope="col">Total</th></tr></thead><tbody>${ordre.map(j => `<tr><th scope="row">${tete(j, 0)}${nom(j)}</th>${vues.map(m => `<td>${moins(m[j])}</td>`).join('')}${enC ? `<td>${G.r.pts[j]}</td>` : ''}<td><strong>${moins(T[j])}</strong></td></tr>`).join('')}</tbody></table></div><p class="sm">${s > 0 ? 'Le plus' : 'Le moins'} de ${J().unite ? J().unite + 's' : 'points'} gagne. ${G.fin.t === 'm' ? `Partie en ${libFin(G.fin, G.jeu)}` : `La partie s’arrête ${J().strict ? 'au-dessus de' : 'à'} ${libFin(G.fin, G.jeu)}`}${k0 ? `. Les ${k0} premières manches sont dans le total.` : '.'}</p>`;
};

// ---------- Déroulement ----------
const pause = () => !Ligne.actif() && document.querySelector('dialog[open]');
const apres = (ms, f) => { clearTimeout(minuteur); minuteur = setTimeout(f, ms); };
// garde vrai : le coup vient d'un autre téléphone, la sélection en cours reste.
const change = (f, garder) => { const n = nbCartes(), ph = G.r.phase + G.r.tour; f(); avis = null; if (!garder || ph !== G.r.phase + G.r.tour) U = {}; if (n !== nbCartes()) son('carte'); if (G.jeu === 'woo' && G.r.phase === 'finPli' && G.r.pli.some(x => x.c === G.r.maudit * 100 + 7)) son('hurle'); if (G.r.phase === 'fin') son('ramasse'); avance(); };
const nbCartes = () => JSON.stringify([G.r.tas, G.r.pli, G.r.rangs, G.r.l, G.r.piles, G.r.res]);

// Après chaque changement : qui tient le téléphone, puis coup suivant de l'ordinateur ou étape automatique.
const avance = () => {
  clearTimeout(minuteur); if (!G) return;
  garde();
  Ligne.diffuse();
  if (G.scores) { voile = -1; return dessine(); }
  const at = J().attend(G), hum = at.filter(j => G.humains[j] && !Ligne.absent(j)), bots = at.filter(j => !hum.includes(j));
  if (hum.length && bots.length) { for (const j of bots) J().applique(G, j, J().robot(G, j, G.niveau)); return avance(); } // Choix simultanés.
  if (hum.length && !hum.includes(moi) && !Ligne.actif()) { if (J().secret && passe()) voile = hum[0]; else moi = hum[0]; } else voile = -1;
  dessine();
  if (pause() || hum.length) return;
  if (bots.length) return apres((G.r.phase === 'choix' ? 60 : G.jeu === 'rien' && G.r.phase !== 'tour' ? 850 : 750) * RYTHME[S.vitesse], () => change(() => J().applique(G, bots[0], J().robot(G, bots[0], G.niveau))));
  const a = J().auto(G);
  if (a) { verrou = a.fixe; apres((a.ms + (a.fixe && Ligne.actif() ? 1500 : 0)) * (a.fixe ? 1 : RYTHME[S.vitesse]), () => { verrou = 0; change(a.f); }); }
};

const lance = () => {
  const R = reg(), f = JEUX[S.jeu].fins[R.f], nh = S.mode ? Math.min(S.nbh, R.n) : 1;
  const noms = serie(R.n).map(j => S.mode && j < nh ? propre(S.noms[j]) || 'Joueur ' + (j + 1) : NOMS[j]);
  G = S.G[S.jeu] = nouvelle(S.jeu, { n: R.n, fin: f, niveau: R.niveau, humains: serie(R.n).map(j => j < nh), noms });
  moi = 0; U = {}; avis = null; ecran = ''; son('distribue'); avance();
};
const versAccueil = () => { Ligne.quitte(); for (const k in S.G) if (S.G[k].scores && partieFinie(S.G[k])) delete S.G[k]; garde(); accueil(); };
const joue = (j, a) => { if (!G || G.scores) return; if (Ligne.invite()) { if (G.jeu === 'marche') U = {}; return Ligne.demande({ t: 'act', a }); } let ok; change(() => { ok = J().applique(G, j, a); }); return ok; };

const montreAvis = a => { if (G.jeu === 'marche') U = a[0] === 'f' ? {} : { s: a[1] }; if (a[0] === 'e' && G.jeu === 'woo') U.choix = a[1]; else avis = JSON.stringify(a[0] === 'j' && G.jeu === 'zou' ? (Zouc(a) ? a.slice(0, 2) : a) : a); dessine(); $('etat').textContent = a[0] === 'e' && G.jeu === 'woo' ? 'Voici les cartes que je donnerais' : 'Conseil : le choix entouré en vert'; };
const finale = () => { if (!partieFinie(G)) return; const P = premiers(G); if (!passe()) { const x = S.bilan[G.jeu] ||= [0, 0]; x[0]++; if (P.includes(moi)) x[1]++; garde(); } son('gagne'); };

// Glisser une carte avec le doigt : data-s dit d'où elle part, data-p où elle peut arriver.
let trait = null, finTrait = 0;
const nonLa = (s, z) => { const t = J().refus?.(G.r, moi, s, z.dataset.p); if (!t) return; $('etat').textContent = t; son('non'); if (!reduit) $('etat').animate([{ transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'none' }], { duration: 130, iterations: 2 }); };
const peut = p => J().peut?.(G.r, moi, [p[0], trait.s, +p[1]]);
const repose = () => { const e = trait.e; document.body.classList.remove('glisse'); for (const x of document.querySelectorAll('.depot')) x.classList.remove('depot'); trait = null; return e; };
const revient = e => { if (!e.isConnected) return; const d = e.style.transform; e.classList.remove('traine'); e.style.transform = ''; if (!reduit) e.animate([{ transform: d }, { transform: getComputedStyle(e).transform === 'none' ? 'none' : getComputedStyle(e).transform }], { duration: 200, easing: 'ease-out' }); };
document.addEventListener('pointerdown', e => { const c = e.target.closest?.('#jeu [data-s]'); if (c && !trait && !e.button) trait = { e: c, s: +c.dataset.s, x: e.clientX, y: e.clientY, id: e.pointerId, on: false }; });
document.addEventListener('pointermove', e => {
  if (!trait || e.pointerId !== trait.id) return;
  if (!trait.e.isConnected) { repose(); return; }
  const x = e.clientX - trait.x, y = e.clientY - trait.y;
  if (!trait.on) {
    if (Math.hypot(x, y) < 9) return;
    trait.on = true; trait.e.getAnimations().forEach(a => a.cancel()); trait.e.classList.add('traine'); document.body.classList.add('glisse');
    for (const p of document.querySelectorAll('#jeu [data-p]')) if (peut(p.dataset.p)) p.classList.add('depot');
  }
  trait.e.style.transform = `translate(${x}px,${y}px) scale(1.06)`;
});
const lache = e => {
  if (!trait || e.pointerId !== trait.id) return;
  if (!trait.on) { trait = null; return; }
  finTrait = Date.now();
  const b = trait.e.getBoundingClientRect(), s = trait.s, sous = (x, y) => document.elementsFromPoint(x, y).map(q => q.closest('#jeu [data-p]')).find(q => q && peut(q.dataset.p));
  const but = e.type === 'pointerup' && trait.e.isConnected && (sous(e.clientX, e.clientY) || sous(b.left + b.width / 2, b.top + b.height / 2)), c = repose();
  if (!but) { const z = document.elementsFromPoint(e.clientX, e.clientY).map(q => q.closest('#jeu [data-p]')).find(Boolean); if (z) nonLa(s, z); return revient(c); }
  joue(moi, [but.dataset.p[0], s, +but.dataset.p[1]]);
  if (Ligne.invite()) setTimeout(() => revient(c), 1800); // Reste posée le temps que l'autre téléphone réponde.
};
document.addEventListener('pointerup', lache); document.addEventListener('pointercancel', lache);
document.addEventListener('click', e => { if (Date.now() - finTrait < 300) { e.stopPropagation(); e.preventDefault(); } finTrait = 0; }, true);
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  const z = !b && ecran === 'jeu' && U.s !== undefined && e.target.closest('#jeu [data-p]'); if (z) return nonLa(U.s, z);
  if (!b) { // Toucher la table accélère les attentes.
    if (ecran === 'jeu' && !Ligne.actif() && !verrou && voile < 0 && !G.scores && e.target.closest('#table,#etat') && !J().attend(G).some(j => G.humains[j])) {
      const at = J().attend(G), a = J().auto(G);
      if (at.length) change(() => J().applique(G, at[0], J().robot(G, at[0], G.niveau))); else if (a && !a.fixe) change(a.f);
    }
    return;
  }
  if (b.dataset.jeu) { const id = b.dataset.jeu; if (EXT[id]) S.ext = id; else { S.jeu = id; S.ext = ''; } garde(); accueil(); $(b.id)?.focus({ preventScroll: true }); return; }
  if (b.dataset.r) {
    const k = b.dataset.r, v = +b.dataset.v, id = b.id;
    if (['n', 'f', 'niveau'].includes(k)) S.reg[S.jeu] = { ...S.reg[S.jeu], [k]: v }; else S[k] = v;
    garde(); if ($('dreg').open) reglages(); else options(); $(id)?.focus(); return;
  }
  if (b.dataset.u) {
    const v = +b.dataset.v; avis = null;
    if (b.dataset.u === 'choix') { const c = U.choix || []; U.choix = c.includes(v) ? c.filter(x => x !== v) : c.length < Moteur.ECART[G.n] ? [...c, v] : c; } else U[b.dataset.u] = v;
    return dessine();
  }
  if (b.dataset.a) return joue(b.id === 'zou' ? +b.dataset.j : moi, JSON.parse(b.dataset.a));
  ({
    nouvelle: lance, creer: () => Ligne.cree(),
    rejoindre: () => { const c = codeTape; codeTape = ''; Ligne.saisie(c); }, retourLigne: () => Ligne.reprend(), entrer: () => Ligne.entre(), demarrer: () => Ligne.demarre(), partir: () => { Ligne.quitte(true); accueil(); }, inviter: () => Ligne.envoieLien(b),
    reprendre: () => { G = S.G[S.jeu]; moi = Math.max(0, G.humains.indexOf(true)); U = {}; avis = null; ecran = ''; if (passe() && J().secret) { const h = J().attend(G).find(j => G.humains[j]); if (h !== undefined && !G.scores) { voile = h; return dessine(); } } avance(); },
    reglages: () => { reglages(); $('dreg').showModal(); $('dreg').scrollTop = 0; },
    okreg: () => $('dreg').close(),
    partage: () => { $('envoyer').textContent = 'Envoyer le lien'; $('partager').showModal(); $('partager').scrollTop = 0; },
    fermer3: () => $('partager').close(),
    envoyer: () => { const fait = () => navigator.clipboard?.writeText(APPLI.adresse).then(() => { b.textContent = 'Lien copié'; }, () => {});
      if (navigator.share) navigator.share({ title: APPLI.nom, text: 'Viens jouer à ' + APPLI.nom, url: APPLI.adresse }).catch(x => x.name === 'AbortError' || fait()); else fait(); },
    aide: () => regles(false), menu: () => regles(true),
    fermer: () => $('regles').close(),
    quitter: () => { $('regles').close(); versAccueil(); },
    tableau: () => { $('grille').innerHTML = tTableau(); $('points').showModal(); clearTimeout(minuteur); },
    fermer4: () => $('points').close(),
    revoir: () => { const d = G.r.dernier; $('grille').innerHTML = `<p>${dit([d.g, 'a ramassé', 'avez ramassé', d.p ? pt(d.p) : 'ce pli, sans aucun point'])}.</p><ul>${d.pli.map(x => `<li>${nom(x.j)} : ${Moteur.coul(x.c) === 4 ? 'Woo ' + Moteur.val(x.c) : Moteur.val(x.c) + ' de ' + ['pique', 'cœur', 'trèfle', 'carreau'][Moteur.coul(x.c)]}</li>`).join('')}</ul>`; $('points').showModal(); clearTimeout(minuteur); },
    devoiler: () => { moi = voile; voile = -1; U = {}; avance(); },
    conseiller: () => { if (Ligne.invite()) return Ligne.demande({ t: 'avis' }); montreAvis(J().robot(G, moi, 2)); },
    compter: () => { compte(G); finale(); avance(); },
    suite: () => { if (partieFinie(G)) { const { jeu, n, fin, niveau, humains, noms } = G; const g = nouvelle(jeu, { n, fin, niveau, humains, noms }); G = Ligne.actif() ? Ligne.range(g) : S.G[jeu] = g; } else manche(G); if (!passe()) moi = 0; U = {}; son('distribue'); avance(); }
  })[b.id]?.();
});
const Zouc = a => JEUX.zou.C[a[1]].c === 4;
document.addEventListener('input', e => { if (e.target.id === 'codeRecu') codeTape = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); const i = e.target.dataset.nom; if (i !== undefined) { S.noms[i] = propre(e.target.value); garde(); } });
document.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return; e.target.blur(); $({ codeRecu: 'rejoindre', monnom: 'entrer', lecode: 'entrer' }[e.target.id])?.click(); });
const options = () => $('options').innerHTML = seg('son', 'Sons', [1, 0], ['Avec', 'Sans'], S.son) + seg('vitesse', 'Vitesse', [0, 1, 2], ['Lente', 'Normale', 'Rapide'], S.vitesse);
const regles = enJeu => { options(); $('tr').textContent = J().nom; $('texte').innerHTML = J().regles; $('quitter').hidden = !enJeu; clearTimeout(minuteur); $('regles').showModal(); $('regles').scrollTop = 0; };
for (const d of ['regles', 'points']) $(d).addEventListener('close', () => { if (ecran === 'jeu' && G && voile < 0) avance(); });
$('dreg').addEventListener('close', () => { if (ecran === 'accueil') accueil(); });
// L'iPhone annonce parfois la rotation avant d'avoir ses nouvelles mesures : on redessine une seconde fois.
let tourne = 0;
addEventListener('resize', () => { if (ecran !== 'jeu') return; dessine(); clearTimeout(tourne); tourne = setTimeout(() => { if (ecran === 'jeu') dessine(); }, 350); });

// ---------- Chacun sur son téléphone ----------
// Le téléphone qui crée la partie fait l'arbitre : il garde les cartes et envoie à chacun seulement ce qu'il peut voir.
const Ligne = (() => {
  const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', ABSENCE = 45000, possible = /\.github\.io$|^localhost$/.test(location.hostname);
  let L = null, veille = null; // L : { hote, code, lien, on, gens: [{ id, nom, vu, fait }], etat: 'saisie' | 'salon' | 'jeu' }
  const actif = () => !!L && L.etat === 'jeu', invite = () => actif() && !L.hote;
  const alea = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => ALPHA[x % 32]).join('');
  const absent = j => actif() && (L.hote ? j > 0 && G.humains[j] && !!L.gens[j - 1]?.parti : !!L.absents?.[j]);
  const adresse = () => APPLI.adresse.replace(/^https:.*volte-mots/, location.hostname === 'localhost' ? location.origin : '$&') + '#' + L.code;
  const retiens = () => { const t = Date.now();
    if (L.etat === 'salon') { if (L.hote) { S.ligne = { hote: true, salon: true, code: L.code, jeu: S.jeu, gens: L.gens.map(({ id, nom, fait }) => ({ id, nom, fait })), t }; garde(); } return; }
    S.ligne = L.etat === 'jeu' && !(G.scores && partieFinie(G)) ? { hote: L.hote, code: L.code, G: L.hote ? G : null, gens: L.gens.map(({ id, nom, fait }) => ({ id, nom, fait })), t } : null; garde(); };
  const page = (titre, haut, bas) => { montre('salon'); $('accueil').innerHTML = `<div class="haut in"><h1 class="long">${titre}</h1><div class="salon">${haut}</div></div><div class="bas"><div class="in">${bas}</div></div>`; };
  const pasIci = () => page('En ligne', `<div class="bulle"><p>Pour jouer chacun sur son téléphone, ouvrez l’adresse publique du jeu.</p><p class="lien"><a href="${APPLI.adresse}" target="_blank" rel="noopener">${APPLI.adresse}</a></p></div>`, '<button class="vert" id="partir">Retour</button>');
  const champs = code => `<div class="bulle"><label class="champ">Votre prénom<input id="monnom" value="${propre(S.noms[0])}" maxlength="12" autocomplete="off" placeholder="Prénom"></label>${code === null ? '' : `<label class="champ">Code de la partie<input id="lecode" value="${code}" maxlength="6" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="6 caractères"></label>`}<p class="sm" id="souci" role="status"></p></div>`;

  const cree = () => { if (!possible) return pasIci(); L = { hote: true, etat: 'saisie' }; if (propre(S.noms[0])) return entre(); page('Inviter', champs(null), '<button class="go" id="entrer">Créer la partie</button><button class="vert" id="partir">Retour</button>'); };
  const saisie = (code = '', lien) => { if (!possible) return pasIci(); L = { hote: false, etat: 'saisie' }; if (code.length === 6 && propre(S.noms[0])) return entre(code); L.recu = lien ? code : ''; page('Rejoindre', champs(lien ? null : code), '<button class="go" id="entrer">Rejoindre la partie</button><button class="vert" id="partir">Retour</button>'); };
  const entre = recu => {
    const n = propre($('monnom') ? $('monnom').value : S.noms[0]), c = L.hote ? alea(6) : (recu || L.recu || $('lecode').value).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!n) return $('souci').textContent = 'Écrivez votre prénom.';
    if (c.length !== 6) return $('souci').textContent = 'Le code compte 6 caractères.';
    S.noms[0] = n; S.id ||= alea(16); garde();
    L = { hote: L.hote, code: c, nom: n, gens: [], etat: 'salon', on: false }; branche(); salon();
  };
  const branche = () => {
    const l = L; l.lien = Reseau.ouvre(l.code, l.hote ? 'h' : S.id, m => { if (L === l) (l.hote ? deInvite : deHote)(m); }, nb => { if (L !== l) return; const on = nb > 0; l.nb = nb; if ($('relais')) $('relais').textContent = relais(); if (l.on !== on) { l.on = on; if (l.etat === 'salon') salon(); else bandeau(); if (on && !l.hote) salue(); if (on && l.hote) tous(); } });
    l.entendu = Date.now(); l.bat = setInterval(battement, 4000);
    navigator.wakeLock?.request('screen').then(x => { veille = x; }, () => {});
  };
  const relais = () => L.on ? `Connexion : ${L.nb} serveur${L.nb > 1 ? 's' : ''} sur ${Reseau.total}.` : '';
  // Une liaison peut mourir sans prévenir (passage du Wi-Fi à la 4G) : après un long silence, on la vérifie.
  const verifie = t => { if (t - L.entendu > 10000 && t - (L.verif || 0) > 12000) { L.verif = t; L.lien.reveille(); } };
  const salue = () => L.lien.envoie('h', { t: 'salut', id: S.id, nom: L.nom, v: L.v || 0, act: L.act });
  const battement = () => {
    if (!L.hote) { verifie(Date.now()); salue(); return bandeau(); }
    let bouge = false; const t = Date.now(), dors = t - (L.bt || t) > 12000; L.bt = t;
    if (L.gens.some(g => !g.parti)) verifie(t);
    if (dors) for (const g of L.gens) g.vu = t; // Ce téléphone sortait de veille : les autres ne sont pas absents pour autant.
    for (const g of L.gens) { const p = t - g.vu > (L.etat === 'jeu' ? ABSENCE : 15000); if (p !== !!g.parti) { g.parti = p; bouge = true; } }
    if (L.etat === 'salon') { if (bouge) { L.gens = L.gens.filter(g => !g.parti); salon(); tous(); } } else if (bouge) avance(); else bandeau();
  };
  const bandeau = () => { // Prévient quand la connexion ou l'arbitre manque.
    const muet = L && !L.hote && L.etat === 'jeu' && Date.now() - L.entendu > 15000, loin = L?.hote && L.etat === 'jeu' && !G.scores && L.gens.find((g, i) => !g.parti && Date.now() - g.vu > 15000 && J().attend(G).includes(i + 1)), t = !L || L.etat !== 'jeu' ? '' : !L.on ? 'Connexion perdue, nouvel essai…' : muet ? `${G.noms[0]} ne répond plus. La partie reprendra à son retour.` : loin ? `${loin.nom} ne répond plus. Un robot va bientôt jouer à sa place.` : '';
    $('bandeau').textContent = t; $('bandeau').hidden = !t;
  };

  const salon = () => {
    if (L.hote) retiens();
    const R = reg(), j = JEUX[S.jeu], total = L.hote ? L.gens.length + 1 : 0;
    if (!L.hote) return page('Rejoindre', `<div class="bulle"><h2>${L.refus || (L.liste ? JEUX[L.jeu]?.nom || L.titre : L.on ? 'On cherche la partie' : 'Connexion')}</h2>${L.liste ? `<p>${L.liste.join(', ')}</p><p class="sm">${L.liste[0]} va lancer la partie. Gardez cet écran ouvert.</p>` : L.refus ? '' : `<p class="sm">Code ${L.code}. ${L.on ? 'Votre ami doit garder le jeu ouvert à l’écran. Si rien ne vient, vérifiez le code.' : 'Il faut internet.'}</p><p class="sm" id="relais">${relais()}</p>`}</div>`, '<button class="vert" id="partir">Quitter</button>');
    const q = qrcode(0, 'M'); q.addData(adresse()); q.make();
    const pret = L.on && L.gens.length;
    page(j.nom, `<div class="bulle"><p>Vos amis touchent le lien et arrivent dans la partie.</p><button class="${pret ? 'vert' : 'go'}" id="inviter">Envoyer le lien</button><p class="sm">À côté de vous, ils peuvent scanner :</p><div class="qrs" role="img" aria-label="QR code pour rejoindre la partie">${q.createSvgTag({ scalable: true, margin: 0 })}</div><p class="sm">Sans le lien, code : <strong class="code">${L.code}</strong></p><p class="sm" id="relais">${relais()}</p></div>`,
      `<p class="c" role="status"><b>${total} connecté${total > 1 ? 's' : ''} :</b> ${[L.nom, ...L.gens.map(g => g.nom)].join(', ')}</p><p class="sm c">${!L.on ? 'Connexion en cours. Il faut internet.' : !L.gens.length ? 'Après l’envoi, revenez ici et gardez cet écran ouvert.' : `Partie à ${Math.max(R.n, total)}, en ${libFin(j.fins[R.f], S.jeu)}.${R.n > total ? ` ${R.n - total} robot${R.n - total > 1 ? 's' : ''} pour compléter.` : ''}`}</p><div class="duo"><button class="go" id="demarrer" ${pret ? '' : 'disabled'}>${L.gens.length ? 'Lancer la partie' : 'On attend vos amis'}</button><button class="vert" id="partir">Annuler</button></div>`);
  };
  const demarre = () => {
    const R = reg(), j = JEUX[S.jeu], n = Math.max(R.n, L.gens.length + 1), vus = [L.nom];
    for (const g of L.gens) { let x = g.nom, k = 2; while (vus.includes(x)) x = g.nom.slice(0, 10) + ' ' + k++; vus.push(g.nom = x); }
    const noms = serie(n).map(i => vus[i] || NOMS[i]);
    L.etat = 'jeu'; L.v = 0; moi = 0; U = {}; avis = null; voile = -1; ecran = '';
    G = nouvelle(S.jeu, { n, fin: j.fins[R.f], niveau: R.niveau, humains: serie(n).map(i => i < vus.length), noms });
    son('distribue'); avance();
  };

  // Arbitre : messages des invités.
  const pour = k => { const g = JSON.parse(JSON.stringify(G)); if (!g.scores) JEUX[g.jeu].masque?.(g.r, k, g); return g; };
  const envoieA = g => { const k = L.gens.indexOf(g) + 1; L.lien.envoie(g.id, L.etat === 'jeu' ? { t: 'etat', v: L.v, moi: k, G: pour(k), absents: serie(G.n).map(absent), fait: g.fait } : { t: 'salon', jeu: S.jeu, titre: JEUX[S.jeu].nom, liste: [L.nom, ...L.gens.map(x => x.nom)] }); };
  const tous = () => L.gens.forEach(envoieA);
  const diffuse = () => { if (actif() && L.hote) { L.v = (L.v || 0) + 1; retiens(); tous(); bandeau(); } };
  // Un ami peut arriver après le début : il prend la place d'un robot. S'il revient depuis un autre navigateur, il retrouve la sienne.
  const place = m => {
    const n = propre(m.nom), t = Date.now(), meme = n && L.gens.find(g => g.nom === n);
    if (meme) {
      if (meme.parti || t - meme.vu > 9000) { meme.id = m.id; delete meme.fait; return meme; }
      const vu = (L.file ||= {})[m.id] ||= t; if (t - vu < 14000) return null; // Son ancien écran vient peut-être de se fermer.
    }
    const k = L.gens.length + 1; if (k >= G.n) return undefined;
    let x = n || 'Joueur ' + (k + 1), i = 2; const pris = G.noms.filter((_, j) => j !== k); while (pris.includes(x)) x = (n || 'Joueur').slice(0, 10) + ' ' + i++;
    const g = { id: m.id, nom: x }; L.gens.push(g); G.humains[k] = true; G.noms[k] = x; return g;
  };
  const deInvite = m => {
    if (!m || typeof m.id !== 'string' || m.id.length !== 16) return;
    let g = L.gens.find(x => x.id === m.id);
    L.entendu = Date.now();
    if (m.t === 'part') { if (g) { if (L.etat === 'salon') { L.gens = L.gens.filter(x => x !== g); salon(); tous(); } else { g.vu = 0; g.parti = true; avance(); } } return; }
    if (!g) {
      if (L.etat === 'jeu') {
        g = place(m);
        if (!g) return L.lien.envoie(m.id, { t: 'refus', x: g === null ? 'On vous rend votre place…' : 'La partie est complète' });
        g.vu = g.dit = Date.now(); g.parti = false; return avance();
      }
      if (L.gens.length + 1 >= JEUX[S.jeu].max) return L.lien.envoie(m.id, { t: 'refus', x: 'La partie est complète' });
      g = { id: m.id, nom: propre(m.nom) || 'Joueur ' + (L.gens.length + 2) }; g.vu = Date.now(); L.gens.push(g); salon(); return tous();
    }
    g.vu = Date.now();
    if (g.parti) { g.parti = false; if (L.etat === 'jeu') { avance(); } }
    const a = m.act; let neuf = false;
    if (a && a.i !== g.fait && L.etat === 'jeu') { // Une demande répétée porte le même numéro : elle ne compte qu'une fois.
      g.fait = a.i; neuf = true; const k = L.gens.indexOf(g) + 1;
      if (a.t === 'avis') { if (!G.scores && J().attend(G).includes(k)) L.lien.envoie(g.id, { t: 'avis', a: J().robot(G, k, 2) }); }
      else if (a.t === 'act' && Array.isArray(a.a) && !G.scores) { change(() => { try { JEUX[G.jeu].applique(G, k, a.a); } catch {} }, true); }
    }
    if (neuf || m.v !== L.v || L.etat === 'salon' || Date.now() - (g.dit || 0) > 7000) { g.dit = Date.now(); envoieA(g); }
  };

  // Invité : messages de l'arbitre.
  const deHote = m => {
    L.entendu = Date.now();
    if (m.t === 'refus' && L.etat === 'salon') { L.refus = m.x; return salon(); }
    if (m.t === 'salon' && L.etat === 'salon') { const x = JSON.stringify(m); if (x !== L.dernier) { L.dernier = x; L.refus = null; L.liste = m.liste.map(propre); L.jeu = m.jeu; L.titre = propre(m.titre); if (JEUX[m.jeu]) theme(m.jeu); salon(); } return; }
    if (m.t === 'avis' && actif()) return montreAvis(m.a);
    if (m.t !== 'etat') return;
    if (!JEUX[m.G.jeu]) { L.refus = 'Cette partie se joue dans Quinte Folle'; return salon(); }
    if (L.act && m.fait === L.act.i) L.act = null;
    bandeau(); if (L.v && m.v <= L.v && m.G.partie === G?.partie) return;
    const av = G, premier = L.etat !== 'jeu', n = premier ? '' : nbCartes(), ph = premier ? '' : G.r.phase + G.r.tour + G.manche;
    L.etat = 'jeu'; L.v = m.v; L.absents = m.absents; G = m.G; G.noms = G.noms.map(propre); moi = m.moi; voile = -1; avis = null;
    if (premier) { ecran = ''; retiens(); son('distribue'); } else if (n !== nbCartes()) son('carte');
    if (ph !== G.r.phase + G.r.tour + G.manche) U = {};
    if (G.scores && av && !av.scores) finale();
    dessine();
  };
  const demande = x => { if (L.act && x.t !== 'avis' && JSON.stringify(L.act.a) === JSON.stringify(x.a)) return; L.act = { ...x, i: alea(8) }; const i = L.act.i; salue(); setTimeout(() => { if (L?.act?.i === i) salue(); }, 1500); };

  const quitte = () => { if (!L) return; if (L.lien) { if (!L.hote) L.lien.envoie('h', { t: 'part', id: S.id }); if (L.etat === 'jeu') { retiens(); if (S.ligne) S.ligne.t = 0; } else if (L.hote) S.ligne = null; const l = L.lien; setTimeout(() => l.ferme(), 600); clearInterval(L.bat); } clearTimeout(minuteur); L = null; veille?.release?.(); veille = null; $('bandeau').hidden = true; };
  const reprend = () => {
    const x = S.ligne; if (!x) return; S.ligne = null; if (x.jeu && JEUX[x.jeu]) S.jeu = x.jeu;
    L = { hote: x.hote, code: x.code, nom: propre(S.noms[0]), gens: x.gens.map(g => ({ ...g, vu: Date.now() })), etat: x.hote && !x.salon ? 'jeu' : 'salon', on: false, v: x.hote ? Date.now() / 1000 | 0 : 0 }; branche();
    if (x.hote && !x.salon) { G = x.G; moi = 0; U = {}; ecran = ''; avance(); } else salon();
  };
  const range = g => { g.humains = G.humains; return g; };
  const envoieLien = b => { const u = adresse(), fait = () => navigator.clipboard?.writeText(`Rejoins ma partie de ${JEUX[S.jeu].nom} !\n${u}`).then(() => { b.textContent = 'Lien copié'; }, () => {}); if (navigator.share) navigator.share({ title: APPLI.nom, text: `Rejoins ma partie de ${JEUX[S.jeu].nom} !`, url: u }).catch(x => x.name === 'AbortError' || fait()); else fait(); };
  const retour = () => { if (L?.lien && document.visibilityState === 'visible') { L.lien.reveille(); if (!L.hote) salue(); navigator.wakeLock?.request('screen').then(x => { veille = x; }, () => {}); } };
  document.addEventListener('visibilitychange', retour); addEventListener('pageshow', retour); addEventListener('online', retour);
  return { actif, invite, absent, cree, saisie, entre, demarre, diffuse, demande, quitte, reprend, range, envoieLien };
})();

const demarre = d => {
  try { S = { ...S, ...JSON.parse(localStorage.getItem(CLE) || '{}') }; } catch {}
  if (d?.S) S = { ...S, ...d.S };
  for (const k in S.G) if (!JEUX[k]) delete S.G[k]; // Un jeu retiré de l'application ne laisse pas de partie derrière lui.
  if (S.ligne && !JEUX[S.ligne.jeu || S.ligne.G?.jeu] && (S.ligne.jeu || S.ligne.G)) S.ligne = null;
  if (APPLI.solo) S.jeu = APPLI.solo; else if (!JEUX[S.jeu]) S.jeu = 'zou';
  if (S.mode > 1) S.mode = 0;
  if (S.ligne || location.hash.length > 1) S.ext = ''; // Une partie en ligne ramène toujours sur un jeu de cartes.
  accueil();
  const code = location.hash.slice(1).toUpperCase(); if (/^[A-Z0-9]{6}$/.test(code)) { history.replaceState(null, '', location.pathname + location.search); return Ligne.saisie(code, true); }
  if (S.ligne && Date.now() - S.ligne.t < 600000) return Ligne.reprend(); // La page a été rechargée pendant une partie en ligne.
  if (d?.enJeu && S.G[S.jeu]) $('reprendre')?.click();
};
const hot = window.claude?.hot;
hot?.snapshot(() => ({ S, enJeu: ecran === 'jeu' }));
hot?.ready ? hot.ready(demarre) : demarre(hot?.data);
addEventListener('pageshow', e => { if (e.persisted && ecran === 'accueil' && S.ext) accueil(); }); // Retour d'un jeu qui a sa propre page.
// Une nouvelle version s'affiche d'elle-même au retour sur l'accueil, sans fermer le jeu.
const neuve = async () => {
  if (document.visibilityState !== 'visible' || ecran !== 'accueil' || pause() || codeTape) return;
  try { const v = (await (await fetch('version.txt', { cache: 'no-store' })).text()).trim(); if (/^[0-9a-f]{8}$/.test(v) && v !== APPLI.v && sessionStorage.maj !== v && ecran === 'accueil' && !pause() && !codeTape) { sessionStorage.maj = v; location.reload(); } } catch {}
};
if (location.hostname.endsWith('.github.io')) { document.addEventListener('visibilitychange', neuve); addEventListener('pageshow', neuve); setInterval(neuve, 120000); }
if ('serviceWorker' in navigator && location.hostname.endsWith('.github.io')) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
}
