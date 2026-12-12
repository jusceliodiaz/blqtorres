/* Tela REGIAO (atualizacao 2026-11-18; fonte original em _origem/regiao-20261118).
   Um so mapa aquarelado (6500x5016 px), vista de cima em three.js, com camera fixa (sem zoom) em todas as abas:
   Caminhos (a malha cresce ao abrir e fica visivel nas outras abas), Destinos (rota azul pela malha),
   Canais (agua navegavel mais clara, barcos, tags Clube do Rio e Social Club),
   Arredores (tags numeradas, areas azuis e sanfona com texto e foto no painel).
   Sempre visiveis: tag RIBEIRAS, contorno do Ribeiras e a malha viaria.

   Adaptado para abrir o HTML direto (file://), sem servidor e sem internet:
   - three.js r160 local (assets/vendor/three-r160.js, script classico -> window.THREE), sem OrbitControls (camera fixa);
   - dados em assets/js/regiao-data.js (window.REG_DATA / REG_CANAIS), no lugar do fetch do JSON;
   - texturas em data URI (assets/js/regiao-tex.js): o WebGL recusa imagens lidas de arquivo local;
   - tudo carrega so na primeira vez que a tela abre; o mapa 2D (mesmo enquadramento) aparece enquanto isso.
   O editor (?editar) ficou na fonte original, porque precisa do servidor para salvar. */
(function(){
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const reg=$('#reg');if(!reg)return;

/* ---------- abas ---------- */
let tab='caminhos';
function setTab(t){
  tab=t;reg.dataset.tab=t;
  $$('#tabs button').forEach(b=>{b.classList.toggle('on',b.dataset.t===t);b.setAttribute('aria-selected',b.dataset.t===t);});
  $$('#reg .pane').forEach(p=>p.classList.toggle('on',p.dataset.tab===t));
  selDest(-1,true);selNear(-1,true);
  if(G)G.tab(t);
}

/* ---------- foto em destaque no mapa (palco): Clube de Praia e Clube do Rio (Apresentacao.pdf, 08/12/2026) ----------
   Destinos: ao tocar no destino (Clube de Praia ou Clube do Rio). Canais e Arredores nao mostram mais o cartao.
   No celular a foto fica no painel (sanfona dos Destinos, item do Canais, sanfona dos Arredores). */
const FOTOS={
  praia:{img:'assets/img/regiao/destinos/clube-praia.jpg',t:'Clube de Praia na Beira-Mar',
    s:'Espaço exclusivo para os moradores na Av. Beira-Mar, com área de estar, banheiros e serviços de apoio. O serviço de praia já funciona neste verão; a estrutura completa será entregue no verão de 2027/2028.'},
  rio:{img:'assets/img/regiao/arredores/clube-rio.jpg',t:'Clube do Rio',
    s:'A 12 minutos de catamarã do Social Club, com saídas a cada 30 minutos. O atracadouro recebe as embarcações dos condôminos a partir de janeiro de 2030; a entrega final do clube, de uso exclusivo dos condôminos, está prevista para 2032.'}
};
let destSel=-1,fotoK=null;
function updFoto(){
  const fig=$('#rfoto');if(!fig)return;
  /* so em Destinos (09/12/2026): em Canais e Arredores o cartao saiu, fica so a tag do Clube do Rio no mapa */
  const k=tab==='destinos'?($$('#dl button')[destSel]||{dataset:{}}).dataset.foto:null;
  const f=k&&FOTOS[k];
  if(f&&k!==fotoK){const im=fig.querySelector('img');im.src=f.img;im.alt=f.t;fig.querySelector('b').textContent=f.t;fig.querySelector('span').textContent=f.s;fotoK=k;}
  fig.classList.toggle('on',!!f);
}
$$('#tabs button').forEach(b=>{b.setAttribute('role','tab');b.onclick=()=>{if(b.dataset.t!==tab)setTab(b.dataset.t);};});

/* ---------- destinos: rota do portico ate cada destino ---------- */
function selDest(d,quiet){
  destSel=d;
  $$('#dl button').forEach((b,k)=>{b.classList.toggle('on',k===d);b.setAttribute('aria-pressed',k===d);
    const f=b.nextElementSibling;if(f&&f.classList.contains('nf'))f.classList.toggle('on',k===d);});   /* celular: foto dentro do painel */
  updFoto();
  $$('#reg .dest').forEach((p,k)=>p.classList.toggle('on',k===d));
  $$('#reg .orig').forEach((p,k)=>p.classList.toggle('on',k===d));
  if(G&&!quiet)G.select(d);
}
$$('#dl button').forEach((b,k)=>b.onclick=()=>selDest(b.classList.contains('on')?-1:k));   /* tocar de novo fecha */

/* ---------- arredores: sanfona no painel (texto e foto da apresentacao) + tags numeradas no mapa ---------- */
let nearSel=-1;
function selNear(i,quiet){nearSel=i;
  $$('#nl button').forEach((b,k)=>{b.classList.toggle('on',k===i);b.setAttribute('aria-expanded',k===i);});
  $$('#nl .nf').forEach((b,k)=>b.classList.toggle('on',k===i));
  $$('#pinlayer .near:not(.rio)').forEach((p,k)=>p.classList.toggle('on',k===i));
  updFoto();
  if(G&&!quiet)G.near(i);
}
function buildNearUI(list){
  $$('#pinlayer .near:not(.rio)').forEach(e=>e.remove());
  const n=k=>String(k+1).padStart(2,'0');
  $('#nl').innerHTML=list.map((a,k)=>'<button type="button" aria-expanded="false"><i>'+n(k)+'</i><p><b>'+a.nome+'</b></p></button>'+
    '<div class="nf" data-id="'+a.id+'"><div><span>'+a.sub+'</span><img src="assets/img/regiao/arredores/'+a.id+'.jpg" alt="'+a.nome+'"></div></div>').join('');
  $$('#nl img').forEach(im=>im.onerror=()=>im.remove());
  $$('#nl button').forEach((b,k)=>b.onclick=()=>selNear(k===nearSel?-1:k));
  const pl=$('#pinlayer');
  list.forEach((a,k)=>{const e=document.createElement('div');e.className='near';
    e.innerHTML='<span class="pt"></span><span class="w"><span class="lb"><i>'+n(k)+'</i>'+a.nome+'</span><span class="st"></span></span>';
    e._p=a.p;e.querySelector('.lb').onclick=()=>selNear(k===nearSel?-1:k);pl.appendChild(e);});
}
/* tags Clube do Rio e Social Club (aba Canais) */
function buildRioUI(D){
  $$('#pinlayer .near.rio').forEach(e=>e.remove());
  [['clubeRio','Clube do Rio'],['clubeSocial','Social Club']].forEach(([k,nome])=>(D[k]||[]).forEach(p=>{const e=document.createElement('div');e.className='near rio';e._p=p;
    e.innerHTML='<span class="pt"></span><span class="w"><span class="lb">'+nome+'</span><span class="st"></span></span>';$('#pinlayer').appendChild(e);}));
}

/* ---------- mapa 2D (sem WebGL, ou enquanto o 3D carrega): lista e tags ja funcionam sobre a imagem ---------- */
let ui=false;
function ui2d(){
  if(ui||!window.REG_DATA)return;ui=true;
  buildNearUI(window.REG_DATA.arredores||[]);buildRioUI(window.REG_DATA);
  if(nearSel>=0)selNear(nearSel,true);
  if(!G){reg.classList.add('d2');place2d();}
}
function place2d(){
  if(G||!ui)return;const im=$('#map2d'),pl=$('#pinlayer');
  const a=im.getBoundingClientRect(),b=pl.getBoundingClientRect();if(!a.width||!b.width)return;
  $$('#pinlayer .near').forEach(e=>{const p=e._p;if(!p)return;
    e.style.left=(a.left-b.left+p[0]/6500*a.width)+'px';e.style.top=(a.top-b.top+p[1]/5016*a.height)+'px';});
}
addEventListener('resize',()=>place2d());
$('#map2d').addEventListener('load',()=>place2d());

/* ---------- carregamento sob demanda ---------- */
const load=src=>new Promise((ok,err)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>err(new Error('nao carregou '+src));document.head.appendChild(s);});
let G=null,loading=null,active=false;
function boot(){
  /* dados primeiro (pequeno): lista dos Arredores e tags aparecem mesmo se o 3D falhar ou demorar */
  if(!loading)loading=(window.REG_DATA?Promise.resolve():load('assets/js/regiao-data.js?v=4')).then(ui2d)
    .then(()=>load('assets/vendor/three-r160.js')).then(()=>load('assets/js/regiao-tex.js?v=3'))
    .then(init3d).catch(e=>{console.warn('Regiao: fica o mapa 2D',e);});
  return loading;
}

/* ============ MAPA (three.js, vista de cima, camera fixa) ============ */
async function init3d(){
  const THREE=window.THREE;
  const canvas=$('#map3d');
  let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}catch(e){console.warn('sem WebGL, fica o mapa 2D');return;}
  const MW=6500,MH=5016,H=16,W=H*MW/MH;      /* px do mapa e mundo (mesma escala nos dois eixos) */
  const PXW=W/MW;                            /* px do mapa -> unidade do mundo */
  const TL=new THREE.TextureLoader();
  const [tex,maskTex]=await Promise.all([TL.loadAsync(window.REG_TEX.base),TL.loadAsync(window.REG_TEX.mask)]);
  window.REG_TEX=null; /* libera as strings grandes */
  const DATA=window.REG_DATA,CAN=window.REG_CANAIS||[];
  DATA.destinos=DATA.destinos||[];
  const mpx=([x,y])=>[x/MW,y/MH];
  const toW=(p,y=0)=>{const [u,v]=mpx(p);return new THREE.Vector3((u-.5)*W,y,(v-.5)*H);};

  const scene=new THREE.Scene();
  scene.background=new THREE.Color('#142840');

  /* chao: aquarela; hiC clareia a agua navegavel (mascara) na aba Canais */
  tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=renderer.capabilities.getMaxAnisotropy();
  maskTex.colorSpace=THREE.NoColorSpace;
  const groundMat=new THREE.ShaderMaterial({
    uniforms:{map:{value:tex},cm:{value:maskTex},hiC:{value:0}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D map,cm;uniform float hiC;varying vec2 vUv;
      void main(){vec3 c=texture2D(map,vUv).rgb;float k=texture2D(cm,vUv).r;
        c=mix(c,min(c*1.45+.06,vec3(1.)),hiC*k);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        }`});
  const gGeo=new THREE.PlaneGeometry(W,H);gGeo.rotateX(-Math.PI/2);
  scene.add(new THREE.Mesh(gGeo,groundMat));

  /* areas dos arredores: poligonos (sem borda) num canvas sobre o chao */
  const AREA_COR=['#2E7DB0'];
  const AC=document.createElement('canvas');AC.width=2048;AC.height=Math.round(2048*MH/MW);const actx=AC.getContext('2d');
  const areaTex=new THREE.CanvasTexture(AC);areaTex.colorSpace=THREE.SRGBColorSpace;areaTex.anisotropy=renderer.capabilities.getMaxAnisotropy();
  const areaMat=new THREE.MeshBasicMaterial({map:areaTex,transparent:true,opacity:0,depthWrite:false});
  const areaMesh=new THREE.Mesh(gGeo,areaMat);areaMesh.position.y=.002;areaMesh.renderOrder=2;areaMesh.visible=false;scene.add(areaMesh);
  let areaSel=-1;
  function drawAreas(){
    actx.clearRect(0,0,AC.width,AC.height);const s=AC.width/MW;
    DATA.arredores.forEach((a,k)=>{if(!a.area||a.area.length<3)return;
      actx.beginPath();a.area.forEach(([x,y],i)=>i?actx.lineTo(x*s,y*s):actx.moveTo(x*s,y*s));actx.closePath();
      actx.globalAlpha=areaSel<0?.5:k===areaSel?.5:.15;actx.fillStyle=AREA_COR[k%AREA_COR.length];actx.fill();});
    actx.globalAlpha=1;areaTex.needsUpdate=true;}
  drawAreas();
  /* contorno do Ribeiras (DATA.projeto): linha navy fina, sempre visivel */
  const OC=document.createElement('canvas');OC.width=4096;OC.height=Math.round(4096*MH/MW);const octx=OC.getContext('2d');
  const outTex=new THREE.CanvasTexture(OC);outTex.colorSpace=THREE.SRGBColorSpace;outTex.anisotropy=renderer.capabilities.getMaxAnisotropy();
  const outMesh=new THREE.Mesh(gGeo,new THREE.MeshBasicMaterial({map:outTex,transparent:true,depthWrite:false}));outMesh.position.y=.003;outMesh.renderOrder=2;scene.add(outMesh);
  (function drawOutline(){const P=DATA.projeto||[],s=OC.width/MW;
    if(P.length>2){octx.beginPath();P.forEach(([x,y],i)=>i?octx.lineTo(x*s,y*s):octx.moveTo(x*s,y*s));octx.closePath();
      octx.lineJoin='round';octx.strokeStyle='#142840';octx.lineWidth=5;octx.stroke();}
    outTex.needsUpdate=true;})();

  /* camera: sempre de cima e fixa */
  const FOV=30,TAN=Math.tan(THREE.MathUtils.degToRad(FOV/2));
  let AS=16/9;
  const cam=new THREE.PerspectiveCamera(FOV,AS,.1,100);
  const fluid=()=>document.body.classList.contains('fluid');
  /* px do mapa: centro da tela e altura visivel (BR-101, Ribeiras e destinos entre o painel e os botoes).
     No celular (tela em pe, painel embaixo) o mesmo trecho cabe na largura e sobe para a metade de cima. */
  const VISTA={x:3405,y:1840,h:3182};
  function place(){
    let c=toW([VISTA.x,VISTA.y]),d=VISTA.h*PXW/(2*TAN);
    if(fluid()){const wv=VISTA.h*PXW*1.35;d=wv/(2*TAN*AS);c=toW([VISTA.x+120,VISTA.y]);c.z+=d*TAN*.55;}
    cam.position.set(c.x,d,c.z+.001);cam.lookAt(c);}

  /* pins (HTML) */
  const v3=new THREE.Vector3();
  const pinOf=(el,p,lift=.02)=>({el,p:toW(p,lift)});
  let homePin=null,destPins=[],nearPins=[],entPins=[],rioPins=[];
  function buildRio(){if(!$$('#pinlayer .near.rio').length)buildRioUI(DATA);   /* tags da aba Canais (ja criadas no 2D) */
    rioPins=$$('#pinlayer .near.rio').map(e=>pinOf(e,e._p,.03));}
  function buildHome(){homePin=pinOf($('#reg .home'),DATA.home||[MW/2,MH/2]);}
  function buildDest(){
    $$('#pinlayer .dest,#pinlayer .orig').forEach(e=>e.remove());
    const mk=c=>{const e=document.createElement('div');e.className=c;$('#pinlayer').appendChild(e);return e;};
    destPins=DATA.destinos.flatMap((r,k)=>{const P=routes[k]?routes[k].P:(r.pts.length?r.pts:[[0,0]]);return [pinOf(mk('dest'),P[P.length-1],.04),pinOf(mk('orig'),P[0],.04)];});}
  function buildNear(){if(!ui)buildNearUI(DATA.arredores);nearPins=$$('#pinlayer .near:not(.rio)').map((e,k)=>pinOf(e,DATA.arredores[k].p,.03));}
  function buildEnt(){
    entPins.forEach(e=>e.el.remove());
    entPins=(DATA.entradas||[]).map(en=>{const e=document.createElement('div');e.className='ent';
      e.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>';
      $('#pinlayer').appendChild(e);return {el:e,p:toW(en.p,.05),q:toW([en.p[0]+en.dir[0]*30,en.p[1]+en.dir[1]*30],.05)};});}
  buildHome();buildNear();buildRio();

  /* linhas: cada vertice do tubo tem "dd" (distancia de revelacao); o trecho aparece quando rev passa de dd */
  const lineMat=col=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,
    uniforms:{rev:{value:1e9},op:{value:0},hd:{value:0},col:{value:new THREE.Color(col)}},
    vertexShader:`attribute float dd;varying float vD;void main(){vD=dd;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float rev,op,hd;uniform vec3 col;varying float vD;
      void main(){if(vD>rev)discard;
        vec3 c=mix(col,vec3(1.,.97,.9),smoothstep(.22,0.,rev-vD)*hd*.8);
        gl_FragColor=vec4(c,op);
        #include <colorspace_fragment>
        }`});
  /* tubo sobre uma polilinha reta (px do mapa): a mesma via desenhada por linhas diferentes fica exatamente sobreposta */
  function tubeOf(pts,r,col,dv,lift=.012){
    const P=pts.map(p=>toW(p,lift));
    const cum=[0];for(let i=1;i<P.length;i++)cum.push(cum[i-1]+P[i].distanceTo(P[i-1]));
    const L=cum[cum.length-1]||1;dv=dv||cum;
    const M=P.length-1,curve=new THREE.Curve();
    curve.getPoint=(t,o=new THREE.Vector3())=>{const f=Math.min(M,Math.max(0,t*M)),j=Math.min(M-1,Math.floor(f));return o.copy(P[j]).lerp(P[j+1],f-j);};
    curve.getPointAt=curve.getPoint;
    curve.getTangentAt=curve.getTangent=(t,o=new THREE.Vector3())=>{const f=t*M,j=Math.min(M-1,Math.max(0,Math.round(f)));
      const a=P[Math.max(0,j-(f<=j?1:0))],b=P[Math.min(M,j+(f>=j?1:0))];return o.subVectors(b,a).normalize();};
    const n=M,geo=new THREE.TubeGeometry(curve,n,r,8,false);
    const uv=geo.attributes.uv,dd=new Float32Array(uv.count);
    for(let i=0;i<uv.count;i++){const f=Math.min(M,uv.getX(i)*M),j=Math.min(M-1,Math.floor(f));dd[i]=dv[j]+(dv[j+1]-dv[j])*(f-j);}
    geo.setAttribute('dd',new THREE.BufferAttribute(dd,1));
    const m=new THREE.Mesh(geo,lineMat(col));m.renderOrder=3;m.visible=false;scene.add(m);
    /* sombra marinho suave por baixo: da leitura sobre o mapa claro */
    const sg=new THREE.TubeGeometry(curve,n,r*1.9,8,false);sg.setAttribute('dd',new THREE.BufferAttribute(dd,1));
    const sh=new THREE.Mesh(sg,lineMat('#0d1b2c'));sh.position.set(.006,-.008,.01);sh.renderOrder=2;sh.visible=false;scene.add(sh);
    return {mesh:m,sh,len:L};}
  const lineSet=(o,op,rev,hd)=>{for(const [m,k] of [[o.mesh,1],[o.sh,.3]]){const u=m.material.uniforms;u.op.value=op*k;u.rev.value=rev;u.hd.value=hd*(k===1?1:0);m.visible=op>.01;}};
  const disposeLine=o=>{for(const m of [o.mesh,o.sh]){scene.remove(m);m.geometry.dispose();m.material.dispose();}};

  const BRANCO='#FFFFFF',AZUL_N='#6FA8F0',AZUL='#2C7BD0',R_N=.027,R_E=.015; /* vias novas mais fortes e grossas (pedido do cliente 04/12) */
  const AGUA='#8FE3F0'; /* trajeto de catamara ate o Clube do Rio (aba Destinos): claro, para ler sobre o rio escuro */

  /* destinos: a rota segue a malha (Dijkstra) pelos pontos de destinos[].pts (1o = saida, ultimo = destino);
     os trechos de ligacao aparecem em branco junto com a linha azul por cima de todo o percurso */
  let routes=[];
  function pathOn(wp){
    const nodes=NET.nodes;if(!nodes.length||wp.length<2)return null;
    const near=p=>nodes.reduce((a,n)=>Math.hypot(n.p[0]-p[0],n.p[1]-p[1])<Math.hypot(a.p[0]-p[0],a.p[1]-p[1])?n:a);
    const seq=wp.map(near),P=[],K=[];
    for(let s=0;s<seq.length-1;s++){const A=seq[s],B=seq[s+1];if(A===B)continue;
      const dist=new Map([[A,0]]),prev=new Map(),Q=[A],done=new Set();
      while(Q.length){Q.sort((a,b)=>dist.get(a)-dist.get(b));const a=Q.shift();if(done.has(a))continue;done.add(a);if(a===B)break;
        for(const [b,w,k] of a.e){const nd=dist.get(a)+w;if(nd<(dist.has(b)?dist.get(b):Infinity)){dist.set(b,nd);prev.set(b,[a,k]);Q.push(b);}}}
      if(!prev.has(B))continue;const chain=[];let c=B;while(c!==A){const [a,k]=prev.get(c);chain.unshift([c,k]);c=a;}
      if(!P.length)P.push(A.p);for(const [n,k] of chain){P.push(n.p);K.push(k);}}
    return P.length>1?{P,K}:null;}
  function buildRoutes(){routes.forEach(r=>r&&r.parts.forEach(disposeLine));
    routes=DATA.destinos.map(r=>{
      /* trajeto de barco (catamara): segue a polilinha do rio como esta, fora da malha viaria */
      if(r.agua&&r.pts&&r.pts.length>1){const P=r.pts,cum=[0];
        for(let i=1;i<P.length;i++)cum.push(cum[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1])*PXW);
        return {parts:[tubeOf(P,R_N,AGUA,cum,.016)],P,len:cum[cum.length-1],target:0,op:0,t0:0};}
      const pa=pathOn(r.pts||[]);if(!pa)return null;
      const cum=[0];for(let i=1;i<pa.P.length;i++)cum.push(cum[i-1]+Math.hypot(pa.P[i][0]-pa.P[i-1][0],pa.P[i][1]-pa.P[i-1][1])*PXW);
      const parts=[];let i=0;
      while(i<pa.K.length){if(pa.K[i]!=='l'){i++;continue;}let j=i;while(j<pa.K.length&&pa.K[j]==='l')j++;
        parts.push(tubeOf(pa.P.slice(i,j+1),R_E,BRANCO,cum.slice(i,j+1)));i=j;}
      parts.push(tubeOf(pa.P,R_N,AZUL,cum,.016));
      return {parts,P:pa.P,len:cum[cum.length-1],target:0,op:0,t0:0};});}

  /* caminhos: vertices proximos viram um so, pontas encostam na via vizinha, trechos repetidos saem;
     a rede cresce a partir do ponto mais baixo (Dijkstra pela propria rede) */
  const SNAP=48;
  function network(){
    const L=[...DATA.novas.map(r=>({k:'n',pts:r.pts.map(p=>[...p])})),...DATA.existentes.map(r=>({k:'e',pts:r.pts.map(p=>[...p])})),
      ...(DATA.ligacoes||[]).map(r=>({k:'l',pts:r.pts.map(p=>[...p])}))].filter(l=>l.pts.length>1);
    for(const a of L)for(const end of [0,a.pts.length-1]){const p=a.pts[end];let best=null;
      for(const b of L){if(b===a)continue;for(let i=0;i<b.pts.length-1;i++){const [x0,y0]=b.pts[i],[x1,y1]=b.pts[i+1],dx=x1-x0,dy=y1-y0;
        const t=Math.max(0,Math.min(1,((p[0]-x0)*dx+(p[1]-y0)*dy)/((dx*dx+dy*dy)||1))),q=[x0+dx*t,y0+dy*t],d=Math.hypot(q[0]-p[0],q[1]-p[1]);
        if(d<SNAP*1.3&&(!best||d<best.d))best={d,b,i,q};}}
      if(best){p[0]=best.q[0];p[1]=best.q[1];best.b.pts.splice(best.i+1,0,[best.q[0],best.q[1]]);}}
    const V=[];for(const l of L)for(const p of l.pts)V.push(p);
    const par=V.map((_,i)=>i),f=i=>par[i]===i?i:(par[i]=f(par[i]));
    for(let i=0;i<V.length;i++)for(let j=i+1;j<V.length;j++)if(Math.hypot(V[i][0]-V[j][0],V[i][1]-V[j][1])<SNAP)par[f(i)]=f(j);
    const grp={};V.forEach((p,i)=>{(grp[f(i)]=grp[f(i)]||[]).push(p);});
    for(const g of Object.values(grp)){const mx=g.reduce((s,p)=>s+p[0],0)/g.length,my=g.reduce((s,p)=>s+p[1],0)/g.length;g.forEach(p=>{p[0]=mx;p[1]=my;});}
    const key=p=>Math.round(p[0])+','+Math.round(p[1]),N={};
    const node=p=>N[key(p)]||(N[key(p)]={p:[p[0],p[1]],e:[],d:Infinity});
    for(const l of L){l.pts=l.pts.filter((p,i)=>!i||key(p)!==key(l.pts[i-1]));
      for(let i=0;i<l.pts.length-1;i++){const a=node(l.pts[i]),b=node(l.pts[i+1]),w=Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1])*PXW;a.e.push([b,w,l.k]);b.e.push([a,w,l.k]);}}
    /* distancias do crescimento (so vias de Caminhos): raiz = ponto mais baixo */
    const all=Object.values(N),nodes=all.filter(n=>n.e.some(e=>e[2]!=='l'));if(!nodes.length)return {lines:[],nodes:all,maxD:1};
    const yRoot=Math.max(...nodes.map(n=>n.p[1]));
    while(nodes.some(n=>n.d===Infinity)){
      const r=nodes.filter(n=>n.d===Infinity).reduce((a,b)=>b.p[1]>a.p[1]?b:a);r.d=(yRoot-r.p[1])*PXW*.6;
      const Q=[r];while(Q.length){Q.sort((a,b)=>a.d-b.d);const a=Q.shift();for(const [b,w,k] of a.e)if(k!=='l'&&a.d+w<b.d){b.d=a.d+w;Q.push(b);}}}
    const used=new Set(),out=[];
    for(const l of L){let run=[];
      const flush=()=>{if(run.length>1)out.push({k:l.k,pts:run});run=[];};
      for(let i=0;i<l.pts.length-1;i++){const ka=key(l.pts[i]),kb=key(l.pts[i+1]),ek=ka<kb?ka+'|'+kb:kb+'|'+ka;
        if(used.has(ek)){flush();continue;}used.add(ek);if(!run.length)run.push(l.pts[i]);run.push(l.pts[i+1]);}
      flush();}
    return {lines:out,nodes:all,N,key,maxD:Math.max(...nodes.map(n=>n.d))};}

  const ringGeo=new THREE.TorusGeometry(.07,.016,10,48),discGeo=new THREE.CircleGeometry(.07,40);
  const discMat=new THREE.MeshBasicMaterial({color:'#FFFFFF',transparent:true,opacity:0,depthWrite:false}),ringMat=new THREE.MeshBasicMaterial({color:'#142840',transparent:true,opacity:0,depthWrite:false});
  let CR=[],rings=[],NET={maxD:1,nodes:[]},GROW=4;
  function buildPaths(){
    NET=network();
    CR=NET.lines.filter(l=>l.k!=='l').map(l=>tubeOf(l.pts,l.k==='n'?R_N:R_E,l.k==='n'?AZUL_N:BRANCO,l.pts.map(p=>NET.N[NET.key(p)].d)));
    GROW=Math.max(2.5,Math.min(5,NET.maxD/2.2));
    rings=DATA.rotatorias.map(p=>{let best=null;for(const n of NET.nodes.filter(n=>n.d<Infinity)){const d=Math.hypot(n.p[0]-p[0],n.p[1]-p[1]);if(!best||d<best[0])best=[d,n];}
      const m=new THREE.Mesh(ringGeo,ringMat.clone());const dk=new THREE.Mesh(discGeo,discMat.clone());dk.renderOrder=3.5;dk.position.z=-.002;m.add(dk);
      m.rotation.x=-Math.PI/2;m.position.copy(toW(p,.03));m.renderOrder=4;m.visible=false;scene.add(m);
      return {m,d:best&&best[0]<200?best[1].d:0};});
    buildEnt();buildRoutes();}
  buildPaths();buildDest();

  /* barcos: so na aba Canais; seguem as linhas de centro dos canais */
  const hs=new THREE.Shape();hs.moveTo(-.05,-.016);hs.lineTo(.022,-.016);hs.quadraticCurveTo(.048,-.012,.062,0);hs.quadraticCurveTo(.048,.012,.022,.016);hs.lineTo(-.05,.016);hs.closePath();
  const hullGeo=new THREE.ExtrudeGeometry(hs,{depth:.014,bevelEnabled:false});hullGeo.rotateX(-Math.PI/2);
  const cabGeo=new THREE.BoxGeometry(.03,.012,.022);cabGeo.translate(-.012,.02,0);
  const wakeGeo=new THREE.PlaneGeometry(.2,.07);wakeGeo.rotateX(-Math.PI/2);wakeGeo.translate(-.15,.002,0);
  const hullMat=new THREE.MeshBasicMaterial({color:'#F2EEE3'}),cabMat=new THREE.MeshBasicMaterial({color:'#142840'});
  const wakeMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},op:{value:1}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform float t,op;varying vec2 vUv;void main(){float y=abs(vUv.y-.5),x=vUv.x;
      float v=smoothstep(.07,0.,abs(y-(1.-x)*.42))*(.55+.45*sin(x*40.-t*6.));
      float c=smoothstep(.12,0.,y)*smoothstep(.55,1.,x);
      float a=(v*.6+c*.5)*pow(x,1.4)*op;if(a<.01)discard;gl_FragColor=vec4(vec3(.97,.96,.92),a);
      #include <colorspace_fragment>
      }`});
  const boatCurves=CAN.filter(c=>c.pts.length>=15).map(c=>new THREE.CatmullRomCurve3(c.pts.map(p=>toW(p,.006)),false,'centripetal',.5));
  const boats=[];
  boatCurves.forEach((cv,k)=>{const L=cv.getLength(),n=Math.max(1,Math.min(4,Math.round(L/2.2)));
    for(let i=0;i<n;i++){const g=new THREE.Group();g.add(new THREE.Mesh(hullGeo,hullMat),new THREE.Mesh(cabGeo,cabMat),new THREE.Mesh(wakeGeo,wakeMat));
      g.children[2].renderOrder=2;g.visible=false;scene.add(g);const dir=(k+i)%2?1:-1;
      boats.push({g,cv,u:(i+.3+Math.random()*.4)/n,v:(.13+Math.random()*.06)/L*dir,ph:Math.random()*6});}});
  const tg=new THREE.Vector3();
  let cT0=performance.now()/1000;   /* abre em Caminhos: a rede cresce na entrada */

  /* estado */
  let gtab=tab,sel=-1;
  const fade={canais:0,destinos:0,arredores:0,caminhos:0};fade[gtab]=1;

  function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(w,h,false);
    AS=w/h;cam.aspect=AS;cam.updateProjectionMatrix();place();}
  new ResizeObserver(resize).observe(canvas);
  resize();

  const pv=new THREE.Vector3();
  const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
  let last=performance.now();
  const frame=now=>{
    const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=Math.max(last,now);const T=now/1000;
    for(const k in fade)fade[k]+=((k===gtab?1:0)-fade[k])*Math.min(1,dt*3.2);

    groundMat.uniforms.hiC.value=fade.canais;
    areaMat.opacity=fade.arredores;areaMesh.visible=fade.arredores>.01;

    /* destinos: a rota se desenha do portico ate o destino */
    routes.forEach(r=>{if(!r)return;r.op+=(r.target*fade.destinos-r.op)*.08;
      const p=sm(0,2,T-r.t0);for(const o of r.parts)lineSet(o,r.op,p*r.len+.001,0);});

    /* caminhos: a rede cresce de baixo para cima e fica visivel em todas as abas */
    const ct=T-cT0,rev=Math.max(0,ct-.3)*(NET.maxD/GROW)+.001,growing=rev<NET.maxD+.3?1:0;
    CR.forEach(r=>lineSet(r,1,rev,growing));
    rings.forEach(r=>{const k=sm(r.d,r.d+.35,rev);r.m.visible=k>0;r.m.material.opacity=k;r.m.children[0].material.opacity=k;r.m.scale.setScalar(.3+.7*k);});
    entPins.forEach(e=>e.el.classList.toggle('on',gtab==='caminhos'&&rev>NET.maxD));

    /* barcos: so em Canais */
    wakeMat.uniforms.t.value=T;wakeMat.uniforms.op.value=fade.canais;
    for(const b of boats){b.u=((b.u+b.v*dt)%1+1)%1;
      const k=Math.min(sm(0,.04,b.u),sm(1,.96,b.u))*fade.canais;
      b.cv.getPointAt(b.u,b.g.position);b.cv.getTangentAt(b.u,tg);if(b.v<0)tg.negate();
      b.g.rotation.set(0,Math.atan2(-tg.z,tg.x),.05*Math.sin(T*2.2+b.ph));b.g.scale.setScalar(Math.max(k,.0001));b.g.visible=k>.01;}

    renderer.render(scene,cam);

    /* pins: % da tela pela projecao */
    for(const {el,p} of [homePin,...destPins,...nearPins,...rioPins]){v3.copy(p).project(cam);el.style.left=((v3.x+1)/2*100)+'%';el.style.top=((1-v3.y)/2*100)+'%';el.style.visibility=v3.z>1?'hidden':'';}
    entPins.forEach(e=>{v3.copy(e.p).project(cam);pv.copy(e.q).project(cam);
      e.el.style.left=((v3.x+1)/2*100)+'%';e.el.style.top=((1-v3.y)/2*100)+'%';
      const ang=Math.atan2(-(pv.y-v3.y),(pv.x-v3.x)*AS);e.el.querySelector('svg').style.transform='rotate('+ang+'rad)';});
  };

  G={
    tab(t){gtab=t;sel=-1;areaSel=-1;drawAreas();routes.forEach(r=>r&&(r.target=0));},
    select(d){sel=d;routes.forEach((r,k)=>{if(!r)return;r.target=k===d?1:0;if(k===d)r.t0=performance.now()/1000;});},
    near(i){areaSel=i;drawAreas();},          /* sem zoom por lugar: o enquadramento geral fica */
    replay(){cT0=performance.now()/1000;},
    snap(){resize();},
    run(on){last=performance.now();renderer.setAnimationLoop(on?frame:null);}
  };
  reg.classList.remove('d2');reg.classList.add('gl');console.info('Regiao: mapa 3D pronto');
  G.run(active);
}

/* ---------- integracao com o site (app-v2.js chama ao abrir e sair da tela) ---------- */
window.REGIAO={
  /* abre sempre em Caminhos, com a malha crescendo, como a tela original */
  enter(){active=true;setTab('caminhos');if(G){G.snap();G.replay();G.run(true);}else{boot();requestAnimationFrame(()=>place2d());setTimeout(place2d,400);}},
  leave(){active=false;if(G)G.run(false);},
  preload(){boot();}
};
})();
