const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const DEFAULT_DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'database.sqlite');
const SCHEMA_PATH = path.join(__dirname, '..', 'schema.sql');

function mapSlideRow(row) {
  const slide = {
    id: row.id,
    type: row.type,
    title: row.title
  };

  if (row.layout != null) slide.layout = row.layout;
  if (row.content != null) slide.content = row.content;
  if (row.image_url != null) slide.imageUrl = row.image_url;
  if (row.author != null) slide.author = row.author;
  if (row.topic != null) slide.topic = row.topic;
  if (row.slide_number != null) slide.slideNumber = row.slide_number;
  if (row.date != null) slide.date = row.date;

  return slide;
}

function createDatabase(dbPath = DEFAULT_DB_PATH) {
  const db = new DatabaseSync(dbPath);
  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  db.exec(schemaSql);

  const projectColumns = db.prepare('PRAGMA table_info(projects)').all();
  if (!projectColumns.some((col) => col.name === 'user_id')) {
    db.exec('ALTER TABLE projects ADD COLUMN user_id TEXT REFERENCES users(id) ON DELETE CASCADE');
  }
  db.exec('CREATE INDEX IF NOT EXISTS idx_projects_user ON projects (user_id)');

  const selectProjectsByUserStmt = db.prepare(
    'SELECT id, user_id, name, created_at, updated_at FROM projects WHERE user_id = ? ORDER BY created_at ASC'
  );
  const selectProjectByIdStmt = db.prepare(
    'SELECT id, user_id, name, created_at, updated_at FROM projects WHERE id = ?'
  );
  const selectProjectByIdAndUserStmt = db.prepare(
    'SELECT id, user_id, name, created_at, updated_at FROM projects WHERE id = ? AND user_id = ?'
  );
  const selectSlidesByProjectStmt = db.prepare(
    `SELECT id, project_id, position, type, layout, title, content, image_url, author, topic, slide_number, date
     FROM slides
     WHERE project_id = ?
     ORDER BY position ASC`
  );
  const upsertProjectStmt = db.prepare(
    `INSERT INTO projects (id, user_id, name, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       updated_at = excluded.updated_at`
  );
  const deleteSlidesByProjectStmt = db.prepare('DELETE FROM slides WHERE project_id = ?');
  const insertSlideStmt = db.prepare(
    `INSERT INTO slides (
      id, project_id, position, type, layout, title, content, image_url, author, topic, slide_number, date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const deleteProjectByUserStmt = db.prepare('DELETE FROM projects WHERE id = ? AND user_id = ?');
  const selectSlideByIdStmt = db.prepare(
    `SELECT id, project_id, position, type, layout, title, content, image_url, author, topic, slide_number, date
     FROM slides
     WHERE project_id = ? AND id = ?`
  );
  const updateSlideStmt = db.prepare(
    `UPDATE slides
     SET type = ?, layout = ?, title = ?, content = ?, image_url = ?, author = ?, topic = ?, slide_number = ?, date = ?
     WHERE project_id = ? AND id = ?`
  );
  const deleteSlideStmt = db.prepare('DELETE FROM slides WHERE project_id = ? AND id = ?');
  const touchProjectStmt = db.prepare('UPDATE projects SET updated_at = ? WHERE id = ?');
  const insertUserStmt = db.prepare(
    'INSERT INTO users (id, username, password_hash, created_at) VALUES (?, ?, ?, ?)'
  );
  const selectUserByUsernameStmt = db.prepare(
    'SELECT id, username, password_hash, created_at FROM users WHERE username = ?'
  );
  const selectUserByIdStmt = db.prepare(
    'SELECT id, username, created_at FROM users WHERE id = ?'
  );

  function hydrateProject(row) {
    if (!row) return null;
    const slideRows = selectSlidesByProjectStmt.all(row.id);
    return {
      id: row.id,
      name: row.name,
      slides: slideRows.map(mapSlideRow),
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  function getAllProjects(userId) {
    const rows = selectProjectsByUserStmt.all(userId);
    return rows.map(hydrateProject);
  }

  function getProjectById(id, userId) {
    const row = selectProjectByIdAndUserStmt.get(id, userId);
    return hydrateProject(row);
  }

  function saveProject(project, userId) {
    const now = new Date().toISOString();
    const existing = selectProjectByIdStmt.get(project.id);

    if (existing && existing.user_id !== userId) {
      return { forbidden: true };
    }

    const createdAt = existing?.created_at || project.createdAt || now;
    const updatedAt = project.updatedAt || now;
    const slides = Array.isArray(project.slides) ? project.slides : [];

    db.exec('BEGIN');
    try {
      upsertProjectStmt.run(project.id, userId, project.name, createdAt, updatedAt);
      deleteSlidesByProjectStmt.run(project.id);

      slides.forEach((slide, index) => {
        insertSlideStmt.run(
          slide.id,
          project.id,
          index,
          slide.type || 'content',
          slide.layout ?? null,
          slide.title ?? '',
          slide.content ?? null,
          slide.imageUrl ?? null,
          slide.author ?? null,
          slide.topic ?? null,
          slide.slideNumber ?? index + 1,
          slide.date ?? null
        );
      });

      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }

    return {
      created: !existing,
      project: getProjectById(project.id, userId)
    };
  }

  function deleteProject(id, userId) {
    const result = deleteProjectByUserStmt.run(id, userId);
    return result.changes > 0;
  }

  function addSlide(projectId, slide, userId) {
    const existingProject = selectProjectByIdAndUserStmt.get(projectId, userId);
    if (!existingProject) return null;

    const currentSlides = selectSlidesByProjectStmt.all(projectId);
    const position = currentSlides.length;
    const slideId = slide.id || `slide_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    db.exec('BEGIN');
    try {
      insertSlideStmt.run(
        slideId,
        projectId,
        position,
        slide.type || 'content',
        slide.layout ?? (slide.type === 'title' ? null : 'text-only'),
        slide.title ?? 'Nuevo Slide',
        slide.content ?? null,
        slide.imageUrl ?? null,
        slide.author ?? null,
        slide.topic ?? null,
        slide.slideNumber ?? position + 1,
        slide.date ?? new Date().toISOString().split('T')[0]
      );
      touchProjectStmt.run(new Date().toISOString(), projectId);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }

    return mapSlideRow(selectSlideByIdStmt.get(projectId, slideId));
  }

  function updateSlide(projectId, slideId, updates, userId) {
    const existingProject = selectProjectByIdAndUserStmt.get(projectId, userId);
    if (!existingProject) return null;

    const current = selectSlideByIdStmt.get(projectId, slideId);
    if (!current) return null;

    const merged = {
      type: updates.type ?? current.type,
      layout: updates.layout !== undefined ? updates.layout : current.layout,
      title: updates.title ?? current.title,
      content: updates.content !== undefined ? updates.content : current.content,
      imageUrl: updates.imageUrl !== undefined ? updates.imageUrl : current.image_url,
      author: updates.author !== undefined ? updates.author : current.author,
      topic: updates.topic !== undefined ? updates.topic : current.topic,
      slideNumber: updates.slideNumber !== undefined ? updates.slideNumber : current.slide_number,
      date: updates.date !== undefined ? updates.date : current.date
    };

    db.exec('BEGIN');
    try {
      updateSlideStmt.run(
        merged.type,
        merged.layout ?? null,
        merged.title,
        merged.content ?? null,
        merged.imageUrl ?? null,
        merged.author ?? null,
        merged.topic ?? null,
        merged.slideNumber ?? null,
        merged.date ?? null,
        projectId,
        slideId
      );
      touchProjectStmt.run(new Date().toISOString(), projectId);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }

    return mapSlideRow(selectSlideByIdStmt.get(projectId, slideId));
  }

  function deleteSlide(projectId, slideId, userId) {
    const existingProject = selectProjectByIdAndUserStmt.get(projectId, userId);
    if (!existingProject) return false;

    const result = deleteSlideStmt.run(projectId, slideId);
    if (result.changes > 0) {
      touchProjectStmt.run(new Date().toISOString(), projectId);
      return true;
    }
    return false;
  }

  function createUser({ id, username, passwordHash }) {
    const createdAt = new Date().toISOString();
    insertUserStmt.run(id, username, passwordHash, createdAt);
    return { id, username, createdAt };
  }

  function findUserByUsername(username) {
    const row = selectUserByUsernameStmt.get(username);
    if (!row) return null;
    return {
      id: row.id,
      username: row.username,
      passwordHash: row.password_hash,
      createdAt: row.created_at
    };
  }

  function findUserById(id) {
    const row = selectUserByIdStmt.get(id);
    if (!row) return null;
    return {
      id: row.id,
      username: row.username,
      createdAt: row.created_at
    };
  }

  return {
    db,
    createUser,
    findUserByUsername,
    findUserById,
    getAllProjects,
    getProjectById,
    saveProject,
    deleteProject,
    addSlide,
    updateSlide,
    deleteSlide,
    close: () => db.close()
  };
}

module.exports = { createDatabase };
