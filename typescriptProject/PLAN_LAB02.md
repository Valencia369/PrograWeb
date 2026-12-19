# Lab02 – App de Diapositivas (tipo Google Slides)

## ¿Qué hay que hacer?
Una app web **solo en el navegador** (sin backend) para crear, editar, presentar y exportar slides.

- **React 18+** (componentes funcionales + Hooks) + **Tailwind CSS** (o W3.CSS)
- **IndexedDB** para guardar los datos localmente
- Arquitectura **MVC** con **interfaces** (para luego cambiar IndexedDB por una API REST sin tocar la UI)
- **TDD**: primero el test, luego el código (Jest / React Testing Library)

## Arquitectura (carpetas)
```
src/
├── models/            → Tipos de datos (Slide, Project) + interfaces (ports/)
├── infrastructure/    → Implementaciones reales (IndexedDB) y stub HTTP
├── controllers/       → Custom hooks con la lógica (useProjectController, useSlideController)
├── views/
│   ├── components/    → Piezas visuales (SlideRenderer, HeaderFooter, Layouts)
│   ├── containers/    → Pantallas (EditorView, PresentationView)
│   └── App.tsx
└── tests/             → Pruebas
```
Regla clave: **la Vista solo habla con el Controller; el Controller solo conoce la interfaz `IProjectRepository`**, nunca IndexedDB directamente.

## Historias de usuario (lo que debe hacer la app)
| HU | Qué | Tareas |
|----|-----|--------|
| 01 | Crear / listar / eliminar proyectos y slides (IndexedDB) | Test del repo → `IndexedDbProjectRepository` → `useProjectController` (con test) |
| 02 | Tipos de slide: 1º = **Portada**, resto = **Desarrollo** (Solo texto / Solo imagen / Texto+imagen) | `HeaderFooter` (autor, tópico, nº, fecha – solo en desarrollo), 3 Layouts, `SlideRenderer` |
| 03 | Modo **Edición** vs **Presentación** | Estado `isPresentation`, panel de edición (texto, layout, URL imagen), pantalla completa con flechas ← → |
| 04 | Copiar / mover slides entre proyectos | `copySlideToProject`, `moveSlideToProject` en `useSlideController` + menú desplegable |
| 05 | Exportar | HTML (Blob descargable), PDF (`@media print` + `window.print()`), stubs `PptxExporterAdapter` y `OdpExporterAdapter` |

## Fases de entrega
1. **Setup y Modelos** – proyecto React+TS+Tailwind, tipos e interfaz `IProjectRepository`.
2. **TDD + IndexedDB + Controllers** – tests, `IndexedDbProjectRepository`, `useProjectController`.
3. **UI y Layouts** – `SlideRenderer`, `HeaderFooter`, 3 layouts, modos Edición/Presentación.
4. **Exportación y Git Push** – HTML/PDF, `npm test` en verde, push a GitHub.
