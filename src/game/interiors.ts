import * as THREE from 'three';
import { createVehicleModel } from './models';
import { ProceduralTextureSet } from './textures';

export interface WallCollider3D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
}

export interface WalkableFloor {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  y: number;
}

export interface StairSurface {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  yStart: number;
  yEnd: number;
  axis: 'x' | 'z';
  reverse?: boolean;
}

export interface AnimatedDoor {
  leftLeaf: THREE.Object3D;
  rightLeaf?: THREE.Object3D;
  kind: 'slide_x' | 'rollup_y';
  closedLeftPos: number;
  closedRightPos?: number;
  openDist: number;
  openAmount: number;
  triggerX: number;
  triggerY: number;
  triggerZ: number;
  triggerRadius: number;
}

export interface InteriorZone {
  id: string;
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
  ceilingY: number;
}

export interface InteractableSpot {
  id:
    | 'wardrobe'
    | 'armory_rack'
    | 'bank_vault'
    | 'club_dj'
    | 'hotel_desk'
    | 'rob_liquor'
    | 'rob_diner'
    | 'bazaar_shop'
    | 'police_desk'
    | 'village_elder'
    | 'petrol_pump';
  label: string;
  x: number;
  y: number;
  z: number;
  radius: number;
}

export interface ArchitectureBundle {
  mansionGroup: THREE.Group;
  walls: WallCollider3D[];
  floors: WalkableFloor[];
  stairs: StairSurface[];
  doors: AnimatedDoor[];
  interiors: InteriorZone[];
  interactables: InteractableSpot[];
  poolUniforms: { uTime: { value: number } };
  fountainGroup: THREE.Group;
  fountainWater: THREE.Mesh;
  archGroup: THREE.Group;
}

export const ARMORY_POS = { x: -20, z: 44 };
export const BANK_POS = { x: 26, z: 44 };
export const WORKSHOP_POS = { x: -42, z: 44 };

/**
 * Helper to create a wall mesh AND register its exact 3D AABB collider in world space!
 */
function addWallBox(
  parent: THREE.Group,
  worldOriginX: number,
  worldOriginY: number,
  worldOriginZ: number,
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
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(cx, cy, cz);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);

  walls.push({
    minX: worldOriginX + cx - w / 2,
    maxX: worldOriginX + cx + w / 2,
    minY: worldOriginY + cy - h / 2,
    maxY: worldOriginY + cy + h / 2,
    minZ: worldOriginZ + cz - d / 2,
    maxZ: worldOriginZ + cz + d / 2,
  });
  return mesh;
}

/**
 * Builds a physical flight of stepped stairs and registers its smooth walkable slope!
 */
function addWalkableStairs(
  parent: THREE.Group,
  worldOriginX: number,
  worldOriginY: number,
  worldOriginZ: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  yStart: number,
  yEnd: number,
  axis: 'x' | 'z',
  reverse: boolean,
  stepMat: THREE.Material,
  railMat: THREE.Material,
  stairs: StairSurface[],
): void {
  const steps = 14;
  const widthX = maxX - minX;
  const depthZ = maxZ - minZ;
  const totalRise = yEnd - yStart;
  const stepH = totalRise / steps;

  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps;
    const progress = reverse ? 1 - t : t;
    const curTop = yStart + (i + 1) * stepH;
    const curHeight = Math.max(0.25, stepH * 1.15);

    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(
        axis === 'x' ? widthX / steps + 0.08 : widthX,
        curHeight,
        axis === 'z' ? depthZ / steps + 0.08 : depthZ,
      ),
      stepMat,
    );
    const sx = axis === 'x' ? minX + progress * widthX : (minX + maxX) / 2;
    const sz = axis === 'z' ? minZ + progress * depthZ : (minZ + maxZ) / 2;
    mesh.position.set(sx, curTop - curHeight / 2, sz);
    mesh.receiveShadow = true;
    parent.add(mesh);
  }

  // Sleek gold handrail along outer edge
  const length = axis === 'z' ? depthZ : widthX;
  const diagLen = Math.hypot(length, totalRise);
  const angle = Math.atan2(totalRise, length);
  const rail = new THREE.Mesh(
    new THREE.BoxGeometry(axis === 'z' ? 0.14 : diagLen, 0.12, axis === 'z' ? diagLen : 0.14),
    railMat,
  );
  rail.position.set(
    axis === 'z' ? maxX - 0.12 : (minX + maxX) / 2,
    (yStart + yEnd) / 2 + 1.05,
    axis === 'z' ? (minZ + maxZ) / 2 : maxZ - 0.12,
  );
  if (axis === 'z') rail.rotation.x = reverse ? angle : -angle;
  else rail.rotation.z = reverse ? -angle : angle;
  parent.add(rail);

  stairs.push({
    minX: worldOriginX + minX,
    maxX: worldOriginX + maxX,
    minZ: worldOriginZ + minZ,
    maxZ: worldOriginZ + maxZ,
    yStart: worldOriginY + yStart,
    yEnd: worldOriginY + yEnd,
    axis,
    reverse,
  });
}

/**
 * 1. SHERU BHAI'S GRAND ROYAL HILL MANSION (Full Exterior + Walk-In 2-Story + Rooftop + Side Luxury Garage)
 */
export function buildGrandRoyalMansion(
  scene: THREE.Scene,
  originX: number,
  originY: number,
  originZ: number,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): ArchitectureBundle {
  const group = new THREE.Group();
  group.position.set(originX, originY, originZ);
  scene.add(group);

  const walls: WallCollider3D[] = [];
  const floors: WalkableFloor[] = [];
  const stairs: StairSurface[] = [];
  const doors: AnimatedDoor[] = [];
  const interiors: InteriorZone[] = [];
  const interactables: InteractableSpot[] = [];

  // Luxury PBR Materials
  const exteriorMarbleMat = new THREE.MeshStandardMaterial({
    map: textures.marble,
    color: 0xf8f3eb,
    roughness: 0.34,
    metalness: 0.08,
  });
  const italianFloorMat = new THREE.MeshPhysicalMaterial({
    map: textures.italianMarble,
    roughnessMap: textures.italianMarbleRoughness,
    roughness: 0.18,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const hardwoodMat = new THREE.MeshStandardMaterial({
    map: textures.hardwoodFloor,
    bumpMap: textures.hardwoodBump,
    bumpScale: 0.04,
    roughness: 0.44,
    metalness: 0.05,
  });
  const epoxyMat = new THREE.MeshPhysicalMaterial({
    map: textures.garageEpoxy,
    roughness: 0.22,
    metalness: 0.15,
    clearcoat: 0.85,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf5b82e,
    roughness: 0.16,
    metalness: 0.94,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x3b2214,
    roughness: 0.42,
    metalness: 0.08,
  });
  const creamLeatherMat = new THREE.MeshStandardMaterial({
    color: 0xf5efe6,
    roughness: 0.38,
    metalness: 0.05,
  });
  const crimsonVelvetMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    roughness: 0.72,
    metalness: 0.04,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1a202c,
    roughness: 0.42,
    metalness: 0.72,
  });
  const redLiftMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.32,
    metalness: 0.65,
  });
  const clearGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbfe3ff,
    roughness: 0.05,
    metalness: 0.12,
    transparent: true,
    opacity: 0.32,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const warmGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: 0xffd275,
    emissiveIntensity: 0.72,
  });
  const neonTubeMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.65,
  });

  // ------------------------------------------------------------------
  // BASE TERRACE PLATFORM (expanded to hold Villa + Side Luxury Garage + Infinity Pool + Helipad)
  // ------------------------------------------------------------------
  const baseY = 0.6;
  const terrace = new THREE.Mesh(
    new THREE.BoxGeometry(82, 0.6, 58),
    new THREE.MeshStandardMaterial({ map: textures.marble, roughness: 0.36, metalness: 0.06 }),
  );
  terrace.position.set(4, 0.3, 4);
  terrace.receiveShadow = true;
  group.add(terrace);
  floors.push({
    minX: originX - 37,
    maxX: originX + 45,
    minZ: originZ - 25,
    maxZ: originZ + 33,
    y: originY + baseY,
  });

  // ------------------------------------------------------------------
  // GROUND FLOOR: GRAND LIVING ROOM (local x: -17..17, z: -20..-3, y: 0.6..6.6)
  // ------------------------------------------------------------------
  const livingFloor = new THREE.Mesh(new THREE.PlaneGeometry(34, 17), italianFloorMat);
  livingFloor.rotation.x = -Math.PI / 2;
  livingFloor.position.set(0, baseY + 0.03, -11.5);
  livingFloor.receiveShadow = true;
  group.add(livingFloor);

  // Back wall (z = -20)
  addWallBox(group, originX, originY, originZ, 0, baseY + 3.0, -20.0, 35.0, 6.0, 0.7, exteriorMarbleMat, walls);
  // Left wall (x = -17)
  addWallBox(group, originX, originY, originZ, -17.0, baseY + 3.0, -11.5, 0.7, 6.0, 17.4, exteriorMarbleMat, walls);
  // Right wall separating Living Room from Side Luxury Garage (x = +17, with open interior connecting doorway at z: -14..-10!)
  addWallBox(group, originX, originY, originZ, 17.0, baseY + 3.0, -17.2, 0.7, 6.0, 5.8, exteriorMarbleMat, walls);
  addWallBox(group, originX, originY, originZ, 17.0, baseY + 3.0, -6.4, 0.7, 6.0, 7.2, exteriorMarbleMat, walls);
  addWallBox(group, originX, originY, originZ, 17.0, baseY + 5.1, -12.1, 0.7, 1.8, 4.4, exteriorMarbleMat, walls);

  // Front facade wall (z = -3) with HUGE Grand Arched Entryway (x: -3.4..+3.4)!
  addWallBox(group, originX, originY, originZ, -10.3, baseY + 3.0, -3.0, 13.8, 6.0, 0.7, exteriorMarbleMat, walls);
  addWallBox(group, originX, originY, originZ, 10.3, baseY + 3.0, -3.0, 13.8, 6.0, 0.7, exteriorMarbleMat, walls);
  addWallBox(group, originX, originY, originZ, 0, baseY + 5.2, -3.0, 7.2, 1.6, 0.8, exteriorMarbleMat, walls);

  // Grand Gold Arch Frame around entrance
  const archTop = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.28, 10, 24, Math.PI), goldMat);
  archTop.position.set(0, baseY + 3.2, -2.6);
  group.add(archTop);

  // Automatic Sliding Grand Entrance Double Doors (Mahogany + Gold Filigree)
  const makeDoorLeaf = (xCenter: number) => {
    const leaf = new THREE.Group();
    leaf.position.set(xCenter, baseY + 2.2, -2.95);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(3.3, 4.4, 0.22), darkWoodMat);
    const goldBorder = new THREE.Mesh(new THREE.BoxGeometry(3.0, 4.0, 0.26), goldMat);
    const glassPane = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.8, 0.28), clearGlassMat);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8), goldMat);
    handle.position.set(xCenter < 0 ? 1.2 : -1.2, 0, 0.16);
    leaf.add(panel, goldBorder, glassPane, handle);
    group.add(leaf);
    return leaf;
  };
  const frontDoorL = makeDoorLeaf(-1.68);
  const frontDoorR = makeDoorLeaf(1.68);
  doors.push({
    leftLeaf: frontDoorL,
    rightLeaf: frontDoorR,
    kind: 'slide_x',
    closedLeftPos: -1.68,
    closedRightPos: 1.68,
    openDist: 3.1,
    openAmount: 0,
    triggerX: originX,
    triggerY: originY + baseY,
    triggerZ: originZ - 3.0,
    triggerRadius: 7.5,
  });

  // Grand Exterior Portico Pillars + Upper Balcony Floor (z: -3..+3.5)
  [-6.8, -4.0, 4.0, 6.8].forEach((x) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 6.0, 14), exteriorMarbleMat);
    col.position.set(x, baseY + 3.0, 2.4);
    col.castShadow = true;
    const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.45, 1.3), goldMat);
    basePlinth.position.set(x, baseY + 0.22, 2.4);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.42, 1.3), goldMat);
    cap.position.set(x, baseY + 5.8, 2.4);
    group.add(col, basePlinth, cap);
  });

  // Front Glass Curtain Windows flanking the front door
  [-10.4, 10.4].forEach((wx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(8.2, 4.4, 0.8), goldMat);
    frame.position.set(wx, baseY + 2.9, -2.9);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(7.7, 4.0, 0.86), clearGlassMat);
    pane.position.set(wx, baseY + 2.9, -2.9);
    group.add(frame, pane);
  });

  // ---- LIVING ROOM FURNITURE & LUXURY PROPS ----
  // Plush Persian Rug
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(11.5, 0.06, 7.6),
    new THREE.MeshStandardMaterial({ color: 0x7c1d24, roughness: 0.9 }),
  );
  rug.position.set(2.5, baseY + 0.06, -11.5);
  group.add(rug);

  // Luxury L-Shaped Cream Leather Sofa Set
  const sofaMain = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.85, 1.85), creamLeatherMat);
  sofaMain.position.set(2.5, baseY + 0.45, -8.8);
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.35, 0.45), creamLeatherMat);
  sofaBack.position.set(2.5, baseY + 0.9, -8.0);
  const sofaSide = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.85, 5.2), creamLeatherMat);
  sofaSide.position.set(7.2, baseY + 0.45, -11.4);
  const sofaSideBack = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.35, 5.2), creamLeatherMat);
  sofaSideBack.position.set(8.0, baseY + 0.9, -11.4);
  group.add(sofaMain, sofaBack, sofaSide, sofaSideBack);

  // Marble & Gold Coffee Table
  const coffeeBase = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.45, 2.0), goldMat);
  coffeeBase.position.set(2.5, baseY + 0.26, -12.0);
  const coffeeTop = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.14, 2.3), italianFloorMat);
  coffeeTop.position.set(2.5, baseY + 0.56, -12.0);
  group.add(coffeeBase, coffeeTop);

  // Giant Wall-Mounted 120-inch 4K TV + Gold Console on Back Wall
  const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(7.4, 4.1, 0.26), darkSteelMat);
  tvFrame.position.set(2.5, baseY + 3.2, -19.52);
  const tvFace = new THREE.Mesh(
    new THREE.PlaneGeometry(7.0, 3.75),
    new THREE.MeshStandardMaterial({
      map: textures.tvScreen,
      emissive: 0xffffff,
      emissiveMap: textures.tvScreen,
      emissiveIntensity: 0.72,
      roughness: 0.15,
    }),
  );
  tvFace.position.set(2.5, baseY + 3.2, -19.37);
  const mediaConsole = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.9, 1.1), darkWoodMat);
  mediaConsole.position.set(2.5, baseY + 0.48, -19.0);
  group.add(tvFrame, tvFace, mediaConsole);

  // Gold-Framed Royal Wall Paintings
  const addPainting = (px: number, py: number, pz: number, rotY: number, tex: THREE.CanvasTexture) => {
    const pf = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.6, 0.14), goldMat);
    pf.position.set(px, py, pz);
    pf.rotation.y = rotY;
    const canvasMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 2.2),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 }),
    );
    canvasMesh.position.z = 0.09;
    pf.add(canvasMesh);
    group.add(pf);
  };
  addPainting(-16.55, baseY + 3.4, -12.0, Math.PI / 2, textures.paintingRoyal);
  addPainting(16.55, baseY + 3.4, -6.5, -Math.PI / 2, textures.paintingCity);
  addPainting(-8.5, baseY + 3.4, -19.55, 0, textures.paintingRoyal);

  // Multi-Tier Crystal Chandelier + Warm Indoor PointLight!
  const chandGroup = new THREE.Group();
  chandGroup.position.set(1.5, baseY + 5.7, -11.5);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 8), goldMat);
  rod.position.y = -0.35;
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.09, 8, 22), goldMat);
  ring1.rotation.x = Math.PI / 2;
  ring1.position.y = -1.0;
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.07, 8, 18), goldMat);
  ring2.rotation.x = Math.PI / 2;
  ring2.position.y = -1.55;
  chandGroup.add(rod, ring1, ring2);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), warmGlowMat);
    crystal.position.set(Math.cos(a) * 1.55, -1.0, Math.sin(a) * 1.55);
    chandGroup.add(crystal);
  }
  group.add(chandGroup);

  const livingLight = new THREE.PointLight(0xffd79a, isSoftwareGl ? 2.4 : 3.2, 34, 1.4);
  livingLight.position.set(1.5, baseY + 4.4, -11.5);
  group.add(livingLight);

  // Grand Interior Marble Staircase (x: -15.5..-11.5, z: -18..-6 -> climbs from baseY to baseY + 6.0!)
  const floor2Y = baseY + 6.0;
  addWalkableStairs(
    group,
    originX,
    originY,
    originZ,
    -15.6,
    -11.6,
    -17.8,
    -6.2,
    baseY,
    floor2Y,
    'z',
    true, // High end at back (z = -17.8), starts climbing at front (z = -6.2)
    exteriorMarbleMat,
    goldMat,
    stairs,
  );

  // ------------------------------------------------------------------
  // 2ND FLOOR: SHERU BHAI'S ROYAL BEDROOM & PANORAMIC BALCONY (y: 6.6..12.6)
  // ------------------------------------------------------------------
  // 2nd Floor Slab with stairwell cutout on the left (-15.8..-11.4, -17.5..-6.0)!
  const slabMain = new THREE.Mesh(new THREE.BoxGeometry(28.6, 0.45, 17.4), exteriorMarbleMat);
  slabMain.position.set(2.7, floor2Y - 0.22, -11.5);
  slabMain.receiveShadow = true;
  group.add(slabMain);

  const slabLeftLanding = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.45, 3.2), exteriorMarbleMat);
  slabLeftLanding.position.set(-14.0, floor2Y - 0.22, -18.6);
  group.add(slabLeftLanding);

  // Walnut Hardwood Floor on 2nd Floor Bedroom
  const bedroomWood = new THREE.Mesh(new THREE.PlaneGeometry(28.2, 16.8), hardwoodMat);
  bedroomWood.rotation.x = -Math.PI / 2;
  bedroomWood.position.set(2.7, floor2Y + 0.03, -11.5);
  bedroomWood.receiveShadow = true;
  group.add(bedroomWood);

  // Register 2nd floor walkable surfaces
  floors.push({
    minX: originX - 11.6,
    maxX: originX + 16.8,
    minZ: originZ - 19.8,
    maxZ: originZ - 3.0,
    y: originY + floor2Y,
  });
  floors.push({
    minX: originX - 16.8,
    maxX: originX - 11.4,
    minZ: originZ - 20.0,
    maxZ: originZ - 17.2,
    y: originY + floor2Y,
  });

  // Panoramic Front Balcony Deck (x: -10..+10, z: -3..+3.2, y: floor2Y) with Transparent Glass Railings!
  const balconySlab = new THREE.Mesh(new THREE.BoxGeometry(20.4, 0.45, 6.4), exteriorMarbleMat);
  balconySlab.position.set(0, floor2Y - 0.22, 0.1);
  balconySlab.castShadow = true;
  balconySlab.receiveShadow = true;
  group.add(balconySlab);
  floors.push({
    minX: originX - 10.2,
    maxX: originX + 10.2,
    minZ: originZ - 3.2,
    maxZ: originZ + 3.2,
    y: originY + floor2Y,
  });

  // Glass Balcony Railings with Gold Top Handrail
  const bGlassFront = new THREE.Mesh(new THREE.BoxGeometry(20.0, 1.15, 0.12), clearGlassMat);
  bGlassFront.position.set(0, floor2Y + 0.6, 3.15);
  const bCapFront = new THREE.Mesh(new THREE.BoxGeometry(20.2, 0.12, 0.2), goldMat);
  bCapFront.position.set(0, floor2Y + 1.2, 3.15);
  [-10.0, 10.0].forEach((rx) => {
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 6.2), clearGlassMat);
    sideGlass.position.set(rx, floor2Y + 0.6, 0.05);
    const sideCap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 6.3), goldMat);
    sideCap.position.set(rx, floor2Y + 1.2, 0.05);
    group.add(sideGlass, sideCap);
  });
  group.add(bGlassFront, bCapFront);

  // 2nd Floor Perimeter Walls (with wide open doorway x: -3..3 to Front Balcony!)
  addWallBox(group, originX, originY, originZ, 0, floor2Y + 3.0, -20.0, 35.0, 6.0, 0.7, exteriorMarbleMat, walls);
  addWallBox(group, originX, originY, originZ, -17.0, floor2Y + 3.0, -11.5, 0.7, 6.0, 17.4, exteriorMarbleMat, walls);
  addWallBox(group, originX, originY, originZ, 17.0, floor2Y + 3.0, -11.5, 0.7, 6.0, 17.4, exteriorMarbleMat, walls);
  addWallBox(group, originX, originY, originZ, -10.2, floor2Y + 3.0, -3.0, 13.8, 6.0, 0.7, exteriorMarbleMat, walls);
  addWallBox(group, originX, originY, originZ, 10.2, floor2Y + 3.0, -3.0, 13.8, 6.0, 0.7, exteriorMarbleMat, walls);
  addWallBox(group, originX, originY, originZ, 0, floor2Y + 5.1, -3.0, 7.2, 1.8, 0.7, exteriorMarbleMat, walls);

  // ---- ROYAL BEDROOM FURNITURE ----
  // King-Size Royal Canopy Bed
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.75, 5.4), darkWoodMat);
  bedFrame.position.set(0, floor2Y + 0.38, -16.0);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.48, 5.0), creamLeatherMat);
  mattress.position.set(0, floor2Y + 0.92, -16.0);
  const duvet = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.28, 3.4), crimsonVelvetMat);
  duvet.position.set(0, floor2Y + 1.15, -15.2);
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.8, 0.36), goldMat);
  headboard.position.set(0, floor2Y + 1.65, -18.7);
  [-1.1, 1.1].forEach((px) => {
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.35, 0.95), creamLeatherMat);
    pillow.position.set(px, floor2Y + 1.32, -17.8);
    group.add(pillow);
  });
  // Glowing bedside tables & lamps
  [-3.2, 3.2].forEach((nx) => {
    const table = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 1.1), darkWoodMat);
    table.position.set(nx, floor2Y + 0.42, -18.0);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.55, 10), warmGlowMat);
    lamp.position.set(nx, floor2Y + 1.15, -18.0);
    group.add(table, lamp);
  });
  group.add(bedFrame, mattress, duvet, headboard);

  // Walk-In Wardrobe Alcove (x: +9..+16, z: -15..-7) — Interact to change outfits!
  const wardrobeCabinet = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3.8, 7.6), darkWoodMat);
  wardrobeCabinet.position.set(16.1, floor2Y + 1.9, -11.5);
  const wardrobeGoldBar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 7.0, 8), goldMat);
  wardrobeGoldBar.rotation.x = Math.PI / 2;
  wardrobeGoldBar.position.set(15.2, floor2Y + 2.8, -11.5);
  group.add(wardrobeCabinet, wardrobeGoldBar);

  // Hanging luxury jackets inside the walk-in wardrobe
  [0xf6f3ec, 0x1b1d24, 0xe6a825, 0x991b1b, 0x1e3a8a].forEach((col, i) => {
    const suit = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 1.35, 0.72),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 }),
    );
    suit.position.set(15.2, floor2Y + 2.0, -14.2 + i * 1.35);
    group.add(suit);
  });

  // Glowing interaction pad in front of Walk-In Wardrobe
  const wardrobeRing = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.45, 24),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide }),
  );
  wardrobeRing.rotation.x = -Math.PI / 2;
  wardrobeRing.position.set(12.8, floor2Y + 0.06, -11.5);
  group.add(wardrobeRing);

  interactables.push({
    id: 'wardrobe',
    label: 'Open Royal Walk-In Wardrobe',
    x: originX + 12.8,
    y: originY + floor2Y,
    z: originZ - 11.5,
    radius: 3.8,
  });

  const bedroomLight = new THREE.PointLight(0xffe1a8, isSoftwareGl ? 2.0 : 2.8, 30, 1.4);
  bedroomLight.position.set(2, floor2Y + 4.8, -12);
  group.add(bedroomLight);

  // ------------------------------------------------------------------
  // ROOFTOP TERRACE, PENTHOUSE SIGN & ROOFTOP HELIPAD ACCESS STAIRS (y = 12.6)
  // ------------------------------------------------------------------
  const roofY = floor2Y + 6.0;
  const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(36.4, 0.7, 19.0), exteriorMarbleMat);
  roofSlab.position.set(0, roofY - 0.35, -11.5);
  roofSlab.castShadow = true;
  roofSlab.receiveShadow = true;
  group.add(roofSlab);

  const goldRoofTrim = new THREE.Mesh(new THREE.BoxGeometry(37.2, 0.65, 19.6), goldMat);
  goldRoofTrim.position.set(0, roofY, -11.5);
  group.add(goldRoofTrim);

  floors.push({
    minX: originX - 18.2,
    maxX: originX + 18.2,
    minZ: originZ - 21.0,
    maxZ: originZ - 2.0,
    y: originY + roofY,
  });

  // Exterior Rooftop Access Stairs along West Flank (climbs smoothly from Courtyard -> 2nd Floor -> Rooftop!)
  addWalkableStairs(
    group,
    originX,
    originY,
    originZ,
    -20.5,
    -17.6,
    -12.5,
    2.5,
    baseY,
    floor2Y,
    'z',
    true,
    exteriorMarbleMat,
    goldMat,
    stairs,
  );
  addWalkableStairs(
    group,
    originX,
    originY,
    originZ,
    -20.5,
    -17.6,
    -21.0,
    -12.5,
    floor2Y,
    roofY,
    'z',
    true,
    exteriorMarbleMat,
    goldMat,
    stairs,
  );

  // Rooftop Secondary Helipad Pad + Illuminated "SHERU VILLA" Crown Marquee
  const roofPad = new THREE.Mesh(
    new THREE.CircleGeometry(7.2, 24),
    new THREE.MeshStandardMaterial({
      map: textures.helipad,
      roughness: 0.55,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  roofPad.rotation.x = -Math.PI / 2;
  roofPad.position.set(0, roofY + 0.08, -11.5);
  group.add(roofPad);

  const marquee = new THREE.Mesh(
    new THREE.BoxGeometry(15.5, 3.5, 0.6),
    new THREE.MeshStandardMaterial({
      map: textures.sheruSign,
      emissive: 0xf59e0b,
      emissiveMap: textures.sheruSign,
      emissiveIntensity: 0.95,
      roughness: 0.22,
    }),
  );
  marquee.position.set(0, roofY + 2.2, -2.5);
  group.add(marquee);

  // ------------------------------------------------------------------
  // SIDE LUXURY GARAGE INTERIOR (local x: +17..+39, z: -20..-2, y: baseY..baseY+5.6)
  // ------------------------------------------------------------------
  const garFloor = new THREE.Mesh(new THREE.PlaneGeometry(21.6, 17.6), epoxyMat);
  garFloor.rotation.x = -Math.PI / 2;
  garFloor.position.set(28.0, baseY + 0.04, -11.0);
  garFloor.receiveShadow = true;
  group.add(garFloor);

  // Garage Back Wall, East Wall & Roof
  addWallBox(group, originX, originY, originZ, 28.2, baseY + 2.8, -20.0, 22.4, 5.6, 0.7, darkSteelMat, walls);
  addWallBox(group, originX, originY, originZ, 39.2, baseY + 2.8, -11.0, 0.7, 5.6, 18.4, darkSteelMat, walls);
  const garRoof = new THREE.Mesh(new THREE.BoxGeometry(22.6, 0.6, 18.8), exteriorMarbleMat);
  garRoof.position.set(28.2, baseY + 5.8, -11.0);
  garRoof.castShadow = true;
  group.add(garRoof);

  // Garage Front Header + Automatic Roll-Up Glass/Aluminum Door (wide 12m opening!)
  addWallBox(group, originX, originY, originZ, 19.6, baseY + 2.8, -2.0, 4.6, 5.6, 0.7, darkSteelMat, walls);
  addWallBox(group, originX, originY, originZ, 36.8, baseY + 2.8, -2.0, 4.6, 5.6, 0.7, darkSteelMat, walls);
  addWallBox(group, originX, originY, originZ, 28.2, baseY + 4.9, -2.0, 12.8, 1.4, 0.7, darkSteelMat, walls);

  const garDoorMesh = new THREE.Mesh(new THREE.BoxGeometry(12.4, 4.2, 0.22), clearGlassMat);
  garDoorMesh.position.set(28.2, baseY + 2.1, -2.0);
  const garDoorTrim = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.28, 0.28), goldMat);
  garDoorTrim.position.y = -2.0;
  garDoorMesh.add(garDoorTrim);
  group.add(garDoorMesh);

  doors.push({
    leftLeaf: garDoorMesh,
    kind: 'rollup_y',
    closedLeftPos: baseY + 2.1,
    openDist: 3.8,
    openAmount: 0,
    triggerX: originX + 28.2,
    triggerY: originY + baseY,
    triggerZ: originZ - 2.0,
    triggerRadius: 11.5,
  });

  // Bright Neon Ceiling Light Tubes in Luxury Garage
  [23.5, 28.5, 33.5].forEach((nx) => {
    const tube = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 12.0), neonTubeMat);
    tube.position.set(nx, baseY + 5.38, -11.0);
    group.add(tube);
  });
  const garageLight = new THREE.PointLight(0xbfe7ff, isSoftwareGl ? 2.2 : 3.0, 30, 1.3);
  garageLight.position.set(28.0, baseY + 4.5, -11.0);
  group.add(garageLight);

  // 2 Hydraulic Four-Post Car Lifts (one displaying a showroom supercar elevated!)
  const buildCarLift = (lx: number, lz: number, elevated: boolean) => {
    const lift = new THREE.Group();
    lift.position.set(lx, baseY, lz);
    [-1.7, 1.7].forEach((px) => {
      [-2.3, 2.3].forEach((pz) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.8, 0.24), redLiftMat);
        post.position.set(px, 1.9, pz);
        lift.add(post);
      });
    });
    const deckY = elevated ? 1.85 : 0.22;
    [-1.1, 1.1].forEach((rx) => {
      const track = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.16, 5.2), darkSteelMat);
      track.position.set(rx, deckY, 0);
      lift.add(track);
    });
    if (elevated) {
      const displayCar = createVehicleModel('display_gt', 'Showroom GT', 'supercar', 'crimson', textures, 'gold_spoke', 'gold');
      displayCar.group.position.set(0, deckY + 0.08, 0);
      lift.add(displayCar.group);
    }
    group.add(lift);
  };
  buildCarLift(23.5, -12.5, true);
  buildCarLift(32.5, -12.5, false);

  // Red Mechanic Tool Cabinets & Wall Tool Rack along Garage East Wall
  [-16.0, -11.5, -7.0].forEach((tz) => {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.45, 2.4), redLiftMat);
    cab.position.set(38.1, baseY + 0.72, tz);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.1, 2.45), darkSteelMat);
    top.position.set(38.1, baseY + 1.48, tz);
    group.add(cab, top);
  });

  // ------------------------------------------------------------------
  // INFINITY SWIMMING POOL WITH ANIMATED WATER RIPPLES (local x: +23, z: +14)
  // ------------------------------------------------------------------
  const poolUniforms = { uTime: { value: 0 } };
  const poolRim = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.75, 19.5), exteriorMarbleMat);
  poolRim.position.set(23, 0.68, 14);
  const poolBottom = new THREE.Mesh(
    new THREE.BoxGeometry(14.4, 0.12, 17.8),
    new THREE.MeshStandardMaterial({ color: 0x0e7490, emissive: 0x06b6d4, emissiveIntensity: 0.45 }),
  );
  poolBottom.position.set(23, 0.75, 14);

  const poolWaterGeo = new THREE.PlaneGeometry(14.4, 17.8, 28, 28);
  poolWaterGeo.rotateX(-Math.PI / 2);
  const poolWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x22d3ee,
    emissive: 0x0891b2,
    emissiveIntensity: 0.25,
    roughness: 0.08,
    metalness: 0.18,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.84,
  });
  poolWaterMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = poolUniforms.uTime;
    shader.vertexShader = `uniform float uTime;\n${shader.vertexShader}`;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float rip1 = sin(position.x * 1.4 + uTime * 2.8) * 0.055;
       float rip2 = cos(position.z * 1.6 - uTime * 2.3) * 0.048;
       transformed.y += rip1 + rip2;`,
    );
  };
  const poolWater = new THREE.Mesh(poolWaterGeo, poolWaterMat);
  poolWater.position.set(23, 1.12, 14);
  group.add(poolRim, poolBottom, poolWater);

  // Poolside Luxury Lounge Chairs
  [8.5, 13.5, 18.5].forEach((lz) => {
    const chair = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 2.2), creamLeatherMat);
    chair.position.set(13.2, baseY + 0.22, lz);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.75, 0.2), creamLeatherMat);
    back.position.set(13.2, baseY + 0.56, lz - 0.9);
    back.rotation.x = -0.45;
    group.add(chair, back);
  });

  // ------------------------------------------------------------------
  // COURTYARD HELIPAD, ROYAL GATES, FOUNTAIN & TRIUMPH ARCH
  // ------------------------------------------------------------------
  const heliBase = new THREE.Mesh(new THREE.CylinderGeometry(11, 11.5, 0.75, 24), darkSteelMat);
  heliBase.position.set(-24, 0.68, 12);
  heliBase.receiveShadow = true;
  const heliSurface = new THREE.Mesh(
    new THREE.CircleGeometry(10.5, 24),
    new THREE.MeshStandardMaterial({
      map: textures.helipad,
      roughness: 0.6,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  heliSurface.rotation.x = -Math.PI / 2;
  heliSurface.position.set(-24, 1.08, 12);
  group.add(heliBase, heliSurface);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), warmGlowMat);
    lamp.position.set(-24 + Math.cos(a) * 10.6, 1.18, 12 + Math.sin(a) * 10.6);
    group.add(lamp);
  }

  [-10, 10].forEach((x) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 5.2, 2.2), exteriorMarbleMat);
    pillar.position.set(x, 2.9, 31.5);
    pillar.castShadow = true;
    const lionOrb = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 12), goldMat);
    lionOrb.position.set(x, 6.2, 31.5);
    group.add(pillar, lionOrb);
  });

  // Upgrade Level 2 Fountain
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0, 0.6, 15.5);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 0.9, 20), exteriorMarbleMat);
  basin.position.y = 0.45;
  const basinWater = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.8, 0.2, 20), poolWaterMat);
  basinWater.position.y = 0.85;
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, 2.4, 12), goldMat);
  pedestal.position.y = 1.6;
  const fountainWater = new THREE.Mesh(
    new THREE.ConeGeometry(1.6, 2.6, 12),
    new THREE.MeshStandardMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.72, roughness: 0.1 }),
  );
  fountainWater.position.y = 3.5;
  fountainWater.rotation.x = Math.PI;
  fountainGroup.add(basin, basinWater, pedestal, fountainWater);
  fountainGroup.visible = false;
  group.add(fountainGroup);

  // Upgrade Level 3 Triumph Arch
  const archGroup = new THREE.Group();
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(22.4, 1.6, 2.4), goldMat);
  archBeam.position.set(0, 7.6, 31.5);
  archBeam.castShadow = true;
  const archCrown = new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), goldMat);
  archCrown.position.set(0, 9.6, 31.5);
  archGroup.add(archBeam, archCrown);
  archGroup.visible = false;
  group.add(archGroup);

  // Register Interior Zones for smooth indoor camera & HUD room names!
  interiors.push(
    {
      id: 'mansion_living',
      name: 'Starfish Estate · Grand Living Room',
      minX: originX - 17,
      maxX: originX + 17,
      minZ: originZ - 20,
      maxZ: originZ - 3,
      minY: originY + baseY - 0.5,
      maxY: originY + floor2Y - 0.3,
      ceilingY: originY + floor2Y - 0.3,
    },
    {
      id: 'mansion_bedroom',
      name: 'Starfish Estate · Royal Suite',
      minX: originX - 17,
      maxX: originX + 17,
      minZ: originZ - 20,
      maxZ: originZ - 3,
      minY: originY + floor2Y - 0.3,
      maxY: originY + roofY - 0.3,
      ceilingY: originY + roofY - 0.3,
    },
    {
      id: 'mansion_garage',
      name: 'Starfish Estate · Luxury Garage',
      minX: originX + 17,
      maxX: originX + 39.2,
      minZ: originZ - 20,
      maxZ: originZ - 2,
      minY: originY + baseY - 0.5,
      maxY: originY + baseY + 5.5,
      ceilingY: originY + baseY + 5.4,
    },
  );

  return {
    mansionGroup: group,
    walls,
    floors,
    stairs,
    doors,
    interiors,
    interactables,
    poolUniforms,
    fountainGroup,
    fountainWater,
    archGroup,
  };
}

/**
 * 2. THREE SEAMLESS WALK-IN PUBLIC CITY INTERIORS:
 *    - Sheru Tactical Armory / Gun Shop (x = -20, z = 44)
 *    - Empire Downtown Bank & Lounge (x = 26, z = 44)
 *    - Pay & Spray Auto Workshop (x = -42, z = 44)
 */
export function buildWalkInCityBuildings(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): {
  walls: WallCollider3D[];
  doors: AnimatedDoor[];
  interiors: InteriorZone[];
  interactables: InteractableSpot[];
} {
  const walls: WallCollider3D[] = [];
  const doors: AnimatedDoor[] = [];
  const interiors: InteriorZone[] = [];
  const interactables: InteractableSpot[] = [];

  const darkConcreteMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalk,
    color: 0xf4e4dc,
    roughness: 0.52,
    metalness: 0.08,
  });
  const brickMat = new THREE.MeshStandardMaterial({
    color: 0xfce7f3,
    roughness: 0.48,
    metalness: 0.06,
  });
  const marbleMat = new THREE.MeshStandardMaterial({
    map: textures.marble,
    color: 0xfef5ec,
    roughness: 0.3,
    metalness: 0.1,
  });
  const italianFloorMat = new THREE.MeshPhysicalMaterial({
    map: textures.italianMarble,
    roughnessMap: textures.italianMarbleRoughness,
    roughness: 0.16,
    metalness: 0.08,
    clearcoat: 1.0,
  });
  const epoxyMat = new THREE.MeshPhysicalMaterial({
    map: textures.garageEpoxy,
    roughness: 0.22,
    metalness: 0.18,
    clearcoat: 0.85,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf5b82e, roughness: 0.18, metalness: 0.94 });
  const gunMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.3, metalness: 0.88 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c361d, roughness: 0.55 });
  const clearGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbfe3ff,
    roughness: 0.06,
    metalness: 0.18,
    transparent: true,
    opacity: 0.34,
    clearcoat: 1.0,
    depthWrite: false,
  });

  // ==================================================================
  // A. SHERU TACTICAL ARMORY / GUN SHOP (Walk-In at x = -20, z = 44, faces +Z toward road)
  // ==================================================================
  {
    const ox = ARMORY_POS.x;
    const oz = ARMORY_POS.z;
    const g = new THREE.Group();
    g.position.set(ox, 0, oz);
    scene.add(g);

    const floor = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.22, 13.6), epoxyMat);
    floor.position.set(0, 0.11, 0);
    floor.receiveShadow = true;
    g.add(floor);

    // Walls (width 16, depth 14, height 5.8, wide front doorway x: -2.6..+2.6 at z = +6.8)
    addWallBox(g, ox, 0, oz, 0, 2.9, -6.8, 16.0, 5.8, 0.6, brickMat, walls);
    addWallBox(g, ox, 0, oz, -7.8, 2.9, 0, 0.6, 5.8, 14.0, brickMat, walls);
    addWallBox(g, ox, 0, oz, 7.8, 2.9, 0, 0.6, 5.8, 14.0, brickMat, walls);
    addWallBox(g, ox, 0, oz, -5.3, 2.9, 6.8, 5.4, 5.8, 0.6, brickMat, walls);
    addWallBox(g, ox, 0, oz, 5.3, 2.9, 6.8, 5.4, 5.8, 0.6, brickMat, walls);
    addWallBox(g, ox, 0, oz, 0, 4.9, 6.8, 5.4, 1.8, 0.6, darkConcreteMat, walls);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.7, 14.6), darkConcreteMat);
    roof.position.set(0, 6.1, 0);
    roof.castShadow = true;
    g.add(roof);

    // Entrance step + Red/White Storefront Awning + Glowing Neon Armory Signboard
    const step = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.16, 1.8), darkConcreteMat);
    step.position.set(0, 0.08, 7.8);
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(15.2, 0.24, 2.2),
      new THREE.MeshStandardMaterial({ map: textures.awningStripeRed, roughness: 0.75 }),
    );
    awning.position.set(0, 4.4, 8.0);
    awning.rotation.x = 0.25;
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(12.2, 2.8, 0.45),
      new THREE.MeshStandardMaterial({
        map: textures.armorySign,
        emissive: 0xef4444,
        emissiveMap: textures.armorySign,
        emissiveIntensity: 1.05,
      }),
    );
    sign.position.set(0, 7.7, 6.9);
    g.add(step, awning, sign);

    // Automatic Sliding Glass Doors
    const doorL = new THREE.Mesh(new THREE.BoxGeometry(2.55, 3.9, 0.14), clearGlassMat);
    doorL.position.set(-1.3, 2.05, 6.8);
    const doorR = new THREE.Mesh(new THREE.BoxGeometry(2.55, 3.9, 0.14), clearGlassMat);
    doorR.position.set(1.3, 2.05, 6.8);
    g.add(doorL, doorR);
    doors.push({
      leftLeaf: doorL,
      rightLeaf: doorR,
      kind: 'slide_x',
      closedLeftPos: -1.3,
      closedRightPos: 1.3,
      openDist: 2.4,
      openAmount: 0,
      triggerX: ox,
      triggerY: 0,
      triggerZ: oz + 6.8,
      triggerRadius: 6.8,
    });

    // Interior: Illuminated Weapon Display Wall Rack (3D Bat, Pistol, Assault Rifle & RPG!)
    const rackBoard = new THREE.Mesh(new THREE.BoxGeometry(11.0, 3.2, 0.25), gunMetalMat);
    rackBoard.position.set(0, 2.9, -6.25);
    const rackGlow = new THREE.Mesh(
      new THREE.BoxGeometry(11.2, 0.18, 0.3),
      new THREE.MeshStandardMaterial({ color: 0xf87171, emissive: 0xef4444, emissiveIntensity: 2.5 }),
    );
    rackGlow.position.set(0, 4.55, -6.2);
    g.add(rackBoard, rackGlow);

    // 4 Mounted 3D Showcase Weapons on Back Wall
    const displayBat = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.04, 1.5, 10), woodMat);
    displayBat.rotation.z = Math.PI / 2;
    displayBat.position.set(-3.8, 3.2, -5.95);
    const displayPistol = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.35, 0.14), goldMat);
    displayPistol.position.set(-1.3, 3.2, -5.95);
    const displayRifle = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.32, 0.16), gunMetalMat);
    displayRifle.position.set(1.3, 3.2, -5.95);
    const displayRpg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 2.0, 10),
      new THREE.MeshStandardMaterial({ color: 0x3b4d32, roughness: 0.5 }),
    );
    displayRpg.rotation.z = Math.PI / 2;
    displayRpg.position.set(3.9, 3.2, -5.95);
    g.add(displayBat, displayPistol, displayRifle, displayRpg);

    // Glass Tactical Sales Counter
    const counterBase = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.15, 1.3), gunMetalMat);
    counterBase.position.set(0, 0.65, -2.8);
    const counterGlass = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.45, 1.2), clearGlassMat);
    counterGlass.position.set(0, 1.45, -2.8);
    g.add(counterBase, counterGlass);

    // Warm Tactical Spotlight inside Armory
    const armoryLight = new THREE.PointLight(0xffcfb8, isSoftwareGl ? 2.2 : 3.0, 24, 1.4);
    armoryLight.position.set(0, 4.7, -1.5);
    g.add(armoryLight);

    // Interactive Armory Marker Ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.45, 24),
      new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.26, -0.6);
    g.add(ring);

    interiors.push({
      id: 'city_armory',
      name: 'Ammu-Nation · Vice City Gun Shop',
      minX: ox - 7.8,
      maxX: ox + 7.8,
      minZ: oz - 6.8,
      maxZ: oz + 6.8,
      minY: -0.5,
      maxY: 5.8,
      ceilingY: 5.5,
    });
    interactables.push({
      id: 'armory_rack',
      label: 'Ammu-Nation Rack (Equip Guns & Full HP)',
      x: ox,
      y: 0.22,
      z: oz - 0.6,
      radius: 4.2,
    });
  }

  // ==================================================================
  // B. EMPIRE DOWNTOWN BANK & LOUNGE (Walk-In at x = 26, z = 44, faces +Z toward road)
  // ==================================================================
  {
    const ox = BANK_POS.x;
    const oz = BANK_POS.z;
    const g = new THREE.Group();
    g.position.set(ox, 0, oz);
    scene.add(g);

    const floor = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.24, 15.6), italianFloorMat);
    floor.position.set(0, 0.12, 0);
    floor.receiveShadow = true;
    g.add(floor);

    // Grand Marble Perimeter Walls (width 20, depth 16, height 6.6)
    addWallBox(g, ox, 0, oz, 0, 3.3, -7.8, 20.0, 6.6, 0.7, marbleMat, walls);
    addWallBox(g, ox, 0, oz, -9.8, 3.3, 0, 0.7, 6.6, 16.0, marbleMat, walls);
    addWallBox(g, ox, 0, oz, 9.8, 3.3, 0, 0.7, 6.6, 16.0, marbleMat, walls);
    addWallBox(g, ox, 0, oz, -6.5, 3.3, 7.8, 7.0, 6.6, 0.7, marbleMat, walls);
    addWallBox(g, ox, 0, oz, 6.5, 3.3, 7.8, 7.0, 6.6, 0.7, marbleMat, walls);
    addWallBox(g, ox, 0, oz, 0, 5.5, 7.8, 6.4, 2.2, 0.7, marbleMat, walls);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(21.0, 0.8, 17.0), marbleMat);
    roof.position.set(0, 6.9, 0);
    roof.castShadow = true;
    const goldCornice = new THREE.Mesh(new THREE.BoxGeometry(21.4, 0.45, 17.4), goldMat);
    goldCornice.position.set(0, 7.45, 0);
    g.add(roof, goldCornice);

    // Classical Exterior Marble Pillars + Entrance Steps + Neon Gold Sign
    [-7.6, -4.4, 4.4, 7.6].forEach((px) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 6.5, 14), marbleMat);
      col.position.set(px, 3.3, 9.0);
      col.castShadow = true;
      g.add(col);
    });
    const steps = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.2, 2.2), marbleMat);
    steps.position.set(0, 0.1, 8.9);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(14.0, 3.0, 0.48),
      new THREE.MeshStandardMaterial({
        map: textures.bankSign,
        emissive: 0xf5b82e,
        emissiveMap: textures.bankSign,
        emissiveIntensity: 0.95,
      }),
    );
    sign.position.set(0, 8.9, 8.1);
    g.add(steps, sign);

    // Automatic Glass Lobby Doors
    const doorL = new THREE.Mesh(new THREE.BoxGeometry(2.9, 4.2, 0.14), clearGlassMat);
    doorL.position.set(-1.5, 2.2, 7.8);
    const doorR = new THREE.Mesh(new THREE.BoxGeometry(2.9, 4.2, 0.14), clearGlassMat);
    doorR.position.set(1.5, 2.2, 7.8);
    g.add(doorL, doorR);
    doors.push({
      leftLeaf: doorL,
      rightLeaf: doorR,
      kind: 'slide_x',
      closedLeftPos: -1.5,
      closedRightPos: 1.5,
      openDist: 2.7,
      openAmount: 0,
      triggerX: ox,
      triggerY: 0,
      triggerZ: oz + 7.8,
      triggerRadius: 7.4,
    });

    // Lobby Interior: Marble Reception Desk, Interior Columns, VIP Lounge Seating & Open Cash Vault!
    const desk = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.25, 1.5), woodMat);
    desk.position.set(-4.2, 0.74, 0.5);
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.14, 1.7), goldMat);
    deskTop.position.set(-4.2, 1.4, 0.5);
    g.add(desk, deskTop);

    // VIP Lounge Sofa & Table on right side of lobby
    const loungeSofa = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.85, 5.4),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 }),
    );
    loungeSofa.position.set(7.6, 0.55, 1.2);
    const loungeTable = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 2.8), goldMat);
    loungeTable.position.set(5.4, 0.4, 1.2);
    g.add(loungeSofa, loungeTable);

    // Open Circular Steel Cash Vault + Stacks of 24K Gold Bullion Bars at the back!
    const vaultFrame = new THREE.Mesh(new THREE.BoxGeometry(6.4, 4.8, 3.6), gunMetalMat);
    vaultFrame.position.set(2.2, 2.5, -5.8);
    const vaultOpening = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 3.8, 3.8),
      new THREE.MeshStandardMaterial({ color: 0x11151f, roughness: 0.5 }),
    );
    vaultOpening.position.set(2.2, 2.1, -5.5);
    const vaultDoorDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.75, 0.28, 22),
      new THREE.MeshStandardMaterial({ map: textures.vaultDoor, metalness: 0.88, roughness: 0.24 }),
    );
    vaultDoorDisc.rotation.z = Math.PI / 2;
    vaultDoorDisc.rotation.y = 0.55; // Swung wide open!
    vaultDoorDisc.position.set(-1.3, 2.2, -3.5);
    g.add(vaultFrame, vaultOpening, vaultDoorDisc);

    // Gleaming Gold Bullion Pyramid inside Vault
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4 - row; col++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.38, 1.45), goldMat);
        bar.position.set(1.0 + col * 0.95 + row * 0.45, 0.45 + row * 0.4, -5.4);
        g.add(bar);
      }
    }

    const bankLight = new THREE.PointLight(0xffe4a8, isSoftwareGl ? 2.4 : 3.2, 28, 1.3);
    bankLight.position.set(0, 5.5, 0);
    g.add(bankLight);

    const vaultRing = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.45, 24),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide }),
    );
    vaultRing.rotation.x = -Math.PI / 2;
    vaultRing.position.set(2.2, 0.28, -2.4);
    g.add(vaultRing);

    interiors.push({
      id: 'city_bank',
      name: 'El Banco · Vice City Vault & Lounge',
      minX: ox - 9.8,
      maxX: ox + 9.8,
      minZ: oz - 7.8,
      maxZ: oz + 7.8,
      minY: -0.5,
      maxY: 6.6,
      ceilingY: 6.3,
    });
    interactables.push({
      id: 'bank_vault',
      label: 'Claim El Banco Vault Cut (+₹25,000)',
      x: ox + 2.2,
      y: 0.24,
      z: oz - 2.4,
      radius: 4.2,
    });
  }

  // ==================================================================
  // C. PAY & SPRAY AUTO WORKSHOP (Drive-In Interior at x = -42, z = 44)
  // ==================================================================
  {
    const ox = WORKSHOP_POS.x;
    const oz = WORKSHOP_POS.z;
    const g = new THREE.Group();
    g.position.set(ox, 0, oz);
    scene.add(g);

    const floor = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.2, 15.2), epoxyMat);
    floor.position.set(0, 0.1, 0);
    floor.receiveShadow = true;
    g.add(floor);

    const neonGreenMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x22d3ee,
      emissiveIntensity: 0.68,
    });

    // Side & Back Walls (open wide front drive-in bay facing +Z road!)
    addWallBox(g, ox, 0, oz, 0, 3.2, -7.4, 15.6, 6.4, 0.7, darkConcreteMat, walls);
    addWallBox(g, ox, 0, oz, -7.5, 3.2, 0, 0.7, 6.4, 15.4, darkConcreteMat, walls);
    addWallBox(g, ox, 0, oz, 7.5, 3.2, 0, 0.7, 6.4, 15.4, darkConcreteMat, walls);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.9, 16.0), darkConcreteMat);
    roof.position.set(0, 6.8, 0);
    roof.castShadow = true;
    const neonTrimF = new THREE.Mesh(
      new THREE.BoxGeometry(14.8, 0.34, 0.34),
      new THREE.MeshStandardMaterial({ color: 0xe11d74, emissive: 0xe11d74, emissiveIntensity: 0.65 }),
    );
    neonTrimF.position.set(0, 6.1, 7.8);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(12.2, 3.0, 0.45),
      new THREE.MeshStandardMaterial({
        map: textures.paySpraySign,
        emissive: 0xffffff,
        emissiveMap: textures.paySpraySign,
        emissiveIntensity: 0.35,
      }),
    );
    sign.position.set(0, 8.8, 7.7);
    g.add(roof, neonTrimF, sign);

    // Interior Workshop Details: Neon Spray Ceiling Lights, Tool Cabinets, Glowing Spray Pad
    [-3.5, 3.5].forEach((nx) => {
      const tube = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 11.0), neonGreenMat);
      tube.position.set(nx, 6.22, 0);
      g.add(tube);
    });
    const sprayPad = new THREE.Mesh(
      new THREE.PlaneGeometry(9.6, 10.8),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.24, depthWrite: false }),
    );
    sprayPad.rotation.x = -Math.PI / 2;
    sprayPad.position.set(0, 0.23, 0.5);
    g.add(sprayPad);

    // Mechanic Tool Bench along back wall
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 1.35, 1.2),
      new THREE.MeshStandardMaterial({ color: 0xf43f8e, roughness: 0.35, metalness: 0.55 }),
    );
    bench.position.set(0, 0.78, -6.3);
    g.add(bench);

    const shopLight = new THREE.PointLight(0x67e8f9, isSoftwareGl ? 2.0 : 2.8, 26, 1.3);
    shopLight.position.set(0, 5.2, 0);
    g.add(shopLight);

    interiors.push({
      id: 'city_workshop',
      name: "Vice Pay 'n' Spray Workshop",
      minX: ox - 7.4,
      maxX: ox + 7.4,
      minZ: oz - 7.4,
      maxZ: oz + 7.4,
      minY: -0.5,
      maxY: 6.3,
      ceilingY: 6.0,
    });
  }

  return { walls, doors, interiors, interactables };
}

/**
 * 3. HYPER-DETAILED MULTI-PART CITY SKYSCRAPER BUILDER
 *    Features ground-floor retail storefronts with awnings, entrance steps, recessed glass curtain facades,
 *    vertical architectural mullions, rooftop AC chillers, cooling units & rooftop helipads!
 */
export function createDetailedSkyscraper(
  w: number,
  d: number,
  h: number,
  style: 'glass' | 'gold' | 'brick',
  accentColor: number,
  facadeMat: THREE.Material,
  darkMetalMat: THREE.Material,
  textures: ProceduralTextureSet,
): THREE.Group {
  const bGroup = new THREE.Group();

  // 1. Ground-Floor Architectural Lobby Podium + Recessed Entry Steps
  const podium = new THREE.Mesh(new THREE.BoxGeometry(w + 2.4, 5.4, d + 2.4), darkMetalMat);
  podium.position.y = 2.7;
  podium.castShadow = true;
  podium.receiveShadow = true;
  bGroup.add(podium);

  // Storefront Glass Display Windows + Striped Awnings on front & back facades
  const storefrontGlass = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.35,
    roughness: 0.1,
    metalness: 0.75,
    clearcoat: 1.0,
  });
  const awningMat = new THREE.MeshStandardMaterial({
    map: style === 'brick' ? textures.awningStripeRed : textures.awningStripeBlue,
    roughness: 0.75,
  });

  [-1, 1].forEach((side) => {
    const winStrip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.76, 3.2, 0.3), storefrontGlass);
    winStrip.position.set(0, 2.2, side * (d / 2 + 1.22));
    const awning = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, 0.22, 1.8), awningMat);
    awning.position.set(0, 4.1, side * (d / 2 + 2.0));
    awning.rotation.x = side * 0.24;
    const steps = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.45, 0.32, 1.5),
      new THREE.MeshStandardMaterial({ map: textures.sidewalk, roughness: 0.8 }),
    );
    steps.position.set(0, 0.16, side * (d / 2 + 1.8));
    bGroup.add(winStrip, awning, steps);
  });

  // 2. Lower Tower Shaft + External Vertical Architectural Mullion Fins (gives real 3D recessed window depth!)
  const lowerH = h * 0.65;
  const shaft1 = new THREE.Mesh(new THREE.BoxGeometry(w, lowerH, d), facadeMat);
  shaft1.position.y = lowerH / 2 + 5.2;
  shaft1.castShadow = true;
  shaft1.receiveShadow = true;
  bGroup.add(shaft1);

  const finCount = 4;
  for (let i = 0; i <= finCount; i++) {
    const fx = -w / 2 + (i / finCount) * w;
    [-1, 1].forEach((sz) => {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.42, lowerH, 0.55), darkMetalMat);
      fin.position.set(fx, lowerH / 2 + 5.2, sz * (d / 2 + 0.15));
      bGroup.add(fin);
    });
  }

  // 3. Stepped Upper Setback Tier
  const upperH = h * 0.35;
  const shaft2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, upperH, d * 0.78), facadeMat);
  shaft2.position.y = lowerH + upperH / 2 + 5.2;
  shaft2.castShadow = true;
  bGroup.add(shaft2);

  // 4. Glowing Neon Crown Strips
  const crownMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 1.25,
    roughness: 0.2,
    metalness: 0.85,
  });
  const bandMid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.9, 0.85, d + 0.9), crownMat);
  bandMid.position.y = lowerH + 5.3;
  const bandTop = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, 1.0, d * 0.82), crownMat);
  bandTop.position.y = h + 5.3;
  bGroup.add(bandMid, bandTop);

  // 5. Detailed Rooftop Props: AC Chiller Units, Vent Housing & Rooftop Helipad (on tall towers!)
  const roofY = h + 5.8;
  const acMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.55, metalness: 0.45 });
  [-1, 1].forEach((sx) => {
    const acBox = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.6, 2.2), acMat);
    acBox.position.set(sx * (w * 0.22), roofY + 0.8, -d * 0.2);
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.25, 10), darkMetalMat);
    fan.position.set(sx * (w * 0.22), roofY + 1.68, -d * 0.2);
    bGroup.add(acBox, fan);
  });

  if (h >= 38) {
    // Rooftop Skyscraper Helipad!
    const roofPadBase = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 6.2, 0.5, 20), darkMetalMat);
    roofPadBase.position.set(0, roofY + 0.25, d * 0.08);
    const roofPadMark = new THREE.Mesh(
      new THREE.CircleGeometry(5.5, 20),
      new THREE.MeshStandardMaterial({
        map: textures.helipad,
        roughness: 0.55,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    roofPadMark.rotation.x = -Math.PI / 2;
    roofPadMark.position.set(0, roofY + 0.52, d * 0.08);
    bGroup.add(roofPadBase, roofPadMark);
  } else {
    const mechHouse = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, 3.2, d * 0.36), darkMetalMat);
    mechHouse.position.set(0, roofY + 1.6, 0);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.44, 9.5, 8), crownMat);
    spire.position.set(0, roofY + 7.6, 0);
    bGroup.add(mechHouse, spire);
  }

  return bGroup;
}
