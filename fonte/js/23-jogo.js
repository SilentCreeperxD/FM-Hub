/* ---------- Segredo ---------- */
// Como no Android: o símbolo abre a janela da versão e sete toques seguidos na versão abrem o jogo do avançado.
{
  const seteToques=(alvo,dizer)=>{
    let toques=0,ultimo=0;
    alvo.addEventListener('click',e=>{
      const agora=Date.now();toques=agora-ultimo<900?toques+1:1;ultimo=agora;
      if(toques>=7){toques=0;dizer('');esconderBalao();document.querySelector('dialog.sobre')?.close();jogoAvancado();return}
      const f=7-toques;
      if(toques>=4){e.stopPropagation();dizer(f>1?`Faltam ${f} toques…`:'Falta 1 toque…')}else dizer('');
    });
  };
  const sobre=()=>{
    const versao=el('button',{type:'button',className:'sobre-versao',textContent:$('versaoInicio').textContent}),conta=el('small',{role:'status'});
    const d=el('dialog',{className:'pergunta sobre',ariaLabel:'Sobre a app'},el('img',{src:'icone-192.png',alt:''}),el('strong',{textContent:'FM HUB'}),versao,conta,
      el('button',{type:'button',className:'sec',textContent:'Fechar',autofocus:true,onclick:()=>d.close()}));
    seteToques(versao,t=>{conta.textContent=t});
    const sair=()=>d.close();
    d.onclick=e=>{if(e.target===d)d.close()};
    d.onclose=()=>{removeEventListener('hashchange',sair);d.remove()};
    addEventListener('hashchange',sair);document.body.append(d);d.showModal();
  };
  for(const x of document.querySelectorAll('.simbolo,#vInicio .logo')){x.style.cursor='pointer';x.addEventListener('click',sobre)}
  const versao=$('versaoInicio');
  seteToques(versao,t=>{if(!t)return;versao.dataset.dica=t;mostrarBalao(versao);delete versao.dataset.dica});
}

function jogoAvancado(){
  // Campo em metros: x para o lado, y para cima, z até à baliza. A câmara está atrás e acima da bola.
  const L=360,BALIZA=3.66,TRAVE=2.44,R=.11,CAM={atras:7,alto:3.6,f:640,horizonte:170};
  let H=640; // cresce nos ecrãs altos, para não sobrarem faixas
  const tela=el('canvas',{tabIndex:-1,autofocus:true,ariaLabel:'Jogo do avançado: desliza a partir da bola para rematar'}),sair=el('button',{type:'button',className:'jogo-botao',textContent:'✕',ariaLabel:'Sair do jogo'}),
    som=el('button',{type:'button',className:'jogo-botao jogo-som',ariaLabel:'Som'});
  const d=el('dialog',{className:'jogo',ariaLabel:'Avançado'},tela,sair,som);
  const c=tela.getContext('2d');
  const ler=k=>{try{return localStorage.getItem(k)}catch{return null}},escrever=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
  let mudo=ler('fmhub.jogo.mudo')==='1',recorde=+ler('fmhub.jogo')||0;

  // O avançado é um dos do plantel; sem dados, é o número 9 da casa
  const frente=[...jogadores.values()].filter(j=>areaDe(j)==='Avançados');
  const escolhido=frente[Math.floor(Math.random()*frente.length)];
  const nome=escolhido?nomeDe(escolhido):'O teu 9',numero=escolhido&&prints.get(escolhido.id)?.camisola||9;
  const css=getComputedStyle(document.documentElement),corCss=(k,v)=>css.getPropertyValue(k).trim()||v;
  const cor=corCss('--botao','#1a8573'),corViva=corCss('--teal','#35c2a8');

  let audio;
  const tocar=(freq,dur,tipo='square',vol=.06,ate=freq)=>{
    if(mudo||!sons)return;
    try{audio??=new AudioContext();const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
      o.type=tipo;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(ate,t+dur);
      g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+dur)}catch{}
  };
  const vibrar=p=>{if(!mudo)navigator.vibrate?.(p)};
  const pintarSom=()=>{som.textContent=mudo?'🔇':'🔊';som.setAttribute('aria-pressed',String(!mudo))};pintarSom();
  som.onclick=()=>{mudo=!mudo;escrever('fmhub.jogo.mudo',mudo?'1':'0');pintarSom()};

  let fase,pontos,golos,vidas,serie,lance,voo,gesto,aviso,tempo=0,rede=0,confetis=[],novoRecorde;
  const nivel=()=>1+Math.floor(golos/3);
  const projectar=(x,y,z)=>{const p=CAM.f/(z-bolaZ()+CAM.atras);return{x:L/2+(x-camX())*p,y:CAM.horizonte+(CAM.alto-y)*p,p}};
  const bolaZ=()=>lance.z,camX=()=>lance.x*.55;
  const D=()=>lance.dist; // metros da bola à baliza

  function novoLance(){
    const n=nivel(),dist=n<2?11:Math.min(24,13+Math.random()*(3+n*1.5));
    const x=n<2?0:(Math.random()*2-1)*Math.min(8,1.5+n);
    const barreira=n>=3&&dist>=15?{x:x*.45+(Math.random()-.5)*1.5,n:Math.min(4,n-1),z:9}:null;
    const vento=n>=5?Math.round((Math.random()*2-1)*Math.min(5,n-3)):0;
    lance={x,z:0,dist,barreira,vento};
    voo=null;gesto=null;rede=0;
    lance.gr={x:0,y:0,fase:Math.random()*6};
  }
  function comecar(){pontos=0;golos=0;vidas=3;serie=0;confetis=[];aviso=null;novoRecorde=false;novoLance();fase='mira'}

  // O gesto: a direcção aponta, o comprimento dá altura, a curva dá efeito e a rapidez dá força
  function rematar(){
    const a=gesto[0],b=gesto[gesto.length-1],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
    if(dy>-40){gesto=null;return}
    // afastamento máximo do gesto em relação à recta: é o efeito
    let desvio=0;for(const q of gesto){const s=((q.x-a.x)*-dy+(q.y-a.y)*dx)/len;if(Math.abs(s)>Math.abs(desvio))desvio=s}
    const rapidez=len/Math.max(60,b.t-a.t); // px por ms
    const fundo=projectar(lance.x,0,D());
    const sobe=-dy, // quanto o dedo subiu
      tx=camX()+(a.x+dx*((a.y-fundo.y+60)/sobe)-L/2)/fundo.p,
      ty=Math.max(.11,Math.min(4.2,(sobe-90)/70));
    voo={t:0,dur:Math.max(.45,Math.min(1.1,(D()/16)/Math.max(.85,Math.min(1.8,rapidez)))),
      tx:Math.max(-9,Math.min(9,tx))+lance.vento*.16,ty,efeito:Math.max(-2.6,Math.min(2.6,desvio/22)),rasto:[]};
    const gr=lance.gr,n=nivel();
    // o guarda-redes lê o remate com atraso e, com efeito, engana-se mais
    gr.de=gr.x;gr.reage=Math.max(.13,.44-n*.03);gr.vel=Math.min(9,2.8+n*.6);
    gr.alvo=voo.tx+voo.efeito*Math.max(0,.45-n*.05)+(Math.random()-.5)*Math.max(.3,1.7-n*.15);
    gr.alvo=gr.de+Math.max(-1.2-n*.3,Math.min(1.2+n*.3,gr.alvo-gr.de));
    gr.alvoY=Math.max(0,voo.ty-.6+(Math.random()-.5)*.6);
    fase='voo';gesto=null;
    tocar(190,.09,'triangle',.18,60);vibrar(15);
  }
  const bolaEm=t=>({x:lance.x+(voo.tx-lance.x)*t+voo.efeito*Math.sin(Math.PI*t),
    y:R+(voo.ty-R)*t+Math.sin(Math.PI*t)*Math.min(1.3,.25+voo.ty*.3),z:D()*t});

  function acabarLance(tipo){
    fase='resultado';voo.fim=tempo;
    if(tipo==='golo'){
      golos++;serie++;
      const gaveta=Math.abs(voo.tx)>BALIZA-.9&&voo.ty>TRAVE-.75,efeito=Math.abs(voo.efeito)>.9;
      const ganhos=(100+Math.round((D()-11)*5)+(gaveta?150:0)+(efeito?50:0))*Math.min(5,serie);
      pontos+=ganhos;rede=1;
      aviso={grande:gaveta?'NA GAVETA!':efeito?'QUE EFEITO!':'GOLO!',pequeno:`+${ganhos}${serie>1?` · ${Math.min(5,serie)}× seguidos`:''}`};
      for(let i=0;i<90;i++)confetis.push({x:L/2+(Math.random()-.5)*120,y:CAM.horizonte+20,vx:(Math.random()-.5)*260,vy:-Math.random()*260,c:['#fff',corViva,'#f2c14e',cor][i%4],v:1+Math.random()});
      [523,659,784,1047].forEach((f,i)=>setTimeout(()=>tocar(f,.16),i*90));vibrar([30,50,80]);
    }else{
      serie=0;vidas--;
      aviso={grande:{defesa:'DEFENDIDO!',poste:'AO FERRO!',barreira:'NA BARREIRA!',fora:'AO LADO!',alto:'POR CIMA!'}[tipo],pequeno:vidas?`${vidas} ${vidas===1?'tentativa':'tentativas'}`:''};
      tocar(tipo==='poste'?900:220,.3,tipo==='poste'?'triangle':'sawtooth',.08,tipo==='poste'?700:90);vibrar(60);
    }
    if(pontos>recorde){recorde=pontos;novoRecorde=true;escrever('fmhub.jogo',String(recorde))}
  }

  function actualizar(dt){
    tempo+=dt;
    const gr=lance.gr;
    if(fase==='mira')gr.x=Math.sin(tempo*(1+nivel()*.12)+gr.fase)*Math.min(1.8,.5+nivel()*.15);
    if(fase==='voo'){
      const antes=voo.t;voo.t=Math.min(1,voo.t+dt/voo.dur);
      const passado=voo.t*voo.dur-gr.reage;
      if(passado>0){const anda=Math.min(1,passado*gr.vel/(Math.abs(gr.alvo-gr.de)||1));gr.x=gr.de+(gr.alvo-gr.de)*anda;gr.y=gr.alvoY*anda}
      const b=bolaEm(voo.t);voo.rasto.push(b);if(voo.rasto.length>9)voo.rasto.shift();
      const w=lance.barreira;
      if(w&&antes*D()<w.z&&b.z>=w.z&&Math.abs(b.x-w.x)<w.n*.3&&b.y<1.9){voo.bateu=b;acabarLance('barreira')}
      else if(voo.t>=1){
        const ax=Math.abs(b.x);
        if(ax>BALIZA+.14)acabarLance('fora');
        else if(b.y>TRAVE+.14)acabarLance('alto');
        else if(ax>BALIZA-.1||b.y>TRAVE-.1)acabarLance('poste');
        else{ // o corpo do guarda-redes é uma linha dos pés às mãos, inclinada para onde voa
          const inc=Math.max(-1,Math.min(1,(gr.x-(gr.de??gr.x))/2)),px=gr.x-inc*.5,py=gr.y+.3,mx=gr.x+inc*.9,my=gr.y+1.9-Math.abs(inc)*.6;
          const vx=mx-px,vy=my-py,k=Math.max(0,Math.min(1,((b.x-px)*vx+(b.y-py)*vy)/(vx*vx+vy*vy)));
          acabarLance(Math.hypot(b.x-px-vx*k,b.y-py-vy*k)<.55?'defesa':'golo');
        }
      }
    }
    if(fase==='resultado'&&tempo-voo.fim>1.5){aviso=null;if(vidas){novoLance();fase='mira'}else fase='fim'}
    rede*=Math.pow(.15,dt);
    for(const f of confetis){f.vy+=380*dt;f.x+=f.vx*dt;f.y+=f.vy*dt}
    confetis=confetis.filter(f=>f.y<H);
  }

  /* ----- desenho ----- */
  const linha=(pts,larg,estilo)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.lineWidth=larg;c.strokeStyle=estilo;c.stroke()};
  const poli=(pts,estilo)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.fillStyle=estilo;c.fill()};
  const circulo=(x,y,r,estilo)=>{c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=estilo;c.fill()};
  const texto=(t,x,y,tam,estilo='#fff',peso=800)=>{c.font=`${peso} ${tam}px system-ui,sans-serif`;c.textAlign='center';c.fillStyle=estilo;c.fillText(t,x,y,L-24)};

  function estadio(){
    const ceu=c.createLinearGradient(0,0,0,260);ceu.addColorStop(0,'#060b16');ceu.addColorStop(1,'#152238');
    c.fillStyle=ceu;c.fillRect(0,0,L,H);
    for(const x of[30,330]){const g=c.createRadialGradient(x,CAM.horizonte-84,2,x,CAM.horizonte-84,90);g.addColorStop(0,'#ffffffaa');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(x-90,CAM.horizonte-180,180,200);
      for(let i=0;i<9;i++)circulo(x-9+(i%3)*9,CAM.horizonte-92+Math.floor(i/3)*8,3,'#fff')}
    const base=projectar(0,0,D()+6).y;
    c.fillStyle='#0d1524';c.fillRect(0,base-84,L,84);
    const festa=fase==='resultado'&&rede>.001;
    for(let i=0;i<420;i++){const x=(i*53)%L,y=base-78+((i*29)%66),salto=festa?Math.abs(Math.sin(tempo*9+i))*4:0;
      circulo(x,y-salto,2.2,['#46536b','#2f3b52',cor,'#8b97ad'][i%4])}
    c.fillStyle=cor;c.fillRect(0,base-12,L,12);texto('FM HUB  ·  FM HUB  ·  FM HUB',L/2,base-3,9);
    c.fillStyle='#1d6b43';c.fillRect(0,base,L,H-base);
    // faixas cortadas na relva e marcações
    for(let z=D()+6;z>-6;z-=4){const a=projectar(0,0,z).y,b=projectar(0,0,Math.max(-6,z-2)).y;c.fillStyle='#21784b';c.fillRect(0,a,L,b-a)}
    const chao=(x1,z1,x2,z2)=>linha([projectar(x1,0,z1),projectar(x2,0,z2)],2,'#ffffffa0');
    const g=D();
    if(g-16.5>-6)chao(-20.15,g-16.5,20.15,g-16.5);
    chao(-30,g,30,g);chao(-9.16,g-5.5,9.16,g-5.5);chao(-9.16,g,-9.16,g-5.5);chao(9.16,g,9.16,g-5.5);
    if(g-16.5>-6){chao(-20.15,g,-20.15,g-16.5);chao(20.15,g,20.15,g-16.5)}
    const pen=projectar(0,0,g-11);circulo(pen.x,pen.y,.09*pen.p,'#fff');
  }
  function baliza(){
    const g=D(),fundo=g+1.8,abana=rede*Math.sin(tempo*30)*.25,alvo=voo?voo.tx:0;
    const P=(x,y,z)=>projectar(x,y,z+(z>g?abana*Math.max(0,1-Math.abs(x-alvo)/3):0));
    for(let x=-BALIZA;x<=BALIZA+.01;x+=BALIZA/9){linha([P(x,0,fundo),P(x,TRAVE-.3,fundo),P(x,TRAVE,g)],.7,'#ffffff55')}
    for(let y=0;y<TRAVE-.3;y+=.3){const l=[];for(let x=-BALIZA;x<=BALIZA+.01;x+=BALIZA/9)l.push(P(x,y,fundo));linha(l,.7,'#ffffff55')}
    for(const s of[-BALIZA,BALIZA])for(let y=0;y<TRAVE;y+=.4)linha([P(s,y,g),P(s,Math.min(y,TRAVE-.3),fundo)],.7,'#ffffff44');
    const a=projectar(-BALIZA,0,g),b=projectar(-BALIZA,TRAVE,g),e=projectar(BALIZA,TRAVE,g),f=projectar(BALIZA,0,g);
    linha([a,b,e,f],Math.max(3,.13*a.p),'#fff');
  }
  // um jogador visto de pé; inclina-se quando voa
  function boneco(x,y,z,{camisola,calcao,inclina=0,bracos=false,num}){
    const pe=projectar(x,y,z),u=pe.p,sombra=projectar(x,0,z);
    c.beginPath();c.ellipse(sombra.x,sombra.y,.42*u,.11*u,0,0,7);c.fillStyle='#0005';c.fill();
    c.save();c.translate(pe.x,pe.y-.9*u);c.rotate(inclina);c.translate(0,.9*u);c.lineCap='round';
    const tr=(a,b,larg,estilo)=>linha([{x:a[0]*u,y:-a[1]*u},{x:b[0]*u,y:-b[1]*u}],larg*u,estilo);
    for(const s of[-1,1]){tr([s*.12,.85],[s*.2,.08],.15,'#e9edf4');tr([s*.11,.9],[s*.15,.62],.2,calcao);tr([s*.2,.08],[s*.24,.04],.14,'#111')}
    for(const s of[-1,1]){const mao=bracos?[s*.36,2.12]:[s*.44,.88];tr([s*.24,1.42],mao,.13,camisola);circulo(mao[0]*u,-mao[1]*u,.09*u,bracos?'#f2c14e':'#c9956b')}
    tr([0,.98],[0,1.38],.46,camisola);
    circulo(0,-1.72*u,.17*u,'#c9956b');c.beginPath();c.arc(0,-1.75*u,.17*u,Math.PI,0);c.fillStyle='#2a1d14';c.fill();
    if(num)texto(num,0,-1.08*u,.34*u);
    c.restore();
  }
  function bola(b,rot){
    const p=projectar(b.x,b.y,b.z),s=projectar(b.x,0,b.z),r=Math.max(3,R*p.p*1.35);
    c.beginPath();c.ellipse(s.x,s.y,r,r*.3,0,0,7);c.fillStyle='#0006';c.fill();
    circulo(p.x,p.y,r,'#fff');
    c.save();c.translate(p.x,p.y);c.rotate(rot);circulo(0,0,r*.34,'#1b2433');
    for(let i=0;i<5;i++){c.rotate(Math.PI*.4);circulo(0,-r*.82,r*.19,'#1b2433')}c.restore();
  }
  function desenhar(){
    estadio();
    const g=lance.gr,incl=Math.max(-1.25,Math.min(1.25,(fase==='mira'?0:g.x-(g.de??g.x))*.55));
    const atrasDaBaliza=voo&&voo.t>=1&&rede>.001;
    const b=!voo?{x:lance.x,y:R,z:0}:voo.bateu?{x:voo.bateu.x,y:Math.max(R,voo.bateu.y-(tempo-voo.fim)*3),z:voo.bateu.z-(tempo-voo.fim)*3}
      :voo.t<1?bolaEm(voo.t):atrasDaBaliza?{x:voo.tx,y:Math.max(R,voo.ty-(tempo-voo.fim)*2.4),z:D()+1}:bolaEm(1);
    baliza();
    if(atrasDaBaliza)bola(b,tempo*3);
    boneco(g.x,g.y,D()-.15,{camisola:'#f08a24',calcao:'#1b2433',inclina:incl,bracos:true});
    const w=lance.barreira,muro=()=>{for(let i=0;i<w.n;i++)boneco(w.x+(i-(w.n-1)/2)*.56,fase==='voo'?Math.max(0,Math.sin(voo.t*voo.dur*7))*.25:0,w.z,{camisola:'#b4373f',calcao:'#f4f4f4'})};
    if(voo&&fase==='voo')voo.rasto.forEach((q,i)=>{const p=projectar(q.x,q.y,q.z);circulo(p.x,p.y,R*p.p*(i/9),`rgba(255,255,255,${i*.035})`)});
    const frente=w&&b.z<w.z;
    if(!atrasDaBaliza&&w&&!frente)bola(b,tempo*14);
    if(w)muro();
    // o avançado, ao lado da bola
    boneco(lance.x-.75,0,-.25,{camisola:cor,calcao:'#f4f4f4',num:numero});
    if(!atrasDaBaliza&&(!w||frente))bola(b,fase==='mira'?0:tempo*14);
    if(gesto&&gesto.length>1)linha(gesto,4,'#ffffff90');
    for(const f of confetis){c.fillStyle=f.c;c.fillRect(f.x,f.y,4*f.v,3*f.v)}

    c.fillStyle='#0009';c.fillRect(0,0,L,44);
    c.textAlign='left';c.fillStyle='#fff';c.font='800 22px system-ui,sans-serif';c.fillText(pontos,56,29);
    texto(`Nível ${nivel()}`,L/2,19,12);texto(`Recorde ${recorde}`,L/2,35,11,'#9dabc0',600);
    for(let i=0;i<3;i++)circulo(L-98+i*16,22,6,i<vidas?'#fff':'#ffffff30');
    texto(`${numero} · ${nome}`,L/2,H-14,13,'#ffffffcc',700);
    if(fase==='mira'){
      if(lance.vento)texto(`Vento ${lance.vento<0?'←':'→'} ${Math.abs(lance.vento)}`,L/2,64,13,'#f2c14e');
      if(!golos&&vidas===3&&!gesto){const p=projectar(lance.x,R,0),k=(tempo%1.4)/1.4;
        circulo(p.x+k*26,p.y-k*110,11*(1-k*.4),`rgba(255,255,255,${.6*(1-k)})`);
        texto('Desliza a partir da bola',L/2,H-62,17);texto('Curva o dedo para dar efeito',L/2,H-42,13,'#ffffffbb',600)}
    }
    if(aviso){texto(aviso.grande,L/2,110,38,aviso.grande.includes('!')&&rede>.001?'#f2c14e':'#fff',900);texto(aviso.pequeno,L/2,136,15)}
    if(fase==='fim'){
      c.fillStyle='#060b16d8';c.fillRect(0,0,L,H);
      texto('APITO FINAL',L/2,220,34,'#fff',900);texto(nome,L/2,248,15,corViva);
      texto(pontos,L/2,330,64,'#f2c14e',900);texto(`${golos} ${golos===1?'golo':'golos'} · nível ${nivel()}`,L/2,362,15,'#9dabc0',600);
      texto(novoRecorde?'Novo recorde!':`Recorde: ${recorde}`,L/2,398,17);
      c.fillStyle=cor;c.beginPath();c.roundRect(L/2-90,440,180,50,14);c.fill();texto('Jogar outra vez',L/2,471,16);
    }
  }

  const onde=e=>{const r=tela.getBoundingClientRect();return{x:(e.clientX-r.left)*L/r.width,y:(e.clientY-r.top)*H/r.height,t:e.timeStamp}};
  tela.onpointerdown=e=>{
    const p=onde(e);
    if(fase==='fim'){if(p.x>L/2-90&&p.x<L/2+90&&p.y>440&&p.y<490)comecar();return}
    if(fase!=='mira')return;
    const b=projectar(lance.x,R,0);
    if(Math.hypot(p.x-b.x,p.y-b.y)<80){gesto=[p];tela.setPointerCapture(e.pointerId)}
  };
  tela.onpointermove=e=>{if(gesto)gesto.push(onde(e))};
  tela.onpointerup=e=>{if(gesto){gesto.push(onde(e));rematar()}};
  tela.onpointercancel=()=>{gesto=null};

  const escala=()=>{
    H=Math.max(640,Math.min(800,L*innerHeight/innerWidth));CAM.horizonte=170+(H-640)*.45;
    const k=Math.min(innerWidth/L,innerHeight/H),dpr=Math.min(3,devicePixelRatio||1);
    tela.style.width=L*k+'px';tela.style.height=H*k+'px';tela.width=Math.round(L*k*dpr);tela.height=Math.round(H*k*dpr);c.setTransform(k*dpr,0,0,k*dpr,0,0);
  };
  let quadro,antes;
  const passo=agora=>{const dt=Math.min(.05,(agora-(antes??agora))/1000);antes=agora;actualizar(dt);desenhar();quadro=requestAnimationFrame(passo)};
  const fechar=()=>d.close();
  d.onclose=()=>{cancelAnimationFrame(quadro);removeEventListener('resize',escala);removeEventListener('hashchange',fechar);audio?.close();d.remove()};
  sair.onclick=fechar;addEventListener('resize',escala);addEventListener('hashchange',fechar);
  document.body.append(d);d.showModal();escala();comecar();quadro=requestAnimationFrame(passo);
}
