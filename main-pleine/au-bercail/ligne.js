// Chacun sur son téléphone. Celui qui crée la partie fait l'arbitre : il garde les cartes et envoie à chacun seulement ce qu'il peut voir.
const Ligne = (() => {
  const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', ABSENCE = 45000, possible = /\.github\.io$|^localhost$/.test(location.hostname);
  let L = null, veille = null; // L : { hote, code, lien, on, gens: [{ id, nom, s, vu, fait }], etat: 'saisie' | 'salon' | 'jeu' }
  const actif = () => !!L && L.etat === 'jeu', invite = () => actif() && !L.hote;
  const alea = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => ALPHA[x % 32]).join('');
  const absent = j => actif() && (L.hote ? !!L.gens.find(g => g.s === j)?.parti : !!L.absents?.[j]);
  const adresse = () => (location.hostname === 'localhost' ? location.href.split('#')[0] : ADRESSE) + '#' + L.code;
  const retiens = () => { S.ligne = L.etat === 'jeu' && !(G.scores && M.partieFinie(G)) ? { hote: L.hote, code: L.code, v: L.v, moi, G: L.hote ? G : null, gens: L.gens.map(({ id, nom, s, fait }) => ({ id, nom, s, fait })), t: Date.now() } : L.etat === 'salon' && L.hote ? { hote: true, salon: true, code: L.code, gens: L.gens.map(({ id, nom, fait }) => ({ id, nom, fait })), t: Date.now() } : null; garde(); };
  const page = (titre, haut, bas) => { montre('salon'); $('accueil').innerHTML = `<div class="titre"><h1>Au Bercail</h1>${tetes(M.serie(8).map(i => [TEINTES[i >> 1][i % 2], i % 2 === 0]))}</div><div class="regle"><div class="pile"><h2>${titre}</h2>${haut}${bas}</div></div>`; };
  const pasIci = () => page('À distance', `<p>Pour jouer chacun sur son téléphone, ouvrez l’adresse publique du jeu.</p><p class="lien">${ADRESSE}</p>`, '<button class="gris" id="partir">Retour</button>');
  const champs = code => `<label class="champ">Votre prénom<input id="monnom" value="${propre(S.noms[0])}" maxlength="12" autocomplete="off" placeholder="Prénom"></label>${code === null ? '' : `<label class="champ">Code de la partie<input id="lecode" value="${propre(code)}" maxlength="6" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="6 caractères"></label>`}<p class="sm" id="souci" role="status"></p>`;

  const cree = () => { if (!possible) return pasIci(); L = { hote: true, etat: 'saisie' }; if (propre(S.noms[0])) return entre(); page('Inviter', champs(null), '<div class="duo"><button class="go" id="entrer">Créer la partie</button><button class="gris" id="partir">Retour</button></div>'); };
  const saisie = (code = '', lien) => { if (!possible) return pasIci(); L = { hote: false, etat: 'saisie', recu: lien ? code : '' }; if (lien && propre(S.noms[0])) return entre(code); page('Rejoindre', champs(lien ? null : code), '<div class="duo"><button class="go" id="entrer">Rejoindre</button><button class="gris" id="partir">Retour</button></div>'); };
  const entre = recu => {
    const n = propre($('monnom') ? $('monnom').value : S.noms[0]), c = L.hote ? alea(6) : (recu || L.recu || $('lecode').value).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!n) return $('souci').textContent = 'Écrivez votre prénom.';
    if (c.length !== 6) return $('souci').textContent = 'Le code compte 6 caractères.';
    S.noms[0] = n; S.id ||= alea(16); garde(); L = { hote: L.hote, code: c, nom: n, gens: [], etat: 'salon', on: false }; branche(); salon();
  };
  const branche = () => {
    const l = L; l.lien = Reseau.ouvre(l.code, l.hote ? 'h' : S.id, m => { if (L === l) (l.hote ? deInvite : deHote)(m); }, nb => { if (L !== l) return; const on = nb > 0; l.nb = nb; if ($('relais')) $('relais').textContent = relais(); if (l.on !== on) { l.on = on; if (l.etat === 'salon') salon(); else bandeau(); if (on && !l.hote) salue(); if (on && l.hote) tous(); } });
    l.entendu = Date.now(); l.bat = setInterval(battement, 4000); eveil();
  };
  const eveil = () => navigator.wakeLock?.request('screen').then(x => { veille = x; }, () => {});
  const relais = () => L.on ? `Connexion : ${L.nb} serveur${L.nb > 1 ? 's' : ''} sur ${Reseau.total}.` : 'Connexion en cours. Il faut internet.';
  // Une liaison peut mourir sans prévenir (passage du Wi-Fi à la 4G) : après un long silence, on la vérifie.
  const verifie = t => { if (t - L.entendu > 10000 && t - (L.verif || 0) > 12000) { L.verif = t; L.lien.reveille(); } };
  const salue = () => L.lien.envoie('h', { t: 'salut', id: S.id, nom: L.nom, v: L.v || 0, act: L.act });
  const battement = () => {
    const t = Date.now(); if (!L.hote) { verifie(t); salue(); return bandeau(); }
    let bouge = false; const dors = t - (L.bt || t) > 12000; L.bt = t; if (L.gens.some(g => !g.parti)) verifie(t);
    if (dors) for (const g of L.gens) g.vu = t; // Ce téléphone sortait de veille : les autres ne sont pas absents pour autant.
    for (const g of L.gens) { const p = t - g.vu > (L.etat === 'jeu' ? ABSENCE : 15000); if (p !== !!g.parti) { g.parti = p; bouge = true; } }
    if (L.etat === 'salon') { if (bouge) { L.gens = L.gens.filter(g => !g.parti); salon(); tous(); } } else if (bouge) reprise(); else bandeau();
  };
  const reprise = () => { if (Plateau.bouge) diffuse(); else avance(); }; // Pendant une animation, la suite s'enchaîne toute seule.
  const bandeau = () => { // Prévient quand la connexion ou l'arbitre manque.
    const jeu = L?.etat === 'jeu', t0 = Date.now(), muet = jeu && !L.hote && t0 - L.entendu > 15000, loin = jeu && L.hote && !G.scores && L.gens.find(g => !g.parti && t0 - g.vu > 15000 && M.attend(G).includes(g.s));
    const t = !jeu ? '' : !L.on ? 'Connexion perdue, nouvel essai…' : muet ? `${G.noms[0]} ne répond plus. La partie reprendra à son retour.` : loin ? `${loin.nom} ne répond plus. Un robot va bientôt jouer à sa place.` : '';
    $('bandeau').textContent = t; $('bandeau').hidden = !t;
  };

  const salon = () => {
    if (!L.hote) return page(L.refus || (L.liste ? 'Vous êtes dans la partie' : L.on ? 'On cherche la partie' : 'Connexion'), L.liste ? `<p>${L.liste.join(', ')}</p><p class="sm">${L.liste[0]} va lancer la partie. Gardez cet écran ouvert.</p>` : L.refus ? '' : `<p class="sm">Code ${L.code}. ${L.on ? 'Votre ami doit garder le jeu ouvert à l’écran. Si rien ne vient, vérifiez le code.' : ''}</p><p class="sm" id="relais">${relais()}</p>`, '<button class="gris" id="partir">Quitter</button>');
    retiens(); const q = qrcode(0, 'M'); q.addData(adresse()); q.make(); const total = L.gens.length + 1, pret = L.on && total > 1, robots = S.n - total;
    page('Invitez vos amis', `<div class="qr" role="img" aria-label="QR code pour rejoindre la partie">${q.createSvgTag({ scalable: true, margin: 0 })}</div><p class="sm" style="text-align:center">À scanner, ou code <span class="code">${L.code}</span></p><button class="${pret ? 'gris' : 'go'}" id="inviter">Envoyer le lien</button>
<p role="status"><strong>${total} connecté${total > 1 ? 's' : ''} :</strong> ${[L.nom, ...L.gens.map(g => g.nom)].join(', ')}</p><p class="sm">${total > 1 ? `Partie à ${S.n}. ${L.gens[0].nom} sera votre ${S.ens ? 'partenaire' : 'adversaire'}.${robots ? ` ${pluriel(robots, 'robot')} pour compléter.` : ''}` : 'Après l’envoi, revenez ici et gardez cet écran ouvert.'} <span id="relais">${relais()}</span></p>`,
      `<div class="duo"><button class="go" id="demarrer" ${pret ? '' : 'disabled'}>${total > 1 ? 'Lancer la partie' : 'On attend vos amis'}</button><button class="gris" id="partir">Annuler</button></div>`);
  };
  const demarre = () => {
    const pl = ordre(S.n, S.ens).slice(0, L.gens.length + 1), noms = nomsDe(S.n, pl, [L.nom, ...L.gens.map(g => g.nom)]); L.gens.forEach((g, i) => { g.s = pl[i + 1]; g.nom = noms[g.s]; });
    L.etat = 'jeu'; L.v = Date.now() / 1000 | 0; G = M.nouvelle({ n: S.n, k: S.k, but: S.but, niveau: S.niveau, humains: M.serie(S.n).map(j => pl.includes(j)), noms }); son('distribue'); entreEnJeu(0);
  };

  // Arbitre : messages des invités.
  const envoieA = g => L.lien.envoie(g.id, L.etat === 'jeu' ? { t: 'etat', v: L.v, moi: g.s, G: M.masque(G, g.s), absents: M.serie(G.n).map(absent), fait: g.fait } : { t: 'salon', liste: [L.nom, ...L.gens.map(x => x.nom)] });
  const tous = () => L.gens.forEach(envoieA);
  const diffuse = () => { if (actif() && L.hote) { L.v++; retiens(); tous(); bandeau(); } };
  // Un ami peut arriver après le début : il prend la place d'un robot. S'il revient depuis un autre navigateur, il retrouve la sienne.
  const place = m => {
    const n = propre(m.nom) || 'Ami', t = Date.now(), meme = L.gens.find(g => g.nom === n);
    if (meme) { if (meme.parti || t - meme.vu > 9000) { meme.id = m.id; delete meme.fait; return meme; } const v = (L.file ||= {})[m.id] ||= t; if (t - v < 14000) return null; } // Son ancien écran vient peut-être de se fermer.
    const s = ordre(G.n, S.ens).find(j => !G.humains[j]); if (s === undefined) return undefined;
    let x = n, i = 2; while (G.noms.some((y, j) => j !== s && y === x)) x = n.slice(0, 10) + ' ' + i++;
    const g = { id: m.id, nom: x, s }; L.gens.push(g); G.humains[s] = true; G.noms[s] = x; return g;
  };
  const deInvite = m => {
    if (!m || typeof m.id !== 'string' || m.id.length !== 16) return; let g = L.gens.find(x => x.id === m.id); const t = Date.now(); L.entendu = t;
    if (m.t === 'part') { if (g) { if (L.etat === 'salon') { L.gens = L.gens.filter(x => x !== g); salon(); tous(); } else { g.vu = 0; g.parti = true; reprise(); } } return; }
    if (!g) {
      if (L.etat === 'jeu') { g = place(m); if (!g) return L.lien.envoie(m.id, { t: 'refus', x: g === null ? 'On vous rend votre place…' : 'La partie est complète' }); g.vu = g.dit = t; g.parti = false; return reprise(); }
      if (L.gens.length + 1 >= S.n) return L.lien.envoie(m.id, { t: 'refus', x: 'La partie est complète' });
      L.gens.push({ id: m.id, nom: propre(m.nom) || 'Ami', vu: t }); salon(); return tous();
    }
    g.vu = t; if (g.parti) { g.parti = false; if (L.etat === 'jeu') reprise(); }
    const a = m.act; let neuf = false;
    if (a && a.i !== g.fait && L.etat === 'jeu') { // Une demande répétée porte le même numéro : elle ne compte qu'une fois.
      g.fait = a.i; neuf = true;
      if (a.t === 'avis') { if (!G.scores && M.attend(G).includes(g.s)) L.lien.envoie(g.id, { t: 'avis', a: M.robot(G, g.s, 2) }); }
      else if (a.t === 'act' && Array.isArray(a.a) && !G.scores) { let ok = false; try { ok = M.applique(G, g.s, a.a); } catch {} if (ok) avance(); }
    }
    if (neuf || m.v !== L.v || L.etat === 'salon' || t - (g.dit || 0) > 7000) { g.dit = t; envoieA(g); }
  };

  // Invité : messages de l'arbitre.
  const deHote = m => {
    L.entendu = Date.now();
    if (m.t === 'refus' && L.etat === 'salon') { L.refus = propre(m.x); return salon(); }
    if (m.t === 'salon' && L.etat === 'salon') { const x = JSON.stringify(m); if (x !== L.dernier) { L.dernier = x; L.refus = null; L.liste = m.liste.map(propre); salon(); } return; }
    if (m.t === 'avis' && actif()) { if (L.act?.t === 'avis') L.act = null; return montreAvis(m.a); }
    if (m.t !== 'etat') return;
    const repondu = L.act && m.fait === L.act.i; if (repondu) L.act = null;
    bandeau(); if (L.v && m.v <= L.v && m.G.partie === G?.partie) { if (repondu && U.envoi) { U = {}; dessine(); } return; }
    const av = G, premier = L.etat !== 'jeu', change = !av || av.partie !== m.G.partie || av.manche !== m.G.manche; L.etat = 'jeu'; L.v = m.v; L.absents = m.absents;
    const memeTour = !change && av.r.seq === m.G.r.seq; G = m.G; G.noms = G.noms.map(propre); moi = m.moi; voile = -1; if (!memeTour || repondu) if (!memeTour || U.envoi) U = {};
    retiens(); if (premier) { son('distribue'); return entreEnJeu(m.moi); }
    if (change) { ferme(); vu = G.r.seq; son('distribue'); }
    if (memeTour && Plateau.bouge) return;
    anime(() => { if (G?.scores && !(av?.scores && !change)) finDeManche(); });
  };
  const demande = x => { L.act = { ...x, i: alea(8) }; const i = L.act.i; salue(); setTimeout(() => { if (L?.act?.i === i) salue(); }, 1500); };

  const quitte = () => { if (!L) return; if (L.lien) { if (!L.hote) L.lien.envoie('h', { t: 'part', id: S.id }); if (L.etat === 'jeu') { retiens(); if (S.ligne) S.ligne.t = 0; } else if (L.hote) S.ligne = null; const l = L.lien; setTimeout(() => l.ferme(), 600); clearInterval(L.bat); } clearTimeout(minuteur); L = null; garde(); veille?.release?.(); veille = null; $('bandeau').hidden = true; };
  const reprend = () => {
    const x = S.ligne; if (!x) return; S.ligne = null;
    L = { hote: x.hote, code: x.code, nom: propre(S.noms[0]), gens: x.gens.map(g => ({ ...g, vu: Date.now() })), etat: x.hote && !x.salon ? 'jeu' : 'salon', on: false, v: x.hote ? Math.max(Date.now() / 1000 | 0, (x.v || 0) + 1) : 0 }; branche();
    if (x.hote && !x.salon) { G = x.G; entreEnJeu(0); if (G.scores) scores(); } else salon();
  };
  const envoieLien = b => envoie('Rejoins ma partie Au Bercail !', adresse(), b);
  const retour = () => { if (L?.lien && document.visibilityState === 'visible') { L.lien.reveille(); if (!L.hote) salue(); eveil(); } };
  document.addEventListener('visibilitychange', retour); addEventListener('pageshow', retour); addEventListener('online', retour);
  return { actif, invite, absent, cree, saisie, entre, demarre, diffuse, demande, quitte, reprend, envoieLien };
})();
