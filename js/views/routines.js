// Rutinas: lista en Inicio, editor, plantillas sugeridas y empezar un entreno desde una rutina.
import { A, I, nav, keepFocus } from '../actions.js';
import { S, exById, saveRoutine, deleteRoutine, routinesSorted, newId } from '../state.js';
import { TEMPLATES } from '../exercises.js';
import { ico, openSheet, closeSheet, refreshSheet, isOpen, toast, confirmDanger, ask, plateArt } from '../ui.js';
import { esc, relDay } from '../util.js';
import { startWorkout, openPicker, newEx, setSummaryExtra, fixSupersets } from './workout.js';
import { homeSections, heroHooks } from './home.js';
import { setWorkoutMoreHook } from './history.js';

// Última vez que se hizo cada rutina
function lastDone(id) {
  const w = S.workouts.find((x) => x.routineId === id);
  return w ? w.start : 0;
}
function nextRoutineId(min = 2) {
  const rs = S.routines;
  if (rs.length < min || !rs.length) return null;
  if (!S.workouts.some((w) => w.routineId && rs.some((r) => r.id === w.routineId))) return min === 1 ? routinesSorted()[0].id : null;
  let best = null;
  for (const r of routinesSorted()) {
    const t = lastDone(r.id);
    if (!best || t < best.t) best = { id: r.id, t };
  }
  return best.id;
}

// Propuesta para hoy en la cabecera de Inicio
heroHooks.push(() => {
  const id = nextRoutineId(1);
  const r = id && S.routines.find((x) => x.id === id);
  if (!r) return '';
  const past = S.workouts.filter((w) => w.routineId === r.id && w.end > w.start).slice(0, 5);
  const mins = past.length ? Math.round(past.reduce((a, w) => a + (w.end - w.start), 0) / past.length / 60000) : null;
  const sets = r.exercises.reduce((a, x) => a + (x.sets || 0), 0);
  return `<div class="hero">
    <button class="start-card" data-act="rt-start" data-id="${esc(r.id)}">
      ${plateArt('', '25 KG')}
      <span class="start-ico">${ico('play')}</span>
      <span><span class="hero-k">${S.routines.length > 1 ? 'Toca hoy' : 'Tu rutina'}</span><strong>${esc(r.name)}</strong><span>${r.exercises.length} ${r.exercises.length === 1 ? 'ejercicio' : 'ejercicios'}&nbsp;· ${sets} ${sets === 1 ? 'serie' : 'series'}${mins ? `&nbsp;· unos ${mins}&nbsp;min` : ''}</span></span>
    </button>
    <button class="btn ghost hero-free" data-act="wk-start">${ico('plus')} Entreno libre</button>
  </div>`;
});

// ---------------------------------------------------------------- Sección de Inicio
homeSections.push(() => {
  const rs = routinesSorted();
  const next = nextRoutineId();
  const head = `<div class="sec-hr"><h2 class="sec-h">Rutinas</h2><div class="sec-acts"><button class="link" data-act="rt-templates">Plantillas</button><button class="link" data-act="rt-new">${ico('plus')} Nueva</button></div></div>`;
  if (!rs.length)
    return `<section class="sec">${head}<div class="card rt-empty">
      <p>Guarda tus entrenos habituales como rutinas para empezarlos con un toque.</p>
      <div class="rt-empty-btns"><button class="btn soft" data-act="rt-templates">${ico('list')} Ver plantillas</button><button class="btn ghost" data-act="rt-new">${ico('plus')} Crear rutina</button></div>
    </div></section>`;
  return `<section class="sec">${head}<div class="rt-grid">${rs
    .map((r) => {
      const t = lastDone(r.id);
      const names = r.exercises.map((x) => exById(x.exId).n);
      return `<article class="rt-card ${r.id === next ? 'next' : ''}">
        <button class="rt-main" data-act="rt-open" data-id="${esc(r.id)}">
          <span class="rt-top"><strong>${esc(r.name)}</strong>${r.id === next ? '<span class="badge next">Toca hoy</span>' : ''}</span>
          <span class="rt-ex">${esc(names.slice(0, 3).join(', '))}${names.length > 3 ? ` y ${names.length - 3} más` : ''}</span>
          <span class="rt-last">${t ? 'Última vez: ' + esc(relDay(new Date(t)).toLowerCase()) : 'Sin estrenar'}</span>
        </button>
        <button class="rt-play" data-act="rt-start" data-id="${esc(r.id)}" aria-label="Empezar ${esc(r.name)}">${ico('play')}</button>
      </article>`;
    })
    .join('')}</div></section>`;
});

// ---------------------------------------------------------------- Empezar
export function startRoutine(r) {
  startWorkout({
    name: r.name,
    routineId: r.id,
    exercises: r.exercises.map((x) => newEx(x.exId, x.sets || 3, x.reps || '', x.ss || null)),
  });
}
A['rt-start'] = (el) => {
  const r = S.routines.find((x) => x.id === el.dataset.id);
  if (!r) return;
  closeSheet('rt', true);
  startRoutine(r);
};

// ---------------------------------------------------------------- Editor
let draft = null;
export function openRoutine(r) {
  draft = r ? JSON.parse(JSON.stringify(r)) : { id: newId(), name: '', exercises: [], order: Date.now(), isNew: true };
  openSheet({
    id: 'rt',
    cls: 'tall',
    title: () => (draft.isNew ? 'Nueva rutina' : 'Editar rutina'),
    head: () => `<button class="btn primary sm" data-act="rt-save">Guardar</button>`,
    body: rtBody,
    foot: () =>
      draft.isNew
        ? ''
        : `<div class="foot-row"><button class="btn primary" data-act="rt-start" data-id="${esc(draft.id)}">${ico('play')} Empezar</button></div>`,
    onClose: () => (draft = null),
  });
}

function rtBody() {
  if (!draft) return '';
  return `<div class="rt-ed">
    <label class="lbl">Nombre<input id="rt-name" class="field" maxlength="50" value="${esc(draft.name)}" placeholder="Ej.: Pierna, Empuje, Día A" data-in="rt-name" autocomplete="off" ${draft.isNew ? 'autofocus' : ''}></label>
    <div class="rt-list">${
      draft.exercises.length
        ? draft.exercises
            .map((x, i) => {
              const e = exById(x.exId);
              return `<div class="rt-row">
          <div class="rt-row-h"><strong>${esc(e.n)}</strong>
            <div class="rt-row-acts">
              <button class="icon-btn sm" data-act="rt-move" data-i="${i}" data-d="-1" ${i ? '' : 'disabled'} aria-label="Subir">${ico('up')}</button>
              <button class="icon-btn sm" data-act="rt-move" data-i="${i}" data-d="1" ${i < draft.exercises.length - 1 ? '' : 'disabled'} aria-label="Bajar">${ico('down')}</button>
              <button class="icon-btn sm" data-act="rt-rm" data-i="${i}" aria-label="Quitar">${ico('x')}</button>
            </div></div>
          <div class="rt-row-f">
            <div class="stepper"><button data-act="rt-sets" data-i="${i}" data-d="-1" aria-label="Menos series">${ico('minus')}</button><span><b>${x.sets}</b> ${x.sets === 1 ? 'serie' : 'series'}</span><button data-act="rt-sets" data-i="${i}" data-d="1" aria-label="Más series">${ico('plus')}</button></div>
            <label class="rt-reps">Reps<input id="rt-reps-${i}" class="field" value="${esc(x.reps || '')}" placeholder="8-12" maxlength="12" data-in="rt-reps" data-i="${i}" autocomplete="off"></label>
          </div>
        </div>${
          i < draft.exercises.length - 1
            ? `<button class="rt-link ${x.ss && draft.exercises[i + 1].ss === x.ss ? 'on' : ''}" data-act="rt-link" data-i="${i}">${ico('repeat')} ${
                x.ss && draft.exercises[i + 1].ss === x.ss ? 'En superserie · toca para separar' : 'Unir en superserie'
              }</button>`
            : ''
        }`;
            })
            .join('')
        : `<p class="muted center pad">Todavía no hay ejercicios en esta rutina.</p>`
    }</div>
    <button class="btn block soft" data-act="rt-add">${ico('plus')} Añadir ejercicios</button>
    ${draft.isNew ? '' : `<button class="btn block danger-ghost" data-act="rt-del">${ico('trash')} Eliminar rutina</button>`}
  </div>`;
}
const repaint = () => keepFocus(() => refreshSheet('rt', 'body'));

A['rt-new'] = () => openRoutine(null);
A['rt-open'] = (el) => {
  const r = S.routines.find((x) => x.id === el.dataset.id);
  if (r) openRoutine(r);
};
I['rt-name'] = (el) => (draft.name = el.value);
I['rt-reps'] = (el) => (draft.exercises[+el.dataset.i].reps = el.value.trim());
A['rt-sets'] = (el) => {
  const x = draft.exercises[+el.dataset.i];
  x.sets = Math.min(12, Math.max(1, (x.sets || 3) + +el.dataset.d));
  repaint();
};
A['rt-move'] = (el) => {
  const i = +el.dataset.i,
    j = i + +el.dataset.d;
  const ex = draft.exercises;
  if (j < 0 || j >= ex.length) return;
  [ex[i], ex[j]] = [ex[j], ex[i]];
  fixSupersets(draft);
  repaint();
};
A['rt-rm'] = (el) => {
  draft.exercises.splice(+el.dataset.i, 1);
  fixSupersets(draft);
  repaint();
};
A['rt-link'] = (el) => {
  const i = +el.dataset.i;
  const a = draft.exercises[i],
    b = draft.exercises[i + 1];
  if (!a || !b) return;
  if (a.ss && a.ss === b.ss) {
    // Separar: los de abajo pasan a otro grupo
    const nid = newId();
    for (let j = i + 1; j < draft.exercises.length && draft.exercises[j].ss === a.ss; j++) draft.exercises[j].ss = nid;
  } else {
    const id = a.ss || b.ss || newId();
    const old = b.ss;
    a.ss = id;
    b.ss = id;
    if (old && old !== id) draft.exercises.forEach((x) => x.ss === old && (x.ss = id));
  }
  fixSupersets(draft);
  repaint();
};
A['rt-add'] = () =>
  openPicker({
    onPick: (ids) => {
      if (!draft) return;
      for (const id of ids) draft.exercises.push({ exId: id, sets: 3, reps: exById(id).k === 'time' ? '30-60 s' : '8-12' });
      repaint();
    },
  });
A['rt-save'] = () => {
  const name = draft.name.trim();
  if (!name) {
    toast('Ponle un nombre a la rutina');
    document.getElementById('rt-name')?.focus();
    return;
  }
  if (!draft.exercises.length) return toast('Añade al menos un ejercicio');
  fixSupersets(draft);
  const r = { id: draft.id, name, exercises: draft.exercises.map((x) => ({ exId: x.exId, sets: x.sets, reps: x.reps || '', ...(x.ss ? { ss: x.ss } : {}) })), order: draft.order ?? Date.now() };
  const wasNew = draft.isNew;
  saveRoutine(r);
  closeSheet('rt', true);
  nav.render();
  toast(wasNew ? 'Rutina creada' : 'Rutina guardada');
};
A['rt-del'] = async () => {
  if (!(await confirmDanger('¿Eliminar rutina?', `Se eliminará «${draft.name}». Tus entrenos no se borran.`))) return;
  const r = deleteRoutine(draft.id);
  closeSheet('rt', true);
  nav.render();
  toast('Rutina eliminada', {
    action: 'Deshacer',
    onAction: () => {
      if (r) saveRoutine(r);
      nav.render();
    },
  });
};

// ---------------------------------------------------------------- Plantillas
A['rt-templates'] = () =>
  openSheet({
    id: 'tpl',
    cls: 'tall',
    title: 'Plantillas de rutinas',
    body: () => `<div class="tpl">
      <p class="muted">Programas clásicos para empezar. Al añadirlos se crean como rutinas tuyas que puedes cambiar cuando quieras.</p>
      ${TEMPLATES.map(
        (g, gi) => `<section class="card tpl-g">
        <h3>${esc(g.group)}</h3><p class="muted">${esc(g.desc)}</p>
        ${g.routines
          .map(
            (r) => `<div class="tpl-r"><strong>${esc(r.name)}</strong><span>${r.exercises.map((x) => `${esc(exById(x.exId).n)} ${x.sets}×${esc(x.reps).replace(/ /g, '\u00a0')}`).join('&nbsp;· ')}</span></div>`
          )
          .join('')}
        <button class="btn soft block" data-act="tpl-add" data-g="${gi}">${ico('plus')} Añadir ${g.routines.length === 1 ? 'rutina' : `estas ${g.routines.length} rutinas`}</button>
      </section>`
      ).join('')}
    </div>`,
  });
A['tpl-add'] = (el) => {
  const g = TEMPLATES[+el.dataset.g];
  if (!g) return;
  let order = Date.now();
  for (const r of g.routines) {
    let name = r.name;
    if (S.routines.some((x) => x.name === name)) name = `${name} (${g.group.split(' ·')[0]})`;
    saveRoutine({ id: newId(), name, exercises: r.exercises.map((x) => ({ ...x })), order: order++ });
  }
  closeSheet('tpl', true);
  nav.render();
  toast(g.routines.length === 1 ? 'Rutina añadida' : `${g.routines.length} rutinas añadidas`);
};

// ---------------------------------------------------------------- Desde un entreno
export function routineFromWorkout(w, name) {
  return {
    id: newId(),
    name,
    order: Date.now(),
    exercises: w.exercises.map((ex) => ({ exId: ex.exId, sets: ex.sets.filter((s) => s.type !== 'w').length || 1, reps: repsRange(ex.sets), ...(ex.ss ? { ss: ex.ss } : {}) })),
  };
}
function repsRange(sets) {
  const r = sets.filter((s) => s.type !== 'w' && s.r).map((s) => s.r);
  if (!r.length) return '';
  const lo = Math.min(...r),
    hi = Math.max(...r);
  return lo === hi ? String(lo) : `${lo}-${hi}`;
}

async function saveAsRoutine(w) {
  const r = await ask({
    title: 'Guardar como rutina',
    text: 'Se creará una rutina con estos ejercicios y el mismo número de series.',
    input: { value: w.name, placeholder: 'Nombre de la rutina' },
    buttons: [
      { label: 'Cancelar', value: false },
      { label: 'Guardar', value: true, kind: 'primary' },
    ],
  });
  if (!r.value) return;
  const name = (r.text || '').trim() || w.name;
  saveRoutine(routineFromWorkout(w, name));
  nav.render();
  toast('Rutina guardada');
}
setWorkoutMoreHook(() => [{ label: 'Guardar como rutina', value: 'routine', run: saveAsRoutine }]);

// ¿El plan del entreno terminado difiere de su rutina? (ejercicios, orden o número de series)
let lastPlan = null;
export function routineDiff(w, plan) {
  const r = w.routineId && S.routines.find((x) => x.id === w.routineId);
  if (!r || !plan || !plan.length) return null;
  const sig = (arr) => arr.map((x, i) => `${x.exId}:${x.sets}:${x.ss && arr[i + 1]?.ss === x.ss ? 1 : 0}`).join('|');
  const a = sig(r.exercises);
  const b = sig(plan);
  return a === b ? null : r;
}
setSummaryExtra((w, plan) => {
  const r = routineDiff(w, plan);
  if (!r) return '';
  lastPlan = { id: w.id, plan };
  const before = new Set(r.exercises.map((x) => x.exId));
  const after = new Set(plan.map((x) => x.exId));
  const added = plan.filter((x) => !before.has(x.exId)).map((x) => exById(x.exId).n);
  const removed = r.exercises.filter((x) => !after.has(x.exId)).map((x) => exById(x.exId).n);
  const bits = [];
  if (added.length) bits.push(`añadido ${added.join(', ')}`);
  if (removed.length) bits.push(`quitado ${removed.join(', ')}`);
  if (!bits.length) bits.push('cambiado el orden o el número de series');
  return `<div class="sum-rt card"><p>Hoy has ${esc(bits.join(' y '))} respecto a la rutina «${esc(r.name)}». ¿Guardar estos cambios en la rutina?</p><button class="btn soft block" data-act="rt-update-from" data-id="${esc(w.id)}">${ico('repeat')} Actualizar la rutina</button></div>`;
});
A['rt-update-from'] = (el) => {
  const w = S.workouts.find((x) => x.id === el.dataset.id);
  if (!w || !lastPlan || lastPlan.id !== w.id) return;
  const r = routineDiff(w, lastPlan.plan);
  if (!r) return;
  const old = new Map(r.exercises.map((x) => [x.exId, x.reps]));
  saveRoutine({
    ...r,
    exercises: lastPlan.plan.map((x) => ({ exId: x.exId, sets: x.sets, reps: old.get(x.exId) || x.reps || repsRange(w.exercises.find((e) => e.exId === x.exId)?.sets || []), ...(x.ss ? { ss: x.ss } : {}) })),
  });
  el.closest('.sum-rt')?.remove();
  nav.render();
  toast(`Rutina «${r.name}» actualizada`);
};

export const isEditingRoutine = () => isOpen('rt');
