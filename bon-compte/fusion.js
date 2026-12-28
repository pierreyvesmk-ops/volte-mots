// État d'un groupe : un dictionnaire de fiches datées. Deux téléphones qui fusionnent les mêmes fiches, dans n'importe quel ordre, arrivent au même résultat.
const Fusion = (() => {
  const range = o => Array.isArray(o) ? o.map(range) : o && typeof o === 'object' ? Object.fromEntries(Object.keys(o).sort().map(k => [k, range(o[k])])) : o;
  const canon = e => JSON.stringify(range(e));
  const valide = (k, f) => /^(g|[mad]:.{1,80})$/.test(k) && f && typeof f === 'object' && !Array.isArray(f) && Number.isFinite(f.t);
  const gagne = (a, b) => !b || a.t > b.t || (a.t === b.t && canon(a) > canon(b));
  const fusionne = (e, autre) => { let n = 0; if (autre && typeof autre === 'object') for (const [k, f] of Object.entries(autre)) if (valide(k, f) && gagne(f, e[k])) { e[k] = f; n++; } return n; };
  const heure = e => { let t = Date.now(); for (const f of Object.values(e)) if (f.t >= t) t = f.t + 1; return t; };
  return { canon, fusionne, heure };
})();
if (typeof module !== 'undefined') module.exports = Fusion;
