// La Goutte d'Eau : la sixième carte fait déborder la rangée, règles du 6 qui prend.
{
// Gouttes : 7 pour le 55, 5 pour les doublets, 3 pour les dizaines, 2 pour les nombres en 5, 1 sinon.
const gouttes = c => c === 55 ? 7 : c % 11 === 0 ? 5 : c % 10 === 0 ? 3 : c % 5 === 0 ? 2 : 1;
const poids = l => somme(l.map(gouttes));
const ouVa = (R, c) => { let b = -1; R.forEach((l, i) => { if (l.at(-1) < c && (b < 0 || l.at(-1) > R[b].at(-1))) b = i; }); return b; };
const moinsCher = R => meilleur(serie(4), i => -poids(R[i]));

const debut = G => {
  const p = melange(serie(104).map(i => i + 1));
  G.r = { mains: serie(G.n).map(() => p.splice(0, 10).sort((a, b) => a - b)), rangs: serie(4).map(() => [p.pop()]), choix: {}, file: [], phase: 'choix', info: null, pts: Array(G.n).fill(0), gain: null, vues: [] };
  G.r.vues = G.r.rangs.flat();
};
const pose = (G, j, c, i) => {
  const r = G.r, l = r.rangs[i], faible = l.at(-1) > c;
  r.der = c; r.gain = null;
  if (faible || l.length === 5) { const p = poids(l); r.pts[j] += p; r.gain = { j, p }; r.rangs[i] = [c]; r.info = [j, `${faible ? 'ramasse' : 'fait déborder'} la rangée ${i + 1} : +${p}`, `${faible ? 'ramassez' : 'faites déborder'} la rangée ${i + 1} : +${p}`]; }
  else { l.push(c); r.info = [j, `pose le ${c}`, `posez le ${c}`]; }
  r.file.shift(); r.phase = 'pose';
};
const avance = G => {
  const r = G.r;
  if (!r.file.length) { r.choix = {}; r.info = r.gain = null; r.phase = r.mains[0].length ? 'choix' : 'fin'; return; }
  const { j, c } = r.file[0], i = ouVa(r.rangs, c);
  if (i < 0) { r.phase = 'rangee'; r.info = [j, `a joué le ${c}, trop petit`, `avez joué le ${c}, trop petit`]; r.gain = null; } else pose(G, j, c, i);
};
const applique = (G, j, a) => {
  const r = G.r;
  if (r.phase === 'choix' && a[0] === 'j' && r.choix[j] === undefined && r.mains[j].includes(a[1])) {
    r.choix[j] = a[1];
    if (Object.keys(r.choix).length === G.n) { // Tout le monde a choisi : on révèle, de la plus petite à la plus grande.
      r.file = serie(G.n).map(k => ({ j: k, c: r.choix[k] })).sort((x, y) => x.c - y.c);
      r.mains = r.mains.map((m, k) => m.filter(c => c !== r.choix[k])); r.vues.push(...r.file.map(x => x.c)); r.phase = 'pose'; r.neuf = true;
    }
    return true;
  }
  if (r.phase === 'rangee' && a[0] === 'r' && j === r.file[0].j && r.rangs[a[1]]) { pose(G, j, r.file[0].c, a[1]); return true; }
  return false;
};

// Imagine les cartes adverses parmi celles qu'il n'a jamais vues, puis compte ce que chaque carte coûterait.
const robot = (G, j, niv) => {
  const r = G.r, m = r.mains[j];
  if (r.phase === 'rangee') return ['r', niv ? moinsCher(r.rangs) : hasard(3) ? moinsCher(r.rangs) : hasard(4)];
  if (niv === 0 && Math.random() < .5) return ['j', m[hasard(m.length)]];
  const inconnues = serie(104).map(i => i + 1).filter(c => !r.vues.includes(c) && !m.includes(c)), N = [6, 25, 140][niv], cout = m.map(() => 0);
  for (let e = 0; e < N; e++) {
    const adv = melange(inconnues).slice(0, (G.n - 1) * (niv === 2 ? 2 : 1));
    m.forEach((c, x) => {
      const R = r.rangs.map(l => [...l]);
      const tour = l => { for (const k of l.sort((a, b) => a - b)) { let i = ouVa(R, k), p = 0; if (i < 0) { i = moinsCher(R); p = poids(R[i]); R[i] = [k]; } else if (R[i].length === 5) { p = poids(R[i]); R[i] = [k]; } else R[i].push(k); if (m.includes(k)) cout[x] += p; } };
      tour([...adv.slice(0, G.n - 1), c]);
      if (niv === 2 && m.length > 1) { const reste = m.filter(y => y !== c); tour([...adv.slice(G.n - 1), reste[hasard(reste.length)]]); }
    });
  }
  return ['j', m[cout.indexOf(Math.min(...cout))]];
};

// ---------- Dessin ----------
const G1 = '<path d="M10 1Q18 11 18 17A8 8 0 0 1 2 17Q2 11 10 1Z"/>';
const goutte = () => `<svg class="gt" viewBox="0 0 20 26" aria-hidden="true">${G1}</svg>`;
const carte = (c, k = '', attr = '') => { const g = gouttes(c), t = attr.includes('data-a') ? 'button' : 'div'; return `<${t} class="carte go${g} gc ${k}" data-k="g${c}" ${t === 'div' ? 'role="img"' : ''} ${attr} aria-label="${c}, ${g} goutte${g > 1 ? 's' : ''}"><b>${c}</b><span>${serie(g).map(goutte).join('')}</span></${t}>`; };
const vue = X => {
  const { G, r, moi, U, monTour, cache } = X, fin = r.phase === 'fin';
  const rev = r.phase === 'pose' || r.phase === 'rangee', att = X.attend;
  const joueur = j => { const f = r.file.find(x => x.j === j), pret = r.choix[j] !== undefined;
    return `<div class="${rev && r.file[0]?.j === j ? 'actif' : ''}" data-anc="j${j}">${X.tete(j, r.gain?.j === j ? 40 : 0)}<span class="nom">${X.nom(j)}</span><span class="pt">${goutte()}${r.pts[j]}</span>${rev && f ? carte(f.c, 'pt2') : `<div class="carte pt2 ${pret && !rev ? 'dosg' : 'vide'}"></div>`}${r.gain?.j === j ? `<span class="gain gros">+${r.gain.p}</span>` : ''}</div>`; };
  const choisit = monTour && r.phase === 'rangee';
  const table = `<div class="adv gout">${[moi, ...X.autres].map(joueur).join('')}</div><div class="rangees">${r.rangs.map((l, i) => { const t = choisit ? 'button' : 'div'; return `<${t} class="rangee ${choisit ? 'visee' : ''}" ${choisit ? act(['r', i]) : ''} aria-label="Rangée ${i + 1}, ${poids(l)} gouttes">${serie(5).map(k => l[k] ? carte(l[k], l[k] === r.der ? 'der' : '') : `<div class="carte vide"></div>`).join('')}<span class="vase ${l.length === 5 ? 'plein' : ''}">${goutte()}${poids(l)}</span></${t}>`; }).join('')}</div>`;
  const main = fin ? '' : X.rangs(r.mains[moi].map(c => cache ? '<div class="carte dosg"></div>' : carte(c, r.choix[moi] === c ? 'choisie' : '', `${act(['j', c])} ${monTour && r.phase === 'choix' ? '' : 'disabled'}`)), 1);
  let etat = X.dit(r.info);
  if (monTour) etat = r.phase === 'choix' ? 'Choisissez une carte, tout le monde joue en même temps' : `Votre ${r.file[0].c} est trop petit : choisissez la rangée à ramasser`;
  else if (!etat && rev) etat = 'On révèle, de la plus petite à la plus grande';
  else if (r.phase === 'choix') etat = 'Les autres choisissent';
  else if (fin) etat = 'Toutes les cartes sont jouées';
  return { table, main, etat };
};

JEUX.goutte = {
  id: 'goutte', nom: 'La Goutte d’Eau', esprit: '6 qui prend', accroche: 'Quatre rangées qui se remplissent. Celui qui pose la sixième carte fait déborder le vase et ramasse tout.',
  min: 2, max: 8, n0: 4, sens: -1, strict: true, secret: true, unite: 'goutte', f0: 2, fins: [{ t: 'm', n: 1 }, { t: 's', n: 33 }, { t: 's', n: 66 }],
  debut, applique, robot, vue, gouttes, poids, ouVa,
  masque: (r, j) => { r.mains = r.mains.map((m, k) => k === j ? m : m.map(() => 0)); if (r.phase === 'choix') for (const k in r.choix) if (+k !== j) r.choix[k] = 0; delete r.vues; },
  attend: G => G.r.phase === 'choix' ? serie(G.n).filter(j => G.r.choix[j] === undefined) : G.r.phase === 'rangee' ? [G.r.file[0].j] : [],
  auto: G => G.r.phase === 'pose' ? { ms: G.r.neuf ? 1500 : 1000, f: () => { G.r.neuf = false; avance(G); } } : null,
  regles: `<p>Le but : ramasser le moins de gouttes. La partie s’arrête quand quelqu’un dépasse 66 dans la règle d’origine.</p><ul>
<li><b>Chacun choisit</b> une de ses 10 cartes en secret, puis on les révèle ensemble. La plus petite se place en premier.</li>
<li><b>Où va la carte ?</b> Au bout de la rangée dont la dernière carte est plus petite qu’elle, et la plus proche.</li>
<li><b>La goutte de trop.</b> Une rangée contient 5 cartes. Celui qui pose la sixième ramasse les 5 autres, et sa carte commence une nouvelle rangée.</li>
<li><b>Trop petite.</b> Si votre carte est plus petite que toutes les fins de rangée, ramassez la rangée de votre choix et posez votre carte à la place.</li>
<li><b>Les gouttes.</b> 1 par carte en général, 2 pour les nombres finissant par 5, 3 pour les dizaines, 5 pour les doublets comme 22 ou 33, et 7 pour le 55.</li></ul>`
};
}
