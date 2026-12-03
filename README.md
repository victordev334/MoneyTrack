# MoneyTrack

MoneyTrack es una PWA personal para administrar finanzas desde el navegador, con funcionamiento offline y sin cuentas, backend ni sincronización en la nube.

## Principio de privacidad

La información financiera debe permanecer bajo el control de la persona en su dispositivo. MoneyTrack proporciona herramientas para que cada quien gestione sus datos sin que quienes desarrollan la aplicación tengan que obtenerlos. No se deben enviar datos financieros a servidores, servicios de análisis, fuentes externas ni servicios de OCR.

## Entorno local

- React, TypeScript y Vite
- Dexie.js para la futura base local IndexedDB
- Manifiesto PWA y Service Worker de producción para recursos estáticos

Ejecuta `npm run dev` para desarrollar y `npm run build` para compilar. El perfil y los movimientos se guardan localmente en IndexedDB; el cifrado aún no está implementado, así que no guardes datos financieros sensibles.

## Publicar en GitHub Pages

Cada push a `main` ejecuta GitHub Actions, compila la PWA y la publica en GitHub Pages. Activa Pages en **Settings → Pages → Build and deployment → GitHub Actions**. La dirección será `https://victordev334.github.io/MoneyTrack/`.

El build de producción usa la base `/MoneyTrack/`; para desarrollo local, `npm run dev` sirve desde `/`.

## Documentación

- [Constitution: privacidad y principios](docs/CONSTITUTION.md)
- [SPEC: configuración inicial y flujos](docs/specs/mvp.md)
- [ADR-001: almacenamiento local, cifrado y PWA](docs/architecture/adr/ADR-001-local-storage-and-pwa.md)
- [Modelo de datos local](docs/database/model.md)

## Ramas

- `main`: versión estable.
- `develop`: integración del trabajo de la aplicación.
- `devops`: configuración del entorno y automatización de CI.
- `feature/*`: ramas de corta duración creadas desde `develop` para cada funcionalidad.

Integra las funcionalidades en `develop` mediante pull request. Cuando una versión esté lista, intégrala en `main`.

