{
  const s = Etat.lit('timer', { mode: 'tabata' });
  s.tabata = { travail: 20, repos: 10, tours: 8, series: 1, pause: 60, prep: 10, ...s.tabata }; s.emom = { travail: 60, tours: 10, prep: 10, ...s.emom };
  const PRESETS = { tabata: [['20/10', 'Tabata', { travail: 20, repos: 10, tours: 8 }], ['15/15', '10 tours', { travail: 15, repos: 15, tours: 10 }], ['30/30', '8 tours', { travail: 30, repos: 30, tours: 8 }], ['40/20', '6 tours', { travail: 40, repos: 20, tours: 6 }]],
    emom: [['1 min', '× 10', { travail: 60, tours: 10 }], ['1:30', '× 8', { travail: 90, tours: 8 }], ['2 min', '× 6', { travail: 120, tours: 6 }], ['3 min', '× 5', { travail: 180, tours: 5 }]] };
  const NOMS = { prep: 'Préparez-vous', travail: 'Travail', repos: 'Repos', pause: 'Pause entre séries', fin: 'Terminé' };
  const { plan, duree, situe, mmss } = Calculs, o = () => s[s.mode];
  let l = [], ecoule = 0, t0 = 0, pause = false, boucle, cle = '', dernier = 0;
  const reglage = () => {
    const e = s.mode === 'emom'; for (const m of ['tabata', 'emom']) $('t-' + m).setAttribute('aria-pressed', s.mode === m);
    $('t-presets').innerHTML = PRESETS[s.mode].map(([a, b, v], i) => `<button data-i="${i}" id="t-pre${i}" aria-pressed="${Object.keys(v).every(k => o()[k] === v[k])}">${a}<small>${b}</small></button>`).join('');
    $('n-t-travail').textContent = e ? 'Départ toutes les' : 'Travail';
    for (const k of ['travail', 'repos', 'pause', 'prep']) $('t-' + k).textContent = mmss(o()[k] ?? 0); $('t-tours').textContent = o().tours; $('t-series').textContent = o().series ?? 1;
    $('l-t-repos').hidden = $('l-t-series').hidden = e; $('l-t-pause').hidden = e || o().series < 2;
    const p = plan(s.mode, { ...o(), prep: 0 }); $('t-duree').textContent = mmss(duree(p));
    $('t-frise').innerHTML = p.map(x => `<i class="ph-${x.type}" style="flex:${x.d}"></i>`).join('');
    Etat.ecrit('timer', s);
  };
  const depuis = () => pause ? ecoule : ecoule + (Date.now() - t0) / 1000;
  const saute = e => { ecoule = Math.max(0, e); t0 = Date.now(); cle = ''; tic(); };
  const tic = () => {
    const e = depuis(), { i, reste } = situe(l, e), fini = i >= l.length, p = fini ? { type: 'fin' } : l[i], sec = Math.ceil(reste - 1e-6), k = i + ':' + sec;
    if (k !== cle) {
      const nouvelle = cle.split(':')[0] !== String(i), retard = dernier && Date.now() - dernier > 1500; // retour d'arrière-plan : pas de rafale de sons
      cle = k;
      if (fini) { if (!retard) Sons.fin(); } else if (nouvelle) { if (!retard && p.type !== 'prep') p.type === 'travail' ? Sons.travail() : Sons.repos(); } else if (sec <= 3) Sons.decompte();
      $('t-course').className = 'champ ph-' + p.type; $('c-phase').textContent = NOMS[p.type];
      $('c-temps').innerHTML = [...(fini ? mmss(duree(l) - (l[0].type === 'prep' ? l[0].d : 0)) : sec < 60 ? String(sec) : mmss(sec))].map(c => `<span${c === ':' ? ' class="dp"' : ''}>${c}</span>`).join('');
      $('c-temps').classList.toggle('long', fini || sec >= 60);
      const x = fini ? l.at(-1) : p.type === 'prep' ? l[1] : p, suite = l[i + 1];
      $('c-info').textContent = fini ? 'Bravo, séance finie.' : `${s.mode === 'emom' ? 'Départ' : 'Tour'} ${x.t} / ${o().tours}` + (s.mode !== 'emom' && o().series > 1 ? `, série ${x.s} / ${o().series}` : '');
      $('c-reste').textContent = fini ? '' : suite ? `Ensuite : ${NOMS[suite.type].toLowerCase()} ${mmss(suite.d)}` : 'Dernier effort';
      $('c-total').textContent = fini ? '' : 'Reste ' + mmss(Math.ceil(duree(l) - e));
      const faits = l.filter((y, j) => y.type === 'travail' && j <= i).length; $('c-frise').querySelectorAll('i').forEach((y, j) => y.classList.toggle('fait', j < faits));
      $('c-pause').textContent = fini ? 'Recommencer' : pause ? 'Reprendre' : 'Pause'; $('c-avant').hidden = $('c-apres').hidden = fini; $('c-boutons').style.gridTemplateColumns = fini ? '1fr' : '';
      if (fini) { clearInterval(boucle); Ecran.actif('timer', false); }
    }
    dernier = Date.now();
  };
  const lance = () => {
    Sons.reveille(); l = plan(s.mode, o()); pause = false; dernier = 0; clearInterval(boucle); $('c-frise').innerHTML = '<i style="flex:1"></i>'.repeat(l.filter(p => p.type === 'travail').length);
    $('t-reglage').hidden = true; $('t-course').hidden = false; Ecran.actif('timer', true); boucle = setInterval(tic, 40); saute(0);
  };
  const stoppe = () => { clearInterval(boucle); Ecran.actif('timer', false); $('t-course').hidden = true; $('t-reglage').hidden = false; };
  const phase = d => { Sons.reveille(); const e = depuis(), { i } = situe(l, e); if (i >= l.length) return; // « précédent » reprend d'abord la phase en cours
    const j = d > 0 ? i + 1 : e - l[i].debut > 2 ? i : Math.max(0, i - 1); saute(j < l.length ? l[j].debut : duree(l)); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && l.length && !$('t-course').hidden) tic(); });
  const fl = '<svg class="ico" width="30" height="30" viewBox="0 0 24 24">';
  OUTILS.push({
    id: 'timer', nom: 'Timer', couleur: 'var(--jaune)', icone: '<circle cx="12" cy="13.500" r="7.500"/><path d="M12 13.500V9M9.500 2.500h5M12 2.500V6"/>',
    html: `<div id="t-reglage"><div class="champ">${tete('Timer')}<p id="t-total" class="gros"><span id="t-duree"></span><small>au total</small></p><div id="t-frise" aria-hidden="true"></div></div>
      <div class="bas"><div class="choix"><button id="t-tabata">Tabata</button><button id="t-emom">EMOM</button></div><div class="choix" id="t-presets"></div>
      ${pas('t-travail', 'Travail', 5, 600, 5)}${pas('t-repos', 'Repos', 0, 600, 5)}${pas('t-tours', 'Tours', 1, 60, 1)}${pas('t-series', 'Séries', 1, 10, 1)}${pas('t-pause', 'Pause entre séries', 0, 600, 15)}${pas('t-prep', 'Préparation', 0, 60, 5)}
      <button class="go" id="t-go">Démarrer</button></div></div>
      <div id="t-course" class="champ" hidden><div><div class="tete"><p id="c-phase" aria-live="assertive"></p></div><p id="c-info"></p></div><div id="c-temps" role="timer"></div>
      <div><div id="c-fin"><span id="c-reste"></span><span id="c-total"></span></div><div id="c-frise" aria-hidden="true"></div><div id="c-boutons"><button id="c-avant" aria-label="Phase précédente">${fl}<path d="M18 5l-9 7 9 7zM6 5v14"/></svg></button><button id="c-pause"></button><button id="c-apres" aria-label="Phase suivante">${fl}<path d="M6 5l9 7-9 7zM18 5v14"/></svg></button></div><button id="c-stop" style="width:100%;margin-top:10px">Quitter la séance</button></div></div>`,
    monte() {
      for (const m of ['tabata', 'emom']) $('t-' + m).onclick = () => { s.mode = m; reglage(); };
      for (const k of ['travail', 'repos', 'tours', 'series', 'pause', 'prep']) brancher('t-' + k, () => o()[k], v => { o()[k] = v; reglage(); });
      $('t-presets').onclick = e => { const b = e.target.closest('button'); if (b) { Object.assign(o(), PRESETS[s.mode][b.dataset.i][2]); reglage(); } };
      $('t-go').onclick = lance; $('c-stop').onclick = stoppe; $('c-avant').onclick = () => phase(-1); $('c-apres').onclick = () => phase(1);
      $('c-pause').onclick = () => { if (situe(l, depuis()).i >= l.length) return lance(); Sons.reveille(); if (pause) { t0 = Date.now(); pause = false; dernier = 0; } else { ecoule = depuis(); pause = true; } $('c-pause').textContent = pause ? 'Reprendre' : 'Pause'; Ecran.actif('timer', !pause); };
      reglage();
    }
  });
}
