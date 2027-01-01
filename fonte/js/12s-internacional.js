/* ---------- Internacional: a bandeira ao vento ----------
   Três camadas atrás do jogador: o fundo com duas ondas, a bandeira e as dobras do pano (luz e sombra).
   Por baixo da linha fica o painel das informações, pintado pelo .veu (estilo.css). */
const desenhoBandeira=(classe,miolo)=>el('img',{alt:'',className:'esp-fundo '+classe,src:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='1000' height='1400' viewBox='0 0 100 140'>${miolo}</svg>`)});
const dobrasDoPano=`<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='.28'>${[[0,'#000',.45],[.14,'#fff',.35],[.3,'#000',.4],[.46,'#fff',.4],[.63,'#000',.45],[.8,'#fff',.3],[1,'#000',.45]]
  .map(([o,c,a])=>`<stop offset='${o}' stop-color='${c}' stop-opacity='${a}'/>`).join('')}</linearGradient></defs><rect width='100' height='140' fill='url(#g)' opacity='.85'/>`;
function vestirBandeira(carta,pais){
  const cores=bandeirasCarta[pais]||['#2d3d6c','#d6d6d6'],vivas=cores.filter(c=>viveza(c)>40);
  const v1=vivas[0]||cores[0],v2=vivas[1]||cores.find(c=>c!==v1)||v1,v3=cores.find(c=>c!==v1&&c!==v2)||v1;
  // o painel de baixo leva a cor mais escura da bandeira (escurecida se ainda for clara, para o texto se ler)
  // (como o olho a vê: em Portugal é o verde e não o vermelho)
  const aoOlho=h=>canais(h).reduce((s,v,n)=>s+v*[.3,.59,.11][n],0),escura=[...cores].sort((a,b)=>aoOlho(a)-aoOlho(b))[0],painel=escurecer(escura,Math.min(1,40/(brilho(escura)||1)));
  // a linha e as luzes da moldura: a outra cor que mais se vê sobre ele; se nenhuma se vir, o branco
  const clara=cores.filter(c=>c!==escura&&viveza(c)>40).sort((a,b)=>brilho(b)-brilho(a))[0];
  const faixa=clara&&brilho(clara)>=50?clara:'#ffffff',fundo=escurecer(v1,.5);
  const camadas=[desenhoBandeira('int-ondas',`<rect width='100' height='140' fill='${fundo}'/><path d='M0 96C25 82 45 112 100 84V140H0Z' fill='${v1}' opacity='.75'/><path d='M0 112C30 96 60 128 100 102V140H0Z' fill='${v2}' opacity='.9'/>`)];
  if(bandeirasCarta[pais]){
    // o emblema fica à vista: a bandeira encosta à esquerda e o jogador à direita
    const f=comEmblema[pais],w=150,cx=f==null?50:Math.max(29,Math.min(71,26+114*(.5-f)));
    const b=el('img',{src:'bandeiras/'+pais+'.webp',alt:'',className:'esp-bandeira'});
    // sem rede e sem a bandeira guardada, fica só o fundo da cor do país
    b.onerror=e=>e.target.remove();
    b.style.cssText=`width:${w}cqi;height:${w*3/4}cqi;left:${cx-w/2-(f==null?0:6)}cqi;top:-8cqi`;
    if(f!=null)carta.classList.add('esp-lado');
    camadas.push(b);
  }
  camadas.push(desenhoBandeira('int-dobras',dobrasDoPano));
  carta.style.setProperty('--faixa',faixa);
  carta.style.setProperty('--painel-int',painel);
  // a moldura passa de cor em cor sem cortes, com dois reflexos
  return{camadas,fundo,liga:`linear-gradient(165deg,${v1} 0 18%,#fff8 30%,${faixa} 48%,#fff8 66%,${v3} 82% 100%)`};
}
