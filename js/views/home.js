// Pestaña Inicio: entreno en curso, semana actual y últimos entrenos.
import { A } from '../actions.js';
import { S, weeksMap, workoutStats, trainedDays } from '../state.js';
import { ico, volTxt } from '../ui.js';
import { esc, cap, fmtDay, fmtClock, dateStr, weekStart, addDays, weekKey } from '../util.js';
import { startWorkout, openLive } from './workout.js';
import { workoutCard } from './history.js';

// Otras partes de la app pueden añadir secciones a Inicio
export const homeSections = [];

export function renderHome() {
  const now = new Date();
  const c = S.current;
  const hero = c
    ? `<button class="live-card" data-act="wk-resume">
        <span class="live-l"><span class="wk-live-dot"></span> Entreno en curso</span>
        <strong>${esc(c.name)}</strong>
        <span class="live-m"><span class="wk-elapsed">${fmtClock((Date.now() - c.start) / 1000)}</span> · ${c.exercises.length} ${c.exercises.length === 1 ? 'ejercicio' : 'ejercicios'}</span>
        <span class="btn primary">Continuar ${ico('right')}</span>
      </button>`
    : `<button class="start-card" data-act="wk-start">
        <span class="start-ico">${ico('play')}</span>
        <span><strong>Empezar entreno</strong><span>Entreno libre: añade ejercicios sobre la marcha</span></span>
      </button>`;
  return `<header class="home-h">
      <div><p class="home-date">${esc(cap(fmtDay(now)))}</p><h1>${greeting(now)}</h1></div>
      <button class="icon-btn lg" data-act="settings" aria-label="Ajustes">${ico('gear')}</button>
    </header>
    ${hero}
    ${weekCard()}
    ${homeSections.map((f) => f()).join('')}
    ${recent()}`;
}

const greeting = (d) => {
  const h = d.getHours();
  return h < 6 ? 'Buenas noches' : h < 14 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches';
};

function weekCard() {
  const start = weekStart(new Date());
  const days = trainedDays();
  const todayS = dateStr(new Date());
  const ws = weeksMap().get(weekKey(new Date())) || [];
  const goal = S.settings.goal || 3;
  const vol = ws.reduce((a, w) => a + workoutStats(w).vol, 0);
  const dots = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
    .map((l, i) => {
      const ds = dateStr(addDays(start, i));
      return `<span class="wday ${days.get(ds) ? 'on' : ''} ${ds === todayS ? 'today' : ''} ${ds > todayS ? 'future' : ''}"><i>${l}</i></span>`;
    })
    .join('');
  return `<section class="card week">
    <div class="week-h"><h2>Esta semana</h2><span class="week-c"><b>${ws.length}</b> de ${goal} entrenos</span></div>
    <div class="week-dots">${dots}</div>
    <div class="week-bar"><div style="width:${Math.min(100, (ws.length / goal) * 100)}%"></div></div>
    ${ws.length ? `<p class="week-m">${volTxt(vol)} levantados esta semana</p>` : ''}
  </section>`;
}

function recent() {
  if (!S.workouts.length)
    return `<section class="sec"><h2 class="sec-h">Últimos entrenos</h2><div class="empty small">${ico('calendar', 'empty-ico')}<p>Aún no has registrado ningún entreno. ¡El primero es el más importante!</p></div></section>`;
  return `<section class="sec"><div class="sec-hr"><h2 class="sec-h">Últimos entrenos</h2><button class="link" data-act="go" data-tab="history">Ver todo</button></div>
    ${S.workouts.slice(0, 3).map(workoutCard).join('')}</section>`;
}

A['wk-start'] = () => startWorkout();
A['wk-resume'] = () => openLive();
