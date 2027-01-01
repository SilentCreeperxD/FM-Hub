// Guarda só os ficheiros da app. Os dados do jogo estão na base de dados do telemóvel e não passam por aqui.
// VERSAO tem de mudar em cada versão publicada (os testes confirmam que é igual à do index.html).
const VERSAO='0.318',CACHE='fmhub-'+VERSAO;
// O que a app mostra antes de atualizar. Reescrever em cada versão (os testes confirmam o número).
// obrigatoria fica a true em todas as versões, para a janela de atualização aparecer sozinha (decidido a 31/12/2026)
const NOVIDADES={versao:'0.318',obrigatoria:true,
  adicionado:['Com o telemóvel deitado, os quatro livros da Coleção ficam lado a lado e a ficha do jogador lê-se bem.','As conquistas dizem quantos extras não contam para a percentagem.'],
  alterado:['A ficha Internacional usa o tom mais escuro da bandeira.','O que mudou e Épocas mais arrumados no computador.','Letras pequenas maiores e espaços acertados em telemóveis pequenos e tablets.'],
  removido:[],
  corrigido:['Textos que não se liam no modo claro, como o menu da ficha e o filtro da GOAT.','O "?" já não tapa a data do Simulador nem o menu.','Repor uma cópia já não mostra um aviso vermelho falso.','A lista de Tarefas mostra também as que nasceram de alertas.','A Nota média já não aparece cortada em computadores com ecrã baixo.']};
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
