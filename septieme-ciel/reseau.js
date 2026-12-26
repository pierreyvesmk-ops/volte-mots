// Liaison entre les téléphones par des relais MQTT publics et gratuits.
// Les messages sont chiffrés (AES-GCM) avec une clé tirée du code de la partie : le relais ne lit pas les cartes.
// Chaque message part sur tous les relais joignables ; les doublons sont écartés à l'arrivée.
const Reseau = (() => {
  const RELAIS = location.hostname === 'localhost'
    ? [8899, 8898, 8897].map(p => 'ws://localhost:' + p)
    // Le premier passe par le port 443, comme un site ordinaire : les Wi-Fi d'hôtel ou de stade ferment souvent les autres.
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
    let ws, ne = 0, tampon = new Uint8Array(0), pret = false, ferme = false, attente = 1000, vie = 0, battement, relance, garde;
    const lit = () => {
      for (;;) {
        if (tampon.length < 2) return;
        let n = 0, m = 1, i = 1, x;
        do { if (i >= tampon.length) return; x = tampon[i++]; n += (x & 127) * m; m *= 128; } while (x & 128);
        if (tampon.length < i + n) return;
        const type = tampon[0] >> 4, c = tampon.slice(i, i + n); tampon = tampon.slice(i + n);
        if (type === 2) { if (c[1]) { ws.close(); return; } envoie(paquet(0x82, new Uint8Array([0, 1, ...texte(sujet), 0]))); }
        else if (type === 9) { if (c[2] === 128) { ws.close(); return; } pret = true; attente = 1000; clearTimeout(garde); etat(); }
        else if (type === 3) recu(c.slice(2 + (c[0] << 8 | c[1])));
      }
    };
    const envoie = d => { try { if (ws?.readyState === 1) ws.send(d); } catch {} };
    const ouvre = () => {
      clearTimeout(relance); clearTimeout(garde);
      const vieux = ws; ws = null; pret = false; try { vieux?.close(); } catch {}
      let w; try { w = ws = new WebSocket(url, 'mqtt'); } catch { return; }
      w.binaryType = 'arraybuffer'; ne = Date.now(); tampon = new Uint8Array(0);
      const perdu = () => { if (ws !== w) return; clearTimeout(garde); ws = null; pret = false; etat(); try { w.close(); } catch {} if (!ferme) { relance = setTimeout(ouvre, attente); attente = Math.min(attente * 2, 15000); } };
      garde = setTimeout(perdu, 9000);
      w.onopen = () => envoie(paquet(0x10, new Uint8Array([...texte('MQTT'), 4, 2, 0, 60, ...texte('mp' + Math.random().toString(36).slice(2, 14))])));
      w.onmessage = e => { if (ws !== w) return; vie = Date.now(); const a = new Uint8Array(e.data), t = new Uint8Array(tampon.length + a.length); t.set(tampon); t.set(a, tampon.length); tampon = t; lit(); };
      w.onclose = perdu;
    };
    battement = setInterval(() => { if (!pret) return; if (Date.now() - vie > 55000) return ouvre(); envoie(paquet(0xC0, [])); }, 20000);
    // Retour au premier plan : la liaison peut être morte sans que le téléphone le dise.
    const reveille = () => { attente = 1000; if (!pret) { if (!ws || Date.now() - ne > 4000) ouvre(); return; } const t = Date.now(); envoie(paquet(0xC0, [])); setTimeout(() => { if (!ferme && pret && vie < t) ouvre(); }, 4000); };
    ouvre();
    return { get pret() { return pret; }, reveille, publie: (s, d) => { if (pret) { const t = texte(s), p = new Uint8Array(t.length + d.length); p.set(t); p.set(d, t.length); envoie(paquet(0x30, p)); } },
      ferme: () => { ferme = true; clearInterval(battement); clearTimeout(relance); clearTimeout(garde); try { ws?.close(); } catch {} } };
  };

  const ouvre = (code, moi, recu, etat) => {
    const vus = new Set(); let clients = [], cle, base, clos = false, fileE = Promise.resolve(), fileR = Promise.resolve();
    (async () => {
      cle = await crypto.subtle.importKey('raw', await hache('main-pleine-cle-' + code), 'AES-GCM', false, ['encrypt', 'decrypt']);
      base = 'main-pleine/' + Array.from(new Uint8Array(await hache('main-pleine-salon-' + code)).slice(0, 12), x => x.toString(16).padStart(2, '0')).join('');
      if (clos) return;
      clients = RELAIS.map(u => client(u, base + '/' + moi, d => { fileR = fileR.then(() => ouvrePli(d)).catch(() => {}); }, () => etat(clients.filter(c => c.pret).length)));
    })();
    const ouvrePli = async d => {
      const m = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, cle, d.slice(12))));
      if (clos || vus.has(m.i)) return;
      vus.add(m.i); if (vus.size > 400) vus.delete(vus.values().next().value);
      recu(m.m);
    };
    return {
      envoie: (a, m) => { fileE = fileE.then(async () => {
        if (!clients.some(c => c.pret)) return;
        const iv = crypto.getRandomValues(new Uint8Array(12)), i = Math.random().toString(36).slice(2);
        const x = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cle, enc.encode(JSON.stringify({ i, m }))));
        const d = new Uint8Array(12 + x.length); d.set(iv); d.set(x, 12);
        clients.forEach(c => c.publie(base + '/' + a, d));
      }).catch(() => {}); },
      reveille: () => clients.forEach(c => c.reveille()),
      ferme: () => { clos = true; clients.forEach(c => c.ferme()); }
    };
  };
  return { ouvre, total: RELAIS.length };
})();
