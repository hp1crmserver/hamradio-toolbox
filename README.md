# HamRadio-Toolbox (Beta 1)

Suite integral para radioaficionados con almacenamiento **100% local en el navegador** (`localStorage`), hora local y UTC simultáneas, y lista para desplegar en GitHub Pages.

## Estructura

- **Herramientas**: Mapa interactivo de propagación en tiempo real, Cálculo de Antenas (y conversor de frecuencias), y **Frequency List**.
- **Estación**: Libro de guardia **QSO** (exportación ADIF, CSV y PDF) y estudio de **Tarjetas QSL** (exportación PNG y PDF postal 140 × 90 mm con logo personalizado, colores y tamaños tipográficos).
- **Recursos**: Código Q, Bandplan IARU, Código Morse interactivo con audio CW, Fórmulas RF, Abreviaciones y Glosario técnico.

## Desarrollo y Despliegue en GitHub Pages

```bash
npm install
npm run dev
npm run build
```

El flujo `.github/workflows/deploy.yml` y `base: './'` en `vite.config.ts` publican `dist/` automáticamente al hacer push a `main`.
