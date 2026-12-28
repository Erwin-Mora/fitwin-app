/* FITWIN v3.9.0 - js/main.js (Capa 6: arranque, splash, navegación y conexión de módulos) */
import { DAILY_QUOTES, LAST_QUOTE_IDX_KEY } from './constants.js';
import {
  utilsHooks, showToast, setupDialogs, setupNumericGuards,
  syncAllCustomSelects, openCustomSelectSheet, bindCustomSelectEvents,
  unitLabel, formatWeight
} from './utils.js';
import {
  state, activeTab, activeNutritionTab, activeProgressTab, activeCalendarSubTab,
  activeTrainMode, activeCustomSelectId, activeTechniqueExerciseId, sessionQuoteIndex, splashTimeoutId, splashDismissed,
  setActiveTab, setActiveNutritionTab, setActiveProgressTab, setActiveCalendarSubTab,
  setActiveTrainMode, setSessionQuoteIndex, setSplashTimeoutId, setSplashDismissed,
  setActiveCustomSelectId, saveState, applyTheme, renderHeaderAvatar, syncUnitButtonsUI,
  saveNavState, loadNavState, hooks
} from './state.js';
import { renderHomeView, syncDraftDateToTodayIfClean, refreshTimeSensitiveUI, bindHomeEvents } from './home.js';
import {
  renderTrainView, setTrainMode, renderCardioPanel, updateTimerUI, setTimerPreset,
  updateTrainSummaryBars, startGlobalThumbAnimator, stopTechAnimInterval,
  openRoutineGuideModal, openEditCardioModal, openTechniqueModal, bindWorkoutEvents
} from './workout.js';
import {
  loadFoodDatabase, renderNutritionView, setNutritionSubTab, openMealModal,
  renderCalculatorResults, bindNutritionEvents
} from './nutrition.js';
import {
  loadProgressPhotos, renderProgressView, renderMuscleRecoveryCard, setProgressSubTab, openEditSessionModal,
  openEditDayModal, populateCompareSelects, renderPhotoCompareContent, bindProgressEvents
} from './progress.js';
import { renderCalendarView, renderCalendarDayDetail, bindCalendarEvents } from './calendar.js';
import {
  showOnboarding, openProfileModal, renderOnboardingImc, renderProfileImcBadge,
  bindOnboardingAndProfileEvents
} from './onboarding.js';
import { renderWeeklyEnergyCard } from './charts.js';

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

function refreshMuscleViews() {
  renderHomeView();
  renderTrainView();
  renderMuscleRecoveryCard();
  const techDlg = document.getElementById('modal-technique');
  if (techDlg && techDlg.open && activeTechniqueExerciseId) {
    openTechniqueModal(activeTechniqueExerciseId);
  }
  const grpDlg = document.getElementById('modal-group');
  const grpMuscle = document.getElementById('group-muscle');
  const grpPrev = document.getElementById('group-svg-preview');
  if (grpDlg && grpDlg.open && grpMuscle && grpPrev) {
    grpMuscle.dispatchEvent(new Event('change'));
  }
}


function switchTab(tabName) {
  setActiveTab(tabName);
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
  setSplashDismissed(true);
  if (splashTimeoutId) {
    clearTimeout(splashTimeoutId);
    setSplashTimeoutId(null);
  }
  const overlay = document.getElementById('splash-overlay');
  if (!overlay) return;
  overlay.classList.add('is-hiding');
  setTimeout(() => {
    overlay.hidden = true;
  }, 360);
}

function initSplashOverlay(skipSplash = false) {
  setSessionQuoteIndex(pickRandomQuoteIndex());
  const splashQuote = document.getElementById('splash-quote');
  if (splashQuote) splashQuote.textContent = DAILY_QUOTES[sessionQuoteIndex];
  const overlay = document.getElementById('splash-overlay');
  if (!overlay) return;
  if (skipSplash) {
    setSplashDismissed(true);
    overlay.classList.add('is-hiding');
    overlay.hidden = true;
    return;
  }
  setSplashTimeoutId(setTimeout(dismissSplash, 1800));
}

function cycleHomeQuote() {
  const quoteEl = document.getElementById('home-quote');
  if (!quoteEl) return;
  quoteEl.classList.add('is-swapping');
  setTimeout(() => {
    setSessionQuoteIndex(pickRandomQuoteIndex(sessionQuoteIndex));
    quoteEl.textContent = DAILY_QUOTES[sessionQuoteIndex];
    quoteEl.classList.remove('is-swapping');
  }, 150);
}


// Conectar callbacks para mantener grafo acíclico estricto (cero dependencias circulares)
utilsHooks.getState = () => state;
utilsHooks.getActiveCustomSelectId = () => activeCustomSelectId;
utilsHooks.setActiveCustomSelectId = setActiveCustomSelectId;
utilsHooks.stopTechAnimInterval = stopTechAnimInterval;

hooks.refreshAll = refreshAll;
hooks.refreshMuscleViews = refreshMuscleViews;
hooks.switchTab = switchTab;
hooks.setTrainMode = setTrainMode;
hooks.setProgressSubTab = setProgressSubTab;
hooks.setNutritionSubTab = setNutritionSubTab;
hooks.setGlobalUnit = setGlobalUnit;
hooks.renderHomeView = renderHomeView;
hooks.renderTrainView = renderTrainView;
hooks.renderCardioPanel = renderCardioPanel;
hooks.renderProgressView = renderProgressView;
hooks.renderNutritionView = renderNutritionView;
hooks.renderCalendarView = renderCalendarView;
hooks.renderCalendarDayDetail = renderCalendarDayDetail;
hooks.renderWeeklyEnergyCard = renderWeeklyEnergyCard;
hooks.renderCalculatorResults = renderCalculatorResults;
hooks.renderOnboardingImc = renderOnboardingImc;
hooks.renderProfileImcBadge = renderProfileImcBadge;
hooks.populateCompareSelects = populateCompareSelects;
hooks.renderPhotoCompareContent = renderPhotoCompareContent;
hooks.openRoutineGuideModal = openRoutineGuideModal;
hooks.openEditSessionModal = openEditSessionModal;
hooks.openEditDayModal = openEditDayModal;
hooks.openEditCardioModal = openEditCardioModal;
hooks.openMealModal = openMealModal;
hooks.showOnboarding = showOnboarding;
hooks.stopTechAnimInterval = stopTechAnimInterval;
hooks.syncDraftDateToTodayIfClean = syncDraftDateToTodayIfClean;
hooks.updateTrainSummaryBars = updateTrainSummaryBars;
hooks.loadFoodDatabase = loadFoodDatabase;
hooks.loadProgressPhotos = loadProgressPhotos;
hooks.setTimerPreset = setTimerPreset;
hooks.updateTimerUI = updateTimerUI;

function bindGlobalEvents() {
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

  document.getElementById('home-quote')?.addEventListener('click', cycleHomeQuote);

  document.getElementById('btn-theme')?.addEventListener('click', () => {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    saveState();
  });

  document.getElementById('btn-profile')?.addEventListener('click', openProfileModal);

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  bindCustomSelectEvents();
  bindHomeEvents();
  bindOnboardingAndProfileEvents();
  bindWorkoutEvents();
  bindProgressEvents();
  bindNutritionEvents();
  bindCalendarEvents();
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => { /* ignorar */ });
    });
  }
}

function init() {
  try {
    syncDraftDateToTodayIfClean();
    applyTheme(state.theme);
    renderHeaderAvatar();
    syncUnitButtonsUI();
    setupDialogs();
    setupNumericGuards();
    bindGlobalEvents();
    updateTimerUI();
    startGlobalThumbAnimator();
    const savedNav = loadNavState();
    if (savedNav) {
      setActiveNutritionTab(savedNav.activeNutritionTab);
      setActiveProgressTab(savedNav.activeProgressTab);
      setActiveCalendarSubTab(savedNav.activeCalendarSubTab);
      setActiveTrainMode(savedNav.activeTrainMode);
      initSplashOverlay(true);
      switchTab(savedNav.activeTab);
      if (savedNav.activeTab === 'entrenar') setTrainMode(savedNav.activeTrainMode);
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