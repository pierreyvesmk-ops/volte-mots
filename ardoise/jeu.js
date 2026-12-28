// L'Ardoise : compteur de points. Tout l'état est dans S, gardé sur le téléphone.
{
const CLE = 'ardoise', app = document.getElementById('app');
const COUL = ['#ff9fb5', '#8fd2ff', '#ffe380', '#a9e8a4', '#ffbb85', '#d6b9ff', '#7fe6d9', '#f3efe2', '#ff9a8a', '#cbd87a'];
// sens : 1 = le plus de points gagne, -1 = le moins. fin : 'score', 'manches' ou 'libre'. somme : total attendu par manche.
const JEUX = {
  libre: { nom: 'Autre jeu', sens: 1, fin: 'libre', n: 100 },
  papawoo: { nom: 'Papawoo', sens: -1, fin: 'manches', n: 5, somme: 250 },
  belote: { nom: 'Belote', sens: 1, fin: 'score', n: 1000, equipes: 1 },
  uno: { nom: 'Uno', sens: 1, fin: 'score', n: 500 },
  skyjo: { nom: 'Skyjo', sens: -1, fin: 'score', n: 100 },
  six: { nom: '6 qui prend', sens: -1, fin: 'score', n: 66 },
  flip: { nom: 'Flip 7', sens: 1, fin: 'score', n: 200 },
  direct: { nom: 'Match ou quiz', sens: 1, fin: 'libre', n: 10, equipes: 1, direct: 1 },
};
const PAS = [['Foot, hand', [1]], ['Basket', [1, 2, 3]], ['Rugby', [2, 3, 5]], ['Quiz', [1, 5, 10]]];
let S = { vue: 'accueil', jeu: 'libre', regles: {}, joueurs: ['', '', ''], equipes: ['', ''], pas: 0, p: null, saisie: null, hist: [] };

const ADRESSE = 'https://pierreyvesmk-ops.github.io/volte-mots/ardoise/';
const enLigne = location.hostname.endsWith('.github.io'), installee = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
let invite = null; // Proposition d'installation d'Android, quand le navigateur la donne.

const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const garde = () => { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch {} };
const regle = () => ({ ...JEUX[S.jeu], ...S.regles[S.jeu] });
const liste = () => JEUX[S.jeu].equipes ? S.equipes : S.joueurs;
const defaut = i => JEUX[S.jeu].equipes ? ['Nous', 'Eux'][i] || 'Équipe ' + (i + 1) : 'Joueur ' + (i + 1);
const signe = v => v > 0 ? '+' + v : String(v).replace('-', '−');
const nb = v => String(v).replace('-', '−');
const pts = v => `${nb(v)} point${Math.abs(v) > 1 ? 's' : ''}`;
const totaux = p => p.noms.map((_, i) => p.m.reduce((a, m) => a + m[i], 0));
const atteint = p => p.fin === 'score' ? totaux(p).some(t => t >= p.n) : p.fin === 'manches' && p.m.length >= p.n;
function classement(p) {
  const t = totaux(p);
  return t.map((s, i) => ({ i, s, r: 1 + t.filter(x => (x - s) * p.sens > 0).length })).sort((a, b) => a.r - b.r || a.i - b.i);
}
const et = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' et ' + l.at(-1) : l[0];
const premiers = p => classement(p).filter(x => x.r === 1);
const but = p => (p.sens > 0 ? 'Le plus de points gagne' : 'Le moins de points gagne') + (p.fin === 'score' ? `, fin à ${p.n} points` : p.fin === 'manches' ? `, en ${p.n} manche${p.n > 1 ? 's' : ''}` : '');

// Bâtons de craie, par paquets de cinq.
function batons(n, coul) {
  let s = '', w = 0;
  for (let k = 0; k < n; k++) {
    const g = k / 5 | 0, j = k % 5, x = 14 + g * 92, c = coul[g % coul.length];
    s += j < 4 ? `<path d="M${x + j * 17 + (k * 7 % 5)} ${10 + k * 5 % 7}q${k * 3 % 5 - 3} 32 ${k * 11 % 7 - 3} ${62 + k * 3 % 6}" stroke="${c}"/>` : `<path d="M${x - 9} ${60 + g * 3 % 6}q34 -14 74 -${40 + g * 5 % 7}" stroke="${c}"/>`;
    w = Math.max(w, x + 72);
  }
  return `<svg viewBox="0 0 ${w} 84" fill="none" stroke-width="7" stroke-linecap="round" aria-hidden="true"><filter id="cr"><feTurbulence baseFrequency=".5" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="4"/></filter><g filter="url(#cr)">${s}</g></svg>`;
}
const puce = (id, a, v, on, txt) => `<button id="${id}" data-a="${a}" data-v="${v}" aria-pressed="${!!on}">${txt}</button>`;

const VUES = {
  accueil() {
    const r = regle(), l = liste(), p = S.p, eq = JEUX[S.jeu].equipes;
    return `<div class="g"><div class="tete"><h1>L'Ardoise</h1>${batons(20, COUL)}</div>
${enLigne && !installee ? '<button id="installer" data-a="installer">Installer sur mon téléphone</button>' : ''}
${p && !p.clos ? `<button id="reprendre" class="clair rang" data-a="reprendre"><span class="f" style="text-align:left"><b>Reprendre : ${esc(p.nom)}</b><br>${p.m.length ? esc(et(premiers(p).map(x => p.noms[x.i]))) + ' en tête, ' + pts(premiers(p)[0].s) : 'Aucun point noté'}</span><span class="t" style="font-size:30px">→</span></button>` : ''}
<section><h2>À quoi jouez-vous ?</h2><div class="puces">${Object.entries(JEUX).map(([k, j]) => puce('j-' + k, 'jeu', k, k === S.jeu, j.nom)).join('')}</div></section></div>
<div class="d"><section><h2>${eq ? 'Équipes ou joueurs' : 'Joueurs'}</h2>${l.map((n, i) => `<div class="rang" style="--c:${COUL[i]}"><i class="pt"></i><input class="f" id="nom-${i}" data-nom="${i}" value="${esc(n)}" placeholder="${defaut(i)}" aria-label="Nom ${i + 1}" maxlength="18" autocomplete="off" autocapitalize="words" enterkeyhint="next">${l.length > 2 ? `<button class="x" id="oter-${i}" data-a="oter" data-v="${i}" aria-label="Retirer ${esc(n || defaut(i))}">×</button>` : ''}</div>`).join('')}
${l.length < COUL.length ? `<button id="ajouter" data-a="ajouter">Ajouter ${eq ? 'une équipe' : 'un joueur'}</button>` : ''}</section>
<section><h2>Règles</h2>
${r.direct ? `<div class="puces">${PAS.map((x, i) => puce('pas-' + i, 'pas', i, i === S.pas, `${x[0]}<br><span style="font-size:14px">${x[1].map(v => '+' + v).join(' ')}</span>`)).join('')}</div>` : ''}
<div class="puces">${puce('s1', 'sens', 1, r.sens > 0, 'Le plus de points gagne')}${puce('s2', 'sens', -1, r.sens < 0, 'Le moins de points gagne')}</div>
<div class="puces">${puce('f1', 'fin', 'libre', r.fin === 'libre', 'Fin libre')}${puce('f2', 'fin', 'score', r.fin === 'score', 'Fin à un score')}${r.direct ? '' : puce('f3', 'fin', 'manches', r.fin === 'manches', 'Nombre de manches')}</div>
${r.fin === 'libre' ? '' : `<label class="rang"><span class="f">${r.fin === 'score' ? "La partie s'arrête à" : 'Manches à jouer'}</span><input class="nb" id="n" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="5" value="${r.n}"></label>`}</section></div>
${S.hist.length ? `<section><h2>Parties précédentes</h2>${S.hist.map((h, i) => `<button class="rang" id="h-${i}" data-a="rouvrir" data-v="${i}"><span class="f" style="text-align:left">${esc(h.nom)}<br><span class="sm">${new Date(h.d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}, ${h.clos ? '' : 'pas finie, '}${esc(et(premiers(h).map(x => h.noms[x.i])))} ${h.clos ? premiers(h).length > 1 ? 'gagnent' : 'gagne' : 'en tête'}</span></span><span class="t" style="font-size:26px">${nb(premiers(h)[0].s)}</span></button>`).join('')}</section>` : ''}
<button id="partager" data-a="partager">Partager L'Ardoise</button>
<div class="pied"><button class="go" id="commencer" data-a="commencer">Commencer la partie</button></div>`;
  },

  partage() {
    return `<div class="barre"><button id="accueil" data-a="accueil">Accueil</button><span class="t">Partager</span><span style="width:76px"></span></div>
<div class="g"><section><p style="text-align:center">Vos amis scannent ce code avec leur appareil photo.</p><img class="qr" src="qr.svg" alt="QR code vers L'Ardoise"><p class="lien sm">${ADRESSE}</p></section></div><div class="d">
${installee ? '' : `<section><h2>Installer l'icône</h2><ol class="etapes">${iphone || !enLigne ? `<li>Ouvrez cette adresse dans Safari.</li><li>Touchez Partager, parfois rangé sous « ··· ».</li><li>Choisissez « Sur l'écran d'accueil », puis Ajouter.</li>` : `<li>Ouvrez le menu du navigateur.</li><li>Choisissez « Ajouter à l'écran d'accueil » ou « Installer ».</li>`}</ol><p class="sm">L'Ardoise s'ouvre ensuite comme une appli, même sans réseau.</p></section>`}</div>
<div class="pied"><button class="go" id="envoyer" data-a="envoyer">Envoyer le lien</button></div>`;
  },

  partie() {
    const p = S.p, t = totaux(p), finie = atteint(p);
    const barre = `<div class="barre"><button id="accueil" data-a="accueil">Accueil</button><span class="t">${esc(p.nom)}</span><button id="terminer" data-a="terminer" ${p.m.length ? '' : 'disabled style="opacity:.5"'}>${finie ? 'Résultat' : 'Terminer'}</button></div>`;
    if (p.direct) {
      const d = p.m.at(-1), q = d && d.findIndex(Boolean);
      return `${barre}<div class="dir ${p.noms.length > 2 ? 'deux' : ''}">${p.noms.map((n, i) => `<div class="eq" style="--c:${COUL[i]}"><span class="n">${esc(n)}</span><span class="s" aria-live="polite">${t[i]}</span><div class="rang">${p.pas.map(v => `<button id="b-${i}-${v}" data-a="plus" data-i="${i}" data-v="${v}" aria-label="${esc(n)} plus ${v}">+${v}</button>`).join('')}</div></div>`).join('')}</div>
<div class="pied"><button id="annuler" data-a="annuler" ${d ? '' : 'disabled style="opacity:.5"'}>${d ? `Annuler ${esc(p.noms[q])} +${d[q]}` : 'Touchez un bouton pour marquer'}</button></div>`;
    }
    const d = p.m.at(-1), max = p.fin === 'score' ? p.n : 0;
    return `${barre}<div class="g"><p class="sm" style="text-align:center">${but(p)}</p>
<ol class="cl">${classement(p).map(x => `<li style="--c:${COUL[x.i]}"><span class="r">${d ? x.r : ''}</span><span class="n">${esc(p.noms[x.i])}${d ? `<span class="d">${signe(d[x.i])}</span>` : ''}</span><span class="s">${nb(x.s)}</span>${max ? `<span class="jauge"><i style="width:${Math.min(100, Math.max(0, x.s / max * 100))}%"></i></span>` : ''}</li>`).join('')}</ol></div><div class="d">
${d ? `<section><h2>Feuille de score</h2><p class="sm">Touchez un numéro de manche pour la corriger.</p><div class="scroll"><table><thead><tr><th style="--c:var(--gris)"><span aria-label="Manche">N°</span></th>${p.noms.map((n, i) => `<th style="--c:${COUL[i]}">${esc(n)}</th>`).join('')}</tr></thead><tbody>${p.m.map((m, k) => `<tr><td><button id="m-${k}" data-a="corriger" data-v="${k}" aria-label="Corriger la manche ${k + 1}">${k + 1}</button></td>${m.map(v => `<td>${nb(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>` : ''}</div>
<div class="pied"><button class="go" id="noter" data-a="noter">Noter la manche ${p.m.length + 1}</button></div>`;
  },

  saisie() {
    const p = S.p, z = S.saisie, som = z.v.reduce((a, v) => a + (+v || 0), 0), ecart = p.somme - som;
    const T = (a, txt, c = '', l = '') => `<button id="k-${a}" data-a="t" data-v="${a}" class="${c}" ${l ? `aria-label="${l}"` : ''}>${txt}</button>`;
    return `<div class="barre"><button id="retour" data-a="retour">Retour</button><span class="t">Manche ${z.k + 1}</span>${z.k < p.m.length ? '<button id="suppr" data-a="suppr">Supprimer</button>' : '<span style="width:76px"></span>'}</div>
<div class="g"><div class="cases ${p.noms.length > 5 ? 'deux' : ''}">${p.noms.map((n, i) => `<button id="c-${i}" data-a="case" data-v="${i}" aria-current="${i === z.i}" style="--c:${COUL[i]}"><span class="n">${esc(n)}</span><span class="v">${z.v[i] === '' ? '<span style="color:#a9b7bb">0</span>' : nb(z.v[i])}</span></button>`).join('')}</div>
<p class="sm" style="text-align:center" aria-live="polite">${p.somme ? `Total ${nb(som)} sur ${p.somme}${ecart ? ecart > 0 ? `, il manque ${ecart}` : `, ${-ecart} de trop` : ', le compte est bon'}` : `Total de la manche : ${nb(som)}`}</p></div>
<div class="d"><div class="pied"><div class="pave">${T(1, 1)}${T(2, 2)}${T(3, 3)}${T('eff', '⌫', '', 'Effacer')}${T(4, 4)}${T(5, 5)}${T(6, 6)}${T('neg', '+/−', '', 'Changer le signe')}${T(7, 7)}${T(8, 8)}${T(9, 9)}${p.somme ? T('reste', 'Le reste', 'txt') : T('x2', '× 2', '', 'Doubler')}${T('00', '00')}${T(0, 0)}<button id="k-suiv" data-a="t" data-v="suiv" class="txt clair" style="grid-column:span 2">Joueur suivant</button></div>
<button class="go" id="valider" data-a="valider">Valider la manche</button></div></div>`;
  },

  fin() {
    const p = S.p, g = premiers(p), c = classement(p);
    return `<div class="g"><div class="fin">${batons(15, g.map(x => COUL[x.i]))}<h1 ${g.length < 2 ? `style="color:${COUL[g[0].i]}"` : ''}>${esc(et(g.map(x => p.noms[x.i])))}</h1><p>${g.length > 1 ? 'Égalité' : 'Victoire'} avec ${pts(g[0].s)} (${esc(p.nom)}${p.direct ? '' : `, ${p.m.length} manche${p.m.length > 1 ? 's' : ''}`})</p></div></div><div class="d">
<ol class="cl gd">${c.map(x => `<li style="--c:${COUL[x.i]}"><span class="r">${x.r}</span><span class="n">${esc(p.noms[x.i])}</span><span class="s">${nb(x.s)}</span></li>`).join('')}</ol></div>
<div class="pied"><button id="continuer" data-a="continuer">Revenir à la partie</button><div class="rang"><button class="f" id="accueil" data-a="accueil" style="min-height:58px">Accueil</button><button class="go f" id="revanche" data-a="revanche" style="flex:1.6">Revanche</button></div></div>`;
  },
};

function rendre(haut) {
  if (!VUES[S.vue] || !['accueil', 'partage'].includes(S.vue) && !S.p || S.vue === 'saisie' && !S.saisie) S.vue = 'accueil';
  const f = document.activeElement?.id;
  app.innerHTML = `<main class="v-${S.vue === 'partie' && S.p.direct ? 'direct' : S.vue}">${VUES[S.vue]()}</main>`;
  if (haut) scrollTo(0, 0); else if (f) document.getElementById(f)?.focus({ preventScroll: true });
  document.querySelector('.cases [aria-current=true]')?.scrollIntoView({ block: 'nearest' });
  garde();
}
const va = v => { S.vue = v; rendre(true); };
// Une partie quittée pour une autre n'est jamais perdue : elle passe dans les parties précédentes.
function range() { if (S.p?.m.length) S.hist = [S.p, ...S.hist].slice(0, 20); S.p = S.saisie = null; }
function terminer() { S.p.clos = true; va('fin'); }
function apres() { const p = S.p; if (atteint(p) && !p.suite) terminer(); else va('partie'); }
function ouvre(k) { const m = S.p.m[k]; S.saisie = { k, i: 0, neuf: true, v: m ? m.map(String) : S.p.noms.map(() => '') }; va('saisie'); }
let veille;
async function eveil() { try { if (!['accueil', 'partage'].includes(S.vue) && !document.hidden && (!veille || veille.released)) veille = await navigator.wakeLock.request('screen'); } catch {} }

const ACTIONS = {
  partager() { va('partage'); },
  installer() { if (invite) { invite.prompt(); invite = null; } else va('partage'); },
  envoyer(v, b) {
    const copie = () => navigator.clipboard.writeText(ADRESSE).then(() => { b.textContent = 'Lien copié'; }, () => { b.textContent = 'Copiez le lien ci-dessus'; });
    if (navigator.share) navigator.share({ title: "L'Ardoise", text: 'Pour compter les points de nos jeux', url: ADRESSE }).catch(e => e.name === 'AbortError' || copie()); else copie();
  },
  jeu(v) { S.jeu = v; rendre(); },
  pas(v) { S.pas = +v; rendre(); },
  sens(v) { regler({ sens: +v }); }, fin(v) { regler({ fin: v, n: v === 'manches' ? 5 : JEUX[S.jeu].fin === v ? JEUX[S.jeu].n : S.jeu === 'direct' ? 10 : 100 }); },
  ajouter() { liste().push(''); rendre(); document.getElementById('nom-' + (liste().length - 1)).focus(); },
  oter(v) { liste().splice(+v, 1); rendre(); },
  commencer() {
    const r = regle(); range();
    S.p = { nom: r.nom === 'Autre jeu' ? 'Partie' : r.nom, sens: r.sens, fin: r.fin, n: r.n, somme: r.somme || 0, direct: r.direct || 0, pas: PAS[S.pas][1], noms: liste().map((n, i) => n.trim() || defaut(i)), m: [], d: Date.now() };
    va('partie');
  },
  reprendre() { va('partie'); }, accueil() { if (S.p?.clos) range(); va('accueil'); },
  rouvrir(v) { const [h] = S.hist.splice(+v, 1); range(); S.p = h; va(h.clos ? 'fin' : 'partie'); },
  terminer, continuer() { S.p.clos = false; S.p.suite = true; va('partie'); },
  revanche() { const p = S.p; range(); S.p = { ...p, m: [], clos: false, suite: false, d: Date.now() }; va('partie'); },
  plus(v, e) { S.p.m.push(S.p.noms.map((_, i) => i === +e.dataset.i ? +v : 0)); if (atteint(S.p) && !S.p.suite) terminer(); else rendre(); },
  annuler() { S.p.m.pop(); rendre(); },
  noter() { if (S.saisie?.k === S.p.m.length && S.saisie.v.length === S.p.noms.length) va('saisie'); else ouvre(S.p.m.length); },
  corriger(v) { ouvre(+v); },
  retour() { if (S.saisie.k < S.p.m.length) S.saisie = null; va('partie'); },
  suppr() { S.p.m.splice(S.saisie.k, 1); S.saisie = null; va('partie'); },
  case(v) { S.saisie.i = +v; S.saisie.neuf = true; rendre(); },
  valider() { const z = S.saisie; S.p.m[z.k] = z.v.map(v => +v || 0); S.saisie = null; apres(); },
  t(k) {
    const z = S.saisie, i = z.i; let v = z.v[i];
    if (k === 'suiv') { z.i = (i + 1) % z.v.length; z.neuf = true; return rendre(); }
    if (k === 'eff') v = z.neuf ? '' : v.slice(0, -1).replace(/^-$/, '');
    else if (k === 'neg') v = +v ? String(-v) : v;
    else if (k === 'x2') v = v && Math.abs(v * 2) < 1e5 ? String(v * 2) : v;
    else if (k === 'reste') v = String(S.p.somme - z.v.reduce((a, x, j) => a + (j === i ? 0 : +x || 0), 0));
    else { const b = (z.neuf ? '' : v) + k; if (b.replace('-', '').length <= 5) v = String(+b); }
    z.v[i] = v; z.neuf = false; rendre();
  },
};
function regler(o) { S.regles[S.jeu] = { ...S.regles[S.jeu], ...o }; rendre(); }

app.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { ACTIONS[b.dataset.a](b.dataset.v, b); eveil(); } });
app.addEventListener('input', e => {
  const x = e.target;
  if (x.dataset.nom) liste()[x.dataset.nom] = x.value;
  if (x.id === 'n') { const n = parseInt(x.value, 10); if (n > 0) S.regles[S.jeu] = { ...S.regles[S.jeu], n }; }
  garde();
});
app.addEventListener('focusout', e => { if (e.target.id === 'n') e.target.value = regle().n; });
addEventListener('keydown', e => {
  if (e.target.dataset?.nom && e.key === 'Enter') return document.getElementById('nom-' + (+e.target.dataset.nom + 1))?.focus() ?? e.target.blur();
  if (S.vue !== 'saisie' || e.ctrlKey || e.metaKey) return;
  const k = /^\d$/.test(e.key) ? e.key : { Backspace: 'eff', '-': 'neg' }[e.key];
  if (k) { e.preventDefault(); ACTIONS.t(k); }
});
document.addEventListener('visibilitychange', eveil);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); invite = e; });
if ('serviceWorker' in navigator && enLigne) navigator.serviceWorker.register('sw.js').catch(() => {});

function demarre(d) {
  try { S = { ...S, ...(d?.jeu ? d : JSON.parse(localStorage.getItem(CLE) || '{}')) }; } catch {}
  rendre();
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => S);
if (hot?.ready) hot.ready(demarre); else demarre(hot?.data);
}
