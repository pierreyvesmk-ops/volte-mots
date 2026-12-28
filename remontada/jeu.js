{
const app=document.getElementById('app'),CLE='remontada-1';
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const vide=()=>({vue:'accueil',s:0,g:null,q:null,rep:null,txt:'',res:[],m:{},vu:{},f:{},niveau:'normal',son:true,ent:null,tab:null,noms:['Joueur 1','Joueur 2'],theme:'tout',raz:false,maj:0,efface:0});
let S=vide(),avant=null,fete='';

// --- Voix espagnole du téléphone ---
const synth=window.speechSynthesis;
const voix=()=>{try{const l=synth.getVoices().filter(v=>/^es/i.test(v.lang));return l.find(v=>/es.ES/i.test(v.lang))||l[0]}catch{return null}};
const dire=t=>{const v=voix();if(!v)return;try{synth.cancel();const u=new SpeechSynthesisUtterance(t);u.voice=v;u.lang=v.lang;u.rate=.88;synth.speak(u)}catch{}};
const HP='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const hp=(t,c='son')=>voix()?`<button class="${c}" data-a="dire" data-v="${esc(t)}" aria-label="Écouter">${HP}</button>`:'<span></span>';

// --- Progression : chaque élément monte de 0 à 4 ---
// Un élément au niveau 0 a été raté : c'est une dette, même dans une ancienne sauvegarde.
const dette=id=>S.f[id]||(S.m[id]===0?DETTE:0);
const aRevoir=()=>Object.keys(S.m).filter(i=>TOUT[i]&&dette(i)).length;
const outils=()=>({maitrise:id=>S.m[id]||0,dette,echu:id=>echu(S.m[id]||0,S.vu[id]||0,Date.now()),voix:S.son&&!!voix(),niveau:S.niveau,vus:Object.keys(S.m)});
const note=(id,bon)=>{const[n,d]=apres(S.m[id]||0,dette(id),bon);S.m[id]=n;if(d)S.f[id]=d;else delete S.f[id];S.vu[id]=Date.now()};
const acquis=()=>Object.keys(S.m).filter(i=>i[0]==='w'&&S.m[i]>=2).length;
const MAX=ETAPES.length*3;
const TOTAL=MOTS.flat().length;
const pl=(n,m)=>n+' '+m+(n>1?'s':'');

// --- Dessins ---
// Même tête que le logo (logo/logo.svg).
const tete=`<path d="M190 196C118 202 66 160 74 74 96 122 138 142 206 142ZM322 196C394 202 446 160 438 74 416 122 374 142 306 142Z" fill="#fff6e0"/>
<path d="M74 74C70 146 116 184 190 178L190 196C118 202 66 160 74 74ZM438 74C442 146 396 184 322 178L322 196C394 202 446 160 438 74Z" fill="#e9a94a"/>
<path d="M170 208C126 190 84 206 72 240 104 262 146 258 176 238ZM342 208C386 190 428 206 440 240 408 262 366 258 336 238Z" fill="#3a0d2e"/>
<path d="M160 212C138 210 112 218 100 236 122 244 146 242 166 230ZM352 212C374 210 400 218 412 236 390 244 366 242 346 230Z" fill="#d3203b"/>
<path d="M164 178C176 116 336 116 348 178 364 246 342 300 330 352 318 420 292 452 256 452 220 452 194 420 182 352 170 300 148 246 164 178Z" fill="#4b123b"/>
<path d="M256 131C310 131 342 148 348 178 364 246 342 300 330 352 318 420 292 452 256 452Z" fill="#350b2a"/>
<path d="M196 150C206 96 306 96 316 150 306 188 284 172 276 214 266 184 246 184 236 214 228 172 206 188 196 150Z" fill="#1f0518"/>
<path d="M172 236 240 268C238 292 190 292 172 236ZM340 236 272 268C274 292 322 292 340 236Z" fill="#fff"/>
<circle cx="214" cy="266" r="12" fill="#1f0518"/><circle cx="298" cy="266" r="12" fill="#1f0518"/>
<path d="M160 226 244 264M352 226 268 264" stroke="#1f0518" stroke-width="17" stroke-linecap="round"/>
<path d="M180 372C180 330 214 322 256 322 298 322 332 330 332 372 332 422 300 446 256 446 212 446 180 422 180 372Z" fill="#ffb39a"/>
<path d="M332 372C332 422 300 446 256 446 212 446 180 422 180 372 196 408 224 418 256 418 288 418 316 408 332 372Z" fill="#ea8468"/>
<ellipse cx="222" cy="366" rx="15" ry="19" transform="rotate(20 222 366)" fill="#350b2a"/><ellipse cx="290" cy="366" rx="15" ry="19" transform="rotate(-20 290 366)" fill="#350b2a"/>
<path d="M236 384C212 446 300 446 276 384" fill="none" stroke="#350b2a" stroke-width="22" stroke-linecap="round"/><path d="M236 384C212 446 300 446 276 384" fill="none" stroke="#ffc21a" stroke-width="13" stroke-linecap="round"/>`;
const ballon='<circle r="12" fill="#fff" stroke="#3a0d2e" stroke-width="2.5"/><path d="M0-5.5 5.2-1.7 3.2 4.4H-3.2L-5.2-1.7Z" fill="#3a0d2e"/><path d="M0-5.5V-11M5.2-1.7 10.6-3.4M3.2 4.4 6.4 9M-3.2 4.4-6.4 9M-5.2-1.7-10.6-3.4" stroke="#3a0d2e" stroke-width="2"/>';
const hero=`<svg class="hero" viewBox="0 0 400 270" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Un taureau footballeur frappe le ballon devant le soleil">
<defs><linearGradient id="so" x2="0" y2="1"><stop stop-color="#ff8a1f"/><stop offset="1" stop-color="#e8402f"/></linearGradient></defs>
<circle cx="200" cy="128" r="118" fill="url(#so)"/>
<path d="M-200 200C-120 150-60 172 0 160 50 150 70 176 120 172 190 166 230 140 290 158 340 172 380 146 420 154 480 160 540 150 620 190V270H-200Z" fill="#c9571d"/>
<path d="M-200 226C-60 196 60 212 200 206 330 200 460 200 620 226V270H-200Z" fill="#2f8f46"/><path d="M-200 246C0 224 300 224 620 246V270H-200Z" fill="#247a3a"/>
<ellipse cx="196" cy="252" rx="92" ry="8" fill="#17592a"/>
<g stroke-linecap="round" stroke-linejoin="round"><path d="M178 206 168 246" stroke="#350b2a" stroke-width="19"/><path d="M167 238 166 249H148" stroke="#fff" stroke-width="12" fill="none"/>
<path d="M222 204 256 214 278 200" stroke="#4b123b" stroke-width="19" fill="none"/><path d="M272 206 286 198 292 186" stroke="#fff" stroke-width="12" fill="none"/>
<path d="M158 142 122 166 108 146" stroke="#4b123b" stroke-width="17" fill="none"/><path d="M242 142 278 156 296 132" stroke="#4b123b" stroke-width="17" fill="none"/></g>
<path d="M154 130C176 120 224 120 246 130L238 200H162Z" fill="#d3203b"/><path d="M224 124 246 130 238 200H214Z" fill="#a9142c"/><path d="M160 194H240L244 216 206 218 200 206 194 218 156 216Z" fill="#fff"/>
<text x="198" y="190" text-anchor="middle" font-family="Bowlby,Impact" font-size="27" fill="#ffc21a">10</text>
<g transform="translate(200 88) rotate(-5) scale(.38) translate(-256 -262)" stroke-linejoin="round">${tete}</g><g transform="translate(330 164) scale(1.6) rotate(20)">${ballon}</g>
<path d="M303 190 312 180M300 176 309 170" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>`;
const X=p=>200+p*52;
const joueurs=(l,c)=>l.map(([x,y])=>`<path d="M${x-8} ${y-6}h16v5h-4v9h-8v-9h-4z" fill="${c}"/>`).join('');
const terrain=(p)=>`<svg viewBox="0 0 400 112" role="img" aria-label="Terrain : ballon ${p>0?'à '+(BUT-p)+' cran du but adverse':p<0?'à '+(BUT+p)+' cran de votre but':'au centre'}">
<rect width="400" height="112" fill="#2f8f46"/>${[0,2,4,6].map(i=>`<rect x="${18+i*52}" width="52" height="112" fill="#2a823f"/>`).join('')}
<g fill="none" stroke="#fff" stroke-width="2.5" opacity=".85"><rect x="18" y="6" width="364" height="100"/><path d="M200 6V106M18 28H62V84H18M382 28H338V84H382"/><circle cx="200" cy="56" r="24"/></g>
<path d="M4 38H18V74H4Z" fill="#ffc21a"/><path d="M382 38H396V74H382Z" fill="#fff"/>
${joueurs([[34,56],[96,28],[96,86],[160,90],[232,24]],'#d3203b')}${joueurs([[366,56],[304,26],[304,86],[252,90],[168,24]],'#fff')}
<g class="balle" id="balle" style="transform:translate(${X(avant??p)}px,56px)">${ballon}</g></svg>`;

// --- Écrans ---
const RES=r=>r?`<span class="res ${bareme(...r)===3?'v':bareme(...r)?'':'d'}">${r[0]}-${r[1]}</span>`:'<span class="res">à jouer</span>';
const suivant=()=>{const i=ETAPES.findIndex((_,i)=>!S.res[i]||bareme(...S.res[i])<3);return i<0?0:i};
const accueil=()=>{const c=classement(S.res),n=suivant(),e=ETAPES[n],enCours=S.g&&!fini(S.g);
return`<div class="g"><h1>La Remontada</h1>${hero}
<div class="pts"><span class="t">${c.pts}</span><b>${c.pts>1?'points':'point'} au championnat, sur ${MAX}</b><span>${c.v} V, ${c.n} N, ${c.d} D · ${pl(acquis(),'mot')} acquis sur ${TOTAL}</span></div></div><div class="d">
${enCours?`<button class="go" data-a="reprendre">Reprendre à ${ETAPES[S.g.s].ville}<small>${S.g.nous}-${S.g.eux}, ${minute(S.g)}e minute</small></button>`:`<button class="go" data-a="ville" data-v="${n}">Jouer à ${e.ville}<small>${e.theme}</small></button>`}
<div class="row"><button data-a="tirs">Tirs au but à deux</button><button data-a="entraine">Entraînement${aRevoir()?`<br><span class="sm">${aRevoir()} à revoir</span>`:''}</button></div>
<div class="carte regle"><p class="t">La règle</p><p>Vous êtes mené 0-1. Une bonne réponse fait avancer le ballon d’un cran, une erreur le fait reculer. Trois crans d’avance et c’est but. Victoire 3 points, nul 1, défaite 0. Vos erreurs reviennent plus souvent, jusqu’à ce qu’elles soient sues.</p></div></div>
<h2>Le calendrier</h2><ol class="liste">${ETAPES.map((e,i)=>`${i===SUITE?'<li><h2 class="suite">Kiné du sport et terrain</h2></li>':''}<li><button data-a="ville" data-v="${i}"><div><span class="t">${e.ville}</span>${e.theme}</div>${RES(S.res[i])}</button></li>`).join('')}</ol>
${enLigne&&!installee?'<button data-a="partage">Installer l’icône ou partager le jeu</button>':'<button data-a="partage">Partager le jeu</button>'}
<h2>Réglages</h2><p id="garde">${PHRASE[compte.etat]}</p><button data-a="reprise">Reprendre mon avancée ailleurs</button><p>Niveau</p><div class="row seg">${[['normal','Amateur'],['pro','Pro']].map(([v,t])=>`<button data-a="niveau" data-v="${v}" aria-pressed="${S.niveau===v}">${t}</button>`).join('')}</div>
<p class="sm">${S.niveau==='pro'?'Pro : plus de mots à écrire vous-même, et une erreur coûte deux crans.':'Amateur : surtout des choix multiples, et une erreur coûte un cran.'} Le niveau s’applique au prochain match.</p>
<p>Prononciation espagnole</p><div class="row seg">${[[1,'Avec le son'],[0,'Sans le son']].map(([v,t])=>`<button data-a="son" data-v="${v}" aria-pressed="${S.son==!!v}">${t}</button>`).join('')}</div>
${voix()?'':'<p class="sm">Aucune voix espagnole trouvée sur cet appareil : le jeu fonctionne sans les questions d’écoute.</p>'}
${S.raz?`<div class="carte"><p>Effacer tous vos points et vos mots acquis ? C’est définitif.</p><div class="row" style="margin-top:10px"><button data-a="raz" data-v="oui" style="background:var(--x);color:#fff">Tout effacer</button><button data-a="raz" data-v="non" style="background:var(--c)">Annuler</button></div></div>`:'<button class="lien" data-a="raz" data-v="?">Remise à zéro</button>'}`};
const retour='<button data-a="accueil">Accueil</button>';
const vestiaire=()=>{const e=ETAPES[S.s];return`<div class="top">${retour}<span>Match ${S.s+1} sur ${ETAPES.length}</span></div><h2>${e.ville}, ${e.theme.toLowerCase()}</h2>
<div class="g haute"><div class="carte regle"><p class="t">${e.regle[0]}</p><p>${e.regle[1]}</p></div>
<button class="go" data-a="coup">Coup d’envoi</button></div><div class="d haute"><p>Les mots du match, à relire avant d’entrer sur le terrain :</p>
<ul class="carte mots">${MOTS[S.s].map(m=>`<li><b lang="es">${esc(m.es)}</b><span>${esc(m.fr)}</span>${hp(m.es)}</li>`).join('')}</ul></div>`};

const CONSIGNE={es:'Que veut dire',fr:'Comment dit-on',ecoute:'Écoutez, puis choisissez le sens',article:'El ou la ?',trou:'Complétez',phrase:'Remettez la phrase en espagnol',tape:'Écrivez en espagnol'};
const corps=()=>{const q=S.q,x=TOUT[q.id],r=S.rep;let tete='',bas='';
if(q.k==='es')tete=`<span class="t" lang="es">${esc(x.es)}</span>`;
if(q.k==='fr'||q.k==='tape')tete=`<span class="t">${esc(x.fr)}</span>`;
if(q.k==='ecoute')tete=r?`<span class="t" lang="es">${esc(x.es)}</span>`:hp(x.es,'gros');
if(q.k==='article')tete=`<span class="t" lang="es"><i>${r?esc(q.ok):'&nbsp;'}</i> ${esc(x.es.slice(3))}</span><span>${esc(x.fr)}</span>`;
if(q.k==='trou')tete=`<span class="ph" lang="es">${esc(x.ph).replace('_',`<i>${r?esc(q.ok):'&nbsp;'}</i>`)}</span><span>${esc(x.fr)}</span>`;
if(q.k==='phrase')tete=`<span class="ph">${esc(x.fr)}</span>`;
if(q.opts&&q.k!=='phrase')bas=`<div class="opts${q.k==='trou'?' un':''}">${q.opts.map((o,i)=>`<button data-a="choix" data-v="${i}" ${r?'disabled':''} class="${r?o===q.ok?'bon':o===r.dit?'faux':'':''}">${esc(o)}</button>`).join('')}</div>`;
if(q.k==='phrase')bas=`<div class="ligne" lang="es">${q.mis.map((o,i)=>`<button data-a="ote" data-v="${i}" ${r?'disabled':''}>${esc(q.opts[o])}</button>`).join('')}</div>${r?'':`<div class="banc" lang="es">${q.opts.map((o,i)=>`<button data-a="pose" data-v="${i}" ${q.mis.includes(i)?'disabled':''}>${esc(o)}</button>`).join('')}</div><button class="go" data-a="valide" ${q.mis.length?'':'disabled'}>Valider</button>`}`;
if(q.k==='tape')bas=`<form id="f"><input id="rep" lang="es" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Votre réponse en espagnol" placeholder="Avec ou sans accents" value="${esc(S.txt)}" ${r?'disabled':''}>${r?'':'<button class="go" style="margin-top:12px">Valider</button>'}</form>`;
return`<div class="carte q"><span>${CONSIGNE[q.k]}</span>${tete}</div></div><div class="d">${bas}${r?avis():q.k==='tape'||q.k==='phrase'?'<button class="lien" data-a="passe">Je ne sais pas</button>':''}</div>`};
const modele=q=>{const x=TOUT[q.id];return q.k==='trou'?x.ph.replace('_',q.ok):x.es};
const avis=()=>{const q=S.q,x=TOUT[q.id],r=S.rep,es=modele(q);
const plus=q.k==='trou'?x.note:r.nuance==='accent'?'Accepté. Attention aux accents.':r.nuance==='faute'?'Accepté, à une lettre près.':q.k==='article'&&!/^l’/.test(x.fr)?'Le genre change du français à l’espagnol.':'';
return`<div class="avis ${r.bon?'':'faux'}" role="status"><p class="t">${r.titre}</p><div class="row"><p><b lang="es">${esc(es)}</b><br>${esc(x.fr)}</p><span style="flex:none">${hp(es)}</span></div>${plus?`<p class="sm">${plus}</p>`:''}<button class="go" data-a="suite" id="suite">Suite</button></div>`};
const match=()=>{const g=S.g,e=ETAPES[g.s];return`<div class="top">${retour}<span>${minute(g)}e minute</span></div>
<div class="g"><div class="tab"><div class="s"><span>Vous</span><span class="t">${g.nous} - ${g.eux}</span><span>${e.ville}</span></div>${terrain(S.rep?.ou??g.pos)}</div>${corps()}`};
const finMatch=()=>{const g=S.g,p=bareme(g.nous,g.eux),c=classement(S.res);return`<div class="g"><p class="c fin">Coup de sifflet final à ${ETAPES[g.s].ville}</p><p class="t c grand">${g.nous} - ${g.eux}</p><h2 class="c">${p===3?'¡Remontada!':p?'Match nul':'Défaite'}</h2>
<p class="c">${g.bon} ${g.bon>1?'bonnes réponses':'bonne réponse'} sur ${ACTIONS}</p></div><div class="d">
<div class="pts"><span class="t">+${p}</span><b>${p>1?'points':'point'} pour ce match</b><span>${c.pts} sur ${MAX} au championnat${p<3||c.pts?'. Seul votre meilleur résultat par ville compte.':''}</span></div>
${g.revoir.length?`<h2>À revoir</h2><ul class="carte mots">${g.revoir.map(id=>{const x=TOUT[id],es=x.es||x.ph.replace('_',x.ch[0]);return`<li><b lang="es">${esc(es)}</b><span>${esc(x.fr)}</span>${hp(es)}</li>`}).join('')}</ul>`:'<p class="c">Aucune erreur, bravo.</p>'}
<button class="go" data-a="${p===3?'prochain':'revanche'}">${p===3?'Match suivant':'Jouer la revanche'}</button>${retour}</div>`};
const entrainement=()=>{const e=S.ent;if(!e)return`<div class="top">${retour}</div><h2>Entraînement</h2><div class="carte"><p>L’entraînement reprend les mots et les phrases que vous avez ratés ou peu vus. Jouez d’abord un match pour en avoir à travailler.</p></div><button class="go" data-a="ville" data-v="${suivant()}">Aller au match</button>`;
if(e.t>=e.ids.length)return`<p class="c fin">Entraînement terminé</p><p class="t c grand">${e.bon}/${e.ids.length}</p><p class="c">${pl(acquis(),'mot')} acquis sur ${TOTAL}. Un mot est acquis après deux bonnes réponses de suite.</p><button class="go" data-a="entraine">Encore une série</button>${retour}`;
return`<div class="top">${retour}<span>Question ${e.t+1} sur ${e.ids.length}</span></div><div class="g"><div class="pts"><span class="t">${e.bon}</span><b>${e.bon>1?'bonnes réponses':'bonne réponse'}</b><span>Les erreurs d’abord, puis les plus fragiles</span></div>${corps()}`};
const prepa=()=>`<div class="top">${retour}</div><div class="g"><h2>Tirs au but</h2><p>Passez-vous le téléphone. Bonne réponse, but ; erreur, arrêt du gardien. Cinq tirs chacun, puis mort subite.</p></div><div class="d">
${[0,1].map(i=>`<label>${i?'Deuxième':'Premier'} tireur<input id="n${i}" maxlength="14" autocomplete="off" value="${esc(S.noms[i])}"></label>`).join('')}
<label>Thème<select id="theme"><option value="tout">Tout mélanger</option>${ETAPES.map((e,i)=>`<option value="${i}" ${S.theme==i?'selected':''}>${e.theme}</option>`).join('')}</select></label>
<button class="go" data-a="tire">Commencer</button></div>`;
const tirs=()=>{const b=S.tab,w=vainqueur(b.t),i=S.rep?b.qui:tireur(b.t),N=Math.max(5,...b.t.map(x=>x.length));
const but=x=>x.filter(Boolean).length;
const tableau=`<div class="tab"><div class="s"><span>${esc(S.noms[0])}</span><span class="t">${but(b.t[0])} - ${but(b.t[1])}</span><span>${esc(S.noms[1])}</span></div><div class="tirs" style="padding:0 14px 14px">${[0,1].map(j=>`<div class="${j===i&&w===null?'on':''}"><b>${esc(S.noms[j])}</b><span class="p">${[...Array(N)].map((_,k)=>k<b.t[j].length?`<span class="${b.t[j][k]?'o':'n'}">${b.t[j][k]?'✓':'✗'}</span>`:'<span></span>').join('')}</span></div>`).join('')}</div></div>`;
if(w!==null&&!S.rep)return`<p class="c fin">Fin de la séance</p><h2 class="c">${esc(S.noms[w])} gagne !</h2>${tableau}<div class="pts"><span class="t">${b.vic[0]} - ${b.vic[1]}</span><b>Séances gagnées</b><span>${esc(S.noms[0])} contre ${esc(S.noms[1])}</span></div><button class="go" data-a="tire">La revanche</button>${retour}`;
return`<div class="top">${retour}<span>${b.t[0].length>5||b.t[0].length===5&&b.t[1].length===5?'Mort subite':'Tir '+(b.t[i].length+(S.rep?0:1))+' sur 5'}</span></div><div class="g">${tableau}<h2 class="c">Au tour de ${esc(S.noms[i])}</h2>${corps()}`};
const VUES={accueil,vestiaire,match,fin:finMatch,entrainement,prepa,tirs};

// --- Affichage et sauvegarde ---
const garde=()=>{try{localStorage.setItem(CLE,JSON.stringify(S))}catch{}window.claude?.hot?.snapshot(()=>S)};
// Dans l'appli Claude, le stockage de la page peut être vidé à la fermeture : la progression va aussi sur le compte du joueur.
const compte={etat:'non',doc:null,lu:false,envoi:false,encore:false};
const envoie=async()=>{if(!compte.lu)return;if(compte.envoi){compte.encore=true;return}
compte.envoi=true;const t=JSON.stringify(S);let ok=true;
try{await compte.doc.set({json:t,maj:S.maj})}catch{ok=false}
compte.envoi=false;etat(ok?'oui':'echec');if(compte.encore){compte.encore=false;envoie()}};
const etat=e=>{compte.etat=e;const p=document.getElementById('garde');if(p)p.textContent=PHRASE[e]};
const PHRASE={attente:'Recherche de votre progression…',oui:'Votre progression est enregistrée sur votre compte Claude.',echec:'La progression n’a pas pu être enregistrée sur votre compte. Nouvel essai à la prochaine réponse.',non:'Votre progression est enregistrée sur cet appareil seulement.'};
// Lire avant d'écrire, pour ne jamais remplacer une progression par un jeu vide.
const relit=async()=>{if(!compte.doc)return;try{const s=await compte.doc.get();if(s.metadata?.fromCache&&!s.exists)throw 0;
const d=s.exists?JSON.parse(s.data().json):null,neuf=d&&(d.maj||0)>S.maj,points=JSON.stringify(S.res);
S={...vide(),...reunir(S,d)};if(!valable())S.vue='accueil';compte.lu=true;etat('oui');
if(neuf||S.vue==='accueil'&&JSON.stringify(S.res)!==points)montre();else garde();
if(S.maj&&!neuf&&(!d||d.maj!==S.maj))envoie()}catch{etat('echec')}};
const branche=async()=>{if(!window.claude?.use)return;etat('attente');
try{const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]),id=db&&user&&await user.id();if(!id)return etat('non');
compte.doc=db.doc('data/users/'+id+'/progression');await relit()}catch{etat('non')}};
const touche=()=>{S.maj=Date.now();garde();if(compte.lu)envoie();else relit()};
const valable=()=>VUES[S.vue]&&!(/match|tirs/.test(S.vue)&&!(S.q||S.vue==='tirs'&&S.tab))&&!(S.vue==='match'&&!S.g);
let vu='';
const montre=()=>{app.innerHTML=(VUES[S.vue]||accueil)().replace(/« /g,'«\u00a0').replace(/ ([»?!;:])/g,'\u00a0$1')+(fete?`<div class="but" aria-hidden="true">${fete}</div>`:'');fete='';
if(S.vue==='match'&&avant!==null){const p=S.rep?.ou??S.g.pos,b=document.getElementById('balle');avant=null;b.getBoundingClientRect();b.style.transform=`translate(${X(p)}px,56px)`}
const cle=[S.vue,S.q&&S.q.id,S.s].join();if(cle!==vu){vu=cle;scrollTo(0,0)}
if(S.rep)document.getElementById('suite')?.focus({preventScroll:true});else if(S.q?.k==='tape')document.getElementById('rep')?.focus({preventScroll:true});
garde()};
const pose=q=>{S.q=q;S.rep=null;S.txt='';if(q?.k==='ecoute')dire(TOUT[q.id].es)};

// --- Partager, installer, changer d'appareil ---
const ADRESSE='https://pierreyvesmk-ops.github.io/volte-mots/remontada/',enLigne=location.hostname.endsWith('.github.io');
const installee=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
const iphone=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
let info='',code='';
const copie=async(t,ok)=>{try{await navigator.clipboard.writeText(t);info=ok}catch{info='Copie impossible : appuyez longuement sur le texte pour le copier.'}};
const partage=()=>`<div class="top">${retour}</div><div class="g"><h2>Partager le jeu</h2><div class="carte c"><p>Vos amis scannent ce code avec leur appareil photo.</p><img class="qr" src="qr.svg" alt="QR code vers La Remontada"><p class="copiable sm">${ADRESSE}</p></div></div><div class="d">
<button class="go" data-a="envoyer">Envoyer le lien</button><p role="status">${info}</p>
${installee?'':`<h2>Installer l’icône</h2><ol class="carte etapes">${iphone||!enLigne?'<li>Ouvrez cette adresse dans Safari.</li><li>Touchez Partager, parfois rangé sous « ··· ».</li><li>Choisissez « Sur l’écran d’accueil », puis Ajouter.</li>':'<li>Ouvrez le menu du navigateur.</li><li>Choisissez « Ajouter à l’écran d’accueil » ou « Installer ».</li>'}</ol>`}</div>`;
const reprise=()=>`<div class="top">${retour}</div><h2>Reprendre ailleurs</h2><p>Ce code contient vos points et vos mots acquis. Collez-le dans La Remontada sur un autre appareil, ou dans l’icône installée, pour y retrouver votre avancée.</p>
<div class="carte"><p class="copiable" id="moncode">${versCode(S)}</p></div><button data-a="copiecode">Copier mon code</button>
<form id="fc"><label for="code">Coller un code</label><input id="code" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" value="${esc(code)}"><button class="go" style="margin-top:12px">Reprendre cette avancée</button></form><p role="status">${info}</p>`;
Object.assign(VUES,{partage,reprise});

// --- Répondre ---
const repond=(bon,dit,nuance)=>{if(S.rep||!S.q)return;const id=S.q.id;note(id,bon);let titre=bon?'Bonne réponse':'Raté',ou;
if(S.vue==='match'){avant=S.g.pos;const ev=action(S.g,id,bon);titre={avance:'Le ballon avance',recule:'Ballon perdu',but:'But pour vous !',encaisse:'But encaissé'}[ev];if(ev==='but'){fete='¡GOOOL!';ou=BUT}if(ev==='encaisse')ou=-BUT}
else if(S.vue==='entrainement'){if(bon)S.ent.bon++}
else if(S.vue==='tirs'){const b=S.tab;b.qui=tireur(b.t);b.t[b.qui].push(bon);titre=bon?'But !':'Arrêt du gardien';const w=vainqueur(b.t);if(w!==null)b.vic[w]++}
S.rep={bon,dit,nuance,titre,ou};if(S.son)dire(modele(S.q));montre()};
const tirage=()=>{const l=[...MOTS,...TROUS].flat().filter(x=>S.theme==='tout'||x.s==S.theme).map(x=>x.id).filter(i=>!S.tab.deja.includes(i));if(!l.length){S.tab.deja=[];return tirage()}
const id=l[Math.random()*l.length|0];S.tab.deja.push(id);pose(simple(id))};
const A={
partage(){info='';S.vue='partage'},reprise(){info=code='';S.vue='reprise'},
async envoyer(){if(navigator.share)try{await navigator.share({title:'La Remontada',text:'Un jeu pour apprendre l’espagnol',url:ADRESSE});return}catch(e){if(e.name==='AbortError')return}await copie(ADRESSE,'Lien copié.');montre()},
async copiecode(){await copie(versCode(S),'Code copié.');montre()},
accueil(){S.vue='accueil';S.raz=false},
ville(v){S.s=+v;S.vue='vestiaire'},
coup(){S.g=nouveauMatch(S.s,outils());S.vue='match';avant=null;pose(prochaine(S.g,outils()))},
reprendre(){S.vue='match';avant=null;S.s=S.g.s;const q=S.g.q;S.g.q=null;q?pose(q):pose(prochaine(S.g,outils()))},
suite(){if(S.vue==='match'){if(fini(S.g)){const g=S.g;S.res[g.s]=meilleur(S.res[g.s],[g.nous,g.eux]);S.vue='fin';S.q=S.rep=null}else pose(prochaine(S.g,outils()))}
else if(S.vue==='entrainement'){S.ent.t++;S.q=S.rep=null;if(S.ent.t<S.ent.ids.length)pose(question(S.ent.ids[S.ent.t],outils()))}
else{S.rep=null;if(vainqueur(S.tab.t)===null)tirage();else S.q=null}},
prochain(){S.g=null;S.s=suivant();S.vue='vestiaire'},revanche(){A.coup()},
entraine(){const ids=Object.keys(S.m).filter(i=>TOUT[i]).sort((a,b)=>dette(b)-dette(a)||S.m[a]-S.m[b]||S.vu[a]-S.vu[b]).slice(0,10);S.ent=ids.length?{ids,t:0,bon:0}:null;S.vue='entrainement';if(ids.length)pose(question(ids[0],outils()))},
tirs(){S.vue='prepa'},
tire(){const n=[0,1].map(i=>document.getElementById('n'+i)?.value.trim());if(n[0]!==undefined){const neuf=n.map((x,i)=>x||'Joueur '+(i+1));if(neuf.join('|')!==S.noms.join('|'))S.tab=null;S.noms=neuf;S.theme=document.getElementById('theme').value}
S.tab={t:[[],[]],qui:0,vic:S.tab?.vic||[0,0],deja:S.tab?.deja||[]};S.vue='tirs';tirage()},
choix(v){const o=S.q.opts[v];repond(o===S.q.ok,o);return 1},
pose(v){v=+v;if(!S.q.mis.includes(v))S.q.mis.push(v)},ote(v){S.q.mis.splice(+v,1)},
valide(){repond(ordre(S.q.mis.map(i=>S.q.opts[i]),TOUT[S.q.id]));return 1},passe(){repond(false);return 1},
dire(v){dire(v);return 1},niveau(v){S.niveau=v},son(v){S.son=v==='1'},
raz(v){if(v==='oui'){const{noms,niveau,son}=S;S={...vide(),noms,niveau,son,efface:Date.now()}}else S.raz=v==='?'}};
// Quitter un match garde la question en cours, pour la retrouver en reprenant.
const quitte=()=>{if(S.vue==='match'){if(S.rep){if(fini(S.g)){A.suite();return true}}else S.g.q=S.q}S.q=S.rep=null};
app.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a;
if(a==='accueil'&&quitte()){montre();touche();return}if(A[a](b.dataset.v)!==1)montre();if(a!=='dire')touche()});
app.addEventListener('submit',e=>{e.preventDefault();
if(e.target.id==='fc'){const d=deCode(code);if(d){d.efface=S.efface;for(const i in d.vu)d.vu[i]=S.efface||1;S={...S,...reunir({...S,maj:Date.now()},d)};info='';S.vue='accueil';montre();touche()}else{info='Ce code n’est pas valable. Copiez-le en entier, du R au dernier caractère.';montre()}return}
const t=document.getElementById('rep').value;if(!t.trim())return;S.txt=t;const n=juge(t,TOUT[S.q.id].es);repond(n!=='non',t,n);touche()});
app.addEventListener('input',e=>{if(e.target.id==='code')code=e.target.value;if(e.target.id==='rep')S.txt=e.target.value;if(/^n[01]$/.test(e.target.id))S.noms[+e.target.id[1]]=e.target.value;garde()});
app.addEventListener('change',e=>{if(e.target.id==='theme'){S.theme=e.target.value;garde()}});

const demarre=d=>{let l=null;try{l=JSON.parse(localStorage.getItem(CLE))}catch{}S={...vide(),...reunir(l,d?.vue?d:null)};if(!valable())S.vue='accueil';montre();branche()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&compte.lu&&!compte.envoi)relit()});
if(enLigne&&'serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
const h=window.claude?.hot;h?.ready?h.ready(demarre):demarre(h?.data);
synth?.addEventListener?.('voiceschanged',()=>{if(/accueil|vestiaire/.test(S.vue))montre()});
}
