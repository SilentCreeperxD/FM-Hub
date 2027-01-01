/* ---------- Planeamento: o plantel no campo, época a época ---------- */
const plano_={epoca:0,modo:'titular',aberto:false};
const modosDoPlano=[['titular','Titulares'],['suplente','Suplentes'],['jovem','Jovens'],['experiencia','Experiência']];
const nomesEpoca=['Época atual','Próxima época','Época seguinte'];
const inicioDaEpoca=n=>(anoEpoca()+n)*1e4+701;
const emprestimoDe=j=>{const c=j.campos,fim=valorOrd(c['Fim do empréstimo']||'');return{fim,paraNos:!!c['Emprestado a']&&c['Emprestado a']===clubeBase}};
// porque é que um jogador não conta na época daqui a n; vazio se conta
function foraEm(j,n){
  const e=emprestimoDe(j),fora=equipaDe(j).g==='Loans'&&!e.paraNos;
  if(!n)return fora?'emprestado':'';
  if(e.paraNos&&e.fim&&e.fim<=inicioDaEpoca(n))return'acaba o empréstimo';
  if(!e.paraNos&&ligadoEm(j,n)===false)return'fim de contrato';
  if(fora&&e.fim>inicioDaEpoca(n))return'ainda emprestado';
  return'';
}
const regressaEm=(j,n)=>n>0&&equipaDe(j).g==='Loans'&&!emprestimoDe(j).paraNos;
// quem é de fora e está no plano entra a partir da próxima época
const planeados=()=>{const meus=new Set(plantelAtual().map(j=>simples(separarNome(nomeFM(j)).nome))),ids=new Set(plantelAtual().map(j=>j.id));
  return alvos.map(alvoAgora).filter(x=>['proposta','contratado'].includes(x.estado)&&!ids.has(x.idJogador)&&!meus.has(simples(x.nome)))};
const tacticaDoPlano=()=>{const t=tacticas.find(x=>x.id===oz.tactica)||tacticas[0];return t||{id:'',nome:'4-2-3-1',onze:modelo4231.map(pos=>({pos})),modelo:true}};
const chaveLugar=(t,i)=>i+'|'+t.onze[i].pos;
/* Cada lugar da táctica fica com até três: primeiro a ordem feita pelo utilizador, depois a melhor distribuição
   dos que sobram, camada a camada, para o mesmo jogador não tapar dois buracos */
function planoDaEpoca(n){
  const t=tacticaDoPlano(),gente=plantelAtual().filter(j=>!foraEm(j,n)),porId=new Map(gente.map(j=>[j.id,j])),usados=new Set();
  const ver=(j,v)=>avaliar(j,v)||{j,g:equipaDe(j).g,nivel:null,grau:0,estr:null,min:0,por:['Fora das posições que se conhecem']};
  const lugares_=t.onze.map((v,i)=>{
    const ordem=(defs.planeamento?.[chaveLugar(t,i)]||(!n&&[v.titular,v.suplente].filter(Boolean))||[]);
    const lista=ordem.filter(id=>porId.has(id)&&!usados.has(id)).map(id=>{usados.add(id);return{...ver(porId.get(id),v),tua:true}});
    return{v,i,lista};
  });
  // quem sai não é substituído sozinho: o lugar fica vago, a menos que tenhas escolhido o sucessor
  if(n){const agora=planoDaEpoca(0).lugares;
    for(const l of lugares_){
      const s=agora[l.i].lista[0]?.j,primeiro=defs.planeamento?.[chaveLugar(t,l.i)]?.[0];
      if(!s||l.lista[0]?.j.id===s.id||primeiro&&primeiro!==s.id&&l.lista[0]?.j.id===primeiro)continue;
      if(porId.has(s.id)){if(!usados.has(s.id)){usados.add(s.id);l.lista.unshift(ver(s,l.v))}continue}
      const x=porId.get(planoDe(s.id).sucessor),k=x?l.lista.findIndex(a=>a.j.id===x.id):-1;
      if(x&&(k>=0||!usados.has(x.id))){if(k>=0)l.lista.splice(k,1);usados.add(x.id);l.lista.unshift({...ver(x,l.v),tua:true});l.substitui=s}
      else l.perdido={j:s,motivo:foraEm(s,n)};
    }
  }
  for(let camada_=0;camada_<3;camada_++){
    // o sucessor escolhido no perfil vem logo a seguir ao titular
    if(camada_===1)for(const l of lugares_){const s=!l.perdido&&l.lista.length===1&&porId.get(planoDe(l.lista[0].j.id).sucessor);if(s&&!usados.has(s.id)){usados.add(s.id);l.lista.push(ver(s,l.v))}}
    const vagos=lugares_.filter(l=>l.lista.length+(l.perdido?1:0)<=camada_),r=distribuir(vagos.map(l=>l.v),gente.filter(j=>!usados.has(j.id)),false);
    r.forEach((a,k)=>{if(a){usados.add(a.j.id);vagos[k].lista.push(a)}});
  }
  if(n)for(const x of planeados()){
    // um reforço do plano entra primeiro no lugar que ficou vago
    const l=lugares_.filter(l=>l.v.pos===x.pos).sort((a,b)=>!!b.perdido-!!a.perdido||a.lista.length-b.lista.length)[0];
    if(l?.perdido){l.lista.unshift({alvo:x});l.substitui=l.perdido.j;delete l.perdido}
    else if(l)l.lista.push({alvo:x});
  }
  // como no Onze: os jovens são quem fica fora dos dois primeiros de cada lugar
  const tapados=new Set(lugares_.flatMap(l=>l.lista.slice(0,2).map(a=>a.j?.id)));
  const jovens=distribuir(t.onze,gente.filter(j=>!tapados.has(j.id)&&idadeEm(j,n)&&idadeEm(j,n)<=idadeJovem),true);
  return{t,n,gente,jovens,lugares:lugares_};
}
// quem ocupa o lugar em cada camada; um lugar vago não tem titular
const titularDe=l=>l.perdido?null:l.lista[0],reservaDe=l=>l.lista[l.perdido?0:1];
const idadeNo=(a,n)=>a.alvo?a.alvo.idade&&a.alvo.idade+n:idadeEm(a.j,n)||null;
const nomeNo=a=>a.alvo?a.alvo.nome:curtoNome(a.j);
const fotoNo=a=>retrato(a.alvo?{campos:{Jogador:a.alvo.nome}}:a.j,!a.alvo&&fotos.get(a.j.id));
// o mesmo círculo do campo, com a cor do nível nesta posição
const caraNoLugar=a=>{const f=fotoNo(a);f.style.borderColor=niveis[a.nivel]?.[0]||'var(--a-64748b,#64748b)';return f};
const estrelasNo=a=>{const p=!a.alvo&&prints.get(a.j.id);return p&&estrelas(p.capAtual,estimada(p,'capAtual'))};
// o que há a dizer sobre um jogador numa época
function marcaNo(a,n){
  if(a.alvo)return[a.alvo.estado==='contratado'?'Contratado':'No plano','novo'];
  const j=a.j,e=emprestimoDe(j),f=valorOrd(expiraDe(j));
  if(regressaEm(j,n))return[e.fim?'Regressa':'Regressa?','novo'];
  if(lesionado(j)&&!n)return['Lesionado','mau'];
  if(e.paraNos)return['Emprestado a nós','aviso'];
  if(f&&f<inicioDaEpoca(n+1))return['Último ano','aviso'];
  return null;
}
// a mesma peça do campo do Onze: círculo, nome, posição e estrelas
function pecaDoPlano(p,l){
  const{t,n}=p,[x,y]=sitio(t,l.i),a=plano_.modo==='jovem'?p.jovens[l.i]:plano_.modo==='suplente'?reservaDe(l):titularDe(l),sai=plano_.modo==='titular'&&l.perdido,nome=a?nomeNo(a):sai?'vago':'ninguém';
  const b=el('button',{type:'button',className:'peca mc'+(a?.tua?' tua':'')+(a&&a.nivel==null?' desconhecido':''),ariaLabel:sai?`${nomePapel(l.v)}: lugar vago, perdes ${curtoNome(sai.j)}`:`${nomePapel(l.v)}: ${nome}`,style:`left:${x}%;top:${y}%;--n:${niveis[a?.nivel]?.[0]||'var(--a-64748b,#64748b)'}`},
    sai?el('i',{className:'vazia perdido',textContent:'!'}):miniCarta(a&&(a.j||{campos:{Jogador:a.alvo.nome}})),el('b',{},!n&&a?.j&&lesionado(a.j)&&el('span',{className:'mau',textContent:'✚ '}),nome),
    el('small',{textContent:(l.v.sigla&&(l.v.tarefa?l.v.sigla:papelCurto(l.v.sigla))||chaves[l.v.pos][0])+(l.v.tarefa?'-'+l.v.tarefa:'')+(a?.estr!=null?` ${dec1(a.estr)}★`:'')}));
  b.onclick=()=>abrirLugar(l.i);if(sai)b.classList.add('vaga');return b;
}
function resumoDoPlano(p){
  const{n,lugares:l,gente}=p,idades=l.map(x=>titularDe(x)&&idadeNo(titularDe(x),n)).filter(Boolean),sal=gente.map(salarioDe),comSal=sal.filter(x=>x!==null);
  return[idades.length&&`Onze com ${dec1((idades.reduce((a,b)=>a+b,0)/idades.length).toFixed(1))} anos de média`,
    comSal.length&&`${milhoes(comSal.reduce((a,b)=>a+b,0))} por semana em salários${comSal.length<sal.length?` (${comSal.length} de ${sal.length} jogadores)`:''}`].filter(Boolean).join(' · ');
}
function mudancasDoPlano(p){
  const{n}=p,todos_=plantelAtual(),linha=(j,texto,cl)=>el('li',{},retrato(j,j.id&&fotos.get(j.id)),el('span',{className:'quem'},j.id?ligacao(j):el('strong',{textContent:j.campos.Jogador}),el('small',{className:cl,textContent:texto})));
  const saem=n?todos_.map(j=>[j,foraEm(j,n)]).filter(x=>x[1]&&!foraEm(x[0],0)):[],entram=n?[...todos_.filter(j=>regressaEm(j,n)&&!foraEm(j,n)).map(j=>[j,emprestimoDe(j).fim?'regressa de empréstimo':'emprestado; regresso por confirmar']),
    ...planeados().map(x=>[{campos:{Jogador:x.nome}},x.estado==='contratado'?'contratado':'no plano'])]:[];
  if(!n){const acaba=todos_.filter(j=>{const f=valorOrd(expiraDe(j));return f&&f<inicioDaEpoca(1)&&!emprestimoDe(j).paraNos});
    return el('section',{},el('h2',{textContent:`Acabam contrato esta época (${acaba.length})`}),acaba.length?el('ul',{className:'mov'},...ateN(acaba.map(j=>linha(j,[expiraDe(j)&&'até '+dataCurta(expiraDe(j))||'por decidir'].join(' · '),'aviso')),5)):vazio('Ninguém, com as datas que se conhecem.'),el('a',{className:'botao sec',href:'#contratos',textContent:'Decidir nas Finanças'}))}
  return el('section',{},el('h2',{textContent:`O que muda em ${epocaDoAno(anoEpoca()+n)}`}),
    el('h3',{textContent:`Entram (${entram.length})`}),entram.length?el('ul',{className:'mov'},...ateN(entram.map(([j,t])=>linha(j,t,'novo')),5)):vazio('Ninguém por agora.'),
    el('h3',{textContent:`Saem (${saem.length})`}),saem.length?el('ul',{className:'mov'},...ateN(saem.map(([j,t])=>linha(j,t,'mau')),5)):vazio('Ninguém, com o que se sabe.'),
    vazio('Sai quem fica sem contrato. Os jogadores de fora entram quando os juntas ao plano.'));
}
function experienciaDoPlano(p){
  const{n}=p,titulares=new Set(p.lugares.map(l=>titularDe(l)?.j?.id).filter(Boolean)),todos_=[...p.gente.map(j=>({j})),...n?planeados().map(alvo=>({alvo})):[]];
  const colunas=[['Formação','até 20 anos',0,20],['Emergentes','21 a 24',21,24],['No auge','25 a 30',25,30],['Experientes','31 ou mais',31,99]];
  return el('div',{className:'pl-matriz'},...colunas.map(([t,r,de,ate])=>{
    const l=todos_.filter(a=>{const i=idadeNo(a,n);return i&&i>=de&&i<=ate}).sort((a,b)=>idadeNo(a,n)-idadeNo(b,n));
    return el('div',{},el('h3',{},t,el('b',{textContent:l.length})),el('small',{textContent:r}),...l.map(a=>el(a.alvo?'div':'a',{className:'pl-mini'+(a.alvo?' novo':titulares.has(a.j.id)?' titular':''),...a.alvo?{}:{href:'#j/'+encodeURIComponent(a.j.id)}},
      fotoNo(a),el('span',{},el('b',{textContent:nomeNo(a)}),el('small',{textContent:[a.alvo?chaves[a.alvo.pos][0]:a.j.campos['Posição'],idadeNo(a,n)+' anos'].filter(Boolean).join(' · ')})))));
  }),el('small',{className:'pl-pe',textContent:'A turquesa, os titulares do plano.'}));
}
// a mesma fila no Onze e no Plano: o de agora e o das épocas que vêm
const epocasDoOnze=n=>Object.assign(botoes([['','Agora'],...nomesEpoca.map((x,i)=>[i,epocaDoAno(anoEpoca()+i)])],n,x=>{if(x==='')location.hash='#onze';else{plano_.epoca=x;if(location.hash==='#planeamento')paginaPlaneamento();else location.hash='#planeamento'}},'Época'),{className:'filtros camadas'});
function paginaPlaneamento(){
  const v=$('vPlaneamento');if(!plantelAtual().length)return v.replaceChildren(el('section',{},vazio('Traz primeiro o plantel, em Dados.')));
  const p=planoDaEpoca(plano_.epoca),{t,n}=p,pintar=(k,x)=>{plano_[k]=x;paginaPlaneamento()},linha=(classe,texto)=>el('small',{className:classe,style:'display:block;margin-bottom:8px',textContent:texto});
  const filtros=(l,actual,k,nome)=>Object.assign(botoes(l,actual,x=>pintar(k,x),nome),{className:'filtros camadas'});
  const vazios=p.lugares.filter(l=>!l.lista.length&&!l.perdido).length,curtos=p.lugares.filter(l=>l.lista.length===1&&!l.perdido).length,perdidos=p.lugares.filter(l=>l.perdido),exp=plano_.modo==='experiencia';
  const campo_=exp?experienciaDoPlano(p):el('div',{className:'relvado'},...p.lugares.map(l=>pecaDoPlano(p,l)));
  // o que o campo mostra escolhe-se como as equipas no Plantel: um botão que abre a fila, e fecha depois de escolher
  const afinar=el('button',{type:'button',className:'sec',ariaExpanded:String(plano_.aberto),ariaLabel:'O que mostrar',title:'O que mostrar',onclick:()=>pintar('aberto',!plano_.aberto)},icone('afinar'));
  const modos=plano_.aberto&&el('div',{className:'pl-modos'},Object.assign(botoes(modosDoPlano,plano_.modo,x=>{plano_.aberto=false;pintar('modo',x)},'O que mostrar'),{className:'filtros'}));
  v.replaceChildren(el('section',{},el('h2',{textContent:t.nome}),
    el('div',{className:'pl-escolha'},epocasDoOnze(n),afinar),modos||'',
    linha('',[modosDoPlano.find(m=>m[0]===plano_.modo)[1],resumoDoPlano(p)].filter(Boolean).join(' · ')),
    perdidos.length>0?el('p',{className:'mau aviso-vagas',textContent:`Vais perder ${perdidos.length} ${perdidos.length===1?'titular':'titulares'}: ${perdidos.map(l=>`${curtoNome(l.perdido.j)} (${l.perdido.motivo})`).join(', ')}.`}):'',
    linha(vazios?'mau':curtos?'aviso':'',[vazios&&`${vazios} ${vazios===1?'posição sem ninguém':'posições sem ninguém'}`,curtos&&`${curtos} sem suplente`].filter(Boolean).join(' · ')||(perdidos.length?'':'Todas as posições com suplente.')),
    campo_,
    !exp&&el('small',{className:'legenda pontos',style:'margin-top:8px'},...[3,4,5].map(n=>el('span',{style:'--cor:'+niveis[n][0],textContent:niveis[n][2]})),el('span',{style:'--cor:var(--a-64748b,#64748b)',textContent:'tracejado: nível desconhecido'})),
    !exp&&botaoPartilharOnze(campo_,`${t.nome} · ${epocaDoAno(anoEpoca()+n)} · ${modosDoPlano.find(m=>m[0]===plano_.modo)[1]}`),
    !exp&&el('small',{style:'display:block',textContent:'Toca numa posição para ver as opções e os alvos.'+(t.modelo?' Sem tática do save ou criada no Onze, mostra-se um 4-2-3-1.':'')})),mudancasDoPlano(p));
}
// Alvos para um lugar: primeiro os teus, depois quem vem nas listas do FM e faz a posição
function alvosPara(pos){
  const meus=alvos.map(alvoAgora).filter(x=>x.pos===pos&&x.estado!=='desisti'),vistos=new Set(alvos.map(x=>x.idJogador).filter(Boolean)),ids=new Set(plantelAtual().map(j=>j.id));
  const nota=o=>mediaEssenciais(atributosDe(o),pos),fora=observados.filter(o=>!vistos.has(o.idJogador)&&!ids.has(o.idJogador)&&posicoesDe(o.posicao).has(pos))
    .sort((a,b)=>(nota(b)??-1)-(nota(a)??-1)||b.listas.length-a.listas.length||(valorNum(b.valor)||0)-(valorNum(a.valor)||0));
  return[...meus.map(x=>({x,nome:x.nome,idade:x.idade,motivo:[estadosAlvo.find(e=>e[0]===x.estado)?.[1],x.clube,x.valor!=null&&milhoes(x.valor),x.o?.expira&&'contrato até '+dataCurta(dataPt(x.o.expira))]})),
    ...fora.map(o=>({o,nome:separarNome(o.nome).nome,idade:idadeA(o.nascimento,o.data),motivo:[...o.listas.slice(0,1).map(l=>nomeLista(l[0])),o.clube,valorNum(o.valor)>0&&'base '+valorCurto(o.valor),o.expira&&'contrato até '+dataCurta(dataPt(o.expira)),nota(o)!=null&&'essenciais '+virgula(nota(o))]}))].slice(0,4);
}
function abrirLugar(i){
  document.querySelector('dialog.pl-folha')?.close();
  const n=plano_.epoca,p=planoDaEpoca(n),l=p.lugares[i],v=l.v,d=el('dialog',{className:'pergunta escolha pl-folha'}),erro=el('p',{className:'mau',role:'status'});
  d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d)d.close()};
  // gravar volta a pintar o ecrã e fecha a folha: abre-se outra vez no mesmo lugar
  const depois=async f=>{try{await f();abrirLugar(i)}catch{erro.textContent='Não consegui guardar.'}};
  const meus=l.lista.filter(a=>a.j),subir=k=>depois(()=>{const ids=meus.map(a=>a.j.id);[ids[k-1],ids[k]]=[ids[k],ids[k-1]];return guardarDefs({planeamento:{...defs.planeamento,[chaveLugar(p.t,i)]:ids}})});
  // num lugar que perde o titular, escolher quem entra é escolher o sucessor dele: a ordem de agora não muda
  const vagou=l.perdido?.j||l.substitui;
  const porTitular=j=>depois(()=>vagou?guardarPlano(vagou.id,{sucessor:j.id}):guardarDefs({planeamento:{...defs.planeamento,[chaveLugar(p.t,i)]:[j.id,...meus.map(a=>a.j.id).filter(x=>x!==j.id)].slice(0,3)}}));
  // o sucessor do titular é o mesmo do perfil; escolhê-lo aqui passa-o para segundo
  const escolherSucessor=(j,id)=>depois(async()=>{const k=chaveLugar(p.t,i);if(defs.planeamento?.[k])await guardarDefs({planeamento:{...defs.planeamento,[k]:[j.id,id].filter(Boolean)}});await guardarPlano(j.id,{sucessor:id})});
  const sucessao=j=>{
    const campo=campoSucessor(j,v),sug=!jogadores.has(planoDe(j.id).sucessor)&&sucessoresDe(j,v)[0]?.j;campo.onchange=()=>escolherSucessor(j,campo.value);
    return[el('label',{className:'pl-sucessor'},sug?`Sucessor (sugestão: ${curtoNome(sug)})`:'Sucessor',campo),
      sug?el('button',{type:'button',className:'sec aceitar',textContent:'Aceitar sugestão',ariaLabel:`Aceitar sugestão: ${curtoNome(sug)} depois de ${curtoNome(j)}`,onclick:()=>escolherSucessor(j,sug.id)}):''];
  };
  const opcao=(a,k)=>{
    const marca=marcaNo(a,n),j=a.j;
    const ordemDele=k+(l.perdido?2:1);
    return el('li',{className:'pl-opcao'+(ordemDele===1?' titular':'')},el('span',{className:'pl-ordem',textContent:ordemDele}),caraNoLugar(a),
      el('div',{className:'pl-quem'},j?ligacao(j):el('strong',{textContent:a.alvo.nome}),
        el('small',{textContent:[idadeNo(a,n)&&idadeNo(a,n)+' anos',j&&nomeGrupo(equipaDe(j).g),j&&expiraDe(j)&&'contrato até '+dataCurta(expiraDe(j)),a.alvo?.clube].filter(Boolean).join(' · ')}),
        el('span',{className:'pl-marcas'},estrelasNo(a),marca&&el('span',{className:'pl-marca '+marca[1],textContent:marca[0]}),a.grau===0&&el('span',{className:'pl-marca aviso',textContent:'adaptado'})),...!k&&j&&!n?sucessao(j):[]),
      j&&l.perdido&&el('button',{type:'button',className:'sec',textContent:'Pôr aqui',ariaLabel:'Pôr '+curtoNome(j)+' como primeira escolha',onclick:()=>porTitular(j)}),
      j&&!vagou&&k>0&&k<meus.length&&el('button',{type:'button',className:'sec pl-subir',textContent:'↑',ariaLabel:'Subir '+curtoNome(j),onclick:()=>subir(k)}));
  };
  const naLista=new Set(meus.map(a=>a.j.id)),noutro=new Set(vagou?p.lugares.filter(x=>x!==l).map(x=>titularDe(x)?.j?.id):[]),outros=p.gente.filter(j=>!naLista.has(j.id)&&!noutro.has(j.id)).map(j=>avaliar(j,v)).filter(a=>a?.grau===2).sort((a,b)=>pesoDe(b)-pesoDe(a));
  const alvo=({x,o,nome,idade,motivo})=>{
    const no=x&&['proposta','contratado'].includes(x.estado),b=el('button',{type:'button',className:no?'':'sec',textContent:x?.estado==='contratado'?'Contratado':no?'No plano ✓':'Juntar ao plano',disabled:x?.estado==='contratado',ariaPressed:String(!!no),ariaLabel:(no?'Tirar do plano: ':'Juntar ao plano: ')+nome});
    b.onclick=()=>depois(async()=>{
      const cru=x&&alvos.find(y=>y.id===x.id);
      if(!no&&!plano_.epoca){plano_.epoca=1;paginaPlaneamento()}
      await(x?guardarAlvo({...cru,estado:no?'acompanhar':'proposta',pos:v.pos}):guardarAlvo({id:'alvo-'+o.idJogador,tipo:'alvo',idJogador:o.idJogador,nome,pos:v.pos,idade,clube:o.clube||'',valor:null,salario:null,estado:'proposta',lista:'',nota:'',criado:ultimaData||''}));
    });
    return el('li',{className:'pl-opcao'},fotoNo({alvo:{nome}}),el('div',{className:'pl-quem'},el('strong',{textContent:nome}),el('small',{textContent:[idade&&idade+' anos',...motivo].filter(Boolean).join(' · ')})),b);
  };
  const al=alvosPara(v.pos);
  d.append(el('div',{className:'pl-cabeca'},el('div',{},el('h2',{textContent:`${chaves[v.pos][0]}${v.papel?' · '+nomePapel(v):''}`}),el('small',{textContent:`${nomesEpoca[n]} · ${epocaDoAno(anoEpoca()+n)}`})),
      el('button',{type:'button',className:'sec',textContent:'×',ariaLabel:'Fechar',onclick:()=>d.close()})),erro,
    l.perdido?el('p',{className:'mau',textContent:`Perdes o titular: ${curtoNome(l.perdido.j)} (${l.perdido.motivo}). O lugar fica vago até escolheres quem entra.`}):'',
    l.substitui?el('p',{className:'aviso',textContent:`Entra no lugar de ${curtoNome(l.substitui)}, que sai.`}):'',
    l.lista.length?el('ol',{},...l.lista.map(opcao)):el('p',{className:'mau',textContent:'Ninguém do clube para esta posição nesta época.'}),
    ...outros.length?[el('h3',{textContent:'Também fazem a posição'}),el('ul',{},...outros.slice(0,6).map(a=>el('li',{className:'pl-opcao'},caraNoLugar(a),el('div',{className:'pl-quem'},ligacao(a.j),el('small',{textContent:[idadeNo(a,n)&&idadeNo(a,n)+' anos',nomeGrupo(a.g)].filter(Boolean).join(' · ')})),
      el('button',{type:'button',className:'sec',textContent:'Pôr aqui',ariaLabel:'Pôr '+curtoNome(a.j)+' como primeira escolha',onclick:()=>porTitular(a.j)}))))]:[],
    el('h3',{textContent:'Alvos para esta posição'}),al.length?el('ul',{},...al.map(alvo)):vazio('Ainda não há alvos para esta posição.'),
    el('div',{className:'accoes'},l.substitui&&planoDe(l.substitui.id).sucessor?el('button',{type:'button',className:'sec',textContent:'Deixar vago',onclick:()=>depois(()=>guardarPlano(l.substitui.id,{sucessor:''}))}):'',el('button',{type:'button',className:'sec',textContent:'Procurar mais nos Alvos',onclick:()=>{alvosPos=v.pos;d.close();verAlvos()}}),
      defs.planeamento?.[chaveLugar(p.t,i)]&&el('button',{type:'button',className:'sec',textContent:'Voltar à sugestão',onclick:()=>depois(()=>{const x={...defs.planeamento};delete x[chaveLugar(p.t,i)];return guardarDefs({planeamento:x})})})));
  document.body.append(d);d.showModal();
}
