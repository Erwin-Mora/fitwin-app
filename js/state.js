/* FITWIN v3.9.12 - js/state.js (Capa 3: estado centralizado, persistencia, migración y selectores compartidos) */
import {
  STORAGE_KEY, BACKUP_V1_KEY, BACKUP_V2_KEY, CORRUPT_BACKUP_KEY, NAV_STATE_KEY,
  HISTORY_PAGE_SIZE, LB_PER_KG, WEEKDAYS_ES, AVATAR_PRESETS, ROUTINES,
  FALLBACK_FOOD_DB, CARDIO_ACTIVITIES, LARGE_MUSCLES, RECOVERY_MUSCLE_KEYS, MUSCLE_LABELS, TIMER_SOUNDS, MEAL_SLOTS,
  DEFAULT_FAV_PORTION_GRAMS, normalizeRoutineId
} from './constants.js';
import {
  uid, normalizeText, slugify, toLocalISODate, parseISODate, parseDecimal,
  fmtNum, escapeHtml, clamp, detectVideoPlatform, resolveCanonicalMuscleKey,
  CATALOG_BY_ID, CATALOG_BY_NAME, getExerciseCatalogEntry, findGroupPresetByName,
  getProfileCustomPhoto, getProfileActiveAvatar, getAvatarMarkup,
  showToast, askConfirm, closeDialog, syncCustomSelect,
  unitLabel, toDisplayWeight, fromDisplayWeight, formatWeight, formatVolume
} from './utils.js';

export const hooks = {
  refreshAll: () => {},
  switchTab: () => {},
  setTrainMode: () => {},
  setProgressSubTab: () => {},
  setNutritionSubTab: () => {},
  setGlobalUnit: () => {},
  renderHomeView: () => {},
  renderTrainView: () => {},
  renderCardioPanel: () => {},
  renderProgressView: () => {},
  renderNutritionView: () => {},
  renderCalendarView: () => {},
  renderCalendarDayDetail: () => {},
  renderCalculatorResults: () => {},
  renderOnboardingImc: () => {},
  renderProfileImcBadge: () => {},
  populateCompareSelects: () => {},
  renderPhotoCompareContent: () => {},
  openRoutineGuideModal: () => {},
  openEditSessionModal: () => {},
  openEditDayModal: () => {},
  openEditCardioModal: () => {},
  openMealModal: () => {},
  openFoodLoggerModal: () => {},
  openTechniqueModal: () => {},
  showOnboarding: () => {},
  stopTechAnimInterval: () => {},
  syncDraftDateToTodayIfClean: () => false,
  updateTrainSummaryBars: () => {},
  loadFoodDatabase: () => {},
  loadProgressPhotos: () => {},
  setTimerPreset: () => {},
  updateTimerUI: () => {},
  refreshMuscleViews: () => {},
  syncWorkoutViews: () => {},
  syncTimerPrefsUI: () => {}
};
let stateReady = false;

// -------------------- Rutina efectiva (base + ajustes del usuario) --------------------
export function getEffectiveRoutine(routineId = null) {
  const fallbackId = stateReady ? state?.settings?.activeRoutine : 'ppl_ul';
  const id = normalizeRoutineId(routineId || fallbackId);
  const base = ROUTINES[id] || ROUTINES.ppl_ul;
  const custom = stateReady && state?.customRoutines && state.customRoutines[base.id];
  if (!custom || typeof custom !== 'object') {
    return { ...base, isEdited: false };
  }
  const week = Array.isArray(custom.week) && custom.week.length === 7
    ? custom.week.map((w, idx) => ({
        day: base.week[idx]?.day || w.day || '',
        label: String(w.label || (w.isRest ? 'Libre' : 'Entreno')),
        ...(w.sessionTitle ? { sessionTitle: String(w.sessionTitle) } : {}),
        isRest: Boolean(w.isRest)
      }))
    : base.week.map((w) => ({ ...w }));

  const rawDays = Array.isArray(custom.days) ? custom.days : base.days;
  const hasAnySessionTitle = week.some((w) => Boolean(w.sessionTitle));
  const days = rawDays.map((d) => {
    const titleNorm = normalizeText(d.title || '');
    const matchedWeekIdx = [];
    week.forEach((w, idx) => {
      if (w.isRest) return;
      if (w.sessionTitle) {
        if (normalizeText(w.sessionTitle) === titleNorm) matchedWeekIdx.push(idx);
      } else if (normalizeText(w.label) === titleNorm) {
        matchedWeekIdx.push(idx);
      } else if (!hasAnySessionTitle && Array.isArray(d.weekIndices) && d.weekIndices.includes(idx)) {
        matchedWeekIdx.push(idx);
      }
    });
    return {
      title: String(d.title || 'Sesión'),
      weekIndices: matchedWeekIdx,
      items: Array.isArray(d.items)
        ? d.items.map((it) => ({
            name: String(it.name || 'Ejercicio'),
            muscle: resolveCanonicalMuscleKey(it.muscle || 'fullbody'),
            sets: Math.max(1, Number(it.sets) || base.sets || 2),
            reps: String(it.reps || base.reps || '8-12'),
            type: it.type ? String(it.type) : ''
          }))
        : []
    };
  });

  const activeDaysCount = week.filter((w) => !w.isRest).length;
  return {
    ...base,
    week,
    days,
    daysPerWeek: activeDaysCount,
    isEdited: true
  };
}

// -------------------- Construcción limpia de plantilla según rutina --------------------
export function buildRoutineTemplate(routineId) {
  const r = getEffectiveRoutine(routineId);
  const sourceDays = r.days.length > 0
    ? r.days.filter((d) => Array.isArray(d.weekIndices) && d.weekIndices.length > 0)
    : ROUTINES.ppl_ul.days;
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

export function replaceTemplateWithRoutine(routineId) {
  const r = getEffectiveRoutine(routineId);
  // Al cambiar a Personalizado se conservan los grupos y ejercicios actuales sin sobrescribirlos
  if (r.id === 'personalizado') {
    state.settings.activeRoutine = 'personalizado';
    state.settings.restPreset = r.rest;
    return;
  }
  const tpl = buildRoutineTemplate(r.id);
  const prevById = new Map();
  const prevByGroupName = new Map();
  for (const prevEx of (state.exercises || [])) {
    prevById.set(prevEx.id, prevEx);
    prevByGroupName.set(`${prevEx.groupId}::${normalizeText(prevEx.name)}`, prevEx);
  }
  const mergedExercises = tpl.exercises.map((exObj) => {
    const prev = prevById.get(exObj.id) || prevByGroupName.get(`${exObj.groupId}::${normalizeText(exObj.name)}`);
    if (!prev) return exObj;
    return {
      ...exObj,
      ...(prev.unilateral ? { unilateral: true } : {}),
      ...(prev.technique ? { technique: prev.technique } : {}),
      ...(prev.videoUrl ? { videoUrl: prev.videoUrl } : {})
    };
  });
  const keepExIds = new Set(mergedExercises.map((e) => e.id));
  const nextDraftSets = {};
  for (const [k, v] of Object.entries(state.draft.setsByExercise || {})) {
    if (keepExIds.has(k)) nextDraftSets[k] = v;
  }
  // Limpieza de la plantilla activa; historial, PRs, nutrición y customRoutines se conservan intactos
  state.groups = tpl.groups;
  state.exercises = mergedExercises;
  state.draft.setsByExercise = nextDraftSets;
  if (!tpl.groups.some((g) => g.id === state.draft.activeGroupId)) {
    state.draft.activeGroupId = tpl.groups[0]?.id || '';
  }
  state.settings.activeRoutine = r.id;
  state.settings.restPreset = r.rest;
  if (!state.exercises.some((e) => e.id === selectedProgressExerciseId)) {
    selectedProgressExerciseId = state.exercises[0]?.id || '';
  }
}

export function requestRoutineSwitch(newRoutineId, sourceSelectEl = null) {
  const targetId = normalizeRoutineId(newRoutineId);
  const currentId = state.settings.activeRoutine;
  if (targetId === currentId) return;
  const routine = getEffectiveRoutine(targetId);
  if (!routine) return;
  // Revertir inmediatamente el selector para que si cancela conserve el valor actual
  if (sourceSelectEl) {
    sourceSelectEl.value = currentId;
    syncCustomSelect(sourceSelectEl);
  }

  if (routine.id === 'personalizado') {
    replaceTemplateWithRoutine('personalizado');
    hooks.setTimerPreset(routine.rest);
    saveState();
    hooks.refreshAll();
    const prefSel = document.getElementById('pref-routine');
    if (prefSel) {
      prefSel.value = 'personalizado';
      syncCustomSelect(prefSel);
    }
    showToast('Modo personalizado activo (ejercicios conservados)');
    return;
  }

  const editNote = routine.isEdited ? ' (se cargará tu versión editada)' : '';
  askConfirm(
    'Cambiar rutina',
    `Cambiar a la rutina ${routine.name}${editNote} reemplazará los ejercicios activos de tu plantilla actual. Tu historial, récords y otras rutinas editadas se conservarán. ¿Continuar?`,
    () => {
      replaceTemplateWithRoutine(routine.id);
      hooks.setTimerPreset(routine.rest);
      saveState();
      hooks.refreshAll();
      const prefSel = document.getElementById('pref-routine');
      if (prefSel) {
        prefSel.value = routine.id;
        syncCustomSelect(prefSel);
      }
      showToast(routine.isEdited ? `Rutina editada "${routine.name}" cargada` : `Rutina "${routine.name}" cargada`);
    },
    'Cambiar rutina'
  );
}

// -------------------- Estado inicial por defecto v4.0.0 --------------------
export const DEFAULT_HOME_ORDER = ['session', 'nutrition', 'hydration', 'body', 'progress', 'week', 'pr', 'photos'];
export const DEFAULT_HOME_FILTER_ORDER = ['entreno', 'nutricion', 'hidratacion', 'cuerpo', 'progreso'];
export const DEFAULT_HOME_MODULES = {
  session: true,
  nutrition: true,
  hydration: true,
  body: true,
  progress: true,
  week: false,
  pr: false,
  photos: false
};
const LEGACY_HOME_ORDER_V40 = 'session,progress,hydration,week,pr,photos';

export function normalizeHomeModules(rawMods) {
  const src = rawMods && typeof rawMods === 'object' ? rawMods : {};
  const out = {};
  for (const [key, defVal] of Object.entries(DEFAULT_HOME_MODULES)) {
    out[key] = typeof src[key] === 'boolean' ? src[key] : defVal;
  }
  return out;
}

export function normalizeHomeOrder(rawOrder) {
  if (Array.isArray(rawOrder) && rawOrder.join(',') === LEGACY_HOME_ORDER_V40) {
    return [...DEFAULT_HOME_ORDER];
  }
  const valid = new Set(DEFAULT_HOME_ORDER);
  const seen = new Set();
  const out = [];
  if (Array.isArray(rawOrder)) {
    for (const key of rawOrder) {
      if (typeof key === 'string' && valid.has(key) && !seen.has(key)) {
        seen.add(key);
        out.push(key);
      }
    }
  }
  for (const key of DEFAULT_HOME_ORDER) {
    if (!seen.has(key)) out.push(key);
  }
  return out;
}

export function normalizeHomeFilterOrder(rawOrder) {
  const valid = new Set(DEFAULT_HOME_FILTER_ORDER);
  const seen = new Set();
  const out = [];
  if (Array.isArray(rawOrder)) {
    for (const key of rawOrder) {
      if (typeof key === 'string' && valid.has(key) && !seen.has(key)) {
        seen.add(key);
        out.push(key);
      }
    }
  }
  for (const key of DEFAULT_HOME_FILTER_ORDER) {
    if (!seen.has(key)) out.push(key);
  }
  return out;
}

export function createDefaultState() {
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
      waterGoalMl: 2500,
      timerSound: 'classic',
      timerCustomSoundName: '',
      timerNotify: false,
      homeBentoReady: true,
      homeModules: { ...DEFAULT_HOME_MODULES },
      homeOrder: [...DEFAULT_HOME_ORDER],
      homeFilterOrder: [...DEFAULT_HOME_FILTER_ORDER]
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
      dailyActivity: 'sedentaria',
      gymDays: '3_4',
      experienceLevel: 'intermedio',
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
    waterLogByDate: {},
    favoriteMeals: [
      { id: 'fav_avena', name: 'Avena con proteína', kcal: 430, protein: 34, carbs: 52, fat: 9, portionGrams: 350 },
      { id: 'fav_pollo', name: 'Pollo con arroz', kcal: 610, protein: 48, carbs: 68, fat: 14, portionGrams: 400 },
      { id: 'fav_yogur', name: 'Yogurt griego con fruta', kcal: 260, protein: 20, carbs: 28, fat: 6, portionGrams: 250 }
    ],
    customFoods: [],
    customRecipes: [],
    customRoutines: {}
  };
}

// -------------------- Migración automática v1 / v2 -> v3 --------------------
export function migrateToV3(raw) {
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

export function sanitizeState(raw) {
  const base = createDefaultState();
  if (!raw || typeof raw !== 'object') return base;

  const theme = raw.theme === 'light' ? 'light' : 'dark';
  const rawWg = Number(raw.settings?.weeklyGoal);
  const rawWaterGoal = Number(raw.settings?.waterGoalMl);
  const validSounds = new Set(TIMER_SOUNDS.map((s) => s.id).concat(['custom']));
  const rawSound = String(raw.settings?.timerSound || 'classic');
  const settings = {
    unit: raw.settings?.unit === 'lb' ? 'lb' : 'kg',
    autoRestTimer: Boolean(raw.settings?.autoRestTimer),
    restPreset: [60, 90, 120, 180].includes(Number(raw.settings?.restPreset)) ? Number(raw.settings.restPreset) : 90,
    activeRoutine: normalizeRoutineId(raw.settings?.activeRoutine),
    weeklyGoal: Number.isInteger(rawWg) && rawWg >= 1 && rawWg <= 7 ? rawWg : null,
    waterGoalMl: Number.isFinite(rawWaterGoal) && rawWaterGoal >= 500 ? clamp(Math.round(rawWaterGoal), 500, 8000) : 2500,
    timerSound: validSounds.has(rawSound) ? rawSound : 'classic',
    timerCustomSoundName: typeof raw.settings?.timerCustomSoundName === 'string' ? raw.settings.timerCustomSoundName.trim().slice(0, 80) : '',
    timerNotify: Boolean(raw.settings?.timerNotify),
    homeBentoReady: true,
    homeModules: raw.settings?.homeBentoReady
      ? normalizeHomeModules(raw.settings?.homeModules)
      : {
          ...DEFAULT_HOME_MODULES,
          session: raw.settings?.homeModules?.session !== false,
          nutrition: raw.settings?.homeModules?.nutrition !== false,
          hydration: raw.settings?.homeModules?.hydration !== false,
          body: raw.settings?.homeModules?.body !== false,
          progress: raw.settings?.homeModules?.progress !== false
        },
    homeOrder: normalizeHomeOrder(raw.settings?.homeOrder),
    homeFilterOrder: normalizeHomeFilterOrder(raw.settings?.homeFilterOrder)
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
    dailyActivity: ['sedentaria', 'ligera', 'activa'].includes(rp.dailyActivity) ? rp.dailyActivity : 'sedentaria',
    gymDays: ['0_2', '3_4', '5_6', '7'].includes(rp.gymDays) ? rp.gymDays : '3_4',
    experienceLevel: ['novato', 'intermedio', 'avanzado'].includes(rp.experienceLevel) ? rp.experienceLevel : 'intermedio',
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
  const normRange = (arr) => (
    Array.isArray(arr) && arr.length === 2 && Number.isFinite(Number(arr[0])) && Number.isFinite(Number(arr[1]))
      ? [Math.max(0, Math.round(Number(arr[0]))), Math.max(0, Math.round(Number(arr[1])))]
      : null
  );
  const rawRanges = g.ranges && typeof g.ranges === 'object' ? g.ranges : null;
  const pR = rawRanges ? normRange(rawRanges.protein) : null;
  const cR = rawRanges ? normRange(rawRanges.carbs) : null;
  const fR = rawRanges ? normRange(rawRanges.fat) : null;
  const nutritionGoal = {
    kcal: clamp(Math.round(Number(g.kcal) || base.nutritionGoal.kcal), 500, 10000),
    protein: clamp(Math.round(Number(g.protein) >= 0 ? Number(g.protein) : base.nutritionGoal.protein), 0, 600),
    carbs: clamp(Math.round(Number(g.carbs) >= 0 ? Number(g.carbs) : base.nutritionGoal.carbs), 0, 1200),
    fat: clamp(Math.round(Number(g.fat) >= 0 ? Number(g.fat) : base.nutritionGoal.fat), 0, 400),
    ...(pR && cR && fR ? { ranges: { protein: pR, carbs: cR, fat: fR } } : {})
  };

  const validSlots = new Set(MEAL_SLOTS.map((s) => s.id));
  const mealsByDate = {};
  if (raw.mealsByDate && typeof raw.mealsByDate === 'object') {
    for (const [dateKey, list] of Object.entries(raw.mealsByDate)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !Array.isArray(list)) continue;
      mealsByDate[dateKey] = list
        .filter((m) => m && typeof m.id === 'string' && typeof m.name === 'string')
        .map((m) => ({
          id: m.id,
          name: m.name.trim().slice(0, 100) || 'Comida',
          kcal: Math.max(0, Number(m.kcal) || 0),
          protein: Math.max(0, Number(m.protein) || 0),
          carbs: Math.max(0, Number(m.carbs) || 0),
          fat: Math.max(0, Number(m.fat) || 0),
          time: String(m.time || ''),
          ...(validSlots.has(m.mealSlot) ? { mealSlot: m.mealSlot } : {}),
          ...(typeof m.note === 'string' && m.note.trim() ? { note: m.note.trim().slice(0, 120) } : {}),
          ...(typeof m.recipeId === 'string' && m.recipeId.trim() ? { recipeId: m.recipeId.trim().slice(0, 64) } : {}),
          ...(Array.isArray(m.ingredients) && m.ingredients.length
            ? {
                ingredients: m.ingredients
                  .filter((ing) => ing && typeof ing.name === 'string')
                  .map((ing) => ({
                    foodId: typeof ing.foodId === 'string' ? ing.foodId : '',
                    name: ing.name.trim().slice(0, 60) || 'Ingrediente',
                    qty: Math.max(0, Number(ing.qty) || 0),
                    qtyUnit: String(ing.qtyUnit || 'g').slice(0, 20),
                    ...(Number.isFinite(Number(ing.grams)) && Number(ing.grams) > 0 ? { grams: Math.round(Number(ing.grams) * 10) / 10 } : {}),
                    kcal: Math.max(0, Number(ing.kcal) || 0),
                    protein: Math.max(0, Number(ing.protein) || 0),
                    carbs: Math.max(0, Number(ing.carbs) || 0),
                    fat: Math.max(0, Number(ing.fat) || 0)
                  }))
              }
            : {}),
          foodId: typeof m.foodId === 'string' ? m.foodId : undefined,
          qty: Number.isFinite(Number(m.qty)) ? Number(m.qty) : undefined,
          qtyUnit: typeof m.qtyUnit === 'string' ? m.qtyUnit : undefined,
          ...(Number.isFinite(Number(m.amount)) && Number(m.amount) > 0 ? { amount: Number(m.amount) } : {}),
          ...(typeof m.unit === 'string' && m.unit.trim() ? { unit: m.unit.trim().slice(0, 24) } : {}),
          ...(Number.isFinite(Number(m.portionGrams)) && Number(m.portionGrams) > 0 ? { portionGrams: Math.round(Number(m.portionGrams) * 10) / 10 } : {}),
          ...(m.baseMacros && typeof m.baseMacros === 'object'
            && Number.isFinite(Number(m.baseMacros.kcal)) && Number(m.baseMacros.kcal) >= 0
            ? {
                baseMacros: {
                  kcal: Math.max(0, Number(m.baseMacros.kcal) || 0),
                  protein: Math.max(0, Number(m.baseMacros.protein) || 0),
                  carbs: Math.max(0, Number(m.baseMacros.carbs) || 0),
                  fat: Math.max(0, Number(m.baseMacros.fat) || 0)
                }
              }
            : {})
        }));
    }
  }

  const favoriteMeals = Array.isArray(raw.favoriteMeals)
    ? raw.favoriteMeals
        .filter((m) => m && typeof m.id === 'string' && typeof m.name === 'string')
        .map((m) => {
          const cleanName = m.name.trim().slice(0, 60) || 'Favorita';
          const out = {
            id: m.id,
            name: cleanName,
            kcal: Math.max(0, Number(m.kcal) || 0),
            protein: Math.max(0, Number(m.protein) || 0),
            carbs: Math.max(0, Number(m.carbs) || 0),
            fat: Math.max(0, Number(m.fat) || 0)
          };
          if (Number.isFinite(Number(m.portionGrams)) && Number(m.portionGrams) > 0) {
            out.portionGrams = Math.round(Number(m.portionGrams) * 10) / 10;
          } else if (m.portionGrams === 0 || m.portionGrams === null) {
            out.portionGrams = 0;
          } else {
            const defPg = DEFAULT_FAV_PORTION_GRAMS[m.id] || DEFAULT_FAV_PORTION_GRAMS[normalizeText(cleanName)];
            if (defPg > 0) out.portionGrams = defPg;
          }
          return out;
        })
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
                  ...(Number.isFinite(Number(ing.grams)) && Number(ing.grams) > 0 ? { grams: Math.round(Number(ing.grams) * 10) / 10 } : {}),
                  kcal: Math.max(0, Number(ing.kcal) || 0),
                  protein: Math.max(0, Number(ing.protein) || 0),
                  carbs: Math.max(0, Number(ing.carbs) || 0),
                  fat: Math.max(0, Number(ing.fat) || 0)
                }))
            : [];
          let portionGrams = Number.isFinite(Number(r.portionGrams)) && Number(r.portionGrams) > 0
            ? Math.round(Number(r.portionGrams) * 10) / 10
            : 0;
          if (!portionGrams && ingredients.length) {
            let sumG = 0;
            for (const ing of ingredients) {
              if (Number(ing.grams) > 0) sumG += Number(ing.grams);
              else {
                const u = String(ing.qtyUnit || '').trim().toLowerCase();
                if (u === 'g' || u === 'ml') sumG += Number(ing.qty) || 0;
                else if (u === 'kg') sumG += (Number(ing.qty) || 0) * 1000;
              }
            }
            if (sumG > 0) portionGrams = Math.round(sumG);
          }
          return {
            id: r.id,
            name: r.name.trim().slice(0, 60) || 'Receta',
            ingredients,
            ...(portionGrams > 0 ? { portionGrams } : {}),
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
          const rawAct = cs.activity === 'subir_escaleras' ? 'escaladora' : cs.activity;
          const actKey = CARDIO_ACTIVITIES[rawAct] ? rawAct : 'caminadora';
          const intKey = ['baja', 'media', 'alta'].includes(cs.intensity) ? cs.intensity : 'media';
          const rawSec = Number(cs.durationSeconds);
          const hasExactSec = Number.isFinite(rawSec) && rawSec > 0;
          const rawMins = Number(cs.minutes);
          const durationSeconds = hasExactSec
            ? clamp(Math.round(rawSec), 1, 36000)
            : (Number.isFinite(rawMins) && rawMins > 0 ? clamp(Math.round(rawMins * 60), 1, 36000) : 60);
          const exactMinutes = durationSeconds / 60;
          const mins = clamp(Number((hasExactSec ? exactMinutes : (Number.isFinite(rawMins) && rawMins > 0 ? rawMins : exactMinutes)).toFixed(2)), 0.01, 600);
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
            durationSeconds,
            intensity: intKey,
            distanceKm: Number.isFinite(dist) && dist > 0 ? Number(dist.toFixed(2)) : null,
            met: Number(met.toFixed(2)),
            weightUsedKg: Number(weightUsedKg.toFixed(1)),
            kcal: Number.isFinite(Number(cs.kcal)) && Number(cs.kcal) >= 0
              ? Math.round(Number(cs.kcal))
              : Math.round(((met * 3.5 * weightUsedKg) / 200) * exactMinutes),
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

  const inferWaterLabel = (ml) => {
    if (ml === 250) return 'Vaso';
    if (ml === 500) return 'Botella';
    if (ml === 750) return 'Termo';
    return 'Personalizado';
  };
  const waterLogByDate = {};
  if (raw.waterLogByDate && typeof raw.waterLogByDate === 'object') {
    for (const [dKey, arr] of Object.entries(raw.waterLogByDate)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dKey) || !Array.isArray(arr)) continue;
      const clean = arr
        .map((entry) => {
          if (entry && typeof entry === 'object') {
            const ml = Math.round(Number(entry.ml));
            if (!Number.isFinite(ml) || ml < 1 || ml > 5000) return null;
            const time = typeof entry.time === 'string' && /^\d{2}:\d{2}$/.test(entry.time) ? entry.time : '--:--';
            const label = String(entry.label || inferWaterLabel(ml)).trim().slice(0, 24) || 'Toma';
            return { time, ml, label };
          }
          const ml = Math.round(Number(entry));
          if (!Number.isFinite(ml) || ml < 1 || ml > 5000) return null;
          return { time: '--:--', ml, label: inferWaterLabel(ml) };
        })
        .filter(Boolean)
        .slice(-40);
      if (clean.length) waterLogByDate[dKey] = clean;
    }
  }

  // Limpiar banderas fantasma en completedWorkoutDates si la fecha no tiene series reales
  for (const dKey of Object.keys(completedWorkoutDates)) {
    const hasRealSets = sessions.some((s) => s.date === dKey && Array.isArray(s.entries) && s.entries.some((en) => Array.isArray(en.sets) && en.sets.length > 0));
    if (!hasRealSets) delete completedWorkoutDates[dKey];
  }

  const customRoutines = {};
  if (raw.customRoutines && typeof raw.customRoutines === 'object') {
    for (const [rKey, rVal] of Object.entries(raw.customRoutines)) {
      if (!ROUTINES[rKey] || !rVal || typeof rVal !== 'object') continue;
      const baseR = ROUTINES[rKey];
      const week = Array.isArray(rVal.week) && rVal.week.length === 7
        ? rVal.week.map((w, idx) => ({
            day: baseR.week[idx]?.day || String(w?.day || ''),
            label: String(w?.label || (w?.isRest ? 'Libre' : 'Entreno')).slice(0, 32),
            ...(w?.sessionTitle ? { sessionTitle: String(w.sessionTitle).slice(0, 40) } : {}),
            isRest: Boolean(w?.isRest)
          }))
        : baseR.week.map((w) => ({ ...w }));
      const days = Array.isArray(rVal.days)
        ? rVal.days.map((d) => ({
            title: String(d?.title || 'Sesión').slice(0, 40),
            weekIndices: Array.isArray(d?.weekIndices) ? d.weekIndices.filter((n) => Number.isInteger(n) && n >= 0 && n <= 6) : [],
            items: Array.isArray(d?.items)
              ? d.items.map((it) => {
                  const mk = resolveCanonicalMuscleKey(it?.muscle || 'fullbody');
                  return {
                    name: String(it?.name || 'Ejercicio').slice(0, 60),
                    muscle: mk === 'hombro-posterior' ? 'hombros' : mk,
                    sets: clamp(Math.round(Number(it?.sets) || baseR.sets || 2), 1, 10),
                    reps: String(it?.reps || baseR.reps || '8-12').slice(0, 20),
                    type: it?.type ? String(it.type).slice(0, 24) : ''
                  };
                })
              : []
          }))
        : baseR.days.map((d) => ({ ...d, items: d.items.map((it) => ({ ...it })) }));
      customRoutines[rKey] = { week, days };
    }
  }

  // Migración v3.9.9: unificar grupo histórico "Hombro posterior" dentro de "Hombros" sin perder datos
  const rearGroups = groups.filter((g) => (
    g.muscle === 'hombro-posterior'
    || normalizeText(g.name) === 'hombro posterior'
    || normalizeText(g.name) === 'deltoide posterior'
  ));
  if (rearGroups.length > 0) {
    let shouldersGroup = groups.find((g) => g.muscle === 'hombros' || normalizeText(g.name) === 'hombros');
    if (!shouldersGroup) {
      shouldersGroup = { id: 'grp_hombros', name: 'Hombros', muscle: 'hombros' };
      groups.push(shouldersGroup);
    }
    const rearIds = new Set(rearGroups.map((g) => g.id));
    const existingShoulderExNames = new Set(
      exercises.filter((e) => e.groupId === shouldersGroup.id).map((e) => normalizeText(e.name))
    );
    const dedupedExercises = [];
    for (const ex of exercises) {
      if (rearIds.has(ex.groupId)) {
        const key = normalizeText(ex.name);
        if (existingShoulderExNames.has(key)) continue;
        existingShoulderExNames.add(key);
        dedupedExercises.push({ ...ex, groupId: shouldersGroup.id });
      } else {
        dedupedExercises.push(ex);
      }
    }
    exercises.length = 0;
    exercises.push(...dedupedExercises);
    const filteredGroups = groups.filter((g) => !rearIds.has(g.id));
    groups.length = 0;
    groups.push(...filteredGroups);
    if (rearIds.has(draft.activeGroupId)) draft.activeGroupId = shouldersGroup.id;
    for (const ses of sessions) {
      for (const en of ses.entries) {
        if (rearIds.has(en.groupId) || normalizeText(en.groupName) === 'hombro posterior' || normalizeText(en.groupName) === 'deltoide posterior') {
          en.groupId = shouldersGroup.id;
          en.groupName = shouldersGroup.name;
        }
      }
    }
  }

  // Unificar nombres históricos de grupos usando groupId actual (evita chips duplicados tras renombrar)
  const groupNameById = new Map(groups.map((g) => [g.id, g.name]));
  const exGroupById = new Map(exercises.map((e) => [e.id, e.groupId]));
  for (const ses of sessions) {
    for (const en of ses.entries) {
      if ((!en.groupId || !groupNameById.has(en.groupId)) && en.exerciseId && exGroupById.has(en.exerciseId)) {
        en.groupId = exGroupById.get(en.exerciseId);
      }
      if (en.groupId && groupNameById.has(en.groupId)) {
        en.groupName = groupNameById.get(en.groupId);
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
    waterLogByDate,
    favoriteMeals,
    customFoods,
    customRecipes,
    customRoutines
  };
}

export function loadState() {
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

export function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_err) {
    showToast('No se pudo guardar en el dispositivo', true);
  }
}

// -------------------- Estado de UI en memoria --------------------
export let state = loadState();
stateReady = true;
export let activeTab = 'inicio';
export let activeNutritionTab = 'hoy';
export let nutritionDate = toLocalISODate();
export let selectedCalendarDate = toLocalISODate();
export const todayObj = new Date();
export let calYear = todayObj.getFullYear();
export let calMonth = todayObj.getMonth();

export let selectedProgressExerciseId = state.exercises[0]?.id || '';
export let progressMetric = 'weight';
export let progressSideFilter = 'both';
export let progressSearchTerm = '';
export let historyLimit = HISTORY_PAGE_SIZE;

export let activeTechniqueExerciseId = null;
export let editingSessionCopy = null;
export let selectedFoodId = null;
export let selectedFoodMode = 'portion';
export let recipeEditId = '';
export let recipeDraftIngredients = [];
export let recipePickerFoodId = null;
export let recipePickerMode = 'portion';
export let mealAutoFoodId = null;
export let calcGoalType = state.profile.goalType || 'volumen';
export let activeTrainMode = 'fuerza';
export let activeCardioIntensity = 'media';
export let editCardioIntensity = 'media';
export let lastExerciseMismatchKey = '';
export let energyWeekOffset = 0;
export let selectedEnergyDayIdx = null;
export let progressPhotosCache = [];
export let pendingPhotoDataUrl = '';
export let activeViewerPhotoId = null;
export let recoveryShowAll = false;
export let lastHomeSessionGroupId = '';
export let lastHomePrExerciseId = '';
export let trainGroupFilter = 'todos';
export let activeProgressTab = 'fuerza';
export let activeCalendarSubTab = 'entrenamiento';

// Base de alimentos cargada dinámicamente + resultados online (Open Food Facts)
export let loadedFoodDb = FALLBACK_FOOD_DB;
export let onlineFoodResults = [];
export let onlineFoodQuery = '';
export let onlineFoodLoading = false;
export let onlineFoodError = '';

// Onboarding temporal
export let obStep = 1;
export let obTemp = {
  avatar: getProfileActiveAvatar(state.profile),
  customPhoto: getProfileCustomPhoto(state.profile),
  avatarType: state.profile.avatarType,
  avatarId: state.profile.avatarId,
  avatarDataUrl: getProfileCustomPhoto(state.profile),
  goalType: state.profile.goalType || 'volumen',
  routine: normalizeRoutineId(state.settings.activeRoutine)
};

export let sessionQuoteIndex = 0;
export let splashTimeoutId = null;
export let splashDismissed = false;
export let activeCustomSelectId = null;




// Cronómetro de descanso
export const restTimer = {
  preset: state.settings.restPreset || 90,
  remaining: state.settings.restPreset || 90,
  total: state.settings.restPreset || 90,
  running: false,
  endAt: null,
  intervalId: null
};


// -------------------- Tema, avatar, unidades y navegación --------------------
export function applyTheme(theme) {
  state.theme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', state.theme);
  const metaTheme = document.getElementById('meta-theme-color');
  if (metaTheme) {
    metaTheme.setAttribute('content', state.theme === 'dark' ? '#080A0D' : '#F2F4F8');
  }
  const optDark = document.getElementById('theme-opt-dark');
  const optLight = document.getElementById('theme-opt-light');
  if (optDark && optLight) {
    optDark.classList.toggle('is-active', state.theme === 'dark');
    optLight.classList.toggle('is-active', state.theme === 'light');
  }
}

export function renderHeaderAvatar() {
  const btn = document.getElementById('btn-profile');
  if (btn) btn.innerHTML = getAvatarMarkup(state.profile);
}

export function syncUnitButtonsUI() {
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


export function saveNavState() {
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

export function loadNavState() {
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


// ==========================================================
// ESTADO REAL DEL ENTRENO (Sin iniciar / En progreso / Completado)
// ==========================================================
export function reconcileWorkoutDateStatus(dateStr) {
  if (!dateStr) return;
  state.sessions = state.sessions
    .map((s) => {
      if (s.date !== dateStr) return s;
      const cleanEntries = Array.isArray(s.entries)
        ? s.entries.filter((en) => Array.isArray(en.sets) && en.sets.length > 0)
        : [];
      return cleanEntries.length ? { ...s, entries: cleanEntries } : null;
    })
    .filter(Boolean);

  const hasSavedSets = state.sessions.some(
    (s) => s.date === dateStr && Array.isArray(s.entries) && s.entries.some((en) => Array.isArray(en.sets) && en.sets.length > 0)
  );
  if (!hasSavedSets && state.completedWorkoutDates && state.completedWorkoutDates[dateStr]) {
    delete state.completedWorkoutDates[dateStr];
  }
}

export function getPlannedWorkoutTargetForDate(iso) {
  const r = getEffectiveRoutine(state.settings.activeRoutine);
  const d = parseISODate(iso);
  const monIdx = (d.getDay() + 6) % 7; // 0 = Lun ... 6 = Dom

  // 1) Si coincide con un día planificado de la rutina activa (personalizada o base)
  if (r.days && r.days.length > 0) {
    const plannedDay = r.days.find((day) => Array.isArray(day.weekIndices) && day.weekIndices.includes(monIdx));
    if (plannedDay && Array.isArray(plannedDay.items) && plannedDay.items.length > 0) {
      const plannedSets = plannedDay.items.reduce((acc, it) => acc + (Number(it.sets) || r.sets || 2), 0);
      const muscleKeys = new Set(plannedDay.items.map((it) => {
        const mk = resolveCanonicalMuscleKey(it.muscle);
        return mk === 'hombro-posterior' ? 'hombros' : mk;
      }));
      const plannedGroupIds = state.groups
        .filter((g) => muscleKeys.has(resolveCanonicalMuscleKey(g.muscle, g.name)))
        .map((g) => g.id);
      return { plannedSets, plannedExercises: plannedDay.items.length, dayTitle: plannedDay.title, isRestOrCustom: false, plannedGroupIds };
    }
  }

  // 2) Día libre o rutina personalizada: referencia de 8 series
  return { plannedSets: 8, plannedExercises: 3, dayTitle: '', isRestOrCustom: true, plannedGroupIds: [] };
}

export function getWorkoutProgressForDate(iso) {
  const todayISO = toLocalISODate();
  const daySessions = state.sessions.filter((s) => s.date === iso);
  let savedSets = 0;
  let totalVolKg = 0;
  const completedExIds = new Set();

  for (const s of daySessions) {
    for (const en of (s.entries || [])) {
      const cnt = Array.isArray(en.sets) ? en.sets.length : 0;
      savedSets += cnt;
      if (cnt > 0) completedExIds.add(en.exerciseId || en.exerciseName);
      for (const st of (en.sets || [])) totalVolKg += computeSavedSetVolumeKg(st);
    }
  }

  const completedExercises = completedExIds.size;
  const { plannedSets, plannedExercises } = getPlannedWorkoutTargetForDate(iso);

  // Fuente real única: sin series guardadas, el estado SIEMPRE es idle (0%)
  if (savedSets === 0) {
    return {
      status: 'idle',
      label: 'Sin iniciar',
      pillClass: '',
      totalSets: 0,
      savedSets: 0,
      totalVolKg: 0,
      plannedSets,
      completedExercises: 0,
      plannedExercises,
      ratio: 0
    };
  }

  const explicitCompleted = Boolean(state.completedWorkoutDates && state.completedWorkoutDates[iso])
    || daySessions.some((s) => s.completed === true);
  // Compatibilidad hacia atrás: sesiones históricas guardadas en días pasados sin completed === false
  const isLegacyPastCompleted = iso < todayISO && daySessions.some((s) => s.completed !== false);

  if (explicitCompleted || isLegacyPastCompleted) {
    return {
      status: 'completed',
      label: 'Entreno completado',
      pillClass: 'is-done',
      totalSets: savedSets,
      savedSets,
      totalVolKg,
      plannedSets,
      completedExercises,
      plannedExercises,
      ratio: 1
    };
  }

  return {
    status: 'in_progress',
    label: `En progreso · ${savedSets} / ${plannedSets} series`,
    pillClass: 'is-progress',
    totalSets: savedSets,
    savedSets,
    totalVolKg,
    plannedSets,
    completedExercises,
    plannedExercises,
    ratio: clamp(savedSets / Math.max(1, plannedSets), 0.05, 0.95)
  };
}

export function isWorkoutCompletedOnDate(iso) {
  return getWorkoutProgressForDate(iso).status === 'completed';
}


export function getTodayRoutineSessionInfo(now = new Date()) {
  const monIdx = (now.getDay() + 6) % 7;
  const rawWd = WEEKDAYS_ES[now.getDay()] || 'hoy';
  const dayName = rawWd.charAt(0).toUpperCase() + rawWd.slice(1);
  const routine = getEffectiveRoutine(state.settings.activeRoutine);

  if (routine.id === 'personalizado') {
    return {
      isRest: false,
      isCustom: true,
      dayName,
      planLabel: 'Personalizada',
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
      dayName,
      planLabel: 'Día libre',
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
      dayName,
      planLabel: weekSlot.label,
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
  const realExCount = (routine.isEdited && Array.isArray(dayPlan.items))
    ? dayPlan.items.length
    : state.exercises.filter((ex) => {
        if (!seenIds.has(ex.groupId)) return false;
        if (!ex.dayLabel) return true;
        return ex.dayLabel.split(' · ').some((lbl) => normalizeText(lbl) === dayTitleNorm);
      }).length;

  return {
    isRest: false,
    isCustom: false,
    dayName,
    planLabel: dayPlan.title,
    badge: routine.shortName,
    title: `${dayName} · ${dayPlan.title} · ${realExCount} ${realExCount === 1 ? 'ejercicio' : 'ejercicios'}`,
    subtitle: matchedGroups.length === 0 ? 'Los grupos de esta sesión fueron eliminados de tu plantilla.' : '',
    muscles: matchedGroups.map((g) => g.name),
    matchedGroupIds,
    firstGroupId: matchedGroupIds[0] || '',
    firstMuscleKey: matchedGroups[0]?.muscle || null
  };
}


// -------------------- Helpers de series bilaterales / unilaterales --------------------
export function computeDraftSetVolumeKg(s, isUnilateral) {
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

export function computeSavedSetVolumeKg(st) {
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

export function computeSavedSetPeak(st) {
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

export function formatUnilateralBreakdown(st) {
  if (!st || !st.unilateral) return '';
  const wL = Number(st.weightLeft) || 0;
  const rL = Number(st.repsLeft) || 0;
  const wR = Number(st.weightRight) || 0;
  const rR = Number(st.repsRight) || 0;
  return `Izq ${formatWeight(wL)}×${fmtNum(rL, 0)} · Der ${formatWeight(wR)}×${fmtNum(rR, 0)}`;
}

export function computeUnilateralBalance(st) {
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

export function formatSavedSetText(st) {
  if (!st) return '';
  if (st.unilateral) return formatUnilateralBreakdown(st);
  return `${formatWeight(st.weight)}×${fmtNum(st.reps, 0)}`;
}


// -------------------- Helper de notas de series --------------------
export function renderSetNotesHtml(sets) {
  const noted = (sets || [])
    .map((st, idx) => ({ num: idx + 1, note: String(st.note || '').trim() }))
    .filter((item) => item.note);
  if (!noted.length) return '';
  return `<div class="history-entry-notes">${noted.map((n) => (
    `<div class="entry-note-item"><span class="entry-note-tag">Nota (Serie ${n.num}):</span> &ldquo;${escapeHtml(n.note)}&rdquo;</div>`
  )).join('')}</div>`;
}


export function getDefaultMealSlotForTime(timeOrDate = new Date()) {
  let mins = null;
  if (typeof timeOrDate === 'string') {
    const m = /^(\d{1,2}):(\d{2})/.exec(timeOrDate.trim());
    if (m) mins = Number(m[1]) * 60 + Number(m[2]);
  } else if (timeOrDate instanceof Date && !Number.isNaN(timeOrDate.getTime())) {
    mins = timeOrDate.getHours() * 60 + timeOrDate.getMinutes();
  }
  if (mins === null) {
    const now = new Date();
    mins = now.getHours() * 60 + now.getMinutes();
  }
  // 05:00–10:59 Desayuno | 11:00–15:29 Almuerzo | 15:30–18:29 Snacks | 18:30–04:59 Merienda / Cena
  if (mins >= 300 && mins < 660) return 'desayuno';
  if (mins >= 660 && mins < 930) return 'almuerzo';
  if (mins >= 930 && mins < 1110) return 'snacks';
  return 'merienda';
}

export function resolveMealSlot(meal) {
  if (meal && MEAL_SLOTS.some((s) => s.id === meal.mealSlot)) return meal.mealSlot;
  if (meal && typeof meal.time === 'string' && /^\d{1,2}:\d{2}/.test(meal.time.trim())) {
    return getDefaultMealSlotForTime(meal.time.trim());
  }
  return 'otros';
}

export function getMealSlotLabel(slotId) {
  const found = MEAL_SLOTS.find((s) => s.id === slotId);
  return found ? found.label : 'Otras comidas';
}

export function getNutritionGoalRanges(goal = state.nutritionGoal) {
  const g = goal || { protein: 160, carbs: 260, fat: 75 };
  const r = g.ranges;
  const ok = (arr) => Array.isArray(arr) && arr.length === 2 && Number.isFinite(Number(arr[0])) && Number.isFinite(Number(arr[1]));
  if (r && ok(r.protein) && ok(r.carbs) && ok(r.fat)) {
    return {
      protein: [Math.round(Number(r.protein[0])), Math.round(Number(r.protein[1]))],
      carbs: [Math.round(Number(r.carbs[0])), Math.round(Number(r.carbs[1]))],
      fat: [Math.round(Number(r.fat[0])), Math.round(Number(r.fat[1]))]
    };
  }
  const p = Number(g.protein) || 0;
  const c = Number(g.carbs) || 0;
  const f = Number(g.fat) || 0;
  return {
    protein: [Math.max(0, Math.round(p * 0.9)), Math.round(p * 1.1)],
    carbs: [Math.max(0, Math.round(c * 0.89)), Math.round(c * 1.11)],
    fat: [Math.max(0, Math.round(f * 0.85)), Math.round(f * 1.15)]
  };
}

export function getMealsForDate(dateStr) {
  return Array.isArray(state.mealsByDate[dateStr]) ? state.mealsByDate[dateStr] : [];
}

export function computeDayNutritionTotals(dateStr) {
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

export function isKcalGoalMet(dateStr) {
  if (!getMealsForDate(dateStr).length) return false;
  const goal = state.nutritionGoal.kcal;
  if (goal <= 0) return false;
  const ratio = computeDayNutritionTotals(dateStr).kcal / goal;
  return ratio >= 0.85 && ratio <= 1.15;
}


export function getAllFoods() {
  return [
    ...state.customFoods.map((f) => ({ ...f, isCustom: true })),
    ...loadedFoodDb.map((f) => ({ ...f, isCustom: false }))
  ];
}

export function findFoodById(id) {
  return getAllFoods().find((f) => f.id === id)
    || onlineFoodResults.find((f) => f.id === id)
    || null;
}

export function getGroupById(id) {
  return state.groups.find((g) => g.id === id) || null;
}

export function resolveGroupName(groupId, fallbackName = 'General') {
  if (groupId) {
    const grp = getGroupById(groupId);
    if (grp && grp.name) return grp.name;
  }
  return fallbackName || 'General';
}

export function renameGroupEverywhere(groupId, newName) {
  if (!groupId || !newName) return;
  for (const ses of (state.sessions || [])) {
    for (const en of (ses.entries || [])) {
      if (en.groupId === groupId) en.groupName = newName;
    }
  }
}

export function getDefaultWeeklyGoal() {
  const r = getEffectiveRoutine(state.settings.activeRoutine);
  return r.daysPerWeek > 0 ? r.daysPerWeek : 3;
}

export function getWeeklyWorkoutGoal() {
  const g = Number(state.settings?.weeklyGoal);
  return Number.isInteger(g) && g >= 1 && g <= 7 ? g : getDefaultWeeklyGoal();
}

// -------------------- Recuperación muscular compartida (Inicio y Progreso → Cuerpo) --------------------
export function resolveSessionEntryMuscleKey(en) {
  const exObj = en.exerciseId ? state.exercises.find((e) => e.id === en.exerciseId) : null;
  if (exObj) {
    const cat = getExerciseCatalogEntry(exObj);
    if (cat && cat.muscleKey && cat.muscleKey !== 'fullbody') {
      return cat.muscleKey === 'hombro-posterior' ? 'hombros' : cat.muscleKey;
    }
  }
  const catByName = CATALOG_BY_NAME.get(normalizeText(en.exerciseName));
  if (catByName && catByName.muscleKey && catByName.muscleKey !== 'fullbody') {
    return catByName.muscleKey === 'hombro-posterior' ? 'hombros' : catByName.muscleKey;
  }
  const grp = en.groupId ? getGroupById(en.groupId) : null;
  const resolved = resolveCanonicalMuscleKey(grp?.muscle || en.groupName, grp?.name || en.groupName);
  return resolved === 'hombro-posterior' ? 'hombros' : resolved;
}

export function getWorkoutSessionTimestampMs(ses) {
  if (Number.isFinite(ses.createdAt) && ses.createdAt > 0) {
    if (toLocalISODate(new Date(ses.createdAt)) === ses.date) return ses.createdAt;
  }
  const d = parseISODate(ses.date);
  d.setHours(18, 0, 0, 0);
  return Math.min(d.getTime(), Date.now());
}

export function computeMuscleRecoverySnapshot(nowMs = Date.now()) {
  const lastTsByMuscle = new Map();
  let latestAnyWorkoutTs = 0;
  for (const ses of (state.sessions || [])) {
    const ts = getWorkoutSessionTimestampMs(ses);
    let hasSetsInSession = false;
    for (const en of (ses.entries || [])) {
      if (!en.sets || !en.sets.length) continue;
      hasSetsInSession = true;
      const mKey = resolveSessionEntryMuscleKey(en);
      if (!RECOVERY_MUSCLE_KEYS.includes(mKey)) continue;
      const prev = lastTsByMuscle.get(mKey) || 0;
      if (ts > prev) lastTsByMuscle.set(mKey, ts);
    }
    if (hasSetsInSession && ts > latestAnyWorkoutTs) latestAnyWorkoutTs = ts;
  }

  const itemsByKey = new Map();
  const items = RECOVERY_MUSCLE_KEYS.map((key) => {
    const windowHours = LARGE_MUSCLES.has(key) ? 72 : 48;
    const lastTs = lastTsByMuscle.get(key) || 0;
    if (!lastTs) {
      const obj = {
        key,
        label: MUSCLE_LABELS[key] || key,
        pct: 100,
        sub: 'Listo',
        windowHours,
        hoursElapsed: null
      };
      itemsByKey.set(key, obj);
      return obj;
    }
    const hoursElapsed = Math.max(0, (nowMs - lastTs) / 3600000);
    const pct = clamp(Math.round((hoursElapsed / windowHours) * 100), 0, 100);
    const remainingHours = Math.max(0, windowHours - hoursElapsed);
    let sub = 'Listo';
    if (pct < 100) {
      sub = remainingHours < 1 ? 'Falta < 1h' : `Faltan ${Math.ceil(remainingHours)}h`;
    }
    const obj = {
      key,
      label: MUSCLE_LABELS[key] || key,
      pct,
      sub,
      windowHours,
      hoursElapsed
    };
    itemsByKey.set(key, obj);
    return obj;
  });

  items.sort((a, b) => {
    const aRec = a.pct < 100 ? 0 : 1;
    const bRec = b.pct < 100 ? 0 : 1;
    if (aRec !== bRec) return aRec - bRec;
    if (a.pct !== b.pct) return a.pct - b.pct;
    return a.label.localeCompare(b.label, 'es');
  });

  const readyCount = items.filter((it) => it.pct >= 80).length;
  const fatigued = items.filter((it) => it.pct < 100);
  return {
    items,
    itemsByKey,
    totalCount: items.length,
    readyCount,
    fatigued,
    latestAnyWorkoutTs
  };
}


export function exportBackupJSON() {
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

export function importBackupJSON(file) {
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
          hooks.syncDraftDateToTodayIfClean();
          applyTheme(state.theme);
          saveState();
          closeDialog(document.getElementById('modal-profile'));
          hooks.refreshAll();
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


// Setters explícitos para reasignaciones entre módulos (ES Modules live bindings)
export function setState(v) { state = v; }
export function setActiveTab(v) { activeTab = v; }
export function setActiveNutritionTab(v) { activeNutritionTab = v; }
export function setNutritionDate(v) { nutritionDate = v; }
export function setSelectedCalendarDate(v) { selectedCalendarDate = v; }
export function setCalYear(v) { calYear = v; }
export function setCalMonth(v) { calMonth = v; }
export function setSelectedProgressExerciseId(v) { selectedProgressExerciseId = v; }
export function setProgressMetric(v) { progressMetric = v; }
export function setProgressSideFilter(v) { progressSideFilter = v; }
export function setProgressSearchTerm(v) { progressSearchTerm = v; }
export function setHistoryLimit(v) { historyLimit = v; }
export function setActiveTechniqueExerciseId(v) { activeTechniqueExerciseId = v; }
export function setEditingSessionCopy(v) { editingSessionCopy = v; }
export function setSelectedFoodId(v) { selectedFoodId = v; }
export function setSelectedFoodMode(v) { selectedFoodMode = v; }
export function setRecipeEditId(v) { recipeEditId = v; }
export function setRecipeDraftIngredients(v) { recipeDraftIngredients = v; }
export function setRecipePickerFoodId(v) { recipePickerFoodId = v; }
export function setRecipePickerMode(v) { recipePickerMode = v; }
export function setMealAutoFoodId(v) { mealAutoFoodId = v; }
export function setCalcGoalType(v) { calcGoalType = v; }
export function setActiveTrainMode(v) { activeTrainMode = v; }
export function setActiveCardioIntensity(v) { activeCardioIntensity = v; }
export function setEditCardioIntensity(v) { editCardioIntensity = v; }
export function setLastExerciseMismatchKey(v) { lastExerciseMismatchKey = v; }
export function setEnergyWeekOffset(v) { energyWeekOffset = v; }
export function setSelectedEnergyDayIdx(v) { selectedEnergyDayIdx = v; }
export function setProgressPhotosCache(v) { progressPhotosCache = v; }
export function setPendingPhotoDataUrl(v) { pendingPhotoDataUrl = v; }
export function setActiveViewerPhotoId(v) { activeViewerPhotoId = v; }
export function setRecoveryShowAll(v) { recoveryShowAll = v; }
export function setLastHomeSessionGroupId(v) { lastHomeSessionGroupId = v; }
export function setLastHomePrExerciseId(v) { lastHomePrExerciseId = v; }
export function setTrainGroupFilter(v) { trainGroupFilter = v; }
export function setActiveProgressTab(v) { activeProgressTab = v; }
export function setActiveCalendarSubTab(v) { activeCalendarSubTab = v; }
export function setLoadedFoodDb(v) { loadedFoodDb = v; }
export function setOnlineFoodResults(v) { onlineFoodResults = v; }
export function setOnlineFoodQuery(v) { onlineFoodQuery = v; }
export function setOnlineFoodLoading(v) { onlineFoodLoading = v; }
export function setOnlineFoodError(v) { onlineFoodError = v; }
export function setObStep(v) { obStep = v; }
export function setObTemp(v) { obTemp = v; }
export function setSessionQuoteIndex(v) { sessionQuoteIndex = v; }
export function setSplashTimeoutId(v) { splashTimeoutId = v; }
export function setSplashDismissed(v) { splashDismissed = v; }
export function setActiveCustomSelectId(v) { activeCustomSelectId = v; }