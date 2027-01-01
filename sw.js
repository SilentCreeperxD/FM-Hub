// Guarda só os ficheiros da app. Os dados do jogo estão na base de dados do telemóvel e não passam por aqui.
// VERSAO tem de mudar em cada versão publicada (os testes confirmam que é igual à do index.html).
const VERSAO='0.321',CACHE='fmhub-'+VERSAO;
// O que a app mostra antes de atualizar. Reescrever em cada versão (os testes confirmam o número).
// obrigatoria fica a true em todas as versões, para a janela de atualização aparecer sozinha (decidido a 31/12/2026)
const NOVIDADES={versao:'0.321',obrigatoria:true,
  adicionado:['As Molduras são agora um provador: experimenta cada uma no jogador.','A primeira vez que o clube ganha uma moldura, há uma pequena cerimónia.'],
  alterado:['Na estante, as Molduras passam a ser uma cabine com cortina. A moldura Arco-íris chama-se Ultimate.','Na Caminhada, as lendas ficam ao lado do marco dos 600 e o quarto passo é uma coroa.','As cartas do Plantel perderam as riscas e ganharam toque 3D.'],
  removido:[],
  corrigido:['O emblema e a estrela já não ficam cortados nas cartas com forma de escudo.','O bloco verde em "Agora", na Caminhada.']};
const FICHEIROS=['./','privacidade.html','manifest.webmanifest','icone-192.png','icone-512.png','icone-mascara.png'];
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
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin||e.request.url.endsWith('.zip')||new URL(e.request.url).pathname.includes('/site/'))return; // o site de apresentação não é a app
  e.respondWith(caches.open(CACHE).then(c=>c.match(e.request.mode==='navigate'&&!e.request.url.includes('/privacidade.html')?'./':e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(f=>{
    // as bandeiras das cartas guardam-se à medida que aparecem, para funcionarem sem rede
    if(f.ok&&e.request.url.includes('/bandeiras/'))e.waitUntil(c.put(e.request,f.clone()));
    return f;
  }))));
});
