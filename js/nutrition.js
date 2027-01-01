/* FITWIN v3.9.18 - js/nutrition.js (Capa 5: pestaña Nutrición, vista dedicada Registrar alimento, mini anillos macros, Open Food Facts, favoritos, recetas y calculadora IMC) */
import { FALLBACK_FOOD_DB, WEEKDAYS_MON_SHORT, MEAL_SLOTS, ICONS, icon } from './constants.js';
import {
  uid, normalizeText, toLocalISODate, parseISODate, getMondayWeekDates, formatDateMedium,
  formatDateShort, formatWeekdayDayMonth, getCurrentTimeHHMM, parseDecimal, parseHeightCm, fmtNum,
  escapeHtml, clamp, pluralizeUnitLabel, getFoodGramsPerUnit,
  renderMacroChipsHtml, showToast, openDialog, closeDialog, openDatePickerModal,
  askConfirm, syncCustomSelect, formatWeight, fromDisplayWeight
} from './utils.js';
import {
  state, activeTab, activeNutritionTab, nutritionDate, selectedFoodId, selectedFoodMode,
  recipeEditId, recipeDraftIngredients, recipePickerFoodId, recipePickerMode, mealAutoFoodId,
  calcGoalType, loadedFoodDb, onlineFoodResults, onlineFoodQuery, onlineFoodLoading, onlineFoodError,
  setActiveNutritionTab, setNutritionDate, setSelectedFoodId, setSelectedFoodMode,
  setSelectedCalendarDate, setCalYear, setCalMonth,
  setRecipeEditId, setRecipeDraftIngredients, setRecipePickerFoodId, setRecipePickerMode,
  setMealAutoFoodId, setCalcGoalType, setLoadedFoodDb, setOnlineFoodResults,
  setOnlineFoodQuery, setOnlineFoodLoading, setOnlineFoodError,
  saveState, saveNavState, syncUnitButtonsUI,
  getMealsForDate, resolveMealSlot, getMealSlotLabel, getDefaultMealSlotForTime,
  getNutritionGoalRanges, computeDayNutritionTotals, isKcalGoalMet, getAllFoods, findFoodById, hooks
} from './state.js';

// -------------------- Estado local v3.9.8: momentos del día y personalización de platos --------------------
const QUICK_DISH_EXTRAS = [
  { name: 'Huevo duro', kcal: 72, protein: 6.3, carbs: 0.4, fat: 4.8 },
  { name: 'Aguacate (½)', kcal: 120, protein: 1.5, carbs: 6.4, fat: 11.0 },
  { name: 'Chifle', kcal: 156, protein: 0.7, carbs: 17.4, fat: 9.3 },
  { name: 'Queso fresco', kcal: 90, protein: 5.4, carbs: 0.9, fat: 7.1 },
  { name: 'Arroz (½ taza)', kcal: 130, protein: 2.7, carbs: 28.2, fat: 0.3 }
];

let selectedFoodSlot = getDefaultMealSlotForTime();
let customFoodSlot = getDefaultMealSlotForTime();
let recipeMealSlot = getDefaultMealSlotForTime();
let editMealSlot = getDefaultMealSlotForTime();

let favSearchQuery = '';
let pendingFavAdd = null;
let favAddSlot = getDefaultMealSlotForTime();
let favAddMult = 1;
let favAddMode = 'portion';
let favAddPortionGrams = 0;
let editMealState = null;
let recipeOriginalName = '';
let recipeMealEditTarget = null;
let pendingRecipeConflictPayload = null;
let editMealRecipeContext = null;

// -------------------- Vista dedicada Registrar alimento (v3.9.15) --------------------
let foodLoggerTab = 'todos';
let foodLoggerSlot = getDefaultMealSlotForTime();
let loggerFeedbackTimer = null;

const LOGGER_PLUS_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';

function isFoodLoggerOpen() {
  return Boolean(document.getElementById('modal-food-logger')?.open);
}

function getActiveDefaultMealSlot() {
  return isFoodLoggerOpen() ? foodLoggerSlot : getDefaultMealSlotForTime();
}

function hideLoggerFeedback() {
  clearTimeout(loggerFeedbackTimer);
  const el = document.getElementById('food-logger-feedback');
  if (el) el.hidden = true;
}

function showLoggerFeedback(text) {
  if (isFoodLoggerOpen()) {
    const bar = document.getElementById('food-logger-feedback');
    const txt = document.getElementById('food-logger-feedback-text');
    if (bar && txt) {
      txt.textContent = text;
      bar.hidden = false;
      clearTimeout(loggerFeedbackTimer);
      loggerFeedbackTimer = setTimeout(() => {
        bar.hidden = true;
      }, 3200);
    }
  }
  showToast(text);
}

function syncFoodLoggerSlotUI() {
  const sel = document.getElementById('logger-meal-slot');
  if (!sel) return;
  if (!MEAL_SLOTS.some((s) => s.id === foodLoggerSlot)) {
    foodLoggerSlot = getDefaultMealSlotForTime();
  }
  sel.value = foodLoggerSlot;
  syncCustomSelect(sel);
}

function syncFoodSearchClearBtn() {
  const inp = document.getElementById('food-search');
  const btn = document.getElementById('btn-food-search-clear');
  if (btn) btn.hidden = !(inp && inp.value.length > 0);
}

export function setFoodLoggerTab(tabName) {
  const valid = ['todos', 'favoritos', 'recetas', 'manual'];
  foodLoggerTab = valid.includes(tabName) ? tabName : 'todos';

  document.querySelectorAll('[data-logger-tab]').forEach((btn) => {
    const active = btn.dataset.loggerTab === foodLoggerTab;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  const pTodos = document.getElementById('logger-panel-todos');
  const pFav = document.getElementById('logger-panel-favoritos');
  const pRec = document.getElementById('logger-panel-recetas');
  const pMan = document.getElementById('logger-panel-manual');
  if (pTodos) pTodos.hidden = foodLoggerTab !== 'todos';
  if (pFav) pFav.hidden = foodLoggerTab !== 'favoritos';
  if (pRec) pRec.hidden = foodLoggerTab !== 'recetas';
  if (pMan) pMan.hidden = foodLoggerTab !== 'manual';

  const searchBar = document.getElementById('food-logger-search-bar');
  const searchInput = document.getElementById('food-search');
  if (searchBar) searchBar.hidden = foodLoggerTab === 'manual';
  if (searchInput) {
    if (foodLoggerTab === 'favoritos') searchInput.placeholder = 'Buscar en tus favoritos...';
    else if (foodLoggerTab === 'recetas') searchInput.placeholder = 'Buscar en tus recetas...';
    else searchInput.placeholder = 'Buscar pollo, arroz, huevo, plátano...';
  }
  syncFoodSearchClearBtn();

  const q = searchInput ? searchInput.value : '';
  if (foodLoggerTab === 'todos') renderFoodResults(q);
  else if (foodLoggerTab === 'favoritos' || foodLoggerTab === 'recetas') renderFavoritesAndRecipesLists();

  const bodyEl = document.getElementById('food-logger-body');
  if (bodyEl) bodyEl.scrollTop = 0;
}

export function openFoodLoggerModal(slotOverride = null, tabOverride = 'todos') {
  foodLoggerSlot = (slotOverride && MEAL_SLOTS.some((s) => s.id === slotOverride))
    ? slotOverride
    : getDefaultMealSlotForTime();
  const searchInput = document.getElementById('food-search');
  if (searchInput) searchInput.value = '';
  const manualForm = document.getElementById('form-logger-manual');
  if (manualForm) manualForm.reset();
  hideLoggerFeedback();
  syncFoodSearchClearBtn();
  syncFoodLoggerSlotUI();
  setFoodLoggerTab(tabOverride);
  openDialog('modal-food-logger');
}

function getFavGramChips(pg) {
  const safePg = Math.round(Number(pg) || 0);
  if (safePg <= 0) return [50, 100, 150, 200];
  let vals;
  if (safePg >= 240) {
    vals = [
      Math.max(25, Math.round((safePg * 0.25) / 25) * 25),
      Math.max(50, Math.round((safePg * 0.5) / 25) * 25),
      Math.max(75, Math.round((safePg * 0.75) / 25) * 25),
      safePg
    ];
  } else {
    vals = [
      Math.max(10, Math.round(safePg * 0.5)),
      safePg,
      Math.round(safePg * 1.5),
      Math.round(safePg * 2)
    ];
  }
  return [...new Set(vals.filter((v) => v > 0))];
}

function computeIngredientGrams(ing) {
  if (!ing) return 0;
  if (Number(ing.grams) > 0) return Number(ing.grams);
  const qty = Math.max(0, Number(ing.qty) || 0);
  if (qty <= 0) return 0;
  const u = normalizeText(ing.qtyUnit || '');
  if (u === 'g' || u === 'ml') return qty;
  if (u === 'kg') return qty * 1000;
  const food = ing.foodId
    ? findFoodById(ing.foodId)
    : getAllFoods().find((f) => normalizeText(f.name) === normalizeText(ing.name));
  if (food) {
    const gpu = getFoodGramsPerUnit(food);
    if (gpu > 0) return gpu * qty;
  }
  return 0;
}

function computeRecipePortionGrams(ings) {
  let sum = 0;
  for (const ing of (Array.isArray(ings) ? ings : [])) {
    sum += computeIngredientGrams(ing);
  }
  return sum > 0 ? Math.round(sum) : 0;
}

function resolveMealPortionMeta(item) {
  if (!item) return { portionGrams: 0, portionUnit: '' };
  const rawUnit = String(item.unit || item.qtyUnit || '').trim();
  const unitCandidate = (!isPer100Unit(rawUnit) && rawUnit && rawUnit !== '×') ? rawUnit : '';

  if (Number(item.portionGrams) > 0) {
    return {
      portionGrams: Number(item.portionGrams),
      portionUnit: unitCandidate || 'porción'
    };
  }
  if (item.foodId) {
    const food = findFoodById(item.foodId);
    if (food && food.base === 'unidad') {
      const gpu = getFoodGramsPerUnit(food);
      if (gpu > 0) {
        return {
          portionGrams: gpu,
          portionUnit: unitCandidate || food.unitLabel || 'porción'
        };
      }
    }
  }
  const baseName = normalizeText(String(item.name || '').replace(TRAILING_QTY_RE, '').trim());
  if (baseName) {
    const favMatch = (state.favoriteMeals || []).find((f) => normalizeText(f.name) === baseName && Number(f.portionGrams) > 0);
    if (favMatch) {
      return { portionGrams: Number(favMatch.portionGrams), portionUnit: unitCandidate || 'porción' };
    }
    const recMatch = (state.customRecipes || []).find((r) => normalizeText(r.name) === baseName);
    if (recMatch) {
      const recG = Number(recMatch.portionGrams) > 0 ? Number(recMatch.portionGrams) : computeRecipePortionGrams(recMatch.ingredients);
      if (recG > 0) return { portionGrams: recG, portionUnit: unitCandidate || 'plato' };
    }
    const foodMatch = getAllFoods().find((f) => f.base === 'unidad' && normalizeText(f.name) === baseName && getFoodGramsPerUnit(f) > 0);
    if (foodMatch) {
      return { portionGrams: getFoodGramsPerUnit(foodMatch), portionUnit: unitCandidate || foodMatch.unitLabel || 'porción' };
    }
  }
  return { portionGrams: 0, portionUnit: '' };
}

function formatMacroStripHtml(kcal, protein, carbs, fat) {
  return `<strong class="fms-kcal">${fmtNum(kcal, 0)}\u00A0kcal</strong><span class="fms-sep fms-main-sep" aria-hidden="true">·</span><span class="fms-macros-group"><span class="fms-macro">Prot\u00A0<strong>${fmtNum(protein, 1)}\u00A0g</strong></span><span class="fms-sep" aria-hidden="true">·</span><span class="fms-macro">Carbos\u00A0<strong>${fmtNum(carbs, 1)}\u00A0g</strong></span><span class="fms-sep" aria-hidden="true">·</span><span class="fms-macro">Grasas\u00A0<strong>${fmtNum(fat, 1)}\u00A0g</strong></span></span>`;
}

function isPer100Unit(unit) {
  const u = String(unit || '').trim().toLowerCase();
  return u === 'g' || u === 'ml';
}

function formatQtyCompact(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return '0';
  const rounded = Math.round(num * 100) / 100;
  return String(rounded).replace('.', ',');
}

const TRAILING_QTY_RE = /\(\s*(\d+(?:[.,]\d+)?)\s*(g|ml|kg|oz|porci[oó]n(?:es)?|plato(?:s)?|unidad(?:es)?|taza(?:s)?|vaso(?:s)?|rebanada(?:s)?|scoop(?:s)?|cda(?:s)?|cdta(?:s)?|×|x)\s*\)\s*$/i;

function resolveEditableMealBase(item) {
  const kcal = Math.max(0, Number(item?.kcal) || 0);
  const protein = Math.max(0, Number(item?.protein) || 0);
  const carbs = Math.max(0, Number(item?.carbs) || 0);
  const fat = Math.max(0, Number(item?.fat) || 0);

  if (Number(item?.amount) > 0 && item?.unit && item?.baseMacros && typeof item.baseMacros === 'object') {
    const unit = String(item.unit).trim();
    const ref = isPer100Unit(unit) ? 100 : 1;
    return {
      amount: Number(item.amount),
      unit,
      ref,
      baseMacros: {
        kcal: Math.max(0, Number(item.baseMacros.kcal) || 0),
        protein: Math.max(0, Number(item.baseMacros.protein) || 0),
        carbs: Math.max(0, Number(item.baseMacros.carbs) || 0),
        fat: Math.max(0, Number(item.baseMacros.fat) || 0)
      }
    };
  }

  if (Number(item?.qty) > 0 && item?.qtyUnit) {
    const amount = Number(item.qty);
    const unit = String(item.qtyUnit).trim();
    const ref = isPer100Unit(unit) ? 100 : 1;
    const scale = ref / amount;
    return {
      amount,
      unit,
      ref,
      baseMacros: {
        kcal: kcal * scale,
        protein: protein * scale,
        carbs: carbs * scale,
        fat: fat * scale
      }
    };
  }

  const nameMatch = TRAILING_QTY_RE.exec(String(item?.name || ''));
  if (nameMatch) {
    const amount = parseDecimal(nameMatch[1]);
    const rawUnit = nameMatch[2];
    const unit = rawUnit.toLowerCase() === 'x' ? '×' : rawUnit;
    if (Number.isFinite(amount) && amount > 0) {
      const ref = isPer100Unit(unit) ? 100 : 1;
      const scale = ref / amount;
      return {
        amount,
        unit,
        ref,
        baseMacros: {
          kcal: kcal * scale,
          protein: protein * scale,
          carbs: carbs * scale,
          fat: fat * scale
        }
      };
    }
  }

  return {
    amount: 1,
    unit: '×',
    ref: 1,
    baseMacros: { kcal, protein, carbs, fat }
  };
}

function updateMealNameSuffix(currentName, newAmount, unit) {
  const txt = String(currentName || '');
  if (!TRAILING_QTY_RE.test(txt)) return txt;
  const numStr = formatQtyCompact(newAmount);
  const replacement = unit === '×'
    ? `(${numStr}×)`
    : `(${numStr} ${pluralizeUnitLabel(unit, newAmount)})`;
  return txt.replace(TRAILING_QTY_RE, replacement);
}

function updateEditMealMacroSummary() {
  const el = document.getElementById('meal-edit-macro-summary');
  if (!el) return;
  const kcal = Math.max(0, parseDecimal(document.getElementById('meal-kcal')?.value) || 0);
  const protein = Math.max(0, parseDecimal(document.getElementById('meal-protein')?.value) || 0);
  const carbs = Math.max(0, parseDecimal(document.getElementById('meal-carbs')?.value) || 0);
  const fat = Math.max(0, parseDecimal(document.getElementById('meal-fat')?.value) || 0);
  el.innerHTML = formatMacroStripHtml(kcal, protein, carbs, fat);
}

function applyEditMealQtyChange(newQty, syncInput = false) {
  if (!editMealState) return;
  const qty = Number(newQty);
  if (!Number.isFinite(qty) || qty < 0) return;
  editMealState.amount = qty;
  if (syncInput) {
    const qtyEl = document.getElementById('meal-edit-qty');
    if (qtyEl) qtyEl.value = String(Math.round(qty * 100) / 100);
  }
  const factor = qty / (editMealState.ref || 1);
  document.getElementById('meal-kcal').value = fmtNum(editMealState.baseMacros.kcal * factor, 0);
  document.getElementById('meal-protein').value = fmtNum(editMealState.baseMacros.protein * factor, 1);
  document.getElementById('meal-carbs').value = fmtNum(editMealState.baseMacros.carbs * factor, 1);
  document.getElementById('meal-fat').value = fmtNum(editMealState.baseMacros.fat * factor, 1);
  const nameEl = document.getElementById('meal-name');
  if (nameEl && qty > 0) {
    nameEl.value = updateMealNameSuffix(nameEl.value, qty, editMealState.unit);
  }
  updateEditMealMacroSummary();
}

let selectedFoodExcludedIdx = new Set();
let selectedFoodExtras = [];
let selectedFoodExtrasOpen = false;
let selectedFoodCustomizeOpen = false;
let selectedFoodExtraQuery = '';

function resetFoodCustomization() {
  selectedFoodExcludedIdx = new Set();
  selectedFoodExtras = [];
  selectedFoodExtrasOpen = false;
  selectedFoodCustomizeOpen = false;
  selectedFoodExtraQuery = '';
}

function renderMealSlotChipsHtml(activeSlot, groupName) {
  return MEAL_SLOTS.map((s) => {
    const active = s.id === activeSlot;
    return `<button type="button" class="meal-slot-chip ${active ? 'is-active' : ''}" data-slot-group="${escapeHtml(groupName)}" data-slot-val="${escapeHtml(s.id)}" aria-pressed="${active}">${escapeHtml(s.label)}</button>`;
  }).join('');
}

function syncStaticSlotChipContainers() {
  const cfBox = document.getElementById('cf-meal-slot-chips');
  if (cfBox) cfBox.innerHTML = renderMealSlotChipsHtml(customFoodSlot, 'cf');
  const recBox = document.getElementById('recipe-meal-slot-chips');
  if (recBox) recBox.innerHTML = renderMealSlotChipsHtml(recipeMealSlot, 'recipe');
  const editBox = document.getElementById('meal-edit-slot-chips');
  if (editBox) editBox.innerHTML = renderMealSlotChipsHtml(editMealSlot, 'edit-meal');
  const favAddBox = document.getElementById('fav-add-slot-chips');
  if (favAddBox) favAddBox.innerHTML = renderMealSlotChipsHtml(favAddSlot, 'fav-add');
}

function syncFoodSheetFavStar(food) {
  const starBtn = document.getElementById('btn-food-sheet-fav');
  if (!starBtn) return;
  if (!food) {
    starBtn.hidden = true;
    return;
  }
  starBtn.hidden = false;
  const isFav = isMealFavorite(food);
  starBtn.classList.toggle('is-favorited', isFav);
  starBtn.setAttribute('aria-pressed', String(isFav));
  starBtn.setAttribute('aria-label', isFav ? 'Quitar de favoritos' : 'Guardar en favoritos');
  starBtn.title = isFav ? 'Quitar de favoritos' : 'Guardar en favoritos';
  starBtn.innerHTML = starIconSvg(isFav, 18);
}
export async function loadFoodDatabase() {
  try {
    const resp = await fetch('./data/foods.json');
    if (!resp.ok) return;
    const data = await resp.json();
    if (!Array.isArray(data) || !data.length) return;
    setLoadedFoodDb(data
      .filter((f) => f && typeof f.id === 'string' && typeof f.name === 'string')
      .map((f) => ({
        id: f.id,
        name: f.name.trim(),
        base: f.base === 'unidad' ? 'unidad' : '100g',
        unitLabel: f.unitLabel || (f.base === 'unidad' ? 'unidad' : 'g'),
        ...(Number(f.gramsPerUnit) > 0 ? { gramsPerUnit: Number(f.gramsPerUnit) } : {}),
        kcal: Math.max(0, Number(f.kcal) || 0),
        p: Math.max(0, Number(f.p) || 0),
        c: Math.max(0, Number(f.c) || 0),
        f: Math.max(0, Number(f.f) || 0),
        aliases: Array.isArray(f.aliases) ? f.aliases.map((a) => String(a)) : [],
        ...(Array.isArray(f.components) && f.components.length > 0
          ? {
              components: f.components
                .filter((cp) => cp && typeof cp.name === 'string')
                .map((cp) => ({
                  name: cp.name.trim(),
                  kcal: Math.max(0, Number(cp.kcal) || 0),
                  protein: Math.max(0, Number(cp.protein) || 0),
                  carbs: Math.max(0, Number(cp.carbs) || 0),
                  fat: Math.max(0, Number(cp.fat) || 0)
                }))
            }
          : {})
      })));
    const searchEl = document.getElementById('food-search');
    if (document.getElementById('food-results')) {
      renderFoodResults(searchEl ? searchEl.value : '');
    }
  } catch (_err) {
    // Mantiene FALLBACK_FOOD_DB silenciosamente si falla lectura (p. ej. file://)
  }
}

export function renderNutritionWeekStrip() {
  const strip = document.getElementById('nutrition-week-strip');
  const week = getMondayWeekDates(nutritionDate);
  strip.innerHTML = week.map((iso, i) => {
    const d = parseISODate(iso);
    const isActive = iso === nutritionDate;
    const hasFood = getMealsForDate(iso).length > 0;
    return `
      <button type="button" class="week-day-pill ${isActive ? 'is-active' : ''} ${hasFood ? 'has-food' : ''}" data-nutr-day="${iso}">
        <span class="wd-name">${WEEKDAYS_MON_SHORT[i]}</span>
        <span class="wd-num">${d.getDate()}</span>
        <span class="week-day-dot" aria-hidden="true"></span>
      </button>
    `;
  }).join('');
}

// Helper reutilizable para tarjetas/chips de macros con nombres completos

export function renderOnlineFoodSection(rawQuery = '') {
  const wrap = document.getElementById('food-online-wrap');
  if (!wrap) return;
  const trimmed = String(rawQuery || '').trim();
  if (trimmed.length < 3) {
    wrap.hidden = true;
    wrap.innerHTML = '';
    if (onlineFoodResults.length || onlineFoodQuery || onlineFoodError) {
      setOnlineFoodResults([]);
      setOnlineFoodQuery('');
      setOnlineFoodError('');
    }
    return;
  }

  wrap.hidden = false;
  const qNorm = normalizeText(trimmed);
  const matchesCurrentQuery = onlineFoodQuery === qNorm;
  let bodyHtml = '';

  if (onlineFoodError && matchesCurrentQuery) {
    bodyHtml = `<p class="muted-text" style="padding:2px 2px 0;">${escapeHtml(onlineFoodError)}</p>`;
  } else if (matchesCurrentQuery && onlineFoodResults.length > 0) {
    bodyHtml = onlineFoodResults.map((f) => `
      <div class="logger-row">
        <button type="button" class="logger-row-main" data-select-food="${escapeHtml(f.id)}">
          <span class="logger-row-title">
            <span>${escapeHtml(f.name)}</span>
            <span class="food-online-badge">Online</span>
          </span>
          <span class="logger-row-sub">100\u00A0g · ${fmtNum(f.kcal, 0)}\u00A0kcal · Prot\u00A0${fmtNum(f.p, 1)}\u00A0g</span>
        </button>
        <div class="logger-row-actions">
          <button type="button" class="logger-add-btn" data-select-food="${escapeHtml(f.id)}" aria-label="Seleccionar ${escapeHtml(f.name)}">${LOGGER_PLUS_SVG}</button>
        </div>
      </div>
    `).join('');
  } else if (matchesCurrentQuery && !onlineFoodLoading) {
    bodyHtml = '<p class="muted-text" style="padding:2px 2px 0;">Sin resultados válidos en Open Food Facts.</p>';
  }

  wrap.innerHTML = `
    <button type="button" class="btn-online-search" id="btn-search-online-food" ${onlineFoodLoading ? 'disabled' : ''}>
      ${icon('globe', 16)}
      <span>${onlineFoodLoading ? 'Buscando en Open Food Facts...' : 'Buscar en internet (Open Food Facts)'}</span>
    </button>
    ${bodyHtml}
  `;
}

export async function searchOpenFoodFacts(rawQuery) {
  const trimmed = String(rawQuery || '').trim();
  if (trimmed.length < 3) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    setOnlineFoodQuery(normalizeText(trimmed));
    setOnlineFoodResults([]);
    setOnlineFoodError('Sin conexión a internet.');
    renderOnlineFoodSection(trimmed);
    showToast('Sin conexión a internet', true);
    return;
  }

  setOnlineFoodLoading(true);
  setOnlineFoodError('');
  setOnlineFoodQuery(normalizeText(trimmed));
  setOnlineFoodResults([]);
  renderOnlineFoodSection(trimmed);

  const primaryUrl = `https://search.openfoodfacts.org/search?q=${encodeURIComponent(trimmed)}&langs=es&page_size=8&fields=product_name,brands,nutriments`;
  const fallbackUrl = `https://world.openfoodfacts.org/api/v2/search?search_terms=${encodeURIComponent(trimmed)}&page_size=8&fields=product_name,brands,nutriments`;

  const fetchWithTimeout = async (url) => {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 8000) : null;
    try {
      const resp = await fetch(url, controller ? { signal: controller.signal } : undefined);
      if (!resp.ok) throw new Error('HTTP error');
      return await resp.json();
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  };

  try {
    let json;
    let products = [];
    try {
      json = await fetchWithTimeout(primaryUrl);
      products = Array.isArray(json?.hits) ? json.hits : (Array.isArray(json?.products) ? json.products : []);
    } catch (_firstErr) {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) throw _firstErr;
      // Respaldo automático al API v2 de Open Food Facts
      json = await fetchWithTimeout(fallbackUrl);
      products = Array.isArray(json?.products) ? json.products : (Array.isArray(json?.hits) ? json.hits : []);
    }
    const seen = new Set();

    setOnlineFoodResults(products.map((prod, idx) => {
      const rawName = (prod.product_name_es || prod.product_name || '').trim();
      if (!rawName) return null;
      const n = prod.nutriments || {};
      let kcal = Number(n['energy-kcal_100g']);
      if (!Number.isFinite(kcal) || kcal < 0) kcal = Number(n['energy-kcal']);
      if (!Number.isFinite(kcal) || kcal < 0) {
        const kj = Number(n.energy_100g);
        if (Number.isFinite(kj) && kj >= 0) kcal = kj / 4.184;
      }
      const p = Number(n.proteins_100g);
      const c = Number(n.carbohydrates_100g);
      const f = Number(n.fat_100g);
      if (!Number.isFinite(kcal) || kcal <= 0 || kcal > 1000) return null;
      const safeP = Number.isFinite(p) && p >= 0 && p <= 100 ? p : 0;
      const safeC = Number.isFinite(c) && c >= 0 && c <= 100 ? c : 0;
      const safeF = Number.isFinite(f) && f >= 0 && f <= 100 ? f : 0;
      const rawBrands = Array.isArray(prod.brands) ? prod.brands.join(',') : String(prod.brands || '');
      const brand = rawBrands
        .split(',')
        .map((b) => b.replace(/^[a-z]{2,3}:/i, '').trim())
        .find((b) => b.length > 0 && /[a-z0-9]/i.test(b)) || '';
      const label = brand ? `${rawName} (${brand})` : rawName;
      const key = normalizeText(label);
      if (seen.has(key)) return null;
      seen.add(key);
      return {
        id: `off_${prod.code || idx}_${idx}`,
        name: label.slice(0, 60),
        base: '100g',
        unitLabel: 'g',
        kcal: Math.round(kcal),
        p: Number(safeP.toFixed(1)),
        c: Number(safeC.toFixed(1)),
        f: Number(safeF.toFixed(1)),
        isCustom: false,
        isOnline: true
      };
    }).filter(Boolean).slice(0, 8));
  } catch (_err) {
    setOnlineFoodResults([]);
    const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
    const errMsg = isOffline
      ? 'Sin conexión a internet'
      : 'El buscador tardó demasiado en responder. Intenta de nuevo.';
    setOnlineFoodError(errMsg);
    showToast(errMsg, true);
  } finally {
    setOnlineFoodLoading(false);
    renderOnlineFoodSection(document.getElementById('food-search')?.value || trimmed);
  }
}

// -------------------- Helpers v3.9.3: búsqueda estricta por palabra y chips por tokens --------------------
const SOLID_DISH_WORDS = new Set([
  'pizza', 'pan', 'pastel', 'torta', 'galleta', 'galletas', 'helado', 'arroz',
  'dulce', 'chocolate', 'queso', 'pollo', 'carne', 'res', 'cerdo', 'pescado',
  'atun', 'pasta', 'fideo', 'sopa', 'caldo', 'filete', 'mantequilla', 'empanada',
  'bolon', 'tamal', 'humita', 'taco', 'hamburguesa', 'sandwich', 'wrap',
  'burrito', 'ensalada', 'pure'
]);
const LIQUID_WORDS = new Set([
  'leche', 'jugo', 'zumo', 'agua', 'gaseosa', 'refresco', 'soda', 'cafe', 'te',
  'infusion', 'batido', 'smoothie', 'cerveza', 'bebida', 'chicha', 'horchata',
  'morocho', 'colada', 'limonada', 'naranjada', 'vino', 'isotonica', 'energetica'
]);
const OIL_SAUCE_WORDS = new Set([
  'aceite', 'mantequilla', 'margarina', 'miel', 'mermelada', 'azucar',
  'mayonesa', 'mostaza', 'ketchup', 'salsa', 'aderezo', 'vinagreta'
]);
const NUT_GRAIN_WORDS = new Set([
  'avena', 'almendra', 'almendras', 'nuez', 'nueces', 'mani', 'cacahuate',
  'pistacho', 'pistachos', 'anacardo', 'chia', 'linaza', 'ajonjoli', 'semilla',
  'semillas', 'granola', 'cereal', 'cereales', 'canguil', 'palomitas'
]);
const CARB_VEG_WORDS = new Set([
  'arroz', 'pasta', 'fideo', 'fideos', 'tallarin', 'espagueti', 'macarrones',
  'quinua', 'quinoa', 'cuscus', 'lenteja', 'lentejas', 'frejol', 'frijol',
  'garbanzo', 'garbanzos', 'arveja', 'arvejas', 'habas', 'papa', 'papas',
  'camote', 'yuca', 'mote', 'choclo', 'brocoli', 'coliflor', 'ensalada',
  'espinaca', 'lechuga', 'verdura', 'verduras'
]);
const PROTEIN_WORDS = new Set([
  'pollo', 'res', 'carne', 'cerdo', 'pavo', 'pescado', 'atun', 'salmon',
  'tilapia', 'corvina', 'lomo', 'pechuga', 'filete', 'chuleta', 'camaron',
  'langosta', 'cuy'
]);

function tokenizeFoodWords(str) {
  return normalizeText(str).split(/[^a-z0-9]+/).filter(Boolean);
}

function hasAnyWord(wordSet, targetSet) {
  for (const w of wordSet) {
    if (targetSet.has(w)) return true;
  }
  return false;
}

function hasAnyPhrase(joinedWords, phrases) {
  const padded = ` ${joinedWords} `;
  return phrases.some((p) => padded.includes(` ${p} `));
}

function stemEsToken(word) {
  if (!word || word.length <= 3) return word;
  if (word.endsWith('ces') && word.length > 4) return `${word.slice(0, -3)}z`;
  if (word.endsWith('es') && word.length > 4 && /[lrndjz]$/.test(word.slice(0, -2))) {
    return word.slice(0, -2);
  }
  if (word.endsWith('s') && word.length > 3) return word.slice(0, -1);
  return word;
}

function getSmartPortionChips(food, mode = 'portion') {
  if (!food) return [{ qty: 100, label: '100 g' }];
  if (food.base === '100g') {
    const words = tokenizeFoodWords(food.name);
    const wordSet = new Set(words);
    const joined = words.join(' ');
    const u = String(food.unitLabel || 'g').toLowerCase();

    const isTrueLiquid = u === 'ml' || (
      !hasAnyWord(wordSet, SOLID_DISH_WORDS) && (
        hasAnyWord(wordSet, LIQUID_WORDS) ||
        hasAnyPhrase(joined, ['yogurt bebible', 'yogur bebible'])
      )
    );
    if (isTrueLiquid && (u === 'ml' || hasAnyWord(wordSet, LIQUID_WORDS) || hasAnyPhrase(joined, ['yogurt bebible', 'yogur bebible']))) {
      return [
        { qty: 100, label: '100 ml' },
        { qty: 200, label: '1 vaso (200 ml)' },
        { qty: 250, label: '1 taza (250 ml)' },
        { qty: 350, label: '350 ml' }
      ];
    }
    if (hasAnyWord(wordSet, OIL_SAUCE_WORDS) || hasAnyPhrase(joined, ['mantequilla de mani', 'crema de mani', 'crema de avellanas'])) {
      return [
        { qty: 10, label: '1 cdta (10 g)' },
        { qty: 15, label: '1 cda (15 g)' },
        { qty: 30, label: '2 cdas (30 g)' },
        { qty: 50, label: '50 g' }
      ];
    }
    if (hasAnyWord(wordSet, NUT_GRAIN_WORDS)) {
      return [
        { qty: 30, label: '1 puñado (30 g)' },
        { qty: 50, label: '½ taza (50 g)' },
        { qty: 80, label: '80 g' },
        { qty: 100, label: '100 g' }
      ];
    }
    if (hasAnyWord(wordSet, CARB_VEG_WORDS)) {
      return [
        { qty: 100, label: '½ taza (100 g)' },
        { qty: 150, label: '1 taza (150 g)' },
        { qty: 200, label: '200 g' },
        { qty: 250, label: '250 g' }
      ];
    }
    if (hasAnyWord(wordSet, PROTEIN_WORDS)) {
      return [
        { qty: 50, label: '50 g' },
        { qty: 100, label: '100 g' },
        { qty: 150, label: '1 palma (150 g)' },
        { qty: 200, label: '200 g' }
      ];
    }
    return [
      { qty: 50, label: '50 g' },
      { qty: 100, label: '100 g' },
      { qty: 150, label: '150 g' },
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

function getFoodMatchScore(food, rawQuery) {
  const q = normalizeText(rawQuery);
  const qTokens = q.split(/[\s,/()-]+/).filter(Boolean);
  if (!qTokens.length) return 0;

  const nameNorm = normalizeText(food.name);
  const nameWords = tokenizeFoodWords(food.name);
  const aliasList = (Array.isArray(food.aliases) ? food.aliases : [])
    .map((a) => normalizeText(a))
    .filter(Boolean);
  const aliasWords = aliasList.flatMap((a) => tokenizeFoodWords(a));
  const allWords = [...nameWords, ...aliasWords];

  for (const tk of qTokens) {
    if (tk.length <= 3) {
      if (!allWords.some((w) => w.startsWith(tk))) return -1;
    } else {
      const st = stemEsToken(tk);
      const wordOk = allWords.some((w) => w.startsWith(tk) || (st.length >= 3 && w.startsWith(st)));
      const subOk = nameNorm.includes(tk) || aliasList.some((a) => a.includes(tk));
      if (!wordOk && !subOk) return -1;
    }
  }

  if (nameNorm === q || aliasList.includes(q) || (qTokens.length === 1 && nameWords.includes(q))) return 0;
  if (nameNorm.startsWith(q)) return 1;
  if (qTokens.every((tk) => nameWords.some((w) => w.startsWith(tk)))) return 2;
  if (qTokens.every((tk) => {
    const st = stemEsToken(tk);
    return allWords.some((w) => w.startsWith(tk) || (tk.length >= 4 && st.length >= 3 && w.startsWith(st)));
  })) return 3;
  return 4;
}

function filterAndRankFoods(foods, rawQuery) {
  const scored = [];
  for (const food of foods) {
    const score = getFoodMatchScore(food, rawQuery);
    if (score >= 0) scored.push({ food, score, nameLen: food.name.length });
  }
  scored.sort((a, b) => (a.score - b.score) || (a.nameLen - b.nameLen) || a.food.name.localeCompare(b.food.name, 'es'));
  return scored.map((it) => it.food);
}

export function renderFoodResults(query = '') {
  const listEl = document.getElementById('food-results');
  if (!listEl) return;
  const allMatches = filterAndRankFoods(getAllFoods(), query);
  const filtered = allMatches.slice(0, 25);
  const countEl = document.getElementById('logger-foods-count');
  if (countEl) {
    const trimmed = String(query || '').trim();
    if (!trimmed) countEl.textContent = 'Base de alimentos';
    else countEl.textContent = `${allMatches.length} ${allMatches.length === 1 ? 'resultado' : 'resultados'}`;
  }

  if (!filtered.length) {
    listEl.innerHTML = '<div class="empty-state"><strong>Sin resultados locales</strong>Usa "+ Alimento propio" o busca en internet abajo.</div>';
    renderOnlineFoodSection(query);
    return;
  }

  listEl.innerHTML = filtered.map((f) => {
    const baseText = f.base === '100g' ? `100\u00A0${f.unitLabel}` : `1\u00A0${f.unitLabel}`;
    return `
      <div class="logger-row">
        <button type="button" class="logger-row-main" data-select-food="${escapeHtml(f.id)}">
          <span class="logger-row-title">
            <span>${escapeHtml(f.name)}</span>
            ${f.isCustom ? '<span class="food-custom-badge">Propio</span>' : ''}
          </span>
          <span class="logger-row-sub">${escapeHtml(baseText)} · ${fmtNum(f.kcal, 0)}\u00A0kcal · Prot\u00A0${fmtNum(f.p, 1)}\u00A0g</span>
        </button>
        <div class="logger-row-actions">
          ${f.isCustom ? `<button type="button" class="icon-btn-tiny danger" data-delete-custom-food="${escapeHtml(f.id)}" aria-label="Eliminar ${escapeHtml(f.name)}">${icon('trash', 15)}</button>` : ''}
          <button type="button" class="logger-add-btn" data-select-food="${escapeHtml(f.id)}" aria-label="Seleccionar ${escapeHtml(f.name)}">${LOGGER_PLUS_SVG}</button>
        </div>
      </div>
    `;
  }).join('');
  renderOnlineFoodSection(query);
}


export function renderExtraSearchResults(rawQuery = '') {
  const resEl = document.getElementById('food-extra-results');
  if (!resEl) return;
  const q = normalizeText(rawQuery);
  if (!q) {
    resEl.innerHTML = '';
    return;
  }
  const matches = filterAndRankFoods(getAllFoods(), rawQuery).slice(0, 6);
  if (!matches.length) {
    resEl.innerHTML = '<span class="muted-text" style="font-size:0.72rem;padding:4px;">Sin coincidencias en tu base local.</span>';
    return;
  }
  resEl.innerHTML = matches.map((f) => {
    const is100 = f.base === '100g';
    const mult = is100 ? 0.5 : 1; // Porción extra práctica (50 g o 1 unidad)
    const labelSuffix = is100 ? `50 ${f.unitLabel}` : `1 ${f.unitLabel}`;
    return `
      <button type="button" class="rg-ex-pick-btn" data-extra-pick-id="${escapeHtml(f.id)}">
        <strong>${escapeHtml(f.name)} (${escapeHtml(labelSuffix)})</strong>
        <span>+${fmtNum(f.kcal * mult, 0)} kcal</span>
      </button>
    `;
  }).join('');
}

export function renderSelectedFoodPanel(openSheet = false, preserveQty = false) {
  const panel = document.getElementById('food-selected');
  const titleEl = document.getElementById('modal-food-select-title');
  const dlg = document.getElementById('modal-food-select');
  const food = selectedFoodId ? findFoodById(selectedFoodId) : null;
  if (!food) {
    if (panel) panel.innerHTML = '';
    syncFoodSheetFavStar(null);
    if (dlg && dlg.open) closeDialog(dlg);
    return;
  }
  if (openSheet) {
    selectedFoodSlot = getActiveDefaultMealSlot();
    resetFoodCustomization();
  }
  const prevQtyVal = preserveQty ? document.getElementById('food-qty-input')?.value : null;
  const is100 = food.base === '100g';
  const gpu = getFoodGramsPerUnit(food);
  const hasGramsToggle = !is100 && gpu > 0;
  if (!hasGramsToggle) setSelectedFoodMode('portion');
  const isGramsMode = hasGramsToggle && selectedFoodMode === 'grams';
  const chips = getSmartPortionChips(food, selectedFoodMode);
  const defaultQty = is100 ? 100 : (isGramsMode ? gpu : 1);
  const qtyValue = (preserveQty && prevQtyVal !== null && prevQtyVal !== undefined && prevQtyVal !== '')
    ? prevQtyVal
    : defaultQty;
  const qtyUnitDisplay = is100
    ? food.unitLabel
    : (isGramsMode ? 'g' : pluralizeUnitLabel(food.unitLabel, 1));

  if (titleEl) {
    const badge = food.isOnline
      ? ' <span class="food-online-badge">Online</span>'
      : (food.isCustom ? ' <span class="food-custom-badge">Propio</span>' : '');
    titleEl.innerHTML = `${escapeHtml(food.name)}${badge}`;
  }
  syncFoodSheetFavStar(food);

  const modeBarHtml = hasGramsToggle ? `
    <div class="form-field food-sheet-section food-unit-section">
      <span class="field-label">Unidad de medida</span>
      <div class="food-mode-bar">
        <div class="segmented" role="group" aria-label="Unidad de medida">
          <button type="button" class="seg-btn ${!isGramsMode ? 'is-active' : ''}" data-food-mode="portion" aria-pressed="${!isGramsMode}">Porción</button>
          <button type="button" class="seg-btn ${isGramsMode ? 'is-active' : ''}" data-food-mode="grams" aria-pressed="${isGramsMode}">Gramos (g)</button>
        </div>
        <p class="food-grams-hint">1 ${escapeHtml(food.unitLabel)} ≈ ${gpu} g</p>
      </div>
    </div>
  ` : '';

  const hasComponents = !food.isOnline && Array.isArray(food.components) && food.components.length > 0;
  const customCount = selectedFoodExcludedIdx.size + selectedFoodExtras.length;
  const customizeHtml = hasComponents ? `
    <details class="food-customize-box" id="food-customize-box" ${selectedFoodCustomizeOpen ? 'open' : ''}>
      <summary class="food-customize-summary">
        <span>Personalizar plato</span>
        <span class="food-customize-sum-right">
          ${customCount > 0 ? `<span>${customCount} ajuste${customCount === 1 ? '' : 's'}</span>` : '<span>Opcional</span>'}
          <svg class="food-customize-chevron" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
        </span>
      </summary>
      <div class="food-customize-inner">
        <p class="food-customize-hint">Toca un ingrediente para quitarlo del cálculo o suma un extra:</p>
        <div class="comp-chips-grid">
          ${food.components.map((cp, idx) => {
            const excl = selectedFoodExcludedIdx.has(idx);
            return `
              <button type="button" class="comp-chip ${excl ? 'is-excluded' : ''}" data-comp-toggle="${idx}" aria-pressed="${!excl}">
                <span>${escapeHtml(cp.name)}</span>
                <span class="comp-chip-kcal">${excl ? 'quitado' : `−${fmtNum(cp.kcal, 0)}`}</span>
              </button>
            `;
          }).join('')}
        </div>
        ${selectedFoodExtras.length > 0 ? `
          <div class="extra-added-list">
            ${selectedFoodExtras.map((ex, idx) => `
              <span class="extra-added-chip">
                <span>+${escapeHtml(ex.name)} (${fmtNum(ex.kcal, 0)} kcal)</span>
                <button type="button" class="extra-added-remove" data-extra-remove="${idx}" aria-label="Quitar ${escapeHtml(ex.name)}">${icon('close', 13)}</button>
              </span>
            `).join('')}
          </div>
        ` : ''}
        <div class="food-extra-toggle-row">
          <button type="button" class="btn btn-secondary btn-xs" id="btn-food-extra-toggle">${selectedFoodExtrasOpen ? 'Ocultar extras' : '+ Extra'}</button>
        </div>
        ${selectedFoodExtrasOpen ? `
          <div class="extra-panel">
            <div class="extra-quick-chips">
              ${QUICK_DISH_EXTRAS.map((qe, idx) => `
                <button type="button" class="extra-quick-chip" data-quick-extra="${idx}">+ ${escapeHtml(qe.name)}</button>
              `).join('')}
            </div>
            <input type="search" class="input" id="food-extra-search" value="${escapeHtml(selectedFoodExtraQuery)}" placeholder="Buscar otro extra en tu base..." autocomplete="off">
            <div class="extra-search-results" id="food-extra-results"></div>
          </div>
        ` : ''}
      </div>
    </details>
  ` : '';

  panel.innerHTML = `
    <div class="form-field food-sheet-section">
      <span class="field-label">Momento del día</span>
      <div class="meal-slot-chips meal-slot-chips-compact" role="group" aria-label="Momento del día">${renderMealSlotChipsHtml(selectedFoodSlot, 'food')}</div>
    </div>
    ${modeBarHtml}
    <div class="qty-row">
      <div class="qty-label-group">
        <label class="field-label" for="food-qty-input">Cantidad (${escapeHtml(qtyUnitDisplay)})</label>
        <button type="button" class="rir-help-btn" id="btn-portion-guide" aria-label="Guía rápida sin balanza" title="¿Sin balanza?">?</button>
      </div>
      <input type="number" inputmode="decimal" step="any" min="0" id="food-qty-input" class="input input-num" placeholder="0" value="${escapeHtml(String(qtyValue))}">
    </div>
    <div class="qty-chips">
      ${chips.map((c) => `<button type="button" class="qty-chip" data-qty-chip="${c.qty}">${escapeHtml(c.label)}</button>`).join('')}
    </div>
    ${customizeHtml}
    <div class="food-macro-strip" id="food-preview-pills"></div>
    ${food.isOnline ? `<label class="check-inline food-sheet-local-check" for="food-save-local">
      <input type="checkbox" id="food-save-local">
      <span>Guardar también en mi base local</span>
    </label>` : ''}
    <button type="button" class="btn btn-primary food-sheet-submit" id="btn-food-add-day">Añadir al día</button>
  `;
  const customBox = document.getElementById('food-customize-box');
  if (customBox) {
    customBox.addEventListener('toggle', () => { selectedFoodCustomizeOpen = customBox.open; });
  }
  if (selectedFoodExtrasOpen && selectedFoodExtraQuery) {
    renderExtraSearchResults(selectedFoodExtraQuery);
  }
  updateSelectedFoodPreview();
  if (openSheet) openDialog('modal-food-select');
}

export function computeSelectedFoodMacros() {
  const food = selectedFoodId ? findFoodById(selectedFoodId) : null;
  const qtyEl = document.getElementById('food-qty-input');
  if (!food || !qtyEl) return null;
  const qty = parseDecimal(qtyEl.value);
  if (!Number.isFinite(qty) || qty <= 0) return null;
  const gpu = getFoodGramsPerUnit(food);
  let factor;
  let effectiveUnit;
  if (food.base === '100g') {
    factor = qty / 100;
    effectiveUnit = food.unitLabel;
  } else if (selectedFoodMode === 'grams' && gpu > 0) {
    factor = qty / gpu;
    effectiveUnit = 'g';
  } else {
    factor = qty;
    effectiveUnit = pluralizeUnitLabel(food.unitLabel, qty);
  }
  let subKcal = 0;
  let subP = 0;
  let subC = 0;
  let subF = 0;
  const excludedNames = [];
  if (!food.isOnline && Array.isArray(food.components)) {
    food.components.forEach((cp, idx) => {
      if (selectedFoodExcludedIdx.has(idx)) {
        subKcal += (Number(cp.kcal) || 0) * factor;
        subP += (Number(cp.protein) || 0) * factor;
        subC += (Number(cp.carbs) || 0) * factor;
        subF += (Number(cp.fat) || 0) * factor;
        excludedNames.push(cp.name.toLowerCase());
      }
    });
  }
  let addKcal = 0;
  let addP = 0;
  let addC = 0;
  let addF = 0;
  const extraNames = [];
  for (const ex of selectedFoodExtras) {
    addKcal += Number(ex.kcal) || 0;
    addP += Number(ex.protein) || 0;
    addC += Number(ex.carbs) || 0;
    addF += Number(ex.fat) || 0;
    extraNames.push(ex.name);
  }
  return {
    food,
    qty,
    effectiveUnit,
    excludedNames,
    extraNames,
    kcal: Math.max(0, food.kcal * factor - subKcal) + addKcal,
    protein: Math.max(0, food.p * factor - subP) + addP,
    carbs: Math.max(0, food.c * factor - subC) + addC,
    fat: Math.max(0, food.f * factor - subF) + addF
  };
}

export function updateSelectedFoodPreview() {
  const el = document.getElementById('food-preview-pills');
  if (!el) return;
  const calc = computeSelectedFoodMacros();
  if (!calc) {
    el.innerHTML = '<span class="muted-text">Ingresa una cantidad mayor a 0.</span>';
    return;
  }
  el.innerHTML = formatMacroStripHtml(calc.kcal, calc.protein, calc.carbs, calc.fat);
}

export function setNutritionSubTab(tabName) {
  const valid = ['hoy', 'anadir', 'favoritas'];
  setActiveNutritionTab(valid.includes(tabName) ? tabName : 'hoy');
  saveNavState();
}

export function renderNutritionView() {
  const todayISO = toLocalISODate();
  const isToday = nutritionDate === todayISO;
  const dayPretty = formatWeekdayDayMonth(nutritionDate);
  document.getElementById('nutrition-date-label').textContent = isToday
    ? `${dayPretty} · Hoy`
    : dayPretty;

  const nutrTodayBtn = document.getElementById('btn-nutrition-today');
  if (nutrTodayBtn) {
    nutrTodayBtn.disabled = isToday;
    nutrTodayBtn.classList.toggle('is-away', !isToday);
  }

  renderNutritionWeekStrip();

  const goal = state.nutritionGoal;
  const totals = computeDayNutritionTotals(nutritionDate);
  const kcalPct = goal.kcal > 0 ? Math.round((totals.kcal / goal.kcal) * 100) : 0;
  const diff = goal.kcal - totals.kcal;
  let statusText = `Faltan ${fmtNum(Math.max(0, diff), 0)} kcal`;
  if (totals.kcal > 0 && kcalPct >= 90 && kcalPct <= 110) statusText = 'Meta calórica cumplida';
  else if (kcalPct > 110) statusText = `Excedente de ${fmtNum(Math.abs(diff), 0)} kcal`;

  const remEl = document.getElementById('kcal-remaining');
  const remLblEl = document.getElementById('kcal-remaining-label');
  if (remEl) {
    remEl.textContent = diff >= 0 ? fmtNum(diff, 0) : `+${fmtNum(Math.abs(diff), 0)}`;
  }
  if (remLblEl) {
    remLblEl.textContent = diff >= 0 ? 'kcal restantes' : 'kcal excedidas';
  }
  document.getElementById('kcal-consumed').textContent = fmtNum(totals.kcal, 0);
  document.getElementById('kcal-target').textContent = `/ ${fmtNum(goal.kcal, 0)} kcal meta`;
  document.getElementById('kcal-percent').textContent = `${kcalPct}% de la meta`;
  document.getElementById('kcal-status-text').textContent = statusText;

  const circ = 2 * Math.PI * 58; // 364.42
  const kcalOffset = String(circ * (1 - clamp(kcalPct, 0, 100) / 100));
  const ring = document.getElementById('kcal-ring-fill');
  ring.classList.toggle('is-empty', totals.kcal <= 0);
  ring.classList.toggle('is-warn', kcalPct > 110 && kcalPct <= 120);
  ring.classList.toggle('is-over', kcalPct > 120);

  document.getElementById('macro-protein-val').textContent = `${fmtNum(totals.protein, 0)}g / ${goal.protein}g`;
  document.getElementById('macro-carbs-val').textContent = `${fmtNum(totals.carbs, 0)}g / ${goal.carbs}g`;
  document.getElementById('macro-fat-val').textContent = `${fmtNum(totals.fat, 0)}g / ${goal.fat}g`;

  const miniCirc = 2 * Math.PI * 25; // 157.08
  const computeMacroRingTarget = (ringEl, pctId, consumed, target) => {
    const pct = target > 0 ? Math.round((consumed / target) * 100) : 0;
    const pctEl = document.getElementById(pctId);
    if (pctEl) pctEl.textContent = `${clamp(pct, 0, 999)}%`;
    if (ringEl) ringEl.classList.toggle('is-empty', consumed <= 0);
    return String(miniCirc * (1 - clamp(pct, 0, 100) / 100));
  };
  const ringP = document.getElementById('ring-protein');
  const ringC = document.getElementById('ring-carbs');
  const ringF = document.getElementById('ring-fat');
  const protOffset = computeMacroRingTarget(ringP, 'ring-protein-pct', totals.protein, goal.protein);
  const carbsOffset = computeMacroRingTarget(ringC, 'ring-carbs-pct', totals.carbs, goal.carbs);
  const fatOffset = computeMacroRingTarget(ringF, 'ring-fat-pct', totals.fat, goal.fat);
  const nutrViewEl = document.getElementById('view-nutricion');
  const shouldAnimateEntry = nutrViewEl?.dataset.justEntered === '1'
    && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  if (shouldAnimateEntry) {
    delete nutrViewEl.dataset.justEntered;
    const ringPairs = [
      [ring, String(circ), kcalOffset],
      [ringP, String(miniCirc), protOffset],
      [ringC, String(miniCirc), carbsOffset],
      [ringF, String(miniCirc), fatOffset]
    ];
    ringPairs.forEach(([el, emptyVal]) => {
      if (!el) return;
      el.style.transition = 'none';
      el.style.strokeDashoffset = emptyVal;
    });
    if (ring) void ring.getBoundingClientRect();
    ringPairs.forEach(([el]) => {
      if (el) el.style.transition = '';
    });
    requestAnimationFrame(() => {
      ringPairs.forEach(([el, _emptyVal, finalVal]) => {
        if (el) el.style.strokeDashoffset = finalVal;
      });
    });
  } else {
    if (ring) ring.style.strokeDashoffset = kcalOffset;
    if (ringP) ringP.style.strokeDashoffset = protOffset;
    if (ringC) ringC.style.strokeDashoffset = carbsOffset;
    if (ringF) ringF.style.strokeDashoffset = fatOffset;
  }

  // Fallback null-safe por compatibilidad si existieran barras
  const barP = document.getElementById('bar-protein');
  const barC = document.getElementById('bar-carbs');
  const barF = document.getElementById('bar-fat');
  if (barP) barP.style.width = `${goal.protein > 0 ? clamp((totals.protein / goal.protein) * 100, 0, 100) : 0}%`;
  if (barC) barC.style.width = `${goal.carbs > 0 ? clamp((totals.carbs / goal.carbs) * 100, 0, 100) : 0}%`;
  if (barF) barF.style.width = `${goal.fat > 0 ? clamp((totals.fat / goal.fat) * 100, 0, 100) : 0}%`;

  const formatMacroSub = (consumed, target) => {
    const rem = Math.round(target - consumed);
    if (rem > 0) return `Faltan ${rem} g`;
    if (rem === 0) return 'Meta';
    return `+${Math.abs(rem)} g`;
  };
  const pRangeEl = document.getElementById('macro-protein-range');
  const cRangeEl = document.getElementById('macro-carbs-range');
  const fRangeEl = document.getElementById('macro-fat-range');
  if (pRangeEl) pRangeEl.textContent = formatMacroSub(totals.protein, goal.protein);
  if (cRangeEl) cRangeEl.textContent = formatMacroSub(totals.carbs, goal.carbs);
  if (fRangeEl) fRangeEl.textContent = formatMacroSub(totals.fat, goal.fat);

  syncStaticSlotChipContainers();

  const foodSearchEl = document.getElementById('food-search');
  renderFoodResults(foodSearchEl ? foodSearchEl.value : '');
  if (!selectedFoodId || !findFoodById(selectedFoodId)) {
    setSelectedFoodId(null);
    renderSelectedFoodPanel();
  }

  const meals = getMealsForDate(nutritionDate);
  const mealsCountEl = document.getElementById('meals-count');
  if (mealsCountEl) {
    mealsCountEl.textContent = meals.length > 0
      ? `${fmtNum(totals.kcal, 0)} kcal · ${fmtNum(totals.protein, 0)} g prot`
      : '0 comidas';
  }

  const mealsEl = document.getElementById('meals-list');
  if (!meals.length) {
    mealsEl.innerHTML = '<div class="empty-state"><strong>Sin comidas registradas</strong>Toca "Registrar alimento" para sumar tu primera comida del día.</div>';
  } else {
    const slotOrder = ['desayuno', 'almuerzo', 'merienda', 'snacks', 'otros'];
    const grouped = new Map();
    for (const s of slotOrder) grouped.set(s, []);
    for (const m of meals) {
      const sl = resolveMealSlot(m);
      if (!grouped.has(sl)) grouped.set(sl, []);
      grouped.get(sl).push(m);
    }
    mealsEl.innerHTML = slotOrder
      .filter((sl) => (grouped.get(sl) || []).length > 0)
      .map((sl) => {
        const list = grouped.get(sl);
        const subKcal = list.reduce((a, x) => a + (Number(x.kcal) || 0), 0);
        const subP = list.reduce((a, x) => a + (Number(x.protein) || 0), 0);
        const cardsHtml = list.map((m) => {
          const portionTxt = (Number.isFinite(Number(m.qty)) && m.qtyUnit) ? `${fmtNum(Number(m.qty), 1)} ${m.qtyUnit}` : '';
          const metaParts = [portionTxt, m.time].filter(Boolean).join(' · ');
          const isFav = isMealFavorite(m);
          return `
            <article class="meal-card meal-card-compact">
              <div class="meal-compact-top">
                <div class="meal-info">
                  <h4 class="meal-name">${escapeHtml(m.name)}</h4>
                  ${metaParts ? `<span class="meal-meta-muted">${escapeHtml(metaParts)}</span>` : ''}
                </div>
                <div class="meal-actions">
                  <button type="button" class="icon-btn-tiny btn-fav-meal${isFav ? ' is-favorited' : ''}" data-action="save-meal-fav" data-meal-id="${escapeHtml(m.id)}" title="${isFav ? 'Quitar de favoritos' : 'Guardar en favoritos'}" aria-label="${isFav ? 'Quitar de favoritos' : 'Guardar en favoritos'}" aria-pressed="${isFav}">${starIconSvg(isFav, 16)}</button>
                  <button type="button" class="icon-btn-tiny" data-action="edit-meal" data-meal-id="${escapeHtml(m.id)}" title="Editar" aria-label="Editar ${escapeHtml(m.name)}">${icon('edit', 15)}</button>
                  <button type="button" class="icon-btn-tiny danger" data-action="delete-meal" data-meal-id="${escapeHtml(m.id)}" title="Borrar" aria-label="Borrar ${escapeHtml(m.name)}">${icon('trash', 15)}</button>
                </div>
              </div>
              <p class="meal-compact-macros">
                <strong class="meal-kcal-accent">${fmtNum(m.kcal, 0)}\u00A0kcal</strong>
                <span aria-hidden="true">·</span>
                <span>Prot\u00A0${fmtNum(m.protein, 0)}\u00A0g · Carbos\u00A0${fmtNum(m.carbs, 0)}\u00A0g · Grasas\u00A0${fmtNum(m.fat, 0)}\u00A0g</span>
              </p>
            </article>
          `;
        }).join('');
        const isKnownSlot = MEAL_SLOTS.some((ms) => ms.id === sl);
        const slotLbl = getMealSlotLabel(sl);
        return `
          <div class="meal-slot-group" data-slot-group-section="${escapeHtml(sl)}">
            <div class="meal-slot-group-head">
              <h4 class="meal-slot-group-title">${escapeHtml(slotLbl)}</h4>
              <div class="meal-slot-group-right">
                <span class="meal-slot-group-sub">${fmtNum(subKcal, 0)} kcal · ${fmtNum(subP, 0)} g prot</span>
                ${isKnownSlot ? `<button type="button" class="meal-slot-quick-add" data-open-logger-slot="${escapeHtml(sl)}" aria-label="Añadir alimento a ${escapeHtml(slotLbl)}">+ Añadir</button>` : ''}
              </div>
            </div>
            ${cardsHtml}
          </div>
        `;
      }).join('');
  }

  renderFavoritesAndRecipesLists();
}

export function renderFavoritesAndRecipesLists() {
  const qRaw = document.getElementById('food-search')?.value ?? favSearchQuery;
  const qNorm = normalizeText(qRaw);
  const allRecipes = Array.isArray(state.customRecipes) ? state.customRecipes : [];
  const allFavs = Array.isArray(state.favoriteMeals) ? state.favoriteMeals : [];

  const filteredRecipes = qNorm
    ? allRecipes.filter((r) => normalizeText(r.name).includes(qNorm) || (Array.isArray(r.ingredients) && r.ingredients.some((i) => normalizeText(i.name).includes(qNorm))))
    : allRecipes;
  const filteredFavs = qNorm
    ? allFavs.filter((f) => normalizeText(f.name).includes(qNorm))
    : allFavs;

  const recipesEl = document.getElementById('recipes-list');
  if (recipesEl) {
    if (!allRecipes.length) {
      recipesEl.innerHTML = '<div class="empty-state"><strong>Sin recetas guardadas</strong>Pulsa "Nueva receta" para combinar ingredientes y guardarlos.</div>';
    } else if (!filteredRecipes.length) {
      recipesEl.innerHTML = '<div class="empty-state"><strong>Sin coincidencias</strong>Prueba con otro término en tus recetas.</div>';
    } else {
      recipesEl.innerHTML = filteredRecipes.map((r) => {
        const ingCount = Array.isArray(r.ingredients) ? r.ingredients.length : 0;
        return `
          <div class="logger-row">
            <button type="button" class="logger-row-main" data-action="add-recipe-to-day" data-recipe-id="${escapeHtml(r.id)}">
              <span class="logger-row-title">${escapeHtml(r.name)}</span>
              <span class="logger-row-sub">${ingCount}\u00A0ing. · ${fmtNum(r.kcal, 0)}\u00A0kcal · Prot\u00A0${fmtNum(r.protein, 0)}\u00A0g</span>
            </button>
            <div class="logger-row-actions">
              <button type="button" class="icon-btn-tiny" data-action="edit-recipe" data-recipe-id="${escapeHtml(r.id)}" aria-label="Editar ${escapeHtml(r.name)}">${icon('edit', 15)}</button>
              <button type="button" class="icon-btn-tiny danger" data-action="delete-recipe" data-recipe-id="${escapeHtml(r.id)}" aria-label="Borrar ${escapeHtml(r.name)}">${icon('trash', 15)}</button>
              <button type="button" class="logger-add-btn" data-action="add-recipe-to-day" data-recipe-id="${escapeHtml(r.id)}" aria-label="Añadir ${escapeHtml(r.name)}">${LOGGER_PLUS_SVG}</button>
            </div>
          </div>
        `;
      }).join('');
    }
  }

  const favEl = document.getElementById('favorites-list');
  if (!favEl) return;
  if (!allFavs.length) {
    favEl.innerHTML = '<div class="empty-state"><strong>Sin comidas favoritas</strong>Guarda tus comidas frecuentes para sumarlas con un toque.</div>';
  } else if (!filteredFavs.length) {
    favEl.innerHTML = '<div class="empty-state"><strong>Sin coincidencias</strong>Prueba con otro término en tus favoritos.</div>';
  } else {
    favEl.innerHTML = filteredFavs.map((f) => {
      const baseLbl = Number(f.portionGrams) > 0 ? `${fmtNum(f.portionGrams, 0)}\u00A0g` : '1\u00A0porción';
      return `
        <div class="logger-row">
          <button type="button" class="logger-row-main" data-action="add-fav-to-day" data-fav-id="${escapeHtml(f.id)}">
            <span class="logger-row-title">${escapeHtml(f.name)}</span>
            <span class="logger-row-sub">${escapeHtml(baseLbl)} · ${fmtNum(f.kcal, 0)}\u00A0kcal · Prot\u00A0${fmtNum(f.protein, 0)}\u00A0g</span>
          </button>
          <div class="logger-row-actions">
            <button type="button" class="icon-btn-tiny" data-action="edit-fav" data-fav-id="${escapeHtml(f.id)}" aria-label="Editar ${escapeHtml(f.name)}">${icon('edit', 15)}</button>
            <button type="button" class="icon-btn-tiny danger" data-action="delete-fav" data-fav-id="${escapeHtml(f.id)}" aria-label="Borrar ${escapeHtml(f.name)}">${icon('trash', 15)}</button>
            <button type="button" class="logger-add-btn" data-action="add-fav-to-day" data-fav-id="${escapeHtml(f.id)}" aria-label="Añadir ${escapeHtml(f.name)}">${LOGGER_PLUS_SVG}</button>
          </div>
        </div>
      `;
    }).join('');
  }
}

function syncEditMealModeUI() {
  const unitWrap = document.getElementById('meal-edit-unit-wrap');
  const hintEl = document.getElementById('meal-edit-grams-hint');
  const qtyLabel = document.getElementById('meal-edit-qty-label');
  const minusBtn = document.getElementById('btn-meal-qty-minus');
  const plusBtn = document.getElementById('btn-meal-qty-plus');
  if (!editMealState) {
    if (unitWrap) unitWrap.hidden = true;
    return;
  }
  const hasToggle = editMealState.portionGrams > 0;
  if (unitWrap) unitWrap.hidden = !hasToggle;
  if (hasToggle && hintEl) {
    const uLbl = editMealState.portionUnit || 'porción';
    hintEl.textContent = `1 ${uLbl} ≈ ${fmtNum(editMealState.portionGrams, 0)} g`;
  }
  document.querySelectorAll('[data-edit-meal-mode]').forEach((b) => {
    const act = b.dataset.editMealMode === editMealState.mode;
    b.classList.toggle('is-active', act);
    b.setAttribute('aria-pressed', String(act));
  });
  if (qtyLabel) {
    qtyLabel.textContent = editMealState.unit === '×'
      ? 'Cantidad (multiplicador ×)'
      : `Cantidad (${editMealState.unit})`;
  }
  if (minusBtn) minusBtn.setAttribute('aria-label', isPer100Unit(editMealState.unit) ? 'Reducir 10 gramos' : 'Reducir cantidad');
  if (plusBtn) plusBtn.setAttribute('aria-label', isPer100Unit(editMealState.unit) ? 'Aumentar 10 gramos' : 'Aumentar cantidad');
}

function switchEditMealMode(nextMode) {
  if (!editMealState || editMealState.portionGrams <= 0) return;
  const target = nextMode === 'grams' ? 'grams' : 'portion';
  if (target === editMealState.mode) return;
  const pg = editMealState.portionGrams;
  if (target === 'grams') {
    const curRef = editMealState.ref || 1;
    const perPortionScale = 1 / curRef;
    const baseKcal = editMealState.baseMacros.kcal * perPortionScale;
    const baseP = editMealState.baseMacros.protein * perPortionScale;
    const baseC = editMealState.baseMacros.carbs * perPortionScale;
    const baseF = editMealState.baseMacros.fat * perPortionScale;
    const newGrams = Math.max(1, Math.round(editMealState.amount * pg * 10) / 10);
    const scale100 = 100 / pg;
    editMealState.mode = 'grams';
    editMealState.unit = 'g';
    editMealState.ref = 100;
    editMealState.baseMacros = {
      kcal: baseKcal * scale100,
      protein: baseP * scale100,
      carbs: baseC * scale100,
      fat: baseF * scale100
    };
    editMealState.amount = newGrams;
  } else {
    const curRef = editMealState.ref || 100;
    const per100Scale = 100 / curRef;
    const baseKcal = editMealState.baseMacros.kcal * per100Scale;
    const baseP = editMealState.baseMacros.protein * per100Scale;
    const baseC = editMealState.baseMacros.carbs * per100Scale;
    const baseF = editMealState.baseMacros.fat * per100Scale;
    const newPortions = Math.max(0.05, Math.round((editMealState.amount / pg) * 100) / 100);
    const scalePortion = pg / 100;
    editMealState.mode = 'portion';
    editMealState.unit = editMealState.portionUnit || 'porción';
    editMealState.ref = 1;
    editMealState.baseMacros = {
      kcal: baseKcal * scalePortion,
      protein: baseP * scalePortion,
      carbs: baseC * scalePortion,
      fat: baseF * scalePortion
    };
    editMealState.amount = newPortions;
  }
  syncEditMealModeUI();
  applyEditMealQtyChange(editMealState.amount, true);
}

export function renderFavAddControls(syncInput = false) {
  const unitWrap = document.getElementById('fav-add-unit-wrap');
  const hintEl = document.getElementById('fav-add-grams-hint');
  const qtyLabelEl = document.getElementById('fav-add-qty-label');
  const refEl = document.getElementById('fav-add-portion-ref');
  const chipsEl = document.getElementById('fav-add-mult-chips');
  const inp = document.getElementById('fav-mult-input');
  const minusBtn = document.getElementById('btn-fav-mult-minus');
  const plusBtn = document.getElementById('btn-fav-mult-plus');
  if (!pendingFavAdd) return;

  const { type, item } = pendingFavAdd;
  const hasGrams = favAddPortionGrams > 0;
  if (!hasGrams) favAddMode = 'portion';
  const isGrams = hasGrams && favAddMode === 'grams';

  if (unitWrap) unitWrap.hidden = !hasGrams;
  if (hasGrams && hintEl) {
    const unitLbl = type === 'recipe' ? '1 receta' : '1 porción';
    hintEl.textContent = `${unitLbl} ≈ ${fmtNum(favAddPortionGrams, 0)} g`;
  }
  document.querySelectorAll('[data-fav-unit-mode]').forEach((b) => {
    const act = b.dataset.favUnitMode === favAddMode;
    b.classList.toggle('is-active', act);
    b.setAttribute('aria-pressed', String(act));
  });
  if (qtyLabelEl) qtyLabelEl.textContent = isGrams ? 'Cantidad (g)' : 'Porciones';
  if (refEl) {
    if (isGrams) {
      const kcal100 = ((Number(item.kcal) || 0) / favAddPortionGrams) * 100;
      refEl.textContent = `100 g = ${fmtNum(kcal100, 0)} kcal`;
    } else {
      const unitLbl = type === 'recipe' ? '1 receta' : '1 porción';
      refEl.textContent = `${unitLbl} = ${fmtNum(item.kcal, 0)} kcal`;
    }
  }
  if (chipsEl) {
    const chipVals = isGrams ? getFavGramChips(favAddPortionGrams) : [0.5, 1, 1.5, 2];
    chipsEl.setAttribute('aria-label', isGrams ? 'Atajos en gramos' : 'Atajos de porciones');
    chipsEl.innerHTML = chipVals.map((v) => {
      const act = Math.abs(v - favAddMult) < 0.001;
      const lbl = isGrams ? `${v} g` : String(v);
      return `<button type="button" class="qty-chip ${act ? 'is-active' : ''}" data-fav-mult="${v}" aria-pressed="${act}">${escapeHtml(lbl)}</button>`;
    }).join('');
  }
  if (inp) {
    inp.min = isGrams ? '1' : '0.1';
    inp.max = isGrams ? '5000' : '20';
    inp.placeholder = isGrams ? String(favAddPortionGrams) : '1';
    inp.setAttribute('aria-label', isGrams ? 'Cantidad en gramos' : 'Número de porciones');
  }
  if (minusBtn) minusBtn.setAttribute('aria-label', isGrams ? 'Restar 10 gramos' : 'Restar 0.25 porciones');
  if (plusBtn) plusBtn.setAttribute('aria-label', isGrams ? 'Sumar 10 gramos' : 'Sumar 0.25 porciones');
  updateFavAddSummary(syncInput);
}

export function updateFavAddSummary(syncInput = false) {
  const sumEl = document.getElementById('fav-add-summary');
  if (!sumEl || !pendingFavAdd) return;
  const it = pendingFavAdd.item;
  const rawQty = Number.isFinite(favAddMult) && favAddMult > 0 ? favAddMult : (favAddMode === 'grams' ? favAddPortionGrams : 1);
  const factor = (favAddMode === 'grams' && favAddPortionGrams > 0) ? (rawQty / favAddPortionGrams) : rawQty;
  sumEl.innerHTML = formatMacroStripHtml(
    (Number(it.kcal) || 0) * factor,
    (Number(it.protein) || 0) * factor,
    (Number(it.carbs) || 0) * factor,
    (Number(it.fat) || 0) * factor
  );
  if (syncInput) {
    const inp = document.getElementById('fav-mult-input');
    if (inp) inp.value = String(Math.round(rawQty * 100) / 100);
  }
  document.querySelectorAll('[data-fav-mult]').forEach((b) => {
    const act = Math.abs(Number(b.dataset.favMult) - rawQty) < 0.001;
    b.classList.toggle('is-active', act);
    b.setAttribute('aria-pressed', String(act));
  });
}

export function openFavAddModal(type, item) {
  if (!item) return;
  pendingFavAdd = { type, item };
  favAddSlot = getActiveDefaultMealSlot();
  favAddMode = 'portion';
  favAddMult = 1;
  favAddPortionGrams = Number(item.portionGrams) > 0
    ? Number(item.portionGrams)
    : (type === 'recipe' ? computeRecipePortionGrams(item.ingredients) : 0);
  const titleEl = document.getElementById('modal-fav-add-title');
  if (titleEl) titleEl.textContent = item.name;
  syncStaticSlotChipContainers();
  renderFavAddControls(true);
  openDialog('modal-fav-add');
}

// -------------------- Armador de platos / recetas propias --------------------
function normalizeIngredientUnitKey(unit) {
  const clean = normalizeText(String(unit || '').trim());
  if (!clean) return 'unidad';
  if (clean === 'g' || clean === 'gr' || clean === 'gramo' || clean === 'gramos') return 'g';
  if (clean === 'ml' || clean === 'mililitro' || clean === 'mililitros') return 'ml';
  if (clean === 'kg' || clean === 'kilogramo' || clean === 'kilogramos') return 'kg';
  return clean.split(/\s+/).map(stemEsToken).join(' ');
}

function isWeightOrVolumeUnit(unit) {
  const key = normalizeIngredientUnitKey(unit);
  return key === 'g' || key === 'ml';
}

function formatRecipeQtyInputValue(val) {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return '1';
  const rounded = Math.round(num * 100) / 100;
  return String(rounded);
}

function attachIngredientUnitBase(ing) {
  const safeQty = Math.max(0.01, Number(ing?.qty) || 1);
  const rawUnit = String(ing?.qtyUnit || 'g').trim() || 'g';
  const baseUnitKey = normalizeIngredientUnitKey(rawUnit);
  const baseG = Number(ing?.grams) > 0
    ? Number(ing.grams) / safeQty
    : (baseUnitKey === 'g' || baseUnitKey === 'ml' ? 1 : (baseUnitKey === 'kg' ? 1000 : 0));
  return {
    foodId: typeof ing?.foodId === 'string' ? ing.foodId : '',
    name: String(ing?.name || 'Ingrediente').trim().slice(0, 60) || 'Ingrediente',
    qty: Math.round(safeQty * 100) / 100,
    qtyUnit: rawUnit,
    ...(Number(ing?.grams) > 0 ? { grams: Math.round(Number(ing.grams) * 10) / 10 } : {}),
    kcal: Math.max(0, Number(ing?.kcal) || 0),
    protein: Math.max(0, Number(ing?.protein) || 0),
    carbs: Math.max(0, Number(ing?.carbs) || 0),
    fat: Math.max(0, Number(ing?.fat) || 0),
    _unitBase: {
      unitKey: baseUnitKey,
      rawUnit,
      kcal: Math.max(0, Number(ing?.kcal) || 0) / safeQty,
      protein: Math.max(0, Number(ing?.protein) || 0) / safeQty,
      carbs: Math.max(0, Number(ing?.carbs) || 0) / safeQty,
      fat: Math.max(0, Number(ing?.fat) || 0) / safeQty,
      grams: baseG
    }
  };
}

function stripDraftIngredientMeta(ing) {
  const out = {
    foodId: typeof ing?.foodId === 'string' ? ing.foodId : '',
    name: String(ing?.name || 'Ingrediente').trim().slice(0, 60) || 'Ingrediente',
    qty: Math.round(Math.max(0, Number(ing?.qty) || 0) * 100) / 100,
    qtyUnit: String(ing?.qtyUnit || 'g').trim().slice(0, 20) || 'g',
    kcal: Number((Math.max(0, Number(ing?.kcal) || 0)).toFixed(1)),
    protein: Number((Math.max(0, Number(ing?.protein) || 0)).toFixed(1)),
    carbs: Number((Math.max(0, Number(ing?.carbs) || 0)).toFixed(1)),
    fat: Number((Math.max(0, Number(ing?.fat) || 0)).toFixed(1))
  };
  if (Number.isFinite(Number(ing?.grams)) && Number(ing.grams) > 0) {
    out.grams = Math.round(Number(ing.grams) * 10) / 10;
  }
  return out;
}

function scaleIngredientsList(ings, factor) {
  const f = Math.max(0, Number(factor) || 0);
  return (Array.isArray(ings) ? ings : []).map((ing) => {
    const clean = stripDraftIngredientMeta(ing);
    const scaled = {
      ...clean,
      qty: Math.round(clean.qty * f * 100) / 100,
      kcal: Number((clean.kcal * f).toFixed(1)),
      protein: Number((clean.protein * f).toFixed(1)),
      carbs: Number((clean.carbs * f).toFixed(1)),
      fat: Number((clean.fat * f).toFixed(1))
    };
    if (scaled.grams > 0) scaled.grams = Math.round(scaled.grams * f * 10) / 10;
    const food = scaled.foodId ? findFoodById(scaled.foodId) : null;
    if (food && food.base === 'unidad' && !isWeightOrVolumeUnit(scaled.qtyUnit)) {
      scaled.qtyUnit = pluralizeUnitLabel(food.unitLabel, scaled.qty);
    }
    return scaled;
  });
}

function recalcDraftIngredient(ing, nextQty) {
  if (!ing) return;
  if (!ing._unitBase) {
    Object.assign(ing, attachIngredientUnitBase(ing));
  }
  const safeQty = Math.round(Math.max(0.05, Number(nextQty) || 0.05) * 100) / 100;
  const b = ing._unitBase;
  ing.qty = safeQty;
  ing.kcal = Number((b.kcal * safeQty).toFixed(1));
  ing.protein = Number((b.protein * safeQty).toFixed(1));
  ing.carbs = Number((b.carbs * safeQty).toFixed(1));
  ing.fat = Number((b.fat * safeQty).toFixed(1));
  if (b.grams > 0) ing.grams = Math.round(b.grams * safeQty * 10) / 10;
  else delete ing.grams;
  const food = ing.foodId ? findFoodById(ing.foodId) : null;
  if (food && food.base === 'unidad' && !isWeightOrVolumeUnit(b.unitKey)) {
    ing.qtyUnit = pluralizeUnitLabel(food.unitLabel, safeQty);
  } else {
    ing.qtyUnit = b.rawUnit || ing.qtyUnit;
  }
}

function formatIngredientMacrosLine(ing) {
  return `${fmtNum(ing.kcal, 0)} kcal · Prot ${fmtNum(ing.protein, 1)} g · Carbos ${fmtNum(ing.carbs, 1)} g · Grasas ${fmtNum(ing.fat, 1)} g`;
}

function renderRecipeTotalsOnly() {
  const totalsEl = document.getElementById('recipe-totals');
  if (!totalsEl) return;
  const t = computeRecipeTotals(recipeDraftIngredients);
  totalsEl.innerHTML = renderMacroChipsHtml({
    kcal: t.kcal,
    protein: t.protein,
    carbs: t.carbs,
    fat: t.fat,
    kcalText: `${fmtNum(t.kcal, 0)} kcal`,
    decimals: 1,
    compact: false
  });
}

function stripMealBaseNameRaw(name) {
  return String(name || '').replace(TRAILING_QTY_RE, '').trim();
}

function stripMealBaseName(name) {
  return normalizeText(stripMealBaseNameRaw(name));
}

function findTodayMealsForRecipe(recipeId, recipeName, origName = '') {
  const todayISO = toLocalISODate();
  const list = getMealsForDate(todayISO);
  if (!list.length) return [];
  const nameKey = stripMealBaseName(recipeName);
  const origKey = stripMealBaseName(origName);
  return list.filter((m) => {
    if (recipeId && m.recipeId && m.recipeId === recipeId) return true;
    const mKey = stripMealBaseName(m.name);
    if (!mKey) return false;
    return (nameKey && mKey === nameKey) || (origKey && mKey === origKey);
  });
}

function updateMealEntryFromRecipe(mealEntry, payload, keepSlot = true) {
  if (!mealEntry || !payload) return;
  const t = payload.totals;
  mealEntry.name = payload.name.trim().slice(0, 100);
  mealEntry.kcal = Math.max(0, Number(t.kcal) || 0);
  mealEntry.protein = Math.max(0, Number(t.protein) || 0);
  mealEntry.carbs = Math.max(0, Number(t.carbs) || 0);
  mealEntry.fat = Math.max(0, Number(t.fat) || 0);
  if (!keepSlot && payload.mealSlot) mealEntry.mealSlot = payload.mealSlot;
  mealEntry.amount = 1;
  mealEntry.unit = 'plato';
  mealEntry.qty = 1;
  mealEntry.qtyUnit = 'plato';
  if (payload.portionGrams > 0) mealEntry.portionGrams = payload.portionGrams;
  else delete mealEntry.portionGrams;
  mealEntry.baseMacros = {
    kcal: Number(t.kcal) || 0,
    protein: Number(t.protein) || 0,
    carbs: Number(t.carbs) || 0,
    fat: Number(t.fat) || 0
  };
  if (payload.recipeId) mealEntry.recipeId = payload.recipeId;
  if (Array.isArray(payload.ingredients) && payload.ingredients.length) {
    mealEntry.ingredients = payload.ingredients.map(stripDraftIngredientMeta);
  }
}

function resolveMealRecipeSource(meal) {
  if (!meal) return null;
  const recipes = Array.isArray(state.customRecipes) ? state.customRecipes : [];
  const linked = meal.recipeId
    ? recipes.find((r) => r.id === meal.recipeId)
    : recipes.find((r) => normalizeText(r.name) === stripMealBaseName(meal.name));
  if (Array.isArray(meal.ingredients) && meal.ingredients.length) {
    return {
      ingredients: meal.ingredients,
      recipeId: linked ? linked.id : (meal.recipeId || ''),
      recipeName: stripMealBaseNameRaw(meal.name) || (linked ? linked.name : meal.name),
      hasLinkedRecipe: Boolean(linked)
    };
  }
  if (linked && Array.isArray(linked.ingredients) && linked.ingredients.length) {
    const baseKcal = Number(linked.kcal) || 0;
    const mealKcal = Number(meal.kcal) || 0;
    let factor = 1;
    if (meal.unit === 'plato' && Number(meal.amount) > 0) factor = Number(meal.amount);
    else if (baseKcal > 0 && mealKcal > 0) factor = mealKcal / baseKcal;
    return {
      ingredients: scaleIngredientsList(linked.ingredients, factor),
      recipeId: linked.id,
      recipeName: linked.name,
      hasLinkedRecipe: true
    };
  }
  return null;
}

function resetRecipeModalFlowUI() {
  pendingRecipeConflictPayload = null;
  recipeMealEditTarget = null;
  const conflictEl = document.getElementById('recipe-today-conflict');
  const defFooter = document.getElementById('recipe-modal-footer-default');
  const mealFooter = document.getElementById('recipe-modal-footer-meal');
  const slotWrap = document.getElementById('recipe-meal-slot-wrap');
  const saveWrap = document.getElementById('recipe-save-wrap');
  const syncTodayWrap = document.getElementById('recipe-sync-today-wrap');
  const syncTodayCheck = document.getElementById('recipe-sync-today-check');
  const updateTplWrap = document.getElementById('recipe-update-template-wrap');
  const updateTplCheck = document.getElementById('recipe-update-template-check');
  if (conflictEl) conflictEl.hidden = true;
  if (defFooter) defFooter.hidden = false;
  if (mealFooter) mealFooter.hidden = true;
  if (slotWrap) slotWrap.hidden = false;
  if (saveWrap) saveWrap.hidden = false;
  if (syncTodayWrap) syncTodayWrap.hidden = true;
  if (syncTodayCheck) syncTodayCheck.checked = false;
  if (updateTplWrap) updateTplWrap.hidden = true;
  if (updateTplCheck) updateTplCheck.checked = false;
}

function persistRecipeFromDraft(name, cleanedIngs, portionGrams, totals, existingId = '') {
  if (!Array.isArray(state.customRecipes)) state.customRecipes = [];
  const existingIdx = existingId ? state.customRecipes.findIndex((r) => r.id === existingId) : -1;
  const recipeObj = {
    id: existingIdx >= 0 ? state.customRecipes[existingIdx].id : uid('rec'),
    name,
    ingredients: cleanedIngs.map(stripDraftIngredientMeta),
    ...(portionGrams > 0 ? { portionGrams } : {}),
    kcal: Number(totals.kcal.toFixed(1)),
    protein: Number(totals.protein.toFixed(1)),
    carbs: Number(totals.carbs.toFixed(1)),
    fat: Number(totals.fat.toFixed(1))
  };
  if (existingIdx >= 0) state.customRecipes[existingIdx] = recipeObj;
  else state.customRecipes.push(recipeObj);
  return { recipeObj, updated: existingIdx >= 0 };
}

function openRecipeModalForMeal(dateStr, mealId) {
  const meal = getMealsForDate(dateStr).find((m) => m.id === mealId);
  if (!meal) return;
  const source = resolveMealRecipeSource(meal);
  if (!source) return;
  closeDialog(document.getElementById('modal-meal'));
  resetRecipeModalFlowUI();
  recipeMealEditTarget = { dateStr, mealId };
  setRecipeEditId(source.recipeId || '');
  recipeOriginalName = source.recipeName || meal.name;
  setRecipeDraftIngredients(source.ingredients.map(attachIngredientUnitBase));
  setRecipePickerFoodId(null);
  setRecipePickerMode('portion');
  document.getElementById('modal-recipe-title').textContent = 'Editar ingredientes';
  document.getElementById('recipe-edit-id').value = recipeEditId;
  document.getElementById('recipe-name').value = source.recipeName || meal.name;
  document.getElementById('recipe-ing-search').value = '';
  const slotWrap = document.getElementById('recipe-meal-slot-wrap');
  const saveWrap = document.getElementById('recipe-save-wrap');
  const defFooter = document.getElementById('recipe-modal-footer-default');
  const mealFooter = document.getElementById('recipe-modal-footer-meal');
  const updateTplWrap = document.getElementById('recipe-update-template-wrap');
  const updateTplCheck = document.getElementById('recipe-update-template-check');
  if (slotWrap) slotWrap.hidden = true;
  if (saveWrap) saveWrap.hidden = true;
  if (defFooter) defFooter.hidden = true;
  if (mealFooter) mealFooter.hidden = false;
  if (updateTplWrap) updateTplWrap.hidden = !source.hasLinkedRecipe;
  if (updateTplCheck) updateTplCheck.checked = false;
  renderRecipeIngResults('');
  renderRecipeIngPicker();
  renderRecipeDraftListAndTotals();
  openDialog('modal-recipe');
}

export function computeRecipeTotals(ings) {
  return (Array.isArray(ings) ? ings : []).reduce((acc, i) => ({
    kcal: acc.kcal + (Number(i.kcal) || 0),
    protein: acc.protein + (Number(i.protein) || 0),
    carbs: acc.carbs + (Number(i.carbs) || 0),
    fat: acc.fat + (Number(i.fat) || 0)
  }), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
}

export function renderRecipeIngResults(query = '') {
  const el = document.getElementById('recipe-ing-results');
  if (!el) return;
  const q = normalizeText(query);
  if (!q) {
    el.innerHTML = '';
    return;
  }
  const list = filterAndRankFoods(getAllFoods(), query).slice(0, 6);
  if (!list.length) {
    el.innerHTML = '<p class="muted-text" style="padding:4px 2px;">Sin coincidencias en tu base local.</p>';
    return;
  }
  el.innerHTML = list.map((f) => {
    const baseText = f.base === '100g' ? `100\u00A0${f.unitLabel}` : `1\u00A0${f.unitLabel}`;
    return `
      <button type="button" class="food-item-btn" data-recipe-pick-food="${escapeHtml(f.id)}">
        <span class="food-item-name">${escapeHtml(f.name)}</span>
        <span class="food-item-meta">${fmtNum(f.kcal, 0)}\u00A0kcal · Prot.\u00A0${fmtNum(f.p, 1)}\u00A0g · Carbos\u00A0${fmtNum(f.c, 1)}\u00A0g · Grasas\u00A0${fmtNum(f.f, 1)}\u00A0g / ${escapeHtml(baseText)}</span>
      </button>
    `;
  }).join('');
}

export function computeRecipePickerCalc() {
  const food = recipePickerFoodId ? findFoodById(recipePickerFoodId) : null;
  const qtyEl = document.getElementById('recipe-ing-qty');
  if (!food || !qtyEl) return null;
  const qty = parseDecimal(qtyEl.value);
  if (!Number.isFinite(qty) || qty <= 0) return null;
  const gpu = getFoodGramsPerUnit(food);
  let factor;
  let qtyUnit;
  if (food.base === '100g') {
    factor = qty / 100;
    qtyUnit = food.unitLabel;
  } else if (recipePickerMode === 'grams' && gpu > 0) {
    factor = qty / gpu;
    qtyUnit = 'g';
  } else {
    factor = qty;
    qtyUnit = pluralizeUnitLabel(food.unitLabel, qty);
  }
  return {
    food,
    qty,
    qtyUnit,
    kcal: food.kcal * factor,
    protein: food.p * factor,
    carbs: food.c * factor,
    fat: food.f * factor
  };
}

export function updateRecipePickerPreview() {
  const el = document.getElementById('recipe-picker-preview');
  if (!el) return;
  const calc = computeRecipePickerCalc();
  if (!calc) {
    el.textContent = 'Ingresa una cantidad mayor a 0.';
    return;
  }
  el.textContent = `${fmtNum(calc.kcal, 0)} kcal · Prot ${fmtNum(calc.protein, 1)} g · Carbos ${fmtNum(calc.carbs, 1)} g · Grasas ${fmtNum(calc.fat, 1)} g`;
}

export function renderRecipeIngPicker() {
  const box = document.getElementById('recipe-ing-picker');
  const searchBlock = document.getElementById('recipe-search-block');
  if (!box) return;
  const food = recipePickerFoodId ? findFoodById(recipePickerFoodId) : null;
  if (!food) {
    box.hidden = true;
    box.innerHTML = '';
    if (searchBlock) searchBlock.hidden = false;
    return;
  }
  if (searchBlock) searchBlock.hidden = true;
  const is100 = food.base === '100g';
  const gpu = getFoodGramsPerUnit(food);
  const hasGramsToggle = !is100 && gpu > 0;
  if (!hasGramsToggle) setRecipePickerMode('portion');
  const isGramsMode = hasGramsToggle && recipePickerMode === 'grams';
  const chips = getSmartPortionChips(food, recipePickerMode);
  const defaultQty = is100 ? 100 : (isGramsMode ? gpu : 1);
  const unitDisplay = is100 ? food.unitLabel : (isGramsMode ? 'g' : pluralizeUnitLabel(food.unitLabel, 1));

  box.hidden = false;
  box.innerHTML = `
    <div class="recipe-picker-head">
      <h4 class="recipe-picker-name">${escapeHtml(food.name)}</h4>
      <button type="button" class="icon-btn-tiny" id="btn-recipe-picker-cancel" aria-label="Cancelar ingrediente">${icon('close', 16)}</button>
    </div>
    ${hasGramsToggle ? `
      <div class="food-mode-bar">
        <div class="segmented" role="group" aria-label="Modo de cantidad del ingrediente">
          <button type="button" class="seg-btn ${!isGramsMode ? 'is-active' : ''}" data-recipe-mode="portion" aria-pressed="${!isGramsMode}">Porción</button>
          <button type="button" class="seg-btn ${isGramsMode ? 'is-active' : ''}" data-recipe-mode="grams" aria-pressed="${isGramsMode}">Gramos (g)</button>
        </div>
        <p class="food-grams-hint">1 ${escapeHtml(food.unitLabel)} ≈ ${gpu} g</p>
      </div>
    ` : ''}
    <div class="qty-row">
      <label class="field-label" for="recipe-ing-qty">Cantidad (${escapeHtml(unitDisplay)})</label>
      <input type="number" inputmode="decimal" step="any" min="0" id="recipe-ing-qty" class="input input-num" placeholder="0" value="${defaultQty}">
    </div>
    <div class="qty-chips">
      ${chips.map((c) => `<button type="button" class="qty-chip" data-recipe-qty-chip="${c.qty}">${escapeHtml(c.label)}</button>`).join('')}
    </div>
    <span class="recipe-picker-preview" id="recipe-picker-preview"></span>
    <button type="button" class="btn btn-primary btn-sm btn-block" id="btn-recipe-add-ing">+ Agregar ingrediente</button>
  `;
  updateRecipePickerPreview();
}

export function renderRecipeDraftListAndTotals() {
  const countEl = document.getElementById('recipe-ing-count');
  const listEl = document.getElementById('recipe-ing-list');
  if (countEl) countEl.textContent = String(recipeDraftIngredients.length);
  if (listEl) {
    if (!recipeDraftIngredients.length) {
      listEl.innerHTML = '<p class="muted-text">Busca arriba y agrega los ingredientes de tu plato.</p>';
    } else {
      listEl.innerHTML = recipeDraftIngredients.map((ing, idx) => {
        const isMass = isWeightOrVolumeUnit(ing.qtyUnit);
        const step = isMass ? 10 : 0.5;
        const min = isMass ? 5 : 0.5;
        return `
        <div class="recipe-ing-item" data-recipe-ing-row="${idx}">
          <div class="recipe-ing-top">
            <div class="recipe-ing-info">
              <strong>${escapeHtml(ing.name)}</strong>
              <span data-recipe-ing-macros="${idx}">${escapeHtml(formatIngredientMacrosLine(ing))}</span>
            </div>
            <button type="button" class="icon-btn-tiny danger" data-recipe-remove-idx="${idx}" aria-label="Quitar ${escapeHtml(ing.name)}">${icon('close', 16)}</button>
          </div>
          <div class="recipe-ing-controls">
            <div class="recipe-ing-stepper" role="group" aria-label="Cantidad de ${escapeHtml(ing.name)}">
              <button type="button" class="recipe-qty-step-btn" data-recipe-qty-step="-1" data-recipe-qty-idx="${idx}" aria-label="Reducir cantidad de ${escapeHtml(ing.name)}">−</button>
              <input type="number" inputmode="decimal" step="${step}" min="${min}" class="input input-num recipe-ing-qty-input" data-recipe-qty-input="${idx}" value="${escapeHtml(formatRecipeQtyInputValue(ing.qty))}" aria-label="Cantidad de ${escapeHtml(ing.name)}">
              <button type="button" class="recipe-qty-step-btn" data-recipe-qty-step="1" data-recipe-qty-idx="${idx}" aria-label="Aumentar cantidad de ${escapeHtml(ing.name)}">+</button>
            </div>
            <span class="recipe-ing-unit" data-recipe-ing-unit="${idx}">${escapeHtml(ing.qtyUnit)}</span>
          </div>
        </div>
      `;
      }).join('');
    }
  }
  renderRecipeTotalsOnly();
}

export function openRecipeModal(recipeToEdit = null) {
  resetRecipeModalFlowUI();
  setRecipeEditId(recipeToEdit ? recipeToEdit.id : '');
  recipeOriginalName = recipeToEdit ? recipeToEdit.name : '';
  setRecipeDraftIngredients(recipeToEdit
    ? recipeToEdit.ingredients.map(attachIngredientUnitBase)
    : []);
  setRecipePickerFoodId(null);
  setRecipePickerMode('portion');
  recipeMealSlot = getActiveDefaultMealSlot();
  syncStaticSlotChipContainers();
  document.getElementById('modal-recipe-title').textContent = recipeToEdit ? 'Editar receta' : 'Armar plato / receta';
  document.getElementById('recipe-edit-id').value = recipeEditId;
  document.getElementById('recipe-name').value = recipeToEdit ? recipeToEdit.name : '';
  document.getElementById('recipe-ing-search').value = '';
  document.getElementById('recipe-save-check').checked = true;
  if (recipeToEdit) {
    const todayMatches = findTodayMealsForRecipe(recipeToEdit.id, recipeToEdit.name, recipeOriginalName);
    const syncWrap = document.getElementById('recipe-sync-today-wrap');
    const syncLabel = document.getElementById('recipe-sync-today-label');
    const syncCheck = document.getElementById('recipe-sync-today-check');
    if (todayMatches.length && syncWrap) {
      const latest = todayMatches[todayMatches.length - 1];
      const slotTxt = getMealSlotLabel(resolveMealSlot(latest));
      const timeTxt = latest.time ? ` · ${latest.time}` : '';
      if (syncLabel) syncLabel.textContent = `Actualizar también el registro de hoy (${slotTxt}${timeTxt})`;
      if (syncCheck) syncCheck.checked = false;
      syncWrap.hidden = false;
    }
  }
  renderRecipeIngResults('');
  renderRecipeIngPicker();
  renderRecipeDraftListAndTotals();
  openDialog('modal-recipe');
}

export function saveRecipeAction(addToDay) {
  const name = document.getElementById('recipe-name').value.trim().slice(0, 60);
  if (!name) {
    showToast('Escribe un nombre para tu plato', true);
    return;
  }
  if (!recipeDraftIngredients.length) {
    showToast('Agrega al menos un ingrediente', true);
    return;
  }
  const cleanedIngs = recipeDraftIngredients.map(stripDraftIngredientMeta);
  const totals = computeRecipeTotals(cleanedIngs);
  const portionGrams = computeRecipePortionGrams(cleanedIngs);
  const shouldSaveRecipe = !addToDay || document.getElementById('recipe-save-check').checked;

  // Si se añade a hoy y ya existe un registro de esta receta hoy, pedir confirmación sin duplicar
  if (addToDay && nutritionDate === toLocalISODate()) {
    const todayMatches = findTodayMealsForRecipe(recipeEditId, name, recipeOriginalName);
    if (todayMatches.length > 0) {
      const targetMeal = todayMatches[todayMatches.length - 1];
      const slotLabel = getMealSlotLabel(resolveMealSlot(targetMeal));
      const timeTxt = targetMeal.time ? ` · ${targetMeal.time}` : '';
      pendingRecipeConflictPayload = {
        name,
        recipeId: recipeEditId || '',
        ingredients: cleanedIngs,
        portionGrams,
        totals,
        mealSlot: recipeMealSlot,
        shouldSaveRecipe,
        targetMealId: targetMeal.id
      };
      const conflictEl = document.getElementById('recipe-today-conflict');
      const defFooter = document.getElementById('recipe-modal-footer-default');
      const txtEl = document.getElementById('recipe-conflict-text');
      if (txtEl) {
        txtEl.textContent = `Ya registraste "${name}" hoy (${slotLabel}${timeTxt}). ¿Quieres actualizar esa entrada o añadir otra?`;
      }
      if (defFooter) defFooter.hidden = true;
      if (conflictEl) conflictEl.hidden = false;
      return;
    }
  }

  let savedMsg = 'Plato añadido al día';
  let savedRecipeId = recipeEditId || '';

  if (shouldSaveRecipe) {
    const res = persistRecipeFromDraft(name, cleanedIngs, portionGrams, totals, recipeEditId);
    savedRecipeId = res.recipeObj.id;
    savedMsg = addToDay ? 'Receta guardada y añadida al día' : (res.updated ? 'Receta actualizada' : 'Receta guardada');
  }

  if (!addToDay) {
    const syncWrap = document.getElementById('recipe-sync-today-wrap');
    const syncCheck = document.getElementById('recipe-sync-today-check');
    if (syncWrap && !syncWrap.hidden && syncCheck && syncCheck.checked) {
      const todayMatches = findTodayMealsForRecipe(savedRecipeId, name, recipeOriginalName);
      if (todayMatches.length) {
        updateMealEntryFromRecipe(todayMatches[todayMatches.length - 1], {
          name,
          recipeId: savedRecipeId,
          ingredients: cleanedIngs,
          portionGrams,
          totals
        }, true);
        savedMsg = 'Receta y registro de hoy actualizados';
      }
    }
    saveState();
  } else {
    addMealToDate(nutritionDate, {
      name,
      recipeId: savedRecipeId || undefined,
      ingredients: cleanedIngs,
      kcal: totals.kcal,
      protein: totals.protein,
      carbs: totals.carbs,
      fat: totals.fat,
      mealSlot: recipeMealSlot,
      amount: 1,
      unit: 'plato',
      ...(portionGrams > 0 ? { portionGrams } : {}),
      baseMacros: {
        kcal: Number(totals.kcal) || 0,
        protein: Number(totals.protein) || 0,
        carbs: Number(totals.carbs) || 0,
        fat: Number(totals.fat) || 0
      }
    });
  }

  resetRecipeModalFlowUI();
  closeDialog(document.getElementById('modal-recipe'));
  hooks.refreshAll();
  if (addToDay) showLoggerFeedback(savedMsg);
  else showToast(savedMsg);
}

export function addMealToDate(dateStr, meal) {
  if (!state.mealsByDate[dateStr]) state.mealsByDate[dateStr] = [];
  const validSlot = MEAL_SLOTS.some((s) => s.id === meal.mealSlot)
    ? meal.mealSlot
    : getDefaultMealSlotForTime();
  const entry = {
    id: uid('meal'),
    name: meal.name.trim().slice(0, 100),
    kcal: Math.max(0, Number(meal.kcal) || 0),
    protein: Math.max(0, Number(meal.protein) || 0),
    carbs: Math.max(0, Number(meal.carbs) || 0),
    fat: Math.max(0, Number(meal.fat) || 0),
    time: getCurrentTimeHHMM(),
    mealSlot: validSlot
  };
  if (typeof meal.note === 'string' && meal.note.trim()) entry.note = meal.note.trim().slice(0, 120);
  if (typeof meal.recipeId === 'string' && meal.recipeId.trim()) entry.recipeId = meal.recipeId.trim().slice(0, 64);
  if (Array.isArray(meal.ingredients) && meal.ingredients.length) {
    entry.ingredients = meal.ingredients.map(stripDraftIngredientMeta);
  }
  if (meal.foodId) entry.foodId = meal.foodId;
  if (Number.isFinite(Number(meal.qty))) entry.qty = Number(meal.qty);
  if (meal.qtyUnit) entry.qtyUnit = meal.qtyUnit;
  if (Number.isFinite(Number(meal.amount)) && Number(meal.amount) > 0) entry.amount = Number(meal.amount);
  if (typeof meal.unit === 'string' && meal.unit.trim()) entry.unit = meal.unit.trim().slice(0, 24);
  if (Number.isFinite(Number(meal.portionGrams)) && Number(meal.portionGrams) > 0) {
    entry.portionGrams = Math.round(Number(meal.portionGrams) * 10) / 10;
  }
  if (meal.baseMacros && typeof meal.baseMacros === 'object') {
    entry.baseMacros = {
      kcal: Math.max(0, Number(meal.baseMacros.kcal) || 0),
      protein: Math.max(0, Number(meal.baseMacros.protein) || 0),
      carbs: Math.max(0, Number(meal.baseMacros.carbs) || 0),
      fat: Math.max(0, Number(meal.baseMacros.fat) || 0)
    };
  }
  state.mealsByDate[dateStr].push(entry);
  saveState();
}

export function isMealFavorite(meal) {
  if (!meal || !meal.name) return false;
  const key = normalizeText(meal.name);
  return state.favoriteMeals.some((f) => normalizeText(f.name) === key);
}

export function starIconSvg(filled, size = 16) {
  if (!filled) return icon('star', size);
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="var(--accent-fg)" stroke="var(--accent-fg)" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS.star}</svg>`;
}

export function addFavoriteIfUnique(meal) {
  const exists = isMealFavorite(meal);
  if (exists) return false;
  state.favoriteMeals.push({
    id: uid('fav'),
    name: meal.name.trim().slice(0, 60),
    kcal: Math.max(0, Number(meal.kcal) || 0),
    protein: Math.max(0, Number(meal.protein) || 0),
    carbs: Math.max(0, Number(meal.carbs) || 0),
    fat: Math.max(0, Number(meal.fat) || 0),
    ...(Number.isFinite(Number(meal.portionGrams)) && Number(meal.portionGrams) > 0
      ? { portionGrams: Math.round(Number(meal.portionGrams) * 10) / 10 }
      : {})
  });
  saveState();
  return true;
}

export function toggleMealFavorite(meal) {
  if (!meal || !meal.name) return false;
  const key = normalizeText(meal.name);
  const exists = state.favoriteMeals.some((f) => normalizeText(f.name) === key);
  if (exists) {
    state.favoriteMeals = state.favoriteMeals.filter((f) => normalizeText(f.name) !== key);
    saveState();
    return false;
  }
  return addFavoriteIfUnique(meal);
}

// Modal Comida / Nueva Favorita con autocompletador de alimentos
export function openMealModal(mode, item = null, dateStr = nutritionDate) {
  const title = document.getElementById('modal-meal-title');
  document.getElementById('meal-mode').value = mode;
  document.getElementById('meal-id').value = item ? item.id : '';
  document.getElementById('meal-date').value = dateStr;
  document.getElementById('meal-name').value = item ? item.name : '';
  document.getElementById('meal-kcal').value = item ? fmtNum(item.kcal, 0) : '';
  document.getElementById('meal-protein').value = item ? fmtNum(item.protein, 1) : '';
  document.getElementById('meal-carbs').value = item ? fmtNum(item.carbs, 1) : '';
  document.getElementById('meal-fat').value = item ? fmtNum(item.fat, 1) : '';

  setMealAutoFoodId(null);
  document.getElementById('meal-food-search').value = '';
  document.getElementById('meal-food-suggestions').hidden = true;
  document.getElementById('meal-food-qty-row').hidden = true;
  document.getElementById('meal-autocomplete-wrap').hidden = mode !== 'new-fav';
  const editSlotWrap = document.getElementById('meal-edit-slot-wrap');
  const editUnitWrap = document.getElementById('meal-edit-unit-wrap');
  const editQtyWrap = document.getElementById('meal-edit-qty-wrap');
  const editQtyInput = document.getElementById('meal-edit-qty');
  const editSummaryEl = document.getElementById('meal-edit-macro-summary');
  const manualDetails = document.getElementById('meal-manual-macros');
  const manualSummary = document.getElementById('meal-manual-macros-summary');
  const favGramsWrap = document.getElementById('meal-fav-grams-wrap');
  const favGramsInput = document.getElementById('meal-fav-portion-grams');

  const isFavMode = mode === 'new-fav' || mode === 'edit-fav';
  if (favGramsWrap) favGramsWrap.hidden = !isFavMode;
  if (favGramsInput) {
    favGramsInput.value = (isFavMode && item && Number(item.portionGrams) > 0)
      ? String(item.portionGrams)
      : '';
  }

  const isEditMeal = mode === 'edit-meal' && Boolean(item);
  const editIngBtn = document.getElementById('btn-meal-edit-ingredients');
  editMealRecipeContext = isEditMeal && resolveMealRecipeSource(item)
    ? { dateStr, mealId: item.id }
    : null;
  if (editIngBtn) editIngBtn.hidden = !editMealRecipeContext;
  if (editSlotWrap) {
    editSlotWrap.hidden = !isEditMeal;
    if (isEditMeal) {
      const resolved = resolveMealSlot(item);
      editMealSlot = MEAL_SLOTS.some((s) => s.id === resolved) ? resolved : getDefaultMealSlotForTime();
      syncStaticSlotChipContainers();
    }
  }
  if (isEditMeal) {
    const base = resolveEditableMealBase(item);
    const pMeta = resolveMealPortionMeta(item);
    const isGramsMode = isPer100Unit(base.unit);
    editMealState = {
      ...base,
      portionGrams: pMeta.portionGrams,
      portionUnit: pMeta.portionUnit || (!isGramsMode && base.unit !== '×' ? base.unit : 'porción'),
      mode: isGramsMode ? 'grams' : 'portion'
    };
    if (editQtyWrap) editQtyWrap.hidden = false;
    syncEditMealModeUI();
    if (editQtyInput) editQtyInput.value = String(Math.round(editMealState.amount * 100) / 100);
    if (editSummaryEl) editSummaryEl.hidden = false;
    updateEditMealMacroSummary();
    if (manualSummary) manualSummary.hidden = false;
    if (manualDetails) manualDetails.open = false;
  } else {
    editMealState = null;
    if (editUnitWrap) editUnitWrap.hidden = true;
    if (editQtyWrap) editQtyWrap.hidden = true;
    if (editSummaryEl) editSummaryEl.hidden = true;
    if (manualSummary) manualSummary.hidden = true;
    if (manualDetails) manualDetails.open = true;
  }

  if (mode === 'edit-meal') title.textContent = 'Editar comida';
  if (mode === 'edit-fav') title.textContent = 'Editar favorita';
  if (mode === 'new-fav') title.textContent = 'Nueva favorita';

  openDialog('modal-meal');
}

export function applyMealAutoFoodMacros() {
  const food = mealAutoFoodId ? findFoodById(mealAutoFoodId) : null;
  if (!food) return;
  const qty = parseDecimal(document.getElementById('meal-food-qty').value);
  if (!Number.isFinite(qty) || qty <= 0) return;
  const factor = food.base === '100g' ? qty / 100 : qty;
  document.getElementById('meal-name').value = `${food.name} (${fmtNum(qty, 1)} ${food.unitLabel})`;
  document.getElementById('meal-kcal').value = fmtNum(food.kcal * factor, 0);
  document.getElementById('meal-protein').value = fmtNum(food.p * factor, 1);
  document.getElementById('meal-carbs').value = fmtNum(food.c * factor, 1);
  document.getElementById('meal-fat').value = fmtNum(food.f * factor, 1);
  const pgEl = document.getElementById('meal-fav-portion-grams');
  if (pgEl) {
    const gpu = getFoodGramsPerUnit(food);
    if (food.base === '100g' && normalizeText(food.unitLabel) === 'g') {
      pgEl.value = String(Math.round(qty * 10) / 10);
    } else if (gpu > 0) {
      pgEl.value = String(Math.round(gpu * qty));
    }
  }
}

// Motor científico de calorías/macros (Mifflin-St Jeor + ISSN + ajuste IMC >= 28)
export function calcSmartNutritionPlan({ weightKg, heightCm, age, sex = 'h', dailyActivity = 'sedentaria', gymDays = '3_4', goalType = 'mantenimiento' }) {
  if (!Number.isFinite(weightKg) || weightKg < 20 || !Number.isFinite(heightCm) || heightCm < 100 || !Number.isFinite(age) || age < 10) {
    return null;
  }
  const hM = heightCm / 100;
  const imc = weightKg / (hM * hM);
  let cat = 'Obesidad';
  let color = 'var(--danger)';
  if (imc < 18.5) { cat = 'Bajo peso'; color = 'var(--blue)'; }
  else if (imc < 25) { cat = 'Normal'; color = 'var(--accent-fg)'; }
  else if (imc < 30) { cat = 'Sobrepeso'; color = 'var(--amber)'; }

  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'm' ? -161 : 5);
  const baseFactors = { sedentaria: 1.20, ligera: 1.32, activa: 1.45 };
  const gymBonuses = { '0_2': 0.04, '3_4': 0.10, '5_6': 0.15, '7': 0.20 };
  const baseFactor = baseFactors[dailyActivity] || 1.20;
  const gymBonus = gymBonuses[gymDays] !== undefined ? gymBonuses[gymDays] : 0.10;
  const tdeeFactor = Number((baseFactor + gymBonus).toFixed(2));
  const maintenance = Math.round(bmr * tdeeFactor);

  let targetKcal = maintenance;
  if (goalType === 'definicion') {
    const safeFloor = Math.max(sex === 'm' ? 1200 : 1500, Math.round(bmr * 0.82));
    targetKcal = Math.max(safeFloor, Math.round(maintenance * 0.835));
  } else if (goalType === 'fuerza') {
    targetKcal = Math.round(maintenance * 1.06);
  } else if (goalType === 'volumen') {
    targetKcal = maintenance + clamp(Math.round(maintenance * 0.11), 220, 320);
  }

  // Ajuste de peso de referencia para macros si IMC >= 28
  const usesRefWeight = imc >= 28;
  const ideal24 = 24 * hM * hM;
  const refWeightKg = usesRefWeight ? (ideal24 + 0.25 * (weightKg - ideal24)) : weightKg;

  // Proteína con rango saludable (ISSN)
  let pCentralFactor = 1.8;
  let pMinFactor = 1.6;
  let pMaxFactor = 2.0;
  if (goalType === 'definicion') {
    pCentralFactor = 2.0; pMinFactor = 1.8; pMaxFactor = 2.2;
  } else if (goalType === 'fuerza') {
    pCentralFactor = 1.9; pMinFactor = 1.7; pMaxFactor = 2.1;
  }
  const protein = Math.round(refWeightKg * pCentralFactor);
  const pRange = [Math.round(refWeightKg * pMinFactor), Math.round(refWeightKg * pMaxFactor)];

  // Grasas 0.8–0.85 g/kg dentro de 22–28% kcal (piso seguro 0.65 g/kg)
  const rawFat = refWeightKg * (goalType === 'definicion' ? 0.80 : 0.85);
  const fatPctMin = (targetKcal * 0.22) / 9;
  const fatPctMax = (targetKcal * 0.28) / 9;
  const fatFloor = refWeightKg * 0.65;
  const fat = Math.round(Math.max(fatFloor, clamp(rawFat, fatPctMin, fatPctMax)));
  const fMin = Math.round(Math.max(fatFloor, refWeightKg * 0.70));
  const fMax = Math.round(Math.max(fat + 5, refWeightKg * 1.0));
  const fRange = [fMin, fMax];

  // Carbohidratos restantes con rango flexible (±11%)
  const carbs = Math.max(50, Math.round((targetKcal - protein * 4 - fat * 9) / 4));
  const cRange = [Math.max(30, Math.round(carbs * 0.89)), Math.round(carbs * 1.11)];

  return {
    bmr: Math.round(bmr),
    tdeeFactor,
    maintenance,
    imc,
    cat,
    color,
    usesRefWeight,
    refWeightKg: Number(refWeightKg.toFixed(1)),
    goal: {
      kcal: targetKcal,
      protein,
      carbs,
      fat,
      ranges: {
        protein: pRange,
        carbs: cRange,
        fat: fRange
      }
    }
  };
}

// Calculadora IMC y Metas
export function openCalculatorModal() {
  syncUnitButtonsUI();
  document.getElementById('calc-weight').value = state.profile.weightKg ? formatWeight(state.profile.weightKg, false) : '';
  document.getElementById('calc-height').value = state.profile.heightCm ? String(state.profile.heightCm) : '';
  document.getElementById('calc-age').value = state.profile.age ? String(state.profile.age) : '';
  document.getElementById('calc-sex').value = state.profile.sex || 'h';
  const daEl = document.getElementById('calc-daily-activity');
  const gdEl = document.getElementById('calc-gym-days');
  if (daEl) daEl.value = ['sedentaria', 'ligera', 'activa'].includes(state.profile.dailyActivity) ? state.profile.dailyActivity : 'sedentaria';
  if (gdEl) gdEl.value = ['0_2', '3_4', '5_6', '7'].includes(state.profile.gymDays) ? state.profile.gymDays : '3_4';
  setCalcGoalType(state.profile.goalType || 'mantenimiento');

  document.querySelectorAll('[data-goal-type]').forEach((b) => {
    const active = b.dataset.goalType === calcGoalType;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-pressed', String(active));
  });

  renderCalculatorResults();
  syncCustomSelect('calc-sex');
  if (daEl) syncCustomSelect('calc-daily-activity');
  if (gdEl) syncCustomSelect('calc-gym-days');
  openDialog('modal-calculator');
}

export function computeCalculatorData() {
  const wKg = fromDisplayWeight(document.getElementById('calc-weight').value);
  const heightCm = parseHeightCm(document.getElementById('calc-height').value);
  const age = parseDecimal(document.getElementById('calc-age').value);
  const sex = document.getElementById('calc-sex').value === 'm' ? 'm' : 'h';
  const dailyActivity = document.getElementById('calc-daily-activity')?.value || 'sedentaria';
  const gymDays = document.getElementById('calc-gym-days')?.value || '3_4';
  const plan = calcSmartNutritionPlan({ weightKg: wKg, heightCm, age, sex, dailyActivity, gymDays, goalType: calcGoalType });
  if (!plan) return null;
  const legacyActivity = dailyActivity === 'activa' ? 'alto' : (dailyActivity === 'ligera' ? 'moderado' : (gymDays === '5_6' || gymDays === '7' ? 'moderado' : 'ligero'));
  return { weightKg: wKg, heightCm, age: Math.round(age), sex, activity: legacyActivity, dailyActivity, gymDays, ...plan };
}

export function renderCalculatorResults() {
  const out = document.getElementById('calc-results');
  const data = computeCalculatorData();
  if (!data) {
    out.innerHTML = '<p class="muted-text">Ingresa peso, altura y edad para calcular tu IMC y meta sugerida.</p>';
    return;
  }
  const markerPct = clamp(((data.imc - 14) / 22) * 100, 2, 98);
  const rg = data.goal.ranges;
  out.innerHTML = `
    <div class="card-row-header" style="margin-bottom:2px;">
      <strong>IMC: ${fmtNum(data.imc, 1)}</strong>
      <span class="mini-pill" style="color:${data.color}">${escapeHtml(data.cat)}</span>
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
    <p class="muted-text" style="margin-top:4px;">TMB: <strong>${data.bmr}</strong> · Factor realista: <strong>×${data.tdeeFactor.toFixed(2)}</strong> · Mantenimiento: <strong>${data.maintenance} kcal/día</strong></p>
    ${renderMacroChipsHtml({ kcal: data.goal.kcal, protein: data.goal.protein, carbs: data.goal.carbs, fat: data.goal.fat, kcalText: `${data.goal.kcal} kcal`, decimals: 0, compact: true })}
    <div class="calc-range-list">
      <span>Proteína · Rango: <strong>${rg.protein[0]}–${rg.protein[1]} g</strong></span>
      <span>Carbohidratos · Rango: <strong>${rg.carbs[0]}–${rg.carbs[1]} g</strong></span>
      <span>Grasas · Rango: <strong>${rg.fat[0]}–${rg.fat[1]} g</strong></span>
    </div>
    ${data.usesRefWeight ? `<p class="calc-ref-note">IMC ≥ 28: macros ajustados a peso de referencia realista (${fmtNum(data.refWeightKg, 1)} kg) para evitar metas irreales.</p>` : ''}
  `;
}


export function bindNutritionEvents() {
  // --- Nutrición y vista dedicada Registrar alimento (v3.9.15) ---
  document.getElementById('btn-open-food-logger')?.addEventListener('click', () => openFoodLoggerModal(null, 'todos'));
  document.getElementById('logger-meal-slot')?.addEventListener('change', (e) => {
    const val = e.target.value;
    if (MEAL_SLOTS.some((s) => s.id === val)) foodLoggerSlot = val;
  });
  document.querySelectorAll('[data-logger-tab]').forEach((btn) => {
    btn.addEventListener('click', () => setFoodLoggerTab(btn.dataset.loggerTab));
  });
  document.getElementById('btn-food-search-clear')?.addEventListener('click', () => {
    const searchEl = document.getElementById('food-search');
    if (searchEl) searchEl.value = '';
    syncFoodSearchClearBtn();
    if (foodLoggerTab === 'todos') renderFoodResults('');
    else if (foodLoggerTab === 'favoritos' || foodLoggerTab === 'recetas') renderFavoritesAndRecipesLists();
  });
  document.getElementById('btn-logger-feedback-done')?.addEventListener('click', () => {
    closeDialog(document.getElementById('modal-food-logger'));
  });
  document.getElementById('modal-food-logger')?.addEventListener('close', () => {
    hideLoggerFeedback();
  });
  document.getElementById('btn-open-recipe-logger')?.addEventListener('click', () => openRecipeModal(null));
  document.getElementById('btn-manual-open-custom-food')?.addEventListener('click', () => {
    document.getElementById('form-custom-food').reset();
    document.getElementById('cf-unit-label').value = 'g';
    customFoodSlot = getActiveDefaultMealSlot();
    syncStaticSlotChipContainers();
    syncCustomSelect('cf-base');
    openDialog('modal-custom-food');
  });
  document.getElementById('form-logger-manual')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const nameEl = document.getElementById('manual-meal-name');
    const kcalEl = document.getElementById('manual-meal-kcal');
    const name = nameEl ? nameEl.value.trim().slice(0, 100) : '';
    const kcal = kcalEl ? parseDecimal(kcalEl.value) : NaN;
    if (!name || !Number.isFinite(kcal) || kcal < 0) {
      showToast('Ingresa nombre y calorías válidas', true);
      return;
    }
    const protein = Math.max(0, parseDecimal(document.getElementById('manual-meal-protein')?.value) || 0);
    const carbs = Math.max(0, parseDecimal(document.getElementById('manual-meal-carbs')?.value) || 0);
    const fat = Math.max(0, parseDecimal(document.getElementById('manual-meal-fat')?.value) || 0);
    const saveFav = Boolean(document.getElementById('manual-meal-save-fav')?.checked);
    addMealToDate(nutritionDate, { name, kcal, protein, carbs, fat, mealSlot: foodLoggerSlot });
    if (saveFav) addFavoriteIfUnique({ name, kcal, protein, carbs, fat });
    e.target.reset();
    hooks.refreshAll();
    showLoggerFeedback(saveFav ? `"${name}" añadida y guardada en favoritos` : `"${name}" añadida al día`);
  });

  document.querySelectorAll('[data-nutr-tab]').forEach((btn) => {
    btn.addEventListener('click', () => setNutritionSubTab(btn.dataset.nutrTab));
  });
  document.getElementById('btn-nutrition-today')?.addEventListener('click', () => {
    const todayISO = toLocalISODate();
    if (nutritionDate === todayISO) return;
    setNutritionDate(todayISO);
    renderNutritionView();
    showToast('Volviste a hoy');
  });
  document.getElementById('btn-nutrition-date')?.addEventListener('click', () => {
    openDatePickerModal(
      nutritionDate || toLocalISODate(),
      (iso) => {
        const d = parseISODate(iso);
        setNutritionDate(iso);
        setCalYear(d.getFullYear());
        setCalMonth(d.getMonth());
        setSelectedCalendarDate(iso);
        renderNutritionView();
        hooks.renderCalendarView();
      },
      'Fecha de nutrición'
    );
  });
  document.getElementById('nutrition-week-strip').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-nutr-day]');
    if (!btn) return;
    const iso = btn.dataset.nutrDay;
    const d = parseISODate(iso);
    setNutritionDate(iso);
    setCalYear(d.getFullYear());
    setCalMonth(d.getMonth());
    setSelectedCalendarDate(iso);
    renderNutritionView();
    hooks.renderCalendarView();
  });

  document.getElementById('btn-macros-help')?.addEventListener('click', () => openDialog('modal-macros-help'));
  document.getElementById('btn-open-calc').addEventListener('click', openCalculatorModal);
  ['calc-weight', 'calc-height', 'calc-age', 'calc-sex', 'calc-daily-activity', 'calc-gym-days'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', renderCalculatorResults);
    el.addEventListener('change', renderCalculatorResults);
  });
  document.getElementById('fav-search')?.addEventListener('input', (e) => {
    favSearchQuery = e.target.value;
    renderFavoritesAndRecipesLists();
  });
  document.getElementById('btn-food-sheet-fav')?.addEventListener('click', () => {
    const food = selectedFoodId ? findFoodById(selectedFoodId) : null;
    if (!food) return;
    const calc = computeSelectedFoodMacros();
    const gpu = food.base === 'unidad' ? getFoodGramsPerUnit(food) : 0;
    const favPayload = calc
      ? {
          name: food.name, kcal: calc.kcal, protein: calc.protein, carbs: calc.carbs, fat: calc.fat,
          ...(isPer100Unit(calc.effectiveUnit) && calc.qty > 0 ? { portionGrams: calc.qty } : (gpu > 0 ? { portionGrams: gpu } : {}))
        }
      : {
          name: food.name, kcal: food.kcal, protein: food.p, carbs: food.c, fat: food.f,
          ...(gpu > 0 ? { portionGrams: gpu } : {})
        };
    const added = toggleMealFavorite(favPayload);
    syncFoodSheetFavStar(food);
    renderFavoritesAndRecipesLists();
    showToast(added ? 'Guardada en favoritos' : 'Quitada de favoritos');
  });
  document.querySelectorAll('[data-fav-unit-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!pendingFavAdd || favAddPortionGrams <= 0) return;
      const nextMode = btn.dataset.favUnitMode === 'grams' ? 'grams' : 'portion';
      if (nextMode === favAddMode) return;
      const cur = Number.isFinite(favAddMult) && favAddMult > 0 ? favAddMult : 1;
      if (nextMode === 'grams') {
        favAddMult = Math.max(1, Math.round(cur * favAddPortionGrams * 10) / 10);
      } else {
        favAddMult = Math.max(0.05, Math.round((cur / favAddPortionGrams) * 100) / 100);
      }
      favAddMode = nextMode;
      renderFavAddControls(true);
    });
  });
  document.getElementById('fav-add-mult-chips')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-fav-mult]');
    if (!btn) return;
    const m = Number(btn.dataset.favMult);
    if (!Number.isFinite(m) || m <= 0) return;
    favAddMult = m;
    updateFavAddSummary(true);
  });
  document.getElementById('fav-mult-input')?.addEventListener('input', (e) => {
    const raw = parseDecimal(e.target.value);
    if (!Number.isFinite(raw) || raw <= 0) return;
    const maxVal = favAddMode === 'grams' ? 5000 : 20;
    favAddMult = clamp(raw, 0.05, maxVal);
    updateFavAddSummary(false);
  });
  document.getElementById('btn-fav-mult-minus')?.addEventListener('click', () => {
    const isGrams = favAddMode === 'grams' && favAddPortionGrams > 0;
    const step = isGrams ? 10 : 0.25;
    const min = isGrams ? 5 : 0.25;
    const cur = Number.isFinite(favAddMult) && favAddMult > 0 ? favAddMult : (isGrams ? favAddPortionGrams : 1);
    favAddMult = Math.max(min, Math.round((cur - step) * 100) / 100);
    updateFavAddSummary(true);
  });
  document.getElementById('btn-fav-mult-plus')?.addEventListener('click', () => {
    const isGrams = favAddMode === 'grams' && favAddPortionGrams > 0;
    const step = isGrams ? 10 : 0.25;
    const max = isGrams ? 5000 : 20;
    const cur = Number.isFinite(favAddMult) && favAddMult > 0 ? favAddMult : (isGrams ? favAddPortionGrams : 1);
    favAddMult = Math.min(max, Math.round((cur + step) * 100) / 100);
    updateFavAddSummary(true);
  });
  document.getElementById('btn-fav-add-confirm')?.addEventListener('click', () => {
    if (!pendingFavAdd) return;
    const isGrams = favAddMode === 'grams' && favAddPortionGrams > 0;
    const maxVal = isGrams ? 5000 : 20;
    const inpVal = parseDecimal(document.getElementById('fav-mult-input')?.value);
    const qty = Number.isFinite(inpVal) && inpVal > 0 ? clamp(inpVal, 0.05, maxVal) : favAddMult;
    if (!Number.isFinite(qty) || qty <= 0) {
      showToast('Ingresa una cantidad mayor a 0', true);
      return;
    }
    const it = pendingFavAdd.item;
    if (isGrams) {
      const factor = qty / favAddPortionGrams;
      const scale100 = 100 / favAddPortionGrams;
      const labelName = `${it.name} (${formatQtyCompact(qty)} g)`;
      const isRecipe = pendingFavAdd.type === 'recipe';
      addMealToDate(nutritionDate, {
        name: labelName,
        ...(isRecipe && it.id ? { recipeId: it.id } : {}),
        ...(isRecipe && Array.isArray(it.ingredients) && it.ingredients.length
          ? { ingredients: scaleIngredientsList(it.ingredients, factor) }
          : {}),
        kcal: (Number(it.kcal) || 0) * factor,
        protein: (Number(it.protein) || 0) * factor,
        carbs: (Number(it.carbs) || 0) * factor,
        fat: (Number(it.fat) || 0) * factor,
        mealSlot: favAddSlot,
        qty,
        qtyUnit: 'g',
        amount: qty,
        unit: 'g',
        portionGrams: favAddPortionGrams,
        baseMacros: {
          kcal: (Number(it.kcal) || 0) * scale100,
          protein: (Number(it.protein) || 0) * scale100,
          carbs: (Number(it.carbs) || 0) * scale100,
          fat: (Number(it.fat) || 0) * scale100
        }
      });
    } else {
      const isRecipe = pendingFavAdd.type === 'recipe';
      const unitName = isRecipe ? 'plato' : 'porción';
      const labelName = Math.abs(qty - 1) < 0.001 ? it.name : `${it.name} (${formatQtyCompact(qty)}×)`;
      addMealToDate(nutritionDate, {
        name: labelName,
        ...(isRecipe && it.id ? { recipeId: it.id } : {}),
        ...(isRecipe && Array.isArray(it.ingredients) && it.ingredients.length
          ? { ingredients: scaleIngredientsList(it.ingredients, qty) }
          : {}),
        kcal: (Number(it.kcal) || 0) * qty,
        protein: (Number(it.protein) || 0) * qty,
        carbs: (Number(it.carbs) || 0) * qty,
        fat: (Number(it.fat) || 0) * qty,
        mealSlot: favAddSlot,
        qty,
        qtyUnit: unitName,
        amount: qty,
        unit: unitName,
        ...(favAddPortionGrams > 0 ? { portionGrams: favAddPortionGrams } : {}),
        baseMacros: {
          kcal: Number(it.kcal) || 0,
          protein: Number(it.protein) || 0,
          carbs: Number(it.carbs) || 0,
          fat: Number(it.fat) || 0
        }
      });
    }
    const addedName = it.name;
    pendingFavAdd = null;
    closeDialog(document.getElementById('modal-fav-add'));
    hooks.refreshAll();
    showLoggerFeedback(`"${addedName}" añadida`);
  });
  document.addEventListener('click', (e) => {
    const chip = e.target.closest('dialog [data-slot-group][data-slot-val]');
    if (!chip) return;
    const grp = chip.dataset.slotGroup;
    const val = chip.dataset.slotVal;
    if (!MEAL_SLOTS.some((s) => s.id === val)) return;
    if (grp === 'cf') { customFoodSlot = val; syncStaticSlotChipContainers(); }
    else if (grp === 'recipe') { recipeMealSlot = val; syncStaticSlotChipContainers(); }
    else if (grp === 'edit-meal') { editMealSlot = val; syncStaticSlotChipContainers(); }
    else if (grp === 'fav-add') { favAddSlot = val; syncStaticSlotChipContainers(); }
  });
  document.querySelectorAll('[data-goal-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setCalcGoalType(btn.dataset.goalType);
      document.querySelectorAll('[data-goal-type]').forEach((b) => {
        const active = b.dataset.goalType === calcGoalType;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderCalculatorResults();
    });
  });
  document.getElementById('form-calculator').addEventListener('submit', (e) => {
    e.preventDefault();
    const data = computeCalculatorData();
    if (!data) {
      showToast('Completa peso, altura (cm o m) y edad', true);
      return;
    }
    state.profile = {
      ...state.profile,
      weightKg: data.weightKg,
      heightCm: data.heightCm,
      age: data.age,
      sex: data.sex,
      activity: data.activity,
      dailyActivity: data.dailyActivity,
      gymDays: data.gymDays,
      goalType: calcGoalType
    };
    state.nutritionGoal = {
      kcal: data.goal.kcal,
      protein: data.goal.protein,
      carbs: data.goal.carbs,
      fat: data.goal.fat,
      ranges: {
        protein: [...data.goal.ranges.protein],
        carbs: [...data.goal.ranges.carbs],
        fat: [...data.goal.ranges.fat]
      }
    };
    saveState();
    closeDialog(document.getElementById('modal-calculator'));
    hooks.refreshAll();
    showToast(`Meta aplicada: ${data.goal.kcal} kcal`);
  });

  document.getElementById('btn-edit-goal').addEventListener('click', () => {
    document.getElementById('goal-kcal').value = String(state.nutritionGoal.kcal);
    document.getElementById('goal-protein').value = String(state.nutritionGoal.protein);
    document.getElementById('goal-carbs').value = String(state.nutritionGoal.carbs);
    document.getElementById('goal-fat').value = String(state.nutritionGoal.fat);
    openDialog('modal-goal');
  });
  document.getElementById('form-goal').addEventListener('submit', (e) => {
    e.preventDefault();
    const kcal = parseDecimal(document.getElementById('goal-kcal').value);
    if (!Number.isFinite(kcal) || kcal < 500) {
      showToast('Ingresa calorías válidas (mín. 500)', true);
      return;
    }
    state.nutritionGoal = {
      kcal: clamp(Math.round(kcal), 500, 10000),
      protein: clamp(Math.round(parseDecimal(document.getElementById('goal-protein').value) || 0), 0, 600),
      carbs: clamp(Math.round(parseDecimal(document.getElementById('goal-carbs').value) || 0), 0, 1200),
      fat: clamp(Math.round(parseDecimal(document.getElementById('goal-fat').value) || 0), 0, 400)
    };
    saveState();
    closeDialog(document.getElementById('modal-goal'));
    hooks.refreshAll();
    showToast('Meta diaria actualizada');
  });

  document.getElementById('food-search')?.addEventListener('input', (e) => {
    const val = e.target.value;
    favSearchQuery = val;
    syncFoodSearchClearBtn();
    if (foodLoggerTab === 'todos') renderFoodResults(val);
    else if (foodLoggerTab === 'favoritos' || foodLoggerTab === 'recetas') renderFavoritesAndRecipesLists();
  });
  document.getElementById('food-online-wrap')?.addEventListener('click', (e) => {
    if (e.target.closest('#btn-search-online-food')) {
      searchOpenFoodFacts(document.getElementById('food-search')?.value || '');
      return;
    }
    const sel = e.target.closest('[data-select-food]');
    if (sel) {
      setSelectedFoodId(sel.dataset.selectFood);
      setSelectedFoodMode('portion');
      renderSelectedFoodPanel(true);
    }
  });
  document.getElementById('food-results')?.addEventListener('click', (e) => {
    const delBtn = e.target.closest('[data-delete-custom-food]');
    if (delBtn) {
      const fid = delBtn.dataset.deleteCustomFood;
      const food = state.customFoods.find((f) => f.id === fid);
      if (!food) return;
      askConfirm('Eliminar alimento', `¿Quitar "${food.name}" de tu base local?`, () => {
        state.customFoods = state.customFoods.filter((f) => f.id !== fid);
        if (selectedFoodId === fid) { setSelectedFoodId(null); renderSelectedFoodPanel(false); }
        saveState();
        renderFoodResults(document.getElementById('food-search')?.value || '');
        showToast('Alimento eliminado');
      }, 'Eliminar');
      return;
    }
    const sel = e.target.closest('[data-select-food]');
    if (sel) {
      setSelectedFoodId(sel.dataset.selectFood);
      setSelectedFoodMode('portion');
      renderSelectedFoodPanel(true);
    }
  });

  const foodSheetDlg = document.getElementById('modal-food-select');
  if (foodSheetDlg) {
    foodSheetDlg.addEventListener('close', () => {
      setSelectedFoodId(null);
      resetFoodCustomization();
    });
  }

  document.getElementById('food-selected').addEventListener('input', (e) => {
    if (e.target.id === 'food-qty-input') updateSelectedFoodPreview();
    if (e.target.id === 'food-extra-search') {
      selectedFoodExtraQuery = e.target.value;
      renderExtraSearchResults(selectedFoodExtraQuery);
    }
  });
  document.getElementById('food-selected').addEventListener('click', (e) => {
    const slotChip = e.target.closest('[data-slot-group="food"][data-slot-val]');
    if (slotChip) {
      const val = slotChip.dataset.slotVal;
      if (MEAL_SLOTS.some((s) => s.id === val)) {
        selectedFoodSlot = val;
        document.querySelectorAll('#food-selected [data-slot-group="food"]').forEach((b) => {
          const act = b.dataset.slotVal === selectedFoodSlot;
          b.classList.toggle('is-active', act);
          b.setAttribute('aria-pressed', String(act));
        });
      }
      return;
    }
    const compBtn = e.target.closest('[data-comp-toggle]');
    if (compBtn) {
      const idx = Number(compBtn.dataset.compToggle);
      selectedFoodCustomizeOpen = true;
      if (selectedFoodExcludedIdx.has(idx)) selectedFoodExcludedIdx.delete(idx);
      else selectedFoodExcludedIdx.add(idx);
      renderSelectedFoodPanel(false, true);
      return;
    }
    if (e.target.closest('#btn-food-extra-toggle')) {
      selectedFoodCustomizeOpen = true;
      selectedFoodExtrasOpen = !selectedFoodExtrasOpen;
      selectedFoodExtraQuery = '';
      renderSelectedFoodPanel(false, true);
      return;
    }
    const quickExBtn = e.target.closest('[data-quick-extra]');
    if (quickExBtn) {
      const qe = QUICK_DISH_EXTRAS[Number(quickExBtn.dataset.quickExtra)];
      if (qe) {
        selectedFoodCustomizeOpen = true;
        selectedFoodExtras.push({ ...qe });
        renderSelectedFoodPanel(false, true);
      }
      return;
    }
    const pickExBtn = e.target.closest('[data-extra-pick-id]');
    if (pickExBtn) {
      const ef = findFoodById(pickExBtn.dataset.extraPickId);
      if (ef) {
        const is100 = ef.base === '100g';
        const mult = is100 ? 0.5 : 1;
        selectedFoodCustomizeOpen = true;
        selectedFoodExtras.push({
          name: is100 ? `${ef.name} (50 ${ef.unitLabel})` : ef.name,
          kcal: Number((ef.kcal * mult).toFixed(1)),
          protein: Number((ef.p * mult).toFixed(1)),
          carbs: Number((ef.c * mult).toFixed(1)),
          fat: Number((ef.f * mult).toFixed(1))
        });
        selectedFoodExtraQuery = '';
        renderSelectedFoodPanel(false, true);
      }
      return;
    }
    const rmExBtn = e.target.closest('[data-extra-remove]');
    if (rmExBtn) {
      const idx = Number(rmExBtn.dataset.extraRemove);
      if (Number.isInteger(idx) && idx >= 0 && idx < selectedFoodExtras.length) {
        selectedFoodCustomizeOpen = true;
        selectedFoodExtras.splice(idx, 1);
        renderSelectedFoodPanel(false, true);
      }
      return;
    }
    const modeBtn = e.target.closest('[data-food-mode]');
    if (modeBtn) {
      const nextMode = modeBtn.dataset.foodMode === 'grams' ? 'grams' : 'portion';
      if (nextMode !== selectedFoodMode) {
        setSelectedFoodMode(nextMode);
        renderSelectedFoodPanel(false);
      }
      return;
    }
    if (e.target.closest('#btn-portion-guide')) { openDialog('modal-portion-guide'); return; }
    if (e.target.closest('#btn-food-clear')) { setSelectedFoodId(null); renderSelectedFoodPanel(); return; }
    if (e.target.closest('#btn-food-save-custom')) {
      const food = selectedFoodId ? findFoodById(selectedFoodId) : null;
      if (!food) return;
      const nf = {
        id: uid('cfood'),
        name: food.name.slice(0, 60),
        base: food.base === 'unidad' ? 'unidad' : '100g',
        unitLabel: food.unitLabel || (food.base === 'unidad' ? 'unidad' : 'g'),
        kcal: Math.max(0, Number(food.kcal) || 0),
        p: Math.max(0, Number(food.p) || 0),
        c: Math.max(0, Number(food.c) || 0),
        f: Math.max(0, Number(food.f) || 0)
      };
      state.customFoods.push(nf);
      saveState();
      setSelectedFoodId(nf.id);
      renderFoodResults(document.getElementById('food-search').value);
      renderSelectedFoodPanel();
      showToast('Guardado en tus alimentos propios');
      return;
    }
    const chip = e.target.closest('[data-qty-chip]');
    if (chip) {
      const qi = document.getElementById('food-qty-input');
      if (qi) { qi.value = chip.dataset.qtyChip; updateSelectedFoodPreview(); }
      return;
    }
    if (e.target.closest('#btn-food-add-day')) {
      const calc = computeSelectedFoodMacros();
      if (!calc) { showToast('Ingresa una cantidad válida', true); return; }
      let savedLocalId = calc.food.id;
      const saveLocal = document.getElementById('food-save-local')?.checked;
      if (saveLocal && calc.food.isOnline) {
        const nf = {
          id: uid('cfood'),
          name: calc.food.name.slice(0, 60),
          base: calc.food.base === 'unidad' ? 'unidad' : '100g',
          unitLabel: calc.food.unitLabel || (calc.food.base === 'unidad' ? 'unidad' : 'g'),
          kcal: Math.max(0, Number(calc.food.kcal) || 0),
          p: Math.max(0, Number(calc.food.p) || 0),
          c: Math.max(0, Number(calc.food.c) || 0),
          f: Math.max(0, Number(calc.food.f) || 0)
        };
        state.customFoods.push(nf);
        savedLocalId = nf.id;
      }
      const modParts = [];
      if (calc.excludedNames.length) modParts.push(`sin ${calc.excludedNames.join(', ')}`);
      if (calc.extraNames.length) modParts.push(`+ ${calc.extraNames.join(', ')}`);
      const modSuffix = modParts.length ? ` · ${modParts.join(', ')}` : '';
      const mealName = modParts.length
        ? `${calc.food.name}${modSuffix}`.slice(0, 100)
        : `${calc.food.name} (${fmtNum(calc.qty, 1)} ${calc.effectiveUnit})`.slice(0, 100);
      const baseRef = isPer100Unit(calc.effectiveUnit) ? 100 : 1;
      const baseScale = calc.qty > 0 ? baseRef / calc.qty : 1;
      const foodGpu = calc.food.base === 'unidad' ? getFoodGramsPerUnit(calc.food) : 0;
      const meal = {
        name: mealName,
        kcal: calc.kcal, protein: calc.protein, carbs: calc.carbs, fat: calc.fat,
        mealSlot: selectedFoodSlot,
        ...(modParts.length ? { note: modParts.join(', ') } : {}),
        foodId: savedLocalId,
        qty: calc.qty,
        qtyUnit: calc.effectiveUnit,
        amount: calc.qty,
        unit: calc.effectiveUnit,
        ...(foodGpu > 0 ? { portionGrams: foodGpu } : {}),
        baseMacros: {
          kcal: calc.kcal * baseScale,
          protein: calc.protein * baseScale,
          carbs: calc.carbs * baseScale,
          fat: calc.fat * baseScale
        }
      };
      addMealToDate(nutritionDate, meal);
      setSelectedFoodId(null);
      resetFoodCustomization();
      closeDialog(document.getElementById('modal-food-select'));
      hooks.refreshAll();
      showLoggerFeedback(saveLocal && calc.food.isOnline ? 'Añadido y guardado en tu base local' : `"${calc.food.name}" añadido`);
    }
  });

  document.getElementById('btn-new-custom-food')?.addEventListener('click', () => {
    document.getElementById('form-custom-food').reset();
    document.getElementById('cf-unit-label').value = 'g';
    customFoodSlot = getActiveDefaultMealSlot();
    syncStaticSlotChipContainers();
    syncCustomSelect('cf-base');
    openDialog('modal-custom-food');
  });
  document.getElementById('cf-base').addEventListener('change', (e) => {
    document.getElementById('cf-unit-label').value = e.target.value === 'unidad' ? 'unidad' : 'g';
  });
  document.getElementById('form-custom-food').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('cf-name').value.trim();
    const base = document.getElementById('cf-base').value === 'unidad' ? 'unidad' : '100g';
    const unitLbl = document.getElementById('cf-unit-label').value.trim() || (base === 'unidad' ? 'unidad' : 'g');
    const kcal = parseDecimal(document.getElementById('cf-kcal').value);
    if (!name || !Number.isFinite(kcal) || kcal < 0) {
      showToast('Escribe nombre y calorías válidas', true);
      return;
    }
    const pVal = Math.max(0, parseDecimal(document.getElementById('cf-protein').value) || 0);
    const cVal = Math.max(0, parseDecimal(document.getElementById('cf-carbs').value) || 0);
    const fVal = Math.max(0, parseDecimal(document.getElementById('cf-fat').value) || 0);
    const todayOnly = Boolean(document.getElementById('cf-today-only')?.checked);

    if (todayOnly) {
      addMealToDate(nutritionDate, { name, kcal, protein: pVal, carbs: cVal, fat: fVal, mealSlot: customFoodSlot });
      closeDialog(document.getElementById('modal-custom-food'));
      hooks.refreshAll();
      showLoggerFeedback(`"${name}" añadida al día`);
      return;
    }

    const nf = {
      id: uid('cfood'), name, base, unitLabel: unitLbl, kcal,
      p: pVal,
      c: cVal,
      f: fVal
    };
    state.customFoods.push(nf);
    saveState();
    closeDialog(document.getElementById('modal-custom-food'));
    const searchEl = document.getElementById('food-search');
    if (searchEl) searchEl.value = '';
    syncFoodSearchClearBtn();
    renderFoodResults('');
    if (isFoodLoggerOpen()) {
      setFoodLoggerTab('todos');
      showLoggerFeedback('Alimento propio guardado');
    } else {
      setSelectedFoodId(nf.id);
      renderSelectedFoodPanel();
      showToast('Alimento propio guardado');
    }
  });

  document.getElementById('meals-list')?.addEventListener('click', (e) => {
    const quickSlotBtn = e.target.closest('[data-open-logger-slot]');
    if (quickSlotBtn) {
      openFoodLoggerModal(quickSlotBtn.dataset.openLoggerSlot, 'todos');
      return;
    }
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const meals = getMealsForDate(nutritionDate);
    const meal = meals.find((m) => m.id === btn.dataset.mealId);
    if (!meal) return;
    if (btn.dataset.action === 'save-meal-fav') {
      const added = toggleMealFavorite(meal);
      hooks.refreshAll();
      showToast(added ? 'Guardada en favoritos' : 'Quitada de favoritos');
    } else if (btn.dataset.action === 'edit-meal') {
      openMealModal('edit-meal', meal, nutritionDate);
    } else if (btn.dataset.action === 'delete-meal') {
      askConfirm('Borrar comida', `¿Eliminar "${meal.name}"?`, () => {
        state.mealsByDate[nutritionDate] = meals.filter((m) => m.id !== meal.id);
        if (!state.mealsByDate[nutritionDate].length) delete state.mealsByDate[nutritionDate];
        saveState();
        hooks.refreshAll();
        showToast('Comida eliminada');
      }, 'Borrar');
    }
  });

  // --- Armador de platos / recetas ---
  const btnRecAdd = document.getElementById('btn-open-recipe-add');
  if (btnRecAdd) btnRecAdd.addEventListener('click', () => openRecipeModal(null));
  const btnRecFav = document.getElementById('btn-open-recipe-fav');
  if (btnRecFav) btnRecFav.addEventListener('click', () => openRecipeModal(null));

  const recSearch = document.getElementById('recipe-ing-search');
  if (recSearch) recSearch.addEventListener('input', (e) => renderRecipeIngResults(e.target.value));

  const recResults = document.getElementById('recipe-ing-results');
  if (recResults) {
    recResults.addEventListener('click', (e) => {
      const pick = e.target.closest('[data-recipe-pick-food]');
      if (!pick) return;
      setRecipePickerFoodId(pick.dataset.recipePickFood);
      setRecipePickerMode('portion');
      renderRecipeIngPicker();
    });
  }

  const recPicker = document.getElementById('recipe-ing-picker');
  if (recPicker) {
    recPicker.addEventListener('input', (e) => {
      if (e.target.id === 'recipe-ing-qty') updateRecipePickerPreview();
    });
    recPicker.addEventListener('click', (e) => {
      if (e.target.closest('#btn-recipe-picker-cancel')) {
        setRecipePickerFoodId(null);
        document.getElementById('recipe-ing-search').value = '';
        renderRecipeIngResults('');
        renderRecipeIngPicker();
        return;
      }
      const mBtn = e.target.closest('[data-recipe-mode]');
      if (mBtn) {
        const nextMode = mBtn.dataset.recipeMode === 'grams' ? 'grams' : 'portion';
        if (nextMode !== recipePickerMode) {
          setRecipePickerMode(nextMode);
          renderRecipeIngPicker();
        }
        return;
      }
      const chip = e.target.closest('[data-recipe-qty-chip]');
      if (chip) {
        const qi = document.getElementById('recipe-ing-qty');
        if (qi) { qi.value = chip.dataset.recipeQtyChip; updateRecipePickerPreview(); }
        return;
      }
      if (e.target.closest('#btn-recipe-add-ing')) {
        const calc = computeRecipePickerCalc();
        if (!calc) { showToast('Ingresa una cantidad válida', true); return; }
        const ingGrams = computeIngredientGrams({ foodId: calc.food.id, name: calc.food.name, qty: calc.qty, qtyUnit: calc.qtyUnit });
        const newUnitKey = normalizeIngredientUnitKey(calc.qtyUnit);
        const newFoodId = calc.food.id || '';
        const newNameKey = normalizeText(calc.food.name);
        const matchIdx = recipeDraftIngredients.findIndex((existing) => {
          if (normalizeIngredientUnitKey(existing.qtyUnit) !== newUnitKey) return false;
          if (newFoodId && existing.foodId) return existing.foodId === newFoodId;
          return normalizeText(existing.name) === newNameKey;
        });
        if (matchIdx >= 0) {
          const existing = recipeDraftIngredients[matchIdx];
          const nextQty = Math.round(((Number(existing.qty) || 0) + calc.qty) * 100) / 100;
          if (!existing._unitBase) {
            Object.assign(existing, attachIngredientUnitBase(existing));
          }
          recalcDraftIngredient(existing, nextQty);
          showToast(`Cantidad sumada a "${existing.name}"`);
        } else {
          recipeDraftIngredients.push(attachIngredientUnitBase({
            foodId: calc.food.id,
            name: calc.food.name,
            qty: calc.qty,
            qtyUnit: calc.qtyUnit,
            ...(ingGrams > 0 ? { grams: Math.round(ingGrams * 10) / 10 } : {}),
            kcal: Number(calc.kcal.toFixed(1)),
            protein: Number(calc.protein.toFixed(1)),
            carbs: Number(calc.carbs.toFixed(1)),
            fat: Number(calc.fat.toFixed(1))
          }));
        }
        setRecipePickerFoodId(null);
        document.getElementById('recipe-ing-search').value = '';
        renderRecipeIngResults('');
        renderRecipeIngPicker();
        renderRecipeDraftListAndTotals();
      }
    });
  }

  const recIngList = document.getElementById('recipe-ing-list');
  if (recIngList) {
    recIngList.addEventListener('click', (e) => {
      const rm = e.target.closest('[data-recipe-remove-idx]');
      if (rm) {
        const idx = Number(rm.dataset.recipeRemoveIdx);
        if (Number.isInteger(idx) && idx >= 0 && idx < recipeDraftIngredients.length) {
          recipeDraftIngredients.splice(idx, 1);
          renderRecipeDraftListAndTotals();
        }
        return;
      }
      const stepBtn = e.target.closest('[data-recipe-qty-step]');
      if (stepBtn) {
        const idx = Number(stepBtn.dataset.recipeQtyIdx);
        const dir = Number(stepBtn.dataset.recipeQtyStep);
        const ing = recipeDraftIngredients[idx];
        if (!ing || !dir) return;
        const isMass = isWeightOrVolumeUnit(ing.qtyUnit);
        const step = isMass ? 10 : 0.5;
        const min = isMass ? 5 : 0.5;
        const nextQty = Math.max(min, Math.round(((Number(ing.qty) || min) + dir * step) * 100) / 100);
        recalcDraftIngredient(ing, nextQty);
        const inputEl = recIngList.querySelector(`[data-recipe-qty-input="${idx}"]`);
        const macroEl = recIngList.querySelector(`[data-recipe-ing-macros="${idx}"]`);
        const unitEl = recIngList.querySelector(`[data-recipe-ing-unit="${idx}"]`);
        if (inputEl) inputEl.value = formatRecipeQtyInputValue(ing.qty);
        if (macroEl) macroEl.textContent = formatIngredientMacrosLine(ing);
        if (unitEl) unitEl.textContent = ing.qtyUnit;
        renderRecipeTotalsOnly();
      }
    });
    recIngList.addEventListener('input', (e) => {
      const inputEl = e.target.closest('[data-recipe-qty-input]');
      if (!inputEl) return;
      const idx = Number(inputEl.dataset.recipeQtyInput);
      const ing = recipeDraftIngredients[idx];
      if (!ing) return;
      const parsed = parseDecimal(inputEl.value);
      if (!Number.isFinite(parsed) || parsed <= 0) return;
      recalcDraftIngredient(ing, parsed);
      const macroEl = recIngList.querySelector(`[data-recipe-ing-macros="${idx}"]`);
      const unitEl = recIngList.querySelector(`[data-recipe-ing-unit="${idx}"]`);
      if (macroEl) macroEl.textContent = formatIngredientMacrosLine(ing);
      if (unitEl) unitEl.textContent = ing.qtyUnit;
      renderRecipeTotalsOnly();
    });
    recIngList.addEventListener('change', (e) => {
      const inputEl = e.target.closest('[data-recipe-qty-input]');
      if (!inputEl) return;
      const idx = Number(inputEl.dataset.recipeQtyInput);
      const ing = recipeDraftIngredients[idx];
      if (!ing) return;
      const parsed = parseDecimal(inputEl.value);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        inputEl.value = formatRecipeQtyInputValue(ing.qty);
      } else {
        inputEl.value = formatRecipeQtyInputValue(ing.qty);
      }
    });
  }

  const btnRecSaveOnly = document.getElementById('btn-recipe-save-only');
  if (btnRecSaveOnly) btnRecSaveOnly.addEventListener('click', () => saveRecipeAction(false));
  const btnRecSaveAdd = document.getElementById('btn-recipe-save-add');
  if (btnRecSaveAdd) btnRecSaveAdd.addEventListener('click', () => saveRecipeAction(true));

  document.getElementById('btn-recipe-update-today')?.addEventListener('click', () => {
    const p = pendingRecipeConflictPayload;
    if (!p) return;
    let savedRecipeId = p.recipeId || '';
    if (p.shouldSaveRecipe) {
      const res = persistRecipeFromDraft(p.name, p.ingredients, p.portionGrams, p.totals, p.recipeId);
      savedRecipeId = res.recipeObj.id;
    }
    const todayMeals = getMealsForDate(toLocalISODate());
    const targetMeal = todayMeals.find((m) => m.id === p.targetMealId);
    if (targetMeal) {
      updateMealEntryFromRecipe(targetMeal, { ...p, recipeId: savedRecipeId }, true);
    }
    saveState();
    resetRecipeModalFlowUI();
    closeDialog(document.getElementById('modal-recipe'));
    hooks.refreshAll();
    showLoggerFeedback('Registro de hoy actualizado');
  });

  document.getElementById('btn-recipe-add-another')?.addEventListener('click', () => {
    const p = pendingRecipeConflictPayload;
    if (!p) return;
    let savedRecipeId = p.recipeId || '';
    if (p.shouldSaveRecipe) {
      const res = persistRecipeFromDraft(p.name, p.ingredients, p.portionGrams, p.totals, p.recipeId);
      savedRecipeId = res.recipeObj.id;
    }
    addMealToDate(toLocalISODate(), {
      name: p.name,
      recipeId: savedRecipeId || undefined,
      ingredients: p.ingredients,
      kcal: p.totals.kcal,
      protein: p.totals.protein,
      carbs: p.totals.carbs,
      fat: p.totals.fat,
      mealSlot: p.mealSlot,
      amount: 1,
      unit: 'plato',
      ...(p.portionGrams > 0 ? { portionGrams: p.portionGrams } : {}),
      baseMacros: {
        kcal: Number(p.totals.kcal) || 0,
        protein: Number(p.totals.protein) || 0,
        carbs: Number(p.totals.carbs) || 0,
        fat: Number(p.totals.fat) || 0
      }
    });
    saveState();
    resetRecipeModalFlowUI();
    closeDialog(document.getElementById('modal-recipe'));
    hooks.refreshAll();
    showLoggerFeedback('Añadida como otra comida');
  });

  document.getElementById('btn-recipe-conflict-cancel')?.addEventListener('click', () => {
    pendingRecipeConflictPayload = null;
    const conflictEl = document.getElementById('recipe-today-conflict');
    const defFooter = document.getElementById('recipe-modal-footer-default');
    if (conflictEl) conflictEl.hidden = true;
    if (defFooter) defFooter.hidden = false;
  });

  document.getElementById('btn-meal-edit-ingredients')?.addEventListener('click', () => {
    if (!editMealRecipeContext) return;
    openRecipeModalForMeal(editMealRecipeContext.dateStr, editMealRecipeContext.mealId);
  });

  document.getElementById('btn-recipe-save-meal')?.addEventListener('click', () => {
    if (!recipeMealEditTarget) return;
    const name = document.getElementById('recipe-name').value.trim().slice(0, 60);
    if (!name) {
      showToast('Escribe un nombre para tu plato', true);
      return;
    }
    if (!recipeDraftIngredients.length) {
      showToast('Agrega al menos un ingrediente', true);
      return;
    }
    const cleanedIngs = recipeDraftIngredients.map(stripDraftIngredientMeta);
    const totals = computeRecipeTotals(cleanedIngs);
    const portionGrams = computeRecipePortionGrams(cleanedIngs);
    const list = getMealsForDate(recipeMealEditTarget.dateStr);
    const meal = list.find((m) => m.id === recipeMealEditTarget.mealId);
    if (meal) {
      updateMealEntryFromRecipe(meal, {
        name,
        recipeId: recipeEditId || meal.recipeId || '',
        ingredients: cleanedIngs,
        portionGrams,
        totals
      }, true);
    }
    const updateTplWrap = document.getElementById('recipe-update-template-wrap');
    const updateTplCheck = document.getElementById('recipe-update-template-check');
    let msg = 'Comida actualizada';
    if (updateTplWrap && !updateTplWrap.hidden && updateTplCheck && updateTplCheck.checked && recipeEditId) {
      const idx = (state.customRecipes || []).findIndex((r) => r.id === recipeEditId);
      if (idx >= 0) {
        persistRecipeFromDraft(name, cleanedIngs, portionGrams, totals, recipeEditId);
        msg = 'Comida y receta actualizadas';
      }
    }
    saveState();
    resetRecipeModalFlowUI();
    closeDialog(document.getElementById('modal-recipe'));
    hooks.refreshAll();
    showToast(msg);
  });

  document.getElementById('modal-recipe')?.addEventListener('close', () => {
    resetRecipeModalFlowUI();
  });

  const recipesListEl = document.getElementById('recipes-list');
  if (recipesListEl) {
    recipesListEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const rec = (state.customRecipes || []).find((r) => r.id === btn.dataset.recipeId);
      if (!rec) return;
      if (btn.dataset.action === 'add-recipe-to-day') {
        openFavAddModal('recipe', rec);
      } else if (btn.dataset.action === 'edit-recipe') {
        openRecipeModal(rec);
      } else if (btn.dataset.action === 'delete-recipe') {
        askConfirm('Eliminar receta', `¿Eliminar "${rec.name}" de Mis recetas?`, () => {
          state.customRecipes = (state.customRecipes || []).filter((r) => r.id !== rec.id);
          saveState();
          hooks.refreshAll();
          showToast('Receta eliminada');
        }, 'Eliminar');
      }
    });
  }

  document.getElementById('btn-add-favorite')?.addEventListener('click', () => openMealModal('new-fav', null));
  document.getElementById('favorites-list')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const fav = state.favoriteMeals.find((f) => f.id === btn.dataset.favId);
    if (!fav) return;
    if (btn.dataset.action === 'add-fav-to-day') {
      openFavAddModal('fav', fav);
    } else if (btn.dataset.action === 'edit-fav') {
      openMealModal('edit-fav', fav);
    } else if (btn.dataset.action === 'delete-fav') {
      askConfirm('Eliminar favorita', `¿Quitar "${fav.name}" de tus favoritos?`, () => {
        state.favoriteMeals = state.favoriteMeals.filter((f) => f.id !== fav.id);
        saveState();
        hooks.refreshAll();
        showToast('Favorita eliminada');
      }, 'Eliminar');
    }
  });

  // Autocompletador dentro de modal Nueva Favorita
  document.getElementById('meal-food-search').addEventListener('input', (e) => {
    const q = normalizeText(e.target.value);
    const list = document.getElementById('meal-food-suggestions');
    if (!q) { list.hidden = true; list.innerHTML = ''; return; }
    const matches = filterAndRankFoods(getAllFoods(), e.target.value).slice(0, 6);
    if (!matches.length) {
      list.hidden = false;
      list.innerHTML = '<span class="muted-text" style="padding:6px;">Sin coincidencias. Escribe los datos manualmente.</span>';
      return;
    }
    list.hidden = false;
    list.innerHTML = matches.map((f) => (
      `<button type="button" class="autocomplete-item" data-auto-food="${escapeHtml(f.id)}"><strong>${escapeHtml(f.name)}</strong><span>${fmtNum(f.kcal, 0)} kcal/${f.base === '100g' ? '100' : '1'}${escapeHtml(f.unitLabel)}</span></button>`
    )).join('');
  });

  document.getElementById('meal-food-suggestions').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-auto-food]');
    if (!btn) return;
    const food = findFoodById(btn.dataset.autoFood);
    if (!food) return;
    setMealAutoFoodId(food.id);
    document.getElementById('meal-food-suggestions').hidden = true;
    document.getElementById('meal-food-search').value = food.name;
    const qtyRow = document.getElementById('meal-food-qty-row');
    qtyRow.hidden = false;
    document.getElementById('meal-food-qty-label').textContent = `Cantidad (${food.unitLabel})`;
    document.getElementById('meal-food-qty').value = food.base === '100g' ? '100' : '1';
    applyMealAutoFoodMacros();
  });

  document.getElementById('meal-food-qty').addEventListener('input', applyMealAutoFoodMacros);

  document.querySelectorAll('[data-edit-meal-mode]').forEach((btn) => {
    btn.addEventListener('click', () => switchEditMealMode(btn.dataset.editMealMode));
  });
  document.getElementById('meal-edit-qty')?.addEventListener('input', (e) => {
    const val = parseDecimal(e.target.value);
    if (!Number.isFinite(val) || val < 0) return;
    applyEditMealQtyChange(val, false);
  });
  document.getElementById('btn-meal-qty-minus')?.addEventListener('click', () => {
    if (!editMealState) return;
    const step = isPer100Unit(editMealState.unit) ? 10 : 0.5;
    const min = isPer100Unit(editMealState.unit) ? 5 : 0.25;
    const next = Math.max(min, Math.round((editMealState.amount - step) * 100) / 100);
    applyEditMealQtyChange(next, true);
  });
  document.getElementById('btn-meal-qty-plus')?.addEventListener('click', () => {
    if (!editMealState) return;
    const step = isPer100Unit(editMealState.unit) ? 10 : 0.5;
    const next = Math.min(5000, Math.round((editMealState.amount + step) * 100) / 100);
    applyEditMealQtyChange(next, true);
  });
  ['meal-kcal', 'meal-protein', 'meal-carbs', 'meal-fat'].forEach((fid) => {
    document.getElementById(fid)?.addEventListener('input', () => {
      if (!editMealState) return;
      updateEditMealMacroSummary();
      const qty = editMealState.amount;
      if (qty > 0) {
        const scale = (editMealState.ref || 1) / qty;
        editMealState.baseMacros = {
          kcal: Math.max(0, parseDecimal(document.getElementById('meal-kcal').value) || 0) * scale,
          protein: Math.max(0, parseDecimal(document.getElementById('meal-protein').value) || 0) * scale,
          carbs: Math.max(0, parseDecimal(document.getElementById('meal-carbs').value) || 0) * scale,
          fat: Math.max(0, parseDecimal(document.getElementById('meal-fat').value) || 0) * scale
        };
      }
    });
  });

  document.getElementById('form-meal').addEventListener('submit', (e) => {
    e.preventDefault();
    const mode = document.getElementById('meal-mode').value;
    const id = document.getElementById('meal-id').value;
    const dateStr = document.getElementById('meal-date').value || nutritionDate;
    const name = document.getElementById('meal-name').value.trim();
    const kcal = parseDecimal(document.getElementById('meal-kcal').value);
    if (!name || !Number.isFinite(kcal) || kcal < 0) {
      showToast('Ingresa nombre y calorías válidas', true);
      return;
    }
    const data = {
      name, kcal,
      protein: Math.max(0, parseDecimal(document.getElementById('meal-protein').value) || 0),
      carbs: Math.max(0, parseDecimal(document.getElementById('meal-carbs').value) || 0),
      fat: Math.max(0, parseDecimal(document.getElementById('meal-fat').value) || 0)
    };
    if (mode === 'edit-meal') {
      const meal = getMealsForDate(dateStr).find((m) => m.id === id);
      if (meal) {
        Object.assign(meal, data, { mealSlot: editMealSlot });
        if (editMealState && editMealState.amount > 0) {
          meal.amount = editMealState.amount;
          meal.unit = editMealState.unit;
          meal.qty = editMealState.amount;
          meal.qtyUnit = editMealState.unit;
          if (editMealState.portionGrams > 0) {
            meal.portionGrams = Math.round(editMealState.portionGrams * 10) / 10;
          }
          const ref = editMealState.ref || (isPer100Unit(editMealState.unit) ? 100 : 1);
          const scale = ref / editMealState.amount;
          meal.baseMacros = {
            kcal: data.kcal * scale,
            protein: data.protein * scale,
            carbs: data.carbs * scale,
            fat: data.fat * scale
          };
        }
      }
      showToast('Comida actualizada');
    } else if (mode === 'edit-fav') {
      const pgRaw = document.getElementById('meal-fav-portion-grams')?.value ?? '';
      const pgNum = parseDecimal(pgRaw);
      const portionGrams = (Number.isFinite(pgNum) && pgNum > 0) ? Math.round(pgNum * 10) / 10 : 0;
      const fav = state.favoriteMeals.find((f) => f.id === id);
      if (fav) Object.assign(fav, data, { portionGrams });
      showToast('Favorita actualizada');
    } else if (mode === 'new-fav') {
      const pgRaw = document.getElementById('meal-fav-portion-grams')?.value ?? '';
      const pgNum = parseDecimal(pgRaw);
      const portionGrams = (Number.isFinite(pgNum) && pgNum > 0) ? Math.round(pgNum * 10) / 10 : 0;
      state.favoriteMeals.push({ id: uid('fav'), ...data, portionGrams });
      showToast('Favorita guardada');
    }
    saveState();
    closeDialog(document.getElementById('modal-meal'));
    hooks.refreshAll();
  });


}
