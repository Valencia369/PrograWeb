# WebSlides Backend (Node.js + Express + SQLite3)

Servidor backend API REST para el editor de diapositivas **WebSlides**, con persistencia en base de datos relacional **SQLite3**.

## Arquitectura

```text
Navegador -> Frontend React (http://localhost:8888)
                  |
              API REST (JSON)
                  |
            Backend Node.js + Express (http://localhost:8080)
                  |
            Base de datos SQLite3 (database.sqlite)
```

## Tablas de la Base de Datos (`schema.sql`)

- **`projects`**: almacena los proyectos (`id`, `name`, `created_at`, `updated_at`).
- **`slides`**: almacena las diapositivas relacionadas por clave foránea `project_id -> projects(id) ON DELETE CASCADE`.

## Cómo ejecutar

### 1. Iniciar el backend (puerto 8080)
```bash
cd backend
npm install
npm start
```
*(Para reinicio automático al editar: `npm run dev`)*

### 2. Iniciar el frontend React (puerto 8888)
En otra terminal, desde `typescriptProject/`:
```bash
npm run dev
```

### 3. Ejecutar pruebas
```bash
# Pruebas del backend (API REST + SQLite3)
cd backend
npm test

# Pruebas del frontend
cd ..
npm test
```

## Endpoints de la API REST (para probar en Postman)

Base URL: `http://localhost:8080`

| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Verifica estado del servidor y BD |
| `GET` | `/api/projects` | Lista todos los proyectos con sus diapositivas |
| `GET` | `/api/projects/:id` | Obtiene un proyecto por ID |
| `POST` | `/api/projects` | Crea un proyecto nuevo |
| `PUT` | `/api/projects/:id` | Actualiza un proyecto y sus diapositivas |
| `DELETE` | `/api/projects/:id` | Elimina un proyecto (y sus slides en cascada) |
| `GET` | `/api/projects/:projectId/slides` | Lista las diapositivas de un proyecto |
| `POST` | `/api/projects/:projectId/slides` | Agrega una diapositiva al proyecto |
| `PUT` | `/api/projects/:projectId/slides/:slideId` | Edita una diapositiva |
| `DELETE` | `/api/projects/:projectId/slides/:slideId` | Elimina una diapositiva |

### Ejemplo `POST /api/projects` en Postman (Body -> raw -> JSON)
```json
{
  "name": "Mi Presentación de Prueba"
}
```

### Ejemplo `POST /api/projects/:projectId/slides`
```json
{
  "type": "content",
  "layout": "text-only",
  "title": "Introducción a Node.js",
  "content": "Node.js ejecuta JavaScript del lado del servidor."
}
```

## Inspeccionar la Base de Datos con `sqlite3`
```bash
sqlite3 database.sqlite "SELECT * FROM projects;"
sqlite3 database.sqlite "SELECT id, project_id, position, type, title FROM slides;"
```
