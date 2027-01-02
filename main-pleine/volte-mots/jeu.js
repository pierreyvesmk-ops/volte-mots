{
const app=document.getElementById('app'),KEY='volte-mots-1';
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const vide=()=>({vue:'accueil',pts:{},solo:null,fete:null,noms:['Les Rouges','Les Bleus','Les Jaunes','Les Verts'],nb:2,but:10,chr:60,msg:'',txt:'',etat:'',deja:[]});
let S=vide();

// --- Mots : comparaison sans accents, avec une faute de frappe tolérée ---
const MINI=new Set('le la les l de du des d un une et a en ne n pas que qu qui il j je me m tu au aux on y c s t est'.split(' '));
const CHIFFRES={3:'trois',5:'cinq',7:'sept',80:'quatre vingts'};
const net=s=>s.toLowerCase().replace(/œ/g,'oe').normalize('NFD').replace(/[^a-z0-9]/g,'');
const coupe=s=>s.replace(/[’`]/g,"'").split(/[\s-]+/).flatMap(m=>{const e=m.match(/^(l|d|j|n|m|t|s|c|qu)'(.+)$/i);return e?[e[1]+"'",e[2]]:[m]}).filter(net);
const ecart=(a,b)=>{let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const q=[i];for(let j=1;j<=b.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=q}return p[b.length]};
const pareil=(a,b)=>a===b||b.length>4&&a.length>3&&ecart(a,b)<2;
const aTrouver=sol=>coupe(sol).map((m,i)=>[net(m),i]).filter(([m])=>!MINI.has(m)).map(x=>x[1]);

// --- Énigmes ---
const pack=id=>PACKS.find(p=>p.id===id);
const enigme=ref=>{const[p,n]=ref.split('.');return{p:pack(p),e:pack(p).e[+n]}};
const TOUTES=PACKS.flatMap(p=>p.e.map((_,i)=>p.id+'.'+i));
const jour=()=>{const d=new Date();return{cle:'jour-'+[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-'),ref:TOUTES[Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)*37%TOUTES.length]}};
const melange=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const ouvre=(ref,cle)=>{S.solo={ref,cle:cle||ref,aide:0,vus:[],fini:null};S.vue='solo';S.msg='';S.txt='';S.etat=''};
// Tirage au hasard parmi les énigmes pas encore jouées. « tout » mélange tous les thèmes.
const refs=p=>p==='tout'?TOUTES:pack(p).e.map((_,i)=>p+'.'+i);
const hasard=a=>a[Math.random()*a.length|0];
const suivante=(p,sauf)=>{let r=refs(p).filter(x=>!(x in S.pts));if(r.length>1)r=r.filter(x=>x!==sauf);if(r.length){ouvre(hasard(r));S.solo.liste=p}else{S.vue='packs';S.msg=''}};
// Entre amis : les énigmes jamais lues sortent d'abord, puis les autres.
const pioche=()=>{if(S.deja.length>=TOUTES.length)S.deja=[];const d=new Set(S.deja);return[...melange(TOUTES.filter(r=>!d.has(r))),...melange(S.deja)]};
const gain=aide=>aide===0?3:aide===1?2:1;
const pt=n=>n+(n>1?' points':' point');

// --- Dessin : une carte à jouer, soleil en haut, lune à l'envers ---
const carte=`<svg class="hero" viewBox="0 0 240 320" role="img" aria-label="Carte à jouer : un soleil souriant et, à l'envers, une lune boudeuse">
<defs><clipPath id="k"><rect x="6" y="6" width="228" height="300" rx="26"/></clipPath></defs>
<rect x="6" y="14" width="228" height="300" rx="26" fill="#0d1466"/><g clip-path="url(#k)"><rect width="240" height="320" fill="#ff5a36"/>
<path d="M0 206 240 106V320H0Z" fill="#7fd9ff"/>
<g transform="translate(92 92)"><g fill="#ffd84a">${[0,30,60,90,120,150,180,210,240,270,300,330].map(a=>`<path d="M-11-50 0-76 11-50Z" transform="rotate(${a})"/>`).join('')}<circle r="50"/></g><path d="M-36 35A50 50 0 0 0 46-20 54 54 0 0 1-36 35Z" fill="#f5a623"/><g fill="#0d1466"><ellipse cx="-17" cy="-8" rx="6" ry="9"/><ellipse cx="17" cy="-8" rx="6" ry="9"/><path d="M-25 11H25A25 25 0 0 1-25 11Z"/></g><path d="M-12 29A14 9 0 0 1 12 29 25 25 0 0 1-12 29Z" fill="#ff5a36"/></g>
<g transform="translate(148 220) rotate(180)"><circle r="52" fill="#fff"/><path d="M-38 35A52 52 0 0 0 47-22 60 60 0 0 1-38 35Z" fill="#c3cbf7"/><g fill="#d5dbfb"><circle cx="-29" cy="-25" r="8"/><circle cx="31" cy="14" r="6"/><circle cx="6" cy="-38" r="5"/></g><g fill="none" stroke="#0d1466" stroke-width="6" stroke-linecap="round"><path d="M-26-9H-10M10-9H26M-17 24Q0 6 17 24"/></g></g></g></svg>`;

// --- Partage : le QR code est dessiné ici, il marche donc hors ligne ---
const ADRESSE='https://pierreyvesmk-ops.github.io/volte-mots/quinte-folle/volte-mots/';
const qr=`<svg role="img" aria-label="QR code vers le jeu" viewBox="0 0 450 450" class="segno"><path transform="scale(10)" class="qrline" stroke="#0d1466" d="M4 4.5h7m1 0h3m1 0h3m1 0h4m1 0h3m1 0h3m2 0h7m-37 1h1m5 0h1m2 0h3m4 0h2m2 0h3m5 0h1m1 0h1m5 0h1m-37 1h1m1 0h3m1 0h1m3 0h1m2 0h1m1 0h1m1 0h6m1 0h1m2 0h1m2 0h1m1 0h3m1 0h1m-37 1h1m1 0h3m1 0h1m1 0h4m1 0h1m1 0h1m3 0h1m5 0h3m2 0h1m1 0h3m1 0h1m-37 1h1m1 0h3m1 0h1m1 0h1m1 0h2m1 0h1m1 0h1m2 0h1m4 0h2m1 0h3m1 0h1m1 0h3m1 0h1m-37 1h1m5 0h1m1 0h1m3 0h1m1 0h1m1 0h1m1 0h2m2 0h1m5 0h1m1 0h1m5 0h1m-37 1h7m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h1m1 0h7m-29 1h3m1 0h4m1 0h2m2 0h2m3 0h3m-29 1h1m3 0h1m1 0h3m3 0h3m3 0h1m2 0h2m1 0h1m2 0h1m1 0h5m2 0h1m-35 1h4m1 0h1m3 0h1m1 0h2m1 0h2m1 0h2m1 0h2m1 0h1m1 0h2m3 0h1m2 0h1m-35 1h1m1 0h5m8 0h1m1 0h1m1 0h1m2 0h2m1 0h4m-27 1h1m4 0h1m3 0h2m3 0h2m2 0h1m1 0h2m1 0h2m1 0h1m1 0h1m1 0h3m-35 1h2m1 0h1m1 0h3m2 0h2m2 0h1m1 0h1m1 0h5m3 0h4m3 0h3m-33 1h1m6 0h1m1 0h1m1 0h3m5 0h1m1 0h1m1 0h2m3 0h2m1 0h1m-36 1h2m2 0h5m3 0h1m1 0h2m2 0h1m3 0h2m1 0h3m3 0h4m-34 1h4m2 0h4m1 0h1m2 0h1m3 0h3m1 0h1m3 0h1m3 0h2m1 0h2m-35 1h1m1 0h2m1 0h1m2 0h2m2 0h1m1 0h2m3 0h2m2 0h1m5 0h1m2 0h4m-36 1h2m1 0h2m1 0h1m4 0h2m4 0h2m1 0h1m1 0h1m1 0h4m3 0h4m-34 1h3m1 0h1m1 0h3m2 0h3m2 0h2m1 0h5m1 0h4m1 0h1m-33 1h3m4 0h1m3 0h7m1 0h3m1 0h2m1 0h2m3 0h2m1 0h2m-36 1h1m1 0h2m2 0h2m1 0h1m1 0h4m2 0h1m2 0h4m3 0h1m1 0h3m1 0h2m-35 1h2m2 0h2m1 0h2m1 0h1m1 0h1m1 0h2m2 0h1m1 0h4m2 0h3m2 0h2m2 0h1m-36 1h1m1 0h1m1 0h1m1 0h4m1 0h1m2 0h2m1 0h1m5 0h6m1 0h5m-30 1h1m1 0h3m2 0h1m1 0h2m1 0h3m1 0h1m2 0h1m1 0h1m1 0h1m2 0h2m1 0h1m1 0h1m-36 1h2m2 0h2m1 0h3m3 0h1m3 0h2m3 0h2m4 0h3m1 0h3m-36 1h1m2 0h1m1 0h1m1 0h1m8 0h2m1 0h2m2 0h2m1 0h3m3 0h1m-31 1h3m1 0h2m1 0h1m1 0h1m4 0h1m1 0h1m1 0h2m1 0h2m1 0h2m3 0h1m2 0h1m-33 1h1m6 0h1m2 0h3m2 0h2m2 0h4m1 0h1m5 0h1m1 0h3m-37 1h3m1 0h1m1 0h1m1 0h4m1 0h3m1 0h1m1 0h4m1 0h1m2 0h10m-29 1h2m1 0h1m1 0h6m4 0h1m2 0h3m3 0h1m-33 1h7m1 0h1m1 0h1m3 0h3m1 0h1m1 0h5m1 0h1m1 0h1m1 0h1m1 0h1m-33 1h1m5 0h1m4 0h2m2 0h1m4 0h5m3 0h1m3 0h3m-35 1h1m1 0h3m1 0h1m1 0h1m1 0h5m1 0h1m2 0h2m2 0h2m3 0h8m-36 1h1m1 0h3m1 0h1m2 0h1m7 0h3m1 0h1m1 0h1m4 0h4m1 0h1m2 0h1m-37 1h1m1 0h3m1 0h1m3 0h1m2 0h1m1 0h1m1 0h3m1 0h3m1 0h1m1 0h2m1 0h1m3 0h1m-35 1h1m5 0h1m2 0h3m3 0h3m1 0h6m1 0h2m4 0h1m1 0h2m-36 1h7m1 0h2m4 0h1m1 0h2m3 0h2m1 0h1m1 0h2m3 0h1m2 0h3"/></svg>`;

// --- Écrans ---
const reste=()=>{const n=Math.ceil((S.fete.stop-Date.now())/1000);return n>0?n+' s':'Temps écoulé !'};
const tete=(titre,retour='accueil')=>`<div class="top"><button data-a="va:${retour}">Retour</button><span class="t" style="font-size:22px">${titre}</span></div>`;
const total=()=>Object.values(S.pts).reduce((a,b)=>a+b,0);
const V={
accueil(){const f=S.pts[jour().cle];return`<div class="g"><a class="versjeux" href="../">‹ Quinte Folle</a><h1>Volte-Mots</h1>${S.msg?`<p class="msg bon" role="status">${esc(S.msg)}</p>`:''}${carte}</div>
<div class="d"><p class="rule">« Avoir un <b>chien</b> dans le <b>pied</b> » ?<br>Remettez les mots à l'endroit pour retrouver l'expression.</p>
<div class="grow"></div>
<button class="big hot" data-a="jour">Énigme du jour${f===undefined?'':' : '+pt(f)}</button>
<button class="big" data-a="va:packs">Jouer en solo</button>
<button class="big" data-a="va:${S.fete?'fete':'equipes'}">${S.fete?'Reprendre la partie entre amis':'Jouer entre amis'}</button>
<div class="row"><button data-a="va:partage">Partager le jeu</button><button data-a="va:zero">Remise à zéro</button></div></div>`},
zero(){const n=TOUTES.filter(x=>x in S.pts).length;return tete('Remise à zéro')+`<div class="g"><div class="grow"></div><h2 class="c">Tout recommencer ?</h2><p class="rule">Vous avez ${pt(total())} et ${n} énigme${n>1?'s':''} jouée${n>1?'s':''} en solo.<br>Vos points, vos énigmes jouées et la partie entre amis en cours seront effacés de ce téléphone. C'est définitif.</p></div><div class="d"><div class="grow"></div><button class="big" style="background:#c81e30;color:#fff" data-a="effacer">Tout effacer</button><button class="big" data-a="va:accueil">Annuler</button></div>`},
partage(){return tete('Partager')+`<div class="g"><h2 class="c">Faites scanner ce code</h2><div style="background:#fff;border-radius:26px;overflow:hidden;width:min(100%,46vh);margin:auto;line-height:0">${qr}</div></div><div class="d"><p class="c">Ouvrez l'appareil photo de l'autre téléphone et visez le code.</p><p class="rule sm" style="overflow-wrap:anywhere;user-select:all;-webkit-user-select:all">${ADRESSE}</p><p class="msg" role="status">${esc(S.msg)}</p><button class="big hot" data-a="envoyer">Envoyer le lien</button></div>`},
packs(){return tete(pt(total()))+`<h2>Choisissez un thème</h2><div class="deuxcol">`+[{id:'tout',nom:'Tout mélanger',c:'#ffffff'},...PACKS].map(p=>{const l=refs(p.id),n=l.filter(x=>x in S.pts).length,fin=n===l.length;return`<button class="pack" style="--c:${p.c}" data-a="${fin?'refaire':'pack'}:${p.id}"><span class="t">${p.nom}</span><b>${fin?'Rejouer':n+' / '+l.length}</b></button>`}).join('')+'</div>'},
solo(){const s=S.solo,{p,e}=enigme(s.ref),jr=s.cle.startsWith('jour'),m=coupe(e[1]),fini=s.fini!==null,lettres=s.aide>2;
const mots=m.map((w,i)=>{const n=net(w);if(MINI.has(n))return`<span>${esc(w)}</span>`;if(fini||s.vus.includes(i))return`<span class="ok">${esc(w)}</span>`;
const L=[...w].filter(c=>net(c));return`<span class="w" role="img" aria-label="mot de ${L.length} lettres${lettres?', commence par '+esc(L[0]):''}">${L.map((c,k)=>`<i>${lettres&&!k?esc(c):''}</i>`).join('')}</span>`}).join('');
const etat=fini?(s.fini?'bon':'faux'):S.etat;
return tete(jr?'Énigme du jour':s.liste==='tout'?'Tout mélanger':p.nom,jr?'accueil':'packs')+`<div class="g"><div class="card ${s.fini>0?'win':''} ${fini||etat==='faux'?etat:''}" style="--c:${p.c}"><div class="up">${jr||s.liste==='tout'?`<span>${p.nom}</span>`:''}<span class="t">${esc(e[0])}</span></div><div class="dn">${mots}</div></div></div><div class="d">
${[1,2].filter(k=>s.aide>=k&&!fini).map(k=>`<p class="hint"><b>Indice ${k}</b> ${esc(e[k+1])}</p>`).join('')}
<p class="msg ${etat}" role="status">${fini?(s.fini?'Bien retourné ! '+pt(s.fini):'Ce sera pour la prochaine fois.'):esc(S.msg)}</p>`+(fini?`<button class="big hot" data-a="${jr?'va:packs':'pack:'+(s.liste||p.id)}">${jr?'Continuer en solo':'Suite'}</button>`:
`<form id="f" class="${etat}"><input id="rep" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" aria-label="Votre réponse" placeholder="Votre réponse" value="${esc(S.txt)}"><button>Valider</button></form>
<div class="row"><button data-a="aide">${['Indice 1','Indice 2','Premières lettres','Voir la solution'][s.aide]}</button>${jr?'':'<button data-a="passer">Passer</button>'}</div>
<p class="c sm">${s.aide>2?'Encore 1 point à gagner':pt(gain(s.aide))+' à gagner'}</p>`)+'</div>'},
equipes(){return tete('Entre amis')+`<div class="g"><h2>Un lecteur, des équipes, un seul téléphone</h2><p>Le lecteur lit la phrase détournée à voix haute. La première équipe qui retrouve l'original marque 3 points, puis 2 après un indice, puis 1.</p>
<p>Nombre d'équipes</p><div class="row seg">${[2,3,4].map(n=>`<button data-a="nb:${n}" aria-pressed="${S.nb===n}">${n}</button>`).join('')}</div>
${S.noms.slice(0,S.nb).map((n,i)=>`<input id="nom${i}" data-nom="${i}" maxlength="18" aria-label="Nom de l'équipe ${i+1}" value="${esc(n)}">`).join('')}
</div><div class="d"><p>Points pour gagner</p><div class="row seg">${[10,20,30].map(n=>`<button data-a="but:${n}" aria-pressed="${S.but===n}">${n}</button>`).join('')}</div>
<p>Chronomètre par énigme</p><div class="row seg">${[0,30,60,90].map(n=>`<button data-a="chr:${n}" aria-pressed="${S.chr===n}">${n?n+' s':'Sans'}</button>`).join('')}</div>
<div class="grow"></div><button class="big hot" data-a="lancer">Lancer la partie</button></div>`},
fete(){const f=S.fete,sc=`<div class="score">${f.eq.map(q=>`<div><b class="t">${q.s}</b><span>${esc(q.n)}</span></div>`).join('')}</div>`;
if(f.fin){const g=[...f.eq].sort((a,b)=>b.s-a.s)[0];return tete('Entre amis')+`<div class="g">${carte}</div><div class="d"><h1>${esc(g.n)}</h1><p class="c">Victoire avec ${pt(g.s)} !</p>${sc}<div class="grow"></div><button class="big hot" data-a="revanche">Revanche</button><button class="big" data-a="stop">Changer les équipes</button></div>`}
const lec=f.eq[f.tour%f.eq.length],{p,e}=enigme(f.pile[f.tour]);
if(!f.lu)return tete('Entre amis')+sc+`<div class="g"><div class="grow"></div>${f.der?`<p class="msg ${f.der.startsWith('Personne. ')?'faux':'bon'}">${esc(f.der)}</p>`:''}<h2 class="c">Passez le téléphone à un lecteur de l'équipe ${esc(lec.n)}</h2><p class="c">La solution sera affichée : lui seul regarde l'écran.</p></div><div class="d"><div class="grow"></div><button class="big hot" data-a="lire">Je suis le lecteur</button>${f.avant?'<button data-a="annuler">Corriger le dernier score</button>':''}<button data-a="stop">Arrêter la partie</button></div>`;
return tete(p.nom)+`<div class="g">${f.stop?`<p id="chr" class="t c" style="font-size:30px;color:var(--j)">${reste()}</p>`:''}<div class="card" style="--c:${p.c}"><div class="up"><span>À lire à voix haute</span><span class="t">${esc(e[0])}</span></div><div class="dn" style="display:block;font-size:21px"><span class="sm" style="font-family:Nunito,sans-serif;display:block">Solution, à garder pour vous</span>${esc(e[1])}</div></div></div><div class="d">
${[1,2].filter(k=>f.aide>=k).map(k=>`<p class="hint"><b>Indice ${k}</b> ${esc(e[k+1])}</p>`).join('')}
${f.aide<2?`<button data-a="indice">Lire l'indice ${f.aide+1}</button>`:''}<div class="grow"></div>
<p class="c">Qui a trouvé ? ${pt(gain(f.aide))}</p><div class="deuxcol">${f.eq.map((q,i)=>`<button class="big" data-a="point:${i}">${esc(q.n)}</button>`).join('')}<button data-a="point:-1">Personne</button></div></div>`}
};

// --- Actions ---
const fin=n=>{const s=S.solo;s.fini=n;S.pts[s.cle]=n;S.txt='';S.msg=''};
const partie=eq=>({eq:eq.map(n=>({n,s:0})),pile:pioche(),tour:0,lu:false,aide:0,der:'',avant:null,fin:false});
// Chronomètre : on garde l'heure de fin, il reste juste si le téléphone se met en veille.
const arme=()=>{S.fete.stop=S.chr?Date.now()+S.chr*1000:0};
const A={
// Les noms d'équipes et les réglages sont gardés.
effacer(){S={...vide(),noms:S.noms,nb:S.nb,but:S.but,chr:S.chr,msg:'C\'est effacé, bonne partie !'}},
va(v){S.vue=v;S.msg='';S.etat=''},
envoyer(){S.msg='';const dire=m=>{S.msg=m;if(S.vue==='partage')dessine()};
const copie=()=>{try{navigator.clipboard.writeText(ADRESSE).then(()=>dire('Lien copié, collez-le dans un message.'),()=>dire('Copie impossible : appuyez longuement sur le lien.'))}catch{dire('Copie impossible : appuyez longuement sur le lien.')}};
if(navigator.share)navigator.share({title:'Volte-Mots',text:'Remets les mots à l\'endroit !',url:ADRESSE}).catch(e=>{if(e.name!=='AbortError')copie()});else copie()},
jour(){const j=jour();if(S.solo?.cle===j.cle)S.vue='solo';else{ouvre(j.ref,j.cle);if(j.cle in S.pts)S.solo.fini=S.pts[j.cle]}},
pack(p){suivante(p)},
passer(){const s=S.solo;suivante(s.liste||s.ref.split('.')[0],s.ref)},
refaire(p){refs(p).forEach(x=>delete S.pts[x]);suivante(p)},
aide(){S.msg='';S.etat='';if(S.solo.aide>2)fin(0);else S.solo.aide++},
nb(n){S.nb=+n},but(n){S.but=+n},chr(n){S.chr=+n},
lancer(){S.noms=S.noms.map((n,i)=>n.trim()||'Équipe '+(i+1));S.fete=partie(S.noms.slice(0,S.nb));S.vue='fete'},
revanche(){S.fete=partie(S.fete.eq.map(q=>q.n))},
stop(){S.fete=null;S.vue='equipes'},
lire(){S.fete.lu=true;arme()},indice(){S.fete.aide++},
point(i){const f=S.fete,ref=f.pile[f.tour],g=gain(f.aide),sol=enigme(f.pile[f.tour]).e[1];f.avant={s:f.eq.map(q=>q.s),aide:f.aide};
if(+i>=0)f.eq[i].s+=g;f.der=(+i>=0?f.eq[i].n+' : +'+g+'. ':'Personne. ')+'C\u2019était « '+sol+' ».';
if(!S.deja.includes(ref))S.deja.push(ref);f.tour++;f.lu=false;f.aide=0;if(f.eq.some(q=>q.s>=S.but))f.fin=true;else if(f.tour>=f.pile.length){f.pile=pioche();f.tour=0;f.avant=null}},
annuler(){const f=S.fete;f.eq.forEach((q,i)=>q.s=f.avant.s[i]);f.aide=f.avant.aide;f.avant=null;f.der='';f.tour--;f.lu=true;arme()}
};
const valider=t=>{const s=S.solo,sol=coupe(enigme(s.ref).e[1]),but=aTrouver(enigme(s.ref).e[1]);
const dits=coupe(t).flatMap(m=>(CHIFFRES[net(m)]||net(m)).split(' ')),avant=s.vus.length;if(!dits.length)return;
for(const i of but)if(!s.vus.includes(i)&&dits.some(d=>pareil(d,net(sol[i]))))s.vus.push(i);
S.txt='';if(s.vus.length===but.length)return fin(gain(s.aide));
const n=s.vus.length-avant;S.etat=n?'bon':'faux';S.msg=n?(n>1?n+' mots trouvés':'Un mot trouvé')+', continuez !':'Pas encore, essayez autre chose.'};

// --- Affichage et sauvegarde ---
const garde=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const dessine=(focus)=>{const y=S.vue;app.innerHTML=V[y]();if(dessine.y!==y)scrollTo(0,0);dessine.y=y;garde();if(focus)document.getElementById('rep')?.focus({preventScroll:true})};
app.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const[a,v]=b.dataset.a.split(':');A[a](v);dessine()});
app.addEventListener('submit',e=>{e.preventDefault();valider(document.getElementById('rep').value);dessine(true)});
app.addEventListener('input',e=>{if(e.target.id==='rep'){S.txt=e.target.value;if(S.etat){S.etat='';app.querySelectorAll('.faux,.bon').forEach(x=>x.classList.remove('faux','bon'))}}else if(e.target.dataset.nom)S.noms[e.target.dataset.nom]=e.target.value;garde()});
// À chaque visite, on repart de l'accueil et l'énigme laissée en plan retourne dans le tas.
const nouvelleVisite=()=>{if(S.solo&&!S.solo.cle.startsWith('jour'))S.solo=null;if(S.vue!=='fete'||!S.fete)S.vue='accueil';S.msg='';S.txt='';S.etat=''};
let parti=0;
document.addEventListener('visibilitychange',()=>{if(document.hidden)parti=Date.now();else if(parti&&Date.now()-parti>6e5&&S.vue!=='fete'){nouvelleVisite();dessine()}});
const demarre=d=>{let o=d&&d.vue?d:null;if(!o)try{o=JSON.parse(localStorage.getItem(KEY))}catch{}
if(o&&V[o.vue])S={...vide(),...o};if(!(d&&d.vue))nouvelleVisite();dessine()};
setInterval(()=>{const c=document.getElementById('chr');if(c&&S.fete?.stop)c.textContent=reste()},250);
const h=window.claude?.hot;h?.snapshot?.(()=>S);
if(h?.ready)h.ready(demarre);else demarre(h?.data);
}
