/* FITWIN v3.9.0 - js/nutrition.js (Capa 5: pestaña Nutrición, alimentos, Open Food Facts, favoritos, recetas y calculadora IMC) */
import { FALLBACK_FOOD_DB, WEEKDAYS_MON_SHORT, ICONS, icon } from './constants.js';
import {
  uid, normalizeText, toLocalISODate, parseISODate, getMondayWeekDates, formatDateMedium,
  formatDateShort, formatWeekdayDayMonth, getCurrentTimeHHMM, parseDecimal, parseHeightCm, fmtNum,
  escapeHtml, clamp, calcNutritionPlan, pluralizeUnitLabel, getFoodGramsPerUnit,
  renderMacroChipsHtml, showToast, openDialog, closeDialog, openDatePickerModal,
  askConfirm, syncCustomSelect, formatWeight, fromDisplayWeight
} from './utils.js';
import {
  state, activeTab, activeNutritionTab, nutritionDate, selectedFoodId, selectedFoodMode,
  recipeEditId, recipeDraftIngredients, recipePickerFoodId, recipePickerMode, mealAutoFoodId,
  calcGoalType, loadedFoodDb, onlineFoodResults, onlineFoodQuery, onlineFoodLoading, onlineFoodError,
  setActiveNutritionTab, setNutritionDate, setSelectedFoodId, setSelectedFoodMode,
  setRecipeEditId, setRecipeDraftIngredients, setRecipePickerFoodId, setRecipePickerMode,
  setMealAutoFoodId, setCalcGoalType, setLoadedFoodDb, setOnlineFoodResults,
  setOnlineFoodQuery, setOnlineFoodLoading, setOnlineFoodError,
  saveState, saveNavState, syncUnitButtonsUI,
  getMealsForDate, computeDayNutritionTotals, isKcalGoalMet, getAllFoods, findFoodById, hooks
} from './state.js';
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
        aliases: Array.isArray(f.aliases) ? f.aliases.map((a) => String(a)) : []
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
      <div class="food-item-row">
        <button type="button" class="food-item-btn" data-select-food="${escapeHtml(f.id)}">
          <span class="food-item-name">
            ${escapeHtml(f.name)}
            <span class="food-online-badge">Online</span>
          </span>
          <span class="food-item-meta">${fmtNum(f.kcal, 0)}\u00A0kcal · Prot.\u00A0${fmtNum(f.p, 1)}\u00A0g · Carbos\u00A0${fmtNum(f.c, 1)}\u00A0g · Grasas\u00A0${fmtNum(f.f, 1)}\u00A0g / 100\u00A0g</span>
        </button>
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
  const qTokens = q.split(/\s+/).filter(Boolean);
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
  const filtered = filterAndRankFoods(getAllFoods(), query).slice(0, 12);

  if (!filtered.length) {
    listEl.innerHTML = '<p class="muted-text" style="padding:6px 2px;">Sin resultados locales. Usa "+ Alimento propio" o busca en internet.</p>';
    renderOnlineFoodSection(query);
    return;
  }

  listEl.innerHTML = filtered.map((f) => {
    const baseText = f.base === '100g' ? `100\u00A0${f.unitLabel}` : `1\u00A0${f.unitLabel}`;
    return `
      <div class="food-item-row">
        <button type="button" class="food-item-btn" data-select-food="${escapeHtml(f.id)}">
          <span class="food-item-name">
            ${escapeHtml(f.name)}
            ${f.isCustom ? '<span class="food-custom-badge">Propio</span>' : ''}
          </span>
          <span class="food-item-meta">${fmtNum(f.kcal, 0)}\u00A0kcal · Prot.\u00A0${fmtNum(f.p, 1)}\u00A0g · Carbos\u00A0${fmtNum(f.c, 1)}\u00A0g · Grasas\u00A0${fmtNum(f.f, 1)}\u00A0g / ${escapeHtml(baseText)}</span>
        </button>
        ${f.isCustom ? `<button type="button" class="icon-btn-tiny danger" data-delete-custom-food="${escapeHtml(f.id)}" aria-label="Eliminar ${escapeHtml(f.name)}">${icon('trash', 15)}</button>` : ''}
      </div>
    `;
  }).join('');
  renderOnlineFoodSection(query);
}


export function renderSelectedFoodPanel(openSheet = false) {
  const panel = document.getElementById('food-selected');
  const titleEl = document.getElementById('modal-food-select-title');
  const dlg = document.getElementById('modal-food-select');
  const food = selectedFoodId ? findFoodById(selectedFoodId) : null;
  if (!food) {
    if (panel) panel.innerHTML = '';
    if (dlg && dlg.open) closeDialog(dlg);
    return;
  }
  const is100 = food.base === '100g';
  const gpu = getFoodGramsPerUnit(food);
  const hasGramsToggle = !is100 && gpu > 0;
  if (!hasGramsToggle) setSelectedFoodMode('portion');
  const isGramsMode = hasGramsToggle && selectedFoodMode === 'grams';
  const chips = getSmartPortionChips(food, selectedFoodMode);
  const defaultQty = is100 ? 100 : (isGramsMode ? gpu : 1);
  const qtyUnitDisplay = is100
    ? food.unitLabel
    : (isGramsMode ? 'g' : pluralizeUnitLabel(food.unitLabel, 1));

  if (titleEl) {
    const badge = food.isOnline
      ? ' <span class="food-online-badge">Online</span>'
      : (food.isCustom ? ' <span class="food-custom-badge">Propio</span>' : '');
    titleEl.innerHTML = `${escapeHtml(food.name)}${badge}`;
  }

  const modeBarHtml = hasGramsToggle ? `
    <div class="food-mode-bar">
      <div class="segmented" role="group" aria-label="Modo de cantidad">
        <button type="button" class="seg-btn ${!isGramsMode ? 'is-active' : ''}" data-food-mode="portion" aria-pressed="${!isGramsMode}">Porción</button>
        <button type="button" class="seg-btn ${isGramsMode ? 'is-active' : ''}" data-food-mode="grams" aria-pressed="${isGramsMode}">Gramos (g)</button>
      </div>
      <p class="food-grams-hint">1 ${escapeHtml(food.unitLabel)} ≈ ${gpu} g</p>
    </div>
  ` : '';

  panel.innerHTML = `
    ${modeBarHtml}
    <div class="qty-row">
      <div class="qty-label-group">
        <label class="field-label" for="food-qty-input">Cantidad (${escapeHtml(qtyUnitDisplay)})</label>
        <button type="button" class="rir-help-btn" id="btn-portion-guide" aria-label="Guía rápida sin balanza" title="¿Sin balanza?">?</button>
      </div>
      <input type="number" inputmode="decimal" step="any" min="0" id="food-qty-input" class="input input-num" placeholder="0" value="${defaultQty}">
    </div>
    <div class="qty-chips">
      ${chips.map((c) => `<button type="button" class="qty-chip" data-qty-chip="${c.qty}">${escapeHtml(c.label)}</button>`).join('')}
    </div>
    <div class="food-preview-pills" id="food-preview-pills"></div>
    <div class="food-sheet-checks">
      <label class="check-inline" for="food-save-fav">
        <input type="checkbox" id="food-save-fav">
        <span>Guardar en favoritos</span>
      </label>
      ${food.isOnline ? `<label class="check-inline" for="food-save-local">
        <input type="checkbox" id="food-save-local">
        <span>Guardar en mi base local</span>
      </label>` : ''}
    </div>
    <button type="button" class="btn btn-primary food-sheet-submit" id="btn-food-add-day">Añadir al día</button>
  `;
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
  return {
    food,
    qty,
    effectiveUnit,
    kcal: food.kcal * factor,
    protein: food.p * factor,
    carbs: food.c * factor,
    fat: food.f * factor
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
  el.innerHTML = renderMacroChipsHtml({
    kcal: calc.kcal,
    protein: calc.protein,
    carbs: calc.carbs,
    fat: calc.fat,
    kcalText: `${fmtNum(calc.kcal, 0)} kcal`,
    decimals: 1,
    compact: false
  });
}

export function setNutritionSubTab(tabName) {
  const valid = ['hoy', 'anadir', 'favoritas'];
  setActiveNutritionTab(valid.includes(tabName) ? tabName : 'hoy');
  document.querySelectorAll('[data-nutr-tab]').forEach((btn) => {
    const isAct = btn.dataset.nutrTab === activeNutritionTab;
    btn.classList.toggle('is-active', isAct);
    btn.setAttribute('aria-selected', String(isAct));
  });
  const pHoy = document.getElementById('nutr-panel-hoy');
  const pAdd = document.getElementById('nutr-panel-anadir');
  const pFav = document.getElementById('nutr-panel-favoritas');
  if (pHoy) pHoy.hidden = activeNutritionTab !== 'hoy';
  if (pAdd) pAdd.hidden = activeNutritionTab !== 'anadir';
  if (pFav) pFav.hidden = activeNutritionTab !== 'favoritas';
  saveNavState();
}

export function renderNutritionView() {
  const todayISO = toLocalISODate();
  const dayPretty = formatWeekdayDayMonth(nutritionDate);
  document.getElementById('nutrition-date-label').textContent = nutritionDate === todayISO
    ? `${dayPretty} · Hoy`
    : dayPretty;

  renderNutritionWeekStrip();

  const goal = state.nutritionGoal;
  const totals = computeDayNutritionTotals(nutritionDate);
  const kcalPct = goal.kcal > 0 ? Math.round((totals.kcal / goal.kcal) * 100) : 0;
  const diff = goal.kcal - totals.kcal;
  let statusText = `Faltan ${fmtNum(Math.max(0, diff), 0)} kcal`;
  if (totals.kcal > 0 && kcalPct >= 90 && kcalPct <= 110) statusText = 'Meta calórica cumplida';
  else if (kcalPct > 110) statusText = `Excedente de ${fmtNum(Math.abs(diff), 0)} kcal`;

  document.getElementById('kcal-consumed').textContent = fmtNum(totals.kcal, 0);
  document.getElementById('kcal-target').textContent = `/ ${fmtNum(goal.kcal, 0)} kcal`;
  document.getElementById('kcal-percent').textContent = `${kcalPct}% de la meta`;
  document.getElementById('kcal-status-text').textContent = statusText;

  const circ = 2 * Math.PI * 58; // 364.42
  const ring = document.getElementById('kcal-ring-fill');
  ring.style.strokeDashoffset = String(circ * (1 - clamp(kcalPct, 0, 100) / 100));
  ring.classList.toggle('is-warn', kcalPct > 110 && kcalPct <= 120);
  ring.classList.toggle('is-over', kcalPct > 120);

  document.getElementById('macro-protein-val').textContent = `${fmtNum(totals.protein, 0)} / ${goal.protein} g`;
  document.getElementById('macro-carbs-val').textContent = `${fmtNum(totals.carbs, 0)} / ${goal.carbs} g`;
  document.getElementById('macro-fat-val').textContent = `${fmtNum(totals.fat, 0)} / ${goal.fat} g`;

  document.getElementById('bar-protein').style.width = `${goal.protein > 0 ? clamp((totals.protein / goal.protein) * 100, 0, 100) : 0}%`;
  document.getElementById('bar-carbs').style.width = `${goal.carbs > 0 ? clamp((totals.carbs / goal.carbs) * 100, 0, 100) : 0}%`;
  document.getElementById('bar-fat').style.width = `${goal.fat > 0 ? clamp((totals.fat / goal.fat) * 100, 0, 100) : 0}%`;

  // 4 bloques visuales claros SOLO en el resumen superior de Nutrición
  const topMacrosEl = document.getElementById('nutrition-top-macros');
  if (topMacrosEl) {
    topMacrosEl.innerHTML = renderMacroChipsHtml({
      kcal: totals.kcal,
      protein: totals.protein,
      carbs: totals.carbs,
      fat: totals.fat,
      kcalText: `${fmtNum(totals.kcal, 0)} kcal`,
      decimals: 0,
      compact: false
    });
  }

  renderFoodResults(document.getElementById('food-search').value);
  if (!selectedFoodId || !findFoodById(selectedFoodId)) {
    setSelectedFoodId(null);
    renderSelectedFoodPanel();
  }

  const meals = getMealsForDate(nutritionDate);
  document.getElementById('meals-count').textContent = String(meals.length);
  const hoyTabBtn = document.getElementById('nutr-tab-hoy');
  if (hoyTabBtn) hoyTabBtn.textContent = meals.length > 0 ? `Hoy (${meals.length})` : 'Hoy';

  const mealsEl = document.getElementById('meals-list');
  if (!meals.length) {
    mealsEl.innerHTML = '<div class="empty-state"><strong>Sin comidas registradas</strong>Usa la pestaña "Añadir" o "Favoritas" para sumar una comida.</div>';
  } else {
    mealsEl.innerHTML = meals.map((m) => {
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
  }

  const recipesEl = document.getElementById('recipes-list');
  if (recipesEl) {
    const recipes = Array.isArray(state.customRecipes) ? state.customRecipes : [];
    if (!recipes.length) {
      recipesEl.innerHTML = '<div class="empty-state"><strong>Sin recetas guardadas</strong>Usa "+ Armar plato / receta" para combinar ingredientes y guardarlos.</div>';
    } else {
      recipesEl.innerHTML = recipes.map((r) => {
        const ingSummary = r.ingredients.length
          ? r.ingredients.map((i) => i.name).join(', ')
          : 'Sin ingredientes';
        return `
          <article class="fav-card meal-card-compact">
            <div class="meal-compact-top">
              <div class="meal-info">
                <h4 class="meal-name">${escapeHtml(r.name)}</h4>
                <span class="recipe-card-ings">${r.ingredients.length} ing. · ${escapeHtml(ingSummary)}</span>
              </div>
              <div class="meal-actions">
                <button type="button" class="btn btn-primary btn-xs" data-action="add-recipe-to-day" data-recipe-id="${escapeHtml(r.id)}">Añadir</button>
                <button type="button" class="icon-btn-tiny" data-action="edit-recipe" data-recipe-id="${escapeHtml(r.id)}" aria-label="Editar ${escapeHtml(r.name)}">${icon('edit', 15)}</button>
                <button type="button" class="icon-btn-tiny danger" data-action="delete-recipe" data-recipe-id="${escapeHtml(r.id)}" aria-label="Borrar ${escapeHtml(r.name)}">${icon('trash', 15)}</button>
              </div>
            </div>
            <p class="meal-compact-macros">
              <strong class="meal-kcal-accent">${fmtNum(r.kcal, 0)}\u00A0kcal</strong>
              <span aria-hidden="true">·</span>
              <span>Prot\u00A0${fmtNum(r.protein, 0)}\u00A0g · Carbos\u00A0${fmtNum(r.carbs, 0)}\u00A0g · Grasas\u00A0${fmtNum(r.fat, 0)}\u00A0g</span>
            </p>
          </article>
        `;
      }).join('');
    }
  }

  const favEl = document.getElementById('favorites-list');
  if (!state.favoriteMeals.length) {
    favEl.innerHTML = '<div class="empty-state"><strong>Sin comidas favoritas</strong>Guarda tus comidas frecuentes para sumarlas con un toque.</div>';
  } else {
    favEl.innerHTML = state.favoriteMeals.map((f) => `
      <article class="fav-card meal-card-compact">
        <div class="meal-compact-top">
          <div class="meal-info">
            <h4 class="meal-name">${escapeHtml(f.name)}</h4>
          </div>
          <div class="meal-actions">
            <button type="button" class="btn btn-primary btn-xs" data-action="add-fav-to-day" data-fav-id="${escapeHtml(f.id)}">Añadir</button>
            <button type="button" class="icon-btn-tiny" data-action="edit-fav" data-fav-id="${escapeHtml(f.id)}" aria-label="Editar ${escapeHtml(f.name)}">${icon('edit', 15)}</button>
            <button type="button" class="icon-btn-tiny danger" data-action="delete-fav" data-fav-id="${escapeHtml(f.id)}" aria-label="Borrar ${escapeHtml(f.name)}">${icon('trash', 15)}</button>
          </div>
        </div>
        <p class="meal-compact-macros">
          <strong class="meal-kcal-accent">${fmtNum(f.kcal, 0)}\u00A0kcal</strong>
          <span aria-hidden="true">·</span>
          <span>Prot\u00A0${fmtNum(f.protein, 0)}\u00A0g · Carbos\u00A0${fmtNum(f.carbs, 0)}\u00A0g · Grasas\u00A0${fmtNum(f.fat, 0)}\u00A0g</span>
        </p>
      </article>
    `).join('');
  }

  setNutritionSubTab(activeNutritionTab);
}

// -------------------- Armador de platos / recetas propias --------------------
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
  const totalsEl = document.getElementById('recipe-totals');
  if (countEl) countEl.textContent = String(recipeDraftIngredients.length);
  if (listEl) {
    if (!recipeDraftIngredients.length) {
      listEl.innerHTML = '<p class="muted-text">Busca arriba y agrega los ingredientes de tu plato.</p>';
    } else {
      listEl.innerHTML = recipeDraftIngredients.map((ing, idx) => `
        <div class="recipe-ing-item">
          <div class="recipe-ing-info">
            <strong>${escapeHtml(ing.name)}</strong>
            <span>${fmtNum(ing.qty, 1)} ${escapeHtml(ing.qtyUnit)} · ${fmtNum(ing.kcal, 0)} kcal · P ${fmtNum(ing.protein, 1)}g · C ${fmtNum(ing.carbs, 1)}g · G ${fmtNum(ing.fat, 1)}g</span>
          </div>
          <button type="button" class="icon-btn-tiny danger" data-recipe-remove-idx="${idx}" aria-label="Quitar ${escapeHtml(ing.name)}">${icon('close', 16)}</button>
        </div>
      `).join('');
    }
  }
  if (totalsEl) {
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
}

export function openRecipeModal(recipeToEdit = null) {
  setRecipeEditId(recipeToEdit ? recipeToEdit.id : '');
  setRecipeDraftIngredients(recipeToEdit
    ? recipeToEdit.ingredients.map((i) => ({ ...i }))
    : []);
  setRecipePickerFoodId(null);
  setRecipePickerMode('portion');
  document.getElementById('modal-recipe-title').textContent = recipeToEdit ? 'Editar receta' : 'Armar plato / receta';
  document.getElementById('recipe-edit-id').value = recipeEditId;
  document.getElementById('recipe-name').value = recipeToEdit ? recipeToEdit.name : '';
  document.getElementById('recipe-ing-search').value = '';
  document.getElementById('recipe-save-check').checked = true;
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
  const totals = computeRecipeTotals(recipeDraftIngredients);
  const shouldSaveRecipe = !addToDay || document.getElementById('recipe-save-check').checked;
  let savedMsg = 'Plato añadido al día';

  if (shouldSaveRecipe) {
    if (!Array.isArray(state.customRecipes)) state.customRecipes = [];
    const existingIdx = recipeEditId ? state.customRecipes.findIndex((r) => r.id === recipeEditId) : -1;
    const recipeObj = {
      id: existingIdx >= 0 ? state.customRecipes[existingIdx].id : uid('rec'),
      name,
      ingredients: recipeDraftIngredients.map((i) => ({ ...i })),
      kcal: Number(totals.kcal.toFixed(1)),
      protein: Number(totals.protein.toFixed(1)),
      carbs: Number(totals.carbs.toFixed(1)),
      fat: Number(totals.fat.toFixed(1))
    };
    if (existingIdx >= 0) state.customRecipes[existingIdx] = recipeObj;
    else state.customRecipes.push(recipeObj);
    saveState();
    savedMsg = addToDay ? 'Receta guardada y añadida al día' : (existingIdx >= 0 ? 'Receta actualizada' : 'Receta guardada');
  }

  if (addToDay) {
    addMealToDate(nutritionDate, {
      name,
      kcal: totals.kcal,
      protein: totals.protein,
      carbs: totals.carbs,
      fat: totals.fat
    });
  }

  closeDialog(document.getElementById('modal-recipe'));
  hooks.refreshAll();
  showToast(savedMsg);
}

export function addMealToDate(dateStr, meal) {
  if (!state.mealsByDate[dateStr]) state.mealsByDate[dateStr] = [];
  const entry = {
    id: uid('meal'),
    name: meal.name.trim().slice(0, 60),
    kcal: Math.max(0, Number(meal.kcal) || 0),
    protein: Math.max(0, Number(meal.protein) || 0),
    carbs: Math.max(0, Number(meal.carbs) || 0),
    fat: Math.max(0, Number(meal.fat) || 0),
    time: getCurrentTimeHHMM()
  };
  if (meal.foodId) entry.foodId = meal.foodId;
  if (Number.isFinite(meal.qty)) entry.qty = meal.qty;
  if (meal.qtyUnit) entry.qtyUnit = meal.qtyUnit;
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
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="#C8F53B" stroke="#C8F53B" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS.star}</svg>`;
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
    fat: Math.max(0, Number(meal.fat) || 0)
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
}

// Calculadora IMC y Metas
export function openCalculatorModal() {
  syncUnitButtonsUI();
  document.getElementById('calc-weight').value = state.profile.weightKg ? formatWeight(state.profile.weightKg, false) : '';
  document.getElementById('calc-height').value = state.profile.heightCm ? String(state.profile.heightCm) : '';
  document.getElementById('calc-age').value = state.profile.age ? String(state.profile.age) : '';
  document.getElementById('calc-sex').value = state.profile.sex || 'h';
  document.getElementById('calc-activity').value = state.profile.activity || 'moderado';
  setCalcGoalType(state.profile.goalType || 'mantenimiento');

  document.querySelectorAll('[data-goal-type]').forEach((b) => {
    const active = b.dataset.goalType === calcGoalType;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-pressed', String(active));
  });

  renderCalculatorResults();
  syncCustomSelect('calc-sex');
  syncCustomSelect('calc-activity');
  openDialog('modal-calculator');
}

export function computeCalculatorData() {
  const wKg = fromDisplayWeight(document.getElementById('calc-weight').value);
  const heightCm = parseHeightCm(document.getElementById('calc-height').value);
  const age = parseDecimal(document.getElementById('calc-age').value);
  const sex = document.getElementById('calc-sex').value === 'm' ? 'm' : 'h';
  const activity = document.getElementById('calc-activity').value;
  const plan = calcNutritionPlan({ weightKg: wKg, heightCm, age, sex, activity, goalType: calcGoalType });
  if (!plan) return null;
  return { weightKg: wKg, heightCm, age: Math.round(age), sex, activity, ...plan };
}

export function renderCalculatorResults() {
  const out = document.getElementById('calc-results');
  const data = computeCalculatorData();
  if (!data) {
    out.innerHTML = '<p class="muted-text">Ingresa peso, altura y edad para calcular tu IMC y meta sugerida.</p>';
    return;
  }
  const markerPct = clamp(((data.imc - 14) / 22) * 100, 2, 98);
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
    <p class="muted-text" style="margin-top:4px;">Mantenimiento: <strong>${data.maintenance} kcal/día</strong></p>
    ${renderMacroChipsHtml({ kcal: data.goal.kcal, protein: data.goal.protein, carbs: data.goal.carbs, fat: data.goal.fat, kcalText: `${data.goal.kcal} kcal`, decimals: 0, compact: true })}
  `;
}


export function bindNutritionEvents() {
  // --- Nutrición ---
  document.querySelectorAll('[data-nutr-tab]').forEach((btn) => {
    btn.addEventListener('click', () => setNutritionSubTab(btn.dataset.nutrTab));
  });
  document.getElementById('btn-nutrition-date')?.addEventListener('click', () => {
    openDatePickerModal(
      nutritionDate || toLocalISODate(),
      (iso) => {
        setNutritionDate(iso);
        renderNutritionView();
      },
      'Fecha de nutrición'
    );
  });
  document.getElementById('nutrition-week-strip').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-nutr-day]');
    if (!btn) return;
    setNutritionDate(btn.dataset.nutrDay);
    renderNutritionView();
  });

  document.getElementById('btn-open-calc').addEventListener('click', openCalculatorModal);
  ['calc-weight', 'calc-height', 'calc-age', 'calc-sex', 'calc-activity'].forEach((id) => {
    document.getElementById(id).addEventListener('input', renderCalculatorResults);
    document.getElementById(id).addEventListener('change', renderCalculatorResults);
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
      goalType: calcGoalType
    };
    state.nutritionGoal = { ...data.goal };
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

  document.getElementById('food-search').addEventListener('input', (e) => renderFoodResults(e.target.value));
  document.getElementById('food-online-wrap').addEventListener('click', (e) => {
    if (e.target.closest('#btn-search-online-food')) {
      searchOpenFoodFacts(document.getElementById('food-search').value);
      return;
    }
    const sel = e.target.closest('[data-select-food]');
    if (sel) {
      setSelectedFoodId(sel.dataset.selectFood);
      setSelectedFoodMode('portion');
      renderSelectedFoodPanel(true);
    }
  });
  document.getElementById('food-results').addEventListener('click', (e) => {
    const delBtn = e.target.closest('[data-delete-custom-food]');
    if (delBtn) {
      const fid = delBtn.dataset.deleteCustomFood;
      const food = state.customFoods.find((f) => f.id === fid);
      if (!food) return;
      askConfirm('Eliminar alimento', `¿Quitar "${food.name}" de tu base local?`, () => {
        state.customFoods = state.customFoods.filter((f) => f.id !== fid);
        if (selectedFoodId === fid) { setSelectedFoodId(null); renderSelectedFoodPanel(false); }
        saveState();
        renderFoodResults(document.getElementById('food-search').value);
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
    });
  }

  document.getElementById('food-selected').addEventListener('input', (e) => {
    if (e.target.id === 'food-qty-input') updateSelectedFoodPreview();
  });
  document.getElementById('food-selected').addEventListener('click', (e) => {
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
      const meal = {
        name: `${calc.food.name} (${fmtNum(calc.qty, 1)} ${calc.effectiveUnit})`,
        kcal: calc.kcal, protein: calc.protein, carbs: calc.carbs, fat: calc.fat,
        foodId: savedLocalId, qty: calc.qty, qtyUnit: calc.effectiveUnit
      };
      addMealToDate(nutritionDate, meal);
      const saveFav = document.getElementById('food-save-fav')?.checked;
      if (saveFav) addFavoriteIfUnique(meal);
      setSelectedFoodId(null);
      closeDialog(document.getElementById('modal-food-select'));
      hooks.refreshAll();
      showToast(saveFav ? 'Añadido y guardado en favoritos' : (saveLocal && calc.food.isOnline ? 'Añadido y guardado en tu base local' : 'Alimento añadido'));
    }
  });

  document.getElementById('btn-new-custom-food').addEventListener('click', () => {
    document.getElementById('form-custom-food').reset();
    document.getElementById('cf-unit-label').value = 'g';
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
      addMealToDate(nutritionDate, { name, kcal, protein: pVal, carbs: cVal, fat: fVal });
      closeDialog(document.getElementById('modal-custom-food'));
      hooks.refreshAll();
      showToast('Comida añadida al día');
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
    setSelectedFoodId(nf.id);
    document.getElementById('food-search').value = '';
    renderFoodResults('');
    renderSelectedFoodPanel();
    showToast('Alimento propio guardado');
  });

  document.getElementById('meals-list').addEventListener('click', (e) => {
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
        recipeDraftIngredients.push({
          foodId: calc.food.id,
          name: calc.food.name,
          qty: calc.qty,
          qtyUnit: calc.qtyUnit,
          kcal: Number(calc.kcal.toFixed(1)),
          protein: Number(calc.protein.toFixed(1)),
          carbs: Number(calc.carbs.toFixed(1)),
          fat: Number(calc.fat.toFixed(1))
        });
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
      if (!rm) return;
      const idx = Number(rm.dataset.recipeRemoveIdx);
      if (Number.isInteger(idx) && idx >= 0 && idx < recipeDraftIngredients.length) {
        recipeDraftIngredients.splice(idx, 1);
        renderRecipeDraftListAndTotals();
      }
    });
  }

  const btnRecSaveOnly = document.getElementById('btn-recipe-save-only');
  if (btnRecSaveOnly) btnRecSaveOnly.addEventListener('click', () => saveRecipeAction(false));
  const btnRecSaveAdd = document.getElementById('btn-recipe-save-add');
  if (btnRecSaveAdd) btnRecSaveAdd.addEventListener('click', () => saveRecipeAction(true));

  const recipesListEl = document.getElementById('recipes-list');
  if (recipesListEl) {
    recipesListEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const rec = (state.customRecipes || []).find((r) => r.id === btn.dataset.recipeId);
      if (!rec) return;
      if (btn.dataset.action === 'add-recipe-to-day') {
        addMealToDate(nutritionDate, {
          name: rec.name, kcal: rec.kcal, protein: rec.protein, carbs: rec.carbs, fat: rec.fat
        });
        hooks.refreshAll();
        showToast(`"${rec.name}" añadida`);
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

  document.getElementById('btn-add-favorite').addEventListener('click', () => openMealModal('new-fav', null));
  document.getElementById('favorites-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const fav = state.favoriteMeals.find((f) => f.id === btn.dataset.favId);
    if (!fav) return;
    if (btn.dataset.action === 'add-fav-to-day') {
      addMealToDate(nutritionDate, fav);
      hooks.refreshAll();
      showToast(`"${fav.name}" añadida`);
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
      if (meal) Object.assign(meal, data);
      showToast('Comida actualizada');
    } else if (mode === 'edit-fav') {
      const fav = state.favoriteMeals.find((f) => f.id === id);
      if (fav) Object.assign(fav, data);
      showToast('Favorita actualizada');
    } else if (mode === 'new-fav') {
      state.favoriteMeals.push({ id: uid('fav'), ...data });
      showToast('Favorita guardada');
    }
    saveState();
    closeDialog(document.getElementById('modal-meal'));
    hooks.refreshAll();
  });


}
