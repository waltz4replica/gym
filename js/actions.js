// Registro de acciones de la interfaz (delegación de eventos).
// Los elementos con data-act="nombre" llaman a A.nombre(el, ev) al pulsarlos;
// data-in="nombre" llama a I.nombre en cada tecla y data-ch="nombre" a C.nombre al cambiar.
export const A = {};
export const I = {};
export const C = {};

// Navegación: app.js rellena estas funciones al arrancar.
export const nav = {
  tab: 'home',
  render: () => {},
  go: () => {},
  mini: () => {},
};

// Funciones que se ejecutan cada segundo (reloj del entreno, descanso…)
export const tickers = [];

// Vuelve a pintar algo manteniendo el foco y la selección del campo activo.
export function keepFocus(fn) {
  const a = document.activeElement;
  const id = a && a.id;
  let s = null,
    e = null;
  try {
    s = a.selectionStart;
    e = a.selectionEnd;
  } catch {}
  fn();
  if (id) {
    const n = document.getElementById(id);
    if (n && n !== document.activeElement) {
      n.focus({ preventScroll: true });
      try {
        if (s != null) n.setSelectionRange(s, e);
      } catch {}
    }
  }
}
