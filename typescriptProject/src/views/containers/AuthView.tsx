import React, { useState } from 'react';

interface AuthViewProps {
  onLogin: (username: string, password: string) => Promise<void>;
  onRegister: (username: string, password: string) => Promise<void>;
}

export const AuthView: React.FC<AuthViewProps> = ({ onLogin, onRegister }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await onLogin(username.trim(), password);
      } else {
        await onRegister(username.trim(), password);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error de autenticación');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="h-screen w-screen bg-zinc-950 text-zinc-200 flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-xl p-6 shadow-2xl">
        <div className="flex items-center space-x-2 mb-6">
          <span className="w-7 h-7 rounded bg-zinc-700 flex items-center justify-center text-xs font-bold text-white font-mono">
            WS
          </span>
          <div>
            <h1 className="text-base font-semibold text-zinc-100 leading-tight">
              WebSlides Studio
            </h1>
            <p className="text-[11px] text-zinc-500 font-mono">Acceso autenticado con JWT</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1 bg-zinc-950 p-1 rounded border border-zinc-800 mb-5 text-xs">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`py-1.5 rounded transition ${
              mode === 'login'
                ? 'bg-zinc-700 text-white font-semibold'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`py-1.5 rounded transition ${
              mode === 'register'
                ? 'bg-zinc-700 text-white font-semibold'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Registrarse
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label
              htmlFor="auth-username"
              className="block text-[11px] font-mono text-zinc-400 uppercase tracking-wider mb-1"
            >
              Usuario
            </label>
            <input
              id="auth-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ej. rodrigo"
              required
              minLength={3}
              autoComplete="username"
              className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-[11px] font-mono text-zinc-400 uppercase tracking-wider mb-1"
            >
              Contraseña
            </label>
            <input
              id="auth-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 4 caracteres"
              required
              minLength={4}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500"
            />
          </div>

          {error && (
            <div className="bg-red-950/60 border border-red-800 text-red-300 rounded px-3 py-2 text-xs">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-zinc-200 hover:bg-white disabled:opacity-50 text-zinc-900 font-semibold py-2 rounded transition"
          >
            {submitting
              ? 'Procesando...'
              : mode === 'login'
                ? 'Entrar'
                : 'Crear cuenta'}
          </button>
        </form>
      </div>
    </div>
  );
};
