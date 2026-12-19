import { describe, it, expect, beforeEach } from 'vitest';
import { IndexedDbProjectRepository } from '../infrastructure/IndexedDbProjectRepository';
import type { Project } from '../models/Project';

describe('IndexedDbProjectRepository (TDD)', () => {
  let repository: IndexedDbProjectRepository;

  const mockProject: Project = {
    id: 'proj-1',
    name: 'Mi Primera Presentación',
    slides: [
      {
        id: 'slide-1',
        type: 'title',
        title: 'Bienvenidos a WebSlides',
        author: 'Estudiante',
        topic: 'Programación Web',
        date: '2026-11-05'
      },
      {
        id: 'slide-2',
        type: 'content',
        layout: 'text-only',
        title: 'Introducción',
        content: 'Contenido explicativo del slide.'
      }
    ]
  };

  beforeEach(async () => {
    // Usamos una base de datos única o reiniciada por test
    repository = new IndexedDbProjectRepository('TestWebSlidesDB_' + Date.now() + Math.random());
    await repository.init();
  });

  it('debe inicializar la base de datos correctamente', async () => {
    expect(repository).toBeDefined();
  });

  it('debe guardar y recuperar un proyecto por id', async () => {
    await repository.save(mockProject);
    const retrieved = await repository.getById('proj-1');

    expect(retrieved).not.toBeNull();
    expect(retrieved?.id).toBe('proj-1');
    expect(retrieved?.name).toBe('Mi Primera Presentación');
    expect(retrieved?.slides).toHaveLength(2);
    expect(retrieved?.slides[0].title).toBe('Bienvenidos a WebSlides');
  });

  it('debe retornar null cuando un proyecto no existe', async () => {
    const retrieved = await repository.getById('non-existent');
    expect(retrieved).toBeNull();
  });

  it('debe listar todos los proyectos guardados', async () => {
    const project2: Project = {
      id: 'proj-2',
      name: 'Segunda Presentación',
      slides: []
    };

    await repository.save(mockProject);
    await repository.save(project2);

    const allProjects = await repository.getAll();
    expect(allProjects).toHaveLength(2);
    const ids = allProjects.map((p) => p.id);
    expect(ids).toContain('proj-1');
    expect(ids).toContain('proj-2');
  });

  it('debe actualizar un proyecto existente', async () => {
    await repository.save(mockProject);

    const updatedProject: Project = {
      ...mockProject,
      name: 'Nombre Actualizado'
    };
    await repository.save(updatedProject);

    const retrieved = await repository.getById('proj-1');
    expect(retrieved?.name).toBe('Nombre Actualizado');
  });

  it('debe eliminar un proyecto existente', async () => {
    await repository.save(mockProject);
    await repository.delete('proj-1');

    const retrieved = await repository.getById('proj-1');
    expect(retrieved).toBeNull();

    const all = await repository.getAll();
    expect(all).toHaveLength(0);
  });
});
