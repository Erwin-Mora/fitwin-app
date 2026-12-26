# FITWIN v3.5.0 — PWA Atlética de Entrenamiento y Nutrición

Aplicación web progresiva (**PWA**) 100% HTML5, CSS3 y JavaScript puro (ES6+), sin Node.js, sin frameworks y sin librerías JS/CSS externas por CDN. Diseñada bajo el sistema visual **Lima Atlético** (`#0C0D0E` / `#16181A` / `#1F2226` / `#C8F53B`), con **cero emojis** (únicamente íconos vectoriales SVG inline finos), enfoque *mobile-first* a 390px y lista para publicarse en **GitHub Pages**.

---

## Estructura de archivos y recursos reales

| Ruta | Función |
| --- | --- |
| `index.html` | Shell semántico, encabezado minimalista, 5 pestañas, onboarding paso a paso y modales `<dialog>`. |
| `styles.css` | Sistema visual **Lima Atlético** (modo oscuro por defecto y modo claro vía `data-theme="light"`), áreas táctiles ≥44px y cero scroll horizontal. |
| `app.js` | Lógica v3.5.0 completa: íconos SVG, splash in-app con rotación aleatoria de frases, migración automática segura v1/v2→v3.5.0, foto de perfil persistente (`customPhoto`), selectores personalizados tipo *bottom-sheet*, unidades `kg \| lb`, mapeo 1 a 1 de 15 músculos, filtrado estricto de ejercicios, 8 splits con guía ampliada, racha semanal por meta, sub-pestañas de Nutrición, historial agrupado por día único, base local de alimentos (~51), gráficas SVG, calculadora IMC inteligente y calendario interactivo. |
| `manifest.json` | Configuración PWA (`standalone`, vertical, `#0C0D0E`, íconos PNG `icon-fw-192.png` y `icon-fw-512.png` con versión `maskable`). |
| `sw.js` | *Service Worker* offline-first (`fitwin-cache-v3.5.0` + caché de imágenes remotas `fitwin-ex-img-v1`), precacheando las 15 ilustraciones de `assets/muscles/`. |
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

## Funciones principales (v3.5.0)

- **Splash in-app y frases motivacionales aleatorias:** Overlay de entrada ligero (`#0C0D0E`, logo `icon-fw-192.png`, barra lima y frase aleatoria de las 30 frases, cierre automático en ~1.8 s o al tocar). Evita repetir la última frase guardando el índice en `localStorage` (`fitwin_last_quote_idx`), la sincroniza con la tarjeta de Inicio y permite cambiarla tocándola suavemente.
- **Selectores personalizados "Lima Atlético" (*bottom-sheet*):** Todos los `<select>` nativos (Rutina, Ejercicio agrupado en Progreso con buscador y conteo de sesiones, Perfil, Editar grupo muscular con miniaturas, Editar ejercicio, Calculadora IMC y Alimento propio) fueron reemplazados por un panel deslizable reutilizable con estética `#16181A` / `#262A2E` / `#C8F53B`.
- **Onboarding paso a paso (primer ingreso):** Logo `assets/logo.jpeg`, nombre y avatar (foto subida comprimida en `<canvas>` 200×200 o 6 avatares SVG + logo), datos físicos con altura inteligente (`cm` o `m`, punto o coma) e IMC en vivo, objetivo + metodología de rutina y resumen inicial. Botón `Omitir` disponible.
- **Encabezado global minimalista:** Logo circular + `FITWIN`, cambio de tema oscuro/claro y **avatar circular** que abre **Perfil y Ajustes** (con etiqueta discreta de versión `v3.5.0` al pie).
- **Switches `kg | lb` contextuales:** Ubicados únicamente donde hay pesos (**Entreno**, **Progreso**, sección **Entrenamiento** en **Calendario**, Perfil, Onboarding Paso 2 y Calculadora IMC). Nunca en la vista principal de **Nutrición**.
- **5 pestañas inferiores fijas (íconos SVG):**
  1. **Inicio:** Tarjeta hero (`#16181A`) con fecha en píldora lima, **saludo dinámico por hora real** (se actualiza también con `visibilitychange`/`focus`) y **frase motivacional interactiva** (cambia al tocarla) con barra vertical lima a la izquierda; 4 KPIs (`Series hoy`, `Calorías consumidas` con progreso `X / Y kcal`, **`Racha (semanas)`** por meta semanal configurable con avance `X/Y esta sem.`, `Entrenos sem.`); **anillo SVG de progreso diario** basado en **3 estados reales del entreno** (`Sin iniciar`, `En progreso · X / Y series`, `Entreno completado`); gráfica de **7 barras semanales** y 3 acciones rápidas.
  2. **Entreno:** Indicador claro del día activo y **aviso `Editando: ...` + botón `Volver a hoy`** al elegir otra fecha; selector *bottom-sheet* de rutina con **confirmación y limpieza automática de plantilla** + modal **`Guía de rutina`** ampliado; cronómetro superior sticky; **15 grupos con mapeo exacto 1 a 1** en `assets/muscles/*.jpeg`; **filtrado estricto de ejercicios por músculo principal**; miniaturas animadas (`0.jpg` ↔ `1.jpg`); botones **`Guardar registro`** y **`Finalizar entreno`**, y modal **`Ver técnica`**.
  3. **Progreso:** Switch `kg | lb` junto al título, selector *bottom-sheet* de ejercicios agrupados por músculo con buscador y conteo de sesiones, toggle **Peso máximo / Volumen total**, gráfica SVG de área en `#C8F53B`, tarjeta **Récords personales (PR)** (incluye 1RM estimado Epley) e historial **agrupado en una sola tarjeta por día único**, con totales combinados, etiquetas únicas de grupos y detalle desplegable separado por bloque de grupo muscular con edición/borrado.
  4. **Nutrición:** Franja semanal interactiva (`Lun–Dom`), resumen superior con **anillo SVG grande de calorías**, 3 barras y **4 bloques visuales de macros**; debajo, **3 sub-pestañas limpias** (`Hoy`, `Añadir`, `Favoritas`) y **tarjetas compactas de 2 líneas** para cada comida y favorita (`kcal` en lima + `Prot X g · Carbos Y g · Grasas Z g`). Incluye **calculadora IMC inteligente**, base local de ~51 alimentos Latinoamérica/Ecuador, alimentos propios, registro manual colapsable y modal **Nueva favorita con autocompletador**.
  5. **Calendario:** Diseño minimalista (círculo `#C8F53B` con número negro en el día seleccionado y puntos sutiles debajo), accesos rápidos `+ Entreno` / `+ Comida`, switch `kg | lb` junto a **Entrenamiento**, resumen nutricional y edición/borrado con botones SVG compactos.
- **Perfil y Ajustes:** Edición de foto/avatar conservando la foto propia (`profile.customPhoto`) como **primera burbuja seleccionable** antes de los 6 íconos predeterminados + botón discreto **`Eliminar foto`**, datos físicos e IMC, rutina predeterminada (con confirmación de reemplazo de plantilla), **meta semanal de entrenos**, unidad base, descanso automático, apariencia, estadísticas, Exportar/Importar JSON, `Volver a ver bienvenida`, `Limpiar todos los datos` con doble confirmación (`BORRAR`) y etiqueta `v3.5.0`.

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
  "settings": { "unit": "kg", "autoRestTimer": false, "restPreset": 120, "activeRoutine": "ppl_ul", "weeklyGoal": null },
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
