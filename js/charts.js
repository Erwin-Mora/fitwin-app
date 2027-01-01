/* FITWIN v4.0.0 - js/charts.js (Capa 4: gráficas SVG con curvas suaves y glow Lima Atlético, energía semanal y dashboard) */
import { LB_PER_KG, WEEKDAYS_MON_SHORT } from './constants.js';
import {
  toLocalISODate, parseISODate, getMondayWeekDates, formatDateLong, formatDateMedium,
  formatDateShort, fmtNum, escapeHtml, clamp, formatLiters,
  unitLabel, formatWeight
} from './utils.js';
import {
  state, progressMetric, progressSideFilter, energyWeekOffset, selectedEnergyDayIdx,
  computeSavedSetVolumeKg, computeUnilateralBalance, formatUnilateralBreakdown,
  computeDayNutritionTotals, isKcalGoalMet, getMealsForDate,
  getWorkoutProgressForDate, getTodayRoutineSessionInfo
} from './state.js';

export function renderHomeProgressRing(todayISO, now) {
  const trainProg = getWorkoutProgressForDate(todayISO);
  const kcalToday = computeDayNutritionTotals(todayISO).kcal;
  const goalKcal = state.nutritionGoal.kcal || 2400;
  const waterMl = Math.max(0, Number(state.waterByDate?.[todayISO]) || 0);
  const waterGoalMl = state.settings.waterGoalMl || 2500;
  const todayPlan = getTodayRoutineSessionInfo(now);
  const isRestDay = Boolean(todayPlan && todayPlan.isRest);
  const hasCardioToday = (state.cardioSessions || []).some((c) => c.date === todayISO);

  const foodRatio = clamp(kcalToday / goalKcal, 0, 1);
  const waterRatio = clamp(waterMl / waterGoalMl, 0, 1);
  const totalPct = isRestDay
    ? Math.round(clamp(foodRatio * 70 + waterRatio * 30, 0, 100))
    : Math.round(clamp(trainProg.ratio * 50 + foodRatio * 35 + waterRatio * 15, 0, 100));

  const circ = 2 * Math.PI * 50;
  const targetOffset = String(circ * (1 - totalPct / 100));
  const ring = document.getElementById('home-ring-fill');
  if (ring) {
    const homeView = document.getElementById('view-inicio');
    const shouldAnimateEntry = homeView?.dataset.justEntered === '1'
      && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (shouldAnimateEntry) {
      delete homeView.dataset.justEntered;
      ring.style.transition = 'none';
      ring.style.strokeDashoffset = String(circ);
      void ring.getBoundingClientRect();
      ring.style.transition = '';
      requestAnimationFrame(() => {
        ring.style.strokeDashoffset = targetOffset;
      });
    } else {
      ring.style.strokeDashoffset = targetOffset;
    }
  }
  const pctEl = document.getElementById('home-ring-pct');
  if (pctEl) pctEl.textContent = `${totalPct}%`;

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
  const msgEl = document.getElementById('home-ring-msg');
  if (msgEl) msgEl.textContent = ringMsg;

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
}

export function renderHomeWeekBars(todayISO) {
  const weekDates = getMondayWeekDates(todayISO);
  const scores = weekDates.map((iso) => {
    const sesSets = state.sessions
      .filter((s) => s.date === iso)
      .reduce((a, s) => a + s.entries.reduce((ea, e) => ea + e.sets.length, 0), 0);
    const mealsCount = getMealsForDate(iso).length;
    return { iso, total: sesSets + mealsCount * 2, sesSets, mealsCount };
  });
  const maxScore = Math.max(4, ...scores.map((x) => x.total));
  const weekTotalEntries = scores.reduce((a, x) => a + x.sesSets + x.mealsCount, 0);
  const totEl = document.getElementById('home-week-total');
  if (totEl) totEl.textContent = `${weekTotalEntries} ${weekTotalEntries === 1 ? 'registro' : 'registros'}`;
  const barsEl = document.getElementById('home-week-bars');
  if (!barsEl) return;

  barsEl.innerHTML = scores.map((s, i) => {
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
}
function computeCleanYAxis(values, segments = 3) {
  const nums = (Array.isArray(values) ? values : []).filter((v) => Number.isFinite(v));
  const rawMin = nums.length ? Math.min(...nums) : 0;
  const rawMax = nums.length ? Math.max(...nums) : 10;
  let lo = rawMin;
  let hi = rawMax;
  if (lo === hi) {
    const spread = Math.max(5, Math.ceil(hi * 0.15));
    lo = Math.max(0, lo - spread);
    hi += spread;
  } else {
    const pad = (hi - lo) * 0.12;
    lo = Math.max(0, lo - pad);
    hi += pad;
  }
  const rawStep = Math.max(1, (hi - lo) / segments);
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const norm = rawStep / mag;
  let niceBase = 10;
  if (norm <= 1) niceBase = 1;
  else if (norm <= 2) niceBase = 2;
  else if (norm <= 2.5) niceBase = 2.5;
  else if (norm <= 5) niceBase = 5;
  const step = Math.max(1, Math.round(niceBase * mag));
  let minVal = Math.floor(lo / step) * step;
  if (minVal < 0) minVal = 0;
  while (minVal + step * segments < rawMax) {
    if (minVal > 0) minVal = Math.max(0, minVal - step);
    else break;
  }
  const finalStep = Math.max(step, Math.ceil((rawMax - minVal) / (segments * step)) * step);
  const maxVal = minVal + finalStep * segments;
  const ticks = Array.from({ length: segments + 1 }, (_, i) => minVal + i * finalStep);
  return { minVal, maxVal, ticks };
}

function buildSmoothSvgPath(pts, xKey = 'x', yKey = 'y') {
  const n = Array.isArray(pts) ? pts.length : 0;
  if (n === 0) return '';
  if (n === 1) return `M ${pts[0][xKey].toFixed(1)} ${pts[0][yKey].toFixed(1)}`;
  if (n === 2) {
    return `M ${pts[0][xKey].toFixed(1)} ${pts[0][yKey].toFixed(1)} L ${pts[1][xKey].toFixed(1)} ${pts[1][yKey].toFixed(1)}`;
  }

  // Spline cúbico monótono de Fritsch-Carlson (curva suave sin sobreimpulsos artificiales)
  const xs = pts.map((p) => p[xKey]);
  const ys = pts.map((p) => p[yKey]);
  const dxs = [];
  const ms = [];
  for (let i = 0; i < n - 1; i++) {
    const dx = Math.max(0.001, xs[i + 1] - xs[i]);
    dxs.push(dx);
    ms.push((ys[i + 1] - ys[i]) / dx);
  }

  const ts = new Array(n).fill(0);
  ts[0] = ms[0];
  ts[n - 1] = ms[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (ms[i - 1] * ms[i] <= 0) ts[i] = 0;
    else ts[i] = (ms[i - 1] + ms[i]) / 2;
  }

  for (let i = 0; i < n - 1; i++) {
    if (Math.abs(ms[i]) < 1e-6) {
      ts[i] = 0;
      ts[i + 1] = 0;
    } else {
      const a = ts[i] / ms[i];
      const b = ts[i + 1] / ms[i];
      const h = Math.hypot(a, b);
      if (h > 3) {
        const s = 3 / h;
        ts[i] = s * a * ms[i];
        ts[i + 1] = s * b * ms[i];
      }
    }
  }

  let d = `M ${xs[0].toFixed(1)} ${ys[0].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const dx = dxs[i];
    const cp1x = xs[i] + dx / 3;
    const cp1y = ys[i] + (ts[i] * dx) / 3;
    const cp2x = xs[i + 1] - dx / 3;
    const cp2y = ys[i + 1] - (ts[i + 1] * dx) / 3;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${xs[i + 1].toFixed(1)} ${ys[i + 1].toFixed(1)}`;
  }
  return d;
}

export function renderProgressChart(points, isUnilateralMode = false) {
  const chartEl = document.getElementById('chart');
  const kpiEl = document.getElementById('chart-kpi');
  const kpiRowSingle = document.getElementById('chart-kpi-row-single');
  const kpiUniEl = document.getElementById('chart-kpi-uni');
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

  // ---- Modo doble línea para ejercicios unilaterales (v3.8.7 / v3.9.1 filtrado puro) ----
  if (isUnilateralMode) {
    const sideMode = ['both', 'left', 'right'].includes(progressSideFilter) ? progressSideFilter : 'both';
    const showLeft = sideMode !== 'right';
    const showRight = sideMode !== 'left';

    if (kpiRowSingle) kpiRowSingle.hidden = true;
    if (rangeEl) rangeEl.hidden = true;
    if (kpiUniEl) kpiUniEl.hidden = false;
    if (legendEl) legendEl.hidden = sideMode !== 'both';

    const leftVals = points.map((p) => Number(((isVol ? p.leftVolKg : p.leftMaxWeightKg) * factor).toFixed(dec)));
    const rightVals = points.map((p) => Number(((isVol ? p.rightVolKg : p.rightMaxWeightKg) * factor).toFixed(dec)));

    const lastP = points[points.length - 1];
    const lastLV = leftVals[leftVals.length - 1];
    const lastRV = rightVals[rightVals.length - 1];
    const leftHeadText = isVol
      ? `${fmtNum(lastLV, dec)} ${unit}`
      : `${formatWeight(lastP.leftMaxWeightKg)} × ${fmtNum(lastP.leftBestReps, 0)}`;
    const rightHeadText = isVol
      ? `${fmtNum(lastRV, dec)} ${unit}`
      : `${formatWeight(lastP.rightMaxWeightKg)} × ${fmtNum(lastP.rightBestReps, 0)}`;

    const getBalanceForPoint = (p, lVal, rVal) => {
      if (isVol) {
        const diff = lVal - rVal;
        if (Math.abs(diff) < 0.05) return { text: 'Equilibrado', cls: 'is-balanced' };
        return { text: `${diff > 0 ? 'Izq' : 'Der'} +${fmtNum(Math.abs(diff), dec)} ${unit}`, cls: 'is-asym' };
      }
      return computeUnilateralBalance({
        unilateral: true,
        weightLeft: p.leftMaxWeightKg,
        repsLeft: p.leftBestReps,
        weightRight: p.rightMaxWeightKg,
        repsRight: p.rightBestReps
      });
    };

    const lastBal = getBalanceForPoint(lastP, lastLV, lastRV);
    const rangeTxt = points.length === 1
      ? formatDateMedium(points[0].date)
      : `${formatDateShort(points[0].date)} – ${formatDateShort(lastP.date)}`;

    if (kpiUniEl) {
      kpiUniEl.innerHTML = `
        <div class="chart-uni-grid" role="group" aria-label="Filtrar curva por lado">
          <button type="button" class="chart-uni-box is-left ${sideMode === 'left' ? 'is-isolated' : (sideMode === 'right' ? 'is-dimmed' : '')}" data-chart-side-toggle="left" aria-pressed="${showLeft}">
            <span class="chart-uni-box-head"><i class="chart-legend-dot dot-left"></i>Izquierdo</span>
            <strong>${escapeHtml(leftHeadText)}</strong>
          </button>
          <button type="button" class="chart-uni-box is-right ${sideMode === 'right' ? 'is-isolated' : (sideMode === 'left' ? 'is-dimmed' : '')}" data-chart-side-toggle="right" aria-pressed="${showRight}">
            <span class="chart-uni-box-head"><i class="chart-legend-dot dot-right"></i>Derecho</span>
            <strong>${escapeHtml(rightHeadText)}</strong>
          </button>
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

    const { minVal, maxVal, ticks } = computeCleanYAxis(activeVals, 3);
    const range = maxVal - minVal || 1;
    const xAt = (i) => (points.length === 1 ? padL + plotW / 2 : padL + (i / (points.length - 1)) * plotW);
    const yAt = (v) => padT + plotH - ((v - minVal) / range) * plotH;

    let gridSvg = '';
    ticks.forEach((v, i) => {
      const y = yAt(v);
      gridSvg += `
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-dasharray="${i === 0 ? '' : '3 3'}" stroke-width="1"></line>
        <text x="${padL - 9}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="9.5" fill="var(--text-muted)">${fmtNum(v, 0)}</text>
      `;
    });

    const coords = points.map((p, i) => ({
      x: xAt(i),
      yL: yAt(leftVals[i]),
      yR: yAt(rightVals[i]),
      vL: leftVals[i],
      vR: rightVals[i],
      p
    }));

    const pathL = buildSmoothSvgPath(coords, 'x', 'yL');
    const pathR = buildSmoothSvgPath(coords, 'x', 'yR');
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
      <circle class="chart-point-left" cx="${c.x.toFixed(1)}" cy="${c.yL.toFixed(1)}" r="4" fill="var(--card)" stroke="#C8FF00" stroke-width="2" data-idx="${i}"></circle>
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
    const pillFill = sideMode === 'right' ? '#38BDF8' : '#C8FF00';
    const guideStroke = sideMode === 'right' ? '#38BDF8' : '#C8FF00';

    chartEl.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfica unilateral de progreso">
        <defs>
          <filter id="fw-line-glow" x="-18%" y="-30%" width="136%" height="160%">
            <feGaussianBlur stdDeviation="3.4" result="blur"></feGaussianBlur>
            <feMerge>
              <feMergeNode in="blur"></feMergeNode>
              <feMergeNode in="SourceGraphic"></feMergeNode>
            </feMerge>
          </filter>
          <linearGradient id="fw-area-left" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#C8FF00" stop-opacity="${sideMode === 'both' ? '0.18' : '0.30'}"></stop>
            <stop offset="100%" stop-color="#C8FF00" stop-opacity="0.01"></stop>
          </linearGradient>
          <linearGradient id="fw-area-right" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.22"></stop>
            <stop offset="100%" stop-color="#38BDF8" stop-opacity="0.01"></stop>
          </linearGradient>
        </defs>
        ${gridSvg}
        ${showLeft && areaL ? `<path class="fw-chart-area-anim" d="${areaL}" fill="url(#fw-area-left)"></path>` : ''}
        ${showRight && sideMode === 'right' && areaR ? `<path class="fw-chart-area-anim" d="${areaR}" fill="url(#fw-area-right)"></path>` : ''}
        ${showLeft && coords.length > 1 ? `<path class="fw-line-glow fw-chart-line-anim" pathLength="1" d="${pathL}" fill="none" stroke="#C8FF00" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round"></path>` : ''}
        ${showRight && coords.length > 1 ? `<path class="fw-chart-line-anim is-secondary" pathLength="1" d="${pathR}" fill="none" stroke="#38BDF8" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"></path>` : ''}
        ${xLabelsSvg}
        ${dotsLeftSvg}
        ${dotsRightSvg}
        <line id="chart-active-guide" x1="0" y1="0" x2="0" y2="${plotBottom}" stroke="${guideStroke}" stroke-opacity="0.6" stroke-dasharray="3 3" stroke-width="1.25"></line>
        ${showLeft ? '<circle id="chart-active-halo-left" cx="0" cy="0" r="10.5" fill="rgba(200, 255, 0, 0.22)"></circle>' : ''}
        ${showRight ? '<circle id="chart-active-halo-right" cx="0" cy="0" r="9.5" fill="rgba(56, 189, 248, 0.22)"></circle>' : ''}
        ${showLeft ? `<circle id="chart-active-dot-left" cx="0" cy="0" r="${sideMode === 'both' ? '5.8' : '5.5'}" fill="#C8FF00" stroke="var(--card)" stroke-width="2"></circle>` : ''}
        ${showRight ? `<circle id="chart-active-dot-right" cx="0" cy="0" r="${sideMode === 'both' ? '4.1' : '5.5'}" fill="#38BDF8" stroke="var(--card)" stroke-width="1.8"></circle>` : ''}
        <g id="chart-active-pill">
          <rect id="chart-active-pill-bg" x="0" y="0" width="60" height="20" rx="6" ry="6" fill="${pillFill}"></rect>
          <text id="chart-active-pill-text" x="0" y="0" text-anchor="middle" font-size="9.5" font-weight="800" fill="#080A0D"></text>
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

  const { minVal, maxVal, ticks } = computeCleanYAxis(vals, 3);
  const range = maxVal - minVal || 1;
  const xAt = (i) => (points.length === 1 ? padL + plotW / 2 : padL + (i / (points.length - 1)) * plotW);
  const yAt = (v) => padT + plotH - ((v - minVal) / range) * plotH;

  let gridSvg = '';
  ticks.forEach((v, i) => {
    const y = yAt(v);
    gridSvg += `
      <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-dasharray="${i === 0 ? '' : '3 3'}" stroke-width="1"></line>
      <text x="${padL - 9}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="9.5" fill="var(--text-muted)">${fmtNum(v, 0)}</text>
    `;
  });

  const coords = points.map((p, i) => ({ x: xAt(i), y: yAt(vals[i]), v: vals[i], p }));
  const linePath = buildSmoothSvgPath(coords, 'x', 'y');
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
      stroke="#C8FF00"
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
        <filter id="fw-line-glow" x="-18%" y="-30%" width="136%" height="160%">
          <feGaussianBlur stdDeviation="3.5" result="blur"></feGaussianBlur>
          <feMerge>
            <feMergeNode in="blur"></feMergeNode>
            <feMergeNode in="SourceGraphic"></feMergeNode>
          </feMerge>
        </filter>
        <linearGradient id="fw-area-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#C8FF00" stop-opacity="0.32"></stop>
          <stop offset="100%" stop-color="#C8FF00" stop-opacity="0.01"></stop>
        </linearGradient>
      </defs>
      ${gridSvg}
      ${areaPath ? `<path class="fw-chart-area-anim" d="${areaPath}" fill="url(#fw-area-grad)"></path>` : ''}
      ${coords.length > 1 ? `<path class="fw-line-glow fw-chart-line-anim" pathLength="1" d="${linePath}" fill="none" stroke="#C8FF00" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"></path>` : ''}
      ${xLabelsSvg}
      ${dotsSvg}
      <line id="chart-active-guide" x1="0" y1="0" x2="0" y2="${plotBottom}" stroke="#C8FF00" stroke-opacity="0.62" stroke-dasharray="3 3" stroke-width="1.25"></line>
      <circle id="chart-active-halo" cx="0" cy="0" r="10.5" fill="rgba(200, 255, 0, 0.24)"></circle>
      <circle id="chart-active-dot" cx="0" cy="0" r="5.5" fill="#C8FF00" stroke="var(--card)" stroke-width="2.2"></circle>
      <g id="chart-active-pill">
        <rect id="chart-active-pill-bg" x="0" y="0" width="52" height="20" rx="6" ry="6" fill="#C8FF00"></rect>
        <text id="chart-active-pill-text" x="0" y="0" text-anchor="middle" font-size="10" font-weight="800" fill="#080A0D"></text>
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


// -------------------- Energía semanal (Consumidas vs. Quemadas) --------------------
export function getWeekDatesByOffset(weeksAgo = 0) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - weeksAgo * 7);
  return getMondayWeekDates(toLocalISODate(d));
}

export function getProfileBaseBmr() {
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

export function computeDayEnergyBreakdown(iso, baseInfo, todayISO) {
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

export function renderEnergyTooltip(days) {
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

export function renderWeeklyEnergyCard() {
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

  // Días con registro para promedios semanales
  const activeDays = days.filter((d) => !d.isEmpty && !d.isFuture);
  const activeCount = activeDays.length;
  const avgConsumed = activeCount > 0 ? Math.round(totalConsumed / activeCount) : null;
  const avgBurned = activeCount > 0 ? Math.round(totalBurned / activeCount) : null;
  const goalMetDays = activeDays.filter((d) => isKcalGoalMet(d.iso)).length;

  const isCurrentWeek = energyWeekOffset === 0;
  const consumedLblEl = document.getElementById('energy-kpi-consumed-label');
  const consumedValEl = document.getElementById('energy-kpi-consumed');
  if (isCurrentWeek) {
    const todayItem = days.find((d) => d.iso === todayISO);
    const todayConsumed = todayItem ? todayItem.consumed : Math.round(computeDayNutritionTotals(todayISO).kcal);
    if (consumedLblEl) consumedLblEl.textContent = 'Consumido hoy';
    if (consumedValEl) consumedValEl.textContent = `${fmtNum(todayConsumed, 0)} kcal`;
  } else {
    if (consumedLblEl) consumedLblEl.textContent = 'Promedio diario';
    if (consumedValEl) consumedValEl.textContent = `${fmtNum(avgConsumed ?? 0, 0)} kcal`;
  }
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
      <rect x="${pillX.toFixed(1)}" y="${pillY.toFixed(1)}" width="${pillW}" height="12" rx="4" fill="var(--card)" stroke="rgba(245,158,11,0.5)" stroke-width="0.7"/>
      <text x="${(pillX + pillW / 2).toFixed(1)}" y="${(pillY + 8.8).toFixed(1)}" text-anchor="middle" class="energy-goal-label">${labelText}</text>
    `;
  }

  chartEl.innerHTML = `<svg class="energy-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfica de calorías consumidas vs quemadas">${gridSvg}${barsSvg}${goalLineSvg}</svg>`;
  renderEnergyTooltip(days);

  // Actualizar tarjeta Resumen semanal (solo sobre días con registro)
  const sumDaysEl = document.getElementById('energy-summary-days');
  const avgConsEl = document.getElementById('energy-avg-consumed');
  const avgBurnEl = document.getElementById('energy-avg-burned');
  const goalDaysEl = document.getElementById('energy-goal-days');
  if (sumDaysEl) sumDaysEl.textContent = `${activeCount} ${activeCount === 1 ? 'día' : 'días'} con registro`;
  if (avgConsEl) avgConsEl.textContent = avgConsumed !== null ? `${fmtNum(avgConsumed, 0)} kcal` : '—';
  if (avgBurnEl) avgBurnEl.textContent = avgBurned !== null ? `${fmtNum(avgBurned, 0)} kcal` : '—';
  if (goalDaysEl) goalDaysEl.textContent = `${goalMetDays} de ${activeCount} ${activeCount === 1 ? 'día' : 'días'}`;
}

