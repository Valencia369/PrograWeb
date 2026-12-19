import React from 'react';
import type { Slide } from '../../models/Slide';
import { HeaderFooter } from './HeaderFooter';
import { LayoutTextOnly } from './LayoutTextOnly';
import { LayoutImageOnly } from './LayoutImageOnly';
import { LayoutTextAndImage } from './LayoutTextAndImage';

interface SlideRendererProps {
  slide: Slide;
  totalSlides?: number;
}

export const SlideRenderer: React.FC<SlideRendererProps> = ({ slide, totalSlides }) => {
  // 1. Si es slide tipo Portada (title): No lleva HeaderFooter
  if (slide.type === 'title') {
    return (
      <div className="w-full h-full flex flex-col justify-between p-10 md:p-16 bg-slide-sheet text-zinc-900 border border-zinc-300 shadow-xl rounded-xl relative overflow-hidden select-none">
        {/* Decoración sutil de esquina tipo margen de cuaderno */}
        <div className="absolute top-0 left-0 w-32 h-1 bg-zinc-700"></div>
        <div className="absolute top-0 left-0 w-1 h-32 bg-zinc-700"></div>

        <div className="flex justify-between items-center text-xs font-mono uppercase tracking-widest text-zinc-500">
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 bg-zinc-600 rounded-sm"></span>
            {slide.topic || 'Presentación'}
          </span>
          <span className="bg-zinc-200 text-zinc-700 px-2 py-0.5 rounded font-semibold text-[10px]">
            PORTADA
          </span>
        </div>

        <div className="my-auto py-8">
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-zinc-900 mb-4 leading-tight">
            {slide.title || 'Título de la Presentación'}
          </h1>
          {slide.content && (
            <p className="text-lg md:text-xl text-zinc-600 max-w-2xl font-light">
              {slide.content}
            </p>
          )}
        </div>

        <div className="flex justify-between items-end border-t border-zinc-300 pt-6 text-sm font-mono text-zinc-600">
          <div>
            <p className="text-[11px] text-zinc-400 uppercase tracking-wider">Autor</p>
            <p className="font-semibold text-zinc-800">{slide.author || 'Autor no especificado'}</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-zinc-400 uppercase tracking-wider">Fecha</p>
            <p className="text-zinc-700">{slide.date || new Date().toISOString().split('T')[0]}</p>
          </div>
        </div>
      </div>
    );
  }

  // 2. Si es slide tipo Desarrollo (content): Lleva HeaderFooter y layout correspondiente
  const renderContentLayout = () => {
    switch (slide.layout) {
      case 'image-only':
        return <LayoutImageOnly title={slide.title} imageUrl={slide.imageUrl} />;
      case 'text-and-image':
        return (
          <LayoutTextAndImage
            title={slide.title}
            content={slide.content}
            imageUrl={slide.imageUrl}
          />
        );
      case 'text-only':
      default:
        return <LayoutTextOnly title={slide.title} content={slide.content} />;
    }
  };

  return (
    <div className="w-full h-full bg-slide-sheet text-zinc-900 border border-zinc-300 shadow-xl rounded-xl relative overflow-hidden">
      <HeaderFooter
        author={slide.author}
        topic={slide.topic}
        slideNumber={slide.slideNumber}
        totalSlides={totalSlides}
        date={slide.date}
      >
        {renderContentLayout()}
      </HeaderFooter>
    </div>
  );
};
