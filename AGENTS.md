# Reglas del proyecto FITWIN

- Idioma de interfaz, comentarios y README: español.
- Stack estricto: HTML5, CSS3 y JavaScript puro (ES6+). Sin Node.js, sin frameworks y sin librerías JS/CSS externas por CDN (debe funcionar offline en Android y GitHub Pages).
- Arquitectura de archivos limpia y modular: `index.html`, `styles.css`, `app.js`, `manifest.json`, `sw.js`, `README.md`.
- Diseño mobile-first (optimizado para Android en vertical, 390px), responsive en PC, áreas táctiles mínimas de 44px y cero scroll horizontal.
- Persistencia de datos: `localStorage` con migración automática segura (sin borrar ni corromper datos previos) y función de Exportar/Importar JSON.
- Sistema visual "Lima Atlético" (modo oscuro por defecto):
  - Fondo principal: `#0C0D0E`
  - Tarjetas / superficies: `#16181A`
  - Superficie elevada / inputs: `#1F2226`
  - Bordes sutiles: `rgba(255, 255, 255, 0.07)`
  - Acento principal: Lima Eléctrico `#C8F53B` (siempre con texto negro `#0C0D0E` sobre rellenos lima)
  - Modo claro funcional mediante variables CSS (`data-theme="light"`).
- Regla estricta de **cero emojis**: no usar emojis del sistema en ninguna parte de la interfaz (navegación, títulos, botones, toasts, modales ni calendario). Usar únicamente íconos vectoriales SVG inline finos y monocromáticos (`stroke-width="1.75"`, `fill="none"`, `stroke="currentColor"`).
- Al terminar cambios importantes, actualizar `README.md` y subir `CACHE_NAME` en `sw.js`.
- Código limpio, bien comentado y sin modificar archivos de recursos que no se pidan (`assets/*`, `icon.png.jpeg`, `data/exercises.json`).
