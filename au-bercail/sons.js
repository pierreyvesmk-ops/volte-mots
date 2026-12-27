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
    pas: () => souffle(0, .035, 1100, .35),
    bee: () => { for (const [f, v] of [[430, .1], [860, .05], [1290, .03]]) note(0, .55, Array.from({ length: 12 }, (_, i) => [i / 11, f * (i % 2 ? 1.09 : .95) * (1 - i / 60)]), v, 'sawtooth'); },
    rentre: () => [523, 784].forEach((f, i) => note(i * .1, .22, [[0, f]], .14, 'triangle')),
    non: () => note(0, .16, [[0, 190], [1, 140]], .2, 'triangle'),
    gagne: () => [392, 523, 659, 784].forEach((f, i) => note(i * .13, .3, [[0, f]], .16, 'triangle'))
  };
  return Object.fromEntries(Object.entries(jeu).map(([k, f]) => [k, () => { try { if (ctx()) f(); } catch {} }]));
})();
