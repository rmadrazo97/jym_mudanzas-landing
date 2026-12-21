// Curro, the moving man. One inline drawing in the colours of the site; styles.css animates it
// through data-estado: quieto, anda, saluda, piensa, habla, celebra.

const BRAZO = '<g class="antebrazo"><path class="contorno" d="M15 28L11 54"/><path class="carne" d="M15 28L11 54"/><circle class="piel" cx="10" cy="60" r="11.500"/></g><path class="manga" d="M0 0L14 25"/>';

export function dibujarCurro() {
  return `<svg class="curro" data-estado="quieto" viewBox="0 0 220 260" aria-hidden="true" focusable="false">
<ellipse class="sombra" cx="110" cy="250" rx="64" ry="7"/>
<g class="cuerpo-entero">
  <g class="pierna pierna-i"><rect class="d" x="76" y="180" width="30" height="58" rx="8"/><rect class="g" x="66" y="230" width="42" height="18" rx="9"/></g>
  <g class="pierna pierna-d"><rect class="d" x="114" y="180" width="30" height="58" rx="8"/><rect class="g" x="112" y="230" width="42" height="18" rx="9"/></g>
  <g class="tronco">
    <path class="d" d="M64 172H156V184Q156 200 140 200H80Q64 200 64 184Z"/>
    <path class="o" d="M58 124Q58 96 86 96H134Q162 96 162 124V176H58Z"/>
    <path class="logo" d="M122 122h16v13h-16zM122 126h16M130 122v4"/>
    <path class="g" d="M57 160H163V181H57Z"/><rect class="hebilla" x="98" y="157" width="24" height="27" rx="4"/>
    <g class="cabeza">
      <rect class="piel cuello" x="97" y="82" width="26" height="20" rx="8"/>
      <circle class="piel" cx="75" cy="64" r="8"/><circle class="piel" cx="145" cy="64" r="8"/>
      <rect class="piel" x="75" y="30" width="70" height="66" rx="27"/>
      <path class="d" d="M75 62C80 74 92 74 100 71Q110 67 120 71C128 74 140 74 145 62V72Q145 101 118 101H102Q75 101 75 72Z"/>
      <path class="w boca" d="M98 79H122Q120 91 110 91Q100 91 98 79Z"/>
      <g class="mirada"><g class="ojos"><circle class="d" cx="95" cy="60" r="4.500"/><circle class="d" cx="125" cy="60" r="4.500"/></g></g>
      <path class="cejas" d="M88 51H101M119 51H132"/>
      <path class="d" d="M72 45Q70 10 110 10Q150 10 148 45Z"/><path class="visera" d="M68 45H130"/>
      <path class="logo" d="M103 21h14v12h-14zM103 25h14M110 21v4"/>
    </g>
    <g class="caja"><rect class="carton" x="-6" y="128" width="72" height="60" rx="4"/><path class="cinta" d="M26 129.500V146"/><path class="costura" d="M6 176H22"/></g>
    <g class="brazo-i"><path class="contorno" d="M52 142L58 162"/><path class="carne" d="M52 142L58 162"/><circle class="piel" cx="59" cy="168" r="11.500"/><path class="manga" d="M70 114L55 139"/></g>
    <g transform="translate(150 114)"><g class="brazo-d">${BRAZO}</g></g>
  </g>
</g>
<g class="confeti"><path d="M40 60l8-6M26 100l-10-2M180 58l-6-9M196 96l10-4M62 28l-4-10M160 24l5-9"/></g>
</svg>`;
}

export function estado(svg, nombre) {
  if (svg.dataset.estado !== nombre) svg.dataset.estado = nombre;
}
