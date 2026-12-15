// Biblioteca de ejercicios incluida en la app.
// k (tipo): 'wr' peso + repeticiones · 'bw' peso corporal (lastre opcional) + reps
//           'time' tiempo · 'cardio' distancia + tiempo

export const MUSCLES = [
  'Pecho',
  'Espalda',
  'Hombros',
  'Bíceps',
  'Tríceps',
  'Antebrazos',
  'Cuádriceps',
  'Isquios',
  'Glúteos',
  'Gemelos',
  'Core',
  'Cuerpo completo',
  'Cardio',
];

export const EQUIPMENT = ['Barra', 'Mancuernas', 'Máquina', 'Polea', 'Peso corporal', 'Kettlebell', 'Barra Z', 'Otro'];

export const KINDS = {
  wr: 'Peso y repeticiones',
  bw: 'Peso corporal',
  time: 'Tiempo',
  cardio: 'Distancia y tiempo',
};

const E = (id, n, m, e, k = 'wr') => ({ id, n, m, e, k });

export const LIBRARY = [
  // Pecho
  E('bench', 'Press banca', 'Pecho', 'Barra'),
  E('bench-incline', 'Press banca inclinado', 'Pecho', 'Barra'),
  E('bench-decline', 'Press banca declinado', 'Pecho', 'Barra'),
  E('db-bench', 'Press banca con mancuernas', 'Pecho', 'Mancuernas'),
  E('db-incline', 'Press inclinado con mancuernas', 'Pecho', 'Mancuernas'),
  E('db-fly', 'Aperturas con mancuernas', 'Pecho', 'Mancuernas'),
  E('cable-cross', 'Cruces en polea', 'Pecho', 'Polea'),
  E('pec-deck', 'Contractor de pecho', 'Pecho', 'Máquina'),
  E('chest-press', 'Press de pecho en máquina', 'Pecho', 'Máquina'),
  E('dips', 'Fondos en paralelas', 'Pecho', 'Peso corporal', 'bw'),
  E('pushup', 'Flexiones', 'Pecho', 'Peso corporal', 'bw'),
  // Espalda
  E('pullup', 'Dominadas', 'Espalda', 'Peso corporal', 'bw'),
  E('chinup', 'Dominadas supinas', 'Espalda', 'Peso corporal', 'bw'),
  E('lat-pulldown', 'Jalón al pecho', 'Espalda', 'Polea'),
  E('close-pulldown', 'Jalón agarre estrecho', 'Espalda', 'Polea'),
  E('bb-row', 'Remo con barra', 'Espalda', 'Barra'),
  E('db-row', 'Remo con mancuerna', 'Espalda', 'Mancuernas'),
  E('cable-row', 'Remo en polea baja', 'Espalda', 'Polea'),
  E('machine-row', 'Remo en máquina', 'Espalda', 'Máquina'),
  E('t-row', 'Remo en T', 'Espalda', 'Barra'),
  E('deadlift', 'Peso muerto', 'Espalda', 'Barra'),
  E('cable-pullover', 'Pullover en polea', 'Espalda', 'Polea'),
  E('hyperext', 'Hiperextensiones', 'Espalda', 'Peso corporal', 'bw'),
  E('shrug', 'Encogimientos', 'Espalda', 'Mancuernas'),
  E('inverted-row', 'Remo invertido', 'Espalda', 'Peso corporal', 'bw'),
  // Hombros
  E('ohp', 'Press militar', 'Hombros', 'Barra'),
  E('db-shoulder', 'Press de hombros con mancuernas', 'Hombros', 'Mancuernas'),
  E('arnold', 'Press Arnold', 'Hombros', 'Mancuernas'),
  E('machine-shoulder', 'Press de hombros en máquina', 'Hombros', 'Máquina'),
  E('lateral-raise', 'Elevaciones laterales', 'Hombros', 'Mancuernas'),
  E('cable-lateral', 'Elevaciones laterales en polea', 'Hombros', 'Polea'),
  E('front-raise', 'Elevaciones frontales', 'Hombros', 'Mancuernas'),
  E('rear-fly', 'Pájaros', 'Hombros', 'Mancuernas'),
  E('reverse-pec', 'Contractor inverso', 'Hombros', 'Máquina'),
  E('face-pull', 'Face pull', 'Hombros', 'Polea'),
  E('upright-row', 'Remo al mentón', 'Hombros', 'Barra'),
  // Bíceps
  E('bb-curl', 'Curl con barra', 'Bíceps', 'Barra'),
  E('ez-curl', 'Curl con barra Z', 'Bíceps', 'Barra Z'),
  E('db-curl', 'Curl con mancuernas', 'Bíceps', 'Mancuernas'),
  E('hammer', 'Curl martillo', 'Bíceps', 'Mancuernas'),
  E('preacher', 'Curl predicador', 'Bíceps', 'Barra Z'),
  E('cable-curl', 'Curl en polea', 'Bíceps', 'Polea'),
  E('conc-curl', 'Curl concentrado', 'Bíceps', 'Mancuernas'),
  E('incline-curl', 'Curl inclinado', 'Bíceps', 'Mancuernas'),
  // Tríceps
  E('pushdown', 'Extensión de tríceps en polea', 'Tríceps', 'Polea'),
  E('rope-pushdown', 'Extensión de tríceps con cuerda', 'Tríceps', 'Polea'),
  E('skullcrusher', 'Press francés', 'Tríceps', 'Barra Z'),
  E('oh-ext', 'Extensión por encima de la cabeza', 'Tríceps', 'Mancuernas'),
  E('bench-dips', 'Fondos en banco', 'Tríceps', 'Peso corporal', 'bw'),
  E('kickback', 'Patada de tríceps', 'Tríceps', 'Mancuernas'),
  E('cg-bench', 'Press banca agarre cerrado', 'Tríceps', 'Barra'),
  // Antebrazos
  E('wrist-curl', 'Curl de muñeca', 'Antebrazos', 'Barra'),
  E('farmer', 'Paseo del granjero', 'Antebrazos', 'Mancuernas'),
  E('dead-hang', 'Colgarse de la barra', 'Antebrazos', 'Peso corporal', 'time'),
  // Cuádriceps
  E('squat', 'Sentadilla', 'Cuádriceps', 'Barra'),
  E('front-squat', 'Sentadilla frontal', 'Cuádriceps', 'Barra'),
  E('goblet', 'Sentadilla goblet', 'Cuádriceps', 'Kettlebell'),
  E('leg-press', 'Prensa de piernas', 'Cuádriceps', 'Máquina'),
  E('hack-squat', 'Sentadilla hack', 'Cuádriceps', 'Máquina'),
  E('leg-ext', 'Extensión de cuádriceps', 'Cuádriceps', 'Máquina'),
  E('lunge', 'Zancadas', 'Cuádriceps', 'Mancuernas'),
  E('bulgarian', 'Sentadilla búlgara', 'Cuádriceps', 'Mancuernas'),
  E('step-up', 'Subidas al cajón', 'Cuádriceps', 'Mancuernas'),
  E('bw-squat', 'Sentadilla sin peso', 'Cuádriceps', 'Peso corporal', 'bw'),
  // Isquios
  E('rdl', 'Peso muerto rumano', 'Isquios', 'Barra'),
  E('db-rdl', 'Peso muerto rumano con mancuernas', 'Isquios', 'Mancuernas'),
  E('lying-curl', 'Curl femoral tumbado', 'Isquios', 'Máquina'),
  E('seated-curl', 'Curl femoral sentado', 'Isquios', 'Máquina'),
  E('good-morning', 'Buenos días', 'Isquios', 'Barra'),
  E('nordic', 'Curl nórdico', 'Isquios', 'Peso corporal', 'bw'),
  // Glúteos
  E('hip-thrust', 'Hip thrust', 'Glúteos', 'Barra'),
  E('glute-bridge', 'Puente de glúteo', 'Glúteos', 'Peso corporal', 'bw'),
  E('cable-kickback', 'Patada de glúteo en polea', 'Glúteos', 'Polea'),
  E('abductor', 'Abductores en máquina', 'Glúteos', 'Máquina'),
  E('adductor', 'Aductores en máquina', 'Glúteos', 'Máquina'),
  E('sumo-deadlift', 'Peso muerto sumo', 'Glúteos', 'Barra'),
  // Gemelos
  E('calf-stand', 'Elevación de talones de pie', 'Gemelos', 'Máquina'),
  E('calf-seated', 'Elevación de talones sentado', 'Gemelos', 'Máquina'),
  E('calf-press', 'Gemelos en prensa', 'Gemelos', 'Máquina'),
  // Core
  E('plank', 'Plancha', 'Core', 'Peso corporal', 'time'),
  E('side-plank', 'Plancha lateral', 'Core', 'Peso corporal', 'time'),
  E('crunch', 'Crunch abdominal', 'Core', 'Peso corporal', 'bw'),
  E('cable-crunch', 'Crunch en polea', 'Core', 'Polea'),
  E('hanging-raise', 'Elevación de piernas colgado', 'Core', 'Peso corporal', 'bw'),
  E('ab-wheel', 'Rueda abdominal', 'Core', 'Peso corporal', 'bw'),
  E('russian-twist', 'Giros rusos', 'Core', 'Peso corporal', 'bw'),
  E('pallof', 'Press Pallof', 'Core', 'Polea'),
  // Cuerpo completo
  E('kb-swing', 'Swing con kettlebell', 'Cuerpo completo', 'Kettlebell'),
  E('clean', 'Cargada', 'Cuerpo completo', 'Barra'),
  E('thruster', 'Thruster', 'Cuerpo completo', 'Barra'),
  E('burpee', 'Burpees', 'Cuerpo completo', 'Peso corporal', 'bw'),
  // Cardio
  E('treadmill', 'Cinta de correr', 'Cardio', 'Máquina', 'cardio'),
  E('bike', 'Bicicleta estática', 'Cardio', 'Máquina', 'cardio'),
  E('elliptical', 'Elíptica', 'Cardio', 'Máquina', 'cardio'),
  E('rower', 'Remo ergómetro', 'Cardio', 'Máquina', 'cardio'),
  E('stairs', 'Escaladora', 'Cardio', 'Máquina', 'time'),
  E('jump-rope', 'Saltar a la comba', 'Cardio', 'Otro', 'time'),
  E('run', 'Correr', 'Cardio', 'Otro', 'cardio'),
  E('walk', 'Caminar', 'Cardio', 'Otro', 'cardio'),
];

// Rutinas sugeridas que la persona puede añadir con un toque.
// sets: series objetivo · reps: rango objetivo (texto)
const R = (exId, sets, reps) => ({ exId, sets, reps });
export const TEMPLATES = [
  {
    group: 'Cuerpo completo · principiante',
    desc: '3 días a la semana, alternando A y B.',
    routines: [
      { name: 'Cuerpo completo A', exercises: [R('squat', 3, '8-10'), R('bench', 3, '8-10'), R('bb-row', 3, '8-10'), R('ohp', 2, '10-12'), R('plank', 3, '30-45 s')] },
      { name: 'Cuerpo completo B', exercises: [R('deadlift', 3, '5-6'), R('db-incline', 3, '10-12'), R('lat-pulldown', 3, '10-12'), R('lunge', 3, '10-12'), R('hanging-raise', 3, '10-15')] },
    ],
  },
  {
    group: 'Torso / Pierna',
    desc: '4 días: torso, pierna, descanso, torso, pierna.',
    routines: [
      { name: 'Torso', exercises: [R('bench', 4, '6-8'), R('bb-row', 4, '6-8'), R('db-shoulder', 3, '8-10'), R('lat-pulldown', 3, '10-12'), R('db-curl', 3, '10-12'), R('pushdown', 3, '10-12')] },
      { name: 'Pierna', exercises: [R('squat', 4, '6-8'), R('rdl', 3, '8-10'), R('leg-press', 3, '10-12'), R('lying-curl', 3, '10-12'), R('calf-stand', 4, '12-15')] },
    ],
  },
  {
    group: 'Empuje / Tirón / Pierna',
    desc: 'La clásica PPL, de 3 a 6 días a la semana.',
    routines: [
      { name: 'Empuje', exercises: [R('bench', 4, '6-8'), R('ohp', 3, '8-10'), R('db-incline', 3, '10-12'), R('lateral-raise', 4, '12-15'), R('rope-pushdown', 3, '10-12')] },
      { name: 'Tirón', exercises: [R('deadlift', 3, '5'), R('pullup', 4, '6-10'), R('cable-row', 3, '10-12'), R('face-pull', 3, '12-15'), R('hammer', 3, '10-12')] },
      { name: 'Pierna', exercises: [R('squat', 4, '6-8'), R('rdl', 3, '8-10'), R('bulgarian', 3, '10'), R('leg-ext', 3, '12-15'), R('calf-seated', 4, '12-15')] },
    ],
  },
  {
    group: 'Fuerza 5×5',
    desc: 'Pocos ejercicios básicos, subiendo peso cada sesión.',
    routines: [
      { name: '5×5 A', exercises: [R('squat', 5, '5'), R('bench', 5, '5'), R('bb-row', 5, '5')] },
      { name: '5×5 B', exercises: [R('squat', 5, '5'), R('ohp', 5, '5'), R('deadlift', 1, '5')] },
    ],
  },
];
