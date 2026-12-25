/* ==========================================================================
   ViewHTML — Pure JS ISO/IEC 18004 QR Code Generator (Zero Dependencies)
   Byte mode • Error Correction Level L • FULL Versions 1–40 (~2,953 bytes)
   ========================================================================== */

(function (global) {
  'use strict';

  // Galois Field GF(256) with primitive polynomial 0x11d
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
  }

  function polyMul(p, q) {
    const out = new Uint8Array(p.length + q.length - 1);
    for (let i = 0; i < p.length; i++) {
      for (let j = 0; j < q.length; j++) {
        out[i + j] ^= gfMul(p[i], q[j]);
      }
    }
    return out;
  }

  function rsGenerator(degree) {
    let g = new Uint8Array([1]);
    for (let i = 0; i < degree; i++) {
      g = polyMul(g, new Uint8Array([1, EXP[i]]));
    }
    return g;
  }

  function rsRemainder(data, ecCount) {
    const gen = rsGenerator(ecCount);
    const rem = new Uint8Array(ecCount);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ rem[0];
      rem.copyWithin(0, 1);
      rem[ecCount - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < ecCount; j++) {
          rem[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return rem;
  }

  // ISO/IEC 18004 Table 9 — Level L: [ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data]
  const EC_L = [
    null,
    [7, 1, 19, 0, 0],     // V1
    [10, 1, 34, 0, 0],    // V2
    [15, 1, 55, 0, 0],    // V3
    [20, 1, 80, 0, 0],    // V4
    [26, 1, 108, 0, 0],   // V5
    [18, 2, 68, 0, 0],    // V6
    [20, 2, 78, 0, 0],    // V7
    [24, 2, 97, 0, 0],    // V8
    [30, 2, 116, 0, 0],   // V9
    [18, 2, 68, 2, 69],   // V10
    [20, 4, 81, 0, 0],    // V11
    [24, 2, 92, 2, 93],   // V12
    [26, 4, 107, 0, 0],   // V13
    [30, 3, 115, 1, 116], // V14
    [22, 5, 87, 1, 88],   // V15
    [24, 5, 98, 1, 99],   // V16
    [28, 1, 107, 5, 108], // V17
    [30, 5, 120, 1, 121], // V18
    [28, 3, 113, 4, 114], // V19
    [28, 3, 107, 5, 108], // V20
    [28, 4, 116, 4, 117], // V21
    [28, 2, 111, 7, 112], // V22
    [30, 4, 121, 5, 122], // V23
    [30, 6, 117, 4, 118], // V24
    [26, 8, 106, 4, 107],  // V25
    [28, 10, 114, 2, 115], // V26
    [30, 8, 122, 4, 123],  // V27
    [30, 3, 117, 10, 118], // V28
    [30, 7, 116, 7, 117],  // V29
    [30, 5, 115, 10, 116], // V30
    [30, 13, 115, 3, 116], // V31
    [30, 17, 115, 0, 0],   // V32
    [30, 17, 115, 1, 116], // V33
    [30, 13, 115, 6, 116], // V34
    [30, 12, 121, 7, 122], // V35
    [30, 6, 121, 14, 122], // V36
    [30, 17, 122, 4, 123], // V37
    [30, 4, 122, 18, 123], // V38
    [30, 20, 117, 4, 118], // V39
    [30, 19, 118, 6, 119]  // V40
  ];

  // ISO/IEC 18004 Table E.1 alignment pattern coordinates
  const ALIGN = [
    null,
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50],
    [6, 30, 54],
    [6, 32, 58],
    [6, 34, 62],
    [6, 26, 46, 66],
    [6, 26, 48, 70],
    [6, 26, 50, 74],
    [6, 30, 54, 78],
    [6, 30, 56, 82],
    [6, 30, 58, 86],
    [6, 34, 62, 90],
    [6, 28, 50, 72, 94],
    [6, 26, 50, 74, 98],
    [6, 30, 54, 78, 102],
    [6, 28, 54, 80, 106],
    [6, 32, 58, 84, 110],
    [6, 30, 58, 86, 114],
    [6, 34, 62, 90, 118],
    [6, 26, 50, 74, 98, 122],
    [6, 30, 54, 78, 102, 126],
    [6, 26, 52, 78, 104, 130],
    [6, 30, 56, 82, 108, 134],
    [6, 34, 60, 86, 112, 138],
    [6, 30, 58, 86, 114, 142],
    [6, 34, 62, 90, 118, 146],
    [6, 30, 54, 78, 102, 126, 150],
    [6, 24, 50, 76, 102, 128, 154],
    [6, 28, 54, 80, 106, 132, 158],
    [6, 32, 58, 84, 110, 136, 162],
    [6, 26, 54, 82, 110, 138, 166],
    [6, 30, 58, 86, 114, 142, 170]
  ];

  function dataCapacity(ver) {
    const [, b1, d1, b2, d2] = EC_L[ver];
    return b1 * d1 + b2 * d2;
  }

  function pickVersion(byteLen) {
    for (let v = 1; v < EC_L.length; v++) {
      const lenBits = v <= 9 ? 8 : 16;
      const neededBits = 4 + lenBits + byteLen * 8;
      if (Math.ceil(neededBits / 8) <= dataCapacity(v)) return v;
    }
    return -1;
  }

  function encodeDataBytes(bytes, ver) {
    const totalData = dataCapacity(ver);
    const bits = [];
    const pushBits = (val, count) => {
      for (let i = count - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };

    // Byte mode indicator = 0100
    pushBits(0b0100, 4);
    pushBits(bytes.length, ver <= 9 ? 8 : 16);
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);

    // Terminator up to 4 bits
    const maxBits = totalData * 8;
    const termLen = Math.min(4, maxBits - bits.length);
    for (let i = 0; i < termLen; i++) bits.push(0);

    // Align to byte boundary
    while (bits.length % 8 !== 0) bits.push(0);

    // Convert to codewords & pad with 0xEC, 0x11
    const codewords = new Uint8Array(totalData);
    for (let i = 0; i < bits.length / 8; i++) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i * 8 + j];
      codewords[i] = b;
    }
    let idx = bits.length / 8;
    let toggle = true;
    while (idx < totalData) {
      codewords[idx++] = toggle ? 0xec : 0x11;
      toggle = !toggle;
    }

    // Split into blocks and interleave
    const [ecCount, b1, d1, b2, d2] = EC_L[ver];
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (let i = 0; i < b1; i++) {
      const blk = codewords.slice(offset, offset + d1);
      offset += d1;
      dataBlocks.push(blk);
      ecBlocks.push(rsRemainder(blk, ecCount));
    }
    for (let i = 0; i < b2; i++) {
      const blk = codewords.slice(offset, offset + d2);
      offset += d2;
      dataBlocks.push(blk);
      ecBlocks.push(rsRemainder(blk, ecCount));
    }

    const out = [];
    const maxDataLen = Math.max(d1, d2);
    for (let i = 0; i < maxDataLen; i++) {
      for (const blk of dataBlocks) if (i < blk.length) out.push(blk[i]);
    }
    for (let i = 0; i < ecCount; i++) {
      for (const blk of ecBlocks) out.push(blk[i]);
    }
    return new Uint8Array(out);
  }

  function bchFormatBits(ecLevelBits, maskId) {
    const data = (ecLevelBits << 3) | maskId;
    let rem = data << 10;
    const poly = 0x537;
    for (let i = 14; i >= 10; i--) {
      if ((rem >>> i) & 1) rem ^= poly << (i - 10);
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function bchVersionBits(ver) {
    let rem = ver << 12;
    const poly = 0x1f25;
    for (let i = 17; i >= 12; i--) {
      if ((rem >>> i) & 1) rem ^= poly << (i - 12);
    }
    return (ver << 12) | rem;
  }

  function makeMatrix(ver) {
    const size = 21 + (ver - 1) * 4;
    const modules = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    const setFunc = (r, c, dark) => {
      if (r < 0 || r >= size || c < 0 || c >= size) return;
      modules[r][c] = dark ? 1 : 0;
      isFunc[r][c] = 1;
    };

    // Finder patterns + separators
    const drawFinder = (tr, tc) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = tr + dr;
          const c = tc + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const inBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const inInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setFunc(r, c, inOuter && (inBorder || inInner));
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Alignment patterns
    const coords = ALIGN[ver];
    for (let i = 0; i < coords.length; i++) {
      for (let j = 0; j < coords.length; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === coords.length - 1) || (i === coords.length - 1 && j === 0)) {
          continue;
        }
        const cr = coords[i];
        const cc = coords[j];
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
            setFunc(cr + dr, cc + dc, dark);
          }
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      if (!isFunc[6][i]) setFunc(6, i, i % 2 === 0);
      if (!isFunc[i][6]) setFunc(i, 6, i % 2 === 0);
    }

    // Dark module
    setFunc(size - 8, 8, true);

    // Reserve format info areas
    for (let i = 0; i < 9; i++) {
      if (!isFunc[8][i]) setFunc(8, i, false);
      if (!isFunc[i][8]) setFunc(i, 8, false);
    }
    for (let i = 0; i < 8; i++) {
      setFunc(8, size - 1 - i, false);
      setFunc(size - 1 - i, 8, false);
    }

    // Version info (V7+)
    if (ver >= 7) {
      const vBits = bchVersionBits(ver);
      for (let i = 0; i < 18; i++) {
        const bit = ((vBits >>> i) & 1) === 1;
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        setFunc(a, b, bit);
        setFunc(b, a, bit);
      }
    }

    return { size, modules, isFunc };
  }

  function placeData(matrix, codewords) {
    const { size, modules, isFunc } = matrix;
    let bitIdx = 0;
    const totalBits = codewords.length * 8;
    let upward = true;

    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        const r = upward ? size - 1 - vert : vert;
        for (let j = 0; j < 2; j++) {
          const c = right - j;
          if (!isFunc[r][c]) {
            let dark = 0;
            if (bitIdx < totalBits) {
              dark = (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
              bitIdx++;
            }
            modules[r][c] = dark;
          }
        }
      }
      upward = !upward;
    }
  }

  function maskFn(id, r, c) {
    switch (id) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function writeFormat(modules, size, maskId) {
    // Error correction Level L = 01; ISO/IEC 18004 Figure 25 (MSB bit 14 -> LSB bit 0)
    const bits = bchFormatBits(0b01, maskId);
    const bit = (idx) => (bits >>> idx) & 1;

    // Copy 1 (around top-left finder)
    for (let c = 0; c <= 5; c++) modules[8][c] = bit(14 - c);
    modules[8][7] = bit(8);
    modules[8][8] = bit(7);
    modules[7][8] = bit(6);
    for (let r = 0; r <= 5; r++) modules[r][8] = bit(r);

    // Copy 2 (bottom-left vertical + top-right horizontal)
    for (let i = 0; i < 7; i++) modules[size - 1 - i][8] = bit(14 - i);
    for (let i = 0; i < 8; i++) modules[8][size - 8 + i] = bit(7 - i);
  }

  function penaltyScore(modules, size) {
    let score = 0;
    // Rule 1: runs of same color
    const checkLine = (get) => {
      let runColor = get(0);
      let runLen = 1;
      for (let i = 1; i < size; i++) {
        const cur = get(i);
        if (cur === runColor) {
          runLen++;
        } else {
          if (runLen >= 5) score += 3 + (runLen - 5);
          runColor = cur;
          runLen = 1;
        }
      }
      if (runLen >= 5) score += 3 + (runLen - 5);
    };
    for (let r = 0; r < size; r++) checkLine((c) => modules[r][c]);
    for (let c = 0; c < size; c++) checkLine((r) => modules[r][c]);

    // Rule 2: 2x2 blocks
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = modules[r][c];
        if (v === modules[r][c + 1] && v === modules[r + 1][c] && v === modules[r + 1][c + 1]) {
          score += 3;
        }
      }
    }

    // Rule 4: dark ratio
    let dark = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) dark += modules[r][c];
    }
    const percent = (dark * 100) / (size * size);
    const k = Math.floor(Math.abs(percent - 50) / 5);
    score += k * 10;
    return score;
  }

  function generate(text) {
    const encoder = new TextEncoder();
    const bytes = encoder.encode(text);
    const ver = pickVersion(bytes.length);
    if (ver === -1) return null;

    const codewords = encodeDataBytes(bytes, ver);
    const base = makeMatrix(ver);
    placeData(base, codewords);

    let bestMask = 0;
    let bestScore = Infinity;
    let bestModules = null;

    for (let m = 0; m < 8; m++) {
      const cloned = base.modules.map((row) => row.slice());
      for (let r = 0; r < base.size; r++) {
        for (let c = 0; c < base.size; c++) {
          if (!base.isFunc[r][c] && maskFn(m, r, c)) {
            cloned[r][c] ^= 1;
          }
        }
      }
      writeFormat(cloned, base.size, m);
      const s = penaltyScore(cloned, base.size);
      if (s < bestScore) {
        bestScore = s;
        bestMask = m;
        bestModules = cloned;
      }
    }

    return { size: base.size, modules: bestModules, version: ver, mask: bestMask };
  }

  function drawToCanvas(canvas, text, options) {
    const qr = generate(text);
    if (!qr) return false;

    const quiet = (options && options.quiet) || 4;
    const targetPx = (options && options.size) || 560;
    const total = qr.size + quiet * 2;
    const scale = Math.max(3, Math.floor(targetPx / total));
    const dim = total * scale;

    canvas.width = dim;
    canvas.height = dim;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = (options && options.bg) || '#FFFFFF';
    ctx.fillRect(0, 0, dim, dim);
    ctx.fillStyle = (options && options.fg) || '#000000';

    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (qr.modules[r][c]) {
          ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
        }
      }
    }
    return true;
  }

  global.ViewHTMLQR = { generate, drawToCanvas };
})(window);
