// Petits sons fabriqués à la volée, sans fichier audio.
const Sons = (() => {
  let A;
  const ctx = () => { try { A ||= new (window.AudioContext || window.webkitAudioContext)(); if (A.state !== 'running') A.resume(); } catch {} return A; };
  const souffle = (t, d, f, v) => {
    const a = A, b = a.createBuffer(1, a.sampleRate * d, a.sampleRate), x = b.getChannelData(0);
    for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 2;
    const s = a.createBufferSource(), q = a.createBiquadFilter(), g = a.createGain();
    s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; g.gain.value = v;
    s.connect(q).connect(g).connect(a.destination); s.start(a.currentTime + t);
  };
  const note = (t, d, fs, v, type = 'sine') => {
    const a = A, o = a.createOscillator(), g = a.createGain(), n = a.currentTime + t;
    o.type = type; fs.forEach(([k, f], i) => i ? o.frequency.exponentialRampToValueAtTime(f, n + k * d) : o.frequency.setValueAtTime(f, n));
    g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(v, n + d * .15); g.gain.setValueAtTime(v, n + d * .6); g.gain.exponentialRampToValueAtTime(.0001, n + d);
    o.connect(g).connect(a.destination); o.start(n); o.stop(n + d);
  };
  const jeu = {
    carte: () => souffle(0, .07, 1900, .5),
    ramasse: () => souffle(0, .2, 700, .35),
    distribue: () => { for (let i = 0; i < 9; i++) souffle(i * .055, .05, 2100, .3); },
    de: () => { for (let i = 0; i < 6; i++) souffle(i * .17, .05, 900 + i * 60, .6); },
    hurle: () => { const c = [[0, 260], [.25, 560], [.6, 590], [1, 300]]; note(0, 1.3, c, .22, 'triangle'); note(.04, 1.3, c.map(([k, f]) => [k, f * 2.01]), .05); },
    non: () => note(0, .16, [[0, 190], [1, 140]], .2, 'triangle'),
    tic: () => note(0, .07, [[0, 880]], .2, 'square'),
    gong: () => [0, .28, .56].forEach(t => { note(t, .5, [[0, 300], [1, 150]], .3, 'triangle'); souffle(t, .12, 500, .7); }),
    gagne: () => [392, 523, 659, 784].forEach((f, i) => note(i * .13, .3, [[0, f]], .16, 'triangle'))
  };
  return Object.fromEntries(Object.entries(jeu).map(([k, f]) => [k, () => { try { if (ctx()) f(); } catch {} }]));
})();
