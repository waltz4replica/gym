// Pestaña Ejercicios, ficha de cada ejercicio y formulario de ejercicios propios.
import { A, I, C, nav } from '../actions.js';
import { S, exById, allExercises, exHistory, exBests, isWork, saveExercise, deleteExercise, setExMeta, newId, workoutPRs } from '../state.js';
import { MUSCLES, EQUIPMENT, KINDS } from '../exercises.js';
import { ico, openSheet, closeSheet, refreshSheet, isOpen, toast, confirmDanger, W, Wn, unit, setText, emptyState } from '../ui.js';
import { lineChart } from '../charts.js';
import { esc, norm, e1rm, num, compact, toUnit, fmtDateShort, fmtDateMed, fmtClock, relDay, wForReps, cap } from '../util.js';
import { pickAdd } from './workout.js';
import { goalCard } from './goals.js';

const st = { q: '', m: '' };

// ---------------------------------------------------------------- Pestaña
export function renderExercises() {
  return `<header class="page-h"><h1>Ejercicios</h1><button class="btn sm soft" data-act="ex-new">${ico('plus')} Crear</button></header>
  <div class="search">${ico('search')}<input id="ex-q" class="field" type="search" placeholder="Buscar entre ${allExercises().length} ejercicios" value="${esc(st.q)}" data-in="ex-q" autocomplete="off"></div>
  <div class="chips scroll">${['', ...MUSCLES].map((m) => `<button class="chip ${st.m === m ? 'on' : ''}" data-act="ex-m" data-m="${esc(m)}">${esc(m || 'Todos')}</button>`).join('')}</div>
  <div id="ex-list">${exList()}</div>`;
}

function bestLine(e) {
  const b = exBests(e.id);
  if (!b.sessions) return 'Sin registros';
  if (e.k === 'wr') return `Mejor: ${W(b.w)} × ${b.wReps} · ${b.sessions} ${b.sessions === 1 ? 'sesión' : 'sesiones'}`;
  if (e.k === 'bw') return `Máx: ${b.reps} reps${b.w ? ` · lastre ${W(b.w)}` : ''} · ${b.sessions} ${b.sessions === 1 ? 'sesión' : 'sesiones'}`;
  if (e.k === 'time') return `Máx: ${fmtClock(b.time)} · ${b.sessions} ${b.sessions === 1 ? 'sesión' : 'sesiones'}`;
  return `Máx: ${num(b.dist, 2)} km · ${b.sessions} ${b.sessions === 1 ? 'sesión' : 'sesiones'}`;
}

function exList() {
  const q = norm(st.q.trim());
  let list = allExercises();
  if (st.m) list = list.filter((e) => e.m === st.m);
  if (q) list = list.filter((e) => norm(e.n + ' ' + e.m + ' ' + e.e).includes(q));
  if (!list.length)
    return emptyState('search', 'Sin resultados', `No hay ejercicios que coincidan.`, `<button class="btn soft" data-act="ex-new" data-name="${esc(st.q)}">${ico('plus')} Crear «${esc(st.q)}»</button>`);
  const groups = new Map();
  for (const m of [...MUSCLES, 'Otro']) groups.set(m, []);
  for (const e of list) (groups.get(e.m) || groups.get('Otro')).push(e);
  let html = '';
  for (const [m, arr] of groups) {
    if (!arr.length) continue;
    arr.sort((a, b) => a.n.localeCompare(b.n, 'es'));
    html += `<section class="ex-group"><h3 class="group-h">${esc(m)} <span>${arr.length}</span></h3><div class="list">${arr
      .map(
        (e) => `<button class="list-row" data-act="ex-open" data-id="${esc(e.id)}">
        <span class="row-txt"><strong>${esc(e.n)}${e.custom ? ' <em class="tag">propio</em>' : ''}</strong><span>${esc(e.e)} · ${esc(bestLine(e))}</span></span>${ico('right', 'row-chev')}</button>`
      )
      .join('')}</div></section>`;
  }
  return html;
}

I['ex-q'] = (el) => {
  st.q = el.value;
  const l = document.getElementById('ex-list');
  if (l) l.innerHTML = exList();
};
A['ex-m'] = (el) => {
  st.m = el.dataset.m;
  document.querySelectorAll('[data-act="ex-m"]').forEach((c) => c.classList.toggle('on', c.dataset.m === st.m));
  const l = document.getElementById('ex-list');
  if (l) l.innerHTML = exList();
};

// ---------------------------------------------------------------- Ficha de ejercicio
const det = { id: null, metric: null };
const METRICS = {
  wr: [
    ['orm', '1RM estimado'],
    ['w', 'Peso máximo'],
    ['vol', 'Volumen'],
  ],
  bw: [
    ['reps', 'Reps máximas'],
    ['tot', 'Reps totales'],
  ],
  time: [['time', 'Tiempo máximo']],
  cardio: [
    ['dist', 'Distancia'],
    ['time', 'Tiempo'],
  ],
};

function sessionValue(sets, metric) {
  let v = 0;
  for (const s of sets) {
    if (!isWork(s)) continue;
    if (metric === 'orm') v = Math.max(v, e1rm(s.w || 0, s.r || 0));
    else if (metric === 'w') v = Math.max(v, s.w || 0);
    else if (metric === 'vol') v += (s.w || 0) * (s.r || 0);
    else if (metric === 'reps') v = Math.max(v, s.r || 0);
    else if (metric === 'tot') v += s.r || 0;
    else if (metric === 'time') v = Math.max(v, s.t || 0);
    else if (metric === 'dist') v += s.d || 0;
  }
  return v;
}
const toDisplay = (metric, v) => (metric === 'orm' || metric === 'w' || metric === 'vol' ? toUnit(v, unit()) : v);

export function openExercise(id, opts = {}) {
  det.id = id;
  const e = exById(id);
  det.metric = METRICS[e.k][0][0];
  openSheet({
    id: 'ex',
    cls: 'tall',
    title: () => esc(exById(det.id).n),
    head: () => (exById(det.id).custom ? `<button class="icon-btn" data-act="ex-edit" aria-label="Editar ejercicio">${ico('edit')}</button>` : ''),
    body: exBody,
    after: () => requestAnimationFrame(drawExChart),
  });
}

function statBox(v, l) {
  return `<div class="stat"><b>${v}</b><span>${l}</span></div>`;
}

function exBody() {
  const e = exById(det.id);
  const b = exBests(det.id);
  const hist = exHistory(det.id);
  const prs = new Set();
  for (const h of hist) for (const p of workoutPRs(h.w.id)) if (p.exId === det.id) prs.add(h.w.id + ':' + p.i);
  let stats = '';
  if (e.k === 'wr')
    stats =
      statBox(b.w ? `${Wn(b.w)}<small> ${unit()}</small>` : '–', b.w ? `Peso máx. (${b.wReps} reps)` : 'Peso máximo') +
      statBox(b.orm ? `${Wn(b.orm, 1)}<small> ${unit()}</small>` : '–', '1RM estimado') +
      statBox(b.volSet ? `${Wn(b.volSet.w)}×${b.volSet.r}` : '–', 'Mejor serie') +
      statBox(b.sessions, b.sessions === 1 ? 'Sesión' : 'Sesiones');
  else if (e.k === 'bw') stats = statBox(b.reps || '–', 'Reps máximas') + statBox(b.w ? `${Wn(b.w)}<small> ${unit()}</small>` : '–', 'Lastre máximo') + statBox(b.sets, 'Series') + statBox(b.sessions, 'Sesiones');
  else if (e.k === 'time') stats = statBox(b.time ? fmtClock(b.time) : '–', 'Tiempo máximo') + statBox(b.sets, 'Series') + statBox(b.sessions, 'Sesiones');
  else stats = statBox(b.dist ? `${num(b.dist, 2)}<small> km</small>` : '–', 'Distancia máx.') + statBox(b.time ? fmtClock(b.time) : '–', 'Tiempo máximo') + statBox(b.sessions, 'Sesiones');

  const meta = S.exmeta[det.id] || {};
  const metrics = METRICS[e.k];
  return `<div class="exd">
    <p class="exd-sub">${esc(e.m)} · ${esc(e.e)} · ${esc(KINDS[e.k])}</p>
    <div class="stat-row four">${stats}</div>
    ${e.k === 'wr' && !e.missing ? goalCard(det.id) : ''}
    ${
      hist.length
        ? `<section class="card">
      ${metrics.length > 1 ? `<div class="seg" role="tablist">${metrics.map(([k, l]) => `<button class="${det.metric === k ? 'on' : ''}" data-act="ex-metric" data-k="${k}">${l}</button>`).join('')}</div>` : ''}
      <div id="ex-chart"></div>
    </section>`
        : ''
    }
    ${e.k === 'wr' && b.orm ? repTable(det.id) : ''}
    <label class="lbl">Nota fija del ejercicio<textarea id="ex-pin" class="field" rows="2" placeholder="Ajustes de la máquina, agarre, técnica…" data-in="ex-pin">${esc(meta.note || '')}</textarea></label>
    <h3 class="sec-h">Historial</h3>
    ${
      hist.length
        ? `<div class="hist">${[...hist]
            .reverse()
            .slice(0, 60)
            .map(
              (h) => `<button class="hist-item" data-act="wk-open" data-id="${esc(h.w.id)}">
        <span class="hist-d"><strong>${esc(fmtDateMed(new Date(h.w.start)))}</strong><span>${esc(relDay(new Date(h.w.start)))}</span></span>
        <span class="hist-sets">${h.sets
          .map((s, i) => `<span class="pill ${s.type === 'w' ? 'warm' : ''} ${prs.has(h.w.id + ':' + i) ? 'pr' : ''}">${prs.has(h.w.id + ':' + i) ? ico('trophy') : ''}${esc(setText(s, e.k))}</span>`)
          .join('')}</span></button>`
            )
            .join('')}</div>`
        : emptyState('chart', 'Todavía no hay registros', 'Cuando registres este ejercicio en un entreno verás aquí tu progreso.')
    }
  </div>`;
}

// Tabla de mejores pesos por número de repeticiones y estimaciones a partir del 1RM
function repTable(id) {
  const best = {};
  for (const { sets } of exHistory(id))
    for (const s of sets) {
      if (!isWork(s) || !s.r || !s.w) continue;
      const r = Math.min(s.r, 12);
      if (s.r <= 12 && (!best[r] || s.w > best[r])) best[r] = s.w;
    }
  const orm = exBests(id).orm;
  const reps = [1, 2, 3, 4, 5, 6, 8, 10, 12];
  return `<details class="card reps-card"><summary>Mejores marcas por repeticiones</summary>
    <table class="rm-table"><thead><tr><th>Reps</th><th>Tu mejor</th><th>Estimado</th></tr></thead><tbody>
    ${reps.map((r) => `<tr><td>${r}</td><td>${best[r] ? W(best[r]) : '–'}</td><td>${W(wForReps(orm, r), 1)}</td></tr>`).join('')}
    </tbody></table></details>`;
}

function drawExChart() {
  const el = document.getElementById('ex-chart');
  if (!el) return;
  const m = det.metric;
  const pts = exHistory(det.id)
    .map((h) => ({ x: h.w.start, y: toDisplay(m, sessionValue(h.sets, m)) }))
    .filter((p) => p.y > 0);
  const u = m === 'orm' || m === 'w' || m === 'vol' ? ` ${unit()}` : m === 'dist' ? ' km' : m === 'reps' || m === 'tot' ? ' reps' : '';
  const fy = m === 'vol' ? (v) => compact(v) : m === 'time' ? (v) => fmtClock(v) : (v) => num(v, 1);
  lineChart(el, pts, {
    h: 200,
    fmtY: fy,
    fmtX: (x) => fmtDateShort(new Date(x)),
    fmtTip: (p) => `${fmtDateShort(new Date(p.x))} · ${m === 'time' ? fmtClock(p.y) : num(p.y, 1) + u}`,
    aria: 'Progreso del ejercicio',
  });
}

A['ex-open'] = (el) => openExercise(el.dataset.id);
A['ex-metric'] = (el) => {
  det.metric = el.dataset.k;
  document.querySelectorAll('[data-act="ex-metric"]').forEach((b) => b.classList.toggle('on', b.dataset.k === det.metric));
  drawExChart();
};
I['ex-pin'] = (el) => setExMeta(det.id, { note: el.value.slice(0, 300) });

// ---------------------------------------------------------------- Formulario de ejercicio propio
const form = { id: null, n: '', m: 'Pecho', e: 'Barra', k: 'wr', from: '' };

function openForm(ex, from = '') {
  Object.assign(form, ex ? { id: ex.id, n: ex.n, m: ex.m, e: ex.e, k: ex.k } : { id: null, n: '', m: st.m || 'Pecho', e: 'Barra', k: 'wr' });
  form.from = from;
  openSheet({
    id: 'exf',
    back: true,
    title: form.id ? 'Editar ejercicio' : 'Nuevo ejercicio',
    body: () => `<form class="form" data-form="exf" onsubmit="return false">
      <label class="lbl">Nombre<input id="exf-n" class="field" maxlength="60" value="${esc(form.n)}" placeholder="Ej.: Press en multipower" data-in="exf-n" autocomplete="off" ${form.id ? '' : 'autofocus'}></label>
      <label class="lbl">Grupo muscular<select id="exf-m" class="field" data-ch="exf-m">${[...MUSCLES, 'Otro'].map((m) => `<option ${m === form.m ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></label>
      <label class="lbl">Material<select id="exf-e" class="field" data-ch="exf-e">${EQUIPMENT.map((m) => `<option ${m === form.e ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></label>
      <fieldset class="lbl"><legend>Qué se registra</legend><div class="seg wrap">${Object.entries(KINDS)
        .map(([k, l]) => `<button type="button" class="${form.k === k ? 'on' : ''}" data-act="exf-k" data-k="${k}">${l}</button>`)
        .join('')}</div></fieldset>
      ${form.id ? `<button type="button" class="btn block danger-ghost" data-act="exf-del">${ico('trash')} Eliminar ejercicio</button>` : ''}
    </form>`,
    foot: () => `<button class="btn primary block" data-act="exf-save">${form.id ? 'Guardar cambios' : 'Crear ejercicio'}</button>`,
  });
}
A['ex-new'] = (el) => openForm(el?.dataset?.name ? { id: null, n: el.dataset.name, m: st.m || 'Pecho', e: 'Barra', k: 'wr' } : null, el?.dataset?.from || '');
A['ex-edit'] = () => openForm(exById(det.id));
I['exf-n'] = (el) => (form.n = el.value);
C['exf-m'] = (el) => (form.m = el.value);
C['exf-e'] = (el) => (form.e = el.value);
A['exf-k'] = (el) => {
  form.k = el.dataset.k;
  document.querySelectorAll('[data-act="exf-k"]').forEach((b) => b.classList.toggle('on', b.dataset.k === form.k));
};
A['exf-save'] = () => {
  const n = cap(form.n.trim().replace(/\s+/g, ' '));
  if (!n) {
    toast('Escribe un nombre');
    document.getElementById('exf-n')?.focus();
    return;
  }
  const dup = allExercises().find((e) => e.id !== form.id && norm(e.n) === norm(n));
  if (dup) {
    toast(`Ya existe «${dup.n}»`);
    return;
  }
  const ex = { id: form.id || 'c-' + newId(), n, m: form.m, e: form.e, k: form.k };
  saveExercise(ex);
  closeSheet('exf', true);
  if (form.from === 'pick') pickAdd(ex.id);
  else if (isOpen('ex') && det.id === ex.id) refreshSheet('ex');
  nav.render();
  toast(form.id ? 'Ejercicio actualizado' : 'Ejercicio creado');
};
A['exf-del'] = async () => {
  const used = exHistory(form.id).length;
  const ok = await confirmDanger(
    '¿Eliminar ejercicio?',
    used ? `Aparece en ${used} ${used === 1 ? 'entreno' : 'entrenos'}. Esos registros se conservarán, pero se mostrarán como «Ejercicio eliminado».` : 'Se borrará de tu lista.'
  );
  if (!ok) return;
  deleteExercise(form.id);
  closeSheet('exf', true);
  closeSheet('ex', true);
  nav.render();
  toast('Ejercicio eliminado');
};
