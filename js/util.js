// Utilidades generales: escape de HTML, fechas locales, números y fórmulas.

export const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------- Fechas (siempre en hora local) ----------
const pad = (n) => String(n).padStart(2, '0');
export const dateStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => dateStr(new Date());
export const parseDate = (s) => {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
export const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
// Lunes de la semana de d
export const weekStart = (d) => {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const wd = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - wd);
  return x;
};
export const weekKey = (d) => dateStr(weekStart(d));
export const daysBetween = (a, b) => Math.round((parseDate(dateStr(b)) - parseDate(dateStr(a))) / 86400000);

const fmtCache = {};
const fmt = (opts) => {
  const k = JSON.stringify(opts);
  return (fmtCache[k] ||= new Intl.DateTimeFormat('es-ES', opts));
};
export const fmtDay = (d) => fmt({ weekday: 'long', day: 'numeric', month: 'long' }).format(d);
export const fmtDateShort = (d) => fmt({ day: 'numeric', month: 'short' }).format(d).replace('.', '');
export const fmtDateMed = (d) => fmt({ weekday: 'short', day: 'numeric', month: 'short' }).format(d).replace(/\./g, '');
export const fmtDateLong = (d) => fmt({ day: 'numeric', month: 'long', year: 'numeric' }).format(d);
export const fmtMonth = (d) => cap(fmt({ month: 'long', year: 'numeric' }).format(d));
export const fmtMonthShort = (d) => fmt({ month: 'short' }).format(d).replace('.', '');
export const fmtTime = (d) => fmt({ hour: '2-digit', minute: '2-digit' }).format(d);
// «1 serie», «3 series»
export const pl = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

export const relDay = (date) => {
  const n = daysBetween(date, new Date());
  if (n <= 0) return 'Hoy';
  if (n === 1) return 'Ayer';
  if (n < 7) return `Hace ${n} días`;
  if (n < 14) return 'Hace 1 semana';
  if (n < 31) return `Hace ${Math.floor(n / 7)} semanas`;
  if (n < 60) return 'Hace 1 mes';
  if (n < 365) return `Hace ${Math.floor(n / 30)} meses`;
  return fmtDateLong(date);
};

// Duración en ms -> "1 h 05 min" / "42 min"
export const fmtDur = (ms) => {
  const m = Math.max(0, Math.round(ms / 60000));
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${pad(m % 60)} min`;
};
// Segundos -> "1:05" o "1:02:03"
export const fmtClock = (s) => {
  s = Math.max(0, Math.round(s));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return h ? `${h}:${pad(m)}:${pad(ss)}` : `${m}:${pad(ss)}`;
};
// "1:30" -> 90, "90" -> 90
export const parseClock = (str) => {
  const t = String(str ?? '').trim();
  if (!t) return null;
  if (t.includes(':')) {
    const parts = t.split(':').map((p) => Number(p.replace(',', '.')));
    if (parts.some((p) => !Number.isFinite(p) || p < 0)) return null;
    return parts.reduce((acc, p) => acc * 60 + p, 0);
  }
  const n = parseNum(t);
  return n == null ? null : n;
};

// ---------- Números ----------
export const parseNum = (str) => {
  if (str == null) return null;
  const t = String(str).trim().replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : null;
};
const nf = {};
export const num = (v, dec = 1) => {
  if (v == null || !Number.isFinite(v)) return '–';
  return (nf[dec] ||= new Intl.NumberFormat('es-ES', { maximumFractionDigits: dec })).format(v);
};
// Número compacto para volúmenes: 12.345 -> "12,3 t" si se pide
export const compact = (v) => {
  if (v >= 1e6) return num(v / 1e6, 1) + ' M';
  if (v >= 10000) return num(v / 1000, 1) + ' mil';
  return num(v, 0);
};

// ---------- Unidades ----------
export const LB = 2.2046226218;
// Valor interno (kg) -> unidad de visualización
export const toUnit = (kg, unit) => (kg == null ? null : unit === 'lb' ? kg * LB : kg);
export const fromUnit = (v, unit) => (v == null ? null : unit === 'lb' ? v / LB : v);
// Redondeo de presentación
export const roundW = (v, unit) => {
  if (v == null) return null;
  const step = unit === 'lb' ? 0.1 : 0.01;
  return Math.round(v / step) * step;
};

// ---------- Fórmulas de fuerza ----------
// 1RM estimado (Epley). Para 1 rep, el propio peso.
export const e1rm = (w, r) => {
  if (!w || !r) return 0;
  if (r === 1) return w;
  return w * (1 + Math.min(r, 20) / 30);
};
// Peso para N reps a partir de un 1RM (Epley inverso)
export const wForReps = (orm, r) => (r <= 1 ? orm : orm / (1 + r / 30));

// Redondea al múltiplo más cercano (p. ej. 2,5 kg)
export const roundTo = (v, step) => Math.round(v / step) * step;

export const sum = (arr, f = (x) => x) => arr.reduce((a, x) => a + (f(x) || 0), 0);

export const debounce = (fn, ms) => {
  let t;
  const d = (...a) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...a), ms);
  };
  d.flush = (...a) => {
    clearTimeout(t);
    fn(...a);
  };
  return d;
};

// Normaliza texto para búsquedas (sin tildes, minúsculas)
export const norm = (s) =>
  String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
