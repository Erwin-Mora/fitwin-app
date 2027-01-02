/* FITWIN v4.0.0 - js/main.js (Capa 6: arranque, splash, navegación Punto minimal y conexión de módulos) */
import { DAILY_QUOTES, LAST_QUOTE_IDX_KEY, TIMER_SOUNDS } from './constants.js';
import {
  saveCustomTimerAudio, getCustomTimerAudio, deleteCustomTimerAudio
} from './storage-db.js';
import {
  utilsHooks, showToast, setupDialogs, setupNumericGuards,
  syncAllCustomSelects, openCustomSelectSheet, bindCustomSelectEvents,
  unitLabel, formatWeight, getAvatarMarkup, getProfileCustomPhoto, getProfileActiveAvatar,
  escapeHtml, fmtNum, closeDialog
} from './utils.js';
import {
  state, restTimer, activeTab, activeNutritionTab, activeProgressTab, activeCalendarSubTab,
  activeTrainMode, activeCustomSelectId, activeTechniqueExerciseId, sessionQuoteIndex, splashTimeoutId, splashDismissed,
  setActiveTab, setActiveNutritionTab, setActiveProgressTab, setActiveCalendarSubTab,
  setActiveTrainMode, setSessionQuoteIndex, setSplashTimeoutId, setSplashDismissed,
  setActiveCustomSelectId, saveState, applyTheme, renderHeaderAvatar, syncUnitButtonsUI,
  saveNavState, loadNavState, hooks
} from './state.js';
import { renderHomeView, syncDatesToToday, syncDraftDateToTodayIfClean, refreshTimeSensitiveUI, bindHomeEvents } from './home.js';
import {
  renderTrainView, setTrainMode, renderCardioPanel, updateTimerUI, setTimerPreset,
  pauseRestTimer, startRestTimer, stopTimerInterval, syncRestTimerFromClock, playTimerSound,
  sendTimerNotification, updateTrainSummaryBars, startGlobalThumbAnimator, stopTechAnimInterval,
  openRoutineGuideModal, openEditCardioModal, openTechniqueModal, bindWorkoutEvents,
  renderCardioStopwatch, toggleCardioStopwatch, resetCardioStopwatch, syncCardioStopwatchFromClock
} from './workout.js';
import {
  loadFoodDatabase, renderNutritionView, setNutritionSubTab, openMealModal, openFoodLoggerModal,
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
    renderProfileSummaryCard();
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

const HEADER_USER_ICON_SVG = '<svg class="avatar-fallback-icon" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.75"/><path d="M5.5 19.5c1.5-3.5 4-5.25 6.5-5.25s5 1.75 6.5 5.25"/></svg>';
let headerAvatarObserver = null;

function extractProfileInitials(rawName) {
  const clean = String(rawName || '').trim();
  if (!clean) return '';
  const tokens = clean
    .split(/\s+/)
    .map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
    .filter(Boolean);
  if (!tokens.length) return '';
  return tokens
    .slice(0, 2)
    .map((w) => Array.from(w)[0] || '')
    .join('')
    .toUpperCase();
}

function getHeaderAvatarHtml(profileObj = state.profile) {
  const photo = getProfileCustomPhoto(profileObj);
  const activeAv = getProfileActiveAvatar(profileObj);
  if (activeAv === 'custom' && photo) {
    return `<img src="${escapeHtml(photo)}" alt="Foto de perfil">`;
  }
  const initials = extractProfileInitials(profileObj?.name);
  if (initials) {
    return `<span class="avatar-initials">${escapeHtml(initials)}</span>`;
  }
  return HEADER_USER_ICON_SVG;
}

function syncHeaderAvatar() {
  const btn = document.getElementById('btn-profile');
  if (!btn) return;
  const desired = getHeaderAvatarHtml(state.profile);
  if (headerAvatarObserver) headerAvatarObserver.disconnect();
  if (btn.innerHTML !== desired) {
    btn.innerHTML = desired;
  }
  if (!headerAvatarObserver && typeof MutationObserver !== 'undefined') {
    headerAvatarObserver = new MutationObserver(() => syncHeaderAvatar());
  }
  if (headerAvatarObserver) {
    headerAvatarObserver.observe(btn, { childList: true });
  }
}

function refreshAll() {
  renderHeaderAvatar();
  syncHeaderAvatar();
  syncUnitButtonsUI();
  if (activeTab === 'inicio') renderHomeView();
  if (activeTab === 'entrenar') renderTrainView();
  if (activeTab === 'progreso') renderProgressView();
  if (activeTab === 'nutricion') renderNutritionView();
  if (activeTab === 'calendario') renderCalendarView();
}

function syncWorkoutViews() {
  renderHomeView();
  updateTrainSummaryBars();
  if (activeTab === 'entrenar') renderTrainView();
  if (activeTab === 'progreso') renderProgressView();
  if (activeTab === 'nutricion') renderNutritionView();
  if (activeTab === 'calendario') renderCalendarView();
  updateTimerUI();
  renderCardioStopwatch();
}

function renderProfileSummaryCard() {
  const avatarEl = document.getElementById('profile-summary-avatar');
  const nameEl = document.getElementById('profile-summary-name');
  const metaEl = document.getElementById('profile-summary-meta');
  if (avatarEl) avatarEl.innerHTML = getAvatarMarkup();
  if (nameEl) nameEl.textContent = (state.profile?.name || '').trim() || 'Atleta FITWIN';
  if (metaEl) {
    const w = Number(state.profile?.weightKg);
    const hCm = Number(state.profile?.heightCm);
    if (w > 0 && hCm > 0) {
      const hM = hCm / 100;
      const imc = w / (hM * hM);
      let cat = 'Obesidad';
      if (imc < 18.5) cat = 'Bajo peso';
      else if (imc < 25) cat = 'Normal';
      else if (imc < 30) cat = 'Sobrepeso';
      metaEl.textContent = `IMC ${fmtNum(imc, 1)} · ${cat}`;
    } else {
      metaEl.textContent = 'Completa altura y peso para ver tu IMC';
    }
  }
}

function setProfileAccordion(openKey = null) {
  document.querySelectorAll('#profile-accordion .acc-item').forEach((item) => {
    const key = item.dataset.accKey;
    const isOpen = Boolean(openKey) && key === openKey;
    const trigger = item.querySelector('.acc-trigger');
    const panel = item.querySelector('.acc-panel');
    item.classList.toggle('is-open', isOpen);
    if (trigger) trigger.setAttribute('aria-expanded', String(isOpen));
    if (panel) panel.hidden = !isOpen;
  });
}

function updateTimerNotifyStatusUI() {
  const badge = document.getElementById('timer-notify-status');
  const notifyCheck = document.getElementById('pref-timer-notify');
  if (!badge) return;
  badge.classList.remove('is-active', 'is-denied');
  if (typeof Notification === 'undefined') {
    badge.textContent = 'No disponible';
    badge.classList.add('is-denied');
    if (notifyCheck) notifyCheck.checked = false;
    return;
  }
  const perm = Notification.permission;
  const enabled = Boolean(state.settings?.timerNotify);
  if (perm === 'denied') {
    badge.textContent = 'Bloqueado en navegador';
    badge.classList.add('is-denied');
    if (notifyCheck) notifyCheck.checked = false;
  } else if (enabled && perm === 'granted') {
    badge.textContent = 'Activo';
    badge.classList.add('is-active');
    if (notifyCheck) notifyCheck.checked = true;
  } else {
    badge.textContent = 'Pendiente';
    if (notifyCheck) notifyCheck.checked = enabled && perm === 'default';
  }
}

function syncTimerPrefsUI() {
  const sel = document.getElementById('pref-timer-sound');
  const notifyCheck = document.getElementById('pref-timer-notify');
  const customRow = document.getElementById('timer-custom-sound-row');
  const customName = document.getElementById('timer-custom-sound-name');
  if (notifyCheck) notifyCheck.checked = Boolean(state.settings?.timerNotify);
  updateTimerNotifyStatusUI();
  const hasCustom = Boolean(state.settings?.timerCustomSoundName);
  if (customRow) customRow.hidden = !hasCustom;
  if (customName && hasCustom) customName.textContent = state.settings.timerCustomSoundName;
  if (sel) {
    const opts = TIMER_SOUNDS.map((s) => `<option value="${s.id}">${s.label}</option>`);
    if (hasCustom) {
      const label = `Propio: ${state.settings.timerCustomSoundName}`;
      opts.push(`<option value="custom">${label.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</option>`);
    }
    sel.innerHTML = opts.join('');
    const want = state.settings?.timerSound || 'classic';
    sel.value = (want === 'custom' && hasCustom) || TIMER_SOUNDS.some((s) => s.id === want) ? want : 'classic';
    syncAllCustomSelects();
  }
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


function updateBottomNavIndicator(immediate = false) {
  const nav = document.querySelector('.bottom-nav');
  const indicator = document.getElementById('bottom-nav-indicator');
  const activeBtn = nav?.querySelector('.nav-item.is-active');
  if (!nav || !indicator || !activeBtn) return;

  const x = activeBtn.offsetLeft;
  const w = activeBtn.offsetWidth;
  if (!w) return;

  const wasReady = indicator.classList.contains('is-ready');
  const skipAnim = immediate || !wasReady;

  if (skipAnim) indicator.classList.add('is-no-anim');
  indicator.style.width = `${w}px`;
  indicator.style.transform = `translate3d(${x}px, 0, 0)`;
  if (!wasReady) indicator.classList.add('is-ready');

  if (skipAnim) {
    void indicator.offsetWidth;
    indicator.classList.remove('is-no-anim');
  }
}

function switchTab(tabName, options = {}) {
  const { fromScrub = false } = options;
  setActiveTab(tabName);
  document.body.dataset.activeTab = tabName;
  document.querySelectorAll('.nav-item').forEach((btn) => {
    const isActive = btn.dataset.tab === tabName;
    btn.classList.toggle('is-active', isActive);
    btn.setAttribute('aria-selected', String(isActive));
  });
  if (!fromScrub) {
    updateBottomNavIndicator(false);
  }
  document.querySelectorAll('.tab-view').forEach((section) => {
    const isActive = section.id === `view-${tabName}`;
    const wasHidden = section.hidden;
    section.hidden = !isActive;
    section.classList.toggle('is-active', isActive);
    if (isActive && (wasHidden || !section.dataset.bootRendered)) {
      section.dataset.justEntered = '1';
      section.dataset.bootRendered = '1';
    }
  });
  saveNavState();
  refreshAll();
  updateTimerUI();
  renderCardioStopwatch();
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
hooks.syncWorkoutViews = syncWorkoutViews;
hooks.syncTimerPrefsUI = syncTimerPrefsUI;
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
hooks.openFoodLoggerModal = openFoodLoggerModal;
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

  document.getElementById('btn-profile')?.addEventListener('click', () => {
    openProfileModal();
    syncTimerPrefsUI();
    renderProfileSummaryCard();
    setProfileAccordion(null);
  });

  // Gesto táctil swipe-right para cerrar el panel flotante de Perfil y ajustes
  const profileDialog = document.getElementById('modal-profile');
  const profileContent = profileDialog?.querySelector('.modal-content');
  if (profileDialog && profileContent) {
    const swipe = {
      active: false,
      pointerId: null,
      startX: 0,
      startY: 0,
      lastX: 0,
      startTime: 0,
      dragging: false
    };

    const endProfileSwipe = (e) => {
      if (!swipe.active || e.pointerId !== swipe.pointerId) return;
      const wasDragging = swipe.dragging;
      const dx = Math.max(0, swipe.lastX - swipe.startX);
      const dt = Math.max(1, performance.now() - swipe.startTime);
      const velocity = dx / dt;
      swipe.active = false;
      swipe.pointerId = null;
      swipe.dragging = false;
      profileDialog.classList.remove('is-drawer-dragging');
      try {
        if (profileContent.hasPointerCapture?.(e.pointerId)) {
          profileContent.releasePointerCapture(e.pointerId);
        }
      } catch (_err) { /* ignorar */ }
      if (!wasDragging) return;
      const width = profileDialog.offsetWidth || 340;
      if (e.type === 'pointerup' && (dx > width * 0.28 || (dx > 48 && velocity > 0.45))) {
        closeDialog(profileDialog);
      } else {
        void profileDialog.offsetWidth;
        profileDialog.style.transform = '';
      }
    };

    profileContent.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (e.target.closest('input, textarea, select, [contenteditable]')) return;
      swipe.active = true;
      swipe.pointerId = e.pointerId;
      swipe.startX = e.clientX;
      swipe.startY = e.clientY;
      swipe.lastX = e.clientX;
      swipe.startTime = performance.now();
      swipe.dragging = false;
    });

    profileContent.addEventListener('pointermove', (e) => {
      if (!swipe.active || e.pointerId !== swipe.pointerId) return;
      const dx = e.clientX - swipe.startX;
      const dy = e.clientY - swipe.startY;
      if (!swipe.dragging) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
          swipe.active = false;
          return;
        }
        if (dx > 12 && dx > Math.abs(dy) * 1.2) {
          swipe.dragging = true;
          profileDialog.classList.add('is-drawer-dragging');
          try { profileContent.setPointerCapture(e.pointerId); } catch (_err) { /* ignorar */ }
        } else {
          return;
        }
      }
      const offsetX = Math.max(0, dx);
      swipe.lastX = e.clientX;
      profileDialog.style.transform = `translate3d(${offsetX}px, 0, 0)`;
    });

    profileContent.addEventListener('pointerup', endProfileSwipe);
    profileContent.addEventListener('pointercancel', endProfileSwipe);
  }

  // Acordeón exclusivo de Perfil y ajustes (v3.9.7)
  document.getElementById('profile-accordion')?.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-acc-toggle]');
    if (!trigger) return;
    const key = trigger.dataset.accToggle;
    const item = trigger.closest('.acc-item');
    const isAlreadyOpen = item && item.classList.contains('is-open');
    setProfileAccordion(isAlreadyOpen ? null : key);
  });

  document.getElementById('profile-avatar-picker')?.addEventListener('click', () => {
    setTimeout(renderProfileSummaryCard, 0);
  });
  document.getElementById('profile-avatar-file')?.addEventListener('change', () => {
    setTimeout(renderProfileSummaryCard, 250);
  });
  document.getElementById('btn-remove-custom-photo')?.addEventListener('click', () => {
    setTimeout(renderProfileSummaryCard, 0);
  });

  // Feedback visual inmediato al guardar perfil (sin tocar js/onboarding.js)
  document.getElementById('form-profile')?.addEventListener('submit', () => {
    setTimeout(() => {
      renderProfileSummaryCard();
      const btn = document.getElementById('btn-save-profile');
      if (!btn) return;
      btn.classList.add('is-saved');
      btn.textContent = 'Guardado';
      clearTimeout(btn._savedTimer);
      btn._savedTimer = setTimeout(() => {
        btn.classList.remove('is-saved');
        btn.textContent = 'Guardar perfil';
      }, 1600);
    }, 0);
  });

  // Mini-barra flotante del temporizador fuera de Entreno
  document.getElementById('btn-float-timer-open')?.addEventListener('click', () => {
    setTrainMode('fuerza');
    switchTab('entrenar');
  });
  document.getElementById('btn-float-timer-toggle')?.addEventListener('click', () => {
    if (restTimer.running) pauseRestTimer();
    else startRestTimer();
  });
  document.getElementById('btn-float-timer-stop')?.addEventListener('click', () => {
    stopTimerInterval();
    restTimer.running = false;
    restTimer.endAt = null;
    restTimer.remaining = restTimer.preset;
    restTimer.total = restTimer.preset;
    updateTimerUI();
  });

  // Mini-barra flotante global del cronómetro de cardio (v3.9.18)
  document.getElementById('btn-float-cardio-open')?.addEventListener('click', () => {
    setTrainMode('cardio');
    switchTab('entrenar');
  });
  document.getElementById('btn-float-cardio-toggle')?.addEventListener('click', () => {
    toggleCardioStopwatch();
  });
  document.getElementById('btn-float-cardio-stop')?.addEventListener('click', () => {
    resetCardioStopwatch();
  });

  // Preferencias de sonido y notificación del temporizador en Perfil y Ajustes
  document.getElementById('pref-timer-sound')?.addEventListener('change', (e) => {
    state.settings.timerSound = e.target.value || 'classic';
    saveState();
  });
  document.getElementById('btn-test-timer-sound')?.addEventListener('click', () => {
    playTimerSound(document.getElementById('pref-timer-sound')?.value || state.settings.timerSound);
  });
  document.getElementById('btn-test-custom-sound')?.addEventListener('click', () => {
    playTimerSound('custom');
  });
  document.getElementById('pref-timer-notify')?.addEventListener('change', async (e) => {
    const enabled = Boolean(e.target.checked);
    if (!enabled) {
      state.settings.timerNotify = false;
      saveState();
      updateTimerNotifyStatusUI();
      return;
    }
    if (typeof Notification === 'undefined') {
      e.target.checked = false;
      state.settings.timerNotify = false;
      saveState();
      updateTimerNotifyStatusUI();
      showToast('Tu navegador no soporta notificaciones', true);
      return;
    }
    let perm = Notification.permission;
    if (perm === 'default') {
      try {
        perm = await Notification.requestPermission();
      } catch (_err) {
        perm = 'denied';
      }
    }
    if (perm === 'granted') {
      state.settings.timerNotify = true;
      saveState();
      updateTimerNotifyStatusUI();
      sendTimerNotification('FITWIN', 'Notificaciones de descanso activadas');
      showToast('Notificaciones de descanso activadas');
    } else {
      e.target.checked = false;
      state.settings.timerNotify = false;
      saveState();
      updateTimerNotifyStatusUI();
      showToast(perm === 'denied' ? 'Permiso bloqueado en el navegador' : 'Permiso de notificaciones pendiente', true);
    }
  });
  document.getElementById('timer-sound-file')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      showToast('El audio supera 1 MB. Elige un archivo más ligero.', true);
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const rec = await saveCustomTimerAudio({
          name: file.name,
          mimeType: file.type || 'audio/mpeg',
          dataUrl: String(reader.result || '')
        });
        state.settings.timerCustomSoundName = rec.name;
        state.settings.timerSound = 'custom';
        saveState();
        syncTimerPrefsUI();
        showToast('Sonido propio guardado');
      } catch (_err) {
        showToast('No se pudo guardar el audio en el dispositivo', true);
      }
      e.target.value = '';
    };
    reader.onerror = () => {
      showToast('No se pudo leer el archivo de audio', true);
      e.target.value = '';
    };
    reader.readAsDataURL(file);
  });
  document.getElementById('btn-remove-custom-sound')?.addEventListener('click', async () => {
    try {
      await deleteCustomTimerAudio();
    } catch (_err) { /* ignorar */ }
    state.settings.timerCustomSoundName = '';
    if (state.settings.timerSound === 'custom') state.settings.timerSound = 'classic';
    saveState();
    syncTimerPrefsUI();
    showToast('Sonido propio eliminado');
  });

  let suppressNextNavClick = false;
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (suppressNextNavClick) return;
      switchTab(btn.dataset.tab);
    });
  });

  const syncNavIndicator = () => updateBottomNavIndicator(true);
  window.addEventListener('resize', syncNavIndicator, { passive: true });
  window.addEventListener('orientationchange', () => {
    requestAnimationFrame(syncNavIndicator);
  }, { passive: true });
  const bottomNav = document.querySelector('.bottom-nav');
  if (bottomNav) {
    const navButtons = Array.from(bottomNav.querySelectorAll('.nav-item'));
    const indicator = document.getElementById('bottom-nav-indicator');
    const scrub = { active: false, pointerId: null, startX: 0, scrubbing: false };

    const getNavBtnAtX = (clientX) => {
      if (!navButtons.length) return null;
      for (const btn of navButtons) {
        const rect = btn.getBoundingClientRect();
        if (clientX >= rect.left && clientX <= rect.right) return btn;
      }
      return clientX < navButtons[0].getBoundingClientRect().left
        ? navButtons[0]
        : navButtons[navButtons.length - 1];
    };

    const endScrub = (e) => {
      if (!scrub.active || e.pointerId !== scrub.pointerId) return;
      const wasScrubbing = scrub.scrubbing;
      scrub.active = false;
      scrub.pointerId = null;
      scrub.scrubbing = false;
      bottomNav.classList.remove('is-scrubbing');
      document.body.classList.remove('is-nav-scrubbing');
      try {
        if (bottomNav.hasPointerCapture?.(e.pointerId)) {
          bottomNav.releasePointerCapture(e.pointerId);
        }
      } catch (_err) { /* ignorar */ }
      if (wasScrubbing) {
        suppressNextNavClick = true;
        setTimeout(() => { suppressNextNavClick = false; }, 60);
        updateBottomNavIndicator(false);
      }
    };

    bottomNav.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      scrub.active = true;
      scrub.pointerId = e.pointerId;
      scrub.startX = e.clientX;
      scrub.scrubbing = false;
    });

    bottomNav.addEventListener('pointermove', (e) => {
      if (!scrub.active || e.pointerId !== scrub.pointerId) return;
      if (!scrub.scrubbing) {
        if (Math.abs(e.clientX - scrub.startX) < 8) return;
        scrub.scrubbing = true;
        bottomNav.classList.add('is-scrubbing');
        document.body.classList.add('is-nav-scrubbing');
        try { bottomNav.setPointerCapture(e.pointerId); } catch (_err) { /* ignorar */ }
      }

      const targetBtn = getNavBtnAtX(e.clientX);
      if (!targetBtn) return;

      if (indicator && navButtons.length) {
        const navRect = bottomNav.getBoundingClientRect();
        const minX = navButtons[0].offsetLeft;
        const maxX = navButtons[navButtons.length - 1].offsetLeft;
        const btnW = targetBtn.offsetWidth;
        const rawX = e.clientX - navRect.left - btnW / 2;
        const clampedX = Math.max(minX, Math.min(maxX, rawX));
        indicator.style.width = `${btnW}px`;
        indicator.style.transform = `translate3d(${clampedX}px, 0, 0)`;
        if (!indicator.classList.contains('is-ready')) indicator.classList.add('is-ready');
      }

      const nextTab = targetBtn.dataset.tab;
      if (nextTab && nextTab !== activeTab) {
        switchTab(nextTab, { fromScrub: true });
        try {
          if (typeof navigator.vibrate === 'function') navigator.vibrate(8);
        } catch (_err) { /* ignorar */ }
      }
    });

    bottomNav.addEventListener('pointerup', endScrub);
    bottomNav.addEventListener('pointercancel', endScrub);

    if (typeof ResizeObserver !== 'undefined') {
      const navResizeObs = new ResizeObserver(() => updateBottomNavIndicator(true));
      navResizeObs.observe(bottomNav);
    }
  }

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
    let refreshing = false;
    const hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || refreshing) return;
      refreshing = true;
      window.location.reload();
    });
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
        .then((reg) => reg.update().catch(() => { /* ignorar */ }))
        .catch(() => { /* ignorar */ });
    });
  }
}

function init() {
  try {
    syncDatesToToday({ force: true });
    applyTheme(state.theme);
    renderHeaderAvatar();
    syncHeaderAvatar();
    syncUnitButtonsUI();
    setupDialogs();
    setupNumericGuards();
    bindGlobalEvents();
    updateTimerUI();
    renderCardioStopwatch();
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
    requestAnimationFrame(() => updateBottomNavIndicator(true));
    syncAllCustomSelects();
    syncTimerPrefsUI();
    loadFoodDatabase();
    loadProgressPhotos();
    registerServiceWorker();
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        refreshTimeSensitiveUI();
        syncRestTimerFromClock();
        syncCardioStopwatchFromClock();
      }
    });
    window.addEventListener('focus', () => {
      refreshTimeSensitiveUI();
      syncRestTimerFromClock();
      syncCardioStopwatchFromClock();
    });
    if (!state.profile.onboardingDone) {
      showOnboarding();
    }
  } catch (err) {
    console.error('FITWIN init error:', err);
    showToast('Error al iniciar la vista (tus datos están seguros)', true);
  }
}

init();