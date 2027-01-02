// Jeu hors ligne, et aide à l'installation sur l'accueil quand on joue dans le navigateur.
if('serviceWorker' in navigator)navigator.serviceWorker.register('../sw.js').catch(()=>{});
{
const installe=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
const iphone=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
const app=document.getElementById('app');
const aide=()=>{if(installe||!app.querySelector('h1')||!app.querySelector('[data-a=jour]')||document.getElementById('inst'))return;
const p=document.createElement('p');p.id='inst';
p.textContent=iphone?"Pour l'installer : ouvrez cette page dans Safari, touchez Partager, puis « Sur l'écran d'accueil ».":"Pour l'installer : ouvrez le menu du navigateur, puis « Ajouter à l'écran d'accueil ».";
app.append(p)};
new MutationObserver(aide).observe(app,{childList:true});aide();
}
