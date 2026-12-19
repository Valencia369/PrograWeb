/**
 * SimpleZip
 * Generador de archivos ZIP estándar (almacenamiento sin compresión, método 0)
 * 100% nativo en TypeScript sin dependencias externas.
 * Compatible con especificaciones OpenXML (.pptx) y OpenDocument (.odp).
 */
export class SimpleZip {
  private files: { path: string; data: Uint8Array }[] = [];

  private static crcTable: Uint32Array = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[i] = c >>> 0;
    }
    return table;
  })();

  private static crc32(bytes: Uint8Array): number {
    let crc = -1;
    for (let i = 0; i < bytes.length; i++) {
      crc = (crc >>> 8) ^ SimpleZip.crcTable[(crc ^ bytes[i]) & 0xff];
    }
    return (crc ^ -1) >>> 0;
  }

  public addFile(path: string, content: string | Uint8Array): void {
    const data = typeof content === 'string' ? new TextEncoder().encode(content) : content;
    this.files.push({ path, data });
  }

  public generateUint8Array(): Uint8Array {
    const encoder = new TextEncoder();
    const localHeaders: Uint8Array[] = [];
    const centralHeaders: Uint8Array[] = [];
    let currentOffset = 0;

    const dosTime = 0x546b; // Hora DOS arbitraria fija (10:35:22)
    const dosDate = 0x5cb2; // Fecha DOS arbitraria fija (2026-11-12)

    for (const file of this.files) {
      const fileNameBytes = encoder.encode(file.path);
      const crc = SimpleZip.crc32(file.data);
      const size = file.data.length;

      // 1. Local File Header (30 bytes + name)
      const localHeader = new Uint8Array(30 + fileNameBytes.length);
      const localView = new DataView(localHeader.buffer);

      localView.setUint32(0, 0x04034b50, true); // Firma local header
      localView.setUint16(4, 20, true);         // Versión necesaria (2.0)
      localView.setUint16(6, 0x0800, true);     // Flag UTF-8
      localView.setUint16(8, 0, true);          // Método compresión 0 (Stored)
      localView.setUint16(10, dosTime, true);
      localView.setUint16(12, dosDate, true);
      localView.setUint32(14, crc, true);
      localView.setUint32(18, size, true);      // Tamaño comprimido
      localView.setUint32(22, size, true);      // Tamaño sin comprimir
      localView.setUint16(26, fileNameBytes.length, true);
      localView.setUint16(28, 0, true);         // Extra field length
      localHeader.set(fileNameBytes, 30);

      localHeaders.push(localHeader);
      localHeaders.push(file.data);

      // 2. Central Directory Header (46 bytes + name)
      const centralHeader = new Uint8Array(46 + fileNameBytes.length);
      const centralView = new DataView(centralHeader.buffer);

      centralView.setUint32(0, 0x02014b50, true); // Firma central header
      centralView.setUint16(4, 20, true);         // Versión hecha por
      centralView.setUint16(6, 20, true);         // Versión necesaria
      centralView.setUint16(8, 0x0800, true);     // Flag UTF-8
      centralView.setUint16(10, 0, true);         // Método 0 (Stored)
      centralView.setUint16(12, dosTime, true);
      centralView.setUint16(14, dosDate, true);
      centralView.setUint32(16, crc, true);
      centralView.setUint32(20, size, true);
      centralView.setUint32(24, size, true);
      centralView.setUint16(28, fileNameBytes.length, true);
      centralView.setUint16(30, 0, true);         // Extra field length
      centralView.setUint16(32, 0, true);         // Comentario length
      centralView.setUint16(34, 0, true);         // Disco
      centralView.setUint16(36, 0, true);         // Atributos internos
      centralView.setUint32(38, 0, true);         // Atributos externos
      centralView.setUint32(42, currentOffset, true); // Offset relativo
      centralHeader.set(fileNameBytes, 46);

      centralHeaders.push(centralHeader);

      currentOffset += localHeader.length + size;
    }

    const centralDirectoryStart = currentOffset;
    let centralDirectorySize = 0;
    for (const h of centralHeaders) {
      centralDirectorySize += h.length;
    }

    // 3. End of Central Directory Record (22 bytes)
    const eocd = new Uint8Array(22);
    const eocdView = new DataView(eocd.buffer);

    eocdView.setUint32(0, 0x06054b50, true);     // Firma EOCD
    eocdView.setUint16(4, 0, true);              // Número de disco
    eocdView.setUint16(6, 0, true);              // Disco con central dir
    eocdView.setUint16(8, this.files.length, true);  // Entradas en disco
    eocdView.setUint16(10, this.files.length, true); // Total entradas
    eocdView.setUint32(12, centralDirectorySize, true); // Tamaño central dir
    eocdView.setUint32(16, centralDirectoryStart, true); // Offset central dir
    eocdView.setUint16(20, 0, true);             // Comentario length

    // Concatenar todo en un único buffer
    const totalLength = centralDirectoryStart + centralDirectorySize + 22;
    const finalBuffer = new Uint8Array(totalLength);
    let offset = 0;

    for (const chunk of localHeaders) {
      finalBuffer.set(chunk, offset);
      offset += chunk.length;
    }
    for (const chunk of centralHeaders) {
      finalBuffer.set(chunk, offset);
      offset += chunk.length;
    }
    finalBuffer.set(eocd, offset);

    return finalBuffer;
  }

  public generateBlob(mimeType: string): Blob {
    const bytes = this.generateUint8Array();
    return new Blob([bytes.buffer as ArrayBuffer], { type: mimeType });
  }
}
