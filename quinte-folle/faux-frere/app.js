// Écrans de Faux Frère : réglages, distribution secrète, vote, révélation et compteur de points.
{
const CLE = 'faux-frere-1', ROLES = ['Frère', 'Faux frère', 'Tête en l’air'], MAN = [1, 3, 5, 10];
const S = lisS(CLE, { noms: [], n: 5, ff: 1, ta: 1, manches: 3, son: 1, themes: Object.keys(PAQUETS), vus: [], G: null, parties: 0 });
S.themes = S.themes.filter(k => PAQUETS[k]); if (!S.themes.length) S.themes = Object.keys(PAQUETS);
let G = S.G, ici = 'accueil', vu = false, revoir = null, choix = null;
const garde = () => { S.G = G; ecrisS(CLE, S); };
const son = n => { if (S.son) Sons[n](); };
const nomJ = i => propre(S.noms[i]) || 'Joueur ' + (i + 1), nom = j => esc(G.noms[j]);

// Un moine par joueur. Tant que son rôle est inconnu, son visage reste dans l'ombre du capuchon.
const BURE = ['#a5653a', '#4f7f9e', '#7a9a45', '#b5484f', '#c9912f', '#6b62b0', '#3f8a78', '#b0608f', '#6d6a72', '#8b4a2b', '#2f5f9a', '#5d7a2e'];
const moine = (j, r, x = 0, ec = 1) => { const c = BURE[j % 12]; return `<g transform="translate(${x} 0) scale(${ec})"><g stroke="#24102e" stroke-width="4" stroke-linejoin="round">
${r === 2 ? '<path d="M50 62Q56 54 50 46" fill="none"/>' : ''}<path d="M14 100Q14 62 50 60Q86 62 86 100Z" fill="${c}"/><path d="M50 60Q86 62 86 100H62Q66 78 50 60Z" fill="#24102e" opacity=".22" stroke="none"/><path d="M14 100Q14 62 50 60Q86 62 86 100" fill="none"/>
${r === 2 ? '<path d="M50 44 45 50H55Z" fill="#f2492f"/><ellipse cx="50" cy="24" rx="20" ry="22" fill="#f2492f"/>' : `<path d="M50 4Q84 12 80 48Q78 70 50 72Q22 70 20 48Q16 12 50 4Z" fill="${c}"/><ellipse cx="50" cy="44" rx="21" ry="23" fill="${r === undefined ? '#24102e' : '#ffdcb5'}"/>`}</g>
${r === undefined ? '<g fill="#ffe14d"><ellipse cx="42" cy="42" rx="4" ry="5.5"/><ellipse cx="58" cy="42" rx="4" ry="5.5"/></g>' : r === 1 ? '<path d="M28 36Q39 31 50 37Q61 31 72 36Q72 49 61 49Q53 49 50 43Q47 49 39 49Q28 49 28 36Z" fill="#24102e"/><g fill="#ffe14d"><ellipse cx="40" cy="41" rx="4" ry="3"/><ellipse cx="60" cy="41" rx="4" ry="3"/></g><path d="M41 56Q54 62 61 52" fill="none" stroke="#24102e" stroke-width="3.5" stroke-linecap="round"/>' : r === 2 ? '<path d="M38 14Q42 8 48 8" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/><g fill="#24102e"><circle cx="43" cy="23" r="3"/><circle cx="57" cy="23" r="3"/><ellipse cx="50" cy="33" rx="3.5" ry="4"/></g>' : '<path d="M30 36Q50 18 70 36Q50 29 30 36Z" fill="#7a3b16"/><g fill="#24102e"><ellipse cx="42" cy="43" rx="3" ry="4.3"/><ellipse cx="58" cy="43" rx="3" ry="4.3"/></g><path d="M42 54Q50 62 58 54" fill="none" stroke="#24102e" stroke-width="3.5" stroke-linecap="round"/>'}
<path d="M30 84Q50 92 70 84" fill="none" stroke="#fffaf0" stroke-width="5" stroke-linecap="round"/></g>`; };
const tete = (j, r) => `<svg class="tete" viewBox="8 0 84 102" aria-hidden="true">${moine(j, r)}</svg>`;
const haut = (t, m = true) => `<div class="barreh"><p>${t}</p>${m ? bouton('menu', 'Menu', '') : ''}</div>`;
const manche = () => G.manches > 1 ? `Manche ${G.manche} sur ${G.manches}` : 'Faux Frère';

const composition = (n, ff, ta) => `${n - ff - ta} frères${ff ? `, ${ff} faux frère${s(ff)}` : ''}${ta ? `, ${ta} tête${s(ta)} en l’air` : ''}`;
const accueil = () => {
  ici = 'accueil'; vu = false; revoir = choix = null; veille?.release?.(); veille = null; const enC = G && !Frere.finie(G);
  ecran('accueil', `<a class="versjeux" href="../">‹ Quinte Folle</a><h1>Faux Frère</h1><svg class="dessin" viewBox="0 0 300 150" aria-hidden="true">${moine(1, 0, 6, .95)}${moine(4, 0, 199, .95)}${moine(3, 0, 58, 1.15)}${moine(2, 0, 138, 1.15)}<g transform="translate(0 8)">${moine(0, 1, 82, 1.38)}</g></svg>`,
    `<p class="acc">Tout le monde a le même mot secret, sauf un intrus qui ne le sait peut-être pas. Décrivez, écoutez, votez.</p>
<button class="vert reglage" data-a="reglages" id="reglages"><span>${S.n} joueurs : ${composition(S.n, S.ff, S.ta)}</span><b>Changer</b></button>
${enC ? bouton('reprendre', `Reprendre, manche ${G.manche}`, 'go') : ''}${bouton('nouvelle', enC ? 'Nouvelle partie' : 'Jouer', enC ? 'vert' : 'go')}
<div class="liens sm">${bouton('regles', 'Règles du jeu', '')}</div>${S.parties ? `<p class="sm c">Parties jouées : ${S.parties}</p>` : ''}`);
};
const reglages = () => { const mx = Frere.maxIntrus(S.n); fiche(`<h2 id="tf" tabindex="-1" autofocus>Réglages</h2>${pas('n', 'Joueurs', S.n, 3, 12)}<div class="noms">${serie(S.n).map(i => `<input data-nom="${i}" id="nom-${i}" aria-label="Prénom du joueur ${i + 1}" value="${esc(propre(S.noms[i]))}" placeholder="Joueur ${i + 1}" maxlength="14" autocomplete="off">`).join('')}</div>
${pas('ff', 'Faux frères', S.ff, S.ta ? 0 : 1, mx - S.ta)}${pas('ta', 'Têtes en l’air', S.ta, S.ff ? 0 : 1, mx - S.ff)}<p class="sm">${composition(S.n, S.ff, S.ta)}. Les frères restent toujours majoritaires.</p>${seg('manches', 'Manches', MAN, MAN, S.manches)}${seg('son', 'Sons', [1, 0], ['Avec', 'Sans'], S.son)}<h3>Thèmes</h3>${themes(PAQUETS, S.themes)}<button class="go" data-a="ferme" id="ferme">C’est bon</button>`); };
const regles = () => fiche(`<h2 id="tf" tabindex="-1" autofocus>Faux Frère</h2><p>Avec les règles d’Undercover. De 3 à 12 joueurs, autour d’un seul téléphone.</p>
<h3>Les rôles</h3><ul><li><b>Les frères</b> ont tous le même mot.</li><li><b>Le faux frère</b> a un mot voisin, et personne ne le prévient.</li><li><b>La tête en l’air</b> n’a pas de mot, et doit faire semblant.</li></ul>
<h3>Une manche</h3><ol><li>Le téléphone passe de main en main. Chacun lit son mot en secret.</li><li>À tour de rôle, chacun décrit son mot en un mot ou une courte phrase, sans le dire.</li><li>Discutez, puis votez tous en même temps en montrant quelqu’un du doigt. Le plus désigné est éliminé, et son rôle apparaît.</li><li>On recommence jusqu’à la fin de la manche.</li></ol>
<h3>Points</h3><ul><li>Tous les intrus sont démasqués : 2 points pour chaque frère.</li><li>Il ne reste qu’un frère : 10 points par faux frère et 6 points par tête en l’air encore en jeu.</li><li>Une tête en l’air éliminée peut deviner le mot des frères. Si elle le trouve, elle gagne la manche, seule, avec 6 points.</li></ul>
${ici === 'accueil' ? '' : `${G.r.phase === 'parle' || G.r.phase === 'vote' ? bouton('oubli', 'Un joueur a oublié son mot') : ''}<h3>Scores</h3>${grille()}${bouton('quitte', 'Revenir à l’accueil')}`}<button class="go" data-a="ferme" id="ferme">Continuer</button>`);
const grille = () => classement(G.noms, Frere.totaux(G), j => G.histo.length ? `(+${G.histo.at(-1)[j]})` : '', j => tete(j, 0));

const montreMot = (j, apres) => { const m = Frere.mot(G, j); ecran('mot', `${haut(manche(), false)}<div class="bulle">${vu ? (m === null ? `${tete(j, 2)}<p class="secret">Pas de mot</p><p>Vous êtes la tête en l’air. Écoutez bien et faites semblant.</p>` : `<p>${nom(j)}, votre mot secret :</p><p class="secret">${esc(m)}</p>`) : `${tete(j)}<h2>Passez le téléphone à ${nom(j)}</h2><p>Les autres ne regardent pas.</p>`}</div>`,
  vu ? `<p class="sm">${m === null ? 'Ne montrez rien aux autres.' : 'Retenez-le, sans le dire ni le montrer.'}</p>${bouton(apres, 'Cacher', 'go')}` : `<p class="sm">${revoir === null ? `Joueur ${G.r.vu + 1} sur ${G.noms.length}` : 'Juste pour s’en souvenir.'}</p>${bouton('voir', 'Voir mon mot', 'go')}`); };
const parle = () => { const o = Frere.ordre(G); ecran('parle', `${haut(manche())}<div class="titre"><h2>${G.r.tour > 1 ? `Nouveau tour de table` : 'Chacun décrit son mot'}</h2><p>${nom(o[0])} commence, puis suivez les numéros.</p></div><ol class="freres">${o.map((j, i) => `<li><span class="num">${i + 1}</span>${tete(j)}<b>${nom(j)}</b></li>`).join('')}${G.r.out.map(j => `<li class="hors">${tete(j, G.r.roles[j])}<b>${nom(j)}</b></li>`).join('')}</ol>`,
  `<p>Un mot ou une courte phrase chacun, sans dire le mot secret. Puis discutez.</p>${bouton('vote', 'Passer au vote', 'go')}`); };
const vote = () => ecran('vote', `${haut(manche())}<div class="titre"><h2>${choix === null ? 'Qui est éliminé ?' : `Éliminer ${nom(choix)} ?`}</h2><p>${choix === null ? 'À trois, montrez tous quelqu’un du doigt.' : 'Son rôle va apparaître.'}</p></div>${choix === null ? `<ul class="freres">${Frere.vivants(G).map(j => `<li><button data-a="choisit" data-v="${j}" id="choisit-${j}">${tete(j)}<b>${nom(j)}</b></button></li>`).join('')}</ul>` : `<div class="bulle">${tete(choix)}<h2>${nom(choix)}</h2></div>`}`,
  choix === null ? `<p>Touchez le joueur le plus désigné.</p>${bouton('egalite', 'Égalité, on refait un tour')}` : `${bouton('elimine', 'Éliminer', 'go')}${bouton('annule', 'Changer')}`);
const revele = () => { const j = G.r.out.at(-1), r = G.r.roles[j], e = G.r.essai?.j === j; ecran('revele', `${haut(manche())}<div class="bulle">${tete(j, r)}<h2>${nom(j)}</h2><p class="secret">${ROLES[r]}</p><p>${e ? 'Ce n’était pas le bon mot.' : r ? 'Un intrus de moins.' : 'Aïe, c’était un vrai frère.'}</p></div>`, bouton('suite', 'Continuer', 'go')); };
const devine = () => { const j = G.r.out.at(-1); ecran('devine', `${haut(manche())}<div class="bulle">${tete(j, 2)}<h2>${nom(j)} avait la tête en l’air</h2><p>Une seule chance : quel est le mot des frères ?</p><input id="essai" aria-label="Mot des frères" maxlength="40" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Écrivez le mot" enterkeyhint="done"></div>`, `<p class="sm">S’il est juste, ${nom(j)} gagne la manche. Les fautes de frappe sont pardonnées.</p>${bouton('tente', 'Valider', 'go')}${bouton('tente', 'Aucune idée', 'vert', 0)}`); };
const finale = () => {
  const r = G.r, f = Frere.finie(G), T = Frere.totaux(G), P = gagnants(T), g = { freres: 'Les frères gagnent', intrus: 'Les intrus gagnent', tete: `${nom(r.essai?.j ?? 0)} a trouvé le mot` }[r.gagne];
  const I = serie(G.noms.length).filter(j => r.roles[j]).map(j => `${nom(j)} (${ROLES[r.roles[j]].toLowerCase()})`);
  ecran('fin', `${f ? fete() : ''}${haut(f ? 'Fin de la partie' : manche(), !f)}<div class="bulle"><h2>${f && G.manches > 1 ? P.length > 1 ? 'Égalité en tête' : `${nom(P[0])} gagne la partie` : g}</h2><div class="deux"><p class="sm">Mot des frères<b>${esc(r.mots[0])}</b></p>${G.ff ? `<p class="sm">Mot du faux frère<b>${esc(r.mots[1])}</b></p>` : ''}</div><p class="sm">${f && G.manches > 1 ? g + '. ' : ''}Intrus : ${liste(I)}.</p>${grille()}</div>`,
    f ? `${bouton('nouvelle', 'Rejouer', 'go')}${bouton('accueil', 'Revenir à l’accueil')}` : bouton('manche', 'Manche suivante', 'go'));
};
const dessine = () => { garde(); if (revoir !== null) return montreMot(revoir, 'rangeRevoir'); ({ mots: () => montreMot(G.r.vu, 'cache'), parle, vote, revele, devine, fin: finale })[G.r.phase](); };
const distribue = () => { Frere.manche(G, tire(S.themes.flatMap(k => PAQUETS[k].l), 1, S.vus)[0]); S.vus = S.vus.slice(-400); vu = false; revoir = choix = null; son('distribue'); dessine(); };
const suite = (ok, n) => { if (ok === false) return; if (G.r.phase === 'fin') { if (Frere.finie(G)) S.parties++; son('gagne'); } else if (n) son(n); dessine(); };
Object.assign(ACTIONS, {
  reglages, regles, menu: regles, ferme, accueil,
  regle: v => { const [k, x] = v.split(':'); S[k] = +x; if (k === 'n') [S.ff, S.ta] = Frere.conseil(S.n); garde(); reglages(); },
  theme: k => { const l = S.themes.includes(k) ? S.themes.filter(x => x !== k) : [...S.themes, k]; if (l.length) S.themes = l; garde(); reglages(); },
  nouvelle: () => { G = Frere.nouvelle(serie(S.n).map(nomJ), S.ff, S.ta, S.manches); ici = 'jeu'; eveille(); distribue(); },
  reprendre: () => { ici = 'jeu'; eveille(); dessine(); }, manche: distribue,
  voir: () => { vu = true; son('carte'); dessine(); }, cache: () => { vu = false; Frere.vu(G); dessine(); },
  vote: () => { Frere.vote(G); dessine(); }, choisit: j => { choix = +j; dessine(); }, annule: () => { choix = null; dessine(); }, egalite: () => { Frere.egalite(G); dessine(); },
  elimine: () => { const j = choix; choix = null; suite(Frere.elimine(G, j), G.r.roles[j] ? 'ramasse' : 'non'); },
  tente: v => { const t = v === '0' ? '' : $('essai').value; if (v !== '0' && !t.trim()) return $('essai').focus(); suite(Frere.devine(G, t), 'non'); },
  suite: () => suite(Frere.suite(G)),
  oubli: () => fiche(`<h2 id="tf" tabindex="-1" autofocus>Qui a oublié ?</h2><ul class="freres" style="padding:0">${Frere.vivants(G).map(j => `<li>${bouton('revoit', `${tete(j)}<b>${nom(j)}</b>`, '', j)}</li>`).join('')}</ul><button class="go" data-a="ferme" id="ferme">Annuler</button>`),
  revoit: j => { ferme(); revoir = +j; vu = false; dessine(); }, rangeRevoir: () => { revoir = null; vu = false; dessine(); },
  quitte: () => { ferme(); accueil(); }
});
document.addEventListener('input', e => { const i = e.target.dataset.nom; if (i !== undefined) { S.noms[i] = propre(e.target.value); garde(); } });
// Le mot ne reste pas affiché si le téléphone se verrouille ou si l'on change d'application.
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && vu) { vu = false; dessine(); } });
$('fiche').addEventListener('close', () => { if (ici === 'accueil') accueil(); });
accueil();
}
