import { useState, useCallback, useMemo } from 'react';
import type { Project } from '../models/Project';
import type { Slide, SlideType, SlideLayout } from '../models/Slide';
import type { IProjectRepository } from '../models/ports/IProjectRepository';
import { IndexedDbProjectRepository } from '../infrastructure/IndexedDbProjectRepository';

interface UseSlideControllerOptions {
  project: Project | null;
  onUpdateProject?: (project: Project) => Promise<void> | void;
  repository?: IProjectRepository;
}

export function useSlideController({
  project,
  onUpdateProject,
  repository: injectedRepo
}: UseSlideControllerOptions) {
  const repository = useMemo(() => injectedRepo ?? new IndexedDbProjectRepository(), [injectedRepo]);
  const [currentSlideIndex, setCurrentSlideIndex] = useState<number>(0);

  const slides = useMemo(() => project?.slides ?? [], [project?.slides]);

  // Asegurar que el índice esté dentro del rango válido
  const validIndex = useMemo(() => {
    if (slides.length === 0) return 0;
    if (currentSlideIndex >= slides.length) return slides.length - 1;
    if (currentSlideIndex < 0) return 0;
    return currentSlideIndex;
  }, [slides.length, currentSlideIndex]);

  const currentSlide: Slide | null = useMemo(() => {
    return slides[validIndex] ?? null;
  }, [slides, validIndex]);

  const goToSlide = useCallback(
    (index: number) => {
      if (index >= 0 && index < slides.length) {
        setCurrentSlideIndex(index);
      }
    },
    [slides.length]
  );

  const nextSlide = useCallback(() => {
    if (validIndex < slides.length - 1) {
      setCurrentSlideIndex(validIndex + 1);
    }
  }, [validIndex, slides.length]);

  const previousSlide = useCallback(() => {
    if (validIndex > 0) {
      setCurrentSlideIndex(validIndex - 1);
    }
  }, [validIndex]);

  const addSlide = useCallback(
    async (type: SlideType = 'content', layout: SlideLayout = 'text-only') => {
      if (!project) return;

      const newSlide: Slide = {
        id: `slide_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        type,
        layout: type === 'content' ? layout : undefined,
        title: type === 'title' ? 'Nueva Portada' : 'Nuevo Slide de Desarrollo',
        content: type === 'content' ? 'Texto descriptivo...' : undefined,
        slideNumber: slides.length + 1,
        author: project.slides[0]?.author || 'Autor',
        topic: project.slides[0]?.topic || project.name,
        date: new Date().toISOString().split('T')[0]
      };

      const updatedSlides = [...project.slides, newSlide];
      const updatedProject: Project = {
        ...project,
        slides: updatedSlides,
        updatedAt: new Date().toISOString()
      };

      if (onUpdateProject) {
        await onUpdateProject(updatedProject);
      }
      setCurrentSlideIndex(updatedSlides.length - 1);
      return newSlide;
    },
    [project, slides.length, onUpdateProject]
  );

  const updateCurrentSlide = useCallback(
    async (updates: Partial<Slide>) => {
      if (!project || !currentSlide) return;

      const updatedSlides = project.slides.map((s, index) =>
        index === validIndex ? { ...s, ...updates } : s
      );

      const updatedProject: Project = {
        ...project,
        slides: updatedSlides,
        updatedAt: new Date().toISOString()
      };

      if (onUpdateProject) {
        await onUpdateProject(updatedProject);
      }
    },
    [project, currentSlide, validIndex, onUpdateProject]
  );

  const deleteSlide = useCallback(
    async (slideId: string) => {
      if (!project) return;
      if (project.slides.length <= 1) {
        // Al menos debe quedar un slide
        return;
      }

      const updatedSlides = project.slides.filter((s) => s.id !== slideId);
      const updatedProject: Project = {
        ...project,
        slides: updatedSlides,
        updatedAt: new Date().toISOString()
      };

      if (onUpdateProject) {
        await onUpdateProject(updatedProject);
      }

      if (validIndex >= updatedSlides.length) {
        setCurrentSlideIndex(Math.max(0, updatedSlides.length - 1));
      }
    },
    [project, validIndex, onUpdateProject]
  );

  const copySlideToProject = useCallback(
    async (slideId: string, targetProjectId: string) => {
      if (!project) throw new Error('No hay proyecto activo');
      const slideToCopy = project.slides.find((s) => s.id === slideId);
      if (!slideToCopy) throw new Error(`Slide ${slideId} no encontrado en el proyecto actual`);

      const targetProject = await repository.getById(targetProjectId);
      if (!targetProject) throw new Error(`Proyecto destino ${targetProjectId} no encontrado`);

      const clonedSlide: Slide = {
        ...slideToCopy,
        id: `slide_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        slideNumber: targetProject.slides.length + 1
      };

      const updatedTargetProject: Project = {
        ...targetProject,
        slides: [...targetProject.slides, clonedSlide],
        updatedAt: new Date().toISOString()
      };

      await repository.save(updatedTargetProject);
      return clonedSlide;
    },
    [project, repository]
  );

  const moveSlideToProject = useCallback(
    async (slideId: string, targetProjectId: string) => {
      if (!project) throw new Error('No hay proyecto activo');

      // Copiar primero al proyecto destino
      await copySlideToProject(slideId, targetProjectId);

      // Eliminar del proyecto actual
      const updatedSlides = project.slides.filter((s) => s.id !== slideId);
      const updatedProject: Project = {
        ...project,
        slides: updatedSlides,
        updatedAt: new Date().toISOString()
      };

      if (onUpdateProject) {
        await onUpdateProject(updatedProject);
      }

      if (validIndex >= updatedSlides.length) {
        setCurrentSlideIndex(Math.max(0, updatedSlides.length - 1));
      }
    },
    [project, copySlideToProject, onUpdateProject, validIndex]
  );

  return {
    currentSlideIndex: validIndex,
    currentSlide,
    goToSlide,
    nextSlide,
    previousSlide,
    addSlide,
    updateCurrentSlide,
    deleteSlide,
    copySlideToProject,
    moveSlideToProject
  };
}
