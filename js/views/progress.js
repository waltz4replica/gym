// Pestaña Progreso: estadísticas generales.
import { S, weeksMap, workoutStats } from '../state.js';
import { emptyState, ico, volTxt, unit } from '../ui.js';
import { bars } from '../charts.js';
import { esc, weekStart, addDays, weekKey, fmtDateShort, toUnit, compact, fmtDur } from '../util.js';

export const progressSections = [];

export function renderProgress() {
  if (!S.workouts.length)
    return `<header class="page-h"><h1>Progreso</h1></header>${emptyState(
      'chart',
      'Aquí verás tu evolución',
      'Registra entrenos para ver tu volumen semanal, tus récords y mucho más.',
      `<button class="btn primary" data-act="wk-start">${ico('play')} Empezar entreno</button>`
    )}${progressSections.map((f) => f(true)).join('')}`;
  const total = S.workouts.length;
  let vol = 0,
    sets = 0,
    dur = 0;
  for (const w of S.workouts) {
    const s = workoutStats(w);
    vol += s.vol;
    sets += s.sets;
    dur += s.dur;
  }
  return `<header class="page-h"><h1>Progreso</h1></header>
    <div class="stat-row four">
      <div class="stat"><b>${total}</b><span>Entrenos</span></div>
      <div class="stat"><b>${volTxt(vol)}</b><span>Volumen total</span></div>
      <div class="stat"><b>${sets}</b><span>Series</span></div>
      <div class="stat"><b>${fmtDur(dur)}</b><span>Tiempo</span></div>
    </div>
    ${weeklyVolume()}
    ${progressSections.map((f) => f(false)).join('')}`;
}

function weeklyVolume() {
  const n = 10;
  const start = weekStart(new Date());
  const weeks = weeksMap();
  const items = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = addDays(start, -7 * i);
    const ws = weeks.get(weekKey(d)) || [];
    const v = ws.reduce((a, w) => a + workoutStats(w).vol, 0);
    items.push({ label: fmtDateShort(d), value: toUnit(v, unit()), hl: i === 0, title: `${ws.length} entrenos` });
  }
  return `<section class="card"><h2 class="card-h">Volumen por semana <span>${esc(unit())}</span></h2>${bars(items, { fmt: (v) => compact(v) })}</section>`;
}

