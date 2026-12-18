# AGENTS.md — Regénesis

Sitio institucional de Regénesis (asociación civil de Rosario). Astro 7 + Tailwind CSS 4 + TypeScript, contenido en Markdown y Pages CMS. Node `>=22.23.4`, npm.

## Comandos

```bash
npm install
npm run dev       # http://localhost:4321
npm run check     # astro check, 0 errores
npm run build     # check + build
npm run preview
npm run format
npm run format:check
npm run check:links
npm run monitor   # revisa sitio publicado y certificado (requiere red)
```

## Estructura

- `src/pages/` rutas; `src/pages/actividades/` colección.
- `src/content/actividades/` Markdown que edita Pages CMS; no renombrar campos sin actualizar `.pages.yml`.
- `src/components/`, `src/layouts/`, `src/styles/`, `src/data/`.
- `src/assets/actividades/` fotos; Pages CMS las sube.

## Reglas

- Todo el texto visible en español rioplatense, claro y sin jerga. Tono institucional y respetuoso.
- Mantené la accesibilidad: landmarks, un solo `h1`, foco visible, contraste, `alt`, navegación por teclado.
- No hardcodear datos de contacto, precios o fechas: salen de `src/data` o del contenido.
- Tailwind 4 con tokens; no agregues otro framework de CSS ni de UI.
- Las actividades se editan desde Pages CMS. Si cambiás el esquema, actualizá `.pages.yml` en el mismo cambio.
- Los textos de Inicio, Quiénes somos, Información y el pie de página salen de `src/data/inicio.json`, `quienes-somos.json`, `informacion.json` y `footer.json`. Si cambiás su esquema, actualizá `.pages.yml` en el mismo cambio.
- No pushees ni despliegues sin pedirlo. El sitio publica desde `regenesis-asociacion/propuesta-regenesis`.
- No agregues dependencias sin justificar el peso y el mantenimiento.

## Antes de terminar

1. `npm run check` sin errores.
2. `npm run build` sin errores.
3. `npm run format:check`.
4. Revisar la página afectada en móvil (375 px) y escritorio (1280 px), clara y oscura si aplica.
