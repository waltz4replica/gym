// Persistencia de datos.
//  · Modo "local": localStorage del navegador (app instalada como PWA).
//  · Modo "cuenta": base de datos privada de tu cuenta de Claude, cuando la app
//    se abre como artifact de Claude. Cada entreno es un documento propio.

const LS_KEY = 'hierro:v1';
export const COLLS = ['workouts', 'routines', 'exercises', 'body'];
export const METAS = ['settings', 'current', 'exmeta'];

const empty = () => ({ workouts: [], routines: [], exercises: [], body: [], settings: {}, current: null, exmeta: {} });

const listeners = { error: [], status: [], external: [] };
const emit = (type, ...a) => listeners[type].forEach((f) => f(...a));

export const Store = {
  mode: 'local', // 'local' | 'cloud'
  note: '',
  on(type, fn) {
    listeners[type].push(fn);
  },
  put: () => {},
  del: () => {},
  meta: () => {},
  flush: () => {},
  pending: () => 0,
  readLocal,
};

function readLocal() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    return d && typeof d === 'object' ? { ...empty(), ...d } : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- Local
function useLocal(note = '') {
  Store.mode = 'local';
  Store.note = note;
  let data = readLocal() || empty();
  let ok = true;
  try {
    localStorage.setItem(LS_KEY + ':test', '1');
    localStorage.removeItem(LS_KEY + ':test');
  } catch {
    ok = false;
    Store.note = 'Este navegador no permite guardar datos: lo que registres se perderá al cerrar la app.';
  }
  let timer = null;
  const save = () => {
    timer = null;
    if (!ok) return;
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(data));
    } catch (e) {
      emit('error', 'No se ha podido guardar: el almacenamiento del navegador está lleno.');
    }
  };
  const schedule = () => {
    if (!timer) timer = setTimeout(save, 200);
  };
  Store.put = (c, item) => {
    const arr = data[c];
    const i = arr.findIndex((x) => x.id === item.id);
    if (i >= 0) arr[i] = item;
    else arr.push(item);
    schedule();
  };
  Store.del = (c, id) => {
    data[c] = data[c].filter((x) => x.id !== id);
    schedule();
  };
  Store.meta = (k, v) => {
    data[k] = v;
    schedule();
  };
  Store.flush = () => {
    if (timer) {
      clearTimeout(timer);
      save();
    }
  };
  Store.pending = () => (timer ? 1 : 0);
  // Otra pestaña ha guardado cambios: se recargan
  window.addEventListener('storage', (e) => {
    if (e.key !== LS_KEY || !e.newValue) return;
    const d = readLocal();
    if (!d) return;
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    data = d;
    emit('external', clone(d));
  });
  // Pide al navegador que no borre los datos por falta de espacio
  try {
    navigator.storage?.persist?.().catch(() => {});
  } catch {}
  return clone(data);
}

const clone = (d) => JSON.parse(JSON.stringify(d));

// ---------------------------------------------------------------- Cuenta (db)
async function useCloud(db, uidStr, ctl) {
  const base = 'data/users/' + uidStr;
  const lists = db.doc(base + '/lists');
  const collRef = (c) => lists.collection(c);
  const metaRef = (k) => db.doc(base + '/' + k);

  // Lee una referencia esperando una respuesta confirmada (no de caché)
  const firstSnap = (ref) =>
    new Promise((res, rej) => {
      let done = false;
      let un = null;
      const finish = (fn, v) => {
        if (done) return;
        done = true;
        if (un) un();
        fn(v);
      };
      un = ref.onSnapshot(
        (s) => {
          if (!s.metadata.fromCache) finish(res, s);
        },
        (e) => finish(rej, e)
      );
      if (done) un();
    });

  const slow = setTimeout(() => emit('status', 'slow'), 10000);
  let snaps;
  try {
    snaps = await Promise.all([...COLLS.map((c) => firstSnap(collRef(c))), ...METAS.map((k) => firstSnap(metaRef(k)))]);
  } finally {
    clearTimeout(slow);
  }
  const data = empty();
  COLLS.forEach((c, i) => {
    data[c] = snaps[i].docs.map((d) => ({ ...clone(d.data()), id: d.id }));
  });
  METAS.forEach((k, i) => {
    const s = snaps[COLLS.length + i];
    const v = s.exists ? clone(s.data()) : null;
    if (k === 'current') data.current = v && v.exercises ? v : null;
    else data[k] = v || {};
  });

  // Cola de escritura: una escritura a la vez por documento, pocas en paralelo
  const pending = new Map();
  const inflight = new Set();
  const MAX = 4;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const write = async (path, val) => {
    for (let attempt = 0; ; attempt++) {
      try {
        if (val === null) await db.doc(path).delete();
        else await db.doc(path).set(val);
        return;
      } catch (e) {
        const code = e && e.code;
        if ((code === 'unavailable' || code === 'resource_exhausted') && attempt < 3) {
          await sleep(700 + Math.random() * 1500 * (attempt + 1));
          continue;
        }
        if (code === 'quota_exceeded') emit('error', 'Tu espacio de datos está lleno. Borra entrenos antiguos o exporta una copia.');
        else if (code === 'revoked' || code === 'not_granted') emit('error', 'Se ha perdido la conexión con tus datos. Recarga la app.');
        else emit('error', 'No se ha podido guardar un cambio. Revisa tu conexión.');
        return;
      }
    }
  };
  const pump = () => {
    for (const [path, val] of pending) {
      if (inflight.size >= MAX) break;
      if (inflight.has(path)) continue;
      pending.delete(path);
      inflight.add(path);
      write(path, val).finally(() => {
        inflight.delete(path);
        pump();
      });
    }
  };
  const enqueue = (path, val) => {
    pending.delete(path);
    pending.set(path, val);
    pump();
  };

  if (ctl.cancelled) return null;
  Store.mode = 'cloud';
  Store.note = '';
  Store.put = (c, item) => enqueue(collRef(c).doc(item.id).path, clone(item));
  Store.del = (c, id) => enqueue(collRef(c).doc(id).path, null);
  Store.meta = (k, v) => enqueue(metaRef(k).path, v == null ? null : clone(v));
  Store.flush = () => {};
  Store.pending = () => pending.size + inflight.size;
  return data;
}

// ---------------------------------------------------------------- Inicio
// Decide el modo. Dentro del visor de Claude (un iframe con window.claude)
// intenta la base de datos de la cuenta; si no, usa el navegador.
export async function initStore({ onWaiting } = {}) {
  const inFrame = (() => {
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  })();
  let claude = window.claude;
  if (!claude?.use && inFrame) {
    for (let i = 0; i < 20 && !window.claude?.use; i++) await new Promise((r) => setTimeout(r, 100));
    claude = window.claude;
  }
  if (!claude?.use) return useLocal();

  let giveUp;
  const ctl = { cancelled: false };
  const manual = new Promise((r) => (giveUp = r));
  const waitTimer = setTimeout(() => onWaiting?.(() => giveUp('local')), 10000);
  try {
    const attempt = (async () => {
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      if (!db || !user) return null;
      const id = await user.id();
      if (!id) return null;
      return { db, id };
    })();
    const got = await Promise.race([attempt, manual]);
    if (got === 'local') return useLocal('Usando el modo sin cuenta: los datos se guardan solo en este navegador.');
    if (!got) return useLocal('Sin acceso a tu cuenta: los datos se guardan solo en este navegador.');
    const loaded = await Promise.race([useCloud(got.db, got.id, ctl), manual]);
    if (loaded === 'local' || !loaded) {
      ctl.cancelled = true;
      return useLocal('Usando el modo sin cuenta: los datos se guardan solo en este navegador.');
    }
    return loaded;
  } catch (e) {
    return useLocal('No se ha podido conectar con tu cuenta: los datos se guardan solo en este navegador.');
  } finally {
    clearTimeout(waitTimer);
  }
}
