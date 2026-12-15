// Estado central de la app, mutaciones y datos derivados (historial, récords…)
import { LIBRARY } from './exercises.js';
import { Store } from './store.js';
import { uid, e1rm, dateStr, parseDate, weekKey, debounce } from './util.js';

export const DEFAULT_SETTINGS = {
  unit: 'kg',
  rest: 90, // segundos
  autoRest: true,
  sound: true,
  vibrate: true,
  wakeLock: true,
  goal: 3, // entrenos por semana
  barKg: 20,
  platesKg: [25, 20, 15, 10, 5, 2.5, 1.25],
  barLb: 45,
  platesLb: [45, 35, 25, 10, 5, 2.5],
  step: 2.5, // incremento de peso habitual (en la unidad elegida)
};

export const S = {
  workouts: [],
  routines: [],
  exercises: [], // personalizados
  body: [],
  settings: { ...DEFAULT_SETTINGS },
  current: null, // entreno en curso
  exmeta: {}, // { exId: { note, rest } }
  ver: 0, // se incrementa con cada cambio de datos guardados
};

export function hydrate(data) {
  S.workouts = (data.workouts || []).filter((w) => w && w.id && Array.isArray(w.exercises));
  S.routines = (data.routines || []).filter((r) => r && r.id && Array.isArray(r.exercises));
  S.exercises = (data.exercises || []).filter((e) => e && e.id && e.n);
  S.body = (data.body || []).filter((b) => b && b.id && b.date);
  S.settings = { ...DEFAULT_SETTINGS, ...(data.settings || {}) };
  S.current = data.current && Array.isArray(data.current.exercises) ? data.current : null;
  S.exmeta = data.exmeta && typeof data.exmeta === 'object' ? { ...data.exmeta } : {};
  sortWorkouts();
  bump();
}

const sortWorkouts = () => S.workouts.sort((a, b) => b.start - a.start);
const bump = () => {
  S.ver++;
  cache = {};
};

// ---------------------------------------------------------------- Ejercicios
let exMap = null;
let exMapVer = -1;
export function exById(id) {
  if (!exMap || exMapVer !== S.ver) {
    exMap = new Map();
    for (const e of LIBRARY) exMap.set(e.id, e);
    for (const e of S.exercises) exMap.set(e.id, { ...e, custom: true });
    exMapVer = S.ver;
  }
  return exMap.get(id) || { id, n: 'Ejercicio eliminado', m: 'Otro', e: 'Otro', k: 'wr', missing: true };
}
export const allExercises = () => {
  exById('');
  return [...exMap.values()].filter((e) => !e.hidden);
};

export function saveExercise(ex) {
  const i = S.exercises.findIndex((x) => x.id === ex.id);
  if (i >= 0) S.exercises[i] = ex;
  else S.exercises.push(ex);
  Store.put('exercises', ex);
  bump();
}
export function deleteExercise(id) {
  S.exercises = S.exercises.filter((x) => x.id !== id);
  Store.del('exercises', id);
  bump();
}
export function setExMeta(id, patch) {
  const cur = { ...(S.exmeta[id] || {}), ...patch };
  for (const k of Object.keys(cur)) if (cur[k] === '' || cur[k] == null) delete cur[k];
  if (Object.keys(cur).length) S.exmeta[id] = cur;
  else delete S.exmeta[id];
  saveExMeta();
}
const saveExMeta = debounce(() => Store.meta('exmeta', S.exmeta), 500);

// ---------------------------------------------------------------- Entrenos
export function saveWorkout(w) {
  const i = S.workouts.findIndex((x) => x.id === w.id);
  if (i >= 0) S.workouts[i] = w;
  else S.workouts.push(w);
  sortWorkouts();
  Store.put('workouts', w);
  bump();
}
export function deleteWorkout(id) {
  const w = S.workouts.find((x) => x.id === id);
  S.workouts = S.workouts.filter((x) => x.id !== id);
  Store.del('workouts', id);
  bump();
  return w;
}

// Entreno en curso: se guarda con retardo para no escribir en cada tecla
const persistCurrent = debounce(() => Store.meta('current', S.current), 700);
export function touchCurrent(now = false) {
  if (now) persistCurrent.flush();
  else persistCurrent();
}
export function setCurrent(w) {
  S.current = w;
  persistCurrent.flush();
}

// ---------------------------------------------------------------- Rutinas
export function saveRoutine(r) {
  const i = S.routines.findIndex((x) => x.id === r.id);
  if (i >= 0) S.routines[i] = r;
  else S.routines.push(r);
  Store.put('routines', r);
  bump();
}
export function deleteRoutine(id) {
  const r = S.routines.find((x) => x.id === id);
  S.routines = S.routines.filter((x) => x.id !== id);
  Store.del('routines', id);
  bump();
  return r;
}
export const routinesSorted = () => [...S.routines].sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name));

// ---------------------------------------------------------------- Peso corporal
export function saveBody(b) {
  const i = S.body.findIndex((x) => x.id === b.id);
  if (i >= 0) S.body[i] = b;
  else S.body.push(b);
  Store.put('body', b);
  bump();
}
export function deleteBody(id) {
  const b = S.body.find((x) => x.id === id);
  S.body = S.body.filter((x) => x.id !== id);
  Store.del('body', id);
  bump();
  return b;
}
export const bodySorted = () => [...S.body].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.t || 0) - (b.t || 0)));

// ---------------------------------------------------------------- Ajustes
export function saveSettings(patch) {
  S.settings = { ...S.settings, ...patch };
  Store.meta('settings', S.settings);
  bump();
}

// ---------------------------------------------------------------- Importar / borrar todo
const LISTS = { workouts: 'workouts', routines: 'routines', exercises: 'exercises', body: 'body' };
// Identificadores que se pueden guardar tal cual (también como nombre de documento en la cuenta)
const okId = (id) => typeof id === 'string' && /^[A-Za-z0-9_\-.~:@+]{1,120}$/.test(id) && id !== '.' && id !== '..';
export function importData(data, mode = 'merge') {
  const counts = {};
  if (mode === 'replace') wipeLists();
  // Un identificador que no se puede guardar se cambia por uno nuevo, y con él sus referencias
  const re = {};
  for (const k of Object.keys(LISTS))
    for (const it of Array.isArray(data[k]) ? data[k] : [])
      if (it && typeof it === 'object' && it.id != null && !okId(it.id)) (re[k] || (re[k] = new Map())).set(it.id, uid());
  const fix = (k, id) => re[k]?.get(id) ?? id;
  for (const k of Object.keys(LISTS)) {
    const arr = Array.isArray(data[k]) ? data[k] : [];
    let n = 0;
    for (const raw of arr) {
      if (!raw || typeof raw !== 'object' || raw.id == null) continue;
      if (k === 'workouts' && (!Array.isArray(raw.exercises) || !Number.isFinite(raw.start))) continue;
      if (k === 'routines' && !Array.isArray(raw.exercises)) continue;
      if (k === 'exercises' && !raw.n) continue;
      if (k === 'body' && !raw.date) continue;
      const item = { ...raw, id: fix(k, raw.id) };
      if (!okId(item.id)) continue;
      if (k === 'workouts' || k === 'routines') item.exercises = raw.exercises.filter((x) => x && typeof x === 'object').map((x) => ({ ...x, exId: fix('exercises', x.exId) }));
      if (k === 'workouts' && raw.routineId != null) item.routineId = fix('routines', raw.routineId);
      const list = S[k];
      const i = list.findIndex((x) => x.id === item.id);
      if (i >= 0) list[i] = item;
      else list.push(item);
      Store.put(k, item);
      n++;
    }
    counts[k] = n;
  }
  if (data.settings && typeof data.settings === 'object') {
    S.settings = { ...DEFAULT_SETTINGS, ...S.settings, ...data.settings };
    Store.meta('settings', S.settings);
  }
  if (data.exmeta && typeof data.exmeta === 'object') {
    const em = {};
    for (const [id, v] of Object.entries(data.exmeta)) if (v && typeof v === 'object') em[fix('exercises', id)] = v;
    S.exmeta = mode === 'replace' ? em : { ...S.exmeta, ...em };
    Store.meta('exmeta', S.exmeta);
  }
  sortWorkouts();
  bump();
  return counts;
}
function wipeLists() {
  for (const k of Object.keys(LISTS)) {
    for (const item of S[k]) Store.del(k, item.id);
    S[k] = [];
  }
}
export function wipeAll() {
  wipeLists();
  S.exmeta = {};
  Store.meta('exmeta', null);
  S.settings = { ...DEFAULT_SETTINGS };
  Store.meta('settings', null);
  S.current = null;
  Store.meta('current', null);
  bump();
}
export const exportData = () => ({
  app: 'hierro',
  version: 1,
  exported: new Date().toISOString(),
  data: { workouts: S.workouts, routines: S.routines, exercises: S.exercises, body: S.body, settings: S.settings, exmeta: S.exmeta },
});

// ---------------------------------------------------------------- Derivados
let cache = {};
const memo = (k, f) => (k in cache ? cache[k] : (cache[k] = f()));

// Una serie cuenta si está hecha y no es de calentamiento
export const isWork = (s) => s.done !== false && s.type !== 'w';

export const setVolume = (s) => (s.w || 0) * (s.r || 0);

export function workoutStats(w) {
  let sets = 0,
    vol = 0,
    reps = 0;
  for (const ex of w.exercises)
    for (const s of ex.sets) {
      if (!isWork(s)) continue;
      sets++;
      vol += setVolume(s);
      reps += s.r || 0;
    }
  return { sets, vol, reps, dur: Math.max(0, (w.end || w.start) - w.start) };
}

// Historial por ejercicio: exId -> [{ w (entreno), sets }] del más antiguo al más reciente
export const exHistoryMap = () =>
  memo('exHist', () => {
    const map = new Map();
    const chron = [...S.workouts].sort((a, b) => a.start - b.start);
    for (const w of chron)
      for (const ex of w.exercises) {
        if (!map.has(ex.exId)) map.set(ex.exId, []);
        map.get(ex.exId).push({ w, sets: ex.sets, note: ex.note });
      }
    return map;
  });
export const exHistory = (id) => exHistoryMap().get(id) || [];

// Última sesión de un ejercicio anterior a una fecha (para "Anterior")
export function lastSession(exId, before = Infinity, excludeId = null) {
  const h = exHistory(exId);
  for (let i = h.length - 1; i >= 0; i--) if (h[i].w.start < before && h[i].w.id !== excludeId) return h[i];
  return null;
}

// Mejores marcas de un ejercicio
export function exBests(exId) {
  return memo('bests:' + exId, () => {
    const b = { w: 0, wReps: 0, orm: 0, ormSet: null, vol: 0, volSet: null, reps: 0, time: 0, dist: 0, sessVol: 0, sessions: 0, sets: 0, last: null };
    for (const { w, sets } of exHistory(exId)) {
      b.sessions++;
      b.last = w;
      let sv = 0;
      for (const s of sets) {
        if (!isWork(s)) continue;
        b.sets++;
        const wt = s.w || 0,
          r = s.r || 0;
        if (wt > b.w || (wt === b.w && r > b.wReps)) {
          b.w = wt;
          b.wReps = r;
        }
        const o = e1rm(wt, r);
        if (o > b.orm) {
          b.orm = o;
          b.ormSet = s;
        }
        if (wt * r > b.vol) {
          b.vol = wt * r;
          b.volSet = s;
        }
        if (r > b.reps) b.reps = r;
        if ((s.t || 0) > b.time) b.time = s.t;
        if ((s.d || 0) > b.dist) b.dist = s.d;
        sv += wt * r;
      }
      if (sv > b.sessVol) b.sessVol = sv;
    }
    return b;
  });
}

// Récords: recorre los entrenos en orden y marca las series que superan la mejor marca previa.
// Devuelve Map workoutId -> [{ exId, i (índice de serie), kinds: ['w','orm','vol','reps','time','dist'] }]
export const prIndex = () =>
  memo('pr', () => {
    const best = new Map();
    const out = new Map();
    const chron = [...S.workouts].sort((a, b) => a.start - b.start);
    for (const w of chron) {
      const list = [];
      for (const ex of w.exercises) {
        const k = exById(ex.exId).k;
        const b = best.get(ex.exId) || { w: 0, orm: 0, vol: 0, reps: 0, time: 0, dist: 0, seen: false };
        // Mejor serie de cada tipo dentro de esta sesión
        const cand = {};
        ex.sets.forEach((s, i) => {
          if (!isWork(s)) return;
          const vals = {
            w: k === 'wr' || (k === 'bw' && s.w) ? s.w || 0 : 0,
            orm: k === 'wr' ? e1rm(s.w || 0, s.r || 0) : 0,
            vol: k === 'wr' ? (s.w || 0) * (s.r || 0) : 0,
            reps: k === 'bw' ? s.r || 0 : 0,
            time: k === 'time' ? s.t || 0 : 0,
            dist: k === 'cardio' ? s.d || 0 : 0,
          };
          for (const key in vals) if (vals[key] > 0 && (!cand[key] || vals[key] > cand[key].v)) cand[key] = { v: vals[key], i };
        });
        const marks = new Map();
        for (const key in cand) {
          if (b.seen && cand[key].v > b[key] + 1e-9) {
            if (!marks.has(cand[key].i)) marks.set(cand[key].i, []);
            marks.get(cand[key].i).push(key);
          }
          if (cand[key].v > b[key]) b[key] = cand[key].v;
        }
        if (Object.keys(cand).length) b.seen = true;
        best.set(ex.exId, b);
        for (const [i, kinds] of marks) list.push({ exId: ex.exId, i, kinds });
      }
      if (list.length) out.set(w.id, list);
    }
    return out;
  });

export const workoutPRs = (id) => prIndex().get(id) || [];

// Récords que lograría el entreno en curso frente a todo lo anterior
export function livePRs(draft) {
  const out = [];
  for (const ex of draft.exercises) {
    const k = exById(ex.exId).k;
    const b = { w: 0, orm: 0, vol: 0, reps: 0, time: 0, dist: 0, seen: false };
    for (const { w, sets } of exHistory(ex.exId)) {
      if (w.id === draft.id || w.start >= draft.start) continue;
      for (const s of sets) {
        if (!isWork(s)) continue;
        b.seen = true;
        b.w = Math.max(b.w, k === 'wr' || k === 'bw' ? s.w || 0 : 0);
        b.orm = Math.max(b.orm, k === 'wr' ? e1rm(s.w || 0, s.r || 0) : 0);
        b.vol = Math.max(b.vol, k === 'wr' ? (s.w || 0) * (s.r || 0) : 0);
        b.reps = Math.max(b.reps, k === 'bw' ? s.r || 0 : 0);
        b.time = Math.max(b.time, s.t || 0);
        b.dist = Math.max(b.dist, s.d || 0);
      }
    }
    if (!b.seen) continue;
    const marks = {};
    ex.sets.forEach((s, i) => {
      if (!s.done || s.type === 'w') return;
      const vals = {
        w: k === 'wr' || (k === 'bw' && s.w) ? s.w || 0 : 0,
        orm: k === 'wr' ? e1rm(s.w || 0, s.r || 0) : 0,
        vol: k === 'wr' ? (s.w || 0) * (s.r || 0) : 0,
        reps: k === 'bw' ? s.r || 0 : 0,
        time: k === 'time' ? s.t || 0 : 0,
        dist: k === 'cardio' ? s.d || 0 : 0,
      };
      for (const key in vals)
        if (vals[key] > b[key] + 1e-9) {
          b[key] = vals[key];
          (marks[key] = { exId: ex.exId, i, key, v: vals[key] });
        }
    });
    out.push(...Object.values(marks));
  }
  return out;
}

export const PR_LABEL = { w: 'Peso máximo', orm: '1RM estimado', vol: 'Mejor serie (volumen)', reps: 'Más repeticiones', time: 'Más tiempo', dist: 'Más distancia' };

// Entrenos por semana (clave = lunes)
export const weeksMap = () =>
  memo('weeks', () => {
    const m = new Map();
    for (const w of S.workouts) {
      const k = weekKey(new Date(w.start));
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(w);
    }
    return m;
  });

// Días entrenados (Set de 'YYYY-MM-DD')
export const trainedDays = () =>
  memo('days', () => {
    const set = new Map();
    for (const w of S.workouts) {
      const d = dateStr(new Date(w.start));
      set.set(d, (set.get(d) || 0) + 1);
    }
    return set;
  });

// Racha de semanas consecutivas cumpliendo el objetivo (la semana actual cuenta si ya se cumplió)
export function weekStreak() {
  const goal = Math.max(1, S.settings.goal || 1);
  const weeks = weeksMap();
  let d = new Date();
  let n = 0;
  const thisWeek = (weeks.get(weekKey(d)) || []).length;
  if (thisWeek >= goal) n++;
  d.setDate(d.getDate() - 7);
  for (let i = 0; i < 520; i++) {
    if ((weeks.get(weekKey(d)) || []).length >= goal) n++;
    else break;
    d.setDate(d.getDate() - 7);
  }
  return n;
}

// Mejor racha histórica de semanas cumpliendo el objetivo
export function bestStreak() {
  const goal = Math.max(1, S.settings.goal || 1);
  if (!S.workouts.length) return 0;
  const weeks = weeksMap();
  const first = new Date(S.workouts[S.workouts.length - 1].start);
  let d = new Date();
  let best = 0,
    run = 0;
  while (weekKey(d) >= weekKey(first)) {
    if ((weeks.get(weekKey(d)) || []).length >= goal) best = Math.max(best, ++run);
    else run = 0;
    d.setDate(d.getDate() - 7);
  }
  return best;
}

export const newId = uid;
export { parseDate };
