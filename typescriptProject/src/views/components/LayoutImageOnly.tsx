import React, { useState } from 'react';

interface LayoutImageOnlyProps {
  title: string;
  imageUrl?: string;
}

export const LayoutImageOnly: React.FC<LayoutImageOnlyProps> = ({ title, imageUrl }) => {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="flex flex-col h-full w-full max-w-4xl mx-auto px-4 justify-center items-center">
      <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-zinc-900 mb-4 text-center">
        {title || 'Título de la Imagen'}
      </h2>
      <div className="flex-1 w-full flex items-center justify-center max-h-[60vh] overflow-hidden rounded-lg border border-zinc-300 bg-white shadow-sm p-2">
        {imageUrl && !imgError ? (
          <img
            src={imageUrl}
            alt={title}
            onError={() => setImgError(true)}
            className="w-full h-full object-contain rounded"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-zinc-400 p-8">
            <svg
              className="w-16 h-16 mb-2 stroke-current stroke-1"
              fill="none"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <p className="text-sm font-mono text-zinc-500">
              {imgError ? 'Error al cargar imagen' : 'Sin URL de imagen'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
