# Guía Rápida - WebSlides (Frontend + Backend + BD + JWT)

## ¿Qué se hizo?
1. **Backend (`backend/`):** Servidor en **Node.js + Express** corriendo en el puerto **`8080`** con **API REST** protegida con **JWT** (`jsonwebtoken` + `bcryptjs`).
2. **Base de datos (`SQLite3`):** Se crea automáticamente `backend/database.sqlite` con 3 tablas: `users`, `projects` y `slides` (cada usuario solo ve y edita sus propios proyectos).
3. **Frontend (React):** Corre en el puerto **`8888`**, muestra pantalla de **Login / Registro**, guarda el token JWT en `localStorage` y lo envía automáticamente en cada petición.

```text
Navegador (:8888 React + JWT) ---> API REST (:8080 Node.js/Express) ---> SQLite3 (database.sqlite)
```

---

## Cómo hacerlo funcionar (2 terminales)

### Terminal 1 — Prender el Backend (`:8080`)
```bash
cd typescriptProject/backend
npm install
npm start
```

### Terminal 2 — Prender el Frontend (`:8888`)
```bash
cd typescriptProject
npm install
npm run dev
```

Abre **`http://localhost:8888`**, crea una cuenta en **Registrarse** (o inicia sesión) y ya podrás usar el editor normalmente.

---

## Cómo probar la API con JWT desde la terminal (`xh`)

```bash
# 1. Sin token debe responder 401 Unauthorized
xh GET :8080/api/projects

# 2. Registrar usuario (copia el valor del campo "token" que devuelve)
xh POST :8080/api/auth/register username=rodrigo password=1234

# 3. Iniciar sesión (si el usuario ya existe)
xh POST :8080/api/auth/login username=rodrigo password=1234

# 4. Usar el token en rutas protegidas (reemplaza TU_TOKEN)
xh GET :8080/api/auth/me "Authorization:Bearer TU_TOKEN"
xh GET :8080/api/projects "Authorization:Bearer TU_TOKEN"
xh POST :8080/api/projects "Authorization:Bearer TU_TOKEN" name="Proyecto de Prueba"
xh DELETE :8080/api/projects/EL_ID "Authorization:Bearer TU_TOKEN"
```

### Alternativa con `curl`
```bash
# Login
curl -i -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"rodrigo","password":"1234"}'

# GET protegido con Bearer token
curl -i http://localhost:8080/api/projects \
  -H "Authorization: Bearer TU_TOKEN"
```

---

## Ver lo guardado en la base de datos (SQLite3)
Dentro de `typescriptProject/backend/`:
```bash
sqlite3 database.sqlite "SELECT id, username, created_at FROM users;"
sqlite3 database.sqlite "SELECT id, user_id, name FROM projects;"
sqlite3 database.sqlite "SELECT id, project_id, title FROM slides;"
```
