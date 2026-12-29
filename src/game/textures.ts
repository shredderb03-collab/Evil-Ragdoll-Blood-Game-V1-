/**
 * Procedural PBR Texture & Instanced Sprite Stamp Atlas.
 * Generates board-formed brutalist concrete, floor steel grating, brushed blade steel,
 * dark forged iron, grained ashwood, ballistic diamond armor weave, and instanced
 * rivets/bolts/debris stamps to achieve rich surface depth without external URL dependencies.
 */
export interface PBRTextureSet {
  concreteWall: CanvasPattern | null;
  floorSteel: CanvasPattern | null;
  brushedSteel: CanvasPattern | null;
  darkIron: CanvasPattern | null;
  ashWood: CanvasPattern | null;
  armorWeave: CanvasPattern | null;
  rivetStamp: HTMLCanvasElement;
  sparkStamp: HTMLCanvasElement;
  bloodGlowStamp: HTMLCanvasElement;
  dustStamp: HTMLCanvasElement;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  return [c, g];
}

export function buildPBRTextures(ctx: CanvasRenderingContext2D): PBRTextureSet {
  // 1. Board-formed dark brutalist concrete (albedo + aggregate pores + subtle vertical rain streaks)
  const [concC, concG] = makeCanvas(256, 256);
  concG.fillStyle = '#0e131b';
  concG.fillRect(0, 0, 256, 256);

  // Horizontal panel seams & bevelled normal simulation
  for (let y = 0; y < 256; y += 64) {
    concG.fillStyle = 'rgba(255,255,255,0.025)';
    concG.fillRect(0, y + 1, 256, 2);
    concG.fillStyle = 'rgba(0,0,0,0.42)';
    concG.fillRect(0, y, 256, 1.5);
  }
  // Vertical block seams (staggered)
  for (let row = 0; row < 4; row++) {
    const offset = row % 2 === 0 ? 0 : 64;
    for (let x = offset; x < 256; x += 128) {
      concG.fillStyle = 'rgba(0,0,0,0.38)';
      concG.fillRect(x, row * 64, 2, 64);
      concG.fillStyle = 'rgba(255,255,255,0.02)';
      concG.fillRect(x + 2, row * 64, 1.5, 64);
      // Formwork tie holes with recessed AO shadow
      concG.fillStyle = 'rgba(2, 4, 8, 0.65)';
      concG.beginPath();
      concG.arc(x + 14, row * 64 + 14, 2.2, 0, Math.PI * 2);
      concG.arc(x + 14, row * 64 + 50, 2.2, 0, Math.PI * 2);
      concG.fill();
    }
  }
  // Mineral streaks & seepage
  for (let i = 0; i < 16; i++) {
    const sx = Math.random() * 256;
    const sw = 4 + Math.random() * 14;
    const grad = concG.createLinearGradient(sx, 0, sx, 256);
    grad.addColorStop(0, 'rgba(0,0,0,0.16)');
    grad.addColorStop(0.5, 'rgba(15,23,42,0.04)');
    grad.addColorStop(1, 'rgba(0,0,0,0.14)');
    concG.fillStyle = grad;
    concG.fillRect(sx, 0, sw, 256);
  }
  // Fine aggregate micro-noise (bug holes + specular quartz flecks)
  for (let i = 0; i < 1600; i++) {
    const nx = Math.random() * 256;
    const ny = Math.random() * 256;
    const sz = Math.random() > 0.85 ? 2 : 1;
    if (i % 5 === 0) {
      concG.fillStyle = 'rgba(226, 232, 240, 0.032)';
    } else if (i % 3 === 0) {
      concG.fillStyle = 'rgba(148, 163, 184, 0.02)';
    } else {
      concG.fillStyle = 'rgba(0, 0, 0, 0.14)';
    }
    concG.fillRect(nx, ny, sz, sz);
  }

  // 2. Industrial floor steel plate & micro-tread
  const [floorC, floorG] = makeCanvas(128, 64);
  floorG.fillStyle = '#090d14';
  floorG.fillRect(0, 0, 128, 64);
  floorG.strokeStyle = 'rgba(148, 163, 184, 0.09)';
  floorG.strokeRect(0.5, 0.5, 127, 63);
  for (let y = 8; y < 64; y += 16) {
    for (let x = 8; x < 128; x += 24) {
      floorG.fillStyle = 'rgba(255,255,255,0.045)';
      floorG.fillRect(x, y, 7, 1.8);
      floorG.fillStyle = 'rgba(0,0,0,0.45)';
      floorG.fillRect(x, y + 1.8, 7, 1.5);
    }
  }

  // 3. Brushed Damascus / honed steel for blades
  const [steelC, steelG] = makeCanvas(64, 64);
  const sg = steelG.createLinearGradient(0, 0, 0, 64);
  sg.addColorStop(0, '#f1f5f9');
  sg.addColorStop(0.5, '#cbd5e1');
  sg.addColorStop(1, '#94a3b8');
  steelG.fillStyle = sg;
  steelG.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 2) {
    steelG.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.12)';
    steelG.fillRect(0, y, 64, 1);
  }

  // 4. Forged dark iron (warhammers, axe collars, maces)
  const [ironC, ironG] = makeCanvas(48, 48);
  ironG.fillStyle = '#334155';
  ironG.fillRect(0, 0, 48, 48);
  for (let i = 0; i < 180; i++) {
    ironG.fillStyle = i % 2 === 0 ? 'rgba(15,23,42,0.28)' : 'rgba(226,232,240,0.06)';
    ironG.beginPath();
    ironG.arc(Math.random() * 48, Math.random() * 48, 1 + Math.random() * 2.5, 0, Math.PI * 2);
    ironG.fill();
  }

  // 5. Ashwood grain for weapon hafts & recurve bows
  const [woodC, woodG] = makeCanvas(64, 24);
  woodG.fillStyle = '#5c2d12';
  woodG.fillRect(0, 0, 64, 24);
  for (let y = 0; y < 24; y += 2) {
    woodG.strokeStyle = y % 4 === 0 ? 'rgba(245, 198, 148, 0.14)' : 'rgba(28, 12, 4, 0.28)';
    woodG.lineWidth = 1;
    woodG.beginPath();
    woodG.moveTo(0, y);
    woodG.bezierCurveTo(20, y + (Math.random() - 0.5) * 2.5, 44, y + (Math.random() - 0.5) * 2.5, 64, y);
    woodG.stroke();
  }

  // 6. Ballistic diamond armor weave (normal/roughness cue overlay)
  const [armorC, armorG] = makeCanvas(16, 16);
  armorG.clearRect(0, 0, 16, 16);
  armorG.strokeStyle = 'rgba(255,255,255,0.09)';
  armorG.lineWidth = 0.8;
  armorG.beginPath();
  armorG.moveTo(0, 8);
  armorG.lineTo(8, 0);
  armorG.lineTo(16, 8);
  armorG.lineTo(8, 16);
  armorG.closePath();
  armorG.stroke();
  armorG.strokeStyle = 'rgba(0,0,0,0.34)';
  armorG.beginPath();
  armorG.moveTo(0, 9);
  armorG.lineTo(8, 1);
  armorG.lineTo(16, 9);
  armorG.stroke();

  // ---- INSTANCED SPRITE STAMPS ----

  // Rivet stamp (with metallic specular + contact shadow)
  const [rivetStamp, rg] = makeCanvas(10, 10);
  rg.fillStyle = 'rgba(0,0,0,0.6)';
  rg.beginPath();
  rg.arc(5.5, 5.8, 3.2, 0, Math.PI * 2);
  rg.fill();
  const rGrad = rg.createRadialGradient(4, 3.8, 0.5, 5, 5, 3.2);
  rGrad.addColorStop(0, '#94a3b8');
  rGrad.addColorStop(0.6, '#334155');
  rGrad.addColorStop(1, '#0f172a');
  rg.fillStyle = rGrad;
  rg.beginPath();
  rg.arc(5, 5, 3, 0, Math.PI * 2);
  rg.fill();

  // Emissive spark stamp
  const [sparkStamp, spg] = makeCanvas(24, 24);
  const spGrad = spg.createRadialGradient(12, 12, 0, 12, 12, 11);
  spGrad.addColorStop(0, 'rgba(255,255,255,1)');
  spGrad.addColorStop(0.35, 'rgba(254,240,138,0.8)');
  spGrad.addColorStop(1, 'rgba(251,146,60,0)');
  spg.fillStyle = spGrad;
  spg.fillRect(0, 0, 24, 24);

  // Subtle wet blood specular droplet stamp
  const [bloodGlowStamp, bgg] = makeCanvas(20, 20);
  const bgGrad = bgg.createRadialGradient(8, 7, 1, 10, 10, 9);
  bgGrad.addColorStop(0, 'rgba(255, 190, 190, 0.85)');
  bgGrad.addColorStop(0.35, 'rgba(185, 28, 28, 0.92)');
  bgGrad.addColorStop(0.8, 'rgba(110, 12, 16, 0.96)');
  bgGrad.addColorStop(1, 'rgba(70, 5, 10, 0)');
  bgg.fillStyle = bgGrad;
  bgg.beginPath();
  bgg.arc(10, 10, 9, 0, Math.PI * 2);
  bgg.fill();

  // Volumetric dust mote stamp
  const [dustStamp, dg] = makeCanvas(16, 16);
  const dGrad = dg.createRadialGradient(8, 8, 0, 8, 8, 7.5);
  dGrad.addColorStop(0, 'rgba(236, 242, 248, 0.95)');
  dGrad.addColorStop(0.45, 'rgba(186, 210, 232, 0.35)');
  dGrad.addColorStop(1, 'rgba(186, 210, 232, 0)');
  dg.fillStyle = dGrad;
  dg.fillRect(0, 0, 16, 16);

  return {
    concreteWall: ctx.createPattern(concC, 'repeat'),
    floorSteel: ctx.createPattern(floorC, 'repeat'),
    brushedSteel: ctx.createPattern(steelC, 'repeat'),
    darkIron: ctx.createPattern(ironC, 'repeat'),
    ashWood: ctx.createPattern(woodC, 'repeat'),
    armorWeave: ctx.createPattern(armorC, 'repeat'),
    rivetStamp,
    sparkStamp,
    bloodGlowStamp,
    dustStamp,
  };
}
