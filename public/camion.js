// The truck you load yourself: furniture sizes, packing and drawing. No dependencies.
// The pure functions are exported so the tests can import them.

// Side view of the load space, in centimetres.
export const TRUCK = { width: 420, height: 220 };
const COLUMN = 5;
const MAX_UNITS = 90;

// w and h are what you see from the side, in cm. m3 uses the usual depth of each piece.
// Classes: o orange, d deep charcoal, g charcoal, t tint, w white, l line.
export const ITEMS = {
  caja: {
    one: 'caja', many: 'cajas', w: 60, h: 40, m3: 0.1,
    art: '<rect class="o" width="60" height="40" rx="2"/><path class="t" d="M25 0h10v14H25z"/>',
  },
  sofa: {
    one: 'sofá', many: 'sofás', w: 210, h: 85, m3: 1.6,
    art: '<rect class="d" x="12" width="186" height="62" rx="14"/><rect class="g" x="30" y="34" width="74" height="28" rx="7"/><rect class="g" x="106" y="34" width="74" height="28" rx="7"/><path class="d" d="M0 36a14 14 0 0 1 28 0v26h154V36a14 14 0 0 1 28 0v42H0z"/><path class="d" d="M14 78h10v7H14zM186 78h10v7h-10z"/>',
  },
  cama: {
    one: 'cama', many: 'camas', w: 190, h: 140, m3: 1.1,
    art: '<rect class="w" width="190" height="140" rx="14"/><path class="l" d="M14 0v140M176 0v140"/><path class="l" d="M52 35h.1M95 35h.1M138 35h.1M52 70h.1M95 70h.1M138 70h.1M52 105h.1M95 105h.1M138 105h.1" style="stroke-width:8"/>',
  },
  armario: {
    one: 'armario', many: 'armarios', w: 100, h: 200, m3: 1.2,
    art: '<rect class="t" width="100" height="200" rx="3"/><path class="l" d="M50 0v186M0 186h100M42 86v24M58 86v24"/>',
  },
  estanteria: {
    one: 'estantería', many: 'estanterías', w: 80, h: 180, m3: 0.45,
    art: '<rect class="g" width="80" height="180" rx="3"/><path class="w" d="M7 7h66v35H7zM7 49h66v35H7zM7 91h66v35H7zM7 133h66v40H7z"/>',
  },
  mesa: {
    one: 'mesa', many: 'mesas', w: 140, h: 75, m3: 0.85,
    art: '<rect class="d" width="140" height="10" rx="3"/><path class="d" d="M10 10h9v65h-9zM121 10h9v65h-9z"/>',
  },
  silla: {
    one: 'silla', many: 'sillas', w: 45, h: 90, m3: 0.2,
    art: '<path class="o" d="M0 0h8v90H0zM8 44h37v9H8zM37 53h8v37h-8zM8 8h4v22H8z"/>',
  },
  nevera: {
    one: 'nevera', many: 'neveras', w: 60, h: 185, m3: 0.7,
    art: '<rect class="g" width="60" height="185" rx="6"/><path class="w" d="M0 66h60v3H0zM9 34h4v24H9zM9 78h4v34H9z"/>',
  },
  lavadora: {
    one: 'lavadora', many: 'lavadoras', w: 60, h: 85, m3: 0.3,
    art: '<rect class="w" width="60" height="85" rx="4"/><path class="l" d="M0 18h60"/><circle class="d" cx="30" cy="50" r="19"/><circle class="t" cx="30" cy="50" r="12"/><circle class="o" cx="50" cy="9" r="4"/>',
  },
  tele: {
    one: 'tele', many: 'teles', w: 125, h: 75, m3: 0.15,
    art: '<rect class="d" width="125" height="68" rx="4"/><path class="g" d="M5 5h115v58H5z"/><path class="d" d="M35 68h55v7H35z"/>',
  },
  sillon: {
    one: 'sillón', many: 'sillones', w: 90, h: 90, m3: 0.7,
    art: '<rect class="o" x="12" width="66" height="70" rx="14"/><path class="t" d="M22 40h46v24H22z"/><path class="o" d="M0 42a12 12 0 0 1 24 0v22h42V42a12 12 0 0 1 24 0v40H0z"/><path class="d" d="M12 82h8v8h-8zM70 82h8v8h-8z"/>',
  },
  bici: {
    one: 'bici', many: 'bicis', w: 170, h: 100, m3: 0.45,
    art: '<circle class="ring" cx="34" cy="66" r="31"/><circle class="ring" cx="136" cy="66" r="31"/><path class="frame" d="M34 66 62 24h56L84 66H34M84 66 58 14M136 66 114 12h16M48 12h20"/>',
  },
};

// Boxes go in first, at the back, so the furniture stays in view.
export const HOMES = {
  estudio: { caja: 12, mesa: 1, silla: 2, tele: 1, armario: 1, cama: 1 },
  dos: { caja: 20, estanteria: 1, cama: 2, armario: 2, nevera: 1, silla: 4, sofa: 1, tele: 1, mesa: 1, lavadora: 1 },
  tres: { caja: 30, sofa: 1, cama: 3, lavadora: 1, armario: 3, tele: 1, estanteria: 2, mesa: 1, nevera: 1, silla: 6, bici: 1, sillon: 1 },
};

// Stacks each piece on the lowest spot that really supports it. When a row is full,
// the next piece starts another row in front.
export function pack(ids) {
  const columns = TRUCK.width / COLUMN;
  const rows = [];
  return ids.map((id) => {
    const { w, h } = ITEMS[id];
    const span = Math.ceil(w / COLUMN);
    const spotIn = (row) => {
      let best = null;
      for (let start = columns - span; start >= 0; start -= 1) {
        const under = row.slice(start, start + span);
        const top = Math.max(...under);
        const support = under.filter((value) => value === top).length / span;
        if (top + h > TRUCK.height || support < 0.7) continue;
        if (!best || top < best.top) best = { start, top };
      }
      return best;
    };
    let index = rows.findIndex((row) => spotIn(row));
    if (index < 0) index = rows.push(new Array(columns).fill(0)) - 1;
    const { start, top } = spotIn(rows[index]);
    rows[index].fill(top + h, start, start + span);
    return { id, row: index, x: start * COLUMN, y: TRUCK.height - top - h };
  });
}

const number = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const count = (ids) => ids.reduce((all, id) => ({ ...all, [id]: (all[id] ?? 0) + 1 }), {});
export const volume = (ids) => Math.round(ids.reduce((sum, id) => sum + ITEMS[id].m3 * 100, 0)) / 100;
export const formatVolume = (ids) => `${number.format(volume(ids))} m³`;

// The list for the WhatsApp message. It leaves the volume out: the sum only covers what was tapped.
export function describeLoad(ids) {
  if (!ids.length) return '';
  const counts = count(ids);
  const parts = Object.keys(ITEMS).filter((id) => counts[id])
    .map((id) => `${counts[id]} ${counts[id] === 1 ? ITEMS[id].one : ITEMS[id].many}`);
  return parts.join(', ');
}

// ---------- Browser only ----------

const SVG = 'http://www.w3.org/2000/svg';
const capital = (text) => text[0].toUpperCase() + text.slice(1);

const TRUCK_ART = `
  <g class="rig">
  <g class="vehicle">
    <path class="cab" d="M434 232V66q0-10 10-10h44q22 0 32 20l28 58q16 4 24 14 6 8 6 24v60z"/>
    <path class="glass" d="M466 78h22q10 0 15 10l22 44h-59z"/>
    <path class="handle" d="M466 156h16"/>
    <rect class="light" x="566" y="178" width="12" height="20" rx="4"/>
    <path class="chassis" d="M-6 224h584v14H-6z"/>
    <rect class="hold" x="-3" y="-3" width="432" height="227" rx="3"/>
    <g class="cargo"></g>
    <path class="shell" d="M0-3h423q6 0 6 6v221H0"/>
  </g>
  <g class="wheel"><circle class="tyre" cx="92" cy="244" r="34"/><circle class="hub" cx="92" cy="244" r="15"/><path class="nuts" d="M92 235v18M83 244h18"/></g>
  <g class="wheel"><circle class="tyre" cx="502" cy="244" r="34"/><circle class="hub" cx="502" cy="244" r="15"/><path class="nuts" d="M502 235v18M493 244h18"/></g>
  </g>
  <path class="ground" d="M-30 279h640"/>`;

// Returns { list, text } readers for the quote form, or null if the section is missing.
export function setupTruck({ onChange } = {}) {
  const section = document.getElementById('carga');
  const truck = document.getElementById('camion');
  if (!section || !truck) return null;

  const list = document.getElementById('carga-items');
  const total = document.getElementById('carga-total');
  const clear = document.getElementById('carga-vaciar');
  const ask = document.getElementById('carga-pedir');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let units = [];
  let next = 0;
  const drawn = new Map();

  truck.innerHTML = TRUCK_ART;
  const cargo = truck.querySelector('.cargo');

  for (const [id, item] of Object.entries(ITEMS)) {
    const li = document.createElement('li');
    li.className = 'item';
    li.dataset.id = id;
    // One shared scale keeps the pieces comparable, capped so small ones stay readable.
    const size = Math.max(item.w, item.h, 110);
    li.innerHTML = `
      <button type="button" class="item-add" aria-label="Añadir ${item.one}">
        <svg viewBox="${(item.w - size) / 2 - 4} ${item.h - size - 4} ${size + 8} ${size + 8}" aria-hidden="true">${item.art}</svg>
        <span>${capital(item.one)}</span>
      </button>
      <button type="button" class="item-less" hidden><span class="visually-hidden">Quitar ${item.one}</span><span class="item-count" aria-hidden="true"></span><span aria-hidden="true">−</span></button>`;
    list.append(li);
  }

  const render = () => {
    const ids = units.map((unit) => unit.id);
    const places = pack(ids);
    const front = Math.max(0, ...places.map((place) => place.row));
    const seen = new Set();
    let fresh = 0;

    places.forEach((place, i) => {
      const { key } = units[i];
      seen.add(key);
      let node = drawn.get(key);
      if (!node) {
        node = document.createElementNS(SVG, 'g');
        node.setAttribute('class', 'piece');
        node.innerHTML = `<g class="piece-in" style="--from:${-(place.x + ITEMS[place.id].w + 40)}px;--wait:${Math.min(fresh * 45, 1400)}ms">${ITEMS[place.id].art}</g>`;
        drawn.set(key, node);
        fresh += 1;
      }
      node.style.transform = `translate(${place.x}px, ${place.y}px)`;
      node.style.opacity = [1, 0.28, 0.12][front - place.row] ?? 0;
      // Later rows are drawn on top.
      node.dataset.row = place.row;
    });

    for (const [key, node] of drawn) {
      if (!seen.has(key)) {
        node.remove();
        drawn.delete(key);
      }
    }
    // Appending an element restarts its animation, so only move nodes that are out of order.
    [...drawn.values()].sort((a, b) => a.dataset.row - b.dataset.row).forEach((node, i) => {
      if (cargo.children[i] !== node) cargo.insertBefore(node, cargo.children[i] ?? null);
    });

    const counts = count(ids);
    list.querySelectorAll('.item').forEach((li) => {
      const amount = counts[li.dataset.id] ?? 0;
      const less = li.querySelector('.item-less');
      li.classList.toggle('is-on', amount > 0);
      li.querySelector('.item-count').textContent = amount || '';
      li.querySelector('.item-add').setAttribute('aria-label', `Añadir ${ITEMS[li.dataset.id].one}${amount ? `, llevas ${amount}` : ''}`);
      if (!amount && document.activeElement === less) li.querySelector('.item-add').focus();
      less.hidden = !amount;
    });
    total.innerHTML = ids.length
      ? `<strong>${formatVolume(ids)}</strong> <span>${ids.length} ${ids.length === 1 ? 'bulto' : 'bultos'}</span>`
      : '<span>El camión está vacío. Empieza por el mueble más grande.</span>';
    clear.disabled = !ids.length;
    ask.classList.toggle('is-idle', !ids.length);
    onChange?.(ids);

    if (fresh && !calm.matches) {
      truck.classList.remove('is-loading');
      void truck.getBoundingClientRect();
      truck.classList.add('is-loading');
    }
  };

  const add = (id) => {
    if (units.length >= MAX_UNITS) return;
    units.push({ id, key: next += 1 });
  };

  list.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const { id } = button.closest('.item').dataset;
    if (button.classList.contains('item-add')) add(id);
    else units.splice(units.findLastIndex((unit) => unit.id === id), 1);
    render();
  });

  section.querySelectorAll('[data-casa]').forEach((button) => {
    button.addEventListener('click', () => {
      units = [];
      for (const [id, amount] of Object.entries(HOMES[button.dataset.casa])) {
        for (let i = 0; i < amount; i += 1) add(id);
      }
      render();
    });
  });

  clear.addEventListener('click', () => {
    units = [];
    render();
    list.querySelector('.item-add').focus({ preventScroll: true });
  });

  // The loaded truck drives off, then the page moves on to the form.
  ask.addEventListener('click', (event) => {
    if (calm.matches || !units.length || truck.classList.contains('is-leaving')) return;
    event.preventDefault();
    truck.classList.remove('is-loading');
    truck.classList.add('is-leaving');
    setTimeout(() => {
      window.history.pushState(null, '', '#presupuesto');
      document.getElementById('presupuesto').scrollIntoView();
    }, 650);
    setTimeout(() => truck.classList.remove('is-leaving'), 1800);
  });

  section.hidden = false;
  render();
  return { ids: () => units.map((unit) => unit.id) };
}
