# FITWIN v4.0.0 — PWA Atlética de Entrenamiento y Nutrición

Aplicación web progresiva (**PWA**) 100% HTML5, CSS3 y JavaScript puro (ES6+), sin Node.js, sin frameworks y sin librerías JS/CSS externas por CDN. Rediseñada en **v4.0.0** bajo el sistema visual **Lima Atlético** (`#080A0D` / `#12161C` / `#181E27` / `#C8FF00` en modo oscuro y `#F2F4F8` / `#FFFFFF` en modo claro), con **cero emojis** (únicamente íconos vectoriales SVG inline finos), **barra de navegación inferior flotante tipo píldora**, enfoque *mobile-first* a 390px y lista para publicarse en **GitHub Pages**.

---

## Estructura de archivos y recursos reales

| Ruta | Función |
| --- | --- |
| `index.html` | Shell semántico, encabezado minimalista, 5 pestañas, splash SVG animado `FW`, onboarding paso a paso y modales `<dialog>`. |
| `css/*.css` | 5 hojas de estilo modulares (**Lima Atlético**, dark/light, sin `@import`): `tokens.css`, `base.css`, `components.css`, `onboarding.css` y `views.css`. |
| `js/*.js` | **13 ES Modules nativos** (sin bundler, grafo acíclico estricto): `constants.js`, `body-paths.js`, `storage-db.js`, `utils.js`, `state.js`, `charts.js`, `onboarding.js`, `home.js`, `workout.js`, `nutrition.js`, `progress.js`, `calendar.js` y `main.js`. Mantiene intactas todas las funciones de `v3.8.7` (splash SVG animado `FW`, gráfica doble línea unilateral, recetas, `Porción \| Gramos`, edición de cardio, Progreso diario inteligente, recuperación muscular clara y protección de foco/escritura `v3.8.4`). |
| `data/foods.json` | Base local offline de **371 alimentos** en español (incluye **78 platos caseros y típicos de todas las regiones del Ecuador** — Sierra, Costa, Amazonía y Galápagos —, **35 ítems de cadenas/comida rápida** y **básicos de supermercados de Ecuador** con `gramsPerUnit` y `aliases`). |
| `manifest.json` | Configuración PWA (`standalone`, vertical, `#0C0D0E`, íconos PNG `icon-fw-192.png?v=399`, `icon-fw-512.png?v=399` y `icon-fw-maskable-512.png?v=399`). |
| `sw.js` | *Service Worker* offline-first con 3 cachés separados: `fitwin-cache-v4.0.19` (incluye todos los `css/*.css`, `js/*.js`, `data/foods.json`, íconos `?v=399` y core), `fitwin-assets-v2` (30 ilustraciones de `assets/muscles/` y `assets/muscles-f/` para no redescargarlas en futuras actualizaciones) y `fitwin-ex-img-v1` (animaciones remotas de `free-exercise-db`). |
| `icon-fw-192.png` / `icon-fw-512.png` / `icon-fw-maskable-512.png` | Íconos PNG cuadrados sobre `#0C0D0E` regenerados desde el logo vectorial recto `FW` (`viewBox="0 0 360 144"`) con versión `maskable` dedicada y query versionada `?v=399` en `manifest.json`, `index.html`, `sw.js` y notificaciones del temporizador. |
| `assets/muscles/*.jpeg` | 15 ilustraciones anatómicas exactas 1 a 1 (`pecho`, `espalda`, `hombros`, `hombro-posterior`, `trapecio`, `lumbar`, `biceps`, `triceps`, `antebrazos`, `abdomen`, `cuadriceps`, `isquiotibiales`, `gluteos`, `pantorrillas`, `fullbody`), optimizadas a `512×512` JPEG (306.8 KB total) y cargadas con `loading="lazy"`. |
| `assets/muscles-f/*.jpeg` | 15 ilustraciones anatómicas femeninas exactas 1 a 1 optimizadas a `400×400` JPEG (**169.5 KB** total, reducidas desde 22.86 MB) y cargadas dinámicamente cuando el perfil está en `Mujer` con respaldo automático a `assets/muscles/`. |
| `AGENTS.md` | Reglas de arquitectura, paleta Lima Atlético y cero emojis. |
| `README.md` | Esta documentación. |

> **Optimización v3.5.1:** Se comprimieron las 15 imágenes de `assets/muscles/` (de 22.12 MB a **306.8 KB**) e `icon.png.jpeg` (de 1.16 MB a **9.2 KB**), y se eliminaron los archivos sin uso `icon-fw.jpeg` y `data/exercises.json` (el mapa compacto de rutas ya está integrado en `app.js`). El proyecto completo pesa **1.92 MB** sin `.git`.

---

## Funciones principales (v4.0.0)

- **Animación líquida en Hidratación Bento y acordeón colapsable en Entreno (`v4.0.0`):** En **Inicio (`Todo`)**, la tarjeta Bento de **Hidratación** integra un contenedor líquido animado (doble ola SVG continua con transición a degradado agua-lima al alcanzar el 100 %, 4 micro-burbujas ascendentes, transición fluida `cubic-bezier` al sumar agua y soporte `prefers-reduced-motion`). En **Entreno**, cada ejercicio es colapsable tipo acordeón con animación suave (`grid-template-rows`), chevron rotatorio, vista compacta de 1 fila (miniatura, nombre, badge `X/Y` con check SVG lima al completarse y volumen acumulado), memoria de estado en sesión sin auto-cierre accidental y botón discreto **`Plegar listos` / `Expandir todos`** sobre la lista.
- **Inicio rediseñado como Bento Cockpit, Reordenar con switches, cronómetros flotantes unificados arriba y Proteína Coral (`v4.0.0`):** Vista **`Inicio` (`Todo`)** transformada al diseño **Bento Cockpit** sin la tira redundante superior de 4 KPIs: tarjeta Hero horizontal de ancho completo **`Tu sesión de hoy`** (título, rutina y ejercicios a la izquierda + único CTA lima `#C8FF00` `Empezar` a la derecha) y cuadrícula modular de **2 columnas** (`repeat(2, minmax(0, 1fr))`) con altura equilibrada por fila para **Nutrición** (mini-anillo de calorías, 3 micro-barras con Proteína en coral `#F43F5E` y botón `+ Comida`), **Hidratación** (cifra `L / Meta`, indicador visual de onda celeste y 2 botones directos `+250 ml` / `+500 ml`), **Cuerpo** (silueta vectorial + `X/13 listos`, estado o fatiga y navegación a `Progreso → Cuerpo`) y **Racha y Progreso** (racha en días, `X/Y semana` y series del día), expandiendo automáticamente a `grid-column: 1 / -1` cualquier tarjeta impar activa desde **Reordenar**. Al tocar un chip individual (`Entreno`, `Nutrición`, `Hidratación`, `Cuerpo`, `Progreso`), cada sección se despliega a ancho completo con su vista detallada. Los cronómetros flotantes de **Descanso** (persistido en `localStorage` con `endTime`) y **Cardio** viven unificados arriba bajo el header.
- **Fase 4 — Pulido de Progreso y Calendario (`v4.0.0`):** En **Progreso → Cuerpo**, eliminada la repetición del porcentaje en la tarjeta fija de inspección (`Pecho · Óptimo` + `100%`) y alineado `Listo para entrenar` al verde lima de la paleta (`var(--accent-fg)`). En **Progreso → Fuerza**, eliminado el espacio muerto inferior del estado vacío de la gráfica (`.chart-wrap:has(.empty-state)`) para subir *Récords personales* y *Sesiones recientes*. En **Progreso → Energía**, eliminado el título duplicado `Resumen semanal` y reforzada la pista visual de scroll horizontal en las píldoras de semana. En **Calendario**, diferenciados los 3 puntos de leyenda (`Entreno` `#FB923C`, `Nutrición` `#38BDF8`, `Meta cumplida` `#C8FF00`), equilibrados `+ Entreno` y `+ Comida` en grilla 2×1 de ancho completo y mostrado el switch `kg | lb` en tono neutro únicamente cuando existe entrenamiento de fuerza registrado ese día.
- **Fase 3 — Inicio compacto y Nutrición nativa (`v4.0.0`):** En **Inicio**, reducción de padding vertical en tarjetas y estados vacíos (~15–20 %) para acortar el scroll total, reemplazo de las 3 pastillas con borde de **Progreso diario** por una lista limpia sin bordes con indicador puntual junto al anillo, mayor aire lateral y tipografía calibrada en los 4 botones rápidos de **Hidratación** (evitando que `+ Otro / Personalizado` toque los bordes) y ocultación automática de `Deshacer último` cuando no hay tomas registradas. En **Nutrición**, botón `+ Registrar alimento` destacado como CTA principal verde lima `#C8FF00` y tira semanal de 7 días limpia directamente sobre la superficie sin rectángulos ni bordes individuales, resaltando únicamente el día seleccionado.
- **Fase 2 — Entreno descongestionado, notas bajo demanda y Perfil agrupado (`v4.0.0`):** Eliminada la barra flotante inferior de `Entreno → Fuerza` sobre `.bottom-nav` (sin rendijas ni doble barra), integrando el único CTA verde lima `Finalizar` dentro de la barra sticky superior junto al temporizador de descanso y moviendo `Guardar avance` al pie natural del scroll; espaciado superior y carrusel muscular compactados; campo `Nota opcional...` oculto por defecto en cada serie con despliegue bajo demanda mediante botón SVG discreto por ejercicio (y visibilidad automática si ya hay una nota escrita); y panel lateral flotante **Perfil y ajustes** rediseñado como lista agrupada nativa dentro de un solo contenedor con divisores finos de `1px` y pie minimalista `FITWIN v4.0 · Almacenamiento local` sin botón `Cerrar` redundante.
- **ADN Visual — Fase 1 del Sistema de Diseño (`v4.0.0`):** Jerarquía limpia de 3 niveles de superficie (`#080A0D` lienzo base, `#12161C` tarjetas principales con borde `rgba(255,255,255,0.06)`, y `#181E27` en sub-elementos internos sin bordes pesados o con divisores finos de `1px rgba(255,255,255,0.05)`), regla estricta de **1 CTA lima (`#C8FF00`) por pantalla**, controles segmentados y filtros secundarios nativos neutros (contenedor oscuro + pestaña activa `#212936` con texto blanco `#FFFFFF` sin borde blanco de foco), tipografía editorial (`font-weight: 700; letter-spacing: -0.02em` en encabezados principales, cifras de KPIs en `26px–32px` con `tabular-nums` y `--text-muted` elevado a `#8893A5`), degradado inferior fijo (*Bottom Scrim*) detrás de `.bottom-nav` y botón de perfil del header con iniciales (`E` / `EM`) o ícono minimalista de usuario cuando no hay foto personalizada.
- **Rediseño visual premium "Lima Atlético" (`v4.0.0`):** Paleta deportiva de alto contraste en modo oscuro (`#080A0D`, tarjetas `#12161C` con borde sutil `rgba(255,255,255,0.06)` y sombras profundas) y modo claro (`#F2F4F8`, tarjetas `#FFFFFF` con sombras suaves), junto con transiciones de vista (`fade + translateY(8px)`) y micro-interacciones táctiles (`scale(0.96)`).
- **Barra de navegación inferior flotante tipo píldora (`v4.0.0`):** Píldora flotante redondeada (`border-radius: 999px`, separada del borde inferior con margen lateral), cristal translúcido con `backdrop-filter: blur(18px)` y borde `rgba(255,255,255,0.10)`, mostrando **ícono + texto corto** en las 5 pestañas (`Inicio`, `Entreno`, `Progreso`, `Nutrición`, `Calendario`) con cápsula activa en verde lima (`#C8FF00`).
- **Inicio e Hidratación con profundidad 3D, giroscopio y reordenación táctil (`v4.0.0`):** Tira compacta de 4 KPIs con íconos SVG únicos (`Series`, `kcal`, `Racha`, `Semana X/Y`) visible solo en `Todo`, frase motivacional visible en todos los filtros, reordenación táctil completa de secciones en `Todo` y reordenación horizontal por pulsación larga de los chips de filtro (`Entreno`, `Hidratación`, `Progreso`) persistidas en `localStorage`, tarjeta destacada `TU SESIÓN DE HOY`, anillo de `Progreso diario` y vista de **Hidratación diaria** con halo azul profundo, aro exterior *glassmorphism*, doble ola SVG continua, efecto de marea por giroscopio (`DeviceOrientationEvent`, ±18° con interpolación suave), burbujas ascendentes y actualización sin parpadeos al sumar o deshacer agua.
- **Progreso con mapa corporal SVG anatómico profesional y selección por arrastre (`v4.0.0`):** En `Progreso → Cuerpo`, mapa anatómico **Frente | Espalda** (`viewBox="0 0 360 366"`, compactado para `390×844`) construido desde los paths vectoriales de `assets/bodyFront.ts` y `assets/bodyBack.ts` extraídos en el módulo ES puro `js/body-paths.js`, con los 13 grupos musculares mapeados a degradados radiales por estado (`#C8FF00`, `#FB923C`, `#FB7185`), partes no entrenables en tono base discreto, hitboxes táctiles ampliadas, selección en tiempo real al rodar el dedo con micro-pulso háptico (`navigator.vibrate(10)`) restringida a la figura central (`touch-action: none` solo en el cuerpo y `pan-y` libre en costados y etiquetas), etiquetas laterales sin borde/outline blanco al enfocar y tarjeta fija de inspección animada debajo del mapa. En `Progreso → Fuerza`, trazado progresivo animado con brillo `#C8FF00` (preservando `Izq` en `#C8FF00` y `Der` en `#38BDF8` en modo unilateral).
- **Nutrición y Calendario con paleta de macros unificada (`v4.0.0`):** Tarjeta principal con animación fluida de llenado en el anillo grande de `kcal restantes` y los 3 anillos de macros con íconos SVG propios (**Proteína** en `#F43F5E` con pierna de pollo, **Carbos** en `#FB923C` con espiga y **Grasas** en `#A855F7` con gota), reflejados en las tarjetas resumen de Calendario mientras los alimentos individuales mantienen sus macros en texto secundario neutro.
- **Pulidos de UX (`v4.0.0`):** Concordancia singular (`"1 serie marcada"`) en subtítulo superior y barra inferior de `Entreno → Fuerza`, y contenedor apilado `#floating-stack` para píldoras activas (`Descanso` + `Cardio`) y `toasts` sin solapamientos ni bloqueo de cabecera.

- **Fix borrado y añadido en `Guía de rutina` (`v3.9.12`):** Eliminado un bloque huérfano que lanzaba `ReferenceError` al pulsar la papelera o al agregar un ejercicio en la pestaña activa de `#modal-routine-guide`; ahora ambos cambios actúan sobre el borrador seguro manteniendo la pestaña seleccionada, descartando al cerrar sin confirmar y persistiendo solo con `Aplicar esta rutina`.
- **`Tu sesión de hoy` adaptativa — Plan vs. Realidad (`v3.9.12`):** Cuando se registran series reales de grupos distintos al plan (o en un día libre), la tarjeta en **Inicio** muestra `[Día] · Sesión personalizada`, la línea discreta `Plan original: ...`, chips únicamente de los grupos realmente entrenados hoy y el resumen real de series/kg tanto en progreso como completada.
- **Unificación `Porción | Gramos (g)` en `Favoritas` y `Editar comida` (`v3.9.12`):** Pesos de referencia por defecto (*Pollo con arroz*: 400 g, *Avena con proteína*: 350 g, *Yogurt griego con fruta*: 250 g, con backfill automático en `sanitizeState()`), suma automática en gramos en **Mis recetas**, campo opcional **`Peso por porción (g)`** al crear/editar favoritas y selector **`Unidad de medida (Porción | Gramos (g))`** con conversión sin saltos de macros en `#modal-fav-add` y `#modal-meal` (tanto desde **Nutrición** como desde **Calendario**).
- **Onboarding alineado arriba-abajo y barra de progreso visible (`v3.9.12`):** Corregido el colapso vertical de `.ob-progress-track` y eliminado el centrado vertical excesivo en los 5 pasos, dejando contenido fluido desde la parte superior bajo `PASO X DE 5` y botones anclados abajo.

- **Conversión real `kg` ↔ `lb` en Onboarding (`v3.9.11`):** Alternar unidad en `Tus datos físicos` convierte el valor numérico (`71 kg` ↔ `156.5 lb`) preservando el peso canónico en `kg` para que el IMC y las metas finales (`Calorías diarias`, `Proteína`, `Carbos`, `Grasas`) se mantengan idénticos.
- **Composición equilibrada y contador en Onboarding (`v3.9.11`):** Contenido centrado verticalmente en los 5 pasos sin espacio vacío inferior excesivo, con indicador discreto `Paso X de 5` alineado junto a `Omitir`.
- **Pestañas por sesión en `Guía de rutina` (`v3.9.11`):** Barra horizontal de pestañas (`Empuje`, `Tirón`, `Pierna A`, `Torso`, `Pierna B`, etc.) en `#modal-routine-guide` que muestra únicamente la sesión seleccionada manteniendo intacto el calendario semanal superior (en `Personalizado` no se muestra barra).
- **Modales de Nutrición unificados (`v3.9.11`):** Encabezado **`Momento del día`** consistente en `Favoritas` y `Añadir alimento`, separación clara con **`Unidad de medida`** en `Añadir alimento`, y sección única **`Porciones`** con referencia (`1 porción = ... kcal` / `1 receta = ... kcal`), 4 atajos (`0.5`, `1`, `1.5`, `2`) y control unificado `− [input] +`.
- **`Calendario → Nutrición` agrupado por momento del día (`v3.9.11`):** Una sola tarjeta por momento (`Desayuno`, `Almuerzo`, `Merienda / Cena`, `Snacks`, `Otros`) con subtotal de calorías y conteo de comidas, filas limpias sin chip repetido y botones individuales de editar/eliminar.

- **Onboarding en 5 pasos y barra superior segura (`v3.9.10`):** Separados **Paso 3 (`Tu objetivo y nivel`)** y **Paso 4 (`Elige tu rutina`)** con tarjetas de ancho completo (1 por fila), insignia `Top 1/2/3` en una sola línea, enlace `Ver todas las rutinas` y margen superior seguro `env(safe-area-inset-top)` para que la barra de progreso y `Omitir` nunca se recorten.
- **Resumen final del Onboarding estructurado (`v3.9.10`):** Debajo del avatar y macros 2×2, nuevo bloque `.ob-summary-routine` con nombre de rutina, frecuencia (`X días / sem`) y 3 micro-datos (`Series / Reps`, `Intensidad`, `Descanso`).
- **Calendario agrupado por grupo muscular (`v3.9.10`):** En **Calendario → Entrenamiento**, los registros del mismo grupo (`groupId`, respetando el nombre vigente tras renombres) se agrupan en **una sola tarjeta** con volumen total y series sumadas, manteniendo botones individuales de editar y borrar por ejercicio.
- **Etiquetas legibles, chips sin truncar y cantidad libre en `Favoritas` (`v3.9.10`):** Reemplazadas letras `P/C/G` por `Prot`, `Carbos`, `Grasas` en `#modal-food-select`, `#modal-fav-add`, `#modal-meal` y recetas; chips de **Momento del día** en grilla 2×2 sin truncamiento (`Merienda / Cena` completo); y selector personalizado (`−` / input decimal / `+`) sincronizado con `0.5× / 1× / 1.5× / 2×`.
- **`Editar comida` con recálculo en vivo (`v3.9.10`):** Persistencia opcional de `amount`, `unit` y `baseMacros` (con inferencia automática para registros antiguos tipo `(100 g)`), stepper de **Cantidad** que recalcula macros y actualiza el sufijo del nombre al instante, y bloque desplegable **`Ajustar macros manualmente`** cerrado por defecto.

- **Íconos PWA unificados (`v3.9.9`):** Regenerados `icon-fw-192.png`, `icon-fw-512.png` e `icon-fw-maskable-512.png` desde el SVG recto `FW`, con referencias `?v=399` en `manifest.json`, `index.html`, `sw.js` y notificaciones.
- **13 grupos musculares base y auditoría de rutinas (`v3.9.9`):** Se unificó `Hombro posterior` dentro de `Hombros` (conservando `hombro-posterior.jpeg` disponible para grupos creados con `+ Grupo`), con migración automática segura en `sanitizeState()` y auditoría de las 8 metodologías (días de `Tirón` estrictamente **Espalda + Bíceps**). En `Personalizado`, la guía oculta el reemplazo de plantilla y el botón aplicar si ya está activo.
- **Top 3 rutinas por nivel de experiencia (`v3.9.9`):** Nuevo selector `Novato | Intermedio | Avanzado` (`profile.experienceLevel`) integrado en **Entreno (`#modal-routine-picker`)**, **Onboarding paso 3** (con botón `Ver todas las rutinas`) y **Perfil y Ajustes (`#pref-experience`)**.
- **Persistencia real de rutinas editadas (`v3.9.9`):** Al cambiar a `Personalizado` se preservan ejercicios y `state.customRoutines`; al regresar a una rutina editada se carga intacta con etiqueta `Editada` hasta pulsar `Restaurar original`.
- **Sincronización de nombres de grupo en historial (`v3.9.9`):** Renombrar un grupo actualiza `groupName` en el historial y agrupa por `groupId` canónico en **Progreso** y **Calendario**.
- **Validación inteligente de `Finalizar entreno` e Inicio reactivo (`v3.9.9`):** `Guardar avance` nunca marca la sesión como completada; `Finalizar entreno` abre `#modal-finish-confirm` si hay menos del 70% de series planificadas o grupos distintos al plan. **Tu sesión de hoy** refleja `Completada hoy` (`Ver / editar sesión`), `Continuar sesión`, `Empezar sesión` o día de descanso.
- **Recuperación muscular alineada (`v3.9.9`):** Encabezado de 2 columnas en **Progreso → Cuerpo** con píldora `X/13 listos` (`white-space: nowrap`).
- **Nutrición más ágil (`v3.9.9`):** En **Favoritas**, buscador en tiempo real sobre recetas y favoritas + modal rápido `#modal-fav-add` (`0.5× / 1× / 1.5× / 2×` y 4 chips de momento del día, eliminando la barra fija superior `"Añadir a:"`). En `#modal-food-select`, estrella de favoritos en el encabezado y línea compacta `.food-macro-strip` en lugar de 4 tarjetas.

- **Sincronización real de Progreso diario y Actividad semanal (`v3.9.6`):** Inicio, Entreno, Progreso y Calendario leen únicamente sesiones/series realmente guardadas. Al borrar sesiones o días vacíos se limpia `completedWorkoutDates` y se actualizan todas las vistas al instante; el avance del entreno es proporcional y no se completa con 0 series.
- **Validación `0 series` y `Guardar avance` vs. `Finalizar entreno` (`v3.9.6`):** Bloquea guardar/finalizar sin series válidas con reps > 0; diferencia guardar avance (`En progreso`) y finalizar (`Completado`); añade etiqueta `TU RUTINA` y subtítulos claros sin la palabra "borrador".
- **Guía de rutina editable (`v3.9.6`):** Permite tocar días (`LUN`–`DOM`) para reasignarlos o ponerlos `Libre`, añadir/quitar ejercicios en cada sesión (`state.customRoutines`), etiqueta `Editada` y botón `Restaurar original`, sincronizado con **Inicio ("Tu sesión de hoy")** y **Entreno**.
- **Chip `PREVIA` táctil, modal simple `1RM`, filtro por mes (`6 en 6`) y temporizador mejorado (`v3.9.6`):** `PREVIA` muestra chip con ícono `↺`; `?` en `1RM estimado` abre `#modal-1rm-help` con ejemplo práctico; **Sesiones recientes** filtra por mes (`Recientes`, meses, `Todos`) paginando de 6 en 6; confirmación visual `Guardado` en Perfil; reloj real con `Date.now()`, mini-barra flotante interna fuera de Entreno, notificación opcional, **12 tonos sintetizados (Web Audio API)** y **audio propio** en IndexedDB (`custom_audio`, DB v2 sin afectar fotos).

- **Ilustraciones musculares dinámicas por género (`v3.9.5`):** Al elegir `Mujer` en **Onboarding** o **Perfil y Ajustes**, `getMuscleImage()` sirve automáticamente las 15 ilustraciones de `assets/muscles-f/*.jpeg` (con fallback seguro a `assets/muscles/*.jpeg`) y actualiza en vivo **Entreno**, **Progreso → Cuerpo**, **Inicio** y los selectores sin recargar la página. Cacheadas offline en `fitwin-assets-v2`.

- **Selector de fecha propio FITWIN (`v3.9.4`):** Modal reutilizable `#modal-date-picker` (Lima Atlético, navegación `< Mes Año >`, cuadrícula lunes–domingo y accesos rápidos `Ayer`/`Hoy`) usado tanto en **Entreno** como en **Nutrición** en reemplazo del `<input type="date">` nativo.
- **Encabezados de fecha unificados (`v3.9.4`):** Eliminada la pastilla redundante `dd/mm/aaaa` en **Entreno**; ahora tanto **Entreno** como **Nutrición** muestran la fecha legible en lima (`Lunes 28 dic · Hoy`) y el mismo botón cuadrado de calendario.
- **Hidratación mejorada (`v3.9.4`):** Recipientes cotidianos con SVG minimalistas (`Vaso +250 ml`, `Botella +500 ml`, `Termo +750 ml`, `Otro ml`), guía rápida `?` (`#modal-hydration-guide`) y deshacer inteligente que resta el último registro (`state.waterLogByDate`) actualizando barra y anillo al instante.
- **Buscar en TikTok vía Google Videos (`v3.9.4`):** En **Ver técnica**, el botón abre `https://www.google.com/search?tbm=vid&q=site%3Atiktok.com...` en nueva pestaña.

- **Chips de líquidos estrictos y búsqueda precisa (`v3.9.3`):** `getSmartPortionChips()` detecta categorías por palabra completa (evitando mostrar `ml`/vasos en sólidos como `Pizza mediterránea`), y `filterAndRankFoods()` exige inicio de palabra en términos cortos (`<= 3` caracteres, evitando que `"Cuy"` devuelva `"Maracuyá"`) con ranking exacto → empieza con → inicio de palabra → parcial en **Base de alimentos**, **Recetas** y **Favoritas**.
- **Enlace directo a TikTok (`v3.9.3`):** En **Ver técnica → Buscar en TikTok**, el enlace apunta directamente a `https://www.tiktok.com/search?q=como%20hacer%20...` para abrir la app mediante Android App Links sin pasar por Google.
- **Platos regionales del Ecuador (`v3.9.3`):** `data/foods.json` ampliado a **371 alimentos** (+34 platos de Sierra, Costa, Amazonía y Galápagos sin duplicados).

- **Fix modal de alimentos en Nutrición (`v3.9.2`):** Restaurado `getSmartPortionChips()` en `js/utils.js` (e importado en `js/nutrition.js`) para que tocar cualquier alimento local, propio u online de Open Food Facts (y también ingredientes en el armador de recetas) abra inmediatamente el bottom-sheet `#modal-food-select` con selector `Porción | Gramos (g)`, chips caseros, guía `?` (`¿Sin balanza?`), macros en vivo y botón `Añadir al día`.
- **Progreso → Fuerza más limpio (`v3.9.2`):** Unificados búsqueda y selector de ejercicio en un solo botón con lupa y flecha que abre el bottom-sheet filtrable; filtros secundarios (`Peso máx | Volumen` y `Unilateral | Bilateral` solo en historial mixto) convertidos a una fila compacta de chips discretos (el relleno lima sólido queda reservado para las pestañas principales `Fuerza | Cuerpo | Energía`); y eliminada la barra `Ambos | Izq | Der` para filtrar las curvas tocando directamente las tarjetas interactivas **Izquierdo** / **Derecho**.

- **Logo vectorial `FW` unificado (`v3.9.1`):** Diseño simétrico de discos izquierdo/derecho unificado como SVG inline en el splash animado, la barra superior (`topbar`), el paso 1 del Onboarding y el avatar predeterminado `logo`, además de los íconos PWA `icon-fw-192.png` e `icon-fw-512.png` con margen de seguridad generoso (~19% por lado) sobre `#0C0D0E`. Se eliminaron los archivos obsoletos `icon.png.jpeg` y `assets/logo.jpeg`.
- **Series unilaterales en lista vertical (`v3.9.1`):** En **Progreso → Sesiones recientes (`Ver detalle`)** y **Calendario → Detalle del día**, cualquier ejercicio con al menos una serie unilateral se muestra en filas verticales numeradas (`S1`, `S2`, `S3`...) con puntos lima (`Izq`) y celeste (`Der`) y etiqueta `Bilateral` si se mezclan series en el mismo ejercicio.
- **Filtro automático `Unilateral | Bilateral` (`v3.9.1`):** En **Progreso → Fuerza**, si un ejercicio tiene ambos tipos de series en su historial, aparece el selector segmentado `Unilateral | Bilateral` (seleccionando por defecto el modo de la sesión más reciente) para graficar y calcular PRs sin mezclar puntos entre ambos modos. Si solo existe un tipo, el selector permanece oculto.

- **Splash vectorial `FW` animado por capas (60 fps, sin borde cuadrado):** SVG inline fiel al monograma `FW` con discos de mancuerna a los lados (`discos-izq`, `letras-fw`, `discos-der`), sin fondo sólido ni recuadro: `FW` entra con escala elástica, los discos encajan desde los lados con rebote mecánico y el destello lima sigue el contorno real del vector (respetando `prefers-reduced-motion`). Si el usuario recarga dentro de la misma sesión, `sessionStorage` (`fitwin_nav_state`) restaura la pestaña y omite el splash.
- **Inicio — Progreso diario inteligente:** En días de entreno el anillo pondera `Entreno (50%) + Calorías (35%) + Agua (15%)`. En días de descanso el entreno no penaliza: pondera `Calorías (70%) + Agua (30%)` y muestra **`Descanso activo`** o **`Entreno extra`** si corresponde.
- **Entreno & Calendario — Edición de cardio:** Botón de editar (lápiz) junto al botón de borrar en **Entreno → Cardio** y **Calendario → Detalle del día**, abriendo **`#modal-cardio-edit`** (actividad, intensidad, duración, distancia opcional, fecha y cálculo en vivo por METs).
- **Progreso — Recuperación clara y desglose unilateral:**
  - En **`Cuerpo`**, **Recuperación muscular** muestra **`Faltan X h`** (o **`Falta < 1 h`**) / **`Listo`**, junto al botón `?` que abre la explicación de ventanas de `48 h` y `72 h`.
  - En **`Fuerza`**, los ejercicios unilaterales muestran selector **`Ambos | Izq | Der`**, dos bloques KPI (**Izquierdo** `#C8F53B` y **Derecho** `#38BDF8`), gráfica SVG de doble línea interactiva con puntos activos duales y etiqueta de balance (`Equilibrado`, `Izq +...`, `Der +...`), además del desglose **`Izq / Der`** en la caja **Mejor serie** de **PRs**.
- **Blindaje de inputs y modales:** Gestor centralizado `syncModalScrollLock()` conectado a `close` y `cancel` de todos los `<dialog>` (incluidos modales anidados, Escape y botón Atrás en Android), `user-select: text` / `touch-action: manipulation` explícitos en campos editables, overlay de splash con `pointer-events: none` / `display: none !important` al ocultarse, y `setupNumericGuards()` sin borrar estados intermedios decimales.
- **Selectores personalizados "Lima Atlético" (*bottom-sheet*):** Todos los `<select>` nativos fueron reemplazados por un panel deslizable reutilizable con estética `#16181A` / `#262A2E` / `#C8F53B`. Todos los `<dialog>` incluyen `tabindex="-1"` y reciben foco una sola vez en el contenedor al abrirse para evitar que el teclado salte automáticamente en móvil.
- **Encabezado global minimalista:** Logo vectorial `FW` + `FITWIN`, cambio de tema oscuro/claro y **avatar circular** que abre **Perfil y Ajustes** (con etiqueta discreta `v3.9.11`).
- **4. Nutrición — `Añadir` limpio, flujo rápido de recetas y 337 alimentos:**
  - En **Nutrición → `Añadir`**, el botón **`+ Armar plato / receta`** aparece arriba de **Base de alimentos**, y se eliminó el desplegable duplicado **"Registro manual rápido"**.
  - En **`#modal-recipe`**, al tocar un ingrediente se oculta temporalmente el buscador para enfocar la tarjeta de cantidad y se vuelve a mostrar limpio al pulsar **`+ Agregar ingrediente`** o **`×`**.
  - En **`+ Alimento propio`**, nueva casilla opcional **`Solo añadir hoy (sin guardar en mi base)`**.
  - En `#modal-food-select`, selector **`Porción | Gramos (g)`** (`gramsPerUnit`), plurales correctos, porciones caseras inteligentes, guía **`¿Sin balanza?` (`?`)** y limpieza de prefijos de idioma (`xx:`, `es:`, `en:`) en marcas de **Open Food Facts**.
  - Sección **Mis recetas** dentro de **Favoritas** (`state.customRecipes`, incluida en Exportar/Importar JSON y Limpiar datos) y estrella interactiva en lima (`#C8F53B`).
- **Perfil y Ajustes:** Foto/avatar persistente (`profile.customPhoto`), datos físicos e IMC, rutina predeterminada, meta semanal, unidad base, descanso automático, apariencia, Exportar/Importar JSON, `Volver a ver bienvenida`, `Limpiar todos los datos` (incluyendo IndexedDB) y etiqueta `v3.9.11`.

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
    "experienceLevel": "intermedio",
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

1. Sube `index.html`, `css/`, `js/`, `manifest.json`, `sw.js`, `icon-fw-192.png`, `icon-fw-512.png`, `data/foods.json`, `assets/`, `AGENTS.md` y `README.md` a la raíz de tu repositorio.
2. En GitHub: **Settings → Pages → Deploy from a branch → `main` / `/ (root)` → Save**.
3. Abre la URL HTTPS en Chrome para Android → menú **Instalar aplicación**.
4. En cada nueva versión que publiques, incrementa `CACHE_NAME` en `sw.js` (ej. `fitwin-cache-v3.5.2`); el caché `fitwin-assets-v1` conserva las imágenes musculares sin obligar a descargarlas de nuevo.
