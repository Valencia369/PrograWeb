const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createDatabase } = require('../src/db');
const { createApp } = require('../src/app');
const { verifyToken } = require('../src/auth');

process.env.NODE_ENV = 'test';

describe('WebSlides API REST + SQLite3 + JWT', () => {
  let store;
  let server;
  let baseUrl;
  let tokenA;
  let tokenB;

  before(async () => {
    store = createDatabase(':memory:');
    const app = createApp(store);
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });

    const regA = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'alice', password: 'password1' })
    });
    tokenA = (await regA.json()).token;

    const regB = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'bob', password: 'password2' })
    });
    tokenB = (await regB.json()).token;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    store.close();
  });

  it('GET /api/health responde 200 sin token', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.database, 'sqlite3');
  });

  it('Rechaza con 401 peticiones sin token o con token inválido', async () => {
    const noTokenProjects = await fetch(`${baseUrl}/api/projects`);
    assert.equal(noTokenProjects.status, 401);

    const noTokenMe = await fetch(`${baseUrl}/api/auth/me`);
    assert.equal(noTokenMe.status, 401);

    const badToken = await fetch(`${baseUrl}/api/projects`, {
      headers: { Authorization: 'Bearer token.falso.invalido' }
    });
    assert.equal(badToken.status, 401);
  });

  it('POST /api/auth/register, /login y GET /api/auth/me funcionan con JWT', async () => {
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'rodrigo', password: 'secret123' })
    });
    assert.equal(regRes.status, 201);
    const regBody = await regRes.json();
    assert.equal(regBody.user.username, 'rodrigo');
    assert.equal(regBody.user.passwordHash, undefined);

    const payload = verifyToken(regBody.token);
    assert.equal(payload.sub, regBody.user.id);

    const dupRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'rodrigo', password: 'otra' })
    });
    assert.equal(dupRes.status, 409);

    const badLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'rodrigo', password: 'mal' })
    });
    assert.equal(badLoginRes.status, 401);

    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'rodrigo', password: 'secret123' })
    });
    assert.equal(loginRes.status, 200);
    const loginBody = await loginRes.json();

    const meRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${loginBody.token}` }
    });
    assert.equal(meRes.status, 200);
    const meBody = await meRes.json();
    assert.equal(meBody.user.username, 'rodrigo');
  });

  it('CRUD de /api/projects protegido con JWT y aislado por usuario', async () => {
    const authA = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`
    };
    const authB = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenB}`
    };

    const createRes = await fetch(`${baseUrl}/api/projects`, {
      method: 'POST',
      headers: authA,
      body: JSON.stringify({
        id: 'proj_test_1',
        name: 'Presentación de Alice',
        slides: [
          {
            id: 'slide_1',
            type: 'title',
            title: 'Bienvenidos',
            author: 'Alice',
            topic: 'JWT'
          }
        ]
      })
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.id, 'proj_test_1');

    const listA = await (await fetch(`${baseUrl}/api/projects`, { headers: authA })).json();
    assert.equal(listA.length, 1);

    const listB = await (await fetch(`${baseUrl}/api/projects`, { headers: authB })).json();
    assert.equal(listB.length, 0);

    const getByB = await fetch(`${baseUrl}/api/projects/proj_test_1`, { headers: authB });
    assert.equal(getByB.status, 404);

    const overwriteByB = await fetch(`${baseUrl}/api/projects/proj_test_1`, {
      method: 'PUT',
      headers: authB,
      body: JSON.stringify({ name: 'Hackeado', slides: [] })
    });
    assert.equal(overwriteByB.status, 403);

    const deleteByB = await fetch(`${baseUrl}/api/projects/proj_test_1`, {
      method: 'DELETE',
      headers: authB
    });
    assert.equal(deleteByB.status, 404);

    const updateRes = await fetch(`${baseUrl}/api/projects/proj_test_1`, {
      method: 'PUT',
      headers: authA,
      body: JSON.stringify({
        name: 'Presentación Actualizada',
        slides: [
          created.slides[0],
          {
            id: 'slide_2',
            type: 'content',
            layout: 'text-only',
            title: 'Arquitectura REST',
            content: 'React -> Express + JWT -> SQLite'
          }
        ]
      })
    });
    assert.equal(updateRes.status, 200);
    const updated = await updateRes.json();
    assert.equal(updated.slides.length, 2);

    const delRes = await fetch(`${baseUrl}/api/projects/proj_test_1`, {
      method: 'DELETE',
      headers: authA
    });
    assert.equal(delRes.status, 204);
  });

  it('Endpoints de slides CRUD (/api/projects/:projectId/slides) protegidos con JWT', async () => {
    const authA = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`
    };

    await fetch(`${baseUrl}/api/projects`, {
      method: 'POST',
      headers: authA,
      body: JSON.stringify({ id: 'proj_slides', name: 'Demo Slides' })
    });

    const addRes = await fetch(`${baseUrl}/api/projects/proj_slides/slides`, {
      method: 'POST',
      headers: authA,
      body: JSON.stringify({
        type: 'content',
        layout: 'text-only',
        title: 'Nuevo Slide',
        content: 'Contenido de prueba'
      })
    });
    assert.equal(addRes.status, 201);
    const addedSlide = await addRes.json();

    const editRes = await fetch(
      `${baseUrl}/api/projects/proj_slides/slides/${addedSlide.id}`,
      {
        method: 'PUT',
        headers: authA,
        body: JSON.stringify({ title: 'Slide Editado' })
      }
    );
    assert.equal(editRes.status, 200);
    assert.equal((await editRes.json()).title, 'Slide Editado');

    const delRes = await fetch(
      `${baseUrl}/api/projects/proj_slides/slides/${addedSlide.id}`,
      { method: 'DELETE', headers: authA }
    );
    assert.equal(delRes.status, 204);
  });

  it('CORS permite solo el puerto 8888 y rechaza otros orígenes con 403', async () => {
    const allowedRes = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'http://localhost:8888' }
    });
    assert.equal(allowedRes.status, 200);
    assert.equal(allowedRes.headers.get('access-control-allow-origin'), 'http://localhost:8888');

    const preflightAllowed = await fetch(`${baseUrl}/api/projects`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://localhost:8888',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Authorization,Content-Type'
      }
    });
    assert.equal(preflightAllowed.status, 204);
    assert.equal(
      preflightAllowed.headers.get('access-control-allow-origin'),
      'http://localhost:8888'
    );

    const blockedRes = await fetch(`${baseUrl}/api/projects`, {
      method: 'POST',
      headers: {
        Origin: 'http://localhost:3000',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`
      },
      body: JSON.stringify({ name: 'Desde otro puerto' })
    });
    assert.equal(blockedRes.status, 403);
    assert.equal(blockedRes.headers.get('access-control-allow-origin'), null);

    const projectsAfterBlocked = await (
      await fetch(`${baseUrl}/api/projects`, {
        headers: { Origin: 'http://localhost:8888', Authorization: `Bearer ${tokenA}` }
      })
    ).json();
    assert.equal(
      projectsAfterBlocked.some((project) => project.name === 'Desde otro puerto'),
      false
    );

    const preflightBlocked = await fetch(`${baseUrl}/api/projects`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://localhost:5173',
        'Access-Control-Request-Method': 'POST'
      }
    });
    assert.equal(preflightBlocked.status, 403);
    assert.equal(preflightBlocked.headers.get('access-control-allow-origin'), null);
  });
});
