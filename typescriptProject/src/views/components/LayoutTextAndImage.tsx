import React, { useState } from 'react';

interface LayoutTextAndImageProps {
  title: string;
  content?: string;
  imageUrl?: string;
}

export const LayoutTextAndImage: React.FC<LayoutTextAndImageProps> = ({
  title,
  content,
  imageUrl
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="flex flex-col h-full w-full max-w-5xl mx-auto px-4 justify-center">
      <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-zinc-900 mb-6 border-l-4 border-zinc-700 pl-4">
        {title || 'Título de Sección'}
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center flex-1 max-h-[60vh] overflow-hidden">
        {/* Lado Texto */}
        <div className="text-sm md:text-base text-zinc-700 leading-relaxed font-sans overflow-y-auto max-h-full pr-2 whitespace-pre-line">
          {content || 'Escribe los detalles complementarios que acompañan a esta imagen o gráfico...'}
        </div>

        {/* Lado Imagen */}
        <div className="w-full h-full flex items-center justify-center max-h-[50vh] overflow-hidden rounded-lg border border-zinc-300 bg-white shadow-sm p-2">
          {imageUrl && !imgError ? (
            <img
              src={imageUrl}
              alt={title}
              onError={() => setImgError(true)}
              className="w-full h-full object-contain rounded"
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-zinc-400 p-6">
              <svg
                className="w-12 h-12 mb-2 stroke-current stroke-1"
                fill="none"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <p className="text-xs font-mono text-zinc-500">
                {imgError ? 'Error al cargar imagen' : 'Sin imagen configurada'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
