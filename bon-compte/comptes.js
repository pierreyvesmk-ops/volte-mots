// Calculs purs, tous les montants en centimes entiers. Aucun accès à la page : testé avec Node.
const Comptes = (() => {
  const entier = x => Math.round(+x) || 0;
  const hache = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  // Part de chacun. Les centimes qui ne tombent pas juste tournent d'une dépense à l'autre pour ne pas viser toujours la même personne.
  const parts = d => {
    if (d.parts) return Object.fromEntries(Object.entries(d.parts).map(([m, c]) => [m, entier(c)]).filter(([, c]) => c));
    const pour = [...new Set(d.pour || [])].sort(), n = pour.length, total = entier(d.m); if (!n) return {};
    const base = Math.floor(total / n), reste = total - base * n, debut = hache(d.id) % n;
    return Object.fromEntries(pour.map((m, i) => [m, base + ((i - debut + n) % n < reste ? 1 : 0)]));
  };
  // Positif : on lui doit de l'argent. Négatif : il en doit.
  const soldes = depenses => {
    const s = {};
    for (const d of depenses) { const p = parts(d); let t = 0; for (const [m, c] of Object.entries(p)) { s[m] = (s[m] || 0) - c; t += c; } s[d.par] = (s[d.par] || 0) + t; }
    return s;
  };
  // Remboursements : d'abord les paires qui s'annulent exactement, puis le plus gros débiteur vers le plus gros créancier.
  const virements = s => {
    const l = Object.entries(s).filter(([, c]) => c).sort(([a], [b]) => a < b ? -1 : 1), r = [];
    const doit = l.filter(x => x[1] < 0).map(([m, c]) => [m, -c]), recoit = l.filter(x => x[1] > 0).map(x => [...x]);
    const verse = (a, b) => { const c = Math.min(a[1], b[1]); if (c) r.push({ de: a[0], a: b[0], m: c }); a[1] -= c; b[1] -= c; };
    for (const a of doit) { const b = recoit.find(x => x[1] && x[1] === a[1]); if (b) verse(a, b); }
    for (;;) { const max = t => t.reduce((x, y) => y[1] > (x ? x[1] : 0) ? y : x, null), a = max(doit), b = max(recoit); if (!a || !b) return r; verse(a, b); }
  };
  // « 12,5 », « 1 234.50 € » vers des centimes ; null si ce n'est pas un montant.
  const lit = t => { const s = String(t).replace(/[\s\u00a0\u202f€$£]|CHF/gi, '').replace(',', '.'); return /^\d{1,7}(\.\d{0,2})?$|^\.\d{1,2}$/.test(s) ? Math.round(parseFloat(s) * 100) : null; };
  return { parts, soldes, virements, lit, hache };
})();
if (typeof module !== 'undefined') module.exports = Comptes;
