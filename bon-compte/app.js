!function () {
  'use strict';
  const $ = id => document.getElementById(id), CLE = 'bon-compte-1';
  const h = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const lisLocal = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
  let stockagePlein = false;
  const garde = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { if (!stockagePlein) { stockagePlein = true; annonce('La mémoire du téléphone est pleine : tes changements ne sont plus enregistrés.'); } } };
  const app = { groupes: [], actif: null, onglet: 'liste', ...lisLocal(CLE, {}) }, gardeApp = () => garde(CLE, app);
  let E = {}, salon = null, etatLien = 'hors';

  // ---------- Lecture de l'état ----------
  const actif = () => app.groupes.find(g => g.code === app.actif);
  const moi = () => actif()?.moi;
  const fiches = p => Object.entries(E).filter(([k, f]) => k.startsWith(p) && !f.x).map(([k, f]) => ({ ...f, id: k.slice(2) }));
  const membres = () => fiches('m:').sort((a, b) => String(a.n).localeCompare(String(b.n), 'fr'));
  const articles = () => fiches('a:');
  const depenses = () => fiches('d:').map(d => ({ ...d, m: Math.round(+d.m) || 0 }));
  const nomGroupe = () => E.g?.n || actif()?.nom || 'Groupe';
  const nom = id => E['m:' + id]?.n || 'Inconnu', nomMoi = id => id === moi() ? 'Toi' : nom(id);
  const devise = () => ['EUR', 'CHF', 'USD', 'GBP', 'CAD'].includes(E.g?.d) ? E.g.d : 'EUR', formats = {};
  const argent = c => (formats[devise()] ||= new Intl.NumberFormat('fr-FR', { style: 'currency', currency: devise(), currencyDisplay: 'narrowSymbol' })).format(c / 100).replace(/\u202f/g, '\u00a0');
  const champ = c => c ? (c / 100).toFixed(2).replace('.', ',') : '';
  const jour = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dateDe = s => { const [a, m, j] = String(s).split('-').map(Number); return new Date(a || 2000, (m || 1) - 1, j || 1); };
  const pastille = id => `<i class="pastille c${Comptes.hache(id) % 6}" aria-hidden="true">${h(([...nom(id)][0] || '?').toUpperCase())}</i>`;
  const rayon = a => RAYONS[a.r] ? a.r : RAYONS.length - 1;
  const image = a => reconnait(a.n).e === '🛒' ? RAYONS[rayon(a)].e : reconnait(a.n).e;

  // ---------- Écriture : une fiche datée, enregistrée puis envoyée ----------
  const ecrit = lot => { const t = Fusion.heure(E), avant = {}; for (const [k, f] of Object.entries(lot)) { avant[k] = E[k]; E[k] = { ...f, t }; delete E[k].id; }
    garde('bon-compte-g-' + app.actif, E); salon?.change(); rend();
    return () => { ecrit(Object.fromEntries(Object.entries(avant).map(([k, f]) => [k, f || { x: 1 }]))); }; };
  const recoit = s => { let autre; try { autre = JSON.parse(s); } catch { return; } const avant = { ...E }; if (!Fusion.fusionne(E, autre)) return; garde('bon-compte-g-' + app.actif, E); rendPlusTard(); nouvelles(avant); };
  // Ne jamais redessiner un champ pendant que quelqu'un y écrit.
  let enAttente = false;
  const saisieEnCours = () => { const a = document.activeElement; return a && a.matches('input,select') && a.id !== 'saisie' && $('vues').contains(a); };
  const rendPlusTard = () => { if (saisieEnCours()) enAttente = true; else rend(); };
  document.addEventListener('focusout', () => setTimeout(() => { if (enAttente && !saisieEnCours()) { enAttente = false; rend(); } }, 350));

  const connecte = () => {
    salon?.ferme(); salon = null; etatLien = 'hors'; const g = actif(); if (!g) return;
    E = {}; Fusion.fusionne(E, lisLocal('bon-compte-g-' + g.code, {}));
    salon = Reseau.ouvre(g.code, { lis: () => Fusion.canon(E), recu: recoit, statut: s => { if (s !== etatLien) { etatLien = s; rendLien(); } } });
  };
  const rendLien = () => { const n = membres().length; $('lien').className = etatLien; $('lien').textContent = etatLien === 'ok' ? 'À jour' : etatLien === 'envoi' ? 'Synchronisation…' : navigator.onLine ? 'Connexion…' : 'Hors ligne';
    $('lien').title = etatLien === 'ok' && n > 1 ? 'Tes changements sont disponibles pour le groupe.' : ''; };

  // ---------- Messages et feuilles ----------
  let minuteurAnnonce;
  const annonce = (t, annule) => { clearTimeout(minuteurAnnonce); const a = $('annonce'); a.innerHTML = `<span>${h(t)}</span>${annule ? '<button>Annuler</button>' : ''}`; a.className = 'vu';
    // Une feuille ouverte passe devant toute la page : l'annonce la rejoint pour rester visible.
    ($('boite').open ? $('boite') : document.body).append(a);
    if (annule) a.querySelector('button').onclick = () => { annule(); a.className = ''; }; minuteurAnnonce = setTimeout(() => { a.className = ''; }, annule ? 6000 : 3500); };
  const boite = html => { $('contenu').innerHTML = html; if (!$('boite').open) $('boite').showModal(); $('contenu').scrollTop = 0; const f = $('contenu').querySelector('[data-ferme]'); if (f) f.onclick = ferme; return $('contenu'); };
  const ferme = () => { document.activeElement?.blur(); document.body.append($('annonce')); $('boite').close(); };
  $('boite').addEventListener('click', e => { if (e.target === $('boite')) ferme(); });
  $('boite').addEventListener('close', () => { $('contenu').innerHTML = ''; document.body.append($('annonce')); });
  const entete = t => `<div class="tete"><h2>${t}</h2><button class="fermer" data-ferme aria-label="Fermer">×</button></div>`;
  const deuxTemps = (b, texte, fait) => { let arme = 0; const t = b.textContent; b.onclick = () => { if (arme) return fait(); arme = 1; b.textContent = texte; setTimeout(() => { arme = 0; b.textContent = t; }, 4000); }; };
  const erreur = (id, t) => { const p = $(id); p.textContent = t; p.hidden = !t; if (t) p.scrollIntoView({ block: 'nearest' }); return false; };

  // ---------- En direct : qui fait les courses, ce qui a déjà été pris ou acheté ----------
  const DUREE = 3 * 36e5, liste2 = l => l.length > 2 ? `${l.slice(0, 2).join(', ')} et ${l.length - 2} autre${l.length > 3 ? 's' : ''}` : l.join(' et ');
  const ilYa = t => { const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 1 ? 'à l’instant' : m < 60 ? `il y a ${m} min` : `il y a ${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}`; };
  const heureDe = t => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const quand = d => { const n = Math.round((dateDe(jour()) - dateDe(d.j)) / 864e5), t = n === 0 ? 'aujourd’hui' : n === 1 ? 'hier' : 'le ' + dateDe(d.j).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); return t + (d.h && jour(new Date(d.h)) === d.j ? ' à ' + heureDe(d.h) : ''); };
  const dernieres = () => depenses().filter(d => d.type === 'courses').sort((a, b) => a.j < b.j ? 1 : a.j > b.j ? -1 : (b.h || b.t) - (a.h || a.t))[0];
  const enCourses = () => { const pan = articles().filter(a => a.e === 1 && a.pt); return membres().map(m => { const l = pan.filter(a => a.par === m.id); return { id: m.id, n: l.length, debut: +m.c || 0, vu: Math.max(+m.c || 0, ...l.map(a => a.pt)) }; }).filter(x => x.vu && Date.now() - x.vu < DUREE); };
  const rendDirect = () => { const l = enCourses(), autres = l.filter(x => x.id !== moi()), jy = +E['m:' + moi()]?.c && Date.now() - E['m:' + moi()].c < DUREE, d = dernieres(), auj = d && d.j === jour(), qui = d && (d.qui || d.par);
    $('direct').innerHTML = autres.map(x => `<div class="bandeau vif">${pastille(x.id)}<p><b>${h(nom(x.id))} fait les courses${Date.now() - x.vu < 18e5 ? ' en ce moment' : ''}</b><small>${x.n ? `${x.n} article${x.n > 1 ? 's' : ''} au panier, dernier signe ${ilYa(x.vu)}` : `Départ ${ilYa(x.debut)}`}</small></p></div>`).join('')
      + (d ? `<button class="bandeau${auj ? ' vif' : ''}" id="voir-courses">${pastille(qui)}<p><b>${auj ? 'Courses déjà faites aujourd’hui' : 'Dernières courses'}</b><small>${h(nomMoi(qui))}, ${quand(d)} · ${argent(d.m)}</small></p><span class="voir">Voir</span></button>` : '')
      + (jy ? '<div class="bandeau"><p><b>Tu fais les courses</b><small>Le groupe le voit.</small></p><button id="fini-courses">Arrêter</button></div>' : membres().length > 1 && !autres.length ? '<button class="discret" id="pars-courses">Prévenir que je fais les courses</button>' : ''); };
  setInterval(() => { if (actif()?.moi && !document.hidden && !$('appli').hidden) rendDirect(); }, 30000);
  const voitCourses = id => { const d = depenses().find(x => x.id === id); if (!d) return; const q = d.qui || d.par, l = d.art || [];
    boite(`${entete('Courses')}<p>Faites par <b>${h(q === moi() ? 'toi' : nom(q))}</b> ${quand(d)}. Payées par <b>${h(d.par === moi() ? 'toi' : nom(d.par))}</b> : <b>${argent(d.m)}</b>.</p>${l.length ? `<h2>Déjà acheté</h2><ul class="achats">${l.map(a => `<li><span>${h(a[0])}</span><span>${a[1] ? argent(a[1]) : ''}</span></li>`).join('')}</ul>` : '<p class="note">Aucun article détaillé.</p>'}<button id="v-mod">Modifier</button>`); $('v-mod').onclick = () => depense(id); };
  // Ce que les autres viennent de faire, annoncé pendant que l'application est ouverte.
  const nouvelles = avant => { if (!moi() || $('appli').hidden) return; const neuf = Object.entries(E).filter(([k, f]) => avant[k] !== f && !f.x);
    const d = neuf.filter(([k, f]) => k.startsWith('d:') && !avant[k] && f.type === 'courses' && (f.qui || f.par) !== moi()).map(x => x[1]).sort((a, b) => (b.h || 0) - (a.h || 0))[0];
    if (d) return annonce(`${nom(d.qui || d.par)} a fait les courses ${quand(d)} : ${argent(Math.round(+d.m) || 0)}.`);
    const pris = neuf.filter(([k, f]) => k.startsWith('a:') && f.e === 1 && avant[k]?.e !== 1 && f.par && f.par !== moi()); if (pris.length) return annonce(`${nom(pris[0][1].par)} a pris : ${liste2(pris.filter(x => x[1].par === pris[0][1].par).map(x => x[1].n))}.`);
    const part = neuf.find(([k, f]) => k.startsWith('m:') && f.c && !avant[k]?.c && k.slice(2) !== moi() && Date.now() - f.c < DUREE); if (part) annonce(`${part[1].n} part faire les courses.`); };

  // ---------- Liste ----------
  const met = (n, q = '', r) => { const k = racine(n); if (!k) return null; const v = E['a:' + k], c = reconnait(n);
    if (v && !v.x && v.e === 0) return [k, { ...v, q: q || v.q || '' }];
    return [k, { n: v && !v.x ? v.n : n, q, r: v && !v.x ? rayon(v) : r ?? c.r, e: 0, p: 0, l: v?.l || 0, c: v?.c || 0 }]; };
  const ajoute = l => { const lot = {}; for (const a of l) { const x = met(a.n, a.q, a.r); if (x) lot['a:' + x[0]] = x[1]; } if (Object.keys(lot).length) ecrit(lot); };
  const totalPanier = l => l.reduce((s, a) => s + (+a.p || 0), 0);
  const tuile = a => `<div class="tuile"><button class="corps" data-prend="${h(a.id)}" aria-label="${h(a.n)}${a.q ? ', ' + h(a.q) : ''}, mettre au panier"><span class="em" aria-hidden="true">${image(a)}</span><span class="nm">${h(a.n)}</span>${a.q ? `<span class="qt">${h(a.q)}</span>` : ''}</button><button class="plus" data-detail="${h(a.id)}" aria-label="Modifier ${h(a.n)}">···</button></div>`;
  const rendListe = () => { rendDirect();
    const tout = articles(), faire = tout.filter(a => a.e === 0), pan = tout.filter(a => a.e === 1).sort((a, b) => String(a.n).localeCompare(String(b.n), 'fr'));
    $('n-liste').hidden = !faire.length; $('n-liste').textContent = faire.length;
    const par = RAYONS.map((r, i) => [r, faire.filter(a => rayon(a) === i).sort((a, b) => String(a.n).localeCompare(String(b.n), 'fr'))]).filter(x => x[1].length);
    $('acheter').innerHTML = par.length ? par.map(([r, l]) => `<h2 class="rayon">${r.nom}</h2><div class="grille">${l.map(tuile).join('')}</div>`).join('')
      : `<p class="vide">${pan.length ? 'Tout est dans le panier.' : 'La liste est vide. Écris un article ci-dessus ou choisis dans les rayons.'}</p>`;
    const hab = tout.filter(a => a.e === 2 && a.c).sort((a, b) => b.c - a.c || b.t - a.t).slice(0, 14), ouverts = new Set([...$('proposer').querySelectorAll('details[open]')].map(d => d.dataset.r));
    const deja = new Set(tout.filter(a => a.e !== 2).map(a => a.id));
    $('proposer').innerHTML = (hab.length ? `<h2 class="rayon">Tes habitudes</h2><div class="puces">${hab.map(a => `<button data-ajoute="${h(a.n)}">${image(a)} ${h(a.n)}</button>`).join('')}</div>` : '')
      + `<h2 class="rayon">Tous les rayons</h2><div class="rayons">${RAYONS.slice(0, -1).map((r, i) => `<details data-r="${i}"${ouverts.has(String(i)) ? ' open' : ''}><summary><span aria-hidden="true">${r.e}</span>${r.nom}</summary><div class="puces">${r.articles.map(a => { const d = deja.has(racine(a.n)); return `<button data-ajoute="${h(a.n)}"${d ? ' disabled' : ''}>${a.e} ${h(a.n)}</button>`; }).join('')}</div></details>`).join('')}</div>`;
    const t = totalPanier(pan), sans = pan.filter(a => !a.p).length;
    $('panier').innerHTML = pan.length ? `<div class="ticket"><h2>Dans le panier</h2><ul>${pan.map(a => `<li><button class="retire" data-remet="${h(a.id)}" aria-label="Remettre ${h(a.n)} dans la liste">↩</button><span class="nm">${h(a.n)}${a.q ? ` <small>${h(a.q)}</small>` : ''}${a.par && a.par !== moi() ? `<small class="pris">pris par ${h(nom(a.par))}</small>` : ''}</span><input inputmode="decimal" data-prix="${h(a.id)}" value="${champ(a.p)}" placeholder="${a.l ? champ(a.l) : 'prix'}" aria-label="Prix de ${h(a.n)}" maxlength="9"></li>`).join('')}</ul>
      <div class="total"><span>Total</span><output id="t-total">${argent(t)}</output></div><p class="note" id="t-note">${noteTicket(sans, pan.length)}</p><button class="plein" id="caisse">Passer en caisse</button></div>` : '';
    $('liste').classList.toggle('avec', !!pan.length);
  };
  const noteTicket = (sans, n) => sans === n ? 'Les prix sont facultatifs : tu peux entrer le total du ticket en caisse.' : sans ? `${sans} article${sans > 1 ? 's' : ''} sans prix.` : '';
  $('panier').addEventListener('change', e => { const i = e.target.closest('[data-prix]'); if (!i) return; const a = E['a:' + i.dataset.prix]; if (!a) return;
    const c = i.value.trim() ? Comptes.lit(i.value) : 0; if (c === null) { i.setAttribute('aria-invalid', 'true'); return annonce('Écris un prix comme 2,50.'); }
    i.removeAttribute('aria-invalid'); i.value = champ(c); if (c === (a.p || 0)) return;
    // Le ticket n'est pas redessiné, pour ne pas perdre le champ suivant.
    const v = rend; rend = () => {}; ecrit({ ['a:' + i.dataset.prix]: { ...a, p: c } }); rend = v; enAttente = true;
    const pan = articles().filter(x => x.e === 1); $('t-total').textContent = argent(totalPanier(pan)); $('t-note').textContent = noteTicket(pan.filter(x => !x.p).length, pan.length); });
  $('panier').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-prix]')) { const l = [...$('panier').querySelectorAll('[data-prix]')], s = l[l.indexOf(e.target) + 1]; s ? s.focus() : e.target.blur(); } });
  $('liste').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.prend) { const a = E['a:' + d.prend]; if (a) ecrit({ ['a:' + d.prend]: { ...a, e: 1, par: moi(), pt: Date.now() } }); }
    else if (d.remet) { const a = E['a:' + d.remet]; if (a) ecrit({ ['a:' + d.remet]: { ...a, e: 0 } }); }
    else if (d.detail) detail(d.detail);
    else if (d.ajoute) { ajoute([{ n: d.ajoute }]); if (b.closest('#idees')) { $('saisie').value = ''; idees(); } }
    else if (b.id === 'caisse') depense(null, true);
    else if (b.id === 'voir-courses') voitCourses(dernieres().id);
    else if (b.id === 'pars-courses') { ecrit({ ['m:' + moi()]: { ...E['m:' + moi()], c: Date.now() } }); annonce('Le groupe voit que tu fais les courses.'); }
    else if (b.id === 'fini-courses') ecrit({ ['m:' + moi()]: { ...E['m:' + moi()], c: 0 } });
  });
  // La virgule sépare les articles, sauf dans un nombre (« 1,5 l de lait »).
  $('ajout').onsubmit = e => { e.preventDefault(); const l = $('saisie').value.split(/,(?!\d)|[;\n]/).map(decoupe).filter(a => racine(a.n)); if (!l.length) return; ajoute(l); $('saisie').value = ''; idees(); };
  const idees = () => { const t = decoupe($('saisie').value.split(/,(?!\d)/).pop()), k = racine(t.n); const vus = new Set(), l = [];
    if (k.length > 1) for (const a of [...articles().map(a => ({ n: a.n, k: a.id, e: image(a) })), ...CATALOGUE]) if (!vus.has(a.k) && (a.k.startsWith(k) || a.k.includes('-' + k))) { vus.add(a.k); l.push(a); }
    $('idees').innerHTML = l.slice(0, 6).map(a => `<button type="button" data-ajoute="${h(a.n)}">${a.e} ${h(a.n)}</button>`).join(''); };
  $('saisie').oninput = idees;
  const detail = id => { const a = E['a:' + id]; if (!a) return;
    boite(`${entete(`${image(a)} ${h(a.n)}`)}<form id="f"><label>Quantité<input id="d-q" value="${h(a.q)}" maxlength="20" placeholder="2 kg, 6, 1 paquet…"></label><label>Rayon<select id="d-r">${RAYONS.map((r, i) => `<option value="${i}"${i === rayon(a) ? ' selected' : ''}>${r.nom}</option>`).join('')}</select></label><button class="plein">Enregistrer</button><button type="button" class="danger" id="d-x">Retirer de la liste</button></form>`);
    $('f').onsubmit = e => { e.preventDefault(); ecrit({ ['a:' + id]: { ...E['a:' + id], q: $('d-q').value.trim(), r: +$('d-r').value } }); ferme(); };
    $('d-x').onclick = () => { ferme(); const u = ecrit({ ['a:' + id]: { ...E['a:' + id], e: 2, p: 0 } }); annonce(`${a.n} : retiré de la liste.`, u); }; };

  // ---------- Dépense : nouvelle, modifiée, ou passage en caisse ----------
  const depense = (id, caisse) => {
    const pan = caisse ? articles().filter(a => a.e === 1) : [], v = id ? E['d:' + id] : null, ms = membres();
    if (v) for (const m of new Set([v.par, ...(v.pour || []), ...Object.keys(v.parts || {})])) if (!ms.some(x => x.id === m)) ms.push({ id: m, n: nom(m) });
    const d = v || { n: caisse ? 'Courses' : '', m: caisse ? totalPanier(pan) : 0, par: moi(), pour: ms.map(m => m.id), j: jour() }, pour = new Set(d.parts ? Object.keys(d.parts) : d.pour), sans = pan.filter(a => !a.p).length;
    boite(`${entete(caisse ? 'Passer en caisse' : v ? 'Modifier la dépense' : 'Nouvelle dépense')}<form id="f" novalidate>
      <label class="etiquette"><span>${caisse ? 'Total du ticket' : 'Montant'}</span><input id="f-m" inputmode="decimal" value="${champ(d.m)}" placeholder="0,00" maxlength="11"></label>
      ${caisse && d.m && sans ? `<p class="note">${sans} article${sans > 1 ? 's n’ont' : ' n’a'} pas de prix : vérifie avec le ticket.</p>` : ''}
      <label>Intitulé<input id="f-n" value="${h(d.n)}" maxlength="60" placeholder="Restaurant, essence…"></label>
      <fieldset><legend>Qui a payé ?</legend><div class="choix">${ms.map(m => `<label><input type="radio" name="par" value="${h(m.id)}"${m.id === d.par ? ' checked' : ''}><span>${pastille(m.id)}${h(nomMoi(m.id))}</span></label>`).join('')}</div></fieldset>
      <fieldset><legend>Pour qui ?</legend><div class="partage">${ms.map(m => `<div><label><input type="checkbox" name="pour" value="${h(m.id)}"${pour.has(m.id) ? ' checked' : ''}><span>${pastille(m.id)}${h(nomMoi(m.id))}</span></label><output data-part="${h(m.id)}"></output><input class="part" inputmode="decimal" data-montant="${h(m.id)}" value="${d.parts ? champ(d.parts[m.id]) : ''}" placeholder="0,00" aria-label="Part de ${h(nom(m.id))}" maxlength="11"></div>`).join('')}</div>
      <label class="bascule"><input type="checkbox" id="f-libre"${d.parts ? ' checked' : ''}><span>Montants différents pour chacun</span></label><p class="note" id="f-reste" role="status"></p></fieldset>
      <label>Date<input type="date" id="f-j" value="${h(d.j)}"></label>
      ${d.art?.length ? `<details class="achats"><summary>${d.art.length} article${d.art.length > 1 ? 's' : ''}</summary><ul>${d.art.map(a => `<li><span>${h(a[0])}</span><span>${a[1] ? argent(a[1]) : ''}</span></li>`).join('')}</ul></details>` : ''}
      <p class="faute" id="f-e" role="alert" hidden></p><button class="plein">${caisse ? 'Valider les courses' : 'Enregistrer'}</button>${v ? '<button type="button" class="danger" id="f-x">Supprimer</button>' : ''}</form>`);
    const f = $('f'), coches = () => [...f.querySelectorAll('[name=pour]:checked')].map(i => i.value), libre = () => $('f-libre').checked, idD = id || Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    const saisies = () => Object.fromEntries(ms.map(m => [m.id, f.querySelector(`[data-montant="${CSS.escape(m.id)}"]`)]).map(([m, i]) => [m, i.value.trim() ? Comptes.lit(i.value) : 0]));
    const calcule = () => { const m = Comptes.lit($('f-m').value) || 0, p = Comptes.parts({ id: idD, m, pour: coches() }); f.classList.toggle('libre', libre());
      f.querySelectorAll('[data-part]').forEach(o => { o.textContent = p[o.dataset.part] ? argent(p[o.dataset.part]) : ''; });
      if (!libre()) { $('f-reste').textContent = ''; return; } const r = m - Object.values(saisies()).reduce((s, c) => s + (c || 0), 0); $('f-reste').textContent = r > 0 ? `Il reste ${argent(r)} à répartir.` : r < 0 ? `${argent(-r)} de trop.` : 'Le compte est bon.'; };
    $('f-libre').addEventListener('change', () => { if (libre() && !Object.values(saisies()).some(Boolean)) { const p = Comptes.parts({ id: idD, m: Comptes.lit($('f-m').value) || 0, pour: coches() }); f.querySelectorAll('[data-montant]').forEach(i => { i.value = champ(p[i.dataset.montant]); }); } });
    f.addEventListener('input', calcule); f.addEventListener('change', calcule); calcule();
    f.onsubmit = e => { e.preventDefault(); const m = Comptes.lit($('f-m').value), par = f.querySelector('[name=par]:checked')?.value, l = coches();
      if (!m) { $('f-m').focus(); return erreur('f-e', 'Entre le montant, par exemple 42,30.'); } if (!par) return erreur('f-e', 'Choisis qui a payé.');
      const o = { n: $('f-n').value.trim() || (caisse ? 'Courses' : 'Dépense'), m, par, j: $('f-j').value || jour(), type: d.type || (caisse ? 'courses' : 'autre'), h: d.h || (v ? 0 : Date.now()), qui: d.qui || (v ? d.par : moi()) };
      if (libre()) { const s = saisies(); if (Object.values(s).includes(null)) return erreur('f-e', 'Une part n’est pas un montant valable.'); if (Object.values(s).reduce((a, c) => a + c, 0) !== m) return erreur('f-e', 'Le total des parts doit être égal au montant.'); o.parts = Object.fromEntries(Object.entries(s).filter(([, c]) => c)); }
      else { if (!l.length) return erreur('f-e', 'Choisis au moins une personne.'); o.pour = l; }
      if (d.art) o.art = d.art; const lot = { ['d:' + idD]: o };
      if (caisse) { o.art = pan.map(a => [a.q ? `${a.n} (${a.q})` : a.n, a.p || 0]); for (const a of pan) { const x = E['a:' + a.id]; if (x) lot['a:' + a.id] = { ...x, e: 2, l: a.p || x.l || 0, p: 0, c: (x.c || 0) + 1 }; } if (E['m:' + moi()]?.c) lot['m:' + moi()] = { ...E['m:' + moi()], c: 0 }; }
      ferme(); const u = ecrit(lot); if (caisse) { ouvre('comptes'); annonce(`Courses enregistrées : ${argent(m)}.`, u); } else annonce('Dépense enregistrée.', u); };
    if (v) $('f-x').onclick = () => { ferme(); annonce('Dépense supprimée.', ecrit({ ['d:' + id]: { x: 1 } })); };
  };

  // ---------- Comptes ----------
  const rendComptes = () => {
    const l = depenses().sort((a, b) => a.j < b.j ? 1 : a.j > b.j ? -1 : b.t - a.t), s = Comptes.soldes(l), v = Comptes.virements(s), m = s[moi()] || 0, vraies = l.filter(d => d.type !== 'remb'), mois = jour().slice(0, 7);
    const somme = x => x.reduce((t, d) => t + d.m, 0), miens = v.filter(x => x.de === moi() || x.a === moi()), courses = vraies.filter(d => d.type === 'courses');
    const phrase = miens.length ? miens.map(x => x.de === moi() ? `à ${h(nom(x.a))}${miens.length > 1 ? ' ' + argent(x.m) : ''}` : `${h(nom(x.de))}${miens.length > 1 ? ' ' + argent(x.m) : ''}`).join(', ') : '';
    const lignes = {}; for (const d of l) (lignes[d.j.slice(0, 7)] ||= []).push(d);
    $('comptes').innerHTML = `<div class="synthese"><div class="prix-rayon ${m < 0 ? 'doit' : ''}"><span>${m < 0 ? 'Tu dois' : m > 0 ? 'On te doit' : 'Ton solde'}</span><strong>${m ? argent(Math.abs(m)) : 'Quitte'}</strong><small>${m ? (m > 0 ? 'de la part de ' : '') + phrase : vraies.length ? 'Tu ne dois rien, on ne te doit rien.' : 'Aucune dépense pour l’instant.'}</small></div>
      <dl class="chiffres"><div><dt>Courses ce mois-ci</dt><dd>${argent(somme(courses.filter(d => d.j.startsWith(mois))))}</dd></div><div><dt>Courses au total</dt><dd>${argent(somme(courses))}</dd></div><div><dt>Toutes dépenses</dt><dd>${argent(somme(vraies))}</dd></div></dl>
      <button class="plein" id="c-plus">Ajouter une dépense</button>
      ${v.length ? `<h2>Pour être quittes</h2><ul class="virements">${v.map((x, i) => `<li>${pastille(x.de)}<span class="qui"><b>${h(nomMoi(x.de))}</b> ${x.de === moi() ? 'dois' : 'doit'} <b>${argent(x.m)}</b> à <b>${h(x.a === moi() ? 'toi' : nom(x.a))}</b></span><button data-regle="${i}">Réglé</button></li>`).join('')}</ul><button id="c-recap" class="discret">Envoyer le récapitulatif</button>` : ''}
      ${membres().length > 1 && l.length ? `<h2>Soldes</h2><ul class="soldes">${membres().map(p => { const c = s[p.id] || 0; return `<li>${pastille(p.id)}<span>${h(nomMoi(p.id))}</span><b class="${c < 0 ? 'moins' : c > 0 ? 'plus-vert' : ''}">${c > 0 ? '+' : ''}${argent(c)}</b></li>`; }).join('')}</ul>` : ''}</div>
      <div class="historique"><h2>Historique</h2>${l.length ? Object.entries(lignes).map(([k, ds]) => `<h3>${dateDe(k + '-01').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</h3><ul>${ds.map(d => `<li><button data-dep="${h(d.id)}"><time>${dateDe(d.j).toLocaleDateString('fr-FR', { day: 'numeric' })}</time><span class="nm">${d.type === 'remb' ? 'Remboursement' : h(d.n)}<small>${d.type === 'remb' ? `${h(nomMoi(d.par))} → ${h((d.pour || []).map(nomMoi).join(', '))}` : `Payé par ${h(d.par === moi() ? 'toi' : nom(d.par))}`}</small></span><b>${argent(d.m)}</b></button></li>`).join('')}</ul>`).join('') : '<p class="vide">Passe en caisse depuis la liste, ou ajoute une dépense : le partage se calcule tout seul.</p>'}</div>`;
    $('c-plus').onclick = () => depense();
    $('comptes').querySelectorAll('[data-regle]').forEach(b => { const x = v[b.dataset.regle]; b.onclick = () => regle(x); });
    $('comptes').querySelectorAll('[data-dep]').forEach(b => { b.onclick = () => { const d = E['d:' + b.dataset.dep]; d.type === 'remb' ? voitRemb(b.dataset.dep) : d.type === 'courses' ? voitCourses(b.dataset.dep) : depense(b.dataset.dep); }; });
    if ($('c-recap')) $('c-recap').onclick = () => partage({ text: `${nomGroupe()}, pour être quittes :\n` + v.map(x => `${nom(x.de)} doit ${argent(x.m)} à ${nom(x.a)}`).join('\n') }, 'Récapitulatif copié.');
  };
  const regle = x => { boite(`${entete('Remboursement')}<form id="f"><p>${h(x.de === moi() ? 'Tu as remboursé ' : nom(x.de) + ' a remboursé ')}<b>${h(x.a === moi() ? 'toi' : nom(x.a))}</b> ?</p><label class="etiquette"><span>Montant</span><input id="f-m" inputmode="decimal" value="${champ(x.m)}" maxlength="11"></label><p class="faute" id="f-e" role="alert" hidden></p><button class="plein">Noter le remboursement</button></form>`);
    $('f').onsubmit = e => { e.preventDefault(); const m = Comptes.lit($('f-m').value); if (!m) return erreur('f-e', 'Entre un montant, par exemple 12,40.'); ferme(); annonce('Remboursement noté.', ecrit({ ['d:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)]: { type: 'remb', n: 'Remboursement', m, par: x.de, pour: [x.a], j: jour() } })); }; };
  const voitRemb = id => { const d = E['d:' + id]; boite(`${entete('Remboursement')}<p>${h(nomMoi(d.par))} → ${h((d.pour || []).map(nomMoi).join(', '))} : <b>${argent(d.m)}</b>, le ${dateDe(d.j).toLocaleDateString('fr-FR')}.</p><button class="danger" id="f-x">Supprimer</button>`); $('f-x').onclick = () => { ferme(); annonce('Remboursement supprimé.', ecrit({ ['d:' + id]: { x: 1 } })); }; };
  const partage = async (o, dit) => { try { if (navigator.share) return await navigator.share(o); } catch (e) { if (e.name === 'AbortError') return; } copie(o.url ? `${o.text ? o.text + '\n' : ''}${o.url}` : o.text, dit); };
  const copie = async (t, dit) => { try { await navigator.clipboard.writeText(t); annonce(dit); } catch { annonce('Copie impossible : sélectionne le texte à la main.'); } };

  // ---------- Groupe ----------
  const invitation = code => `${ADRESSE}#g=${code}`, joli = c => c.replace(/(.{4})(?=.)/g, '$1-');
  const qr = t => { const q = qrcode(0, 'M'); q.addData(t); q.make(); return q.createSvgTag({ scalable: true, margin: 0 }); };
  const iPhone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), installee = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const rendGroupe = () => { const g = actif();
    $('groupe').innerHTML = `<div class="inviter"><h2>Inviter</h2><div class="qr" role="img" aria-label="QR code d'invitation">${qr(invitation(g.code))}</div><p>À scanner avec l’appareil photo. La personne arrive directement dans « ${h(nomGroupe())} ».</p><button class="plein" id="g-envoie">Envoyer l’invitation</button><button id="g-code" class="code"><small>Code du groupe, toucher pour copier</small><b>${joli(g.code)}</b></button><p class="note">Toute personne qui a ce code voit la liste et les comptes. Ne le donne qu’au groupe.</p></div>
      <div><h2>Membres</h2><ul class="soldes">${membres().map(m => `<li>${pastille(m.id)}<span>${h(m.n)}${m.id === moi() ? ' <small>(toi)</small>' : ''}</span><button data-membre="${h(m.id)}">Modifier</button></li>`).join('')}</ul><form id="g-ajout" class="ligne" autocomplete="off"><input id="g-n" placeholder="Ajouter un prénom" aria-label="Prénom à ajouter" maxlength="24"><button>Ajouter</button></form>
      <h2>Mes groupes</h2><ul class="groupes">${app.groupes.map(x => `<li><button data-va="${x.code}"${x.code === app.actif ? ' aria-current="true"' : ''}>${h(x.code === app.actif ? nomGroupe() : x.nom)}</button></li>`).join('')}</ul><button id="g-autre" class="discret">Créer ou rejoindre un autre groupe</button>
      ${installee ? '' : `<h2>Installer l’application</h2><p>${iPhone ? 'Dans Safari, touche Partager, puis « Sur l’écran d’accueil ». Copie d’abord le code du groupe : il sera demandé si l’application installée s’ouvre vide.' : 'Dans le menu du navigateur, choisis « Installer l’application » ou « Ajouter à l’écran d’accueil ».'}</p>`}
      <h2>Réglages du groupe</h2><label>Nom<input id="g-nom" value="${h(nomGroupe())}" maxlength="30"></label><label>Monnaie<select id="g-d">${[['EUR', 'Euro (€)'], ['CHF', 'Franc suisse (CHF)'], ['USD', 'Dollar américain ($)'], ['CAD', 'Dollar canadien ($)'], ['GBP', 'Livre sterling (£)']].map(([c, n]) => `<option value="${c}"${c === devise() ? ' selected' : ''}>${n}</option>`).join('')}</select></label><button class="danger" id="g-quitte">Quitter le groupe</button><p class="note">Version ${VERSION}</p></div>`;
    $('g-envoie').onclick = () => partage({ title: 'Bon Compte', text: `Rejoins « ${nomGroupe()} » sur Bon Compte, notre liste de courses et nos comptes.`, url: invitation(g.code) }, 'Invitation copiée.');
    $('g-code').onclick = () => copie(joli(g.code), 'Code copié.');
    $('g-ajout').onsubmit = e => { e.preventDefault(); const n = propre($('g-n').value); if (!n) return; if (membres().some(m => racine(m.n) === racine(n))) return annonce(`${n} est déjà dans le groupe.`); $('g-n').blur(); ecrit({ ['m:' + nouvelId(n)]: { n } }); };
    $('g-nom').onchange = e => { const n = propre(e.target.value); if (n) { g.nom = n; gardeApp(); ecrit({ g: { ...E.g, n } }); } }; $('g-d').onchange = e => ecrit({ g: { n: nomGroupe(), ...E.g, d: e.target.value } });
    $('groupe').querySelectorAll('[data-va]').forEach(b => { b.onclick = () => { if (b.dataset.va !== app.actif) entre(b.dataset.va); ouvre('liste'); }; });
    $('groupe').querySelectorAll('[data-membre]').forEach(b => { b.onclick = () => modifieMembre(b.dataset.membre); });
    $('g-autre').onclick = () => accueil(true);
    deuxTemps($('g-quitte'), 'Toucher encore pour quitter', () => { localStorage.removeItem('bon-compte-g-' + g.code); app.groupes = app.groupes.filter(x => x !== g); app.actif = app.groupes[0]?.code || null; salon?.ferme(); salon = null; E = {}; gardeApp(); history.replaceState(null, '', location.pathname); demarre(); });
  };
  const propre = t => t.trim().replace(/\s+/g, ' ').slice(0, 30);
  // Un même prénom donne le même identifiant : si deux téléphones ajoutent « Léa », il n'y a qu'une Léa.
  const nouvelId = n => { const b = racine(n) || 'x' + Comptes.hache(n); let id = b, i = 2; while (E['m:' + id] && (E['m:' + id].x || racine(E['m:' + id].n) !== racine(n))) id = b + '-' + i++; return id; };
  const modifieMembre = id => { const s = Comptes.soldes(depenses())[id] || 0; boite(`${entete(h(nom(id)))}<form id="f"><label>Prénom<input id="f-n" value="${h(nom(id))}" maxlength="24"></label><p class="faute" id="f-e" role="alert" hidden></p><button class="plein">Enregistrer</button>${id === moi() ? '' : `<button type="button" id="f-moi">C’est moi</button><button type="button" class="danger" id="f-x">Retirer du groupe</button>`}</form>`);
    $('f').onsubmit = e => { e.preventDefault(); const n = propre($('f-n').value); if (!n) return erreur('f-e', 'Entre un prénom.'); if (membres().some(m => m.id !== id && racine(m.n) === racine(n))) return erreur('f-e', 'Ce prénom est déjà pris.'); ferme(); ecrit({ ['m:' + id]: { ...E['m:' + id], n } }); };
    if ($('f-moi')) $('f-moi').onclick = () => { actif().moi = id; gardeApp(); ferme(); rend(); };
    if ($('f-x')) $('f-x').onclick = () => { if (s) return erreur('f-e', `Impossible pour l’instant : son solde est de ${argent(s)}. Réglez d’abord les comptes.`); ferme(); annonce(`${nom(id)} : retiré du groupe.`, ecrit({ ['m:' + id]: { ...E['m:' + id], x: 1 } })); }; };

  // ---------- Entrée : créer, rejoindre, choisir son prénom ----------
  const ALPHA = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', nouveauCode = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), x => ALPHA[x % 32]).join('');
  const codeDe = t => { const m = String(t).match(/#g=([^&\s]+)/), c = (m ? m[1] : t).toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === 16 && [...c].every(x => ALPHA.includes(x)) ? c : null; };
  const montre = q => { $('accueil').hidden = q !== 'accueil'; $('appli').hidden = q !== 'appli'; if (q === 'appli') $('accueil').innerHTML = ''; };
  const entre = code => { app.actif = code; gardeApp(); history.replaceState(null, '', '#g=' + code); connecte(); demarre(); };
  const accueil = retour => { montre('accueil'); $('accueil').innerHTML = `<div class="marque"><p class="enseigne">Bon Compte</p><h1>Les courses à plusieurs, et chacun sait ce qu’il doit.</h1></div>
      <form id="cree" autocomplete="off"><h2>Créer un groupe</h2><label>Ton prénom<input id="a-moi" maxlength="24" autocomplete="given-name"></label><label>Nom du groupe<input id="a-nom" maxlength="30" placeholder="Maison, Coloc, Vacances…"></label><p class="faute" id="a-e" role="alert" hidden></p><button class="plein">Créer le groupe</button></form>
      <form id="rejoint" autocomplete="off"><h2>Rejoindre un groupe</h2><label>Code ou lien d’invitation<input id="a-code" autocapitalize="characters" spellcheck="false" maxlength="200"></label><p class="faute" id="a-c" role="alert" hidden></p><button>Rejoindre</button>${retour ? '<button type="button" class="discret" id="a-retour">Retour à mon groupe</button>' : ''}</form>`; scrollTo(0, 0);
    if (retour) $('a-retour').onclick = demarre;
    $('cree').onsubmit = e => { e.preventDefault(); const p = propre($('a-moi').value), n = propre($('a-nom').value) || 'Maison'; if (!p) { $('a-moi').focus(); return erreur('a-e', 'Entre ton prénom.'); }
      const code = nouveauCode(); app.groupes.push({ code, nom: n, moi: null }); app.actif = code; connecte(); const id = nouvelId(p); actif().moi = id; app.onglet = 'liste'; gardeApp(); history.replaceState(null, '', '#g=' + code); ecrit({ g: { n, d: 'EUR' }, ['m:' + id]: { n: p } }); demarre(); };
    $('rejoint').onsubmit = e => { e.preventDefault(); const c = codeDe($('a-code').value); if (!c) return erreur('a-c', 'Ce code n’est pas complet : il compte 16 lettres et chiffres.'); rejoint(c); }; };
  const rejoint = code => { if (!app.groupes.some(g => g.code === code)) app.groupes.push({ code, nom: 'Groupe', moi: null }); entre(code); };
  let attenteDepuis = 0;
  const identite = () => { const ms = membres(), saisi = $('i-n')?.value || ''; if (!attenteDepuis) { attenteDepuis = Date.now(); setTimeout(() => { if (!moi() && actif()) identite(); }, 12000); }
    if (document.activeElement?.id === 'i-n' && ms.length === $('accueil').querySelectorAll('[data-moi]').length) return;
    montre('accueil'); $('accueil').innerHTML = `<div class="marque"><p class="enseigne">Bon Compte</p><h1>${E.g ? `Bienvenue dans « ${h(nomGroupe())} »` : 'Connexion au groupe…'}</h1></div><div class="qui-es-tu"><h2>Qui es-tu ?</h2>
      ${ms.length ? `<div class="noms">${ms.map(m => `<button data-moi="${h(m.id)}">${pastille(m.id)}${h(m.n)}</button>`).join('')}</div>` : `<p>${Date.now() - attenteDepuis > 11000 ? 'Rien reçu pour l’instant. Demande à quelqu’un du groupe d’ouvrir l’application, ou entre ton prénom : la liste arrivera ensuite.' : 'La liste du groupe arrive dans quelques secondes.'}</p>`}
      <form id="i" class="ligne" autocomplete="off"><input id="i-n" placeholder="${ms.length ? 'Autre prénom' : 'Ton prénom'}" aria-label="Ton prénom" maxlength="24" value="${h(saisi)}"><button>Entrer</button></form><button class="discret" id="i-non">Annuler</button></div>`;
    const ok = id => { actif().moi = id; attenteDepuis = 0; app.onglet = 'liste'; gardeApp(); demarre(); };
    $('accueil').querySelectorAll('[data-moi]').forEach(b => { b.onclick = () => ok(b.dataset.moi); });
    $('i').onsubmit = e => { e.preventDefault(); const n = propre($('i-n').value); if (!n) return $('i-n').focus(); const id = nouvelId(n); if (!E['m:' + id]) { const v = rend; rend = () => {}; ecrit({ ['m:' + id]: { n } }); rend = v; } ok(id); };
    $('i-non').onclick = () => { const g = actif(); localStorage.removeItem('bon-compte-g-' + g.code); app.groupes = app.groupes.filter(x => x !== g); app.actif = app.groupes[0]?.code || null; attenteDepuis = 0; salon?.ferme(); salon = null; E = {}; gardeApp(); history.replaceState(null, '', location.pathname); connecte(); demarre(); }; };

  // ---------- Affichage général ----------
  let rend = () => { const g = actif(); if (!g) return; if (!g.moi) return identite(); if ($('appli').hidden) return;
    if (E.g?.n && g.nom !== E.g.n) { g.nom = E.g.n; gardeApp(); }
    $('titre').textContent = nomGroupe(); rendLien(); rendListe(); rendComptes(); rendGroupe(); };
  const ouvre = o => { app.onglet = o; gardeApp(); $('vues').dataset.o = o; document.querySelectorAll('#onglets button').forEach(b => b.dataset.o === o ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); scrollTo(0, 0); $('vues').scrollTop = 0; };
  $('onglets').onclick = e => { const b = e.target.closest('button'); if (b) ouvre(b.dataset.o); };
  const demarre = () => { const g = actif(); if (!g) return accueil(); if (!salon) connecte(); if (!g.moi) return identite(); montre('appli'); ouvre(app.onglet); rend(); };
  const lien = () => { const c = location.hash.startsWith('#g=') && codeDe(location.hash); if (c && c !== app.actif) { rejoint(c); return true; } };
  addEventListener('hashchange', lien);
  addEventListener('storage', e => { if (e.key === 'bon-compte-g-' + app.actif && e.newValue) recoit(e.newValue); });
  // Après une pause, la liaison d'un iPhone est presque toujours morte : on la rouvre sans attendre, pour recevoir aussitôt ce que les autres ont fait.
  let cache = 0; const reveil = () => { if (document.hidden) { cache = Date.now(); return; } salon?.reveille(cache && Date.now() - cache > 8000); cache = 0; if (moi() && !$('appli').hidden) rendDirect(); };
  document.addEventListener('visibilitychange', () => { reveil(); verifie(); }); addEventListener('pageshow', reveil); addEventListener('online', () => { reveil(); rendLien(); }); addEventListener('offline', rendLien);
  // Le clavier de l'iPhone recouvre le bas de l'écran : la feuille remonte d'autant.
  const vv = window.visualViewport; if (vv) { const f = () => { document.documentElement.style.setProperty('--clavier', Math.max(0, innerHeight - vv.height - vv.offsetTop) + 'px'); document.documentElement.style.setProperty('--haut', vv.height + 'px'); }; vv.addEventListener('resize', f); vv.addEventListener('scroll', f); f(); }

  // ---------- Mises à jour, seulement si rien n'est en cours ----------
  const enLigne = location.hostname.endsWith('.github.io') || location.hostname === 'localhost';
  const verifie = async () => { if (!enLigne || document.hidden || VERSION === 'essai') return;
    try { const r = await fetch('version.txt?' + Date.now(), { cache: 'no-store' }), v = r.ok && (await r.text()).trim(); if (!v || v === VERSION || $('boite').open || document.activeElement?.matches('input,select') || sessionStorage.getItem('bc-maj') === v) return;
      sessionStorage.setItem('bc-maj', v); await (await navigator.serviceWorker?.getRegistration())?.update(); location.reload(); } catch {} };
  if (enLigne && VERSION !== 'essai' && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
  setInterval(verifie, 300000); verifie();
  navigator.storage?.persist?.().catch(() => {});
  if (!lien()) { if (app.actif && !location.hash) history.replaceState(null, '', '#g=' + app.actif); demarre(); }
}();
