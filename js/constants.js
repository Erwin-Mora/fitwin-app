/* FITWIN v3.9.18 - js/constants.js (Capa 0: constantes, catálogos y configuración) */

// -------------------- Constantes globales --------------------
export const APP_VERSION = '3.9.18';
export const NAV_STATE_KEY = 'fitwin_nav_state';
export const LAST_QUOTE_IDX_KEY = 'fitwin_last_quote_idx';
export const STORAGE_KEY = 'fitwin_data_v1'; // Clave histórica para compatibilidad total
export const BACKUP_V1_KEY = 'fitwin_backup_v1';
export const BACKUP_V2_KEY = 'fitwin_backup_v2';
export const CORRUPT_BACKUP_KEY = 'fitwin_corrupt_backup';
export const LB_PER_KG = 2.20462;
export const HISTORY_PAGE_SIZE = 6;
export const FREE_EX_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';

// Pesos de referencia por defecto para comidas favoritas precargadas (g)
export const DEFAULT_FAV_PORTION_GRAMS = {
  fav_avena: 350,
  fav_pollo: 400,
  fav_yogur: 250,
  'avena con proteina': 350,
  'pollo con arroz': 400,
  'yogurt griego con fruta': 250
};

// Exactamente 30 frases motivacionales diarias (cambia según día del año)
export const DAILY_QUOTES = [
  'Solo compite con tu yo de ayer.',
  'La disciplina construye lo que la motivación promete.',
  'Nadie entrena por ti. Haz que cuente.',
  'Un entreno más cerca de quien quieres ser.',
  'El peso no miente: el esfuerzo se nota.',
  'Hoy se entrena, con ganas o sin ellas.',
  'Cada serie bien hecha suma.',
  'El progreso lento sigue siendo progreso.',
  'Respeta el descanso, exige en la serie.',
  'No busques perfección, busca constancia.',
  'Lo difícil hoy será tu calentamiento mañana.',
  'Entrena con propósito, no por cumplir.',
  'Tu versión más fuerte se construye en silencio.',
  'Sube el nivel, no las excusas.',
  'La técnica primero, el ego después.',
  'Cumple contigo antes que con nadie.',
  'Paciencia en el proceso, intensidad en cada serie.',
  'Un día a la vez, una serie a la vez.',
  'Donde otros frenan, tú mejoras.',
  'El hábito gana cuando las ganas fallan.',
  'Haz que cada repetición valga.',
  'No te saltes el trabajo que te da resultados.',
  'Fuerza es volver incluso en los días pesados.',
  'El cambio se nota cuando nadie está mirando.',
  'Enfócate en ejecutar bien lo que toca hoy.',
  'Pequeñas mejoras diarias crean grandes cambios.',
  'Confía en tu plan y ejecútalo.',
  'Menos dudas, más acción.',
  'Tu cuerpo responde a lo que repites cada semana.',
  'Termina hoy mejor de como empezaste.'
];

export const MONTHS_ES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
];
export const MONTHS_SHORT_ES = [
  'ene', 'feb', 'mar', 'abr', 'may', 'jun',
  'jul', 'ago', 'sep', 'oct', 'nov', 'dic'
];
export const WEEKDAYS_ES = [
  'domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'
];
export const WEEKDAYS_SHORT_ES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
export const WEEKDAYS_MON_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

// -------------------- Íconos SVG vectoriales (cero emojis) --------------------
export const ICONS = {
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  play: '<polygon points="6 4 20 12 6 20 6 4"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  dumbbell: '<line x1="6.5" y1="12" x2="17.5" y2="12"/><rect x="4" y="6.5" width="2.5" height="11" rx="1"/><rect x="1.5" y="8.5" width="2.5" height="7" rx="1"/><rect x="17.5" y="6.5" width="2.5" height="11" rx="1"/><rect x="20" y="8.5" width="2.5" height="7" rx="1"/>',
  globe: '<circle cx="12" cy="12" r="9"/><line x1="3" y1="12" x2="21" y2="12"/><path d="M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  chevronRight: '<polyline points="9 18 15 12 9 6"/>'
};

export function icon(name, size = 16) {
  const body = ICONS[name] || ICONS.target;
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

// -------------------- Avatares minimalistas SVG + logo FITWIN --------------------
export const AVATAR_PRESETS = [
  { id: 'logo', label: 'Logo FITWIN', svg: '<svg viewBox="0 0 64 64" fill="none"><rect width="64" height="64" fill="#0C0D0E"/><g transform="translate(5 21.2) scale(0.15)"><g fill="#FFFFFF"><polygon points="15,59 24,59 21,85 12,85"/><polygon points="33,37 45,37 37,107 25,107"/><polygon points="54,23 69,23 58,121 43,121"/><polygon points="67,66 85,66 83,78 65,78"/></g><g><path fill="#FFFFFF" d="M88,21 L178,21 L168,42 L117,42 L110,62 L152,62 L143,80 L103,80 L94,104 L108,104 L85,123 L78,123 L84,103 L74,99 L98,42 Z"/><path fill="#C8F53B" d="M170,40 L189,40 L186,93 L214,32 L233,32 L235,95 L268,21 L291,21 L252,123 L231,123 L228,64 L199,123 L178,123 Z"/></g><g fill="#C8F53B"><polygon points="271,66 289,66 287,78 269,78"/><polygon points="296,23 311,23 300,121 285,121"/><polygon points="319,37 331,37 323,107 311,107"/><polygon points="339,59 348,59 345,85 336,85"/></g></g></svg>' },
  { id: 'av_barbell', label: 'Atleta barra', svg: '<svg viewBox="0 0 64 64" fill="none"><rect width="64" height="64" fill="#1F2226"/><rect x="11" y="25" width="6" height="14" rx="2" fill="#C8F53B"/><rect x="17" y="20" width="7" height="24" rx="2" fill="#F5F7FA"/><rect x="24" y="29" width="16" height="6" rx="1.5" fill="#F5F7FA"/><rect x="40" y="20" width="7" height="24" rx="2" fill="#F5F7FA"/><rect x="47" y="25" width="6" height="14" rx="2" fill="#C8F53B"/></svg>' },
  { id: 'av_runner', label: 'Energía', svg: '<svg viewBox="0 0 64 64" fill="none"><rect width="64" height="64" fill="#1F2226"/><polygon points="35 12 16 35 31 35 28 52 48 29 33 29 35 12" stroke="#C8F53B" stroke-width="3" stroke-linejoin="round" fill="rgba(200,245,59,0.18)"/></svg>' },
  { id: 'av_shield', label: 'Fuerza', svg: '<svg viewBox="0 0 64 64" fill="none"><rect width="64" height="64" fill="#1F2226"/><path d="M32 13L49 20v12c0 11-7 17-17 20-10-3-17-9-17-20V20l17-7z" stroke="#F5F7FA" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="31" r="6" fill="#C8F53B"/></svg>' },
  { id: 'av_peak', label: 'Cumbre', svg: '<svg viewBox="0 0 64 64" fill="none"><rect width="64" height="64" fill="#1F2226"/><path d="M12 45L26 22l9 13 6-8 11 18H12z" stroke="#C8F53B" stroke-width="3" stroke-linejoin="round" fill="rgba(200,245,59,0.16)"/></svg>' },
  { id: 'av_user', label: 'Minimal', svg: '<svg viewBox="0 0 64 64" fill="none"><rect width="64" height="64" fill="#1F2226"/><circle cx="32" cy="24" r="9" stroke="#F5F7FA" stroke-width="3"/><path d="M15 51c2-9 9-14 17-14s15 5 17 14" stroke="#C8F53B" stroke-width="3" stroke-linecap="round"/></svg>' }
];

// -------------------- Grupos musculares: mapeo exacto 1 a 1 (15 imágenes) --------------------
export const MUSCLE_IMAGE_MAP = {
  pecho: 'assets/muscles/pecho.jpeg',
  espalda: 'assets/muscles/espalda.jpeg',
  hombros: 'assets/muscles/hombros.jpeg',
  'hombro-posterior': 'assets/muscles/hombro-posterior.jpeg',
  trapecio: 'assets/muscles/trapecio.jpeg',
  lumbar: 'assets/muscles/lumbar.jpeg',
  biceps: 'assets/muscles/biceps.jpeg',
  triceps: 'assets/muscles/triceps.jpeg',
  antebrazos: 'assets/muscles/antebrazos.jpeg',
  abdomen: 'assets/muscles/abdomen.jpeg',
  cuadriceps: 'assets/muscles/cuadriceps.jpeg',
  isquiotibiales: 'assets/muscles/isquiotibiales.jpeg',
  gluteos: 'assets/muscles/gluteos.jpeg',
  pantorrillas: 'assets/muscles/pantorrillas.jpeg',
  fullbody: 'assets/muscles/fullbody.jpeg'
};

export const MUSCLE_KEYS = Object.keys(MUSCLE_IMAGE_MAP);

export const MUSCLE_LABELS = {
  pecho: 'Pecho',
  espalda: 'Espalda',
  hombros: 'Hombros',
  'hombro-posterior': 'Hombro posterior',
  trapecio: 'Trapecio',
  lumbar: 'Lumbar',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  antebrazos: 'Antebrazos',
  abdomen: 'Abdomen',
  cuadriceps: 'Cuádriceps',
  isquiotibiales: 'Isquiotibiales',
  gluteos: 'Glúteos',
  pantorrillas: 'Pantorrillas',
  fullbody: 'Full Body'
};

export const MUSCLE_ALIAS_MAP = {
  pecho: 'pecho',
  pectorales: 'pecho',
  espalda: 'espalda',
  dorsales: 'espalda',
  hombros: 'hombros',
  hombro: 'hombros',
  deltoides: 'hombros',
  'hombro posterior': 'hombro-posterior',
  'hombro-posterior': 'hombro-posterior',
  'deltoide posterior': 'hombro-posterior',
  'deltoides posterior': 'hombro-posterior',
  trapecio: 'trapecio',
  trapecios: 'trapecio',
  lumbar: 'lumbar',
  lumbares: 'lumbar',
  'espalda baja': 'lumbar',
  biceps: 'biceps',
  triceps: 'triceps',
  antebrazos: 'antebrazos',
  antebrazo: 'antebrazos',
  abdomen: 'abdomen',
  abdominales: 'abdomen',
  core: 'abdomen',
  'core/abdomen': 'abdomen',
  'core / abdomen': 'abdomen',
  cuadriceps: 'cuadriceps',
  isquiotibiales: 'isquiotibiales',
  femoral: 'isquiotibiales',
  femorales: 'isquiotibiales',
  gluteos: 'gluteos',
  gluteo: 'gluteos',
  pantorrillas: 'pantorrillas',
  gemelos: 'pantorrillas',
  'full body': 'fullbody',
  fullbody: 'fullbody',
  'cuerpo completo': 'fullbody'
};

export const GROUP_PRESETS = [
  { name: 'Pecho', muscle: 'pecho' },
  { name: 'Espalda', muscle: 'espalda' },
  { name: 'Hombros', muscle: 'hombros' },
  { name: 'Trapecio', muscle: 'trapecio' },
  { name: 'Lumbar', muscle: 'lumbar' },
  { name: 'Bíceps', muscle: 'biceps' },
  { name: 'Tríceps', muscle: 'triceps' },
  { name: 'Antebrazos', muscle: 'antebrazos' },
  { name: 'Abdomen', muscle: 'abdomen' },
  { name: 'Cuádriceps', muscle: 'cuadriceps' },
  { name: 'Isquiotibiales', muscle: 'isquiotibiales' },
  { name: 'Glúteos', muscle: 'gluteos' },
  { name: 'Pantorrillas', muscle: 'pantorrillas' },
  { name: 'Full Body', muscle: 'fullbody' }
];

// -------------------- Niveles de experiencia y Top 3 rutinas recomendadas (v3.9.9) --------------------
export const EXPERIENCE_LEVELS = [
  { id: 'novato', label: 'Novato', hint: '0–1 año entrenando' },
  { id: 'intermedio', label: 'Intermedio', hint: '1–3 años constantes' },
  { id: 'avanzado', label: 'Avanzado', hint: '3+ años de progreso' }
];

export const ROUTINE_RECOMMENDATIONS = {
  novato: [
    { id: 'full_body', reason: '3 días · alta frecuencia para dominar básicos' },
    { id: 'upper_lower', reason: '4 días · equilibrio ideal de fuerza y recuperación' },
    { id: 'ppl_3', reason: '3 días · simple y enfocada por patrón' }
  ],
  intermedio: [
    { id: 'ppl_ul', reason: '5 días · frecuencia 2× con volumen sostenible' },
    { id: 'upper_lower', reason: '4 días · sólida para fuerza e hipertrofia' },
    { id: 'bro_split', reason: '5 días · enfoque local por grupo muscular' }
  ],
  avanzado: [
    { id: 'ppl_6', reason: '6 días · alto volumen semanal frecuencia 2×' },
    { id: 'fuerza', reason: '4 días · progresión en básicos pesados' },
    { id: 'heavy_duty', reason: '3 días · muy baja fatiga, máxima intensidad' }
  ]
};

// -------------------- Metodologías / Guías de rutina (v3.9.9) --------------------
export const ROUTINES = {
  full_body: {
    id: 'full_body',
    name: 'Full Body (3 días)',
    shortName: 'Full Body',
    daysPerWeek: 3,
    frequency: '3× / músculo',
    sets: 3,
    setsDetail: '2–3 series efectivas (2 en compuestos pesados)',
    reps: '6-10 / 8-15',
    repsDetail: '6–10 compuestos · 8–15 aislamientos',
    rir: '0-2',
    rest: 120,
    restDetail: '2–3 min compuestos · 60–90 s aislamientos',
    highlightNote: 'Prioriza técnica y progresión de cargas: realiza 2 series muy exigentes (RIR 0–2) en los básicos pesados para controlar la fatiga entre sesiones.',
    summary: 'Trabaja todo el cuerpo en cada sesión 3 días por semana. Máxima eficiencia y frecuencia para principiantes e intermedios con tiempo limitado.',
    week: [
      { day: 'Lun', label: 'Full A', isRest: false },
      { day: 'Mar', label: 'Libre', isRest: true },
      { day: 'Mié', label: 'Full B', isRest: false },
      { day: 'Jue', label: 'Libre', isRest: true },
      { day: 'Vie', label: 'Full C', isRest: false },
      { day: 'Sáb', label: 'Libre', isRest: true },
      { day: 'Dom', label: 'Libre', isRest: true }
    ],
    days: [
      { title: 'Sesión A', weekIndices: [0], items: [
        { name: 'Sentadilla con barra', muscle: 'cuadriceps', sets: 2, reps: '6-8', rir: '1-2', type: 'compuesto' },
        { name: 'Press de banca', muscle: 'pecho', sets: 2, reps: '6-8', rir: '1-2', type: 'compuesto' },
        { name: 'Remo con barra', muscle: 'espalda', sets: 3, reps: '8-10', rir: '1-2', type: 'compuesto' },
        { name: 'Elevaciones laterales', muscle: 'hombros', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Curl de bíceps', muscle: 'biceps', sets: 2, reps: '10-12', rir: '0-1', type: 'aislamiento' },
        { name: 'Plancha abdominal', muscle: 'abdomen', sets: 3, reps: '45-60s', rir: '1-2', type: 'aislamiento' }
      ] },
      { title: 'Sesión B', weekIndices: [2], items: [
        { name: 'Peso muerto rumano', muscle: 'isquiotibiales', sets: 2, reps: '6-10', rir: '1-2', type: 'compuesto' },
        { name: 'Press inclinado con mancuernas', muscle: 'pecho', sets: 3, reps: '8-10', rir: '1-2', type: 'compuesto' },
        { name: 'Jalón al pecho', muscle: 'espalda', sets: 3, reps: '8-12', rir: '1-2', type: 'compuesto' },
        { name: 'Prensa de piernas', muscle: 'cuadriceps', sets: 2, reps: '8-10', rir: '1-2', type: 'compuesto' },
        { name: 'Extensión de tríceps', muscle: 'triceps', sets: 2, reps: '10-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Elevación de talones de pie', muscle: 'pantorrillas', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' }
      ] },
      { title: 'Sesión C', weekIndices: [4], items: [
        { name: 'Sentadilla búlgara', muscle: 'cuadriceps', sets: 2, reps: '8-10', rir: '1-2', type: 'compuesto' },
        { name: 'Press militar con mancuernas', muscle: 'hombros', sets: 2, reps: '6-10', rir: '1-2', type: 'compuesto' },
        { name: 'Remo en polea baja', muscle: 'espalda', sets: 3, reps: '8-12', rir: '1-2', type: 'compuesto' },
        { name: 'Curl femoral sentado', muscle: 'isquiotibiales', sets: 3, reps: '10-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Face pull', muscle: 'hombros', sets: 2, reps: '12-15', rir: '0-2', type: 'aislamiento' },
        { name: 'Crunch en polea', muscle: 'abdomen', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' }
      ] }
    ]
  },
  upper_lower: {
    id: 'upper_lower',
    name: 'Upper / Lower (4 días)',
    shortName: 'Upper/Lower',
    daysPerWeek: 4,
    frequency: '2× / músculo',
    sets: 2,
    setsDetail: '2–3 series (2 de alta intensidad en compuestos)',
    reps: '6-10 / 8-15',
    repsDetail: '6–10 compuestos · 8–15 aislamientos',
    rir: '0-2',
    rest: 120,
    restDetail: '2–3 min compuestos · 60–90 s aislamientos',
    highlightNote: 'En Upper/Lower destaca realizar 2 series efectivas de alta intensidad (RIR 0–1) en ejercicios compuestos pesados, y 2–3 series en aislamientos para recuperar rápido y progresar cada semana.',
    summary: 'Alterna sesiones de tren superior y tren inferior 4 días por semana. Equilibrio sobresaliente entre frecuencia, intensidad, fuerza e hipertrofia.',
    week: [
      { day: 'Lun', label: 'Torso A', isRest: false },
      { day: 'Mar', label: 'Pierna A', isRest: false },
      { day: 'Mié', label: 'Libre', isRest: true },
      { day: 'Jue', label: 'Torso B', isRest: false },
      { day: 'Vie', label: 'Pierna B', isRest: false },
      { day: 'Sáb', label: 'Libre', isRest: true },
      { day: 'Dom', label: 'Libre', isRest: true }
    ],
    days: [
      { title: 'Torso A', weekIndices: [0], items: [
        { name: 'Press de banca', muscle: 'pecho', sets: 2, reps: '6-8', rir: '0-1', type: 'compuesto' },
        { name: 'Remo con barra', muscle: 'espalda', sets: 2, reps: '6-10', rir: '0-1', type: 'compuesto' },
        { name: 'Press militar con mancuernas', muscle: 'hombros', sets: 2, reps: '8-10', rir: '1-2', type: 'compuesto' },
        { name: 'Jalón al pecho', muscle: 'espalda', sets: 3, reps: '8-12', rir: '0-1', type: 'compuesto' },
        { name: 'Elevaciones laterales', muscle: 'hombros', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Extensión de tríceps', muscle: 'triceps', sets: 2, reps: '10-15', rir: '0-1', type: 'aislamiento' }
      ] },
      { title: 'Pierna A', weekIndices: [1], items: [
        { name: 'Sentadilla con barra', muscle: 'cuadriceps', sets: 2, reps: '6-8', rir: '0-1', type: 'compuesto' },
        { name: 'Peso muerto rumano', muscle: 'isquiotibiales', sets: 2, reps: '6-10', rir: '0-1', type: 'compuesto' },
        { name: 'Prensa de piernas', muscle: 'cuadriceps', sets: 2, reps: '8-12', rir: '0-1', type: 'compuesto' },
        { name: 'Curl femoral sentado', muscle: 'isquiotibiales', sets: 3, reps: '10-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Elevación de talones de pie', muscle: 'pantorrillas', sets: 3, reps: '10-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Crunch en polea', muscle: 'abdomen', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' }
      ] },
      { title: 'Torso B', weekIndices: [3], items: [
        { name: 'Press inclinado con mancuernas', muscle: 'pecho', sets: 2, reps: '6-10', rir: '0-1', type: 'compuesto' },
        { name: 'Dominadas', muscle: 'espalda', sets: 2, reps: '6-10', rir: '0-2', type: 'compuesto' },
        { name: 'Remo en polea baja', muscle: 'espalda', sets: 2, reps: '8-12', rir: '0-1', type: 'compuesto' },
        { name: 'Pec deck', muscle: 'pecho', sets: 2, reps: '10-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Face pull', muscle: 'hombros', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Curl martillo', muscle: 'biceps', sets: 2, reps: '10-12', rir: '0-1', type: 'aislamiento' }
      ] },
      { title: 'Pierna B', weekIndices: [4], items: [
        { name: 'Hack squat', muscle: 'cuadriceps', sets: 2, reps: '6-10', rir: '0-1', type: 'compuesto' },
        { name: 'Hip thrust con barra', muscle: 'gluteos', sets: 2, reps: '8-10', rir: '0-1', type: 'compuesto' },
        { name: 'Curl femoral acostado', muscle: 'isquiotibiales', sets: 3, reps: '10-12', rir: '0-1', type: 'aislamiento' },
        { name: 'Extensión de cuádriceps', muscle: 'cuadriceps', sets: 3, reps: '10-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Elevación de talones sentado', muscle: 'pantorrillas', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Elevación de piernas colgado', muscle: 'abdomen', sets: 3, reps: '10-15', rir: '0-2', type: 'aislamiento' }
      ] }
    ]
  },
  ppl_3: {
    id: 'ppl_3',
    name: 'PPL (3 días)',
    shortName: 'PPL 3d',
    daysPerWeek: 3,
    frequency: '1× / músculo',
    sets: 3,
    setsDetail: '2–3 series efectivas de alta calidad',
    reps: '6-10 / 8-15',
    repsDetail: '6–10 compuestos · 8–15 aislamientos',
    rir: '0-2',
    rest: 120,
    restDetail: '2–3 min compuestos · 60–90 s aislamientos',
    highlightNote: 'Al entrenar cada músculo una vez por semana, asegúrate de llevar tus 2–3 series efectivas cerca del fallo (RIR 0–1) con técnica estricta.',
    summary: 'Versión compacta de Empuje, Tirón y Pierna. Ideal si solo dispones de 3 días pero quieres sesiones enfocadas por patrón de movimiento.',
    week: [
      { day: 'Lun', label: 'Empuje', isRest: false },
      { day: 'Mar', label: 'Libre', isRest: true },
      { day: 'Mié', label: 'Tirón', isRest: false },
      { day: 'Jue', label: 'Libre', isRest: true },
      { day: 'Vie', label: 'Pierna', isRest: false },
      { day: 'Sáb', label: 'Libre', isRest: true },
      { day: 'Dom', label: 'Libre', isRest: true }
    ],
    days: [
      { title: 'Día de Empuje', weekIndices: [0], items: [
        { name: 'Press de banca', muscle: 'pecho', sets: 3, reps: '6-8', rir: '0-1', type: 'compuesto' },
        { name: 'Press inclinado con mancuernas', muscle: 'pecho', sets: 3, reps: '8-10', rir: '0-2', type: 'compuesto' },
        { name: 'Press militar con mancuernas', muscle: 'hombros', sets: 2, reps: '8-10', rir: '1-2', type: 'compuesto' },
        { name: 'Pec deck', muscle: 'pecho', sets: 2, reps: '10-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Elevaciones laterales', muscle: 'hombros', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Extensión en polea con cuerda', muscle: 'triceps', sets: 3, reps: '10-15', rir: '0-1', type: 'aislamiento' }
      ] },
      { title: 'Día de Tirón', weekIndices: [2], items: [
        { name: 'Jalón al pecho', muscle: 'espalda', sets: 3, reps: '6-10', rir: '0-1', type: 'compuesto' },
        { name: 'Remo con barra', muscle: 'espalda', sets: 2, reps: '6-10', rir: '0-2', type: 'compuesto' },
        { name: 'Remo en polea baja', muscle: 'espalda', sets: 3, reps: '8-12', rir: '0-1', type: 'compuesto' },
        { name: 'Pullover en polea', muscle: 'espalda', sets: 2, reps: '10-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Curl con barra Z', muscle: 'biceps', sets: 3, reps: '8-12', rir: '0-1', type: 'aislamiento' },
        { name: 'Curl martillo', muscle: 'biceps', sets: 2, reps: '10-12', rir: '0-1', type: 'aislamiento' }
      ] },
      { title: 'Día de Pierna', weekIndices: [4], items: [
        { name: 'Sentadilla con barra', muscle: 'cuadriceps', sets: 3, reps: '6-8', rir: '0-1', type: 'compuesto' },
        { name: 'Peso muerto rumano', muscle: 'isquiotibiales', sets: 2, reps: '6-10', rir: '0-2', type: 'compuesto' },
        { name: 'Prensa de piernas', muscle: 'cuadriceps', sets: 2, reps: '8-12', rir: '0-1', type: 'compuesto' },
        { name: 'Curl femoral sentado', muscle: 'isquiotibiales', sets: 3, reps: '10-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Elevación de talones de pie', muscle: 'pantorrillas', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Crunch en polea', muscle: 'abdomen', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' }
      ] }
    ]
  },
  ppl_6: {
    id: 'ppl_6',
    name: 'PPL (6 días)',
    shortName: 'PPL 6d',
    daysPerWeek: 6,
    frequency: '2× / músculo',
    sets: 3,
    setsDetail: '2–3 series efectivas por ejercicio',
    reps: '6-10 / 8-15',
    repsDetail: '6–10 compuestos · 8–15 aislamientos',
    rir: '0-2',
    rest: 90,
    restDetail: '2–3 min compuestos · 60–90 s aislamientos',
    highlightNote: 'Al entrenar 6 días, mantén el volumen diario controlado (2–3 series por ejercicio) y duerme bien para sostener el rendimiento en la segunda vuelta de la semana.',
    summary: 'Empuje, Tirón y Pierna dos veces por semana para maximizar el volumen semanal de calidad en usuarios con buena recuperación.',
    week: [
      { day: 'Lun', label: 'Empuje A', isRest: false },
      { day: 'Mar', label: 'Tirón A', isRest: false },
      { day: 'Mié', label: 'Pierna A', isRest: false },
      { day: 'Jue', label: 'Empuje B', isRest: false },
      { day: 'Vie', label: 'Tirón B', isRest: false },
      { day: 'Sáb', label: 'Pierna B', isRest: false },
      { day: 'Dom', label: 'Libre', isRest: true }
    ],
    days: [
      { title: 'Empuje A', weekIndices: [0], items: [
        { name: 'Press de banca', muscle: 'pecho', sets: 2, reps: '6-8', rir: '0-2', type: 'compuesto' },
        { name: 'Press inclinado con mancuernas', muscle: 'pecho', sets: 3, reps: '8-12', rir: '0-1', type: 'compuesto' },
        { name: 'Press militar con mancuernas', muscle: 'hombros', sets: 2, reps: '8-10', rir: '1-2', type: 'compuesto' },
        { name: 'Elevaciones laterales', muscle: 'hombros', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Extensión de tríceps', muscle: 'triceps', sets: 3, reps: '10-12', rir: '0-1', type: 'aislamiento' }
      ] },
      { title: 'Tirón A', weekIndices: [1], items: [
        { name: 'Jalón al pecho', muscle: 'espalda', sets: 3, reps: '8-12', rir: '0-1', type: 'compuesto' },
        { name: 'Remo con barra', muscle: 'espalda', sets: 2, reps: '6-10', rir: '1-2', type: 'compuesto' },
        { name: 'Remo en polea baja', muscle: 'espalda', sets: 2, reps: '8-12', rir: '0-1', type: 'compuesto' },
        { name: 'Curl con barra Z', muscle: 'biceps', sets: 3, reps: '8-12', rir: '0-1', type: 'aislamiento' },
        { name: 'Curl inclinado', muscle: 'biceps', sets: 2, reps: '10-12', rir: '0-1', type: 'aislamiento' }
      ] },
      { title: 'Pierna A', weekIndices: [2], items: [
        { name: 'Sentadilla con barra', muscle: 'cuadriceps', sets: 2, reps: '6-8', rir: '1-2', type: 'compuesto' },
        { name: 'Peso muerto rumano', muscle: 'isquiotibiales', sets: 2, reps: '6-10', rir: '1-2', type: 'compuesto' },
        { name: 'Prensa de piernas', muscle: 'cuadriceps', sets: 3, reps: '8-12', rir: '0-1', type: 'compuesto' },
        { name: 'Curl femoral sentado', muscle: 'isquiotibiales', sets: 3, reps: '10-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Elevación de talones de pie', muscle: 'pantorrillas', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' }
      ] },
      { title: 'Empuje B', weekIndices: [3], items: [
        { name: 'Press inclinado con barra', muscle: 'pecho', sets: 2, reps: '6-10', rir: '0-2', type: 'compuesto' },
        { name: 'Press plano con mancuernas', muscle: 'pecho', sets: 2, reps: '8-12', rir: '0-1', type: 'compuesto' },
        { name: 'Aperturas en polea', muscle: 'pecho', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Elevaciones laterales en polea', muscle: 'hombros', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Press francés', muscle: 'triceps', sets: 3, reps: '8-12', rir: '0-1', type: 'aislamiento' }
      ] },
      { title: 'Tirón B', weekIndices: [4], items: [
        { name: 'Dominadas', muscle: 'espalda', sets: 2, reps: '6-10', rir: '1-2', type: 'compuesto' },
        { name: 'Remo con mancuerna', muscle: 'espalda', sets: 3, reps: '8-12', rir: '0-1', type: 'compuesto' },
        { name: 'Pullover en polea', muscle: 'espalda', sets: 2, reps: '10-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Curl martillo', muscle: 'biceps', sets: 3, reps: '10-12', rir: '0-1', type: 'aislamiento' },
        { name: 'Curl en polea', muscle: 'biceps', sets: 2, reps: '10-12', rir: '0-1', type: 'aislamiento' }
      ] },
      { title: 'Pierna B', weekIndices: [5], items: [
        { name: 'Hack squat', muscle: 'cuadriceps', sets: 2, reps: '6-10', rir: '0-1', type: 'compuesto' },
        { name: 'Hip thrust con barra', muscle: 'gluteos', sets: 3, reps: '8-10', rir: '0-1', type: 'compuesto' },
        { name: 'Extensión de cuádriceps', muscle: 'cuadriceps', sets: 3, reps: '10-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Curl femoral acostado', muscle: 'isquiotibiales', sets: 3, reps: '10-12', rir: '0-1', type: 'aislamiento' },
        { name: 'Elevación de talones sentado', muscle: 'pantorrillas', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Crunch en polea', muscle: 'abdomen', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' }
      ] }
    ]
  },
  ppl_ul: {
    id: 'ppl_ul',
    name: 'PPL + Upper / Lower (5 días)',
    shortName: 'PPL + U/L',
    daysPerWeek: 5,
    frequency: '2× / músculo',
    sets: 2,
    setsDetail: '2–3 series (2 de alta intensidad en compuestos)',
    reps: '6-10 / 8-15',
    repsDetail: '6–10 compuestos · 8–15 aislamientos',
    rir: '0-2',
    rest: 120,
    restDetail: '2–3 min compuestos · 60–90 s aislamientos',
    highlightNote: 'En PPL + Upper/Lower se recomienda aplicar 2 series de alta intensidad (RIR 0–1) en los compuestos pesados para sostener frecuencia 2× sin acumular fatiga innecesaria.',
    summary: 'Combina la especialización de Empuje/Tirón/Pierna con dos días de Torso y Pierna. Uno de los splits de 5 días más equilibrados y sostenibles.',
    week: [
      { day: 'Lun', label: 'Empuje', isRest: false },
      { day: 'Mar', label: 'Tirón', isRest: false },
      { day: 'Mié', label: 'Pierna A', isRest: false },
      { day: 'Jue', label: 'Libre', isRest: true },
      { day: 'Vie', label: 'Torso', isRest: false },
      { day: 'Sáb', label: 'Pierna B', isRest: false },
      { day: 'Dom', label: 'Libre', isRest: true }
    ],
    days: [
      { title: 'Empuje', weekIndices: [0], items: [
        { name: 'Press de banca', muscle: 'pecho', sets: 2, reps: '6-8', rir: '0-1', type: 'compuesto' },
        { name: 'Press inclinado con mancuernas', muscle: 'pecho', sets: 2, reps: '8-10', rir: '0-1', type: 'compuesto' },
        { name: 'Press militar con mancuernas', muscle: 'hombros', sets: 2, reps: '8-10', rir: '1-2', type: 'compuesto' },
        { name: 'Elevaciones laterales', muscle: 'hombros', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Extensión de tríceps', muscle: 'triceps', sets: 3, reps: '10-12', rir: '0-1', type: 'aislamiento' },
        { name: 'Press francés', muscle: 'triceps', sets: 2, reps: '8-12', rir: '0-1', type: 'aislamiento' }
      ] },
      { title: 'Tirón', weekIndices: [1], items: [
        { name: 'Jalón al pecho', muscle: 'espalda', sets: 2, reps: '6-10', rir: '0-1', type: 'compuesto' },
        { name: 'Remo con barra', muscle: 'espalda', sets: 2, reps: '6-10', rir: '0-1', type: 'compuesto' },
        { name: 'Remo en polea baja', muscle: 'espalda', sets: 2, reps: '8-12', rir: '0-1', type: 'compuesto' },
        { name: 'Pullover en polea', muscle: 'espalda', sets: 2, reps: '10-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Curl con barra Z', muscle: 'biceps', sets: 3, reps: '8-12', rir: '0-1', type: 'aislamiento' },
        { name: 'Curl martillo', muscle: 'biceps', sets: 2, reps: '10-12', rir: '0-1', type: 'aislamiento' }
      ] },
      { title: 'Pierna A', weekIndices: [2], items: [
        { name: 'Sentadilla con barra', muscle: 'cuadriceps', sets: 2, reps: '6-8', rir: '0-1', type: 'compuesto' },
        { name: 'Peso muerto rumano', muscle: 'isquiotibiales', sets: 2, reps: '6-10', rir: '0-1', type: 'compuesto' },
        { name: 'Prensa de piernas', muscle: 'cuadriceps', sets: 2, reps: '8-12', rir: '0-1', type: 'compuesto' },
        { name: 'Curl femoral sentado', muscle: 'isquiotibiales', sets: 3, reps: '10-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Elevación de talones de pie', muscle: 'pantorrillas', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Crunch en polea', muscle: 'abdomen', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' }
      ] },
      { title: 'Torso', weekIndices: [4], items: [
        { name: 'Press inclinado con barra', muscle: 'pecho', sets: 2, reps: '6-10', rir: '0-1', type: 'compuesto' },
        { name: 'Dominadas', muscle: 'espalda', sets: 2, reps: '6-10', rir: '0-2', type: 'compuesto' },
        { name: 'Pec deck', muscle: 'pecho', sets: 2, reps: '10-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Remo con mancuerna', muscle: 'espalda', sets: 2, reps: '8-12', rir: '0-1', type: 'compuesto' },
        { name: 'Elevaciones laterales en polea', muscle: 'hombros', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Reverse pec deck', muscle: 'hombros', sets: 2, reps: '12-15', rir: '0-1', type: 'aislamiento' }
      ] },
      { title: 'Pierna B', weekIndices: [5], items: [
        { name: 'Hack squat', muscle: 'cuadriceps', sets: 2, reps: '6-10', rir: '0-1', type: 'compuesto' },
        { name: 'Hip thrust con barra', muscle: 'gluteos', sets: 2, reps: '8-10', rir: '0-1', type: 'compuesto' },
        { name: 'Extensión de cuádriceps', muscle: 'cuadriceps', sets: 3, reps: '10-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Curl femoral acostado', muscle: 'isquiotibiales', sets: 3, reps: '10-12', rir: '0-1', type: 'aislamiento' },
        { name: 'Elevación de talones sentado', muscle: 'pantorrillas', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Elevación de piernas colgado', muscle: 'abdomen', sets: 3, reps: '10-15', rir: '0-2', type: 'aislamiento' }
      ] }
    ]
  },
  bro_split: {
    id: 'bro_split',
    name: 'Bro Split (5 días)',
    shortName: 'Bro Split',
    daysPerWeek: 5,
    frequency: '1× / músculo',
    sets: 3,
    setsDetail: '2–3 series efectivas con alto enfoque local',
    reps: '6-10 / 8-15',
    repsDetail: '6–10 compuestos · 8–15 aislamientos',
    rir: '0-2',
    rest: 90,
    restDetail: '2–3 min compuestos · 60–90 s aislamientos',
    highlightNote: 'Dedica cada sesión a un grupo principal: prioriza 2–3 series muy sólidas por ejercicio y evita acumular series basura.',
    summary: 'Un día específico por grupo muscular (Pecho, Espalda, Pierna, Hombros y Brazos). Excelente conexión mente-músculo y sesiones dinámicas.',
    week: [
      { day: 'Lun', label: 'Pecho', isRest: false },
      { day: 'Mar', label: 'Espalda', isRest: false },
      { day: 'Mié', label: 'Pierna', isRest: false },
      { day: 'Jue', label: 'Hombros', isRest: false },
      { day: 'Vie', label: 'Brazos', isRest: false },
      { day: 'Sáb', label: 'Libre', isRest: true },
      { day: 'Dom', label: 'Libre', isRest: true }
    ],
    days: [
      { title: 'Pecho', weekIndices: [0], items: [
        { name: 'Press de banca', muscle: 'pecho', sets: 3, reps: '6-8', rir: '0-1', type: 'compuesto' },
        { name: 'Press inclinado con mancuernas', muscle: 'pecho', sets: 3, reps: '8-10', rir: '0-1', type: 'compuesto' },
        { name: 'Press en máquina', muscle: 'pecho', sets: 2, reps: '8-12', rir: '0-1', type: 'compuesto' },
        { name: 'Aperturas en polea', muscle: 'pecho', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Pec deck', muscle: 'pecho', sets: 2, reps: '12-15', rir: '0-1', type: 'aislamiento' }
      ] },
      { title: 'Espalda', weekIndices: [1], items: [
        { name: 'Dominadas', muscle: 'espalda', sets: 3, reps: '6-10', rir: '0-2', type: 'compuesto' },
        { name: 'Remo con barra', muscle: 'espalda', sets: 3, reps: '6-10', rir: '0-1', type: 'compuesto' },
        { name: 'Jalón agarre estrecho', muscle: 'espalda', sets: 3, reps: '8-12', rir: '0-1', type: 'compuesto' },
        { name: 'Remo en polea baja', muscle: 'espalda', sets: 2, reps: '10-12', rir: '0-1', type: 'compuesto' },
        { name: 'Pullover en polea', muscle: 'espalda', sets: 2, reps: '12-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Hiperextensiones lumbares', muscle: 'lumbar', sets: 2, reps: '12-15', rir: '0-2', type: 'aislamiento' }
      ] },
      { title: 'Pierna', weekIndices: [2], items: [
        { name: 'Sentadilla con barra', muscle: 'cuadriceps', sets: 3, reps: '6-8', rir: '0-1', type: 'compuesto' },
        { name: 'Peso muerto rumano', muscle: 'isquiotibiales', sets: 3, reps: '8-10', rir: '0-1', type: 'compuesto' },
        { name: 'Prensa de piernas', muscle: 'cuadriceps', sets: 2, reps: '8-12', rir: '0-1', type: 'compuesto' },
        { name: 'Extensión de cuádriceps', muscle: 'cuadriceps', sets: 3, reps: '10-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Curl femoral sentado', muscle: 'isquiotibiales', sets: 3, reps: '10-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Elevación de talones de pie', muscle: 'pantorrillas', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' }
      ] },
      { title: 'Hombros y Trapecio', weekIndices: [3], items: [
        { name: 'Press militar con mancuernas', muscle: 'hombros', sets: 3, reps: '6-10', rir: '0-1', type: 'compuesto' },
        { name: 'Elevaciones laterales', muscle: 'hombros', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Elevaciones laterales en polea', muscle: 'hombros', sets: 2, reps: '12-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Reverse pec deck', muscle: 'hombros', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Encogimientos con mancuernas', muscle: 'trapecio', sets: 3, reps: '10-12', rir: '0-1', type: 'aislamiento' }
      ] },
      { title: 'Brazos y Abdomen', weekIndices: [4], items: [
        { name: 'Curl con barra Z', muscle: 'biceps', sets: 3, reps: '8-12', rir: '0-1', type: 'aislamiento' },
        { name: 'Curl martillo', muscle: 'biceps', sets: 2, reps: '10-12', rir: '0-1', type: 'aislamiento' },
        { name: 'Press francés', muscle: 'triceps', sets: 3, reps: '8-12', rir: '0-1', type: 'aislamiento' },
        { name: 'Extensión en polea con cuerda', muscle: 'triceps', sets: 2, reps: '10-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Curl de muñeca', muscle: 'antebrazos', sets: 2, reps: '12-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Crunch en polea', muscle: 'abdomen', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' }
      ] }
    ]
  },
  heavy_duty: {
    id: 'heavy_duty',
    name: 'Heavy Duty (Alta intensidad)',
    shortName: 'Heavy Duty',
    daysPerWeek: 3,
    frequency: '1× cada 5–7 días',
    sets: 2,
    setsDetail: '1–2 series efectivas al fallo técnico',
    reps: '6-10',
    repsDetail: '6–10 reps lentas y controladas',
    rir: '0-1',
    rest: 180,
    restDetail: '2–3 min compuestos · 90–120 s aislamientos',
    highlightNote: 'Muy bajo volumen y máxima intensidad: calienta bien antes de cada movimiento y lleva solo 1–2 series efectivas al fallo controlado.',
    summary: 'Enfoque clásico de alta intensidad y recuperación profunda: pocas series al límite y días completos de descanso entre sesiones.',
    week: [
      { day: 'Lun', label: 'Pecho/Esp', isRest: false },
      { day: 'Mar', label: 'Libre', isRest: true },
      { day: 'Mié', label: 'Libre', isRest: true },
      { day: 'Jue', label: 'Piernas', isRest: false },
      { day: 'Vie', label: 'Libre', isRest: true },
      { day: 'Sáb', label: 'Hom/Bra', isRest: false },
      { day: 'Dom', label: 'Libre', isRest: true }
    ],
    days: [
      { title: 'Pecho y Espalda', weekIndices: [0], items: [
        { name: 'Press inclinado con barra', muscle: 'pecho', sets: 2, reps: '6-10', rir: '0', type: 'compuesto' },
        { name: 'Pec deck', muscle: 'pecho', sets: 2, reps: '8-12', rir: '0', type: 'aislamiento' },
        { name: 'Jalón agarre estrecho', muscle: 'espalda', sets: 2, reps: '6-10', rir: '0', type: 'compuesto' },
        { name: 'Remo en polea baja', muscle: 'espalda', sets: 2, reps: '6-10', rir: '0', type: 'compuesto' },
        { name: 'Hiperextensiones lumbares', muscle: 'lumbar', sets: 1, reps: '10-12', rir: '0-1', type: 'aislamiento' }
      ] },
      { title: 'Piernas', weekIndices: [3], items: [
        { name: 'Extensión de cuádriceps', muscle: 'cuadriceps', sets: 2, reps: '8-12', rir: '0', type: 'aislamiento' },
        { name: 'Prensa de piernas', muscle: 'cuadriceps', sets: 2, reps: '8-10', rir: '0', type: 'compuesto' },
        { name: 'Curl femoral sentado', muscle: 'isquiotibiales', sets: 2, reps: '8-10', rir: '0', type: 'aislamiento' },
        { name: 'Hip thrust con barra', muscle: 'gluteos', sets: 1, reps: '8-10', rir: '0-1', type: 'compuesto' },
        { name: 'Elevación de talones de pie', muscle: 'pantorrillas', sets: 2, reps: '10-15', rir: '0', type: 'aislamiento' }
      ] },
      { title: 'Hombros y Brazos', weekIndices: [5], items: [
        { name: 'Elevaciones laterales', muscle: 'hombros', sets: 2, reps: '8-12', rir: '0', type: 'aislamiento' },
        { name: 'Reverse pec deck', muscle: 'hombros', sets: 2, reps: '10-12', rir: '0', type: 'aislamiento' },
        { name: 'Encogimientos con barra', muscle: 'trapecio', sets: 2, reps: '8-12', rir: '0', type: 'aislamiento' },
        { name: 'Curl con barra', muscle: 'biceps', sets: 2, reps: '6-10', rir: '0', type: 'aislamiento' },
        { name: 'Extensión de tríceps', muscle: 'triceps', sets: 2, reps: '6-10', rir: '0', type: 'aislamiento' }
      ] }
    ]
  },
  fuerza: {
    id: 'fuerza',
    name: 'Fuerza / Powerlifting (4 días)',
    shortName: 'Fuerza',
    daysPerWeek: 4,
    frequency: '2× en básicos',
    sets: 3,
    setsDetail: '3–4 series básicos · 2–3 accesorios',
    reps: '3-6 / 8-12',
    repsDetail: '3–6 básicos · 8–12 accesorios',
    rir: '1-2',
    rest: 180,
    restDetail: '3 min básicos · 90–120 s accesorios',
    highlightNote: 'Prioriza velocidad técnica y descansos completos (3 min) en Sentadilla, Press de banca y Peso muerto. Deja 1–2 reps en recámara.',
    summary: 'Enfoque orientado a fuerza máxima en los tres levantamientos principales acompañado de accesorios inteligentes para masa y estabilidad.',
    week: [
      { day: 'Lun', label: 'Sentad.', isRest: false },
      { day: 'Mar', label: 'Banca', isRest: false },
      { day: 'Mié', label: 'Libre', isRest: true },
      { day: 'Jue', label: 'P.Muerto', isRest: false },
      { day: 'Vie', label: 'Libre', isRest: true },
      { day: 'Sáb', label: 'Accesor.', isRest: false },
      { day: 'Dom', label: 'Libre', isRest: true }
    ],
    days: [
      { title: 'Día de Sentadilla', weekIndices: [0], items: [
        { name: 'Sentadilla con barra', muscle: 'cuadriceps', sets: 4, reps: '3-5', rir: '1-2', type: 'compuesto' },
        { name: 'Sentadilla frontal', muscle: 'cuadriceps', sets: 2, reps: '6-8', rir: '1-2', type: 'compuesto' },
        { name: 'Peso muerto rumano', muscle: 'isquiotibiales', sets: 3, reps: '6-8', rir: '1-2', type: 'compuesto' },
        { name: 'Hiperextensiones lumbares', muscle: 'lumbar', sets: 2, reps: '10-12', rir: '1-2', type: 'aislamiento' },
        { name: 'Plancha abdominal', muscle: 'abdomen', sets: 3, reps: '45-60s', rir: '1-2', type: 'aislamiento' }
      ] },
      { title: 'Día de Banca', weekIndices: [1], items: [
        { name: 'Press de banca', muscle: 'pecho', sets: 4, reps: '3-5', rir: '1-2', type: 'compuesto' },
        { name: 'Press inclinado con barra', muscle: 'pecho', sets: 3, reps: '6-8', rir: '1-2', type: 'compuesto' },
        { name: 'Remo con barra', muscle: 'espalda', sets: 3, reps: '6-8', rir: '1-2', type: 'compuesto' },
        { name: 'Press cerrado', muscle: 'triceps', sets: 2, reps: '6-10', rir: '1-2', type: 'compuesto' },
        { name: 'Face pull', muscle: 'hombros', sets: 3, reps: '12-15', rir: '1-2', type: 'aislamiento' }
      ] },
      { title: 'Día de Peso Muerto', weekIndices: [3], items: [
        { name: 'Peso muerto convencional', muscle: 'espalda', sets: 4, reps: '3-5', rir: '1-2', type: 'compuesto' },
        { name: 'Rack pull', muscle: 'lumbar', sets: 2, reps: '5-8', rir: '1-2', type: 'compuesto' },
        { name: 'Prensa de piernas', muscle: 'cuadriceps', sets: 3, reps: '8-10', rir: '1-2', type: 'compuesto' },
        { name: 'Curl femoral sentado', muscle: 'isquiotibiales', sets: 2, reps: '10-12', rir: '0-1', type: 'aislamiento' },
        { name: 'Encogimientos con barra', muscle: 'trapecio', sets: 3, reps: '8-10', rir: '0-1', type: 'aislamiento' }
      ] },
      { title: 'Accesorios y Torso', weekIndices: [5], items: [
        { name: 'Press militar con barra', muscle: 'hombros', sets: 3, reps: '5-8', rir: '1-2', type: 'compuesto' },
        { name: 'Dominadas', muscle: 'espalda', sets: 3, reps: '6-10', rir: '1-2', type: 'compuesto' },
        { name: 'Elevaciones laterales', muscle: 'hombros', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' },
        { name: 'Curl con barra', muscle: 'biceps', sets: 2, reps: '8-12', rir: '0-1', type: 'aislamiento' },
        { name: 'Crunch en polea', muscle: 'abdomen', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' }
      ] }
    ]
  },
  personalizado: {
    id: 'personalizado',
    name: 'Personalizado',
    shortName: 'Propia',
    daysPerWeek: 0,
    frequency: 'Flexible',
    sets: 3,
    setsDetail: '2–3 series efectivas recomendadas',
    reps: '6-10 / 8-15',
    repsDetail: '6–10 compuestos · 8–15 aislamientos',
    rir: '0-2',
    rest: 90,
    restDetail: '2–3 min compuestos · 60–90 s aislamientos',
    highlightNote: 'Diseña tu propia estructura añadiendo grupos y ejercicios desde la biblioteca filtrada por músculo.',
    summary: 'Configura tus propios grupos, ejercicios, series, repeticiones y tiempos de descanso a tu ritmo.',
    week: [
      { day: 'Lun', label: 'Libre', isRest: false },
      { day: 'Mar', label: 'Libre', isRest: false },
      { day: 'Mié', label: 'Libre', isRest: true },
      { day: 'Jue', label: 'Libre', isRest: false },
      { day: 'Vie', label: 'Libre', isRest: false },
      { day: 'Sáb', label: 'Libre', isRest: false },
      { day: 'Dom', label: 'Libre', isRest: true }
    ],
    days: []
  }
};

export function normalizeRoutineId(id) {
  if (id && ROUTINES[id]) return id;
  if (id === 'ppl') return 'ppl_6';
  if (id === 'resistencia') return 'full_body';
  return 'ppl_ul';
}

// -------------------- Biblioteca de ejercicios mapeada a free-exercise-db --------------------
// Formato: [nombre, posiciónInicial, ejecución, tipSeguridad, dbId|null]
export const EXERCISE_CATALOG = {
  pecho: [
    ['Press de banca', 'Tumbado en banco plano con escápulas retraídas y pies firmes.', 'Baja la barra controlada al pecho medio y empuja sin bloquear de golpe.', 'Evita rebotar la barra en el esternón o despegar los glúteos.', 'Barbell_Bench_Press_-_Medium_Grip'],
    ['Press inclinado con barra', 'Banco a 30–45 grados, espalda firme y agarre algo mayor al ancho de hombros.', 'Desciende la barra hacia la parte alta del pecho y empuja vertical.', 'No abras demasiado los codos para cuidar el hombro.', 'Barbell_Incline_Bench_Press_-_Medium_Grip'],
    ['Press inclinado con mancuernas', 'Banco inclinado a 30 grados, mancuernas sobre el pecho con palmas al frente.', 'Baja abriendo los codos a ~45 grados y sube juntando ligeramente arriba.', 'Controla la bajada sin dejar caer los hombros hacia adelante.', 'Incline_Dumbbell_Press'],
    ['Press declinado', 'Asegura los pies en banco declinado con escápulas juntas.', 'Baja la barra o mancuernas a la zona inferior del pecho y empuja firme.', 'Usa un agarre seguro rodeando siempre la barra con el pulgar.', 'Decline_Barbell_Bench_Press'],
    ['Press plano con mancuernas', 'Tumbado plano, mancuernas al nivel del pecho con muñecas rectas.', 'Empuja hacia arriba y baja hasta sentir estiramiento controlado.', 'No choques las mancuernas con fuerza arriba para mantener tensión.', 'Dumbbell_Bench_Press'],
    ['Aperturas con mancuernas', 'Banco plano con ligera flexión fija en los codos.', 'Abre los brazos en arco hasta el nivel del pecho y cierra apretando.', 'Evita bajar demasiado si sientes tirón en la parte frontal del hombro.', 'Dumbbell_Flyes'],
    ['Aperturas en polea', 'Poleas a altura media, un pie adelantado y torso ligeramente inclinado.', 'Junta las manos frente al pecho manteniendo los codos semiflexionados.', 'No encorves la espalda ni uses impulso con la cadera.', 'Flat_Bench_Cable_Flyes'],
    ['Cruce de poleas', 'Poleas altas, sujeta los agarres y da un paso al frente.', 'Lleva las manos hacia abajo y al centro apretando 1 segundo.', 'Controla el retorno sin que las placas golpeen de golpe.', 'Cable_Crossover'],
    ['Fondos para pecho', 'Sujeta las paralelas e inclina el torso unos 20 grados hacia adelante.', 'Baja flexionando codos hasta ~90 grados y empuja firme sin balancearte.', 'Si duele el hombro, recorta ligeramente el rango de bajada.', 'Dips_-_Chest_Version'],
    ['Flexiones de pecho', 'Manos bajo el pecho algo abiertas y cuerpo en línea recta.', 'Baja el pecho casi al suelo y empuja extendiendo los brazos.', 'Mantén el abdomen contraído para no hundir la zona lumbar.', 'Pushups'],
    ['Pec deck', 'Ajusta el asiento para que los codos queden a la altura del pecho.', 'Junta los brazos frente al esternón y regresa despacio.', 'Evita encoger los hombros hacia las orejas.', 'Butterfly'],
    ['Press en máquina', 'Espalda apoyada por completo y agarres alineados con el pecho medio.', 'Empuja hacia adelante sin despegar los omóplatos del respaldo.', 'Regresa con control para aprovechar la fase excéntrica.', 'Machine_Bench_Press']
  ],
  espalda: [
    ['Dominadas', 'Colgado de la barra con agarre prono algo más ancho que hombros.', 'Sube llevando el pecho hacia la barra y baja casi por completo.', 'Evita balancear las piernas para subir.', 'Pullups'],
    ['Jalón al pecho', 'Rodillas sujetas en el cojín, agarre amplio y torso casi recto.', 'Tira de la barra hacia la clavícula bajando los codos y apretando.', 'No te inclines demasiado atrás para convertirlo en remo.', 'Wide-Grip_Lat_Pulldown'],
    ['Remo con barra', 'Torso inclinado a ~45 grados, espalda neutra y rodillas semiflexionadas.', 'Lleva la barra hacia el ombligo juntando escápulas al final.', 'No redondees la zona lumbar bajo carga.', 'Bent_Over_Barbell_Row'],
    ['Remo con mancuerna', 'Apoya una mano y rodilla en banco con la espalda plana.', 'Tira la mancuerna hacia la cadera pegando el codo al torso.', 'Evita rotar el tronco para levantar más peso.', 'One-Arm_Dumbbell_Row'],
    ['Remo en polea baja', 'Sentado con pies firmes, pecho erguido y espalda neutra.', 'Lleva el agarre al abdomen bajo apretando las escápulas.', 'No uses envión lumbar al iniciar cada repetición.', 'Seated_Cable_Rows'],
    ['Remo en máquina', 'Pecho firme contra el soporte y agarre cómodo.', 'Tira llevando los codos atrás y controla el regreso.', 'Mantén el cuello alineado mirando al frente.', 'Leverage_Iso_Row'],
    ['Pullover en polea', 'De pie frente a la polea alta, ligera inclinación y brazos casi rectos.', 'Baja la barra hasta los muslos usando los dorsales.', 'No flexiones mucho los codos para no convertirlo en tríceps.', 'Straight-Arm_Pulldown'],
    ['Peso muerto convencional', 'Barra sobre el mediopié, espalda recta y caderas algo más altas que rodillas.', 'Empuja el suelo manteniendo la barra pegada a las piernas.', 'No tires con la espalda encorvada ni hiperextiendas arriba.', 'Barbell_Deadlift'],
    ['Remo T', 'Torso inclinado y espalda firme sujetando el agarre en T.', 'Tira hacia el pecho bajo o abdomen y controla el descenso.', 'Usa discos medianos si los grandes recortan el recorrido.', 'T-Bar_Row_with_Handle'],
    ['Jalón agarre estrecho', 'Agarre neutro/estrecho sentado bajo la polea alta.', 'Tira hacia la parte alta del pecho sacando el pecho ligeramente.', 'Controla la subida para estirar bien el dorsal.', 'Close-Grip_Front_Lat_Pulldown']
  ],
  lumbar: [
    ['Hiperextensiones lumbares', 'Cadera apoyada sobre el cojín y brazos cruzados al pecho.', 'Baja con espalda neutra y sube hasta alinear el cuerpo.', 'No arquees la espalda hacia atrás al subir.', 'Hyperextensions_Back_Extensions'],
    ['Superman', 'Tumbado boca abajo con brazos y piernas extendidos.', 'Eleva pecho y muslos ligeramente sosteniendo 1–2 segundos.', 'Mantén el cuello neutro mirando al suelo.', 'Superman'],
    ['Rack pull', 'Barra sobre los soportes del rack a altura de rodillas.', 'Extiende cadera y espalda manteniendo la barra pegada.', 'No hiperextiendas la zona lumbar al bloquear arriba.', 'Rack_Pulls'],
    ['Buenos días sentado', 'Sentado en banco firme con barra sobre la espalda alta.', 'Inclina el torso hacia adelante manteniendo la espalda recta.', 'Usa poco peso priorizando el control lumbar.', 'Seated_Good_Mornings'],
    ['Hiperextensión en pelota', 'Abdomen apoyado sobre fitball con pies estables.', 'Desciende controlado y sube alineando tronco y piernas.', 'Evita subir con impulso brusco.', 'Weighted_Ball_Hyperextension'],
    ['Peso muerto con déficit', 'Parado sobre una plataforma baja con barra pegada a espinillas.', 'Despega empujando el suelo con espalda neutra firme.', 'Reduce la carga respecto al peso muerto convencional.', 'Deficit_Deadlift']
  ],
  trapecio: [
    ['Encogimientos con barra', 'De pie sujetando la barra frente a los muslos.', 'Eleva los hombros recto hacia las orejas y sostén 1 segundo.', 'No gires los hombros en círculos para cuidar la articulación.', 'Barbell_Shrug'],
    ['Encogimientos con mancuernas', 'Mancuernas a los lados del cuerpo con brazos relajados.', 'Sube los hombros de forma vertical y baja lento.', 'Evita flexionar los codos al encoger.', 'Dumbbell_Shrug'],
    ['Encogimientos en polea', 'Polea baja con barra recta o agarre neutro.', 'Eleva los trapecios manteniendo tensión constante.', 'Mantén el torso quieto sin impulsarte con las rodillas.', 'Cable_Shrugs'],
    ['Encogimientos tras espalda con barra', 'Barra sostenida detrás de los glúteos con agarre firme.', 'Eleva los hombros verticalmente apretando trapecio superior.', 'Usa un peso cómodo que permita rango completo.', 'Barbell_Shrug_Behind_The_Back'],
    ['Encogimientos en máquina', 'De pie o sentado en máquina de trapecios con espalda neutra.', 'Sube verticalmente hasta la contracción máxima y baja despacio.', 'No inclines la cabeza hacia adelante al subir.', 'Leverage_Shrug'],
    ['Remo al mentón en polea', 'Polea baja con barra recta o cuerda al ancho de hombros.', 'Sube los codos hasta la altura del pecho alto o hombros.', 'Detén el movimiento si sientes pinzamiento en el hombro.', 'Upright_Cable_Row'],
    ['Remo al mentón con mancuernas', 'Mancuernas frente a los muslos con agarre algo abierto.', 'Eleva liderando con los codos y controla la bajada.', 'Evita balancear la espalda baja.', 'Standing_Dumbbell_Upright_Row']
  ],
  cuadriceps: [
    ['Sentadilla con barra', 'Barra sobre trapecios, pies al ancho de hombros con puntas algo afuera.', 'Baja llevando cadera atrás y abajo, y sube empujando todo el pie.', 'Evita que las rodillas colapsen hacia adentro.', 'Barbell_Squat'],
    ['Sentadilla frontal', 'Barra apoyada en hombros frontales con codos altos.', 'Baja con el torso lo más vertical posible y sube firme.', 'Mantén el abdomen tenso para no perder los codos.', 'Front_Barbell_Squat'],
    ['Sentadilla goblet', 'Sujeta una mancuerna o kettlebell pegada al pecho.', 'Baja profundo entre las rodillas manteniendo la espalda recta.', 'No levantes los talones del suelo al bajar.', 'Goblet_Squat'],
    ['Prensa de piernas', 'Espalda y glúteos pegados al respaldo, pies centrados en la plataforma.', 'Baja controlado hasta ~90 grados en rodillas y empuja sin bloquear.', 'Nunca despegues la cadera del asiento al bajar.', 'Leg_Press'],
    ['Extensión de cuádriceps', 'Ajusta el rodillo sobre el tobillo y la rodilla alineada con el eje.', 'Extiende las piernas apretando arriba 1 segundo y baja lento.', 'Evita dar tirones bruscos al iniciar la subida.', 'Leg_Extensions'],
    ['Zancadas', 'De pie con mancuernas a los lados y tronco erguido.', 'Da un paso adelante, baja ambas rodillas a ~90 grados y empuja para volver.', 'Evita que el talón delantero se levante.', 'Dumbbell_Lunges'],
    ['Sentadilla búlgara', 'Pie trasero elevado en banco y pie delantero bien apoyado.', 'Baja verticalmente manteniendo el equilibrio y empuja firme.', 'Mantén la rodilla alineada con la punta del pie.', 'Split_Squat_with_Dumbbells'],
    ['Hack squat', 'Hombros y espalda firmes contra el soporte de la máquina.', 'Baja profundo de forma controlada y empuja con el pie completo.', 'No despegues la zona lumbar del respaldo.', 'Hack_Squat'],
    ['Step-up al banco', 'Un pie apoyado firme sobre un cajón o banco estable.', 'Sube empujando solo con la pierna de arriba y baja lento.', 'Evita impulsarte con la pierna que queda en el suelo.', 'Dumbbell_Step_Ups'],
    ['Sentadilla en Smith', 'Pies ligeramente adelantados respecto a la barra guiada.', 'Baja hasta paralelo o más y sube sin bloquear fuerte.', 'Asegura el giro de los ganchos antes de soltar.', 'Smith_Machine_Squat']
  ],
  isquiotibiales: [
    ['Peso muerto rumano', 'De pie con barra o mancuernas, rodillas ligeramente flexionadas fijas.', 'Lleva la cadera atrás bajando pegado a las piernas y vuelve apretando.', 'Detente si empiezas a redondear la espalda baja.', 'Romanian_Deadlift'],
    ['Curl femoral acostado', 'Tumbado boca abajo con caderas pegadas al banco.', 'Flexiona las rodillas llevando el rodillo hacia los glúteos.', 'No levantes la cadera del banco para ayudarte.', 'Lying_Leg_Curls'],
    ['Curl femoral sentado', 'Muslos bien sujetos con el cojín superior y tobillos cómodos.', 'Tira el rodillo hacia abajo y atrás apretando isquios.', 'Regresa despacio sin soltar la tensión.', 'Seated_Leg_Curl'],
    ['Buenos días', 'Barra sobre la espalda alta, rodillas con leve flexión.', 'Inclina el torso hacia adelante desde la cadera y vuelve firme.', 'Empieza con poco peso priorizando la espalda neutra.', 'Good_Morning'],
    ['Peso muerto piernas rígidas', 'Agarre al ancho de hombros y piernas casi extendidas.', 'Baja manteniendo el peso cerca del cuerpo y sube con la cadera.', 'No fuerces la profundidad si pierdes la postura lumbar.', 'Stiff-Legged_Barbell_Deadlift'],
    ['Curl nórdico', 'Tobillos sujetos, cuerpo alineado de rodillas a cabeza.', 'Desciende lo más lento posible y ayúdate con manos si hace falta.', 'Mantén la cadera extendida sin doblarte en la cintura.', 'Natural_Glute_Ham_Raise'],
    ['Peso muerto rumano con mancuernas', 'Mancuernas frente a los muslos, hombros firmes.', 'Deslízalas cerca de las piernas llevando la cadera atrás.', 'Mantén la mirada en el suelo frente a ti para alinear el cuello.', 'Stiff-Legged_Dumbbell_Deadlift'],
    ['Curl femoral con fitball', 'Boca arriba con talones sobre la pelota y cadera elevada.', 'Acerca la pelota flexionando rodillas sin bajar la cadera.', 'Aprieta el abdomen para evitar calambres o arqueo lumbar.', 'Ball_Leg_Curl'],
    ['Puente de isquios', 'Boca arriba con talones algo alejados del glúteo.', 'Eleva la cadera empujando con los talones y sostén 1 segundo.', 'Controla la bajada sin dejar caer la espalda.', 'Physioball_Hip_Bridge'],
    ['Swing con kettlebell', 'Pies algo más anchos que caderas, pesa frente a ti.', 'Impulsa con explosividad de cadera llevando la pesa al pecho.', 'No levantes la pesa con los brazos ni encorves la espalda.', 'One-Arm_Kettlebell_Swings']
  ],
  gluteos: [
    ['Hip thrust con barra', 'Espalda alta apoyada en banco y barra con almohadilla en la cadera.', 'Empuja con los talones hasta alinear torso y muslos apretando arriba.', 'Evita arquear la espalda baja al final; mete la pelvis.', 'Barbell_Hip_Thrust'],
    ['Puente de glúteos', 'Boca arriba en el suelo con pies cerca de los glúteos.', 'Sube la cadera apretando glúteos 1–2 segundos y baja controlado.', 'Empuja con talones y mediopié, no con las puntas.', 'Barbell_Glute_Bridge'],
    ['Patada de glúteo en polea', 'Tobillera en polea baja, manos apoyadas y torso firme.', 'Lleva la pierna hacia atrás sin arquear la lumbar.', 'Controla el regreso evitando balancear todo el cuerpo.', 'One-Legged_Cable_Kickback'],
    ['Abducción en máquina', 'Sentado con la espalda apoyada o levemente inclinada.', 'Abre las rodillas hacia afuera con control y sostén 1 segundo.', 'No cierres de golpe dejando chocar las placas.', 'Thigh_Abductor'],
    ['Sentadilla sumo', 'Pies muy abiertos con puntas rotadas ~45 grados.', 'Baja erguido abriendo rodillas en línea con las puntas.', 'Evita inclinar el pecho demasiado hacia adelante.', 'Plie_Dumbbell_Squat'],
    ['Peso muerto sumo', 'Postura amplia y agarre estrecho entre las piernas.', 'Empuja el suelo abriendo caderas y sube manteniendo barra pegada.', 'No pierdas la neutralidad lumbar al despegar.', 'Sumo_Deadlift'],
    ['Zancada reversa', 'De pie con postura firme y abdomen activo.', 'Da un paso atrás, baja controlado y empuja con la pierna delantera.', 'Mantén la rodilla delantera estable sin meterse.', 'Dumbbell_Rear_Lunge'],
    ['Abducción con banda', 'Banda arriba de rodillas o en tobillos, ligera sentadilla.', 'Da pasos laterales manteniendo siempre tensión en la banda.', 'Evita inclinar los hombros hacia los lados.', 'Monster_Walk'],
    ['Step-up alto', 'Cajón firme a altura de rodilla o algo superior.', 'Empuja con el talón del pie superior sin impulsarte abajo.', 'Controla el descenso en 2 segundos para más estímulo.', 'Step-up_with_Knee_Raise'],
    ['Frog pump', 'Boca arriba juntando plantas de pies y abriendo rodillas.', 'Eleva la cadera apretando glúteos con ritmo controlado.', 'Mantén el cuello relajado mirando al techo.', 'Butt_Lift_Bridge']
  ],
  hombros: [
    ['Press militar con barra', 'De pie, barra sobre clavículas y glúteos/abdomen apretados.', 'Empuja vertical pasando cerca de la cara hasta bloquear arriba.', 'Evita hiperextender la espalda baja al empujar.', 'Standing_Military_Press'],
    ['Press militar con mancuernas', 'Sentado con respaldo firme, mancuernas a la altura de orejas.', 'Empuja hacia arriba sin chocar mancuernas y baja controlado.', 'No encorves la lumbar ni despeges la espalda.', 'Dumbbell_Shoulder_Press'],
    ['Press Arnold', 'Mancuernas frente a la cara con palmas mirando hacia ti.', 'Empuja girando las palmas al frente y vuelve invirtiendo el giro.', 'Usa un peso moderado para cuidar la articulación.', 'Arnold_Dumbbell_Press'],
    ['Elevaciones laterales', 'De pie con mancuernas a los lados y codos semiflexionados.', 'Eleva hasta la altura de hombros liderando con los codos.', 'Evita balancear el torso o encoger los trapecios.', 'Side_Lateral_Raise'],
    ['Elevaciones laterales en polea', 'Polea baja cruzando por delante o detrás del cuerpo.', 'Eleva el brazo con control hasta formar una línea horizontal.', 'Mantén la tensión constante sin dejar caer el peso.', 'Cable_Seated_Lateral_Raise'],
    ['Elevaciones frontales', 'Mancuernas o disco frente a los muslos.', 'Sube un brazo o ambos hasta el nivel de los ojos y baja lento.', 'No uses impulso con la cadera al elevar.', 'Front_Dumbbell_Raise'],
    ['Remo al mentón', 'Barra o mancuernas frente a los muslos con agarre medio.', 'Sube los codos hasta la altura de hombros y baja despacio.', 'Si molesta el hombro, abre el agarre o cambia a elevaciones.', 'Upright_Barbell_Row'],
    ['Press de hombro en máquina', 'Asiento ajustado para iniciar con manos a nivel de orejas.', 'Empuja firme hacia arriba y desciende controlado.', 'Mantén la cabeza apoyada sin empujarla hacia adelante.', 'Machine_Shoulder_Military_Press'],
    ['Pájaros', 'Torso inclinado hacia adelante con espalda neutra.', 'Abre los brazos hacia los lados apretando el hombro posterior.', 'Evita subir el peso con trapecios encogiendo hombros.', 'Reverse_Flyes'],
    ['Face pull', 'Polea a la altura de la cara con agarre de cuerda.', 'Tira hacia la frente separando las manos y rotando hacia atrás.', 'Mantén los codos altos y sin inclinarte demasiado.', 'Face_Pull'],
    ['Reverse pec deck', 'Pecho contra el respaldo sujetando los agarres frontales.', 'Abre los brazos hacia atrás apretando el deltoides posterior.', 'No dejes que el pecho se separe del soporte.', 'Reverse_Machine_Flyes'],
    ['Pájaros en polea', 'Poleas cruzadas a altura de hombros o pecho.', 'Abre los brazos en diagonal hacia atrás manteniendo codos estables.', 'Controla el regreso sin perder tensión.', 'Cable_Rear_Delt_Fly'],
    ['Remo con cuerda al deltoide posterior', 'Polea alta o media con agarre de cuerda.', 'Tira abriendo los codos hacia afuera a la altura de los hombros.', 'No arquees la espalda baja para completar el recorrido.', 'Cable_Rope_Rear-Delt_Rows'],
    ['Remo al deltoide posterior con barra', 'Torso inclinado y agarre amplio en la barra.', 'Lleva la barra hacia la parte alta del pecho abriendo los codos.', 'Usa peso moderado para aislar el deltoide posterior.', 'Barbell_Rear_Delt_Row'],
    ['Pájaros sentado con mancuernas', 'Sentado al borde del banco inclinando el pecho sobre los muslos.', 'Eleva las mancuernas hacia los lados apretando detrás del hombro.', 'Evita rebotar con el torso.', 'Seated_Bent-Over_Rear_Delt_Raise']
  ],
  biceps: [
    ['Curl de bíceps', 'De pie con mancuernas o barra, codos pegados al cuerpo.', 'Flexiona los brazos sin mover los codos hacia adelante y baja lento.', 'Evita balancear la espalda para levantar más peso.', 'Dumbbell_Bicep_Curl'],
    ['Curl con barra', 'Agarre supino al ancho de hombros y postura firme.', 'Sube la barra contrayendo bíceps y desciende controlado.', 'No inclines el torso atrás en el punto más difícil.', 'Barbell_Curl'],
    ['Curl con barra Z', 'Agarre cómodo en las curvas de la barra Z.', 'Flexiona hasta arriba manteniendo muñecas alineadas.', 'Controla los últimos grados de la bajada.', 'EZ-Bar_Curl'],
    ['Curl martillo', 'Mancuernas con palmas enfrentadas (agarre neutro).', 'Sube hacia el hombro manteniendo el codo estable.', 'No gires las muñecas ni balancees el tronco.', 'Hammer_Curls'],
    ['Curl alterno con mancuernas', 'De pie o sentado, brazos extendidos a los lados.', 'Sube un brazo girando la palma arriba y alterna con control.', 'Mantén quieto el brazo que espera abajo.', 'Dumbbell_Alternate_Bicep_Curl'],
    ['Curl concentrado', 'Sentado, apoya el codo en la cara interna del muslo.', 'Flexiona apretando 1 segundo arriba y baja despacio.', 'Evita separar el codo del muslo para ayudarte.', 'Concentration_Curls'],
    ['Curl predicador', 'Axilas bien apoyadas sobre el banco Scott.', 'Sube con control y baja sin extender de golpe.', 'Cuidado con la hiperextensión total del codo bajo peso alto.', 'Preacher_Curl'],
    ['Curl en polea', 'De pie frente a la polea baja con barra o cuerda.', 'Flexiona manteniendo tensión constante durante todo el rango.', 'No acerques ni alejes el cuerpo del cable al subir.', 'Standing_Biceps_Cable_Curl'],
    ['Curl inclinado', 'Banco a 45 grados, hombros atrás y brazos colgando rectos.', 'Flexiona sin adelantar los codos para estirar más el bíceps.', 'Usa menos peso que en curl de pie para cuidar el hombro.', 'Incline_Dumbbell_Curl'],
    ['Curl araña', 'Pecho apoyado en el respaldo de un banco inclinado.', 'Sube las mancuernas frente a ti con brazos perpendiculares al suelo.', 'Mantén la parte superior del brazo totalmente quieta.', 'Spider_Curl']
  ],
  triceps: [
    ['Extensión de tríceps', 'De pie frente a la polea alta con codos pegados a los costados.', 'Extiende hacia abajo separando ligeramente al final y controla subida.', 'No muevas los hombros ni abras mucho los codos.', 'Triceps_Pushdown'],
    ['Press francés', 'Tumbado en banco plano con barra Z o mancuernas sobre el pecho.', 'Flexiona solo los codos bajando hacia la frente o detrás y extiende.', 'Mantén los codos apuntando arriba sin abrirse demasiado.', 'EZ-Bar_Skullcrusher'],
    ['Extensión en polea con cuerda', 'Cuerda sujeta arriba y torso levemente inclinado.', 'Extiende abriendo los extremos de la cuerda abajo.', 'Regresa solo hasta ~90 grados sin perder la postura del codo.', 'Triceps_Pushdown_-_Rope_Attachment'],
    ['Extensión en polea con barra', 'Barra recta o V en polea alta con agarre prono.', 'Empuja abajo hasta extender por completo y vuelve controlado.', 'Evita apoyarte con el peso del cuerpo sobre la barra.', 'Triceps_Pushdown_-_V-Bar_Attachment'],
    ['Fondos en paralelas', 'Torso lo más vertical posible sujetando las barras.', 'Baja flexionando codos atrás hasta ~90 grados y empuja arriba.', 'Evita encoger los hombros o bajar con dolor articular.', 'Dips_-_Triceps_Version'],
    ['Fondos en banco', 'Manos apoyadas en el borde de un banco detrás de ti.', 'Baja manteniendo la espalda pegada al banco y empuja.', 'No bajes excesivamente si sientes presión en el hombro.', 'Bench_Dips'],
    ['Press cerrado', 'Banco plano con manos algo más juntas que los hombros.', 'Baja la barra hacia el pecho bajo pegando codos al torso.', 'Mantén las muñecas firmes para no doblarlas hacia atrás.', 'Close-Grip_Barbell_Bench_Press'],
    ['Patada de tríceps', 'Torso inclinado y codo alto pegado al costado.', 'Extiende el antebrazo hacia atrás apretando el tríceps.', 'No dejes caer el codo entre repeticiones.', 'Tricep_Dumbbell_Kickback'],
    ['Extensión sobre la cabeza con mancuerna', 'Sentado o de pie sujetando una mancuerna detrás de la cabeza.', 'Extiende verticalmente manteniendo los codos cerrados.', 'Activa el abdomen para no arquear la espalda baja.', 'Standing_Dumbbell_Triceps_Extension'],
    ['Flexiones diamante', 'En plancha con manos juntas formando un triángulo.', 'Baja el pecho hacia las manos manteniendo codos cerca y empuja.', 'Apoya rodillas si necesitas reducir la dificultad.', 'Push-Ups_-_Close_Triceps_Position']
  ],
  antebrazos: [
    ['Curl de muñeca', 'Antebrazos apoyados en banco o muslos con palmas arriba.', 'Flexiona las muñecas enrollando el peso y baja lento.', 'Evita usar movimientos bruscos que irriten el tendón.', 'Palms-Up_Dumbbell_Wrist_Curl_Over_A_Bench'],
    ['Curl de muñeca inverso', 'Antebrazos apoyados con palmas mirando hacia abajo.', 'Eleva el dorso de la mano con peso ligero y controlado.', 'No despegues los antebrazos del apoyo.', 'Palms-Down_Dumbbell_Wrist_Curl_Over_A_Bench'],
    ['Curl inverso con barra', 'De pie con agarre prono al ancho de hombros.', 'Flexiona manteniendo muñecas firmes y codos pegados.', 'Reduce la carga respecto al curl normal.', 'Reverse_Barbell_Curl'],
    ['Paseo del granjero', 'Sujeta mancuernas pesadas a los lados con espalda erguida.', 'Camina con pasos cortos manteniendo los hombros firmes.', 'No te inclines de lado ni encorves la lumbar.', 'Farmers_Walk'],
    ['Colgado en barra', 'Cuelga de una barra fija con agarre completo.', 'Sostén la posición respirando tranquilo hasta el fallo de agarre.', 'Relaja los hombros con control antes de bajar.', null],
    ['Rodillo de muñeca', 'Sujeta el rodillo al frente con brazos casi extendidos.', 'Enrolla y desenrolla el peso girando solo las muñecas.', 'Evita subir los hombros por fatiga.', 'Wrist_Roller'],
    ['Pinza con discos', 'Sujeta dos discos lisos juntos usando solo los dedos.', 'Mantén el agarre firme al costado del cuerpo.', 'Coloca colchoneta o mantén cerca del suelo por seguridad.', 'Plate_Pinch'],
    ['Curl martillo cruzado', 'Mancuernas en agarre neutro frente a los muslos.', 'Sube una mancuerna cruzándola hacia el hombro contrario.', 'Mantén la muñeca rígida durante todo el gesto.', 'Cross_Body_Hammer_Curl'],
    ['Pronación y supinación con mancuerna', 'Antebrazo apoyado sujetando una mancuerna por un extremo.', 'Gira la mano suavemente de palma arriba a palma abajo.', 'Hazlo con poco peso para fortalecer con seguridad.', 'Dumbbell_Lying_Pronation'],
    ['Apretón de mano', 'Sujeta un gripper o pelota firme en la palma.', 'Aprieta al máximo 2 segundos y abre con control.', 'No sobreentrenes si sientes molestias en los dedos.', 'Standing_Olympic_Plate_Hand_Squeeze']
  ],
  abdomen: [
    ['Plancha abdominal', 'Antebrazos apoyados bajo hombros y cuerpo recto.', 'Aprieta abdomen y glúteos manteniendo la línea firme.', 'No dejes caer la cadera ni eleves demasiado el glúteo.', 'Plank'],
    ['Plancha lateral', 'Apoya un antebrazo y el costado del pie alineando el cuerpo.', 'Eleva la cadera y sostén respirando constante.', 'Evita girar el hombro superior hacia adelante.', 'Side_Bridge'],
    ['Crunch abdominal', 'Boca arriba con rodillas flexionadas y manos detrás de la cabeza.', 'Eleva los hombros enrollando el abdomen sin tirar del cuello.', 'Desciende controlado sin perder tensión.', 'Crunches'],
    ['Crunch en polea', 'De rodillas frente a polea alta sujetando la cuerda junto a la cabeza.', 'Flexiona el tronco llevando codos hacia las rodillas.', 'No bajes el glúteo hacia los talones; usa solo el abdomen.', 'Cable_Crunch'],
    ['Elevación de piernas', 'Boca arriba con manos bajo la lumbar o sujetas al banco.', 'Sube las piernas casi rectas y bájalas lento sin tocar el suelo.', 'Mantén la espalda baja pegada al piso al descender.', 'Flat_Bench_Lying_Leg_Raise'],
    ['Elevación de piernas colgado', 'Colgado de una barra con agarre seguro.', 'Eleva rodillas o piernas enrollando la pelvis arriba.', 'Evita balancearte usando impulso.', 'Hanging_Leg_Raise'],
    ['Rueda abdominal', 'De rodillas sujetando la rueda bajo los hombros.', 'Rueda al frente manteniendo el abdomen firme y vuelve apretando.', 'Detente antes de que la espalda baja se arquee.', 'Ab_Roller'],
    ['Russian twist', 'Sentado con torso levemente atrás y pies apoyados o elevados.', 'Gira el tronco lado a lado llevando el peso con control.', 'Rota desde el torso, no solo moviendo los brazos.', 'Russian_Twist'],
    ['Dead bug', 'Boca arriba con brazos arriba y rodillas a 90 grados.', 'Extiende brazo y pierna opuestos manteniendo la lumbar pegada.', 'No dejes que se haga un hueco bajo tu espalda.', 'Dead_Bug'],
    ['Mountain climbers', 'Posición de plancha alta con manos bajo hombros.', 'Lleva una rodilla al pecho y alterna con ritmo controlado.', 'Evita saltar la cadera hacia arriba.', 'Mountain_Climbers'],
    ['Pallof press', 'De lado a la polea media sujetando el agarre al pecho.', 'Extiende los brazos al frente resistiendo la rotación del cable.', 'Mantén las caderas mirando siempre hacia adelante.', 'Pallof_Press']
  ],
  pantorrillas: [
    ['Elevación de talones de pie', 'Puntas de pie en escalón o máquina, talones libres.', 'Sube hasta arriba apretando 1 segundo y baja estirando.', 'Evita rebotar rápido en la parte baja.', 'Standing_Calf_Raises'],
    ['Elevación de talones sentado', 'Cojín sobre los muslos con pies apoyados en la plataforma.', 'Empuja con las puntas arriba y desciende despacio.', 'Usa rango completo en cada repetición.', 'Seated_Calf_Raise'],
    ['Elevación de talones en prensa', 'Apoya solo el metatarso en el borde inferior de la plataforma.', 'Extiende tobillos sin flexionar rodillas.', 'Nunca sueltes las puntas para evitar resbalones.', 'Calf_Press_On_The_Leg_Press_Machine'],
    ['Elevación de talones a una pierna', 'Un pie en el borde del escalón y una mano apoyada.', 'Baja profundo y sube fuerte con una sola pierna.', 'Realiza igual número de series con ambos lados.', 'Dumbbell_Seated_One-Leg_Calf_Raise'],
    ['Elevación de talones en Smith', 'Puntas sobre un escalón estable bajo la barra guiada.', 'Sube con control y haz pausa corta arriba.', 'Verifica que el escalón no se deslice.', 'Smith_Machine_Calf_Raise'],
    ['Donkey calf raise', 'Torso inclinado y apoyo firme en la máquina o soporte.', 'Eleva los talones manteniendo rodillas casi rectas.', 'No bloquees la zona lumbar al bajar.', 'Donkey_Calf_Raises'],
    ['Saltos a la cuerda', 'Cuerpo erguido, codos cerca y saltos cortos.', 'Amortigua siempre sobre las puntas de los pies.', 'Usa calzado adecuado en superficie suave.', 'Rope_Jumping'],
    ['Elevación de talones con mancuernas', 'Mancuernas a los lados de pie en suelo o escalón.', 'Sube firme y baja contando 2 segundos.', 'Mantén el equilibrio mirando un punto fijo.', 'Standing_Dumbbell_Calf_Raise'],
    ['Elevación de puntas (tibial)', 'Espalda apoyada en la pared con talones adelantados.', 'Levanta las puntas hacia las espinillas y baja lento.', 'Fortalece la cara frontal para proteger el tobillo.', 'Smith_Machine_Reverse_Calf_Raises'],
    ['Caminata en puntas', 'Erguido con o sin mancuernas ligeras.', 'Camina manteniendo los talones lo más altos posible.', 'Evita doblar las rodillas al avanzar.', 'Rocking_Standing_Calf_Raise']
  ],
  fullbody: [
    ['Burpees', 'De pie con espacio libre frente a ti.', 'Baja a plancha, haz flexión opcional, recoge pies y salta.', 'Prioriza técnica y respiración antes que velocidad.', null],
    ['Thruster', 'Barra o mancuernas sobre los hombros en posición frontal.', 'Haz sentadilla y usa el empuje para subir el peso sobre la cabeza.', 'Mantén el abdomen firme durante toda la transición.', 'Kettlebell_Thruster'],
    ['Cargada (clean)', 'Peso frente a las espinillas con espalda neutra.', 'Extiende cadera explosivo y recibe sobre los hombros.', 'Aprende el patrón con poco peso primero.', 'Clean'],
    ['Turkish get-up', 'Boca arriba con brazo extendido sosteniendo kettlebell.', 'Incorpórate paso a paso hasta quedar de pie mirando la pesa.', 'Ejecútalo despacio y con total control.', 'Kettlebell_Turkish_Get-Up_Lunge_style'],
    ['Wall ball', 'Balón medicinal al pecho frente a una pared.', 'Haz sentadilla y lanza el balón al objetivo al subir.', 'Recibe el balón acompañando la sentadilla siguiente.', 'Medicine_Ball_Chest_Pass'],
    ['Man maker', 'En plancha sujetando dos mancuernas.', 'Haz flexión, remo por lado, salta a cuclillas y empuja arriba.', 'Evita arquear la espalda al remar en plancha.', 'Alternating_Renegade_Row'],
    ['Snatch con mancuerna', 'Mancuerna entre los pies con cadera baja.', 'Extiende rápido y lleva la mancuerna directa sobre la cabeza.', 'Mantén la pesa muy cerca del cuerpo al subir.', 'One-Arm_Kettlebell_Snatch'],
    ['Empuje de trineo', 'Manos firmes en las barras altas o medias del trineo.', 'Avanza con pasos cortos e inclinación constante.', 'No encorves la zona lumbar al acelerar.', 'Sled_Push'],
    ['Kettlebell clean and press', 'Pesa frente a ti entre los pies.', 'Cárgala al hombro en rack y empuja firme sobre la cabeza.', 'Mantén la muñeca recta en la posición de rack.', 'Clean_and_Press'],
    ['Bear crawl', 'En cuatro apoyos con rodillas a pocos centímetros del suelo.', 'Avanza moviendo mano y pie opuestos sin levantar cadera.', 'Mantén la espalda plana como una mesa.', 'Bear_Crawl_Sled_Drags']
  ]
};

// -------------------- Actividades de Cardio y METs --------------------
export const CARDIO_INTENSITY_LABELS = { baja: 'Baja', media: 'Media', alta: 'Alta' };
export const CARDIO_ACTIVITIES = {
  caminadora: { label: 'Caminadora / Caminar', mets: { baja: 2.8, media: 4.3, alta: 6.0 } },
  correr: { label: 'Correr', mets: { baja: 7.0, media: 9.8, alta: 11.8 } },
  cuerda: { label: 'Saltar la cuerda', mets: { baja: 8.0, media: 11.0, alta: 12.3 } },
  bicicleta: { label: 'Bicicleta', mets: { baja: 4.0, media: 6.8, alta: 10.0 } },
  eliptica: { label: 'Elíptica', mets: { baja: 4.0, media: 5.0, alta: 7.5 } },
  escaladora: { label: 'Escaladora', mets: { baja: 6.0, media: 8.5, alta: 10.5 } },
  natacion: { label: 'Natación', mets: { baja: 5.8, media: 8.0, alta: 10.0 } },
  remo: { label: 'Remo', mets: { baja: 4.8, media: 7.0, alta: 9.5 } },
  hiit: { label: 'HIIT / Circuito', mets: { baja: 6.5, media: 9.0, alta: 12.0 } },
  futbol: { label: 'Fútbol', mets: { baja: 5.5, media: 7.0, alta: 10.0 } },
  basquet: { label: 'Básquet', mets: { baja: 4.5, media: 6.5, alta: 8.0 } },
  voley: { label: 'Vóley', mets: { baja: 3.0, media: 4.0, alta: 6.0 } },
  tenis_padel: { label: 'Tenis / Pádel', mets: { baja: 5.0, media: 7.3, alta: 8.5 } },
  boxeo_artes: { label: 'Boxeo / Artes marciales', mets: { baja: 5.5, media: 7.8, alta: 10.3 } },
  bailoterapia_zumba: { label: 'Bailoterapia / Zumba', mets: { baja: 4.8, media: 6.5, alta: 8.8 } },
  danza_baile: { label: 'Danza / Baile', mets: { baja: 3.5, media: 5.0, alta: 7.2 } },
  crossfit_funcional: { label: 'CrossFit / Funcional', mets: { baja: 6.0, media: 8.5, alta: 11.5 } },
  senderismo_trekking: { label: 'Senderismo / Trekking', mets: { baja: 4.5, media: 6.0, alta: 8.0 } },
  patinaje_skate: { label: 'Patinaje / Skate', mets: { baja: 5.0, media: 7.0, alta: 9.0 } },
  ciclismo_spinning: { label: 'Ciclismo de ruta / Spinning', mets: { baja: 6.8, media: 8.5, alta: 11.0 } },
  yoga: { label: 'Yoga', mets: { baja: 2.3, media: 3.0, alta: 4.0 } },
  pilates: { label: 'Pilates', mets: { baja: 2.8, media: 3.5, alta: 4.5 } },
  calistenia: { label: 'Calistenia', mets: { baja: 3.8, media: 5.5, alta: 8.0 } },
  subir_escaleras: { label: 'Subir escaleras', mets: { baja: 4.0, media: 7.5, alta: 9.0 } },
  otro_deporte: { label: 'Otro deporte', mets: { baja: 3.5, media: 5.5, alta: 8.0 } }
};

// -------------------- Base local de alimentos (respaldo offline de data/foods.json) --------------------
export const FALLBACK_FOOD_DB = [
  { id: 'food_pollo_asado', name: 'Pechuga de pollo asada', base: '100g', unitLabel: 'g', kcal: 165, p: 31, c: 0, f: 3.6 },
  { id: 'food_pollo_crudo', name: 'Pechuga de pollo cruda', base: '100g', unitLabel: 'g', kcal: 120, p: 22.5, c: 0, f: 2.6 },
  { id: 'food_muslo_pollo', name: 'Muslo de pollo sin piel cocido', base: '100g', unitLabel: 'g', kcal: 209, p: 26, c: 0, f: 10.9 },
  { id: 'food_carne_molida', name: 'Carne molida magra cocida', base: '100g', unitLabel: 'g', kcal: 217, p: 26, c: 0, f: 11.7 },
  { id: 'food_res_lomo', name: 'Carne de res (lomo) cocida', base: '100g', unitLabel: 'g', kcal: 250, p: 26, c: 0, f: 15 },
  { id: 'food_cerdo_lomo', name: 'Lomo de cerdo cocido', base: '100g', unitLabel: 'g', kcal: 242, p: 27, c: 0, f: 14 },
  { id: 'food_huevo', name: 'Huevo entero (50 g)', base: 'unidad', unitLabel: 'unidad', gramsPerUnit: 50, kcal: 72, p: 6.3, c: 0.4, f: 4.8 },
  { id: 'food_clara', name: 'Clara de huevo (33 g)', base: 'unidad', unitLabel: 'unidad', gramsPerUnit: 33, kcal: 17, p: 3.6, c: 0.2, f: 0.1 },
  { id: 'food_atun_agua', name: 'Atún en agua', base: '100g', unitLabel: 'g', kcal: 116, p: 25.5, c: 0, f: 0.8 },
  { id: 'food_atun_aceite', name: 'Atún en aceite', base: '100g', unitLabel: 'g', kcal: 198, p: 29, c: 0, f: 8.2 },
  { id: 'food_tilapia', name: 'Tilapia / pescado blanco cocido', base: '100g', unitLabel: 'g', kcal: 128, p: 26, c: 0, f: 2.7 },
  { id: 'food_sardina', name: 'Sardina en lata', base: '100g', unitLabel: 'g', kcal: 208, p: 24.6, c: 0, f: 11.5 },
  { id: 'food_salmon', name: 'Salmón cocido', base: '100g', unitLabel: 'g', kcal: 206, p: 22, c: 0, f: 12.4 },
  { id: 'food_camaron', name: 'Camarón cocido', base: '100g', unitLabel: 'g', kcal: 99, p: 24, c: 0.2, f: 0.3 },
  { id: 'food_arroz_blanco', name: 'Arroz blanco cocido', base: '100g', unitLabel: 'g', kcal: 130, p: 2.7, c: 28.2, f: 0.3 },
  { id: 'food_arroz_integral', name: 'Arroz integral cocido', base: '100g', unitLabel: 'g', kcal: 123, p: 2.7, c: 25.6, f: 1 },
  { id: 'food_avena', name: 'Avena en hojuelas', base: '100g', unitLabel: 'g', kcal: 389, p: 16.9, c: 66.3, f: 6.9 },
  { id: 'food_quinua', name: 'Quinua cocida', base: '100g', unitLabel: 'g', kcal: 120, p: 4.4, c: 21.3, f: 1.9 },
  { id: 'food_pasta', name: 'Pasta cocida', base: '100g', unitLabel: 'g', kcal: 158, p: 5.8, c: 30.9, f: 0.9 },
  { id: 'food_papa', name: 'Papa cocida', base: '100g', unitLabel: 'g', kcal: 87, p: 1.9, c: 20.1, f: 0.1 },
  { id: 'food_camote', name: 'Camote cocido', base: '100g', unitLabel: 'g', kcal: 86, p: 1.6, c: 20.1, f: 0.1 },
  { id: 'food_yuca', name: 'Yuca cocida', base: '100g', unitLabel: 'g', kcal: 125, p: 1.1, c: 30, f: 0.3 },
  { id: 'food_choclo', name: 'Choclo / maíz cocido', base: '100g', unitLabel: 'g', kcal: 96, p: 3.4, c: 21, f: 1.5 },
  { id: 'food_platano_verde', name: 'Plátano verde cocido', base: '100g', unitLabel: 'g', kcal: 116, p: 0.8, c: 31, f: 0.2 },
  { id: 'food_platano_maduro', name: 'Plátano maduro cocido', base: '100g', unitLabel: 'g', kcal: 130, p: 1.3, c: 34, f: 0.4 },
  { id: 'food_pan_integral', name: 'Pan integral (rebanada)', base: 'unidad', unitLabel: 'rebanada', gramsPerUnit: 30, kcal: 75, p: 3.6, c: 12.6, f: 1 },
  { id: 'food_pan_blanco', name: 'Pan blanco (rebanada)', base: 'unidad', unitLabel: 'rebanada', gramsPerUnit: 28, kcal: 66, p: 2.2, c: 12.3, f: 0.8 },
  { id: 'food_tortilla_maiz', name: 'Tortilla de maíz', base: 'unidad', unitLabel: 'unidad', gramsPerUnit: 30, kcal: 65, p: 1.7, c: 13.4, f: 0.9 },
  { id: 'food_tortilla_trigo', name: 'Tortilla de trigo', base: 'unidad', unitLabel: 'unidad', gramsPerUnit: 45, kcal: 140, p: 3.7, c: 23, f: 3.6 },
  { id: 'food_guineo', name: 'Guineo / banana', base: 'unidad', unitLabel: 'unidad', gramsPerUnit: 120, kcal: 105, p: 1.3, c: 27, f: 0.4 },
  { id: 'food_manzana', name: 'Manzana', base: 'unidad', unitLabel: 'unidad', gramsPerUnit: 180, kcal: 95, p: 0.5, c: 25, f: 0.3 },
  { id: 'food_papaya', name: 'Papaya', base: '100g', unitLabel: 'g', kcal: 43, p: 0.5, c: 10.8, f: 0.3 },
  { id: 'food_naranja', name: 'Naranja', base: 'unidad', unitLabel: 'unidad', gramsPerUnit: 130, kcal: 62, p: 1.2, c: 15.4, f: 0.2 },
  { id: 'food_aguacate', name: 'Aguacate / palta', base: '100g', unitLabel: 'g', kcal: 160, p: 2, c: 8.5, f: 14.7 },
  { id: 'food_lentejas', name: 'Lentejas cocidas', base: '100g', unitLabel: 'g', kcal: 116, p: 9, c: 20.1, f: 0.4 },
  { id: 'food_frejol', name: 'Fréjol cocido', base: '100g', unitLabel: 'g', kcal: 127, p: 8.7, c: 22.8, f: 0.5 },
  { id: 'food_garbanzos', name: 'Garbanzos cocidos', base: '100g', unitLabel: 'g', kcal: 164, p: 8.9, c: 27.4, f: 2.6 },
  { id: 'food_leche_entera', name: 'Leche entera', base: '100g', unitLabel: 'ml', kcal: 61, p: 3.2, c: 4.8, f: 3.3 },
  { id: 'food_leche_desc', name: 'Leche descremada', base: '100g', unitLabel: 'ml', kcal: 34, p: 3.4, c: 5, f: 0.1 },
  { id: 'food_yogur_griego', name: 'Yogurt griego natural 0%', base: '100g', unitLabel: 'g', kcal: 59, p: 10.2, c: 3.6, f: 0.4 },
  { id: 'food_queso_fresco', name: 'Queso fresco', base: '100g', unitLabel: 'g', kcal: 299, p: 18.1, c: 3, f: 23.8 },
  { id: 'food_whey', name: 'Proteína whey (scoop 30 g)', base: 'unidad', unitLabel: 'scoop', gramsPerUnit: 30, kcal: 120, p: 24, c: 3, f: 1.5 },
  { id: 'food_mant_mani', name: 'Mantequilla de maní', base: '100g', unitLabel: 'g', kcal: 588, p: 25, c: 20, f: 50 },
  { id: 'food_almendras', name: 'Almendras', base: '100g', unitLabel: 'g', kcal: 579, p: 21.2, c: 21.6, f: 49.9 },
  { id: 'food_mani', name: 'Maní tostado', base: '100g', unitLabel: 'g', kcal: 585, p: 23.7, c: 21.5, f: 49.7 },
  { id: 'food_aceite_oliva', name: 'Aceite de oliva', base: '100g', unitLabel: 'g', kcal: 884, p: 0, c: 0, f: 100 },
  { id: 'food_brocoli', name: 'Brócoli cocido', base: '100g', unitLabel: 'g', kcal: 35, p: 2.4, c: 7.2, f: 0.4 },
  { id: 'food_tomate', name: 'Tomate', base: '100g', unitLabel: 'g', kcal: 18, p: 0.9, c: 3.9, f: 0.2 },
  { id: 'food_pepino', name: 'Pepino', base: '100g', unitLabel: 'g', kcal: 15, p: 0.7, c: 3.6, f: 0.1 },
  { id: 'food_lechuga', name: 'Lechuga', base: '100g', unitLabel: 'g', kcal: 15, p: 1.4, c: 2.9, f: 0.2 },
  { id: 'food_zanahoria', name: 'Zanahoria', base: '100g', unitLabel: 'g', kcal: 41, p: 0.9, c: 9.6, f: 0.2 }
];

// -------------------- Cálculo IMC y metas (Mifflin-St Jeor) --------------------
export const ACTIVITY_FACTORS = {
  sedentario: 1.2,
  ligero: 1.375,
  moderado: 1.55,
  alto: 1.725,
  muy_alto: 1.9
};


// -------------------- Selectores personalizados (Bottom-Sheet Lima Atlético) --------------------
export const CUSTOM_SELECT_CONFIG = {
  'routine-select': { title: 'Metodología de entrenamiento', search: false },
  'progress-exercise-select': { title: 'Seleccionar ejercicio', search: true, placeholder: 'Buscar ejercicio o grupo...', parseCount: true },
  'pref-routine': { title: 'Rutina predeterminada', search: false },
  'pref-experience': { title: 'Nivel de experiencia', search: false },
  'pref-weekly-goal': { title: 'Meta semanal de entrenos', search: false },
  'pref-rest': { title: 'Tiempo de descanso', search: false },
  'prof-sex': { title: 'Sexo', search: false },
  'ob-sex': { title: 'Sexo', search: false },
  'calc-sex': { title: 'Sexo', search: false },
  'group-muscle': { title: 'Ilustración muscular', search: true, placeholder: 'Buscar músculo...', showMuscleThumb: true },
  'exercise-group': { title: 'Grupo muscular', search: false },
  'cardio-activity': { title: 'Actividad de cardio', search: true, placeholder: 'Buscar actividad o deporte...' },
  'edit-cardio-activity': { title: 'Actividad de cardio', search: true, placeholder: 'Buscar actividad o deporte...' },
  'compare-photo-1': { title: 'Foto 1 (Antes)', search: false },
  'compare-photo-2': { title: 'Foto 2 (Después)', search: false },
  'calc-activity': { title: 'Nivel de actividad', search: false },
  'calc-daily-activity': { title: 'Actividad diaria fuera del gym', search: false },
  'calc-gym-days': { title: 'Días de entreno por semana', search: false },
  'cf-base': { title: 'Base de cálculo', search: false },
  'logger-meal-slot': { title: 'Momento del día', search: false },
  'pref-timer-sound': { title: 'Sonido del temporizador', search: false },
  'history-month-filter': { title: 'Filtrar sesiones', search: false }
};

// -------------------- Momentos de comida del día (v3.9.8) --------------------
export const MEAL_SLOTS = [
  { id: 'desayuno', label: 'Desayuno' },
  { id: 'almuerzo', label: 'Almuerzo' },
  { id: 'merienda', label: 'Merienda / Cena' },
  { id: 'snacks', label: 'Snacks' }
];

// -------------------- 12 tonos sintetizados del temporizador (Web Audio API, 0 KB) --------------------
export const TIMER_SOUNDS = [
  { id: 'classic', label: 'Clásico FITWIN' },
  { id: 'gym_bell', label: 'Campana Gym' },
  { id: 'double_beep', label: 'Doble Pitido' },
  { id: 'soft_gong', label: 'Gong Suave' },
  { id: 'short_whistle', label: 'Silbato Corto' },
  { id: 'marimba', label: 'Marimba' },
  { id: 'digital_pulse', label: 'Pulso Digital' },
  { id: 'rising_chord', label: 'Acorde Ascendente' },
  { id: 'soft_alert', label: 'Alerta Suave' },
  { id: 'sport_chrono', label: 'Crono Deportivo' },
  { id: 'double_bell', label: 'Campana Doble' },
  { id: 'minimal_echo', label: 'Eco Minimalista' }
];


// -------------------- Recuperación muscular (v3.9.9: 13 grupos base) --------------------
export const LARGE_MUSCLES = new Set(['pecho', 'espalda', 'cuadriceps', 'isquiotibiales', 'gluteos']);
export const RECOVERY_MUSCLE_KEYS = MUSCLE_KEYS.filter((k) => k !== 'fullbody' && k !== 'hombro-posterior');

