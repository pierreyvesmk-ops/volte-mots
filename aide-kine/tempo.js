{
  const s = Etat.lit('tempo', { t: [3, 1, 1, 0], reps: 8, series: 3, repos: 90, prep: 5, debut: 'exc', guide: 'voix', miens: [] });
  const NOMS = { prep: 'Préparez-vous', exc: 'Excentrique', bas: 'Pause basse', conc: 'Concentrique', haut: 'Pause haute', pause: 'Repos', fin: 'Terminé' };
  const DIT = { exc: 'Descends', bas: 'Tiens', conc: 'Monte', haut: 'Tiens', pause: 'Repos' }, GUIDES = [['voix', 'Voix'], ['bips', 'Bips'], ['muet', 'Muet']];
  if (!GUIDES.some(([g]) => g === s.guide)) s.guide = 'voix';
  const COL = ['Excen- trique', 'Pause basse', 'Concen- trique', 'Pause haute'], AIDE = ['Excentrique', 'Pause basse', 'Concentrique', 'Pause haute'];
  const PRE = [[3, 1, 1, 0], [3, 0, 3, 0], [4, 1, 2, 0], [3, 1, 0, 0]], ecris = t => t.map((v, i) => i === 2 && !v ? 'X' : v).join('-');
  const { planTempo, tension, duree, situe, mmss } = Calculs;
  let l = [], ecoule = 0, t0 = 0, pause = false, boucle, cle = '', dernier = 0, trajet = 1, actif = false;
  const reglage = () => {
    s.t.forEach((v, i) => { $('p-t' + i).value = i === 2 && !v ? 'X' : v; });
    $('p-reps').textContent = s.reps; $('p-series').textContent = s.series; $('p-repos').textContent = mmss(s.repos); $('p-prep').textContent = mmss(s.prep); $('l-p-repos').hidden = s.series < 2;
    $('p-note').textContent = `${mmss(tension(s))} sous tension par série` + (s.t[2] ? '' : '. X : explosif, compté 1 s');
    $('p-pre').innerHTML = PRE.map((t, i) => `<button data-i="${i}" id="p-pre${i}" aria-pressed="${ecris(t) === ecris(s.t)}">${ecris(t)}</button>`).join('');
    for (const d of ['exc', 'conc']) $('p-d-' + d).setAttribute('aria-pressed', s.debut === d);
    const cle = ecris(s.t), mien = s.miens.some(t => ecris(t) === cle), connu = mien || PRE.some(t => ecris(t) === cle);
    $('p-miens').innerHTML = s.miens.map((t, i) => `<button data-i="${i}" id="p-mien${i}" aria-pressed="${ecris(t) === cle}">${ecris(t)}</button>`).join('') + (mien ? '<button id="p-retire">Retirer</button>' : connu || s.miens.length >= 8 ? '' : `<button id="p-garde">Garder ${cle}</button>`);
    $('p-miens').hidden = !$('p-miens').children.length;
    $('p-sansvoix').hidden = s.guide !== 'voix' || Voix.existe();
    for (const [g] of GUIDES) $('p-g-' + g).setAttribute('aria-pressed', s.guide === g);
    Etat.ecrit('tempo', s);
  };
  // Un mot ou un chiffre par seconde : le nom de la phase, puis les secondes restantes (« Descends, 2, 1 »).
  const signal = (p, n, nouvelle) => {
    if (s.guide === 'muet') return; const mvt = !!p.r, voix = s.guide === 'voix';
    if (p.type === 'fin') return voix ? Voix.parle('Terminé') : Sons.fin();
    if (mvt || nouvelle && p.type === 'pause' || n <= 3) voix ? Voix.parle(nouvelle && DIT[p.type] || String(n)) : Sons.doux(nouvelle);
  };
  const depuis = () => pause ? ecoule : ecoule + (Date.now() - t0) / 1000;
  const tic = () => {
    const e = depuis(), { i, reste } = situe(l, e), fini = i >= l.length, p = fini ? { type: 'fin' } : l[i], fait = fini ? 0 : p.d - reste;
    const mvt = !!p.r, n = Math.ceil(reste - 1e-6), k = i + ':' + n;
    if (k !== cle) {
      const nouvelle = cle.split(':')[0] !== String(i), muet = dernier && Date.now() - dernier > 1500; cle = k;
      if (!muet) signal(p, n, nouvelle);
      $('p-course').dataset.k = p.type; mesure(); $('q-phase').textContent = NOMS[p.type]; $('q-n').textContent = fini ? 'OK' : p.x ? 'X' : n >= 60 ? mmss(n) : n; $('q-n').classList.toggle('long', n >= 60);
      $('q-info').textContent = fini ? `${s.series} × ${s.reps} en ${ecris(s.t)}` : mvt ? `Répétition ${p.r} / ${s.reps}` : p.type === 'pause' ? `Ensuite : série ${p.s + 1} / ${s.series}` : `${s.series} × ${s.reps}`;
      $('q-serie').textContent = fini ? '' : `Série ${p.type === 'pause' ? p.s + 1 : p.s || 1} / ${s.series}`; $('q-tempo').textContent = fini ? '' : ecris(s.t); $('q-pause').textContent = fini ? 'Recommencer' : pause ? 'Reprendre' : 'Pause';
      if (fini) arrete();
    }
    dernier = Date.now();
    const y = p.type === 'exc' ? fait / p.d : p.type === 'conc' ? 1 - (p.x ? Math.min(1, fait * 2.5) : fait / p.d) : p.type === 'bas' ? 1 : 0;
    $('q-charge').style.transform = `translateY(${y * trajet}px)`;
  };
  const image = () => { if (!actif) return; tic(); requestAnimationFrame(image); };
  const arrete = () => { actif = false; clearInterval(boucle); Ecran.actif('tempo', false); };
  const demarre = () => { actif = true; Ecran.actif('tempo', true); clearInterval(boucle); boucle = setInterval(tic, 40); requestAnimationFrame(image); };
  const mesure = () => { trajet = Math.max(1, $('q-rail').clientHeight - 84); };
  const lance = () => { OUTILS.find(x => x.id === 'metronome').arrete(); // deux rythmes à la fois : incompréhensible
    Sons.reveille(); if (s.guide === 'voix') Voix.reveille(); l = planTempo(s); pause = false; ecoule = 0; t0 = Date.now(); cle = ''; dernier = 0; $('p-reglage').hidden = true; $('p-course').hidden = false; mesure(); demarre(); tic(); };
  addEventListener('resize', mesure);
  OUTILS.push({
    id: 'tempo', nom: 'Tempo', couleur: 'var(--vert)', icone: '<path d="M7 4v15M3.500 15.500L7 19l3.500-3.500M17 20V5M13.500 8.500L17 5l3.500 3.500"/>',
    html: `<div id="p-reglage"><div class="champ">${tete('Tempo')}<div id="p-temps">${COL.map((c, i) => `<div><span aria-hidden="true">${c.replace('- ', '&shy;')}</span><button id="p-t${i}-plus" aria-label="${AIDE[i]} : plus">+</button><input id="p-t${i}" inputmode="numeric" autocomplete="off" enterkeyhint="done" aria-label="${AIDE[i]}, en secondes"><button id="p-t${i}-moins" aria-label="${AIDE[i]} : moins">−</button></div>`).join('')}</div><p id="p-note"></p></div>
      <div class="bas"><small>Touchez un chiffre pour écrire votre tempo.</small><div class="choix" id="p-pre"></div><div class="choix" id="p-miens"></div><div class="ligne"><span>Départ</span><div class="choix" style="flex:0 1 250px"><button id="p-d-exc">Excentrique</button><button id="p-d-conc">Concentrique</button></div></div>
      <div class="ligne"><span>Guide</span><div class="choix" style="flex:0 1 250px">${GUIDES.map(([g, n]) => `<button id="p-g-${g}">${n}</button>`).join('')}</div></div>
      <p class="alerte" id="p-sansvoix" hidden>Pas de voix française sur cet appareil : le tempo sera silencieux. Choisissez « Bips » si vous voulez un signal.</p>
      ${pas('p-reps', 'Répétitions', 1, 50, 1)}${pas('p-series', 'Séries', 1, 10, 1)}${pas('p-repos', 'Repos entre séries', 0, 600, 15)}${pas('p-prep', 'Préparation', 0, 60, 5)}
      <button class="go" id="p-go">Démarrer</button></div></div>
      <div id="p-course" class="champ" hidden><div><div class="tete"><p id="q-phase"></p></div><p id="q-info"></p></div><div id="q-scene"><div id="q-n" role="timer"></div><div id="q-rail" aria-hidden="true"><i id="q-charge"></i></div></div>
      <div id="q-ligne"><span id="q-serie"></span><span id="q-tempo"></span></div><div class="deux" id="q-boutons"><button id="q-stop">Quitter</button><button id="q-pause"></button></div></div>`,
    monte() {
      const champs = s.t.map((_, i) => $('p-t' + i));
      champs.forEach((c, i) => {
        c.onfocus = () => c.select(); c.onclick = () => c.select(); c.onblur = () => { c.value = i === 2 && !s.t[i] ? 'X' : s.t[i]; }; // sans redessiner les boutons : le toucher en cours serait perdu
        c.onkeydown = e => { if (e.key === 'Enter') c.blur(); };
        // Un chiffre par case, puis on passe à la suivante ; un tempo collé (« 3-1-X-0 ») remplit les suivantes. Au-delà de 9 s : bouton +.
        c.oninput = () => { const v = c.value.toUpperCase().match(/\d|X/g) || []; if (!v.length) return; v.slice(0, 4 - i).forEach((x, j) => { s.t[i + j] = x === 'X' ? (i + j === 2 ? 0 : s.t[i + j]) : +x; });
          reglage(); const n = champs[i + Math.min(v.length, 4 - i)]; n ? (n.focus(), n.select()) : c.blur(); };
      });
      s.t.forEach((_, i) => { const f = d => () => { s.t[i] = Math.min(30, Math.max(0, s.t[i] + d)); reglage(); }; repete($(`p-t${i}-plus`), f(1)); repete($(`p-t${i}-moins`), f(-1)); });
      for (const k of ['reps', 'series', 'repos', 'prep']) brancher('p-' + k, () => s[k], v => { s[k] = v; reglage(); });
      $('p-pre').onclick = e => { const b = e.target.closest('button'); if (b) { s.t = [...PRE[b.dataset.i]]; reglage(); } };
      $('p-miens').onclick = e => { const b = e.target.closest('button'); if (!b) return; const cle = ecris(s.t);
        if (b.id === 'p-garde') s.miens.push([...s.t]); else if (b.id === 'p-retire') s.miens = s.miens.filter(t => ecris(t) !== cle); else s.t = [...s.miens[b.dataset.i]]; reglage(); };
      for (const d of ['exc', 'conc']) $('p-d-' + d).onclick = () => { s.debut = d; reglage(); };
      for (const [g] of GUIDES) $('p-g-' + g).onclick = () => { s.guide = g; reglage(); };
      $('p-go').onclick = lance; $('q-stop').onclick = () => { arrete(); Voix.coupe(); $('p-course').hidden = true; $('p-reglage').hidden = false; };
      $('q-pause').onclick = () => { if (situe(l, depuis()).i >= l.length) return lance(); Sons.reveille();
        if (pause) { t0 = Date.now(); pause = false; dernier = 0; const e = depuis(), p = l[situe(l, e).i]; if (p.r) signal(p, 0, true); demarre(); } else { ecoule = depuis(); pause = true; arrete(); Voix.coupe(); } $('q-pause').textContent = pause ? 'Reprendre' : 'Pause'; };
      reglage(); window.speechSynthesis?.addEventListener?.('voiceschanged', reglage);
    }
  });
}
