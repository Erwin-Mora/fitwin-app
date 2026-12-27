# FITWIN v3.8.7 — PWA Atlética de Entrenamiento y Nutrición

Aplicación web progresiva (**PWA**) 100% HTML5, CSS3 y JavaScript puro (ES6+), sin Node.js, sin frameworks y sin librerías JS/CSS externas por CDN. Diseñada bajo el sistema visual **Lima Atlético** (`#0C0D0E` / `#16181A` / `#1F2226` / `#C8F53B`), con **cero emojis** (únicamente íconos vectoriales SVG inline finos), enfoque *mobile-first* a 390px y lista para publicarse en **GitHub Pages**.

---

## Estructura de archivos y recursos reales

| Ruta | Función |
| --- | --- |
| `index.html` | Shell semántico, encabezado minimalista, 5 pestañas, onboarding paso a paso y modales `<dialog>`. |
| `styles.css` | Sistema visual **Lima Atlético** (modo oscuro por defecto y modo claro vía `data-theme="light"`), áreas táctiles ≥44px y cero scroll horizontal. |
| `app.js` | Lógica v3.8.7 completa: íconos SVG, **splash vectorial FW animado por capas (60 fps)** (omitido al recargar pestaña), **gráfica de doble línea (`Ambos \| Izq \| Der`) para ejercicios unilaterales** con puntos `#C8F53B` / `#38BDF8` y etiqueta de balance, **estado de navegación en `sessionStorage` (`fitwin_nav_state`)**, **gestor central `syncModalScrollLock()`** y blindaje de inputs/modales, migración automática segura v1/v2→v3.8.7, **Progreso diario inteligente**, **Recuperación muscular** con tiempo restante (`Faltan X h` / `Listo`) y ayuda `?`, **edición completa de registros de cardio** (`#modal-cardio-edit`), estrella favorita interactiva en lima, `kg \| lb` solo en contextos de peso, **modales sin auto-teclado (`tabindex="-1"`)**, etiqueta **`Total semanal`**, escala IMC `14–36`, **Energía semanal**, **Fotos de progreso** en **IndexedDB**, base `data/foods.json` (**337 alimentos**) + `Porción \| Gramos (g)`, **armador de platos / recetas (`state.customRecipes`)**, **`+ Alimento propio`** con **"Solo añadir hoy"** y **Open Food Facts rápido**. |
| `data/foods.json` | Base local offline de **337 alimentos** en español (incluye **44 platos caseros y típicos de Ecuador**, **35 ítems de cadenas/comida rápida** como KFC, McDonald's, Burger King, Subway y antojos, y **básicos de supermercados de Ecuador** con aliases de marcas locales; `gramsPerUnit` en todos los alimentos por unidad/plato) con calorías, macros (`p`, `c`, `f`), base (`100g` o `unidad`) y `aliases`. |
| `manifest.json` | Configuración PWA (`standalone`, vertical, `#0C0D0E`, íconos PNG `icon-fw-192.png` y `icon-fw-512.png` con versión `maskable`). |
| `sw.js` | *Service Worker* offline-first con 3 cachés separados: `fitwin-cache-v3.8.7` (código, `data/foods.json` y core), `fitwin-assets-v1` (15 ilustraciones de `assets/muscles/` para no redescargarlas en futuras actualizaciones) y `fitwin-ex-img-v1` (animaciones remotas de `free-exercise-db`). |
| `icon-fw-192.png` / `icon-fw-512.png` | Íconos PNG cuadrados sobre `#0C0D0E` (monograma FW al 70% de ancho, seguros para recorte circular `maskable` y usados también en favicon, `apple-touch-icon` y splash in-app). |
| `icon.png.jpeg` | Logotipo circular del brazo usado dentro de la interfaz (encabezado y avatares), optimizado a `256×256` JPEG (9.2 KB). |
| `assets/logo.jpeg` | Logotipo completo usado en la pantalla de bienvenida (onboarding). |
| `assets/muscles/*.jpeg` | 15 ilustraciones anatómicas exactas 1 a 1 (`pecho`, `espalda`, `hombros`, `hombro-posterior`, `trapecio`, `lumbar`, `biceps`, `triceps`, `antebrazos`, `abdomen`, `cuadriceps`, `isquiotibiales`, `gluteos`, `pantorrillas`, `fullbody`), optimizadas a `512×512` JPEG (306.8 KB total) y cargadas con `loading="lazy"`. |
| `AGENTS.md` | Reglas de arquitectura, paleta Lima Atlético y cero emojis. |
| `README.md` | Esta documentación. |

> **Optimización v3.5.1:** Se comprimieron las 15 imágenes de `assets/muscles/` (de 22.12 MB a **306.8 KB**) e `icon.png.jpeg` (de 1.16 MB a **9.2 KB**), y se eliminaron los archivos sin uso `icon-fw.jpeg` y `data/exercises.json` (el mapa compacto de rutas ya está integrado en `app.js`). El proyecto completo pesa **1.92 MB** sin `.git`.

---

## Funciones principales (v3.8.7)

- **Splash vectorial `FW` animado por capas (60 fps, sin borde cuadrado):** SVG inline fiel al monograma `FW` con discos de mancuerna a los lados (`discos-izq`, `letras-fw`, `discos-der`), sin fondo sólido ni recuadro: `FW` entra con escala elástica, los discos encajan desde los lados con rebote mecánico y el destello lima sigue el contorno real del vector (respetando `prefers-reduced-motion`). Si el usuario recarga dentro de la misma sesión, `sessionStorage` (`fitwin_nav_state`) restaura la pestaña y omite el splash.
- **Inicio — Progreso diario inteligente:** En días de entreno el anillo pondera `Entreno (50%) + Calorías (35%) + Agua (15%)`. En días de descanso el entreno no penaliza: pondera `Calorías (70%) + Agua (30%)` y muestra **`Descanso activo`** o **`Entreno extra`** si corresponde.
- **Entreno & Calendario — Edición de cardio:** Botón de editar (lápiz) junto al botón de borrar en **Entreno → Cardio** y **Calendario → Detalle del día**, abriendo **`#modal-cardio-edit`** (actividad, intensidad, duración, distancia opcional, fecha y cálculo en vivo por METs).
- **Progreso — Recuperación clara y desglose unilateral:**
  - En **`Cuerpo`**, **Recuperación muscular** muestra **`Faltan X h`** (o **`Falta < 1 h`**) / **`Listo`**, junto al botón `?` que abre la explicación de ventanas de `48 h` y `72 h`.
  - En **`Fuerza`**, los ejercicios unilaterales muestran selector **`Ambos | Izq | Der`**, dos bloques KPI (**Izquierdo** `#C8F53B` y **Derecho** `#38BDF8`), gráfica SVG de doble línea interactiva con puntos activos duales y etiqueta de balance (`Equilibrado`, `Izq +...`, `Der +...`), además del desglose **`Izq / Der`** en la caja **Mejor serie** de **PRs**.
- **Blindaje de inputs y modales:** Gestor centralizado `syncModalScrollLock()` conectado a `close` y `cancel` de todos los `<dialog>` (incluidos modales anidados, Escape y botón Atrás en Android), `user-select: text` / `touch-action: manipulation` explícitos en campos editables, overlay de splash con `pointer-events: none` / `display: none !important` al ocultarse, y `setupNumericGuards()` sin borrar estados intermedios decimales.
- **Selectores personalizados "Lima Atlético" (*bottom-sheet*):** Todos los `<select>` nativos fueron reemplazados por un panel deslizable reutilizable con estética `#16181A` / `#262A2E` / `#C8F53B`. Todos los `<dialog>` incluyen `tabindex="-1"` y reciben foco una sola vez en el contenedor al abrirse para evitar que el teclado salte automáticamente en móvil.
- **Encabezado global minimalista:** Logo circular + `FITWIN`, cambio de tema oscuro/claro y **avatar circular** que abre **Perfil y Ajustes** (con etiqueta discreta `v3.8.7`).
- **4. Nutrición — `Añadir` limpio, flujo rápido de recetas y 337 alimentos:**
  - En **Nutrición → `Añadir`**, el botón **`+ Armar plato / receta`** aparece arriba de **Base de alimentos**, y se eliminó el desplegable duplicado **"Registro manual rápido"**.
  - En **`#modal-recipe`**, al tocar un ingrediente se oculta temporalmente el buscador para enfocar la tarjeta de cantidad y se vuelve a mostrar limpio al pulsar **`+ Agregar ingrediente`** o **`×`**.
  - En **`+ Alimento propio`**, nueva casilla opcional **`Solo añadir hoy (sin guardar en mi base)`**.
  - En `#modal-food-select`, selector **`Porción | Gramos (g)`** (`gramsPerUnit`), plurales correctos, porciones caseras inteligentes, guía **`¿Sin balanza?` (`?`)** y limpieza de prefijos de idioma (`xx:`, `es:`, `en:`) en marcas de **Open Food Facts**.
  - Sección **Mis recetas** dentro de **Favoritas** (`state.customRecipes`, incluida en Exportar/Importar JSON y Limpiar datos) y estrella interactiva en lima (`#C8F53B`).
- **Perfil y Ajustes:** Foto/avatar persistente (`profile.customPhoto`), datos físicos e IMC, rutina predeterminada, meta semanal, unidad base, descanso automático, apariencia, Exportar/Importar JSON, `Volver a ver bienvenida`, `Limpiar todos los datos` (incluyendo IndexedDB) y etiqueta `v3.8.7`.

---

## Persistencia y migración automática (`localStorage`)

- **Clave principal:** `fitwin_data_v1` (conservada para no perder datos previos).
- **Respaldo previo a migración:**
  - Si se migra desde `v1` → copia literal en `fitwin_backup_v1`.
  - Si se migra desde `v2` → copia literal en `fitwin_backup_v2`.
  - Si el JSON guardado está corrupto → copia literal en `fitwin_corrupt_backup`.
- **Almacenamiento de pesos:** siempre internamente en **kg**. La conversión a `lb` (`1 kg = 2.20462 lb`) solo ocurre en visualización y edición.

```json
{
  "version": 3,
  "theme": "dark",
  "settings": { "unit": "kg", "autoRestTimer": false, "restPreset": 120, "activeRoutine": "ppl_ul", "weeklyGoal": null, "waterGoalMl": 2500 },
  "profile": {
    "name": "Enrique",
    "avatar": "logo",
    "customPhoto": "",
    "avatarType": "preset",
    "avatarId": "logo",
    "avatarDataUrl": "",
    "weightKg": 76,
    "heightCm": 175,
    "age": 26,
    "sex": "h",
    "activity": "moderado",
    "goalType": "volumen",
    "onboardingDone": true
  },
  "groups": [{ "id": "grp_pecho", "name": "Pecho", "muscle": "pecho" }],
  "exercises": [
    {
      "id": "ex_press_banca",
      "groupId": "grp_pecho",
      "name": "Press de banca",
      "targetSets": 4,
      "targetReps": "6-8",
      "targetRir": "1-2",
      "dayLabel": "Empuje",
      "catalogId": "cat_press_de_banca",
      "technique": null,
      "videoUrl": ""
    }
  ],
  "draft": { "date": "2026-12-25", "activeGroupId": "grp_pecho", "setsByExercise": {} },
  "sessions": [],
  "cardioSessions": [],
  "completedWorkoutDates": {},
  "nutritionGoal": { "kcal": 2400, "protein": 160, "carbs": 260, "fat": 75 },
  "mealsByDate": {},
  "waterByDate": {},
  "favoriteMeals": [],
  "customFoods": [],
  "customRecipes": []
}
```

---

## Imágenes de `free-exercise-db` y caché offline

- `app.js` mapea los ejercicios de nuestro catálogo en español (15 grupos musculares) a sus IDs reales verificados en `data/exercises.json` (`<id>/0.jpg` y `<id>/1.jpg` bajo `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/`).
- `sw.js` usa estrategia **cache-first / stale-while-revalidate** en el caché dedicado `fitwin-ex-img-v1`: cada animación que el usuario visualiza queda guardada para funcionar offline en el futuro. Si aún no hay conexión/caché, hace *fallback* limpio a la ilustración anatómica de `assets/muscles/*.jpeg`.

---

## Publicación en GitHub Pages

1. Sube `index.html`, `styles.css`, `app.js`, `manifest.json`, `sw.js`, `icon-fw-192.png`, `icon-fw-512.png`, `icon.png.jpeg`, `data/foods.json`, `assets/` y `README.md` a la raíz de tu repositorio.
2. En GitHub: **Settings → Pages → Deploy from a branch → `main` / `/ (root)` → Save**.
3. Abre la URL HTTPS en Chrome para Android → menú **Instalar aplicación**.
4. En cada nueva versión que publiques, incrementa `CACHE_NAME` en `sw.js` (ej. `fitwin-cache-v3.5.2`); el caché `fitwin-assets-v1` conserva las imágenes musculares sin obligar a descargarlas de nuevo.
