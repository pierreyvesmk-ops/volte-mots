// Rayons dans l'ordre d'un parcours de magasin. Chaque article : « emoji nom ».
const RAYONS = [
  ['Fruits et légumes', '🥕', '🍎 Pommes|🍌 Bananes|🍊 Oranges|🍋 Citrons|🍐 Poires|🍇 Raisin|🍓 Fraises|🫐 Myrtilles|🥝 Kiwis|🥑 Avocats|🍍 Ananas|🥭 Mangue|🍑 Pêches|🍉 Pastèque|🍈 Melon|🍅 Tomates|🥒 Concombre|🥒 Courgettes|🥕 Carottes|🥔 Pommes de terre|🍠 Patates douces|🧅 Oignons|🧄 Ail|🥬 Salade|🥬 Épinards|🥦 Brocoli|🥦 Chou-fleur|🫑 Poivrons|🍆 Aubergines|🍄 Champignons|🫛 Haricots verts|🌿 Persil|🌿 Basilic|🫚 Gingembre|🥬 Poireaux'],
  ['Boulangerie', '🥖', '🥖 Baguette|🍞 Pain|🍞 Pain de mie|🥐 Croissants|🥐 Brioche|🫓 Wraps|🍔 Pains burger'],
  ['Viandes et poissons', '🥩', '🍗 Poulet|🍗 Blancs de poulet|🥩 Steaks hachés|🥩 Bœuf|🍖 Porc|🦃 Dinde|🥓 Lardons|🥓 Bacon|🍖 Jambon|🌭 Saucisses|🌭 Saucisson|🐟 Saumon|🐟 Cabillaud|🐟 Thon|🦐 Crevettes|🌱 Tofu'],
  ['Frais et crèmerie', '🧀', '🥚 Œufs|🥛 Lait|🧈 Beurre|🥛 Crème fraîche|🥣 Yaourts|🥣 Skyr|🥣 Fromage blanc|🧀 Fromage|🧀 Fromage râpé|🧀 Mozzarella|🧀 Parmesan|🧀 Comté|🧀 Chèvre|🧀 Feta|🥣 Houmous|🥟 Pâte feuilletée'],
  ['Épicerie salée', '🍝', '🍝 Pâtes|🍚 Riz|🌾 Quinoa|🌾 Semoule|🫘 Lentilles|🫘 Pois chiches|🫘 Haricots rouges|🌽 Maïs|🥫 Sauce tomate|🥫 Thon en boîte|🥫 Ketchup|🥫 Moutarde|🥫 Mayonnaise|🫒 Huile d’olive|🫒 Olives|🧂 Sel|🧂 Poivre|🧂 Vinaigre|🥜 Cacahuètes|🍟 Chips|🥣 Soupe'],
  ['Petit-déjeuner et sucré', '🍫', '☕ Café|🍵 Thé|🥣 Céréales|🥣 Flocons d’avoine|🍓 Confiture|🍯 Miel|🍫 Chocolat|🍫 Pâte à tartiner|🥜 Beurre de cacahuète|🍪 Biscuits|🍪 Barres de céréales|🍚 Sucre|🌾 Farine|🧁 Levure|🥜 Amandes|🍎 Compotes'],
  ['Boissons', '🧃', '💧 Eau|🫧 Eau gazeuse|🧃 Jus d’orange|🧃 Jus de fruits|🥤 Coca|🥤 Sirop|🥛 Lait d’amande|🍺 Bière|🍷 Vin rouge|🥂 Vin blanc|🍾 Champagne'],
  ['Surgelés', '🧊', '🍕 Pizza|🍟 Frites|🍨 Glace|🥦 Légumes surgelés|🐟 Poisson pané|🧊 Glaçons'],
  ['Maison et entretien', '🧽', '🧻 Papier toilette|🧻 Essuie-tout|🧺 Lessive|🧴 Adoucissant|🧴 Liquide vaisselle|🧽 Éponges|🧽 Pastilles lave-vaisselle|🗑️ Sacs poubelle|🧹 Javel|🧻 Papier cuisson|🧻 Film alimentaire|🔋 Piles|💡 Ampoules'],
  ['Hygiène et santé', '🧴', '🪥 Dentifrice|🪥 Brosses à dents|🧴 Shampoing|🧼 Gel douche|🧼 Savon|🧴 Déodorant|🧴 Crème solaire|🪒 Rasoirs|🧻 Mouchoirs|☁️ Coton|💊 Paracétamol|🩹 Pansements'],
  ['Bébé et animaux', '🐾', '👶 Couches|👶 Lingettes|🍼 Lait infantile|👶 Petits pots|🐱 Croquettes chat|🐶 Croquettes chien|🐱 Litière'],
  ['Autres', '🛒', '']
].map(([nom, e, l], i) => ({ nom, e, articles: l.split('|').filter(Boolean).map(a => { const k = a.indexOf(' '); return { e: a.slice(0, k), n: a.slice(k + 1), r: i }; }) }));
const racine = n => String(n).toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').map(m => m.length > 3 ? m.replace(/[sx]$/, '') : m).join('-').slice(0, 60);
const CATALOGUE = RAYONS.flatMap(r => r.articles).map(a => ({ ...a, k: racine(a.n) })), INDEX = new Map(CATALOGUE.map(a => [a.k, a]));
// « tomates cerises » doit retrouver l'image des tomates : nom exact, sinon le plus long article dont le nom commence celui-ci.
const reconnait = n => { const k = racine(n); return INDEX.get(k) || CATALOGUE.filter(a => k.startsWith(a.k + '-')).sort((a, b) => b.k.length - a.k.length)[0] || { e: '🛒', r: RAYONS.length - 1, k }; };
const UNITES = 'kg|g|mg|l|cl|ml|x|paquets?|boites?|boîtes?|bouteilles?|packs?|sachets?|pots?|tranches?|barquettes?|briques?|bottes?|tubes?|rouleaux';
// « 2 kg de pommes », « lait x2 », « 6 œufs » : sépare la quantité du nom.
const decoupe = t => {
  t = t.trim().replace(/\s+/g, ' '); let m = t.match(new RegExp(`^(\\d+(?:[.,]\\d+)?(?:\\s?(?:${UNITES}))?)\\s+(?:de |d['’])?(.+)$`, 'i')), q = '', n = t;
  if (m) [, q, n] = m; else if ((m = t.match(new RegExp(`^(.+?)\\s+(?:[x×]\\s?(\\d+)|(\\d+(?:[.,]\\d+)?\\s?(?:${UNITES})))$`, 'i')))) { n = m[1]; q = m[2] || m[3]; }
  return { n: (n[0] || '').toUpperCase() + n.slice(1, 60), q: q.replace(/\s?x$/i, '') };
};
if (typeof module !== 'undefined') module.exports = { racine, reconnait, decoupe, CATALOGUE };
