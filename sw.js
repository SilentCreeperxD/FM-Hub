// Guarda só os ficheiros da app. Os dados do jogo estão na base de dados do telemóvel e não passam por aqui.
// VERSAO tem de mudar em cada versão publicada (os testes confirmam que é igual à do index.html).
const VERSAO='0.254',CACHE='fmhub-'+VERSAO;
// O que a app mostra antes de atualizar. Reescrever em cada versão (os testes confirmam o número)
const NOVIDADES={versao:'0.254',obrigatoria:true,
  adicionado:['No menu lateral, botão Guardar nas cores do Personalizado.','No campo, cada jogador aparece como a sua carta em pequeno, com a forma, a moldura e a edição.','Plantel, Época: a classificação da liga e das épocas anteriores.','Filtro "Jovens" nos Jogadores.','No computador, o Clube tem uma faixa de notícias em baixo.','No perfil do jogador, o gráfico das épocas mostra todas, com uma barra para andar para trás.'],
  alterado:['Nenhum interruptor dos Temas desaparece: ligar um desliga o que não combina com ele. As cores do Personalizado são uma pré-visualização até carregares em Guardar.','Modo PC: o Clube, o perfil do jogador e o Histórico aproveitam o ecrã todo, sem scroll vertical; a roda do rato passa de quadrado ou de época.','A forma da carta passa a dizer o nível: retângulo na base, escudo na Lenda do Clube e nas edições, brasão na Internacional e coroa na GOAT.','Plantel passa a ter três separadores: Jogadores, Campo e Época.','Jogadores em cartas pequenas, três por linha.','A edição TOTY passa a chamar-se Equipa do Ano.','Legado: "Épocas" passa a "Histórico".'],
  removido:[],
  corrigido:['Escolher uma cor já não fecha o menu lateral.','Nos temas de Natal e das bruxas, o ícone e o nome já não ficam tapados.']};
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
