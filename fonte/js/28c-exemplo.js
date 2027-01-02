/* ---------- Clube de exemplo ----------
   Para quem ainda não tem dados poder ver a app cheia. O clube, os jogadores e os adversários são inventados.
   Fica numa base à parte, marcada como teste e exemplo: não se exporta, não recebe ficheiros e apaga-se ao sair. */
const emExemplo=()=>!!(carreiras.lista[carreiras.aberta]?.exemplo||defs.exemplo);
const chaveChegada='fmhub.chegada';
const clubeExemplo='Vale Sereno';
// [nome, posição, idade, nacionalidade, qualidade (6 a 18), épocas no clube, equipa, último ano do contrato, nota]
const genteExemplo=[
  ['Rui Salgueiral','GR',34,'POR',14,13,'Equipa A',2032,7.12],['Ivo Carrasqueda','GR',23,'POR',12,2,'Equipa A',2034,6.84],
  ['Tomé Valadinho','D (D)',28,'POR',14,6,'Equipa A',2033,7.02],['Davor Hrestik','D (C)',30,'CRO',15,7,'Equipa A',2031,7.21],
  ['Nélio Brancamp','D (C)',25,'POR',14,4,'Equipa A',2034,7.08],['Sandro Vilaverdim','D (C)',21,'POR',13,3,'Equipa A',2035,6.95],
  ['Yannis Delmarque','D (E)',26,'FRA',14,3,'Equipa A',2033,7.05],['Hélder Pinhosa','D (DE)',22,'POR',12,2,'Equipa A',2031,6.71],
  ['Caetano Murtal','MD',31,'POR',15,10,'Equipa A',2032,7.18],['Obi Ekwuneme','MD, M (C)',24,'NGA',14,2,'Equipa A',2034,6.98],
  ['Lourenço Aveledo','M (C)',27,'POR',16,9,'Equipa A',2034,7.44],['Mateo Ferrusola','M (C), MO (C)',23,'ESP',15,2,'Equipa A',2035,7.26],
  ['Gil Serrabranca','M (C)',19,'POR',13,2,'Equipa A',2034,7.01],['Duarte Olivedo','MO (D), PL (C)',25,'POR',16,7,'Equipa A',2033,7.51],
  ['Kauê Bentivi','MO (E)',22,'BRA',15,2,'Equipa A',2035,7.33],['Simão Rochedal','MO (DE)',20,'POR',13,2,'Equipa A',2031,6.88],
  ['Baltasar Quintão','PL (C)',29,'POR',16,8,'Equipa A',2032,7.62],['Emil Vasterholm','PL (C)',24,'SWE',14,1,'Equipa A',2035,7.04],
  ['Afonso Tremoceira','MO (C)',18,'POR',12,1,'Equipa A',2034,6.92],['Zé Diogo Lampreal','D (C)',33,'POR',13,12,'Equipa A',2031,6.79],
  ['Martim Cascalheda','GR',18,'POR',10,1,'U-23',2033,6.9],['Vasco Figueirol','D (E)',19,'POR',11,2,'U-23',2033,6.95],
  ['Nuno Arrudela','PL (C)',18,'POR',12,1,'U-23',2034,7.3],['Jaime Sobredal','M (C)',19,'POR',11,1,'U-23',2032,7.0],
  ['Kiko Ermidas','MO (E)',17,'POR',11,1,'U-19',2033,7.2],['Rafa Monteverdal','D (C)',17,'POR',10,1,'U-19',2033,7.0]
];
function dadosDeExemplo(){
  let s=11;const acaso=(a,b)=>a+(s=(s*16807)%2147483647)%(b-a+1);
  const quando=Date.now(),id=i=>String(9930001+i),hoje='2031-03-09',datas=['2030-11-02','2031-01-12',hoje],registos=[],prints=[],historia=[],nb='\u00a0',ponto=v=>String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g,'.');let folha=0;
  const euros=v=>v>=1e6?String(Math.round(v/25e4)*.25).replace('.',',')+'M €':ponto(Math.round(v/5e3)*5e3)+' €';
  const junta=x=>historia.push({quando,...x});
  genteExemplo.forEach(([nome,pos,idade,nac,q,epocas,equipa,fim,nota],i)=>{
    const gr=pos==='GR',avancado=/PL/.test(pos),criativo=/MO|M \(C\)/.test(pos),miudo=equipa!=='Equipa A',nascido=2031-idade-(i%2);
    const jogosAgora=miudo?acaso(8,16):i===1?6:i===7?7:i===19?12:acaso(24,36),valor=Math.round((q-8)**2.6*5e4*(idade<22?1.7:idade>31?.25:1)),salario=Math.round(((q-7)**2.5*130*(miudo?.15:1))/500)*500;
    folha+=salario;const base={},grupo=gr?gruposGR:grupos.slice(0,3),fortes=gr?/Ref|Jg M|1x1|Aer|Cmd/:avancado?/Fnl|SB|Cmp|Acl|Pri/:criativo?/Pas|Vis|Téc|Pri|Decis/:/Des|Mar|Pos|Cab|For/;
    for(const[,l]of grupo)for(const[k]of l)base[k]=Math.max(3,Math.min(19,q-2+acaso(-3,2)+(fortes.test(k)?3:0)));
    const golos=avancado?Math.round(jogosAgora*(i===16?.78:.45)):criativo?Math.round(jogosAgora*.2):gr?0:acaso(0,3),assist=gr?0:criativo?Math.round(jogosAgora*.28):acaso(0,4);
    datas.forEach((data,n)=>{
      const parte=[.35,.7,1][n],jogos=Math.round(jogosAgora*parte),campos={IDU:id(i),Jogador:nome,'Posição':pos,Idade:String(idade),'Data Nasc.':`${acaso(1,27)}/${i%2?acaso(4,12):acaso(1,2)}/${nascido} (${idade} anos)`,Nac:nac,Clube:clubeExemplo,'Equipa do Clube':equipa,
        'Pé Preferido':/\(E\)/.test(pos)?'Esquerdo':'Direito',Altura:(gr?188:/D \(C\)/.test(pos)?187:176)+i%6+' cm',Peso:(gr?83:/D \(C\)/.test(pos)?82:71)+i%5+' kg',Expira:'30/6/'+fim,'Salário':ponto(salario)+nb+'€ p/s','Valor Estimado':euros(valor*[.85,.95,1][n]),
        Jogos:String(jogos),Mins:ponto(jogos*acaso(72,88)),Gls:String(Math.round(golos*parte)),Ast:String(Math.round(assist*parte)),'Cl Med':(nota+(n-2)*.04).toFixed(2),HdJ:String(Math.round(jogos*(nota-6.6)/5)),Amr:String(gr?0:Math.round(jogos/9)),Vermelhos:i===8&&n===2?'1':'0','% Passe':acaso(76,92)+'%'};
      // os mais novos crescem um ponto em dois ou três atributos até hoje
      const cresce=idade<24?Object.keys(base).filter((_,k)=>(k+i)%9===0):[];
      for(const k of Object.keys(base))campos[k]=String(base[k]-(cresce.includes(k)&&n<2-(i%2)?1:0));
      if(n===0&&registos.some(r=>r.id===id(i)))return;
      registos.push({id:id(i),data,quando,campos});
    });
    // as épocas já fechadas, na primeira equipa do clube
    const carreira=[];
    for(let a=2030-epocas+(miudo?1:0);a<2030;a++){
      const perto=a-(2030-epocas),jogos=Math.min(i===0||i===8||i===10||i===16?47:40,18+perto*9+acaso(0,7)),f=.8+acaso(0,5)/10;
      carreira.push({ano:epocaDoAno(a),equipa:clubeExemplo,jogos,golos:avancado?Math.round(jogos*(i===16?.62:.38)*f):criativo?Math.round(jogos*.17*f):gr?0:acaso(0,3),assist:gr?0:criativo?Math.round(jogos*.22*f):acaso(0,4),mec:acaso(0,4),nota:+(nota-.25+acaso(0,3)/10).toFixed(2),...gr?{semSofrer:Math.round(jogos*.42)}:{}});
    }
    const estaEpoca={jogos:jogosAgora,suplente:miudo?4:2,golos,assist,mec:Math.round(jogosAgora*(nota-6.6)/5),am:gr?0:Math.round(jogosAgora/9),verm:0,nota,...gr?{sofridos:Math.round(jogosAgora*.7),semSofrer:Math.round(jogosAgora*.45)}:{}};
    const liga_=Math.round(jogosAgora*.7),parte=(x,f)=>Object.fromEntries(Object.entries(x).map(([k,v])=>[k,k==='nota'?v:Math.round(v*f)]));
    const noClube=miudo?carreira:[...carreira,{...estaEpoca,ano:epocaDoAno(2030),equipa:clubeExemplo}],soma=k=>noClube.reduce((x,l)=>x+(l[k]||0),0);
    const estrelas=Math.min(5,Math.max(1,Math.round((q-8)*1.15)/2));
    prints.push({id:id(i),data:hoje,quando,posicoes:{},funcoes:[],dados:{},stats:[{...parte(estaEpoca,.7),jogos:liga_,comp:'Liga'},{...parte(estaEpoca,.3),jogos:jogosAgora-liga_,comp:'Taças'}],total:estaEpoca,dataStats:hoje,carreira:noClube,oficiais:noClube,dataCarreira:hoje,
      carreiraTotal:{jogos:soma('jogos'),golos:soma('golos')},camisola:String([1,13,2,4,5,15,3,22,6,8,10,20,28,7,11,17,9,19,30,14][i]??40+i),capAtual:estrelas,capPotencial:Math.min(5,estrelas+(idade<20?2:idade<23?1:0)),
      lesao:i===4?{nome:'entorse no tornozelo',desde:'2031-02-28',treino:'2031-03-15',volta:'2031-03-21'}:i===17?{nome:'distensão dos gémeos',desde:'2031-03-06',treino:'2031-04-02',volta:'2031-04-10'}:null,dataLesao:hoje,
      ...i===15?{contrato:{data:hoje,inicio:'2029-07-01',premios:[],clausulas:[['Opção de prolongar pelo clube','1 ano']]}}:{},
      ...i===16?{premios:[[2029,'Jogador do Ano da Primeira Liga',1],[2030,'Jogador do Ano da Primeira Liga',1],[2030,'Equipa do Ano da Primeira Liga',1]]}:i===10?{premios:[[2030,'Equipa do Ano da Primeira Liga',1]]}:{}});
    if([12,18,22].includes(i))junta({id:'g|'+id(i),tipo:'gloria',idJogador:id(i),estado:'segue'});
  });
  // quem já saiu
  [['Abílio Carvalhinhas','PL (C)','1996-05-14',8,.5,2028],['Joel Patronilho','D (C)','1993-11-02',11,.05,2027],['Dragan Mirkovač','M (C)','1998-08-21',5,.14,2029],['Nando Peixeira','GR','1991-01-30',9,0,2026]].forEach(([nome,posicao,nascimento,n,g,fim],i)=>{
    const oficiais=Array.from({length:n},(_,k)=>({ano:epocaDoAno(fim-n+k),equipa:clubeExemplo,jogos:30+(k*7+i)%15,golos:Math.round((30+(k*7+i)%15)*g),assist:posicao==='GR'?0:(k*3+i)%8,mec:2,nota:7+(k%4)/10,...posicao==='GR'?{semSofrer:13+k%4}:{}}));
    junta({id:'a|'+(9931001+i),tipo:'antigo',idJogador:String(9931001+i),nome,nascimento,nac:i===2?'SRB':'POR',posicao,clube:'',data:hoje,oficiais,premios:[]});
  });
  // épocas e troféus
  const clubes=['União do Farolim','Sporting da Lezíria','Desportivo Monte Alvo','Académico de Ribadouça','Estrela do Cabeço','Marítimo da Enseada','Vitória de Penhasco','Ginásio Serrano','Real Campinense','Operário do Vale','Náutico da Barra','Juventude de Outeiral','Olímpico Ribatejo Novo','Clube da Charneca','Progresso de Almoinhas','Leões da Meseta','Recreio Beira-Ria'];
  for(const[a,nome,lugar,pontos,v,e]of[[2024,'Liga 3',1,68,21,5],[2025,'Segunda Liga Portuguesa',3,60,18,6],[2026,'Segunda Liga Portuguesa',1,74,23,5],[2027,'Primeira Liga Portuguesa',9,43,12,7],[2028,'Primeira Liga Portuguesa',4,59,17,8],[2029,'Primeira Liga Portuguesa',2,72,22,6]])
    junta({id:`e|${a}|${nome}`,tipo:'epoca',epoca:epocaDoAno(a),nome,lugar,notas:'',tabela:{equipas:18,jogos:34,v,e,d:34-v-e,gm:30+v*2,gs:62-v,pontos}});
  junta({id:'e|2029|Supertaça',tipo:'epoca',epoca:epocaDoAno(2029),nome:'Supertaça',lugar:2,notas:'Final perdida'});
  for(const[a,nome]of[[2024,'Liga 3'],[2026,'Segunda Liga Portuguesa'],[2028,'Taça de Portugal'],[2029,'Taça da Liga'],[2030,'Supertaça']])junta({id:`p|${a}|${nome}`,tipo:'trofeu',epoca:epocaDoAno(a),nome,lugar:null,notas:''});
  const linhaL=(nome,v,e,d,gm,gs,nossa=false)=>({nome,nossa,jogos:v+e+d,v,e,d,gm,gs,pontos:v*3+e});
  const classificacao=[linhaL(clubes[0],18,3,3,52,19),linhaL(clubeExemplo,17,4,3,55,21,true),...clubes.slice(1).map((n,i)=>{const v=Math.max(2,15-i),e=4+i%3;return linhaL(n,v,e,24-v-e,18+v*2,44-v)})].sort((a,b)=>b.pontos-a.pontos);
  const nossa=classificacao.find(x=>x.nossa),{nome:_,nossa:__,...tabela}=nossa;
  junta({id:'liga',tipo:'liga',epoca:epocaDoAno(2030),nome:'Primeira Liga Portuguesa',lugar:classificacao.indexOf(nossa)+1,data:hoje,classificacao,tabela:{equipas:18,...tabela}});
  const jogos=[...clubes,...clubes].map((adversario,i)=>{
    const d=new Date(Date.UTC(2030,7,11)+i*7*864e5+(i>18?14*864e5:0)).toISOString().slice(0,10),passou=d<hoje;
    return{data:d,casa:i%2===(i<17?0:1),adversario,prova:'Primeira Liga Portuguesa',liga:true,golos:passou?[[3,0],[2,1],[1,1],[2,0],[4,1],[1,2],[1,0],[2,2]][(i*5)%8]:null,lugar:classificacao.findIndex(x=>x.nome===adversario)+1,forma:'vevdv'};
  });
  junta({id:'calendario',tipo:'calendario',epoca:epocaDoAno(2030),data:hoje,jogos,outros:[]});
  // contas do clube, mês a mês
  let saldo=9.4e6;
  ['2030-07-31','2030-08-31','2030-09-30','2030-10-31','2030-11-30','2030-12-31','2031-01-31','2031-02-28',hoje].forEach((data,i)=>{
    const receitas=[['Receitas de Bilheteira',42e4+i*3e4],['Receitas Televisivas',i%3?0:36e5],['Patrocínios',i?25e4:28e5],['Transferências de Jogadores',i===1?68e5:0],['Prémios',i===5?9e5:0]],despesas=[['Salários de Jogadores',Math.round(folha*4.3)+i*1e4],['Salários da Equipa Técnica',31e4],['Transferências de Jogadores',i===0?42e5:i===6?12e5:0],['Manutenção do Estádio',14e4]];
    const r=receitas.reduce((a,x)=>a+x[1],0),g=despesas.reduce((a,x)=>a+x[1],0);saldo+=r-g;
    junta({id:'f|'+data,tipo:'financas',data,saldo,receitaMes:r,despesaMes:g,lucroMes:r-g,lucroEpoca:saldo-9.4e6,lucroUltima:31e5,orcTransf:34e5,orcSalarial:Math.ceil(folha*1.15/1e4)*1e4,gastoSalarial:Math.round(folha*1.04),receitas,despesas});
  });
  for(const[data,nome,clube,valor,sentido,jogador]of[['2029-07-15','Yannis Delmarque','Olympique des Dunes','2,1M €','entrada',6],['2029-08-20','Ramiro Cortegada',clubes[3],'5,4M €','saida'],['2030-07-04','Mateo Ferrusola','Deportivo Almenara','4,2M €','entrada',11],['2030-07-19','Kauê Bentivi','Atlético Paraense do Sul','1,8M €','entrada',14],['2030-08-12','Dragan Mirkovač',clubes[0],'6,75M €','saida'],['2031-01-08','Emil Vasterholm','Norrvik IF','1,2M €','entrada',17],['2031-01-20','Bino Calhandriz',clubes[7],'Empréstimo','saida']])
    junta({id:`t|${data}|${nome}|${sentido}`,tipo:'transferencia',sentido,data,nome,idJogador:jogador?id(jogador):'',clube,valor});
  junta({id:'s|4-2-3-1',tipo:'tactica',nome:'4-2-3-1',mentalidade:'Positiva',principal:true,onze:[['GR-C','GR','Guarda-Redes','De',0],['D-E','DL','Defesa Lateral','Ap',6],['D-C','DC','Defesa Central','De',3],['D-C','DBI','Defesa Com Bola','De',4],['D-D','DL','Defesa Lateral','Ap',2],['M-C','MC','Médio Centro','De',8,37],['M-C','MC','Médio Centro','Ap',10,63],['MO-E','Ex','Extremo','At',14],['MO-C','AS','Avançado Sombra','At',11],['MO-D','AI','Avançado Interior','Ap',13],['PL-C','PL','Ponta de Lança','At',16]].map(([pos,sigla,papel,tarefa,i,x])=>({pos,sigla,papel,tarefa,titular:id(i),...x?{x}:{}}))});
  junta({id:'decisao-exemplo',tipo:'decisao',criada:hoje,feita:'',prazo:'2031-05-31',estado:'analisar',prioridade:true,jogador:id(3),texto:'Renovar até ao fim da época'});
  junta({id:'alvo-exemplo',tipo:'alvo',idJogador:'9932001',nome:'Ilan Portascale',pos:'D-C',idade:21,clube:'FC Montrivel',valor:3200000,salario:null,estado:'acompanhar',lista:'',nota:'',criado:hoje});
  return{registos,prints,fotos:[],notas:[],historia};
}
async function abrirExemplo(botao){
  if(botao)botao.disabled=true;
  try{
    try{sessionStorage.setItem(chaveChegada,'1')}catch{}
    await criarTeste(dadosDeExemplo(),{nome:'Clube de exemplo',exemplo:true,onde:'#hoje'});
  }catch(e){if(botao)botao.disabled=false;try{sessionStorage.removeItem(chaveChegada)}catch{}aviso('Não consegui abrir o clube de exemplo.')}
}
// A carreira de onde se abriu o exemplo; se já não existir, a primeira verdadeira que houver
function origemDoExemplo(){
  const o=carreiras.lista[carreiras.aberta]?.origem;
  return carreiras.lista[o]&&!carreiras.lista[o].teste?o:outrasCarreiras().find(b=>!carreiras.lista[b].teste)||basePrincipal;
}
async function sairDoExemplo(onde='#inicio'){
  const volta=origemDoExemplo();
  await apagarBase(carreiras.aberta).catch(()=>{});mudarCarreira(volta,null,onde);
}
function sobreExemplo(){
  const d=janela('Clube de exemplo','fim-visita');
  d.append(el('h2',{textContent:'Clube de exemplo'}),el('p',{textContent:'O clube, os jogadores e os números são inventados. Mexe à vontade: ao sair, o exemplo apaga-se deste aparelho.'}),
    el('div',{className:'accoes'},el('button',{type:'button',textContent:'Sair e trazer o meu clube',onclick:e=>{e.target.disabled=true;sairDoExemplo('#dados')}}),el('button',{type:'button',className:'sec',textContent:'Continuar a ver',onclick:()=>d.close()})));
  abrirJanela(d);
}
