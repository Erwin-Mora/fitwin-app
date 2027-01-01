/* FITWIN v3.9.0 - js/utils.js (Capa 2: utilidades puras, DOM, modales, toast y selectores) */
import {
  LB_PER_KG, MONTHS_ES, MONTHS_SHORT_ES, WEEKDAYS_ES, WEEKDAYS_SHORT_ES,
  AVATAR_PRESETS, MUSCLE_IMAGE_MAP, MUSCLE_LABELS, MUSCLE_ALIAS_MAP,
  GROUP_PRESETS, EXERCISE_CATALOG, FREE_EX_BASE, ACTIVITY_FACTORS,
  CUSTOM_SELECT_CONFIG, icon
} from './constants.js';

export const utilsHooks = {
  getState: () => null,
  getActiveCustomSelectId: () => null,
  setActiveCustomSelectId: () => {},
  stopTechAnimInterval: () => {}
};

let toastTimeout = null;
let pendingConfirmAction = null;
let pendingDoubleConfirmAction = null;
// -------------------- Utilidades generales --------------------
export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function slugify(str) {
  return normalizeText(str)
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function toLocalISODate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(str) {
  if (!str || typeof str !== 'string') return new Date();
  const parts = str.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return new Date();
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function getMondayWeekDates(refISO = toLocalISODate()) {
  const d = parseISODate(refISO);
  const monOffset = (d.getDay() + 6) % 7;
  const mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - monOffset);
  return Array.from({ length: 7 }, (_, i) => {
    const cur = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i);
    return toLocalISODate(cur);
  });
}

export function formatDateLong(iso) {
  const d = parseISODate(iso);
  const wd = WEEKDAYS_ES[d.getDay()];
  return `${wd.charAt(0).toUpperCase()}${wd.slice(1)}, ${d.getDate()} de ${MONTHS_ES[d.getMonth()]} de ${d.getFullYear()}`;
}

export function formatDateMedium(iso) {
  const d = parseISODate(iso);
  return `${WEEKDAYS_SHORT_ES[d.getDay()]}, ${d.getDate()} ${MONTHS_SHORT_ES[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatDateShort(iso) {
  const d = parseISODate(iso);
  return `${d.getDate()} ${MONTHS_SHORT_ES[d.getMonth()]}`;
}

export function formatMonthYear(iso) {
  const d = parseISODate(iso);
  return `${MONTHS_ES[d.getMonth()]} ${d.getFullYear()}`;
}

export function getCurrentTimeHHMM() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function formatCardioDuration(durationSeconds, fallbackMinutes = 0) {
  const rawSec = Number(durationSeconds);
  let totalSec = 0;
  if (Number.isFinite(rawSec) && rawSec > 0) {
    totalSec = Math.round(rawSec);
  } else {
    const mins = Number(fallbackMinutes) || 0;
    if (mins <= 0) return '0 min';
    totalSec = Math.round(mins * 60);
  }
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  if (m === 0) return `${s} s`;
  if (s === 0) return `${m} min`;
  return `${m} min ${s} s`;
}

export function parseDecimal(raw) {
  if (raw === null || raw === undefined) return NaN;
  const cleaned = String(raw).trim().replace(',', '.');
  if (cleaned === '') return NaN;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : NaN;
}

// Acepta altura en cm (170, 175.5) o en metros con punto o coma (1.70, 1,70)
export function parseHeightCm(raw) {
  const num = parseDecimal(raw);
  if (!Number.isFinite(num) || num <= 0) return null;
  if (num >= 0.5 && num <= 2.6) return Math.round(num * 100 * 10) / 10;
  if (num >= 50 && num <= 260) return Math.round(num * 10) / 10;
  return null;
}

export function fmtNum(val, maxDec = 1) {
  if (!Number.isFinite(val)) return '0';
  return String(Number(val.toFixed(maxDec)));
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function clamp(num, min, max) {
  return Math.min(max, Math.max(min, num));
}

// Detecta y valida enlaces de YouTube, Shorts, TikTok e Instagram Reels
export function detectVideoPlatform(raw) {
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
export function resolveCanonicalMuscleKey(muscle, groupName = '') {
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

export function isFemaleProfile(profileObj = utilsHooks.getState()?.profile) {
  const s = String(profileObj?.sex || '').trim().toLowerCase();
  return s === 'm' || s === 'f' || s === 'mujer' || s === 'female';
}

export function getMuscleFallbackImage(muscle, groupName = '') {
  const key = resolveCanonicalMuscleKey(muscle, groupName);
  return MUSCLE_IMAGE_MAP[key] || MUSCLE_IMAGE_MAP.fullbody;
}

export function getMuscleImage(muscle, groupName = '') {
  const malePath = getMuscleFallbackImage(muscle, groupName);
  return isFemaleProfile()
    ? malePath.replace('assets/muscles/', 'assets/muscles-f/')
    : malePath;
}

export function muscleImgOnErrorAttr(muscle, groupName = '') {
  const maleSrc = getMuscleFallbackImage(muscle, groupName);
  return `if(this.dataset.fb!=='1'){this.dataset.fb='1';this.src='${maleSrc}';}else{this.onerror=null;this.src='assets/muscles/fullbody.jpeg';}`;
}

export function muscleThumbHtml(muscle, cls = 'group-card-img', alt = '') {
  const src = getMuscleImage(muscle, alt);
  return `<img src="${src}" alt="${escapeHtml(alt)}" class="${cls}" loading="lazy" onerror="${muscleImgOnErrorAttr(muscle, alt)}">`;
}

// -------------------- Índice plano del catálogo de ejercicios --------------------
export const CATALOG_LIST = [];
export const CATALOG_BY_ID = new Map();
export const CATALOG_BY_NAME = new Map();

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

export function findGroupPresetByName(name) {
  const norm = normalizeText(name);
  const aliasKey = MUSCLE_ALIAS_MAP[norm];
  if (aliasKey) {
    return GROUP_PRESETS.find((p) => p.muscle === aliasKey) || null;
  }
  return GROUP_PRESETS.find((p) => normalizeText(p.name) === norm) || null;
}

export function getExerciseCatalogEntry(exercise) {
  if (!exercise) return null;
  if (exercise.catalogId && CATALOG_BY_ID.has(exercise.catalogId)) {
    return CATALOG_BY_ID.get(exercise.catalogId);
  }
  return CATALOG_BY_NAME.get(normalizeText(exercise.name)) || null;
}

export function getExerciseAnimImages(exercise) {
  const cat = getExerciseCatalogEntry(exercise);
  return cat && cat.images ? cat.images : null;
}

export function getEffectiveTechnique(exercise) {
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
export function getProfileCustomPhoto(profileObj = utilsHooks.getState()?.profile) {
  if (!profileObj) return '';
  if (typeof profileObj.customPhoto === 'string' && profileObj.customPhoto.startsWith('data:image/')) {
    return profileObj.customPhoto;
  }
  if (typeof profileObj.avatarDataUrl === 'string' && profileObj.avatarDataUrl.startsWith('data:image/')) {
    return profileObj.avatarDataUrl;
  }
  return '';
}

export function getProfileActiveAvatar(profileObj = utilsHooks.getState()?.profile) {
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

export function getAvatarMarkup(profileObj = utilsHooks.getState()?.profile) {
  const photo = getProfileCustomPhoto(profileObj);
  const activeAv = getProfileActiveAvatar(profileObj);
  if (activeAv === 'custom' && photo) {
    return `<img src="${escapeHtml(photo)}" alt="Foto de perfil">`;
  }
  if (activeAv === 'logo') {
    return AVATAR_PRESETS[0].svg;
  }
  const found = AVATAR_PRESETS.find((a) => a.id === activeAv);
  if (found && found.svg) return found.svg;
  return AVATAR_PRESETS[0].svg;
}

export function compressAvatarFile(file) {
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
export function unitLabel() {
  return utilsHooks.getState()?.settings?.unit === 'lb' ? 'lb' : 'kg';
}

export function toDisplayWeight(kg) {
  if (kg === null || kg === undefined || !Number.isFinite(Number(kg))) return null;
  const val = Number(kg);
  return unitLabel() === 'lb'
    ? Number((val * LB_PER_KG).toFixed(1))
    : Number(val.toFixed(2));
}

export function fromDisplayWeight(val) {
  const num = parseDecimal(val);
  if (!Number.isFinite(num) || num < 0) return null;
  const kg = unitLabel() === 'lb' ? num / LB_PER_KG : num;
  return Number(kg.toFixed(3));
}

export function formatWeight(kg, withUnit = true) {
  const d = toDisplayWeight(kg);
  if (d === null) return '—';
  const maxDec = unitLabel() === 'lb' ? 1 : 2;
  return withUnit ? `${fmtNum(d, maxDec)} ${unitLabel()}` : fmtNum(d, maxDec);
}

export function formatVolume(volKg) {
  const d = unitLabel() === 'lb' ? volKg * LB_PER_KG : volKg;
  return `${fmtNum(d, unitLabel() === 'lb' ? 0 : 1)} ${unitLabel()}`;
}


export function calcImcInfo(weightKg, heightCm) {
  if (!weightKg || !heightCm || weightKg <= 0 || heightCm <= 0) return null;
  const hM = heightCm / 100;
  const imc = weightKg / (hM * hM);
  let cat = 'Normal';
  let color = 'var(--accent-fg)';
  if (imc < 18.5) { cat = 'Bajo peso'; color = 'var(--blue)'; }
  else if (imc >= 25 && imc < 30) { cat = 'Sobrepeso'; color = 'var(--amber)'; }
  else if (imc >= 30) { cat = 'Obesidad'; color = 'var(--danger)'; }
  return { imc, cat, color };
}

export function calcNutritionPlan({ weightKg, heightCm, age, sex, activity, goalType }) {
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


// -------------------- Toast (siempre en #toast-stack-top debajo del header y compatible con <dialog>) --------------------

function restoreToastToTopStack(toastEl) {
  if (!toastEl) return;
  const stackEl = document.getElementById('toast-stack-top') || document.getElementById('floating-stack');
  toastEl.classList.remove('is-in-dialog');
  if (stackEl && toastEl.parentElement !== stackEl) {
    stackEl.appendChild(toastEl);
  }
}

function syncToastParentLayer() {
  const toastEl = document.getElementById('toast');
  if (!toastEl) return;
  const openDialogs = document.querySelectorAll('dialog[open]');
  const topDialog = openDialogs.length > 0 ? openDialogs[openDialogs.length - 1] : null;
  if (topDialog && !toastEl.hidden) {
    if (toastEl.parentElement !== topDialog) topDialog.appendChild(toastEl);
    toastEl.classList.add('is-in-dialog');
  } else {
    restoreToastToTopStack(toastEl);
  }
}

export function showToast(message, isError = false) {
  const toastEl = document.getElementById('toast');
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.toggle('is-error', isError);
  toastEl.hidden = false;
  syncToastParentLayer();
  toastEl.style.animation = 'none';
  void toastEl.offsetWidth;
  toastEl.style.animation = '';
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toastEl.hidden = true;
    restoreToastToTopStack(toastEl);
  }, 2800);
}

// -------------------- Modales (<dialog>) y bloqueo de scroll centralizado --------------------
let lockedScrollY = 0;

export function syncModalScrollLock() {
  syncToastParentLayer();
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

let profileDrawerCloseTimer = null;

export function openDialog(id) {
  const dialog = document.getElementById(id);
  if (!dialog) return;
  if (id === 'modal-profile' && profileDrawerCloseTimer) {
    clearTimeout(profileDrawerCloseTimer);
    profileDrawerCloseTimer = null;
  }
  if (!dialog.hasAttribute('tabindex')) dialog.setAttribute('tabindex', '-1');
  const wasOpen = Boolean(dialog.open || dialog.hasAttribute('open'));
  if (typeof dialog.showModal === 'function') {
    if (!dialog.open) dialog.showModal();
  } else {
    dialog.setAttribute('open', '');
  }
  if (id === 'modal-profile') {
    dialog.classList.remove('is-drawer-dragging');
    dialog.style.transform = '';
    requestAnimationFrame(() => {
      if (dialog.open) dialog.classList.add('is-drawer-open');
    });
  }
  syncModalScrollLock();
  if (!wasOpen && dialog.open && !dialog.contains(document.activeElement)) {
    try { dialog.focus({ preventScroll: true }); } catch (_e) { /* sin foco */ }
  }
}

export function closeDialog(dialog) {
  if (!dialog) return;
  if (dialog.id === 'modal-technique') utilsHooks.stopTechAnimInterval();

  if (dialog.id === 'modal-profile' && dialog.open) {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    dialog.classList.remove('is-drawer-dragging');
    void dialog.offsetWidth;
    dialog.classList.remove('is-drawer-open');
    dialog.style.transform = '';
    if (reduced) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
      syncModalScrollLock();
      return;
    }
    if (profileDrawerCloseTimer) clearTimeout(profileDrawerCloseTimer);
    const finishClose = () => {
      if (profileDrawerCloseTimer) {
        clearTimeout(profileDrawerCloseTimer);
        profileDrawerCloseTimer = null;
      }
      if (dialog.classList.contains('is-drawer-open')) return;
      if (typeof dialog.close === 'function') {
        if (dialog.open) dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
      syncModalScrollLock();
    };
    const onEnd = (e) => {
      if (e.target !== dialog || e.propertyName !== 'transform') return;
      dialog.removeEventListener('transitionend', onEnd);
      finishClose();
    };
    dialog.addEventListener('transitionend', onEnd);
    profileDrawerCloseTimer = setTimeout(() => {
      dialog.removeEventListener('transitionend', onEnd);
      finishClose();
    }, 320);
    return;
  }

  if (typeof dialog.close === 'function') {
    if (dialog.open) dialog.close();
  } else {
    dialog.removeAttribute('open');
  }
  syncModalScrollLock();
}

export function askConfirm(title, message, onConfirm, okLabel = 'Confirmar') {
  document.getElementById('modal-confirm-title').textContent = title;
  document.getElementById('modal-confirm-message').textContent = message;
  document.getElementById('btn-confirm-ok').textContent = okLabel;
  pendingConfirmAction = onConfirm;
  openDialog('modal-confirm');
}

export function askDoubleConfirm(onConfirmed) {
  pendingDoubleConfirmAction = onConfirmed;
  const input = document.getElementById('confirm-type-input');
  input.value = '';
  openDialog('modal-confirm-type');
}

export function setupDialogs() {
  document.querySelectorAll('dialog.modal').forEach((dialog) => {
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) closeDialog(dialog);
    });
  });

  document.querySelectorAll('dialog').forEach((dialog) => {
    dialog.addEventListener('close', () => {
      if (dialog.id === 'modal-technique') utilsHooks.stopTechAnimInterval();
      syncModalScrollLock();
    });
    dialog.addEventListener('cancel', (e) => {
      if (dialog.id === 'modal-profile') {
        e.preventDefault();
        closeDialog(dialog);
        return;
      }
      if (dialog.id === 'modal-technique') utilsHooks.stopTechAnimInterval();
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
export function setupNumericGuards() {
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


export function syncCustomSelect(selectElOrId) {
  const sel = typeof selectElOrId === 'string' ? document.getElementById(selectElOrId) : selectElOrId;
  if (!sel || !sel.id) return;
  const trigger = document.querySelector(`.custom-select-trigger[data-select-for="${CSS.escape(sel.id)}"]`);
  if (!trigger) return;
  const labelEl = trigger.querySelector('.cs-trigger-label');
  if (!labelEl) return;
  const selectedOpt = sel.options[sel.selectedIndex] || sel.options[0];
  labelEl.textContent = selectedOpt ? selectedOpt.textContent : 'Seleccionar';
}

export function syncAllCustomSelects() {
  document.querySelectorAll('.custom-select-trigger[data-select-for]').forEach((btn) => {
    syncCustomSelect(btn.dataset.selectFor);
  });
}

export function renderCustomSelectOptions(query = '') {
  const optionsEl = document.getElementById('cs-options');
  const activeId = utilsHooks.getActiveCustomSelectId();
  const sel = activeId ? document.getElementById(activeId) : null;
  if (!optionsEl || !sel) return;
  const cfg = CUSTOM_SELECT_CONFIG[utilsHooks.getActiveCustomSelectId()] || {};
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
      ? `<img src="${getMuscleImage(opt.value)}" alt="" class="sheet-option-thumb" loading="lazy" onerror="${muscleImgOnErrorAttr(opt.value)}">`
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

function syncCustomSelectViewport() {
  const dlg = document.getElementById('modal-custom-select');
  if (!dlg) return;
  if (!dlg.open || !dlg.classList.contains('is-searchable')) {
    dlg.style.removeProperty('--cs-vv-h');
    dlg.style.removeProperty('--cs-vv-top');
    return;
  }
  const vv = window.visualViewport;
  if (vv) {
    const h = Math.max(220, Math.round(vv.height));
    const top = Math.max(0, Math.round(vv.offsetTop || 0));
    dlg.style.setProperty('--cs-vv-h', `${h}px`);
    dlg.style.setProperty('--cs-vv-top', `${top}px`);
  }
}

export function openCustomSelectSheet(selectId) {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  utilsHooks.setActiveCustomSelectId(selectId);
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
    dlg.classList.toggle('is-searchable', Boolean(cfg.search));
    if (!dlg.hasAttribute('tabindex')) dlg.setAttribute('tabindex', '-1');
    const wasOpen = Boolean(dlg.open || dlg.hasAttribute('open'));
    if (typeof dlg.showModal === 'function') {
      if (!dlg.open) dlg.showModal();
    } else {
      dlg.setAttribute('open', '');
    }
    syncModalScrollLock();
    syncCustomSelectViewport();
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


// -------------------- Renderizar selector de avatares --------------------
export function renderAvatarPicker(containerId, activeAvatar, customPhoto) {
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
    const inner = av.svg || AVATAR_PRESETS[0].svg;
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


export function getDayOfYear(date = new Date()) {
  const start = new Date(date.getFullYear(), 0, 0);
  const current = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.floor((current - start) / 86400000);
}

export function getGreetingPrefix(date = new Date()) {
  const hr = date.getHours();
  if (hr >= 5 && hr < 12) return 'Buenos días';
  if (hr >= 12 && hr < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

export function formatWeekdayDayMonth(iso) {
  const d = parseISODate(iso);
  const wd = WEEKDAYS_ES[d.getDay()];
  return `${wd.charAt(0).toUpperCase()}${wd.slice(1)} ${d.getDate()} ${MONTHS_SHORT_ES[d.getMonth()]}`;
}


// -------------------- Widgets renovados de Inicio (v3.8.0) --------------------
export function formatLiters(ml) {
  const l = Math.max(0, Number(ml) || 0) / 1000;
  return Number.isInteger(l) ? l.toFixed(1) : String(Number(l.toFixed(2)));
}


export function formatMMSS(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const min = String(Math.floor(s / 60)).padStart(2, '0');
  const sec = String(s % 60).padStart(2, '0');
  return `${min}:${sec}`;
}


export function stemEsWord(word) {
  if (!word || word.length <= 3) return word;
  if (word.endsWith('ces') && word.length > 4) return `${word.slice(0, -3)}z`;
  if (word.endsWith('es') && word.length > 4 && /[lrndjz]$/.test(word.slice(0, -2))) {
    return word.slice(0, -2);
  }
  if (word.endsWith('s') && word.length > 3) return word.slice(0, -1);
  return word;
}

export function matchesFoodQuery(food, rawQuery) {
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


export function renderMacroChipsHtml({ kcal, protein, carbs, fat, kcalText = null, decimals = 1, compact = false }) {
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


export function pluralizeUnitLabel(unitLabel, qty) {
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

export function getFoodGramsPerUnit(food) {
  if (!food || food.base !== 'unidad') return 0;
  const g = Number(food.gramsPerUnit);
  return Number.isFinite(g) && g > 0 ? Math.round(g) : 0;
}

// Chips rápidos de porciones caseras/inteligentes para alimentos y recetas (restaurado v3.9.2)
export function getSmartPortionChips(food, mode = 'portion') {
  if (!food) return [{ qty: 100, label: '100 g' }];
  if (food.base === '100g') {
    const nameNorm = normalizeText(food.name);
    const u = String(food.unitLabel || 'g').toLowerCase();
    if (u === 'ml' || /leche|jugo|agua|yogurt bebible|gaseosa|cafe|te|batido|cerveza|bebida/.test(nameNorm)) {
      return [
        { qty: 100, label: '100 ml' },
        { qty: 200, label: '1 vaso (200 ml)' },
        { qty: 250, label: '1 taza (250 ml)' },
        { qty: 350, label: '350 ml' }
      ];
    }
    if (/aceite|mantequilla|miel|mermelada|azucar|mayonesa|salsa|crema de mani/.test(nameNorm)) {
      return [
        { qty: 10, label: '1 cdta (10 g)' },
        { qty: 15, label: '1 cda (15 g)' },
        { qty: 30, label: '2 cdas (30 g)' },
        { qty: 50, label: '50 g' }
      ];
    }
    if (/avena|almendra|nuez|nueces|mani|chia|linaza|semilla|granola|cereal/.test(nameNorm)) {
      return [
        { qty: 30, label: '1 puñado (30 g)' },
        { qty: 50, label: '½ taza (50 g)' },
        { qty: 80, label: '80 g' },
        { qty: 100, label: '100 g' }
      ];
    }
    if (/arroz|pasta|fideo|quinua|lenteja|frejol|garbanzo|papa|camote|yuca|brocoli|ensalada|espinaca|verdura/.test(nameNorm)) {
      return [
        { qty: 100, label: '½ taza (100 g)' },
        { qty: 150, label: '1 taza (150 g)' },
        { qty: 200, label: '200 g' },
        { qty: 250, label: '250 g' }
      ];
    }
    return [
      { qty: 50, label: '50 g' },
      { qty: 100, label: '100 g' },
      { qty: 150, label: '1 palma (150 g)' },
      { qty: 200, label: '200 g' }
    ];
  }

  if (mode === 'grams') {
    const gpu = getFoodGramsPerUnit(food);
    const raw = gpu > 0
      ? [Math.round(gpu * 0.5), gpu, Math.round(gpu * 1.5), gpu * 2]
      : [50, 100, 150, 200];
    const unique = [...new Set(raw.filter((v) => v > 0))];
    return unique.map((q) => ({ qty: q, label: `${q} g` }));
  }

  return [0.5, 1, 1.5, 2, 3].map((q) => ({
    qty: q,
    label: q === 0.5 ? `½ ${food.unitLabel}` : `${q} ${pluralizeUnitLabel(food.unitLabel, q)}`
  }));
}


export function bindCustomSelectEvents() {
  const searchInput = document.getElementById('cs-search-input');
  searchInput?.addEventListener('input', (e) => {
    renderCustomSelectOptions(e.target.value);
  });
  searchInput?.addEventListener('focus', () => {
    syncCustomSelectViewport();
    setTimeout(syncCustomSelectViewport, 150);
    setTimeout(syncCustomSelectViewport, 320);
  });
  document.getElementById('cs-options')?.addEventListener('click', (e) => {
    const optBtn = e.target.closest('[data-cs-value]');
    const curId = utilsHooks.getActiveCustomSelectId();
    if (!optBtn || optBtn.disabled || !curId) return;
    const sel = document.getElementById(curId);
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
    csDlg.addEventListener('close', () => {
      csDlg.classList.remove('is-searchable');
      csDlg.style.removeProperty('--cs-vv-h');
      csDlg.style.removeProperty('--cs-vv-top');
    });
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncCustomSelectViewport);
    window.visualViewport.addEventListener('scroll', syncCustomSelectViewport);
  }
}

// Renderizado vertical limpio para ejercicios con series unilaterales (v3.9.1)
export function renderExerciseSetsDetailHtml(sets) {
  const list = Array.isArray(sets) ? sets : [];
  const hasUnilateral = list.some((st) => st && st.unilateral);
  if (!hasUnilateral) {
    const text = list.map((st) => `${formatWeight(st.weight)}×${fmtNum(st.reps, 0)}`).join(', ');
    return { isUnilateral: false, html: escapeHtml(text) };
  }
  const rows = list.map((st, idx) => {
    if (st && st.unilateral) {
      const leftText = `Izq ${formatWeight(st.weightLeft || 0)}×${fmtNum(st.repsLeft || 0, 0)}`;
      const rightText = `Der ${formatWeight(st.weightRight || 0)}×${fmtNum(st.repsRight || 0, 0)}`;
      return `
        <div class="uni-set-row">
          <span class="uni-set-num">S${idx + 1}</span>
          <span class="uni-set-side"><i class="uni-set-dot dot-left" aria-hidden="true"></i>${escapeHtml(leftText)}</span>
          <span class="uni-set-sep" aria-hidden="true">·</span>
          <span class="uni-set-side"><i class="uni-set-dot dot-right" aria-hidden="true"></i>${escapeHtml(rightText)}</span>
        </div>
      `;
    }
    const biText = `${formatWeight(st?.weight || 0)}×${fmtNum(st?.reps || 0, 0)}`;
    return `
      <div class="uni-set-row">
        <span class="uni-set-num">S${idx + 1}</span>
        <span class="uni-set-bilat-badge">Bilateral</span>
        <span class="uni-set-sep" aria-hidden="true">·</span>
        <span class="uni-set-side">${escapeHtml(biText)}</span>
      </div>
    `;
  }).join('');
  return { isUnilateral: true, html: `<div class="uni-sets-list">${rows}</div>` };
}

// -------------------- Selector de fecha propio FITWIN (v3.9.4) --------------------
let dpBound = false;
let dpYear = new Date().getFullYear();
let dpMonth = new Date().getMonth();
let dpSelectedIso = '';
let dpOnSelect = null;

function renderDatePickerGrid() {
  const titleEl = document.getElementById('dp-month-title');
  const gridEl = document.getElementById('dp-grid');
  if (!titleEl || !gridEl) return;

  const mName = MONTHS_ES[dpMonth] || '';
  titleEl.textContent = `${mName.charAt(0).toUpperCase()}${mName.slice(1)} ${dpYear}`;

  const firstDay = new Date(dpYear, dpMonth, 1);
  const daysInMonth = new Date(dpYear, dpMonth + 1, 0).getDate();
  const offset = (firstDay.getDay() + 6) % 7;
  const todayIso = toLocalISODate();

  let html = '';
  for (let i = 0; i < offset; i++) {
    html += '<span class="dp-empty" aria-hidden="true"></span>';
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const iso = `${dpYear}-${String(dpMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const cls = ['dp-day'];
    if (iso === todayIso) cls.push('is-today');
    if (iso === dpSelectedIso) cls.push('is-selected');
    html += `<button type="button" class="${cls.join(' ')}" data-dp-iso="${iso}" aria-label="${escapeHtml(formatDateMedium(iso))}" aria-pressed="${iso === dpSelectedIso}">${day}</button>`;
  }
  gridEl.innerHTML = html;
}

function commitDatePickerSelection(iso) {
  const dlg = document.getElementById('modal-date-picker');
  const cb = dpOnSelect;
  dpOnSelect = null;
  if (dlg) closeDialog(dlg);
  if (typeof cb === 'function' && /^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    cb(iso);
  }
}

export function openDatePickerModal(initialIso, onSelect, title = 'Seleccionar fecha') {
  const safeIso = /^\d{4}-\d{2}-\d{2}$/.test(initialIso || '') ? initialIso : toLocalISODate();
  const d = parseISODate(safeIso);
  dpYear = d.getFullYear();
  dpMonth = d.getMonth();
  dpSelectedIso = safeIso;
  dpOnSelect = typeof onSelect === 'function' ? onSelect : null;

  const modalTitle = document.getElementById('dp-modal-title');
  if (modalTitle) modalTitle.textContent = title;

  if (!dpBound) {
    dpBound = true;
    document.getElementById('dp-btn-prev')?.addEventListener('click', () => {
      dpMonth -= 1;
      if (dpMonth < 0) { dpMonth = 11; dpYear -= 1; }
      renderDatePickerGrid();
    });
    document.getElementById('dp-btn-next')?.addEventListener('click', () => {
      dpMonth += 1;
      if (dpMonth > 11) { dpMonth = 0; dpYear += 1; }
      renderDatePickerGrid();
    });
    document.getElementById('dp-btn-today')?.addEventListener('click', () => {
      commitDatePickerSelection(toLocalISODate());
    });
    document.getElementById('dp-btn-yesterday')?.addEventListener('click', () => {
      const y = new Date();
      y.setDate(y.getDate() - 1);
      commitDatePickerSelection(toLocalISODate(y));
    });
    document.getElementById('dp-grid')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-dp-iso]');
      if (!btn) return;
      commitDatePickerSelection(btn.dataset.dpIso);
    });
    document.getElementById('modal-date-picker')?.addEventListener('close', () => {
      dpOnSelect = null;
    });
  }

  renderDatePickerGrid();
  openDialog('modal-date-picker');
}