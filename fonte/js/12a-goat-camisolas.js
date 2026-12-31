/* ---------- Camisolas das lendas GOAT ----------
   Os jogadores reais não levam cara: vão de camisola, vista de costas, com o nome e o número por que são lembrados.
   Só cores e número: sem emblema, marca ou patrocinador. Antes de haver números, vai o da posição em campo. */
const goatKits={ // [corpo, riscas, mangas, gola e punhos, letras, contorno das letras]
  arg:['#8fc7ee','#fff','','#16213d','#16213d','#fff'],por:['#c8102e','','','#0a6b3b','#f5d547','#5a0712'],bra:['#f7d117','','','#0b7a3e','#0b7a3e','#fff'],
  hol:['#f36c21','','','#fff','#111','#fff'],ale:['#f4f5f7','','','#111','#111','#fff'],fra:['#1f3a93','','','#fff','#fff','#c8102e'],
  ita:['#1b62c4','','','#fff','#fff','#0d2f63'],ing:['#f4f5f7','','','#1d2a5c','#1d2a5c','#fff'],esp:['#c8102e','','','#f7d117','#f7d117','#5a0712'],
  uru:['#6cace4','','','#111','#111','#fff'],ger:['#17191d','','','#7d838c','#fff','#000'],ita1:['#7d838c','','','#17191d','#fff','#17191d'],
  branco:['#f4f5f7','','','#c9a24a','#1d2430','#fff'],vermelho:['#c8102e','','','#fff','#fff','#6d0716'],mangas:['#c8102e','','#f4f5f7','#f4f5f7','#fff','#6d0716'],
  blaugrana:['#154284','#a50044','','#154284','#ffd34d','#3d0019'],rossonero:['#c8102e','#17191d','','#17191d','#fff','#000'],
  bianconero:['#f4f5f7','#17191d','','#17191d','#ffd34d','#17191d'],nerazzurro:['#1356a8','#111','','#111','#fff','#000'],
  azul:['#17418f','','','#fff','#fff','#0b1f45'],ceu:['#7ec3ee','','','#fff','#fff','#17406b'],grena:['#7a1f2e','','','#fff','#fff','#3d0d16'],
  verde:['#0a7a43','','','#fff','#fff','#04391f'],amarelo:['#f7d117','','','#111','#111','#fff']};
const goatCamisolas={ // nome na lista: [número, camisola, nome nas costas]
  "Messi":[10,'arg'],"Cristiano Ronaldo":[7,'por','Ronaldo'],"Pelé":[10,'bra'],"Maradona":[10,'arg'],"Cruyff":[14,'hol'],"Beckenbauer":[5,'ale'],
  "Ronaldo Nazário":[9,'bra','Ronaldo'],"Zidane":[10,'fra'],"Di Stéfano":[9,'branco'],"Garrincha":[7,'bra'],"Platini":[10,'fra'],"Puskás":[10,'branco'],
  "Gerd Müller":[13,'ale','Müller'],"Maldini":[3,'rossonero'],"Eusébio":[13,'por'],"Van Basten":[9,'rossonero'],"George Best":[7,'vermelho','Best'],"Zico":[10,'bra'],
  "Bobby Charlton":[9,'vermelho','Charlton'],"Ronaldinho":[10,'blaugrana'],"Iniesta":[8,'blaugrana'],"Matthäus":[10,'ale'],"Xavi":[6,'blaugrana'],
  "Roberto Baggio":[10,'ita','Baggio'],"Franco Baresi":[6,'rossonero','Baresi'],"Gullit":[10,'rossonero'],"Yashin":[1,'ger'],"Henry":[14,'mangas'],"Romário":[11,'bra'],
  "Bobby Moore":[6,'ing','Moore'],"Modrić":[10,'branco'],"Neymar":[10,'bra'],"Weah":[9,'rossonero'],"Kaká":[22,'rossonero'],"Buffon":[1,'ger'],"Sócrates":[8,'bra'],
  "Lewandowski":[9,'vermelho'],"Matthews":[7,'ing'],"Kopa":[7,'branco'],"Jairzinho":[7,'bra'],"Rivera":[10,'rossonero'],"Cafu":[2,'bra'],"Dalglish":[7,'vermelho'],
  "Rooney":[10,'vermelho'],"Mbappé":[10,'fra'],"John Charles":[9,'bianconero','Charles'],"Keegan":[7,'vermelho'],"Neuer":[1,'amarelo'],"Meazza":[9,'nerazzurro'],
  "Rivaldo":[10,'blaugrana'],"Rummenigge":[11,'ale'],"Stoichkov":[8,'blaugrana'],"Bergkamp":[10,'mangas'],"Luis Suárez":[9,'blaugrana','Suárez'],
  "Luis Suárez Miramontes":[10,'nerazzurro','Suárez'],"Sindelar":[9,'branco'],"Denis Law":[10,'vermelho','Law'],"Casillas":[1,'verde'],"Nordahl":[9,'rossonero'],
  "Ibrahimović":[10,'rossonero'],"Hugo Sánchez":[9,'branco','Sánchez'],"Drogba":[11,'azul'],"Eto'o":[9,'blaugrana'],"Didi":[8,'bra'],"Beckham":[7,'vermelho'],
  "Gerrard":[8,'vermelho'],"Lampard":[8,'azul'],"Carlos Alberto":[4,'bra'],"Schiaffino":[10,'uru'],"Fritz Walter":[16,'ale','Walter'],"Roy Keane":[16,'vermelho','Keane'],
  "Kocsis":[8,'vermelho'],"Roberto Carlos":[3,'branco'],"Sergio Ramos":[4,'branco','Ramos'],"Neeskens":[13,'hol'],"Moreno":[10,'mangas'],"Gento":[11,'branco'],
  "Andrade":[4,'uru'],"Pirlo":[21,'ita'],"Valentino Mazzola":[10,'grena','Mazzola'],"Michael Laudrup":[10,'vermelho','Laudrup'],"Ronald Koeman":[4,'blaugrana','Koeman'],
  "Benzema":[9,'branco'],"Netzer":[10,'ale'],"Salah":[11,'vermelho'],"De Bruyne":[17,'ceu'],"Haaland":[9,'ceu'],"Scirea":[6,'bianconero'],"Raúl":[7,'branco'],
  "Zoff":[1,'ita1'],"Figo":[7,'por'],"Passarella":[19,'arg'],"Scholes":[18,'vermelho'],"Giggs":[11,'vermelho'],"Greaves":[8,'ing'],"Vieira":[4,'mangas'],
  "Seedorf":[10,'rossonero'],"Dani Alves":[2,'blaugrana'],"Lahm":[21,'vermelho'],"Puyol":[5,'blaugrana']};
const camisolasFeitas=new Map();
function camisolaGoat(nome){
  if(camisolasFeitas.has(nome))return camisolasFeitas.get(nome);
  const[num,kit,costas=nome]=goatCamisolas[nome]||['','branco'],[cor,risca,manga,gola,letra,contorno]=goatKits[kit];
  // ombros descaídos, mangas curtas, cintura ligeiramente justa, bainha redonda
  const corpo='M37 6Q50 12 63 6L74 9.5C79 11 83 14 86 19L97 37Q98 39 96 40L83 47Q81 48 80 46L75 37C74 50 74 62 76 84Q76.5 87 73 87.6Q50 91 27 87.6Q23.5 87 24 84C26 62 26 50 25 37L20 46Q19 48 17 47L4 40Q2 39 3 37L14 19C17 14 21 11 26 9.5Z';
  const texto=(y,f,t,w,x='')=>`<text x='50' y='${y}' text-anchor='middle' font-family='Arial Black,Arial,sans-serif' font-weight='900' font-size='${f}' fill='${letra}' stroke='${contorno}' stroke-width='${w}' paint-order='stroke'${x}>${t}</text>`;
  const n=costas.toUpperCase().replace(/&/g,'&amp;');
  let s=`<defs><clipPath id='c'><path d='${corpo}'/></clipPath><linearGradient id='l'><stop offset='0' stop-opacity='.28'/><stop offset='.28' stop-opacity='0'/><stop offset='.5' stop-color='#fff' stop-opacity='.07'/><stop offset='.72' stop-opacity='0'/><stop offset='1' stop-opacity='.28'/></linearGradient></defs>`
    +`<path d='${corpo}' opacity='.35' transform='translate(1 2)'/><g clip-path='url(#c)'><rect width='100' height='100' fill='${cor}'/>`;
  if(risca)for(const x of[29.5,46,62.5])s+=`<rect x='${x}' width='8' height='100' fill='${risca}'/>`;
  if(manga)s+=`<path d='M34 4Q29 20 25 37L18 55L-5 45L10 8ZM66 4Q71 20 75 37L82 55L105 45L90 8Z' fill='${manga}'/>`;
  s+=`<rect width='100' height='100' fill='url(#l)'/><path d='M26 14Q27 28 25 37M74 14Q73 28 75 37' fill='none' stroke='#000' stroke-opacity='.22' stroke-width='.8'/>`
    +`<path d='M1 36L19 46.5M99 36L81 46.5' fill='none' stroke='${gola}' stroke-width='5'/></g><path d='${corpo}' fill='none' stroke='#000' stroke-opacity='.35' stroke-width='.8' stroke-linejoin='round'/>`
    +`<path d='M37 6Q50 12 63 6' fill='none' stroke='${gola}' stroke-width='3.6' stroke-linecap='round'/>`
    +texto(28,n.length>7?7.6:9,n,1.2,n.length>7?" textLength='44' lengthAdjust='spacingAndGlyphs'":'')+texto(63,35,num,1.6);
  const uri='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='500' height='460' viewBox='0 0 100 92'>${s}</svg>`);
  camisolasFeitas.set(nome,uri);return uri;
}
const imgCamisola=(nome,classe)=>el('img',{src:camisolaGoat(nome),alt:'',className:classe});
