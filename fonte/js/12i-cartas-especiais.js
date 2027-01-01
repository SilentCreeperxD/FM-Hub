/* ---------- Cartas especiais ----------
   TOTY, aniversário, as quatro dos selos Ultimate e a Internacional. Nada se grava ao ganhar: refaz-se dos dados.
   Guardam-se só a escolhida (campo "carta" da nota) e os grandes torneios juntos à mão ("torneios"). */
const comumUltimate="<rect x='0' y='0' width='100' height='140' fill='#1d1b26' opacity='1'/><path d='M50 46L50.0 -44.0L67.6 -42.3Z' fill='#e0525c' opacity='0.85'/><path d='M50 46L84.4 -37.1L100.0 -28.8Z' fill='#ee8a3a' opacity='0.85'/><path d='M50 46L113.6 -17.6L124.8 -4.0Z' fill='#e9c23f' opacity='0.85'/><path d='M50 46L133.1 11.6L138.3 28.4Z' fill='#57b368' opacity='0.85'/><path d='M50 46L140.0 46.0L138.3 63.6Z' fill='#35a9b5' opacity='0.85'/><path d='M50 46L133.1 80.4L124.8 96.0Z' fill='#4a7fd6' opacity='0.85'/><path d='M50 46L113.6 109.6L100.0 120.8Z' fill='#7a5fd0' opacity='0.85'/><path d='M50 46L84.4 129.1L67.6 134.3Z' fill='#c455a8' opacity='0.85'/><path d='M50 46L50.0 136.0L32.4 134.3Z' fill='#e0525c' opacity='0.85'/><path d='M50 46L15.6 129.1L-0.0 120.8Z' fill='#ee8a3a' opacity='0.85'/><path d='M50 46L-13.6 109.6L-24.8 96.0Z' fill='#e9c23f' opacity='0.85'/><path d='M50 46L-33.1 80.4L-38.3 63.6Z' fill='#57b368' opacity='0.85'/><path d='M50 46L-40.0 46.0L-38.3 28.4Z' fill='#35a9b5' opacity='0.85'/><path d='M50 46L-33.1 11.6L-24.8 -4.0Z' fill='#4a7fd6' opacity='0.85'/><path d='M50 46L-13.6 -17.6L-0.0 -28.8Z' fill='#7a5fd0' opacity='0.85'/><path d='M50 46L15.6 -37.1L32.4 -42.3Z' fill='#c455a8' opacity='0.85'/><circle cx='50' cy='46' r='43' fill='#1d1b26'/><circle cx='50' cy='46' r='40' fill='none' stroke='#e0525c' stroke-width='1.4' stroke-dasharray='31.42 219.91' transform='rotate(-90 50 46)'/><circle cx='50' cy='46' r='40' fill='none' stroke='#ee8a3a' stroke-width='1.4' stroke-dasharray='31.42 219.91' transform='rotate(-45 50 46)'/><circle cx='50' cy='46' r='40' fill='none' stroke='#e9c23f' stroke-width='1.4' stroke-dasharray='31.42 219.91' transform='rotate(0 50 46)'/><circle cx='50' cy='46' r='40' fill='none' stroke='#57b368' stroke-width='1.4' stroke-dasharray='31.42 219.91' transform='rotate(45 50 46)'/><circle cx='50' cy='46' r='40' fill='none' stroke='#35a9b5' stroke-width='1.4' stroke-dasharray='31.42 219.91' transform='rotate(90 50 46)'/><circle cx='50' cy='46' r='40' fill='none' stroke='#4a7fd6' stroke-width='1.4' stroke-dasharray='31.42 219.91' transform='rotate(135 50 46)'/><circle cx='50' cy='46' r='40' fill='none' stroke='#7a5fd0' stroke-width='1.4' stroke-dasharray='31.42 219.91' transform='rotate(180 50 46)'/><circle cx='50' cy='46' r='40' fill='none' stroke='#c455a8' stroke-width='1.4' stroke-dasharray='31.42 219.91' transform='rotate(225 50 46)'/>";
const desenhosEspeciais={
toty:"<rect x='0' y='0' width='100' height='140' fill='#0a1238' opacity='1'/><path d='M50 -12L104 30V85H-4V30Z' fill='#121f5c' opacity='1'/><path d='M-4 34L50 -6L104 34M-4 42L50 2L104 42' fill='none' stroke='#e8c56a' stroke-width='0.9' stroke-linecap='round' opacity='1' /><path d='M6 85V52M94 85V52M11 85V58M89 85V58' fill='none' stroke='#e8c56a' stroke-width='0.7' stroke-linecap='round' opacity='0.8' /><path transform='translate(11 22) scale(1)' d='M0-5L1.5-1.6 5-1.5 2.3 1 3.2 4.6 0 2.6-3.2 4.6-2.3 1-5-1.5-1.5-1.6Z' fill='#e8c56a' opacity='1'/><path transform='translate(89 22) scale(1)' d='M0-5L1.5-1.6 5-1.5 2.3 1 3.2 4.6 0 2.6-3.2 4.6-2.3 1-5-1.5-1.5-1.6Z' fill='#e8c56a' opacity='1'/><path transform='translate(8 44) scale(0.65)' d='M0-5L1.5-1.6 5-1.5 2.3 1 3.2 4.6 0 2.6-3.2 4.6-2.3 1-5-1.5-1.5-1.6Z' fill='#e8c56a' opacity='1'/><path transform='translate(92 44) scale(0.65)' d='M0-5L1.5-1.6 5-1.5 2.3 1 3.2 4.6 0 2.6-3.2 4.6-2.3 1-5-1.5-1.5-1.6Z' fill='#e8c56a' opacity='1'/><circle cx='10' cy='76' r='1.6' fill='#e8c56a'/><circle cx='7' cy='68' r='1.6' fill='#e8c56a'/><circle cx='14' cy='65' r='1.6' fill='#e8c56a'/><circle cx='86' cy='65' r='1.6' fill='#e8c56a'/><circle cx='93' cy='68' r='1.6' fill='#e8c56a'/><circle cx='90' cy='76' r='1.6' fill='#e8c56a'/>",
aniversario:"<rect x='0' y='0' width='100' height='140' fill='#e0457b' opacity='1'/><path d='M0 85L100 30V85Z' fill='#c9356a' opacity='1'/><path d='M0 4Q50 20 100 4' fill='none' stroke='#fff' stroke-width='0.6' stroke-linecap='round' opacity='1' /><path d='M1.3454545454545457 5.3884297520661155H7.745454545454546L4.545454545454546 11.888429752066116Z' fill='#ffd34d' opacity='1'/><path d='M10.436363636363634 7.768595041322314H16.836363636363636L13.636363636363635 14.268595041322314Z' fill='#4fd1c5' opacity='1'/><path d='M19.527272727272727 9.619834710743802H25.927272727272726L22.727272727272727 16.119834710743802Z' fill='#fff' opacity='1'/><path d='M28.618181818181817 10.942148760330578H35.018181818181816L31.818181818181817 17.44214876033058Z' fill='#8f7bff' opacity='1'/><path d='M37.70909090909091 11.735537190082644H44.10909090909092L40.909090909090914 18.235537190082646Z' fill='#ffd34d' opacity='1'/><path d='M46.8 12H53.2L50 18.5Z' fill='#4fd1c5' opacity='1'/><path d='M55.89090909090909 11.735537190082646H62.290909090909096L59.09090909090909 18.235537190082646Z' fill='#fff' opacity='1'/><path d='M64.98181818181817 10.942148760330578H71.38181818181818L68.18181818181817 17.44214876033058Z' fill='#8f7bff' opacity='1'/><path d='M74.07272727272726 9.619834710743802H80.47272727272727L77.27272727272727 16.119834710743802Z' fill='#ffd34d' opacity='1'/><path d='M83.16363636363636 7.768595041322314H89.56363636363636L86.36363636363636 14.268595041322314Z' fill='#4fd1c5' opacity='1'/><path d='M92.25454545454545 5.388429752066115H98.65454545454546L95.45454545454545 11.888429752066115Z' fill='#fff' opacity='1'/><rect x='8' y='30' width='2.6' height='1.5' rx='.4' fill='#ffd34d' transform='rotate(0 8 30)'/><rect x='18' y='44' width='2.6' height='1.5' rx='.4' fill='#4fd1c5' transform='rotate(37 18 44)'/><rect x='13' y='62' width='2.6' height='1.5' rx='.4' fill='#fff' transform='rotate(74 13 62)'/><rect x='30' y='9' width='2.6' height='1.5' rx='.4' fill='#8f7bff' transform='rotate(111 30 9)'/><rect x='68' y='8' width='2.6' height='1.5' rx='.4' fill='#ffd34d' transform='rotate(148 68 8)'/><rect x='92' y='48' width='2.6' height='1.5' rx='.4' fill='#4fd1c5' transform='rotate(185 92 48)'/><rect x='82' y='62' width='2.6' height='1.5' rx='.4' fill='#fff' transform='rotate(222 82 62)'/><rect x='75' y='30' width='2.6' height='1.5' rx='.4' fill='#8f7bff' transform='rotate(259 75 30)'/><rect x='6' y='8' width='2.6' height='1.5' rx='.4' fill='#fff' transform='rotate(296 6 8)'/><rect x='95' y='8' width='2.6' height='1.5' rx='.4' fill='#ffd34d' transform='rotate(333 95 8)'/><rect x='26' y='28' width='2.6' height='1.5' rx='.4' fill='#4fd1c5' transform='rotate(370 26 28)'/><rect x='88' y='74' width='2.6' height='1.5' rx='.4' fill='#8f7bff' transform='rotate(407 88 74)'/><rect x='6' y='78' width='2.6' height='1.5' rx='.4' fill='#4fd1c5' transform='rotate(444 6 78)'/><path d='M13 37q3 5 0 11t0 9' fill='none' stroke='#fff' stroke-width='0.5' stroke-linecap='round' opacity='0.8' /><ellipse cx='13' cy='30' rx='5.5' ry='7' fill='#ffd34d'/><path d='M11.5 38.6L13 36.6L14.5 38.6Z' fill='#ffd34d' opacity='1'/><path d='M22 47.25q2.25 3.75 0 8.25t0 6.75' fill='none' stroke='#fff' stroke-width='0.5' stroke-linecap='round' opacity='0.8' /><ellipse cx='22' cy='42' rx='4.125' ry='5.25' fill='#4fd1c5'/><path d='M20.875 48.45L22 46.95L23.125 48.45Z' fill='#4fd1c5' opacity='1'/><path d='M88 34q3 5 0 11t0 9' fill='none' stroke='#fff' stroke-width='0.5' stroke-linecap='round' opacity='0.8' /><ellipse cx='88' cy='27' rx='5.5' ry='7' fill='#8f7bff'/><path d='M86.5 35.6L88 33.6L89.5 35.6Z' fill='#8f7bff' opacity='1'/><rect x='79' y='68' width='16' height='10' fill='#fff' opacity='1'/><path d='M79 68H95V71q-2 3-4 0t-4 0t-4 0t-4 0Z' fill='#ffd34d' opacity='1'/><rect x='86.2' y='62' width='1.6' height='6' fill='#4fd1c5' opacity='1'/><path d='M87 57q3 3 0 5q-3-2 0-5Z' fill='#ffd34d' opacity='1'/><rect x='77' y='78' width='20' height='1.6' fill='#fff' opacity='1'/>",
triplete:comumUltimate+"<circle cx='13' cy='66' r='10' fill='#1d1b26' stroke='#f6efdf' stroke-width='1.2'/><g transform='translate(13 65) scale(0.65)' fill='#f6efdf'><path d='M-6-8H6V-4C6 1 3 4 1 4.6V7H4V10H-4V7H-1V4.6C-3 4-6 1-6-4Z'/><path d='M-6-6H-9C-9-1-7 1-4 1.5M6-6H9C9-1 7 1 4 1.5' fill='none' stroke='#f6efdf' stroke-width='1.6'/></g><circle cx='87' cy='66' r='10' fill='#1d1b26' stroke='#f6efdf' stroke-width='1.2'/><g transform='translate(87 65) scale(0.65)' fill='#f6efdf'><path d='M-6-8H6V-4C6 1 3 4 1 4.6V7H4V10H-4V7H-1V4.6C-3 4-6 1-6-4Z'/><path d='M-6-6H-9C-9-1-7 1-4 1.5M6-6H9C9-1 7 1 4 1.5' fill='none' stroke='#f6efdf' stroke-width='1.6'/></g><circle cx='87' cy='20' r='10' fill='#1d1b26' stroke='#f6efdf' stroke-width='1.2'/><g transform='translate(87 19) scale(0.65)' fill='#f6efdf'><path d='M-6-8H6V-4C6 1 3 4 1 4.6V7H4V10H-4V7H-1V4.6C-3 4-6 1-6-4Z'/><path d='M-6-6H-9C-9-1-7 1-4 1.5M6-6H9C9-1 7 1 4 1.5' fill='none' stroke='#f6efdf' stroke-width='1.6'/></g>",
threepeat:comumUltimate+"<circle cx='13' cy='66' r='10' fill='#1d1b26' stroke='#f6efdf' stroke-width='1.2'/><g transform='translate(13 66) scale(0.6)' fill='#f6efdf'><path d='M-6-8H6V-4C6 1 3 4 1 4.6V7H4V10H-4V7H-1V4.6C-3 4-6 1-6-4Z'/><path d='M-6-6H-9C-9-1-7 1-4 1.5M6-6H9C9-1 7 1 4 1.5' fill='none' stroke='#f6efdf' stroke-width='1.6'/></g><text x='13' y='66.2' font-family='Arial,sans-serif' font-weight='bold' font-size='3.4' fill='#1d1b26' text-anchor='middle'>{a}</text><circle cx='87' cy='66' r='10' fill='#1d1b26' stroke='#f6efdf' stroke-width='1.2'/><g transform='translate(87 66) scale(0.6)' fill='#f6efdf'><path d='M-6-8H6V-4C6 1 3 4 1 4.6V7H4V10H-4V7H-1V4.6C-3 4-6 1-6-4Z'/><path d='M-6-6H-9C-9-1-7 1-4 1.5M6-6H9C9-1 7 1 4 1.5' fill='none' stroke='#f6efdf' stroke-width='1.6'/></g><text x='87' y='66.2' font-family='Arial,sans-serif' font-weight='bold' font-size='3.4' fill='#1d1b26' text-anchor='middle'>{c}</text><circle cx='87' cy='20' r='10' fill='#1d1b26' stroke='#f6efdf' stroke-width='1.2'/><g transform='translate(87 20) scale(0.6)' fill='#f6efdf'><path d='M-6-8H6V-4C6 1 3 4 1 4.6V7H4V10H-4V7H-1V4.6C-3 4-6 1-6-4Z'/><path d='M-6-6H-9C-9-1-7 1-4 1.5M6-6H9C9-1 7 1 4 1.5' fill='none' stroke='#f6efdf' stroke-width='1.6'/></g><text x='87' y='20.2' font-family='Arial,sans-serif' font-weight='bold' font-size='3.4' fill='#1d1b26' text-anchor='middle'>{b}</text><path transform='translate(9 50) scale(0.8)' d='M0-5L1.5-1.6 5-1.5 2.3 1 3.2 4.6 0 2.6-3.2 4.6-2.3 1-5-1.5-1.5-1.6Z' fill='#f6efdf' opacity='1'/><path transform='translate(91 50) scale(0.8)' d='M0-5L1.5-1.6 5-1.5 2.3 1 3.2 4.6 0 2.6-3.2 4.6-2.3 1-5-1.5-1.5-1.6Z' fill='#f6efdf' opacity='1'/>",
capitao:comumUltimate+"<circle cx='13' cy='64' r='10' fill='#1d1b26' stroke='#f6efdf' stroke-width='1.2'/><path d='M17 60A5.6 5.6 0 1 0 17 68' fill='none' stroke='#f6efdf' stroke-width='2.8'/><circle cx='87' cy='64' r='10' fill='#1d1b26' stroke='#f6efdf' stroke-width='1.2'/><g transform='translate(87 63) scale(0.65)' fill='#f6efdf'><path d='M-6-8H6V-4C6 1 3 4 1 4.6V7H4V10H-4V7H-1V4.6C-3 4-6 1-6-4Z'/><path d='M-6-6H-9C-9-1-7 1-4 1.5M6-6H9C9-1 7 1 4 1.5' fill='none' stroke='#f6efdf' stroke-width='1.6'/></g><path transform='translate(87 20) scale(1.4)' d='M0-5L1.5-1.6 5-1.5 2.3 1 3.2 4.6 0 2.6-3.2 4.6-2.3 1-5-1.5-1.5-1.6Z' fill='#f6efdf' opacity='1'/><path transform='translate(13 22) scale(1.4)' d='M0-5L1.5-1.6 5-1.5 2.3 1 3.2 4.6 0 2.6-3.2 4.6-2.3 1-5-1.5-1.5-1.6Z' fill='#f6efdf' opacity='1'/>",
lenda:comumUltimate+"<path d='M3 40L6 27L10 34L13 25L16 34L20 27L23 40Z' fill='#f6efdf' opacity='1'/><rect x='3' y='41' width='20' height='2.4' fill='#f6efdf' opacity='1'/><ellipse cx='6' cy='51' rx='4' ry='1.9' fill='#f6efdf' transform='rotate(-60 6 51)'/><ellipse cx='94' cy='51' rx='4' ry='1.9' fill='#f6efdf' transform='rotate(60 94 51)'/><ellipse cx='6.55' cy='56.6' rx='4' ry='1.9' fill='#f6efdf' transform='rotate(-51 6.55 56.6)'/><ellipse cx='93.45' cy='56.6' rx='4' ry='1.9' fill='#f6efdf' transform='rotate(51 93.45 56.6)'/><ellipse cx='8.2' cy='62.2' rx='4' ry='1.9' fill='#f6efdf' transform='rotate(-42 8.2 62.2)'/><ellipse cx='91.8' cy='62.2' rx='4' ry='1.9' fill='#f6efdf' transform='rotate(42 91.8 62.2)'/><ellipse cx='10.95' cy='67.8' rx='4' ry='1.9' fill='#f6efdf' transform='rotate(-33 10.95 67.8)'/><ellipse cx='89.05' cy='67.8' rx='4' ry='1.9' fill='#f6efdf' transform='rotate(33 89.05 67.8)'/><ellipse cx='14.8' cy='73.4' rx='4' ry='1.9' fill='#f6efdf' transform='rotate(-24 14.8 73.4)'/><ellipse cx='85.2' cy='73.4' rx='4' ry='1.9' fill='#f6efdf' transform='rotate(24 85.2 73.4)'/><ellipse cx='19.75' cy='79' rx='4' ry='1.9' fill='#f6efdf' transform='rotate(-15 19.75 79)'/><ellipse cx='80.25' cy='79' rx='4' ry='1.9' fill='#f6efdf' transform='rotate(15 80.25 79)'/><circle cx='87' cy='20' r='10' fill='#1d1b26' stroke='#f6efdf' stroke-width='1.2'/><text x='87' y='23' font-family='Arial,sans-serif' font-weight='bold' font-size='8' fill='#f6efdf' text-anchor='middle'>600</text>",
};
// Os desenhos das edições de época: [cor da moldura e dos números, fundo]
const coresDeEpoca={revelacao:['#e2ff7a','#0c4a2a'],reforco:['#ffe08a','#8a2e06'],garcom:['#8ffff0','#06486b'],veterano:['#e8c9a0','#2e2018'],marcador:['#ffe27a','#8c0f2c']};
{
  const fundo=c=>`<rect x='0' y='0' width='100' height='140' fill='${c}'/>`;
  // um clarão atrás do jogador, que escurece até à cor da carta, onde ficam o nome e os números
  const clarao=(a,b,c)=>`<defs><radialGradient id='g' cx='50' cy='38' r='78' gradientUnits='userSpaceOnUse'><stop offset='0' stop-color='${a}'/><stop offset='.42' stop-color='${b}'/><stop offset='1' stop-color='${c}'/></radialGradient></defs><rect width='100' height='140' fill='url(#g)'/>`;
  const estrela=(x,y,z,c,o=1)=>`<path transform='translate(${x} ${y}) scale(${z})' d='M0-5L1.5-1.6 5-1.5 2.3 1 3.2 4.6 0 2.6-3.2 4.6-2.3 1-5-1.5-1.5-1.6Z' fill='${c}' opacity='${o*.75}'/>`;
  const raios=(c,o)=>Array.from({length:12},(_,i)=>{const p=a=>`${(50+130*Math.cos(a)).toFixed(1)} ${(40+130*Math.sin(a)).toFixed(1)}`,a=i*Math.PI/6;return`<path d='M50 40L${p(a)}L${p(a+.24)}Z' fill='${c}' opacity='${o*.65}'/>`}).join('');
  // papelinhos, sempre nos mesmos sítios
  const papeis=cores=>Array.from({length:12},(_,n)=>{const x=(n*37+9)%96,y=(n*53+5)%80;return`<rect x='${x}' y='${y}' width='3' height='1.3' rx='.4' opacity='.75' fill='${cores[n%cores.length]}' transform='rotate(${n*47%180} ${x} ${y})'/>`}).join('');
  const bola=(x,y,r,c,d)=>`<circle cx='${x}' cy='${y}' r='${r}' fill='${c}'/><path d='M${x} ${y-r*.5}l${r*.48} ${r*.35}-${r*.18} ${r*.56}h-${r*.6}l-${r*.18}-${r*.56}z' fill='${d}'/>`;
  desenhosEspeciais.reforco=clarao('#eeb93a','#cf5d1d','#7a2b0a')+raios('#fff2c0',.22)+[[11,62,1],[89,56,1],[11,44,.7],[89,38,.7]].map(([x,y,z])=>`<path transform='translate(${x} ${y}) scale(${z})' d='M-7 4L0-4L7 4M-7 13L0 5L7 13' fill='none' stroke='#fff' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round' opacity='.9'/>`).join('')+[[12,19,1.5],[88,17,1.2],[24,7,.7],[76,8,.9],[50,5,1.1]].map(([x,y,z])=>estrela(x,y,z,'#fff3b0')).join('')+papeis(['#fff','#ffe08a','#ffb04a']);
  desenhosEspeciais.veterano=fundo('#2e2018')+[0,1,2,3,4].map(i=>`<path d='M${-10+i*26} 140L${20+i*26} 0h12L${2+i*26} 140Z' fill='#4a3424' opacity='.7'/>`).join('')+[-1,1].map(s=>Array.from({length:8},(_,i)=>{const x=50+s*(42-i*i*.45),y=30+i*7;return`<ellipse cx='${x.toFixed(1)}' cy='${y}' rx='4.2' ry='1.9' fill='#e8c9a0' transform='rotate(${s*(60-i*9)} ${x.toFixed(1)} ${y})'/>`}).join('')).join('')+estrela(50,9,1.6,'#e8c9a0');
  desenhosEspeciais.garcom=clarao('#47d6c2','#127f9e','#083f5c')+raios('#d5fffa',.16)+"<path d='M-4 66Q22 8 82 20' fill='none' stroke='#fff' stroke-width='1.8' stroke-dasharray='4 3' stroke-linecap='round'/><path d='M104 76Q84 36 14 30' fill='none' stroke='#ffe27a' stroke-width='1.4' stroke-dasharray='3 3' stroke-linecap='round'/>"+bola(86,20,7.5,'#fff','#06486b')+bola(11,31,4.5,'#ffe27a','#06486b')+[[11,13,1.1],[92,48,1],[9,56,.8],[50,6,.8]].map(([x,y,z])=>estrela(x,y,z,'#fff')).join('')+papeis(['#fff','#8ffff0','#ffe27a']);
  desenhosEspeciais.revelacao=clarao('#b9dc4c','#228f4c','#0d4228')+raios('#f4ffc0',.24)+[[10,18,1.4],[90,24,1.8],[14,50,1.5],[87,56,1.1],[9,74,.9],[92,76,1.1],[29,7,.8],[72,9,1.1]].map(([x,y,z])=>estrela(x,y,z,'#fffbd0')+estrela(x,y,z*.45,'#fff')).join('')+"<path d='M-5 76Q30 46 55 56T108 20' fill='none' stroke='#fff' stroke-width='1.2' opacity='.8'/>"+papeis(['#fff','#e2ff7a','#5cf0c0']);
  desenhosEspeciais.marcador=clarao('#e68a45','#b81f42','#751027')+raios('#ffd9a0',.18)+Array.from({length:11},(_,i)=>`<path d='M${i*10} 0V88M0 ${i*9}H100' stroke='#fff' stroke-width='.35' opacity='.28' fill='none'/>`).join('')+"<path d='M4 88V6H96V88' fill='none' stroke='#fff' stroke-width='2'/><path d='M50 66L73 27M50 66L86 40M50 66L64 18' stroke='#ffe27a' stroke-width='1.3' stroke-linecap='round' opacity='.85'/>"+bola(83,21,9,'#fff','#8c0f2c')+estrela(13,17,1.6,'#ffe27a')+estrela(10,46,.9,'#ffe27a')+estrela(91,52,1.1,'#ffe27a')+papeis(['#fff','#ffe27a','#ffb04a']);
}
const bandeirasCarta={"POR":["#ff0000","#006600"],"ITA":["#009244","#ffffff","#d22935"],"ESP":["#ad131b","#f2bf00"],"MEX":["#d10f25","#006846","#ffffff"],"BRA":["#1e9f42","#f8e600","#2949a6"],"ARG":["#72abe1","#ffffff"],"GER":["#000000","#e30000","#ffcd00"],"BEL":["#000000","#ffd805","#f8162e"],"URU":["#ffffff","#0039ac"],"TUR":["#e80816"],"ENG":["#ffffff","#d10f23"],"SRB":["#ffffff","#c9353b","#0a4077"],"CIV":["#ff8200","#ffffff","#009a43"],"POL":["#ffffff","#e0123c"],"NOR":["#be0a2f","#00205e","#ffffff"],"NED":["#b31a28","#ffffff","#1f458e"],"AUT":["#cc0e2e","#ffffff"],"FRA":["#ffffff","#d10f25","#002655"],"COL":["#ffcc00","#002f8a","#cc0e2e"],"CRO":["#ff0000","#15159a","#ffffff"],"DEN":["#cc0e2e","#ffffff"],"SWE":["#005295","#fecb00"],"SUI":["#ff0000","#ffffff"],"SCO":["#0064bf","#ffffff"],"WAL":["#ffffff","#00ac35","#d60e34"],"NIR":["#ffffff","#d10000"],"IRL":["#129c5f","#ffffff","#ff873b"],"CZE":["#ffffff","#db1218","#0f4480"],"SVK":["#f31923","#ffffff","#084da5"],"SVN":["#0000c5","#da0000","#ffffff"],"HUN":["#d12838","#ffffff","#44704e"],"ROU":["#002b80","#fdd00f","#d10f25"],"BUL":["#ffffff","#00976e","#db240e"],"GRE":["#095eb1","#ffffff"],"UKR":["#0057bc","#ffd700"],"RUS":["#ffffff","#0039aa","#da291b"],"FIN":["#ffffff","#002e6e"],"ISL":["#003899","#db2626","#ffffff"],"BIH":["#00009e","#ffcc00"],"MNE":["#c70107","#d4ae37"],"MKD":["#d70000","#ffe600"],"ALB":["#ff0000","#020000"],"KOS":["#2349a8","#d1a64c"],"GEO":["#ffffff","#ff0000"],"ARM":["#de0010","#0033a2","#f4a600"],"ISR":["#ffffff","#0038bb"],"LUX":["#f22638","#ffffff","#00a1e1"],"CHI":["#da291b","#ffffff","#0039aa"],"PAR":["#da291b","#0039ac","#ffffff"],"PER":["#dc0e22","#ffffff"],"ECU":["#ffe800","#df000e","#001491"],"VEN":["#ffcc00","#d3132a","#002480"],"BOL":["#da291b","#007934","#ffdf00"],"USA":["#ffffff","#bf3c42","#182e5d"],"CAN":["#da291b","#ffffff"],"CRC":["#00148b","#ffffff","#de281a"],"PAN":["#ffffff","#de1017","#062258"],"HON":["#0b3a9c","#ffffff"],"JAM":["#ffb716","#000000","#007749"],"JPN":["#ffffff","#c0002b"],"KOR":["#ffffff","#010101","#0047a3"],"AUS":["#001f6b","#ffffff","#ea0029"],"CHN":["#f31923"],"IRN":["#ffffff","#df0000","#1e9f3e"],"KSA":["#145d30","#fdfffd"],"MAR":["#c4252b"],"ALG":["#ffffff","#006232"],"TUN":["#ed0013","#ffffff"],"EGY":["#d10f25","#000000","#ffffff"],"SEN":["#00853d","#e71921","#fcee3c"],"NGA":["#008851","#ffffff"],"GHA":["#d10f25","#006b3d","#fdd00f"],"CMR":["#fdd00f","#007a5c","#d10f25"],"MLI":["#10b635","#fdd00f","#d10f25"],"GUI":["#d10f25","#fdd00f","#00955e"],"GNB":["#fdd00f","#009f46","#d10f25"],"CPV":["#061875","#ffffff","#e23727"],"ANG":["#d1072e","#000000"],"MOZ":["#fce100","#007268","#d60e34"],"STP":["#0fad26","#ffcd00","#d60e34"],"COD":["#007eff","#d20e20","#f7d511"],"CGO":["#009836","#e0221e","#ffd000"],"GAB":["#009f5f","#fdd00f","#3874c5"],"BFA":["#009f46","#f3292b"],"TOG":["#006b4d","#ffcd00","#d60e34"],"BEN":["#00884f","#fdd00f","#ed0f2c"],"GAM":["#d10f25","#387824","#0a1c8f"],"RSA":["#007847","#e5372b","#000a8f"],"ZAM":["#168b00","#f07d00","#000000"],"EQG":["#3b9a00","#e71f17","#ffffff"],"CUW":["#002b80","#f8e80c"],"SUR":["#357e3d","#b8092b","#ffffff"]};
const iris8=['#e0525c','#ee8a3a','#e9c23f','#57b368','#35a9b5','#4a7fd6','#7a5fd0','#c455a8'];
const riscas=l=>`linear-gradient(135deg,${l.map((c,i)=>`${c} ${i*100/l.length}% ${(i+1)*100/l.length}%`).join(',')})`;
const nomesEspeciais={toty:'Equipa do Ano',aniversario:'Aniversário',triplete:'Triplete',threepeat:'Three-Peat',capitao:'Capitão Eterno',lenda:'Lenda do Clube',internacional:'Internacional',goat:'GOAT',revelacao:'Revelação',reforco:'Reforço do Ano',garcom:'Melhor Assistente',veterano:'Veterano',marcador:'Melhor Marcador'};
// As que se ganham numa época e não repetem nenhum selo; mostram os números dessa época
const edicoesDeEpoca=['marcador','garcom','revelacao','reforco','veterano'];
// como a Equipa do Ano, estas valem só na época a seguir e passam para quem ganhar depois; a de Veterano fica
const edicoesQueRodam=['marcador','garcom','revelacao','reforco'];
// o cronómetro das que só duram uma época (a Equipa do Ano também): explica ao tocar
const relogio='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="14" r="7.5"/><path d="M12 14V10M9.500 3h5M12 3v3.500M18 8l1.500-1.500"/></svg>';
function botaoValidade(k,classe){
  if(k!=='toty'&&!edicoesQueRodam.includes(k))return false;
  const b=el('button',{type:'button',className:'sec validade '+classe,title:'Dura só esta época',ariaLabel:'Dura só esta época: '+nomesEspeciais[k]});
  b.innerHTML=relogio;
  b.onclick=e=>{e.stopPropagation();
    const d=janela('Dura só esta época','folha-stamp');
    d.append(el('button',{type:'button',className:'icone fechar-s',ariaLabel:'Fechar',textContent:'✕',onclick:()=>d.close()}),el('h2',{textContent:nomesEspeciais[k]}),
      el('p',{textContent:`Esta edição dura só a época de ${epocaDoAno(anoEpoca())}. No fim é renovada e passa para quem a ganhar.`}));
    abrirJanela(d);
  };
  return b;
}
let epocasCalculadas=null;
// Map id -> Map edição -> ano em que acaba a época mais recente que a valeu
function edicoesGanhas(){
  if(epocasCalculadas)return epocasCalculadas;
  const assistentes=new Map(),marcadores=new Map(),m=new Map();
  for(const[a,l]of epocasDoClube()){if(a>=anoEpoca())continue;for(const[k,onde]of[['assist',assistentes],['golos',marcadores]]){const max=Math.max(0,...l.map(y=>y.x[k]||0));if(max)onde.set(a,new Set(l.filter(y=>y.x[k]===max).map(y=>y.j.id)))}}
  for(const j of deSempre()){
    const q=conquistas(j),g=new Map(),nasceu=+nascimentoDe(j)?.input.match(/\d{4}/)[0]||0,dar=(k,a)=>{if(!edicoesQueRodam.includes(k)||a===anoEpoca()-1)g.set(k,Math.max(a+1,g.get(k)||0))};
    for(const x of q.casa){
      const a=anoDe(x.ano);if(!a||a>=anoEpoca()||!(x.jogos>0))continue;
      // a idade com que começou a época
      if(nasceu&&a-nasceu>=33&&x.jogos>=20)dar('veterano',a);
      if(assistentes.get(a)?.has(j.id))dar('garcom',a);
      if(marcadores.get(a)?.has(j.id))dar('marcador',a);
    }
    m.set(j.id,g);
  }
  for(const[k,de]of[['revelacao',revelacaoDe],['reforco',reforcoDe]]){const y=de(anoEpoca()-1);if(y)m.get(y.j.id)?.set(k,anoEpoca())}
  return epocasCalculadas=m;
}
// Revelação e Reforço: um só de cada por época. Entre quem chega ao clube nessa época e faz 20 jogos, a melhor média
function melhorChegada(a,serve){
  return deSempre().map(j=>{const q=conquistas(j),x=q.casa.find(x=>anoDe(x.ano)===a);
    return x&&x.jogos>=20&&x.nota>0&&q.anos[0]===a&&!q.casa.some(c=>anoDe(c.ano)<a&&c.jogos>0)&&serve(j,q)&&{j,x,q}}).filter(Boolean)
    .sort((x,y)=>y.x.nota-x.x.nota||y.x.jogos-x.x.jogos||nomeDe(x.j).localeCompare(nomeDe(y.j),'pt'))[0];
}
// a idade é a do início da época
const revelacaoDe=a=>melhorChegada(a,j=>{const n=+nascimentoDe(j)?.input.match(/\d{4}/)[0];return n&&a-n<=21});
// veio de fora: a primeira época no clube não é a primeira da carreira
const reforcoDe=a=>melhorChegada(a,(j,q)=>!daAcademia(q)&&Math.min(...q.linhas.map(x=>anoDe(x.ano)).filter(Boolean),...q.anos)<a);
const edicoesDe=id=>edicoesGanhas().get(id)||new Map();
const grandesTorneios=['Mundial','Europeu','Copa América','CAN','Taça Asiática','Gold Cup'];
// Onde está o emblema na bandeira (fração da largura): o jogador encosta à direita para ele ficar à vista
const comEmblema={POR:.4,ESP:.33,BRA:.5,MEX:.5,WAL:.5,CRO:.5,SRB:.4,SVK:.33,SVN:.3,MNE:.5,ALB:.5,JPN:.5,CAN:.5,KOR:.5,MKD:.5,BIH:.55,KOS:.5,ANG:.5,MOZ:.2,ARG:.5,ECU:.5,BOL:.5,PAR:.5};
/* ---- quem tem direito a quê ---- */
let totyCalculado=null;
// A TOTY é da equipa do ano da liga, lida do save (um prémio "Equipa do Ano…", com o ano em que a época acaba). Dura uma época
function totys(){
  if(totyCalculado)return totyCalculado;
  const m=new Map();
  for(const j of deSempre())for(const[ano,nome,lugar]of premiosDe(j)){
    const a=ano-1;if(lugar!==1||!nome.startsWith('Equipa do Ano')||a<anoEpoca()-1)continue;
    (m.get(j.id)||m.set(j.id,new Map()).get(j.id)).set(a,conquistas(j).casa.find(x=>anoDe(x.ano)===a)||{});
  }
  return totyCalculado=m;
}
const nascimentoDe=j=>(j.campos['Data Nasc.']||prints.get(j.id)?.dados?.Nascimento||'').match(/(\d{1,2})\/(\d{1,2})\/\d{4}/);
// Pelo relógio do aparelho; quem nasceu a 29/2 festeja a 28 nos outros anos
function fazAnos(j,d=new Date()){
  const m=nascimentoDe(j);if(!m)return false;
  let dia=+m[1];const mes=+m[2];if(dia===29&&mes===2&&new Date(d.getFullYear(),1,29).getDate()!==29)dia=28;
  return d.getDate()===dia&&d.getMonth()+1===mes;
}
const internacionalizacoes=j=>parseInt(j.campos['Internacionalizações'])||parseInt(prints.get(j.id)?.dados?.['Selecção'])||0;
// Os lidos do save (só os que jogou), os juntos à mão e os títulos de seleção já registados na ficha GOAT, sem repetir
const torneiosDe=id=>[...new Map([...(prints.get(id)?.torneios||[]).filter(t=>t.jogos>0).map(t=>({n:t.nome,a:String(t.ano)})),...notas.get(id)?.torneios||[],
  ...(notas.get(id)?.selecao||[]).filter(x=>x.t!=='sel').map(x=>({n:x.t==='mundial'?'Mundial':'Continental',a:x.a}))].map(t=>[t.n+t.a,t])).values()].sort((a,b)=>a.a.localeCompare(b.a));
function especiaisDe(j){
  const g=stampsDe(j.id);
  return[totys().has(j.id)&&'toty',...['triplete','threepeat','capitao','lenda'].filter(k=>g.has(k)),...edicoesDeEpoca.filter(k=>edicoesDe(j.id).has(k)),torneiosDe(j.id).length>0&&'internacional',lugarGoat(j)&&'goat'].filter(Boolean);
}
// A de aniversário entra sozinha no dia; as outras são as que escolheres
function especialDaCarta(j){
  if(fazAnos(j))return'aniversario';
  const k=notas.get(j.id)?.carta;return k&&especiaisDe(j).includes(k)?k:'';
}
/* ---- vestir a carta ---- */
const canais=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const escurecer=(h,f)=>'#'+canais(h).map(v=>Math.round(v*f).toString(16).padStart(2,'0')).join('');
const brilho=h=>canais(h).reduce((s,v,n)=>s+v*[.21,.72,.07][n],0),viveza=h=>Math.max(...canais(h))-Math.min(...canais(h));
const fundosEspeciais=new Map();
function fundoEspecial(chave,svg){
  if(!fundosEspeciais.has(chave))fundosEspeciais.set(chave,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='1000' height='1400' viewBox='0 0 100 140'>${svg()}</svg>`));
  return el('img',{src:fundosEspeciais.get(chave),alt:'',className:'esp-fundo'});
}
// A moldura escolhida fica por cima de qualquer edição: a edição dá o fundo, a moldura dá o contorno
function vestirEspecial(carta,j,q,k,moldura){
  if(moldura)carta.classList.add('com-moldura');
  if(k==='goat'){vestirGoat(carta,j,lugarGoat(j));if(moldura)carta.style.removeProperty('--liga');return carta}
  const dentro=carta.querySelector('.dentro'),gr=areaDe(j)==='GR',id=j.id,g=stampsDe(id);
  // só as edições de uma época trocam os números: os dessa época
  let epoca,m,base,liga,fundo;
  carta.classList.add('especial','esp-'+k);
  if(k==='toty'){
    const[a,x]=[...totys().get(id)].sort((p,q)=>q[0]-p[0])[0];if(x.jogos!=null)epoca=x;m='#e8c56a';base='#0a1238';carta.title='Equipa do Ano '+epocaDoAno(a);
  }else if(k==='aniversario'){
    m='#ffd34d';base='#7a1f5c';
  }else if(k==='internacional'){
    const pais=codigoPais(j),cores=bandeirasCarta[pais]||['#2d3d6c','#d6d6d6'];
    // a cor mais clara fica nos números
    m=[...cores].sort((a,b)=>brilho(b)-brilho(a))[0];if(brilho(m)<120)m='#d6d6d6';
    ({camadas:fundo,fundo:base,liga}=vestirBandeira(carta,pais));
  }else if(coresDeEpoca[k]){
    [m,base]=coresDeEpoca[k];
    epoca=q.casa.find(x=>anoDe(x.ano)===edicoesDe(id).get(k)-1);
  }else{
    m='#f6efdf';base='#1d1b26';liga=riscas(iris8);
    if(k==='triplete')epoca=q.casa.find(x=>anoDe(x.ano)===g.get(k)-1);
    if(k==='threepeat'){
      const fim=g.get(k);
      fundo=fundoEspecial(k+fim,()=>desenhosEspeciais[k].replace('{a}',String(fim-2).slice(2)).replace('{b}',String(fim-1).slice(2)).replace('{c}',String(fim).slice(2)));
    }
  }
  if(k!=='internacional')fundo??=fundoEspecial(k,()=>desenhosEspeciais[k]);
  for(const[p,v]of[['--m',m],['--base',base],!moldura&&['--liga',liga||`linear-gradient(${m},${m})`]].filter(Boolean))carta.style.setProperty(p,v);
  if(fundo)dentro.prepend(...[fundo].flat());
  carta.querySelector('.nivel').textContent=nomesEspeciais[k];
  carta.querySelector('.losangos').textContent='';
  if(epoca)carta.querySelector('.dados-c').replaceChildren(...statsFrente(epoca,gr));
  carta.querySelector('.meta-c')?.remove();
  return carta;
}
/* ---- escolher, na carta grande: moldura e tema ---- */
const guardarNaCarta=async(id,x,depois)=>{await gravar([],[],[{...notas.get(id),id,texto:notas.get(id)?.texto||'',quando:Date.now(),...x}]);await mostrar();depois?.()};
const nomesTema={nenhum:'Sem sazonal',natal:'Natal',anonovo:'Passagem de Ano',carnaval:'Carnaval',halloween:'Halloween',pascoa:'Páscoa',santos:'Santos Populares',verao:'Verão'};
function amostraEspecial(j,k){
  if(k==='internacional'){const p=codigoPais(j);return quadrado('amostra',bandeirasCarta[p]?el('img',{src:'bandeiras/'+p+'.webp',alt:''}):'★')}
  if(k==='goat')return quadrado('amostra goat-amostra','G');
  if(!desenhosEspeciais[k])return quadrado('amostra','★');
  const e=fundoEspecial(k+'-amostra',()=>desenhosEspeciais[k].replace(/\{[abc]\}/g,''));e.className='';
  return quadrado('amostra',e);
}
// As edições, pela ordem da fila (a de Bola de Ouro entra à parte, porque não se escolhe como as outras)
let verBloqueadas=false;
const edicoes=['toty','triplete','threepeat','capitao','lenda','internacional','goat',...edicoesDeEpoca];
function escolhasNoCartao(id,depois){
  const j=pessoa(id),q=conquistas(j),hoje=fazAnos(j),especial=especialDaCarta(j),temBola=q.bolas.length>0,bola=temBola&&!especial&&notas.get(id)?.carta!=='nenhuma',edicao=!!especial||bola;
  const quadradoEscolha=(nome,cont,marcado,parado,escolher)=>el('button',{type:'button',className:'chip-q',title:nome,ariaLabel:nome,ariaPressed:String(!!marcado),disabled:!!parado&&!marcado,onclick:escolher},cont);
  const grupo=(nome,...l)=>el('fieldset',{className:'escolha-carta'},el('legend',{textContent:nome}),el('div',{},...l));
  // a quem tem Bola de Ouro, ficar sem edição é uma escolha; aos outros é o normal
  const semEdicao=temBola?'nenhuma':'';
  // a moldura junta-se a qualquer edição; com uma edição, a escolha repetida (ou "da edição") volta ao contorno dela
  const propria=!!especial,escolhida=molduraDaCarta(j,q);
  const porMoldura=k=>guardarNaCarta(id,{moldura:propria?(k===escolhida?'':k):k===q.nivel[0]?'':k},depois);
  const daEdicao=propria&&quadradoEscolha('Moldura da edição',quadrado('sem-tema'),!escolhida,false,()=>guardarNaCarta(id,{moldura:''},depois));
  const metais=[...molduras].reverse().map(n=>{
    const[classe,,jogos]=n,ganha=molduras.indexOf(n)>=molduras.indexOf(q.nivel);
    return quadradoEscolha(jogos?`Moldura dos ${jogos} jogos`:'Moldura normal',quadrado('cor-m m-'+classe),(propria?escolhida:escolhida||q.nivel[0])===classe,!ganha,
      ()=>porMoldura(classe));
  });
  const ganhas=especiaisDe(j);
  const fila=[hoje&&quadradoEscolha(nomesEspeciais.aniversario,amostraEspecial(j,'aniversario'),true),
    quadradoEscolha('Sem edição',quadrado('sem-tema'),!edicao,hoje,()=>guardarNaCarta(id,{carta:semEdicao},depois)),
    ...edicoes.map(k=>quadradoEscolha(nomesEspeciais[k],amostraEspecial(j,k),especial===k,hoje||!ganhas.includes(k),()=>guardarNaCarta(id,{carta:k},depois))),
    quadradoEscolha('Bola de Ouro',quadrado('amostra de-ouro','★'),bola,hoje||!temBola,()=>guardarNaCarta(id,{carta:''},depois))].filter(Boolean);
  const feitos=extrasDe(j,q);
  const deFeito=moldurasExtra.map(([k,nome,como])=>quadradoEscolha(`${nome}: ${como}`,quadrado('cor-m m-mx-'+k),escolhida===k,!feitos.some(x=>x[0]===k),
    ()=>porMoldura(k)));
  // uma edição tem desenho próprio: não leva sazonal
  const epoca=epocaUI(),tema=edicao?'':temaDaCarta(j)||'nenhum';
  const sazonais=Object.entries(nomesTema).filter(([k])=>k!=='santos'||emPortugal()).map(([k,nome])=>quadradoEscolha(nome,k==='nenhum'?quadrado('sem-tema'):quadrado('amostra',Object.assign(imagemTema(k,0),{className:''})),tema===k,edicao||k!=='nenhum'&&k!==epoca,
    ()=>guardarNaCarta(id,{tema:k==='nenhum'?k:''},depois)));
  // quem já saiu fica como está: não há nada para escolher na carta
  if(jaSaiu(j))return[];
  // as que ainda não são dele ficam escondidas até se pedir para as ver (no aniversário ficam todas paradas: não se esconde nada)
  const tem=b=>hoje||!b.disabled,todas=[...metais,...deFeito,...fila,...sazonais],faltam=todas.filter(b=>!tem(b)).length;
  const ver=faltam>0&&el('button',{type:'button',className:'sec ver-bloqueadas',ariaPressed:String(verBloqueadas),onclick:()=>{verBloqueadas=!verBloqueadas;depois?.()}},
    icone(verBloqueadas?'aberto':'fechado'),verBloqueadas?'Esconder bloqueadas':`Ver bloqueadas (${faltam})`);
  const so=l=>verBloqueadas?l:l.filter(tem);
  return[grupo('Moldura',...so([daEdicao,...metais,...deFeito].filter(Boolean))),grupo('Edição',...so(fila)),so(sazonais).length>0&&grupo('Sazonal',...so(sazonais)),ver].filter(Boolean);
}
// Os torneios de seleção juntam-se nos registos do jogador
function torneiosNoRegisto(id,depois){
  const j=pessoa(id);if(!internacionalizacoes(j))return[];
  const minhas=notas.get(id)?.torneios||[],n=el('select',{ariaLabel:'Grande torneio'},...grandesTorneios.map(t=>new Option(t,t))),a=el('input',{type:'number',inputMode:'numeric',placeholder:ultimaData.slice(0,4),ariaLabel:'Ano do torneio'}),erro=el('small',{className:'mau',role:'alert'});
  const f=el('form',{className:'goat-selecao'},n,a,el('button',{className:'sec',textContent:'Juntar'}));
  f.onsubmit=e=>{
    e.preventDefault();const ano=a.value.trim(),max=String(+ultimaData.slice(0,4)+1);
    if(!/^\d{4}$/.test(ano)||ano<'1950'||ano>max)return void(erro.textContent=`Escreve um ano com quatro algarismos, até ${max}.`);
    if(minhas.some(x=>x.n===n.value&&x.a===ano))return void(erro.textContent='Esse torneio já está registado.');
    guardarNaCarta(id,{torneios:[...minhas,{n:n.value,a:ano}]},depois);
  };
  return[el('details',{className:'torneios-c'},el('summary',{textContent:'Grandes torneios pela seleção'}),vazio('O FM HUB Sync lê os torneios recentes do save. Junta aqui os mais antigos.'),
    minhas.length>0&&el('ul',{className:'mov'},...minhas.map(x=>el('li',{},el('span',{className:'quem'},el('strong',{textContent:`${x.n} ${x.a}`})),el('button',{type:'button',className:'icone',title:'Apagar',ariaLabel:`Apagar ${x.n} ${x.a}`,onclick:()=>guardarNaCarta(id,{torneios:minhas.filter(y=>y!==x)},depois)},icone('lixo'))))),f,erro)];
}
