// Règles de Trois Petits Tours (celles du Time's Up), sans affichage.
// Les mêmes cartes servent aux trois tours. Une carte trouvée vaut un point. G.phase : pret, jeu, bilan, tour, fin.
const Tours = {
  TOURS: [
    { nom: 'On décrit', regle: 'Parlez autant que vous voulez, sans dire un mot de la carte ni de la même famille. Interdit de passer.' },
    { nom: 'Un seul mot', regle: 'Un seul mot par carte, et une seule réponse de l’équipe. On peut passer.' },
    { nom: 'On mime', regle: 'Plus un mot : des gestes et des bruitages. Une seule réponse de l’équipe. On peut passer.' }
  ],
  nouvelle: (noms, cartes, reserve, sec) => ({ noms, sec, cartes: [...cartes], reserve: [...reserve], pioche: melange(cartes), tour: 0, qui: hasard(noms.length), pts: noms.map(() => [0, 0, 0]), phase: 'pret', vues: [], reste: sec * 1000 }),
  commence: G => { if (G.phase !== 'pret') return false; G.phase = 'jeu'; G.vues = []; G.reste = G.sec * 1000; G.faute = false; },
  trouve: G => { if (G.phase !== 'jeu') return false; G.vues.push({ c: G.pioche.shift(), ok: true }); if (!G.pioche.length) G.phase = 'bilan'; },
  // Passer n'existe pas au premier tour. La carte ne revient pas avant le prochain joueur.
  passe: G => { if (G.phase !== 'jeu' || !G.tour) return false; G.vues.push({ c: G.pioche.shift(), ok: false }); if (!G.pioche.length) G.phase = 'bilan'; },
  // Au premier tour, une faute arrête le tour de parole ; une carte que personne ne connaît peut être remplacée.
  faute: G => { if (G.phase !== 'jeu' || G.tour) return false; G.faute = true; Tours.stop(G); },
  remplace: G => { if (G.phase !== 'jeu' || G.tour || !G.reserve.length) return false; const n = G.reserve.pop(); G.cartes[G.cartes.indexOf(G.pioche[0])] = n; G.pioche[0] = n; },
  stop: G => { if (G.phase !== 'jeu') return false; G.reste = 0; G.vues.push({ c: G.pioche.shift(), ok: false, fin: !G.faute }); G.phase = 'bilan'; },
  corrige: (G, i) => { if (G.phase !== 'bilan' || !G.vues[i]) return false; G.vues[i].ok = !G.vues[i].ok; },
  valide: G => {
    if (G.phase !== 'bilan') return false;
    G.pts[G.qui][G.tour] += G.vues.filter(x => x.ok).length;
    G.pioche = melange([...G.pioche, ...G.vues.filter(x => !x.ok).map(x => x.c)]); G.vues = []; G.qui = (G.qui + 1) % G.noms.length;
    G.phase = G.pioche.length ? 'pret' : G.tour === 2 ? 'fin' : 'tour';
  },
  suite: G => { if (G.phase !== 'tour') return false; G.tour++; G.pioche = melange(G.cartes); G.phase = 'pret'; },
  totaux: G => G.pts.map(somme)
};
