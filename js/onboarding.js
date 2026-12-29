/* FITWIN v3.9.12 - js/onboarding.js (Capa 5: onboarding paso a paso, Perfil y Ajustes) */
import {
  APP_VERSION, STORAGE_KEY, BACKUP_V1_KEY, BACKUP_V2_KEY, LB_PER_KG, ROUTINES,
  EXPERIENCE_LEVELS, ROUTINE_RECOMMENDATIONS, normalizeRoutineId
} from './constants.js';
import {
  parseDecimal, parseHeightCm, fmtNum, escapeHtml, clamp,
  calcImcInfo, calcNutritionPlan, getProfileCustomPhoto, getProfileActiveAvatar,
  getAvatarMarkup, compressAvatarFile, renderAvatarPicker,
  showToast, openDialog, closeDialog, askConfirm, askDoubleConfirm,
  syncCustomSelect, renderMacroChipsHtml, unitLabel, fromDisplayWeight, formatWeight
} from './utils.js';
import {
  state, restTimer, setState, obStep, setObStep, obTemp, setObTemp, setProgressPhotosCache,
  saveState, createDefaultState, applyTheme, renderHeaderAvatar, syncUnitButtonsUI,
  replaceTemplateWithRoutine, requestRoutineSwitch, getDefaultWeeklyGoal, getWeeklyWorkoutGoal,
  exportBackupJSON, importBackupJSON, getMealsForDate, hooks
} from './state.js';
import { clearProgressPhotos } from './storage-db.js';
// ==========================================================
// ONBOARDING PASO A PASO (solo primer ingreso)
// ==========================================================
const OB_TOTAL_STEPS = 5;
let obShowAllRoutines = false;
let obWeightUnit = 'kg';
let obWeightKgCanonical = null;

function formatCleanDecimal(val, dec = 1) {
  const num = Number(val);
  if (!Number.isFinite(num)) return '';
  const rounded = Number(num.toFixed(dec));
  return String(rounded);
}

function syncOnboardingWeightUnit() {
  const curUnit = state.settings.unit === 'lb' ? 'lb' : 'kg';
  const wEl = document.getElementById('ob-weight');
  if (curUnit !== obWeightUnit) {
    if (wEl) {
      const raw = parseDecimal(wEl.value);
      if (Number.isFinite(raw) && raw > 0) {
        if (obWeightKgCanonical === null) {
          obWeightKgCanonical = obWeightUnit === 'lb' ? raw / LB_PER_KG : raw;
        }
        const displayVal = curUnit === 'lb'
          ? obWeightKgCanonical * LB_PER_KG
          : obWeightKgCanonical;
        wEl.value = formatCleanDecimal(displayVal, 1);
      }
    }
    obWeightUnit = curUnit;
  }
}

function getOnboardingWeightKg() {
  syncOnboardingWeightUnit();
  const wEl = document.getElementById('ob-weight');
  if (!wEl) return null;
  const raw = parseDecimal(wEl.value);
  if (!Number.isFinite(raw) || raw <= 0) {
    obWeightKgCanonical = null;
    return null;
  }
  if (obWeightKgCanonical !== null) {
    const expected = obWeightUnit === 'lb'
      ? obWeightKgCanonical * LB_PER_KG
      : obWeightKgCanonical;
    if (Math.abs(raw - expected) <= 0.06) {
      return obWeightKgCanonical;
    }
  }
  obWeightKgCanonical = obWeightUnit === 'lb' ? raw / LB_PER_KG : raw;
  return obWeightKgCanonical;
}

function renderOnboardingRoutines() {
  const level = ['novato', 'intermedio', 'avanzado'].includes(obTemp.experienceLevel) ? obTemp.experienceLevel : 'intermedio';
  const levelLabel = EXPERIENCE_LEVELS.find((l) => l.id === level)?.label || 'Intermedio';
  document.querySelectorAll('[data-ob-level]').forEach((btn) => {
    const act = btn.dataset.obLevel === level;
    btn.classList.toggle('is-active', act);
    btn.setAttribute('aria-pressed', String(act));
  });
  const hintEl = document.getElementById('ob-routine-level-hint');
  if (hintEl) hintEl.textContent = `Recomendadas para nivel ${levelLabel}. Podrás cambiarla cuando quieras.`;

  const top3 = ROUTINE_RECOMMENDATIONS[level] || ROUTINE_RECOMMENDATIONS.intermedio;
  const topIds = new Set(top3.map((x) => x.id));
  const routineGrid = document.getElementById('ob-routine-grid');
  if (!routineGrid) return;

  const recHtml = top3.map((rec, idx) => {
    const r = ROUTINES[rec.id];
    if (!r) return '';
    const daysText = r.daysPerWeek > 0 ? `${r.daysPerWeek} días/sem · ${r.frequency}` : 'Flexible';
    return `
      <button type="button" class="ob-routine-card is-recommended ${obTemp.routine === r.id ? 'is-active' : ''}" data-ob-routine="${escapeHtml(r.id)}">
        <div class="ob-routine-card-top">
          <strong>${escapeHtml(r.name)}</strong>
          <span class="mini-pill is-done ob-top-pill">Top ${idx + 1}</span>
        </div>
        <span class="ob-routine-card-meta">${escapeHtml(daysText)}</span>
        <span class="ob-routine-card-desc">${escapeHtml(rec.reason)}</span>
      </button>
    `;
  }).join('');

  const othersHtml = obShowAllRoutines
    ? Object.values(ROUTINES)
        .filter((r) => !topIds.has(r.id))
        .map((r) => {
          const daysText = r.daysPerWeek > 0 ? `${r.daysPerWeek} días/sem · ${r.frequency}` : 'Flexible · sin plantilla fija';
          const shortDesc = r.id === 'personalizado'
            ? 'Arma tus propios grupos, ejercicios y descansos a tu ritmo.'
            : (r.setsDetail || r.summary || '');
          return `
            <button type="button" class="ob-routine-card ${obTemp.routine === r.id ? 'is-active' : ''}" data-ob-routine="${escapeHtml(r.id)}">
              <div class="ob-routine-card-top">
                <strong>${escapeHtml(r.name)}</strong>
              </div>
              <span class="ob-routine-card-meta">${escapeHtml(daysText)}</span>
              ${shortDesc ? `<span class="ob-routine-card-desc">${escapeHtml(shortDesc)}</span>` : ''}
            </button>
          `;
        }).join('')
    : '';

  routineGrid.innerHTML = recHtml + othersHtml;
  const toggleBtn = document.getElementById('btn-ob-toggle-all-routines');
  if (toggleBtn) toggleBtn.textContent = obShowAllRoutines ? 'Ver solo recomendadas' : 'Ver todas las rutinas';
}

export function showOnboarding() {
  setObStep(1);
  obShowAllRoutines = false;
  const savedPhoto = getProfileCustomPhoto(state.profile);
  const savedAv = getProfileActiveAvatar(state.profile);
  setObTemp({
    avatar: savedAv,
    customPhoto: savedPhoto,
    avatarType: savedAv === 'custom' && savedPhoto ? 'custom' : 'preset',
    avatarId: savedAv === 'custom' ? 'logo' : savedAv,
    avatarDataUrl: savedPhoto,
    goalType: state.profile.goalType || 'volumen',
    experienceLevel: ['novato', 'intermedio', 'avanzado'].includes(state.profile.experienceLevel) ? state.profile.experienceLevel : 'intermedio',
    routine: normalizeRoutineId(state.settings.activeRoutine)
  });

  document.getElementById('ob-name').value = state.profile.name || '';
  document.getElementById('ob-age').value = state.profile.age ? String(state.profile.age) : '';
  document.getElementById('ob-sex').value = state.profile.sex || 'h';
  syncCustomSelect('ob-sex');
  obWeightUnit = state.settings.unit === 'lb' ? 'lb' : 'kg';
  obWeightKgCanonical = state.profile.weightKg > 0 ? state.profile.weightKg : null;
  document.getElementById('ob-height').value = state.profile.heightCm ? String(state.profile.heightCm) : '';
  document.getElementById('ob-weight').value = state.profile.weightKg ? formatWeight(state.profile.weightKg, false) : '';

  renderAvatarPicker('ob-avatar-picker', obTemp.avatar, obTemp.customPhoto);
  renderOnboardingRoutines();

  document.querySelectorAll('[data-ob-goal]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.obGoal === obTemp.goalType);
  });

  syncUnitButtonsUI();
  renderOnboardingImc();
  updateOnboardingStepUI();
  document.getElementById('onboarding-overlay').hidden = false;
}

export function updateOnboardingStepUI() {
  document.querySelectorAll('.ob-step').forEach((s) => {
    s.hidden = Number(s.dataset.obStep) !== obStep;
  });
  const counterEl = document.getElementById('ob-step-counter');
  if (counterEl) counterEl.textContent = `Paso ${obStep} de ${OB_TOTAL_STEPS}`;
  document.getElementById('ob-progress-bar').style.width = `${(obStep / OB_TOTAL_STEPS) * 100}%`;
  document.getElementById('btn-ob-back').hidden = obStep === 1;
  document.getElementById('btn-ob-next').textContent = obStep === OB_TOTAL_STEPS ? 'Comenzar' : 'Continuar';
  const bodyEl = document.getElementById('ob-body');
  if (bodyEl) bodyEl.scrollTop = 0;
  if (obStep === 4) renderOnboardingRoutines();
  if (obStep === 5) renderOnboardingSummary();
}

export function renderOnboardingImc() {
  const out = document.getElementById('ob-imc-card');
  const hCm = parseHeightCm(document.getElementById('ob-height').value);
  const wKg = getOnboardingWeightKg();
  const info = calcImcInfo(wKg, hCm);
  if (!info) {
    out.innerHTML = '<p class="muted-text">Ingresa altura y peso para ver tu IMC al instante.</p>';
    if (obStep === 5) renderOnboardingSummary();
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
  if (obStep === 5) renderOnboardingSummary();
}

export function renderOnboardingSummary() {
  const hCm = parseHeightCm(document.getElementById('ob-height').value);
  const wKg = getOnboardingWeightKg();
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

  const cleanRoutineName = routine.name.replace(/\s*\([^)]*\)\s*$/, '').trim() || routine.name;
  const freqPillText = routine.daysPerWeek > 0 ? `${routine.daysPerWeek} días / sem` : 'Flexible';

  document.getElementById('ob-summary-card').innerHTML = `
    <div class="profile-avatar-row">
      <div class="profile-avatar-preview">${getAvatarMarkup(obTemp)}</div>
      <div>
        <strong style="font-size:1.1rem;">${escapeHtml(document.getElementById('ob-name').value.trim() || 'Atleta FITWIN')}</strong>
        <p class="muted-text">${escapeHtml(goalNames[obTemp.goalType] || 'Personalizado')}</p>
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
    <div class="ob-summary-routine">
      <div class="ob-sum-routine-head">
        <strong>${escapeHtml(cleanRoutineName)}</strong>
        <span class="mini-pill is-done ob-top-pill">${escapeHtml(freqPillText)}</span>
      </div>
      <div class="ob-sum-routine-meta">
        <div class="ob-sum-micro">
          <span>Series / Reps</span>
          <strong>${routine.sets} × ${escapeHtml(routine.reps)}</strong>
        </div>
        <div class="ob-sum-micro">
          <span>Intensidad</span>
          <strong>RIR ${escapeHtml(routine.rir)}</strong>
        </div>
        <div class="ob-sum-micro">
          <span>Descanso</span>
          <strong>${routine.rest} s</strong>
        </div>
      </div>
    </div>
  `;
}

export function finishOnboarding(skipped = false) {
  if (!skipped) {
    const name = document.getElementById('ob-name').value.trim();
    const age = parseDecimal(document.getElementById('ob-age').value);
    const sex = document.getElementById('ob-sex').value === 'm' ? 'm' : 'h';
    const hCm = parseHeightCm(document.getElementById('ob-height').value);
    const wKg = getOnboardingWeightKg();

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
      experienceLevel: ['novato', 'intermedio', 'avanzado'].includes(obTemp.experienceLevel) ? obTemp.experienceLevel : 'intermedio',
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
  hooks.switchTab('inicio');
  hooks.refreshMuscleViews();
}

// ==========================================================
// PANEL DE PERFIL Y AJUSTES
// ==========================================================
export function renderProfileImcBadge() {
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

export function openProfileModal() {
  renderAvatarPicker('profile-avatar-picker', getProfileActiveAvatar(state.profile), getProfileCustomPhoto(state.profile));
  document.getElementById('prof-name').value = state.profile.name || '';
  document.getElementById('prof-age').value = state.profile.age ? String(state.profile.age) : '';
  document.getElementById('prof-sex').value = state.profile.sex || 'h';
  document.getElementById('prof-height').value = state.profile.heightCm ? String(state.profile.heightCm) : '';
  document.getElementById('prof-weight').value = state.profile.weightKg ? formatWeight(state.profile.weightKg, false) : '';

  const prefExp = document.getElementById('pref-experience');
  if (prefExp) {
    prefExp.value = ['novato', 'intermedio', 'avanzado'].includes(state.profile.experienceLevel) ? state.profile.experienceLevel : 'intermedio';
    syncCustomSelect('pref-experience');
  }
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


export function bindOnboardingAndProfileEvents() {
  // --- Onboarding ---
  document.getElementById('btn-ob-skip').addEventListener('click', () => finishOnboarding(true));
  document.getElementById('btn-ob-back').addEventListener('click', () => {
    if (obStep > 1) { setObStep(obStep - 1); updateOnboardingStepUI(); }
  });
  document.getElementById('btn-ob-next').addEventListener('click', () => {
    if (obStep < OB_TOTAL_STEPS) { setObStep(obStep + 1); updateOnboardingStepUI(); }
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

  document.getElementById('ob-height').addEventListener('input', renderOnboardingImc);
  document.getElementById('ob-weight').addEventListener('input', (e) => {
    const raw = parseDecimal(e.target.value);
    obWeightKgCanonical = Number.isFinite(raw) && raw > 0
      ? (obWeightUnit === 'lb' ? raw / LB_PER_KG : raw)
      : null;
    renderOnboardingImc();
  });

  document.getElementById('ob-goal-grid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-ob-goal]');
    if (!btn) return;
    obTemp.goalType = btn.dataset.obGoal;
    document.querySelectorAll('[data-ob-goal]').forEach((b) => b.classList.toggle('is-active', b === btn));
  });

  document.getElementById('ob-level-grid')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-ob-level]');
    if (!btn) return;
    obTemp.experienceLevel = btn.dataset.obLevel;
    const topRecId = ROUTINE_RECOMMENDATIONS[obTemp.experienceLevel]?.[0]?.id;
    if (topRecId && ROUTINES[topRecId]) obTemp.routine = topRecId;
    renderOnboardingRoutines();
  });

  document.getElementById('btn-ob-toggle-all-routines')?.addEventListener('click', () => {
    obShowAllRoutines = !obShowAllRoutines;
    renderOnboardingRoutines();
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
    hooks.refreshAll();
    hooks.refreshMuscleViews();
    showToast('Perfil guardado');
  });

  document.getElementById('pref-experience')?.addEventListener('change', (e) => {
    const val = ['novato', 'intermedio', 'avanzado'].includes(e.target.value) ? e.target.value : 'intermedio';
    state.profile.experienceLevel = val;
    saveState();
    hooks.refreshAll();
    const lbl = EXPERIENCE_LEVELS.find((l) => l.id === val)?.label || val;
    showToast(`Nivel actualizado: ${lbl}`);
  });

  document.getElementById('pref-routine').addEventListener('change', (e) => {
    requestRoutineSwitch(e.target.value, e.target);
  });

  document.getElementById('pref-weekly-goal').addEventListener('change', (e) => {
    const val = e.target.value;
    state.settings.weeklyGoal = val ? clamp(parseInt(val, 10) || 3, 1, 7) : null;
    saveState();
    hooks.refreshAll();
    const g = getWeeklyWorkoutGoal();
    showToast(`Meta semanal: ${g} ${g === 1 ? 'día' : 'días'}`);
  });

  document.getElementById('pref-rest').addEventListener('change', (e) => {
    hooks.setTimerPreset(Number(e.target.value));
  });

  document.getElementById('pref-auto-rest').addEventListener('change', (e) => {
    state.settings.autoRestTimer = e.target.checked;
    saveState();
    hooks.updateTimerUI();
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
          setProgressPhotosCache([]);
          clearProgressPhotos().catch(() => { /* ignorar */ });
          setState(createDefaultState());
          hooks.syncDraftDateToTodayIfClean();
          applyTheme(state.theme);
          saveState();
          closeDialog(document.getElementById('modal-profile'));
          hooks.refreshAll();
          showOnboarding();
          showToast('Datos restablecidos');
        });
      },
      'Continuar'
    );
  });


}
