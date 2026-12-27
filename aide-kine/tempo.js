{
  const s = Etat.lit('tempo', { t: [3, 1, 1, 0], reps: 8, series: 3, repos: 90, prep: 5, debut: 'exc', guide: 'deux' });
  const NOMS = { prep: 'Préparez-vous', exc: 'Excentrique', bas: 'Pause basse', conc: 'Concentrique', haut: 'Pause haute', pause: 'Repos', fin: 'Terminé' };
  const DIT = { exc: 'Descends', bas: 'Tiens', conc: 'Monte', haut: 'Tiens' }, GUIDES = [['deux', 'Son + voix'], ['son', 'Son'], ['voix', 'Voix']];
  const COL = ['Excen- trique', 'Pause basse', 'Concen- trique', 'Pause haute'], AIDE = ['Excentrique', 'Pause basse', 'Concentrique', 'Pause haute'];
  const PRE = [[3, 1, 1, 0], [3, 0, 3, 0], [4, 1, 2, 0], [3, 1, 0, 0]], ecris = t => t.map((v, i) => i === 2 && !v ? 'X' : v).join('-');
  const { planTempo, tension, duree, situe, mmss } = Calculs;
  let l = [], ecoule = 0, t0 = 0, pause = false, boucle, cle = '', dernier = 0, trajet = 1, actif = false;
  const reglage = () => {
    s.t.forEach((v, i) => { $('p-t' + i).textContent = i === 2 && !v ? 'X' : v; });
    $('p-reps').textContent = s.reps; $('p-series').textContent = s.series; $('p-repos').textContent = mmss(s.repos); $('p-prep').textContent = mmss(s.prep); $('l-p-repos').hidden = s.series < 2;
    $('p-note').textContent = `${mmss(tension(s))} sous tension par série` + (s.t[2] ? '' : '. X : explosif, compté 1 s');
    $('p-pre').innerHTML = PRE.map((t, i) => `<button data-i="${i}" id="p-pre${i}" aria-pressed="${ecris(t) === ecris(s.t)}">${ecris(t)}</button>`).join('');
    for (const d of ['exc', 'conc']) $('p-d-' + d).setAttribute('aria-pressed', s.debut === d);
    for (const [g] of GUIDES) $('p-g-' + g).setAttribute('aria-pressed', s.guide === g);
    Etat.ecrit('tempo', s);
  };
  const voix = () => s.guide !== 'son' && Voix.existe();
  const guide = (p, fait, annonce) => { if (s.guide !== 'voix' || !voix()) Sons.guide(p.type, fait, p.d, p.x); if (annonce && voix()) Voix.parle(DIT[p.type]); };
  const depuis = () => pause ? ecoule : ecoule + (Date.now() - t0) / 1000;
  const tic = () => {
    const e = depuis(), { i, reste } = situe(l, e), fini = i >= l.length, p = fini ? { type: 'fin' } : l[i], fait = fini ? 0 : p.d - reste;
    const mvt = !!p.r, n = mvt ? Math.floor(fait + 1e-6) + 1 : Math.ceil(reste - 1e-6), k = i + ':' + n; // on compte 1, 2, 3 dans le mouvement, à rebours sinon
    if (k !== cle) {
      const nouvelle = cle.split(':')[0] !== String(i), muet = dernier && Date.now() - dernier > 1500; cle = k;
      if (!muet) { if (fini) { Sons.fin(); if (voix()) Voix.parle('Terminé'); } else if (mvt) nouvelle ? guide(p, fait, true) : Sons.seconde(); else if (nouvelle && p.type === 'pause') { Sons.repos(); if (voix()) Voix.parle('Repos'); } else if (n <= 3) Sons.decompte(); }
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
  const lance = () => { Sons.reveille(); if (voix()) Voix.reveille(); l = planTempo(s); pause = false; ecoule = 0; t0 = Date.now(); cle = ''; dernier = 0; $('p-reglage').hidden = true; $('p-course').hidden = false; mesure(); demarre(); tic(); };
  addEventListener('resize', mesure);
  OUTILS.push({
    id: 'tempo', nom: 'Tempo', couleur: 'var(--vert)', icone: '<path d="M7 4v15M3.500 15.500L7 19l3.500-3.500M17 20V5M13.500 8.500L17 5l3.500 3.500"/>',
    html: `<div id="p-reglage"><div class="champ">${tete('Tempo')}<div id="p-temps">${COL.map((c, i) => `<div><span aria-hidden="true">${c.replace('- ', '&shy;')}</span><button id="p-t${i}-plus" aria-label="${AIDE[i]} : plus">+</button><output id="p-t${i}" aria-label="${AIDE[i]}"></output><button id="p-t${i}-moins" aria-label="${AIDE[i]} : moins">−</button></div>`).join('')}</div><p id="p-note"></p></div>
      <div class="bas"><div class="choix" id="p-pre"></div><div class="ligne"><span>Départ</span><div class="choix" style="flex:0 1 250px"><button id="p-d-exc">Excentrique</button><button id="p-d-conc">Concentrique</button></div></div>
      <div class="ligne"><span>Guide</span><div class="choix" style="flex:0 1 290px">${GUIDES.map(([g, n]) => `<button id="p-g-${g}">${n}</button>`).join('')}</div></div>
      ${pas('p-reps', 'Répétitions', 1, 50, 1)}${pas('p-series', 'Séries', 1, 10, 1)}${pas('p-repos', 'Repos entre séries', 0, 600, 15)}${pas('p-prep', 'Préparation', 0, 60, 5)}
      <button class="go" id="p-go">Démarrer</button></div></div>
      <div id="p-course" class="champ" hidden><div><div class="tete"><p id="q-phase"></p></div><p id="q-info"></p></div><div id="q-scene"><div id="q-n" role="timer"></div><div id="q-rail" aria-hidden="true"><i id="q-charge"></i></div></div>
      <div id="q-ligne"><span id="q-serie"></span><span id="q-tempo"></span></div><div class="deux" id="q-boutons"><button id="q-stop">Quitter</button><button id="q-pause"></button></div></div>`,
    monte() {
      const MIN = [1, 0, 0, 0];
      s.t.forEach((_, i) => { const f = d => () => { s.t[i] = Math.min(30, Math.max(MIN[i], s.t[i] + d)); reglage(); }; repete($(`p-t${i}-plus`), f(1)); repete($(`p-t${i}-moins`), f(-1)); });
      for (const k of ['reps', 'series', 'repos', 'prep']) brancher('p-' + k, () => s[k], v => { s[k] = v; reglage(); });
      $('p-pre').onclick = e => { const b = e.target.closest('button'); if (b) { s.t = [...PRE[b.dataset.i]]; reglage(); } };
      for (const d of ['exc', 'conc']) $('p-d-' + d).onclick = () => { s.debut = d; reglage(); };
      for (const [g] of GUIDES) $('p-g-' + g).onclick = () => { s.guide = g; reglage(); };
      $('p-go').onclick = lance; $('q-stop').onclick = () => { arrete(); Sons.coupe(); Voix.coupe(); $('p-course').hidden = true; $('p-reglage').hidden = false; };
      $('q-pause').onclick = () => { if (situe(l, depuis()).i >= l.length) return lance(); Sons.reveille();
        if (pause) { t0 = Date.now(); pause = false; dernier = 0; const e = depuis(), p = l[situe(l, e).i]; if (p.r) guide(p, e - p.debut, true); demarre(); } else { ecoule = depuis(); pause = true; arrete(); Sons.coupe(); Voix.coupe(); } $('q-pause').textContent = pause ? 'Reprendre' : 'Pause'; };
      reglage();
    }
  });
}
