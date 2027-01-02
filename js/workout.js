/* FITWIN v3.9.18 - js/workout.js (Capa 5: pestaña Entreno — fuerza, unilateral, temporizador, cardio, grupos y técnica) */
import {
  ROUTINES, EXERCISE_CATALOG, MUSCLE_LABELS, GROUP_PRESETS, EXPERIENCE_LEVELS, ROUTINE_RECOMMENDATIONS,
  CARDIO_ACTIVITIES, CARDIO_INTENSITY_LABELS, TIMER_SOUNDS, icon, normalizeRoutineId
} from './constants.js';
import { getCustomTimerAudio } from './storage-db.js';
import {
  uid, normalizeText, toLocalISODate, parseISODate, formatDateMedium, formatDateShort,
  formatWeekdayDayMonth, formatMMSS, formatCardioDuration, parseDecimal, fmtNum, escapeHtml, clamp,
  detectVideoPlatform, resolveCanonicalMuscleKey, getMuscleImage, getMuscleFallbackImage, muscleThumbHtml,
  CATALOG_LIST, CATALOG_BY_ID, CATALOG_BY_NAME, findGroupPresetByName,
  getExerciseCatalogEntry, getExerciseAnimImages, getEffectiveTechnique,
  showToast, openDialog, closeDialog, openDatePickerModal, askConfirm, syncCustomSelect,
  unitLabel, toDisplayWeight, fromDisplayWeight, formatWeight, formatVolume
} from './utils.js';
import {
  state, activeTab, activeTrainMode, activeCardioIntensity, editCardioIntensity,
  activeTechniqueExerciseId, trainGroupFilter, lastExerciseMismatchKey, restTimer,
  setActiveTrainMode, setActiveCardioIntensity, setEditCardioIntensity,
  setActiveTechniqueExerciseId, setTrainGroupFilter, setSelectedCalendarDate, setCalYear, setCalMonth,
  setLastExerciseMismatchKey, saveState, saveNavState, getGroupById, renameGroupEverywhere,
  getEffectiveRoutine, getPlannedWorkoutTargetForDate, reconcileWorkoutDateStatus,
  computeDraftSetVolumeKg, getWorkoutProgressForDate, getTodayRoutineSessionInfo,
  buildRoutineTemplate, replaceTemplateWithRoutine, requestRoutineSwitch, hooks
} from './state.js';
let thumbPhase = 0;
let thumbIntervalId = null;
const expandedNotesByEx = new Set();
const collapsedExercises = new Set();

// Animación dedicada para el modal Ver técnica
export const techAnim = {
  images: null,
  phase: 0,
  playing: true,
  intervalId: null
};

export function startGlobalThumbAnimator() {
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

export function stopTechAnimInterval() {
  if (techAnim.intervalId) {
    clearInterval(techAnim.intervalId);
    techAnim.intervalId = null;
  }
}

export function updateTechAnimFrame() {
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

export function startTechAnim() {
  stopTechAnimInterval();
  if (!techAnim.images || !techAnim.playing) return;
  techAnim.intervalId = setInterval(() => {
    techAnim.phase = techAnim.phase === 0 ? 1 : 0;
    updateTechAnimFrame();
  }, 1100);
}


// ==========================================================
// CRONÓMETRO DE DESCANSO (reloj real Date.now + 12 tonos Web Audio + audio propio)
// ==========================================================
let sharedAudioCtx = null;
let rgEditingDayIdx = null;
let rgActiveSessionIdx = 0;
let rgAddingExDayIdx = null;
let rgExSearchQuery = '';
let routineGuideDraft = null;
let routineGuideDirty = false;

function getAudioContext() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => { /* ignorar */ });
  }
  return sharedAudioCtx;
}

function scheduleTone(ctx, { freq = 784, endFreq = null, delay = 0, dur = 0.18, vol = 0.18, type = 'sine' }) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  const t0 = ctx.currentTime + delay;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq && endFreq !== freq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
  }
  gain.gain.setValueAtTime(0.001, t0);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.002, vol), t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function playSynthesizedTone(soundId = 'classic') {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    switch (soundId) {
      case 'gym_bell':
        scheduleTone(ctx, { freq: 988, delay: 0, dur: 0.75, vol: 0.22, type: 'triangle' });
        scheduleTone(ctx, { freq: 1976, delay: 0, dur: 0.55, vol: 0.09, type: 'sine' });
        break;
      case 'double_beep':
        scheduleTone(ctx, { freq: 880, delay: 0, dur: 0.11, vol: 0.18, type: 'square' });
        scheduleTone(ctx, { freq: 880, delay: 0.16, dur: 0.11, vol: 0.18, type: 'square' });
        break;
      case 'soft_gong':
        scheduleTone(ctx, { freq: 220, endFreq: 212, delay: 0, dur: 1.0, vol: 0.24, type: 'sine' });
        scheduleTone(ctx, { freq: 330, delay: 0.01, dur: 0.85, vol: 0.1, type: 'triangle' });
        break;
      case 'short_whistle':
        scheduleTone(ctx, { freq: 1950, endFreq: 2250, delay: 0, dur: 0.12, vol: 0.12, type: 'sine' });
        scheduleTone(ctx, { freq: 2250, endFreq: 1850, delay: 0.12, dur: 0.16, vol: 0.11, type: 'sine' });
        break;
      case 'marimba':
        scheduleTone(ctx, { freq: 523, delay: 0, dur: 0.18, vol: 0.2, type: 'sine' });
        scheduleTone(ctx, { freq: 659, delay: 0.11, dur: 0.18, vol: 0.2, type: 'sine' });
        scheduleTone(ctx, { freq: 784, delay: 0.22, dur: 0.26, vol: 0.22, type: 'sine' });
        break;
      case 'digital_pulse':
        [0, 0.1, 0.2].forEach((d) => scheduleTone(ctx, { freq: 1046, delay: d, dur: 0.07, vol: 0.15, type: 'square' }));
        break;
      case 'rising_chord':
        scheduleTone(ctx, { freq: 440, delay: 0, dur: 0.45, vol: 0.14, type: 'triangle' });
        scheduleTone(ctx, { freq: 554, delay: 0.08, dur: 0.45, vol: 0.14, type: 'triangle' });
        scheduleTone(ctx, { freq: 659, delay: 0.16, dur: 0.5, vol: 0.16, type: 'triangle' });
        break;
      case 'soft_alert':
        scheduleTone(ctx, { freq: 587, delay: 0, dur: 0.22, vol: 0.16, type: 'sine' });
        scheduleTone(ctx, { freq: 740, delay: 0.24, dur: 0.28, vol: 0.16, type: 'sine' });
        break;
      case 'sport_chrono':
        scheduleTone(ctx, { freq: 1200, delay: 0, dur: 0.09, vol: 0.16, type: 'sawtooth' });
        scheduleTone(ctx, { freq: 1200, delay: 0.14, dur: 0.09, vol: 0.16, type: 'sawtooth' });
        scheduleTone(ctx, { freq: 1600, delay: 0.28, dur: 0.22, vol: 0.18, type: 'sawtooth' });
        break;
      case 'double_bell':
        scheduleTone(ctx, { freq: 1046, delay: 0, dur: 0.42, vol: 0.19, type: 'triangle' });
        scheduleTone(ctx, { freq: 1046, delay: 0.34, dur: 0.52, vol: 0.19, type: 'triangle' });
        break;
      case 'minimal_echo':
        scheduleTone(ctx, { freq: 698, delay: 0, dur: 0.24, vol: 0.18, type: 'sine' });
        scheduleTone(ctx, { freq: 698, delay: 0.26, dur: 0.22, vol: 0.09, type: 'sine' });
        scheduleTone(ctx, { freq: 698, delay: 0.5, dur: 0.2, vol: 0.04, type: 'sine' });
        break;
      case 'classic':
      default:
        scheduleTone(ctx, { freq: 784, delay: 0, dur: 0.18, vol: 0.18, type: 'sine' });
        scheduleTone(ctx, { freq: 988, delay: 0.22, dur: 0.2, vol: 0.2, type: 'sine' });
        break;
    }
  } catch (_err) { /* ignorar */ }
}

export async function playTimerSound(soundIdOverride = null) {
  const target = soundIdOverride || state.settings?.timerSound || 'classic';
  if (target === 'custom') {
    try {
      const rec = await getCustomTimerAudio();
      if (rec && rec.dataUrl) {
        const audio = new Audio(rec.dataUrl);
        await audio.play();
        return;
      }
    } catch (_err) {
      // Fallback silencioso a tono clásico si falla reproducción
    }
    playSynthesizedTone('classic');
    return;
  }
  playSynthesizedTone(target);
}

export function playBeep() {
  playTimerSound();
}

const REST_TIMER_STORAGE_KEY = 'fitwin_rest_timer_v1';

export function persistRestTimer() {
  try {
    const isPartiallyElapsed = restTimer.remaining > 0 && restTimer.remaining < restTimer.total - 0.1;
    if (!restTimer.running && !isPartiallyElapsed) {
      localStorage.removeItem(REST_TIMER_STORAGE_KEY);
      return;
    }
    localStorage.setItem(REST_TIMER_STORAGE_KEY, JSON.stringify({
      running: Boolean(restTimer.running),
      endTime: restTimer.running && restTimer.endAt ? restTimer.endAt : null,
      remaining: Math.max(0, Number(restTimer.remaining) || 0),
      total: Math.max(1, Number(restTimer.total) || restTimer.preset || 90),
      preset: Math.max(5, Number(restTimer.preset) || state.settings.restPreset || 90)
    }));
  } catch (_err) { /* ignorar */ }
}

function startRestTimerTickInterval() {
  stopTimerInterval();
  restTimer.intervalId = setInterval(() => {
    const left = (restTimer.endAt - Date.now()) / 1000;
    if (left <= 0) {
      restTimer.remaining = 0;
      restTimer.running = false;
      restTimer.endAt = null;
      stopTimerInterval();
      persistRestTimer();
      updateTimerUI();
      onRestTimerComplete();
    } else {
      restTimer.remaining = left;
      updateTimerUI();
    }
  }, 200);
}

export function restoreRestTimer() {
  try {
    const raw = localStorage.getItem(REST_TIMER_STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return;
    const preset = Math.max(5, Number(saved.preset) || state.settings.restPreset || 90);
    const total = Math.max(1, Number(saved.total) || preset);
    const endTime = Number(saved.endTime) || 0;
    if (saved.running && endTime > 0) {
      const left = (endTime - Date.now()) / 1000;
      if (left > 0.2) {
        restTimer.preset = preset;
        restTimer.total = Math.max(total, left);
        restTimer.remaining = left;
        restTimer.running = true;
        restTimer.endAt = endTime;
        startRestTimerTickInterval();
      } else {
        restTimer.preset = preset;
        restTimer.total = preset;
        restTimer.remaining = preset;
        restTimer.running = false;
        restTimer.endAt = null;
        localStorage.removeItem(REST_TIMER_STORAGE_KEY);
      }
      return;
    }
    const rem = Number(saved.remaining) || 0;
    if (rem > 0 && rem < total - 0.1) {
      restTimer.preset = preset;
      restTimer.total = total;
      restTimer.remaining = rem;
      restTimer.running = false;
      restTimer.endAt = null;
    } else {
      localStorage.removeItem(REST_TIMER_STORAGE_KEY);
    }
  } catch (_err) { /* ignorar */ }
}

export function resetRestTimer() {
  stopTimerInterval();
  restTimer.running = false;
  restTimer.endAt = null;
  restTimer.remaining = restTimer.preset;
  restTimer.total = restTimer.preset;
  persistRestTimer();
  updateTimerUI();
}

function syncTopFloatingBannersState() {
  const restPill = document.getElementById('floating-rest-pill');
  const cardioPill = document.getElementById('floating-cardio-pill');
  const restVisible = Boolean(restPill && !restPill.hidden);
  const cardioVisible = Boolean(cardioPill && !cardioPill.hidden);
  const count = (restVisible ? 1 : 0) + (cardioVisible ? 1 : 0);
  document.body.classList.toggle('has-floating-rest', count >= 1);
  document.body.classList.toggle('has-floating-dual', count >= 2);
}

export function syncRestTimerFromClock() {
  if (!restTimer.running || !restTimer.endAt) return;
  const left = (restTimer.endAt - Date.now()) / 1000;
  if (left <= 0) {
    restTimer.remaining = 0;
    restTimer.running = false;
    restTimer.endAt = null;
    stopTimerInterval();
    persistRestTimer();
    updateTimerUI();
    onRestTimerComplete();
  } else {
    restTimer.remaining = left;
    if (!restTimer.intervalId) startRestTimerTickInterval();
    updateTimerUI();
  }
}

export function updateTimerUI() {
  const card = document.getElementById('rest-card');
  const timeEl = document.getElementById('rest-time');
  const barEl = document.getElementById('rest-bar');
  const toggleBtn = document.getElementById('btn-timer-toggle');
  const autoCheck = document.getElementById('auto-rest');

  const formatted = formatMMSS(restTimer.remaining);
  if (timeEl) timeEl.textContent = formatted;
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

  // Mini-barra flotante superior fuera de la pestaña Entreno
  const floatPill = document.getElementById('floating-rest-pill');
  const floatTime = document.getElementById('float-timer-time');
  const floatToggle = document.getElementById('btn-float-timer-toggle');
  const floatBar = document.getElementById('float-timer-bar');
  if (floatPill) {
    const isPartiallyElapsed = restTimer.remaining > 0 && restTimer.remaining < restTimer.total - 0.1;
    const showPill = activeTab !== 'entrenar' && (restTimer.running || isPartiallyElapsed);
    floatPill.hidden = !showPill;
    floatPill.classList.toggle('is-paused', !restTimer.running);
    if (floatTime) floatTime.textContent = formatted;
    if (floatBar) {
      const ratio = restTimer.total > 0 ? clamp(restTimer.remaining / restTimer.total, 0, 1) : 0;
      floatBar.style.width = `${ratio * 100}%`;
    }
    if (floatToggle) {
      floatToggle.innerHTML = restTimer.running
        ? '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>'
        : '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>';
    }
  }
  renderCardioStopwatch();
}

export function stopTimerInterval() {
  if (restTimer.intervalId) {
    clearInterval(restTimer.intervalId);
    restTimer.intervalId = null;
  }
}

export function pauseRestTimer() {
  if (restTimer.running && restTimer.endAt) {
    restTimer.remaining = Math.max(0, (restTimer.endAt - Date.now()) / 1000);
  }
  restTimer.running = false;
  restTimer.endAt = null;
  stopTimerInterval();
  persistRestTimer();
  updateTimerUI();
}

export function startRestTimer(forceSeconds = null) {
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
  persistRestTimer();
  startRestTimerTickInterval();
  updateTimerUI();
}

export async function sendTimerNotification(title = 'Descanso listo', body = 'Listo para tu siguiente serie en FITWIN') {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return false;
  const options = {
    body,
    icon: './icon-fw-192.png?v=399',
    badge: './icon-fw-192.png?v=399',
    vibrate: [200, 100, 200],
    tag: 'fitwin-rest-timer',
    renotify: true
  };
  if ('serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        const readyReg = reg.active
          ? reg
          : await Promise.race([
              navigator.serviceWorker.ready,
              new Promise((resolve) => setTimeout(() => resolve(reg), 1200))
            ]);
        if (readyReg && typeof readyReg.showNotification === 'function') {
          await readyReg.showNotification(title, options);
          return true;
        }
      }
    } catch (_err) { /* fallback debajo */ }
  }
  try {
    new Notification(title, { body, icon: './icon-fw-192.png?v=399', tag: 'fitwin-rest-timer' });
    return true;
  } catch (_err) {
    return false;
  }
}

export function onRestTimerComplete() {
  const card = document.getElementById('rest-card');
  if (card) {
    card.classList.remove('is-finished');
    void card.offsetWidth;
    card.classList.add('is-finished');
  }
  if (navigator.vibrate) {
    try { navigator.vibrate([140, 80, 140]); } catch (_err) { /* ignorar */ }
  }
  playTimerSound();
  if (state.settings?.timerNotify && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    sendTimerNotification('Descanso listo', 'Listo para tu siguiente serie en FITWIN');
  }
  showToast('Descanso terminado');
}

export function setTimerPreset(seconds) {
  pauseRestTimer();
  document.getElementById('rest-card')?.classList.remove('is-finished');
  restTimer.preset = seconds;
  restTimer.total = seconds;
  restTimer.remaining = seconds;
  state.settings.restPreset = seconds;
  saveState();
  persistRestTimer();
  updateTimerUI();
}

export function adjustTimerSeconds(delta) {
  document.getElementById('rest-card')?.classList.remove('is-finished');
  const next = Math.max(5, restTimer.remaining + delta);
  restTimer.remaining = next;
  restTimer.total = Math.max(restTimer.total, next);
  if (restTimer.running && restTimer.endAt) {
    restTimer.endAt = Date.now() + next * 1000;
  }
  persistRestTimer();
  updateTimerUI();
}

// ==========================================================
// PESTAÑA 2: ENTRENO
// ==========================================================
export function ensureDraftSets(exercise) {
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

export function getLastLoggedSetsForExercise(exerciseId) {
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


export function computeDraftStats() {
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

export function computeExerciseDraftStats(exerciseId) {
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

export function updateTrainSummaryBars() {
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

  const markedPhrase = completedSets === 1 ? '1 serie marcada' : `${completedSets} series marcadas`;
  const prog = getWorkoutProgressForDate(dateStr);
  const planTarget = getPlannedWorkoutTargetForDate(dateStr);
  let summaryText = '';
  if (prog.status === 'completed' && prog.savedSets > 0) {
    const savedVol = state.sessions
      .filter((s) => s.date === dateStr)
      .reduce((acc, s) => acc + (s.entries || []).reduce((ea, en) => ea + (en.sets || []).reduce((sa, st) => {
        if (st.unilateral) return sa + ((Number(st.weightLeft) || 0) * (Number(st.repsLeft) || 0)) + ((Number(st.weightRight) || 0) * (Number(st.repsRight) || 0));
        return sa + ((Number(st.weight) || 0) * (Number(st.reps) || 0));
      }, 0), 0), 0);
    summaryText = `Sesión completada · ${prog.savedSets} ${prog.savedSets === 1 ? 'serie' : 'series'} · ${formatVolume(savedVol + totalVolKg)}`;
  } else if (completedSets > 0) {
    summaryText = `${markedPhrase} · ${formatVolume(totalVolKg)}`;
  } else if (prog.savedSets > 0) {
    summaryText = `En progreso · ${prog.savedSets} / ${prog.plannedSets} series guardadas`;
  } else {
    summaryText = planTarget.dayTitle
      ? `${planTarget.dayTitle} · 0 / ${planTarget.plannedSets} series del plan`
      : (isToday ? 'Sin series registradas hoy' : 'Sin series registradas en esta fecha');
  }
  const summaryEl = document.getElementById('train-summary-text');
  if (summaryEl) summaryEl.textContent = summaryText;
  const saveSetsEl = document.getElementById('save-bar-sets');
  if (saveSetsEl) saveSetsEl.textContent = markedPhrase;
  const saveVolEl = document.getElementById('save-bar-vol');
  if (saveVolEl) saveVolEl.textContent = `${formatVolume(totalVolKg)} volumen`;

  const finishBtn = document.getElementById('btn-finish-workout');
  if (finishBtn) {
    const isDone = prog.status === 'completed' && prog.savedSets > 0;
    finishBtn.classList.toggle('is-completed', isDone);
    const labelSpan = finishBtn.querySelector('span');
    if (labelSpan) labelSpan.textContent = isDone ? 'Finalizado' : 'Finalizar';
  }

  const trainTodayBtn = document.getElementById('btn-train-today');
  if (trainTodayBtn) {
    trainTodayBtn.disabled = isToday;
    trainTodayBtn.classList.toggle('is-away', !isToday);
  }
}

export function renderRoutineSelector() {
  const activeId = normalizeRoutineId(state.settings.activeRoutine);
  const sel = document.getElementById('routine-select');
  if (sel) {
    sel.innerHTML = Object.values(ROUTINES).map((r) => (
      `<option value="${escapeHtml(r.id)}">${escapeHtml(r.name)}</option>`
    )).join('');
    sel.value = activeId;
    syncCustomSelect(sel);
  }
  const pickerLabel = document.getElementById('routine-picker-label');
  if (pickerLabel) {
    const r = ROUTINES[activeId] || ROUTINES.ppl_ul;
    pickerLabel.textContent = r.name;
  }
  const editedBadge = document.getElementById('routine-picker-edited');
  if (editedBadge) {
    editedBadge.hidden = !(activeId !== 'personalizado' && state.customRoutines && state.customRoutines[activeId]);
  }
}

export function renderRoutinePickerModal() {
  const body = document.getElementById('routine-picker-body');
  if (!body) return;
  const activeId = normalizeRoutineId(state.settings.activeRoutine);
  const level = ['novato', 'intermedio', 'avanzado'].includes(state.profile?.experienceLevel)
    ? state.profile.experienceLevel
    : 'intermedio';
  const recs = ROUTINE_RECOMMENDATIONS[level] || ROUTINE_RECOMMENDATIONS.intermedio;
  const recIds = new Set(recs.map((x) => x.id));

  const levelChipsHtml = EXPERIENCE_LEVELS.map((lv) => {
    const act = lv.id === level;
    return `<button type="button" class="level-chip ${act ? 'is-active' : ''}" data-rp-level="${escapeHtml(lv.id)}" aria-pressed="${act}">
      <strong>${escapeHtml(lv.label)}</strong>
      <span>${escapeHtml(lv.hint)}</span>
    </button>`;
  }).join('');

  const recCardsHtml = recs.map((rec, idx) => {
    const r = ROUTINES[rec.id];
    if (!r) return '';
    const isCurrent = r.id === activeId;
    const isEdited = Boolean(state.customRoutines && state.customRoutines[r.id]);
    return `
      <button type="button" class="routine-picker-item is-recommended ${isCurrent ? 'is-active' : ''}" data-rp-routine="${escapeHtml(r.id)}">
        <div class="routine-picker-item-top">
          <strong>${escapeHtml(r.name)}</strong>
          <span class="routine-picker-badges">
            ${isEdited ? '<span class="rg-edited-badge">Editada</span>' : ''}
            <span class="mini-pill is-done">Top ${idx + 1}</span>
          </span>
        </div>
        <span class="routine-picker-item-sub">${escapeHtml(rec.reason)}</span>
      </button>
    `;
  }).join('');

  const otherCardsHtml = Object.values(ROUTINES)
    .filter((r) => !recIds.has(r.id))
    .map((r) => {
      const isCurrent = r.id === activeId;
      const isEdited = Boolean(r.id !== 'personalizado' && state.customRoutines && state.customRoutines[r.id]);
      const meta = r.daysPerWeek > 0 ? `${r.daysPerWeek} días/sem · ${r.frequency}` : 'Flexible · conserva tus grupos y ejercicios actuales';
      return `
        <button type="button" class="routine-picker-item ${isCurrent ? 'is-active' : ''}" data-rp-routine="${escapeHtml(r.id)}">
          <div class="routine-picker-item-top">
            <strong>${escapeHtml(r.name)}</strong>
            <span class="routine-picker-badges">
              ${isEdited ? '<span class="rg-edited-badge">Editada</span>' : ''}
              ${isCurrent ? '<span class="mini-pill">Activa</span>' : ''}
            </span>
          </div>
          <span class="routine-picker-item-sub">${escapeHtml(meta)}</span>
        </button>
      `;
    }).join('');

  body.innerHTML = `
    <div class="rp-section">
      <span class="rp-eyebrow">Tu nivel de experiencia</span>
      <div class="level-chips">${levelChipsHtml}</div>
    </div>
    <div class="rp-section">
      <span class="rp-eyebrow">Recomendadas para tu nivel</span>
      <div class="routine-picker-list">${recCardsHtml}</div>
    </div>
    <div class="rp-section">
      <span class="rp-eyebrow">Otras rutinas</span>
      <div class="routine-picker-list">${otherCardsHtml}</div>
    </div>
  `;
}

export function openRoutinePickerModal() {
  renderRoutinePickerModal();
  openDialog('modal-routine-picker');
}

function cloneRoutineToDraft(routineId) {
  const r = getEffectiveRoutine(routineId);
  const week = r.week.map((w) => ({ ...w }));
  const days = r.days.map((d) => ({
    title: d.title,
    weekIndices: Array.isArray(d.weekIndices) ? [...d.weekIndices] : [],
    items: d.items.map((it) => ({ ...it }))
  }));
  days.forEach((d) => {
    d.weekIndices.forEach((wIdx) => {
      if (week[wIdx] && !week[wIdx].isRest && !week[wIdx].sessionTitle) {
        week[wIdx].sessionTitle = d.title;
      }
    });
  });
  return {
    routineId: r.id,
    name: r.name,
    shortName: r.shortName,
    summary: r.summary,
    frequency: r.frequency,
    sets: r.sets,
    setsDetail: r.setsDetail,
    reps: r.reps,
    repsDetail: r.repsDetail,
    rir: r.rir,
    rest: r.rest,
    restDetail: r.restDetail,
    highlightNote: r.highlightNote,
    week,
    days,
    daysPerWeek: week.filter((w) => !w.isRest).length,
    isEdited: Boolean(r.isEdited),
    restoredOriginal: false
  };
}

function getDraftRoutineForRender() {
  if (routineGuideDraft) {
    return {
      ...routineGuideDraft,
      daysPerWeek: routineGuideDraft.week.filter((w) => !w.isRest).length
    };
  }
  return getEffectiveRoutine(state.settings.activeRoutine);
}

function renderRoutineDayCardHtml(day, dIdx, isUnassigned = false) {
  const pickerOpen = rgAddingExDayIdx === dIdx;
  const qNorm = normalizeText(rgExSearchQuery);
  const catMatches = pickerOpen
    ? CATALOG_LIST.filter((c) => !qNorm || normalizeText(c.name).includes(qNorm) || normalizeText(MUSCLE_LABELS[c.muscleKey] || '').includes(qNorm)).slice(0, 12)
    : [];
  return `
    <div class="routine-day-block ${isUnassigned ? 'is-unassigned' : ''}">
      <h4>
        <span>${escapeHtml(day.title)}</span>
        <span class="routine-day-count">${day.items.length} ejercicios</span>
      </h4>
      ${day.items.map((it, iIdx) => `
        <div class="routine-day-item">
          <span class="routine-item-info">
            <span>${escapeHtml(it.name)}</span>
            <span class="routine-item-type">${escapeHtml(MUSCLE_LABELS[it.muscle] || '')}${it.type ? ` · ${escapeHtml(it.type)}` : ''}</span>
          </span>
          <span class="routine-item-right">
            <strong>${it.sets} × ${escapeHtml(it.reps)}</strong>
            <button type="button" class="icon-btn-tiny danger" data-rg-remove-ex="${dIdx}:${iIdx}" aria-label="Quitar ${escapeHtml(it.name)}" title="Quitar">${icon('trash', 13)}</button>
          </span>
        </div>
      `).join('')}
      <button type="button" class="text-action-btn" data-rg-add-ex="${dIdx}" style="margin-top:6px;">${pickerOpen ? 'Cerrar buscador' : '+ Añadir ejercicio'}</button>
      ${pickerOpen ? `
        <div class="rg-ex-picker">
          <input type="search" class="input" id="rg-ex-search-input" value="${escapeHtml(rgExSearchQuery)}" placeholder="Buscar ejercicio del catálogo..." autocomplete="off">
          <div class="rg-ex-picker-list">
            ${catMatches.length ? catMatches.map((c) => `
              <button type="button" class="rg-ex-pick-btn" data-rg-pick-ex="${dIdx}" data-rg-pick-id="${escapeHtml(c.id)}">
                <strong>${escapeHtml(c.name)}</strong>
                <span>${escapeHtml(MUSCLE_LABELS[c.muscleKey] || '')}</span>
              </button>
            `).join('') : '<span class="muted-text" style="font-size:0.74rem;padding:4px;">Sin coincidencias.</span>'}
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

function formatRoutineWeekChipLabel(rawLabel) {
  const txt = String(rawLabel || '').trim();
  const key = normalizeText(txt);
  const map = {
    libre: 'Libre',
    empuje: 'Emp',
    'empuje a': 'Emp A',
    'empuje b': 'Emp B',
    tiron: 'Tir',
    'tiron a': 'Tir A',
    'tiron b': 'Tir B',
    pierna: 'Pier',
    'pierna a': 'Pier A',
    'pierna b': 'Pier B',
    piernas: 'Pier',
    torso: 'Torso',
    'torso a': 'Tor A',
    'torso b': 'Tor B',
    pecho: 'Pecho',
    espalda: 'Esp',
    hombros: 'Homb',
    brazos: 'Braz',
    'pecho/esp': 'Pec/E',
    'hom/bra': 'H/Bra',
    'sentad.': 'Sent',
    sentadilla: 'Sent',
    banca: 'Banca',
    'p.muerto': 'P.M.',
    'peso muerto': 'P.M.',
    'accesor.': 'Acces',
    accesorios: 'Acces'
  };
  if (map[key]) return map[key];
  return txt.length > 6 ? txt.slice(0, 6) : txt;
}

function renderRoutineGuideBody() {
  const r = getDraftRoutineForRender();
  document.getElementById('modal-routine-guide-title').textContent = `Guía: ${r.name}`;

  const dirtyBadgeHtml = routineGuideDirty
    ? '<span class="rg-dirty-badge">Cambios sin guardar</span>'
    : '';
  const dirtyHintEl = document.getElementById('rg-dirty-hint');
  if (dirtyHintEl) dirtyHintEl.hidden = !routineGuideDirty;

  const editedBarHtml = (r.isEdited || routineGuideDirty) ? `
    <div class="rg-edited-bar">
      <div class="rg-edited-left">
        ${r.isEdited ? '<span class="rg-edited-badge">Editada</span>' : ''}
        ${dirtyBadgeHtml}
      </div>
      ${(r.isEdited && !r.restoredOriginal) ? '<button type="button" class="btn btn-secondary btn-xs" id="btn-restore-routine">Restaurar original</button>' : ''}
    </div>
  ` : '';

  const weekHtml = r.week.map((d, idx) => `
    <button type="button" class="rw-day is-btn ${d.isRest ? '' : 'is-work'} ${rgEditingDayIdx === idx ? 'is-editing' : ''}" data-rg-day-idx="${idx}" aria-pressed="${rgEditingDayIdx === idx}" title="${escapeHtml(d.sessionTitle || d.label)}">
      <strong>${escapeHtml(d.day)}</strong>
      <span>${escapeHtml(formatRoutineWeekChipLabel(d.label))}</span>
    </button>
  `).join('');

  let dayEditorHtml = '';
  if (rgEditingDayIdx !== null && r.week[rgEditingDayIdx] && r.days.length > 0) {
    const slot = r.week[rgEditingDayIdx];
    const opts = [
      ...r.days.map((d) => ({ label: d.title, isRest: false })),
      { label: 'Libre', isRest: true }
    ];
    dayEditorHtml = `
      <div class="rg-day-editor" id="rg-day-editor">
        <div class="rg-day-editor-head">
          <span>Asignar ${escapeHtml(slot.day)}</span>
          <button type="button" class="icon-btn-tiny" data-rg-close-day aria-label="Cerrar selector">${icon('close', 14)}</button>
        </div>
        <div class="rg-day-options">
          ${opts.map((opt) => {
            const curTitle = slot.sessionTitle || slot.label;
            const active = (opt.isRest && slot.isRest) || (!opt.isRest && !slot.isRest && normalizeText(curTitle) === normalizeText(opt.label));
            return `<button type="button" class="rg-day-opt-btn ${active ? 'is-active' : ''}" data-rg-assign-label="${escapeHtml(opt.label)}" data-rg-assign-rest="${opt.isRest ? '1' : '0'}">${escapeHtml(opt.label)}</button>`;
          }).join('')}
        </div>
      </div>
    `;
  }

  let daysHtml = '';
  if (r.days.length) {
    const entries = r.days.map((day, dIdx) => ({ day, dIdx }));
    const assigned = entries.filter(({ day }) => Array.isArray(day.weekIndices) && day.weekIndices.length > 0);
    const unassigned = entries.filter(({ day }) => !Array.isArray(day.weekIndices) || day.weekIndices.length === 0);
    let assignedHtml = '';
    if (assigned.length) {
      let activeEntry = assigned.find(({ dIdx }) => dIdx === rgActiveSessionIdx);
      if (!activeEntry) {
        activeEntry = assigned[0];
        rgActiveSessionIdx = activeEntry.dIdx;
      }
      const tabsHtml = `
        <div class="rg-session-tabs" role="tablist" aria-label="Sesiones de la rutina">
          ${assigned.map(({ day, dIdx }) => {
            const isAct = dIdx === activeEntry.dIdx;
            return `<button type="button" class="rg-session-tab ${isAct ? 'is-active' : ''}" role="tab" aria-selected="${isAct}" data-rg-session-tab="${dIdx}">${escapeHtml(day.title)}</button>`;
          }).join('')}
        </div>
      `;
      assignedHtml = tabsHtml + renderRoutineDayCardHtml(activeEntry.day, activeEntry.dIdx, false);
    } else {
      assignedHtml = '<p class="muted-text" style="font-size:0.8rem;">Todos los días están marcados como Libre.</p>';
    }
    const keepUnassignedOpen = unassigned.some(({ dIdx }) => dIdx === rgAddingExDayIdx);
    const unassignedHtml = unassigned.length ? `
      <details class="rg-unassigned-group" ${keepUnassignedOpen ? 'open' : ''}>
        <summary class="rg-unassigned-summary">
          <span>Sin día asignado (no incluida en tu plan)</span>
          <span class="rg-unassigned-right">
            <span class="routine-day-count">${unassigned.length}</span>
            <svg class="rg-unassigned-chevron" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
          </span>
        </summary>
        <div class="rg-unassigned-list">
          ${unassigned.map(({ day, dIdx }) => renderRoutineDayCardHtml(day, dIdx, true)).join('')}
        </div>
      </details>
    ` : '';
    daysHtml = assignedHtml + unassignedHtml;
  } else {
    daysHtml = '<p class="muted-text">En modo personalizado puedes crear tus propios grupos, series y repeticiones objetivo.</p>';
  }

  const freqText = r.daysPerWeek > 0 ? `${r.daysPerWeek} días/sem · ${r.frequency}` : 'Flexible';

  document.getElementById('routine-guide-body').innerHTML = `
    ${editedBarHtml}
    <p class="modal-text">${escapeHtml(r.summary)}</p>
    <div class="guide-meta-list">
      <div class="guide-meta-item"><span>Frecuencia</span><strong>${escapeHtml(freqText)}</strong></div>
      <div class="guide-meta-item"><span>Series efectivas</span><strong>${escapeHtml(r.setsDetail || `${r.sets} series`)}</strong></div>
      <div class="guide-meta-item"><span>Repeticiones</span><strong>${escapeHtml(r.repsDetail || r.reps)}</strong></div>
      <div class="guide-meta-item"><span>RIR / Descanso</span><strong>RIR ${escapeHtml(r.rir)} · ${escapeHtml(r.restDetail || `${r.rest} s`)}</strong></div>
    </div>
    ${r.highlightNote ? `<div class="guide-highlight-note">${escapeHtml(r.highlightNote)}</div>` : ''}
    <div>
      <h3 class="settings-section-title" style="margin-bottom:7px;">Calendario semanal (toca un día para cambiar)</h3>
      <div class="routine-week-grid">${weekHtml}</div>
      ${dayEditorHtml}
    </div>
    <div class="stack-sm">
      <h3 class="settings-section-title">Sesiones y ejercicios recomendados</h3>
      ${daysHtml}
    </div>
  `;
}

export function openRoutineGuideModal() {
  rgEditingDayIdx = null;
  rgActiveSessionIdx = 0;
  rgAddingExDayIdx = null;
  rgExSearchQuery = '';
  routineGuideDraft = cloneRoutineToDraft(state.settings.activeRoutine);
  routineGuideDirty = false;
  renderRoutineGuideBody();
  const isCustom = routineGuideDraft.routineId === 'personalizado';
  const loadWrap = document.getElementById('routine-load-exercises-wrap');
  const applyBtn = document.getElementById('btn-apply-routine');
  const dirtyHint = document.getElementById('rg-dirty-hint');
  if (loadWrap) loadWrap.hidden = isCustom;
  if (dirtyHint && isCustom) dirtyHint.hidden = true;
  if (applyBtn) {
    applyBtn.hidden = isCustom;
    applyBtn.textContent = isCustom ? 'Usar modo personalizado' : 'Aplicar esta rutina';
  }
  const loadChk = document.getElementById('routine-load-exercises');
  if (loadChk) loadChk.checked = !isCustom && Boolean(routineGuideDraft.isEdited);
  openDialog('modal-routine-guide');
}

export function applyActiveRoutineObjectives(replaceExercises = false) {
  const rId = normalizeRoutineId(state.settings.activeRoutine);
  if (rId === 'personalizado') {
    closeDialog(document.getElementById('modal-routine-guide'));
    return;
  }
  const hadDraftChanges = Boolean(routineGuideDraft && routineGuideDirty);
  if (routineGuideDraft && routineGuideDraft.routineId === rId && (routineGuideDirty || routineGuideDraft.restoredOriginal)) {
    if (!state.customRoutines) state.customRoutines = {};
    if (routineGuideDraft.restoredOriginal) {
      delete state.customRoutines[rId];
    } else {
      state.customRoutines[rId] = {
        week: routineGuideDraft.week.map((w) => ({ ...w })),
        days: routineGuideDraft.days.map((d) => ({
          title: d.title,
          weekIndices: Array.isArray(d.weekIndices) ? [...d.weekIndices] : [],
          items: d.items.map((it) => ({ ...it }))
        }))
      };
    }
  }
  const r = getEffectiveRoutine(rId);
  routineGuideDraft = null;
  routineGuideDirty = false;
  if ((replaceExercises || hadDraftChanges || r.isEdited) && r.days.length > 0) {
    replaceTemplateWithRoutine(r.id);
    setTimerPreset(r.rest);
    saveState();
    closeDialog(document.getElementById('modal-routine-guide'));
    hooks.syncWorkoutViews();
    showToast('Rutina actualizada');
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
  hooks.syncWorkoutViews();
  showToast('Rutina actualizada');
}

export function setTrainMode(mode) {
  setActiveTrainMode(mode === 'cardio' ? 'cardio' : 'fuerza');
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
  renderCardioStopwatch();
  saveNavState();
}

// Cronómetro independiente de cardio (desacoplado del temporizador de descanso de Fuerza)
const CARDIO_SW_STORAGE_KEY = 'fitwin_cardio_sw_v1';
const cardioStopwatch = {
  running: false,
  elapsedMs: 0,
  startedAt: 0,
  intervalId: null
};
let cardioExactSeconds = null;
let editCardioExactSeconds = null;

function persistCardioStopwatch() {
  try {
    if (!cardioStopwatch.running && cardioStopwatch.elapsedMs <= 0) {
      sessionStorage.removeItem(CARDIO_SW_STORAGE_KEY);
      return;
    }
    sessionStorage.setItem(CARDIO_SW_STORAGE_KEY, JSON.stringify({
      running: cardioStopwatch.running,
      elapsedMs: cardioStopwatch.elapsedMs,
      startedAt: cardioStopwatch.startedAt
    }));
  } catch (_err) { /* ignorar */ }
}

function restoreCardioStopwatch() {
  try {
    const raw = sessionStorage.getItem(CARDIO_SW_STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    const elapsed = Math.max(0, Number(saved?.elapsedMs) || 0);
    const started = Number(saved?.startedAt) || 0;
    const running = Boolean(saved?.running) && started > 0;
    cardioStopwatch.elapsedMs = elapsed;
    cardioStopwatch.startedAt = running ? started : 0;
    cardioStopwatch.running = running;
    if (running) {
      if (cardioStopwatch.intervalId) clearInterval(cardioStopwatch.intervalId);
      cardioStopwatch.intervalId = setInterval(renderCardioStopwatch, 250);
    }
  } catch (_err) { /* ignorar */ }
}

function populateCardioActivitySelects() {
  const optionsHtml = Object.entries(CARDIO_ACTIVITIES)
    .map(([key, act]) => `<option value="${escapeHtml(key)}">${escapeHtml(act.label)}</option>`)
    .join('');
  ['cardio-activity', 'edit-cardio-activity'].forEach((id) => {
    const sel = document.getElementById(id);
    if (!sel) return;
    const rawVal = sel.value === 'subir_escaleras' ? 'escaladora' : sel.value;
    sel.innerHTML = optionsHtml;
    sel.value = CARDIO_ACTIVITIES[rawVal] ? rawVal : 'caminadora';
    syncCustomSelect(sel);
  });
}

function syncCardioCustomNameField(selectId, wrapId) {
  const sel = document.getElementById(selectId);
  const wrap = document.getElementById(wrapId);
  if (!sel || !wrap) return;
  wrap.hidden = sel.value !== 'otro_deporte';
}

function computeCardioMet(actKey, intensity, exactMinutes, distanceKm) {
  const act = CARDIO_ACTIVITIES[actKey] || CARDIO_ACTIVITIES.caminadora;
  let met = act.mets[intensity] || act.mets.media || 4.3;
  let speedKmh = null;
  let adjustedBySpeed = false;
  if (Number.isFinite(distanceKm) && distanceKm > 0 && exactMinutes > 0) {
    speedKmh = distanceKm / (exactMinutes / 60);
    if (actKey === 'caminadora') {
      adjustedBySpeed = true;
      if (speedKmh < 4.5) met = 2.8;
      else if (speedKmh <= 5.5) met = 3.8;
      else if (speedKmh <= 6.5) met = 5.0;
      else met = 6.0;
    } else if (actKey === 'correr') {
      adjustedBySpeed = true;
      if (speedKmh < 8) met = 8.0;
      else if (speedKmh <= 10) met = 9.8;
      else if (speedKmh <= 12) met = 11.5;
      else met = 13.0;
    } else if (actKey === 'bicicleta') {
      adjustedBySpeed = true;
      if (speedKmh < 16) met = 4.0;
      else if (speedKmh <= 20) met = 6.8;
      else if (speedKmh <= 24) met = 8.5;
      else met = 10.0;
    } else if (actKey === 'ciclismo_spinning') {
      adjustedBySpeed = true;
      if (speedKmh < 19) met = 5.8;
      else if (speedKmh <= 24) met = 8.5;
      else if (speedKmh <= 29) met = 10.5;
      else met = 12.0;
    } else if (actKey === 'natacion') {
      adjustedBySpeed = true;
      if (speedKmh < 1.5) met = 5.8;
      else if (speedKmh <= 2.5) met = 8.3;
      else met = 10.0;
    }
  }
  return { met, speedKmh, adjustedBySpeed };
}

function computeCardioKcal(met, weightKg, exactMinutes) {
  return exactMinutes > 0 ? Math.round(((met * 3.5 * weightKg) / 200) * exactMinutes) : 0;
}

function getCardioStopwatchElapsedMs() {
  return cardioStopwatch.running
    ? cardioStopwatch.elapsedMs + (Date.now() - cardioStopwatch.startedAt)
    : cardioStopwatch.elapsedMs;
}

export function renderCardioStopwatch() {
  const cardEl = document.getElementById('cardio-stopwatch-card');
  const timeEl = document.getElementById('cardio-sw-time');
  const statusEl = document.getElementById('cardio-sw-status');
  const toggleBtn = document.getElementById('btn-cardio-sw-toggle');
  const resetBtn = document.getElementById('btn-cardio-sw-reset');
  const useBtn = document.getElementById('btn-cardio-sw-use');
  const elapsedMs = getCardioStopwatchElapsedMs();
  const totalSec = Math.floor(elapsedMs / 1000);
  const formatted = formatMMSS(totalSec);

  if (cardEl) cardEl.classList.toggle('is-running', cardioStopwatch.running);
  if (timeEl) timeEl.textContent = formatted;
  if (statusEl) {
    statusEl.textContent = cardioStopwatch.running
      ? 'En curso'
      : (elapsedMs > 0 ? 'Pausado' : 'Listo');
  }
  if (toggleBtn) toggleBtn.textContent = cardioStopwatch.running ? 'Pausar' : 'Iniciar';
  if (resetBtn) resetBtn.disabled = !cardioStopwatch.running && elapsedMs === 0;
  if (useBtn) useBtn.disabled = elapsedMs <= 0;

  // Mini-barra flotante global de Cardio visible en cualquier otra vista mientras tenga tiempo o esté corriendo
  const floatPill = document.getElementById('floating-cardio-pill');
  const floatTime = document.getElementById('float-cardio-time');
  const floatToggle = document.getElementById('btn-float-cardio-toggle');
  if (floatPill) {
    const hasTime = cardioStopwatch.running || elapsedMs > 0;
    const isViewingCardio = activeTab === 'entrenar' && activeTrainMode === 'cardio';
    const showPill = hasTime && !isViewingCardio;
    floatPill.hidden = !showPill;
    floatPill.classList.toggle('is-paused', !cardioStopwatch.running);
    floatPill.classList.remove('is-stacked');
    if (floatTime) floatTime.textContent = formatted;
    if (floatToggle) {
      floatToggle.innerHTML = cardioStopwatch.running
        ? '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>'
        : '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>';
    }
  }
  syncTopFloatingBannersState();
}

export function syncCardioStopwatchFromClock() {
  if (cardioStopwatch.running && !cardioStopwatch.intervalId) {
    cardioStopwatch.intervalId = setInterval(renderCardioStopwatch, 250);
  }
  renderCardioStopwatch();
}

export function toggleCardioStopwatch() {
  if (cardioStopwatch.running) {
    cardioStopwatch.elapsedMs += Date.now() - cardioStopwatch.startedAt;
    cardioStopwatch.running = false;
    cardioStopwatch.startedAt = 0;
    if (cardioStopwatch.intervalId) {
      clearInterval(cardioStopwatch.intervalId);
      cardioStopwatch.intervalId = null;
    }
  } else {
    cardioStopwatch.startedAt = Date.now();
    cardioStopwatch.running = true;
    if (cardioStopwatch.intervalId) clearInterval(cardioStopwatch.intervalId);
    cardioStopwatch.intervalId = setInterval(renderCardioStopwatch, 250);
  }
  persistCardioStopwatch();
  renderCardioStopwatch();
}

export function resetCardioStopwatch() {
  if (cardioStopwatch.intervalId) {
    clearInterval(cardioStopwatch.intervalId);
    cardioStopwatch.intervalId = null;
  }
  cardioStopwatch.running = false;
  cardioStopwatch.elapsedMs = 0;
  cardioStopwatch.startedAt = 0;
  persistCardioStopwatch();
  renderCardioStopwatch();
}

function applyCardioStopwatchTime() {
  const ms = getCardioStopwatchElapsedMs();
  if (ms <= 0) return;
  if (cardioStopwatch.running) {
    cardioStopwatch.elapsedMs = ms;
    cardioStopwatch.running = false;
    cardioStopwatch.startedAt = 0;
    if (cardioStopwatch.intervalId) {
      clearInterval(cardioStopwatch.intervalId);
      cardioStopwatch.intervalId = null;
    }
    persistCardioStopwatch();
    renderCardioStopwatch();
  }
  const totalSec = Math.max(1, Math.floor(ms / 1000));
  cardioExactSeconds = totalSec;
  const exactMins = Number((totalSec / 60).toFixed(2));
  const minsEl = document.getElementById('cardio-minutes');
  const hintEl = document.getElementById('cardio-exact-hint');
  if (minsEl) minsEl.value = String(exactMins);
  if (hintEl) {
    hintEl.textContent = `Exacto: ${formatCardioDuration(totalSec)}`;
    hintEl.hidden = false;
  }
  updateCardioEstimate();
  showToast(`Duración aplicada: ${formatCardioDuration(totalSec)}`);
}

export function updateCardioEstimate() {
  const actSel = document.getElementById('cardio-activity');
  const minsEl = document.getElementById('cardio-minutes');
  const distEl = document.getElementById('cardio-distance');
  const previewEl = document.getElementById('cardio-kcal-preview');
  const metaEl = document.getElementById('cardio-estimate-meta');
  const noteEl = document.getElementById('cardio-weight-note');
  if (!actSel || !previewEl || !metaEl) return;

  const actKey = CARDIO_ACTIVITIES[actSel.value] ? actSel.value : 'caminadora';
  const hasProfileWeight = Boolean(state.profile.weightKg && state.profile.weightKg > 0);
  const weightKg = hasProfileWeight ? state.profile.weightKg : 70;
  const exactMinutes = cardioExactSeconds !== null
    ? cardioExactSeconds / 60
    : Math.max(0, parseDecimal(minsEl?.value) || 0);
  const distRaw = distEl?.value?.trim() || '';
  const distNum = distRaw === '' ? null : parseDecimal(distRaw);
  const distanceKm = Number.isFinite(distNum) && distNum > 0 ? distNum : null;
  const { met, speedKmh, adjustedBySpeed } = computeCardioMet(actKey, activeCardioIntensity, exactMinutes, distanceKm);
  const kcal = computeCardioKcal(met, weightKg, exactMinutes);

  previewEl.textContent = `${fmtNum(kcal, 0)} kcal`;
  metaEl.textContent = adjustedBySpeed && speedKmh !== null
    ? `MET ${met.toFixed(1)} (${fmtNum(speedKmh, 1)} km/h) · ${fmtNum(weightKg, 1)} kg`
    : `MET ${met.toFixed(1)} · ${fmtNum(weightKg, 1)} kg`;
  if (noteEl) noteEl.hidden = hasProfileWeight;
}

export function renderCardioPanel() {
  populateCardioActivitySelects();
  syncCardioCustomNameField('cardio-activity', 'cardio-custom-name-wrap');
  renderCardioStopwatch();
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

  const totalSec = list.reduce((a, c) => {
    const sec = Number(c.durationSeconds);
    if (Number.isFinite(sec) && sec > 0) return a + Math.round(sec);
    return a + Math.round((Number(c.minutes) || 0) * 60);
  }, 0);
  const totalKcal = list.reduce((a, c) => a + (c.kcal || 0), 0);
  const summaryEl = document.getElementById('cardio-day-summary');
  if (summaryEl) summaryEl.textContent = `${formatCardioDuration(totalSec)} · ${fmtNum(totalKcal, 0)} kcal`;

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
          <span>${escapeHtml(formatCardioDuration(c.durationSeconds, c.minutes))}${distText}</span>
          <span>·</span>
          <span class="cardio-item-kcal">~${fmtNum(c.kcal, 0)} kcal</span>
          <span>· MET ${fmtNum(c.met, 1)}</span>
        </div>
      </div>
    `;
  }).join('');
}

export function updateEditCardioEstimate() {
  const actSel = document.getElementById('edit-cardio-activity');
  const minsEl = document.getElementById('edit-cardio-minutes');
  const distEl = document.getElementById('edit-cardio-distance');
  const previewEl = document.getElementById('edit-cardio-kcal-preview');
  const metaEl = document.getElementById('edit-cardio-estimate-meta');
  if (!actSel || !previewEl || !metaEl) return;
  const actKey = CARDIO_ACTIVITIES[actSel.value] ? actSel.value : 'caminadora';
  const exactMinutes = editCardioExactSeconds !== null
    ? editCardioExactSeconds / 60
    : Math.max(0, parseDecimal(minsEl?.value) || 0);
  const distRaw = distEl?.value?.trim() || '';
  const distNum = distRaw === '' ? null : parseDecimal(distRaw);
  const distanceKm = Number.isFinite(distNum) && distNum > 0 ? distNum : null;
  const weightKg = state.profile.weightKg && state.profile.weightKg > 0 ? state.profile.weightKg : 70;
  const { met, speedKmh, adjustedBySpeed } = computeCardioMet(actKey, editCardioIntensity, exactMinutes, distanceKm);
  const kcal = computeCardioKcal(met, weightKg, exactMinutes);
  previewEl.textContent = `${fmtNum(kcal, 0)} kcal`;
  metaEl.textContent = adjustedBySpeed && speedKmh !== null
    ? `MET ${met.toFixed(1)} (${fmtNum(speedKmh, 1)} km/h) · ${fmtNum(weightKg, 1)} kg`
    : `MET ${met.toFixed(1)} · ${fmtNum(weightKg, 1)} kg`;
}

export function openEditCardioModal(cardioId) {
  const item = (state.cardioSessions || []).find((c) => c.id === cardioId);
  if (!item) return;
  populateCardioActivitySelects();
  document.getElementById('edit-cardio-id').value = item.id;
  const actSel = document.getElementById('edit-cardio-activity');
  const rawAct = item.activity === 'subir_escaleras' ? 'escaladora' : item.activity;
  actSel.value = CARDIO_ACTIVITIES[rawAct] ? rawAct : 'caminadora';
  syncCustomSelect(actSel);
  syncCardioCustomNameField('edit-cardio-activity', 'edit-cardio-custom-name-wrap');
  const editCustomInput = document.getElementById('edit-cardio-custom-name');
  if (editCustomInput) {
    editCustomInput.value = actSel.value === 'otro_deporte' && item.activityLabel !== CARDIO_ACTIVITIES.otro_deporte.label
      ? (item.activityLabel || '')
      : '';
  }
  setEditCardioIntensity(['baja', 'media', 'alta'].includes(item.intensity) ? item.intensity : 'media');
  document.querySelectorAll('[data-edit-cardio-intensity]').forEach((btn) => {
    const act = btn.dataset.editCardioIntensity === editCardioIntensity;
    btn.classList.toggle('is-active', act);
    btn.setAttribute('aria-pressed', String(act));
  });
  editCardioExactSeconds = Number.isFinite(Number(item.durationSeconds)) && Number(item.durationSeconds) > 0
    ? Math.round(Number(item.durationSeconds))
    : null;
  document.getElementById('edit-cardio-minutes').value = item.minutes ? String(item.minutes) : '';
  document.getElementById('edit-cardio-distance').value = item.distanceKm ? String(item.distanceKm) : '';
  document.getElementById('edit-cardio-date').value = item.date || toLocalISODate();
  updateEditCardioEstimate();
  openDialog('modal-cardio-edit');
}

export function renderTrainView() {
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
  const chevronSvg = '<svg class="exercise-collapse-chevron" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
  const miniCheckSvg = '<svg class="ex-prog-check" viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';

  listEl.innerHTML = exercises.map((ex) => {
    const sets = ensureDraftSets(ex);
    const prevSets = getLastLoggedSetsForExercise(ex.id);
    const { doneCount, volKg } = computeExerciseDraftStats(ex.id);
    const isComplete = sets.length > 0 && doneCount >= sets.length;
    const isCollapsed = collapsedExercises.has(ex.id);
    const fallbackImg = getMuscleImage(activeGroup.muscle, activeGroup.name);
    const animImgs = getExerciseAnimImages(ex);
    const thumbHtml = animImgs
      ? `<img class="exercise-thumb-img" src="${escapeHtml(animImgs[thumbPhase])}" data-img0="${escapeHtml(animImgs[0])}" data-img1="${escapeHtml(animImgs[1])}" alt="${escapeHtml(ex.name)}" loading="lazy" onerror="this.dataset.failed='1';this.src='${fallbackImg}';">`
      : `<img class="exercise-thumb-img" src="${fallbackImg}" alt="${escapeHtml(ex.name)}" loading="lazy">`;

    const isUni = Boolean(ex.unilateral);
    const notesOpen = expandedNotesByEx.has(ex.id);
    const anyNote = sets.some((st) => Boolean(st.note && String(st.note).trim()));
    const rowsHtml = sets.map((s, idx) => {
      const prev = prevSets ? (prevSets[idx] || prevSets[prevSets.length - 1]) : null;
      const showNoteRow = notesOpen || Boolean(s.note && String(s.note).trim());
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

        const repeatIcon = hasPrev ? '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>' : '';
        return `
          <div class="set-row is-unilateral ${s.done ? 'is-done' : ''}" data-ex-id="${escapeHtml(ex.id)}" data-set-idx="${idx}">
            <div class="uni-set-top">
              <span class="uni-set-label">Serie ${idx + 1}</span>
              <button type="button" class="prev-btn ${hasPrev ? 'is-tappable' : ''}" data-action="copy-prev" ${prevAttrs} ${hasPrev ? 'title="Toca para copiar el registro previo"' : 'disabled'}>${repeatIcon}<span>${escapeHtml(prevLabel)}</span></button>
            </div>
            <div class="uni-side-grid uni-side-left">
              <span class="uni-side-pill is-left">Izq</span>
              <input type="number" inputmode="decimal" step="0.5" min="0" class="set-input" data-field="weightLeft" value="${escapeHtml(dWL)}" placeholder="0" aria-label="Peso izquierdo en ${unitLabel()}, serie ${idx + 1}">
              <input type="number" inputmode="numeric" step="1" min="0" data-int class="set-input" data-field="repsLeft" value="${escapeHtml(dRL)}" placeholder="0" aria-label="Reps izquierda, serie ${idx + 1}">
              <input type="number" inputmode="numeric" step="1" min="0" data-int class="set-input" data-field="rirLeft" value="${escapeHtml(dRirL)}" placeholder="0" aria-label="RIR izquierdo, serie ${idx + 1}">
              <button type="button" class="uni-copy-btn" data-action="copy-l-to-r" title="Copiar lado izquierdo al derecho" aria-label="Copiar Izq a Der">=</button>
            </div>
            <div class="uni-side-grid uni-side-right">
              <span class="uni-side-pill is-right">Der</span>
              <input type="number" inputmode="decimal" step="0.5" min="0" class="set-input" data-field="weightRight" value="${escapeHtml(dWR)}" placeholder="0" aria-label="Peso derecho en ${unitLabel()}, serie ${idx + 1}">
              <input type="number" inputmode="numeric" step="1" min="0" data-int class="set-input" data-field="repsRight" value="${escapeHtml(dRR)}" placeholder="0" aria-label="Reps derecha, serie ${idx + 1}">
              <input type="number" inputmode="numeric" step="1" min="0" data-int class="set-input" data-field="rirRight" value="${escapeHtml(dRirR)}" placeholder="0" aria-label="RIR derecho, serie ${idx + 1}">
              <label class="set-check-label" aria-label="Completar serie ${idx + 1}">
                <input type="checkbox" class="set-check-input" data-field="done" ${s.done ? 'checked' : ''}>
                <span class="set-check-box" aria-hidden="true">${icon('check', 16)}</span>
              </label>
            </div>
            <div class="set-note-row"${showNoteRow ? '' : ' hidden'}>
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
              class="prev-btn ${hasPrev ? 'is-tappable' : ''}"
              data-action="copy-prev"
              data-prev-weight-kg="${hasPrev ? escapeHtml(String(prev.weight)) : ''}"
              data-prev-reps="${hasPrev ? escapeHtml(fmtNum(prev.reps, 0)) : ''}"
              ${hasPrev ? 'title="Toca para copiar el registro previo"' : 'disabled'}
            >${hasPrev ? '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>' : ''}<span>${escapeHtml(prevLabel)}</span></button>
            <input type="number" inputmode="decimal" step="0.5" min="0" class="set-input" data-field="weight" value="${escapeHtml(displayW)}" placeholder="0" aria-label="Peso en ${unitLabel()}, serie ${idx + 1}">
            <input type="number" inputmode="numeric" step="1" min="0" data-int class="set-input" data-field="reps" value="${escapeHtml(displayR)}" placeholder="0" aria-label="Repeticiones, serie ${idx + 1}">
            <input type="number" inputmode="numeric" step="1" min="0" data-int class="set-input" data-field="rir" value="${escapeHtml(displayRir)}" placeholder="0" aria-label="RIR, serie ${idx + 1}">
            <label class="set-check-label" aria-label="Completar serie ${idx + 1}">
              <input type="checkbox" class="set-check-input" data-field="done" ${s.done ? 'checked' : ''}>
              <span class="set-check-box" aria-hidden="true">${icon('check', 16)}</span>
            </label>
          </div>
          <div class="set-note-row"${showNoteRow ? '' : ' hidden'}>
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
      <article class="exercise-card${isCollapsed ? ' is-collapsed' : ''}${isComplete ? ' is-all-done' : ''}" data-exercise-card="${escapeHtml(ex.id)}">
        <div class="exercise-card-header" data-ex-header="${escapeHtml(ex.id)}">
          <button type="button" class="exercise-thumb-btn" data-action="view-technique" data-ex-id="${escapeHtml(ex.id)}" aria-label="Ver técnica de ${escapeHtml(ex.name)}">
            ${thumbHtml}
          </button>
          <div class="exercise-head-main">
            <div class="exercise-title-row">
              <h4 class="exercise-title">${escapeHtml(ex.name)}</h4>
              <div class="exercise-edit-btns">
                <button type="button" class="icon-btn-tiny exercise-note-btn${notesOpen ? ' is-open' : ''}${anyNote ? ' has-note' : ''}" data-action="toggle-notes" data-ex-id="${escapeHtml(ex.id)}" aria-label="Mostrar u ocultar notas de ${escapeHtml(ex.name)}" aria-pressed="${notesOpen ? 'true' : 'false'}" title="Notas de series"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg></button>
                <button type="button" class="icon-btn-tiny" data-action="edit-exercise" data-ex-id="${escapeHtml(ex.id)}" aria-label="Editar ${escapeHtml(ex.name)}">${icon('edit', 16)}</button>
                <button type="button" class="icon-btn-tiny danger" data-action="delete-exercise" data-ex-id="${escapeHtml(ex.id)}" aria-label="Eliminar ${escapeHtml(ex.name)}">${icon('trash', 16)}</button>
                <button type="button" class="icon-btn-tiny exercise-collapse-btn" data-action="toggle-collapse" data-ex-id="${escapeHtml(ex.id)}" aria-expanded="${isCollapsed ? 'false' : 'true'}" aria-label="${isCollapsed ? 'Desplegar' : 'Plegar'} ${escapeHtml(ex.name)}" title="${isCollapsed ? 'Desplegar' : 'Plegar'}">${chevronSvg}</button>
              </div>
            </div>
            <div class="exercise-collapsed-summary">
              <span class="ex-prog-badge${isComplete ? ' is-complete' : ''}" data-ex-prog-badge="${escapeHtml(ex.id)}"><span>${doneCount}/${sets.length}</span>${isComplete ? miniCheckSvg : ''}</span>
              <span class="ex-collapsed-vol" data-ex-vol-chip="${escapeHtml(ex.id)}">${formatVolume(volKg)}</span>
            </div>
            <div class="exercise-meta-row">
              <button type="button" class="target-badge-btn" data-action="edit-exercise" data-ex-id="${escapeHtml(ex.id)}" title="Toca para editar objetivo">${ex.targetSets} × ${escapeHtml(ex.targetReps)}${rirText}</button>
              ${isUni ? '<span class="unilateral-tag">Unilateral</span>' : ''}
              ${ex.dayLabel ? `<span class="exercise-day-tag">${escapeHtml(ex.dayLabel)}</span>` : ''}
              <button type="button" class="tech-link-btn" data-action="view-technique" data-ex-id="${escapeHtml(ex.id)}">${icon('play', 12)}<span>Ver técnica</span></button>
            </div>
          </div>
        </div>

        <div class="exercise-card-body-wrap" aria-hidden="${isCollapsed ? 'true' : 'false'}">
          <div class="exercise-card-body">
            ${headHtml}

            <div class="sets-container">${rowsHtml}</div>

            <div class="exercise-footer">
              <div class="set-mgmt-btns">
                <button type="button" class="text-action-btn" data-action="add-set" data-ex-id="${escapeHtml(ex.id)}">+ Añadir serie</button>
                <button type="button" class="text-action-btn" style="color:var(--text-muted);" data-action="remove-set" data-ex-id="${escapeHtml(ex.id)}" ${sets.length <= 1 ? 'disabled' : ''}>Quitar</button>
              </div>
              <span class="exercise-vol-text" data-vol-label="${escapeHtml(ex.id)}">${doneCount}/${sets.length} · ${formatVolume(volKg)}</span>
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('');

  syncCollapseDoneButton();
  updateTrainSummaryBars();
}

function getActiveGroupExercises() {
  const activeGroup = state.groups.find((g) => g.id === state.draft.activeGroupId) || state.groups[0];
  if (!activeGroup) return [];
  return state.exercises.filter((e) => e.groupId === activeGroup.id);
}

function syncExerciseCardProgressUI(exId) {
  const ex = state.exercises.find((x) => x.id === exId);
  if (!ex) return;
  const sets = ensureDraftSets(ex);
  const st = computeExerciseDraftStats(exId);
  const isComplete = sets.length > 0 && st.doneCount >= sets.length;
  const volText = formatVolume(st.volKg);

  const volLbl = document.querySelector(`[data-vol-label="${CSS.escape(exId)}"]`);
  if (volLbl) volLbl.textContent = `${st.doneCount}/${sets.length} · ${volText}`;

  const volChip = document.querySelector(`[data-ex-vol-chip="${CSS.escape(exId)}"]`);
  if (volChip) volChip.textContent = volText;

  const badge = document.querySelector(`[data-ex-prog-badge="${CSS.escape(exId)}"]`);
  if (badge) {
    badge.classList.toggle('is-complete', isComplete);
    const checkSvg = isComplete
      ? '<svg class="ex-prog-check" viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>'
      : '';
    badge.innerHTML = `<span>${st.doneCount}/${sets.length}</span>${checkSvg}`;
  }

  const card = document.querySelector(`[data-exercise-card="${CSS.escape(exId)}"]`);
  if (card) card.classList.toggle('is-all-done', isComplete);

  syncCollapseDoneButton();
}

function syncCollapseDoneButton() {
  const btn = document.getElementById('btn-collapse-done-exercises');
  const lbl = document.getElementById('btn-collapse-done-label');
  if (!btn || !lbl) return;
  const exercises = getActiveGroupExercises();
  if (exercises.length === 0) {
    btn.hidden = true;
    return;
  }

  let openCompleted = 0;
  let collapsedCount = 0;
  for (const ex of exercises) {
    const sets = ensureDraftSets(ex);
    const { doneCount } = computeExerciseDraftStats(ex.id);
    const isComplete = sets.length > 0 && doneCount >= sets.length;
    const isCol = collapsedExercises.has(ex.id);
    if (isCol) collapsedCount += 1;
    if (isComplete && !isCol) openCompleted += 1;
  }

  if (openCompleted > 0) {
    btn.hidden = false;
    btn.dataset.collapseMode = 'done';
    btn.classList.remove('is-expand-mode');
    lbl.textContent = openCompleted === 1 ? 'Plegar listo' : `Plegar listos (${openCompleted})`;
  } else if (collapsedCount > 0) {
    btn.hidden = false;
    btn.dataset.collapseMode = 'expand';
    btn.classList.add('is-expand-mode');
    lbl.textContent = 'Expandir todos';
  } else {
    btn.hidden = true;
  }
}

function setExerciseCollapsedDOM(exId, collapsed) {
  if (collapsed) collapsedExercises.add(exId);
  else collapsedExercises.delete(exId);
  const card = document.querySelector(`[data-exercise-card="${CSS.escape(exId)}"]`);
  if (!card) return;
  card.classList.toggle('is-collapsed', collapsed);
  const bodyWrap = card.querySelector('.exercise-card-body-wrap');
  if (bodyWrap) bodyWrap.setAttribute('aria-hidden', collapsed ? 'true' : 'false');
  const toggleBtn = card.querySelector('[data-action="toggle-collapse"]');
  if (toggleBtn) {
    toggleBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    const ex = state.exercises.find((x) => x.id === exId);
    const name = ex ? ex.name : 'ejercicio';
    toggleBtn.setAttribute('aria-label', `${collapsed ? 'Desplegar' : 'Plegar'} ${name}`);
    toggleBtn.title = collapsed ? 'Desplegar' : 'Plegar';
  }
}

let pendingFinishHadDraft = false;

export function saveCurrentSession(finalize = false, forceFinalize = false) {
  const entries = [];
  const savedExIds = [];

  for (const [exerciseId, sets] of Object.entries(state.draft.setsByExercise)) {
    if (!Array.isArray(sets)) continue;
    const ex = state.exercises.find((e) => e.id === exerciseId);
    const isUni = Boolean(ex && ex.unilateral);
    const doneSets = sets.filter((s) => {
      if (!s.done) return false;
      if (isUni) {
        return (Number(s.repsLeft) > 0) || (Number(s.repsRight) > 0);
      }
      return Number(s.reps) > 0;
    });
    if (!doneSets.length) continue;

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
  const progBefore = getWorkoutProgressForDate(sessionDate);
  const draftSetsCount = entries.reduce((acc, en) => acc + en.sets.length, 0);

  // Validación estricta: ni Guardar avance ni Finalizar entreno permiten guardar 0 series válidas
  if (!entries.length && !(finalize && progBefore.savedSets > 0)) {
    showToast('Marca al menos una serie antes de guardar', true);
    return;
  }

  // Validación inteligente al finalizar (umbral 70% o grupos distintos al plan)
  if (finalize && !forceFinalize) {
    const planTarget = getPlannedWorkoutTargetForDate(sessionDate);
    const totalSetsWithDraft = progBefore.savedSets + draftSetsCount;
    const plannedSets = Math.max(1, planTarget.plannedSets || 8);
    const ratio = totalSetsWithDraft / plannedSets;

    const trainedGroupIds = new Set();
    state.sessions
      .filter((s) => s.date === sessionDate)
      .forEach((s) => (s.entries || []).forEach((en) => { if (en.groupId) trainedGroupIds.add(en.groupId); }));
    entries.forEach((en) => { if (en.groupId) trainedGroupIds.add(en.groupId); });

    const groupMismatch = !planTarget.isRestOrCustom
      && Array.isArray(planTarget.plannedGroupIds)
      && planTarget.plannedGroupIds.length > 0
      && trainedGroupIds.size > 0
      && !planTarget.plannedGroupIds.some((gid) => trainedGroupIds.has(gid));

    if (ratio < 0.7 || groupMismatch) {
      pendingFinishHadDraft = entries.length > 0;
      const msgEl = document.getElementById('finish-confirm-message');
      const draftBtn = document.getElementById('btn-finish-confirm-draft');
      if (msgEl) {
        if (groupMismatch) {
          msgEl.textContent = `Hoy tu plan marca ${planTarget.dayTitle} (${plannedSets} series), pero registraste ${totalSetsWithDraft} series de otro grupo muscular. ¿Deseas marcar el entreno de hoy como completado de todas formas?`;
        } else {
          msgEl.textContent = `Llevas ${totalSetsWithDraft} de ${plannedSets} series planificadas (${Math.round(ratio * 100)}%). ¿Deseas marcar el entreno de hoy como completado o guardarlo como avance?`;
        }
      }
      if (draftBtn) draftBtn.hidden = !pendingFinishHadDraft;
      openDialog('modal-finish-confirm');
      return;
    }
  }

  if (entries.length > 0) {
    state.sessions.push({
      id: uid('ses'),
      date: sessionDate,
      createdAt: Date.now(),
      completed: Boolean(finalize),
      entries
    });
    savedExIds.forEach((id) => delete state.draft.setsByExercise[id]);
  }

  if (!state.completedWorkoutDates) state.completedWorkoutDates = {};
  if (finalize) {
    state.completedWorkoutDates[sessionDate] = true;
    state.sessions.forEach((s) => {
      if (s.date === sessionDate) s.completed = true;
    });
  }
  reconcileWorkoutDateStatus(sessionDate);

  saveState();
  const sesDateObj = parseISODate(sessionDate);
  setCalYear(sesDateObj.getFullYear());
  setCalMonth(sesDateObj.getMonth());
  setSelectedCalendarDate(sessionDate);
  const progAfter = getWorkoutProgressForDate(sessionDate);
  hooks.syncWorkoutViews();

  if (finalize) {
    showToast('Entreno finalizado y guardado');
  } else {
    showToast(`Avance guardado · En progreso (${progAfter.savedSets}/${progAfter.plannedSets} series)`);
  }
}

// -------------------- Pickers y modales de grupos / ejercicios --------------------
export function renderGroupPickerList(query = '') {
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

export function openGroupPicker() {
  const search = document.getElementById('group-picker-search');
  search.value = '';
  renderGroupPickerList('');
  openDialog('modal-group-picker');
}

export function openGroupEditModal(groupToEdit = null, prefillName = '') {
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

// Filtrado estricto de ejercicios según el grupo muscular principal (v3.9.9: 13 grupos base unificados)
export function getAllowedCatalogKeysForGroup(grp) {
  if (!grp) return Object.keys(EXERCISE_CATALOG);
  const key = resolveCanonicalMuscleKey(grp.muscle, grp.name);
  if (key === 'fullbody') return Object.keys(EXERCISE_CATALOG);
  // Hombro posterior se unificó dentro de Hombros
  if (key === 'hombros' || key === 'hombro-posterior') return ['hombros'];
  if (EXERCISE_CATALOG[key]) return [key];
  return [key];
}

export function renderExercisePickerList(query = '') {
  const q = normalizeText(query);
  const listEl = document.getElementById('exercise-picker-list');
  const bannerEl = document.getElementById('picker-scope-banner');
  const activeGroup = getGroupById(state.draft.activeGroupId);
  const allowedKeys = getAllowedCatalogKeysForGroup(activeGroup);
  const allowed = new Set(allowedKeys);

  if (bannerEl && activeGroup) {
    bannerEl.innerHTML = `Mostrando solo ejercicios principales de <strong>${escapeHtml(activeGroup.name)}</strong>.`;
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

export function openExercisePicker() {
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

export function openExerciseEditModal(exToEdit = null, prefillName = '') {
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
export function renderSavedVideoCard(videoUrl) {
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

export function openTechniqueModal(exerciseId) {
  const ex = state.exercises.find((e) => e.id === exerciseId);
  if (!ex) return;
  setActiveTechniqueExerciseId(exerciseId);
  const grp = getGroupById(ex.groupId);
  const tech = getEffectiveTechnique(ex);
  const cat = getExerciseCatalogEntry(ex);
  const muscleKey = cat ? cat.muscleKey : (grp ? resolveCanonicalMuscleKey(grp.muscle, grp.name) : 'fullbody');
  const fallbackImg = getMuscleImage(muscleKey, grp ? grp.name : '');
  const maleFallbackImg = getMuscleFallbackImage(muscleKey, grp ? grp.name : '');

  document.getElementById('modal-technique-title').textContent = ex.name;

  // Configurar animación 0.jpg <-> 1.jpg con fallback seguro (femenina -> masculina -> fullbody)
  stopTechAnimInterval();
  const animImgEl = document.getElementById('tech-anim-img');
  techAnim.images = cat && cat.images ? cat.images : null;
  techAnim.phase = 0;
  techAnim.playing = true;
  animImgEl.dataset.fbStep = '0';
  animImgEl.onerror = () => {
    stopTechAnimInterval();
    techAnim.images = null;
    if (animImgEl.dataset.fbStep === '0') {
      animImgEl.dataset.fbStep = '1';
      animImgEl.src = fallbackImg;
      updateTechAnimFrame();
    } else if (animImgEl.dataset.fbStep === '1' && maleFallbackImg !== fallbackImg) {
      animImgEl.dataset.fbStep = '2';
      animImgEl.src = maleFallbackImg;
    } else {
      animImgEl.onerror = null;
      animImgEl.src = 'assets/muscles/fullbody.jpeg';
    }
  };
  if (techAnim.images) {
    updateTechAnimFrame();
    startTechAnim();
  } else {
    animImgEl.dataset.fbStep = '1';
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
  document.getElementById('link-tech-tiktok').href = `https://www.google.com/search?tbm=vid&q=${encodeURIComponent('site:tiktok.com como hacer ' + ex.name)}`;

  document.getElementById('tech-video-url').value = ex.videoUrl || '';
  renderSavedVideoCard(ex.videoUrl || '');

  openDialog('modal-technique');
}


export function bindWorkoutEvents() {
  // --- Entreno: modo Fuerza | Cardio, filtro Hoy | Todos, rutina y cronómetro ---
  document.querySelectorAll('[data-train-mode]').forEach((btn) => {
    btn.addEventListener('click', () => setTrainMode(btn.dataset.trainMode));
  });
  document.querySelectorAll('[data-group-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setTrainGroupFilter(btn.dataset.groupFilter === 'hoy' ? 'hoy' : 'todos');
      renderTrainView();
      requestAnimationFrame(() => {
        const activeCard = document.querySelector('#groups-list .group-card.is-active');
        if (activeCard && typeof activeCard.scrollIntoView === 'function') {
          activeCard.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
      });
    });
  });
  populateCardioActivitySelects();
  restoreCardioStopwatch();
  syncCardioCustomNameField('cardio-activity', 'cardio-custom-name-wrap');
  renderCardioStopwatch();
  document.getElementById('btn-cardio-sw-toggle')?.addEventListener('click', toggleCardioStopwatch);
  document.getElementById('btn-cardio-sw-reset')?.addEventListener('click', resetCardioStopwatch);
  document.getElementById('btn-cardio-sw-use')?.addEventListener('click', applyCardioStopwatchTime);
  document.getElementById('cardio-activity').addEventListener('change', () => {
    syncCardioCustomNameField('cardio-activity', 'cardio-custom-name-wrap');
    updateCardioEstimate();
  });
  document.getElementById('cardio-minutes').addEventListener('input', () => {
    cardioExactSeconds = null;
    const hintEl = document.getElementById('cardio-exact-hint');
    if (hintEl) hintEl.hidden = true;
    updateCardioEstimate();
  });
  document.getElementById('cardio-distance').addEventListener('input', updateCardioEstimate);
  document.querySelectorAll('[data-cardio-intensity]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setActiveCardioIntensity(btn.dataset.cardioIntensity);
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
    const minutesInput = parseDecimal(document.getElementById('cardio-minutes').value);
    const durationSeconds = cardioExactSeconds !== null
      ? clamp(Math.round(cardioExactSeconds), 1, 36000)
      : (Number.isFinite(minutesInput) && minutesInput > 0 ? clamp(Math.round(minutesInput * 60), 1, 36000) : 0);
    if (durationSeconds <= 0) {
      showToast('Ingresa una duración mayor a 0 minutos', true);
      return;
    }
    const exactMinutes = durationSeconds / 60;
    const distRaw = document.getElementById('cardio-distance').value.trim();
    const distNum = distRaw === '' ? null : parseDecimal(distRaw);
    const distanceKm = Number.isFinite(distNum) && distNum > 0 ? Number(distNum.toFixed(2)) : null;
    const act = CARDIO_ACTIVITIES[actKey];
    const customName = actKey === 'otro_deporte'
      ? (document.getElementById('cardio-custom-name')?.value || '').trim().slice(0, 50)
      : '';
    const activityLabel = customName || act.label;
    const { met } = computeCardioMet(actKey, activeCardioIntensity, exactMinutes, distanceKm);
    const weightUsedKg = state.profile.weightKg && state.profile.weightKg > 0 ? state.profile.weightKg : 70;
    const storedMins = clamp(Number(exactMinutes.toFixed(2)), 0.01, 600);
    const kcal = computeCardioKcal(met, weightUsedKg, exactMinutes);
    const dateStr = state.draft.date || toLocalISODate();

    if (!Array.isArray(state.cardioSessions)) state.cardioSessions = [];
    state.cardioSessions.push({
      id: uid('cardio'),
      date: dateStr,
      activity: actKey,
      activityLabel,
      minutes: storedMins,
      durationSeconds,
      intensity: activeCardioIntensity,
      distanceKm,
      met: Number(met.toFixed(2)),
      weightUsedKg,
      kcal,
      createdAt: Date.now()
    });
    saveState();
    setSelectedCalendarDate(dateStr);
    cardioExactSeconds = null;
    const hintEl = document.getElementById('cardio-exact-hint');
    if (hintEl) hintEl.hidden = true;
    document.getElementById('cardio-minutes').value = '';
    document.getElementById('cardio-distance').value = '';
    const customNameEl = document.getElementById('cardio-custom-name');
    if (customNameEl) customNameEl.value = '';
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
  document.getElementById('edit-cardio-activity').addEventListener('change', () => {
    syncCardioCustomNameField('edit-cardio-activity', 'edit-cardio-custom-name-wrap');
    updateEditCardioEstimate();
  });
  document.getElementById('edit-cardio-minutes').addEventListener('input', () => {
    editCardioExactSeconds = null;
    updateEditCardioEstimate();
  });
  document.getElementById('edit-cardio-distance').addEventListener('input', updateEditCardioEstimate);
  document.querySelectorAll('[data-edit-cardio-intensity]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setEditCardioIntensity(btn.dataset.editCardioIntensity);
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
    const minutesInput = parseDecimal(document.getElementById('edit-cardio-minutes').value);
    const durationSeconds = editCardioExactSeconds !== null
      ? clamp(Math.round(editCardioExactSeconds), 1, 36000)
      : (Number.isFinite(minutesInput) && minutesInput > 0 ? clamp(Math.round(minutesInput * 60), 1, 36000) : 0);
    if (durationSeconds <= 0) {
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
    const customName = actKey === 'otro_deporte'
      ? (document.getElementById('edit-cardio-custom-name')?.value || '').trim().slice(0, 50)
      : '';
    const activityLabel = customName || act.label;
    const exactMinutes = durationSeconds / 60;
    const weightUsedKg = state.profile.weightKg && state.profile.weightKg > 0 ? state.profile.weightKg : 70;
    const storedMins = clamp(Number(exactMinutes.toFixed(2)), 0.01, 600);
    const distRaw = document.getElementById('edit-cardio-distance').value.trim();
    const distNum = distRaw === '' ? null : parseDecimal(distRaw);
    const distanceKm = Number.isFinite(distNum) && distNum > 0 ? Number(distNum.toFixed(2)) : null;
    const { met } = computeCardioMet(actKey, editCardioIntensity, exactMinutes, distanceKm);
    const kcal = computeCardioKcal(met, weightUsedKg, exactMinutes);

    state.cardioSessions[idx] = {
      ...state.cardioSessions[idx],
      date: dateVal,
      activity: actKey,
      activityLabel,
      minutes: storedMins,
      durationSeconds,
      intensity: editCardioIntensity,
      distanceKm,
      met: Number(met.toFixed(2)),
      weightUsedKg,
      kcal
    };
    editCardioExactSeconds = null;
    saveState();
    closeDialog(document.getElementById('modal-cardio-edit'));
    hooks.refreshAll();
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

  document.getElementById('btn-routine-picker')?.addEventListener('click', openRoutinePickerModal);
  document.getElementById('routine-picker-body')?.addEventListener('click', (e) => {
    const lvBtn = e.target.closest('[data-rp-level]');
    if (lvBtn) {
      const nextLv = lvBtn.dataset.rpLevel;
      if (['novato', 'intermedio', 'avanzado'].includes(nextLv)) {
        state.profile.experienceLevel = nextLv;
        saveState();
        renderRoutinePickerModal();
        const prefExp = document.getElementById('pref-experience');
        if (prefExp) { prefExp.value = nextLv; syncCustomSelect(prefExp); }
      }
      return;
    }
    const rBtn = e.target.closest('[data-rp-routine]');
    if (rBtn) {
      const nextId = rBtn.dataset.rpRoutine;
      closeDialog(document.getElementById('modal-routine-picker'));
      const sel = document.getElementById('routine-select');
      requestRoutineSwitch(nextId, sel);
    }
  });

  document.getElementById('btn-finish-confirm-yes')?.addEventListener('click', () => {
    closeDialog(document.getElementById('modal-finish-confirm'));
    saveCurrentSession(true, true);
  });
  document.getElementById('btn-finish-confirm-draft')?.addEventListener('click', () => {
    closeDialog(document.getElementById('modal-finish-confirm'));
    if (pendingFinishHadDraft) saveCurrentSession(false, false);
  });

  document.getElementById('btn-routine-guide').addEventListener('click', openRoutineGuideModal);
  document.getElementById('btn-apply-routine').addEventListener('click', () => {
    applyActiveRoutineObjectives(document.getElementById('routine-load-exercises').checked);
  });

  function setRestDrawerOpen(isOpen) {
    const drawer = document.getElementById('rest-drawer');
    const card = document.getElementById('rest-card');
    const expandBtn = document.getElementById('btn-timer-expand');
    if (!drawer || !expandBtn) return;
    const open = Boolean(isOpen);
    drawer.hidden = !open;
    if (card) card.classList.toggle('is-expanded', open);
    expandBtn.setAttribute('aria-expanded', String(open));
  }

  document.getElementById('btn-timer-toggle').addEventListener('click', () => {
    if (restTimer.running) pauseRestTimer();
    else startRestTimer();
  });
  document.getElementById('btn-timer-expand')?.addEventListener('click', () => {
    const drawer = document.getElementById('rest-drawer');
    setRestDrawerOpen(Boolean(drawer && drawer.hidden));
  });
  document.getElementById('btn-timer-minus15').addEventListener('click', () => adjustTimerSeconds(-15));
  document.getElementById('btn-timer-plus15').addEventListener('click', () => adjustTimerSeconds(15));
  document.getElementById('btn-timer-reset').addEventListener('click', () => setTimerPreset(restTimer.preset));
  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      setTimerPreset(Number(btn.dataset.preset));
      setRestDrawerOpen(false);
    });
  });
  document.getElementById('auto-rest').addEventListener('change', (e) => {
    state.settings.autoRestTimer = e.target.checked;
    saveState();
  });

  document.getElementById('btn-train-date')?.addEventListener('click', () => {
    openDatePickerModal(
      state.draft.date || toLocalISODate(),
      (iso) => {
        const d = parseISODate(iso);
        state.draft.date = iso;
        setCalYear(d.getFullYear());
        setCalMonth(d.getMonth());
        setSelectedCalendarDate(iso);
        saveState();
        renderTrainView();
        renderCardioPanel();
        hooks.renderCalendarView();
      },
      'Fecha de entrenamiento'
    );
  });

  const resetTrainDateToToday = () => {
    const todayISO = toLocalISODate();
    if (state.draft.date === todayISO) return;
    state.draft.date = todayISO;
    saveState();
    renderTrainView();
    renderCardioPanel();
    hooks.renderHomeView();
    showToast('Volviste a hoy');
  };

  document.getElementById('btn-train-today')?.addEventListener('click', resetTrainDateToToday);
  document.getElementById('btn-train-back-today')?.addEventListener('click', resetTrainDateToToday);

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
      if (grp) {
        grp.name = name;
        grp.muscle = muscle;
        renameGroupEverywhere(id, name);
      }
      showToast('Grupo actualizado');
    } else {
      const ng = { id: uid('grp'), name, muscle };
      state.groups.push(ng);
      state.draft.activeGroupId = ng.id;
      showToast(`Grupo "${name}" creado`);
    }
    saveState();
    closeDialog(document.getElementById('modal-group'));
    hooks.refreshAll();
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
        hooks.refreshAll();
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
    hooks.refreshAll();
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
      setLastExerciseMismatchKey('');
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
      hooks.refreshAll();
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
      setLastExerciseMismatchKey(mismatchKey);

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
      const card = row.closest('[data-exercise-card]');
      const noteBtn = card?.querySelector('[data-action="toggle-notes"]');
      if (noteBtn) {
        const hasAny = sets.some((st) => Boolean(st.note && String(st.note).trim()));
        noteBtn.classList.toggle('has-note', hasAny);
      }
    }

    saveState();
    updateTrainSummaryBars();
    syncExerciseCardProgressUI(exId);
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
    syncExerciseCardProgressUI(exId);
    if (target.checked && state.settings.autoRestTimer) startRestTimer(state.settings.restPreset || 90);
  });

  document.getElementById('btn-collapse-done-exercises')?.addEventListener('click', (e) => {
    const btn = e.currentTarget;
    const mode = btn?.dataset?.collapseMode || 'done';
    const exercises = getActiveGroupExercises();
    if (mode === 'expand') {
      exercises.forEach((ex) => {
        if (collapsedExercises.has(ex.id)) setExerciseCollapsedDOM(ex.id, false);
      });
    } else {
      exercises.forEach((ex) => {
        const sets = ensureDraftSets(ex);
        const { doneCount } = computeExerciseDraftStats(ex.id);
        if (sets.length > 0 && doneCount >= sets.length) {
          setExerciseCollapsedDOM(ex.id, true);
        }
      });
    }
    syncCollapseDoneButton();
  });

  exerciseListEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) {
      const headerEl = e.target.closest('[data-ex-header]');
      if (headerEl && !e.target.closest('button, a, input, label')) {
        const exId = headerEl.dataset.exHeader;
        if (exId) {
          setExerciseCollapsedDOM(exId, !collapsedExercises.has(exId));
          syncCollapseDoneButton();
        }
      }
      return;
    }
    const action = btn.dataset.action;

    if (action === 'toggle-collapse') {
      const exId = btn.dataset.exId;
      if (exId) {
        setExerciseCollapsedDOM(exId, !collapsedExercises.has(exId));
        syncCollapseDoneButton();
      }
      return;
    }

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

    if (action === 'toggle-notes') {
      const card = btn.closest('[data-exercise-card]');
      const nowOpen = !expandedNotesByEx.has(exId);
      if (nowOpen) expandedNotesByEx.add(exId);
      else expandedNotesByEx.delete(exId);
      btn.classList.toggle('is-open', nowOpen);
      btn.setAttribute('aria-pressed', nowOpen ? 'true' : 'false');
      if (card) {
        card.querySelectorAll('.set-note-row').forEach((noteRow) => {
          const inp = noteRow.querySelector('.set-note-input');
          const hasText = Boolean(inp && inp.value.trim());
          noteRow.hidden = !nowOpen && !hasText;
        });
      }
      return;
    }

    if (action === 'view-technique') openTechniqueModal(exId);
    else if (action === 'edit-exercise') openExerciseEditModal(ex);
    else if (action === 'delete-exercise') {
      askConfirm('Eliminar ejercicio', `¿Eliminar "${ex.name}"? El historial previo se conserva.`, () => {
        state.exercises = state.exercises.filter((x) => x.id !== exId);
        delete state.draft.setsByExercise[exId];
        saveState();
        hooks.refreshAll();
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

  // --- Guía de rutina editable con borrador temporal (solo guarda al pulsar Aplicar) ---
  const rgDlg = document.getElementById('modal-routine-guide');
  if (rgDlg) {
    rgDlg.addEventListener('close', () => {
      routineGuideDraft = null;
      routineGuideDirty = false;
      rgEditingDayIdx = null;
      rgActiveSessionIdx = 0;
      rgAddingExDayIdx = null;
      rgExSearchQuery = '';
    });
  }
  const rgBody = document.getElementById('routine-guide-body');
  if (rgBody) {
    rgBody.addEventListener('click', (e) => {
      const rId = normalizeRoutineId(state.settings.activeRoutine);
      if (!routineGuideDraft || routineGuideDraft.routineId !== rId) {
        routineGuideDraft = cloneRoutineToDraft(rId);
      }
      if (e.target.closest('#btn-restore-routine')) {
        const base = ROUTINES[rId] || ROUTINES.ppl_ul;
        const week = base.week.map((w) => ({ ...w }));
        const days = base.days.map((d) => ({
          title: d.title,
          weekIndices: Array.isArray(d.weekIndices) ? [...d.weekIndices] : [],
          items: d.items.map((it) => ({ ...it }))
        }));
        days.forEach((d) => {
          d.weekIndices.forEach((wIdx) => {
            if (week[wIdx] && !week[wIdx].isRest) week[wIdx].sessionTitle = d.title;
          });
        });
        routineGuideDraft.week = week;
        routineGuideDraft.days = days;
        routineGuideDraft.isEdited = false;
        routineGuideDraft.restoredOriginal = true;
        routineGuideDirty = true;
        rgEditingDayIdx = null;
        rgActiveSessionIdx = 0;
        rgAddingExDayIdx = null;
        rgExSearchQuery = '';
        const loadChk = document.getElementById('routine-load-exercises');
        if (loadChk) loadChk.checked = true;
        renderRoutineGuideBody();
        showToast('Vista previa restaurada (pulsa Aplicar para guardar)');
        return;
      }
      const sessionTabBtn = e.target.closest('[data-rg-session-tab]');
      if (sessionTabBtn) {
        const nextIdx = Number(sessionTabBtn.dataset.rgSessionTab);
        if (Number.isInteger(nextIdx) && nextIdx >= 0) {
          rgActiveSessionIdx = nextIdx;
          rgAddingExDayIdx = null;
          rgExSearchQuery = '';
          renderRoutineGuideBody();
        }
        return;
      }
      const dayBtn = e.target.closest('[data-rg-day-idx]');
      if (dayBtn) {
        const idx = Number(dayBtn.dataset.rgDayIdx);
        rgEditingDayIdx = rgEditingDayIdx === idx ? null : idx;
        renderRoutineGuideBody();
        return;
      }
      if (e.target.closest('[data-rg-close-day]')) {
        rgEditingDayIdx = null;
        renderRoutineGuideBody();
        return;
      }
      const assignBtn = e.target.closest('[data-rg-assign-label]');
      if (assignBtn && rgEditingDayIdx !== null) {
        const isRest = assignBtn.dataset.rgAssignRest === '1';
        const label = assignBtn.dataset.rgAssignLabel;
        routineGuideDraft.week[rgEditingDayIdx] = {
          ...routineGuideDraft.week[rgEditingDayIdx],
          label: isRest ? 'Libre' : label,
          sessionTitle: isRest ? '' : label,
          isRest
        };
        routineGuideDraft.days.forEach((d) => {
          const tNorm = normalizeText(d.title);
          d.weekIndices = [];
          routineGuideDraft.week.forEach((w, wIdx) => {
            if (!w.isRest && normalizeText(w.sessionTitle || w.label) === tNorm) d.weekIndices.push(wIdx);
          });
        });
        if (!isRest) {
          const matchedIdx = routineGuideDraft.days.findIndex((d) => normalizeText(d.title) === normalizeText(label));
          if (matchedIdx >= 0) rgActiveSessionIdx = matchedIdx;
        }
        routineGuideDraft.isEdited = true;
        routineGuideDraft.restoredOriginal = false;
        routineGuideDirty = true;
        const loadChk = document.getElementById('routine-load-exercises');
        if (loadChk) loadChk.checked = true;
        rgEditingDayIdx = null;
        renderRoutineGuideBody();
        return;
      }
      const rmBtn = e.target.closest('[data-rg-remove-ex]');
      if (rmBtn) {
        const [dIdx, iIdx] = rmBtn.dataset.rgRemoveEx.split(':').map(Number);
        if (routineGuideDraft.days[dIdx]?.items?.[iIdx]) {
          routineGuideDraft.days[dIdx].items.splice(iIdx, 1);
          rgActiveSessionIdx = dIdx;
          routineGuideDraft.isEdited = true;
          routineGuideDraft.restoredOriginal = false;
          routineGuideDirty = true;
          const loadChk = document.getElementById('routine-load-exercises');
          if (loadChk) loadChk.checked = true;
          renderRoutineGuideBody();
          showToast('Ejercicio quitado (borrador)');
        }
        return;
      }
      const addToggle = e.target.closest('[data-rg-add-ex]');
      if (addToggle) {
        const dIdx = Number(addToggle.dataset.rgAddEx);
        rgAddingExDayIdx = rgAddingExDayIdx === dIdx ? null : dIdx;
        rgExSearchQuery = '';
        renderRoutineGuideBody();
        return;
      }
      const pickBtn = e.target.closest('[data-rg-pick-ex]');
      if (pickBtn) {
        const dIdx = Number(pickBtn.dataset.rgPickEx);
        const cat = CATALOG_BY_ID.get(pickBtn.dataset.rgPickId);
        if (!cat) return;
        const base = ROUTINES[rId] || ROUTINES.ppl_ul;
        if (routineGuideDraft.days[dIdx]) {
          routineGuideDraft.days[dIdx].items.push({
            name: cat.name,
            muscle: cat.muscleKey,
            sets: base.sets || 3,
            reps: base.reps === '6-10 / 8-15' ? '8-12' : (base.reps || '8-12'),
            type: ''
          });
          rgActiveSessionIdx = dIdx;
          routineGuideDraft.isEdited = true;
          routineGuideDraft.restoredOriginal = false;
          routineGuideDirty = true;
          const loadChk = document.getElementById('routine-load-exercises');
          if (loadChk) loadChk.checked = true;
          rgAddingExDayIdx = null;
          rgExSearchQuery = '';
          renderRoutineGuideBody();
          showToast('Ejercicio añadido (borrador)');
        }
      }
    });
    rgBody.addEventListener('input', (e) => {
      if (e.target.id !== 'rg-ex-search-input') return;
      rgExSearchQuery = e.target.value;
      const listEl = rgBody.querySelector('.rg-ex-picker-list');
      if (!listEl || rgAddingExDayIdx === null) return;
      const qNorm = normalizeText(rgExSearchQuery);
      const matches = CATALOG_LIST.filter((c) => !qNorm || normalizeText(c.name).includes(qNorm) || normalizeText(MUSCLE_LABELS[c.muscleKey] || '').includes(qNorm)).slice(0, 12);
      listEl.innerHTML = matches.length ? matches.map((c) => `
        <button type="button" class="rg-ex-pick-btn" data-rg-pick-ex="${rgAddingExDayIdx}" data-rg-pick-id="${escapeHtml(c.id)}">
          <strong>${escapeHtml(c.name)}</strong>
          <span>${escapeHtml(MUSCLE_LABELS[c.muscleKey] || '')}</span>
        </button>
      `).join('') : '<span class="muted-text" style="font-size:0.74rem;padding:4px;">Sin coincidencias.</span>';
    });
  }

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


}
