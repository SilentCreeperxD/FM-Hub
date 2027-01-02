/* ---------- Receber do PC ----------
   O FM HUB Sync responde na rede de casa em http://<PC>:47124/<chave>. Há dois caminhos:
   - Direto: onde o navegador o permite (Chrome, Edge, Samsung Internet) e a pessoa autoriza, a app pede os dados sem sair do ecrã,
     e depois só as imagens que não tem. A política de segurança só deixa falar com a porta do Sync.
   - Pelo endereço, para os outros e na primeira vez: a app vai até lá e a resposta volta com os dados comprimidos a seguir ao #,
     que o navegador nunca envia ao site. Há um limite de 2 MB, por isso as imagens vão pequenas e só as que couberem. Passam pelas mesmas verificações e pelo mesmo resumo de uma cópia. O endereço só se guarda depois de confirmar. */
const enderecoPC=t=>/^(127\.0\.0\.1|(10\.\d+|192\.168|172\.(1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}):\d{2,5}\/[a-z0-9]{16}$/.test(t||'')?t:null;
const lerPC=()=>{try{return enderecoPC(localStorage.getItem('fmhub.pc'))}catch{return null}};
const guardarPC=v=>{try{v?localStorage.setItem('fmhub.pc',v):localStorage.removeItem('fmhub.pc')}catch{}mostrarPC()};
const chegou=location.hash.startsWith('#receber=')?location.hash.slice(9):'';
if(chegou)history.replaceState(null,'','#dados');
const voltaEnvio=location.hash.startsWith('#enviado=')?location.hash.slice(9):'',doTelemovel=location.hash==='#telemovel';
if(voltaEnvio||doTelemovel)history.replaceState(null,'','#copias');
function mostrarPC(){
  const pc=lerPC();
  $('paraPC').hidden=!pc;
  const duvida=(nome,id)=>{const b=el('button',{type:'button',className:'duvida',textContent:'?',ariaLabel:'Ajuda: '+nome});b.setAttribute('aria-controls',id);b.setAttribute('aria-expanded','false');return b};
  const ler=classe=>navigator.mediaDevices?.getUserMedia&&el('button',{type:'button',className:'so-toque ler-codigo'+classe,textContent:'Ler o código QR do PC',onclick:lerCodigoPC});
  $('doPC').replaceChildren(...(pc?[
    el('button',{type:'button',textContent:'Ir buscar ao PC',id:'buscarPC',onclick:()=>buscarAoPC(pc)}),
    el('div',{className:'def'},el('span',{textContent:'PC ligado'}),duvida('PC ligado','ajPC'),el('button',{type:'button',className:'sec',textContent:'Esquecer',ariaLabel:'Esquecer este PC',onclick:()=>guardarPC(null)})),
    el('p',{className:'nota ajuda',id:'ajPC',hidden:true,textContent:'O FM HUB Sync tem de estar aberto no PC, e os dois no mesmo Wi-Fi. Antes de gravar, mostro o que muda. Se o navegador pedir autorização para a rede local, é para falar com o teu PC. Se não der, lê outra vez o código QR do PC: o endereço pode ter mudado.'}),
    ler(' sec'),
  ]:[Object.assign(vazio('Abre o FM HUB Sync no PC e lê aqui o código QR que ele mostra. Depois da primeira vez, basta um botão.'),{className:'so-toque'}),
    ler(''),
    Object.assign(vazio('Estás no computador: abre o FM HUB Sync e carrega em "Abrir o FM HUB neste PC". Para o telemóvel, aponta-lhe a câmara ao código QR.'),{className:'so-rato'}),
    el('details',{id:'ajudaSync',className:'def-mais'},el('summary',{textContent:'Ainda não tens o FM HUB Sync?'}),passosSync())]).filter(Boolean));
}
async function descomprimir(t){
  const b=Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),partes=[];let n=0;
  const l=new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  for(;;){const{done,value}=await l.read();if(done)return new File(partes,'Dados do PC',{type:'application/json'});
    n+=value.length;if(n>limites_.copia*1048576){l.cancel();throw Error('grande')}partes.push(value)}
}
// A autorização do navegador para a rede de casa: 'granted', 'prompt', 'denied', ou null onde este caminho não existe
async function autorizacaoPC(){
  for(const name of['local-network','local-network-access'])try{return(await navigator.permissions.query({name})).state}catch{}
  return null;
}
async function pedirAoPC(pc,que,corpo,limite){
  // enquanto a pessoa não responder ao pedido do navegador, não há pressa
  const espera=limite||(await autorizacaoPC())==='granted'?10000:90000;
  const r=await fetch(`http://${pc}/${que}`,{targetAddressSpace:'local',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',...corpo&&{method:'POST',body:corpo},signal:AbortSignal.timeout(espera)});
  if(r.status===503)throw claro(await r.text()==='falhou'?'O PC não conseguiu ler o save. Vê o motivo na página do FM HUB Sync.':'O PC ainda está a ler o save. Tenta outra vez daqui a pouco.');
  if(!r.ok)throw Error('resposta '+r.status);
  return r.text();
}
// As imagens do PC que não estão cá, ou que mudaram. As que puseste à mão não se tocam
/* Onde o navegador não deixa falar com o PC daqui, a app tem de sair para a página dele. Se o PC não estiver lá, aparece um erro do navegador:
   avisa-se na primeira vez e, a quem volta sem dados, diz-se o que fazer. */
const saidaPC='fmhub.saidaPC';
async function avisarSaida(){
  try{if(localStorage.getItem(saidaPC))return true}catch{}
  if(!await perguntar('Este navegador precisa de abrir a página do teu PC para trazer os dados. Depois voltas aqui sozinho.\nSe aparecer uma página de erro, o PC não respondeu: volta atrás e vê se o FM HUB Sync está aberto.','Continuar'))return false;
  try{localStorage.setItem(saidaPC,'1')}catch{}
  return true;
}
function irAoPC(pc){try{sessionStorage.setItem(saidaPC,'1')}catch{}location.href='http://'+pc}
function voltouDoPC(){
  try{if(!sessionStorage.getItem(saidaPC))return;sessionStorage.removeItem(saidaPC)}catch{return}
  if(chegou||voltaEnvio)return;
  const msg=$('msgCopia');location.hash='#dados';msg.className='resultado mau';
  msg.textContent='Não chegaram dados do PC. Vê se o FM HUB Sync está aberto e no mesmo Wi-Fi, e tenta outra vez. Se o endereço do PC mudou, lê outra vez o código QR.';
  setTimeout(()=>msg.scrollIntoView({block:'nearest'}),100);
}
addEventListener('pageshow',e=>{if(e.persisted){const b=$('buscarPC');if(b)b.disabled=false;voltouDoPC()}});
const faltamImagens=l=>(Array.isArray(l)?l:[]).filter(([id,v])=>{const f=fotos.get(id);return!f||(f.quando||0)<=1&&f.v!==v}).map(x=>x[0]);
async function buscarAoPC(pc){
  // sem PC ligado (primeira vez, pelo leitor de código) ainda não há botão
  const msg=$('msgCopia'),b=$('buscarPC')||{},peloEndereco=()=>irAoPC(pc),estado=await autorizacaoPC();
  if(!estado||estado==='denied')return await avisarSaida()&&peloEndereco();
  const diz=(t,c='')=>{msg.className='resultado'+c;msg.textContent=t};
  b.disabled=true;diz('A falar com o PC…');msg.scrollIntoView({block:'nearest'});
  let f;
  try{
    const c=JSON.parse(await(await descomprimir(await pedirAoPC(pc,'dados'))).text()),ids=faltamImagens(c.imagens),lote=40;
    c.fotos=[];delete c.imagens;
    for(let i=0;i<ids.length;i+=lote){
      diz(`A trazer imagens: ${i} de ${ids.length}…`);
      c.fotos.push(...JSON.parse(await pedirAoPC(pc,'imagens',JSON.stringify(ids.slice(i,i+lote)))));
    }
    f=new File([JSON.stringify(c)],'Dados do PC',{type:'application/json'});
  }catch(e){
    b.disabled=false;
    if(e?.claro)return diz(e.message,' mau');
    // sem autorização, ou com um Sync antigo, resta o outro caminho. Com ela, o mais certo é o PC não estar lá
    if(await autorizacaoPC()!=='granted')return peloEndereco();
    diz('Não consegui falar com o PC. Vê se o FM HUB Sync está aberto e no mesmo Wi-Fi. Se o endereço do PC mudou, lê outra vez o código QR. ',' mau');
    return msg.append(el('button',{type:'button',className:'sec',textContent:'Abrir a página do PC',onclick:peloEndereco}));
  }
  b.disabled=false;
  await importarCopia(f,c=>chegaramDoPC(pc,c.marca));
}
/* ---------- Há dados novos no PC? ----------
   Ao abrir a app, e de minuto a minuto enquanto o PC responder. Só com a autorização já dada, para nunca a pedir sozinha; se o PC não estiver lá, não se diz nada. */
const marcaPC=v=>{try{if(v===undefined)return localStorage.getItem('fmhub.pcVisto');localStorage.setItem('fmhub.pcVisto',v)}catch{return null}};
function chegaramDoPC(pc,marca){
  guardarPC(pc);if(!marca)return;
  marcaPC(marca);$('dadosNovos').hidden=true;
  // o PC mostra que chegaram. Se não der, os dados já cá estão
  autorizacaoPC().then(a=>a==='granted'&&pedirAoPC(pc,'recebido',marca)).catch(()=>{});
}
let vistoPC=0,pcResponde=false;
async function verNovidadesPC(){
  const pc=lerPC(),faixa=$('dadosNovos');
  if(!pc||document.hidden||!db||emTeste()||Date.now()-vistoPC<20000)return;
  vistoPC=Date.now();pcResponde=false;
  try{
    if(await autorizacaoPC()!=='granted')return;
    const n=JSON.parse(await pedirAoPC(pc,'novo',null,4000));pcResponde=true;
    if(typeof n.marca!=='string'||!/^\d{4}-\d\d-\d\d$/.test(n.data)||pc!==lerPC())return;
    const visto=marcaPC();
    // de antes de haver marcas: se a data já cá está, não é novidade
    if(!visto&&[...historias.values()].some(l=>l.some(r=>r.data===n.data)))return marcaPC(n.marca);
    if(faixa.hidden=visto===n.marca)return;
    faixa.children[0].textContent=`Há dados novos no PC (${dataPt(n.data)}).`;
    faixa.children[1].onclick=()=>{location.hash='#dados';setTimeout(()=>{const b=$('buscarPC');if(b&&!b.disabled)b.click()},80)};
    faixa.children[2].onclick=()=>{marcaPC(n.marca);faixa.hidden=true};
  }catch{}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)verNovidadesPC()});
setInterval(()=>{if(pcResponde)verNovidadesPC()},60000);
/* ---------- Ler o código QR do PC com a câmara, sem sair da app (jsQR, em 00d-jsqr.js) ---------- */
const pcDoCodigo=t=>enderecoPC(/^http:\/\/([^#?]+?)\/?$/.exec((t||'').trim())?.[1]);
async function lerCodigoPC(){
  const video=el('video',{muted:true,playsInline:true,ariaLabel:'Imagem da câmara'}),diz=el('p',{role:'status',textContent:'Aponta a câmara ao código QR que o PC mostra.'});
  const d=el('dialog',{className:'pergunta mostra leitor-qr',ariaLabel:'Ler o código QR do PC'});
  d.append(el('section',{},video,diz),el('div',{className:'accoes'},el('button',{type:'button',className:'sec',textContent:'Fechar',onclick:()=>d.close()})));
  let camara,aberto=true;const desligar=()=>camara?.getTracks().forEach(t=>t.stop());
  d.onclose=()=>{aberto=false;desligar();d.remove()};document.body.append(d);d.showModal();
  try{camara=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}})}
  catch(e){return diz.textContent=e?.name==='NotAllowedError'?'Sem autorização para a câmara. Dá-a nas definições do navegador, ou usa a câmara do telemóvel.':'Não consegui abrir a câmara. Usa a câmara do telemóvel.'}
  // fechada enquanto se esperava pela autorização
  if(!aberto)return desligar();
  video.srcObject=camara;video.play().catch(()=>{});
  const tela=document.createElement('canvas'),c=tela.getContext('2d',{willReadFrequently:true});
  const procurar=()=>{
    if(!aberto)return;
    if(video.videoWidth){
      const k=Math.min(1,800/video.videoWidth),w=tela.width=Math.round(video.videoWidth*k),h=tela.height=Math.round(video.videoHeight*k);
      c.drawImage(video,0,0,w,h);
      const lido=jsQR(c.getImageData(0,0,w,h).data,w,h,{inversionAttempts:'dontInvert'})?.data;
      if(lido){
        const pc=pcDoCodigo(lido);
        if(pc){navigator.vibrate?.(60);desligar();d.close();return buscarAoPC(pc)}
        diz.textContent='Esse código QR não é o do FM HUB Sync.';
      }
    }
    setTimeout(procurar,150);
  };
  procurar();
}
async function receber(){
  const k=chegou.lastIndexOf('.'),pc=enderecoPC(chegou.slice(0,k)),msg=$('msgCopia');let f;
  try{if(!pc)throw Error('endereço');f=await descomprimir(chegou.slice(k+1))}
  catch{msg.className='resultado mau';msg.textContent='Os dados do PC não chegaram inteiros. Nada foi alterado. Tenta outra vez.';return msg.scrollIntoView({block:'nearest'})}
  await importarCopia(f,c=>chegaramDoPC(pc,c.marca));
  // pelo endereço só vieram as imagens que couberam
  if(!lerPC()||!await autorizacaoPC())return;
  let faltam=0;try{faltam=JSON.parse(await f.text()).imagens.filter(([id])=>!fotos.has(id)).length}catch{}
  if(faltam)msg.append(` ${faltam===1?'Falta 1 imagem':`Faltam ${faltam} imagens`}. `,el('button',{type:'button',className:'sec',textContent:'Trazer as imagens que faltam',onclick:()=>buscarAoPC(pc)}));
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
    const espera=setTimeout(()=>{if(textoPt($('estado'))!=='A verificar…')return;
      aviso('Os dados guardados não respondem. Fecha todos os separadores e o navegador e volta a abrir.');
      arranqueFalhou('Os dados não respondem','Fecha todos os separadores e o navegador e volta a abrir. Nada foi apagado.')},5000);
    await acharCarreiras();
    db=await abrir().finally(()=>clearTimeout(espera));
    $('estado').className='';
    db.onversionchange=()=>db.close();
    navigator.storage?.persist?.().catch(()=>{});
    await mostrar();verNovidadesPC();
    try{if(sessionStorage.getItem(chaveChegada)&&jogadores.size){sessionStorage.removeItem(chaveChegada);abrirNoHoje();navegar()}}catch{}
    try{const r=JSON.parse(sessionStorage.getItem('fmhub.recado'));sessionStorage.removeItem('fmhub.recado');if(r){$(r.onde).className=r.classe;$(r.onde).textContent=r.texto;$(r.onde).scrollIntoView({block:'nearest'})}}catch{}
    if(chegou)await receber();
    if(voltaEnvio)await enviado();
    voltouDoPC();
    if(doTelemovel)esperarTelemovel();
  }catch(e){
    $('estado').className='mau';
    const[titulo,texto]=e?.name==='VersionError'?['A app está desatualizada','Estes dados foram guardados por uma versão mais recente da app. Atualiza a app.']
      :db?['Não consegui mostrar os teus dados','Continuam guardados neste aparelho. Guarda uma cópia e tenta outra vez.']
      :['Este navegador não deixa guardar dados','Se estás numa janela privada, abre o FM HUB numa janela normal.'];
    $('estado').textContent=titulo+'. '+texto;location.hash='#inicio';arranqueFalhou(titulo,texto,String(e?.message||e));
  }
})();

/* ---------- Painéis que se recolhem ---------- */
// Todos começam abertos. O que se recolhe fica lembrado neste aparelho, por ecrã e título, e não entra na cópia.
const paineisFechados=new Set();try{for(const k of JSON.parse(localStorage.getItem('fmhub.paineis'))||[])paineisFechados.add(k)}catch{}
const tituloPainel=s=>{const c=s.firstElementChild;return c?.tagName==='H2'?c:c?.classList.contains('entre')?c.querySelector('h2'):null};
// Sem números nem "jogadores": "Poucos minutos (15)" e "Poucos minutos (14)" são o mesmo painel
const chavePainel=s=>{const h=tituloPainel(s);return(s.closest('[id^=v]')?.id||'')+' '+(h.painel||textoPt(h.firstElementChild||h).replace(/\(?\d[\d\/]*\)?/g,'').trim())};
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
    const c=s.firstElementChild,b=el('button',{type:'button',className:'seta-painel',ariaLabel:'Mostrar '+textoPt(h.firstElementChild||h)});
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
  $('aparelho').replaceChildren(...[el('h2',{textContent:'Este aparelho'}),
    jogadores.size>0&&el('div',{className:'def'},el('span',{textContent:'Visita à app'}),el('span',{className:'duas-visitas'},el('button',{type:'button',className:'sec',textContent:'Curta',ariaLabel:'Ver a visita curta à app',onclick:()=>visitar(true)}),el('button',{type:'button',className:'sec',textContent:'Completa',ariaLabel:'Ver a visita completa à app',onclick:()=>visitar()}))),el('ul',{},...[linha('Abrir sem internet',pronta?'Pronta':'Ainda não'),linha('Dados protegidos',fixo?'Sim':'Não garantido'),uso>0&&linha('Espaço usado',uso<1048576?'menos de 1 MB':milhar(Math.round(uso/1048576))+' MB')].filter(Boolean)),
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
