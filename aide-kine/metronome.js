{
  const s = Etat.lit('metronome', { bpm: 170, accent: 0 }), MIN = 20, MAX = 240;
  const REPERES = [[60, '1 par s'], [96, 'step test'], [160, 'course'], [170, 'course'], [180, 'course']];
  let marche = false, der = 0, n = -1, vus = [], temps = -1, minuteur, coups = [], debutBat = 0;
  const angle = a => $('m-bras').setAttribute('transform', `rotate(${a} 200 400)`);
  const affiche = () => {
    $('m-bpm').textContent = s.bpm; $('m-curseur').value = s.bpm;
    // Comme sur un vrai métronome : masse haute = lent, masse basse = rapide.
    $('m-masse').setAttribute('transform', `translate(0 ${(s.bpm - MIN) / (MAX - MIN) * 150})`);
    $('m-reperes').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === s.bpm));
    $('m-accents').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === s.accent));
    const nT = s.accent || 1; if ($('m-temps').children.length !== nT) $('m-temps').innerHTML = '<i></i>'.repeat(nT);
    $('m-go').textContent = marche ? 'Arrêter' : 'Démarrer';
  };
  const regle = v => { s.bpm = Math.min(MAX, Math.max(MIN, Math.round(v))); Etat.ecrit('metronome', s); affiche(); };
  // Les clics sont programmés un peu en avance sur l'horloge audio : le tempo ne dérive pas.
  const programme = () => {
    const t = Sons.heure(), p = 60 / s.bpm;
    if (der + p < t - .1) der = t + .03 - p;
    while (der + p < t + .12) { der += p; n++; const fort = s.accent > 0 && n % s.accent === 0; Sons.clic(der, fort); vus.push([der, n]); }
  };
  const dessine = () => {
    if (!marche) return; const t = Sons.heure();
    while (vus.length && vus[0][0] <= t) { const [q, k] = vus.shift(); debutBat = q; temps = k; $('m-temps').querySelectorAll('i').forEach((e, i) => e.classList.toggle('on', i === k % (s.accent || 1))); }
    if (temps >= 0) { const x = Math.min(1, (t - debutBat) * s.bpm / 60); angle((temps % 2 ? -1 : 1) * 27 * Math.cos(Math.PI * x)); if (!s.accent && x > .35) $('m-temps').firstChild.classList.remove('on'); }
    requestAnimationFrame(dessine);
  };
  const bascule = () => {
    marche = !marche; Ecran.actif('metronome', marche); clearInterval(minuteur);
    if (marche) { Sons.reveille(); n = -1; temps = -1; vus = []; der = Sons.heure() + .08 - 60 / s.bpm; minuteur = setInterval(programme, 25); programme(); requestAnimationFrame(dessine); }
    else { angle(0); $('m-temps').querySelectorAll('i').forEach(e => e.classList.remove('on')); }
    affiche();
  };
  OUTILS.push({
    id: 'metronome', nom: 'Métronome', couleur: 'var(--bleu)', icone: '<path d="M8 3h8l4 18H4zM12 17l5-11M5.500 15h13"/>',
    html: `<div class="champ">${tete('Métronome')}
      <svg id="m-pendule" viewBox="0 0 400 400" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path d="M140 20h120l80 400H60z" fill="#004a9e"/><path d="M140 20h22L92 420H60z" fill="#1f73cf"/><path d="M200 330V60" stroke="#1f73cf" stroke-width="3" stroke-dasharray="3 14"/>
      <g id="m-bras"><path d="M200 400V40" stroke="#fff" stroke-width="7" stroke-linecap="round"/><g id="m-masse"><path d="M170 80h60l-10 52h-40z" fill="#ffc72c"/><path d="M212 80h18l-10 52h-14z" fill="#d99b00"/></g></g><path d="M52 372h296l12 48H40z" fill="#003a7d"/></svg>
      <p id="m-valeur" class="gros"><span id="m-bpm"></span><small>bpm</small></p><div id="m-temps" aria-hidden="true"></div></div>
      <div class="bas"><div class="ligne"><button id="m-moins" aria-label="Ralentir de 1">−1</button><input type="range" id="m-curseur" min="${MIN}" max="${MAX}" aria-label="Tempo"><button id="m-plus" aria-label="Accélérer de 1">+1</button></div>
      <div class="choix" id="m-reperes">${REPERES.map(([v, l]) => `<button data-v="${v}" id="m-r${v}">${v}<small>${l}</small></button>`).join('')}</div>
      <div class="choix"><button id="m-tap" aria-label="Taper le tempo">Taper</button><button id="m-p5" aria-label="Augmenter la cadence de 5 %">+5 %</button><button id="m-p10" aria-label="Augmenter la cadence de 10 %">+10 %</button></div>
      <div class="ligne"><span>Accent</span><div class="choix" id="m-accents" style="flex:0 1 250px">${[0, 2, 3, 4].map(v => `<button data-v="${v}" id="m-a${v}" ${v ? `aria-label="Tous les ${v} temps"` : ''}>${v || 'Non'}</button>`).join('')}</div></div>
      <button class="go" id="m-go"></button></div>`,
    arrete: () => { if (marche) bascule(); },
    monte() {
      $('m-curseur').oninput = e => regle(+e.target.value); repete($('m-moins'), () => regle(s.bpm - 1)); repete($('m-plus'), () => regle(s.bpm + 1));
      $('m-reperes').onclick = e => { const b = e.target.closest('button'); if (b) regle(+b.dataset.v); };
      $('m-accents').onclick = e => { const b = e.target.closest('button'); if (b) { s.accent = +b.dataset.v; n = -1; regle(s.bpm); } };
      $('m-p5').onclick = () => regle(s.bpm * 1.05); $('m-p10').onclick = () => regle(s.bpm * 1.1);
      $('m-tap').addEventListener('pointerdown', () => { const t = performance.now(); if (coups.length && t - coups.at(-1) > 2500) coups = []; coups = [...coups, t].slice(-8); const v = Calculs.tape(coups); if (v) regle(v); });
      $('m-go').onclick = bascule; affiche();
    }
  });
}
