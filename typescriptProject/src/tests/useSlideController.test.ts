import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useSlideController } from '../controllers/useSlideController';
import type { IProjectRepository } from '../models/ports/IProjectRepository';
import type { Project } from '../models/Project';

class MockRepository implements IProjectRepository {
  public projects: Map<string, Project> = new Map();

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

describe('useSlideController (TDD)', () => {
  let mockRepo: MockRepository;
  let sampleProject: Project;
  let targetProject: Project;
  let onUpdateProjectMock: any;

  beforeEach(() => {
    mockRepo = new MockRepository();
    sampleProject = {
      id: 'p-1',
      name: 'Presentación Origen',
      slides: [
        {
          id: 's-1',
          type: 'title',
          title: 'Portada Inicial'
        },
        {
          id: 's-2',
          type: 'content',
          layout: 'text-only',
          title: 'Slide Dos',
          content: 'Texto descriptivo'
        }
      ]
    };

    targetProject = {
      id: 'p-2',
      name: 'Presentación Destino',
      slides: [
        {
          id: 's-target-1',
          type: 'title',
          title: 'Portada Destino'
        }
      ]
    };

    mockRepo.save(sampleProject);
    mockRepo.save(targetProject);
    onUpdateProjectMock = vi.fn(async (p: Project) => {
      sampleProject = p;
      await mockRepo.save(p);
    });
  });

  it('debe iniciar en el primer slide por defecto', () => {
    const { result } = renderHook(() =>
      useSlideController({
        project: sampleProject,
        onUpdateProject: onUpdateProjectMock,
        repository: mockRepo
      })
    );

    expect(result.current.currentSlideIndex).toBe(0);
    expect(result.current.currentSlide?.id).toBe('s-1');
  });

  it('debe navegar hacia adelante y hacia atrás entre slides', () => {
    const { result } = renderHook(() =>
      useSlideController({
        project: sampleProject,
        onUpdateProject: onUpdateProjectMock,
        repository: mockRepo
      })
    );

    act(() => {
      result.current.nextSlide();
    });
    expect(result.current.currentSlideIndex).toBe(1);
    expect(result.current.currentSlide?.id).toBe('s-2');

    // No debe sobrepasar el límite superior
    act(() => {
      result.current.nextSlide();
    });
    expect(result.current.currentSlideIndex).toBe(1);

    act(() => {
      result.current.previousSlide();
    });
    expect(result.current.currentSlideIndex).toBe(0);

    // No debe bajar de 0
    act(() => {
      result.current.previousSlide();
    });
    expect(result.current.currentSlideIndex).toBe(0);
  });

  it('debe agregar un nuevo slide y seleccionarlo', async () => {
    const { result } = renderHook(() =>
      useSlideController({
        project: sampleProject,
        onUpdateProject: onUpdateProjectMock,
        repository: mockRepo
      })
    );

    await act(async () => {
      await result.current.addSlide('content', 'text-and-image');
    });

    expect(onUpdateProjectMock).toHaveBeenCalled();
    const updated = onUpdateProjectMock.mock.calls[0][0] as Project;
    expect(updated.slides).toHaveLength(3);
    expect(updated.slides[2].type).toBe('content');
    expect(updated.slides[2].layout).toBe('text-and-image');
  });

  it('debe actualizar el contenido del slide activo', async () => {
    const { result } = renderHook(() =>
      useSlideController({
        project: sampleProject,
        onUpdateProject: onUpdateProjectMock,
        repository: mockRepo
      })
    );

    await act(async () => {
      await result.current.updateCurrentSlide({ title: 'Título Modificado' });
    });

    expect(onUpdateProjectMock).toHaveBeenCalled();
    const updated = onUpdateProjectMock.mock.calls[0][0] as Project;
    expect(updated.slides[0].title).toBe('Título Modificado');
  });

  it('debe eliminar un slide existente', async () => {
    const { result } = renderHook(() =>
      useSlideController({
        project: sampleProject,
        onUpdateProject: onUpdateProjectMock,
        repository: mockRepo
      })
    );

    await act(async () => {
      await result.current.deleteSlide('s-2');
    });

    expect(onUpdateProjectMock).toHaveBeenCalled();
    const updated = onUpdateProjectMock.mock.calls[0][0] as Project;
    expect(updated.slides).toHaveLength(1);
    expect(updated.slides[0].id).toBe('s-1');
  });

  it('debe copiar un slide a otro proyecto (HU-04 Tarea 4.1)', async () => {
    const { result } = renderHook(() =>
      useSlideController({
        project: sampleProject,
        onUpdateProject: onUpdateProjectMock,
        repository: mockRepo
      })
    );

    await act(async () => {
      await result.current.copySlideToProject('s-2', 'p-2');
    });

    // En el proyecto original sigue existiendo
    expect(sampleProject.slides).toHaveLength(2);

    // En el proyecto destino ahora hay 2 slides
    const targetInRepo = await mockRepo.getById('p-2');
    expect(targetInRepo?.slides).toHaveLength(2);
    expect(targetInRepo?.slides[1].title).toBe('Slide Dos');
    expect(targetInRepo?.slides[1].content).toBe('Texto descriptivo');
    // Debe tener un id generado nuevo para no colisionar
    expect(targetInRepo?.slides[1].id).not.toBe('s-2');
  });

  it('debe mover un slide a otro proyecto (HU-04 Tarea 4.1)', async () => {
    const { result } = renderHook(() =>
      useSlideController({
        project: sampleProject,
        onUpdateProject: onUpdateProjectMock,
        repository: mockRepo
      })
    );

    await act(async () => {
      await result.current.moveSlideToProject('s-2', 'p-2');
    });

    // En el proyecto original ya no debe existir
    expect(onUpdateProjectMock).toHaveBeenCalled();
    const updatedSample = onUpdateProjectMock.mock.calls[0][0] as Project;
    expect(updatedSample.slides).toHaveLength(1);
    expect(updatedSample.slides.find((s) => s.id === 's-2')).toBeUndefined();

    // En el proyecto destino debe haberse agregado
    const targetInRepo = await mockRepo.getById('p-2');
    expect(targetInRepo?.slides).toHaveLength(2);
    expect(targetInRepo?.slides[1].title).toBe('Slide Dos');
  });
});
