import * as THREE from 'three';

function createCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function makeTexture(canvas, repeatX = 1, repeatY = 1, srgb = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Converts a grayscale height canvas into a seamless RGB tangent-space normal map!
 */
function heightCanvasToNormal(heightCanvas, strength = 2.6, repeatX = 1, repeatY = 1) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const ctx = heightCanvas.getContext('2d');
  const srcImg = ctx.getImageData ? ctx.getImageData(0, 0, w, h) : null;
  if (!srcImg || !srcImg.data) {
    // Graceful fallback when running in stubbed Node environment
    return makeTexture(heightCanvas, repeatX, repeatY, false);
  }
  const src = srcImg.data;
  const nCanvas = createCanvas(w, h);
  const nctx = nCanvas.getContext('2d');
  const dstImg = nctx.createImageData(w, h);
  const dst = dstImg.data;

  const sample = (x, y) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round(((-dx * invLen) * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round(((-dy * invLen) * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round(((dz * invLen) * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  nctx.putImageData(dstImg, 0, 0);
  return makeTexture(nCanvas, repeatX, repeatY, false);
}

function mulberry32(seed) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawMarbleSet(size, baseHex, veinDark, veinLight, tilesPerSide, rand) {
  const cColor = createCanvas(size, size);
  const cRough = createCanvas(size, size);
  const cHeight = createCanvas(size, size);

  const ctx = cColor.getContext('2d');
  const rctx = cRough.getContext('2d');
  const hctx = cHeight.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#222222';
  rctx.fillRect(0, 0, size, size);
  hctx.fillStyle = '#d8d8d8';
  hctx.fillRect(0, 0, size, size);

  // Subtle mineral clouds & micro-speckle
  for (let i = 0; i < 85; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 50 + rand() * 190;
    const grad = ctx.createRadialGradient(x, y, 4, x, y, rad);
    grad.addColorStop(0, i % 2 === 0 ? 'rgba(255,255,255,0.11)' : 'rgba(135,120,102,0.08)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  // Natural branching mineral veins
  for (let i = 0; i < 55; i++) {
    const isLight = i % 3 === 0;
    ctx.strokeStyle = isLight ? veinLight : veinDark;
    ctx.lineWidth = 0.6 + rand() * 2.5;
    rctx.strokeStyle = isLight ? '#2b2b2b' : '#464646';
    rctx.lineWidth = ctx.lineWidth;
    hctx.strokeStyle = isLight ? '#dfdfdf' : '#c6c6c6';
    hctx.lineWidth = ctx.lineWidth;

    let x = rand() * size;
    let y = rand() * size;
    for (const c of [ctx, rctx, hctx]) {
      c.beginPath();
      c.moveTo(x, y);
    }
    for (let s = 0; s < 9; s++) {
      x += (rand() - 0.38) * (size * 0.2);
      y += (rand() - 0.38) * (size * 0.2);
      for (const c of [ctx, rctx, hctx]) c.lineTo(x, y);
    }
    for (const c of [ctx, rctx, hctx]) c.stroke();
  }

  const step = size / tilesPerSide;
  ctx.strokeStyle = 'rgba(118, 108, 96, 0.42)';
  ctx.lineWidth = 3;
  rctx.strokeStyle = '#d4d4d4';
  rctx.lineWidth = 4;
  hctx.strokeStyle = '#484848';
  hctx.lineWidth = 5;

  for (let i = 0; i <= tilesPerSide; i++) {
    const p = i * step;
    for (const c of [ctx, rctx, hctx]) {
      c.beginPath();
      c.moveTo(p, 0);
      c.lineTo(p, size);
      c.stroke();
      c.beginPath();
      c.moveTo(0, p);
      c.lineTo(size, p);
      c.stroke();
    }
  }

  return { cColor, cRough, cHeight };
}

export function createMaterials() {
  const rand = mulberry32(2026);

  // 1. Venetian Plaster / Micro-Stucco Wall Texture + Normal Map (eliminates flat CAD walls!)
  const plCol = createCanvas(512, 512);
  const plHgt = createCanvas(512, 512);
  const plctx = plCol.getContext('2d');
  const plhctx = plHgt.getContext('2d');
  plctx.fillStyle = '#fbf9f5';
  plctx.fillRect(0, 0, 512, 512);
  plhctx.fillStyle = '#808080';
  plhctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 450; i++) {
    const px = rand() * 512;
    const py = rand() * 512;
    const rad = 18 + rand() * 55;
    const tone = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(222,216,206,0.045)';
    plctx.fillStyle = tone;
    plctx.beginPath();
    plctx.arc(px, py, rad, 0, Math.PI * 2);
    plctx.fill();
    plhctx.fillStyle = i % 2 === 0 ? 'rgba(155,155,155,0.12)' : 'rgba(105,105,105,0.12)';
    plhctx.beginPath();
    plhctx.arc(px, py, rad * 0.7, 0, Math.PI * 2);
    plhctx.fill();
  }
  for (let i = 0; i < 6500; i++) {
    const v = 110 + Math.floor(rand() * 35);
    plhctx.fillStyle = `rgb(${v},${v},${v})`;
    plhctx.fillRect(rand() * 512, rand() * 512, 2, 2);
  }
  const plasterMap = makeTexture(plCol, 3, 2, true);
  const plasterNormal = heightCanvasToNormal(plHgt, 1.35, 3, 2);

  // 2. Cream Marble Tiles + True Normal Map
  const creamSet = drawMarbleSet(1024, '#f3ecdf', 'rgba(154, 124, 88, 0.36)', 'rgba(255, 255, 255, 0.58)', 2, rand);
  const creamMarbleMap = makeTexture(creamSet.cColor, 4.5, 4.5, true);
  const creamMarbleRough = makeTexture(creamSet.cRough, 4.5, 4.5, false);
  const creamMarbleNormal = heightCanvasToNormal(creamSet.cHeight, 2.2, 4.5, 4.5);

  // 3. Grey Luxury Bathroom Tiles + Normal Map (Ref #3)
  const greySet = drawMarbleSet(1024, '#9198a0', 'rgba(60, 66, 74, 0.36)', 'rgba(248, 250, 252, 0.45)', 2, rand);
  const greyMarbleMap = makeTexture(greySet.cColor, 2.2, 2.2, true);
  const greyMarbleRough = makeTexture(greySet.cRough, 2.2, 2.2, false);
  const greyMarbleNormal = heightCanvasToNormal(greySet.cHeight, 2.2, 2.2, 2.2);

  // 4. Floral Embossed Tile Band (Ref #3) + Normal Map
  const fCol = createCanvas(1024, 256);
  const fHgt = createCanvas(1024, 256);
  const fctx = fCol.getContext('2d');
  const fhctx = fHgt.getContext('2d');
  fctx.fillStyle = '#8b9299';
  fctx.fillRect(0, 0, 1024, 256);
  fhctx.fillStyle = '#757575';
  fhctx.fillRect(0, 0, 1024, 256);
  for (let f = 0; f < 4; f++) {
    const cx = 128 + f * 256;
    const cy = 128;
    for (let l = 0; l < 4; l++) {
      const ang = (l / 4) * Math.PI * 2 + 0.4;
      for (const c of [fctx, fhctx]) {
        c.save();
        c.translate(cx + Math.cos(ang) * 62, cy + Math.sin(ang) * 62);
        c.rotate(ang);
        c.fillStyle = c === fctx ? 'rgba(65, 72, 78, 0.5)' : '#a8a8a8';
        c.beginPath();
        c.ellipse(0, 0, 34, 14, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
    }
    for (let p = 0; p < 6; p++) {
      const ang = (p / 6) * Math.PI * 2;
      for (const c of [fctx, fhctx]) {
        c.save();
        c.translate(cx + Math.cos(ang) * 40, cy + Math.sin(ang) * 40);
        c.rotate(ang);
        if (c === fctx) {
          const pg = c.createRadialGradient(0, 0, 2, 0, 0, 38);
          pg.addColorStop(0, '#fffefb');
          pg.addColorStop(1, '#d9dce0');
          c.fillStyle = pg;
        } else {
          c.fillStyle = '#ececec';
        }
        c.beginPath();
        c.ellipse(0, 0, 38, 22, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
    }
    fctx.fillStyle = '#d6ae55';
    fctx.beginPath();
    fctx.arc(cx, cy, 15, 0, Math.PI * 2);
    fctx.fill();
  }
  const floralMap = makeTexture(fCol, 3, 1, true);
  const floralNormal = heightCanvasToNormal(fHgt, 2.8, 3, 1);

  // 5. Fluted Wood + Normal Map
  const flCol = createCanvas(1024, 1024);
  const flHgt = createCanvas(1024, 1024);
  const flRgh = createCanvas(1024, 1024);
  const flctx = flCol.getContext('2d');
  const flhctx = flHgt.getContext('2d');
  const flrctx = flRgh.getContext('2d');
  for (let x = 0; x < 1024; x += 32) {
    const grad = flctx.createLinearGradient(x, 0, x + 32, 0);
    grad.addColorStop(0.0, '#1e1109');
    grad.addColorStop(0.14, '#5a3822');
    grad.addColorStop(0.5, '#92623f');
    grad.addColorStop(0.86, '#563520');
    grad.addColorStop(1.0, '#180d07');
    flctx.fillStyle = grad;
    flctx.fillRect(x, 0, 32, 1024);

    const bgrad = flhctx.createLinearGradient(x, 0, x + 32, 0);
    bgrad.addColorStop(0.0, '#1c1c1c');
    bgrad.addColorStop(0.2, '#b8b8b8');
    bgrad.addColorStop(0.5, '#ffffff');
    bgrad.addColorStop(0.8, '#b8b8b8');
    bgrad.addColorStop(1.0, '#1c1c1c');
    flhctx.fillStyle = bgrad;
    flhctx.fillRect(x, 0, 32, 1024);

    const rgrad = flrctx.createLinearGradient(x, 0, x + 32, 0);
    rgrad.addColorStop(0.0, '#d0d0d0');
    rgrad.addColorStop(0.5, '#686868');
    rgrad.addColorStop(1.0, '#d0d0d0');
    flrctx.fillStyle = rgrad;
    flrctx.fillRect(x, 0, 32, 1024);
  }
  const flutedWoodMap = makeTexture(flCol, 2.2, 1, true);
  const flutedWoodNormal = heightCanvasToNormal(flHgt, 3.4, 2.2, 1);
  const flutedWoodRough = makeTexture(flRgh, 2.2, 1, false);

  // 6. Smooth Rich Walnut Grain + Normal Map
  const wCol = createCanvas(1024, 1024);
  const wHgt = createCanvas(1024, 1024);
  const wctx = wCol.getContext('2d');
  const whctx = wHgt.getContext('2d');
  wctx.fillStyle = '#623b22';
  wctx.fillRect(0, 0, 1024, 1024);
  whctx.fillStyle = '#909090';
  whctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 240; i++) {
    const dark = i % 2 === 0;
    wctx.strokeStyle = dark ? 'rgba(30, 15, 7, 0.36)' : 'rgba(148, 96, 56, 0.28)';
    wctx.lineWidth = 1.5 + rand() * 4;
    whctx.strokeStyle = dark ? '#646464' : '#b8b8b8';
    whctx.lineWidth = wctx.lineWidth;
    const x = rand() * 1024;
    for (const c of [wctx, whctx]) {
      c.beginPath();
      c.moveTo(x, 0);
      c.bezierCurveTo(x + (rand() - 0.5) * 65, 340, x + (rand() - 0.5) * 65, 680, x, 1024);
      c.stroke();
    }
  }
  const walnutMap = makeTexture(wCol, 1, 1, true);
  const walnutNormal = heightCanvasToNormal(wHgt, 1.8, 1, 1);

  // 7. Cream Travertine Stacked Stone Relief + Sharp Chiseled Normal Map
  const sCol = createCanvas(1024, 1024);
  const sHgt = createCanvas(1024, 1024);
  const sRgh = createCanvas(1024, 1024);
  const sctx = sCol.getContext('2d');
  const shctx = sHgt.getContext('2d');
  const srctx = sRgh.getContext('2d');
  sctx.fillStyle = '#d6ccbc';
  sctx.fillRect(0, 0, 1024, 1024);
  shctx.fillStyle = '#484848';
  shctx.fillRect(0, 0, 1024, 1024);
  srctx.fillStyle = '#d8d8d8';
  srctx.fillRect(0, 0, 1024, 1024);

  const rowH = 64;
  for (let row = 0; row < 1024 / rowH; row++) {
    let x = (row % 2) * -80;
    const y = row * rowH;
    while (x < 1024) {
      const w = 130 + Math.floor(rand() * 180);
      const cw = Math.min(w - 6, 1024 - x - 6);
      if (cw > 12 && x >= -100) {
        const dx = Math.max(0, x + 3);
        const dw = Math.min(cw, 1024 - dx);
        const tone = 198 + Math.floor(rand() * 32);
        const hgt = 155 + Math.floor(rand() * 90);
        sctx.fillStyle = `rgb(${tone}, ${tone - 8}, ${tone - 18})`;
        sctx.fillRect(dx, y + 3, dw, rowH - 6);
        shctx.fillStyle = `rgb(${hgt},${hgt},${hgt})`;
        shctx.fillRect(dx + 2, y + 5, Math.max(2, dw - 4), rowH - 10);
        for (let p = 0; p < 22; p++) {
          sctx.fillStyle = 'rgba(110, 96, 80, 0.18)';
          sctx.fillRect(dx + rand() * Math.max(2, dw - 10), y + 5 + rand() * (rowH - 12), 6 + rand() * 16, 2.5);
          shctx.fillStyle = 'rgba(85, 85, 85, 0.35)';
          shctx.fillRect(dx + rand() * Math.max(2, dw - 10), y + 5 + rand() * (rowH - 12), 5 + rand() * 12, 2.5);
        }
      }
      x += w;
    }
  }
  const stoneMap = makeTexture(sCol, 2.4, 2.6, true);
  const stoneNormal = heightCanvasToNormal(sHgt, 4.0, 2.4, 2.6);
  const stoneRough = makeTexture(sRgh, 2.4, 2.6, false);

  // 8. Dark Basalt Split-Face Stone + Deep Chiseled Normal Map (Image 2 Stair Atrium!)
  const dsCol = createCanvas(1024, 1024);
  const dsHgt = createCanvas(1024, 1024);
  const dsctx = dsCol.getContext('2d');
  const dshctx = dsHgt.getContext('2d');
  dsctx.fillStyle = '#222429';
  dsctx.fillRect(0, 0, 1024, 1024);
  dshctx.fillStyle = '#262626';
  dshctx.fillRect(0, 0, 1024, 1024);
  const dsRow = 85;
  for (let row = 0; row < 1024 / dsRow; row++) {
    let x = (row % 2) * -95;
    const y = row * dsRow;
    while (x < 1024) {
      const w = 150 + Math.floor(rand() * 200);
      const dx = Math.max(0, x + 3);
      const dw = Math.min(w - 6, 1024 - dx);
      if (dw > 12) {
        const v = 42 + Math.floor(rand() * 26);
        const bv = 130 + Math.floor(rand() * 120);
        dsctx.fillStyle = `rgb(${v + 4}, ${v + 2}, ${v})`;
        dsctx.fillRect(dx, y + 3, dw, dsRow - 6);
        dshctx.fillStyle = `rgb(${bv},${bv},${bv})`;
        dshctx.fillRect(dx + 3, y + 6, Math.max(4, dw - 6), dsRow - 12);
        for (let p = 0; p < 24; p++) {
          dsctx.fillStyle = rand() > 0.5 ? 'rgba(14,15,18,0.34)' : 'rgba(90,94,100,0.16)';
          dsctx.fillRect(dx + rand() * Math.max(4, dw - 14), y + 6 + rand() * (dsRow - 14), 10 + rand() * 24, 4);
          dshctx.fillStyle = rand() > 0.5 ? 'rgba(60,60,60,0.45)' : 'rgba(235,235,235,0.28)';
          dshctx.fillRect(dx + rand() * Math.max(4, dw - 14), y + 6 + rand() * (dsRow - 14), 10 + rand() * 22, 4);
        }
      }
      x += w;
    }
  }
  const darkStoneMap = makeTexture(dsCol, 2, 2.5, true);
  const darkStoneNormal = heightCanvasToNormal(dsHgt, 4.5, 2, 2.5);

  // 9. Warm Natural Oak Wood Plank Flooring + V-Groove Normal Map
  const okCol = createCanvas(1024, 1024);
  const okHgt = createCanvas(1024, 1024);
  const okRgh = createCanvas(1024, 1024);
  const okctx = okCol.getContext('2d');
  const okhctx = okHgt.getContext('2d');
  const okrctx = okRgh.getContext('2d');
  okctx.fillStyle = '#c8a378';
  okctx.fillRect(0, 0, 1024, 1024);
  okhctx.fillStyle = '#c0c0c0';
  okhctx.fillRect(0, 0, 1024, 1024);
  okrctx.fillStyle = '#5c5c5c';
  okrctx.fillRect(0, 0, 1024, 1024);
  const plankH = 64;
  for (let row = 0; row < 1024 / plankH; row++) {
    const y = row * plankH;
    let x = (row % 2) * -180;
    while (x < 1024) {
      const pw = 340 + Math.floor(rand() * 140);
      const tone = Math.floor((rand() - 0.5) * 28);
      okctx.fillStyle = `rgb(${198 + tone}, ${160 + Math.round(tone * 0.85)}, ${116 + Math.round(tone * 0.7)})`;
      okctx.fillRect(x + 1, y + 1, pw - 2, plankH - 2);
      okrctx.fillStyle = `rgb(${84 + (tone % 20)}, ${84 + (tone % 20)}, ${84 + (tone % 20)})`;
      okrctx.fillRect(x + 1, y + 1, pw - 2, plankH - 2);
      for (let g = 0; g < 8; g++) {
        okctx.strokeStyle = 'rgba(116, 80, 44, 0.2)';
        okctx.lineWidth = 1.4;
        okctx.beginPath();
        okctx.moveTo(x + 4, y + 6 + g * 7.5);
        okctx.lineTo(x + pw - 4, y + 6 + g * 7.5 + (rand() - 0.5) * 4);
        okctx.stroke();

        okhctx.strokeStyle = 'rgba(155, 155, 155, 0.35)';
        okhctx.lineWidth = 1.2;
        okhctx.beginPath();
        okhctx.moveTo(x + 4, y + 6 + g * 7.5);
        okhctx.lineTo(x + pw - 4, y + 6 + g * 7.5);
        okhctx.stroke();
      }
      okhctx.strokeStyle = '#383838';
      okhctx.lineWidth = 3;
      okhctx.strokeRect(x, y, pw, plankH);
      x += pw;
    }
  }
  const oakMap = makeTexture(okCol, 4.5, 4.5, true);
  const oakNormal = heightCanvasToNormal(okHgt, 2.5, 4.5, 4.5);
  const oakRough = makeTexture(okRgh, 4.5, 4.5, false);

  // 10. Charcoal Slate Architectural Cladding + Normal Map
  const chCol = createCanvas(512, 512);
  const chHgt = createCanvas(512, 512);
  const chctx = chCol.getContext('2d');
  const chhctx = chHgt.getContext('2d');
  chctx.fillStyle = '#28313f';
  chctx.fillRect(0, 0, 512, 512);
  chhctx.fillStyle = '#d0d0d0';
  chhctx.fillRect(0, 0, 512, 512);
  chctx.strokeStyle = '#151b24';
  chctx.lineWidth = 4;
  chhctx.strokeStyle = '#383838';
  chhctx.lineWidth = 5;
  for (let i = 0; i <= 512; i += 128) {
    chctx.strokeRect(i, 0, 128, 256);
    chctx.strokeRect(i, 256, 128, 256);
    chhctx.strokeRect(i, 0, 128, 256);
    chhctx.strokeRect(i, 256, 128, 256);
  }
  const charcoalMap = makeTexture(chCol, 2, 2, true);
  const charcoalNormal = heightCanvasToNormal(chHgt, 2.8, 2, 2);

  // 11. Micro-Woven Fabric & Linen Normal Map
  const fWeave = createCanvas(512, 512);
  const fwctx = fWeave.getContext('2d');
  fwctx.fillStyle = '#808080';
  fwctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 6) {
    fwctx.fillStyle = y % 12 === 0 ? '#a8a8a8' : '#5e5e5e';
    fwctx.fillRect(0, y, 512, 3);
  }
  for (let x = 0; x < 512; x += 6) {
    fwctx.fillStyle = x % 12 === 0 ? 'rgba(215,215,215,0.45)' : 'rgba(55,55,55,0.45)';
    fwctx.fillRect(x, 0, 3, 512);
  }
  const fabricNormal = heightCanvasToNormal(fWeave, 1.8, 6, 6);

  // 12. Artisanal Speckled Ceramic Stoneware Texture + Normal Map (for Vases Image 2!)
  const cerCol = createCanvas(512, 512);
  const cerHgt = createCanvas(512, 512);
  const cctx = cerCol.getContext('2d');
  const ch2ctx = cerHgt.getContext('2d');
  cctx.fillStyle = '#ebe2d4';
  cctx.fillRect(0, 0, 512, 512);
  ch2ctx.fillStyle = '#909090';
  ch2ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4200; i++) {
    const sx = rand() * 512;
    const sy = rand() * 512;
    const r = 0.8 + rand() * 1.8;
    cctx.fillStyle = i % 4 === 0 ? 'rgba(92, 76, 58, 0.42)' : 'rgba(178, 162, 140, 0.28)';
    cctx.fillRect(sx, sy, r, r);
    ch2ctx.fillStyle = i % 2 === 0 ? '#a8a8a8' : '#727272';
    ch2ctx.fillRect(sx, sy, r, r);
  }
  const ceramicMap = makeTexture(cerCol, 2, 2, true);
  const ceramicNormal = heightCanvasToNormal(cerHgt, 1.5, 2, 2);

  // 13. Luxury Abstract Textured Rug + Normal Map
  const rCol = createCanvas(1024, 1024);
  const rctx = rCol.getContext('2d');
  rctx.fillStyle = '#d4ccc0';
  rctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 7500; i++) {
    rctx.fillStyle =
      i % 3 === 0 ? 'rgba(124, 115, 105, 0.22)' : i % 3 === 1 ? 'rgba(248, 244, 236, 0.3)' : 'rgba(192, 168, 130, 0.18)';
    rctx.fillRect(rand() * 1024, rand() * 1024, 10 + rand() * 28, 5 + rand() * 14);
  }
  rctx.strokeStyle = 'rgba(188, 154, 96, 0.56)';
  rctx.lineWidth = 18;
  rctx.strokeRect(28, 28, 968, 968);
  const rugMap = makeTexture(rCol, 1, 1, true);

  // 14. Gaming Grid Rug
  const grCol = createCanvas(1024, 1024);
  const grctx = grCol.getContext('2d');
  grctx.fillStyle = '#141720';
  grctx.fillRect(0, 0, 1024, 1024);
  grctx.strokeStyle = 'rgba(92, 225, 230, 0.35)';
  grctx.lineWidth = 4;
  for (let g = 64; g < 1024; g += 128) {
    grctx.beginPath();
    grctx.moveTo(g, 0);
    grctx.lineTo(g, 1024);
    grctx.stroke();
    grctx.beginPath();
    grctx.moveTo(0, g);
    grctx.lineTo(1024, g);
    grctx.stroke();
  }
  grctx.strokeStyle = '#b44cff';
  grctx.lineWidth = 14;
  grctx.strokeRect(22, 22, 980, 980);
  const gamingRugMap = makeTexture(grCol, 1, 1, true);

  // 15. Wet Reflective Asphalt Road
  const rdCol = createCanvas(1024, 1024);
  const rdRgh = createCanvas(1024, 1024);
  const rdctx = rdCol.getContext('2d');
  const rdrctx = rdRgh.getContext('2d');
  rdctx.fillStyle = '#24272f';
  rdctx.fillRect(0, 0, 1024, 1024);
  rdrctx.fillStyle = '#686868';
  rdrctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 9000; i++) {
    const v = 26 + Math.floor(rand() * 28);
    rdctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    rdctx.fillRect(rand() * 1024, rand() * 1024, 4, 4);
  }
  for (let p = 0; p < 28; p++) {
    const px = rand() * 1024;
    const py = rand() * 1024;
    const pr = 50 + rand() * 160;
    const g = rdrctx.createRadialGradient(px, py, 5, px, py, pr);
    g.addColorStop(0, '#101010');
    g.addColorStop(1, 'rgba(104,104,104,0)');
    rdrctx.fillStyle = g;
    rdrctx.fillRect(0, 0, 1024, 1024);
  }
  rdctx.fillStyle = 'rgba(235, 222, 185, 0.58)';
  rdctx.fillRect(36, 496, 380, 24);
  rdctx.fillRect(560, 496, 380, 24);
  const roadMap = makeTexture(rdCol, 4, 1, true);
  const roadRough = makeTexture(rdRgh, 4, 1, false);

  // 16. Grass Lawn
  const gsCol = createCanvas(1024, 1024);
  const gsctx = gsCol.getContext('2d');
  gsctx.fillStyle = '#38582e';
  gsctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 14000; i++) {
    gsctx.fillStyle = rand() > 0.5 ? 'rgba(84,128,62,0.35)' : 'rgba(32,60,26,0.4)';
    gsctx.fillRect(rand() * 1024, rand() * 1024, 4, 9);
  }
  const grassMap = makeTexture(gsCol, 12, 12, true);

  // 17. Botanical Art & Screens
  function makeBotanicalArt(variant) {
    const c = createCanvas(640, 880);
    const ctx = c.getContext('2d');
    const bg = variant === 2 ? '#e9d8cf' : '#f4ebe3';
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 640, 880);

    // Warm blush & terracotta architectural geometric blocks
    ctx.fillStyle = variant === 0 ? '#d8a69d' : variant === 1 ? '#cfa08c' : '#962235';
    ctx.beginPath();
    ctx.arc(460, 240, 175, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = variant === 2 ? '#c9b3a3' : '#b45c50';
    ctx.beginPath();
    ctx.arc(140, 880, 250, Math.PI, 0);
    ctx.fill();

    // Sculpted botanical ginkgo & magnolia leaf fans in deep burgundy, rose & ivory
    const leaves =
      variant === 0
        ? [
            { x: 250, y: 260, ang: -0.35, s: 1.05, col: '#d89a90' },
            { x: 375, y: 315, ang: 0.28, s: 0.92, col: '#69091e' },
            { x: 215, y: 420, ang: -0.48, s: 0.88, col: '#de9d92' },
            { x: 405, y: 495, ang: 0.35, s: 0.98, col: '#e2c5af' },
            { x: 245, y: 555, ang: -0.25, s: 0.82, col: '#5c0618' }
          ]
        : [
            { x: 320, y: 245, ang: 0.0, s: 1.08, col: '#5b091c' },
            { x: 215, y: 365, ang: -0.58, s: 0.9, col: '#2d1c1d' },
            { x: 425, y: 375, ang: 0.56, s: 0.92, col: '#7a1026' },
            { x: 225, y: 505, ang: -0.52, s: 0.85, col: '#700d21' },
            { x: 410, y: 525, ang: 0.48, s: 0.86, col: '#2a1b1c' }
          ];

    ctx.strokeStyle = '#1e1918';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(320, 810);
    ctx.quadraticCurveTo(310, 540, 320, 255);
    ctx.stroke();

    for (const lf of leaves) {
      ctx.beginPath();
      ctx.moveTo(320, Math.min(780, lf.y + 185));
      ctx.quadraticCurveTo(lf.x, lf.y + 70, lf.x, lf.y);
      ctx.stroke();

      ctx.save();
      ctx.translate(lf.x, lf.y);
      ctx.rotate(lf.ang);
      ctx.fillStyle = lf.col;
      ctx.beginPath();
      ctx.moveTo(0, 12 * lf.s);
      ctx.bezierCurveTo(-82 * lf.s, -18 * lf.s, -64 * lf.s, -118 * lf.s, 0, -104 * lf.s);
      ctx.bezierCurveTo(64 * lf.s, -118 * lf.s, 82 * lf.s, -18 * lf.s, 0, 12 * lf.s);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,245,235,0.22)';
      ctx.lineWidth = 2;
      for (let v = -2; v <= 2; v++) {
        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.lineTo(v * 20 * lf.s, -86 * lf.s);
        ctx.stroke();
      }
      ctx.restore();
    }
    return makeTexture(c, 1, 1, true);
  }

  // 18. Contrast Botanical Damask Living Rug (Image #6)
  const drCol = createCanvas(1024, 1024);
  const drctx = drCol.getContext('2d');
  drctx.fillStyle = '#efe9df';
  drctx.fillRect(0, 0, 1024, 1024);
  drctx.fillStyle = '#191b1f';
  drctx.fillRect(88, 88, 848, 848);
  drctx.strokeStyle = '#d7cdbd';
  drctx.lineWidth = 10;
  drctx.strokeRect(112, 112, 800, 800);
  for (let i = 0; i < 64; i++) {
    const cx = 180 + ((i % 8) * 95);
    const cy = 180 + (Math.floor(i / 8) * 95);
    drctx.save();
    drctx.translate(cx, cy);
    drctx.rotate((i % 3) * 0.8);
    drctx.fillStyle = 'rgba(235, 227, 214, 0.86)';
    for (let p = 0; p < 4; p++) {
      drctx.rotate(Math.PI / 2);
      drctx.beginPath();
      drctx.ellipse(20, 0, 20, 8, 0.3, 0, Math.PI * 2);
      drctx.fill();
    }
    drctx.restore();
  }
  const patternRugMap = makeTexture(drCol, 1, 1, true);

  // 19. Warm Greige Travertine Bathroom Stone & Micro-Ribbed Shower Wall (Image #4)
  const grSet = drawMarbleSet(1024, '#afa89d', 'rgba(122, 115, 104, 0.25)', 'rgba(225, 219, 210, 0.35)', 2, rand);
  const greigeStoneMap = makeTexture(grSet.cColor, 2.2, 2.2, true);
  const greigeStoneRough = makeTexture(grSet.cRough, 2.2, 2.2, false);
  const greigeStoneNormal = heightCanvasToNormal(grSet.cHeight, 1.8, 2.2, 2.2);

  const rbtCol = createCanvas(512, 512);
  const rbtHgt = createCanvas(512, 512);
  const rbtctx = rbtCol.getContext('2d');
  const rbthctx = rbtHgt.getContext('2d');
  for (let y = 0; y < 512; y += 16) {
    rbtctx.fillStyle = '#9e978d';
    rbtctx.fillRect(0, y, 512, 16);
    rbtctx.fillStyle = '#7e776e';
    rbtctx.fillRect(0, y, 512, 3);
    rbthctx.fillStyle = '#cfcfcf';
    rbthctx.fillRect(0, y + 3, 512, 13);
    rbthctx.fillStyle = '#555555';
    rbthctx.fillRect(0, y, 512, 3);
  }
  const ribbedGreigeMap = makeTexture(rbtCol, 2, 2, true);
  const ribbedGreigeNormal = heightCanvasToNormal(rbtHgt, 3.0, 2, 2);

  // 20. Curated Burgundy Gallery, Terracotta Boho Sun & Architectural Poster Collection (0..8)
  function makeWarmAbstractArt(variant) {
    const c = createCanvas(640, 880);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f3eae2';
    ctx.fillRect(0, 0, 640, 880);

    if (variant === 0) {
      // Blush & Deep Burgundy Ginkgo Trio (#1 top-left gallery)
      ctx.fillStyle = '#dfcbbd';
      ctx.beginPath();
      ctx.arc(540, 180, 145, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a86752';
      ctx.beginPath();
      ctx.arc(140, 880, 210, Math.PI, 0);
      ctx.fill();
      const fans = [
        [240, 265, -0.32, 1.1, '#d88e88'],
        [375, 325, 0.22, 0.92, '#62081c'],
        [210, 445, -0.42, 0.9, '#db948c'],
        [435, 525, 0.34, 0.95, '#e8cbb7'],
        [195, 625, -0.25, 0.85, '#68081e']
      ];
      ctx.strokeStyle = '#201918';
      ctx.lineWidth = 4;
      for (const [fx, fy, rot, sc, col] of fans) {
        ctx.beginPath();
        ctx.moveTo(310, 860);
        ctx.quadraticCurveTo(fx + 20, fy + 160, fx, fy);
        ctx.stroke();
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(rot);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(0, 16);
        ctx.bezierCurveTo(-110 * sc, -30 * sc, -85 * sc, -135 * sc, 0, -110 * sc);
        ctx.bezierCurveTo(85 * sc, -135 * sc, 110 * sc, -30 * sc, 0, 16);
        ctx.fill();
        ctx.restore();
      }
    } else if (variant === 1) {
      // Minimalist Back Silhouette & Crimson Drape (#1 top-center centerpiece)
      ctx.fillStyle = '#f6ece5';
      ctx.fillRect(0, 0, 640, 880);
      ctx.strokeStyle = '#1b1615';
      ctx.lineWidth = 4;
      // Hair bun & head outline
      ctx.fillStyle = '#1b1615';
      ctx.beginPath();
      ctx.arc(280, 235, 86, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(345, 290, 82, 0, Math.PI * 2);
      ctx.stroke();
      // Neck & bare shoulder contour
      ctx.beginPath();
      ctx.moveTo(295, 345);
      ctx.quadraticCurveTo(285, 420, 165, 515);
      ctx.quadraticCurveTo(155, 600, 195, 690);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(385, 365);
      ctx.quadraticCurveTo(400, 425, 465, 470);
      ctx.stroke();
      // Sweeping deep burgundy draped shawl
      const gDrape = ctx.createLinearGradient(90, 500, 560, 880);
      gDrape.addColorStop(0, '#780920');
      gDrape.addColorStop(1, '#440310');
      ctx.fillStyle = gDrape;
      ctx.beginPath();
      ctx.moveTo(510, 445);
      ctx.bezierCurveTo(375, 445, 290, 610, 95, 880);
      ctx.lineTo(540, 880);
      ctx.bezierCurveTo(560, 660, 555, 500, 510, 445);
      ctx.fill();
      ctx.strokeStyle = '#260108';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(495, 520);
      ctx.quadraticCurveTo(360, 660, 225, 880);
      ctx.stroke();
    } else if (variant === 2) {
      // Luminous Cream Magnolias on Split Wine-Crimson Canvas (#1 bottom-right)
      ctx.fillStyle = '#6f061f';
      ctx.fillRect(0, 0, 320, 880);
      ctx.fillStyle = '#cbb3a2';
      ctx.fillRect(320, 0, 320, 880);
      const drawBloom = (bx, by, sc) => {
        ctx.save();
        ctx.translate(bx, by);
        for (let p = 0; p < 6; p++) {
          ctx.rotate((Math.PI * 2) / 6);
          ctx.fillStyle = p % 2 === 0 ? '#faf1e7' : '#ebd3bf';
          ctx.beginPath();
          ctx.ellipse(0, -68 * sc, 36 * sc, 72 * sc, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#d4a14a';
        ctx.beginPath();
        ctx.arc(0, 0, 22 * sc, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      ctx.strokeStyle = '#181414';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(320, 880);
      ctx.quadraticCurveTo(280, 620, 395, 240);
      ctx.stroke();
      for (const [lx, ly, lr] of [
        [240, 620, -0.8],
        [445, 575, 0.75],
        [210, 450, -0.7],
        [485, 365, 0.7]
      ]) {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(lr);
        ctx.fillStyle = '#1a1817';
        ctx.beginPath();
        ctx.ellipse(0, -52, 22, 58, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      drawBloom(240, 470, 1.05);
      drawBloom(405, 240, 1.0);
    } else if (variant === 3) {
      // Matte-Black Urn & Horizontal Earth Stripes (#1 bottom-left)
      ctx.fillStyle = '#f2e6dc';
      ctx.fillRect(0, 0, 640, 880);
      ctx.fillStyle = '#dcc1ad';
      ctx.beginPath();
      ctx.arc(375, 420, 165, Math.PI, 0);
      ctx.lineTo(540, 740);
      ctx.lineTo(210, 740);
      ctx.fill();
      ctx.fillStyle = '#d99e8e';
      ctx.beginPath();
      ctx.arc(140, 740, 115, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = '#201917';
      ctx.lineWidth = 7;
      for (let r = 0; r < 4; r++) {
        ctx.beginPath();
        ctx.moveTo(35, 750 + r * 26);
        ctx.lineTo(605, 750 + r * 26);
        ctx.stroke();
      }
      ctx.fillStyle = '#171514';
      ctx.beginPath();
      ctx.ellipse(275, 620, 92, 132, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(245, 455, 60, 48);
      ctx.strokeStyle = '#201917';
      ctx.lineWidth = 4;
      for (const a of [-0.45, -0.15, 0.15, 0.48]) {
        ctx.beginPath();
        ctx.moveTo(275, 460);
        ctx.quadraticCurveTo(275 + a * 180, 320, 275 + a * 340, 175);
        ctx.stroke();
        ctx.fillStyle = '#251e1c';
        ctx.beginPath();
        ctx.arc(275 + a * 320, 195, 11, 0, Math.PI * 2);
        ctx.arc(275 + a * 260, 250, 9, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (variant === 4) {
      // Boho Sunburst Rays on Warm Linen (#3 center)
      ctx.fillStyle = '#efe7dc';
      ctx.fillRect(0, 0, 640, 880);
      ctx.strokeStyle = '#b46f3c';
      ctx.lineWidth = 5;
      for (let i = 0; i < 32; i++) {
        const ang = (i / 32) * Math.PI * 2;
        const rIn = 148;
        const rOut = i % 2 === 0 ? 310 : 250;
        ctx.beginPath();
        ctx.moveTo(320 + Math.cos(ang) * rIn, 440 + Math.sin(ang) * rIn);
        ctx.lineTo(320 + Math.cos(ang) * rOut, 440 + Math.sin(ang) * rOut);
        ctx.stroke();
      }
      ctx.fillStyle = '#c47e49';
      ctx.beginPath();
      ctx.arc(320, 440, 122, 0, Math.PI * 2);
      ctx.fill();
      for (const py of [82, 116, 764, 798]) {
        ctx.beginPath();
        ctx.arc(320, py, 9, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (variant === 5) {
      // Boho Concentric Rainbow Arch, Terracotta Sun & Olive Branch (#3 top-left)
      ctx.fillStyle = '#efe7db';
      ctx.fillRect(0, 0, 640, 880);
      ctx.fillStyle = '#dfcfb9';
      ctx.beginPath();
      ctx.arc(320, 320, 235, Math.PI, 0);
      ctx.lineTo(555, 880);
      ctx.lineTo(85, 880);
      ctx.fill();
      ctx.fillStyle = '#aa6437';
      ctx.beginPath();
      ctx.arc(320, 235, 92, 0, Math.PI * 2);
      ctx.fill();
      for (let r = 0; r < 6; r++) {
        ctx.strokeStyle = r % 2 === 0 ? '#a96c3e' : '#c99c6d';
        ctx.lineWidth = 10;
        const rad = 220 - r * 28;
        ctx.beginPath();
        ctx.arc(320, 610, rad, Math.PI, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(320 - rad, 610);
        ctx.lineTo(320 - rad, 880);
        ctx.moveTo(320 + rad, 610);
        ctx.lineTo(320 + rad, 880);
        ctx.stroke();
      }
      ctx.strokeStyle = '#2b281e';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(110, 880);
      ctx.quadraticCurveTo(135, 580, 165, 290);
      ctx.stroke();
      for (let i = 0; i < 9; i++) {
        const ly = 365 + i * 52;
        const side = i % 2 === 0 ? 1 : -1;
        ctx.save();
        ctx.translate(145, ly);
        ctx.rotate(side * 0.62);
        ctx.fillStyle = '#333626';
        ctx.beginPath();
        ctx.ellipse(side * 46, 0, 44, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (variant === 6) {
      // Stacked Terracotta Half-Moons & Striped Minimalist Arch (#3 top-center)
      ctx.fillStyle = '#efe7dc';
      ctx.fillRect(0, 0, 640, 880);
      ctx.fillStyle = '#b46c3d';
      ctx.beginPath();
      ctx.arc(320, 175, 56, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cab599';
      ctx.beginPath();
      ctx.arc(320, 265, 118, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#a35d35';
      ctx.beginPath();
      ctx.arc(320, 415, 152, 0, Math.PI);
      ctx.fill();
      ctx.strokeStyle = '#1b1817';
      ctx.lineWidth = 6;
      for (let x = 135; x <= 505; x += 22) {
        const dx = (x - 320) / 190;
        const topY = 820 - Math.sqrt(Math.max(0, 1 - dx * dx)) * 210;
        ctx.beginPath();
        ctx.moveTo(x, 825);
        ctx.lineTo(x, topY);
        ctx.stroke();
      }
    } else if (variant === 7) {
      // Architectural Terracotta Steps & Courtyard Palm (#4 geometric stairs)
      ctx.fillStyle = '#dfd0c2';
      ctx.fillRect(0, 0, 640, 880);
      ctx.fillStyle = '#d19863';
      ctx.beginPath();
      ctx.arc(170, 200, 72, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6f3e26';
      ctx.beginPath();
      ctx.arc(410, 355, 145, Math.PI, 0);
      ctx.lineTo(555, 760);
      ctx.lineTo(265, 760);
      ctx.fill();
      ctx.fillStyle = '#dfd0c2';
      ctx.beginPath();
      ctx.arc(410, 455, 76, Math.PI, 0);
      ctx.lineTo(486, 760);
      ctx.lineTo(334, 760);
      ctx.fill();
      ctx.fillStyle = '#cb854c';
      for (let s = 0; s < 5; s++) {
        ctx.fillRect(60 + s * 64, 780 - s * 46, 360 - s * 64, 48);
      }
      ctx.fillStyle = '#381f14';
      ctx.beginPath();
      ctx.ellipse(165, 585, 42, 68, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2d251b';
      ctx.lineWidth = 4;
      for (let p = -3; p <= 3; p++) {
        ctx.beginPath();
        ctx.moveTo(165, 520);
        ctx.quadraticCurveTo(165 + p * 22, 430, 165 + p * 38, 390 + Math.abs(p) * 14);
        ctx.stroke();
      }
    } else {
      // Twin Pottery Amphoras & Monstera Palm inside Earthy Arch (#4 bottom-center/right)
      ctx.fillStyle = '#ede0d3';
      ctx.fillRect(0, 0, 640, 880);
      ctx.fillStyle = '#c9b29e';
      ctx.beginPath();
      ctx.arc(320, 325, 195, Math.PI, 0);
      ctx.lineTo(515, 765);
      ctx.lineTo(125, 765);
      ctx.fill();
      ctx.strokeStyle = '#4e2918';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(320, 315, 222, Math.PI, 0);
      ctx.moveTo(98, 315);
      ctx.lineTo(98, 765);
      ctx.moveTo(542, 315);
      ctx.lineTo(542, 765);
      ctx.stroke();
      // Left clay amphora
      ctx.fillStyle = '#60321c';
      ctx.beginPath();
      ctx.ellipse(275, 650, 74, 112, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(245, 495, 60, 56);
      // Right smaller sand vessel
      ctx.fillStyle = '#aa6e43';
      ctx.beginPath();
      ctx.ellipse(415, 685, 56, 78, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(393, 575, 44, 42);
      // Crisp sculptural botanical leaf rising inside arch
      ctx.fillStyle = '#311a0f';
      ctx.beginPath();
      ctx.ellipse(275, 345, 78, 128, -0.08, 0, Math.PI * 2);
      ctx.fill();
    }
    return makeTexture(c, 1, 1, true);
  }

  // 21. Terracotta Botanical Arch Mural (GF Bedroom Theme), Lotus Circle Relief (Ice-Blue Suite), Calm Golden Tree (Espresso Suite)
  function makeTerracottaArchMural() {
    const c = createCanvas(640, 880);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#cf9e88';
    ctx.fillRect(0, 0, 640, 880);
    ctx.fillStyle = '#d9b5a0';
    ctx.beginPath();
    ctx.arc(320, 340, 220, Math.PI, 0);
    ctx.lineTo(540, 880);
    ctx.lineTo(100, 880);
    ctx.fill();
    ctx.fillStyle = '#bd7b60';
    ctx.beginPath();
    ctx.arc(410, 690, 175, Math.PI, 0);
    ctx.lineTo(585, 880);
    ctx.lineTo(235, 880);
    ctx.fill();
    ctx.strokeStyle = '#7b4832';
    ctx.lineWidth = 6;
    for (const [bx, ex, ang] of [[140, 290, -0.4], [480, 320, 0.35], [320, 415, 0.2]]) {
      ctx.beginPath();
      ctx.moveTo(bx, 880);
      ctx.quadraticCurveTo(bx + (ex - bx) * 0.5, 580, ex, 290);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const py = 360 + i * 72;
        ctx.save();
        ctx.translate(bx + (ex - bx) * (1 - i * 0.14), py);
        ctx.rotate(ang + (i % 2 ? 0.5 : -0.5));
        ctx.fillStyle = i % 2 ? '#985942' : '#85785d';
        ctx.beginPath();
        ctx.ellipse(38, 0, 38, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    return makeTexture(c, 1, 1, true);
  }

  function makeLotusCircleArt() {
    const c = createCanvas(640, 640);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#8b959e';
    ctx.fillRect(0, 0, 640, 640);
    ctx.strokeStyle = '#d8dee3';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(320, 320, 295, 0, Math.PI * 2);
    ctx.stroke();
    const drawLotus = (lx, ly, sc) => {
      ctx.save();
      ctx.translate(lx, ly);
      for (let p = -3; p <= 3; p++) {
        ctx.save();
        ctx.rotate(p * 0.28);
        ctx.fillStyle = p === 0 ? '#fafbfc' : '#dfe5eb';
        ctx.beginPath();
        ctx.ellipse(0, -68 * sc, 24 * sc, 72 * sc, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    };
    ctx.fillStyle = '#737d87';
    ctx.beginPath();
    ctx.ellipse(320, 490, 210, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    drawLotus(360, 455, 1.15);
    drawLotus(235, 310, 0.72);
    drawLotus(455, 290, 0.45);
    return makeTexture(c, 1, 1, true);
  }

  function makeLandscapeWarmTree() {
    const c = createCanvas(768, 600);
    const ctx = c.getContext('2d');
    const sky = ctx.createLinearGradient(0, 0, 0, 420);
    sky.addColorStop(0, '#eee6da');
    sky.addColorStop(1, '#d7c3a8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 768, 600);
    ctx.fillStyle = '#c2b098';
    ctx.beginPath();
    ctx.arc(460, 260, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a725a';
    ctx.fillRect(0, 425, 768, 175);
    ctx.fillStyle = '#9c7852';
    ctx.beginPath();
    ctx.arc(430, 250, 95, 0, Math.PI * 2);
    ctx.arc(365, 275, 70, 0, Math.PI * 2);
    ctx.arc(495, 280, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3f2e1f';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(430, 430);
    ctx.quadraticCurveTo(422, 340, 430, 250);
    ctx.stroke();
    return makeTexture(c, 1, 1, true);
  }

  const terracottaMuralTex = makeTerracottaArchMural();
  const lotusCircleTex = makeLotusCircleArt();
  const landscapeTreeTex = makeLandscapeWarmTree();

  const tvCol = createCanvas(1024, 576);
  const tvctx = tvCol.getContext('2d');
  const skyGrad = tvctx.createLinearGradient(0, 0, 0, 360);
  skyGrad.addColorStop(0, '#2a4170');
  skyGrad.addColorStop(0.55, '#e88851');
  skyGrad.addColorStop(1, '#ffda88');
  tvctx.fillStyle = skyGrad;
  tvctx.fillRect(0, 0, 1024, 360);
  tvctx.fillStyle = '#fff6c7';
  tvctx.beginPath();
  tvctx.arc(512, 265, 62, 0, Math.PI * 2);
  tvctx.fill();
  tvctx.fillStyle = '#242c42';
  tvctx.beginPath();
  tvctx.moveTo(0, 360);
  tvctx.lineTo(220, 210);
  tvctx.lineTo(440, 330);
  tvctx.lineTo(680, 185);
  tvctx.lineTo(890, 310);
  tvctx.lineTo(1024, 245);
  tvctx.lineTo(1024, 360);
  tvctx.closePath();
  tvctx.fill();
  const lakeGrad = tvctx.createLinearGradient(0, 360, 0, 576);
  lakeGrad.addColorStop(0, '#ed9f66');
  lakeGrad.addColorStop(1, '#202d4c');
  tvctx.fillStyle = lakeGrad;
  tvctx.fillRect(0, 360, 1024, 216);
  const tvSunsetTex = makeTexture(tvCol, 1, 1, true);

  const gmCol = createCanvas(1024, 576);
  const gmctx = gmCol.getContext('2d');
  const gbg = gmctx.createLinearGradient(0, 0, 1024, 576);
  gbg.addColorStop(0, '#0d092b');
  gbg.addColorStop(0.55, '#2d105a');
  gbg.addColorStop(1, '#09395a');
  gmctx.fillStyle = gbg;
  gmctx.fillRect(0, 0, 1024, 576);
  gmctx.strokeStyle = 'rgba(92, 225, 230, 0.45)';
  gmctx.lineWidth = 3;
  for (let i = -5; i <= 12; i++) {
    gmctx.beginPath();
    gmctx.moveTo(512 + i * 44, 295);
    gmctx.lineTo(512 + i * 190, 576);
    gmctx.stroke();
  }
  for (let y = 310; y < 576; y += 36) {
    gmctx.beginPath();
    gmctx.moveTo(0, y);
    gmctx.lineTo(1024, y);
    gmctx.stroke();
  }
  const sunG = gmctx.createLinearGradient(0, 100, 0, 295);
  sunG.addColorStop(0, '#ffdf5c');
  sunG.addColorStop(1, '#ff3588');
  gmctx.fillStyle = sunG;
  gmctx.beginPath();
  gmctx.arc(512, 232, 92, 0, Math.PI * 2);
  gmctx.fill();
  gmctx.fillStyle = 'rgba(0,0,0,0.52)';
  gmctx.fillRect(32, 32, 250, 104);
  gmctx.strokeStyle = '#5ce1e6';
  gmctx.lineWidth = 3;
  gmctx.strokeRect(32, 32, 250, 104);
  gmctx.fillStyle = '#5ce1e6';
  gmctx.font = 'bold 26px sans-serif';
  gmctx.fillText('144 FPS  •  ULTRA RTX', 52, 74);
  gmctx.fillStyle = '#ff4ecd';
  gmctx.fillRect(52, 96, 196, 16);
  const gameScreenTex = makeTexture(gmCol, 1, 1, true);

  const aoCol = createCanvas(256, 256);
  const aoctx = aoCol.getContext('2d');
  const aoGrad = aoctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  aoGrad.addColorStop(0, 'rgba(12, 10, 8, 0.42)');
  aoGrad.addColorStop(0.55, 'rgba(12, 10, 8, 0.18)');
  aoGrad.addColorStop(1, 'rgba(12, 10, 8, 0)');
  aoctx.fillStyle = aoGrad;
  aoctx.fillRect(0, 0, 256, 256);
  const contactShadowTex = new THREE.CanvasTexture(aoCol);

  const mats = {
    stuccoWall: new THREE.MeshStandardMaterial({
      map: plasterMap,
      normalMap: plasterNormal,
      normalScale: new THREE.Vector2(0.32, 0.32),
      color: 0xfefdfb,
      roughness: 0.76,
      metalness: 0.01
    }),
    warmWall: new THREE.MeshStandardMaterial({
      map: plasterMap,
      normalMap: plasterNormal,
      normalScale: new THREE.Vector2(0.28, 0.28),
      color: 0xfcfaf6,
      roughness: 0.72,
      metalness: 0.015,
      envMapIntensity: 0.9
    }),
    sagePlaster: new THREE.MeshStandardMaterial({
      map: plasterMap,
      normalMap: plasterNormal,
      normalScale: new THREE.Vector2(0.35, 0.35),
      color: 0x7e8f77,
      roughness: 0.76,
      metalness: 0.02
    }),
    ceilingWhite: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.85,
      metalness: 0.0
    }),
    darkGamingWall: new THREE.MeshStandardMaterial({
      color: 0x171a24,
      roughness: 0.72,
      metalness: 0.14,
      normalMap: fabricNormal,
      normalScale: new THREE.Vector2(0.3, 0.3)
    }),
    stoneCladding: new THREE.MeshStandardMaterial({
      map: stoneMap,
      normalMap: stoneNormal,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: stoneRough,
      roughness: 0.9,
      metalness: 0.02
    }),
    darkStone: new THREE.MeshStandardMaterial({
      map: darkStoneMap,
      normalMap: darkStoneNormal,
      normalScale: new THREE.Vector2(1.3, 1.3),
      roughness: 0.76,
      metalness: 0.06
    }),
    oakFloor: new THREE.MeshPhysicalMaterial({
      map: oakMap,
      normalMap: oakNormal,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughnessMap: oakRough,
      roughness: 0.72,
      metalness: 0.03,
      clearcoat: 0.42,
      clearcoatRoughness: 0.24,
      envMapIntensity: 0.9
    }),
    charcoalCladding: new THREE.MeshStandardMaterial({
      map: charcoalMap,
      normalMap: charcoalNormal,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughness: 0.46,
      metalness: 0.34,
      envMapIntensity: 1.0
    }),
    creamMarble: new THREE.MeshPhysicalMaterial({
      map: creamMarbleMap,
      roughnessMap: creamMarbleRough,
      normalMap: creamMarbleNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.68,
      metalness: 0.04,
      clearcoat: 0.82,
      clearcoatRoughness: 0.12,
      reflectivity: 0.9,
      envMapIntensity: 1.15
    }),
    whiteMarble: new THREE.MeshPhysicalMaterial({
      color: 0xf7f4ee,
      roughness: 0.16,
      metalness: 0.04,
      clearcoat: 0.88,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.15
    }),
    greyMarbleTile: new THREE.MeshPhysicalMaterial({
      map: greyMarbleMap,
      roughnessMap: greyMarbleRough,
      normalMap: greyMarbleNormal,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 0.66,
      metalness: 0.05,
      clearcoat: 0.8,
      clearcoatRoughness: 0.14,
      reflectivity: 0.9,
      envMapIntensity: 1.15
    }),
    floralTileBand: new THREE.MeshPhysicalMaterial({
      map: floralMap,
      normalMap: floralNormal,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughness: 0.2,
      metalness: 0.06,
      clearcoat: 0.75,
      clearcoatRoughness: 0.12
    }),
    flutedWood: new THREE.MeshStandardMaterial({
      map: flutedWoodMap,
      normalMap: flutedWoodNormal,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughnessMap: flutedWoodRough,
      roughness: 0.82,
      metalness: 0.04
    }),
    walnut: new THREE.MeshPhysicalMaterial({
      map: walnutMap,
      normalMap: walnutNormal,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 0.42,
      metalness: 0.04,
      clearcoat: 0.32,
      clearcoatRoughness: 0.28
    }),
    darkWood: new THREE.MeshStandardMaterial({
      color: 0x3b2314,
      normalMap: walnutNormal,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 0.44,
      metalness: 0.06
    }),
    speckledCeramic: new THREE.MeshPhysicalMaterial({
      map: ceramicMap,
      normalMap: ceramicNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.52,
      metalness: 0.02,
      clearcoat: 0.38,
      clearcoatRoughness: 0.22
    }),
    ceramicBlue: new THREE.MeshPhysicalMaterial({
      color: 0x1b2f4d,
      normalMap: ceramicNormal,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.2,
      metalness: 0.08,
      clearcoat: 0.82,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.2
    }),
    ceramicBlack: new THREE.MeshStandardMaterial({
      color: 0x1f2023,
      normalMap: ceramicNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.58,
      metalness: 0.04
    }),
    taupeCabinet: new THREE.MeshPhysicalMaterial({
      color: 0x766c63,
      roughness: 0.24,
      metalness: 0.12,
      clearcoat: 0.55,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.05
    }),
    glossyCreamCabinet: new THREE.MeshPhysicalMaterial({
      color: 0xd9d2c7,
      roughness: 0.16,
      metalness: 0.06,
      clearcoat: 0.85,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.15
    }),
    matteBlack: new THREE.MeshStandardMaterial({
      color: 0x1a1c21,
      roughness: 0.36,
      metalness: 0.68
    }),
    brushedGold: new THREE.MeshStandardMaterial({
      color: 0xd9b364,
      roughness: 0.2,
      metalness: 0.92,
      envMapIntensity: 1.5
    }),
    brushedSteel: new THREE.MeshStandardMaterial({
      color: 0xb2b9c2,
      roughness: 0.24,
      metalness: 0.88,
      envMapIntensity: 1.35
    }),
    chrome: new THREE.MeshStandardMaterial({
      color: 0xe8edf5,
      roughness: 0.08,
      metalness: 0.96,
      envMapIntensity: 1.6
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xdff2ff,
      transparent: true,
      opacity: 0.28,
      roughness: 0.04,
      metalness: 0.04,
      reflectivity: 0.95,
      ior: 1.5,
      side: THREE.DoubleSide
    }),
    interiorGlass: new THREE.MeshPhysicalMaterial({
      color: 0x526373,
      transparent: true,
      opacity: 0.2,
      roughness: 0.06,
      metalness: 0.05,
      reflectivity: 0.28,
      ior: 1.48,
      side: THREE.DoubleSide
    }),
    mirror: new THREE.MeshStandardMaterial({
      color: 0xeaf0f6,
      roughness: 0.03,
      metalness: 0.98,
      envMapIntensity: 1.7
    }),
    curtainSheer: new THREE.MeshStandardMaterial({
      color: 0xf7f2eb,
      transparent: true,
      opacity: 0.74,
      roughness: 0.92,
      normalMap: fabricNormal,
      normalScale: new THREE.Vector2(0.35, 0.35),
      side: THREE.DoubleSide
    }),
    beigeFabric: new THREE.MeshStandardMaterial({
      color: 0xddd4c7,
      roughness: 0.92,
      normalMap: fabricNormal,
      normalScale: new THREE.Vector2(0.45, 0.45)
    }),
    creamFabric: new THREE.MeshStandardMaterial({
      color: 0xefe9de,
      roughness: 0.9,
      normalMap: fabricNormal,
      normalScale: new THREE.Vector2(0.4, 0.4)
    }),
    pillowAccent: new THREE.MeshStandardMaterial({
      color: 0x6b645c,
      roughness: 0.9,
      normalMap: fabricNormal,
      normalScale: new THREE.Vector2(0.5, 0.5)
    }),
    bedNavy: new THREE.MeshStandardMaterial({
      color: 0x38465a,
      roughness: 0.88,
      normalMap: fabricNormal,
      normalScale: new THREE.Vector2(0.4, 0.4)
    }),
    bedSage: new THREE.MeshStandardMaterial({
      color: 0x66796a,
      roughness: 0.88,
      normalMap: fabricNormal,
      normalScale: new THREE.Vector2(0.4, 0.4)
    }),
    leatherBrown: new THREE.MeshStandardMaterial({
      color: 0x7a5439,
      roughness: 0.45,
      metalness: 0.06
    }),
    gamingFabric: new THREE.MeshStandardMaterial({
      color: 0x1e2230,
      roughness: 0.78,
      normalMap: fabricNormal,
      normalScale: new THREE.Vector2(0.45, 0.45)
    }),
    rugBeige: new THREE.MeshStandardMaterial({
      map: rugMap,
      normalMap: fabricNormal,
      normalScale: new THREE.Vector2(0.6, 0.6),
      roughness: 0.96
    }),
    gamingRug: new THREE.MeshStandardMaterial({
      map: gamingRugMap,
      normalMap: fabricNormal,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 0.88
    }),
    porcelainWhite: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.1,
      metalness: 0.04,
      envMapIntensity: 1.3
    }),
    leafGreen: new THREE.MeshStandardMaterial({
      color: 0x2a6e28,
      roughness: 0.38,
      metalness: 0.04,
      side: THREE.DoubleSide
    }),
    leafLight: new THREE.MeshStandardMaterial({
      color: 0x4ca13d,
      roughness: 0.36,
      metalness: 0.04,
      side: THREE.DoubleSide
    }),
    flowerPink: new THREE.MeshStandardMaterial({ color: 0xe86b92, roughness: 0.55 }),
    flowerCoral: new THREE.MeshStandardMaterial({ color: 0xf4845f, roughness: 0.55 }),
    flowerWhite: new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.5 }),
    terracotta: new THREE.MeshStandardMaterial({
      color: 0xb86646,
      normalMap: ceramicNormal,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughness: 0.72
    }),
    amberGlass: new THREE.MeshPhysicalMaterial({
      color: 0xd97925,
      roughness: 0.14,
      metalness: 0.05,
      transparent: true,
      opacity: 0.85
    }),
    bark: new THREE.MeshStandardMaterial({
      color: 0x563d28,
      roughness: 0.9,
      normalMap: walnutNormal,
      normalScale: new THREE.Vector2(0.8, 0.8)
    }),
    road: new THREE.MeshPhysicalMaterial({
      map: roadMap,
      roughnessMap: roadRough,
      roughness: 0.78,
      metalness: 0.12,
      clearcoat: 0.45,
      clearcoatRoughness: 0.18,
      envMapIntensity: 0.85
    }),
    paver: new THREE.MeshStandardMaterial({
      color: 0xc9c2b8,
      roughness: 0.78,
      normalMap: fabricNormal,
      normalScale: new THREE.Vector2(0.35, 0.35)
    }),
    grass: new THREE.MeshStandardMaterial({
      map: grassMap,
      roughness: 0.95
    }),
    soil: new THREE.MeshStandardMaterial({
      color: 0x3b2c20,
      roughness: 0.95
    }),
    warmLed: new THREE.MeshStandardMaterial({
      color: 0xffe4b3,
      emissive: 0xffb968,
      emissiveIntensity: 2.4,
      roughness: 0.2
    }),
    warmBulb: new THREE.MeshStandardMaterial({
      color: 0xfff5e0,
      emissive: 0xffcf88,
      emissiveIntensity: 3.1,
      roughness: 0.15
    }),
    rgbCyan: new THREE.MeshStandardMaterial({
      color: 0x8af8ff,
      emissive: 0x2de2e6,
      emissiveIntensity: 3.0,
      roughness: 0.2
    }),
    rgbMagenta: new THREE.MeshStandardMaterial({
      color: 0xffa6f7,
      emissive: 0xe62ed6,
      emissiveIntensity: 2.9,
      roughness: 0.2
    }),
    rgbPurple: new THREE.MeshStandardMaterial({
      color: 0xcfa6ff,
      emissive: 0x8b44ff,
      emissiveIntensity: 2.7,
      roughness: 0.2
    }),
    artBotanical: [0, 1, 2].map(
      (i) => new THREE.MeshStandardMaterial({ map: makeBotanicalArt(i), roughness: 0.52 })
    ),
    abstractArtWarm: [0, 1, 2, 3, 4, 5, 6, 7, 8].map(
      (i) => new THREE.MeshStandardMaterial({ map: makeWarmAbstractArt(i), roughness: 0.48 })
    ),
    terracottaArchMural: new THREE.MeshStandardMaterial({ map: terracottaMuralTex, roughness: 0.56 }),
    lotusCircleArt: new THREE.MeshStandardMaterial({ map: lotusCircleTex, roughness: 0.44 }),
    landscapeWarmTree: new THREE.MeshStandardMaterial({ map: landscapeTreeTex, roughness: 0.48 }),
    terracottaVelvet: new THREE.MeshStandardMaterial({
      color: 0xb55d47,
      roughness: 0.88,
      normalMap: fabricNormal,
      normalScale: new THREE.Vector2(0.45, 0.45)
    }),
    oliveFabric: new THREE.MeshStandardMaterial({
      color: 0x5c6835,
      roughness: 0.88,
      normalMap: fabricNormal,
      normalScale: new THREE.Vector2(0.45, 0.45)
    }),
    iceBlueFabric: new THREE.MeshStandardMaterial({
      color: 0x8aa7c2,
      roughness: 0.85,
      normalMap: fabricNormal,
      normalScale: new THREE.Vector2(0.4, 0.4)
    }),
    skyBlueAccent: new THREE.MeshStandardMaterial({
      color: 0x5d7e9c,
      roughness: 0.86,
      normalMap: fabricNormal,
      normalScale: new THREE.Vector2(0.45, 0.45)
    }),
    warmRattan: new THREE.MeshStandardMaterial({
      color: 0xb88b52,
      roughness: 0.72,
      normalMap: walnutNormal,
      normalScale: new THREE.Vector2(0.85, 0.85)
    }),
    espressoWood: new THREE.MeshStandardMaterial({
      color: 0x261b14,
      roughness: 0.36,
      normalMap: walnutNormal,
      normalScale: new THREE.Vector2(0.5, 0.5)
    }),
    patternRug: new THREE.MeshStandardMaterial({
      map: patternRugMap,
      normalMap: fabricNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.94
    }),
    warmGreigeStone: new THREE.MeshPhysicalMaterial({
      map: greigeStoneMap,
      roughnessMap: greigeStoneRough,
      normalMap: greigeStoneNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.72,
      metalness: 0.03,
      clearcoat: 0.28,
      clearcoatRoughness: 0.25
    }),
    ribbedGreigeTile: new THREE.MeshPhysicalMaterial({
      map: ribbedGreigeMap,
      normalMap: ribbedGreigeNormal,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughness: 0.55,
      metalness: 0.04,
      clearcoat: 0.25,
      clearcoatRoughness: 0.22
    }),
    knitThrow: new THREE.MeshStandardMaterial({
      color: 0x5d564e,
      normalMap: fabricNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.94
    }),
    smokedGlass: new THREE.MeshPhysicalMaterial({
      color: 0x1e2228,
      transparent: true,
      opacity: 0.48,
      roughness: 0.08,
      metalness: 0.08,
      reflectivity: 0.65,
      ior: 1.5,
      side: THREE.DoubleSide
    }),
    tvSunset: new THREE.MeshStandardMaterial({
      map: tvSunsetTex,
      emissiveMap: tvSunsetTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.92,
      roughness: 0.12
    }),
    gamingScreen: new THREE.MeshStandardMaterial({
      map: gameScreenTex,
      emissiveMap: gameScreenTex,
      emissive: 0xffffff,
      emissiveIntensity: 1.05,
      roughness: 0.1
    }),
    carWhite: new THREE.MeshPhysicalMaterial({
      color: 0xf4f6f8,
      roughness: 0.12,
      metalness: 0.32,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.45
    }),
    carDark: new THREE.MeshPhysicalMaterial({
      color: 0x1b1f29,
      roughness: 0.14,
      metalness: 0.62,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.5
    }),
    headlight: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xe8f6ff,
      emissiveIntensity: 2.6
    }),
    taillight: new THREE.MeshStandardMaterial({
      color: 0xff2222,
      emissive: 0xff1e1e,
      emissiveIntensity: 1.9
    }),
    contactShadow: new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.85
    })
  };

  return mats;
}
