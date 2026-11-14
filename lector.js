/* =========================================================
   Ajustes del libro — puedes cambiar estos textos
   ========================================================= */
const LIBRO = {
  titulo: 'The Other Shore',
  subtitulo: 'Giulia y Owen',
  autor: '',                 // p. ej. 'Marcelo' — vacío = no se muestra
  carpeta: 'capitulos'       // donde están 01.txt, 02.txt, 03.txt...
};

/* =========================================================
   A partir de aquí no hace falta tocar nada
   ========================================================= */
const $ = (s) => document.querySelector(s);
const guardar = (k, v) => { try { localStorage.setItem('tos-' + k, JSON.stringify(v)); } catch (e) {} };
const cargar = (k, def) => { try { const v = localStorage.getItem('tos-' + k); return v ? JSON.parse(v) : def; } catch (e) { return def; } };
const pad = (n) => String(n).padStart(2, '0');

const TAMANOS = [14, 15, 16, 17, 18, 19, 20, 22, 24];
const TEMAS = { papel: '#f4ecdc', sepia: '#e6d5b8', noche: '#141312' };

let caps = [];                 // capítulos publicados
let ajustes = cargar('ajustes', { letra: 17, tema: 'papel' });
let idx = 0, pag = 0, total = 1, ancho = 0;

/* ---------- Leer y convertir los capítulos ---------- */
function escapar(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function enLinea(s) {
  return escapar(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>');
}

function interpretar(texto, numero) {
  const bloques = texto.replace(/\r/g, '').split(/\n\s*\n/).map(b => b.trim().replace(/\n/g, ' ')).filter(Boolean);
  let parte = null, titulo = 'Capítulo ' + numero, lugar = [], cuerpo = [];
  let i = 0;
  while (i < bloques.length && /^#{1,2} /.test(bloques[i])) {
    if (bloques[i].startsWith('## ')) titulo = bloques[i].slice(3).trim();
    else parte = bloques[i].slice(2).trim();
    i++;
  }
  // Líneas cortas en cursiva justo debajo del título (lugar, hora, quién narra)
  while (i < bloques.length && lugar.length < 3 && /^\*[^*].*\*$/.test(bloques[i]) && bloques[i].length < 90) {
    lugar.push(bloques[i].slice(1, -1)); i++;
  }
  for (; i < bloques.length; i++) {
    const b = bloques[i];
    if (/^(-{3,}|\*{3,}|(\* ){2,}\*)$/.test(b)) cuerpo.push('<p class="ruptura">* * *</p>');
    else if (/^\*\*[^*]{1,30}:\*\*/.test(b)) cuerpo.push('<p class="msg">' + enLinea(b) + '</p>');
    else cuerpo.push('<p>' + enLinea(b) + '</p>');
  }
  // Letra capital en el primer párrafo, si empieza por letra
  const primero = cuerpo.findIndex(p => p.startsWith('<p>'));
  if (primero === 0) {
    cuerpo[0] = cuerpo[0].replace(/^<p>([A-Za-zÁÉÍÓÚÑÜáéíóúñü¿¡])/, '<p class="sin-sangria"><span class="capital">$1</span>');
  }
  return { numero, parte, titulo, lugar, cuerpo: cuerpo.join('') };
}

async function pedir(n) {
  try {
    const r = await fetch(`${LIBRO.carpeta}/${pad(n)}.txt`, { cache: 'no-cache' });
    if (!r.ok) return null;
    const t = await r.text();
    return t.trim() ? t : null;
  } catch (e) { return null; }
}

async function descubrir() {
  const lista = [];
  let n = 1;
  while (n < 1000) {
    const lote = await Promise.all([0, 1, 2, 3, 4, 5].map(k => pedir(n + k)));
    for (const t of lote) {
      if (t == null) return lista;
      lista.push(interpretar(t, n));
      n++;
    }
  }
  return lista;
}

/* ---------- Pantallas ---------- */
function mostrar(id) {
  document.querySelectorAll('.pantalla').forEach(p => p.classList.toggle('activa', p.id === id));
}
function ir(hash) {
  if (location.hash === hash) alCambiarHash(); else location.hash = hash;
}
function alCambiarHash() {
  const h = location.hash;
  if (h === '#indice' && caps.length) { pintarIndice(); mostrar('indice'); }
  else if (h === '#leer' && caps.length) { mostrar('lector'); abrir(idx, { frac: cargar('pos', {}).frac || 0 }); }
  else { mostrar('portada'); pintarPortada(); }
}

function pintarPortada() {
  const pos = cargar('pos', null);
  const visto = cargar('visto', 0);
  const btn = $('#btn-leer');
  if (!caps.length) {
    btn.textContent = 'Muy pronto';
    $('#portada-info').textContent = location.protocol === 'file:'
      ? 'Abre la página desde GitHub Pages (o un servidor local) para ver los capítulos.'
      : 'Todavía no hay capítulos publicados.';
    return;
  }
  btn.disabled = false; $('#btn-indice-portada').disabled = false;
  const posIdx = pos ? caps.findIndex(c => c.numero === pos.n) : -1;
  btn.textContent = posIdx >= 0 ? `Seguir leyendo · Capítulo ${caps[posIdx].numero}` : 'Empezar a leer';
  $('#portada-info').textContent = caps.length === 1 ? '1 capítulo publicado' : `${caps.length} capítulos publicados`;
  $('#aviso-nuevo').hidden = !(visto > 0 && caps[caps.length - 1].numero > visto);
}

function pintarIndice() {
  const ol = $('#lista-capitulos');
  const visto = cargar('visto', 0);
  ol.innerHTML = '';
  caps.forEach((c, i) => {
    if (c.parte) {
      const li = document.createElement('li');
      li.className = 'parte-titulo'; li.textContent = c.parte; ol.appendChild(li);
    }
    const li = document.createElement('li');
    const b = document.createElement('button');
    if (c.numero <= visto && i !== idx) b.classList.add('leido');
    if (i === idx && cargar('pos', null)) b.classList.add('actual');
    const nombre = c.titulo.replace(/^Cap[íi]tulo\s+\d+\s*/i, '') || c.titulo;
    b.innerHTML = `<span class="n">${c.numero}</span><span class="t">${escapar(nombre === c.titulo ? c.titulo : nombre)}`
      + (c.lugar[0] ? `<span class="l">${enLinea(c.lugar.join(' · '))}</span>` : '') + '</span>'
      + (c.numero > visto && visto > 0 ? '<span class="marca">nuevo</span>' : '');
    b.onclick = () => { idx = i; guardar('pos', { n: c.numero, frac: 0 }); ir('#leer'); };
    li.appendChild(b); ol.appendChild(li);
  });
  const actual = ol.querySelector('.actual');
  if (actual) actual.scrollIntoView({ block: 'center' });
}

/* ---------- Maquetación en páginas ---------- */
const tira = $('#tira'), marco = $('#marco');

function htmlCapitulo(c, esUltimo) {
  let h = '';
  if (c.parte) {
    h += `<section class="pagina-entera parte"><div class="grande">${escapar(c.parte)}</div><div class="adorno">❦</div></section>`;
  }
  const m = c.titulo.match(/^Cap[íi]tulo\s+(\d+)\s*(.*)$/i);
  h += '<header class="cabecera">'
    + (m ? `<div class="etiqueta">Capítulo</div><div class="numero">${m[1]}</div>`
         : `<div class="numero">${escapar(c.titulo)}</div>`)
    + c.lugar.map(l => `<div class="lugar">${enLinea(l)}</div>`).join('')
    + '</header>';
  h += c.cuerpo;
  if (esUltimo) {
    h += '<section class="pagina-entera final"><div class="adorno">❦</div><div class="grande">Continuará…</div>'
      + '<p class="pequeno">Has llegado al último capítulo publicado. El siguiente llegará pronto.</p></section>';
  }
  return h;
}

function maquetar() {
  ancho = marco.clientWidth;
  const margen = Math.round(Math.max(22, Math.min(48, ancho * 0.07)));
  const alto = marco.clientHeight - 24;
  tira.style.left = margen + 'px';
  tira.style.width = (ancho - 2 * margen) + 'px';
  tira.style.columnWidth = (ancho - 2 * margen) + 'px';
  tira.style.columnGap = (2 * margen) + 'px';
  tira.style.setProperty('--alto', alto + 'px');
  tira.style.setProperty('--letra', ajustes.letra + 'px');
}

function contarPaginas() {
  const fin = tira.querySelector('#fin');
  const x = fin.getBoundingClientRect().left - tira.getBoundingClientRect().left;
  return Math.max(1, Math.floor((x + 2) / ancho) + 1);
}

function colocar(animar) {
  tira.classList.toggle('animando', !!animar);
  tira.style.transform = `translateX(${-pag * ancho}px)`;
}

function abrir(i, donde) {
  idx = Math.max(0, Math.min(caps.length - 1, i));
  const c = caps[idx];
  maquetar();
  tira.innerHTML = htmlCapitulo(c, idx === caps.length - 1);
  const ultimo = tira.lastElementChild;
  const fin = document.createElement('span'); fin.id = 'fin';
  ultimo.appendChild(fin);
  total = contarPaginas();
  if (donde === 'ultima') pag = total - 1;
  else if (donde && typeof donde.frac === 'number') pag = Math.min(total - 1, Math.round(donde.frac * (total - 1)));
  else pag = 0;
  colocar(false);
  actualizar();
}

function actualizar() {
  const c = caps[idx];
  $('#pie-cap').textContent = c.titulo;
  $('#pie-pag').textContent = `${pag + 1} / ${total}`;
  $('#btn-indice-lector').textContent = c.titulo + ' ▾';
  guardar('pos', { n: c.numero, frac: total > 1 ? pag / (total - 1) : 0 });
  if (c.numero > cargar('visto', 0)) guardar('visto', c.numero);
}

function cambiarCapitulo(i, donde) {
  tira.classList.add('oculta');
  setTimeout(() => {
    abrir(i, donde);
    requestAnimationFrame(() => tira.classList.remove('oculta'));
  }, 220);
}

function siguiente() {
  if (pag < total - 1) { pag++; colocar(true); actualizar(); }
  else if (idx < caps.length - 1) cambiarCapitulo(idx + 1, 0);
  else colocar(true);
}
function anterior() {
  if (pag > 0) { pag--; colocar(true); actualizar(); }
  else if (idx > 0) cambiarCapitulo(idx - 1, 'ultima');
  else colocar(true);
}

/* ---------- Dedo, ratón y teclado ---------- */
const lector = $('#lector');
let toque = null;

function menusAbiertos() { return lector.classList.contains('mostrar-menus') || !$('#panel-ajustes').hidden; }
function cerrarMenus() { lector.classList.remove('mostrar-menus'); $('#panel-ajustes').hidden = true; }

marco.addEventListener('pointerdown', (e) => {
  if (e.button > 0) return;
  toque = { x: e.clientX, y: e.clientY, t: Date.now(), dx: 0, arrastre: false, id: e.pointerId };
  try { marco.setPointerCapture(e.pointerId); } catch (_) {}
});
marco.addEventListener('pointermove', (e) => {
  if (!toque || e.pointerId !== toque.id) return;
  const dx = e.clientX - toque.x, dy = e.clientY - toque.y;
  if (!toque.arrastre && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) toque.arrastre = true;
  if (toque.arrastre) {
    toque.dx = dx;
    const borde = (dx > 0 && pag === 0) || (dx < 0 && pag === total - 1);
    tira.classList.remove('animando');
    tira.style.transform = `translateX(${-pag * ancho + dx * (borde ? 0.3 : 1)}px)`;
  }
});
function soltar(e) {
  if (!toque || e.pointerId !== toque.id) return;
  const t = toque; toque = null;
  if (t.arrastre) {
    const rapido = Math.abs(t.dx) / Math.max(1, Date.now() - t.t) > 0.4;
    if (t.dx < -ancho * 0.18 || (rapido && t.dx < -20)) siguiente();
    else if (t.dx > ancho * 0.18 || (rapido && t.dx > 20)) anterior();
    else colocar(true);
    return;
  }
  if (e.type === 'pointercancel' || Date.now() - t.t > 500) return;
  if (menusAbiertos()) { cerrarMenus(); return; }
  const x = t.x - marco.getBoundingClientRect().left;
  if (x < ancho * 0.3) anterior();
  else if (x > ancho * 0.7) siguiente();
  else lector.classList.add('mostrar-menus');
}
marco.addEventListener('pointerup', soltar);
marco.addEventListener('pointercancel', soltar);

document.addEventListener('keydown', (e) => {
  if (!lector.classList.contains('activa')) return;
  if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); siguiente(); }
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); anterior(); }
  if (e.key === 'Escape') cerrarMenus();
});

let esperaResize;
window.addEventListener('resize', () => {
  clearTimeout(esperaResize);
  esperaResize = setTimeout(() => {
    if (lector.classList.contains('activa')) abrir(idx, { frac: total > 1 ? pag / (total - 1) : 0 });
  }, 150);
});

/* ---------- Ajustes de lectura ---------- */
function aplicarTema() {
  document.body.className = 'tema-' + ajustes.tema;
  document.querySelector('meta[name=theme-color]').content = TEMAS[ajustes.tema];
  document.querySelectorAll('.temas button').forEach(b => b.classList.toggle('elegido', b.dataset.tema === ajustes.tema));
}
function cambiarLetra(paso) {
  const i = TAMANOS.indexOf(ajustes.letra);
  const ni = Math.max(0, Math.min(TAMANOS.length - 1, (i < 0 ? 3 : i) + paso));
  ajustes.letra = TAMANOS[ni]; guardar('ajustes', ajustes);
  abrir(idx, { frac: total > 1 ? pag / (total - 1) : 0 });
}
$('#letra-menos').onclick = () => cambiarLetra(-1);
$('#letra-mas').onclick = () => cambiarLetra(1);
document.querySelectorAll('.temas button').forEach(b => b.onclick = () => {
  ajustes.tema = b.dataset.tema; guardar('ajustes', ajustes); aplicarTema();
});
$('#btn-ajustes').onclick = () => { const p = $('#panel-ajustes'); p.hidden = !p.hidden; };
$('#btn-a-portada').onclick = () => { cerrarMenus(); ir(''); };
$('#btn-indice-lector').onclick = () => { cerrarMenus(); ir('#indice'); };
$('#btn-cerrar-indice').onclick = () => history.length > 1 ? history.back() : ir('');
$('#btn-leer').onclick = () => {
  const pos = cargar('pos', null);
  const i = pos ? caps.findIndex(c => c.numero === pos.n) : -1;
  idx = i >= 0 ? i : 0;
  if (i < 0) guardar('pos', { n: caps[0].numero, frac: 0 });
  ir('#leer');
};
$('#btn-indice-portada').onclick = () => ir('#indice');

/* ---------- Arranque ---------- */
(async function iniciar() {
  document.title = LIBRO.titulo;
  $('#titulo-libro').textContent = LIBRO.titulo;
  $('#subtitulo-libro').textContent = LIBRO.subtitulo;
  $('#autor-libro').textContent = LIBRO.autor;
  aplicarTema();
  caps = await descubrir();
  const pos = cargar('pos', null);
  const i = pos ? caps.findIndex(c => c.numero === pos.n) : -1;
  idx = i >= 0 ? i : 0;
  window.addEventListener('hashchange', alCambiarHash);
  alCambiarHash();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (lector.classList.contains('activa')) abrir(idx, { frac: total > 1 ? pag / (total - 1) : 0 });
    });
  }
})();
