// Jota, the JCARGO truck seen from the front: the box of the logo behind, the red cab, eyes in the
// windscreen and wipers for eyebrows. styles.css animates it through data-estado:
// quieto, llega, saluda, piensa, habla, celebra.

export function dibujarJota() {
  return `<svg class="jota" data-estado="quieto" viewBox="0 0 220 236" aria-hidden="true" focusable="false">
<ellipse class="j-sombra" cx="110" cy="226" rx="82" ry="7"/>
<g class="j-todo">
  <path class="j-borde" d="M110 14L194 62V184Q194 194 184 194H36Q26 194 26 184V62Z"/>
  <g class="j-ruedas"><rect x="40" y="186" width="32" height="40" rx="9"/><rect x="148" y="186" width="32" height="40" rx="9"/></g>
  <path class="j-caja" d="M110 14L194 62V184Q194 194 184 194H36Q26 194 26 184V62Z"/>
  <path class="j-pliegue" d="M194 62V184Q194 194 184 194H150V88Z"/>
  <g class="j-cabina">
    <g class="j-espejo j-espejo-i"><path d="M46 122H34"/><rect x="18" y="108" width="17" height="36" rx="7"/></g>
    <g class="j-espejo j-espejo-d"><path d="M174 122H186"/><rect x="185" y="108" width="17" height="36" rx="7"/></g>
    <path class="j-morro" d="M66 84H154Q168 84 171 98L178 150V196Q178 208 166 208H54Q42 208 42 196V150L49 98Q52 84 66 84Z"/>
    <path class="j-cristal" d="M72 94H148Q157 94 159 103L164 134Q165 145 154 145H66Q55 145 56 134L61 103Q63 94 72 94Z"/>
    <g class="j-mirada"><g class="j-ojos"><circle cx="89" cy="122" r="10.500"/><circle cx="131" cy="122" r="10.500"/><circle class="j-brillo" cx="93" cy="118" r="3.500"/><circle class="j-brillo" cx="135" cy="118" r="3.500"/></g></g>
    <path class="j-ceja j-ceja-i" d="M76 105Q87 97 100 102"/><path class="j-ceja j-ceja-d" d="M120 102Q133 97 144 105"/>
    <path class="j-boca" d="M84 159H136Q134 183 110 183Q86 183 84 159Z"/>
    <g class="j-faros"><circle cx="62" cy="168" r="11"/><circle cx="158" cy="168" r="11"/></g>
    <g class="j-inter j-inter-i"><rect x="48" y="184" width="22" height="9" rx="4.500"/></g><g class="j-inter j-inter-d"><rect x="150" y="184" width="22" height="9" rx="4.500"/></g>
    <rect class="j-placa" x="92" y="188" width="36" height="22" rx="5"/><path class="j-letra" d="M114 193V200Q114 205 109.500 205Q105 205 105 200.500"/>
  </g>
</g>
<g class="j-luces"><path d="M44 160L16 148M42 170H10M176 160L204 148M178 170H210"/></g>
</svg>`;
}

export function estado(svg, nombre) {
  if (svg.dataset.estado !== nombre) svg.dataset.estado = nombre;
}
