// Règles du jeu, sans affichage : questions, match, championnat et tirs au but.
if(typeof require!=='undefined'&&typeof ETAPES==='undefined')globalThis.ETAPES=require('./contenu.js').ETAPES;
const melange=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const MOTS=ETAPES.map((e,s)=>e.mots.map((m,i)=>{const[es,fr]=m.split('|');return{id:`w${s}.${i}`,s,es,fr}}));
const PHRASES=ETAPES.map((e,s)=>e.phrases.map((m,i)=>{const[fr,es,plus,alt]=m.split('|');return{id:`p${s}.${i}`,s,fr,es,plus:plus.split(' '),alt}}));
const TROUS=ETAPES.map((e,s)=>e.trous.map((m,i)=>{const[ph,ch,fr,note]=m.split('|');return{id:`t${s}.${i}`,s,ph,ch:ch.split(';'),fr,note}}));
const TOUT={};[MOTS,PHRASES,TROUS].forEach(l=>l.flat().forEach(x=>TOUT[x.id]=x));

// --- Comparer une réponse tapée ---
const ART=/^(el|la|los|las) /;
const lisse=s=>s.toLowerCase().replace(/[¿?¡!.,;:’'"()]/g,'').replace(/\s+/g,' ').trim();
const nu=s=>lisse(s).replace(/ñ/g,'~').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const ecart=(a,b)=>{let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const q=[i];for(let j=1;j<=b.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=q}return p[b.length]};
const CONNUS=new Set(MOTS.flat().map(m=>nu(m.es).replace(ART,'')));
// Rend 'juste', 'accent', 'faute' (une lettre de travers, acceptée) ou 'non'. L'article peut manquer, mais pas être faux.
const juge=(txt,es)=>{const a=lisse(txt),b=lisse(es);if(!a)return'non';
const art=s=>(s.match(ART)||[])[1],x=art(a),y=art(b);if(x&&x!==y)return'non';
const c=a.replace(ART,''),d=b.replace(ART,'');if(c===d)return'juste';
const n=nu(c),m=nu(d);if(n===m)return'accent';
if(n.replace(/~/g,'n')===m.replace(/~/g,'n'))return'accent';
return m.length>4&&!CONNUS.has(n)&&n.slice(-1)===m.slice(-1)&&ecart(n,m)===1?'faute':'non'};

// --- Phrases en étiquettes ---
const NOMS=/^(Lyon|Luis|Marta|Sevilla|España|México)$/;
const jetons=es=>es.split(' ').map((m,i)=>{m=m.replace(/[¿?¡!.,]/g,'');return i||NOMS.test(m)?m:m[0].toLowerCase()+m.slice(1)});
const ordre=(l,p)=>[p.es,p.alt].filter(Boolean).some(e=>jetons(e).join(' ')===l.join(' '));

// --- Fabriquer une question ---
const genre=m=>ART.test(m.es)?'nom':/(ar|er|ir|ír|se)$/.test(m.es)?'verbe':'autre';
const leurres=(m,champ,n=3)=>{const v=new Set([m[champ]]),r=[];
for(const l of [MOTS[m.s].filter(x=>genre(x)===genre(m)),MOTS[m.s],MOTS.flat()])for(const x of melange(l))if(r.length<n&&!v.has(x[champ])){v.add(x[champ]);r.push(x[champ])}return r};
// Le piège du genre : l'article espagnol ne suit pas le français.
const piege=m=>{const a=(m.es.match(/^(el|la) /)||[])[1];return a&&m.es!=='el agua'&&(a==='el'?/^(la |l’)/:/^(le |l’)/).test(m.fr)};
const qcm=(id,sens)=>{const m=TOUT[id];
if(sens==='article')return{k:'article',id,opts:['el','la'],ok:m.es.slice(0,2)};
const c=sens==='fr'?'es':'fr';return{k:sens,id,opts:melange([m[c],...leurres(m,c)]),ok:m[c]}};
const trou=id=>({k:'trou',id,opts:melange(TOUT[id].ch),ok:TOUT[id].ch[0]});
const phrase=id=>{const p=TOUT[id];return{k:'phrase',id,opts:melange([...jetons(p.es),...p.plus]),mis:[]}};
const tape=id=>({k:'tape',id});
const mot=(id,o)=>{const m=TOUT[id],r=Math.random(),n=o.maitrise(id);
if(piege(m)&&n>0&&r<.2)return qcm(id,'article');
if(o.niveau==='pro'?r<.55:n>1&&r<.4)return tape(id);
if(o.voix&&Math.random()<.35)return qcm(id,'ecoute');
return qcm(id,n<1&&o.niveau!=='pro'?'es':Math.random()<.5?'es':'fr')};
const question=(id,o)=>id[0]==='w'?mot(id,o):id[0]==='t'?trou(id):phrase(id);
const simple=id=>id[0]==='w'?qcm(id,Math.random()<.5?'es':'fr'):trou(id);

// --- Match : 15 actions, le ballon avance ou recule, but au troisième cran ---
const ACTIONS=15,BUT=3;
// Un élément raté a une dette : il revient dans les matchs suivants, même dans une autre ville, jusqu'à être réussi trois fois.
// Un élément su revient après 1, 3, 7 puis 21 jours.
const DETTE=3,DELAIS=[0,1,3,7,21];
const apres=(n,d,bon)=>bon?[Math.min(4,n+1),Math.max(0,d-1)]:[Math.max(0,n-2),DETTE];
const echu=(n,vu,la)=>la-vu>=DELAIS[n]*864e5;
const priorite=(ids,o)=>melange(ids).sort((a,b)=>o.dette(b)-o.dette(a)||o.maitrise(a)-o.maitrise(b));
const nouveauMatch=(s,o)=>{
const ailleurs=o.vus.filter(id=>TOUT[id]&&TOUT[id].s!==s),rates=priorite(ailleurs.filter(o.dette),o).slice(0,4);
const rappel=[...rates,...priorite(ailleurs.filter(id=>!o.dette(id)&&o.echu(id)),o).slice(0,Math.max(0,2-rates.length))];
const mots=priorite(MOTS[s].map(x=>x.id),o).slice(0,9-rappel.length);
const tr=priorite(TROUS[s].map(x=>x.id),o).slice(0,3),ph=priorite(PHRASES[s].map(x=>x.id),o).slice(0,3);
return{s,plan:[mots[0],mots[1],...melange([...mots.slice(2),...rappel,...tr,...ph])],t:0,pos:0,nous:0,eux:1,rate:[],revoir:[],bon:0,niveau:o.niveau}};
// Une erreur revient trois actions plus tard, plus simple si c'est un mot, puis une seconde fois une fois corrigée.
const prochaine=(g,o)=>{const i=g.rate.findIndex(r=>r.t<=g.t);
if(i>=0){const id=g.rate.splice(i,1)[0].id;return id[0]==='w'?simple(id):question(id,o)}return question(g.plan.shift(),o)};
const action=(g,id,bon)=>{g.t++;let ev=bon?'avance':'recule';
if(bon){g.bon++;g.pos++;g.sur??=[];if(g.revoir.includes(id)&&!g.sur.includes(id)){g.sur.push(id);g.rate.push({id,t:g.t+4})}}else{g.pos-=g.niveau==='pro'?2:1;if(!g.revoir.includes(id))g.revoir.push(id);g.rate.push({id,t:g.t+2})}
if(g.pos>=BUT){g.nous++;g.pos=0;ev='but'}else if(g.pos<=-BUT){g.eux++;g.pos=0;ev='encaisse'}
return ev};
const fini=g=>g.t>=ACTIONS;
const minute=g=>Math.round(g.t*90/ACTIONS);
// Barème du football : victoire 3 points, nul 1, défaite 0. Seul le meilleur résultat par ville compte.
const bareme=(n,e)=>n>e?3:n===e?1:0;
const rang=r=>bareme(...r)*1e4+(r[0]-r[1])*100+r[0];
const meilleur=(a,b)=>!a||rang(b)>rang(a)?b:a;
const classement=res=>res.reduce((c,r)=>{if(r){const p=bareme(...r);c.pts+=p;c.j++;c[p===3?'v':p?'n':'d']++;c.bp+=r[0];c.bc+=r[1]}return c},{pts:0,j:0,v:0,n:0,d:0,bp:0,bc:0});

// Réunir deux sauvegardes : la plus récente donne l'écran, et chaque ville et chaque mot gardent leur meilleur ou dernier état.
// « efface » est la date de la dernière remise à zéro : ce qui est plus ancien ne revient pas.
const reunir=(a,b)=>{if(!a||!b)return a||b;
const[n,v]=(b.maj||0)>(a.maj||0)?[b,a]:[a,b],efface=Math.max(n.efface||0,v.efface||0),res=[],m={},vu={},f={};
for(const x of [v,n]){if((x.efface||0)===efface)(x.res||[]).forEach((y,i)=>{if(y)res[i]=meilleur(res[i],y)});
for(const id in x.m||{}){const t=x.vu?.[id]||0;if(t>=efface&&t>=(vu[id]||0)){m[id]=x.m[id];vu[id]=t;if(x.f?.[id])f[id]=x.f[id];else delete f[id]}}}
return{...n,efface,res,m,vu,f}};

// Code de reprise : « R1 », les résultats par ville, puis un chiffre par élément, ville après ville.
const ORDRE=ETAPES.flatMap((_,s)=>[...MOTS[s],...PHRASES[s],...TROUS[s]].map(x=>x.id));
const versCode=e=>{const c='R1.'+ETAPES.map((_,i)=>e.res[i]?e.res[i].join('-'):'').join('_').replace(/_+$/,'')+'.'+ORDRE.map(i=>e.m[i]??'x').join('').replace(/x+$/,'');
return c+'.'+[...c].reduce((t,x)=>(t*31+x.charCodeAt(0))%9973,7)};
const deCode=t=>{const c=String(t).replace(/\s/g,''),p=c.split('.');if(p.length!==4||!/^R1$/i.test(p[0])||!/^[\d_-]*$/.test(p[1])||!/^[0-4x]*$/i.test(p[2])||p[2].length>ORDRE.length)return null;
const d={res:p[1].split('_').map(r=>/^\d+-\d+$/.test(r)?r.split('-').map(Number):null),m:{},vu:{},maj:0,efface:0};
[...p[2].toLowerCase()].forEach((x,i)=>{if(x!=='x'){d.m[ORDRE[i]]=+x;d.vu[ORDRE[i]]=1}});
return versCode(d).toLowerCase()===c.toLowerCase()?d:null};

// --- Tirs au but : cinq chacun, arrêt dès que l'écart est irrattrapable, puis mort subite ---
const vainqueur=t=>{const[a,b]=t.map(x=>x.filter(Boolean).length),[m,n]=t.map(x=>x.length);
if(m<=5&&n<=5){if(a>b+5-n)return 0;if(b>a+5-m)return 1;return null}
return m===n&&a!==b?(a>b?0:1):null};
const tireur=t=>t[0].length===t[1].length?0:1;
if(typeof module!=='undefined')module.exports={ETAPES,MOTS,PHRASES,TROUS,TOUT,juge,jetons,ordre,apres,echu,DETTE,qcm,question,simple,piege,nouveauMatch,prochaine,action,fini,minute,bareme,meilleur,classement,reunir,versCode,deCode,vainqueur,tireur,ACTIONS,leurres};
