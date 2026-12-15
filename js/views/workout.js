// Editor de entrenos: entreno en curso, edición de entrenos pasados y selector de ejercicios.
import { A, I, C, nav, keepFocus, tickers } from '../actions.js';
import { S, exById, allExercises, saveWorkout, deleteWorkout, setCurrent, touchCurrent, lastSession, exHistory, newId, workoutStats, livePRs, workoutPRs, setExMeta, isWork, PR_LABEL } from '../state.js';
import { MUSCLES } from '../exercises.js';
import { ico, openSheet, closeSheet, refreshSheet, isOpen, ask, confirmDanger, toast, unit, wInput, setShort, setText, volTxt, vibrate, audioUnlock, beep, sheetEl, plateArt, hideToast } from '../ui.js';
import { esc, parseNum, parseClock, fromUnit, fmtClock, fmtDur, norm, dateStr, parseDate } from '../util.js';

// Borrador en edición cuando no es el entreno en curso
let editDraft = null;
const draft = () => (isOpen('wk') && editDraft ? editDraft : S.current);
const isLive = () => !editDraft;

const blankSet = (type = 'n') => ({ type, w: null, r: null, t: null, d: null, done: false });
const newEx = (exId, n = 1, target = '', ss = null) => {
  const ex = { k: newId(), exId, note: '', target, sets: Array.from({ length: Math.max(1, n) }, () => blankSet()) };
  if (ss) ex.ss = ss;
  return ex;
};
// Ejercicios de la misma superserie, en orden
export const ssGroup = (d, ex) => (ex.ss ? d.exercises.filter((x) => x.ss === ex.ss) : [ex]);

const partOfDay = (h) => (h < 6 ? 'de madrugada' : h < 12 ? 'de mañana' : h < 15 ? 'de mediodía' : h < 21 ? 'de tarde' : 'de noche');

// ---------------------------------------------------------------- Empezar
export async function startWorkout({ name, exercises = [], routineId = null } = {}) {
  if (S.current) {
    const r = await ask({
      title: 'Ya tienes un entreno en curso',
      text: '¿Quieres continuarlo o descartarlo y empezar uno nuevo?',
      buttons: [
        { label: 'Continuar el actual', value: 'go', kind: 'primary' },
        { label: 'Descartar y empezar nuevo', value: 'new', kind: 'danger' },
        { label: 'Cancelar', value: false },
      ],
    });
    if (r === 'go') return openLive();
    if (r !== 'new') return;
  }
  const now = Date.now();
  setCurrent({
    id: newId(),
    name: name || `Entreno ${partOfDay(new Date(now).getHours())}`,
    start: now,
    routineId,
    notes: '',
    exercises,
  });
  editDraft = null;
  nav.render();
  openLive();
  if (!exercises.length) setTimeout(() => openPicker({ onPick: addExercises }), 250);
}

// Mantener la pantalla encendida durante el entreno
let wakeLock = null;
// ¿Puede esta página mantener la pantalla encendida? (en algunos visores no)
export const canWakeLock = () => {
  try {
    if (!navigator.wakeLock) return false;
    const p = document.permissionsPolicy || document.featurePolicy;
    return p?.allowsFeature ? p.allowsFeature('screen-wake-lock') : true;
  } catch {
    return false;
  }
};
export async function keepAwake(on) {
  try {
    if (on && S.current && S.settings.wakeLock && canWakeLock() && document.visibilityState === 'visible') {
      if (!wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener?.('release', () => (wakeLock = null));
      }
    } else if (!on && wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch {
    wakeLock = null;
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && S.current) keepAwake(true);
});

export function openLive() {
  if (!S.current) return;
  editDraft = null;
  keepAwake(true);
  openSheet({
    id: 'wk',
    full: true,
    cls: 'wk-sheet',
    title: () => `<span class="wk-live-dot"></span><span class="wk-elapsed">${fmtClock((Date.now() - S.current.start) / 1000)}</span>`,
    head: () => `<button class="btn primary sm" data-act="wk-finish">Terminar</button>`,
    body: renderBody,
    foot: renderFoot,
    onClose: () => nav.render(),
  });
}

// Editar un entreno guardado (o registrar uno pasado si w es null)
export function openEdit(w) {
  const now = new Date();
  if (w) editDraft = JSON.parse(JSON.stringify(w));
  else {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Math.max(0, now.getHours() - 1), 0).getTime();
    editDraft = { id: newId(), name: 'Entreno', start, end: start + 3600000, notes: '', exercises: [], isNew: true };
  }
  for (const ex of editDraft.exercises) {
    ex.k ||= newId();
    for (const s of ex.sets) s.done = true;
  }
  openSheet({
    id: 'wk',
    full: true,
    cls: 'wk-sheet',
    title: () => (editDraft?.isNew ? 'Registrar entreno' : 'Editar entreno'),
    head: () => `<button class="btn primary sm" data-act="wk-save-edit">Guardar</button>`,
    body: renderBody,
    foot: () => '',
    onClose: () => {
      editDraft = null;
    },
  });
}

// ---------------------------------------------------------------- Pintar
function renderBody() {
  const d = draft();
  if (!d) return '';
  const top = isLive()
    ? `<p class="wk-meta">Empezado a las ${new Date(d.start).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</p>`
    : (() => {
        const sd = new Date(d.start);
        const dur = Math.round(((d.end || d.start) - d.start) / 60000);
        return `<div class="wk-when">
          <label>Fecha<input id="wk-date" class="field" type="date" value="${dateStr(sd)}" max="${dateStr(new Date())}" data-ch="wk-when"></label>
          <label>Hora<input id="wk-time" class="field" type="time" value="${String(sd.getHours()).padStart(2, '0')}:${String(sd.getMinutes()).padStart(2, '0')}" data-ch="wk-when"></label>
          <label>Minutos<input id="wk-dur" class="field" type="text" inputmode="numeric" value="${dur}" data-ch="wk-when"></label>
        </div>`;
      })();
  return `<div class="wk">
    <input id="wk-name" class="wk-name" value="${esc(d.name)}" data-in="wk-name" maxlength="60" aria-label="Nombre del entreno" autocomplete="off">
    ${top}
    <div class="wk-list">${d.exercises.map((ex, i) => card(d, ex, i)).join('') || `<div class="wk-empty">${plateArt('ghost')}<p>Añade tu primer ejercicio para empezar a registrar series.</p></div>`}</div>
    <button class="btn block soft" data-act="wk-add-ex">${ico('plus')} Añadir ejercicio</button>
    <label class="wk-notes-l">Notas del entreno<textarea id="wk-notes" class="field" rows="2" data-in="wk-notes" placeholder="Cómo te has sentido, molestias, etc.">${esc(d.notes || '')}</textarea></label>
    ${
      isLive()
        ? `<button class="btn block danger-ghost" data-act="wk-discard">${ico('trash')} Descartar entreno</button>`
        : editDraft.isNew
          ? ''
          : `<button class="btn block danger-ghost" data-act="wk-delete">${ico('trash')} Eliminar entreno</button>`
    }
  </div>`;
}

const COLS = {
  wr: ['kg', 'Reps'],
  bw: ['+kg', 'Reps'],
  time: ['Tiempo', ''],
  cardio: ['Km', 'Tiempo'],
};
const typeLabel = { w: 'C', d: 'D', f: 'F' };

function card(d, ex, idx) {
  const e = exById(ex.exId);
  const kind = e.k;
  const prev = lastSession(ex.exId, d.start, d.id);
  const cols = COLS[kind].map((c) => (c === 'kg' || c === '+kg' ? c.replace('kg', unit()) : c));
  const prRows = new Set(livePRs({ ...d, exercises: [ex] }).map((p) => p.i));
  let n = 0;
  const rows = ex.sets
    .map((s, i) => {
      if (s.type !== 'w') n++;
      const label = typeLabel[s.type] || n;
      const p = prev?.sets[i];
      const ph = placeholderFor(ex, i, prev);
      const pTxt = p ? setShort(p, kind) : '';
      const f1 = kind === 'time' ? 't' : kind === 'cardio' ? 'd' : 'w';
      const f2 = kind === 'time' ? null : kind === 'cardio' ? 't' : 'r';
      const val = (f, v) => {
        if (v == null) return '';
        if (f === 'w') return wInput(v);
        if (f === 't') return fmtClock(v);
        return String(v).replace('.', ',');
      };
      const inp = (f) =>
        `<input id="in-${ex.k}-${i}-${f}" class="set-in" type="text" inputmode="${f === 'r' ? 'numeric' : f === 't' ? 'text' : 'decimal'}" value="${esc(val(f, s[f]))}" placeholder="${esc(ph[f] ?? '')}" data-in="set" data-k="${ex.k}" data-i="${i}" data-f="${f}" aria-label="${f === 'w' ? 'Peso' : f === 'r' ? 'Repeticiones' : f === 't' ? 'Tiempo' : 'Distancia'} serie ${i + 1}" autocomplete="off" enterkeyhint="next">`;
      return `<div class="set-row ${s.done ? 'done' : ''} ${prRows.has(i) ? 'is-pr' : ''} t-${s.type}" id="row-${ex.k}-${i}">
        <button class="set-n" data-act="set-type" data-k="${ex.k}" data-i="${i}" aria-label="Tipo de serie">${prRows.has(i) ? ico('trophy') : label}</button>
        <button class="set-prev" data-act="set-copy" data-k="${ex.k}" data-i="${i}" ${pTxt ? '' : 'disabled'} aria-label="Copiar serie anterior">${esc(pTxt || '—')}</button>
        <div class="set-f">${inp(f1)}</div>
        <div class="set-f">${f2 ? inp(f2) : ''}</div>
        <button class="set-ok" data-act="set-done" data-k="${ex.k}" data-i="${i}" aria-label="Serie hecha" aria-pressed="${s.done ? 'true' : 'false'}">${ico('check')}</button>
      </div>`;
    })
    .join('');
  const meta = S.exmeta[ex.exId];
  const grp = ssGroup(d, ex);
  const ssPos = grp.length > 1 ? grp.indexOf(ex) : -1;
  const ssCls = ssPos < 0 ? '' : ` ss ${ssPos === 0 ? 'ss-first' : ''} ${ssPos === grp.length - 1 ? 'ss-last' : ''}`;
  return `<article class="wk-card${ssCls}" id="wkc-${ex.k}">
    ${ssPos === 0 ? `<span class="ss-tag">${ico('repeat')} Superserie · ${grp.length} ejercicios</span>` : ''}
    <header class="wk-card-h">
      <button class="wk-ex-name" data-act="ex-open" data-id="${esc(ex.exId)}"><strong>${esc(e.n)}</strong><span>${esc(e.m)}${ex.target ? ` · objetivo ${ex.sets.length}×${esc(ex.target)}` : ''}${meta?.rest ? ` · descanso ${fmtClock(meta.rest)}` : ''}</span></button>
      <button class="icon-btn" data-act="wk-ex-menu" data-k="${ex.k}" aria-label="Opciones del ejercicio">${ico('more')}</button>
    </header>
    ${meta?.note ? `<p class="wk-pin">${ico('note')} ${esc(meta.note)}</p>` : ''}
    ${progressionHint(d, ex)}
    ${ex.showNote || ex.note ? `<textarea id="note-${ex.k}" class="field wk-ex-note" rows="1" placeholder="Nota de hoy para este ejercicio" data-in="ex-note" data-k="${ex.k}">${esc(ex.note || '')}</textarea>` : ''}
    <div class="set-head"><span>Serie</span><span>Anterior</span><span>${esc(cols[0])}</span><span>${esc(cols[1])}</span><span>${ico('check')}</span></div>
    ${rows}
    <button class="btn sm ghost add-set" data-act="set-add" data-k="${ex.k}">${ico('plus')} Añadir serie</button>
  </article>`;
}

// Serie de referencia: la misma de la sesión anterior, si no la última de hoy con datos,
// y si no la última de la sesión anterior.
const hasVals = (s) => s && (s.w != null || s.r != null || s.t != null || s.d != null);
function suggestFor(ex, i, prev) {
  if (hasVals(prev?.sets[i])) return prev.sets[i];
  for (let j = i - 1; j >= 0; j--) if (hasVals(ex.sets[j])) return ex.sets[j];
  const ps = prev?.sets.filter((s) => s.type !== 'w') || [];
  return ps.length ? ps[ps.length - 1] : null;
}
// Progresión: si la última vez llegaste al tope del rango de repeticiones en
// todas las series de trabajo, se sugiere subir el peso un incremento.
export function suggestProgression(d, ex) {
  const e = exById(ex.exId);
  if (e.k !== 'wr' || !ex.target) return null;
  const m = /^\s*(\d+)\s*(?:[-–]|a)\s*(\d+)/.exec(ex.target) || /^\s*(\d+)\s*$/.exec(ex.target);
  if (!m) return null;
  const hi = +(m[2] || m[1]);
  const prev = lastSession(ex.exId, d.start, d.id);
  const work = prev?.sets.filter((s) => s.type !== 'w' && s.w && s.r) || [];
  if (!work.length) return null;
  const top = Math.max(...work.map((s) => s.w));
  const topSets = work.filter((s) => s.w === top);
  if (!topSets.every((s) => s.r >= hi)) return null;
  const step = fromUnit(S.settings.step || 2.5, unit());
  return { w: top + step, from: top, hi };
}
function progressionHint(d, ex) {
  const p = suggestProgression(d, ex);
  if (!p) return '';
  const pending = ex.sets.some((s) => s.type !== 'w' && !s.done && (s.w == null || s.w < p.w));
  if (!pending) return '';
  return `<button class="wk-hint" data-act="prog-apply" data-k="${ex.k}">${ico('up')}<span><strong>Sube a ${wInput(p.w)} ${unit()}</strong><span>La última vez hiciste ${p.hi} o más reps en todas las series con ${wInput(p.from)} ${unit()}. Toca para aplicarlo.</span></span></button>`;
}
A['prog-apply'] = (el) => {
  const ex = findEx(el.dataset.k);
  const p = ex && suggestProgression(draft(), ex);
  if (!p) return;
  for (const s of ex.sets) if (s.type !== 'w' && !s.done) s.w = p.w;
  save();
  paintCard(ex.k);
  toast(`Peso de hoy: ${wInput(p.w)} ${unit()}`);
};

// Valores sugeridos (placeholder)
function placeholderFor(ex, i, prev) {
  const src = suggestFor(ex, i, prev);
  const out = {};
  if (!src) return out;
  if (src.w != null) out.w = wInput(src.w);
  if (src.r != null) out.r = String(src.r);
  if (src.t != null) out.t = fmtClock(src.t);
  if (src.d != null) out.d = String(src.d).replace('.', ',');
  return out;
}

function renderFoot() {
  const d = S.current;
  if (!d || editDraft) return '';
  const r = d.rest;
  const left = r ? Math.max(0, Math.ceil((r.end - Date.now()) / 1000)) : 0;
  if (!r || left <= 0)
    return `<div class="rest idle"><button class="btn sm ghost" data-act="rest-pick">${ico('clock')} Descanso ${fmtClock(S.settings.rest)}</button><span class="rest-hint">${S.settings.autoRest ? 'Empieza solo al marcar una serie' : 'Automático desactivado'}</span></div>`;
  return `<div class="rest on">
    <button class="rest-btn" data-act="rest-add" data-s="-15" aria-label="Quitar 15 segundos">−15</button>
    <button class="rest-main" data-act="rest-pick" aria-label="Cambiar descanso">
      <span class="rest-label">Descanso</span><span class="rest-left">${fmtClock(left)}</span>
      <span class="rest-track"><span class="rest-prog" style="width:${((left / r.total) * 100).toFixed(1)}%"></span></span>
    </button>
    <button class="rest-btn" data-act="rest-add" data-s="15" aria-label="Añadir 15 segundos">+15</button>
    <button class="rest-btn skip" data-act="rest-skip" aria-label="Saltar descanso">${ico('x')}</button>
  </div>`;
}
const paintFoot = () => {
  const el = sheetEl('wk')?.querySelector('.sheet-foot');
  if (!el || editDraft) return;
  const h = renderFoot();
  el.innerHTML = h;
  el.hidden = !h;
};

const findEx = (k) => draft()?.exercises.find((x) => x.k === k);
function paintCard(k) {
  const d = draft();
  const idx = d.exercises.findIndex((x) => x.k === k);
  const el = document.getElementById('wkc-' + k);
  if (!el || idx < 0) return refreshSheet('wk', 'body');
  keepFocus(() => {
    el.outerHTML = card(d, d.exercises[idx], idx);
  });
}
const save = () => {
  if (isLive()) touchCurrent();
};
const repaint = () =>
  keepFocus(() => {
    refreshSheet('wk', 'body');
  });

// ---------------------------------------------------------------- Entradas
I['wk-name'] = (el) => {
  const d = draft();
  d.name = el.value.slice(0, 60);
  save();
};
I['wk-notes'] = (el) => {
  draft().notes = el.value;
  save();
};
I['ex-note'] = (el) => {
  const ex = findEx(el.dataset.k);
  if (ex) {
    ex.note = el.value;
    save();
  }
};
I['set'] = (el) => {
  const ex = findEx(el.dataset.k);
  if (!ex) return;
  const s = ex.sets[+el.dataset.i];
  const f = el.dataset.f;
  const v = el.value;
  if (f === 'w') s.w = fromUnit(parseNum(v), unit());
  else if (f === 'r') {
    const n = parseNum(v);
    s.r = n == null ? null : Math.round(n);
  } else if (f === 't') s.t = parseClock(v);
  else if (f === 'd') s.d = parseNum(v);
  save();
};
// Al salir de un campo, actualiza las sugerencias de las series siguientes
C['set'] = (el) => {
  const k = el.dataset.k;
  requestAnimationFrame(() => {
    if (findEx(k)) paintCard(k);
  });
};
C['wk-when'] = () => {
  const d = draft();
  const date = document.getElementById('wk-date')?.value;
  const time = document.getElementById('wk-time')?.value || '00:00';
  const dur = parseNum(document.getElementById('wk-dur')?.value) ?? 60;
  if (!date) return;
  const base = parseDate(date);
  const [h, m] = time.split(':').map(Number);
  base.setHours(h || 0, m || 0, 0, 0);
  d.start = base.getTime();
  d.end = d.start + Math.round(dur) * 60000;
};

// ---------------------------------------------------------------- Series
A['set-done'] = (el) => {
  audioUnlock();
  const ex = findEx(el.dataset.k);
  if (!ex) return;
  const i = +el.dataset.i;
  const s = ex.sets[i];
  if (!s.done) {
    // Rellena con las sugerencias si los campos están vacíos
    const kind = exById(ex.exId).k;
    const prev = suggestFor(ex, i, lastSession(ex.exId, draft().start, draft().id));
    if (prev) for (const f of ['w', 'r', 't', 'd']) if (s[f] == null && prev[f] != null) s[f] = prev[f];
    const missing =
      (kind === 'wr' && (s.r == null || s.w == null)) || (kind === 'bw' && s.r == null) || (kind === 'time' && !s.t) || (kind === 'cardio' && !s.t && !s.d);
    if (missing) {
      toast(kind === 'wr' ? 'Escribe el peso y las repeticiones' : kind === 'bw' ? 'Escribe las repeticiones' : kind === 'time' ? 'Escribe el tiempo (p. ej. 1:30)' : 'Escribe la distancia o el tiempo');
      const row = document.getElementById(`row-${ex.k}-${i}`);
      row?.classList.remove('shake');
      void row?.offsetWidth;
      row?.classList.add('shake');
      return;
    }
    s.done = true;
    vibrate(15);
    onSetDone(ex, i);
  } else s.done = false;
  save();
  paintCard(ex.k);
};

// Avisos extra al completar una serie (p. ej. objetivos): cada uno devuelve un texto o ''
export const setDoneHooks = [];

// Al completar una serie: aviso de objetivo o récord y descanso automático
function onSetDone(ex, i) {
  const d = draft();
  const pr = livePRs({ ...d, exercises: [ex] }).filter((p) => p.i === i);
  const msg = setDoneHooks.map((f) => f(ex, i, d)).find(Boolean);
  if (msg) {
    vibrate([60, 40, 60, 40, 200]);
    toast(msg, { ms: 4000 });
  } else if (pr.length) {
    vibrate([40, 60, 40, 60, 120]);
    toast(`¡Nuevo récord! ${pr.map((p) => PR_LABEL[p.key]).join(' y ')} en ${exById(ex.exId).n}`, { ms: 3500 });
  }
  if (!isLive() || !S.settings.autoRest) return;
  const grp = ssGroup(d, ex);
  if (grp.length > 1 && grp.indexOf(ex) < grp.length - 1) {
    const nxt = grp[grp.indexOf(ex) + 1];
    toast(`Superserie: ahora ${exById(nxt.exId).n}`);
    return;
  }
  startRest(S.exmeta[ex.exId]?.rest || S.settings.rest);
}

// ---------------------------------------------------------------- Descanso
let restTimer = null;
export function startRest(sec) {
  const d = S.current;
  if (!d || !sec) return;
  d.rest = { end: Date.now() + sec * 1000, total: sec };
  touchCurrent();
  paintFoot();
  nav.mini();
  runRest();
}
function stopRest() {
  if (S.current) delete S.current.rest;
  clearInterval(restTimer);
  restTimer = null;
  paintFoot();
  updateMiniRest();
}
function runRest() {
  clearInterval(restTimer);
  restTimer = setInterval(restTick, 250);
  restTick();
}
function restTick() {
  const r = S.current?.rest;
  if (!r) {
    clearInterval(restTimer);
    restTimer = null;
    return;
  }
  const left = Math.max(0, Math.ceil((r.end - Date.now()) / 1000));
  const root = sheetEl('wk');
  if (root) {
    const t = root.querySelector('.rest-left');
    const p = root.querySelector('.rest-prog');
    if (t) t.textContent = fmtClock(left);
    if (p) p.style.width = ((Math.max(0, r.end - Date.now()) / 1000 / r.total) * 100).toFixed(1) + '%';
    if (!t && left > 0) paintFoot();
  }
  updateMiniRest(left);
  if (left <= 0) {
    const late = Date.now() - r.end > 5000;
    delete S.current.rest;
    touchCurrent();
    clearInterval(restTimer);
    restTimer = null;
    paintFoot();
    updateMiniRest();
    if (!late) {
      beep(3);
      vibrate([300, 120, 300]);
      toast('¡Descanso terminado! A por la siguiente serie');
    }
  }
}
function updateMiniRest(left) {
  const el = document.querySelector('.mini-rest');
  if (!el) return;
  el.textContent = left > 0 ? fmtClock(left) : '';
}
// Retoma el descanso tras recargar la app
export function resumeRest() {
  if (S.current?.rest) runRest();
}
tickers.push(() => {
  if (S.current?.rest && !restTimer) runRest();
});

A['rest-skip'] = () => {
  stopRest();
  touchCurrent();
};
A['rest-add'] = (el) => {
  const r = S.current?.rest;
  if (!r) return;
  const s = +el.dataset.s;
  r.end += s * 1000;
  r.total = Math.max(5, r.total + s);
  if (r.end <= Date.now()) return A['rest-skip']();
  touchCurrent();
  restTick();
};
const PRESETS = [30, 45, 60, 90, 120, 150, 180, 240, 300];
A['rest-pick'] = async () => {
  audioUnlock();
  const r = await ask({
    title: 'Descanso',
    text: 'Elige cuánto quieres descansar ahora.',
    buttons: [...PRESETS.map((p) => ({ label: fmtClock(p) + (p === S.settings.rest ? ' (habitual)' : ''), value: p })), { label: 'Cancelar', value: false }],
  });
  if (r) startRest(r);
};

A['set-add'] = (el) => {
  const ex = findEx(el.dataset.k);
  if (!ex) return;
  ex.sets.push(blankSet());
  save();
  paintCard(ex.k);
  setTimeout(() => {
    const kind = exById(ex.exId).k;
    document.getElementById(`in-${ex.k}-${ex.sets.length - 1}-${kind === 'time' ? 't' : kind === 'cardio' ? 'd' : 'w'}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, 30);
};

A['set-copy'] = (el) => {
  const ex = findEx(el.dataset.k);
  if (!ex) return;
  const i = +el.dataset.i;
  const p = lastSession(ex.exId, draft().start, draft().id)?.sets[i];
  if (!p) return;
  const s = ex.sets[i];
  for (const f of ['w', 'r', 't', 'd']) if (p[f] != null) s[f] = p[f];
  save();
  paintCard(ex.k);
};

A['set-type'] = async (el) => {
  const ex = findEx(el.dataset.k);
  if (!ex) return;
  const i = +el.dataset.i;
  const s = ex.sets[i];
  const r = await ask({
    title: `Serie ${i + 1}`,
    buttons: [
      { label: 'Serie normal', value: 'n', kind: s.type === 'n' ? 'primary' : '' },
      { label: 'Calentamiento (C)', value: 'w', kind: s.type === 'w' ? 'primary' : '' },
      { label: 'Drop set (D)', value: 'd', kind: s.type === 'd' ? 'primary' : '' },
      { label: 'Al fallo (F)', value: 'f', kind: s.type === 'f' ? 'primary' : '' },
      { label: 'Eliminar serie', value: 'del', kind: 'danger' },
      { label: 'Cancelar', value: false },
    ],
  });
  if (!r) return;
  if (r === 'del') {
    ex.sets.splice(i, 1);
    if (!ex.sets.length) ex.sets.push(blankSet());
  } else s.type = r;
  save();
  paintCard(ex.k);
};

// ---------------------------------------------------------------- Ejercicios del entreno
A['wk-add-ex'] = () => openPicker({ onPick: addExercises });

function addExercises(ids) {
  const d = draft();
  if (!d) return;
  for (const id of ids) {
    const prev = lastSession(id, d.start, d.id);
    const n = prev ? Math.min(prev.sets.filter((s) => s.type !== 'w').length || 1, 8) : 3;
    d.exercises.push(newEx(id, n));
  }
  save();
  repaint();
  const last = d.exercises[d.exercises.length - 1];
  setTimeout(() => document.getElementById('wkc-' + last?.k)?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 80);
}

A['wk-ex-menu'] = async (el) => {
  const d = draft();
  const idx = d.exercises.findIndex((x) => x.k === el.dataset.k);
  if (idx < 0) return;
  const ex = d.exercises[idx];
  const e = exById(ex.exId);
  const r = await ask({
    title: e.n,
    buttons: [
      { label: 'Ver historial y récords', value: 'hist' },
      { label: ex.showNote || ex.note ? 'Quitar nota de hoy' : 'Añadir nota de hoy', value: 'note' },
      ...(e.k === 'wr' ? [{ label: 'Añadir series de calentamiento', value: 'warm' }] : []),
      ...(e.k === 'wr' && (e.e === 'Barra' || e.e === 'Barra Z') ? [{ label: 'Calcular discos', value: 'plates' }] : []),
      { label: `Descanso para este ejercicio: ${S.exmeta[ex.exId]?.rest ? fmtClock(S.exmeta[ex.exId].rest) : 'el habitual'}`, value: 'rest' },
      ...(idx < d.exercises.length - 1 && !(ex.ss && d.exercises[idx + 1].ss === ex.ss) ? [{ label: `Superserie con ${exById(d.exercises[idx + 1].exId).n}`, value: 'ss' }] : []),
      ...(ex.ss ? [{ label: 'Sacar de la superserie', value: 'unss' }] : []),
      { label: 'Cambiar por otro ejercicio', value: 'swap' },
      ...(idx > 0 ? [{ label: 'Subir', value: 'up' }] : []),
      ...(idx < d.exercises.length - 1 ? [{ label: 'Bajar', value: 'down' }] : []),
      { label: 'Quitar del entreno', value: 'rm', kind: 'danger' },
      { label: 'Cancelar', value: false },
    ],
  });
  if (!r) return;
  if (r === 'hist') return A['ex-open']?.({ dataset: { id: ex.exId } });
  if (r === 'warm') return A['wk-warmup']?.({ dataset: { k: ex.k } });
  if (r === 'plates') return A['wk-plates']?.({ dataset: { k: ex.k } });
  if (r === 'note') {
    if (ex.showNote || ex.note) {
      ex.showNote = false;
      ex.note = '';
    } else ex.showNote = true;
    save();
    paintCard(ex.k);
    if (ex.showNote) document.getElementById('note-' + ex.k)?.focus();
    return;
  }
  if (r === 'rest') {
    const v = await ask({
      title: `Descanso en ${e.n}`,
      text: 'Se usará cada vez que completes una serie de este ejercicio.',
      buttons: [
        { label: `Usar el habitual (${fmtClock(S.settings.rest)})`, value: 'def' },
        ...PRESETS.map((p) => ({ label: fmtClock(p), value: p, kind: S.exmeta[ex.exId]?.rest === p ? 'primary' : '' })),
        { label: 'Cancelar', value: false },
      ],
    });
    if (!v) return;
    setExMeta(ex.exId, { rest: v === 'def' ? null : v });
    paintCard(ex.k);
    return;
  }
  if (r === 'ss') {
    const nx = d.exercises[idx + 1];
    const id = ex.ss || nx.ss || newId();
    const old = nx.ss;
    ex.ss = id;
    nx.ss = id;
    if (old && old !== id) d.exercises.forEach((x) => x.ss === old && (x.ss = id));
    save();
    repaint();
    return;
  }
  if (r === 'unss') {
    const g = ssGroup(d, ex);
    delete ex.ss;
    // Si solo queda uno en el grupo, deja de ser superserie
    const rest = g.filter((x) => x !== ex);
    if (rest.length === 1) delete rest[0].ss;
    save();
    repaint();
    return;
  }
  if (r === 'swap')
    return openPicker({
      multi: false,
      title: 'Cambiar ejercicio',
      onPick: ([id]) => {
        if (!id) return;
        ex.exId = id;
        save();
        repaint();
      },
    });
  if (r === 'up' || r === 'down') {
    const j = r === 'up' ? idx - 1 : idx + 1;
    [d.exercises[idx], d.exercises[j]] = [d.exercises[j], d.exercises[idx]];
    fixSupersets(d);
    save();
    repaint();
    return;
  }
  if (r === 'rm') {
    const hasData = ex.sets.some((s) => s.done || s.w != null || s.r != null);
    if (hasData && !(await confirmDanger('¿Quitar ejercicio?', `Se perderán las series de ${e.n} de este entreno.`, 'Quitar'))) return;
    d.exercises.splice(idx, 1);
    fixSupersets(d);
    save();
    repaint();
  }
};

// Una superserie solo es válida con ejercicios consecutivos y al menos dos
export function fixSupersets(d) {
  const ex = d.exercises;
  for (let i = 0; i < ex.length; i++) {
    if (!ex[i].ss) continue;
    const id = ex[i].ss;
    let j = i;
    while (j + 1 < ex.length && ex[j + 1].ss === id) j++;
    if (j === i) delete ex[i].ss;
    else {
      // Si el mismo id aparece más adelante separado, se le da otro
      for (let k = j + 1; k < ex.length; k++) if (ex[k].ss === id) ex[k].ss = id + 'b';
    }
    i = j;
  }
}

// ---------------------------------------------------------------- Terminar / guardar
// Limpia un borrador para guardarlo: quita series vacías y campos internos
function clean(d, { keepUndone = false } = {}) {
  const out = {
    id: d.id,
    name: (d.name || '').trim() || 'Entreno',
    start: d.start,
    end: d.end || Date.now(),
    notes: (d.notes || '').trim(),
    exercises: [],
  };
  if (d.routineId) out.routineId = d.routineId;
  for (const ex of d.exercises) {
    const sets = ex.sets
      .filter((s) => (keepUndone || s.done) && (s.w != null || s.r != null || s.t != null || s.d != null))
      .map((s) => {
        const o = {};
        if (s.type && s.type !== 'n') o.type = s.type;
        for (const f of ['w', 'r', 't', 'd']) if (s[f] != null) o[f] = s[f];
        return o;
      });
    if (sets.length) {
      const e = { exId: ex.exId, sets };
      if (ex.ss) e.ss = ex.ss;
      if (ex.note && ex.note.trim()) e.note = ex.note.trim();
      out.exercises.push(e);
    }
  }
  fixSupersets(out);
  return out;
}

A['wk-finish'] = async () => {
  const d = S.current;
  if (!d) return;
  document.activeElement?.blur?.();
  const undone = d.exercises.reduce((n, ex) => n + ex.sets.filter((s) => !s.done && (s.w != null || s.r != null || s.t != null || s.d != null)).length, 0);
  let keepUndone = false;
  if (undone) {
    const r = await ask({
      title: `Tienes ${undone} ${undone === 1 ? 'serie' : 'series'} sin marcar`,
      text: 'Tienen datos pero no las has marcado como hechas.',
      buttons: [
        { label: 'Contarlas como hechas', value: 'keep', kind: 'primary' },
        { label: 'Descartarlas', value: 'drop' },
        { label: 'Seguir entrenando', value: false },
      ],
    });
    if (!r) return;
    keepUndone = r === 'keep';
  } else {
    const ok = await ask({
      title: '¿Terminar el entreno?',
      buttons: [
        { label: 'Seguir entrenando', value: false },
        { label: 'Terminar', value: true, kind: 'primary' },
      ],
    });
    if (!ok) return;
  }
  const w = clean({ ...d, end: Date.now() }, { keepUndone });
  // Estructura planificada (series en pantalla, hechas o no) para comparar con la rutina
  const plan = d.exercises.map((ex) => ({ exId: ex.exId, sets: ex.sets.filter((s) => s.type !== 'w').length || 1, reps: ex.target || '', ...(ex.ss ? { ss: ex.ss } : {}) }));
  if (!w.exercises.length) {
    const r = await confirmDanger('No hay series registradas', 'Este entreno no tiene ninguna serie hecha. ¿Quieres descartarlo?', 'Descartar');
    if (r) discardCurrent();
    return;
  }
  saveWorkout(w);
  stopRest();
  keepAwake(false);
  setCurrent(null);
  onFinish(w);
  closeSheet('wk', true);
  nav.render();
  showSummary(w, plan);
};
let onFinish = () => {};
export const setOnFinish = (fn) => (onFinish = fn);

function discardCurrent() {
  stopRest();
  keepAwake(false);
  setCurrent(null);
  onFinish(null);
  closeSheet('wk', true);
  nav.render();
}

A['wk-discard'] = async () => {
  if (await confirmDanger('¿Descartar el entreno?', 'Se perderá todo lo registrado en este entreno.', 'Descartar')) {
    discardCurrent();
    toast('Entreno descartado');
  }
};

A['wk-save-edit'] = () => {
  const d = editDraft;
  if (!d) return;
  document.activeElement?.blur?.();
  C['wk-when']();
  const w = clean(d, { keepUndone: true });
  if (!w.exercises.length) return toast('Añade al menos un ejercicio con una serie');
  const isNew = d.isNew;
  saveWorkout(w);
  editDraft = null;
  closeSheet('wk', true);
  nav.render();
  refreshSheet('wd');
  toast(isNew ? 'Entreno registrado' : 'Cambios guardados');
};

A['wk-delete'] = async () => {
  const d = editDraft;
  if (!d) return;
  if (!(await confirmDanger('¿Eliminar este entreno?', 'Se borrará del historial.'))) return;
  const w = deleteWorkout(d.id);
  editDraft = null;
  closeSheet('wk', true);
  closeSheet('wd', true);
  nav.render();
  toast('Entreno eliminado', {
    action: 'Deshacer',
    onAction: () => {
      if (w) saveWorkout(w);
      nav.render();
    },
  });
};

// Comparación con la sesión anterior de la misma rutina (o con el mismo nombre)
function compareLine(w) {
  const prev = S.workouts.find((x) => x.id !== w.id && x.start < w.start && ((w.routineId && x.routineId === w.routineId) || (!w.routineId && x.name === w.name)));
  if (!prev) return '';
  // Solo los ejercicios hechos en ambas sesiones
  const ids = new Set(w.exercises.map((e) => e.exId));
  const common = new Set(prev.exercises.map((e) => e.exId).filter((id) => ids.has(id)));
  if (!common.size) return '';
  const vol = (x) => x.exercises.filter((e) => common.has(e.exId)).reduce((a, e) => a + e.sets.filter(isWork).reduce((b, s) => b + (s.w || 0) * (s.r || 0), 0), 0);
  const a = vol(w),
    b = vol(prev);
  if (!a || !b) return '';
  const pct = Math.round((a / b - 1) * 100);
  const same = common.size === ids.size && common.size === new Set(prev.exercises.map((e) => e.exId)).size;
  const txt = pct > 0 ? `${pct} % más volumen` : pct < 0 ? `${-pct} % menos volumen` : 'El mismo volumen';
  return `<p class="sum-cmp ${pct > 0 ? 'up' : pct < 0 ? 'down' : ''}">${ico(pct >= 0 ? 'chart' : 'info')} ${txt} que la última vez${same ? '' : ' en los ejercicios que repetiste'}</p>`;
}
A['sum-copy'] = (el) => {
  const w = S.workouts.find((x) => x.id === el.dataset.id);
  if (w) A['copy-workout']?.(w);
};

function prList(w) {
  const prs = workoutPRs(w.id);
  if (!prs.length) return '';
  return `<section class="sum-prs"><h3>${ico('trophy')} ${prs.length === 1 ? 'Nuevo récord' : `${prs.length} nuevos récords`}</h3><ul>${prs
    .map((p) => {
      const e = exById(p.exId);
      const st = w.exercises.find((x) => x.exId === p.exId)?.sets[p.i];
      return `<li><strong>${esc(e.n)}</strong><span>${esc(st ? setText(st, e.k) : '')} · ${esc(p.kinds.map((k) => PR_LABEL[k]).join(', '))}</span></li>`;
    })
    .join('')}</ul></section>`;
}

// Resumen al terminar
const summaryExtras = [];
export const setSummaryExtra = (fn) => summaryExtras.push(fn);
function showSummary(w, plan = null) {
  hideToast();
  const st = workoutStats(w);
  openSheet({
    id: 'sum',
    title: '¡Entreno completado!',
    cls: 'sum-sheet',
    body: () => `<div class="sum">
      <div class="sum-hero">${plateArt(workoutPRs(w.id).length ? 'yellow' : 'green', workoutPRs(w.id).length ? 'RÉCORD' : 'HECHO')}</div>
      <p class="sum-name">${esc(w.name)}</p>
      <div class="stat-row">
        <div class="stat"><b>${fmtDur(st.dur)}</b><span>Duración</span></div>
        <div class="stat"><b>${volTxt(st.vol)}</b><span>Volumen</span></div>
        <div class="stat"><b>${st.sets}</b><span>Series</span></div>
      </div>
      ${prList(w)}
      ${compareLine(w)}
      ${summaryExtras.map((f) => f(w, plan)).join('')}
      <ul class="sum-list">${w.exercises
        .map((ex) => {
          const e = exById(ex.exId);
          return `<li><span>${ex.sets.filter((s) => s.type !== 'w').length} × ${esc(e.n)}</span></li>`;
        })
        .join('')}</ul>
    </div>`,
    foot: () => `<div class="foot-row"><button class="btn soft" data-act="sum-copy" data-id="${esc(w.id)}">${ico('copy')} Copiar</button><button class="btn primary" data-act="sheet-close">Hecho</button></div>`,
  });
  if (workoutPRs(w.id).length) vibrate([60, 80, 60, 80, 200]);
}

// ---------------------------------------------------------------- Selector de ejercicios
const pick = { q: '', m: '', sel: [], multi: true, onPick: null };

export function openPicker({ onPick, multi = true, title } = {}) {
  pick.q = '';
  pick.m = '';
  pick.sel = [];
  pick.multi = multi;
  pick.onPick = onPick;
  openSheet({
    id: 'pick',
    title: title || (multi ? 'Añadir ejercicios' : 'Elegir ejercicio'),
    cls: 'pick-sheet tall',
    head: () => `<button class="btn sm ghost" data-act="ex-new" data-from="pick">${ico('plus')} Crear</button>`,
    body: () => `<div class="pick">
      <div class="search">${ico('search')}<input id="pick-q" class="field" type="search" placeholder="Buscar ejercicio" data-in="pick-q" autocomplete="off" value="${esc(pick.q)}"></div>
      <div class="chips scroll" role="tablist">${['', ...MUSCLES]
        .map((m) => `<button class="chip ${pick.m === m ? 'on' : ''}" data-act="pick-m" data-m="${esc(m)}">${esc(m || 'Todos')}</button>`)
        .join('')}</div>
      <div id="pick-list">${pickList()}</div>
    </div>`,
    foot: pickFoot,
  });
}

export function recentExercises(n = 8) {
  const seen = [];
  for (const w of S.workouts) {
    for (const ex of w.exercises) if (!seen.includes(ex.exId)) seen.push(ex.exId);
    if (seen.length >= n) break;
  }
  return seen.slice(0, n);
}

function pickList() {
  const q = norm(pick.q.trim());
  let list = allExercises();
  if (pick.m) list = list.filter((e) => e.m === pick.m);
  if (q) list = list.filter((e) => norm(e.n + ' ' + e.m + ' ' + e.e).includes(q));
  list.sort((a, b) => a.n.localeCompare(b.n, 'es'));
  const row = (e) => {
    const on = pick.sel.includes(e.id);
    const cnt = exHistory(e.id).length;
    return `<button class="pick-row ${on ? 'on' : ''}" data-act="pick-toggle" data-id="${esc(e.id)}" aria-pressed="${on}">
      <span class="pick-txt"><strong>${esc(e.n)}</strong><span>${esc(e.m)} · ${esc(e.e)}${cnt ? ` · ${cnt} ${cnt === 1 ? 'vez' : 'veces'}` : ''}</span></span>
      <span class="pick-check">${on ? (pick.multi ? pick.sel.indexOf(e.id) + 1 : ico('check')) : ''}</span>
    </button>`;
  };
  if (!list.length)
    return `<div class="empty small"><p>No hay ejercicios que coincidan con «${esc(pick.q)}».</p><button class="btn soft" data-act="ex-new" data-from="pick" data-name="${esc(pick.q)}">${ico('plus')} Crear «${esc(pick.q)}»</button></div>`;
  let html = '';
  if (!q && !pick.m) {
    const rec = recentExercises().map(exById).filter((e) => !e.missing);
    if (rec.length) html += `<h4 class="pick-h">Recientes</h4>${rec.map(row).join('')}<h4 class="pick-h">Todos</h4>`;
  }
  return html + list.map(row).join('');
}
function pickFoot() {
  if (!pick.multi) return '';
  const n = pick.sel.length;
  return `<button class="btn primary block" data-act="pick-done" ${n ? '' : 'disabled'}>${n ? `Añadir ${n} ${n === 1 ? 'ejercicio' : 'ejercicios'}` : 'Elige uno o varios ejercicios'}</button>`;
}
export const refreshPicker = () => {
  const l = document.getElementById('pick-list');
  if (l) l.innerHTML = pickList();
};
I['pick-q'] = (el) => {
  pick.q = el.value;
  refreshPicker();
};
A['pick-m'] = (el) => {
  pick.m = el.dataset.m;
  document.querySelectorAll('.pick .chip').forEach((c) => c.classList.toggle('on', c.dataset.m === pick.m));
  refreshPicker();
};
A['pick-toggle'] = (el) => {
  const id = el.dataset.id;
  if (!pick.multi) {
    const cb = pick.onPick;
    closeSheet('pick', true);
    cb?.([id]);
    return;
  }
  const i = pick.sel.indexOf(id);
  if (i >= 0) pick.sel.splice(i, 1);
  else pick.sel.push(id);
  refreshPicker();
  const foot = document.querySelector('[data-sheet="pick"] .sheet-foot');
  if (foot) foot.innerHTML = pickFoot();
};
A['pick-done'] = () => {
  const ids = [...pick.sel];
  const cb = pick.onPick;
  closeSheet('pick', true);
  cb?.(ids);
};
// Cuando se crea un ejercicio desde el selector, se marca
export function pickAdd(id) {
  if (!isOpen('pick')) return;
  if (!pick.multi) {
    const cb = pick.onPick;
    closeSheet('pick', true);
    cb?.([id]);
    return;
  }
  if (!pick.sel.includes(id)) pick.sel.push(id);
  pick.q = '';
  refreshSheet('pick');
}

// Exportados para otras vistas
export { newEx, blankSet, clean, draft, isLive, paintCard, repaint, renderBody };
