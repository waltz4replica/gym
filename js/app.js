// Arranque de la app, navegación por pestañas y delegación de eventos.
import { A, I, C, nav, tickers } from './actions.js';
import { S, hydrate } from './state.js';
import { initStore, Store } from './store.js';
import { ico, toast, closeSheet, isOpen, topSheet } from './ui.js';
import { esc, fmtClock } from './util.js';
import { renderHome } from './views/home.js';
import { renderHistory, openWorkout } from './views/history.js';
import { renderExercises, openExercise } from './views/exercises.js';
import { renderProgress, afterProgress } from './views/progress.js';
import { openLive, startWorkout, resumeRest } from './views/workout.js';
import './views/routines.js';
import './views/tools.js';
import './views/settings.js';
import './views/goals.js';
import './views/achievements.js';

const TABS = [
  { id: 'home', label: 'Inicio', icon: 'home', render: renderHome },
  { id: 'history', label: 'Historial', icon: 'calendar', render: renderHistory },
  { id: 'exercises', label: 'Ejercicios', icon: 'dumbbell', render: renderExercises },
  { id: 'progress', label: 'Progreso', icon: 'chart', render: renderProgress },
];

const view = () => document.getElementById('view');

let pendingExternal = null;
function render() {
  if (pendingExternal && !document.querySelector('.sheet-wrap')) {
    const d = pendingExternal;
    pendingExternal = null;
    hydrate(d);
  }
  const tab = TABS.find((t) => t.id === nav.tab) || TABS[0];
  const v = view();
  const y = window.scrollY;
  v.innerHTML = tab.render();
  v.dataset.tab = tab.id;
  window.scrollTo(0, y);
  document.querySelectorAll('.tabbar button').forEach((b) => b.setAttribute('aria-current', b.dataset.tab === tab.id ? 'page' : 'false'));
  renderMini();
  nav.after?.(tab.id);
}

function go(tab) {
  if (!TABS.some((t) => t.id === tab)) tab = 'home';
  const changed = nav.tab !== tab;
  nav.tab = tab;
  try {
    const h = tab === 'home' ? '' : '#' + tab;
    if (location.hash !== h) history.replaceState(history.state, '', h || location.pathname + location.search);
  } catch {}
  render();
  if (changed) window.scrollTo(0, 0);
}

// Barra flotante del entreno en curso
function renderMini() {
  const m = document.getElementById('mini');
  if (!S.current || isOpen('wk')) {
    m.hidden = true;
    document.body.classList.remove('has-mini');
    return;
  }
  m.hidden = false;
  document.body.classList.add('has-mini');
  m.innerHTML = `<button class="mini" data-act="wk-resume">
    <span class="wk-live-dot"></span>
    <span class="mini-t"><strong>${esc(S.current.name)}</strong><span class="wk-elapsed">${fmtClock((Date.now() - S.current.start) / 1000)}</span></span>
    <span class="mini-rest"></span>
    ${ico('up')}
  </button>`;
}

nav.render = render;
nav.after = (tab) => {
  if (tab === 'progress') requestAnimationFrame(afterProgress);
};
nav.go = go;
nav.mini = renderMini;

A['go'] = (el) => go(el.dataset.tab);
A['sheet-close'] = () => {
  closeSheet();
  renderMini();
};

// ---------------------------------------------------------------- Eventos
function bind() {
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const fn = A[el.dataset.act];
    if (fn) {
      ev.preventDefault();
      try {
        const r = fn(el, ev);
        if (r && r.catch) r.catch(report);
      } catch (e) {
        report(e);
      }
    }
  });
  document.addEventListener('input', (ev) => {
    const el = ev.target.closest('[data-in]');
    if (el && I[el.dataset.in]) {
      try {
        I[el.dataset.in](el, ev);
      } catch (e) {
        report(e);
      }
    }
  });
  document.addEventListener('change', (ev) => {
    const el = ev.target;
    const name = el.dataset.ch || el.dataset.in;
    const fn = el.dataset.ch ? C[el.dataset.ch] : C[el.dataset.in];
    if (name && fn) {
      try {
        fn(el, ev);
      } catch (e) {
        report(e);
      }
    }
  });
  // Al tocar un campo numérico se selecciona su contenido para reescribirlo rápido
  document.addEventListener('focusin', (ev) => {
    const el = ev.target;
    if (el.classList?.contains('set-in')) setTimeout(() => el.select?.(), 0);
  });
  // Intro en un campo de serie salta al siguiente
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && topSheet() && !document.querySelector('.dialog-wrap')) {
      closeSheet();
      renderMini();
    }
    if (ev.key === 'Enter' && ev.target.classList?.contains('set-in')) {
      ev.preventDefault();
      const all = [...document.querySelectorAll('.set-in')];
      const i = all.indexOf(ev.target);
      if (all[i + 1]) all[i + 1].focus();
      else ev.target.blur();
    }
  });
  window.addEventListener('hashchange', () => {
    const h = location.hash.slice(1);
    if (TABS.some((t) => t.id === h) && h !== nav.tab) go(h);
  });
  const flush = () => Store.flush();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
    else tick();
  });
  window.addEventListener('pagehide', flush);
  window.addEventListener('beforeunload', (e) => {
    flush();
    if (Store.mode === 'cloud' && Store.pending() > 0) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
}

function report(e) {
  console.error(e);
  toast('Algo ha fallado. Inténtalo de nuevo.', { error: true });
}

// Reloj: actualiza los contadores visibles cada segundo
function tick() {
  if (S.current) {
    const t = fmtClock((Date.now() - S.current.start) / 1000);
    document.querySelectorAll('.wk-elapsed').forEach((el) => (el.textContent = t));
  }
  tickers.forEach((f) => f());
}

function tabbar() {
  document.getElementById('tabbar').innerHTML = TABS.map(
    (t) => `<button data-act="go" data-tab="${t.id}" aria-current="${t.id === nav.tab ? 'page' : 'false'}">${ico(t.icon)}<span>${t.label}</span></button>`
  ).join('');
}

// ---------------------------------------------------------------- Inicio
async function boot() {
  bind();
  const h = location.hash.slice(1);
  if (TABS.some((t) => t.id === h)) nav.tab = h;
  tabbar();
  const loading = document.getElementById('loading');
  Store.on('error', (msg) => toast(msg, { error: true, ms: 5000 }));
  Store.on('external', (d) => {
    if (document.querySelector('.sheet-wrap')) {
      pendingExternal = d;
      return;
    }
    hydrate(d);
    render();
    toast('Datos actualizados desde otra pestaña');
  });
  Store.on('status', (s) => {
    if (s === 'slow' && loading) loading.querySelector('p').textContent = 'Tus datos están tardando en llegar. Seguimos intentándolo…';
  });
  const data = await initStore({
    onWaiting: (useLocal) => {
      if (!loading) return;
      loading.querySelector('p').textContent = 'No conseguimos conectar con tu cuenta.';
      const b = document.createElement('button');
      b.className = 'btn ghost';
      b.textContent = 'Usar sin cuenta (solo en este navegador)';
      b.onclick = () => useLocal();
      loading.appendChild(b);
    },
  });
  hydrate(data);
  loading?.remove();
  document.body.classList.add('ready');
  render();
  if (Store.note) toast(Store.note, { ms: 6000 });
  setInterval(tick, 1000);
  boot.done = true;
  resumeRest();
  // Atajo del icono de la app: empezar (o continuar) un entreno
  if (new URLSearchParams(location.search).has('live')) {
    try {
      history.replaceState(history.state, '', location.pathname + location.hash);
    } catch {}
    if (S.current) openLive();
    else startWorkout();
  }
}

// Abrir fichas desde otras partes
A['ex-open'] ||= (el) => openExercise(el.dataset.id);
A['wk-open'] ||= (el) => openWorkout(el.dataset.id);

// Service worker (solo fuera del visor de Claude)
if ('serviceWorker' in navigator && location.protocol === 'https:' && window.self === window.top) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}

boot().catch((e) => {
  console.error(e);
  const l = document.getElementById('loading');
  if (l) l.querySelector('p').textContent = 'No se ha podido iniciar la app. Recarga la página.';
});
