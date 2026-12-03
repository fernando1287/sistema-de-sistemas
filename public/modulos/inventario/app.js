'use strict';
/* Inventario · motor común de Mis Herramientas y Mis Materiales (Sistema de Sistemas).
   Un solo código para todos los oficios. Ver LEEME.md para formato de catálogos e integración. */
(() => {
const $ = id => document.getElementById(id);
const P = new URLSearchParams(location.search);

/* ---------- Tipos de módulo ---------- */
const TYPES = {
  herramientas: {
    title: 'Mis Herramientas', noun: 'herramienta', plural: 'herramientas', icon: '🧰', accent: '#1f5fbf',
    states: [['owned', 'La tengo', '✓'], ['broken', 'Descompuesta', '!'], ['missing', 'No la tengo', '✕']],
    priceLabel: 'Precio de compra o valor', legacyKey: 'misHerramientas'
  },
  materiales: {
    title: 'Mis Materiales', noun: 'material', plural: 'materiales', icon: '🪵', accent: '#176747',
    states: [['available', 'Disponible', '✓'], ['low', 'Poco stock', '!'], ['out', 'Sin stock', '✕']],
    priceLabel: 'Costo por unidad', legacyKey: 'misMateriales.v1'
  }
};
const tipo = TYPES[P.get('tipo')] ? P.get('tipo') : 'herramientas';
const T = TYPES[tipo];
const STATE_LABEL = Object.fromEntries([['unknown', 'Sin revisar', '?'], ...T.states].map(([k, l]) => [k, l]));
const STATE_ICON = Object.fromEntries([['unknown', 'Sin revisar', '?'], ...T.states].map(([k, , i]) => [k, i]));

/* ---------- Contexto de negocio (lo da el sistema anfitrión; en modo independiente usa valores propios) ---------- */
const negocio = (P.get('negocio') || 'independiente').replace(/[^\w-]/g, '') || 'independiente';
const negocioNombre = P.get('nombre') || '';
const defaultCatalogs = (P.get('catalogos') || 'carpinteria').split(',').map(s => s.trim()).filter(Boolean);
const scope = P.has('scope') ? P.get('scope') : 'ssb-inventario-independiente:';
const embedded = P.get('embed') === '1' && window.parent !== window;
const KEY = scope + 'inventario:' + tipo + ':' + negocio;
const PHOTO_PREFIX = KEY + '|';
/* Catálogos maestros incluidos con el módulo (solo lectura; tus cambios se guardan aparte). */
const BUILTIN = { carpinteria: 'catalogos/' + tipo + '/carpinteria.json' };

/* ---------- Utilidades ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const num = v => (v === '' || v == null || !Number.isFinite(Number(v)) || Number(v) < 0) ? null : Number(v);
const uid = () => { try { if (crypto.randomUUID) return crypto.randomUUID(); } catch {} return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); };
const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'catalogo';
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
let toastTimer;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600); }
function money(v) { try { return new Intl.NumberFormat('es-US', { style: 'currency', currency: db.currency || 'USD' }).format(v); } catch { return '$' + Number(v).toFixed(2); } }
const PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="170"><rect width="240" height="170" fill="#f1f4f8"/><path d="M90 60h60v50H90z M90 60l30-20 30 20" fill="none" stroke="#a5b4c6" stroke-width="3"/><text x="120" y="145" text-anchor="middle" fill="#7d8ea3" font-family="sans-serif" font-size="12">Sin fotografía</text></svg>');
const safeImg = s => typeof s === 'string' && (/^catalogos\/[\w-]+\/fotos\/[\w-]+\.(jpg|jpeg|png|webp)$/i.test(s) || /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(s)) ? s : '';
const safeUrl = s => { try { const u = new URL(s); return ['http:', 'https:'].includes(u.protocol) ? u.href : ''; } catch { return ''; } };

/* ---------- Fotos propias en IndexedDB (no llenan el almacenamiento principal) ---------- */
let photoDbP = null; const photoCache = new Map();
function photoDb() { return photoDbP || (photoDbP = new Promise((res, rej) => { if (!('indexedDB' in window)) return rej(new Error('sin IndexedDB')); const r = indexedDB.open('ssb-inventario-fotos', 1); r.onupgradeneeded = () => r.result.createObjectStore('fotos'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })); }
async function photoTx(mode, fn) { const d = await photoDb(); return new Promise((res, rej) => { const t = d.transaction('fotos', mode); const st = t.objectStore('fotos'); const out = fn(st); t.oncomplete = () => res(out && 'result' in out ? out.result : undefined); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); }
async function savePhoto(dataUrl) { const id = 'idb:' + PHOTO_PREFIX + uid(); try { await photoTx('readwrite', st => st.put(dataUrl, id)); photoCache.set(id, dataUrl); return id; } catch { return dataUrl; } }
async function deletePhoto(ref) { if (!ref || !ref.startsWith('idb:')) return; photoCache.delete(ref); try { await photoTx('readwrite', st => st.delete(ref)); } catch {} }
async function loadPhotos() { try { const d = await photoDb(); await new Promise((res, rej) => { const t = d.transaction('fotos'); const q = t.objectStore('fotos').openCursor(); q.onsuccess = () => { const c = q.result; if (!c) return res(); if (String(c.key).startsWith('idb:' + PHOTO_PREFIX)) photoCache.set(c.key, c.value); c.continue(); }; q.onerror = () => rej(q.error); }); } catch {} }
const photoSrc = ref => !ref ? '' : ref.startsWith('idb:') ? (photoCache.get(ref) || '') : safeImg(ref);
function compressImage(file, max = 900) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => { const i = new Image(); i.onload = () => { const s = Math.min(1, max / Math.max(i.width, i.height)); const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.width * s)); c.height = Math.max(1, Math.round(i.height * s)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .8)); }; i.onerror = () => rej(new Error('imagen')); i.src = r.result; }; r.onerror = () => rej(new Error('archivo')); r.readAsDataURL(file); }); }

/* ---------- Datos ---------- */
const masters = {};          // catálogos maestros cargados de archivos (solo lectura)
let db;                      // datos de este negocio
function blank() { return { schema: 1, tipo, negocio, current: defaultCatalogs[0] || 'carpinteria', active: [...defaultCatalogs], currency: 'USD', catalogs: {}, inv: {}, movements: {}, migrated: {} }; }
function load() { try { const raw = localStorage.getItem(KEY); const d = raw ? JSON.parse(raw) : null; return d && d.schema === 1 ? { ...blank(), ...d } : blank(); } catch { return blank(); } }
function persist() { try { localStorage.setItem(KEY, JSON.stringify(db)); return true; } catch { toast('No se pudo guardar: el almacenamiento está lleno. Descarga un respaldo.'); return false; } }
function meta(id) { return db.catalogs[id] || (db.catalogs[id] = { id, edits: {}, extra: [], order: null }); }
function catalogIds() { return [...new Set([...Object.keys(masters), ...Object.keys(db.catalogs)])].filter(id => masters[id] || db.catalogs[id]?.custom); }
function catInfo(id) { const m = masters[id], x = db.catalogs[id] || {}; return { id, name: x.name || m?.name || id, icon: x.icon || m?.icon || '📦', archived: !!x.archived, custom: !m }; }
function itemsOf(id) {
  const m = masters[id], x = db.catalogs[id] || { edits: {}, extra: [] };
  const base = (m?.items || []).map(t => ({ ...t, ...(x.edits?.[t.id] || {}), _custom: false }));
  const extra = (x.extra || []).map(t => ({ ...t, _custom: true }));
  return [...base, ...extra].map(t => ({ ...t, _cat: id, _key: id + '/' + t.id }));
}
function categoriesOf(id) { const items = itemsOf(id).filter(t => !t.archived).sort((a, b) => (a.priority || 999) - (b.priority || 999)); const found = [...new Set(items.map(t => t.category).filter(Boolean))]; const order = db.catalogs[id]?.order || masters[id]?.categories || []; return [...order.filter(c => found.includes(c) || (db.catalogs[id]?.order || []).includes(c)), ...found.filter(c => !order.includes(c))]; }
const rec = key => db.inv[key] || {};
function stateOf(t) { return rec(t._key).state || 'unknown'; }

/* ---------- Render ---------- */
document.documentElement.style.setProperty('--accent', T.accent);
document.title = T.title + (negocioNombre ? ' · ' + negocioNombre : '');
$('appTitle').textContent = T.title; $('appIcon').textContent = T.icon;
$('appBusiness').textContent = negocioNombre ? 'Sistema de ' + negocioNombre : 'Inventario del negocio';
$('backBtn').hidden = !embedded;
$('newItemBtn').textContent = '＋ Agregar ' + T.noun;
$('search').placeholder = tipo === 'materiales' ? 'Buscar por nombre, medida o categoría…' : 'Buscar herramienta, marca o categoría…';
document.querySelectorAll('[data-only]').forEach(el => { if (el.dataset.only !== tipo) el.remove(); });
$('stateFilter').innerHTML = '<option value="">Todos los estados</option>' + [['unknown', 'Sin revisar'], ...T.states].map(([k, l]) => '<option value="' + k + '">' + l + '</option>').join('') + (tipo === 'materiales' ? '<option value="belowmin">Bajo el mínimo</option>' : '') + '<option value="archived">Archivados</option>';

function currentId() { const ok = db.active.filter(id => catalogIds().includes(id) && !catInfo(id).archived); if (!ok.includes(db.current)) db.current = ok[0] || ''; return db.current; }

function render() {
  const cid = currentId();
  const actives = db.active.filter(id => catalogIds().includes(id) && !catInfo(id).archived);
  $('catalogSelect').innerHTML = actives.length ? actives.map(id => { const c = catInfo(id); return '<option value="' + esc(id) + '">' + esc(c.icon + ' ' + c.name) + '</option>'; }).join('') : '<option value="">Sin catálogos activos</option>';
  $('catalogSelect').value = cid;
  $('newItemBtn').disabled = !cid;
  const all = cid ? itemsOf(cid) : [];
  const live = all.filter(t => !t.archived);
  const cats = cid ? categoriesOf(cid) : [];
  const catF = cats.includes($('categoryFilter').value) ? $('categoryFilter').value : '';
  $('categoryFilter').innerHTML = '<option value="">Todas las categorías</option>' + cats.map(c => '<option>' + esc(c) + '</option>').join('');
  $('categoryFilter').value = catF;
  $('chips').innerHTML = ['', ...cats].map(c => '<button type="button" class="chip' + (c === catF ? ' on' : '') + '" data-cat="' + esc(c) + '">' + esc(c || 'Todas') + (c ? ' · ' + live.filter(t => t.category === c).length : '') + '</button>').join('');
  const q = norm($('search').value).trim(), sf = $('stateFilter').value;
  const list = all.filter(t => {
    if (sf === 'archived') { if (!t.archived) return false; } else if (t.archived) return false;
    if (catF && t.category !== catF) return false;
    if (sf && sf !== 'archived' && sf !== 'belowmin' && stateOf(t) !== sf) return false;
    if (sf === 'belowmin' && !belowMin(t)) return false;
    const r = rec(t._key);
    return !q || norm([t.name, t.category, t.size, t.unit, t.search, r.brand, r.model, r.location, r.supplier, r.notes].join(' ')).includes(q);
  }).sort((a, b) => (a.priority || 999) - (b.priority || 999) || String(a.name).localeCompare(String(b.name)));
  $('results').textContent = cid ? list.length + ' de ' + live.length + ' ' + T.plural + ' · orden de prioridad' : '';
  $('grid').innerHTML = !cid ? emptyBox('No hay catálogos activos', 'Abre ⚙ Catálogos para activar o crear uno.', false) : list.length ? list.map(card).join('') : emptyBox(live.length ? 'No hay resultados' : 'Este catálogo está vacío', live.length ? 'Cambia la búsqueda o los filtros.' : 'Agrega tus ' + T.plural + ' para empezar.', !live.length);
  renderStats(live);
  $('foot').textContent = 'Las fotos de catálogo son referencias visuales; tus fotos propias se marcan aparte. Los datos se guardan en este dispositivo: usa ⤓ Respaldo para conservarlos.';
}
function emptyBox(title, text, add) { return '<div class="empty"><h3>' + esc(title) + '</h3><p>' + esc(text) + '</p>' + (add ? '<button type="button" class="primary" data-act="new">＋ Agregar ' + T.noun + '</button>' : '') + '</div>'; }
function belowMin(t) { const r = rec(t._key), q = num(r.qty), m = num(r.min); return q !== null && m !== null && q <= m; }
function signals(state, key) { return T.states.map(([k, l, i]) => '<button type="button" class="sig ' + k + (state === k ? ' on' : '') + '" data-state="' + k + '"' + (key ? ' data-key="' + esc(key) + '"' : '') + ' aria-pressed="' + (state === k) + '">' + (state === k ? i + ' ' : '') + l + '</button>').join(''); }
function card(t) {
  const r = rec(t._key), st = stateOf(t), own = photoSrc(r.photo), img = own || photoSrc(t.image) || PLACEHOLDER;
  return '<article class="card st-' + st + (t.archived ? ' archived' : '') + '" data-key="' + esc(t._key) + '">' +
    '<div class="photo" data-act="edit"><img loading="lazy" src="' + esc(img) + '" alt="' + esc(t.name) + '"><span class="rank">' + (t._custom ? 'Propio' : '#' + esc(t.priority ?? '')) + '</span>' + (own ? '<span class="owntag">Foto propia</span>' : '') + '</div>' +
    '<div class="cbody"><div class="cat">' + esc(t.category || 'Sin categoría') + '</div><h3 data-act="edit">' + esc(t.name || 'Sin nombre') + '</h3>' +
    (tipo === 'materiales' ? '<div class="size">' + esc(t.size || 'Medida sin registrar') + ' · ' + esc(t.unit || 'pieza') + '</div>' : (r.brand || r.model ? '<div class="size">' + esc([r.brand, r.model].filter(Boolean).join(' · ')) + '</div>' : '')) +
    (t.archived ? '<div class="statecap">Archivado</div>' : '<div class="signals">' + signals(st, t._key) + '</div><div class="statecap">' + (st === 'unknown' ? '? Sin revisar' : esc(STATE_ICON[st] + ' ' + STATE_LABEL[st])) + (belowMin(t) ? ' · <b class="warn">bajo el mínimo</b>' : '') + '</div>' +
      '<div class="nums"><label>Cantidad<input data-field="qty" type="number" inputmode="decimal" min="0" step="any" value="' + esc(r.qty ?? '') + '" placeholder="—"></label><label>' + (tipo === 'materiales' ? 'Costo / ' + esc(t.unit || 'pieza') : 'Precio') + '<input data-field="price" type="number" inputmode="decimal" min="0" step="0.01" value="' + esc(r.price ?? '') + '" placeholder="—"></label></div>') +
    '<button type="button" class="detail" data-act="edit">Ver / editar ficha →</button></div></article>';
}
function renderStats(live) {
  const by = k => live.filter(t => stateOf(t) === k).length;
  let html = '<div class="stat"><b>' + live.length + '</b><small>' + T.plural[0].toUpperCase() + T.plural.slice(1) + '</small></div>' + [['unknown', 'Sin revisar', '?'], ...T.states].map(([k, l, i]) => '<div class="stat s-' + k + '"><b>' + by(k) + '</b><small>' + i + ' ' + l + '</small></div>').join('');
  if (tipo === 'herramientas') {
    let owned = 0, owedMissing = 0, unpriced = 0;
    for (const t of live) { const r = rec(t._key), p = num(r.price), q = num(r.qty) ?? 1, s = stateOf(t); if ((s === 'owned' || s === 'broken')) { if (p === null) unpriced++; else owned += p * q; } else if (s === 'missing' && p !== null) owedMissing += p * (num(r.qty) ?? 1); }
    html += '<div class="stat money"><b>' + money(owned) + '</b><small>Valor de lo que tengo' + (unpriced ? ' · ' + unpriced + ' sin precio' : '') + '</small></div><div class="stat money"><b>' + money(owedMissing) + '</b><small>Presupuesto pendiente de compra</small></div>';
  } else {
    let value = 0, partial = 0;
    for (const t of live) { const r = rec(t._key), p = num(r.price), q = num(r.qty); if (p !== null && q !== null) value += p * q; else if (q) partial++; }
    html += '<div class="stat money"><b>' + money(value) + '</b><small>Valor registrado' + (partial ? ' · ' + partial + ' sin costo' : '') + '</small></div><div class="stat s-low"><b>' + live.filter(belowMin).length + '</b><small>Bajo el mínimo</small></div>';
  }
  $('stats').innerHTML = html;
}

/* ---------- Edición rápida en tarjetas ---------- */
function deriveState(r, prev) {
  if (tipo !== 'materiales') return prev;
  const q = num(r.qty), m = num(r.min);
  if (q === null) return prev;
  if (q === 0) return 'out';
  if (m !== null && q <= m) return 'low';
  return prev === 'low' && m === null ? 'low' : 'available';
}
function setRec(key, patch) { const r = { ...rec(key), ...patch, updatedAt: new Date().toISOString() }; db.inv[key] = r; return r; }
$('grid').addEventListener('click', e => {
  const b = e.target.closest('[data-act],[data-state]'); if (!b) return;
  const key = b.closest('[data-key]')?.dataset.key;
  if (b.dataset.act === 'new') return openItem(null);
  if (b.dataset.act === 'edit') return openItem(key);
  if (b.dataset.state && key) {
    const cur = rec(key), s = b.dataset.state, patch = { state: cur.state === s ? 'unknown' : s };
    if (tipo === 'materiales' && patch.state === 'out') patch.qty = 0;
    else if (tipo === 'materiales' && num(cur.qty) === 0 && patch.state !== 'out') patch.qty = null;
    setRec(key, patch); persist(); render();
  }
});
$('grid').addEventListener('change', e => {
  const f = e.target.dataset.field, key = e.target.closest('[data-key]')?.dataset.key; if (!f || !key) return;
  const v = num(e.target.value); if (e.target.value !== '' && v === null) { toast('Escribe un número válido (0 o mayor).'); e.target.value = rec(key)[f] ?? ''; return; }
  const r = setRec(key, { [f]: v });
  if (f === 'qty') { const ns = deriveState(r, r.state || 'unknown'); if (ns !== r.state) r.state = ns; }
  persist(); render();
});
$('grid').addEventListener('error', e => { if (e.target.tagName === 'IMG' && e.target.src !== PLACEHOLDER) e.target.src = PLACEHOLDER; }, true);
$('catalogSelect').onchange = () => { db.current = $('catalogSelect').value; $('categoryFilter').value = ''; persist(); render(); };
$('search').oninput = render; $('categoryFilter').onchange = render; $('stateFilter').onchange = render;
$('chips').onclick = e => { const b = e.target.closest('[data-cat]'); if (b) { $('categoryFilter').innerHTML += ''; $('categoryFilter').value = b.dataset.cat; if ($('categoryFilter').value !== b.dataset.cat) { const o = document.createElement('option'); o.textContent = b.dataset.cat; $('categoryFilter').append(o); $('categoryFilter').value = b.dataset.cat; } render(); } };
$('newItemBtn').onclick = () => openItem(null);
$('backBtn').onclick = () => { try { window.parent.closeInventoryModule?.(); } catch {} };
document.querySelectorAll('dialog [data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());

/* ---------- Ficha ---------- */
let editing = null, draft = null;
function openItem(key) {
  const cid = currentId(); if (!cid) return;
  const t = key ? itemsOf(key.split('/')[0]).find(x => x._key === key) : null;
  if (key && !t) return;
  const r = t ? rec(t._key) : {};
  editing = t ? { key: t._key, cat: t._cat, id: t.id, custom: t._custom } : { key: null, cat: cid, id: null, custom: true };
  draft = { state: r.state || 'unknown', photo: r.photo || '', image: t?.image || '', components: JSON.parse(JSON.stringify(r.components || [])), maintenance: JSON.parse(JSON.stringify(r.maintenance || [])), removedPhotos: [] };
  $('itemTitle').textContent = t ? t.name : 'Agregar ' + T.noun;
  const set = (id, v) => { if ($(id)) $(id).value = v ?? ''; };
  set('fName', t?.name); set('fCategory', t?.category || $('categoryFilter').value || ''); set('fPriority', t?.priority ?? (Math.max(0, ...itemsOf(cid).map(x => x.priority || 0)) + 1));
  set('fSize', t?.size); set('fUnit', t?.unit || (t ? '' : 'pieza')); set('fDescription', r.description ?? t?.description); set('fPurpose', r.purpose ?? t?.purpose);
  set('fQty', r.qty); set('fPrice', r.price); set('fMin', r.min); set('fReserved', r.reserved); set('fBrand', r.brand); set('fModel', r.model); set('fSupplier', r.supplier); set('fSerials', r.serials); set('fLocation', r.location); set('fNotes', r.notes);
  $('fPriceLabel').textContent = T.priceLabel + ' (' + (db.currency || 'USD') + ')';
  $('categoryList').innerHTML = categoriesOf(cid).map(c => '<option value="' + esc(c) + '">').join('');
  if ($('unitList')) $('unitList').innerHTML = ['pieza', 'hoja', 'tabla', 'pie tablar', 'metro lineal', 'pie lineal', 'yarda', 'caja', 'bolsa', 'paquete', 'rollo', 'galón', 'litro', 'lata', 'botella', 'cartucho', 'kit', 'par'].map(u => '<option value="' + u + '">').join('');
  const src = safeUrl(t?.imageSource); $('refSource').hidden = !src; $('refSource').href = src || '#';
  $('archiveBtn').hidden = !t; $('archiveBtn').textContent = !t ? '' : t._custom ? 'Eliminar' : t.archived ? 'Restaurar' : 'Archivar';
  drawFormSignals(); drawPhotos(); drawComponents(); drawMaintenance(); drawMovements();
  $('itemDialog').showModal(); $('itemDialog').scrollTop = 0;
}
function drawFormSignals() { $('fSignals').innerHTML = '<button type="button" class="sig unknown' + (draft.state === 'unknown' ? ' on' : '') + '" data-fstate="unknown">? Sin revisar</button>' + T.states.map(([k, l, i]) => '<button type="button" class="sig ' + k + (draft.state === k ? ' on' : '') + '" data-fstate="' + k + '" aria-pressed="' + (draft.state === k) + '">' + (draft.state === k ? i + ' ' : '') + l + '</button>').join(''); }
$('fSignals').onclick = e => { const b = e.target.closest('[data-fstate]'); if (b) { draft.state = b.dataset.fstate; drawFormSignals(); } };
function drawPhotos() { $('refPhoto').src = photoSrc(draft.image) || PLACEHOLDER; const own = photoSrc(draft.photo); $('ownPhoto').src = own || PLACEHOLDER; $('ownPhotoDel').hidden = !own; $('ownPhotoBtn').textContent = own ? 'Cambiar' : 'Subir'; }
$('ownPhotoBtn').onclick = () => $('ownPhotoFile').click();
$('ownPhotoFile').onchange = async () => { const f = $('ownPhotoFile').files[0]; $('ownPhotoFile').value = ''; if (!f) return; if (!f.type.startsWith('image/')) return toast('Elige un archivo de imagen.'); try { const data = await compressImage(f); if (draft.photo) draft.removedPhotos.push(draft.photo); draft.photo = data; drawPhotos(); } catch { toast('No se pudo leer la imagen.'); } };
$('ownPhotoDel').onclick = () => { if (draft.photo) draft.removedPhotos.push(draft.photo); draft.photo = ''; drawPhotos(); };
function drawComponents() { if (!$('componentList')) return; $('componentList').innerHTML = draft.components.length ? draft.components.map((c, i) => '<div class="subitem"><input data-ci="' + i + '" data-k="name" placeholder="Componente o accesorio" value="' + esc(c.name) + '"><input data-ci="' + i + '" data-k="model" placeholder="Modelo / número de parte" value="' + esc(c.model) + '"><input data-ci="' + i + '" data-k="description" placeholder="Notas" value="' + esc(c.description) + '"><button type="button" class="mini danger" data-cdel="' + i + '" aria-label="Quitar">×</button></div>').join('') : '<p class="help">Sin componentes registrados.</p>'; }
function drawMaintenance() { if (!$('maintenanceList')) return; $('maintenanceList').innerHTML = draft.maintenance.length ? draft.maintenance.map((m, i) => '<div class="subitem"><input type="date" data-mi="' + i + '" data-k="date" value="' + esc(m.date) + '"><input data-mi="' + i + '" data-k="note" placeholder="Qué se hizo o qué falta reparar" value="' + esc(m.note) + '"><input data-mi="' + i + '" data-k="cost" type="number" min="0" step="0.01" placeholder="Costo" value="' + esc(m.cost ?? '') + '"><button type="button" class="mini danger" data-mdel="' + i + '" aria-label="Quitar">×</button></div>').join('') : '<p class="help">Sin registros de mantenimiento.</p>'; }
if ($('componentList')) {
  $('addComponent').onclick = () => { draft.components.push({ name: '', model: '', description: '' }); drawComponents(); };
  $('componentList').oninput = e => { const i = e.target.dataset.ci; if (i != null) draft.components[i][e.target.dataset.k] = e.target.value; };
  $('componentList').onclick = e => { const i = e.target.dataset.cdel; if (i != null) { draft.components.splice(i, 1); drawComponents(); } };
  $('addMaintenance').onclick = () => { draft.maintenance.unshift({ date: today(), note: '', cost: null }); drawMaintenance(); };
  $('maintenanceList').oninput = e => { const i = e.target.dataset.mi; if (i != null) draft.maintenance[i][e.target.dataset.k] = e.target.dataset.k === 'cost' ? num(e.target.value) : e.target.value; };
  $('maintenanceList').onclick = e => { const i = e.target.dataset.mdel; if (i != null) { draft.maintenance.splice(i, 1); drawMaintenance(); } };
}
function drawMovements() { if (!$('movementList')) return; const list = editing.key ? (db.movements[editing.key] || []) : []; $('movementList').innerHTML = list.length ? list.slice(0, 15).map(m => '<div class="mv"><span>' + esc(m.date) + '</span><b>' + (m.type === 'in' ? '＋' : m.type === 'out' ? '−' : '=') + ' ' + esc(m.qty) + '</b><span>' + esc(m.note || '') + '</span><small>→ ' + esc(m.after) + '</small></div>').join('') : '<p class="help">' + (editing.key ? 'Sin movimientos registrados.' : 'Guarda el material para registrar movimientos.') + '</p>'; }
if ($('mvAdd')) $('mvAdd').onclick = () => {
  if (!editing.key) return toast('Primero guarda el material.');
  const qty = num($('mvQty').value), type = $('mvType').value; if (qty === null) return toast('Escribe una cantidad.');
  const cur = num($('fQty').value) ?? 0; let after = type === 'in' ? cur + qty : type === 'out' ? cur - qty : qty;
  if (after < 0) return toast('La salida es mayor que la existencia registrada.');
  after = Math.round(after * 1000) / 1000;
  (db.movements[editing.key] = db.movements[editing.key] || []).unshift({ id: uid(), date: today(), type, qty, note: $('mvNote').value.trim(), after });
  $('fQty').value = after; const r = setRec(editing.key, { qty: after }); r.state = deriveState(r, r.state || 'unknown'); draft.state = r.state;
  persist(); $('mvQty').value = ''; $('mvNote').value = ''; drawMovements(); drawFormSignals(); render(); toast('Movimiento registrado.');
};
$('itemForm').addEventListener('submit', async e => {
  e.preventDefault();
  const v = id => $(id) ? $(id).value.trim() : undefined;
  const name = v('fName'), category = v('fCategory'); if (!name || !category) return toast('Escribe el nombre y la categoría.');
  for (const id of ['fQty', 'fPrice', 'fMin', 'fReserved']) if ($(id) && $(id).value !== '' && num($(id).value) === null) return toast('Revisa los números: deben ser 0 o mayores.');
  const tpl = { name, category, priority: num(v('fPriority')) || 999 };
  if (tipo === 'materiales') { tpl.size = v('fSize'); tpl.unit = v('fUnit') || 'pieza'; }
  const m = meta(editing.cat);
  let id = editing.id;
  if (editing.custom) {
    if (!id) { id = 'propio-' + uid(); m.extra.push({ id, ...tpl, image: '' }); }
    else { const i = m.extra.findIndex(x => x.id === id); if (i >= 0) m.extra[i] = { ...m.extra[i], ...tpl }; }
  } else {
    const base = masters[editing.cat].items.find(x => x.id === id) || {}; const diff = {};
    for (const [k, val] of Object.entries(tpl)) if (String(base[k] ?? '') !== String(val ?? '')) diff[k] = val;
    const prev = m.edits[id] || {}; m.edits[id] = { ...(prev.archived ? { archived: true } : {}), ...diff }; if (!Object.keys(m.edits[id]).length) delete m.edits[id];
  }
  if (category && m.order && !m.order.includes(category)) m.order.push(category);
  const key = editing.cat + '/' + id;
  let photo = draft.photo;
  if (photo && photo.startsWith('data:')) photo = await savePhoto(photo);
  for (const p of draft.removedPhotos) if (p !== photo) deletePhoto(p);
  const patch = { state: draft.state, qty: num(v('fQty')), price: num(v('fPrice')), brand: v('fBrand'), location: v('fLocation'), notes: v('fNotes'), photo };
  if (tipo === 'herramientas') Object.assign(patch, { model: v('fModel'), serials: v('fSerials'), description: v('fDescription'), purpose: v('fPurpose'), components: draft.components.filter(c => c.name || c.model || c.description), maintenance: draft.maintenance.filter(x => x.note || x.cost != null) });
  else Object.assign(patch, { min: num(v('fMin')), reserved: num(v('fReserved')), supplier: v('fSupplier') });
  if (tipo === 'materiales' && patch.state === 'out' && patch.qty > 0) return toast('Si está "Sin stock", la cantidad debe ser 0.');
  const r = setRec(key, patch);
  if (tipo === 'materiales') { if (r.state === 'out' && r.qty === null) r.qty = 0; else r.state = deriveState(r, r.state); }
  if (persist()) { $('itemDialog').close(); render(); toast(T.noun[0].toUpperCase() + T.noun.slice(1) + ' guardad' + (tipo === 'materiales' ? 'o' : 'a') + '.'); }
});
$('archiveBtn').onclick = () => {
  if (!editing?.key) return; const m = meta(editing.cat); const r = rec(editing.key);
  if (editing.custom) {
    if (!confirm('¿Eliminar esta ' + T.noun + ' y su registro de inventario? No se puede deshacer.')) return;
    m.extra = m.extra.filter(x => x.id !== editing.id); deletePhoto(r.photo); delete db.inv[editing.key]; delete db.movements[editing.key];
  } else {
    const ed = m.edits[editing.id] || {}; ed.archived = !ed.archived; if (!ed.archived) delete ed.archived; m.edits[editing.id] = ed; if (!Object.keys(ed).length) delete m.edits[editing.id];
  }
  persist(); $('itemDialog').close(); render(); toast(editing.custom ? 'Eliminado.' : (m.edits[editing.id]?.archived ? 'Archivado. Lo encuentras en el filtro "Archivados".' : 'Restaurado.'));
};

/* ---------- Administración de catálogos y categorías ---------- */
function renderAdmin() {
  const ids = catalogIds();
  $('catalogList').innerHTML = ids.map(id => { const c = catInfo(id), n = itemsOf(id).filter(t => !t.archived).length, on = db.active.includes(id);
    return '<div class="adminrow' + (c.archived ? ' dim' : '') + '"><span class="big">' + esc(c.icon) + '</span><div class="grow"><b>' + esc(c.name) + '</b><small>' + n + ' ' + T.plural + (c.custom ? ' · creado por ti' : ' · catálogo incluido') + (c.archived ? ' · archivado' : '') + '</small></div>' +
      '<label class="switch"><input type="checkbox" data-toggle="' + esc(id) + '"' + (on ? ' checked' : '') + (c.archived ? ' disabled' : '') + '> Activo</label>' +
      '<button type="button" class="mini" data-cedit="' + esc(id) + '">Editar</button><button type="button" class="mini" data-cexport="' + esc(id) + '">Exportar</button><button type="button" class="mini" data-carch="' + esc(id) + '">' + (c.archived ? 'Restaurar' : 'Archivar') + '</button>' + (c.custom ? '<button type="button" class="mini danger" data-cdel="' + esc(id) + '">Eliminar</button>' : '') + '</div>'; }).join('');
  const cid = currentId(); $('catCatalogName').textContent = cid ? catInfo(cid).name : '—'; $('newCategoryBtn').disabled = !cid;
  const cats = cid ? categoriesOf(cid) : [];
  $('categoryAdmin').innerHTML = cats.length ? cats.map((c, i) => '<div class="adminrow"><div class="grow"><b>' + esc(c) + '</b><small>' + itemsOf(cid).filter(t => !t.archived && t.category === c).length + ' ' + T.plural + '</small></div><button type="button" class="mini" data-up="' + i + '"' + (i ? '' : ' disabled') + ' aria-label="Subir">↑</button><button type="button" class="mini" data-down="' + i + '"' + (i < cats.length - 1 ? '' : ' disabled') + ' aria-label="Bajar">↓</button><button type="button" class="mini" data-rename="' + i + '">Renombrar</button></div>').join('') : '<p class="help">Sin categorías todavía.</p>';
  $('currencySelect').value = db.currency || 'USD';
}
$('adminBtn').onclick = () => { renderAdmin(); $('adminDialog').showModal(); };
$('catalogList').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.cedit) { const c = catInfo(d.cedit); const name = prompt('Nombre del catálogo:', c.name); if (!name?.trim()) return; const icon = prompt('Ícono (un emoji):', c.icon) || c.icon; const m = meta(d.cedit); m.name = name.trim(); m.icon = [...icon.trim()].slice(0, 2).join('') || c.icon; }
  else if (d.carch) { const m = meta(d.carch); m.archived = !m.archived; if (!m.archived) delete m.archived; }
  else if (d.cexport) return exportCatalog(d.cexport);
  else if (d.cdel) { const n = itemsOf(d.cdel).filter(t => db.inv[t._key]).length; if (!confirm('¿Eliminar el catálogo "' + catInfo(d.cdel).name + '"' + (n ? ' y los ' + n + ' registros de inventario asociados' : '') + '? Descarga un respaldo antes si quieres conservarlo.')) return; for (const t of itemsOf(d.cdel)) { deletePhoto(rec(t._key).photo); deletePhoto(t.image); delete db.inv[t._key]; delete db.movements[t._key]; } delete db.catalogs[d.cdel]; db.active = db.active.filter(x => x !== d.cdel); }
  persist(); renderAdmin(); render();
};
$('catalogList').onchange = e => { const id = e.target.dataset.toggle; if (!id) return; db.active = e.target.checked ? [...new Set([...db.active, id])] : db.active.filter(x => x !== id); if (e.target.checked) db.current = id; persist(); renderAdmin(); render(); };
$('newCatalogBtn').onclick = () => { const name = prompt('Nombre del oficio o catálogo (ej. Jardinería):'); if (!name?.trim()) return; let id = slug(name); while (catalogIds().includes(id)) id += '-2'; const icon = prompt('Ícono (un emoji):', '🧰') || '🧰'; db.catalogs[id] = { id, custom: true, name: name.trim(), icon: [...icon.trim()].slice(0, 2).join('') || '🧰', edits: {}, extra: [], order: [] }; db.active.push(id); db.current = id; persist(); renderAdmin(); render(); toast('Catálogo creado y activado. Está vacío: agrega tus ' + T.plural + '.'); };
$('categoryAdmin').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const cid = currentId(), m = meta(cid), cats = categoriesOf(cid); m.order = cats.slice();
  if (b.dataset.up) { const i = +b.dataset.up; [m.order[i - 1], m.order[i]] = [m.order[i], m.order[i - 1]]; }
  else if (b.dataset.down) { const i = +b.dataset.down; [m.order[i + 1], m.order[i]] = [m.order[i], m.order[i + 1]]; }
  else if (b.dataset.rename) { const old = cats[+b.dataset.rename], nn = prompt('Nuevo nombre de la categoría:', old)?.trim(); if (!nn || nn === old) return; m.order = m.order.map(c => c === old ? nn : c); for (const t of itemsOf(cid)) if (t.category === old) { if (t._custom) { const x = m.extra.find(y => y.id === t.id); x.category = nn; } else { m.edits[t.id] = { ...(m.edits[t.id] || {}), category: nn }; } } }
  persist(); renderAdmin(); render();
};
$('newCategoryBtn').onclick = () => { const cid = currentId(); const nn = prompt('Nombre de la nueva categoría:')?.trim(); if (!nn) return; const m = meta(cid); m.order = categoriesOf(cid); if (!m.order.includes(nn)) m.order.push(nn); persist(); renderAdmin(); render(); toast('Categoría creada. Asígnala al agregar o editar una ' + T.noun + '.'); };
$('currencySelect').onchange = () => { db.currency = $('currencySelect').value; persist(); render(); };

function download(obj, name) { const url = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 1)], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000); }
function exportCatalog(id) { const c = catInfo(id); const items = itemsOf(id).filter(t => !t.archived).map(t => { const o = { id: t.id, priority: t.priority, category: t.category, name: t.name }; if (t.size) o.size = t.size; if (t.unit) o.unit = t.unit; const img = t.image?.startsWith('idb:') ? photoSrc(t.image) : t.image; if (img) o.image = img; if (t.search) o.search = t.search; if (t.imageSource) o.imageSource = t.imageSource; return o; }); download({ schemaVersion: 1, tipo, catalogId: id, name: c.name, icon: c.icon, version: '1', currency: db.currency, categories: categoriesOf(id), items }, 'catalogo-' + tipo + '-' + id + '.json'); toast('Catálogo exportado.'); }
$('importCatalogBtn').onclick = () => $('importCatalogFile').click();
$('importCatalogFile').onchange = async () => {
  const f = $('importCatalogFile').files[0]; $('importCatalogFile').value = ''; if (!f) return;
  try {
    const c = JSON.parse(await f.text());
    if (c.schemaVersion !== 1 || !c.catalogId || !c.name || !Array.isArray(c.items)) throw Error('No tiene el formato de catálogo (schemaVersion, catalogId, name, items).');
    if (c.tipo && c.tipo !== tipo && TYPES[c.tipo]) throw Error('Es un catálogo de ' + c.tipo + ', no de ' + tipo + '.');
    const ids = new Set(), errors = [];
    c.items.forEach((t, i) => { if (!t.id || !t.name || !t.category) errors.push('Fila ' + (i + 1) + ': falta id, nombre o categoría'); else if (ids.has(String(t.id))) errors.push('ID repetido: ' + t.id); ids.add(String(t.id)); if (t.image && !safeImg(t.image)) errors.push('Imagen no válida en ' + t.id); });
    if (errors.length) throw Error(errors.slice(0, 4).join(' · '));
    let id = slug(c.catalogId); const isMaster = !!masters[id];
    const existing = isMaster ? null : db.catalogs[id];
    const old = new Map((existing?.extra || []).map(t => [t.id, t]));
    const nNew = c.items.filter(t => !old.has(String(t.id))).length, nUpd = c.items.length - nNew;
    if (isMaster) { if (!confirm('Ya existe el catálogo incluido "' + masters[id].name + '". Se importará como catálogo nuevo "' + c.name + ' (importado)". ¿Continuar?')) return; id = id + '-importado'; while (catalogIds().includes(id) && !db.catalogs[id]?.custom) id += '-2'; }
    if (!confirm('Vista previa del catálogo "' + c.name + '":\n• ' + c.items.length + ' ' + T.plural + '\n• ' + nNew + ' nuevos, ' + nUpd + ' actualizados\n• Tu inventario (cantidades, estados, precios) no se modifica.\n\n¿Aplicar?')) return;
    const m = db.catalogs[id] || (db.catalogs[id] = { id, custom: true, edits: {}, extra: [], order: [] });
    m.custom = true; m.name = isMaster ? c.name + ' (importado)' : c.name; m.icon = c.icon || m.icon || '📦'; m.order = Array.isArray(c.categories) ? c.categories.map(String) : (m.order || []);
    const next = new Map((m.extra || []).map(t => [t.id, t]));
    for (const t of c.items) { let image = safeImg(t.image); if (image.startsWith('data:')) image = await savePhoto(image); const prev = next.get(String(t.id)); if (prev?.image && prev.image !== image) deletePhoto(prev.image); next.set(String(t.id), { id: String(t.id), priority: num(t.priority) || 999, category: String(t.category), name: String(t.name), size: String(t.size || ''), unit: String(t.unit || (tipo === 'materiales' ? 'pieza' : '')), image, search: String(t.search || ''), imageSource: safeUrl(t.imageSource) }); }
    m.extra = [...next.values()]; if (!db.active.includes(id)) db.active.push(id); db.current = id;
    persist(); renderAdmin(); render(); toast('Catálogo importado.');
  } catch (err) { toast('No se importó: ' + err.message); }
};

/* ---------- Respaldo, importación y migración ---------- */
$('backupBtn').onclick = () => $('backupDialog').showModal();
$('exportBtn').onclick = async () => {
  const photos = {}; for (const [k, v] of photoCache) if (k.startsWith('idb:' + PHOTO_PREFIX)) photos[k.slice(('idb:' + PHOTO_PREFIX).length)] = v;
  const strip = JSON.parse(JSON.stringify(db));
  download({ app: 'ssb-inventario', tipo, schema: 1, exportedAt: new Date().toISOString(), negocio, data: strip, photos }, 'respaldo-' + tipo + '-' + negocio + '-' + today() + '.json');
  toast('Respaldo descargado.');
};
$('importBtn').onclick = () => $('importFile').click();
$('importFile').onchange = async () => {
  const f = $('importFile').files[0]; $('importFile').value = ''; if (!f) return;
  try { const data = JSON.parse(await f.text()); await importAny(data); } catch (err) { toast('Archivo no válido: ' + (err.message || 'formato desconocido')); }
};
function remapPhotoRef(ref, photos) { if (!ref?.startsWith('idb:')) return ref; const local = ref.slice(ref.indexOf('|') + 1); return photos[local] ? 'idb:' + PHOTO_PREFIX + local : ''; }
async function importAny(data) {
  if (data?.app === 'ssb-inventario') {
    if (data.tipo !== tipo) throw Error('Este respaldo es de ' + data.tipo + '.');
    const inc = data.data || {}; const photos = data.photos || {};
    const keys = Object.keys(inc.inv || {}); const nNew = keys.filter(k => !db.inv[k]).length;
    const cats = Object.keys(inc.catalogs || {}).filter(k => inc.catalogs[k]?.custom);
    if (!confirm('Vista previa del respaldo (' + (data.exportedAt || '').slice(0, 10) + '):\n• ' + keys.length + ' registros de inventario (' + nNew + ' nuevos, ' + (keys.length - nNew) + ' se actualizan)\n• ' + cats.length + ' catálogos propios\n• ' + Object.keys(photos).length + ' fotos propias\n\nLos registros con el mismo identificador se reemplazan; no se duplica nada. ¿Aplicar?')) return;
    for (const [local, val] of Object.entries(photos)) { if (safeImg(val).startsWith('data:')) { const id = 'idb:' + PHOTO_PREFIX + local; try { await photoTx('readwrite', st => st.put(val, id)); } catch {} photoCache.set(id, val); } }
    for (const [k, r] of Object.entries(inc.inv || {})) db.inv[k] = { ...r, photo: remapPhotoRef(r.photo, photos) };
    for (const [k, m] of Object.entries(inc.movements || {})) { const have = new Set((db.movements[k] || []).map(x => x.id)); db.movements[k] = [...(m || []).filter(x => !have.has(x.id)), ...(db.movements[k] || [])].sort((a, b) => String(b.date).localeCompare(String(a.date))); }
    for (const [id, m] of Object.entries(inc.catalogs || {})) { const cur = meta(id); db.catalogs[id] = { ...cur, ...m, edits: { ...(cur.edits || {}), ...(m.edits || {}) }, extra: mergeById(cur.extra || [], (m.extra || []).map(t => ({ ...t, image: remapPhotoRef(t.image, photos) || (t.image?.startsWith('idb:') ? '' : t.image) }))) }; }
    db.active = [...new Set([...db.active, ...(inc.active || [])])]; if (inc.currency) db.currency = inc.currency;
    persist(); render(); toast('Respaldo importado.'); return;
  }
  if (tipo === 'herramientas' && Array.isArray(data)) return importLegacyTools(data);
  if (tipo === 'materiales' && data?.schemaVersion === 1 && Array.isArray(data.catalogs)) return importLegacyMaterials(data);
  if (data?.schemaVersion === 1 && data.catalogId && Array.isArray(data.items)) throw Error('Es un catálogo: impórtalo desde ⚙ Catálogos.');
  throw Error('no es un respaldo de ' + T.title + '.');
}
function mergeById(a, b) { const m = new Map(a.map(x => [x.id, x])); for (const x of b) m.set(x.id, { ...(m.get(x.id) || {}), ...x }); return [...m.values()]; }

/* Versión anterior de Mis Herramientas (V2): arreglo guardado en localStorage "misHerramientas". */
async function importLegacyTools(arr, silent) {
  const master = masters.carpinteria; if (!master) throw Error('No se encontró el catálogo de carpintería.');
  const byRank = new Map(master.items.map(t => [Number(t.legacyRank || t.priority), t]));
  let used = 0, custom = 0;
  const work = [];
  for (const t of arr) {
    if (!t || typeof t !== 'object') continue;
    const tpl = byRank.get(Number(t.rank));
    const untouched = tpl && !t.image && !t.price && t.price !== 0 && !t.notes && !t.location && !t.version && !t.description && !t.purpose && !(t.components || []).length && t.inventoryState === 'missing' && t.status === 'En pausa';
    if (untouched) continue;
    work.push([t, tpl]);
  }
  if (!work.length) { if (!silent) toast('El respaldo no tiene registros propios que importar.'); return false; }
  if (!silent && !confirm('Vista previa: se importarán ' + work.length + ' herramientas de la versión anterior a "Carpintería". Si ya las importaste antes, se actualizan sin duplicarse. ¿Continuar?')) return false;
  const m = meta('carpinteria');
  for (const [t, tpl] of work) {
    let id = tpl?.id;
    if (!id) { id = 'v2-' + String(t.id ?? uid()).replace(/[^\w-]/g, ''); const item = { id, name: String(t.name || 'Sin nombre'), category: String(t.category || 'Otras'), priority: 900, image: '' }; m.extra = mergeById(m.extra, [item]); custom++; }
    else if (t.name && norm(t.name) !== norm(tpl.name)) m.edits[id] = { ...(m.edits[id] || {}), name: String(t.name) };
    const key = 'carpinteria/' + id; let photo = rec(key).photo || '';
    if (typeof t.image === 'string' && t.image.startsWith('data:image')) { if (photo) deletePhoto(photo); photo = await savePhoto(t.image); }
    const state = ['owned', 'broken', 'missing'].includes(t.inventoryState) ? t.inventoryState : (['En uso', 'Instalada'].includes(t.status) ? 'owned' : 'unknown');
    setRec(key, { state, price: num(t.price), model: String(t.version || ''), location: String(t.location || ''), notes: String(t.notes || ''), description: String(t.description || ''), purpose: String(t.purpose || ''), components: Array.isArray(t.components) ? t.components.map(c => ({ name: String(c.name || ''), model: String(c.model || ''), description: String(c.description || c.notes || '') })) : [], photo, legacyId: String(t.id ?? '') });
    used++;
  }
  db.migrated.tools = new Date().toISOString(); persist(); render();
  toast(used + ' herramientas importadas' + (custom ? ' (' + custom + ' propias)' : '') + '.'); return true;
}
/* Versión anterior de Mis Materiales: objeto guardado en localStorage "misMateriales.v1". */
async function importLegacyMaterials(data, silent) {
  const work = [];
  for (const c of data.catalogs) for (const t of c.items || []) {
    const masterT = c.id === 'carpinteria' ? masters.carpinteria?.items.find(x => x.id === t.id) : null;
    const hasInv = t.quantity != null || t.price != null || (t.state && t.state !== 'unknown') || t.supplier || t.location || t.brand || t.notes || (t.photo && String(t.photo).startsWith('data:'));
    const changed = masterT && ['name', 'category', 'size', 'unit', 'priority'].some(k => String(t[k] ?? '') !== String(masterT[k] ?? ''));
    if (masterT && !hasInv && !changed) continue;
    work.push([c, t, masterT, changed]);
  }
  if (!work.length) { if (!silent) toast('El respaldo no tiene registros propios que importar.'); return false; }
  if (!silent && !confirm('Vista previa: se importarán ' + work.length + ' materiales de la versión anterior. Si ya los importaste antes, se actualizan sin duplicarse. ¿Continuar?')) return false;
  for (const [c, t, masterT, changed] of work) {
    let cid = c.id === 'carpinteria' ? 'carpinteria' : 'v1-' + slug(c.id);
    if (cid !== 'carpinteria' && !db.catalogs[cid]) { db.catalogs[cid] = { id: cid, custom: true, name: String(c.name || 'Catálogo'), icon: '📦', edits: {}, extra: [], order: [] }; if (!db.active.includes(cid)) db.active.push(cid); }
    const m = meta(cid); let id = String(t.id);
    const tpl = { name: String(t.name || 'Sin nombre'), category: String(t.category || 'Otras'), priority: num(t.priority) || 999, size: String(t.size || ''), unit: String(t.unit || 'pieza') };
    if (masterT) { if (changed) { const d = {}; for (const k of Object.keys(tpl)) if (String(tpl[k]) !== String(masterT[k] ?? '')) d[k] = tpl[k]; m.edits[id] = { ...(m.edits[id] || {}), ...d }; } }
    else { id = cid === 'carpinteria' ? 'v1-' + id.replace(/[^\w-]/g, '') : id; m.extra = mergeById(m.extra, [{ id, ...tpl, image: '' }]); }
    const key = cid + '/' + id; let photo = rec(key).photo || '';
    if (typeof t.photo === 'string' && t.photo.startsWith('data:image')) { if (photo) deletePhoto(photo); photo = await savePhoto(t.photo); }
    setRec(key, { state: ['available', 'low', 'out'].includes(t.state) ? t.state : 'unknown', qty: num(t.quantity), price: num(t.price), supplier: String(t.supplier || ''), location: String(t.location || ''), brand: String(t.brand || ''), notes: String(t.notes || ''), photo });
  }
  db.migrated.materials = new Date().toISOString(); persist(); render();
  toast(work.length + ' materiales importados.'); return true;
}
/* Si este navegador tiene datos de la versión anterior (mismo sitio), ofrecer traerlos sin borrar los originales. */
function checkLegacy() {
  let raw = null; try { raw = localStorage.getItem(T.legacyKey); } catch {}
  const flag = tipo === 'herramientas' ? 'tools' : 'materials';
  if (!raw || db.migrated[flag]) return;
  const ban = $('migrationBanner'); ban.hidden = false;
  ban.innerHTML = '<span>Encontré datos de la versión anterior de ' + esc(T.title) + ' en este navegador.</span><button type="button" class="primary mini" id="migrateNow">Importarlos</button><button type="button" class="mini" id="migrateLater">Ahora no</button>';
  $('migrateNow').onclick = async () => { try { const d = JSON.parse(raw); const ok = tipo === 'herramientas' ? await importLegacyTools(d) : await importLegacyMaterials(d); if (ok) ban.hidden = true; } catch { toast('No se pudieron leer los datos anteriores.'); } };
  $('migrateLater').onclick = () => { ban.hidden = true; };
}

/* ---------- Inicio ---------- */
async function boot() {
  db = load();
  await Promise.all(Object.entries(BUILTIN).map(async ([id, url]) => { try { const r = await fetch(url, { cache: 'no-cache' }); if (r.ok) { const c = await r.json(); if (c.schemaVersion === 1 && Array.isArray(c.items)) masters[id] = c; } } catch {} }));
  await loadPhotos();
  if (!Object.keys(masters).length && !Object.values(db.catalogs).some(c => c.custom)) $('grid').innerHTML = emptyBox('No se pudo cargar el catálogo', 'Conéctate a internet una vez para descargarlo.', false);
  render(); checkLegacy();
  try { navigator.storage?.persist?.(); } catch {}
}
window.inventario = { tipo, negocio, key: KEY, get data() { return db; }, render, importAny };  // interfaz para el sistema anfitrión y pruebas
boot();
})();
