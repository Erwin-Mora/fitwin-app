/* FITWIN v4.0.0 - js/progress.js (Capa 5: pestaña Progreso — fuerza, PRs, historial colapsable, mapa corporal interactivo Frente/Espalda y fotos IndexedDB) */
import {
  HISTORY_PAGE_SIZE, LARGE_MUSCLES, RECOVERY_MUSCLE_KEYS, MUSCLE_LABELS, WEEKDAYS_SHORT_ES, MONTHS_SHORT_ES, icon
} from './constants.js';
import {
  uid, normalizeText, toLocalISODate, parseISODate, formatDateLong, formatDateMedium, formatDateShort,
  formatMonthYear, parseDecimal, fmtNum, clamp, escapeHtml, resolveCanonicalMuscleKey,
  getMuscleImage, muscleImgOnErrorAttr, getExerciseCatalogEntry, CATALOG_BY_NAME, renderExerciseSetsDetailHtml,
  showToast, openDialog, closeDialog, askConfirm, syncCustomSelect, unitLabel,
  toDisplayWeight, fromDisplayWeight, formatWeight, formatVolume
} from './utils.js';
import {
  state, selectedProgressExerciseId, progressMetric, progressSideFilter, progressSearchTerm,
  historyLimit, editingSessionCopy, progressPhotosCache, pendingPhotoDataUrl, activeViewerPhotoId,
  recoveryShowAll, activeProgressTab, selectedEnergyDayIdx,
  setSelectedProgressExerciseId, setProgressMetric, setProgressSideFilter, setProgressSearchTerm,
  setHistoryLimit, setEditingSessionCopy, setProgressPhotosCache, setPendingPhotoDataUrl,
  setActiveViewerPhotoId, setRecoveryShowAll, setActiveProgressTab, setEnergyWeekOffset,
  setSelectedEnergyDayIdx, getGroupById, resolveGroupName, reconcileWorkoutDateStatus,
  saveState, saveNavState, computeSavedSetVolumeKg, computeSavedSetPeak,
  formatUnilateralBreakdown, formatSavedSetText, renderSetNotesHtml, hooks
} from './state.js';
import {
  saveProgressPhoto, getAllProgressPhotos, deleteProgressPhoto, compressProgressPhotoFile
} from './storage-db.js';
import { renderProgressChart, renderWeeklyEnergyCard } from './charts.js';
// ==========================================================
export function getExerciseSelectOptions(filterText = '') {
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
    setSelectedProgressExerciseId(withData || options[0]);
    select.value = selectedProgressExerciseId;
  } else {
    setSelectedProgressExerciseId('');
  }
  syncCustomSelect(select);
}

let progressHistoryMode = null; // 'unilateral' | 'bilateral' | null (auto)
let progressHistoryModeExerciseId = '';

export function getExerciseHistoryData(exerciseId, modeOverride = null) {
  if (!exerciseId) {
    return { points: [], prs: null, isMixed: false, effectiveMode: 'bilateral', hasAnyUnilateral: false };
  }
  const sorted = [...state.sessions].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return (a.createdAt || 0) - (b.createdAt || 0);
  });

  // Pasada 1: detectar si el historial tiene series unilaterales, bilaterales o ambos
  let hasAnyUnilateralRaw = false;
  let hasAnyBilateralRaw = false;
  let latestMode = 'bilateral';
  for (const ses of sorted) {
    let sesHasUni = false;
    let sesHasBi = false;
    for (const en of ses.entries) {
      if (en.exerciseId !== exerciseId || !Array.isArray(en.sets)) continue;
      for (const st of en.sets) {
        if (st && st.unilateral) {
          hasAnyUnilateralRaw = true;
          sesHasUni = true;
        } else {
          hasAnyBilateralRaw = true;
          sesHasBi = true;
        }
      }
    }
    if (sesHasUni) latestMode = 'unilateral';
    else if (sesHasBi) latestMode = 'bilateral';
  }

  const isMixed = hasAnyUnilateralRaw && hasAnyBilateralRaw;
  const effectiveMode = isMixed
    ? (['unilateral', 'bilateral'].includes(modeOverride) ? modeOverride : latestMode)
    : (hasAnyUnilateralRaw ? 'unilateral' : 'bilateral');
  const wantUnilateral = effectiveMode === 'unilateral';

  // Pasada 2: agrupar por fecha filtrando estrictamente el modo seleccionado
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

    for (const en of matches) {
      for (const st of en.sets) {
        if (Boolean(st && st.unilateral) !== wantUnilateral) continue;

        let dayAgg = byDate.get(ses.date);
        if (!dayAgg) {
          dayAgg = {
            date: ses.date,
            maxWeightKg: 0,
            totalVolKg: 0,
            bestSetText: '',
            bestSet: null,
            hasUnilateral: wantUnilateral,
            leftMaxWeightKg: 0,
            leftBestReps: 0,
            leftVolKg: 0,
            rightMaxWeightKg: 0,
            rightBestReps: 0,
            rightVolKg: 0
          };
          byDate.set(ses.date, dayAgg);
        }

        const peak = computeSavedSetPeak(st);
        const w = peak.weight;
        const r = peak.reps;
        const score = computeSavedSetVolumeKg(st);
        dayAgg.totalVolKg += score;

        if (wantUnilateral) {
          const wL = Number(st.weightLeft) || 0;
          const rL = Number(st.repsLeft) || 0;
          const wR = Number(st.weightRight) || 0;
          const rR = Number(st.repsRight) || 0;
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
          dayAgg.bestSet = wantUnilateral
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
          prBestSet = wantUnilateral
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
  const hasAnyUnilateral = wantUnilateral && points.length > 0;

  return { points, prs, isMixed, effectiveMode, hasAnyUnilateral };
}


let lastRenderedPrs = null;
let historyMonthFilter = 'recent';

export function open1RMHelpModal() {
  const body = document.getElementById('modal-1rm-body');
  if (!body) return;
  let exampleHtml = '';
  if (lastRenderedPrs && lastRenderedPrs.prBestSet && lastRenderedPrs.prBestSet.weight > 0 && lastRenderedPrs.prBestSet.reps > 0) {
    const bs = lastRenderedPrs.prBestSet;
    const est = bs.weight * (1 + bs.reps / 30);
    exampleHtml = `
      <div class="rm1-example-card">
        <span class="rm1-example-label">Ejemplo con este ejercicio</span>
        <strong class="rm1-example-val">${escapeHtml(formatWeight(bs.weight))} × ${fmtNum(bs.reps, 0)} reps ≈ ${escapeHtml(formatWeight(est))}</strong>
        <span class="muted-text" style="font-size:0.74rem;">Calculado a partir de tu mejor serie registrada.</span>
      </div>
    `;
  } else {
    exampleHtml = `
      <div class="rm1-example-card">
        <span class="rm1-example-label">Ejemplo rápido</span>
        <strong class="rm1-example-val">${escapeHtml(formatWeight(60))} × 6 reps ≈ ${escapeHtml(formatWeight(72))}</strong>
        <span class="muted-text" style="font-size:0.74rem;">Si levantas ${escapeHtml(formatWeight(60))} seis veces seguidas, tu máximo aproximado a 1 repetición sería ${escapeHtml(formatWeight(72))}.</span>
      </div>
    `;
  }
  body.innerHTML = `
    <p class="modal-text">El <strong>1RM estimado</strong> es el peso máximo aproximado que podrías levantar en <strong>1 sola repetición</strong> con buena técnica.</p>
    ${exampleHtml}
    <p class="modal-text"><strong>¿Para qué sirve?</strong> Para medir si realmente estás ganando fuerza semana a semana (ya sea subiendo peso o repeticiones) sin arriesgarte a intentar tu máximo real.</p>
  `;
  openDialog('modal-1rm-help');
}

export function renderPrCard(prs) {
  lastRenderedPrs = prs || null;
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


export function resolveEntryMuscleKey(en) {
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

export function getSessionTimestampMs(ses) {
  if (Number.isFinite(ses.createdAt) && ses.createdAt > 0) {
    if (toLocalISODate(new Date(ses.createdAt)) === ses.date) return ses.createdAt;
  }
  const d = parseISODate(ses.date);
  d.setHours(18, 0, 0, 0);
  return Math.min(d.getTime(), Date.now());
}

let activeRecoveryBodyView = 'front';
let selectedRecoveryMuscleKey = '';
let lastRenderedBodyView = '';

// Espeja horizontalmente cualquier path SVG con comandos absolutos (M, L, Q, C, Z) respecto a x = 180
function mirrorPath360(d) {
  let coordIdx = 0;
  return d.replace(/-?\d+(?:\.\d+)?/g, (numStr) => {
    const val = Number(numStr);
    const isX = (coordIdx % 2) === 0;
    coordIdx += 1;
    if (!isX) return numStr;
    return String(Math.round((360 - val) * 10) / 10);
  });
}

function pairPaths(leftPaths) {
  const out = [];
  for (const p of leftPaths) {
    out.push(p, mirrorPath360(p));
  }
  return out;
}

const BODY_SVG_DEFS = `
  <defs>
    <!-- Maniquí anatómico oscuro 3D suave (cabeza, torso, extremidades y relieves tendinosos) -->
    <radialGradient id="fw-body-head-grad" cx="48%" cy="28%" r="68%" fx="44%" fy="22%">
      <stop offset="0%" stop-color="var(--body-shell-crown, #3B4351)"/>
      <stop offset="52%" stop-color="var(--body-shell-hi, #232934)"/>
      <stop offset="100%" stop-color="var(--body-shell-lo, #11151C)"/>
    </radialGradient>
    <linearGradient id="fw-body-limb-grad" x1="18%" y1="6%" x2="84%" y2="96%">
      <stop offset="0%" stop-color="var(--body-shell-crown, #353D4B)"/>
      <stop offset="48%" stop-color="var(--body-shell-hi, #202631)"/>
      <stop offset="100%" stop-color="var(--body-shell-lo, #10141B)"/>
    </linearGradient>
    <radialGradient id="fw-body-torso-grad" cx="50%" cy="34%" r="66%">
      <stop offset="0%" stop-color="var(--body-shell-hi, #28303E)"/>
      <stop offset="68%" stop-color="var(--body-base, #171C25)"/>
      <stop offset="100%" stop-color="var(--body-shell-lo, #0E1218)"/>
    </radialGradient>
    <linearGradient id="fw-tendon-grad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="var(--body-tendon-hi, rgba(148, 163, 184, 0.24))"/>
      <stop offset="100%" stop-color="var(--body-tendon-lo, rgba(51, 65, 85, 0.10))"/>
    </linearGradient>

    <!-- Degradados radiales 3D suaves con punto de luz central y sombra perimetral -->
    <radialGradient id="fw-musc-ready" cx="47%" cy="38%" r="66%" fx="43%" fy="30%">
      <stop offset="0%" stop-color="#F5FFA6"/>
      <stop offset="38%" stop-color="#C8FF00"/>
      <stop offset="76%" stop-color="#82B80A"/>
      <stop offset="100%" stop-color="#3B5907"/>
    </radialGradient>
    <radialGradient id="fw-musc-ready-vol" cx="44%" cy="30%" r="54%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.34"/>
      <stop offset="55%" stop-color="#E4FF66" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="#142402" stop-opacity="0.28"/>
    </radialGradient>

    <radialGradient id="fw-musc-mid" cx="47%" cy="38%" r="66%" fx="43%" fy="30%">
      <stop offset="0%" stop-color="#FFEAD1"/>
      <stop offset="38%" stop-color="#FB923C"/>
      <stop offset="76%" stop-color="#C45D12"/>
      <stop offset="100%" stop-color="#592407"/>
    </radialGradient>
    <radialGradient id="fw-musc-mid-vol" cx="44%" cy="30%" r="54%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.30"/>
      <stop offset="55%" stop-color="#FDBA74" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="#2E1003" stop-opacity="0.30"/>
    </radialGradient>

    <radialGradient id="fw-musc-low" cx="47%" cy="38%" r="66%" fx="43%" fy="30%">
      <stop offset="0%" stop-color="#FFE0E5"/>
      <stop offset="38%" stop-color="#FB7185"/>
      <stop offset="76%" stop-color="#C02248"/>
      <stop offset="100%" stop-color="#520B20"/>
    </radialGradient>
    <radialGradient id="fw-musc-low-vol" cx="44%" cy="30%" r="54%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.28"/>
      <stop offset="55%" stop-color="#FDA4AF" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="#280410" stop-opacity="0.32"/>
    </radialGradient>

    <filter id="fw-musc-glow-ready" x="-32%" y="-32%" width="164%" height="164%">
      <feDropShadow dx="0" dy="0" stdDeviation="3.4" flood-color="#C8FF00" flood-opacity="0.38"/>
    </filter>
    <filter id="fw-musc-glow-mid" x="-32%" y="-32%" width="164%" height="164%">
      <feDropShadow dx="0" dy="0" stdDeviation="3.2" flood-color="#FB923C" flood-opacity="0.38"/>
    </filter>
    <filter id="fw-musc-glow-low" x="-32%" y="-32%" width="164%" height="164%">
      <feDropShadow dx="0" dy="0" stdDeviation="3.2" flood-color="#FB7185" flood-opacity="0.38"/>
    </filter>
  </defs>
`;

const BODY_LEFT_LIMBS_SILHOUETTE = [
  // Brazo atlético grueso + antebrazo robusto + muñeca + mano estilizada de 5 dedos
  'M134 71 C119 73.5, 106.5 84.5, 107.2 103.5 C107.5 110, 108.8 114.5, 108.2 117.5 C100.5 126, 97.2 141.5, 100.8 158.5 C91.2 168.5, 83.4 188, 81.8 214 C78 218.2, 72.5 223.2, 69.5 226.8 C68.2 228.5, 69.8 230.5, 71.8 229.2 L77.8 225.2 L72 240.5 C71.3 242.4, 73.4 243.4, 74.6 241.5 L80.2 230.4 L76.6 245.5 C76.1 247.6, 78.4 248.3, 79.4 246.2 L83.8 232.4 L82.4 246.2 C82.2 248.2, 84.5 248.5, 85.2 246.4 L87.8 232.8 L88 243.6 C88 245.5, 90.2 245.5, 90.6 243.5 C91.8 235.5, 92.5 224.5, 91.2 215.2 C100.2 197.5, 110.2 180.5, 115.8 164.5 C122.4 153.5, 127.8 137.5, 130.5 120.5 Z',
  // Pierna atlética ancha + rodilla esculpida + gemelo + tobillo + pie firme
  'M134 202 C121.5 226, 119.5 264, 128.5 303 C128.2 310.5, 128.5 317.5, 130 323.5 C124.8 338, 125.5 356, 134.5 373 C134.2 376.5, 130.5 380.5, 126.2 384.5 C123.5 387, 124.5 389.5, 129.5 390 C136.5 390.8, 147.5 389.8, 150.8 386.5 C152.2 384.2, 150.5 379.5, 149.5 374.5 C148.8 371, 149.5 367.5, 151.2 364 C162.5 349, 166.2 331, 160.2 319.5 C160.5 313, 161.5 307, 163.5 301 C170.5 276, 175.8 247, 178.6 226 Z'
];

function buildBodySilhouetteSvg(isBack = false) {
  const limbs = pairPaths(BODY_LEFT_LIMBS_SILHOUETTE)
    .map((d) => `<path class="body-limb-shell" d="${d}"/>`)
    .join('');

  const headAndTorso = `
    <path class="body-torso-shell" d="M167.5 53.5 C157.5 59.5, 143.5 65.5, 133 71.5 C125.5 87, 126.5 107, 131.5 125 C132.5 145, 134.5 167, 133.5 188 C132.5 200, 132.8 210, 135 218 C146 232, 164 239.5, 180 239.5 C196 239.5, 214 232, 225 218 C227.2 210, 227.5 200, 226.5 188 C225.5 167, 227.5 145, 228.5 125 C233.5 107, 234.5 87, 227 71.5 C216.5 65.5, 202.5 59.5, 192.5 53.5 Z"/>
    <path class="body-head-shell" d="M180 7.5 C191.2 7.5, 197.8 15.5, 197.6 27.2 C200.2 28, 200.4 35.4, 197.4 37.6 C195.8 46.5, 190 53.6, 187.4 56 L191.8 69.5 C185.2 73.2, 174.8 73.2, 168.2 69.5 L172.6 56 C170 53.6, 164.2 46.5, 162.6 37.6 C159.6 35.4, 159.8 28, 162.4 27.2 C162.2 15.5, 168.8 7.5, 180 7.5 Z"/>
  `;

  const anatomicalDetails = isBack
    ? `
      <path class="body-anat-line" d="M180 56 L180 194"/>
      <path class="body-tendon-plate" d="${pairPaths([
        'M142.5 348 C145.2 348, 147.2 359, 147.2 377 L143.2 377 C143.2 359, 141 351, 142.5 348 Z'
      ]).join(' ')}"/>
    `
    : `
      <path class="body-anat-line" d="M169.5 54.5 L178.2 75.5 M190.5 54.5 L181.8 75.5"/>
      <path class="body-anat-line" d="M136 73.2 C149 76.8, 164.5 77.2, 177.8 75.4 M224 73.2 C211 76.8, 195.5 77.2, 182.2 75.4"/>
      <path class="body-tendon-plate" d="${pairPaths([
        'M136.5 301.5 C141.5 298.5, 149.5 298.8, 153.2 304 C154.2 310.5, 151.5 318.5, 145.2 322 C139.2 319, 135.2 310.5, 136.5 301.5 Z',
        'M142.8 323 L146.5 323 L144.8 370 L141.4 370 Z',
        'M136 332 C133.5 344, 133.8 357, 137.5 369',
        'M154.5 330 C157.5 342, 156.8 355, 151.5 367'
      ]).join(' ')}"/>
    `;

  return `
    <g class="body-silhouette-group">
      ${limbs}
      ${headAndTorso}
      ${anatomicalDetails}
    </g>
  `;
}

const BODY_VIEWS_DATA = {
  front: {
    defaultMuscle: 'pecho',
    muscles: [
      {
        key: 'trapecio',
        paths: pairPaths([
          'M169.5 56.5 C159.5 61.5, 146.5 66.8, 135.5 72.2 C146.2 75.4, 161.2 75.2, 173.2 71.5 Z'
        ]),
        fibers: pairPaths([
          'M167.8 62.2 C159.5 66, 149.8 69.5, 141.5 72'
        ])
      },
      {
        key: 'hombros',
        paths: pairPaths([
          'M134.8 73.2 C120.5 74.8, 107.8 85.8, 108.5 104.5 C109 113.5, 112.5 120.5, 117.2 121.8 C122.4 116.8, 126.5 106.5, 129.6 95.5 C132 86.5, 135.8 78.2, 134.8 73.2 Z'
        ]),
        fibers: pairPaths([
          'M129.5 78.2 C119.5 85.5, 115.2 98.5, 116.2 115.5',
          'M132.2 82.5 C125.2 90.5, 122.2 101.5, 122.5 113.5'
        ])
      },
      {
        key: 'pecho',
        paths: pairPaths([
          'M136.2 76.8 C148.5 73.6, 166.5 74.8, 178.4 78.6 L178.4 116.5 C171.2 125.2, 148.8 126.4, 135.8 117.8 C128.8 112.2, 127.8 90.5, 136.2 76.8 Z'
        ]),
        fibers: pairPaths([
          'M135.5 88.5 C147.8 86.5, 164.5 88.2, 177.2 92.2',
          'M133.5 100.5 C147.2 100.2, 164.2 101.5, 177.2 103.5',
          'M136.8 111.5 C148.5 113.5, 163.8 114.2, 176.8 112.5'
        ])
      },
      {
        key: 'biceps',
        paths: pairPaths([
          // Bíceps braquial voluminoso + braquial externo
          'M125.8 112.5 C119.2 114.8, 113.2 120.8, 109.5 130.5 C105.5 141.5, 105.5 153.8, 109.8 160.8 C115.2 163.2, 121.8 157.2, 125.8 145.2 C129.4 134.5, 130.2 120.5, 125.8 112.5 Z',
          'M112.2 120.5 C106.2 124.5, 100.8 134.5, 100.5 146.5 C100.4 153.5, 103.2 158.8, 106.8 159.5 C104.5 151.5, 105.2 139.5, 112.2 120.5 Z'
        ]),
        fibers: pairPaths([
          'M120.5 120.5 C115.2 130.5, 113.5 144.5, 114.5 156.5'
        ])
      },
      {
        key: 'antebrazos',
        paths: pairPaths([
          // Doble vientre: supinador largo (externo) + flexores del antebrazo (interno)
          'M103.5 160.5 C94.2 166.5, 86.8 184.5, 83.4 211.5 C85.4 213.2, 87.8 212.5, 89.8 207.5 C95.4 191.5, 101.4 176.5, 105.8 164.5 C105.8 161.2, 104.8 159.8, 103.5 160.5 Z',
          'M108.4 164.5 C103.8 176.5, 97.6 192.5, 91.2 211.8 C93.2 213.5, 95.8 212.8, 98.4 207.8 C106.2 193.5, 112.8 179.5, 115.4 167.8 C114.2 164.2, 111.2 163.2, 108.4 164.5 Z'
        ]),
        fibers: pairPaths([
          'M100.5 170.5 L87.5 206.5',
          'M110.5 171.5 L95.5 207.5'
        ])
      },
      {
        key: 'abdomen',
        paths: pairPaths([
          // 4 bloques del recto abdominal + serratos + oblicuo externo
          'M161.2 125.5 C166.8 123, 173.8 123.8, 178.4 125.8 L178.4 145.2 C171.2 146.6, 162.8 145.2, 159.8 141.5 C158.6 135.8, 159.4 129.5, 161.2 125.5 Z',
          'M159.6 148.6 C165.8 150, 172.8 150, 178.4 148.6 L178.4 169 C171.2 170.4, 162.5 169, 159.6 165.2 C158.5 159.5, 158.5 153.5, 159.6 148.6 Z',
          'M160.2 172.4 C166.2 173.8, 172.8 173.8, 178.4 172.4 L178.4 192.5 C171.5 193.8, 163.2 192.4, 160.4 188.6 C159.4 183.2, 159.4 177.2, 160.2 172.4 Z',
          'M161.2 196 C166.8 197.4, 173 197.4, 178.4 196 L178.4 232.5 C171.2 230.2, 164.5 218.5, 161.6 205.8 C160.8 201.5, 160.6 198.2, 161.2 196 Z',
          'M135.2 123.5 C142.8 126.2, 151.8 131.5, 155.8 140.5 C155.8 159.5, 156.4 180.5, 158.5 203.5 C158.8 210.5, 157.5 216.5, 154.5 217.5 C146.5 212.5, 140.5 198.5, 137.8 178.5 C135.5 160.5, 132.8 135.5, 135.2 123.5 Z'
        ]),
        fibers: pairPaths([
          'M136.5 135.5 L153.5 144.5',
          'M137.2 149.5 L154.2 158.5',
          'M138.5 164.5 L154.8 173.5',
          'M140.2 180.5 L155.8 191.5'
        ])
      },
      {
        key: 'cuadriceps',
        paths: pairPaths([
          // Vasto lateral amplio + Recto femoral central + Vasto medial (gota VMO)
          'M136.2 222.5 C124.8 244.5, 121.8 272.5, 129.8 301.5 C133.5 302.5, 137.5 294.5, 139.8 278.5 C142.2 259.5, 143.2 238.5, 141.8 225.5 C139.8 222.5, 137.8 221.5, 136.2 222.5 Z',
          'M145.4 215.5 C143.8 236.5, 142.2 263.5, 140.8 290.5 C142.5 296.8, 147.2 297.2, 149.8 290.5 C153.5 264.5, 156.2 239.5, 156.8 219.5 C153.2 215.8, 148.8 214.5, 145.4 215.5 Z',
          'M159.2 242.5 C156.8 260.5, 153.8 279.5, 151.8 296.5 C151.5 303.8, 156.5 307.8, 161.2 303.8 C166.4 295.5, 170.8 272.5, 172.2 248.5 C168.5 243.5, 163.2 241.8, 159.2 242.5 Z'
        ]),
        fibers: pairPaths([
          'M149.5 227 L145.8 283',
          'M133.5 244 C130.2 262, 130.2 279, 132.4 294',
          'M163.5 254 C162.5 271, 160.5 286, 157.8 298'
        ])
      },
      {
        key: 'pantorrillas',
        paths: pairPaths([
          // Tibial anterior / peroneo externo + gemelo interno
          'M131.5 322.5 C127.2 336.5, 127.8 353.5, 134.2 368.5 C136.8 369.5, 139.2 365.5, 139.8 354.5 C140.5 341.5, 140.2 329.5, 137.8 322 C135.8 320.8, 133.2 321.2, 131.5 322.5 Z',
          'M148.8 320.8 C147.8 333.5, 147.8 348.5, 149.2 363.5 C151.8 364.5, 156.2 358.8, 159.5 346.5 C162.4 334.5, 160.8 324.8, 155.8 320.5 C153.5 319.5, 150.6 319.5, 148.8 320.8 Z'
        ]),
        fibers: []
      }
    ],
    callouts: [
      { key: 'trapecio', shortLabel: 'Trapecio', side: 'left', y: 28, ax: 155, ay: 67 },
      { key: 'pecho', shortLabel: 'Pecho', side: 'left', y: 88, ax: 155, ay: 99 },
      { key: 'abdomen', shortLabel: 'Abdomen', side: 'left', y: 152, ax: 168, ay: 160 },
      { key: 'cuadriceps', shortLabel: 'Cuádriceps', side: 'left', y: 258, ax: 147, ay: 262 },
      { key: 'hombros', shortLabel: 'Hombros', side: 'right', y: 34, ax: 239, ay: 95 },
      { key: 'biceps', shortLabel: 'Bíceps', side: 'right', y: 116, ax: 244, ay: 138 },
      { key: 'antebrazos', shortLabel: 'Antebrazos', side: 'right', y: 174, ax: 263, ay: 186 },
      { key: 'pantorrillas', shortLabel: 'Pantorrilla', side: 'right', y: 328, ax: 207, ay: 340 }
    ]
  },
  back: {
    defaultMuscle: 'espalda',
    muscles: [
      {
        key: 'trapecio',
        paths: pairPaths([
          'M178.6 53.5 C167.2 58.2, 150.2 65.2, 136.5 72.5 C146.5 81.5, 156.8 95.5, 165.8 114.5 C170.5 125.2, 174.8 134.8, 178.6 141.5 Z'
        ]),
        fibers: pairPaths([
          'M177.2 70.5 C165.5 73.8, 153.5 76.2, 143.5 76.5',
          'M177.5 91.5 C168.5 92.2, 159.5 90.8, 152 87.8'
        ])
      },
      {
        key: 'hombros',
        paths: pairPaths([
          'M135.2 73.5 C120.8 75.2, 108.2 86.2, 109.2 104.2 C112.8 109.2, 121.8 106.2, 129.2 97.5 C134.5 90.2, 137.8 79.5, 135.2 73.5 Z'
        ]),
        fibers: pairPaths([
          'M130.5 79.5 C122.2 86.5, 117.8 95.5, 117.5 104'
        ])
      },
      {
        key: 'espalda',
        paths: pairPaths([
          // Redondo mayor + dorsal ancho en V (cobra lats)
          'M132.5 96.5 C141.5 91.5, 152.5 99.8, 161.5 117.5 C166.8 130.5, 168.2 148.5, 164.2 167.5 C154.5 164.8, 145.5 153.5, 139.8 137.5 C133.8 120.5, 129.2 106.2, 132.5 96.5 Z'
        ]),
        fibers: pairPaths([
          'M135.5 109.5 C144.8 118.5, 154.2 131.5, 161.5 147.5',
          'M139.2 127.5 C147.2 136.5, 155.2 148.5, 161.5 160.5'
        ])
      },
      {
        key: 'triceps',
        paths: pairPaths([
          // Cabeza lateral + cabeza larga del tríceps (herradura)
          'M126.5 108.5 C118.5 111.5, 110.5 118.5, 106.5 129.5 C101.8 141.5, 102.5 154.5, 106.5 160.5 C110.2 161.5, 113.5 155.5, 115.2 144.5 C117.2 132.5, 122.2 119.5, 126.5 108.5 Z',
          'M128.2 111.5 C124.2 121.5, 120.5 133.5, 118.5 146.5 C117.5 155.5, 119.8 161.5, 123.5 160.5 C128.2 152.5, 131.2 137.5, 131.2 121.5 C130.8 116.5, 129.8 113.2, 128.2 111.5 Z'
        ]),
        fibers: pairPaths([
          'M117.2 121.5 L112.5 148.5'
        ])
      },
      {
        key: 'antebrazos',
        paths: pairPaths([
          'M103.5 160.5 C94.2 166.5, 86.8 184.5, 83.4 211.5 C85.4 213.2, 87.8 212.5, 89.8 207.5 C95.4 191.5, 101.4 176.5, 105.8 164.5 C105.8 161.2, 104.8 159.8, 103.5 160.5 Z',
          'M108.4 164.5 C103.8 176.5, 97.6 192.5, 91.2 211.8 C93.2 213.5, 95.8 212.8, 98.4 207.8 C106.2 193.5, 112.8 179.5, 115.4 167.8 C114.2 164.2, 111.2 163.2, 108.4 164.5 Z'
        ]),
        fibers: pairPaths([
          'M100.5 170.5 L87.5 206.5',
          'M110.5 171.5 L95.5 207.5'
        ])
      },
      {
        key: 'lumbar',
        paths: pairPaths([
          'M167.8 143.5 C172.8 143.5, 176.8 147.2, 178.4 152.5 L178.4 193.5 C169.2 193.5, 158.2 188.2, 155.2 178.5 C153.5 168.5, 161.2 152.5, 167.8 143.5 Z'
        ]),
        fibers: pairPaths([
          'M170.5 151 L168.8 188'
        ])
      },
      {
        key: 'gluteos',
        paths: pairPaths([
          'M146.5 193.5 C157.5 191.5, 170.5 196.8, 178.6 204.2 L178.6 241.5 C165.5 248.5, 144.8 243.5, 138.2 227.5 C134.2 215.5, 138.8 199.2, 146.5 193.5 Z'
        ]),
        fibers: pairPaths([
          'M143.5 210.5 C153.5 207.5, 165.5 211.5, 174.5 220.5'
        ])
      },
      {
        key: 'isquiotibiales',
        paths: pairPaths([
          'M138.8 244.5 C130.5 262.5, 130.5 285.5, 136.2 306.5 C140.5 306.5, 145.5 298.5, 148.2 280.5 C150.2 265.5, 150.2 251.5, 146.8 244.5 Z',
          'M151.8 245.5 C151.8 263.5, 150.5 285.5, 148.8 305.5 C153.8 305.5, 159.2 294.5, 167.2 264.5 L170.2 245.5 C163.8 246.8, 157.2 246.8, 151.8 245.5 Z'
        ]),
        fibers: pairPaths([
          'M141.5 255 L139.8 296',
          'M159.5 255 L154.8 296'
        ])
      },
      {
        key: 'pantorrillas',
        paths: pairPaths([
          'M133.2 315.5 C127.2 327.5, 127.2 344.5, 133.5 359.5 C137.2 359.5, 140.2 348.5, 141.2 331.5 L140 315.5 Z',
          'M143.5 315.5 L143.2 332.5 C143.5 349.5, 146.5 361.2, 150.2 359.5 C156.8 345.5, 156.8 328.5, 151.2 315.5 Z'
        ]),
        fibers: []
      }
    ],
    callouts: [
      { key: 'trapecio', shortLabel: 'Trapecio', side: 'left', y: 28, ax: 162, ay: 82 },
      { key: 'espalda', shortLabel: 'Espalda', side: 'left', y: 96, ax: 147, ay: 128 },
      { key: 'lumbar', shortLabel: 'Lumbar', side: 'left', y: 158, ax: 168, ay: 170 },
      { key: 'gluteos', shortLabel: 'Glúteos', side: 'left', y: 256, ax: 156, ay: 222 },
      { key: 'hombros', shortLabel: 'Hombros', side: 'right', y: 32, ax: 239, ay: 93 },
      { key: 'triceps', shortLabel: 'Tríceps', side: 'right', y: 114, ax: 247, ay: 136 },
      { key: 'antebrazos', shortLabel: 'Antebrazos', side: 'right', y: 172, ax: 263, ay: 186 },
      { key: 'isquiotibiales', shortLabel: 'Isquios', side: 'right', y: 268, ax: 211, ay: 276 },
      { key: 'pantorrillas', shortLabel: 'Pantorrilla', side: 'right', y: 328, ax: 214, ay: 336 }
    ]
  }
};

function getRecoveryStateClass(pct) {
  if (pct < 40) return 'is-low';
  if (pct < 80) return 'is-mid';
  return 'is-ready';
}

function getRecoveryStateWord(pct) {
  if (pct < 40) return 'En reposo';
  if (pct < 80) return 'Fatiga media';
  return 'Óptimo';
}

function getMuscleVolGradId(stCls) {
  if (stCls === 'is-low') return 'fw-musc-low-vol';
  if (stCls === 'is-mid') return 'fw-musc-mid-vol';
  return 'fw-musc-ready-vol';
}

function formatElapsedWorkoutLabel(hoursElapsed) {
  if (!Number.isFinite(hoursElapsed) || hoursElapsed < 0) return 'Sin fatiga reciente';
  if (hoursElapsed < 1) return 'Hace menos de 1 hora';
  if (hoursElapsed < 48) {
    const h = Math.max(1, Math.round(hoursElapsed));
    return `Hace ${h} ${h === 1 ? 'hora' : 'horas'}`;
  }
  const d = Math.max(2, Math.round(hoursElapsed / 24));
  return `Hace ${d} días`;
}

function formatCompactElapsedAgo(hoursElapsed) {
  if (!Number.isFinite(hoursElapsed) || hoursElapsed < 0) return 'sin registro';
  if (hoursElapsed < 1) return 'hace < 1h';
  if (hoursElapsed < 72) {
    return `hace ${Math.max(1, Math.round(hoursElapsed))}h`;
  }
  const d = Math.max(3, Math.round(hoursElapsed / 24));
  return `hace ${d} días`;
}

function pickDefaultVisibleMuscle(viewCfg, itemsByKey) {
  const visibleKeys = viewCfg.muscles.map((m) => m.key);
  let mostFatiguedKey = '';
  let lowestPct = 100;
  for (const k of visibleKeys) {
    const it = itemsByKey.get(k);
    if (it && it.pct < lowestPct) {
      lowestPct = it.pct;
      mostFatiguedKey = k;
    }
  }
  if (mostFatiguedKey) return mostFatiguedKey;
  return viewCfg.defaultMuscle || visibleKeys[0] || 'pecho';
}

function renderRecoveryInspectionCard(detailEl, selItem) {
  if (!detailEl || !selItem) return;
  const stCls = getRecoveryStateClass(selItem.pct);
  const stateWord = getRecoveryStateWord(selItem.pct);
  const checkSvg = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
  const clockSvg = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>';

  let readinessHtml = '';
  if (selItem.pct >= 80) {
    readinessHtml = `${checkSvg}<span>Listo para entrenar</span>`;
  } else if (selItem.pct >= 40) {
    const remTxt = selItem.sub && selItem.sub !== 'Listo' ? ` · ${escapeHtml(selItem.sub.toLowerCase())}` : '';
    readinessHtml = `${clockSvg}<span>En recuperación${remTxt}</span>`;
  } else {
    const remTxt = selItem.sub && selItem.sub !== 'Listo' ? ` · ${escapeHtml(selItem.sub.toLowerCase())}` : '';
    readinessHtml = `${clockSvg}<span>En reposo${remTxt}</span>`;
  }

  let cardBox = detailEl.querySelector('.rmi-card');
  const isFirstMount = !cardBox;
  if (isFirstMount) {
    detailEl.innerHTML = `
      <div class="rmi-card ${stCls}">
        <div class="rmi-head">
          <div class="rmi-title-wrap">
            <strong class="rmi-title"></strong>
            <span class="rmi-sep" aria-hidden="true">·</span>
            <span class="rmi-state-label"></span>
          </div>
          <strong class="rmi-pct"></strong>
        </div>
        <div class="rmi-bar-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${selItem.pct}">
          <div class="rmi-bar-fill" style="width:0%">
            <span class="rmi-bar-dot" aria-hidden="true"></span>
          </div>
        </div>
        <div class="rmi-foot">
          <span class="rmi-last"></span>
          <span class="rmi-ready"></span>
        </div>
      </div>
    `;
    cardBox = detailEl.querySelector('.rmi-card');
  }

  cardBox.className = `rmi-card ${stCls}`;
  const titleEl = cardBox.querySelector('.rmi-title');
  const stateLblEl = cardBox.querySelector('.rmi-state-label');
  const pctEl = cardBox.querySelector('.rmi-pct');
  const trackEl = cardBox.querySelector('.rmi-bar-track');
  const fillEl = cardBox.querySelector('.rmi-bar-fill');
  const lastEl = cardBox.querySelector('.rmi-last');
  const readyEl = cardBox.querySelector('.rmi-ready');

  if (titleEl) titleEl.textContent = selItem.label;
  if (stateLblEl) stateLblEl.textContent = `${selItem.pct}% ${stateWord}`;
  if (pctEl) pctEl.textContent = `${selItem.pct}%`;
  if (trackEl) {
    trackEl.setAttribute('aria-valuenow', String(selItem.pct));
    trackEl.setAttribute('aria-label', `${selItem.label}: ${selItem.pct}% (${stateWord})`);
  }
  if (fillEl) {
    const visualPct = selItem.pct <= 0 ? 0 : Math.max(4, selItem.pct);
    if (isFirstMount) {
      requestAnimationFrame(() => {
        fillEl.style.width = `${visualPct}%`;
      });
    } else {
      fillEl.style.width = `${visualPct}%`;
    }
    fillEl.classList.toggle('is-zero', selItem.pct <= 0);
  }
  if (lastEl) lastEl.textContent = `Último entreno: ${selItem.compactAgo}`;
  if (readyEl) readyEl.innerHTML = readinessHtml;
}

export function renderMuscleRecoveryCard(options = {}) {
  const selectionOnly = Boolean(options && options.selectionOnly);
  const listEl = document.getElementById('recovery-list');
  const mapEl = document.getElementById('recovery-map');
  const detailEl = document.getElementById('recovery-map-detail');
  const subEl = document.getElementById('recovery-subtitle');
  const pillEl = document.getElementById('recovery-ready-pill');
  const toggleBtn = document.getElementById('btn-recovery-toggle');
  if (!listEl && !mapEl) return;

  const nowMs = Date.now();
  const lastTsByMuscle = new Map();
  let latestAnyWorkoutTs = 0;
  for (const ses of state.sessions) {
    const ts = getSessionTimestampMs(ses);
    let hasSetsInSession = false;
    for (const en of ses.entries) {
      if (!en.sets || !en.sets.length) continue;
      hasSetsInSession = true;
      const mKey = resolveEntryMuscleKey(en);
      if (!RECOVERY_MUSCLE_KEYS.includes(mKey)) continue;
      const prev = lastTsByMuscle.get(mKey) || 0;
      if (ts > prev) lastTsByMuscle.set(mKey, ts);
    }
    if (hasSetsInSession && ts > latestAnyWorkoutTs) latestAnyWorkoutTs = ts;
  }

  if (subEl) {
    if (latestAnyWorkoutTs > 0) {
      const globalHours = Math.max(0, (nowMs - latestAnyWorkoutTs) / 3600000);
      if (globalHours < 1) subEl.textContent = 'Último entrenamiento hace menos de 1 hora';
      else if (globalHours < 48) {
        const h = Math.max(1, Math.round(globalHours));
        subEl.textContent = `Último entrenamiento hace ${h} ${h === 1 ? 'hora' : 'horas'}`;
      } else {
        const d = Math.max(2, Math.round(globalHours / 24));
        subEl.textContent = `Último entrenamiento hace ${d} días`;
      }
    } else {
      subEl.textContent = 'Basado en tus últimas sesiones';
    }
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
        hoursElapsed: null,
        compactAgo: 'sin registro',
        lastTrainedText: `Sin fatiga reciente (${windowHours} h)`
      };
      itemsByKey.set(key, obj);
      return obj;
    }
    const hoursElapsed = Math.max(0, (nowMs - lastTs) / 3600000);
    const pct = clamp(Math.round((hoursElapsed / windowHours) * 100), 0, 100);
    const remainingHours = Math.max(0, windowHours - hoursElapsed);
    let sub = 'Listo';
    if (pct < 100) {
      if (remainingHours < 1) sub = 'Falta < 1h';
      else sub = `Faltan ${Math.ceil(remainingHours)}h`;
    }
    const obj = {
      key,
      label: MUSCLE_LABELS[key] || key,
      pct,
      sub,
      windowHours,
      hoursElapsed,
      compactAgo: formatCompactElapsedAgo(hoursElapsed),
      lastTrainedText: `${formatElapsedWorkoutLabel(hoursElapsed)} · ventana ${windowHours} h`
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
  if (pillEl) pillEl.textContent = `${readyCount}/${items.length} listos`;

  // Sincronizar selector Frente / Espalda
  document.querySelectorAll('#recovery-body-switch [data-body-view]').forEach((btn) => {
    const isAct = btn.dataset.bodyView === activeRecoveryBodyView;
    btn.classList.toggle('is-active', isAct);
    btn.setAttribute('aria-selected', String(isAct));
  });

  // Asegurar selección fija siempre activa en la vista actual
  const viewCfg = BODY_VIEWS_DATA[activeRecoveryBodyView] || BODY_VIEWS_DATA.front;
  const visibleKeys = new Set(viewCfg.muscles.map((m) => m.key));
  if (!selectedRecoveryMuscleKey || !visibleKeys.has(selectedRecoveryMuscleKey)) {
    selectedRecoveryMuscleKey = pickDefaultVisibleMuscle(viewCfg, itemsByKey);
  }

  // Renderizar mapa corporal SVG anatómico multicapa (v4.0.0)
  if (mapEl) {
    const canUpdateInPlace = selectionOnly
      && lastRenderedBodyView === activeRecoveryBodyView
      && Boolean(mapEl.querySelector('.recovery-body-svg'));

    if (canUpdateInPlace) {
      mapEl.classList.add('has-selection');
      mapEl.querySelectorAll('.body-muscle[data-muscle]').forEach((el) => {
        el.classList.toggle('is-selected', el.dataset.muscle === selectedRecoveryMuscleKey);
      });
      mapEl.querySelectorAll('.body-label[data-muscle]').forEach((el) => {
        const isSel = el.dataset.muscle === selectedRecoveryMuscleKey;
        el.classList.toggle('is-selected', isSel);
        el.setAttribute('aria-pressed', String(isSel));
      });
      mapEl.querySelectorAll('.body-leader[data-leader-for]').forEach((el) => {
        el.classList.toggle('is-selected', el.dataset.leaderFor === selectedRecoveryMuscleKey);
      });
      mapEl.querySelectorAll('.body-anchor[data-anchor-for]').forEach((el) => {
        el.classList.toggle('is-selected', el.dataset.anchorFor === selectedRecoveryMuscleKey);
      });
      mapEl.querySelectorAll('.body-anchor-halo[data-halo-for]').forEach((el) => {
        el.classList.toggle('is-selected', el.dataset.haloFor === selectedRecoveryMuscleKey);
      });
    } else {
      const viewSwitched = lastRenderedBodyView !== '' && lastRenderedBodyView !== activeRecoveryBodyView;
      lastRenderedBodyView = activeRecoveryBodyView;
      mapEl.classList.add('has-selection');

      // Capa inferior de hitboxes ampliadas (+12px) para selección cómoda con dedos grandes sin invadir vientres vecinos
      const hitboxesSvg = viewCfg.muscles.map((m) => (
        `<path class="body-muscle-hit" data-muscle="${escapeHtml(m.key)}" d="${m.paths.join(' ')}"/>`
      )).join('');

      const musclesSvg = viewCfg.muscles.map((m) => {
        const it = itemsByKey.get(m.key) || { label: m.key, pct: 100, sub: 'Listo' };
        const stCls = getRecoveryStateClass(it.pct);
        const isSel = selectedRecoveryMuscleKey === m.key;
        const selCls = isSel ? ' is-selected' : '';
        const volGradId = getMuscleVolGradId(stCls);
        const belliesHtml = m.paths.map((d) => (
          `<path class="body-muscle-belly" d="${d}"/><path class="body-muscle-sheen" fill="url(#${volGradId})" d="${d}"/>`
        )).join('');
        const fibersHtml = (m.fibers || []).map((d) => (
          `<path class="body-muscle-fiber" d="${d}"/>`
        )).join('');
        return `
          <g class="body-muscle ${stCls}${selCls}" data-muscle="${escapeHtml(m.key)}">
            <title>${escapeHtml(it.label)}: ${it.pct}% (${escapeHtml(it.sub)})</title>
            ${belliesHtml}
            ${fibersHtml}
          </g>
        `;
      }).join('');

      const pillW = 92;
      const pillH = 22;
      const calloutsSvg = viewCfg.callouts.map((c) => {
        const it = itemsByKey.get(c.key) || { label: c.shortLabel, pct: 100, sub: 'Listo' };
        const stCls = getRecoveryStateClass(it.pct);
        const isSel = selectedRecoveryMuscleKey === c.key;
        const selCls = isSel ? ' is-selected' : '';
        const pillX = c.side === 'left' ? 2 : 266;
        const lineX = c.side === 'left' ? pillX + pillW : pillX;
        const lineY = c.y + pillH / 2;
        return `
          <line class="body-leader ${stCls}${selCls}" data-leader-for="${escapeHtml(c.key)}" x1="${lineX}" y1="${lineY.toFixed(1)}" x2="${c.ax}" y2="${c.ay}"/>
          <circle class="body-anchor-halo ${stCls}${selCls}" data-halo-for="${escapeHtml(c.key)}" cx="${c.ax}" cy="${c.ay}" r="5.6"/>
          <circle class="body-anchor ${stCls}${selCls}" data-anchor-for="${escapeHtml(c.key)}" cx="${c.ax}" cy="${c.ay}" r="2.5"/>
          <g class="body-label ${stCls}${selCls}" data-muscle="${escapeHtml(c.key)}" role="button" tabindex="0" aria-pressed="${isSel}" aria-label="${escapeHtml(it.label)}: ${it.pct}% (${escapeHtml(it.sub)})">
            <rect class="body-label-hit" x="${c.side === 'left' ? 0 : pillX - 4}" y="${c.y - 5}" width="${pillW + 6}" height="${pillH + 10}" rx="14" ry="14"/>
            <rect class="body-label-bg" x="${pillX}" y="${c.y}" width="${pillW}" height="${pillH}" rx="11" ry="11"/>
            <text x="${(pillX + pillW / 2).toFixed(1)}" y="${(c.y + 14.3).toFixed(1)}" text-anchor="middle">${escapeHtml(c.shortLabel)} <tspan class="body-label-pct">${it.pct}%</tspan></text>
          </g>
        `;
      }).join('');

      mapEl.innerHTML = `
        <svg class="recovery-body-svg${viewSwitched ? ' is-view-entering' : ''}" viewBox="0 0 360 392" role="img" aria-label="Mapa anatómico de recuperación muscular (${activeRecoveryBodyView === 'back' ? 'Espalda' : 'Frente'})">
          ${BODY_SVG_DEFS}
          ${buildBodySilhouetteSvg(activeRecoveryBodyView === 'back')}
          <g class="body-hitboxes-layer">${hitboxesSvg}</g>
          <g class="body-muscles-group">${musclesSvg}</g>
          <g class="body-callouts-group">${calloutsSvg}</g>
        </svg>
      `;
    }
  }

  if (detailEl) {
    const selItem = itemsByKey.get(selectedRecoveryMuscleKey) || items[0];
    renderRecoveryInspectionCard(detailEl, selItem);
  }

  if (toggleBtn) {
    toggleBtn.hidden = false;
    toggleBtn.textContent = recoveryShowAll ? 'Ocultar los 13 músculos' : 'Ver los 13 músculos';
  }
  if (listEl) {
    listEl.hidden = !recoveryShowAll;
    listEl.innerHTML = items.map((it) => {
      const stateCls = getRecoveryStateClass(it.pct);
      const isSel = selectedRecoveryMuscleKey === it.key;
      const shortSub = it.pct >= 100
        ? 'Listo'
        : (it.sub.startsWith('Falta <') ? '< 1 h' : it.sub.replace('Faltan ', ''));
      return `
        <div class="recovery-tile ${stateCls}${isSel ? ' is-selected' : ''}" data-muscle="${escapeHtml(it.key)}" role="button" tabindex="0">
          <div class="recovery-tile-top">
            <span class="recovery-dot ${stateCls}" aria-hidden="true"></span>
            <span class="recovery-pct ${stateCls}">${it.pct}%</span>
          </div>
          <span class="recovery-tile-name">${escapeHtml(it.label)}</span>
          <div class="recovery-track">
            <div class="recovery-fill ${stateCls}" style="width:${it.pct}%"></div>
          </div>
          <span class="recovery-tile-sub">${escapeHtml(shortSub)}</span>
        </div>
      `;
    }).join('');
  }
}


export async function loadProgressPhotos() {
  try {
    setProgressPhotosCache(await getAllProgressPhotos());
  } catch (_err) {
    setProgressPhotosCache([]);
  }
  if (document.getElementById('photos-grid')) renderPhotosSection();
  const homeCountEl = document.getElementById('home-photos-count');
  if (homeCountEl) {
    const total = progressPhotosCache.length;
    homeCountEl.textContent = `${total} ${total === 1 ? 'foto guardada' : 'fotos guardadas'}`;
  }
}

export function renderPhotosSection() {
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

export function openPhotoUploadModal() {
  setPendingPhotoDataUrl('');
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

export function openPhotoViewerModal(photoId) {
  const photo = progressPhotosCache.find((p) => p.id === photoId);
  if (!photo) return;
  setActiveViewerPhotoId(photo.id);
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

export function populateCompareSelects(resetDefaults = true) {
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

export function renderPhotoCompareContent() {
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

export function openPhotoCompareModal() {
  if (progressPhotosCache.length < 2) return;
  populateCompareSelects(true);
  renderPhotoCompareContent();
  openDialog('modal-photo-compare');
}

export function setProgressSubTab(tabName) {
  const valid = ['fuerza', 'cuerpo', 'energia'];
  setActiveProgressTab(valid.includes(tabName) ? tabName : 'fuerza');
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

export function renderProgressView() {
  setProgressSubTab(activeProgressTab);
  document.getElementById('metric-weight').classList.toggle('is-active', progressMetric === 'weight');
  document.getElementById('metric-weight').setAttribute('aria-pressed', String(progressMetric === 'weight'));
  document.getElementById('metric-volume').classList.toggle('is-active', progressMetric === 'volume');
  document.getElementById('metric-volume').setAttribute('aria-pressed', String(progressMetric === 'volume'));
  document.getElementById('volume-note').hidden = progressMetric !== 'volume';

  getExerciseSelectOptions('');
  if (selectedProgressExerciseId !== progressHistoryModeExerciseId) {
    progressHistoryMode = null;
    progressHistoryModeExerciseId = selectedProgressExerciseId;
  }
  const { points, prs, isMixed, effectiveMode } = getExerciseHistoryData(selectedProgressExerciseId, progressHistoryMode);
  const modeSwitch = document.getElementById('chart-mode-switch');
  if (modeSwitch) {
    modeSwitch.hidden = !isMixed;
    if (isMixed) {
      modeSwitch.querySelectorAll('[data-chart-mode]').forEach((btn) => {
        const isAct = btn.dataset.chartMode === effectiveMode;
        btn.classList.toggle('is-active', isAct);
        btn.setAttribute('aria-pressed', String(isAct));
      });
    }
  }
  renderProgressChart(points, effectiveMode === 'unilateral');
  renderPrCard(prs);
  renderWeeklyEnergyCard();
  renderMuscleRecoveryCard();
  renderPhotosSection();
  renderHistoryList();
}

export function renderHistoryList() {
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

  const allGroupedDays = Array.from(dayMap.values()).sort((a, b) => b.date.localeCompare(a.date));

  // Poblar selector dinámico de mes en Sesiones recientes
  const filterSel = document.getElementById('history-month-filter');
  if (filterSel) {
    const monthsSet = new Set(allGroupedDays.map((d) => d.date.slice(0, 7)));
    const monthsSorted = Array.from(monthsSet).sort((a, b) => b.localeCompare(a));
    const options = [
      '<option value="recent">Recientes</option>',
      ...monthsSorted.map((mk) => {
        const [yy, mm] = mk.split('-').map(Number);
        const mLbl = MONTHS_SHORT_ES[(mm || 1) - 1] || '';
        const cap = mLbl ? `${mLbl.charAt(0).toUpperCase()}${mLbl.slice(1)} ${yy}` : mk;
        return `<option value="${mk}">${escapeHtml(cap)}</option>`;
      }),
      '<option value="all">Todos</option>'
    ];
    filterSel.innerHTML = options.join('');
    if (historyMonthFilter !== 'recent' && historyMonthFilter !== 'all' && !monthsSet.has(historyMonthFilter)) {
      historyMonthFilter = 'recent';
    }
    filterSel.value = historyMonthFilter;
    syncCustomSelect(filterSel);
  }

  const groupedDays = (historyMonthFilter !== 'recent' && historyMonthFilter !== 'all')
    ? allGroupedDays.filter((d) => d.date.slice(0, 7) === historyMonthFilter)
    : allGroupedDays;

  countEl.textContent = String(groupedDays.length);
  if (!groupedDays.length) {
    moreBtn.hidden = true;
    listEl.innerHTML = '<div class="empty-state"><strong>Sin sesiones guardadas</strong>Cuando guardes un entrenamiento aparecerá aquí.</div>';
    return;
  }

  const slice = historyMonthFilter === 'all' ? groupedDays : groupedDays.slice(0, historyLimit);
  moreBtn.hidden = historyMonthFilter === 'all' || groupedDays.length <= historyLimit;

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
      const gName = resolveGroupName(en.groupId, en.groupName);
      const gKey = (en.groupId && getGroupById(en.groupId)) ? en.groupId : normalizeText(gName);
      let gBucket = groupBuckets.get(gKey);
      if (!gBucket) {
        gBucket = { groupName: gName, exMap: new Map(), setsCount: 0 };
        groupBuckets.set(gKey, gBucket);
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

    const groupNames = Array.from(groupBuckets.values()).map((gb) => gb.groupName);
    const groupsDetailHtml = Array.from(groupBuckets.values()).map((gb) => {
      const exRows = Array.from(gb.exMap.values()).map((exAgg) => {
        const detail = renderExerciseSetsDetailHtml(exAgg.sets);
        if (detail.isUnilateral) {
          return `<li class="is-unilateral"><div class="history-entry-uni-head"><strong>${escapeHtml(exAgg.exerciseName)}</strong></div>${detail.html}${renderSetNotesHtml(exAgg.sets)}</li>`;
        }
        return `<li><div class="history-entry-main"><strong>${escapeHtml(exAgg.exerciseName)}</strong><span>${detail.html}</span></div>${renderSetNotesHtml(exAgg.sets)}</li>`;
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
            <p class="history-summary-line">${totalUniqueExercises} ejer · ${totalSets} ${totalSets === 1 ? 'serie' : 'series'} · ${formatVolume(totalVolKg)}</p>
          </div>
          <div class="card-corner-actions">
            <button type="button" class="icon-btn-tiny" data-action="edit-day" data-day-date="${escapeHtml(dayObj.date)}" aria-label="Editar día" title="Editar">${icon('edit', 16)}</button>
            <button type="button" class="icon-btn-tiny danger" data-action="delete-day" data-day-date="${escapeHtml(dayObj.date)}" aria-label="Borrar día" title="Borrar">${icon('trash', 16)}</button>
          </div>
        </div>
        <details class="history-details">
          <summary class="history-detail-trigger">
            <span>Ver detalle</span>
            <svg class="history-detail-chevron" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
          </summary>
          <div class="history-groups-stack">${groupsDetailHtml}</div>
        </details>
      </article>
    `;
  }

  listEl.innerHTML = html;
}

export function mapSetToEditable(st) {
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

export function openEditDayModal(dateStr) {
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
  setEditingSessionCopy({
    mode: 'day',
    id: daySessions[0].id,
    sessionIds: daySessions.map((s) => s.id),
    originalDate: dateStr,
    date: dateStr,
    createdAt: daySessions[0].createdAt,
    completed: daySessions.some((s) => s.completed === true) || Boolean(state.completedWorkoutDates?.[dateStr]),
    entries: mergedEntries
  });
  document.getElementById('modal-session-title').textContent = 'Editar día';
  document.getElementById('edit-session-id').value = daySessions[0].id;
  document.getElementById('edit-session-date').value = dateStr;
  renderEditSessionEntries();
  openDialog('modal-session');
}

export function openEditSessionModal(sessionId) {
  const ses = state.sessions.find((s) => s.id === sessionId);
  if (!ses) return;
  setEditingSessionCopy({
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
  });
  document.getElementById('modal-session-title').textContent = 'Editar sesión';
  document.getElementById('edit-session-id').value = ses.id;
  document.getElementById('edit-session-date').value = ses.date;
  renderEditSessionEntries();
  openDialog('modal-session');
}

export function renderEditSessionEntries() {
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
              <div class="edit-uni-grid uni-side-left">
                <span class="uni-side-pill is-left">Izq</span>
                <input type="number" inputmode="decimal" step="0.5" min="0" class="input input-num" data-edit-field="weightLeftDisplay" data-eidx="${eIdx}" data-sidx="${sIdx}" value="${escapeHtml(st.weightLeftDisplay)}" placeholder="0">
                <input type="number" inputmode="numeric" step="1" min="0" data-int class="input input-num" data-edit-field="repsLeft" data-eidx="${eIdx}" data-sidx="${sIdx}" value="${escapeHtml(st.repsLeft)}" placeholder="0">
                <input type="number" inputmode="numeric" step="1" min="0" data-int class="input input-num" data-edit-field="rirLeft" data-eidx="${eIdx}" data-sidx="${sIdx}" value="${escapeHtml(st.rirLeft)}" placeholder="0">
              </div>
              <div class="edit-uni-grid uni-side-right">
                <span class="uni-side-pill is-right">Der</span>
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


export function bindProgressEvents() {
  // --- Progreso ---
  document.querySelectorAll('[data-prog-tab]').forEach((btn) => {
    btn.addEventListener('click', () => setProgressSubTab(btn.dataset.progTab));
  });
  document.getElementById('progress-exercise-select').addEventListener('change', (e) => {
    setSelectedProgressExerciseId(e.target.value);
    progressHistoryMode = null;
    progressHistoryModeExerciseId = e.target.value;
    setProgressSideFilter('both');
    renderProgressView();
  });
  const chartModeSwitch = document.getElementById('chart-mode-switch');
  if (chartModeSwitch) {
    chartModeSwitch.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-chart-mode]');
      if (!btn) return;
      const nextMode = btn.dataset.chartMode;
      if (['unilateral', 'bilateral'].includes(nextMode) && nextMode !== progressHistoryMode) {
        progressHistoryMode = nextMode;
        progressHistoryModeExerciseId = selectedProgressExerciseId;
        setProgressSideFilter('both');
        renderProgressView();
      }
    });
  }
  const kpiUniEl = document.getElementById('chart-kpi-uni');
  if (kpiUniEl) {
    kpiUniEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-chart-side-toggle]');
      if (!btn) return;
      const clicked = btn.dataset.chartSideToggle;
      if (clicked !== 'left' && clicked !== 'right') return;
      const nextSide = progressSideFilter === clicked ? 'both' : clicked;
      setProgressSideFilter(nextSide);
      renderProgressView();
    });
  }
  document.getElementById('metric-weight').addEventListener('click', () => { setProgressMetric('weight'); renderProgressView(); });
  document.getElementById('metric-volume').addEventListener('click', () => { setProgressMetric('volume'); renderProgressView(); });
  document.getElementById('pr-card').addEventListener('click', (e) => {
    if (e.target.closest('#btn-1rm-help')) open1RMHelpModal();
  });
  document.getElementById('btn-1rm-help-ok')?.addEventListener('click', () => {
    closeDialog(document.getElementById('modal-1rm-help'));
  });
  document.getElementById('history-month-filter')?.addEventListener('change', (e) => {
    historyMonthFilter = e.target.value || 'recent';
    setHistoryLimit(HISTORY_PAGE_SIZE);
    renderHistoryList();
  });

  // Energía semanal (selector de semana y tooltip al tocar barras)
  const energyWeekScroller = document.querySelector('.energy-week-selector');
  const energyWeekWrap = document.getElementById('energy-week-scroll-wrap');
  const syncEnergyWeekFade = () => {
    if (!energyWeekScroller || !energyWeekWrap) return;
    const atEnd = energyWeekScroller.scrollLeft + energyWeekScroller.clientWidth >= energyWeekScroller.scrollWidth - 4;
    energyWeekWrap.classList.toggle('is-scrolled-end', atEnd);
  };
  if (energyWeekScroller) {
    energyWeekScroller.addEventListener('scroll', syncEnergyWeekFade, { passive: true });
    requestAnimationFrame(syncEnergyWeekFade);
  }
  document.querySelectorAll('[data-energy-week]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setEnergyWeekOffset(Number(btn.dataset.energyWeek) || 0);
      setSelectedEnergyDayIdx(null);
      renderWeeklyEnergyCard();
      if (typeof btn.scrollIntoView === 'function') {
        btn.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
      }
      setTimeout(syncEnergyWeekFade, 220);
    });
  });
  document.getElementById('energy-chart').addEventListener('click', (e) => {
    const hit = e.target.closest('[data-energy-day]');
    if (!hit) return;
    const idx = Number(hit.dataset.energyDay);
    setSelectedEnergyDayIdx(selectedEnergyDayIdx === idx ? null : idx);
    renderWeeklyEnergyCard();
  });

  // Recuperación muscular: mapa corporal interactivo Frente / Espalda, expandir / contraer y ayuda ?
  document.getElementById('recovery-body-switch')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-body-view]');
    if (!btn) return;
    const nextView = btn.dataset.bodyView === 'back' ? 'back' : 'front';
    if (nextView === activeRecoveryBodyView) return;
    activeRecoveryBodyView = nextView;
    const visibleOnNext = BODY_VIEWS_DATA[nextView].muscles.some((m) => m.key === selectedRecoveryMuscleKey);
    if (!visibleOnNext) selectedRecoveryMuscleKey = '';
    renderMuscleRecoveryCard();
  });

  const triggerHapticMicroPulse = () => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(10);
      }
    } catch (_) { /* dispositivo sin vibración */ }
  };

  const handleMusclePick = (mKey, autoSwitchSide = false, withHaptic = false) => {
    if (!mKey) return false;
    let switchedSide = false;
    if (autoSwitchSide) {
      const inCurrent = BODY_VIEWS_DATA[activeRecoveryBodyView].muscles.some((m) => m.key === mKey);
      if (!inCurrent) {
        activeRecoveryBodyView = activeRecoveryBodyView === 'front' ? 'back' : 'front';
        switchedSide = true;
      }
    }
    if (selectedRecoveryMuscleKey === mKey && !switchedSide) return false;
    selectedRecoveryMuscleKey = mKey;
    renderMuscleRecoveryCard({ selectionOnly: !switchedSide });
    if (withHaptic) triggerHapticMicroPulse();
    return true;
  };

  const recMapEl = document.getElementById('recovery-map');
  if (recMapEl) {
    let activeScrubPointerId = null;
    let scrubHandledSelection = false;

    const resolveMuscleAtPoint = (clientX, clientY) => {
      if (!Number.isFinite(clientX) || !Number.isFinite(clientY)) return '';
      const hitEl = document.elementFromPoint(clientX, clientY);
      if (!hitEl || !recMapEl.contains(hitEl)) return '';
      const muscNode = hitEl.closest?.('[data-muscle]');
      return muscNode?.dataset?.muscle || '';
    };

    recMapEl.addEventListener('contextmenu', (e) => {
      if (e.target.closest('.recovery-body-svg')) e.preventDefault();
    });

    recMapEl.addEventListener('touchmove', (e) => {
      if (activeScrubPointerId !== null) e.preventDefault();
    }, { passive: false });

    recMapEl.addEventListener('pointerdown', (e) => {
      if (e.button && e.button !== 0) return;
      const svgEl = e.target.closest('.recovery-body-svg');
      if (!svgEl) return;
      activeScrubPointerId = e.pointerId;
      scrubHandledSelection = false;
      try { recMapEl.setPointerCapture(e.pointerId); } catch (_) { /* noop */ }
      const directKey = e.target.closest('[data-muscle]')?.dataset?.muscle || resolveMuscleAtPoint(e.clientX, e.clientY);
      if (directKey) {
        handleMusclePick(directKey, false, true);
        scrubHandledSelection = true;
      }
    });

    recMapEl.addEventListener('pointermove', (e) => {
      if (e.pointerId !== activeScrubPointerId) return;
      e.preventDefault();
      const hoveredKey = resolveMuscleAtPoint(e.clientX, e.clientY);
      if (hoveredKey && hoveredKey !== selectedRecoveryMuscleKey) {
        handleMusclePick(hoveredKey, false, true);
        scrubHandledSelection = true;
      }
    });

    const endBodyScrub = (e) => {
      if (e.pointerId !== activeScrubPointerId) return;
      activeScrubPointerId = null;
      setTimeout(() => { scrubHandledSelection = false; }, 60);
    };

    recMapEl.addEventListener('pointerup', endBodyScrub);
    recMapEl.addEventListener('pointercancel', endBodyScrub);
    recMapEl.addEventListener('lostpointercapture', endBodyScrub);

    recMapEl.addEventListener('click', (e) => {
      if (scrubHandledSelection) {
        scrubHandledSelection = false;
        return;
      }
      const target = e.target.closest('[data-muscle]');
      if (!target) return;
      handleMusclePick(target.dataset.muscle, false, false);
    });

    recMapEl.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const target = e.target.closest('[data-muscle]');
      if (!target) return;
      e.preventDefault();
      handleMusclePick(target.dataset.muscle, false, false);
    });
  }

  document.getElementById('recovery-list')?.addEventListener('click', (e) => {
    const tile = e.target.closest('[data-muscle]');
    if (!tile) return;
    handleMusclePick(tile.dataset.muscle, true);
  });

  document.getElementById('btn-recovery-toggle').addEventListener('click', () => {
    setRecoveryShowAll(!recoveryShowAll);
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
      setPendingPhotoDataUrl(await compressProgressPhotoFile(file));
      document.getElementById('photo-dropzone-empty').hidden = true;
      const prev = document.getElementById('photo-upload-preview');
      prev.src = pendingPhotoDataUrl;
      prev.hidden = false;
    } catch (_err) {
      setPendingPhotoDataUrl('');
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
      setProgressPhotosCache(await getAllProgressPhotos());
      setPendingPhotoDataUrl('');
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
        setProgressPhotosCache(progressPhotosCache.filter((p) => p.id !== targetId));
        setActiveViewerPhotoId(null);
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
    setHistoryLimit(historyLimit + HISTORY_PAGE_SIZE);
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
        reconcileWorkoutDateStatus(dayDate);
        saveState();
        hooks.syncWorkoutViews();
        showToast('Entrenamiento del día eliminado');
      }, 'Borrar');
    } else if (action === 'edit-session') {
      openEditSessionModal(btn.dataset.sesId);
    } else if (action === 'delete-session') {
      const sesId = btn.dataset.sesId;
      askConfirm('Borrar sesión', 'Esta sesión se eliminará del historial y calendario.', () => {
        const target = state.sessions.find((s) => s.id === sesId);
        state.sessions = state.sessions.filter((s) => s.id !== sesId);
        if (target) reconcileWorkoutDateStatus(target.date);
        saveState();
        hooks.syncWorkoutViews();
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

    setEditingSessionCopy(null);
    reconcileWorkoutDateStatus(editingSessionCopy.originalDate);
    reconcileWorkoutDateStatus(newDate);
    saveState();
    closeDialog(document.getElementById('modal-session'));
    hooks.syncWorkoutViews();
  });


}
