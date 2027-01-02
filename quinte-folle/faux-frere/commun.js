// Outils communs aux jeux d'ambiance : sauvegarde, tirage sans répétition, écrans et fiches.
const $ = i => document.getElementById(i);
const hasard = n => Math.random() * n | 0;
const melange = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = hasard(i--); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const serie = n => Array.from({ length: n }, (_, i) => i);
const somme = l => l.reduce((a, b) => a + b, 0);
const s = n => n > 1 ? 's' : '';
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const propre = t => String(t ?? '').replace(/[^\p{L}\p{N} '’.-]/gu, '').replace(/'/g, '’').trim().slice(0, 14);
// Tire n éléments en gardant pour la fin ceux qui sont déjà sortis. « vus » est la liste enregistrée, complétée sur place.
const tire = (tout, n, vus) => {
  const cle = x => String(x), neufs = melange(tout.filter(x => !vus.includes(cle(x))));
  if (neufs.length < n) { const ici = tout.map(cle); for (let i = vus.length; i--;) if (ici.includes(vus[i])) vus.splice(i, 1); neufs.push(...melange(tout.filter(x => !neufs.includes(x)))); }
  const l = neufs.slice(0, n); vus.push(...l.map(cle)); return l;
};
const lisS = (cle, base) => { try { return { ...base, ...JSON.parse(localStorage.getItem(cle) || '{}') }; } catch { return base; } };
const ecrisS = (cle, S) => { try { localStorage.setItem(cle, JSON.stringify(S)); } catch {} };

// Un écran a deux parties : une au-dessus de l'autre en portrait, côte à côte quand le téléphone est couché.
const fine = h => h.replace(/(<h2[^]*?<\/h2>)| ([?!:»])/g, (m, t, c) => t || '\u00a0' + c).replace(/« /g, '«\u00a0'); // Pas de « ? » seul en début de ligne.
const ecran = (nom, haut, bas) => { if (document.body.dataset.e !== nom) scrollTo(0, 0); document.body.dataset.e = nom; $('app').innerHTML = fine(`<section class="haut">${haut}</section><section class="bas"><div class="in">${bas}</div></section>`); };
const bouton = (a, texte, cls = 'vert', v = '', plus = '') => `<button class="${cls}" data-a="${a}" data-v="${v}" id="${a}${v !== '' ? '-' + v : ''}" ${plus}>${texte}</button>`;
const seg = (cle, titre, vals, noms, v) => `<div class="seg" role="group" aria-label="${titre}"><span>${titre}</span><div>${vals.map((x, i) => `<button id="${cle}-${x}" data-a="regle" data-v="${cle}:${x}" aria-pressed="${v === x}">${noms[i]}</button>`).join('')}</div></div>`;
const pas = (cle, titre, v, min, max) => `<div class="seg" role="group" aria-label="${titre}"><span>${titre}</span><div class="pas"><button id="${cle}-moins" data-a="regle" data-v="${cle}:${v - 1}" aria-label="${titre} : un de moins" ${v <= min ? 'disabled' : ''}>−</button><b role="status">${v}</b><button id="${cle}-plus" data-a="regle" data-v="${cle}:${v + 1}" aria-label="${titre} : un de plus" ${v >= max ? 'disabled' : ''}>+</button></div></div>`;
const themes = (P, choix) => `<div class="themes" role="group" aria-label="Thèmes">${Object.entries(P).map(([k, p]) => `<button id="theme-${k}" data-a="theme" data-v="${k}" aria-pressed="${choix.includes(k)}">${p.nom}</button>`).join('')}</div>`;
const fiche = h => { const d = $('fiche'), y = d.open ? d.scrollTop : 0; $('corps').innerHTML = fine(h); if (!d.open) d.showModal(); d.scrollTop = y; };
const ferme = () => $('fiche').close();
const classement = (noms, T, detail, tete) => { const o = serie(noms.length).sort((a, b) => T[b] - T[a] || a - b), m = Math.max(...T, 1); return `<ol class="scores">${o.map(j => `<li>${tete(j)}<div><span class="qui">${esc(noms[j])}</span> <span class="sm">${detail(j)}</span><span class="barre" style="width:${T[j] / m * 100}%"></span></div><strong>${T[j]}</strong></li>`).join('')}</ol>`; };
const fete = () => `<div class="fete" aria-hidden="true">${serie(24).map(i => `<i style="left:${(i * 37) % 100}%;--c:${['#ffe14d', '#ff7fb0', '#2fd0c0', '#a68bff', '#fffaf0'][i % 5]};--d:${(i * 7 % 13) / 10}s;--v:${2.2 + (i % 5) * .35}s"></i>`).join('')}</div>`;
const gagnants = T => serie(T.length).filter(j => T[j] === Math.max(...T));
const liste = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' et ' + l.at(-1) : l[0];

// Les boutons portent data-a (action) et data-v (valeur). Deux touches trop rapprochées ne comptent qu'une fois :
// sans cela, toucher deux fois « Cacher » montrerait le mot du joueur suivant.
const ACTIONS = {}; let dernier = 0;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  const t = Date.now(), dans = !!b.closest('dialog'); if (!dans && t - dernier < 320) return; if (!dans) dernier = t;
  const id = b.id; ACTIONS[b.dataset.a]?.(b.dataset.v, b); if (dans && $('fiche').open) $(id)?.focus({ preventScroll: true });
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.target.blur(); });
let veille = null;
const eveille = () => navigator.wakeLock?.request('screen').then(x => { veille = x; }, () => {});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && veille) eveille(); });
if ('serviceWorker' in navigator && location.hostname.endsWith('.github.io')) navigator.serviceWorker.register('../sw.js', { updateViaCache: 'none' }).catch(() => {});
