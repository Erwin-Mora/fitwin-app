# FITWIN v3.8.3 — PWA Atlética de Entrenamiento y Nutrición

Aplicación web progresiva (**PWA**) 100% HTML5, CSS3 y JavaScript puro (ES6+), sin Node.js, sin frameworks y sin librerías JS/CSS externas por CDN. Diseñada bajo el sistema visual **Lima Atlético** (`#0C0D0E` / `#16181A` / `#1F2226` / `#C8F53B`), con **cero emojis** (únicamente íconos vectoriales SVG inline finos), enfoque *mobile-first* a 390px y lista para publicarse en **GitHub Pages**.

---

## Estructura de archivos y recursos reales

| Ruta | Función |
| --- | --- |
| `index.html` | Shell semántico, encabezado minimalista, 5 pestañas, onboarding paso a paso y modales `<dialog>`. |
| `styles.css` | Sistema visual **Lima Atlético** (modo oscuro por defecto y modo claro vía `data-theme="light"`), áreas táctiles ≥44px y cero scroll horizontal. |
| `app.js` | Lógica v3.8.3 completa: íconos SVG, splash in-app, migración automática segura v1/v2→v3.8.3, **estrella favorita interactiva en lima (`#C8F53B`)**, **gráfica SVG interactiva con arrastre y punto activo dinámico**, ocultación de `kg \| lb` en `Cuerpo` y `Energía`, **modales sin auto-teclado (`tabindex="-1"`)**, etiqueta **`Total semanal`**, escala IMC `14–36`, tarjeta de descanso con cardio suave en Inicio, auto-actualización de fecha en Entreno, **modo unilateral (`Izq / Der`)** con copia `=` y retrocompatibilidad, filtro rápido **`Hoy \| Todos`**, **Progreso** en 3 sub-pestañas (`Fuerza \| Cuerpo \| Energía`) con **Resumen semanal**, sub-pestañas en **Calendario**, **Energía semanal**, **Recuperación muscular**, **Fotos de progreso** en **IndexedDB**, cardio por METs, guía RIR (`?`), base `data/foods.json` (**294 alimentos** con platos caseros y ecuatorianos) + **Open Food Facts rápido** (`search.openfoodfacts.org` con fallback API v2 y timeout 8 s), **porciones caseras inteligentes** y guía **`¿Sin balanza?` (`?`)** en *bottom-sheet* `#modal-food-select`. |
| `data/foods.json` | Base local offline de **294 alimentos** en español (incluye **44 platos caseros y típicos de Ecuador**) con calorías, macros (`p`, `c`, `f`), base (`100g` o `unidad`) y `aliases` para búsqueda inteligente sin tildes ni plurales. |
| `manifest.json` | Configuración PWA (`standalone`, vertical, `#0C0D0E`, íconos PNG `icon-fw-192.png` y `icon-fw-512.png` con versión `maskable`). |
| `sw.js` | *Service Worker* offline-first con 3 cachés separados: `fitwin-cache-v3.8.3` (código, `data/foods.json` y core), `fitwin-assets-v1` (15 ilustraciones de `assets/muscles/` para no redescargarlas en futuras actualizaciones) y `fitwin-ex-img-v1` (animaciones remotas de `free-exercise-db`). |
| `icon-fw-192.png` / `icon-fw-512.png` | Íconos PNG cuadrados sobre `#0C0D0E` (monograma FW al 70% de ancho, seguros para recorte circular `maskable` y usados también en favicon, `apple-touch-icon` y splash in-app). |
| `icon.png.jpeg` | Logotipo circular del brazo usado dentro de la interfaz (encabezado y avatares), optimizado a `256×256` JPEG (9.2 KB). |
| `assets/logo.jpeg` | Logotipo completo usado en la pantalla de bienvenida (onboarding). |
| `assets/muscles/*.jpeg` | 15 ilustraciones anatómicas exactas 1 a 1 (`pecho`, `espalda`, `hombros`, `hombro-posterior`, `trapecio`, `lumbar`, `biceps`, `triceps`, `antebrazos`, `abdomen`, `cuadriceps`, `isquiotibiales`, `gluteos`, `pantorrillas`, `fullbody`), optimizadas a `512×512` JPEG (306.8 KB total) y cargadas con `loading="lazy"`. |
| `AGENTS.md` | Reglas de arquitectura, paleta Lima Atlético y cero emojis. |
| `README.md` | Esta documentación. |

> **Optimización v3.5.1:** Se comprimieron las 15 imágenes de `assets/muscles/` (de 22.12 MB a **306.8 KB**) e `icon.png.jpeg` (de 1.16 MB a **9.2 KB**), y se eliminaron los archivos sin uso `icon-fw.jpeg` y `data/exercises.json` (el mapa compacto de rutas ya está integrado en `app.js`). El proyecto completo pesa **1.92 MB** sin `.git`.

---

## Funciones principales (v3.8.3)

- **Splash in-app y frases motivacionales aleatorias:** Overlay de entrada limpio sobre `#0C0D0E` con el logo `icon-fw-512.png` integrado sin borde ni recuadro (204px), barra corta lima y una frase aleatoria de las 30 frases (cierre automático suave tras ~1.8 s). Evita repetir la última frase guardando el índice en `localStorage` (`fitwin_last_quote_idx`), la sincroniza con la tarjeta de Inicio y permite cambiarla tocándola suavemente.
- **Selectores personalizados "Lima Atlético" (*bottom-sheet*):** Todos los `<select>` nativos (Rutina, Ejercicio agrupado en Progreso con buscador y conteo de sesiones, Perfil, Editar grupo muscular con miniaturas, Editar ejercicio, Calculadora IMC y Alimento propio) fueron reemplazados por un panel deslizable reutilizable con estética `#16181A` / `#262A2E` / `#C8F53B`. Todos los `<dialog>` incluyen `tabindex="-1"` y reciben foco en el propio contenedor para evitar que el teclado salte automáticamente en móvil.
- **Onboarding paso a paso (primer ingreso):** Logo `assets/logo.jpeg`, nombre y avatar (foto subida comprimida en `<canvas>` 200×200 o 6 avatares SVG + logo), datos físicos con altura inteligente (`cm` o `m`, punto o coma) e IMC en vivo, objetivo + metodología de rutina y resumen inicial. Botón `Omitir` disponible.
- **Encabezado global minimalista:** Logo circular + `FITWIN`, cambio de tema oscuro/claro y **avatar circular** que abre **Perfil y Ajustes** (con etiqueta discreta de versión `v3.8.3` al pie).
- **Switches `kg | lb` contextuales:** Ubicados únicamente donde hay pesos (**Entreno**, **Progreso → Fuerza**, sección **Entrenamiento** en **Calendario**, Perfil, Onboarding Paso 2 y Calculadora IMC). Ocultos en **Nutrición**, **Progreso → Cuerpo** y **Progreso → Energía**.
- **5 pestañas inferiores fijas (íconos SVG):**
  1. **Inicio:** Orden optimizado: (1) saludo dinámico y frase motivacional, (2) 4 KPIs, (3) **Hidratación** (`waterByDate` con meta editable y botones `+ 250 ml` / `−`), (4) **Progreso diario** (anillo SVG), (5) **Tu sesión de hoy** (en días de descanso muestra **`Registrar cardio suave`** y **`Entrenar igual`**), (6) **Actividad de esta semana** y (7) **Último récord personal (PR)**.
  2. **Entreno:** Selector segmentado **`Fuerza | Cardio`**. En **Fuerza**: auto-actualización de `state.draft.date` a hoy si no hay borrador pendiente, **aviso `Editando: ...` + `Volver a hoy`**, selector *bottom-sheet* de rutina + **`Guía de rutina`**, cronómetro superior sticky, **filtro rápido `Hoy | Todos`**, **15 grupos con mapeo exacto 1 a 1**, encabezado completo **`SERIES`**, **guía rápida de RIR (`?`)**, **modo unilateral (`Izq / Der`)** con botón `=` para copiar lados, botones **`Guardar registro`** / **`Finalizar entreno`**, y modal **`Ver técnica`**. En **Cardio**: 9 actividades con cálculo en vivo por **METs**.
  3. **Progreso:** Switch `kg | lb` visible solo en **`Fuerza`** y **3 sub-pestañas (`Fuerza | Cuerpo | Energía`)**: **`Fuerza`** (selector de ejercicio, **gráfica SVG interactiva con arrastre/toque, línea vertical punteada, halo lima y etiqueta flotante**, PRs e historial con notas y soporte unilateral), **`Cuerpo`** (**Recuperación muscular** + **Fotos de progreso** en IndexedDB con comparador) y **`Energía`** (**Energía semanal** con etiqueta **`Total semanal`**, línea de meta y tooltip vertical + **Resumen semanal**).
  4. **Nutrición:** Franja semanal interactiva (`Lun–Dom`), anillo SVG de calorías y 3 barras + 4 bloques de macros; **3 sub-pestañas** (`Hoy`, `Añadir`, `Favoritas`), **estrella interactiva en lima (`#C8F53B`)** para añadir/quitar favoritos desde `Hoy`, calculadora IMC con **escala proporcional `14–36`**, base offline **`data/foods.json` (294 alimentos con platos caseros y típicos ecuatorianos)**, búsqueda **Open Food Facts rápida** (`search.openfoodfacts.org` con respaldo API v2 y timeout de `8 s`), y **bottom-sheet `#modal-food-select`** con **porciones caseras inteligentes** y guía rápida **`¿Sin balanza?` (`?`)**.
  5. **Calendario:** Diseño minimalista (círculo `#C8F53B` en el día seleccionado), accesos rápidos `+ Entreno` / `+ Comida` y **sub-pestañas (`Entrenamiento | Nutrición`)** con soporte completo para series unilaterales y notas.
- **Perfil y Ajustes:** Edición de foto/avatar conservando `profile.customPhoto`, datos físicos e IMC, rutina predeterminada, **meta semanal de entrenos**, unidad base, descanso automático, apariencia, estadísticas, Exportar/Importar JSON, `Volver a ver bienvenida`, `Limpiar todos los datos` con doble confirmación (`BORRAR`, limpiando también IndexedDB) y etiqueta `v3.8.3`.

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
