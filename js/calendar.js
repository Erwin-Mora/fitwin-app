/* FITWIN v3.9.18 - js/calendar.js (Capa 5: pestaña Calendario y resumen por día sincronizado) */
import { MONTHS_ES, CARDIO_ACTIVITIES, CARDIO_INTENSITY_LABELS, icon } from './constants.js';
import {
  toLocalISODate, parseISODate, normalizeText, formatDateLong, formatDateMedium, formatDateShort, formatCardioDuration, fmtNum, escapeHtml, clamp,
  renderMacroChipsHtml, renderExerciseSetsDetailHtml, showToast, askConfirm, unitLabel, formatVolume
} from './utils.js';
import {
  state, calYear, calMonth, selectedCalendarDate, activeCalendarSubTab,
  setCalYear, setCalMonth, setSelectedCalendarDate, setActiveCalendarSubTab,
  setNutritionDate, saveState, saveNavState, reconcileWorkoutDateStatus, getMealsForDate,
  resolveMealSlot, getMealSlotLabel, resolveGroupName, computeDayNutritionTotals,
  isKcalGoalMet, isWorkoutCompletedOnDate, computeSavedSetVolumeKg,
  formatSavedSetText, renderSetNotesHtml, hooks
} from './state.js';
export function syncCalendarToDate(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return;
  const d = parseISODate(iso);
  setCalYear(d.getFullYear());
  setCalMonth(d.getMonth());
  setSelectedCalendarDate(iso);
  renderCalendarView();
}

export function renderCalendarView() {
  document.getElementById('cal-month-title').textContent = `${MONTHS_ES[calMonth]} ${calYear}`;

  const firstDay = new Date(calYear, calMonth, 1);
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const offset = (firstDay.getDay() + 6) % 7;
  const todayISO = toLocalISODate();

  const gridEl = document.getElementById('cal-grid');
  let html = '';
  for (let i = 0; i < offset; i++) {
    html += '<div class="cal-cell is-empty" aria-hidden="true"></div>';
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const iso = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const hasTraining = state.sessions.some((s) => s.date === iso)
      || (state.cardioSessions || []).some((c) => c.date === iso);
    const hasFood = getMealsForDate(iso).length > 0;
    const goalMet = isKcalGoalMet(iso);

    const classes = ['cal-cell'];
    if (iso === todayISO) classes.push('is-today');
    if (iso === selectedCalendarDate) classes.push('is-selected');

    html += `
      <button type="button" class="${classes.join(' ')}" data-cal-date="${iso}" aria-label="${escapeHtml(formatDateLong(iso))}">
        <span class="cal-num">${day}</span>
        <span class="cal-dots" aria-hidden="true">
          ${hasTraining ? '<i class="cal-dot dot-train"></i>' : ''}
          ${hasFood ? '<i class="cal-dot dot-food"></i>' : ''}
          ${goalMet ? '<i class="cal-dot dot-goal"></i>' : ''}
        </span>
      </button>
    `;
  }

  gridEl.innerHTML = html;
  renderCalendarDayDetail(selectedCalendarDate);
}

export function renderCalendarDayDetail(iso) {
  const detailEl = document.getElementById('cal-day-detail');
  const daySessions = state.sessions.filter((s) => s.date === iso);
  const dayCardio = (state.cardioSessions || []).filter((c) => c.date === iso);
  const dayMeals = getMealsForDate(iso);
  const totals = computeDayNutritionTotals(iso);
  const goalMet = isKcalGoalMet(iso);
  const u = unitLabel();

  let trainingHtml = '';
  if (!daySessions.length && !dayCardio.length) {
    trainingHtml = '<p class="muted-text">No hubo entrenamiento guardado en esta fecha.</p>';
  } else {
    const groupBuckets = new Map();
    for (const ses of daySessions) {
      (ses.entries || []).forEach((en, entryIdx) => {
        const gName = resolveGroupName(en.groupId, en.groupName);
        const key = en.groupId ? `id:${en.groupId}` : `name:${normalizeText(gName)}`;
        if (!groupBuckets.has(key)) {
          groupBuckets.set(key, { groupName: gName, totalVolKg: 0, totalSets: 0, rows: [] });
        }
        const bucket = groupBuckets.get(key);
        const sets = Array.isArray(en.sets) ? en.sets : [];
        bucket.totalSets += sets.length;
        bucket.totalVolKg += sets.reduce((sA, st) => sA + computeSavedSetVolumeKg(st), 0);
        bucket.rows.push({ ses, en, entryIdx });
      });
    }

    trainingHtml = Array.from(groupBuckets.values()).map((bucket) => `
      <div class="day-session-card cal-group-card">
        <div class="cal-group-head">
          <span class="tag">${escapeHtml(bucket.groupName)}</span>
          <span class="cal-group-meta">${formatVolume(bucket.totalVolKg)} · ${bucket.totalSets} ${bucket.totalSets === 1 ? 'serie' : 'series'}</span>
        </div>
        ${bucket.rows.map(({ ses, en, entryIdx }) => {
          const detail = renderExerciseSetsDetailHtml(en.sets);
          return `
            <div class="cal-group-entry-row ${detail.isUnilateral ? 'is-unilateral' : ''}">
              <div class="cal-group-entry-main">
                <strong>${escapeHtml(en.exerciseName)}</strong>
                ${detail.html}
                ${renderSetNotesHtml(en.sets)}
              </div>
              <div class="card-corner-actions">
                <button type="button" class="icon-btn-tiny" data-cal-edit-ses="${escapeHtml(ses.id)}" aria-label="Editar ${escapeHtml(en.exerciseName)}" title="Editar">${icon('edit', 15)}</button>
                <button type="button" class="icon-btn-tiny danger" data-cal-del-entry="${escapeHtml(ses.id)}:${entryIdx}" aria-label="Eliminar ${escapeHtml(en.exerciseName)}" title="Eliminar">${icon('trash', 15)}</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `).join('');

    if (dayCardio.length) {
      trainingHtml += dayCardio.map((c) => {
        const distText = c.distanceKm ? ` · ${fmtNum(c.distanceKm, 1)} km` : '';
        return `
          <div class="cardio-item-card is-compact">
            <div class="cardio-item-top">
              <div class="cardio-item-title-row">
                <span class="tag">Cardio</span>
                <span class="cardio-item-title">${escapeHtml(c.activityLabel || CARDIO_ACTIVITIES[c.activity]?.label || 'Cardio')}</span>
                <span class="mini-pill">${escapeHtml(CARDIO_INTENSITY_LABELS[c.intensity] || 'Media')}</span>
              </div>
              <div class="inline-actions">
                <button type="button" class="icon-btn-tiny" data-cal-edit-cardio="${escapeHtml(c.id)}" aria-label="Editar cardio" title="Editar">${icon('edit', 15)}</button>
                <button type="button" class="icon-btn-tiny danger" data-cal-del-cardio="${escapeHtml(c.id)}" aria-label="Borrar cardio" title="Borrar">${icon('trash', 15)}</button>
              </div>
            </div>
            <div class="cardio-item-meta">
              <span>${escapeHtml(formatCardioDuration(c.durationSeconds, c.minutes))}${distText}</span>
              <span>·</span>
              <span class="cardio-item-kcal">~${fmtNum(c.kcal, 0)} kcal</span>
            </div>
          </div>
        `;
      }).join('');
    }
  }

  let foodHtml = '';
  if (!dayMeals.length) {
    foodHtml = '<p class="muted-text">Sin comidas registradas en esta fecha.</p>';
  } else {
    const pct = state.nutritionGoal.kcal > 0 ? clamp((totals.kcal / state.nutritionGoal.kcal) * 100, 0, 100) : 0;
    const slotOrder = ['desayuno', 'almuerzo', 'merienda', 'snacks', 'otros'];
    const mealBuckets = new Map();
    for (const sl of slotOrder) mealBuckets.set(sl, []);
    for (const m of dayMeals) {
      const sl = resolveMealSlot(m);
      if (!mealBuckets.has(sl)) mealBuckets.set(sl, []);
      mealBuckets.get(sl).push(m);
    }

    const groupedMealsHtml = slotOrder
      .filter((sl) => (mealBuckets.get(sl) || []).length > 0)
      .map((sl) => {
        const list = mealBuckets.get(sl);
        const subKcal = list.reduce((acc, m) => acc + (Number(m.kcal) || 0), 0);
        return `
          <div class="day-session-card cal-group-card cal-meal-group-card">
            <div class="cal-group-head">
              <span class="tag">${escapeHtml(getMealSlotLabel(sl))}</span>
              <span class="cal-group-meta">${fmtNum(subKcal, 0)} kcal · ${list.length} ${list.length === 1 ? 'comida' : 'comidas'}</span>
            </div>
            ${list.map((m) => `
              <div class="cal-group-entry-row">
                <div class="cal-group-entry-main">
                  <strong>${escapeHtml(m.name)}</strong>
                  <span class="cal-meal-row-macros"><span class="cal-macro-kcal">${fmtNum(m.kcal, 0)} kcal</span> · Prot ${fmtNum(m.protein, 0)} g · Carbos ${fmtNum(m.carbs, 0)} g · Grasas ${fmtNum(m.fat, 0)} g</span>
                </div>
                <div class="card-corner-actions">
                  <button type="button" class="icon-btn-tiny" data-cal-edit-meal="${escapeHtml(m.id)}" data-cal-meal-date="${iso}" aria-label="Editar ${escapeHtml(m.name)}">${icon('edit', 15)}</button>
                  <button type="button" class="icon-btn-tiny danger" data-cal-del-meal="${escapeHtml(m.id)}" data-cal-meal-date="${iso}" aria-label="Borrar ${escapeHtml(m.name)}">${icon('trash', 15)}</button>
                </div>
              </div>
            `).join('')}
          </div>
        `;
      }).join('');

    foodHtml = `
      <div style="margin-bottom:8px;">
        ${renderMacroChipsHtml({ kcal: totals.kcal, protein: totals.protein, carbs: totals.carbs, fat: totals.fat, kcalText: `${fmtNum(totals.kcal, 0)}/${state.nutritionGoal.kcal}`, decimals: 0, compact: true })}
      </div>
      <div class="progress-track" style="margin-bottom:9px;">
        <div class="progress-fill fill-kcal" style="width:${pct}%"></div>
      </div>
      ${groupedMealsHtml}
    `;
  }

  const trainItemsCount = daySessions.reduce((a, s) => a + s.entries.length, 0) + dayCardio.length;
  const foodItemsCount = dayMeals.length;

  detailEl.innerHTML = `
    <div class="day-detail-header">
      <div>
        <h3 class="day-detail-title">${escapeHtml(formatDateLong(iso))}</h3>
        <p class="muted-text">${daySessions.length} ${daySessions.length === 1 ? 'sesión' : 'sesiones'}${dayCardio.length ? ` · ${dayCardio.length} cardio` : ''} · ${dayMeals.length} ${dayMeals.length === 1 ? 'comida' : 'comidas'}</p>
      </div>
      <div class="cal-day-actions">
        <button type="button" class="btn btn-secondary btn-sm" data-jump="entrenar" data-date="${iso}">+ Entreno</button>
        <button type="button" class="btn btn-secondary btn-sm" data-jump="nutricion" data-date="${iso}">+ Comida</button>
      </div>
    </div>

    <div class="segmented segmented-2 cal-subtabs" role="tablist" aria-label="Detalle del día">
      <button type="button" class="seg-btn ${activeCalendarSubTab === 'entrenamiento' ? 'is-active' : ''}" role="tab" aria-selected="${activeCalendarSubTab === 'entrenamiento'}" data-cal-subtab="entrenamiento">Entrenamiento${trainItemsCount > 0 ? ` (${trainItemsCount})` : ''}</button>
      <button type="button" class="seg-btn ${activeCalendarSubTab === 'nutricion' ? 'is-active' : ''}" role="tab" aria-selected="${activeCalendarSubTab === 'nutricion'}" data-cal-subtab="nutricion">Nutrición${foodItemsCount > 0 ? ` (${foodItemsCount})` : ''}</button>
    </div>

    <div class="cal-subpanel" ${activeCalendarSubTab !== 'entrenamiento' ? 'hidden' : ''}>
      <div class="day-section-head">
        <h4>Entrenamiento</h4>
        ${daySessions.length > 0 ? `
        <div class="unit-switch cal-unit-switch" role="group" aria-label="Unidad en calendario">
          <button type="button" class="unit-btn js-unit-btn ${u === 'kg' ? 'is-active' : ''}" data-unit="kg" aria-pressed="${u === 'kg'}">kg</button>
          <button type="button" class="unit-btn js-unit-btn ${u === 'lb' ? 'is-active' : ''}" data-unit="lb" aria-pressed="${u === 'lb'}">lb</button>
        </div>` : ''}
      </div>
      ${trainingHtml}
    </div>

    <div class="cal-subpanel" ${activeCalendarSubTab !== 'nutricion' ? 'hidden' : ''}>
      <div class="day-section-head">
        <h4>Nutrición</h4>
      </div>
      ${foodHtml}
    </div>
  `;
}


export function bindCalendarEvents() {
  // --- Calendario ---
  document.getElementById('btn-cal-prev').addEventListener('click', () => {
    let nextMonth = calMonth - 1;
    let nextYear = calYear;
    if (nextMonth < 0) { nextMonth = 11; nextYear -= 1; }
    setCalMonth(nextMonth);
    setCalYear(nextYear);
    const today = new Date();
    const nextIso = (nextYear === today.getFullYear() && nextMonth === today.getMonth())
      ? toLocalISODate(today)
      : `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}-01`;
    setSelectedCalendarDate(nextIso);
    renderCalendarView();
  });
  document.getElementById('btn-cal-next').addEventListener('click', () => {
    let nextMonth = calMonth + 1;
    let nextYear = calYear;
    if (nextMonth > 11) { nextMonth = 0; nextYear += 1; }
    setCalMonth(nextMonth);
    setCalYear(nextYear);
    const today = new Date();
    const nextIso = (nextYear === today.getFullYear() && nextMonth === today.getMonth())
      ? toLocalISODate(today)
      : `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}-01`;
    setSelectedCalendarDate(nextIso);
    renderCalendarView();
  });
  document.getElementById('btn-cal-today').addEventListener('click', () => {
    const todayISO = toLocalISODate();
    syncCalendarToDate(todayISO);
  });
  document.getElementById('cal-grid').addEventListener('click', (e) => {
    const cell = e.target.closest('[data-cal-date]');
    if (!cell) return;
    syncCalendarToDate(cell.dataset.calDate);
  });
  document.getElementById('cal-day-detail').addEventListener('click', (e) => {
    const calSub = e.target.closest('[data-cal-subtab]');
    if (calSub) {
      setActiveCalendarSubTab(calSub.dataset.calSubtab === 'nutricion' ? 'nutricion' : 'entrenamiento');
      saveNavState();
      renderCalendarDayDetail(selectedCalendarDate);
      return;
    }
    const jump = e.target.closest('[data-jump]');
    if (jump) {
      if (jump.dataset.jump === 'entrenar') { state.draft.date = jump.dataset.date; saveState(); }
      if (jump.dataset.jump === 'nutricion') { setNutritionDate(jump.dataset.date); }
      hooks.switchTab(jump.dataset.jump);
      return;
    }
    const editSes = e.target.closest('[data-cal-edit-ses]');
    if (editSes) { hooks.openEditSessionModal(editSes.dataset.calEditSes); return; }
    const delEntry = e.target.closest('[data-cal-del-entry]');
    if (delEntry) {
      const [sesId, rawIdx] = String(delEntry.dataset.calDelEntry || '').split(':');
      const eIdx = Number(rawIdx);
      const ses = state.sessions.find((s) => s.id === sesId);
      const entry = ses && Number.isInteger(eIdx) ? ses.entries[eIdx] : null;
      if (!ses || !entry) return;
      askConfirm('Borrar ejercicio', `¿Eliminar "${entry.exerciseName}" de este día?`, () => {
        ses.entries.splice(eIdx, 1);
        if (!ses.entries.length) {
          state.sessions = state.sessions.filter((s) => s.id !== sesId);
        }
        reconcileWorkoutDateStatus(ses.date);
        saveState();
        hooks.syncWorkoutViews();
        showToast('Ejercicio eliminado');
      }, 'Borrar');
      return;
    }
    const delSes = e.target.closest('[data-cal-del-ses]');
    if (delSes) {
      const id = delSes.dataset.calDelSes;
      askConfirm('Borrar sesión', 'Se eliminará esta sesión del calendario e historial.', () => {
        const target = state.sessions.find((s) => s.id === id);
        state.sessions = state.sessions.filter((s) => s.id !== id);
        if (target) reconcileWorkoutDateStatus(target.date);
        saveState();
        hooks.syncWorkoutViews();
        showToast('Sesión eliminada');
      }, 'Borrar');
      return;
    }
    const editMeal = e.target.closest('[data-cal-edit-meal]');
    if (editMeal) {
      const dStr = editMeal.dataset.calMealDate;
      const m = getMealsForDate(dStr).find((x) => x.id === editMeal.dataset.calEditMeal);
      if (m) hooks.openMealModal('edit-meal', m, dStr);
      return;
    }
    const editCardio = e.target.closest('[data-cal-edit-cardio]');
    if (editCardio) {
      hooks.openEditCardioModal(editCardio.dataset.calEditCardio);
      return;
    }
    const delCardio = e.target.closest('[data-cal-del-cardio]');
    if (delCardio) {
      const cid = delCardio.dataset.calDelCardio;
      askConfirm('Borrar cardio', 'Se eliminará este registro de cardio del calendario.', () => {
        state.cardioSessions = (state.cardioSessions || []).filter((c) => c.id !== cid);
        saveState();
        hooks.refreshAll();
        showToast('Cardio eliminado');
      }, 'Borrar');
      return;
    }
    const delMeal = e.target.closest('[data-cal-del-meal]');
    if (delMeal) {
      const dStr = delMeal.dataset.calMealDate;
      const meals = getMealsForDate(dStr);
      const meal = meals.find((x) => x.id === delMeal.dataset.calDelMeal);
      if (!meal) return;
      askConfirm('Borrar comida', `¿Eliminar "${meal.name}" de ${formatDateShort(dStr)}?`, () => {
        state.mealsByDate[dStr] = meals.filter((x) => x.id !== meal.id);
        if (!state.mealsByDate[dStr].length) delete state.mealsByDate[dStr];
        saveState();
        hooks.refreshAll();
        showToast('Comida eliminada');
      }, 'Borrar');
    }
  });

}
