/* FITWIN v4.0.0 - js/home.js (Capa 5: pestaña Inicio — saludo limpio, tira 4 KPIs, filtro por píldoras, módulos personalizables, hidratación 3D, sesión de hoy, racha, PR y fotos) */
import { DAILY_QUOTES, ROUTINES, normalizeRoutineId } from './constants.js';
import {
  normalizeText, toLocalISODate, parseISODate, getMondayWeekDates, formatDateLong, formatDateShort,
  formatLiters, getGreetingPrefix, formatWeekdayDayMonth, getCurrentTimeHHMM, parseDecimal, fmtNum,
  escapeHtml, clamp, showToast, openDialog, closeDialog, muscleThumbHtml, formatWeight, formatVolume
} from './utils.js';
import {
  state, activeTab, sessionQuoteIndex, lastHomeSessionGroupId, lastHomePrExerciseId, progressPhotosCache,
  DEFAULT_HOME_ORDER, DEFAULT_HOME_FILTER_ORDER, DEFAULT_HOME_MODULES,
  normalizeHomeOrder, normalizeHomeFilterOrder, normalizeHomeModules,
  setLastHomeSessionGroupId, setLastHomePrExerciseId, setTrainGroupFilter,
  setActiveProgressTab, setSelectedProgressExerciseId,
  setNutritionDate, setCalYear, setCalMonth, setSelectedCalendarDate, saveState,
  getDefaultWeeklyGoal, getWeeklyWorkoutGoal,
  getWorkoutProgressForDate, isWorkoutCompletedOnDate, computeDayNutritionTotals,
  computeMuscleRecoverySnapshot, getTodayRoutineSessionInfo, computeSavedSetPeak, resolveGroupName, hooks
} from './state.js';
import { renderHomeProgressRing, renderHomeWeekBars } from './charts.js';

let activeHomeFilter = 'todo';
let lastRenderedWaterMl = null;
let waterSplashTimer = null;

// Giroscopio para efecto marea en el orbe de Hidratación
let waterTiltTarget = 0;
let waterTiltCurrent = 0;
let waterTiltRafId = null;
let gyroListenerBound = false;
let gyroPermissionAttempted = false;

function isReducedMotion() {
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

function stepWaterTilt() {
  waterTiltRafId = null;
  if (activeHomeFilter !== 'hidratacion' || document.hidden || isReducedMotion()) return;
  const tiltEl = document.getElementById('water-orb-tilt');
  if (!tiltEl) return;
  const diff = waterTiltTarget - waterTiltCurrent;
  if (Math.abs(diff) < 0.05) {
    waterTiltCurrent = waterTiltTarget;
    tiltEl.style.setProperty('--water-tilt', `${waterTiltCurrent.toFixed(2)}deg`);
    return;
  }
  waterTiltCurrent += diff * 0.14;
  tiltEl.style.setProperty('--water-tilt', `${waterTiltCurrent.toFixed(2)}deg`);
  waterTiltRafId = requestAnimationFrame(stepWaterTilt);
}

function handleDeviceOrientation(e) {
  if (activeHomeFilter !== 'hidratacion' || activeTab !== 'inicio' || document.hidden || isReducedMotion()) return;
  if (typeof e?.gamma !== 'number' || !Number.isFinite(e.gamma)) return;
  // Invertimos el signo para que el líquido permanezca horizontal respecto a la gravedad
  waterTiltTarget = clamp(-e.gamma * 0.45, -18, 18);
  if (!waterTiltRafId) {
    waterTiltRafId = requestAnimationFrame(stepWaterTilt);
  }
}

function bindGyroscopeListener() {
  if (gyroListenerBound || typeof window === 'undefined' || typeof window.DeviceOrientationEvent === 'undefined') return;
  try {
    window.addEventListener('deviceorientation', handleDeviceOrientation, { passive: true });
    gyroListenerBound = true;
  } catch (_) { /* dispositivo sin soporte */ }
}

function requestGyroPermissionIfNeeded() {
  if (gyroPermissionAttempted || typeof window === 'undefined') return;
  gyroPermissionAttempted = true;
  const DOE = window.DeviceOrientationEvent;
  if (!DOE) return;
  if (typeof DOE.requestPermission === 'function') {
    try {
      DOE.requestPermission()
        .then((res) => { if (res === 'granted') bindGyroscopeListener(); })
        .catch(() => { /* sin permiso, mantiene animación normal */ });
    } catch (_) { /* noop */ }
  } else {
    bindGyroscopeListener();
  }
}

function syncWaterGyroState() {
  if (activeHomeFilter === 'hidratacion' && !isReducedMotion()) {
    const DOE = typeof window !== 'undefined' ? window.DeviceOrientationEvent : null;
    if (DOE && typeof DOE.requestPermission !== 'function') {
      bindGyroscopeListener();
    }
    return;
  }
  if (waterTiltRafId) {
    cancelAnimationFrame(waterTiltRafId);
    waterTiltRafId = null;
  }
  waterTiltTarget = 0;
  waterTiltCurrent = 0;
  const tiltEl = document.getElementById('water-orb-tilt');
  if (tiltEl) tiltEl.style.setProperty('--water-tilt', '0deg');
}

const HOME_SECTIONS_META = {
  session: { id: 'home-session-card', label: 'Entreno (Sesión de hoy)', moduleKey: 'session' },
  nutrition: { id: 'home-nutrition-card', label: 'Nutrición', moduleKey: 'nutrition' },
  hydration: { id: 'home-water-card', label: 'Hidratación', moduleKey: 'hydration' },
  body: { id: 'home-body-card', label: 'Cuerpo (Recuperación)', moduleKey: 'body' },
  progress: { id: 'home-progress-card', label: 'Racha y Progreso', moduleKey: 'progress' },
  week: { id: 'home-week-activity-card', label: 'Actividad semanal', moduleKey: 'week' },
  pr: { id: 'home-pr-card', label: 'Último récord (PR)', moduleKey: 'pr' },
  photos: { id: 'home-photos-card', label: 'Fotos de progreso', moduleKey: 'photos' }
};

function getHomeModulesConfig() {
  return normalizeHomeModules(state.settings?.homeModules);
}

function getHomeSectionOrder() {
  return normalizeHomeOrder(state.settings?.homeOrder);
}

const SECTION_TO_FILTER_MAP = {
  session: 'entreno',
  nutrition: 'nutricion',
  hydration: 'hidratacion',
  body: 'cuerpo',
  progress: 'progreso',
  week: 'progreso',
  pr: 'progreso',
  photos: 'progreso'
};

function getHomeFilterOrder() {
  const sectionOrder = getHomeSectionOrder();
  const seen = new Set();
  const derived = [];
  for (const secKey of sectionOrder) {
    const filterKey = SECTION_TO_FILTER_MAP[secKey];
    if (filterKey && !seen.has(filterKey)) {
      seen.add(filterKey);
      derived.push(filterKey);
    }
  }
  return normalizeHomeFilterOrder(derived);
}

function applyHomeSectionOrder() {
  const stack = document.getElementById('home-sections-stack');
  if (!stack) return;
  const order = getHomeSectionOrder();
  const desiredEls = order
    .map((key) => {
      const meta = HOME_SECTIONS_META[key];
      return meta ? document.getElementById(meta.id) : null;
    })
    .filter((el) => el && el.parentElement === stack);
  const currentEls = [...stack.children];
  const alreadyOrdered = desiredEls.length === currentEls.length
    && desiredEls.every((el, idx) => currentEls[idx] === el);
  if (alreadyOrdered) return;
  for (const el of desiredEls) {
    stack.appendChild(el);
  }
}

function applyHomeFilterOrder() {
  const bar = document.getElementById('home-filter-bar');
  if (!bar) return;
  const fullOrder = ['todo', ...getHomeFilterOrder()];
  const desiredEls = fullOrder
    .map((key) => bar.querySelector(`[data-home-filter="${key}"]`))
    .filter((el) => el && el.parentElement === bar);
  const currentEls = [...bar.children];
  const alreadyOrdered = desiredEls.length === currentEls.length
    && desiredEls.every((el, idx) => currentEls[idx] === el);
  if (alreadyOrdered) return;
  for (const el of desiredEls) {
    bar.appendChild(el);
  }
}

function saveHomeSectionOrder(nextOrder) {
  state.settings.homeOrder = normalizeHomeOrder(nextOrder);
  state.settings.homeFilterOrder = getHomeFilterOrder();
  saveState();
  applyHomeSectionOrder();
  applyHomeFilterOrder();
  syncBentoGridSpans(activeHomeFilter === 'todo');
}

function renderHomeReorderList() {
  const listEl = document.getElementById('home-reorder-list');
  if (!listEl) return;
  const order = getHomeSectionOrder();
  const mods = getHomeModulesConfig();
  const gripSvg = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><line x1="6" y1="9" x2="18" y2="9"/><line x1="6" y1="15" x2="18" y2="15"/></svg>';

  listEl.innerHTML = order.map((key, idx) => {
    const meta = HOME_SECTIONS_META[key];
    if (!meta) return '';
    const modKey = meta.moduleKey || key;
    const isVisible = mods[modKey] !== false;
    return `
      <div class="home-reorder-item${isVisible ? '' : ' is-hidden-section'}" role="listitem" data-section-key="${escapeHtml(key)}">
        <span class="home-reorder-grip" data-reorder-grip aria-hidden="true">${gripSvg}</span>
        <span class="home-reorder-pos" data-reorder-pos>${idx + 1}</span>
        <div class="home-reorder-info">
          <span class="home-reorder-name">${escapeHtml(meta.label)}</span>
        </div>
        <div class="home-reorder-controls">
          <button type="button" role="switch" class="home-reorder-switch${isVisible ? ' is-on' : ''}" data-reorder-toggle="${escapeHtml(modKey)}" aria-checked="${isVisible}" aria-label="${isVisible ? 'Ocultar' : 'Mostrar'} ${escapeHtml(meta.label)}">
            <span class="home-reorder-switch-track"><span class="home-reorder-switch-thumb"></span></span>
          </button>
        </div>
      </div>
    `;
  }).join('');
}

function syncBentoGridSpans(isBentoMode) {
  const stack = document.getElementById('home-sections-stack');
  if (!stack) return;
  stack.classList.toggle('is-bento-grid', isBentoMode);
  const children = [...stack.children];
  children.forEach((el) => el.classList.remove('is-bento-span-full'));
  if (!isBentoMode) return;

  const visible = children.filter((el) => !el.hidden);
  let colCursor = 0;
  let prevSingle = null;

  for (const el of visible) {
    const isHero = el.id === 'home-session-card';
    if (isHero) {
      if (colCursor === 1 && prevSingle) {
        prevSingle.classList.add('is-bento-span-full');
      }
      el.classList.add('is-bento-span-full');
      colCursor = 0;
      prevSingle = null;
    } else {
      prevSingle = el;
      colCursor = (colCursor + 1) % 2;
    }
  }
  if (colCursor === 1 && prevSingle) {
    prevSingle.classList.add('is-bento-span-full');
  }
}

export function applyHomeFilterAndModules() {
  const mods = getHomeModulesConfig();
  const isHydrationView = activeHomeFilter === 'hidratacion';
  const isAllView = activeHomeFilter === 'todo';
  applyHomeFilterOrder();
  document.querySelectorAll('#home-filter-bar [data-home-filter]').forEach((btn) => {
    const isAct = btn.dataset.homeFilter === activeHomeFilter;
    btn.classList.toggle('is-active', isAct);
    btn.setAttribute('aria-selected', String(isAct));
  });

  const greetEl = document.getElementById('home-greeting');
  const quoteEl = document.getElementById('home-quote');
  const todoBar = document.getElementById('home-todo-bar');
  const sessionCard = document.getElementById('home-session-card');
  const nutritionCard = document.getElementById('home-nutrition-card');
  const waterCard = document.getElementById('home-water-card');
  const bodyCard = document.getElementById('home-body-card');
  const progressCard = document.getElementById('home-progress-card');
  const weekCard = document.getElementById('home-week-activity-card');
  const prCard = document.getElementById('home-pr-card');
  const photosCard = document.getElementById('home-photos-card');
  const customBtn = document.getElementById('btn-home-customize-modules');

  applyHomeSectionOrder();
  syncWaterGyroState();
  if (waterCard) waterCard.classList.toggle('is-expanded', isHydrationView);
  if (quoteEl) quoteEl.hidden = false;
  if (todoBar) todoBar.hidden = !isAllView;
  if (greetEl) {
    if (isHydrationView) {
      greetEl.textContent = 'Hidratación diaria';
    } else {
      const greetPrefix = getGreetingPrefix(new Date());
      const name = state.profile.name ? `, ${state.profile.name}` : '';
      greetEl.textContent = `${greetPrefix}${name}`;
    }
  }

  const hideAllCards = () => {
    if (sessionCard) sessionCard.hidden = true;
    if (nutritionCard) nutritionCard.hidden = true;
    if (waterCard) waterCard.hidden = true;
    if (bodyCard) bodyCard.hidden = true;
    if (progressCard) progressCard.hidden = true;
    if (weekCard) weekCard.hidden = true;
    if (prCard) prCard.hidden = true;
    if (photosCard) photosCard.hidden = true;
    if (customBtn) customBtn.hidden = true;
  };

  if (activeHomeFilter === 'entreno') {
    hideAllCards();
    if (sessionCard) sessionCard.hidden = false;
    syncBentoGridSpans(false);
    renderHomeWidgets(toLocalISODate(), new Date(), { skipFilterApply: true });
    return;
  }
  if (activeHomeFilter === 'nutricion') {
    hideAllCards();
    if (nutritionCard) nutritionCard.hidden = false;
    syncBentoGridSpans(false);
    renderHomeNutritionCard(toLocalISODate());
    return;
  }
  if (isHydrationView) {
    hideAllCards();
    if (waterCard) waterCard.hidden = false;
    syncBentoGridSpans(false);
    return;
  }
  if (activeHomeFilter === 'cuerpo') {
    hideAllCards();
    if (bodyCard) bodyCard.hidden = false;
    syncBentoGridSpans(false);
    renderHomeBodyCard();
    return;
  }
  if (activeHomeFilter === 'progreso') {
    hideAllCards();
    if (progressCard) progressCard.hidden = false;
    if (weekCard) weekCard.hidden = false;
    if (prCard) prCard.hidden = false;
    if (photosCard) photosCard.hidden = false;
    syncBentoGridSpans(false);
    return;
  }

  // Vista Todo (Bento Cockpit): respeta switches de visibilidad guardados en localStorage
  if (sessionCard) sessionCard.hidden = !mods.session;
  if (nutritionCard) nutritionCard.hidden = !mods.nutrition;
  if (waterCard) waterCard.hidden = !mods.hydration;
  if (bodyCard) bodyCard.hidden = !mods.body;
  if (progressCard) progressCard.hidden = !mods.progress;
  if (weekCard) weekCard.hidden = !mods.week;
  if (prCard) prCard.hidden = !mods.pr;
  if (photosCard) photosCard.hidden = !mods.photos;

  syncBentoGridSpans(true);
  renderHomeNutritionCard(toLocalISODate());

  const visibleCount = Object.values(mods).filter(Boolean).length;
  if (customBtn) {
    customBtn.hidden = visibleCount > 0;
    const span = customBtn.querySelector('span');
    if (span && visibleCount === 0) {
      span.textContent = 'Activar secciones en Reordenar';
    }
  }
}

export function computeWorkoutDayStreak(todayISO = toLocalISODate()) {
  const activeDates = new Set();
  for (const ses of (state.sessions || [])) {
    if (!ses || !ses.date) continue;
    const hasSets = Array.isArray(ses.entries) && ses.entries.some((en) => Array.isArray(en.sets) && en.sets.length > 0);
    if (hasSets) activeDates.add(ses.date);
  }
  for (const c of (state.cardioSessions || [])) {
    if (c && c.date) activeDates.add(c.date);
  }
  for (const [d, done] of Object.entries(state.completedWorkoutDates || {})) {
    if (done) activeDates.add(d);
  }
  if (activeDates.size === 0) return 0;

  const base = parseISODate(todayISO);
  const cursor = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  if (!activeDates.has(toLocalISODate(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!activeDates.has(toLocalISODate(cursor))) return 0;
  }

  let streakDays = 0;
  let safety = 0;
  while (activeDates.has(toLocalISODate(cursor)) && safety < 1500) {
    streakDays += 1;
    cursor.setDate(cursor.getDate() - 1);
    safety += 1;
  }
  return streakDays;
}

export function renderHomeStreakBento(todayISO = toLocalISODate()) {
  const valEl = document.getElementById('home-bento-streak-val');
  const subEl = document.getElementById('home-bento-streak-sub');
  const barEl = document.getElementById('home-bento-streak-bar');
  if (!valEl && !subEl && !barEl) return;

  const dayStreak = computeWorkoutDayStreak(todayISO);
  const weeklyStreak = computeWeeklyStreak();
  const trainProg = getWorkoutProgressForDate(todayISO);
  const weekPct = weeklyStreak.goal > 0
    ? clamp((weeklyStreak.currentWeekDone / weeklyStreak.goal) * 100, 0, 100)
    : 0;
  const visualPct = weekPct > 0 ? Math.max(12, weekPct) : (trainProg.totalSets > 0 ? 10 : 0);

  if (valEl) valEl.textContent = `${dayStreak} ${dayStreak === 1 ? 'día' : 'días'}`;
  if (subEl) {
    const setsTxt = `${trainProg.totalSets} ${trainProg.totalSets === 1 ? 'serie' : 'series'}`;
    subEl.textContent = `${weeklyStreak.currentWeekDone}/${weeklyStreak.goal} semana · ${setsTxt}`;
  }
  if (barEl) barEl.style.width = `${visualPct}%`;
}

export function renderHomeView() {
  const now = new Date();
  const todayISO = toLocalISODate(now);
  const greetPrefix = getGreetingPrefix(now);
  const name = state.profile.name ? `, ${state.profile.name}` : '';
  document.getElementById('home-greeting').textContent = activeHomeFilter === 'hidratacion'
    ? 'Hidratación diaria'
    : `${greetPrefix}${name}`;
  document.getElementById('home-date-label').textContent = formatDateLong(todayISO);
  document.getElementById('home-quote').textContent = DAILY_QUOTES[sessionQuoteIndex] || DAILY_QUOTES[0];

  renderHomeStreakBento(todayISO);
  renderHomeProgressRing(todayISO, now);
  renderHomeWeekBars(todayISO);
  renderHomeWidgets(todayISO, now);
}
export function countCompletedWorkoutsInWeek(mondayDate) {
  let count = 0;
  for (let i = 0; i < 7; i++) {
    const cur = new Date(mondayDate.getFullYear(), mondayDate.getMonth(), mondayDate.getDate() + i);
    if (isWorkoutCompletedOnDate(toLocalISODate(cur))) count += 1;
  }
  return count;
}

// Opción A: Racha semanal por meta de entrenamientos (lunes a domingo)
export function computeWeeklyStreak() {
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

export function syncDraftDateToTodayIfClean() {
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

let lastKnownTodayISO = toLocalISODate();

export function syncDatesToToday({ force = false } = {}) {
  const now = new Date();
  const todayISO = toLocalISODate(now);
  const dayChanged = todayISO !== lastKnownTodayISO;
  if (!force && !dayChanged) return false;
  lastKnownTodayISO = todayISO;
  if (state.draft?.date !== todayISO) {
    state.draft.date = todayISO;
    saveState();
  }
  setNutritionDate(todayISO);
  setCalYear(now.getFullYear());
  setCalMonth(now.getMonth());
  setSelectedCalendarDate(todayISO);
  return true;
}

export function refreshTimeSensitiveUI() {
  const rolledOver = syncDatesToToday({ force: false });
  const now = new Date();
  const todayISO = toLocalISODate(now);
  const greetPrefix = getGreetingPrefix(now);
  const name = state.profile.name ? `, ${state.profile.name}` : '';
  const greetEl = document.getElementById('home-greeting');
  const dateEl = document.getElementById('home-date-label');
  const quoteEl = document.getElementById('home-quote');
  if (greetEl) {
    greetEl.textContent = activeHomeFilter === 'hidratacion'
      ? 'Hidratación diaria'
      : `${greetPrefix}${name}`;
  }
  if (dateEl) dateEl.textContent = formatDateLong(todayISO);
  if (quoteEl) quoteEl.textContent = DAILY_QUOTES[sessionQuoteIndex] || DAILY_QUOTES[0];
  if (rolledOver) {
    hooks.refreshAll();
    hooks.updateTrainSummaryBars();
    if (activeTab === 'entrenar') hooks.renderCardioPanel();
    return;
  }
  // No re-renderizar vistas mientras el usuario escribe en un campo activo
  const ae = document.activeElement;
  if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable)) return;
  if (activeTab === 'inicio') renderHomeView();
  else if (activeTab === 'entrenar') {
    hooks.updateTrainSummaryBars();
  }
}


function inferWaterLabel(ml) {
  if (ml === 250) return 'Vaso';
  if (ml === 500) return 'Botella';
  if (ml === 750) return 'Termo';
  return 'Personalizado';
}

function normalizeWaterEntry(entry) {
  if (entry && typeof entry === 'object') {
    const ml = Math.max(1, Math.round(Number(entry.ml) || 0));
    const time = typeof entry.time === 'string' && /^\d{2}:\d{2}$/.test(entry.time) ? entry.time : '--:--';
    const label = String(entry.label || inferWaterLabel(ml)).trim().slice(0, 24) || 'Toma';
    return { time, ml, label };
  }
  const ml = Math.max(1, Math.round(Number(entry) || 250));
  return { time: '--:--', ml, label: inferWaterLabel(ml) };
}

export function renderHomeWaterCard(todayISO = toLocalISODate()) {
  const ml = Math.max(0, Number(state.waterByDate?.[todayISO]) || 0);
  const goalMl = state.settings.waterGoalMl || 2500;
  const pct = clamp((ml / goalMl) * 100, 0, 100);
  const rawPct = goalMl > 0 ? Math.round((ml / goalMl) * 100) : 0;
  const valEl = document.getElementById('home-water-val');
  const barEl = document.getElementById('home-water-bar');
  const tankEl = document.getElementById('water-bento-gauge');
  const bentoPctEl = document.getElementById('home-water-bento-pct');
  const minusBtn = document.getElementById('btn-water-minus');
  const minusLabel = document.getElementById('btn-water-minus-label');
  const rawLog = Array.isArray(state.waterLogByDate?.[todayISO]) ? state.waterLogByDate[todayISO] : [];
  const log = rawLog.map(normalizeWaterEntry);
  const lastAmount = log.length > 0 ? log[log.length - 1].ml : 250;
  const isGoalComplete = ml >= goalMl;
  if (valEl) valEl.textContent = `${formatLiters(ml)} / ${formatLiters(goalMl)} L`;
  if (tankEl) {
    tankEl.style.setProperty('--water-pct', pct.toFixed(1));
    tankEl.classList.toggle('is-empty', ml <= 0);
    tankEl.classList.toggle('is-complete', isGoalComplete);
  }
  if (barEl) {
    barEl.classList.toggle('is-complete', isGoalComplete);
  }
  if (bentoPctEl) bentoPctEl.textContent = `${rawPct}%`;

  // Anillo de fluido 3D animado (v4.0.0)
  const orbEl = document.getElementById('water-orb');
  const orbProgEl = document.getElementById('water-orb-progress');
  const orbValEl = document.getElementById('water-orb-val');
  const orbGoalEl = document.getElementById('water-orb-goal');
  const orbPctEl = document.getElementById('water-orb-pct');
  const orbLeftEl = document.getElementById('water-orb-left');
  const metaChipValEl = document.getElementById('water-meta-chip-val');
  if (orbEl) {
    orbEl.style.setProperty('--water-pct', pct.toFixed(1));
    if (lastRenderedWaterMl !== null && lastRenderedWaterMl !== ml) {
      orbEl.classList.remove('is-splashing');
      void orbEl.offsetWidth;
      orbEl.classList.add('is-splashing');
      clearTimeout(waterSplashTimer);
      waterSplashTimer = setTimeout(() => {
        orbEl.classList.remove('is-splashing');
      }, 760);
    }
  }
  lastRenderedWaterMl = ml;
  if (orbProgEl) {
    const orbCirc = 2 * Math.PI * 94;
    orbProgEl.style.strokeDashoffset = String(orbCirc * (1 - pct / 100));
  }
  if (orbValEl) orbValEl.textContent = formatLiters(ml);
  if (orbGoalEl) orbGoalEl.textContent = `/ ${formatLiters(goalMl)} L`;
  if (orbPctEl) orbPctEl.textContent = `${rawPct}% de la meta`;
  if (orbLeftEl) {
    orbLeftEl.textContent = ml >= goalMl
      ? 'Meta cumplida hoy'
      : `Faltan ${formatLiters(Math.max(0, goalMl - ml))} L`;
  }
  if (metaChipValEl) metaChipValEl.textContent = `${formatLiters(goalMl)} Litros`;

  if (minusBtn) {
    const hasWater = ml > 0;
    minusBtn.disabled = !hasWater;
    minusBtn.hidden = !hasWater;
    const undoAmt = hasWater ? Math.min(ml, lastAmount) : 0;
    const txt = hasWater ? `Deshacer último (-${undoAmt} ml)` : 'Deshacer último';
    if (minusLabel) minusLabel.textContent = txt;
    minusBtn.title = txt;
    minusBtn.setAttribute('aria-label', hasWater ? `Deshacer última toma de agua de ${undoAmt} ml` : 'Deshacer última toma de agua');
  }

  // Tomas de hoy con hora exacta e ícono vectorial limpio
  const logCountEl = document.getElementById('home-water-log-count');
  const logListEl = document.getElementById('home-water-log-list');
  if (logCountEl) {
    logCountEl.textContent = `${log.length} ${log.length === 1 ? 'toma' : 'tomas'}`;
  }
  if (logListEl) {
    if (log.length > 0) {
      const clockSvg = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>';
      const items = [...log].reverse().map((e) => `
        <div class="water-log-item">
          <span class="water-log-clock" aria-hidden="true">${clockSvg}</span>
          <span class="water-log-time">${escapeHtml(e.time)}</span>
          <span class="water-log-detail">· ${fmtNum(e.ml, 0)} ml · ${escapeHtml(e.label)}</span>
        </div>
      `).join('');
      logListEl.innerHTML = items;
    } else if (ml > 0) {
      logListEl.innerHTML = `<p class="water-log-empty">Total previo: ${formatLiters(ml)} L (sin hora).</p>`;
    } else {
      logListEl.innerHTML = '<p class="water-log-empty">Sin tomas registradas hoy.</p>';
    }
  }

  // Resumen últimos 7 días + encabezado "Hoy (X.X L)" (actualización en sitio para evitar parpadeos)
  const title7dEl = document.getElementById('home-water-7d-title');
  const grid7dEl = document.getElementById('home-water-7d-grid');
  const sum7dEl = document.getElementById('home-water-7d-summary');
  if (title7dEl) title7dEl.textContent = `Hoy (${formatLiters(ml)} L)`;
  if (grid7dEl || sum7dEl) {
    const dayLabels = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    const base = parseISODate(todayISO);
    let metDays = 0;
    let total7d = 0;
    const daysData = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - i);
      const iso = toLocalISODate(d);
      const dayMl = Math.max(0, Number(state.waterByDate?.[iso]) || 0);
      const dayPct = goalMl > 0 ? clamp((dayMl / goalMl) * 100, 0, 100) : 0;
      const isMet = dayMl >= goalMl;
      if (isMet) metDays += 1;
      total7d += dayMl;
      daysData.push({
        iso,
        dayMl,
        dayPct,
        isMet,
        isTodayCol: iso === todayISO,
        dayLabel: dayLabels[d.getDay()],
        litersShort: dayMl > 0 ? formatLiters(dayMl) : '0'
      });
    }
    if (grid7dEl) {
      const existingCols = grid7dEl.querySelectorAll('.water-7d-col');
      if (grid7dEl.dataset.baseDate === todayISO && existingCols.length === daysData.length) {
        daysData.forEach((item, idx) => {
          const col = existingCols[idx];
          col.classList.toggle('is-today', item.isTodayCol);
          col.classList.toggle('is-met', item.isMet);
          col.title = `${formatDateShort(item.iso)}: ${formatLiters(item.dayMl)} L`;
          const fill = col.querySelector('.water-7d-bar-fill');
          if (fill) fill.style.height = `${item.dayPct}%`;
          const val = col.querySelector('.water-7d-val');
          if (val) val.textContent = item.litersShort;
        });
      } else {
        grid7dEl.dataset.baseDate = todayISO;
        grid7dEl.innerHTML = daysData.map((item) => `
          <div class="water-7d-col${item.isTodayCol ? ' is-today' : ''}${item.isMet ? ' is-met' : ''}" role="listitem" title="${escapeHtml(formatDateShort(item.iso))}: ${formatLiters(item.dayMl)} L">
            <div class="water-7d-bar-track">
              <div class="water-7d-bar-fill" style="height:${item.dayPct}%"></div>
            </div>
            <span class="water-7d-day">${item.dayLabel}</span>
            <span class="water-7d-val">${escapeHtml(item.litersShort)}</span>
          </div>
        `).join('');
      }
    }
    if (sum7dEl) {
      const avgL = formatLiters(Math.round(total7d / 7));
      sum7dEl.textContent = `${metDays}/7 en meta · prom. ${avgL} L`;
    }
  }
}

// Actualización quirúrgica de agua sin reconstruir ni re-animar la vista de Inicio
function syncWaterChangeUI(todayISO = toLocalISODate()) {
  renderHomeWaterCard(todayISO);
  renderHomeProgressRing(todayISO, new Date());
}

function addWaterEntry(amountMl, label = null) {
  const amt = Math.round(Number(amountMl));
  if (!Number.isFinite(amt) || amt <= 0) return;
  const safeAmt = clamp(amt, 1, 5000);
  const cleanLabel = String(label || inferWaterLabel(safeAmt)).trim().slice(0, 24) || 'Toma';
  const todayISO = toLocalISODate();
  if (!state.waterByDate) state.waterByDate = {};
  if (!state.waterLogByDate) state.waterLogByDate = {};
  const prev = Math.max(0, Number(state.waterByDate[todayISO]) || 0);
  const goal = state.settings.waterGoalMl || 2500;
  const next = clamp(prev + safeAmt, 0, 15000);
  state.waterByDate[todayISO] = next;
  if (!Array.isArray(state.waterLogByDate[todayISO])) state.waterLogByDate[todayISO] = [];
  state.waterLogByDate[todayISO].push({
    time: getCurrentTimeHHMM(),
    ml: safeAmt,
    label: cleanLabel
  });
  if (state.waterLogByDate[todayISO].length > 40) {
    state.waterLogByDate[todayISO] = state.waterLogByDate[todayISO].slice(-40);
  }
  saveState();
  syncWaterChangeUI(todayISO);
  if (prev < goal && next >= goal) showToast('Meta de hidratación cumplida');
}

export function getMostRecentPR() {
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

export function renderHomeNutritionCard(todayISO = toLocalISODate()) {
  const goal = state.nutritionGoal || { kcal: 2400, protein: 160, carbs: 260, fat: 75 };
  const totals = computeDayNutritionTotals(todayISO);
  const goalKcal = Math.max(1, Number(goal.kcal) || 2400);
  const kcalPct = Math.round((totals.kcal / goalKcal) * 100);
  const diff = goalKcal - totals.kcal;
  const isDetail = activeHomeFilter === 'nutricion'
    || Boolean(document.getElementById('home-nutrition-card')?.classList.contains('is-bento-span-full'));

  const metaEl = document.getElementById('home-nutr-meta');
  const remEl = document.getElementById('home-nutr-rem');
  const remLblEl = document.getElementById('home-nutr-rem-lbl');
  const ringEl = document.getElementById('home-nutr-ring-fill');

  if (metaEl) metaEl.textContent = `${fmtNum(totals.kcal, 0)} / ${fmtNum(goalKcal, 0)} kcal`;
  if (remEl) {
    remEl.textContent = totals.kcal > 0
      ? (diff >= 0 ? fmtNum(diff, 0) : `+${fmtNum(Math.abs(diff), 0)}`)
      : fmtNum(goalKcal, 0);
  }
  if (remLblEl) {
    remLblEl.textContent = diff >= 0 ? 'kcal rest.' : 'excedidas';
  }
  if (ringEl) {
    const circ = 2 * Math.PI * 35; // 219.91
    const offset = circ * (1 - clamp(kcalPct, 0, 100) / 100);
    ringEl.style.strokeDashoffset = String(offset);
    ringEl.classList.toggle('is-empty', totals.kcal <= 0);
    ringEl.classList.toggle('is-warn', kcalPct > 110 && kcalPct <= 120);
    ringEl.classList.toggle('is-over', kcalPct > 120);
  }

  const updateMacroBar = (valId, barId, consumed, target) => {
    const safeTarget = Math.max(0, Number(target) || 0);
    const pct = safeTarget > 0 ? clamp((consumed / safeTarget) * 100, 0, 100) : 0;
    const valEl = document.getElementById(valId);
    const barEl = document.getElementById(barId);
    if (valEl) {
      valEl.textContent = isDetail
        ? `${fmtNum(consumed, 0)} / ${fmtNum(safeTarget, 0)} g`
        : `${fmtNum(consumed, 0)}g`;
    }
    if (barEl) barEl.style.width = `${pct}%`;
  };

  updateMacroBar('home-nutr-p-val', 'home-nutr-p-bar', totals.protein, goal.protein);
  updateMacroBar('home-nutr-c-val', 'home-nutr-c-bar', totals.carbs, goal.carbs);
  updateMacroBar('home-nutr-f-val', 'home-nutr-f-bar', totals.fat, goal.fat);
}

export function renderHomeBodyCard() {
  const pillEl = document.getElementById('home-body-ready-pill');
  const contentEl = document.getElementById('home-body-content');
  const bentoNumEl = document.getElementById('home-body-bento-num');
  const bentoFootEl = document.getElementById('home-body-bento-foot');
  const figureEl = document.getElementById('home-body-figure');

  const snap = computeMuscleRecoverySnapshot(Date.now());
  if (pillEl) {
    pillEl.textContent = `${snap.readyCount}/${snap.totalCount} listos`;
    pillEl.classList.toggle('is-done', snap.readyCount === snap.totalCount);
  }
  if (bentoNumEl) {
    bentoNumEl.textContent = `${snap.readyCount}/${snap.totalCount}`;
  }
  if (figureEl) {
    figureEl.classList.remove('is-ready', 'is-mid', 'is-low');
    const ratio = snap.totalCount > 0 ? snap.readyCount / snap.totalCount : 1;
    figureEl.classList.add(ratio >= 0.75 ? 'is-ready' : (ratio >= 0.45 ? 'is-mid' : 'is-low'));
  }

  if (bentoFootEl) {
    if (snap.fatigued.length === 0) {
      bentoFootEl.innerHTML = '<span class="home-body-status-ok">Todos recuperados</span>';
    } else {
      const topTwo = snap.fatigued.slice(0, 2);
      const worstCls = topTwo[0].pct < 40 ? 'is-low' : (topTwo[0].pct < 80 ? 'is-mid' : 'is-ready');
      const summary = topTwo.map((it) => `${escapeHtml(it.label)} ${it.pct}%`).join(' · ');
      bentoFootEl.innerHTML = `<span class="home-body-status-fatigued ${worstCls}"><i class="hb-mini-dot" aria-hidden="true"></i><span>${summary}</span></span>`;
    }
  }

  if (!contentEl) return;

  if (snap.fatigued.length === 0) {
    const checkSvg = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
    contentEl.innerHTML = `
      <div class="home-body-all-ready">
        <span class="home-body-check" aria-hidden="true">${checkSvg}</span>
        <span>Todos recuperados</span>
      </div>
    `;
    return;
  }

  const topFatigued = snap.fatigued.slice(0, 4);
  contentEl.innerHTML = `
    <div class="home-body-fatigue-list">
      ${topFatigued.map((it) => {
        const stCls = it.pct < 40 ? 'is-low' : (it.pct < 80 ? 'is-mid' : 'is-ready');
        return `
          <div class="home-body-fatigue-row ${stCls}">
            <span class="home-body-dot" aria-hidden="true"></span>
            <span class="home-body-muscle">${escapeHtml(it.label)}</span>
            <div class="home-body-bar-track" aria-hidden="true">
              <div class="home-body-bar-fill" style="width:${Math.max(6, it.pct)}%"></div>
            </div>
            <span class="home-body-meta">${it.pct}% · ${escapeHtml(it.sub)}</span>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

export function renderHomeWidgets(todayISO, now, options = {}) {
  const { skipFilterApply = false } = options;
  // 1. Tu sesión de hoy (reactiva al estado real: idle / in_progress / completed / descanso)
  const info = getTodayRoutineSessionInfo(now);
  const prog = getWorkoutProgressForDate(todayISO);
  const badgeEl = document.getElementById('home-session-badge');
  const titleEl = document.getElementById('home-session-title');
  const subEl = document.getElementById('home-session-sub');
  const musclesEl = document.getElementById('home-session-muscles');
  const startBtn = document.getElementById('btn-home-start-session');
  const startLabelEl = document.getElementById('btn-home-start-label');
  const ctaColEl = document.getElementById('home-session-cta-col');
  const inlineVolEl = document.getElementById('home-session-inline-vol');
  const sessionCardEl = document.getElementById('home-session-card');
  const restActionsEl = document.getElementById('home-rest-actions');
  const doneRowEl = document.getElementById('home-session-done-row');
  const doneSummaryEl = document.getElementById('home-session-done-summary');

  const isCompletedToday = prog.status === 'completed' && prog.savedSets > 0;
  const isInProgressToday = prog.status === 'in_progress' && prog.savedSets > 0;
  const hasSavedSetsToday = prog.savedSets > 0;

  // Grupos musculares realmente entrenados hoy (deduplicados por groupId o nombre normalizado)
  const actualGroups = [];
  const seenActualKeys = new Set();
  if (hasSavedSetsToday) {
    for (const ses of state.sessions) {
      if (ses.date !== todayISO) continue;
      for (const en of (ses.entries || [])) {
        if (!Array.isArray(en.sets) || en.sets.length === 0) continue;
        const gId = en.groupId || '';
        const gName = resolveGroupName(gId, en.groupName);
        const key = gId || normalizeText(gName);
        if (!key || seenActualKeys.has(key)) continue;
        seenActualKeys.add(key);
        actualGroups.push({ id: gId, name: gName });
      }
    }
  }

  const plannedIdSet = new Set(info.matchedGroupIds || []);
  const plannedNameSet = new Set((info.muscles || []).map((m) => normalizeText(m)));
  const trainedDifferentFromPlan = hasSavedSetsToday && !info.isCustom && (
    info.isRest
    || (actualGroups.length > 0 && actualGroups.some((ag) => !(ag.id && plannedIdSet.has(ag.id)) && !plannedNameSet.has(normalizeText(ag.name))))
  );

  const dayNameText = info.dayName || 'Hoy';
  const origPlanLabel = info.planLabel || (info.isRest ? 'Día libre' : info.badge);
  const volText = `${prog.savedSets} ${prog.savedSets === 1 ? 'serie' : 'series'} · ${formatVolume(prog.totalVolKg || 0)}`;

  if (badgeEl) {
    if (isCompletedToday) badgeEl.textContent = 'Completada hoy';
    else if (isInProgressToday) {
      badgeEl.textContent = trainedDifferentFromPlan
        ? `${prog.savedSets} ${prog.savedSets === 1 ? 'serie' : 'series'} hoy`
        : `${prog.savedSets} / ${prog.plannedSets} series`;
    } else badgeEl.textContent = info.badge;
    badgeEl.classList.toggle('is-done', isCompletedToday);
    badgeEl.classList.toggle('is-progress', isInProgressToday);
  }
  if (titleEl) {
    if (trainedDifferentFromPlan) titleEl.textContent = `${dayNameText} · Sesión personalizada`;
    else if (info.isRest && !hasSavedSetsToday) titleEl.textContent = 'Día de descanso';
    else titleEl.textContent = info.title;
  }
  if (subEl) {
    let subText = '';
    if (trainedDifferentFromPlan) {
      subText = isCompletedToday
        ? `Plan original: ${origPlanLabel}`
        : `Plan original: ${origPlanLabel} · ${volText}`;
    } else if (isInProgressToday) {
      subText = `Avance de hoy: ${prog.savedSets} / ${prog.plannedSets} series · ${formatVolume(prog.totalVolKg || 0)}`;
    } else {
      subText = info.subtitle || '';
    }
    subEl.textContent = subText;
    subEl.hidden = !subText;
  }
  if (musclesEl) {
    const chipsToRender = (trainedDifferentFromPlan || (info.isCustom && hasSavedSetsToday && actualGroups.length > 0))
      ? actualGroups.map((g) => g.name)
      : info.muscles;
    musclesEl.innerHTML = chipsToRender.map((m) => `<span class="tag">${escapeHtml(m)}</span>`).join('');
  }
  if (sessionCardEl) {
    sessionCardEl.classList.toggle('is-rest-day', info.isRest && !hasSavedSetsToday);
    sessionCardEl.classList.toggle('is-done-day', isCompletedToday);
  }
  if (doneRowEl) doneRowEl.hidden = !isCompletedToday;
  if (doneSummaryEl && isCompletedToday) {
    doneSummaryEl.textContent = volText;
  }
  if (inlineVolEl) {
    inlineVolEl.hidden = !isInProgressToday;
    if (isInProgressToday) inlineVolEl.textContent = formatVolume(prog.totalVolKg || 0);
  }
  const showStartCta = !(isCompletedToday || (info.isRest && !isInProgressToday));
  if (ctaColEl) ctaColEl.hidden = !showStartCta;
  if (startBtn) {
    startBtn.hidden = !showStartCta;
    const isDetailEntreno = activeHomeFilter === 'entreno';
    if (startLabelEl) {
      startLabelEl.textContent = isInProgressToday
        ? (isDetailEntreno ? 'Continuar sesión' : 'Continuar')
        : (isDetailEntreno ? 'Empezar sesión' : 'Empezar');
    }
  }
  if (restActionsEl) restActionsEl.hidden = !(info.isRest && !hasSavedSetsToday);
  setLastHomeSessionGroupId((trainedDifferentFromPlan && actualGroups[0]?.id) ? actualGroups[0].id : (info.firstGroupId || ''));

  // 2. Nutrición, Hidratación y Cuerpo (Recuperación)
  renderHomeNutritionCard(todayISO);
  renderHomeWaterCard(todayISO);
  renderHomeBodyCard();

  // 3. Último récord personal (PR)
  const prBodyEl = document.getElementById('home-last-pr-body');
  const pr = getMostRecentPR();
  setLastHomePrExerciseId(pr ? pr.exerciseId : '');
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

  // 4. Fotos de progreso (acceso rápido)
  const homePhotosCountEl = document.getElementById('home-photos-count');
  if (homePhotosCountEl) {
    const total = Array.isArray(progressPhotosCache) ? progressPhotosCache.length : 0;
    homePhotosCountEl.textContent = `${total} ${total === 1 ? 'foto guardada' : 'fotos guardadas'}`;
  }

  // 5. Aplicar filtro de píldoras y configuración de módulos
  if (!skipFilterApply) {
    applyHomeFilterAndModules();
  }
}

export function bindHomeEvents() {
  // Barra de píldoras de filtro en Inicio (sincronizada con Reordenar)
  const triggerHomeFilterAnimation = (isHydrationEnter = false) => {
    if (isReducedMotion()) return;
    const cards = [
      document.getElementById('home-session-card'),
      document.getElementById('home-nutrition-card'),
      document.getElementById('home-water-card'),
      document.getElementById('home-body-card'),
      document.getElementById('home-progress-card'),
      document.getElementById('home-week-activity-card'),
      document.getElementById('home-pr-card'),
      document.getElementById('home-photos-card')
    ];
    cards.forEach((el) => {
      if (!el || el.hidden) return;
      el.classList.remove('fw-panel-enter');
      void el.offsetWidth;
      el.classList.add('fw-panel-enter');
      const cleanup = () => el.classList.remove('fw-panel-enter');
      el.addEventListener('animationend', cleanup, { once: true });
      setTimeout(cleanup, 340);
    });
    if (isHydrationEnter) {
      const orbEl = document.getElementById('water-orb');
      const orbProgEl = document.getElementById('water-orb-progress');
      const fillEl = orbEl?.querySelector('.water-orb-fill');
      if (orbEl && orbProgEl && fillEl) {
        const targetPct = orbEl.style.getPropertyValue('--water-pct') || '0';
        const targetOffset = orbProgEl.style.strokeDashoffset || '590.62';
        fillEl.style.transition = 'none';
        orbProgEl.style.transition = 'none';
        orbEl.style.setProperty('--water-pct', '0');
        orbProgEl.style.strokeDashoffset = '590.62';
        void orbEl.offsetWidth;
        fillEl.style.transition = '';
        orbProgEl.style.transition = '';
        requestAnimationFrame(() => {
          orbEl.style.setProperty('--water-pct', targetPct);
          orbProgEl.style.strokeDashoffset = targetOffset;
        });
      }
    }
  };

  const filterBarEl = document.getElementById('home-filter-bar');
  filterBarEl?.addEventListener('click', (e) => {
    const pill = e.target.closest('[data-home-filter]');
    if (!pill) return;
    const next = pill.dataset.homeFilter;
    if (!['todo', 'entreno', 'nutricion', 'hidratacion', 'cuerpo', 'progreso'].includes(next) || next === activeHomeFilter) return;
    activeHomeFilter = next;
    if (next === 'hidratacion') requestGyroPermissionIfNeeded();
    applyHomeFilterAndModules();
    triggerHomeFilterAnimation(next === 'hidratacion');
  });

  // Acceso rápido a Fotos de progreso desde Inicio (v3.9.17)
  const openPhotosSection = () => {
    setActiveProgressTab('cuerpo');
    hooks.switchTab('progreso');
    requestAnimationFrame(() => {
      document.getElementById('photos-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };
  document.getElementById('btn-home-open-photos')?.addEventListener('click', (e) => {
    e.stopPropagation();
    openPhotosSection();
  });
  document.getElementById('home-photos-card')?.addEventListener('click', (e) => {
    if (e.target.closest('#btn-home-add-photo')) return;
    openPhotosSection();
  });
  document.getElementById('btn-home-add-photo')?.addEventListener('click', (e) => {
    e.stopPropagation();
    setActiveProgressTab('cuerpo');
    hooks.switchTab('progreso');
    requestAnimationFrame(() => {
      document.getElementById('btn-add-photo')?.click();
    });
  });

  // Reordenar secciones en vista Todo (botones subir/bajar + arrastre táctil)
  document.getElementById('btn-home-reorder')?.addEventListener('click', () => {
    renderHomeReorderList();
    openDialog('modal-home-reorder');
  });

  const reorderListEl = document.getElementById('home-reorder-list');
  const syncReorderPositionNumbers = () => {
    if (!reorderListEl) return;
    reorderListEl.querySelectorAll('.home-reorder-item').forEach((row, i) => {
      const posEl = row.querySelector('[data-reorder-pos]');
      if (posEl) posEl.textContent = String(i + 1);
    });
  };

  reorderListEl?.addEventListener('click', (e) => {
    const toggleBtn = e.target.closest('[data-reorder-toggle]');
    if (!toggleBtn) return;
    const modKey = toggleBtn.dataset.reorderToggle;
    if (!modKey || !(modKey in DEFAULT_HOME_MODULES)) return;
    const mods = getHomeModulesConfig();
    const nextVal = !mods[modKey];
    state.settings.homeModules = { ...mods, [modKey]: nextVal };
    saveState();
    toggleBtn.classList.toggle('is-on', nextVal);
    toggleBtn.setAttribute('aria-checked', String(nextVal));
    const itemEl = toggleBtn.closest('.home-reorder-item');
    const sectionKey = itemEl?.dataset.sectionKey || modKey;
    const label = HOME_SECTIONS_META[sectionKey]?.label || modKey;
    toggleBtn.setAttribute('aria-label', `${nextVal ? 'Ocultar' : 'Mostrar'} ${label}`);
    if (itemEl) itemEl.classList.toggle('is-hidden-section', !nextVal);
    applyHomeFilterAndModules();
  });

  let activeDragItem = null;
  let activeDragPointerId = null;
  let dragOffsetBaseY = 0;

  const commitDragOrder = () => {
    if (!reorderListEl || !activeDragItem) return;
    activeDragItem.classList.remove('is-dragging');
    activeDragItem.style.removeProperty('--drag-y');
    const nextOrder = [...reorderListEl.querySelectorAll('.home-reorder-item')]
      .map((el) => el.dataset.sectionKey)
      .filter(Boolean);
    activeDragItem = null;
    activeDragPointerId = null;
    if (nextOrder.length) {
      saveHomeSectionOrder(nextOrder);
      syncReorderPositionNumbers();
    }
  };

  reorderListEl?.addEventListener('contextmenu', (e) => {
    e.preventDefault();
  });

  reorderListEl?.addEventListener('touchmove', (e) => {
    if (activeDragItem) e.preventDefault();
  }, { passive: false });

  reorderListEl?.addEventListener('pointerdown', (e) => {
    if (e.button && e.button !== 0) return;
    if (e.target.closest('[data-reorder-toggle]')) return;
    const item = e.target.closest('.home-reorder-item');
    if (!item) return;
    e.preventDefault();
    activeDragItem = item;
    activeDragPointerId = e.pointerId;
    dragOffsetBaseY = e.clientY;
    item.classList.add('is-dragging');
    item.style.setProperty('--drag-y', '0px');
    try { reorderListEl.setPointerCapture(e.pointerId); } catch (_) { /* noop */ }
  });

  reorderListEl?.addEventListener('pointermove', (e) => {
    if (!activeDragItem || e.pointerId !== activeDragPointerId) return;
    e.preventDefault();
    const dy = e.clientY - dragOffsetBaseY;
    activeDragItem.style.setProperty('--drag-y', `${dy}px`);
    const siblings = [...reorderListEl.querySelectorAll('.home-reorder-item')];
    for (const sib of siblings) {
      if (sib === activeDragItem) continue;
      const rect = sib.getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      const dragIdx = siblings.indexOf(activeDragItem);
      const sibIdx = siblings.indexOf(sib);
      if (dragIdx < sibIdx && e.clientY > midY) {
        const beforeTop = activeDragItem.getBoundingClientRect().top;
        reorderListEl.insertBefore(activeDragItem, sib.nextSibling);
        const afterTop = activeDragItem.getBoundingClientRect().top;
        dragOffsetBaseY += (afterTop - beforeTop);
        activeDragItem.style.setProperty('--drag-y', `${e.clientY - dragOffsetBaseY}px`);
        syncReorderPositionNumbers();
        break;
      }
      if (dragIdx > sibIdx && e.clientY < midY) {
        const beforeTop = activeDragItem.getBoundingClientRect().top;
        reorderListEl.insertBefore(activeDragItem, sib);
        const afterTop = activeDragItem.getBoundingClientRect().top;
        dragOffsetBaseY += (afterTop - beforeTop);
        activeDragItem.style.setProperty('--drag-y', `${e.clientY - dragOffsetBaseY}px`);
        syncReorderPositionNumbers();
        break;
      }
    }
  });

  reorderListEl?.addEventListener('pointerup', (e) => {
    if (activeDragItem && e.pointerId === activeDragPointerId) commitDragOrder();
  });
  reorderListEl?.addEventListener('pointercancel', (e) => {
    if (activeDragItem && e.pointerId === activeDragPointerId) commitDragOrder();
  });
  reorderListEl?.addEventListener('lostpointercapture', (e) => {
    if (activeDragItem && e.pointerId === activeDragPointerId) commitDragOrder();
  });

  document.getElementById('btn-home-reorder-reset')?.addEventListener('click', () => {
    state.settings.homeModules = { ...DEFAULT_HOME_MODULES };
    saveHomeSectionOrder(DEFAULT_HOME_ORDER);
    applyHomeFilterAndModules();
    renderHomeReorderList();
    showToast('Secciones de Inicio restablecidas');
  });

  // Botón inferior cuando hay secciones ocultas: abre el modal unificado de Reordenar y visibilidad
  document.getElementById('btn-home-customize-modules')?.addEventListener('click', () => {
    renderHomeReorderList();
    openDialog('modal-home-reorder');
  });
  document.getElementById('modal-home-modules')?.addEventListener('change', (e) => {
    const chk = e.target.closest('[data-home-mod-toggle]');
    if (!chk) return;
    const key = chk.dataset.homeModToggle;
    if (!(key in DEFAULT_HOME_MODULES)) return;
    state.settings.homeModules = { ...getHomeModulesConfig(), [key]: Boolean(chk.checked) };
    saveState();
    applyHomeFilterAndModules();
  });

  // Widgets rápidos de Inicio: Nutrición (+ Comida sin salir de Inicio) y Cuerpo (Progreso → Cuerpo)
  document.getElementById('btn-home-add-meal')?.addEventListener('click', (e) => {
    e.stopPropagation();
    setNutritionDate(toLocalISODate());
    hooks.openFoodLoggerModal(null, 'todos');
  });
  document.getElementById('home-nutrition-card')?.addEventListener('click', (e) => {
    if (e.target.closest('#btn-home-add-meal')) return;
    if (e.target.closest('[data-home-nutr-open]')) {
      setNutritionDate(toLocalISODate());
      hooks.switchTab('nutricion');
    }
  });
  document.getElementById('btn-home-open-nutr-tab')?.addEventListener('click', (e) => {
    e.stopPropagation();
    setNutritionDate(toLocalISODate());
    hooks.switchTab('nutricion');
  });
  document.getElementById('home-body-card')?.addEventListener('click', () => {
    setActiveProgressTab('cuerpo');
    hooks.switchTab('progreso');
  });
  const openProgressFromStreakBento = () => {
    if (activeHomeFilter !== 'todo') return;
    hooks.switchTab('progreso');
  };
  document.getElementById('home-streak-bento')?.addEventListener('click', openProgressFromStreakBento);
  document.getElementById('home-streak-bento')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openProgressFromStreakBento();
    }
  });
  const openHydrationDetailFromBento = (e) => {
    if (activeHomeFilter !== 'todo') return;
    if (e.target.closest('button')) return;
    activeHomeFilter = 'hidratacion';
    requestGyroPermissionIfNeeded();
    applyHomeFilterAndModules();
    triggerHomeFilterAnimation(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  document.getElementById('home-water-bento-trigger')?.addEventListener('click', openHydrationDetailFromBento);
  document.getElementById('water-bento-gauge')?.addEventListener('click', openHydrationDetailFromBento);

  // Widgets de Inicio (Tu sesión de hoy, Hidratación, Último PR)
  document.getElementById('btn-home-start-session').addEventListener('click', () => {
    hooks.setTrainMode('fuerza');
    const info = getTodayRoutineSessionInfo(new Date());
    const targetGroupId = lastHomeSessionGroupId;
    const isInPlan = info.matchedGroupIds.includes(targetGroupId);
    if (!info.isRest && !info.isCustom && info.matchedGroupIds.length > 0 && (!targetGroupId || isInPlan)) {
      setTrainGroupFilter('hoy');
      state.draft.activeGroupId = targetGroupId || info.matchedGroupIds[0];
      saveState();
    } else {
      setTrainGroupFilter('todos');
      if (targetGroupId && state.groups.some((g) => g.id === targetGroupId)) {
        state.draft.activeGroupId = targetGroupId;
        saveState();
      }
    }
    hooks.switchTab('entrenar');
    requestAnimationFrame(() => {
      const activeCard = document.querySelector('#groups-list .group-card.is-active');
      if (activeCard && typeof activeCard.scrollIntoView === 'function') {
        activeCard.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    });
  });

  document.getElementById('btn-home-view-session')?.addEventListener('click', () => {
    hooks.setTrainMode('fuerza');
    setTrainGroupFilter('todos');
    hooks.switchTab('entrenar');
  });
  document.getElementById('btn-home-rest-cardio')?.addEventListener('click', () => {
    hooks.setTrainMode('cardio');
    hooks.switchTab('entrenar');
  });
  document.getElementById('btn-home-rest-train')?.addEventListener('click', () => {
    hooks.setTrainMode('fuerza');
    setTrainGroupFilter('todos');
    hooks.switchTab('entrenar');
  });

  document.getElementById('home-water-card').addEventListener('click', (e) => {
    requestGyroPermissionIfNeeded();
    const addBtn = e.target.closest('[data-water-add]');
    if (!addBtn) return;
    addWaterEntry(Number(addBtn.dataset.waterAdd), addBtn.dataset.waterLabel || null);
  });

  document.getElementById('btn-water-custom')?.addEventListener('click', () => {
    const inp = document.getElementById('water-custom-input');
    if (inp) inp.value = '';
    openDialog('modal-water-custom');
  });

  document.getElementById('btn-hydration-help')?.addEventListener('click', () => {
    openDialog('modal-hydration-guide');
  });

  document.getElementById('modal-water-custom')?.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-water-chip]');
    if (!chip) return;
    const inp = document.getElementById('water-custom-input');
    if (inp) inp.value = chip.dataset.waterChip;
  });

  document.getElementById('form-water-custom')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = parseDecimal(document.getElementById('water-custom-input').value);
    if (!Number.isFinite(raw) || raw < 10 || raw > 5000) {
      showToast('Ingresa una cantidad entre 10 y 5000 ml', true);
      return;
    }
    const amt = Math.round(raw);
    addWaterEntry(amt, 'Personalizado');
    closeDialog(document.getElementById('modal-water-custom'));
    showToast(`+${amt} ml añadidos`);
  });

  document.getElementById('btn-water-minus').addEventListener('click', () => {
    const todayISO = toLocalISODate();
    if (!state.waterByDate) state.waterByDate = {};
    if (!state.waterLogByDate) state.waterLogByDate = {};
    const prev = Math.max(0, Number(state.waterByDate[todayISO]) || 0);
    if (prev <= 0) return;
    const log = Array.isArray(state.waterLogByDate[todayISO]) ? state.waterLogByDate[todayISO] : [];
    const lastEntry = log.length > 0 ? log.pop() : null;
    const rawMl = lastEntry && typeof lastEntry === 'object' ? Number(lastEntry.ml) : Number(lastEntry);
    const undoAmt = Number.isFinite(rawMl) && rawMl > 0 ? Math.min(prev, Math.round(rawMl)) : Math.min(prev, 250);
    const next = Math.max(0, prev - undoAmt);
    if (next > 0) state.waterByDate[todayISO] = next;
    else {
      delete state.waterByDate[todayISO];
      delete state.waterLogByDate[todayISO];
    }
    if (log.length === 0 && state.waterLogByDate[todayISO]) delete state.waterLogByDate[todayISO];
    saveState();
    syncWaterChangeUI(todayISO);
    showToast(`Última toma eliminada (-${undoAmt} ml)`);
  });

  const toggleWaterGoalEditor = () => {
    const editor = document.getElementById('water-goal-editor');
    const btn = document.getElementById('btn-water-edit-goal');
    if (!editor) return;
    const open = editor.hidden;
    editor.hidden = !open;
    if (btn) btn.setAttribute('aria-expanded', String(open));
    if (open) {
      const inp = document.getElementById('water-goal-input');
      if (inp) {
        inp.value = String(state.settings.waterGoalMl || 2500);
        inp.focus();
      }
    }
  };

  document.getElementById('btn-water-edit-goal')?.addEventListener('click', toggleWaterGoalEditor);
  document.getElementById('btn-water-meta-chip')?.addEventListener('click', toggleWaterGoalEditor);

  document.getElementById('btn-water-detail')?.addEventListener('click', () => {
    activeHomeFilter = 'hidratacion';
    requestGyroPermissionIfNeeded();
    applyHomeFilterAndModules();
    triggerHomeFilterAnimation(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
    syncWaterChangeUI();
    showToast(`Meta de agua: ${formatLiters(state.settings.waterGoalMl)} L`);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && waterTiltRafId) {
      cancelAnimationFrame(waterTiltRafId);
      waterTiltRafId = null;
    }
  });

  document.getElementById('home-pr-card').addEventListener('click', () => {
    setActiveProgressTab('fuerza');
    if (lastHomePrExerciseId) setSelectedProgressExerciseId(lastHomePrExerciseId);
    hooks.switchTab('progreso');
  });


}
