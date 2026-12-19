import type { IExporter } from '../models/ports/IExporter';
import type { Project } from '../models/Project';
import { SimpleZip } from './utils/SimpleZip';

interface PptxExporterOptions {
  autoDownload?: boolean;
}

/**
 * PptxExporterAdapter
 * Exportador cliente de presentaciones en formato OpenXML PresentationML (.pptx)
 * compatible con Microsoft PowerPoint, Google Slides y LibreOffice Impress.
 */
export class PptxExporterAdapter implements IExporter {
  private autoDownload: boolean;

  constructor(options: PptxExporterOptions = { autoDownload: true }) {
    this.autoDownload = options.autoDownload ?? true;
  }

  public async export(project: Project): Promise<Blob> {
    const zip = new SimpleZip();
    const slides = project.slides.length > 0 ? project.slides : [
      {
        id: 's_default',
        type: 'title' as const,
        title: project.name || 'Presentación'
      }
    ];

    // 1. [Content_Types].xml
    const slideOverrides = slides
      .map(
        (_, i) =>
          `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`
      )
      .join('\n  ');

    const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  ${slideOverrides}
</Types>`;
    zip.addFile('[Content_Types].xml', contentTypesXml);

    // 2. _rels/.rels
    const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`;
    zip.addFile('_rels/.rels', rootRelsXml);

    // 3. ppt/presentation.xml
    const sldIdsXml = slides
      .map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 1}"/>`)
      .join('\n    ');

    const presentationXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
  xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldIdLst>
    ${sldIdsXml}
  </p:sldIdLst>
  <p:sldSz cx="12192000" cy="6858000" type="screen16x9"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`;
    zip.addFile('ppt/presentation.xml', presentationXml);

    // 4. ppt/_rels/presentation.xml.rels
    const presRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${slides
    .map(
      (_, i) =>
        `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`
    )
    .join('\n  ')}
</Relationships>`;
    zip.addFile('ppt/_rels/presentation.xml.rels', presRelsXml);

    // 5. ppt/slides/slide{N}.xml
    slides.forEach((slide, index) => {
      const slideTitle = this.escapeXml(slide.title || `Diapositiva ${index + 1}`);
      const slideContent = this.escapeXml(slide.content || '');
      const metaInfo = this.escapeXml(
        [slide.author ? `Autor: ${slide.author}` : '', slide.topic ? `Tema: ${slide.topic}` : '', slide.date || '']
          .filter(Boolean)
          .join(' | ')
      );

      const slideXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
  xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:nvGrpSpPr>
        <p:cNvPr id="1" name=""/>
        <p:cNvGrpSpPr/>
        <p:nvPr/>
      </p:nvGrpSpPr>
      <p:grpSpPr/>
      
      <!-- Cuadro de Título -->
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="2" name="Title ${index + 1}"/>
          <p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr>
          <p:nvPr><p:ph type="title"/></p:nvPr>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="1000000" y="800000"/>
            <a:ext cx="10192000" cy="1400000"/>
          </a:xfrm>
        </p:spPr>
        <p:txBody>
          <a:bodyPr/>
          <a:lstStyle/>
          <a:p>
            <a:r>
              <a:rPr lang="es-ES" sz="4000" b="1">
                <a:solidFill><a:srgbClr val="18181B"/></a:solidFill>
              </a:rPr>
              <a:t>${slideTitle}</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>

      <!-- Cuadro de Contenido -->
      ${
        slideContent
          ? `<p:sp>
        <p:nvSpPr>
          <p:cNvPr id="3" name="Content ${index + 1}"/>
          <p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr>
          <p:nvPr><p:ph type="body" idx="1"/></p:nvPr>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="1000000" y="2400000"/>
            <a:ext cx="10192000" cy="3400000"/>
          </a:xfrm>
        </p:spPr>
        <p:txBody>
          <a:bodyPr/>
          <a:lstStyle/>
          <a:p>
            <a:r>
              <a:rPr lang="es-ES" sz="2200">
                <a:solidFill><a:srgbClr val="3F3F46"/></a:solidFill>
              </a:rPr>
              <a:t>${slideContent}</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>`
          : ''
      }

      <!-- Cuadro de Metadatos (Pie) -->
      ${
        metaInfo
          ? `<p:sp>
        <p:nvSpPr>
          <p:cNvPr id="4" name="Footer ${index + 1}"/>
          <p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr>
          <p:nvPr><p:ph type="dt"/></p:nvPr>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="1000000" y="6000000"/>
            <a:ext cx="10192000" cy="500000"/>
          </a:xfrm>
        </p:spPr>
        <p:txBody>
          <a:bodyPr/>
          <a:lstStyle/>
          <a:p>
            <a:r>
              <a:rPr lang="es-ES" sz="1200">
                <a:solidFill><a:srgbClr val="71717A"/></a:solidFill>
              </a:rPr>
              <a:t>${metaInfo}</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>`
          : ''
      }
    </p:spTree>
  </p:cSld>
</p:sld>`;
      zip.addFile(`ppt/slides/slide${index + 1}.xml`, slideXml);
    });

    const mimeType = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
    const blob = zip.generateBlob(mimeType);

    if (this.autoDownload && typeof window !== 'undefined' && typeof document !== 'undefined') {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.name.replace(/[^a-zA-Z0-9_-]/g, '_') || 'presentacion'}.pptx`;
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
