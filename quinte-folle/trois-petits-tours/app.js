// Écrans de Trois Petits Tours : réglages, tour de parole au chronomètre, relecture des cartes et compteur de points.
{
const CLE = 'trois-petits-tours-1', COUL = ['#f2492f', '#3d8bf2', '#ffd23e', '#5cc46a'], NOMS = ['Les Rouges', 'Les Bleus', 'Les Jaunes', 'Les Verts'];
const S = lisS(CLE, { noms: [], n: 2, nb: 30, sec: 30, son: 1, themes: Object.keys(PAQUETS), vus: [], G: null, parties: 0 });
S.themes = S.themes.filter(k => PAQUETS[k]); if (!S.themes.length) S.themes = Object.keys(PAQUETS);
let G = S.G, fin = 0, horloge = 0, pause = false, ici = 'accueil', tic = 0;
const garde = () => { S.G = G; ecrisS(CLE, S); };
const son = n => { if (S.son) Sons[n](); };
const nomE = i => propre(S.noms[i]) || NOMS[i];
const eq = j => `<i class="pion" style="--c:${COUL[j]}"></i>${esc(G.noms[j])}`;

// La marionnette : elle parle, ne dit qu'un mot, puis mime.
const marionnette = (t, x = 0) => `<g transform="translate(${x} 0)"><g stroke="#24102e" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
<path d="M62 118 ${['Q36 128 30 152', 'Q40 104 30 82', 'Q34 98 22 62'][t]}M138 118 ${['Q164 128 170 152', 'Q164 128 170 150', 'Q166 98 178 62'][t]}" fill="none" stroke-width="27"/><path d="M62 118 ${['Q36 128 30 152', 'Q40 104 30 82', 'Q34 98 22 62'][t]}M138 118 ${['Q164 128 170 152', 'Q164 128 170 150', 'Q166 98 178 62'][t]}" fill="none" stroke="#3d8bf2" stroke-width="17"/>
<g fill="#ffdcb5">${[[[30, 156], [170, 156]], [[30, 76], [170, 156]], [[22, 54], [178, 54]]][t].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="13"/>`).join('')}</g>
<path d="M70 108H130L154 205H46Z" fill="#3d8bf2"/><path d="M100 108H130L154 205H100Z" fill="#ffd23e" stroke="none"/><path d="M70 108H130L154 205H46Z" fill="none"/>
<path d="M56 112 68 130 80 114 92 132 104 114 116 132 124 114 142 126 138 102H62Z" fill="#fffaf0"/>
<path d="M58 58Q22 50 20 84Q40 66 62 74Z" fill="#f2492f"/><path d="M142 58Q178 50 180 84Q160 66 138 74Z" fill="#5cc46a"/><path d="M56 66Q60 20 100 12Q140 20 144 66Z" fill="#ffd23e"/>
<circle cx="100" cy="74" r="38" fill="#ffdcb5"/><path d="M62 62Q100 40 138 62L136 48Q100 26 64 48Z" fill="#a80f24"/><g fill="#ffe14d"><circle cx="20" cy="88" r="8"/><circle cx="180" cy="88" r="8"/></g></g>
<g fill="#24102e"><ellipse cx="86" cy="74" rx="4.5" ry="6.5"/><ellipse cx="114" cy="74" rx="4.5" ry="6.5"/></g><g fill="#f58d7a"><circle cx="75" cy="88" r="7"/><circle cx="125" cy="88" r="7"/></g><circle cx="100" cy="85" r="6.5" fill="#f2492f"/>
${['<path d="M84 95H116Q112 110 100 110Q88 110 84 95Z" fill="#24102e"/>', '<ellipse cx="100" cy="101" rx="6" ry="6.5" fill="#24102e"/>', '<path d="M88 100H112" stroke="#24102e" stroke-width="5" stroke-linecap="round"/>'][t]}</g>`;
const bulleS = t => t > 1 ? '' : `<g stroke="#24102e" stroke-width="5" stroke-linejoin="round"><path d="M196 26H284Q296 26 296 38V84Q296 96 284 96H216L186 112 194 92Q184 92 184 84V38Q184 26 196 26Z" fill="#fffaf0"/></g><g stroke="#24102e" stroke-width="8" stroke-linecap="round">${t ? '<path d="M222 61H258"/>' : '<path d="M204 46H274M204 61H262M204 76H240"/>'}</g>`;
const dessin = (t, cls = 'dessin') => `<svg class="${cls}" viewBox="${t > 1 ? '0 0 200 205' : '0 0 300 205'}" aria-hidden="true">${marionnette(t)}${bulleS(t)}</svg>`;
const rideaux = x => `<div class="rideau ga" style="--x:${x}"></div><div class="rideau dr" style="--x:${x}"></div><div class="frise"></div>`;
const haut = () => `${rideaux(.07)}<div class="barreh"><p>Tour ${G.tour + 1} sur 3 : ${Tours.TOURS[G.tour].nom}</p>${bouton('menu', 'Menu', '')}</div>`;

const accueil = () => {
  ici = 'accueil'; clearInterval(horloge); pause = false; veille?.release?.(); veille = null;
  ecran('accueil', `<a class="versjeux" href="../">‹ Quinte Folle</a><h1>Trois Petits Tours</h1>${dessin(0)}`,
    `<p class="acc">Faites deviner les mêmes cartes à votre équipe trois fois : en parlant, puis en un mot, puis en mimant.</p>
<button class="vert reglage" data-a="reglages" id="reglages"><span>${S.n} équipes, ${S.nb} cartes, ${S.sec} secondes</span><b>Changer</b></button>
${G && G.phase !== 'fin' ? bouton('reprendre', `Reprendre, tour ${G.tour + 1}`, 'go') : ''}${bouton('nouvelle', G && G.phase !== 'fin' ? 'Nouvelle partie' : 'Jouer', G && G.phase !== 'fin' ? 'vert' : 'go')}
<div class="liens sm">${bouton('regles', 'Règles du jeu', '')}</div>${S.parties ? `<p class="sm c">Parties jouées : ${S.parties}</p>` : ''}`);
};
const reglages = () => fiche(`<h2 id="tf" tabindex="-1" autofocus>Réglages</h2>${seg('n', 'Équipes', [2, 3, 4], [2, 3, 4], S.n)}<div class="noms">${serie(S.n).map(i => `<input data-nom="${i}" id="nom-${i}" aria-label="Nom de l’équipe ${i + 1}" value="${esc(propre(S.noms[i]))}" placeholder="${NOMS[i]}" maxlength="14" autocomplete="off">`).join('')}</div>
${seg('nb', 'Cartes', [20, 30, 40], [20, 30, 40], S.nb)}${seg('sec', 'Chrono', [30, 45, 60], ['30 s', '45 s', '60 s'], S.sec)}${seg('son', 'Sons', [1, 0], ['Avec', 'Sans'], S.son)}<h3>Thèmes</h3>${themes(PAQUETS, S.themes)}<button class="go" data-a="ferme" id="ferme">C’est bon</button>`);
const regles = () => fiche(`<h2 id="tf" tabindex="-1" autofocus>Trois Petits Tours</h2><p>Avec les règles du Time’s Up. Deux équipes ou plus, et un seul téléphone qui passe de main en main.</p>
<p>Un joueur prend le téléphone et fait deviner un maximum de cartes à son équipe avant la fin du chrono. Puis c’est à l’équipe suivante. Dans chaque équipe, changez de joueur à chaque passage.</p>
<h3>Les mêmes cartes, trois fois</h3><ol>${Tours.TOURS.map(t => `<li><b>${t.nom}.</b> ${t.regle}</li>`).join('')}</ol>
<h3>Points</h3><ul><li>Une carte trouvée vaut 1 point.</li><li>Un tour finit quand toutes les cartes ont été trouvées. L’équipe qui a le plus de points après les trois tours gagne.</li><li>Après chaque passage, vous pouvez corriger la liste avant de compter.</li></ul>
<h3>Fautes</h3><ul><li>Au premier tour, dire un mot de la carte arrête le passage.</li><li>Ensuite, la carte est mise de côté, comme si vous passiez.</li><li>Au premier tour, une carte que vous ne connaissez pas peut être remplacée.</li></ul>${ici === 'accueil' ? '' : bouton('quitte', 'Revenir à l’accueil')}<button class="go" data-a="ferme" id="ferme">Continuer</button>`);

const pret = () => ecran('pret', `${haut()}<div class="bulle">${dessin(G.tour, 'tete')}<h2>${eq(G.qui)}</h2><p>Un joueur de l’équipe prend le téléphone et cache l’écran aux autres.</p></div>`,
  `<p><b>${Tours.TOURS[G.tour].nom}.</b> ${Tours.TOURS[G.tour].regle}</p><p class="sm">Encore ${G.pioche.length} carte${s(G.pioche.length)} à trouver dans ce tour.</p>${bouton('commence', 'C’est parti', 'go')}`);
const reste = () => pause ? G.reste : Math.max(0, fin - Date.now());
const jeu = () => {
  const r = reste(), c = G.pioche[0];
  ecran('jeu', `${rideaux(.07 + .93 * (1 - r / 1000 / G.sec))}<div class="barreh"><p>${eq(G.qui)} : <b>${G.vues.filter(x => x.ok).length}</b></p>${bouton('pause', 'Pause', '')}</div><div class="chrono" role="timer">${Math.ceil(r / 1000)}</div>
<div class="carte">${pause ? '<h2>Pause</h2><p>La carte est cachée.</p>' : `<h2 class="${c.length > 16 ? 'long' : ''}">${esc(c)}</h2>`}</div>`,
    pause ? `${bouton('continue', 'Reprendre', 'go')}${bouton('menu', 'Règles et menu')}` : `${bouton('trouve', 'Trouvé', 'go oui')}<div class="duo">${G.tour ? bouton('passe', 'Passer ou faute') : bouton('faute', 'Faute, on s’arrête') + (G.reserve.length ? bouton('remplace', 'Carte inconnue') : '')}</div>`);
};
const coche = ok => `<svg viewBox="0 0 24 24" fill="none" stroke="#24102e" stroke-width="4" stroke-linecap="round" aria-hidden="true">${ok ? '<path d="M4 13 10 19 21 5"/>' : '<path d="M5 5 19 19M19 5 5 19"/>'}</svg>`;
const bilan = () => {
  const n = G.vues.filter(x => x.ok).length, y = $('app').querySelector('.haut')?.scrollTop;
  ecran('bilan', `${rideaux(1)}<div class="barreh"><p>${eq(G.qui)}</p>${bouton('menu', 'Menu', '')}</div><div class="defile"><h2>${G.faute ? 'Faute, c’est fini' : G.reste ? 'Plus de cartes' : 'Temps écoulé'}</h2><p class="sm">Une erreur ? Touchez une carte pour la corriger.</p><ul class="vues">${G.vues.map((x, i) => `<li><button data-a="corrige" data-v="${i}" id="corrige-${i}" aria-pressed="${x.ok}" aria-label="${esc(x.c)}, ${x.ok ? 'trouvée' : 'pas trouvée'}">${esc(x.c)}${coche(x.ok)}</button></li>`).join('')}</ul></div>`,
    `<p class="c"><b>${n} carte${s(n)} trouvée${s(n)}, ${n} point${s(n)}</b></p>${bouton('valide', 'Compter les points', 'go')}`);
};
const grille = () => { const T = Tours.totaux(G); return classement(G.noms, T, j => G.pts[j].slice(0, G.tour + 1).join(' + '), j => `<svg class="tete" viewBox="0 0 38 38" aria-hidden="true"><circle cx="19" cy="19" r="15" fill="${COUL[j]}" stroke="#24102e" stroke-width="3"/></svg>`); };
const scores = () => {
  const f = G.phase === 'fin', P = gagnants(Tours.totaux(G));
  ecran('scores', `${rideaux(.07)}${f ? fete() : ''}<div class="barreh"><p>${f ? 'Fin de la partie' : `Fin du tour ${G.tour + 1} sur 3`}</p>${f ? '' : bouton('menu', 'Menu', '')}</div><div class="bulle"><h2>${!f ? 'Les points' : P.length > 1 ? 'Égalité en tête' : esc(G.noms[P[0]]) + (/^les /i.test(G.noms[P[0]]) ? ' gagnent' : ' gagne')}</h2>${grille()}</div>`,
    f ? `${bouton('nouvelle', 'Rejouer', 'go')}${bouton('accueil', 'Revenir à l’accueil')}` : `<p><b>Tour ${G.tour + 2} : ${Tours.TOURS[G.tour + 1].nom}.</b> Les mêmes cartes reviennent. ${Tours.TOURS[G.tour + 1].regle}</p>${bouton('suite', `Lancer le tour ${G.tour + 2}`, 'go')}`);
};
const dessine = () => { garde(); ({ pret, jeu, bilan, tour: scores, fin: scores })[G.phase](); };

// Le chronomètre suit l'heure réelle ; il s'arrête si le téléphone se verrouille ou si l'on quitte l'application.
const bat = () => {
  if (ici !== 'jeu' || pause || G.phase !== 'jeu') return clearInterval(horloge);
  const r = reste(), n = Math.ceil(r / 1000), c = document.querySelector('.chrono'); G.reste = r;
  if (!r) { Tours.stop(G); son('gong'); navigator.vibrate?.(500); clearInterval(horloge); dernier = Date.now() + 500; return dessine(); }
  if (c && c.textContent !== String(n)) { c.textContent = n; c.classList.toggle('vite', n <= 5); if (n <= 5 && tic !== n) son('tic'); tic = n; garde(); }
  document.querySelectorAll('.rideau').forEach(e => e.style.setProperty('--x', .07 + .93 * (1 - r / 1000 / G.sec)));
};
const tourne = () => { pause = false; fin = Date.now() + G.reste; clearInterval(horloge); horloge = setInterval(bat, 100); eveille(); };
const arrete = () => { if (ici !== 'jeu' || G?.phase !== 'jeu' || pause) return; G.reste = reste(); if (!G.reste) return; pause = true; clearInterval(horloge); dessine(); };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') arrete(); }); addEventListener('pagehide', arrete);
const coup = (f, x, n) => { if (G.phase !== 'jeu' || pause || reste() <= 0) return; G.reste = reste(); if (f(G, x) === false) return; if (G.phase === 'bilan') clearInterval(horloge); son(n); dessine(); };
Object.assign(ACTIONS, {
  reglages, regles, menu: regles, ferme, accueil,
  regle: v => { const [k, x] = v.split(':'); S[k] = +x; garde(); reglages(); },
  theme: k => { const l = S.themes.includes(k) ? S.themes.filter(x => x !== k) : [...S.themes, k]; if (l.length) S.themes = l; garde(); reglages(); },
  nouvelle: () => {
    const tout = S.themes.flatMap(k => PAQUETS[k].l), l = tire(tout, S.nb + 8, S.vus); S.vus = S.vus.slice(-600);
    G = Tours.nouvelle(serie(S.n).map(nomE), l.slice(0, S.nb), l.slice(S.nb), S.sec); ici = 'jeu'; son('distribue'); dessine();
  },
  reprendre: () => { ici = 'jeu'; pause = G.phase === 'jeu'; dessine(); },
  commence: () => { Tours.commence(G); tic = 0; tourne(); son('carte'); dessine(); },
  trouve: () => coup(Tours.trouve, 0, 'carte'), passe: () => coup(Tours.passe, 0, 'non'), faute: () => coup(Tours.faute, 0, 'non'), remplace: () => coup(Tours.remplace, 0, 'carte'),
  pause: arrete, continue: () => { tourne(); dessine(); },
  corrige: i => { Tours.corrige(G, +i); dessine(); $('corrige-' + i)?.focus({ preventScroll: true }); },
  valide: () => { Tours.valide(G); if (G.phase === 'fin') { S.parties++; son('gagne'); } else son('ramasse'); dessine(); },
  suite: () => { Tours.suite(G); son('distribue'); dessine(); },
  quitte: () => { ferme(); accueil(); }
});
document.addEventListener('input', e => { const i = e.target.dataset.nom; if (i !== undefined) { S.noms[i] = propre(e.target.value); garde(); } });
$('fiche').addEventListener('close', () => { if (ici === 'accueil') accueil(); });
accueil();
}
