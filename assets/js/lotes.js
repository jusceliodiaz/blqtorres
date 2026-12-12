/* Tela de lotes (atualizacao 2026-11-18; fonte: _origem/lotes-20261118/Lotes.html = Loteamento v3).
   v3: painel a esquerda com a roda de quadras, mapa a direita, popup do lote ancorado no mapa,
   bandeja de comparacao com miniaturas; a camera nao se move sozinha ao escolher quadra ou filtro.
   Implantacao com os 290 lotes (assets/js/lotes-data.js), roda de quadras, filtros "O lote" e "Perto de",
   comparacao de ate 3 lotes e agua animada nos canais. Funciona abrindo o HTML direto (file://).
   Adaptacoes: ids com prefixo lt-, caminhos do site, sem palco proprio, sem tela final propria
   (o Proximo leva ao Sport Club; os lotes comparados aparecem no fechamento do site). */
(function(){
'use strict';
const DATA=window.RIBEIRAS_LOTES; if(!DATA)return; const LOTS=DATA.lots, IMG=DATA.img;
IMG.src='assets/img/lotes/implantacao.webp?v=2'; /* caminhos do site */
const NS='http://www.w3.org/2000/svg';
const $=id=>document.getElementById('lt-'+id);
const root=document.getElementById('lotes');if(!root||!DATA)return;
const ON=()=>document.body.dataset.scr==='lotes'; /* a tela so trabalha quando esta aberta */
const SC=()=>{const m=$('map');return (m.getBoundingClientRect().width/(m.offsetWidth||1))||1;}; /* escala do palco */
const CLUBE_PERTO=200;            // m, filtro "Perto do Social Club"
const MAX_CMP=3;

/* ---- ponte com a plataforma / Unreal (WebBrowser) ---- */
function emit(name,detail){
  try{const ue=window.ue&&window.ue.interface;if(ue&&typeof ue[name.toLowerCase()]==='function')ue[name.toLowerCase()](JSON.stringify(detail||{}));}catch(_){}
  try{if(window.parent!==window)window.parent.postMessage({source:'ribeiras-lotes',type:name,detail},'*');}catch(_){}
  window.dispatchEvent(new CustomEvent('ribeiras:'+name,{detail}));
}


/* ---- estado ---- */
const byId={};LOTS.forEach(l=>byId[l.id]=l);
const cmp=[], filt=new Set();
let selId=null, activeQ=null;
/* quadras: lotes de cada uma + posição da letra (lote mais próximo do centro do grupo, para cair sempre sobre um lote) */
const QUADRAS={};LOTS.forEach(l=>(QUADRAS[l.q]=QUADRAS[l.q]||{id:l.q,lots:[]}).lots.push(l));
const QIDS=Object.keys(QUADRAS).sort();
QIDS.forEach(q=>{const Q=QUADRAS[q];Q.lots.sort((a,b)=>a.n-b.n);
  const mx=Q.lots.reduce((s,l)=>s+l.c[0],0)/Q.lots.length,my=Q.lots.reduce((s,l)=>s+l.c[1],0)/Q.lots.length;
  let best=Q.lots[0],bd=1e18;Q.lots.forEach(l=>{const d=(l.c[0]-mx)**2+(l.c[1]-my)**2;if(d<bd){bd=d;best=l;}});Q.c=best.c;});
const fmtA=v=>v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+' m²';
const fmtM=v=>'≈ '+v.toLocaleString('pt-BR')+' m';
const POIS=DATA.pois||[];let poiSel=null;
const passes=l=>(!filt.has('agua')||l.agua)&&(!filt.has('mata')||l.mata)&&(!poiSel||l.dist[poiSel]<=CLUBE_PERTO);

/* ---- mapa: imagem + lotes ---- */
const map=$('map'),world=$('world'),svg=$('svg'),bg=$('bg');
bg.src=IMG.src;bg.width=IMG.w;bg.height=IMG.h;
svg.setAttribute('width',IMG.w);svg.setAttribute('height',IMG.h);svg.setAttribute('viewBox','0 0 '+IMG.w+' '+IMG.h);
const gLots=document.createElementNS(NS,'g'),gPins=document.createElementNS(NS,'g'),gBadge=document.createElementNS(NS,'g');
const spot=document.createElementNS(NS,'path');spot.setAttribute('class','spot hide');spot.setAttribute('mask','url(#landmask)');
const selTop=document.createElementNS(NS,'polygon');selTop.setAttribute('class','lot sel');selTop.style.pointerEvents='none';selTop.style.display='none';
svg.insertAdjacentHTML('afterbegin','<defs><mask id="landmask" maskUnits="userSpaceOnUse" x="0" y="0" width="'+IMG.w+'" height="'+IMG.h+'" style="mask-type:alpha"><image href="'+IMG.src+'" width="'+IMG.w+'" height="'+IMG.h+'"/></mask><pattern id="hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="rgba(218,214,197,.10)"/><line x1="0" y1="0" x2="0" y2="10" stroke="rgba(218,214,197,.45)" stroke-width="2.5"/></pattern></defs>');
const gPoi=document.createElementNS(NS,'g'),gQ=document.createElementNS(NS,'g');
svg.append(gLots,spot,selTop,gPins,gQ,gBadge,gPoi);
LOTS.forEach(l=>{
  const p=document.createElementNS(NS,'polygon');
  p.setAttribute('points',l.poly.map(q=>q.join(',')).join(' '));p.setAttribute('class','lot');p.dataset.id=l.id;
  gLots.appendChild(p);l._poly=p;
  const g=document.createElementNS(NS,'g');g.setAttribute('class','lpin');
  const r=document.createElementNS(NS,'rect'),t=document.createElementNS(NS,'text');
  g.append(r,t);gPins.appendChild(g);l._pin=g;l._r=r;l._t=t;
});
QIDS.forEach(q=>{const Q=QUADRAS[q];
  const g=document.createElementNS(NS,'g');g.setAttribute('class','qlab');g.dataset.q=q;
  const c=document.createElementNS(NS,'circle'),t=document.createElementNS(NS,'text');t.textContent=q;
  g.append(c,t);gQ.appendChild(g);Q._g=g;Q._c=c;Q._t=t;});

/* LOD dos numeros: tamanho em tela cresce devagar com o zoom e nunca passa da largura do lote */
let view={x:0,y:0,k:1},fitK=1,MINK=1,MAXK=1;
function layoutPins(){
  const z=view.k/fitK, hs=Math.min(26,13+5*Math.log2(Math.max(1,z)));   // altura do marcador em px de tela
  const full=z>=1.7;
  LOTS.forEach(l=>{
    const label=full?l.id:String(l.n);
    let h=hs/view.k; h=Math.min(h,l.w*0.62);
    if(l.id===selId)h=Math.max(h,Math.min(30,hs*1.3)/view.k);
    const fs=h*0.62, w=Math.max(h,fs*0.62*label.length+h*0.55);
    const x=l.c[0],y=l.c[1];
    l._r.setAttribute('x',x-w/2);l._r.setAttribute('y',y-h/2);l._r.setAttribute('width',w);l._r.setAttribute('height',h);l._r.setAttribute('rx',h/2);
    l._r.setAttribute('stroke-width',1/view.k*(l.id===selId?2:1));
    l._t.setAttribute('x',x);l._t.setAttribute('y',y+h*0.04);l._t.setAttribute('font-size',fs);l._t.textContent=label;
    l._t.style.display=(fs*view.k>=6.5)?'':'none';
  });
  QIDS.forEach(q=>{const Q=QUADRAS[q],r=Math.min(19,14+3*Math.log2(Math.max(1,z)))/view.k;
    Q._c.setAttribute('cx',Q.c[0]);Q._c.setAttribute('cy',Q.c[1]);Q._c.setAttribute('r',r);Q._c.setAttribute('stroke-width',1/view.k);
    Q._t.setAttribute('x',Q.c[0]);Q._t.setAttribute('y',Q.c[1]+r*0.06);Q._t.setAttribute('font-size',r*1.05);});
  layoutBadges();if(typeof layoutPoi==='function')layoutPoi();
  if(typeof placePop==='function')placePop();
}
function layoutBadges(){
  gBadge.textContent='';
  cmp.forEach((id,i)=>{const l=byId[id];const r=11/view.k*Math.min(1.6,Math.max(1,Math.sqrt(view.k/fitK)));
    const g=document.createElementNS(NS,'g');g.setAttribute('class','cbadge');
    const c=document.createElementNS(NS,'circle'),t=document.createElementNS(NS,'text');
    const bx=l.c[0]+l.w*0.42,by=l.c[1]-l.w*0.42;
    c.setAttribute('cx',bx);c.setAttribute('cy',by);c.setAttribute('r',r);c.setAttribute('stroke-width',1.5/view.k);
    t.setAttribute('x',bx);t.setAttribute('y',by+r*.06);t.setAttribute('font-size',r*1.15);t.textContent=i+1;
    g.append(c,t);gBadge.appendChild(g);});
}
function paintSpot(){
  const l=selId&&byId[selId];
  if(!l){spot.classList.add('hide');selTop.style.display='none';selTop.dataset.id='';return;}
  const pts=l.poly.map(q=>q.join(',')).join(' ');
  spot.setAttribute('d','M-4000,-4000H'+(IMG.w+4000)+'V'+(IMG.h+4000)+'H-4000Z M'+l.poly.map(q=>q.join(',')).join(' L')+'Z');
  spot.classList.remove('hide');selTop.setAttribute('points',pts);selTop.style.display='';
  if(selTop.dataset.id!==l.id){selTop.dataset.id=l.id;selTop.style.animation='none';void selTop.getBBox();selTop.style.animation='';}
}
function paint(){
  let n=0;const fActive=!!(filt.size||poiSel);
  LOTS.forEach(l=>{
    const ok=passes(l);if(ok)n++;
    const inQ=l.q===activeQ;
    l._pin.setAttribute('class','lpin'+(l.id===selId?' sel':'')+(ok?'':' off')+(inQ?'':' qhide'));
    l._poly.setAttribute('class','lot'+(l.imgdiff?' diff':'')+(activeQ?(inQ?' qon':' qdim'):'')+(l.id===selId?' sel':'')+(cmp.includes(l.id)?' cmp':'')+(fActive?(ok?' fon':' off'):''));
  });
  QIDS.forEach(q=>{const Q=QUADRAS[q],any=Q.lots.some(passes);
    Q._g.setAttribute('class','qlab'+(q===activeQ?' qhide':'')+(any?'':' off'));
    if(Q._w){Q._w.classList.toggle('on',q===activeQ);Q._w.classList.toggle('off',!any);}});
  $('qwheel').classList.toggle('sel',!!activeQ&&wheelQ===activeQ);
  if(typeof centerFromScroll==='function'&&wheelQ)centerFromScroll();
  paintSpot();
  const nf=filt.size+(poiSel?1:0);
  $('fcount').textContent=!nf?'':!n?'Nenhum lote atende a essa combinação. Desligue um dos filtros.':(n+' de '+LOTS.length+' lotes atendem '+(nf>1?'aos '+nf+' filtros':'ao filtro'));
  layoutPins();
}

/* ---- pan / zoom ---- */
let MW=1536,MH=1080;const PAD={l:6,r:6,t:10,b:10};
function computeFit(){
  const m=$('map');if(m.offsetWidth){MW=m.offsetWidth;MH=m.offsetHeight;} /* mapa 1536x1080 a direita do painel; no celular, o tamanho real */
  PAD.b=document.body.classList.contains('fluid')?10:120; /* palco: centraliza acima da linha do tempo */
  const aw=MW-PAD.l-PAD.r,ah=MH-PAD.t-PAD.b;fitK=Math.min(aw/IMG.w,ah/IMG.h)*0.9; /* enquadramento geral 10% menor que o encaixe total */MINK=fitK*0.92;MAXK=fitK*7;
}
function clamp(v){
  const w=IMG.w*v.k,h=IMG.h*v.k,m=260;
  /* arrastar funciona em qualquer zoom: mesmo com a implantacao inteira na tela, ela anda ate m px alem da borda */
  v.x=Math.min(Math.max(v.x,Math.min(0,MW-w)-m),Math.max(0,MW-w)+m);
  v.y=Math.min(Math.max(v.y,Math.min(0,MH-h)-m),Math.max(0,MH-h)+m);
  return v;
}
let raf=0;
function apply(){world.style.transform='translate('+view.x+'px,'+view.y+'px) scale('+view.k+')';map.classList.toggle('locked',view.k<=fitK*1.001);if(!raf)raf=requestAnimationFrame(()=>{raf=0;layoutPins();});}
function fitView(){computeFit();const k=fitK;return{k,x:PAD.l+((MW-PAD.l-PAD.r)-IMG.w*k)/2,y:PAD.t+((MH-PAD.t-PAD.b)-IMG.h*k)/2};}
let anim=null;
function animateTo(t,ms=650){
  cancelAnimationFrame(anim);const s={...view},t0=performance.now();
  const e=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
  (function step(now){const p=Math.min(1,(now-t0)/ms),q=e(p);
    view={x:s.x+(t.x-s.x)*q,y:s.y+(t.y-s.y)*q,k:s.k+(t.k-s.k)*q};apply();if(p<1)anim=requestAnimationFrame(step);})(t0);
}
function zoomAt(px,py,f,animate){
  const k=Math.min(MAXK,Math.max(MINK,view.k*f)),r=k/view.k;
  const t=clamp({k,x:px-(px-view.x)*r,y:py-(py-view.y)*r});
  animate?animateTo(t,320):(view=t,apply());
}
function local(e){const r=map.getBoundingClientRect(),s=SC();return[(e.clientX-r.left)/s,(e.clientY-r.top)/s];}
const ptrs=new Map();let drag=null,moved=0,pinch=null;
map.addEventListener('pointerdown',e=>{
  map.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,local(e));cancelAnimationFrame(anim);
  if(ptrs.size===1){drag={p:local(e),v:{...view}};moved=0;}
  if(ptrs.size===2){const[a,b]=[...ptrs.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),m:[(a[0]+b[0])/2,(a[1]+b[1])/2],v:{...view}};drag=null;moved=99;}
  idle();
});
map.addEventListener('pointermove',e=>{
  if(!ptrs.has(e.pointerId))return;const p=local(e);ptrs.set(e.pointerId,p);
  if(pinch&&ptrs.size===2){const[a,b]=[...ptrs.values()];const d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    const k=Math.min(MAXK,Math.max(MINK,pinch.v.k*d/pinch.d)),r=k/pinch.v.k;
    view=clamp({k,x:m[0]-(pinch.m[0]-pinch.v.x)*r,y:m[1]-(pinch.m[1]-pinch.v.y)*r});apply();return;}
  if(drag){const dx=p[0]-drag.p[0],dy=p[1]-drag.p[1];moved=Math.max(moved,Math.hypot(dx,dy));
    /* no enquadramento inicial o mapa fica travado; arrastar so depois de aproximar (botoes +, roda ou pinca) */
    if(moved>6&&view.k>fitK*1.001){map.classList.add('drag');view=clamp({k:view.k,x:drag.v.x+dx,y:drag.v.y+dy});apply();}}
});
function up(e){
  const wasTap=drag&&moved<=6&&ptrs.size===1;ptrs.delete(e.pointerId);map.classList.remove('drag');
  if(ptrs.size<2)pinch=null;
  if(wasTap){const el=document.elementFromPoint(e.clientX,e.clientY);
    const ql=el&&el.closest&&el.closest('.qlab');
    if(ql&&!ql.classList.contains('qhide'))setQuadra(ql.dataset.q);
    else if(el&&el.classList&&el.classList.contains('lot'))select(el.dataset.id===selId?null:el.dataset.id);else select(null);}
  if(!ptrs.size)drag=null;
}
map.addEventListener('pointerup',up);map.addEventListener('pointercancel',up);
map.addEventListener('wheel',e=>{e.preventDefault();const[x,y]=local(e);zoomAt(x,y,Math.exp(-e.deltaY*0.0015),false);},{passive:false});
map.addEventListener('dblclick',e=>{const[x,y]=local(e);zoomAt(x,y,2,true);});
$('zin').onclick=()=>zoomAt(MW/2,MH/2,1.6,true);
$('zout').onclick=()=>zoomAt(MW/2,MH/2,1/1.6,true);
$('zfit').onclick=()=>animateTo(fitView());

/* ---- quadras: seletor no rodapé + lista de lotes da quadra ativa ---- */
/* seletor em roda: arrasta para os lados, a letra do centro se destaca; toque nela para selecionar */
const qtrack=$('qtrack');let wheelQ=null;
QIDS.forEach(q=>{const b=document.createElement('button');b.className='qw';b.textContent=q;b.dataset.q=q;b.setAttribute('role','option');b.setAttribute('aria-label','Quadra '+q);
  qtrack.appendChild(b);QUADRAS[q]._w=b;});
/* rolagem cinética: arrasto 1:1, inércia ao soltar (atrito exponencial) e encaixe suave no item mais próximo */
function kinetic(el,o){
  const st={pos:el.scrollLeft,v:0,raf:0,mode:'',target:0,drag:null,moved:false,samples:[],user:false};
  const max=()=>el.scrollWidth-el.clientWidth;
  const setPos=p=>{st.pos=Math.max(0,Math.min(max(),p));el.scrollLeft=st.pos;o.onMove&&o.onMove();};
  const stop=()=>{cancelAnimationFrame(st.raf);st.raf=0;st.mode='';};
  let last=0;
  function loop(now){
    const dt=Math.min(40,now-last||16);last=now;
    if(st.mode==='coast'){
      setPos(st.pos+st.v*dt);st.v*=Math.pow(0.94,dt/16);                // atrito
      if(st.pos<=0||st.pos>=max())st.v=0;
      if(Math.abs(st.v)<0.06){if(o.snap){st.mode='spring';st.target=o.snap(st.pos);}else{st.user=false;return stop();}}
    }
    if(st.mode==='spring'){                                             // mola criticamente amortecida
      const k=0.0004,c=2*Math.sqrt(k),x=st.pos-st.target;st.v+=(-k*x-c*st.v)*dt;setPos(st.pos+st.v*dt);
      if(Math.abs(x)<0.4&&Math.abs(st.v)<0.02){setPos(st.target);st.v=0;const u=st.user;st.user=false;o.onRest&&o.onRest(u);return stop();}
    }
    st.raf=requestAnimationFrame(loop);
  }
  const run=mode=>{st.mode=mode;if(!st.raf){last=performance.now();st.raf=requestAnimationFrame(loop);}};
  el.addEventListener('pointerdown',e=>{if(e.button)return;stop();st.pos=el.scrollLeft;st.v=0;
    st.drag={x:e.clientX,p:st.pos,id:e.pointerId};st.moved=false;st.samples=[[performance.now(),e.clientX]];});
  el.addEventListener('pointermove',e=>{const d=st.drag;if(!d||e.pointerId!==d.id)return;
    const sc=SC(),dx=(e.clientX-d.x)/sc;
    if(!st.moved&&Math.abs(dx)>5){st.moved=true;el.setPointerCapture(e.pointerId);el.classList.add('drag');o.onStart&&o.onStart();}
    if(st.moved){setPos(d.p-dx);st.samples.push([performance.now(),e.clientX]);if(st.samples.length>6)st.samples.shift();}});
  const end=e=>{const d=st.drag;if(!d||e.pointerId!==d.id)return;st.drag=null;el.classList.remove('drag');
    if(!st.moved)return;
    const sm=st.samples,a=sm[0],b=sm[sm.length-1],dt=b[0]-a[0];
    st.v=dt>0&&performance.now()-b[0]<80?-(b[1]-a[1])/SC()/dt:0;st.v=Math.max(-4,Math.min(4,st.v));
    st.user=true;run('coast');};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
  el.addEventListener('click',e=>{if(st.moved){e.stopPropagation();e.preventDefault();st.moved=false;}},true);
  el.addEventListener('wheel',e=>{const d=Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX;if(!d)return;e.preventDefault();
    st.user=true;o.onStart&&o.onStart();
    if(o.step){const base=st.mode==='spring'?st.target:st.pos;st.target=o.snap(base+Math.sign(d)*o.step);st.v=0;run('spring');}
    else{st.v+=d*0.012;run('coast');}},{passive:false});
  return{to(p,animate){p=Math.max(0,Math.min(max(),p));st.user=false;if(!animate){stop();setPos(p);o.onRest&&o.onRest(false);return;}st.target=p;st.v=0;st.pos=el.scrollLeft;run('spring');},
    by(d){this.to((st.mode==='spring'?st.target:el.scrollLeft)+d,true);},sync(){st.pos=el.scrollLeft;}};
}
const QW=48;
const wheelK=kinetic(qtrack,{step:QW,onStart:()=>quadraMode(true),snap:p=>Math.round(p/QW)*QW,onRest:u=>{if(u){centerFromScroll();if(wheelQ&&wheelQ!==activeQ)setQuadra(wheelQ);}},onMove:()=>{if(!wraf)wraf=requestAnimationFrame(()=>{wraf=0;centerFromScroll();});}});
let wraf=0;
function wheelTo(q,smooth){const i=QIDS.indexOf(q);if(i<0)return;wheelK.to(i*QW,smooth);setCenter(q);}
function setCenter(q){if(wheelQ===q)return;if(QUADRAS[wheelQ])QUADRAS[wheelQ]._w.classList.remove('c');wheelQ=q;QUADRAS[q]._w.classList.add('c');
  $('qwheel').classList.toggle('sel',!!activeQ&&wheelQ===activeQ);}
function centerFromScroll(){const mid=qtrack.scrollLeft+qtrack.clientWidth/2;let best=QIDS[0],bd=1e9;
  QIDS.forEach(q=>{const b=QUADRAS[q]._w,d=Math.abs(b.offsetLeft+b.offsetWidth/2-mid);if(d<bd){bd=d;best=q;}
    const t=Math.max(0,1-d/(b.offsetWidth*2.6)),e=t*t*(3-2*t);           // suavizado
    b.style.transform='scale('+(0.8+0.5*e).toFixed(3)+')';
    b.style.opacity=((0.22+0.78*e)*(b.classList.contains('off')?0.45:1)).toFixed(3);});
  setCenter(best);}
qtrack.addEventListener('click',e=>{const b=e.target.closest('.qw');if(!b)return;const q=b.dataset.q;quadraMode(true);
  if(q!==wheelQ){wheelTo(q,true);setQuadra(q);}else setQuadra(activeQ===q?null:q);});
qtrack.addEventListener('keydown',e=>{const i=QIDS.indexOf(wheelQ);if(e.key==='ArrowRight'||e.key==='ArrowLeft')quadraMode(true);
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();const n=QIDS[Math.min(QIDS.length-1,Math.max(0,i+(e.key==='ArrowRight'?1:-1)))];wheelTo(n,true);setQuadra(n);QUADRAS[n]._w.focus({preventScroll:true});}});
function focusQuadra(q){
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;QUADRAS[q].lots.forEach(l=>l.poly.forEach(([x,y])=>{x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}));
  const pad=70,aw=MW-PAD.l-PAD.r,ah=MH-PAD.t-PAD.b;
  const k=Math.min(MAXK*0.45,Math.max(fitK,Math.min(aw/(x1-x0+2*pad),ah/(y1-y0+2*pad))));
  animateTo(clamp({k,x:PAD.l+aw/2-(x0+x1)/2*k,y:PAD.t+ah/2-(y0+y1)/2*k}),800);
}
function setQuadra(q,noFocus){
  activeQ=q&&QUADRAS[q]?q:null;if(!activeQ)quadraMode(false);if(activeQ&&activeQ!==wheelQ)wheelTo(activeQ,true);
  if(selId&&byId[selId].q!==activeQ)select(null);else paint();
  emit('setQuadra',{quadra:activeQ,lots:activeQ?QUADRAS[activeQ].lots.map(l=>l.id):[]});
}

/* ---- selecao ---- */
function focusLot(l){
  const z=Math.max(view.k,fitK*2.6),cx=(MW+PAD.l-PAD.r)/2,cy=(MH+PAD.t-PAD.b)/2;
  const vx=view.x+l.c[0]*view.k,vy=view.y+l.c[1]*view.k;
  if(view.k>=fitK*2.2&&vx>140&&vx<MW-140&&vy>220&&vy<MH-160)return;
  animateTo(clamp({k:z,x:cx-l.c[0]*z,y:cy-l.c[1]*z}));
}
/* ao escolher um lote o mapa aproxima 30% em volta dele; ao sair do lote volta ao enquadramento de antes */
let baseV=null;
function selZoom(l){
  if(l){if(!baseV)baseV={...view};const k=baseV.k*1.3,sx=baseV.x+l.c[0]*baseV.k,sy=baseV.y+l.c[1]*baseV.k;
    animateTo(clamp({k,x:sx-l.c[0]*k,y:sy-l.c[1]*k}),500);}
  else if(baseV){const b=baseV;baseV=null;animateTo(b,500);}
}
function select(id){
  selId=id;const l=id&&byId[id];
  if(l&&l.q!==activeQ){activeQ=l.q;wheelTo(activeQ,true);emit('setQuadra',{quadra:activeQ,lots:QUADRAS[activeQ].lots.map(o=>o.id)});}
  if(l){
    $('lName').textContent='Lote '+l.id;
    $('lTag').textContent='Quadra '+l.q;$('lTag').className='tag';
    $('lRows').innerHTML=
      '<div>Área<b>'+fmtA(l.area)+'</b></div>'+
      '<div>Frente para a água<b>'+(l.agua?'Sim':'Não')+'</b></div>'+
      '<div>Junto à mata<b>'+(l.mata?'Sim':'Não')+'</b></div>'+
      '<div>Até o Social Club<b>'+fmtM(l.clube)+'</b></div>'+
      '<div>Até o pórtico<b>'+fmtM(l.portico)+'</b></div>'+
      (poiSel&&poiSel!=='social'&&poiSel!=='portico'?'<div>Até o '+POIS.find(q=>q.id===poiSel).name+'<b>'+fmtM(l.dist[poiSel])+'</b></div>':'')+
      (l.imgdiff?'<p class="sub" style="margin-top:4px;font-size:13.5px">A imagem desta área ainda mostra o desenho anterior.</p>':'');
    updCmpBtn();
    emit('selectLot',{id:l.id,quadra:l.q,area:l.area});
  }
  $('pop').classList.toggle('on',!!l);$('pop').setAttribute('aria-hidden',l?'false':'true');
  selZoom(l);
  paint();
}
/* recorte do lote na implantacao (mesma tecnica do comparar), usado nas miniaturas da bandeja */
function lotCrop(l,w,h,mul){
  const xs=l.poly.map(p=>p[0]),ys=l.poly.map(p=>p[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
  const S=Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys));
  const vw=Math.max(S*mul,180),vh=vw*h/w;
  const nb=LOTS.filter(o=>o!==l&&Math.abs(o.c[0]-cx)<vw&&Math.abs(o.c[1]-cy)<vh).map(o=>'<polygon class="nb" points="'+o.poly.map(p=>p.join(',')).join(' ')+'"/>').join('');
  return '<svg viewBox="'+(cx-vw/2)+' '+(cy-vh/2)+' '+vw+' '+vh+'" preserveAspectRatio="xMidYMid slice"><image href="'+IMG.src+'" x="0" y="0" width="'+IMG.w+'" height="'+IMG.h+'"/>'+nb+'<polygon points="'+l.poly.map(p=>p.join(',')).join(' ')+'"/></svg>';
}
function renderTray(){
  const t=$('tthumbs');
  t.innerHTML=cmp.map(id=>{const l=byId[id];
    return '<div class="thumb'+(id===selId?' sel':'')+'" data-id="'+id+'" role="button" tabindex="0" aria-label="Lote '+id+'">'+lotCrop(l,174,116,3.4)+'<span class="tid">'+id+'</span><button type="button" class="trm" data-rm="'+id+'" aria-label="Remover lote '+id+'"><svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 2l10 10M12 2 2 12"/></svg></button></div>';}).join('');
  t.querySelectorAll('.thumb').forEach(el=>el.onclick=e=>{
    const rm=e.target.closest('[data-rm]');
    if(rm){cmp.splice(cmp.indexOf(rm.dataset.rm),1);updCmpBtn();paint();emit('compareLots',{ids:[...cmp]});return;}
    select(el.dataset.id);});
}
/* popup: acima do lote selecionado (abaixo, se nao couber) e acompanha o mapa ao arrastar/dar zoom.
   Medidas em px do palco a partir da posicao real do mapa (no celular o mapa fica na metade de cima). */
function placePop(){
  const l=selId&&byId[selId],p=$('pop');if(!l)return;
  const OX=map.offsetLeft,OY=map.offsetTop,RW=root.offsetWidth||1920,RH=root.offsetHeight||1080;
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;l.poly.forEach(([x,y])=>{x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);});
  const k=view.k,sx=OX+view.x+(x0+x1)/2*k,top=OY+view.y+y0*k,bot=OY+view.y+y1*k;
  const W=p.offsetWidth,H=p.offsetHeight,G=18;
  if(document.body.classList.contains('fluid')){p.style.left=((RW-W)/2)+'px';p.style.top=(OY+MH-H-12)+'px';p.classList.remove('away');return;} /* celular: fixo no pe do mapa */
  const left=Math.min(Math.max(sx-W/2,OX+16),RW-16-W);
  let t=top-G-H;if(t<OY+16)t=bot+G;t=Math.min(Math.max(t,16),RH-16-H);
  p.style.left=left+'px';p.style.top=t+'px';
  const cy=(top+bot)/2;p.classList.toggle('away',!(sx>OX&&sx<OX+MW&&cy>OY&&cy<OY+MH));
}
$('pclose').onclick=()=>select(null);
function updCmpBtn(){
  const b=$('btnAddCmp'),on=selId&&cmp.includes(selId);b.classList.toggle('on',!!on);
  b.querySelector('span').textContent=on?'Na comparação · remover':(cmp.length>=MAX_CMP?'Comparação cheia (3)':'Adicionar à comparação');
  $('cmpN').textContent=cmp.length;$('tray').classList.toggle('on',cmp.length>0);
  renderTray();
}
$('btnAddCmp').onclick=()=>{if(!selId)return;const i=cmp.indexOf(selId);
  if(i>=0)cmp.splice(i,1);else if(cmp.length<MAX_CMP)cmp.push(selId);else return;
  updCmpBtn();paint();emit('compareLots',{ids:[...cmp]});};

/* ---- filtros ---- */
/* pontos de interesse (equipamentos do PDF R08) */
POIS.forEach(p=>{
  const b=document.createElement('button');b.className='chip';b.dataset.p=p.id;b.innerHTML='<i></i>'+p.name; /* sem dica com os itens: o filtro mostra so o nome */
  $('fpoi').appendChild(b);
  const g=document.createElementNS(NS,'g');g.setAttribute('class','poi');
  g.innerHTML='<circle class="halo" r="1"/><circle class="dot" r="1"/><rect/><text></text>';g.querySelector('text').textContent=p.name;
  gPoi.appendChild(g);p._g=g;
});
function layoutPoi(){
  const k=view.k;POIS.forEach(p=>{const g=p._g,[x,y]=p.c,r=9/k;
    const h=g.querySelector('.halo'),d=g.querySelector('.dot'),rc=g.querySelector('rect'),tx=g.querySelector('text');
    h.setAttribute('cx',x);h.setAttribute('cy',y);h.setAttribute('r',r*2.6);d.setAttribute('cx',x);d.setAttribute('cy',y);d.setAttribute('r',r);
    const fs=16/k,w=(p.name.length*fs*0.56)+fs*1.6,hh=fs*2;tx.setAttribute('font-size',fs);tx.setAttribute('x',x+r*1.6+fs*0.8);tx.setAttribute('y',y-r*3.4);
    rc.setAttribute('x',x+r*1.6);rc.setAttribute('y',y-r*3.4-hh/2);rc.setAttribute('width',w);rc.setAttribute('height',hh);rc.setAttribute('rx',hh/2);
    g.classList.toggle('on',p.id===poiSel);});
}
/* camera: enquadra os lotes que passam no filtro (e o equipamento escolhido) */
function focusFiltered(){
  if(!filt.size&&!poiSel){animateTo(fitView());return;}
  const pts=[];LOTS.forEach(l=>{if(passes(l))l.poly.forEach(q=>pts.push(q));});
  const p=POIS.find(q=>q.id===poiSel);if(p)pts.push(p.c);
  if(!pts.length)return;
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;pts.forEach(([x,y])=>{x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);});
  const pad=60,aw=MW-PAD.l-PAD.r,ah=MH-PAD.t-PAD.b;
  const k=Math.min(MAXK*0.6,Math.max(fitK,Math.min(aw/(x1-x0+2*pad),ah/(y1-y0+2*pad))));
  const cx=(x0+x1)/2,cy=(y0+y1)/2;
  animateTo(clamp({k,x:PAD.l+aw/2-cx*k,y:PAD.t+ah/2-cy*k}),900);
}
/* imagem do local: só para os filtros "Perto de" (água e mata não têm imagem própria) */
const LI='assets/img/lotes/locais/';
const LOCAL_IMG={social:{src:LI+'social.webp'},pesca:{src:LI+'pesca.webp'},esporte:{src:LI+'esporte.webp'},
  beach:{src:LI+'beach.webp'},portico:{src:LI+'portico.webp',tag:'Imagem em prévia'}};
function updLocal(){
  const p=poiSel&&POIS.find(q=>q.id===poiSel),im=p&&LOCAL_IMG[p.id];
  $('local').classList.toggle('on',!!im);
  if(!im)return;
  $('localImg').src=im.src;$('localImg').alt=p.name;$('localName').textContent=p.name;$('localTag').textContent=im.tag||'';
  $('localItens').textContent=p.itens.map(t=>t.replace(/\s*\(.*?\)/g,'')).join(' · ');
}
/* busca por quadra (roda) e filtros do painel não convivem: mexer na roda deseleciona "O lote" e "Perto de"
   (os chips continuam habilitados); escolher um filtro desfaz a quadra ativa */
function quadraMode(on){
  if(!on||(!filt.size&&!poiSel))return;
  filt.clear();poiSel=null;
  root.querySelectorAll('#lt-filters .chip,#lt-fpoi .chip').forEach(c=>c.classList.remove('on'));
  updLocal();paint();emit('setLotFilter',{filters:[],perto:null});
}
function afterFilter(){updLocal();paint();emit('setLotFilter',{filters:[...filt],perto:poiSel});}
/* filtros combinados (pedido do cliente, 07/12/2026): cada chip liga e desliga sozinho e os grupos se somam,
   ex.: Frente para a água + Junto à mata + Perto do Social Club = só os lotes que atendem aos três (regra em passes()).
   Em "Perto de" vale um equipamento por vez: escolher outro troca o anterior. */
function setFilter(kind,key){
  if(kind==='f'){if(filt.has(key))filt.delete(key);else filt.add(key);}
  else poiSel=poiSel===key?null:key;
  if((filt.size||poiSel)&&activeQ)setQuadra(null,true);
  root.querySelectorAll('#lt-filters .chip').forEach(c=>c.classList.toggle('on',filt.has(c.dataset.f)));
  root.querySelectorAll('#lt-fpoi .chip').forEach(c=>c.classList.toggle('on',c.dataset.p===poiSel));
  afterFilter();
}
root.querySelectorAll('#lt-filters .chip').forEach(b=>b.onclick=()=>setFilter('f',b.dataset.f));
root.querySelectorAll('#lt-fpoi .chip').forEach(b=>b.onclick=()=>setFilter('p',b.dataset.p));

/* ---- comparar ---- */
function renderCmp(){
  const t=$('ctable'),L=cmp.map(id=>byId[id]);
  const rows=[
    ['Área',l=>fmtA(l.area),l=>l.area,'max'],
    ['Frente para a água',l=>l.agua?'Sim':'Não',l=>l.agua?1:0,'max'],
    ['Junto à mata',l=>l.mata?'Sim':'Não',l=>l.mata?1:0,'max'],
    ...POIS.map(p=>['Até o '+p.name,l=>fmtM(l.dist[p.id]),l=>l.dist[p.id],'min'])
  ];
  let h='<div class="cell hd k"></div>';
  for(let i=0;i<3;i++){const l=L[i];h+='<div class="cell hd">'+(l?'<b>'+l.id+'</b><button data-rm="'+l.id+'" aria-label="Remover"><svg viewBox="0 0 14 14" stroke="currentColor" stroke-width="1.4"><path d="M2 2l10 10M12 2 2 12"/></svg></button>':'<span class="empty">Toque em um lote e adicione</span>')+'</div>';}
  // formas na mesma escala
  let S=0;L.forEach(l=>{const xs=l.poly.map(p=>p[0]),ys=l.poly.map(p=>p[1]);S=Math.max(S,Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys));});
  h+='<div class="shape k" style="font-size:16px">Na implantação</div>';
  for(let i=0;i<3;i++){const l=L[i];if(!l){h+='<div class="shape"></div>';continue;}
    const xs=l.poly.map(p=>p[0]),ys=l.poly.map(p=>p[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
    const vw=Math.max(S*2.6,180),vh=vw*190/300;
    const nb=LOTS.filter(o=>o!==l&&Math.abs(o.c[0]-cx)<vw&&Math.abs(o.c[1]-cy)<vh).map(o=>'<polygon class="nb" points="'+o.poly.map(p=>p.join(',')).join(' ')+'"/>').join('');
    h+='<div class="shape"><svg viewBox="'+(cx-vw/2)+' '+(cy-vh/2)+' '+vw+' '+vh+'" preserveAspectRatio="xMidYMid slice"><image href="'+IMG.src+'" x="0" y="0" width="'+IMG.w+'" height="'+IMG.h+'"/>'+nb+'<polygon points="'+l.poly.map(p=>p.join(',')).join(' ')+'"/></svg></div>';}
  rows.forEach(([k,f,v,best])=>{
    h+='<div class="cell k">'+k+'</div>';
    let bv=null;if(v&&L.length>1){const vals=L.map(v);bv=best==='max'?Math.max(...vals):Math.min(...vals);if(vals.every(x=>x===bv))bv=null;}
    for(let i=0;i<3;i++){const l=L[i];h+='<div class="cell'+(l&&bv!==null&&v(l)===bv?' best':'')+'">'+(l?f(l):'')+'</div>';}
  });
  t.innerHTML=h;
  t.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{cmp.splice(cmp.indexOf(b.dataset.rm),1);updCmpBtn();paint();renderCmp();emit('compareLots',{ids:[...cmp]});if(!cmp.length)closeCmp();});
}
function openCmp(){renderCmp();$('cmp').classList.add('on');$('cmp').setAttribute('aria-hidden','false');}
function closeCmp(){$('cmp').classList.remove('on');$('cmp').setAttribute('aria-hidden','true');}
$('btnCmp').onclick=()=>{select(null);openCmp();};
$('btnClrCmp').onclick=()=>{if(!cmp.length)return;cmp.length=0;updCmpBtn();paint();closeCmp();emit('compareLots',{ids:[]});};$('cmpClose').onclick=()=>{closeCmp();animateTo(fitView(),900);};

/* ---- voltar / recomecar ----
   "Voltar ao mapa" usa o data-go do site; a tela final e a do site (lista os lotes comparados). */
function reset(){baseV=null;cmp.length=0;activeQ=null;filt.clear();poiSel=null;root.querySelectorAll('#lt-filters .chip,#lt-fpoi .chip').forEach(b=>b.classList.remove('on'));
  closeCmp();updCmpBtn();updLocal();select(null);view=fitView();apply();emit('resetExperience',{});}
/* Voltar ao mapa: limpa a selecao antes do data-go do site levar ao mapa */
if($('btnBack'))$('btnBack').addEventListener('click',()=>{closeCmp();select(null);setQuadra(null,true);emit('backToMap',{});}); /* o botao saiu; a navegacao e pela linha do tempo */
/* tocar fora do popup (painel, fundo...) fecha o popup; o mapa trata o proprio toque (outro lote troca, area vazia fecha) */
root.addEventListener('pointerdown',e=>{if(!selId||!ON())return;if(e.target.closest('#lt-pop,#lt-map,.zoom,#lt-tray,#lt-cmp'))return;select(null);},true);
addEventListener('keydown',e=>{if(!ON()||e.key!=='Escape')return;if($('cmp').classList.contains('on'))closeCmp();else if(selId)select(null);else if(activeQ)setQuadra(null);});

/* ---- dica de gesto ---- */
let hintT=null;function idle(){$('hint').classList.remove('on');clearTimeout(hintT);}
/* API p/ Unreal (WebBrowser) ou plataforma */
window.RibeirasLotes={select:id=>byId[id]&&select(id),
  getSelected:()=>selId,getQuadra:()=>activeQ,setQuadra:q=>setQuadra(q),getCompare:()=>[...cmp],reset,
  byId:id=>byId[id],
  /* chamado pelo site ao abrir a tela: reenquadra (o tamanho pode ter mudado) e mostra a dica de gesto */
  enter(){computeFit();if(!selId&&!activeQ&&!filt.size&&!poiSel){view=fitView();apply();}
    $('hint').classList.add('on');clearTimeout(hintT);hintT=setTimeout(()=>$('hint').classList.remove('on'),4500);}};
addEventListener('resize',()=>{if(ON()){computeFit();placePop();}});

/* ---- luz ambiente + água real nos canais internos ---- */
(function(){
  const cv=$('glow'),bgCtx=cv.getContext('2d');
  const cw=$('canalWater'),wctx=cw.getContext('2d');
  const W=1536,H=1080,CW=1690,CH=1132,CS=0.5;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let dpr=1;
  function size(){
    dpr=Math.min(2,(window.devicePixelRatio||1)*SC());
    cv.width=W*dpr;cv.height=H*dpr;
  }
  size();addEventListener('resize',size);


  // ---- Máscaras dos canais internos (pré-geradas a partir da implantação; funcionam abertas direto do disco) ----
  const loadImg=src=>{const im=new Image();im.src=src;return im;};
  const canalMask=loadImg('assets/img/lotes/canais-mascara.webp'),canalDepthMask=loadImg('assets/img/lotes/canais-profundidade.webp');
  const ready=im=>im.complete&&im.naturalWidth>0;


  // Textura procedural fina e sutil (tileable) de micro-ondulações e brilho leve na água
  const WT=256,waterPat=(()=>{
    const c=document.createElement('canvas');c.width=WT;c.height=WT;
    const x=c.getContext('2d'),id=x.createImageData(WT,WT),d=id.data;
    const k=Math.PI*2/WT;
    for(let y=0;y<WT;y++)for(let px=0;px<WT;px++){
      const u=px*k,v=y*k;
      const w1=Math.sin(u*4+Math.cos(v*3)*1.2)+Math.cos(v*5-Math.sin(u*3)*1.1);
      const w2=Math.sin((u+v)*6+Math.sin((u-v)*4))+Math.cos((u-v)*5);
      const val=Math.max(0,1-Math.abs(w1*0.5+w2*0.35)*0.7);
      const caustic=Math.pow(val,4.0);
      const o=(y*WT+px)*4;
      d[o]=190;d[o+1]=236;d[o+2]=238;d[o+3]=Math.round(caustic*30);
    }
    x.putImageData(id,0,0);
    return wctx.createPattern(c,'repeat');
  })();



  let last=0;
  function draw(now){
    if(!reduce)requestAnimationFrame(draw);
    if(document.hidden||!ON()||(!reduce&&now-last<28))return; /* parado fora da tela de lotes */
    last=now;const t=now/1000;

    // 1. Luz ambiente suave sobre o mapa
    bgCtx.setTransform(dpr,0,0,dpr,0,0);bgCtx.clearRect(0,0,W,H);

    const gx=W*(0.6+0.18*Math.sin(t*0.05)),gy=H*(0.32+0.12*Math.cos(t*0.037));
    const rg=bgCtx.createRadialGradient(gx,gy,0,gx,gy,860);
    rg.addColorStop(0,'rgba(214,176,112,.10)');
    rg.addColorStop(.45,'rgba(163,139,106,.035)');
    rg.addColorStop(1,'rgba(163,139,106,0)');
    bgCtx.fillStyle=rg;bgCtx.fillRect(0,0,W,H);

    const k=view.k;

    // 3. Água real nos canais internos (margens rasas turquesa -> centro profundo + textura de ondas)
    wctx.setTransform(1,0,0,1,0,0);
    wctx.clearRect(0,0,CW,CH);
    if(!ready(canalMask))return;                  // máscara ainda carregando
    wctx.save();
    wctx.setTransform(CS,0,0,CS,0,0);

    // Camada base turquesa-esmeralda (parte rasa junto às margens)
    const wg=wctx.createLinearGradient(700,1100,2550,2200);
    wg.addColorStop(0,'rgba(26,104,114,0.56)');
    wg.addColorStop(0.5,'rgba(30,114,122,0.52)');
    wg.addColorStop(1,'rgba(22,92,106,0.58)');
    wctx.fillStyle=wg;
    wctx.fillRect(550,1020,2130,1215);

    {
      wctx.setTransform(1,0,0,1,0,0);
      wctx.globalCompositeOperation='destination-in';
      wctx.drawImage(canalMask,0,0);
      wctx.globalCompositeOperation='source-over';
      // Camada de profundidade no centro do rio/lagoa (fade suave a partir das margens)
      if(ready(canalDepthMask)){
        wctx.globalAlpha=0.62;
        wctx.drawImage(canalDepthMask,0,0);
        wctx.globalAlpha=1;
      }
      wctx.setTransform(CS,0,0,CS,0,0);
    }

    // Duas camadas bem finas e sutis de micro-ondulação/brilho
    if(waterPat){
      wctx.save();
      wctx.globalCompositeOperation='screen';
      wctx.globalAlpha=0.22;
      wctx.scale(0.18,0.18);
      wctx.translate(t*18,t*11);
      wctx.fillStyle=waterPat;
      wctx.fillRect(550/0.18-t*18,1020/0.18-t*11,2130/0.18,1215/0.18);
      wctx.restore();

      wctx.save();
      wctx.globalCompositeOperation='screen';
      wctx.globalAlpha=0.16;
      wctx.scale(0.24,0.24);
      wctx.translate(-t*13,t*15);
      wctx.fillStyle=waterPat;
      wctx.fillRect(550/0.24+t*13,1020/0.24-t*15,2130/0.24,1215/0.24);
      wctx.restore();
    }

    {
      wctx.setTransform(1,0,0,1,0,0);
      wctx.globalCompositeOperation='destination-in';
      wctx.drawImage(canalMask,0,0);
      wctx.globalCompositeOperation='source-over';
      wctx.setTransform(CS,0,0,CS,0,0);
    }


    wctx.restore();

  }
  requestAnimationFrame(draw);
})();

/* ---- inicio ---- */
view=fitView();apply();paint();wheelTo(QIDS[0],false);updCmpBtn();
})();
