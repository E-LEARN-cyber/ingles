/* Mis palabras: toca una palabra en inglés para ver su traducción y guardarla.
   Funciona en cualquier página que cargue este archivo, sobre los textos marcados con lang="en".
   Guarda en localStorage "mis-palabras": {w: {palabra: {es, fr, v, c, d, t}}}
   es traducción, fr frase, v forma vista, c caja 0-5, d día de repaso, t hora */
self.Palabras=(()=>{
const KEY="mis-palabras",GAP=[0,1,3,7,14,30];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const leer=()=>{try{const x=JSON.parse(localStorage.getItem(KEY));if(x&&x.w&&typeof x.w=="object")return x}catch{}return{w:{}}};
const guardar=s=>{try{localStorage.setItem(KEY,JSON.stringify(s));return true}catch{return false}};
const hoy=()=>{const d=new Date();return Math.floor((d-d.getTimezoneOffset()*6e4)/864e5)};
const aqui=document.currentScript.src.replace(/[^/]*$/,"");
let carga;const cargar=()=>carga??=new Promise((ok,no)=>{if(self.DICC)return ok();const s=document.createElement("script");s.src=aqui+"diccionario.js";s.onload=()=>self.DICC?ok():no();s.onerror=()=>{carga=null;s.remove();no()};document.head.append(s)});
const tiene=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
/* Devuelve [[palabra base, traducción, nota]], la más probable primero */
function buscar(w){
  const D=self.DICC||{},F=self.DICC_FORMAS||{},r=[],mete=(b,n)=>{if(tiene(D,b)&&!r.some(x=>x[0]==b))r.push([b,D[b],n])};
  w=w.toLowerCase().replace(/’/g,"'");
  if(/n't$/.test(w)&&tiene(D,w)){mete(w,"");return r}
  if(!tiene(D,w))w=w.replace(/'(s|re|ve|ll|d|m)?$/,"");
  const nota={v:"forma de",p:"plural de",c:"forma de"},propia=["left","found","felt","saw","fell","lay","ground","born","better","less","does","lives","leaves","light","being","might","would","could"];
  if(tiene(F,w)){const [b,t]=F[w];if(["left","better","born","less","might","would","could","light"].includes(w)){mete(w,"");mete(b,nota[t])}else{mete(b,nota[t]);if(propia.includes(w)&&!["felt","saw","fell"].includes(w))mete(w,"")}return r}
  mete(w,"");
  const c=[];for(const [s,x]of[["ies","y"],["ied","y"],["ier","y"],["iest","y"],["es",""],["s",""],["ing","e"],["ing",""],["ed","e"],["ed",""],["er","e"],["er",""],["est","e"],["est",""]])if(w.endsWith(s)&&w.length-s.length>1)c.push([w.slice(0,-s.length)+x,s]);
  const m=w.match(/^(.+)(.)\2(ed|ing|er|est)$/);if(m)c.unshift([m[1]+m[2],m[3]]);
  // Con palabra propia (interested, meeting) solo se añade la base si es una forma verbal
  for(const [b,s]of c)if(tiene(D,b)&&(!r.length||/^(ed|ing|ied)$/.test(s))){mete(b,"forma de");break}
  return r}
const hablar=t=>{if(!("speechSynthesis"in self))return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang="en-GB";u.rate=.9;speechSynthesis.speak(u)};

/* Palabra que hay bajo el dedo o el ratón */
function bajo(x,y){
  let n,o;if(document.caretPositionFromPoint){const p=document.caretPositionFromPoint(x,y);if(!p)return;n=p.offsetNode;o=p.offset}else if(document.caretRangeFromPoint){const p=document.caretRangeFromPoint(x,y);if(!p)return;n=p.startContainer;o=p.startOffset}
  if(!n||n.nodeType!=3)return;const t=n.data,L=/[A-Za-z'’-]/;let a=o,b=o;while(a>0&&L.test(t[a-1]))a--;while(b<t.length&&L.test(t[b]))b++;
  while(a<b&&/['’-]/.test(t[a]))a++;while(b>a&&/['’-]/.test(t[b-1]))b--;if(a==b)return;
  const g=document.createRange();g.setStart(n,a);g.setEnd(n,b);
  if(![...g.getClientRects()].some(q=>x>=q.left-5&&x<=q.right+5&&y>=q.top-5&&y<=q.bottom+5))return;
  return{w:t.slice(a,b),n}}
function frase(n,w){
  const e=n.parentElement.closest("p,dd,td,[lang=en]"),k=e.cloneNode(true);k.querySelectorAll("del,button,select").forEach(q=>q.replaceWith(q.tagName=="SELECT"?"___":" "));k.querySelectorAll(".gap").forEach(q=>q.replaceWith("___"));
  const t=k.textContent.replace(/\s+/g," ").trim(),p=t.match(/[^.!?]+[.!?]*["']?/g)||[t],f=(p.find(q=>q.includes(w))||t).trim();return f.split(" ").length>2&&f.length<=170?f:""}

let caja,vuelta;
function cerrar(){if(!caja)return;caja.remove();caja=null;try{vuelta?.focus({preventScroll:true})}catch{}}
function css(){if(document.getElementById("pal-css"))return;const s=document.createElement("style");s.id="pal-css";s.textContent=`
[lang=en]:not(html):not(button):not(input){cursor:pointer}
#pal,#pal-tip{color-scheme:light dark;font:17px/1.45 Overpass,"Atkinson Hyperlegible","Trebuchet MS",sans-serif;background:light-dark(#fff,#1f2229);color:light-dark(#15181f,#f2f3f7);box-sizing:border-box}
#pal *,#pal-tip *{box-sizing:border-box}
#pal{position:fixed;z-index:99;left:0;right:0;bottom:0;margin:auto;max-width:520px;max-height:85vh;overflow:auto;padding:20px 18px calc(18px + env(safe-area-inset-bottom,0px));border-radius:18px 18px 0 0;border:3px solid light-dark(#a3195b,#ff8fc0);border-bottom:0;box-shadow:0 0 0 100vmax #0007}
#pal h2{font-size:32px;line-height:1.1;margin:0;font-weight:800;overflow-wrap:anywhere}#pal p{margin:6px 0 0}#pal .q{font-size:15px;color:light-dark(#585e6c,#abb1c0)}
#pal button,#pal-tip button{font:inherit;font-weight:700;min-height:46px;padding:8px 16px;border-radius:8px;border:2px solid light-dark(#c3c8d3,#525969);background:none;color:inherit;cursor:pointer}
#pal .y{background:#a3195b;border-color:#a3195b;color:#fff}#pal .op{display:block;width:100%;text-align:left;margin-top:8px;font-weight:400}#pal .op[aria-pressed=true]{border-color:light-dark(#a3195b,#ff8fc0);box-shadow:inset 0 0 0 1px light-dark(#a3195b,#ff8fc0)}
#pal label{display:block;margin-top:14px;font-size:15px}#pal input{font:inherit;font-size:18px;width:100%;min-height:50px;margin-top:4px;padding:8px 12px;border-radius:8px;border:2px solid light-dark(#c3c8d3,#525969);background:light-dark(#fff,#15171c);color:inherit}
#pal .b{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}#pal .b .y{flex:1 1 150px}#pal :focus-visible,#pal-tip :focus-visible{outline:3px solid #ffd21f;outline-offset:2px}
#pal-tip{border:2px solid light-dark(#a3195b,#ff8fc0);border-radius:10px;padding:12px 14px;margin:0 0 20px;display:flex;gap:12px;align-items:center;justify-content:space-between}#pal-tip p{margin:0}#pal-tip button{flex:none}`;document.head.append(s)}
function pintar(w,ops,fr,aviso){
  css();const S=leer();let i=0;caja?.remove();caja=document.createElement("div");caja.id="pal";caja.setAttribute("role","dialog");caja.setAttribute("aria-label","Palabra: "+w);document.body.append(caja);
  const ver=()=>{const [b,es,n]=ops[i]||[w.toLowerCase(),"",""],ya=tiene(S.w,b)?S.w[b]:null;
    caja.innerHTML=`<h2 lang="en" style="cursor:default">${esc(b)}</h2>${b!=w.toLowerCase()?`<p class="q"><b lang="en">${esc(w)}</b>${n?`: ${n} ${esc(b)}`:""}</p>`:""}${es?`<p style="font-size:20px">${esc(es)}</p>`:`<p>${aviso||"No está en el diccionario. Puedes escribir tú la traducción."}</p>`}${ops.length>1?ops.map((o,k)=>k==i?"":`<button class="op" data-i="${k}">También puede ser <b lang="en">${esc(o[0])}</b>: ${esc(o[1])}</button>`).join(""):""}<label>Traducción para tu tarjeta<input id="pal-es" maxlength="80" autocomplete="off" value="${esc(ya?ya.es:es.split(";")[0])}"></label>${ya?'<p class="q">Ya está en Mis palabras.</p>':""}<div class="b"><button class="y" data-ok="1">${ya?"Guardar cambios":"Guardar palabra"}</button>${"speechSynthesis"in self?'<button data-voz="1">Escuchar</button>':""}${ya?'<button data-fuera="1">Quitar</button>':""}<button data-no="1">Cerrar</button></div><p class="q" id="pal-m" role="status"></p>`;
    caja.onclick=e=>{const q=e.target.closest("button");if(!q)return;const d=q.dataset,A=leer();
      if(d.i){i=+d.i;ver()}else if(d.voz)hablar(b);else if(d.no)cerrar();
      else if(d.fuera){delete A.w[b];guardar(A);avisar();cerrar()}
      else if(d.ok){const t=document.getElementById("pal-es").value.trim();if(!t){document.getElementById("pal-m").textContent="Escribe una traducción para guardarla.";return}
        const o=tiene(A.w,b)?A.w[b]:null;A.w[b]=o?{...o,es:t}:{es:t,fr,v:w,c:0,d:hoy(),t:Date.now()};
        if(guardar(A)){avisar();q.textContent="Guardada";q.disabled=true;setTimeout(cerrar,650)}else document.getElementById("pal-m").textContent="Este navegador no deja guardar datos. Prueba fuera del modo incógnito."}};
    caja.querySelector("[data-ok]").focus({preventScroll:true})};ver()}
const avisar=()=>dispatchEvent(new Event("mis-palabras"));
async function abrir(w,fr=""){vuelta=document.activeElement;try{await cargar();pintar(w,buscar(w),fr)}catch{pintar(w,[],fr,"No se ha podido cargar el diccionario. Puedes escribir tú la traducción.")}}
document.addEventListener("click",e=>{
  if(caja&&!caja.contains(e.target)){cerrar();e.preventDefault();e.stopPropagation();return}
  if(caja||e.target.closest("button,a,input,select,textarea,summary,label"))return;const z=e.target.closest("[lang=en]");if(!z||z==document.documentElement||String(getSelection()).length>1)return;
  const p=bajo(e.clientX,e.clientY);if(!p)return;abrir(p.w,frase(p.n,p.w))},true);
document.addEventListener("keydown",e=>{if(!caja)return;if(e.key=="Escape")cerrar();else if(e.key=="Enter"&&e.target.id=="pal-es"){e.preventDefault();caja.querySelector("[data-ok]").click()}if(e.key!="Tab")e.stopPropagation()},true);
/* Aviso de la primera vez */
function consejo(){css();try{if(document.documentElement.dataset.palabras=="no"||localStorage.getItem("mis-palabras-aviso"))return}catch{return}
  const m=document.querySelector("main");if(!m)return;const d=document.createElement("div");d.id="pal-tip";d.innerHTML="<p><b>Nuevo:</b> toca una palabra en inglés para ver qué significa y guardarla en tus tarjetas.</p><button>Vale</button>";d.querySelector("button").onclick=()=>{try{localStorage.setItem("mis-palabras-aviso","1")}catch{}d.remove()};m.id=="m"?m.before(d):m.prepend(d);if(m.id=="m"){d.style.cssText="max-width:868px;margin:20px max(4vw,16px) 0"}}
document.readyState=="loading"?addEventListener("DOMContentLoaded",consejo):consejo();
return{leer,guardar,hoy,GAP,cargar,buscar,abrir,hablar,esc}})();
