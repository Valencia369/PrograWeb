import type { IExporter } from '../models/ports/IExporter';
import type { Project } from '../models/Project';

interface HtmlExporterOptions {
  autoDownload?: boolean;
}

export class HtmlExporterAdapter implements IExporter {
  private autoDownload: boolean;

  constructor(options: HtmlExporterOptions = { autoDownload: true }) {
    this.autoDownload = options.autoDownload ?? true;
  }

  public async export(project: Project): Promise<Blob> {
    const htmlContent = this.generateHtml(project);
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });

    if (this.autoDownload && typeof window !== 'undefined' && typeof document !== 'undefined') {
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${project.name.replace(/[^a-zA-Z0-9_-]/g, '_') || 'presentacion'}.html`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
    }

    return blob;
  }

  private generateHtml(project: Project): string {
    const slidesHtml = project.slides
      .map((slide, index) => {
        if (slide.type === 'title') {
          return `
          <section class="slide slide-title" id="slide-${index + 1}">
            <div class="slide-header">
              <span class="topic">${this.escape(slide.topic || 'Presentación')}</span>
              <span class="badge">PORTADA</span>
            </div>
            <div class="slide-body">
              <h1 class="main-title">${this.escape(slide.title || 'Sin Título')}</h1>
              ${slide.content ? `<p class="subtitle">${this.escape(slide.content)}</p>` : ''}
            </div>
            <div class="slide-footer">
              <div><strong>Autor:</strong> ${this.escape(slide.author || 'Anónimo')}</div>
              <div>${this.escape(slide.date || new Date().toISOString().split('T')[0])}</div>
            </div>
          </section>`;
        }

        // Slide de contenido (desarrollo)
        let layoutHtml = '';
        if (slide.layout === 'image-only') {
          layoutHtml = `
            <div class="layout-image-only">
              <h2>${this.escape(slide.title)}</h2>
              ${
                slide.imageUrl
                  ? `<div class="img-wrapper"><img src="${this.escape(slide.imageUrl)}" alt="${this.escape(slide.title)}" /></div>`
                  : '<p class="placeholder-text">[Sin Imagen]</p>'
              }
            </div>`;
        } else if (slide.layout === 'text-and-image') {
          layoutHtml = `
            <div class="layout-text-and-image">
              <h2>${this.escape(slide.title)}</h2>
              <div class="grid-split">
                <div class="text-col">${this.formatText(slide.content || '')}</div>
                <div class="img-col">
                  ${
                    slide.imageUrl
                      ? `<img src="${this.escape(slide.imageUrl)}" alt="${this.escape(slide.title)}" />`
                      : '<p class="placeholder-text">[Sin Imagen]</p>'
                  }
                </div>
              </div>
            </div>`;
        } else {
          // text-only por defecto
          layoutHtml = `
            <div class="layout-text-only">
              <h2>${this.escape(slide.title)}</h2>
              <div class="content-body">${this.formatText(slide.content || '')}</div>
            </div>`;
        }

        return `
          <section class="slide slide-content" id="slide-${index + 1}">
            <div class="header-banner">
              <span>${this.escape(slide.topic || project.name)}</span>
              <span>${this.escape(slide.author || '')}</span>
            </div>
            <div class="slide-body">
              ${layoutHtml}
            </div>
            <div class="footer-banner">
              <span>${this.escape(slide.date || '')}</span>
              <span class="slide-num">Slide ${index + 1} / ${project.slides.length}</span>
            </div>
          </section>`;
      })
      .join('\n');

    return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${this.escape(project.name)} - WebSlides</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #18181b;
      color: #18181b;
      padding: 24px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 32px;
    }
    .slide {
      width: 100%;
      max-width: 960px;
      aspect-ratio: 16 / 9;
      background-color: #fafaf9;
      background-image: 
        linear-gradient(to right, rgba(214, 211, 209, 0.35) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(214, 211, 209, 0.35) 1px, transparent 1px);
      background-size: 22px 22px;
      border: 1px solid #d4d4d8;
      border-radius: 12px;
      padding: 40px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.3);
      position: relative;
    }
    .slide-title .slide-header {
      display: flex;
      justify-content: space-between;
      font-family: monospace;
      font-size: 13px;
      color: #71717a;
    }
    .badge {
      background: #e4e4e7;
      padding: 2px 8px;
      border-radius: 4px;
      font-weight: bold;
      font-size: 11px;
    }
    .main-title {
      font-size: 44px;
      font-weight: 800;
      color: #18181b;
      margin-bottom: 12px;
      line-height: 1.15;
    }
    .subtitle {
      font-size: 18px;
      color: #52525b;
      line-height: 1.5;
    }
    .slide-footer {
      display: flex;
      justify-content: space-between;
      border-top: 1px solid #e4e4e7;
      padding-top: 16px;
      font-family: monospace;
      font-size: 13px;
      color: #71717a;
    }
    .header-banner {
      display: flex;
      justify-content: space-between;
      border-bottom: 1px solid #e4e4e7;
      padding-bottom: 12px;
      font-family: monospace;
      font-size: 12px;
      text-transform: uppercase;
      color: #71717a;
    }
    .footer-banner {
      display: flex;
      justify-content: space-between;
      border-top: 1px solid #e4e4e7;
      padding-top: 12px;
      font-family: monospace;
      font-size: 12px;
      color: #71717a;
    }
    .slide-num {
      background: #e4e4e7;
      padding: 2px 8px;
      border-radius: 4px;
      font-weight: bold;
    }
    .slide-body {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
      margin: 16px 0;
    }
    h2 {
      font-size: 28px;
      color: #18181b;
      margin-bottom: 16px;
      border-left: 4px solid #3f3f46;
      padding-left: 12px;
    }
    .content-body {
      font-size: 16px;
      line-height: 1.6;
      color: #3f3f46;
      padding-left: 16px;
    }
    .grid-split {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      align-items: center;
    }
    .img-wrapper, .img-col {
      display: flex;
      justify-content: center;
      align-items: center;
      max-height: 280px;
      background: white;
      border: 1px solid #e4e4e7;
      border-radius: 8px;
      padding: 8px;
    }
    img {
      max-width: 100%;
      max-height: 260px;
      object-fit: contain;
      border-radius: 4px;
    }
    .placeholder-text {
      color: #a1a1aa;
      font-family: monospace;
      font-size: 13px;
    }
    @media print {
      body { background: white; padding: 0; }
      .slide {
        box-shadow: none;
        border: none;
        page-break-after: always;
        break-after: page;
        margin: 0;
        width: 100vw;
        height: 100vh;
        max-width: none;
      }
    }
  </style>
</head>
<body>
  ${slidesHtml}
</body>
</html>`;
  }

  private escape(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  private formatText(str: string): string {
    return this.escape(str).replace(/\n/g, '<br/>');
  }
}
