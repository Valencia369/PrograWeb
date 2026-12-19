import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SlideRenderer } from '../views/components/SlideRenderer';
import type { Slide } from '../models/Slide';

describe('SlideRenderer Component (Fase 3)', () => {
  it('debe renderizar un slide de portada (title) con autor, tópico y sin HeaderFooter estándar', () => {
    const titleSlide: Slide = {
      id: 's-1',
      type: 'title',
      title: 'Gran Título Principal',
      content: 'Subtítulo introductorio',
      author: 'Juan Pérez',
      topic: 'Arquitectura Web',
      date: '2026-11-05'
    };

    render(<SlideRenderer slide={titleSlide} totalSlides={5} />);

    expect(screen.getByText('Gran Título Principal')).toBeInTheDocument();
    expect(screen.getByText('Subtítulo introductorio')).toBeInTheDocument();
    expect(screen.getByText('Juan Pérez')).toBeInTheDocument();
    expect(screen.getByText('PORTADA')).toBeInTheDocument();
  });

  it('debe renderizar un slide de desarrollo con LayoutTextOnly y HeaderFooter', () => {
    const contentSlide: Slide = {
      id: 's-2',
      type: 'content',
      layout: 'text-only',
      title: 'Explicación Detallada',
      content: 'Punto 1: Requerimientos\nPunto 2: Implementación',
      author: 'María López',
      topic: 'Ingeniería',
      slideNumber: 2,
      date: '2026-11-05'
    };

    render(<SlideRenderer slide={contentSlide} totalSlides={5} />);

    expect(screen.getByText('Explicación Detallada')).toBeInTheDocument();
    expect(screen.getByText(/Punto 1: Requerimientos/)).toBeInTheDocument();
    expect(screen.getByText('Slide 2 / 5')).toBeInTheDocument();
    expect(screen.getByText('María López')).toBeInTheDocument();
  });

  it('debe renderizar un slide de desarrollo con LayoutImageOnly', () => {
    const imageSlide: Slide = {
      id: 's-3',
      type: 'content',
      layout: 'image-only',
      title: 'Diagrama del Sistema',
      imageUrl: 'https://example.com/diagram.png',
      slideNumber: 3
    };

    render(<SlideRenderer slide={imageSlide} totalSlides={5} />);

    expect(screen.getByText('Diagrama del Sistema')).toBeInTheDocument();
    const img = screen.getByRole('img');
    expect(img).toHaveAttribute('src', 'https://example.com/diagram.png');
  });

  it('debe renderizar un slide de desarrollo con LayoutTextAndImage', () => {
    const mixedSlide: Slide = {
      id: 's-4',
      type: 'content',
      layout: 'text-and-image',
      title: 'Texto e Imagen Conjuntos',
      content: 'Descripción complementaria de la figura.',
      imageUrl: 'https://example.com/photo.png',
      slideNumber: 4
    };

    render(<SlideRenderer slide={mixedSlide} totalSlides={5} />);

    expect(screen.getByText('Texto e Imagen Conjuntos')).toBeInTheDocument();
    expect(screen.getByText('Descripción complementaria de la figura.')).toBeInTheDocument();
    const img = screen.getByRole('img');
    expect(img).toHaveAttribute('src', 'https://example.com/photo.png');
  });
});
