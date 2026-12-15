// Peso corporal y medidas: formulario y sección de Progreso.
import { A, I, nav } from '../actions.js';
import { S, saveBody, deleteBody, bodySorted, newId } from '../state.js';
import { ico, openSheet, closeSheet, toast, confirmDanger, unit, wInput, Wn } from '../ui.js';
import { lineChart } from '../charts.js';
import { esc, num, parseNum, fromUnit, toUnit, today, parseDate, fmtDateShort, fmtDateMed, cap, daysBetween, dateStr } from '../util.js';

const FIELDS = [
  ['fat', '% grasa', '%'],
  ['waist', 'Cintura', 'cm'],
  ['chest', 'Pecho', 'cm'],
  ['arm', 'Brazo', 'cm'],
  ['thigh', 'Muslo', 'cm'],
];

let form = null;
export function openBody(entry) {
  form = entry ? { ...entry } : { id: newId(), date: today(), kg: lastWeight() ?? null, isNew: true };
  openSheet({
    id: 'body',
    title: form.isNew ? 'Registrar peso' : 'Editar registro',
    body: () => `<form class="form" onsubmit="return false">
      <div class="body-main">
        <label class="lbl">Peso (${unit()})<input id="b-kg" class="field big-in" type="text" inputmode="decimal" value="${esc(form.kg != null ? wInput(form.kg) : '')}" placeholder="0" data-in="b-f" data-f="kg" autocomplete="off" autofocus></label>
        <label class="lbl">Fecha<input id="b-date" class="field" type="date" value="${esc(form.date)}" max="${today()}" data-in="b-f" data-f="date"></label>
      </div>
      <details class="body-more" ${FIELDS.some(([k]) => form[k] != null) ? 'open' : ''}><summary>Medidas (opcional)</summary>
        <div class="body-grid">${FIELDS.map(
          ([k, l, u]) => `<label class="lbl">${l} (${u})<input id="b-${k}" class="field" type="text" inputmode="decimal" value="${esc(form[k] != null ? String(form[k]).replace('.', ',') : '')}" data-in="b-f" data-f="${k}" autocomplete="off"></label>`
        ).join('')}</div>
      </details>
      ${form.isNew ? '' : `<button type="button" class="btn block danger-ghost" data-act="b-del">${ico('trash')} Eliminar registro</button>`}
    </form>`,
    foot: () => `<button class="btn primary block" data-act="b-save">Guardar</button>`,
  });
}
const lastWeight = () => {
  const b = bodySorted().filter((x) => x.kg);
  return b.length ? b[b.length - 1].kg : null;
};

I['b-f'] = (el) => {
  const f = el.dataset.f;
  if (f === 'date') form.date = el.value;
  else if (f === 'kg') form.kg = fromUnit(parseNum(el.value), unit());
  else form[f] = parseNum(el.value);
};
A['b-save'] = () => {
  if (!form) return;
  if (!form.kg && !FIELDS.some(([k]) => form[k] != null)) {
    toast('Escribe tu peso o alguna medida');
    return;
  }
  if (!form.date) form.date = today();
  const e = { id: form.id, date: form.date, t: form.t || Date.now() };
  if (form.kg) e.kg = Math.round(form.kg * 1000) / 1000;
  for (const [k] of FIELDS) if (form[k] != null) e[k] = form[k];
  saveBody(e);
  closeSheet('body', true);
  nav.render();
  toast('Registro guardado');
};
A['b-del'] = async () => {
  if (!(await confirmDanger('¿Eliminar registro?', 'Se borrará este registro de peso y medidas.'))) return;
  const b = deleteBody(form.id);
  closeSheet('body', true);
  nav.render();
  toast('Registro eliminado', {
    action: 'Deshacer',
    onAction: () => {
      if (b) saveBody(b);
      nav.render();
    },
  });
};
A['b-new'] = () => openBody(null);
A['b-open'] = (el) => {
  const b = S.body.find((x) => x.id === el.dataset.id);
  if (b) openBody(b);
};
A['b-all'] = () => {
  bodyAll = true;
  nav.render();
};
let bodyAll = false;
let metric = 'kg';
export const latestBodyKg = () => lastWeight();
const METRIC_LABEL = { kg: 'Peso', fat: '% grasa', waist: 'Cintura', chest: 'Pecho', arm: 'Brazo', thigh: 'Muslo' };
const metricsWithData = () => Object.keys(METRIC_LABEL).filter((k) => S.body.filter((b) => b[k] != null).length >= 2);
A['b-metric'] = (el) => {
  metric = el.dataset.k;
  document.querySelectorAll('[data-act="b-metric"]').forEach((b) => b.classList.toggle('on', b.dataset.k === metric));
  drawBodyChart();
};

// ---------------------------------------------------------------- Sección de Progreso
export function bodySection() {
  const all = bodySorted();
  const ws = all.filter((b) => b.kg);
  const head = `<div class="card-h"><h2>Peso corporal</h2><button class="btn sm soft" data-act="b-new">${ico('plus')} Registrar</button></div>`;
  if (!all.length)
    return `<section class="card body-card">${head}<p class="muted">Registra tu peso de vez en cuando (mejor en ayunas y a la misma hora) para ver su tendencia junto a tus entrenos.</p></section>`;
  let stats = '';
  if (ws.length) {
    const last = ws[ws.length - 1];
    const ref = [...ws].reverse().find((b) => daysBetween(parseDate(b.date), parseDate(last.date)) >= 28);
    const first = ws[0];
    const diff = (a, b) => {
      const d = toUnit(a.kg - b.kg, unit());
      return `${d > 0 ? '+' : d < 0 ? '−' : ''}${num(Math.abs(d), 1)} ${unit()}`;
    };
    stats = `<div class="body-stats">
      <div><b>${Wn(last.kg, 1)}<small> ${unit()}</small></b><span>${esc(cap(fmtDateMed(parseDate(last.date))))}</span></div>
      ${ref ? `<div><b>${diff(last, ref)}</b><span>En 4 semanas</span></div>` : ''}
      ${ws.length > 1 && first !== ref ? `<div><b>${diff(last, first)}</b><span>Desde el inicio</span></div>` : ''}
    </div>`;
  }
  const rows = [...all].reverse().slice(0, bodyAll ? 500 : 5);
  return `<section class="card body-card">${head}${stats}
    ${(() => {
      const ms = metricsWithData();
      if (!ms.length) return '';
      if (!ms.includes(metric)) metric = ms[0];
      return `${ms.length > 1 ? `<div class="seg wrap-x">${ms.map((k) => `<button class="${k === metric ? 'on' : ''}" data-act="b-metric" data-k="${k}">${METRIC_LABEL[k]}</button>`).join('')}</div>` : ''}<div id="body-chart"></div>`;
    })()}
    <div class="body-list">${rows
      .map(
        (b) => `<button class="body-row" data-act="b-open" data-id="${esc(b.id)}"><span>${esc(cap(fmtDateMed(parseDate(b.date))))}</span><span class="body-v">${b.kg ? `${Wn(b.kg, 1)} ${unit()}` : ''}${
          FIELDS.filter(([k]) => b[k] != null)
            .map(([k, l, u]) => ` · ${l.replace('% grasa', 'grasa')} ${num(b[k], 1)}${u === '%' ? '%' : ' ' + u}`)
            .join('')
        }</span>${ico('right', 'row-chev')}</button>`
      )
      .join('')}</div>
    ${all.length > rows.length ? `<button class="btn sm ghost block" data-act="b-all">Ver los ${all.length} registros</button>` : ''}
  </section>`;
}

export function drawBodyChart() {
  const el = document.getElementById('body-chart');
  if (!el) return;
  const k = metric;
  const u = k === 'kg' ? unit() : k === 'fat' ? '%' : 'cm';
  const ws = bodySorted().filter((b) => b[k] != null);
  const pts = ws.map((b) => ({ x: parseDate(b.date).getTime() + 12 * 3600000, y: k === 'kg' ? toUnit(b.kg, unit()) : b[k] }));
  // Media móvil de 7 registros para ver la tendencia
  const avg = pts.length >= 5 ? pts.map((p, i) => ({ x: p.x, y: pts.slice(Math.max(0, i - 6), i + 1).reduce((a, q) => a + q.y, 0) / Math.min(i + 1, 7) })) : null;
  lineChart(el, pts, {
    h: 180,
    avg,
    fmtY: (v) => num(v, 1),
    fmtX: (x) => fmtDateShort(new Date(x)),
    fmtTip: (p) => `${fmtDateShort(new Date(p.x))} · ${num(p.y, 1)} ${u}`,
    aria: `Evolución: ${METRIC_LABEL[k]}`,
  });
}
export const bodyToday = () => S.body.some((b) => b.date === dateStr(new Date()));
