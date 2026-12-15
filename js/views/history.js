// Pestaña Historial: calendario mensual, lista de entrenos y detalle de cada uno.
import { A, I, nav } from '../actions.js';
import { S, exById, workoutStats, workoutPRs, trainedDays, deleteWorkout, saveWorkout, PR_LABEL } from '../state.js';
import { ico, openSheet, closeSheet, refreshSheet, isOpen, toast, ask, confirmDanger, setText, volTxt, emptyState, copyText } from '../ui.js';
import { esc, fmtMonth, fmtDateMed, fmtDur, fmtTime, fmtDay, cap, dateStr, norm, relDay, pl } from '../util.js';
import { openEdit, startWorkout, newEx } from './workout.js';

const st = { month: null, day: null, q: '' };

export function renderHistory() {
  const now = new Date();
  if (!st.month) st.month = new Date(now.getFullYear(), now.getMonth(), 1);
  return `<header class="page-h"><h1>Historial</h1><button class="btn sm soft" data-act="wk-past">${ico('plus')} Registrar<span class="hide-xs"> pasado</span></button></header>
    ${calendar()}
    ${S.workouts.length > 3 ? `<div class="search">${ico('search')}<input id="h-q" class="field" type="search" placeholder="Buscar por nombre o ejercicio" value="${esc(st.q)}" data-in="h-q" autocomplete="off"></div>` : ''}
    <div id="h-list">${list()}</div>`;
}

function calendar() {
  const m = st.month;
  const days = trainedDays();
  const first = new Date(m.getFullYear(), m.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const n = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  const todayS = dateStr(new Date());
  let count = 0;
  const cells = [];
  for (let i = 0; i < offset; i++) cells.push('<span></span>');
  for (let d = 1; d <= n; d++) {
    const ds = dateStr(new Date(m.getFullYear(), m.getMonth(), d));
    const c = days.get(ds) || 0;
    if (c) count++;
    cells.push(
      `<button class="cal-d ${c ? 'on' : ''} ${ds === todayS ? 'today' : ''} ${st.day === ds ? 'sel' : ''}" data-act="cal-day" data-d="${ds}" ${c ? '' : 'tabindex="-1"'} aria-label="${d}${c ? ', entrenado' : ''}">${d}</button>`
    );
  }
  const isCur = m.getFullYear() === new Date().getFullYear() && m.getMonth() === new Date().getMonth();
  return `<section class="card cal">
    <div class="cal-h">
      <button class="icon-btn" data-act="cal-prev" aria-label="Mes anterior">${ico('back')}</button>
      <div><strong>${esc(fmtMonth(m))}</strong><span>${count} ${count === 1 ? 'día entrenado' : 'días entrenados'}</span></div>
      <button class="icon-btn" data-act="cal-next" aria-label="Mes siguiente" ${isCur ? 'disabled' : ''}>${ico('right')}</button>
    </div>
    <div class="cal-g">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => `<span class="cal-wd">${d}</span>`).join('')}${cells.join('')}</div>
  </section>`;
}

export function workoutCard(w) {
  const s = workoutStats(w);
  const prs = workoutPRs(w.id).length;
  const d = new Date(w.start);
  return `<button class="wcard" data-act="wk-open" data-id="${esc(w.id)}">
    <div class="wcard-h"><strong>${esc(w.name)}</strong>${prs ? `<span class="badge pr">${ico('trophy')} ${prs}</span>` : ''}</div>
    <div class="wcard-m">${esc(cap(fmtDateMed(d)))} · ${esc(fmtTime(d))} · ${fmtDur(s.dur)} · ${volTxt(s.vol)}</div>
    <div class="wcard-ex">${w.exercises
      .slice(0, 4)
      .map((ex) => `<span>${ex.sets.filter((x) => x.type !== 'w').length} × ${esc(exById(ex.exId).n)}</span>`)
      .join('')}${w.exercises.length > 4 ? `<span class="more">y ${w.exercises.length - 4} más</span>` : ''}</div>
  </button>`;
}

function list() {
  let ws = S.workouts;
  if (st.day) ws = ws.filter((w) => dateStr(new Date(w.start)) === st.day);
  const q = norm(st.q.trim());
  if (q) ws = ws.filter((w) => norm(w.name + ' ' + w.notes + ' ' + w.exercises.map((e) => exById(e.exId).n).join(' ')).includes(q));
  if (!S.workouts.length)
    return emptyState('calendar', 'Tu historial está vacío', 'Cuando termines tu primer entreno aparecerá aquí.', `<button class="btn primary" data-act="wk-start">${ico('play')} Empezar entreno</button>`);
  if (!ws.length) return `<p class="muted center pad">No hay entrenos que coincidan.</p>${st.day ? `<button class="btn ghost block" data-act="cal-clear">Ver todos</button>` : ''}`;
  let html = '';
  if (st.day) html += `<div class="filter-note"><span>${esc(cap(fmtDay(new Date(ws[0].start))))}</span><button class="btn sm ghost" data-act="cal-clear">Ver todos</button></div>`;
  let curM = '';
  const shown = ws.slice(0, 200);
  for (const w of shown) {
    const mk = fmtMonth(new Date(w.start));
    if (mk !== curM && !st.day) {
      const n = ws.filter((x) => fmtMonth(new Date(x.start)) === mk).length;
      html += `<h3 class="group-h">${esc(mk)} <span>${n} ${n === 1 ? 'entreno' : 'entrenos'}</span></h3>`;
      curM = mk;
    }
    html += workoutCard(w);
  }
  if (ws.length > shown.length) html += `<p class="muted center pad">Mostrando los ${shown.length} más recientes.</p>`;
  return html;
}

const refresh = () => nav.render();
A['cal-prev'] = () => {
  st.month = new Date(st.month.getFullYear(), st.month.getMonth() - 1, 1);
  refresh();
};
A['cal-next'] = () => {
  st.month = new Date(st.month.getFullYear(), st.month.getMonth() + 1, 1);
  refresh();
};
A['cal-day'] = (el) => {
  const d = el.dataset.d;
  if (!trainedDays().get(d)) return;
  st.day = st.day === d ? null : d;
  refresh();
};
A['cal-clear'] = () => {
  st.day = null;
  refresh();
};
I['h-q'] = (el) => {
  st.q = el.value;
  const l = document.getElementById('h-list');
  if (l) l.innerHTML = list();
};
A['wk-past'] = () => openEdit(null);

// ---------------------------------------------------------------- Detalle
let wdId = null;
export function openWorkout(id) {
  if (!S.workouts.find((w) => w.id === id)) return;
  wdId = id;
  openSheet({
    id: 'wd',
    cls: 'tall',
    title: () => esc(S.workouts.find((w) => w.id === wdId)?.name || 'Entreno'),
    head: () => `<button class="icon-btn" data-act="wd-edit" aria-label="Editar">${ico('edit')}</button>`,
    body: wdBody,
    foot: () => `<div class="foot-row">
      <button class="btn soft" data-act="wd-repeat">${ico('repeat')} Repetir</button>
      <button class="btn soft" data-act="wd-more">${ico('more')} Más</button>
    </div>`,
  });
}
A['wk-open'] = (el) => openWorkout(el.dataset.id);

function wdBody() {
  const w = S.workouts.find((x) => x.id === wdId);
  if (!w) return emptyState('info', 'Entreno no encontrado', 'Puede que se haya eliminado.');
  const s = workoutStats(w);
  const prs = workoutPRs(w.id);
  const prMap = new Map(prs.map((p) => [p.exId + ':' + p.i, p.kinds]));
  const d = new Date(w.start);
  return `<div class="wd">
    <p class="wd-date">${esc(cap(fmtDay(d)))} · ${esc(fmtTime(d))} · ${esc(relDay(d))}</p>
    <div class="stat-row">
      <div class="stat"><b>${fmtDur(s.dur)}</b><span>Duración</span></div>
      <div class="stat"><b>${volTxt(s.vol)}</b><span>Volumen</span></div>
      <div class="stat"><b>${s.sets}</b><span>Series</span></div>
      <div class="stat"><b>${prs.length}</b><span>Récords</span></div>
    </div>
    ${w.notes ? `<p class="wd-notes">${ico('note')} ${esc(w.notes)}</p>` : ''}
    ${w.exercises
      .map((ex, wi) => {
        const e = exById(ex.exId);
        let n = 0;
        const linked = ex.ss && (w.exercises[wi - 1]?.ss === ex.ss || w.exercises[wi + 1]?.ss === ex.ss);
        const firstSS = linked && w.exercises[wi - 1]?.ss !== ex.ss;
        return `${firstSS ? `<p class="wd-ss">${ico('repeat')} Superserie</p>` : ''}<section class="wd-ex ${linked ? 'ss' : ''}">
        <button class="wd-ex-h" data-act="ex-open" data-id="${esc(ex.exId)}"><strong>${esc(e.n)}</strong><span>${esc(e.m)}</span>${ico('right', 'row-chev')}</button>
        ${ex.note ? `<p class="wd-exnote">${esc(ex.note)}</p>` : ''}
        <ol class="wd-sets">${ex.sets
          .map((st, i) => {
            if (st.type !== 'w') n++;
            const k = prMap.get(ex.exId + ':' + i);
            return `<li class="${st.type === 'w' ? 'warm' : ''}"><span class="wd-n">${st.type === 'w' ? 'C' : st.type === 'd' ? 'D' : st.type === 'f' ? 'F' : n}</span><span>${esc(setText(st, e.k))}</span>${
              k ? `<span class="badge pr" title="${esc(k.map((x) => PR_LABEL[x]).join(', '))}">${ico('trophy')} ${esc(k.map((x) => PR_LABEL[x]).join(' · '))}</span>` : ''
            }</li>`;
          })
          .join('')}</ol>
      </section>`;
      })
      .join('')}
  </div>`;
}

A['wd-edit'] = () => {
  const w = S.workouts.find((x) => x.id === wdId);
  if (w) openEdit(w);
};
A['wd-repeat'] = () => {
  const w = S.workouts.find((x) => x.id === wdId);
  if (!w) return;
  const exs = w.exercises.map((ex) => newEx(ex.exId, ex.sets.filter((s) => s.type !== 'w').length || 1));
  closeSheet('wd', true);
  startWorkout({ name: w.name, exercises: exs, routineId: w.routineId || null });
};

export function workoutText(w) {
  const s = workoutStats(w);
  const d = new Date(w.start);
  let t = `${w.name} · ${cap(fmtDateMed(d))}\n${fmtDur(s.dur)} · ${volTxt(s.vol)} · ${pl(s.sets, 'serie')}\n`;
  for (const ex of w.exercises) {
    const e = exById(ex.exId);
    t += `\n${e.n}\n`;
    ex.sets.forEach((st) => (t += `  ${st.type === 'w' ? '(calentamiento) ' : ''}${setText(st, e.k)}\n`));
  }
  if (w.notes) t += `\nNotas: ${w.notes}\n`;
  return t;
}

A['copy-workout'] = (w) => copyText(workoutText(w));

// Abre el historial filtrado por un día
export function showDay(ds) {
  if (!trainedDays().get(ds)) return false;
  const d = new Date(ds + 'T12:00:00');
  st.month = new Date(d.getFullYear(), d.getMonth(), 1);
  st.day = ds;
  st.q = '';
  nav.go('history');
  return true;
}

let moreHook = null;
export const setWorkoutMoreHook = (fn) => (moreHook = fn);
A['wd-more'] = async () => {
  const w = S.workouts.find((x) => x.id === wdId);
  if (!w) return;
  const extra = moreHook ? moreHook(w) : [];
  const r = await ask({
    title: w.name,
    buttons: [
      ...extra.map((x) => ({ label: x.label, value: x.value })),
      { label: 'Copiar como texto', value: 'copy' },
      { label: 'Editar', value: 'edit' },
      { label: 'Eliminar entreno', value: 'del', kind: 'danger' },
      { label: 'Cancelar', value: false },
    ],
  });
  if (!r) return;
  const ex = extra.find((x) => x.value === r);
  if (ex) return ex.run(w);
  if (r === 'copy') return copyText(workoutText(w));
  if (r === 'edit') return openEdit(w);
  if (r === 'del') {
    if (!(await confirmDanger('¿Eliminar este entreno?', 'Se borrará del historial.'))) return;
    deleteWorkout(w.id);
    closeSheet('wd', true);
    nav.render();
    if (isOpen('ex')) refreshSheet('ex');
    toast('Entreno eliminado', {
      action: 'Deshacer',
      onAction: () => {
        saveWorkout(w);
        nav.render();
        if (isOpen('ex')) refreshSheet('ex');
      },
    });
  }
};
