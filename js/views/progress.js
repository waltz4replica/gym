// Pestaña Progreso: resumen por periodo, constancia, frecuencia, volumen, músculos,
// récords recientes, mayores avances y peso corporal.
import { A, nav } from '../actions.js';
import { S, weeksMap, workoutStats, trainedDays, weekStreak, bestStreak, prIndex, exById, exHistory, isWork, PR_LABEL } from '../state.js';
import { emptyState, ico, volTxt, unit, setText, W } from '../ui.js';
import { bars, hbars } from '../charts.js';
import { MUSCLES } from '../exercises.js';
import { esc, weekStart, addDays, weekKey, fmtDateShort, fmtMonthShort, toUnit, compact, fmtDur, dateStr, e1rm, num, relDay, cap } from '../util.js';
import { bodySection, drawBodyChart, latestBodyKg } from './body.js';

const PERIODS = [
  ['4w', '4 semanas', 28],
  ['3m', '3 meses', 91],
  ['1y', '1 año', 365],
  ['all', 'Todo', null],
];
const st = { p: '4w' };

export const progressSections = [];

function range() {
  const p = PERIODS.find((x) => x[0] === st.p);
  const now = Date.now();
  if (!p[2]) {
    const first = S.workouts.length ? S.workouts[S.workouts.length - 1].start : now;
    return { from: first, to: now, prevFrom: null };
  }
  const ms = p[2] * 86400000;
  return { from: now - ms, to: now, prevFrom: now - 2 * ms };
}

function periodStats(from, to) {
  const ws = S.workouts.filter((w) => w.start >= from && w.start <= to);
  let vol = 0,
    sets = 0,
    dur = 0;
  for (const w of ws) {
    const s = workoutStats(w);
    vol += s.vol;
    sets += s.sets;
    dur += s.dur;
  }
  return { n: ws.length, vol, sets, dur, ws };
}

const delta = (a, b, fmt = (v) => num(v, 0)) => {
  if (b == null) return '';
  const d = a - b;
  if (!b && !a) return '';
  const cls = d > 0 ? 'up' : d < 0 ? 'down' : '';
  return `<em class="delta ${cls}">${d > 0 ? '+' : d < 0 ? '−' : '='}${d ? fmt(Math.abs(d)) : ''}</em>`;
};

export function renderProgress() {
  const head = `<header class="page-h"><h1>Progreso</h1></header>`;
  if (!S.workouts.length)
    return `${head}${emptyState(
      'chart',
      'Aquí verás tu evolución',
      'Registra entrenos para ver tu constancia, tu volumen semanal, tus récords y mucho más.',
      `<button class="btn primary" data-act="wk-start">${ico('play')} Empezar entreno</button>`
    )}${bodySection()}`;
  const r = range();
  const cur = periodStats(r.from, r.to);
  const prev = r.prevFrom ? periodStats(r.prevFrom, r.from) : null;
  return `${head}
    <div class="seg period" role="tablist">${PERIODS.map(([k, l]) => `<button class="${st.p === k ? 'on' : ''}" data-act="pg-p" data-p="${k}">${l}</button>`).join('')}</div>
    <div class="stat-row four">
      <div class="stat"><b>${cur.n}${delta(cur.n, prev?.n)}</b><span>Entrenos</span></div>
      <div class="stat"><b>${volTxt(cur.vol)}${delta(toUnit(cur.vol, unit()), prev ? toUnit(prev.vol, unit()) : null, compact)}</b><span>Volumen</span></div>
      <div class="stat"><b>${cur.sets}${delta(cur.sets, prev?.sets)}</b><span>Series</span></div>
      <div class="stat"><b>${fmtDur(cur.dur)}</b><span>Tiempo entrenando</span></div>
    </div>
    ${prev ? `<p class="muted small-note">Las cifras pequeñas comparan con las ${esc(PERIODS.find((x) => x[0] === st.p)[1])} anteriores.</p>` : ''}
    ${consistency()}
    ${frequency()}
    ${weeklyVolume()}
    ${muscles(cur.ws)}
    ${strength()}
    ${progressList(r.from)}
    ${recentPRs()}
    ${progressSections.map((f) => f()).join('')}
    ${bodySection()}`;
}

// Mapa de calor de las últimas semanas
function consistency() {
  const weeks = 17;
  const days = trainedDays();
  const start = addDays(weekStart(new Date()), -7 * (weeks - 1));
  const todayS = dateStr(new Date());
  const cells = [];
  const months = [];
  for (let w = 0; w < weeks; w++) {
    const monday = addDays(start, w * 7);
    if (w === 0 || monday.getDate() <= 7) months.push(`<span style="grid-column:${w + 1}">${esc(fmtMonthShort(monday))}</span>`);
    for (let d = 0; d < 7; d++) {
      const ds = dateStr(addDays(start, w * 7 + d));
      const c = days.get(ds) || 0;
      cells.push(`<i class="hm l${Math.min(c, 2)} ${ds === todayS ? 'today' : ''} ${ds > todayS ? 'fut' : ''}" title="${ds}"></i>`);
    }
  }
  const streak = weekStreak();
  const total = [...days.keys()].filter((d) => d >= dateStr(start)).length;
  return `<section class="card">
    <h2 class="card-h">Constancia <span>${total} días en ${weeks} semanas</span></h2>
    <div class="hm-wrap"><div class="hm-months" style="--cols:${weeks}">${months.join('')}</div>
    <div class="hm-grid" style="--cols:${weeks}">${cells.join('')}</div></div>
    ${streakLine(streak)}
  </section>`;
}

function streakLine(streak) {
  const goal = S.settings.goal;
  const best = bestStreak();
  const thisWeek = (weeksMap().get(weekKey(new Date())) || []).length;
  const left = Math.max(0, goal - thisWeek);
  const title = streak
    ? `${streak} ${streak === 1 ? 'semana seguida' : 'semanas seguidas'} cumpliendo tu objetivo`
    : left
      ? `${left === 1 ? 'Te falta 1 entreno' : `Te faltan ${left} entrenos`} esta semana para empezar una racha`
      : 'Racha en marcha';
  const sub = `Objetivo: ${goal} ${goal === 1 ? 'entreno' : 'entrenos'} por semana${best > streak ? ` · mejor racha: ${best} ${best === 1 ? 'semana' : 'semanas'}` : ''}`;
  return `<div class="streak ${streak ? 'on' : ''}">${ico('flame')}<div><strong>${esc(title)}</strong><span>${esc(sub)}</span></div></div>`;
}

function lastWeeks(n) {
  const start = weekStart(new Date());
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = addDays(start, -7 * i);
    out.push({ d, ws: weeksMap().get(weekKey(d)) || [], cur: i === 0 });
  }
  return out;
}

function frequency() {
  const items = lastWeeks(12).map(({ d, ws, cur }) => ({ label: fmtDateShort(d).split(' ')[0], value: ws.length, hl: cur, title: `Semana del ${fmtDateShort(d)}` }));
  const avg = items.slice(0, -1).reduce((a, i) => a + i.value, 0) / 11;
  return `<section class="card"><h2 class="card-h">Entrenos por semana <span>media ${num(avg, 1)}</span></h2>${bars(items, { goal: S.settings.goal, h: 120 })}</section>`;
}

function weeklyVolume() {
  const items = lastWeeks(12).map(({ d, ws, cur }) => ({
    label: fmtDateShort(d).split(' ')[0],
    value: toUnit(
      ws.reduce((a, w) => a + workoutStats(w).vol, 0),
      unit()
    ),
    hl: cur,
    title: `Semana del ${fmtDateShort(d)}`,
  }));
  return `<section class="card"><h2 class="card-h">Volumen por semana <span>${esc(unit())} levantados</span></h2>${bars(items, { fmt: (v) => compact(v), h: 140 })}</section>`;
}

function muscles(ws) {
  const cnt = new Map();
  for (const w of ws)
    for (const ex of w.exercises) {
      const m = exById(ex.exId).m;
      const n = ex.sets.filter(isWork).length;
      cnt.set(m, (cnt.get(m) || 0) + n);
    }
  const items = [...MUSCLES, 'Otro']
    .filter((m) => cnt.get(m))
    .map((m) => ({ label: m, value: cnt.get(m) }))
    .sort((a, b) => b.value - a.value);
  if (!items.length) return '';
  const missing = ['Pecho', 'Espalda', 'Hombros', 'Cuádriceps', 'Isquios', 'Glúteos'].filter((m) => !cnt.get(m));
  return `<section class="card"><h2 class="card-h">Series por grupo muscular <span>en el periodo</span></h2>${hbars(items)}
    ${missing.length ? `<p class="muted small-note">Sin trabajar en este periodo: ${esc(missing.join(', '))}.</p>` : ''}</section>`;
}

// Fuerza en los ejercicios básicos: 1RM estimado de los últimos 90 días
const BIG = ['squat', 'bench', 'deadlift', 'ohp'];
function strength() {
  const now = Date.now();
  const D90 = 90 * 86400000;
  const bw = latestBodyKg();
  const best = (id, from, to) => {
    let b = 0;
    for (const h of exHistory(id)) {
      if (h.w.start < from || h.w.start >= to) continue;
      for (const s of h.sets) if (isWork(s)) b = Math.max(b, e1rm(s.w || 0, s.r || 0));
    }
    return b;
  };
  const rows = BIG.map((id) => ({ id, e: exById(id), cur: best(id, now - D90, now + 1), prev: best(id, now - 2 * D90, now - D90), all: best(id, 0, now + 1) })).filter((x) => x.all);
  if (!rows.length) return '';
  const total = ['squat', 'bench', 'deadlift'].every((id) => rows.find((x) => x.id === id && x.cur)) ? rows.filter((x) => x.id !== 'ohp').reduce((a, x) => a + x.cur, 0) : 0;
  return `<section class="card"><h2 class="card-h">Fuerza en los básicos <span>1RM estimado · 90 días</span></h2>
    <div class="str">${rows
      .map((x) => {
        const v = x.cur || x.all;
        const d = x.cur && x.prev ? x.cur - x.prev : 0;
        return `<button class="str-row" data-act="ex-open" data-id="${x.id}"><span class="str-n">${esc(x.e.n)}${x.cur ? '' : '<em>sin datos recientes</em>'}</span>
          <span class="str-v"><b>${W(v, 0)}</b>${d ? `<em class="delta ${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : '−'}${W(Math.abs(d), 0)}</em>` : ''}</span>
          ${bw ? `<span class="str-bw">${num(v / bw, 2)}× tu peso</span>` : ''}</button>`;
      })
      .join('')}</div>
    ${total ? `<p class="str-total">Total (sentadilla + banca + peso muerto): <b>${W(total, 0)}</b>${bw ? ` · ${num(total / bw, 2)}× tu peso` : ''}</p>` : ''}
  </section>`;
}

// Ejercicios con más mejora del 1RM estimado en el periodo
function progressList(from) {
  const out = [];
  const seen = new Set();
  for (const w of S.workouts) for (const ex of w.exercises) seen.add(ex.exId);
  for (const id of seen) {
    const e = exById(id);
    if (e.k !== 'wr') continue;
    const h = exHistory(id).filter((x) => x.w.start >= from);
    if (h.length < 2) continue;
    const best = (sets) => Math.max(0, ...sets.filter(isWork).map((s) => e1rm(s.w || 0, s.r || 0)));
    const first = best(h[0].sets);
    const top = Math.max(...h.map((x) => best(x.sets)));
    if (!first || top <= first) continue;
    out.push({ id, e, first, top, pct: (top / first - 1) * 100 });
  }
  if (!out.length) return '';
  out.sort((a, b) => b.pct - a.pct);
  return `<section class="card"><h2 class="card-h">Mayores avances <span>1RM estimado</span></h2>
    <div class="adv">${out
      .slice(0, 5)
      .map(
        (x) => `<button class="adv-row" data-act="ex-open" data-id="${esc(x.id)}"><span class="adv-n">${esc(x.e.n)}</span><span class="adv-v">${W(x.first, 0)} → <b>${W(x.top, 0)}</b></span><span class="delta up">+${num(x.pct, 1)}%</span></button>`
      )
      .join('')}</div></section>`;
}

function recentPRs() {
  const list = [];
  for (const [wid, prs] of prIndex()) {
    const w = S.workouts.find((x) => x.id === wid);
    if (!w) continue;
    for (const p of prs) list.push({ w, ...p });
  }
  if (!list.length)
    return `<section class="card"><h2 class="card-h">Récords recientes</h2><p class="muted">Cuando superes una marca (peso, 1RM estimado, repeticiones…) aparecerá aquí.</p></section>`;
  list.sort((a, b) => b.w.start - a.w.start);
  return `<section class="card"><h2 class="card-h">Récords recientes <span>${list.length} en total</span></h2>
    <div class="prs">${list
      .slice(0, 8)
      .map((p) => {
        const e = exById(p.exId);
        const s = p.w.exercises.find((x) => x.exId === p.exId)?.sets[p.i];
        return `<button class="pr-row" data-act="ex-open" data-id="${esc(p.exId)}"><span class="pr-ico">${ico('trophy')}</span><span class="pr-t"><strong>${esc(e.n)}</strong><span>${esc(s ? setText(s, e.k) : '')} · ${esc(
          p.kinds.map((k) => PR_LABEL[k]).join(', ')
        )}</span></span><span class="pr-d">${esc(cap(relDay(new Date(p.w.start))))}</span></button>`;
      })
      .join('')}</div></section>`;
}

A['pg-p'] = (el) => {
  st.p = el.dataset.p;
  nav.render();
};

// Dibuja las gráficas SVG tras pintar la pestaña
export function afterProgress() {
  drawBodyChart();
}
