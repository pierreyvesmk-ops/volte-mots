# Aide kiné
Boîte à outils pour kiné du sport, sans dépendance : `index.html` s'ouvre tel quel.
- `calculs.js` : calculs purs (1RM, disques, plans de séance). `noyau.js` : réglages enregistrés (`aide-kine-1`), sons, écran allumé, composants. `app.js` : onglets.
- Un fichier par outil : `metronome.js`, `tempo.js`, `force.js` (1RM), `timer.js`. Pour en ajouter un : `OUTILS.push({ id, nom, couleur, icone, html, monte })`, puis le citer dans `index.html` et `sw.js`.
- Polices : Barlow et Barlow Condensed, sous licence SIL Open Font License 1.1.
