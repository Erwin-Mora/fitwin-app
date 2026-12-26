# FITWIN v3 — PWA Atlética de Entrenamiento y Nutrición

Aplicación web progresiva (**PWA**) 100% HTML5, CSS3 y JavaScript puro (ES6+), sin Node.js, sin frameworks y sin librerías JS/CSS externas por CDN. Diseñada bajo el sistema visual **Lima Atlético** (`#0C0D0E` / `#16181A` / `#1F2226` / `#C8F53B`), con **cero emojis** (únicamente íconos vectoriales SVG inline finos), enfoque *mobile-first* a 390px y lista para publicarse en **GitHub Pages**.

---

## Estructura de archivos y recursos reales

| Ruta | Función |
| --- | --- |
| `index.html` | Shell semántico, encabezado minimalista, 5 pestañas, onboarding paso a paso y modales `<dialog>`. |
| `styles.css` | Sistema visual **Lima Atlético** (modo oscuro por defecto y modo claro vía `data-theme="light"`), áreas táctiles ≥44px y cero scroll horizontal. |
| `app.js` | Lógica v3 completa: íconos SVG, migración automática v1/v2→v3, unidades `kg \| lb`, 6 guías de rutina, 123 ejercicios vinculados con `free-exercise-db`, base local de alimentos (~51), gráficas SVG, calculadora IMC inteligente y calendario interactivo. |
| `manifest.json` | Configuración PWA (`standalone`, vertical, `#0C0D0E`, íconos PNG `icon-fw-192.png` y `icon-fw-512.png` con versión `maskable`). |
| `sw.js` | *Service Worker* offline-first (`fitwin-cache-v3.2` + caché de imágenes remotas `fitwin-ex-img-v1`). |
| `icon-fw-192.png` / `icon-fw-512.png` | Íconos PNG cuadrados generados desde `icon-fw.jpeg` sobre `#0C0D0E` (monograma FW al 70% de ancho, seguros para recorte circular `maskable`). |
| `icon-fw.jpeg` | Archivo fuente original del monograma FW (2048×2048). |
| `icon.png.jpeg` | Logotipo circular del brazo usado dentro de la interfaz (encabezado y avatares, JPEG 2048×2048). |
| `assets/logo.jpeg` | Logotipo completo usado en la pantalla de bienvenida (onboarding). |
| `assets/muscles/*.jpeg` | Ilustraciones anatómicas (`pecho.jpeg`, `espalda.jpeg`, `piernas.jpeg`, `brazos.jpeg`, `hombros.jpeg`, `core.jpeg`) cargadas con `loading="lazy"`. |
| `data/exercises.json` | Fuente local (`yuhonas/free-exercise-db`) utilizada para extraer el mapa exacto y compacto de rutas `<id>/0.jpg` y `<id>/1.jpg` incluido en `app.js` (no se descarga en el celular al abrir la app). |
| `AGENTS.md` | Reglas de arquitectura, paleta Lima Atlético y cero emojis. |
| `README.md` | Esta documentación. |

> **Recomendación de peso:** `icon.png.jpeg`, `assets/logo.jpeg` y las imágenes de `assets/muscles/*.jpeg` superan ~1 MB cada una. Si publicas en GitHub Pages para uso frecuente con datos móviles, te conviene comprimirlas o redimensionarlas (ej. `512×512` JPG/WebP de <150 KB).

---

## Funciones principales (v3)

- **Onboarding paso a paso (primer ingreso):** Logo `assets/logo.jpeg`, nombre y avatar (foto subida comprimida en `<canvas>` 200×200 o 5 avatares SVG + logo), datos físicos con altura inteligente (`cm` o `m`, punto o coma) e IMC en vivo, objetivo + metodología de rutina y resumen inicial. Botón `Omitir` disponible.
- **Encabezado global minimalista:** Logo circular + `FITWIN`, cambio de tema oscuro/claro y **avatar circular** que abre **Perfil y Ajustes** (sin switch `kg | lb` en el encabezado).
- **Switches `kg | lb` contextuales:** Ubicados únicamente donde hay pesos (**Entreno**, **Progreso**, sección **Entrenamiento** en **Calendario**, Perfil, Onboarding Paso 2 y Calculadora IMC). Nunca en la vista principal de **Nutrición**.
- **5 pestañas inferiores fijas (íconos SVG):**
  1. **Inicio:** Saludo personalizado, 4 KPIs (`Series hoy`, `Calorías`, `Racha`, `Entrenos sem.`), **anillo SVG de progreso diario**, gráfica de **7 barras semanales** y 3 acciones rápidas.
  2. **Entreno:** Selector de rutina + modal **`Guía de rutina`** (explicación, parámetros, calendario semanal `Lun–Dom`, ejercicios recomendados y aplicación directa de objetivos), cronómetro superior sticky (`-15s`, `+15s`, `Iniciar/Pausa`, `Reiniciar`, presets `60s–180s`, `Auto`, vibración/sonido), grupos con ilustraciones reales `assets/muscles/*.jpeg`, miniaturas animadas (`0.jpg` ↔ `1.jpg`), badge interactivo `series × reps · RIR`, columna `PREVIA` limpia (`"1ª vez"` si no hay historial), botón **`Guardar registro`** y modal **`Ver técnica`** con reproductor animado (pausa/reproducir, indicador `Posición 1 / 2`), guía editable de 3 pasos, búsqueda en **YouTube / TikTok** y guardado de enlace propio compatible con **YouTube, Shorts, TikTok e Instagram Reels**.
  3. **Progreso:** Switch `kg | lb` junto al título, toggle **Peso máximo / Volumen total**, gráfica SVG de área en `#C8F53B` con amplio margen sin solapes, KPI + variación `%`, tarjeta **Récords personales (PR)** (incluye 1RM estimado Epley) e historial con botones SVG compactos en esquina.
  4. **Nutrición:** Franja semanal interactiva (`Lun–Dom`), **anillo SVG grande de calorías** + 3 barras de macros, **calculadora IMC inteligente** (altura `cm` o `m` con coma/punto), base local de ~51 alimentos Latinoamérica/Ecuador, alimentos propios, registro manual colapsable y modal **Nueva favorita con autocompletador** conectado a la base local.
  5. **Calendario:** Diseño minimalista (círculo `#C8F53B` con número negro en el día seleccionado y puntos sutiles debajo), accesos rápidos `+ Entreno` / `+ Comida`, switch `kg | lb` junto a **Entrenamiento** y edición/borrado con botones SVG compactos.
- **Perfil y Ajustes:** Edición de foto/avatar, datos físicos e IMC, rutina predeterminada, unidad base, descanso automático, apariencia, estadísticas, Exportar/Importar JSON, `Volver a ver bienvenida` y `Limpiar todos los datos` con doble confirmación (`BORRAR`).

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
  "settings": { "unit": "kg", "autoRestTimer": false, "restPreset": 90, "activeRoutine": "ppl" },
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
      "catalogId": "cat_press_de_banca",
      "technique": null,
      "videoUrl": ""
    }
  ],
  "draft": { "date": "2026-12-25", "activeGroupId": "grp_pecho", "setsByExercise": {} },
  "sessions": [],
  "nutritionGoal": { "kcal": 2400, "protein": 160, "carbs": 260, "fat": 75 },
  "mealsByDate": {},
  "favoriteMeals": [],
  "customFoods": []
}
```

---

## Imágenes de `free-exercise-db` y caché offline

- `app.js` mapea **123 ejercicios** de nuestro catálogo en español a sus IDs reales verificados en `data/exercises.json` (`<id>/0.jpg` y `<id>/1.jpg` bajo `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/`).
- `sw.js` usa estrategia **cache-first / stale-while-revalidate** en el caché dedicado `fitwin-ex-img-v1`: cada animación que el usuario visualiza queda guardada para funcionar offline en el futuro. Si aún no hay conexión/caché, hace *fallback* limpio a la ilustración anatómica de `assets/muscles/*.jpeg`.

---

## Publicación en GitHub Pages

1. Sube `index.html`, `styles.css`, `app.js`, `manifest.json`, `sw.js`, `icon-fw-192.png`, `icon-fw-512.png`, `icon-fw.jpeg`, `icon.png.jpeg`, `assets/` y `README.md` a la raíz de tu repositorio. *(No es obligatorio subir `data/exercises.json` porque el mapa compacto ya está incluido en `app.js`).*
2. En GitHub: **Settings → Pages → Deploy from a branch → `main` / `/ (root)` → Save**.
3. Abre la URL HTTPS en Chrome para Android → menú **Instalar aplicación**.
4. En cada nueva versión que publiques, incrementa `CACHE_NAME` en `sw.js` (ej. `fitwin-cache-v4`).
