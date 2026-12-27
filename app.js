/* ==========================================================
   FITWIN v3 — Lógica principal (JavaScript puro ES6+)
   Sistema visual "Lima Atlético", cero emojis, 100% offline.
   ========================================================== */
(() => {
  'use strict';

  // -------------------- Constantes globales --------------------
  const APP_VERSION = '3.8.7';
  const NAV_STATE_KEY = 'fitwin_nav_state';
  const LAST_QUOTE_IDX_KEY = 'fitwin_last_quote_idx';
  const STORAGE_KEY = 'fitwin_data_v1'; // Clave histórica para compatibilidad total
  const BACKUP_V1_KEY = 'fitwin_backup_v1';
  const BACKUP_V2_KEY = 'fitwin_backup_v2';
  const CORRUPT_BACKUP_KEY = 'fitwin_corrupt_backup';
  const LB_PER_KG = 2.20462;
  const HISTORY_PAGE_SIZE = 20;
  const FREE_EX_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';

  // Exactamente 30 frases motivacionales diarias (cambia según día del año)
  const DAILY_QUOTES = [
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

  const MONTHS_ES = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
  ];
  const MONTHS_SHORT_ES = [
    'ene', 'feb', 'mar', 'abr', 'may', 'jun',
    'jul', 'ago', 'sep', 'oct', 'nov', 'dic'
  ];
  const WEEKDAYS_ES = [
    'domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'
  ];
  const WEEKDAYS_SHORT_ES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const WEEKDAYS_MON_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

  // -------------------- Íconos SVG vectoriales (cero emojis) --------------------
  const ICONS = {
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

  function icon(name, size = 16) {
    const body = ICONS[name] || ICONS.target;
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  // -------------------- Avatares minimalistas SVG + logo FITWIN --------------------
  const AVATAR_PRESETS = [
    { id: 'logo', label: 'Logo FITWIN' },
    { id: 'av_barbell', label: 'Atleta barra', svg: '<svg viewBox="0 0 64 64" fill="none"><rect width="64" height="64" fill="#1F2226"/><rect x="11" y="25" width="6" height="14" rx="2" fill="#C8F53B"/><rect x="17" y="20" width="7" height="24" rx="2" fill="#F5F7FA"/><rect x="24" y="29" width="16" height="6" rx="1.5" fill="#F5F7FA"/><rect x="40" y="20" width="7" height="24" rx="2" fill="#F5F7FA"/><rect x="47" y="25" width="6" height="14" rx="2" fill="#C8F53B"/></svg>' },
    { id: 'av_runner', label: 'Energía', svg: '<svg viewBox="0 0 64 64" fill="none"><rect width="64" height="64" fill="#1F2226"/><polygon points="35 12 16 35 31 35 28 52 48 29 33 29 35 12" stroke="#C8F53B" stroke-width="3" stroke-linejoin="round" fill="rgba(200,245,59,0.18)"/></svg>' },
    { id: 'av_shield', label: 'Fuerza', svg: '<svg viewBox="0 0 64 64" fill="none"><rect width="64" height="64" fill="#1F2226"/><path d="M32 13L49 20v12c0 11-7 17-17 20-10-3-17-9-17-20V20l17-7z" stroke="#F5F7FA" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="31" r="6" fill="#C8F53B"/></svg>' },
    { id: 'av_peak', label: 'Cumbre', svg: '<svg viewBox="0 0 64 64" fill="none"><rect width="64" height="64" fill="#1F2226"/><path d="M12 45L26 22l9 13 6-8 11 18H12z" stroke="#C8F53B" stroke-width="3" stroke-linejoin="round" fill="rgba(200,245,59,0.16)"/></svg>' },
    { id: 'av_user', label: 'Minimal', svg: '<svg viewBox="0 0 64 64" fill="none"><rect width="64" height="64" fill="#1F2226"/><circle cx="32" cy="24" r="9" stroke="#F5F7FA" stroke-width="3"/><path d="M15 51c2-9 9-14 17-14s15 5 17 14" stroke="#C8F53B" stroke-width="3" stroke-linecap="round"/></svg>' }
  ];

  // -------------------- Grupos musculares: mapeo exacto 1 a 1 (15 imágenes) --------------------
  const MUSCLE_IMAGE_MAP = {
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

  const MUSCLE_KEYS = Object.keys(MUSCLE_IMAGE_MAP);

  const MUSCLE_LABELS = {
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

  const MUSCLE_ALIAS_MAP = {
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

  const GROUP_PRESETS = [
    { name: 'Pecho', muscle: 'pecho' },
    { name: 'Espalda', muscle: 'espalda' },
    { name: 'Hombros', muscle: 'hombros' },
    { name: 'Hombro posterior', muscle: 'hombro-posterior' },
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

  // -------------------- Metodologías / Guías de rutina (v3.3.0) --------------------
  const ROUTINES = {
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
          { name: 'Face pull', muscle: 'hombro-posterior', sets: 2, reps: '12-15', rir: '0-2', type: 'aislamiento' },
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
          { name: 'Face pull', muscle: 'hombro-posterior', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' },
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
          { name: 'Pájaros en polea', muscle: 'hombro-posterior', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' },
          { name: 'Encogimientos con mancuernas', muscle: 'trapecio', sets: 2, reps: '10-12', rir: '0-1', type: 'aislamiento' },
          { name: 'Curl con barra Z', muscle: 'biceps', sets: 3, reps: '8-12', rir: '0-1', type: 'aislamiento' }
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
          { name: 'Face pull', muscle: 'hombro-posterior', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' },
          { name: 'Curl con barra Z', muscle: 'biceps', sets: 3, reps: '8-12', rir: '0-1', type: 'aislamiento' }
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
          { name: 'Reverse pec deck', muscle: 'hombro-posterior', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' },
          { name: 'Curl martillo', muscle: 'biceps', sets: 3, reps: '10-12', rir: '0-1', type: 'aislamiento' }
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
          { name: 'Face pull', muscle: 'hombro-posterior', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' },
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
          { name: 'Reverse pec deck', muscle: 'hombro-posterior', sets: 2, reps: '12-15', rir: '0-1', type: 'aislamiento' }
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
          { name: 'Reverse pec deck', muscle: 'hombro-posterior', sets: 3, reps: '12-15', rir: '0-1', type: 'aislamiento' },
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
          { name: 'Reverse pec deck', muscle: 'hombro-posterior', sets: 2, reps: '10-12', rir: '0', type: 'aislamiento' },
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
          { name: 'Face pull', muscle: 'hombro-posterior', sets: 3, reps: '12-15', rir: '1-2', type: 'aislamiento' }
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

  function normalizeRoutineId(id) {
    if (id && ROUTINES[id]) return id;
    if (id === 'ppl') return 'ppl_6';
    if (id === 'resistencia') return 'full_body';
    return 'ppl_ul';
  }

  // -------------------- Biblioteca de ejercicios mapeada a free-exercise-db --------------------
  // Formato: [nombre, posiciónInicial, ejecución, tipSeguridad, dbId|null]
  const EXERCISE_CATALOG = {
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
      ['Press de hombro en máquina', 'Asiento ajustado para iniciar con manos a nivel de orejas.', 'Empuja firme hacia arriba y desciende controlado.', 'Mantén la cabeza apoyada sin empujarla hacia adelante.', 'Machine_Shoulder_Military_Press']
    ],
    'hombro-posterior': [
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
  const CARDIO_INTENSITY_LABELS = { baja: 'Baja', media: 'Media', alta: 'Alta' };
  const CARDIO_ACTIVITIES = {
    caminadora: { label: 'Caminadora / Caminar', mets: { baja: 2.8, media: 4.3, alta: 6.0 } },
    correr: { label: 'Correr', mets: { baja: 7.0, media: 9.8, alta: 11.8 } },
    cuerda: { label: 'Saltar la cuerda', mets: { baja: 8.0, media: 11.0, alta: 12.3 } },
    bicicleta: { label: 'Bicicleta', mets: { baja: 4.0, media: 6.8, alta: 10.0 } },
    eliptica: { label: 'Elíptica', mets: { baja: 4.0, media: 5.0, alta: 7.5 } },
    escaladora: { label: 'Escaladora', mets: { baja: 6.0, media: 8.5, alta: 10.5 } },
    natacion: { label: 'Natación', mets: { baja: 5.8, media: 8.0, alta: 10.0 } },
    remo: { label: 'Remo', mets: { baja: 4.8, media: 7.0, alta: 9.5 } },
    hiit: { label: 'HIIT / Circuito', mets: { baja: 6.5, media: 9.0, alta: 12.0 } }
  };

  // -------------------- Base local de alimentos (respaldo offline de data/foods.json) --------------------
  const FALLBACK_FOOD_DB = [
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

  // -------------------- Utilidades generales --------------------
  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function normalizeText(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  function slugify(str) {
    return normalizeText(str)
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  function toLocalISODate(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function parseISODate(str) {
    if (!str || typeof str !== 'string') return new Date();
    const parts = str.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return new Date();
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function getMondayWeekDates(refISO = toLocalISODate()) {
    const d = parseISODate(refISO);
    const monOffset = (d.getDay() + 6) % 7;
    const mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - monOffset);
    return Array.from({ length: 7 }, (_, i) => {
      const cur = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i);
      return toLocalISODate(cur);
    });
  }

  function formatDateLong(iso) {
    const d = parseISODate(iso);
    const wd = WEEKDAYS_ES[d.getDay()];
    return `${wd.charAt(0).toUpperCase()}${wd.slice(1)}, ${d.getDate()} de ${MONTHS_ES[d.getMonth()]} de ${d.getFullYear()}`;
  }

  function formatDateMedium(iso) {
    const d = parseISODate(iso);
    return `${WEEKDAYS_SHORT_ES[d.getDay()]}, ${d.getDate()} ${MONTHS_SHORT_ES[d.getMonth()]} ${d.getFullYear()}`;
  }

  function formatDateShort(iso) {
    const d = parseISODate(iso);
    return `${d.getDate()} ${MONTHS_SHORT_ES[d.getMonth()]}`;
  }

  function formatMonthYear(iso) {
    const d = parseISODate(iso);
    return `${MONTHS_ES[d.getMonth()]} ${d.getFullYear()}`;
  }

  function getCurrentTimeHHMM() {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }

  function parseDecimal(raw) {
    if (raw === null || raw === undefined) return NaN;
    const cleaned = String(raw).trim().replace(',', '.');
    if (cleaned === '') return NaN;
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : NaN;
  }

  // Acepta altura en cm (170, 175.5) o en metros con punto o coma (1.70, 1,70)
  function parseHeightCm(raw) {
    const num = parseDecimal(raw);
    if (!Number.isFinite(num) || num <= 0) return null;
    if (num >= 0.5 && num <= 2.6) return Math.round(num * 100 * 10) / 10;
    if (num >= 50 && num <= 260) return Math.round(num * 10) / 10;
    return null;
  }

  function fmtNum(val, maxDec = 1) {
    if (!Number.isFinite(val)) return '0';
    return String(Number(val.toFixed(maxDec)));
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function clamp(num, min, max) {
    return Math.min(max, Math.max(min, num));
  }

  // Detecta y valida enlaces de YouTube, Shorts, TikTok e Instagram Reels
  function detectVideoPlatform(raw) {
    if (!raw || typeof raw !== 'string') return null;
    try {
      const u = new URL(raw.trim());
      if (u.protocol !== 'https:') return null;
      const host = u.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
      if (host === 'youtube.com' || host === 'youtu.be' || host.endsWith('.youtube.com')) {
        const isShort = u.pathname.includes('/shorts/');
        return { platform: isShort ? 'YouTube Shorts' : 'YouTube', host, url: u.href };
      }
      if (host === 'tiktok.com' || host === 'vm.tiktok.com' || host.endsWith('.tiktok.com')) {
        return { platform: 'TikTok', host, url: u.href };
      }
      if (host === 'instagram.com' || host.endsWith('.instagram.com')) {
        const isReel = u.pathname.includes('/reel');
        return { platform: isReel ? 'Instagram Reel' : 'Instagram', host, url: u.href };
      }
      return null;
    } catch (_err) {
      return null;
    }
  }

  // -------------------- Mapeo exacto 1 a 1 de ilustraciones anatómicas --------------------
  function resolveCanonicalMuscleKey(muscle, groupName = '') {
    const rawM = normalizeText(muscle);
    const rawName = normalizeText(groupName);
    if (MUSCLE_IMAGE_MAP[rawM]) return rawM;
    if (MUSCLE_ALIAS_MAP[rawM]) return MUSCLE_ALIAS_MAP[rawM];
    // Compatibilidad con grupos heredados (ej. "brazos" llamado "Tríceps", o "core")
    if (MUSCLE_ALIAS_MAP[rawName]) return MUSCLE_ALIAS_MAP[rawName];
    if (rawM === 'brazos') return 'biceps';
    if (rawM === 'piernas') return 'cuadriceps';
    if (rawM === 'torso') return 'pecho';
    return 'fullbody';
  }

  function getMuscleImage(muscle, groupName = '') {
    const key = resolveCanonicalMuscleKey(muscle, groupName);
    return MUSCLE_IMAGE_MAP[key] || MUSCLE_IMAGE_MAP.fullbody;
  }

  function muscleThumbHtml(muscle, cls = 'group-card-img', alt = '') {
    const src = getMuscleImage(muscle, alt);
    return `<img src="${src}" alt="${escapeHtml(alt)}" class="${cls}" loading="lazy" onerror="this.src='assets/muscles/fullbody.jpeg';">`;
  }

  // -------------------- Índice plano del catálogo de ejercicios --------------------
  const CATALOG_LIST = [];
  const CATALOG_BY_ID = new Map();
  const CATALOG_BY_NAME = new Map();

  for (const [muscleKey, items] of Object.entries(EXERCISE_CATALOG)) {
    for (const [name, setup, execution, tip, dbId] of items) {
      const normName = normalizeText(name);
      if (CATALOG_BY_NAME.has(normName)) continue;
      const id = `cat_${slugify(name)}`;
      const entry = {
        id,
        muscleKey,
        name,
        dbId: dbId || null,
        images: dbId ? [`${FREE_EX_BASE}${dbId}/0.jpg`, `${FREE_EX_BASE}${dbId}/1.jpg`] : null,
        technique: { setup, execution, tip }
      };
      CATALOG_LIST.push(entry);
      CATALOG_BY_ID.set(id, entry);
      CATALOG_BY_NAME.set(normName, entry);
    }
  }

  function findGroupPresetByName(name) {
    const norm = normalizeText(name);
    const aliasKey = MUSCLE_ALIAS_MAP[norm];
    if (aliasKey) {
      return GROUP_PRESETS.find((p) => p.muscle === aliasKey) || null;
    }
    return GROUP_PRESETS.find((p) => normalizeText(p.name) === norm) || null;
  }

  function getExerciseCatalogEntry(exercise) {
    if (!exercise) return null;
    if (exercise.catalogId && CATALOG_BY_ID.has(exercise.catalogId)) {
      return CATALOG_BY_ID.get(exercise.catalogId);
    }
    return CATALOG_BY_NAME.get(normalizeText(exercise.name)) || null;
  }

  function getExerciseAnimImages(exercise) {
    const cat = getExerciseCatalogEntry(exercise);
    return cat && cat.images ? cat.images : null;
  }

  function getEffectiveTechnique(exercise) {
    if (exercise && exercise.technique && (exercise.technique.setup || exercise.technique.execution || exercise.technique.tip)) {
      return exercise.technique;
    }
    const cat = getExerciseCatalogEntry(exercise);
    if (cat) return cat.technique;
    return {
      setup: 'Adopta una postura estable, abdomen activo y rango cómodo antes de iniciar.',
      execution: 'Ejecuta el movimiento de forma controlada tanto en la subida como en la bajada.',
      tip: 'Evita compensar con impulso y detente si sientes molestia articular. Puedes editar esta guía.'
    };
  }

  // -------------------- Helpers de avatar (conserva foto personalizada) --------------------
  function getProfileCustomPhoto(profileObj = state.profile) {
    if (!profileObj) return '';
    if (typeof profileObj.customPhoto === 'string' && profileObj.customPhoto.startsWith('data:image/')) {
      return profileObj.customPhoto;
    }
    if (typeof profileObj.avatarDataUrl === 'string' && profileObj.avatarDataUrl.startsWith('data:image/')) {
      return profileObj.avatarDataUrl;
    }
    return '';
  }

  function getProfileActiveAvatar(profileObj = state.profile) {
    if (!profileObj) return 'logo';
    const photo = getProfileCustomPhoto(profileObj);
    if (profileObj.avatar === 'custom' && photo) return 'custom';
    if (typeof profileObj.avatar === 'string' && AVATAR_PRESETS.some((a) => a.id === profileObj.avatar)) {
      return profileObj.avatar;
    }
    if (profileObj.avatarType === 'custom' && photo) return 'custom';
    if (typeof profileObj.avatarId === 'string' && AVATAR_PRESETS.some((a) => a.id === profileObj.avatarId)) {
      return profileObj.avatarId;
    }
    return 'logo';
  }

  function getAvatarMarkup(profileObj = state.profile) {
    const photo = getProfileCustomPhoto(profileObj);
    const activeAv = getProfileActiveAvatar(profileObj);
    if (activeAv === 'custom' && photo) {
      return `<img src="${escapeHtml(photo)}" alt="Foto de perfil">`;
    }
    if (activeAv === 'logo') {
      return '<img src="icon.png.jpeg" alt="FITWIN" onerror="this.style.display=\'none\';">';
    }
    const found = AVATAR_PRESETS.find((a) => a.id === activeAv);
    if (found && found.svg) return found.svg;
    return '<img src="icon.png.jpeg" alt="FITWIN">';
  }

  function compressAvatarFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('read'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('img'));
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const size = 200;
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  // -------------------- Helpers de unidades (siempre kg interno) --------------------
  function unitLabel() {
    return state?.settings?.unit === 'lb' ? 'lb' : 'kg';
  }

  function toDisplayWeight(kg) {
    if (kg === null || kg === undefined || !Number.isFinite(Number(kg))) return null;
    const val = Number(kg);
    return unitLabel() === 'lb'
      ? Number((val * LB_PER_KG).toFixed(1))
      : Number(val.toFixed(2));
  }

  function fromDisplayWeight(val) {
    const num = parseDecimal(val);
    if (!Number.isFinite(num) || num < 0) return null;
    const kg = unitLabel() === 'lb' ? num / LB_PER_KG : num;
    return Number(kg.toFixed(3));
  }

  function formatWeight(kg, withUnit = true) {
    const d = toDisplayWeight(kg);
    if (d === null) return '—';
    const maxDec = unitLabel() === 'lb' ? 1 : 2;
    return withUnit ? `${fmtNum(d, maxDec)} ${unitLabel()}` : fmtNum(d, maxDec);
  }

  function formatVolume(volKg) {
    const d = unitLabel() === 'lb' ? volKg * LB_PER_KG : volKg;
    return `${fmtNum(d, unitLabel() === 'lb' ? 0 : 1)} ${unitLabel()}`;
  }

  // -------------------- Cálculo IMC y metas (Mifflin-St Jeor) --------------------
  const ACTIVITY_FACTORS = {
    sedentario: 1.2,
    ligero: 1.375,
    moderado: 1.55,
    alto: 1.725,
    muy_alto: 1.9
  };

  function calcImcInfo(weightKg, heightCm) {
    if (!weightKg || !heightCm || weightKg <= 0 || heightCm <= 0) return null;
    const hM = heightCm / 100;
    const imc = weightKg / (hM * hM);
    let cat = 'Normal';
    let color = '#C8F53B';
    if (imc < 18.5) { cat = 'Bajo peso'; color = '#38BDF8'; }
    else if (imc >= 25 && imc < 30) { cat = 'Sobrepeso'; color = '#FBBF24'; }
    else if (imc >= 30) { cat = 'Obesidad'; color = '#F87171'; }
    return { imc, cat, color };
  }

  function calcNutritionPlan({ weightKg, heightCm, age, sex, activity, goalType }) {
    const imcInfo = calcImcInfo(weightKg, heightCm);
    if (!imcInfo || !age || age <= 0) return null;
    const tmb = 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'm' ? -161 : 5);
    const maintenance = Math.round(tmb * (ACTIVITY_FACTORS[activity] || 1.55));
    let kcal = maintenance;
    if (goalType === 'definicion') kcal = Math.max(1200, maintenance - 400);
    if (goalType === 'volumen') kcal = maintenance + 300;
    if (goalType === 'fuerza') kcal = maintenance + 150;
    const protein = Math.round(weightKg * (goalType === 'definicion' ? 2.2 : 1.8));
    const fat = Math.round((kcal * 0.25) / 9);
    const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
    return { ...imcInfo, maintenance, goal: { kcal, protein, carbs, fat } };
  }

  // -------------------- Construcción limpia de plantilla según rutina --------------------
  function buildRoutineTemplate(routineId) {
    const r = ROUTINES[normalizeRoutineId(routineId)] || ROUTINES.ppl_ul;
    const sourceDays = r.days.length > 0 ? r.days : ROUTINES.ppl_ul.days;
    const groupByMuscle = new Map();
    const groups = [];
    const exercises = [];
    const exByKey = new Map();

    for (const day of sourceDays) {
      for (const it of day.items) {
        const mKey = resolveCanonicalMuscleKey(it.muscle);
        let grp = groupByMuscle.get(mKey);
        if (!grp) {
          grp = {
            id: `grp_${mKey}`,
            name: MUSCLE_LABELS[mKey] || 'Grupo',
            muscle: mKey
          };
          groupByMuscle.set(mKey, grp);
          groups.push(grp);
        }
        const exKey = `${mKey}::${normalizeText(it.name)}`;
        if (exByKey.has(exKey)) {
          const existing = exByKey.get(exKey);
          const labels = existing.dayLabel ? existing.dayLabel.split(' · ') : [];
          if (!labels.includes(day.title)) {
            labels.push(day.title);
            existing.dayLabel = labels.join(' · ');
          }
          continue;
        }
        const cat = CATALOG_BY_NAME.get(normalizeText(it.name));
        const exObj = {
          id: `ex_${slugify(it.name)}_${mKey}`,
          groupId: grp.id,
          name: it.name,
          targetSets: it.sets || r.sets,
          targetReps: it.reps || r.reps,
          targetRir: it.rir || r.rir,
          dayLabel: day.title || '',
          catalogId: cat ? cat.id : null,
          technique: null,
          videoUrl: ''
        };
        exByKey.set(exKey, exObj);
        exercises.push(exObj);
      }
    }

    return { groups, exercises };
  }

  function replaceTemplateWithRoutine(routineId) {
    const r = ROUTINES[normalizeRoutineId(routineId)] || ROUTINES.ppl_ul;
    const tpl = buildRoutineTemplate(r.id);
    // Limpieza total de la plantilla activa; historial, PRs y nutrición se conservan intactos
    state.groups = tpl.groups;
    state.exercises = tpl.exercises;
    state.draft.setsByExercise = {};
    state.draft.activeGroupId = tpl.groups[0]?.id || '';
    state.settings.activeRoutine = r.id;
    state.settings.restPreset = r.rest;
    if (!state.exercises.some((e) => e.id === selectedProgressExerciseId)) {
      selectedProgressExerciseId = state.exercises[0]?.id || '';
    }
  }

  function requestRoutineSwitch(newRoutineId, sourceSelectEl = null) {
    const targetId = normalizeRoutineId(newRoutineId);
    const currentId = state.settings.activeRoutine;
    if (targetId === currentId) return;
    const routine = ROUTINES[targetId];
    if (!routine) return;
    // Revertir inmediatamente el selector para que si cancela conserve el valor actual
    if (sourceSelectEl) {
      sourceSelectEl.value = currentId;
      syncCustomSelect(sourceSelectEl);
    }

    askConfirm(
      'Cambiar rutina',
      `Cambiar a la rutina ${routine.name} reemplazará los ejercicios activos de tu plantilla actual. Tu historial y récords se conservarán. ¿Continuar?`,
      () => {
        replaceTemplateWithRoutine(routine.id);
        setTimerPreset(routine.rest);
        saveState();
        refreshAll();
        const prefSel = document.getElementById('pref-routine');
        if (prefSel) {
          prefSel.value = routine.id;
          syncCustomSelect(prefSel);
        }
        showToast(`Rutina "${routine.name}" cargada`);
      },
      'Cambiar rutina'
    );
  }

  // -------------------- Estado inicial por defecto v3.3.0 --------------------
  function createDefaultState() {
    const today = toLocalISODate();
    const defaultRoutineId = 'ppl_ul';
    const tpl = buildRoutineTemplate(defaultRoutineId);

    return {
      version: 3,
      theme: 'dark',
      settings: {
        unit: 'kg',
        autoRestTimer: false,
        restPreset: ROUTINES[defaultRoutineId].rest,
        activeRoutine: defaultRoutineId,
        weeklyGoal: null,
        waterGoalMl: 2500
      },
      profile: {
        name: '',
        avatar: 'logo',
        customPhoto: '',
        avatarType: 'preset',
        avatarId: 'logo',
        avatarDataUrl: '',
        weightKg: null,
        heightCm: null,
        age: null,
        sex: 'h',
        activity: 'moderado',
        goalType: 'volumen',
        onboardingDone: false
      },
      groups: tpl.groups,
      exercises: tpl.exercises,
      draft: {
        date: today,
        activeGroupId: tpl.groups[0]?.id || '',
        setsByExercise: {}
      },
      sessions: [],
      cardioSessions: [],
      completedWorkoutDates: {},
      nutritionGoal: { kcal: 2400, protein: 160, carbs: 260, fat: 75 },
      mealsByDate: {},
      waterByDate: {},
      favoriteMeals: [
        { id: 'fav_avena', name: 'Avena con proteína', kcal: 430, protein: 34, carbs: 52, fat: 9 },
        { id: 'fav_pollo', name: 'Pollo con arroz', kcal: 610, protein: 48, carbs: 68, fat: 14 },
        { id: 'fav_yogur', name: 'Yogurt griego con fruta', kcal: 260, protein: 20, carbs: 28, fat: 6 }
      ],
      customFoods: [],
      customRecipes: []
    };
  }

  // -------------------- Migración automática v1 / v2 -> v3 --------------------
  function migrateToV3(raw) {
    if (!raw || typeof raw !== 'object') return createDefaultState();
    const m = JSON.parse(JSON.stringify(raw));
    const version = Number(m.version) || 1;

    if (version < 2) {
      m.settings = {
        unit: m.settings?.unit === 'lb' ? 'lb' : 'kg',
        autoRestTimer: Boolean(m.settings?.autoRestTimer),
        restPreset: [60, 90, 120, 180].includes(Number(m.settings?.restPreset)) ? Number(m.settings.restPreset) : 90
      };
      m.profile = {
        weightKg: null, heightCm: null, age: null, sex: 'h', activity: 'moderado', goalType: 'volumen'
      };
      if (!Array.isArray(m.customFoods)) m.customFoods = [];
      if (Array.isArray(m.groups)) {
        m.groups = m.groups.map((g) => {
          const preset = findGroupPresetByName(g.name);
          return { id: g.id, name: g.name, muscle: g.muscle || (preset ? preset.muscle : 'fullbody') };
        });
      }
      if (Array.isArray(m.exercises)) {
        m.exercises = m.exercises.map((e) => {
          const cat = CATALOG_BY_NAME.get(normalizeText(e.name));
          return {
            ...e,
            catalogId: e.catalogId !== undefined ? e.catalogId : (cat ? cat.id : null),
            technique: e.technique || null,
            videoUrl: typeof e.videoUrl === 'string' ? e.videoUrl : ''
          };
        });
      }
      if (m.draft && m.draft.setsByExercise && typeof m.draft.setsByExercise === 'object') {
        const nextSets = {};
        for (const [exId, sets] of Object.entries(m.draft.setsByExercise)) {
          if (!Array.isArray(sets)) continue;
          nextSets[exId] = sets.map((s) => {
            const w = s.weightKg !== undefined ? parseDecimal(s.weightKg) : parseDecimal(s.weight);
            const r = parseDecimal(s.reps);
            const rir = parseDecimal(s.rir);
            return {
              weightKg: Number.isFinite(w) && w >= 0 ? Number(w.toFixed(3)) : null,
              reps: Number.isFinite(r) && r >= 0 ? Math.round(r) : null,
              rir: Number.isFinite(rir) && rir >= 0 ? Math.round(rir) : null,
              note: String(s.note || ''),
              done: Boolean(s.done)
            };
          });
        }
        m.draft.setsByExercise = nextSets;
      }
    }

    if (version < 3) {
      m.settings = {
        unit: m.settings?.unit === 'lb' ? 'lb' : 'kg',
        autoRestTimer: Boolean(m.settings?.autoRestTimer),
        restPreset: [60, 90, 120, 180].includes(Number(m.settings?.restPreset)) ? Number(m.settings.restPreset) : 90,
        activeRoutine: normalizeRoutineId(m.settings?.activeRoutine)
      };
      m.profile = {
        name: typeof m.profile?.name === 'string' ? m.profile.name : '',
        avatarType: m.profile?.avatarType === 'custom' ? 'custom' : 'preset',
        avatarId: typeof m.profile?.avatarId === 'string' ? m.profile.avatarId : 'logo',
        avatarDataUrl: typeof m.profile?.avatarDataUrl === 'string' ? m.profile.avatarDataUrl : '',
        weightKg: m.profile?.weightKg ?? null,
        heightCm: m.profile?.heightCm ?? null,
        age: m.profile?.age ?? null,
        sex: m.profile?.sex === 'm' ? 'm' : 'h',
        activity: m.profile?.activity || 'moderado',
        goalType: m.profile?.goalType || 'volumen',
        onboardingDone: Boolean(m.profile?.onboardingDone)
      };
      if (Array.isArray(m.exercises)) {
        m.exercises = m.exercises.map((e) => {
          const cat = e.catalogId ? CATALOG_BY_ID.get(e.catalogId) : CATALOG_BY_NAME.get(normalizeText(e.name));
          return {
            ...e,
            targetRir: typeof e.targetRir === 'string' && e.targetRir.trim() ? e.targetRir : '1-2',
            catalogId: cat ? cat.id : (e.catalogId || null)
          };
        });
      }
      m.version = 3;
    }

    // Normalización segura v3.3.0 (sin borrar datos previos)
    if (Array.isArray(m.groups)) {
      m.groups = m.groups.map((g) => ({
        ...g,
        muscle: resolveCanonicalMuscleKey(g.muscle, g.name)
      }));
    }
    if (!m.completedWorkoutDates || typeof m.completedWorkoutDates !== 'object') {
      m.completedWorkoutDates = {};
    }
    if (m.settings) {
      m.settings.activeRoutine = normalizeRoutineId(m.settings.activeRoutine);
      const wg = Number(m.settings.weeklyGoal);
      m.settings.weeklyGoal = Number.isInteger(wg) && wg >= 1 && wg <= 7 ? wg : null;
    }
    // Migración segura v3.5.0: conservar foto personalizada independientemente del avatar activo
    if (m.profile && typeof m.profile === 'object') {
      const photo = getProfileCustomPhoto(m.profile);
      m.profile.customPhoto = photo;
      m.profile.avatarDataUrl = photo;
      m.profile.avatar = getProfileActiveAvatar(m.profile);
    }

    return m;
  }

  function sanitizeState(raw) {
    const base = createDefaultState();
    if (!raw || typeof raw !== 'object') return base;

    const theme = raw.theme === 'light' ? 'light' : 'dark';
    const rawWg = Number(raw.settings?.weeklyGoal);
    const rawWaterGoal = Number(raw.settings?.waterGoalMl);
    const settings = {
      unit: raw.settings?.unit === 'lb' ? 'lb' : 'kg',
      autoRestTimer: Boolean(raw.settings?.autoRestTimer),
      restPreset: [60, 90, 120, 180].includes(Number(raw.settings?.restPreset)) ? Number(raw.settings.restPreset) : 90,
      activeRoutine: normalizeRoutineId(raw.settings?.activeRoutine),
      weeklyGoal: Number.isInteger(rawWg) && rawWg >= 1 && rawWg <= 7 ? rawWg : null,
      waterGoalMl: Number.isFinite(rawWaterGoal) && rawWaterGoal >= 500 ? clamp(Math.round(rawWaterGoal), 500, 8000) : 2500
    };

    const rp = raw.profile || {};
    const validAct = ['sedentario', 'ligero', 'moderado', 'alto', 'muy_alto'];
    const validGoals = ['definicion', 'mantenimiento', 'fuerza', 'volumen'];
    const customPhoto = getProfileCustomPhoto(rp);
    const activeAv = getProfileActiveAvatar({ ...rp, customPhoto });
    const profile = {
      name: typeof rp.name === 'string' ? rp.name.trim().slice(0, 32) : '',
      avatar: activeAv,
      customPhoto,
      avatarType: activeAv === 'custom' && customPhoto ? 'custom' : 'preset',
      avatarId: activeAv === 'custom' ? (AVATAR_PRESETS.some((a) => a.id === rp.avatarId) ? rp.avatarId : 'logo') : activeAv,
      avatarDataUrl: customPhoto,
      weightKg: Number.isFinite(Number(rp.weightKg)) && Number(rp.weightKg) > 0 ? Number(rp.weightKg) : null,
      heightCm: Number.isFinite(Number(rp.heightCm)) && Number(rp.heightCm) > 0 ? Number(rp.heightCm) : null,
      age: Number.isFinite(Number(rp.age)) && Number(rp.age) > 0 ? Math.round(Number(rp.age)) : null,
      sex: rp.sex === 'm' ? 'm' : 'h',
      activity: validAct.includes(rp.activity) ? rp.activity : 'moderado',
      goalType: validGoals.includes(rp.goalType) ? rp.goalType : 'volumen',
      onboardingDone: Boolean(rp.onboardingDone)
    };

    const groups = Array.isArray(raw.groups)
      ? raw.groups
          .filter((g) => g && typeof g.id === 'string' && typeof g.name === 'string')
          .map((g) => ({
            id: g.id,
            name: g.name.trim().slice(0, 32) || 'Grupo',
            muscle: resolveCanonicalMuscleKey(g.muscle, g.name)
          }))
      : base.groups;

    const exercises = Array.isArray(raw.exercises)
      ? raw.exercises
          .filter((e) => e && typeof e.id === 'string' && typeof e.name === 'string')
          .map((e) => {
            const tech = e.technique && typeof e.technique === 'object'
              ? {
                  setup: String(e.technique.setup || ''),
                  execution: String(e.technique.execution || ''),
                  tip: String(e.technique.tip || '')
                }
              : null;
            const validVideo = detectVideoPlatform(e.videoUrl);
            const catByName = CATALOG_BY_NAME.get(normalizeText(e.name));
            const catById = e.catalogId && CATALOG_BY_ID.has(e.catalogId) ? CATALOG_BY_ID.get(e.catalogId) : null;
            const resolvedCatalogId = catByName
              ? catByName.id
              : (catById && normalizeText(catById.name) === normalizeText(e.name) ? catById.id : null);
            return {
              id: e.id,
              groupId: typeof e.groupId === 'string' ? e.groupId : (groups[0]?.id || ''),
              name: e.name.trim().slice(0, 60) || 'Ejercicio',
              targetSets: clamp(parseInt(e.targetSets, 10) || 3, 1, 15),
              targetReps: String(e.targetReps || '10-12').trim().slice(0, 16),
              targetRir: String(e.targetRir || '1-2').trim().slice(0, 10),
              dayLabel: typeof e.dayLabel === 'string' ? e.dayLabel.trim().slice(0, 60) : '',
              catalogId: resolvedCatalogId,
              unilateral: Boolean(e.unilateral),
              technique: tech,
              videoUrl: validVideo ? validVideo.url : ''
            };
          })
      : base.exercises;

    const validExIds = new Set(exercises.map((e) => e.id));
    const activeGroupId = groups.some((g) => g.id === raw.draft?.activeGroupId)
      ? raw.draft.activeGroupId
      : (groups[0]?.id || '');

    const setsByExercise = {};
    if (raw.draft && raw.draft.setsByExercise && typeof raw.draft.setsByExercise === 'object') {
      for (const [exId, sets] of Object.entries(raw.draft.setsByExercise)) {
        if (!validExIds.has(exId) || !Array.isArray(sets)) continue;
        setsByExercise[exId] = sets.map((s) => {
          const wRaw = s.weightKg !== undefined ? s.weightKg : s.weight;
          const w = parseDecimal(wRaw);
          const r = parseDecimal(s.reps);
          const rir = parseDecimal(s.rir);
          const wL = parseDecimal(s.weightLeftKg);
          const rL = parseDecimal(s.repsLeft);
          const rirL = parseDecimal(s.rirLeft);
          const wR = parseDecimal(s.weightRightKg);
          const rR = parseDecimal(s.repsRight);
          const rirR = parseDecimal(s.rirRight);
          const out = {
            weightKg: Number.isFinite(w) && w >= 0 ? Number(w.toFixed(3)) : null,
            reps: Number.isFinite(r) && r >= 0 ? Math.round(r) : null,
            rir: Number.isFinite(rir) && rir >= 0 ? Math.round(rir) : null,
            note: String(s.note || '').slice(0, 120),
            done: Boolean(s.done)
          };
          if (s.weightLeftKg !== undefined || s.weightRightKg !== undefined || s.repsLeft !== undefined || s.repsRight !== undefined) {
            out.weightLeftKg = Number.isFinite(wL) && wL >= 0 ? Number(wL.toFixed(3)) : null;
            out.repsLeft = Number.isFinite(rL) && rL >= 0 ? Math.round(rL) : null;
            out.rirLeft = Number.isFinite(rirL) && rirL >= 0 ? Math.round(rirL) : null;
            out.weightRightKg = Number.isFinite(wR) && wR >= 0 ? Number(wR.toFixed(3)) : null;
            out.repsRight = Number.isFinite(rR) && rR >= 0 ? Math.round(rR) : null;
            out.rirRight = Number.isFinite(rirR) && rirR >= 0 ? Math.round(rirR) : null;
          }
          return out;
        });
      }
    }

    const draft = {
      date: (raw.draft && /^\d{4}-\d{2}-\d{2}$/.test(raw.draft.date)) ? raw.draft.date : toLocalISODate(),
      activeGroupId,
      setsByExercise
    };

    const sessions = Array.isArray(raw.sessions)
      ? raw.sessions
          .filter((s) => s && typeof s.id === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.date) && Array.isArray(s.entries))
          .map((s) => ({
            id: s.id,
            date: s.date,
            createdAt: Number(s.createdAt) || Date.now(),
            ...(typeof s.completed === 'boolean' ? { completed: s.completed } : {}),
            entries: s.entries
              .filter((en) => en && typeof en.exerciseId === 'string' && Array.isArray(en.sets))
              .map((en) => ({
                exerciseId: en.exerciseId,
                exerciseName: String(en.exerciseName || 'Ejercicio'),
                groupId: String(en.groupId || ''),
                groupName: String(en.groupName || 'General'),
                sets: en.sets.map((st) => {
                  const baseSet = {
                    weight: Number.isFinite(Number(st.weight)) && Number(st.weight) >= 0 ? Number(st.weight) : 0,
                    reps: Number.isFinite(Number(st.reps)) && Number(st.reps) >= 0 ? Math.round(Number(st.reps)) : 0,
                    rir: (st.rir === '' || st.rir === null || st.rir === undefined || !Number.isFinite(Number(st.rir))) ? '' : Number(st.rir),
                    note: String(st.note || '').slice(0, 120),
                    done: st.done !== false
                  };
                  if (st.unilateral) {
                    const wL = Number.isFinite(Number(st.weightLeft)) && Number(st.weightLeft) >= 0 ? Number(st.weightLeft) : 0;
                    const rL = Number.isFinite(Number(st.repsLeft)) && Number(st.repsLeft) >= 0 ? Math.round(Number(st.repsLeft)) : 0;
                    const rirL = (st.rirLeft === '' || st.rirLeft === null || st.rirLeft === undefined || !Number.isFinite(Number(st.rirLeft))) ? '' : Number(st.rirLeft);
                    const wR = Number.isFinite(Number(st.weightRight)) && Number(st.weightRight) >= 0 ? Number(st.weightRight) : 0;
                    const rR = Number.isFinite(Number(st.repsRight)) && Number(st.repsRight) >= 0 ? Math.round(Number(st.repsRight)) : 0;
                    const rirR = (st.rirRight === '' || st.rirRight === null || st.rirRight === undefined || !Number.isFinite(Number(st.rirRight))) ? '' : Number(st.rirRight);
                    baseSet.unilateral = true;
                    baseSet.weightLeft = wL;
                    baseSet.repsLeft = rL;
                    baseSet.rirLeft = rirL;
                    baseSet.weightRight = wR;
                    baseSet.repsRight = rR;
                    baseSet.rirRight = rirR;
                    baseSet.weight = Math.max(wL, wR);
                    baseSet.reps = wR > wL ? rR : rL;
                  }
                  return baseSet;
                })
              }))
          }))
      : [];

    const completedWorkoutDates = {};
    if (raw.completedWorkoutDates && typeof raw.completedWorkoutDates === 'object') {
      for (const [k, v] of Object.entries(raw.completedWorkoutDates)) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(k) && v) completedWorkoutDates[k] = true;
      }
    }

    const g = raw.nutritionGoal || {};
    const nutritionGoal = {
      kcal: clamp(Math.round(Number(g.kcal) || base.nutritionGoal.kcal), 500, 10000),
      protein: clamp(Math.round(Number(g.protein) >= 0 ? Number(g.protein) : base.nutritionGoal.protein), 0, 600),
      carbs: clamp(Math.round(Number(g.carbs) >= 0 ? Number(g.carbs) : base.nutritionGoal.carbs), 0, 1200),
      fat: clamp(Math.round(Number(g.fat) >= 0 ? Number(g.fat) : base.nutritionGoal.fat), 0, 400)
    };

    const mealsByDate = {};
    if (raw.mealsByDate && typeof raw.mealsByDate === 'object') {
      for (const [dateKey, list] of Object.entries(raw.mealsByDate)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !Array.isArray(list)) continue;
        mealsByDate[dateKey] = list
          .filter((m) => m && typeof m.id === 'string' && typeof m.name === 'string')
          .map((m) => ({
            id: m.id,
            name: m.name.trim().slice(0, 60) || 'Comida',
            kcal: Math.max(0, Number(m.kcal) || 0),
            protein: Math.max(0, Number(m.protein) || 0),
            carbs: Math.max(0, Number(m.carbs) || 0),
            fat: Math.max(0, Number(m.fat) || 0),
            time: String(m.time || ''),
            foodId: typeof m.foodId === 'string' ? m.foodId : undefined,
            qty: Number.isFinite(Number(m.qty)) ? Number(m.qty) : undefined,
            qtyUnit: typeof m.qtyUnit === 'string' ? m.qtyUnit : undefined
          }));
      }
    }

    const favoriteMeals = Array.isArray(raw.favoriteMeals)
      ? raw.favoriteMeals
          .filter((m) => m && typeof m.id === 'string' && typeof m.name === 'string')
          .map((m) => ({
            id: m.id,
            name: m.name.trim().slice(0, 60) || 'Favorita',
            kcal: Math.max(0, Number(m.kcal) || 0),
            protein: Math.max(0, Number(m.protein) || 0),
            carbs: Math.max(0, Number(m.carbs) || 0),
            fat: Math.max(0, Number(m.fat) || 0)
          }))
      : base.favoriteMeals;

    const customFoods = Array.isArray(raw.customFoods)
      ? raw.customFoods
          .filter((f) => f && typeof f.id === 'string' && typeof f.name === 'string')
          .map((f) => ({
            id: f.id,
            name: f.name.trim().slice(0, 60) || 'Alimento',
            base: f.base === 'unidad' ? 'unidad' : '100g',
            unitLabel: String(f.unitLabel || (f.base === 'unidad' ? 'unidad' : 'g')).slice(0, 20),
            ...(Number.isFinite(Number(f.gramsPerUnit)) && Number(f.gramsPerUnit) > 0 ? { gramsPerUnit: Math.round(Number(f.gramsPerUnit)) } : {}),
            kcal: Math.max(0, Number(f.kcal) || 0),
            p: Math.max(0, Number(f.p) || 0),
            c: Math.max(0, Number(f.c) || 0),
            f: Math.max(0, Number(f.f) || 0)
          }))
      : [];

    const customRecipes = Array.isArray(raw.customRecipes)
      ? raw.customRecipes
          .filter((r) => r && typeof r.id === 'string' && typeof r.name === 'string')
          .map((r) => {
            const ingredients = Array.isArray(r.ingredients)
              ? r.ingredients
                  .filter((ing) => ing && typeof ing.name === 'string')
                  .map((ing) => ({
                    foodId: typeof ing.foodId === 'string' ? ing.foodId : '',
                    name: ing.name.trim().slice(0, 60) || 'Ingrediente',
                    qty: Math.max(0, Number(ing.qty) || 0),
                    qtyUnit: String(ing.qtyUnit || 'g').slice(0, 20),
                    kcal: Math.max(0, Number(ing.kcal) || 0),
                    protein: Math.max(0, Number(ing.protein) || 0),
                    carbs: Math.max(0, Number(ing.carbs) || 0),
                    fat: Math.max(0, Number(ing.fat) || 0)
                  }))
              : [];
            return {
              id: r.id,
              name: r.name.trim().slice(0, 60) || 'Receta',
              ingredients,
              kcal: Math.max(0, Number(r.kcal) || 0),
              protein: Math.max(0, Number(r.protein) || 0),
              carbs: Math.max(0, Number(r.carbs) || 0),
              fat: Math.max(0, Number(r.fat) || 0)
            };
          })
      : [];

    const cardioSessions = Array.isArray(raw.cardioSessions)
      ? raw.cardioSessions
          .filter((cs) => cs && typeof cs.id === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(cs.date))
          .map((cs) => {
            const actKey = CARDIO_ACTIVITIES[cs.activity] ? cs.activity : 'caminadora';
            const intKey = ['baja', 'media', 'alta'].includes(cs.intensity) ? cs.intensity : 'media';
            const mins = clamp(Math.round(Number(cs.minutes) || 0), 1, 600);
            const dist = cs.distanceKm !== null && cs.distanceKm !== undefined && cs.distanceKm !== ''
              ? Number(cs.distanceKm)
              : null;
            const met = Number.isFinite(Number(cs.met)) && Number(cs.met) > 0
              ? Number(cs.met)
              : CARDIO_ACTIVITIES[actKey].mets[intKey];
            const weightUsedKg = Number.isFinite(Number(cs.weightUsedKg)) && Number(cs.weightUsedKg) > 0
              ? Number(cs.weightUsedKg)
              : (profile.weightKg || 70);
            return {
              id: cs.id,
              date: cs.date,
              activity: actKey,
              activityLabel: String(cs.activityLabel || CARDIO_ACTIVITIES[actKey].label).slice(0, 50),
              minutes: mins,
              intensity: intKey,
              distanceKm: Number.isFinite(dist) && dist > 0 ? Number(dist.toFixed(2)) : null,
              met: Number(met.toFixed(2)),
              weightUsedKg: Number(weightUsedKg.toFixed(1)),
              kcal: Number.isFinite(Number(cs.kcal)) && Number(cs.kcal) >= 0
                ? Math.round(Number(cs.kcal))
                : Math.round(met * weightUsedKg * (mins / 60)),
              createdAt: Number(cs.createdAt) || Date.now()
            };
          })
      : [];

    const waterByDate = {};
    if (raw.waterByDate && typeof raw.waterByDate === 'object') {
      for (const [dKey, ml] of Object.entries(raw.waterByDate)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dKey)) continue;
        const val = Number(ml);
        if (Number.isFinite(val) && val > 0) {
          waterByDate[dKey] = clamp(Math.round(val), 0, 15000);
        }
      }
    }

    return {
      version: 3,
      theme,
      settings,
      profile,
      groups,
      exercises,
      draft,
      sessions,
      cardioSessions,
      completedWorkoutDates,
      nutritionGoal,
      mealsByDate,
      waterByDate,
      favoriteMeals,
      customFoods,
      customRecipes
    };
  }

  function loadState() {
    let rawText = null;
    try {
      rawText = localStorage.getItem(STORAGE_KEY);
    } catch (_err) {
      return createDefaultState();
    }
    if (!rawText) return createDefaultState();

    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch (_err) {
      try { localStorage.setItem(CORRUPT_BACKUP_KEY, rawText); } catch (_e2) { /* ignorar */ }
      return createDefaultState();
    }

    const oldVer = Number(parsed?.version) || 1;
    if (oldVer < 2) {
      try {
        if (!localStorage.getItem(BACKUP_V1_KEY)) localStorage.setItem(BACKUP_V1_KEY, rawText);
      } catch (_err) { /* ignorar */ }
    } else if (oldVer < 3) {
      try {
        if (!localStorage.getItem(BACKUP_V2_KEY)) localStorage.setItem(BACKUP_V2_KEY, rawText);
      } catch (_err) { /* ignorar */ }
    }

    const migrated = sanitizeState(migrateToV3(parsed));
    if (oldVer < 3) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated)); } catch (_err) { /* ignorar */ }
    }
    return migrated;
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_err) {
      showToast('No se pudo guardar en el dispositivo', true);
    }
  }

  // -------------------- Estado de UI en memoria --------------------
  let state = loadState();
  let activeTab = 'inicio';
  let activeNutritionTab = 'hoy';
  let nutritionDate = toLocalISODate();
  let selectedCalendarDate = toLocalISODate();
  const todayObj = new Date();
  let calYear = todayObj.getFullYear();
  let calMonth = todayObj.getMonth();

  let selectedProgressExerciseId = state.exercises[0]?.id || '';
  let progressMetric = 'weight';
  let progressSideFilter = 'both';
  let progressSearchTerm = '';
  let historyLimit = HISTORY_PAGE_SIZE;

  let activeTechniqueExerciseId = null;
  let editingSessionCopy = null;
  let selectedFoodId = null;
  let selectedFoodMode = 'portion';
  let recipeEditId = '';
  let recipeDraftIngredients = [];
  let recipePickerFoodId = null;
  let recipePickerMode = 'portion';
  let mealAutoFoodId = null;
  let calcGoalType = state.profile.goalType || 'volumen';
  let activeTrainMode = 'fuerza';
  let activeCardioIntensity = 'media';
  let editCardioIntensity = 'media';
  let lastExerciseMismatchKey = '';
  let energyWeekOffset = 0;
  let selectedEnergyDayIdx = null;
  let progressPhotosCache = [];
  let pendingPhotoDataUrl = '';
  let activeViewerPhotoId = null;
  let recoveryShowAll = false;
  let lastHomeSessionGroupId = '';
  let lastHomePrExerciseId = '';
  let trainGroupFilter = 'todos';
  let activeProgressTab = 'fuerza';
  let activeCalendarSubTab = 'entrenamiento';

  // Base de alimentos cargada dinámicamente + resultados online (Open Food Facts)
  let loadedFoodDb = FALLBACK_FOOD_DB;
  let onlineFoodResults = [];
  let onlineFoodQuery = '';
  let onlineFoodLoading = false;
  let onlineFoodError = '';

  // Onboarding temporal
  let obStep = 1;
  let obTemp = {
    avatar: getProfileActiveAvatar(state.profile),
    customPhoto: getProfileCustomPhoto(state.profile),
    avatarType: state.profile.avatarType,
    avatarId: state.profile.avatarId,
    avatarDataUrl: getProfileCustomPhoto(state.profile),
    goalType: state.profile.goalType || 'volumen',
    routine: normalizeRoutineId(state.settings.activeRoutine)
  };

  let sessionQuoteIndex = 0;
  let splashTimeoutId = null;
  let splashDismissed = false;
  let activeCustomSelectId = null;

  let toastTimeout = null;
  let pendingConfirmAction = null;
  let pendingDoubleConfirmAction = null;

  // Cronómetro de descanso
  const restTimer = {
    preset: state.settings.restPreset || 90,
    remaining: state.settings.restPreset || 90,
    total: state.settings.restPreset || 90,
    running: false,
    endAt: null,
    intervalId: null
  };

  // Animación global tipo GIF para miniaturas (0.jpg <-> 1.jpg)
  let thumbPhase = 0;
  let thumbIntervalId = null;

  // Animación dedicada para el modal Ver técnica
  const techAnim = {
    images: null,
    phase: 0,
    playing: true,
    intervalId: null
  };

  function startGlobalThumbAnimator() {
    if (thumbIntervalId) return;
    thumbIntervalId = setInterval(() => {
      if (activeTab !== 'entrenar') return;
      thumbPhase = thumbPhase === 0 ? 1 : 0;
      document.querySelectorAll('.exercise-thumb-img[data-img0][data-img1]').forEach((img) => {
        if (img.dataset.failed === '1') return;
        const nextSrc = thumbPhase === 0 ? img.dataset.img0 : img.dataset.img1;
        if (img.src !== nextSrc) img.src = nextSrc;
      });
    }, 1250);
  }

  function stopTechAnimInterval() {
    if (techAnim.intervalId) {
      clearInterval(techAnim.intervalId);
      techAnim.intervalId = null;
    }
  }

  function updateTechAnimFrame() {
    const img = document.getElementById('tech-anim-img');
    const pill = document.getElementById('tech-phase-pill');
    const btn = document.getElementById('btn-tech-play-toggle');
    if (!techAnim.images) {
      pill.textContent = 'Vista anatómica';
      btn.hidden = true;
      return;
    }
    btn.hidden = false;
    btn.textContent = techAnim.playing ? 'Pausar' : 'Reproducir';
    pill.textContent = `Posición ${techAnim.phase + 1} / 2`;
    img.src = techAnim.images[techAnim.phase];
  }

  function startTechAnim() {
    stopTechAnimInterval();
    if (!techAnim.images || !techAnim.playing) return;
    techAnim.intervalId = setInterval(() => {
      techAnim.phase = techAnim.phase === 0 ? 1 : 0;
      updateTechAnimFrame();
    }, 1100);
  }

  // -------------------- Toast --------------------
  const toastEl = document.getElementById('toast');

  function showToast(message, isError = false) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.toggle('is-error', isError);
    toastEl.hidden = false;
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastEl.hidden = true;
    }, 2800);
  }

  // -------------------- Modales (<dialog>) y bloqueo de scroll centralizado --------------------
  let lockedScrollY = 0;

  function syncModalScrollLock() {
    const openCount = document.querySelectorAll('dialog[open]').length;
    if (openCount > 0) {
      if (!document.body.classList.contains('modal-open')) {
        lockedScrollY = window.scrollY || window.pageYOffset || 0;
        document.body.classList.add('modal-open');
        document.body.style.top = `-${lockedScrollY}px`;
      }
      return;
    }
    if (document.body.classList.contains('modal-open')) {
      const restoreY = lockedScrollY;
      document.body.classList.remove('modal-open');
      document.body.style.top = '';
      window.scrollTo(0, restoreY);
    }
  }

  function openDialog(id) {
    const dialog = document.getElementById(id);
    if (!dialog) return;
    if (!dialog.hasAttribute('tabindex')) dialog.setAttribute('tabindex', '-1');
    const wasOpen = Boolean(dialog.open || dialog.hasAttribute('open'));
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    syncModalScrollLock();
    if (!wasOpen && dialog.open && !dialog.contains(document.activeElement)) {
      try { dialog.focus({ preventScroll: true }); } catch (_e) { /* sin foco */ }
    }
  }

  function closeDialog(dialog) {
    if (!dialog) return;
    if (dialog.id === 'modal-technique') stopTechAnimInterval();
    if (typeof dialog.close === 'function') {
      if (dialog.open) dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
    syncModalScrollLock();
  }

  function askConfirm(title, message, onConfirm, okLabel = 'Confirmar') {
    document.getElementById('modal-confirm-title').textContent = title;
    document.getElementById('modal-confirm-message').textContent = message;
    document.getElementById('btn-confirm-ok').textContent = okLabel;
    pendingConfirmAction = onConfirm;
    openDialog('modal-confirm');
  }

  function askDoubleConfirm(onConfirmed) {
    pendingDoubleConfirmAction = onConfirmed;
    const input = document.getElementById('confirm-type-input');
    input.value = '';
    openDialog('modal-confirm-type');
  }

  function setupDialogs() {
    document.querySelectorAll('dialog.modal').forEach((dialog) => {
      dialog.addEventListener('click', (e) => {
        if (e.target === dialog) closeDialog(dialog);
      });
    });

    document.querySelectorAll('dialog').forEach((dialog) => {
      dialog.addEventListener('close', () => {
        if (dialog.id === 'modal-technique') stopTechAnimInterval();
        syncModalScrollLock();
      });
      dialog.addEventListener('cancel', () => {
        if (dialog.id === 'modal-technique') stopTechAnimInterval();
        setTimeout(syncModalScrollLock, 0);
      });
    });

    document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
      btn.addEventListener('click', () => closeDialog(btn.closest('dialog')));
    });

    document.getElementById('btn-confirm-ok').addEventListener('click', () => {
      const action = pendingConfirmAction;
      pendingConfirmAction = null;
      closeDialog(document.getElementById('modal-confirm'));
      if (typeof action === 'function') action();
    });

    document.getElementById('form-confirm-type').addEventListener('submit', (e) => {
      e.preventDefault();
      if (document.getElementById('confirm-type-input').value.trim() !== 'BORRAR') {
        showToast('Escribe exactamente BORRAR para confirmar', true);
        return;
      }
      const action = pendingDoubleConfirmAction;
      pendingDoubleConfirmAction = null;
      closeDialog(document.getElementById('modal-confirm-type'));
      if (typeof action === 'function') action();
    });
  }

  // -------------------- Guardas globales de inputs numéricos --------------------
  function setupNumericGuards() {
    const allowedNavKeys = new Set([
      'Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
      'Tab', 'Enter', 'Home', 'End', 'Escape'
    ]);

    document.addEventListener('keydown', (e) => {
      const el = e.target;
      if (!el || el.tagName !== 'INPUT' || el.type !== 'number') return;
      if (e.ctrlKey || e.metaKey || e.altKey || allowedNavKeys.has(e.key)) return;
      const blocked = ['e', 'E', '+', '-'];
      if (el.hasAttribute('data-int')) blocked.push('.', ',');
      if (blocked.includes(e.key)) e.preventDefault();
    });

    document.addEventListener('input', (e) => {
      const el = e.target;
      if (!el || el.tagName !== 'INPUT' || el.type !== 'number') return;
      // Permitir estados intermedios válidos al escribir decimales ("12.", ",")
      if (el.value !== '') {
        const n = Number(el.value);
        if (Number.isFinite(n) && n < 0) el.value = '';
      }
    });

    document.addEventListener('paste', (e) => {
      const el = e.target;
      if (!el || el.tagName !== 'INPUT' || el.type !== 'number') return;
      const text = (e.clipboardData || window.clipboardData)?.getData('text') || '';
      const cleaned = el.hasAttribute('data-int')
        ? text.replace(/[^0-9]/g, '')
        : text.replace(',', '.').replace(/[^0-9.]/g, '');
      e.preventDefault();
      el.value = cleaned;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });

    document.addEventListener('blur', (e) => {
      const el = e.target;
      if (!el || el.tagName !== 'INPUT' || el.type !== 'number' || el.value === '') return;
      const n = Number(el.value);
      if (Number.isFinite(n) && n >= 0) el.value = String(n);
    }, true);
  }

  // -------------------- Tema, avatar, unidades y navegación --------------------
  function applyTheme(theme) {
    state.theme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    const metaTheme = document.getElementById('meta-theme-color');
    if (metaTheme) {
      metaTheme.setAttribute('content', state.theme === 'dark' ? '#0C0D0E' : '#F5F6F8');
    }
    const optDark = document.getElementById('theme-opt-dark');
    const optLight = document.getElementById('theme-opt-light');
    if (optDark && optLight) {
      optDark.classList.toggle('is-active', state.theme === 'dark');
      optLight.classList.toggle('is-active', state.theme === 'light');
    }
  }

  function renderHeaderAvatar() {
    const btn = document.getElementById('btn-profile');
    if (btn) btn.innerHTML = getAvatarMarkup(state.profile);
  }

  function syncUnitButtonsUI() {
    const u = unitLabel();
    document.querySelectorAll('.js-unit-btn').forEach((btn) => {
      const active = btn.dataset.unit === u;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    const calcLbl = document.getElementById('calc-weight-label');
    if (calcLbl) calcLbl.textContent = `Peso (${u})`;
    const profLbl = document.getElementById('prof-weight-label');
    if (profLbl) profLbl.textContent = `Peso actual (${u})`;
    const obLbl = document.getElementById('ob-weight-label');
    if (obLbl) obLbl.textContent = `Peso (${u})`;
    const photoLbl = document.getElementById('photo-upload-weight-label');
    if (photoLbl) photoLbl.textContent = `Peso opcional (${u})`;
  }

  function setGlobalUnit(newUnit) {
    const u = newUnit === 'lb' ? 'lb' : 'kg';
    if (state.settings.unit === u) return;
    state.settings.unit = u;
    saveState();
    syncUnitButtonsUI();
    refreshAll();
    if (document.getElementById('modal-calculator').open) {
      const wInput = document.getElementById('calc-weight');
      if (state.profile.weightKg) wInput.value = formatWeight(state.profile.weightKg, false);
      renderCalculatorResults();
    }
    if (document.getElementById('modal-profile').open) {
      const pw = document.getElementById('prof-weight');
      if (state.profile.weightKg) pw.value = formatWeight(state.profile.weightKg, false);
      renderProfileImcBadge();
    }
    if (!document.getElementById('onboarding-overlay').hidden) {
      renderOnboardingImc();
    }
    const cmpDlg = document.getElementById('modal-photo-compare');
    if (cmpDlg && cmpDlg.open) {
      populateCompareSelects(false);
      renderPhotoCompareContent();
    }
    const upDlg = document.getElementById('modal-photo-upload');
    if (upDlg && upDlg.open && state.profile.weightKg) {
      document.getElementById('photo-upload-weight').value = formatWeight(state.profile.weightKg, false);
    }
    showToast(`Unidad cambiada a ${u}`);
  }

  function refreshAll() {
    renderHeaderAvatar();
    syncUnitButtonsUI();
    if (activeTab === 'inicio') renderHomeView();
    if (activeTab === 'entrenar') renderTrainView();
    if (activeTab === 'progreso') renderProgressView();
    if (activeTab === 'nutricion') renderNutritionView();
    if (activeTab === 'calendario') renderCalendarView();
  }

  function saveNavState() {
    try {
      sessionStorage.setItem(NAV_STATE_KEY, JSON.stringify({
        activeTab,
        activeNutritionTab,
        activeProgressTab,
        activeCalendarSubTab,
        activeTrainMode
      }));
    } catch (_err) { /* sin sessionStorage */ }
  }

  function loadNavState() {
    try {
      const raw = sessionStorage.getItem(NAV_STATE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      const validTabs = ['inicio', 'entrenar', 'progreso', 'nutricion', 'calendario'];
      return {
        activeTab: validTabs.includes(parsed.activeTab) ? parsed.activeTab : 'inicio',
        activeNutritionTab: ['hoy', 'anadir', 'favoritas'].includes(parsed.activeNutritionTab) ? parsed.activeNutritionTab : 'hoy',
        activeProgressTab: ['fuerza', 'cuerpo', 'energia'].includes(parsed.activeProgressTab) ? parsed.activeProgressTab : 'fuerza',
        activeCalendarSubTab: parsed.activeCalendarSubTab === 'nutricion' ? 'nutricion' : 'entrenamiento',
        activeTrainMode: parsed.activeTrainMode === 'cardio' ? 'cardio' : 'fuerza'
      };
    } catch (_err) {
      return null;
    }
  }

  function switchTab(tabName) {
    activeTab = tabName;
    document.body.dataset.activeTab = tabName;
    document.querySelectorAll('.nav-item').forEach((btn) => {
      const isActive = btn.dataset.tab === tabName;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });
    document.querySelectorAll('.tab-view').forEach((section) => {
      const isActive = section.id === `view-${tabName}`;
      section.hidden = !isActive;
      section.classList.toggle('is-active', isActive);
    });
    saveNavState();
    refreshAll();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // -------------------- Selectores personalizados (Bottom-Sheet Lima Atlético) --------------------
  const CUSTOM_SELECT_CONFIG = {
    'routine-select': { title: 'Metodología de entrenamiento', search: false },
    'progress-exercise-select': { title: 'Seleccionar ejercicio', search: true, placeholder: 'Buscar ejercicio o grupo...', parseCount: true },
    'pref-routine': { title: 'Rutina predeterminada', search: false },
    'pref-weekly-goal': { title: 'Meta semanal de entrenos', search: false },
    'pref-rest': { title: 'Tiempo de descanso', search: false },
    'prof-sex': { title: 'Sexo', search: false },
    'ob-sex': { title: 'Sexo', search: false },
    'calc-sex': { title: 'Sexo', search: false },
    'group-muscle': { title: 'Ilustración muscular', search: true, placeholder: 'Buscar músculo...', showMuscleThumb: true },
    'exercise-group': { title: 'Grupo muscular', search: false },
    'cardio-activity': { title: 'Actividad de cardio', search: false },
    'edit-cardio-activity': { title: 'Actividad de cardio', search: false },
    'compare-photo-1': { title: 'Foto 1 (Antes)', search: false },
    'compare-photo-2': { title: 'Foto 2 (Después)', search: false },
    'calc-activity': { title: 'Nivel de actividad', search: false },
    'cf-base': { title: 'Base de cálculo', search: false }
  };

  function syncCustomSelect(selectElOrId) {
    const sel = typeof selectElOrId === 'string' ? document.getElementById(selectElOrId) : selectElOrId;
    if (!sel || !sel.id) return;
    const trigger = document.querySelector(`.custom-select-trigger[data-select-for="${CSS.escape(sel.id)}"]`);
    if (!trigger) return;
    const labelEl = trigger.querySelector('.cs-trigger-label');
    if (!labelEl) return;
    const selectedOpt = sel.options[sel.selectedIndex] || sel.options[0];
    labelEl.textContent = selectedOpt ? selectedOpt.textContent : 'Seleccionar';
  }

  function syncAllCustomSelects() {
    document.querySelectorAll('.custom-select-trigger[data-select-for]').forEach((btn) => {
      syncCustomSelect(btn.dataset.selectFor);
    });
  }

  function renderCustomSelectOptions(query = '') {
    const optionsEl = document.getElementById('cs-options');
    const sel = activeCustomSelectId ? document.getElementById(activeCustomSelectId) : null;
    if (!optionsEl || !sel) return;
    const cfg = CUSTOM_SELECT_CONFIG[activeCustomSelectId] || {};
    const q = normalizeText(query);
    const currentVal = sel.value;

    let html = '';
    let matchCount = 0;

    const buildOptionBtn = (opt) => {
      const rawText = opt.textContent || '';
      let mainText = rawText;
      let countBadge = '';
      if (cfg.parseCount) {
        const m = rawText.match(/^(.*?)\s+\((\d+)\)$/);
        if (m) {
          mainText = m[1];
          countBadge = `${m[2]} ses.`;
        }
      }
      const isSelected = opt.value === currentVal;
      const thumb = cfg.showMuscleThumb
        ? `<img src="${getMuscleImage(opt.value)}" alt="" class="sheet-option-thumb" loading="lazy">`
        : '';
      matchCount += 1;
      return `
        <button
          type="button"
          class="sheet-option ${isSelected ? 'is-selected' : ''}"
          role="option"
          aria-selected="${isSelected}"
          data-cs-value="${escapeHtml(opt.value)}"
          ${opt.disabled ? 'disabled' : ''}
        >
          <span class="sheet-option-main">
            ${thumb}
            <span class="sheet-option-text">${escapeHtml(mainText)}</span>
          </span>
          <span class="sheet-option-right">
            ${countBadge ? `<span class="sheet-option-count">${escapeHtml(countBadge)}</span>` : ''}
            ${isSelected ? `<span class="sheet-option-check" aria-hidden="true">${icon('check', 18)}</span>` : ''}
          </span>
        </button>
      `;
    };

    for (const child of Array.from(sel.children)) {
      if (child.tagName === 'OPTGROUP') {
        const groupLabel = child.getAttribute('label') || '';
        const groupOpts = Array.from(child.children).filter((o) => {
          if (!q) return true;
          return normalizeText(o.textContent).includes(q) || normalizeText(groupLabel).includes(q);
        });
        if (!groupOpts.length) continue;
        html += `<div class="sheet-group-label">${escapeHtml(groupLabel)}</div>`;
        html += groupOpts.map(buildOptionBtn).join('');
      } else if (child.tagName === 'OPTION') {
        if (q && !normalizeText(child.textContent).includes(q)) continue;
        html += buildOptionBtn(child);
      }
    }

    optionsEl.innerHTML = matchCount > 0
      ? html
      : '<div class="empty-state"><strong>Sin coincidencias</strong>Prueba con otro término de búsqueda.</div>';
  }

  function openCustomSelectSheet(selectId) {
    const sel = document.getElementById(selectId);
    if (!sel) return;
    activeCustomSelectId = selectId;
    const cfg = CUSTOM_SELECT_CONFIG[selectId] || { title: 'Seleccionar', search: false };
    document.getElementById('cs-sheet-title').textContent = cfg.title;
    const searchWrap = document.getElementById('cs-search-wrap');
    const searchInput = document.getElementById('cs-search-input');
    searchWrap.hidden = !cfg.search;
    searchInput.value = '';
    if (cfg.placeholder) searchInput.placeholder = cfg.placeholder;
    renderCustomSelectOptions('');
    const dlg = document.getElementById('modal-custom-select');
    if (dlg) {
      if (!dlg.hasAttribute('tabindex')) dlg.setAttribute('tabindex', '-1');
      const wasOpen = Boolean(dlg.open || dlg.hasAttribute('open'));
      if (typeof dlg.showModal === 'function') {
        if (!dlg.open) dlg.showModal();
      } else {
        dlg.setAttribute('open', '');
      }
      syncModalScrollLock();
      if (!wasOpen && dlg.open && !dlg.contains(document.activeElement)) {
        try { dlg.focus({ preventScroll: true }); } catch (_e) { /* sin foco */ }
      }
    }
    if (!cfg.search && dlg) {
      setTimeout(() => {
        const selItem = dlg.querySelector('.sheet-option.is-selected');
        if (selItem) selItem.scrollIntoView({ block: 'nearest' });
      }, 40);
    }
  }

  // -------------------- Splash in-app y frases aleatorias --------------------
  function pickRandomQuoteIndex(excludeIdx = null) {
    let prev = excludeIdx;
    if (prev === null || !Number.isInteger(prev)) {
      try {
        const stored = parseInt(localStorage.getItem(LAST_QUOTE_IDX_KEY), 10);
        prev = Number.isInteger(stored) ? stored : -1;
      } catch (_err) {
        prev = -1;
      }
    }
    if (DAILY_QUOTES.length <= 1) return 0;
    let next = Math.floor(Math.random() * DAILY_QUOTES.length);
    if (next === prev) next = (next + 1 + Math.floor(Math.random() * (DAILY_QUOTES.length - 1))) % DAILY_QUOTES.length;
    try { localStorage.setItem(LAST_QUOTE_IDX_KEY, String(next)); } catch (_err) { /* ignorar */ }
    return next;
  }

  function dismissSplash() {
    if (splashDismissed) return;
    splashDismissed = true;
    if (splashTimeoutId) {
      clearTimeout(splashTimeoutId);
      splashTimeoutId = null;
    }
    const overlay = document.getElementById('splash-overlay');
    if (!overlay) return;
    overlay.classList.add('is-hiding');
    setTimeout(() => {
      overlay.hidden = true;
    }, 360);
  }

  function initSplashOverlay(skipSplash = false) {
    sessionQuoteIndex = pickRandomQuoteIndex();
    const splashQuote = document.getElementById('splash-quote');
    if (splashQuote) splashQuote.textContent = DAILY_QUOTES[sessionQuoteIndex];
    const overlay = document.getElementById('splash-overlay');
    if (!overlay) return;
    if (skipSplash) {
      splashDismissed = true;
      overlay.classList.add('is-hiding');
      overlay.hidden = true;
      return;
    }
    splashTimeoutId = setTimeout(dismissSplash, 1800);
  }

  function cycleHomeQuote() {
    const quoteEl = document.getElementById('home-quote');
    if (!quoteEl) return;
    quoteEl.classList.add('is-swapping');
    setTimeout(() => {
      sessionQuoteIndex = pickRandomQuoteIndex(sessionQuoteIndex);
      quoteEl.textContent = DAILY_QUOTES[sessionQuoteIndex];
      quoteEl.classList.remove('is-swapping');
    }, 150);
  }

  // -------------------- Renderizar selector de avatares --------------------
  function renderAvatarPicker(containerId, activeAvatar, customPhoto) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const hasCustom = Boolean(customPhoto && typeof customPhoto === 'string' && customPhoto.startsWith('data:image/'));
    el.classList.toggle('has-custom-photo', hasCustom);

    let html = '';
    if (hasCustom) {
      const isCustomActive = activeAvatar === 'custom';
      html += `
        <button type="button" class="avatar-choice ${isCustomActive ? 'is-active' : ''}" data-avatar-id="custom" title="Tu foto" aria-label="Usar tu foto personalizada">
          <img src="${escapeHtml(customPhoto)}" alt="Tu foto">
        </button>
      `;
    }

    html += AVATAR_PRESETS.map((av) => {
      const isActive = activeAvatar === av.id || (!hasCustom && activeAvatar === 'custom' && av.id === 'logo');
      const inner = av.id === 'logo'
        ? '<img src="icon.png.jpeg" alt="FITWIN">'
        : av.svg;
      return `
        <button type="button" class="avatar-choice ${isActive ? 'is-active' : ''}" data-avatar-id="${escapeHtml(av.id)}" title="${escapeHtml(av.label)}" aria-label="${escapeHtml(av.label)}">
          ${inner}
        </button>
      `;
    }).join('');

    el.innerHTML = html;

    if (containerId === 'profile-avatar-picker') {
      document.getElementById('profile-avatar-preview').innerHTML = getAvatarMarkup({
        avatar: activeAvatar,
        customPhoto: hasCustom ? customPhoto : ''
      });
      const remBtn = document.getElementById('btn-remove-custom-photo');
      if (remBtn) remBtn.hidden = !hasCustom;
    }
  }

  // ==========================================================
  // ONBOARDING PASO A PASO (solo primer ingreso)
  // ==========================================================
  function showOnboarding() {
    obStep = 1;
    const savedPhoto = getProfileCustomPhoto(state.profile);
    const savedAv = getProfileActiveAvatar(state.profile);
    obTemp = {
      avatar: savedAv,
      customPhoto: savedPhoto,
      avatarType: savedAv === 'custom' && savedPhoto ? 'custom' : 'preset',
      avatarId: savedAv === 'custom' ? 'logo' : savedAv,
      avatarDataUrl: savedPhoto,
      goalType: state.profile.goalType || 'volumen',
      routine: normalizeRoutineId(state.settings.activeRoutine)
    };

    document.getElementById('ob-name').value = state.profile.name || '';
    document.getElementById('ob-age').value = state.profile.age ? String(state.profile.age) : '';
    document.getElementById('ob-sex').value = state.profile.sex || 'h';
    syncCustomSelect('ob-sex');
    document.getElementById('ob-height').value = state.profile.heightCm ? String(state.profile.heightCm) : '';
    document.getElementById('ob-weight').value = state.profile.weightKg ? formatWeight(state.profile.weightKg, false) : '';

    renderAvatarPicker('ob-avatar-picker', obTemp.avatar, obTemp.customPhoto);

    const routineGrid = document.getElementById('ob-routine-grid');
    routineGrid.innerHTML = Object.values(ROUTINES).map((r) => `
      <button type="button" class="choice-card ${obTemp.routine === r.id ? 'is-active' : ''}" data-ob-routine="${escapeHtml(r.id)}">
        <strong>${escapeHtml(r.name)}</strong>
        <span>${r.sets} series · ${escapeHtml(r.reps)} reps</span>
      </button>
    `).join('');

    document.querySelectorAll('[data-ob-goal]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.obGoal === obTemp.goalType);
    });

    syncUnitButtonsUI();
    renderOnboardingImc();
    updateOnboardingStepUI();
    document.getElementById('onboarding-overlay').hidden = false;
  }

  function updateOnboardingStepUI() {
    document.querySelectorAll('.ob-step').forEach((s) => {
      s.hidden = Number(s.dataset.obStep) !== obStep;
    });
    document.getElementById('ob-progress-bar').style.width = `${obStep * 25}%`;
    document.getElementById('btn-ob-back').hidden = obStep === 1;
    document.getElementById('btn-ob-next').textContent = obStep === 4 ? 'Comenzar' : 'Continuar';
    if (obStep === 4) renderOnboardingSummary();
  }

  function renderOnboardingImc() {
    const out = document.getElementById('ob-imc-card');
    const hCm = parseHeightCm(document.getElementById('ob-height').value);
    const wKg = fromDisplayWeight(document.getElementById('ob-weight').value);
    const info = calcImcInfo(wKg, hCm);
    if (!info) {
      out.innerHTML = '<p class="muted-text">Ingresa altura y peso para ver tu IMC al instante.</p>';
      return;
    }
    const markerPct = clamp(((info.imc - 14) / 22) * 100, 2, 98);
    out.innerHTML = `
      <div class="card-row-header" style="margin-bottom:2px;">
        <strong>IMC: ${fmtNum(info.imc, 1)}</strong>
        <span class="mini-pill" style="color:${info.color}">${escapeHtml(info.cat)}</span>
      </div>
      <div class="imc-bar-wrap">
        <div class="imc-bar">
          <div class="imc-seg-low"></div>
          <div class="imc-seg-ok"></div>
          <div class="imc-seg-over"></div>
          <div class="imc-seg-obese"></div>
        </div>
        <div class="imc-marker" style="left:${markerPct}%"></div>
      </div>
      <div class="imc-legend"><span>Bajo</span><span>Normal</span><span>Sobrepeso</span><span>Obesidad</span></div>
    `;
  }

  function renderOnboardingSummary() {
    const hCm = parseHeightCm(document.getElementById('ob-height').value);
    const wKg = fromDisplayWeight(document.getElementById('ob-weight').value);
    const age = parseDecimal(document.getElementById('ob-age').value);
    const sex = document.getElementById('ob-sex').value;
    const routine = ROUTINES[normalizeRoutineId(obTemp.routine)] || ROUTINES.ppl_ul;
    const plan = calcNutritionPlan({
      weightKg: wKg,
      heightCm: hCm,
      age,
      sex,
      activity: 'moderado',
      goalType: obTemp.goalType
    });
    const goal = plan ? plan.goal : state.nutritionGoal;
    const goalNames = {
      volumen: 'Ganar músculo',
      definicion: 'Definición',
      fuerza: 'Ganar fuerza',
      mantenimiento: 'Mantenimiento'
    };

    document.getElementById('ob-summary-card').innerHTML = `
      <div class="profile-avatar-row">
        <div class="profile-avatar-preview">${getAvatarMarkup(obTemp)}</div>
        <div>
          <strong style="font-size:1.1rem;">${escapeHtml(document.getElementById('ob-name').value.trim() || 'Atleta FITWIN')}</strong>
          <p class="muted-text">${escapeHtml(goalNames[obTemp.goalType] || 'Personalizado')} · ${escapeHtml(routine.name)}</p>
        </div>
      </div>
      <div class="kpi-quad">
        <div class="pr-box">
          <span class="pr-box-label">Calorías diarias</span>
          <strong class="pr-box-value">${goal.kcal} kcal</strong>
        </div>
        <div class="pr-box">
          <span class="pr-box-label">Proteína</span>
          <strong class="pr-box-value">${goal.protein} g</strong>
        </div>
        <div class="pr-box">
          <span class="pr-box-label">Carbohidratos</span>
          <strong class="pr-box-value">${goal.carbs} g</strong>
        </div>
        <div class="pr-box">
          <span class="pr-box-label">Grasas</span>
          <strong class="pr-box-value">${goal.fat} g</strong>
        </div>
      </div>
      <p class="muted-text">Rutina seleccionada: <strong>${escapeHtml(routine.name)}</strong> (${routine.sets} series × ${escapeHtml(routine.reps)} reps · RIR ${escapeHtml(routine.rir)} · descanso ${routine.rest}s).</p>
    `;
  }

  function finishOnboarding(skipped = false) {
    if (!skipped) {
      const name = document.getElementById('ob-name').value.trim();
      const age = parseDecimal(document.getElementById('ob-age').value);
      const sex = document.getElementById('ob-sex').value === 'm' ? 'm' : 'h';
      const hCm = parseHeightCm(document.getElementById('ob-height').value);
      const wKg = fromDisplayWeight(document.getElementById('ob-weight').value);

      state.profile = {
        ...state.profile,
        name,
        avatar: obTemp.avatar,
        customPhoto: obTemp.customPhoto || '',
        avatarType: obTemp.avatar === 'custom' && obTemp.customPhoto ? 'custom' : 'preset',
        avatarId: obTemp.avatar === 'custom' ? 'logo' : obTemp.avatar,
        avatarDataUrl: obTemp.customPhoto || '',
        age: Number.isFinite(age) && age > 0 ? Math.round(age) : state.profile.age,
        sex,
        heightCm: hCm || state.profile.heightCm,
        weightKg: wKg || state.profile.weightKg,
        goalType: obTemp.goalType,
        onboardingDone: true
      };

      const routine = ROUTINES[normalizeRoutineId(obTemp.routine)] || ROUTINES.ppl_ul;
      replaceTemplateWithRoutine(routine.id);
      restTimer.preset = routine.rest;
      restTimer.total = routine.rest;
      restTimer.remaining = routine.rest;

      const plan = calcNutritionPlan({
        weightKg: state.profile.weightKg,
        heightCm: state.profile.heightCm,
        age: state.profile.age,
        sex: state.profile.sex,
        activity: state.profile.activity,
        goalType: state.profile.goalType
      });
      if (plan) state.nutritionGoal = { ...plan.goal };
      showToast('Plan FITWIN guardado');
    } else {
      state.profile.onboardingDone = true;
    }

    saveState();
    document.getElementById('onboarding-overlay').hidden = true;
    switchTab('inicio');
  }

  // ==========================================================
  // PANEL DE PERFIL Y AJUSTES
  // ==========================================================
  function renderProfileImcBadge() {
    const badge = document.getElementById('prof-imc-badge');
    const hCm = parseHeightCm(document.getElementById('prof-height').value);
    const wKg = fromDisplayWeight(document.getElementById('prof-weight').value);
    const info = calcImcInfo(wKg, hCm);
    if (!info) {
      badge.innerHTML = '<span class="muted-text">IMC</span><span class="muted-text">Completa altura y peso</span>';
      return;
    }
    badge.innerHTML = `<span class="muted-text">IMC actual</span><strong style="color:${info.color}">${fmtNum(info.imc, 1)} · ${escapeHtml(info.cat)}</strong>`;
  }

  function openProfileModal() {
    renderAvatarPicker('profile-avatar-picker', getProfileActiveAvatar(state.profile), getProfileCustomPhoto(state.profile));
    document.getElementById('prof-name').value = state.profile.name || '';
    document.getElementById('prof-age').value = state.profile.age ? String(state.profile.age) : '';
    document.getElementById('prof-sex').value = state.profile.sex || 'h';
    document.getElementById('prof-height').value = state.profile.heightCm ? String(state.profile.heightCm) : '';
    document.getElementById('prof-weight').value = state.profile.weightKg ? formatWeight(state.profile.weightKg, false) : '';

    const prefRoutine = document.getElementById('pref-routine');
    prefRoutine.innerHTML = Object.values(ROUTINES).map((r) => (
      `<option value="${escapeHtml(r.id)}">${escapeHtml(r.name)}</option>`
    )).join('');
    prefRoutine.value = normalizeRoutineId(state.settings.activeRoutine);

    const prefWeeklyGoal = document.getElementById('pref-weekly-goal');
    if (prefWeeklyGoal) {
      const autoOpt = prefWeeklyGoal.querySelector('option[value=""]');
      if (autoOpt) autoOpt.textContent = `Automática según rutina (${getDefaultWeeklyGoal()} días/sem)`;
      prefWeeklyGoal.value = state.settings.weeklyGoal ? String(state.settings.weeklyGoal) : '';
    }

    document.getElementById('pref-rest').value = String(state.settings.restPreset || 90);
    document.getElementById('pref-auto-rest').checked = Boolean(state.settings.autoRestTimer);
    syncCustomSelect('prof-sex');
    syncCustomSelect('pref-routine');
    syncCustomSelect('pref-weekly-goal');
    syncCustomSelect('pref-rest');

    const totalMeals = Object.values(state.mealsByDate).reduce((acc, arr) => acc + arr.length, 0);
    document.getElementById('settings-stats').innerHTML = `
      <div class="stat-chip"><span>Grupos</span><strong>${state.groups.length}</strong></div>
      <div class="stat-chip"><span>Ejercicios</span><strong>${state.exercises.length}</strong></div>
      <div class="stat-chip"><span>Sesiones</span><strong>${state.sessions.length}</strong></div>
      <div class="stat-chip"><span>Comidas</span><strong>${totalMeals}</strong></div>
    `;

    syncUnitButtonsUI();
    applyTheme(state.theme);
    renderProfileImcBadge();
    openDialog('modal-profile');
  }

  // ==========================================================
  // ESTADO REAL DEL ENTRENO (Sin iniciar / En progreso / Completado)
  // ==========================================================
  function getPlannedWorkoutTargetForDate(iso) {
    const r = ROUTINES[normalizeRoutineId(state.settings.activeRoutine)] || ROUTINES.ppl_ul;
    const d = parseISODate(iso);
    const monIdx = (d.getDay() + 6) % 7; // 0 = Lun ... 6 = Dom

    // 1) Si hoy coincide con un día planificado de la rutina activa
    if (r.days && r.days.length > 0) {
      const plannedDay = r.days.find((day) => Array.isArray(day.weekIndices) && day.weekIndices.includes(monIdx));
      if (plannedDay && Array.isArray(plannedDay.items) && plannedDay.items.length > 0) {
        const plannedSets = plannedDay.items.reduce((acc, it) => acc + (Number(it.sets) || r.sets || 2), 0);
        return { plannedSets, plannedExercises: plannedDay.items.length, dayTitle: plannedDay.title };
      }
    }

    // 2) Día libre o rutina personalizada: usar el grupo activo actual
    const activeGrp = getGroupById(state.draft.activeGroupId) || state.groups[0];
    if (activeGrp) {
      const exs = state.exercises.filter((e) => e.groupId === activeGrp.id);
      if (exs.length > 0) {
        const plannedSets = exs.reduce((acc, e) => acc + (Number(e.targetSets) || 3), 0);
        return { plannedSets, plannedExercises: exs.length, dayTitle: activeGrp.name };
      }
    }

    return { plannedSets: 12, plannedExercises: 4, dayTitle: '' };
  }

  function getWorkoutProgressForDate(iso) {
    const todayISO = toLocalISODate();
    const daySessions = state.sessions.filter((s) => s.date === iso);
    let savedSets = 0;
    const completedExIds = new Set();

    for (const s of daySessions) {
      for (const en of s.entries) {
        const cnt = Array.isArray(en.sets) ? en.sets.length : 0;
        savedSets += cnt;
        if (cnt > 0) completedExIds.add(en.exerciseId || en.exerciseName);
      }
    }

    let draftDoneSets = 0;
    if (iso === todayISO && state.draft.date === iso) {
      for (const [exId, list] of Object.entries(state.draft.setsByExercise)) {
        if (!Array.isArray(list)) continue;
        const cnt = list.filter((x) => x.done).length;
        draftDoneSets += cnt;
        if (cnt > 0) completedExIds.add(exId);
      }
    }

    const totalSets = savedSets + draftDoneSets;
    const completedExercises = completedExIds.size;
    const { plannedSets, plannedExercises } = getPlannedWorkoutTargetForDate(iso);

    const explicitCompleted = Boolean(state.completedWorkoutDates && state.completedWorkoutDates[iso])
      || daySessions.some((s) => s.completed === true);
    // Compatibilidad hacia atrás: sesiones históricas guardadas en días pasados sin completed === false cuentan como completadas
    const isLegacyPastCompleted = iso < todayISO && daySessions.some((s) => s.completed !== false);
    const setsThreshold = Math.max(1, Math.ceil(plannedSets * 0.8));
    const exThreshold = Math.max(1, Math.ceil(plannedExercises * 0.8));
    const reachedThreshold = (totalSets >= setsThreshold) || (completedExercises >= exThreshold && totalSets > 0);

    if (explicitCompleted || isLegacyPastCompleted || reachedThreshold) {
      return {
        status: 'completed',
        label: 'Entreno completado',
        pillClass: 'is-done',
        totalSets,
        savedSets,
        plannedSets,
        completedExercises,
        plannedExercises,
        ratio: 1
      };
    }

    if (totalSets === 0) {
      return {
        status: 'idle',
        label: 'Sin iniciar',
        pillClass: '',
        totalSets: 0,
        savedSets: 0,
        plannedSets,
        completedExercises: 0,
        plannedExercises,
        ratio: 0
      };
    }

    return {
      status: 'in_progress',
      label: `En progreso · ${totalSets} / ${plannedSets} series`,
      pillClass: 'is-progress',
      totalSets,
      savedSets,
      plannedSets,
      completedExercises,
      plannedExercises,
      ratio: clamp(totalSets / Math.max(1, plannedSets), 0.08, 0.79)
    };
  }

  function isWorkoutCompletedOnDate(iso) {
    return getWorkoutProgressForDate(iso).status === 'completed';
  }

  // ==========================================================
  // PESTAÑA 1: INICIO (DASHBOARD DIARIO + RACHA SEMANAL)
  // ==========================================================
  function getDayOfYear(date = new Date()) {
    const start = new Date(date.getFullYear(), 0, 0);
    const current = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    return Math.floor((current - start) / 86400000);
  }

  function getGreetingPrefix(date = new Date()) {
    const hr = date.getHours();
    if (hr >= 5 && hr < 12) return 'Buenos días';
    if (hr >= 12 && hr < 19) return 'Buenas tardes';
    return 'Buenas noches';
  }

  function formatWeekdayDayMonth(iso) {
    const d = parseISODate(iso);
    const wd = WEEKDAYS_ES[d.getDay()];
    return `${wd.charAt(0).toUpperCase()}${wd.slice(1)} ${d.getDate()} ${MONTHS_SHORT_ES[d.getMonth()]}`;
  }

  function getDefaultWeeklyGoal() {
    const r = ROUTINES[normalizeRoutineId(state.settings.activeRoutine)] || ROUTINES.ppl_ul;
    return r.daysPerWeek > 0 ? r.daysPerWeek : 3;
  }

  function getWeeklyWorkoutGoal() {
    const g = Number(state.settings?.weeklyGoal);
    return Number.isInteger(g) && g >= 1 && g <= 7 ? g : getDefaultWeeklyGoal();
  }

  function countCompletedWorkoutsInWeek(mondayDate) {
    let count = 0;
    for (let i = 0; i < 7; i++) {
      const cur = new Date(mondayDate.getFullYear(), mondayDate.getMonth(), mondayDate.getDate() + i);
      if (isWorkoutCompletedOnDate(toLocalISODate(cur))) count += 1;
    }
    return count;
  }

  // Opción A: Racha semanal por meta de entrenamientos (lunes a domingo)
  function computeWeeklyStreak() {
    const goal = getWeeklyWorkoutGoal();
    const todayISO = toLocalISODate();
    const curWeekDates = getMondayWeekDates(todayISO);
    const curMon = parseISODate(curWeekDates[0]);

    const currentWeekDone = countCompletedWorkoutsInWeek(curMon);
    const currentWeekMet = currentWeekDone >= goal;

    let oldestISO = null;
    for (const s of state.sessions) {
      if (!oldestISO || s.date < oldestISO) oldestISO = s.date;
    }
    for (const d of Object.keys(state.completedWorkoutDates || {})) {
      if (!oldestISO || d < oldestISO) oldestISO = d;
    }

    let pastConsecutive = 0;
    if (oldestISO) {
      const oldestMon = parseISODate(getMondayWeekDates(oldestISO)[0]);
      const cursor = new Date(curMon.getFullYear(), curMon.getMonth(), curMon.getDate() - 7);
      let safety = 0;
      while (cursor >= oldestMon && safety < 520) {
        if (countCompletedWorkoutsInWeek(cursor) >= goal) {
          pastConsecutive += 1;
          cursor.setDate(cursor.getDate() - 7);
          safety += 1;
        } else {
          break;
        }
      }
    }

    return {
      weeks: pastConsecutive + (currentWeekMet ? 1 : 0),
      currentWeekDone,
      goal,
      currentWeekMet
    };
  }

  function syncDraftDateToTodayIfClean() {
    const todayISO = toLocalISODate();
    if (!state.draft?.date || state.draft.date >= todayISO) return false;
    let hasPendingData = false;
    for (const sets of Object.values(state.draft.setsByExercise || {})) {
      if (!Array.isArray(sets)) continue;
      for (const s of sets) {
        if (!s) continue;
        if (s.done) { hasPendingData = true; break; }
        if (s.note && String(s.note).trim() !== '') { hasPendingData = true; break; }
        if (s.weightKg !== null && s.weightKg !== undefined) { hasPendingData = true; break; }
        if (s.reps !== null && s.reps !== undefined) { hasPendingData = true; break; }
        if (s.rir !== null && s.rir !== undefined) { hasPendingData = true; break; }
        if (s.weightLeftKg !== null && s.weightLeftKg !== undefined) { hasPendingData = true; break; }
        if (s.repsLeft !== null && s.repsLeft !== undefined) { hasPendingData = true; break; }
        if (s.weightRightKg !== null && s.weightRightKg !== undefined) { hasPendingData = true; break; }
        if (s.repsRight !== null && s.repsRight !== undefined) { hasPendingData = true; break; }
      }
      if (hasPendingData) break;
    }
    if (!hasPendingData) {
      state.draft.date = todayISO;
      saveState();
      return true;
    }
    return false;
  }

  function refreshTimeSensitiveUI() {
    const draftUpdated = syncDraftDateToTodayIfClean();
    const now = new Date();
    const todayISO = toLocalISODate(now);
    const greetPrefix = getGreetingPrefix(now);
    const name = state.profile.name ? `, ${state.profile.name}` : '';
    const greetEl = document.getElementById('home-greeting');
    const dateEl = document.getElementById('home-date-label');
    const quoteEl = document.getElementById('home-quote');
    if (greetEl) greetEl.textContent = `${greetPrefix}${name}`;
    if (dateEl) dateEl.textContent = formatDateLong(todayISO);
    if (quoteEl) quoteEl.textContent = DAILY_QUOTES[sessionQuoteIndex] || DAILY_QUOTES[0];
    // No re-renderizar vistas mientras el usuario escribe en un campo activo
    const ae = document.activeElement;
    if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable)) return;
    if (activeTab === 'inicio') renderHomeView();
    else if (activeTab === 'entrenar') {
      if (draftUpdated) renderTrainView();
      else updateTrainSummaryBars();
    }
  }

  function renderHomeView() {
    const now = new Date();
    const todayISO = toLocalISODate(now);
    const greetPrefix = getGreetingPrefix(now);
    const name = state.profile.name ? `, ${state.profile.name}` : '';
    document.getElementById('home-greeting').textContent = `${greetPrefix}${name}`;
    document.getElementById('home-date-label').textContent = formatDateLong(todayISO);
    document.getElementById('home-quote').textContent = DAILY_QUOTES[sessionQuoteIndex] || DAILY_QUOTES[0];

    const trainProg = getWorkoutProgressForDate(todayISO);
    const kcalToday = computeDayNutritionTotals(todayISO).kcal;
    const goalKcal = state.nutritionGoal.kcal || 2400;
    const waterMl = Math.max(0, Number(state.waterByDate?.[todayISO]) || 0);
    const waterGoalMl = state.settings.waterGoalMl || 2500;
    const todayPlan = getTodayRoutineSessionInfo(now);
    const isRestDay = Boolean(todayPlan && todayPlan.isRest);
    const hasCardioToday = (state.cardioSessions || []).some((c) => c.date === todayISO);
    const weekDates = getMondayWeekDates(todayISO);
    const weeklyStreak = computeWeeklyStreak();

    document.getElementById('home-kpi-sets').textContent = String(trainProg.totalSets);
    document.getElementById('home-kpi-kcal').textContent = fmtNum(kcalToday, 0);
    const kcalSubEl = document.getElementById('home-kpi-kcal-sub');
    if (kcalSubEl) kcalSubEl.textContent = `${fmtNum(kcalToday, 0)} / ${goalKcal} kcal`;
    document.getElementById('home-kpi-streak').textContent = String(weeklyStreak.weeks);
    const streakSubEl = document.getElementById('home-kpi-streak-sub');
    if (streakSubEl) streakSubEl.textContent = `${weeklyStreak.currentWeekDone} de ${weeklyStreak.goal} esta semana`;
    document.getElementById('home-kpi-week').textContent = String(weeklyStreak.currentWeekDone);

    // Anillo circular de progreso diario adaptado a día de entreno vs día de descanso
    const foodRatio = clamp(kcalToday / goalKcal, 0, 1);
    const waterRatio = clamp(waterMl / waterGoalMl, 0, 1);
    const totalPct = isRestDay
      ? Math.round(clamp(foodRatio * 70 + waterRatio * 30, 0, 100))
      : Math.round(clamp(trainProg.ratio * 50 + foodRatio * 35 + waterRatio * 15, 0, 100));

    const circ = 2 * Math.PI * 50; // 314.16
    const ring = document.getElementById('home-ring-fill');
    ring.style.strokeDashoffset = String(circ * (1 - totalPct / 100));
    document.getElementById('home-ring-pct').textContent = `${totalPct}%`;

    let ringMsg = '';
    if (isRestDay) {
      ringMsg = 'Día de descanso · Enfócate en tu nutrición e hidratación';
    } else {
      ringMsg = 'Empieza registrando una serie, tu primera comida o un vaso de agua.';
      if (trainProg.status === 'completed' && totalPct >= 90) {
        ringMsg = 'Día completo. Entreno, calorías e hidratación en buen camino.';
      } else if (trainProg.status === 'in_progress') {
        ringMsg = `Entreno en progreso (${trainProg.totalSets} / ${trainProg.plannedSets} series). Sigue hasta completar o pulsa Finalizar entreno.`;
      } else if (trainProg.status === 'completed') {
        ringMsg = 'Entreno completado hoy. Completa tus calorías y tu agua.';
      } else if (kcalToday > 0 || waterMl > 0) {
        ringMsg = 'Ya avanzaste con tu nutrición o agua. Tu entreno sigue sin iniciar.';
      }
    }
    document.getElementById('home-ring-msg').textContent = ringMsg;

    const pillTrain = document.getElementById('home-pill-train');
    const pillFood = document.getElementById('home-pill-food');
    const pillWater = document.getElementById('home-pill-water');
    const pillExtra = document.getElementById('home-pill-extra');

    if (pillTrain) {
      pillTrain.hidden = isRestDay;
      pillTrain.textContent = trainProg.label;
      pillTrain.classList.remove('is-progress', 'is-done');
      if (!isRestDay && trainProg.pillClass) pillTrain.classList.add(trainProg.pillClass);
    }
    if (pillFood) {
      pillFood.textContent = `Calorías: ${fmtNum(kcalToday, 0)} / ${goalKcal} kcal`;
      pillFood.classList.toggle('is-done', foodRatio >= 0.9);
    }
    if (pillWater) {
      pillWater.textContent = `Agua: ${formatLiters(waterMl)} / ${formatLiters(waterGoalMl)} L`;
      pillWater.classList.toggle('is-done', waterRatio >= 1);
    }
    if (pillExtra) {
      if (isRestDay && (trainProg.totalSets > 0 || trainProg.status === 'completed')) {
        pillExtra.hidden = false;
        pillExtra.textContent = 'Entreno extra';
      } else if (isRestDay && hasCardioToday) {
        pillExtra.hidden = false;
        pillExtra.textContent = 'Descanso activo';
      } else {
        pillExtra.hidden = true;
        pillExtra.textContent = '';
      }
    }

    // Actividad de la semana (7 barras Lun–Dom)
    const scores = weekDates.map((iso) => {
      const sesSets = state.sessions
        .filter((s) => s.date === iso)
        .reduce((a, s) => a + s.entries.reduce((ea, e) => ea + e.sets.length, 0), 0);
      const mealsCount = getMealsForDate(iso).length;
      return { iso, total: sesSets + mealsCount * 2, sesSets, mealsCount };
    });
    const maxScore = Math.max(4, ...scores.map((x) => x.total));
    const weekTotalEntries = scores.reduce((a, x) => a + x.sesSets + x.mealsCount, 0);
    document.getElementById('home-week-total').textContent = `${weekTotalEntries} registros`;

    document.getElementById('home-week-bars').innerHTML = scores.map((s, i) => {
      const pct = s.total > 0 ? Math.max(14, Math.round((s.total / maxScore) * 100)) : 4;
      const cls = ['week-bar-col'];
      if (s.total > 0) cls.push('has-data');
      if (s.iso === todayISO) cls.push('is-today');
      return `
        <div class="${cls.join(' ')}" title="${escapeHtml(formatDateShort(s.iso))}: ${s.sesSets} series, ${s.mealsCount} comidas">
          <div class="week-bar-track">
            <div class="week-bar-fill" style="height:${pct}%"></div>
          </div>
          <span class="week-bar-label">${WEEKDAYS_MON_SHORT[i]}</span>
        </div>
      `;
    }).join('');

    renderHomeWidgets(todayISO, now);
  }

  // -------------------- Widgets renovados de Inicio (v3.8.0) --------------------
  function formatLiters(ml) {
    const l = Math.max(0, Number(ml) || 0) / 1000;
    return Number.isInteger(l) ? l.toFixed(1) : String(Number(l.toFixed(2)));
  }

  function getTodayRoutineSessionInfo(now = new Date()) {
    const monIdx = (now.getDay() + 6) % 7;
    const rawWd = WEEKDAYS_ES[now.getDay()] || 'hoy';
    const dayName = rawWd.charAt(0).toUpperCase() + rawWd.slice(1);
    const routine = ROUTINES[normalizeRoutineId(state.settings.activeRoutine)] || ROUTINES.ppl_ul;

    if (routine.id === 'personalizado') {
      return {
        isRest: false,
        isCustom: true,
        badge: 'Personalizada',
        title: `${dayName} · Rutina personalizada · ${state.exercises.length} ${state.exercises.length === 1 ? 'ejercicio' : 'ejercicios'}`,
        subtitle: '',
        muscles: state.groups.slice(0, 4).map((g) => g.name),
        matchedGroupIds: state.groups.map((g) => g.id),
        firstGroupId: state.groups[0]?.id || '',
        firstMuscleKey: state.groups[0]?.muscle || null
      };
    }

    const weekSlot = routine.week[monIdx];
    if (!weekSlot || weekSlot.isRest) {
      return {
        isRest: true,
        isCustom: false,
        badge: 'Descanso',
        title: 'Día de descanso activo',
        subtitle: `${dayName} · ${routine.shortName} · Recuperación y movilidad`,
        muscles: [],
        matchedGroupIds: [],
        firstGroupId: '',
        firstMuscleKey: null
      };
    }

    const dayPlan = (routine.days || []).find((dp) => Array.isArray(dp.weekIndices) && dp.weekIndices.includes(monIdx))
      || (routine.days || []).find((dp) => normalizeText(dp.title) === normalizeText(weekSlot.label))
      || null;

    if (!dayPlan) {
      return {
        isRest: false,
        isCustom: false,
        badge: routine.shortName,
        title: `${dayName} · ${weekSlot.label}`,
        subtitle: '',
        muscles: [],
        matchedGroupIds: [],
        firstGroupId: '',
        firstMuscleKey: null
      };
    }

    // Sincronizar músculos y conteo de ejercicios con los que realmente existen en state.groups y state.exercises
    const existingByMuscle = new Map();
    for (const grp of state.groups) {
      const key = resolveCanonicalMuscleKey(grp.muscle, grp.name);
      if (!existingByMuscle.has(key)) existingByMuscle.set(key, []);
      existingByMuscle.get(key).push(grp);
    }

    const plannedMuscleKeys = [...new Set(dayPlan.items.map((it) => resolveCanonicalMuscleKey(it.muscle)))];
    const matchedGroups = [];
    const seenIds = new Set();
    for (const mk of plannedMuscleKeys) {
      const grps = existingByMuscle.get(mk) || [];
      for (const g of grps) {
        if (!seenIds.has(g.id)) {
          seenIds.add(g.id);
          matchedGroups.push(g);
        }
      }
    }

    const matchedGroupIds = matchedGroups.map((g) => g.id);
    const dayTitleNorm = normalizeText(dayPlan.title);
    const realExCount = state.exercises.filter((ex) => {
      if (!seenIds.has(ex.groupId)) return false;
      if (!ex.dayLabel) return true;
      return ex.dayLabel.split(' · ').some((lbl) => normalizeText(lbl) === dayTitleNorm);
    }).length;

    return {
      isRest: false,
      isCustom: false,
      badge: routine.shortName,
      title: `${dayName} · ${dayPlan.title} · ${realExCount} ${realExCount === 1 ? 'ejercicio' : 'ejercicios'}`,
      subtitle: matchedGroups.length === 0 ? 'Los grupos de esta sesión fueron eliminados de tu plantilla.' : '',
      muscles: matchedGroups.map((g) => g.name),
      matchedGroupIds,
      firstGroupId: matchedGroupIds[0] || '',
      firstMuscleKey: matchedGroups[0]?.muscle || null
    };
  }

  function renderHomeWaterCard(todayISO = toLocalISODate()) {
    const ml = Math.max(0, Number(state.waterByDate?.[todayISO]) || 0);
    const goalMl = state.settings.waterGoalMl || 2500;
    const pct = clamp((ml / goalMl) * 100, 0, 100);
    const valEl = document.getElementById('home-water-val');
    const barEl = document.getElementById('home-water-bar');
    const minusBtn = document.getElementById('btn-water-minus');
    if (valEl) valEl.textContent = `${formatLiters(ml)} / ${formatLiters(goalMl)} L`;
    if (barEl) {
      barEl.style.width = `${pct}%`;
      barEl.classList.toggle('is-complete', ml >= goalMl);
    }
    if (minusBtn) minusBtn.disabled = ml <= 0;
  }

  function getMostRecentPR() {
    const sorted = [...state.sessions].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return (a.createdAt || 0) - (b.createdAt || 0);
    });
    const bestByEx = new Map();
    let latestPr = null;

    for (const ses of sorted) {
      for (const en of ses.entries) {
        const key = en.exerciseId || normalizeText(en.exerciseName);
        let best = bestByEx.get(key) || { weight: 0, reps: 0 };
        for (const st of en.sets) {
          const peak = computeSavedSetPeak(st);
          const w = peak.weight;
          const r = peak.reps;
          if (w <= 0 || r <= 0) continue;
          if (w > best.weight || (w === best.weight && r > best.reps)) {
            best = { weight: w, reps: r };
            bestByEx.set(key, best);
            latestPr = {
              exerciseId: en.exerciseId || '',
              exerciseName: en.exerciseName || 'Ejercicio',
              weight: w,
              reps: r,
              date: ses.date
            };
          }
        }
      }
    }
    return latestPr;
  }

  function renderHomeWidgets(todayISO, now) {
    // 1. Tu sesión de hoy
    const info = getTodayRoutineSessionInfo(now);
    const badgeEl = document.getElementById('home-session-badge');
    const titleEl = document.getElementById('home-session-title');
    const subEl = document.getElementById('home-session-sub');
    const musclesEl = document.getElementById('home-session-muscles');
    const startBtn = document.getElementById('btn-home-start-session');

    if (badgeEl) badgeEl.textContent = info.badge;
    if (titleEl) titleEl.textContent = info.title;
    if (subEl) {
      subEl.textContent = info.subtitle || '';
      subEl.hidden = !info.subtitle;
    }
    if (musclesEl) {
      musclesEl.innerHTML = info.muscles.map((m) => `<span class="tag">${escapeHtml(m)}</span>`).join('');
    }
    const sessionCardEl = document.getElementById('home-session-card');
    const restActionsEl = document.getElementById('home-rest-actions');
    if (sessionCardEl) sessionCardEl.classList.toggle('is-rest-day', info.isRest);
    if (startBtn) {
      startBtn.hidden = info.isRest;
      const span = startBtn.querySelector('span');
      if (span) span.textContent = 'Empezar sesión';
    }
    if (restActionsEl) restActionsEl.hidden = !info.isRest;
    lastHomeSessionGroupId = info.firstGroupId || '';

    // 2. Hidratación
    renderHomeWaterCard(todayISO);

    // 3. Último récord personal (PR)
    const prBodyEl = document.getElementById('home-last-pr-body');
    const pr = getMostRecentPR();
    lastHomePrExerciseId = pr ? pr.exerciseId : '';
    if (prBodyEl) {
      if (!pr) {
        prBodyEl.innerHTML = '<span class="muted-text" style="font-size:0.82rem;">Completa tu primera sesión con peso para ver tu último PR.</span>';
      } else {
        prBodyEl.innerHTML = `
          <div class="home-pr-left">
            <strong class="home-pr-ex-name">${escapeHtml(pr.exerciseName)}</strong>
            <span class="home-pr-date">${escapeHtml(formatDateShort(pr.date))}</span>
          </div>
          <span class="home-pr-score">${escapeHtml(formatWeight(pr.weight))} × ${fmtNum(pr.reps, 0)}</span>
        `;
      }
    }
  }

  // ==========================================================
  // CRONÓMETRO DE DESCANSO (compacto sticky con -15s / +15s)
  // ==========================================================
  function formatMMSS(seconds) {
    const s = Math.max(0, Math.ceil(seconds));
    const min = String(Math.floor(s / 60)).padStart(2, '0');
    const sec = String(s % 60).padStart(2, '0');
    return `${min}:${sec}`;
  }

  function playBeep() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      [0, 0.22].forEach((delay, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = i === 0 ? 784 : 988;
        gain.gain.setValueAtTime(0.001, ctx.currentTime + delay);
        gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + delay + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + delay);
        osc.stop(ctx.currentTime + delay + 0.2);
      });
    } catch (_err) { /* ignorar */ }
  }

  function updateTimerUI() {
    const card = document.getElementById('rest-card');
    const timeEl = document.getElementById('rest-time');
    const barEl = document.getElementById('rest-bar');
    const toggleBtn = document.getElementById('btn-timer-toggle');
    const autoCheck = document.getElementById('auto-rest');

    if (timeEl) timeEl.textContent = formatMMSS(restTimer.remaining);
    if (card) card.classList.toggle('is-running', restTimer.running);
    if (toggleBtn) toggleBtn.textContent = restTimer.running ? 'Pausar' : 'Iniciar';
    if (autoCheck) autoCheck.checked = Boolean(state.settings.autoRestTimer);
    if (barEl) {
      const ratio = restTimer.total > 0 ? clamp(restTimer.remaining / restTimer.total, 0, 1) : 0;
      barEl.style.width = `${ratio * 100}%`;
    }
    document.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.preset) === restTimer.preset);
    });
  }

  function stopTimerInterval() {
    if (restTimer.intervalId) {
      clearInterval(restTimer.intervalId);
      restTimer.intervalId = null;
    }
  }

  function pauseRestTimer() {
    if (restTimer.running && restTimer.endAt) {
      restTimer.remaining = Math.max(0, (restTimer.endAt - Date.now()) / 1000);
    }
    restTimer.running = false;
    restTimer.endAt = null;
    stopTimerInterval();
    updateTimerUI();
  }

  function startRestTimer(forceSeconds = null) {
    const card = document.getElementById('rest-card');
    if (card) card.classList.remove('is-finished');

    if (forceSeconds !== null) {
      restTimer.preset = forceSeconds;
      restTimer.total = forceSeconds;
      restTimer.remaining = forceSeconds;
    } else if (restTimer.remaining <= 0) {
      restTimer.remaining = restTimer.preset;
      restTimer.total = restTimer.preset;
    }

    restTimer.running = true;
    restTimer.endAt = Date.now() + restTimer.remaining * 1000;
    stopTimerInterval();

    restTimer.intervalId = setInterval(() => {
      const left = (restTimer.endAt - Date.now()) / 1000;
      if (left <= 0) {
        restTimer.remaining = 0;
        restTimer.running = false;
        restTimer.endAt = null;
        stopTimerInterval();
        updateTimerUI();
        onRestTimerComplete();
      } else {
        restTimer.remaining = left;
        updateTimerUI();
      }
    }, 200);

    updateTimerUI();
  }

  function onRestTimerComplete() {
    const card = document.getElementById('rest-card');
    if (card) {
      card.classList.remove('is-finished');
      void card.offsetWidth;
      card.classList.add('is-finished');
    }
    if (navigator.vibrate) {
      try { navigator.vibrate([120, 80, 120]); } catch (_err) { /* ignorar */ }
    }
    playBeep();
    showToast('Descanso terminado');
  }

  function setTimerPreset(seconds) {
    pauseRestTimer();
    document.getElementById('rest-card')?.classList.remove('is-finished');
    restTimer.preset = seconds;
    restTimer.total = seconds;
    restTimer.remaining = seconds;
    state.settings.restPreset = seconds;
    saveState();
    updateTimerUI();
  }

  function adjustTimerSeconds(delta) {
    document.getElementById('rest-card')?.classList.remove('is-finished');
    const next = Math.max(5, restTimer.remaining + delta);
    restTimer.remaining = next;
    restTimer.total = Math.max(restTimer.total, next);
    if (restTimer.running && restTimer.endAt) {
      restTimer.endAt = Date.now() + next * 1000;
    }
    updateTimerUI();
  }

  // ==========================================================
  // PESTAÑA 2: ENTRENO
  // ==========================================================
  function getGroupById(id) {
    return state.groups.find((g) => g.id === id) || null;
  }

  function ensureDraftSets(exercise) {
    if (!Array.isArray(state.draft.setsByExercise[exercise.id])) {
      state.draft.setsByExercise[exercise.id] = Array.from({ length: exercise.targetSets }, () => ({
        weightKg: null,
        reps: null,
        rir: null,
        note: '',
        done: false
      }));
    }
    return state.draft.setsByExercise[exercise.id];
  }

  function getLastLoggedSetsForExercise(exerciseId) {
    const sorted = [...state.sessions].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
    for (const session of sorted) {
      const entry = session.entries.find((en) => en.exerciseId === exerciseId && en.sets.length > 0);
      if (entry) return entry.sets;
    }
    return null;
  }

  // -------------------- Helpers de series bilaterales / unilaterales --------------------
  function computeDraftSetVolumeKg(s, isUnilateral) {
    if (!s || !s.done) return 0;
    if (isUnilateral) {
      const wL = Number(s.weightLeftKg) || 0;
      const rL = Number(s.repsLeft) || 0;
      const wR = Number(s.weightRightKg) || 0;
      const rR = Number(s.repsRight) || 0;
      return (wL > 0 && rL > 0 ? wL * rL : 0) + (wR > 0 && rR > 0 ? wR * rR : 0);
    }
    const w = Number(s.weightKg);
    const r = Number(s.reps);
    return Number.isFinite(w) && Number.isFinite(r) && w > 0 && r > 0 ? w * r : 0;
  }

  function computeSavedSetVolumeKg(st) {
    if (!st) return 0;
    if (st.unilateral) {
      const wL = Number(st.weightLeft) || 0;
      const rL = Number(st.repsLeft) || 0;
      const wR = Number(st.weightRight) || 0;
      const rR = Number(st.repsRight) || 0;
      return wL * rL + wR * rR;
    }
    return (Number(st.weight) || 0) * (Number(st.reps) || 0);
  }

  function computeSavedSetPeak(st) {
    if (!st) return { weight: 0, reps: 0 };
    if (st.unilateral) {
      const wL = Number(st.weightLeft) || 0;
      const rL = Number(st.repsLeft) || 0;
      const wR = Number(st.weightRight) || 0;
      const rR = Number(st.repsRight) || 0;
      if (wR > wL) return { weight: wR, reps: rR };
      if (wL > wR) return { weight: wL, reps: rL };
      return { weight: wL, reps: Math.max(rL, rR) };
    }
    return { weight: Number(st.weight) || 0, reps: Number(st.reps) || 0 };
  }

  function formatUnilateralBreakdown(st) {
    if (!st || !st.unilateral) return '';
    const wL = Number(st.weightLeft) || 0;
    const rL = Number(st.repsLeft) || 0;
    const wR = Number(st.weightRight) || 0;
    const rR = Number(st.repsRight) || 0;
    return `Izq ${formatWeight(wL)}×${fmtNum(rL, 0)} · Der ${formatWeight(wR)}×${fmtNum(rR, 0)}`;
  }

  function computeUnilateralBalance(st) {
    if (!st || !st.unilateral) return null;
    const u = unitLabel();
    const factor = u === 'lb' ? LB_PER_KG : 1;
    const wLDisp = (Number(st.weightLeft) || 0) * factor;
    const wRDisp = (Number(st.weightRight) || 0) * factor;
    const rL = Math.round(Number(st.repsLeft) || 0);
    const rR = Math.round(Number(st.repsRight) || 0);
    const wDiff = wLDisp - wRDisp;
    if (Math.abs(wDiff) >= 0.05) {
      const side = wDiff > 0 ? 'Izq' : 'Der';
      return { text: `${side} +${fmtNum(Math.abs(wDiff), 1)} ${u}`, cls: 'is-asym' };
    }
    const rDiff = rL - rR;
    if (rDiff !== 0) {
      const side = rDiff > 0 ? 'Izq' : 'Der';
      const absR = Math.abs(rDiff);
      return { text: `${side} +${absR} ${absR === 1 ? 'rep' : 'reps'}`, cls: 'is-asym' };
    }
    return { text: 'Equilibrado', cls: 'is-balanced' };
  }

  function formatSavedSetText(st) {
    if (!st) return '';
    if (st.unilateral) return formatUnilateralBreakdown(st);
    return `${formatWeight(st.weight)}×${fmtNum(st.reps, 0)}`;
  }

  function computeDraftStats() {
    let completedSets = 0;
    let totalVolKg = 0;
    for (const [exId, sets] of Object.entries(state.draft.setsByExercise)) {
      if (!Array.isArray(sets)) continue;
      const ex = state.exercises.find((e) => e.id === exId);
      const isUni = Boolean(ex && ex.unilateral);
      for (const s of sets) {
        if (!s.done) continue;
        completedSets += 1;
        totalVolKg += computeDraftSetVolumeKg(s, isUni);
      }
    }
    return { completedSets, totalVolKg };
  }

  function computeExerciseDraftStats(exerciseId) {
    const sets = state.draft.setsByExercise[exerciseId] || [];
    const ex = state.exercises.find((e) => e.id === exerciseId);
    const isUni = Boolean(ex && ex.unilateral);
    let doneCount = 0;
    let volKg = 0;
    for (const s of sets) {
      if (!s.done) continue;
      doneCount += 1;
      volKg += computeDraftSetVolumeKg(s, isUni);
    }
    return { doneCount, volKg };
  }

  function updateTrainSummaryBars() {
    const { completedSets, totalVolKg } = computeDraftStats();
    const todayISO = toLocalISODate();
    const dateStr = state.draft.date || todayISO;
    const isToday = dateStr === todayISO;
    const dayPretty = formatWeekdayDayMonth(dateStr);

    const dayLabelEl = document.getElementById('train-day-label');
    if (dayLabelEl) dayLabelEl.textContent = isToday ? `${dayPretty} · Hoy` : dayPretty;

    const alertEl = document.getElementById('train-date-alert');
    const alertTxt = document.getElementById('train-date-alert-text');
    if (alertEl) alertEl.hidden = isToday;
    if (alertTxt && !isToday) alertTxt.textContent = `Editando: ${dayPretty}`;

    const word = completedSets === 1 ? 'serie' : 'series';
    const prog = getWorkoutProgressForDate(dateStr);
    const stateTxt = prog.status === 'completed'
      ? ' · Completado'
      : (prog.status === 'in_progress' ? ` · ${prog.totalSets}/${prog.plannedSets} plan` : '');
    document.getElementById('train-summary-text').textContent = `${completedSets} ${word} en borrador · ${formatVolume(totalVolKg)}${stateTxt}`;
    document.getElementById('save-bar-sets').textContent = `${completedSets} ${word} marcadas`;
    document.getElementById('save-bar-vol').textContent = `${formatVolume(totalVolKg)} volumen`;

    const finishBtn = document.getElementById('btn-finish-workout');
    if (finishBtn) {
      const isDone = prog.status === 'completed';
      finishBtn.classList.toggle('is-completed', isDone);
      const labelSpan = finishBtn.querySelector('span');
      if (labelSpan) labelSpan.textContent = isDone ? 'Entreno finalizado' : 'Finalizar entreno';
    }
  }

  function renderRoutineSelector() {
    const sel = document.getElementById('routine-select');
    if (!sel) return;
    sel.innerHTML = Object.values(ROUTINES).map((r) => (
      `<option value="${escapeHtml(r.id)}">${escapeHtml(r.name)}</option>`
    )).join('');
    sel.value = normalizeRoutineId(state.settings.activeRoutine);
    syncCustomSelect(sel);
  }

  function openRoutineGuideModal() {
    const r = ROUTINES[normalizeRoutineId(state.settings.activeRoutine)] || ROUTINES.ppl_ul;
    document.getElementById('modal-routine-guide-title').textContent = `Guía: ${r.name}`;

    const weekHtml = r.week.map((d) => `
      <div class="rw-day ${d.isRest ? '' : 'is-work'}">
        <strong>${escapeHtml(d.day)}</strong>
        <span>${escapeHtml(d.label)}</span>
      </div>
    `).join('');

    const daysHtml = r.days.length
      ? r.days.map((day) => `
          <div class="routine-day-block">
            <h4>
              <span>${escapeHtml(day.title)}</span>
              <span class="routine-day-count">${day.items.length} ejercicios</span>
            </h4>
            ${day.items.map((it) => `
              <div class="routine-day-item">
                <span class="routine-item-info">
                  <span>${escapeHtml(it.name)}</span>
                  <span class="routine-item-type">${escapeHtml(MUSCLE_LABELS[it.muscle] || '')}${it.type ? ` · ${escapeHtml(it.type)}` : ''}</span>
                </span>
                <strong>${it.sets} × ${escapeHtml(it.reps)}</strong>
              </div>
            `).join('')}
          </div>
        `).join('')
      : '<p class="muted-text">En modo personalizado puedes crear tus propios grupos, series y repeticiones objetivo.</p>';

    const freqText = r.daysPerWeek > 0 ? `${r.daysPerWeek} días/sem · ${r.frequency}` : 'Flexible';

    document.getElementById('routine-guide-body').innerHTML = `
      <p class="modal-text">${escapeHtml(r.summary)}</p>
      <div class="guide-meta-list">
        <div class="guide-meta-item"><span>Frecuencia</span><strong>${escapeHtml(freqText)}</strong></div>
        <div class="guide-meta-item"><span>Series efectivas</span><strong>${escapeHtml(r.setsDetail || `${r.sets} series`)}</strong></div>
        <div class="guide-meta-item"><span>Repeticiones</span><strong>${escapeHtml(r.repsDetail || r.reps)}</strong></div>
        <div class="guide-meta-item"><span>RIR / Descanso</span><strong>RIR ${escapeHtml(r.rir)} · ${escapeHtml(r.restDetail || `${r.rest} s`)}</strong></div>
      </div>
      ${r.highlightNote ? `<div class="guide-highlight-note">${escapeHtml(r.highlightNote)}</div>` : ''}
      <div>
        <h3 class="settings-section-title" style="margin-bottom:7px;">Calendario semanal ilustrativo</h3>
        <div class="routine-week-grid">${weekHtml}</div>
      </div>
      <div class="stack-sm">
        <h3 class="settings-section-title">Sesiones y ejercicios recomendados</h3>
        ${daysHtml}
      </div>
    `;

    document.getElementById('routine-load-exercises').checked = false;
    openDialog('modal-routine-guide');
  }

  function applyActiveRoutineObjectives(replaceExercises = false) {
    const r = ROUTINES[normalizeRoutineId(state.settings.activeRoutine)] || ROUTINES.ppl_ul;
    if (replaceExercises && r.days.length > 0) {
      closeDialog(document.getElementById('modal-routine-guide'));
      askConfirm(
        'Reemplazar plantilla',
        `Cambiar a la rutina ${r.name} reemplazará los ejercicios activos de tu plantilla actual. Tu historial y récords se conservarán. ¿Continuar?`,
        () => {
          replaceTemplateWithRoutine(r.id);
          setTimerPreset(r.rest);
          saveState();
          refreshAll();
          showToast(`Plantilla de ${r.shortName} cargada`);
        },
        'Reemplazar'
      );
      return;
    }

    state.settings.restPreset = r.rest;
    restTimer.preset = r.rest;
    restTimer.total = r.rest;
    restTimer.remaining = r.rest;

    // Actualizar objetivos de ejercicios existentes sin reemplazar plantilla
    state.exercises.forEach((ex) => {
      ex.targetSets = r.sets;
      ex.targetReps = r.reps === '6-10 / 8-15' ? '8-12' : r.reps;
      ex.targetRir = r.rir;
    });

    saveState();
    closeDialog(document.getElementById('modal-routine-guide'));
    refreshAll();
    showToast(`Objetivos de ${r.shortName} aplicados`);
  }

  function setTrainMode(mode) {
    activeTrainMode = mode === 'cardio' ? 'cardio' : 'fuerza';
    document.querySelectorAll('[data-train-mode]').forEach((btn) => {
      const isAct = btn.dataset.trainMode === activeTrainMode;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-selected', String(isAct));
    });
    const pFuerza = document.getElementById('train-panel-fuerza');
    const pCardio = document.getElementById('train-panel-cardio');
    if (pFuerza) pFuerza.hidden = activeTrainMode !== 'fuerza';
    if (pCardio) pCardio.hidden = activeTrainMode !== 'cardio';
    if (activeTrainMode === 'cardio') renderCardioPanel();
    saveNavState();
  }

  function updateCardioEstimate() {
    const actSel = document.getElementById('cardio-activity');
    const minsEl = document.getElementById('cardio-minutes');
    const previewEl = document.getElementById('cardio-kcal-preview');
    const metaEl = document.getElementById('cardio-estimate-meta');
    const noteEl = document.getElementById('cardio-weight-note');
    if (!actSel || !previewEl || !metaEl) return;

    const act = CARDIO_ACTIVITIES[actSel.value] || CARDIO_ACTIVITIES.caminadora;
    const met = act.mets[activeCardioIntensity] || act.mets.media;
    const hasProfileWeight = Boolean(state.profile.weightKg && state.profile.weightKg > 0);
    const weightKg = hasProfileWeight ? state.profile.weightKg : 70;
    const mins = minsEl ? (parseDecimal(minsEl.value) || 0) : 0;
    const kcal = mins > 0 ? Math.round(met * weightKg * (mins / 60)) : 0;

    previewEl.textContent = `${fmtNum(kcal, 0)} kcal`;
    metaEl.textContent = `MET ${met.toFixed(1)} · ${fmtNum(weightKg, 1)} kg`;
    if (noteEl) noteEl.hidden = hasProfileWeight;
  }

  function renderCardioPanel() {
    const actSel = document.getElementById('cardio-activity');
    if (actSel) syncCustomSelect(actSel);
    document.querySelectorAll('[data-cardio-intensity]').forEach((btn) => {
      const act = btn.dataset.cardioIntensity === activeCardioIntensity;
      btn.classList.toggle('is-active', act);
      btn.setAttribute('aria-pressed', String(act));
    });
    updateCardioEstimate();

    const dateStr = state.draft.date || toLocalISODate();
    const list = (state.cardioSessions || [])
      .filter((c) => c.date === dateStr)
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    const totalMin = list.reduce((a, c) => a + (c.minutes || 0), 0);
    const totalKcal = list.reduce((a, c) => a + (c.kcal || 0), 0);
    const summaryEl = document.getElementById('cardio-day-summary');
    if (summaryEl) summaryEl.textContent = `${totalMin} min · ${fmtNum(totalKcal, 0)} kcal`;

    const listEl = document.getElementById('cardio-day-list');
    if (!listEl) return;
    if (!list.length) {
      listEl.innerHTML = '<div class="empty-state"><strong>Sin cardio en esta fecha</strong>Completa el formulario y pulsa "Guardar cardio".</div>';
      return;
    }

    listEl.innerHTML = list.map((c) => {
      const distText = c.distanceKm ? ` · ${fmtNum(c.distanceKm, 1)} km` : '';
      return `
        <div class="cardio-item-card">
          <div class="cardio-item-top">
            <div class="cardio-item-title-row">
              <span class="cardio-item-title">${escapeHtml(c.activityLabel || CARDIO_ACTIVITIES[c.activity]?.label || 'Cardio')}</span>
              <span class="mini-pill">${escapeHtml(CARDIO_INTENSITY_LABELS[c.intensity] || 'Media')}</span>
            </div>
            <div class="inline-actions">
              <button type="button" class="icon-btn-tiny" data-edit-cardio="${escapeHtml(c.id)}" aria-label="Editar cardio" title="Editar">${icon('edit', 15)}</button>
              <button type="button" class="icon-btn-tiny danger" data-delete-cardio="${escapeHtml(c.id)}" aria-label="Eliminar cardio" title="Eliminar">${icon('trash', 15)}</button>
            </div>
          </div>
          <div class="cardio-item-meta">
            <span>${c.minutes} min${distText}</span>
            <span>·</span>
            <span class="cardio-item-kcal">~${fmtNum(c.kcal, 0)} kcal</span>
            <span>· MET ${fmtNum(c.met, 1)}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  function updateEditCardioEstimate() {
    const actSel = document.getElementById('edit-cardio-activity');
    const minsEl = document.getElementById('edit-cardio-minutes');
    const previewEl = document.getElementById('edit-cardio-kcal-preview');
    const metaEl = document.getElementById('edit-cardio-estimate-meta');
    if (!actSel || !previewEl || !metaEl) return;
    const act = CARDIO_ACTIVITIES[actSel.value] || CARDIO_ACTIVITIES.caminadora;
    const met = act.mets[editCardioIntensity] || act.mets.media;
    const mins = Math.max(0, parseDecimal(minsEl?.value) || 0);
    const weightKg = state.profile.weightKg && state.profile.weightKg > 0 ? state.profile.weightKg : 70;
    const kcal = mins > 0 ? Math.round(met * weightKg * (mins / 60)) : 0;
    previewEl.textContent = `${fmtNum(kcal, 0)} kcal`;
    metaEl.textContent = `MET ${met.toFixed(1)} · ${fmtNum(weightKg, 1)} kg`;
  }

  function openEditCardioModal(cardioId) {
    const item = (state.cardioSessions || []).find((c) => c.id === cardioId);
    if (!item) return;
    document.getElementById('edit-cardio-id').value = item.id;
    const actSel = document.getElementById('edit-cardio-activity');
    actSel.value = CARDIO_ACTIVITIES[item.activity] ? item.activity : 'caminadora';
    syncCustomSelect(actSel);
    editCardioIntensity = ['baja', 'media', 'alta'].includes(item.intensity) ? item.intensity : 'media';
    document.querySelectorAll('[data-edit-cardio-intensity]').forEach((btn) => {
      const act = btn.dataset.editCardioIntensity === editCardioIntensity;
      btn.classList.toggle('is-active', act);
      btn.setAttribute('aria-pressed', String(act));
    });
    document.getElementById('edit-cardio-minutes').value = String(item.minutes || '');
    document.getElementById('edit-cardio-distance').value = item.distanceKm ? String(item.distanceKm) : '';
    document.getElementById('edit-cardio-date').value = item.date || toLocalISODate();
    updateEditCardioEstimate();
    openDialog('modal-cardio-edit');
  }

  function renderTrainView() {
    renderRoutineSelector();
    updateTimerUI();

    const todayInfo = getTodayRoutineSessionInfo(new Date());
    const canFilterToday = !todayInfo.isRest && !todayInfo.isCustom && todayInfo.matchedGroupIds.length > 0;
    const effectiveFilter = trainGroupFilter === 'hoy' && canFilterToday ? 'hoy' : 'todos';

    document.querySelectorAll('[data-group-filter]').forEach((btn) => {
      const isAct = btn.dataset.groupFilter === trainGroupFilter;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-selected', String(isAct));
    });

    const visibleGroups = effectiveFilter === 'hoy'
      ? todayInfo.matchedGroupIds
          .map((gid) => state.groups.find((g) => g.id === gid))
          .filter(Boolean)
      : state.groups;

    if (!visibleGroups.some((g) => g.id === state.draft.activeGroupId)) {
      state.draft.activeGroupId = visibleGroups[0]?.id || state.groups[0]?.id || '';
    }
    document.getElementById('train-date').value = state.draft.date || toLocalISODate();
    if (activeTrainMode === 'cardio') {
      renderCardioPanel();
    }

    // Carrusel de grupos musculares con imágenes anatómicas reales
    const groupsEl = document.getElementById('groups-list');
    groupsEl.innerHTML = visibleGroups.map((grp) => {
      const exs = state.exercises.filter((e) => e.groupId === grp.id);
      let doneSets = 0;
      let totalSets = 0;
      for (const ex of exs) {
        const draft = state.draft.setsByExercise[ex.id];
        if (Array.isArray(draft)) {
          totalSets += draft.length;
          doneSets += draft.filter((s) => s.done).length;
        } else {
          totalSets += ex.targetSets;
        }
      }
      const isActive = grp.id === state.draft.activeGroupId;
      return `
        <button
          type="button"
          class="group-card ${isActive ? 'is-active' : ''}"
          role="tab"
          aria-selected="${isActive}"
          data-group-id="${escapeHtml(grp.id)}"
        >
          <div class="group-card-img-wrap">
            ${muscleThumbHtml(grp.muscle, 'group-card-img', grp.name)}
          </div>
          <span class="group-card-name">${escapeHtml(grp.name)}</span>
          <span class="group-card-meta">${exs.length} ej · ${doneSets}/${totalSets} s</span>
        </button>
      `;
    }).join('');

    const activeGroup = getGroupById(state.draft.activeGroupId);
    document.getElementById('active-group-title').textContent = activeGroup
      ? `Ejercicios · ${activeGroup.name}`
      : 'Ejercicios';

    const listEl = document.getElementById('exercise-list');
    if (!activeGroup) {
      listEl.innerHTML = `
        <div class="empty-state">
          <strong>No hay grupos musculares</strong>
          Pulsa "+ Grupo" para crear tu primer grupo muscular.
        </div>
      `;
      updateTrainSummaryBars();
      return;
    }

    const exercises = state.exercises.filter((e) => e.groupId === activeGroup.id);
    if (exercises.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <strong>Sin ejercicios en ${escapeHtml(activeGroup.name)}</strong>
          Pulsa "+ Ejercicio" para elegir de la biblioteca o crear uno propio.
        </div>
      `;
      updateTrainSummaryBars();
      return;
    }

    const unitUpper = unitLabel().toUpperCase();

    listEl.innerHTML = exercises.map((ex) => {
      const sets = ensureDraftSets(ex);
      const prevSets = getLastLoggedSetsForExercise(ex.id);
      const { doneCount, volKg } = computeExerciseDraftStats(ex.id);
      const fallbackImg = getMuscleImage(activeGroup.muscle, activeGroup.name);
      const animImgs = getExerciseAnimImages(ex);
      const thumbHtml = animImgs
        ? `<img class="exercise-thumb-img" src="${escapeHtml(animImgs[thumbPhase])}" data-img0="${escapeHtml(animImgs[0])}" data-img1="${escapeHtml(animImgs[1])}" alt="${escapeHtml(ex.name)}" loading="lazy" onerror="this.dataset.failed='1';this.src='${fallbackImg}';">`
        : `<img class="exercise-thumb-img" src="${fallbackImg}" alt="${escapeHtml(ex.name)}" loading="lazy">`;

      const isUni = Boolean(ex.unilateral);
      const rowsHtml = sets.map((s, idx) => {
        const prev = prevSets ? (prevSets[idx] || prevSets[prevSets.length - 1]) : null;
        if (isUni) {
          const hasPrevUni = Boolean(prev && prev.unilateral && ((prev.weightLeft > 0 || prev.repsLeft > 0) || (prev.weightRight > 0 || prev.repsRight > 0)));
          const hasPrevBi = Boolean(prev && !prev.unilateral && (prev.weight > 0 || prev.reps > 0));
          const hasPrev = hasPrevUni || hasPrevBi;
          const prevLabel = hasPrevUni
            ? `I ${formatWeight(prev.weightLeft, false)}×${fmtNum(prev.repsLeft, 0)} · D ${formatWeight(prev.weightRight, false)}×${fmtNum(prev.repsRight, 0)}`
            : (hasPrevBi ? `${formatWeight(prev.weight, false)}×${fmtNum(prev.reps, 0)}` : '1ª vez');
          const dWL = s.weightLeftKg !== null && s.weightLeftKg !== undefined ? formatWeight(s.weightLeftKg, false) : '';
          const dRL = s.repsLeft !== null && s.repsLeft !== undefined ? String(s.repsLeft) : '';
          const dRirL = s.rirLeft !== null && s.rirLeft !== undefined ? String(s.rirLeft) : '';
          const dWR = s.weightRightKg !== null && s.weightRightKg !== undefined ? formatWeight(s.weightRightKg, false) : '';
          const dRR = s.repsRight !== null && s.repsRight !== undefined ? String(s.repsRight) : '';
          const dRirR = s.rirRight !== null && s.rirRight !== undefined ? String(s.rirRight) : '';

          const prevAttrs = hasPrevUni
            ? `data-prev-uni="1" data-prev-wl="${escapeHtml(String(prev.weightLeft || 0))}" data-prev-rl="${escapeHtml(String(prev.repsLeft || 0))}" data-prev-wr="${escapeHtml(String(prev.weightRight || 0))}" data-prev-rr="${escapeHtml(String(prev.repsRight || 0))}"`
            : `data-prev-weight-kg="${hasPrevBi ? escapeHtml(String(prev.weight)) : ''}" data-prev-reps="${hasPrevBi ? escapeHtml(fmtNum(prev.reps, 0)) : ''}"`;

          return `
            <div class="set-row is-unilateral ${s.done ? 'is-done' : ''}" data-ex-id="${escapeHtml(ex.id)}" data-set-idx="${idx}">
              <div class="uni-set-top">
                <span class="uni-set-label">Serie ${idx + 1}</span>
                <button type="button" class="prev-btn" data-action="copy-prev" ${prevAttrs} ${hasPrev ? 'title="Toca para copiar el registro previo"' : 'disabled'}>${escapeHtml(prevLabel)}</button>
              </div>
              <div class="uni-side-grid">
                <span class="uni-side-pill">Izq</span>
                <input type="number" inputmode="decimal" step="0.5" min="0" class="set-input" data-field="weightLeft" value="${escapeHtml(dWL)}" placeholder="0" aria-label="Peso izquierdo en ${unitLabel()}, serie ${idx + 1}">
                <input type="number" inputmode="numeric" step="1" min="0" data-int class="set-input" data-field="repsLeft" value="${escapeHtml(dRL)}" placeholder="0" aria-label="Reps izquierda, serie ${idx + 1}">
                <input type="number" inputmode="numeric" step="1" min="0" data-int class="set-input" data-field="rirLeft" value="${escapeHtml(dRirL)}" placeholder="0" aria-label="RIR izquierdo, serie ${idx + 1}">
                <button type="button" class="uni-copy-btn" data-action="copy-l-to-r" title="Copiar lado izquierdo al derecho" aria-label="Copiar Izq a Der">=</button>
              </div>
              <div class="uni-side-grid">
                <span class="uni-side-pill">Der</span>
                <input type="number" inputmode="decimal" step="0.5" min="0" class="set-input" data-field="weightRight" value="${escapeHtml(dWR)}" placeholder="0" aria-label="Peso derecho en ${unitLabel()}, serie ${idx + 1}">
                <input type="number" inputmode="numeric" step="1" min="0" data-int class="set-input" data-field="repsRight" value="${escapeHtml(dRR)}" placeholder="0" aria-label="Reps derecha, serie ${idx + 1}">
                <input type="number" inputmode="numeric" step="1" min="0" data-int class="set-input" data-field="rirRight" value="${escapeHtml(dRirR)}" placeholder="0" aria-label="RIR derecho, serie ${idx + 1}">
                <label class="set-check-label" aria-label="Completar serie ${idx + 1}">
                  <input type="checkbox" class="set-check-input" data-field="done" ${s.done ? 'checked' : ''}>
                  <span class="set-check-box" aria-hidden="true">${icon('check', 16)}</span>
                </label>
              </div>
              <div class="set-note-row">
                <input type="text" class="set-note-input" data-field="note" value="${escapeHtml(s.note)}" placeholder="Nota opcional..." maxlength="120" aria-label="Nota serie ${idx + 1}">
              </div>
            </div>
          `;
        }

        const hasPrev = Boolean(prev && (prev.weight > 0 || prev.reps > 0));
        const prevLabel = hasPrev ? `${formatWeight(prev.weight, false)}×${fmtNum(prev.reps, 0)}` : '1ª vez';
        const displayW = s.weightKg !== null && s.weightKg !== undefined ? formatWeight(s.weightKg, false) : '';
        const displayR = s.reps !== null && s.reps !== undefined ? String(s.reps) : '';
        const displayRir = s.rir !== null && s.rir !== undefined ? String(s.rir) : '';

        return `
          <div class="set-row ${s.done ? 'is-done' : ''}" data-ex-id="${escapeHtml(ex.id)}" data-set-idx="${idx}">
            <div class="set-row-main">
              <span class="set-index">${idx + 1}</span>
              <button
                type="button"
                class="prev-btn"
                data-action="copy-prev"
                data-prev-weight-kg="${hasPrev ? escapeHtml(String(prev.weight)) : ''}"
                data-prev-reps="${hasPrev ? escapeHtml(fmtNum(prev.reps, 0)) : ''}"
                ${hasPrev ? 'title="Toca para copiar el registro previo"' : 'disabled'}
              >${escapeHtml(prevLabel)}</button>
              <input type="number" inputmode="decimal" step="0.5" min="0" class="set-input" data-field="weight" value="${escapeHtml(displayW)}" placeholder="0" aria-label="Peso en ${unitLabel()}, serie ${idx + 1}">
              <input type="number" inputmode="numeric" step="1" min="0" data-int class="set-input" data-field="reps" value="${escapeHtml(displayR)}" placeholder="0" aria-label="Repeticiones, serie ${idx + 1}">
              <input type="number" inputmode="numeric" step="1" min="0" data-int class="set-input" data-field="rir" value="${escapeHtml(displayRir)}" placeholder="0" aria-label="RIR, serie ${idx + 1}">
              <label class="set-check-label" aria-label="Completar serie ${idx + 1}">
                <input type="checkbox" class="set-check-input" data-field="done" ${s.done ? 'checked' : ''}>
                <span class="set-check-box" aria-hidden="true">${icon('check', 16)}</span>
              </label>
            </div>
            <div class="set-note-row">
              <input type="text" class="set-note-input" data-field="note" value="${escapeHtml(s.note)}" placeholder="Nota opcional..." maxlength="120" aria-label="Nota serie ${idx + 1}">
            </div>
          </div>
        `;
      }).join('');

      const rirText = ex.targetRir ? ` · RIR ${escapeHtml(ex.targetRir)}` : '';
      const headHtml = isUni
        ? `
          <div class="sets-head-uni">
            <span>LADO</span>
            <span>${unitUpper}</span>
            <span>REPS</span>
            <span class="sets-head-rir">RIR<button type="button" class="rir-help-btn" data-action="open-rir-guide" aria-label="Qué es RIR" title="¿Qué es RIR?">?</button></span>
            <span>OK</span>
          </div>
        `
        : `
          <div class="sets-head">
            <span>SERIES</span>
            <span>PREVIA</span>
            <span>${unitUpper}</span>
            <span>REPS</span>
            <span class="sets-head-rir">RIR<button type="button" class="rir-help-btn" data-action="open-rir-guide" aria-label="Qué es RIR" title="¿Qué es RIR?">?</button></span>
            <span>OK</span>
          </div>
        `;

      return `
        <article class="exercise-card" data-exercise-card="${escapeHtml(ex.id)}">
          <div class="exercise-card-header">
            <button type="button" class="exercise-thumb-btn" data-action="view-technique" data-ex-id="${escapeHtml(ex.id)}" aria-label="Ver técnica de ${escapeHtml(ex.name)}">
              ${thumbHtml}
            </button>
            <div class="exercise-head-main">
              <div class="exercise-title-row">
                <h4 class="exercise-title">${escapeHtml(ex.name)}</h4>
                <div class="exercise-edit-btns">
                  <button type="button" class="icon-btn-tiny" data-action="edit-exercise" data-ex-id="${escapeHtml(ex.id)}" aria-label="Editar ${escapeHtml(ex.name)}">${icon('edit', 16)}</button>
                  <button type="button" class="icon-btn-tiny danger" data-action="delete-exercise" data-ex-id="${escapeHtml(ex.id)}" aria-label="Eliminar ${escapeHtml(ex.name)}">${icon('trash', 16)}</button>
                </div>
              </div>
              <div class="exercise-meta-row">
                <button type="button" class="target-badge-btn" data-action="edit-exercise" data-ex-id="${escapeHtml(ex.id)}" title="Toca para editar objetivo">${ex.targetSets} × ${escapeHtml(ex.targetReps)}${rirText}</button>
                ${isUni ? '<span class="unilateral-tag">Unilateral</span>' : ''}
                ${ex.dayLabel ? `<span class="exercise-day-tag">${escapeHtml(ex.dayLabel)}</span>` : ''}
                <button type="button" class="tech-link-btn" data-action="view-technique" data-ex-id="${escapeHtml(ex.id)}">${icon('play', 12)}<span>Ver técnica</span></button>
              </div>
            </div>
          </div>

          ${headHtml}

          <div class="sets-container">${rowsHtml}</div>

          <div class="exercise-footer">
            <div class="set-mgmt-btns">
              <button type="button" class="text-action-btn" data-action="add-set" data-ex-id="${escapeHtml(ex.id)}">+ Añadir serie</button>
              <button type="button" class="text-action-btn" style="color:var(--text-muted);" data-action="remove-set" data-ex-id="${escapeHtml(ex.id)}" ${sets.length <= 1 ? 'disabled' : ''}>Quitar</button>
            </div>
            <span class="exercise-vol-text" data-vol-label="${escapeHtml(ex.id)}">${doneCount}/${sets.length} · ${formatVolume(volKg)}</span>
          </div>
        </article>
      `;
    }).join('');

    updateTrainSummaryBars();
  }

  function saveCurrentSession(finalize = false) {
    const entries = [];
    const savedExIds = [];

    for (const [exerciseId, sets] of Object.entries(state.draft.setsByExercise)) {
      if (!Array.isArray(sets)) continue;
      const doneSets = sets.filter((s) => s.done);
      if (!doneSets.length) continue;

      const ex = state.exercises.find((e) => e.id === exerciseId);
      const grp = ex ? getGroupById(ex.groupId) : null;

      entries.push({
        exerciseId,
        exerciseName: ex ? ex.name : 'Ejercicio',
        groupId: ex ? ex.groupId : '',
        groupName: grp ? grp.name : 'General',
        sets: doneSets.map((s) => {
          if (ex && ex.unilateral) {
            const wL = s.weightLeftKg !== null && Number.isFinite(Number(s.weightLeftKg)) ? Number(s.weightLeftKg) : 0;
            const rL = s.repsLeft !== null && Number.isFinite(Number(s.repsLeft)) ? Math.round(Number(s.repsLeft)) : 0;
            const rirL = s.rirLeft !== null && Number.isFinite(Number(s.rirLeft)) ? Math.round(Number(s.rirLeft)) : '';
            const wR = s.weightRightKg !== null && Number.isFinite(Number(s.weightRightKg)) ? Number(s.weightRightKg) : 0;
            const rR = s.repsRight !== null && Number.isFinite(Number(s.repsRight)) ? Math.round(Number(s.repsRight)) : 0;
            const rirR = s.rirRight !== null && Number.isFinite(Number(s.rirRight)) ? Math.round(Number(s.rirRight)) : '';
            return {
              unilateral: true,
              weightLeft: wL,
              repsLeft: rL,
              rirLeft: rirL,
              weightRight: wR,
              repsRight: rR,
              rirRight: rirR,
              weight: Math.max(wL, wR),
              reps: wR > wL ? rR : rL,
              rir: wR > wL ? rirR : rirL,
              note: String(s.note || '').trim(),
              done: true
            };
          }
          return {
            weight: s.weightKg !== null && Number.isFinite(Number(s.weightKg)) ? Number(s.weightKg) : 0,
            reps: s.reps !== null && Number.isFinite(Number(s.reps)) ? Math.round(Number(s.reps)) : 0,
            rir: s.rir !== null && Number.isFinite(Number(s.rir)) ? Math.round(Number(s.rir)) : '',
            note: String(s.note || '').trim(),
            done: true
          };
        })
      });
      savedExIds.push(exerciseId);
    }

    const sessionDate = state.draft.date || toLocalISODate();
    const existingOnDate = state.sessions.filter((s) => s.date === sessionDate);

    if (!entries.length && !finalize) {
      showToast('Marca al menos una serie completada para guardar', true);
      return;
    }

    if (!entries.length && finalize && !existingOnDate.length) {
      showToast('Completa al menos una serie antes de finalizar el entreno', true);
      return;
    }

    if (entries.length) {
      state.sessions.push({
        id: uid('ses'),
        date: sessionDate,
        createdAt: Date.now(),
        completed: finalize,
        entries
      });
      savedExIds.forEach((id) => delete state.draft.setsByExercise[id]);
    }

    if (!state.completedWorkoutDates) state.completedWorkoutDates = {};
    const progAfter = getWorkoutProgressForDate(sessionDate);
    if (finalize || progAfter.status === 'completed') {
      state.completedWorkoutDates[sessionDate] = true;
      state.sessions.forEach((s) => {
        if (s.date === sessionDate) s.completed = true;
      });
    }

    saveState();
    selectedCalendarDate = sessionDate;
    const totalSets = entries.reduce((acc, en) => acc + en.sets.length, 0);
    refreshAll();

    if (finalize) {
      showToast('Entreno finalizado y guardado');
    } else if (progAfter.status === 'completed') {
      showToast(`Registro guardado · Entreno completado (${totalSets} series)`);
    } else {
      showToast(`Registro guardado · En progreso (${progAfter.totalSets}/${progAfter.plannedSets} series)`);
    }
  }

  // -------------------- Pickers y modales de grupos / ejercicios --------------------
  function renderGroupPickerList(query = '') {
    const q = normalizeText(query);
    const listEl = document.getElementById('group-picker-list');
    const existing = new Set(state.groups.map((g) => normalizeText(g.name)));

    const filtered = GROUP_PRESETS.filter((p) => (
      !q || normalizeText(p.name).includes(q) || normalizeText(MUSCLE_LABELS[p.muscle]).includes(q)
    ));

    if (!filtered.length) {
      listEl.innerHTML = '<div class="empty-state"><strong>Sin coincidencias</strong>Usa "Crear grupo personalizado".</div>';
      return;
    }

    listEl.innerHTML = filtered.map((p) => {
      const added = existing.has(normalizeText(p.name));
      return `
        <button type="button" class="picker-item" data-preset-group="${escapeHtml(p.name)}" ${added ? 'disabled' : ''}>
          ${muscleThumbHtml(p.muscle, 'picker-item-img', p.name)}
          <span class="picker-item-text">
            <span class="picker-item-title">${escapeHtml(p.name)}</span>
            <span class="picker-item-sub">${added ? 'Ya añadido' : escapeHtml(MUSCLE_LABELS[p.muscle] || p.name)}</span>
          </span>
          <span>${added ? icon('check', 16) : icon('plus', 16)}</span>
        </button>
      `;
    }).join('');
  }

  function openGroupPicker() {
    const search = document.getElementById('group-picker-search');
    search.value = '';
    renderGroupPickerList('');
    openDialog('modal-group-picker');
  }

  function openGroupEditModal(groupToEdit = null, prefillName = '') {
    const title = document.getElementById('modal-group-title');
    const idInput = document.getElementById('group-id');
    const nameInput = document.getElementById('group-name');
    const muscleSelect = document.getElementById('group-muscle');
    const delBtn = document.getElementById('btn-delete-group');

    muscleSelect.innerHTML = Object.entries(MUSCLE_LABELS).map(([k, lbl]) => (
      `<option value="${escapeHtml(k)}">${escapeHtml(lbl)}</option>`
    )).join('');

    if (groupToEdit) {
      title.textContent = 'Editar grupo muscular';
      idInput.value = groupToEdit.id;
      nameInput.value = groupToEdit.name;
      muscleSelect.value = groupToEdit.muscle || 'fullbody';
      delBtn.hidden = false;
    } else {
      title.textContent = 'Grupo personalizado';
      idInput.value = '';
      nameInput.value = prefillName;
      muscleSelect.value = 'fullbody';
      delBtn.hidden = true;
    }

    document.getElementById('group-svg-preview').innerHTML = muscleThumbHtml(muscleSelect.value, '', 'Vista previa');
    syncCustomSelect(muscleSelect);
    openDialog('modal-group');
  }

  // Filtrado estricto de ejercicios según el grupo muscular principal
  function getAllowedCatalogKeysForGroup(grp) {
    if (!grp) return Object.keys(EXERCISE_CATALOG);
    const key = resolveCanonicalMuscleKey(grp.muscle, grp.name);
    if (key === 'fullbody') return Object.keys(EXERCISE_CATALOG);
    // En "Hombros" se incluyen también ejercicios de deltoide posterior
    if (key === 'hombros') return ['hombros', 'hombro-posterior'];
    if (EXERCISE_CATALOG[key]) return [key];
    return [key];
  }

  function renderExercisePickerList(query = '') {
    const q = normalizeText(query);
    const listEl = document.getElementById('exercise-picker-list');
    const bannerEl = document.getElementById('picker-scope-banner');
    const activeGroup = getGroupById(state.draft.activeGroupId);
    const allowedKeys = getAllowedCatalogKeysForGroup(activeGroup);
    const allowed = new Set(allowedKeys);

    if (bannerEl && activeGroup) {
      const canonical = resolveCanonicalMuscleKey(activeGroup.muscle, activeGroup.name);
      bannerEl.innerHTML = canonical === 'hombros'
        ? `Mostrando solo ejercicios de <strong>Hombros</strong> y <strong>Hombro posterior</strong>.`
        : `Mostrando solo ejercicios principales de <strong>${escapeHtml(activeGroup.name)}</strong>.`;
    }

    const existing = new Set(
      state.exercises
        .filter((e) => e.groupId === state.draft.activeGroupId)
        .map((e) => normalizeText(e.name))
    );

    const filtered = CATALOG_LIST.filter((item) => {
      if (!allowed.has(item.muscleKey)) return false;
      if (!q) return true;
      return normalizeText(item.name).includes(q) || normalizeText(MUSCLE_LABELS[item.muscleKey]).includes(q);
    });

    if (!filtered.length) {
      listEl.innerHTML = '<div class="empty-state"><strong>Sin resultados</strong>Prueba otra búsqueda o crea un ejercicio personalizado para este grupo.</div>';
      return;
    }

    listEl.innerHTML = filtered.map((item) => {
      const added = existing.has(normalizeText(item.name));
      return `
        <button type="button" class="picker-item" data-catalog-id="${escapeHtml(item.id)}" ${added ? 'disabled' : ''}>
          ${muscleThumbHtml(item.muscleKey, 'picker-item-img', item.name)}
          <span class="picker-item-text">
            <span class="picker-item-title">${escapeHtml(item.name)}</span>
            <span class="picker-item-sub">${added ? 'Ya añadido en este grupo' : escapeHtml(MUSCLE_LABELS[item.muscleKey] || '')}</span>
          </span>
          <span>${added ? icon('check', 16) : icon('plus', 16)}</span>
        </button>
      `;
    }).join('');
  }

  function openExercisePicker() {
    if (!state.groups.length) {
      showToast('Crea primero un grupo muscular', true);
      return;
    }
    const activeGroup = getGroupById(state.draft.activeGroupId);
    const titleEl = document.getElementById('modal-exercise-picker-title');
    if (titleEl) {
      titleEl.textContent = activeGroup ? `Añadir ejercicio · ${activeGroup.name}` : 'Añadir ejercicio';
    }
    const search = document.getElementById('exercise-picker-search');
    search.value = '';
    renderExercisePickerList('');
    openDialog('modal-exercise-picker');
  }

  function openExerciseEditModal(exToEdit = null, prefillName = '') {
    const title = document.getElementById('modal-exercise-title');
    const idInput = document.getElementById('exercise-id');
    const nameInput = document.getElementById('exercise-name');
    const groupSelect = document.getElementById('exercise-group');
    const setsInput = document.getElementById('exercise-sets');
    const repsInput = document.getElementById('exercise-reps');
    const rirInput = document.getElementById('exercise-rir');

    groupSelect.innerHTML = state.groups.map((g) => (
      `<option value="${escapeHtml(g.id)}">${escapeHtml(g.name)}</option>`
    )).join('');

    const activeRoutine = ROUTINES[normalizeRoutineId(state.settings.activeRoutine)] || ROUTINES.ppl_ul;

    if (exToEdit) {
      title.textContent = 'Editar ejercicio';
      idInput.value = exToEdit.id;
      nameInput.value = exToEdit.name;
      groupSelect.value = exToEdit.groupId;
      setsInput.value = String(exToEdit.targetSets);
      repsInput.value = exToEdit.targetReps;
      rirInput.value = exToEdit.targetRir || '';
    } else {
      title.textContent = 'Ejercicio personalizado';
      idInput.value = '';
      nameInput.value = prefillName;
      groupSelect.value = state.draft.activeGroupId || (state.groups[0]?.id || '');
      setsInput.value = '';
      repsInput.value = activeRoutine.reps;
      rirInput.value = activeRoutine.rir;
    }

    const uniInput = document.getElementById('exercise-unilateral');
    if (uniInput) uniInput.checked = Boolean(exToEdit && exToEdit.unilateral);

    syncCustomSelect(groupSelect);
    openDialog('modal-exercise');
  }

  // -------------------- Modal Ver técnica (GIF animado + enlaces) --------------------
  function renderSavedVideoCard(videoUrl) {
    const card = document.getElementById('saved-video-card');
    const info = detectVideoPlatform(videoUrl);
    if (!info) {
      card.hidden = true;
      return;
    }
    card.hidden = false;
    document.getElementById('saved-video-platform').textContent = info.platform;
    document.getElementById('saved-video-host').textContent = info.host;
    document.getElementById('link-tech-custom').href = info.url;
  }

  function openTechniqueModal(exerciseId) {
    const ex = state.exercises.find((e) => e.id === exerciseId);
    if (!ex) return;
    activeTechniqueExerciseId = exerciseId;
    const grp = getGroupById(ex.groupId);
    const tech = getEffectiveTechnique(ex);
    const cat = getExerciseCatalogEntry(ex);
    const muscleKey = cat ? cat.muscleKey : (grp ? resolveCanonicalMuscleKey(grp.muscle, grp.name) : 'fullbody');
    const fallbackImg = getMuscleImage(muscleKey, grp ? grp.name : '');

    document.getElementById('modal-technique-title').textContent = ex.name;

    // Configurar animación 0.jpg <-> 1.jpg
    stopTechAnimInterval();
    const animImgEl = document.getElementById('tech-anim-img');
    techAnim.images = cat && cat.images ? cat.images : null;
    techAnim.phase = 0;
    techAnim.playing = true;
    animImgEl.onerror = () => {
      stopTechAnimInterval();
      techAnim.images = null;
      animImgEl.src = fallbackImg;
      updateTechAnimFrame();
    };
    if (techAnim.images) {
      updateTechAnimFrame();
      startTechAnim();
    } else {
      animImgEl.src = fallbackImg;
      updateTechAnimFrame();
    }

    document.getElementById('tech-badge').innerHTML = `
      ${muscleThumbHtml(muscleKey, '', muscleKey)}
      <div>
        <strong>${grp ? escapeHtml(grp.name) : 'Ejercicio'}</strong>
        <p class="muted-text">${escapeHtml(MUSCLE_LABELS[muscleKey] || '')}</p>
      </div>
    `;

    document.getElementById('tech-points').innerHTML = `
      <div class="tech-point"><div class="tech-point-head">${icon('target', 15)}<span>Posición inicial</span></div>${escapeHtml(tech.setup)}</div>
      <div class="tech-point"><div class="tech-point-head">${icon('activity', 15)}<span>Ejecución</span></div>${escapeHtml(tech.execution)}</div>
      <div class="tech-point"><div class="tech-point-head">${icon('shield', 15)}<span>Error común / tip de seguridad</span></div>${escapeHtml(tech.tip)}</div>
    `;

    document.getElementById('tech-setup').value = tech.setup;
    document.getElementById('tech-execution').value = tech.execution;
    document.getElementById('tech-tip').value = tech.tip;
    document.getElementById('form-tech-edit').hidden = true;
    document.getElementById('tech-points').hidden = false;

    const ytQuery = encodeURIComponent(`como hacer ${ex.name} tecnica short`).replace(/%20/g, '+');
    document.getElementById('link-tech-youtube').href = `https://www.youtube.com/results?search_query=${ytQuery}`;
    document.getElementById('link-tech-tiktok').href = `https://www.google.com/search?q=site%3Atiktok.com+como+hacer+${encodeURIComponent(ex.name)}+tecnica+gym`;

    document.getElementById('tech-video-url').value = ex.videoUrl || '';
    renderSavedVideoCard(ex.videoUrl || '');

    openDialog('modal-technique');
  }

  // ==========================================================
  // PESTAÑA 3: PROGRESO
  // ==========================================================
  function getExerciseSelectOptions(filterText = '') {
    const select = document.getElementById('progress-exercise-select');
    const q = normalizeText(filterText);
    const seenIds = new Set();
    let html = '';

    for (const group of state.groups) {
      const exs = state.exercises.filter((e) => {
        if (e.groupId !== group.id) return false;
        if (!q) return true;
        return normalizeText(e.name).includes(q) || normalizeText(group.name).includes(q);
      });
      if (!exs.length) continue;
      html += `<optgroup label="${escapeHtml(group.name)}">`;
      for (const ex of exs) {
        seenIds.add(ex.id);
        const count = state.sessions.filter((s) => s.entries.some((en) => en.exerciseId === ex.id)).length;
        html += `<option value="${escapeHtml(ex.id)}">${escapeHtml(ex.name)}${count ? ` (${count})` : ''}</option>`;
      }
      html += '</optgroup>';
    }

    const orphans = new Map();
    for (const ses of state.sessions) {
      for (const en of ses.entries) {
        if (seenIds.has(en.exerciseId) || orphans.has(en.exerciseId)) continue;
        if (q && !normalizeText(en.exerciseName).includes(q)) continue;
        orphans.set(en.exerciseId, en.exerciseName);
      }
    }

    if (orphans.size > 0) {
      html += '<optgroup label="Historial">';
      for (const [id, name] of orphans.entries()) {
        html += `<option value="${escapeHtml(id)}">${escapeHtml(name)}</option>`;
      }
      html += '</optgroup>';
    }

    select.innerHTML = html || '<option value="">Sin coincidencias</option>';
    const options = Array.from(select.options).map((o) => o.value).filter(Boolean);

    if (options.includes(selectedProgressExerciseId)) {
      select.value = selectedProgressExerciseId;
    } else if (options.length > 0) {
      const withData = options.find((id) => state.sessions.some((s) => s.entries.some((en) => en.exerciseId === id)));
      selectedProgressExerciseId = withData || options[0];
      select.value = selectedProgressExerciseId;
    } else {
      selectedProgressExerciseId = '';
    }
    syncCustomSelect(select);
  }

  function getExerciseHistoryData(exerciseId) {
    if (!exerciseId) return { points: [], prs: null, hasAnyUnilateral: false };
    const sorted = [...state.sessions].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return (a.createdAt || 0) - (b.createdAt || 0);
    });

    // Agrupar por fecha para mantener un único punto diario en la gráfica
    const byDate = new Map();
    let prMaxWeightKg = 0;
    let prMaxWeightDate = '';
    let prBestSetScore = -1;
    let prBestSet = null;
    let prBestVolKg = 0;
    let prBestVolDate = '';
    let prBest1RMKg = 0;

    for (const ses of sorted) {
      const matches = ses.entries.filter((en) => en.exerciseId === exerciseId);
      if (!matches.length) continue;

      let dayAgg = byDate.get(ses.date);
      if (!dayAgg) {
        dayAgg = {
          date: ses.date,
          maxWeightKg: 0,
          totalVolKg: 0,
          bestSetText: '',
          bestSet: null,
          hasUnilateral: false,
          leftMaxWeightKg: 0,
          leftBestReps: 0,
          leftVolKg: 0,
          rightMaxWeightKg: 0,
          rightBestReps: 0,
          rightVolKg: 0
        };
        byDate.set(ses.date, dayAgg);
      }

      for (const en of matches) {
        for (const st of en.sets) {
          const peak = computeSavedSetPeak(st);
          const w = peak.weight;
          const r = peak.reps;
          const score = computeSavedSetVolumeKg(st);
          dayAgg.totalVolKg += score;

          if (st.unilateral) {
            const wL = Number(st.weightLeft) || 0;
            const rL = Number(st.repsLeft) || 0;
            const wR = Number(st.weightRight) || 0;
            const rR = Number(st.repsRight) || 0;
            dayAgg.hasUnilateral = true;
            dayAgg.leftVolKg += wL * rL;
            dayAgg.rightVolKg += wR * rR;
            if (wL > dayAgg.leftMaxWeightKg || (wL === dayAgg.leftMaxWeightKg && rL > dayAgg.leftBestReps)) {
              dayAgg.leftMaxWeightKg = wL;
              dayAgg.leftBestReps = rL;
            }
            if (wR > dayAgg.rightMaxWeightKg || (wR === dayAgg.rightMaxWeightKg && rR > dayAgg.rightBestReps)) {
              dayAgg.rightMaxWeightKg = wR;
              dayAgg.rightBestReps = rR;
            }
          }

          if (w > dayAgg.maxWeightKg || (w === dayAgg.maxWeightKg && !dayAgg.bestSetText)) {
            dayAgg.maxWeightKg = w;
            dayAgg.bestSetText = `${formatWeight(w)} × ${fmtNum(r, 0)}`;
            dayAgg.bestSet = st.unilateral
              ? {
                  unilateral: true,
                  weightLeft: Number(st.weightLeft) || 0,
                  repsLeft: Number(st.repsLeft) || 0,
                  weightRight: Number(st.weightRight) || 0,
                  repsRight: Number(st.repsRight) || 0
                }
              : { unilateral: false, weight: w, reps: r };
          }
          if (w > prMaxWeightKg || (w === prMaxWeightKg && !prMaxWeightDate)) {
            prMaxWeightKg = w;
            prMaxWeightDate = ses.date;
          }
          if (score > prBestSetScore) {
            prBestSetScore = score;
            prBestSet = st.unilateral
              ? {
                  weight: w,
                  reps: r,
                  date: ses.date,
                  unilateral: true,
                  weightLeft: Number(st.weightLeft) || 0,
                  repsLeft: Number(st.repsLeft) || 0,
                  weightRight: Number(st.weightRight) || 0,
                  repsRight: Number(st.repsRight) || 0
                }
              : { weight: w, reps: r, date: ses.date, unilateral: false };
          }
          if (r > 0 && w > 0) {
            const epley = w * (1 + r / 30);
            if (epley > prBest1RMKg) prBest1RMKg = epley;
          }
        }
      }
    }

    const points = [];
    for (const dayAgg of byDate.values()) {
      if (dayAgg.totalVolKg > prBestVolKg || (dayAgg.totalVolKg === prBestVolKg && !prBestVolDate)) {
        prBestVolKg = dayAgg.totalVolKg;
        prBestVolDate = dayAgg.date;
      }
      points.push({
        date: dayAgg.date,
        label: formatDateShort(dayAgg.date),
        maxWeightKg: dayAgg.maxWeightKg,
        volumeKg: dayAgg.totalVolKg,
        bestSetText: dayAgg.bestSetText,
        bestSet: dayAgg.bestSet,
        hasUnilateral: dayAgg.hasUnilateral,
        leftMaxWeightKg: dayAgg.leftMaxWeightKg,
        leftBestReps: dayAgg.leftBestReps,
        leftVolKg: dayAgg.leftVolKg,
        rightMaxWeightKg: dayAgg.rightMaxWeightKg,
        rightBestReps: dayAgg.rightBestReps,
        rightVolKg: dayAgg.rightVolKg
      });
    }

    const prs = points.length
      ? { prMaxWeightKg, prMaxWeightDate, prBestSet, prBestVolKg, prBestVolDate, prBest1RMKg }
      : null;
    const hasAnyUnilateral = points.some((p) => p.hasUnilateral);

    return { points, prs, hasAnyUnilateral };
  }

  function renderProgressChart(points, hasAnyUnilateral = false) {
    const chartEl = document.getElementById('chart');
    const kpiEl = document.getElementById('chart-kpi');
    const kpiRowSingle = document.getElementById('chart-kpi-row-single');
    const kpiUniEl = document.getElementById('chart-kpi-uni');
    const sideSwitch = document.getElementById('chart-side-switch');
    const legendEl = document.getElementById('chart-uni-legend');
    const kpiLabel = document.getElementById('chart-kpi-label');
    const badgeEl = document.getElementById('chart-badge');
    const rangeEl = document.getElementById('chart-range');
    const tooltipEl = document.getElementById('chart-tooltip');

    const isVol = progressMetric === 'volume';
    const unit = unitLabel();
    const factor = unit === 'lb' ? LB_PER_KG : 1;
    const dec = isVol ? (unit === 'lb' ? 0 : 1) : (unit === 'lb' ? 1 : 2);

    kpiLabel.textContent = isVol ? `Volumen total último (${unit})` : `Peso máximo actual (${unit})`;

    if (!points.length) {
      if (sideSwitch) sideSwitch.hidden = true;
      if (kpiUniEl) { kpiUniEl.hidden = true; kpiUniEl.innerHTML = ''; }
      if (kpiRowSingle) kpiRowSingle.hidden = false;
      if (legendEl) legendEl.hidden = true;
      if (rangeEl) rangeEl.hidden = false;
      kpiEl.textContent = '—';
      badgeEl.hidden = true;
      rangeEl.textContent = 'Sin sesiones registradas';
      tooltipEl.hidden = true;
      chartEl.innerHTML = `
        <div class="empty-state">
          <strong>Aún sin registros</strong>
          Guarda sesiones con este ejercicio en Entreno para ver tu gráfica.
        </div>
      `;
      return;
    }

    // ---- Modo doble línea para ejercicios unilaterales (v3.8.7) ----
    if (hasAnyUnilateral) {
      const sideMode = ['both', 'left', 'right'].includes(progressSideFilter) ? progressSideFilter : 'both';
      const showLeft = sideMode !== 'right';
      const showRight = sideMode !== 'left';

      if (sideSwitch) {
        sideSwitch.hidden = false;
        sideSwitch.querySelectorAll('[data-chart-side]').forEach((btn) => {
          const isAct = btn.dataset.chartSide === sideMode;
          btn.classList.toggle('is-active', isAct);
          btn.setAttribute('aria-pressed', String(isAct));
        });
      }
      if (kpiRowSingle) kpiRowSingle.hidden = true;
      if (rangeEl) rangeEl.hidden = true;
      if (kpiUniEl) kpiUniEl.hidden = false;
      if (legendEl) legendEl.hidden = sideMode !== 'both';

      const leftVals = points.map((p) => {
        const raw = isVol
          ? (p.hasUnilateral ? p.leftVolKg : p.volumeKg / 2)
          : (p.hasUnilateral ? p.leftMaxWeightKg : p.maxWeightKg);
        return Number((raw * factor).toFixed(dec));
      });
      const rightVals = points.map((p) => {
        const raw = isVol
          ? (p.hasUnilateral ? p.rightVolKg : p.volumeKg / 2)
          : (p.hasUnilateral ? p.rightMaxWeightKg : p.maxWeightKg);
        return Number((raw * factor).toFixed(dec));
      });

      const lastP = points[points.length - 1];
      const lastLV = leftVals[leftVals.length - 1];
      const lastRV = rightVals[rightVals.length - 1];
      const leftHeadText = isVol
        ? `${fmtNum(lastLV, dec)} ${unit}`
        : `${formatWeight(lastP.hasUnilateral ? lastP.leftMaxWeightKg : lastP.maxWeightKg)} × ${fmtNum(lastP.hasUnilateral ? lastP.leftBestReps : (lastP.bestSet?.reps || 0), 0)}`;
      const rightHeadText = isVol
        ? `${fmtNum(lastRV, dec)} ${unit}`
        : `${formatWeight(lastP.hasUnilateral ? lastP.rightMaxWeightKg : lastP.maxWeightKg)} × ${fmtNum(lastP.hasUnilateral ? lastP.rightBestReps : (lastP.bestSet?.reps || 0), 0)}`;

      const getBalanceForPoint = (p, lVal, rVal) => {
        if (isVol) {
          const diff = lVal - rVal;
          if (Math.abs(diff) < 0.05) return { text: 'Equilibrado', cls: 'is-balanced' };
          return { text: `${diff > 0 ? 'Izq' : 'Der'} +${fmtNum(Math.abs(diff), dec)} ${unit}`, cls: 'is-asym' };
        }
        if (p.hasUnilateral) {
          return computeUnilateralBalance({
            unilateral: true,
            weightLeft: p.leftMaxWeightKg,
            repsLeft: p.leftBestReps,
            weightRight: p.rightMaxWeightKg,
            repsRight: p.rightBestReps
          });
        }
        return { text: 'Equilibrado', cls: 'is-balanced' };
      };

      const lastBal = getBalanceForPoint(lastP, lastLV, lastRV);
      const rangeTxt = points.length === 1
        ? formatDateMedium(points[0].date)
        : `${formatDateShort(points[0].date)} – ${formatDateShort(lastP.date)}`;

      if (kpiUniEl) {
        kpiUniEl.innerHTML = `
          <div class="chart-uni-grid">
            <div class="chart-uni-box">
              <span class="chart-uni-box-head"><i class="chart-legend-dot dot-left"></i>Izquierdo</span>
              <strong>${escapeHtml(leftHeadText)}</strong>
            </div>
            <div class="chart-uni-box">
              <span class="chart-uni-box-head"><i class="chart-legend-dot dot-right"></i>Derecho</span>
              <strong>${escapeHtml(rightHeadText)}</strong>
            </div>
          </div>
          <div class="chart-uni-balance-row">
            <span class="muted-text" style="font-size:0.74rem;">${escapeHtml(rangeTxt)}</span>
            ${lastBal ? `<span class="uni-balance-badge ${lastBal.cls}">${escapeHtml(lastBal.text)}</span>` : ''}
          </div>
        `;
      }

      const W = 340;
      const H = 204;
      const padL = 52;
      const padR = 20;
      const padT = 36;
      const padB = 30;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;

      const activeVals = [];
      if (showLeft) activeVals.push(...leftVals);
      if (showRight) activeVals.push(...rightVals);

      let minVal = Math.min(...activeVals);
      let maxVal = Math.max(...activeVals);
      if (minVal === maxVal) {
        const spread = Math.max(2, maxVal * 0.16);
        minVal = Math.max(0, minVal - spread);
        maxVal += spread;
      } else {
        const pad = (maxVal - minVal) * 0.2;
        minVal = Math.max(0, minVal - pad);
        maxVal += pad;
      }

      const range = maxVal - minVal || 1;
      const xAt = (i) => (points.length === 1 ? padL + plotW / 2 : padL + (i / (points.length - 1)) * plotW);
      const yAt = (v) => padT + plotH - ((v - minVal) / range) * plotH;

      let gridSvg = '';
      for (let i = 0; i <= 3; i++) {
        const t = i / 3;
        const v = minVal + t * range;
        const y = padT + plotH - t * plotH;
        gridSvg += `
          <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-dasharray="${i === 0 ? '' : '3 3'}" stroke-width="1"></line>
          <text x="${padL - 9}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="9.5" fill="var(--text-muted)">${fmtNum(v, v >= 100 ? 0 : 1)}</text>
        `;
      }

      const coords = points.map((p, i) => ({
        x: xAt(i),
        yL: yAt(leftVals[i]),
        yR: yAt(rightVals[i]),
        vL: leftVals[i],
        vR: rightVals[i],
        p
      }));

      const pathL = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.yL.toFixed(1)}`).join(' ');
      const pathR = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.yR.toFixed(1)}`).join(' ');
      const areaL = coords.length > 1
        ? `${pathL} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
        : '';
      const areaR = coords.length > 1
        ? `${pathR} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
        : '';

      const labelStep = Math.max(1, Math.ceil(points.length / 4));
      let xLabelsSvg = '';
      coords.forEach((c, i) => {
        if (i % labelStep === 0 || i === coords.length - 1) {
          const anchor = i === 0 && coords.length > 1 ? 'start' : (i === coords.length - 1 && coords.length > 1 ? 'end' : 'middle');
          xLabelsSvg += `<text x="${c.x.toFixed(1)}" y="${H - 8}" text-anchor="${anchor}" font-size="9.5" fill="var(--text-muted)">${escapeHtml(c.p.label)}</text>`;
        }
      });

      const dotsLeftSvg = showLeft ? coords.map((c, i) => `
        <circle class="chart-point-left" cx="${c.x.toFixed(1)}" cy="${c.yL.toFixed(1)}" r="4" fill="var(--card)" stroke="#C8F53B" stroke-width="2" data-idx="${i}"></circle>
      `).join('') : '';
      const dotsRightSvg = showRight ? coords.map((c, i) => `
        <circle class="chart-point-right" cx="${c.x.toFixed(1)}" cy="${c.yR.toFixed(1)}" r="3.6" fill="var(--card)" stroke="#38BDF8" stroke-width="2" data-idx="${i}"></circle>
      `).join('') : '';

      const hitColsSvg = coords.map((c, i) => {
        const left = i === 0 ? padL - 10 : (coords[i - 1].x + c.x) / 2;
        const right = i === coords.length - 1 ? W - padR + 10 : (c.x + coords[i + 1].x) / 2;
        return `<rect class="chart-hit-col" data-idx="${i}" x="${left.toFixed(1)}" y="0" width="${Math.max(14, right - left).toFixed(1)}" height="${H}" fill="transparent"></rect>`;
      }).join('');

      const plotBottom = (padT + plotH).toFixed(1);
      const pillFill = sideMode === 'right' ? '#38BDF8' : '#C8F53B';
      const guideStroke = sideMode === 'right' ? '#38BDF8' : '#C8F53B';

      chartEl.innerHTML = `
        <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfica unilateral de progreso">
          <defs>
            <linearGradient id="fw-area-left" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#C8F53B" stop-opacity="${sideMode === 'both' ? '0.13' : '0.26'}"></stop>
              <stop offset="100%" stop-color="#C8F53B" stop-opacity="0.01"></stop>
            </linearGradient>
            <linearGradient id="fw-area-right" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.22"></stop>
              <stop offset="100%" stop-color="#38BDF8" stop-opacity="0.01"></stop>
            </linearGradient>
          </defs>
          ${gridSvg}
          ${showLeft && areaL ? `<path d="${areaL}" fill="url(#fw-area-left)"></path>` : ''}
          ${showRight && sideMode === 'right' && areaR ? `<path d="${areaR}" fill="url(#fw-area-right)"></path>` : ''}
          ${showLeft && coords.length > 1 ? `<path d="${pathL}" fill="none" stroke="#C8F53B" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"></path>` : ''}
          ${showRight && coords.length > 1 ? `<path d="${pathR}" fill="none" stroke="#38BDF8" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"></path>` : ''}
          ${xLabelsSvg}
          ${dotsLeftSvg}
          ${dotsRightSvg}
          <line id="chart-active-guide" x1="0" y1="0" x2="0" y2="${plotBottom}" stroke="${guideStroke}" stroke-opacity="0.6" stroke-dasharray="3 3" stroke-width="1.25"></line>
          ${showLeft ? '<circle id="chart-active-halo-left" cx="0" cy="0" r="10.5" fill="rgba(200, 245, 59, 0.2)"></circle>' : ''}
          ${showRight ? '<circle id="chart-active-halo-right" cx="0" cy="0" r="9.5" fill="rgba(56, 189, 248, 0.22)"></circle>' : ''}
          ${showLeft ? `<circle id="chart-active-dot-left" cx="0" cy="0" r="${sideMode === 'both' ? '5.8' : '5.5'}" fill="#C8F53B" stroke="var(--card)" stroke-width="2"></circle>` : ''}
          ${showRight ? `<circle id="chart-active-dot-right" cx="0" cy="0" r="${sideMode === 'both' ? '4.1' : '5.5'}" fill="#38BDF8" stroke="var(--card)" stroke-width="1.8"></circle>` : ''}
          <g id="chart-active-pill">
            <rect id="chart-active-pill-bg" x="0" y="0" width="60" height="20" rx="6" ry="6" fill="${pillFill}"></rect>
            <text id="chart-active-pill-text" x="0" y="0" text-anchor="middle" font-size="9.5" font-weight="800" fill="#0C0D0E"></text>
          </g>
          ${hitColsSvg}
        </svg>
      `;

      const svgEl = chartEl.querySelector('.chart-svg');
      const guideEl = chartEl.querySelector('#chart-active-guide');
      const haloL = chartEl.querySelector('#chart-active-halo-left');
      const dotL = chartEl.querySelector('#chart-active-dot-left');
      const haloR = chartEl.querySelector('#chart-active-halo-right');
      const dotR = chartEl.querySelector('#chart-active-dot-right');
      const pillBgEl = chartEl.querySelector('#chart-active-pill-bg');
      const pillTextEl = chartEl.querySelector('#chart-active-pill-text');
      const ptsL = Array.from(chartEl.querySelectorAll('.chart-point-left'));
      const ptsR = Array.from(chartEl.querySelectorAll('.chart-point-right'));

      const setActiveUniPoint = (idx) => {
        const safeIdx = clamp(idx, 0, coords.length - 1);
        const c = coords[safeIdx];
        if (!c) return;
        const cxStr = c.x.toFixed(1);
        const topY = showLeft && showRight ? Math.min(c.yL, c.yR) : (showLeft ? c.yL : c.yR);

        if (guideEl) {
          guideEl.setAttribute('x1', cxStr);
          guideEl.setAttribute('x2', cxStr);
          guideEl.setAttribute('y1', topY.toFixed(1));
        }
        if (haloL && dotL) {
          haloL.setAttribute('cx', cxStr); haloL.setAttribute('cy', c.yL.toFixed(1));
          dotL.setAttribute('cx', cxStr); dotL.setAttribute('cy', c.yL.toFixed(1));
        }
        if (haloR && dotR) {
          haloR.setAttribute('cx', cxStr); haloR.setAttribute('cy', c.yR.toFixed(1));
          dotR.setAttribute('cx', cxStr); dotR.setAttribute('cy', c.yR.toFixed(1));
        }
        if (pillBgEl && pillTextEl) {
          let label = '';
          if (sideMode === 'both') {
            label = Math.abs(c.vL - c.vR) < 0.01
              ? `I/D ${fmtNum(c.vL, dec)} ${unit}`
              : `I ${fmtNum(c.vL, dec)} · D ${fmtNum(c.vR, dec)} ${unit}`;
          } else if (sideMode === 'left') {
            label = `${fmtNum(c.vL, dec)} ${unit}`;
          } else {
            label = `${fmtNum(c.vR, dec)} ${unit}`;
          }
          const pillW = Math.max(52, label.length * 5.8 + 14);
          const pillH = 20;
          const pillX = clamp(c.x - pillW / 2, padL - 6, W - padR - pillW + 6);
          const pillY = Math.max(4, topY - 30);
          pillBgEl.setAttribute('x', pillX.toFixed(1));
          pillBgEl.setAttribute('y', pillY.toFixed(1));
          pillBgEl.setAttribute('width', pillW.toFixed(1));
          pillBgEl.setAttribute('height', String(pillH));
          pillTextEl.textContent = label;
          pillTextEl.setAttribute('x', (pillX + pillW / 2).toFixed(1));
          pillTextEl.setAttribute('y', (pillY + 13.5).toFixed(1));
        }

        ptsL.forEach((pt, i) => pt.classList.toggle('is-active', i === safeIdx));
        ptsR.forEach((pt, i) => pt.classList.toggle('is-active', i === safeIdx));

        const bal = getBalanceForPoint(c.p, c.vL, c.vR);
        const detailStr = isVol
          ? `Izq ${fmtNum(c.vL, dec)} ${unit} · Der ${fmtNum(c.vR, dec)} ${unit}`
          : (c.p.hasUnilateral
              ? `Izq ${formatWeight(c.p.leftMaxWeightKg)}×${fmtNum(c.p.leftBestReps, 0)} · Der ${formatWeight(c.p.rightMaxWeightKg)}×${fmtNum(c.p.rightBestReps, 0)}`
              : escapeHtml(c.p.bestSetText));

        tooltipEl.hidden = false;
        tooltipEl.classList.add('has-uni');
        tooltipEl.innerHTML = `
          <div class="chart-tooltip-top">
            <span>${escapeHtml(formatDateMedium(c.p.date))}</span>
            <strong>${isVol ? `${fmtNum(c.vL + c.vR, dec)} ${unit}` : `${fmtNum(Math.max(c.vL, c.vR), dec)} ${unit}`}</strong>
          </div>
          <div class="chart-tooltip-uni">
            <span>${escapeHtml(detailStr)}</span>
            ${bal ? `<span class="uni-balance-badge ${bal.cls}">${escapeHtml(bal.text)}</span>` : ''}
          </div>
        `;
      };

      setActiveUniPoint(coords.length - 1);

      if (svgEl) {
        let isDragging = false;
        const pickByClientX = (clientX) => {
          const rect = svgEl.getBoundingClientRect();
          if (!rect.width) return;
          const svgX = ((clientX - rect.left) / rect.width) * W;
          let closestIdx = 0;
          let minDist = Infinity;
          coords.forEach((c, i) => {
            const d = Math.abs(c.x - svgX);
            if (d < minDist) { minDist = d; closestIdx = i; }
          });
          setActiveUniPoint(closestIdx);
        };
        svgEl.addEventListener('pointerdown', (e) => { isDragging = true; pickByClientX(e.clientX); });
        svgEl.addEventListener('pointermove', (e) => { if (isDragging) pickByClientX(e.clientX); });
        const stopDrag = () => { isDragging = false; };
        svgEl.addEventListener('pointerup', stopDrag);
        svgEl.addEventListener('pointercancel', stopDrag);
        svgEl.addEventListener('pointerleave', stopDrag);
        svgEl.querySelectorAll('.chart-hit-col').forEach((col) => {
          col.addEventListener('click', () => setActiveUniPoint(Number(col.dataset.idx)));
        });
      }
      return;
    }

    // ---- Modo bilateral simple (sin cambios) ----
    if (sideSwitch) sideSwitch.hidden = true;
    if (kpiUniEl) { kpiUniEl.hidden = true; kpiUniEl.innerHTML = ''; }
    if (kpiRowSingle) kpiRowSingle.hidden = false;
    if (legendEl) legendEl.hidden = true;
    if (rangeEl) rangeEl.hidden = false;

    const vals = points.map((p) => Number(((isVol ? p.volumeKg : p.maxWeightKg) * factor).toFixed(dec)));
    const firstVal = vals[0];
    const lastVal = vals[vals.length - 1];
    kpiEl.textContent = `${fmtNum(lastVal, dec)} ${unit}`;

    if (points.length === 1) {
      badgeEl.hidden = false;
      badgeEl.className = 'trend-badge is-flat';
      badgeEl.textContent = 'Primera sesión';
      rangeEl.textContent = formatDateMedium(points[0].date);
    } else {
      badgeEl.hidden = false;
      const pct = firstVal > 0 ? Math.round(((lastVal - firstVal) / firstVal) * 100) : 0;
      if (pct > 0) {
        badgeEl.className = 'trend-badge is-up';
        badgeEl.textContent = `+${pct}%`;
      } else if (pct < 0) {
        badgeEl.className = 'trend-badge is-down';
        badgeEl.textContent = `${pct}%`;
      } else {
        badgeEl.className = 'trend-badge is-flat';
        badgeEl.textContent = '0%';
      }
      rangeEl.textContent = `${formatDateShort(points[0].date)} – ${formatDateShort(points[points.length - 1].date)}`;
    }

    const W = 340;
    const H = 204;
    const padL = 52; // Amplio margen izquierdo para evitar solapes con eje Y
    const padR = 20;
    const padT = 36; // Margen superior para etiqueta flotante dinámica
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    let minVal = Math.min(...vals);
    let maxVal = Math.max(...vals);
    if (minVal === maxVal) {
      const spread = Math.max(2, maxVal * 0.16);
      minVal = Math.max(0, minVal - spread);
      maxVal += spread;
    } else {
      const pad = (maxVal - minVal) * 0.18;
      minVal = Math.max(0, minVal - pad);
      maxVal += pad;
    }

    const range = maxVal - minVal || 1;
    const xAt = (i) => (points.length === 1 ? padL + plotW / 2 : padL + (i / (points.length - 1)) * plotW);
    const yAt = (v) => padT + plotH - ((v - minVal) / range) * plotH;

    let gridSvg = '';
    for (let i = 0; i <= 3; i++) {
      const t = i / 3;
      const v = minVal + t * range;
      const y = padT + plotH - t * plotH;
      gridSvg += `
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-dasharray="${i === 0 ? '' : '3 3'}" stroke-width="1"></line>
        <text x="${padL - 9}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="9.5" fill="var(--text-muted)">${fmtNum(v, v >= 100 ? 0 : 1)}</text>
      `;
    }

    const coords = points.map((p, i) => ({ x: xAt(i), y: yAt(vals[i]), v: vals[i], p }));
    const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
    const areaPath = coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

    const labelStep = Math.max(1, Math.ceil(points.length / 4));
    let xLabelsSvg = '';
    coords.forEach((c, i) => {
      if (i % labelStep === 0 || i === coords.length - 1) {
        const anchor = i === 0 && coords.length > 1 ? 'start' : (i === coords.length - 1 && coords.length > 1 ? 'end' : 'middle');
        xLabelsSvg += `<text x="${c.x.toFixed(1)}" y="${H - 8}" text-anchor="${anchor}" font-size="9.5" fill="var(--text-muted)">${escapeHtml(c.p.label)}</text>`;
      }
    });

    const dotsSvg = coords.map((c, i) => `
      <circle
        class="chart-point"
        cx="${c.x.toFixed(1)}"
        cy="${c.y.toFixed(1)}"
        r="4"
        fill="var(--card)"
        stroke="var(--text-secondary)"
        stroke-width="2"
        data-idx="${i}"
      ></circle>
    `).join('');

    const hitColsSvg = coords.map((c, i) => {
      const left = i === 0 ? padL - 10 : (coords[i - 1].x + c.x) / 2;
      const right = i === coords.length - 1 ? W - padR + 10 : (c.x + coords[i + 1].x) / 2;
      return `<rect class="chart-hit-col" data-idx="${i}" x="${left.toFixed(1)}" y="0" width="${Math.max(14, right - left).toFixed(1)}" height="${H}" fill="transparent"></rect>`;
    }).join('');

    const plotBottom = (padT + plotH).toFixed(1);

    chartEl.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfica histórica de progreso">
        <defs>
          <linearGradient id="fw-area-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#C8F53B" stop-opacity="0.28"></stop>
            <stop offset="100%" stop-color="#C8F53B" stop-opacity="0.01"></stop>
          </linearGradient>
        </defs>
        ${gridSvg}
        ${areaPath ? `<path d="${areaPath}" fill="url(#fw-area-grad)"></path>` : ''}
        ${coords.length > 1 ? `<path d="${linePath}" fill="none" stroke="#C8F53B" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"></path>` : ''}
        ${xLabelsSvg}
        ${dotsSvg}
        <line id="chart-active-guide" x1="0" y1="0" x2="0" y2="${plotBottom}" stroke="#C8F53B" stroke-opacity="0.6" stroke-dasharray="3 3" stroke-width="1.25"></line>
        <circle id="chart-active-halo" cx="0" cy="0" r="10.5" fill="rgba(200, 245, 59, 0.22)"></circle>
        <circle id="chart-active-dot" cx="0" cy="0" r="5.5" fill="#C8F53B" stroke="var(--card)" stroke-width="2.2"></circle>
        <g id="chart-active-pill">
          <rect id="chart-active-pill-bg" x="0" y="0" width="52" height="20" rx="6" ry="6" fill="#C8F53B"></rect>
          <text id="chart-active-pill-text" x="0" y="0" text-anchor="middle" font-size="10" font-weight="800" fill="#0C0D0E"></text>
        </g>
        ${hitColsSvg}
      </svg>
    `;

    const svgEl = chartEl.querySelector('.chart-svg');
    const guideEl = chartEl.querySelector('#chart-active-guide');
    const haloEl = chartEl.querySelector('#chart-active-halo');
    const dotEl = chartEl.querySelector('#chart-active-dot');
    const pillBgEl = chartEl.querySelector('#chart-active-pill-bg');
    const pillTextEl = chartEl.querySelector('#chart-active-pill-text');
    const pointEls = Array.from(chartEl.querySelectorAll('.chart-point'));

    const setActivePoint = (idx) => {
      const safeIdx = clamp(idx, 0, coords.length - 1);
      const c = coords[safeIdx];
      if (!c) return;

      const cxStr = c.x.toFixed(1);
      const cyStr = c.y.toFixed(1);
      if (guideEl) {
        guideEl.setAttribute('x1', cxStr);
        guideEl.setAttribute('x2', cxStr);
        guideEl.setAttribute('y1', cyStr);
      }
      if (haloEl) {
        haloEl.setAttribute('cx', cxStr);
        haloEl.setAttribute('cy', cyStr);
      }
      if (dotEl) {
        dotEl.setAttribute('cx', cxStr);
        dotEl.setAttribute('cy', cyStr);
      }
      if (pillBgEl && pillTextEl) {
        const label = `${fmtNum(c.v, dec)} ${unit}`;
        const pillW = Math.max(46, label.length * 6.1 + 14);
        const pillH = 20;
        const pillX = clamp(c.x - pillW / 2, padL - 6, W - padR - pillW + 6);
        const pillY = Math.max(4, c.y - 30);
        pillBgEl.setAttribute('x', pillX.toFixed(1));
        pillBgEl.setAttribute('y', pillY.toFixed(1));
        pillBgEl.setAttribute('width', pillW.toFixed(1));
        pillBgEl.setAttribute('height', String(pillH));
        pillTextEl.textContent = label;
        pillTextEl.setAttribute('x', (pillX + pillW / 2).toFixed(1));
        pillTextEl.setAttribute('y', (pillY + 13.5).toFixed(1));
      }

      pointEls.forEach((pt, i) => pt.classList.toggle('is-active', i === safeIdx));

      tooltipEl.hidden = false;
      const bs = c.p.bestSet;
      if (bs && bs.unilateral) {
        const bal = computeUnilateralBalance(bs);
        tooltipEl.classList.add('has-uni');
        tooltipEl.innerHTML = `
          <div class="chart-tooltip-top">
            <span>${escapeHtml(formatDateMedium(c.p.date))}</span>
            <strong>${fmtNum(c.v, dec)} ${unit}</strong>
          </div>
          <div class="chart-tooltip-uni">
            <span>${escapeHtml(formatUnilateralBreakdown(bs))}</span>
            ${bal ? `<span class="uni-balance-badge ${bal.cls}">${escapeHtml(bal.text)}</span>` : ''}
          </div>
        `;
      } else {
        tooltipEl.classList.remove('has-uni');
        tooltipEl.innerHTML = `
          <span>${escapeHtml(formatDateMedium(c.p.date))} · ${escapeHtml(c.p.bestSetText)}</span>
          <strong>${fmtNum(c.v, dec)} ${unit}</strong>
        `;
      }
    };

    setActivePoint(coords.length - 1);

    if (svgEl) {
      let isDragging = false;
      const pickByClientX = (clientX) => {
        const rect = svgEl.getBoundingClientRect();
        if (!rect.width) return;
        const svgX = ((clientX - rect.left) / rect.width) * W;
        let closestIdx = 0;
        let minDist = Infinity;
        coords.forEach((c, i) => {
          const d = Math.abs(c.x - svgX);
          if (d < minDist) { minDist = d; closestIdx = i; }
        });
        setActivePoint(closestIdx);
      };

      svgEl.addEventListener('pointerdown', (e) => {
        isDragging = true;
        pickByClientX(e.clientX);
      });
      svgEl.addEventListener('pointermove', (e) => {
        if (!isDragging) return;
        pickByClientX(e.clientX);
      });
      const stopDrag = () => { isDragging = false; };
      svgEl.addEventListener('pointerup', stopDrag);
      svgEl.addEventListener('pointercancel', stopDrag);
      svgEl.addEventListener('pointerleave', stopDrag);

      svgEl.querySelectorAll('.chart-hit-col').forEach((col) => {
        col.addEventListener('click', () => setActivePoint(Number(col.dataset.idx)));
      });
    }
  }

  function renderPrCard(prs) {
    const prEl = document.getElementById('pr-card');
    if (!prs) {
      prEl.innerHTML = `
        <h3 class="card-title">Récords personales (PR)</h3>
        <p class="muted-text" style="margin-top:6px;">Registra al menos una sesión con este ejercicio para calcular tus récords y 1RM estimado.</p>
      `;
      return;
    }

    const bestSetStr = prs.prBestSet
      ? `${formatWeight(prs.prBestSet.weight)} × ${fmtNum(prs.prBestSet.reps, 0)}`
      : '—';
    const bestSetUniDetail = (prs.prBestSet && prs.prBestSet.unilateral)
      ? `<span class="pr-uni-detail">${escapeHtml(formatUnilateralBreakdown(prs.prBestSet))}</span>`
      : '';

    prEl.innerHTML = `
      <h3 class="card-title">Récords personales (PR)</h3>
      <div class="pr-grid">
        <div class="pr-box">
          <span class="pr-box-label">Peso máximo</span>
          <strong class="pr-box-value">${formatWeight(prs.prMaxWeightKg)}</strong>
          <span class="pr-box-sub">${escapeHtml(formatDateShort(prs.prMaxWeightDate))}</span>
        </div>
        <div class="pr-box">
          <span class="pr-box-label">Mejor serie</span>
          <strong class="pr-box-value">${escapeHtml(bestSetStr)}</strong>
          ${bestSetUniDetail}
          <span class="pr-box-sub">${prs.prBestSet ? escapeHtml(formatDateShort(prs.prBestSet.date)) : ''}</span>
        </div>
        <div class="pr-box">
          <span class="pr-box-label">Mejor volumen</span>
          <strong class="pr-box-value">${formatVolume(prs.prBestVolKg)}</strong>
          <span class="pr-box-sub">${escapeHtml(formatDateShort(prs.prBestVolDate))}</span>
        </div>
        <div class="pr-box">
          <span class="pr-box-label">
            1RM estimado
            <button type="button" class="help-dot" id="btn-1rm-help" aria-label="Explicación de 1RM">?</button>
          </span>
          <strong class="pr-box-value">${prs.prBest1RMKg > 0 ? formatWeight(prs.prBest1RMKg) : '—'}</strong>
          <span class="pr-box-sub">Máximo estimado a 1 rep.</span>
        </div>
      </div>
    `;
  }

  // -------------------- Helper de notas de series --------------------
  function renderSetNotesHtml(sets) {
    const noted = (sets || [])
      .map((st, idx) => ({ num: idx + 1, note: String(st.note || '').trim() }))
      .filter((item) => item.note);
    if (!noted.length) return '';
    return `<div class="history-entry-notes">${noted.map((n) => (
      `<div class="entry-note-item"><span class="entry-note-tag">Nota (Serie ${n.num}):</span> &ldquo;${escapeHtml(n.note)}&rdquo;</div>`
    )).join('')}</div>`;
  }

  // -------------------- Energía semanal (Consumidas vs. Quemadas) --------------------
  function getWeekDatesByOffset(weeksAgo = 0) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - weeksAgo * 7);
    return getMondayWeekDates(toLocalISODate(d));
  }

  function getProfileBaseBmr() {
    const w = Number(state.profile?.weightKg);
    const h = Number(state.profile?.heightCm);
    const age = Number(state.profile?.age);
    if (Number.isFinite(w) && w > 0 && Number.isFinite(h) && h > 0 && Number.isFinite(age) && age > 0) {
      const sex = state.profile.sex === 'm' ? 'm' : 'h';
      const bmr = Math.round(10 * w + 6.25 * h - 5 * age + (sex === 'm' ? -161 : 5));
      return { bmr: Math.max(800, bmr), weightKg: w, isFallback: false };
    }
    return {
      bmr: 1700,
      weightKg: Number.isFinite(w) && w > 0 ? w : 70,
      isFallback: true
    };
  }

  function computeDayEnergyBreakdown(iso, baseInfo, todayISO) {
    if (iso > todayISO) {
      return { iso, isFuture: true, isEmpty: true, consumed: 0, bmr: 0, strengthKcal: 0, cardioKcal: 0, burned: 0, setsCount: 0 };
    }
    const mealsCount = getMealsForDate(iso).length;
    const consumed = Math.round(computeDayNutritionTotals(iso).kcal);
    const setsCount = state.sessions
      .filter((s) => s.date === iso)
      .reduce((a, s) => a + s.entries.reduce((ea, en) => ea + en.sets.length, 0), 0);
    const cardioList = (state.cardioSessions || []).filter((c) => c.date === iso);
    const hasActivity = mealsCount > 0 || setsCount > 0 || cardioList.length > 0;
    if (!hasActivity) {
      return { iso, isFuture: false, isEmpty: true, consumed: 0, bmr: 0, strengthKcal: 0, cardioKcal: 0, burned: 0, setsCount: 0 };
    }
    const strengthKcal = Math.round(5.0 * baseInfo.weightKg * ((setsCount * 2.5) / 60));
    const cardioKcal = Math.round(cardioList.reduce((a, c) => a + (Number(c.kcal) || 0), 0));
    const burned = baseInfo.bmr + strengthKcal + cardioKcal;
    return { iso, isFuture: false, isEmpty: false, consumed, bmr: baseInfo.bmr, strengthKcal, cardioKcal, burned, setsCount };
  }

  function renderEnergyTooltip(days) {
    const tipEl = document.getElementById('energy-tooltip');
    if (!tipEl) return;
    if (selectedEnergyDayIdx === null || !days[selectedEnergyDayIdx]) {
      tipEl.hidden = true;
      tipEl.innerHTML = '';
      return;
    }
    const item = days[selectedEnergyDayIdx];
    const dateLabel = formatDateLong(item.iso);
    if (item.isFuture) {
      tipEl.hidden = false;
      tipEl.innerHTML = `
        <div class="energy-tip-date">${escapeHtml(dateLabel)}</div>
        <p class="energy-tip-empty">Día futuro sin datos.</p>
      `;
      return;
    }
    if (item.isEmpty) {
      tipEl.hidden = false;
      tipEl.innerHTML = `
        <div class="energy-tip-date">${escapeHtml(dateLabel)}</div>
        <p class="energy-tip-empty">Sin registros este día.</p>
      `;
      return;
    }
    const bal = item.consumed - item.burned;
    const balClass = bal > 0 ? 'is-positive' : (bal < 0 ? 'is-negative' : '');
    const balText = `${bal > 0 ? '+' : ''}${fmtNum(bal, 0)} kcal`;
    tipEl.hidden = false;
    tipEl.innerHTML = `
      <div class="energy-tip-date">${escapeHtml(dateLabel)}</div>
      <div class="energy-tip-grid">
        <div class="energy-tip-cell">
          <span class="energy-tip-label">Consumidas</span>
          <strong class="energy-tip-val is-consumed">${fmtNum(item.consumed, 0)} kcal</strong>
        </div>
        <div class="energy-tip-cell">
          <span class="energy-tip-label">Quemadas</span>
          <strong class="energy-tip-val is-burned">${fmtNum(item.burned, 0)} kcal</strong>
        </div>
        <div class="energy-tip-cell">
          <span class="energy-tip-label">Balance</span>
          <strong class="energy-tip-val ${balClass}">${balText}</strong>
        </div>
      </div>
      <p class="energy-tip-breakdown">Base: ${item.bmr} · Fuerza: ${item.strengthKcal} · Cardio: ${item.cardioKcal} kcal</p>
    `;
  }

  function renderWeeklyEnergyCard() {
    const chartEl = document.getElementById('energy-chart');
    if (!chartEl) return;
    document.querySelectorAll('[data-energy-week]').forEach((btn) => {
      const act = Number(btn.dataset.energyWeek) === energyWeekOffset;
      btn.classList.toggle('is-active', act);
      btn.setAttribute('aria-selected', String(act));
    });

    const todayISO = toLocalISODate();
    const weekDates = getWeekDatesByOffset(energyWeekOffset);
    const rangeEl = document.getElementById('energy-range-label');
    if (rangeEl && weekDates.length === 7) {
      rangeEl.textContent = `${formatDateShort(weekDates[0])} – ${formatDateShort(weekDates[6])}`;
    }

    const baseInfo = getProfileBaseBmr();
    const noticeEl = document.getElementById('energy-profile-notice');
    if (noticeEl) noticeEl.hidden = !baseInfo.isFallback;

    const days = weekDates.map((iso) => computeDayEnergyBreakdown(iso, baseInfo, todayISO));
    const totalConsumed = days.reduce((a, d) => a + d.consumed, 0);
    const totalBurned = days.reduce((a, d) => a + d.burned, 0);
    const balance = totalConsumed - totalBurned;

    document.getElementById('energy-kpi-consumed').textContent = `${fmtNum(totalConsumed, 0)} kcal`;
    document.getElementById('energy-kpi-burned').textContent = `${fmtNum(totalBurned, 0)} kcal`;
    const balEl = document.getElementById('energy-kpi-balance');
    balEl.textContent = `${balance > 0 ? '+' : ''}${fmtNum(balance, 0)} kcal`;
    balEl.classList.toggle('is-positive', balance > 0);
    balEl.classList.toggle('is-negative', balance < 0);

    const goalKcal = Math.max(0, Math.round(Number(state.nutritionGoal?.kcal) || 0));
    const rawMax = Math.max(2000, goalKcal * 1.12, ...days.map((d) => Math.max(d.consumed, d.burned)));
    const maxVal = Math.max(2500, Math.ceil(rawMax / 500) * 500);

    const W = 340;
    const H = 192;
    const padL = 44;
    const padR = 8;
    const padT = 18;
    const padB = 26;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const slotW = plotW / 7;
    const barW = Math.min(13, (slotW - 10) / 2);

    const yTicks = [0, 0.33, 0.67, 1].map((t) => Math.round((maxVal * t) / 100) * 100);
    const gridSvg = yTicks.map((val) => {
      const y = padT + plotH - (val / maxVal) * plotH;
      const lbl = val >= 1000 ? `${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k` : String(val);
      return `
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="rgba(148,163,184,0.16)" stroke-dasharray="${val === 0 ? '' : '3 3'}"/>
        <text x="${padL - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end" class="energy-axis-label">${lbl}</text>
      `;
    }).join('');

    const barsSvg = days.map((d, i) => {
      const cx = padL + i * slotW + slotW / 2;
      const hCons = d.consumed > 0 ? Math.max(2, (d.consumed / maxVal) * plotH) : 0;
      const hBurn = !d.isEmpty && d.burned > 0 ? Math.max(2, (d.burned / maxVal) * plotH) : 0;
      const yCons = padT + plotH - hCons;
      const yBurn = padT + plotH - hBurn;
      const isToday = d.iso === todayISO;
      const isSel = selectedEnergyDayIdx === i;
      const bgHighlight = isSel
        ? `<rect x="${(padL + i * slotW + 2).toFixed(1)}" y="${padT}" width="${(slotW - 4).toFixed(1)}" height="${plotH}" rx="6" fill="rgba(200,245,59,0.08)"/>`
        : '';
      return `
        ${bgHighlight}
        ${hCons > 0 ? `<rect x="${(cx - barW - 1.5).toFixed(1)}" y="${yCons.toFixed(1)}" width="${barW.toFixed(1)}" height="${hCons.toFixed(1)}" rx="3" fill="#F59E0B"/>` : ''}
        ${hBurn > 0 ? `<rect x="${(cx + 1.5).toFixed(1)}" y="${yBurn.toFixed(1)}" width="${barW.toFixed(1)}" height="${hBurn.toFixed(1)}" rx="3" fill="#C8F53B"/>` : ''}
        <text x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle" class="energy-day-label ${isToday ? 'is-today' : ''} ${isSel ? 'is-selected' : ''}">${WEEKDAYS_MON_SHORT[i]}</text>
        <rect class="energy-hit" data-energy-day="${i}" x="${(padL + i * slotW).toFixed(1)}" y="${padT}" width="${slotW.toFixed(1)}" height="${plotH + padB}"/>
      `;
    }).join('');

    let goalLineSvg = '';
    if (goalKcal > 0 && goalKcal <= maxVal) {
      const yGoal = padT + plotH - (goalKcal / maxVal) * plotH;
      const goalShort = goalKcal >= 1000 ? `${(goalKcal / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(goalKcal);
      const labelText = `Meta ${goalShort}`;
      const pillW = 50;
      const pillX = W - padR - pillW;
      const pillY = Math.max(2, yGoal - 12);
      goalLineSvg = `
        <line x1="${padL}" y1="${yGoal.toFixed(1)}" x2="${W - padR}" y2="${yGoal.toFixed(1)}" stroke="#F59E0B" stroke-width="1.2" stroke-dasharray="4 3" opacity="0.8"/>
        <rect x="${pillX.toFixed(1)}" y="${pillY.toFixed(1)}" width="${pillW}" height="12" rx="4" fill="rgba(12,13,14,0.88)" stroke="rgba(245,158,11,0.45)" stroke-width="0.6"/>
        <text x="${(pillX + pillW / 2).toFixed(1)}" y="${(pillY + 8.8).toFixed(1)}" text-anchor="middle" class="energy-goal-label">${labelText}</text>
      `;
    }

    chartEl.innerHTML = `<svg class="energy-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfica de calorías consumidas vs quemadas">${gridSvg}${barsSvg}${goalLineSvg}</svg>`;
    renderEnergyTooltip(days);

    // Actualizar tarjeta Resumen semanal (solo sobre días con registro)
    const activeDays = days.filter((d) => !d.isEmpty && !d.isFuture);
    const activeCount = activeDays.length;
    const avgConsumed = activeCount > 0 ? Math.round(totalConsumed / activeCount) : null;
    const avgBurned = activeCount > 0 ? Math.round(totalBurned / activeCount) : null;
    const goalMetDays = activeDays.filter((d) => isKcalGoalMet(d.iso)).length;

    const sumDaysEl = document.getElementById('energy-summary-days');
    const avgConsEl = document.getElementById('energy-avg-consumed');
    const avgBurnEl = document.getElementById('energy-avg-burned');
    const goalDaysEl = document.getElementById('energy-goal-days');
    if (sumDaysEl) sumDaysEl.textContent = `${activeCount} ${activeCount === 1 ? 'día' : 'días'} con registro`;
    if (avgConsEl) avgConsEl.textContent = avgConsumed !== null ? `${fmtNum(avgConsumed, 0)} kcal` : '—';
    if (avgBurnEl) avgBurnEl.textContent = avgBurned !== null ? `${fmtNum(avgBurned, 0)} kcal` : '—';
    if (goalDaysEl) goalDaysEl.textContent = `${goalMetDays} de ${activeCount} ${activeCount === 1 ? 'día' : 'días'}`;
  }

  // -------------------- Recuperación muscular (v3.8.0) --------------------
  const LARGE_MUSCLES = new Set(['pecho', 'espalda', 'cuadriceps', 'isquiotibiales', 'gluteos']);
  const RECOVERY_MUSCLE_KEYS = MUSCLE_KEYS.filter((k) => k !== 'fullbody');

  function resolveEntryMuscleKey(en) {
    const exObj = en.exerciseId ? state.exercises.find((e) => e.id === en.exerciseId) : null;
    if (exObj) {
      const cat = getExerciseCatalogEntry(exObj);
      if (cat && cat.muscleKey && cat.muscleKey !== 'fullbody') return cat.muscleKey;
    }
    const catByName = CATALOG_BY_NAME.get(normalizeText(en.exerciseName));
    if (catByName && catByName.muscleKey && catByName.muscleKey !== 'fullbody') return catByName.muscleKey;
    const grp = en.groupId ? getGroupById(en.groupId) : null;
    return resolveCanonicalMuscleKey(grp?.muscle || en.groupName, grp?.name || en.groupName);
  }

  function getSessionTimestampMs(ses) {
    if (Number.isFinite(ses.createdAt) && ses.createdAt > 0) {
      if (toLocalISODate(new Date(ses.createdAt)) === ses.date) return ses.createdAt;
    }
    const d = parseISODate(ses.date);
    d.setHours(18, 0, 0, 0);
    return Math.min(d.getTime(), Date.now());
  }

  function renderMuscleRecoveryCard() {
    const listEl = document.getElementById('recovery-list');
    const pillEl = document.getElementById('recovery-ready-pill');
    const toggleBtn = document.getElementById('btn-recovery-toggle');
    if (!listEl) return;

    const nowMs = Date.now();
    const lastTsByMuscle = new Map();
    for (const ses of state.sessions) {
      const ts = getSessionTimestampMs(ses);
      for (const en of ses.entries) {
        if (!en.sets || !en.sets.length) continue;
        const mKey = resolveEntryMuscleKey(en);
        if (!RECOVERY_MUSCLE_KEYS.includes(mKey)) continue;
        const prev = lastTsByMuscle.get(mKey) || 0;
        if (ts > prev) lastTsByMuscle.set(mKey, ts);
      }
    }

    const items = RECOVERY_MUSCLE_KEYS.map((key) => {
      const windowHours = LARGE_MUSCLES.has(key) ? 72 : 48;
      const lastTs = lastTsByMuscle.get(key) || 0;
      if (!lastTs) {
        return { key, label: MUSCLE_LABELS[key] || key, pct: 100, sub: 'Listo', windowHours };
      }
      const hoursElapsed = Math.max(0, (nowMs - lastTs) / 3600000);
      const pct = clamp(Math.round((hoursElapsed / windowHours) * 100), 0, 100);
      const remainingHours = Math.max(0, windowHours - hoursElapsed);
      let sub = 'Listo';
      if (pct < 100) {
        if (remainingHours < 1) sub = 'Falta < 1 h';
        else sub = `Faltan ${Math.ceil(remainingHours)} h`;
      }
      return { key, label: MUSCLE_LABELS[key] || key, pct, sub, windowHours };
    });

    items.sort((a, b) => {
      const aRec = a.pct < 100 ? 0 : 1;
      const bRec = b.pct < 100 ? 0 : 1;
      if (aRec !== bRec) return aRec - bRec;
      if (a.pct !== b.pct) return a.pct - b.pct;
      return a.label.localeCompare(b.label, 'es');
    });

    const readyCount = items.filter((it) => it.pct >= 90).length;
    if (pillEl) pillEl.textContent = `${readyCount}/${items.length} listos`;

    const recoveringCount = items.filter((it) => it.pct < 100).length;
    const defaultCount = Math.max(6, recoveringCount);
    const visibleItems = recoveryShowAll ? items : items.slice(0, defaultCount);

    if (toggleBtn) {
      if (items.length <= defaultCount) {
        toggleBtn.hidden = true;
      } else {
        toggleBtn.hidden = false;
        toggleBtn.textContent = recoveryShowAll ? 'Mostrar menos' : `Ver los ${items.length} músculos`;
      }
    }

    listEl.innerHTML = visibleItems.map((it) => {
      const stateCls = it.pct < 50 ? 'is-low' : (it.pct < 90 ? 'is-mid' : 'is-ready');
      return `
        <div class="recovery-row">
          <img class="recovery-thumb" src="${getMuscleImage(it.key)}" alt="${escapeHtml(it.label)}" loading="lazy">
          <div class="recovery-main">
            <div class="recovery-top">
              <span class="recovery-name">${escapeHtml(it.label)}</span>
              <span class="recovery-sub">${escapeHtml(it.sub)}</span>
            </div>
            <div class="recovery-bar-row">
              <div class="recovery-track">
                <div class="recovery-fill ${stateCls}" style="width:${it.pct}%"></div>
              </div>
              <span class="recovery-pct ${stateCls}">${it.pct}%</span>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  // -------------------- Fotos de progreso (IndexedDB) --------------------
  const PHOTOS_DB_NAME = 'fitwin_photos_db';
  const PHOTOS_STORE_NAME = 'progress_photos';
  let photosDbPromise = null;

  function openPhotosDB() {
    if (photosDbPromise) return photosDbPromise;
    photosDbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB no disponible'));
        return;
      }
      const req = indexedDB.open(PHOTOS_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(PHOTOS_STORE_NAME)) {
          db.createObjectStore(PHOTOS_STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        photosDbPromise = null;
        reject(req.error || new Error('No se pudo abrir IndexedDB'));
      };
    });
    return photosDbPromise;
  }

  async function saveProgressPhoto(photo) {
    const db = await openPhotosDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(PHOTOS_STORE_NAME, 'readwrite');
      tx.objectStore(PHOTOS_STORE_NAME).put(photo);
      tx.oncomplete = () => resolve(photo);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function getAllProgressPhotos() {
    const db = await openPhotosDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(PHOTOS_STORE_NAME, 'readonly');
      const req = tx.objectStore(PHOTOS_STORE_NAME).getAll();
      req.onsuccess = () => {
        const rows = Array.isArray(req.result) ? req.result : [];
        rows.sort((a, b) => {
          if (a.date !== b.date) return b.date.localeCompare(a.date);
          return (b.createdAt || 0) - (a.createdAt || 0);
        });
        resolve(rows);
      };
      req.onerror = () => reject(req.error);
    });
  }

  async function deleteProgressPhoto(id) {
    const db = await openPhotosDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(PHOTOS_STORE_NAME, 'readwrite');
      tx.objectStore(PHOTOS_STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function clearProgressPhotos() {
    const db = await openPhotosDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(PHOTOS_STORE_NAME, 'readwrite');
      tx.objectStore(PHOTOS_STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  function compressProgressPhotoFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxSide = 900;
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        };
        img.onerror = () => reject(new Error('Imagen no válida'));
        img.src = String(reader.result);
      };
      reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
      reader.readAsDataURL(file);
    });
  }

  async function loadProgressPhotos() {
    try {
      progressPhotosCache = await getAllProgressPhotos();
    } catch (_err) {
      progressPhotosCache = [];
    }
    if (document.getElementById('photos-grid')) renderPhotosSection();
  }

  function renderPhotosSection() {
    const gridEl = document.getElementById('photos-grid');
    const countEl = document.getElementById('photos-count-label');
    const cmpBtn = document.getElementById('btn-compare-photos');
    if (!gridEl) return;

    const total = progressPhotosCache.length;
    if (countEl) countEl.textContent = `${total} ${total === 1 ? 'foto guardada' : 'fotos guardadas'}`;
    if (cmpBtn) cmpBtn.hidden = total < 2;

    if (!total) {
      gridEl.innerHTML = `<div class="empty-state"><strong>Sin fotos de progreso</strong>Guarda tus avances de forma local y privada con "+ Subir foto".</div>`;
      return;
    }

    gridEl.innerHTML = progressPhotosCache.map((p) => {
      const wText = Number.isFinite(p.weightKg) && p.weightKg > 0 ? formatWeight(p.weightKg) : '';
      return `
        <button type="button" class="photo-thumb-card" data-view-photo="${escapeHtml(p.id)}" aria-label="Ver foto del ${escapeHtml(formatDateMedium(p.date))}">
          <img class="photo-thumb-img" src="${escapeHtml(p.dataUrl)}" alt="Foto de progreso ${escapeHtml(p.date)}" loading="lazy">
          <span class="photo-thumb-overlay">
            <span class="photo-thumb-date">${escapeHtml(formatDateShort(p.date))}</span>
            ${wText ? `<span class="photo-thumb-weight">${escapeHtml(wText)}</span>` : ''}
          </span>
        </button>
      `;
    }).join('');
  }

  function openPhotoUploadModal() {
    pendingPhotoDataUrl = '';
    const form = document.getElementById('form-photo-upload');
    if (form) form.reset();
    document.getElementById('photo-file-input').value = '';
    document.getElementById('photo-dropzone-empty').hidden = false;
    const prev = document.getElementById('photo-upload-preview');
    prev.hidden = true;
    prev.src = '';
    document.getElementById('photo-upload-date').value = toLocalISODate();
    document.getElementById('photo-upload-weight-label').textContent = `Peso opcional (${unitLabel()})`;
    document.getElementById('photo-upload-weight').value = state.profile.weightKg
      ? formatWeight(state.profile.weightKg, false)
      : '';
    document.getElementById('photo-upload-note').value = '';
    openDialog('modal-photo-upload');
  }

  function openPhotoViewerModal(photoId) {
    const photo = progressPhotosCache.find((p) => p.id === photoId);
    if (!photo) return;
    activeViewerPhotoId = photo.id;
    document.getElementById('modal-photo-viewer-title').textContent = formatDateLong(photo.date);
    document.getElementById('photo-viewer-img').src = photo.dataUrl;
    const hasW = Number.isFinite(photo.weightKg) && photo.weightKg > 0;
    const pills = [];
    pills.push(`<span class="mini-pill">${escapeHtml(formatDateMedium(photo.date))}</span>`);
    if (hasW) pills.push(`<span class="mini-pill">${escapeHtml(formatWeight(photo.weightKg))}</span>`);
    document.getElementById('photo-viewer-meta').innerHTML = `
      <div class="photo-viewer-pills">${pills.join('')}</div>
      ${photo.note ? `<p class="photo-viewer-note">${escapeHtml(photo.note)}</p>` : ''}
    `;
    openDialog('modal-photo-viewer');
  }

  function populateCompareSelects(resetDefaults = true) {
    const s1 = document.getElementById('compare-photo-1');
    const s2 = document.getElementById('compare-photo-2');
    if (!s1 || !s2) return;
    const prev1 = s1.value;
    const prev2 = s2.value;
    const chronological = [...progressPhotosCache].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return (a.createdAt || 0) - (b.createdAt || 0);
    });
    const optsHtml = chronological.map((p) => {
      const wPart = Number.isFinite(p.weightKg) && p.weightKg > 0 ? ` · ${formatWeight(p.weightKg)}` : '';
      return `<option value="${escapeHtml(p.id)}">${escapeHtml(formatDateMedium(p.date))}${escapeHtml(wPart)}</option>`;
    }).join('');
    s1.innerHTML = optsHtml;
    s2.innerHTML = optsHtml;

    if (resetDefaults || !chronological.some((p) => p.id === prev1)) {
      s1.value = chronological[0]?.id || '';
    } else {
      s1.value = prev1;
    }
    if (resetDefaults || !chronological.some((p) => p.id === prev2)) {
      s2.value = chronological[chronological.length - 1]?.id || '';
    } else {
      s2.value = prev2;
    }
    syncCustomSelect(s1);
    syncCustomSelect(s2);
  }

  function renderPhotoCompareContent() {
    const s1 = document.getElementById('compare-photo-1');
    const s2 = document.getElementById('compare-photo-2');
    const sumEl = document.getElementById('compare-summary');
    const gridEl = document.getElementById('compare-grid');
    if (!s1 || !s2 || !sumEl || !gridEl) return;
    const p1 = progressPhotosCache.find((p) => p.id === s1.value);
    const p2 = progressPhotosCache.find((p) => p.id === s2.value);
    if (!p1 || !p2) {
      sumEl.innerHTML = '';
      gridEl.innerHTML = '';
      return;
    }
    const d1 = parseISODate(p1.date);
    const d2 = parseISODate(p2.date);
    const diffDays = Math.abs(Math.round((d2 - d1) / 86400000));
    const daysText = diffDays === 0 ? 'Mismo día' : `${diffDays} ${diffDays === 1 ? 'día' : 'días'} de diferencia`;

    let weightDiffHtml = '';
    if (Number.isFinite(p1.weightKg) && p1.weightKg > 0 && Number.isFinite(p2.weightKg) && p2.weightKg > 0) {
      const diffKg = p2.weightKg - p1.weightKg;
      const diffDisplay = Math.abs(toDisplayWeight(diffKg));
      const sign = diffKg > 0.01 ? '+' : (diffKg < -0.01 ? '-' : '');
      weightDiffHtml = `<span>·</span><span class="compare-summary-accent">${sign}${fmtNum(diffDisplay, 1)} ${unitLabel()}</span>`;
    }
    sumEl.innerHTML = `<span>${escapeHtml(daysText)}</span>${weightDiffHtml}`;

    const renderPane = (photo, badgeLabel, isAfter) => `
      <div class="compare-pane">
        <div class="compare-img-wrap">
          <img class="compare-img" src="${escapeHtml(photo.dataUrl)}" alt="${escapeHtml(badgeLabel)}">
          <span class="compare-badge ${isAfter ? 'is-after' : ''}">${escapeHtml(badgeLabel)}</span>
        </div>
        <div class="compare-meta">
          <strong>${escapeHtml(formatDateMedium(photo.date))}</strong>
          <span>${Number.isFinite(photo.weightKg) && photo.weightKg > 0 ? escapeHtml(formatWeight(photo.weightKg)) : 'Sin peso'}</span>
          ${photo.note ? `<span class="muted-text" style="font-size:0.7rem;">${escapeHtml(photo.note)}</span>` : ''}
        </div>
      </div>
    `;
    gridEl.innerHTML = `${renderPane(p1, 'Antes', false)}${renderPane(p2, 'Después', true)}`;
  }

  function openPhotoCompareModal() {
    if (progressPhotosCache.length < 2) return;
    populateCompareSelects(true);
    renderPhotoCompareContent();
    openDialog('modal-photo-compare');
  }

  function setProgressSubTab(tabName) {
    const valid = ['fuerza', 'cuerpo', 'energia'];
    activeProgressTab = valid.includes(tabName) ? tabName : 'fuerza';
    document.querySelectorAll('[data-prog-tab]').forEach((btn) => {
      const isAct = btn.dataset.progTab === activeProgressTab;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-selected', String(isAct));
    });
    const pFuerza = document.getElementById('prog-panel-fuerza');
    const pCuerpo = document.getElementById('prog-panel-cuerpo');
    const pEnergia = document.getElementById('prog-panel-energia');
    if (pFuerza) pFuerza.hidden = activeProgressTab !== 'fuerza';
    if (pCuerpo) pCuerpo.hidden = activeProgressTab !== 'cuerpo';
    if (pEnergia) pEnergia.hidden = activeProgressTab !== 'energia';
    const unitSwitch = document.getElementById('progress-unit-switch');
    if (unitSwitch) unitSwitch.hidden = activeProgressTab !== 'fuerza';
    saveNavState();
  }

  function renderProgressView() {
    setProgressSubTab(activeProgressTab);
    document.getElementById('metric-weight').classList.toggle('is-active', progressMetric === 'weight');
    document.getElementById('metric-weight').setAttribute('aria-pressed', String(progressMetric === 'weight'));
    document.getElementById('metric-volume').classList.toggle('is-active', progressMetric === 'volume');
    document.getElementById('metric-volume').setAttribute('aria-pressed', String(progressMetric === 'volume'));
    document.getElementById('volume-note').hidden = progressMetric !== 'volume';

    getExerciseSelectOptions(progressSearchTerm);
    const { points, prs, hasAnyUnilateral } = getExerciseHistoryData(selectedProgressExerciseId);
    renderProgressChart(points, hasAnyUnilateral);
    renderPrCard(prs);
    renderWeeklyEnergyCard();
    renderMuscleRecoveryCard();
    renderPhotosSection();
    renderHistoryList();
  }

  function renderHistoryList() {
    const listEl = document.getElementById('history-list');
    const countEl = document.getElementById('history-count');
    const moreBtn = document.getElementById('btn-history-more');

    const sorted = [...state.sessions].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return (a.createdAt || 0) - (b.createdAt || 0);
    });

    // Agrupar todas las sesiones de la misma fecha en UNA sola tarjeta por día
    const dayMap = new Map();
    for (const ses of sorted) {
      let dayObj = dayMap.get(ses.date);
      if (!dayObj) {
        dayObj = { date: ses.date, sessions: [], entries: [] };
        dayMap.set(ses.date, dayObj);
      }
      dayObj.sessions.push(ses);
      for (const en of ses.entries) dayObj.entries.push(en);
    }

    const groupedDays = Array.from(dayMap.values()).sort((a, b) => b.date.localeCompare(a.date));

    countEl.textContent = String(groupedDays.length);
    if (!groupedDays.length) {
      moreBtn.hidden = true;
      listEl.innerHTML = '<div class="empty-state"><strong>Sin sesiones guardadas</strong>Cuando guardes un entrenamiento aparecerá aquí.</div>';
      return;
    }

    const slice = groupedDays.slice(0, historyLimit);
    moreBtn.hidden = groupedDays.length <= historyLimit;

    let lastMonth = '';
    let html = '';

    for (const dayObj of slice) {
      const mKey = dayObj.date.slice(0, 7);
      if (mKey !== lastMonth) {
        lastMonth = mKey;
        html += `<h4 class="history-month-title">${escapeHtml(formatMonthYear(dayObj.date))}</h4>`;
      }

      const d = parseISODate(dayObj.date);
      // Agrupar entradas por grupo muscular y combinar series de un mismo ejercicio
      const groupBuckets = new Map();
      let totalSets = 0;
      let totalVolKg = 0;
      let totalUniqueExercises = 0;

      for (const en of dayObj.entries) {
        const gName = en.groupName || 'General';
        let gBucket = groupBuckets.get(gName);
        if (!gBucket) {
          gBucket = { groupName: gName, exMap: new Map(), setsCount: 0 };
          groupBuckets.set(gName, gBucket);
        }
        const exKey = en.exerciseId || normalizeText(en.exerciseName);
        let exAgg = gBucket.exMap.get(exKey);
        if (!exAgg) {
          exAgg = { exerciseName: en.exerciseName, sets: [] };
          gBucket.exMap.set(exKey, exAgg);
          totalUniqueExercises += 1;
        }
        for (const st of en.sets) {
          exAgg.sets.push(st);
          gBucket.setsCount += 1;
          totalSets += 1;
          totalVolKg += computeSavedSetVolumeKg(st);
        }
      }

      const groupNames = Array.from(groupBuckets.keys());
      const groupsDetailHtml = Array.from(groupBuckets.values()).map((gb) => {
        const exRows = Array.from(gb.exMap.values()).map((exAgg) => {
          const summary = exAgg.sets.map((st) => formatSavedSetText(st)).join(', ');
          return `<li><div class="history-entry-main"><strong>${escapeHtml(exAgg.exerciseName)}</strong><span>${escapeHtml(summary)}</span></div>${renderSetNotesHtml(exAgg.sets)}</li>`;
        }).join('');
        return `
          <div class="history-group-block">
            <div class="history-group-head">
              <strong>${escapeHtml(gb.groupName)}</strong>
              <span>${gb.setsCount} ${gb.setsCount === 1 ? 'serie' : 'series'}</span>
            </div>
            <ul class="history-entries">${exRows}</ul>
          </div>
        `;
      }).join('');

      html += `
        <article class="history-card" data-history-date="${escapeHtml(dayObj.date)}">
          <div class="history-head">
            <div class="history-date-badge">
              <span class="history-date-day">${d.getDate()}</span>
              <span class="history-date-wd">${WEEKDAYS_SHORT_ES[d.getDay()]}</span>
            </div>
            <div class="history-info">
              <div class="history-tags">${groupNames.map((g) => `<span class="tag">${escapeHtml(g)}</span>`).join('')}</div>
              <p class="history-summary-line">${totalUniqueExercises} ejer · ${totalSets} series · ${formatVolume(totalVolKg)}</p>
            </div>
            <div class="card-corner-actions">
              <button type="button" class="icon-btn-tiny" data-action="edit-day" data-day-date="${escapeHtml(dayObj.date)}" aria-label="Editar día" title="Editar">${icon('edit', 16)}</button>
              <button type="button" class="icon-btn-tiny danger" data-action="delete-day" data-day-date="${escapeHtml(dayObj.date)}" aria-label="Borrar día" title="Borrar">${icon('trash', 16)}</button>
            </div>
          </div>
          <details class="history-details">
            <summary>Ver detalle</summary>
            <div class="history-groups-stack">${groupsDetailHtml}</div>
          </details>
        </article>
      `;
    }

    listEl.innerHTML = html;
  }

  function mapSetToEditable(st) {
    if (st.unilateral) {
      return {
        unilateral: true,
        weightLeftDisplay: formatWeight(st.weightLeft || 0, false),
        repsLeft: st.repsLeft !== '' && st.repsLeft !== null && st.repsLeft !== undefined ? String(st.repsLeft) : '',
        rirLeft: st.rirLeft !== '' && st.rirLeft !== null && st.rirLeft !== undefined ? String(st.rirLeft) : '',
        weightRightDisplay: formatWeight(st.weightRight || 0, false),
        repsRight: st.repsRight !== '' && st.repsRight !== null && st.repsRight !== undefined ? String(st.repsRight) : '',
        rirRight: st.rirRight !== '' && st.rirRight !== null && st.rirRight !== undefined ? String(st.rirRight) : '',
        note: String(st.note || '').trim(),
        done: true
      };
    }
    return {
      weightDisplay: formatWeight(st.weight, false),
      reps: st.reps !== '' && st.reps !== null && st.reps !== undefined ? String(st.reps) : '',
      rir: st.rir !== '' && st.rir !== null && st.rir !== undefined ? String(st.rir) : '',
      note: String(st.note || '').trim(),
      done: true
    };
  }

  function openEditDayModal(dateStr) {
    const daySessions = state.sessions
      .filter((s) => s.date === dateStr)
      .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    if (!daySessions.length) return;
    const mergedEntries = [];
    for (const s of daySessions) {
      for (const en of s.entries) {
        mergedEntries.push({
          ...en,
          sets: en.sets.map(mapSetToEditable)
        });
      }
    }
    editingSessionCopy = {
      mode: 'day',
      id: daySessions[0].id,
      sessionIds: daySessions.map((s) => s.id),
      originalDate: dateStr,
      date: dateStr,
      createdAt: daySessions[0].createdAt,
      completed: daySessions.some((s) => s.completed === true) || Boolean(state.completedWorkoutDates?.[dateStr]),
      entries: mergedEntries
    };
    document.getElementById('modal-session-title').textContent = 'Editar día';
    document.getElementById('edit-session-id').value = daySessions[0].id;
    document.getElementById('edit-session-date').value = dateStr;
    renderEditSessionEntries();
    openDialog('modal-session');
  }

  function openEditSessionModal(sessionId) {
    const ses = state.sessions.find((s) => s.id === sessionId);
    if (!ses) return;
    editingSessionCopy = {
      mode: 'session',
      id: ses.id,
      originalDate: ses.date,
      date: ses.date,
      createdAt: ses.createdAt,
      completed: ses.completed,
      entries: ses.entries.map((en) => ({
        ...en,
        sets: en.sets.map(mapSetToEditable)
      }))
    };
    document.getElementById('modal-session-title').textContent = 'Editar sesión';
    document.getElementById('edit-session-id').value = ses.id;
    document.getElementById('edit-session-date').value = ses.date;
    renderEditSessionEntries();
    openDialog('modal-session');
  }

  function renderEditSessionEntries() {
    const container = document.getElementById('edit-session-entries');
    if (!editingSessionCopy || !editingSessionCopy.entries.length) {
      container.innerHTML = '<div class="empty-state">Sin ejercicios restantes en esta sesión.</div>';
      return;
    }
    const u = unitLabel().toUpperCase();
    container.innerHTML = editingSessionCopy.entries.map((en, eIdx) => {
      const hasUni = en.sets.some((st) => st.unilateral);
      return `
      <div class="edit-entry-box">
        <div class="edit-entry-head">
          <strong>${escapeHtml(en.exerciseName)}${hasUni ? ' <span class="unilateral-tag">Unilateral</span>' : ''}</strong>
          <button type="button" class="text-action-btn" style="color:var(--danger);" data-action="edit-remove-entry" data-eidx="${eIdx}">Quitar</button>
        </div>
        ${!hasUni ? `<div class="edit-set-grid" style="font-size:0.66rem;color:var(--text-muted);text-align:center;">
          <span>#</span><span>${u}</span><span>REPS</span><span>RIR</span><span></span>
        </div>` : ''}
        ${en.sets.map((st, sIdx) => {
          if (st.unilateral) {
            return `
              <div class="edit-uni-wrap">
                <div class="edit-uni-head">
                  <span>Serie ${sIdx + 1}</span>
                  <button type="button" class="icon-btn-tiny danger" data-action="edit-remove-set" data-eidx="${eIdx}" data-sidx="${sIdx}" aria-label="Quitar serie">${icon('close', 15)}</button>
                </div>
                <div class="edit-uni-grid" style="font-size:0.62rem;color:var(--text-muted);text-align:center;">
                  <span></span><span>${u}</span><span>REPS</span><span>RIR</span>
                </div>
                <div class="edit-uni-grid">
                  <span class="uni-side-pill">Izq</span>
                  <input type="number" inputmode="decimal" step="0.5" min="0" class="input input-num" data-edit-field="weightLeftDisplay" data-eidx="${eIdx}" data-sidx="${sIdx}" value="${escapeHtml(st.weightLeftDisplay)}" placeholder="0">
                  <input type="number" inputmode="numeric" step="1" min="0" data-int class="input input-num" data-edit-field="repsLeft" data-eidx="${eIdx}" data-sidx="${sIdx}" value="${escapeHtml(st.repsLeft)}" placeholder="0">
                  <input type="number" inputmode="numeric" step="1" min="0" data-int class="input input-num" data-edit-field="rirLeft" data-eidx="${eIdx}" data-sidx="${sIdx}" value="${escapeHtml(st.rirLeft)}" placeholder="0">
                </div>
                <div class="edit-uni-grid">
                  <span class="uni-side-pill">Der</span>
                  <input type="number" inputmode="decimal" step="0.5" min="0" class="input input-num" data-edit-field="weightRightDisplay" data-eidx="${eIdx}" data-sidx="${sIdx}" value="${escapeHtml(st.weightRightDisplay)}" placeholder="0">
                  <input type="number" inputmode="numeric" step="1" min="0" data-int class="input input-num" data-edit-field="repsRight" data-eidx="${eIdx}" data-sidx="${sIdx}" value="${escapeHtml(st.repsRight)}" placeholder="0">
                  <input type="number" inputmode="numeric" step="1" min="0" data-int class="input input-num" data-edit-field="rirRight" data-eidx="${eIdx}" data-sidx="${sIdx}" value="${escapeHtml(st.rirRight)}" placeholder="0">
                </div>
                <input type="text" class="set-note-input edit-set-note-input" data-edit-field="note" data-eidx="${eIdx}" data-sidx="${sIdx}" value="${escapeHtml(st.note || '')}" placeholder="Nota serie ${sIdx + 1} (opcional)..." maxlength="120" aria-label="Nota serie ${sIdx + 1}">
              </div>
            `;
          }
          return `
            <div class="edit-set-grid">
              <span class="set-index">${sIdx + 1}</span>
              <input type="number" inputmode="decimal" step="0.5" min="0" class="input input-num" data-edit-field="weightDisplay" data-eidx="${eIdx}" data-sidx="${sIdx}" value="${escapeHtml(st.weightDisplay)}" placeholder="0">
              <input type="number" inputmode="numeric" step="1" min="0" data-int class="input input-num" data-edit-field="reps" data-eidx="${eIdx}" data-sidx="${sIdx}" value="${escapeHtml(st.reps)}" placeholder="0">
              <input type="number" inputmode="numeric" step="1" min="0" data-int class="input input-num" data-edit-field="rir" data-eidx="${eIdx}" data-sidx="${sIdx}" value="${escapeHtml(st.rir)}" placeholder="0">
              <button type="button" class="icon-btn-tiny danger" data-action="edit-remove-set" data-eidx="${eIdx}" data-sidx="${sIdx}" aria-label="Quitar serie">${icon('close', 15)}</button>
            </div>
            <div class="edit-set-note-row">
              <input type="text" class="set-note-input edit-set-note-input" data-edit-field="note" data-eidx="${eIdx}" data-sidx="${sIdx}" value="${escapeHtml(st.note || '')}" placeholder="Nota serie ${sIdx + 1} (opcional)..." maxlength="120" aria-label="Nota serie ${sIdx + 1}">
            </div>
          `;
        }).join('')}
      </div>
    `;
    }).join('');
  }

  // ==========================================================
  // PESTAÑA 4: NUTRICIÓN (sin kg | lb en la vista)
  // ==========================================================
  function getMealsForDate(dateStr) {
    return Array.isArray(state.mealsByDate[dateStr]) ? state.mealsByDate[dateStr] : [];
  }

  function computeDayNutritionTotals(dateStr) {
    return getMealsForDate(dateStr).reduce(
      (acc, m) => ({
        kcal: acc.kcal + (Number(m.kcal) || 0),
        protein: acc.protein + (Number(m.protein) || 0),
        carbs: acc.carbs + (Number(m.carbs) || 0),
        fat: acc.fat + (Number(m.fat) || 0)
      }),
      { kcal: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }

  function isKcalGoalMet(dateStr) {
    if (!getMealsForDate(dateStr).length) return false;
    const goal = state.nutritionGoal.kcal;
    if (goal <= 0) return false;
    const ratio = computeDayNutritionTotals(dateStr).kcal / goal;
    return ratio >= 0.85 && ratio <= 1.15;
  }

  function stemEsWord(word) {
    if (!word || word.length <= 3) return word;
    if (word.endsWith('ces') && word.length > 4) return `${word.slice(0, -3)}z`;
    if (word.endsWith('es') && word.length > 4 && /[lrndjz]$/.test(word.slice(0, -2))) {
      return word.slice(0, -2);
    }
    if (word.endsWith('s') && word.length > 3) return word.slice(0, -1);
    return word;
  }

  function matchesFoodQuery(food, rawQuery) {
    const q = normalizeText(rawQuery);
    if (!q) return true;
    const tokens = q.split(/\s+/).filter(Boolean);
    const aliasText = Array.isArray(food.aliases) ? food.aliases.join(' ') : '';
    const hay = normalizeText(`${food.name} ${aliasText}`);
    const hayStems = hay.split(/[\s,/()-]+/).filter(Boolean).map(stemEsWord);
    return tokens.every((tk) => {
      if (hay.includes(tk)) return true;
      const st = stemEsWord(tk);
      if (st.length >= 2 && hay.includes(st)) return true;
      return hayStems.some((w) => w.startsWith(st));
    });
  }

  async function loadFoodDatabase() {
    try {
      const resp = await fetch('./data/foods.json');
      if (!resp.ok) return;
      const data = await resp.json();
      if (!Array.isArray(data) || !data.length) return;
      loadedFoodDb = data
        .filter((f) => f && typeof f.id === 'string' && typeof f.name === 'string')
        .map((f) => ({
          id: f.id,
          name: f.name.trim(),
          base: f.base === 'unidad' ? 'unidad' : '100g',
          unitLabel: f.unitLabel || (f.base === 'unidad' ? 'unidad' : 'g'),
          kcal: Math.max(0, Number(f.kcal) || 0),
          p: Math.max(0, Number(f.p) || 0),
          c: Math.max(0, Number(f.c) || 0),
          f: Math.max(0, Number(f.f) || 0),
          aliases: Array.isArray(f.aliases) ? f.aliases.map((a) => String(a)) : []
        }));
      const searchEl = document.getElementById('food-search');
      if (document.getElementById('food-results')) {
        renderFoodResults(searchEl ? searchEl.value : '');
      }
    } catch (_err) {
      // Mantiene FALLBACK_FOOD_DB silenciosamente si falla lectura (p. ej. file://)
    }
  }

  function getAllFoods() {
    return [
      ...state.customFoods.map((f) => ({ ...f, isCustom: true })),
      ...loadedFoodDb.map((f) => ({ ...f, isCustom: false }))
    ];
  }

  function findFoodById(id) {
    return getAllFoods().find((f) => f.id === id)
      || onlineFoodResults.find((f) => f.id === id)
      || null;
  }

  function renderNutritionWeekStrip() {
    const strip = document.getElementById('nutrition-week-strip');
    const week = getMondayWeekDates(nutritionDate);
    strip.innerHTML = week.map((iso, i) => {
      const d = parseISODate(iso);
      const isActive = iso === nutritionDate;
      const hasFood = getMealsForDate(iso).length > 0;
      return `
        <button type="button" class="week-day-pill ${isActive ? 'is-active' : ''} ${hasFood ? 'has-food' : ''}" data-nutr-day="${iso}">
          <span class="wd-name">${WEEKDAYS_MON_SHORT[i]}</span>
          <span class="wd-num">${d.getDate()}</span>
          <span class="week-day-dot" aria-hidden="true"></span>
        </button>
      `;
    }).join('');
  }

  // Helper reutilizable para tarjetas/chips de macros con nombres completos
  function renderMacroChipsHtml({ kcal, protein, carbs, fat, kcalText = null, decimals = 1, compact = false }) {
    const kDisplay = kcalText !== null ? kcalText : `${fmtNum(kcal, 0)}`;
    const dMacro = compact ? 0 : decimals;
    return `
      <div class="macro-cards-grid ${compact ? 'is-compact' : ''}">
        <div class="macro-chip macro-chip-kcal">
          <span class="macro-chip-label">Calorías</span>
          <strong class="macro-chip-val">${escapeHtml(kDisplay)}</strong>
        </div>
        <div class="macro-chip macro-chip-protein">
          <span class="macro-chip-label">Proteína</span>
          <strong class="macro-chip-val">${fmtNum(protein, dMacro)} g</strong>
        </div>
        <div class="macro-chip macro-chip-carbs">
          <span class="macro-chip-label">Carbos</span>
          <strong class="macro-chip-val">${fmtNum(carbs, dMacro)} g</strong>
        </div>
        <div class="macro-chip macro-chip-fat">
          <span class="macro-chip-label">Grasas</span>
          <strong class="macro-chip-val">${fmtNum(fat, dMacro)} g</strong>
        </div>
      </div>
    `;
  }

  function renderOnlineFoodSection(rawQuery = '') {
    const wrap = document.getElementById('food-online-wrap');
    if (!wrap) return;
    const trimmed = String(rawQuery || '').trim();
    if (trimmed.length < 3) {
      wrap.hidden = true;
      wrap.innerHTML = '';
      if (onlineFoodResults.length || onlineFoodQuery || onlineFoodError) {
        onlineFoodResults = [];
        onlineFoodQuery = '';
        onlineFoodError = '';
      }
      return;
    }

    wrap.hidden = false;
    const qNorm = normalizeText(trimmed);
    const matchesCurrentQuery = onlineFoodQuery === qNorm;
    let bodyHtml = '';

    if (onlineFoodError && matchesCurrentQuery) {
      bodyHtml = `<p class="muted-text" style="padding:2px 2px 0;">${escapeHtml(onlineFoodError)}</p>`;
    } else if (matchesCurrentQuery && onlineFoodResults.length > 0) {
      bodyHtml = onlineFoodResults.map((f) => `
        <div class="food-item-row">
          <button type="button" class="food-item-btn" data-select-food="${escapeHtml(f.id)}">
            <span class="food-item-name">
              ${escapeHtml(f.name)}
              <span class="food-online-badge">Online</span>
            </span>
            <span class="food-item-meta">${fmtNum(f.kcal, 0)}\u00A0kcal · Prot.\u00A0${fmtNum(f.p, 1)}\u00A0g · Carbos\u00A0${fmtNum(f.c, 1)}\u00A0g · Grasas\u00A0${fmtNum(f.f, 1)}\u00A0g / 100\u00A0g</span>
          </button>
        </div>
      `).join('');
    } else if (matchesCurrentQuery && !onlineFoodLoading) {
      bodyHtml = '<p class="muted-text" style="padding:2px 2px 0;">Sin resultados válidos en Open Food Facts.</p>';
    }

    wrap.innerHTML = `
      <button type="button" class="btn-online-search" id="btn-search-online-food" ${onlineFoodLoading ? 'disabled' : ''}>
        ${icon('globe', 16)}
        <span>${onlineFoodLoading ? 'Buscando en Open Food Facts...' : 'Buscar en internet (Open Food Facts)'}</span>
      </button>
      ${bodyHtml}
    `;
  }

  async function searchOpenFoodFacts(rawQuery) {
    const trimmed = String(rawQuery || '').trim();
    if (trimmed.length < 3) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      onlineFoodQuery = normalizeText(trimmed);
      onlineFoodResults = [];
      onlineFoodError = 'Sin conexión a internet.';
      renderOnlineFoodSection(trimmed);
      showToast('Sin conexión a internet', true);
      return;
    }

    onlineFoodLoading = true;
    onlineFoodError = '';
    onlineFoodQuery = normalizeText(trimmed);
    onlineFoodResults = [];
    renderOnlineFoodSection(trimmed);

    const primaryUrl = `https://search.openfoodfacts.org/search?q=${encodeURIComponent(trimmed)}&langs=es&page_size=8&fields=product_name,brands,nutriments`;
    const fallbackUrl = `https://world.openfoodfacts.org/api/v2/search?search_terms=${encodeURIComponent(trimmed)}&page_size=8&fields=product_name,brands,nutriments`;

    const fetchWithTimeout = async (url) => {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timeoutId = controller ? setTimeout(() => controller.abort(), 8000) : null;
      try {
        const resp = await fetch(url, controller ? { signal: controller.signal } : undefined);
        if (!resp.ok) throw new Error('HTTP error');
        return await resp.json();
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
      }
    };

    try {
      let json;
      let products = [];
      try {
        json = await fetchWithTimeout(primaryUrl);
        products = Array.isArray(json?.hits) ? json.hits : (Array.isArray(json?.products) ? json.products : []);
      } catch (_firstErr) {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) throw _firstErr;
        // Respaldo automático al API v2 de Open Food Facts
        json = await fetchWithTimeout(fallbackUrl);
        products = Array.isArray(json?.products) ? json.products : (Array.isArray(json?.hits) ? json.hits : []);
      }
      const seen = new Set();

      onlineFoodResults = products.map((prod, idx) => {
        const rawName = (prod.product_name_es || prod.product_name || '').trim();
        if (!rawName) return null;
        const n = prod.nutriments || {};
        let kcal = Number(n['energy-kcal_100g']);
        if (!Number.isFinite(kcal) || kcal < 0) kcal = Number(n['energy-kcal']);
        if (!Number.isFinite(kcal) || kcal < 0) {
          const kj = Number(n.energy_100g);
          if (Number.isFinite(kj) && kj >= 0) kcal = kj / 4.184;
        }
        const p = Number(n.proteins_100g);
        const c = Number(n.carbohydrates_100g);
        const f = Number(n.fat_100g);
        if (!Number.isFinite(kcal) || kcal <= 0 || kcal > 1000) return null;
        const safeP = Number.isFinite(p) && p >= 0 && p <= 100 ? p : 0;
        const safeC = Number.isFinite(c) && c >= 0 && c <= 100 ? c : 0;
        const safeF = Number.isFinite(f) && f >= 0 && f <= 100 ? f : 0;
        const rawBrands = Array.isArray(prod.brands) ? prod.brands.join(',') : String(prod.brands || '');
        const brand = rawBrands
          .split(',')
          .map((b) => b.replace(/^[a-z]{2,3}:/i, '').trim())
          .find((b) => b.length > 0 && /[a-z0-9]/i.test(b)) || '';
        const label = brand ? `${rawName} (${brand})` : rawName;
        const key = normalizeText(label);
        if (seen.has(key)) return null;
        seen.add(key);
        return {
          id: `off_${prod.code || idx}_${idx}`,
          name: label.slice(0, 60),
          base: '100g',
          unitLabel: 'g',
          kcal: Math.round(kcal),
          p: Number(safeP.toFixed(1)),
          c: Number(safeC.toFixed(1)),
          f: Number(safeF.toFixed(1)),
          isCustom: false,
          isOnline: true
        };
      }).filter(Boolean).slice(0, 8);
    } catch (_err) {
      onlineFoodResults = [];
      const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
      const errMsg = isOffline
        ? 'Sin conexión a internet'
        : 'El buscador tardó demasiado en responder. Intenta de nuevo.';
      onlineFoodError = errMsg;
      showToast(errMsg, true);
    } finally {
      onlineFoodLoading = false;
      renderOnlineFoodSection(document.getElementById('food-search')?.value || trimmed);
    }
  }

  function renderFoodResults(query = '') {
    const q = normalizeText(query);
    const listEl = document.getElementById('food-results');
    const matched = getAllFoods().filter((f) => matchesFoodQuery(f, query));
    if (q) {
      matched.sort((a, b) => {
        const aStarts = normalizeText(a.name).startsWith(q) ? 0 : 1;
        const bStarts = normalizeText(b.name).startsWith(q) ? 0 : 1;
        return aStarts - bStarts;
      });
    }
    const filtered = matched.slice(0, 12);

    if (!filtered.length) {
      listEl.innerHTML = '<p class="muted-text" style="padding:6px 2px;">Sin resultados locales. Usa "+ Alimento propio" o busca en internet.</p>';
      renderOnlineFoodSection(query);
      return;
    }

    listEl.innerHTML = filtered.map((f) => {
      const baseText = f.base === '100g' ? `100\u00A0${f.unitLabel}` : `1\u00A0${f.unitLabel}`;
      return `
        <div class="food-item-row">
          <button type="button" class="food-item-btn" data-select-food="${escapeHtml(f.id)}">
            <span class="food-item-name">
              ${escapeHtml(f.name)}
              ${f.isCustom ? '<span class="food-custom-badge">Propio</span>' : ''}
            </span>
            <span class="food-item-meta">${fmtNum(f.kcal, 0)}\u00A0kcal · Prot.\u00A0${fmtNum(f.p, 1)}\u00A0g · Carbos\u00A0${fmtNum(f.c, 1)}\u00A0g · Grasas\u00A0${fmtNum(f.f, 1)}\u00A0g / ${escapeHtml(baseText)}</span>
          </button>
          ${f.isCustom ? `<button type="button" class="icon-btn-tiny danger" data-delete-custom-food="${escapeHtml(f.id)}" aria-label="Eliminar ${escapeHtml(f.name)}">${icon('trash', 15)}</button>` : ''}
        </div>
      `;
    }).join('');
    renderOnlineFoodSection(query);
  }

  function pluralizeUnitLabel(unitLabel, qty) {
    const raw = String(unitLabel || 'unidad').trim();
    const low = raw.toLowerCase();
    if (low === 'g' || low === 'ml') return raw;
    const isSingular = Math.abs(Number(qty) - 1) < 1e-6;
    if (isSingular) return raw;
    if (low === 'unidad') return 'unidades';
    if (low === 'porción' || low === 'porcion') return 'porciones';
    if (low === 'plato') return 'platos';
    if (low === 'rebanada') return 'rebanadas';
    if (low === 'scoop') return 'scoops';
    if (low === 'vaso') return 'vasos';
    if (low === 'taza') return 'tazas';
    if (low === 'cucharada') return 'cucharadas';
    if (low === 'filete') return 'filetes';
    if (low === 'galleta') return 'galletas';
    if (low === 'tortilla') return 'tortillas';
    if (low.endsWith('s')) return raw;
    if (/[aeiouáéíóú]$/.test(low)) return `${raw}s`;
    return `${raw}es`;
  }

  function getFoodGramsPerUnit(food) {
    if (!food || food.base !== 'unidad') return 0;
    const g = Number(food.gramsPerUnit);
    return Number.isFinite(g) && g > 0 ? Math.round(g) : 0;
  }

  function getSmartPortionChips(food, mode = 'portion') {
    if (!food || food.base !== '100g') {
      const u = food?.unitLabel || 'unidad';
      const gpu = getFoodGramsPerUnit(food);
      if (mode === 'grams' && gpu > 0) {
        const gramChoices = gpu < 80 ? [30, 50, 100, 150] : [100, 150, 200, 250];
        return gramChoices.map((g) => ({ qty: g, label: `${g}g` }));
      }
      return [1, 2, 3].map((n) => ({ qty: n, label: `${n} ${pluralizeUnitLabel(u, n)}` }));
    }
    if (food.unitLabel === 'ml') {
      return [
        { qty: 125, label: '½ vaso (125ml)' },
        { qty: 250, label: '1 vaso (250ml)' },
        { qty: 240, label: '1 taza (240ml)' },
        { qty: 500, label: '500ml' }
      ];
    }
    const haystack = normalizeText([food.name, ...(Array.isArray(food.aliases) ? food.aliases : [])].join(' '));
    if (/\b(aceite|mantequilla|margarina|miel|salsa|mayonesa|ketchup|mostaza|mermelada|crema de mani|crema de almendra|azucar|panela|aderezo|pesto|nutella|jarabe|sirop)\b/.test(haystack)) {
      return [
        { qty: 5, label: '1 cdta (5g)' },
        { qty: 15, label: '1 cda (15g)' },
        { qty: 30, label: '2 cdas (30g)' },
        { qty: 100, label: '100g' }
      ];
    }
    if (/\b(arroz|pasta|fideo|tallarin|espagueti|macarron|avena|quinua|quinoa|menestra|lenteja|frejol|frijol|garbanzo|arveja|habas|mote|cuscus|bulgur|polenta|granola|cereal|pure)\b/.test(haystack)) {
      return [
        { qty: 20, label: '1 cda (20g)' },
        { qty: 90, label: '½ taza (90g)' },
        { qty: 180, label: '1 taza (180g)' },
        { qty: 250, label: '1 plato (250g)' }
      ];
    }
    if (/\b(pollo|pechuga|muslo|pavo|carne|res|lomo|bistec|molida|cerdo|chancho|chuleta|pescado|atun|salmon|tilapia|corvina|albacora|merluza|sardina|trucha|camaron|marisco|jamon|tocino|chorizo|salchicha|tofu|tempeh|seitan)\b/.test(haystack)) {
      return [
        { qty: 120, label: '1 palma (120g)' },
        { qty: 150, label: '1 filete (150g)' },
        { qty: 200, label: '1 porción (200g)' },
        { qty: 100, label: '100g' }
      ];
    }
    return [
      { qty: 50, label: '50g' },
      { qty: 100, label: '100g' },
      { qty: 150, label: '150g' },
      { qty: 200, label: '200g' }
    ];
  }

  function renderSelectedFoodPanel(openSheet = false) {
    const panel = document.getElementById('food-selected');
    const titleEl = document.getElementById('modal-food-select-title');
    const dlg = document.getElementById('modal-food-select');
    const food = selectedFoodId ? findFoodById(selectedFoodId) : null;
    if (!food) {
      if (panel) panel.innerHTML = '';
      if (dlg && dlg.open) closeDialog(dlg);
      return;
    }
    const is100 = food.base === '100g';
    const gpu = getFoodGramsPerUnit(food);
    const hasGramsToggle = !is100 && gpu > 0;
    if (!hasGramsToggle) selectedFoodMode = 'portion';
    const isGramsMode = hasGramsToggle && selectedFoodMode === 'grams';
    const chips = getSmartPortionChips(food, selectedFoodMode);
    const defaultQty = is100 ? 100 : (isGramsMode ? gpu : 1);
    const qtyUnitDisplay = is100
      ? food.unitLabel
      : (isGramsMode ? 'g' : pluralizeUnitLabel(food.unitLabel, 1));

    if (titleEl) {
      const badge = food.isOnline
        ? ' <span class="food-online-badge">Online</span>'
        : (food.isCustom ? ' <span class="food-custom-badge">Propio</span>' : '');
      titleEl.innerHTML = `${escapeHtml(food.name)}${badge}`;
    }

    const modeBarHtml = hasGramsToggle ? `
      <div class="food-mode-bar">
        <div class="segmented" role="group" aria-label="Modo de cantidad">
          <button type="button" class="seg-btn ${!isGramsMode ? 'is-active' : ''}" data-food-mode="portion" aria-pressed="${!isGramsMode}">Porción</button>
          <button type="button" class="seg-btn ${isGramsMode ? 'is-active' : ''}" data-food-mode="grams" aria-pressed="${isGramsMode}">Gramos (g)</button>
        </div>
        <p class="food-grams-hint">1 ${escapeHtml(food.unitLabel)} ≈ ${gpu} g</p>
      </div>
    ` : '';

    panel.innerHTML = `
      ${modeBarHtml}
      <div class="qty-row">
        <div class="qty-label-group">
          <label class="field-label" for="food-qty-input">Cantidad (${escapeHtml(qtyUnitDisplay)})</label>
          <button type="button" class="rir-help-btn" id="btn-portion-guide" aria-label="Guía rápida sin balanza" title="¿Sin balanza?">?</button>
        </div>
        <input type="number" inputmode="decimal" step="any" min="0" id="food-qty-input" class="input input-num" placeholder="0" value="${defaultQty}">
      </div>
      <div class="qty-chips">
        ${chips.map((c) => `<button type="button" class="qty-chip" data-qty-chip="${c.qty}">${escapeHtml(c.label)}</button>`).join('')}
      </div>
      <div class="food-preview-pills" id="food-preview-pills"></div>
      <div class="food-sheet-checks">
        <label class="check-inline" for="food-save-fav">
          <input type="checkbox" id="food-save-fav">
          <span>Guardar en favoritos</span>
        </label>
        ${food.isOnline ? `<label class="check-inline" for="food-save-local">
          <input type="checkbox" id="food-save-local">
          <span>Guardar en mi base local</span>
        </label>` : ''}
      </div>
      <button type="button" class="btn btn-primary food-sheet-submit" id="btn-food-add-day">Añadir al día</button>
    `;
    updateSelectedFoodPreview();
    if (openSheet) openDialog('modal-food-select');
  }

  function computeSelectedFoodMacros() {
    const food = selectedFoodId ? findFoodById(selectedFoodId) : null;
    const qtyEl = document.getElementById('food-qty-input');
    if (!food || !qtyEl) return null;
    const qty = parseDecimal(qtyEl.value);
    if (!Number.isFinite(qty) || qty <= 0) return null;
    const gpu = getFoodGramsPerUnit(food);
    let factor;
    let effectiveUnit;
    if (food.base === '100g') {
      factor = qty / 100;
      effectiveUnit = food.unitLabel;
    } else if (selectedFoodMode === 'grams' && gpu > 0) {
      factor = qty / gpu;
      effectiveUnit = 'g';
    } else {
      factor = qty;
      effectiveUnit = pluralizeUnitLabel(food.unitLabel, qty);
    }
    return {
      food,
      qty,
      effectiveUnit,
      kcal: food.kcal * factor,
      protein: food.p * factor,
      carbs: food.c * factor,
      fat: food.f * factor
    };
  }

  function updateSelectedFoodPreview() {
    const el = document.getElementById('food-preview-pills');
    if (!el) return;
    const calc = computeSelectedFoodMacros();
    if (!calc) {
      el.innerHTML = '<span class="muted-text">Ingresa una cantidad mayor a 0.</span>';
      return;
    }
    el.innerHTML = renderMacroChipsHtml({
      kcal: calc.kcal,
      protein: calc.protein,
      carbs: calc.carbs,
      fat: calc.fat,
      kcalText: `${fmtNum(calc.kcal, 0)} kcal`,
      decimals: 1,
      compact: false
    });
  }

  function setNutritionSubTab(tabName) {
    const valid = ['hoy', 'anadir', 'favoritas'];
    activeNutritionTab = valid.includes(tabName) ? tabName : 'hoy';
    document.querySelectorAll('[data-nutr-tab]').forEach((btn) => {
      const isAct = btn.dataset.nutrTab === activeNutritionTab;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-selected', String(isAct));
    });
    const pHoy = document.getElementById('nutr-panel-hoy');
    const pAdd = document.getElementById('nutr-panel-anadir');
    const pFav = document.getElementById('nutr-panel-favoritas');
    if (pHoy) pHoy.hidden = activeNutritionTab !== 'hoy';
    if (pAdd) pAdd.hidden = activeNutritionTab !== 'anadir';
    if (pFav) pFav.hidden = activeNutritionTab !== 'favoritas';
    saveNavState();
  }

  function renderNutritionView() {
    document.getElementById('nutrition-date').value = nutritionDate;
    document.getElementById('nutrition-date-label').textContent = nutritionDate === toLocalISODate()
      ? `Hoy · ${formatDateShort(nutritionDate)}`
      : formatDateMedium(nutritionDate);

    renderNutritionWeekStrip();

    const goal = state.nutritionGoal;
    const totals = computeDayNutritionTotals(nutritionDate);
    const kcalPct = goal.kcal > 0 ? Math.round((totals.kcal / goal.kcal) * 100) : 0;
    const diff = goal.kcal - totals.kcal;
    let statusText = `Faltan ${fmtNum(Math.max(0, diff), 0)} kcal`;
    if (totals.kcal > 0 && kcalPct >= 90 && kcalPct <= 110) statusText = 'Meta calórica cumplida';
    else if (kcalPct > 110) statusText = `Excedente de ${fmtNum(Math.abs(diff), 0)} kcal`;

    document.getElementById('kcal-consumed').textContent = fmtNum(totals.kcal, 0);
    document.getElementById('kcal-target').textContent = `/ ${fmtNum(goal.kcal, 0)} kcal`;
    document.getElementById('kcal-percent').textContent = `${kcalPct}% de la meta`;
    document.getElementById('kcal-status-text').textContent = statusText;

    const circ = 2 * Math.PI * 58; // 364.42
    const ring = document.getElementById('kcal-ring-fill');
    ring.style.strokeDashoffset = String(circ * (1 - clamp(kcalPct, 0, 100) / 100));
    ring.classList.toggle('is-warn', kcalPct > 110 && kcalPct <= 120);
    ring.classList.toggle('is-over', kcalPct > 120);

    document.getElementById('macro-protein-val').textContent = `${fmtNum(totals.protein, 0)} / ${goal.protein} g`;
    document.getElementById('macro-carbs-val').textContent = `${fmtNum(totals.carbs, 0)} / ${goal.carbs} g`;
    document.getElementById('macro-fat-val').textContent = `${fmtNum(totals.fat, 0)} / ${goal.fat} g`;

    document.getElementById('bar-protein').style.width = `${goal.protein > 0 ? clamp((totals.protein / goal.protein) * 100, 0, 100) : 0}%`;
    document.getElementById('bar-carbs').style.width = `${goal.carbs > 0 ? clamp((totals.carbs / goal.carbs) * 100, 0, 100) : 0}%`;
    document.getElementById('bar-fat').style.width = `${goal.fat > 0 ? clamp((totals.fat / goal.fat) * 100, 0, 100) : 0}%`;

    // 4 bloques visuales claros SOLO en el resumen superior de Nutrición
    const topMacrosEl = document.getElementById('nutrition-top-macros');
    if (topMacrosEl) {
      topMacrosEl.innerHTML = renderMacroChipsHtml({
        kcal: totals.kcal,
        protein: totals.protein,
        carbs: totals.carbs,
        fat: totals.fat,
        kcalText: `${fmtNum(totals.kcal, 0)} kcal`,
        decimals: 0,
        compact: false
      });
    }

    renderFoodResults(document.getElementById('food-search').value);
    if (!selectedFoodId || !findFoodById(selectedFoodId)) {
      selectedFoodId = null;
      renderSelectedFoodPanel();
    }

    const meals = getMealsForDate(nutritionDate);
    document.getElementById('meals-count').textContent = String(meals.length);
    const hoyTabBtn = document.getElementById('nutr-tab-hoy');
    if (hoyTabBtn) hoyTabBtn.textContent = meals.length > 0 ? `Hoy (${meals.length})` : 'Hoy';

    const mealsEl = document.getElementById('meals-list');
    if (!meals.length) {
      mealsEl.innerHTML = '<div class="empty-state"><strong>Sin comidas registradas</strong>Usa la pestaña "Añadir" o "Favoritas" para sumar una comida.</div>';
    } else {
      mealsEl.innerHTML = meals.map((m) => {
        const portionTxt = (Number.isFinite(Number(m.qty)) && m.qtyUnit) ? `${fmtNum(Number(m.qty), 1)} ${m.qtyUnit}` : '';
        const metaParts = [portionTxt, m.time].filter(Boolean).join(' · ');
        const isFav = isMealFavorite(m);
        return `
          <article class="meal-card meal-card-compact">
            <div class="meal-compact-top">
              <div class="meal-info">
                <h4 class="meal-name">${escapeHtml(m.name)}</h4>
                ${metaParts ? `<span class="meal-meta-muted">${escapeHtml(metaParts)}</span>` : ''}
              </div>
              <div class="meal-actions">
                <button type="button" class="icon-btn-tiny btn-fav-meal${isFav ? ' is-favorited' : ''}" data-action="save-meal-fav" data-meal-id="${escapeHtml(m.id)}" title="${isFav ? 'Quitar de favoritos' : 'Guardar en favoritos'}" aria-label="${isFav ? 'Quitar de favoritos' : 'Guardar en favoritos'}" aria-pressed="${isFav}">${starIconSvg(isFav, 16)}</button>
                <button type="button" class="icon-btn-tiny" data-action="edit-meal" data-meal-id="${escapeHtml(m.id)}" title="Editar" aria-label="Editar ${escapeHtml(m.name)}">${icon('edit', 15)}</button>
                <button type="button" class="icon-btn-tiny danger" data-action="delete-meal" data-meal-id="${escapeHtml(m.id)}" title="Borrar" aria-label="Borrar ${escapeHtml(m.name)}">${icon('trash', 15)}</button>
              </div>
            </div>
            <p class="meal-compact-macros">
              <strong class="meal-kcal-accent">${fmtNum(m.kcal, 0)}\u00A0kcal</strong>
              <span aria-hidden="true">·</span>
              <span>Prot\u00A0${fmtNum(m.protein, 0)}\u00A0g · Carbos\u00A0${fmtNum(m.carbs, 0)}\u00A0g · Grasas\u00A0${fmtNum(m.fat, 0)}\u00A0g</span>
            </p>
          </article>
        `;
      }).join('');
    }

    const recipesEl = document.getElementById('recipes-list');
    if (recipesEl) {
      const recipes = Array.isArray(state.customRecipes) ? state.customRecipes : [];
      if (!recipes.length) {
        recipesEl.innerHTML = '<div class="empty-state"><strong>Sin recetas guardadas</strong>Usa "+ Armar plato / receta" para combinar ingredientes y guardarlos.</div>';
      } else {
        recipesEl.innerHTML = recipes.map((r) => {
          const ingSummary = r.ingredients.length
            ? r.ingredients.map((i) => i.name).join(', ')
            : 'Sin ingredientes';
          return `
            <article class="fav-card meal-card-compact">
              <div class="meal-compact-top">
                <div class="meal-info">
                  <h4 class="meal-name">${escapeHtml(r.name)}</h4>
                  <span class="recipe-card-ings">${r.ingredients.length} ing. · ${escapeHtml(ingSummary)}</span>
                </div>
                <div class="meal-actions">
                  <button type="button" class="btn btn-primary btn-xs" data-action="add-recipe-to-day" data-recipe-id="${escapeHtml(r.id)}">Añadir</button>
                  <button type="button" class="icon-btn-tiny" data-action="edit-recipe" data-recipe-id="${escapeHtml(r.id)}" aria-label="Editar ${escapeHtml(r.name)}">${icon('edit', 15)}</button>
                  <button type="button" class="icon-btn-tiny danger" data-action="delete-recipe" data-recipe-id="${escapeHtml(r.id)}" aria-label="Borrar ${escapeHtml(r.name)}">${icon('trash', 15)}</button>
                </div>
              </div>
              <p class="meal-compact-macros">
                <strong class="meal-kcal-accent">${fmtNum(r.kcal, 0)}\u00A0kcal</strong>
                <span aria-hidden="true">·</span>
                <span>Prot\u00A0${fmtNum(r.protein, 0)}\u00A0g · Carbos\u00A0${fmtNum(r.carbs, 0)}\u00A0g · Grasas\u00A0${fmtNum(r.fat, 0)}\u00A0g</span>
              </p>
            </article>
          `;
        }).join('');
      }
    }

    const favEl = document.getElementById('favorites-list');
    if (!state.favoriteMeals.length) {
      favEl.innerHTML = '<div class="empty-state"><strong>Sin comidas favoritas</strong>Guarda tus comidas frecuentes para sumarlas con un toque.</div>';
    } else {
      favEl.innerHTML = state.favoriteMeals.map((f) => `
        <article class="fav-card meal-card-compact">
          <div class="meal-compact-top">
            <div class="meal-info">
              <h4 class="meal-name">${escapeHtml(f.name)}</h4>
            </div>
            <div class="meal-actions">
              <button type="button" class="btn btn-primary btn-xs" data-action="add-fav-to-day" data-fav-id="${escapeHtml(f.id)}">Añadir</button>
              <button type="button" class="icon-btn-tiny" data-action="edit-fav" data-fav-id="${escapeHtml(f.id)}" aria-label="Editar ${escapeHtml(f.name)}">${icon('edit', 15)}</button>
              <button type="button" class="icon-btn-tiny danger" data-action="delete-fav" data-fav-id="${escapeHtml(f.id)}" aria-label="Borrar ${escapeHtml(f.name)}">${icon('trash', 15)}</button>
            </div>
          </div>
          <p class="meal-compact-macros">
            <strong class="meal-kcal-accent">${fmtNum(f.kcal, 0)}\u00A0kcal</strong>
            <span aria-hidden="true">·</span>
            <span>Prot\u00A0${fmtNum(f.protein, 0)}\u00A0g · Carbos\u00A0${fmtNum(f.carbs, 0)}\u00A0g · Grasas\u00A0${fmtNum(f.fat, 0)}\u00A0g</span>
          </p>
        </article>
      `).join('');
    }

    setNutritionSubTab(activeNutritionTab);
  }

  // -------------------- Armador de platos / recetas propias --------------------
  function computeRecipeTotals(ings) {
    return (Array.isArray(ings) ? ings : []).reduce((acc, i) => ({
      kcal: acc.kcal + (Number(i.kcal) || 0),
      protein: acc.protein + (Number(i.protein) || 0),
      carbs: acc.carbs + (Number(i.carbs) || 0),
      fat: acc.fat + (Number(i.fat) || 0)
    }), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
  }

  function renderRecipeIngResults(query = '') {
    const el = document.getElementById('recipe-ing-results');
    if (!el) return;
    const q = normalizeText(query);
    if (!q) {
      el.innerHTML = '';
      return;
    }
    const matched = getAllFoods().filter((f) => matchesFoodQuery(f, query));
    matched.sort((a, b) => {
      const aStarts = normalizeText(a.name).startsWith(q) ? 0 : 1;
      const bStarts = normalizeText(b.name).startsWith(q) ? 0 : 1;
      return aStarts - bStarts;
    });
    const list = matched.slice(0, 6);
    if (!list.length) {
      el.innerHTML = '<p class="muted-text" style="padding:4px 2px;">Sin coincidencias en tu base local.</p>';
      return;
    }
    el.innerHTML = list.map((f) => {
      const baseText = f.base === '100g' ? `100\u00A0${f.unitLabel}` : `1\u00A0${f.unitLabel}`;
      return `
        <button type="button" class="food-item-btn" data-recipe-pick-food="${escapeHtml(f.id)}">
          <span class="food-item-name">${escapeHtml(f.name)}</span>
          <span class="food-item-meta">${fmtNum(f.kcal, 0)}\u00A0kcal · Prot.\u00A0${fmtNum(f.p, 1)}\u00A0g · Carbos\u00A0${fmtNum(f.c, 1)}\u00A0g · Grasas\u00A0${fmtNum(f.f, 1)}\u00A0g / ${escapeHtml(baseText)}</span>
        </button>
      `;
    }).join('');
  }

  function computeRecipePickerCalc() {
    const food = recipePickerFoodId ? findFoodById(recipePickerFoodId) : null;
    const qtyEl = document.getElementById('recipe-ing-qty');
    if (!food || !qtyEl) return null;
    const qty = parseDecimal(qtyEl.value);
    if (!Number.isFinite(qty) || qty <= 0) return null;
    const gpu = getFoodGramsPerUnit(food);
    let factor;
    let qtyUnit;
    if (food.base === '100g') {
      factor = qty / 100;
      qtyUnit = food.unitLabel;
    } else if (recipePickerMode === 'grams' && gpu > 0) {
      factor = qty / gpu;
      qtyUnit = 'g';
    } else {
      factor = qty;
      qtyUnit = pluralizeUnitLabel(food.unitLabel, qty);
    }
    return {
      food,
      qty,
      qtyUnit,
      kcal: food.kcal * factor,
      protein: food.p * factor,
      carbs: food.c * factor,
      fat: food.f * factor
    };
  }

  function updateRecipePickerPreview() {
    const el = document.getElementById('recipe-picker-preview');
    if (!el) return;
    const calc = computeRecipePickerCalc();
    if (!calc) {
      el.textContent = 'Ingresa una cantidad mayor a 0.';
      return;
    }
    el.textContent = `${fmtNum(calc.kcal, 0)} kcal · Prot ${fmtNum(calc.protein, 1)} g · Carbos ${fmtNum(calc.carbs, 1)} g · Grasas ${fmtNum(calc.fat, 1)} g`;
  }

  function renderRecipeIngPicker() {
    const box = document.getElementById('recipe-ing-picker');
    const searchBlock = document.getElementById('recipe-search-block');
    if (!box) return;
    const food = recipePickerFoodId ? findFoodById(recipePickerFoodId) : null;
    if (!food) {
      box.hidden = true;
      box.innerHTML = '';
      if (searchBlock) searchBlock.hidden = false;
      return;
    }
    if (searchBlock) searchBlock.hidden = true;
    const is100 = food.base === '100g';
    const gpu = getFoodGramsPerUnit(food);
    const hasGramsToggle = !is100 && gpu > 0;
    if (!hasGramsToggle) recipePickerMode = 'portion';
    const isGramsMode = hasGramsToggle && recipePickerMode === 'grams';
    const chips = getSmartPortionChips(food, recipePickerMode);
    const defaultQty = is100 ? 100 : (isGramsMode ? gpu : 1);
    const unitDisplay = is100 ? food.unitLabel : (isGramsMode ? 'g' : pluralizeUnitLabel(food.unitLabel, 1));

    box.hidden = false;
    box.innerHTML = `
      <div class="recipe-picker-head">
        <h4 class="recipe-picker-name">${escapeHtml(food.name)}</h4>
        <button type="button" class="icon-btn-tiny" id="btn-recipe-picker-cancel" aria-label="Cancelar ingrediente">${icon('close', 16)}</button>
      </div>
      ${hasGramsToggle ? `
        <div class="food-mode-bar">
          <div class="segmented" role="group" aria-label="Modo de cantidad del ingrediente">
            <button type="button" class="seg-btn ${!isGramsMode ? 'is-active' : ''}" data-recipe-mode="portion" aria-pressed="${!isGramsMode}">Porción</button>
            <button type="button" class="seg-btn ${isGramsMode ? 'is-active' : ''}" data-recipe-mode="grams" aria-pressed="${isGramsMode}">Gramos (g)</button>
          </div>
          <p class="food-grams-hint">1 ${escapeHtml(food.unitLabel)} ≈ ${gpu} g</p>
        </div>
      ` : ''}
      <div class="qty-row">
        <label class="field-label" for="recipe-ing-qty">Cantidad (${escapeHtml(unitDisplay)})</label>
        <input type="number" inputmode="decimal" step="any" min="0" id="recipe-ing-qty" class="input input-num" placeholder="0" value="${defaultQty}">
      </div>
      <div class="qty-chips">
        ${chips.map((c) => `<button type="button" class="qty-chip" data-recipe-qty-chip="${c.qty}">${escapeHtml(c.label)}</button>`).join('')}
      </div>
      <span class="recipe-picker-preview" id="recipe-picker-preview"></span>
      <button type="button" class="btn btn-primary btn-sm btn-block" id="btn-recipe-add-ing">+ Agregar ingrediente</button>
    `;
    updateRecipePickerPreview();
  }

  function renderRecipeDraftListAndTotals() {
    const countEl = document.getElementById('recipe-ing-count');
    const listEl = document.getElementById('recipe-ing-list');
    const totalsEl = document.getElementById('recipe-totals');
    if (countEl) countEl.textContent = String(recipeDraftIngredients.length);
    if (listEl) {
      if (!recipeDraftIngredients.length) {
        listEl.innerHTML = '<p class="muted-text">Busca arriba y agrega los ingredientes de tu plato.</p>';
      } else {
        listEl.innerHTML = recipeDraftIngredients.map((ing, idx) => `
          <div class="recipe-ing-item">
            <div class="recipe-ing-info">
              <strong>${escapeHtml(ing.name)}</strong>
              <span>${fmtNum(ing.qty, 1)} ${escapeHtml(ing.qtyUnit)} · ${fmtNum(ing.kcal, 0)} kcal · P ${fmtNum(ing.protein, 1)}g · C ${fmtNum(ing.carbs, 1)}g · G ${fmtNum(ing.fat, 1)}g</span>
            </div>
            <button type="button" class="icon-btn-tiny danger" data-recipe-remove-idx="${idx}" aria-label="Quitar ${escapeHtml(ing.name)}">${icon('close', 16)}</button>
          </div>
        `).join('');
      }
    }
    if (totalsEl) {
      const t = computeRecipeTotals(recipeDraftIngredients);
      totalsEl.innerHTML = renderMacroChipsHtml({
        kcal: t.kcal,
        protein: t.protein,
        carbs: t.carbs,
        fat: t.fat,
        kcalText: `${fmtNum(t.kcal, 0)} kcal`,
        decimals: 1,
        compact: false
      });
    }
  }

  function openRecipeModal(recipeToEdit = null) {
    recipeEditId = recipeToEdit ? recipeToEdit.id : '';
    recipeDraftIngredients = recipeToEdit
      ? recipeToEdit.ingredients.map((i) => ({ ...i }))
      : [];
    recipePickerFoodId = null;
    recipePickerMode = 'portion';
    document.getElementById('modal-recipe-title').textContent = recipeToEdit ? 'Editar receta' : 'Armar plato / receta';
    document.getElementById('recipe-edit-id').value = recipeEditId;
    document.getElementById('recipe-name').value = recipeToEdit ? recipeToEdit.name : '';
    document.getElementById('recipe-ing-search').value = '';
    document.getElementById('recipe-save-check').checked = true;
    renderRecipeIngResults('');
    renderRecipeIngPicker();
    renderRecipeDraftListAndTotals();
    openDialog('modal-recipe');
  }

  function saveRecipeAction(addToDay) {
    const name = document.getElementById('recipe-name').value.trim().slice(0, 60);
    if (!name) {
      showToast('Escribe un nombre para tu plato', true);
      return;
    }
    if (!recipeDraftIngredients.length) {
      showToast('Agrega al menos un ingrediente', true);
      return;
    }
    const totals = computeRecipeTotals(recipeDraftIngredients);
    const shouldSaveRecipe = !addToDay || document.getElementById('recipe-save-check').checked;
    let savedMsg = 'Plato añadido al día';

    if (shouldSaveRecipe) {
      if (!Array.isArray(state.customRecipes)) state.customRecipes = [];
      const existingIdx = recipeEditId ? state.customRecipes.findIndex((r) => r.id === recipeEditId) : -1;
      const recipeObj = {
        id: existingIdx >= 0 ? state.customRecipes[existingIdx].id : uid('rec'),
        name,
        ingredients: recipeDraftIngredients.map((i) => ({ ...i })),
        kcal: Number(totals.kcal.toFixed(1)),
        protein: Number(totals.protein.toFixed(1)),
        carbs: Number(totals.carbs.toFixed(1)),
        fat: Number(totals.fat.toFixed(1))
      };
      if (existingIdx >= 0) state.customRecipes[existingIdx] = recipeObj;
      else state.customRecipes.push(recipeObj);
      saveState();
      savedMsg = addToDay ? 'Receta guardada y añadida al día' : (existingIdx >= 0 ? 'Receta actualizada' : 'Receta guardada');
    }

    if (addToDay) {
      addMealToDate(nutritionDate, {
        name,
        kcal: totals.kcal,
        protein: totals.protein,
        carbs: totals.carbs,
        fat: totals.fat
      });
    }

    closeDialog(document.getElementById('modal-recipe'));
    refreshAll();
    showToast(savedMsg);
  }

  function addMealToDate(dateStr, meal) {
    if (!state.mealsByDate[dateStr]) state.mealsByDate[dateStr] = [];
    const entry = {
      id: uid('meal'),
      name: meal.name.trim().slice(0, 60),
      kcal: Math.max(0, Number(meal.kcal) || 0),
      protein: Math.max(0, Number(meal.protein) || 0),
      carbs: Math.max(0, Number(meal.carbs) || 0),
      fat: Math.max(0, Number(meal.fat) || 0),
      time: getCurrentTimeHHMM()
    };
    if (meal.foodId) entry.foodId = meal.foodId;
    if (Number.isFinite(meal.qty)) entry.qty = meal.qty;
    if (meal.qtyUnit) entry.qtyUnit = meal.qtyUnit;
    state.mealsByDate[dateStr].push(entry);
    saveState();
  }

  function isMealFavorite(meal) {
    if (!meal || !meal.name) return false;
    const key = normalizeText(meal.name);
    return state.favoriteMeals.some((f) => normalizeText(f.name) === key);
  }

  function starIconSvg(filled, size = 16) {
    if (!filled) return icon('star', size);
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="#C8F53B" stroke="#C8F53B" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS.star}</svg>`;
  }

  function addFavoriteIfUnique(meal) {
    const exists = isMealFavorite(meal);
    if (exists) return false;
    state.favoriteMeals.push({
      id: uid('fav'),
      name: meal.name.trim().slice(0, 60),
      kcal: Math.max(0, Number(meal.kcal) || 0),
      protein: Math.max(0, Number(meal.protein) || 0),
      carbs: Math.max(0, Number(meal.carbs) || 0),
      fat: Math.max(0, Number(meal.fat) || 0)
    });
    saveState();
    return true;
  }

  function toggleMealFavorite(meal) {
    if (!meal || !meal.name) return false;
    const key = normalizeText(meal.name);
    const exists = state.favoriteMeals.some((f) => normalizeText(f.name) === key);
    if (exists) {
      state.favoriteMeals = state.favoriteMeals.filter((f) => normalizeText(f.name) !== key);
      saveState();
      return false;
    }
    return addFavoriteIfUnique(meal);
  }

  // Modal Comida / Nueva Favorita con autocompletador de alimentos
  function openMealModal(mode, item = null, dateStr = nutritionDate) {
    const title = document.getElementById('modal-meal-title');
    document.getElementById('meal-mode').value = mode;
    document.getElementById('meal-id').value = item ? item.id : '';
    document.getElementById('meal-date').value = dateStr;
    document.getElementById('meal-name').value = item ? item.name : '';
    document.getElementById('meal-kcal').value = item ? fmtNum(item.kcal, 0) : '';
    document.getElementById('meal-protein').value = item ? fmtNum(item.protein, 1) : '';
    document.getElementById('meal-carbs').value = item ? fmtNum(item.carbs, 1) : '';
    document.getElementById('meal-fat').value = item ? fmtNum(item.fat, 1) : '';

    mealAutoFoodId = null;
    document.getElementById('meal-food-search').value = '';
    document.getElementById('meal-food-suggestions').hidden = true;
    document.getElementById('meal-food-qty-row').hidden = true;
    document.getElementById('meal-autocomplete-wrap').hidden = mode !== 'new-fav';

    if (mode === 'edit-meal') title.textContent = 'Editar comida';
    if (mode === 'edit-fav') title.textContent = 'Editar favorita';
    if (mode === 'new-fav') title.textContent = 'Nueva favorita';

    openDialog('modal-meal');
  }

  function applyMealAutoFoodMacros() {
    const food = mealAutoFoodId ? findFoodById(mealAutoFoodId) : null;
    if (!food) return;
    const qty = parseDecimal(document.getElementById('meal-food-qty').value);
    if (!Number.isFinite(qty) || qty <= 0) return;
    const factor = food.base === '100g' ? qty / 100 : qty;
    document.getElementById('meal-name').value = `${food.name} (${fmtNum(qty, 1)} ${food.unitLabel})`;
    document.getElementById('meal-kcal').value = fmtNum(food.kcal * factor, 0);
    document.getElementById('meal-protein').value = fmtNum(food.p * factor, 1);
    document.getElementById('meal-carbs').value = fmtNum(food.c * factor, 1);
    document.getElementById('meal-fat').value = fmtNum(food.f * factor, 1);
  }

  // Calculadora IMC y Metas
  function openCalculatorModal() {
    syncUnitButtonsUI();
    document.getElementById('calc-weight').value = state.profile.weightKg ? formatWeight(state.profile.weightKg, false) : '';
    document.getElementById('calc-height').value = state.profile.heightCm ? String(state.profile.heightCm) : '';
    document.getElementById('calc-age').value = state.profile.age ? String(state.profile.age) : '';
    document.getElementById('calc-sex').value = state.profile.sex || 'h';
    document.getElementById('calc-activity').value = state.profile.activity || 'moderado';
    calcGoalType = state.profile.goalType || 'mantenimiento';

    document.querySelectorAll('[data-goal-type]').forEach((b) => {
      const active = b.dataset.goalType === calcGoalType;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });

    renderCalculatorResults();
    syncCustomSelect('calc-sex');
    syncCustomSelect('calc-activity');
    openDialog('modal-calculator');
  }

  function computeCalculatorData() {
    const wKg = fromDisplayWeight(document.getElementById('calc-weight').value);
    const heightCm = parseHeightCm(document.getElementById('calc-height').value);
    const age = parseDecimal(document.getElementById('calc-age').value);
    const sex = document.getElementById('calc-sex').value === 'm' ? 'm' : 'h';
    const activity = document.getElementById('calc-activity').value;
    const plan = calcNutritionPlan({ weightKg: wKg, heightCm, age, sex, activity, goalType: calcGoalType });
    if (!plan) return null;
    return { weightKg: wKg, heightCm, age: Math.round(age), sex, activity, ...plan };
  }

  function renderCalculatorResults() {
    const out = document.getElementById('calc-results');
    const data = computeCalculatorData();
    if (!data) {
      out.innerHTML = '<p class="muted-text">Ingresa peso, altura y edad para calcular tu IMC y meta sugerida.</p>';
      return;
    }
    const markerPct = clamp(((data.imc - 14) / 22) * 100, 2, 98);
    out.innerHTML = `
      <div class="card-row-header" style="margin-bottom:2px;">
        <strong>IMC: ${fmtNum(data.imc, 1)}</strong>
        <span class="mini-pill" style="color:${data.color}">${escapeHtml(data.cat)}</span>
      </div>
      <div class="imc-bar-wrap">
        <div class="imc-bar">
          <div class="imc-seg-low"></div>
          <div class="imc-seg-ok"></div>
          <div class="imc-seg-over"></div>
          <div class="imc-seg-obese"></div>
        </div>
        <div class="imc-marker" style="left:${markerPct}%"></div>
      </div>
      <div class="imc-legend"><span>Bajo</span><span>Normal</span><span>Sobrepeso</span><span>Obesidad</span></div>
      <p class="muted-text" style="margin-top:4px;">Mantenimiento: <strong>${data.maintenance} kcal/día</strong></p>
      ${renderMacroChipsHtml({ kcal: data.goal.kcal, protein: data.goal.protein, carbs: data.goal.carbs, fat: data.goal.fat, kcalText: `${data.goal.kcal} kcal`, decimals: 0, compact: true })}
    `;
  }

  // ==========================================================
  // PESTAÑA 5: CALENDARIO MINIMALISTA
  // ==========================================================
  function renderCalendarView() {
    document.getElementById('cal-month-title').textContent = `${MONTHS_ES[calMonth]} ${calYear}`;

    const firstDay = new Date(calYear, calMonth, 1);
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const offset = (firstDay.getDay() + 6) % 7;
    const todayISO = toLocalISODate();

    const gridEl = document.getElementById('cal-grid');
    let html = '';
    for (let i = 0; i < offset; i++) {
      html += '<div class="cal-cell is-empty" aria-hidden="true"></div>';
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const hasTraining = state.sessions.some((s) => s.date === iso)
        || (state.cardioSessions || []).some((c) => c.date === iso);
      const hasFood = getMealsForDate(iso).length > 0;
      const goalMet = isKcalGoalMet(iso);

      const classes = ['cal-cell'];
      if (iso === todayISO) classes.push('is-today');
      if (iso === selectedCalendarDate) classes.push('is-selected');

      html += `
        <button type="button" class="${classes.join(' ')}" data-cal-date="${iso}" aria-label="${escapeHtml(formatDateLong(iso))}">
          <span class="cal-num">${day}</span>
          <span class="cal-dots" aria-hidden="true">
            ${hasTraining ? '<i class="cal-dot dot-train"></i>' : ''}
            ${hasFood ? '<i class="cal-dot dot-food"></i>' : ''}
            ${goalMet ? '<i class="cal-dot dot-goal"></i>' : ''}
          </span>
        </button>
      `;
    }

    gridEl.innerHTML = html;
    renderCalendarDayDetail(selectedCalendarDate);
  }

  function renderCalendarDayDetail(iso) {
    const detailEl = document.getElementById('cal-day-detail');
    const daySessions = state.sessions.filter((s) => s.date === iso);
    const dayCardio = (state.cardioSessions || []).filter((c) => c.date === iso);
    const dayMeals = getMealsForDate(iso);
    const totals = computeDayNutritionTotals(iso);
    const goalMet = isKcalGoalMet(iso);
    const u = unitLabel();

    let trainingHtml = '';
    if (!daySessions.length && !dayCardio.length) {
      trainingHtml = '<p class="muted-text">No hubo entrenamiento guardado en esta fecha.</p>';
    } else {
      trainingHtml = daySessions.map((ses) => {
        const groups = [...new Set(ses.entries.map((e) => e.groupName || 'General'))];
        const volKg = ses.entries.reduce((acc, en) => acc + en.sets.reduce((sA, st) => sA + ((st.weight || 0) * (st.reps || 0)), 0), 0);
        return `
          <div class="day-session-card">
            <div class="day-session-top">
              <div class="history-tags">
                ${groups.map((g) => `<span class="tag">${escapeHtml(g)}</span>`).join('')}
                <span class="mini-pill">${formatVolume(volKg)}</span>
              </div>
              <div class="card-corner-actions">
                <button type="button" class="icon-btn-tiny" data-cal-edit-ses="${escapeHtml(ses.id)}" aria-label="Editar sesión" title="Editar">${icon('edit', 15)}</button>
                <button type="button" class="icon-btn-tiny danger" data-cal-del-ses="${escapeHtml(ses.id)}" aria-label="Borrar sesión" title="Borrar">${icon('trash', 15)}</button>
              </div>
            </div>
            ${ses.entries.map((en) => {
              const setsText = en.sets.map((st) => formatSavedSetText(st)).join(', ');
              return `<div class="day-entry-line"><strong>${escapeHtml(en.exerciseName)}</strong>${escapeHtml(setsText)}${renderSetNotesHtml(en.sets)}</div>`;
            }).join('')}
          </div>
        `;
      }).join('');

      if (dayCardio.length) {
        trainingHtml += dayCardio.map((c) => {
          const distText = c.distanceKm ? ` · ${fmtNum(c.distanceKm, 1)} km` : '';
          return `
            <div class="cardio-item-card is-compact">
              <div class="cardio-item-top">
                <div class="cardio-item-title-row">
                  <span class="tag">Cardio</span>
                  <span class="cardio-item-title">${escapeHtml(c.activityLabel || CARDIO_ACTIVITIES[c.activity]?.label || 'Cardio')}</span>
                  <span class="mini-pill">${escapeHtml(CARDIO_INTENSITY_LABELS[c.intensity] || 'Media')}</span>
                </div>
                <div class="inline-actions">
                  <button type="button" class="icon-btn-tiny" data-cal-edit-cardio="${escapeHtml(c.id)}" aria-label="Editar cardio" title="Editar">${icon('edit', 15)}</button>
                  <button type="button" class="icon-btn-tiny danger" data-cal-del-cardio="${escapeHtml(c.id)}" aria-label="Borrar cardio" title="Borrar">${icon('trash', 15)}</button>
                </div>
              </div>
              <div class="cardio-item-meta">
                <span>${c.minutes} min${distText}</span>
                <span>·</span>
                <span class="cardio-item-kcal">~${fmtNum(c.kcal, 0)} kcal</span>
              </div>
            </div>
          `;
        }).join('');
      }
    }

    let foodHtml = '';
    if (!dayMeals.length) {
      foodHtml = '<p class="muted-text">Sin comidas registradas en esta fecha.</p>';
    } else {
      const pct = state.nutritionGoal.kcal > 0 ? clamp((totals.kcal / state.nutritionGoal.kcal) * 100, 0, 100) : 0;
      foodHtml = `
        <div style="margin-bottom:8px;">
          ${renderMacroChipsHtml({ kcal: totals.kcal, protein: totals.protein, carbs: totals.carbs, fat: totals.fat, kcalText: `${fmtNum(totals.kcal, 0)}/${state.nutritionGoal.kcal}`, decimals: 0, compact: true })}
        </div>
        <div class="progress-track" style="margin-bottom:9px;">
          <div class="progress-fill fill-kcal" style="width:${pct}%"></div>
        </div>
        ${dayMeals.map((m) => `
          <div class="day-meal-row">
            <div class="meal-info">
              <strong style="font-size:0.84rem;display:block;">${escapeHtml(m.name)}</strong>
              <span class="muted-text" style="font-size:0.72rem;font-variant-numeric:tabular-nums;">${fmtNum(m.kcal, 0)} kcal · Prot. ${fmtNum(m.protein, 0)} g · Carbos ${fmtNum(m.carbs, 0)} g · Grasas ${fmtNum(m.fat, 0)} g</span>
            </div>
            <div class="card-corner-actions">
              <button type="button" class="icon-btn-tiny" data-cal-edit-meal="${escapeHtml(m.id)}" data-cal-meal-date="${iso}" aria-label="Editar ${escapeHtml(m.name)}">${icon('edit', 15)}</button>
              <button type="button" class="icon-btn-tiny danger" data-cal-del-meal="${escapeHtml(m.id)}" data-cal-meal-date="${iso}" aria-label="Borrar ${escapeHtml(m.name)}">${icon('trash', 15)}</button>
            </div>
          </div>
        `).join('')}
      `;
    }

    const trainItemsCount = daySessions.reduce((a, s) => a + s.entries.length, 0) + dayCardio.length;
    const foodItemsCount = dayMeals.length;

    detailEl.innerHTML = `
      <div class="day-detail-header">
        <div>
          <h3 class="day-detail-title">${escapeHtml(formatDateLong(iso))}</h3>
          <p class="muted-text">${daySessions.length} sesiones${dayCardio.length ? ` · ${dayCardio.length} cardio` : ''} · ${dayMeals.length} comidas</p>
        </div>
        <div class="inline-actions">
          <button type="button" class="btn btn-secondary btn-sm" data-jump="entrenar" data-date="${iso}">+ Entreno</button>
          <button type="button" class="btn btn-secondary btn-sm" data-jump="nutricion" data-date="${iso}">+ Comida</button>
        </div>
      </div>

      <div class="segmented segmented-2 cal-subtabs" role="tablist" aria-label="Detalle del día">
        <button type="button" class="seg-btn ${activeCalendarSubTab === 'entrenamiento' ? 'is-active' : ''}" role="tab" aria-selected="${activeCalendarSubTab === 'entrenamiento'}" data-cal-subtab="entrenamiento">Entrenamiento${trainItemsCount > 0 ? ` (${trainItemsCount})` : ''}</button>
        <button type="button" class="seg-btn ${activeCalendarSubTab === 'nutricion' ? 'is-active' : ''}" role="tab" aria-selected="${activeCalendarSubTab === 'nutricion'}" data-cal-subtab="nutricion">Nutrición${foodItemsCount > 0 ? ` (${foodItemsCount})` : ''}</button>
      </div>

      <div class="cal-subpanel" ${activeCalendarSubTab !== 'entrenamiento' ? 'hidden' : ''}>
        <div class="day-section-head">
          <h4>Entrenamiento</h4>
          <div class="unit-switch" role="group" aria-label="Unidad en calendario">
            <button type="button" class="unit-btn js-unit-btn ${u === 'kg' ? 'is-active' : ''}" data-unit="kg" aria-pressed="${u === 'kg'}">kg</button>
            <button type="button" class="unit-btn js-unit-btn ${u === 'lb' ? 'is-active' : ''}" data-unit="lb" aria-pressed="${u === 'lb'}">lb</button>
          </div>
        </div>
        ${trainingHtml}
      </div>

      <div class="cal-subpanel" ${activeCalendarSubTab !== 'nutricion' ? 'hidden' : ''}>
        <div class="day-section-head">
          <h4>Nutrición</h4>
        </div>
        ${foodHtml}
      </div>
    `;
  }

  // ==========================================================
  // RESPALDO (Exportar / Importar)
  // ==========================================================
  function exportBackupJSON() {
    const json = JSON.stringify(state, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fitwin-respaldo-${toLocalISODate()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Respaldo JSON exportado');
  }

  function importBackupJSON(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== 'object' || (!Array.isArray(parsed.groups) && !Array.isArray(parsed.sessions))) {
          showToast('Archivo de respaldo no válido', true);
          return;
        }
        askConfirm(
          'Importar respaldo',
          'Se reemplazarán los datos actuales por los del archivo JSON seleccionado (con migración automática si es v1 o v2).',
          () => {
            state = sanitizeState(migrateToV3(parsed));
            syncDraftDateToTodayIfClean();
            applyTheme(state.theme);
            saveState();
            closeDialog(document.getElementById('modal-profile'));
            refreshAll();
            showToast('Respaldo importado');
          },
          'Importar'
        );
      } catch (_err) {
        showToast('Error al leer el archivo JSON', true);
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  // ==========================================================
  // ENLACE GLOBAL DE EVENTOS
  // ==========================================================
  function bindEvents() {
    // Switches locales kg | lb y triggers de selector personalizado
    document.addEventListener('click', (e) => {
      const unitBtn = e.target.closest('.js-unit-btn');
      if (unitBtn && unitBtn.dataset.unit) {
        setGlobalUnit(unitBtn.dataset.unit);
        return;
      }
      const selTrigger = e.target.closest('.custom-select-trigger[data-select-for]');
      if (selTrigger) {
        openCustomSelectSheet(selTrigger.dataset.selectFor);
      }
    });

    // Bottom-sheet selector personalizado
    document.getElementById('cs-search-input').addEventListener('input', (e) => {
      renderCustomSelectOptions(e.target.value);
    });
    document.getElementById('cs-options').addEventListener('click', (e) => {
      const optBtn = e.target.closest('[data-cs-value]');
      if (!optBtn || optBtn.disabled || !activeCustomSelectId) return;
      const sel = document.getElementById(activeCustomSelectId);
      const nextVal = optBtn.dataset.csValue;
      const dlg = document.getElementById('modal-custom-select');
      closeDialog(dlg);
      if (!sel) return;
      const changed = sel.value !== nextVal;
      sel.value = nextVal;
      syncCustomSelect(sel);
      if (changed) sel.dispatchEvent(new Event('change', { bubbles: true }));
    });
    const csDlg = document.getElementById('modal-custom-select');
    if (csDlg) {
      csDlg.addEventListener('click', (e) => {
        if (e.target === csDlg) closeDialog(csDlg);
      });
    }

    // Cambiar frase motivacional al tocarla en Inicio
    document.getElementById('home-quote').addEventListener('click', cycleHomeQuote);

    // Encabezado
    document.getElementById('btn-theme').addEventListener('click', () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
      saveState();
    });

    document.getElementById('btn-profile').addEventListener('click', openProfileModal);

    // Navegación inferior (5 pestañas)
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Widgets de Inicio (Tu sesión de hoy, Hidratación, Último PR)
    document.getElementById('btn-home-start-session').addEventListener('click', () => {
      setTrainMode('fuerza');
      const info = getTodayRoutineSessionInfo(new Date());
      if (!info.isRest && !info.isCustom && info.matchedGroupIds.length > 0) {
        trainGroupFilter = 'hoy';
        state.draft.activeGroupId = info.matchedGroupIds[0];
        saveState();
      } else {
        trainGroupFilter = 'todos';
      }
      switchTab('entrenar');
      requestAnimationFrame(() => {
        const activeCard = document.querySelector('#groups-list .group-card.is-active');
        if (activeCard && typeof activeCard.scrollIntoView === 'function') {
          activeCard.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
      });
    });

    document.getElementById('btn-home-rest-cardio').addEventListener('click', () => {
      setTrainMode('cardio');
      switchTab('entrenar');
    });
    document.getElementById('btn-home-rest-train').addEventListener('click', () => {
      setTrainMode('fuerza');
      trainGroupFilter = 'todos';
      switchTab('entrenar');
    });

    document.getElementById('btn-water-plus').addEventListener('click', () => {
      const todayISO = toLocalISODate();
      if (!state.waterByDate) state.waterByDate = {};
      const prev = Math.max(0, Number(state.waterByDate[todayISO]) || 0);
      const goal = state.settings.waterGoalMl || 2500;
      const next = clamp(prev + 250, 0, 15000);
      state.waterByDate[todayISO] = next;
      saveState();
      renderHomeView();
      if (prev < goal && next >= goal) showToast('Meta de hidratación cumplida');
    });

    document.getElementById('btn-water-minus').addEventListener('click', () => {
      const todayISO = toLocalISODate();
      if (!state.waterByDate) state.waterByDate = {};
      const prev = Math.max(0, Number(state.waterByDate[todayISO]) || 0);
      const next = Math.max(0, prev - 250);
      if (next > 0) state.waterByDate[todayISO] = next;
      else delete state.waterByDate[todayISO];
      saveState();
      renderHomeView();
    });

    document.getElementById('btn-water-edit-goal').addEventListener('click', () => {
      const editor = document.getElementById('water-goal-editor');
      const btn = document.getElementById('btn-water-edit-goal');
      const open = editor.hidden;
      editor.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      if (open) {
        const inp = document.getElementById('water-goal-input');
        inp.value = String(state.settings.waterGoalMl || 2500);
        inp.focus();
      }
    });

    document.getElementById('btn-water-save-goal').addEventListener('click', () => {
      const val = parseDecimal(document.getElementById('water-goal-input').value);
      if (!Number.isFinite(val) || val < 500) {
        showToast('Ingresa una meta válida (mínimo 500 ml)', true);
        return;
      }
      state.settings.waterGoalMl = clamp(Math.round(val), 500, 8000);
      saveState();
      document.getElementById('water-goal-editor').hidden = true;
      document.getElementById('btn-water-edit-goal').setAttribute('aria-expanded', 'false');
      renderHomeView();
      showToast(`Meta de agua: ${formatLiters(state.settings.waterGoalMl)} L`);
    });

    document.getElementById('home-pr-card').addEventListener('click', () => {
      activeProgressTab = 'fuerza';
      if (lastHomePrExerciseId) selectedProgressExerciseId = lastHomePrExerciseId;
      switchTab('progreso');
    });

    // --- Onboarding ---
    document.getElementById('btn-ob-skip').addEventListener('click', () => finishOnboarding(true));
    document.getElementById('btn-ob-back').addEventListener('click', () => {
      if (obStep > 1) { obStep -= 1; updateOnboardingStepUI(); }
    });
    document.getElementById('btn-ob-next').addEventListener('click', () => {
      if (obStep < 4) { obStep += 1; updateOnboardingStepUI(); }
      else finishOnboarding(false);
    });

    document.getElementById('ob-avatar-picker').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-avatar-id]');
      if (!btn) return;
      const id = btn.dataset.avatarId;
      obTemp.avatar = id;
      obTemp.avatarType = id === 'custom' && obTemp.customPhoto ? 'custom' : 'preset';
      if (id !== 'custom') obTemp.avatarId = id;
      renderAvatarPicker('ob-avatar-picker', obTemp.avatar, obTemp.customPhoto);
    });

    document.getElementById('ob-avatar-file').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const photo = await compressAvatarFile(file);
        obTemp.customPhoto = photo;
        obTemp.avatarDataUrl = photo;
        obTemp.avatar = 'custom';
        obTemp.avatarType = 'custom';
        renderAvatarPicker('ob-avatar-picker', obTemp.avatar, obTemp.customPhoto);
        showToast('Foto lista');
      } catch (_err) {
        showToast('No se pudo procesar la imagen', true);
      }
      e.target.value = '';
    });

    ['ob-height', 'ob-weight'].forEach((id) => {
      document.getElementById(id).addEventListener('input', renderOnboardingImc);
    });

    document.getElementById('ob-goal-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ob-goal]');
      if (!btn) return;
      obTemp.goalType = btn.dataset.obGoal;
      document.querySelectorAll('[data-ob-goal]').forEach((b) => b.classList.toggle('is-active', b === btn));
    });

    document.getElementById('ob-routine-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ob-routine]');
      if (!btn) return;
      obTemp.routine = btn.dataset.obRoutine;
      document.querySelectorAll('[data-ob-routine]').forEach((b) => b.classList.toggle('is-active', b === btn));
    });

    // --- Perfil y Ajustes ---
    document.getElementById('profile-avatar-picker').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-avatar-id]');
      if (!btn) return;
      const id = btn.dataset.avatarId;
      const photo = getProfileCustomPhoto(state.profile);
      if (id === 'custom' && photo) {
        state.profile.avatar = 'custom';
        state.profile.avatarType = 'custom';
      } else {
        state.profile.avatar = id;
        state.profile.avatarType = 'preset';
        state.profile.avatarId = id;
      }
      // Conservar customPhoto intacta para poder volver a ella sin resubir
      saveState();
      renderAvatarPicker('profile-avatar-picker', getProfileActiveAvatar(state.profile), photo);
      renderHeaderAvatar();
    });

    document.getElementById('profile-avatar-file').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const photo = await compressAvatarFile(file);
        state.profile.customPhoto = photo;
        state.profile.avatarDataUrl = photo;
        state.profile.avatar = 'custom';
        state.profile.avatarType = 'custom';
        saveState();
        renderAvatarPicker('profile-avatar-picker', state.profile.avatar, state.profile.customPhoto);
        renderHeaderAvatar();
        showToast('Foto de perfil actualizada');
      } catch (_err) {
        showToast('No se pudo procesar la imagen', true);
      }
      e.target.value = '';
    });

    document.getElementById('btn-remove-custom-photo').addEventListener('click', () => {
      askConfirm('Eliminar foto', '¿Quitar tu foto personalizada guardada?', () => {
        state.profile.customPhoto = '';
        state.profile.avatarDataUrl = '';
        if (state.profile.avatar === 'custom' || state.profile.avatarType === 'custom') {
          state.profile.avatar = 'logo';
          state.profile.avatarType = 'preset';
          state.profile.avatarId = 'logo';
        }
        saveState();
        renderAvatarPicker('profile-avatar-picker', getProfileActiveAvatar(state.profile), '');
        renderHeaderAvatar();
        showToast('Foto eliminada');
      }, 'Eliminar');
    });

    ['prof-height', 'prof-weight'].forEach((id) => {
      document.getElementById(id).addEventListener('input', renderProfileImcBadge);
    });

    document.getElementById('form-profile').addEventListener('submit', (e) => {
      e.preventDefault();
      state.profile.name = document.getElementById('prof-name').value.trim().slice(0, 32);
      const age = parseDecimal(document.getElementById('prof-age').value);
      state.profile.age = Number.isFinite(age) && age > 0 ? Math.round(age) : null;
      state.profile.sex = document.getElementById('prof-sex').value === 'm' ? 'm' : 'h';
      const hRaw = document.getElementById('prof-height').value.trim();
      const hCm = hRaw ? parseHeightCm(hRaw) : null;
      if (hRaw && !hCm) {
        showToast('Altura inválida (usa cm o m, ej. 170 o 1.70)', true);
        return;
      }
      state.profile.heightCm = hCm;
      const wRaw = document.getElementById('prof-weight').value.trim();
      state.profile.weightKg = wRaw ? fromDisplayWeight(wRaw) : null;
      saveState();
      renderProfileImcBadge();
      refreshAll();
      showToast('Perfil guardado');
    });

    document.getElementById('pref-routine').addEventListener('change', (e) => {
      requestRoutineSwitch(e.target.value, e.target);
    });

    document.getElementById('pref-weekly-goal').addEventListener('change', (e) => {
      const val = e.target.value;
      state.settings.weeklyGoal = val ? clamp(parseInt(val, 10) || 3, 1, 7) : null;
      saveState();
      refreshAll();
      const g = getWeeklyWorkoutGoal();
      showToast(`Meta semanal: ${g} ${g === 1 ? 'día' : 'días'}`);
    });

    document.getElementById('pref-rest').addEventListener('change', (e) => {
      setTimerPreset(Number(e.target.value));
    });

    document.getElementById('pref-auto-rest').addEventListener('change', (e) => {
      state.settings.autoRestTimer = e.target.checked;
      saveState();
      updateTimerUI();
    });

    document.querySelectorAll('[data-set-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyTheme(btn.dataset.setTheme);
        saveState();
      });
    });

    document.getElementById('btn-export-json').addEventListener('click', exportBackupJSON);
    document.getElementById('input-import-json').addEventListener('change', (e) => {
      importBackupJSON(e.target.files?.[0]);
      e.target.value = '';
    });

    document.getElementById('btn-replay-onboarding').addEventListener('click', () => {
      closeDialog(document.getElementById('modal-profile'));
      showOnboarding();
    });

    document.getElementById('btn-clear-data').addEventListener('click', () => {
      askConfirm(
        'Limpiar todos los datos',
        'Se eliminarán sesiones, comidas, perfil y alimentos propios. Continuar al paso final?',
        () => {
          askDoubleConfirm(() => {
            try {
              localStorage.removeItem(STORAGE_KEY);
              localStorage.removeItem(BACKUP_V1_KEY);
              localStorage.removeItem(BACKUP_V2_KEY);
            } catch (_err) { /* ignorar */ }
            progressPhotosCache = [];
            clearProgressPhotos().catch(() => { /* ignorar */ });
            state = createDefaultState();
            syncDraftDateToTodayIfClean();
            applyTheme(state.theme);
            saveState();
            closeDialog(document.getElementById('modal-profile'));
            refreshAll();
            showOnboarding();
            showToast('Datos restablecidos');
          });
        },
        'Continuar'
      );
    });

    // --- Entreno: modo Fuerza | Cardio, filtro Hoy | Todos, rutina y cronómetro ---
    document.querySelectorAll('[data-train-mode]').forEach((btn) => {
      btn.addEventListener('click', () => setTrainMode(btn.dataset.trainMode));
    });
    document.querySelectorAll('[data-group-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        trainGroupFilter = btn.dataset.groupFilter === 'hoy' ? 'hoy' : 'todos';
        renderTrainView();
        requestAnimationFrame(() => {
          const activeCard = document.querySelector('#groups-list .group-card.is-active');
          if (activeCard && typeof activeCard.scrollIntoView === 'function') {
            activeCard.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
          }
        });
      });
    });
    document.getElementById('cardio-activity').addEventListener('change', updateCardioEstimate);
    document.getElementById('cardio-minutes').addEventListener('input', updateCardioEstimate);
    document.querySelectorAll('[data-cardio-intensity]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCardioIntensity = btn.dataset.cardioIntensity;
        document.querySelectorAll('[data-cardio-intensity]').forEach((b) => {
          const act = b.dataset.cardioIntensity === activeCardioIntensity;
          b.classList.toggle('is-active', act);
          b.setAttribute('aria-pressed', String(act));
        });
        updateCardioEstimate();
      });
    });
    document.getElementById('form-cardio').addEventListener('submit', (e) => {
      e.preventDefault();
      const actKey = CARDIO_ACTIVITIES[document.getElementById('cardio-activity').value]
        ? document.getElementById('cardio-activity').value
        : 'caminadora';
      const minutes = parseDecimal(document.getElementById('cardio-minutes').value);
      if (!Number.isFinite(minutes) || minutes <= 0) {
        showToast('Ingresa una duración mayor a 0 minutos', true);
        return;
      }
      const distRaw = document.getElementById('cardio-distance').value.trim();
      const distNum = distRaw === '' ? null : parseDecimal(distRaw);
      const distanceKm = Number.isFinite(distNum) && distNum > 0 ? Number(distNum.toFixed(2)) : null;
      const act = CARDIO_ACTIVITIES[actKey];
      const met = act.mets[activeCardioIntensity] || act.mets.media;
      const weightUsedKg = state.profile.weightKg && state.profile.weightKg > 0 ? state.profile.weightKg : 70;
      const roundedMins = clamp(Math.round(minutes), 1, 600);
      const kcal = Math.round(met * weightUsedKg * (roundedMins / 60));
      const dateStr = state.draft.date || toLocalISODate();

      if (!Array.isArray(state.cardioSessions)) state.cardioSessions = [];
      state.cardioSessions.push({
        id: uid('cardio'),
        date: dateStr,
        activity: actKey,
        activityLabel: act.label,
        minutes: roundedMins,
        intensity: activeCardioIntensity,
        distanceKm,
        met,
        weightUsedKg,
        kcal,
        createdAt: Date.now()
      });
      saveState();
      selectedCalendarDate = dateStr;
      document.getElementById('cardio-minutes').value = '';
      document.getElementById('cardio-distance').value = '';
      renderCardioPanel();
      showToast(`Cardio guardado (~${fmtNum(kcal, 0)} kcal)`);
    });
    document.getElementById('cardio-day-list').addEventListener('click', (e) => {
      const editBtn = e.target.closest('[data-edit-cardio]');
      if (editBtn) {
        openEditCardioModal(editBtn.dataset.editCardio);
        return;
      }
      const delBtn = e.target.closest('[data-delete-cardio]');
      if (!delBtn) return;
      const cid = delBtn.dataset.deleteCardio;
      askConfirm('Eliminar cardio', 'Se eliminará este registro de cardio.', () => {
        state.cardioSessions = (state.cardioSessions || []).filter((c) => c.id !== cid);
        saveState();
        renderCardioPanel();
        showToast('Cardio eliminado');
      }, 'Eliminar');
    });

    // Modal Editar registro de Cardio
    document.getElementById('edit-cardio-activity').addEventListener('change', updateEditCardioEstimate);
    document.getElementById('edit-cardio-minutes').addEventListener('input', updateEditCardioEstimate);
    document.querySelectorAll('[data-edit-cardio-intensity]').forEach((btn) => {
      btn.addEventListener('click', () => {
        editCardioIntensity = btn.dataset.editCardioIntensity;
        document.querySelectorAll('[data-edit-cardio-intensity]').forEach((b) => {
          const act = b.dataset.editCardioIntensity === editCardioIntensity;
          b.classList.toggle('is-active', act);
          b.setAttribute('aria-pressed', String(act));
        });
        updateEditCardioEstimate();
      });
    });
    document.getElementById('form-cardio-edit').addEventListener('submit', (e) => {
      e.preventDefault();
      const cid = document.getElementById('edit-cardio-id').value;
      const idx = (state.cardioSessions || []).findIndex((c) => c.id === cid);
      if (idx < 0) return;
      const minutes = parseDecimal(document.getElementById('edit-cardio-minutes').value);
      if (!Number.isFinite(minutes) || minutes <= 0) {
        showToast('Ingresa una duración mayor a 0 minutos', true);
        return;
      }
      const dateVal = document.getElementById('edit-cardio-date').value;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateVal)) {
        showToast('Selecciona una fecha válida', true);
        return;
      }
      const actKey = CARDIO_ACTIVITIES[document.getElementById('edit-cardio-activity').value]
        ? document.getElementById('edit-cardio-activity').value
        : 'caminadora';
      const act = CARDIO_ACTIVITIES[actKey];
      const met = act.mets[editCardioIntensity] || act.mets.media;
      const weightUsedKg = state.profile.weightKg && state.profile.weightKg > 0 ? state.profile.weightKg : 70;
      const roundedMins = clamp(Math.round(minutes), 1, 600);
      const distRaw = document.getElementById('edit-cardio-distance').value.trim();
      const distNum = distRaw === '' ? null : parseDecimal(distRaw);
      const distanceKm = Number.isFinite(distNum) && distNum > 0 ? Number(distNum.toFixed(2)) : null;
      const kcal = Math.round(met * weightUsedKg * (roundedMins / 60));

      state.cardioSessions[idx] = {
        ...state.cardioSessions[idx],
        date: dateVal,
        activity: actKey,
        activityLabel: act.label,
        minutes: roundedMins,
        intensity: editCardioIntensity,
        distanceKm,
        met,
        weightUsedKg,
        kcal
      };
      saveState();
      closeDialog(document.getElementById('modal-cardio-edit'));
      refreshAll();
      if (activeTab === 'entrenar' && activeTrainMode === 'cardio') renderCardioPanel();
      showToast('Cardio actualizado');
    });

    // Guía rápida de RIR (?) desde tabla de series y modal de editar ejercicio
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-action="open-rir-guide"]')) {
        openDialog('modal-rir-guide');
      }
    });

    document.getElementById('routine-select').addEventListener('change', (e) => {
      requestRoutineSwitch(e.target.value, e.target);
    });

    document.getElementById('btn-routine-guide').addEventListener('click', openRoutineGuideModal);
    document.getElementById('btn-apply-routine').addEventListener('click', () => {
      applyActiveRoutineObjectives(document.getElementById('routine-load-exercises').checked);
    });

    document.getElementById('btn-timer-toggle').addEventListener('click', () => {
      if (restTimer.running) pauseRestTimer();
      else startRestTimer();
    });
    document.getElementById('btn-timer-minus15').addEventListener('click', () => adjustTimerSeconds(-15));
    document.getElementById('btn-timer-plus15').addEventListener('click', () => adjustTimerSeconds(15));
    document.getElementById('btn-timer-reset').addEventListener('click', () => setTimerPreset(restTimer.preset));
    document.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => setTimerPreset(Number(btn.dataset.preset)));
    });
    document.getElementById('auto-rest').addEventListener('change', (e) => {
      state.settings.autoRestTimer = e.target.checked;
      saveState();
    });

    document.getElementById('train-date').addEventListener('change', (e) => {
      state.draft.date = e.target.value || toLocalISODate();
      saveState();
      updateTrainSummaryBars();
    });

    document.getElementById('btn-train-back-today').addEventListener('click', () => {
      const todayISO = toLocalISODate();
      state.draft.date = todayISO;
      document.getElementById('train-date').value = todayISO;
      saveState();
      renderTrainView();
      showToast('Volviste a hoy');
    });

    document.getElementById('groups-list').addEventListener('click', (e) => {
      const card = e.target.closest('[data-group-id]');
      if (!card) return;
      state.draft.activeGroupId = card.dataset.groupId;
      saveState();
      renderTrainView();
    });

    document.getElementById('btn-add-group').addEventListener('click', openGroupPicker);
    document.getElementById('btn-manage-groups').addEventListener('click', () => {
      const grp = getGroupById(state.draft.activeGroupId);
      if (grp) openGroupEditModal(grp);
      else openGroupPicker();
    });

    document.getElementById('group-picker-search').addEventListener('input', (e) => renderGroupPickerList(e.target.value));
    document.getElementById('group-picker-list').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-preset-group]');
      if (!btn || btn.disabled) return;
      const preset = GROUP_PRESETS.find((p) => p.name === btn.dataset.presetGroup);
      if (!preset) return;
      const newGrp = { id: uid('grp'), name: preset.name, muscle: preset.muscle };
      state.groups.push(newGrp);
      state.draft.activeGroupId = newGrp.id;
      saveState();
      closeDialog(document.getElementById('modal-group-picker'));
      renderTrainView();
      showToast(`Grupo "${preset.name}" añadido`);
    });

    document.getElementById('btn-new-custom-group').addEventListener('click', () => {
      const q = document.getElementById('group-picker-search').value.trim();
      closeDialog(document.getElementById('modal-group-picker'));
      openGroupEditModal(null, q);
    });

    document.getElementById('group-muscle').addEventListener('change', (e) => {
      document.getElementById('group-svg-preview').innerHTML = muscleThumbHtml(e.target.value, '', 'Vista previa');
    });

    document.getElementById('form-group').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('group-id').value;
      const name = document.getElementById('group-name').value.trim();
      const muscle = document.getElementById('group-muscle').value || 'fullbody';
      if (!name) {
        showToast('Escribe un nombre para el grupo', true);
        return;
      }
      if (id) {
        const grp = getGroupById(id);
        if (grp) { grp.name = name; grp.muscle = muscle; }
        showToast('Grupo actualizado');
      } else {
        const ng = { id: uid('grp'), name, muscle };
        state.groups.push(ng);
        state.draft.activeGroupId = ng.id;
        showToast(`Grupo "${name}" creado`);
      }
      saveState();
      closeDialog(document.getElementById('modal-group'));
      refreshAll();
    });

    document.getElementById('btn-delete-group').addEventListener('click', () => {
      const id = document.getElementById('group-id').value;
      const grp = getGroupById(id);
      if (!grp) return;
      const count = state.exercises.filter((x) => x.groupId === id).length;
      askConfirm(
        'Eliminar grupo',
        count > 0 ? `Se eliminará "${grp.name}" y sus ${count} ejercicio(s). El historial guardado se conserva.` : `¿Eliminar el grupo "${grp.name}"?`,
        () => {
          const removedIds = state.exercises.filter((x) => x.groupId === id).map((x) => x.id);
          state.groups = state.groups.filter((g) => g.id !== id);
          state.exercises = state.exercises.filter((x) => x.groupId !== id);
          removedIds.forEach((exId) => delete state.draft.setsByExercise[exId]);
          state.draft.activeGroupId = state.groups[0]?.id || '';
          saveState();
          closeDialog(document.getElementById('modal-group'));
          refreshAll();
          showToast('Grupo eliminado');
        },
        'Eliminar'
      );
    });

    document.getElementById('btn-add-exercise').addEventListener('click', openExercisePicker);
    document.getElementById('exercise-picker-search').addEventListener('input', (e) => renderExercisePickerList(e.target.value));

    document.getElementById('exercise-picker-list').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-catalog-id]');
      if (!btn || btn.disabled) return;
      const cat = CATALOG_BY_ID.get(btn.dataset.catalogId);
      if (!cat) return;
      const r = ROUTINES[normalizeRoutineId(state.settings.activeRoutine)] || ROUTINES.ppl_ul;
      const defaultReps = (cat.muscleKey === 'abdomen' || cat.muscleKey === 'pantorrillas') ? '12-15' : '8-12';
      state.exercises.push({
        id: uid('ex'),
        groupId: state.draft.activeGroupId,
        name: cat.name,
        targetSets: r.sets,
        targetReps: r.reps === '6-10 / 8-15' ? defaultReps : r.reps,
        targetRir: r.rir,
        dayLabel: '',
        catalogId: cat.id,
        technique: null,
        videoUrl: ''
      });
      saveState();
      closeDialog(document.getElementById('modal-exercise-picker'));
      refreshAll();
      showToast(`"${cat.name}" añadido`);
    });

    document.getElementById('btn-new-custom-exercise').addEventListener('click', () => {
      const q = document.getElementById('exercise-picker-search').value.trim();
      closeDialog(document.getElementById('modal-exercise-picker'));
      openExerciseEditModal(null, q);
    });

    document.getElementById('form-exercise').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('exercise-id').value;
      const name = document.getElementById('exercise-name').value.trim();
      const groupId = document.getElementById('exercise-group').value;
      const targetSets = clamp(parseInt(document.getElementById('exercise-sets').value, 10) || 3, 1, 15);
      const targetReps = document.getElementById('exercise-reps').value.trim() || '8-12';
      const targetRir = document.getElementById('exercise-rir').value.trim() || '1-2';
      if (!name || !groupId) {
        showToast('Completa nombre y grupo', true);
        return;
      }

      const isUnilateral = Boolean(document.getElementById('exercise-unilateral')?.checked);
      const cat = CATALOG_BY_NAME.get(normalizeText(name)) || null;
      const commitExerciseSave = (finalGroupId) => {
        lastExerciseMismatchKey = '';
        if (id) {
          const ex = state.exercises.find((x) => x.id === id);
          if (ex) {
            const turnedOnUni = isUnilateral && !ex.unilateral;
            ex.name = name;
            ex.groupId = finalGroupId;
            ex.targetSets = targetSets;
            ex.targetReps = targetReps;
            ex.targetRir = targetRir;
            ex.unilateral = isUnilateral;
            // Actualiza catalogId según coincidencia real; null si es nombre personalizado
            ex.catalogId = cat ? cat.id : null;
            const ds = ensureDraftSets(ex);
            if (turnedOnUni) {
              ds.forEach((s) => {
                if (s.weightLeftKg === undefined && s.weightKg !== null) s.weightLeftKg = s.weightKg;
                if (s.repsLeft === undefined && s.reps !== null) s.repsLeft = s.reps;
                if (s.rirLeft === undefined && s.rir !== null) s.rirLeft = s.rir;
              });
            }
            while (ds.length < targetSets) ds.push({ weightKg: null, reps: null, rir: null, note: '', done: false });
          }
          state.draft.activeGroupId = finalGroupId;
          showToast('Ejercicio actualizado');
        } else {
          state.exercises.push({
            id: uid('ex'),
            groupId: finalGroupId,
            name,
            targetSets,
            targetReps,
            targetRir,
            catalogId: cat ? cat.id : null,
            unilateral: isUnilateral,
            technique: null,
            videoUrl: ''
          });
          state.draft.activeGroupId = finalGroupId;
          showToast('Ejercicio creado');
        }
        saveState();
        closeDialog(document.getElementById('modal-exercise'));
        refreshAll();
      };

      const targetGroup = getGroupById(groupId);
      const allowedKeys = getAllowedCatalogKeysForGroup(targetGroup);
      const mismatchKey = `${id || 'new'}|${normalizeText(name)}|${groupId}`;

      if (cat && targetGroup && !allowedKeys.includes(cat.muscleKey) && lastExerciseMismatchKey !== mismatchKey) {
        const expectedLabel = MUSCLE_LABELS[cat.muscleKey] || cat.muscleKey;
        const existingDest = state.groups.find((g) => resolveCanonicalMuscleKey(g.muscle, g.name) === cat.muscleKey)
          || (cat.muscleKey === 'hombro-posterior'
            ? state.groups.find((g) => resolveCanonicalMuscleKey(g.muscle, g.name) === 'hombros')
            : null);
        const destName = existingDest ? existingDest.name : expectedLabel;
        lastExerciseMismatchKey = mismatchKey;

        askConfirm(
          'Grupo muscular distinto',
          `"${cat.name}" pertenece a ${expectedLabel}. ¿Moverlo a ${destName} automáticamente?`,
          () => {
            let finalGroup = existingDest;
            if (!finalGroup) {
              finalGroup = { id: uid('grp'), name: expectedLabel, muscle: cat.muscleKey };
              state.groups.push(finalGroup);
            }
            commitExerciseSave(finalGroup.id);
          },
          'Mover y guardar'
        );
        return;
      }

      commitExerciseSave(groupId);
    });

    // Delegación en ejercicios
    const exerciseListEl = document.getElementById('exercise-list');
    exerciseListEl.addEventListener('input', (e) => {
      const target = e.target;
      const row = target.closest('.set-row');
      if (!row) return;
      const field = target.dataset.field;
      if (!field || field === 'done') return;
      const exId = row.dataset.exId;
      const idx = Number(row.dataset.setIdx);
      const ex = state.exercises.find((x) => x.id === exId);
      if (!ex) return;
      const sets = ensureDraftSets(ex);
      if (!sets[idx]) return;

      if (field === 'weight') sets[idx].weightKg = target.value === '' ? null : fromDisplayWeight(target.value);
      else if (field === 'weightLeft') sets[idx].weightLeftKg = target.value === '' ? null : fromDisplayWeight(target.value);
      else if (field === 'weightRight') sets[idx].weightRightKg = target.value === '' ? null : fromDisplayWeight(target.value);
      else if (field === 'reps') {
        const r = parseDecimal(target.value);
        sets[idx].reps = Number.isFinite(r) && r >= 0 ? Math.round(r) : null;
      } else if (field === 'repsLeft') {
        const r = parseDecimal(target.value);
        sets[idx].repsLeft = Number.isFinite(r) && r >= 0 ? Math.round(r) : null;
      } else if (field === 'repsRight') {
        const r = parseDecimal(target.value);
        sets[idx].repsRight = Number.isFinite(r) && r >= 0 ? Math.round(r) : null;
      } else if (field === 'rir') {
        const rir = parseDecimal(target.value);
        sets[idx].rir = Number.isFinite(rir) && rir >= 0 ? Math.round(rir) : null;
      } else if (field === 'rirLeft') {
        const rir = parseDecimal(target.value);
        sets[idx].rirLeft = Number.isFinite(rir) && rir >= 0 ? Math.round(rir) : null;
      } else if (field === 'rirRight') {
        const rir = parseDecimal(target.value);
        sets[idx].rirRight = Number.isFinite(rir) && rir >= 0 ? Math.round(rir) : null;
      } else if (field === 'note') {
        sets[idx].note = target.value;
      }

      saveState();
      updateTrainSummaryBars();
      const volLbl = document.querySelector(`[data-vol-label="${CSS.escape(exId)}"]`);
      if (volLbl) {
        const st = computeExerciseDraftStats(exId);
        volLbl.textContent = `${st.doneCount}/${sets.length} · ${formatVolume(st.volKg)}`;
      }
    });

    exerciseListEl.addEventListener('change', (e) => {
      const target = e.target;
      if (target.dataset.field !== 'done') return;
      const row = target.closest('.set-row');
      if (!row) return;
      const exId = row.dataset.exId;
      const idx = Number(row.dataset.setIdx);
      const ex = state.exercises.find((x) => x.id === exId);
      if (!ex) return;
      const sets = ensureDraftSets(ex);
      if (!sets[idx]) return;
      sets[idx].done = target.checked;
      row.classList.toggle('is-done', target.checked);
      saveState();
      updateTrainSummaryBars();
      const volLbl = document.querySelector(`[data-vol-label="${CSS.escape(exId)}"]`);
      if (volLbl) {
        const st = computeExerciseDraftStats(exId);
        volLbl.textContent = `${st.doneCount}/${sets.length} · ${formatVolume(st.volKg)}`;
      }
      if (target.checked && state.settings.autoRestTimer) startRestTimer(state.settings.restPreset || 90);
    });

    exerciseListEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;

      if (action === 'copy-l-to-r') {
        const row = btn.closest('.set-row');
        if (!row) return;
        const ex = state.exercises.find((x) => x.id === row.dataset.exId);
        if (!ex) return;
        const sets = ensureDraftSets(ex);
        const idx = Number(row.dataset.setIdx);
        const s = sets[idx];
        if (!s) return;
        s.weightRightKg = s.weightLeftKg !== undefined ? s.weightLeftKg : null;
        s.repsRight = s.repsLeft !== undefined ? s.repsLeft : null;
        s.rirRight = s.rirLeft !== undefined ? s.rirLeft : null;
        saveState();
        renderTrainView();
        showToast('Lado izquierdo copiado al derecho');
        return;
      }

      if (action === 'copy-prev') {
        const row = btn.closest('.set-row');
        if (!row) return;
        const ex = state.exercises.find((x) => x.id === row.dataset.exId);
        if (!ex) return;
        const sets = ensureDraftSets(ex);
        const idx = Number(row.dataset.setIdx);
        if (ex.unilateral && btn.dataset.prevUni === '1') {
          sets[idx].weightLeftKg = parseDecimal(btn.dataset.prevWl);
          sets[idx].repsLeft = Math.round(parseDecimal(btn.dataset.prevRl) || 0);
          sets[idx].weightRightKg = parseDecimal(btn.dataset.prevWr);
          sets[idx].repsRight = Math.round(parseDecimal(btn.dataset.prevRr) || 0);
        } else {
          const wKg = parseDecimal(btn.dataset.prevWeightKg);
          const r = parseDecimal(btn.dataset.prevReps);
          if (ex.unilateral) {
            sets[idx].weightLeftKg = Number.isFinite(wKg) ? wKg : null;
            sets[idx].repsLeft = Number.isFinite(r) ? Math.round(r) : null;
            sets[idx].weightRightKg = Number.isFinite(wKg) ? wKg : null;
            sets[idx].repsRight = Number.isFinite(r) ? Math.round(r) : null;
          } else {
            sets[idx].weightKg = Number.isFinite(wKg) ? wKg : null;
            sets[idx].reps = Number.isFinite(r) ? Math.round(r) : null;
          }
        }
        saveState();
        renderTrainView();
        showToast('Registro previo copiado');
        return;
      }

      const exId = btn.dataset.exId;
      const ex = state.exercises.find((x) => x.id === exId);
      if (!ex) return;

      if (action === 'view-technique') openTechniqueModal(exId);
      else if (action === 'edit-exercise') openExerciseEditModal(ex);
      else if (action === 'delete-exercise') {
        askConfirm('Eliminar ejercicio', `¿Eliminar "${ex.name}"? El historial previo se conserva.`, () => {
          state.exercises = state.exercises.filter((x) => x.id !== exId);
          delete state.draft.setsByExercise[exId];
          saveState();
          refreshAll();
          showToast('Ejercicio eliminado');
        }, 'Eliminar');
      } else if (action === 'add-set') {
        const sets = ensureDraftSets(ex);
        const last = sets[sets.length - 1];
        sets.push({ weightKg: last ? last.weightKg : null, reps: last ? last.reps : null, rir: null, note: '', done: false });
        saveState();
        renderTrainView();
      } else if (action === 'remove-set') {
        const sets = ensureDraftSets(ex);
        if (sets.length > 1) { sets.pop(); saveState(); renderTrainView(); }
      }
    });

    document.getElementById('btn-save-session').addEventListener('click', () => saveCurrentSession(false));
    document.getElementById('btn-finish-workout').addEventListener('click', () => saveCurrentSession(true));

    // --- Modal Técnica ---
    document.getElementById('btn-tech-play-toggle').addEventListener('click', () => {
      if (!techAnim.images) return;
      techAnim.playing = !techAnim.playing;
      if (techAnim.playing) startTechAnim();
      else stopTechAnimInterval();
      updateTechAnimFrame();
    });

    document.getElementById('btn-tech-edit-toggle').addEventListener('click', () => {
      document.getElementById('tech-points').hidden = true;
      document.getElementById('form-tech-edit').hidden = false;
    });
    document.getElementById('btn-tech-cancel').addEventListener('click', () => {
      document.getElementById('form-tech-edit').hidden = true;
      document.getElementById('tech-points').hidden = false;
    });
    document.getElementById('form-tech-edit').addEventListener('submit', (e) => {
      e.preventDefault();
      const ex = state.exercises.find((x) => x.id === activeTechniqueExerciseId);
      if (!ex) return;
      ex.technique = {
        setup: document.getElementById('tech-setup').value.trim(),
        execution: document.getElementById('tech-execution').value.trim(),
        tip: document.getElementById('tech-tip').value.trim()
      };
      saveState();
      openTechniqueModal(ex.id);
      showToast('Guía de técnica guardada');
    });

    document.getElementById('form-tech-url').addEventListener('submit', (e) => {
      e.preventDefault();
      const ex = state.exercises.find((x) => x.id === activeTechniqueExerciseId);
      if (!ex) return;
      const rawUrl = document.getElementById('tech-video-url').value.trim();
      if (!rawUrl) {
        ex.videoUrl = '';
        saveState();
        renderSavedVideoCard('');
        showToast('Enlace eliminado');
        return;
      }
      const info = detectVideoPlatform(rawUrl);
      if (!info) {
        showToast('Usa un link https de YouTube, TikTok o Instagram', true);
        return;
      }
      ex.videoUrl = info.url;
      saveState();
      renderSavedVideoCard(info.url);
      showToast(`Video de ${info.platform} guardado`);
    });

    document.getElementById('btn-tech-delete-url').addEventListener('click', () => {
      const ex = state.exercises.find((x) => x.id === activeTechniqueExerciseId);
      if (!ex) return;
      ex.videoUrl = '';
      document.getElementById('tech-video-url').value = '';
      saveState();
      renderSavedVideoCard('');
      showToast('Enlace eliminado');
    });

    // --- Progreso ---
    document.querySelectorAll('[data-prog-tab]').forEach((btn) => {
      btn.addEventListener('click', () => setProgressSubTab(btn.dataset.progTab));
    });
    document.getElementById('progress-search').addEventListener('input', (e) => {
      progressSearchTerm = e.target.value;
      renderProgressView();
    });
    document.getElementById('progress-exercise-select').addEventListener('change', (e) => {
      selectedProgressExerciseId = e.target.value;
      progressSideFilter = 'both';
      renderProgressView();
    });
    const chartSideSwitch = document.getElementById('chart-side-switch');
    if (chartSideSwitch) {
      chartSideSwitch.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-chart-side]');
        if (!btn) return;
        const nextSide = btn.dataset.chartSide;
        if (['both', 'left', 'right'].includes(nextSide) && nextSide !== progressSideFilter) {
          progressSideFilter = nextSide;
          renderProgressView();
        }
      });
    }
    document.getElementById('metric-weight').addEventListener('click', () => { progressMetric = 'weight'; renderProgressView(); });
    document.getElementById('metric-volume').addEventListener('click', () => { progressMetric = 'volume'; renderProgressView(); });
    document.getElementById('pr-card').addEventListener('click', (e) => {
      if (e.target.closest('#btn-1rm-help')) showToast('1RM: máximo estimado a 1 repetición (Epley)');
    });

    // Energía semanal (selector de semana y tooltip al tocar barras)
    document.querySelectorAll('[data-energy-week]').forEach((btn) => {
      btn.addEventListener('click', () => {
        energyWeekOffset = Number(btn.dataset.energyWeek) || 0;
        selectedEnergyDayIdx = null;
        renderWeeklyEnergyCard();
      });
    });
    document.getElementById('energy-chart').addEventListener('click', (e) => {
      const hit = e.target.closest('[data-energy-day]');
      if (!hit) return;
      const idx = Number(hit.dataset.energyDay);
      selectedEnergyDayIdx = selectedEnergyDayIdx === idx ? null : idx;
      renderWeeklyEnergyCard();
    });

    // Recuperación muscular (expandir / contraer y ayuda ?)
    document.getElementById('btn-recovery-toggle').addEventListener('click', () => {
      recoveryShowAll = !recoveryShowAll;
      renderMuscleRecoveryCard();
    });
    const recHelpBtn = document.getElementById('btn-recovery-help');
    if (recHelpBtn) recHelpBtn.addEventListener('click', () => openDialog('modal-recovery-guide'));

    // Fotos de progreso (IndexedDB)
    document.getElementById('btn-add-photo').addEventListener('click', openPhotoUploadModal);
    document.getElementById('btn-compare-photos').addEventListener('click', openPhotoCompareModal);
    document.getElementById('btn-pick-photo-file').addEventListener('click', () => {
      document.getElementById('photo-file-input').click();
    });
    document.getElementById('photo-file-input').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        pendingPhotoDataUrl = await compressProgressPhotoFile(file);
        document.getElementById('photo-dropzone-empty').hidden = true;
        const prev = document.getElementById('photo-upload-preview');
        prev.src = pendingPhotoDataUrl;
        prev.hidden = false;
      } catch (_err) {
        pendingPhotoDataUrl = '';
        showToast('No se pudo procesar la imagen', true);
      }
    });
    document.getElementById('form-photo-upload').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!pendingPhotoDataUrl) {
        showToast('Selecciona una foto primero', true);
        return;
      }
      const dateVal = document.getElementById('photo-upload-date').value || toLocalISODate();
      const rawW = document.getElementById('photo-upload-weight').value.trim();
      const weightKg = rawW === '' ? null : fromDisplayWeight(rawW);
      const note = document.getElementById('photo-upload-note').value.trim().slice(0, 120);
      const photo = {
        id: uid('photo'),
        date: /^\d{4}-\d{2}-\d{2}$/.test(dateVal) ? dateVal : toLocalISODate(),
        weightKg: Number.isFinite(weightKg) && weightKg > 0 ? Number(weightKg.toFixed(2)) : null,
        note,
        dataUrl: pendingPhotoDataUrl,
        createdAt: Date.now()
      };
      try {
        await saveProgressPhoto(photo);
        progressPhotosCache = await getAllProgressPhotos();
        pendingPhotoDataUrl = '';
        closeDialog(document.getElementById('modal-photo-upload'));
        renderPhotosSection();
        showToast('Foto guardada');
      } catch (_err) {
        showToast('No se pudo guardar la foto en el dispositivo', true);
      }
    });
    document.getElementById('photos-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-view-photo]');
      if (btn) openPhotoViewerModal(btn.dataset.viewPhoto);
    });
    document.getElementById('btn-delete-photo').addEventListener('click', () => {
      if (!activeViewerPhotoId) return;
      const targetId = activeViewerPhotoId;
      askConfirm('Eliminar foto', 'Esta foto se eliminará permanentemente de tu dispositivo.', async () => {
        try {
          await deleteProgressPhoto(targetId);
          progressPhotosCache = progressPhotosCache.filter((p) => p.id !== targetId);
          activeViewerPhotoId = null;
          closeDialog(document.getElementById('modal-photo-viewer'));
          renderPhotosSection();
          showToast('Foto eliminada');
        } catch (_err) {
          showToast('Error al eliminar la foto', true);
        }
      }, 'Eliminar');
    });
    document.getElementById('compare-photo-1').addEventListener('change', renderPhotoCompareContent);
    document.getElementById('compare-photo-2').addEventListener('change', renderPhotoCompareContent);
    document.getElementById('btn-history-more').addEventListener('click', () => {
      historyLimit += HISTORY_PAGE_SIZE;
      renderHistoryList();
    });
    document.getElementById('history-list').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      if (action === 'edit-day') {
        openEditDayModal(btn.dataset.dayDate);
      } else if (action === 'delete-day') {
        const dayDate = btn.dataset.dayDate;
        askConfirm('Borrar día', `Se eliminarán todos los registros de entrenamiento del ${formatDateMedium(dayDate)}.`, () => {
          state.sessions = state.sessions.filter((s) => s.date !== dayDate);
          if (state.completedWorkoutDates) delete state.completedWorkoutDates[dayDate];
          saveState();
          refreshAll();
          showToast('Entrenamiento del día eliminado');
        }, 'Borrar');
      } else if (action === 'edit-session') {
        openEditSessionModal(btn.dataset.sesId);
      } else if (action === 'delete-session') {
        const sesId = btn.dataset.sesId;
        askConfirm('Borrar sesión', 'Esta sesión se eliminará del historial y calendario.', () => {
          const target = state.sessions.find((s) => s.id === sesId);
          state.sessions = state.sessions.filter((s) => s.id !== sesId);
          if (target && !state.sessions.some((s) => s.date === target.date)) {
            if (state.completedWorkoutDates) delete state.completedWorkoutDates[target.date];
          }
          saveState();
          refreshAll();
          showToast('Sesión eliminada');
        }, 'Borrar');
      }
    });

    const editEntriesEl = document.getElementById('edit-session-entries');
    editEntriesEl.addEventListener('input', (e) => {
      const t = e.target;
      const field = t.dataset.editField;
      if (!field || !editingSessionCopy) return;
      const st = editingSessionCopy.entries[Number(t.dataset.eidx)]?.sets[Number(t.dataset.sidx)];
      if (st) st[field] = t.value;
    });
    editEntriesEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn || !editingSessionCopy) return;
      const eIdx = Number(btn.dataset.eidx);
      if (btn.dataset.action === 'edit-remove-set') {
        editingSessionCopy.entries[eIdx].sets.splice(Number(btn.dataset.sidx), 1);
        if (!editingSessionCopy.entries[eIdx].sets.length) editingSessionCopy.entries.splice(eIdx, 1);
        renderEditSessionEntries();
      } else if (btn.dataset.action === 'edit-remove-entry') {
        editingSessionCopy.entries.splice(eIdx, 1);
        renderEditSessionEntries();
      }
    });
    document.getElementById('form-session').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!editingSessionCopy) return;
      const newDate = document.getElementById('edit-session-date').value || editingSessionCopy.date;
      const mappedEntries = editingSessionCopy.entries.map((en) => ({
        exerciseId: en.exerciseId,
        exerciseName: en.exerciseName,
        groupId: en.groupId,
        groupName: en.groupName,
        sets: en.sets.map((st) => {
          if (st.unilateral) {
            const wL = fromDisplayWeight(st.weightLeftDisplay);
            const rL = parseDecimal(st.repsLeft);
            const rirL = parseDecimal(st.rirLeft);
            const wR = fromDisplayWeight(st.weightRightDisplay);
            const rR = parseDecimal(st.repsRight);
            const rirR = parseDecimal(st.rirRight);
            const safeWL = wL !== null ? wL : 0;
            const safeWR = wR !== null ? wR : 0;
            const safeRL = Number.isFinite(rL) && rL >= 0 ? Math.round(rL) : 0;
            const safeRR = Number.isFinite(rR) && rR >= 0 ? Math.round(rR) : 0;
            return {
              unilateral: true,
              weightLeft: safeWL,
              repsLeft: safeRL,
              rirLeft: Number.isFinite(rirL) && rirL >= 0 ? Math.round(rirL) : '',
              weightRight: safeWR,
              repsRight: safeRR,
              rirRight: Number.isFinite(rirR) && rirR >= 0 ? Math.round(rirR) : '',
              weight: Math.max(safeWL, safeWR),
              reps: safeWR > safeWL ? safeRR : safeRL,
              rir: safeWR > safeWL
                ? (Number.isFinite(rirR) && rirR >= 0 ? Math.round(rirR) : '')
                : (Number.isFinite(rirL) && rirL >= 0 ? Math.round(rirL) : ''),
              note: String(st.note || '').trim(),
              done: true
            };
          }
          const wKg = fromDisplayWeight(st.weightDisplay);
          const r = parseDecimal(st.reps);
          const rir = parseDecimal(st.rir);
          return {
            weight: wKg !== null ? wKg : 0,
            reps: Number.isFinite(r) && r >= 0 ? Math.round(r) : 0,
            rir: Number.isFinite(rir) && rir >= 0 ? Math.round(rir) : '',
            note: String(st.note || '').trim(),
            done: true
          };
        })
      }));

      if (editingSessionCopy.mode === 'day') {
        const idsToRemove = new Set(editingSessionCopy.sessionIds || [editingSessionCopy.id]);
        state.sessions = state.sessions.filter((s) => !idsToRemove.has(s.id));
        if (!mappedEntries.length) {
          if (state.completedWorkoutDates && !state.sessions.some((s) => s.date === editingSessionCopy.originalDate)) {
            delete state.completedWorkoutDates[editingSessionCopy.originalDate];
          }
          showToast('Día vacío eliminado');
        } else {
          state.sessions.push({
            id: editingSessionCopy.id,
            createdAt: editingSessionCopy.createdAt,
            date: newDate,
            ...(editingSessionCopy.completed ? { completed: true } : {}),
            entries: mappedEntries
          });
          if (editingSessionCopy.completed) {
            if (!state.completedWorkoutDates) state.completedWorkoutDates = {};
            state.completedWorkoutDates[newDate] = true;
          }
          if (newDate !== editingSessionCopy.originalDate && state.completedWorkoutDates && !state.sessions.some((s) => s.date === editingSessionCopy.originalDate)) {
            delete state.completedWorkoutDates[editingSessionCopy.originalDate];
          }
          showToast('Día actualizado');
        }
      } else {
        const idx = state.sessions.findIndex((s) => s.id === editingSessionCopy.id);
        if (idx === -1) return;
        if (!mappedEntries.length) {
          const oldDate = state.sessions[idx].date;
          state.sessions.splice(idx, 1);
          if (state.completedWorkoutDates && !state.sessions.some((s) => s.date === oldDate)) {
            delete state.completedWorkoutDates[oldDate];
          }
          showToast('Sesión vacía eliminada');
        } else {
          state.sessions[idx] = {
            id: editingSessionCopy.id,
            createdAt: editingSessionCopy.createdAt,
            date: newDate,
            ...(typeof editingSessionCopy.completed === 'boolean' ? { completed: editingSessionCopy.completed } : {}),
            entries: mappedEntries
          };
          showToast('Sesión actualizada');
        }
      }

      editingSessionCopy = null;
      saveState();
      closeDialog(document.getElementById('modal-session'));
      refreshAll();
    });

    // --- Nutrición ---
    document.querySelectorAll('[data-nutr-tab]').forEach((btn) => {
      btn.addEventListener('click', () => setNutritionSubTab(btn.dataset.nutrTab));
    });
    document.getElementById('nutrition-date').addEventListener('change', (e) => {
      nutritionDate = e.target.value || toLocalISODate();
      renderNutritionView();
    });
    document.getElementById('nutrition-week-strip').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-nutr-day]');
      if (!btn) return;
      nutritionDate = btn.dataset.nutrDay;
      renderNutritionView();
    });

    document.getElementById('btn-open-calc').addEventListener('click', openCalculatorModal);
    ['calc-weight', 'calc-height', 'calc-age', 'calc-sex', 'calc-activity'].forEach((id) => {
      document.getElementById(id).addEventListener('input', renderCalculatorResults);
      document.getElementById(id).addEventListener('change', renderCalculatorResults);
    });
    document.querySelectorAll('[data-goal-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        calcGoalType = btn.dataset.goalType;
        document.querySelectorAll('[data-goal-type]').forEach((b) => {
          const active = b.dataset.goalType === calcGoalType;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        renderCalculatorResults();
      });
    });
    document.getElementById('form-calculator').addEventListener('submit', (e) => {
      e.preventDefault();
      const data = computeCalculatorData();
      if (!data) {
        showToast('Completa peso, altura (cm o m) y edad', true);
        return;
      }
      state.profile = {
        ...state.profile,
        weightKg: data.weightKg,
        heightCm: data.heightCm,
        age: data.age,
        sex: data.sex,
        activity: data.activity,
        goalType: calcGoalType
      };
      state.nutritionGoal = { ...data.goal };
      saveState();
      closeDialog(document.getElementById('modal-calculator'));
      refreshAll();
      showToast(`Meta aplicada: ${data.goal.kcal} kcal`);
    });

    document.getElementById('btn-edit-goal').addEventListener('click', () => {
      document.getElementById('goal-kcal').value = String(state.nutritionGoal.kcal);
      document.getElementById('goal-protein').value = String(state.nutritionGoal.protein);
      document.getElementById('goal-carbs').value = String(state.nutritionGoal.carbs);
      document.getElementById('goal-fat').value = String(state.nutritionGoal.fat);
      openDialog('modal-goal');
    });
    document.getElementById('form-goal').addEventListener('submit', (e) => {
      e.preventDefault();
      const kcal = parseDecimal(document.getElementById('goal-kcal').value);
      if (!Number.isFinite(kcal) || kcal < 500) {
        showToast('Ingresa calorías válidas (mín. 500)', true);
        return;
      }
      state.nutritionGoal = {
        kcal: clamp(Math.round(kcal), 500, 10000),
        protein: clamp(Math.round(parseDecimal(document.getElementById('goal-protein').value) || 0), 0, 600),
        carbs: clamp(Math.round(parseDecimal(document.getElementById('goal-carbs').value) || 0), 0, 1200),
        fat: clamp(Math.round(parseDecimal(document.getElementById('goal-fat').value) || 0), 0, 400)
      };
      saveState();
      closeDialog(document.getElementById('modal-goal'));
      refreshAll();
      showToast('Meta diaria actualizada');
    });

    document.getElementById('food-search').addEventListener('input', (e) => renderFoodResults(e.target.value));
    document.getElementById('food-online-wrap').addEventListener('click', (e) => {
      if (e.target.closest('#btn-search-online-food')) {
        searchOpenFoodFacts(document.getElementById('food-search').value);
        return;
      }
      const sel = e.target.closest('[data-select-food]');
      if (sel) {
        selectedFoodId = sel.dataset.selectFood;
        selectedFoodMode = 'portion';
        renderSelectedFoodPanel(true);
      }
    });
    document.getElementById('food-results').addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-delete-custom-food]');
      if (delBtn) {
        const fid = delBtn.dataset.deleteCustomFood;
        const food = state.customFoods.find((f) => f.id === fid);
        if (!food) return;
        askConfirm('Eliminar alimento', `¿Quitar "${food.name}" de tu base local?`, () => {
          state.customFoods = state.customFoods.filter((f) => f.id !== fid);
          if (selectedFoodId === fid) { selectedFoodId = null; renderSelectedFoodPanel(false); }
          saveState();
          renderFoodResults(document.getElementById('food-search').value);
          showToast('Alimento eliminado');
        }, 'Eliminar');
        return;
      }
      const sel = e.target.closest('[data-select-food]');
      if (sel) {
        selectedFoodId = sel.dataset.selectFood;
        selectedFoodMode = 'portion';
        renderSelectedFoodPanel(true);
      }
    });

    const foodSheetDlg = document.getElementById('modal-food-select');
    if (foodSheetDlg) {
      foodSheetDlg.addEventListener('close', () => {
        selectedFoodId = null;
      });
    }

    document.getElementById('food-selected').addEventListener('input', (e) => {
      if (e.target.id === 'food-qty-input') updateSelectedFoodPreview();
    });
    document.getElementById('food-selected').addEventListener('click', (e) => {
      const modeBtn = e.target.closest('[data-food-mode]');
      if (modeBtn) {
        const nextMode = modeBtn.dataset.foodMode === 'grams' ? 'grams' : 'portion';
        if (nextMode !== selectedFoodMode) {
          selectedFoodMode = nextMode;
          renderSelectedFoodPanel(false);
        }
        return;
      }
      if (e.target.closest('#btn-portion-guide')) { openDialog('modal-portion-guide'); return; }
      if (e.target.closest('#btn-food-clear')) { selectedFoodId = null; renderSelectedFoodPanel(); return; }
      if (e.target.closest('#btn-food-save-custom')) {
        const food = selectedFoodId ? findFoodById(selectedFoodId) : null;
        if (!food) return;
        const nf = {
          id: uid('cfood'),
          name: food.name.slice(0, 60),
          base: food.base === 'unidad' ? 'unidad' : '100g',
          unitLabel: food.unitLabel || (food.base === 'unidad' ? 'unidad' : 'g'),
          kcal: Math.max(0, Number(food.kcal) || 0),
          p: Math.max(0, Number(food.p) || 0),
          c: Math.max(0, Number(food.c) || 0),
          f: Math.max(0, Number(food.f) || 0)
        };
        state.customFoods.push(nf);
        saveState();
        selectedFoodId = nf.id;
        renderFoodResults(document.getElementById('food-search').value);
        renderSelectedFoodPanel();
        showToast('Guardado en tus alimentos propios');
        return;
      }
      const chip = e.target.closest('[data-qty-chip]');
      if (chip) {
        const qi = document.getElementById('food-qty-input');
        if (qi) { qi.value = chip.dataset.qtyChip; updateSelectedFoodPreview(); }
        return;
      }
      if (e.target.closest('#btn-food-add-day')) {
        const calc = computeSelectedFoodMacros();
        if (!calc) { showToast('Ingresa una cantidad válida', true); return; }
        let savedLocalId = calc.food.id;
        const saveLocal = document.getElementById('food-save-local')?.checked;
        if (saveLocal && calc.food.isOnline) {
          const nf = {
            id: uid('cfood'),
            name: calc.food.name.slice(0, 60),
            base: calc.food.base === 'unidad' ? 'unidad' : '100g',
            unitLabel: calc.food.unitLabel || (calc.food.base === 'unidad' ? 'unidad' : 'g'),
            kcal: Math.max(0, Number(calc.food.kcal) || 0),
            p: Math.max(0, Number(calc.food.p) || 0),
            c: Math.max(0, Number(calc.food.c) || 0),
            f: Math.max(0, Number(calc.food.f) || 0)
          };
          state.customFoods.push(nf);
          savedLocalId = nf.id;
        }
        const meal = {
          name: `${calc.food.name} (${fmtNum(calc.qty, 1)} ${calc.effectiveUnit})`,
          kcal: calc.kcal, protein: calc.protein, carbs: calc.carbs, fat: calc.fat,
          foodId: savedLocalId, qty: calc.qty, qtyUnit: calc.effectiveUnit
        };
        addMealToDate(nutritionDate, meal);
        const saveFav = document.getElementById('food-save-fav')?.checked;
        if (saveFav) addFavoriteIfUnique(meal);
        selectedFoodId = null;
        closeDialog(document.getElementById('modal-food-select'));
        refreshAll();
        showToast(saveFav ? 'Añadido y guardado en favoritos' : (saveLocal && calc.food.isOnline ? 'Añadido y guardado en tu base local' : 'Alimento añadido'));
      }
    });

    document.getElementById('btn-new-custom-food').addEventListener('click', () => {
      document.getElementById('form-custom-food').reset();
      document.getElementById('cf-unit-label').value = 'g';
      syncCustomSelect('cf-base');
      openDialog('modal-custom-food');
    });
    document.getElementById('cf-base').addEventListener('change', (e) => {
      document.getElementById('cf-unit-label').value = e.target.value === 'unidad' ? 'unidad' : 'g';
    });
    document.getElementById('form-custom-food').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('cf-name').value.trim();
      const base = document.getElementById('cf-base').value === 'unidad' ? 'unidad' : '100g';
      const unitLbl = document.getElementById('cf-unit-label').value.trim() || (base === 'unidad' ? 'unidad' : 'g');
      const kcal = parseDecimal(document.getElementById('cf-kcal').value);
      if (!name || !Number.isFinite(kcal) || kcal < 0) {
        showToast('Escribe nombre y calorías válidas', true);
        return;
      }
      const pVal = Math.max(0, parseDecimal(document.getElementById('cf-protein').value) || 0);
      const cVal = Math.max(0, parseDecimal(document.getElementById('cf-carbs').value) || 0);
      const fVal = Math.max(0, parseDecimal(document.getElementById('cf-fat').value) || 0);
      const todayOnly = Boolean(document.getElementById('cf-today-only')?.checked);

      if (todayOnly) {
        addMealToDate(nutritionDate, { name, kcal, protein: pVal, carbs: cVal, fat: fVal });
        closeDialog(document.getElementById('modal-custom-food'));
        refreshAll();
        showToast('Comida añadida al día');
        return;
      }

      const nf = {
        id: uid('cfood'), name, base, unitLabel: unitLbl, kcal,
        p: pVal,
        c: cVal,
        f: fVal
      };
      state.customFoods.push(nf);
      saveState();
      closeDialog(document.getElementById('modal-custom-food'));
      selectedFoodId = nf.id;
      document.getElementById('food-search').value = '';
      renderFoodResults('');
      renderSelectedFoodPanel();
      showToast('Alimento propio guardado');
    });

    document.getElementById('meals-list').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const meals = getMealsForDate(nutritionDate);
      const meal = meals.find((m) => m.id === btn.dataset.mealId);
      if (!meal) return;
      if (btn.dataset.action === 'save-meal-fav') {
        const added = toggleMealFavorite(meal);
        refreshAll();
        showToast(added ? 'Guardada en favoritos' : 'Quitada de favoritos');
      } else if (btn.dataset.action === 'edit-meal') {
        openMealModal('edit-meal', meal, nutritionDate);
      } else if (btn.dataset.action === 'delete-meal') {
        askConfirm('Borrar comida', `¿Eliminar "${meal.name}"?`, () => {
          state.mealsByDate[nutritionDate] = meals.filter((m) => m.id !== meal.id);
          if (!state.mealsByDate[nutritionDate].length) delete state.mealsByDate[nutritionDate];
          saveState();
          refreshAll();
          showToast('Comida eliminada');
        }, 'Borrar');
      }
    });

    // --- Armador de platos / recetas ---
    const btnRecAdd = document.getElementById('btn-open-recipe-add');
    if (btnRecAdd) btnRecAdd.addEventListener('click', () => openRecipeModal(null));
    const btnRecFav = document.getElementById('btn-open-recipe-fav');
    if (btnRecFav) btnRecFav.addEventListener('click', () => openRecipeModal(null));

    const recSearch = document.getElementById('recipe-ing-search');
    if (recSearch) recSearch.addEventListener('input', (e) => renderRecipeIngResults(e.target.value));

    const recResults = document.getElementById('recipe-ing-results');
    if (recResults) {
      recResults.addEventListener('click', (e) => {
        const pick = e.target.closest('[data-recipe-pick-food]');
        if (!pick) return;
        recipePickerFoodId = pick.dataset.recipePickFood;
        recipePickerMode = 'portion';
        renderRecipeIngPicker();
      });
    }

    const recPicker = document.getElementById('recipe-ing-picker');
    if (recPicker) {
      recPicker.addEventListener('input', (e) => {
        if (e.target.id === 'recipe-ing-qty') updateRecipePickerPreview();
      });
      recPicker.addEventListener('click', (e) => {
        if (e.target.closest('#btn-recipe-picker-cancel')) {
          recipePickerFoodId = null;
          document.getElementById('recipe-ing-search').value = '';
          renderRecipeIngResults('');
          renderRecipeIngPicker();
          return;
        }
        const mBtn = e.target.closest('[data-recipe-mode]');
        if (mBtn) {
          const nextMode = mBtn.dataset.recipeMode === 'grams' ? 'grams' : 'portion';
          if (nextMode !== recipePickerMode) {
            recipePickerMode = nextMode;
            renderRecipeIngPicker();
          }
          return;
        }
        const chip = e.target.closest('[data-recipe-qty-chip]');
        if (chip) {
          const qi = document.getElementById('recipe-ing-qty');
          if (qi) { qi.value = chip.dataset.recipeQtyChip; updateRecipePickerPreview(); }
          return;
        }
        if (e.target.closest('#btn-recipe-add-ing')) {
          const calc = computeRecipePickerCalc();
          if (!calc) { showToast('Ingresa una cantidad válida', true); return; }
          recipeDraftIngredients.push({
            foodId: calc.food.id,
            name: calc.food.name,
            qty: calc.qty,
            qtyUnit: calc.qtyUnit,
            kcal: Number(calc.kcal.toFixed(1)),
            protein: Number(calc.protein.toFixed(1)),
            carbs: Number(calc.carbs.toFixed(1)),
            fat: Number(calc.fat.toFixed(1))
          });
          recipePickerFoodId = null;
          document.getElementById('recipe-ing-search').value = '';
          renderRecipeIngResults('');
          renderRecipeIngPicker();
          renderRecipeDraftListAndTotals();
        }
      });
    }

    const recIngList = document.getElementById('recipe-ing-list');
    if (recIngList) {
      recIngList.addEventListener('click', (e) => {
        const rm = e.target.closest('[data-recipe-remove-idx]');
        if (!rm) return;
        const idx = Number(rm.dataset.recipeRemoveIdx);
        if (Number.isInteger(idx) && idx >= 0 && idx < recipeDraftIngredients.length) {
          recipeDraftIngredients.splice(idx, 1);
          renderRecipeDraftListAndTotals();
        }
      });
    }

    const btnRecSaveOnly = document.getElementById('btn-recipe-save-only');
    if (btnRecSaveOnly) btnRecSaveOnly.addEventListener('click', () => saveRecipeAction(false));
    const btnRecSaveAdd = document.getElementById('btn-recipe-save-add');
    if (btnRecSaveAdd) btnRecSaveAdd.addEventListener('click', () => saveRecipeAction(true));

    const recipesListEl = document.getElementById('recipes-list');
    if (recipesListEl) {
      recipesListEl.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        const rec = (state.customRecipes || []).find((r) => r.id === btn.dataset.recipeId);
        if (!rec) return;
        if (btn.dataset.action === 'add-recipe-to-day') {
          addMealToDate(nutritionDate, {
            name: rec.name, kcal: rec.kcal, protein: rec.protein, carbs: rec.carbs, fat: rec.fat
          });
          refreshAll();
          showToast(`"${rec.name}" añadida`);
        } else if (btn.dataset.action === 'edit-recipe') {
          openRecipeModal(rec);
        } else if (btn.dataset.action === 'delete-recipe') {
          askConfirm('Eliminar receta', `¿Eliminar "${rec.name}" de Mis recetas?`, () => {
            state.customRecipes = (state.customRecipes || []).filter((r) => r.id !== rec.id);
            saveState();
            refreshAll();
            showToast('Receta eliminada');
          }, 'Eliminar');
        }
      });
    }

    document.getElementById('btn-add-favorite').addEventListener('click', () => openMealModal('new-fav', null));
    document.getElementById('favorites-list').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const fav = state.favoriteMeals.find((f) => f.id === btn.dataset.favId);
      if (!fav) return;
      if (btn.dataset.action === 'add-fav-to-day') {
        addMealToDate(nutritionDate, fav);
        refreshAll();
        showToast(`"${fav.name}" añadida`);
      } else if (btn.dataset.action === 'edit-fav') {
        openMealModal('edit-fav', fav);
      } else if (btn.dataset.action === 'delete-fav') {
        askConfirm('Eliminar favorita', `¿Quitar "${fav.name}" de tus favoritos?`, () => {
          state.favoriteMeals = state.favoriteMeals.filter((f) => f.id !== fav.id);
          saveState();
          refreshAll();
          showToast('Favorita eliminada');
        }, 'Eliminar');
      }
    });

    // Autocompletador dentro de modal Nueva Favorita
    document.getElementById('meal-food-search').addEventListener('input', (e) => {
      const q = normalizeText(e.target.value);
      const list = document.getElementById('meal-food-suggestions');
      if (!q) { list.hidden = true; list.innerHTML = ''; return; }
      const matches = getAllFoods().filter((f) => matchesFoodQuery(f, e.target.value)).slice(0, 6);
      if (!matches.length) {
        list.hidden = false;
        list.innerHTML = '<span class="muted-text" style="padding:6px;">Sin coincidencias. Escribe los datos manualmente.</span>';
        return;
      }
      list.hidden = false;
      list.innerHTML = matches.map((f) => (
        `<button type="button" class="autocomplete-item" data-auto-food="${escapeHtml(f.id)}"><strong>${escapeHtml(f.name)}</strong><span>${fmtNum(f.kcal, 0)} kcal/${f.base === '100g' ? '100' : '1'}${escapeHtml(f.unitLabel)}</span></button>`
      )).join('');
    });

    document.getElementById('meal-food-suggestions').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-auto-food]');
      if (!btn) return;
      const food = findFoodById(btn.dataset.autoFood);
      if (!food) return;
      mealAutoFoodId = food.id;
      document.getElementById('meal-food-suggestions').hidden = true;
      document.getElementById('meal-food-search').value = food.name;
      const qtyRow = document.getElementById('meal-food-qty-row');
      qtyRow.hidden = false;
      document.getElementById('meal-food-qty-label').textContent = `Cantidad (${food.unitLabel})`;
      document.getElementById('meal-food-qty').value = food.base === '100g' ? '100' : '1';
      applyMealAutoFoodMacros();
    });

    document.getElementById('meal-food-qty').addEventListener('input', applyMealAutoFoodMacros);

    document.getElementById('form-meal').addEventListener('submit', (e) => {
      e.preventDefault();
      const mode = document.getElementById('meal-mode').value;
      const id = document.getElementById('meal-id').value;
      const dateStr = document.getElementById('meal-date').value || nutritionDate;
      const name = document.getElementById('meal-name').value.trim();
      const kcal = parseDecimal(document.getElementById('meal-kcal').value);
      if (!name || !Number.isFinite(kcal) || kcal < 0) {
        showToast('Ingresa nombre y calorías válidas', true);
        return;
      }
      const data = {
        name, kcal,
        protein: Math.max(0, parseDecimal(document.getElementById('meal-protein').value) || 0),
        carbs: Math.max(0, parseDecimal(document.getElementById('meal-carbs').value) || 0),
        fat: Math.max(0, parseDecimal(document.getElementById('meal-fat').value) || 0)
      };
      if (mode === 'edit-meal') {
        const meal = getMealsForDate(dateStr).find((m) => m.id === id);
        if (meal) Object.assign(meal, data);
        showToast('Comida actualizada');
      } else if (mode === 'edit-fav') {
        const fav = state.favoriteMeals.find((f) => f.id === id);
        if (fav) Object.assign(fav, data);
        showToast('Favorita actualizada');
      } else if (mode === 'new-fav') {
        state.favoriteMeals.push({ id: uid('fav'), ...data });
        showToast('Favorita guardada');
      }
      saveState();
      closeDialog(document.getElementById('modal-meal'));
      refreshAll();
    });

    // --- Calendario ---
    document.getElementById('btn-cal-prev').addEventListener('click', () => {
      calMonth -= 1;
      if (calMonth < 0) { calMonth = 11; calYear -= 1; }
      renderCalendarView();
    });
    document.getElementById('btn-cal-next').addEventListener('click', () => {
      calMonth += 1;
      if (calMonth > 11) { calMonth = 0; calYear += 1; }
      renderCalendarView();
    });
    document.getElementById('btn-cal-today').addEventListener('click', () => {
      const now = new Date();
      calYear = now.getFullYear();
      calMonth = now.getMonth();
      selectedCalendarDate = toLocalISODate(now);
      renderCalendarView();
    });
    document.getElementById('cal-grid').addEventListener('click', (e) => {
      const cell = e.target.closest('[data-cal-date]');
      if (!cell) return;
      selectedCalendarDate = cell.dataset.calDate;
      renderCalendarView();
    });
    document.getElementById('cal-day-detail').addEventListener('click', (e) => {
      const calSub = e.target.closest('[data-cal-subtab]');
      if (calSub) {
        activeCalendarSubTab = calSub.dataset.calSubtab === 'nutricion' ? 'nutricion' : 'entrenamiento';
        saveNavState();
        renderCalendarDayDetail(selectedCalendarDate);
        return;
      }
      const jump = e.target.closest('[data-jump]');
      if (jump) {
        if (jump.dataset.jump === 'entrenar') { state.draft.date = jump.dataset.date; saveState(); }
        if (jump.dataset.jump === 'nutricion') { nutritionDate = jump.dataset.date; }
        switchTab(jump.dataset.jump);
        return;
      }
      const editSes = e.target.closest('[data-cal-edit-ses]');
      if (editSes) { openEditSessionModal(editSes.dataset.calEditSes); return; }
      const delSes = e.target.closest('[data-cal-del-ses]');
      if (delSes) {
        const id = delSes.dataset.calDelSes;
        askConfirm('Borrar sesión', 'Se eliminará esta sesión del calendario e historial.', () => {
          const target = state.sessions.find((s) => s.id === id);
          state.sessions = state.sessions.filter((s) => s.id !== id);
          if (target && !state.sessions.some((s) => s.date === target.date)) {
            if (state.completedWorkoutDates) delete state.completedWorkoutDates[target.date];
          }
          saveState();
          refreshAll();
          showToast('Sesión eliminada');
        }, 'Borrar');
        return;
      }
      const editMeal = e.target.closest('[data-cal-edit-meal]');
      if (editMeal) {
        const dStr = editMeal.dataset.calMealDate;
        const m = getMealsForDate(dStr).find((x) => x.id === editMeal.dataset.calEditMeal);
        if (m) openMealModal('edit-meal', m, dStr);
        return;
      }
      const editCardio = e.target.closest('[data-cal-edit-cardio]');
      if (editCardio) {
        openEditCardioModal(editCardio.dataset.calEditCardio);
        return;
      }
      const delCardio = e.target.closest('[data-cal-del-cardio]');
      if (delCardio) {
        const cid = delCardio.dataset.calDelCardio;
        askConfirm('Borrar cardio', 'Se eliminará este registro de cardio del calendario.', () => {
          state.cardioSessions = (state.cardioSessions || []).filter((c) => c.id !== cid);
          saveState();
          refreshAll();
          showToast('Cardio eliminado');
        }, 'Borrar');
        return;
      }
      const delMeal = e.target.closest('[data-cal-del-meal]');
      if (delMeal) {
        const dStr = delMeal.dataset.calMealDate;
        const meals = getMealsForDate(dStr);
        const meal = meals.find((x) => x.id === delMeal.dataset.calDelMeal);
        if (!meal) return;
        askConfirm('Borrar comida', `¿Eliminar "${meal.name}" de ${formatDateShort(dStr)}?`, () => {
          state.mealsByDate[dStr] = meals.filter((x) => x.id !== meal.id);
          if (!state.mealsByDate[dStr].length) delete state.mealsByDate[dStr];
          saveState();
          refreshAll();
          showToast('Comida eliminada');
        }, 'Borrar');
      }
    });
  }

  // -------------------- Registro de Service Worker --------------------
  function registerServiceWorker() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => { /* ignorar */ });
      });
    }
  }

  // -------------------- Arranque seguro --------------------
  function init() {
    try {
      syncDraftDateToTodayIfClean();
      applyTheme(state.theme);
      renderHeaderAvatar();
      syncUnitButtonsUI();
      setupDialogs();
      setupNumericGuards();
      bindEvents();
      updateTimerUI();
      startGlobalThumbAnimator();
      const savedNav = loadNavState();
      if (savedNav) {
        activeNutritionTab = savedNav.activeNutritionTab;
        activeProgressTab = savedNav.activeProgressTab;
        activeCalendarSubTab = savedNav.activeCalendarSubTab;
        activeTrainMode = savedNav.activeTrainMode;
        initSplashOverlay(true);
        switchTab(savedNav.activeTab);
        if (savedNav.activeTab === 'entrenar') setTrainMode(activeTrainMode);
      } else {
        initSplashOverlay(false);
        switchTab('inicio');
      }
      syncAllCustomSelects();
      loadFoodDatabase();
      loadProgressPhotos();
      registerServiceWorker();
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) refreshTimeSensitiveUI();
      });
      window.addEventListener('focus', refreshTimeSensitiveUI);
      if (!state.profile.onboardingDone) {
        showOnboarding();
      }
    } catch (err) {
      console.error('FITWIN init error:', err);
      showToast('Error al iniciar la vista (tus datos están seguros)', true);
    }
  }

  init();
})();
