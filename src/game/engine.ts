import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SheruAudio } from './audio';
import { InteractableSpot, InteriorZone } from './interiors';
import {
  ArmoredTruckRig,
  createArmoredCashTruck,
  createCashBriefcase,
  createNpcCharacter,
  createPoliceCar,
  createPoliceChopper,
  createSheruCharacter,
  createVehicleModel,
  CustomGltfActor,
  GltfLocomotionState,
  loadCustomGltfCharacter,
  NpcCharacterRig,
  PoliceCarRig,
  PoliceChopperRig,
  SheruCharacterRig,
  VehicleRig,
} from './models';
import {
  clearCustomGlbModel,
  loadCustomGlbModel,
  loadSaveData,
  persistSaveData,
  resetSaveData,
  saveCustomGlbModel,
} from './storage';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import {
  ActiveMissionState,
  CameraViewMode,
  formatRupees,
  GameHudSnapshot,
  getRankTitle,
  GraphicsQuality,
  MinimapMarker,
  MissionDef,
  MISSIONS,
  NearbyInteraction,
  NpcDialogueState,
  OUTFITS,
  OutfitId,
  PaintColorId,
  PROTAGONISTS,
  ProtagonistId,
  RADIO_STATIONS,
  RadioStationId,
  RIM_STYLES,
  RimStyleId,
  SaveData,
  SocialPost,
  TeleportZone,
  TimeOfDay,
  UNDERGLOW_COLORS,
  UnderglowId,
  VEHICLE_CATALOG,
  WeaponId,
  WEAPONS,
  WeatherMode,
} from './types';
import {
  AIRPORT_POS,
  ARMORY_POS,
  BANK_POS,
  BAZAAR_POS,
  buildSheruWorld,
  DestructibleProp,
  DINER_ROBBERY_POS,
  GAON_VILLAGE_POS,
  getZoneName,
  GRASSRIVERS_POS,
  groundHeightAt,
  KEYS_POS,
  LIQUOR_ROBBERY_POS,
  MALIBU_CLUB_POS,
  OCEAN_VIEW_POS,
  PAY_AND_SPRAY_POS,
  PETROL_PUMP_POS,
  POLICE_THANA_POS,
  PORT_POS,
  WorldRefs,
} from './world';

interface WorldVehicle {
  rig: VehicleRig;
  configId: string;
  homeX: number;
  homeZ: number;
  homeHeading: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  heading: number;
  speed: number;
  prevSpeed: number;
  steerAngle: number;
  rotorSpeed: number;
  airTime: number;
  maxSpeed: number;
  accel: number;
  turnSpeed: number;
  hp: number;
  destroyed: boolean;
  respawnTimer: number;
  smokeAccum: number;
  exhaustAccum: number;
}

interface TrafficCar {
  rig: VehicleRig;
  axis: 'x' | 'z';
  laneCoord: number;
  pos: number;
  dir: 1 | -1;
  baseSpeed: number;
  curSpeed: number;
  minLimit: number;
  maxLimit: number;
  hitCooldown: number;
  hp: number;
  destroyed: boolean;
  respawnTimer: number;
  smokeAccum: number;
}

interface PedestrianAgent {
  rig: NpcCharacterRig;
  x: number;
  z: number;
  heading: number;
  walkPhase: number;
  panicTimer: number;
  axis: 'x' | 'z';
  dir: 1 | -1;
}

interface RivalEnemy {
  rig: NpcCharacterRig;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotVelX: number;
  rotVelZ: number;
  heading: number;
  hp: number;
  maxHp: number;
  walkPhase: number;
  hurtTimer: number;
  attackCooldown: number;
  defeated: boolean;
  ragdollTimer: number;
}

interface PoliceAgent {
  rig: PoliceCarRig;
  x: number;
  z: number;
  heading: number;
  speed: number;
  ramCooldown: number;
  hp: number;
  smokeAccum: number;
}

interface FreeCashItem {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  collected: boolean;
  respawnTimer: number;
  amount?: number;
  oneShot?: boolean;
}

interface MissionTargetMesh {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  collected: boolean;
}

interface ParticleBurst {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  grow: number;
  life: number;
  maxLife: number;
}

interface BulletTracer {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface RocketProjectile {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  smokeAccum: number;
}

interface ExplosionEffect {
  sphere: THREE.Mesh;
  ring: THREE.Mesh;
  life: number;
  maxLife: number;
  radius: number;
}

export interface VirtualInputState {
  stickX: number; // -1..1 (left..right)
  stickY: number; // -1..1 (down/back..up/forward)
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  jumpUp: boolean;
  boostDown: boolean;
  fire: boolean;
}

// Pre-allocated scratch vectors (zero per-frame GC churn)
const _camDesired = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _tmpVec = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _aimOrigin = new THREE.Vector3();
const _aimDir = new THREE.Vector3();
const _muzzleWorld = new THREE.Vector3();
const _hitPoint = new THREE.Vector3();
const _tracerMid = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);

// Shared reusable lightweight particle geometries
const _boxParticleGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
const _smokeSphereGeo = new THREE.SphereGeometry(0.36, 7, 7);
const _waterDropGeo = new THREE.BoxGeometry(0.24, 0.44, 0.24);
const _tracerUnitGeo = new THREE.CylinderGeometry(0.032, 0.032, 1, 6);
const _explosionSphereGeo = new THREE.SphereGeometry(1, 16, 12);
const _explosionRingGeo = new THREE.RingGeometry(0.7, 1.15, 24);
_explosionRingGeo.rotateX(-Math.PI / 2);

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class SheruGameEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: GameHudSnapshot) => void;
  private onUiPanelRequest: ((panel: 'empire' | 'weapons') => void) | null = null;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextureSet;
  private world: WorldRefs;
  private audio: SheruAudio;

  private save: SaveData;
  private started = false;
  private paused = false;
  private loadingProgress = 18;
  private loadingStage = 'Initializing 3D World & Shaders...';
  private bootTimer = 0;
  private graphicsQuality: GraphicsQuality = 'high';
  private lodCullMult = 1.0;
  private lodAccum = 0;
  private disposed = false;
  private frameId = 0;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private hudEmitAccum = 0;

  // Player state
  private sheru: SheruCharacterRig;
  private playerX = 0;
  private playerY = 0;
  private playerZ = -70;
  private playerVy = 0;
  private playerHeading = 0;
  private prevPlayerHeading = 0;
  private playerSpeed = 0;
  private health = 100;
  private armor = 100;
  private stamina = 100;
  private walkCycle = 0;
  private lastFootstepHalf = 0;
  private npcDialogue: NpcDialogueState | null = null;
  private npcDialogueTimer = 0;
  private bazaarCooldown = 0;
  private villageCooldown = 0;
  private npcTipCooldown = 0;
  private petrolCooldown = 0;
  private customGltfActor: CustomGltfActor | null = null;
  private customModelName: string | null = null;

  // Weapons, combat & aiming
  private activeWeapon: WeaponId = 'fists';
  private fireCooldown = 0;
  private muzzleFlashTimer = 0;
  private recoilBloom = 0;
  private hitMarkerTimer = 0;
  private camShakeTimer = 0;
  private mouseFireHeld = false;
  private attackTimer = 0;
  private comboStep = 0;
  private comboResetTimer = 0;
  private enterAnimTimer = 0;
  private pendingEnterVehicle: WorldVehicle | null = null;

  // Projectiles & combat VFX
  private tracers: BulletTracer[] = [];
  private rockets: RocketProjectile[] = [];
  private explosions: ExplosionEffect[] = [];

  // Vehicles
  private vehicles: WorldVehicle[] = [];
  private activeVehicle: WorldVehicle | null = null;
  private nitro = 100;
  private rpmPct = 14;
  private gear = 'N';

  // Camera modes & interior awareness
  private cameraMode: CameraViewMode = 'close';
  private activeInterior: InteriorZone | null = null;
  private indoorCamBlend = 0;
  private bankVaultCooldown = 0;

  // Roar shockwave
  private roarCooldown = 0;
  private roarRing: THREE.Mesh;
  private roarAnim = 0;

  // Living city: Traffic, Pedestrians, Police & Wanted System
  private traffic: TrafficCar[] = [];
  private pedestrians: PedestrianAgent[] = [];
  private police: PoliceAgent[] = [];
  private wantedLevel = 0;
  private wantedEvadeTimer = 0;
  private chaosCooldown = 0;
  private payAndSprayCooldown = 0;

  // Missions & Rivals
  private freeCash: FreeCashItem[] = [];
  private particles: ParticleBurst[] = [];
  private activeMissionDef: MissionDef | null = null;
  private missionTargets: MissionTargetMesh[] = [];
  private rivals: RivalEnemy[] = [];
  private missionTimeLeft = 0;
  private missionCollected = 0;
  private missionBeaconBeam: THREE.Mesh;
  private worldMissionBeacon: THREE.Group;

  // GTA VI GPS Waypoint Beacon
  private waypoint: { x: number; z: number } | null = null;
  private waypointBeacon: THREE.Group;

  // GTA VI Features: Dual Protagonist Switching, Slow-Mo Focus, Leonida Weather, Robberies & Viral Social Feed
  private activeProtagonist: ProtagonistId = 'sheru';
  private protagonistCoords: Record<ProtagonistId, { x: number; z: number; heading: number }> = {
    sheru: { x: 0, z: -70, heading: 0 },
    lucia: { x: -24, z: 118, heading: Math.PI },
    jason: { x: 0, z: 234, heading: Math.PI },
  };
  private switchCamTimer = 0;
  private switchCamFrom = new THREE.Vector3();
  private switchCamTo = new THREE.Vector3();
  private weather: WeatherMode = 'clear';
  private focusEnergy = 100;
  private focusActive = false;
  private liquorRobCooldown = 0;
  private dinerRobCooldown = 0;
  private stuntBanner: string | null = null;
  private stuntBannerTimer = 0;
  private driftTimer = 0;
  private driftCooldown = 0;

  // GTA VI Dynamic World Events: Roaming Armored Cash Truck & 3-Star Pursuit Helicopter
  private armoredTruck: {
    rig: ArmoredTruckRig;
    x: number;
    z: number;
    heading: number;
    hp: number;
    cracked: boolean;
    respawnTimer: number;
    wpIdx: number;
    ramCooldown: number;
  } | null = null;
  private readonly armoredRoute: Array<{ x: number; z: number }> = [
    { x: 64, z: 0 },
    { x: 64, z: 128 },
    { x: -64, z: 128 },
    { x: -64, z: 0 },
  ];
  private policeChopper: PoliceChopperRig;
  private chopperAngle = 0;
  private socialFeed: SocialPost[] = [
    {
      id: 'init-1',
      handle: '@OnlyInLeonida',
      caption: 'Someone just dropped a neon speedboat off Ocean Beach Pier at sunset!! Vice City never sleeps 🌴🔥',
      hashtag: '#ViceCityVI',
      location: 'Ocean Beach & Pier',
      views: '428K',
      likes: '62K',
      claimed: false,
      rewardCash: 8000,
      accent: '#f43f8e',
    },
    {
      id: 'init-2',
      handle: '@ViceCityRadar',
      caption: 'BREAKING: Private jet spotted landing at VCIA Runway 09 while supercars race down Ocean Drive!',
      hashtag: '#LeonidaLife',
      location: 'Vice City Intl Airport',
      views: '215K',
      likes: '31K',
      claimed: false,
      rewardCash: 6500,
      accent: '#22d3ee',
    },
    {
      id: 'init-3',
      handle: '@KeysChasers',
      caption: 'Overseas Highway bridge neon lights hitting different tonight heading down to Key Vice Lighthouse ✨',
      hashtag: '#LeonidaKeys',
      location: 'Overseas Highway',
      views: '189K',
      likes: '24K',
      claimed: false,
      rewardCash: 5000,
      accent: '#fbbf24',
    },
  ];
  private unreadSocialCount = 1;

  // Toast & Vice City Venue Cooldowns
  private toastText: string | null = null;
  private toastTone: 'gold' | 'green' | 'red' = 'gold';
  private toastTimer = 0;
  private clubCutCooldown = 0;
  private hotelBonusCooldown = 0;

  // Camera orbit (mouse & right-side touch drag) + Dynamic Time Cycle
  private camYawOffset = 0;
  private camPitchOffset = 0;
  private cameraSensitivity = 1.0;
  private autoTimeCycle = false;
  private autoCycleTimer = 0;
  private dragPointerId: number | null = null;
  private pointerDownX = 0;
  private pointerDownY = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerMovedDist = 0;

  // Input
  private keys = new Set<string>();
  private virtualInput: VirtualInputState = {
    stickX: 0,
    stickY: 0,
    forward: false,
    backward: false,
    left: false,
    right: false,
    jumpUp: false,
    boostDown: false,
    fire: false,
  };

  // Bound listeners
  private handleResizeBound: () => void;
  private handleKeyDownBound: (e: KeyboardEvent) => void;
  private handleKeyUpBound: (e: KeyboardEvent) => void;
  private handlePointerDownBound: (e: PointerEvent) => void;
  private handlePointerMoveBound: (e: PointerEvent) => void;
  private handlePointerUpBound: (e: PointerEvent) => void;
  private handleWheelBound: (e: WheelEvent) => void;
  private handleContextLostBound: (e: Event) => void;

  constructor(container: HTMLElement, onHudUpdate: (snapshot: GameHudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.save = loadSaveData();
    this.audio = new SheruAudio();
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.44;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(60, w / h, 0.25, 920);
    this.camera.position.set(14, 17, -50);

    this.textures = createProceduralTextures(this.renderer);
    this.world = buildSheruWorld(this.scene, this.textures, this.isSoftwareGl);
    this.world.applyTimeOfDay(this.save.timeOfDay);
    this.world.applyMansionLevel(this.save.mansionLevel);
    this.graphicsQuality = this.save.graphicsQuality ?? 'high';
    this.cameraSensitivity = this.save.cameraSensitivity ?? 1.0;
    this.autoTimeCycle = Boolean(this.save.autoTimeCycle);
    this.applyGraphicsPreset(this.graphicsQuality, false);

    this.sheru = createSheruCharacter(this.textures);
    this.sheru.applyOutfit(this.save.activeOutfit, this.save.hasCrown);
    this.sheru.setActiveWeapon(this.activeWeapon);
    this.playerX = 0;
    this.playerZ = -70;
    this.playerY = groundHeightAt(this.playerX, this.playerZ) + 0.6;
    this.sheru.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.scene.add(this.sheru.group);

    // Roar Shockwave Ring
    const ringGeo = new THREE.RingGeometry(0.8, 1.5, 32);
    ringGeo.rotateX(-Math.PI / 2);
    this.roarRing = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.roarRing.visible = false;
    this.scene.add(this.roarRing);

    // Active Mission Vertical Beam
    this.missionBeaconBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 2.2, 85, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.26,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.missionBeaconBeam.visible = false;
    this.scene.add(this.missionBeaconBeam);

    // Mansion Mission Hub Beacon
    this.worldMissionBeacon = this.createWorldMissionHub();
    this.worldMissionBeacon.position.set(11, groundHeightAt(11, -68) + 0.65, -68);
    this.scene.add(this.worldMissionBeacon);

    // GTA VI Neon Magenta GPS Waypoint Sky Pillar
    this.waypointBeacon = this.createWaypointBeacon();
    this.waypointBeacon.visible = false;
    this.scene.add(this.waypointBeacon);

    this.spawnInitialVehicles();
    this.spawnTraffic();
    this.spawnPedestrians();
    this.spawnFreeCashPickups();

    // Roaming Vice Securicor Armored Cash Truck
    const truckRig = createArmoredCashTruck(this.textures);
    truckRig.group.position.set(64, groundHeightAt(64, 18), 18);
    this.scene.add(truckRig.group);
    this.armoredTruck = {
      rig: truckRig,
      x: 64,
      z: 18,
      heading: 0,
      hp: 150,
      cracked: false,
      respawnTimer: 0,
      wpIdx: 1,
      ramCooldown: 0,
    };

    // Vice PD Air-1 Pursuit Helicopter (deploys at 3+ Wanted Stars)
    this.policeChopper = createPoliceChopper();
    this.policeChopper.group.visible = false;
    this.scene.add(this.policeChopper.group);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.handleResizeBound = this.onResize.bind(this);
    this.handleKeyDownBound = this.onKeyDown.bind(this);
    this.handleKeyUpBound = this.onKeyUp.bind(this);
    this.handlePointerDownBound = this.onPointerDown.bind(this);
    this.handlePointerMoveBound = this.onPointerMove.bind(this);
    this.handlePointerUpBound = this.onPointerUp.bind(this);
    this.handleWheelBound = this.onWheel.bind(this);
    this.handleContextLostBound = (e: Event) => e.preventDefault();

    window.addEventListener('resize', this.handleResizeBound);
    window.addEventListener('keydown', this.handleKeyDownBound);
    window.addEventListener('keyup', this.handleKeyUpBound);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDownBound);
    window.addEventListener('pointermove', this.handlePointerMoveBound);
    window.addEventListener('pointerup', this.handlePointerUpBound);
    window.addEventListener('pointercancel', this.handlePointerUpBound);
    this.renderer.domElement.addEventListener('wheel', this.handleWheelBound, { passive: true });
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLostBound);

    this.emitHud();
    void this.restoreOrAutoLoadCustomCharacter();
    this.startLoop();
  }

  private createWorldMissionHub(): THREE.Group {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.1, 0.14, 10, 28),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.2;
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.9, 1.9, 7, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    pillar.position.y = 3.6;
    g.add(ring, pillar);
    return g;
  }

  private createWaypointBeacon(): THREE.Group {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.6, 0.22, 10, 28),
      new THREE.MeshBasicMaterial({ color: 0xf43f8e }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.35;

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.5, 0.14, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
    );
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.y = 0.55;

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 2.2, 120, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xf43f8e,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    beam.position.y = 60;
    g.add(ring, innerRing, beam);
    return g;
  }

  private spawnInitialVehicles(): void {
    // Royal Hill Mansion Fleet + Iconic Vice City '86 Supercars!
    this.spawnVehicleAt('vice_infernus', -5.4, -71.5, 0.28, 'vice_cyan');
    this.spawnVehicleAt('sheru_gt', 7.8, -78, 0.22, this.save.vehiclePaint);
    this.spawnVehicleAt('sheru_suv', -8.6, -78, -0.22, 'obsidian');
    this.spawnVehicleAt('sheru_bike', 3.4, -74, 0.35, 'vice_pink');
    this.spawnVehicleAt('sheru_chopper', -24, -84, 0, 'gold');

    // Vice Ocean Drive Showcase Cars parked outside Ocean View Hotel & Malibu Club!
    this.spawnVehicleAt('vice_infernus', OCEAN_VIEW_POS.x + 8.5, OCEAN_VIEW_POS.z + 17.5, -Math.PI / 2, 'pearl', true);
    this.spawnVehicleAt('vice_convertible', MALIBU_CLUB_POS.x - 8.5, MALIBU_CLUB_POS.z + 17.5, Math.PI / 2, 'vice_pink', true);

    // GTA VI Leonida Outpost Showcase Rides (VCIA Airport, Port ViceCity, Leonida Keys!)
    this.spawnVehicleAt('vice_infernus', AIRPORT_POS.x - 6, AIRPORT_POS.z + 10, Math.PI, 'vice_pink', true);
    this.spawnVehicleAt('sheru_suv', PORT_POS.x + 4, PORT_POS.z + 10, -Math.PI / 2, 'gold', true);
    this.spawnVehicleAt('vice_convertible', KEYS_POS.x + 8, KEYS_POS.z + 4, Math.PI, 'vice_cyan', true);

    // GTA VI Drivable Watercraft on Caribbean Ocean & Biscayne Bay (Speedboats & Grassrivers Airboats!)
    this.spawnVehicleAt('vice_speedboat', 35, 174, 0, 'vice_cyan', true);
    this.spawnVehicleAt('vice_speedboat', -16, 214, Math.PI, 'vice_pink', true);
    this.spawnVehicleAt('leonida_airboat', -32, 162, 0.25, 'gold', true);
    this.spawnVehicleAt('leonida_airboat', 150, 96, -Math.PI / 2, 'emerald', true);

    // Indian District Vehicles (Bazaar Chowk, Sheru Nagar Police Thana, Gaon Village)
    this.spawnVehicleAt('sheru_bike', BAZAAR_POS.x + 15, BAZAAR_POS.z + 8, Math.PI / 2, 'crimson', true);
    this.spawnVehicleAt('sheru_suv', POLICE_THANA_POS.x - 15, POLICE_THANA_POS.z + 8, -Math.PI / 2, 'cobalt', true);
    this.spawnVehicleAt('sheru_bike', GAON_VILLAGE_POS.x + 10, GAON_VILLAGE_POS.z + 10, 0, 'gold', true);

    if (this.save.unlockedVehicles.includes('royal_sedan')) {
      this.spawnVehicleAt('royal_sedan', 12, 8, Math.PI, 'pearl');
    }
    if (this.save.unlockedVehicles.includes('apex_hyper')) {
      this.spawnVehicleAt('apex_hyper', -12, 8, Math.PI, 'crimson');
    }
  }

  private spawnVehicleAt(
    configId: string,
    x: number,
    z: number,
    heading: number,
    paintOverride?: PaintColorId,
    allowDuplicate = false,
  ): WorldVehicle | null {
    const cfg = VEHICLE_CATALOG.find((v) => v.id === configId);
    if (!cfg) return null;

    if (!allowDuplicate) {
      const existingIdx = this.vehicles.findIndex((v) => v.configId === configId);
      if (existingIdx >= 0) {
        const existing = this.vehicles[existingIdx];
        if (this.activeVehicle === existing) this.exitVehicle();
        this.scene.remove(existing.rig.group);
        this.vehicles.splice(existingIdx, 1);
      }
    }

    const paint = paintOverride ?? cfg.defaultColor;
    const rig = createVehicleModel(
      cfg.id,
      cfg.name,
      cfg.type,
      paint,
      this.textures,
      this.save.rimStyle,
      this.save.underglow,
    );
    const groundY = cfg.type === 'boat' ? -0.82 : this.getSurfaceHeightAt(x, z);
    rig.group.position.set(x, groundY, z);
    rig.group.rotation.y = heading;
    this.scene.add(rig.group);

    const wv: WorldVehicle = {
      rig,
      configId: cfg.id,
      homeX: x,
      homeZ: z,
      homeHeading: heading,
      x,
      y: groundY,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      heading,
      speed: 0,
      prevSpeed: 0,
      steerAngle: 0,
      rotorSpeed: 0,
      airTime: 0,
      maxSpeed: cfg.maxSpeed,
      accel: cfg.accel,
      turnSpeed: cfg.turnSpeed,
      hp: 100,
      destroyed: false,
      respawnTimer: 0,
      smokeAccum: 0,
      exhaustAccum: 0,
    };
    this.vehicles.push(wv);
    return wv;
  }

  private spawnTraffic(): void {
    const lanes: Array<{
      axis: 'x' | 'z';
      laneCoord: number;
      pos: number;
      dir: 1 | -1;
      color: PaintColorId;
      vType: 'vice_convertible' | 'vice_supercar' | 'sedan';
    }> = [
      { axis: 'x', laneCoord: 3.4, pos: -54, dir: 1, color: 'vice_pink', vType: 'vice_convertible' },
      { axis: 'x', laneCoord: -3.4, pos: 46, dir: -1, color: 'vice_cyan', vType: 'vice_supercar' },
      { axis: 'x', laneCoord: 60.6, pos: 52, dir: -1, color: 'pearl', vType: 'vice_convertible' },
      { axis: 'x', laneCoord: 67.4, pos: -42, dir: 1, color: 'gold', vType: 'sedan' },
      { axis: 'x', laneCoord: 131.4, pos: -30, dir: 1, color: 'vice_cyan', vType: 'vice_convertible' },
      { axis: 'x', laneCoord: 124.6, pos: 44, dir: -1, color: 'vice_pink', vType: 'vice_supercar' },
      { axis: 'z', laneCoord: 67.4, pos: 22, dir: 1, color: 'copper', vType: 'sedan' },
      { axis: 'z', laneCoord: 60.6, pos: 112, dir: -1, color: 'pearl', vType: 'vice_supercar' },
      { axis: 'z', laneCoord: -67.4, pos: 95, dir: -1, color: 'emerald', vType: 'vice_convertible' },
      { axis: 'z', laneCoord: 3.4, pos: 42, dir: 1, color: 'crimson', vType: 'vice_convertible' },
    ];
    lanes.forEach((lane, i) => {
      const rig = createVehicleModel(
        `traffic_${i}`,
        lane.vType === 'vice_convertible' ? "Vice Cruiser '86" : lane.vType === 'vice_supercar' ? "Vice Infernus '86" : 'Vice Sedan',
        lane.vType,
        lane.color,
        this.textures,
        'chrome_dish',
        'none',
      );
      const x = lane.axis === 'x' ? lane.pos : lane.laneCoord;
      const z = lane.axis === 'z' ? lane.pos : lane.laneCoord;
      rig.group.position.set(x, 0.06, z);
      this.scene.add(rig.group);
      const speed = 13 + (i % 3) * 2.5;
      this.traffic.push({
        rig,
        axis: lane.axis,
        laneCoord: lane.laneCoord,
        pos: lane.pos,
        dir: lane.dir,
        baseSpeed: speed,
        curSpeed: speed,
        minLimit: lane.axis === 'x' ? -86 : -10,
        maxLimit: lane.axis === 'x' ? 86 : 138,
        hitCooldown: 0,
        hp: 80,
        destroyed: false,
        respawnTimer: 0,
        smokeAccum: 0,
      });
    });
  }

  private spawnPedestrians(): void {
    const sidewalkSpots: Array<{ x: number; z: number; axis: 'x' | 'z'; dir: 1 | -1 }> = [
      { x: 9.5, z: 18, axis: 'z', dir: 1 },
      { x: -9.5, z: 46, axis: 'z', dir: -1 },
      { x: 9.5, z: 86, axis: 'z', dir: 1 },
      { x: -9.5, z: 108, axis: 'z', dir: -1 },
      { x: 24, z: 9.5, axis: 'x', dir: 1 },
      { x: -28, z: -9.5, axis: 'x', dir: -1 },
      { x: 46, z: 73.5, axis: 'x', dir: -1 },
      { x: -46, z: 73.5, axis: 'x', dir: 1 },
      { x: 54.5, z: 36, axis: 'z', dir: 1 },
      { x: -54.5, z: 82, axis: 'z', dir: -1 },
      { x: 73.5, z: 48, axis: 'z', dir: -1 },
      { x: -73.5, z: 26, axis: 'z', dir: 1 },
      { x: 20, z: 137.5, axis: 'x', dir: 1 },
      { x: -24, z: 137.5, axis: 'x', dir: -1 },
      { x: 14, z: 152, axis: 'x', dir: 1 },
      { x: -16, z: 154, axis: 'x', dir: -1 },
    ];

    sidewalkSpots.forEach((s, idx) => {
      const rig = createNpcCharacter(false, idx);
      const y = this.getSurfaceHeightAt(s.x, s.z);
      rig.group.position.set(s.x, y, s.z);
      this.scene.add(rig.group);
      this.pedestrians.push({
        rig,
        x: s.x,
        z: s.z,
        heading: s.axis === 'x' ? (s.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : s.dir > 0 ? 0 : Math.PI,
        walkPhase: idx * 0.9,
        panicTimer: 0,
        axis: s.axis,
        dir: s.dir,
      });
    });
  }

  private spawnFreeCashPickups(): void {
    const coords: Array<[number, number]> = [
      [0, -56], [14, -92], [-14, -92], [0, -24],
      [24, 0], [-24, 0], [64, 18], [-64, 18],
      [64, 82], [-64, 82], [0, 64], [0, 128],
      [32, 128], [-32, 128], [0, 160], [28, 152],
    ];
    coords.forEach(([x, z]) => {
      const mesh = createCashBriefcase();
      const y = this.getSurfaceHeightAt(x, z) + 1.25;
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      this.freeCash.push({ mesh, x, y, z, collected: false, respawnTimer: 0 });
    });
  }

  private getSurfaceHeightAt(x: number, z: number, refY?: number): number {
    let base = groundHeightAt(x, z);
    if (x > -42 && x < 42 && z > -120 && z < -64) {
      base = Math.max(base, groundHeightAt(0, -96) + 0.6);
      if (Math.hypot(x - -24, z - -84) < 11) {
        base = Math.max(base, groundHeightAt(0, -96) + 1.08);
      }
    }

    // Multi-story walkable architectural floors (Mansion 2nd floor, Balcony, Rooftop Helipad, Beach Pier)
    const allowHeight = refY !== undefined ? refY + 1.55 : base + 1.55;
    for (const f of this.world.walkableFloors) {
      if (x >= f.minX && x <= f.maxX && z >= f.minZ && z <= f.maxZ) {
        if (f.y <= allowHeight && f.y > base) {
          base = f.y;
        }
      }
    }

    // Smooth continuous stair ramps (Grand Living Room -> Royal Bedroom -> Rooftop Helipad)
    for (const st of this.world.stairs) {
      if (x >= st.minX && x <= st.maxX && z >= st.minZ && z <= st.maxZ) {
        const span = st.axis === 'z' ? st.maxZ - st.minZ : st.maxX - st.minX;
        const rawT =
          span > 0.001
            ? st.axis === 'z'
              ? (z - st.minZ) / span
              : (x - st.minX) / span
            : 0;
        const t = THREE.MathUtils.clamp(st.reverse ? 1 - rawT : rawT, 0, 1);
        const stairY = THREE.MathUtils.lerp(st.yStart, st.yEnd, t);
        if (stairY <= allowHeight + 0.45 && stairY > base - 0.1) {
          base = Math.max(base, stairY);
        }
      }
    }

    for (const r of this.world.ramps) {
      const dx = x - r.x;
      const dz = z - r.z;
      if (Math.abs(dx) <= r.width * 0.52 && Math.abs(dz) <= r.length * 0.5) {
        const progress = THREE.MathUtils.clamp((dz + r.length * 0.5) / r.length, 0, 1);
        const rampY = groundHeightAt(r.x, r.z) + progress * r.height;
        if (rampY > base) base = rampY;
      }
    }
    return base;
  }

  private resolveCollisions(x: number, z: number, y: number, radius: number): { x: number; z: number; hit: boolean } {
    let outX = THREE.MathUtils.clamp(x, -240, 240);
    let outZ = THREE.MathUtils.clamp(z, -162, 268);
    let hit = false;

    const pushOutBox = (minX: number, maxX: number, minZ: number, maxZ: number) => {
      const closestX = THREE.MathUtils.clamp(outX, minX, maxX);
      const closestZ = THREE.MathUtils.clamp(outZ, minZ, maxZ);
      const dx = outX - closestX;
      const dz = outZ - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        hit = true;
        if (distSq > 0.0001) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          outX += (dx / dist) * push;
          outZ += (dz / dist) * push;
        } else {
          const dLeft = Math.abs(outX - minX);
          const dRight = Math.abs(maxX - outX);
          const dTop = Math.abs(outZ - minZ);
          const dBot = Math.abs(maxZ - outZ);
          const m = Math.min(dLeft, dRight, dTop, dBot);
          if (m === dLeft) outX = minX - radius;
          else if (m === dRight) outX = maxX + radius;
          else if (m === dTop) outZ = minZ - radius;
          else outZ = maxZ + radius;
        }
      }
    };

    for (const c of this.world.colliders) {
      if (y > c.height + 0.5) continue;
      pushOutBox(c.minX, c.maxX, c.minZ, c.maxZ);
    }

    // 3D architectural walls (supports multi-story Mansion floors & walk-in city buildings!)
    for (const w of this.world.walls3D) {
      if (y + 1.75 <= w.minY || y >= w.maxY - 0.15) continue;
      pushOutBox(w.minX, w.maxX, w.minZ, w.maxZ);
    }

    return { x: outX, z: outZ, hit };
  }

  // -------------------- WANTED & POLICE SYSTEM --------------------

  private addWantedStar(stars: number, reason?: string): void {
    if (this.chaosCooldown > 0 && stars === 1) return;
    this.chaosCooldown = 2.4;
    const prev = this.wantedLevel;
    this.wantedLevel = Math.min(5, this.wantedLevel + stars);
    this.wantedEvadeTimer = 0;

    const desiredPolice = Math.min(4, Math.max(1, this.wantedLevel));
    while (this.police.length < desiredPolice) {
      this.spawnPoliceUnit();
    }
    if (this.wantedLevel > prev && reason) {
      this.showToast(`${reason} · Wanted ${'★'.repeat(this.wantedLevel)}`, 'red');
      if (this.wantedLevel >= 3) {
        this.postViralEvent(
          '@VicePDScanner',
          `${this.wantedLevel}-STAR PURSUIT ACTIVE! Helicopters & interceptors chasing a wild driver near ${getZoneName(this.playerX, this.playerZ)} 🚨`,
          '#OnlyInLeonida',
          12000,
          '#ef4444',
        );
      }
    }
    this.emitHud();
  }

  private spawnPoliceUnit(): void {
    const rig = createPoliceCar(this.textures);
    const angle = Math.random() * Math.PI * 2;
    const sx = THREE.MathUtils.clamp(this.playerX + Math.cos(angle) * 52, -100, 100);
    const sz = THREE.MathUtils.clamp(this.playerZ + Math.sin(angle) * 52, -30, 138);
    rig.group.position.set(sx, this.getSurfaceHeightAt(sx, sz), sz);
    this.scene.add(rig.group);
    this.police.push({
      rig,
      x: sx,
      z: sz,
      heading: 0,
      speed: 22,
      ramCooldown: 0,
      hp: 100,
      smokeAccum: 0,
    });
  }

  private clearWantedLevel(reason: string): void {
    this.wantedLevel = 0;
    this.wantedEvadeTimer = 0;
    for (const p of this.police) {
      this.scene.remove(p.rig.group);
    }
    this.police = [];
    this.showToast(reason, 'green');
    if (this.activeMissionDef?.kind === 'police_escape') {
      this.completeActiveMission();
    }
    this.emitHud();
  }

  public usePayAndSpray(): void {
    if (this.payAndSprayCooldown > 0) return;
    this.payAndSprayCooldown = 3.5;
    const cost = this.save.cash >= 5000 ? 5000 : 0;
    this.save.cash -= cost;
    this.health = 100;
    this.nitro = 100;

    const paints: PaintColorId[] = ['gold', 'crimson', 'pearl', 'emerald', 'cobalt', 'copper'];
    const nextPaint = paints[(paints.indexOf(this.save.vehiclePaint) + 1) % paints.length];
    this.save.vehiclePaint = nextPaint;
    if (this.activeVehicle) {
      this.activeVehicle.hp = 100;
      this.activeVehicle.destroyed = false;
      this.activeVehicle.rig.applyPaint(nextPaint);
    }
    persistSaveData(this.save);
    this.spawnBurst(this.playerX, this.playerY + 1.5, this.playerZ, 0x10b981, 18);
    this.audio.playMissionComplete();

    if (this.wantedLevel > 0) {
      this.clearWantedLevel(
        `Pay & Spray complete! Vehicle repaired, fresh paint & Wanted cleared${cost > 0 ? ' (-₹5,000)' : ''}.`,
      );
    } else {
      this.showToast('Pay & Spray complete! Vehicle repaired, Health & Nitro restored.', 'green');
    }
    this.emitHud();
  }

  // -------------------- PUBLIC HUD ACTIONS --------------------

  public startGame(): void {
    this.started = true;
    this.paused = false;
    this.loadingProgress = 100;
    this.audio.unlock();
    this.showToast('Welcome to Sheru Nagar! Explore Downtown, Bazaar Chowk, Police Thana & Gaon Village.', 'gold');
    this.emitHud();
  }

  public setPaused(paused: boolean): void {
    if (!this.started) return;
    this.paused = paused;
    if (paused) {
      this.mouseFireHeld = false;
      this.keys.clear();
    }
    this.emitHud();
  }

  public togglePause(): void {
    this.setPaused(!this.paused);
  }

  public returnToMainMenu(): void {
    this.paused = false;
    this.started = false;
    this.mouseFireHeld = false;
    this.keys.clear();
    persistSaveData(this.save);
    this.emitHud();
  }

  public saveGameNow(): void {
    persistSaveData(this.save);
    this.audio.playCheckpoint();
    this.showToast('Game progress saved to browser storage!', 'green');
    this.emitHud();
  }

  public resetProgress(): void {
    if (this.activeVehicle) this.exitVehicle();
    this.save = resetSaveData();
    this.save.graphicsQuality = this.graphicsQuality;
    persistSaveData(this.save);
    this.health = 100;
    this.armor = 100;
    this.stamina = 100;
    this.wantedLevel = 0;
    this.clearWantedLevel('Fresh New Game started!');
    this.sheru.applyOutfit(this.save.activeOutfit, this.save.hasCrown);
    this.world.applyTimeOfDay(this.save.timeOfDay);
    this.world.applyMansionLevel(this.save.mansionLevel);
    this.teleportTo('mansion');
    this.started = true;
    this.paused = false;
    this.audio.unlock();
    this.emitHud();
  }

  private applyGraphicsPreset(quality: GraphicsQuality, persist: boolean): void {
    this.graphicsQuality = quality;
    const dpr = window.devicePixelRatio || 1;
    if (quality === 'low') {
      this.renderer.setPixelRatio(this.isSoftwareGl ? 0.75 : Math.min(dpr, 0.85));
      this.world.applyShadowQuality(false, 512);
      this.camera.far = 380;
      this.lodCullMult = 0.65;
    } else if (quality === 'medium') {
      this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(dpr, 1.15));
      this.world.applyShadowQuality(true, 1024);
      this.camera.far = 560;
      this.lodCullMult = 0.85;
    } else if (quality === 'high') {
      this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(dpr, 1.5));
      this.world.applyShadowQuality(true, 2048);
      this.camera.far = 780;
      this.lodCullMult = 1.05;
    } else {
      this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(dpr, 2));
      this.world.applyShadowQuality(true, 2048);
      this.camera.far = 960;
      this.lodCullMult = 1.35;
    }
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && quality !== 'low';
    this.camera.updateProjectionMatrix();
    if (persist) {
      this.save.graphicsQuality = quality;
      persistSaveData(this.save);
    }
  }

  public setGraphicsQuality(quality: GraphicsQuality): void {
    this.applyGraphicsPreset(quality, true);
    this.showToast(`Graphics preset switched to ${quality.toUpperCase()}`, 'gold');
    this.emitHud();
  }

  public dismissNpcDialogue(): void {
    this.npcDialogue = null;
    this.npcDialogueTimer = 0;
    this.emitHud();
  }

  private findNearbyPedestrian(): { ped: PedestrianAgent; index: number; name: string; role: string } | null {
    if (this.activeVehicle) return null;
    const profiles = [
      { name: 'Ramesh Ji', role: 'Bazaar Merchant' },
      { name: 'Priya Sharma', role: 'Local Designer' },
      { name: 'Vikram Singh', role: 'City Taxi Driver' },
      { name: 'Ananya Verma', role: 'Street Photographer' },
      { name: 'Harish Patel', role: 'Chai Corner Host' },
      { name: 'Meera Nair', role: 'Neighborhood Resident' },
    ];
    let best: { ped: PedestrianAgent; index: number; dist: number } | null = null;
    for (let i = 0; i < this.pedestrians.length; i++) {
      const p = this.pedestrians[i];
      if (p.panicTimer > 0) continue;
      const d = Math.hypot(p.x - this.playerX, p.z - this.playerZ);
      if (d < 4.4 && (!best || d < best.dist)) {
        best = { ped: p, index: i, dist: d };
      }
    }
    if (!best) return null;
    const prof = profiles[best.index % profiles.length];
    return { ped: best.ped, index: best.index, name: prof.name, role: prof.role };
  }

  public triggerNpcTalk(): boolean {
    const near = this.findNearbyPedestrian();
    if (!near) return false;
    this.audio.unlock();
    this.audio.playCheckpoint();
    const zone = getZoneName(this.playerX, this.playerZ);
    const lines = [
      `Namaste Sheru Bhai! Word around ${zone} is that the Bazaar Chowk stalls are booming today.`,
      `Good seeing you on the boulevard, Bhai! Keep an eye on the armored cash truck patrolling Downtown.`,
      `If you want fresh air away from traffic, ride north-east to Gaon Village — Sarpanch Ji always welcomes you.`,
      `Need to clear heat fast? Pull into Pay 'n' Spray or settle things calmly at Sheru Nagar Police Thana.`,
      `Everyone in Shanti Enclave respects how you look out for the neighborhood, Sheru Bhai!`,
      `Try the cutting chai at Bazaar Chowk — restores your energy and keeps your sprint stamina topped up!`,
    ];
    const line = lines[(near.index + Math.floor(this.elapsed)) % lines.length];
    this.npcDialogue = {
      speaker: near.name,
      role: near.role,
      text: line,
    };
    this.npcDialogueTimer = 6.5;

    if (this.npcTipCooldown <= 0) {
      this.npcTipCooldown = 20;
      this.save.cash += 1500;
      this.save.respect += 15;
      persistSaveData(this.save);
      this.showToast(`${near.name} shared a local tip (+₹1,500 & +15 Respect)`, 'green');
    }
    this.emitHud();
    return true;
  }

  public setUiPanelHandler(handler: ((panel: 'empire' | 'weapons') => void) | null): void {
    this.onUiPanelRequest = handler;
  }

  private findNearbyInteractable(): InteractableSpot | null {
    if (this.activeVehicle) return null;
    for (const spot of this.world.interactables) {
      const distHoriz = Math.hypot(this.playerX - spot.x, this.playerZ - spot.z);
      const distVert = Math.abs(this.playerY - spot.y);
      if (distHoriz <= spot.radius && distVert < 3.0) {
        return spot;
      }
    }
    return null;
  }

  public triggerNearbyInteraction(): boolean {
    const spot = this.findNearbyInteractable();
    if (!spot) return false;
    this.audio.unlock();

    if (spot.id === 'wardrobe') {
      this.showToast('Opened Royal Walk-In Wardrobe!', 'gold');
      this.onUiPanelRequest?.('empire');
      return true;
    }

    if (spot.id === 'armory_rack') {
      this.health = 100;
      this.armor = 100;
      this.audio.playCashPickup();
      this.spawnBurst(spot.x, spot.y + 1.5, spot.z, 0x38bdf8, 14);
      this.showToast('Sheru Armory: 100% Health, Kevlar Armor & Full Arsenal!', 'green');
      this.onUiPanelRequest?.('weapons');
      this.emitHud();
      return true;
    }

    if (spot.id === 'bank_vault') {
      if (this.bankVaultCooldown > 0) {
        this.showToast(`Empire Vault Dividend ready in ${Math.ceil(this.bankVaultCooldown)}s.`, 'gold');
        return true;
      }
      this.bankVaultCooldown = 45;
      this.save.cash += 25000;
      this.save.respect += 80;
      persistSaveData(this.save);
      this.audio.playMissionComplete();
      this.spawnBurst(spot.x, spot.y + 1.4, spot.z, 0xfbbf24, 22);
      this.showToast('Collected Empire Bank Gold Vault Dividend: +₹25,000!', 'green');
      this.emitHud();
      return true;
    }

    if (spot.id === 'hotel_desk') {
      this.health = 100;
      this.save.activeOutfit = 'vice_floral';
      if (!this.save.unlockedOutfits.includes('vice_floral')) {
        this.save.unlockedOutfits.push('vice_floral');
      }
      this.sheru.applyOutfit(this.save.activeOutfit, this.save.hasCrown);
      if (this.hotelBonusCooldown <= 0) {
        this.hotelBonusCooldown = 45;
        this.save.cash += 20000;
        this.save.respect += 75;
        this.audio.playMissionComplete();
        this.showToast('Ocean View Suite: Vice Floral Shirt equipped + ₹20,000 Suite Bonus!', 'green');
      } else {
        this.audio.playCashPickup();
        this.showToast('Ocean View Suite: Vice Floral Shirt equipped & Health 100%!', 'gold');
      }
      persistSaveData(this.save);
      this.spawnBurst(spot.x, spot.y + 1.4, spot.z, 0xf43f8e, 18);
      this.emitHud();
      return true;
    }

    if (spot.id === 'club_dj') {
      this.audio.setRadioStation('vice_synth');
      if (this.clubCutCooldown <= 0) {
        this.clubCutCooldown = 45;
        this.save.cash += 25000;
        this.save.respect += 90;
        persistSaveData(this.save);
        this.audio.playMissionComplete();
        this.showToast('Malibu Club VIP Cut: +₹25,000 & Vice 80s Wave FM Live!', 'green');
      } else {
        this.showToast(`Vice 80s Wave FM Live! Next Club Cut in ${Math.ceil(this.clubCutCooldown)}s.`, 'gold');
      }
      this.spawnBurst(spot.x, spot.y + 1.4, spot.z, 0x22d3ee, 20);
      this.emitHud();
      return true;
    }

    if (spot.id === 'rob_liquor' || spot.id === 'rob_diner') {
      const isLiquor = spot.id === 'rob_liquor';
      const cd = isLiquor ? this.liquorRobCooldown : this.dinerRobCooldown;
      if (cd > 0) {
        this.showToast(`Register empty! Restocks in ${Math.ceil(cd)}s.`, 'gold');
        return true;
      }
      if (isLiquor) this.liquorRobCooldown = 50;
      else this.dinerRobCooldown = 50;

      const baseLoot = isLiquor ? 48000 : 56000;
      const luciaBonus = this.activeProtagonist === 'lucia' ? 1.35 : 1.0;
      const payout = Math.round(baseLoot * luciaBonus);
      this.save.cash += payout;
      this.save.respect += 160;
      persistSaveData(this.save);
      this.audio.playMissionComplete();
      this.spawnBurst(spot.x, spot.y + 1.6, spot.z, 0x10b981, 24);

      const storeName = isLiquor ? "Uncle Jack's Liquor" : "Hank's Waffles Diner";
      this.showToast(
        `HOLD-UP COMPLETE! Looted ${formatRupees(payout)} from ${storeName}${this.activeProtagonist === 'lucia' ? ' (Lucia +35%)' : ''}!`,
        'green',
      );
      this.addWantedStar(2, `${storeName} Robbery`);
      this.postViralEvent(
        '@LeonidaLive',
        `BONNIE & CLYDE VIBES!! Someone just cleared the register at ${storeName} for ${formatRupees(payout)} & bolted! 💸🔥`,
        '#ViceHeist',
        14000,
        '#10b981',
      );
      this.emitHud();
      return true;
    }

    if (spot.id === 'bazaar_shop') {
      this.health = 100;
      this.stamina = 100;
      this.npcDialogue = {
        speaker: 'Chacha Gupta',
        role: 'Bazaar Chowk Chai & Spice Stall',
        text: 'Garama-garam masala chai for Sheru Bhai! Your health and stamina are back to 100%.',
      };
      this.npcDialogueTimer = 6.0;
      if (this.bazaarCooldown <= 0) {
        this.bazaarCooldown = 40;
        this.save.cash += 12000;
        this.save.respect += 50;
        persistSaveData(this.save);
        this.audio.playMissionComplete();
        this.showToast('Bazaar Chowk: Masala Chai boosted HP/Stamina + ₹12,000 Market Cut!', 'green');
      } else {
        this.audio.playCashPickup();
        this.showToast('Bazaar Chowk: Masala Chai restored 100% Health & Stamina!', 'gold');
      }
      this.spawnBurst(spot.x, spot.y + 1.4, spot.z, 0xf97316, 16);
      this.emitHud();
      return true;
    }

    if (spot.id === 'police_desk') {
      if (this.wantedLevel > 0) {
        const fine = Math.min(this.save.cash, this.wantedLevel * 3500);
        this.save.cash -= fine;
        persistSaveData(this.save);
        this.clearWantedLevel(
          `Sheru Nagar Police Thana: Settled civic challan (${formatRupees(fine)}) — Wanted stars cleared!`,
        );
        this.npcDialogue = {
          speaker: 'Inspector R. Sharma',
          role: 'Sheru Nagar Police Thana',
          text: 'Challan cleared, Sheru Bhai. Drive responsibly through Bazaar Chowk and Downtown!',
        };
      } else {
        this.audio.playCheckpoint();
        this.npcDialogue = {
          speaker: 'Inspector R. Sharma',
          role: 'Sheru Nagar Police Thana',
          text: 'All quiet across Sheru Nagar today. Report reckless racers or patrol the highway safely.',
        };
        this.showToast('Police Thana: Record clean — 0 Wanted Stars.', 'gold');
      }
      this.npcDialogueTimer = 6.0;
      this.emitHud();
      return true;
    }

    if (spot.id === 'village_elder') {
      this.health = 100;
      this.stamina = 100;
      this.npcDialogue = {
        speaker: 'Sarpanch Devendra',
        role: 'Gaon Village & Countryside',
        text: 'Welcome back to the village, Sheru beta! Fresh mango orchard air and our harvest gratitude to you.',
      };
      this.npcDialogueTimer = 6.5;
      if (this.villageCooldown <= 0) {
        this.villageCooldown = 45;
        this.save.cash += 15000;
        this.save.respect += 65;
        persistSaveData(this.save);
        this.audio.playMissionComplete();
        this.showToast('Gaon Village: Sarpanch blessings + ₹15,000 Orchard Share & Full Stamina!', 'green');
      } else {
        this.audio.playCashPickup();
        this.showToast('Gaon Village: Rested by the well — 100% Health & Stamina!', 'gold');
      }
      this.spawnBurst(spot.x, spot.y + 1.4, spot.z, 0x22c55e, 16);
      this.emitHud();
      return true;
    }

    if (spot.id === 'petrol_pump') {
      this.health = 100;
      this.stamina = 100;
      this.nitro = 100;
      for (const v of this.vehicles) {
        if (!v.destroyed && Math.hypot(v.x - PETROL_PUMP_POS.x, v.z - PETROL_PUMP_POS.z) < 22) {
          v.hp = 100;
        }
      }
      this.audio.playCashPickup();
      this.spawnBurst(spot.x, spot.y + 1.4, spot.z, 0xf97316, 18);
      this.npcDialogue = {
        speaker: 'Raju Attendant',
        role: 'Sheru Petroleum · NH-48 Fuel Station',
        text: 'Tank full, Nitro 100%, tyres checked, Sheru Bhai! Drive right under the canopy anytime for instant pit service.',
      };
      this.npcDialogueTimer = 6.0;
      this.showToast('Sheru Petroleum: Full Fuel, 100% Nitro, Vehicle Service & Full Stamina!', 'green');
      this.emitHud();
      return true;
    }

    return false;
  }

  public setVirtualInput(patch: Partial<VirtualInputState>): void {
    this.virtualInput = { ...this.virtualInput, ...patch };
  }

  public toggleMute(): void {
    this.audio.toggleMute();
    this.emitHud();
  }

  private applyPlayerDamage(dmg: number): void {
    if (this.armor > 0) {
      const absorbed = Math.min(this.armor, dmg);
      this.armor = Math.max(0, this.armor - absorbed);
      const leftover = dmg - absorbed;
      if (leftover > 0) {
        this.health = Math.max(10, this.health - leftover);
      }
    } else {
      this.health = Math.max(10, this.health - dmg);
    }
  }

  public buyBodyArmor(): void {
    this.audio.unlock();
    const cost = 15000;
    if (this.armor >= 99) {
      this.showToast('Kevlar Body Armor is already at 100%!', 'gold');
      return;
    }
    if (this.save.cash < cost) {
      this.showToast(`Need ${formatRupees(cost)} for Heavy Kevlar Body Armor.`, 'red');
      return;
    }
    this.save.cash -= cost;
    this.armor = 100;
    this.health = 100;
    persistSaveData(this.save);
    this.audio.playCashPickup();
    this.spawnBurst(this.playerX, this.playerY + 1.4, this.playerZ, 0x38bdf8, 16);
    this.showToast('Heavy Kevlar Body Armor Equipped (100%)!', 'green');
    this.emitHud();
  }

  public trackArmoredTruck(): void {
    this.audio.unlock();
    if (!this.armoredTruck || this.armoredTruck.cracked) {
      this.showToast('Next Securicor Armored Convoy is deploying shortly...', 'gold');
      return;
    }
    this.setWaypoint(this.armoredTruck.x, this.armoredTruck.z);
    this.showToast('GPS Locked on Armored Cash Truck! Ram or shoot rear doors for ₹1,00,000!', 'gold');
  }

  public cycleRadioStation(): void {
    this.audio.unlock();
    const next = this.audio.cycleRadioStation();
    const def = RADIO_STATIONS.find((s) => s.id === next);
    this.showToast(def ? `Radio: ${def.name} (${def.genre})` : 'Radio Off', 'gold');
    this.emitHud();
  }

  public setRadioStation(station: RadioStationId): void {
    this.audio.unlock();
    this.audio.setRadioStation(station);
    const def = RADIO_STATIONS.find((s) => s.id === station);
    this.showToast(def ? `Radio: ${def.name}` : 'Radio Off', 'gold');
    this.emitHud();
  }

  public cycleCameraMode(): void {
    const order: CameraViewMode[] = ['close', 'far', 'hood'];
    this.cameraMode = order[(order.indexOf(this.cameraMode) + 1) % order.length];
    this.updateDriverAndCharacterVisibility();
    const label =
      this.cameraMode === 'close'
        ? 'Camera: Close Action View'
        : this.cameraMode === 'far'
          ? 'Camera: Far Cinematic View'
          : 'Camera: Hood / First-Person View';
    this.showToast(label, 'gold');
    this.emitHud();
  }

  public selectWeapon(weaponId: WeaponId): void {
    this.activeWeapon = weaponId;
    this.sheru.setActiveWeapon(weaponId);
    const def = WEAPONS.find((w) => w.id === weaponId);
    if (def) this.showToast(`Equipped ${def.name}`, 'gold');
    this.emitHud();
  }

  public setTimeOfDay(mode: TimeOfDay): void {
    this.save.timeOfDay = mode;
    this.world.applyTimeOfDay(mode);
    persistSaveData(this.save);
    this.emitHud();
  }

  public setAutoTimeCycle(enabled: boolean): void {
    this.autoTimeCycle = enabled;
    this.autoCycleTimer = 0;
    this.save.autoTimeCycle = enabled;
    persistSaveData(this.save);
    this.showToast(
      enabled ? 'Dynamic Day/Night Cycle: ON (auto-transitions sky)' : 'Dynamic Day/Night Cycle: OFF (manual time)',
      'gold',
    );
    this.emitHud();
  }

  public setCameraSensitivity(value: number): void {
    const clamped = Math.max(0.4, Math.min(2.2, Number(value) || 1.0));
    this.cameraSensitivity = Math.round(clamped * 20) / 20;
    this.save.cameraSensitivity = this.cameraSensitivity;
    persistSaveData(this.save);
    this.emitHud();
  }

  private async applyCustomCharacterFromBuffer(
    buffer: ArrayBuffer,
    displayName: string,
    announce: boolean,
  ): Promise<boolean> {
    const blob = new Blob([buffer], { type: 'model/gltf-binary' });
    const url = URL.createObjectURL(blob);
    try {
      const actor = await loadCustomGltfCharacter(url);
      if (this.disposed) {
        actor.dispose();
        return false;
      }
      if (this.customGltfActor) {
        this.sheru.group.remove(this.customGltfActor.root);
        this.customGltfActor.dispose();
      }
      this.customGltfActor = actor;
      this.customModelName = displayName;
      this.sheru.bodyRoot.visible = false;
      this.sheru.group.add(actor.root);
      if (announce) {
        this.spawnBurst(this.playerX, this.playerY + 1.2, this.playerZ, 0x38bdf8, 18);
        this.showToast(`Equipped 3D GLB Character: ${this.customModelName}!`, 'green');
      }
      this.emitHud();
      return true;
    } catch {
      return false;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  private async restoreOrAutoLoadCustomCharacter(): Promise<void> {
    const saved = await loadCustomGlbModel();
    if (this.disposed) return;
    if (saved?.data) {
      const ok = await this.applyCustomCharacterFromBuffer(saved.data, saved.name, false);
      if (ok) return;
    }

    // Also auto-load bundled /models/sheru_bhai.glb if placed inside public/models/
    try {
      const res = await fetch('/models/sheru_bhai.glb');
      if (!res.ok || this.disposed) return;
      const buf = await res.arrayBuffer();
      if (buf.byteLength < 12 || this.disposed) return;
      const magic = new Uint8Array(buf, 0, 4);
      const isGlb = magic[0] === 0x67 && magic[1] === 0x6c && magic[2] === 0x54 && magic[3] === 0x46;
      const isGltfJson = magic[0] === 0x7b;
      if (!isGlb && !isGltfJson) return;
      await this.applyCustomCharacterFromBuffer(buf, 'Sheru Bhai', false);
    } catch {
      // No bundled sheru_bhai.glb present; keep default procedural character
    }
  }

  public async loadCustomCharacterFromFile(file: File): Promise<void> {
    try {
      this.showToast(`Loading 3D GLB model: ${file.name}...`, 'gold');
      this.emitHud();
      const buffer = await file.arrayBuffer();
      const cleanName = file.name.replace(/\.(glb|gltf)$/i, '');
      const ok = await this.applyCustomCharacterFromBuffer(buffer, cleanName, true);
      if (!ok) {
        this.showToast('Could not parse GLB/GLTF model. Please select a valid .glb humanoid file.', 'red');
        this.emitHud();
        return;
      }
      await saveCustomGlbModel(cleanName, buffer);
    } catch {
      this.showToast('Could not parse GLB/GLTF model. Please select a valid .glb humanoid file.', 'red');
      this.emitHud();
    }
  }

  public resetCustomCharacter(): void {
    if (this.customGltfActor) {
      this.sheru.group.remove(this.customGltfActor.root);
      this.customGltfActor.dispose();
      this.customGltfActor = null;
    }
    this.customModelName = null;
    this.sheru.bodyRoot.visible = true;
    void clearCustomGlbModel();
    this.showToast('Restored default realistic Sheru Bhai 3D character.', 'gold');
    this.emitHud();
  }

  public setVehiclePaint(paintId: PaintColorId): void {
    this.save.vehiclePaint = paintId;
    persistSaveData(this.save);
    if (this.activeVehicle) {
      this.activeVehicle.rig.applyPaint(paintId);
    } else {
      const gt = this.vehicles.find((v) => v.configId === 'sheru_gt');
      gt?.rig.applyPaint(paintId);
    }
    this.showToast('Custom metallic/matte paint applied!', 'gold');
    this.emitHud();
  }

  public setUnderglow(ugId: UnderglowId): void {
    const def = UNDERGLOW_COLORS[ugId];
    if (ugId !== 'none' && this.save.underglow !== ugId && def.price > 0) {
      if (this.save.cash < def.price) {
        this.showToast(`Need ${formatRupees(def.price)} for ${def.name} Underglow.`, 'red');
        return;
      }
      this.save.cash -= def.price;
      this.audio.playCashPickup();
    }
    this.save.underglow = ugId;
    for (const v of this.vehicles) v.rig.applyUnderglow(ugId);
    persistSaveData(this.save);
    this.showToast(ugId === 'none' ? 'Underglow switched off.' : `${def.name} Neon Underglow installed!`, 'gold');
    this.emitHud();
  }

  public setRimStyle(rimId: RimStyleId): void {
    const def = RIM_STYLES[rimId];
    if (this.save.rimStyle !== rimId && def.price > 0) {
      if (this.save.cash < def.price) {
        this.showToast(`Need ${formatRupees(def.price)} for ${def.name} rims.`, 'red');
        return;
      }
      this.save.cash -= def.price;
      this.audio.playCashPickup();
    }
    this.save.rimStyle = rimId;
    for (const v of this.vehicles) v.rig.applyRimStyle(rimId);
    persistSaveData(this.save);
    this.showToast(`${def.name} fitted to your fleet!`, 'gold');
    this.emitHud();
  }

  public upgradePerformance(kind: 'speed' | 'handling'): void {
    const cur = kind === 'speed' ? this.save.speedUpgradeLevel : this.save.handlingUpgradeLevel;
    if (cur >= 4) return;
    const cost = cur * 45000;
    if (this.save.cash < cost) {
      this.showToast(`Need ${formatRupees(cost)} for Level ${cur + 1} upgrade.`, 'red');
      return;
    }
    this.save.cash -= cost;
    this.save.respect += 140;
    if (kind === 'speed') this.save.speedUpgradeLevel = cur + 1;
    else this.save.handlingUpgradeLevel = cur + 1;
    persistSaveData(this.save);
    this.audio.playMissionComplete();
    this.showToast(
      kind === 'speed'
        ? `Twin-Turbo Engine upgraded to Lv ${cur + 1}!`
        : `Track Suspension & Handling upgraded to Lv ${cur + 1}!`,
      'green',
    );
    this.emitHud();
  }

  public buyOrSummonVehicle(configId: string): void {
    const cfg = VEHICLE_CATALOG.find((v) => v.id === configId);
    if (!cfg) return;

    const owned = this.save.unlockedVehicles.includes(configId);
    if (!owned) {
      if (this.save.cash < cfg.price) {
        this.showToast(`Need ${formatRupees(cfg.price)} to unlock ${cfg.name}.`, 'red');
        return;
      }
      this.save.cash -= cfg.price;
      this.save.respect += 180;
      this.save.unlockedVehicles.push(configId);
      persistSaveData(this.save);
      this.audio.playMissionComplete();
      this.showToast(`Unlocked ${cfg.name}! Delivered right beside you.`, 'green');
    } else {
      this.showToast(`Summoned ${cfg.name} right beside you!`, 'gold');
    }

    const refX = this.activeVehicle ? this.activeVehicle.x : this.playerX;
    const refZ = this.activeVehicle ? this.activeVehicle.z : this.playerZ;
    const refH = this.activeVehicle ? this.activeVehicle.heading : this.playerHeading;
    if (this.activeVehicle) this.exitVehicle();

    const spawnX = THREE.MathUtils.clamp(refX + Math.sin(refH + Math.PI / 2) * 5.2, -230, 230);
    const spawnZ = THREE.MathUtils.clamp(refZ + Math.cos(refH + Math.PI / 2) * 5.2, -150, 258);
    const finalX = cfg.type === 'boat' ? (Math.abs(refX) > 125 ? refX : 35) : spawnX;
    const finalZ = cfg.type === 'boat' ? (refZ > 155 ? refZ : 174) : spawnZ;
    const v = this.spawnVehicleAt(
      configId,
      finalX,
      finalZ,
      refH,
      cfg.type === 'supercar' ? this.save.vehiclePaint : cfg.defaultColor,
      cfg.type === 'boat',
    );
    if (v) {
      this.spawnBurst(finalX, v.y + 1.5, finalZ, 0xfbbf24, 14);
      if (cfg.type === 'boat') {
        this.setWaypoint(finalX, finalZ);
        this.showToast(`${cfg.name} moored at the water! GPS pin dropped.`, 'green');
      }
    }
    this.emitHud();
  }

  public setWeather(mode: WeatherMode): void {
    this.weather = mode;
    this.world.applyWeather(mode);
    const label =
      mode === 'storm'
        ? 'Leonida Tropical Hurricane Storm active!'
        : mode === 'mist'
          ? 'Miami Neon Coastal Mist active!'
          : 'Clear Leonida Sunshine restored!';
    this.showToast(label, 'gold');
    if (mode === 'storm') {
      this.postViralEvent(
        '@ViceWeatherWatch',
        'Category 3 Tropical Storm slamming Vice City & Overseas Highway right now!! Lightning lighting up the skyline ⛈️⚡',
        '#LeonidaStorm',
        7500,
        '#38bdf8',
      );
    }
    this.emitHud();
  }

  public switchProtagonist(targetId: ProtagonistId): void {
    if (targetId === this.activeProtagonist) return;
    this.audio.unlock();
    if (this.activeVehicle) this.exitVehicle();

    // Save current protagonist's world position
    this.protagonistCoords[this.activeProtagonist] = {
      x: this.playerX,
      z: this.playerZ,
      heading: this.playerHeading,
    };

    this.switchCamFrom.copy(this.camera.position);

    this.activeProtagonist = targetId;
    const targetPos = this.protagonistCoords[targetId];
    this.playerX = targetPos.x;
    this.playerZ = targetPos.z;
    this.playerHeading = targetPos.heading;
    this.playerY = Math.max(0.1, this.getSurfaceHeightAt(this.playerX, this.playerZ, 0));
    this.playerVy = 0;

    this.sheru.applyProtagonist(targetId, this.save.activeOutfit, this.save.hasCrown);
    this.sheru.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.sheru.group.rotation.y = this.playerHeading;

    this.switchCamTo.set(this.playerX, this.playerY + 4.5, this.playerZ - 7);
    this.switchCamTimer = 1.35;

    const pDef = PROTAGONISTS.find((p) => p.id === targetId) ?? PROTAGONISTS[0];
    this.spawnBurst(this.playerX, this.playerY + 1.4, this.playerZ, pDef.accentHex, 14);
    this.showToast(`Switched to ${pDef.name} (${pDef.perkLabel})`, 'green');
    this.emitHud();
  }

  public cycleProtagonist(): void {
    const order: ProtagonistId[] = ['sheru', 'lucia', 'jason'];
    const next = order[(order.indexOf(this.activeProtagonist) + 1) % order.length];
    this.switchProtagonist(next);
  }

  public toggleFocusMode(): void {
    if (!this.started) return;
    if (this.focusActive) {
      this.focusActive = false;
      this.emitHud();
      return;
    }
    if (this.focusEnergy < 18) {
      this.showToast('Focus bar recharging...', 'gold');
      return;
    }
    this.focusActive = true;
    this.showToast('GTA VI Deadeye Focus ON (Slow-Motion Reflex!)', 'gold');
    this.emitHud();
  }

  public bribePolice(): void {
    if (this.wantedLevel <= 0) {
      this.showToast('You have no active Wanted Stars.', 'gold');
      return;
    }
    if (this.save.cash < 25000) {
      this.showToast('Need ₹25,000 to bribe Vice PD Dispatch.', 'red');
      return;
    }
    this.save.cash -= 25000;
    persistSaveData(this.save);
    this.audio.playCashPickup();
    this.clearWantedLevel('Fixer bribed Vice PD! All Wanted Stars cleared (-₹25,000).');
  }

  public launchRobberyGPS(): void {
    const dLiq = Math.hypot(this.playerX - LIQUOR_ROBBERY_POS.x, this.playerZ - LIQUOR_ROBBERY_POS.z);
    const dDin = Math.hypot(this.playerX - DINER_ROBBERY_POS.x, this.playerZ - DINER_ROBBERY_POS.z);
    const target = dLiq <= dDin ? LIQUOR_ROBBERY_POS : DINER_ROBBERY_POS;
    const name = dLiq <= dDin ? "Uncle Jack's Liquor" : "Hank's Waffles Diner";
    this.setWaypoint(target.x, target.z);
    this.showToast(`GPS locked onto ${name} Hold-Up!`, 'green');
  }

  public markSocialRead(): void {
    this.unreadSocialCount = 0;
    this.emitHud();
  }

  public claimSocialPost(postId: string): void {
    const post = this.socialFeed.find((p) => p.id === postId);
    if (!post || post.claimed) return;
    post.claimed = true;
    this.save.cash += post.rewardCash;
    this.save.respect += 75;
    persistSaveData(this.save);
    this.audio.playCashPickup();
    this.showToast(`Leonida Gram Viral Payout: +${formatRupees(post.rewardCash)} & +75 RP!`, 'green');
    this.emitHud();
  }

  private postViralEvent(
    handle: string,
    caption: string,
    hashtag: string,
    rewardCash: number,
    accent: string,
  ): void {
    const viewsNum = Math.floor(140 + Math.random() * 840);
    const likesNum = Math.floor(viewsNum * 0.14);
    const post: SocialPost = {
      id: `post-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      handle,
      caption,
      hashtag,
      location: getZoneName(this.playerX, this.playerZ),
      views: `${viewsNum}K`,
      likes: `${likesNum}K`,
      claimed: false,
      rewardCash,
      accent,
    };
    this.socialFeed = [post, ...this.socialFeed].slice(0, 12);
    this.unreadSocialCount = Math.min(9, this.unreadSocialCount + 1);
  }

  public selectOrBuyOutfit(outfitId: OutfitId): void {
    const outfit = OUTFITS.find((o) => o.id === outfitId);
    if (!outfit) return;
    const owned = this.save.unlockedOutfits.includes(outfitId);
    if (!owned) {
      if (this.save.cash < outfit.price) {
        this.showToast(`Need ${formatRupees(outfit.price)} for ${outfit.name}.`, 'red');
        return;
      }
      this.save.cash -= outfit.price;
      this.save.respect += 120;
      this.save.unlockedOutfits.push(outfitId);
      this.audio.playCashPickup();
    }
    this.save.activeOutfit = outfitId;
    this.sheru.applyOutfit(this.save.activeOutfit, this.save.hasCrown);
    persistSaveData(this.save);
    this.showToast(`Equipped ${outfit.name}!`, 'gold');
    this.emitHud();
  }

  public buyOrToggleCrown(): void {
    if (!this.save.hasCrown) {
      const price = 150000;
      if (this.save.cash < price) {
        this.showToast(`Need ${formatRupees(price)} for the 24K Royal Crown.`, 'red');
        return;
      }
      this.save.cash -= price;
      this.save.respect += 350;
      this.save.hasCrown = true;
      this.audio.playMissionComplete();
      this.showToast('24K Royal Crown equipped!', 'green');
    } else {
      this.save.hasCrown = !this.save.hasCrown;
    }
    this.sheru.applyOutfit(this.save.activeOutfit, this.save.hasCrown);
    persistSaveData(this.save);
    this.emitHud();
  }

  public upgradeMansion(): void {
    if (this.save.mansionLevel >= 3) return;
    const cost = this.save.mansionLevel === 1 ? 100000 : 250000;
    if (this.save.cash < cost) {
      this.showToast(`Need ${formatRupees(cost)} for Mansion Level ${this.save.mansionLevel + 1}.`, 'red');
      return;
    }
    this.save.cash -= cost;
    this.save.mansionLevel += 1;
    this.save.respect += 450;
    this.world.applyMansionLevel(this.save.mansionLevel);
    persistSaveData(this.save);
    this.audio.playMissionComplete();
    this.showToast(
      this.save.mansionLevel === 2
        ? 'Golden Courtyard Fountain built at Sheru Villa!'
        : 'Golden Triumph Arch & Mega Yacht unlocked at Sheru Beach!',
      'green',
    );
    this.emitHud();
  }

  public teleportTo(zone: TeleportZone): void {
    if (this.activeVehicle) this.exitVehicle();
    if (zone === 'mansion') {
      this.playerX = 0;
      this.playerZ = -84;
      this.playerHeading = Math.PI;
    } else if (zone === 'ocean_view') {
      this.playerX = OCEAN_VIEW_POS.x;
      this.playerZ = OCEAN_VIEW_POS.z + 13.5;
      this.playerHeading = Math.PI;
    } else if (zone === 'malibu_club') {
      this.playerX = MALIBU_CLUB_POS.x;
      this.playerZ = MALIBU_CLUB_POS.z + 13.5;
      this.playerHeading = Math.PI;
    } else if (zone === 'helipad') {
      this.playerX = -17;
      this.playerZ = -84;
      this.playerHeading = -Math.PI / 2;
    } else if (zone === 'garage') {
      this.playerX = PAY_AND_SPRAY_POS.x;
      this.playerZ = PAY_AND_SPRAY_POS.z + 10;
      this.playerHeading = Math.PI;
    } else if (zone === 'armory') {
      this.playerX = ARMORY_POS.x;
      this.playerZ = ARMORY_POS.z + 9.5;
      this.playerHeading = Math.PI;
    } else if (zone === 'bank') {
      this.playerX = BANK_POS.x;
      this.playerZ = BANK_POS.z + 10.5;
      this.playerHeading = Math.PI;
    } else if (zone === 'airport') {
      this.playerX = AIRPORT_POS.x;
      this.playerZ = AIRPORT_POS.z;
      this.playerHeading = -Math.PI / 2;
    } else if (zone === 'port') {
      this.playerX = PORT_POS.x;
      this.playerZ = PORT_POS.z;
      this.playerHeading = Math.PI / 2;
    } else if (zone === 'keys') {
      this.playerX = KEYS_POS.x;
      this.playerZ = KEYS_POS.z;
      this.playerHeading = 0;
    } else if (zone === 'grassrivers') {
      this.playerX = GRASSRIVERS_POS.x + 8;
      this.playerZ = GRASSRIVERS_POS.z + 6;
      this.playerHeading = 0;
    } else if (zone === 'bazaar') {
      this.playerX = BAZAAR_POS.x + 12;
      this.playerZ = BAZAAR_POS.z + 10;
      this.playerHeading = -Math.PI / 2;
    } else if (zone === 'police_thana') {
      this.playerX = POLICE_THANA_POS.x - 12;
      this.playerZ = POLICE_THANA_POS.z + 10;
      this.playerHeading = Math.PI / 2;
    } else if (zone === 'village') {
      this.playerX = GAON_VILLAGE_POS.x;
      this.playerZ = GAON_VILLAGE_POS.z + 12;
      this.playerHeading = Math.PI;
    } else if (zone === 'petrol_pump') {
      this.playerX = PETROL_PUMP_POS.x;
      this.playerZ = PETROL_PUMP_POS.z + 8;
      this.playerHeading = Math.PI;
    } else if (zone === 'city') {
      this.playerX = 0;
      this.playerZ = 32;
      this.playerHeading = 0;
    } else {
      this.playerX = 0;
      this.playerZ = 144;
      this.playerHeading = 0;
    }
    this.playerY = this.getSurfaceHeightAt(this.playerX, this.playerZ, 0);
    this.playerVy = 0;
    this.sheru.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.spawnBurst(this.playerX, this.playerY + 1.4, this.playerZ, 0xf43f8e, 10);
    this.emitHud();
  }

  public setWaypoint(x: number, z: number): void {
    const cx = THREE.MathUtils.clamp(x, -238, 238);
    const cz = THREE.MathUtils.clamp(z, -158, 266);
    this.waypoint = { x: cx, z: cz };
    const wy = Math.max(0, groundHeightAt(cx, cz));
    this.waypointBeacon.position.set(cx, wy, cz);
    this.waypointBeacon.visible = true;
    const zoneLabel = getZoneName(cx, cz);
    this.showToast(`GPS Waypoint set: ${zoneLabel}`, 'gold');
    this.emitHud();
  }

  public clearWaypoint(): void {
    this.waypoint = null;
    this.waypointBeacon.visible = false;
    this.emitHud();
  }

  public teleportToCoords(x: number, z: number): void {
    if (this.activeVehicle) this.exitVehicle();
    const cx = THREE.MathUtils.clamp(x, -236, 236);
    const cz = THREE.MathUtils.clamp(z, -156, 264);
    this.playerX = cx;
    this.playerZ = cz;
    this.playerY = Math.max(0.1, this.getSurfaceHeightAt(cx, cz, 0));
    this.playerVy = 0;
    this.sheru.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.spawnBurst(this.playerX, this.playerY + 1.4, this.playerZ, 0x22d3ee, 10);
    this.showToast(`Fast Traveled to ${getZoneName(cx, cz)}`, 'green');
    this.emitHud();
  }

  // -------------------- WEAPON, SHOOTING, EXPLOSION & DESTRUCTIBLES --------------------

  public triggerPrimaryAction(): void {
    if (!this.started || this.activeVehicle || this.fireCooldown > 0) return;
    this.audio.unlock();
    const def = WEAPONS.find((w) => w.id === this.activeWeapon) ?? WEAPONS[0];
    this.fireCooldown = def.fireRate;

    if (def.kind === 'melee') {
      this.performMeleeAttack(def.id === 'bat');
    } else if (def.kind === 'hitscan') {
      this.performHitscanShot(def.id, def.damage, def.range, def.recoil);
    } else {
      this.performRpgLaunch(def.recoil);
    }
  }

  private performMeleeAttack(isBat: boolean): void {
    this.attackTimer = isBat ? 0.42 : 0.34;
    this.comboStep = isBat ? 1 : (this.comboStep + 1) % 3;
    this.comboResetTimer = 1.1;

    this.playerX += Math.sin(this.playerHeading) * 0.45;
    this.playerZ += Math.cos(this.playerHeading) * 0.45;

    const reach = isBat ? 5.0 : 4.2;
    let hitAny = false;

    for (const enemy of this.rivals) {
      if (enemy.defeated) continue;
      const dist = Math.hypot(enemy.x - this.playerX, enemy.z - this.playerZ);
      if (dist < reach) {
        hitAny = true;
        const dmg = isBat ? 65 : this.comboStep === 2 ? 55 : 38;
        const ang = Math.atan2(enemy.x - this.playerX, enemy.z - this.playerZ);
        this.damageRival(enemy, dmg, Math.sin(ang) * (isBat ? 14 : 9), isBat ? 6.5 : 4.5, Math.cos(ang) * (isBat ? 14 : 9));
      }
    }

    // Smash nearby destructible props
    for (const prop of this.world.destructibles) {
      if (!prop.destroyed && Math.hypot(prop.x - this.playerX, prop.z - this.playerZ) < reach) {
        this.destroyProp(prop, Math.sin(this.playerHeading), Math.cos(this.playerHeading));
        hitAny = true;
      }
    }

    // Dent parked/traffic vehicles when swinging bat
    if (isBat) {
      for (const car of this.traffic) {
        if (car.destroyed) continue;
        const cx = car.axis === 'x' ? car.pos : car.laneCoord;
        const cz = car.axis === 'z' ? car.pos : car.laneCoord;
        if (Math.hypot(cx - this.playerX, cz - this.playerZ) < 4.8) {
          this.damageTrafficCar(car, 28);
          hitAny = true;
        }
      }
    }

    for (const p of this.pedestrians) {
      if (Math.hypot(p.x - this.playerX, p.z - this.playerZ) < 6.5) {
        p.panicTimer = 5.5;
      }
    }

    this.audio.playWeaponFire(isBat ? 'bat' : 'fists', hitAny);
    if (hitAny) {
      this.hitMarkerTimer = 0.2;
      if (!isBat && this.comboStep === 2) {
        this.showToast('ROYAL ROUNDHOUSE KICK!', 'gold');
      }
    }
  }

  private computeAimDirection(): void {
    this.camera.getWorldDirection(_camForward).normalize();
    _aimOrigin.copy(this.camera.position);
    // Align Sheru smoothly toward aim yaw
    const aimYaw = Math.atan2(_camForward.x, _camForward.z);
    this.playerHeading = aimYaw;
    this.sheru.group.rotation.y = this.playerHeading;

    // Slight bloom spread
    const spread = this.recoilBloom * 0.03;
    _aimDir.copy(_camForward);
    if (spread > 0.001) {
      _aimDir.x += (Math.random() - 0.5) * spread;
      _aimDir.y += (Math.random() - 0.5) * spread;
      _aimDir.z += (Math.random() - 0.5) * spread;
      _aimDir.normalize();
    }

    // Muzzle world position (from Sheru's right hand or slightly below camera in FP)
    if (this.cameraMode === 'hood') {
      _muzzleWorld.copy(this.camera.position).addScaledVector(_camForward, 0.8);
      _muzzleWorld.y -= 0.22;
    } else {
      this.sheru.muzzleFlash.getWorldPosition(_muzzleWorld);
    }
  }

  private raySphereDist(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    cx: number,
    cy: number,
    cz: number,
    r: number,
  ): number {
    const fx = ox - cx;
    const fy = oy - cy;
    const fz = oz - cz;
    const b = 2 * (fx * dx + fy * dy + fz * dz);
    const c = fx * fx + fy * fy + fz * fz - r * r;
    const disc = b * b - 4 * c;
    if (disc < 0) return -1;
    const t = (-b - Math.sqrt(disc)) * 0.5;
    return t > 0.5 ? t : -1;
  }

  private performHitscanShot(weaponId: WeaponId, damage: number, maxRange: number, recoil: number): void {
    this.computeAimDirection();
    this.muzzleFlashTimer = 0.065;
    this.sheru.muzzleFlash.visible = this.cameraMode !== 'hood';
    this.recoilBloom = Math.min(1, this.recoilBloom + recoil);
    this.camPitchOffset = THREE.MathUtils.clamp(this.camPitchOffset - recoil * 0.08, -0.45, 0.55);

    const ox = _aimOrigin.x;
    const oy = _aimOrigin.y;
    const oz = _aimOrigin.z;
    const dx = _aimDir.x;
    const dy = _aimDir.y;
    const dz = _aimDir.z;

    let bestDist = maxRange;
    let hitTarget: (() => void) | null = null;
    let hitSparkColor = 0xfef08a;

    // 1. Check ground intersection
    if (dy < -0.01) {
      const groundT = (this.playerY - oy) / dy;
      if (groundT > 1 && groundT < bestDist) {
        bestDist = groundT;
      }
    }

    // 2. Check Rival Enemies
    for (const enemy of this.rivals) {
      if (enemy.defeated) continue;
      const t = this.raySphereDist(ox, oy, oz, dx, dy, dz, enemy.x, enemy.y + 1.25, enemy.z, 1.15);
      if (t > 0 && t < bestDist) {
        bestDist = t;
        hitSparkColor = 0xef4444;
        hitTarget = () => {
          this.damageRival(enemy, damage, dx * 10, 4.2, dz * 10);
        };
      }
    }

    // 3. Check Police Cars
    for (let i = this.police.length - 1; i >= 0; i--) {
      const cop = this.police[i];
      const cy = this.getSurfaceHeightAt(cop.x, cop.z) + 1.0;
      const t = this.raySphereDist(ox, oy, oz, dx, dy, dz, cop.x, cy, cop.z, 2.3);
      if (t > 0 && t < bestDist) {
        bestDist = t;
        hitSparkColor = 0x38bdf8;
        hitTarget = () => {
          this.damagePoliceCar(cop, damage);
        };
      }
    }

    // 4b. Check Roaming Armored Cash Truck
    if (this.armoredTruck && !this.armoredTruck.cracked) {
      const ty = this.getSurfaceHeightAt(this.armoredTruck.x, this.armoredTruck.z) + 1.6;
      const t = this.raySphereDist(ox, oy, oz, dx, dy, dz, this.armoredTruck.x, ty, this.armoredTruck.z, 3.4);
      if (t > 0 && t < bestDist) {
        bestDist = t;
        hitSparkColor = 0xfbbf24;
        hitTarget = () => {
          this.damageArmoredTruck(damage);
        };
      }
    }

    // 4. Check Traffic Cars
    for (const car of this.traffic) {
      if (car.destroyed) continue;
      const cx = car.axis === 'x' ? car.pos : car.laneCoord;
      const cz = car.axis === 'z' ? car.pos : car.laneCoord;
      const t = this.raySphereDist(ox, oy, oz, dx, dy, dz, cx, 1.0, cz, 2.3);
      if (t > 0 && t < bestDist) {
        bestDist = t;
        hitSparkColor = 0xf97316;
        hitTarget = () => {
          this.damageTrafficCar(car, damage);
        };
      }
    }

    // 5. Check Player's parked vehicles (yes, you can shoot & blow them up GTA-style!)
    for (const v of this.vehicles) {
      if (v.destroyed) continue;
      const t = this.raySphereDist(ox, oy, oz, dx, dy, dz, v.x, v.y + 1.1, v.z, 2.2);
      if (t > 0 && t < bestDist) {
        bestDist = t;
        hitSparkColor = 0xfbbf24;
        hitTarget = () => {
          this.damageWorldVehicle(v, damage * 0.75);
        };
      }
    }

    // 6. Check Destructible Props (hydrants, lamps, supply crates!)
    for (const prop of this.world.destructibles) {
      if (prop.destroyed) continue;
      const centerY = prop.kind === 'lamp' ? prop.y + 3.0 : prop.y + 0.8;
      const rad = prop.kind === 'lamp' ? 1.4 : 1.15;
      const t = this.raySphereDist(ox, oy, oz, dx, dy, dz, prop.x, centerY, prop.z, rad);
      if (t > 0 && t < bestDist) {
        bestDist = t;
        hitSparkColor = prop.kind === 'hydrant' ? 0x38bdf8 : 0xfbbf24;
        hitTarget = () => {
          this.destroyProp(prop, dx, dz);
        };
      }
    }

    _hitPoint.set(ox + dx * bestDist, oy + dy * bestDist, oz + dz * bestDist);
    this.spawnBulletTracer(_muzzleWorld, _hitPoint);
    this.spawnBurst(_hitPoint.x, _hitPoint.y, _hitPoint.z, hitSparkColor, hitTarget ? 8 : 4);

    if (hitTarget) {
      hitTarget();
      this.hitMarkerTimer = 0.22;
    }

    // Gunshots startle nearby pedestrians
    for (const p of this.pedestrians) {
      if (Math.hypot(p.x - this.playerX, p.z - this.playerZ) < 28) {
        p.panicTimer = 6.5;
      }
    }

    this.audio.playWeaponFire(weaponId, Boolean(hitTarget));
  }

  private spawnBulletTracer(start: THREE.Vector3, end: THREE.Vector3): void {
    const dist = start.distanceTo(end);
    if (dist < 0.5) return;
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffe082,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(_tracerUnitGeo, mat);
    _tracerMid.addVectors(start, end).multiplyScalar(0.5);
    mesh.position.copy(_tracerMid);
    mesh.scale.set(1, dist, 1);
    _tmpVec.subVectors(end, start).normalize();
    mesh.quaternion.setFromUnitVectors(_upVec, _tmpVec);
    this.scene.add(mesh);
    this.tracers.push({ mesh, life: 0, maxLife: 0.085 });
  }

  private performRpgLaunch(recoil: number): void {
    this.computeAimDirection();
    this.muzzleFlashTimer = 0.14;
    this.sheru.muzzleFlash.visible = this.cameraMode !== 'hood';
    this.recoilBloom = Math.min(1, this.recoilBloom + recoil);
    this.camPitchOffset = THREE.MathUtils.clamp(this.camPitchOffset - 0.14, -0.45, 0.55);
    this.audio.playWeaponFire('rpg', false);

    // Build visible rocket projectile mesh
    const rocketGroup = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.72, 8),
      new THREE.MeshStandardMaterial({ color: 0x3b4d32, roughness: 0.5, metalness: 0.4 }),
    );
    body.rotation.x = Math.PI / 2;
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.28, 8),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.6 }),
    );
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 0.46;
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.48, 8),
      new THREE.MeshBasicMaterial({ color: 0xffa726 }),
    );
    flame.rotation.x = -Math.PI / 2;
    flame.position.z = -0.52;
    rocketGroup.add(body, tip, flame);

    const startX = _muzzleWorld.x + _aimDir.x * 0.6;
    const startY = _muzzleWorld.y + _aimDir.y * 0.6;
    const startZ = _muzzleWorld.z + _aimDir.z * 0.6;
    rocketGroup.position.set(startX, startY, startZ);
    rocketGroup.lookAt(startX + _aimDir.x * 10, startY + _aimDir.y * 10, startZ + _aimDir.z * 10);
    this.scene.add(rocketGroup);

    const speed = 64;
    this.rockets.push({
      mesh: rocketGroup,
      x: startX,
      y: startY,
      z: startZ,
      vx: _aimDir.x * speed,
      vy: _aimDir.y * speed,
      vz: _aimDir.z * speed,
      life: 0,
      smokeAccum: 0,
    });
  }

  private triggerExplosion(x: number, y: number, z: number, radius = 12): void {
    this.audio.playExplosion();
    this.camShakeTimer = 0.35;

    const sphereMat = new THREE.MeshBasicMaterial({
      color: 0xff7b1c,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const sphere = new THREE.Mesh(_explosionSphereGeo, sphereMat);
    sphere.position.set(x, y + 0.6, z);
    this.scene.add(sphere);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(_explosionRingGeo, ringMat);
    ring.position.set(x, groundHeightAt(x, z) + 0.25, z);
    this.scene.add(ring);

    this.explosions.push({ sphere, ring, life: 0, maxLife: 0.62, radius });

    // Fiery embers + rising black smoke cloud
    this.spawnBurst(x, y + 1.0, z, 0xff6b00, 18);
    this.spawnBurst(x, y + 1.4, z, 0xfef08a, 10);
    for (let i = 0; i < 8; i++) {
      this.spawnSmokePuff(
        x + (Math.random() - 0.5) * 3,
        y + 0.8 + Math.random() * 1.5,
        z + (Math.random() - 0.5) * 3,
        0x1e222a,
        1.25,
      );
    }

    // Blast Rivals with huge ragdoll launch!
    for (const enemy of this.rivals) {
      if (enemy.defeated) continue;
      const d = Math.hypot(enemy.x - x, enemy.z - z);
      if (d < radius) {
        const ang = Math.atan2(enemy.x - x, enemy.z - z);
        const force = (1 - d / radius) * 22 + 8;
        this.damageRival(enemy, 160, Math.sin(ang) * force, 12, Math.cos(ang) * force);
        this.hitMarkerTimer = 0.3;
      }
    }

    // Blast Destructible Props
    for (const prop of this.world.destructibles) {
      if (prop.destroyed) continue;
      const d = Math.hypot(prop.x - x, prop.z - z);
      if (d < radius) {
        const ang = Math.atan2(prop.x - x, prop.z - z);
        this.destroyProp(prop, Math.sin(ang), Math.cos(ang));
      }
    }

    // Blast Traffic Cars
    for (const car of this.traffic) {
      if (car.destroyed) continue;
      const cx = car.axis === 'x' ? car.pos : car.laneCoord;
      const cz = car.axis === 'z' ? car.pos : car.laneCoord;
      if (Math.hypot(cx - x, cz - z) < radius) {
        this.damageTrafficCar(car, 120);
      }
    }

    // Blast Police Cars
    for (let i = this.police.length - 1; i >= 0; i--) {
      const cop = this.police[i];
      if (Math.hypot(cop.x - x, cop.z - z) < radius) {
        this.damagePoliceCar(cop, 120);
      }
    }

    // Blast Armored Cash Truck
    if (this.armoredTruck && !this.armoredTruck.cracked) {
      if (Math.hypot(this.armoredTruck.x - x, this.armoredTruck.z - z) < radius + 2.5) {
        this.damageArmoredTruck(125);
      }
    }

    // Blast World Vehicles
    for (const v of this.vehicles) {
      if (v.destroyed) continue;
      const d = Math.hypot(v.x - x, v.z - z);
      if (d < radius * 0.9 && d > 0.5) {
        this.damageWorldVehicle(v, 70);
      }
    }

    // Panic pedestrians
    for (const p of this.pedestrians) {
      if (Math.hypot(p.x - x, p.z - z) < 38) {
        p.panicTimer = 8.0;
      }
    }

    this.addWantedStar(2, 'Explosive Chaos');
  }

  private damageRival(enemy: RivalEnemy, dmg: number, kbX: number, kbY: number, kbZ: number): void {
    enemy.hp -= dmg;
    enemy.hurtTimer = 0.35;
    enemy.vx = kbX;
    enemy.vy = kbY;
    enemy.vz = kbZ;
    this.spawnBurst(enemy.x, enemy.y + 1.3, enemy.z, 0xfbbf24, 9);

    if (enemy.hp <= 0 && !enemy.defeated) {
      this.defeatRival(enemy, kbX, Math.max(7.5, kbY), kbZ);
    }
  }

  private defeatRival(enemy: RivalEnemy, launchX = 0, launchY = 8, launchZ = 0): void {
    if (enemy.defeated) return;
    enemy.defeated = true;
    enemy.ragdollTimer = 3.2; // Tumbles dynamically before despawning!
    enemy.vx = launchX || (Math.random() - 0.5) * 12;
    enemy.vy = launchY;
    enemy.vz = launchZ || (Math.random() - 0.5) * 12;
    enemy.rotVelX = (Math.random() > 0.5 ? 1 : -1) * (6 + Math.random() * 5);
    enemy.rotVelZ = (Math.random() - 0.5) * 8;
    if (enemy.rig.hpBar) enemy.rig.hpBar.visible = false;

    this.missionCollected += 1;
    this.save.cash += 5000;
    this.save.respect += 30;
    persistSaveData(this.save);
    this.spawnBurst(enemy.x, enemy.y + 1.4, enemy.z, 0xef4444, 16);
    this.audio.playCashPickup();

    if (this.activeMissionDef?.kind === 'gang_fight') {
      if (this.missionCollected >= this.rivals.length) {
        this.completeActiveMission();
      } else {
        this.updateMissionBeacon();
      }
    }
    this.emitHud();
  }

  private damageTrafficCar(car: TrafficCar, dmg: number): void {
    if (car.destroyed) return;
    car.hp -= dmg;
    const cx = car.axis === 'x' ? car.pos : car.laneCoord;
    const cz = car.axis === 'z' ? car.pos : car.laneCoord;
    this.spawnBurst(cx, 1.2, cz, 0xf97316, 6);
    this.addWantedStar(1, 'Assault on Traffic');

    if (car.hp <= 0) {
      car.destroyed = true;
      car.curSpeed = 0;
      car.respawnTimer = 26;
      car.rig.bodyMaterials.forEach((m) => m.color.setHex(0x18181b));
      this.triggerExplosion(cx, 0.8, cz, 10);
    }
  }

  private damagePoliceCar(cop: PoliceAgent, dmg: number): void {
    cop.hp -= dmg;
    const cy = this.getSurfaceHeightAt(cop.x, cop.z);
    this.spawnBurst(cop.x, cy + 1.2, cop.z, 0x38bdf8, 8);
    this.addWantedStar(1, 'Attacking Police');

    if (cop.hp <= 0) {
      const idx = this.police.indexOf(cop);
      if (idx >= 0) {
        this.scene.remove(cop.rig.group);
        this.police.splice(idx, 1);
      }
      this.save.cash += 7500;
      this.save.respect += 65;
      persistSaveData(this.save);
      this.triggerExplosion(cop.x, cy + 0.8, cop.z, 11);
      this.showToast('Police Interceptor Destroyed! +₹7,500', 'gold');
      this.emitHud();
    }
  }

  private damageWorldVehicle(v: WorldVehicle, dmg: number): void {
    if (v.destroyed) return;
    v.hp = Math.max(0, v.hp - dmg);
    if (v.hp <= 0) {
      v.destroyed = true;
      v.speed = 0;
      v.respawnTimer = 14;
      v.rig.bodyMaterials.forEach((m) => m.color.setHex(0x16161a));
      if (this.activeVehicle === v) {
        this.exitVehicle();
        this.applyPlayerDamage(25);
        this.showToast(`${v.rig.name} exploded! Respawning at Royal Hill Villa shortly.`, 'red');
      }
      this.triggerExplosion(v.x, v.y + 0.9, v.z, 10.5);
    }
  }

  private damageArmoredTruck(dmg: number): void {
    const truck = this.armoredTruck;
    if (!truck || truck.cracked) return;
    truck.hp = Math.max(0, truck.hp - dmg);
    const ty = this.getSurfaceHeightAt(truck.x, truck.z);
    this.spawnBurst(truck.x, ty + 1.8, truck.z, 0xfbbf24, 10);
    this.addWantedStar(1, 'Attacking Armored Convoy');

    if (truck.hp <= 0) {
      truck.cracked = true;
      truck.respawnTimer = 46;
      truck.rig.setDoorsOpen(true);
      this.audio.playExplosion();
      this.camShakeTimer = 0.28;
      this.spawnBurst(truck.x, ty + 2.2, truck.z, 0x10b981, 24);
      this.spawnBurst(truck.x, ty + 2.4, truck.z, 0xfbbf24, 18);

      // Spill 5 high-value ₹20,000 Securicor cash briefcases behind the blown vault doors!
      const backX = truck.x - Math.sin(truck.heading) * 4.5;
      const backZ = truck.z - Math.cos(truck.heading) * 4.5;
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        const bx = backX + Math.cos(ang) * (2.2 + (i % 2) * 1.1);
        const bz = backZ + Math.sin(ang) * (2.2 + (i % 2) * 1.1);
        const by = this.getSurfaceHeightAt(bx, bz) + 0.95;
        const bag = createCashBriefcase();
        bag.scale.setScalar(1.38);
        bag.position.set(bx, by, bz);
        this.scene.add(bag);
        this.freeCash.push({
          mesh: bag,
          x: bx,
          y: by,
          z: bz,
          collected: false,
          respawnTimer: 0,
          amount: 20000,
          oneShot: true,
        });
      }

      this.addWantedStar(3, 'Armored Truck Heist');
      this.stuntBanner = 'ARMORED VAULT CRACKED · GRAB ₹1,00,000 LOOT';
      this.stuntBannerTimer = 4.2;
      this.showToast('ARMORED TRUCK CRACKED! Grab the 5 cash bags before Vice PD Air-1 arrives!', 'green');
      this.postViralEvent(
        '@ViceSecuricorAlert',
        'BREAKING: Someone just blew open a Securicor armored cash truck downtown & spilled ₹1,00,000 across the avenue!! 🚔💸',
        '#ArmoredHeist',
        18000,
        '#fbbf24',
      );
      this.emitHud();
    }
  }

  private destroyProp(prop: DestructibleProp, hitDirX: number, hitDirZ: number): void {
    if (prop.destroyed) return;
    prop.destroyed = true;
    prop.respawnTimer = 42;

    if (prop.kind === 'hydrant') {
      prop.geyserTimer = 10.5;
      prop.mesh.scale.set(1, 0.55, 1);
      this.spawnBurst(prop.x, prop.y + 0.8, prop.z, 0x38bdf8, 16);
      this.audio.playCrash();
    } else if (prop.kind === 'lamp') {
      prop.fallVelX = hitDirZ * 2.4 || 2.2;
      prop.fallVelZ = -hitDirX * 2.4 || 1.2;
      this.spawnBurst(prop.x, prop.y + 3.8, prop.z, 0xfef08a, 14);
      this.audio.playCrash();
    } else {
      // Supply crate shatters & awards bonus cash!
      prop.mesh.visible = false;
      this.spawnBurst(prop.x, prop.y + 0.8, prop.z, 0xb47b44, 16);
      this.save.cash += 2500;
      this.save.respect += 10;
      persistSaveData(this.save);
      this.audio.playCashPickup();
      this.showToast('Supply Crate Smashed! +₹2,500', 'green');
    }
  }

  public triggerEnterOrExitVehicle(): void {
    if (!this.started) return;
    this.audio.unlock();
    if (this.activeVehicle) {
      this.exitVehicle();
      return;
    }
    const nearest = this.findNearestVehicle(6.8);
    if (nearest && !nearest.destroyed) {
      this.pendingEnterVehicle = nearest;
      this.enterAnimTimer = 0.24;
      this.audio.playJump();
    }
  }

  public triggerLionRoar(): void {
    if (!this.started || this.roarCooldown > 0) return;
    this.audio.unlock();
    this.roarCooldown = 4.0;
    this.roarAnim = 0.001;
    this.audio.playLionRoar();

    const cx = this.activeVehicle ? this.activeVehicle.x : this.playerX;
    const cy = this.activeVehicle ? this.activeVehicle.y : this.playerY;
    const cz = this.activeVehicle ? this.activeVehicle.z : this.playerZ;
    this.roarRing.position.set(cx, cy + 0.5, cz);
    this.roarRing.scale.setScalar(1);
    this.roarRing.visible = true;

    let bonusCollected = 0;
    for (const item of this.freeCash) {
      if (!item.collected && Math.hypot(item.x - cx, item.z - cz) < 19) {
        this.collectFreeCash(item);
        bonusCollected++;
      }
    }

    for (const p of this.pedestrians) {
      if (Math.hypot(p.x - cx, p.z - cz) < 26) {
        p.panicTimer = 6.5;
      }
    }

    for (const enemy of this.rivals) {
      if (!enemy.defeated && Math.hypot(enemy.x - cx, enemy.z - cz) < 16) {
        const ang = Math.atan2(enemy.x - cx, enemy.z - cz);
        this.damageRival(enemy, 75, Math.sin(ang) * 16, 9, Math.cos(ang) * 16);
      }
    }

    for (const prop of this.world.destructibles) {
      if (!prop.destroyed && Math.hypot(prop.x - cx, prop.z - cz) < 12) {
        const ang = Math.atan2(prop.x - cx, prop.z - cz);
        this.destroyProp(prop, Math.sin(ang), Math.cos(ang));
      }
    }

    if (this.armoredTruck && !this.armoredTruck.cracked && Math.hypot(this.armoredTruck.x - cx, this.armoredTruck.z - cz) < 16) {
      this.damageArmoredTruck(85);
    }

    this.spawnBurst(cx, cy + 1.8, cz, 0xfbbf24, 16);
    if (bonusCollected > 0) {
      this.showToast(`SHERU ROAR! Pulled ${bonusCollected} cash stash${bonusCollected > 1 ? 'es' : ''}!`, 'gold');
    } else {
      this.showToast('SHERU BHAI LION ROAR!', 'gold');
    }
  }

  public startMission(missionId: string): void {
    const def = MISSIONS.find((m) => m.id === missionId);
    if (!def) return;
    this.cancelMission(true);

    this.activeMissionDef = def;
    this.missionTimeLeft = def.timeLimit;
    this.missionCollected = 0;
    this.missionTargets = [];
    this.clearRivals();

    if (def.kind === 'cargo_drop' && this.activeVehicle?.rig.type !== 'helicopter') {
      const chopper = this.vehicles.find((v) => v.rig.type === 'helicopter');
      if (chopper) {
        if (this.activeVehicle) this.exitVehicle();
        this.enterVehicle(chopper);
      }
    } else if (def.kind === 'gang_fight') {
      if (this.activeVehicle) this.exitVehicle();
      this.playerX = 0;
      this.playerZ = 22;
      this.playerY = this.getSurfaceHeightAt(0, 22);
      this.playerHeading = 0;
      this.sheru.group.position.set(0, this.playerY, 22);
      if (this.activeWeapon === 'fists') {
        this.selectWeapon('rifle');
      }
      def.points.forEach((pt, idx) => {
        const rig = createNpcCharacter(true, idx);
        const gy = this.getSurfaceHeightAt(pt.x, pt.z);
        rig.group.position.set(pt.x, gy, pt.z);
        this.scene.add(rig.group);
        this.rivals.push({
          rig,
          x: pt.x,
          y: gy,
          z: pt.z,
          vx: 0,
          vy: 0,
          vz: 0,
          rotVelX: 0,
          rotVelZ: 0,
          heading: Math.PI,
          hp: 100,
          maxHp: 100,
          walkPhase: idx,
          hurtTimer: 0,
          attackCooldown: 1.0,
          defeated: false,
          ragdollTimer: 0,
        });
      });
    } else if (def.kind === 'police_escape') {
      if (!this.activeVehicle) {
        const car = this.vehicles.find((v) => v.rig.type === 'supercar' && !v.destroyed) ?? this.vehicles[0];
        if (car) {
          car.hp = 100;
          car.destroyed = false;
          car.x = 24;
          car.z = 64;
          car.y = this.getSurfaceHeightAt(24, 64);
          car.heading = -Math.PI / 2;
          car.speed = 18;
          this.enterVehicle(car);
        }
      }
      this.wantedLevel = 0;
      this.addWantedStar(3, '3-Star Police Pursuit');
    } else if (
      (def.kind === 'street_race' || def.kind === 'time_trial' || def.kind === 'vip_escort') &&
      !this.activeVehicle
    ) {
      const pref =
        this.vehicles.find((v) => v.rig.type === def.recommendedVehicle && !v.destroyed) ??
        this.vehicles.find((v) => v.rig.type === 'supercar' && !v.destroyed) ??
        this.vehicles[0];
      if (pref) {
        pref.hp = 100;
        pref.destroyed = false;
        const startZ = def.kind === 'vip_escort' || def.kind === 'time_trial' ? -62 : -18;
        pref.x = 0;
        pref.z = startZ;
        pref.y = this.getSurfaceHeightAt(0, startZ);
        pref.heading = 0;
        pref.speed = 0;
        this.enterVehicle(pref);
      }
    }

    if (def.kind !== 'gang_fight') {
      def.points.forEach((pt, idx) => {
        const targetGroup = this.createMissionTargetVisual(def.kind);
        const y =
          def.kind === 'cargo_drop'
            ? pt.y
            : this.getSurfaceHeightAt(pt.x, pt.z) + (def.kind === 'stunt_jumps' ? 3.5 : 1.6);
        targetGroup.position.set(pt.x, y, pt.z);
        if (this.isSequentialMission(def.kind)) {
          targetGroup.visible = idx === 0;
        }
        this.scene.add(targetGroup);
        this.missionTargets.push({ mesh: targetGroup, x: pt.x, y, z: pt.z, collected: false });
      });
    }

    this.updateMissionBeacon();
    this.audio.playCheckpoint();
    this.showToast(`Mission Started: ${def.title}`, 'gold');
    this.emitHud();
  }

  private isSequentialMission(kind: MissionDef['kind']): boolean {
    return (
      kind === 'street_race' ||
      kind === 'cargo_drop' ||
      kind === 'vip_escort' ||
      kind === 'time_trial' ||
      kind === 'royal_delivery'
    );
  }

  private clearRivals(): void {
    for (const r of this.rivals) this.scene.remove(r.rig.group);
    this.rivals = [];
  }

  public cancelMission(silent = false): void {
    for (const t of this.missionTargets) this.scene.remove(t.mesh);
    this.missionTargets = [];
    this.clearRivals();
    this.activeMissionDef = null;
    this.missionBeaconBeam.visible = false;
    if (!silent) {
      this.showToast('Mission cancelled.', 'red');
      this.emitHud();
    }
  }

  private completeActiveMission(): void {
    if (!this.activeMissionDef) return;
    const reward = this.activeMissionDef.reward;
    const title = this.activeMissionDef.title;
    const id = this.activeMissionDef.id;
    this.save.cash += reward;
    this.save.respect += 320;
    if (!this.save.completedMissions.includes(id)) {
      this.save.completedMissions.push(id);
    }
    persistSaveData(this.save);
    this.cancelMission(true);
    this.audio.playMissionComplete();
    this.showToast(`Mission Complete: ${title}! +${formatRupees(reward)}`, 'green');
    this.emitHud();
  }

  private createMissionTargetVisual(kind: MissionDef['kind']): THREE.Group {
    const g = new THREE.Group();
    if (kind === 'street_race' || kind === 'cargo_drop' || kind === 'time_trial' || kind === 'vip_escort') {
      const radius = kind === 'cargo_drop' ? 5.6 : 4.4;
      const col = kind === 'vip_escort' ? 0x38bdf8 : kind === 'time_trial' ? 0xf97316 : 0xfbbf24;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.36, 12, 28),
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 1.4,
          metalness: 0.85,
          roughness: 0.2,
        }),
      );
      g.add(ring);
    } else if (kind === 'police_escape') {
      const safeRing = new THREE.Mesh(
        new THREE.TorusGeometry(5.2, 0.4, 12, 28),
        new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 1.8 }),
      );
      safeRing.rotation.x = Math.PI / 2;
      g.add(safeRing);
    } else if (kind === 'stunt_jumps') {
      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(2.1, 0),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 1.3,
          metalness: 0.7,
          roughness: 0.2,
        }),
      );
      g.add(star);
    } else {
      const briefcase = createCashBriefcase();
      briefcase.scale.setScalar(1.65);
      g.add(briefcase);
    }
    return g;
  }

  private updateMissionBeacon(): void {
    if (!this.activeMissionDef) {
      this.missionBeaconBeam.visible = false;
      return;
    }
    if (this.activeMissionDef.kind === 'gang_fight') {
      const nextRival = this.rivals.find((r) => !r.defeated);
      if (!nextRival) {
        this.missionBeaconBeam.visible = false;
        return;
      }
      this.missionBeaconBeam.visible = true;
      this.missionBeaconBeam.position.set(nextRival.x, 42, nextRival.z);
      return;
    }
    const next = this.missionTargets.find((t) => !t.collected);
    if (!next) {
      this.missionBeaconBeam.visible = false;
      return;
    }
    next.mesh.visible = true;
    this.missionBeaconBeam.visible = true;
    this.missionBeaconBeam.position.set(next.x, next.y + 38, next.z);
  }

  private updateDriverAndCharacterVisibility(): void {
    if (this.activeVehicle) {
      this.sheru.group.visible = false;
      this.activeVehicle.rig.setDriverVisible(this.cameraMode !== 'hood');
    } else {
      this.sheru.group.visible = this.cameraMode !== 'hood';
    }
  }

  private enterVehicle(v: WorldVehicle): void {
    this.activeVehicle = v;
    this.pendingEnterVehicle = null;
    this.enterAnimTimer = 0;
    this.updateDriverAndCharacterVisibility();
    this.audio.playEnterVehicle();
    this.showToast(
      v.rig.type === 'helicopter'
        ? `Flying ${v.rig.name} — Space: Up · Shift/C: Down · V: Camera · N: Radio`
        : v.rig.type === 'bike'
          ? `Riding ${v.rig.name} — Shift: Nitro · V: Hood Cam · N: Radio`
          : `Driving ${v.rig.name} — Shift: Nitro · Space: Drift · V: Camera · N: Radio`,
      'gold',
    );
    this.emitHud();
  }

  private exitVehicle(): void {
    if (!this.activeVehicle) return;
    const v = this.activeVehicle;
    v.rig.setDriverVisible(false);
    v.rig.setBraking(false);
    let exX = v.x - Math.cos(v.heading) * 3.2;
    let exZ = v.z + Math.sin(v.heading) * 3.2;
    let surfY = this.getSurfaceHeightAt(exX, exZ);
    if (v.rig.type === 'boat' && surfY < -0.8) {
      const docks = [
        { x: 26, z: 174 },
        { x: -30, z: 152 },
        { x: 0, z: 224 },
        { x: 162, z: 86 },
      ];
      let nearest = docks[0];
      let bestD = Infinity;
      for (const d of docks) {
        const dist = Math.hypot(d.x - v.x, d.z - v.z);
        if (dist < bestD) {
          bestD = dist;
          nearest = d;
        }
      }
      exX = nearest.x;
      exZ = nearest.z;
      surfY = Math.max(0.2, this.getSurfaceHeightAt(exX, exZ));
      this.showToast('Stepped safely onto the nearest Leonida dock!', 'gold');
    }
    this.playerX = exX;
    this.playerZ = exZ;
    this.playerY = surfY + 0.55;
    this.playerVy = 4.2;
    this.playerHeading = v.heading;
    this.sheru.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.sheru.group.rotation.y = this.playerHeading;

    v.rig.nitroFlames.forEach((f) => {
      f.visible = false;
    });
    this.activeVehicle = null;
    this.rpmPct = 0;
    this.gear = 'N';
    this.updateDriverAndCharacterVisibility();
    this.emitHud();
  }

  private findNearestVehicle(maxDist: number): WorldVehicle | null {
    let best: WorldVehicle | null = null;
    let bestDist = maxDist;
    for (const v of this.vehicles) {
      if (v.destroyed) continue;
      const d = Math.hypot(v.x - this.playerX, v.z - this.playerZ);
      if (d < bestDist && Math.abs(v.y - this.playerY) < 5) {
        bestDist = d;
        best = v;
      }
    }
    return best;
  }

  private collectFreeCash(item: FreeCashItem): void {
    item.collected = true;
    item.mesh.visible = false;
    item.respawnTimer = 35;
    const baseAmount = item.amount ?? 3500;
    const luciaBoost = item.amount && this.activeProtagonist === 'lucia' ? 1.35 : 1.0;
    const payout = Math.round(baseAmount * luciaBoost);
    this.save.cash += payout;
    this.save.respect += item.amount ? 55 : 15;
    persistSaveData(this.save);
    this.audio.playCashPickup();
    this.spawnBurst(item.x, item.y, item.z, item.amount ? 0xfbbf24 : 0x10b981, item.amount ? 16 : 10);
    if (item.amount) {
      this.showToast(`HEIST LOOT +${formatRupees(payout)}!`, 'green');
    }
    if (item.oneShot) {
      this.scene.remove(item.mesh);
      const idx = this.freeCash.indexOf(item);
      if (idx >= 0) this.freeCash.splice(idx, 1);
    }
  }

  private collectMissionTarget(t: MissionTargetMesh): void {
    if (!this.activeMissionDef || t.collected) return;
    t.collected = true;
    t.mesh.visible = false;
    this.missionCollected += 1;
    this.spawnBurst(t.x, t.y, t.z, 0xfbbf24, 16);

    if (this.missionCollected >= this.missionTargets.length) {
      this.completeActiveMission();
    } else {
      this.audio.playCheckpoint();
      this.updateMissionBeacon();
    }
    this.emitHud();
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count: number): void {
    if (this.particles.length > 140) return;
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(_boxParticleGeo, mat);
      m.position.set(x, y, z);
      this.scene.add(m);
      const a = Math.random() * Math.PI * 2;
      const sp = 4 + Math.random() * 7;
      this.particles.push({
        mesh: m,
        vx: Math.cos(a) * sp,
        vy: 3 + Math.random() * 7,
        vz: Math.sin(a) * sp,
        gravity: 15,
        grow: 0,
        life: 0,
        maxLife: 0.5 + Math.random() * 0.35,
      });
    }
  }

  private spawnSmokePuff(x: number, y: number, z: number, colorHex: number, scale = 0.65): void {
    if (this.particles.length > 150) return;
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });
    const m = new THREE.Mesh(_smokeSphereGeo, mat);
    m.position.set(x, y, z);
    m.scale.setScalar(scale);
    this.scene.add(m);
    this.particles.push({
      mesh: m,
      vx: (Math.random() - 0.5) * 1.4,
      vy: 2.2 + Math.random() * 1.8,
      vz: (Math.random() - 0.5) * 1.4,
      gravity: -0.6,
      grow: 1.6,
      life: 0,
      maxLife: 0.75 + Math.random() * 0.4,
    });
  }

  private spawnWaterJet(x: number, y: number, z: number): void {
    if (this.particles.length > 150) return;
    const mat = new THREE.MeshBasicMaterial({
      color: 0xa5f3fc,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const m = new THREE.Mesh(_waterDropGeo, mat);
    m.position.set(x + (Math.random() - 0.5) * 0.25, y + 0.65, z + (Math.random() - 0.5) * 0.25);
    this.scene.add(m);
    this.particles.push({
      mesh: m,
      vx: (Math.random() - 0.5) * 2.2,
      vy: 11 + Math.random() * 4.5,
      vz: (Math.random() - 0.5) * 2.2,
      gravity: 19,
      grow: 0.3,
      life: 0,
      maxLife: 0.85,
    });
  }

  private showToast(text: string, tone: 'gold' | 'green' | 'red'): void {
    this.toastText = text;
    this.toastTone = tone;
    this.toastTimer = 4.2;
  }

  // -------------------- INPUT HANDLERS --------------------

  private onKeyDown(e: KeyboardEvent): void {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    this.keys.add(code);

    if (!this.started) {
      if (code === 'Enter' || code === 'Space') this.startGame();
      return;
    }

    if (code === 'Digit1') this.selectWeapon('fists');
    else if (code === 'Digit2') this.selectWeapon('bat');
    else if (code === 'Digit3') this.selectWeapon('pistol');
    else if (code === 'Digit4') this.selectWeapon('rifle');
    else if (code === 'Digit5') this.selectWeapon('rpg');
    else if (code === 'KeyV') this.cycleCameraMode();
    else if (code === 'KeyN') this.cycleRadioStation();
    else if (code === 'KeyE' || code === 'KeyF') {
      if (code === 'KeyF' && !this.activeVehicle) {
        if (this.triggerNearbyInteraction() || this.triggerNpcTalk()) {
          return;
        }
      }
      const distHub = Math.hypot(this.playerX - 11, this.playerZ - -68);
      if (
        code === 'KeyF' &&
        !this.activeMissionDef &&
        !this.activeVehicle &&
        distHub < 6.5 &&
        !this.findNearestVehicle(6.8)
      ) {
        const nextMission =
          MISSIONS.find((m) => !this.save.completedMissions.includes(m.id)) ?? MISSIONS[0];
        this.startMission(nextMission.id);
      } else {
        this.triggerEnterOrExitVehicle();
      }
    } else if (code === 'KeyR') {
      this.triggerLionRoar();
    } else if (code === 'KeyX') {
      this.cycleProtagonist();
    } else if (code === 'KeyG') {
      this.toggleFocusMode();
    } else if (code === 'KeyP') {
      if (Math.hypot(this.playerX - PAY_AND_SPRAY_POS.x, this.playerZ - PAY_AND_SPRAY_POS.z) < 12) {
        this.usePayAndSpray();
      }
    }
  }

  private onKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private onWheel(e: WheelEvent): void {
    if (!this.started || this.activeVehicle) return;
    const order: WeaponId[] = ['fists', 'bat', 'pistol', 'rifle', 'rpg'];
    const cur = order.indexOf(this.activeWeapon);
    const next = (cur + (e.deltaY > 0 ? 1 : -1) + order.length) % order.length;
    this.selectWeapon(order[next]);
  }

  private onPointerDown(e: PointerEvent): void {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    this.dragPointerId = e.pointerId;
    this.pointerDownX = e.clientX;
    this.pointerDownY = e.clientY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.pointerMovedDist = 0;

    // For firearms on desktop mouse: press/hold fires immediately while dragging aims smoothly!
    if (this.started && !this.activeVehicle && e.pointerType === 'mouse') {
      const isGun = this.activeWeapon === 'pistol' || this.activeWeapon === 'rifle' || this.activeWeapon === 'rpg';
      if (isGun) {
        this.mouseFireHeld = true;
        this.triggerPrimaryAction();
      }
    }
  }

  private onPointerMove(e: PointerEvent): void {
    if (this.dragPointerId !== e.pointerId) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.pointerMovedDist += Math.hypot(dx, dy);
    this.camYawOffset -= dx * 0.006 * this.cameraSensitivity;
    this.camPitchOffset = THREE.MathUtils.clamp(
      this.camPitchOffset + dy * 0.0045 * this.cameraSensitivity,
      -0.45,
      0.55,
    );
  }

  private onPointerUp(e: PointerEvent): void {
    if (this.dragPointerId !== e.pointerId) return;
    const wasTap =
      this.pointerMovedDist < 9 && Math.hypot(e.clientX - this.pointerDownX, e.clientY - this.pointerDownY) < 9;
    this.dragPointerId = null;
    this.mouseFireHeld = false;

    // Melee quick-click on canvas
    if (wasTap && this.started && !this.activeVehicle && e.pointerType === 'mouse') {
      if (this.activeWeapon === 'fists' || this.activeWeapon === 'bat') {
        this.triggerPrimaryAction();
      }
    }
  }

  private onResize(): void {
    if (this.disposed) return;
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  // -------------------- RENDER & PHYSICS LOOP --------------------

  private startLoop(): void {
    this.clock.start();
    const tick = () => {
      if (this.disposed) return;
      const dt = Math.min(this.clock.getDelta(), 0.05);
      this.update(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) this.afterDraw(tick);
      else this.frameId = requestAnimationFrame(tick);
    };
    tick();
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private update(rawDt: number): void {
    // Staged async boot loading progress bar before Main Menu reveals
    if (this.loadingProgress < 100) {
      this.bootTimer += rawDt;
      if (this.bootTimer < 0.16) {
        this.loadingProgress = 42;
        this.loadingStage = 'Building Sheru Nagar, Bazaar Chowk & Gaon Village...';
      } else if (this.bootTimer < 0.34) {
        this.loadingProgress = 76;
        this.loadingStage = 'Loading Humanoid Rigs, Vehicles & Traffic AI...';
      } else {
        this.loadingProgress = 100;
        this.loadingStage = 'Ready';
      }
      this.emitHud();
    }

    if (this.paused) {
      this.audio.updateContinuousAudio('foot', 0, false, false, 0, this.elapsed);
      return;
    }

    // GTA VI Slow-Motion Deadeye Focus time dilation!
    if (this.focusActive) {
      const drainRate = this.activeProtagonist === 'jason' ? 12 : 24;
      this.focusEnergy = Math.max(0, this.focusEnergy - rawDt * drainRate);
      if (this.focusEnergy <= 0) this.focusActive = false;
    } else if (this.focusEnergy < 100) {
      this.focusEnergy = Math.min(100, this.focusEnergy + rawDt * 14);
    }

    const dt = this.focusActive ? rawDt * 0.42 : rawDt;
    this.elapsed += dt;
    this.world.oceanUniforms.uTime.value = this.elapsed;
    this.world.poolUniforms.uTime.value = this.elapsed;
    const focusX = this.activeVehicle ? this.activeVehicle.x : this.playerX;
    const focusZ = this.activeVehicle ? this.activeVehicle.z : this.playerZ;
    this.world.updateSunFollow(focusX, focusZ);
    this.world.updateWeather(dt, focusX, focusZ);

    this.lodAccum += rawDt;
    if (this.lodAccum >= 0.25) {
      this.lodAccum = 0;
      this.world.updateLodCulling(focusX, focusZ, this.lodCullMult);
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= rawDt;
      if (this.toastTimer <= 0) this.toastText = null;
    }
    if (this.npcDialogueTimer > 0) {
      this.npcDialogueTimer -= rawDt;
      if (this.npcDialogueTimer <= 0) this.npcDialogue = null;
    }
    if (this.stuntBannerTimer > 0) {
      this.stuntBannerTimer -= rawDt;
      if (this.stuntBannerTimer <= 0) this.stuntBanner = null;
    }
    if (this.bazaarCooldown > 0) this.bazaarCooldown = Math.max(0, this.bazaarCooldown - dt);
    if (this.villageCooldown > 0) this.villageCooldown = Math.max(0, this.villageCooldown - dt);
    if (this.npcTipCooldown > 0) this.npcTipCooldown = Math.max(0, this.npcTipCooldown - dt);
    if (this.petrolCooldown > 0) this.petrolCooldown = Math.max(0, this.petrolCooldown - dt);

    // Optional Dynamic Day -> Sunset -> Night Auto-Cycle
    if (this.autoTimeCycle && this.started) {
      this.autoCycleTimer += dt;
      if (this.autoCycleTimer >= 55) {
        this.autoCycleTimer = 0;
        const order: TimeOfDay[] = ['day', 'sunset', 'night'];
        const next = order[(order.indexOf(this.save.timeOfDay) + 1) % order.length];
        this.save.timeOfDay = next;
        this.world.applyTimeOfDay(next);
        this.showToast(
          next === 'day' ? 'Morning Sun Rising Over Sheru Nagar' : next === 'sunset' ? 'Golden Sunset Across City Skyline' : 'Nightfall — City Lights & Reflections Active',
          'gold',
        );
      }
    }
    if (this.liquorRobCooldown > 0) this.liquorRobCooldown = Math.max(0, this.liquorRobCooldown - dt);
    if (this.dinerRobCooldown > 0) this.dinerRobCooldown = Math.max(0, this.dinerRobCooldown - dt);
    if (this.chaosCooldown > 0) this.chaosCooldown = Math.max(0, this.chaosCooldown - dt);
    if (this.payAndSprayCooldown > 0) this.payAndSprayCooldown = Math.max(0, this.payAndSprayCooldown - dt);
    if (this.bankVaultCooldown > 0) this.bankVaultCooldown = Math.max(0, this.bankVaultCooldown - dt);
    if (this.clubCutCooldown > 0) this.clubCutCooldown = Math.max(0, this.clubCutCooldown - dt);
    if (this.hotelBonusCooldown > 0) this.hotelBonusCooldown = Math.max(0, this.hotelBonusCooldown - dt);
    if (this.roarCooldown > 0) this.roarCooldown = Math.max(0, this.roarCooldown - dt);
    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.attackTimer > 0) this.attackTimer = Math.max(0, this.attackTimer - dt);
    if (this.hitMarkerTimer > 0) this.hitMarkerTimer = Math.max(0, this.hitMarkerTimer - dt);
    if (this.camShakeTimer > 0) this.camShakeTimer = Math.max(0, this.camShakeTimer - dt);
    if (this.recoilBloom > 0) this.recoilBloom = Math.max(0, this.recoilBloom - dt * 2.8);
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      if (this.muzzleFlashTimer <= 0) this.sheru.muzzleFlash.visible = false;
    }
    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) this.comboStep = 0;
    }

    if (this.health < 100 && this.started) {
      this.health = Math.min(100, this.health + dt * 2.4);
    }

    this.world.trafficLights.update(this.elapsed);

    if (this.roarAnim > 0) {
      this.roarAnim += dt * 1.9;
      if (this.roarAnim >= 1) {
        this.roarAnim = 0;
        this.roarRing.visible = false;
      } else {
        this.roarRing.scale.setScalar(1 + this.roarAnim * 15);
        (this.roarRing.material as THREE.MeshBasicMaterial).opacity = (1 - this.roarAnim) * 0.85;
      }
    }

    if (this.world.fountainGroup.visible) {
      this.world.fountainWater.scale.y = 0.88 + Math.sin(this.elapsed * 7) * 0.16;
      this.world.fountainWater.rotation.y += dt * 1.8;
    }
    if (this.world.yachtGroup.visible) {
      this.world.yachtGroup.position.y = -0.68 + Math.sin(this.elapsed * 1.6) * 0.16;
      this.world.yachtGroup.rotation.z = Math.sin(this.elapsed * 1.2) * 0.025;
    }
    this.worldMissionBeacon.rotation.y += dt * 0.9;

    this.updateAnimatedDoors(dt);
    this.world.updateViceAnimations(this.elapsed, dt);
    this.updateTraffic(dt);
    this.updateArmoredTruck(dt);
    this.updatePoliceChopper(dt);
    this.updatePedestrians(dt);
    this.updateDestructibles(dt);
    this.updateCombatEffects(dt);
    this.updateParticles(dt);
    this.updateParkedVehicles(dt);

    if (!this.started) {
      const angle = this.elapsed * 0.24;
      const radius = 24;
      this.camera.position.set(
        Math.sin(angle) * radius,
        this.playerY + 7.5 + Math.sin(this.elapsed * 0.5) * 1.2,
        this.playerZ + Math.cos(angle) * radius,
      );
      this.camera.lookAt(0, this.playerY + 2.8, this.playerZ - 6);
      this.sheru.torsoGroup.position.y = 1.0 + Math.sin(this.elapsed * 2.4) * 0.028;
      this.sheru.headGroup.rotation.y = Math.sin(this.elapsed * 1.1) * 0.22;
      this.sheru.tail.rotation.z = Math.sin(this.elapsed * 3) * 0.18;
      this.animateCollectibles(dt);
      return;
    }

    // Full-auto / continuous firing when held
    if (!this.activeVehicle && (this.mouseFireHeld || this.virtualInput.fire) && this.fireCooldown <= 0) {
      if (this.activeWeapon === 'rifle' || this.virtualInput.fire) {
        this.triggerPrimaryAction();
      }
    }

    if (this.pendingEnterVehicle && this.enterAnimTimer > 0) {
      this.enterAnimTimer -= dt;
      const target = this.pendingEnterVehicle;
      this.playerX = THREE.MathUtils.lerp(this.playerX, target.x, 12 * dt);
      this.playerZ = THREE.MathUtils.lerp(this.playerZ, target.z, 12 * dt);
      this.playerY = target.y + Math.sin((1 - this.enterAnimTimer / 0.24) * Math.PI) * 1.4;
      this.sheru.group.position.set(this.playerX, this.playerY, this.playerZ);
      if (this.enterAnimTimer <= 0) {
        this.enterVehicle(target);
      }
    }

    const keyFwd = this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.virtualInput.forward;
    const keyBack = this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.virtualInput.backward;
    const keyLeft = this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.virtualInput.left;
    const keyRight = this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.virtualInput.right;
    const jumpUp = this.keys.has('Space') || this.virtualInput.jumpUp;
    const boostDown =
      this.keys.has('ShiftLeft') ||
      this.keys.has('ShiftRight') ||
      this.keys.has('KeyC') ||
      this.virtualInput.boostDown;

    let drifting = false;
    let speedNorm = 0;

    if (this.activeVehicle) {
      if (this.activeVehicle.rig.type === 'helicopter') {
        const fwdVal = (keyFwd ? 1 : 0) - (keyBack ? 1 : 0) + this.virtualInput.stickY;
        const steerVal = (keyLeft ? 1 : 0) - (keyRight ? 1 : 0) - this.virtualInput.stickX;
        this.updateHelicopter(
          this.activeVehicle,
          dt,
          THREE.MathUtils.clamp(fwdVal, -1, 1),
          THREE.MathUtils.clamp(steerVal, -1, 1),
          jumpUp,
          boostDown,
        );
        speedNorm = Math.abs(this.activeVehicle.speed) / this.activeVehicle.maxSpeed;
        this.rpmPct = Math.round(THREE.MathUtils.clamp(45 + speedNorm * 52, 40, 100));
        this.gear = 'AIR';
      } else if (this.activeVehicle.rig.type === 'boat') {
        const throttle = THREE.MathUtils.clamp(
          (keyFwd ? 1 : 0) - (keyBack ? 1 : 0) + this.virtualInput.stickY,
          -1,
          1,
        );
        const steer = THREE.MathUtils.clamp(
          (keyLeft ? 1 : 0) - (keyRight ? 1 : 0) - this.virtualInput.stickX,
          -1,
          1,
        );
        this.updateBoat(this.activeVehicle, dt, throttle, steer, boostDown);
        speedNorm = Math.abs(this.activeVehicle.speed) / this.activeVehicle.maxSpeed;
        this.rpmPct = Math.round(THREE.MathUtils.clamp(28 + speedNorm * 70, 20, 100));
        this.gear = this.activeVehicle.speed < -0.5 ? 'R' : 'SEA';
      } else {
        const throttle = THREE.MathUtils.clamp(
          (keyFwd ? 1 : 0) - (keyBack ? 1 : 0) + this.virtualInput.stickY,
          -1,
          1,
        );
        const steer = THREE.MathUtils.clamp(
          (keyLeft ? 1 : 0) - (keyRight ? 1 : 0) - this.virtualInput.stickX,
          -1,
          1,
        );
        drifting = this.updateGroundVehicle(this.activeVehicle, dt, throttle, steer, jumpUp, boostDown);
        speedNorm = Math.abs(this.activeVehicle.speed) / this.activeVehicle.maxSpeed;
        this.updateRpmAndGear(this.activeVehicle.speed, this.activeVehicle.maxSpeed, throttle);
      }

      if (this.activeVehicle) {
        this.playerX = this.activeVehicle.x;
        this.playerY = this.activeVehicle.y;
        this.playerZ = this.activeVehicle.z;
        this.playerHeading = this.activeVehicle.heading;

        if (
          (this.wantedLevel > 0 || this.activeVehicle.hp < 95) &&
          this.payAndSprayCooldown <= 0 &&
          Math.hypot(this.playerX - PAY_AND_SPRAY_POS.x, this.playerZ - PAY_AND_SPRAY_POS.z) < 6.5
        ) {
          this.usePayAndSpray();
        }
      }
    } else if (!this.pendingEnterVehicle) {
      this.updateOnFoot(dt, keyFwd, keyBack, keyLeft, keyRight, jumpUp, boostDown);
      for (const v of this.vehicles) {
        if (v.rig.type === 'helicopter' && v.rotorSpeed > 0.05) {
          v.rotorSpeed = THREE.MathUtils.damp(v.rotorSpeed, 0, 1.5, dt);
          if (v.rig.mainRotor) v.rig.mainRotor.rotation.y += v.rotorSpeed * dt;
          if (v.rig.tailRotor) v.rig.tailRotor.rotation.x += v.rotorSpeed * 1.4 * dt;
        }
      }
    }

    const policeProximity = this.updatePolice(dt);
    this.updateRivals(dt);
    this.animateCollectibles(dt);
    this.updateActiveMission(dt);

    this.audio.updateContinuousAudio(
      this.activeVehicle ? this.activeVehicle.rig.type : 'foot',
      THREE.MathUtils.clamp(speedNorm, 0, 1),
      boostDown && this.nitro > 4,
      drifting,
      policeProximity,
      this.elapsed,
    );

    this.updateActiveInterior();
    if (this.waypoint) {
      this.waypointBeacon.rotation.y += dt * 1.8;
      const distWp = Math.hypot(this.playerX - this.waypoint.x, this.playerZ - this.waypoint.z);
      if (distWp < 13) {
        this.waypoint = null;
        this.waypointBeacon.visible = false;
        this.showToast('Arrived at GPS Waypoint!', 'green');
      }
    }
    this.updateChaseCamera(dt, boostDown);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.055) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updateRpmAndGear(speed: number, maxSpeed: number, throttle: number): void {
    if (speed < -0.8) {
      this.gear = 'R';
      this.rpmPct = Math.round(THREE.MathUtils.clamp(28 + (Math.abs(speed) / (maxSpeed * 0.4)) * 68, 22, 98));
      return;
    }
    if (Math.abs(speed) < 0.8 && Math.abs(throttle) < 0.08) {
      this.gear = 'N';
      this.rpmPct = 15;
      return;
    }
    const ratio = THREE.MathUtils.clamp(speed / (maxSpeed * 1.15), 0, 1.15);
    const gearNum = Math.min(6, Math.max(1, Math.floor(ratio * 6) + 1));
    this.gear = String(gearNum);
    const gearLocal = (ratio * 6) % 1;
    this.rpmPct = Math.round(THREE.MathUtils.clamp(28 + gearLocal * 68 + (throttle > 0.2 ? 8 : 0), 20, 100));
  }

  private updateParkedVehicles(dt: number): void {
    for (const v of this.vehicles) {
      if (v.destroyed) {
        v.respawnTimer -= dt;
        v.smokeAccum += dt;
        if (v.smokeAccum > 0.22) {
          v.smokeAccum = 0;
          this.spawnSmokePuff(v.x, v.y + 1.2, v.z, 0x1e222a, 0.9);
        }
        if (v.respawnTimer <= 0) {
          v.destroyed = false;
          v.hp = 100;
          v.x = v.homeX;
          v.z = v.homeZ;
          v.y = this.getSurfaceHeightAt(v.x, v.z);
          v.heading = v.homeHeading;
          v.rig.group.position.set(v.x, v.y, v.z);
          v.rig.group.rotation.set(0, v.heading, 0);
          const cfg = VEHICLE_CATALOG.find((c) => c.id === v.configId);
          v.rig.applyPaint(cfg?.type === 'supercar' ? this.save.vehiclePaint : cfg?.defaultColor ?? 'gold');
        }
      } else if (v.hp < 45) {
        v.smokeAccum += dt;
        if (v.smokeAccum > 0.14) {
          v.smokeAccum = 0;
          const hoodX = v.x + Math.sin(v.heading) * 1.6;
          const hoodZ = v.z + Math.cos(v.heading) * 1.6;
          this.spawnSmokePuff(hoodX, v.y + 1.1, hoodZ, v.hp < 22 ? 0x18181b : 0x64748b, 0.72);
        }
      }
    }
  }

  private updateDestructibles(dt: number): void {
    for (const prop of this.world.destructibles) {
      if (!prop.destroyed) {
        // Vehicle ramming check
        if (this.activeVehicle && this.activeVehicle.rig.type !== 'helicopter' && Math.abs(this.activeVehicle.speed) > 5) {
          const dist = Math.hypot(prop.x - this.activeVehicle.x, prop.z - this.activeVehicle.z);
          if (dist < 2.6) {
            this.destroyProp(prop, Math.sin(this.activeVehicle.heading), Math.cos(this.activeVehicle.heading));
            continue;
          }
        }
        continue;
      }

      // Active hydrant water fountain geyser!
      if (prop.kind === 'hydrant' && prop.geyserTimer > 0) {
        prop.geyserTimer -= dt;
        if (Math.random() < 0.65) {
          this.spawnWaterJet(prop.x, prop.y, prop.z);
        }
      }

      // Fallen street lamp smoothly tips to the ground
      if (prop.kind === 'lamp') {
        prop.mesh.rotation.x = THREE.MathUtils.damp(prop.mesh.rotation.x, Math.PI * 0.47, 5, dt);
      }

      prop.respawnTimer -= dt;
      if (prop.respawnTimer <= 0) {
        prop.destroyed = false;
        prop.geyserTimer = 0;
        prop.mesh.visible = true;
        prop.mesh.scale.set(1, 1, 1);
        prop.mesh.rotation.x = 0;
        prop.mesh.rotation.z = 0;
      }
    }
  }

  private updateCombatEffects(dt: number): void {
    // Bullet tracers
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const tr = this.tracers[i];
      tr.life += dt;
      if (tr.life >= tr.maxLife) {
        this.scene.remove(tr.mesh);
        (tr.mesh.material as THREE.Material).dispose();
        this.tracers.splice(i, 1);
      } else {
        (tr.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - tr.life / tr.maxLife) * 0.9;
      }
    }

    // Flying RPG rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.life += dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.z += r.vz * dt;
      r.mesh.position.set(r.x, r.y, r.z);

      r.smokeAccum += dt;
      if (r.smokeAccum > 0.025) {
        r.smokeAccum = 0;
        this.spawnSmokePuff(r.x, r.y, r.z, 0xd4d4d8, 0.42);
      }

      let impact = r.life > 2.4 || r.y <= this.getSurfaceHeightAt(r.x, r.z) + 0.35;
      if (!impact) {
        const col = this.resolveCollisions(r.x, r.z, r.y, 0.6);
        if (col.hit) impact = true;
      }
      if (!impact) {
        for (const e of this.rivals) {
          if (!e.defeated && Math.hypot(e.x - r.x, e.z - r.z) < 2.2 && Math.abs(e.y + 1.2 - r.y) < 2.2) {
            impact = true;
            break;
          }
        }
      }
      if (!impact) {
        for (const cop of this.police) {
          if (Math.hypot(cop.x - r.x, cop.z - r.z) < 2.8 && r.y < 3.0) {
            impact = true;
            break;
          }
        }
      }
      if (!impact) {
        for (const car of this.traffic) {
          if (car.destroyed) continue;
          const cx = car.axis === 'x' ? car.pos : car.laneCoord;
          const cz = car.axis === 'z' ? car.pos : car.laneCoord;
          if (Math.hypot(cx - r.x, cz - r.z) < 2.8 && r.y < 3.0) {
            impact = true;
            break;
          }
        }
      }

      if (!impact && this.armoredTruck && !this.armoredTruck.cracked) {
        if (Math.hypot(this.armoredTruck.x - r.x, this.armoredTruck.z - r.z) < 3.6 && r.y < 3.8) {
          impact = true;
        }
      }

      if (impact) {
        this.scene.remove(r.mesh);
        this.rockets.splice(i, 1);
        this.triggerExplosion(r.x, r.y, r.z, 12.5);
      }
    }

    // Expanding explosion fireballs
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const ex = this.explosions[i];
      ex.life += dt;
      if (ex.life >= ex.maxLife) {
        this.scene.remove(ex.sphere);
        this.scene.remove(ex.ring);
        (ex.sphere.material as THREE.Material).dispose();
        (ex.ring.material as THREE.Material).dispose();
        this.explosions.splice(i, 1);
        continue;
      }
      const t = ex.life / ex.maxLife;
      const eased = 1 - Math.pow(1 - t, 3);
      ex.sphere.scale.setScalar(0.8 + eased * ex.radius * 0.52);
      (ex.sphere.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.88;
      ex.ring.scale.setScalar(1 + eased * ex.radius * 0.95);
      (ex.ring.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.82;
    }
  }

  private updateOnFoot(
    dt: number,
    fwd: boolean,
    back: boolean,
    left: boolean,
    right: boolean,
    jump: boolean,
    sprint: boolean,
  ): void {
    const hasStick = Math.hypot(this.virtualInput.stickX, this.virtualInput.stickY) > 0.1;
    let moveMag = 0;
    let wantsSprint = false;

    if (hasStick) {
      const camForwardAngle = this.playerHeading + this.camYawOffset;
      const stickAngle = Math.atan2(-this.virtualInput.stickX, this.virtualInput.stickY);
      const desiredHeading = camForwardAngle + stickAngle;
      const diff = Math.atan2(Math.sin(desiredHeading - this.playerHeading), Math.cos(desiredHeading - this.playerHeading));
      this.playerHeading += diff * Math.min(1, dt * 11);
      moveMag = Math.min(1, Math.hypot(this.virtualInput.stickX, this.virtualInput.stickY));
      wantsSprint = (sprint || moveMag > 0.9) && moveMag > 0.25;
      const canSprint = wantsSprint && this.stamina > 5;
      const maxSp = canSprint ? 16.5 : 10.4;
      this.playerSpeed = THREE.MathUtils.damp(this.playerSpeed, moveMag * maxSp, 10, dt);
    } else {
      const moveZ = (fwd ? 1 : 0) - (back ? 1 : 0);
      if (moveZ !== 0 || left || right) {
        this.camYawOffset = THREE.MathUtils.damp(this.camYawOffset, 0, 1.4, dt);
      }
      if (left) this.playerHeading += 2.65 * dt;
      if (right) this.playerHeading -= 2.65 * dt;
      wantsSprint = sprint && moveZ !== 0;
      const canSprint = wantsSprint && this.stamina > 5;
      const targetSpeed = moveZ !== 0 ? (canSprint ? 16.5 : 10.2) * moveZ : 0;
      this.playerSpeed = THREE.MathUtils.damp(this.playerSpeed, targetSpeed, 10, dt);
      moveMag = Math.abs(moveZ);
    }

    const isSprinting = wantsSprint && this.stamina > 5 && Math.abs(this.playerSpeed) > 11.2;
    if (isSprinting) {
      this.stamina = Math.max(0, this.stamina - 22 * dt);
    } else {
      const regen = moveMag > 0.1 ? 12 : 22;
      this.stamina = Math.min(100, this.stamina + regen * dt);
    }

    const nextX = this.playerX + Math.sin(this.playerHeading) * this.playerSpeed * dt;
    const nextZ = this.playerZ + Math.cos(this.playerHeading) * this.playerSpeed * dt;
    const resolved = this.resolveCollisions(nextX, nextZ, this.playerY, 0.85);
    this.playerX = resolved.x;
    this.playerZ = resolved.z;

    const floorY = this.getSurfaceHeightAt(this.playerX, this.playerZ, this.playerY);
    const grounded = this.playerY <= floorY + 0.12;

    if (jump && grounded) {
      this.playerVy = 11.4;
      this.stamina = Math.max(0, this.stamina - 8);
      this.audio.playJump();
    }
    this.playerVy -= 26 * dt;
    this.playerY += this.playerVy * dt;
    if (this.playerY <= floorY) {
      this.playerY = floorY;
      this.playerVy = 0;
    }

    this.sheru.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.sheru.group.rotation.y = this.playerHeading;

    const deltaHeading = Math.atan2(
      Math.sin(this.playerHeading - this.prevPlayerHeading),
      Math.cos(this.playerHeading - this.prevPlayerHeading),
    );
    const turnVel = THREE.MathUtils.clamp(deltaHeading / Math.max(dt, 0.008), -5, 5);
    this.prevPlayerHeading = this.playerHeading;

    const speedMag = Math.abs(this.playerSpeed);
    const breathe = Math.sin(this.elapsed * 2.6) * 0.022;
    this.sheru.torsoGroup.position.y = 1.0 + breathe;
    this.sheru.torsoGroup.rotation.x = THREE.MathUtils.damp(
      this.sheru.torsoGroup.rotation.x,
      speedMag > 11.5 ? 0.16 : speedMag > 1 ? 0.06 : 0,
      10,
      dt,
    );
    // Natural body turn-banking & head look-into-turn
    const targetBank = speedMag > 0.6 ? THREE.MathUtils.clamp(-turnVel * 0.055, -0.18, 0.18) : 0;
    this.sheru.torsoGroup.rotation.z = THREE.MathUtils.damp(this.sheru.torsoGroup.rotation.z, targetBank, 9, dt);
    const targetHeadYaw =
      speedMag > 0.5
        ? THREE.MathUtils.clamp(turnVel * 0.16, -0.36, 0.36)
        : Math.sin(this.elapsed * 0.85) * 0.16;
    this.sheru.headGroup.rotation.y = THREE.MathUtils.damp(this.sheru.headGroup.rotation.y, targetHeadYaw, 7, dt);

    const holdingGun = this.activeWeapon === 'pistol' || this.activeWeapon === 'rifle' || this.activeWeapon === 'rpg';

    if (this.attackTimer > 0) {
      const p = Math.sin((this.attackTimer / (this.activeWeapon === 'bat' ? 0.42 : 0.34)) * Math.PI);
      if (this.activeWeapon === 'bat') {
        this.sheru.rightArm.rotation.x = -1.6 * p;
        this.sheru.rightArm.rotation.z = -0.9 * p;
        this.sheru.rightElbow.rotation.x = -0.35 * p;
        this.sheru.torsoGroup.rotation.y = -0.75 * p;
      } else if (this.comboStep === 0) {
        this.sheru.leftArm.rotation.x = -1.65 * p;
        this.sheru.leftElbow.rotation.x = -0.25 * p;
        this.sheru.rightArm.rotation.x = 0.3 * p;
        this.sheru.torsoGroup.rotation.y = 0.45 * p;
      } else if (this.comboStep === 1) {
        this.sheru.rightArm.rotation.x = -1.8 * p;
        this.sheru.rightElbow.rotation.x = -0.25 * p;
        this.sheru.leftArm.rotation.x = 0.35 * p;
        this.sheru.torsoGroup.rotation.y = -0.5 * p;
      } else {
        this.sheru.rightLeg.rotation.x = -1.45 * p;
        this.sheru.rightKnee.rotation.x = 0.25 * p;
        this.sheru.leftArm.rotation.x = -0.7 * p;
        this.sheru.torsoGroup.rotation.y = -0.65 * p;
      }
    } else if (!grounded) {
      this.sheru.torsoGroup.rotation.y = THREE.MathUtils.damp(this.sheru.torsoGroup.rotation.y, 0, 10, dt);
      this.sheru.leftLeg.rotation.x = -0.42;
      this.sheru.rightLeg.rotation.x = 0.34;
      this.sheru.leftKnee.rotation.x = 0.52;
      this.sheru.rightKnee.rotation.x = 0.45;
      this.sheru.leftArm.rotation.x = -0.85;
      this.sheru.rightArm.rotation.x = holdingGun ? -1.42 : -0.85;
      this.sheru.leftElbow.rotation.x = -0.55;
      this.sheru.rightElbow.rotation.x = holdingGun ? -0.15 : -0.55;
    } else if (speedMag > 0.45 || moveMag > 0.1) {
      this.walkCycle += dt * Math.max(4, speedMag) * 1.1;
      const halfStep = Math.floor(this.walkCycle / Math.PI);
      if (halfStep !== this.lastFootstepHalf) {
        this.lastFootstepHalf = halfStep;
        this.audio.playFootstep(isSprinting);
      }
      const swing = Math.sin(this.walkCycle) * (speedMag > 12 ? 0.88 : 0.64);
      const shoulderTwist = holdingGun ? 0 : Math.sin(this.walkCycle) * (isSprinting ? -0.14 : -0.075);
      this.sheru.torsoGroup.rotation.y = THREE.MathUtils.damp(this.sheru.torsoGroup.rotation.y, shoulderTwist, 12, dt);
      this.sheru.leftLeg.rotation.x = swing;
      this.sheru.rightLeg.rotation.x = -swing;
      this.sheru.leftKnee.rotation.x = Math.max(0, -swing) * (isSprinting ? 0.92 : 0.62);
      this.sheru.rightKnee.rotation.x = Math.max(0, swing) * (isSprinting ? 0.92 : 0.62);
      this.sheru.leftArm.rotation.x = holdingGun ? -0.92 : -swing * 0.82;
      this.sheru.rightArm.rotation.x = holdingGun ? -1.48 - this.recoilBloom * 0.22 : swing * 0.82;
      this.sheru.leftElbow.rotation.x = holdingGun ? -0.35 : isSprinting ? -0.75 : -0.32;
      this.sheru.rightElbow.rotation.x = holdingGun ? -0.12 : isSprinting ? -0.75 : -0.32;
      this.sheru.rightArm.rotation.z = THREE.MathUtils.damp(this.sheru.rightArm.rotation.z, 0, 10, dt);
      this.sheru.headGroup.position.y = 0.92 + Math.abs(Math.cos(this.walkCycle)) * 0.032;
    } else {
      this.sheru.torsoGroup.rotation.y = THREE.MathUtils.damp(this.sheru.torsoGroup.rotation.y, 0, 10, dt);
      this.sheru.leftLeg.rotation.x = THREE.MathUtils.damp(this.sheru.leftLeg.rotation.x, 0, 10, dt);
      this.sheru.rightLeg.rotation.x = THREE.MathUtils.damp(this.sheru.rightLeg.rotation.x, 0, 10, dt);
      this.sheru.leftKnee.rotation.x = THREE.MathUtils.damp(this.sheru.leftKnee.rotation.x, 0.04, 10, dt);
      this.sheru.rightKnee.rotation.x = THREE.MathUtils.damp(this.sheru.rightKnee.rotation.x, 0.04, 10, dt);
      this.sheru.leftArm.rotation.x = THREE.MathUtils.damp(this.sheru.leftArm.rotation.x, holdingGun ? -0.82 : 0.05, 8, dt);
      this.sheru.rightArm.rotation.x = THREE.MathUtils.damp(
        this.sheru.rightArm.rotation.x,
        holdingGun ? -1.48 - this.recoilBloom * 0.25 : -0.05,
        10,
        dt,
      );
      this.sheru.leftElbow.rotation.x = THREE.MathUtils.damp(this.sheru.leftElbow.rotation.x, holdingGun ? -0.35 : -0.14, 10, dt);
      this.sheru.rightElbow.rotation.x = THREE.MathUtils.damp(this.sheru.rightElbow.rotation.x, holdingGun ? -0.12 : -0.14, 10, dt);
      this.sheru.rightArm.rotation.z = THREE.MathUtils.damp(this.sheru.rightArm.rotation.z, 0, 10, dt);
      this.sheru.headGroup.position.y = THREE.MathUtils.damp(this.sheru.headGroup.position.y, 0.92, 10, dt);
    }

    if (this.customGltfActor) {
      const locoState: GltfLocomotionState = !grounded
        ? 'jump'
        : isSprinting
          ? 'sprint'
          : speedMag > 7.5
            ? 'run'
            : speedMag > 0.45
              ? 'walk'
              : 'idle';
      this.customGltfActor.update(dt, locoState);
    }

    this.sheru.tail.rotation.z = Math.sin(this.elapsed * 3.5) * 0.2;
    this.sheru.shadowPlane.position.y = Math.max(0.03, floorY - this.playerY + 0.03);
  }

  private updateGroundVehicle(
    v: WorldVehicle,
    dt: number,
    throttle: number,
    steerInput: number,
    handbrake: boolean,
    boost: boolean,
  ): boolean {
    v.prevSpeed = v.speed;
    const speedMult = 1 + (this.save.speedUpgradeLevel - 1) * 0.12;
    const handlingMult = 1 + (this.save.handlingUpgradeLevel - 1) * 0.14;

    const boosting = boost && throttle > 0.1 && this.nitro > 4;
    if (boosting) this.nitro = Math.max(0, this.nitro - dt * 26);
    else this.nitro = Math.min(100, this.nitro + dt * 11);

    const topSpeed = (boosting ? v.maxSpeed * 1.32 : v.maxSpeed) * speedMult;
    const accel = (boosting ? v.accel * 1.65 : v.accel) * speedMult;

    const braking = (throttle < -0.05 && v.speed > 1.5) || (handbrake && Math.abs(v.speed) > 2);
    v.rig.setBraking(braking || throttle < -0.1);

    if (throttle > 0.05) {
      v.speed = Math.min(topSpeed, v.speed + accel * throttle * dt);
    } else if (throttle < -0.05) {
      v.speed = Math.max(-v.maxSpeed * 0.42, v.speed + accel * 1.25 * throttle * dt);
    } else {
      v.speed = THREE.MathUtils.damp(v.speed, 0, handbrake ? 6.5 : 2.1, dt);
    }

    if (handbrake && Math.abs(v.speed) > 8) {
      v.speed = THREE.MathUtils.damp(v.speed, 0, 2.2, dt);
    }

    const speedFactor = THREE.MathUtils.clamp(Math.abs(v.speed) / 14, 0, 1);
    const dirSign = v.speed >= -0.1 ? 1 : -1;
    const driftBonus = handbrake ? 1.4 : 1.0;
    v.heading += steerInput * v.turnSpeed * handlingMult * speedFactor * driftBonus * dirSign * dt;
    v.steerAngle = THREE.MathUtils.damp(v.steerAngle, steerInput * 0.44, 12, dt);

    const nextX = v.x + Math.sin(v.heading) * v.speed * dt;
    const nextZ = v.z + Math.cos(v.heading) * v.speed * dt;
    const resolved = this.resolveCollisions(nextX, nextZ, v.y, v.rig.type === 'bike' ? 1.2 : 2.2);
    if (resolved.hit) {
      const impact = Math.abs(v.speed);
      if (impact > 16) {
        this.audio.playCrash();
        this.damageWorldVehicle(v, impact * 0.42);
      }
      v.speed *= -0.28;
    }
    v.x = resolved.x;
    v.z = resolved.z;

    // Ground & Stunt Ramp jump physics
    const prevFloorY = this.getSurfaceHeightAt(v.x - Math.sin(v.heading) * 1.2, v.z - Math.cos(v.heading) * 1.2, v.y);
    const floorY = this.getSurfaceHeightAt(v.x, v.z, v.y);
    const slope = floorY - prevFloorY;

    const wasGrounded = v.y <= floorY + 0.25;
    if (wasGrounded) {
      if (slope > 0.25 && v.speed > 20) {
        v.vy = Math.min(18.5, v.speed * 0.36);
      } else if (v.vy <= 0) {
        v.y = floorY;
        v.vy = 0;
        if (v.airTime > 0.72) {
          const bonus = Math.round(v.airTime * 4800);
          this.save.cash += bonus;
          this.save.respect += 45;
          if (v.airTime > this.save.bestStuntAir) this.save.bestStuntAir = v.airTime;
          persistSaveData(this.save);
          this.audio.playCashPickup();
          this.spawnBurst(v.x, v.y + 0.8, v.z, 0xf59e0b, 12);
          this.stuntBanner = `MEGA AIR STUNT · ${v.airTime.toFixed(1)}s · +${formatRupees(bonus)}`;
          this.stuntBannerTimer = 3.2;
          this.showToast(`ROYAL STUNT! ${v.airTime.toFixed(1)}s Air · +${formatRupees(bonus)}`, 'green');
        }
        v.airTime = 0;
      }
    }

    if (v.y > floorY + 0.08 || v.vy > 0) {
      v.vy -= 22 * dt;
      v.y += v.vy * dt;
      v.airTime += dt;
      if (v.y <= floorY) {
        v.y = floorY;
        v.vy = 0;
      }
    }

    v.rig.group.position.set(v.x, v.y, v.z);
    v.rig.group.rotation.y = v.heading;
    const targetPitch = v.y > floorY + 0.3 ? THREE.MathUtils.clamp(-v.vy * 0.028, -0.35, 0.35) : -slope * 0.26;
    v.rig.group.rotation.x = THREE.MathUtils.damp(v.rig.group.rotation.x, targetPitch, 8, dt);

    // Realistic suspension pitch (nose dive on brake, rear squat on acceleration) + cornering body roll!
    const longAccel = (v.speed - v.prevSpeed) / Math.max(dt, 0.008);
    const suspensionPitch = THREE.MathUtils.clamp(-longAccel * 0.0018, -0.075, 0.085);
    v.rig.leanGroup.rotation.x = THREE.MathUtils.damp(v.rig.leanGroup.rotation.x, suspensionPitch, 10, dt);

    const targetLean =
      v.rig.type === 'bike'
        ? steerInput * speedFactor * 0.44
        : -steerInput * speedFactor * 0.085;
    v.rig.leanGroup.rotation.z = THREE.MathUtils.damp(v.rig.leanGroup.rotation.z, targetLean, 9, dt);

    const wheelSpin = (v.speed / 0.44) * dt;
    for (const w of v.rig.wheels) w.rotation.x += wheelSpin;
    for (const p of v.rig.frontWheelPivots) p.rotation.y = v.steerAngle;

    for (const f of v.rig.nitroFlames) {
      f.visible = boosting;
      if (boosting) f.scale.set(1, 0.8 + Math.random() * 0.6, 1);
    }

    // Exhaust smoke particles when accelerating or drifting!
    v.exhaustAccum += dt;
    const drifting = wasGrounded && Math.abs(v.speed) > 18 && (handbrake || Math.abs(steerInput) > 0.72);
    if (this.driftCooldown > 0) this.driftCooldown = Math.max(0, this.driftCooldown - dt);
    if (drifting && Math.abs(steerInput) > 0.32 && v.rig.type !== 'bike') {
      this.driftTimer += dt;
      if (this.driftTimer >= 2.2 && this.driftCooldown <= 0) {
        const driftCash = Math.round(this.driftTimer * 2800);
        this.save.cash += driftCash;
        this.save.respect += 25;
        persistSaveData(this.save);
        this.audio.playCashPickup();
        this.stuntBanner = `VICE DRIFT COMBO · +${formatRupees(driftCash)}`;
        this.stuntBannerTimer = 2.6;
        this.driftTimer = 0;
        this.driftCooldown = 1.6;
      }
    } else if (this.driftTimer >= 0.9 && this.driftCooldown <= 0) {
      const driftCash = Math.round(this.driftTimer * 2400);
      this.save.cash += driftCash;
      this.save.respect += 18;
      persistSaveData(this.save);
      this.audio.playCashPickup();
      this.stuntBanner = `STREET DRIFT · +${formatRupees(driftCash)}`;
      this.stuntBannerTimer = 2.4;
      this.driftTimer = 0;
      this.driftCooldown = 1.4;
    } else if (!drifting) {
      this.driftTimer = Math.max(0, this.driftTimer - dt * 1.8);
    }
    if ((throttle > 0.25 || drifting) && v.exhaustAccum > (drifting ? 0.07 : 0.16) && v.rig.exhaustOffsets.length > 0) {
      v.exhaustAccum = 0;
      const off = v.rig.exhaustOffsets[Math.floor(Math.random() * v.rig.exhaustOffsets.length)];
      const cosH = Math.cos(v.heading);
      const sinH = Math.sin(v.heading);
      const wx = v.x + off.x * cosH + off.z * sinH;
      const wz = v.z - off.x * sinH + off.z * cosH;
      this.spawnSmokePuff(wx, v.y + off.y, wz, drifting ? 0xe2e8f0 : 0x94a3b8, drifting ? 0.6 : 0.36);
    }

    // Drive-through Sheru Petroleum pit-stop refuel & repair under the canopy!
    if (
      this.petrolCooldown <= 0 &&
      Math.hypot(v.x - PETROL_PUMP_POS.x, v.z - (PETROL_PUMP_POS.z + 1.4)) < 7.8 &&
      Math.abs(v.speed) < 14
    ) {
      this.petrolCooldown = 14;
      v.hp = 100;
      this.nitro = 100;
      this.health = 100;
      this.audio.playCashPickup();
      this.spawnBurst(v.x, v.y + 1.2, v.z, 0xf97316, 16);
      this.showToast('Sheru Petroleum Pit Stop: Tank Full, 100% Nitro & Full Repair!', 'green');
    }

    v.rig.shadowPlane.position.y = Math.max(0.03, floorY - v.y + 0.03);
    return drifting;
  }

  private updateHelicopter(
    v: WorldVehicle,
    dt: number,
    thrustInput: number,
    yawInput: number,
    ascend: boolean,
    descend: boolean,
  ): void {
    v.rotorSpeed = THREE.MathUtils.damp(v.rotorSpeed, 26, 2.4, dt);
    if (v.rig.mainRotor) v.rig.mainRotor.rotation.y += v.rotorSpeed * dt;
    if (v.rig.tailRotor) v.rig.tailRotor.rotation.x += v.rotorSpeed * 1.5 * dt;

    const floorY = this.getSurfaceHeightAt(v.x, v.z);
    const altitude = v.y - floorY;

    let targetVy = 0;
    if (ascend) targetVy = 19;
    else if (descend) targetVy = -16;
    v.vy = THREE.MathUtils.damp(v.vy, targetVy, 5, dt);
    v.y = THREE.MathUtils.clamp(v.y + v.vy * dt, floorY, 88);

    const canMove = altitude > 0.6 || ascend;
    if (canMove) {
      v.heading += yawInput * v.turnSpeed * dt;
    }

    const speedMult = 1 + (this.save.speedUpgradeLevel - 1) * 0.1;
    const targetSpeed = canMove ? thrustInput * v.maxSpeed * speedMult : 0;
    v.speed = THREE.MathUtils.damp(v.speed, targetSpeed, 2.6, dt);

    const nextX = v.x + Math.sin(v.heading) * v.speed * dt;
    const nextZ = v.z + Math.cos(v.heading) * v.speed * dt;
    const resolved = this.resolveCollisions(nextX, nextZ, v.y, 4.2);
    v.x = resolved.x;
    v.z = resolved.z;

    v.rig.group.position.set(v.x, v.y, v.z);
    v.rig.group.rotation.y = v.heading;
    v.rig.group.rotation.x = THREE.MathUtils.damp(v.rig.group.rotation.x, canMove ? thrustInput * 0.22 : 0, 5, dt);
    v.rig.group.rotation.z = THREE.MathUtils.damp(v.rig.group.rotation.z, canMove ? yawInput * 0.26 : 0, 5, dt);

    v.rig.shadowPlane.position.y = Math.max(0.03, floorY - v.y + 0.03);
    v.rig.shadowPlane.scale.setScalar(THREE.MathUtils.clamp(1 - altitude / 90, 0.35, 1));
  }

  private updateBoat(
    v: WorldVehicle,
    dt: number,
    throttle: number,
    steerInput: number,
    boost: boolean,
  ): void {
    const isAirboat = v.configId === 'leonida_airboat';
    const boosting = boost && this.nitro > 4 && throttle > 0.1;
    if (boosting) this.nitro = Math.max(0, this.nitro - dt * 28);
    else this.nitro = Math.min(100, this.nitro + dt * 14);

    const speedMult = (1 + (this.save.speedUpgradeLevel - 1) * 0.1) * (boosting ? 1.38 : 1.0);
    const targetSpeed = throttle * v.maxSpeed * speedMult;
    v.speed = THREE.MathUtils.damp(v.speed, targetSpeed, throttle !== 0 ? 2.6 : 1.4, dt);

    const turnScale = Math.min(1, Math.abs(v.speed) / 8 + 0.35);
    v.heading += steerInput * v.turnSpeed * turnScale * dt * (v.speed < -0.5 ? -1 : 1);

    const nextX = THREE.MathUtils.clamp(v.x + Math.sin(v.heading) * v.speed * dt, -265, 265);
    const nextZ = THREE.MathUtils.clamp(v.z + Math.cos(v.heading) * v.speed * dt, -140, 290);
    const terrainY = groundHeightAt(nextX, nextZ);

    // Boats cruise freely in ocean/bay water; Grassrivers Airboat can also skim sandy beaches!
    const maxAllowedGround = isAirboat ? 0.35 : -0.25;
    if (terrainY <= maxAllowedGround) {
      v.x = nextX;
      v.z = nextZ;
    } else {
      v.speed *= -0.25;
    }

    const waveBob = Math.sin(this.elapsed * 2.4 + v.x * 0.08) * 0.18 + Math.cos(this.elapsed * 1.9 + v.z * 0.09) * 0.12;
    const waterY = Math.max(-0.84 + waveBob, terrainY + 0.08);
    v.y = THREE.MathUtils.damp(v.y, waterY, 9, dt);

    v.rig.group.position.set(v.x, v.y, v.z);
    v.rig.group.rotation.y = v.heading;
    const bowLift = THREE.MathUtils.clamp(-v.speed * 0.0042, -0.18, 0.08);
    v.rig.leanGroup.rotation.x = THREE.MathUtils.damp(v.rig.leanGroup.rotation.x, bowLift, 7, dt);
    v.rig.leanGroup.rotation.z = THREE.MathUtils.damp(v.rig.leanGroup.rotation.z, -steerInput * 0.22 * turnScale, 7, dt);

    // Spin Grassrivers Airboat rear caged fan propeller!
    if (v.rig.mainRotor) {
      v.rig.mainRotor.rotation.z += (12 + Math.abs(v.speed) * 0.65) * dt;
    }

    for (const f of v.rig.nitroFlames) {
      f.visible = boosting;
      if (boosting) f.scale.set(1, 0.8 + Math.random() * 0.6, 1);
    }

    // White Caribbean ocean wake spray particles
    v.exhaustAccum += dt;
    if (Math.abs(v.speed) > 6 && v.exhaustAccum > 0.08) {
      v.exhaustAccum = 0;
      const cosH = Math.cos(v.heading);
      const sinH = Math.sin(v.heading);
      const wx = v.x - sinH * 3.4 + (Math.random() - 0.5) * 1.1;
      const wz = v.z - cosH * 3.4 + (Math.random() - 0.5) * 1.1;
      this.spawnSmokePuff(wx, v.y + 0.25, wz, 0xe0f2fe, 0.72);
    }
    v.rig.shadowPlane.visible = false;
  }

  private updateTraffic(dt: number): void {
    const intersectionCoords = [-64, 0, 64, 128];

    for (const car of this.traffic) {
      if (car.hitCooldown > 0) car.hitCooldown -= dt;

      const cx = car.axis === 'x' ? car.pos : car.laneCoord;
      const cz = car.axis === 'z' ? car.pos : car.laneCoord;

      if (car.destroyed) {
        car.respawnTimer -= dt;
        car.smokeAccum += dt;
        if (car.smokeAccum > 0.25) {
          car.smokeAccum = 0;
          this.spawnSmokePuff(cx, 1.1, cz, 0x1e222a, 0.85);
        }
        if (car.respawnTimer <= 0) {
          car.destroyed = false;
          car.hp = 80;
          car.rig.applyPaint('cobalt');
        }
        continue;
      }

      if (car.hp < 40) {
        car.smokeAccum += dt;
        if (car.smokeAccum > 0.18) {
          car.smokeAccum = 0;
          this.spawnSmokePuff(cx, 1.0, cz, 0x64748b, 0.6);
        }
      }

      let shouldStop = false;
      const green = this.world.trafficLights.isGreenForAxis(car.axis);
      if (!green) {
        for (const ic of intersectionCoords) {
          const distAhead = (ic - car.pos) * car.dir;
          if (distAhead > 6 && distAhead < 14) {
            shouldStop = true;
            break;
          }
        }
      }

      if (this.started && this.activeVehicle && this.activeVehicle.rig.type !== 'helicopter') {
        const dist = Math.hypot(cx - this.activeVehicle.x, cz - this.activeVehicle.z);
        if (dist < 4.0 && car.hitCooldown <= 0) {
          car.hitCooldown = 2.0;
          const impactSp = Math.abs(this.activeVehicle.speed);
          this.activeVehicle.speed *= -0.35;
          car.curSpeed = 0;
          this.audio.playCrash();
          this.spawnBurst(cx, 1.2, cz, 0xf97316, 12);
          if (impactSp > 12) {
            this.damageWorldVehicle(this.activeVehicle, impactSp * 0.35);
            this.damageTrafficCar(car, impactSp * 0.9);
          } else {
            this.addWantedStar(1, 'Traffic Collision');
          }
        } else if (dist < 10) {
          shouldStop = true;
        }
      }

      car.rig.setBraking(shouldStop);
      car.curSpeed = THREE.MathUtils.damp(car.curSpeed, shouldStop ? 0 : car.baseSpeed, 6, dt);
      car.pos += car.dir * car.curSpeed * dt;
      if (car.pos > car.maxLimit) car.pos = car.minLimit;
      if (car.pos < car.minLimit) car.pos = car.maxLimit;

      const x = car.axis === 'x' ? car.pos : car.laneCoord;
      const z = car.axis === 'z' ? car.pos : car.laneCoord;
      car.rig.group.position.set(x, 0.06, z);
      car.rig.group.rotation.y =
        car.axis === 'x' ? (car.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : car.dir > 0 ? 0 : Math.PI;
      for (const w of car.rig.wheels) w.rotation.x += (car.curSpeed / 0.44) * dt;
    }
  }

  private updatePedestrians(dt: number): void {
    const playerFast = this.activeVehicle ? Math.abs(this.activeVehicle.speed) > 15 : false;

    for (const ped of this.pedestrians) {
      const distPlayer = Math.hypot(ped.x - this.playerX, ped.z - this.playerZ);

      if (this.started && playerFast && distPlayer < 12) {
        ped.panicTimer = 5.5;
        if (distPlayer < 3.0) {
          this.addWantedStar(1, 'Reckless Driving');
        }
      }

      let speed = 2.6;
      if (ped.panicTimer > 0) {
        ped.panicTimer -= dt;
        speed = 8.4;
        const fleeAngle = Math.atan2(ped.x - this.playerX, ped.z - this.playerZ);
        ped.heading = fleeAngle;
        ped.x += Math.sin(ped.heading) * speed * dt;
        ped.z += Math.cos(ped.heading) * speed * dt;
      } else {
        if (ped.axis === 'x') {
          ped.x += ped.dir * speed * dt;
          if (ped.x > 78 || ped.x < -78) ped.dir = (ped.dir * -1) as 1 | -1;
          ped.heading = ped.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        } else {
          ped.z += ped.dir * speed * dt;
          if (ped.z > 136 || ped.z < -8) ped.dir = (ped.dir * -1) as 1 | -1;
          ped.heading = ped.dir > 0 ? 0 : Math.PI;
        }
      }

      const resolved = this.resolveCollisions(ped.x, ped.z, 0, 0.7);
      ped.x = resolved.x;
      ped.z = resolved.z;

      const py = this.getSurfaceHeightAt(ped.x, ped.z);
      ped.rig.group.position.set(ped.x, py, ped.z);
      ped.rig.group.rotation.y = ped.heading;

      ped.walkPhase += dt * speed * 1.8;
      const swing = Math.sin(ped.walkPhase) * (ped.panicTimer > 0 ? 0.9 : 0.45);
      ped.rig.leftLeg.rotation.x = swing;
      ped.rig.rightLeg.rotation.x = -swing;
      ped.rig.leftArm.rotation.x = ped.panicTimer > 0 ? -2.4 + swing * 0.4 : -swing * 0.7;
      ped.rig.rightArm.rotation.x = ped.panicTimer > 0 ? -2.4 - swing * 0.4 : swing * 0.7;
    }
  }

  private updatePolice(dt: number): number {
    if (this.wantedLevel <= 0 || this.police.length === 0) return 0;

    let closestDist = 999;
    const flash = Math.floor(this.elapsed * 8) % 2 === 0;
    const chaseSpeed = 24 + this.wantedLevel * 4.5;

    for (let i = 0; i < this.police.length; i++) {
      const cop = this.police[i];
      if (cop.ramCooldown > 0) cop.ramCooldown -= dt;

      cop.rig.redBeaconMat.emissiveIntensity = flash ? 4.2 : 0.2;
      cop.rig.blueBeaconMat.emissiveIntensity = flash ? 0.2 : 4.2;

      if (cop.hp < 45) {
        cop.smokeAccum += dt;
        if (cop.smokeAccum > 0.16) {
          cop.smokeAccum = 0;
          this.spawnSmokePuff(cop.x, this.getSurfaceHeightAt(cop.x, cop.z) + 1.1, cop.z, 0x334155, 0.65);
        }
      }

      const lead = i % 2 === 0 ? 6 : -3;
      const tx = this.playerX + Math.sin(this.playerHeading) * lead;
      const tz = this.playerZ + Math.cos(this.playerHeading) * lead;

      const desiredAngle = Math.atan2(tx - cop.x, tz - cop.z);
      const diff = Math.atan2(Math.sin(desiredAngle - cop.heading), Math.cos(desiredAngle - cop.heading));
      cop.heading += THREE.MathUtils.clamp(diff, -2.5 * dt, 2.5 * dt);

      const dist = Math.hypot(this.playerX - cop.x, this.playerZ - cop.z);
      closestDist = Math.min(closestDist, dist);

      const targetSp = dist > 9 ? chaseSpeed : chaseSpeed * 0.72;
      cop.speed = THREE.MathUtils.damp(cop.speed, targetSp, 4, dt);

      const nx = cop.x + Math.sin(cop.heading) * cop.speed * dt;
      const nz = cop.z + Math.cos(cop.heading) * cop.speed * dt;
      const resolved = this.resolveCollisions(nx, nz, 0, 2.2);
      if (resolved.hit) {
        cop.heading += 0.9;
      }
      cop.x = resolved.x;
      cop.z = resolved.z;

      const cy = this.getSurfaceHeightAt(cop.x, cop.z);
      cop.rig.group.position.set(cop.x, cy, cop.z);
      cop.rig.group.rotation.y = cop.heading;
      for (const w of cop.rig.wheels) w.rotation.x += (cop.speed / 0.42) * dt;

      if (dist < 4.1 && Math.abs(this.playerY - cy) < 3.5 && cop.ramCooldown <= 0) {
        cop.ramCooldown = 1.8;
        this.audio.playCrash();
        this.spawnBurst(cop.x, cy + 1.2, cop.z, 0x3b82f6, 10);
        if (this.activeVehicle) {
          this.activeVehicle.speed *= 0.45;
          this.damageWorldVehicle(this.activeVehicle, 12);
        } else {
          this.applyPlayerDamage(12);
        }
      }
    }

    const outOfSight = closestDist > 56 || (this.activeVehicle?.rig.type === 'helicopter' && this.playerY > 28);
    if (outOfSight) {
      this.wantedEvadeTimer += dt;
      if (this.wantedEvadeTimer >= 11.5) {
        this.save.respect += this.wantedLevel * 60;
        persistSaveData(this.save);
        this.clearWantedLevel('Wanted Level Evaded! Respect increased!');
        return 0;
      }
    } else {
      this.wantedEvadeTimer = Math.max(0, this.wantedEvadeTimer - dt * 1.5);
    }

    return THREE.MathUtils.clamp(1 - closestDist / 68, 0, 1);
  }

  private updateArmoredTruck(dt: number): void {
    const truck = this.armoredTruck;
    if (!truck) return;
    if (truck.ramCooldown > 0) truck.ramCooldown -= dt;

    if (truck.cracked) {
      truck.respawnTimer -= dt;
      if (truck.respawnTimer <= 0) {
        truck.cracked = false;
        truck.hp = 150;
        truck.x = 64;
        truck.z = 8;
        truck.wpIdx = 1;
        truck.heading = 0;
        truck.rig.setDoorsOpen(false);
        this.showToast('New Securicor Armored Cash Truck spotted in Downtown Vice City!', 'gold');
      }
      return;
    }

    const target = this.armoredRoute[truck.wpIdx];
    const dx = target.x - truck.x;
    const dz = target.z - truck.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 4.5) {
      truck.wpIdx = (truck.wpIdx + 1) % this.armoredRoute.length;
    } else {
      const desired = Math.atan2(dx, dz);
      const diff = Math.atan2(Math.sin(desired - truck.heading), Math.cos(desired - truck.heading));
      truck.heading += THREE.MathUtils.clamp(diff, -2.4 * dt, 2.4 * dt);
      const spd = 13.5;
      truck.x += Math.sin(truck.heading) * spd * dt;
      truck.z += Math.cos(truck.heading) * spd * dt;
      for (const w of truck.rig.wheels) w.rotation.x += (spd / 0.56) * dt;
    }

    const ty = this.getSurfaceHeightAt(truck.x, truck.z);
    truck.rig.group.position.set(truck.x, ty, truck.z);
    truck.rig.group.rotation.y = truck.heading;
    truck.rig.beaconMat.emissiveIntensity = Math.floor(this.elapsed * 5) % 2 === 0 ? 1.8 : 0.25;

    // Ramming the Armored Cash Truck with a high-speed vehicle deals heist damage!
    if (this.activeVehicle && this.activeVehicle.rig.type !== 'helicopter' && truck.ramCooldown <= 0) {
      const vDist = Math.hypot(this.activeVehicle.x - truck.x, this.activeVehicle.z - truck.z);
      if (vDist < 4.8 && Math.abs(this.activeVehicle.speed) > 12) {
        truck.ramCooldown = 0.75;
        const impactDmg = Math.min(75, Math.abs(this.activeVehicle.speed) * 2.1);
        this.audio.playCrash();
        this.activeVehicle.speed *= -0.35;
        this.damageArmoredTruck(impactDmg);
      }
    }
  }

  private updatePoliceChopper(dt: number): void {
    const active = this.started && this.wantedLevel >= 3;
    this.policeChopper.group.visible = active;
    if (!active) return;

    this.chopperAngle += dt * 0.52;
    const orbitR = 28;
    const cx = this.playerX + Math.cos(this.chopperAngle) * orbitR;
    const cz = this.playerZ + Math.sin(this.chopperAngle) * orbitR;
    const cy = Math.max(this.playerY + 28, 32) + Math.sin(this.elapsed * 1.4) * 1.4;
    this.policeChopper.group.position.set(cx, cy, cz);

    // Face forward along circular flight tangent
    const tangentYaw = Math.atan2(-Math.sin(this.chopperAngle), Math.cos(this.chopperAngle));
    this.policeChopper.group.rotation.y = tangentYaw;
    this.policeChopper.group.rotation.x = 0.12;
    this.policeChopper.group.rotation.z = -0.18;

    this.policeChopper.mainRotor.rotation.y += dt * 26;
    this.policeChopper.tailRotor.rotation.x += dt * 36;

    const flash = Math.floor(this.elapsed * 9) % 2 === 0;
    this.policeChopper.redMat.emissiveIntensity = flash ? 2.4 : 0.15;
    this.policeChopper.blueMat.emissiveIntensity = flash ? 0.15 : 2.4;

    // Aim live volumetric spotlight cone right onto Sheru Bhai!
    this.policeChopper.spotlightPivot.lookAt(this.playerX, this.playerY + 1.0, this.playerZ);
  }

  private updateRivals(dt: number): void {
    for (const enemy of this.rivals) {
      // Ragdoll physics for knocked-out rivals!
      if (enemy.defeated) {
        if (enemy.ragdollTimer > 0) {
          enemy.ragdollTimer -= dt;
          enemy.vy -= 24 * dt;
          enemy.x += enemy.vx * dt;
          enemy.y += enemy.vy * dt;
          enemy.z += enemy.vz * dt;
          enemy.vx *= Math.max(0, 1 - dt * 2.2);
          enemy.vz *= Math.max(0, 1 - dt * 2.2);

          const floorY = this.getSurfaceHeightAt(enemy.x, enemy.z);
          if (enemy.y <= floorY + 0.25) {
            enemy.y = floorY + 0.25;
            enemy.vy = Math.abs(enemy.vy) > 3 ? -enemy.vy * 0.32 : 0;
            enemy.rotVelX *= 0.65;
            enemy.rotVelZ *= 0.65;
          }

          enemy.rig.group.position.set(enemy.x, enemy.y, enemy.z);
          enemy.rig.group.rotation.x += enemy.rotVelX * dt;
          enemy.rig.group.rotation.z += enemy.rotVelZ * dt;
          if (enemy.ragdollTimer <= 0) {
            enemy.rig.group.visible = false;
          }
        }
        continue;
      }

      if (enemy.hurtTimer > 0) {
        enemy.hurtTimer -= dt;
        enemy.x += enemy.vx * dt;
        enemy.z += enemy.vz * dt;
        enemy.vx *= Math.max(0, 1 - dt * 6);
        enemy.vz *= Math.max(0, 1 - dt * 6);
      }
      if (enemy.attackCooldown > 0) enemy.attackCooldown -= dt;

      const dist = Math.hypot(this.playerX - enemy.x, this.playerZ - enemy.z);
      const ang = Math.atan2(this.playerX - enemy.x, this.playerZ - enemy.z);
      enemy.heading = ang;

      if (dist < 36 && dist > 2.4 && enemy.hurtTimer <= 0) {
        const sp = 5.4;
        enemy.x += Math.sin(ang) * sp * dt;
        enemy.z += Math.cos(ang) * sp * dt;
        const res = this.resolveCollisions(enemy.x, enemy.z, 0, 0.8);
        enemy.x = res.x;
        enemy.z = res.z;
        enemy.walkPhase += dt * 9;
      }

      if (dist < 2.6 && !this.activeVehicle && enemy.attackCooldown <= 0 && enemy.hurtTimer <= 0) {
        enemy.attackCooldown = 1.6;
        this.applyPlayerDamage(8);
        this.audio.playWeaponFire('fists', true);
      }

      if (this.activeVehicle && Math.abs(this.activeVehicle.speed) > 12 && dist < 3.4) {
        const vAng = this.activeVehicle.heading;
        this.defeatRival(enemy, Math.sin(vAng) * 18, 9.5, Math.cos(vAng) * 18);
        this.addWantedStar(1, 'Gang Takedown');
        continue;
      }

      enemy.y = this.getSurfaceHeightAt(enemy.x, enemy.z);
      enemy.rig.group.position.set(enemy.x, enemy.y, enemy.z);
      enemy.rig.group.rotation.y = enemy.heading;
      const swing = Math.sin(enemy.walkPhase) * 0.55;
      enemy.rig.leftLeg.rotation.x = swing;
      enemy.rig.rightLeg.rotation.x = -swing;
      enemy.rig.leftArm.rotation.x = -swing;
      enemy.rig.rightArm.rotation.x = swing;

      if (enemy.rig.hpBar) {
        enemy.rig.hpBar.scale.x = Math.max(0.05, enemy.hp / enemy.maxHp);
      }
    }
  }

  private animateCollectibles(dt: number): void {
    for (const item of this.freeCash) {
      if (item.collected) {
        item.respawnTimer -= dt;
        if (item.respawnTimer <= 0) {
          item.collected = false;
          item.mesh.visible = true;
        }
        continue;
      }
      item.mesh.rotation.y += dt * 1.9;
      item.mesh.position.y = item.y + Math.sin(this.elapsed * 3.2 + item.x) * 0.28;

      if (this.started) {
        const dist = Math.hypot(item.x - this.playerX, item.z - this.playerZ);
        if (dist < (this.activeVehicle ? 4.4 : 2.4) && Math.abs(item.y - this.playerY) < 4.5) {
          this.collectFreeCash(item);
        }
      }
    }
  }

  private updateActiveMission(dt: number): void {
    if (!this.activeMissionDef) return;
    this.missionTimeLeft -= dt;
    if (this.missionTimeLeft <= 0) {
      this.cancelMission(true);
      this.showToast('Time up! Retry anytime from the Missions menu.', 'red');
      this.emitHud();
      return;
    }

    if (this.activeMissionDef.kind === 'gang_fight') {
      this.updateMissionBeacon();
      return;
    }

    const sequential = this.isSequentialMission(this.activeMissionDef.kind);
    const nextIdx = this.missionTargets.findIndex((t) => !t.collected);

    this.missionTargets.forEach((t, idx) => {
      if (t.collected) return;
      t.mesh.rotation.y += dt * 1.8;
      if (sequential && idx !== nextIdx) return;

      const hitRadius =
        this.activeMissionDef!.kind === 'cargo_drop'
          ? 8.0
          : this.activeMissionDef!.kind === 'street_race' || this.activeMissionDef!.kind === 'time_trial'
            ? 6.6
            : 5.5;
      const distHoriz = Math.hypot(t.x - this.playerX, t.z - this.playerZ);
      const distVert = Math.abs(t.y - this.playerY);
      if (distHoriz < hitRadius && distVert < (this.activeMissionDef!.kind === 'cargo_drop' ? 8.5 : 5.5)) {
        if (this.activeMissionDef!.kind === 'police_escape') {
          this.usePayAndSpray();
        } else {
          this.collectMissionTarget(t);
        }
      }
    });
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 4;
      p.mesh.rotation.y += dt * 3;
      const t = p.life / p.maxLife;
      if (p.grow > 0) {
        p.mesh.scale.multiplyScalar(1 + p.grow * dt);
        const mat = p.mesh.material as THREE.MeshBasicMaterial;
        if (mat.transparent) mat.opacity = Math.max(0, (1 - t) * 0.55);
      } else {
        p.mesh.scale.setScalar(Math.max(0.05, 1 - t));
      }
    }
  }

  private updateAnimatedDoors(dt: number): void {
    const px = this.activeVehicle ? this.activeVehicle.x : this.playerX;
    const py = this.activeVehicle ? this.activeVehicle.y : this.playerY;
    const pz = this.activeVehicle ? this.activeVehicle.z : this.playerZ;

    for (const door of this.world.doors) {
      const dist = Math.hypot(px - door.triggerX, pz - door.triggerZ);
      const nearY = Math.abs(py - door.triggerY) < 4.0;
      const shouldOpen = dist <= door.triggerRadius && nearY;
      door.openAmount = THREE.MathUtils.damp(door.openAmount, shouldOpen ? 1 : 0, 6.5, dt);

      if (door.kind === 'slide_x') {
        door.leftLeaf.position.x = door.closedLeftPos - door.openAmount * door.openDist;
        if (door.rightLeaf && door.closedRightPos !== undefined) {
          door.rightLeaf.position.x = door.closedRightPos + door.openAmount * door.openDist;
        }
      } else {
        door.leftLeaf.position.y = door.closedLeftPos + door.openAmount * door.openDist;
      }
    }
  }

  private updateActiveInterior(): void {
    const px = this.playerX;
    const py = this.playerY + 1.0;
    const pz = this.playerZ;
    let found: InteriorZone | null = null;
    for (const z of this.world.interiors) {
      if (px >= z.minX && px <= z.maxX && pz >= z.minZ && pz <= z.maxZ && py >= z.minY && py <= z.maxY) {
        found = z;
        break;
      }
    }
    this.activeInterior = found;
  }

  /**
   * 3 Cinematic Camera Angles (Close, Far, Hood/First-Person) with smooth Interior Camera tightening,
   * 3D wall/ceiling anti-clipping ray-march, and explosion shake!
   */
  private updateChaseCamera(dt: number, boosting: boolean): void {
    // Iconic GTA Sky-Zoom Camera Arc when switching between Sheru, Lucia & Jason!
    if (this.switchCamTimer > 0) {
      this.switchCamTimer = Math.max(0, this.switchCamTimer - dt * 1.05);
      const p = 1 - this.switchCamTimer / 1.35;
      const smoothP = p * p * (3 - 2 * p);
      const arcHeight = Math.sin(smoothP * Math.PI) * 105;
      const cx = THREE.MathUtils.lerp(this.switchCamFrom.x, this.switchCamTo.x, smoothP);
      const cy = THREE.MathUtils.lerp(this.switchCamFrom.y, this.switchCamTo.y, smoothP) + arcHeight;
      const cz = THREE.MathUtils.lerp(this.switchCamFrom.z, this.switchCamTo.z, smoothP);
      this.camera.position.set(cx, cy, cz);
      this.camera.lookAt(
        THREE.MathUtils.lerp(this.switchCamFrom.x, this.playerX, smoothP),
        this.playerY + 2,
        THREE.MathUtils.lerp(this.switchCamFrom.z, this.playerZ, smoothP),
      );
      return;
    }

    const isHeli = this.activeVehicle?.rig.type === 'helicopter';
    const isBoat = this.activeVehicle?.rig.type === 'boat';
    const isBike = this.activeVehicle?.rig.type === 'bike';
    const isCar = Boolean(this.activeVehicle && !isHeli);
    const indoors = Boolean(this.activeInterior);
    this.indoorCamBlend = THREE.MathUtils.damp(this.indoorCamBlend, indoors ? 1 : 0, 5.5, dt);

    if (this.cameraMode === 'hood') {
      // Immersive Hood / Cockpit / First-Person POV
      const fwdX = Math.sin(this.playerHeading + this.camYawOffset);
      const fwdZ = Math.cos(this.playerHeading + this.camYawOffset);
      const eyeY = isHeli ? this.playerY + 2.15 : isCar ? this.playerY + (isBike ? 1.55 : 1.52) : this.playerY + 2.15;
      const offsetFwd = isHeli ? 1.4 : isCar ? (isBike ? 0.35 : 0.6) : 0.15;

      this.camera.position.set(
        this.playerX + Math.sin(this.playerHeading) * offsetFwd,
        eyeY,
        this.playerZ + Math.cos(this.playerHeading) * offsetFwd,
      );
      _camTarget.set(
        this.camera.position.x + fwdX * 18,
        eyeY - this.camPitchOffset * 12,
        this.camera.position.z + fwdZ * 18,
      );
      if (this.camShakeTimer > 0) {
        this.camera.position.x += (Math.random() - 0.5) * 0.3;
        this.camera.position.y += (Math.random() - 0.5) * 0.3;
      }
      this.camera.lookAt(_camTarget);
      const targetFov = isCar && boosting ? 78 : 68;
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
        this.camera.updateProjectionMatrix();
      }
      return;
    }

    const farMult = this.cameraMode === 'far' ? 1.42 : 1.0;
    const outdoorDist = (isHeli ? 18 : isBoat ? 12.2 : isBike ? 7.2 : isCar ? 9.8 : 6.4) * farMult;
    const outdoorHeight = (isHeli ? 7.6 : isBoat ? 4.8 : isBike ? 3.2 : isCar ? 4.1 : 3.1) * (this.cameraMode === 'far' ? 1.25 : 1.0);

    // Smoothly tighten follow distance & height indoors so interiors feel spacious and never clip!
    const indoorDist = isCar ? 6.2 : 3.45;
    const indoorHeight = isCar ? 2.55 : 2.15;
    const dist = THREE.MathUtils.lerp(outdoorDist, indoorDist, this.indoorCamBlend);
    const height = THREE.MathUtils.lerp(outdoorHeight, indoorHeight, this.indoorCamBlend);

    // Slight over-the-shoulder right offset when aiming a gun on foot!
    const aimingGun = !this.activeVehicle && (this.activeWeapon === 'pistol' || this.activeWeapon === 'rifle' || this.activeWeapon === 'rpg');
    const shoulderOffset = aimingGun ? 0.85 : 0;
    const camAngle = this.playerHeading + Math.PI + this.camYawOffset;
    const rightX = Math.cos(this.playerHeading + this.camYawOffset) * shoulderOffset;
    const rightZ = -Math.sin(this.playerHeading + this.camYawOffset) * shoulderOffset;

    _camTarget.set(
      this.playerX + Math.sin(this.playerHeading + this.camYawOffset) * (isCar ? 3.6 : 2.2) + rightX,
      this.playerY + (isHeli ? 2.4 : isCar ? 1.55 : 1.98) - (aimingGun ? this.camPitchOffset * 3.5 : 0),
      this.playerZ + Math.cos(this.playerHeading + this.camYawOffset) * (isCar ? 3.6 : 2.2) + rightZ,
    );

    const pitchScale = THREE.MathUtils.lerp(7.5, 3.2, this.indoorCamBlend);
    _camDesired.set(
      this.playerX + Math.sin(camAngle) * (aimingGun ? dist * 0.78 : dist) + rightX,
      this.playerY + (aimingGun ? 2.45 : height) + this.camPitchOffset * pitchScale,
      this.playerZ + Math.cos(camAngle) * (aimingGun ? dist * 0.78 : dist) + rightZ,
    );

    // Ceiling anti-clip cap whenever inside a room or workshop
    if (this.activeInterior) {
      _camDesired.y = Math.min(_camDesired.y, this.activeInterior.ceilingY - 0.55);
    }

    // 3D Wall & Skyscraper AABB camera collision ray-march (prevents clipping through any interior or exterior wall!)
    let safeT = 1.0;
    const steps = 14;
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const sx = THREE.MathUtils.lerp(_camTarget.x, _camDesired.x, t);
      const sy = THREE.MathUtils.lerp(_camTarget.y, _camDesired.y, t);
      const sz = THREE.MathUtils.lerp(_camTarget.z, _camDesired.z, t);
      let blocked = false;
      for (const c of this.world.colliders) {
        if (sy <= c.height + 0.4 && sx >= c.minX - 0.7 && sx <= c.maxX + 0.7 && sz >= c.minZ - 0.7 && sz <= c.maxZ + 0.7) {
          blocked = true;
          break;
        }
      }
      if (!blocked) {
        for (const w of this.world.walls3D) {
          if (
            sy >= w.minY - 0.25 &&
            sy <= w.maxY + 0.25 &&
            sx >= w.minX - 0.45 &&
            sx <= w.maxX + 0.45 &&
            sz >= w.minZ - 0.45 &&
            sz <= w.maxZ + 0.45
          ) {
            blocked = true;
            break;
          }
        }
      }
      if (blocked) {
        safeT = Math.max(0.22, (s - 1) / steps);
        break;
      }
    }
    if (safeT < 1.0) {
      _camDesired.lerpVectors(_camTarget, _camDesired, safeT);
    }

    const camFloor = this.getSurfaceHeightAt(_camDesired.x, _camDesired.z, this.playerY) + 0.9;
    if (_camDesired.y < camFloor) _camDesired.y = camFloor;
    if (this.activeInterior) {
      _camDesired.y = Math.min(_camDesired.y, this.activeInterior.ceilingY - 0.5);
    }

    const dampK = indoors ? 11.5 : isCar ? 8.2 : 7.8;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x, dampK, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesired.y, dampK, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, dampK, dt);

    if (this.camShakeTimer > 0) {
      this.camera.position.x += (Math.random() - 0.5) * 0.55;
      this.camera.position.y += (Math.random() - 0.5) * 0.55;
    }

    _tmpVec.copy(_camTarget);
    this.camera.lookAt(_tmpVec);

    const targetFov = isCar && boosting && Math.abs(this.activeVehicle!.speed) > 22
      ? 74
      : isHeli
        ? 64
        : aimingGun
          ? 54
          : indoors
            ? 65
            : 60;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
      this.camera.updateProjectionMatrix();
    }
  }

  private emitHud(): void {
    const nearestVehicle = !this.activeVehicle ? this.findNearestVehicle(6.8) : null;
    const nearMissionHub =
      !this.activeVehicle &&
      !this.activeMissionDef &&
      Math.hypot(this.playerX - 11, this.playerZ - -68) < 6.5;

    const nextMissionHubDef = nearMissionHub
      ? MISSIONS.find((m) => !this.save.completedMissions.includes(m.id)) ?? MISSIONS[0]
      : null;

    const nearPayAndSpray =
      Math.hypot(this.playerX - PAY_AND_SPRAY_POS.x, this.playerZ - PAY_AND_SPRAY_POS.z) < 12;

    const interactSpot = this.findNearbyInteractable();
    const nearbyInteraction: NearbyInteraction | null = interactSpot
      ? {
          id: interactSpot.id,
          label:
            interactSpot.id === 'bank_vault' && this.bankVaultCooldown > 0
              ? `Vault Ready in ${Math.ceil(this.bankVaultCooldown)}s`
              : interactSpot.label,
        }
      : null;

    const markers: MinimapMarker[] = [
      { x: 0, z: -96, kind: 'mansion', label: 'V' },
      { x: -24, z: -84, kind: 'helipad', label: 'H' },
      { x: PAY_AND_SPRAY_POS.x, z: PAY_AND_SPRAY_POS.z, kind: 'garage', label: 'G' },
      { x: ARMORY_POS.x, z: ARMORY_POS.z, kind: 'armory', label: 'A' },
      { x: BANK_POS.x, z: BANK_POS.z, kind: 'bank', label: 'B' },
      { x: OCEAN_VIEW_POS.x, z: OCEAN_VIEW_POS.z, kind: 'hotel', label: 'O' },
      { x: MALIBU_CLUB_POS.x, z: MALIBU_CLUB_POS.z, kind: 'club', label: 'M' },
      { x: AIRPORT_POS.x, z: AIRPORT_POS.z, kind: 'airport', label: '✈' },
      { x: PORT_POS.x, z: PORT_POS.z, kind: 'port', label: 'P' },
      { x: KEYS_POS.x, z: KEYS_POS.z, kind: 'keys', label: 'K' },
      { x: GRASSRIVERS_POS.x, z: GRASSRIVERS_POS.z, kind: 'grassrivers', label: 'L' },
      { x: LIQUOR_ROBBERY_POS.x, z: LIQUOR_ROBBERY_POS.z, kind: 'robbery', label: '$' },
      { x: DINER_ROBBERY_POS.x, z: DINER_ROBBERY_POS.z, kind: 'robbery', label: '$' },
      { x: BAZAAR_POS.x, z: BAZAAR_POS.z, kind: 'bazaar', label: 'M' },
      { x: POLICE_THANA_POS.x, z: POLICE_THANA_POS.z, kind: 'thana', label: 'T' },
      { x: GAON_VILLAGE_POS.x, z: GAON_VILLAGE_POS.z, kind: 'village', label: 'V' },
      { x: PETROL_PUMP_POS.x, z: PETROL_PUMP_POS.z, kind: 'petrol_pump', label: 'F' },
    ];
    if (this.waypoint) {
      markers.push({ x: this.waypoint.x, z: this.waypoint.z, kind: 'waypoint', label: 'GPS' });
    }
    if (this.armoredTruck && !this.armoredTruck.cracked) {
      markers.push({ x: this.armoredTruck.x, z: this.armoredTruck.z, kind: 'armored', label: '$' });
    }
    for (const v of this.vehicles) {
      if (v !== this.activeVehicle && !v.destroyed) {
        markers.push({ x: v.x, z: v.z, kind: v.rig.type === 'boat' ? 'boat' : 'vehicle' });
      }
    }
    for (const cop of this.police) {
      markers.push({ x: cop.x, z: cop.z, kind: 'police' });
    }
    if (this.activeMissionDef) {
      if (this.activeMissionDef.kind === 'gang_fight') {
        for (const r of this.rivals) {
          if (!r.defeated) markers.push({ x: r.x, z: r.z, kind: 'enemy' });
        }
      } else {
        const sequential = this.isSequentialMission(this.activeMissionDef.kind);
        for (const t of this.missionTargets) {
          if (!t.collected) {
            markers.push({ x: t.x, z: t.z, kind: 'mission' });
            if (sequential) break;
          }
        }
      }
    } else {
      for (const c of this.freeCash) {
        if (!c.collected) markers.push({ x: c.x, z: c.z, kind: 'cash' });
      }
    }

    const totalTargets =
      this.activeMissionDef?.kind === 'gang_fight' ? this.rivals.length : this.missionTargets.length;

    const activeMission: ActiveMissionState | null = this.activeMissionDef
      ? {
          missionId: this.activeMissionDef.id,
          title: this.activeMissionDef.title,
          objectiveText: this.activeMissionDef.subtitle,
          collected: this.missionCollected,
          total: totalTargets,
          timeLeft: Math.max(0, this.missionTimeLeft),
          reward: this.activeMissionDef.reward,
        }
      : null;

    const floorY = this.getSurfaceHeightAt(this.playerX, this.playerZ, this.playerY);
    const speedRaw = this.activeVehicle ? Math.abs(this.activeVehicle.speed) : Math.abs(this.playerSpeed);

    const nearbyNpc = this.findNearbyPedestrian();

    this.onHudUpdate({
      started: this.started,
      paused: this.paused,
      loadingProgress: this.loadingProgress,
      loadingStage: this.loadingStage,
      graphicsQuality: this.graphicsQuality,
      cash: this.save.cash,
      respect: this.save.respect,
      rankTitle: getRankTitle(this.save.respect),
      health: Math.round(this.health),
      armor: Math.round(this.armor),
      stamina: Math.round(this.stamina),
      vehicleHealth: this.activeVehicle ? Math.round(this.activeVehicle.hp) : 100,
      mode: this.activeVehicle ? this.activeVehicle.rig.type : 'foot',
      vehicleName: this.activeVehicle ? this.activeVehicle.rig.name : null,
      speedKmh: Math.round(speedRaw * 3.4),
      rpmPct: this.rpmPct,
      gear: this.gear,
      altitudeM: Math.max(0, Math.round(this.playerY - floorY)),
      nitroPct: Math.round(this.nitro),
      roarCooldownPct: Math.round(((4.0 - this.roarCooldown) / 4.0) * 100),
      activeWeapon: this.activeWeapon,
      recoilBloom: this.recoilBloom,
      hitMarkerTimer: this.hitMarkerTimer,
      cameraMode: this.cameraMode,
      radioStation: this.audio.getStation(),
      wantedLevel: this.wantedLevel,
      wantedEvadePct: Math.round((this.wantedEvadeTimer / 11.5) * 100),
      nearbyVehicleName: nearestVehicle ? nearestVehicle.rig.name : null,
      nearbyMissionTitle: nextMissionHubDef ? nextMissionHubDef.title : null,
      nearPayAndSpray,
      nearbyInteraction,
      nearbyNpcName: nearbyNpc ? nearbyNpc.name : null,
      npcDialogue: this.npcDialogue ? { ...this.npcDialogue } : null,
      isIndoors: Boolean(this.activeInterior),
      activeMission,
      toastText: this.toastText,
      toastTone: this.toastTone,
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerHeading: this.playerHeading,
      markers,
      waypoint: this.waypoint ? { ...this.waypoint } : null,
      mansionLevel: this.save.mansionLevel,
      unlockedVehicles: [...this.save.unlockedVehicles],
      unlockedOutfits: [...this.save.unlockedOutfits],
      activeOutfit: this.save.activeOutfit,
      hasCrown: this.save.hasCrown,
      vehiclePaint: this.save.vehiclePaint,
      underglow: this.save.underglow,
      rimStyle: this.save.rimStyle,
      speedUpgradeLevel: this.save.speedUpgradeLevel,
      handlingUpgradeLevel: this.save.handlingUpgradeLevel,
      completedMissions: [...this.save.completedMissions],
      timeOfDay: this.save.timeOfDay,
      autoTimeCycle: this.autoTimeCycle,
      cameraSensitivity: this.cameraSensitivity,
      customModelName: this.customModelName,
      weather: this.weather,
      activeProtagonist: this.activeProtagonist,
      focusPct: Math.round(this.focusEnergy),
      focusActive: this.focusActive,
      socialFeed: this.socialFeed,
      unreadSocialCount: this.unreadSocialCount,
      stuntBanner: this.stuntBanner,
      muted: this.audio.isMuted(),
      zoneName: this.activeInterior ? this.activeInterior.name : getZoneName(this.playerX, this.playerZ),
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResizeBound);
    window.removeEventListener('keydown', this.handleKeyDownBound);
    window.removeEventListener('keyup', this.handleKeyUpBound);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDownBound);
    window.removeEventListener('pointermove', this.handlePointerMoveBound);
    window.removeEventListener('pointerup', this.handlePointerUpBound);
    window.removeEventListener('pointercancel', this.handlePointerUpBound);
    this.renderer.domElement.removeEventListener('wheel', this.handleWheelBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLostBound);

    this.customGltfActor?.dispose();
    this.audio.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
