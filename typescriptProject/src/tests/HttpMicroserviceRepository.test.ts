import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { HttpMicroserviceRepository } from '../infrastructure/HttpMicroserviceRepository';
import type { Project } from '../models/Project';

describe('HttpMicroserviceRepository', () => {
  const baseUrl = 'http://localhost:8080/api';
  const testToken = 'jwt.token.prueba';
  let repo: HttpMicroserviceRepository;
  const mockFetch = vi.fn();
  const onUnauthorized = vi.fn();

  beforeEach(() => {
    mockFetch.mockReset();
    onUnauthorized.mockReset();
    repo = new HttpMicroserviceRepository(baseUrl, {
      getToken: () => testToken,
      onUnauthorized
    });
    vi.stubGlobal('fetch', mockFetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('init() verifica el endpoint /health', async () => {
    mockFetch.mockResolvedValueOnce({ ok: true, status: 200 });
    await repo.init();
    expect(mockFetch).toHaveBeenCalledWith(`${baseUrl}/health`);
  });

  it('getAll() envía Authorization Bearer y obtiene los proyectos', async () => {
    const sample: Project[] = [{ id: 'p1', name: 'Demo', slides: [] }];
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => sample
    });

    const result = await repo.getAll();
    expect(mockFetch).toHaveBeenCalledWith(`${baseUrl}/projects`, {
      headers: { Authorization: `Bearer ${testToken}` }
    });
    expect(result).toEqual(sample);
  });

  it('getById() devuelve null cuando recibe 404', async () => {
    mockFetch.mockResolvedValueOnce({ ok: false, status: 404 });
    const result = await repo.getById('no-existe');
    expect(result).toBeNull();
  });

  it('save() envía PUT con JSON y Authorization Bearer', async () => {
    const project: Project = { id: 'p1', name: 'Mi Deck', slides: [] };
    mockFetch.mockResolvedValueOnce({ ok: true, status: 200 });

    await repo.save(project);

    expect(mockFetch).toHaveBeenCalledWith(`${baseUrl}/projects/p1`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${testToken}`
      },
      body: JSON.stringify(project)
    });
  });

  it('delete() envía DELETE con Authorization Bearer', async () => {
    mockFetch.mockResolvedValueOnce({ ok: true, status: 204 });
    await repo.delete('p1');
    expect(mockFetch).toHaveBeenCalledWith(`${baseUrl}/projects/p1`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${testToken}` }
    });
  });

  it('invoca onUnauthorized cuando el servidor responde 401', async () => {
    mockFetch.mockResolvedValueOnce({ ok: false, status: 401 });
    await expect(repo.getAll()).rejects.toThrow('Sesión expirada o no autorizada');
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });
});
