const express = require('express');
const cors = require('cors');
const { hashPassword, comparePassword, generateToken, requireAuth } = require('./auth');

const DEFAULT_CORS_ORIGIN = 'http://localhost:8888';

function parseAllowedOrigins(rawOrigin = process.env.CORS_ORIGIN) {
  const value =
    typeof rawOrigin === 'string' && rawOrigin.trim()
      ? rawOrigin
      : DEFAULT_CORS_ORIGIN;

  return value
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

function createCorsOptions(allowedOrigins) {
  return {
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      const error = new Error(`Origen no permitido por CORS: ${origin}`);
      error.status = 403;
      callback(error);
    }
  };
}

function createApp(store, options = {}) {
  const app = express();
  const allowedOrigins = parseAllowedOrigins(options.corsOrigin);

  app.use(cors(createCorsOptions(allowedOrigins)));
  app.use(express.json({ limit: '10mb' }));

  app.use((req, _res, next) => {
    if (process.env.NODE_ENV !== 'test') {
      console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
    }
    next();
  });

  app.get('/', (_req, res) => {
    res.json({
      service: 'WebSlides API REST',
      status: 'running',
      endpoints: [
        'GET /api/health',
        'POST /api/auth/register',
        'POST /api/auth/login',
        'GET /api/auth/me',
        'GET /api/projects',
        'GET /api/projects/:id',
        'POST /api/projects',
        'PUT /api/projects/:id',
        'DELETE /api/projects/:id',
        'GET /api/projects/:projectId/slides',
        'POST /api/projects/:projectId/slides',
        'PUT /api/projects/:projectId/slides/:slideId',
        'DELETE /api/projects/:projectId/slides/:slideId'
      ]
    });
  });

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok', database: 'sqlite3' });
  });

  app.post('/api/auth/register', async (req, res, next) => {
    try {
      const { username, password } = req.body || {};
      const cleanUsername = typeof username === 'string' ? username.trim() : '';

      if (cleanUsername.length < 3) {
        return res.status(400).json({ error: 'El usuario debe tener al menos 3 caracteres' });
      }

      if (typeof password !== 'string' || password.length < 4) {
        return res.status(400).json({ error: 'La contraseña debe tener al menos 4 caracteres' });
      }

      const existing = store.findUserByUsername(cleanUsername);
      if (existing) {
        return res.status(409).json({ error: 'El usuario ya existe' });
      }

      const passwordHash = await hashPassword(password);
      const userId = `user_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const user = store.createUser({
        id: userId,
        username: cleanUsername,
        passwordHash
      });

      const token = generateToken(user);
      res.status(201).json({ user, token });
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/auth/login', async (req, res, next) => {
    try {
      const { username, password } = req.body || {};
      const cleanUsername = typeof username === 'string' ? username.trim() : '';

      if (!cleanUsername || typeof password !== 'string' || !password) {
        return res.status(400).json({ error: 'Usuario y contraseña requeridos' });
      }

      const found = store.findUserByUsername(cleanUsername);
      if (!found) {
        return res.status(401).json({ error: 'Credenciales inválidas' });
      }

      const validPassword = await comparePassword(password, found.passwordHash);
      if (!validPassword) {
        return res.status(401).json({ error: 'Credenciales inválidas' });
      }

      const user = {
        id: found.id,
        username: found.username,
        createdAt: found.createdAt
      };
      const token = generateToken(user);
      res.status(200).json({ user, token });
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/auth/me', requireAuth, (req, res) => {
    const user = store.findUserById(req.user.id);
    if (!user) {
      return res.status(401).json({ error: 'Usuario no encontrado' });
    }
    res.status(200).json({ user });
  });

  app.use('/api/projects', requireAuth);

  app.get('/api/projects', (req, res) => {
    const projects = store.getAllProjects(req.user.id);
    res.status(200).json(projects);
  });

  app.get('/api/projects/:id', (req, res) => {
    const project = store.getProjectById(req.params.id, req.user.id);
    if (!project) {
      return res.status(404).json({ error: 'Proyecto no encontrado' });
    }
    res.status(200).json(project);
  });

  app.post('/api/projects', (req, res) => {
    const { id, name, slides, createdAt, updatedAt } = req.body || {};

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'El campo "name" es obligatorio' });
    }

    const projectId = id || `proj_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const defaultSlides =
      Array.isArray(slides) && slides.length > 0
        ? slides
        : [
            {
              id: `slide_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
              type: 'title',
              title: name.trim(),
              author: 'Autor',
              topic: 'Tema principal',
              date: new Date().toISOString().split('T')[0]
            }
          ];

    const result = store.saveProject(
      {
        id: projectId,
        name: name.trim(),
        slides: defaultSlides,
        createdAt,
        updatedAt
      },
      req.user.id
    );

    if (result.forbidden) {
      return res.status(403).json({ error: 'No tienes permiso sobre este proyecto' });
    }

    res.status(201).json(result.project);
  });

  app.put('/api/projects/:id', (req, res) => {
    const { name, slides, createdAt, updatedAt } = req.body || {};

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'El campo "name" es obligatorio' });
    }

    const result = store.saveProject(
      {
        id: req.params.id,
        name: name.trim(),
        slides: Array.isArray(slides) ? slides : [],
        createdAt,
        updatedAt
      },
      req.user.id
    );

    if (result.forbidden) {
      return res.status(403).json({ error: 'No tienes permiso sobre este proyecto' });
    }

    res.status(result.created ? 201 : 200).json(result.project);
  });

  app.delete('/api/projects/:id', (req, res) => {
    const deleted = store.deleteProject(req.params.id, req.user.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Proyecto no encontrado' });
    }
    res.status(204).send();
  });

  app.get('/api/projects/:projectId/slides', (req, res) => {
    const project = store.getProjectById(req.params.projectId, req.user.id);
    if (!project) {
      return res.status(404).json({ error: 'Proyecto no encontrado' });
    }
    res.status(200).json(project.slides);
  });

  app.post('/api/projects/:projectId/slides', (req, res) => {
    const body = req.body || {};
    if (!body.title || typeof body.title !== 'string') {
      return res.status(400).json({ error: 'El campo "title" es obligatorio' });
    }

    const slide = store.addSlide(req.params.projectId, body, req.user.id);
    if (!slide) {
      return res.status(404).json({ error: 'Proyecto no encontrado' });
    }

    res.status(201).json(slide);
  });

  app.put('/api/projects/:projectId/slides/:slideId', (req, res) => {
    const updated = store.updateSlide(
      req.params.projectId,
      req.params.slideId,
      req.body || {},
      req.user.id
    );
    if (!updated) {
      return res.status(404).json({ error: 'Diapositiva no encontrada' });
    }
    res.status(200).json(updated);
  });

  app.delete('/api/projects/:projectId/slides/:slideId', (req, res) => {
    const deleted = store.deleteSlide(req.params.projectId, req.params.slideId, req.user.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Diapositiva no encontrada' });
    }
    res.status(204).send();
  });

  app.use((err, _req, res, _next) => {
    if (err.status === 403) {
      return res.status(403).json({ error: err.message });
    }
    console.error('[API Error]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  });

  return app;
}

module.exports = { createApp, parseAllowedOrigins, DEFAULT_CORS_ORIGIN };
