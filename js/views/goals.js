// Objetivos de peso por ejercicio: se fijan en la ficha del ejercicio,
// se siguen en Progreso y se celebran en el resumen del entreno en que se consiguen.
import { A, nav } from '../actions.js';
import { S, exById, exBests, exHistory, isWork, setExMeta } from '../state.js';
import { ico, ask, toast, refreshSheet, unit, W, wInput } from '../ui.js';
import { esc, parseNum, fromUnit, toUnit } from '../util.js';
import { progressSections } from './progress.js';
import { setSummaryExtra, setDoneHooks } from './workout.js';

export const goalOf = (id) => {
  const g = S.exmeta[id]?.goal;
  return typeof g === 'number' && g > 0 ? g : null;
};

// Una fila con nombre (o «Objetivo»), peso, barra y lo que falta
function goalRow(id, g, link) {
  const b = exBests(id);
  const best = b.w || 0;
  const done = best >= g;
  const pct = Math.max(3, Math.min(100, Math.round((best / g) * 100)));
  const sub = done ? '¡Conseguido!' : best ? `Tu mejor: ${W(best)} · faltan ${W(g - best)}` : 'Todavía sin registros';
  const head = link ? `<span class="goal-n">${esc(exById(id).n)}</span>` : `<span class="goal-n">${ico(done ? 'trophy' : 'target')} Objetivo</span>`;
  const inner = `<span class="goal-top">${head}<b>${W(g)}</b></span>
    <span class="goal-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100, Math.round((best / g) * 100))}"><i style="width:${pct}%"></i></span>
    <span class="goal-sub"><span>${sub}</span>${link ? '' : `<button class="link" data-act="goal-set" data-id="${esc(id)}">Cambiar</button>`}</span>`;
  return link
    ? `<button class="goal ${done ? 'done' : ''}" data-act="ex-open" data-id="${esc(id)}">${inner}</button>`
    : `<div class="goal ${done ? 'done' : ''}">${inner}</div>`;
}

// Para la ficha del ejercicio (solo ejercicios de peso y repeticiones)
export function goalCard(id) {
  const g = goalOf(id);
  if (!g)
    return `<button class="goal-add" data-act="goal-set" data-id="${esc(id)}">${ico('target')}<span><strong>Ponte un objetivo</strong><span>El peso que quieres llegar a levantar</span></span>${ico('right')}</button>`;
  return `<section class="card goal-card">${goalRow(id, g, false)}</section>`;
}

A['goal-set'] = async (el) => {
  const id = el.dataset.id;
  if (!id) return;
  const e = exById(id);
  const g = goalOf(id);
  const best = exBests(id).w;
  // Propuesta: el siguiente múltiplo de 5 kg (10 lb) por encima de tu mejor peso
  const step = unit() === 'lb' ? 10 : 5;
  const sugg = best ? (Math.floor(toUnit(best, unit()) / step) + 1) * step : null;
  const buttons = g
    ? [
        { label: 'Guardar', value: 'save', kind: 'primary' },
        { label: 'Quitar el objetivo', value: 'del' },
        { label: 'Cancelar', value: false },
      ]
    : [
        { label: 'Cancelar', value: false },
        { label: 'Guardar', value: 'save', kind: 'primary' },
      ];
  const r = await ask({
    title: g ? 'Cambiar objetivo' : 'Nuevo objetivo',
    text: `¿Cuánto quieres levantar en ${e.n}? Escríbelo en ${unit()}.`,
    input: { inputmode: 'decimal', value: g ? wInput(g) : sugg ? String(sugg) : '', placeholder: `Peso en ${unit()}` },
    buttons,
  });
  if (r.value === 'del') {
    setExMeta(id, { goal: null });
    toast('Objetivo quitado');
  } else if (r.value === 'save') {
    const v = parseNum(r.text);
    if (v == null || !(v > 0) || v > 2000) {
      toast('Escribe un peso válido');
      return;
    }
    const kg = fromUnit(v, unit());
    setExMeta(id, { goal: kg });
    toast(best >= kg ? '¡Ese objetivo ya lo tienes conseguido!' : `Objetivo guardado: ${W(kg)}`);
  } else return;
  refreshSheet('ex', 'body');
  nav.render();
};

// Tarjeta de Progreso con todos los objetivos (solo si hay alguno)
progressSections.push(() => {
  const ids = Object.keys(S.exmeta).filter((id) => goalOf(id) && !exById(id).missing);
  if (!ids.length) return '';
  const rows = ids.map((id) => ({ id, g: goalOf(id), p: (exBests(id).w || 0) / goalOf(id) }));
  // Primero los que están en marcha (los más cercanos arriba), al final los conseguidos
  rows.sort((a, b) => (a.p >= 1) - (b.p >= 1) || b.p - a.p);
  const done = rows.filter((r) => r.p >= 1).length;
  return `<section class="card"><h2 class="card-h">Objetivos <span>${done} de ${rows.length} conseguidos</span></h2>
    <div class="goals">${rows.map((r) => goalRow(r.id, r.g, true)).join('')}</div></section>`;
});

// En el resumen: objetivos que se han cumplido por primera vez en este entreno
const topWeight = (sets) => sets.reduce((m, s) => (isWork(s) && (s.w || 0) > m ? s.w : m), 0);
setSummaryExtra((w) => {
  const hits = [];
  for (const id of new Set(w.exercises.map((x) => x.exId))) {
    const g = goalOf(id);
    if (!g) continue;
    const now = Math.max(...w.exercises.filter((x) => x.exId === id).map((x) => topWeight(x.sets)));
    if (now < g) continue;
    const before = exHistory(id)
      .filter((h) => h.w.id !== w.id && h.w.start < w.start)
      .reduce((m, h) => Math.max(m, topWeight(h.sets)), 0);
    if (before < g) hits.push({ id, g });
  }
  if (!hits.length) return '';
  return `<section class="sum-ach">${hits
    .map((h) => `<div class="ach-i on"><span class="ach-ico">${ico('target')}</span><strong>¡Objetivo cumplido!</strong><span>${esc(exById(h.id).n)}: ${W(h.g)}</span></div>`)
    .join('')}</section>`;
});

// En directo: la primera serie que alcanza el objetivo
setDoneHooks.push((ex, i, d) => {
  const g = goalOf(ex.exId);
  const s = ex.sets[i];
  if (!g || !s || s.type === 'w' || (s.w || 0) < g) return '';
  for (const x of d.exercises)
    if (x.exId === ex.exId) for (const o of x.sets) if (o !== s && o.done && o.type !== 'w' && (o.w || 0) >= g) return '';
  const before = exHistory(ex.exId)
    .filter((h) => h.w.id !== d.id && h.w.start < d.start)
    .reduce((m, h) => Math.max(m, topWeight(h.sets)), 0);
  return before < g ? `¡Objetivo cumplido! ${W(g)} en ${exById(ex.exId).n}` : '';
});
