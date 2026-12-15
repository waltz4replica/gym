// Gráficas: línea en SVG (dibujada al ancho real) y barras en HTML.
import { esc } from './util.js';

const charts = new WeakMap();
const chartRO = new ResizeObserver((entries) => {
  for (const e of entries) {
    if (!e.target.isConnected) {
      chartRO.unobserve(e.target);
      continue;
    }
    draw(e.target);
  }
});

// points: [{ x: número (ms), y: número, label?: texto del punto }]
// opts: { h, fmtY(v), fmtX(x), fmtTip(p), avg: [{x,y}] (línea de media), goal (línea horizontal) }
export function lineChart(el, points, opts = {}) {
  if (!el) return;
  charts.set(el, { points: points.filter((p) => Number.isFinite(p.y)), opts });
  el.classList.add('chart');
  chartRO.observe(el);
  draw(el);
}

function niceTicks(min, max, n = 4) {
  if (min === max) {
    const d = Math.abs(min) * 0.1 || 1;
    min -= d;
    max += d;
  }
  const span = max - min;
  const raw = span / n;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= n) || 10 * mag;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
  return { lo, hi, ticks };
}

function draw(el) {
  const c = charts.get(el);
  if (!c) return;
  const { points: pts, opts } = c;
  const W = el.clientWidth;
  if (!W) return;
  const H = opts.h || 190;
  if (!pts.length) {
    el.innerHTML = `<div class="chart-empty" style="height:${H}px">${esc(opts.empty || 'Sin datos todavía')}</div>`;
    return;
  }
  const fmtY = opts.fmtY || ((v) => String(Math.round(v)));
  const fmtX = opts.fmtX || ((x) => new Date(x).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }));
  const ys = pts.map((p) => p.y).concat(opts.avg ? opts.avg.map((p) => p.y) : []).concat(opts.goal != null ? [opts.goal] : []);
  const { lo, hi, ticks } = niceTicks(Math.min(...ys), Math.max(...ys));
  const labelW = Math.max(...ticks.map((t) => fmtY(t).length)) * 7 + 10;
  const L = Math.max(30, labelW),
    R = 14,
    T = 14,
    B = 26;
  const xs = pts.map((p) => p.x);
  let x0 = Math.min(...xs),
    x1 = Math.max(...xs);
  if (x0 === x1) {
    x0 -= 86400000 * 3;
    x1 += 86400000 * 3;
  }
  const sx = (x) => L + ((x - x0) / (x1 - x0)) * (W - L - R);
  const sy = (y) => T + (1 - (y - lo) / (hi - lo || 1)) * (H - T - B);
  const path = (arr) => arr.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join('');
  const line = path(pts);
  const area = `${line}L${sx(pts[pts.length - 1].x).toFixed(1)},${H - B}L${sx(pts[0].x).toFixed(1)},${H - B}Z`;
  // Etiquetas del eje X: primera, media y última (sin solaparse)
  const xl = [pts[0].x];
  if (pts.length > 2 && W > 300) xl.push(x0 + (x1 - x0) / 2);
  if (pts.length > 1) xl.push(pts[pts.length - 1].x);
  const grad = 'g' + Math.random().toString(36).slice(2, 7);
  const showDots = pts.length <= 40;
  el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.aria || 'Gráfica')}">
    <defs><linearGradient id="${grad}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--chart)" stop-opacity=".28"/><stop offset="1" stop-color="var(--chart)" stop-opacity="0"/></linearGradient></defs>
    ${ticks
      .map(
        (t) =>
          `<line class="ch-grid" x1="${L}" x2="${W - R}" y1="${sy(t).toFixed(1)}" y2="${sy(t).toFixed(1)}"/><text class="ch-ty" x="${L - 8}" y="${(sy(t) + 4).toFixed(1)}" text-anchor="end">${esc(fmtY(t))}</text>`
      )
      .join('')}
    ${xl
      .map((x, i) => `<text class="ch-tx" x="${sx(x).toFixed(1)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === xl.length - 1 ? 'end' : 'middle'}">${esc(fmtX(x))}</text>`)
      .join('')}
    ${opts.goal != null ? `<line class="ch-goal" x1="${L}" x2="${W - R}" y1="${sy(opts.goal).toFixed(1)}" y2="${sy(opts.goal).toFixed(1)}"/>` : ''}
    ${pts.length > 1 ? `<path d="${area}" fill="url(#${grad})"/>` : ''}
    ${opts.avg && opts.avg.length > 1 ? `<path class="ch-avg" d="${path(opts.avg)}"/>` : ''}
    <path class="ch-line" d="${line}"/>
    ${showDots ? pts.map((p) => `<circle class="ch-dot" cx="${sx(p.x).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="3.2"/>`).join('') : ''}
    <circle class="ch-last" cx="${sx(pts[pts.length - 1].x).toFixed(1)}" cy="${sy(pts[pts.length - 1].y).toFixed(1)}" r="5.5"/>
    <g class="ch-hover" style="display:none"><line class="ch-vline" y1="${T}" y2="${H - B}"/><circle class="ch-hdot" r="6"/></g>
  </svg><div class="ch-tip" hidden></div>`;
  const svg = el.querySelector('svg');
  const hover = svg.querySelector('.ch-hover');
  const tip = el.querySelector('.ch-tip');
  const fmtTip = opts.fmtTip || ((p) => `${fmtX(p.x)} · ${fmtY(p.y)}`);
  const show = (ev) => {
    const r = svg.getBoundingClientRect();
    const mx = ev.clientX - r.left;
    let best = pts[0],
      bd = Infinity;
    for (const p of pts) {
      const d = Math.abs(sx(p.x) - mx);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    const cx = sx(best.x),
      cy = sy(best.y);
    hover.style.display = '';
    hover.querySelector('line').setAttribute('x1', cx);
    hover.querySelector('line').setAttribute('x2', cx);
    hover.querySelector('circle').setAttribute('cx', cx);
    hover.querySelector('circle').setAttribute('cy', cy);
    tip.hidden = false;
    tip.textContent = fmtTip(best);
    const tw = tip.offsetWidth;
    tip.style.left = Math.min(Math.max(0, cx - tw / 2), W - tw) + 'px';
    tip.style.top = Math.max(0, cy - 44) + 'px';
  };
  const hide = () => {
    hover.style.display = 'none';
    tip.hidden = true;
  };
  svg.addEventListener('pointermove', show);
  svg.addEventListener('pointerdown', show);
  svg.addEventListener('pointerleave', hide);
}

// Barras verticales en HTML. items: [{ label, value, title?, hl? }]
export function bars(items, { fmt = (v) => String(v), h = 140, goal = null } = {}) {
  const max = Math.max(1, ...items.map((i) => i.value), goal || 0);
  const pct = (v) => ((v / max) * 100).toFixed(1);
  const top = Math.max(...items.map((i) => i.value));
  return `<div class="bars" style="--h:${h}px">
    <div class="bars-area">
      ${goal ? `<div class="bars-goal" style="bottom:${pct(goal)}%"><span>${esc(fmt(goal))}</span></div>` : ''}
      ${items
        .map(
          (i) =>
            `<div class="bar-col ${i.hl ? 'hl' : ''}" title="${esc(i.title || '')}"><div class="bar-fill ${i.value ? '' : 'zero'}" style="height:${pct(i.value)}%">${
              i.value && (items.length <= 8 || i.hl || i.value === top) ? `<span class="bar-v">${esc(fmt(i.value))}</span>` : ''
            }</div></div>`
        )
        .join('')}
    </div>
    <div class="bars-labels">${items.map((i) => `<span class="${i.hl ? 'hl' : ''}">${esc(i.label)}</span>`).join('')}</div>
  </div>`;
}

// Barras horizontales. items: [{ label, value, sub? }]
export function hbars(items, { fmt = (v) => String(v) } = {}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return `<div class="hbars">${items
    .map(
      (i) => `<div class="hbar"><span class="hbar-l">${esc(i.label)}</span>
      <div class="hbar-track"><div class="hbar-fill" style="width:${Math.max(2, (i.value / max) * 100).toFixed(1)}%"></div></div>
      <span class="hbar-v">${esc(fmt(i.value))}</span></div>`
    )
    .join('')}</div>`;
}
