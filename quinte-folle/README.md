# Quinte Folle
Cinq jeux de cartes en une application, sans dépendance : `site/index.html` s'ouvre tel quel.
- `noyau.js` : outils communs, fin de partie. `app.js` : accueil, déroulement, compteur de points.
- `zou.js` (règles du Uno), `rien.js` (Skyjo), `woo.js` + `moteur.js` (Papayoo, moteur repris de Papawoo), `goutte.js` (6 qui prend), `marche.js` (Skip-Bo). `ciel.js` (Flip 7) n'est plus que dans son appli séparée.
- Tests : `tests/points.test.js` et `tests/regles.test.js` (Node), `tests/ecran.test.js` et `tests/defi.test.js` (Playwright), `tests/webkit.py` (moteur de Safari).
- L'application s'appelait Main Pleine : `main-pleine/` reste en ligne avec la même application, et les sauvegardes gardent la clé `main-pleine-1`.
- Jeu à distance (`reseau.js`, `Ligne` dans `app.js`) : quatre relais publics, dont un sur le port 443. Tests avec `tests/relais.js` (pertes, coupures, liaisons gelées) : `ligne`, `absent`, `invite` et `tard.test.js`.
