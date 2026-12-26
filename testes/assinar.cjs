// Impressão digital do script, para a política de segurança da página. Usada por montar.cjs.
const crypto=require('crypto');
module.exports=t=>'sha256-'+crypto.createHash('sha256').update(/<script>([\s\S]*?)<\/script>/.exec(t)[1]).digest('base64');
