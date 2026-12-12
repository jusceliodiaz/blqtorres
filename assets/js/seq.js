/* Sequencia de frames (JPG) tocada num <canvas>.
   Usada nas transicoes do mapa para um capitulo (ex.: voo ate o Clube Social).
   Uso: const s=FrameSeq(canvas,urls); s.load(); await s.ready(ms); await s.play(fps,onFrame); */
(function(){
'use strict';
window.FrameSeq=function(canvas,urls){
  const ctx=canvas.getContext('2d');
  const frames=new Array(urls.length);
  let loading=null,ok=false;
  function loadOne(k){
    return new Promise(res=>{const im=new Image();im.decoding='async';
      im.onload=()=>{(im.decode?im.decode():Promise.resolve()).catch(()=>{}).then(()=>{frames[k]=im;res(true);});};
      im.onerror=()=>res(false);im.src=urls[k];});
  }
  /* baixa em ordem, com poucas conexoes simultaneas, para o comeco ficar pronto primeiro */
  function load(){
    if(loading)return loading;
    let next=0,fail=false;
    const worker=async()=>{while(next<urls.length){const k=next++;if(!(await loadOne(k)))fail=true;}};
    loading=Promise.all([0,1,2,3,4,5].map(worker)).then(()=>{ok=!fail;return ok;});
    return loading;
  }
  /* espera o carregamento por ate ms; devolve true se tudo esta pronto */
  function ready(ms){
    if(ok)return Promise.resolve(true);
    return Promise.race([load(),new Promise(r=>setTimeout(()=>r(false),ms))]);
  }
  function draw(k){const im=frames[k];if(!im)return;
    if(canvas.width!==im.naturalWidth){canvas.width=im.naturalWidth;canvas.height=im.naturalHeight;}
    ctx.drawImage(im,0,0);}
  /* toca do primeiro ao ultimo frame (ou do ultimo ao primeiro, se reverse) no ritmo fps;
     onFrame(passo,total) a cada frame novo, com passo contado do inicio da reproducao */
  function play(fps,onFrame,reverse){
    return new Promise(res=>{const n=urls.length,t0=performance.now();let last=-1;
      const f=now=>{const k=Math.min(n-1,Math.floor((now-t0)/1000*fps));
        if(k!==last){draw(reverse?n-1-k:k);last=k;if(onFrame)onFrame(k,n);}
        if(k<n-1)requestAnimationFrame(f);else res();};
      draw(reverse?n-1:0);requestAnimationFrame(f);});
  }
  return {load,ready,play,draw,get count(){return urls.length;}};
};
})();
