const DEFAULT_API_URL =
  (import.meta.env?.VITE_API_URL as string | undefined) || 'http://localhost:8080/api';

export const TOKEN_STORAGE_KEY = 'webslides_jwt_token';

export interface AuthUser {
  id: string;
  username: string;
  createdAt?: string;
}

export interface AuthSession {
  user: AuthUser;
  token: string;
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // ignore storage errors
  }
}

export function clearStoredToken(): void {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export class AuthClient {
  private baseUrl: string;

  constructor(baseUrl = DEFAULT_API_URL) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  public async register(username: string, password: string): Promise<AuthSession> {
    const response = await fetch(`${this.baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    const data = (await response.json().catch(() => ({}))) as Partial<AuthSession> & {
      error?: string;
    };

    if (!response.ok || !data.token || !data.user) {
      throw new Error(data.error || `Error al registrarse (${response.status})`);
    }

    setStoredToken(data.token);
    return { user: data.user, token: data.token };
  }

  public async login(username: string, password: string): Promise<AuthSession> {
    const response = await fetch(`${this.baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    const data = (await response.json().catch(() => ({}))) as Partial<AuthSession> & {
      error?: string;
    };

    if (!response.ok || !data.token || !data.user) {
      throw new Error(data.error || `Error al iniciar sesión (${response.status})`);
    }

    setStoredToken(data.token);
    return { user: data.user, token: data.token };
  }

  public async getCurrentUser(token: string): Promise<AuthUser | null> {
    const response = await fetch(`${this.baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    if (response.status === 401) {
      return null;
    }

    if (!response.ok) {
      throw new Error(`Error al verificar sesión (${response.status})`);
    }

    const data = (await response.json()) as { user: AuthUser };
    return data.user;
  }
}
