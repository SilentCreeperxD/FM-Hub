// A página do Sync no PC, com o programa verdadeiro e duas carreiras inventadas. Correr: node sync/tests/painel.cjs [pasta para as imagens]
const {chromium}=require('playwright'),{execFileSync,spawn,spawnSync}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path'),assert=require('assert');
const sync=path.join(__dirname,'..'),imagens=process.argv[2],nova=n=>fs.mkdtempSync(path.join(os.tmpdir(),'fmhub-'+n+'-'));
const cargo=(...a)=>execFileSync('cargo',[a[0],'-q','--manifest-path',path.join(sync,'Cargo.toml'),...a.slice(1)],{stdio:['ignore','pipe','inherit']});
(async()=>{
  const casa=nova('casa'),pasta=nova('pc'),dados=nova('dados'),origem=nova('origem'),jogos=path.join(casa,'Documents','Sports Interactive','Football Manager 2024','games');
  const exe=path.join(pasta,'fmhub-sync'+(process.platform==='win32'?'.exe':'')),env={...process.env,LC_ALL:'pt_PT.UTF-8',HOME:casa,USERPROFILE:casa,LOCALAPPDATA:dados,FMHUB_IP:'192.168.1.9',FMHUB_SEM_NAVEGADOR:'1'};
  let processo,janela='',b;
  const ate=async(f,oque)=>{for(const fim=Date.now()+30000;Date.now()<fim;await new Promise(r=>setTimeout(r,100)))if(await f())return;throw Error('à espera de: '+oque+'\n'+janela.slice(-800))};
  const ligar=async()=>{janela='';processo=spawn(exe,[],{env});for(const s of['stdout','stderr'])processo[s].on('data',x=>janela+=x);await ate(()=>/Fico à espera/.test(janela),'o programa abrir')};
  const desligar=()=>new Promise(r=>{if(!processo)return r();processo.once('exit',r);processo.kill();processo=null});
  const url=()=>janela.match(/http:\/\/127\.0\.0\.1:\d+\/pc\/[a-z0-9]{16}/)[0],certo=t=>console.log('  certo: '+t);
  try{
    cargo('run','--example','save_inventado','--',origem);cargo('build');
    fs.copyFileSync(path.join(sync,'target','debug',path.basename(exe)),exe);fs.chmodSync(exe,0o755);fs.mkdirSync(jogos,{recursive:true});
    const por=(de,para,h)=>{fs.copyFileSync(path.join(origem,de),para);fs.utimesSync(para,h,h)},hora=Date.now()/1000;
    por('Outra.fm',path.join(jogos,'Ana - Terra.fm'),hora-7200);por('Carreira.fm',path.join(jogos,'Ana - Nosso.fm'),hora-3600);
    // uma versão antiga deixou a chave na pasta do programa
    fs.writeFileSync(path.join(pasta,'chave-do-telemovel.txt'),'abcdefghijkmnpqr');
    await ligar();assert.ok(url().endsWith('/abcdefghijkmnpqr'));assert.ok(!fs.existsSync(path.join(pasta,'chave-do-telemovel.txt'))&&fs.existsSync(path.join(dados,'FM HUB Sync','chave-do-telemovel.txt')));
    certo('a chave de uma versão antiga passa para a pasta de dados');
    b=await chromium.launch();const p=await b.newPage({locale:'pt-PT',viewport:{width:1100,height:900}}),erros=[];p.on('pageerror',e=>erros.push(e.message));p.on('console',m=>m.type()==='error'&&!/ERR_CONNECTION_REFUSED/.test(m.text())&&erros.push(m.text()));
    const estado=t=>p.waitForFunction(t=>document.getElementById('estado').textContent===t,t),linha=n=>p.locator('#saves li').filter({hasText:n});
    await p.goto(url());await estado('Pronto: Nosso Clube');assert.equal(await linha('Ana - Nosso').locator('.uso').count(),1);assert.equal(await p.locator('#qr svg').count(),1);
    assert.match(await p.innerText('#cobertura'),/Plantel e atributos\s*4 jogadores[^]*Ainda não suportado/);
    assert.equal(await p.textContent('#ip'),'192.168.1.9');assert.equal(await p.getAttribute('#aqui','href'),'http://127.0.0.1:47124/abcdefghijkmnpqr');
    const r=await p.inputValue('#relatorio');assert.match(r,/FM HUB Sync \d/);assert.doesNotMatch(r,/Nosso|Ana|Terra|192\.168|abcdefgh/);
    if(imagens)await p.screenshot({path:path.join(imagens,'painel.png'),fullPage:true});
    certo('estado, código, cobertura e relatório sem nomes');
    const segunda=spawnSync(exe,[],{env,encoding:'utf8',timeout:15000});assert.equal(segunda.status,0);assert.match(segunda.stdout,/já está aberto/);
    certo('abrir duas vezes volta à mesma página');
    await linha('Ana - Terra').getByRole('button').click();await estado('Pronto: Terra Clube');await linha('Ana - Terra').locator('.uso').waitFor();
    const ficheiro=()=>JSON.parse(fs.readFileSync(path.join(pasta,'importar-no-FM-HUB.json'),'utf8')).carreira.id;assert.match(ficheiro(),/^1999000777-/);
    certo('mudar de carreira na página');
    // um save novo da outra carreira fica de fora e a página diz porquê
    por('Carreira.fm',path.join(jogos,'Ana - Nosso.fm'),Date.now()/1000);await p.waitForFunction(()=>/outra carreira/.test(document.getElementById('mensagem').textContent),null,{timeout:30000});assert.match(ficheiro(),/^1999000777-/);
    assert.match(await p.inputValue('#relatorio'),/Motivo: O save «…» é de outra carreira/);assert.doesNotMatch(await p.inputValue('#relatorio'),/Nosso|Ana|Terra/);
    certo('um save novo da outra carreira não se mistura');
    await desligar();await estado('O FM HUB Sync está fechado');await ligar();await estado('Pronto: Terra Clube');certo('a escolha fica depois de reabrir');
    // na pasta do programa, um save tem prioridade até se escolher outro na página
    await desligar();por('Carreira.fm',path.join(pasta,'Carreira.fm'),hora-9000);await ligar();await estado('Pronto: Nosso Clube');
    await linha('Ana - Terra').getByRole('button').click();await estado('Pronto: Terra Clube');await desligar();await ligar();await estado('Pronto: Terra Clube');certo('a escolha na página vale mais do que um save já posto na pasta');
    // um save estragado escolhido na página não estraga o que havia
    fs.writeFileSync(path.join(jogos,'Mau.fm'),'x');fs.utimesSync(path.join(jogos,'Mau.fm'),hora-99999,hora-99999);await linha('Mau').getByRole('button').click();await p.waitForFunction(()=>/não é um save/.test(document.getElementById('mensagem').textContent));
    await estado('Pronto: Terra Clube');assert.match(await p.inputValue('#relatorio'),/Motivo: Este ficheiro não é um save/);assert.match(ficheiro(),/^1999000777-/);certo('um save estragado não estraga nada');
    // com saves de duas edições aparece a escolha, e fica guardada
    assert.equal(await p.locator('#comEdicao').isVisible(),false);
    const antigo=path.join(casa,'Documents','Sports Interactive','Football Manager 2020','games');fs.mkdirSync(antigo,{recursive:true});por('Outra.fm',path.join(antigo,'Ana - Velho.fm'),hora-99000);
    await linha('Ana - Velho').waitFor();await p.selectOption('#edicao','FM20');assert.equal(await linha('Ana - Nosso').count(),0);assert.equal(await linha('Ana - Velho').count(),1);
    await p.reload();await linha('Ana - Velho').waitFor();assert.equal(await p.inputValue('#edicao'),'FM20');assert.equal(await linha('Ana - Nosso').count(),0);
    await p.selectOption('#edicao','');assert.equal(await linha('Ana - Nosso').count(),1);certo('escolher a edição do FM');
    // os saves antigos da mesma carreira preenchem as datas que faltam; os da outra ficam de fora
    await linha('Ana - Nosso').getByRole('button').click();await estado('Pronto: Nosso Clube');por('Antiga.fm',path.join(jogos,'Ana - Antes.fm'),hora-97000);await linha('Ana - Antes').waitFor();
    const datas=()=>{const d=JSON.parse(fs.readFileSync(path.join(pasta,'importar-no-FM-HUB.json'),'utf8'));return[[...new Set(d.registos.map(r=>r.data))].sort(),d.carreira.clube,d.registos.length]},comoVai=t=>p.waitForFunction(t=>document.getElementById('comoVao').textContent.startsWith(t),t,{timeout:30000});
    assert.equal(datas()[0].length,1);await p.click('#lerAntigos');await comoVai('Juntei 1 data antiga.');assert.deepEqual(datas(),[['2030-01-12','2030-02-12'],'Nosso Clube',8]);assert.match(await p.textContent('#comoVao'),/não consegui ler: 1/);
    await p.click('#lerAntigos');await comoVai('Não encontrei mais datas');assert.equal(datas()[2],8);
    if(imagens)await p.screenshot({path:path.join(imagens,'antigos.png'),fullPage:true});
    fs.rmSync(path.join(jogos,'Ana - Antes.fm'));await linha('Ana - Terra').getByRole('button').click();await estado('Pronto: Terra Clube');certo('ler os saves antigos da carreira');
    // saves noutra pasta: a que não tem nenhum não se aceita, e a escolha fica depois de reabrir
    const longe=path.join(origem,'Jogos do Zé'),la=path.join(longe,'Football Manager 27','games');fs.mkdirSync(la,{recursive:true});por('Outra.fm',path.join(la,'Ana - Longe.fm'),hora-98000);
    const procurar=async(t,r)=>{await p.fill('#pasta',t);await p.click('#usarPasta');await p.waitForFunction(r=>document.getElementById('aPasta').textContent.startsWith(r),r)};
    await p.click('#outraPasta summary');await procurar(path.join(longe,'nada'),'Não encontrei');assert.equal(await linha('Ana - Longe').count(),0);
    await procurar('"'+longe+'"','Encontrei 1 save.');await linha('Ana - Longe').waitFor();assert.doesNotMatch(await p.inputValue('#relatorio'),/Jogos|Longe/);
    if(imagens)await p.screenshot({path:path.join(imagens,'pasta.png'),fullPage:true});
    await desligar();await ligar();await p.reload();await linha('Ana - Longe').waitFor();assert.equal(await p.inputValue('#pasta'),longe);
    await p.click('#outraPasta summary');await p.click('#semPasta');await linha('Ana - Longe').waitFor({state:'detached'});certo('procurar saves noutra pasta');
    await p.click('#idioma');await estado('Ready: Terra Clube');assert.match(await p.innerText('#cobertura'),/Squad and attributes\s*4 players[^]*Not supported yet/);assert.match(await p.textContent('#saves'),/Saved on/);
    if(imagens)await p.screenshot({path:path.join(imagens,'painel-en.png'),fullPage:true});
    await p.click('#idioma');await estado('Pronto: Terra Clube');certo('a página em inglês britânico, e de volta');
    const q=await b.newPage({locale:'en-GB'});await q.goto(url());await q.waitForFunction(()=>document.getElementById('estado').textContent==='Ready: Terra Clube');await q.close();certo('sem escolha feita, a página abre na língua do navegador');
    await p.setViewportSize({width:390,height:800});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(erros,[]);console.log('Certo: página do Sync no PC.');
  }finally{await desligar();await b?.close();for(const d of[casa,pasta,dados,origem])fs.rmSync(d,{recursive:true,force:true})}
})().catch(e=>{console.error('FALHA',e.message);process.exitCode=1});
