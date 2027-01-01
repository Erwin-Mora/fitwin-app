/* FITWIN v4.0.0 - js/home.js (Capa 5: pestaña Inicio — saludo limpio, tira 4 KPIs, filtro por píldoras, módulos personalizables, hidratación 3D, sesión de hoy, racha, PR y fotos) */
import { DAILY_QUOTES, ROUTINES, normalizeRoutineId } from './constants.js';
import {
  normalizeText, toLocalISODate, parseISODate, getMondayWeekDates, formatDateLong, formatDateShort,
  formatLiters, getGreetingPrefix, formatWeekdayDayMonth, getCurrentTimeHHMM, parseDecimal, fmtNum,
  escapeHtml, clamp, showToast, openDialog, closeDialog, muscleThumbHtml, formatWeight, formatVolume
} from './utils.js';
import {
  state, activeTab, sessionQuoteIndex, lastHomeSessionGroupId, lastHomePrExerciseId, progressPhotosCache,
  DEFAULT_HOME_ORDER, normalizeHomeOrder,
  setLastHomeSessionGroupId, setLastHomePrExerciseId, setTrainGroupFilter,
  setActiveProgressTab, setSelectedProgressExerciseId,
  setNutritionDate, setCalYear, setCalMonth, setSelectedCalendarDate, saveState,
  getDefaultWeeklyGoal, getWeeklyWorkoutGoal,
  getWorkoutProgressForDate, isWorkoutCompletedOnDate, computeDayNutritionTotals,
  getTodayRoutineSessionInfo, computeSavedSetPeak, resolveGroupName, hooks
} from './state.js';
import { renderHomeProgressRing, renderHomeWeekBars } from './charts.js';

let activeHomeFilter = 'todo';
let lastRenderedWaterMl = null;
let waterSplashTimer = null;

const HOME_SECTIONS_META = {
  session: { id: 'home-session-card', label: 'Entreno (Sesión de hoy)', moduleKey: null },
  progress: { id: 'home-progress-card', label: 'Progreso diario', moduleKey: 'progress' },
  hydration: { id: 'home-water-card', label: 'Hidratación', moduleKey: 'hydration' },
  week: { id: 'home-week-activity-card', label: 'Actividad semanal', moduleKey: null },
  pr: { id: 'home-pr-card', label: 'Último récord (PR)', moduleKey: 'pr' },
  photos: { id: 'home-photos-card', label: 'Fotos de progreso', moduleKey: 'photos' }
};

function getHomeModulesConfig() {
  const m = state.settings?.homeModules || {};
  return {
    progress: m.progress !== false,
    hydration: m.hydration !== false,
    pr: m.pr !== false,
    photos: m.photos !== false
  };
}

function getHomeSectionOrder() {
  return normalizeHomeOrder(state.settings?.homeOrder);
}

function applyHomeSectionOrder() {
  const stack = document.getElementById('home-sections-stack');
  if (!stack) return;
  const order = getHomeSectionOrder();
  for (const key of order) {
    const meta = HOME_SECTIONS_META[key];
    const el = meta ? document.getElementById(meta.id) : null;
    if (el && el.parentElement === stack) {
      stack.appendChild(el);
    }
  }
}

function saveHomeSectionOrder(nextOrder) {
  state.settings.homeOrder = normalizeHomeOrder(nextOrder);
  saveState();
  applyHomeSectionOrder();
}

function renderHomeReorderList() {
  const listEl = document.getElementById('home-reorder-list');
  if (!listEl) return;
  const order = getHomeSectionOrder();
  const mods = getHomeModulesConfig();
  const gripSvg = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><line x1="6" y1="9" x2="18" y2="9"/><line x1="6" y1="15" x2="18" y2="15"/></svg>';
  const upSvg = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="18 15 12 9 6 15"/></svg>';
  const downSvg = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';

  listEl.innerHTML = order.map((key, idx) => {
    const meta = HOME_SECTIONS_META[key];
    if (!meta) return '';
    const isHidden = Boolean(meta.moduleKey && !mods[meta.moduleKey]);
    return `
      <div class="home-reorder-item" role="listitem" data-section-key="${escapeHtml(key)}">
        <button type="button" class="home-reorder-grip" data-reorder-grip aria-label="Arrastrar ${escapeHtml(meta.label)}">${gripSvg}</button>
        <div class="home-reorder-info">
          <span class="home-reorder-name">${escapeHtml(meta.label)}</span>
          ${isHidden ? '<span class="home-reorder-hidden-badge">Oculto</span>' : ''}
        </div>
        <div class="home-reorder-controls">
          <button type="button" class="home-reorder-move-btn" data-reorder-move="up" data-reorder-idx="${idx}" aria-label="Subir ${escapeHtml(meta.label)}" ${idx === 0 ? 'disabled' : ''}>${upSvg}</button>
          <button type="button" class="home-reorder-move-btn" data-reorder-move="down" data-reorder-idx="${idx}" aria-label="Bajar ${escapeHtml(meta.label)}" ${idx === order.length - 1 ? 'disabled' : ''}>${downSvg}</button>
        </div>
      </div>
    `;
  }).join('');
}

export function applyHomeFilterAndModules() {
  const mods = getHomeModulesConfig();
  const isHydrationView = activeHomeFilter === 'hidratacion';
  document.querySelectorAll('#home-filter-bar [data-home-filter]').forEach((btn) => {
    const isAct = btn.dataset.homeFilter === activeHomeFilter;
    btn.classList.toggle('is-active', isAct);
    btn.setAttribute('aria-selected', String(isAct));
  });

  const kpisEl = document.getElementById('home-kpis');
  const greetEl = document.getElementById('home-greeting');
  const quoteEl = document.getElementById('home-quote');
  const todoBar = document.getElementById('home-todo-bar');
  const sessionCard = document.getElementById('home-session-card');
  const progressCard = document.getElementById('home-progress-card');
  const waterCard = document.getElementById('home-water-card');
  const weekCard = document.getElementById('home-week-activity-card');
  const prCard = document.getElementById('home-pr-card');
  const photosCard = document.getElementById('home-photos-card');
  const customBtn = document.getElementById('btn-home-customize-modules');

  const isAllView = activeHomeFilter === 'todo';
  applyHomeSectionOrder();
  if (waterCard) waterCard.classList.toggle('is-expanded', isHydrationView);
  if (kpisEl) {
    kpisEl.hidden = false;
    kpisEl.classList.toggle('is-collapsed', !isAllView);
    kpisEl.setAttribute('aria-hidden', String(!isAllView));
    if ('inert' in kpisEl) kpisEl.inert = !isAllView;
  }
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

  if (activeHomeFilter === 'entreno') {
    if (sessionCard) sessionCard.hidden = false;
    if (progressCard) progressCard.hidden = true;
    if (waterCard) waterCard.hidden = true;
    if (weekCard) weekCard.hidden = true;
    if (prCard) prCard.hidden = true;
    if (photosCard) photosCard.hidden = true;
    if (customBtn) customBtn.hidden = true;
    return;
  }
  if (isHydrationView) {
    if (sessionCard) sessionCard.hidden = true;
    if (progressCard) progressCard.hidden = true;
    if (waterCard) waterCard.hidden = false;
    if (weekCard) weekCard.hidden = true;
    if (prCard) prCard.hidden = true;
    if (photosCard) photosCard.hidden = true;
    if (customBtn) customBtn.hidden = true;
    return;
  }
  if (activeHomeFilter === 'progreso') {
    if (sessionCard) sessionCard.hidden = true;
    if (progressCard) progressCard.hidden = false;
    if (waterCard) waterCard.hidden = true;
    if (weekCard) weekCard.hidden = true;
    if (prCard) prCard.hidden = false;
    if (photosCard) photosCard.hidden = false;
    if (customBtn) customBtn.hidden = true;
    return;
  }
  // Vista Todo: respeta módulos personalizados sin eliminar ninguno
  if (sessionCard) sessionCard.hidden = false;
  if (progressCard) progressCard.hidden = !mods.progress;
  if (waterCard) waterCard.hidden = !mods.hydration;
  if (weekCard) weekCard.hidden = false;
  if (prCard) prCard.hidden = !mods.pr;
  if (photosCard) photosCard.hidden = !mods.photos;
  if (customBtn) customBtn.hidden = false;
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

  const trainProg = getWorkoutProgressForDate(todayISO);
  const kcalToday = computeDayNutritionTotals(todayISO).kcal;
  const goalKcal = state.nutritionGoal.kcal || 2400;
  const weeklyStreak = computeWeeklyStreak();

  document.getElementById('home-kpi-sets').textContent = String(trainProg.totalSets);
  document.getElementById('home-kpi-kcal').textContent = fmtNum(kcalToday, 0);
  const kcalSubEl = document.getElementById('home-kpi-kcal-sub');
  if (kcalSubEl) kcalSubEl.textContent = `${fmtNum(kcalToday, 0)} / ${goalKcal} kcal`;
  document.getElementById('home-kpi-streak').textContent = String(weeklyStreak.weeks);
  const streakSubEl = document.getElementById('home-kpi-streak-sub');
  if (streakSubEl) streakSubEl.textContent = `${weeklyStreak.currentWeekDone} de ${weeklyStreak.goal} esta semana`;
  document.getElementById('home-kpi-week').textContent = `${weeklyStreak.currentWeekDone}/${weeklyStreak.goal}`;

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
  const minusBtn = document.getElementById('btn-water-minus');
  const minusLabel = document.getElementById('btn-water-minus-label');
  const rawLog = Array.isArray(state.waterLogByDate?.[todayISO]) ? state.waterLogByDate[todayISO] : [];
  const log = rawLog.map(normalizeWaterEntry);
  const lastAmount = log.length > 0 ? log[log.length - 1].ml : 250;
  if (valEl) valEl.textContent = `${formatLiters(ml)} / ${formatLiters(goalMl)} L`;
  if (barEl) {
    barEl.style.width = `${pct}%`;
    barEl.classList.toggle('is-complete', ml >= goalMl);
  }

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
    minusBtn.disabled = ml <= 0;
    const undoAmt = ml > 0 ? Math.min(ml, lastAmount) : 0;
    const txt = ml > 0 ? `Deshacer último (-${undoAmt} ml)` : 'Deshacer último';
    if (minusLabel) minusLabel.textContent = txt;
    minusBtn.title = txt;
    minusBtn.setAttribute('aria-label', ml > 0 ? `Deshacer última toma de agua de ${undoAmt} ml` : 'Deshacer última toma de agua');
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

  // Resumen últimos 7 días + encabezado "Hoy (X.X L)"
  const title7dEl = document.getElementById('home-water-7d-title');
  const grid7dEl = document.getElementById('home-water-7d-grid');
  const sum7dEl = document.getElementById('home-water-7d-summary');
  if (title7dEl) title7dEl.textContent = `Hoy (${formatLiters(ml)} L)`;
  if (grid7dEl || sum7dEl) {
    const dayLabels = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    const base = parseISODate(todayISO);
    let metDays = 0;
    let total7d = 0;
    const colsHtml = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - i);
      const iso = toLocalISODate(d);
      const dayMl = Math.max(0, Number(state.waterByDate?.[iso]) || 0);
      const dayPct = goalMl > 0 ? clamp((dayMl / goalMl) * 100, 0, 100) : 0;
      const isMet = dayMl >= goalMl;
      if (isMet) metDays += 1;
      total7d += dayMl;
      const isTodayCol = iso === todayISO;
      const litersShort = dayMl > 0 ? formatLiters(dayMl) : '0';
      colsHtml.push(`
        <div class="water-7d-col${isTodayCol ? ' is-today' : ''}${isMet ? ' is-met' : ''}" role="listitem" title="${escapeHtml(formatDateShort(iso))}: ${formatLiters(dayMl)} L">
          <div class="water-7d-bar-track">
            <div class="water-7d-bar-fill" style="height:${dayPct}%"></div>
          </div>
          <span class="water-7d-day">${dayLabels[d.getDay()]}</span>
          <span class="water-7d-val">${escapeHtml(litersShort)}</span>
        </div>
      `);
    }
    if (grid7dEl) grid7dEl.innerHTML = colsHtml.join('');
    if (sum7dEl) {
      const avgL = formatLiters(Math.round(total7d / 7));
      sum7dEl.textContent = `${metDays}/7 en meta · prom. ${avgL} L`;
    }
  }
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
  renderHomeView();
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

export function renderHomeWidgets(todayISO, now) {
  // 1. Tu sesión de hoy (reactiva al estado real: idle / in_progress / completed / descanso)
  const info = getTodayRoutineSessionInfo(now);
  const prog = getWorkoutProgressForDate(todayISO);
  const badgeEl = document.getElementById('home-session-badge');
  const titleEl = document.getElementById('home-session-title');
  const subEl = document.getElementById('home-session-sub');
  const musclesEl = document.getElementById('home-session-muscles');
  const startBtn = document.getElementById('btn-home-start-session');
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
  if (startBtn) {
    startBtn.hidden = isCompletedToday || (info.isRest && !isInProgressToday);
    const span = startBtn.querySelector('span');
    if (span) span.textContent = isInProgressToday ? 'Continuar sesión' : 'Empezar sesión';
  }
  if (restActionsEl) restActionsEl.hidden = !(info.isRest && !hasSavedSetsToday);
  setLastHomeSessionGroupId((trainedDifferentFromPlan && actualGroups[0]?.id) ? actualGroups[0].id : (info.firstGroupId || ''));

  // 2. Hidratación
  renderHomeWaterCard(todayISO);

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
  applyHomeFilterAndModules();
}


export function bindHomeEvents() {
  // Tira superior de 4 métricas rápidas en Inicio (v3.9.16)
  document.getElementById('home-kpis')?.addEventListener('click', (e) => {
    const card = e.target.closest('[data-home-nav]');
    if (!card) return;
    const targetTab = card.dataset.homeNav;
    if (targetTab) hooks.switchTab(targetTab);
  });

  // Barra de píldoras de filtro en Inicio (v3.9.17)
  const triggerHomeFilterAnimation = (isHydrationEnter = false) => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const cards = [
      document.getElementById('home-session-card'),
      document.getElementById('home-progress-card'),
      document.getElementById('home-water-card'),
      document.getElementById('home-week-activity-card'),
      document.getElementById('home-pr-card'),
      document.getElementById('home-photos-card')
    ];
    cards.forEach((el) => {
      if (!el || el.hidden) return;
      el.classList.remove('fw-panel-enter');
      void el.offsetWidth;
      el.classList.add('fw-panel-enter');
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

  document.getElementById('home-filter-bar')?.addEventListener('click', (e) => {
    const pill = e.target.closest('[data-home-filter]');
    if (!pill) return;
    const next = pill.dataset.homeFilter;
    if (!['todo', 'entreno', 'hidratacion', 'progreso'].includes(next) || next === activeHomeFilter) return;
    activeHomeFilter = next;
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
  reorderListEl?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-reorder-move]');
    if (!btn || btn.disabled) return;
    const idx = Number(btn.dataset.reorderIdx);
    const dir = btn.dataset.reorderMove === 'up' ? -1 : 1;
    const order = getHomeSectionOrder();
    const targetIdx = idx + dir;
    if (!Number.isInteger(idx) || targetIdx < 0 || targetIdx >= order.length) return;
    const [moved] = order.splice(idx, 1);
    order.splice(targetIdx, 0, moved);
    saveHomeSectionOrder(order);
    renderHomeReorderList();
  });

  let activeDragItem = null;
  let activeDragPointerId = null;

  const commitDragOrder = () => {
    if (!reorderListEl || !activeDragItem) return;
    activeDragItem.classList.remove('is-dragging');
    const nextOrder = [...reorderListEl.querySelectorAll('.home-reorder-item')]
      .map((el) => el.dataset.sectionKey)
      .filter(Boolean);
    activeDragItem = null;
    activeDragPointerId = null;
    if (nextOrder.length) {
      saveHomeSectionOrder(nextOrder);
      renderHomeReorderList();
    }
  };

  reorderListEl?.addEventListener('pointerdown', (e) => {
    const grip = e.target.closest('[data-reorder-grip]');
    if (!grip) return;
    const item = grip.closest('.home-reorder-item');
    if (!item) return;
    e.preventDefault();
    activeDragItem = item;
    activeDragPointerId = e.pointerId;
    item.classList.add('is-dragging');
    try { reorderListEl.setPointerCapture(e.pointerId); } catch (_) { /* noop */ }
  });

  reorderListEl?.addEventListener('pointermove', (e) => {
    if (!activeDragItem || e.pointerId !== activeDragPointerId) return;
    e.preventDefault();
    const siblings = [...reorderListEl.querySelectorAll('.home-reorder-item')];
    for (const sib of siblings) {
      if (sib === activeDragItem) continue;
      const rect = sib.getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      const dragIdx = siblings.indexOf(activeDragItem);
      const sibIdx = siblings.indexOf(sib);
      if (dragIdx < sibIdx && e.clientY > midY) {
        reorderListEl.insertBefore(activeDragItem, sib.nextSibling);
        break;
      }
      if (dragIdx > sibIdx && e.clientY < midY) {
        reorderListEl.insertBefore(activeDragItem, sib);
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
    saveHomeSectionOrder(DEFAULT_HOME_ORDER);
    renderHomeReorderList();
    showToast('Orden de Inicio restablecido');
  });

  // Personalización de módulos visibles en Todo (v3.9.17)
  document.getElementById('btn-home-customize-modules')?.addEventListener('click', () => {
    const mods = getHomeModulesConfig();
    document.querySelectorAll('#modal-home-modules [data-home-mod-toggle]').forEach((chk) => {
      const key = chk.dataset.homeModToggle;
      if (key in mods) chk.checked = Boolean(mods[key]);
    });
    openDialog('modal-home-modules');
  });
  document.getElementById('modal-home-modules')?.addEventListener('change', (e) => {
    const chk = e.target.closest('[data-home-mod-toggle]');
    if (!chk) return;
    const key = chk.dataset.homeModToggle;
    if (!['progress', 'hydration', 'pr', 'photos'].includes(key)) return;
    if (!state.settings.homeModules || typeof state.settings.homeModules !== 'object') {
      state.settings.homeModules = { progress: true, hydration: true, pr: true, photos: true };
    }
    state.settings.homeModules[key] = Boolean(chk.checked);
    saveState();
    applyHomeFilterAndModules();
  });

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
    renderHomeView();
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
    renderHomeView();
    showToast(`Meta de agua: ${formatLiters(state.settings.waterGoalMl)} L`);
  });

  document.getElementById('home-pr-card').addEventListener('click', () => {
    setActiveProgressTab('fuerza');
    if (lastHomePrExerciseId) setSelectedProgressExerciseId(lastHomePrExerciseId);
    hooks.switchTab('progreso');
  });


}
