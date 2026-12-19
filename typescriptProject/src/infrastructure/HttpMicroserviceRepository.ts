import type { IProjectRepository } from '../models/ports/IProjectRepository';
import type { Project } from '../models/Project';
import { getStoredToken } from './AuthClient';

const DEFAULT_API_URL =
  (import.meta.env?.VITE_API_URL as string | undefined) || 'http://localhost:8080/api';

interface HttpRepositoryOptions {
  getToken?: () => string | null;
  onUnauthorized?: () => void;
}

export class HttpMicroserviceRepository implements IProjectRepository {
  private baseUrl: string;
  private getToken: () => string | null;
  private onUnauthorized?: () => void;

  constructor(baseUrl = DEFAULT_API_URL, options: HttpRepositoryOptions = {}) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.getToken = options.getToken ?? getStoredToken;
    this.onUnauthorized = options.onUnauthorized;
  }

  private buildHeaders(includeJson = false): Record<string, string> {
    const headers: Record<string, string> = {};
    if (includeJson) {
      headers['Content-Type'] = 'application/json';
    }
    const token = this.getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  }

  private handleUnauthorized(status: number): void {
    if (status === 401) {
      this.onUnauthorized?.();
      throw new Error('Sesión expirada o no autorizada');
    }
  }

  public async init(): Promise<void> {
    const response = await fetch(`${this.baseUrl}/health`);
    if (!response.ok) {
      throw new Error(`No se pudo conectar con la API REST (${response.status})`);
    }
  }

  public async getAll(): Promise<Project[]> {
    const response = await fetch(`${this.baseUrl}/projects`, {
      headers: this.buildHeaders()
    });
    this.handleUnauthorized(response.status);
    if (!response.ok) {
      throw new Error(`Error al listar proyectos (${response.status})`);
    }
    return (await response.json()) as Project[];
  }

  public async getById(id: string): Promise<Project | null> {
    const response = await fetch(`${this.baseUrl}/projects/${encodeURIComponent(id)}`, {
      headers: this.buildHeaders()
    });
    this.handleUnauthorized(response.status);
    if (response.status === 404) {
      return null;
    }
    if (!response.ok) {
      throw new Error(`Error al obtener el proyecto ${id} (${response.status})`);
    }
    return (await response.json()) as Project;
  }

  public async save(project: Project): Promise<void> {
    const response = await fetch(`${this.baseUrl}/projects/${encodeURIComponent(project.id)}`, {
      method: 'PUT',
      headers: this.buildHeaders(true),
      body: JSON.stringify(project)
    });
    this.handleUnauthorized(response.status);
    if (!response.ok) {
      throw new Error(`Error al guardar el proyecto ${project.id} (${response.status})`);
    }
  }

  public async delete(id: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}/projects/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: this.buildHeaders()
    });
    this.handleUnauthorized(response.status);
    if (!response.ok && response.status !== 404) {
      throw new Error(`Error al eliminar el proyecto ${id} (${response.status})`);
    }
  }
}
