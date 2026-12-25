/* ==========================================================================
   ViewHTML — Pure JS ZIP Archive Unpacker (Zero Dependencies)
   Supports Store (method 0) & Deflate (method 8) via DecompressionStream
   Automatically skips macOS __MACOSX/ and .DS_Store metadata entries
   ========================================================================== */

(function (global) {
  'use strict';

  const MIME_MAP = {
    html: 'text/html',
    htm: 'text/html',
    xhtml: 'application/xhtml+xml',
    css: 'text/css',
    js: 'application/javascript',
    mjs: 'application/javascript',
    json: 'application/json',
    svg: 'image/svg+xml',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
    webp: 'image/webp',
    avif: 'image/avif',
    ico: 'image/x-icon',
    woff: 'font/woff',
    woff2: 'font/woff2',
    ttf: 'font/ttf',
    otf: 'font/otf',
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    mp4: 'video/mp4',
    txt: 'text/plain',
    xml: 'application/xml'
  };

  function guessMime(name) {
    const ext = (name.split('.').pop() || '').toLowerCase();
    return MIME_MAP[ext] || 'application/octet-stream';
  }

  function decodeName(bytes, isUtf8) {
    try {
      return new TextDecoder(isUtf8 ? 'utf-8' : 'utf-8').decode(bytes);
    } catch {
      let s = '';
      for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
      return s;
    }
  }

  async function inflateRaw(compressedBytes) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('DecompressionStream is not supported in this browser.');
    }
    const stream = new Blob([compressedBytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    const buf = await new Response(stream).arrayBuffer();
    return new Uint8Array(buf);
  }

  function findEOCD(view) {
    // End of Central Directory signature: 0x06054b50
    const minOffset = Math.max(0, view.byteLength - 65557);
    for (let i = view.byteLength - 22; i >= minOffset; i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        return i;
      }
    }
    return -1;
  }

  async function extractZip(file) {
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    const view = new DataView(buf);

    const eocdOffset = findEOCD(view);
    if (eocdOffset === -1) {
      throw new Error('Invalid ZIP file (End of Central Directory not found).');
    }

    const totalEntries = view.getUint16(eocdOffset + 10, true);
    const cdOffset = view.getUint32(eocdOffset + 16, true);

    const files = [];
    let offset = cdOffset;

    for (let i = 0; i < totalEntries; i++) {
      if (offset + 46 > view.byteLength) break;
      const sig = view.getUint32(offset, true);
      if (sig !== 0x02014b50) break;

      const flags = view.getUint16(offset + 8, true);
      const method = view.getUint16(offset + 10, true);
      const compSize = view.getUint32(offset + 20, true);
      const nameLen = view.getUint16(offset + 28, true);
      const extraLen = view.getUint16(offset + 30, true);
      const commentLen = view.getUint16(offset + 32, true);
      const localHeaderOffset = view.getUint32(offset + 42, true);

      const nameBytes = bytes.subarray(offset + 46, offset + 46 + nameLen);
      const entryPath = decodeName(nameBytes, (flags & 0x0800) !== 0).replace(/\\/g, '/');
      offset += 46 + nameLen + extraLen + commentLen;

      // Skip directories and macOS junk entries
      if (!entryPath || entryPath.endsWith('/')) continue;
      if (entryPath.startsWith('__MACOSX/') || entryPath.includes('/__MACOSX/')) continue;
      const baseName = entryPath.split('/').pop();
      if (!baseName || baseName === '.DS_Store' || baseName.startsWith('._')) continue;

      if (localHeaderOffset + 30 > view.byteLength) continue;
      if (view.getUint32(localHeaderOffset, true) !== 0x04034b50) continue;

      const localNameLen = view.getUint16(localHeaderOffset + 26, true);
      const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
      const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
      const dataEnd = dataStart + compSize;
      if (dataEnd > bytes.byteLength) continue;

      const compData = bytes.subarray(dataStart, dataEnd);
      let rawData;
      if (method === 0) {
        rawData = compData;
      } else if (method === 8) {
        rawData = await inflateRaw(compData);
      } else {
        // Unsupported compression method (e.g., encrypted or bzip2)
        continue;
      }

      // Create a File-like object preserving relative path
      const extracted = new File([rawData], baseName, { type: guessMime(baseName) });
      Object.defineProperty(extracted, 'virtualPath', { value: entryPath, enumerable: true });
      files.push(extracted);
    }

    return files;
  }

  global.ViewHTMLZip = { extractZip };
})(window);
