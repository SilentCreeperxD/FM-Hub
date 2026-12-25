// Actualiza no index.html a impressão digital do script. Correr depois de mexer no script: node testes/assinar.cjs
const fs=require('fs'),path=require('path'),crypto=require('crypto'),f=path.join(__dirname,'..','index.html');
const digital=t=>'sha256-'+crypto.createHash('sha256').update(/<script>([\s\S]*?)<\/script>/.exec(t)[1]).digest('base64');
if(require.main===module)fs.writeFileSync(f,fs.readFileSync(f,'utf8').replace(/'sha256-[^']*'/,`'${digital(fs.readFileSync(f,'utf8'))}'`));
module.exports=digital;
