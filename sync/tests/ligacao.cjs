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
  const ligarPC=async ip=>{pc.ip=ip;pc.janela='';pc.processo=spawn(path.join(pasta,exe),[],{env:{...process.env,LC_ALL:'pt_PT.UTF-8',HOME:casa,USERPROFILE:casa,FMHUB_IP:ip}});for(const s of['stdout','stderr'])pc.processo[s].on('data',b=>pc.janela+=b);await ate(()=>/Fico à espera/.test(pc.janela),'o programa abrir')};
  const desligarPC=()=>new Promise(r=>{if(!pc.processo)return r();pc.processo.once('exit',r);pc.processo.kill();pc.processo=null});
  const endereco=()=>pc.janela.match(/http:\/\/[\d.]+:\d+\/[a-z0-9]{16}/)?.[0];
  let c,p;const erros=[];
  const ligarTelemovel=async()=>{
    c=await chromium.launchPersistentContext(perfil,{locale:'pt-PT',serviceWorkers:'block'});p=await c.newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>erros.push(e.message));
    await c.route(APP+'**',r=>{const n=new URL(r.request().url()).pathname.replace('/FM-Hub/','')||'index.html';try{r.fulfill({contentType:tipos[n.split('.').pop()],body:fs.readFileSync(path.join(raiz,n))})}catch{r.fulfill({status:404})}});
    // só há resposta no endereço que o PC tem agora
    await c.route(/^http:\/\/192\.168\./,r=>{const u=new URL(r.request().url());if(u.hostname!==pc.ip)return r.abort('addressunreachable');
      const q=r.request(),b=q.postData(),o=q.headers().origin;
      const h=http.request({host:'127.0.0.1',port:PORTA,path:u.pathname,method:q.method(),headers:{...o&&{origin:o.replace(pc.ip,'127.0.0.1')},...b!=null&&{'content-length':Buffer.byteLength(b)}}},x=>{let t='';x.setEncoding('utf8').on('data',d=>t+=d).on('end',()=>r.fulfill({status:x.statusCode,headers:{'content-type':x.headers['content-type'],...x.headers['access-control-allow-origin']&&{'access-control-allow-origin':x.headers['access-control-allow-origin']}},body:t.replace('#receber=127.0.0.1:','#receber='+pc.ip+':')}))}).on('error',()=>r.abort('connectionrefused'));h.end(b??undefined)});
  };
  const desligarTelemovel=()=>c.close(),abrirApp=async(onde='#dados')=>{await p.goto('about:blank');await p.goto(APP+onde);await p.waitForFunction(()=>document.getElementById('estado').textContent!=='A verificar…')};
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

    // as caras de uma pasta de imagens do jogo: vêm com o resto, já recortadas
    const[id,imagens]=await p.evaluate(()=>{const t=el('canvas',{width:8,height:8}),c=t.getContext('2d');
      c.fillStyle='#c03030';c.fillRect(0,0,8,8);const cara=t.toDataURL('image/jpeg');
      c.fillStyle='#000';c.fillRect(0,0,8,8);c.fillStyle='#fff';c.fillRect(0,0,4,8);return[[...jogadores.keys()][1],[cara,t.toDataURL('image/png')]]});
    const caras=path.join(casa,'Cfm_caras','clube');fs.mkdirSync(caras,{recursive:true});
    fs.writeFileSync(path.join(caras,'um.jpg'),Buffer.from(imagens[0].split(',')[1],'base64'));
    fs.writeFileSync(path.join(caras,'um_[mask].png'),Buffer.from(imagens[1].split(',')[1],'base64'));
    fs.writeFileSync(path.join(caras,'config.xml'),`<record><list id="maps"><record from="um" to="graphics/pictures/person/${id}/portrait"/></list></record>`);
    await desligarPC();await ligarPC('192.168.1.9');await ate(()=>/Pronto\./.test(pc.janela),'ler com as caras');assert.match(pc.janela,/Fotografias encontradas: 1\./);
    await abrirApp();await botao().click();await confirmar();
    const[tipo,esquerda,direita]=await p.evaluate(async id=>{const f=(await todos('fotos')).find(x=>x.id===id),i=await createImageBitmap(new Blob([Uint8Array.from(atob(f.dados.split(',')[1]),x=>x.charCodeAt(0))])),t=el('canvas',{width:8,height:8}),c=t.getContext('2d');c.drawImage(i,0,0);return[f.dados.slice(0,15),c.getImageData(1,4,1,1).data[3],c.getImageData(6,4,1,1).data[3]]},id);
    assert.equal(tipo,'data:image/webp');assert.ok(esquerda>200&&direita<60,`recorte: ${esquerda} ${direita}`);
    etapa('a cara da pasta do jogo chega ao perfil, sem o fundo');
    await p.evaluate(async()=>{const t=db.transaction('fotos','readwrite');t.objectStore('fotos').clear();await feito(t)});fs.rmSync(path.join(casa,'Cfm_caras'),{recursive:true});
    await desligarPC();await ligarPC('192.168.1.9');await ate(()=>/Pronto\./.test(pc.janela),'ler sem as caras');

    // a ligação direta: com autorização, a app não sai do ecrã e só traz as imagens que não tem
    fs.mkdirSync(caras,{recursive:true});fs.writeFileSync(path.join(caras,'um.jpg'),Buffer.from(imagens[0].split(',')[1],'base64'));
    fs.writeFileSync(path.join(caras,'config.xml'),`<record><list id="maps"><record from="um" to="graphics/pictures/person/${id}/portrait"/><record from="um" to="graphics/pictures/club/64/logo"/><record from="um" to="graphics/pictures/club/66/logo"/></list></record>`);
    await desligarPC();await ligarPC('192.168.1.9');await ate(()=>/Pronto\./.test(pc.janela),'ler com emblemas');assert.match(pc.janela,/Fotografias encontradas: 1\. Emblemas: 2\./);
    await c.grantPermissions(['local-network-access'],{origin:new URL(APP).origin});await abrirApp();assert.equal(await p.evaluate(()=>autorizacaoPC()),'granted');
    const pedidos=[],paginas=[],ver=q=>{const n=new URL(q.url()).pathname.split('/')[2];if(!['novo','recebido'].includes(n))pedidos.push(n)},andou=f=>f===p.mainFrame()&&paginas.push(f.url());p.on('request',q=>q.url().startsWith('http://192')&&ver(q));p.on('framenavigated',andou);
    await botao().click();await confirmar();assert.deepEqual(pedidos,['dados','imagens']);assert.ok(paginas.every(u=>u.startsWith(APP)),'saiu da app');
    assert.deepEqual(await p.evaluate(()=>[...fotos.keys()].sort()),['#e|Outro Clube','#clube',id].sort());
    await p.evaluate(async png=>{await gravar([],[{id:idEmblema,dados:png,quando:Date.now()}]);await mostrar()},png);pedidos.length=0;
    await botao().click();await confirmar();assert.deepEqual(pedidos,['dados'],'nada mudou: não se pedem imagens');assert.equal(await p.evaluate(()=>fotos.get(idEmblema).dados),png,'o emblema posto à mão fica');
    await desligarPC();await botao().click();await p.waitForSelector('#msgCopia button',{timeout:15000});assert.match(await p.innerText('#msgCopia'),/Não consegui falar com o PC/);assert.ok(p.url().startsWith(APP));
    p.off('framenavigated',andou);await c.clearPermissions();
    await p.evaluate(async()=>{const t=db.transaction('fotos','readwrite');t.objectStore('fotos').clear();await feito(t)});fs.rmSync(path.join(casa,'Cfm_caras'),{recursive:true});
    await ligarPC('192.168.1.9');await ate(()=>/Pronto\./.test(pc.janela),'ler outra vez sem as caras');await abrirApp();
    etapa('ligação direta: a app não sai do ecrã, traz caras e emblemas uma só vez e respeita os teus');

    // o caminho ao contrário: o que se fez no telemóvel chega ao PC. A fotografia grande e ao acaso obriga a ir em partes
    await p.evaluate(async()=>{const id=[...jogadores.keys()][0];
      let t='';while(t.length<2_600_000){const b=crypto.getRandomValues(new Uint8Array(30000));t+=btoa(String.fromCharCode(...b))}
      await gravar([],[{id,dados:'data:image/png;base64,'+t,quando:Date.now()}],[{id,texto:'escrita no telemóvel',quando:Date.now()}],[{id:'meu',tipo:'epoca',epoca:'2020/21',nome:'Minha liga',lugar:1,quando:Date.now()}])});
    await p.goto(APP+'#copias');await p.evaluate(()=>{location.reload()});await p.waitForSelector('#paraPC:not([hidden])',{state:'attached'});
    const vezes=[];p.on('framenavigated',f=>{if(f===p.mainFrame())vezes.push(f.url())});
    await p.evaluate(()=>enviarAoPC());await p.waitForFunction(()=>/Enviado\./.test(document.getElementById('msgCopia')?.textContent),null,{timeout:30000});
    assert.equal(vezes.filter(u=>u.includes('/receber#')).length,2,'uma viagem por parte');
    const chave=url.split('/').pop(),pcBrowser=await chromium.launch(),pcContexto=await pcBrowser.newContext({locale:'pt-PT',serviceWorkers:'block'});
    await pcContexto.route(APP+'**',r=>{const n=new URL(r.request().url()).pathname.replace('/FM-Hub/','')||'index.html';try{r.fulfill({contentType:tipos[n.split('.').pop()],body:fs.readFileSync(path.join(raiz,n))})}catch{r.fulfill({status:404})}});
    const pagina=await pcContexto.newPage();pagina.on('pageerror',e=>erros.push(e.message));await pagina.goto(`http://127.0.0.1:${PORTA}/pc/${chave}`);
    await pagina.waitForSelector('#telemovel:not([hidden])');
    const[app]=await Promise.all([pcContexto.waitForEvent('page'),pagina.click('#abrirTelemovel')]);app.on('pageerror',e=>erros.push(e.message));
    await app.waitForSelector('.pergunta',{timeout:30000});
    if(/Onde fica/.test(await app.innerText('.pergunta'))){await app.click('.pergunta button:not(.sec)');await app.waitForFunction(()=>/Junta-se|Repor/.test(document.querySelector('.pergunta')?.innerText))}
    await app.click('.pergunta button:not(.sec)');await app.waitForFunction(()=>/reposta/.test(document.getElementById('msgCopia').textContent));
    assert.deepEqual(await app.evaluate(async()=>[jogadores.size,(await todos('fotos'))[0].dados.length>2_600_000,(await todos('notas'))[0].texto]),[n,true,'escrita no telemóvel']);
    await pcBrowser.close();
    etapa('o que se fez no telemóvel chega ao PC, em duas partes, e a app do PC confirma antes de juntar');
    await p.evaluate(async()=>{const t=db.transaction(['fotos','notas','historia'],'readwrite');for(const l of ['fotos','notas'])t.objectStore(l).clear();t.objectStore('historia').delete('meu');await feito(t)});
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
    // 6. o jogo avançou e gravou-se mais do que uma vez antes de o telemóvel ir buscar: as leituras anteriores vêm também, uma só vez
    await desligarPC();const ficheiro=path.join(pasta,'importar-no-FM-HUB.json'),velho=JSON.parse(fs.readFileSync(ficheiro)),hoje=velho.registos[0].data,velha='2029-01-01';assert.ok(velha<hoje);
    for(const r of[...velho.registos,...velho.prints])r.data=velha;fs.writeFileSync(ficheiro,JSON.stringify(velho));
    await ligarPC('192.168.1.20');await ate(()=>/Pronto\./.test(pc.janela),'ler e juntar a leitura anterior');
    await botao().click();await confirmar();const datas=()=>p.evaluate(()=>[...new Set([...historias.values()].flat().map(r=>r.data))].sort());
    assert.deepEqual(await datas(),[velha,hoje]);assert.equal(await p.evaluate(()=>jogadores.size),n);assert.deepEqual(await meus(),antes);
    await p.evaluate(async d=>{const l=(await todos('registos')).filter(r=>r.data===d),t=db.transaction('registos','readwrite');for(const r of l)t.objectStore('registos').delete([r.id,d]);await feito(t)},velha);
    await p.evaluate(async d=>{await guardarDefs({apagadas:{...defs.apagadas,[d]:Date.now()}});await mostrar()},velha);
    await abrirApp();await botao().click();await confirmar();assert.deepEqual(await datas(),[hoje],'uma importação apagada não volta');
    etapa('leituras por entregar chegam juntas, e uma apagada não volta');
    // 7. com a autorização já dada, a app avisa ao abrir e o PC sabe que os dados chegaram
    await c.grantPermissions(['local-network-access'],{origin:new URL(APP).origin});
    const estadoPC=()=>fetch(`http://127.0.0.1:${PORTA}/pc/${chave}/estado`).then(r=>r.json()),faixa=p.locator('#dadosNovos');
    await p.evaluate(()=>localStorage.setItem('fmhub.pcVisto','antiga'));await abrirApp("#hoje");await faixa.waitFor();assert.match(await faixa.innerText(),/Há dados novos no PC \(\d\d\/\d\d\/\d{4}\)/);
    await p.screenshot({path:path.join(os.tmpdir(),'faixa.png')});
    assert.equal((await estadoPC()).recebeu_pc,null);await faixa.getByRole('button',{name:'Ir buscar'}).click();await confirmar();await faixa.waitFor({state:'hidden'});
    await ate(async()=>(await estadoPC()).recebeu_pc,'o PC saber que chegou');
    await abrirApp("#hoje");await p.waitForFunction(()=>pcResponde);assert.equal(await faixa.isVisible(),false,'já cá estão');
    await p.evaluate(()=>localStorage.setItem('fmhub.pcVisto','antiga'));await abrirApp("#hoje");await faixa.getByRole('button',{name:'Agora não'}).click();await abrirApp("#hoje");await p.waitForFunction(()=>pcResponde);assert.equal(await faixa.isVisible(),false,'dispensado');
    await desligarPC();await p.evaluate(()=>localStorage.setItem('fmhub.pcVisto','antiga'));await abrirApp("#hoje");await p.waitForTimeout(500);assert.equal(await faixa.isVisible(),false,'sem PC não diz nada');
    etapa('aviso de dados novos ao abrir, e o PC sabe que chegaram');
    assert.deepEqual(erros,[]);console.log('Certo: ligação entre o PC e o telemóvel.');
  }finally{await desligarPC();await c?.close();for(const d of[casa,pasta,perfil])fs.rmSync(d,{recursive:true,force:true})}
})().catch(e=>{console.error('FALHA',e.message);process.exitCode=1});
