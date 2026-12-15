/* RIBEIRAS · USO OFFLINE (iPad / app na tela de inicio)
   O download dos arquivos e feito pela pagina (assets/js/offline.js), com barra de progresso.
   Aqui so servimos: primeiro a rede; sem internet, o que ja esta salvo no aparelho.
   Os arquivos ficam salvos pelo caminho, sem o ?v=N, entao os cache-busters do index.html nao atrapalham. */
'use strict';
const CACHE='ribeiras-offline';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);if(u.origin!==location.origin)return;
  if(u.searchParams.has('offline'))return; /* download feito pela pagina: sempre da rede */
  e.respondWith(serve(r,u));
});
/* rede primeiro (10/12/2026): com internet o aparelho sempre recebe a versao atual (antes o cache servia index.html e
   JS antigos, que pediam videos que ja nao existem); sem internet, ou se a rede falhar, serve o que esta salvo */
async function serve(r,u){
  try{const res=await fetch(r);if(res.ok||res.status===206||res.status===304)return res;throw 0;}
  catch(_){
    const c=await caches.open(CACHE);
    const report = ['relatorio', 'relatorio.html'].some(name => u.pathname === new URL(name, self.registration.scope).pathname);
    const key=report?new URL('relatorio.html',self.registration.scope).href:r.mode==='navigate'?new URL('./',self.registration.scope).href:u.origin+u.pathname;
    const hit=await c.match(key);
    if(hit){const range=r.headers.get('range');return range?partial(hit,range):hit;}
    return fetch(r);
  }
}
/* o Safari pede o video em pedacos (Range): responde 206 com o trecho pedido */
async function partial(res,range){
  const b=await res.blob(),n=b.size,m=/bytes=(\d*)-(\d*)/.exec(range)||[];
  let s,e;
  if(m[1]===''&&m[2]){s=Math.max(0,n-(+m[2]));e=n-1;}
  else{s=+m[1]||0;e=m[2]?Math.min(+m[2],n-1):n-1;}
  if(s>=n)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}});
  return new Response(b.slice(s,e+1),{status:206,statusText:'Partial Content',headers:{
    'Content-Type':res.headers.get('Content-Type')||'application/octet-stream',
    'Content-Range':'bytes '+s+'-'+e+'/'+n,'Content-Length':String(e-s+1),'Accept-Ranges':'bytes'}});
}
