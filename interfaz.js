// Pantalla "¿A cuánto vendo?" y menú ordenado. No cambia la base de datos.
const num = id => Number(document.getElementById(id).value) || 0;
const plata = n => '$' + Math.round(n).toLocaleString('es-AR');
let elegido = null;

const mostrarOriginal = mostrarPantalla;
mostrarPantalla = function (id) {
  document.getElementById('pantalla-precio').classList.add('hidden');
  mostrarOriginal(id);
  if (id === 'pantalla-precio') { document.getElementById(id).classList.remove('hidden'); cargarPrecio(); }
  if (id === 'pantalla-menu') Promise.resolve(cargarMenu()).then(() => {
    const revende = document.getElementById('seccion-pasos-productor').classList.contains('hidden');
    document.querySelectorAll('.solo-productor').forEach(b => b.classList.toggle('hidden', revende));
  });
};

async function cargarPrecio() {
  const lista = await db.productos.toArray();
  const sel = document.getElementById('precio-prod');
  sel.innerHTML = '';
  sel.add(new Option('-- Elegí un producto --', ''));
  lista.forEach(p => sel.add(new Option(p.detalle || p.nombre || p.descripcion || p.codigo, p.codigo)));
  elegirProductoPrecio();
}

async function elegirProductoPrecio() {
  const cod = document.getElementById('precio-prod').value;
  elegido = cod ? await db.productos.get(cod) : null;
  if (elegido) {
    let costo = 0;
    for (const c of await db.recetas.where('codigo_prod').equals(cod).toArray()) {
      const ins = await db.insumos.get(c.id_insumo);
      if (ins) costo += ins.costo_unitario * cantidadEnUnidadInsumo(c, ins);
    }
    elegido.base = costo || elegido.precio_costo || 0;   // con receta: precios de hoy
    elegido.conReceta = costo > 0;
    document.getElementById('precio-venta').value = elegido.precio_ref || '';
  }
  calcularPrecio();
}

function calcularPrecio() {
  const caja = document.getElementById('precio-resultado');
  if (!elegido) { caja.textContent = 'Elegí un producto para ver la cuenta.'; return; }
  const tanda = Math.max(1, num('precio-tanda'));
  const costo = elegido.base + (num('precio-gastos') + num('precio-horas') * num('precio-hora')) / tanda;
  const venta = num('precio-venta');
  elegido.costo = costo;
  let html = `Cada uno te cuesta <b>${plata(costo)}</b>`;
  if (venta > 0 && venta <= costo) html += `<br><span class="mal">⚠️ A ese precio no ganás. Vendelo a más de ${plata(costo)}.</span>`;
  else if (venta > 0) {
    html += `<br><span class="bien">Te quedan ${plata(venta - costo)} por cada uno</span><br>Si vendés los ${tanda}: ganás ${plata((venta - costo) * tanda)}` +
      `<br>Vendiendo ${Math.ceil(costo * tanda / venta)} ya cubrís la tanda.`;
  }
  caja.innerHTML = html;
}

async function guardarPrecio() {
  if (!elegido || !(num('precio-venta') > 0)) return alert('Elegí un producto y poné el precio de venta.');
  await db.productos.update(elegido.codigo, { precio_costo: elegido.costo, precio_ref: num('precio-venta') });
  alert('Precio guardado.');
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
