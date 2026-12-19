import React, { useEffect } from 'react';
import type { Slide } from '../../models/Slide';
import { SlideRenderer } from '../components/SlideRenderer';

interface PresentationViewProps {
  slides: Slide[];
  currentIndex: number;
  onNext: () => void;
  onPrevious: () => void;
  onExit: () => void;
  onGoToSlide: (index: number) => void;
}

export const PresentationView: React.FC<PresentationViewProps> = ({
  slides,
  currentIndex,
  onNext,
  onPrevious,
  onExit,
  onGoToSlide
}) => {
  const currentSlide = slides[currentIndex];

  // Atajos de teclado para navegación (flechas izquierda/derecha y escape)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        onNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        onPrevious();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onExit();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onNext, onPrevious, onExit]);

  if (!currentSlide) {
    return (
      <div className="fixed inset-0 bg-zinc-950 flex flex-col items-center justify-center text-zinc-400">
        <p>No hay diapositivas para mostrar.</p>
        <button
          onClick={onExit}
          className="mt-4 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded text-sm font-mono"
        >
          Volver al Editor
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-zinc-950 flex flex-col items-center justify-center z-50 select-none overflow-hidden">
      {/* Barra de control superior minimalista (desvanecible) */}
      <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-20 opacity-40 hover:opacity-100 transition-opacity bg-gradient-to-b from-black/80 to-transparent text-zinc-400 text-xs font-mono">
        <div className="flex items-center space-x-3">
          <span className="bg-zinc-800 px-2.5 py-1 rounded text-zinc-300 font-bold tracking-wider">
            MODO PRESENTACIÓN
          </span>
          <span className="text-zinc-500">
            Slide {currentIndex + 1} de {slides.length}
          </span>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-[11px] text-zinc-500 mr-2">Use flechas [← / →] o [ESC]</span>
          <button
            onClick={onExit}
            className="px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded text-xs transition"
          >
            Salir (ESC)
          </button>
        </div>
      </div>

      {/* Contenedor de la diapositiva en formato 16:9 */}
      <div className="w-[94vw] max-w-[1400px] aspect-[16/9] max-h-[88vh] flex items-center justify-center relative shadow-2xl">
        <SlideRenderer slide={currentSlide} totalSlides={slides.length} />
      </div>

      {/* Barra de navegación inferior flotante */}
      <div className="absolute bottom-4 z-20 flex items-center space-x-4 bg-zinc-900/90 border border-zinc-800 backdrop-blur px-4 py-2 rounded-full shadow-lg opacity-40 hover:opacity-100 transition-opacity">
        <button
          onClick={onPrevious}
          disabled={currentIndex === 0}
          className="text-zinc-400 hover:text-white disabled:text-zinc-700 transition"
          title="Diapositiva anterior"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <div className="flex space-x-1.5 overflow-x-auto max-w-[300px] py-1">
          {slides.map((_, idx) => (
            <button
              key={idx}
              onClick={() => onGoToSlide(idx)}
              className={`w-2.5 h-2.5 rounded-full transition-all ${
                idx === currentIndex
                  ? 'bg-zinc-300 w-5'
                  : 'bg-zinc-700 hover:bg-zinc-500'
              }`}
              title={`Ir al slide ${idx + 1}`}
            />
          ))}
        </div>

        <button
          onClick={onNext}
          disabled={currentIndex === slides.length - 1}
          className="text-zinc-400 hover:text-white disabled:text-zinc-700 transition"
          title="Diapositiva siguiente"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
};
