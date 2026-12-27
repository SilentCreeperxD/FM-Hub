// Guarda só os ficheiros da app. Os dados do jogo estão na base de dados do telemóvel e não passam por aqui.
// VERSAO tem de mudar em cada versão publicada (os testes confirmam que é igual à do index.html).
const VERSAO='0.201',CACHE='fmhub-'+VERSAO;
// O que a app mostra antes de atualizar. Reescrever em cada versão (os testes confirmam o número)
const NOVIDADES={versao:'0.201',obrigatoria:true,
  adicionado:['O modo dinâmico pinta também as barras, os fundos das fotografias e as cartas normais com as cores do clube.'],
  alterado:['A barra do fundo do telemóvel passa a quase preta, depois de o Android atualizar a app instalada.'],
  removido:[],
  corrigido:['No modo dinâmico, deixa de haver caixas com o azul da app, e a linha do clube já não passa por cima da moldura do jogador.']};
const FICHEIROS=['./','manifest.webmanifest','icone-192.png','icone-512.png','icone-mascara.png'];
// A versão nova fica logo activa: basta recarregar ou voltar a abrir a app
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FICHEIROS.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>k.startsWith('fmhub-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{
  if(e.data==='novidades')return e.ports[0]?.postMessage(NOVIDADES);
  if(e.data!=='actualizar')return;
  if(self.registration.waiting)self.skipWaiting();
  else e.waitUntil(e.source.navigate(e.source.url).catch(()=>{})); // até à 10.4 a página ficava à espera e não recarregava
});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin||e.request.url.endsWith('.zip'))return;
  e.respondWith(caches.open(CACHE).then(c=>c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)));
});
