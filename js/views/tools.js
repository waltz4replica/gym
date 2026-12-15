// Herramientas: calculadora de discos, 1RM y calentamiento.
import { A, I } from '../actions.js';
import { S, exById, lastSession, saveSettings, touchCurrent } from '../state.js';
import { ico, openSheet, refreshSheet, unit, toast } from '../ui.js';
import { esc, num, parseNum, e1rm, roundTo, toUnit } from '../util.js';
import { homeSections } from './home.js';
import { openBody } from './body.js';
import { draft, isLive, paintCard, blankSet } from './workout.js';

// ---------------------------------------------------------------- Discos
const isLb = () => unit() === 'lb';
export const barW = () => (isLb() ? S.settings.barLb : S.settings.barKg);
export const platesAvail = () => [...(isLb() ? S.settings.platesLb : S.settings.platesKg)].sort((a, b) => b - a);

// Colores de discos de competición según su peso
const PLATE = {
  kg: { 25: '#d7263d', 20: '#1f5bd8', 15: '#f2b705', 10: '#1f9d55', 5: '#f1f1f1', 2.5: '#d7263d', 2: '#1f5bd8', 1.5: '#f2b705', 1.25: '#a7adb5', 1: '#1f9d55', 0.5: '#f1f1f1' },
  lb: { 55: '#d7263d', 45: '#1f5bd8', 35: '#f2b705', 25: '#1f9d55', 10: '#f1f1f1', 5: '#3a3f47', 2.5: '#a7adb5' },
};
const plateColor = (p) => PLATE[isLb() ? 'lb' : 'kg'][p] || '#5d6470';
const plateSize = (p) => {
  const max = isLb() ? 45 : 20;
  const r = p / max;
  return { h: r >= 0.5 ? 100 : Math.max(36, 40 + r * 90), w: Math.max(7, Math.min(22, 6 + r * 13)) };
};

// Reparto greedy de discos por lado
export function loadBar(target, bar = barW(), plates = platesAvail()) {
  const per = (target - bar) / 2;
  if (!(per > 0)) return { side: [], loaded: Math.max(bar, 0), exact: Math.abs(target - bar) < 1e-6, per: 0 };
  let rem = per;
  const side = [];
  for (const p of plates)
    while (rem >= p - 1e-9) {
      side.push(p);
      rem -= p;
      if (side.length > 40) break;
    }
  return { side, loaded: bar + 2 * (per - rem), exact: rem < 1e-6, per };
}

export const plateSideTxt = (side) => (side.length ? side.map((p) => num(p, 2)).join(' + ') : 'solo la barra');

export function barbellSvg(side) {
  const plates = side
    .map((p) => {
      const { h, w } = plateSize(p);
      const c = plateColor(p);
      const light = ['#f1f1f1', '#f2b705', '#a7adb5'].includes(c);
      const big = p >= (isLb() ? 10 : 5);
      return `<span class="plate" style="--c:${c};--h:${h}%;--w:${w}px;color:${light ? '#14161a' : '#fff'}" title="${num(p, 2)}">${big ? `<b>${num(p, 2)}</b>` : ''}</span>`;
    })
    .join('');
  return `<div class="barbell" aria-hidden="true"><span class="bb-shaft"></span><span class="bb-collar"></span>${plates}<span class="bb-sleeve"></span></div>`;
}

const pl = { w: null };
export function openPlates(w) {
  pl.w = w ?? pl.w ?? (isLb() ? 135 : 60);
  openSheet({
    id: 'plates',
    title: 'Calculadora de discos',
    body: platesBody,
  });
}
function platesBody() {
  const r = loadBar(pl.w || 0);
  const bars = isLb() ? [45, 35, 15, 0] : [20, 15, 10, 0];
  return `<div class="tool">
    <div class="tool-in">
      <button class="icon-btn lg" data-act="pl-step" data-d="-1" aria-label="Menos peso">${ico('minus')}</button>
      <label class="tool-big"><input id="pl-w" class="field big-in" type="text" inputmode="decimal" value="${pl.w != null ? String(pl.w).replace('.', ',') : ''}" data-in="pl-w" aria-label="Peso total" autocomplete="off"><span>${unit()} en total</span></label>
      <button class="icon-btn lg" data-act="pl-step" data-d="1" aria-label="Más peso">${ico('plus')}</button>
    </div>
    <div class="lbl">Barra<div class="seg">${bars.map((b) => `<button class="${barW() === b ? 'on' : ''}" data-act="pl-bar" data-b="${b}">${b ? `${b} ${unit()}` : 'Sin barra'}</button>`).join('')}</div></div>
    <div id="pl-out">${platesOut(r)}</div>
    <p class="muted small-note">Los discos disponibles se cambian en Ajustes.</p>
  </div>`;
}
function platesOut(r) {
  if (!pl.w) return '';
  if (pl.w < barW()) return `<p class="tool-warn">El peso es menor que la barra (${num(barW(), 2)} ${unit()}).</p>`;
  return `<div class="card pl-card">
    <p class="pl-side">Por lado: <strong>${esc(plateSideTxt(r.side))}</strong></p>
    ${barbellSvg(r.side)}
    ${r.exact ? '' : `<p class="tool-warn">Con tus discos no sale exacto: lo más cercano es <b>${num(r.loaded, 2)} ${unit()}</b>.</p>`}
  </div>`;
}
I['pl-w'] = (el) => {
  pl.w = parseNum(el.value);
  const o = document.getElementById('pl-out');
  if (o) o.innerHTML = platesOut(loadBar(pl.w || 0));
};
A['pl-step'] = (el) => {
  const step = (S.settings.step || 2.5) * 2;
  pl.w = Math.max(0, roundTo((pl.w || 0) + step * +el.dataset.d, step / 2));
  refreshSheet('plates');
};
A['pl-bar'] = (el) => {
  const b = +el.dataset.b;
  saveSettings({ [isLb() ? 'barLb' : 'barKg']: b });
  refreshSheet('plates');
};

// ---------------------------------------------------------------- 1RM
const rm = { w: null, r: null };
export function openOneRM() {
  openSheet({
    id: 'orm',
    title: 'Calculadora de 1RM',
    body: () => `<div class="tool">
      <p class="muted">Estima tu repetición máxima a partir de una serie (fórmula de Epley). Es más fiable con series de 10 repeticiones o menos.</p>
      <div class="tool-2">
        <label class="lbl">Peso (${unit()})<input id="rm-w" class="field big-in" type="text" inputmode="decimal" value="${rm.w != null ? String(rm.w).replace('.', ',') : ''}" data-in="rm" data-f="w" autocomplete="off"></label>
        <label class="lbl">Repeticiones<input id="rm-r" class="field big-in" type="text" inputmode="numeric" value="${rm.r ?? ''}" data-in="rm" data-f="r" autocomplete="off"></label>
      </div>
      <div id="rm-out">${rmOut()}</div>
    </div>`,
  });
}
function rmOut() {
  if (!rm.w || !rm.r) return '';
  const orm = e1rm(rm.w, rm.r);
  const rows = [100, 95, 90, 85, 80, 75, 70, 65, 60, 50];
  return `<div class="card rm-res"><span>1RM estimado</span><strong>${num(orm, 1)} ${unit()}</strong></div>
    <table class="rm-table"><thead><tr><th>% del 1RM</th><th>Peso</th><th>Reps aprox.</th></tr></thead><tbody>
    ${rows
      .map((p) => {
        const w = (orm * p) / 100;
        const reps = p === 100 ? 1 : Math.max(1, Math.round(30 * (100 / p - 1)));
        return `<tr><td>${p}%</td><td>${num(w, 1)} ${unit()}</td><td>${reps}</td></tr>`;
      })
      .join('')}</tbody></table>`;
}
I['rm'] = (el) => {
  const v = parseNum(el.value);
  if (el.dataset.f === 'w') rm.w = v;
  else rm.r = v == null ? null : Math.round(v);
  const o = document.getElementById('rm-out');
  if (o) o.innerHTML = rmOut();
};

// ---------------------------------------------------------------- Calentamiento
// Series de aproximación hasta el peso de trabajo
export function warmupSets(work, { barbell = true } = {}) {
  const step = S.settings.step || 2.5;
  const bar = barbell ? barW() : 0;
  const min = barbell ? bar : step * 2;
  if (!work || work <= min) return [];
  const scheme = [
    [0, 10],
    [0.4, 8],
    [0.6, 5],
    [0.8, 3],
  ];
  if (work >= bar * 3 && barbell) scheme.push([0.9, 1]);
  const out = [];
  for (const [p, r] of scheme) {
    let w = p === 0 ? min : Math.max(min, roundTo(work * p, step));
    if (w >= work - 1e-9) continue;
    if (out.length && w <= out[out.length - 1].w) continue;
    out.push({ w, r });
  }
  return out;
}
const wu = { w: null };
export function openWarmup() {
  openSheet({
    id: 'wu',
    title: 'Calentamiento',
    body: () => `<div class="tool">
      <p class="muted">Series de aproximación para llegar a tu peso de trabajo sin cansarte.</p>
      <label class="lbl">Peso de trabajo (${unit()})<input id="wu-w" class="field big-in" type="text" inputmode="decimal" value="${wu.w != null ? String(wu.w).replace('.', ',') : ''}" data-in="wu" autocomplete="off"></label>
      <div id="wu-out">${wuOut()}</div>
    </div>`,
  });
}
function wuOut() {
  if (!wu.w) return '';
  const sets = warmupSets(wu.w);
  if (!sets.length) return `<p class="muted">Con este peso no hace falta calentamiento con carga: unas series con la barra bastan.</p>`;
  return `<ol class="wu-list">${sets
    .map((s, i) => `<li><span class="wd-n">${i + 1}</span><span><b>${num(s.w, 2)} ${unit()}</b> × ${s.r}</span><span class="muted">${esc(plateSideTxt(loadBar(s.w).side))}</span></li>`)
    .join('')}<li class="wu-work"><span class="wd-n">${ico('bolt')}</span><span><b>${num(wu.w, 2)} ${unit()}</b> series de trabajo</span><span class="muted">${esc(plateSideTxt(loadBar(wu.w).side))}</span></li></ol>`;
}
I['wu'] = (el) => {
  wu.w = parseNum(el.value);
  const o = document.getElementById('wu-out');
  if (o) o.innerHTML = wuOut();
};

// Añade series de calentamiento a un ejercicio del entreno (en kg internos)
export function addWarmupTo(ex) {
  const e = exById(ex.exId);
  const d = draft();
  const firstWork = ex.sets.find((s) => s.type !== 'w');
  let w = firstWork?.w;
  if (w == null) {
    const prev = lastSession(ex.exId, d.start, d.id);
    const ps = prev?.sets.filter((s) => s.type !== 'w') || [];
    w = ps.length ? Math.max(...ps.map((s) => s.w || 0)) : null;
  }
  if (!w) {
    toast('Escribe primero el peso de tu primera serie');
    return;
  }
  const lb = isLb();
  const toU = (kg) => (lb ? kg * 2.2046226218 : kg);
  const fromU = (v) => (lb ? v / 2.2046226218 : v);
  const sets = warmupSets(toU(w), { barbell: e.e === 'Barra' || e.e === 'Barra Z' });
  if (!sets.length) {
    toast('Con este peso no hace falta calentamiento con carga');
    return;
  }
  ex.sets = ex.sets.filter((s) => s.type !== 'w' || s.done);
  const ws = sets.map((s) => ({ ...blankSet('w'), w: fromU(s.w), r: s.r }));
  const firstIdx = ex.sets.findIndex((s) => s.type !== 'w');
  ex.sets.splice(firstIdx < 0 ? 0 : firstIdx, 0, ...ws);
  if (isLive()) touchCurrent();
  paintCard(ex.k);
  toast(ws.length === 1 ? '1 serie de calentamiento añadida' : `${ws.length} series de calentamiento añadidas`);
}

// ---------------------------------------------------------------- Inicio
homeSections.push(
  () => `<section class="sec"><h2 class="sec-h">Herramientas</h2><div class="tools">
  <button class="tool-tile" data-act="t-plates">${ico('plate')}<span>Discos</span></button>
  <button class="tool-tile" data-act="t-orm">${ico('calc')}<span>1RM</span></button>
  <button class="tool-tile" data-act="t-wu">${ico('bolt')}<span>Calentar</span></button>
  <button class="tool-tile" data-act="t-body">${ico('scale')}<span>Peso</span></button>
</div></section>`
);
A['t-plates'] = () => openPlates();
A['t-orm'] = () => openOneRM();
A['t-wu'] = () => openWarmup();
A['t-body'] = () => openBody(null);

// Desde el menú de un ejercicio del entreno
const exOf = (el) => draft()?.exercises.find((x) => x.k === el.dataset.k);
A['wk-warmup'] = (el) => {
  const ex = exOf(el);
  if (ex) addWarmupTo(ex);
};
A['wk-plates'] = (el) => {
  const ex = exOf(el);
  if (!ex) return;
  const d = draft();
  const cur = ex.sets.filter((s) => s.type !== 'w' && s.w != null).map((s) => s.w);
  const prev = lastSession(ex.exId, d.start, d.id)?.sets.filter((s) => s.type !== 'w' && s.w).map((s) => s.w) || [];
  const kg = cur.length ? Math.max(...cur) : prev.length ? Math.max(...prev) : null;
  openPlates(kg != null ? Math.round(toUnit(kg, unit()) * 100) / 100 : null);
};
