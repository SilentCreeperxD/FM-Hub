/* ---------- Sons ----------
   Feitos pela própria app, sem ficheiros. Só tocam depois de um toque no ecrã (é a regra dos navegadores). */
let sons=true;try{sons=localStorage.getItem('fmhub.sons')!=='0'}catch{}
let audioSom;
function ligarAudio(){
  if(!sons)return null;
  try{audioSom??=new AudioContext();if(audioSom.state!=='running')audioSom.resume().catch(()=>{})}catch{return null}
  return audioSom;
}
// uma nota: frequência, quando começa e quanto dura (segundos), forma da onda, volume e onde acaba a frequência
function nota(a,f,de,dur,tipo,vol,ate=f){
  const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+de;
  o.type=tipo;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(ate,t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g).connect(a.destination);o.start(t);o.stop(t+dur+.02);
}
// o papel é ruído filtrado que sobe e desce
function papel(a){
  const dur=.28,t=a.currentTime,n=Math.floor(a.sampleRate*dur),b=a.createBuffer(1,n,a.sampleRate),v=b.getChannelData(0);
  for(let i=0;i<n;i++)v[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/n)**2;
  const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();
  s.buffer=b;f.type='bandpass';f.Q.value=.8;f.frequency.setValueAtTime(1400,t);f.frequency.exponentialRampToValueAtTime(3800,t+dur);
  g.gain.value=.12;s.connect(f).connect(g).connect(a.destination);s.start(t);
}
const melodias={
  aceitar:a=>{nota(a,587,0,.09,'triangle',.11);nota(a,880,.055,.16,'sine',.11);nota(a,1760,.055,.08,'sine',.025)},
  fechar:a=>nota(a,440,0,.13,'sine',.09,247),
  pagina:papel,
  // abrir a Caminhada: passos que sobem a estrada e chegam ao alto
  gloria:a=>{[392,494,587,740].forEach((f,i)=>nota(a,f,i*.085,.14,'triangle',.09));nota(a,988,.34,.6,'sine',.09);nota(a,1976,.34,.35,'sine',.015)},
  // abrir o GOAT: um baque fundo e um acorde dourado por cima
  goat:a=>{nota(a,110,0,.3,'sine',.14,65);[523,659,784].forEach(f=>nota(a,f,.05,.55,'triangle',.05));nota(a,1047,.19,.75,'triangle',.07);nota(a,2093,.19,.45,'sine',.015)},
  importado:a=>{nota(a,659,0,.12,'sine',.08);nota(a,988,.1,.22,'sine',.08)},
  wrapped:a=>{nota(a,392,0,.3,'sine',.06,523);nota(a,784,.04,.22,'sine',.02)},
  wrappedFim:a=>[523,659,784,1047].forEach((f,i)=>nota(a,f,i*.09,i<3?.25:.7,'triangle',.07)),
  // a conquista é mais rica quanto melhor o metal (1 comum a 4 platina); espera um pouco para não pisar o som da importação
  conquista:(a,metal)=>{
    const notas=[[659,988],[523,659,988],[523,659,784,1047],[523,659,784,1047,784,1047,1319]][metal-1]||[659,988],d=.35;
    notas.forEach((f,i)=>{const fim=i===notas.length-1;nota(a,f,d+i*.1,fim?.7:.2,'triangle',.09);if(fim&&metal>2){nota(a,f/2,d+i*.1,.7,'sine',.05);nota(a,f*2,d+i*.1+.05,.5,'sine',.02)}});
  }
};
function tocarSom(qual,x){const a=ligarAudio();if(a)try{melodias[qual](a,x)}catch{}}

/* Nas janelas: um som ao aceitar ou avançar e outro ao fechar. Fecha quem carrega em Fechar, Cancelar, ✕, fora ou Esc. */
const botaoDeFechar=b=>atributoPt(b,'aria-label')==='Fechar'||/^(Fechar|Cancelar|Agora não|Sair|✕)$/.test(textoPt(b).trim());
for(const e of['pointerdown','keydown'])document.addEventListener(e,x=>{
  ligarAudio();
  const d=x.target.closest?.('dialog');if(d&&(e==='pointerdown'||x.key==='Escape')&&d.somAceite===true)d.somAceite=false;
},true);
document.addEventListener('click',e=>{
  const b=e.target.closest?.('button');if(!b)return;
  if(b.id==='avisoConq')return tocarSom('aceitar');
  const d=b.closest('dialog');if(!d)return;
  if(botaoDeFechar(b))d.somAceite=false;
  else if(b.matches('.accoes button:not(.sec)')){tocarSom('aceitar');d.somAceite='tocado'}
  else d.somAceite=true;
},true);
// o "close" não sobe na página, por isso apanha-se à descida
document.addEventListener('close',e=>{
  const d=e.target;if(d.tagName!=='DIALOG')return;
  if(d.somAceite!=='tocado')tocarSom(d.somAceite?'aceitar':'fechar');
  d.somAceite=false;
},true);
