import type { Project } from '../Project';

export interface IProjectRepository {
  init(): Promise<void>;
  getAll(): Promise<Project[]>;
  getById(id: string): Promise<Project | null>;
  save(project: Project): Promise<void>;
  delete(id: string): Promise<void>;
}
