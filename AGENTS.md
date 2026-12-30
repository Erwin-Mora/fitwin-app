# Reglas del proyecto FITWIN

- Idioma de interfaz, comentarios y README: español.
- Stack estricto: HTML5, CSS3 y JavaScript puro (ES6+ con **ES Modules nativos**). Sin Node.js, sin bundlers, sin frameworks y sin librerías JS/CSS externas por CDN (debe funcionar offline en Android y GitHub Pages).
- Diseño mobile-first (optimizado para Android en vertical, 390px), responsive en PC, áreas táctiles mínimas de 44px y cero scroll horizontal.
- Persistencia de datos: `localStorage` (`fitwin_data_v1`) con migración automática segura (sin borrar ni corromper datos previos), `IndexedDB` (`fitwin_photos_db`) para fotos de progreso, y función de Exportar/Importar JSON.
- Sistema visual "Lima Atlético" (modo oscuro por defecto):
  - Fondo principal: `#0C0D0E`
  - Tarjetas / superficies: `#16181A`
  - Superficie elevada / inputs: `#1F2226`
  - Bordes sutiles: `rgba(255, 255, 255, 0.07)`
  - Acento principal: Lima Eléctrico `#C8F53B` (siempre con texto negro `#0C0D0E` sobre rellenos lima)
  - Modo claro funcional mediante variables CSS (`data-theme="light"`).
- Regla estricta de **cero emojis**: no usar emojis del sistema en ninguna parte de la interfaz (navegación, títulos, botones, toasts, modales ni calendario). Usar únicamente íconos vectoriales SVG inline finos y monocromáticos (`stroke-width="1.75"`, `fill="none"`, `stroke="currentColor"`).
- Protecciones obligatorias de UX móvil (`v3.8.4`): `<dialog tabindex="-1">` sin `.focus()` automático en inputs al abrir modales, y bloqueo centralizado con `syncModalScrollLock()`.
- Al terminar cambios importantes, actualizar `README.md` y subir `CACHE_NAME` en `sw.js` (manteniendo `ASSETS_CACHE = 'fitwin-assets-v2'` intacto salvo que cambien imágenes musculares).
- Código limpio, bien comentado y sin modificar archivos de recursos que no se pidan (`assets/muscles/*`, `assets/muscles-f/*`, `data/foods.json`).

## Mapa de arquitectura modular (`v3.9.18`)

```text
index.html              Shell semántico, 5 pestañas, splash SVG animado y modales <dialog>
manifest.json           Configuración PWA (íconos PNG 192/512 maskable)
sw.js                   Service Worker offline-first (CORE_ASSETS incluye css/*, js/* y data/foods.json)
AGENTS.md / README.md   Reglas y documentación del proyecto

css/                    Hojas de estilo ordenadas (cargadas por <link>, sin @import)
├── tokens.css          Variables Lima Atlético (dark/light), radios, alturas y tipografía
├── base.css            Reset, blindaje de inputs, layout shell, header, nav inferior y splash SVG animado
├── components.css      Tarjetas, botones, switches kg|lb, segmentados, pickers, modales, toast y bottom-sheets
├── onboarding.css      Flujo de bienvenida, barra proporcional IMC (14–36) y Perfil/Ajustes
└── views.css           Estilos de Inicio, Entreno, Cardio, Progreso, Unilateral, Nutrición, Recetas y Calendario

js/                     ES Modules nativos (grafo acíclico estricto, sin dependencias circulares)
├── constants.js        Capa 0: versión, claves storage, frases, rutinas, catálogos, METs cardio y alimentos fallback
├── storage-db.js       Capa 1: IndexedDB (fitwin_photos_db) y compresión de fotos de progreso
├── utils.js            Capa 2: fechas ISO, formatos kg/lb, búsqueda, modales, syncModalScrollLock, toast y bottom-sheets
├── state.js            Capa 3: estado central (live bindings + setters), sanitizeState, migraciones, backup JSON y hooks
├── charts.js           Capa 4: gráficas SVG (anillo diario, 7 barras, fuerza/doble línea unilateral y energía semanal)
├── onboarding.js       Capa 5: onboarding paso a paso, cálculo IMC, Perfil/Ajustes y limpieza de datos
├── home.js             Capa 5: pestaña Inicio (saludo, KPIs, hidratación, sesión de hoy, racha semanal y último PR)
├── workout.js          Capa 5: pestaña Entreno (fuerza, unilateral, temporizador, cardio, editar cardio, grupos y técnica)
├── nutrition.js        Capa 5: pestaña Nutrición (base local, Open Food Facts, Porción|Gramos, favoritos, recetas e IMC)
├── progress.js         Capa 5: pestaña Progreso (fuerza, PRs, historial editable, recuperación muscular y fotos IndexedDB)
├── calendar.js         Capa 5: pestaña Calendario mensual y detalle por día (entrenamiento, cardio y nutrición)
└── main.js             Capa 6: arranque init(), splash, navegación, restauración sessionStorage, hooks y Service Worker

data/
└── foods.json          Base offline de 453 alimentos (platos caseros/EC de todas las regiones, comida callejera, comida rápida y supermercados con gramsPerUnit)

assets/
├── muscles/*.jpeg      15 ilustraciones anatómicas masculinas 1 a 1 cacheadas en ASSETS_CACHE (fitwin-assets-v2)
└── muscles-f/*.jpeg    15 ilustraciones anatómicas femeninas 1 a 1 (400×400 JPEG) cacheadas en ASSETS_CACHE (fitwin-assets-v2)
```

> Nota `v3.9.1`: El logo vectorial simétrico `FW` (SVG inline) está unificado en el splash, barra superior, Onboarding paso 1, avatar predeterminado `logo` e íconos PWA (`icon-fw-192.png` / `icon-fw-512.png`). Se eliminaron `icon.png.jpeg` y `assets/logo.jpeg`.
