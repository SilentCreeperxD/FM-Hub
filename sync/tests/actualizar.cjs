// O botão "Atualizar" da página do PC: troca o programa verdadeiro por uma versão mais recente, com um site imitado. Correr: node sync/tests/actualizar.cjs
const {chromium}=require('playwright'),{execFileSync,spawn}=require('child_process'),crypto=require('crypto'),fs=require('fs'),os=require('os'),path=require('path'),assert=require('assert');
const sync=path.join(__dirname,'..'),SITE='https://silentcreeperxd.github.io/FM-Hub/',nova=n=>fs.mkdtempSync(path.join(os.tmpdir(),'fmhub-'+n+'-'));
const cargo=(pasta,alvo,...a)=>execFileSync('cargo',[a[0],'-q','--manifest-path',path.join(pasta,'Cargo.toml'),...a.slice(1)],{stdio:['ignore','pipe','inherit'],env:{...process.env,LC_ALL:'pt_PT.UTF-8',CARGO_TARGET_DIR:alvo,CARGO_PROFILE_DEV_STRIP:'true'}});
const espera=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const casa=nova('casa'),pasta=nova('pc'),dados=nova('dados'),copia=nova('fonte'),nome='fmhub-sync'+(process.platform==='win32'?'.exe':''),exe=path.join(pasta,nome);
  const env={...process.env,LC_ALL:'pt_PT.UTF-8',HOME:casa,USERPROFILE:casa,LOCALAPPDATA:dados,FMHUB_IP:'192.168.1.9',FMHUB_SEM_NAVEGADOR:'1'};
  let processo,janela='',b;const certo=t=>console.log('  certo: '+t);
  const ate=async(f,oque)=>{for(const fim=Date.now()+30000;Date.now()<fim;await espera(100))if(await f())return;throw Error('à espera de: '+oque+'\n'+janela.slice(-800))};
  try{
    // a mesma fonte com um número maior faz de versão nova
    for(const f of['Cargo.toml','Cargo.lock','LICENCA-fmsave.txt','LICENCAS-bibliotecas.txt','src','vendor','examples','tests/comum'])fs.cpSync(path.join(sync,f),path.join(copia,f),{recursive:true});
    const alvo=path.join(sync,'target');cargo(sync,alvo,'build');cargo(sync,alvo,'run','--example','save_inventado','--',casa);fs.copyFileSync(path.join(alvo,'debug',nome),exe);fs.chmodSync(exe,0o755);
    fs.writeFileSync(path.join(copia,'Cargo.toml'),fs.readFileSync(path.join(copia,'Cargo.toml'),'utf8').replace(/(name = "fmhub-sync"\nversion = ")[^"]+/,(_,a)=>a+'99.0.0'));
    fs.writeFileSync(path.join(copia,'Cargo.lock'),fs.readFileSync(path.join(sync,'Cargo.lock'),'utf8').replace(/(name = "fmhub-sync"\nversion = ")[^"]+/,(_,a)=>a+'99.0.0'));
    cargo(copia,path.join(alvo,'ensaio'),'build');const novo=fs.readFileSync(path.join(alvo,'ensaio','debug',nome)),velho=fs.readFileSync(exe),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
    fs.copyFileSync(path.join(casa,'Carreira.fm'),path.join(pasta,'Carreira.fm'));
    processo=spawn(exe,[],{env,detached:true});for(const s of['stdout','stderr'])processo[s].on('data',x=>janela+=x);await ate(()=>/Fico à espera/.test(janela),'o programa abrir');
    const url=janela.match(/http:\/\/127\.0\.0\.1:\d+\/pc\/[a-z0-9]{16}/)[0];
    b=await chromium.launch();const c=await b.newContext({locale:'pt-PT'}),p=await c.newPage();let versao={sync:'0.0.1',sync_sha256:sha(novo)},ficheiro=novo;
    await c.route(SITE+'**',r=>{const n=new URL(r.request().url()).pathname.replace('/FM-Hub/',''),h={'access-control-allow-origin':'*'};
      n==='versao.json'?r.fulfill({headers:h,contentType:'application/json',body:JSON.stringify(versao)}):n==='fmhub-sync.exe'&&ficheiro?r.fulfill({headers:h,contentType:'application/octet-stream',body:ficheiro}):r.fulfill({headers:h,status:404})});
    const pronto=()=>p.waitForFunction(()=>/^Pronto/.test(document.getElementById('estado').textContent)),aviso=p.locator('#novidade'),botao=p.locator('#atualizar'),diz=t=>p.waitForFunction(t=>document.getElementById('aAtualizar').textContent.includes(t),t).catch(async()=>{throw Error('esperava "'+t+'", diz "'+await p.textContent('#aAtualizar')+'"')});
    await p.goto(url);await pronto();await p.evaluate(()=>procurar());assert.equal(await aviso.isVisible(),false);
    versao={sync:'99.0.0'};await p.evaluate(()=>procurar());assert.equal(await aviso.isVisible(),false);certo('sem versão mais recente, ou sem impressão digital, não há botão');
    versao={sync:'99.0.0',sync_sha256:sha(novo)};await p.evaluate(()=>procurar());await aviso.waitFor();
    const intacto=()=>{assert.ok(fs.readFileSync(exe).equals(velho));assert.ok(!fs.readdirSync(pasta).some(f=>/-(nova|anterior)/.test(f)))};
    ficheiro=null;await botao.click();await diz('Não consegui descarregar');intacto();
    ficheiro=novo.subarray(0,novo.length-1);await botao.click();await diz('não chegou inteiro');intacto();
    ficheiro=velho;versao={sync:'99.0.0',sync_sha256:sha(velho)};await p.evaluate(()=>procurar());await botao.click();await diz('não é mais recente');intacto();certo('sem rede, estragado ou antigo: fica o que estava');
    // outra página que saiba o endereço não consegue trocar o programa
    const q=await c.newPage();await q.goto(SITE+'versao.json');await q.evaluate(([u,s])=>fetch(u+'/actualizar/'+s,{method:'POST',mode:'no-cors',body:'x'}).catch(()=>{}),[url,sha(novo)]);intacto();certo('outra página não manda nada');
    ficheiro=novo;versao={sync:'99.0.0',sync_sha256:sha(novo)};await p.evaluate(()=>procurar());const fim=new Promise(r=>processo.once('exit',r));await botao.click();
    await p.waitForFunction(()=>document.getElementById('versao').textContent==='Versão 99.0.0',null,{timeout:40000});await pronto();await fim;
    assert.ok(fs.readFileSync(exe).equals(novo));assert.ok(fs.readFileSync(path.join(pasta,nome.replace('sync','sync-anterior'))).equals(velho));assert.equal(await aviso.isVisible(),false);assert.equal(p.url(),url,'a chave ficou a mesma');certo('troca, volta a abrir e a página liga-se sozinha');
    console.log('Certo: atualização do Sync.');
  }finally{await b?.close();try{process.kill(-processo.pid)}catch{}for(const d of[casa,pasta,dados,copia])fs.rmSync(d,{recursive:true,force:true})}
})().catch(e=>{console.error('FALHA',e.message);process.exitCode=1});
