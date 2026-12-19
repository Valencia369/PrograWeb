import type { IExporter } from '../models/ports/IExporter';
import type { Project } from '../models/Project';
import { SimpleZip } from './utils/SimpleZip';

interface OdpExporterOptions {
  autoDownload?: boolean;
}

/**
 * OdpExporterAdapter
 * Exportador cliente de presentaciones en formato OpenDocument Presentation (.odp)
 * compatible con LibreOffice Impress y Apache OpenOffice.
 */
export class OdpExporterAdapter implements IExporter {
  private autoDownload: boolean;

  constructor(options: OdpExporterOptions = { autoDownload: true }) {
    this.autoDownload = options.autoDownload ?? true;
  }

  public async export(project: Project): Promise<Blob> {
    const zip = new SimpleZip();

    // 1. mimetype (debe ser el primer archivo y contener la cadena sin saltos)
    zip.addFile('mimetype', 'application/vnd.oasis.opendocument.presentation');

    // 2. META-INF/manifest.xml
    const manifestXml = `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">
  <manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.presentation" manifest:version="1.2"/>
  <manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>
  <manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>
</manifest:manifest>`;
    zip.addFile('META-INF/manifest.xml', manifestXml);

    // 3. styles.xml
    const stylesXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"
  xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0"
  xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0"
  office:version="1.2">
  <office:styles>
    <style:default-style style:family="graphic">
      <style:graphic-properties svg:stroke-color="#555555" draw:fill="none"/>
    </style:default-style>
  </office:styles>
</office:document-styles>`;
    zip.addFile('styles.xml', stylesXml);

    // 4. content.xml con las páginas de las diapositivas
    const pagesXml = project.slides
      .map((slide, index) => {
        const slideTitle = this.escapeXml(slide.title || `Diapositiva ${index + 1}`);
        const slideContent = this.escapeXml(slide.content || '');
        const authorTopic = this.escapeXml(
          [slide.author ? `Autor: ${slide.author}` : '', slide.topic ? `Tópico: ${slide.topic}` : '']
            .filter(Boolean)
            .join(' | ')
        );

        return `
      <draw:page draw:name="Slide ${index + 1}" draw:id="page_${index + 1}">
        <!-- Título -->
        <draw:frame svg:x="2cm" svg:y="1.8cm" svg:width="24cm" svg:height="3cm">
          <draw:text-box>
            <text:h text:level="1">${slideTitle}</text:h>
          </draw:text-box>
        </draw:frame>
        <!-- Contenido principal -->
        ${
          slideContent
            ? `<draw:frame svg:x="2cm" svg:y="5.5cm" svg:width="24cm" svg:height="8.5cm">
          <draw:text-box>
            <text:p>${slideContent.replace(/\n/g, '</text:p><text:p>')}</text:p>
          </draw:text-box>
        </draw:frame>`
            : ''
        }
        <!-- Pie con autor y metadatos -->
        ${
          authorTopic
            ? `<draw:frame svg:x="2cm" svg:y="15cm" svg:width="24cm" svg:height="1.5cm">
          <draw:text-box>
            <text:p>${authorTopic}</text:p>
          </draw:text-box>
        </draw:frame>`
            : ''
        }
      </draw:page>`;
      })
      .join('\n');

    const contentXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"
  xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0"
  xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"
  xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0"
  xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0"
  office:version="1.2">
  <office:body>
    <office:presentation>
      ${pagesXml}
    </office:presentation>
  </office:body>
</office:document-content>`;
    zip.addFile('content.xml', contentXml);

    const blob = zip.generateBlob('application/vnd.oasis.opendocument.presentation');

    if (this.autoDownload && typeof window !== 'undefined' && typeof document !== 'undefined') {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.name.replace(/[^a-zA-Z0-9_-]/g, '_') || 'presentacion'}.odp`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    return blob;
  }

  private escapeXml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
}
