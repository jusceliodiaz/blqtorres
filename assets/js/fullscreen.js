/* RIBEIRAS · TELA CHEIA NO TABLET
   No tablet (toque), aberta pelo navegador, a visita entra em tela cheia no primeiro toque
   (o navegador so permite tela cheia a partir de um toque) e esconde a barra de endereco.
   Se sair da tela cheia (gesto de voltar do Android), o proximo toque entra de novo.
   Instalada na tela inicial (app) ja abre sem barra; no computador continua o F11. */
(function(){
'use strict';
const de=document.documentElement;
const req=de.requestFullscreen||de.webkitRequestFullscreen;
if(!req||!matchMedia('(pointer: coarse)').matches)return;
if(matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches||navigator.standalone===true)return;
const isFull=()=>document.fullscreenElement||document.webkitFullscreenElement;
function go(){
  if(isFull())return;
  try{
    const p=req.call(de,{navigationUI:'hide'});
    /* deitado, como o palco foi desenhado (Android; no iPad e ignorado) */
    if(p&&p.then)p.then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})).catch(()=>{});
  }catch(e){}
}
document.addEventListener('click',go,true);
document.addEventListener('touchend',go,true);
})();
