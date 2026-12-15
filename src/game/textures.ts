import * as THREE from 'three';

export interface ProceduralTextureSet {
  asphalt: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  marble: THREE.CanvasTexture;
  italianMarble: THREE.CanvasTexture;
  italianMarbleRoughness: THREE.CanvasTexture;
  hardwoodFloor: THREE.CanvasTexture;
  hardwoodBump: THREE.CanvasTexture;
  garageEpoxy: THREE.CanvasTexture;
  brickBump: THREE.CanvasTexture;
  helipad: THREE.CanvasTexture;
  buildingGlass: THREE.CanvasTexture;
  buildingGlassEmissive: THREE.CanvasTexture;
  buildingGold: THREE.CanvasTexture;
  buildingGoldEmissive: THREE.CanvasTexture;
  buildingBrick: THREE.CanvasTexture;
  buildingBrickEmissive: THREE.CanvasTexture;
  terrainDetail: THREE.CanvasTexture;
  palmBark: THREE.CanvasTexture;
  palmFrond: THREE.CanvasTexture;
  crateWood: THREE.CanvasTexture;
  carFlakeRoughness: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  sheruSign: THREE.CanvasTexture;
  billboardEmpire: THREE.CanvasTexture;
  billboardMotors: THREE.CanvasTexture;
  paySpraySign: THREE.CanvasTexture;
  armorySign: THREE.CanvasTexture;
  bankSign: THREE.CanvasTexture;
  tvScreen: THREE.CanvasTexture;
  paintingRoyal: THREE.CanvasTexture;
  paintingCity: THREE.CanvasTexture;
  awningStripeRed: THREE.CanvasTexture;
  awningStripeBlue: THREE.CanvasTexture;
  vaultDoor: THREE.CanvasTexture;
  viceOceanViewSign: THREE.CanvasTexture;
  viceMalibuSign: THREE.CanvasTexture;
  viceBeachBanner: THREE.CanvasTexture;
  viceWelcomeSign: THREE.CanvasTexture;
  viceMallSign: THREE.CanvasTexture;
  viceNewsSign: THREE.CanvasTexture;
  viceSunshineSign: THREE.CanvasTexture;
  viceArtDecoFacade: THREE.CanvasTexture;
  viceArtDecoEmissive: THREE.CanvasTexture;
  vicePinkDecoFacade: THREE.CanvasTexture;
  vicePinkDecoEmissive: THREE.CanvasTexture;
  viceTealTowerFacade: THREE.CanvasTexture;
  viceTealTowerEmissive: THREE.CanvasTexture;
  viceHawaiianShirt: THREE.CanvasTexture;
  viceCheckerFloor: THREE.CanvasTexture;
  viceClubFloor: THREE.CanvasTexture;
  viceRunway: THREE.CanvasTexture;
  viceAirportSign: THREE.CanvasTexture;
  vicePortSign: THREE.CanvasTexture;
  viceKeysSign: THREE.CanvasTexture;
  viceHillSign: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function makeBannerCanvas(
  bg: string,
  border: string,
  title: string,
  subtitle: string,
  titleColor: string,
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 384;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 1024, 384);
  grad.addColorStop(0, bg);
  grad.addColorStop(1, '#090c14');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 384);
  ctx.strokeStyle = border;
  ctx.lineWidth = 12;
  ctx.strokeRect(14, 14, 996, 356);
  ctx.fillStyle = titleColor;
  ctx.font = 'bold 96px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 512, 160);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 40px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle, 512, 272);
  return c;
}

function createFacadeTextures(
  baseBg: string,
  mullionCol: string,
  litColors: string[],
  unlitCol: string,
  anisotropy: number,
  isBrick = false,
): { albedo: THREE.CanvasTexture; emissive: THREE.CanvasTexture } {
  const cAlb = document.createElement('canvas');
  const cEmi = document.createElement('canvas');
  cAlb.width = cEmi.width = 512;
  cAlb.height = cEmi.height = 512;
  const a = cAlb.getContext('2d')!;
  const e = cEmi.getContext('2d')!;

  a.fillStyle = baseBg;
  a.fillRect(0, 0, 512, 512);
  e.fillStyle = '#000000';
  e.fillRect(0, 0, 512, 512);

  if (isBrick) {
    a.strokeStyle = 'rgba(0,0,0,0.28)';
    a.lineWidth = 2;
    for (let y = 0; y < 512; y += 16) {
      a.beginPath();
      a.moveTo(0, y);
      a.lineTo(512, y);
      a.stroke();
      const offset = (y / 16) % 2 === 0 ? 0 : 16;
      for (let x = offset; x < 512; x += 32) {
        a.beginPath();
        a.moveTo(x, y);
        a.lineTo(x, y + 16);
        a.stroke();
      }
    }
  } else {
    // Architectural aluminum curtain-wall horizontal spandrels
    for (let y = 0; y < 512; y += 32) {
      a.fillStyle = 'rgba(255,255,255,0.06)';
      a.fillRect(0, y, 512, 4);
    }
  }

  for (let row = 0; row < 16; row++) {
    for (let col = 0; col < 8; col++) {
      const wx = col * 64 + 7;
      const wy = row * 32 + 5;
      const ww = 50;
      const wh = 22;
      const lit = Math.random() > 0.34;
      // Recessed dark window shadow frame
      a.fillStyle = mullionCol;
      a.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
      if (lit) {
        const colStr = litColors[Math.floor(Math.random() * litColors.length)];
        a.fillStyle = colStr;
        a.fillRect(wx, wy, ww, wh);
        // Subtle venetian blind bands inside lit office windows
        a.fillStyle = 'rgba(0,0,0,0.16)';
        a.fillRect(wx, wy, ww, 5);
        e.fillStyle = colStr;
        e.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
      } else {
        // Sky reflection gradient on unlit glass pane
        const g = a.createLinearGradient(wx, wy, wx + ww, wy + wh);
        g.addColorStop(0, unlitCol);
        g.addColorStop(0.5, '#2c425e');
        g.addColorStop(1, unlitCol);
        a.fillStyle = g;
        a.fillRect(wx, wy, ww, wh);
      }
    }
  }

  return {
    albedo: finalizeTexture(cAlb, anisotropy, true, 1, 2),
    emissive: finalizeTexture(cEmi, anisotropy, true, 1, 2),
  };
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTextureSet {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  // 1. Weathered Asphalt Road Texture + Bump Map
  const asphaltCanvas = document.createElement('canvas');
  const asphaltBumpCanvas = document.createElement('canvas');
  asphaltCanvas.width = asphaltBumpCanvas.width = 512;
  asphaltCanvas.height = asphaltBumpCanvas.height = 512;
  const actx = asphaltCanvas.getContext('2d')!;
  const abctx = asphaltBumpCanvas.getContext('2d')!;

  actx.fillStyle = '#23272f';
  actx.fillRect(0, 0, 512, 512);
  abctx.fillStyle = '#808080';
  abctx.fillRect(0, 0, 512, 512);

  actx.fillStyle = 'rgba(12, 14, 18, 0.35)';
  actx.fillRect(92, 0, 74, 512);
  actx.fillRect(346, 0, 74, 512);

  for (let i = 0; i < 6200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 26 + Math.floor(Math.random() * 34);
    actx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    actx.fillRect(x, y, 2, 2);
    const bv = 95 + Math.floor(Math.random() * 65);
    abctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    abctx.fillRect(x, y, 2, 2);
  }

  actx.strokeStyle = 'rgba(10, 12, 16, 0.72)';
  abctx.strokeStyle = '#303030';
  actx.lineWidth = 2;
  abctx.lineWidth = 2;
  for (let c = 0; c < 8; c++) {
    let cx = 50 + Math.random() * 412;
    let cy = Math.random() * 512;
    actx.beginPath();
    abctx.beginPath();
    actx.moveTo(cx, cy);
    abctx.moveTo(cx, cy);
    for (let seg = 0; seg < 7; seg++) {
      cx += (Math.random() - 0.5) * 46;
      cy += (Math.random() - 0.5) * 46;
      actx.lineTo(cx, cy);
      abctx.lineTo(cx, cy);
    }
    actx.stroke();
    abctx.stroke();
  }

  actx.fillStyle = '#dfe4ec';
  actx.fillRect(18, 0, 8, 512);
  actx.fillRect(486, 0, 8, 512);
  actx.fillStyle = '#f5b82e';
  for (let y = 14; y < 512; y += 68) {
    actx.fillRect(244, y, 8, 40);
    actx.fillRect(260, y, 8, 40);
  }

  const asphalt = finalizeTexture(asphaltCanvas, maxAniso, true, 1, 1);
  asphalt.wrapS = asphalt.wrapT = THREE.RepeatWrapping;
  const asphaltBump = finalizeTexture(asphaltBumpCanvas, maxAniso, false, 1, 1);
  asphaltBump.wrapS = asphaltBump.wrapT = THREE.RepeatWrapping;

  // 2. Concrete Sidewalk Paving Slab Texture
  const swCanvas = document.createElement('canvas');
  swCanvas.width = 512;
  swCanvas.height = 512;
  const swctx = swCanvas.getContext('2d')!;
  swctx.fillStyle = '#9aa1ac';
  swctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4800; i++) {
    const v = 136 + Math.floor(Math.random() * 34);
    swctx.fillStyle = `rgb(${v},${v},${v + 3})`;
    swctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  swctx.strokeStyle = 'rgba(55, 62, 72, 0.55)';
  swctx.lineWidth = 4;
  for (let g = 0; g <= 512; g += 128) {
    swctx.beginPath();
    swctx.moveTo(g, 0);
    swctx.lineTo(g, 512);
    swctx.stroke();
    swctx.beginPath();
    swctx.moveTo(0, g);
    swctx.lineTo(512, g);
    swctx.stroke();
  }
  const sidewalk = finalizeTexture(swCanvas, maxAniso, true, 1, 1);
  sidewalk.wrapS = sidewalk.wrapT = THREE.RepeatWrapping;

  // 3. Exterior Royal Marble Texture
  const marbleCanvas = document.createElement('canvas');
  marbleCanvas.width = 512;
  marbleCanvas.height = 512;
  const mctx = marbleCanvas.getContext('2d')!;
  mctx.fillStyle = '#efeae1';
  mctx.fillRect(0, 0, 512, 512);
  mctx.strokeStyle = 'rgba(182, 150, 102, 0.3)';
  mctx.lineWidth = 2.5;
  for (let i = 0; i < 24; i++) {
    mctx.beginPath();
    mctx.moveTo(Math.random() * 512, 0);
    mctx.bezierCurveTo(Math.random() * 512, 170, Math.random() * 512, 340, Math.random() * 512, 512);
    mctx.stroke();
  }
  mctx.strokeStyle = 'rgba(145, 130, 108, 0.36)';
  mctx.lineWidth = 3;
  for (let g = 0; g <= 512; g += 128) {
    mctx.beginPath();
    mctx.moveTo(g, 0);
    mctx.lineTo(g, 512);
    mctx.stroke();
    mctx.beginPath();
    mctx.moveTo(0, g);
    mctx.lineTo(512, g);
    mctx.stroke();
  }
  const marble = finalizeTexture(marbleCanvas, maxAniso, true, 6, 6);

  // 3b. High-Gloss Calacatta Gold Italian Interior Marble + Roughness Map
  const itCanvas = document.createElement('canvas');
  const itRoughCanvas = document.createElement('canvas');
  itCanvas.width = itRoughCanvas.width = 512;
  itCanvas.height = itRoughCanvas.height = 512;
  const ictx = itCanvas.getContext('2d')!;
  const irctx = itRoughCanvas.getContext('2d')!;
  ictx.fillStyle = '#faf7f2';
  ictx.fillRect(0, 0, 512, 512);
  irctx.fillStyle = '#1e1e1e'; // Very low roughness = mirror-like reflection!
  irctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 28; i++) {
    const isGoldVein = i % 3 === 0;
    ictx.strokeStyle = isGoldVein ? 'rgba(212, 162, 68, 0.42)' : 'rgba(130, 136, 148, 0.25)';
    ictx.lineWidth = isGoldVein ? 2.5 : 3.8;
    irctx.strokeStyle = '#555555';
    irctx.lineWidth = 3;
    const x0 = Math.random() * 512;
    const cx1 = Math.random() * 512;
    const cx2 = Math.random() * 512;
    const x1 = Math.random() * 512;
    ictx.beginPath();
    ictx.moveTo(x0, 0);
    ictx.bezierCurveTo(cx1, 170, cx2, 340, x1, 512);
    ictx.stroke();
    irctx.beginPath();
    irctx.moveTo(x0, 0);
    irctx.bezierCurveTo(cx1, 170, cx2, 340, x1, 512);
    irctx.stroke();
  }
  ictx.strokeStyle = 'rgba(196, 166, 114, 0.55)';
  ictx.lineWidth = 4;
  irctx.strokeStyle = '#909090';
  irctx.lineWidth = 5;
  for (let g = 0; g <= 512; g += 128) {
    ictx.beginPath();
    ictx.moveTo(g, 0);
    ictx.lineTo(g, 512);
    ictx.moveTo(0, g);
    ictx.lineTo(512, g);
    ictx.stroke();
    irctx.beginPath();
    irctx.moveTo(g, 0);
    irctx.lineTo(g, 512);
    irctx.moveTo(0, g);
    irctx.lineTo(512, g);
    irctx.stroke();
  }
  const italianMarble = finalizeTexture(itCanvas, maxAniso, true, 5, 4);
  const italianMarbleRoughness = finalizeTexture(itRoughCanvas, maxAniso, false, 5, 4);

  // 3c. Warm Walnut Hardwood Floor + Wood-Grain Bump Map (for Royal Bedroom)
  const hwCanvas = document.createElement('canvas');
  const hwBumpCanvas = document.createElement('canvas');
  hwCanvas.width = hwBumpCanvas.width = 512;
  hwCanvas.height = hwBumpCanvas.height = 512;
  const hwctx = hwCanvas.getContext('2d')!;
  const hwbctx = hwBumpCanvas.getContext('2d')!;
  hwctx.fillStyle = '#6c4428';
  hwctx.fillRect(0, 0, 512, 512);
  hwbctx.fillStyle = '#808080';
  hwbctx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 8; row++) {
    const y = row * 64;
    const tone = 92 + (row % 3) * 14;
    hwctx.fillStyle = `rgb(${tone + 18}, ${Math.floor(tone * 0.7)}, ${Math.floor(tone * 0.42)})`;
    hwctx.fillRect(0, y, 512, 62);
    // Fine grain lines
    for (let g = 0; g < 18; g++) {
      hwctx.fillStyle = g % 2 === 0 ? 'rgba(42,22,10,0.22)' : 'rgba(185,132,84,0.16)';
      hwctx.fillRect(0, y + Math.random() * 60, 512, 2);
      hwbctx.fillStyle = g % 2 === 0 ? '#686868' : '#969696';
      hwbctx.fillRect(0, y + Math.random() * 60, 512, 2);
    }
    hwctx.fillStyle = '#2d1a0d';
    hwctx.fillRect(0, y + 62, 512, 2);
    hwbctx.fillStyle = '#202020';
    hwbctx.fillRect(0, y + 62, 512, 2);
    const seamX = ((row * 173) % 420) + 40;
    hwctx.fillRect(seamX, y, 2, 64);
    hwbctx.fillRect(seamX, y, 2, 64);
  }
  const hardwoodFloor = finalizeTexture(hwCanvas, maxAniso, true, 5, 4);
  const hardwoodBump = finalizeTexture(hwBumpCanvas, maxAniso, false, 5, 4);

  // 3d. Glossy Showroom Garage Epoxy Floor
  const epCanvas = document.createElement('canvas');
  epCanvas.width = 512;
  epCanvas.height = 512;
  const ectx = epCanvas.getContext('2d')!;
  ectx.fillStyle = '#232833';
  ectx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 0) {
        ectx.fillStyle = '#2b3240';
        ectx.fillRect(c * 64, r * 64, 64, 64);
      }
    }
  }
  ectx.strokeStyle = 'rgba(245, 184, 46, 0.42)';
  ectx.lineWidth = 6;
  ectx.strokeRect(10, 10, 492, 492);
  const garageEpoxy = finalizeTexture(epCanvas, maxAniso, true, 3, 3);

  // 3e. Brick Relief Bump Map
  const brBumpCanvas = document.createElement('canvas');
  brBumpCanvas.width = 256;
  brBumpCanvas.height = 256;
  const bbr = brBumpCanvas.getContext('2d')!;
  bbr.fillStyle = '#b4b4b4';
  bbr.fillRect(0, 0, 256, 256);
  bbr.fillStyle = '#303030';
  for (let y = 0; y < 256; y += 16) {
    bbr.fillRect(0, y, 256, 2);
    const off = (y / 16) % 2 === 0 ? 0 : 16;
    for (let x = off; x < 256; x += 32) {
      bbr.fillRect(x, y, 2, 16);
    }
  }
  const brickBump = finalizeTexture(brBumpCanvas, maxAniso, false, 2, 4);

  // 4. Helipad Texture
  const heliCanvas = document.createElement('canvas');
  heliCanvas.width = 512;
  heliCanvas.height = 512;
  const hctx = heliCanvas.getContext('2d')!;
  hctx.fillStyle = '#1b202a';
  hctx.fillRect(0, 0, 512, 512);
  hctx.strokeStyle = '#f5b82e';
  hctx.lineWidth = 18;
  hctx.beginPath();
  hctx.arc(256, 256, 212, 0, Math.PI * 2);
  hctx.stroke();
  hctx.strokeStyle = '#ffffff';
  hctx.lineWidth = 6;
  hctx.setLineDash([24, 18]);
  hctx.beginPath();
  hctx.arc(256, 256, 178, 0, Math.PI * 2);
  hctx.stroke();
  hctx.setLineDash([]);
  hctx.fillStyle = '#f5b82e';
  hctx.fillRect(168, 138, 36, 236);
  hctx.fillRect(308, 138, 36, 236);
  hctx.fillRect(168, 236, 176, 40);
  const helipad = finalizeTexture(heliCanvas, maxAniso, true);

  // 5. Building Facades + Emissive Window Night Glow Maps
  const glassSet = createFacadeTextures('#162336', '#0c1420', ['#ffe19c', '#7bc4ed', '#d4ecff'], '#0f1724', maxAniso);
  const goldSet = createFacadeTextures('#292014', '#16110a', ['#ffd873', '#fff0b8'], '#2b2217', maxAniso);
  const brickSet = createFacadeTextures('#6d4c3d', '#2d2420', ['#ffd79a', '#fef3c7'], '#1c1d24', maxAniso, true);

  // 6. Terrain Detail
  const tCanvas = document.createElement('canvas');
  tCanvas.width = 512;
  tCanvas.height = 512;
  const tctx = tCanvas.getContext('2d')!;
  tctx.fillStyle = '#d4d4d4';
  tctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9500; i++) {
    const v = 182 + Math.floor(Math.random() * 64);
    tctx.fillStyle = `rgb(${v},${v},${v})`;
    tctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 4);
  }
  const terrainDetail = finalizeTexture(tCanvas, maxAniso, true, 36, 36);

  // 7. Palm Bark
  const barkCanvas = document.createElement('canvas');
  barkCanvas.width = 256;
  barkCanvas.height = 512;
  const bctx = barkCanvas.getContext('2d')!;
  bctx.fillStyle = '#6f523a';
  bctx.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 512; y += 22) {
    bctx.fillStyle = '#4f3825';
    bctx.fillRect(0, y, 256, 6);
    bctx.fillStyle = '#856549';
    bctx.fillRect(0, y + 6, 256, 5);
  }
  for (let i = 0; i < 1600; i++) {
    bctx.fillStyle = Math.random() > 0.5 ? 'rgba(40,26,16,0.35)' : 'rgba(160,128,96,0.28)';
    bctx.fillRect(Math.random() * 256, Math.random() * 512, 2, 10);
  }
  const palmBark = finalizeTexture(barkCanvas, maxAniso, true, 1, 3);

  // 8. Palm Frond
  const frondCanvas = document.createElement('canvas');
  frondCanvas.width = 256;
  frondCanvas.height = 512;
  const fctx = frondCanvas.getContext('2d')!;
  fctx.clearRect(0, 0, 256, 512);
  fctx.strokeStyle = '#3f6e2d';
  fctx.lineWidth = 8;
  fctx.beginPath();
  fctx.moveTo(128, 510);
  fctx.lineTo(128, 16);
  fctx.stroke();
  for (let y = 480; y >= 24; y -= 16) {
    const t = 1 - y / 512;
    const span = Math.sin(t * Math.PI) * 114 + 12;
    fctx.fillStyle = y % 32 === 0 ? '#2f7a38' : '#3a8c44';
    fctx.beginPath();
    fctx.moveTo(126, y);
    fctx.quadraticCurveTo(126 - span * 0.6, y - 14, 126 - span, y - 2);
    fctx.quadraticCurveTo(126 - span * 0.5, y + 4, 126, y + 7);
    fctx.fill();
    fctx.beginPath();
    fctx.moveTo(130, y);
    fctx.quadraticCurveTo(130 + span * 0.6, y - 14, 130 + span, y - 2);
    fctx.quadraticCurveTo(130 + span * 0.5, y + 4, 130, y + 7);
    fctx.fill();
  }
  const palmFrond = finalizeTexture(frondCanvas, maxAniso, true);

  // 9. Supply Crate Wood
  const crateCanvas = document.createElement('canvas');
  crateCanvas.width = 256;
  crateCanvas.height = 256;
  const cctx = crateCanvas.getContext('2d')!;
  cctx.fillStyle = '#9c6b3d';
  cctx.fillRect(0, 0, 256, 256);
  cctx.strokeStyle = '#5c3b1e';
  cctx.lineWidth = 14;
  cctx.strokeRect(8, 8, 240, 240);
  cctx.beginPath();
  cctx.moveTo(12, 12);
  cctx.lineTo(244, 244);
  cctx.moveTo(244, 12);
  cctx.lineTo(12, 244);
  cctx.stroke();
  const crateWood = finalizeTexture(crateCanvas, maxAniso, true);

  // 10. Car Paint Micro-Flake Roughness
  const flakeCanvas = document.createElement('canvas');
  flakeCanvas.width = 256;
  flakeCanvas.height = 256;
  const flctx = flakeCanvas.getContext('2d')!;
  flctx.fillStyle = '#323232';
  flctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3600; i++) {
    const v = 30 + Math.floor(Math.random() * 44);
    flctx.fillStyle = `rgb(${v},${v},${v})`;
    flctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const carFlakeRoughness = finalizeTexture(flakeCanvas, maxAniso, false, 4, 4);

  // 11. Contact Shadow
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const sctx = shadowCanvas.getContext('2d')!;
  const grad = sctx.createRadialGradient(128, 128, 18, 128, 128, 122);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 256, 256);
  const contactShadow = finalizeTexture(shadowCanvas, 1, true);

  // 12. Vice City Signage, Storefronts & Estate Interior Art / TV
  const sheruSign = finalizeTexture(
    makeBannerCanvas('#1d0b2c', '#f43f8e', 'STARFISH ESTATE', 'SHERU BHAI · VICE CITY', '#22d3ee'),
    maxAniso,
    true,
  );
  const billboardEmpire = finalizeTexture(
    makeBannerCanvas('#170926', '#22d3ee', 'VICE CITY', 'WELCOME TO 1986 PARADISE', '#ff66b2'),
    maxAniso,
    true,
  );
  const billboardMotors = finalizeTexture(
    makeBannerCanvas('#1d0c1c', '#f43f8e', 'SUNSHINE AUTOS', 'INFERNUS · CHEETAH · CRUISER', '#22d3ee'),
    maxAniso,
    true,
  );
  const paySpraySign = finalizeTexture(
    makeBannerCanvas('#0b1d28', '#22d3ee', "PAY 'N' SPRAY", 'VICE AUTO · REPAINT · CLEAR STARS', '#f43f8e'),
    maxAniso,
    true,
  );
  const armorySign = finalizeTexture(
    makeBannerCanvas('#240a16', '#f43f8e', 'AMMU-NATION', 'VICE CITY TACTICAL · RPG · RIFLES', '#fde047'),
    maxAniso,
    true,
  );
  const bankSign = finalizeTexture(
    makeBannerCanvas('#0d1c2b', '#22d3ee', 'EL BANCO', 'VICE CITY CENTRAL VAULT', '#fde047'),
    maxAniso,
    true,
  );

  // Giant Mansion Living Room TV Screen (Vice City 1986 Broadcast!)
  const tvCanvas = document.createElement('canvas');
  tvCanvas.width = 512;
  tvCanvas.height = 288;
  const tvctx = tvCanvas.getContext('2d')!;
  const tvGrad = tvctx.createLinearGradient(0, 0, 512, 288);
  tvGrad.addColorStop(0, '#1e0b36');
  tvGrad.addColorStop(0.5, '#6b1854');
  tvGrad.addColorStop(1, '#0c4a6e');
  tvctx.fillStyle = tvGrad;
  tvctx.fillRect(0, 0, 512, 288);
  // Retro sun & Miami palm skyline on TV
  tvctx.fillStyle = '#fb7185';
  tvctx.beginPath();
  tvctx.arc(380, 125, 58, 0, Math.PI * 2);
  tvctx.fill();
  tvctx.fillStyle = '#0c081a';
  for (let i = 0; i < 12; i++) {
    const bh = 60 + ((i * 37) % 110);
    tvctx.fillRect(i * 44, 240 - bh, 38, bh);
  }
  tvctx.fillStyle = '#f43f8e';
  tvctx.fillRect(0, 232, 512, 56);
  tvctx.fillStyle = '#ffffff';
  tvctx.font = 'bold 25px "Chakra Petch", sans-serif';
  tvctx.fillText('LIVE · VCN VICE CITY NEWS 1986', 20, 266);
  tvctx.fillStyle = '#22d3ee';
  tvctx.font = 'bold 40px "Chakra Petch", sans-serif';
  tvctx.fillText('VICE CITY 4K', 24, 60);
  const tvScreen = finalizeTexture(tvCanvas, maxAniso, true);

  // Luxury Abstract Gold & Lion Paintings for Mansion Walls
  const makePainting = (bg1: string, bg2: string, accent: string, title: string) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 192;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 256, 192);
    g.addColorStop(0, bg1);
    g.addColorStop(1, bg2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 192);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(128, 86, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(24, 132, 208, 22);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 20px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 128, 176);
    return finalizeTexture(c, maxAniso, true);
  };
  const paintingRoyal = makePainting('#271708', '#78350f', '#fbbf24', 'ROYAL LION');
  const paintingCity = makePainting('#0f172a', '#1d4ed8', '#f59e0b', 'GOLDEN HORIZON');

  // Storefront Striped Awnings
  const makeAwning = (c1: string, c2: string) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    for (let x = 0; x < 256; x += 32) {
      ctx.fillStyle = (x / 32) % 2 === 0 ? c1 : c2;
      ctx.fillRect(x, 0, 32, 128);
    }
    return finalizeTexture(c, maxAniso, true, 3, 1);
  };
  const awningStripeRed = makeAwning('#b91c1c', '#f8fafc');
  const awningStripeBlue = makeAwning('#1e3a8a', '#f5b82e');

  // Circular Bank Vault Steel Door Texture
  const vdCanvas = document.createElement('canvas');
  vdCanvas.width = 256;
  vdCanvas.height = 256;
  const vctx = vdCanvas.getContext('2d')!;
  vctx.fillStyle = '#475569';
  vctx.fillRect(0, 0, 256, 256);
  vctx.strokeStyle = '#cbd5e1';
  vctx.lineWidth = 14;
  vctx.beginPath();
  vctx.arc(128, 128, 102, 0, Math.PI * 2);
  vctx.stroke();
  vctx.strokeStyle = '#f5b82e';
  vctx.lineWidth = 10;
  vctx.beginPath();
  vctx.arc(128, 128, 56, 0, Math.PI * 2);
  vctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    vctx.beginPath();
    vctx.moveTo(128, 128);
    vctx.lineTo(128 + Math.cos(a) * 56, 128 + Math.sin(a) * 56);
    vctx.stroke();
  }
  const vaultDoor = finalizeTexture(vdCanvas, maxAniso, true);

  // 13. Vice City 1986 Neon Marquee Signs & Retro Art Deco Textures
  const makeViceNeonBanner = (
    topBg: string,
    botBg: string,
    border: string,
    title: string,
    subtitle: string,
    titleCol: string,
    subCol: string,
  ): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 384;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 0, 384);
    g.addColorStop(0, topBg);
    g.addColorStop(1, botBg);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 384);

    // 1980s retro horizon sun stripes behind lettering
    const sunG = ctx.createLinearGradient(0, 56, 0, 250);
    sunG.addColorStop(0, '#fde047');
    sunG.addColorStop(0.5, '#fb7185');
    sunG.addColorStop(1, '#c026d3');
    ctx.fillStyle = sunG;
    ctx.beginPath();
    ctx.arc(512, 165, 118, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = botBg;
    for (let y = 165; y < 290; y += 22) {
      ctx.fillRect(380, y, 264, 8);
    }

    // Double neon tube border
    ctx.strokeStyle = border;
    ctx.lineWidth = 12;
    ctx.strokeRect(16, 16, 992, 352);
    ctx.strokeStyle = subCol;
    ctx.lineWidth = 4;
    ctx.strokeRect(32, 32, 960, 320);

    // Bold glowing neon lettering
    ctx.shadowColor = titleCol;
    ctx.shadowBlur = 22;
    ctx.fillStyle = titleCol;
    ctx.font = 'bold 92px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 512, 162);

    ctx.shadowColor = subCol;
    ctx.shadowBlur = 14;
    ctx.fillStyle = subCol;
    ctx.font = 'bold 38px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(subtitle, 512, 276);
    ctx.shadowBlur = 0;

    return finalizeTexture(c, maxAniso, true);
  };

  const viceOceanViewSign = makeViceNeonBanner(
    '#140b29',
    '#2a0f3b',
    '#f43f8e',
    'OCEAN VIEW',
    'VICE BEACH HOTEL · EST. 1986',
    '#ff66b2',
    '#22d3ee',
  );
  const viceMalibuSign = makeViceNeonBanner(
    '#0b0d24',
    '#240833',
    '#22d3ee',
    'MALIBU CLUB',
    'NEON LOUNGE · DISCO · VIP',
    '#22d3ee',
    '#f43f8e',
  );
  const viceBeachBanner = makeViceNeonBanner(
    '#1e0b2e',
    '#0e172a',
    '#fb7185',
    'VICE BEACH',
    'PALM BOULEVARD · OCEAN DRIVE',
    '#fde047',
    '#22d3ee',
  );
  const viceWelcomeSign = makeViceNeonBanner(
    '#1b092e',
    '#091c33',
    '#f43f8e',
    'VICE CITY',
    'OCEAN DRIVE · STARFISH ISLAND',
    '#ff66b2',
    '#22d3ee',
  );
  const viceMallSign = makeViceNeonBanner(
    '#141033',
    '#290d38',
    '#22d3ee',
    'NORTH POINT MALL',
    'VICE POINT SHOPPING PLAZA',
    '#67e8f9',
    '#fb7185',
  );
  const viceNewsSign = makeViceNeonBanner(
    '#0b192c',
    '#1d0f36',
    '#fbbf24',
    'VCN TOWER',
    'VICE CITY NEWS NETWORK · 1986',
    '#fde047',
    '#22d3ee',
  );
  const viceSunshineSign = makeViceNeonBanner(
    '#240b24',
    '#0e1b2e',
    '#fb7185',
    'SUNSHINE AUTOS',
    'EXOTIC IMPORTS · LITTLE HAVANA',
    '#ff66b2',
    '#fde047',
  );

  // Pastel Art Deco Miami Hotel & Skyscraper Facades + Neon Window Emissives
  const viceDecoSet = createFacadeTextures(
    '#f5e6d8',
    '#2dd4bf',
    ['#ff99cc', '#fef08a', '#67e8f9', '#fed7aa'],
    '#1e3a4c',
    maxAniso,
    false,
  );
  const vicePinkDecoSet = createFacadeTextures(
    '#fbcfe8',
    '#f43f8e',
    ['#fef08a', '#67e8f9', '#ffd1e8', '#fde68a'],
    '#2e1a36',
    maxAniso,
    false,
  );
  const viceTealTowerSet = createFacadeTextures(
    '#113247',
    '#22d3ee',
    ['#67e8f9', '#ff85c0', '#fde047', '#a5f3fc'],
    '#0c2436',
    maxAniso,
    false,
  );

  // Iconic 1986 Vice Tropical Floral Hawaiian Shirt Texture
  const hawCanvas = document.createElement('canvas');
  hawCanvas.width = 256;
  hawCanvas.height = 256;
  const hw = hawCanvas.getContext('2d')!;
  hw.fillStyle = '#0891b2';
  hw.fillRect(0, 0, 256, 256);
  const leafCols = ['#0e7490', '#22d3ee', '#14b8a6', '#f43f8e', '#fef08a'];
  for (let i = 0; i < 42; i++) {
    const px = ((i * 59) % 240) + 8;
    const py = ((i * 83) % 240) + 8;
    hw.save();
    hw.translate(px, py);
    hw.rotate((i * 1.1) % (Math.PI * 2));
    hw.fillStyle = leafCols[i % leafCols.length];
    if (i % 4 === 0) {
      // Tropical hibiscus blossom
      for (let p = 0; p < 5; p++) {
        hw.rotate((Math.PI * 2) / 5);
        hw.beginPath();
        hw.ellipse(8, 0, 7, 4, 0, 0, Math.PI * 2);
        hw.fill();
      }
      hw.fillStyle = '#fde047';
      hw.beginPath();
      hw.arc(0, 0, 3.5, 0, Math.PI * 2);
      hw.fill();
    } else {
      // Palm frond leaf silhouette
      hw.beginPath();
      hw.ellipse(0, 0, 16, 6, 0, 0, Math.PI * 2);
      hw.fill();
    }
    hw.restore();
  }
  const viceHawaiianShirt = finalizeTexture(hawCanvas, maxAniso, true, 2, 2);

  // Pastel Art Deco Checkered Lobby Marble Floor (Ocean View Hotel)
  const chkCanvas = document.createElement('canvas');
  chkCanvas.width = 512;
  chkCanvas.height = 512;
  const ch = chkCanvas.getContext('2d')!;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      ch.fillStyle = (r + c) % 2 === 0 ? '#fdf2e9' : '#2dd4bf';
      ch.fillRect(c * 64, r * 64, 64, 64);
      ch.strokeStyle = 'rgba(244, 63, 142, 0.22)';
      ch.lineWidth = 2;
      ch.strokeRect(c * 64 + 1, r * 64 + 1, 62, 62);
    }
  }
  const viceCheckerFloor = finalizeTexture(chkCanvas, maxAniso, true, 4, 4);

  // Glowing Neon Disco Dance Floor Texture (Malibu Club)
  const clubCanvas = document.createElement('canvas');
  clubCanvas.width = 512;
  clubCanvas.height = 512;
  const cl = clubCanvas.getContext('2d')!;
  cl.fillStyle = '#090714';
  cl.fillRect(0, 0, 512, 512);
  const discoCols = ['#f43f8e', '#06b6d4', '#a855f7', '#f59e0b', '#ec4899', '#22d3ee'];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      cl.fillStyle = discoCols[(r * 3 + c * 5) % discoCols.length];
      cl.fillRect(c * 64 + 6, r * 64 + 6, 52, 52);
      cl.fillStyle = 'rgba(255,255,255,0.28)';
      cl.fillRect(c * 64 + 14, r * 64 + 14, 36, 36);
    }
  }
  const viceClubFloor = finalizeTexture(clubCanvas, maxAniso, true, 2, 2);

  // GTA VI Leonida / Vice City Intl Airport Runway 09/27 Procedural Asphalt Texture
  const runCanvas = document.createElement('canvas');
  runCanvas.width = 512;
  runCanvas.height = 1024;
  const rn = runCanvas.getContext('2d')!;
  rn.fillStyle = '#23262e';
  rn.fillRect(0, 0, 512, 1024);
  // Subtle rubber tire skid marks near touchdown zone
  rn.fillStyle = 'rgba(10, 12, 16, 0.35)';
  rn.fillRect(156, 120, 72, 280);
  rn.fillRect(284, 120, 72, 280);
  rn.fillRect(156, 624, 72, 280);
  rn.fillRect(284, 624, 72, 280);
  // Edge lines
  rn.fillStyle = '#e2e8f0';
  rn.fillRect(18, 0, 10, 1024);
  rn.fillRect(484, 0, 10, 1024);
  // Threshold piano keys (North & South)
  for (let i = 0; i < 8; i++) {
    const px = 46 + i * 54;
    rn.fillRect(px, 24, 28, 72);
    rn.fillRect(px, 928, 28, 72);
  }
  // Dashed centerline
  for (let y = 210; y < 810; y += 72) {
    rn.fillRect(249, y, 14, 42);
  }
  // Runway designation numbers 09 / 27
  rn.fillStyle = '#f8fafc';
  rn.font = 'bold 78px "Chakra Petch", sans-serif';
  rn.textAlign = 'center';
  rn.textBaseline = 'middle';
  rn.fillText('09', 256, 152);
  rn.save();
  rn.translate(256, 872);
  rn.rotate(Math.PI);
  rn.fillText('27', 0, 0);
  rn.restore();
  const viceRunway = finalizeTexture(runCanvas, maxAniso, true);

  const viceAirportSign = makeViceNeonBanner(
    '#0b132b',
    '#1c2541',
    '#22d3ee',
    'VICE CITY INTL',
    'LEONIDA AVIATION · TERMINAL VCIA',
    '#67e8f9',
    '#f43f8e',
  );
  const vicePortSign = makeViceNeonBanner(
    '#0c1a2e',
    '#1e1233',
    '#f59e0b',
    'PORT VICECITY',
    'LEONIDA MARITIME CARGO & MARINA',
    '#fde047',
    '#22d3ee',
  );
  const viceKeysSign = makeViceNeonBanner(
    '#1b0b2e',
    '#082f49',
    '#f43f8e',
    'LEONIDA KEYS',
    'OVERSEAS HIGHWAY · KEY VICE',
    '#ff66b2',
    '#2dd4bf',
  );
  const viceHillSign = makeViceNeonBanner(
    '#1a0826',
    '#09182e',
    '#f43f8e',
    'VICE CITY · VI',
    'STATE OF LEONIDA · SUNSHINE COAST',
    '#ff70c8',
    '#22d3ee',
  );

  return {
    asphalt,
    asphaltBump,
    sidewalk,
    marble,
    italianMarble,
    italianMarbleRoughness,
    hardwoodFloor,
    hardwoodBump,
    garageEpoxy,
    brickBump,
    helipad,
    buildingGlass: glassSet.albedo,
    buildingGlassEmissive: glassSet.emissive,
    buildingGold: goldSet.albedo,
    buildingGoldEmissive: goldSet.emissive,
    buildingBrick: brickSet.albedo,
    buildingBrickEmissive: brickSet.emissive,
    terrainDetail,
    palmBark,
    palmFrond,
    crateWood,
    carFlakeRoughness,
    contactShadow,
    sheruSign,
    billboardEmpire,
    billboardMotors,
    paySpraySign,
    armorySign,
    bankSign,
    tvScreen,
    paintingRoyal,
    paintingCity,
    awningStripeRed,
    awningStripeBlue,
    vaultDoor,
    viceOceanViewSign,
    viceMalibuSign,
    viceBeachBanner,
    viceWelcomeSign,
    viceMallSign,
    viceNewsSign,
    viceSunshineSign,
    viceArtDecoFacade: viceDecoSet.albedo,
    viceArtDecoEmissive: viceDecoSet.emissive,
    vicePinkDecoFacade: vicePinkDecoSet.albedo,
    vicePinkDecoEmissive: vicePinkDecoSet.emissive,
    viceTealTowerFacade: viceTealTowerSet.albedo,
    viceTealTowerEmissive: viceTealTowerSet.emissive,
    viceHawaiianShirt,
    viceCheckerFloor,
    viceClubFloor,
    viceRunway,
    viceAirportSign,
    vicePortSign,
    viceKeysSign,
    viceHillSign,
    dispose: () => {
      asphalt.dispose();
      asphaltBump.dispose();
      sidewalk.dispose();
      marble.dispose();
      italianMarble.dispose();
      italianMarbleRoughness.dispose();
      hardwoodFloor.dispose();
      hardwoodBump.dispose();
      garageEpoxy.dispose();
      brickBump.dispose();
      helipad.dispose();
      glassSet.albedo.dispose();
      glassSet.emissive.dispose();
      goldSet.albedo.dispose();
      goldSet.emissive.dispose();
      brickSet.albedo.dispose();
      brickSet.emissive.dispose();
      terrainDetail.dispose();
      palmBark.dispose();
      palmFrond.dispose();
      crateWood.dispose();
      carFlakeRoughness.dispose();
      contactShadow.dispose();
      sheruSign.dispose();
      billboardEmpire.dispose();
      billboardMotors.dispose();
      paySpraySign.dispose();
      armorySign.dispose();
      bankSign.dispose();
      tvScreen.dispose();
      paintingRoyal.dispose();
      paintingCity.dispose();
      awningStripeRed.dispose();
      awningStripeBlue.dispose();
      vaultDoor.dispose();
      viceOceanViewSign.dispose();
      viceMalibuSign.dispose();
      viceBeachBanner.dispose();
      viceWelcomeSign.dispose();
      viceMallSign.dispose();
      viceNewsSign.dispose();
      viceSunshineSign.dispose();
      viceDecoSet.albedo.dispose();
      viceDecoSet.emissive.dispose();
      vicePinkDecoSet.albedo.dispose();
      vicePinkDecoSet.emissive.dispose();
      viceTealTowerSet.albedo.dispose();
      viceTealTowerSet.emissive.dispose();
      viceHawaiianShirt.dispose();
      viceCheckerFloor.dispose();
      viceClubFloor.dispose();
      viceRunway.dispose();
      viceAirportSign.dispose();
      vicePortSign.dispose();
      viceKeysSign.dispose();
      viceHillSign.dispose();
    },
  };
}
