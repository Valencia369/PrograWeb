import { useState, useEffect, useMemo, useCallback } from 'react';
import { useProjectController } from '../controllers/useProjectController';
import { useSlideController } from '../controllers/useSlideController';
import { EditorView } from './containers/EditorView';
import { PresentationView } from './containers/PresentationView';
import { AuthView } from './containers/AuthView';
import { SlideRenderer } from './components/SlideRenderer';
import { HtmlExporterAdapter } from '../infrastructure/HtmlExporterAdapter';
import { PdfExporterAdapter } from '../infrastructure/PdfExporterAdapter';
import { PptxExporterAdapter } from '../infrastructure/PptxExporterAdapter';
import { OdpExporterAdapter } from '../infrastructure/OdpExporterAdapter';
import { HttpMicroserviceRepository } from '../infrastructure/HttpMicroserviceRepository';
import {
  AuthClient,
  type AuthUser,
  clearStoredToken,
  getStoredToken
} from '../infrastructure/AuthClient';

interface StudioProps {
  user: AuthUser;
  token: string;
  onLogout: () => void;
}

function AuthenticatedStudio({ user, token, onLogout }: StudioProps) {
  const repository = useMemo(
    () =>
      new HttpMicroserviceRepository(undefined, {
        getToken: () => token,
        onUnauthorized: onLogout
      }),
    [token, onLogout]
  );

  const {
    projects,
    activeProject,
    loading,
    initialized,
    error,
    createProject,
    selectProject,
    deleteProject,
    updateProject
  } = useProjectController(repository);

  const [isPresentation, setIsPresentation] = useState<boolean>(false);

  const htmlExporter = useMemo(() => new HtmlExporterAdapter({ autoDownload: true }), []);
  const pdfExporter = useMemo(() => new PdfExporterAdapter(), []);
  const pptxExporter = useMemo(() => new PptxExporterAdapter(), []);
  const odpExporter = useMemo(() => new OdpExporterAdapter(), []);

  useEffect(() => {
    if (!initialized || loading || error) return;

    if (projects.length === 0) {
      createProject('Mi Presentación', 'Bienvenidos a WebSlides');
    } else if (!activeProject && projects.length > 0) {
      selectProject(projects[0].id);
    }
  }, [initialized, loading, error, projects, activeProject, createProject, selectProject]);

  const {
    currentSlideIndex,
    currentSlide,
    goToSlide,
    nextSlide,
    previousSlide,
    addSlide,
    updateCurrentSlide,
    deleteSlide,
    copySlideToProject,
    moveSlideToProject
  } = useSlideController({
    project: activeProject,
    onUpdateProject: updateProject,
    repository
  });

  useEffect(() => {
    const handleGlobalKeys = (e: KeyboardEvent) => {
      if (e.key === 'F5') {
        e.preventDefault();
        setIsPresentation((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKeys);
    return () => window.removeEventListener('keydown', handleGlobalKeys);
  }, []);

  const handleUpdateProjectName = (newName: string) => {
    if (activeProject) {
      updateProject({
        ...activeProject,
        name: newName
      });
    }
  };

  const handleExportHtml = useCallback(async () => {
    if (activeProject) {
      await htmlExporter.export(activeProject);
    }
  }, [activeProject, htmlExporter]);

  const handleExportPdf = useCallback(async () => {
    if (activeProject) {
      await pdfExporter.export(activeProject);
    }
  }, [activeProject, pdfExporter]);

  const handleExportPptx = useCallback(async () => {
    if (activeProject) {
      await pptxExporter.export(activeProject);
    }
  }, [activeProject, pptxExporter]);

  const handleExportOdp = useCallback(async () => {
    if (activeProject) {
      await odpExporter.export(activeProject);
    }
  }, [activeProject, odpExporter]);

  if (loading && projects.length === 0) {
    return (
      <div className="h-screen w-screen bg-zinc-950 flex flex-col items-center justify-center text-zinc-400 font-mono text-xs">
        <div className="w-8 h-8 border-2 border-zinc-600 border-t-zinc-200 rounded-full animate-spin mb-4"></div>
        <span>Cargando WebSlides Studio...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-screen w-screen bg-zinc-950 flex flex-col items-center justify-center text-red-400 font-mono p-4">
        <p className="text-sm mb-2">Error al conectar con el servidor backend (API REST):</p>
        <p className="text-xs text-zinc-500 bg-zinc-900 p-3 rounded border border-zinc-800 mb-3">
          {error}
        </p>
        <p className="text-xs text-zinc-400 mb-4">
          Verifica que el backend esté corriendo en http://localhost:8080 (cd backend &amp;&amp; npm start)
        </p>
        <button
          type="button"
          onClick={onLogout}
          className="text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 px-3 py-1.5 rounded"
        >
          Volver al inicio de sesión
        </button>
      </div>
    );
  }

  if (isPresentation && activeProject) {
    return (
      <PresentationView
        slides={activeProject.slides}
        currentIndex={currentSlideIndex}
        onNext={nextSlide}
        onPrevious={previousSlide}
        onExit={() => setIsPresentation(false)}
        onGoToSlide={goToSlide}
      />
    );
  }

  return (
    <>
      <EditorView
        projects={projects}
        activeProject={activeProject}
        currentSlide={currentSlide}
        currentSlideIndex={currentSlideIndex}
        username={user.username}
        onLogout={onLogout}
        onSelectProject={selectProject}
        onCreateProject={createProject}
        onDeleteProject={deleteProject}
        onUpdateProjectName={handleUpdateProjectName}
        onAddSlide={addSlide}
        onUpdateSlide={updateCurrentSlide}
        onDeleteSlide={deleteSlide}
        onGoToSlide={goToSlide}
        onNextSlide={nextSlide}
        onPreviousSlide={previousSlide}
        onEnterPresentation={() => setIsPresentation(true)}
        onCopySlideToProject={copySlideToProject}
        onMoveSlideToProject={moveSlideToProject}
        onExportHtml={handleExportHtml}
        onExportPdf={handleExportPdf}
        onExportPptx={handleExportPptx}
        onExportOdp={handleExportOdp}
      />

      {activeProject && (
        <div className="hidden print-deck-container">
          {activeProject.slides.map((s) => (
            <div key={`print_${s.id}`} className="print-slide-page">
              <SlideRenderer slide={s} totalSlides={activeProject.slides.length} />
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export default function App() {
  const authClient = useMemo(() => new AuthClient(), []);
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingSession, setCheckingSession] = useState<boolean>(() => Boolean(getStoredToken()));

  const handleLogout = useCallback(() => {
    clearStoredToken();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function verifyStoredSession() {
      if (!token) {
        setCheckingSession(false);
        return;
      }

      if (user) {
        setCheckingSession(false);
        return;
      }

      try {
        const currentUser = await authClient.getCurrentUser(token);
        if (cancelled) return;
        if (!currentUser) {
          handleLogout();
        } else {
          setUser(currentUser);
        }
      } catch {
        if (!cancelled) {
          handleLogout();
        }
      } finally {
        if (!cancelled) {
          setCheckingSession(false);
        }
      }
    }

    verifyStoredSession();
    return () => {
      cancelled = true;
    };
  }, [authClient, token, user, handleLogout]);

  const handleLogin = useCallback(
    async (username: string, password: string) => {
      const session = await authClient.login(username, password);
      setToken(session.token);
      setUser(session.user);
    },
    [authClient]
  );

  const handleRegister = useCallback(
    async (username: string, password: string) => {
      const session = await authClient.register(username, password);
      setToken(session.token);
      setUser(session.user);
    },
    [authClient]
  );

  if (checkingSession) {
    return (
      <div className="h-screen w-screen bg-zinc-950 flex flex-col items-center justify-center text-zinc-400 font-mono text-xs">
        <div className="w-8 h-8 border-2 border-zinc-600 border-t-zinc-200 rounded-full animate-spin mb-4"></div>
        <span>Verificando sesión...</span>
      </div>
    );
  }

  if (!token || !user) {
    return <AuthView onLogin={handleLogin} onRegister={handleRegister} />;
  }

  return <AuthenticatedStudio key={user.id} user={user} token={token} onLogout={handleLogout} />;
}
