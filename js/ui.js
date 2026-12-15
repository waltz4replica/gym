// Piezas de interfaz compartidas: iconos, hojas (paneles), diálogos, avisos y formato.
import { S } from './state.js';
import { esc, num, toUnit, fmtClock } from './util.js';

// ---------------------------------------------------------------- Iconos (SVG en línea)
const P = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  up: '<path d="M6 15l6-6 6 6"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  more: '<circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.6 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
  play: '<path d="M7 5v14l12-7z" fill="currentColor"/>',
  clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 21l1-4h4l1 4"/>',
  dumbbell: '<path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12"/><rect x="5" y="7" width="2" height="10" rx="1"/><rect x="17" y="7" width="2" height="10" rx="1"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  chart: '<path d="M4 20V4M4 20h16"/><path d="M7 15l4-5 3 3 5-6"/>',
  home: '<path d="M4 11l8-7 8 7v8.5a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19.5V11z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  repeat: '<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>',
  scale: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M8.5 9a5 5 0 0 1 7 0l-2.2 2.6a1.7 1.7 0 0 0-2.6 0z"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15v3M8 18h.01M12 18h.01"/>',
  note: '<path d="M5 4h10l4 4v12H5z"/><path d="M14 4v5h5M8 13h8M8 17h5"/>',
  swap: '<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 16V5M7 10l5-5 5 5M5 20h14"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
  flame: '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.2 1.6 1 2.5 2 2.5-1-3 0-6 1-8z"/>',
  plate: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>',
  share: '<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
  ruler: '<path d="M3 16L16 3l5 5L8 21z"/><path d="M7 12l2 2M10 9l2 2M13 6l2 2"/>',
  sound: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/>',
  grip: '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/>',
};
export const ico = (name, cls = '') =>
  `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;

// ---------------------------------------------------------------- Disco dibujado
// Disco olímpico visto de frente; cls elige el color (rojo por defecto, blue, yellow, green, ghost)
let paN = 0;
export function plateArt(cls = '', label = '') {
  const id = 'pa' + ++paN;
  return `<svg class="plate-art ${cls}" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="${id}g" cx="38%" cy="34%" r="78%"><stop offset="0" stop-color="#f6f7f9"/><stop offset=".55" stop-color="#bcc1c8"/><stop offset="1" stop-color="#737a83"/></radialGradient>
      <path id="${id}t" d="M30,100 a70,70 0 1,1 140,0"/>
    </defs>
    <circle cx="100" cy="100" r="99" class="pa-rim"/>
    <circle cx="100" cy="100" r="89" class="pa-face"/>
    <circle cx="100" cy="100" r="83" class="pa-ring"/>
    <circle cx="100" cy="100" r="49" class="pa-groove"/>
    ${label ? `<text class="pa-txt"><textPath href="#${id}t" startOffset="50%" text-anchor="middle">${label}</textPath></text>` : ''}
    <circle cx="100" cy="100" r="31" fill="url(#${id}g)" stroke="rgba(0,0,0,.28)" stroke-width="2"/>
    <circle cx="100" cy="100" r="13" class="pa-hole"/>
  </svg>`;
}

// ---------------------------------------------------------------- Formato con unidades
export const unit = () => S.settings.unit || 'kg';
// kg internos -> número en la unidad elegida (redondeado)
export const wNum = (kg) => {
  if (kg == null) return null;
  const v = toUnit(kg, unit());
  return Math.round(v * 100) / 100;
};
export const W = (kg, dec = 2) => (kg == null ? '–' : `${num(wNum(kg), dec)} ${unit()}`);
export const Wn = (kg, dec = 2) => (kg == null ? '' : num(wNum(kg), dec));
// Valor para un input (con coma decimal)
export const wInput = (kg) => (kg == null ? '' : String(Math.round(toUnit(kg, unit()) * 100) / 100).replace('.', ','));
export const volTxt = (kgVol) => {
  const v = toUnit(kgVol, unit());
  if (v >= 100000) return `${num(v / 1000, 0)} t`.replace(' t', unit() === 'kg' ? ' t' : ' mil lb');
  if (v >= 10000) return unit() === 'kg' ? `${num(v / 1000, 1)} t` : `${num(v / 1000, 1)} mil lb`;
  return `${num(v, 0)} ${unit()}`;
};

// Texto de una serie según el tipo de ejercicio
export function setText(s, kind) {
  if (kind === 'time') return s.t ? fmtClock(s.t) : '–';
  if (kind === 'cardio') {
    const parts = [];
    if (s.d) parts.push(`${num(s.d, 2)} km`);
    if (s.t) parts.push(fmtClock(s.t));
    return parts.join(' · ') || '–';
  }
  if (kind === 'bw') {
    if (s.w) return `+${Wn(s.w)} ${unit()} × ${s.r || 0}`;
    return `${s.r || 0} reps`;
  }
  return `${Wn(s.w || 0)} ${unit()} × ${s.r || 0}`;
}
export const setShort = (s, kind) => {
  if (kind === 'time') return s.t ? fmtClock(s.t) : '';
  if (kind === 'cardio') return [s.d ? num(s.d, 2) + ' km' : '', s.t ? fmtClock(s.t) : ''].filter(Boolean).join(' ');
  if (kind === 'bw') return (s.w ? `+${Wn(s.w)}×` : '') + (s.r ?? '');
  return s.w != null || s.r != null ? `${Wn(s.w || 0)}×${s.r ?? 0}` : '';
};

// ---------------------------------------------------------------- Hojas
const stack = [];
const root = () => document.getElementById('sheets');
let hist = false;
try {
  hist = typeof history.pushState === 'function';
} catch {}
let skipPop = 0;

export function openSheet(def) {
  // def: { id, title, body(), foot?(), head?() (botones extra), full, cls, onClose, back }
  closeSheet(def.id, true);
  if (def.back === undefined) def.back = stack.length > 0;
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap' + (def.full ? ' full' : '') + (def.cls ? ' ' + def.cls : '');
  wrap.dataset.sheet = def.id;
  wrap.innerHTML = `<div class="scrim" data-act="sheet-close"></div>
  <section class="sheet" role="dialog" aria-modal="true" aria-labelledby="sh-${def.id}-t">
    <header class="sheet-head"></header>
    <div class="sheet-body"></div>
    <footer class="sheet-foot"></footer>
  </section>`;
  root().appendChild(wrap);
  const entry = { def, el: wrap };
  stack.push(entry);
  paint(entry);
  document.body.classList.add('has-sheet');
  requestAnimationFrame(() => wrap.classList.add('open'));
  if (hist) {
    try {
      history.pushState({ hierro: stack.length }, '');
    } catch {
      hist = false;
    }
  }
  const f = wrap.querySelector('[autofocus]');
  if (f) setTimeout(() => f.focus(), 60);
  return entry;
}

function paint(entry) {
  const { def, el } = entry;
  const head = el.querySelector('.sheet-head');
  const title = typeof def.title === 'function' ? def.title() : def.title || '';
  head.innerHTML = `<button class="icon-btn" data-act="sheet-close" aria-label="${def.back ? 'Atrás' : 'Cerrar'}">${ico(def.back ? 'back' : def.full ? 'down' : 'x')}</button>
    <h2 id="sh-${def.id}-t">${title}</h2>
    <div class="head-extra">${def.head ? def.head() : ''}</div>`;
  el.querySelector('.sheet-body').innerHTML = def.body();
  const foot = el.querySelector('.sheet-foot');
  const fh = def.foot ? def.foot() : '';
  foot.innerHTML = fh;
  foot.hidden = !fh;
  def.after?.();
}

export function refreshSheet(id, part) {
  const entry = stack.find((s) => s.def.id === id);
  if (!entry) return false;
  const body = entry.el.querySelector('.sheet-body');
  const top = body.scrollTop;
  if (part === 'body') {
    body.innerHTML = entry.def.body();
    entry.def.after?.();
  } else paint(entry);
  body.scrollTop = top;
  return true;
}
export const isOpen = (id) => stack.some((s) => s.def.id === id);
export const topSheet = () => stack[stack.length - 1]?.def.id;
export const sheetEl = (id) => stack.find((s) => s.def.id === id)?.el;

export function closeSheet(id, silent = false) {
  const idx = id ? stack.findIndex((s) => s.def.id === id) : stack.length - 1;
  if (idx < 0) return;
  const [entry] = stack.splice(idx, 1);
  const el = entry.el;
  el.classList.remove('open');
  el.classList.add('closing');
  const rm = () => el.remove();
  el.addEventListener('transitionend', rm, { once: true });
  setTimeout(rm, 400);
  if (!stack.length) document.body.classList.remove('has-sheet');
  if (!silent) entry.def.onClose?.();
  if (hist && !silent) {
    try {
      if (history.state && history.state.hierro) {
        skipPop++;
        history.back();
      }
    } catch {}
  }
}
export const closeAll = () => {
  while (stack.length) closeSheet();
};

window.addEventListener('popstate', () => {
  if (skipPop > 0) {
    skipPop--;
    return;
  }
  if (document.querySelector('.dialog-wrap')) {
    document.querySelector('.dialog-wrap [data-cancel]')?.click();
    return;
  }
  const top = stack[stack.length - 1];
  if (top) {
    // Cierre por el botón Atrás del sistema: la entrada del historial ya no existe
    const [entry] = stack.splice(stack.length - 1, 1);
    entry.el.classList.remove('open');
    setTimeout(() => entry.el.remove(), 350);
    if (!stack.length) document.body.classList.remove('has-sheet');
    entry.def.onClose?.();
  }
});

// ---------------------------------------------------------------- Diálogo
// ask({ title, text, buttons: [{ label, value, kind: 'primary'|'danger'|'' }], input?: {value, placeholder, type} })
export function ask({ title, text = '', buttons, input, html = '' }) {
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = 'dialog-wrap';
    const btns = buttons || [
      { label: 'Cancelar', value: false },
      { label: 'Aceptar', value: true, kind: 'primary' },
    ];
    wrap.innerHTML = `<div class="scrim" data-cancel></div>
      <div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-t">
        <h3 id="dlg-t">${esc(title)}</h3>
        ${text ? `<p>${esc(text)}</p>` : ''}${html}
        ${input ? `<input id="dlg-in" class="field" type="${input.type || 'text'}" inputmode="${input.inputmode || 'text'}" value="${esc(input.value ?? '')}" placeholder="${esc(input.placeholder || '')}" maxlength="80">` : ''}
        <div class="dialog-btns ${btns.length > 2 ? 'stack' : ''}">${btns
          .map((b, i) => `<button class="btn ${b.kind || 'ghost'}" data-i="${i}">${esc(b.label)}</button>`)
          .join('')}</div>
      </div>`;
    document.body.appendChild(wrap);
    requestAnimationFrame(() => wrap.classList.add('open'));
    const inp = wrap.querySelector('#dlg-in');
    const out = (v) => (inp ? { value: v, text: inp.value } : v);
    let closed = false;
    const done = (v) => {
      if (closed) return;
      closed = true;
      wrap.classList.remove('open');
      setTimeout(() => wrap.remove(), 200);
      document.removeEventListener('keydown', key);
      resolve(out(v));
    };
    const cancelValue = btns.find((b) => b.value === false || b.value === null)?.value ?? false;
    const key = (e) => {
      if (e.key === 'Escape') done(cancelValue);
      if (e.key === 'Enter' && inp) {
        e.preventDefault();
        const prim = btns.find((b) => b.kind === 'primary');
        done(prim ? prim.value : cancelValue);
      }
    };
    document.addEventListener('keydown', key);
    wrap.addEventListener('click', (e) => {
      if (e.target.closest('[data-cancel]')) return done(cancelValue);
      const b = e.target.closest('button[data-i]');
      if (!b) return;
      done(btns[+b.dataset.i].value);
    });
    setTimeout(() => (inp || wrap.querySelector('.btn.primary') || wrap.querySelector('.btn'))?.focus(), 50);
    if (inp) setTimeout(() => inp.select(), 60);
  });
}
export const confirmDanger = (title, text, label = 'Eliminar') =>
  ask({
    title,
    text,
    buttons: [
      { label: 'Cancelar', value: false },
      { label, value: true, kind: 'danger' },
    ],
  });

// ---------------------------------------------------------------- Avisos
let toastTimer;
export function toast(msg, opts = {}) {
  let el = document.getElementById('toast');
  clearTimeout(toastTimer);
  el.innerHTML = `<span>${esc(msg)}</span>${opts.action ? `<button class="toast-btn">${esc(opts.action)}</button>` : ''}`;
  el.classList.add('show');
  el.classList.toggle('err', !!opts.error);
  if (opts.action) el.querySelector('.toast-btn').onclick = () => {
    el.classList.remove('show');
    opts.onAction?.();
  };
  toastTimer = setTimeout(() => el.classList.remove('show'), opts.ms || (opts.action ? 6000 : 2600));
}

export function hideToast() {
  clearTimeout(toastTimer);
  document.getElementById('toast')?.classList.remove('show');
}

// ---------------------------------------------------------------- Varios
export const vibrate = (p) => {
  if (!S.settings.vibrate) return;
  try {
    navigator.vibrate?.(p);
  } catch {}
};

let actx = null;
export function audioUnlock() {
  if (!S.settings.sound) return;
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume().catch(() => {});
  } catch {}
}
export function beep(times = 3) {
  if (!S.settings.sound || !actx) return;
  try {
    const t0 = actx.currentTime + 0.02;
    for (let i = 0; i < times; i++) {
      const o = actx.createOscillator();
      const g = actx.createGain();
      o.type = 'sine';
      o.frequency.value = i === times - 1 ? 1320 : 880;
      g.gain.setValueAtTime(0.0001, t0 + i * 0.28);
      g.gain.exponentialRampToValueAtTime(0.35, t0 + i * 0.28 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.28 + 0.22);
      o.connect(g).connect(actx.destination);
      o.start(t0 + i * 0.28);
      o.stop(t0 + i * 0.28 + 0.25);
    }
  } catch {}
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('Copiado al portapapeles');
    return true;
  } catch {
    // Alternativa: selección manual
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {}
    ta.remove();
    toast(ok ? 'Copiado al portapapeles' : 'No se ha podido copiar', { error: !ok });
    return ok;
  }
}

// Elemento vacío con ilustración
export const emptyState = (icon, title, text, action = '') =>
  `<div class="empty">${ico(icon, 'empty-ico')}<h3>${title}</h3><p>${text}</p>${action}</div>`;

// Guarda un archivo: en el visor de Claude con su capacidad de descargas,
// y en el navegador con un enlace de descarga. Devuelve true si se ofreció.
export async function saveFile(filename, text, mime = 'application/json') {
  const claude = window.claude;
  if (claude?.use) {
    let dl = null;
    try {
      dl = await claude.use('downloads');
    } catch {}
    if (dl) {
      try {
        await dl.save({ filename, data: text });
        toast('Archivo guardado');
        return true;
      } catch (e) {
        const code = e && e.code;
        if (code === 'declined') return false;
        if (code === 'rate_limited') {
          toast('Espera un momento y vuelve a intentarlo');
          return false;
        }
        if (code === 'host_unavailable') {
          toast('Esta app no puede guardar archivos: ábrela en un navegador', { error: true });
          return false;
        }
      }
    }
    // Sin descargas en este visor: se ofrece copiar el contenido
    const ok = await ask({
      title: 'No se puede descargar aquí',
      text: 'Este visor no permite guardar archivos. Puedes copiar el contenido y pegarlo en una nota o un archivo.',
      buttons: [
        { label: 'Cancelar', value: false },
        { label: 'Copiar', value: true, kind: 'primary' },
      ],
    });
    if (ok) return copyText(text);
    return false;
  }
  try {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    toast('Descarga iniciada');
    return true;
  } catch {
    return copyText(text);
  }
}
