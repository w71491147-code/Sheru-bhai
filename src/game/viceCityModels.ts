import * as THREE from 'three';
import {
  AnimatedDoor,
  InteractableSpot,
  InteriorZone,
  WallCollider3D,
} from './interiors';
import { ProceduralTextureSet } from './textures';

export const OCEAN_VIEW_POS = { x: -32, z: 100 };
export const MALIBU_CLUB_POS = { x: 32, z: 100 };

export interface ViceCityBundle {
  walls: WallCollider3D[];
  doors: AnimatedDoor[];
  interiors: InteriorZone[];
  interactables: InteractableSpot[];
  neonTrimMats: THREE.MeshStandardMaterial[];
  windowEmissiveMats: THREE.MeshStandardMaterial[];
  danceFloorMat: THREE.MeshStandardMaterial;
  discoRig: THREE.Group;
  turntables: THREE.Object3D[];
  speedboat: THREE.Group;
  ferrisWheelRotor: THREE.Group;
  radarDishes: THREE.Object3D[];
  updateViceAnimations: (elapsed: number, dt: number) => void;
}

function addWall(
  parent: THREE.Group,
  ox: number,
  oy: number,
  oz: number,
  cx: number,
  cy: number,
  cz: number,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  walls: WallCollider3D[],
  castShadow = true,
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(cx, cy, cz);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  parent.add(m);

  walls.push({
    minX: ox + cx - w / 2,
    maxX: ox + cx + w / 2,
    minY: oy + cy - h / 2,
    maxY: oy + cy + h / 2,
    minZ: oz + cz - d / 2,
    maxZ: oz + cz + d / 2,
  });
  return m;
}

function makeNeonMat(colorHex: number, intensity = 0.52): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: intensity,
    roughness: 0.28,
    metalness: 0.12,
  });
}

/**
 * Glowing 3D Neon Palm Tree Silhouette mounted on Malibu Club & Ocean Drive Art Deco facades
 */
function createNeonPalmSculpture(
  trunkMat: THREE.MeshStandardMaterial,
  frondMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const g = new THREE.Group();
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.28, 1.3, 0),
    new THREE.Vector3(0.15, 2.7, 0),
    new THREE.Vector3(-0.08, 3.8, 0),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 14, 0.085, 8, false), trunkMat);
  g.add(trunk);

  const frondAngles = [-1.45, -0.9, -0.35, 0.35, 0.9, 1.45];
  frondAngles.forEach((ang) => {
    const dir = Math.sign(ang);
    const fCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.08, 3.8, 0),
      new THREE.Vector3(-0.08 + Math.sin(ang) * 0.95, 4.18, 0),
      new THREE.Vector3(-0.08 + Math.sin(ang) * 1.65, 3.55 - Math.abs(ang) * 0.25, 0),
    ]);
    const frond = new THREE.Mesh(
      new THREE.TubeGeometry(fCurve, 10, 0.055, 6, false),
      frondMat,
    );
    frond.position.z = dir * 0.02;
    g.add(frond);
  });
  return g;
}

/**
 * Iconic Vice Beach Elevated Art Deco Lifeguard Watchtower
 */
function createLifeguardTower(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.crateWood,
    color: 0xb08968,
    roughness: 0.85,
  });
  const whitePaint = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42 });
  const tealPaint = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.35 });
  const pinkPaint = new THREE.MeshStandardMaterial({ color: 0xf43f8e, roughness: 0.35 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.32 });

  // 4 Sturdy Timber Stilts
  [
    [-1.4, -1.4],
    [1.4, -1.4],
    [-1.4, 1.4],
    [1.4, 1.4],
  ].forEach(([sx, sz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.0, 0.24), woodMat);
    post.position.set(sx, 1.5, sz);
    post.castShadow = true;
    g.add(post);
  });

  // Cross Braces
  const brace = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 0.14), woodMat);
  brace.position.set(0, 1.4, 1.4);
  brace.rotation.z = 0.42;
  const brace2 = brace.clone();
  brace2.rotation.z = -0.42;
  g.add(brace, brace2);

  // Elevated Observation Deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.24, 4.2), woodMat);
  deck.position.set(0, 3.0, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);

  // Cabin Walls (pastel Miami white & turquoise Art Deco stripes)
  const cabinBase = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.35, 2.7), whitePaint);
  cabinBase.position.set(0, 3.78, -0.2);
  cabinBase.castShadow = true;
  const tealBand = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.26, 2.8), tealPaint);
  tealBand.position.set(0, 3.65, -0.2);
  const pinkBand = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.18, 2.8), pinkPaint);
  pinkBand.position.set(0, 4.18, -0.2);
  g.add(cabinBase, tealBand, pinkBand);

  // Corner roof posts + Slanted Tropical Roof
  [
    [-1.25, -1.45],
    [1.25, -1.45],
    [-1.25, 1.05],
    [1.25, 1.05],
  ].forEach(([px, pz]) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.3, 0.14), whitePaint);
    p.position.set(px, 5.0, pz);
    g.add(p);
  });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.22, 4.1), tealPaint);
  roof.position.set(0, 5.75, -0.1);
  roof.rotation.x = 0.14;
  roof.castShadow = true;
  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 4.2), whitePaint);
  roofTrim.position.set(0, 5.64, -0.1);
  roofTrim.rotation.x = 0.14;
  g.add(roof, roofTrim);

  // Wooden Beach Stairs leading up
  for (let i = 0; i < 7; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 0.36), woodMat);
    step.position.set(0, 0.38 + i * 0.38, 2.0 + (6 - i) * 0.32);
    step.castShadow = true;
    g.add(step);
  }

  // Red Lifebuoy Ring mounted on front railing
  const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.11, 10, 20), redMat);
  buoy.position.set(1.2, 3.72, 1.24);
  g.add(buoy);

  // Tropical Surfboard leaned against stilts
  const boardGeo = new THREE.CapsuleGeometry(0.24, 1.45, 6, 12);
  boardGeo.scale(1, 1, 0.24);
  const board = new THREE.Mesh(boardGeo, pinkPaint);
  board.position.set(-1.95, 1.05, 0.6);
  board.rotation.z = -0.22;
  board.rotation.y = 0.3;
  g.add(board);

  return g;
}

/**
 * Vice Beach Cabana Umbrella & Lounge Chair Pair
 */
function createBeachCabana(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.6, roughness: 0.3 });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const loungeMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.65, 8), poleMat);
  pole.position.y = 1.32;
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.95, 0.68, 12, 1, true), canopyMat);
  canopy.position.y = 2.55;
  canopy.castShadow = true;
  g.add(pole, canopy);

  [-1.05, 1.05].forEach((lx) => {
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.16, 1.85), loungeMat);
    chair.position.set(lx, 0.32, 0.15);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 0.78), canopyMat);
    back.position.set(lx, 0.58, -0.62);
    back.rotation.x = 0.68;
    g.add(chair, back);
  });

  return g;
}

/**
 * Classic Vice City "Squalo" Cigarette Offshore Racing Speedboat
 */
function createViceSpeedboat(): THREE.Group {
  const boat = new THREE.Group();
  const hullWhite = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.14,
    metalness: 0.15,
    clearcoat: 1.0,
  });
  const stripePink = new THREE.MeshPhysicalMaterial({
    color: 0xf43f8e,
    roughness: 0.18,
    metalness: 0.4,
    clearcoat: 1.0,
  });
  const stripeCyan = new THREE.MeshPhysicalMaterial({
    color: 0x06b6d4,
    roughness: 0.18,
    metalness: 0.45,
    clearcoat: 1.0,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.08,
    metalness: 0.85,
    transparent: true,
    opacity: 0.75,
  });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.94, roughness: 0.14 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0xfdf2e9, roughness: 0.55 });

  // Pointed aerodynamic speedboat hull via ExtrudeGeometry
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-1.35, -4.6);
  hullShape.lineTo(1.35, -4.6);
  hullShape.lineTo(1.5, 1.4);
  hullShape.lineTo(0, 5.2);
  hullShape.lineTo(-1.5, 1.4);
  hullShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 1.05,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSize: 0.14,
    bevelSegments: 2,
  });
  hullGeo.rotateX(Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, hullWhite);
  hull.position.y = 1.05;
  hull.castShadow = true;
  boat.add(hull);

  // Dual 1986 racing stripes along the bow deck
  const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 7.2), stripePink);
  s1.position.set(-0.34, 1.24, 0.2);
  const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 7.2), stripeCyan);
  s2.position.set(0.34, 1.24, 0.2);
  boat.add(s1, s2);

  // Open Cockpit Well + Tinted Wraparound Windscreen + Bucket Seats
  const well = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.25, 2.8), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
  well.position.set(0, 1.15, -1.6);
  const windscreen = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.58, 0.14), glassMat);
  windscreen.position.set(0, 1.48, 0.05);
  windscreen.rotation.x = -0.62;
  const seatL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.65, 0.65), seatMat);
  seatL.position.set(-0.55, 1.42, -1.25);
  const seatR = seatL.clone();
  seatR.position.x = 0.55;
  const sunPad = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 1.5), stripePink);
  sunPad.position.set(0, 1.28, -3.55);
  boat.add(well, windscreen, seatL, seatR, sunPad);

  // Twin Chrome Outboard V8 Engines on Stern
  [-0.55, 0.55].forEach((mx) => {
    const motor = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.95, 0.65), chromeMat);
    motor.position.set(mx, 0.95, -4.95);
    const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.68), stripeCyan);
    cowl.position.set(mx, 1.48, -4.95);
    boat.add(motor, cowl);
  });

  return boat;
}

/**
 * Shared helper: creates a beveled architectural slab/tower volume via ExtrudeGeometry
 * so building corners, podiums, and ledges catch realistic specular highlights instead of razor-sharp 90° box edges.
 */
function createBeveledTowerGeo(w: number, h: number, d: number, bevel = 0.28): THREE.ExtrudeGeometry {
  const hw = Math.max(0.4, w / 2 - bevel);
  const hd = Math.max(0.4, d / 2 - bevel);
  const r = Math.min(0.65, hw * 0.25, hd * 0.25);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.2, h - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 6,
  });
  // Extrude runs along +Z; rotate so extrusion runs vertically along +Y and centers on Y = [0..h]
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, bevel, 0);
  return geo;
}

/**
 * Shared helper: sculpted high-poly Art Deco stepped crown spire built with LatheGeometry.
 */
function createArtDecoSpireGeo(radius: number, height: number): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(radius, 0),
    new THREE.Vector2(radius, height * 0.14),
    new THREE.Vector2(radius * 0.72, height * 0.18),
    new THREE.Vector2(radius * 0.68, height * 0.34),
    new THREE.Vector2(radius * 0.44, height * 0.4),
    new THREE.Vector2(radius * 0.38, height * 0.56),
    new THREE.Vector2(radius * 0.16, height * 0.64),
    new THREE.Vector2(radius * 0.08, height * 0.88),
    new THREE.Vector2(0.03, height),
  ];
  return new THREE.LatheGeometry(pts, 18);
}

/**
 * Shared helper: realistic rooftop mechanical penthouse, HVAC chillers, cooling fan drums & comms mast.
 */
function addRooftopMachinery(
  parent: THREE.Group,
  roofY: number,
  w: number,
  d: number,
  concreteMat: THREE.Material,
  metalMat: THREE.Material,
  darkVentMat: THREE.Material,
): void {
  const hw = w * 0.34;
  const hd = d * 0.34;
  const hvacOffsets: Array<[number, number]> = [
    [-hw * 0.65, -hd * 0.55],
    [hw * 0.65, -hd * 0.55],
    [-hw * 0.55, hd * 0.55],
  ];
  hvacOffsets.forEach(([hx, hz], idx) => {
    const unitW = idx === 2 ? 2.6 : 3.2;
    const unitD = 2.0;
    const unitH = 1.45;
    const box = new THREE.Mesh(new THREE.BoxGeometry(unitW, unitH, unitD), metalMat);
    box.position.set(hx, roofY + unitH / 2, hz);
    box.castShadow = true;
    parent.add(box);

    // Dual circular top fan shrouds
    [-unitW * 0.24, unitW * 0.24].forEach((fx) => {
      const fanRing = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.24, 14), darkVentMat);
      fanRing.position.set(hx + fx, roofY + unitH + 0.12, hz);
      parent.add(fanRing);
    });
  });

  // Elevated Concrete Elevator Machine Room + Exhaust Pipe
  const mech = new THREE.Mesh(new THREE.BoxGeometry(Math.min(5.2, w * 0.28), 2.6, Math.min(4.4, d * 0.28)), concreteMat);
  mech.position.set(hw * 0.45, roofY + 1.3, hd * 0.4);
  mech.castShadow = true;
  const ventPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.1, 10), metalMat);
  ventPipe.position.set(hw * 0.45 + 1.2, roofY + 3.2, hd * 0.4);
  parent.add(mech, ventPipe);
}

/**
 * High-Poly Ocean Drive Art Deco Strip Hotel (Beveled Stucco, Wrap-Around 3D Balconies,
 * Glass Railings, Fluted Corner Columns, Colonnade Entry Portico, Rooftop Penthouse & HVAC)
 */
export function createViceStripHotel(
  w: number,
  d: number,
  h: number,
  baseHex: number,
  trimHex: number,
  neonHex: number,
  textures: ProceduralTextureSet,
  neonRegistry: THREE.MeshStandardMaterial[],
  windowRegistry?: THREE.MeshStandardMaterial[],
): THREE.Group {
  const g = new THREE.Group();
  const stuccoMat = new THREE.MeshStandardMaterial({
    color: baseHex,
    bumpMap: textures.terrainDetail,
    bumpScale: 0.03,
    roughness: 0.86,
    metalness: 0.02,
  });
  const stonePlinthMat = new THREE.MeshStandardMaterial({
    color: 0xc2b8a8,
    bumpMap: textures.terrainDetail,
    bumpScale: 0.04,
    roughness: 0.88,
    metalness: 0.03,
  });
  const facadeMat = new THREE.MeshStandardMaterial({
    map: textures.viceArtDecoFacade,
    color: baseHex,
    emissive: 0xffe4b5,
    emissiveMap: textures.viceArtDecoEmissive,
    emissiveIntensity: 0.22,
    roughness: 0.68,
    metalness: 0.1,
  });
  windowRegistry?.push(facadeMat);
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimHex,
    roughness: 0.56,
    metalness: 0.14,
  });
  const mullionMat = new THREE.MeshStandardMaterial({
    color: 0x263140,
    roughness: 0.34,
    metalness: 0.78,
  });
  const darkVentMat = new THREE.MeshStandardMaterial({
    color: 0x161c26,
    roughness: 0.72,
    metalness: 0.35,
  });
  const balconyGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1b4254,
    roughness: 0.1,
    metalness: 0.45,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.58,
  });
  const neonMat = makeNeonMat(neonHex, 0.52);
  neonRegistry.push(neonMat);

  // 1. Stone Ground-Floor Lobby Podium + Colonnade Pillars + Glass Storefront
  const podiumH = 4.6;
  const podium = new THREE.Mesh(createBeveledTowerGeo(w + 1.8, podiumH, d + 1.8, 0.24), stonePlinthMat);
  podium.castShadow = true;
  podium.receiveShadow = true;
  g.add(podium);

  const lobbyGlass = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.72, 3.3, d + 2.02),
    new THREE.MeshPhysicalMaterial({
      color: 0x173445,
      roughness: 0.08,
      metalness: 0.65,
      clearcoat: 1.0,
    }),
  );
  lobbyGlass.position.y = 1.9;
  g.add(lobbyGlass);

  // Fluted Architectural Colonnade Pillars along front & rear street frontage
  for (let i = -2; i <= 2; i++) {
    const px = i * (w * 0.22);
    [-1, 1].forEach((side) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, podiumH, 14), stuccoMat);
      pillar.position.set(px, podiumH / 2, side * (d / 2 + 1.25));
      pillar.castShadow = true;
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.55, 1.05), stonePlinthMat);
      plinth.position.set(px, 0.28, side * (d / 2 + 1.25));
      const capital = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.4, 0.42, 14), trimMat);
      capital.position.set(px, podiumH - 0.2, side * (d / 2 + 1.25));
      g.add(pillar, plinth, capital);
    });
  }

  // 2. Main Sculpted Hotel Tower Shaft (with textured recessed facade)
  const shaftH = h - podiumH;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w - 0.4, shaftH, d - 0.4), facadeMat);
  body.position.y = podiumH + shaftH / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Sculpted Rounded Art Deco Corner Pilaster Towers (16-segment smooth cylinders)
  [-1, 1].forEach((sx) => {
    [-1, 1].forEach((sz) => {
      const cornerCol = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.2, h + 1.2, 16), stuccoMat);
      cornerCol.position.set(sx * (w / 2 - 0.25), (h + 1.2) / 2, sz * (d / 2 - 0.25));
      cornerCol.castShadow = true;
      const capRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.16, 10, 18), trimMat);
      capRing.rotation.x = Math.PI / 2;
      capRing.position.set(sx * (w / 2 - 0.25), h + 0.9, sz * (d / 2 - 0.25));
      g.add(cornerCol, capRing);
    });
  });

  // 3. Real 3D Wrap-Around Floor Balconies, Glass Balustrades & Chrome Handrails
  const floorCount = Math.max(4, Math.floor(shaftH / 4.4));
  const floorStep = shaftH / floorCount;
  for (let i = 1; i <= floorCount; i++) {
    const by = podiumH + i * floorStep;
    const isTop = i === floorCount;
    const overhang = isTop ? 1.8 : 1.35;

    const slab = new THREE.Mesh(
      createBeveledTowerGeo(w + overhang, 0.42, d + overhang, 0.12),
      isTop ? trimMat : stuccoMat,
    );
    slab.position.y = by - 0.2;
    slab.castShadow = true;
    slab.receiveShadow = true;
    g.add(slab);

    // Glass balcony railing + metallic handrail bar
    if (!isTop) {
      const railH = 0.88;
      [-1, 1].forEach((sz) => {
        const glassPanel = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, railH, 0.08), balconyGlassMat);
        glassPanel.position.set(0, by + railH / 2 + 0.18, sz * (d / 2 + overhang / 2 - 0.16));
        const topRail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.8, 0.09, 0.12), mullionMat);
        topRail.position.set(0, by + railH + 0.22, sz * (d / 2 + overhang / 2 - 0.16));
        g.add(glassPanel, topRail);
      });
    }

    if (i === 1 || isTop) {
      const nBand = new THREE.Mesh(new THREE.BoxGeometry(w + overhang + 0.22, 0.16, d + overhang + 0.22), neonMat);
      nBand.position.y = by + 0.26;
      g.add(nBand);
    }
  }

  // 4. Vertical Window Mullions & Central Art Deco Fin Spine
  [-w * 0.3, -w * 0.15, 0, w * 0.15, w * 0.3].forEach((fx) => {
    const isCenter = fx === 0;
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(isCenter ? 0.75 : 0.26, shaftH + (isCenter ? 3.4 : 0.4), d + (isCenter ? 1.2 : 0.24)),
      isCenter ? stuccoMat : mullionMat,
    );
    fin.position.set(fx, podiumH + shaftH / 2 + (isCenter ? 1.4 : 0), 0);
    fin.castShadow = isCenter;
    g.add(fin);
    if (isCenter) {
      const finNeon = new THREE.Mesh(new THREE.BoxGeometry(0.22, shaftH + 3.6, d + 1.44), neonMat);
      finNeon.position.set(0, podiumH + shaftH / 2 + 1.5, 0);
      g.add(finNeon);
    }
  });

  // 5. Stepped Beveled Penthouse Sky-Suite + Rooftop Parapet + HVAC Chillers
  const pentW = w * 0.6;
  const pentD = d * 0.56;
  const step1 = new THREE.Mesh(createBeveledTowerGeo(pentW, 3.8, pentD, 0.22), stuccoMat);
  step1.position.y = h;
  step1.castShadow = true;
  const pentGlass = new THREE.Mesh(new THREE.BoxGeometry(pentW + 0.18, 2.1, pentD * 0.76), balconyGlassMat);
  pentGlass.position.y = h + 1.9;
  const step2 = new THREE.Mesh(createBeveledTowerGeo(w * 0.32, 2.6, d * 0.32, 0.18), trimMat);
  step2.position.y = h + 3.8;
  const spire = new THREE.Mesh(createArtDecoSpireGeo(1.15, 5.2), mullionMat);
  spire.position.y = h + 6.3;
  const neonCrown = new THREE.Mesh(new THREE.BoxGeometry(pentW + 0.3, 0.24, pentD + 0.3), neonMat);
  neonCrown.position.y = h + 3.72;
  g.add(step1, pentGlass, step2, spire, neonCrown);

  addRooftopMachinery(g, h + 0.2, w, d, stonePlinthMat, mullionMat, darkVentMat);

  // 6. Sculpted Entrance Canopy + Striped Beach Cafe Awning + Entry Planters
  const awningMat = new THREE.MeshStandardMaterial({
    map: textures.awningStripeRed,
    roughness: 0.76,
  });
  const awning = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.2, 2.9), awningMat);
  awning.position.set(0, 3.85, d / 2 + 1.8);
  awning.rotation.x = 0.22;
  awning.castShadow = true;
  g.add(awning);

  return g;
}

/**
 * High-Poly Vice City Art Deco Skyscraper & Landmark Tower Builder
 * Features beveled ExtrudeGeometry tiers, recessed 3D mullion grids, wrap-around sky terraces,
 * ground-floor grand colonnade portico, rooftop HVAC chillers, helipads, and LatheGeometry spires!
 */
export function createViceArtDecoSkyscraper(
  w: number,
  d: number,
  h: number,
  theme: 'cream_teal' | 'flamingo_pink' | 'miami_glass',
  neonHex: number,
  neonSecondaryHex: number,
  textures: ProceduralTextureSet,
  neonRegistry: THREE.MeshStandardMaterial[],
  signTex?: THREE.CanvasTexture,
  radarDishes?: THREE.Object3D[],
  windowRegistry?: THREE.MeshStandardMaterial[],
): THREE.Group {
  const g = new THREE.Group();

  const baseHex =
    theme === 'flamingo_pink' ? 0xd9c2c9 : theme === 'miami_glass' ? 0xc2d4df : 0xdcd1c2;
  const trimHex =
    theme === 'flamingo_pink' ? 0xb54b6e : theme === 'miami_glass' ? 0x1d7c8f : 0x227a72;

  const stuccoMat = new THREE.MeshStandardMaterial({
    color: baseHex,
    bumpMap: textures.terrainDetail,
    bumpScale: 0.035,
    roughness: 0.86,
    metalness: 0.03,
  });
  const stoneBaseMat = new THREE.MeshStandardMaterial({
    color: 0xbcb3a5,
    bumpMap: textures.terrainDetail,
    bumpScale: 0.04,
    roughness: 0.88,
    metalness: 0.04,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimHex,
    roughness: 0.54,
    metalness: 0.16,
  });
  const mullionMat = new THREE.MeshStandardMaterial({
    color: theme === 'miami_glass' ? 0x233345 : 0x2c303a,
    roughness: 0.3,
    metalness: 0.82,
  });
  const darkVentMat = new THREE.MeshStandardMaterial({
    color: 0x151b24,
    roughness: 0.72,
    metalness: 0.35,
  });
  const terraceGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x163847,
    roughness: 0.08,
    metalness: 0.5,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.56,
  });

  const facadeTex =
    theme === 'flamingo_pink'
      ? textures.vicePinkDecoFacade
      : theme === 'miami_glass'
        ? textures.viceTealTowerFacade
        : textures.viceArtDecoFacade;
  const facadeEmi =
    theme === 'flamingo_pink'
      ? textures.vicePinkDecoEmissive
      : theme === 'miami_glass'
        ? textures.viceTealTowerEmissive
        : textures.viceArtDecoEmissive;

  const facadeMat = new THREE.MeshStandardMaterial({
    map: facadeTex,
    color: baseHex,
    emissive: 0xffe4b5,
    emissiveMap: facadeEmi,
    emissiveIntensity: 0.24,
    roughness: theme === 'miami_glass' ? 0.2 : 0.7,
    metalness: theme === 'miami_glass' ? 0.66 : 0.1,
  });
  windowRegistry?.push(facadeMat);

  const neonPrimary = makeNeonMat(neonHex, 0.54);
  const neonSecond = makeNeonMat(neonSecondaryHex, 0.48);
  neonRegistry.push(neonPrimary, neonSecond);

  // 1. High-Poly Beveled Ground-Floor Podium + Grand Street Colonnade + Entrance Canopy
  const podiumH = 5.8;
  const podium = new THREE.Mesh(createBeveledTowerGeo(w + 2.4, podiumH, d + 2.4, 0.28), stoneBaseMat);
  podium.castShadow = true;
  podium.receiveShadow = true;
  g.add(podium);

  const podiumCornice = new THREE.Mesh(createBeveledTowerGeo(w + 3.2, 0.65, d + 3.2, 0.16), trimMat);
  podiumCornice.position.y = podiumH - 0.12;
  podiumCornice.castShadow = true;
  const podiumNeon = new THREE.Mesh(new THREE.BoxGeometry(w + 3.35, 0.18, d + 3.35), neonPrimary);
  podiumNeon.position.y = podiumH + 0.58;
  g.add(podiumCornice, podiumNeon);

  // Storefront reflective dark tinted glass + aluminum window frames + awnings
  const shopGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x143342,
    emissive: 0x0a2533,
    emissiveIntensity: 0.08,
    roughness: 0.1,
    metalness: 0.68,
    clearcoat: 1.0,
  });
  const awningMat = new THREE.MeshStandardMaterial({
    map: theme === 'flamingo_pink' ? textures.awningStripeRed : textures.awningStripeBlue,
    roughness: 0.74,
  });

  [-1, 1].forEach((side) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 3.6, 0.28), shopGlassMat);
    win.position.set(0, 2.15, side * (d / 2 + 1.24));
    const canopy = new THREE.Mesh(createBeveledTowerGeo(w * 0.52, 0.36, 2.6, 0.08), mullionMat);
    canopy.position.set(0, 4.1, side * (d / 2 + 2.1));
    const awn = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, 0.18, 2.0), awningMat);
    awn.position.set(0, 4.18, side * (d / 2 + 2.15));
    awn.rotation.x = side * 0.22;
    g.add(win, canopy, awn);

    // Sculpted street-level portico columns
    for (let c = -2; c <= 2; c++) {
      const cx = c * (w * 0.22);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, podiumH, 12), stuccoMat);
      col.position.set(cx, podiumH / 2, side * (d / 2 + 1.55));
      col.castShadow = true;
      g.add(col);
    }
  });

  // 2. Main Lower Skyscraper Shaft + 3D Structural Mullion Fins + Fluted Corner Buttresses
  const lowerH = h * 0.62;
  const shaft1 = new THREE.Mesh(new THREE.BoxGeometry(w, lowerH, d), facadeMat);
  shaft1.position.y = podiumH + lowerH / 2;
  shaft1.castShadow = true;
  shaft1.receiveShadow = true;
  g.add(shaft1);

  // Fluted 16-segment Art Deco corner columns + decorative mid-column bronze collars
  [-1, 1].forEach((sx) => {
    [-1, 1].forEach((sz) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.16, lowerH + 1.8, 16), stuccoMat);
      col.position.set(sx * (w / 2), podiumH + lowerH / 2, sz * (d / 2));
      col.castShadow = true;
      const collar = new THREE.Mesh(new THREE.TorusGeometry(1.14, 0.16, 10, 18), trimMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(sx * (w / 2), podiumH + lowerH + 0.7, sz * (d / 2));
      g.add(col, collar);
    });
    const vNeon = new THREE.Mesh(new THREE.BoxGeometry(0.24, lowerH + 1.8, d + 0.72), neonSecond);
    vNeon.position.set(sx * (w * 0.3), podiumH + lowerH / 2, 0);
    g.add(vNeon);
  });

  // 3D Vertical Window Mullion Ribs along X and Z faces
  const ribStepX = Math.max(3.6, w / 5);
  for (let rx = -w / 2 + ribStepX; rx < w / 2 - 0.5; rx += ribStepX) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.28, lowerH, d + 0.36), mullionMat);
    mullion.position.set(rx, podiumH + lowerH / 2, 0);
    g.add(mullion);
  }
  const ribStepZ = Math.max(3.6, d / 4);
  for (let rz = -d / 2 + ribStepZ; rz < d / 2 - 0.5; rz += ribStepZ) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, lowerH, 0.28), mullionMat);
    mullion.position.set(0, podiumH + lowerH / 2, rz);
    g.add(mullion);
  }

  // Horizontal Spandrel Belt Courses & Recessed Sunshade Louvers on Lower Shaft
  const beltCount = Math.max(2, Math.floor(lowerH / 7.5));
  for (let b = 1; b < beltCount; b++) {
    const by = podiumH + (b / beltCount) * lowerH;
    const belt = new THREE.Mesh(createBeveledTowerGeo(w + 0.9, 0.44, d + 0.9, 0.1), stuccoMat);
    belt.position.y = by;
    g.add(belt);
  }

  // 3. Mid-Tier Sky Terrace Balcony + Glass Parapet Railings
  const midY = podiumH + lowerH;
  const midLedge = new THREE.Mesh(createBeveledTowerGeo(w + 2.0, 0.72, d + 2.0, 0.18), trimMat);
  midLedge.position.y = midY;
  midLedge.castShadow = true;
  const midParapet = new THREE.Mesh(new THREE.BoxGeometry(w + 1.6, 1.05, d + 1.6), terraceGlassMat);
  midParapet.position.y = midY + 1.15;
  const midNeon = new THREE.Mesh(new THREE.BoxGeometry(w + 2.15, 0.22, d + 2.15), neonPrimary);
  midNeon.position.y = midY + 0.52;
  g.add(midLedge, midParapet, midNeon);

  // 4. Upper Setback Art Deco Tier + Corner Fin Buttresses
  const upperH = h * 0.38;
  const upW = w * 0.72;
  const upD = d * 0.72;
  const shaft2 = new THREE.Mesh(new THREE.BoxGeometry(upW, upperH, upD), facadeMat);
  shaft2.position.y = midY + upperH / 2;
  shaft2.castShadow = true;
  shaft2.receiveShadow = true;
  g.add(shaft2);

  [-1, 1].forEach((sx) => {
    [-1, 1].forEach((sz) => {
      const upperCol = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.82, upperH + 1.4, 14), stuccoMat);
      upperCol.position.set(sx * (upW / 2), midY + upperH / 2, sz * (upD / 2));
      upperCol.castShadow = true;
      g.add(upperCol);
    });
  });

  // Upper Crown Cornice & Parapet Wall
  const roofY = podiumH + h;
  const crownBase = new THREE.Mesh(createBeveledTowerGeo(upW + 1.6, 1.25, upD + 1.6, 0.22), trimMat);
  crownBase.position.y = roofY;
  crownBase.castShadow = true;
  const crownNeon = new THREE.Mesh(new THREE.BoxGeometry(upW + 1.85, 0.26, upD + 1.85), neonPrimary);
  crownNeon.position.y = roofY + 1.28;
  g.add(crownBase, crownNeon);

  // 5. Optional Landmark Signboard on Facade
  if (signTex) {
    const signBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(w * 0.92, 16.5), 4.6),
      new THREE.MeshStandardMaterial({
        map: signTex,
        emissive: 0xffffff,
        emissiveMap: signTex,
        emissiveIntensity: 0.34,
        roughness: 0.45,
      }),
    );
    signBoard.position.set(0, podiumH + 3.6, d / 2 + 0.55);
    const signBack = signBoard.clone();
    signBack.rotation.y = Math.PI;
    signBack.position.z = -d / 2 - 0.55;
    g.add(signBoard, signBack);
  }

  // 6. High-Poly Rooftop Architecture: Helipad Deck + Safety Ring OR Stepped Ziggurat + LatheGeometry Spire + HVAC
  if (h >= 38 && !radarDishes) {
    const padBase = new THREE.Mesh(
      new THREE.CylinderGeometry(5.6, 6.2, 0.65, 24),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.52, metalness: 0.5 }),
    );
    padBase.position.set(0, roofY + 1.45, 0);
    const padSurface = new THREE.Mesh(
      new THREE.CircleGeometry(5.3, 24),
      new THREE.MeshStandardMaterial({
        map: textures.helipad,
        roughness: 0.55,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    padSurface.rotation.x = -Math.PI / 2;
    padSurface.position.set(0, roofY + 1.8, 0);
    const safetyRing = new THREE.Mesh(new THREE.TorusGeometry(5.75, 0.14, 10, 28), mullionMat);
    safetyRing.rotation.x = Math.PI / 2;
    safetyRing.position.set(0, roofY + 1.78, 0);
    g.add(padBase, padSurface, safetyRing);
  } else {
    const ziggurat = new THREE.Mesh(createBeveledTowerGeo(upW * 0.58, 3.6, upD * 0.58, 0.24), stuccoMat);
    ziggurat.position.y = roofY + 1.25;
    ziggurat.castShadow = true;
    const ziggGlass = new THREE.Mesh(new THREE.BoxGeometry(upW * 0.6, 1.8, upD * 0.44), terraceGlassMat);
    ziggGlass.position.y = roofY + 3.0;
    const ziggNeon = new THREE.Mesh(new THREE.BoxGeometry(upW * 0.62, 0.22, upD * 0.62), neonSecond);
    ziggNeon.position.y = roofY + 4.9;
    const latheSpire = new THREE.Mesh(createArtDecoSpireGeo(Math.min(2.4, upW * 0.18), 11.5), mullionMat);
    latheSpire.position.y = roofY + 4.85;
    latheSpire.castShadow = true;
    const beaconTip = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.4 }),
    );
    beaconTip.position.y = roofY + 16.4;
    g.add(ziggurat, ziggGlass, ziggNeon, latheSpire, beaconTip);

    if (radarDishes) {
      const dishPivot = new THREE.Group();
      dishPivot.position.set(0, roofY + 6.4, 0);
      const dish = new THREE.Mesh(
        new THREE.ConeGeometry(3.2, 1.5, 22, 1, true),
        new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          metalness: 0.72,
          roughness: 0.25,
          side: THREE.DoubleSide,
        }),
      );
      dish.rotation.x = Math.PI * 0.35;
      const dishRim = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.14, 10, 24), neonSecond);
      dishRim.rotation.x = Math.PI * 0.85;
      dishRim.position.y = 0.5;
      dishPivot.add(dish, dishRim);
      g.add(dishPivot);
      radarDishes.push(dishPivot);
    }
  }

  addRooftopMachinery(g, roofY + 1.25, upW, upD, stoneBaseMat, mullionMat, darkVentMat);

  return g;
}

/**
 * Iconic Vice Beach Animated Neon Ferris Wheel overlooking Ocean Beach!
 */
function createViceFerrisWheel(
  neonPink: THREE.MeshStandardMaterial,
  neonCyan: THREE.MeshStandardMaterial,
  neonGold: THREE.MeshStandardMaterial,
): { group: THREE.Group; rotor: THREE.Group } {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.72, roughness: 0.28 });
  const tealBaseMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.38, metalness: 0.22 });

  // Pier Deck Platform
  const deck = new THREE.Mesh(new THREE.BoxGeometry(16, 1.2, 14), tealBaseMat);
  deck.position.y = 0.6;
  deck.receiveShadow = true;
  group.add(deck);

  // Twin A-Frame Support Legs
  [-3.2, 3.2].forEach((lz) => {
    [-1, 1].forEach((sx) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 18.2, 8), steelMat);
      leg.position.set(sx * 3.8, 9.2, lz);
      leg.rotation.z = sx * 0.38;
      leg.castShadow = true;
      group.add(leg);
    });
  });

  // Central Rotating Wheel Assembly
  const rotor = new THREE.Group();
  rotor.position.set(0, 17.5, 0);

  const rimRadius = 12.6;
  [-1.6, 1.6].forEach((rz, idx) => {
    const outerRim = new THREE.Mesh(
      new THREE.TorusGeometry(rimRadius, 0.26, 10, 32),
      idx === 0 ? neonPink : neonCyan,
    );
    outerRim.position.z = rz;
    const innerRim = new THREE.Mesh(
      new THREE.TorusGeometry(rimRadius * 0.58, 0.16, 8, 24),
      neonGold,
    );
    innerRim.position.z = rz;
    rotor.add(outerRim, innerRim);
  });

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 4.6, 14), neonPink);
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);

  const cabinColors = [0xf43f8e, 0x06b6d4, 0xfbbf24, 0xa855f7];
  const spokeCount = 12;
  for (let i = 0; i < spokeCount; i++) {
    const a = (i / spokeCount) * Math.PI * 2;
    [-1.55, 1.55].forEach((sz) => {
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, rimRadius * 2, 6), steelMat);
      spoke.position.z = sz;
      spoke.rotation.z = a;
      rotor.add(spoke);
    });
    const gx = Math.cos(a) * rimRadius;
    const gy = Math.sin(a) * rimRadius;
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 1.6, 2.4),
      new THREE.MeshStandardMaterial({
        color: cabinColors[i % cabinColors.length],
        emissive: cabinColors[i % cabinColors.length],
        emissiveIntensity: 0.45,
        roughness: 0.3,
      }),
    );
    cabin.position.set(gx, gy, 0);
    rotor.add(cabin);
  }

  group.add(rotor);
  return { group, rotor };
}

/**
 * Builds the Complete Vice City District:
 * 1) Walk-In Ocean View Art Deco Hotel
 * 2) Walk-In Malibu Neon Nightclub (with animated disco dance floor & DJ turntables)
 * 3) Vice Beach Neon Arch, Lifeguard Towers, Beach Cabanas & Squalo Speedboat
 */
export function buildViceCityDistrict(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): ViceCityBundle {
  const walls: WallCollider3D[] = [];
  const doors: AnimatedDoor[] = [];
  const interiors: InteriorZone[] = [];
  const interactables: InteractableSpot[] = [];
  const neonTrimMats: THREE.MeshStandardMaterial[] = [];
  const windowEmissiveMats: THREE.MeshStandardMaterial[] = [];
  const turntables: THREE.Object3D[] = [];
  const radarDishes: THREE.Object3D[] = [];

  const neonPink = makeNeonMat(0xe11d74, 0.58);
  const neonCyan = makeNeonMat(0x06b6d4, 0.58);
  const neonGold = makeNeonMat(0xd97706, 0.52);
  const neonViolet = makeNeonMat(0x9333ea, 0.55);
  neonTrimMats.push(neonPink, neonCyan, neonGold, neonViolet);

  const creamArtDeco = new THREE.MeshStandardMaterial({ color: 0xdfd4c6, roughness: 0.84, metalness: 0.03 });
  const coralArtDeco = new THREE.MeshStandardMaterial({ color: 0xfda4af, roughness: 0.46, metalness: 0.06 });
  const tealArtDeco = new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.36, metalness: 0.14 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.94, roughness: 0.14 });
  const darkClubMat = new THREE.MeshStandardMaterial({ color: 0x131124, roughness: 0.48, metalness: 0.25 });
  const velvetMat = new THREE.MeshStandardMaterial({ color: 0x9d174d, roughness: 0.78 });
  const tealSofaMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.62 });
  const glassDoorMat = new THREE.MeshPhysicalMaterial({
    color: 0x99f6e4,
    roughness: 0.08,
    metalness: 0.15,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });

  // =========================================================================
  // 1. WALK-IN OCEAN VIEW HOTEL (Iconic Vice City Art Deco Landmark!)
  // =========================================================================
  {
    const ox = OCEAN_VIEW_POS.x;
    const oz = OCEAN_VIEW_POS.z;
    const hotel = new THREE.Group();
    hotel.position.set(ox, 0, oz);

    const w = 22;
    const d = 16;
    const lobbyH = 6.2;

    // Retro Art Deco Checkered Lobby Floor
    const lobbyFloor = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.24, d),
      new THREE.MeshPhysicalMaterial({
        map: textures.viceCheckerFloor,
        roughness: 0.16,
        metalness: 0.08,
        clearcoat: 0.85,
      }),
    );
    lobbyFloor.position.y = 0.12;
    lobbyFloor.receiveShadow = true;
    hotel.add(lobbyFloor);

    // Outer Ground-Floor Walls with Wide Front Opening (facing South +Z toward Ocean Drive)
    addWall(hotel, ox, 0, oz, 0, lobbyH / 2, -d / 2, w, lobbyH, 0.65, creamArtDeco, walls);
    addWall(hotel, ox, 0, oz, -w / 2, lobbyH / 2, 0, 0.65, lobbyH, d, creamArtDeco, walls);
    addWall(hotel, ox, 0, oz, w / 2, lobbyH / 2, 0, 0.65, lobbyH, d, creamArtDeco, walls);
    addWall(hotel, ox, 0, oz, -w / 2 + 4.0, lobbyH / 2, d / 2, 8.0, lobbyH, 0.65, creamArtDeco, walls);
    addWall(hotel, ox, 0, oz, w / 2 - 4.0, lobbyH / 2, d / 2, 8.0, lobbyH, 0.65, creamArtDeco, walls);
    // Transom lintel above wide automatic entrance doors
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.0, 0.7), tealArtDeco);
    lintel.position.set(0, lobbyH - 1.0, d / 2);
    hotel.add(lintel);

    // Automatic Sliding Art Deco Glass Doors
    const doorL = new THREE.Mesh(new THREE.BoxGeometry(3.0, 4.1, 0.14), glassDoorMat);
    doorL.position.set(-1.5, 2.15, d / 2);
    const doorR = new THREE.Mesh(new THREE.BoxGeometry(3.0, 4.1, 0.14), glassDoorMat);
    doorR.position.set(1.5, 2.15, d / 2);
    hotel.add(doorL, doorR);
    doors.push({
      leftLeaf: doorL,
      rightLeaf: doorR,
      kind: 'slide_x',
      closedLeftPos: -1.5,
      closedRightPos: 1.5,
      openDist: 2.5,
      openAmount: 0,
      triggerX: ox,
      triggerY: 1.5,
      triggerZ: oz + d / 2,
      triggerRadius: 6.5,
    });

    // Upper Art Deco Hotel Stories (Floors 2-4) + Rounded Corner Turrets + Stepped Penthouse Crown
    const upperFacadeMat = new THREE.MeshStandardMaterial({
      map: textures.viceArtDecoFacade,
      emissive: 0xffffff,
      emissiveMap: textures.viceArtDecoEmissive,
      emissiveIntensity: 0.85,
      roughness: 0.34,
    });
    const upperBlock = new THREE.Mesh(new THREE.BoxGeometry(w - 0.4, 12.6, d - 0.4), upperFacadeMat);
    upperBlock.position.y = lobbyH + 6.3;
    upperBlock.castShadow = true;
    upperBlock.receiveShadow = true;
    hotel.add(upperBlock);

    // Stepped Art Deco Center Crown & Spire
    const crown1 = new THREE.Mesh(new THREE.BoxGeometry(11.5, 3.4, 10.0), coralArtDeco);
    crown1.position.y = lobbyH + 12.6 + 1.7;
    const crown2 = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.8, 6.2), creamArtDeco);
    crown2.position.y = lobbyH + 12.6 + 4.4;
    const spireNeon = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 4.2, 8), neonPink);
    spireNeon.position.y = lobbyH + 12.6 + 7.2;
    hotel.add(crown1, crown2, spireNeon);

    // Rounded Corner Art Deco Streamline Turrets + Glowing Cyan/Pink Neon Rings
    [-w / 2, w / 2].forEach((tx) => {
      const turret = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.65, 18.8, 16), creamArtDeco);
      turret.position.set(tx, 9.4, d / 2);
      hotel.add(turret);
      [6.3, 10.6, 14.8, 18.6].forEach((ny, idx) => {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(1.75, 0.12, 8, 20),
          idx % 2 === 0 ? neonPink : neonCyan,
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.set(tx, ny, d / 2);
        hotel.add(ring);
      });
    });

    // Horizontal Pastel Eyebrow Balconies & Glowing Neon Trim Lines
    [6.3, 10.6, 14.8, 18.7].forEach((ly, idx) => {
      const eyebrow = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, 0.44, d + 1.4), tealArtDeco);
      eyebrow.position.y = ly;
      const neonStrip = new THREE.Mesh(
        new THREE.BoxGeometry(w + 1.56, 0.22, d + 1.56),
        idx % 2 === 0 ? neonCyan : neonPink,
      );
      neonStrip.position.y = ly + 0.28;
      hotel.add(eyebrow, neonStrip);
    });

    // Grand Front Valet Canopy + Glowing "OCEAN VIEW" Marquee Billboard
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.45, 4.6), creamArtDeco);
    canopy.position.set(0, 4.6, d / 2 + 2.3);
    canopy.castShadow = true;
    const canopyNeon = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.2, 4.8), neonPink);
    canopyNeon.position.set(0, 4.86, d / 2 + 2.3);
    [-4.8, 4.8].forEach((px) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.5, 12), chromeMat);
      pillar.position.set(px, 2.25, d / 2 + 4.1);
      hotel.add(pillar);
    });
    const marquee = new THREE.Mesh(
      new THREE.PlaneGeometry(10.6, 3.6),
      new THREE.MeshStandardMaterial({
        map: textures.viceOceanViewSign,
        emissive: 0xffffff,
        emissiveMap: textures.viceOceanViewSign,
        emissiveIntensity: 1.15,
        roughness: 0.2,
      }),
    );
    marquee.position.set(0, 7.6, d / 2 + 0.9);
    hotel.add(canopy, canopyNeon, marquee);

    // ---- WALK-IN OCEAN VIEW LOBBY INTERIOR FURNISHINGS ----
    // Ceiling & Art Deco Globe Chandelier
    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(w - 0.4, 0.28, d - 0.4), creamArtDeco);
    ceiling.position.y = lobbyH - 0.14;
    hotel.add(ceiling);

    const chandStem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.3, 8), chromeMat);
    chandStem.position.set(0, lobbyH - 0.8, 0);
    const chandRing = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.08, 8, 24), neonGold);
    chandRing.rotation.x = Math.PI / 2;
    chandRing.position.set(0, lobbyH - 1.4, 0);
    const chandBulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 12), neonPink);
    chandBulb.position.set(0, lobbyH - 1.4, 0);
    hotel.add(chandStem, chandRing, chandBulb);

    // Curved Retro Reception Desk + Glowing Back Sign
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 1.18, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.35 }),
    );
    desk.position.set(0, 0.7, -4.4);
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.14, 1.65), tealArtDeco);
    deskTop.position.set(0, 1.34, -4.4);
    const deskNeon = new THREE.Mesh(new THREE.BoxGeometry(7.3, 0.12, 0.12), neonCyan);
    deskNeon.position.set(0, 0.22, -3.68);
    const lobbyWallArt = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 2.3),
      new THREE.MeshStandardMaterial({
        map: textures.viceOceanViewSign,
        emissive: 0xffffff,
        emissiveMap: textures.viceOceanViewSign,
        emissiveIntensity: 0.9,
      }),
    );
    lobbyWallArt.position.set(0, 3.6, -d / 2 + 0.42);
    hotel.add(desk, deskTop, deskNeon, lobbyWallArt);

    // Plush Teal Velvet Lobby Sofas & Neon-Trimmed Coffee Tables
    [-6.6, 6.6].forEach((sx) => {
      const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.65, 4.6), tealSofaMat);
      sofaBase.position.set(sx, 0.48, 0.5);
      const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.95, 4.6), coralArtDeco);
      sofaBack.position.set(sx + (sx < 0 ? -0.65 : 0.65), 0.9, 0.5);
      const table = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 2.4), chromeMat);
      table.position.set(sx + (sx < 0 ? 1.8 : -1.8), 0.35, 0.5);
      hotel.add(sofaBase, sofaBack, table);
    });

    if (!isSoftwareGl) {
      const lobbyLight = new THREE.PointLight(0xffb4d9, 2.6, 20, 1.5);
      lobbyLight.position.set(0, lobbyH - 1.2, 0);
      hotel.add(lobbyLight);
    }

    scene.add(hotel);

    interiors.push({
      id: 'ocean_view_hotel',
      name: 'Ocean View Hotel Lobby',
      minX: ox - w / 2 + 0.5,
      maxX: ox + w / 2 - 0.5,
      minZ: oz - d / 2 + 0.5,
      maxZ: oz + d / 2 - 0.5,
      minY: -0.5,
      maxY: lobbyH,
      ceilingY: lobbyH - 0.6,
    });

    interactables.push({
      id: 'hotel_desk',
      label: 'Ocean View Check-In (Equip Vice Outfit + ₹20,000)',
      x: ox,
      y: 0.25,
      z: oz - 2.6,
      radius: 3.4,
    });
  }

  // =========================================================================
  // 2. WALK-IN MALIBU NIGHTCLUB (Iconic Vice City Neon Disco Club!)
  // =========================================================================
  const danceFloorMat = new THREE.MeshStandardMaterial({
    map: textures.viceClubFloor,
    emissive: 0xffffff,
    emissiveMap: textures.viceClubFloor,
    emissiveIntensity: 1.35,
    roughness: 0.14,
    metalness: 0.22,
  });
  const discoRig = new THREE.Group();

  {
    const mx = MALIBU_CLUB_POS.x;
    const mz = MALIBU_CLUB_POS.z;
    const club = new THREE.Group();
    club.position.set(mx, 0, mz);

    const w = 22;
    const d = 16;
    const h = 8.4;

    // Dark Polished Club Floor + Central Glowing Rainbow Dance Floor
    const baseFloor = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.24, d),
      new THREE.MeshStandardMaterial({ color: 0x0b0a16, roughness: 0.25, metalness: 0.35 }),
    );
    baseFloor.position.y = 0.12;
    baseFloor.receiveShadow = true;
    const danceFloor = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 7.6), danceFloorMat);
    danceFloor.rotation.x = -Math.PI / 2;
    danceFloor.position.set(0, 0.27, 0.6);
    club.add(baseFloor, danceFloor);

    // Sleek White & Neon Art Deco Exterior Walls with Wide Front Club Doors
    addWall(club, mx, 0, mz, 0, h / 2, -d / 2, w, h, 0.65, darkClubMat, walls);
    addWall(club, mx, 0, mz, -w / 2, h / 2, 0, 0.65, h, d, creamArtDeco, walls);
    addWall(club, mx, 0, mz, w / 2, h / 2, 0, 0.65, h, d, creamArtDeco, walls);
    addWall(club, mx, 0, mz, -w / 2 + 4.0, h / 2, d / 2, 8.0, h, 0.65, creamArtDeco, walls);
    addWall(club, mx, 0, mz, w / 2 - 4.0, h / 2, d / 2, 8.0, h, 0.65, creamArtDeco, walls);
    const clubLintel = new THREE.Mesh(new THREE.BoxGeometry(6.4, 4.2, 0.72), darkClubMat);
    clubLintel.position.set(0, h - 2.1, d / 2);
    const clubRoof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.55, d + 0.8), darkClubMat);
    clubRoof.position.y = h + 0.25;
    clubRoof.castShadow = true;
    club.add(clubLintel, clubRoof);

    // Double Neon Trim Perimeter around Malibu Rooftop
    const roofNeon1 = new THREE.Mesh(new THREE.BoxGeometry(w + 1.1, 0.24, d + 1.1), neonCyan);
    roofNeon1.position.y = h + 0.55;
    const roofNeon2 = new THREE.Mesh(new THREE.BoxGeometry(w + 1.1, 0.2, d + 1.1), neonPink);
    roofNeon2.position.y = h - 0.1;
    club.add(roofNeon1, roofNeon2);

    // Giant Glowing "MALIBU CLUB" Rooftop Marquee Sign + Twin Sculpted Neon Palm Trees!
    const clubSign = new THREE.Mesh(
      new THREE.PlaneGeometry(13.2, 4.4),
      new THREE.MeshStandardMaterial({
        map: textures.viceMalibuSign,
        emissive: 0xffffff,
        emissiveMap: textures.viceMalibuSign,
        emissiveIntensity: 0.45,
        roughness: 0.35,
      }),
    );
    clubSign.position.set(0, h + 3.0, d / 2 + 0.15);
    const signBack = new THREE.Mesh(new THREE.BoxGeometry(13.6, 4.7, 0.45), darkClubMat);
    signBack.position.set(0, h + 3.0, d / 2 - 0.1);
    club.add(signBack, clubSign);

    [-7.8, 7.8].forEach((px) => {
      const neonPalm = createNeonPalmSculpture(neonPink, neonCyan);
      neonPalm.position.set(px, 2.2, d / 2 + 0.52);
      if (px > 0) neonPalm.scale.x = -1;
      club.add(neonPalm);
    });

    // Red Velvet VIP Entry Carpet & Chrome Stanchions
    const carpet = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.06, 5.2), velvetMat);
    carpet.position.set(0, 0.05, d / 2 + 2.6);
    club.add(carpet);
    [-2.4, 2.4].forEach((sx) => {
      [d / 2 + 1.4, d / 2 + 4.4].forEach((sz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.05, 8), neonGold);
        post.position.set(sx, 0.52, sz);
        club.add(post);
      });
    });

    // Automatic Sliding Club Glass Doors
    const cDoorL = new THREE.Mesh(new THREE.BoxGeometry(3.0, 4.1, 0.14), glassDoorMat);
    cDoorL.position.set(-1.5, 2.15, d / 2);
    const cDoorR = new THREE.Mesh(new THREE.BoxGeometry(3.0, 4.1, 0.14), glassDoorMat);
    cDoorR.position.set(1.5, 2.15, d / 2);
    club.add(cDoorL, cDoorR);
    doors.push({
      leftLeaf: cDoorL,
      rightLeaf: cDoorR,
      kind: 'slide_x',
      closedLeftPos: -1.5,
      closedRightPos: 1.5,
      openDist: 2.5,
      openAmount: 0,
      triggerX: mx,
      triggerY: 1.5,
      triggerZ: mz + d / 2,
      triggerRadius: 6.5,
    });

    // ---- WALK-IN MALIBU CLUB INTERIOR (DJ Stage, Turntables, Neon Bar, Disco Rig) ----
    // Raised DJ Stage at Back Wall
    const djStage = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.75, 3.2), darkClubMat);
    djStage.position.set(0, 0.45, -5.6);
    const stageRim = new THREE.Mesh(new THREE.BoxGeometry(9.7, 0.12, 3.3), neonPink);
    stageRim.position.set(0, 0.84, -5.6);
    const djDesk = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.15, 1.15), darkClubMat);
    djDesk.position.set(0, 1.4, -4.8);
    const djDeskNeon = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.16, 0.14), neonCyan);
    djDeskNeon.position.set(0, 1.98, -4.2);
    club.add(djStage, stageRim, djDesk, djDeskNeon);

    // Spinning Twin Vinyl Turntables
    [-1.1, 1.1].forEach((tx) => {
      const platter = new THREE.Group();
      platter.position.set(tx, 2.02, -4.8);
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 0.06, 18),
        new THREE.MeshStandardMaterial({ color: 0x090b10, roughness: 0.2, metalness: 0.7 }),
      );
      const label = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 12), neonPink);
      const mark = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.04), neonCyan);
      mark.position.x = 0.2;
      platter.add(disc, label, mark);
      club.add(platter);
      turntables.push(platter);
    });

    // Twin Giant Subwoofer Speaker Towers flanking DJ Stage
    [-6.2, 6.2].forEach((sx) => {
      const stack = new THREE.Mesh(new THREE.BoxGeometry(2.0, 4.4, 1.6), darkClubMat);
      stack.position.set(sx, 2.4, -5.8);
      [1.3, 3.2].forEach((cy) => {
        const cone = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.08, 8, 18), neonViolet);
        cone.position.set(sx, cy, -4.96);
        club.add(cone);
      });
      club.add(stack);
    });

    // Glowing Malibu Equalizer Wall Backdrop behind DJ
    const eqWall = new THREE.Mesh(
      new THREE.PlaneGeometry(8.6, 3.4),
      new THREE.MeshStandardMaterial({
        map: textures.viceMalibuSign,
        emissive: 0xffffff,
        emissiveMap: textures.viceMalibuSign,
        emissiveIntensity: 1.15,
      }),
    );
    eqWall.position.set(0, 4.1, -d / 2 + 0.42);
    club.add(eqWall);

    // Neon Cocktail Bar along West Wall + Chrome Bar Stools
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.15, 8.2), darkClubMat);
    bar.position.set(-8.2, 0.7, 0.2);
    const barTop = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.12, 8.4), neonCyan);
    barTop.position.set(-8.2, 1.32, 0.2);
    club.add(bar, barTop);
    for (let bz = -2.8; bz <= 3.2; bz += 1.5) {
      const stoolLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.18, 0.72, 10), chromeMat);
      stoolLeg.position.set(-6.75, 0.45, bz);
      const stoolPad = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 12), velvetMat);
      stoolPad.position.set(-6.75, 0.85, bz);
      club.add(stoolLeg, stoolPad);
    }

    // VIP Velvet Lounge Booth along East Wall
    const vipBooth = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.8, 7.6), velvetMat);
    vipBooth.position.set(8.6, 0.52, 0.2);
    const vipTable = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.48, 5.4), darkClubMat);
    vipTable.position.set(6.8, 0.36, 0.2);
    club.add(vipBooth, vipTable);

    // Overhead Rotating Disco Mirror Ball & Laser Beams
    discoRig.position.set(0, h - 1.5, 0.6);
    const mirrorBall = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.72, 1),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.98, roughness: 0.08 }),
    );
    discoRig.add(mirrorBall);
    const beamMatPink = new THREE.MeshBasicMaterial({
      color: 0xf43f8e,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beamMatCyan = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(1.35, 6.2, 10, 1, true),
        i % 2 === 0 ? beamMatPink : beamMatCyan,
      );
      beam.position.set(Math.cos(a) * 1.4, -2.8, Math.sin(a) * 1.4);
      beam.rotation.z = Math.cos(a) * 0.45;
      beam.rotation.x = -Math.sin(a) * 0.45;
      discoRig.add(beam);
    }
    club.add(discoRig);

    if (!isSoftwareGl) {
      const clubLight = new THREE.PointLight(0x22d3ee, 2.8, 22, 1.5);
      clubLight.position.set(0, h - 1.4, 0.6);
      const clubLight2 = new THREE.PointLight(0xf43f8e, 2.2, 16, 1.6);
      clubLight2.position.set(0, 4.2, -4.5);
      club.add(clubLight, clubLight2);
    }

    scene.add(club);

    interiors.push({
      id: 'malibu_club',
      name: 'Malibu Nightclub',
      minX: mx - w / 2 + 0.5,
      maxX: mx + w / 2 - 0.5,
      minZ: mz - d / 2 + 0.5,
      maxZ: mz + d / 2 - 0.5,
      minY: -0.5,
      maxY: h,
      ceilingY: h - 0.8,
    });

    interactables.push({
      id: 'club_dj',
      label: 'Malibu DJ Booth (Vice 80s FM + ₹25,000 Club Cut)',
      x: mx,
      y: 0.25,
      z: mz - 3.0,
      radius: 3.6,
    });
  }

  // =========================================================================
  // 3. VICE BEACH NEON WELCOME ARCH, LIFEGUARD TOWERS, CABANAS & SPEEDBOAT
  // =========================================================================
  {
    const arch = new THREE.Group();
    arch.position.set(0, 0, 150);

    [-6.6, 6.6].forEach((px) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.82, 8.6, 14), creamArtDeco);
      col.position.set(px, 4.3, 0);
      col.castShadow = true;
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.1, 8, 18), neonPink);
      ring1.rotation.x = Math.PI / 2;
      ring1.position.set(px, 2.6, 0);
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.1, 8, 18), neonCyan);
      ring2.rotation.x = Math.PI / 2;
      ring2.position.set(px, 6.2, 0);
      arch.add(col, ring1, ring2);
    });

    const span = new THREE.Mesh(new THREE.BoxGeometry(15.2, 3.8, 0.72), darkClubMat);
    span.position.set(0, 8.9, 0);
    const topNeon = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.24, 0.9), neonCyan);
    topNeon.position.set(0, 10.9, 0);
    const botNeon = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.24, 0.9), neonPink);
    botNeon.position.set(0, 6.9, 0);

    const bannerMat = new THREE.MeshStandardMaterial({
      map: textures.viceBeachBanner,
      emissive: 0xffffff,
      emissiveMap: textures.viceBeachBanner,
      emissiveIntensity: 1.1,
      roughness: 0.22,
    });
    const frontBanner = new THREE.Mesh(new THREE.PlaneGeometry(14.4, 3.4), bannerMat);
    frontBanner.position.set(0, 8.9, 0.4);
    const backBanner = frontBanner.clone();
    backBanner.rotation.y = Math.PI;
    backBanner.position.z = -0.4;

    arch.add(span, topNeon, botNeon, frontBanner, backBanner);
    scene.add(arch);
  }

  // Two Vice Beach Lifeguard Watchtowers
  [
    { x: -24, z: 156, rot: 0.18 },
    { x: 24, z: 156, rot: -0.18 },
  ].forEach((t) => {
    const tower = createLifeguardTower(textures);
    tower.position.set(t.x, -0.18, t.z);
    tower.rotation.y = t.rot;
    scene.add(tower);
  });

  // Colorful Miami Beach Cabana Umbrellas & Lounge Chairs
  [
    [-46, 157, 0xf43f8e],
    [-34, 158, 0x06b6d4],
    [-13, 157, 0xfbbf24],
    [13, 157, 0xf43f8e],
    [34, 158, 0x14b8a6],
    [46, 157, 0xa855f7],
  ].forEach(([cx, cz, col]) => {
    const cabana = createBeachCabana(col);
    cabana.position.set(cx, -0.25, cz);
    scene.add(cabana);
  });

  // =========================================================================
  // 4. STARFISH CAUSEWAY "WELCOME TO VICE CITY" GATEWAY ARCH (z = -18)
  // =========================================================================
  {
    const gate = new THREE.Group();
    gate.position.set(0, 0, -18);
    [-8.4, 8.4].forEach((gx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.88, 9.2, 14), creamArtDeco);
      col.position.set(gx, 4.6, 0);
      col.castShadow = true;
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.12, 8, 18), neonCyan);
      r1.rotation.x = Math.PI / 2;
      r1.position.set(gx, 3.2, 0);
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.12, 8, 18), neonPink);
      r2.rotation.x = Math.PI / 2;
      r2.position.set(gx, 6.8, 0);
      gate.add(col, r1, r2);
    });
    const span = new THREE.Mesh(new THREE.BoxGeometry(18.6, 4.0, 0.78), darkClubMat);
    span.position.set(0, 9.6, 0);
    const nTop = new THREE.Mesh(new THREE.BoxGeometry(19.0, 0.26, 0.96), neonPink);
    nTop.position.set(0, 11.75, 0);
    const nBot = new THREE.Mesh(new THREE.BoxGeometry(19.0, 0.26, 0.96), neonCyan);
    nBot.position.set(0, 7.45, 0);

    const welcomeMat = new THREE.MeshStandardMaterial({
      map: textures.viceWelcomeSign,
      emissive: 0xffffff,
      emissiveMap: textures.viceWelcomeSign,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });
    const wf = new THREE.Mesh(new THREE.PlaneGeometry(17.4, 3.6), welcomeMat);
    wf.position.set(0, 9.6, 0.44);
    const wb = wf.clone();
    wb.rotation.y = Math.PI;
    wb.position.z = -0.44;
    gate.add(span, nTop, nBot, wf, wb);
    scene.add(gate);
  }

  // =========================================================================
  // 5. OCEAN DRIVE PASTEL PROMENADE & ANIMATED VICE BEACH NEON FERRIS WHEEL
  // =========================================================================
  {
    const prom = new THREE.Mesh(
      new THREE.BoxGeometry(220, 0.24, 5.2),
      new THREE.MeshStandardMaterial({
        map: textures.viceCheckerFloor,
        color: 0xfce7f3,
        roughness: 0.45,
      }),
    );
    prom.position.set(0, 0.12, 141.5);
    prom.receiveShadow = true;
    scene.add(prom);

    // Art Deco Neon Promenade Bollards along Ocean Beach
    for (let bx = -96; bx <= 96; bx += 16) {
      if (Math.abs(bx) < 9) continue;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.3, 8), creamArtDeco);
      post.position.set(bx, 0.8, 143.8);
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 8, 8),
        Math.abs(bx) % 32 === 0 ? neonPink : neonCyan,
      );
      cap.position.set(bx, 1.52, 143.8);
      scene.add(post, cap);
    }
  }

  const ferris = createViceFerrisWheel(neonPink, neonCyan, neonGold);
  ferris.group.position.set(58, -0.35, 166);
  ferris.group.rotation.y = -0.28;
  scene.add(ferris.group);

  // Vice "Squalo" Offshore Cigarette Racing Speedboat beside Pier
  const speedboat = createViceSpeedboat();
  speedboat.position.set(-10.5, -0.75, 180);
  speedboat.rotation.y = 0.25;
  scene.add(speedboat);

  const updateViceAnimations = (elapsed: number, dt: number) => {
    // Rotate Malibu Club disco rig & twin DJ vinyl turntables
    discoRig.rotation.y += dt * 0.95;
    for (const t of turntables) {
      t.rotation.y += dt * 3.8;
    }
    // Rotate Vice Beach Neon Ferris Wheel & VCN Broadcast Radar Dishes
    ferris.rotor.rotation.z += dt * 0.28;
    for (const dish of radarDishes) {
      dish.rotation.y += dt * 0.72;
    }
    // Pulse rainbow dance floor illumination smoothly
    danceFloorMat.emissiveIntensity = 1.05 + Math.sin(elapsed * 4.5) * 0.42;

    // Gentle ocean bob on Vice Squalo Speedboat
    speedboat.position.y = -0.72 + Math.sin(elapsed * 1.9 + 0.8) * 0.16;
    speedboat.rotation.z = Math.sin(elapsed * 1.5) * 0.04;
    speedboat.rotation.x = Math.cos(elapsed * 1.3) * 0.025;
  };

  return {
    walls,
    doors,
    interiors,
    interactables,
    neonTrimMats,
    windowEmissiveMats,
    danceFloorMat,
    discoRig,
    turntables,
    speedboat,
    ferrisWheelRotor: ferris.rotor,
    radarDishes,
    updateViceAnimations,
  };
}
