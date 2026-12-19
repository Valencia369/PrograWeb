import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import type { IProjectRepository } from '../models/ports/IProjectRepository';
import { IndexedDbProjectRepository } from '../infrastructure/IndexedDbProjectRepository';
import type { Project } from '../models/Project';
import type { Slide } from '../models/Slide';

export function useProjectController(repo?: IProjectRepository) {
  const repository = useMemo(() => repo ?? new IndexedDbProjectRepository(), [repo]);

  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [initialized, setInitialized] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const saveChainRef = useRef<Promise<void>>(Promise.resolve());
  const latestPendingRef = useRef<Map<string, Project>>(new Map());

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await repository.init();
      const list = await repository.getAll();
      setProjects(list);
      return list;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error desconocido al cargar proyectos';
      setError(msg);
      return [];
    } finally {
      setLoading(false);
      setInitialized(true);
    }
  }, [repository]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const createProject = useCallback(
    async (name: string, initialSlideTitle = 'Título de la Presentación'): Promise<Project> => {
      setLoading(true);
      setError(null);
      try {
        const initialSlide: Slide = {
          id: `slide_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          type: 'title',
          title: initialSlideTitle,
          author: 'Autor',
          topic: 'Tema principal',
          date: new Date().toISOString().split('T')[0]
        };

        const newProject: Project = {
          id: `proj_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          name,
          slides: [initialSlide],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };

        await repository.save(newProject);
        setProjects((prev) => [...prev, newProject]);
        setActiveProject(newProject);
        return newProject;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Error al crear proyecto';
        setError(msg);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [repository]
  );

  const selectProject = useCallback(
    async (id: string) => {
      const found = projects.find((p) => p.id === id);
      if (found) {
        setActiveProject(found);
        return;
      }
      try {
        const fromRepo = await repository.getById(id);
        if (fromRepo) {
          setActiveProject(fromRepo);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Error al seleccionar proyecto';
        setError(msg);
      }
    },
    [projects, repository]
  );

  const deleteProject = useCallback(
    async (id: string) => {
      setLoading(true);
      setError(null);
      latestPendingRef.current.delete(id);
      try {
        await saveChainRef.current;
        await repository.delete(id);
        setProjects((prev) => prev.filter((p) => p.id !== id));
        setActiveProject((current) => (current?.id === id ? null : current));
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Error al eliminar proyecto';
        setError(msg);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [repository]
  );

  const updateProject = useCallback(
    async (project: Project) => {
      setError(null);
      const updated: Project = {
        ...project,
        updatedAt: new Date().toISOString()
      };

      // Actualización optimista inmediata para que escribir no tenga lag ni pierda letras
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setActiveProject((current) => (current?.id === updated.id ? updated : current));

      // Guardar la última versión pendiente y serializar las peticiones HTTP en orden
      latestPendingRef.current.set(updated.id, updated);

      const persistTask = saveChainRef.current.then(async () => {
        const toSave = latestPendingRef.current.get(updated.id);
        if (!toSave) return;
        latestPendingRef.current.delete(updated.id);
        await repository.save(toSave);
      });

      saveChainRef.current = persistTask.catch(() => {});

      try {
        await persistTask;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Error al actualizar proyecto';
        setError(msg);
        throw err;
      }
    },
    [repository]
  );

  return {
    projects,
    activeProject,
    setActiveProject,
    loading,
    initialized,
    error,
    loadProjects,
    createProject,
    selectProject,
    deleteProject,
    updateProject
  };
}
