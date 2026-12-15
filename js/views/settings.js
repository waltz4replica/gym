// Ajustes: unidades, descanso, objetivo, discos, copias de seguridad e instalación.
import { A, C, nav } from '../actions.js';
import { S, saveSettings, exportData, importData, wipeAll, exById, workoutStats } from '../state.js';
import { Store } from '../store.js';
import { ico, openSheet, refreshSheet, closeSheet, toast, ask, saveFile, confirmDanger } from '../ui.js';
import { esc, fmtClock, num, dateStr, fmtTime, LB, pl } from '../util.js';
import { canWakeLock } from './workout.js';

export const APP_VERSION = '1.0';

const KG_PLATES = [25, 20, 15, 10, 5, 2.5, 2, 1.25, 1, 0.5];
const LB_PLATES = [55, 45, 35, 25, 10, 5, 2.5];

let installEvt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installEvt = e;
});
const standalone = () => {
  try {
    return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  } catch {
    return false;
  }
};
const inClaude = () => !!window.claude?.use;

const sw = (id, on, label, sub = '') =>
  `<button class="set-line" role="switch" aria-checked="${on}" data-act="st-toggle" data-k="${id}"><span><strong>${label}</strong>${sub ? `<span>${sub}</span>` : ''}</span><span class="switch ${on ? 'on' : ''}"></span></button>`;
const stepper = (k, val, label, sub = '') =>
  `<div class="set-line"><span><strong>${label}</strong>${sub ? `<span>${sub}</span>` : ''}</span><div class="stepper"><button data-act="st-step" data-k="${k}" data-d="-1" aria-label="Menos">${ico('minus')}</button><span><b>${val}</b></span><button data-act="st-step" data-k="${k}" data-d="1" aria-label="Más">${ico('plus')}</button></div></div>`;

function body() {
  const st = S.settings;
  const lb = st.unit === 'lb';
  const plates = lb ? st.platesLb : st.platesKg;
  const all = lb ? LB_PLATES : KG_PLATES;
  const local = Store.mode === 'cloud' ? Store.readLocal() : null;
  const localN = local && localSig(local) !== migratedSig() ? local.workouts?.length || 0 : 0;
  return `<div class="settings">
    <section class="set-g"><h3>Entreno</h3>
      <div class="set-line"><span><strong>Unidad de peso</strong></span><div class="seg mini-seg"><button class="${!lb ? 'on' : ''}" data-act="st-unit" data-u="kg">kg</button><button class="${lb ? 'on' : ''}" data-act="st-unit" data-u="lb">lb</button></div></div>
      ${stepper('rest', fmtClock(st.rest), 'Descanso habitual', 'Se puede cambiar por ejercicio')}
      ${sw('autoRest', st.autoRest, 'Descanso automático', 'Empieza al marcar una serie')}
      ${sw('sound', st.sound, 'Sonido al acabar el descanso')}
      ${sw('vibrate', st.vibrate, 'Vibración')}
      ${canWakeLock() ? sw('wakeLock', st.wakeLock, 'Pantalla siempre encendida', 'Mientras haya un entreno en curso') : ''}
      ${stepper('goal', st.goal, 'Objetivo semanal', st.goal === 1 ? 'entreno por semana' : 'entrenos por semana')}
      ${stepper('step', `${num(st.step, 2)} ${st.unit}`, 'Incremento de peso', 'Para calentamientos y sugerencias')}
    </section>
    <section class="set-g"><h3>Barra y discos</h3>
      <div class="set-line col"><span><strong>Discos disponibles</strong><span>Se usan en la calculadora de discos</span></span>
        <div class="chips wrap">${all.map((p) => `<button class="chip ${plates.includes(p) ? 'on' : ''}" data-act="st-plate" data-p="${p}">${num(p, 2)} ${st.unit}</button>`).join('')}</div>
      </div>
    </section>
    <section class="set-g"><h3>Tus datos</h3>
      <p class="set-note">${ico(Store.mode === 'cloud' ? 'check' : 'info')} ${
        Store.mode === 'cloud'
          ? 'Tus datos se guardan en tu cuenta de Claude: los verás en cualquier dispositivo donde abras esta app.'
          : 'Tus datos se guardan en este dispositivo. Haz una copia de seguridad de vez en cuando.'
      }${Store.note && Store.mode !== 'cloud' ? ` ${esc(Store.note)}` : ''}</p>
      ${
        localN
          ? `<div class="set-line col"><span><strong>Datos en este navegador</strong><span>Hay ${localN} ${localN === 1 ? 'entreno guardado' : 'entrenos guardados'} aquí de antes. Puedes pasarlos a tu cuenta.</span></span><button class="btn soft" data-act="st-migrate">${ico('upload')} Pasar a mi cuenta</button></div>`
          : ''
      }
      <button class="set-line" data-act="st-export"><span><strong>Exportar copia de seguridad</strong><span>Archivo .json con todo: entrenos, rutinas, peso…</span></span>${ico('download')}</button>
      <button class="set-line" data-act="st-csv"><span><strong>Exportar a hoja de cálculo</strong><span>Archivo .csv con una fila por serie</span></span>${ico('download')}</button>
      <label class="set-line" for="imp-file"><span><strong>Importar copia de seguridad</strong><span>Desde un archivo .json de Hierro</span></span>${ico('upload')}</label>
      <input id="imp-file" type="file" accept=".json,application/json" data-ch="st-import" hidden>
      <button class="set-line" data-act="st-paste"><span><strong>Importar pegando el texto</strong><span>Si copiaste la copia en lugar de descargarla</span></span>${ico('copy')}</button>
      <button class="set-line danger" data-act="st-wipe"><span><strong>Borrar todos los datos</strong><span>No se puede deshacer</span></span>${ico('trash')}</button>
    </section>
    ${installCard()}
    <p class="about">Hierro ${APP_VERSION} · ${S.workouts.length} ${S.workouts.length === 1 ? 'entreno' : 'entrenos'} registrados</p>
  </div>`;
}

function installCard() {
  if (standalone() || inClaude()) return '';
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  return `<section class="set-g"><h3>Instalar en el móvil</h3>
    <p class="set-note">${ico('info')} ${
      installEvt
        ? 'Instala Hierro como una app: tendrás su icono en la pantalla de inicio y funcionará sin conexión.'
        : ios
          ? 'En Safari, pulsa el botón Compartir y elige «Añadir a pantalla de inicio».'
          : 'En el menú del navegador, elige «Instalar aplicación» o «Añadir a pantalla de inicio».'
    }</p>
    ${installEvt ? `<button class="btn primary block" data-act="st-install">${ico('download')} Instalar Hierro</button>` : ''}
  </section>`;
}

A['settings'] = () =>
  openSheet({
    id: 'settings',
    cls: 'tall',
    title: 'Ajustes',
    body,
  });
const repaint = () => refreshSheet('settings', 'body');

A['st-toggle'] = (el) => {
  const k = el.dataset.k;
  saveSettings({ [k]: !S.settings[k] });
  repaint();
};
A['st-unit'] = (el) => {
  const u = el.dataset.u;
  if (u === S.settings.unit) return;
  // El incremento habitual se adapta a la unidad
  const step = S.settings.step;
  const patch = { unit: u };
  if (u === 'lb' && step === 2.5) patch.step = 5;
  if (u === 'kg' && step === 5) patch.step = 2.5;
  saveSettings(patch);
  repaint();
  nav.render();
};
A['st-step'] = (el) => {
  const k = el.dataset.k;
  const d = +el.dataset.d;
  const st = S.settings;
  if (k === 'rest') saveSettings({ rest: Math.min(600, Math.max(15, st.rest + d * 15)) });
  if (k === 'goal') saveSettings({ goal: Math.min(7, Math.max(1, st.goal + d)) });
  if (k === 'step') {
    const opts = st.unit === 'lb' ? [1, 2.5, 5, 10] : [0.5, 1, 1.25, 2.5, 5];
    let i = opts.indexOf(st.step);
    if (i < 0) i = opts.indexOf(st.unit === 'lb' ? 5 : 2.5);
    saveSettings({ step: opts[Math.min(opts.length - 1, Math.max(0, i + d))] });
  }
  repaint();
  nav.render();
};
A['st-plate'] = (el) => {
  const p = +el.dataset.p;
  const key = S.settings.unit === 'lb' ? 'platesLb' : 'platesKg';
  const cur = new Set(S.settings[key]);
  if (cur.has(p)) {
    if (cur.size === 1) return toast('Deja al menos un disco');
    cur.delete(p);
  } else cur.add(p);
  saveSettings({ [key]: [...cur].sort((a, b) => b - a) });
  repaint();
};

// ---------------------------------------------------------------- Exportar
A['st-export'] = () => saveFile(`hierro-copia-${dateStr(new Date())}.json`, JSON.stringify(exportData(), null, 1), 'application/json');

A['st-csv'] = () => {
  if (!S.workouts.length) return toast('Aún no hay entrenos que exportar');
  const lb = S.settings.unit === 'lb';
  const n = (v, dec = 2) => (v == null ? '' : String(Math.round(v * 10 ** dec) / 10 ** dec).replace('.', ','));
  const q = (t) => `"${String(t ?? '').replace(/"/g, '""')}"`;
  const rows = [['Fecha', 'Hora', 'Entreno', 'Duración (min)', 'Ejercicio', 'Grupo muscular', 'Serie', 'Tipo', `Peso (${lb ? 'lb' : 'kg'})`, 'Repeticiones', 'Tiempo (s)', 'Distancia (km)', 'Nota'].map(q).join(';')];
  const TYPE = { w: 'Calentamiento', d: 'Drop set', f: 'Al fallo' };
  for (const w of [...S.workouts].reverse()) {
    const d = new Date(w.start);
    const dur = Math.round(workoutStats(w).dur / 60000);
    for (const ex of w.exercises) {
      const e = exById(ex.exId);
      ex.sets.forEach((s, i) => {
        rows.push(
          [q(dateStr(d)), q(fmtTime(d)), q(w.name), dur, q(e.n), q(e.m), i + 1, q(TYPE[s.type] || 'Normal'), n(s.w != null ? (lb ? s.w * LB : s.w) : null), s.r ?? '', s.t ?? '', n(s.d), q(ex.note || '')].join(';')
        );
      });
    }
  }
  saveFile(`hierro-series-${dateStr(new Date())}.csv`, '﻿' + rows.join('\r\n'), 'text/csv');
};

// ---------------------------------------------------------------- Importar
async function doImport(text) {
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    return toast('El archivo no es una copia válida', { error: true });
  }
  const data = json && json.data && typeof json.data === 'object' ? json.data : json;
  if (!data || typeof data !== 'object' || !Array.isArray(data.workouts)) return toast('No parece una copia de Hierro', { error: true });
  const nW = data.workouts.length;
  const mode = await ask({
    title: 'Importar copia',
    text: `La copia tiene ${nW} ${nW === 1 ? 'entreno' : 'entrenos'}, ${(data.routines || []).length} rutinas y ${(data.body || []).length} registros de peso.`,
    buttons: [
      { label: 'Añadir a mis datos', value: 'merge', kind: 'primary' },
      { label: 'Reemplazar todos mis datos', value: 'replace', kind: 'danger' },
      { label: 'Cancelar', value: false },
    ],
  });
  if (!mode) return;
  if (mode === 'replace' && !(await confirmDanger('¿Reemplazar todo?', 'Se borrarán tus datos actuales y se pondrán los de la copia.', 'Reemplazar'))) return;
  const c = importData(data, mode);
  repaint();
  nav.render();
  toast(`Importado: ${pl(c.workouts, 'entreno')}, ${pl(c.routines, 'rutina')} y ${pl(c.body, 'registro')} de peso`, { ms: 4000 });
}
C['st-import'] = (el) => {
  const f = el.files && el.files[0];
  el.value = '';
  if (!f) return;
  if (f.size > 20 * 1024 * 1024) return toast('El archivo es demasiado grande', { error: true });
  f.text().then(doImport, () => toast('No se ha podido leer el archivo', { error: true }));
};
A['st-paste'] = () =>
  openSheet({
    id: 'paste',
    title: 'Importar texto',
    body: () => `<div class="form"><p class="muted">Pega aquí el contenido de una copia de seguridad de Hierro.</p><textarea id="paste-t" class="field mono" rows="10" placeholder="{ &quot;app&quot;: &quot;hierro&quot;, … }"></textarea></div>`,
    foot: () => `<button class="btn primary block" data-act="paste-go">Importar</button>`,
  });
A['paste-go'] = () => {
  const t = document.getElementById('paste-t')?.value || '';
  if (!t.trim()) return toast('Pega el texto de la copia');
  closeSheet('paste', true);
  doImport(t);
};
// Datos del navegador ya pasados a la cuenta: se recuerda una firma para no volver a ofrecerlo
const MIG_KEY = 'hierro:migrated';
const localSig = (d) => [d.workouts?.length || 0, (d.workouts || []).reduce((m, w) => Math.max(m, w.start || 0), 0), d.routines?.length || 0, d.body?.length || 0].join(':');
const migratedSig = () => {
  try {
    return localStorage.getItem(MIG_KEY) || '';
  } catch {
    return '';
  }
};

A['st-migrate'] = async () => {
  const local = Store.readLocal();
  if (!local) return;
  const c = importData(local, 'merge');
  try {
    localStorage.setItem(MIG_KEY, localSig(local));
  } catch {}
  repaint();
  nav.render();
  toast(`${pl(c.workouts, 'entreno')} ${c.workouts === 1 ? 'pasado' : 'pasados'} a tu cuenta`);
};

A['st-wipe'] = async () => {
  const r = await ask({
    title: '¿Borrar todos los datos?',
    text: 'Se eliminarán todos tus entrenos, rutinas, ejercicios propios y registros de peso. Escribe BORRAR para confirmar.',
    input: { value: '', placeholder: 'BORRAR' },
    buttons: [
      { label: 'Cancelar', value: false },
      { label: 'Borrar todo', value: true, kind: 'danger' },
    ],
  });
  if (!r.value) return;
  if ((r.text || '').trim().toUpperCase() !== 'BORRAR') return toast('No se ha borrado nada');
  wipeAll();
  closeSheet('settings', true);
  nav.render();
  toast('Datos borrados');
};

A['st-install'] = async () => {
  if (!installEvt) return;
  installEvt.prompt();
  try {
    await installEvt.userChoice;
  } catch {}
  installEvt = null;
  repaint();
};
