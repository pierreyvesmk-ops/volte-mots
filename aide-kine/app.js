// Assemble les outils. Pour en ajouter un : un fichier qui fait OUTILS.push({...}), chargé dans index.html et cité dans sw.js.
{
  const v = Etat.lit('app', { outil: OUTILS[0].id });
  $('outils').innerHTML = OUTILS.map(o => `<section class="outil" id="${o.id}" aria-label="${o.nom}" hidden>${o.html}</section>`).join('');
  $('onglets').innerHTML = OUTILS.map(o => `<button data-o="${o.id}" id="o-${o.id}" style="--c:${o.couleur}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${o.icone}</svg>${o.nom}</button>`).join('');
  const ouvre = id => { if (!OUTILS.some(o => o.id === id)) id = OUTILS[0].id;
    for (const o of OUTILS) { $(o.id).hidden = o.id !== id; o.id === id ? $('o-' + o.id).setAttribute('aria-current', 'page') : $('o-' + o.id).removeAttribute('aria-current'); } v.outil = id; Etat.ecrit('app', v); };
  for (const o of OUTILS) o.monte();
  $('onglets').onclick = e => { const b = e.target.closest('button'); if (b) ouvre(b.dataset.o); };
  document.querySelectorAll('.son').forEach(b => b.onclick = () => { $('r-son').checked = Sons.r.son; $('r-silence').checked = Sons.r.silence; $('reglages').showModal(); });
  $('r-son').onchange = e => { Sons.r.son = e.target.checked; Sons.regle(); }; $('r-silence').onchange = e => { Sons.r.silence = e.target.checked; Sons.regle(); };
  $('r-essai').onclick = () => { Sons.reveille(); Sons.travail(); }; $('r-ok').onclick = () => $('reglages').close();
  const LIEN = 'https://pierreyvesmk-ops.github.io/volte-mots/aide-kine/';
  $('r-lien').onclick = async () => { const dit = t => { $('r-lien').textContent = t; setTimeout(() => { $('r-lien').textContent = 'Envoyer le lien'; }, 2500); };
    try { if (navigator.share) return await navigator.share({ title: 'Aide kiné', url: LIEN }); } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(LIEN); dit('Lien copié'); } catch { dit('Scannez le QR code'); } };
  ouvre(v.outil);
  // Mises à jour : comparées au retour dans l'appli et toutes les 5 minutes, appliquées seulement si rien n'est en cours.
  const ICI = document.documentElement.dataset.version, enLigne = location.hostname.endsWith('.github.io') || location.hostname === 'localhost';
  $('r-version').textContent = 'Version ' + ICI;
  const occupe = () => Ecran.occupe() || !$('p-course').hidden || !$('t-course').hidden || $('reglages').open || !!document.activeElement?.inputMode;
  const verifie = async () => {
    if (!enLigne || document.hidden) return;
    try { const r = await fetch('version.txt?' + Date.now(), { cache: 'no-store' }), v = r.ok && (await r.text()).trim(); if (!v || v === ICI || occupe()) return;
      if (sessionStorage.getItem('maj') === v) return; sessionStorage.setItem('maj', v); // un seul essai par version, jamais de boucle
      await (await navigator.serviceWorker?.getRegistration())?.update(); location.reload(); } catch {}
  };
  if (enLigne && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
  document.addEventListener('visibilitychange', verifie); addEventListener('pageshow', verifie); setInterval(verifie, 300000);
}
