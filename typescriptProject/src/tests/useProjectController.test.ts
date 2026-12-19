import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useProjectController } from '../controllers/useProjectController';
import type { IProjectRepository } from '../models/ports/IProjectRepository';
import type { Project } from '../models/Project';

class MockRepository implements IProjectRepository {
  private projects: Map<string, Project> = new Map();

  async init(): Promise<void> {}

  async getAll(): Promise<Project[]> {
    return Array.from(this.projects.values());
  }

  async getById(id: string): Promise<Project | null> {
    return this.projects.get(id) || null;
  }

  async save(project: Project): Promise<void> {
    this.projects.set(project.id, { ...project });
  }

  async delete(id: string): Promise<void> {
    this.projects.delete(id);
  }
}

describe('useProjectController (TDD)', () => {
  let mockRepo: MockRepository;

  beforeEach(() => {
    mockRepo = new MockRepository();
  });

  it('debe inicializarse con lista vacía de proyectos', async () => {
    let resultHook: any;
    await act(async () => {
      resultHook = renderHook(() => useProjectController(mockRepo)).result;
    });
    expect(resultHook.current.projects).toEqual([]);
    expect(resultHook.current.activeProject).toBeNull();
  });

  it('debe crear un nuevo proyecto con slide de portada inicial y guardarlo', async () => {
    const { result } = renderHook(() => useProjectController(mockRepo));

    let created: Project | undefined;
    await act(async () => {
      created = await result.current.createProject('Proyecto Uno');
    });

    expect(created).toBeDefined();
    expect(created?.name).toBe('Proyecto Uno');
    expect(created?.slides).toHaveLength(1);
    expect(created?.slides[0].type).toBe('title');

    expect(result.current.projects).toHaveLength(1);
    expect(result.current.activeProject?.id).toBe(created?.id);

    // Verificar persistencia en el repositorio
    const saved = await mockRepo.getById(created!.id);
    expect(saved).not.toBeNull();
    expect(saved?.name).toBe('Proyecto Uno');
  });

  it('debe permitir seleccionar un proyecto activo', async () => {
    const { result } = renderHook(() => useProjectController(mockRepo));

    let p1: Project | undefined;
    let p2: Project | undefined;

    await act(async () => {
      p1 = await result.current.createProject('Proyecto A');
      p2 = await result.current.createProject('Proyecto B');
    });

    expect(result.current.activeProject?.id).toBe(p2?.id);

    await act(async () => {
      await result.current.selectProject(p1!.id);
    });

    expect(result.current.activeProject?.id).toBe(p1?.id);
  });

  it('debe eliminar un proyecto y deseleccionarlo si estaba activo', async () => {
    const { result } = renderHook(() => useProjectController(mockRepo));

    let p: Project | undefined;
    await act(async () => {
      p = await result.current.createProject('Para Borrar');
    });

    expect(result.current.projects).toHaveLength(1);
    expect(result.current.activeProject?.id).toBe(p?.id);

    await act(async () => {
      await result.current.deleteProject(p!.id);
    });

    expect(result.current.projects).toHaveLength(0);
    expect(result.current.activeProject).toBeNull();
  });

  it('debe actualizar los datos de un proyecto', async () => {
    const { result } = renderHook(() => useProjectController(mockRepo));

    let p: Project | undefined;
    await act(async () => {
      p = await result.current.createProject('Original');
    });

    await act(async () => {
      if (p) {
        await result.current.updateProject({
          ...p,
          name: 'Renombrado'
        });
      }
    });

    expect(result.current.activeProject?.name).toBe('Renombrado');
    const inRepo = await mockRepo.getById(p!.id);
    expect(inRepo?.name).toBe('Renombrado');
  });

  it('debe conservar el último texto al escribir rápido sobre un repositorio asíncrono lento', async () => {
    class SlowMockRepository extends MockRepository {
      async save(project: Project): Promise<void> {
        await new Promise((r) => setTimeout(r, 15));
        await super.save(project);
      }
    }

    const slowRepo = new SlowMockRepository();
    const { result } = renderHook(() => useProjectController(slowRepo));

    let p: Project | undefined;
    await act(async () => {
      p = await result.current.createProject('Original');
    });

    await act(async () => {
      const p1 = { ...p!, name: 'H' };
      const p2 = { ...p!, name: 'Ho' };
      const p3 = { ...p!, name: 'Hol' };
      const p4 = { ...p!, name: 'Hola' };

      const calls = [
        result.current.updateProject(p1),
        result.current.updateProject(p2),
        result.current.updateProject(p3),
        result.current.updateProject(p4)
      ];
      await Promise.all(calls);
    });

    expect(result.current.activeProject?.name).toBe('Hola');
    const inRepo = await slowRepo.getById(p!.id);
    expect(inRepo?.name).toBe('Hola');
  });
});
