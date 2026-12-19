import React from 'react';

interface HeaderFooterProps {
  author?: string;
  topic?: string;
  slideNumber?: number;
  totalSlides?: number;
  date?: string;
  children: React.ReactNode;
}

export const HeaderFooter: React.FC<HeaderFooterProps> = ({
  author,
  topic,
  slideNumber,
  totalSlides,
  date,
  children
}) => {
  return (
    <div className="flex flex-col justify-between h-full w-full p-8 md:p-12 relative select-none">
      {/* Header exclusivo de slides de desarrollo */}
      <header className="flex justify-between items-center pb-4 mb-4 border-b border-zinc-300/80 text-xs tracking-wider uppercase text-zinc-500 font-mono">
        <div className="flex items-center space-x-2">
          <span className="inline-block w-2 h-2 rounded-full bg-zinc-400"></span>
          <span className="font-semibold text-zinc-700">{topic || 'Sin Tópico'}</span>
        </div>
        <div>
          <span>{author || 'Autor'}</span>
        </div>
      </header>

      {/* Cuerpo principal del layout */}
      <main className="flex-1 flex flex-col justify-center overflow-hidden my-auto">
        {children}
      </main>

      {/* Footer exclusivo de slides de desarrollo */}
      <footer className="flex justify-between items-center pt-4 mt-4 border-t border-zinc-300/80 text-xs font-mono text-zinc-500">
        <div>
          <span>{date || new Date().toISOString().split('T')[0]}</span>
        </div>
        <div className="bg-zinc-200/80 text-zinc-700 px-2 py-0.5 rounded text-[11px] font-semibold">
          Slide {slideNumber || 1} {totalSlides ? `/ ${totalSlides}` : ''}
        </div>
      </footer>
    </div>
  );
};
