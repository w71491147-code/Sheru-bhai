import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  OUTFITS,
  OutfitId,
  PAINT_COLORS,
  PaintColorId,
  PROTAGONISTS,
  ProtagonistId,
  RIM_STYLES,
  RimStyleId,
  UNDERGLOW_COLORS,
  UnderglowId,
  VehicleType,
  WeaponId,
} from './types';
import { ProceduralTextureSet } from './textures';

export interface SheruCharacterRig {
  group: THREE.Group;
  bodyRoot: THREE.Group;
  torsoGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  headGroup: THREE.Group;
  tail: THREE.Mesh;
  crown: THREE.Group;
  weaponMeshes: Record<Exclude<WeaponId, 'fists'>, THREE.Group>;
  muzzleFlash: THREE.Mesh;
  jacketMat: THREE.MeshStandardMaterial;
  pantsMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  shadowPlane: THREE.Mesh;
  applyOutfit: (outfitId: OutfitId, hasCrown: boolean) => void;
  applyProtagonist: (protagonistId: ProtagonistId, outfitId: OutfitId, hasCrown: boolean) => void;
  setActiveWeapon: (weaponId: WeaponId) => void;
}

export interface NpcCharacterRig {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  hpBar?: THREE.Mesh;
}

export type GltfLocomotionState = 'idle' | 'walk' | 'run' | 'sprint' | 'jump';

export interface CustomGltfActor {
  root: THREE.Group;
  mixer: THREE.AnimationMixer;
  actions: Partial<Record<GltfLocomotionState, THREE.AnimationAction>>;
  currentState: GltfLocomotionState | null;
  hasAnimations: boolean;
  update: (dt: number, state: GltfLocomotionState) => void;
  dispose: () => void;
}

/**
 * Real GLB/GLTF 3D humanoid loader pipeline for Sketchfab / Mixamo / ReadyPlayerMe / Blender `.glb` models.
 * Auto-scales the model to realistic 1.82m human height, grounds feet at y=0, enables shadows,
 * binds AnimationMixer clips when present, and falls back to smooth procedural locomotion for static meshes.
 */
export async function loadCustomGltfCharacter(url: string): Promise<CustomGltfActor> {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(url);
  const model = gltf.scene;
  model.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });

  // Normalize height to 1.82m and ground feet cleanly on y = 0
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const scale = size.y > 0.05 ? 1.82 / size.y : 1;
  model.scale.setScalar(scale);

  const scaledBox = new THREE.Box3().setFromObject(model);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);
  model.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);

  const motionPivot = new THREE.Group();
  motionPivot.add(model);

  const root = new THREE.Group();
  root.add(motionPivot);

  const mixer = new THREE.AnimationMixer(model);
  const actions: Partial<Record<GltfLocomotionState, THREE.AnimationAction>> = {};
  const clips = gltf.animations ?? [];
  const hasAnimations = clips.length > 0;
  const findClip = (patterns: RegExp[]) =>
    clips.find((c) => patterns.some((re) => re.test(c.name)));

  const idleClip = findClip([/idle/i, /stand/i, /breath/i]) ?? clips[0];
  const walkClip = findClip([/walk/i, /jog/i]) ?? idleClip;
  const runClip = findClip([/run/i, /sprint/i]) ?? walkClip;
  const sprintClip = findClip([/sprint/i, /fast/i, /run/i]) ?? runClip;
  const jumpClip = findClip([/jump/i, /air/i, /fall/i]) ?? runClip;

  if (idleClip) actions.idle = mixer.clipAction(idleClip);
  if (walkClip) actions.walk = mixer.clipAction(walkClip);
  if (runClip) actions.run = mixer.clipAction(runClip);
  if (sprintClip) actions.sprint = mixer.clipAction(sprintClip);
  if (jumpClip) actions.jump = mixer.clipAction(jumpClip);

  let currentState: GltfLocomotionState | null = null;
  if (actions.idle) {
    actions.idle.play();
    currentState = 'idle';
  }

  let procPhase = 0;

  return {
    root,
    mixer,
    actions,
    currentState,
    hasAnimations,
    update(dt: number, state: GltfLocomotionState) {
      if (hasAnimations) {
        if (state !== currentState) {
          const nextAction = actions[state] ?? actions.idle;
          const prevAction = currentState ? actions[currentState] : undefined;
          if (nextAction && nextAction !== prevAction) {
            nextAction.reset();
            nextAction.setEffectiveTimeScale(state === 'sprint' && sprintClip === runClip ? 1.28 : 1.0);
            nextAction.setEffectiveWeight(1);
            nextAction.play();
            if (prevAction) {
              prevAction.crossFadeTo(nextAction, 0.18, true);
            }
          }
          currentState = state;
        }
        mixer.update(dt);
      } else {
        // Smooth procedural locomotion for static/unrigged Sketchfab GLB models (animationCount: 0)
        currentState = state;
        const speed = state === 'sprint' ? 14 : state === 'run' ? 10 : state === 'walk' ? 6.5 : 2.1;
        procPhase += dt * speed;
        const targetBob =
          state === 'sprint'
            ? Math.abs(Math.sin(procPhase)) * 0.095
            : state === 'run'
              ? Math.abs(Math.sin(procPhase)) * 0.068
              : state === 'walk'
                ? Math.abs(Math.sin(procPhase)) * 0.04
                : state === 'jump'
                  ? 0.05
                  : Math.sin(procPhase) * 0.012;
        const targetPitch =
          state === 'sprint'
            ? 0.14
            : state === 'run'
              ? 0.09
              : state === 'walk'
                ? 0.04
                : state === 'jump'
                  ? -0.08
                  : 0;
        const targetRoll =
          state === 'sprint' || state === 'run' || state === 'walk'
            ? Math.sin(procPhase) * (state === 'sprint' ? 0.05 : 0.03)
            : 0;
        motionPivot.position.y = THREE.MathUtils.damp(motionPivot.position.y, targetBob, 14, dt);
        motionPivot.rotation.x = THREE.MathUtils.damp(motionPivot.rotation.x, targetPitch, 10, dt);
        motionPivot.rotation.z = THREE.MathUtils.damp(motionPivot.rotation.z, targetRoll, 10, dt);
      }
    },
    dispose() {
      mixer.stopAllAction();
      const disposedTextures = new Set<THREE.Texture>();
      model.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => {
            if (!m) return;
            for (const val of Object.values(m)) {
              if (val && (val as THREE.Texture).isTexture && !disposedTextures.has(val as THREE.Texture)) {
                disposedTextures.add(val as THREE.Texture);
                (val as THREE.Texture).dispose();
              }
            }
            m.dispose?.();
          });
        }
      });
    },
  };
}

export interface VehicleRig {
  id: string;
  name: string;
  type: VehicleType;
  group: THREE.Group;
  leanGroup: THREE.Group;
  bodyMaterials: THREE.MeshPhysicalMaterial[];
  rimMaterials: THREE.MeshStandardMaterial[];
  hubMaterials: THREE.MeshStandardMaterial[];
  wheels: THREE.Object3D[];
  frontWheelPivots: THREE.Object3D[];
  mainRotor?: THREE.Object3D;
  tailRotor?: THREE.Object3D;
  nitroFlames: THREE.Mesh[];
  exhaustOffsets: THREE.Vector3[];
  driverFigure?: THREE.Group;
  underglowMesh?: THREE.Mesh;
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
  shadowPlane: THREE.Mesh;
  applyPaint: (paintId: PaintColorId) => void;
  applyUnderglow: (underglowId: UnderglowId) => void;
  applyRimStyle: (rimId: RimStyleId) => void;
  setDriverVisible: (visible: boolean) => void;
  setBraking: (braking: boolean) => void;
}

export interface PoliceCarRig {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  bodyMat: THREE.MeshPhysicalMaterial;
  redBeaconMat: THREE.MeshStandardMaterial;
  blueBeaconMat: THREE.MeshStandardMaterial;
  shadowPlane: THREE.Mesh;
}

function makeContactShadow(tex: THREE.CanvasTexture, width: number, depth: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width, depth);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.03;
  return mesh;
}

/**
 * Helper to create an extruded aerodynamic vehicle hull along the car's side profile (Z-Y plane extruded across X width).
 */
function createExtrudedProfile(
  points: Array<[number, number]>,
  width: number,
  bevelSize = 0.14,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width - bevelSize * 2,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 3,
    curveSegments: 8,
  });
  // Rotate so shape X maps to +Z (forward), shape Y maps to +Y (up), and extrusion depth centers on X
  geo.rotateY(-Math.PI / 2);
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const centerX = (bb.min.x + bb.max.x) / 2;
  geo.translate(-centerX, 0, 0);
  return geo;
}

/**
 * Compact realistic seated humanoid Sheru Bhai driver visible through transparent vehicle windshields.
 */
function createSeatedDriver(xPos: number, yPos: number, zPos: number): THREE.Group {
  const driver = new THREE.Group();
  driver.position.set(xPos, yPos, zPos);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc98f63, roughness: 0.62, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x161413, roughness: 0.78 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e6, roughness: 0.55 });
  const shadesMat = new THREE.MeshPhysicalMaterial({ color: 0x070a10, roughness: 0.08, metalness: 0.9, clearcoat: 1 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf5b82e, metalness: 0.92, roughness: 0.18 });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.48, 12), shirtMat);
  torso.position.y = 0.24;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.075, 0.1, 10), skinMat);
  neck.position.set(0, 0.5, 0.02);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 12), skinMat);
  head.scale.set(0.92, 1.12, 0.98);
  head.position.set(0, 0.65, 0.05);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.162, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hair.position.set(0, 0.68, 0.03);
  hair.scale.set(0.98, 1.02, 1.05);
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.45), hairMat);
  beard.position.set(0, 0.61, 0.075);
  const shades = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.065, 0.045), shadesMat);
  shades.position.set(0, 0.67, 0.185);
  const chain = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.016, 6, 14), goldMat);
  chain.position.set(0, 0.43, 0.09);
  chain.rotation.x = Math.PI * 0.42;

  [-0.21, 0.21].forEach((ax) => {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.046, 0.42, 10), shirtMat);
    arm.position.set(ax, 0.37, 0.22);
    arm.rotation.x = Math.PI / 2 - 0.16;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), skinMat);
    hand.position.set(ax, 0.4, 0.41);
    driver.add(arm, hand);
  });

  driver.add(torso, neck, head, hair, beard, shades, chain);
  driver.visible = false;
  return driver;
}

/**
 * Anatomically proportioned, articulated 3D humanoid hero rig for SHERU BHAI (plus Lucia & Jason modes).
 * Features sculpted facial structure (jawline, cheekbones, nose, brow, eyes, ears, styled dark hair & trimmed beard),
 * tailored layered Indian sherwani-jacket, gold chain & wristwatch, articulated elbows/knees, and 3D weapons.
 */
export function createSheruCharacter(textures: ProceduralTextureSet): SheruCharacterRig {
  const group = new THREE.Group();
  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xc98f63,
    bumpMap: textures.terrainDetail,
    bumpScale: 0.006,
    roughness: 0.56,
    metalness: 0.02,
    clearcoat: 0.08,
    clearcoatRoughness: 0.48,
    sheen: 0.22,
    sheenColor: new THREE.Color(0xffd7b5),
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x161413,
    bumpMap: textures.terrainDetail,
    bumpScale: 0.025,
    roughness: 0.78,
    metalness: 0.06,
  });
  const beardMat = new THREE.MeshStandardMaterial({
    color: 0x1b1715,
    roughness: 0.85,
    metalness: 0.04,
  });
  const innerShirtMat = new THREE.MeshStandardMaterial({
    color: 0x151821,
    roughness: 0.75,
    metalness: 0.02,
  });
  const jacketMat = new THREE.MeshStandardMaterial({
    color: 0xf0ebe1,
    bumpMap: textures.terrainDetail,
    bumpScale: 0.018,
    roughness: 0.64,
    metalness: 0.06,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x1b202b,
    bumpMap: textures.terrainDetail,
    bumpScale: 0.018,
    roughness: 0.82,
    metalness: 0.03,
  });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xd9a126, roughness: 0.28, metalness: 0.82 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe8b52c, roughness: 0.18, metalness: 0.94 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x2a1c15, roughness: 0.42, metalness: 0.12 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.86, metalness: 0.02 });
  const shadesMat = new THREE.MeshPhysicalMaterial({
    color: 0x070a12,
    roughness: 0.06,
    metalness: 0.92,
    clearcoat: 1.0,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f2ee, roughness: 0.35 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x2a1b12, roughness: 0.2 });

  const shadowPlane = makeContactShadow(textures.contactShadow, 1.35, 1.35);
  group.add(shadowPlane);

  // Articulated legs (Hip -> Thigh -> Knee Pivot -> Calf -> Ankle/Boot)
  const buildLeg = (xOffset: number): { leg: THREE.Group; knee: THREE.Group } => {
    const leg = new THREE.Group();
    leg.position.set(xOffset, 0.98, 0);

    const hipCap = new THREE.Mesh(new THREE.SphereGeometry(0.118, 12, 10), pantsMat);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.095, 0.44, 12), pantsMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;

    const knee = new THREE.Group();
    knee.position.set(0, -0.44, 0);
    const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.092, 10, 10), pantsMat);
    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.072, 0.42, 12), pantsMat);
    calf.position.y = -0.21;
    calf.castShadow = true;

    // Sculpted leather street boot
    const bootAnkle = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.084, 0.12, 10), bootMat);
    bootAnkle.position.set(0, -0.44, 0.01);
    const bootFoot = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.095, 0.31), bootMat);
    bootFoot.position.set(0, -0.49, 0.075);
    bootFoot.castShadow = true;
    const bootToe = new THREE.Mesh(new THREE.SphereGeometry(0.074, 10, 8), bootMat);
    bootToe.scale.set(1.02, 0.65, 1.1);
    bootToe.position.set(0, -0.5, 0.21);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.036, 0.34), soleMat);
    sole.position.set(0, -0.535, 0.085);

    knee.add(kneeJoint, calf, bootAnkle, bootFoot, bootToe, sole);
    leg.add(hipCap, thigh, knee);
    return { leg, knee };
  };

  const leftLegParts = buildLeg(-0.145);
  const rightLegParts = buildLeg(0.145);
  const leftLeg = leftLegParts.leg;
  const rightLeg = rightLegParts.leg;
  const leftKnee = leftLegParts.knee;
  const rightKnee = rightLegParts.knee;
  bodyRoot.add(leftLeg, rightLeg);

  // Pelvis + Athletic Sculpted Torso (layered kurta/jacket over dark inner tee)
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.23, 0.16, 14), pantsMat);
  pelvis.position.set(0, 0.96, 0);
  pelvis.scale.set(1.08, 1, 0.72);
  bodyRoot.add(pelvis);

  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 1.02, 0);
  bodyRoot.add(torsoGroup);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.225, 0.64, 16), jacketMat);
  chest.position.y = 0.34;
  chest.scale.set(1.16, 1, 0.68);
  chest.castShadow = true;
  torsoGroup.add(chest);

  // Tailored kurta/jacket hem flare
  const coatHem = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.265, 0.22, 14), jacketMat);
  coatHem.position.set(0, -0.04, -0.01);
  coatHem.scale.set(1.12, 1, 0.72);
  torsoGroup.add(coatHem);

  // Open jacket V-neck inner shirt + structured collar & gold trim lapels
  const innerV = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 0.06), innerShirtMat);
  innerV.position.set(0, 0.42, 0.18);
  const collarBack = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.16, 0.1, 14, 1, true, Math.PI * 0.2, Math.PI * 1.6), jacketMat);
  collarBack.position.set(0, 0.66, -0.01);
  collarBack.rotation.y = Math.PI;
  const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.48, 0.06), accentMat);
  lapelL.position.set(-0.11, 0.42, 0.195);
  lapelL.rotation.z = -0.11;
  const lapelR = lapelL.clone();
  lapelR.position.x = 0.11;
  lapelR.rotation.z = 0.11;
  torsoGroup.add(innerV, collarBack, lapelL, lapelR);

  // Leather belt with golden Sheru buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.242, 0.248, 0.08, 14), bootMat);
  belt.position.y = 0.04;
  belt.scale.set(1.13, 1, 0.73);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.085, 0.045), goldMat);
  buckle.position.set(0, 0.04, 0.19);
  torsoGroup.add(belt, buckle);

  // Signature 24K Indian Gold Chain & Lion Medallion
  const chain1 = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.017, 8, 22), goldMat);
  chain1.position.set(0, 0.56, 0.11);
  chain1.rotation.x = Math.PI * 0.42;
  const medallion = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.022, 16), goldMat);
  medallion.rotation.x = Math.PI / 2;
  medallion.position.set(0, 0.42, 0.22);
  torsoGroup.add(chain1, medallion);

  // Articulated Arms (Shoulder -> Upper Arm -> Elbow Pivot -> Forearm -> Sculpted Hand)
  const buildArm = (xOffset: number, hasWatch: boolean): { arm: THREE.Group; elbow: THREE.Group } => {
    const arm = new THREE.Group();
    arm.position.set(xOffset, 0.6, 0);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), jacketMat);
    shoulder.castShadow = true;
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.078, 0.3, 12), jacketMat);
    upperArm.position.y = -0.15;
    upperArm.castShadow = true;

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.3, 0);
    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.074, 10, 10), jacketMat);
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.058, 0.28, 12), jacketMat);
    forearm.position.y = -0.14;
    forearm.castShadow = true;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.04, 10), accentMat);
    cuff.position.y = -0.27;
    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.046, 0.05, 8), skinMat);
    wrist.position.y = -0.31;
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.11, 0.095), skinMat);
    hand.position.set(0, -0.37, 0.01);
    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.055, 0.035), skinMat);
    thumb.position.set(xOffset < 0 ? 0.042 : -0.042, -0.35, 0.04);

    elbow.add(elbowJoint, forearm, cuff, wrist, hand, thumb);
    if (hasWatch) {
      const watch = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.042, 14), goldMat);
      watch.position.y = -0.3;
      elbow.add(watch);
    }
    arm.add(shoulder, upperArm, elbow);
    return { arm, elbow };
  };

  const leftArmParts = buildArm(-0.37, true);
  const rightArmParts = buildArm(0.37, false);
  const leftArm = leftArmParts.arm;
  const rightArm = rightArmParts.arm;
  const leftElbow = leftArmParts.elbow;
  const rightElbow = rightArmParts.elbow;
  torsoGroup.add(leftArm, rightArm);

  // ---- EQUIPPED 3D WEAPON MODELS MOUNTED ON RIGHT FOREARM/HAND ----
  const gunMetal = new THREE.MeshStandardMaterial({ color: 0x1e242e, roughness: 0.32, metalness: 0.86 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.62, metalness: 0.05 });
  const oliveMat = new THREE.MeshStandardMaterial({ color: 0x3b4d32, roughness: 0.55, metalness: 0.25 });

  // 1. Baseball Bat
  const batGroup = new THREE.Group();
  batGroup.position.set(0, -0.38, 0.06);
  batGroup.rotation.x = Math.PI / 2 - 0.35;
  const batShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.022, 0.96, 10), woodMat);
  batShaft.position.y = 0.42;
  const batGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.26, 8), gunMetal);
  batGrip.position.y = 0.04;
  batGroup.add(batShaft, batGrip);
  batGroup.visible = false;

  // 2. 9mm Pistol
  const pistolGroup = new THREE.Group();
  pistolGroup.position.set(0, -0.37, 0.14);
  const pSlide = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.092, 0.32), gunMetal);
  pSlide.position.set(0, 0.05, 0.1);
  const pGrip = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.16, 0.088), gunMetal);
  pGrip.position.set(0, -0.045, 0);
  pGrip.rotation.x = -0.22;
  pistolGroup.add(pSlide, pGrip);
  pistolGroup.visible = false;

  // 3. Assault Rifle
  const rifleGroup = new THREE.Group();
  rifleGroup.position.set(0, -0.35, 0.18);
  const rBody = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.125, 0.64), gunMetal);
  rBody.position.set(0, 0.03, 0.2);
  const rBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 8), gunMetal);
  rBarrel.rotation.x = Math.PI / 2;
  rBarrel.position.set(0, 0.055, 0.68);
  const rMag = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.22, 0.1), gunMetal);
  rMag.position.set(0, -0.11, 0.26);
  rMag.rotation.x = 0.22;
  const rStock = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.26), woodMat);
  rStock.position.set(0, 0.01, -0.2);
  rifleGroup.add(rBody, rBarrel, rMag, rStock);
  rifleGroup.visible = false;

  // 4. RPG-7 Rocket Launcher
  const rpgGroup = new THREE.Group();
  rpgGroup.position.set(0.04, -0.32, 0.1);
  const rpgTube = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 1.28, 12), oliveMat);
  rpgTube.rotation.x = Math.PI / 2;
  rpgTube.position.set(0, 0.07, 0.16);
  const rpgWarhead = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.36, 10), oliveMat);
  rpgWarhead.rotation.x = Math.PI / 2;
  rpgWarhead.position.set(0, 0.07, 0.94);
  const rpgBell = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.2, 10), gunMetal);
  rpgBell.rotation.x = -Math.PI / 2;
  rpgBell.position.set(0, 0.07, -0.48);
  rpgGroup.add(rpgTube, rpgWarhead, rpgBell);
  rpgGroup.visible = false;

  // Glowing Muzzle Flash
  const muzzleFlash = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.44, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.92 }),
  );
  muzzleFlash.rotation.x = Math.PI / 2;
  muzzleFlash.position.set(0, -0.32, 1.05);
  muzzleFlash.visible = false;

  rightElbow.add(batGroup, pistolGroup, rifleGroup, rpgGroup, muzzleFlash);

  const weaponMeshes: Record<Exclude<WeaponId, 'fists'>, THREE.Group> = {
    bat: batGroup,
    pistol: pistolGroup,
    rifle: rifleGroup,
    rpg: rpgGroup,
  };

  // Hidden dummy tail mesh for backward interface compatibility (realistic human Sheru has no tail)
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), skinMat);
  tail.visible = false;
  torsoGroup.add(tail);

  // ---- SCULPTED HUMAN HEAD, NECK, FACE, HAIR & BEARD ----
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.095, 0.16, 12), skinMat);
  neck.position.set(0, 0.72, 0.01);
  torsoGroup.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.92, 0.02);
  torsoGroup.add(headGroup);

  // Cranium + sculpted lower jaw for lifelike human proportions
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.182, 18, 16), skinMat);
  cranium.scale.set(0.92, 1.12, 1.0);
  cranium.position.set(0, 0.03, 0);
  cranium.castShadow = true;

  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.095, 0.14, 14), skinMat);
  jaw.scale.set(1.0, 1.0, 0.92);
  jaw.position.set(0, -0.09, 0.038);

  // Facial features: nose bridge, sculpted lips, cheekbones, ears, eyelids, irises, pupils & eye glint
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.075, 8), skinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, -0.008, 0.184);

  const lipMat = new THREE.MeshStandardMaterial({ color: 0x995a46, roughness: 0.48, metalness: 0.02 });
  const upperLip = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.014, 0.024), lipMat);
  upperLip.position.set(0, -0.072, 0.162);
  const lowerLip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.016, 0.024), lipMat);
  lowerLip.position.set(0, -0.086, 0.158);

  const earGeo = new THREE.SphereGeometry(0.036, 10, 8);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.scale.set(0.55, 1.25, 0.8);
  earL.position.set(-0.168, 0.01, -0.005);
  const earR = earL.clone();
  earR.position.x = 0.168;

  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x070709, roughness: 0.08, metalness: 0.2 });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  [-0.062, 0.062].forEach((ex) => {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.017, 0.024), hairMat);
    brow.position.set(ex, 0.068, 0.156);
    brow.rotation.z = ex < 0 ? 0.08 : -0.08;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.01, 0.026), skinMat);
    lid.position.set(ex, 0.048, 0.16);
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), eyeWhiteMat);
    sclera.position.set(ex, 0.034, 0.154);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), irisMat);
    iris.position.set(ex, 0.034, 0.169);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.007, 6, 6), pupilMat);
    pupil.position.set(ex, 0.034, 0.177);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.003, 6, 6), glintMat);
    glint.position.set(ex + 0.004, 0.038, 0.181);
    headGroup.add(brow, lid, sclera, iris, pupil, glint);
  });

  headGroup.add(cranium, jaw, nose, upperLip, lowerLip, earL, earR);

  // SHERU BHAI SIGNATURE HAIR & GROOMED INDIAN ACTION-HERO BEARD
  const sheruHairGroup = new THREE.Group();
  const hairBase = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat,
  );
  hairBase.scale.set(0.95, 1.05, 1.04);
  hairBase.position.set(0, 0.055, -0.015);
  hairBase.castShadow = true;

  // Swept pompadour volume on top & clean side fades
  const hairSwept = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.095, 0.26), hairMat);
  hairSwept.position.set(0, 0.185, 0.03);
  hairSwept.rotation.x = -0.14;
  const hairWaveL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), hairMat);
  hairWaveL.scale.set(1.1, 0.72, 1.45);
  hairWaveL.position.set(-0.08, 0.18, 0.04);
  const hairWaveR = hairWaveL.clone();
  hairWaveR.position.x = 0.08;

  // Trimmed jawline beard & sharp mustache
  const beardLower = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.102, 0.135, 14), beardMat);
  beardLower.scale.set(1.01, 1.0, 0.94);
  beardLower.position.set(0, -0.095, 0.042);
  const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.025, 0.038), beardMat);
  mustache.position.set(0, -0.052, 0.172);
  const sideburnL = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.12, 0.055), beardMat);
  sideburnL.position.set(-0.155, -0.01, 0.03);
  const sideburnR = sideburnL.clone();
  sideburnR.position.x = 0.155;

  sheruHairGroup.add(hairBase, hairSwept, hairWaveL, hairWaveR, beardLower, mustache, sideburnL, sideburnR);
  headGroup.add(sheruHairGroup);

  // Lucia Hair (sleek dark hair + ponytail)
  const luciaHair = new THREE.Group();
  const darkHairMat = new THREE.MeshStandardMaterial({ color: 0x1e1412, roughness: 0.56 });
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.196, 14, 12), darkHairMat);
  hairTop.position.set(0, 0.06, -0.02);
  hairTop.scale.set(0.98, 1.02, 1.08);
  const ponytail = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.42, 10), darkHairMat);
  ponytail.position.set(0, -0.1, -0.22);
  ponytail.rotation.x = 0.42;
  const hairTie = new THREE.Mesh(
    new THREE.TorusGeometry(0.07, 0.018, 6, 12),
    new THREE.MeshStandardMaterial({ color: 0xf43f8e }),
  );
  hairTie.position.set(0, 0.04, -0.16);
  luciaHair.add(hairTop, ponytail, hairTie);
  luciaHair.visible = false;
  headGroup.add(luciaHair);

  // Jason Hair & Reversed Cap
  const jasonHair = new THREE.Group();
  const brownHairMat = new THREE.MeshStandardMaterial({ color: 0x4b3221, roughness: 0.72 });
  const jHairTop = new THREE.Mesh(new THREE.SphereGeometry(0.188, 12, 10), brownHairMat);
  jHairTop.position.set(0, 0.06, -0.01);
  jHairTop.scale.set(0.96, 0.92, 1.02);
  const capDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.195, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 }),
  );
  capDome.position.set(0, 0.07, 0.0);
  const capBrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.19, 0.026, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.55 }),
  );
  capBrim.position.set(0, 0.08, -0.2);
  jasonHair.add(jHairTop, capDome, capBrim);
  jasonHair.visible = false;
  headGroup.add(jasonHair);

  // Gold-Rimmed Aviator Sunglasses
  const lensGeo = new THREE.BoxGeometry(0.11, 0.068, 0.026);
  const lensL = new THREE.Mesh(lensGeo, shadesMat);
  lensL.position.set(-0.068, 0.035, 0.175);
  const lensR = new THREE.Mesh(lensGeo, shadesMat);
  lensR.position.set(0.068, 0.035, 0.175);
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.014, 0.026), goldMat);
  bridge.position.set(0, 0.062, 0.175);
  const templeL = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.18), goldMat);
  templeL.position.set(-0.125, 0.055, 0.09);
  const templeR = templeL.clone();
  templeR.position.x = 0.125;
  headGroup.add(lensL, lensR, bridge, templeL, templeR);

  // Optional 24K Royal Crown
  const crown = new THREE.Group();
  crown.position.set(0, 0.25, 0.0);
  crown.add(new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.14, 0.085, 14), goldMat));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.11, 6), goldMat);
    spike.position.set(Math.cos(a) * 0.135, 0.085, Math.sin(a) * 0.135);
    crown.add(spike);
  }
  crown.visible = false;
  headGroup.add(crown);

  let currentProtagonist: ProtagonistId = 'sheru';

  const applyOutfit = (outfitId: OutfitId, hasCrown: boolean) => {
    const found = OUTFITS.find((o) => o.id === outfitId) ?? OUTFITS[0];
    if (outfitId === 'vice_floral') {
      jacketMat.map = textures.viceHawaiianShirt;
      jacketMat.color.setHex(0xffffff);
    } else {
      jacketMat.map = null;
      jacketMat.color.setHex(found.jacketHex);
    }
    jacketMat.roughness = outfitId === 'leather_biker' ? 0.28 : 0.48;
    jacketMat.metalness = outfitId === 'gold_king' ? 0.55 : outfitId === 'leather_biker' ? 0.25 : 0.08;
    jacketMat.needsUpdate = true;
    pantsMat.color.setHex(found.pantsHex);
    accentMat.color.setHex(found.accentHex);
    crown.visible = hasCrown && currentProtagonist === 'sheru';
  };

  const applyProtagonist = (protagonistId: ProtagonistId, outfitId: OutfitId, hasCrown: boolean) => {
    currentProtagonist = protagonistId;
    const pDef = PROTAGONISTS.find((p) => p.id === protagonistId) ?? PROTAGONISTS[0];

    if (protagonistId === 'sheru') {
      sheruHairGroup.visible = true;
      luciaHair.visible = false;
      jasonHair.visible = false;
      skinMat.color.setHex(0xc98f63);
      bodyRoot.scale.set(1.04, 1.04, 1.04);
      applyOutfit(outfitId, hasCrown);
    } else if (protagonistId === 'lucia') {
      sheruHairGroup.visible = false;
      luciaHair.visible = true;
      jasonHair.visible = false;
      crown.visible = false;
      skinMat.color.setHex(0xd49a74);
      bodyRoot.scale.set(0.94, 0.98, 0.94);
      jacketMat.map = null;
      jacketMat.color.setHex(pDef.jacketHex);
      jacketMat.roughness = 0.42;
      jacketMat.metalness = 0.1;
      jacketMat.needsUpdate = true;
      pantsMat.color.setHex(pDef.pantsHex);
      accentMat.color.setHex(pDef.accentHex);
    } else {
      sheruHairGroup.visible = false;
      luciaHair.visible = false;
      jasonHair.visible = true;
      crown.visible = false;
      skinMat.color.setHex(0xdfb088);
      bodyRoot.scale.set(1.04, 1.02, 1.02);
      jacketMat.map = textures.viceHawaiianShirt;
      jacketMat.color.setHex(0xffffff);
      jacketMat.roughness = 0.48;
      jacketMat.metalness = 0.05;
      jacketMat.needsUpdate = true;
      pantsMat.color.setHex(pDef.pantsHex);
      accentMat.color.setHex(pDef.accentHex);
    }
  };

  // Start with Sheru proportions
  bodyRoot.scale.set(1.04, 1.04, 1.04);

  const setActiveWeapon = (weaponId: WeaponId) => {
    batGroup.visible = weaponId === 'bat';
    pistolGroup.visible = weaponId === 'pistol';
    rifleGroup.visible = weaponId === 'rifle';
    rpgGroup.visible = weaponId === 'rpg';
    muzzleFlash.position.z = weaponId === 'pistol' ? 0.56 : weaponId === 'rifle' ? 1.06 : 1.24;
  };

  return {
    group,
    bodyRoot,
    torsoGroup,
    leftLeg,
    rightLeg,
    leftKnee,
    rightKnee,
    leftArm,
    rightArm,
    leftElbow,
    rightElbow,
    headGroup,
    tail,
    crown,
    weaponMeshes,
    muzzleFlash,
    jacketMat,
    pantsMat,
    accentMat,
    shadowPlane,
    applyOutfit,
    applyProtagonist,
    setActiveWeapon,
  };
}

export function createNpcCharacter(isRival: boolean, colorSeed = 0): NpcCharacterRig {
  const group = new THREE.Group();
  // Realistic Indian & modern urban street palette (kurtas, jackets, shirts, tunics)
  const citizenShirts = [0xd97706, 0x0f766e, 0x2563eb, 0xbe185d, 0xf1ece1, 0x15803d, 0x7c3aed, 0xb91c1c];
  const skinTones = [0xc68b5e, 0xb67a4e, 0xd8a378, 0x9e6742];
  const shirtHex = isRival ? 0x7f1d1d : citizenShirts[colorSeed % citizenShirts.length];
  const skinHex = skinTones[colorSeed % skinTones.length];

  const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.68 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.62 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: isRival ? 0x111319 : 0x262d3d, roughness: 0.82 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x171413, roughness: 0.84 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1e1917, roughness: 0.65 });

  const buildLeg = (x: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.9, 0);
    const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.072, 0.82, 10), pantsMat);
    legMesh.position.y = -0.41;
    legMesh.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.26), shoeMat);
    shoe.position.set(0, -0.86, 0.05);
    pivot.add(legMesh, shoe);
    return pivot;
  };

  const buildArm = (x: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 1.54, 0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.062, 0.42, 10), shirtMat);
    upper.position.y = -0.21;
    upper.castShadow = true;
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.048, 0.24, 8), skinMat);
    forearm.position.y = -0.5;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), skinMat);
    hand.position.y = -0.64;
    pivot.add(upper, forearm, hand);
    return pivot;
  };

  const leftLeg = buildLeg(-0.13);
  const rightLeg = buildLeg(0.13);
  const leftArm = buildArm(-0.32);
  const rightArm = buildArm(0.32);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.68, 12), shirtMat);
  torso.scale.set(1.12, 1, 0.68);
  torso.position.y = 1.26;
  torso.castShadow = true;

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.078, 0.14, 10), skinMat);
  neck.position.y = 1.66;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 12), skinMat);
  head.scale.set(0.92, 1.12, 0.98);
  head.position.y = 1.84;
  head.castShadow = true;

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.172, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat,
  );
  hair.position.set(0, 1.87, -0.015);
  hair.scale.set(0.98, 1.0, 1.04);

  // Subtle Indian scarf / dupatta accent on every 3rd civilian
  if (!isRival && colorSeed % 3 === 0) {
    const scarf = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.032, 6, 14),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.7 }),
    );
    scarf.position.set(0, 1.58, 0.02);
    scarf.rotation.x = Math.PI * 0.45;
    group.add(scarf);
  }

  group.add(leftLeg, rightLeg, leftArm, rightArm, torso, neck, head, hair);

  let hpBar: THREE.Mesh | undefined;
  if (isRival) {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.178, 0.178, 0.055, 12),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0x92400e, emissiveIntensity: 0.55 }),
    );
    band.position.y = 1.9;
    group.add(band);

    hpBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.1, 0.06),
      new THREE.MeshBasicMaterial({ color: 0xef4444 }),
    );
    hpBar.position.y = 2.34;
    group.add(hpBar);
  }

  return { group, leftLeg, rightLeg, leftArm, rightArm, hpBar };
}

function buildWheel(
  radius: number,
  width: number,
  rimMat: THREE.MeshStandardMaterial,
  hubMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const wheelGroup = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x15171d, roughness: 0.88, metalness: 0.05 });

  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 18), tireMat);
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  wheelGroup.add(tire);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.68, radius * 0.68, width + 0.02, 14), rimMat);
  rim.rotation.z = Math.PI / 2;
  wheelGroup.add(rim);

  // Sporty radial spokes on outer rim face
  const spokeGeo = new THREE.BoxGeometry(width + 0.035, radius * 1.15, radius * 0.14);
  const s1 = new THREE.Mesh(spokeGeo, hubMat);
  const s2 = new THREE.Mesh(spokeGeo, hubMat);
  s2.rotation.x = Math.PI / 3;
  const s3 = new THREE.Mesh(spokeGeo, hubMat);
  s3.rotation.x = -Math.PI / 3;
  wheelGroup.add(s1, s2, s3);

  return wheelGroup;
}

function addCabinInterior(parent: THREE.Group, yFloor: number, zCenter: number): void {
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x2d1f17, roughness: 0.72 });
  const dashMat = new THREE.MeshStandardMaterial({ color: 0x10131a, roughness: 0.55 });
  [-0.45, 0.45].forEach((x) => {
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.12), seatMat);
    seatBack.position.set(x, yFloor + 0.3, zCenter - 0.38);
    seatBack.rotation.x = -0.15;
    parent.add(seatBack);
  });
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.24, 0.36), dashMat);
  dash.position.set(0, yFloor + 0.26, zCenter + 0.56);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 6, 12), dashMat);
  wheel.position.set(-0.42, yFloor + 0.38, zCenter + 0.34);
  wheel.rotation.x = -0.4;
  parent.add(dash, wheel);
}

export function createVehicleModel(
  id: string,
  name: string,
  type: VehicleType,
  paintId: PaintColorId,
  textures: ProceduralTextureSet,
  rimId: RimStyleId = 'gold_spoke',
  underglowId: UnderglowId = 'none',
): VehicleRig {
  const paint = PAINT_COLORS[paintId];
  const rimDef = RIM_STYLES[rimId];
  const group = new THREE.Group();
  const leanGroup = new THREE.Group();
  group.add(leanGroup);

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: paint.hex,
    metalness: paint.metalness,
    roughness: paint.roughness,
    roughnessMap: textures.carFlakeRoughness,
    clearcoat: paint.finish === 'Matte' ? 0.12 : 1.0,
    clearcoatRoughness: 0.06,
  });
  const rimMat = new THREE.MeshStandardMaterial({ color: rimDef.hex, roughness: 0.18, metalness: 0.92 });
  const hubMat = new THREE.MeshStandardMaterial({ color: rimDef.hubHex, roughness: 0.22, metalness: 0.88 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x151820, roughness: 0.48, metalness: 0.38 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.12, metalness: 0.96 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x14263d,
    roughness: 0.06,
    metalness: 0.25,
    transparent: true,
    opacity: 0.42,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: 0xffe4a0,
    emissiveIntensity: 2.0,
    roughness: 0.15,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xff2222,
    emissive: 0xff1111,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff9a1f, transparent: true, opacity: 0.88 });

  const wheels: THREE.Object3D[] = [];
  const frontWheelPivots: THREE.Object3D[] = [];
  const nitroFlames: THREE.Mesh[] = [];
  const exhaustOffsets: THREE.Vector3[] = [];
  let mainRotor: THREE.Object3D | undefined;
  let tailRotor: THREE.Object3D | undefined;
  let shadowPlane: THREE.Mesh;
  let underglowMesh: THREE.Mesh | undefined;
  let driverFigure: THREE.Group | undefined;

  const attachUnderglow = (w: number, len: number) => {
    const ugMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), ugMat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.06;
    m.visible = false;
    leanGroup.add(m);
    underglowMesh = m;
  };

  if (type === 'vice_supercar') {
    // ICONIC 1986 VICE INFERNUS / CHEETAH WEDGE SUPERCAR
    shadowPlane = makeContactShadow(textures.contactShadow, 3.3, 6.1);
    group.add(shadowPlane);
    attachUnderglow(2.6, 5.0);

    // Classic 1980s sharp Italian wedge side profile
    const wedgeGeo = createExtrudedProfile(
      [
        [-2.48, 0.34],
        [2.52, 0.26],
        [2.44, 0.52],
        [1.15, 0.82],
        [0.45, 0.94],
        [-1.85, 0.98],
        [-2.46, 0.92],
      ],
      2.34,
      0.11,
    );
    const hullMesh = new THREE.Mesh(wedgeGeo, bodyMat);
    hullMesh.castShadow = true;
    hullMesh.receiveShadow = true;
    leanGroup.add(hullMesh);

    // Wide muscular rear haunches & front chin lip
    const frontLip = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.1, 0.56), trimMat);
    frontLip.position.set(0, 0.24, 2.34);
    const rearValance = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.24, 0.4), trimMat);
    rearValance.position.set(0, 0.36, -2.42);
    leanGroup.add(frontLip, rearValance);

    // Signature 1986 Testarossa Side Cooling Strake Louvers (4 horizontal fins per flank!)
    [-1.2, 1.2].forEach((sx) => {
      const recess = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 1.68), trimMat);
      recess.position.set(sx * 0.96, 0.62, -0.35);
      leanGroup.add(recess);
      for (let i = 0; i < 4; i++) {
        const strake = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 1.72), bodyMat);
        strake.position.set(sx, 0.46 + i * 0.11, -0.35);
        leanGroup.add(strake);
      }
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.16), bodyMat);
      mirror.position.set(sx * 1.06, 0.96, 0.58);
      leanGroup.add(mirror);
    });

    // Cabin Interior + Seated Sheru Driver + Low Slanted Retro Wedge Windshield
    addCabinInterior(leanGroup, 0.72, -0.05);
    driverFigure = createSeatedDriver(-0.42, 0.72, -0.16);
    leanGroup.add(driverFigure);

    const canopyGeo = createExtrudedProfile(
      [
        [-1.18, 0.95],
        [1.12, 0.84],
        [0.24, 1.28],
        [-0.78, 1.28],
      ],
      1.78,
      0.06,
    );
    const canopy = new THREE.Mesh(canopyGeo, glassMat);
    canopy.renderOrder = 2;
    const roofPlate = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.07, 0.98), bodyMat);
    roofPlate.position.set(0, 1.3, -0.26);
    leanGroup.add(canopy, roofPlate);

    // Slatted Rear Engine Deck Louvers (iconic 80s mid-engine look)
    for (let i = 0; i < 5; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.06, 0.18), trimMat);
      slat.position.set(0, 1.08 - i * 0.035, -1.12 - i * 0.24);
      slat.rotation.x = 0.2;
      leanGroup.add(slat);
    }

    // Iconic Tall Retro Countach Bi-Plane Rear Wing
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.09, 0.48), bodyMat);
    wingBlade.position.set(0, 1.42, -2.28);
    [-1.12, 1.12].forEach((wx) => {
      const endPlate = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.52, 0.46), bodyMat);
      endPlate.position.set(wx, 1.2, -2.26);
      leanGroup.add(endPlate);
    });
    const wingCenterPost = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 0.34), trimMat);
    wingCenterPost.position.set(0, 1.18, -2.26);
    leanGroup.add(wingBlade, wingCenterPost);

    // Pop-Up Headlight Pods + Full-Width Retro Slatted Taillight Bar
    [-0.78, 0.78].forEach((hx) => {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.32), bodyMat);
      pod.position.set(hx, 0.64, 2.2);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.08), headlightMat);
      bulb.position.set(hx, 0.64, 2.38);
      leanGroup.add(pod, bulb);
    });
    const tailPanel = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.24, 0.08), trimMat);
    tailPanel.position.set(0, 0.78, -2.47);
    const tailGlow = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.14, 0.09), taillightMat);
    tailGlow.position.set(0, 0.78, -2.49);
    leanGroup.add(tailPanel, tailGlow);

    // Quad Chrome Exhausts & Twin Nitro Flames
    [-0.64, -0.44, 0.44, 0.64].forEach((x) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.26, 10), chromeMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(x, 0.36, -2.56);
      leanGroup.add(pipe);
    });
    [-0.54, 0.54].forEach((x) => {
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.15, 1.0, 8), flameMat);
      flame.rotation.x = -Math.PI / 2;
      flame.position.set(x, 0.36, -3.1);
      flame.visible = false;
      nitroFlames.push(flame);
      exhaustOffsets.push(new THREE.Vector3(x, 0.36, -2.68));
      leanGroup.add(flame);
    });

    const wPos: Array<[number, number, number, boolean]> = [
      [-1.16, 0.4, 1.54, true],
      [1.16, 0.4, 1.54, true],
      [-1.18, 0.43, -1.52, false],
      [1.18, 0.43, -1.52, false],
    ];
    wPos.forEach(([x, y, z, isFront]) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, y, z);
      const wheel = buildWheel(isFront ? 0.4 : 0.43, isFront ? 0.3 : 0.38, rimMat, hubMat);
      pivot.add(wheel);
      leanGroup.add(pivot);
      wheels.push(wheel);
      if (isFront) frontWheelPivots.push(pivot);
    });
  } else if (type === 'vice_convertible') {
    // ICONIC 1986 OCEAN BEACH OPEN-TOP CONVERTIBLE CRUISER
    shadowPlane = makeContactShadow(textures.contactShadow, 3.2, 5.8);
    group.add(shadowPlane);
    attachUnderglow(2.5, 4.8);

    const roadsterGeo = createExtrudedProfile(
      [
        [-2.38, 0.38],
        [2.44, 0.36],
        [2.42, 0.88],
        [1.18, 0.98],
        [0.82, 0.96],
        [-1.35, 0.98],
        [-2.36, 0.94],
      ],
      2.22,
      0.12,
    );
    const hull = new THREE.Mesh(roadsterGeo, bodyMat);
    hull.castShadow = true;
    hull.receiveShadow = true;
    leanGroup.add(hull);

    // Classic Chrome Front & Rear Wraparound Bumpers + Side Chrome Molding Strip
    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.16, 0.24), chromeMat);
    frontBumper.position.set(0, 0.44, 2.48);
    const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.16, 0.24), chromeMat);
    rearBumper.position.set(0, 0.46, -2.44);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.26, 0.14), chromeMat);
    grille.position.set(0, 0.68, 2.45);
    leanGroup.add(frontBumper, rearBumper, grille);

    [-1.14, 1.14].forEach((sx) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 4.5), chromeMat);
      strip.position.set(sx, 0.72, 0.02);
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.14), chromeMat);
      mirror.position.set(sx * 1.07, 1.04, 0.62);
      leanGroup.add(strip, mirror);
    });

    // Open-Top Luxury Red/Cream Leather Cockpit (No Roof!) + Visible Seated Sheru Driver
    const cockpitWell = new THREE.Mesh(
      new THREE.BoxGeometry(1.78, 0.36, 1.85),
      new THREE.MeshStandardMaterial({ color: 0x3b0a1a, roughness: 0.75 }),
    );
    cockpitWell.position.set(0, 0.84, -0.25);
    leanGroup.add(cockpitWell);

    const redLeatherMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.55 });
    [-0.45, 0.45].forEach((sx) => {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.58, 0.56), redLeatherMat);
      seat.position.set(sx, 1.04, -0.45);
      const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.16), redLeatherMat);
      headrest.position.set(sx, 1.38, -0.66);
      leanGroup.add(seat, headrest);
    });

    // Dashboard & Steering Wheel
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.26, 0.48), trimMat);
    dash.position.set(0, 0.96, 0.55);
    const wheelRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 8, 16), chromeMat);
    wheelRing.position.set(-0.44, 1.1, 0.34);
    wheelRing.rotation.x = 0.45;
    leanGroup.add(dash, wheelRing);

    driverFigure = createSeatedDriver(-0.44, 0.88, -0.35);
    leanGroup.add(driverFigure);

    // Raked Chrome-Framed Low Roadster Windshield
    const wsFrame = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.58, 0.08), chromeMat);
    wsFrame.position.set(0, 1.24, 0.72);
    wsFrame.rotation.x = -0.62;
    const wsGlass = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.48, 0.1), glassMat);
    wsGlass.position.set(0, 1.24, 0.72);
    wsGlass.rotation.x = -0.62;
    leanGroup.add(wsFrame, wsGlass);

    // Quad Retro Round Chrome Headlights + Classic Twin Taillights
    [-0.86, -0.58, 0.58, 0.86].forEach((hx) => {
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 12), headlightMat);
      hl.rotation.x = Math.PI / 2;
      hl.position.set(hx, 0.74, 2.46);
      leanGroup.add(hl);
    });
    [-0.78, 0.78].forEach((tx) => {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.08), taillightMat);
      tl.position.set(tx, 0.78, -2.41);
      leanGroup.add(tl);
    });

    // Twin Chrome Exhausts & Nitro Flames
    [-0.52, 0.52].forEach((x) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.28, 10), chromeMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(x, 0.38, -2.52);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.85, 8), flameMat);
      flame.rotation.x = -Math.PI / 2;
      flame.position.set(x, 0.38, -3.02);
      flame.visible = false;
      nitroFlames.push(flame);
      exhaustOffsets.push(new THREE.Vector3(x, 0.38, -2.62));
      leanGroup.add(pipe, flame);
    });

    // Whitewall Retro Alloy Wheels
    const whitewallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
    const wPos: Array<[number, number, number, boolean]> = [
      [-1.12, 0.42, 1.54, true],
      [1.12, 0.42, 1.54, true],
      [-1.12, 0.42, -1.5, false],
      [1.12, 0.42, -1.5, false],
    ];
    wPos.forEach(([x, y, z, isFront]) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, y, z);
      const wheel = buildWheel(0.42, 0.28, rimMat, hubMat);
      const wwRing = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.032, 8, 18), whitewallMat);
      wwRing.rotation.y = Math.PI / 2;
      wwRing.position.x = x < 0 ? -0.145 : 0.145;
      wheel.add(wwRing);
      pivot.add(wheel);
      leanGroup.add(pivot);
      wheels.push(wheel);
      if (isFront) frontWheelPivots.push(pivot);
    });
  } else if (type === 'supercar') {
    shadowPlane = makeContactShadow(textures.contactShadow, 3.2, 6.0);
    group.add(shadowPlane);
    attachUnderglow(2.5, 4.9);

    // Sculpted Curved Wedge Hypercar Hull (ExtrudeGeometry side profile!)
    const hullGeo = createExtrudedProfile(
      [
        [-2.42, 0.34],
        [2.44, 0.28],
        [2.38, 0.62],
        [1.32, 0.84],
        [0.85, 0.92],
        [-1.65, 0.95],
        [-2.38, 0.86],
      ],
      2.24,
      0.14,
    );
    const hullMesh = new THREE.Mesh(hullGeo, bodyMat);
    hullMesh.castShadow = true;
    hullMesh.receiveShadow = true;
    leanGroup.add(hullMesh);

    const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.1, 0.7), trimMat);
    splitter.position.set(0, 0.24, 2.24);
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.22, 0.45), trimMat);
    diffuser.position.set(0, 0.34, -2.35);
    leanGroup.add(splitter, diffuser);

    // Cabin Interior + Seated Driver + Transparent Aerodynamic Fastback Canopy
    addCabinInterior(leanGroup, 0.72, -0.1);
    driverFigure = createSeatedDriver(-0.42, 0.72, -0.2);
    leanGroup.add(driverFigure);

    const canopyGeo = createExtrudedProfile(
      [
        [-1.35, 0.92],
        [1.1, 0.86],
        [0.42, 1.32],
        [-0.68, 1.32],
      ],
      1.74,
      0.08,
    );
    const canopy = new THREE.Mesh(canopyGeo, glassMat);
    canopy.renderOrder = 2;
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.08, 1.05), bodyMat);
    roofCap.position.set(0, 1.34, -0.14);
    leanGroup.add(canopy, roofCap);

    [-1.22, 1.22].forEach((x) => {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.16), bodyMat);
      mirror.position.set(x, 0.94, 0.68);
      const intake = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 1.15), trimMat);
      intake.position.set(x * 0.93, 0.62, -0.45);
      leanGroup.add(mirror, intake);
    });

    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 0.44), trimMat);
    wingBlade.position.set(0, 1.28, -2.26);
    const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.4, 0.26), trimMat);
    strutL.position.set(-0.72, 1.06, -2.24);
    const strutR = strutL.clone();
    strutR.position.x = 0.72;
    leanGroup.add(wingBlade, strutL, strutR);

    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.11, 0.14), headlightMat);
    hlL.position.set(-0.72, 0.6, 2.42);
    const hlR = hlL.clone();
    hlR.position.x = 0.72;
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.12, 0.09), taillightMat);
    tailBar.position.set(0, 0.78, -2.44);
    leanGroup.add(hlL, hlR, tailBar);

    [-0.45, 0.45].forEach((x) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.26, 10), chromeMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(x, 0.36, -2.52);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.95, 8), flameMat);
      flame.rotation.x = -Math.PI / 2;
      flame.position.set(x, 0.36, -3.05);
      flame.visible = false;
      nitroFlames.push(flame);
      exhaustOffsets.push(new THREE.Vector3(x, 0.36, -2.65));
      leanGroup.add(pipe, flame);
    });

    const wPos: Array<[number, number, number, boolean]> = [
      [-1.12, 0.4, 1.52, true],
      [1.12, 0.4, 1.52, true],
      [-1.14, 0.42, -1.52, false],
      [1.14, 0.42, -1.52, false],
    ];
    wPos.forEach(([x, y, z, isFront]) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, y, z);
      const wheel = buildWheel(isFront ? 0.4 : 0.42, 0.32, rimMat, hubMat);
      pivot.add(wheel);
      leanGroup.add(pivot);
      wheels.push(wheel);
      if (isFront) frontWheelPivots.push(pivot);
    });
  } else if (type === 'suv') {
    shadowPlane = makeContactShadow(textures.contactShadow, 3.4, 5.8);
    group.add(shadowPlane);
    attachUnderglow(2.6, 4.8);

    // Sculpted Beveled 4x4 Body Profile
    const suvGeo = createExtrudedProfile(
      [
        [-2.36, 0.54],
        [2.38, 0.54],
        [2.34, 1.28],
        [1.1, 1.38],
        [-2.32, 1.38],
      ],
      2.34,
      0.12,
    );
    const lowerHull = new THREE.Mesh(suvGeo, bodyMat);
    lowerHull.castShadow = true;
    leanGroup.add(lowerHull);

    addCabinInterior(leanGroup, 1.3, -0.35);
    driverFigure = createSeatedDriver(-0.45, 1.3, -0.45);
    leanGroup.add(driverFigure);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.16, 3.05), bodyMat);
    roof.position.set(0, 2.28, -0.58);
    const glassWrap = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.84, 2.94), glassMat);
    glassWrap.position.set(0, 1.8, -0.56);
    glassWrap.renderOrder = 2;
    leanGroup.add(roof, glassWrap);

    [-1.26, 1.26].forEach((x) => {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.16), trimMat);
      mirror.position.set(x, 1.52, 0.72);
      leanGroup.add(mirror);
    });

    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.55, 0.14), trimMat);
    grille.position.set(0, 1.0, 2.38);
    const bullbar = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.18, 0.24), chromeMat);
    bullbar.position.set(0, 0.72, 2.54);
    const rack = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 2.65), trimMat);
    rack.position.set(0, 2.42, -0.58);
    const ledBar = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.12, 0.12), headlightMat);
    ledBar.position.set(0, 2.46, 0.74);
    leanGroup.add(grille, bullbar, rack, ledBar);

    [-0.84, 0.84].forEach((x) => {
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 14), headlightMat);
      hl.rotation.x = Math.PI / 2;
      hl.position.set(x, 1.05, 2.38);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.1), taillightMat);
      tl.position.set(x, 1.02, -2.38);
      leanGroup.add(hl, tl);
    });

    const spare = buildWheel(0.48, 0.28, rimMat, hubMat);
    spare.rotation.y = Math.PI / 2;
    spare.position.set(0, 1.28, -2.52);
    leanGroup.add(spare);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.8, 8), flameMat);
    flame.rotation.x = -Math.PI / 2;
    flame.position.set(-0.7, 0.5, -2.75);
    flame.visible = false;
    nitroFlames.push(flame);
    exhaustOffsets.push(new THREE.Vector3(-0.7, 0.5, -2.5));
    leanGroup.add(flame);

    const wPos: Array<[number, number, number, boolean]> = [
      [-1.24, 0.54, 1.54, true],
      [1.24, 0.54, 1.54, true],
      [-1.24, 0.54, -1.48, false],
      [1.24, 0.54, -1.48, false],
    ];
    wPos.forEach(([x, y, z, isFront]) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, y, z);
      const wheel = buildWheel(0.54, 0.4, rimMat, hubMat);
      pivot.add(wheel);
      leanGroup.add(pivot);
      wheels.push(wheel);
      if (isFront) frontWheelPivots.push(pivot);
    });
  } else if (type === 'bike') {
    shadowPlane = makeContactShadow(textures.contactShadow, 1.5, 3.2);
    group.add(shadowPlane);
    attachUnderglow(1.15, 2.4);

    const bikeHullGeo = createExtrudedProfile(
      [
        [-1.18, 0.94],
        [-0.35, 0.84],
        [0.24, 1.18],
        [1.18, 1.24],
        [1.36, 0.9],
        [0.45, 0.48],
        [-0.55, 0.52],
      ],
      0.54,
      0.08,
    );
    const fairing = new THREE.Mesh(bikeHullGeo, bodyMat);
    fairing.castShadow = true;
    leanGroup.add(fairing);

    const windscreen = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.1), glassMat);
    windscreen.position.set(0, 1.36, 1.06);
    windscreen.rotation.x = -0.68;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.72), trimMat);
    seat.position.set(0, 0.92, -0.44);
    leanGroup.add(windscreen, seat);

    driverFigure = createSeatedDriver(0, 0.96, -0.35);
    driverFigure.rotation.x = 0.25;
    leanGroup.add(driverFigure);

    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.1), headlightMat);
    hl.position.set(0, 1.02, 1.38);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.08), taillightMat);
    tl.position.set(0, 1.04, -1.24);
    leanGroup.add(hl, tl);

    [-0.28, 0.28].forEach((x) => {
      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.95, 10), chromeMat);
      exhaust.rotation.x = Math.PI / 2 - 0.15;
      exhaust.position.set(x, 0.56, -0.78);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.72, 8), flameMat);
      flame.rotation.x = -Math.PI / 2;
      flame.position.set(x, 0.64, -1.55);
      flame.visible = false;
      nitroFlames.push(flame);
      exhaustOffsets.push(new THREE.Vector3(x, 0.62, -1.3));
      leanGroup.add(exhaust, flame);
    });

    const frontPivot = new THREE.Group();
    frontPivot.position.set(0, 0.42, 1.08);
    const frontWheel = buildWheel(0.42, 0.22, rimMat, hubMat);
    frontPivot.add(frontWheel);
    [-0.18, 0.18].forEach((x) => {
      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.96, 8), chromeMat);
      fork.position.set(x, 0.44, -0.14);
      fork.rotation.x = -0.34;
      frontPivot.add(fork);
    });
    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.86, 8), trimMat);
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, 0.86, -0.28);
    frontPivot.add(handlebar);
    leanGroup.add(frontPivot);
    wheels.push(frontWheel);
    frontWheelPivots.push(frontPivot);

    const rearPivot = new THREE.Group();
    rearPivot.position.set(0, 0.42, -0.96);
    const rearWheel = buildWheel(0.42, 0.28, rimMat, hubMat);
    rearPivot.add(rearWheel);
    leanGroup.add(rearPivot);
    wheels.push(rearWheel);
  } else if (type === 'sedan') {
    shadowPlane = makeContactShadow(textures.contactShadow, 3.2, 6.4);
    group.add(shadowPlane);
    attachUnderglow(2.5, 5.4);

    const sedanGeo = createExtrudedProfile(
      [
        [-2.74, 0.42],
        [2.76, 0.42],
        [2.72, 1.08],
        [1.12, 1.16],
        [-2.68, 1.12],
      ],
      2.26,
      0.12,
    );
    const hull = new THREE.Mesh(sedanGeo, bodyMat);
    hull.castShadow = true;
    leanGroup.add(hull);

    addCabinInterior(leanGroup, 1.06, -0.35);
    driverFigure = createSeatedDriver(-0.44, 1.06, -0.45);
    leanGroup.add(driverFigure);

    const cabinGlassGeo = createExtrudedProfile(
      [
        [-1.72, 1.12],
        [1.06, 1.14],
        [0.52, 1.72],
        [-1.28, 1.72],
      ],
      1.92,
      0.06,
    );
    const glass = new THREE.Mesh(cabinGlassGeo, glassMat);
    glass.renderOrder = 2;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.1, 1.82), bodyMat);
    roof.position.set(0, 1.76, -0.38);
    leanGroup.add(glass, roof);

    [-1.22, 1.22].forEach((x) => {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.16), bodyMat);
      mirror.position.set(x, 1.22, 0.74);
      leanGroup.add(mirror);
    });

    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.66, 0.14), chromeMat);
    grille.position.set(0, 0.84, 2.76);
    const ornament = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.24, 6),
      new THREE.MeshStandardMaterial({ color: 0xf5b82e, metalness: 0.95, roughness: 0.14 }),
    );
    ornament.position.set(0, 1.26, 2.66);
    leanGroup.add(grille, ornament);

    [-0.85, 0.85].forEach((x) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.1), headlightMat);
      hl.position.set(x, 0.92, 2.76);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.24, 0.1), taillightMat);
      tl.position.set(x, 0.88, -2.76);
      leanGroup.add(hl, tl);
    });

    [-0.5, 0.5].forEach((x) => {
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.75, 8), flameMat);
      flame.rotation.x = -Math.PI / 2;
      flame.position.set(x, 0.46, -3.15);
      flame.visible = false;
      nitroFlames.push(flame);
      exhaustOffsets.push(new THREE.Vector3(x, 0.46, -2.85));
      leanGroup.add(flame);
    });

    const wPos: Array<[number, number, number, boolean]> = [
      [-1.15, 0.44, 1.82, true],
      [1.15, 0.44, 1.82, true],
      [-1.15, 0.44, -1.78, false],
      [1.15, 0.44, -1.78, false],
    ];
    wPos.forEach(([x, y, z, isFront]) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, y, z);
      const wheel = buildWheel(0.44, 0.3, rimMat, hubMat);
      pivot.add(wheel);
      leanGroup.add(pivot);
      wheels.push(wheel);
      if (isFront) frontWheelPivots.push(pivot);
    });
  } else if (type === 'helicopter') {
    shadowPlane = makeContactShadow(textures.contactShadow, 6.2, 8.2);
    group.add(shadowPlane);

    [-1.15, 1.15].forEach((x) => {
      const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 4.4, 10), chromeMat);
      skid.rotation.x = Math.PI / 2;
      skid.position.set(x, 0.08, 0.1);
      leanGroup.add(skid);
      [-1.0, 1.0].forEach((z) => {
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.85, 8), trimMat);
        strut.position.set(x * 0.82, 0.48, z);
        strut.rotation.z = x > 0 ? 0.34 : -0.34;
        leanGroup.add(strut);
      });
    });

    const fuselage = new THREE.Mesh(new THREE.SphereGeometry(1.45, 18, 14), bodyMat);
    fuselage.scale.set(0.95, 0.88, 1.95);
    fuselage.position.set(0, 1.65, 0.2);
    fuselage.castShadow = true;
    leanGroup.add(fuselage);

    addCabinInterior(leanGroup, 1.38, 1.15);
    driverFigure = createSeatedDriver(-0.36, 1.38, 1.05);
    leanGroup.add(driverFigure);

    const cockpit = new THREE.Mesh(new THREE.SphereGeometry(1.22, 16, 12), glassMat);
    cockpit.scale.set(0.96, 0.78, 1.25);
    cockpit.position.set(0, 1.82, 1.18);
    cockpit.renderOrder = 2;
    leanGroup.add(cockpit);

    const tailBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.46, 5.2, 10), bodyMat);
    tailBoom.rotation.x = Math.PI / 2;
    tailBoom.position.set(0, 1.78, -3.8);
    const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.65, 0.85), bodyMat);
    tailFin.position.set(0, 2.32, -6.2);
    tailFin.rotation.x = -0.25;
    const noseLight = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), headlightMat);
    noseLight.position.set(0, 1.05, 2.75);
    leanGroup.add(tailBoom, tailFin, noseLight);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.75, 10), trimMat);
    mast.position.set(0, 3.05, 0.1);
    leanGroup.add(mast);

    const rotorHub = new THREE.Group();
    rotorHub.position.set(0, 3.45, 0.1);
    rotorHub.add(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.18, 12), chromeMat));
    const bladeGeo = new THREE.BoxGeometry(0.32, 0.05, 9.6);
    const blade1 = new THREE.Mesh(bladeGeo, trimMat);
    const blade2 = new THREE.Mesh(bladeGeo, trimMat);
    blade2.rotation.y = Math.PI / 2;
    rotorHub.add(blade1, blade2);
    leanGroup.add(rotorHub);
    mainRotor = rotorHub;

    const tRotor = new THREE.Group();
    tRotor.position.set(0.24, 2.38, -6.28);
    tRotor.add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.6, 0.16), chromeMat));
    tRotor.add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 1.6), chromeMat));
    leanGroup.add(tRotor);
    tailRotor = tRotor;
  } else {
    // type === 'boat' (Vice Squalo 420 Speedboat & Grassrivers Swamp Airboat)
    shadowPlane = makeContactShadow(textures.contactShadow, 3.4, 7.6);
    group.add(shadowPlane);

    const teakMat = new THREE.MeshStandardMaterial({ color: 0xb47b47, roughness: 0.65, metalness: 0.08 });
    const whiteLeatherMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.48, metalness: 0.04 });
    const neonTrimMat = new THREE.MeshStandardMaterial({
      color: 0xf43f8e,
      emissive: 0xf43f8e,
      emissiveIntensity: 2.2,
    });

    if (id === 'leonida_airboat') {
      // GTA VI Grassrivers Everglades Airboat (flat hull + raised captain chair + spinning rear caged fan!)
      const hull = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.56, 5.4), bodyMat);
      hull.position.set(0, 0.42, 0);
      hull.castShadow = true;
      const bow = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.46, 1.25), bodyMat);
      bow.position.set(0, 0.56, 3.1);
      bow.rotation.x = -0.24;
      const deckFloor = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 4.9), trimMat);
      deckFloor.position.set(0, 0.72, 0.05);
      leanGroup.add(hull, bow, deckFloor);

      // Raised captain seat tower & steering stick
      const pedestal = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 0.95), chromeMat);
      pedestal.position.set(0, 1.16, 0.45);
      const seatBack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.68, 0.18), whiteLeatherMat);
      seatBack.position.set(0, 1.82, 0.02);
      const searchlight = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), headlightMat);
      searchlight.position.set(0, 1.05, 3.45);
      leanGroup.add(pedestal, seatBack, searchlight);

      driverFigure = createSeatedDriver(0, 1.56, 0.45);
      leanGroup.add(driverFigure);

      // Rear Protective Circular Fan Cage + Spinning 3-Blade Propeller
      const cageRing = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.075, 8, 24), chromeMat);
      cageRing.position.set(0, 2.02, -2.15);
      const cageRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.055, 8, 24), neonTrimMat);
      cageRing2.position.set(0, 2.02, -1.78);
      leanGroup.add(cageRing, cageRing2);

      [-0.95, 0.95].forEach((sx) => {
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8), chromeMat);
        strut.position.set(sx, 1.38, -2.0);
        leanGroup.add(strut);
      });

      const fanHub = new THREE.Group();
      fanHub.position.set(0, 2.02, -1.96);
      fanHub.add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.35, 10), trimMat));
      for (let b = 0; b < 3; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.24, 0.05), whiteLeatherMat);
        blade.rotation.z = (b * Math.PI * 2) / 3;
        blade.position.set(-Math.sin(blade.rotation.z) * 0.62, Math.cos(blade.rotation.z) * 0.62, 0);
        fanHub.add(blade);
      }
      leanGroup.add(fanHub);
      mainRotor = fanHub;

      // Twin Rear Rudders & Exhaust Flames
      [-0.62, 0.62].forEach((rx) => {
        const rudder = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.28, 0.65), bodyMat);
        rudder.position.set(rx, 1.85, -2.62);
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.05, 8), flameMat);
        flame.rotation.x = -Math.PI / 2;
        flame.position.set(rx, 0.92, -3.15);
        flame.visible = false;
        nitroFlames.push(flame);
        exhaustOffsets.push(new THREE.Vector3(rx, 0.55, -2.85));
        leanGroup.add(rudder, flame);
      });
    } else {
      // GTA VI Vice Squalo 420 Offshore Speedboat
      const hullGeo = createExtrudedProfile(
        [
          [-3.25, 0.32],
          [2.75, 0.35],
          [3.95, 1.08],
          [1.45, 1.16],
          [-3.18, 1.04],
        ],
        2.45,
        0.14,
      );
      const hull = new THREE.Mesh(hullGeo, bodyMat);
      hull.castShadow = true;
      leanGroup.add(hull);

      const bowDeck = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.1, 2.55), teakMat);
      bowDeck.position.set(0, 1.15, 1.95);
      const cockpitWell = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.25, 2.75), whiteLeatherMat);
      cockpitWell.position.set(0, 1.02, -0.85);
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.52, 0.12), glassMat);
      windshield.position.set(0, 1.44, 0.55);
      windshield.rotation.x = -0.58;
      windshield.renderOrder = 2;

      [-1.24, 1.24].forEach((sx) => {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 5.8), neonTrimMat);
        stripe.position.set(sx, 0.86, 0.1);
        leanGroup.add(stripe);
      });

      const bowLight = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.12), headlightMat);
      bowLight.position.set(0, 1.08, 3.85);
      leanGroup.add(bowDeck, cockpitWell, windshield, bowLight);

      driverFigure = createSeatedDriver(-0.42, 1.14, -0.45);
      leanGroup.add(driverFigure);

      // Twin Chrome Outboard Engines + Hydro Nitro Plumes
      [-0.56, 0.56].forEach((ox) => {
        const motor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.88, 0.64), trimMat);
        motor.position.set(ox, 0.92, -3.45);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.18, 0.66), chromeMat);
        cap.position.set(ox, 1.38, -3.45);
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.25, 8), flameMat);
        flame.rotation.x = -Math.PI / 2;
        flame.position.set(ox, 0.52, -4.15);
        flame.visible = false;
        nitroFlames.push(flame);
        exhaustOffsets.push(new THREE.Vector3(ox, 0.45, -3.65));
        leanGroup.add(motor, cap, flame);
      });
    }
  }

  const applyPaint = (newPaintId: PaintColorId) => {
    const p = PAINT_COLORS[newPaintId];
    bodyMat.color.setHex(p.hex);
    bodyMat.metalness = p.metalness;
    bodyMat.roughness = p.roughness;
    bodyMat.clearcoat = p.finish === 'Matte' ? 0.12 : 1.0;
  };

  const applyUnderglow = (ugId: UnderglowId) => {
    if (!underglowMesh) return;
    if (ugId === 'none') {
      underglowMesh.visible = false;
      return;
    }
    (underglowMesh.material as THREE.MeshBasicMaterial).color.setHex(UNDERGLOW_COLORS[ugId].hex);
    underglowMesh.visible = true;
  };

  const applyRimStyle = (rId: RimStyleId) => {
    const r = RIM_STYLES[rId];
    rimMat.color.setHex(r.hex);
    hubMat.color.setHex(r.hubHex);
  };

  const setDriverVisible = (visible: boolean) => {
    if (driverFigure) driverFigure.visible = visible;
  };

  const setBraking = (braking: boolean) => {
    taillightMat.emissiveIntensity = braking ? 5.2 : 1.5;
  };

  applyUnderglow(underglowId);

  return {
    id,
    name,
    type,
    group,
    leanGroup,
    bodyMaterials: [bodyMat],
    rimMaterials: [rimMat],
    hubMaterials: [hubMat],
    wheels,
    frontWheelPivots,
    mainRotor,
    tailRotor,
    nitroFlames,
    exhaustOffsets,
    driverFigure,
    underglowMesh,
    headlightMat,
    taillightMat,
    shadowPlane,
    applyPaint,
    applyUnderglow,
    applyRimStyle,
    setDriverVisible,
    setBraking,
  };
}

export function createPoliceCar(textures: ProceduralTextureSet): PoliceCarRig {
  const group = new THREE.Group();
  const shadowPlane = makeContactShadow(textures.contactShadow, 3.0, 5.4);
  group.add(shadowPlane);

  const blackMat = new THREE.MeshPhysicalMaterial({
    color: 0x11151f,
    metalness: 0.45,
    roughness: 0.22,
    roughnessMap: textures.carFlakeRoughness,
    clearcoat: 0.9,
  });
  const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, metalness: 0.2, roughness: 0.2, clearcoat: 0.85 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0c1320, roughness: 0.08, metalness: 0.6, opacity: 0.65, transparent: true });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.2, metalness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.25, metalness: 0.85 });
  const hubMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5 });
  const hlMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 2.0 });
  const tlMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.8 });
  const redBeaconMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xff1111, emissiveIntensity: 3.5 });
  const blueBeaconMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x2563eb, emissiveIntensity: 3.5 });

  const hullGeo = createExtrudedProfile(
    [
      [-2.42, 0.38],
      [2.44, 0.38],
      [2.38, 0.96],
      [1.1, 1.08],
      [-2.36, 1.04],
    ],
    2.14,
    0.1,
  );
  const hull = new THREE.Mesh(hullGeo, blackMat);
  hull.castShadow = true;
  const whiteDoors = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.64, 1.82), whiteMat);
  whiteDoors.position.set(0, 0.72, -0.15);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.56, 2.15), whiteMat);
  cabin.position.set(0, 1.34, -0.2);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.42, 1.98), glassMat);
  glass.position.set(0, 1.32, -0.2);
  const pushBar = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.42, 0.22), chromeMat);
  pushBar.position.set(0, 0.68, 2.52);

  const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.26), blackMat);
  barBase.position.set(0, 1.66, -0.1);
  const redBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.24), redBeaconMat);
  redBeacon.position.set(-0.34, 1.76, -0.1);
  const blueBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.24), blueBeaconMat);
  blueBeacon.position.set(0.34, 1.76, -0.1);

  const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.08), hlMat);
  hlL.position.set(-0.72, 0.82, 2.44);
  const hlR = hlL.clone();
  hlR.position.x = 0.72;
  const tl = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 0.08), tlMat);
  tl.position.set(0, 0.82, -2.44);

  group.add(hull, whiteDoors, cabin, glass, pushBar, barBase, redBeacon, blueBeacon, hlL, hlR, tl);

  const wheels: THREE.Object3D[] = [];
  [
    [-1.08, 0.42, 1.48],
    [1.08, 0.42, 1.48],
    [-1.08, 0.42, -1.52],
    [1.08, 0.42, -1.52],
  ].forEach(([x, y, z]) => {
    const w = buildWheel(0.42, 0.3, rimMat, hubMat);
    w.position.set(x, y, z);
    group.add(w);
    wheels.push(w);
  });

  return { group, wheels, bodyMat: blackMat, redBeaconMat, blueBeaconMat, shadowPlane };
}

/**
 * Next-Gen Curved Multi-Layered Palm Tree (NO cones!)
 * Built with curved TubeGeometry trunk mapped with fibrous ringed bark +
 * 10 arched curved feather-leaflet palm fronds + coconut cluster.
 */
export function createPalmTreeGroup(textures: ProceduralTextureSet): THREE.Group {
  const palm = new THREE.Group();

  const trunkMat = new THREE.MeshStandardMaterial({
    map: textures.palmBark,
    roughness: 0.9,
    metalness: 0.02,
  });
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.32, 3.0, 0.12),
    new THREE.Vector3(0.75, 6.2, 0.18),
    new THREE.Vector3(0.95, 8.8, 0.08),
  ]);
  const trunkGeo = new THREE.TubeGeometry(curve, 12, 0.32, 8, false);
  // Taper trunk gently from base to crown
  const tPos = trunkGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const y = tPos.getY(i);
    const pt = curve.getPoint(THREE.MathUtils.clamp(y / 8.8, 0, 1));
    const scale = 1.25 - (y / 8.8) * 0.55;
    tPos.setX(i, pt.x + (tPos.getX(i) - pt.x) * scale);
    tPos.setZ(i, pt.z + (tPos.getZ(i) - pt.z) * scale);
  }
  trunkGeo.computeVertexNormals();
  const trunkMesh = new THREE.Mesh(trunkGeo, trunkMat);
  trunkMesh.castShadow = true;
  palm.add(trunkMesh);

  // Coconut cluster under crown
  const crownTop = new THREE.Group();
  crownTop.position.set(0.95, 8.75, 0.08);
  const cocoMat = new THREE.MeshStandardMaterial({ color: 0x4f351e, roughness: 0.8 });
  for (let c = 0; c < 4; c++) {
    const a = (c / 4) * Math.PI * 2;
    const coco = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), cocoMat);
    coco.position.set(Math.cos(a) * 0.28, -0.25, Math.sin(a) * 0.28);
    crownTop.add(coco);
  }

  // Curved arched feather-frond blade geometry
  const frondGeo = new THREE.PlaneGeometry(1.75, 4.4, 2, 7);
  frondGeo.translate(0, 2.2, 0);
  const fPos = frondGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const fy = fPos.getY(i);
    const t = fy / 4.4;
    // Graceful parabolic arch curving outward and drooping at the tip
    const droopZ = -t * t * 2.1;
    const archY = fy * 0.92;
    fPos.setY(i, archY);
    fPos.setZ(i, fPos.getZ(i) + droopZ);
  }
  frondGeo.computeVertexNormals();

  const frondMat = new THREE.MeshStandardMaterial({
    map: textures.palmFrond,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.65,
    metalness: 0.04,
  });

  // 2 layered rings of curved fronds (6 lower drooping + 5 upper lifted)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const frond = new THREE.Mesh(frondGeo, frondMat);
    frond.rotation.order = 'YXZ';
    frond.rotation.y = a;
    frond.rotation.x = 0.85;
    frond.castShadow = true;
    crownTop.add(frond);
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.35;
    const frond = new THREE.Mesh(frondGeo, frondMat);
    frond.scale.setScalar(0.84);
    frond.rotation.order = 'YXZ';
    frond.rotation.y = a;
    frond.rotation.x = 0.48;
    crownTop.add(frond);
  }

  palm.add(crownTop);
  return palm;
}

export function createFireHydrant(): THREE.Group {
  const g = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.4 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.25, metalness: 0.85 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.95, 10), redMat);
  body.position.y = 0.48;
  body.castShadow = true;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), redMat);
  dome.position.y = 0.96;
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.64, 8), capMat);
  nozzle.rotation.z = Math.PI / 2;
  nozzle.position.y = 0.68;
  const topNut = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.14, 6), capMat);
  topNut.position.y = 1.18;
  g.add(body, dome, nozzle, topNut);
  return g;
}

export function createSupplyCrate(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const crateMat = new THREE.MeshStandardMaterial({ map: textures.crateWood, roughness: 0.82, metalness: 0.05 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), crateMat);
  box.position.y = 0.75;
  box.castShadow = true;
  box.receiveShadow = true;
  g.add(box);
  return g;
}

export function createDestructibleLamp(bulbMat: THREE.MeshStandardMaterial): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x242b38, roughness: 0.42, metalness: 0.78 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 7.2, 8), poleMat);
  pole.position.y = 3.6;
  pole.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 0.14), poleMat);
  arm.position.set(0.85, 7.1, 0);
  const fixture = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.16, 0.35), poleMat);
  fixture.position.set(1.6, 7.05, 0);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), bulbMat);
  bulb.position.set(1.6, 6.9, 0);
  g.add(pole, arm, fixture, bulb);
  return g;
}

export function createStreetBench(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.crateWood, roughness: 0.75 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.45, metalness: 0.8 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.65), woodMat);
  seat.position.y = 0.52;
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.48, 0.1), woodMat);
  back.position.set(0, 0.88, -0.28);
  back.rotation.x = -0.15;
  [-0.9, 0.9].forEach((x) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, 0.58), ironMat);
    leg.position.set(x, 0.26, 0);
    g.add(leg);
  });
  g.add(seat, back);
  return g;
}

export function createCashBriefcase(): THREE.Group {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0x78350f,
    emissiveIntensity: 0.55,
    metalness: 0.9,
    roughness: 0.2,
  });
  const greenMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x065f46,
    emissiveIntensity: 0.45,
    roughness: 0.4,
  });
  const caseBody = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 0.38), goldMat);
  const cashBand = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.18, 0.42), greenMat);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 6, 12, Math.PI), goldMat);
  handle.position.y = 0.38;
  g.add(caseBody, cashBand, handle);
  return g;
}

export function createStuntRamp(width = 9, length = 14, height = 3.8): THREE.Group {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(length, 0);
  shape.lineTo(length, height);
  shape.closePath();

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
  extrudeGeo.center();
  extrudeGeo.rotateY(-Math.PI / 2);
  extrudeGeo.computeBoundingBox();
  const minY = extrudeGeo.boundingBox!.min.y;
  extrudeGeo.translate(0, -minY, 0);

  const rampMat = new THREE.MeshStandardMaterial({ color: 0x262b38, roughness: 0.65, metalness: 0.25 });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.75,
    roughness: 0.3,
  });
  const mesh = new THREE.Mesh(extrudeGeo, rampMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);

  [-width / 2 + 0.22, width / 2 - 0.22].forEach((x) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, Math.hypot(length, height)), stripeMat);
    rail.position.set(x, height / 2 + 0.12, 0);
    rail.rotation.x = -Math.atan2(height, length);
    g.add(rail);
  });
  return g;
}

export function createRoyalMansion(textures: ProceduralTextureSet): {
  group: THREE.Group;
  fountainGroup: THREE.Group;
  fountainWater: THREE.Mesh;
  archGroup: THREE.Group;
} {
  const group = new THREE.Group();

  const marbleWallMat = new THREE.MeshStandardMaterial({
    map: textures.marble,
    color: 0xf7f2ea,
    roughness: 0.34,
    metalness: 0.08,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf5b82e, roughness: 0.18, metalness: 0.94 });
  const darkTrim = new THREE.MeshStandardMaterial({ color: 0x1b202b, roughness: 0.45, metalness: 0.35 });
  const windowMat = new THREE.MeshPhysicalMaterial({
    color: 0x1c3554,
    emissive: 0x5c3c16,
    emissiveIntensity: 0.55,
    roughness: 0.1,
    metalness: 0.82,
    clearcoat: 1.0,
  });
  const poolMat = new THREE.MeshPhysicalMaterial({
    color: 0x06b6d4,
    emissive: 0x0891b2,
    emissiveIntensity: 0.3,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
  });

  const terrace = new THREE.Mesh(
    new THREE.BoxGeometry(62, 0.6, 56),
    new THREE.MeshStandardMaterial({ map: textures.marble, roughness: 0.36, metalness: 0.06 }),
  );
  terrace.position.set(0, 0.3, 4);
  terrace.receiveShadow = true;
  group.add(terrace);

  const mainWing = new THREE.Mesh(new THREE.BoxGeometry(36, 12.5, 18), marbleWallMat);
  mainWing.position.set(0, 6.85, -12);
  mainWing.castShadow = true;
  mainWing.receiveShadow = true;
  group.add(mainWing);

  const penthouse = new THREE.Mesh(new THREE.BoxGeometry(22, 6.4, 13), marbleWallMat);
  penthouse.position.set(0, 16.2, -13);
  penthouse.castShadow = true;
  group.add(penthouse);

  const trim1 = new THREE.Mesh(new THREE.BoxGeometry(37.2, 0.7, 19.2), goldMat);
  trim1.position.set(0, 13.1, -12);
  const trim2 = new THREE.Mesh(new THREE.BoxGeometry(23.2, 0.65, 14.2), goldMat);
  trim2.position.set(0, 19.4, -13);
  group.add(trim1, trim2);

  const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(16, 0.9, 7.5), marbleWallMat);
  porticoRoof.position.set(0, 8.8, -0.5);
  porticoRoof.castShadow = true;
  const balconyRailFront = new THREE.Mesh(new THREE.BoxGeometry(16, 0.9, 0.22), goldMat);
  balconyRailFront.position.set(0, 9.7, 3.15);
  const balconyRailL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.9, 7.2), goldMat);
  balconyRailL.position.set(-7.9, 9.7, -0.4);
  const balconyRailR = balconyRailL.clone();
  balconyRailR.position.x = 7.9;
  group.add(porticoRoof, balconyRailFront, balconyRailL, balconyRailR);

  [-6.4, -3.8, -1.4, 1.4, 3.8, 6.4].forEach((x) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 8.2, 12), marbleWallMat);
    col.position.set(x, 4.7, 2.4);
    col.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.4, 1.2), goldMat);
    cap.position.set(x, 8.4, 2.4);
    group.add(col, cap);
  });

  const door = new THREE.Mesh(new THREE.BoxGeometry(4.4, 5.8, 0.4), goldMat);
  door.position.set(0, 3.5, -2.9);
  group.add(door);

  [-11.5, 11.5].forEach((x) => {
    const winLower = new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.2, 0.4), windowMat);
    winLower.position.set(x, 4.4, -2.9);
    const winUpper = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.8, 0.4), windowMat);
    winUpper.position.set(x, 10.2, -2.9);
    const sideBalcony = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.35, 2.2), marbleWallMat);
    sideBalcony.position.set(x, 8.1, -1.8);
    const sideRail = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.7, 0.16), goldMat);
    sideRail.position.set(x, 8.65, -0.75);
    group.add(winLower, winUpper, sideBalcony, sideRail);
  });

  const pentWin = new THREE.Mesh(new THREE.BoxGeometry(15.5, 4.2, 0.4), windowMat);
  pentWin.position.set(0, 16.2, -6.4);
  group.add(pentWin);

  const marqueeMat = new THREE.MeshStandardMaterial({
    map: textures.sheruSign,
    emissive: 0xf59e0b,
    emissiveMap: textures.sheruSign,
    emissiveIntensity: 0.82,
    roughness: 0.25,
  });
  const marquee = new THREE.Mesh(new THREE.BoxGeometry(15, 3.6, 0.6), marqueeMat);
  marquee.position.set(0, 21.6, -6.5);
  group.add(marquee);

  const poolRim = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.7, 18.5), marbleWallMat);
  poolRim.position.set(20, 0.65, 12);
  const poolWater = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.2, 17.2), poolMat);
  poolWater.position.set(20, 1.02, 12);
  group.add(poolRim, poolWater);

  const heliBase = new THREE.Mesh(new THREE.CylinderGeometry(11, 11.5, 0.75, 24), darkTrim);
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

  const padLightMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.2,
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), padLightMat);
    lamp.position.set(-24 + Math.cos(a) * 10.6, 1.18, 12 + Math.sin(a) * 10.6);
    group.add(lamp);
  }

  [-10, 10].forEach((x) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 5.2, 2.2), marbleWallMat);
    pillar.position.set(x, 2.9, 31.5);
    pillar.castShadow = true;
    const lionOrb = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 12), goldMat);
    lionOrb.position.set(x, 6.2, 31.5);
    group.add(pillar, lionOrb);
  });

  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0, 0.6, 15.5);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 0.9, 20), marbleWallMat);
  basin.position.y = 0.45;
  const basinWater = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.8, 0.2, 20), poolMat);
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

  const archGroup = new THREE.Group();
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(22.4, 1.6, 2.4), goldMat);
  archBeam.position.set(0, 7.6, 31.5);
  archBeam.castShadow = true;
  const archCrown = new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), goldMat);
  archCrown.position.set(0, 9.6, 31.5);
  archGroup.add(archBeam, archCrown);
  archGroup.visible = false;
  group.add(archGroup);

  return { group, fountainGroup, fountainWater, archGroup };
}

export function createLuxuryYacht(): THREE.Group {
  const yacht = new THREE.Group();
  const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.18, metalness: 0.15, clearcoat: 0.9 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf5b82e, roughness: 0.2, metalness: 0.92 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.08, metalness: 0.8, clearcoat: 1.0 });
  const teakMat = new THREE.MeshStandardMaterial({ color: 0x9a6b3e, roughness: 0.72, metalness: 0.04 });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.8, 22), whiteMat);
  hull.position.set(0, 1.2, 0);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(5.1, 8.5, 4), whiteMat);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.z = Math.PI / 4;
  bow.scale.set(1.0, 1.0, 0.42);
  bow.position.set(0, 1.3, 14.5);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.2, 20), teakMat);
  deck.position.set(0, 2.7, 0);
  const cabin1 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.6, 12.5), whiteMat);
  cabin1.position.set(0, 4.0, -1.2);
  const cabinGlass = new THREE.Mesh(new THREE.BoxGeometry(5.75, 1.2, 10.5), glassMat);
  cabinGlass.position.set(0, 4.1, -0.6);
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.0, 6.8), whiteMat);
  bridge.position.set(0, 6.2, -2.0);
  const goldStripe = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.35, 22.2), goldMat);
  goldStripe.position.set(0, 2.1, 0);

  yacht.add(hull, bow, deck, cabin1, cabinGlass, bridge, goldStripe);
  return yacht;
}

export interface ArmoredTruckRig {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  beaconMat: THREE.MeshStandardMaterial;
  rearDoorLeft: THREE.Group;
  rearDoorRight: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  setDoorsOpen: (open: boolean) => void;
}

export function createArmoredCashTruck(textures: ProceduralTextureSet): ArmoredTruckRig {
  const group = new THREE.Group();
  const shadow = makeContactShadow(textures.contactShadow, 3.6, 7.6);
  group.add(shadow);

  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x16382b, // Securicor Armored Deep Green
    roughness: 0.42,
    metalness: 0.55,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf5b82e,
    roughness: 0.24,
    metalness: 0.88,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x1e2430,
    roughness: 0.5,
    metalness: 0.65,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.16,
    metalness: 0.92,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1220,
    roughness: 0.08,
    metalness: 0.5,
    clearcoat: 0.9,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  // Heavy lower chassis frame
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.56, 6.7), steelMat);
  chassis.position.set(0, 0.68, 0);
  chassis.castShadow = true;
  group.add(chassis);

  // Armored rear vault cargo box
  const vault = new THREE.Mesh(new THREE.BoxGeometry(2.62, 2.38, 4.42), armorMat);
  vault.position.set(0, 2.12, -1.05);
  vault.castShadow = true;
  vault.receiveShadow = true;
  group.add(vault);

  // Ribbed armor side plates & gold Securicor security band
  [-1.33, 1.33].forEach((sx) => {
    const goldBand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 4.46), goldMat);
    goldBand.position.set(sx, 2.08, -1.05);
    group.add(goldBand);
    for (let z = -2.8; z <= 0.8; z += 0.9) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.1, 0.14), steelMat);
      rib.position.set(sx, 2.1, z);
      group.add(rib);
    }
    // Armored gun-port slit window
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.72), glassMat);
    slit.position.set(sx, 2.68, -0.4);
    group.add(slit);
  });

  // Forward armored cab & hood
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.44, 2.05, 1.78), armorMat);
  cab.position.set(0, 1.92, 1.98);
  cab.castShadow = true;
  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.26, 1.05, 1.24), armorMat);
  hood.position.set(0, 1.38, 3.16);
  hood.castShadow = true;
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.62, 0.12), glassMat);
  windshield.position.set(0, 2.34, 2.86);
  windshield.rotation.x = -0.16;
  group.add(cab, hood, windshield);

  // Heavy front ramming bullbar & grille
  const bullbar = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.56, 0.28), steelMat);
  bullbar.position.set(0, 0.98, 3.84);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.62, 0.12), chromeMat);
  grille.position.set(0, 1.36, 3.79);
  group.add(bullbar, grille);

  // Headlights & amber roof strobes
  const hlMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 1.2 });
  [-0.92, 0.92].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.1), hlMat);
    hl.position.set(hx, 1.28, 3.8);
    const strobe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.22, 10), beaconMat);
    strobe.position.set(hx * 0.7, 3.42, 1.85);
    group.add(hl, strobe);
  });

  // Roof escape hatch & AC unit
  const hatch = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.18, 1.15), steelMat);
  hatch.position.set(0, 3.38, -1.2);
  group.add(hatch);

  // Articulated rear vault double doors (swing open when blown!)
  const rearDoorLeft = new THREE.Group();
  rearDoorLeft.position.set(-1.26, 2.1, -3.28);
  const doorMeshL = new THREE.Mesh(new THREE.BoxGeometry(1.22, 2.12, 0.16), steelMat);
  doorMeshL.position.x = 0.61;
  const barL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.6, 0.22), goldMat);
  barL.position.x = 1.08;
  rearDoorLeft.add(doorMeshL, barL);

  const rearDoorRight = new THREE.Group();
  rearDoorRight.position.set(1.26, 2.1, -3.28);
  const doorMeshR = new THREE.Mesh(new THREE.BoxGeometry(1.22, 2.12, 0.16), steelMat);
  doorMeshR.position.x = -0.61;
  const barR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.6, 0.22), goldMat);
  barR.position.x = -1.08;
  rearDoorRight.add(doorMeshR, barR);
  group.add(rearDoorLeft, rearDoorRight);

  // 4 Heavy-duty armored wheels
  const wheels: THREE.Object3D[] = [];
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.85 });
  const hubMat = new THREE.MeshStandardMaterial({ color: 0xf5b82e, roughness: 0.25, metalness: 0.9 });
  [
    [-1.34, 0.56, 2.35],
    [1.34, 0.56, 2.35],
    [-1.34, 0.56, -1.95],
    [1.34, 0.56, -1.95],
  ].forEach(([wx, wy, wz]) => {
    const w = buildWheel(0.56, 0.42, rimMat, hubMat);
    w.position.set(wx, wy, wz);
    group.add(w);
    wheels.push(w);
  });

  return {
    group,
    wheels,
    beaconMat,
    rearDoorLeft,
    rearDoorRight,
    bodyMat: armorMat,
    setDoorsOpen(open: boolean) {
      rearDoorLeft.rotation.y = open ? -2.05 : 0;
      rearDoorRight.rotation.y = open ? 2.05 : 0;
    },
  };
}

export interface PoliceChopperRig {
  group: THREE.Group;
  mainRotor: THREE.Group;
  tailRotor: THREE.Group;
  spotlightPivot: THREE.Group;
  redMat: THREE.MeshStandardMaterial;
  blueMat: THREE.MeshStandardMaterial;
}

export function createPoliceChopper(): PoliceChopperRig {
  const group = new THREE.Group();

  const navyMat = new THREE.MeshStandardMaterial({ color: 0x101c30, roughness: 0.32, metalness: 0.65 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.34, metalness: 0.25 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.6, metalness: 0.45 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1628,
    roughness: 0.08,
    metalness: 0.5,
    clearcoat: 1.0,
  });
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 1.4,
  });
  const blueMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: 0x3b82f6,
    emissiveIntensity: 1.4,
  });

  // Fuselage cabin & nose
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.85, 5.1), navyMat);
  body.position.set(0, 1.6, 0);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.42, 4.9), whiteMat);
  stripe.position.set(0, 1.45, 0);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.15, 14, 10), glassMat);
  nose.scale.set(1.0, 0.82, 1.35);
  nose.position.set(0, 1.65, 2.35);
  group.add(body, stripe, nose);

  // Tail boom & vertical stabilizer
  const tailBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.48, 5.4, 10), navyMat);
  tailBoom.rotation.x = Math.PI / 2;
  tailBoom.position.set(0, 1.95, -4.9);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.65, 1.05), whiteMat);
  fin.position.set(0, 2.45, -7.35);
  group.add(tailBoom, fin);

  // Landing skids
  [-1.25, 1.25].forEach((sx) => {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.6, 8), darkMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(sx, 0.15, 0.2);
    const strutF = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.1, 6), darkMat);
    strutF.position.set(sx * 0.85, 0.65, 1.2);
    strutF.rotation.z = sx > 0 ? 0.35 : -0.35;
    const strutB = strutF.clone();
    strutB.position.z = -1.1;
    group.add(skid, strutF, strutB);
  });

  // Belly red/blue pursuit beacons
  const redLamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), redMat);
  redLamp.position.set(-0.7, 0.68, 1.2);
  const blueLamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), blueMat);
  blueLamp.position.set(0.7, 0.68, 1.2);
  group.add(redLamp, blueLamp);

  // Main 4-blade rotor
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.85, 10), darkMat);
  mast.position.set(0, 2.9, -0.2);
  group.add(mast);
  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 3.3, -0.2);
  const blade1 = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.06, 0.32), darkMat);
  const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 9.2), darkMat);
  mainRotor.add(blade1, blade2);
  group.add(mainRotor);

  // Tail rotor
  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.24, 2.6, -7.45);
  const tb1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.65, 0.16), darkMat);
  const tb2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 1.65), darkMat);
  tailRotor.add(tb1, tb2);
  group.add(tailRotor);

  // Nose-mounted Searchlight Pivot + Translucent Volumetric Beam Cone!
  const spotlightPivot = new THREE.Group();
  spotlightPivot.position.set(0, 0.72, 2.55);
  const emitter = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xfef9c3 }),
  );
  // Cone points along +Z so lookAt() aims the spotlight beam directly onto the player!
  const coneGeo = new THREE.ConeGeometry(7.2, 46, 20, 1, true);
  coneGeo.translate(0, -23, 0);
  coneGeo.rotateX(-Math.PI / 2);
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const beamMesh = new THREE.Mesh(coneGeo, coneMat);
  spotlightPivot.add(emitter, beamMesh);
  group.add(spotlightPivot);

  return { group, mainRotor, tailRotor, spotlightPivot, redMat, blueMat };
}

