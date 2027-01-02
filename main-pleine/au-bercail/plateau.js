// Dessin du plateau : une boucle qui épouse la forme de l'écran, le siège « moi » toujours en bas.
const TEINTES = [['#e5383b', '#ff9ec4'], ['#2454d6', '#6fd0ff'], ['#ffc917', '#f97b16'], ['#33363f', '#ffffff']];
const NOMS_EQ = ['Rouge et rose', 'Bleu et ciel', 'Jaune et orange', 'Noir et blanc'];
const teinte = (n, j) => TEINTES[j % (n / 2)][j < n / 2 ? 0 : 1];
// Un mouton de rayon 10 environ, centré en 0,0. Tête claire pour le premier de l'équipe, foncée pour le second.
const mouton = (c, clair, pieu) => { const f = clair ? '#fff3df' : '#22252c', y = clair ? '#22252c' : '#fff'; return `${pieu ? '<path d="M-14-9V13M14-9V13M-14-3H14M-14 8H14" stroke="#10231d" stroke-width="6" stroke-linecap="round"/><path d="M-14-9V13M14-9V13M-14-3H14M-14 8H14" stroke="#c98b4b" stroke-width="3.2" stroke-linecap="round"/>' : ''}<use href="#laine" fill="${c}" stroke="#10231d" stroke-width="1.7"/><path d="M-5.4 0Q-9.6-1.6-9.2 2.2Q-7 3.8-4.8 2.4ZM5.4 0Q9.6-1.6 9.2 2.2Q7 3.8 4.8 2.4Z" fill="${f}" stroke="#10231d" stroke-width="1"/><ellipse cy="3.4" rx="5" ry="5.8" fill="${f}" stroke="#10231d" stroke-width="1.2"/><circle cx="-2" cy="2.4" r="1.15" fill="${y}"/><circle cx="2" cy="2.4" r="1.15" fill="${y}"/>`; };

const Plateau = (() => {
  const svg = document.getElementById('plateau'); let D = null, pions = [], anim = 0, vus = -1, taille = '';
  const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
  // Géométrie : position et direction rentrante à la distance t le long du rectangle arrondi, depuis le milieu du bas, sens horaire.
  const geometrie = (W, H, G, moi) => {
    const N = M.tour(G), m = Math.max(10, Math.min(24, Math.min(.4 * 2 * (W + H) * .9 / N, 26)) * 2.05), w = W - 2 * m, h = H - 2 * m, R = Math.min(w, h) * .3;
    const a = w - 2 * R, b = h - 2 * R, q = Math.PI * R / 2, per = 2 * (a + b) + 4 * q, s = per / N;
    const seg = [[a / 2, 0], [q, 1], [b, 0], [q, 1], [a, 0], [q, 1], [b, 0], [q, 1], [a / 2, 0]];
    const pt = t => {
      t = (t % per + per) % per; let x = m + R + a / 2, y = m + h, d = Math.PI; // Direction de marche : vers la gauche.
      for (const [l, arc] of seg) {
        const u = Math.min(t, l);
        if (!arc) { x += Math.cos(d) * u; y += Math.sin(d) * u; } else { const n = d + Math.PI / 2, cx = x + Math.cos(n) * R, cy = y + Math.sin(n) * R, th = u / R; d += th; x = cx - Math.cos(d + Math.PI / 2) * R; y = cy - Math.sin(d + Math.PI / 2) * R; }
        t -= u; if (t <= 1e-9 && u < l + 1e-9) break;
      }
      return { x, y, d, nx: Math.cos(d + Math.PI / 2), ny: Math.sin(d + Math.PI / 2) };
    };
    const cases = M.serie(N).map(i => pt((i - moi * G.L) * s)), r = Math.min(s * .4, 24);
    const joueurs = M.serie(G.n).map(j => {
      const o = cases[M.depart(G, j)], e = Math.min(s, 56), vers = (u, v) => ({ x: o.x + o.nx * u * e + Math.cos(o.d) * v * e, y: o.y + o.ny * u * e + Math.sin(o.d) * v * e });
      // Dans les coins, l'enclos s'éloigne du chemin jusqu'à ne plus le toucher.
      const enclosA = u => M.serie(G.k).map(i => vers(u + (i >> 1) * 1.3, -1.75 - (i % 2) * 1.3)); let u = 1.75; while (u < 4 && enclosA(u).some(p => cases.some(c => Math.hypot(c.x - p.x, c.y - p.y) < 1.5 * e))) u += .15;
      return { base: M.serie(G.k).map(i => vers(1.12 + i, 0)), enclos: enclosA(u), nom: vers(1.75, 1.35), o, e };
    });
    return { W, H, s, r, cases, joueurs, N, n: G.n, k: G.k, L: G.L, moi };
  };
  const lieu = (c, z, p) => z === 0 ? D.joueurs[c].enclos[p] : z === 1 ? D.cases[p] : D.joueurs[c].base[p];
  const pos = (P, c, k) => { const m = P[c][k]; return m.z === 0 ? D.joueurs[c].enclos[k] : lieu(c, m.z, m.p); };
  const ech = () => D.r * 1.42 / 11.5;
  const pose = (g, x, y, z = 1) => g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(ech() * z).toFixed(3)})`);

  const fond = (G, noms) => {
    const f = D, l = [`<path d="M${f.cases.map(c => c.x.toFixed(1) + ' ' + c.y.toFixed(1)).join('L')}Z" fill="#8dcd62" stroke="#74b64a" stroke-width="${f.r * 2.5}" stroke-linejoin="round"/>`];
    f.cases.forEach((c, i) => { const j = i % f.L ? -1 : i / f.L; l.push(`<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${(j < 0 ? f.r : f.r * 1.22).toFixed(1)}" fill="${j < 0 ? '#f6ffe9' : teinte(f.n, j)}" ${j < 0 ? '' : 'stroke="#10231d" stroke-width="1.6"'}/>`);
      if (j >= 0) l.push(`<path d="M-3-4L3 0L-3 4" fill="none" stroke="${['#e5383b', '#2454d6', '#33363f'].includes(teinte(f.n, j)) ? '#fff' : '#10231d'}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" transform="translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) rotate(${(c.d * 180 / Math.PI).toFixed(0)}) scale(${(f.r / 8).toFixed(2)})"/>`); });
    f.joueurs.forEach((J, j) => {
      const t = teinte(f.n, j), a = J.base[0], b = J.base[f.k - 1], c = J.enclos[0], d = J.enclos[f.k - 1];
      l.push(`<path d="M${a.x} ${a.y}L${b.x} ${b.y}" stroke="#10231d" stroke-width="${f.r * 2.3 + 3}" stroke-linecap="round"/><path d="M${a.x} ${a.y}L${b.x} ${b.y}" stroke="${t}" stroke-width="${f.r * 2.3}" stroke-linecap="round"/>`);
      for (const x of J.base) l.push(`<circle cx="${x.x}" cy="${x.y}" r="${f.r * .8}" fill="${t === '#ffffff' ? '#b9cfa9' : '#f6ffe9'}"/>`);
      l.push(`<g id="enclos-${j}"><path d="M${J.enclos.length > 2 ? [J.enclos[0], J.enclos[1], J.enclos[3], J.enclos[2]].map(x => x.x + ' ' + x.y).join('L') + 'Z' : `${c.x} ${c.y}L${d.x} ${d.y}`}" fill="#6fae46" stroke="#6fae46" stroke-width="${f.r * 2.7}" stroke-linejoin="round" stroke-linecap="round"/></g>`);
    });
    svg.innerHTML = l.join('') + '<g id="centre"></g><g id="noms"></g><g id="marques"></g><g id="pions"></g><g id="dessus"></g>';
  };
  const etiquettes = noms => {
    const T = Math.max(11, Math.min(17, D.s * .62));
    document.getElementById('noms').innerHTML = D.joueurs.map((J, j) => {
      const o = J.o, fin = J.base[D.k - 1]; let x, y, anc = 'middle';
      if (Math.abs(o.ny) < .3) { x = o.x + o.nx * D.r * 1.9; anc = o.nx > 0 ? 'start' : 'end'; y = J.nom.y + (o.nx > 0 ? -T * .1 : T * .7); } // Sur les côtés : à côté du bercail.
      else { x = fin.x + (Math.abs(o.nx) > .3 ? o.nx * T : 0); y = fin.y + o.ny * (D.r * 1.4 + T * .75) + T * .35; // Ailleurs : au bout du bercail, assez loin des enclos.
        const l = noms[j].length * T * .3 + D.r * 1.4, h = T * .6 + D.r * 1.4, gene = () => D.joueurs.some(q => q.enclos.some(p => Math.abs(p.x - x) < l && Math.abs(p.y - y + T * .35) < h)); for (let i = 0; i < 12 && gene(); i++) { x += o.nx * T * .3; y += o.ny * T * .3; } }
      return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anc}" font-size="${T}" paint-order="stroke" stroke="#8dcd62" stroke-width="3">${noms[j]}</text>`; }).join('');
    // Un nom reste toujours à l'intérieur de la boucle.
    const m = D.cases.reduce((a, c) => Math.min(a, c.x), 1e9) + D.r * 1.7;
    for (const e of document.querySelectorAll('#noms text')) { const b = e.getBBox(), dx = Math.max(0, m - b.x) - Math.max(0, b.x + b.width - (D.W - m)); if (dx) e.setAttribute('x', +e.getAttribute('x') + dx); }
  };
  const place = P => { P.forEach((t, c) => t.forEach((m, k) => { const g = pions[c][k], p = pos(P, c, k); if (g.pieu !== m.pieu) { g.pieu = m.pieu; g.e.innerHTML = mouton(teinte(D.n, c), c < D.n / 2, m.pieu); } pose(g.e, p.x, p.y); g.x = p.x; g.y = p.y; })); };

  // Construit ou reconstruit si la taille, la partie ou le siège du bas ont changé.
  const prepare = (G, moi, noms) => {
    const b = svg.getBoundingClientRect(), W = Math.round(b.width), H = Math.round(b.height); if (!W || !H) return false;
    const cle = [W, H, G.partie, G.n, moi].join();
    if (cle !== taille) {
      taille = cle; cancelAnimationFrame(anim); anim = 0; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); D = geometrie(W, H, G, moi); fond(G, noms);
      const couche = document.getElementById('pions'); pions = G.r.P.map((t, c) => t.map((m, k) => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'g'); couche.append(e); return { e, pieu: -1 }; }));
    }
    etiquettes(noms); return true;
  };
  // Rejoue le dernier coup pas à pas, puis pose tout à sa place. Appelle fin() à la fin.
  const rejoue = (G, vitesse, son, fin) => {
    const d = G.r.dernier; cancelAnimationFrame(anim); anim = 0;
    if (!d || !d.avant || calme) { place(G.r.P); return fin(); }
    place(d.avant); const file = [];
    if (d.traces[0]?.saut) file.push(d.traces); else for (const t of d.traces) file.push([t]);
    let n = 0; const T = (d.traces[0]?.saut ? 520 : 135) * vitesse;
    const suivant = () => {
      const lot = file[n++]; if (!lot) { anim = 0; place(G.r.P); return fin(); }
      const t0 = performance.now(), pas = lot[0].l.length - 1; let fait = 0;
      for (const t of lot) { const g = pions[t.c][t.k]; g.e.parentNode.append(g.e); if (g.pieu) { g.pieu = 0; g.e.innerHTML = mouton(teinte(D.n, t.c), t.c < D.n / 2, 0); } }
      const image = t => {
        const u = Math.min(pas, (t - t0) / T), i = Math.min(pas - 1, Math.max(0, Math.floor(u))), v = Math.max(0, u - i), f = v * v * (3 - 2 * v);
        for (const x of lot) { const A = x.l[i][0] ? lieu(x.c, ...x.l[i]) : D.joueurs[x.c].enclos[x.k], B = lieu(x.c, ...x.l[i + 1]), h = Math.sin(Math.PI * v), haut = (x.saut ? 1.6 : .3) * D.s * h; pose(pions[x.c][x.k].e, A.x + (B.x - A.x) * f, A.y + (B.y - A.y) * f - haut, 1 + .14 * h); }
        while (fait < Math.floor(u)) { fait++; son('pas'); for (const x of lot) { for (const [q, c, k] of x.m) if (q === fait) { const g = pions[c][k], p = D.joueurs[c].enclos[k]; if (g.pieu) { g.pieu = -1; } pose(g.e, p.x, p.y); son('bee'); } if (x.l[fait][0] === 2 && x.l[fait - 1][0] === 1) son('rentre'); } }
        if (u >= pas) return suivant(); anim = requestAnimationFrame(image);
      };
      anim = requestAnimationFrame(image);
    };
    suivant();
  };
  // marques : [{ x, y, t }] avec t = 'peut' (mouton à toucher), 'pris' (choisi), 'but' (arrivée), 'autre' (autre arrivée), 'aie' (sera mangé)
  const marques = l => {
    const r = D.r, S = { peut: `r="${r * 1.85}" fill="#fff" fill-opacity=".85" stroke="#10231d" stroke-width="1.5"`, pris: `r="${r * 2.1}" fill="#ffd23f" stroke="#10231d" stroke-width="2.5"`, but: `r="${r * 1.3}" fill="#ffd23f" fill-opacity=".35" stroke="#10231d" stroke-width="3" stroke-dasharray="${r * .6} ${r * .42}"`, autre: `r="${r * 1.2}" fill="none" stroke="#10231d" stroke-width="2" stroke-dasharray="3 3"` };
    document.getElementById('marques').innerHTML = l.filter(m => m.t === 'peut' || m.t === 'pris').map(m => `<circle cx="${m.x}" cy="${m.y}" ${S[m.t]}/>`).join('');
    document.getElementById('dessus').innerHTML = l.filter(m => S[m.t] && m.t !== 'peut' && m.t !== 'pris').map(m => `<circle cx="${m.x}" cy="${m.y}" ${S[m.t]}/>`).join('') + l.filter(m => m.t === 'aie').map(m => `<g transform="translate(${m.x + r * .9} ${m.y - r * .9}) scale(${Math.max(1, r / 9)})"><circle r="6.5" fill="#d81e2c" stroke="#fff" stroke-width="1.5"/><path d="M-2.4-2.4L2.4 2.4M2.4-2.4L-2.4 2.4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g>`).join('');
  };
  const tour = l => D && D.joueurs.forEach((_, j) => { const p = document.querySelector(`#enclos-${j} path`), a = l.includes(j); p.setAttribute('fill', a ? '#fff6c2' : '#6fae46'); p.setAttribute('stroke', a ? '#fff6c2' : '#6fae46'); });
  const centre = h => { const g = document.getElementById('centre'); if (g) { const dedans = D.joueurs[0].e * (D.k + 1.1), l = Math.min(D.W - 2 * dedans, D.H - 2 * dedans), z = Math.max(.62, Math.min(2, l / 128)); g.setAttribute('transform', `translate(${D.W / 2} ${D.H / 2}) scale(${z.toFixed(2)})`); g.innerHTML = h; } };
  const touche = e => { const b = svg.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  return { svg, prepare, place, rejoue, marques, tour, centre, touche, pos, lieu: (c, z, p) => lieu(c, z, p), arrete: () => { cancelAnimationFrame(anim); anim = 0; taille = ''; }, get D() { return D; }, get bouge() { return !!anim; }, get vus() { return vus; }, set vus(v) { vus = v; } };
})();
