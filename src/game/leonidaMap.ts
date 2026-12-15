import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';
import { createPalmTreeGroup } from './models';

export interface LeonidaBoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
}

export const AIRPORT_POS = { x: -182, z: 64 };
export const PORT_POS = { x: 184, z: 64 };
export const KEYS_POS = { x: 0, z: 236 };
export const GRASSRIVERS_POS = { x: -58, z: -136 };
export const LIQUOR_ROBBERY_POS = { x: -78, z: 96 };
export const DINER_ROBBERY_POS = { x: 78, z: 96 };

export function westBridgeDeckY(x: number): number {
  const u = THREE.MathUtils.clamp((x - -164) / 36, 0, 1);
  return 0.08 + Math.sin(u * Math.PI) * 2.35;
}

export function eastBridgeDeckY(x: number): number {
  const u = THREE.MathUtils.clamp((x - 128) / 36, 0, 1);
  return 0.08 + Math.sin(u * Math.PI) * 2.35;
}

export function keysBridgeDeckY(z: number): number {
  const u = THREE.MathUtils.clamp((z - 144) / 80, 0, 1);
  return 0.08 + Math.sin(u * Math.PI) * 3.15;
}

/**
 * Pure terrain elevation (used for sculpting the peninsula & islands terrain mesh).
 * Water channels stay submerged below the ocean surface (y = -0.82) so turquoise water flows under every bridge.
 */
export function leonidaTerrainHeightAt(x: number, z: number): number {
  // 1. West Island: Vice City International Airport (VCIA)
  if (x <= -154 && x >= -246 && z >= -58 && z <= 138) {
    const edgeX = Math.min(x - -246, -154 - x);
    const edgeZ = Math.min(z - -58, 138 - z);
    const edge = Math.min(edgeX, edgeZ);
    if (edge >= 8) return 0;
    return THREE.MathUtils.lerp(-2.5, 0, THREE.MathUtils.clamp(edge / 8, 0, 1));
  }

  // 2. East Island: Port ViceCity & Marina Docks
  if (x >= 154 && x <= 246 && z >= -52 && z <= 138) {
    const edgeX = Math.min(x - 154, 246 - x);
    const edgeZ = Math.min(z - -52, 138 - z);
    const edge = Math.min(edgeX, edgeZ);
    if (edge >= 8) return 0;
    return THREE.MathUtils.lerp(-2.5, 0, THREE.MathUtils.clamp(edge / 8, 0, 1));
  }

  // 3. Far South Island: Key Vice (Leonida Keys)
  if (z >= 216 && z <= 274 && Math.abs(x) <= 66) {
    const edgeX = 66 - Math.abs(x);
    const edgeZ = Math.min(z - 216, 274 - z);
    const edge = Math.min(edgeX, edgeZ);
    if (edge >= 10) return 0;
    return THREE.MathUtils.lerp(-2.4, 0, THREE.MathUtils.clamp(edge / 10, 0, 1));
  }

  // 4. Far North Grassrivers & Leonida Hilltop plateau
  if (z < -124) {
    const baseNorth = THREE.MathUtils.smoothstep(-z, 22, 62) * 9.0 * Math.max(0.45, THREE.MathUtils.smoothstep(Math.abs(x), 135, 45));
    const ridge = Math.max(0, -z - 146) * 0.28;
    return baseNorth + ridge;
  }

  // 5. Main Vice City Island (Starfish Estate + Downtown + Ocean Beach)
  if (Math.abs(x) <= 144 && z >= -124 && z <= 160) {
    let y = 0;
    if (z < -22) {
      const hillFactor = THREE.MathUtils.smoothstep(-z, 22, 62);
      const lateral = THREE.MathUtils.smoothstep(Math.abs(x), 110, 38);
      const driveway = Math.abs(x) < 16 ? 1.0 : Math.max(0.35, lateral);
      y = hillFactor * 9.0 * driveway;
    } else if (z > 148) {
      const beachFactor = THREE.MathUtils.clamp((z - 148) / 14, 0, 1);
      y = -beachFactor * 2.3;
    }
    if (Math.abs(x) > 132 && z > -108) {
      const sideDrop = THREE.MathUtils.clamp((Math.abs(x) - 132) / 12, 0, 1);
      y = Math.min(y, -sideDrop * 2.4);
    }
    return y;
  }

  // Submerged Biscayne Bay & Caribbean Ocean floor
  return -2.6;
}

/**
 * Drivable & walkable height (terrain + elevated GTA VI bridges across turquoise bays).
 */
export function leonidaDrivableHeightAt(x: number, z: number): number {
  let y = leonidaTerrainHeightAt(x, z);

  // West Vice Causeway Bridge (Main Island <-> VCIA Airport)
  if (x >= -164 && x <= -128 && Math.abs(z - 64) <= 7.8) {
    y = Math.max(y, westBridgeDeckY(x));
  }

  // East Venetia Bay Bridge (Main Island <-> Port ViceCity)
  if (x >= 128 && x <= 164 && Math.abs(z - 64) <= 7.8) {
    y = Math.max(y, eastBridgeDeckY(x));
  }

  // Overseas Highway Ocean Bridge (Ocean Beach <-> Key Vice / Leonida Keys)
  if (z >= 144 && z <= 224 && Math.abs(x) <= 7.8) {
    y = Math.max(y, keysBridgeDeckY(z));
  }

  return y;
}

export interface LeonidaRegionsResult {
  colliders: LeonidaBoxCollider[];
  neonTrimMats: THREE.MeshStandardMaterial[];
  updateLeonidaAnimations: (elapsed: number, dt: number) => void;
}

function buildExecutiveJet(neonTrimMats: THREE.MeshStandardMaterial[]): THREE.Group {
  const jet = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.55, roughness: 0.22 });
  const stripePink = new THREE.MeshStandardMaterial({
    color: 0xf43f8e,
    emissive: 0xf43f8e,
    emissiveIntensity: 0.7,
    metalness: 0.4,
    roughness: 0.28,
  });
  neonTrimMats.push(stripePink);
  const wingMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.25 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.9, roughness: 0.08 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });

  // Fuselage cylinder
  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 13.5, 16), bodyMat);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.position.y = 2.4;
  fuselage.castShadow = true;
  jet.add(fuselage);

  // Nose cone
  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.15, 3.6, 16), bodyMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 2.4, 8.55);
  jet.add(nose);

  // Tail cone
  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(1.15, 3.8, 16), bodyMat);
  tailCone.rotation.x = -Math.PI / 2;
  tailCone.position.set(0, 2.4, -8.65);
  jet.add(tailCone);

  // Cockpit glass visor
  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.58, 1.9), glassMat);
  cockpit.position.set(0, 2.88, 6.2);
  cockpit.rotation.x = 0.24;
  jet.add(cockpit);

  // Leonida pink livery stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.22, 12.2), stripePink);
  stripe.position.set(0, 2.45, 0.2);
  jet.add(stripe);

  // Swept main wings
  [-1, 1].forEach((side) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.22, 2.5), wingMat);
    wing.position.set(side * 4.1, 2.1, -0.3);
    wing.rotation.y = side * -0.34;
    wing.castShadow = true;
    jet.add(wing);

    // Wingtip winglets
    const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.2, 0.9), stripePink);
    winglet.position.set(side * 7.4, 2.65, -1.5);
    jet.add(winglet);

    // Rear fuselage turbofan nacelles
    const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.48, 2.8, 12), darkMetal);
    engine.rotation.x = Math.PI / 2;
    engine.position.set(side * 1.55, 2.85, -5.2);
    jet.add(engine);
  });

  // T-Tail vertical fin + horizontal stabilizer
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.4, 2.4), bodyMat);
  fin.position.set(0, 4.4, -7.4);
  fin.rotation.x = -0.28;
  jet.add(fin);

  const hStab = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.18, 1.3), wingMat);
  hStab.position.set(0, 5.9, -7.8);
  jet.add(hStab);

  // Landing gear struts + wheels
  [
    [0, 5.5],
    [-2.2, -0.8],
    [2.2, -0.8],
  ].forEach(([gx, gz]) => {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.6, 8), darkMetal);
    strut.position.set(gx, 1.1, gz);
    jet.add(strut);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.28, 10), darkMetal);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(gx, 0.36, gz);
    jet.add(wheel);
  });

  return jet;
}

function buildPortGantryCrane(
  x: number,
  z: number,
  colliders: LeonidaBoxCollider[],
  neonTrimMats: THREE.MeshStandardMaterial[],
): THREE.Group {
  const crane = new THREE.Group();
  crane.position.set(x, 0, z);

  const redSteel = new THREE.MeshStandardMaterial({ color: 0xe11d48, metalness: 0.55, roughness: 0.38 });
  const cyanSteel = new THREE.MeshStandardMaterial({ color: 0x0891b2, metalness: 0.6, roughness: 0.35 });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.65,
  });
  neonTrimMats.push(beaconMat);

  // 4 towering steel A-frame legs (spaced so cars can drive underneath the crane!)
  [
    [-5.5, -5.5],
    [5.5, -5.5],
    [-5.5, 5.5],
    [5.5, 5.5],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(1.3, 24, 1.3), redSteel);
    leg.position.set(lx, 12, lz);
    leg.castShadow = true;
    crane.add(leg);
    colliders.push({
      minX: x + lx - 0.85,
      maxX: x + lx + 0.85,
      minZ: z + lz - 0.85,
      maxZ: z + lz + 0.85,
      height: 24,
    });
  });

  // Cross-bracing portal girders
  [-5.5, 5.5].forEach((lz) => {
    const girder = new THREE.Mesh(new THREE.BoxGeometry(12.4, 1.4, 1.2), cyanSteel);
    girder.position.set(0, 18.5, lz);
    crane.add(girder);
  });

  // Massive horizontal jib boom extending out over the East shipping channel (+X)
  const boom = new THREE.Mesh(new THREE.BoxGeometry(34, 1.9, 3.2), redSteel);
  boom.position.set(6.5, 24.4, 0);
  boom.castShadow = true;
  crane.add(boom);

  // Upper A-frame apex + tension stay rods
  const apex = new THREE.Mesh(new THREE.BoxGeometry(1.6, 8.5, 11.4), redSteel);
  apex.position.set(-2, 28.5, 0);
  crane.add(apex);

  // Operator cabin & suspended container spreader
  const cab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.4, 2.8), cyanSteel);
  cab.position.set(14, 22.1, 0);
  crane.add(cab);

  const spreader = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 6.2), beaconMat);
  spreader.position.set(14, 13.5, 0);
  crane.add(spreader);

  [-2.4, 2.4].forEach((cz) => {
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 9, 6), cyanSteel);
    cable.position.set(14, 18, cz);
    crane.add(cable);
  });

  // Glowing top beacon
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 8), beaconMat);
  beacon.position.set(-2, 33.2, 0);
  crane.add(beacon);

  return crane;
}

export function buildLeonidaRegions(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): LeonidaRegionsResult {
  const colliders: LeonidaBoxCollider[] = [];
  const neonTrimMats: THREE.MeshStandardMaterial[] = [];

  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.82, metalness: 0.06 });
  const darkAsphaltMat = new THREE.MeshStandardMaterial({
    map: textures.asphalt,
    roughness: 0.78,
    metalness: 0.08,
  });
  const pylonTealMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, metalness: 0.55, roughness: 0.3 });
  const neonPinkMat = new THREE.MeshStandardMaterial({
    color: 0xe11d74,
    emissive: 0xe11d74,
    emissiveIntensity: 0.55,
  });
  const neonCyanMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.55,
  });
  const neonGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.52,
  });
  neonTrimMats.push(neonPinkMat, neonCyanMat, neonGoldMat);

  // ============================================================================
  // 1. ARCHED ART DECO BRIDGES (West Causeway, East Venetia, Overseas Highway)
  // ============================================================================
  const buildBridgeSpan = (
    axis: 'x' | 'z',
    start: number,
    end: number,
    fixedCoord: number,
    deckHeightFn: (v: number) => number,
    segments: number,
    accentMat: THREE.MeshStandardMaterial,
    secondaryMat: THREE.MeshStandardMaterial,
  ) => {
    const span = end - start;
    const step = span / segments;
    const roadW = 14.4;

    for (let i = 0; i < segments; i++) {
      const a = start + i * step;
      const b = a + step;
      const mid = (a + b) * 0.5;
      const ya = deckHeightFn(a);
      const yb = deckHeightFn(b);
      const yMid = (ya + yb) * 0.5;
      const slopeAngle = Math.atan2(yb - ya, step);
      const segLen = Math.hypot(step, yb - ya) + 0.18;

      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(axis === 'x' ? segLen : roadW, 0.55, axis === 'z' ? segLen : roadW),
        darkAsphaltMat,
      );
      if (axis === 'x') {
        slab.position.set(mid, yMid - 0.28, fixedCoord);
        slab.rotation.z = slopeAngle;
      } else {
        slab.position.set(fixedCoord, yMid - 0.28, mid);
        slab.rotation.x = -slopeAngle;
      }
      slab.receiveShadow = true;
      scene.add(slab);

      // Guardrails + neon edge strips along both sides of the bridge
      [-roadW * 0.5 + 0.35, roadW * 0.5 - 0.35].forEach((sideOffset) => {
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(axis === 'x' ? segLen : 0.65, 1.15, axis === 'z' ? segLen : 0.65),
          concreteMat,
        );
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(axis === 'x' ? segLen : 0.18, 0.16, axis === 'z' ? segLen : 0.18),
          accentMat,
        );
        if (axis === 'x') {
          rail.position.set(mid, yMid + 0.42, fixedCoord + sideOffset);
          rail.rotation.z = slopeAngle;
          strip.position.set(mid, yMid + 1.05, fixedCoord + sideOffset);
          strip.rotation.z = slopeAngle;
        } else {
          rail.position.set(fixedCoord + sideOffset, yMid + 0.42, mid);
          rail.rotation.x = -slopeAngle;
          strip.position.set(fixedCoord + sideOffset, yMid + 1.05, mid);
          strip.rotation.x = -slopeAngle;
        }
        scene.add(rail, strip);
      });

      // Support piers descending into turquoise water every 3 segments
      if (i > 0 && i < segments - 1 && i % 3 === 0) {
        [-5.2, 5.2].forEach((pOff) => {
          const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.8, 6.4, 8), concreteMat);
          pier.position.set(
            axis === 'x' ? mid : fixedCoord + pOff,
            yMid - 3.3,
            axis === 'z' ? mid : fixedCoord + pOff,
          );
          scene.add(pier);
        });
      }
    }

    // Twin Art Deco suspension pylons at 1/3 and 2/3 along the bridge span
    [start + span * 0.3, start + span * 0.7].forEach((pPos) => {
      const py = deckHeightFn(pPos);
      const pylonG = new THREE.Group();
      pylonG.position.set(axis === 'x' ? pPos : fixedCoord, py, axis === 'z' ? pPos : fixedCoord);
      if (axis === 'x') pylonG.rotation.y = Math.PI / 2;

      [-7.4, 7.4].forEach((px) => {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(1.15, 14.5, 1.35), pylonTealMat);
        tower.position.set(px, 6.8, 0);
        tower.castShadow = !isSoftwareGl;
        pylonG.add(tower);

        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 8), secondaryMat);
        cap.position.set(px, 14.3, 0);
        pylonG.add(cap);
      });

      // Overhead portal crossbeam with neon tube
      const beam = new THREE.Mesh(new THREE.BoxGeometry(16.2, 1.1, 1.1), pylonTealMat);
      beam.position.set(0, 11.4, 0);
      pylonG.add(beam);

      const neonBar = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.24, 1.25), accentMat);
      neonBar.position.set(0, 11.4, 0);
      pylonG.add(neonBar);

      scene.add(pylonG);
    });
  };

  // West Vice Causeway Bridge (Main Island <-> Vice City Intl Airport)
  buildBridgeSpan('x', -164, -128, 64, westBridgeDeckY, 14, neonCyanMat, neonPinkMat);
  // East Venetia Bay Bridge (Main Island <-> Port ViceCity)
  buildBridgeSpan('x', 128, 164, 64, eastBridgeDeckY, 14, neonGoldMat, neonCyanMat);
  // Overseas Highway Ocean Bridge (Ocean Beach <-> Key Vice / Leonida Keys)
  buildBridgeSpan('z', 144, 224, 0, keysBridgeDeckY, 24, neonPinkMat, neonCyanMat);

  // Welcome banner mounted on Overseas Highway Portal
  const keysBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(13.6, 3.2),
    new THREE.MeshBasicMaterial({ map: textures.viceKeysSign, side: THREE.DoubleSide }),
  );
  keysBanner.position.set(0, keysBridgeDeckY(168) + 9.2, 168);
  scene.add(keysBanner);

  // ============================================================================
  // 2. WEST ISLAND — VICE CITY INTERNATIONAL AIRPORT (VCIA)
  // ============================================================================
  // Tarmac apron slab
  const airportApron = new THREE.Mesh(
    new THREE.PlaneGeometry(76, 176),
    new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.85, metalness: 0.05 }),
  );
  airportApron.rotation.x = -Math.PI / 2;
  airportApron.position.set(-199, 0.05, 40);
  airportApron.receiveShadow = true;
  scene.add(airportApron);

  // Main Runway 09/27
  const runway = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 162),
    new THREE.MeshStandardMaterial({ map: textures.viceRunway, roughness: 0.78, metalness: 0.06 }),
  );
  runway.rotation.x = -Math.PI / 2;
  runway.position.set(-216, 0.09, 40);
  runway.receiveShadow = true;
  scene.add(runway);

  // Glowing Runway Edge Lights
  const runLightGeo = new THREE.SphereGeometry(0.32, 6, 6);
  for (let rz = -36; rz <= 116; rz += 12) {
    [-228.5, -203.5].forEach((rx) => {
      const mat = rz <= -24 || rz >= 104 ? neonPinkMat : neonCyanMat;
      const bulb = new THREE.Mesh(runLightGeo, mat);
      bulb.position.set(rx, 0.42, rz);
      scene.add(bulb);
    });
  }

  // Airport Connector Road from West Bridge to Apron
  const airportEntryRoad = new THREE.Mesh(new THREE.PlaneGeometry(36, 14), darkAsphaltMat);
  airportEntryRoad.rotation.x = -Math.PI / 2;
  airportEntryRoad.position.set(-180, 0.08, 64);
  scene.add(airportEntryRoad);

  // Air Traffic Control Tower (-178, 12)
  const atcGroup = new THREE.Group();
  atcGroup.position.set(-178, 0, 12);
  const atcBaseMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6, metalness: 0.15 });
  const atcGlassMat = new THREE.MeshStandardMaterial({
    color: 0x0c4a6e,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.65,
    metalness: 0.85,
    roughness: 0.12,
  });
  const atcShaft = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.6, 22, 8), atcBaseMat);
  atcShaft.position.y = 11;
  atcShaft.castShadow = !isSoftwareGl;
  atcGroup.add(atcShaft);

  const atcCab = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 4.4, 4.4, 8), atcGlassMat);
  atcCab.position.y = 24.2;
  atcGroup.add(atcCab);

  const atcRoof = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 6.2, 1.4, 8), atcBaseMat);
  atcRoof.position.y = 27.0;
  atcGroup.add(atcRoof);

  const atcNeonRing = new THREE.Mesh(new THREE.TorusGeometry(6.35, 0.18, 8, 24), neonCyanMat);
  atcNeonRing.rotation.x = Math.PI / 2;
  atcNeonRing.position.y = 26.5;
  atcGroup.add(atcNeonRing);

  // Rotating Radar Dish on ATC Tower
  const atcRadar = new THREE.Group();
  atcRadar.position.y = 28.4;
  const radarStem = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 2.2, 8), concreteMat);
  atcRadar.add(radarStem);
  const radarBar = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.1, 0.35), neonPinkMat);
  radarBar.position.y = 1.4;
  atcRadar.add(radarBar);
  atcGroup.add(atcRadar);

  // Airport Marquee Banner on ATC Tower front
  const airportSignMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(12.5, 4.2),
    new THREE.MeshBasicMaterial({ map: textures.viceAirportSign }),
  );
  airportSignMesh.position.set(0, 12.5, 4.6);
  atcGroup.add(airportSignMesh);
  scene.add(atcGroup);

  colliders.push({ minX: -183.5, maxX: -172.5, minZ: 6.5, maxZ: 17.5, height: 28 });

  // Drive-Through Aviation Hangar (-178, 98)
  const hangar = new THREE.Group();
  hangar.position.set(-178, 0, 98);
  const hangarMetal = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.48, roughness: 0.42 });
  [-11, 11].forEach((hx) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.4, 9.5, 26), hangarMetal);
    wall.position.set(hx, 4.75, 0);
    wall.castShadow = !isSoftwareGl;
    hangar.add(wall);
    colliders.push({
      minX: -178 + hx - 0.9,
      maxX: -178 + hx + 0.9,
      minZ: 98 - 13,
      maxZ: 98 + 13,
      height: 10,
    });
  });
  const hangarArch = new THREE.Mesh(
    new THREE.CylinderGeometry(11.6, 11.6, 26, 16, 1, false, 0, Math.PI),
    hangarMetal,
  );
  hangarArch.rotation.x = Math.PI / 2;
  hangarArch.rotation.z = -Math.PI / 2;
  hangarArch.position.y = 9.5;
  hangar.add(hangarArch);

  const hangarTrim = new THREE.Mesh(new THREE.BoxGeometry(23.2, 0.45, 0.45), neonPinkMat);
  hangarTrim.position.set(0, 9.6, -13.1);
  hangar.add(hangarTrim);
  scene.add(hangar);

  // Executive Private Jet parked on Airport Apron (-193, 36)
  const privateJet = buildExecutiveJet(neonTrimMats);
  privateJet.position.set(-193, 0.08, 36);
  privateJet.rotation.y = Math.PI * 0.14;
  scene.add(privateJet);
  colliders.push({ minX: -199, maxX: -187, minZ: 28, maxZ: 44, height: 6 });

  // ============================================================================
  // 3. EAST ISLAND — PORT VICECITY & MARINA DOCKS
  // ============================================================================
  const portSlab = new THREE.Mesh(
    new THREE.PlaneGeometry(76, 174),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.86, metalness: 0.06 }),
  );
  portSlab.rotation.x = -Math.PI / 2;
  portSlab.position.set(199, 0.05, 42);
  portSlab.receiveShadow = true;
  scene.add(portSlab);

  const portEntryRoad = new THREE.Mesh(new THREE.PlaneGeometry(36, 14), darkAsphaltMat);
  portEntryRoad.rotation.x = -Math.PI / 2;
  portEntryRoad.position.set(180, 0.08, 64);
  scene.add(portEntryRoad);

  // 2 Towering Port Gantry Cranes overlooking East Shipping Channel
  scene.add(buildPortGantryCrane(222, 16, colliders, neonTrimMats));
  scene.add(buildPortGantryCrane(222, 94, colliders, neonTrimMats));

  // Port ViceCity Maritime Terminal Building (178, 12)
  const portTerminal = new THREE.Group();
  portTerminal.position.set(178, 0, 12);
  const termBody = new THREE.Mesh(
    new THREE.BoxGeometry(20, 12, 26),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.25 }),
  );
  termBody.position.y = 6;
  termBody.castShadow = !isSoftwareGl;
  portTerminal.add(termBody);
  const termTrim = new THREE.Mesh(new THREE.BoxGeometry(20.4, 0.5, 26.4), neonGoldMat);
  termTrim.position.y = 12.1;
  portTerminal.add(termTrim);
  const portBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(16.5, 5.2),
    new THREE.MeshBasicMaterial({ map: textures.vicePortSign }),
  );
  portBanner.position.set(0, 7.6, 13.15);
  portTerminal.add(portBanner);
  scene.add(portTerminal);
  colliders.push({ minX: 168, maxX: 188, minZ: -1, maxZ: 25, height: 12.5 });

  // Colorful Stacked Cargo Container Yards
  const containerCols = [0x0ea5e9, 0xe11d48, 0xf59e0b, 0x10b981, 0xec4899, 0x6366f1];
  const containerGeo = new THREE.BoxGeometry(4.2, 3.2, 9.5);
  const containerSpots: Array<[number, number, number]> = [
    [196, -12, 2],
    [203, -12, 1],
    [196, 36, 2],
    [203, 36, 2],
    [196, 86, 2],
    [203, 86, 1],
    [180, 102, 2],
    [187, 102, 1],
  ];
  containerSpots.forEach(([cx, cz, stacks], idx) => {
    for (let s = 0; s < stacks; s++) {
      const mat = new THREE.MeshStandardMaterial({
        color: containerCols[(idx + s * 2) % containerCols.length],
        roughness: 0.52,
        metalness: 0.35,
      });
      const box = new THREE.Mesh(containerGeo, mat);
      box.position.set(cx, 1.6 + s * 3.22, cz);
      box.castShadow = !isSoftwareGl;
      scene.add(box);
    }
    colliders.push({ minX: cx - 2.2, maxX: cx + 2.2, minZ: cz - 4.9, maxZ: cz + 4.9, height: stacks * 3.25 });
  });

  // ============================================================================
  // 4. FAR SOUTH ISLAND — KEY VICE & LEONIDA KEYS LIGHTHOUSE
  // ============================================================================
  // Island scenic loop plaza
  const keysPlaza = new THREE.Mesh(
    new THREE.CylinderGeometry(16, 16, 0.14, 24),
    new THREE.MeshStandardMaterial({ map: textures.sidewalk, roughness: 0.8 }),
  );
  keysPlaza.position.set(0, 0.05, 238);
  keysPlaza.receiveShadow = true;
  scene.add(keysPlaza);

  // Leonida Keys Neon Lighthouse (38, 250) with rotating volumetric beam!
  const lighthouse = new THREE.Group();
  lighthouse.position.set(38, 0, 250);
  const lhWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  const lhCoral = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.42 });

  for (let i = 0; i < 4; i++) {
    const rBot = 4.6 - i * 0.65;
    const rTop = 4.6 - (i + 1) * 0.65;
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBot, 5.2, 14),
      i % 2 === 0 ? lhWhite : lhCoral,
    );
    seg.position.y = 2.6 + i * 5.2;
    seg.castShadow = !isSoftwareGl;
    lighthouse.add(seg);
  }
  const lanternRoom = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 3.2, 12), neonGoldMat);
  lanternRoom.position.y = 22.4;
  lighthouse.add(lanternRoom);

  const lhCap = new THREE.Mesh(new THREE.ConeGeometry(2.8, 3.2, 12), lhCoral);
  lhCap.position.y = 25.6;
  lighthouse.add(lhCap);

  const lhNeonRing = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.18, 8, 24), neonPinkMat);
  lhNeonRing.rotation.x = Math.PI / 2;
  lhNeonRing.position.y = 20.8;
  lighthouse.add(lhNeonRing);

  // Rotating Lighthouse Volumetric Light Beam
  const lighthouseBeamPivot = new THREE.Group();
  lighthouseBeamPivot.position.y = 22.4;
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  [-1, 1].forEach((dir) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(7.2, 54, 16, 1, true), beamMat);
    cone.rotation.z = dir * (Math.PI / 2);
    cone.position.x = dir * 27;
    lighthouseBeamPivot.add(cone);
  });
  lighthouse.add(lighthouseBeamPivot);
  scene.add(lighthouse);
  colliders.push({ minX: 33, maxX: 43, minZ: 245, maxZ: 255, height: 26 });

  // Key Vice Pastel Tiki Beach Bar Cabana (-26, 246)
  const tikiBar = new THREE.Group();
  tikiBar.position.set(-26, 0, 246);
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.82 });
  const thatchMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.92 });
  const barCounter = new THREE.Mesh(new THREE.BoxGeometry(9.5, 1.35, 3.2), pylonTealMat);
  barCounter.position.y = 0.68;
  tikiBar.add(barCounter);
  [
    [-4.4, -2.2],
    [4.4, -2.2],
    [-4.4, 2.2],
    [4.4, 2.2],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 4.4, 8), woodMat);
    post.position.set(px, 2.2, pz);
    tikiBar.add(post);
  });
  const tikiRoof = new THREE.Mesh(new THREE.ConeGeometry(7.8, 3.4, 6), thatchMat);
  tikiRoof.position.y = 5.9;
  tikiBar.add(tikiRoof);
  const tikiNeon = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.22, 0.22), neonPinkMat);
  tikiNeon.position.set(0, 4.3, 2.35);
  tikiBar.add(tikiNeon);
  scene.add(tikiBar);
  colliders.push({ minX: -31, maxX: -21, minZ: 243, maxZ: 249, height: 6 });

  // Tropical Palm Groves across Key Vice Island + Airport + Port shorelines
  const leonidaPalms: Array<[number, number]> = [
    [-44, 232],
    [-36, 256],
    [-14, 254],
    [16, 252],
    [26, 232],
    [46, 236],
    [-166, 46],
    [-166, 82],
    [166, 46],
    [166, 82],
    [-68, -132],
    [-46, -134],
  ];
  leonidaPalms.forEach(([px, pz], idx) => {
    const py = leonidaTerrainHeightAt(px, pz);
    const palm = createPalmTreeGroup(textures);
    palm.scale.setScalar(0.95 + (idx % 3) * 0.14);
    palm.position.set(px, py, pz);
    palm.rotation.y = idx * 1.1;
    scene.add(palm);
  });

  // ============================================================================
  // 5. FAR NORTH — GRASSRIVERS WETLANDS & GIANT "VICE CITY · VI" HILLTOP SIGN
  // ============================================================================
  const signY = leonidaTerrainHeightAt(0, -146);
  const hillSignGroup = new THREE.Group();
  hillSignGroup.position.set(0, signY, -146);

  [-22, -8, 8, 22].forEach((sx) => {
    const truss = new THREE.Mesh(new THREE.BoxGeometry(0.95, 16, 0.95), concreteMat);
    truss.position.set(sx, 8, -0.8);
    hillSignGroup.add(truss);
  });
  const hillBillboard = new THREE.Mesh(
    new THREE.PlaneGeometry(54, 15.5),
    new THREE.MeshBasicMaterial({ map: textures.viceHillSign, side: THREE.DoubleSide }),
  );
  hillBillboard.position.set(0, 12.2, 0);
  hillSignGroup.add(hillBillboard);

  const hillFrameTop = new THREE.Mesh(new THREE.BoxGeometry(55, 0.55, 0.55), neonPinkMat);
  hillFrameTop.position.set(0, 20.1, 0);
  const hillFrameBot = new THREE.Mesh(new THREE.BoxGeometry(55, 0.55, 0.55), neonCyanMat);
  hillFrameBot.position.set(0, 4.3, 0);
  hillSignGroup.add(hillFrameTop, hillFrameBot);
  scene.add(hillSignGroup);

  // Grassrivers Radio Broadcast Tower & Boardwalk (-58, -138)
  const grY = leonidaTerrainHeightAt(GRASSRIVERS_POS.x, GRASSRIVERS_POS.z);
  const grassGroup = new THREE.Group();
  grassGroup.position.set(GRASSRIVERS_POS.x, grY, GRASSRIVERS_POS.z);
  const boardwalk = new THREE.Mesh(new THREE.BoxGeometry(16, 0.4, 12), woodMat);
  boardwalk.position.y = 0.25;
  grassGroup.add(boardwalk);

  const radioTower = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 2.4, 34, 4), lhCoral);
  radioTower.position.set(-4, 17, -3);
  grassGroup.add(radioTower);
  const towerBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.75, 8, 8), neonPinkMat);
  towerBeacon.position.set(-4, 34.5, -3);
  grassGroup.add(towerBeacon);
  scene.add(grassGroup);
  colliders.push({
    minX: GRASSRIVERS_POS.x - 6.5,
    maxX: GRASSRIVERS_POS.x - 1.5,
    minZ: GRASSRIVERS_POS.z - 5.5,
    maxZ: GRASSRIVERS_POS.z - 0.5,
    height: 35,
  });

  // ============================================================================
  // 6. GTA VI BONNIE & CLYDE ROBBERY LOCATIONS (Uncle Jack's Liquor & Hank's Waffles Diner)
  // ============================================================================
  const robberyRings: THREE.Mesh[] = [];
  const emeraldNeonMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 0.7,
  });
  neonTrimMats.push(emeraldNeonMat);

  const buildRobberySpot = (
    pos: { x: number; z: number },
    bodyHex: number,
    awningTex: THREE.CanvasTexture,
    accentMat: THREE.MeshStandardMaterial,
    faceDir: 1 | -1,
  ) => {
    const g = new THREE.Group();
    g.position.set(pos.x, 0, pos.z);

    const wallMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.84, metalness: 0.05 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x162230,
      emissive: 0xfde047,
      emissiveIntensity: 0.18,
      metalness: 0.65,
      roughness: 0.16,
    });

    const building = new THREE.Mesh(new THREE.BoxGeometry(10, 6.2, 12), wallMat);
    building.position.set(-faceDir * 5.6, 3.1, 0);
    building.castShadow = !isSoftwareGl;
    g.add(building);

    // Storefront glass window & awning facing the avenue
    const windowMesh = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.8, 8.6), glassMat);
    windowMesh.position.set(-faceDir * 0.55, 2.0, 0);
    g.add(windowMesh);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.28, 10.6),
      new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.75 }),
    );
    awning.position.set(faceDir * 0.6, 4.1, 0);
    awning.rotation.z = faceDir * -0.22;
    g.add(awning);

    const neonBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 11.4), accentMat);
    neonBar.position.set(-faceDir * 0.45, 5.85, 0);
    g.add(neonBar);

    // Glowing Hold-Up Trigger Ring right at the storefront doorway
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.12, 8, 24), emeraldNeonMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(faceDir * 1.4, 0.25, 0);
    g.add(ring);
    robberyRings.push(ring);

    scene.add(g);
    colliders.push({
      minX: pos.x - faceDir * 5.6 - 5.1,
      maxX: pos.x - faceDir * 5.6 + 5.1,
      minZ: pos.z - 6.1,
      maxZ: pos.z + 6.1,
      height: 6.4,
    });
  };

  // Uncle Jack's Liquor Store (West Washington Beach facing +X road)
  buildRobberySpot(LIQUOR_ROBBERY_POS, 0xfbcfe8, textures.awningStripeRed, neonPinkMat, 1);
  // Hank's Waffles Diner (East Vice Point facing -X road)
  buildRobberySpot(DINER_ROBBERY_POS, 0xe2e8f0, textures.awningStripeBlue, neonCyanMat, -1);

  const updateLeonidaAnimations = (elapsed: number, dt: number) => {
    atcRadar.rotation.y += dt * 1.45;
    lighthouseBeamPivot.rotation.y += dt * 0.68;
    beaconPulse(towerBeacon, elapsed);
    robberyRings.forEach((r, idx) => {
      r.rotation.z = elapsed * 2.2 + idx;
      r.position.y = 0.24 + Math.sin(elapsed * 3.6 + idx) * 0.12;
    });
  };

  return {
    colliders,
    neonTrimMats,
    updateLeonidaAnimations,
  };
}

function beaconPulse(mesh: THREE.Mesh, elapsed: number): void {
  const s = 0.85 + Math.sin(elapsed * 4.2) * 0.25;
  mesh.scale.setScalar(s);
}
