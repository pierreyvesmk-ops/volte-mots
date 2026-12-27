// Ce que les outils partagent : réglages enregistrés, sons, écran allumé, petits composants.
const $ = id => document.getElementById(id);
const nb = x => String(x).replace('.', ',');
const OUTILS = []; // chaque outil s'y ajoute : { id, nom, couleur, icone, html, monte() }

const Etat = (() => {
  const CLE = 'aide-kine-1'; let e = {};
  try { e = JSON.parse(localStorage.getItem(CLE)) || {}; } catch {}
  return { lit: (k, defaut) => ({ ...defaut, ...e[k] }), ecrit: (k, v) => { e[k] = v; try { localStorage.setItem(CLE, JSON.stringify(e)); } catch {} } };
})();

const Sons = (() => {
  const r = Etat.lit('son', { son: true, silence: true }); let A;
  const session = () => { try { if (navigator.audioSession) navigator.audioSession.type = r.silence ? 'playback' : 'ambient'; } catch {} };
  // À appeler depuis un geste : l'iPhone refuse le son autrement.
  const reveille = () => { session(); try { A ||= new (window.AudioContext || window.webkitAudioContext)(); if (A.state !== 'running') A.resume().catch(() => {}); } catch {} return A; };
  const bip = (f, d, quand, v = .5, type = 'square') => {
    if (!A || !r.son) return; const t = Math.max(quand ?? A.currentTime, A.currentTime), o = A.createOscillator(), g = A.createGain();
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .002); g.gain.setValueAtTime(v, t + d * .6); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(A.destination); o.start(t); o.stop(t + d + .01);
  };
  let tenu; const coupe = () => { if (!tenu) return; const [o, g] = tenu; tenu = null; try { const t = A.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .01); o.stop(t + .06); } catch {} };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && A && A.state !== 'running') A.resume().catch(() => {}); });
  return {
    r, reveille, regle: () => { Etat.ecrit('son', r); session(); }, heure: () => A ? A.currentTime : 0,
    clic: (quand, fort) => bip(fort ? 1760 : 1100, .045, quand, .5),
    decompte: () => bip(880, .12, undefined, .35), travail: () => bip(1568, .55, undefined, .45), repos: () => bip(523, .55, undefined, .5),
    // Guide du tempo : la hauteur du son suit la charge. Il descend à l'excentrique, monte au concentrique, tient sur les pauses.
    guide: (type, fait, d, explosif) => {
      coupe(); if (!A || !r.son) return; const HAUT = 720, BAS = 300, reste = (explosif ? Math.min(d, .4) : d) - fait; if (reste < .06) return;
      const [de, a] = { exc: [HAUT, BAS], bas: [BAS, BAS], conc: [BAS, HAUT], haut: [HAUT, HAUT] }[type], t = A.currentTime, f = t + reste - .05, o = A.createOscillator(), g = A.createGain(), v = de === a ? .16 : .42;
      o.type = 'triangle'; o.frequency.value = de * (a / de) ** (fait / (fait + reste)); o.frequency.setValueAtTime(o.frequency.value, t); o.frequency.exponentialRampToValueAtTime(a, f);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .025); g.gain.setValueAtTime(v, Math.max(t + .025, f - .04)); g.gain.linearRampToValueAtTime(0, f);
      o.connect(g).connect(A.destination); o.start(t); o.stop(f + .02); tenu = [o, g];
    },
    coupe: () => coupe(), seconde: () => bip(1500, .03, undefined, .16, 'sine'),
    fin: () => { if (A) [784, 988, 1175, 1568].forEach((f, i) => bip(f, i === 3 ? .7 : .18, A.currentTime + i * .2, .4)); }
  };
})();

// Voix française du téléphone. L'iPhone ne l'autorise qu'après un premier appel depuis un geste : c'est le rôle de reveille().
const Voix = (() => {
  const S = window.speechSynthesis, fr = () => S.getVoices().find(v => /^fr([-_]FR)?$/i.test(v.lang)) || S.getVoices().find(v => /^fr/i.test(v.lang));
  const parle = (texte, volume = 1) => { if (!S || !Sons.r.son) return; try { if (S.speaking || S.pending) S.cancel(); const u = new SpeechSynthesisUtterance(texte), v = fr(); u.lang = 'fr-FR'; if (v) u.voice = v; u.rate = 1.15; u.volume = volume; S.speak(u); } catch {} };
  return { existe: () => { try { return !!S && (!S.getVoices().length || !!fr()); } catch { return false; } }, reveille: () => parle(' ', 0), parle, coupe: () => { try { S?.cancel(); } catch {} } };
})();

// Garde l'écran allumé tant qu'un outil tourne.
const Ecran = (() => {
  const actifs = new Set(); let v = null, attente = false;
  const maj = async () => {
    document.querySelectorAll('nav button').forEach(b => b.classList.toggle('actif', actifs.has(b.dataset.o)));
    if (!actifs.size) { v?.release().catch(() => {}); v = null; return; }
    if (v || attente || document.hidden || !navigator.wakeLock) return;
    attente = true; try { v = await navigator.wakeLock.request('screen'); v.addEventListener('release', () => { v = null; }); } catch {} attente = false;
    if (!actifs.size) maj();
  };
  document.addEventListener('visibilitychange', maj);
  return { actif: (id, oui) => { oui ? actifs.add(id) : actifs.delete(id); maj(); } };
})();

// Bouton qui répète tant qu'on le garde appuyé.
const repete = (b, f) => {
  let t; const stop = () => clearTimeout(t);
  b.addEventListener('pointerdown', () => { stop(); let d = 400; const suite = () => { f(); d = Math.max(50, d * .75); t = setTimeout(suite, d); b.dataset.tenu = 1; }; delete b.dataset.tenu; t = setTimeout(suite, 450); });
  for (const e of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(e, stop);
  b.addEventListener('click', () => { if (b.dataset.tenu) delete b.dataset.tenu; else f(); });
  b.addEventListener('contextmenu', e => e.preventDefault());
};
const pas = (id, nom, min, max, saut, champ) => `<div class="ligne" id="l-${id}"><span id="n-${id}">${nom}</span><span class="pas" data-min="${min}" data-max="${max}" data-saut="${saut}"><button id="${id}-moins" aria-label="${nom} : moins">−</button>${champ ? `<input id="${id}" inputmode="decimal" autocomplete="off" aria-labelledby="n-${id}">` : `<output id="${id}" aria-labelledby="n-${id}"></output>`}<button id="${id}-plus" aria-label="${nom} : plus">+</button></span></div>`;
const brancher = (id, lit, ecrit) => { const p = $(id).parentNode.dataset, b = x => Math.min(+p.max, Math.max(+p.min, x)), s = +p.saut;
  repete($(id + '-moins'), () => ecrit(b(Math.ceil(lit() / s - 1 - 1e-9) * s))); repete($(id + '-plus'), () => ecrit(b(Math.floor(lit() / s + 1 + 1e-9) * s))); };
const tete = nom => `<div class="tete"><h1>${nom}</h1><button class="son" aria-label="Son et partage"><svg class="ico" width="26" height="26" viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18.200 6.500a8 8 0 0 1 0 11"/></svg></button></div>`;
