{
  const s = Etat.lit('force', { charge: 80, reps: 5, rir: 0, formule: 'moyenne', pas: 2.5, barre: 20, pct: 80 });
  const COUL = { 25: '#c8102e', 20: '#1668c7', 15: '#ffc72c', 10: '#1f9a50', 5: '#f4f4f2', 2.5: '#c8102e', 1.25: '#b9bdc1' }, HAUT = { 5: 58, 2.5: 46, 1.25: 36 };
  const dessine = l => {
    let x = 150; const ep = d => d >= 20 ? 25 : d >= 10 ? 21 : 15, large = Math.max(390, 150 + l.reduce((a, d) => a + ep(d) + 2, 0) + 60);
    $('f-barre').setAttribute('viewBox', `0 0 ${large} 112`);
    $('f-barre').innerHTML = `<path d="M-900 52H140v8H-900z" fill="#aeb3b8"/><path d="M-900 57H140v3H-900z" fill="#7d8389"/><path d="M146 47H${large - 22}v18H146z" fill="#cfd3d6"/><path d="M146 58H${large - 22}v7H146z" fill="#8b9197"/><path d="M134 40h13v32h-13z" fill="#e6e8ea"/>` +
      l.map(d => { const w = ep(d), h = HAUT[d] || 108, y = 56 - h / 2, g = `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${COUL[d]}"/><rect x="${x + w - 5}" y="${y}" width="5" height="${h}" rx="2" fill="#0003"/>${d >= 5 ? `<text transform="translate(${x + w / 2 - 1} 56) rotate(-90)" text-anchor="middle" dominant-baseline="central" font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="17" fill="${d === 15 || d === 5 ? '#161718' : '#fff'}">${d}</text>` : ''}</g>`; x += w + 2; return g; }).join('');
  };
  const affiche = garde => {
    if (!garde) $('f-charge').value = nb(s.charge);
    $('f-reps').textContent = s.reps; $('f-rir').textContent = s.rir; $('f-formule').value = s.formule; $('f-pas').value = s.pas; $('f-bar').value = s.barre;
    const r = s.reps + s.rir, m = Calculs.unRM(s.charge, r), base = m[s.formule];
    $('f-rm').textContent = nb(Calculs.arrondi(base, .5));
    $('f-ecart').textContent = r <= 1 ? 'Charge maximale mesurée directement.' : `Selon les formules : ${nb(Calculs.arrondi(m.min, .5))} à ${nb(Calculs.arrondi(m.max, .5))} kg`;
    $('f-alerte').hidden = r <= 10;
    $('f-table').innerHTML = [100, 95, 90, 85, 80, 75, 70, 65, 60, 55, 50, 40, 30].map(p => `<tr><td><button data-p="${p}" id="f-p${p}" aria-pressed="${p === s.pct}"><b>${p} %</b><b>${nb(Calculs.arrondi(base * p / 100, s.pas))} kg</b><span>${Calculs.repsA(p) > 30 ? '30 +' : Calculs.repsA(p)}</span></button></td></tr>`).join('');
    const c = Calculs.arrondi(base * s.pct / 100, s.pas), d = Calculs.disques(c, s.barre); $('f-barre').hidden = !s.barre;
    if (s.barre) dessine(d.l);
    $('f-disques').textContent = `${s.pct} % = ${nb(c)} kg` + (!s.barre ? '' : d.reste < 0 ? ` : moins que la barre de ${s.barre} kg` : d.l.length ? `, par côté : ${d.l.map(nb).join(' + ')}` + (d.reste ? ` (il manque ${nb(d.reste)} kg)` : '') : ' : barre seule' + (d.reste ? ` (il manque ${nb(d.reste)} kg par côté)` : ''));
    Etat.ecrit('force', s);
  };
  const met = (k, v) => { s[k] = v; affiche(); };
  OUTILS.push({
    id: 'force', nom: '1RM', couleur: 'var(--rouge)', icone: '<path d="M2 12h20M6 6v12M9 4v16M15 4v16M18 6v12"/>',
    html: `<div class="champ">${tete('1RM estimé')}<p class="gros"><span id="f-rm"></span><small>kg</small></p><p id="f-ecart" style="margin-top:8px"></p>
      <svg id="f-barre" preserveAspectRatio="xMinYMid meet" aria-hidden="true"></svg><p id="f-disques" aria-live="polite"></p></div>
      <div class="bas">${pas('f-charge', 'Charge soulevée (kg)', 1, 500, 2.5, true)}${pas('f-reps', 'Répétitions faites', 1, 20, 1)}${pas('f-rir', 'En réserve (RIR)', 0, 5, 1)}
      <p class="alerte" id="f-alerte" hidden>Au-delà de 10 répétitions, l'estimation devient nettement moins fiable. Préférez une série plus lourde si l'athlète peut la faire.</p>
      <table><thead><tr><th><div style="display:grid;grid-template-columns:1fr 1.300fr 1fr;text-align:right"><span style="text-align:left">Intensité</span><span>Charge</span><span>Rép. max</span></div></th></tr></thead><tbody id="f-table"></tbody></table>
      <div class="ligne"><label for="f-formule">Formule</label><select id="f-formule"><option value="moyenne">Moyenne des 6</option>${Object.entries(Calculs.FORMULES).map(([k, [l]]) => `<option value="${k}">${l}</option>`).join('')}</select></div>
      <div class="ligne"><label for="f-bar">Barre</label><select id="f-bar"><option value="20">20 kg</option><option value="15">15 kg</option><option value="10">10 kg</option><option value="0">Sans (machine, haltère)</option></select></div>
      <div class="ligne"><label for="f-pas">Arrondir à</label><select id="f-pas"><option value="2.5">2,5 kg</option><option value="1">1 kg</option><option value="0.5">0,5 kg</option></select></div>
      <small>Limite de 10 répétitions : Wood et al., 2002, comparaison de 7 formules. RIR : répétitions que l'athlète aurait encore pu faire. « Rép. max » est indicatif (formule d'Epley) et varie selon l'exercice et l'athlète.</small></div>`,
    monte() {
      for (const k of ['charge', 'reps', 'rir']) brancher('f-' + k, () => s[k], v => met(k, v));
      $('f-charge').oninput = e => { const v = parseFloat(e.target.value.replace(',', '.')); if (v > 0 && v <= 500) { s.charge = v; affiche(true); } };
      $('f-charge').onfocus = e => e.target.select(); $('f-charge').onchange = () => affiche(); $('f-charge').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
      $('f-table').onclick = e => { const b = e.target.closest('button'); if (b) met('pct', +b.dataset.p); };
      $('f-formule').onchange = e => met('formule', e.target.value); $('f-pas').onchange = e => met('pas', +e.target.value); $('f-bar').onchange = e => met('barre', +e.target.value);
      affiche();
    }
  });
}
