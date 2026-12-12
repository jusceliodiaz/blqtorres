/* Motion — coreografia de entrada/saida dos textos e transicao entre imagens.
   Sem bibliotecas: usa a Web Animations API do navegador (funciona abrindo o HTML direto).

   Linguagem do movimento, pensada no rio:
   - titulos sobem palavra por palavra de dentro de uma "linha d'agua" (mascara);
   - sobretitulos chegam com o espacamento se fechando, como placa vista de longe;
   - blocos de texto emergem com um leve desfoque, como algo vindo a tona;
   - listas entram em cascata;
   - a troca de imagem e uma mare: a imagem antiga recua para a direita, com uma
     linha de luz na borda, e a nova assenta com um zoom suave.

   Uso:
     Motion.reveal(el|[els], {delay})  -> entra (infere o tipo pelo elemento)
     Motion.leave(el|[els])            -> sai (rapido, para cima)
     Motion.tide(oldLayer, newImg, tideLine) -> troca de imagem em mare
   Respeita "reduzir movimento" do sistema. */
(function(){
'use strict';
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const EASE='cubic-bezier(.22,1,.36,1)';   /* saida suave */
const IO='cubic-bezier(.65,0,.35,1)';     /* entra-e-sai */
const esc=t=>t.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* quebra os textos de um titulo em palavras mascaradas, preservando <br> e outros elementos */
function splitWords(el){
  const key=el.innerHTML;if(el.dataset.mkey===key)return;
  [...el.childNodes].forEach(n=>{
    if(n.nodeType!==3||!n.textContent.trim())return;
    const f=document.createElement('span');f.className='mwrap';
    f.innerHTML=n.textContent.split(/(\s+)/).map(w=>/^\s+$/.test(w)||!w?w:'<span class="mw"><span class="mwi">'+esc(w)+'</span></span>').join('');
    n.replaceWith(f);
  });
  el.dataset.mkey=el.innerHTML;
}
const list=x=>!x?[]:(x.length!==undefined&&!(x instanceof Element)?[...x]:[x]).filter(Boolean);
const kind=el=>el.dataset.m||(/^H[1-3]$/.test(el.tagName)||el.classList.contains('display')||el.classList.contains('h1')||el.classList.contains('h2')?'words'
  :el.classList.contains('eb')||el.classList.contains('label')?'track'
  :/^(UL|OL)$/.test(el.tagName)||el.classList.contains('filt')||el.classList.contains('dl')||el.classList.contains('ctas')||el.classList.contains('acts')?'list':'rise');
const run=(el,kf,o)=>el.animate(kf,Object.assign({fill:'backwards',easing:EASE},o)); /* backwards: segura o estado inicial no atraso e solta no fim */
function cancel(el){el.getAnimations({subtree:true}).forEach(a=>{if(a.id==='motion')a.cancel();});}

function reveal(target,opt){
  const els=list(target);const d0=(opt&&opt.delay)||0;
  if(RM.matches){els.forEach(cancel);return Promise.resolve();}
  let t=d0;const all=[];
  els.forEach(el=>{
    if(!el||!el.isConnected)return;cancel(el);
    const k=kind(el);let a;
    if(k==='words'){
      splitWords(el);const ws=[...el.querySelectorAll('.mwi')];
      ws.forEach((w,i)=>{a=run(w,[{transform:'translateY(108%) rotate(3deg)'},{transform:'none'}],{duration:1000,delay:t+i*60});a.id='motion';all.push(a);});
      t+=140+ws.length*45;
    }else if(k==='track'){
      const ls=getComputedStyle(el).letterSpacing;
      a=run(el,[{opacity:0,letterSpacing:'.55em',filter:'blur(4px)'},{opacity:1,letterSpacing:ls==='normal'?'0px':ls,filter:'blur(0)'}],{duration:1100,delay:t});a.id='motion';all.push(a);
      t+=160;
    }else if(k==='list'){
      [...el.children].forEach((c,i)=>{a=run(c,[{opacity:0,transform:'translateY(22px)'},{opacity:1,transform:'none'}],{duration:800,delay:t+i*70});a.id='motion';all.push(a);});
      t+=120+el.children.length*50;
    }else{
      a=run(el,[{opacity:0,transform:'translateY(26px)',filter:'blur(8px)'},{opacity:1,transform:'none',filter:'blur(0)'}],{duration:1000,delay:t});a.id='motion';all.push(a);
      t+=150;
    }
  });
  return Promise.all(all.map(a=>a.finished.catch(()=>{})));
}

function leave(target){
  const els=list(target).filter(e=>e&&e.isConnected);
  if(RM.matches||!els.length)return Promise.resolve();
  const all=els.map((el,i)=>{cancel(el);const a=el.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-18px)'}],{duration:340,delay:i*35,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'});a.id='motion';return a;});
  return Promise.all(all.map(a=>a.finished.catch(()=>{})));
}
/* limpa o estado "saiu" para o elemento poder entrar de novo */
function reset(target){list(target).forEach(cancel);}

/* troca de imagem em mare: oldLayer (camada por cima com a imagem antiga) recua para a direita,
   tideLine acompanha a borda, newImg assenta de um zoom suave. */
function tide(oldLayer,newImg,tideLine,dur){
  dur=dur||1400;
  if(RM.matches){return Promise.resolve();}
  const a=[];
  a.push(oldLayer.animate([{clipPath:'inset(0 0 0 0)'},{clipPath:'inset(0 0 0 100%)'}],{duration:dur,easing:IO,fill:'forwards'}));
  const oi=oldLayer.firstElementChild;
  if(oi)a.push(oi.animate([{transform:oi.style.transform||'none',filter:'brightness(1)'},{transform:'translateX(6%) scale(1.04)',filter:'brightness(.7)'}],{duration:dur,easing:IO,fill:'forwards'}));
  if(newImg)a.push(newImg.animate([{transform:'scale(1.1) translateX(-2%)'},{transform:'scale(1)'}],{duration:dur*1.6,easing:EASE}));
  if(tideLine)a.push(tideLine.animate([{left:'-12%',opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.85},{left:'100%',opacity:0}],{duration:dur,easing:IO,fill:'forwards'}));
  return Promise.all(a.map(x=>x.finished.catch(()=>{})));
}

window.Motion={reveal,leave,reset,tide,splitWords};
})();
