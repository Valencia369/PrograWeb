import React from 'react';

interface LayoutTextOnlyProps {
  title: string;
  content?: string;
}

export const LayoutTextOnly: React.FC<LayoutTextOnlyProps> = ({ title, content }) => {
  return (
    <div className="flex flex-col justify-center h-full max-w-3xl mx-auto w-full px-4">
      <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-zinc-900 mb-6 border-l-4 border-zinc-700 pl-4">
        {title || 'Título de la Diapositiva'}
      </h2>
      <div className="text-base md:text-lg text-zinc-700 leading-relaxed font-sans whitespace-pre-line pl-5">
        {content || 'Escribe aquí el contenido o puntos clave de la presentación...'}
      </div>
    </div>
  );
};
