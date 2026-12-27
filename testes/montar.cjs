// Monta o index.html a partir de fonte/ e actualiza a impressão digital do script. Correr depois de mexer em fonte/: node testes/montar.cjs
const fs=require('fs'),path=require('path'),digital=require('./assinar.cjs');
const fonte=path.join(__dirname,'..','fonte'),ler=(...p)=>fs.readFileSync(path.join(fonte,...p),'utf8');
function montar(){
  // o código é um só script: os ficheiros juntam-se pela ordem do número no nome
  const codigo=fs.readdirSync(path.join(fonte,'js')).filter(f=>f.endsWith('.js')).sort().map(f=>ler('js',f)).join('');
  // a troca é feita com uma função para os "$" do código não serem interpretados
  const t=ler('pagina.html').replace('/*@estilo*/\n',()=>ler('estilo.css')+ler('pc.css')).replace('/*@codigo*/\n',()=>codigo);
  return t.replace(/'sha256-[^']*'/,`'${digital(t)}'`);
}
if(require.main===module)fs.writeFileSync(path.join(fonte,'..','index.html'),montar());
module.exports=montar;
