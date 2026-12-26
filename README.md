# FITWIN v3.3.0 — PWA Atlética de Entrenamiento y Nutrición

Aplicación web progresiva (**PWA**) 100% HTML5, CSS3 y JavaScript puro (ES6+), sin Node.js, sin frameworks y sin librerías JS/CSS externas por CDN. Diseñada bajo el sistema visual **Lima Atlético** (`#0C0D0E` / `#16181A` / `#1F2226` / `#C8F53B`), con **cero emojis** (únicamente íconos vectoriales SVG inline finos), enfoque *mobile-first* a 390px y lista para publicarse en **GitHub Pages**.

---

## Estructura de archivos y recursos reales

| Ruta | Función |
| --- | --- |
| `index.html` | Shell semántico, encabezado minimalista, 5 pestañas, onboarding paso a paso y modales `<dialog>`. |
| `styles.css` | Sistema visual **Lima Atlético** (modo oscuro por defecto y modo claro vía `data-theme="light"`), áreas táctiles ≥44px y cero scroll horizontal. |
| `app.js` | Lógica v3.3.0 completa: íconos SVG, migración automática segura v1/v2→v3.3.0, unidades `kg \| lb`, mapeo 1 a 1 de 15 músculos, filtrado estricto de ejercicios, 8 splits con guía ampliada, estado real del entreno en Inicio, base local de alimentos (~51), tarjetas de macros, gráficas SVG, calculadora IMC inteligente y calendario interactivo. |
| `manifest.json` | Configuración PWA (`standalone`, vertical, `#0C0D0E`, íconos PNG `icon-fw-192.png` y `icon-fw-512.png` con versión `maskable`). |
| `sw.js` | *Service Worker* offline-first (`fitwin-cache-v3.3.0` + caché de imágenes remotas `fitwin-ex-img-v1`), precacheando las 15 ilustraciones de `assets/muscles/`. |
| `icon-fw-192.png` / `icon-fw-512.png` | Íconos PNG cuadrados generados desde `icon-fw.jpeg` sobre `#0C0D0E` (monograma FW al 70% de ancho, seguros para recorte circular `maskable`). |
| `icon-fw.jpeg` | Archivo fuente original del monograma FW (2048×2048). |
| `icon.png.jpeg` | Logotipo circular del brazo usado dentro de la interfaz (encabezado y avatares, JPEG 2048×2048). |
| `assets/logo.jpeg` | Logotipo completo usado en la pantalla de bienvenida (onboarding). |
| `assets/muscles/*.jpeg` | 15 ilustraciones anatómicas exactas 1 a 1 (`pecho`, `espalda`, `hombros`, `hombro-posterior`, `trapecio`, `lumbar`, `biceps`, `triceps`, `antebrazos`, `abdomen`, `cuadriceps`, `isquiotibiales`, `gluteos`, `pantorrillas`, `fullbody`) cargadas con `loading="lazy"`. |
| `data/exercises.json` | Fuente local (`yuhonas/free-exercise-db`) utilizada para extraer el mapa exacto y compacto de rutas `<id>/0.jpg` y `<id>/1.jpg` incluido en `app.js` (no se descarga en el celular al abrir la app). |
| `AGENTS.md` | Reglas de arquitectura, paleta Lima Atlético y cero emojis. |
| `README.md` | Esta documentación. |

> **Recomendación de peso:** `icon.png.jpeg`, `assets/logo.jpeg` y las imágenes de `assets/muscles/*.jpeg` superan ~1 MB cada una. Si publicas en GitHub Pages para uso frecuente con datos móviles, te conviene comprimirlas o redimensionarlas (ej. `512×512` JPG/WebP de <150 KB).

---

## Funciones principales (v3.3.0)

- **Onboarding paso a paso (primer ingreso):** Logo `assets/logo.jpeg`, nombre y avatar (foto subida comprimida en `<canvas>` 200×200 o 5 avatares SVG + logo), datos físicos con altura inteligente (`cm` o `m`, punto o coma) e IMC en vivo, objetivo + metodología de rutina y resumen inicial. Botón `Omitir` disponible.
- **Encabezado global minimalista:** Logo circular + `FITWIN`, cambio de tema oscuro/claro y **avatar circular** que abre **Perfil y Ajustes** (con etiqueta discreta de versión `v3.3.0` al pie).
- **Switches `kg | lb` contextuales:** Ubicados únicamente donde hay pesos (**Entreno**, **Progreso**, sección **Entrenamiento** en **Calendario**, Perfil, Onboarding Paso 2 y Calculadora IMC). Nunca en la vista principal de **Nutrición**.
- **5 pestañas inferiores fijas (íconos SVG):**
  1. **Inicio:** Saludo personalizado, 4 KPIs (`Series hoy`, `Calorías consumidas` con progreso `X / Y kcal`, `Racha (días)`, `Entrenos sem.`), **anillo SVG de progreso diario** basado en **3 estados reales del entreno** (`Sin iniciar`, `En progreso · X / Y series`, `Entreno completado` al alcanzar ≥80% de lo planificado o pulsar `Finalizar entreno`), gráfica de **7 barras semanales** y 3 acciones rápidas.
  2. **Entreno:** Selector de rutina con **confirmación y limpieza automática de plantilla** (conserva historial, récords y nutrición) + modal **`Guía de rutina`** ampliado (Full Body 3d, Upper/Lower 4d, PPL 3d, PPL 6d, PPL + Upper/Lower 5d, Bro Split 5d, Heavy Duty, Fuerza/Powerlifting y Personalizado, con 5–6 ejercicios por sesión, frecuencia, 2–3 series efectivas, RIR 0–2 y descansos), cronómetro superior sticky (`-15s`, `+15s`, `Iniciar/Pausa`, `Reiniciar`, presets `60s–180s`, `Auto`, vibración/sonido), **15 grupos con mapeo exacto 1 a 1** en `assets/muscles/*.jpeg`, **filtrado estricto de ejercicios por músculo principal** (`Hombros` incluye deltoide posterior sin mezclar otros músculos), miniaturas animadas (`0.jpg` ↔ `1.jpg`), badge interactivo `series × reps · RIR`, columna `PREVIA` limpia (`"1ª vez"` si no hay historial), botones **`Guardar registro`** y **`Finalizar entreno`**, y modal **`Ver técnica`** con reproductor animado (pausa/reproducir, indicador `Posición 1 / 2`), guía editable de 3 pasos, búsqueda en **YouTube / TikTok** y guardado de enlace propio compatible con **YouTube, Shorts, TikTok e Instagram Reels**.
  3. **Progreso:** Switch `kg | lb` junto al título, toggle **Peso máximo / Volumen total**, gráfica SVG de área en `#C8F53B` con amplio margen sin solapes, KPI + variación `%`, tarjeta **Récords personales (PR)** (incluye 1RM estimado Epley) e historial con botones SVG compactos en esquina.
  4. **Nutrición:** Franja semanal interactiva (`Lun–Dom`), **anillo SVG grande de calorías** + 3 barras de macros, **calculadora IMC inteligente** (altura `cm` o `m` con coma/punto), base local de ~51 alimentos Latinoamérica/Ecuador con etiquetas legibles (`Prot. · Carbos · Grasas`), tarjetas claras de **Calorías / Proteína / Carbos / Grasas** en el alimento seleccionado, comidas del día y favoritas, alimentos propios, registro manual colapsable y modal **Nueva favorita con autocompletador**.
  5. **Calendario:** Diseño minimalista (círculo `#C8F53B` con número negro en el día seleccionado y puntos sutiles debajo), accesos rápidos `+ Entreno` / `+ Comida`, switch `kg | lb` junto a **Entrenamiento**, resumen nutricional con tarjetas completas de macros y edición/borrado con botones SVG compactos.
- **Perfil y Ajustes:** Edición de foto/avatar, datos físicos e IMC, rutina predeterminada (con confirmación de reemplazo de plantilla), unidad base, descanso automático, apariencia, estadísticas, Exportar/Importar JSON, `Volver a ver bienvenida`, `Limpiar todos los datos` con doble confirmación (`BORRAR`) y etiqueta `v3.3.0`.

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
  "settings": { "unit": "kg", "autoRestTimer": false, "restPreset": 120, "activeRoutine": "ppl_ul" },
  "profile": {
    "name": "Enrique",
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
  "completedWorkoutDates": {},
  "nutritionGoal": { "kcal": 2400, "protein": 160, "carbs": 260, "fat": 75 },
  "mealsByDate": {},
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

1. Sube `index.html`, `styles.css`, `app.js`, `manifest.json`, `sw.js`, `icon-fw-192.png`, `icon-fw-512.png`, `icon-fw.jpeg`, `icon.png.jpeg`, `assets/` y `README.md` a la raíz de tu repositorio. *(No es obligatorio subir `data/exercises.json` porque el mapa compacto ya está incluido en `app.js`).*
2. En GitHub: **Settings → Pages → Deploy from a branch → `main` / `/ (root)` → Save**.
3. Abre la URL HTTPS en Chrome para Android → menú **Instalar aplicación**.
4. En cada nueva versión que publiques, incrementa `CACHE_NAME` en `sw.js` (ej. `fitwin-cache-v4`).
