/* ---------- Receber do PC ----------
   O FM HUB Sync responde na rede de casa em http://<PC>:47124/<chave>. Esta página não lhe pode pedir dados (é https e a política
   de segurança não deixa), mas pode ir até lá: a resposta volta para aqui com os dados comprimidos a seguir ao #, que o navegador
   nunca envia ao site. Passam pelas mesmas verificações e pelo mesmo resumo de uma cópia. O endereço só se guarda depois de confirmar. */
const enderecoPC=t=>/^(10\.\d+|192\.168|172\.(1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}:\d{2,5}\/[a-z0-9]{16}$/.test(t||'')?t:null;
const lerPC=()=>{try{return enderecoPC(localStorage.getItem('fmhub.pc'))}catch{return null}};
const guardarPC=v=>{try{v?localStorage.setItem('fmhub.pc',v):localStorage.removeItem('fmhub.pc')}catch{}mostrarPC()};
const chegou=location.hash.startsWith('#receber=')?location.hash.slice(9):'';
if(chegou)history.replaceState(null,'','#dados');
const voltaEnvio=location.hash.startsWith('#enviado=')?location.hash.slice(9):'',doTelemovel=location.hash==='#telemovel';
if(voltaEnvio||doTelemovel)history.replaceState(null,'','#copias');
function mostrarPC(){
  const pc=lerPC();
  $('paraPC').hidden=!pc;
  $('doPC').replaceChildren(...pc?[
    el('button',{type:'button',textContent:'Ir buscar ao PC',onclick:()=>{location.href='http://'+pc}}),
    el('div',{},vazio('O FM HUB Sync tem de estar aberto no PC, e os dois no mesmo Wi-Fi. Antes de gravar, mostro o que muda. Se a página não abrir, volta atrás e lê outra vez o código do PC: o endereço pode ter mudado.')),
    el('button',{type:'button',className:'sec',textContent:'Esquecer este PC',onclick:()=>guardarPC(null)})
  ]:[Object.assign(vazio('Abre o FM HUB Sync no PC e aponta a câmara do telemóvel ao código que ele mostra. Depois da primeira vez, basta um botão aqui.'),{className:'so-toque'}),
    Object.assign(vazio('Estás no computador: abre o FM HUB Sync e carrega em "Abrir o FM HUB neste PC". Para o telemóvel, aponta-lhe a câmara ao código.'),{className:'so-rato'}),passosSync()]);
}
async function descomprimir(t){
  const b=Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),partes=[];let n=0;
  const l=new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  for(;;){const{done,value}=await l.read();if(done)return new File(partes,'Dados do PC',{type:'application/json'});
    n+=value.length;if(n>limites_.copia*1048576){l.cancel();throw Error('grande')}partes.push(value)}
}
async function receber(){
  const k=chegou.lastIndexOf('.'),pc=enderecoPC(chegou.slice(0,k)),msg=$('msgCopia');let f;
  try{if(!pc)throw Error('endereço');f=await descomprimir(chegou.slice(k+1))}
  catch{msg.className='resultado mau';msg.textContent='Os dados do PC não chegaram inteiros. Nada foi alterado. Tenta outra vez.';return msg.scrollIntoView({block:'nearest'})}
  await importarCopia(f,()=>guardarPC(pc));
}
/* ---------- Enviar para o PC ----------
   O caminho ao contrário: o telemóvel vai à página do FM HUB Sync com a cópia a seguir ao #, e essa página entrega-a ao programa.
   Um endereço tem limite de tamanho (2 MB no Chrome), por isso uma cópia grande vai em partes, uma viagem cada. */
const tamanhoParte=18e5;
async function comprimir(texto){
  const b=new Uint8Array(await new Response(new Blob([texto]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
  let t='';for(let i=0;i<b.length;i+=32768)t+=String.fromCharCode(...b.subarray(i,i+32768));
  return btoa(t).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
async function enviarAoPC(i=0){
  const pc=lerPC(),msg=$('msgCopia');
  try{
    const texto=pc&&await copiaTexto();
    if(!texto){msg.className='resultado mau';return msg.textContent='Ainda não há dados para enviar.'}
    msg.className='resultado';msg.textContent='A preparar o envio…';
    const d=await comprimir(texto),n=Math.ceil(d.length/tamanhoParte);
    location.href=`http://${pc}/receber#${i}.${n}.${d.slice(i*tamanhoParte,(i+1)*tamanhoParte)}`;
  }catch(e){msg.className='resultado mau';msg.textContent=dizer(e,'Não consegui preparar o envio.')}
}
$('paraPC').onclick=()=>enviarAoPC();
// De volta do PC: falta outra parte, ou já chegou tudo
async function enviado(){
  const[i,n]=voltaEnvio.split('.').map(Number),msg=$('msgCopia');
  if(i+1<n)return enviarAoPC(i+1);
  msg.className='resultado ok';msg.textContent='Enviado. No PC, na página do FM HUB Sync, carrega em "Abrir no FM HUB".';
  msg.scrollIntoView({block:'nearest'});
}
// No PC: a página do Sync abriu a app e passa-lhe o que o telemóvel enviou. Só se aceita dela.
const paginaSync='http://127.0.0.1:47124';
function esperarTelemovel(){
  if(!window.opener)return;
  const ouvir=async e=>{
    if(e.origin!==paginaSync||e.source!==window.opener||typeof e.data?.telemovel!=='string')return;
    removeEventListener('message',ouvir);
    let f;try{f=await descomprimir(e.data.telemovel)}
    catch{$('msgCopia').className='resultado mau';return $('msgCopia').textContent='Os dados do telemóvel não chegaram inteiros. Nada foi alterado.'}
    await importarCopia(f);
  };
  addEventListener('message',ouvir);
  window.opener.postMessage('fmhub:pronto',paginaSync);
}
mostrarPC();

(async()=>{
  try{
    const espera=setTimeout(()=>$('estado').textContent==='A verificar…'&&aviso(
      `A base de dados não responde (${location.protocol}). Fecha todos os separadores e o navegador e volta a abrir.`),5000);
    await acharCarreiras();
    db=await abrir().finally(()=>clearTimeout(espera));
    $('estado').className='';
    db.onversionchange=()=>db.close();
    navigator.storage?.persist?.().catch(()=>{});
    await mostrar();
    try{const r=JSON.parse(sessionStorage.getItem('fmhub.recado'));sessionStorage.removeItem('fmhub.recado');if(r){$(r.onde).className=r.classe;$(r.onde).textContent=r.texto;$(r.onde).scrollIntoView({block:'nearest'})}}catch{}
    if(chegou)await receber();
    if(voltaEnvio)await enviado();
    if(doTelemovel)esperarTelemovel();
  }catch(e){
    $('estado').className='mau';
    $('estado').textContent=e?.name==='VersionError'?'Estes dados foram guardados por uma versão mais recente da app. Abre o index.html mais novo.'
      :`Não consigo guardar dados neste modo (${location.protocol}): ${e?.message||e}`;
  }
})();

/* ---------- Painéis que se recolhem ---------- */
// Todos começam abertos. O que se recolhe fica lembrado neste aparelho, por ecrã e título, e não entra na cópia.
const paineisFechados=new Set();try{for(const k of JSON.parse(localStorage.getItem('fmhub.paineis'))||[])paineisFechados.add(k)}catch{}
const tituloPainel=s=>{const c=s.firstElementChild;return c?.tagName==='H2'?c:c?.classList.contains('entre')?c.querySelector('h2'):null};
// Sem números nem "jogadores": "Poucos minutos (15)" e "Poucos minutos (14)" são o mesmo painel
const chavePainel=s=>{const h=tituloPainel(s);return(s.closest('[id^=v]')?.id||'')+' '+(h.painel||(h.firstElementChild||h).textContent.replace(/\(?\d[\d\/]*\)?/g,'').trim())};
function mudarPainel(s,fechar){
  const b=s.querySelector(':scope>.seta-painel');if(!b)return;
  const k=chavePainel(s);paineisFechados[fechar?'add':'delete'](k);
  try{localStorage.setItem('fmhub.paineis',JSON.stringify([...paineisFechados]))}catch{}
  pintarPainel(s,b,fechar);
  const calor=!fechar&&s.querySelector('.calor');if(calor)calor.scrollLeft=calor.scrollWidth;
}
function pintarPainel(s,b,fechado){
  s.classList.toggle('recolhido',fechado);b.setAttribute('aria-expanded',!fechado);
}
// Os ecrãs refazem-se muitas vezes: a seta junta-se a cada painel novo, antes de se ver.
// Ficam de fora o cabeçalho, os filtros, os avisos e os formulários, que têm de estar sempre à vista.
function porSetas(){
  for(const s of document.querySelectorAll('section:not(.cabeca,.chegada,.filtros-est,.sem-dados,.estatuto-g,#registo)')){
    if(s.querySelector(':scope>.seta-painel'))continue;
    const h=tituloPainel(s);
    if(!h||s.children.length<2||s.querySelector(':scope>form')||s.closest('.carrossel,.fixo-p,.folha-perfil,.palco-e')){s.classList.remove('recolhe','recolhido');continue}
    const c=s.firstElementChild,b=el('button',{type:'button',className:'seta-painel',ariaLabel:'Mostrar '+(h.firstElementChild||h).textContent});
    b.onclick=()=>mudarPainel(s,!s.classList.contains('recolhido'));
    c.onclick=e=>{if(e.target.closest('button,a,select,input'))return;e.preventDefault();b.click()}; // o título das Notas é uma etiqueta do campo
    s.classList.add('recolhe');c.after(b);pintarPainel(s,b,paineisFechados.has(chavePainel(s)));
  }
}
new MutationObserver(porSetas).observe(document.body,{childList:true,subtree:true});porSetas();

/* ---------- Este aparelho: sem internet, protecção e espaço ---------- */
async function mostrarAparelho(){
  const guardada=await self.caches?.match('./',{ignoreSearch:true}).catch(()=>null),pronta=!!guardada&&!!navigator.serviceWorker?.controller;
  const fixo=await navigator.storage?.persisted?.().catch(()=>false),uso=(await navigator.storage?.estimate?.().catch(()=>null))?.usage;
  $('aparelho').hidden=false;
  $('aparelho').replaceChildren(...[el('h2',{textContent:'Este aparelho'}),el('ul',{},...[linha('Abrir sem internet',pronta?'Pronta':'Ainda não'),linha('Dados protegidos',fixo?'Sim':'Não garantido'),uso>0&&linha('Espaço usado',uso<1048576?'menos de 1 MB':milhar(Math.round(uso/1048576))+' MB')].filter(Boolean)),
    !pronta&&el('small',{textContent:'Abre a app uma vez com internet e volta a este ecrã.'}),
    !fixo&&el('small',{textContent:'Se faltar espaço, o navegador pode apagar os dados. Instala a app no ecrã inicial e guarda cópias.'})].filter(Boolean));
}

/* ---------- App instalada: abre sem internet e avisa quando há versão nova ---------- */
// As novidades vêm escritas no sw.js da versão nova: pergunta-se a ele. Sem resposta, atualiza-se na mesma
const novidadesDe=worker=>new Promise(ok=>{
  if(!worker)return ok(null);
  const canal=new MessageChannel(),espera=setTimeout(()=>ok(null),2000);
  canal.port1.onmessage=e=>{clearTimeout(espera);ok(e.data)};
  worker.postMessage('novidades',[canal.port2]);
});
const listaNovidades=n=>el('div',{className:'novidades'},...[['adicionado','Adicionado'],['alterado','Alterado'],['removido','Removido'],['corrigido','Corrigido']]
  .filter(([k])=>n?.[k]?.length).map(([k,titulo])=>el('div',{},el('h3',{textContent:titulo}),el('ul',{},...n[k].map(x=>el('li',{textContent:x}))))));
if('serviceWorker'in navigator&&/^https?:$/.test(location.protocol)){
  const sw=navigator.serviceWorker;let tinha=!!sw.controller; // na primeira visita não há nada para actualizar
  let aPerguntar=false,registo;
  // Mostra a versão e o que muda. Uma versão obrigatória (todas, salvo "obrigatoria:false" no sw.js) aparece sozinha e não se cancela
  const atualizar=async sozinha=>{
    if(aPerguntar)return;aPerguntar=true;
    const b=$('versaoNova').lastChild,r=registo,n=await novidadesDe(r?.waiting||sw.controller),obrigatoria=n?.obrigatoria!==false;
    if(sozinha&&!obrigatoria){aPerguntar=false;return}
    b.disabled=true;
    if(!await perguntar(n?.versao?`Vai ser transferida a versão ${n.versao}.`:'Vai ser transferida a versão nova da app.','Atualizar agora',listaNovidades(n),obrigatoria)){b.disabled=aPerguntar=false;return}
    b.textContent='A atualizar…';
    // recarrega sempre, mesmo que outra janela já tenha activado a versão nova
    if(!r?.waiting)return location.reload();
    sw.addEventListener('controllerchange',()=>location.reload());
    r.waiting.postMessage('actualizar');setTimeout(()=>location.reload(),3000);
  };
  const oferecer=r=>{
    if(!tinha)return;
    registo=r;$('versaoNova').hidden=false;pintarPonto();
    $('versaoNova').lastChild.onclick=()=>atualizar();
    atualizar(true);
  };
  // um sítio sempre à mão, no menu lateral, para atualizar sem esperar pelo aviso
  const procurar=$('procurarVersao');procurar.hidden=false;
  procurar.onclick=async()=>{
    const msg=$('msgVersao');procurar.disabled=true;msg.textContent='A procurar…';
    try{
      const r=await sw.getRegistration();await r.update();
      const w=r.installing||r.waiting;
      if(w&&w.state!=='installed')await new Promise(ok=>{const ver=()=>['installed','activated','redundant'].includes(w.state)&&ok();w.addEventListener('statechange',ver);ver()});
      if(r.waiting)oferecer(r);
      // a versão nova pode demorar um instante a tomar conta da página
      for(let i=0;i<10&&w&&$('versaoNova').hidden;i++)await new Promise(ok=>setTimeout(ok,200));
      if($('versaoNova').hidden)msg.textContent='Já tens a versão mais recente.';else{msg.textContent='';atualizar()}
    }catch{msg.textContent='Não consegui procurar. Vê se tens internet.'}
    procurar.disabled=false;
  };
  sw.addEventListener('controllerchange',()=>{if(tinha)oferecer();tinha=true;mostrarAparelho()});
  sw.register('sw.js',{updateViaCache:'none'}).then(r=>{
    if(r.waiting)oferecer(r);
    document.addEventListener('visibilitychange',()=>document.visibilityState==='visible'&&r.update().catch(()=>{}));
  }).catch(()=>{});
}
