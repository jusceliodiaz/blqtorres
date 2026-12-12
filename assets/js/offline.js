/* RIBEIRAS · SALVAR NO APARELHO PARA USO OFFLINE
   - Registra o service worker (sw.js), que serve os arquivos salvos quando nao ha internet.
   - Aberto pelo icone da tela de inicio (iPad), baixa a plataforma inteira para o aparelho,
     com uma pilula de progresso no canto. Se a conexao cair, continua de onde parou na proxima abertura.
   - A lista vem de offline-files.json (gerada por tools/build-offline.py): so baixa o que mudou.
   - Num navegador comum nao baixa nada (forcar: ?offline=1). No app de Windows (app://) nao faz nada. */
(function(){
'use strict';
if(!('serviceWorker' in navigator)||!/^https?:$/.test(location.protocol))return;
const CACHE='ribeiras-offline',META='__offline-meta__';
const standalone=matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches||navigator.standalone===true;
const forced=/[?&]offline=1\b/.test(location.search);
let pill=null;
function ui(text,pct,state){
  if(!pill){pill=document.createElement('div');pill.className='offpill';pill.setAttribute('role','status');
    pill.innerHTML='<span class="t"></span><span class="bar"><i></i></span>';document.body.appendChild(pill);}
  pill.querySelector('.t').textContent=text;pill.querySelector('i').style.width=(pct==null?100:pct)+'%';
  pill.dataset.state=state||'';pill.classList.add('on');
}
function hide(ms){setTimeout(()=>pill&&pill.classList.remove('on'),ms);}
const keyOf=p=>new URL(p==='index.html'?'./':p,location.href.split(/[?#]/)[0]).href;

async function sync(){
  let list;
  try{list=await (await fetch('assets/offline-files.json',{cache:'no-store'})).json();}catch(e){return;} /* sem internet: segue com o que ja esta salvo */
  const c=await caches.open(CACHE);
  const mr=await c.match(META),meta=mr?await mr.json():{};
  /* tira do aparelho o que nao existe mais */
  const keep=new Set(list.files.map(f=>f[0]));
  for(const p of Object.keys(meta))if(!keep.has(p)){await c.delete(keyOf(p));delete meta[p];}
  /* videos 4K (_4k.mp4) so tocam no totem/desktop; tablet e celular ficam com a versao normal e nao baixam o 4K (10/12/2026) */
  const small=document.body.classList.contains('tab')||document.body.classList.contains('fluid');
  const skip=p=>small&&/_4k\.mp4$/.test(p);
  const todo=list.files.filter(f=>!skip(f[0])&&meta[f[0]]!==f[1]);
  if(!todo.length){await c.put(META,new Response(JSON.stringify(meta)));return;}
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
  const total=todo.reduce((a,f)=>a+f[2],0);let got=0,fail=0,i=0;
  const mb=b=>Math.round(b/1048576);
  const show=()=>ui('Salvando para uso offline · '+Math.floor(got/total*100)+'% ('+mb(got)+' de '+mb(total)+' MB)',got/total*100);
  show();
  let saved=0;
  async function worker(){
    while(i<todo.length){const f=todo[i++];
      try{
        const url=(f[0]==='index.html'?'./':f[0])+'?offline='+f[1];
        const r=await fetch(url,{cache:'no-store'});
        if(!r.ok)throw new Error(r.status);
        /* guarda sem o ?offline=, para servir qualquer ?v=N */
        await c.put(keyOf(f[0]),new Response(await r.blob(),{headers:{'Content-Type':r.headers.get('Content-Type')||''}}));
        meta[f[0]]=f[1];got+=f[2];
        if(++saved%15===0)await c.put(META,new Response(JSON.stringify(meta)));
      }catch(e){fail++;}
      show();
    }
  }
  await Promise.all([worker(),worker(),worker(),worker()]);
  await c.put(META,new Response(JSON.stringify(meta)));
  if(fail){ui('Download incompleto ('+fail+' arquivos). Conecte à internet e abra de novo.',got/total*100,'err');hide(12000);}
  else{ui('Pronto para uso offline',100,'ok');hide(4000);}
}

addEventListener('load',()=>{
  navigator.serviceWorker.register('sw.js').then(()=>{if(standalone||forced)return navigator.serviceWorker.ready.then(sync);})
    .catch(()=>{});
});
window.RibeirasOffline={sync};
})();
