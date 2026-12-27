// O caminho todo entre o PC e o telemóvel, com o programa e a app verdadeiros e um save inventado. Correr: node sync/tests/ligacao.cjs
// O navegador faz de telemóvel: fechá-lo e abri-lo com o mesmo perfil é reiniciar o aparelho. A rede de casa é imitada.
const {chromium}=require('playwright'),{execFileSync,spawn}=require('child_process'),http=require('http'),fs=require('fs'),os=require('os'),path=require('path'),assert=require('assert');
const sync=path.join(__dirname,'..'),raiz=path.join(sync,'..'),APP='https://silentcreeperxd.github.io/FM-Hub/',PORTA=47124,tipos={html:'text/html',js:'text/javascript',webmanifest:'application/manifest+json',png:'image/png'};
const nova=n=>fs.mkdtempSync(path.join(os.tmpdir(),'fmhub-'+n+'-')),png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const cargo=(...a)=>execFileSync('cargo',[a[0],'-q','--manifest-path',path.join(sync,'Cargo.toml'),...a.slice(1)],{stdio:['ignore','pipe','inherit']});
const pc={ip:null,processo:null,janela:''};
async function ate(f,oque,s=40){for(const fim=Date.now()+s*1000;Date.now()<fim;await new Promise(r=>setTimeout(r,100)))if(await f())return;throw Error('à espera de: '+oque+'\n'+pc.janela.slice(-600))}

(async()=>{
  const casa=nova('casa'),pasta=nova('pc'),perfil=nova('telemovel');
  cargo('run','--example','save_inventado','--',casa);cargo('build');
  const exe='fmhub-sync'+(process.platform==='win32'?'.exe':'');fs.copyFileSync(path.join(sync,'target','debug',exe),path.join(pasta,exe));fs.chmodSync(path.join(pasta,exe),0o755);
  const ligarPC=async ip=>{pc.ip=ip;pc.janela='';pc.processo=spawn(path.join(pasta,exe),[],{env:{...process.env,HOME:casa,USERPROFILE:casa,FMHUB_IP:ip}});for(const s of['stdout','stderr'])pc.processo[s].on('data',b=>pc.janela+=b);await ate(()=>/Fico à espera/.test(pc.janela),'o programa abrir')};
  const desligarPC=()=>new Promise(r=>{if(!pc.processo)return r();pc.processo.once('exit',r);pc.processo.kill();pc.processo=null});
  const endereco=()=>pc.janela.match(/http:\/\/[\d.]+:\d+\/[a-z0-9]{16}/)?.[0];
  let c,p;const erros=[];
  const ligarTelemovel=async()=>{
    c=await chromium.launchPersistentContext(perfil,{serviceWorkers:'block'});p=await c.newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>erros.push(e.message));
    await c.route(APP+'**',r=>{const n=new URL(r.request().url()).pathname.replace('/FM-Hub/','')||'index.html';try{r.fulfill({contentType:tipos[n.split('.').pop()],body:fs.readFileSync(path.join(raiz,n))})}catch{r.fulfill({status:404})}});
    // só há resposta no endereço que o PC tem agora
    await c.route(/^http:\/\/192\.168\./,r=>{const u=new URL(r.request().url());if(u.hostname!==pc.ip)return r.abort('addressunreachable');
      http.get({host:'127.0.0.1',port:PORTA,path:u.pathname},x=>{let t='';x.setEncoding('utf8').on('data',b=>t+=b).on('end',()=>r.fulfill({status:x.statusCode,contentType:'text/html; charset=utf-8',body:t.replace('#receber=127.0.0.1:','#receber='+pc.ip+':')}))}).on('error',()=>r.abort('connectionrefused'))});
  };
  const desligarTelemovel=()=>c.close(),abrirApp=async()=>{await p.goto('about:blank');await p.goto(APP+'#dados');await p.waitForFunction(()=>document.getElementById('estado').textContent!=='A verificar…')};
  const confirmar=async()=>{await p.waitForSelector('.pergunta');
    if(/Onde fica/.test(await p.innerText('.pergunta'))){await p.click('.pergunta button:not(.sec)');await p.waitForFunction(()=>/Junta-se/.test(document.querySelector('.pergunta')?.innerText))}
    await p.click('.pergunta button:not(.sec)');await p.waitForFunction(()=>/reposta/.test(document.getElementById('msgCopia').textContent))};
  const botao=()=>p.getByRole('button',{name:'Ir buscar ao PC'}),guardado=()=>p.evaluate(()=>localStorage.getItem('fmhub.pc'));
  const meus=()=>p.evaluate(async()=>[await todos('fotos'),(await todos('notas')).filter(x=>x.texto),(await todos('historia')).filter(x=>x.id==='meu')]);
  const etapa=t=>console.log('  certo: '+t);
  try{
    // 1. o save não se lê: o telemóvel fica a saber e tem por onde voltar
    const save=path.join(pasta,'Carreira.fm');fs.writeFileSync(save,'isto não é um save');
    await ligarPC('192.168.1.9');await ligarTelemovel();await p.goto(endereco());assert.match(await p.innerText('body'),/O save não foi lido[^]*Voltar ao FM HUB/);assert.equal(await p.locator('a').getAttribute('href'),APP+'#dados');
    etapa('save estragado explicado no telemóvel');
    // 2. gravação nova com o programa aberto, e emparelhar
    fs.copyFileSync(path.join(casa,'Carreira.fm'),save);await ate(()=>/Pronto\./.test(pc.janela),'ler o save novo');
    await p.goto(endereco());await confirmar();const url=endereco(),n=await p.evaluate(()=>jogadores.size);assert.ok(n>0);assert.equal('http://'+await guardado(),url);
    etapa(`save novo detectado e telemóvel emparelhado, ${n} jogadores`);
    // o que é do utilizador
    await p.evaluate(async png=>{const id=[...jogadores.keys()][0];await gravar([],[{id,dados:png,quando:1}],[{id,texto:'nota minha',quando:1}],[{id:'meu',tipo:'epoca',epoca:'2020/21',nome:'Minha liga',lugar:1,quando:1}])},png);const antes=await meus();assert.deepEqual(antes.map(x=>x.length),[1,1,1]);
    // 3. reiniciar os dois
    await desligarPC();await desligarTelemovel();await ligarPC('192.168.1.9');await ligarTelemovel();await abrirApp();assert.equal(endereco(),url,'a chave mudou');
    assert.equal(await p.evaluate(()=>jogadores.size),n);await botao().click();await confirmar();assert.deepEqual(await meus(),antes);
    etapa('depois de reiniciar os dois, basta o botão; fotografia, nota e histórico iguais');
    // 4. PC desligado: a app continua a abrir com tudo
    await desligarPC();await botao().click().catch(()=>{});await ate(()=>!p.url().startsWith(APP),'a página de erro do navegador',10);await abrirApp();assert.equal(await p.evaluate(()=>jogadores.size),n);assert.deepEqual(await meus(),antes);assert.equal('http://'+await guardado(),url);
    etapa('PC desligado não estraga nada');
    // 5. o PC volta com outro endereço: o antigo falha, o código novo resolve e o botão passa a usá-lo
    await ligarPC('192.168.1.20');await botao().click().catch(()=>{});await ate(()=>!p.url().startsWith(APP),'o endereço antigo falhar',10);
    await p.goto(endereco());await confirmar();assert.equal('http://'+await guardado(),url.replace('192.168.1.9','192.168.1.20'));await abrirApp();await botao().click();await confirmar();assert.deepEqual(await meus(),antes);assert.equal(await p.evaluate(()=>jogadores.size),n);
    etapa('endereço novo: ler o código uma vez chega');
    assert.deepEqual(erros,[]);console.log('Certo: ligação entre o PC e o telemóvel.');
  }finally{await desligarPC();await c?.close();for(const d of[casa,pasta,perfil])fs.rmSync(d,{recursive:true,force:true})}
})().catch(e=>{console.error('FALHA',e.message);process.exitCode=1});
