(function(){
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const stage=$('#stage');
/* V2: dois modos de layout.
   - palco: tela grande (totem/desktop) -> palco 1920x1080 escalado, como no original.
   - fluido: celular/tablet -> o palco ocupa a viewport em px reais e o CSS reorganiza as telas. */
const FLUID_BELOW=0.6; /* abaixo de 60% do palco os toques ficam pequenos demais */
let VW=1920,VH=1080,FLUID=false;
const TAB_FORCE=/[?&]tab=1(&|$)/.test(location.search);
function fit(){
  /* no celular o navegador pode alargar a viewport ate caber o palco de 1920px;
     screen.* garante que a decisao use o tamanho real do aparelho */
  const w=Math.min(innerWidth,screen.width||innerWidth),h=Math.min(innerHeight,screen.height||innerHeight);
  /* tablet deitado (toque, lado menor >= 560px, ex.: Redmi Pad 2 ~1024x640): fica no palco, com os menus a esquerda
     como no totem, mesmo abaixo de 60%; body.tab aumenta botoes e textos para o dedo (padrao.css). ?tab=1 forca, para testar */
  const TAB=(TAB_FORCE||matchMedia('(pointer: coarse)').matches)&&w>h&&Math.min(w,h)>=560&&Math.min(w/1920,h/1080)>=.4&&Math.min(w/1920,h/1080)<.75; /* totem touch (1920) nao e tablet */
  document.body.classList.toggle('tab',TAB);
  FLUID=!TAB&&Math.min(w/1920,h/1080)<FLUID_BELOW;
  const s=Math.min(innerWidth/1920,innerHeight/1080);document.body.classList.toggle('fluid',FLUID);
  if(FLUID){stage.style.transform=stage.style.width=stage.style.height='';VW=stage.clientWidth;VH=stage.clientHeight;}
  else{
    /* palco sem tarjas: no minimo 1920x1080, e cresce no eixo que sobra para preencher a janela */
    VW=Math.round(innerWidth/s);VH=Math.round(innerHeight/s);
    stage.style.width=VW+'px';stage.style.height=VH+'px';
    stage.style.transform='translate(-50%,-50%) scale('+s+')';
  }
  stage.style.setProperty('--vw',VW+'px');
}
fit();
/* celular ou modo economia de dados: nao baixa antes da hora o que a pessoa talvez nao abra (three.js + textura da Regiao, ~9 MB) */
const LITE=FLUID||!!(navigator.connection&&navigator.connection.saveData);
const stageScale=()=>stage.getBoundingClientRect().width/stage.offsetWidth;

/* ---------- dados ---------- */
const IMG='assets/img/renders/';
const IV='?v=20261208'; /* versao das imagens: troque ao substituir um arquivo com o mesmo nome, para o navegador nao usar a copia antiga */
/* duas resolucoes (08/12/2026): renders/ = alta (cobre 3840x2160; plantas com 6000 px; mapa 6000 px) para totem e tablet;
   renders/m/ = celular (layout fluid: cobre 2880x1620; plantas 2400 px). As duas entram no download offline. */
const MOB=FLUID;
const IMGR=IMG+(MOB?'m/':'');
const I=n=>IMGR+n+'.webp'+IV;
/* celular: o mapa aereo, o minimapa e a abertura passam para a versao leve */
/* mapa aereo, minimapa e abertura: a versao do celular vem por <picture> no index.html (max-width 999px) */
const T=n=>IMG+'thumb/'+n+'.webp'+IV;
/* videos: todos os aparelhos (totem, desktop, tablet, celular) tocam o mesmo .mp4 em qualidade cheia (10/12/2026). */
/* vidHD (4K): so no totem/desktop; o tablet (body.tab) e o celular (fluid) nao decodificam 4K com folga e ficam com o vid normal */
/* hdFit: o 4K do cliente vem um pouco mais fechado que o render/voo (z = zoom, o = ponto fixo em fracao do quadro, medidos com SIFT).
   Na ida, o fim do voo amplia ate esse enquadramento; na volta, o voo comeca nele e relaxa. Sem hdFit o 4K tem o mesmo enquadramento. */
function heroFit(){const h=$('#hero').firstChild,im=CH[ci]&&CH[ci].img[0];
  return (h&&h.tagName==='VIDEO'&&im&&im.hdFit&&/_4k/.test(h.currentSrc||h.src))?im.hdFit:null;}
const vidOf=im=>(im.vidHD&&!FLUID&&!document.body.classList.contains('tab'))?im.vidHD:im.vid;
/* videos do index.html com data-hd (tela inicial): no totem/desktop trocam para o 4K; se o 4K falhar, voltam ao <source> normal */
$$('video[data-hd]').forEach(v=>{if(FLUID||document.body.classList.contains('tab'))return;
  const lo=v.querySelector('source');if(v.dataset.hdposter)v.poster=v.dataset.hdposter;v.src=v.dataset.hd;
  v.addEventListener('error',()=>{if(lo&&v.getAttribute('src')){v.removeAttribute('src');v.load();v.play().catch(()=>{});}},{once:true});
  v.load();v.play().catch(()=>{});});
const WEBM=false; /* 10/12/2026: os .webm (VP9 CRF 34) ficavam com qualidade baixa; agora todos tocam o .mp4 em qualidade cheia */
const VS=u=>WEBM?u.replace(/\.mp4(\?|$)/,'.webm$1'):u; /* miniaturas de 480px para os cards */
/* ordem da visita (botao Proximo, numeracao, dock e rota do minimapa):
   1 Portico > 2 Beach Tennis Center > 3 Social Club > 4 Sport Club (subtopico: Wellness Club) > 5 Fishing Club > 6 Regiao > 7 Quem assina > 8 Lotes > 9 Fim da visita
   (nomes dos clubes conforme o cliente, 04/12/2026; Wellness Club como subtopico do Sport Club, 08/12/2026) */
const CH=[
 {id:'portico',n:'01',verb:'Chegar',t:'Pórtico',x:78.6,y:84.5,
  p:'A estrada fica para trás e a alameda começa. É por aqui que se chega ao Ribeiras.',
  prog:['Três acessos','Guarita blindada','Administração','Ambulatório'],
  img:[{f:'TOR_01_Portico_Acesso_EF',c:'Acesso principal',vid:'assets/video/TOR_01_Portico_loop.mp4?v=3',vidHD:'assets/video/TOR_01_Portico_loop_4k_v3.mp4?v=1',vpostHD:'assets/video/TOR_01_Portico_loop_4k_v3_poster.webp?v=1'}],plan:I('TOR_PB_05_Ampliacao_Portico_P1'),
  vooOff:'TOR_01_Portico_voo_v2',vooMap:{s:.97525,tx:136.4,ty:-8.84,w:2232,h:928,t:2},vooFim:{o:'42% 52%',z:1.025}}, /* 12/12/2026: voo desativado (fade seco), a pedido */ /* 11/12/2026: voo novo (personal_ia_camera-inicia-no-aereo-im); o fim do voo (1920x1080) e mais aberto que o loop: vooMap leva o quadro do voo ao loop (SIFT) */ /* voo em video do mapa ao Portico (_ida) e de volta (_volta, o mesmo filme invertido), 09/12/2026 */
 {id:'beach',n:'02',verb:'Jogar',t:'Beach Tennis Center',x:57.2,y:67.5,
  p:'Areia sob a grande cobertura e ao sol. Entre uma partida e outra, o gourmet abre para as quadras.',
  prog:['2 quadras cobertas','3 quadras descobertas','Espaço gourmet'],
  img:[{f:'TOR_06_Quadras_Beach_Externas_EF',c:'Beach Tennis Center',vid:'assets/video/TOR_06_Beach_loop.mp4?v=2',vidHD:'assets/video/TOR_06_Beach_loop_4k_v2.mp4?v=1',vpostHD:'assets/video/TOR_06_Beach_loop_4k_v2_poster.webp?v=1'},{f:'TOR_14_Quadras_Cobertas_P2_v3',c:'Quadras cobertas'},{f:'TOR_13_Gourmet_Beach_P2',c:'Espaço gourmet'}],plan:I('TOR_PB_06_Ampliacao_Clube_Beach_Tenis_P1'),
  vooOff:'TOR_06_Beach_voo'}, /* 10/12/2026: voo desativado (fade normal) */ /* voo do mapa ao Beach (09/12/2026); a camera ja chega parada, sem vooFim */
 {id:'social',n:'03',verb:'Encontrar',t:'Social Club',x:51.4,y:56.5,
  p:'O centro da vida no Ribeiras. Do deck parte o catamarã; em volta dele, a família inteira encontra o seu lugar.',
  prog:['Piscinas adulto e infantil','Restaurante e bar','Kids e teens','Deck e catamarã'],
  img:[{f:'TOR_04_Clube_Social_EF',c:'Social Club',vid:'assets/video/TOR_04_Clube_Social_loop.mp4?v=1',vidHD:'assets/video/TOR_04_Clube_Social_loop_4k.mp4?v=1',vpostHD:'assets/video/TOR_04_Clube_Social_loop_4k_poster.webp?v=1'},{f:'TOR_32_Clube_Social_Lateral_EF_v2',c:'Vista lateral'},{f:'TOR_15_Restaurant_EF',c:'Restaurante'},{f:'TOR_16_Bar_EF',c:'Bar'}],plan:null}, /* Social Club: entra com o mesmo fade dos outros pontos (sem a sequencia de voo) */
 {id:'esportivo',n:'04',verb:'Treinar',t:'Sport Club',x:44.8,y:87,
  p:'Corpo em movimento no mesmo endereço. Treinar cedo, nadar ao fim do dia, receber os amigos à noite.',
  prog:['Piscina semiolímpica','Academia de 300 m²','Padel e tênis no saibro','Futebol 7','Salão de festas'],
  img:[{f:'TOR_21_Piscina_Coberta_EF_v2',c:'Piscina coberta',vid:'assets/video/TOR_21_Piscina_loop.mp4?v=3',vidHD:'assets/video/TOR_21_Piscina_loop_4k_v2.mp4?v=1',vpostHD:'assets/video/TOR_21_Piscina_loop_4k_v2_poster.webp?v=1'},{f:'TOR_19_Quadras_Tenis_EF_v4',c:'Quadra de tênis'},{f:'TOR_07_Clube_Esportivo_Externo_EF',c:'Vista externa'},{f:'TOR_26_Fitness_EF',c:'Academia'}],plan:null},
 /* Wellness Club: subtopico do Sport Club (sub:'esportivo'), pedido do cliente em 08/12/2026.
    Abre por uma aba dentro do Sport Club; nao tem pino, ponto no minimapa nem etapa propria na linha do tempo. */
 {id:'wellness',sub:'esportivo',n:'04',verb:'Cuidar-se',t:'Wellness Club',x:47.6,y:85,
  p:'Um lugar para desacelerar. Spa, recovery, saunas e hidromassagem dividem o mesmo silêncio.',
  prog:['Spa','Recovery room','Saunas','Hidromassagem'],
  img:[{f:'TOR_22_Spa_EF',c:'Spa',vid:'assets/video/TOR_22_Spa_loop.mp4?v=3',vidHD:'assets/video/TOR_22_Spa_loop_4k_v2.mp4?v=1',vpostHD:'assets/video/TOR_22_Spa_loop_4k_v2_poster.webp?v=1',vpost:'assets/video/TOR_22_Spa_loop_poster.webp?v=2'},{f:'TOR_25_Recovery_Room_EF',c:'Recovery room'}],plan:null},
 {id:'pesca',n:'05',verb:'Navegar',t:'Fishing Club',x:18.6,y:82,
  p:'À beira do Mampituba, onde o filme começou. Daqui os barcos saem para o rio, e voltam com histórias para a sala de troféus.',
  prog:['Gourmet','Sala de troféus','Garagem náutica','Atracadouro'],
  img:[{f:'TOR_05_Clube_Pesca_EF',c:'Fishing Club',vid:'assets/video/TOR_05_Pesca_loop_v3.mp4?v=1',vidHD:'assets/video/TOR_05_Pesca_loop_4k.mp4?v=1',vpostHD:'assets/video/TOR_05_Pesca_loop_4k_poster.webp?v=1'},{f:'TOR_11_Gourmet_Pesca_P2',c:'Gourmet'},{f:'TOR_12_Sala_Trofeus_EF',c:'Sala de troféus'}],plan:I('planta-pesca')},
 {id:'lotes',n:'08',verb:'Morar',t:'Lotes',x:38,y:72,
  p:'Entre os canais, as alamedas e a mata.',prog:[],img:[{f:'voo',c:'Voo geral'}],plan:null}
];
CH.find(c=>c.id==='lotes').img[0].src=IMG+'voo.webp';
/* visita completa: os pontos do mapa (CH) intercalados com as telas Regiao e Quem assina; depois de Lotes vem o Fim */
const TOUR=['portico','beach','social','esportivo','pesca','reg','sobre','lotes'];
/* numero de cada ponto = posicao dele na visita (muda sozinho quando a ordem do TOUR muda); o subtopico leva o numero do ponto pai */
CH.forEach(c=>{const k=TOUR.indexOf(c.sub||c.id);if(k>=0)c.n=String(k+1).padStart(2,'0');});
/* Regiao e Quem assina: o sobretitulo leva o numero da etapa na visita, como nos pontos (ex.: 06 · Regiao · Caminhos) */
const tNum=id=>String(TOUR.indexOf(id)+1).padStart(2,'0');
document.querySelectorAll('#reg .pane .eb,#sobre .sig > .eb').forEach(e=>{const id=e.closest('section').id;e.textContent=tNum(id)+' · '+e.textContent.replace(/^\d+ · /,'');});
const TNAME={reg:'Região',sobre:'Quem assina'};
const chIdx=id=>CH.findIndex(c=>c.id===id);
/* subtopicos: top(i) = indice do ponto pai; fam(id) = [pai, ...subtopicos] na ordem do CH */
const top=i=>CH[i]&&CH[i].sub?chIdx(CH[i].sub):i;
const fam=id=>{const c=CH[chIdx(id)],p=c&&c.sub||id;return [p,...CH.filter(x=>x.sub===p).map(x=>x.id)];};
const tName=id=>TNAME[id]||CH[chIdx(id)].t;
/* vai para a etapa k da visita (ponto do mapa, tela ou fim) */
/* linha do tempo dos pontos: o que ja foi percorrido fica cheio (linha e ponto); o que falta, tracejado e vazado */
function fillTl(id,sc,cid){sc=sc||$('#ch');const q=x=>sc.querySelector(x),k=TOUR.indexOf(id),n=TOUR.length,tl=q('.tline');
  tl.innerHTML=TOUR.map((t,j)=>(j?'<i class="ln'+(j<=k?' done':'')+'"></i>':'')+
    '<button type="button" role="listitem" class="nd'+(j<k?' done':j===k?' on':'')+'" aria-label="'+(j+1)+' · '+tName(t)+'"'+(j===k?' aria-current="step"':'')+'></button>').join('');
  [...tl.querySelectorAll('.nd')].forEach((b,j)=>b.onclick=()=>{if(j!==k)goTour(j);});
  q('.tlc').textContent=(k+1)+' / '+n;
  const pv=q('.tprev');pv.classList.toggle('off',k<=0);pv.onclick=()=>{if(k>0)goTour(k-1);};
  q('.tnext').onclick=()=>goTour(k+1);
  /* dentro de um ponto com subtopicos: Proximo e Anterior passam primeiro pelos subtopicos (Sport Club > Wellness Club) */
  if(cid){const f=fam(cid),j=f.indexOf(cid);
    if(j<f.length-1)q('.tnext').onclick=()=>fadeTo(chIdx(f[j+1]));
    if(j>0){pv.classList.remove('off');pv.onclick=()=>fadeTo(chIdx(f[j-1]));}}}
function goTour(k){const id=TOUR[k];if(!id){show('fim');return;}const i=chIdx(id);if(i>=0)fadeTo(i);else show(id);}
/* botao Proximo de qualquer etapa: rotulo e acao */
function setNext(id,l,t,b,end){const k=TOUR.indexOf(id),nx=TOUR[k+1];
  if(nx){$(l).textContent='Próximo';$(t).textContent=tName(nx);}else{$(l).textContent='';$(t).textContent=end;}
  $(b).onclick=()=>goTour(k+1);}
const src=im=>im.src||I(im.f),tsrc=im=>im.src||T(im.f);
/* icones dos pontos (linha 24x24, mesmo traco dos icones do menu) */
const ICONS={
  portico:'<path d="M4 20V8M20 20V8M2.5 8h19M7 8V5.5h10V8"/><path d="M4 14h7.5"/>',
  beach:'<circle cx="9.5" cy="9.5" r="5.5"/><path d="M13.4 13.4 19.5 19.5"/><circle cx="18.5" cy="5.5" r="1.6"/>',
  social:'<path d="M3 17.5c1.5 0 1.5-1.2 3-1.2s1.5 1.2 3 1.2 1.5-1.2 3-1.2 1.5 1.2 3 1.2 1.5-1.2 3-1.2 1.5 1.2 3 1.2"/><path d="M8 14V6a2 2 0 0 1 4 0M14 14V6a2 2 0 0 1 4 0M8 9h6M8 12h6"/>',
  lotes:'<path d="M3.5 9.5h17v10.5h-17z" stroke-dasharray="2.2 2.2"/><path d="M12 15V3.5h5.5l-1.6 2 1.6 2H12"/>',
  esportivo:'<path d="M6.5 8v8M17.5 8v8M3.5 10v4M20.5 10v4M6.5 12h11"/>',
  wellness:'<path d="M12 20c-4.4 0-7.5-3-7.5-7.4 4.4 0 7.5 3 7.5 7.4Zm0 0c4.4 0 7.5-3 7.5-7.4-4.4 0-7.5 3-7.5 7.4Zm0 0v-8.5"/><path d="M12 11.5c-1.9-2.1-1.9-5 0-7.5 1.9 2.5 1.9 5.4 0 7.5Z"/>',
  pesca:'<path d="M3 12c2.6-3.6 7.4-4.8 11.4-2.8 1.5.8 2.8 1.7 3.6 2.8-.8 1.1-2.1 2-3.6 2.8C10.4 16.8 5.6 15.6 3 12Z"/><path d="M18 12l3-3.2v6.4L18 12"/><circle cx="8" cy="11.2" r=".6" fill="currentColor"/>'
};
const ico=id=>'<svg class="pi" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(ICONS[id]||'')+'</svg>';
/* baixa as imagens de um capitulo antes de chegar nele (durante o voo) */
const pre={};
function preloadCh(i){if(i<0||pre[i])return;pre[i]=1;const c=CH[i];c.img.forEach(im=>{new Image().src=src(im);new Image().src=tsrc(im);});if(c.plan)new Image().src=c.plan;}

/* ---------- estado ---------- */
const NAVS=['mp','ch','reg','sobre','lotes','fim'];let navH=[],navNow=null,navTo=null,navT=null; /* historico do Voltar */
let mode='explore',cur='attract',ci=-1,ii=0,busy=false;const seen=new Set(),seenScr=new Set(); /* seenScr: Regiao e Quem assina visitadas */
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

/* ---------- camera sobre a perspectiva ---------- */
/* mini mapa: usa a mesma vista aerea do mapa (voo-lazer-b), recortada em x 50-92% e y 27-60% para caber no card de 400x175.
   MMV = tamanho e posicao da imagem dentro do card, em px (iguais a .mini .mm img e .mini .rota em app.css) (07/12/2026) */
const MMV={w:952.4,h:530.9,l:-476.2,t:-143.3};
/* mapa aereo: voo-lazer-b.webp = TOR_09_Voo_Lazer_B_EF_v2 (6000x3345 no alto, 3500x1951 em m/; mesma proporcao), camera nova vinda do rio, olhando para o leste.
   Pinos em % dessa imagem, sobre os mesmos predios da implantacao: [x, y, lado da etiqueta, altura da haste] (04/12/2026) */
const PM={portico:[85.83,32.44,'',150],social:[57.17,34.83,'',60],beach:[64.67,33.78,'',100],esportivo:[87.08,36.02,'r',40],wellness:[83.83,38.57,'l',60],pesca:[64.5,52.62,'',60],lotes:[60.67,41.85,'',50]};
CH.forEach(c=>{const m=PM[c.id];c.mx=m[0];c.my=m[1];c.px=m[0];c.py=m[1];c.al=m[2];c.h=m[3];});
const BW=1937.5,BH=1080,cam=$('#cam');
const zCover=()=>Math.max(VW/BW,VH/BH); /* zoom em que a imagem cobre a tela inteira, sem bordas */
const z0=zCover; /* masterplan: preenche a tela sem bordas; no palco fica fixo (sem arrastar) */
const ax=(v,h,B)=>h>=B/2?B/2:Math.min(B-h,Math.max(h,v)); /* centraliza se a vista for maior que a imagem */
/* vista inicial do mapa: a imagem inteira. (A camera nova nao e mais o ultimo quadro do filme de abertura,
   entao o filme se dissolve no mapa com um fade cruzado.) */
const HF={x0:0,x1:1,y0:0,y1:1};
/* tela mais estreita que a imagem (iPad 4:3): o mapa mantem a largura do quadro do 16:9 para todos os pontos caberem,
   com faixas em cima e embaixo preenchidas pela propria imagem desfocada (body.mpfit, padrao.css) */
const narrow=()=>!FLUID&&VW/VH<BW/BH-.01;
const zHome=()=>narrow()?VW/((HF.x1-HF.x0)*BW):Math.max(VW/((HF.x1-HF.x0)*BW),VH/((HF.y1-HF.y0)*BH));
const setNarrow=()=>document.body.classList.toggle('mpfit',narrow());setNarrow();
const home=()=>({x:(HF.x0+HF.x1)*50,y:(HF.y0+HF.y1)*50,z:zHome()});
const HOME={x:50,y:50,z:1};let C={...HOME};
/* camera: centro (em % da imagem) + zoom. Vista sempre dentro da imagem. */
function clampC(c){const z=Math.max(Math.min(z0(),zHome()),c.z),hw=VW/2/z,hh=VH/2/z;let x=c.x*BW/100,y=c.y*BH/100;x=ax(x,hw,BW);y=ax(y,hh,BH);return {x:x/BW*100,y:y/BH*100,z};}
function rawPx(x,y,z){C={x:x/BW*100,y:y/BH*100,z};cam.style.transform='translate('+VW/2+'px,'+VH/2+'px) scale('+z+') translate('+(-x)+'px,'+(-y)+'px)';}
function applyC(c){const k=clampC(c);rawPx(k.x*BW/100,k.y*BH/100,k.z);}
const px=c=>{const k=clampC(c);return {x:k.x*BW/100,y:k.y*BH/100,z:k.z};};
applyC(home());
addEventListener('resize',()=>{fit();setNarrow();if(!busy)applyC(cur==='mp'||cur==='attract'?{...C,z:zHome()}:C);});
const ease=t=>-(Math.cos(Math.PI*t)-1)/2;
function run(dur,step){return new Promise(res=>{const t0=performance.now();const f=n=>{const t=Math.min(1,(n-t0)/dur);step(ease(t));if(t<1)requestAnimationFrame(f);else res();};requestAnimationFrame(f);});}
/* zoom focal: o ponto de destino desliza em linha reta na tela enquanto o zoom cresce em escala logaritmica.
   Mesmo angulo, um unico movimento continuo, sem correcao de enquadramento no meio. */
function camFocal(P,A,B,dur){
  const s0x=(P.x-A.x)*A.z,s0y=(P.y-A.y)*A.z,s1x=(P.x-B.x)*B.z,s1y=(P.y-B.y)*B.z,L0=Math.log(A.z),L1=Math.log(B.z);
  return run(dur,e=>{const z=Math.exp(L0+(L1-L0)*e),sx=s0x+(s1x-s0x)*e,sy=s0y+(s1y-s0y)*e,hw=VW/2/z,hh=VH/2/z;
    rawPx(ax(P.x-sx/z,hw,BW),ax(P.y-sy/z,hh,BH),z);}); /* ajuste maximo de 2 px, imperceptivel */
}
/* arco entre capitulos: sobe ate a vista inteira e desce no proximo, com a posicao normalizada dentro da area visivel */
function camArc(A,B,dur){
  const rx=z=>Math.max(0,BW/2-VW/2/z),ry=z=>Math.max(0,BH/2-VH/2/z),u=(v,r)=>r>0.5?v/r:0;
  const ax=u(A.x-BW/2,rx(A.z)),ay=u(A.y-BH/2,ry(A.z)),bx=u(B.x-BW/2,rx(B.z)),by=u(B.y-BH/2,ry(B.z)),L0=Math.log(A.z),L1=Math.log(B.z);
  return run(dur,e=>{const L=(L0+(L1-L0)*e)*(1-Math.sin(Math.PI*e)*.82),z=Math.exp(L);
    rawPx(BW/2+(ax+(bx-ax)*e)*rx(z),BH/2+(ay+(by-ay)*e)*ry(z),z);});
}
const ZIN=2.7;const at=i=>i<0?home():({x:CH[i].px,y:CH[i].py,z:ZIN*zCover()});
const ptOf=i=>({x:CH[i].px*BW/100,y:CH[i].py*BH/100});

/* ---------- roteador ---------- */
function show(id){
  if(busy)return;
  if(id==='intro'){startIntro();return;} /* Iniciar: filme de abertura e depois o mapa */
  if(id==='guided'){mode='guided';closePeek();travel(0);return;} /* Comecar a visita (no mapa): segue para o Portico */
  if(id==='explore'){mode='explore';id='mp';}
  if(id==='mp'&&cur==='ch'){backToMap();return;}
  if(id==='mp'&&cur==='lotes'){backToMap(true);return;}
  if(id==='lotes'){fadeTo(chIdx('lotes'));return;} /* Lotes sempre entra pelo ponto (camera, textos e Proximo) */
  if(id==='attract'){closeGal();ci=-1;seen.clear();seenScr.clear();routeShown=0;if(window.RibeirasLotes)RibeirasLotes.reset();applyC(home());}
  if(id==='mp')applyC(home());
  setScr(id);
}
/* ---------- movimento (assets/js/motion.js) ---------- */
/* o que entra em coreografia em cada tela, na ordem de leitura */
const REVEAL={
  attract:()=>$$('#attract .copy .eb,#attract .display,#attract .tag,#attract .ctas'),
  lotes:()=>$$('#lt-panel .eyebrow,#lt-panel h1,#lt-panel .lead,#lt-panel .filters,#lt-panel .qpick,#lt-panel .actions'),
  reg:()=>$$('#reg .pane.on .eb,#reg .pane.on .h2'),
  sobre:()=>$$('#sobre .sig > .eb,#sobre .sig .h2,#sobre .sig .lead,#sobre .manif'),
  fim:()=>$$('#fim .fimmain > .eb,#fim .h1,#fim .lead,#fim .resumo,#fim .acts,#fim .qr')
};
/* textos do ponto: sobretitulo, titulo palavra por palavra, texto, ficha em cascata */
const chText=()=>[$('#cheb'),$('#cht'),$('#chp'),$('#ch .ficha .label'),$('#chprog'),$('#chsub')];
/* entrada completa do ponto: textos em coreografia, rodape e popup do mapa logo depois */
const RMQ=matchMedia('(prefers-reduced-motion: reduce)');
function enterText(d,keepMini){
  Motion.reveal(chText(),{delay:d});
  /* de um ponto para outro a linha do tempo fica na tela (so os pontos avancam); so as miniaturas entram de novo */
  Motion.reveal(keepMini?[$('#ch .media')]:[$('#chseg'),$('#ch .tl')],{delay:d+500});
  if(!keepMini)miniIn(d+250); /* de um ponto para outro o mini mapa fica na tela */
}
/* a imagem do ponto assenta de um zoom lento (chegada sem voo) */
/* espera a imagem (decode) ou o video (primeiro quadro) do capitulo ficar pronto; nunca lanca erro */
function ready(el){if(!el)return Promise.resolve();
  if(el.tagName==='VIDEO')return el.readyState>=2?Promise.resolve():new Promise(r=>{el.addEventListener('loadeddata',r,{once:true});el.addEventListener('error',r,{once:true});});
  return el.decode?el.decode().catch(()=>{}):Promise.resolve();}
function heroIn(dur){const im=$('#hero img.on');
  if(im&&!RMQ.matches)im.animate([{transform:'scale(1.12)'},{transform:'scale(1)'}],{duration:dur||7000,easing:'cubic-bezier(.22,1,.36,1)'});}
/* janela 'Voce esta em': a mesma do capitulo, levada para a tela de lotes (mesma diagramacao) */
function fillMini(i){i=top(i); /* subtopico: o marcador fica no ponto pai */
  setMini(true);if(minipop.classList.contains('big'))bigMini(false); /* abre sozinha em cada ponto, sempre no canto */
  /* de um ponto para outro: o marcador fica no ponto de onde se saiu e passa para o novo quando o percurso termina de desenhar */
  const old=[...$$('#mmdots .md')].findIndex(m=>m.classList.contains('on'));
  const t=drawRoute();clearTimeout(fillMini.t);
  const on=t&&old>=0&&cur==='ch'?old:i;
  $('#mmdots').innerHTML=CH.map((d,k)=>'<span class="md'+(k===on?' on':(seen.has(k)&&k!==i?' done':''))+'" style="'+(d.sub?'display:none;':'')+'left:'+(d.mx/100*MMV.w+MMV.l).toFixed(1)+'px;top:'+(d.my/100*MMV.h+MMV.t).toFixed(1)+'px"><b>'+ico(d.id)+'</b></span>').join('');
  if(on!==i)fillMini.t=setTimeout(()=>$$('#mmdots .md').forEach((m,k)=>{m.classList.toggle('on',k===i);m.classList.toggle('done',k!==i&&seen.has(k));}),t);}
function miniIn(d){const mp=$('#minipop');
  if(!RMQ.matches&&!mp.classList.contains('off'))mp.animate([{opacity:0,transform:'translateY(-14px) scale(.94)'},{opacity:1,transform:'none'}],{duration:900,delay:d,easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'});}
/* Regiao e Quem assina abertas pelos atalhos do mapa: o botao do canto vira Voltar ao mapa; na visita guiada segue o Proximo */
let viaMap=false;
const BACK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
function setGoNext(id){const b=$('#'+id+' .gonext');if(!b)return;
  if(!b._o)b._o={go:b.dataset.go,html:b.innerHTML};
  document.body.classList.toggle('viamap',viaMap);
  /* a tela guarda como foi aberta (pelo mapa ou pela visita); a classe so muda ao entrar nela,
     assim a linha do tempo nao pisca durante o fade de saida ao voltar ao mapa */
  $('#'+id).classList.toggle('frommap',viaMap);
  if(viaMap){b.dataset.go='mp';b.innerHTML=BACK+'Voltar ao mapa';b.classList.add('tomap');}
  else{b.dataset.go=b._o.go;b.innerHTML=b._o.html;b.classList.remove('tomap');}}
function setScr(id){
  if(TNAME[id])setGoNext(id);else{viaMap=false;document.body.classList.remove('viamap');}
  if(id==='reg'||id==='sobre')fillTl(id,$('#'+id)); /* Regiao e Quem assina: a mesma linha do tempo dos pontos */
  if(id==='ch')$('#ch').insertBefore($('#minipop'),$('#chtxt'));else if(id==='lotes'){if(window.RibeirasLotes)RibeirasLotes.enter();} /* lotes: sem a janela do mapa (a rota segue atualizada para os proximos pontos) */
  $$('.scr').forEach(s=>s.classList.toggle('on',s.id===id));cur=id;if(TNAME[id])seenScr.add(id);
  document.body.dataset.scr=id;
  $$('#rail [data-go]').forEach(b=>{const here=b.dataset.go===id||(b.dataset.go==='mp'&&id==='mp');if(here)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
  if(id==='mp')document.body.classList.remove('pinson'); /* mapa abre limpo: os pontos so aparecem pelo botao Master plan */
  document.body.classList.toggle('atmp',id==='mp');
  if(id==='mp'){closePeek();renderDock();preloadPeek();preloadSeq();if(window.REGIAO&&!LITE)setTimeout(()=>REGIAO.preload(),2500);} /* adianta o mapa da regiao (no celular/economia de dados so baixa ao entrar na Regiao) */
  if(id==='fim')renderFim();
  if(window.REGIAO){if(id==='reg')REGIAO.enter();else REGIAO.leave();} /* mapa da regiao: so roda com a tela aberta */
  if(REVEAL[id])Motion.reveal(REVEAL[id](),{delay:350}); /* textos da tela entram em coreografia */
  recNav(id);
}
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g){show(g.dataset.go);}});

/* ---------- Voltar (menu abaixo do logo): volta para a tela ou o ponto em que a pessoa estava antes ----------
   Cada troca de tela (ou de ponto) guarda a anterior numa pilha; o Inicio limpa a pilha.
   Durante a volta, as telas intermediarias de uma transicao (ex.: Lotes -> ponto -> mapa) nao entram na pilha. */
function updBack(){const b=$('#backb');if(b)b.classList.toggle('off',!navH.length&&!$('#gal').classList.contains('on'));} /* com a galeria aberta o Voltar fecha a galeria */
function recNav(scr){
  if(scr==='attract'){navH=[];navNow=null;navTo=null;updBack();return;}
  if(!NAVS.includes(scr))return;
  if((scr==='ch'||scr==='lotes')&&(ci<0||$('#ch').classList.contains('fly')))return; /* durante o voo o ponto ainda nao e o novo: travel() registra na chegada */
  const st={scr,i:(scr==='ch'||scr==='lotes')?ci:-1,vm:viaMap,mode};st.k=scr+':'+st.i;
  if(navNow&&navNow.k===st.k)return;
  if(navTo){navNow=st;if(st.k===navTo)navTo=null;updBack();return;}
  if(navNow)navH.push(navNow);if(navH.length>40)navH.shift();
  navNow=st;updBack();}
function goBack(){
  if($('#gal').classList.contains('on')){closeGal();return;} /* galeria aberta: o Voltar so volta ao ponto (o botao 'Voltar a ...' da galeria saiu, era redundante) */
  if(busy||!navH.length)return;
  const st=navH.pop();navTo=st.k;clearTimeout(navT);navT=setTimeout(()=>{navTo=null;},8000);
  closeGal();if(minipop.classList.contains('big'))bigMini(false);
  mode=st.mode;
  if(st.scr==='ch'||st.scr==='lotes')fadeTo(st.i);
  else{if(st.scr==='reg'||st.scr==='sobre')viaMap=st.vm;show(st.scr);}
  updBack();}
$('#backb').onclick=e=>{e.stopPropagation();goBack();};
/* palco: a Visita guiada do mapa fica no canto direito, fora do menu (que agora mora abaixo do logo) */
function placeGuided(){const g=$('.rail-guided');if(!g)return;
  if(FLUID){if(g.parentNode!==$('#rail'))$('#rail').prepend(g);}else if(g.parentNode!==stage)stage.appendChild(g);}
placeGuided();addEventListener('resize',placeGuided);

/* ---------- masterplan ---------- */
const dock=$('#dock'),dock2=$('#dock2'),pins=$('#pins');
function renderDock(){
  /* mapa aereo: so os dois atalhos, no canto inferior direito; os pontos ficam nos pinos do mapa */
  const on=document.body.classList.contains('pinson');
  dock.innerHTML='<button data-go="guided" class="start">Visita guiada</button><button type="button" class="start" id="mpb" aria-pressed="'+on+'">Masterplan</button>';
  dock2.innerHTML='<button data-go="reg" class="start">Região</button><button data-go="sobre" class="start">Quem assina</button>';
  $('#mpb').onclick=()=>togglePins();
  dock2.querySelectorAll('[data-go=reg],[data-go=sobre]').forEach(b=>b.onclick=()=>{viaMap=true;}); /* roda antes do clique global que abre a tela */
  $$('#pins .pin').forEach(p=>p.classList.remove('on'));
}
CH.forEach((c,i)=>{
  const p=document.createElement('button');p.className='pin';if(c.sub)p.style.display='none'; /* subtopico: sem pino no mapa (fica no DOM para os indices baterem) */p.style.setProperty('--i',i);p.style.left=c.px+'%';p.style.top=c.py+'%';p.style.setProperty('--h',c.h+'px');
  const off=c.al==='r'?'transform:translateX(-22px)':c.al==='l'?'transform:translateX(calc(-100% + 22px))':'';
  p.innerHTML='<span class="pt"></span><span class="w" style="'+off+'"><span class="lb"><i>'+ico(c.id)+'</i>'+c.t+'<svg class="go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></span><span class="st" style="'+(c.al==='r'?'align-self:flex-start;margin-left:22px':c.al==='l'?'align-self:flex-end;margin-right:22px':'')+'"></span></span>';
  p.onclick=e=>{e.stopPropagation();peek(i);};pins.appendChild(p);
});
let pk=-1;
function peek(i){
  if(busy)return;preloadCh(i);pk=i;const c=CH[i];
  [...dock.querySelectorAll('[data-i]')].forEach((b,k)=>b.classList.toggle('on',k===i));$$('#pins .pin').forEach((p,k)=>p.classList.toggle('on',k===i));
  pkImg(c.img[0]);$('#pkeb').textContent=c.n+' · '+c.verb;$('#pkt').textContent=c.t;$('#pkp').textContent=c.p.split('. ')[0].replace(/\.?$/,'.');
  placePeek(i);$('#peek').classList.add('on');
}
/* imagem da previa (12/12/2026): antes trocava o src direto para o render em alta (varios MB) e a previa
   mostrava a imagem do ponto anterior ate a nova chegar. Agora: a miniatura (ja baixada com o mapa) entra na hora;
   o render em alta e decodificado por fora e so entra quando esta pronto, se o ponto ainda for o mesmo. */
let pkTok=0;
function pkImg(im){
  const el=$('#pkimg'),t=++pkTok,lo=tsrc(im),hi=src(im);
  if(el.dataset.f===hi&&el.src)return;el.dataset.f=hi;
  el.style.opacity='0';el.onload=()=>{if(t===pkTok)el.style.opacity='';};el.src=lo;
  if(el.complete&&el.naturalWidth)el.style.opacity='';
  const h=new Image();h.src=hi;(h.decode?h.decode():Promise.resolve()).then(()=>{if(t===pkTok){el.onload=null;el.src=hi;el.style.opacity='';}}).catch(()=>{});
}
/* miniaturas de todos os pontos, para a previa abrir sem espera */
let pkPre=0;function preloadPeek(){if(pkPre)return;pkPre=1;CH.forEach(c=>{if(c.img&&c.img[0])new Image().src=tsrc(c.img[0]);});}
/* posiciona a previa ao lado da etiqueta do ponto (em px do palco) */
function placePeek(i){
  const pe=$('#peek');
  if(FLUID){pe.style.left=pe.style.top='';pe.classList.remove('side-l','side-r');return;}
  const s=stageScale(),sr=stage.getBoundingClientRect(),lb=pins.children[i].querySelector('.lb').getBoundingClientRect();
  const x0=(lb.left-sr.left)/s,x1=(lb.right-sr.left)/s,yc=(lb.top+lb.height/2-sr.top)/s;
  const W=pe.offsetWidth,H=pe.offsetHeight,gap=18,cs=getComputedStyle(stage);
  const gut=parseFloat(cs.getPropertyValue('--gutter'))||72,railW=parseFloat(getComputedStyle(document.body).getPropertyValue('--ctl-md'))||52;
  const maxX=VW-gut-railW-24,minY=40,dock=$(document.body.classList.contains('pinson')?'#dock2':'#dock').getBoundingClientRect(),maxY=(dock.top-sr.top)/s-16;
  const right=x1+gap+W<=maxX||x0-gap-W<gut;
  const L=right?Math.min(x1+gap,maxX-W):x0-gap-W;
  const T=Math.max(minY,Math.min(yc-H/2,maxY-H));
  pe.classList.toggle('side-r',right);pe.classList.toggle('side-l',!right);
  pe.style.left=L+'px';pe.style.top=T+'px';
  pe.style.setProperty('--tail-y',Math.max(22,Math.min(H-22,yc-T))+'px');
}
/* Master plan: mostra ou esconde os pontos do mapa (entram com a animacao dos pinos) */
function togglePins(){const on=!document.body.classList.contains('pinson');
  if(!on)closePeek();document.body.classList.toggle('pinson',on);$('#mpb').setAttribute('aria-pressed',on);
  if(on){pins.classList.remove('in');void pins.offsetWidth;pins.classList.add('in');}}
function closePeek(){$('#peek').classList.remove('on');pk=-1;}
addEventListener('keydown',e=>{if(e.key==='Escape'&&pk>=0){closePeek();renderDock();}});
$('#pkx').onclick=e=>{e.stopPropagation();closePeek();renderDock();};
$('#pkgo').onclick=e=>{e.stopPropagation();const i=pk;closePeek();travel(i);};
$('#world').addEventListener('click',e=>{if(cur==='mp'&&pk>=0&&!e.target.closest('.pin'))closePeek(),renderDock();});
/* arrastar para percorrer a vista */
let drag=null;$('#world').addEventListener('pointerdown',e=>{if(cur!=='mp'||!FLUID||e.target.closest('button'))return;drag={x:e.clientX,c:{...C}};});
addEventListener('pointermove',e=>{if(!drag||cur!=='mp'||busy)return;const s=stageScale();applyC({...drag.c,x:drag.c.x-(e.clientX-drag.x)/s/BW*100});if(pk>=0)placePeek(pk);});
addEventListener('pointerup',()=>{drag=null;});

/* ---------- viagens ---------- */
function card(c,on){$('#cardeb').textContent=c?c.n+' · '+c.verb:'';$('#cardt').textContent=c?c.t:'';$('#card').classList.toggle('on',!!on);}
async function travel(i){
  if(busy)return;
  /* do mapa para um ponto: so o Social Club tem animacao (a sequencia de frames); os demais entram com o fade simples do Proximo */
  if(CH[i].voo&&cur==='mp'){vooIda(i);return;} /* Portico: filme do mapa ate o ponto */
  if(!CH[i].seq){fadeTo(i);return;}preloadCh(i);closeGal();busy=true;document.body.classList.add('flying');
  const ch=$('#ch');const fromCh=(cur==='ch'||cur==='lotes')&&ci>=0;
  if(cur==='ch'||cur==='lotes'){
    /* sobe do capitulo atual: a imagem se dissolve na vista aerea ja aproximada */
    applyC(at(ci));
    if(cur==='lotes'){ch.classList.add('fly');setScr('ch');await sleep(50);}
    else{ch.classList.add('fly');}
    await sleep(1900);
  }else{
    ch.classList.add('fly');setScr('ch');document.body.classList.add('flying');
  }
  /* capitulo com sequencia de frames: toca o voo renderizado (vindo do mapa ou de outro capitulo) */
  const viaSeq=CH[i].seqP?await flySeq(i):false;
  if(!viaSeq){
    /* voo ate o destino, com arco de altitude quando vem de outro capitulo */
    const arc=fromCh?.55:0;
    setTimeout(()=>card(CH[i],true),arc?3000:1800);
    if(arc)await camArc(px(at(ci)),px(at(i)),6400);
    else await camFocal(ptOf(i),px(C),px(at(i)),4800);
  }
  ci=i;seen.add(i);
  if(CH[i].id==='lotes'){await sleep(600);card(null,false);await sleep(900);fillLotes(i);setScr('lotes');ch.classList.remove('fly');document.body.classList.remove('flying');busy=false;return;}
  fillCh(i);const hero=$('#hero');hero.classList.add('land');
  if(viaSeq){hero.classList.remove('land');$('#ch').classList.add('quick');
    await Promise.race([ready(hero.firstChild),sleep(1200)]); /* imagem pronta antes de revelar */
    card(CH[i],false);snapCh(false);seqFade();enterText(300);} /* o capitulo ja esta pronto por baixo; o ultimo frame se dissolve nele */
  await sleep(700);card(CH[i],false);ch.classList.remove('fly');if(!viaSeq)enterText(900);
  await sleep(3200);document.body.classList.remove('flying');busy=false;recNav('ch');
  setTimeout(()=>hero.classList.remove('land'),3600);
}
/* sequencia de frames: a camera volta a vista inteira (igual ao frame 0), o canvas aparece e toca ate o ultimo frame.
   Se os frames nao carregarem a tempo, devolve false e a viagem segue com o zoom normal. */
const seqCv=$('#seq');
CH.forEach(c=>{if(c.seq)c.seqP=FrameSeq(seqCv,Array.from({length:c.seq.n},(_,k)=>c.seq.base+String(k).padStart(3,'0')+'.jpg'));});
const preloadSeq=()=>CH.forEach(c=>c.seqP&&c.seqP.load());
async function flySeq(i){
  const c=CH[i],s=c.seqP;
  /* sobe ate a vista inteira: rapido se ja esta no mapa, mais longo se vem de dentro de outro capitulo */
  const far=C.z>at(-1).z*1.05,from=far&&ci>=0?ptOf(ci):ptOf(i);
  const [ok]=await Promise.all([s.ready(far?6000:2500),far?camFocal(from,px(C),px(at(-1)),1800):(applyC(at(-1)),null)]); /* no mapa ja esta na vista inteira: entra direto */
  if(!ok)return false;
  s.draw(0);seqCv.classList.add('on');await sleep(350);
  let shown=false;
  await s.play(c.seq.fps,(k,n)=>{if(!shown&&k>=n*.4){shown=true;card(c,true);}});
  applyC(at(i)); /* camera ja no destino por baixo, para a volta ao mapa partir daqui */
  return true;
}
/* liga/desliga o modo voo do capitulo sem a animacao da imagem (fica escondido sob o canvas) */
function snapCh(fly){const ch=$('#ch');ch.classList.add('snap');ch.classList.toggle('fly',fly);void ch.offsetWidth;ch.classList.remove('snap');}
function seqFade(){seqCv.classList.add('slow');seqCv.classList.remove('on');setTimeout(()=>seqCv.classList.remove('slow'),1300);}
/* Proximo: troca direta de um ponto para o outro com um fade, sem voo nem titulo.
   A imagem atual fica num 'fantasma' por cima e se dissolve na imagem do ponto seguinte. */
const ghost=document.createElement('div');ghost.id='ghost';$('#hero').after(ghost);
const tideLine=document.createElement('div');tideLine.id='tide';ghost.after(tideLine);
async function fadeTo(i){
  if(busy)return;preloadCh(i);closeGal();busy=true;
  const ch=$('#ch'),from=cur;
  ci=i;seen.add(i);
  /* camera no ponto novo, para a volta ao mapa partir dali. Saindo do mapa, so depois do fade:
     senao o mapa da um zoom no ponto por baixo da tela que esta entrando e aparece como uma imagem sobreposta */
  const cam=()=>applyC(at(i));if(from!=='mp')cam();
  if(CH[i].id==='lotes'){if(from==='ch')await Motion.leave(chText());fillLotes(i);setScr('lotes');await sleep(900);if(from==='mp')cam();busy=false;return;}
  if(from==='ch'){
    /* a imagem atual vai para o 'fantasma' por cima; os textos saem para cima */
    const im=$('#hero .on');ghost.innerHTML='';
    if(im&&im.tagName==='VIDEO'){im.removeAttribute('class');ghost.appendChild(im);} /* video: o proprio elemento vai para o fantasma, no quadro em que esta */
    else if(im){const g=im.cloneNode();g.removeAttribute('class');g.style.transform=getComputedStyle(im).transform;ghost.appendChild(g);}
    ghost.classList.add('on');
    await Motion.leave(chText());ch.classList.add('swap');
  }
  fillCh(i);
  await Promise.race([ready($('#hero').firstChild),sleep(1200)]);
  ch.classList.add('quick','snap');ch.classList.remove('fly');void ch.offsetWidth;ch.classList.remove('snap');
  if(from!=='ch')setScr('ch'); /* vindo de Lotes: a tela inteira faz o fade */
  ch.classList.remove('swap');enterText(from==='ch'?550:400,from==='ch');
  if(from==='ch')await Motion.tide(ghost,$('#hero img.on'),tideLine,1500); /* mare: a imagem antiga recua com a linha de luz */
  ghost.getAnimations({subtree:true}).forEach(a=>a.cancel());tideLine.getAnimations().forEach(a=>a.cancel());
  if(from==='mp'){await sleep(1100);cam();}
  ghost.classList.remove('on');ghost.innerHTML='';busy=false;
}
/* volta ao mapa (Voltar, Voltar ao mapa, menu): fade simples para a vista aerea inteira, sem o voo/zoom de camera
   (pedido do cliente: nada de animacao de escala ao sair de um ponto) */
function backToMap(){
  closeGal();if(minipop.classList.contains('big'))bigMini(false);
  if(cur==='ch'&&ci>=0&&CH[ci].voo){vooVolta();return;} /* Portico: o filme invertido leva de volta a vista aerea */
  applyC(home());setScr('mp');
}
/* ---------- voos em video (09/12/2026) ----------
   O primeiro quadro do filme e igual a tela de onde se sai e o ultimo e igual a tela de chegada:
   o filme aparece na hora por cima, a tela de baixo troca escondida e o filme se dissolve no fim.
   Se o video nao carregar a tempo, segue com o fade normal. */
const vooV={};
CH.forEach(c=>{if(!c.voo)return;['ida','volta'].forEach(k=>{const v=document.createElement('video');v.className='voo';v.muted=true;v.playsInline=true;v.preload='auto';
  v.src=VS('assets/video/'+c.voo+'_'+k+'.mp4?v=1');v.setAttribute('aria-hidden','true');$('#intro').after(v);vooV[c.voo+'_'+k]=v;});});
function vooPlay(v,onStart){
  return new Promise(res=>{
    let done=false;const end=ok=>{if(done)return;done=true;clearTimeout(g);v.onended=null;res(ok);};
    const go=()=>{clearTimeout(g);try{v.currentTime=0;}catch(_){}
      v.classList.add('on');if(onStart)onStart();const p=v.play();if(p&&p.catch)p.catch(()=>{v.classList.remove('on');end(false);});
      v.onended=()=>end(true);g=setTimeout(()=>end(true),(v.duration||6)*1000+3000);};
    let g=setTimeout(()=>end(false),4000); /* nao carregou: sem filme */
    if(v.readyState>=3)go();else v.addEventListener('canplay',()=>{if(!done)go();},{once:true});
  });
}
/* vooMap: o ultimo quadro do voo (1920x1080) e mais aberto que o loop do ponto (w x h). b = s*a + t leva px do voo a px do loop.
   Devolve a matriz (origem 0 0) que poe o voo, em cover na tela, exatamente sobre o loop em cover (qualquer proporcao de tela). */
function vooMat(m,v){if(!m)return null;const W=v.clientWidth||VW,H=v.clientHeight||VH,
  a=Math.max(W/1920,H/1080),ox=(W-1920*a)/2,oy=(H-1080*a)/2,b=Math.max(W/m.w,H/m.h),lx=(W-m.w*b)/2,ly=(H-m.h*b)/2,k=b*m.s/a;
  return {k,tx:b*m.tx+lx-k*ox,ty:b*m.ty+ly-k*oy};}
function vooOut(v,sec){sec=sec||1.2;v.style.transitionDuration=sec+'s';v.classList.add('fade');v.classList.remove('on');setTimeout(()=>{v.classList.remove('fade');v.style.transitionDuration='';v.pause();},sec*1000+100);}
async function vooIda(i){
  if(busy)return;busy=true;closePeek();closeGal();preloadCh(i);document.body.classList.add('flying');
  const ch=$('#ch'),sm=$('#mp');let hv=null;
  /* enquanto o voo toca, o ponto ja e montado escondido, com o loop parado no quadro 0 (o mesmo do fim do voo) */
  const v=vooV[CH[i].voo+'_ida'],ok=await vooPlay(v,()=>{
    ch.classList.add('snap','vooin');ci=i;seen.add(i);fillCh(i);
    hv=$('#hero').firstChild;if(hv&&hv.tagName==='VIDEO'){hv.autoplay=false;hv.pause();try{hv.currentTime=0;}catch(_){}}
    const hf=heroFit();if(hf){const d=v.duration||6; /* ultimos t s do voo (padrao 1,2): aproxima ate o enquadramento do 4K */
      v.style.transformOrigin=(hf.o[0]*100)+'% '+(hf.o[1]*100)+'%';
      const t=hf.t||1.2;v.animate([{transform:'scale(1)'},{transform:'scale('+hf.z+')'}],{delay:Math.max(0,d-t)*1000,duration:t*1000,easing:'ease-in-out',fill:'forwards'});}
    const vm=vooMat(CH[i].vooMap,v);if(vm){const d=v.duration||6,t=CH[i].vooMap.t||1.5; /* ultimos t s: o voo aproxima ate o enquadramento do loop */
      v.style.transformOrigin='0 0';v.animate([{transform:'none'},{transform:'matrix('+vm.k+',0,0,'+vm.k+','+vm.tx+','+vm.ty+')'}],{delay:Math.max(0,d-t)*1000,duration:t*1000,easing:'ease-in-out',fill:'forwards'});}});
  if(!ok){v.classList.remove('on');ch.classList.remove('snap','vooin');document.body.classList.remove('flying');busy=false;fadeTo(i);return;}
  /* fim do voo: a tela troca por baixo, o loop comeca a tocar e o voo se dissolve nele (sem escurecido);
     o escurecido e os textos entram depois, devagar */
  await Promise.race([ready($('#hero').firstChild),sleep(800)]);
  [sm,ch].forEach(e=>e.style.transition='none');
  ch.classList.add('quick');ch.classList.remove('fly');setScr('ch');void ch.offsetWidth;
  [sm,ch].forEach(e=>e.style.transition='');ch.classList.remove('snap');
  enterText(1500,false); /* ja aqui, para os textos ficarem escondidos ate entrar */
  applyC(at(i));
  if(hv&&hv.tagName==='VIDEO')hv.play().catch(()=>{});
  /* vooFim: o voo termina com a camera ainda se aproximando (Portico: ~0,2% por quadro, rumo a 79% 36% da tela);
     a imagem do ponto continua esse movimento e desacelera ate parar, em vez de a camera parar de repente */
  const vf=CH[i].vooFim;
  if(hv&&vf){hv.style.transformOrigin=vf.o;
    hv.animate([{transform:'scale(1)'},{transform:'scale('+vf.z+')'}],{duration:2000,easing:'cubic-bezier(.25,.46,.45,.94)',fill:'forwards'});}
  vooOut(v,.6);
  await sleep(900);
  document.body.classList.remove('flying');ch.classList.remove('vooin');
  v.getAnimations().forEach(a=>a.cancel());v.style.transformOrigin='';
  await sleep(1500);busy=false;recNav('ch');
}
async function vooVolta(){
  if(busy)return;busy=true;document.body.classList.add('flying');
  const v=vooV[CH[ci].voo+'_volta'];
  /* o primeiro quadro (o Portico) cobre a tela; por baixo, o mapa ja fica pronto na vista inteira */
  const mv=$('#cam video');
  /* o ponto pode estar ampliado (vooFim e/ou 4K com hdFit): o voo comeca nesse enquadramento e volta ao normal em 1,5 s */
  const hf=heroFit(),hv=$('#hero').firstChild,vf=CH[ci].vooFim,W=v.clientWidth||VW,H=v.clientHeight||VH;
  const vm=vooMat(CH[ci].vooMap,v);let k=vm?vm.k:1,tx=vm?vm.tx:0,ty=vm?vm.ty:0;const zoomAt=(z,px,py)=>{k*=z;tx=z*tx+(1-z)*px;ty=z*ty+(1-z)*py;};
  if(hf)zoomAt(hf.z,hf.o[0]*W,hf.o[1]*H);
  if(vf&&hv&&hv.getAnimations&&hv.getAnimations().length){const o=vf.o.split(' ').map(x=>parseFloat(x)/100);zoomAt(vf.z,o[0]*W,o[1]*H);}
  const ok=await vooPlay(v,()=>{if(k!==1){v.style.transformOrigin='0 0';
      const an=v.animate([{transform:'matrix('+k+',0,0,'+k+','+tx+','+ty+')'},{transform:'none'}],{duration:1500,easing:'cubic-bezier(.4,0,.2,1)'});
      an.onfinish=()=>{v.style.transformOrigin='';};}
    if(mv){mv.pause();try{mv.currentTime=0;}catch(_){}} /* o mapa espera no 1o quadro, igual ao ultimo do filme */
    const sm=$('#mp'),sc=$('#ch');[sm,sc].forEach(e=>e.style.transition='none');
    applyC(home());setScr('mp');void sm.offsetWidth;[sm,sc].forEach(e=>e.style.transition='');});
  if(!ok){v.classList.remove('on');applyC(home());setScr('mp');}
  else vooOut(v);
  if(mv)mv.play().catch(()=>{});
  document.body.classList.remove('flying');busy=false;
}
/* Comecar a visita: toca o filme de abertura por cima de tudo e emenda no mapa (o ultimo frame e a vista aerea) */
const introV=$('#intro'),introBar=$('#introbar');
function playIntro(){
  return new Promise(res=>{
    let done=false;const end=()=>{if(done)return;done=true;introV.onended=null;$('#introgo').onclick=null;introBar.classList.remove('on');clearTimeout(guard);introV.pause();res();};
    /* o filme (intro_new_1, 11,5 s, 11/12/2026) toca inteiro e, no fim, um fade simples leva a vista aerea (idle do mapa) */
    let guard=setTimeout(end,30000); /* rede de seguranca se o video travar */
    introV.onended=end;$('#introgo').onclick=end; /* Pular abertura: vai direto ao mapa */
    introBar.classList.add('on');
    try{introV.currentTime=0;}catch(_){}
    introV.classList.add('on');
    const p=introV.play();if(p&&p.catch)p.catch(e=>{console.warn('intro: video nao tocou',e);end();}); /* sem video: segue direto */
  });
}
async function startIntro(){
  busy=true;document.body.classList.add('flying','introvig'); /* esconde menu e icones; tira a vinheta do mapa (o filme nao tem) */
  await playIntro();
  /* fim do filme: o ultimo frame e a vista aerea, entao o mapa e montado por baixo e o filme se dissolve nele */
  introV.pause();
  /* por baixo do filme: a abertura sai e o mapa aereo (imagem estatica, enquadramento inicial) entra na hora, sem
     cruzar as duas telas; depois so o filme se dissolve no mapa, um fade simples como nas outras telas */
  mode='explore';ci=-1;applyC(home());
  const sa=$('#attract'),sm=$('#mp');[sa,sm].forEach(e=>e.style.transition='none');
  setScr('mp');void sm.offsetWidth;[sa,sm].forEach(e=>e.style.transition='');
  introV.style.transition='opacity 1.2s var(--io)';
  introV.classList.remove('on');document.body.classList.remove('flying');
  await sleep(1200);introV.style.transition='';busy=false;
  document.body.classList.remove('introvig'); /* filme ja saiu: a vinheta volta devagar, depois do encaixe */
}

/* ---------- capitulo ---------- */
const hero=$('#hero'),thumbs=$('#thumbs');
function fillCh(i){
  const c=CH[i];const ch=$('#ch');ch.classList.remove('planon','quick','cards');void ch.offsetWidth;ch.classList.add('cards');
  $$('#chseg button').forEach(b=>b.classList.toggle('on',b.dataset.v==='img'));
  $('#cheb').textContent=c.n+' · '+c.verb;$('#cht').textContent=c.t;$('#chp').textContent=c.p;
  /* abas do ponto com subtopicos (Sport Club | Wellness Club) */
  const f=fam(c.id);ch.classList.toggle('hassub',f.length>1);
  $('#chsub').innerHTML=f.length>1?f.map(id=>'<button type="button" data-sub="'+id+'"'+(id===c.id?' class="on" aria-current="true"':'')+'>'+CH[chIdx(id)].t+'</button>').join(''):'';
  $('#chprog').innerHTML=c.prog.map((t,k)=>'<li style="--k:'+k+'">'+t+'</li>').join('');
  ch.classList.toggle('noprog',!c.prog.length);
  $('#chseg').children[1].disabled=!c.plan;ch.classList.toggle('noplan',!c.plan); /* sem planta: o seletor some, mas o lugar dele fica reservado */
  if(c.plan){$('#planimg').src=c.plan;$('#pll').textContent='Ampliação · '+c.t;}
  hero.innerHTML='';c.img.forEach(im=>{let e;
    if(im.vid){e=document.createElement('video');e.muted=true;e.loop=true;e.autoplay=true;e.playsInline=true;e.preload='auto';e.poster=(vidOf(im)===im.vidHD&&im.vpostHD)||im.vpost||src(im);e.src=VS(vidOf(im));e.setAttribute('aria-label',im.c);e.play().catch(()=>{});
      /* o loop nao pode parar no poster: se o loop nativo falhar (fim ou erro de leitura), recomeca; erro tenta recarregar uma vez */
      e.addEventListener('ended',()=>{try{e.currentTime=0;}catch(_){}e.play().catch(()=>{});});
      e.addEventListener('error',()=>{if(e._retry)return;e._retry=1;const u=/_4k\.mp4/.test(e.src)?VS(im.vid):e.src; /* 4K nao abriu neste aparelho: cai para a versao normal */
        e.removeAttribute('src');e.load();e.src=u;e.play().catch(()=>{});});} /* imagem em video (loop), com a imagem como poster */
    else{e=document.createElement('img');e.src=src(im);e.alt=im.c;}
    if(im.enq){e.classList.add('enq');fitQ(e);}
    hero.appendChild(e);});
  thumbs.innerHTML='';c.img.forEach((im,k)=>{const b=document.createElement('button');b.style.setProperty('--k',k);b.setAttribute('aria-label',im.c);b.innerHTML='<img src="'+tsrc(im)+'" alt="">'+'<span aria-hidden="true">'+im.c+'</span>';b.onclick=()=>{setImg(k);openGal(k);};thumbs.appendChild(b);});
  $('#stepl').textContent=c.n+' / '+String(TOUR.length).padStart(2,'0');
  fillMini(i);
  $('#steps').innerHTML=TOUR.map(id=>{const k=chIdx(id);return '<i class="'+(k===top(i)?'on':((k>=0?seen.has(k):seenScr.has(id))?'done':''))+'"></i>';}).join('');
  fillTl(CH[top(i)].id,null,c.id);
  ii=-1;setImg(0,true);
  if(cur==='ch')recNav('ch'); /* de um ponto para outro (Proximo ou linha do tempo) a tela continua 'ch' */
}
/* imagem ou video com 'enq' (enquadramento do voo): os renders/loops sao mais largos que o voo (1928x1072) e o
   ultimo quadro do voo e a faixa central deles, na altura inteira. A caixa tem a proporcao do voo e cobre a tela
   do mesmo jeito que o voo (cover); dentro dela o render tambem faz cover. Assim o fim do voo casa com a imagem
   do ponto em qualquer proporcao de tela (16:9, monitor mais largo, tablet 16:10). */
const VOO_AR=1928/1072;
function fitQ(e){const ar=VOO_AR,bw=Math.max(VW,VH*ar),bh=bw/ar;
  Object.assign(e.style,{inset:'auto',left:(VW-bw)/2+'px',top:(VH-bh)/2+'px',width:bw+'px',height:bh+'px'});}
addEventListener('resize',()=>$$('#hero .enq').forEach(fitQ));
function setImg(k,first){
  if(k===ii)return;const dir=(ii<0||k>ii)?1:-1;ii=k;const c=CH[ci],im=c.img[k];
  [...hero.children].forEach((e,j)=>{e.style.setProperty('--dx',(dir*3)+'%');
    if(j===k){e.classList.remove('out');e.classList.add('on');}
    else if(e.classList.contains('on')){e.classList.remove('on');e.classList.add('out');}
    else e.classList.remove('out');});
  [...thumbs.children].forEach((b,j)=>b.classList.toggle('on',j===k));
}
$('#chsub').addEventListener('click',e=>{const b=e.target.closest('button[data-sub]');if(!b||busy)return;const i=chIdx(b.dataset.sub);if(i!==ci)fadeTo(i);});
$$('#chseg button').forEach(b=>b.onclick=()=>{ $$('#chseg button').forEach(x=>x.classList.toggle('on',x===b));$('#ch').classList.toggle('planon',b.dataset.v==='plan');});

/* ---------- miniaturas: rolagem horizontal pelo dedo, arrastando com o mouse ou pelas setas ---------- */
(()=>{const tw=$('#thumbsw'),th=$('#thumbs'),l=$('#thl'),r=$('#thr');
  const upd=()=>{const max=th.scrollWidth-th.clientWidth;tw.classList.toggle('over',max>2);
    l.disabled=th.scrollLeft<=2;r.disabled=th.scrollLeft>=max-2;};
  const step=d=>th.scrollBy({left:d*th.clientWidth*.8,behavior:'smooth'});
  l.onclick=()=>step(-1);r.onclick=()=>step(1);
  th.addEventListener('scroll',upd,{passive:true});addEventListener('resize',upd);
  new MutationObserver(()=>{th.scrollLeft=0;requestAnimationFrame(upd);}).observe(th,{childList:true});
  /* arrastar com o mouse (no toque a rolagem e nativa); um arrasto nao conta como clique na miniatura */
  let x0=null,s0=0,moved=false;
  th.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;x0=e.clientX;s0=th.scrollLeft;moved=false;});
  addEventListener('pointermove',e=>{if(x0===null)return;const dx=e.clientX-x0;if(Math.abs(dx)>6)moved=true;if(moved)th.scrollLeft=s0-dx/(th.getBoundingClientRect().width/th.clientWidth);});
  addEventListener('pointerup',()=>{x0=null;});
  th.addEventListener('click',e=>{if(moved){e.stopPropagation();e.preventDefault();moved=false;}},true);
  th.addEventListener('dragstart',e=>e.preventDefault());})();
/* ---------- galeria em tela cheia: tocar abre, deslizar passa ---------- */
const gal=$('#gal'),track=$('#track');let gi=0,gdx=0,g0=null,gmoved=false,gt0=0,calmT=null,hinted=false;
const scl=stageScale;
function buildGal(){const c=CH[ci];track.innerHTML=c.img.map(im=>'<img src="'+src(im)+'" alt="'+im.c+'" draggable="false">').join('');$('#gdots').innerHTML=c.img.map(()=>'<i></i>').join('');$('#gxl').textContent='Voltar a '+c.t;
  /* mini carrossel: so com mais de uma imagem */
  const gt=$('#gthumbs');gt.innerHTML='';gt.hidden=c.img.length<2;
  c.img.forEach((im,k)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',im.c);b.innerHTML='<img src="'+tsrc(im)+'" alt="" draggable="false">';
    b.onclick=e=>{e.stopPropagation();if(k!==gi)goGal(k);else wake();};gt.appendChild(b);});}
function paintGal(anim){track.classList.toggle('anim',!!anim);track.style.transform='translateX('+(-gi*VW+gdx)+'px)';
  const im=CH[ci].img[gi];$('#gname').textContent=im.c;$('#gcount').textContent=(gi+1)+' / '+CH[ci].img.length;
  $('#gst').textContent=''; /* sem selo de status (final ou em producao) nas imagens */
  [...$('#gdots').children].forEach((d,k)=>d.classList.toggle('on',k===gi));
  const gt=$('#gthumbs');[...gt.children].forEach((b,k)=>{b.classList.toggle('on',k===gi);if(k===gi)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');});
  /* miniatura ativa sempre visivel (rolagem so dentro da faixa, sem mexer na pagina) */
  const a=gt.children[gi];if(a&&gt.scrollWidth>gt.clientWidth)gt.scrollTo({left:a.offsetLeft-(gt.clientWidth-a.offsetWidth)/2,behavior:anim?'smooth':'auto'});}
function wake(){gal.classList.remove('calm');clearTimeout(calmT);calmT=setTimeout(()=>gal.classList.add('calm'),4000);}
function openGal(k){if(busy||$('#ch').classList.contains('planon'))return;buildGal();gi=k;gdx=0;paintGal(false);gal.classList.add('on');$('#ch').classList.add('galon');updBack();wake();
  if(!hinted&&CH[ci].img.length>1){hinted=true;setTimeout(()=>$('#ghint').classList.add('on'),700);setTimeout(()=>$('#ghint').classList.remove('on'),3600);}}
function closeGal(){if(!gal.classList.contains('on'))return;setImg(gi);gal.classList.remove('on');$('#ch').classList.remove('galon');$('#ghint').classList.remove('on');clearTimeout(calmT);updBack();}
function goGal(k){const n=CH[ci].img.length;gi=Math.max(0,Math.min(n-1,k));gdx=0;paintGal(true);wake();}
gal.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;g0=e.clientX;gt0=performance.now();gmoved=false;track.classList.remove('anim');try{gal.setPointerCapture(e.pointerId);}catch(_){} });
gal.addEventListener('pointermove',e=>{if(g0===null)return;let d=(e.clientX-g0)/scl();if(Math.abs(d)>8)gmoved=true;const n=CH[ci].img.length;
  if((gi===0&&d>0)||(gi===n-1&&d<0))d*=.3; /* resistencia nas pontas */
  gdx=d;paintGal(false);$('#ghint').classList.remove('on');});
gal.addEventListener('pointerup',e=>{if(g0===null)return;const d=gdx,v=d/Math.max(1,performance.now()-gt0);g0=null;
  if(gmoved){const n=CH[ci].img.length;let k=gi;if((d<-160||v<-.6)&&gi<n-1)k=gi+1;else if((d>160||v>.6)&&gi>0)k=gi-1;goGal(k);}
  else{gal.classList.contains('calm')?wake():(gal.classList.add('calm'),clearTimeout(calmT));}});
gal.addEventListener('pointercancel',()=>{g0=null;gdx=0;paintGal(true);});
$('#gx').onclick=e=>{e.stopPropagation();closeGal();};
addEventListener('keydown',e=>{if(!gal.classList.contains('on'))return;if(e.key==='ArrowRight')goGal(gi+1);if(e.key==='ArrowLeft')goGal(gi-1);if(e.key==='Escape')closeGal();});
/* tocar na imagem do espaco tambem abre a galeria */
$('#ch .shade').addEventListener('click',()=>{if(cur==='ch'&&!busy)openGal(Math.max(0,ii));});
$('#ch .shade').style.pointerEvents='auto';


/* ---------- lotes (ilustrativo) ---------- */
/* textos e botao Proximo da tela de lotes seguem a posicao dela na visita */
function fillLotes(i){const c=CH[i];fillMini(i);
  $('#leb').textContent=c.n+' · '+c.verb;
  fillTl(c.id,$('#lotes'));} /* a mesma linha do tempo dos pontos; Proximo capitulo leva ao Fim da visita */
/* lotes: assets/js/lotes.js (RibeirasLotes) */

/* ---------- regiao: assets/js/regiao.js ---------- */

/* ---------- fim ---------- */
function renderFim(){
  /* resumo: os pontos na ordem da visita, marcando os visitados; lotes separados numa linha propria */
  const main=CH.map((c,k)=>[c,k]).filter(([c])=>!c.sub); /* subtopicos contam dentro do ponto pai */
  const n=main.filter(([,k])=>seen.has(k)).length;
  $('#vcount').textContent=n+' de '+main.length+' pontos';
  $('#vlist').innerHTML=main.map(([c,k])=>{const y=seen.has(k);
    return '<li class="'+(y?'y':'')+'"><i>'+c.n+'</i><span>'+c.t+'</span><em>'+(y?'Visitado':'Não visitado')+'</em></li>';}).join('');
  /* lotes comparados na tela de lotes (ate 3) */
  const RL=window.RibeirasLotes,ls=RL?RL.getCompare().map(id=>'Lote '+id):[];
  $('#vlots').innerHTML=ls.length?'<b>'+ls.length+' lote'+(ls.length>1?'s':'')+' comparado'+(ls.length>1?'s':'')+'</b> · '+ls.join(', '):'Nenhum lote comparado nesta visita.';
}
/* QR real (versao 3, correcao M) para https://xp.neorama.com/projetos/Ribeiras -- gerado com a biblioteca qrcode do Python; 1 = modulo escuro */
(function qr(){const c=$('#qr'),x=c.getContext('2d'),M=['11111110010001110111101111111','10000010011000010010101000001','10111010000000100100101011101','10111010010010110010001011101','10111010010111011000001011101','10000010111110110001001000001','11111110101010101010101111111','00000000010000001101100000000','10010110110101101001010100000','11101101001001001110111001001','11111010010001101111010001110','01101001110011010000100110110','00001110110011011100111001011','10000100011100100001110000000','10011010000011001000010101111','01011101110111100110101011010','00000010010101101100110000010','00010001010000111100101001001','10001110110111000110001010011','00110101100001000100010100011','10111111100010111000111110100','00000000111111000101100010111','11111110001111101000101010010','10000010100111000010100011110','10111010001110100100111110000','10111010110101100111001011110','10111010000010000101100011101','10000010000110101101110100010','11111110110001110100110000010'];
  x.fillStyle='#F2EEE3';x.fillRect(0,0,29,29);x.fillStyle='#142840';
  M.forEach((r,y)=>{for(let i=0;i<29;i++)if(r[i]==='1')x.fillRect(i,y,1,1);});})();

/* ---------- contorno topografico ---------- */
function topo(id){const c=document.getElementById(id);c.width=1920;c.height=1080;const x=c.getContext('2d');x.strokeStyle='rgba(218,214,197,.13)';x.lineWidth=1.2;
  for(let k=0;k<22;k++){x.beginPath();for(let i=0;i<=1920;i+=12){const y=60+k*48+Math.sin(i/310+k*.45)*38+Math.sin(i/120+k)*9+Math.cos(i/700-k*.3)*55;i?x.lineTo(i,y):x.moveTo(i,y);}x.stroke();}}
topo('topo2');topo('topo3');topo('topo4'); /* topo3: as mesmas linhas do Quem assina no painel lateral da Regiao */

/* ---------- inatividade ---------- */
let last=Date.now(),idleOn=false,tick=null;const LIMIT=300000,COUNT=60;let cnt=COUNT; /* LIMIT: inatividade ate o aviso; COUNT: contagem regressiva na tela, em segundos */
/* conta como atividade: tocar, clicar, mover o mouse, rolar e teclar */
['pointerdown','pointermove','wheel','touchstart','keydown'].forEach(ev=>addEventListener(ev,()=>{if(!idleOn)last=Date.now();},{capture:true,passive:true}));
/* filme, voos e sequencias tocando nao contam como inatividade: o relogio so corre com a tela parada */
const playing=()=>busy||document.body.classList.contains('flying')||$('#intro').classList.contains('on');
setInterval(()=>{if(cur==='attract'||idleOn)return;if(playing()){last=Date.now();return;}if(Date.now()-last>=LIMIT)startIdle();},1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)last=Date.now();}); /* aba voltou: recomeca a contagem */
function startIdle(){idleOn=true;cnt=COUNT;$('#idle').classList.add('on');upd();tick=setInterval(()=>{cnt--;upd();if(cnt<=0){stopIdle();show('attract');}},1000);}
function upd(){$('#ringn').textContent=cnt;$('#ringc').style.strokeDashoffset=402*(1-cnt/COUNT);}
function stopIdle(){idleOn=false;clearInterval(tick);$('#idle').classList.remove('on');last=Date.now();}
/* ---------- rota no minimapa ----------
   Ordem do percurso = ordem da visita. A malha inteira fica sempre visivel em cinza;
   o trecho do Portico ate o ponto atual fica verde. Avancando, os trechos novos se desenham
   um depois do outro; voltando a um ponto anterior, o verde recua na hora. */
const ROUTE=CH.filter(c=>!c.sub).map(c=>c.id); /* a rota segue a mesma ordem da visita */
let routeShown=0,routeT=[];
function drawRoute(){
  const legs=[...document.querySelectorAll('#rotas .leg')];
  const target=Math.max(0,ROUTE.indexOf(CH[ci]?CH[top(ci)].id:''));
  routeT.forEach(clearTimeout);routeT=[];
  const from=Math.min(routeShown,target);
  legs.forEach((p,k)=>{p.classList.remove('anim','vis');p.classList.toggle('on',k<from);});
  routeShown=target;
  if(target<=from)return 0;
  /* espera o capitulo e o popup aparecerem (entrada rapida pela sequencia, filme ou Proximo, ou a normal) */
  routeT.push(setTimeout(()=>{
    const base=$('#ch').classList.contains('quick')?500:2300;
    for(let k=from;k<target;k++)routeT.push(setTimeout(()=>{const p=legs[k];
      p.classList.add('vis');void p.getBoundingClientRect();p.classList.add('anim','on');},base+(k-from)*800));
  },60));
  return 60+($('#ch').classList.contains('quick')?500:2300)+(target-from-1)*800+900;
}
/* ---------- janela 'Voce esta em' (botao Mapa do menu) ---------- */
const minipop=$('#minipop'),mapb=$('#mapb');
function setMini(open,byUser){
  minipop.classList.toggle('tog',!!byUser); /* abrir/fechar pelo botao e imediato (sem o atraso de entrada do capitulo) */
  minipop.classList.toggle('off',!open);
}
/* mapa expandido: o mini mapa cresce no centro da tela e volta ao canto (botao Expandir, toque no mapa ou fora dele) */
const mscrim=document.createElement('div');mscrim.className='mscrim';$('#ch').appendChild(mscrim);
function bigMini(on){
  if(on){const sr=stage.getBoundingClientRect(),s=sr.width/VW,r=minipop.getBoundingClientRect();
    const w=r.width/s,h=r.height/s,x=(r.left-sr.left)/s,y=(r.top-sr.top)/s;
    const k=Math.min((VW-240)/w,(VH-200)/h);
    minipop.style.setProperty('--k',k);
    minipop.style.transform='translate('+(VW/2-(x+w/2))+'px,'+(VH/2-(y+h/2))+'px) scale('+k+')';}
  else minipop.style.transform='';
  clearTimeout(minipop._z);minipop.classList.add('zoom');if(!on)minipop._z=setTimeout(()=>minipop.classList.remove('zoom'),650);
  minipop.classList.toggle('big',on);$('#ch').classList.toggle('mapx',on);
  mapb.setAttribute('aria-expanded',on);
  const xb=$('#mxb');xb.setAttribute('aria-label',on?'Recolher o mapa':'Expandir o mapa');xb.querySelector('span').textContent=on?'Recolher':'Expandir';xb.querySelector('path').setAttribute('d',on?'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5':'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5');
}
const togBig=()=>bigMini(!minipop.classList.contains('big'));
mapb.onclick=()=>{if(FLUID){show('mp');return;} /* no celular o mini mapa nao existe: vai direto ao mapa */
  togBig();};
$('#mxb').onclick=e=>{e.stopPropagation();togBig();};mscrim.onclick=()=>bigMini(false);
addEventListener('keydown',e=>{if(e.key==='Escape'&&minipop.classList.contains('big'))bigMini(false);});
/* ---------- modo touch / desktop ----------
   Touch e o modo principal (controles grandes). A tecla D alterna para o modo desktop (compacto) e volta. */
const toast=$('#toast');let toastT=null;
function setTouch(on,quiet){
  document.body.classList.toggle('touch',on);
  if(!quiet){toast.textContent=on?'Modo touch: botões maiores':'Modo desktop: botões compactos';
    toast.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>toast.classList.remove('on'),1800);}
  if(cur==='mp'&&pk>=0)peek(pk); /* reposiciona a previa com o novo tamanho */
}
setTouch(true,true);
Motion.reveal(REVEAL.attract(),{delay:300}); /* tela inicial ao abrir a pagina */
addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||(e.key!=='d'&&e.key!=='D'))return;setTouch(!document.body.classList.contains('touch'));});
/* botao de inicio dentro dos pontos: pergunta antes de sair da visita e leva a vista aerea (mapa) */
const quit=$('#quit'),quitOn=on=>{quit.classList.toggle('on',on);if(on)$('#quitno').focus();};
/* pergunta antes de sair nos pontos e na Regiao durante a visita guiada (aberta pelo mapa, a Regiao nao esta na visita) */
$('#rail [data-go="attract"]').addEventListener('click',e=>{if(!(cur==='ch'||(cur==='reg'&&!viaMap)))return;e.stopPropagation();quitOn(true);});
$('#quitno').onclick=()=>quitOn(false);
$('#quitok').onclick=()=>{quitOn(false);mode='explore';closeGal();if(minipop.classList.contains('big'))bigMini(false);
  if(busy)return;applyC(home());setScr('mp');}; /* mesmo fade das outras telas, sem o voo de camera */
addEventListener('keydown',e=>{if(e.key==='Escape'&&quit.classList.contains('on'))quitOn(false);});
$('#idlego').onclick=stopIdle;$('#idlex').onclick=()=>{stopIdle();show('attract');};
})();
