import * as THREE from 'three';
import { InteractableSpot } from './interiors';
import { leonidaDrivableHeightAt } from './leonidaMap';
import { ProceduralTextureSet } from './textures';

export interface SimpleBoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
}

export const BAZAAR_POS = { x: -96, z: 22 };
export const POLICE_THANA_POS = { x: 96, z: 22 };
export const GAON_VILLAGE_POS = { x: 68, z: -138 };
export const RESIDENTIAL_EAST_POS = { x: 96, z: 98 };
export const RESIDENTIAL_WEST_POS = { x: -96, z: -34 };
export const PETROL_PUMP_POS = { x: 94, z: 45 };
export const SHOP_ROW_POS = { x: -94, z: 47 };

export interface IndianDistrictRefs {
  cullGroups: Array<{ group: THREE.Object3D; x: number; z: number; maxDist: number }>;
  updateAnimations: (elapsed: number) => void;
}

function makeSignTexture(title: string, subtitle: string, bgHex: string, borderHex: string, textHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, c.width - 16, c.height - 16);

  ctx.fillStyle = textHex;
  ctx.font = 'bold 42px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, c.width / 2, 66);

  ctx.fillStyle = borderHex;
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle, c.width / 2, 118);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createShadeTree(scale = 1, isMango = false): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4028, roughness: 0.92 });
  const leafMat1 = new THREE.MeshStandardMaterial({ color: isMango ? 0x2a6630 : 0x357238, roughness: 0.85 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: isMango ? 0x3c7d36 : 0x458540, roughness: 0.86 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * scale, 0.44 * scale, 3.8 * scale, 8), trunkMat);
  trunk.position.y = 1.9 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const puffs: Array<[number, number, number, number]> = [
    [0, 4.4, 0, 2.0],
    [-1.2, 3.8, 0.7, 1.45],
    [1.25, 3.9, -0.6, 1.5],
    [0.4, 4.9, 0.85, 1.35],
    [-0.7, 4.5, -1.0, 1.3],
  ];
  puffs.forEach(([px, py, pz, r], idx) => {
    const crown = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r * scale, 1),
      idx % 2 === 0 ? leafMat1 : leafMat2,
    );
    crown.position.set(px * scale, py * scale, pz * scale);
    crown.scale.set(1.15, 0.78, 1.12);
    crown.castShadow = true;
    g.add(crown);
  });

  if (isMango) {
    const mangoMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.14 * scale, 6, 6), mangoMat);
      fruit.position.set(Math.cos(a) * 1.45 * scale, 3.3 * scale, Math.sin(a) * 1.45 * scale);
      g.add(fruit);
    }
  }
  return g;
}

/**
 * Builds Indian-inspired modern open-world districts seamlessly integrated into the city & hills:
 * 1. Bazaar Chowk (Royal Indian Market with archway, spice/chai/textile stalls & marigold garlands)
 * 2. Sheru Nagar Police Thana (Sandstone civic police HQ with verandah, roof dome & flashing beacon)
 * 3. Modern Indian Residential Flats (Mid-rise balcony apartments with rooftop water tanks & solar heaters)
 * 4. Gaon Village & Countryside Farms (Terracotta cottages, brick water well, crop terraces & mango groves)
 */
export function buildIndianDistricts(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  colliders: SimpleBoxCollider[],
  interactables: InteractableSpot[],
): IndianDistrictRefs {
  const cullGroups: Array<{ group: THREE.Object3D; x: number; z: number; maxDist: number }> = [];

  const sandstoneMat = new THREE.MeshStandardMaterial({
    color: 0xd7a879,
    bumpMap: textures.terrainDetail,
    bumpScale: 0.03,
    roughness: 0.84,
    metalness: 0.04,
  });
  const creamPlasterMat = new THREE.MeshStandardMaterial({
    color: 0xefe6d5,
    bumpMap: textures.terrainDetail,
    bumpScale: 0.02,
    roughness: 0.86,
  });
  const khakiCivicMat = new THREE.MeshStandardMaterial({
    color: 0xc9b48a,
    bumpMap: textures.terrainDetail,
    bumpScale: 0.025,
    roughness: 0.82,
  });
  const terracottaMat = new THREE.MeshStandardMaterial({
    color: 0xa8482f,
    bumpMap: textures.terrainDetail,
    bumpScale: 0.03,
    roughness: 0.78,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.88 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x262c36, roughness: 0.48, metalness: 0.75 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e3a52,
    roughness: 0.14,
    metalness: 0.3,
    clearcoat: 0.8,
  });
  const marigoldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.7 });
  const marigoldOrangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.7 });

  // =========================================================================
  // 1. BAZAAR CHOWK — INDIAN MARKET SQUARE (-96, 22)
  // =========================================================================
  const bazaarGroup = new THREE.Group();
  const bzY = Math.max(0, leonidaDrivableHeightAt(BAZAAR_POS.x, BAZAAR_POS.z));
  bazaarGroup.position.set(BAZAAR_POS.x, bzY, BAZAAR_POS.z);

  // Paved market stone courtyard
  const plazaSlab = new THREE.Mesh(
    new THREE.BoxGeometry(34, 0.24, 34),
    new THREE.MeshStandardMaterial({ color: 0x8f8375, roughness: 0.9 }),
  );
  plazaSlab.position.y = 0.06;
  plazaSlab.receiveShadow = true;
  bazaarGroup.add(plazaSlab);

  // Iconic Indian Sandstone Market Entrance Archway (facing East toward the boulevard)
  const archGroup = new THREE.Group();
  archGroup.position.set(14.5, 0, 0);
  [-5.2, 5.2].forEach((az) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.8, 7.6, 1.8), sandstoneMat);
    pillar.position.set(0, 3.8, az);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    const chhatri = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), terracottaMat);
    chhatri.position.set(0, 7.7, az);
    archGroup.add(pillar, chhatri);
  });
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.9, 12.6), sandstoneMat);
  lintel.position.set(0, 7.2, 0);
  lintel.castShadow = true;
  const centerDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    terracottaMat,
  );
  centerDome.position.set(0, 8.1, 0);
  const bazaarSignTex = makeSignTexture('BAZAAR CHOWK', 'CHAI · SPICES · ROYAL MARKET', '#3b1510', '#f59e0b', '#fef3c7');
  const bazaarSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 1.5, 8.4),
    new THREE.MeshStandardMaterial({ map: bazaarSignTex, roughness: 0.45 }),
  );
  bazaarSign.position.set(1.12, 7.2, 0);
  archGroup.add(lintel, centerDome, bazaarSign);
  bazaarGroup.add(archGroup);

  // 4 Vibrant Indian Bazaar Stalls arranged around the courtyard
  const stalls: Array<{ x: number; z: number; rotY: number; awningHex: number; goodsHex: number }> = [
    { x: -10, z: -10, rotY: Math.PI / 4, awningHex: 0xd97706, goodsHex: 0xea580c }, // Saffron Spice Stall
    { x: -10, z: 10, rotY: (3 * Math.PI) / 4, awningHex: 0x0f766e, goodsHex: 0x16a34a }, // Fresh Produce Stall
    { x: 4, z: -11, rotY: 0, awningHex: 0xb91c1c, goodsHex: 0xfbbf24 }, // Masala Chai & Sweets Stall
    { x: 4, z: 11, rotY: Math.PI, awningHex: 0x7c3aed, goodsHex: 0xf43f8e }, // Silk Textile Stall
  ];

  stalls.forEach((st) => {
    const sg = new THREE.Group();
    sg.position.set(st.x, 0.16, st.z);
    sg.rotation.y = st.rotY;

    const counter = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.15, 2.6), woodMat);
    counter.position.set(0, 0.58, 0);
    counter.castShadow = true;
    counter.receiveShadow = true;

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(6.2, 3.2, 0.35), creamPlasterMat);
    backWall.position.set(0, 1.6, -1.25);
    backWall.castShadow = true;

    [-2.9, 2.9].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.2, 8), woodMat);
      post.position.set(px, 1.6, 1.15);
      sg.add(post);
    });

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(6.6, 0.16, 3.4),
      new THREE.MeshStandardMaterial({ color: st.awningHex, roughness: 0.82 }),
    );
    awning.position.set(0, 3.25, 0.15);
    awning.rotation.x = 0.18;
    awning.castShadow = true;

    // Goods pyramids & baskets on counter
    const goodsMat = new THREE.MeshStandardMaterial({ color: st.goodsHex, roughness: 0.72 });
    for (let k = -2; k <= 2; k++) {
      const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.34, 10), woodMat);
      basket.position.set(k * 1.05, 1.32, 0.35);
      const pile = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.42, 8), goodsMat);
      pile.position.set(k * 1.05, 1.64, 0.35);
      sg.add(basket, pile);
    }

    // Marigold garland across front awning edge
    for (let m = -2.4; m <= 2.4; m += 0.48) {
      const bead = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 6, 6),
        Math.round(m * 2) % 2 === 0 ? marigoldMat : marigoldOrangeMat,
      );
      bead.position.set(m, 2.86 - Math.cos((m / 2.4) * 1.3) * 0.25, 1.72);
      sg.add(bead);
    }

    sg.add(counter, backWall, awning);
    bazaarGroup.add(sg);

    colliders.push({
      minX: BAZAAR_POS.x + st.x - 3.2,
      maxX: BAZAAR_POS.x + st.x + 3.2,
      minZ: BAZAAR_POS.z + st.z - 2.2,
      maxZ: BAZAAR_POS.z + st.z + 2.2,
      height: 3.6,
    });
  });

  // Central decorative bazaar clock pillar
  const clockPillar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 7.2, 2.2), sandstoneMat);
  clockPillar.position.set(-2, 3.6, 0);
  clockPillar.castShadow = true;
  const clockTop = new THREE.Mesh(new THREE.ConeGeometry(1.75, 2.2, 4), terracottaMat);
  clockTop.position.set(-2, 8.2, 0);
  clockTop.rotation.y = Math.PI / 4;
  bazaarGroup.add(clockPillar, clockTop);
  colliders.push({
    minX: BAZAAR_POS.x - 3.2,
    maxX: BAZAAR_POS.x - 0.8,
    minZ: BAZAAR_POS.z - 1.2,
    maxZ: BAZAAR_POS.z + 1.2,
    height: 8.5,
  });

  scene.add(bazaarGroup);
  cullGroups.push({ group: bazaarGroup, x: BAZAAR_POS.x, z: BAZAAR_POS.z, maxDist: 230 });

  interactables.push({
    id: 'bazaar_shop',
    label: 'Bazaar Chai & Snacks (Heal + Stamina + Market Deal)',
    x: BAZAAR_POS.x + 4,
    y: bzY,
    z: BAZAAR_POS.z - 8.2,
    radius: 4.5,
  });

  // =========================================================================
  // 2. SHERU NAGAR POLICE THANA (INDIAN POLICE STATION) (96, 22)
  // =========================================================================
  const thanaGroup = new THREE.Group();
  const thY = Math.max(0, leonidaDrivableHeightAt(POLICE_THANA_POS.x, POLICE_THANA_POS.z));
  thanaGroup.position.set(POLICE_THANA_POS.x, thY, POLICE_THANA_POS.z);

  const thanaPlinth = new THREE.Mesh(new THREE.BoxGeometry(26, 0.55, 22), sandstoneMat);
  thanaPlinth.position.y = 0.275;
  thanaPlinth.receiveShadow = true;

  const thanaMain = new THREE.Mesh(new THREE.BoxGeometry(20, 9.2, 16), khakiCivicMat);
  thanaMain.position.set(1.5, 5.1, 0);
  thanaMain.castShadow = true;
  thanaMain.receiveShadow = true;

  // Civic parapet trim + Indian dome cupola
  const thanaCornice = new THREE.Mesh(new THREE.BoxGeometry(21.2, 0.7, 17.2), terracottaMat);
  thanaCornice.position.set(1.5, 9.8, 0);
  const thanaDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    creamPlasterMat,
  );
  thanaDome.position.set(1.5, 10.1, 0);

  // Pillared Front Verandah (facing West toward the road x = 64)
  const verandahRoof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.5, 14.4), sandstoneMat);
  verandahRoof.position.set(-10.2, 4.6, 0);
  verandahRoof.castShadow = true;
  for (let vz = -6; vz <= 6; vz += 3) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 4.2, 10), creamPlasterMat);
    col.position.set(-11.8, 2.6, vz);
    col.castShadow = true;
    thanaGroup.add(col);
  }

  // Windows across both floors
  for (const fy of [2.9, 7.0]) {
    for (let wz = -5.5; wz <= 5.5; wz += 3.6) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.8, 1.6), glassMat);
      win.position.set(-8.55, fy, wz);
      thanaGroup.add(win);
    }
  }

  // Police Thana Signboard & Flashing Siren Dome
  const policeSignTex = makeSignTexture('POLICE THANA', 'SHERU NAGAR HQ · DIAL 100', '#0f2347', '#ef4444', '#ffffff');
  const policeSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 1.8, 10.5),
    new THREE.MeshStandardMaterial({ map: policeSignTex, roughness: 0.35 }),
  );
  policeSign.position.set(-12.3, 5.7, 0);

  const thanaRedMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.6 });
  const thanaBlueMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x2563eb, emissiveIntensity: 0.2 });
  const sirenRed = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.55, 10), thanaRedMat);
  sirenRed.position.set(-10.2, 5.15, -2.4);
  const sirenBlue = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.55, 10), thanaBlueMat);
  sirenBlue.position.set(-10.2, 5.15, 2.4);

  // Yellow-black road barricades flanking driveway
  const barricadeMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.55 });
  [-7.5, 7.5].forEach((bz) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.0, 2.6), barricadeMat);
    bar.position.set(-14.2, 0.5, bz);
    bar.castShadow = true;
    thanaGroup.add(bar);
  });

  thanaGroup.add(thanaPlinth, thanaMain, thanaCornice, thanaDome, verandahRoof, policeSign, sirenRed, sirenBlue);
  scene.add(thanaGroup);
  cullGroups.push({ group: thanaGroup, x: POLICE_THANA_POS.x, z: POLICE_THANA_POS.z, maxDist: 240 });

  colliders.push({
    minX: POLICE_THANA_POS.x - 8.6,
    maxX: POLICE_THANA_POS.x + 11.8,
    minZ: POLICE_THANA_POS.z - 8.4,
    maxZ: POLICE_THANA_POS.z + 8.4,
    height: 11.5,
  });

  interactables.push({
    id: 'police_desk',
    label: 'Police Thana Desk (Pay ₹10,000 Bail / Check Civic Bounty)',
    x: POLICE_THANA_POS.x - 10.6,
    y: thY + 0.55,
    z: POLICE_THANA_POS.z,
    radius: 4.8,
  });

  // =========================================================================
  // 3. MODERN INDIAN RESIDENTIAL APARTMENTS (With Balconies & Rooftop Water Tanks)
  // =========================================================================
  const buildIndianApartment = (cx: number, cz: number, wallHex: number, floors: number) => {
    const apt = new THREE.Group();
    const ay = Math.max(0, leonidaDrivableHeightAt(cx, cz));
    apt.position.set(cx, ay, cz);

    const w = 18;
    const d = 14;
    const h = floors * 3.6;
    const wallMat = new THREE.MeshStandardMaterial({
      color: wallHex,
      bumpMap: textures.terrainDetail,
      bumpScale: 0.02,
      roughness: 0.82,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    apt.add(body);

    // Recessed floor balcony slabs, railings & sunshades (chhajjas)
    for (let f = 1; f < floors; f++) {
      const fy = f * 3.6;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, 0.28, d + 1.4), creamPlasterMat);
      slab.position.y = fy;
      apt.add(slab);

      const railFront = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 0.85, 0.12), darkMetalMat);
      railFront.position.set(0, fy + 0.55, d / 2 + 0.62);
      const railBack = railFront.clone();
      railBack.position.z = -(d / 2 + 0.62);
      apt.add(railFront, railBack);

      for (const wx of [-5.2, 0, 5.2]) {
        const winF = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.9, 0.18), glassMat);
        winF.position.set(wx, fy + 1.5, d / 2 + 0.05);
        const winB = winF.clone();
        winB.position.z = -(d / 2 + 0.05);
        apt.add(winF, winB);
      }
    }

    // Rooftop Parapet Wall + Overhead Cylindrical Water Tanks + Solar Water Heater
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 1.1, d + 0.4), sandstoneMat);
    parapet.position.y = h + 0.55;
    const stairHead = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.0, 4.4), creamPlasterMat);
    stairHead.position.set(0, h + 1.5, 0);
    stairHead.castShadow = true;

    const tankMat = new THREE.MeshStandardMaterial({ color: 0x1e242e, roughness: 0.48 });
    [-4.5, 4.5].forEach((tx) => {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 2.2, 12), tankMat);
      tank.position.set(tx, h + 1.6, -3.2);
      tank.castShadow = true;
      apt.add(tank);
    });

    const solarPanel = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 0.14, 2.4),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.22, metalness: 0.65 }),
    );
    solarPanel.position.set(4.5, h + 1.5, 3.2);
    solarPanel.rotation.x = 0.32;

    apt.add(parapet, stairHead, solarPanel);
    scene.add(apt);
    cullGroups.push({ group: apt, x: cx, z: cz, maxDist: 260 });

    colliders.push({
      minX: cx - w / 2 - 0.6,
      maxX: cx + w / 2 + 0.6,
      minZ: cz - d / 2 - 0.6,
      maxZ: cz + d / 2 + 0.6,
      height: h + 3.2,
    });
  };

  buildIndianApartment(RESIDENTIAL_EAST_POS.x, RESIDENTIAL_EAST_POS.z, 0xe8cfb4, 5);
  buildIndianApartment(RESIDENTIAL_WEST_POS.x, RESIDENTIAL_WEST_POS.z, 0xded3c1, 4);

  // =========================================================================
  // 4. GAON VILLAGE & COUNTRYSIDE FARMS (68, -138) — Northern Hills
  // =========================================================================
  const villageGroup = new THREE.Group();
  const vilY = Math.max(0.2, leonidaDrivableHeightAt(GAON_VILLAGE_POS.x, GAON_VILLAGE_POS.z));

  // Village Cottages with Sloped Terracotta Tile Roofs & Mud-Plaster Courtyards
  const cottageDefs: Array<{ x: number; z: number; rotY: number; wallHex: number }> = [
    { x: GAON_VILLAGE_POS.x - 14, z: GAON_VILLAGE_POS.z - 8, rotY: 0.25, wallHex: 0xeadcc5 },
    { x: GAON_VILLAGE_POS.x + 14, z: GAON_VILLAGE_POS.z - 6, rotY: -0.35, wallHex: 0xe3cfb0 },
    { x: GAON_VILLAGE_POS.x - 12, z: GAON_VILLAGE_POS.z + 12, rotY: Math.PI - 0.2, wallHex: 0xebd7bc },
    { x: GAON_VILLAGE_POS.x + 16, z: GAON_VILLAGE_POS.z + 11, rotY: Math.PI + 0.3, wallHex: 0xdfc6a4 },
  ];

  cottageDefs.forEach((cd) => {
    const cg = new THREE.Group();
    const cy = Math.max(0.2, leonidaDrivableHeightAt(cd.x, cd.z));
    cg.position.set(cd.x, cy, cd.z);
    cg.rotation.y = cd.rotY;

    const wallMat = new THREE.MeshStandardMaterial({ color: cd.wallHex, roughness: 0.92 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.45, 7.6), sandstoneMat);
    base.position.y = 0.225;
    const house = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.2, 6.2), wallMat);
    house.position.y = 2.0;
    house.castShadow = true;
    house.receiveShadow = true;

    const roof = new THREE.Mesh(new THREE.ConeGeometry(5.8, 2.4, 4), terracottaMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 4.75;
    roof.castShadow = true;

    const door = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.2, 0.2), woodMat);
    door.position.set(0, 1.5, 3.12);

    // Front wooden verandah posts
    [-2.8, 2.8].forEach((px) => {
      const vp = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.8, 8), woodMat);
      vp.position.set(px, 1.8, 3.6);
      cg.add(vp);
    });

    cg.add(base, house, roof, door);
    villageGroup.add(cg);

    colliders.push({
      minX: cd.x - 4.0,
      maxX: cd.x + 4.0,
      minZ: cd.z - 3.6,
      maxZ: cd.z + 3.6,
      height: 5.5,
    });
  });

  // Central Village Brick Water Well (Chaupal)
  const wellGroup = new THREE.Group();
  wellGroup.position.set(GAON_VILLAGE_POS.x, vilY, GAON_VILLAGE_POS.z);
  const wellWall = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.9, 1.3, 14), terracottaMat);
  wellWall.position.y = 0.65;
  wellWall.castShadow = true;
  const wellWater = new THREE.Mesh(
    new THREE.CircleGeometry(1.45, 12),
    new THREE.MeshStandardMaterial({ color: 0x0e7490, roughness: 0.18, metalness: 0.3 }),
  );
  wellWater.rotation.x = -Math.PI / 2;
  wellWater.position.y = 1.05;
  [-1.55, 1.55].forEach((px) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.8, 8), woodMat);
    p.position.set(px, 2.2, 0);
    wellGroup.add(p);
  });
  const wellRoof = new THREE.Mesh(new THREE.ConeGeometry(2.5, 1.35, 4), terracottaMat);
  wellRoof.rotation.y = Math.PI / 4;
  wellRoof.position.y = 4.1;
  const wellSignTex = makeSignTexture('GAON CHAUPAL', 'SHERU HILLS COUNTRYSIDE', '#2c4a2e', '#fbbf24', '#fef9c3');
  const wellSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 1.2, 0.18),
    new THREE.MeshStandardMaterial({ map: wellSignTex, roughness: 0.6 }),
  );
  wellSign.position.set(0, 2.6, 5.2);
  const signPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.8, 6), woodMat);
  signPostL.position.set(-1.8, 1.4, 5.2);
  const signPostR = signPostL.clone();
  signPostR.position.x = 1.8;
  wellGroup.add(wellWall, wellWater, wellRoof, wellSign, signPostL, signPostR);
  villageGroup.add(wellGroup);

  colliders.push({
    minX: GAON_VILLAGE_POS.x - 1.9,
    maxX: GAON_VILLAGE_POS.x + 1.9,
    minZ: GAON_VILLAGE_POS.z - 1.9,
    maxZ: GAON_VILLAGE_POS.z + 1.9,
    height: 4.5,
  });

  // Terraced Countryside Farmland Crop Fields (Mustard Gold & Lush Green Rows)
  const mustardMat = new THREE.MeshStandardMaterial({ color: 0xd9a826, roughness: 0.9 });
  const cropGreenMat = new THREE.MeshStandardMaterial({ color: 0x3f7d32, roughness: 0.9 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x5d4632, roughness: 0.95 });

  [
    { x: GAON_VILLAGE_POS.x + 36, z: GAON_VILLAGE_POS.z - 4, mat: mustardMat },
    { x: GAON_VILLAGE_POS.x + 36, z: GAON_VILLAGE_POS.z + 12, mat: cropGreenMat },
    { x: GAON_VILLAGE_POS.x - 32, z: GAON_VILLAGE_POS.z + 4, mat: cropGreenMat },
  ].forEach((field) => {
    const fg = new THREE.Group();
    const fy = Math.max(0.2, leonidaDrivableHeightAt(field.x, field.z));
    fg.position.set(field.x, fy, field.z);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(18, 0.25, 11), soilMat);
    soil.position.y = 0.08;
    soil.receiveShadow = true;
    fg.add(soil);
    for (let r = -4; r <= 4; r += 2) {
      const row = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.55, 0.95), field.mat);
      row.position.set(0, 0.42, r);
      fg.add(row);
    }
    villageGroup.add(fg);
  });

  // Lush Neem & Mango Shade Trees surrounding the village & bazaar
  const treeSpots: Array<[number, number, number, boolean]> = [
    [GAON_VILLAGE_POS.x - 24, GAON_VILLAGE_POS.z - 14, 1.25, true],
    [GAON_VILLAGE_POS.x + 26, GAON_VILLAGE_POS.z - 16, 1.35, false],
    [GAON_VILLAGE_POS.x + 4, GAON_VILLAGE_POS.z - 18, 1.15, true],
    [GAON_VILLAGE_POS.x - 22, GAON_VILLAGE_POS.z + 18, 1.2, false],
    [GAON_VILLAGE_POS.x + 25, GAON_VILLAGE_POS.z + 20, 1.3, true],
    [BAZAAR_POS.x - 17, BAZAAR_POS.z - 15, 1.1, false],
    [BAZAAR_POS.x - 17, BAZAAR_POS.z + 15, 1.15, true],
    [POLICE_THANA_POS.x + 14, POLICE_THANA_POS.z - 13, 1.05, false],
    [POLICE_THANA_POS.x + 14, POLICE_THANA_POS.z + 13, 1.1, false],
  ];
  treeSpots.forEach(([tx, tz, sc, isMango]) => {
    const tree = createShadeTree(sc, isMango);
    tree.position.set(tx, Math.max(0, leonidaDrivableHeightAt(tx, tz)), tz);
    villageGroup.add(tree);
  });

  scene.add(villageGroup);
  cullGroups.push({ group: villageGroup, x: GAON_VILLAGE_POS.x, z: GAON_VILLAGE_POS.z, maxDist: 280 });

  interactables.push({
    id: 'village_elder',
    label: 'Talk to Sarpanch Ji at Gaon Chaupal (Blessing + Bonus)',
    x: GAON_VILLAGE_POS.x,
    y: vilY,
    z: GAON_VILLAGE_POS.z + 3.4,
    radius: 4.8,
  });

  // =========================================================================
  // 5. SHERU PETROLEUM — INDIAN HIGHWAY PETROL PUMP (94, 45)
  // =========================================================================
  const petrolGroup = new THREE.Group();
  const ppY = Math.max(0, leonidaDrivableHeightAt(PETROL_PUMP_POS.x, PETROL_PUMP_POS.z));
  petrolGroup.position.set(PETROL_PUMP_POS.x, ppY, PETROL_PUMP_POS.z);

  const concretePadMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalk,
    color: 0xb6b2aa,
    roughness: 0.78,
    metalness: 0.06,
  });
  const canopyNavyMat = new THREE.MeshStandardMaterial({ color: 0x0f2d6b, roughness: 0.35, metalness: 0.4 });
  const canopySaffronMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.36, metalness: 0.25 });
  const canopyWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42, metalness: 0.1 });
  const pumpRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.34, metalness: 0.42 });
  const canopyGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e7,
    emissive: 0xffe4b5,
    emissiveIntensity: 1.15,
    roughness: 0.2,
  });

  // Drive-through concrete forecourt slab
  const forecourt = new THREE.Mesh(new THREE.BoxGeometry(22, 0.2, 16), concretePadMat);
  forecourt.position.y = 0.08;
  forecourt.receiveShadow = true;
  petrolGroup.add(forecourt);

  // Elevated Indian Petrol Pump Canopy (height 5.6m clearance for SUVs & cars)
  const canopyDeck = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.75, 11.0), canopyWhiteMat);
  canopyDeck.position.set(0, 5.7, 1.4);
  canopyDeck.castShadow = true;
  const fasciaTop = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.42, 11.4), canopySaffronMat);
  fasciaTop.position.set(0, 6.18, 1.4);
  const fasciaBot = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.38, 11.4), canopyNavyMat);
  fasciaBot.position.set(0, 5.5, 1.4);
  petrolGroup.add(canopyDeck, fasciaTop, fasciaBot);

  // Illuminated Canopy Fascia Brand Signs (Front facing Expressway +Z and West facing Avenue -X)
  const petrolSignTex = makeSignTexture('SHERU PETROLEUM', 'PETROL · DIESEL · FREE AIR · NITRO', '#0f2d6b', '#f97316', '#ffffff');
  const petrolSignMat = new THREE.MeshStandardMaterial({
    map: petrolSignTex,
    emissive: 0xffffff,
    emissiveMap: petrolSignTex,
    emissiveIntensity: 0.42,
    roughness: 0.35,
  });
  const frontFasciaSign = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 1.15), petrolSignMat);
  frontFasciaSign.position.set(0, 5.85, 7.16);
  const westFasciaSign = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 1.15), petrolSignMat);
  westFasciaSign.rotation.y = -Math.PI / 2;
  westFasciaSign.position.set(-9.06, 5.85, 1.4);
  petrolGroup.add(frontFasciaSign, westFasciaSign);

  // 4 Underside LED Canopy Light Panels
  [-4.4, 4.4].forEach((lx) => {
    [-1.4, 4.2].forEach((lz) => {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 1.2), canopyGlowMat);
      panel.position.set(lx, 5.28, lz);
      petrolGroup.add(panel);
    });
  });

  // 2 Fuel Dispenser Islands with 4 Canopy Columns & 4 Digital Fuel Pumps
  [-4.2, 4.2].forEach((ix) => {
    const island = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.32, 7.8), concretePadMat);
    island.position.set(ix, 0.24, 1.4);
    island.receiveShadow = true;
    petrolGroup.add(island);

    [-2.8, 2.8].forEach((pz) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 5.3, 12), canopyWhiteMat);
      col.position.set(ix, 2.85, 1.4 + pz);
      col.castShadow = true;
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.7, 12), canopySaffronMat);
      stripe.position.set(ix, 1.2, 1.4 + pz);
      petrolGroup.add(col, stripe);
    });

    // Twin Fuel Dispenser Machines on each island
    [-1.1, 1.1].forEach((dz) => {
      const pump = new THREE.Group();
      pump.position.set(ix, 0.4, 1.4 + dz);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.95, 0.68), pumpRedMat);
      body.position.y = 0.98;
      body.castShadow = true;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.45, 0.72), canopyNavyMat);
      head.position.y = 1.98;
      const screenMat = new THREE.MeshStandardMaterial({
        color: 0x052e16,
        emissive: 0x22c55e,
        emissiveIntensity: 0.75,
      });
      const screenF = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.32), screenMat);
      screenF.position.set(0, 1.42, 0.35);
      const screenB = screenF.clone();
      screenB.rotation.y = Math.PI;
      screenB.position.z = -0.35;
      const hose = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 6, 12, Math.PI), darkMetalMat);
      hose.position.set(0.5, 1.1, 0);
      hose.rotation.z = -Math.PI / 2;
      pump.add(body, head, screenF, screenB, hose);
      petrolGroup.add(pump);
    });

    colliders.push({
      minX: PETROL_PUMP_POS.x + ix - 0.9,
      maxX: PETROL_PUMP_POS.x + ix + 0.9,
      minZ: PETROL_PUMP_POS.z + 1.4 - 3.9,
      maxZ: PETROL_PUMP_POS.z + 1.4 + 3.9,
      height: 5.8,
    });
  });

  // Back Convenience Office ("SHERU EXPRESS MART & AIR/NITRO")
  const officeBody = new THREE.Mesh(new THREE.BoxGeometry(13.0, 4.0, 4.4), creamPlasterMat);
  officeBody.position.set(0, 2.1, -5.8);
  officeBody.castShadow = true;
  officeBody.receiveShadow = true;
  const officeTrim = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.5, 4.8), canopySaffronMat);
  officeTrim.position.set(0, 4.15, -5.8);
  const officeGlass = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.3, 0.16), glassMat);
  officeGlass.position.set(0, 1.75, -3.55);
  petrolGroup.add(officeBody, officeTrim, officeGlass);

  colliders.push({
    minX: PETROL_PUMP_POS.x - 6.7,
    maxX: PETROL_PUMP_POS.x + 6.7,
    minZ: PETROL_PUMP_POS.z - 8.2,
    maxZ: PETROL_PUMP_POS.z - 3.5,
    height: 4.5,
  });

  // Tall Roadside Price Totem Pylon (PETROL ₹96.72 / DIESEL ₹89.62)
  const totemTex = makeSignTexture('PETROL ₹96.72', 'DIESEL ₹89.62 · CNG ₹76.50', '#0a1f44', '#22c55e', '#facc15');
  const totemPost = new THREE.Mesh(new THREE.BoxGeometry(0.42, 7.6, 0.42), canopyNavyMat);
  totemPost.position.set(-9.8, 3.8, 6.4);
  totemPost.castShadow = true;
  const totemBoard = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 2.2, 0.36),
    new THREE.MeshStandardMaterial({
      map: totemTex,
      emissive: 0xffffff,
      emissiveMap: totemTex,
      emissiveIntensity: 0.48,
      roughness: 0.35,
    }),
  );
  totemBoard.position.set(-9.8, 6.2, 6.4);
  petrolGroup.add(totemPost, totemBoard);

  // Glowing refuel ring in center drive-through lane
  const refuelRing = new THREE.Mesh(
    new THREE.RingGeometry(1.5, 1.95, 24),
    new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide }),
  );
  refuelRing.rotation.x = -Math.PI / 2;
  refuelRing.position.set(0, 0.22, 1.4);
  petrolGroup.add(refuelRing);

  scene.add(petrolGroup);
  cullGroups.push({ group: petrolGroup, x: PETROL_PUMP_POS.x, z: PETROL_PUMP_POS.z, maxDist: 260 });

  interactables.push({
    id: 'petrol_pump',
    label: 'Sheru Petroleum (Full Fuel + Nitro + Repair & Refresh)',
    x: PETROL_PUMP_POS.x,
    y: ppY + 0.2,
    z: PETROL_PUMP_POS.z + 1.4,
    radius: 5.5,
  });

  // =========================================================================
  // 6. INDIAN ROADSIDE SHOP ROW — KIRANA, BAKERY, CHAI TAPRI & AUTO SPARES (-94, 47)
  // =========================================================================
  const shopRowGroup = new THREE.Group();
  const srY = Math.max(0, leonidaDrivableHeightAt(SHOP_ROW_POS.x, SHOP_ROW_POS.z));
  shopRowGroup.position.set(SHOP_ROW_POS.x, srY, SHOP_ROW_POS.z);

  const shopPlinth = new THREE.Mesh(new THREE.BoxGeometry(27, 0.3, 10.5), concretePadMat);
  shopPlinth.position.y = 0.15;
  shopPlinth.receiveShadow = true;
  shopRowGroup.add(shopPlinth);

  const shopDefs: Array<{
    dx: number;
    title: string;
    sub: string;
    wallHex: number;
    awningHex: number;
    signBg: string;
    signAccent: string;
  }> = [
    { dx: -9.6, title: 'SHARMA KIRANA', sub: 'GROCERIES · ATTA · MASALE', wallHex: 0xf3e4c8, awningHex: 0x0f766e, signBg: '#134e4a', signAccent: '#fbbf24' },
    { dx: -3.2, title: 'BOMBAY BAKERY', sub: 'FRESH PAV · BISCUITS · CAKE', wallHex: 0xf5d7d0, awningHex: 0xb91c1c, signBg: '#7f1d1d', signAccent: '#fde047' },
    { dx: 3.2, title: 'CHAI TAPRI', sub: 'KULHAD CHAI · SAMOSA · BUN MASKA', wallHex: 0xf2dfc0, awningHex: 0xd97706, signBg: '#78350f', signAccent: '#fef08a' },
    { dx: 9.6, title: 'ROYAL AUTO SPARES', sub: 'BIKE PARTS · TYRES · ENGINE OIL', wallHex: 0xdbe4ef, awningHex: 0x1d4ed8, signBg: '#1e3a8a', signAccent: '#38bdf8' },
  ];

  const shutterMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55, metalness: 0.55 });
  const warmTubeMat = new THREE.MeshStandardMaterial({
    color: 0xfff7d6,
    emissive: 0xffd166,
    emissiveIntensity: 1.0,
  });

  shopDefs.forEach((sd) => {
    const unit = new THREE.Group();
    unit.position.set(sd.dx, 0.3, 0);

    const wallMat = new THREE.MeshStandardMaterial({
      color: sd.wallHex,
      bumpMap: textures.terrainDetail,
      bumpScale: 0.02,
      roughness: 0.85,
    });
    const box = new THREE.Mesh(new THREE.BoxGeometry(6.1, 4.4, 7.6), wallMat);
    box.position.y = 2.2;
    box.castShadow = true;
    box.receiveShadow = true;

    const parapet = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.75, 7.8), sandstoneMat);
    parapet.position.y = 4.75;

    // Half-open shop shutter & warm storefront interior window facing South (+Z toward z = 64 highway)
    const shutterTop = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.0, 0.16), shutterMat);
    shutterTop.position.set(0, 2.75, 3.82);
    const shopWindow = new THREE.Mesh(new THREE.BoxGeometry(4.3, 1.9, 0.12), glassMat);
    shopWindow.position.set(0, 1.3, 3.78);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.9, 0.85), woodMat);
    counter.position.set(0, 0.45, 4.25);

    // Sloped corrugated storefront awning + warm fluorescent tube light
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(6.0, 0.14, 2.2),
      new THREE.MeshStandardMaterial({ color: sd.awningHex, roughness: 0.72 }),
    );
    awning.position.set(0, 3.35, 4.7);
    awning.rotation.x = 0.22;
    awning.castShadow = true;

    const tube = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.1, 0.12), warmTubeMat);
    tube.position.set(0, 3.15, 4.05);

    const sTex = makeSignTexture(sd.title, sd.sub, sd.signBg, sd.signAccent, '#ffffff');
    const sBoard = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 1.15, 0.22),
      new THREE.MeshStandardMaterial({
        map: sTex,
        emissive: 0xffffff,
        emissiveMap: sTex,
        emissiveIntensity: 0.28,
        roughness: 0.45,
      }),
    );
    sBoard.position.set(0, 4.18, 3.92);

    unit.add(box, parapet, shutterTop, shopWindow, counter, awning, tube, sBoard);
    shopRowGroup.add(unit);
  });

  // Shade tree flanking the shop row
  const shopTree = createShadeTree(1.12, false);
  shopTree.position.set(-15.2, 0, 2.2);
  shopRowGroup.add(shopTree);

  scene.add(shopRowGroup);
  cullGroups.push({ group: shopRowGroup, x: SHOP_ROW_POS.x, z: SHOP_ROW_POS.z, maxDist: 250 });

  colliders.push({
    minX: SHOP_ROW_POS.x - 13.0,
    maxX: SHOP_ROW_POS.x + 13.0,
    minZ: SHOP_ROW_POS.z - 4.2,
    maxZ: SHOP_ROW_POS.z + 4.4,
    height: 5.4,
  });

  // =========================================================================
  // 7. NATIONAL HIGHWAY OVERHEAD GANTRIES (NH-48 / SHERU EXPRESSWAY SIGNAGE)
  // =========================================================================
  const gantrySteelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.38, metalness: 0.78 });
  const buildHighwayGantry = (gx: number, gz: number, rotY: number, title: string, subtitle: string) => {
    const gg = new THREE.Group();
    const gy = Math.max(0, leonidaDrivableHeightAt(gx, gz));
    gg.position.set(gx, gy, gz);
    gg.rotation.y = rotY;

    // Two roadside truss legs safely on the outer sidewalks (±8.4m from road center)
    [-8.4, 8.4].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 8.2, 10), gantrySteelMat);
      leg.position.set(lx, 4.1, 0);
      leg.castShadow = true;
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.7, 0.95), concretePadMat);
      plinth.position.set(lx, 0.35, 0);
      gg.add(leg, plinth);
    });

    // Overhead double truss beam (7.4m road clearance)
    const beamTop = new THREE.Mesh(new THREE.BoxGeometry(17.6, 0.32, 0.42), gantrySteelMat);
    beamTop.position.set(0, 8.05, 0);
    const beamBot = new THREE.Mesh(new THREE.BoxGeometry(17.6, 0.28, 0.42), gantrySteelMat);
    beamBot.position.set(0, 7.25, 0);
    gg.add(beamTop, beamBot);

    const gTex = makeSignTexture(title, subtitle, '#0b5e36', '#ffffff', '#ffffff');
    const gBoardMat = new THREE.MeshStandardMaterial({
      map: gTex,
      emissive: 0xffffff,
      emissiveMap: gTex,
      emissiveIntensity: 0.22,
      roughness: 0.42,
    });
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(10.8, 2.25, 0.26), gBoardMat);
    signBoard.position.set(0, 7.75, 0);
    gg.add(signBoard);

    scene.add(gg);
    cullGroups.push({ group: gg, x: gx, z: gz, maxDist: 280 });
  };

  buildHighwayGantry(0, -14, 0, 'NH-48 · SHERU NAGAR', '↑ ROYAL HILL & GAON VILLAGE  ·  ↓ DOWNTOWN & BEACH');
  buildHighwayGantry(0, 84, 0, 'OCEAN DRIVE · KEYS HWY', '↑ DOWNTOWN  ·  ↓ MALIBU CLUB & LEONIDA KEYS');
  buildHighwayGantry(-46, 64, Math.PI / 2, 'WEST EXPRESSWAY', '← BAZAAR CHOWK & AIRPORT  ·  → DOWNTOWN');
  buildHighwayGantry(46, 64, Math.PI / 2, 'EAST EXPRESSWAY', '← SHERU PETROLEUM & THANA  ·  → PORT MARINA');

  const updateAnimations = (elapsed: number) => {
    const flash = Math.floor(elapsed * 5.5) % 2 === 0;
    thanaRedMat.emissiveIntensity = flash ? 1.8 : 0.15;
    thanaBlueMat.emissiveIntensity = flash ? 0.15 : 1.8;
    const pulse = 0.85 + Math.sin(elapsed * 3.4) * 0.2;
    refuelRing.scale.setScalar(pulse);
  };

  return { cullGroups, updateAnimations };
}
