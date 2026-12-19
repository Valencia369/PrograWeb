import React, { useState } from 'react';
import type { Project } from '../../models/Project';
import type { Slide, SlideType, SlideLayout } from '../../models/Slide';
import { SlideRenderer } from '../components/SlideRenderer';

interface EditorViewProps {
  projects: Project[];
  activeProject: Project | null;
  currentSlide: Slide | null;
  currentSlideIndex: number;
  username?: string;
  onLogout?: () => void;
  onSelectProject: (id: string) => void;
  onCreateProject: (name: string) => Promise<Project>;
  onDeleteProject: (id: string) => void;
  onUpdateProjectName: (newName: string) => void;
  onAddSlide: (type: SlideType, layout?: SlideLayout) => void;
  onUpdateSlide: (updates: Partial<Slide>) => void;
  onDeleteSlide: (slideId: string) => void;
  onGoToSlide: (index: number) => void;
  onNextSlide: () => void;
  onPreviousSlide: () => void;
  onEnterPresentation: () => void;
  onCopySlideToProject: (slideId: string, targetProjectId: string) => Promise<any>;
  onMoveSlideToProject: (slideId: string, targetProjectId: string) => Promise<any>;
  onExportHtml?: () => Promise<void> | void;
  onExportPdf?: () => Promise<void> | void;
  onExportPptx?: () => Promise<void> | void;
  onExportOdp?: () => Promise<void> | void;
}

export const EditorView: React.FC<EditorViewProps> = ({
  projects,
  activeProject,
  currentSlide,
  currentSlideIndex,
  username,
  onLogout,
  onSelectProject,
  onCreateProject,
  onDeleteProject,
  onUpdateProjectName,
  onAddSlide,
  onUpdateSlide,
  onDeleteSlide,
  onGoToSlide,
  onNextSlide,
  onPreviousSlide,
  onEnterPresentation,
  onCopySlideToProject,
  onMoveSlideToProject,
  onExportHtml,
  onExportPdf,
  onExportPptx,
  onExportOdp
}) => {
  const [newProjectModal, setNewProjectModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [targetProjectId, setTargetProjectId] = useState<string>('');
  const [transferMessage, setTransferMessage] = useState<string | null>(null);
  const [isEditingProjectName, setIsEditingProjectName] = useState(false);
  const [projectNameInput, setProjectNameInput] = useState(activeProject?.name || '');
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exportToast, setExportToast] = useState<string | null>(null);

  // Proyectos destino disponibles para transferir (excluyendo el actual)
  const otherProjects = projects.filter((p) => p.id !== activeProject?.id);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    await onCreateProject(newProjectName.trim());
    setNewProjectName('');
    setNewProjectModal(false);
  };

  const handleCopySlide = async () => {
    if (!currentSlide || !targetProjectId) return;
    try {
      await onCopySlideToProject(currentSlide.id, targetProjectId);
      setTransferMessage('¡Slide copiado con éxito!');
      setTimeout(() => setTransferMessage(null), 3000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al copiar';
      setTransferMessage(`Error: ${msg}`);
      setTimeout(() => setTransferMessage(null), 3000);
    }
  };

  const handleMoveSlide = async () => {
    if (!currentSlide || !targetProjectId) return;
    try {
      await onMoveSlideToProject(currentSlide.id, targetProjectId);
      setTransferMessage('¡Slide movido con éxito!');
      setTimeout(() => setTransferMessage(null), 3000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al mover';
      setTransferMessage(`Error: ${msg}`);
      setTimeout(() => setTransferMessage(null), 3000);
    }
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-zinc-950 text-zinc-300 font-sans select-none overflow-hidden">
      {/* 1. BARRA SUPERIOR / HEADER TIPO TOOLBAR PROFESIONAL */}
      <header className="h-12 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between px-4 z-20">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <span className="w-5 h-5 rounded bg-zinc-700 flex items-center justify-center text-[10px] font-bold text-white font-mono shadow-inner">
              WS
            </span>
            <span className="font-semibold text-sm tracking-tight text-zinc-100">
              WebSlides Studio
            </span>
          </div>

          <div className="h-4 w-px bg-zinc-800"></div>

          {/* Selector de Proyecto Activo */}
          <div className="flex items-center space-x-2 text-xs">
            <label className="text-zinc-500 font-mono text-[11px]">PROYECTO:</label>
            <select
              value={activeProject?.id || ''}
              onChange={(e) => onSelectProject(e.target.value)}
              className="bg-zinc-800 text-zinc-200 border border-zinc-700 rounded px-2.5 py-1 text-xs focus:outline-none focus:border-zinc-500"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            {activeProject && (
              <>
                {isEditingProjectName ? (
                  <input
                    type="text"
                    value={projectNameInput}
                    onChange={(e) => setProjectNameInput(e.target.value)}
                    onBlur={() => {
                      if (projectNameInput.trim()) onUpdateProjectName(projectNameInput.trim());
                      setIsEditingProjectName(false);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        if (projectNameInput.trim()) onUpdateProjectName(projectNameInput.trim());
                        setIsEditingProjectName(false);
                      }
                    }}
                    autoFocus
                    className="bg-zinc-950 text-zinc-100 border border-zinc-600 rounded px-2 py-0.5 text-xs font-mono"
                  />
                ) : (
                  <button
                    onClick={() => {
                      setProjectNameInput(activeProject.name);
                      setIsEditingProjectName(true);
                    }}
                    title="Renombrar proyecto"
                    className="text-zinc-500 hover:text-zinc-300 transition text-[11px]"
                  >
                    ✎
                  </button>
                )}

                <button
                  onClick={() => {
                    if (confirm(`¿Eliminar proyecto "${activeProject.name}"?`)) {
                      onDeleteProject(activeProject.id);
                    }
                  }}
                  title="Eliminar proyecto"
                  className="text-zinc-600 hover:text-red-400 transition text-xs ml-1"
                >
                  ✕
                </button>
              </>
            )}

            <button
              onClick={() => setNewProjectModal(true)}
              className="text-xs bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 px-2.5 py-1 rounded transition"
            >
              + Nuevo
            </button>
          </div>
        </div>

        {/* Acciones del lado derecho: Exportar y Presentar */}
        <div className="flex items-center space-x-2 relative">
          {/* Menú de Exportación (HU-05) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setExportMenuOpen((prev) => !prev)}
              className="flex items-center space-x-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 font-medium px-3 py-1 rounded text-xs transition"
              title="Opciones de exportación (HTML, PDF, PowerPoint, LibreOffice)"
            >
              <span>Exportar</span>
              <span className="text-[10px] text-zinc-400">▼</span>
            </button>

            {exportMenuOpen && (
              <div
                className="absolute right-0 mt-1.5 w-52 bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl py-1.5 z-50 text-xs"
                onClick={() => setExportMenuOpen(false)}
              >
                <div className="px-3 py-1 text-[10px] font-mono text-zinc-500 uppercase tracking-wider border-b border-zinc-800">
                  Formatos de Exportación (HU-05)
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (onExportHtml) {
                      await onExportHtml();
                      setExportToast('¡Archivo .html generado con éxito!');
                      setTimeout(() => setExportToast(null), 3000);
                    }
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between transition"
                >
                  <span>📄 HTML Autónomo</span>
                  <span className="text-[10px] text-zinc-400 font-mono">.html</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (onExportPdf) {
                      await onExportPdf();
                    }
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between transition"
                >
                  <span>🖨️ Imprimir / PDF</span>
                  <span className="text-[10px] text-zinc-400 font-mono">.pdf</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (onExportPptx) {
                      try {
                        await onExportPptx();
                        setExportToast('¡Archivo .pptx generado con éxito!');
                        setTimeout(() => setExportToast(null), 3000);
                      } catch (err: unknown) {
                        const msg = err instanceof Error ? err.message : 'Error al exportar a PowerPoint';
                        setExportToast(msg);
                        setTimeout(() => setExportToast(null), 4000);
                      }
                    }
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 text-zinc-200 flex items-center justify-between transition"
                >
                  <span>📊 PowerPoint</span>
                  <span className="text-[10px] text-zinc-400 font-mono">.pptx</span>
                </button>
                
              </div>
            )}
          </div>

          <button
            onClick={onEnterPresentation}
            className="flex items-center space-x-1.5 bg-zinc-200 hover:bg-white text-zinc-900 font-medium px-3.5 py-1 rounded text-xs transition shadow-sm"
          >
            <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
            <span>Presentar (F5)</span>
          </button>

          {onLogout && (
            <div className="flex items-center space-x-2 pl-2 border-l border-zinc-800">
              {username && (
                <span className="text-[11px] font-mono text-zinc-400">{username}</span>
              )}
              <button
                type="button"
                onClick={onLogout}
                className="text-xs bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 px-2.5 py-1 rounded transition"
              >
                Salir
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Notificación flotante de exportación / stub */}
      {exportToast && (
        <div className="fixed top-14 right-4 z-50 bg-zinc-900 border border-zinc-700 text-zinc-200 text-xs px-4 py-2 rounded-lg shadow-2xl flex items-center space-x-2 animate-bounce">
          <span>ℹ️</span>
          <span>{exportToast}</span>
        </div>
      )}

      {/* 2. ÁREA DE TRABAJO (3 COLUMNAS: THUMBNAILS | CANVAS CUADRICULADO | INSPECTOR) */}
      <div className="flex flex-1 overflow-hidden">
        {/* PANEL IZQUIERDO: MINIATURAS DE SLIDES */}
        <aside className="w-56 bg-zinc-900/95 border-r border-zinc-800 flex flex-col justify-between shrink-0">
          <div className="p-3 border-b border-zinc-800/80 flex justify-between items-center text-xs font-mono text-zinc-400 uppercase tracking-wider">
            <span>Diapositivas ({activeProject?.slides.length || 0})</span>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-x-0 space-y-3">
            {activeProject?.slides.map((s, idx) => (
              <div
                key={s.id}
                onClick={() => onGoToSlide(idx)}
                className={`group relative p-2 rounded-lg border transition-all cursor-pointer ${
                  idx === currentSlideIndex
                    ? 'border-zinc-400 bg-zinc-800/90 shadow-md ring-1 ring-zinc-500'
                    : 'border-zinc-800 hover:border-zinc-700 bg-zinc-900/60'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400 mb-1.5">
                  <span className="font-semibold text-zinc-300">#{idx + 1}</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-zinc-800 border border-zinc-700/60 uppercase">
                    {s.type}
                  </span>
                </div>

                {/* Previsualización en miniatura tipo hoja cuadriculada */}
                <div className="aspect-[16/9] w-full bg-slide-sheet rounded border border-zinc-300 p-2 overflow-hidden text-zinc-800 flex flex-col justify-center pointer-events-none">
                  <p className="font-bold text-[10px] truncate leading-tight">
                    {s.title || 'Sin título'}
                  </p>
                  <p className="text-[8px] text-zinc-600 truncate mt-0.5">
                    {s.type === 'title' ? s.topic : s.content || 'Sin contenido'}
                  </p>
                </div>

                {/* Botón rápido para eliminar slide si hay más de 1 */}
                {(activeProject?.slides.length || 0) > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteSlide(s.id);
                    }}
                    title="Eliminar slide"
                    className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 bg-zinc-950/80 hover:bg-red-600 text-zinc-400 hover:text-white rounded-full w-4 h-4 flex items-center justify-center text-[10px] transition"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Botones para agregar slide */}
          <div className="p-3 border-t border-zinc-800 flex flex-col gap-1.5 bg-zinc-900">
            <button
              onClick={() => onAddSlide('content', 'text-only')}
              className="w-full py-1.5 px-3 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-xs rounded transition flex items-center justify-center gap-1.5"
            >
              <span>+ Slide Desarrollo</span>
            </button>
            <button
              onClick={() => onAddSlide('title')}
              className="w-full py-1 px-3 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 text-[11px] rounded transition"
            >
              + Slide Portada
            </button>
          </div>
        </aside>

        {/* CANVAS CENTRAL CON FONDO CUADRICULADO (ESTILO WORKSPACE / CUADERNO) */}
        <main className="flex-1 flex flex-col items-center justify-between p-6 bg-workspace-grid relative overflow-hidden">
          {/* Barra flotante de navegación rápida sobre el canvas */}
          <div className="flex items-center space-x-3 text-xs font-mono text-zinc-400 bg-zinc-900/80 backdrop-blur border border-zinc-800 px-3 py-1.5 rounded-full shadow-sm">
            <button
              onClick={onPreviousSlide}
              disabled={currentSlideIndex === 0}
              className="hover:text-white disabled:opacity-30 transition px-1"
            >
              ◀ Anterior
            </button>
            <span className="text-zinc-500">|</span>
            <span className="font-semibold text-zinc-200">
              {currentSlideIndex + 1} / {activeProject?.slides.length || 1}
            </span>
            <span className="text-zinc-500">|</span>
            <button
              onClick={onNextSlide}
              disabled={currentSlideIndex >= (activeProject?.slides.length || 1) - 1}
              className="hover:text-white disabled:opacity-30 transition px-1"
            >
              Siguiente ▶
            </button>
          </div>

          {/* El Slide Principal montado en el canvas */}
          <div className="w-full max-w-[960px] aspect-[16/9] max-h-[72vh] my-auto flex items-center justify-center shadow-2xl rounded-xl transition-all">
            {currentSlide ? (
              <SlideRenderer
                slide={currentSlide}
                totalSlides={activeProject?.slides.length || 1}
              />
            ) : (
              <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-lg text-center text-zinc-500">
                Selecciona o crea una diapositiva para comenzar.
              </div>
            )}
          </div>

          {/* Indicador de ayuda */}
          <div className="text-[11px] font-mono text-zinc-600">
            Simulador de boceto y diseño en cuaderno milimetrado
          </div>
        </main>

        {/* PANEL DERECHO: INSPECTOR Y PROPIEDADES (MODO EDICIÓN HU-03 & HU-04) */}
        <aside className="w-80 bg-zinc-900/95 border-l border-zinc-800 flex flex-col overflow-y-auto shrink-0 p-4 space-y-5">
          <div className="border-b border-zinc-800 pb-2 flex justify-between items-center text-xs font-mono text-zinc-400 uppercase tracking-wider">
            <span>Inspector de Diapositiva</span>
            <span className="text-[10px] text-zinc-500">#{currentSlideIndex + 1}</span>
          </div>

          {currentSlide ? (
            <div className="space-y-4 text-xs">
              {/* Selector de Tipo (Portada vs Desarrollo) */}
              <div>
                <label className="block text-[11px] font-mono text-zinc-400 uppercase tracking-wider mb-1">
                  Tipo de Diapositiva
                </label>
                <div className="grid grid-cols-2 gap-1 bg-zinc-950 p-1 rounded border border-zinc-800">
                  <button
                    type="button"
                    onClick={() => onUpdateSlide({ type: 'title' })}
                    className={`py-1 rounded text-center transition ${
                      currentSlide.type === 'title'
                        ? 'bg-zinc-700 text-white font-semibold'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Portada
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSlide({
                        type: 'content',
                        layout: currentSlide.layout || 'text-only'
                      })
                    }
                    className={`py-1 rounded text-center transition ${
                      currentSlide.type === 'content'
                        ? 'bg-zinc-700 text-white font-semibold'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Desarrollo
                  </button>
                </div>
              </div>

              {/* Selector de Layout (Solo si es slide de Desarrollo) */}
              {currentSlide.type === 'content' && (
                <div>
                  <label className="block text-[11px] font-mono text-zinc-400 uppercase tracking-wider mb-1">
                    Diseño / Layout (HU-02)
                  </label>
                  <div className="grid grid-cols-3 gap-1 bg-zinc-950 p-1 rounded border border-zinc-800 text-[11px]">
                    <button
                      type="button"
                      onClick={() => onUpdateSlide({ layout: 'text-only' })}
                      className={`py-1 rounded text-center transition ${
                        currentSlide.layout === 'text-only' || !currentSlide.layout
                          ? 'bg-zinc-700 text-white font-semibold'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      Texto
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateSlide({ layout: 'image-only' })}
                      className={`py-1 rounded text-center transition ${
                        currentSlide.layout === 'image-only'
                          ? 'bg-zinc-700 text-white font-semibold'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      Imagen
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateSlide({ layout: 'text-and-image' })}
                      className={`py-1 rounded text-center transition ${
                        currentSlide.layout === 'text-and-image'
                          ? 'bg-zinc-700 text-white font-semibold'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      Ambos
                    </button>
                  </div>
                </div>
              )}

              {/* Entrada de Título */}
              <div>
                <label className="block text-[11px] font-mono text-zinc-400 uppercase tracking-wider mb-1">
                  Título Principal
                </label>
                <input
                  type="text"
                  value={currentSlide.title || ''}
                  onChange={(e) => onUpdateSlide({ title: e.target.value })}
                  placeholder="Escribe el título..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-1.5 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500"
                />
              </div>

              {/* Entrada de Contenido (si aplica) */}
              {(currentSlide.type === 'title' ||
                currentSlide.layout === 'text-only' ||
                currentSlide.layout === 'text-and-image' ||
                !currentSlide.layout) && (
                <div>
                  <label className="block text-[11px] font-mono text-zinc-400 uppercase tracking-wider mb-1">
                    {currentSlide.type === 'title' ? 'Subtítulo / Bajada' : 'Contenido / Puntos'}
                  </label>
                  <textarea
                    rows={4}
                    value={currentSlide.content || ''}
                    onChange={(e) => onUpdateSlide({ content: e.target.value })}
                    placeholder="Escribe aquí el contenido textual..."
                    className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-1.5 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500 resize-none font-sans"
                  />
                </div>
              )}

              {/* Entrada de URL de Imagen (si aplica) */}
              {currentSlide.type === 'content' &&
                (currentSlide.layout === 'image-only' ||
                  currentSlide.layout === 'text-and-image') && (
                  <div>
                    <label className="block text-[11px] font-mono text-zinc-400 uppercase tracking-wider mb-1">
                      URL de Imagen
                    </label>
                    <input
                      type="url"
                      value={currentSlide.imageUrl || ''}
                      onChange={(e) => onUpdateSlide({ imageUrl: e.target.value })}
                      placeholder="https://ejemplo.com/foto.png"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-1.5 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500 font-mono text-[11px]"
                    />
                  </div>
                )}

              {/* Metadatos (HeaderFooter: autor, tópico, fecha) */}
              <div className="pt-2 border-t border-zinc-800/80 space-y-3">
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block">
                  Metadatos de Cabecera / Pie
                </span>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-zinc-400 mb-0.5">Autor</label>
                    <input
                      type="text"
                      value={currentSlide.author || ''}
                      onChange={(e) => onUpdateSlide({ author: e.target.value })}
                      placeholder="Nombre"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-zinc-200 text-xs focus:outline-none focus:border-zinc-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-zinc-400 mb-0.5">Tópico</label>
                    <input
                      type="text"
                      value={currentSlide.topic || ''}
                      onChange={(e) => onUpdateSlide({ topic: e.target.value })}
                      placeholder="Tópico"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-zinc-200 text-xs focus:outline-none focus:border-zinc-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] text-zinc-400 mb-0.5">Fecha</label>
                  <input
                    type="text"
                    value={currentSlide.date || ''}
                    onChange={(e) => onUpdateSlide({ date: e.target.value })}
                    placeholder="DD/MM/AAAA o AAAA-MM-DD"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-zinc-200 text-xs focus:outline-none focus:border-zinc-500 font-mono"
                  />
                </div>
              </div>

              {/* HU-04: COPIAR O MOVER SLIDE ENTRE PROYECTOS */}
              <div className="pt-3 border-t border-zinc-800 space-y-2">
                <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-wider block">
                  Reorganizar Slide (HU-04)
                </span>

                {otherProjects.length > 0 ? (
                  <div className="space-y-2">
                    <select
                      value={targetProjectId}
                      onChange={(e) => setTargetProjectId(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-200 focus:outline-none focus:border-zinc-500"
                    >
                      <option value="">-- Elegir proyecto destino --</option>
                      {otherProjects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={handleCopySlide}
                        disabled={!targetProjectId}
                        className="py-1 px-2 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-zinc-300 rounded text-[11px] transition"
                      >
                        Copiar aquí
                      </button>
                      <button
                        type="button"
                        onClick={handleMoveSlide}
                        disabled={!targetProjectId}
                        className="py-1 px-2 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-zinc-300 rounded text-[11px] transition"
                      >
                        Mover aquí
                      </button>
                    </div>

                    {transferMessage && (
                      <p className="text-[11px] font-mono text-amber-300 bg-amber-950/40 border border-amber-800/60 p-1.5 rounded text-center">
                        {transferMessage}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-zinc-500 italic">
                    Crea otro proyecto para transferir slides entre presentaciones.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <p className="text-zinc-500 text-xs italic">No hay diapositiva seleccionada.</p>
          )}
        </aside>
      </div>

      {/* MODAL CREAR NUEVO PROYECTO */}
      {newProjectModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleCreateProject}
            className="bg-zinc-900 border border-zinc-700 rounded-xl p-5 w-full max-w-sm shadow-2xl space-y-4"
          >
            <h3 className="font-semibold text-sm text-zinc-100">Crear Nuevo Proyecto</h3>
            <div>
              <label className="block text-[11px] font-mono text-zinc-400 mb-1">
                NOMBRE DE LA PRESENTACIÓN
              </label>
              <input
                type="text"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                placeholder="Ej. Arquitectura de Software"
                autoFocus
                className="w-full bg-zinc-950 border border-zinc-700 rounded px-3 py-1.5 text-zinc-100 text-xs focus:outline-none focus:border-zinc-400"
              />
            </div>
            <div className="flex justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setNewProjectModal(false)}
                className="px-3 py-1.5 text-xs text-zinc-400 hover:text-white rounded"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={!newProjectName.trim()}
                className="px-4 py-1.5 text-xs bg-zinc-200 hover:bg-white text-zinc-900 font-medium rounded disabled:opacity-40"
              >
                Crear
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
