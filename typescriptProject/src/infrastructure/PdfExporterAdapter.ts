import type { IExporter } from '../models/ports/IExporter';
import type { Project } from '../models/Project';

/**
 * PdfExporterAdapter
 * Dispara window.print() configurando estilos @media print
 * para que el navegador genere el PDF de la presentación.
 */
export class PdfExporterAdapter implements IExporter {
  public async export(_project: Project): Promise<void> {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    } else {
      console.warn('PdfExporterAdapter: window.print() no está disponible en este entorno.');
    }
  }
}
