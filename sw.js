// Guarda só os ficheiros da app. Os dados do jogo estão na base de dados do telemóvel e não passam por aqui.
// VERSAO tem de mudar em cada versão publicada (os testes confirmam que é igual à do index.html).
const VERSAO='0.272',CACHE='fmhub-'+VERSAO;
// O que a app mostra antes de atualizar. Reescrever em cada versão (os testes confirmam o número)
const NOVIDADES={versao:'0.272',obrigatoria:false,
  adicionado:['A visita à app mostra os temas que existem.'],
  alterado:['O Legado passa a ter três separadores: Histórico (com o Museu), Lendas (com a GOAT) e Recordes.','A caminho da glória está agora no Plantel, em Jovens.','O menu lateral fica com quatro entradas, Carreiras, Perfil, Dados e Definições, e os temas sempre à vista.','Os temas sazonais vêm desligados em aparelhos novos. Quem já usa a app fica como estava.','O calendário e os resultados estão juntos em Jogos.','O Plano abre-se no Onze e os Alvos estão por baixo dos Reforços.'],
  removido:[],
  corrigido:['Na licença de treinador, os textos já não ficam colados.']};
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
  e.respondWith(caches.open(CACHE).then(c=>c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(f=>{
    // as bandeiras das cartas guardam-se à medida que aparecem, para funcionarem sem rede
    if(f.ok&&e.request.url.includes('/bandeiras/'))e.waitUntil(c.put(e.request,f.clone()));
    return f;
  }))));
});
