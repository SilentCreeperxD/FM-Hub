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
lenda:comumUltimate+"<path d='M3 40L6 27L10 34L13 25L16 34L20 27L23 40Z' fill='#f6efdf' opacity='1'/><rect x='3' y='41' width='20' height='2.4' fill='#f6efdf' opacity='1'/><ellipse cx='6' cy='51' rx='4' ry='1.9' fill='#f6efdf' transform='rotate(-60 6 51)'/><ellipse cx='94' cy='51' rx='4' ry='1.9' fill='#f6efdf' transform='rotate(60 94 51)'/><ellipse cx='6.55' cy='56.6' rx='4' ry='1.9' fill='#f6efdf' transform='rotate(-51 6.55 56.6)'/><ellipse cx='93.45' cy='56.6' rx='4' ry='1.9' fill='#f6efdf' transform='rotate(51 93.45 56.6)'/><ellipse cx='8.2' cy='62.2' rx='4' ry='1.9' fill='#f6efdf' transform='rotate(-42 8.2 62.2)'/><ellipse cx='91.8' cy='62.2' rx='4' ry='1.9' fill='#f6efdf' transform='rotate(42 91.8 62.2)'/><ellipse cx='10.95' cy='67.8' rx='4' ry='1.9' fill='#f6efdf' transform='rotate(-33 10.95 67.8)'/><ellipse cx='89.05' cy='67.8' rx='4' ry='1.9' fill='#f6efdf' transform='rotate(33 89.05 67.8)'/><ellipse cx='14.8' cy='73.4' rx='4' ry='1.9' fill='#f6efdf' transform='rotate(-24 14.8 73.4)'/><ellipse cx='85.2' cy='73.4' rx='4' ry='1.9' fill='#f6efdf' transform='rotate(24 85.2 73.4)'/><ellipse cx='19.75' cy='79' rx='4' ry='1.9' fill='#f6efdf' transform='rotate(-15 19.75 79)'/><ellipse cx='80.25' cy='79' rx='4' ry='1.9' fill='#f6efdf' transform='rotate(15 80.25 79)'/><circle cx='87' cy='20' r='10' fill='#1d1b26' stroke='#f6efdf' stroke-width='1.2'/><text x='87' y='23' font-family='Arial,sans-serif' font-weight='bold' font-size='8' fill='#f6efdf' text-anchor='middle'>700</text>",
};
const bandeirasCarta={"POR":["#961111","#174c17"],"ITA":["#236e47","#d6d6d6","#842f35"],"ESP":["#691b1f","#b99f3b"],"MEX":["#7d1b26","#194f3e","#d6d6d6"],"BRA":["#397a4b","#c6bd49","#2d3d6c"],"ARG":["#708da8","#d6d6d6"],"GER":["#000000","#820f0f","#c5ab40"],"BEL":["#000000","#c7b349","#95232f"],"URU":["#d6d6d6","#102e68"],"TUR":["#88171e"],"ENG":["#d6d6d6","#7d1b25"],"SRB":["#d6d6d6","#82373a","#18334f"],"CIV":["#b3732f","#d6d6d6","#247448"],"POL":["#d6d6d6","#871f34"],"NOR":["#711629","#091a39","#d6d6d6"],"NED":["#6e2128","#d6d6d6","#26395e"],"AUT":["#7a1a2a","#d6d6d6"],"FRA":["#d6d6d6","#7d1b26","#0a1e36"],"COL":["#c4aa3f","#0e2654","#7a1a2a"],"CRO":["#961111","#151558","#d6d6d6"],"DEN":["#7a1a2a","#d6d6d6"],"SWE":["#154062","#c3a93f"],"SUI":["#961111","#d6d6d6"],"SCO":["#1b4f7d","#d6d6d6"],"WAL":["#d6d6d6","#288145","#801b2e"],"NIR":["#d6d6d6","#780e0e"],"IRL":["#327859","#d6d6d6","#b67852"],"CZE":["#d6d6d6","#831e21","#1c3755"],"SVK":["#93252a","#d6d6d6","#1b3e6a"],"SVN":["#040468","#7d0e0e","#d6d6d6"],"HUN":["#832e36","#d6d6d6","#445a49"],"ROU":["#0c234e","#c4ad4c","#7d1b26"],"BUL":["#d6d6d6","#24735e","#872b20"],"GRE":["#204b75","#d6d6d6"],"UKR":["#184578","#c7b242"],"RUS":["#d6d6d6","#102e67","#882f28"],"FIN":["#d6d6d6","#0d2545"],"ISL":["#0f2d5e","#882d2d","#d6d6d6"],"BIH":["#030353","#c4aa3f"],"MNE":["#730f12","#a59256"],"MKD":["#7b0e0e","#cabd45"],"ALB":["#961111","#010000"],"KOS":["#2a3d6d","#a28c5f"],"GEO":["#d6d6d6","#961111"],"ARM":["#800f18","#0f2a62","#b48d36"],"ISR":["#d6d6d6","#102e70"],"LUX":["#962f38","#d6d6d6","#2a7d9d"],"CHI":["#882f28","#d6d6d6","#102e67"],"PAR":["#882f28","#102e68","#d6d6d6"],"PER":["#831b25","#d6d6d6"],"ECU":["#cbbf46","#800f17","#071251"],"VEN":["#c4aa3f","#7f1e2a","#0a1e4c"],"BOL":["#882f28","#1c5b38","#c9b844"],"USA":["#d6d6d6","#7e3c3f","#1b263e"],"CAN":["#882f28","#d6d6d6"],"CRC":["#07124e","#d6d6d6","#8a2e27"],"PAN":["#d6d6d6","#841c20","#0e1c37"],"HON":["#183061","#d6d6d6"],"JAM":["#c09b4a","#000000","#1c5a43"],"JPN":["#d6d6d6","#6f0d24"],"KOR":["#d6d6d6","#010101","#143967"],"AUS":["#0a1a40","#d6d6d6","#871026"],"CHN":["#93252a"],"IRN":["#d6d6d6","#800f0f","#397a49"],"KSA":["#234831","#d5d6d5"],"MAR":["#7b2b2e"],"ALG":["#d6d6d6","#174a32"],"TUN":["#880f1a","#d6d6d6"],"EGY":["#7d1b26","#000000","#d6d6d6"],"SEN":["#1f6440","#8c2428","#ccc56b"],"NGA":["#20674b","#d6d6d6"],"GHA":["#7d1b26","#1a513a","#c4ad4c"],"CMR":["#c4ad4c","#1e5d4e","#7d1b26"],"MLI":["#368a49","#c4ad4c","#7d1b26"],"GUI":["#7d1b26","#c4ad4c","#247155"],"GNB":["#c4ad4c","#25784b","#7d1b26"],"CPV":["#0c1544","#d6d6d6","#903a32"],"ANG":["#7b1529","#000000"],"MOZ":["#c7b944","#1c5752","#801b2e"],"STP":["#33833f","#c5ab40","#801b2e"],"COD":["#2264a8","#7d1a23","#c2b14e"],"CGO":["#247241","#8a2a28","#c6ad40"],"GAB":["#267858","#c4ad4c","#415f88"],"BFA":["#25784b","#973132"],"TOG":["#1a5142","#c5ab40","#801b2e"],"BEN":["#20674a","#c4ad4c","#8d1d2c"],"GAM":["#7d1b26","#3e5e34","#101953"],"RSA":["#1d5b42","#923a34","#050b4e"],"ZAM":["#2e6921","#a86e2c","#000000"],"EQG":["#477727","#8d2824","#d6d6d6"],"CUW":["#0c234e","#c7bf50"],"SUR":["#3e6342","#6d1526","#d6d6d6"]};
const iris8=['#e0525c','#ee8a3a','#e9c23f','#57b368','#35a9b5','#4a7fd6','#7a5fd0','#c455a8'];
const riscas=l=>`linear-gradient(135deg,${l.map((c,i)=>`${c} ${i*100/l.length}% ${(i+1)*100/l.length}%`).join(',')})`;
const nomesEspeciais={toty:'TOTY',aniversario:'Aniversário',triplete:'Triplete',threepeat:'Three-Peat',capitao:'Capitão Eterno',lenda:'Lenda do Clube',internacional:'Internacional',goat:'GOAT'};
const grandesTorneios=['Mundial','Europeu','Copa América','CAN','Taça Asiática','Gold Cup'];
// Onde está o emblema na bandeira (fração da largura): o jogador encosta à direita para ele ficar à vista
const comEmblema={POR:.4,ESP:.33,BRA:.5,MEX:.5,WAL:.5,CRO:.5,SRB:.4,SVK:.33,SVN:.3,MNE:.5,ALB:.5,JPN:.5,CAN:.5,KOR:.5,MKD:.5,BIH:.55,KOS:.5,ANG:.5,MOZ:.2,ARG:.5,ECU:.5,BOL:.5,PAR:.5};
/* ---- quem tem direito a quê ---- */
let totyCalculado=null;
// A TOTY é da equipa do ano da liga. O Sync ainda não a lê: marca-se nos registos do jogador e dura uma época
const epocaDaToty=()=>['05','06'].includes(ultimaData.slice(5,7))?anoEpoca():anoEpoca()-1;
function totys(){
  if(totyCalculado)return totyCalculado;
  const m=new Map();
  for(const[id,n]of notas)for(const a of(n.toty||[]).map(Number).filter(a=>a>=anoEpoca()-1)){
    const x=conquistas(pessoa(id)||{id,campos:{}}).casa.find(x=>anoDe(x.ano)===a)||{};
    (m.get(id)||m.set(id,new Map()).get(id)).set(a,x);
  }
  return totyCalculado=m;
}
function totyNoRegisto(id,depois){
  const a=epocaDaToty(),l=notas.get(id)?.toty||[],s=String(a),marcada=l.includes(s);
  return[el('button',{type:'button',className:'sec toty-r',ariaPressed:String(marcada),textContent:(marcada?'✓ ':'')+`Entrou na equipa do ano da liga de ${epocaDoAno(a)}`,onclick:()=>guardarNaCarta(id,{toty:marcada?l.filter(x=>x!==s):[...l,s]},depois)})];
}
const nascimentoDe=j=>(j.campos['Data Nasc.']||prints.get(j.id)?.dados?.Nascimento||'').match(/(\d{1,2})\/(\d{1,2})\/\d{4}/);
// Pelo relógio do aparelho; quem nasceu a 29/2 festeja a 28 nos outros anos
function fazAnos(j,d=new Date()){
  const m=nascimentoDe(j);if(!m)return false;
  let dia=+m[1];const mes=+m[2];if(dia===29&&mes===2&&new Date(d.getFullYear(),1,29).getDate()!==29)dia=28;
  return d.getDate()===dia&&d.getMonth()+1===mes;
}
const internacionalizacoes=j=>parseInt(j.campos['Internacionalizações'])||parseInt(prints.get(j.id)?.dados?.['Selecção'])||0;
// Os juntos na carta e os títulos de seleção já registados na ficha GOAT
const torneiosDe=id=>[...notas.get(id)?.torneios||[],...(notas.get(id)?.selecao||[]).filter(x=>x.t!=='sel').map(x=>({n:x.t==='mundial'?'Mundial':'Continental',a:x.a}))].sort((a,b)=>a.a.localeCompare(b.a));
function especiaisDe(j){
  const g=stampsDe(j.id);
  return[totys().has(j.id)&&'toty',...['triplete','threepeat','capitao','lenda'].filter(k=>g.has(k)),torneiosDe(j.id).length>0&&'internacional',lugarGoat(j)&&'goat'].filter(Boolean);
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
function vestirEspecial(carta,j,q,k){
  if(k==='goat')return vestirGoat(carta,j,lugarGoat(j));
  const dentro=carta.querySelector('.dentro'),gr=areaDe(j)==='GR',id=j.id,g=stampsDe(id);
  const num=v=>v==null?'—':milhar(v),nota=v=>v?dec(v):'—';
  const epoca=x=>[[num(x.jogos),'Jogos'],gr?[num(x.semSofrer),'Sem sofrer']:[x.golos!=null&&x.assist!=null?num(x.golos+x.assist):'—','G+A'],[nota(x.nota),'Cl. média']];
  const carreira=[[num(q.jogos),'Jogos'],[num(q.epocas),'Épocas'],[nota(q.nota),'Cl. média']];
  let dados=carreira,m,base,liga,fundo;
  carta.classList.add('especial','esp-'+k);
  if(k==='toty'){
    const[a,x]=[...totys().get(id)].sort((p,q)=>q[0]-p[0])[0];dados=epoca(x);m='#e8c56a';base='#0a1238';carta.title='TOTY '+epocaDoAno(a);
  }else if(k==='aniversario'){
    const idade=parseInt(j.campos.Idade)||parseInt(j.campos['Data Nasc.']?.match(/\((\d+)/)?.[1]);m='#ffd34d';base='#7a1f5c';
    dados=[[idade||'—','Anos'],[num(q.jogos),'Jogos'],gr?[num(q.semSofrer),'Sem sofrer']:[num(q.participa),'G+A']];
  }else if(k==='internacional'){
    const t=torneiosDe(id).at(-1),pais=codigoPais(j),cores=bandeirasCarta[pais]||['#2d3d6c','#d6d6d6'];
    // a cor mais viva faz o fundo; a mais clara, a moldura e os números
    const viva=cores.filter(c=>viveza(c)>40).sort((a,b)=>brilho(a)-brilho(b))[0]||cores[0];
    m=[...cores].sort((a,b)=>brilho(b)-brilho(a))[0];if(brilho(m)<120)m='#d6d6d6';base=escurecer(viva,.42);liga=riscas(cores);
    const caps=internacionalizacoes(j),golos=parseInt(j.campos.Golos)||0;
    dados=[[num(caps||null),'Internac.'],gr?[num(q.semSofrer),'Sem sofrer']:[num(golos),'Golos'],[t.a,t.n]];
    if(bandeirasCarta[pais]){
      const f=comEmblema[pais],w=f==null?114:142,cx=f==null?50:Math.max(29,Math.min(71,26+w*(.5-f)));
      fundo=el('img',{src:'bandeiras/'+pais+'.webp',alt:'',className:'esp-bandeira'});
      // sem rede e sem a bandeira guardada, fica só o fundo da cor do país
      fundo.onerror=e=>e.target.remove();
      fundo.style.cssText=`width:${w}cqi;height:${w*3/4}cqi;left:${cx-w/2}cqi;top:${42.5-w*3/8}cqi`;
      if(f!=null)carta.classList.add('esp-lado');
    }
  }else{
    m='#f6efdf';base='#1d1b26';liga=riscas(iris8);
    if(k==='triplete')dados=epoca(q.casa.find(x=>anoDe(x.ano)===g.get(k)-1)||{});
    if(k==='threepeat'){
      const fim=g.get(k);dados=[['3','Champions'],carreira[0],carreira[2]];
      fundo=fundoEspecial(k+fim,()=>desenhosEspeciais[k].replace('{a}',String(fim-2).slice(2)).replace('{b}',String(fim-1).slice(2)).replace('{c}',String(fim).slice(2)));
    }
  }
  if(k!=='internacional')fundo??=fundoEspecial(k,()=>desenhosEspeciais[k]);
  for(const[p,v]of[['--m',m],['--base',base],['--liga',liga||`linear-gradient(${m},${m})`]])carta.style.setProperty(p,v);
  if(fundo)dentro.prepend(fundo);
  carta.querySelector('.nivel').textContent=nomesEspeciais[k];
  carta.querySelector('.losangos').textContent='';
  carta.querySelector('.dados-c').replaceChildren(...dados.map(([v,r],i)=>el('span',i?{}:{className:'anos-c'},el('b',{textContent:v}),el('small',{textContent:r}))));
  carta.querySelector('.meta-c')?.remove();
  return carta;
}
/* ---- escolher, na carta grande: moldura e tema ---- */
const guardarNaCarta=async(id,x,depois)=>{await gravar([],[],[{...notas.get(id),id,texto:notas.get(id)?.texto||'',quando:Date.now(),...x}]);await mostrar();depois?.()};
const nomesTema={nenhum:'Sem sazonal',natal:'Natal',halloween:'Halloween',pascoa:'Páscoa',verao:'Verão'};
function amostraEspecial(j,k){
  if(k==='internacional'){const p=codigoPais(j);return quadrado('amostra',bandeirasCarta[p]?el('img',{src:'bandeiras/'+p+'.webp',alt:''}):'★')}
  if(k==='goat')return quadrado('amostra goat-amostra','G');
  if(!desenhosEspeciais[k])return quadrado('amostra','★');
  const e=fundoEspecial(k+'-amostra',()=>desenhosEspeciais[k].replace(/\{[abc]\}/g,''));e.className='';
  return quadrado('amostra',e);
}
// As edições, pela ordem da fila (a de Bola de Ouro entra à parte, porque não se escolhe como as outras)
const edicoes=['toty','triplete','threepeat','capitao','lenda','internacional','goat'];
function escolhasNoCartao(id,depois){
  const j=pessoa(id),q=conquistas(j),hoje=fazAnos(j),especial=especialDaCarta(j),temBola=q.bolas.length>0,bola=temBola&&!especial&&notas.get(id)?.carta!=='nenhuma',edicao=!!especial||bola;
  const quadradoEscolha=(nome,cont,marcado,parado,escolher)=>el('button',{type:'button',className:'chip-q',title:nome,ariaLabel:nome,ariaPressed:String(!!marcado),disabled:!!parado&&!marcado,onclick:escolher},cont);
  const grupo=(nome,...l)=>el('fieldset',{className:'escolha-carta'},el('legend',{textContent:nome}),el('div',{},...l));
  // a quem tem Bola de Ouro, ficar sem edição é uma escolha; aos outros é o normal
  const semEdicao=temBola?'nenhuma':'';
  const metais=[...molduras].reverse().map(n=>{
    const[classe,,jogos]=n,ganha=molduras.indexOf(n)>=molduras.indexOf(q.nivel);
    return quadradoEscolha(jogos?`Moldura dos ${jogos} jogos`:'Moldura normal',quadrado('cor-m m-'+classe),!edicao&&(molduraDaCarta(j,q)||q.nivel[0])===classe,hoje||!ganha,
      ()=>guardarNaCarta(id,{carta:semEdicao,moldura:classe===q.nivel[0]?'':classe},depois));
  });
  const ganhas=especiaisDe(j);
  const fila=[hoje&&quadradoEscolha(nomesEspeciais.aniversario,amostraEspecial(j,'aniversario'),true),
    quadradoEscolha('Sem edição',quadrado('sem-tema'),!edicao,hoje,()=>guardarNaCarta(id,{carta:semEdicao},depois)),
    ...edicoes.map(k=>quadradoEscolha(nomesEspeciais[k],amostraEspecial(j,k),especial===k,hoje||!ganhas.includes(k),()=>guardarNaCarta(id,{carta:k},depois))),
    quadradoEscolha('Bola de Ouro',quadrado('amostra de-ouro','★'),bola,hoje||!temBola,()=>guardarNaCarta(id,{carta:''},depois))].filter(Boolean);
  // uma edição tem desenho próprio: não leva sazonal
  const epoca=temaDoDia(),tema=edicao?'':temaDaCarta(j)||'nenhum';
  const sazonais=Object.entries(nomesTema).map(([k,nome])=>quadradoEscolha(nome,k==='nenhum'?quadrado('sem-tema'):quadrado('amostra',Object.assign(imagemTema(k,0),{className:''})),tema===k,edicao||k!=='nenhum'&&k!==epoca,
    ()=>guardarNaCarta(id,{tema:k==='nenhum'?k:escondidos.has('temas')?k:''},depois)));
  return[grupo('Moldura',...metais),grupo('Edição',...fila),grupo('Sazonal',...sazonais)];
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
  return[el('details',{className:'torneios-c'},el('summary',{textContent:'Grandes torneios pela seleção'}),vazio('O save não diz que competições jogou. Junta aqui para teres a carta Internacional.'),
    minhas.length>0&&el('ul',{className:'mov'},...minhas.map(x=>el('li',{},el('span',{className:'quem'},el('strong',{textContent:`${x.n} ${x.a}`})),el('button',{type:'button',className:'icone',title:'Apagar',ariaLabel:`Apagar ${x.n} ${x.a}`,onclick:()=>guardarNaCarta(id,{torneios:minhas.filter(y=>y!==x)},depois)},icone('lixo'))))),f,erro)];
}
