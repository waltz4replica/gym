// Logros: hitos de constancia, volumen y fuerza.
import { S, workoutStats, isWork, prIndex, exById } from '../state.js';
import { ico } from '../ui.js';
import { esc, num, weekKey } from '../util.js';
import { progressSections } from './progress.js';
import { setSummaryExtra } from './workout.js';

// Métricas a partir de una lista de entrenos
function metrics(ws) {
  let vol = 0,
    early = 0,
    late = 0,
    heavy = 0,
    long = 0;
  const weeks = new Map();
  for (const w of ws) {
    const st = workoutStats(w);
    vol += st.vol;
    const h = new Date(w.start).getHours();
    if (h >= 5 && h < 8) early++;
    if (h >= 22 || h < 5) late++;
    if (st.dur >= 90 * 60000) long++;
    for (const ex of w.exercises) if (exById(ex.exId).k === 'wr') for (const s of ex.sets) if (isWork(s) && (s.w || 0) >= 100) heavy = Math.max(heavy, s.w);
    const k = weekKey(new Date(w.start));
    weeks.set(k, (weeks.get(k) || 0) + 1);
  }
  // Mejor racha de semanas cumpliendo el objetivo
  const goal = Math.max(1, S.settings.goal || 1);
  const keys = [...weeks.keys()].sort();
  let best = 0;
  if (keys.length) {
    const d = new Date(keys[0] + 'T00:00:00');
    const end = weekKey(new Date());
    let run = 0;
    while (weekKey(d) <= end) {
      if ((weeks.get(weekKey(d)) || 0) >= goal) best = Math.max(best, ++run);
      else run = 0;
      d.setDate(d.getDate() + 7);
    }
  }
  const maxWeek = Math.max(0, ...weeks.values());
  const ids = new Set(ws.map((w) => w.id));
  let prs = 0;
  for (const [id, list] of prIndex()) if (ids.has(id)) prs += list.length;
  return { n: ws.length, vol, early, late, heavy, long, best, maxWeek, prs };
}

const LIST = [
  { id: 'w1', t: 'Primer paso', d: 'Completa tu primer entreno', icon: 'play', v: (m) => m.n, goal: 1 },
  { id: 'w10', t: 'Cogiendo ritmo', d: '10 entrenos', icon: 'dumbbell', v: (m) => m.n, goal: 10 },
  { id: 'w25', t: 'Habitual', d: '25 entrenos', icon: 'dumbbell', v: (m) => m.n, goal: 25 },
  { id: 'w50', t: 'Medio centenar', d: '50 entrenos', icon: 'dumbbell', v: (m) => m.n, goal: 50 },
  { id: 'w100', t: 'Centurión', d: '100 entrenos', icon: 'dumbbell', v: (m) => m.n, goal: 100 },
  { id: 's4', t: 'Un mes en serio', d: '4 semanas seguidas cumpliendo tu objetivo', icon: 'flame', v: (m) => m.best, goal: 4 },
  { id: 's12', t: 'Imparable', d: '12 semanas seguidas cumpliendo tu objetivo', icon: 'flame', v: (m) => m.best, goal: 12 },
  { id: 'wk5', t: 'Semana intensa', d: '5 entrenos en una misma semana', icon: 'bolt', v: (m) => m.maxWeek, goal: 5 },
  { id: 'v10', t: '10 toneladas', d: 'Levanta 10.000 kg en total', icon: 'chart', v: (m) => m.vol / 1000, goal: 10 },
  { id: 'v100', t: '100 toneladas', d: 'Levanta 100.000 kg en total', icon: 'chart', v: (m) => m.vol / 1000, goal: 100 },
  { id: 'v500', t: 'Grúa humana', d: 'Levanta 500.000 kg en total', icon: 'chart', v: (m) => m.vol / 1000, goal: 500 },
  { id: 'pr1', t: 'Primer récord', d: 'Supera una de tus marcas', icon: 'trophy', v: (m) => m.prs, goal: 1 },
  { id: 'pr25', t: 'Coleccionista', d: '25 récords personales', icon: 'trophy', v: (m) => m.prs, goal: 25 },
  { id: 'h100', t: 'Club de los 100', d: 'Una serie con 100 kg o más', icon: 'plate', v: (m) => (m.heavy >= 100 ? 1 : 0), goal: 1 },
  { id: 'early', t: 'Madrugador', d: 'Entrena entre las 5:00 y las 8:00', icon: 'clock', v: (m) => m.early, goal: 1 },
  { id: 'late', t: 'Búho', d: 'Entrena entre las 22:00 y las 5:00', icon: 'clock', v: (m) => m.late, goal: 1 },
  { id: 'long', t: 'Maratón de hierro', d: 'Un entreno de 90 minutos o más', icon: 'target', v: (m) => m.long, goal: 1 },
];

const earned = (m) => new Set(LIST.filter((a) => a.v(m) >= a.goal).map((a) => a.id));

const tile = (a, m, on) => {
  const v = Math.min(a.goal, a.v(m));
  return `<div class="ach-i ${on ? 'on' : ''}"><span class="ach-ico">${ico(a.icon)}</span><strong>${esc(a.t)}</strong><span>${esc(a.d)}</span>${
    on ? '' : `<span class="ach-bar"><i style="width:${((v / a.goal) * 100).toFixed(0)}%"></i></span><em>${num(v, a.id.startsWith('v') ? 1 : 0)} / ${num(a.goal, 0)}</em>`
  }</div>`;
};

progressSections.push(() => {
  const m = metrics(S.workouts);
  const got = earned(m);
  const won = LIST.filter((a) => got.has(a.id));
  const next = LIST.filter((a) => !got.has(a.id))
    .map((a) => ({ a, p: Math.min(1, a.v(m) / a.goal) }))
    .sort((x, y) => y.p - x.p)
    .slice(0, 3);
  return `<section class="card"><h2 class="card-h">Logros <span>${got.size} de ${LIST.length}</span></h2>
    ${won.length ? `<div class="medals">${won.map((a) => `<span class="medal" title="${esc(a.d)}">${ico(a.icon)}<b>${esc(a.t)}</b></span>`).join('')}</div>` : ''}
    ${next.length ? `<h3 class="ach-h">Lo próximo</h3><div class="ach">${next.map(({ a }) => tile(a, m, false)).join('')}</div>` : ''}
    <details class="ach-all"><summary>Ver todos los logros</summary><div class="ach">${LIST.map((a) => tile(a, m, got.has(a.id))).join('')}</div></details>
  </section>`;
});

// Logros desbloqueados con el entreno recién terminado
setSummaryExtra((w) => {
  const before = earned(metrics(S.workouts.filter((x) => x.id !== w.id)));
  const now = earned(metrics(S.workouts));
  const fresh = LIST.filter((a) => now.has(a.id) && !before.has(a.id));
  if (!fresh.length) return '';
  return `<section class="sum-ach">${fresh.map((a) => `<div class="ach-i on"><span class="ach-ico">${ico(a.icon)}</span><strong>¡Logro: ${esc(a.t)}!</strong><span>${esc(a.d)}</span></div>`).join('')}</section>`;
});
