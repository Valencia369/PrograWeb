import { describe, it, expect, vi } from 'vitest';
import { HtmlExporterAdapter } from '../infrastructure/HtmlExporterAdapter';
import { PdfExporterAdapter } from '../infrastructure/PdfExporterAdapter';
import { PptxExporterAdapter } from '../infrastructure/PptxExporterAdapter';
import { OdpExporterAdapter } from '../infrastructure/OdpExporterAdapter';
import type { Project } from '../models/Project';

describe('Exporters Suite (Fase 4 - HU-05)', () => {
  const sampleProject: Project = {
    id: 'proj-export-1',
    name: 'Presentación de Prueba',
    slides: [
      {
        id: 's-1',
        type: 'title',
        title: 'Bienvenidos al Test',
        author: 'Tester',
        topic: 'Pruebas Unitarias',
        date: '2026-11-12'
      },
      {
        id: 's-2',
        type: 'content',
        layout: 'text-and-image',
        title: 'Arquitectura Hexagonal',
        content: 'Separación por puertos y adaptadores.',
        imageUrl: 'https://example.com/arch.png',
        slideNumber: 2,
        date: '2026-11-12'
      }
    ]
  };

  describe('HtmlExporterAdapter (Tarea 5.1)', () => {
    it('debe generar un Blob con formato text/html que contenga la estructura autónoma de la presentación', async () => {
      const exporter = new HtmlExporterAdapter({ autoDownload: false });
      const result = await exporter.export(sampleProject);

      expect(result).toBeInstanceOf(Blob);
      const blob = result as Blob;
      expect(blob.type).toBe('text/html;charset=utf-8');

      // Leer contenido generado
      const htmlText = await blob.text();
      expect(htmlText).toContain('<!DOCTYPE html>');
      expect(htmlText).toContain('Presentación de Prueba');
      expect(htmlText).toContain('Bienvenidos al Test');
      expect(htmlText).toContain('Arquitectura Hexagonal');
      expect(htmlText).toContain('Separación por puertos y adaptadores.');
      expect(htmlText).toContain('https://example.com/arch.png');
    });
  });

  describe('PdfExporterAdapter (Tarea 5.2)', () => {
    it('debe invocar window.print() para disparar la exportación/impresión a PDF', async () => {
      const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
      const exporter = new PdfExporterAdapter();

      await exporter.export(sampleProject);

      expect(printSpy).toHaveBeenCalled();
      printSpy.mockRestore();
    });
  });

  describe('PptxExporterAdapter (Implementación PowerPoint .pptx)', () => {
    it('debe generar un archivo Blob OpenXML .pptx válido con tamaño y tipo correctos', async () => {
      const exporter = new PptxExporterAdapter({ autoDownload: false });
      const result = await exporter.export(sampleProject);

      expect(result).toBeInstanceOf(Blob);
      const blob = result as Blob;
      expect(blob.type).toBe('application/vnd.openxmlformats-officedocument.presentationml.presentation');
      expect(blob.size).toBeGreaterThan(500);

      // Los primeros 4 bytes de un ZIP/PPTX deben ser la firma PK (0x50, 0x4B, 0x03, 0x04)
      const buffer = await blob.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      expect(bytes[0]).toBe(0x50);
      expect(bytes[1]).toBe(0x4b);
      expect(bytes[2]).toBe(0x03);
      expect(bytes[3]).toBe(0x04);
    });
  });

  describe('OdpExporterAdapter (Implementación LibreOffice .odp)', () => {
    it('debe generar un archivo Blob OpenDocument .odp válido con tamaño y tipo correctos', async () => {
      const exporter = new OdpExporterAdapter({ autoDownload: false });
      const result = await exporter.export(sampleProject);

      expect(result).toBeInstanceOf(Blob);
      const blob = result as Blob;
      expect(blob.type).toBe('application/vnd.oasis.opendocument.presentation');
      expect(blob.size).toBeGreaterThan(500);

      // Los primeros 4 bytes de un archivo ZIP/ODP deben ser la firma PK (0x50, 0x4B, 0x03, 0x04)
      const buffer = await blob.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      expect(bytes[0]).toBe(0x50);
      expect(bytes[1]).toBe(0x4b);
      expect(bytes[2]).toBe(0x03);
      expect(bytes[3]).toBe(0x04);
    });
  });
});
