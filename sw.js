// Guarda só os ficheiros da app. Os dados do jogo estão na base de dados do telemóvel e não passam por aqui.
// VERSAO tem de mudar em cada versão publicada (os testes confirmam que é igual à do index.html).
const VERSAO='0.192',CACHE='fmhub-'+VERSAO;
// O que a app mostra antes de atualizar. Reescrever em cada versão (os testes confirmam o número)
const NOVIDADES={versao:'0.192',
  adicionado:['Em Dados → Definições, escolhes se os nomes aparecem com ou sem as alcunhas do FM.','Os ecrãs ainda vazios mostram um exemplo do que lá vai aparecer.','Comparar sugere logo os dois jogadores mais valiosos de cada setor.'],
  alterado:['Lendas, Formação e Transferências mostram os primeiros e um botão para ver o resto.','Os factos do clube no Hoje estão parados.','Sem fotografia, aparece uma camisola com as iniciais.','O aviso de cópia já não aparece à primeira alteração, e os planos do Simulador não contam.'],
  removido:[],
  corrigido:['Contraste no modo claro, total dos anéis das transferências, "Emprestados" em todo o lado e pesquisa sem filtro à partida.','O Hoje deixa de dizer "Nada de urgente" quando há assuntos à tua espera.','Valores acima de mil milhões e salários ficam mais claros.']};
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
