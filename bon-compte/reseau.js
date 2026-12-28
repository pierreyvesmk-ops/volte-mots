// Liaison entre les téléphones par des relais MQTT publics et gratuits (client repris de Quinte Folle).
// L'état du groupe est chiffré (AES-GCM) avec une clé tirée du code du groupe : le relais ne lit rien.
// Il est publié « conservé » : le relais garde la dernière version pour les téléphones qui se connectent plus tard.
const Reseau = (() => {
  const RELAIS = location.hostname === 'localhost'
    ? [8899, 8898].map(p => 'ws://localhost:' + p)
    : ['wss://mqtt.eclipseprojects.io/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
  const enc = new TextEncoder(), dec = new TextDecoder();
  const hache = t => crypto.subtle.digest('SHA-256', enc.encode(t));
  const texte = t => { const b = enc.encode(t); return [b.length >> 8, b.length & 255, ...b]; };
  const paquet = (type, corps) => {
    const l = []; let n = corps.length;
    do { let x = n % 128; n = n / 128 | 0; if (n) x |= 128; l.push(x); } while (n);
    const p = new Uint8Array(1 + l.length + corps.length); p[0] = type; p.set(l, 1); p.set(corps, 1 + l.length); return p;
  };
  // Client MQTT 3.1.1 réduit au strict nécessaire (qualité de service 0).
  const client = (url, sujet, recu, etat) => {
    let ws, ne = 0, tampon = new Uint8Array(0), pret = false, ferme = false, attente = 1000, vie = 0, relance, garde;
    const envoie = d => { try { if (ws?.readyState === 1) ws.send(d); } catch {} };
    const lit = () => {
      for (;;) {
        if (tampon.length < 2) return;
        let n = 0, m = 1, i = 1, x;
        do { if (i >= tampon.length) return; x = tampon[i++]; n += (x & 127) * m; m *= 128; } while (x & 128);
        if (tampon.length < i + n) return;
        const type = tampon[0] >> 4, c = tampon.slice(i, i + n); tampon = tampon.slice(i + n);
        if (type === 2) { if (c[1]) { ws?.close(); return; } envoie(paquet(0x82, new Uint8Array([0, 1, ...texte(sujet), 0]))); }
        else if (type === 9) { if (c[2] === 128) { ws?.close(); return; } pret = true; attente = 1000; clearTimeout(garde); etat(true); }
        else if (type === 3) recu(c.slice(2 + (c[0] << 8 | c[1])));
      }
    };
    const ouvre = () => {
      clearTimeout(relance); clearTimeout(garde);
      const vieux = ws; ws = null; if (pret) { pret = false; etat(false); } try { vieux?.close(); } catch {}
      let w; try { w = ws = new WebSocket(url, 'mqtt'); } catch { return; }
      w.binaryType = 'arraybuffer'; ne = Date.now(); tampon = new Uint8Array(0);
      const perdu = () => { if (ws !== w) return; clearTimeout(garde); ws = null; pret = false; etat(false); try { w.close(); } catch {} if (!ferme) { relance = setTimeout(ouvre, attente); attente = Math.min(attente * 2, 30000); } };
      garde = setTimeout(perdu, 9000);
      w.onopen = () => envoie(paquet(0x10, new Uint8Array([...texte('MQTT'), 4, 2, 0, 60, ...texte('bc' + Math.random().toString(36).slice(2, 14))])));
      w.onmessage = e => { if (ws !== w) return; vie = Date.now(); const a = new Uint8Array(e.data), t = new Uint8Array(tampon.length + a.length); t.set(tampon); t.set(a, tampon.length); tampon = t; lit(); };
      w.onclose = perdu;
    };
    const battement = setInterval(() => { if (!pret) return; if (Date.now() - vie > 55000) return ouvre(); envoie(paquet(0xC0, [])); }, 20000);
    // Retour au premier plan : la liaison peut être morte sans que le téléphone le dise.
    const reveille = force => { attente = 1000; if (force) return ouvre(); if (!pret) { if (!ws || Date.now() - ne > 4000) ouvre(); return; } const t = Date.now(); envoie(paquet(0xC0, [])); setTimeout(() => { if (!ferme && pret && vie < t) ouvre(); }, 4000); };
    ouvre();
    return { get pret() { return pret; }, reveille, publie: d => { const t = texte(sujet), p = new Uint8Array(t.length + d.length); p.set(t); p.set(d, t.length); envoie(paquet(0x31, p)); },
      ferme: () => { ferme = true; clearInterval(battement); clearTimeout(relance); clearTimeout(garde); try { ws?.close(); } catch {} } };
  };

  // lis() rend l'état local en texte ; recu(texte) fusionne celui d'un autre ; statut('ok' | 'envoi' | 'hors') pour l'affichage.
  const ouvre = (code, { lis, recu, statut }) => {
    let cle, clos = false, minuteur, liens = [];
    const dit = () => { const s = lis(), p = liens.filter(l => l.c.pret); if (!clos) statut(!p.length ? 'hors' : p.some(l => l.vu === s) ? 'ok' : 'envoi'); };
    // Chaque relais doit détenir le même état que nous. L'écho de notre propre envoi sert d'accusé de réception.
    const equilibre = async () => {
      clearTimeout(minuteur); minuteur = null; if (clos || !cle) return;
      const s = lis(), t = Date.now(); let encore = 0;
      const l = liens.filter(l => l.c.pret && l.vu !== s && s !== '{}');
      for (const x of l) { const dus = Math.max(x.libre, x.texte === s ? x.essai + x.delai : 0); if (dus > t) encore = encore ? Math.min(encore, dus) : dus; else x.go = true; }
      const go = l.filter(x => x.go);
      if (go.length) {
        go.forEach(x => { x.go = false; x.delai = x.texte === s ? Math.min(x.delai * 2, 120000) : 5000; x.texte = s; x.essai = t; });
        const iv = crypto.getRandomValues(new Uint8Array(12)), x = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cle, enc.encode(s)));
        const d = new Uint8Array(12 + x.length); d.set(iv); d.set(x, 12); if (clos) return;
        go.forEach(l => l.c.publie(d)); encore = encore ? Math.min(encore, t + 5000) : t + 5000;
      }
      dit(); if (encore && !minuteur) minuteur = setTimeout(equilibre, Math.max(100, encore - Date.now()));
    };
    const bientot = ms => { clearTimeout(minuteur); minuteur = setTimeout(equilibre, ms); };
    (async () => {
      cle = await crypto.subtle.importKey('raw', await hache('bon-compte-cle-' + code), 'AES-GCM', false, ['encrypt', 'decrypt']);
      const sujet = 'bon-compte/' + Array.from(new Uint8Array(await hache('bon-compte-salon-' + code)).slice(0, 16), x => x.toString(16).padStart(2, '0')).join('');
      if (clos) return;
      liens = RELAIS.map(u => { const l = { vu: null, libre: 0, texte: null, essai: 0, delai: 5000 };
        l.c = client(u, sujet, async d => {
          let s; try { s = dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, cle, d.slice(12))); } catch { return; }
          if (clos) return; l.vu = s; l.libre = 0; recu(s); dit(); if (liens.some(x => x.vu !== lis())) bientot(200 + Math.random() * 600);
        }, pret => { l.vu = null; l.texte = null; l.libre = Date.now() + 1500; dit(); if (pret) bientot(1600); }); // le temps de recevoir la version conservée avant d'écrire
        return l; });
    })();
    return { change: () => { dit(); bientot(250); }, reveille: force => liens.forEach(l => l.c.reveille(force)), ferme: () => { clos = true; clearTimeout(minuteur); liens.forEach(l => l.c.ferme()); } };
  };
  return { ouvre };
})();
