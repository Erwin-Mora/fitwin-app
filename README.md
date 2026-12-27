# FITWIN v3.8.0 — PWA Atlética de Entrenamiento y Nutrición

Aplicación web progresiva (**PWA**) 100% HTML5, CSS3 y JavaScript puro (ES6+), sin Node.js, sin frameworks y sin librerías JS/CSS externas por CDN. Diseñada bajo el sistema visual **Lima Atlético** (`#0C0D0E` / `#16181A` / `#1F2226` / `#C8F53B`), con **cero emojis** (únicamente íconos vectoriales SVG inline finos), enfoque *mobile-first* a 390px y lista para publicarse en **GitHub Pages**.

---

## Estructura de archivos y recursos reales

| Ruta | Función |
| --- | --- |
| `index.html` | Shell semántico, encabezado minimalista, 5 pestañas, onboarding paso a paso y modales `<dialog>`. |
| `styles.css` | Sistema visual **Lima Atlético** (modo oscuro por defecto y modo claro vía `data-theme="light"`), áreas táctiles ≥44px y cero scroll horizontal. |
| `app.js` | Lógica v3.8.0 completa: íconos SVG, splash in-app, migración automática segura v1/v2→v3.8.0, tarjetas útiles en Inicio (**Tu sesión de hoy**, **Hidratación** `waterByDate`, **Último PR**), encabezado `SERIES` y notas visibles en Progreso/Calendario/Edición, gráfica **Energía semanal** (días vacíos en 0, línea horizontal de meta y tooltip vertical de 3 niveles), **Recuperación muscular** (14 músculos, 72 h / 48 h), **Fotos de progreso** en **IndexedDB** con comparador Antes/Después, cardio por METs (`cardioSessions`), guía rápida de RIR (`?`), base `data/foods.json` + Open Food Facts opcional, foto de perfil persistente (`customPhoto`), selectores *bottom-sheet*, unidades `kg \| lb`, mapeo 1 a 1 de 15 músculos, 8 splits con guía ampliada, racha semanal por meta, sub-pestañas de Nutrición, historial agrupado por día único, gráficas SVG, calculadora IMC inteligente y calendario interactivo. |
| `data/foods.json` | Base local offline de **250 alimentos** en español (enfoque Latinoamérica/Ecuador) con calorías, macros (`p`, `c`, `f`), base (`100g` o `unidad`) y `aliases` para búsqueda inteligente sin tildes ni plurales. |
| `manifest.json` | Configuración PWA (`standalone`, vertical, `#0C0D0E`, íconos PNG `icon-fw-192.png` y `icon-fw-512.png` con versión `maskable`). |
| `sw.js` | *Service Worker* offline-first con 3 cachés separados: `fitwin-cache-v3.8.0` (código, `data/foods.json` y core), `fitwin-assets-v1` (15 ilustraciones de `assets/muscles/` para no redescargarlas en futuras actualizaciones) y `fitwin-ex-img-v1` (animaciones remotas de `free-exercise-db`). |
| `icon-fw-192.png` / `icon-fw-512.png` | Íconos PNG cuadrados sobre `#0C0D0E` (monograma FW al 70% de ancho, seguros para recorte circular `maskable` y usados también en favicon, `apple-touch-icon` y splash in-app). |
| `icon.png.jpeg` | Logotipo circular del brazo usado dentro de la interfaz (encabezado y avatares), optimizado a `256×256` JPEG (9.2 KB). |
| `assets/logo.jpeg` | Logotipo completo usado en la pantalla de bienvenida (onboarding). |
| `assets/muscles/*.jpeg` | 15 ilustraciones anatómicas exactas 1 a 1 (`pecho`, `espalda`, `hombros`, `hombro-posterior`, `trapecio`, `lumbar`, `biceps`, `triceps`, `antebrazos`, `abdomen`, `cuadriceps`, `isquiotibiales`, `gluteos`, `pantorrillas`, `fullbody`), optimizadas a `512×512` JPEG (306.8 KB total) y cargadas con `loading="lazy"`. |
| `AGENTS.md` | Reglas de arquitectura, paleta Lima Atlético y cero emojis. |
| `README.md` | Esta documentación. |

> **Optimización v3.5.1:** Se comprimieron las 15 imágenes de `assets/muscles/` (de 22.12 MB a **306.8 KB**) e `icon.png.jpeg` (de 1.16 MB a **9.2 KB**), y se eliminaron los archivos sin uso `icon-fw.jpeg` y `data/exercises.json` (el mapa compacto de rutas ya está integrado en `app.js`). El proyecto completo pesa **1.92 MB** sin `.git`.

---

## Funciones principales (v3.8.0)

- **Splash in-app y frases motivacionales aleatorias:** Overlay de entrada limpio sobre `#0C0D0E` con el logo `icon-fw-512.png` integrado sin borde ni recuadro (204px), barra corta lima y una frase aleatoria de las 30 frases (cierre automático suave tras ~1.8 s). Evita repetir la última frase guardando el índice en `localStorage` (`fitwin_last_quote_idx`), la sincroniza con la tarjeta de Inicio y permite cambiarla tocándola suavemente.
- **Selectores personalizados "Lima Atlético" (*bottom-sheet*):** Todos los `<select>` nativos (Rutina, Ejercicio agrupado en Progreso con buscador y conteo de sesiones, Perfil, Editar grupo muscular con miniaturas, Editar ejercicio, Calculadora IMC y Alimento propio) fueron reemplazados por un panel deslizable reutilizable con estética `#16181A` / `#262A2E` / `#C8F53B`.
- **Onboarding paso a paso (primer ingreso):** Logo `assets/logo.jpeg`, nombre y avatar (foto subida comprimida en `<canvas>` 200×200 o 6 avatares SVG + logo), datos físicos con altura inteligente (`cm` o `m`, punto o coma) e IMC en vivo, objetivo + metodología de rutina y resumen inicial. Botón `Omitir` disponible.
- **Encabezado global minimalista:** Logo circular + `FITWIN`, cambio de tema oscuro/claro y **avatar circular** que abre **Perfil y Ajustes** (con etiqueta discreta de versión `v3.8.0` al pie).
- **Switches `kg | lb` contextuales:** Ubicados únicamente donde hay pesos (**Entreno**, **Progreso**, sección **Entrenamiento** en **Calendario**, Perfil, Onboarding Paso 2 y Calculadora IMC). Nunca en la vista principal de **Nutrición**.
- **5 pestañas inferiores fijas (íconos SVG):**
  1. **Inicio:** Tarjeta hero (`#16181A`) con fecha en píldora lima, **saludo dinámico por hora real** y **frase motivacional interactiva**; 4 KPIs (`Series hoy`, `Calorías consumidas` con progreso `X / Y kcal`, **`Racha (semanas)`**, `Entrenos semanales`); **anillo SVG de progreso diario**; gráfica de **7 barras semanales**; y 3 tarjetas compactas útiles: **Tu sesión de hoy** (según la rutina activa y el día), **Hidratación** (`waterByDate` con meta editable, barra y botones `+ 250 ml` / `−`) y **Último récord personal (PR)**.
  2. **Entreno:** Selector segmentado **`Fuerza | Cardio`**. En **Fuerza**: indicador claro del día activo y **aviso `Editando: ...` + botón `Volver a hoy`**, selector *bottom-sheet* de rutina + **`Guía de rutina`**, cronómetro superior sticky, **15 grupos con mapeo exacto 1 a 1** y nombres completos hasta 2 líneas, **filtrado estricto de ejercicios**, encabezado completo **`SERIES`** y **guía rápida de RIR (`?`)**, corrección automática de `catalogId` y sugerencia de grupo al editar ejercicios, botones **`Guardar registro`** / **`Finalizar entreno`**, y modal **`Ver técnica`** con sección **`Ver tutoriales`** (enlace TikTok corregido vía Google `site:tiktok.com`). En **Cardio**: registro de 9 actividades con cálculo en vivo por **METs** (duración, intensidad Baja/Media/Alta, distancia opcional) e historial del día.
  3. **Progreso:** Switch `kg | lb` junto al título, selector *bottom-sheet* de ejercicios agrupados por músculo con buscador y conteo de sesiones, toggle **Peso máximo / Volumen total**, gráfica SVG de área en `#C8F53B`, tarjeta **Récords personales (PR)**, tarjeta **Energía semanal** (días vacíos en 0 excluidos del balance, **línea horizontal de meta diaria** y **tooltip vertical de 3 niveles**), tarjeta **Recuperación muscular** (14 músculos con ilustraciones de `assets/muscles/`, ventanas `72 h` / `48 h` y barras por color), sección **Fotos de progreso** en **IndexedDB** (`fitwin_photos_db` / `progress_photos`, compresión JPEG máx. `900px`, visor completo y **comparador Antes / Después**), e historial **agrupado en una sola tarjeta por día único**, con notas de series visibles y edición/borrado.
  4. **Nutrición:** Franja semanal interactiva (`Lun–Dom`), resumen superior con **anillo SVG grande de calorías**, 3 barras y **4 bloques visuales de macros**; debajo, **3 sub-pestañas limpias** (`Hoy`, `Añadir`, `Favoritas`) y **tarjetas compactas de 2 líneas**. Incluye **calculadora IMC inteligente**, base offline **`data/foods.json` (250 alimentos)** con búsqueda por sinónimos/tildes/plurales, botón opcional **"Buscar en internet (Open Food Facts)"** (con opción de guardar como alimento propio), registro manual colapsable y modal **Nueva favorita con autocompletador**.
  5. **Calendario:** Diseño minimalista (círculo `#C8F53B` con número negro en el día seleccionado y puntos sutiles debajo), accesos rápidos `+ Entreno` / `+ Comida`, switch `kg | lb` junto a **Entrenamiento**, sesiones de fuerza con **notas de series visibles** **y cardio**, resumen nutricional y edición/borrado con botones SVG compactos.
- **Perfil y Ajustes:** Edición de foto/avatar conservando la foto propia (`profile.customPhoto`) como **primera burbuja seleccionable** antes de los 6 íconos predeterminados + botón discreto **`Eliminar foto`**, datos físicos e IMC, rutina predeterminada (con confirmación de reemplazo de plantilla), **meta semanal de entrenos**, unidad base, descanso automático, apariencia, estadísticas, Exportar/Importar JSON, `Volver a ver bienvenida`, `Limpiar todos los datos` con doble confirmación (`BORRAR`, limpiando también IndexedDB) y etiqueta `v3.8.0`.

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
  "customFoods": []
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
