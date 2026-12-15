# Hierro · registro de gimnasio

Hierro es una app web para el móvil (PWA) con la que apuntas tus entrenos de
gimnasio y ves cómo progresas. Funciona sin conexión, se instala en la pantalla
de inicio y no necesita servidor propio ni cuenta.

## Qué hace

**Entrenar**
- Empezar un entreno libre o desde una rutina, con un toque.
- Series con peso y repeticiones; también ejercicios de peso corporal, de
  tiempo (plancha) y de cardio (tiempo y distancia).
- Columna «Anterior» con lo que hiciste la última vez y valores ya propuestos.
- Tipos de serie: calentamiento, normal, al fallo y drop set.
- Temporizador de descanso automático (sonido y vibración), ajustable por
  ejercicio, con ±15 s.
- Superseries: el descanso salta al acabar la ronda.
- Sugerencia de progresión («Sube a 70 kg») cuando cumples el rango objetivo.
- Récords en directo: peso máximo, 1RM estimado, mejor serie, más repeticiones,
  más tiempo o más distancia.
- Calentamiento automático y calculadora de discos desde el propio ejercicio.
- La pantalla no se apaga durante el entreno (si el móvil lo permite).
- Resumen final con récords, logros nuevos y comparación con la última vez;
  se puede copiar como texto para compartirlo.

**Rutinas**
- Crear, ordenar y editar rutinas (series, rango de repeticiones, superseries).
- Plantillas clásicas: cuerpo completo, torso/pierna, empuje/tirón/pierna, 5×5.
- La app propone qué rutina «toca hoy».
- Al terminar, ofrece actualizar la rutina con los cambios que hiciste.

**Historial y ejercicios**
- Calendario, búsqueda, detalle de cada entreno, repetir, editar o borrar
  (con opción de deshacer). Se pueden registrar entrenos pasados.
- Biblioteca de unos 100 ejercicios en español y ejercicios propios.
- Ficha de cada ejercicio: gráfica de 1RM, peso máximo o volumen, mejores
  marcas por repeticiones, nota fija e historial.
- Objetivos de peso por ejercicio («100 kg en press banca»), con barra de
  progreso en la ficha y en Progreso, y aviso en el resumen al conseguirlos.

**Progreso**
- Resumen por periodo (4 semanas, 3 meses, 1 año, todo) comparado con el
  periodo anterior.
- Mapa de constancia, racha de semanas cumpliendo tu objetivo, entrenos y
  volumen por semana, series por grupo muscular.
- Fuerza en los básicos (sentadilla, banca, peso muerto, press militar) y su
  relación con tu peso corporal.
- Récords recientes, mayores avances y 17 logros.
- Peso corporal y medidas (grasa, cintura, pecho, brazo, muslo) con media móvil.

**Herramientas y ajustes**
- Calculadora de discos, de 1RM y de calentamiento.
- kg o lb, descanso por defecto, objetivo semanal, discos disponibles.
- Copia de seguridad en JSON, exportación a CSV (se abre en Excel) e
  importación.
- Modo oscuro automático según el sistema.

## Cómo usarla en el móvil

La app es un conjunto de archivos estáticos: basta con servirlos por HTTPS.

**Con GitHub Pages** (lo más sencillo):
1. En el repositorio, ve a *Settings → Pages*.
2. En *Build and deployment*, elige *Deploy from a branch*, la rama `main`
   y la carpeta `/ (root)`.
3. Abre en el móvil la dirección que te da GitHub
   (`https://<usuario>.github.io/gym/`).
4. Instálala: en Android, menú del navegador → *Instalar app*; en iPhone,
   Safari → *Compartir* → *Añadir a pantalla de inicio*.

**En el ordenador**, para probarla:

```sh
python3 -m http.server 8000
# y abre http://localhost:8000
```

## Dónde se guardan los datos

- En el navegador (localStorage) del dispositivo. Haz copias de seguridad
  desde *Ajustes → Copia de seguridad* de vez en cuando.
- Si la app se abre como artefacto de Claude, los datos se guardan en tu
  cuenta y se sincronizan entre dispositivos. Desde Ajustes se pueden pasar a
  la cuenta los datos que ya tenías en el navegador.

## Estructura

```
index.html            página única
manifest.webmanifest  datos para instalarla
sw.js                 funcionamiento sin conexión
css/app.css           estilos (claro y oscuro)
js/app.js             arranque, pestañas y eventos
js/store.js           almacenamiento (navegador o cuenta)
js/state.js           datos, estadísticas y récords
js/ui.js              hojas, diálogos, avisos, iconos
js/charts.js          gráficas en SVG
js/exercises.js       biblioteca de ejercicios y plantillas
js/views/             cada pantalla (inicio, entreno, historial, progreso…)
tools/make-icons.mjs  genera los iconos PNG a partir de los SVG
```

Sin dependencias ni paso de compilación: JavaScript con módulos ES.
