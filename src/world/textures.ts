import * as THREE from 'three';

function makeCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context');
  }
  return { canvas, ctx };
}

function toTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createWoodFloorTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(1024, 1024);
  ctx.fillStyle = '#c8a77f';
  ctx.fillRect(0, 0, 1024, 1024);

  const rows = 16;
  const rowH = 1024 / rows;
  const tones = ['#cfb089', '#c4a279', '#d4b792', '#be9b72', '#caa981'];

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    let x = -((r * 173) % 240);
    let idx = r;
    while (x < 1024) {
      const w = 180 + ((idx * 79) % 140);
      ctx.fillStyle = tones[(r + idx) % tones.length];
      ctx.fillRect(x, y, w, rowH);

      // Subtle wood grain strokes
      ctx.strokeStyle = 'rgba(110, 78, 46, 0.10)';
      ctx.lineWidth = 1;
      for (let g = 0; g < 5; g++) {
        const gy = y + 8 + g * (rowH / 5.5);
        ctx.beginPath();
        ctx.moveTo(x + 4, gy);
        ctx.bezierCurveTo(
          x + w * 0.35,
          gy + ((g % 2) * 2 - 1) * 2,
          x + w * 0.7,
          gy - ((g % 2) * 2 - 1) * 2,
          x + w - 4,
          gy
        );
        ctx.stroke();
      }

      // Plank seams
      ctx.strokeStyle = 'rgba(84, 58, 34, 0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, rowH);

      x += w;
      idx++;
    }
  }

  return toTexture(canvas, 3, 2.5);
}

export function createUltrawideScreenTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 256);

  // Dark bioinformatics workspace UI
  const bg = ctx.createLinearGradient(0, 0, 512, 256);
  bg.addColorStop(0, '#0f172a');
  bg.addColorStop(1, '#111827');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);

  // Top bar
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 512, 24);
  ctx.fillStyle = '#2dd4bf';
  ctx.fillRect(12, 8, 64, 8);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(88, 9, 44, 6);
  ctx.fillRect(142, 9, 44, 6);

  // Left panel: Nextflow DAG nodes
  ctx.fillStyle = 'rgba(30, 41, 59, 0.75)';
  ctx.fillRect(12, 34, 175, 208);

  const nodes = [
    [34, 60, '#38bdf8'],
    [102, 52, '#2dd4bf'],
    [102, 108, '#2dd4bf'],
    [102, 164, '#a78bfa'],
    [152, 108, '#f59e0b'],
    [152, 178, '#34d399'],
  ] as const;

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
  ctx.lineWidth = 2;
  const edges = [
    [0, 1],
    [0, 2],
    [0, 3],
    [1, 4],
    [2, 4],
    [3, 5],
    [4, 5],
  ];
  for (const [a, b] of edges) {
    ctx.beginPath();
    ctx.moveTo(nodes[a][0], nodes[a][1]);
    ctx.lineTo(nodes[b][0], nodes[b][1]);
    ctx.stroke();
  }
  for (const [nx, ny, col] of nodes) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(nx, ny, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Right top: Coverage track
  ctx.fillStyle = 'rgba(30, 41, 59, 0.75)';
  ctx.fillRect(198, 34, 300, 98);
  ctx.fillStyle = 'rgba(45, 212, 191, 0.35)';
  ctx.beginPath();
  ctx.moveTo(210, 120);
  for (let i = 0; i <= 28; i++) {
    const px = 210 + i * 10;
    const py =
      115 - (Math.sin(i * 0.45) * 18 + Math.cos(i * 0.9) * 12 + 28);
    ctx.lineTo(px, py);
  }
  ctx.lineTo(490, 120);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#2dd4bf';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 28; i++) {
    const px = 210 + i * 10;
    const py =
      115 - (Math.sin(i * 0.45) * 18 + Math.cos(i * 0.9) * 12 + 28);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Right bottom: FHIR JSON snippet + mini UMAP
  ctx.fillStyle = 'rgba(30, 41, 59, 0.75)';
  ctx.fillRect(198, 142, 300, 100);
  const codeLines = [
    ['#38bdf8', 90],
    ['#e2e8f0', 140],
    ['#2dd4bf', 110],
    ['#f59e0b', 125],
    ['#a78bfa', 80],
  ] as const;
  codeLines.forEach(([c, w], i) => {
    ctx.fillStyle = c;
    ctx.fillRect(212, 158 + i * 15, w, 6);
  });

  // Mini UMAP dots
  const clusters = [
    { cx: 425, cy: 175, color: '#2dd4bf' },
    { cx: 458, cy: 205, color: '#f472b6' },
    { cx: 405, cy: 214, color: '#38bdf8' },
  ];
  for (const cl of clusters) {
    ctx.fillStyle = cl.color;
    for (let i = 0; i < 18; i++) {
      const a = i * 1.9;
      const r = (i % 5) * 2.8;
      ctx.beginPath();
      ctx.arc(cl.cx + Math.cos(a) * r, cl.cy + Math.sin(a) * r, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return toTexture(canvas);
}

export function createVenturesBoardTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(512, 256);
  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, 512, 256);

  // Clarus card
  ctx.fillStyle = '#0f2928';
  ctx.fillRect(18, 22, 228, 212);
  ctx.strokeStyle = '#2dd4bf';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 22, 228, 212);
  ctx.fillStyle = '#2dd4bf';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('CLARUS HEALTHCARE', 34, 62);
  ctx.fillStyle = '#e4e4e7';
  ctx.font = '18px Georgia, serif';
  ctx.fillText('clarusbio.uk', 34, 96);
  ctx.fillStyle = '#a1a1aa';
  ctx.font = '13px sans-serif';
  ctx.fillText('Precision Oncology', 34, 134);
  ctx.fillText('FHIR Grounding Layer', 34, 156);

  // VisaSnap card
  ctx.fillStyle = '#2b1e10';
  ctx.fillRect(266, 22, 228, 212);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  ctx.strokeRect(266, 22, 228, 212);
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('VISASNAP', 282, 62);
  ctx.fillStyle = '#e4e4e7';
  ctx.font = '18px Georgia, serif';
  ctx.fillText('visasnap.net', 282, 96);
  ctx.fillStyle = '#a1a1aa';
  ctx.font = '13px sans-serif';
  ctx.fillText('AI Visa Prep &', 282, 134);
  ctx.fillText('Document Audit', 282, 156);

  return toTexture(canvas);
}
