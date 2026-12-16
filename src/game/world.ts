import * as THREE from 'three';
import { TimeOfDay, WeatherMode } from './types';
import { ProceduralTextureSet } from './textures';
import {
  createDestructibleLamp,
  createFireHydrant,
  createLuxuryYacht,
  createPalmTreeGroup,
  createStreetBench,
  createStuntRamp,
  createSupplyCrate,
} from './models';
import {
  AnimatedDoor,
  ARMORY_POS,
  BANK_POS,
  buildGrandRoyalMansion,
  buildWalkInCityBuildings,
  InteractableSpot,
  InteriorZone,
  StairSurface,
  WalkableFloor,
  WallCollider3D,
  WORKSHOP_POS,
} from './interiors';
import {
  buildViceCityDistrict,
  createViceArtDecoSkyscraper,
  createViceStripHotel,
  MALIBU_CLUB_POS,
  OCEAN_VIEW_POS,
} from './viceCityModels';
import {
  AIRPORT_POS,
  buildLeonidaRegions,
  DINER_ROBBERY_POS,
  GRASSRIVERS_POS,
  KEYS_POS,
  leonidaDrivableHeightAt,
  leonidaTerrainHeightAt,
  LIQUOR_ROBBERY_POS,
  PORT_POS,
} from './leonidaMap';
import {
  BAZAAR_POS,
  buildIndianDistricts,
  GAON_VILLAGE_POS,
  PETROL_PUMP_POS,
  POLICE_THANA_POS,
  RESIDENTIAL_EAST_POS,
  RESIDENTIAL_WEST_POS,
  SHOP_ROW_POS,
} from './indianDistricts';

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
}

export interface StuntRampDef {
  x: number;
  z: number;
  width: number;
  length: number;
  height: number;
  rotationY: number;
}

export interface DestructibleProp {
  kind: 'hydrant' | 'lamp' | 'crate';
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  destroyed: boolean;
  respawnTimer: number;
  geyserTimer: number;
  fallVelX: number;
  fallVelZ: number;
}

export interface TrafficLightController {
  redXMat: THREE.MeshStandardMaterial;
  greenXMat: THREE.MeshStandardMaterial;
  redZMat: THREE.MeshStandardMaterial;
  greenZMat: THREE.MeshStandardMaterial;
  isGreenForAxis: (axis: 'x' | 'z') => boolean;
  update: (elapsed: number) => void;
}

export interface WorldRefs {
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  rimLight: THREE.DirectionalLight;
  oceanMesh: THREE.Mesh;
  oceanUniforms: { uTime: { value: number } };
  poolUniforms: { uTime: { value: number } };
  mansionGroup: THREE.Group;
  fountainGroup: THREE.Group;
  fountainWater: THREE.Mesh;
  archGroup: THREE.Group;
  yachtGroup: THREE.Group;
  streetLightBulbs: THREE.MeshStandardMaterial;
  trafficLights: TrafficLightController;
  payAndSprayPos: { x: number; z: number };
  colliders: BoxCollider[];
  walls3D: WallCollider3D[];
  walkableFloors: WalkableFloor[];
  stairs: StairSurface[];
  doors: AnimatedDoor[];
  interiors: InteriorZone[];
  interactables: InteractableSpot[];
  ramps: StuntRampDef[];
  destructibles: DestructibleProp[];
  updateViceAnimations: (elapsed: number, dt: number) => void;
  applyTimeOfDay: (mode: TimeOfDay) => void;
  applyWeather: (mode: WeatherMode) => void;
  updateWeather: (dt: number, playerX: number, playerZ: number) => void;
  updateSunFollow: (playerX: number, playerZ: number) => void;
  updateLodCulling: (playerX: number, playerZ: number, cullMult: number) => void;
  applyShadowQuality: (enabled: boolean, size: number) => void;
  applyMansionLevel: (level: number) => void;
}

export const PAY_AND_SPRAY_POS = WORKSHOP_POS;
export {
  ARMORY_POS,
  BANK_POS,
  OCEAN_VIEW_POS,
  MALIBU_CLUB_POS,
  AIRPORT_POS,
  PORT_POS,
  KEYS_POS,
  GRASSRIVERS_POS,
  LIQUOR_ROBBERY_POS,
  DINER_ROBBERY_POS,
  BAZAAR_POS,
  POLICE_THANA_POS,
  GAON_VILLAGE_POS,
  PETROL_PUMP_POS,
  SHOP_ROW_POS,
};

export function groundHeightAt(x: number, z: number): number {
  return leonidaDrivableHeightAt(x, z);
}

export function getZoneName(x: number, z: number): string {
  if (Math.hypot(x - PAY_AND_SPRAY_POS.x, z - PAY_AND_SPRAY_POS.z) < 12) return "Vice Pay 'n' Spray";
  if (Math.hypot(x - ARMORY_POS.x, z - ARMORY_POS.z) < 11) return 'Ammu-Nation · Armory';
  if (Math.hypot(x - BANK_POS.x, z - BANK_POS.z) < 12) return 'El Banco · Central Vault';
  if (Math.hypot(x - PETROL_PUMP_POS.x, z - PETROL_PUMP_POS.z) < 16) return 'Sheru Petroleum · Fuel Station';
  if (Math.hypot(x - SHOP_ROW_POS.x, z - SHOP_ROW_POS.z) < 16) return 'Sheru Nagar Market Shops';
  if (Math.hypot(x - BAZAAR_POS.x, z - BAZAAR_POS.z) < 22) return 'Bazaar Chowk · Market';
  if (Math.hypot(x - POLICE_THANA_POS.x, z - POLICE_THANA_POS.z) < 20) return 'Sheru Nagar Police Thana';
  if (Math.hypot(x - GAON_VILLAGE_POS.x, z - GAON_VILLAGE_POS.z) < 34) return 'Gaon Village & Farms';
  if (
    Math.hypot(x - RESIDENTIAL_EAST_POS.x, z - RESIDENTIAL_EAST_POS.z) < 18 ||
    Math.hypot(x - RESIDENTIAL_WEST_POS.x, z - RESIDENTIAL_WEST_POS.z) < 18
  ) {
    return 'Shanti Enclave · Residential';
  }
  if (Math.hypot(x - OCEAN_VIEW_POS.x, z - OCEAN_VIEW_POS.z) < 16) return 'Ocean View Hotel';
  if (Math.hypot(x - MALIBU_CLUB_POS.x, z - MALIBU_CLUB_POS.z) < 16) return 'Malibu Nightclub';
  if (x <= -156) return 'Vice City Intl Airport (VCIA)';
  if (x < -126 && x > -156 && Math.abs(z - 64) < 12) return 'West Vice Causeway Bridge';
  if (x >= 156) return 'Port ViceCity & Marina';
  if (x > 126 && x < 156 && Math.abs(z - 64) < 12) return 'Venetia Bay Bridge';
  if (z >= 216) return 'Key Vice · Leonida Keys';
  if (z > 152 && z < 216 && Math.abs(x) < 14) return 'Overseas Highway · Leonida Keys';
  if (z < -122) return 'Grassrivers · Hills & Countryside';
  if (z < -42 && Math.abs(x) < 48) return 'Sheru Royal Hill Estate';
  if (z < -22) return 'Royal Hill Causeway';
  if (z > 142) return 'Ocean Beach & Boardwalk';
  if (z > 112 && z <= 142) return 'Ocean Drive Strip';
  if (Math.abs(x) < 42 && z >= 20 && z <= 112) return 'Downtown Sheru Nagar';
  if (x > 42) return 'Vice Point Skyline';
  if (x < -42 && z > 54) return 'Washington Beach';
  if (x < -42) return 'Bazaar West Avenue';
  return 'Sheru Central Boulevard';
}

export function buildSheruWorld(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): WorldRefs {
  const colliders: BoxCollider[] = [];
  const walls3D: WallCollider3D[] = [];
  const walkableFloors: WalkableFloor[] = [];
  const stairs: StairSurface[] = [];
  const doors: AnimatedDoor[] = [];
  const interiors: InteriorZone[] = [];
  const interactables: InteractableSpot[] = [];
  const ramps: StuntRampDef[] = [];
  const destructibles: DestructibleProp[] = [];

  // 1. Photorealistic Directional Sun Shadows (player-following tight frustum) + Natural Sky Fill + Procedural Sky Dome
  const hemiLight = new THREE.HemisphereLight(0x88b4dc, 0x4b4238, 0.58);
  scene.add(hemiLight);

  const sunOffset = new THREE.Vector3(82, 62, -48);
  const sunLight = new THREE.DirectionalLight(0xffcf94, 1.8);
  sunLight.position.copy(sunOffset);
  sunLight.castShadow = !isSoftwareGl;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 8;
  sunLight.shadow.camera.far = 280;
  const shadowHalf = 78;
  sunLight.shadow.camera.left = -shadowHalf;
  sunLight.shadow.camera.right = shadowHalf;
  sunLight.shadow.camera.top = shadowHalf;
  sunLight.shadow.camera.bottom = -shadowHalf;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.025;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const rimLight = new THREE.DirectionalLight(0x6b9ad6, 0.28);
  rimLight.position.set(-70, 48, 90);
  scene.add(rimLight);

  // Realistic Procedural Atmospheric Sky Gradient Dome + Sun Disc
  const skyGeo = new THREE.SphereGeometry(680, 28, 18);
  const skyPos = skyGeo.attributes.position;
  const skyColors = new Float32Array(skyPos.count * 3);
  skyGeo.setAttribute('color', new THREE.BufferAttribute(skyColors, 3));
  const skyMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  const sunDiscMat = new THREE.MeshBasicMaterial({
    color: 0xffe4b5,
    transparent: true,
    opacity: 0.92,
    fog: false,
  });
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(22, 16, 12), sunDiscMat);
  scene.add(sunDisc);

  const updateSkyGradient = (zenithHex: number, midHex: number, horizonHex: number, sunHex: number, sunVis: boolean) => {
    const zCol = new THREE.Color(zenithHex);
    const mCol = new THREE.Color(midHex);
    const hCol = new THREE.Color(horizonHex);
    const cTmp = new THREE.Color();
    const attr = skyGeo.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i < skyPos.count; i++) {
      const ny = THREE.MathUtils.clamp(skyPos.getY(i) / 680, 0, 1);
      if (ny < 0.28) {
        cTmp.copy(hCol).lerp(mCol, ny / 0.28);
      } else {
        cTmp.copy(mCol).lerp(zCol, (ny - 0.28) / 0.72);
      }
      attr.setXYZ(i, cTmp.r, cTmp.g, cTmp.b);
    }
    attr.needsUpdate = true;
    sunDiscMat.color.setHex(sunHex);
    sunDisc.visible = sunVis;
  };

  // 2. Sculpted GTA VI Vice City & Leonida Archipelago Terrain (Natural Coastal Realism)
  const terrainGeo = new THREE.PlaneGeometry(660, 620, 124, 118);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const grassCol = new THREE.Color(0x3a6e47);
  const hillCol = new THREE.Color(0x326341);
  const cityGroundCol = new THREE.Color(0x5a5d66);
  const sandCol = new THREE.Color(0xdcc39a);
  const marshCol = new THREE.Color(0x2d513b);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i) + 46;
    const vy = leonidaTerrainHeightAt(vx, vz);
    posAttr.setY(i, vy);

    if (vz >= 216 && Math.abs(vx) <= 68) tmpCol.copy(sandCol);
    else if (vz < -122) tmpCol.copy(marshCol);
    else if (Math.abs(vx) >= 154) tmpCol.copy(vy < -0.25 ? sandCol : cityGroundCol);
    else if (vz > 138 || (Math.abs(vx) > 128 && vz > -104)) tmpCol.copy(sandCol);
    else if (vz < -22) tmpCol.copy(hillCol);
    else if (Math.abs(vx) < 132 && vz >= -22 && vz <= 138) tmpCol.copy(cityGroundCol);
    else tmpCol.copy(grassCol);

    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({
      map: textures.terrainDetail,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.01,
    }),
  );
  terrainMesh.position.z = 46;
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // 3. Realistic Deep Atlantic / Biscayne Bay Ocean (animated via onBeforeCompile!)
  const oceanUniforms = { uTime: { value: 0 } };
  const oceanGeo = new THREE.PlaneGeometry(1500, 1300, 84, 76);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMat = new THREE.MeshPhysicalMaterial({
    color: 0x0c627a,
    roughness: 0.16,
    metalness: 0.22,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  });
  oceanMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = oceanUniforms.uTime;
    shader.vertexShader = `uniform float uTime;\n${shader.vertexShader}`;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float wave1 = sin(position.x * 0.09 + uTime * 1.6) * 0.32;
       float wave2 = cos(position.z * 0.12 + uTime * 1.25) * 0.24;
       transformed.y += wave1 + wave2;`,
    );
  };
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.set(0, -0.82, 110);
  scene.add(oceanMesh);

  // 4. Asphalt Roads (PBR clearcoat-ready wet asphalt with cracks & bump map) + Raised Concrete Sidewalks
  const roadMaterials: THREE.MeshPhysicalMaterial[] = [];
  const makeRoadStrip = (w: number, len: number, x: number, z: number, rotY = 0) => {
    const repY = Math.max(1, Math.round(len / 18));
    const tex = textures.asphalt.clone();
    tex.needsUpdate = true;
    tex.repeat.set(1, repY);
    const bump = textures.asphaltBump.clone();
    bump.needsUpdate = true;
    bump.repeat.set(1, repY);

    const mat = new THREE.MeshPhysicalMaterial({
      map: tex,
      bumpMap: bump,
      bumpScale: 0.08,
      roughness: 0.82,
      metalness: 0.08,
      clearcoat: 0,
      clearcoatRoughness: 0.12,
      envMapIntensity: 0.72,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    roadMaterials.push(mat);

    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, len), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = rotY;
    mesh.position.set(x, 0.07, z);
    mesh.receiveShadow = true;
    scene.add(mesh);

    // Concrete Sidewalk strips bordering both edges of the road
    const swTex = textures.sidewalk.clone();
    swTex.needsUpdate = true;
    swTex.repeat.set(1, Math.max(1, Math.round(len / 12)));
    const swMat = new THREE.MeshStandardMaterial({ map: swTex, roughness: 0.85, metalness: 0.04 });
    [-w / 2 - 2.0, w / 2 + 2.0].forEach((offset) => {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.18, len), swMat);
      sw.rotation.y = rotY;
      sw.position.set(
        x + (rotY === 0 ? offset : 0),
        0.09,
        z + (rotY !== 0 ? offset : 0),
      );
      sw.receiveShadow = true;
      scene.add(sw);
    });
  };

  [0, 128].forEach((z) => makeRoadStrip(14, 180, 0, z, Math.PI / 2));
  // Main Central Cross-Island Expressway connecting West Airport Causeway <-> Downtown <-> East Port Bridge
  makeRoadStrip(14, 260, 0, 64, Math.PI / 2);
  [-64, 64].forEach((x) => makeRoadStrip(14, 160, x, 64, 0));
  // Center Avenue extending directly onto the Overseas Highway Ocean Bridge
  makeRoadStrip(14, 174, 0, 64, 0);

  // Royal Hill Driveway
  const driveGeo = new THREE.PlaneGeometry(14, 46, 2, 24);
  driveGeo.rotateX(-Math.PI / 2);
  const dPos = driveGeo.attributes.position;
  for (let i = 0; i < dPos.count; i++) {
    const vz = dPos.getZ(i) - 43;
    dPos.setY(i, groundHeightAt(0, vz) + 0.08);
  }
  driveGeo.computeVertexNormals();
  const driveTex = textures.asphalt.clone();
  driveTex.needsUpdate = true;
  driveTex.repeat.set(1, 3);
  const driveMat = new THREE.MeshPhysicalMaterial({
    map: driveTex,
    roughness: 0.8,
    metalness: 0.08,
    clearcoat: 0,
    clearcoatRoughness: 0.12,
    envMapIntensity: 0.72,
  });
  roadMaterials.push(driveMat);
  const driveMesh = new THREE.Mesh(driveGeo, driveMat);
  driveMesh.position.set(0, 0, -43);
  driveMesh.receiveShadow = true;
  scene.add(driveMesh);

  // Reflective Wet-Weather Road Puddles (visible during Rain/Storm for realistic specular sheen)
  const puddleGroup = new THREE.Group();
  const puddleMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    roughness: 0.04,
    metalness: 0.35,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.56,
    envMapIntensity: 1.9,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const puddleCoords: Array<[number, number, number, number, number]> = [
    [2.4, 18, 4.6, 8.2, 0.1],
    [-2.8, 46, 5.2, 9.0, -0.15],
    [1.8, 86, 4.8, 7.6, 0.2],
    [-2.5, 114, 5.4, 8.5, -0.08],
    [28, 62.2, 8.4, 4.2, 0.06],
    [-34, 65.8, 7.8, 4.4, -0.1],
    [76, 62.5, 7.2, 4.0, 0.12],
    [-76, 65.5, 7.5, 4.2, -0.12],
    [62.2, 24, 4.2, 8.0, 0.08],
    [65.5, 88, 4.4, 7.4, -0.06],
    [-62.4, 34, 4.5, 7.8, 0.14],
    [26, 129.5, 7.6, 4.2, -0.08],
    [-26, 126.5, 7.4, 4.0, 0.1],
    [34, 1.8, 7.2, 4.0, 0.05],
  ];
  const puddleGeo = new THREE.CircleGeometry(1, 14);
  puddleGeo.rotateX(-Math.PI / 2);
  puddleCoords.forEach(([px, pz, sx, sz, rot]) => {
    const p = new THREE.Mesh(puddleGeo, puddleMat);
    p.position.set(px, 0.095, pz);
    p.scale.set(sx * 0.5, 1, sz * 0.5);
    p.rotation.y = rot;
    puddleGroup.add(p);
  });
  puddleGroup.visible = false;
  scene.add(puddleGroup);

  // 5. Sheru Bhai's Grand Royal Hill Mansion (Full Exterior + Explorable Walk-In Interiors!)
  const mansionY = groundHeightAt(0, -96);
  const mansionBundle = buildGrandRoyalMansion(scene, 0, mansionY, -96, textures, isSoftwareGl);
  walls3D.push(...mansionBundle.walls);
  walkableFloors.push(...mansionBundle.floors);
  stairs.push(...mansionBundle.stairs);
  doors.push(...mansionBundle.doors);
  interiors.push(...mansionBundle.interiors);
  interactables.push(...mansionBundle.interactables);
  const { mansionGroup, poolUniforms, fountainGroup, fountainWater, archGroup } = mansionBundle;

  // 6. 3 Seamless Walk-In City Public Interiors (Armory, Empire Bank & Pay & Spray Auto Workshop!)
  const cityInteriors = buildWalkInCityBuildings(scene, textures, isSoftwareGl);
  walls3D.push(...cityInteriors.walls);
  doors.push(...cityInteriors.doors);
  interiors.push(...cityInteriors.interiors);
  interactables.push(...cityInteriors.interactables);

  // 6b. Iconic Vice City 3D District (Walk-In Ocean View Hotel, Malibu Club, Lifeguard Towers, Arch & Speedboat!)
  const viceDistrict = buildViceCityDistrict(scene, textures, isSoftwareGl);
  walls3D.push(...viceDistrict.walls);
  doors.push(...viceDistrict.doors);
  interiors.push(...viceDistrict.interiors);
  interactables.push(...viceDistrict.interactables);

  // 6c. GTA VI Leonida Expanded Regions (VCIA Airport, Port ViceCity, Overseas Highway, Leonida Keys, Grassrivers & Robbery Spots!)
  const leonidaRegions = buildLeonidaRegions(scene, textures, isSoftwareGl);
  colliders.push(...leonidaRegions.colliders);
  interactables.push(
    {
      id: 'rob_liquor',
      label: "Rob Uncle Jack's Liquor Register",
      x: LIQUOR_ROBBERY_POS.x + 1.4,
      y: 0.4,
      z: LIQUOR_ROBBERY_POS.z,
      radius: 4.8,
    },
    {
      id: 'rob_diner',
      label: "Rob Hank's Waffles Diner Register",
      x: DINER_ROBBERY_POS.x - 1.4,
      y: 0.4,
      z: DINER_ROBBERY_POS.z,
      radius: 4.8,
    },
  );

  // 6d. Indian-Inspired Modern City & Countryside Districts (Bazaar Chowk, Police Thana, Residential Flats & Gaon Village)
  const indianDistricts = buildIndianDistricts(scene, textures, colliders, interactables);

  // 7. Beachfront Wooden Dock + Yacht (East of Overseas Highway Bridge for scenic waterfront framing)
  const pierMat = new THREE.MeshStandardMaterial({ map: textures.crateWood, color: 0x99734f, roughness: 0.82 });
  const pier = new THREE.Mesh(new THREE.BoxGeometry(8, 0.6, 36), pierMat);
  pier.position.set(26, 0.25, 172);
  pier.castShadow = true;
  pier.receiveShadow = true;
  scene.add(pier);
  walkableFloors.push({ minX: 22, maxX: 30, minZ: 154, maxZ: 190, y: 0.56 });
  for (let z = 156; z <= 186; z += 6) {
    [22.4, 29.6].forEach((x) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.4, 8), pierMat);
      post.position.set(x, 0.9, z);
      scene.add(post);
    });
  }

  const yachtGroup = createLuxuryYacht();
  yachtGroup.position.set(42, -0.7, 194);
  yachtGroup.rotation.y = -0.35;
  yachtGroup.visible = false;
  scene.add(yachtGroup);

  // 8. FULL VICE CITY 1986 SKYLINE — ALL GENERIC BUILDINGS REPLACED WITH ART DECO TOWERS & OCEAN DRIVE HOTELS!
  const viceTowers: Array<{
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    theme: 'cream_teal' | 'flamingo_pink' | 'miami_glass';
    neonPrimary: number;
    neonSecondary: number;
    sign?: THREE.CanvasTexture;
    hasRadar?: boolean;
  }> = [
    // Downtown Core Skyline
    { x: -34, z: 20, w: 18, d: 14, h: 40, theme: 'flamingo_pink', neonPrimary: 0xf43f8e, neonSecondary: 0x22d3ee },
    { x: 34, z: 20, w: 20, d: 14, h: 54, theme: 'miami_glass', neonPrimary: 0x22d3ee, neonSecondary: 0xf43f8e, sign: textures.viceNewsSign, hasRadar: true },
    // North Boulevard Towers (West block hosts Shanti Enclave Flats, East/West mid blocks host Bazaar Chowk & Police Thana)
    { x: 94, z: -26, w: 22, d: 18, h: 30, theme: 'cream_teal', neonPrimary: 0x22d3ee, neonSecondary: 0xf43f8e },
    { x: -34, z: -26, w: 18, d: 14, h: 22, theme: 'flamingo_pink', neonPrimary: 0xf43f8e, neonSecondary: 0x22d3ee },
    { x: 34, z: -26, w: 18, d: 14, h: 26, theme: 'cream_teal', neonPrimary: 0x22d3ee, neonSecondary: 0xfbbf24 },
    // Outer Skyline Backdrop Towers (West & East Peninsula)
    { x: -126, z: 32, w: 22, d: 22, h: 48, theme: 'miami_glass', neonPrimary: 0x22d3ee, neonSecondary: 0xf43f8e, sign: textures.viceMallSign },
    { x: 126, z: 32, w: 22, d: 22, h: 44, theme: 'flamingo_pink', neonPrimary: 0xf43f8e, neonSecondary: 0x22d3ee, sign: textures.viceSunshineSign },
  ];

  viceTowers.forEach((b) => {
    const baseY = groundHeightAt(b.x, b.z);
    const tower = createViceArtDecoSkyscraper(
      b.w,
      b.d,
      b.h,
      b.theme,
      b.neonPrimary,
      b.neonSecondary,
      textures,
      viceDistrict.neonTrimMats,
      b.sign,
      b.hasRadar ? viceDistrict.radarDishes : undefined,
      viceDistrict.windowEmissiveMats,
    );
    tower.position.set(b.x, baseY, b.z);
    scene.add(tower);

    colliders.push({
      minX: b.x - b.w / 2 - 1.5,
      maxX: b.x + b.w / 2 + 1.5,
      minZ: b.z - b.d / 2 - 1.5,
      maxZ: b.z + b.d / 2 + 1.5,
      height: baseY + b.h + 8,
    });
  });

  // Full Ocean Drive & Washington Beach Coastal Art Deco Strip Hotels (East block hosts Suraj Heights Indian Flats)
  [
    { x: -94, z: 96, w: 24, d: 22, h: 28, base: 0xdcc7c3, trim: 0x1e7d78, neon: 0x06b6d4 },
    { x: -126, z: 96, w: 22, d: 22, h: 30, base: 0xc5d6e0, trim: 0xb8466d, neon: 0x06b6d4 },
    { x: 126, z: 96, w: 22, d: 22, h: 34, base: 0xdbc5d0, trim: 0x1c7a8a, neon: 0xe11d74 },
  ].forEach((vh) => {
    const baseY = groundHeightAt(vh.x, vh.z);
    const stripHotel = createViceStripHotel(
      vh.w,
      vh.d,
      vh.h,
      vh.base,
      vh.trim,
      vh.neon,
      textures,
      viceDistrict.neonTrimMats,
      viceDistrict.windowEmissiveMats,
    );
    stripHotel.position.set(vh.x, baseY, vh.z);
    scene.add(stripHotel);
    colliders.push({
      minX: vh.x - vh.w / 2 - 1.5,
      maxX: vh.x + vh.w / 2 + 1.5,
      minZ: vh.z - vh.d / 2 - 1.5,
      maxZ: vh.z + vh.d / 2 + 1.5,
      height: baseY + vh.h + 8,
    });
  });

  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x161b26, roughness: 0.42, metalness: 0.65 });

  // 9. Vice City 1986 Neon Billboards Across Every Boulevard
  const addBillboard = (x: number, z: number, rotY: number, tex: THREE.CanvasTexture) => {
    const bg = new THREE.Group();
    bg.position.set(x, groundHeightAt(x, z), z);
    bg.rotation.y = rotY;
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 9.5, 8), darkMetalMat);
    legL.position.set(-4.2, 4.75, 0);
    const legR = legL.clone();
    legR.position.x = 4.2;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(12.2, 4.8, 0.6), darkMetalMat);
    frame.position.set(0, 10.6, 0);
    const bbMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: 0xffffff,
      emissiveMap: tex,
      emissiveIntensity: 0.22,
      roughness: 0.55,
    });
    viceDistrict.windowEmissiveMats.push(bbMat);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 4.2), bbMat);
    face.position.set(0, 10.6, 0.34);
    const back = face.clone();
    back.rotation.y = Math.PI;
    back.position.z = -0.34;
    bg.add(legL, legR, frame, face, back);
    scene.add(bg);
  };
  addBillboard(15, -14, -0.32, textures.viceWelcomeSign);
  addBillboard(-15, 76, 0.32, textures.viceOceanViewSign);
  addBillboard(76, 52, -Math.PI / 2 + 0.2, textures.viceMalibuSign);
  addBillboard(-76, 138, 0.35, textures.viceBeachBanner);
  addBillboard(-76, 14, 0.25, textures.viceMallSign);
  addBillboard(76, -12, -0.28, textures.viceSunshineSign);

  // 10. Working Intersection Traffic Lights
  const redXMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 2.0 });
  const greenXMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.1 });
  const redZMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.1 });
  const greenZMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 2.0 });

  [
    [0, 0],
    [0, 64],
    [64, 64],
    [-64, 64],
    [0, 128],
  ].forEach(([ix, iz]) => {
    const tlGroup = new THREE.Group();
    tlGroup.position.set(ix + 8.6, 0, iz + 8.6);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 7.2, 8), darkMetalMat);
    mast.position.y = 3.6;
    const armX = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 0.18), darkMetalMat);
    armX.position.set(-2.1, 6.8, 0);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.6, 0.65), darkMetalMat);
    box.position.set(-3.8, 6.4, 0);
    const rBulbZ = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), redZMat);
    rBulbZ.position.set(-3.8, 6.85, 0.34);
    const gBulbZ = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), greenZMat);
    gBulbZ.position.set(-3.8, 6.0, 0.34);
    const rBulbX = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), redXMat);
    rBulbX.position.set(-4.15, 6.85, 0);
    const gBulbX = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), greenXMat);
    gBulbX.position.set(-4.15, 6.0, 0);
    tlGroup.add(mast, armX, box, rBulbZ, gBulbZ, rBulbX, gBulbX);
    scene.add(tlGroup);
  });

  let xAxisGreen = true;
  const trafficLights: TrafficLightController = {
    redXMat,
    greenXMat,
    redZMat,
    greenZMat,
    isGreenForAxis: (axis) => (axis === 'x' ? xAxisGreen : !xAxisGreen),
    update: (elapsed: number) => {
      const nextXGreen = Math.floor(elapsed / 7) % 2 === 0;
      if (nextXGreen !== xAxisGreen) {
        xAxisGreen = nextXGreen;
        greenXMat.emissiveIntensity = xAxisGreen ? 2.5 : 0.08;
        redXMat.emissiveIntensity = xAxisGreen ? 0.08 : 2.5;
        greenZMat.emissiveIntensity = xAxisGreen ? 0.08 : 2.5;
        redZMat.emissiveIntensity = xAxisGreen ? 2.5 : 0.08;
      }
    },
  };

  // 11. Mega Stunt Ramps
  [
    { x: 32, z: 12, width: 9, length: 14, height: 3.8, rotationY: 0 },
    { x: -32, z: 72, width: 9, length: 14, height: 3.8, rotationY: 0 },
    { x: 42, z: 144, width: 10, length: 15, height: 4.2, rotationY: 0 },
    { x: -42, z: 144, width: 10, length: 15, height: 4.2, rotationY: 0 },
  ].forEach((r) => {
    const rampMesh = createStuntRamp(r.width, r.length, r.height);
    rampMesh.position.set(r.x, groundHeightAt(r.x, r.z), r.z);
    rampMesh.rotation.y = r.rotationY;
    scene.add(rampMesh);
    ramps.push(r);
  });

  // 12. Dense Vice City Tropical Palm Boulevards (Starfish Causeway, Downtown, Ocean Drive & Ocean Beach!)
  const palmPositions: Array<[number, number, number]> = [
    // Starfish Island Estate & Causeway
    [-14, -68, 1.05], [14, -68, 1.1], [-16, -84, 1.0], [16, -84, 1.08],
    [-36, -74, 1.15], [44, -74, 1.1], [-38, -104, 1.0], [46, -106, 1.12],
    [-11, -54, 1.02], [11, -54, 1.05], [-11, -40, 0.98], [11, -40, 1.0],
    [-11, -26, 0.96], [11, -26, 1.02],
    // Downtown Vice City Central Avenue & Cross Boulevards
    [-11.5, 22, 1.02], [11.5, 22, 1.06], [-11.5, 48, 0.98], [11.5, 48, 1.04],
    [-11.5, 84, 1.04], [11.5, 84, 1.0], [-11.5, 112, 1.08], [11.5, 112, 1.05],
    [-46, 11.5, 1.0], [-20, 11.5, 1.04], [20, 11.5, 1.02], [46, 11.5, 1.06],
    [-48, 75.5, 0.98], [48, 75.5, 1.04],
    // Washington Ave & Vice Point Palm Strips
    [-76, 8, 1.0], [76, 8, 1.05], [-76, 56, 0.96], [76, 56, 1.08],
    [-76, 84, 1.02], [76, 84, 1.04], [-76, 118, 1.0], [76, 118, 1.02],
    // Ocean Drive & Ocean Beach Boardwalk Palm Row
    [-110, 146, 1.15], [-85, 148, 1.12], [-58, 149, 0.98], [-38, 149, 1.06],
    [-22, 150, 1.08], [22, 150, 1.04], [38, 149, 1.05], [58, 149, 1.12],
    [85, 148, 0.96], [110, 146, 1.05],
  ];
  palmPositions.forEach(([px, pz, scale], idx) => {
    const palm = createPalmTreeGroup(textures);
    palm.position.set(px, groundHeightAt(px, pz), pz);
    palm.scale.setScalar(scale);
    palm.rotation.y = idx * 1.17;
    scene.add(palm);
  });

  // 13. Street Furniture (Benches) & Destructible Street Props (Hydrants, Breakable Lamps, Supply Crates!)
  const streetLightBulbs = new THREE.MeshStandardMaterial({
    color: 0xffefc2,
    emissive: 0xffb732,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  const addDestructible = (kind: DestructibleProp['kind'], x: number, z: number, rotY = 0) => {
    const y = groundHeightAt(x, z);
    const mesh =
      kind === 'hydrant'
        ? createFireHydrant()
        : kind === 'lamp'
          ? createDestructibleLamp(streetLightBulbs)
          : createSupplyCrate(textures);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    scene.add(mesh);
    destructibles.push({
      kind,
      mesh,
      x,
      y,
      z,
      destroyed: false,
      respawnTimer: 0,
      geyserTimer: 0,
      fallVelX: 0,
      fallVelZ: 0,
    });
  };

  // Breakable Street Lamps along boulevards
  const lampCoords: Array<[number, number, number]> = [
    [-9.2, 16, 0], [9.2, 16, Math.PI],
    [-9.2, 46, 0], [9.2, 46, Math.PI],
    [-9.2, 86, 0], [9.2, 86, Math.PI],
    [-9.2, 114, 0], [9.2, 114, Math.PI],
    [-55, 20, Math.PI], [55, 20, 0],
    [-55, 86, Math.PI], [55, 86, 0],
  ];
  lampCoords.forEach(([lx, lz, rot]) => addDestructible('lamp', lx, lz, rot));

  // Fire Hydrants near corners (burst water geyser when hit or shot!)
  [
    [8.8, 8.8], [-8.8, 55.2], [8.8, 72.8], [-8.8, 119],
    [55.2, 8.8], [-55.2, 72.8], [55.2, 72.8], [8.8, -8.8],
  ].forEach(([hx, hz]) => addDestructible('hydrant', hx, hz));

  // Destructible Wooden Supply Crates (shatter & drop bonus cash!)
  [
    [12, 24], [14, 24], [-12, 26], [-12, 28],
    [16, 80], [18, 80], [-20, 116], [22, 138],
    [12, -74], [-12, -62],
  ].forEach(([cx, cz]) => addDestructible('crate', cx, cz, Math.random() * 0.5));

  // Street Benches along Downtown sidewalks & Beachfront boardwalk
  [
    [-10.4, 32, Math.PI / 2], [10.4, 32, -Math.PI / 2],
    [-10.4, 96, Math.PI / 2], [10.4, 96, -Math.PI / 2],
    [-12, 148, 0], [12, 148, 0],
  ].forEach(([bx, bz, rot]) => {
    const bench = createStreetBench(textures);
    bench.position.set(bx, groundHeightAt(bx, bz) + 0.16, bz);
    bench.rotation.y = rot;
    scene.add(bench);
  });

  // 14. Dynamic Vice City Time-of-Day + GTA VI Leonida Tropical Storm Weather & 3D Rain Streaks!
  let currentTimeOfDay: TimeOfDay = 'sunset';
  let currentWeather: WeatherMode = 'clear';
  let lightningTimer = 4.5;
  let lightningFlash = 0;

  const rainCount = 850;
  const rainPositions = new Float32Array(rainCount * 6);
  const rainSeeds = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainSeeds[i * 3] = (Math.random() - 0.5) * 140;
    rainSeeds[i * 3 + 1] = Math.random() * 58;
    rainSeeds[i * 3 + 2] = (Math.random() - 0.5) * 140;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0xa5f3fc,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
  });
  const rainMesh = new THREE.LineSegments(rainGeo, rainMat);
  rainMesh.frustumCulled = false;
  rainMesh.visible = false;
  scene.add(rainMesh);

  const syncAtmosphere = () => {
    const mode = currentTimeOfDay;
    const isStorm = currentWeather === 'storm';
    const isMist = currentWeather === 'mist';

    if (mode === 'sunset') {
      const bgHex = isStorm ? 0x283344 : isMist ? 0xc2938d : 0xd69a7c;
      scene.background = new THREE.Color(bgHex);
      scene.fog = new THREE.FogExp2(bgHex, isStorm ? 0.0038 : isMist ? 0.003 : 0.0014);
      sunOffset.set(95, 48, -58);
      sunLight.color.setHex(isStorm ? 0x94a3b8 : 0xffc688);
      sunLight.intensity = isStorm ? 0.88 : 1.78;
      hemiLight.color.setHex(isStorm ? 0x64748b : 0xb8a3b8);
      hemiLight.groundColor.setHex(0x473a34);
      hemiLight.intensity = isStorm ? 0.56 : 0.58;
      rimLight.color.setHex(0x6b9ad6);
      rimLight.intensity = isStorm ? 0.42 : 0.26;
      streetLightBulbs.emissiveIntensity = isStorm ? 1.15 : 0.65;
      viceDistrict.neonTrimMats.forEach((m) => (m.emissiveIntensity = isStorm ? 0.85 : 0.48));
      leonidaRegions.neonTrimMats.forEach((m) => (m.emissiveIntensity = isStorm ? 0.82 : 0.46));
      viceDistrict.windowEmissiveMats.forEach((m) => (m.emissiveIntensity = isStorm ? 0.42 : 0.22));
      roadMaterials.forEach((m) => {
        m.roughness = isStorm ? 0.16 : 0.82;
        m.metalness = isStorm ? 0.22 : 0.08;
        m.clearcoat = isStorm ? 0.94 : 0.0;
        m.clearcoatRoughness = isStorm ? 0.06 : 0.14;
        m.envMapIntensity = isStorm ? 1.65 : 0.72;
      });
      oceanMat.color.setHex(isStorm ? 0x0b3c50 : 0x0c627a);
      updateSkyGradient(
        isStorm ? 0x1a2230 : 0x2c4a75,
        isStorm ? 0x2a374a : 0x9a6d7b,
        bgHex,
        0xffd29d,
        !isStorm,
      );
    } else if (mode === 'day') {
      const bgHex = isStorm ? 0x3b4859 : isMist ? 0x9bc4d9 : 0x7cb9de;
      scene.background = new THREE.Color(bgHex);
      scene.fog = new THREE.FogExp2(bgHex, isStorm ? 0.0036 : isMist ? 0.0028 : 0.00095);
      sunOffset.set(62, 118, 42);
      sunLight.color.setHex(isStorm ? 0xcbd5e1 : 0xfff4e0);
      sunLight.intensity = isStorm ? 0.96 : 1.92;
      hemiLight.color.setHex(isStorm ? 0x94a3b8 : 0x9bd2f5);
      hemiLight.groundColor.setHex(0x525a4c);
      hemiLight.intensity = isStorm ? 0.58 : 0.62;
      rimLight.color.setHex(0xbcdbf5);
      rimLight.intensity = 0.22;
      streetLightBulbs.emissiveIntensity = isStorm ? 0.95 : 0.04;
      viceDistrict.neonTrimMats.forEach((m) => (m.emissiveIntensity = isStorm ? 0.72 : 0.14));
      leonidaRegions.neonTrimMats.forEach((m) => (m.emissiveIntensity = isStorm ? 0.72 : 0.14));
      viceDistrict.windowEmissiveMats.forEach((m) => (m.emissiveIntensity = isStorm ? 0.24 : 0.03));
      roadMaterials.forEach((m) => {
        m.roughness = isStorm ? 0.18 : 0.86;
        m.metalness = isStorm ? 0.2 : 0.06;
        m.clearcoat = isStorm ? 0.92 : 0.0;
        m.clearcoatRoughness = isStorm ? 0.07 : 0.14;
        m.envMapIntensity = isStorm ? 1.55 : 0.68;
      });
      oceanMat.color.setHex(isStorm ? 0x0d495e : 0x0e7391);
      updateSkyGradient(
        isStorm ? 0x243040 : 0x2569a8,
        isStorm ? 0x364457 : 0x5ca4d6,
        bgHex,
        0xfff7e6,
        !isStorm,
      );
    } else {
      const bgHex = isStorm ? 0x080e1a : isMist ? 0x11172a : 0x0b1120;
      scene.background = new THREE.Color(bgHex);
      scene.fog = new THREE.FogExp2(bgHex, isStorm ? 0.0036 : isMist ? 0.003 : 0.0017);
      sunOffset.set(-68, 92, -55);
      sunLight.color.setHex(0x7ca2d6);
      sunLight.intensity = isStorm ? 0.52 : 0.68;
      hemiLight.color.setHex(0x283559);
      hemiLight.groundColor.setHex(0x131722);
      hemiLight.intensity = 0.46;
      rimLight.color.setHex(0x5a7db8);
      rimLight.intensity = 0.28;
      streetLightBulbs.emissiveIntensity = 1.28;
      viceDistrict.neonTrimMats.forEach((m) => (m.emissiveIntensity = 0.96));
      leonidaRegions.neonTrimMats.forEach((m) => (m.emissiveIntensity = 0.92));
      viceDistrict.windowEmissiveMats.forEach((m) => (m.emissiveIntensity = 0.68));
      roadMaterials.forEach((m) => {
        m.roughness = isStorm ? 0.14 : 0.42;
        m.metalness = isStorm ? 0.26 : 0.12;
        m.clearcoat = isStorm ? 0.96 : 0.28;
        m.clearcoatRoughness = isStorm ? 0.05 : 0.14;
        m.envMapIntensity = isStorm ? 1.8 : 0.95;
      });
      oceanMat.color.setHex(0x062033);
      updateSkyGradient(0x04070f, 0x0b1428, bgHex, 0xcbd5e1, false);
    }
    sunDisc.position.copy(sunOffset).normalize().multiplyScalar(590);
    rainMesh.visible = isStorm;
    puddleGroup.visible = isStorm;
  };

  const updateSunFollow = (playerX: number, playerZ: number) => {
    skyDome.position.set(playerX, 0, playerZ);
    sunDisc.position.set(playerX, 0, playerZ).addScaledVector(sunOffset.clone().normalize(), 590);
    if (isSoftwareGl) return;
    const texel = (shadowHalf * 2) / 2048;
    const snapX = Math.round(playerX / texel) * texel;
    const snapZ = Math.round(playerZ / texel) * texel;
    sunLight.target.position.set(snapX, 0, snapZ);
    sunLight.position.set(snapX + sunOffset.x, sunOffset.y, snapZ + sunOffset.z);
  };

  const applyTimeOfDay = (mode: TimeOfDay) => {
    currentTimeOfDay = mode;
    syncAtmosphere();
  };

  const applyWeather = (mode: WeatherMode) => {
    currentWeather = mode;
    syncAtmosphere();
  };

  const updateWeather = (dt: number, playerX: number, playerZ: number) => {
    if (currentWeather !== 'storm') return;

    const attr = rainGeo.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const fallSpeed = 62 * dt;
    const windX = 11 * dt;

    for (let i = 0; i < rainCount; i++) {
      let rx = rainSeeds[i * 3] + windX;
      let ry = rainSeeds[i * 3 + 1] - fallSpeed;
      const rz = rainSeeds[i * 3 + 2];
      if (ry < 0) {
        ry = 52 + Math.random() * 8;
        rx = (Math.random() - 0.5) * 140;
      }
      if (rx > 70) rx -= 140;
      rainSeeds[i * 3] = rx;
      rainSeeds[i * 3 + 1] = ry;

      const wx = playerX + rx;
      const wz = playerZ + rz;
      const idx = i * 6;
      arr[idx] = wx;
      arr[idx + 1] = ry;
      arr[idx + 2] = wz;
      arr[idx + 3] = wx - 0.55;
      arr[idx + 4] = ry + 2.6;
      arr[idx + 5] = wz;
    }
    attr.needsUpdate = true;

    // Dramatic Leonida Tropical Lightning Flashes
    lightningTimer -= dt;
    if (lightningTimer <= 0) {
      lightningTimer = 4.2 + Math.random() * 6.5;
      lightningFlash = 1.0;
    }
    if (lightningFlash > 0) {
      lightningFlash = Math.max(0, lightningFlash - dt * 5.2);
      sunLight.intensity = 1.0 + lightningFlash * 4.2;
      hemiLight.intensity = 0.75 + lightningFlash * 1.4;
    }
  };

  const updateLodCulling = (playerX: number, playerZ: number, cullMult: number) => {
    for (const item of indianDistricts.cullGroups) {
      const limit = item.maxDist * cullMult;
      const dx = playerX - item.x;
      const dz = playerZ - item.z;
      item.group.visible = dx * dx + dz * dz <= limit * limit;
    }
  };

  const applyShadowQuality = (enabled: boolean, size: number) => {
    const canCast = enabled && !isSoftwareGl;
    sunLight.castShadow = canCast;
    if (canCast && sunLight.shadow.mapSize.width !== size) {
      sunLight.shadow.map?.dispose();
      sunLight.shadow.map = null;
      sunLight.shadow.mapSize.set(size, size);
      sunLight.shadow.needsUpdate = true;
    }
  };

  const applyMansionLevel = (level: number) => {
    fountainGroup.visible = level >= 2;
    archGroup.visible = level >= 3;
    yachtGroup.visible = level >= 3;
  };

  applyTimeOfDay('sunset');

  return {
    sunLight,
    hemiLight,
    rimLight,
    oceanMesh,
    oceanUniforms,
    poolUniforms,
    mansionGroup,
    fountainGroup,
    fountainWater,
    archGroup,
    yachtGroup,
    streetLightBulbs,
    trafficLights,
    payAndSprayPos: PAY_AND_SPRAY_POS,
    colliders,
    walls3D,
    walkableFloors,
    stairs,
    doors,
    interiors,
    interactables,
    ramps,
    destructibles,
    updateViceAnimations: (elapsed: number, dt: number) => {
      viceDistrict.updateViceAnimations(elapsed, dt);
      leonidaRegions.updateLeonidaAnimations(elapsed, dt);
      indianDistricts.updateAnimations(elapsed);
    },
    applyTimeOfDay,
    applyWeather,
    updateWeather,
    updateSunFollow,
    updateLodCulling,
    applyShadowQuality,
    applyMansionLevel,
  };
}
