export type TimeOfDay = 'sunset' | 'day' | 'night';

export type WeatherMode = 'clear' | 'mist' | 'storm';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export type ProtagonistId = 'sheru' | 'lucia' | 'jason';

export type VehicleType =
  | 'supercar'
  | 'vice_supercar'
  | 'vice_convertible'
  | 'suv'
  | 'sedan'
  | 'bike'
  | 'helicopter'
  | 'boat';

export type WeaponId = 'fists' | 'bat' | 'pistol' | 'rifle' | 'rpg';

export type CameraViewMode = 'close' | 'far' | 'hood';

export type RadioStationId = 'off' | 'vice_synth' | 'royal_bass' | 'gully_trap' | 'sunset_cruise';

export type OutfitId =
  | 'royal_white'
  | 'vice_floral'
  | 'leather_biker'
  | 'gold_king'
  | 'mafia_black'
  | 'crimson_don';

export type PaintColorId =
  | 'gold'
  | 'vice_pink'
  | 'vice_cyan'
  | 'crimson'
  | 'obsidian'
  | 'pearl'
  | 'emerald'
  | 'cobalt'
  | 'matte_slate'
  | 'copper';

export type UnderglowId = 'none' | 'gold' | 'cyan' | 'pink' | 'crimson' | 'emerald' | 'violet';

export type RimStyleId = 'gold_spoke' | 'chrome_dish' | 'obsidian_sport';

export type TeleportZone =
  | 'mansion'
  | 'ocean_view'
  | 'malibu_club'
  | 'city'
  | 'beach'
  | 'helipad'
  | 'garage'
  | 'armory'
  | 'bank'
  | 'airport'
  | 'port'
  | 'keys'
  | 'grassrivers'
  | 'bazaar'
  | 'police_thana'
  | 'village'
  | 'petrol_pump';

export interface WeaponDef {
  id: WeaponId;
  name: string;
  slot: number;
  kind: 'melee' | 'hitscan' | 'rocket';
  damage: number;
  fireRate: number; // seconds between shots
  range: number;
  recoil: number;
  description: string;
}

export const WEAPONS: WeaponDef[] = [
  {
    id: 'fists',
    name: 'Fists',
    slot: 1,
    kind: 'melee',
    damage: 38,
    fireRate: 0.34,
    range: 4.2,
    recoil: 0,
    description: '3-hit Punch, Cross & Roundhouse Kick combo.',
  },
  {
    id: 'bat',
    name: 'Baseball Bat',
    slot: 2,
    kind: 'melee',
    damage: 65,
    fireRate: 0.48,
    range: 5.0,
    recoil: 0.08,
    description: 'Heavy street slugger with huge knockback.',
  },
  {
    id: 'pistol',
    name: '9mm Pistol',
    slot: 3,
    kind: 'hitscan',
    damage: 36,
    fireRate: 0.26,
    range: 95,
    recoil: 0.22,
    description: 'Crisp semi-automatic sidearm with tight accuracy.',
  },
  {
    id: 'rifle',
    name: 'Assault Rifle',
    slot: 4,
    kind: 'hitscan',
    damage: 24,
    fireRate: 0.11,
    range: 120,
    recoil: 0.16,
    description: 'Full-auto tactical rifle with rapid tracer fire.',
  },
  {
    id: 'rpg',
    name: 'RPG Launcher',
    slot: 5,
    kind: 'rocket',
    damage: 140,
    fireRate: 1.35,
    range: 145,
    recoil: 0.75,
    description: 'Explosive rocket launcher that obliterates vehicles.',
  },
];

export const RADIO_STATIONS: Array<{ id: RadioStationId; name: string; genre: string }> = [
  { id: 'off', name: 'Radio Off', genre: 'Ambient City' },
  { id: 'vice_synth', name: 'Vice 80s Wave FM', genre: 'Retro Neon Synthwave' },
  { id: 'royal_bass', name: 'Royal Bass FM', genre: 'Desi Dhol & Tumbi' },
  { id: 'gully_trap', name: 'Gully Trap 808', genre: 'Desi Hip-Hop' },
  { id: 'sunset_cruise', name: 'Sunset Cruise FM', genre: 'Chill Synth' },
];

export interface VehicleConfig {
  id: string;
  name: string;
  type: VehicleType;
  price: number;
  maxSpeed: number;
  accel: number;
  turnSpeed: number;
  description: string;
  defaultColor: PaintColorId;
}

export interface MissionDef {
  id: string;
  title: string;
  subtitle: string;
  reward: number;
  timeLimit: number;
  kind:
    | 'vip_escort'
    | 'street_race'
    | 'cargo_drop'
    | 'gang_fight'
    | 'stunt_jumps'
    | 'police_escape'
    | 'time_trial'
    | 'royal_delivery';
  recommendedVehicle: VehicleType | 'foot';
  points: Array<{ x: number; y: number; z: number }>;
}

export interface ActiveMissionState {
  missionId: string;
  title: string;
  objectiveText: string;
  collected: number;
  total: number;
  timeLeft: number;
  reward: number;
}

export interface MinimapMarker {
  x: number;
  z: number;
  kind:
    | 'vehicle'
    | 'mission'
    | 'cash'
    | 'mansion'
    | 'helipad'
    | 'garage'
    | 'armory'
    | 'bank'
    | 'hotel'
    | 'club'
    | 'airport'
    | 'port'
    | 'keys'
    | 'grassrivers'
    | 'waypoint'
    | 'robbery'
    | 'armored'
    | 'boat'
    | 'police'
    | 'enemy'
    | 'bazaar'
    | 'thana'
    | 'village'
    | 'petrol_pump';
  label?: string;
}

export interface SocialPost {
  id: string;
  handle: string;
  caption: string;
  hashtag: string;
  location: string;
  views: string;
  likes: string;
  claimed: boolean;
  rewardCash: number;
  accent: string;
}

export interface SaveData {
  cash: number;
  respect: number;
  unlockedVehicles: string[];
  unlockedOutfits: OutfitId[];
  activeOutfit: OutfitId;
  hasCrown: boolean;
  vehiclePaint: PaintColorId;
  underglow: UnderglowId;
  rimStyle: RimStyleId;
  speedUpgradeLevel: number;
  handlingUpgradeLevel: number;
  mansionLevel: number;
  completedMissions: string[];
  bestStuntAir: number;
  timeOfDay: TimeOfDay;
  graphicsQuality?: GraphicsQuality;
  cameraSensitivity?: number;
  autoTimeCycle?: boolean;
}

export interface NearbyInteraction {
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
}

export interface NpcDialogueState {
  speaker: string;
  role: string;
  text: string;
}

export interface GameHudSnapshot {
  started: boolean;
  paused: boolean;
  loadingProgress: number;
  loadingStage: string;
  graphicsQuality: GraphicsQuality;
  cash: number;
  respect: number;
  rankTitle: string;
  health: number;
  armor: number;
  stamina: number;
  vehicleHealth: number;
  mode: 'foot' | VehicleType;
  vehicleName: string | null;
  speedKmh: number;
  rpmPct: number;
  gear: string;
  altitudeM: number;
  nitroPct: number;
  roarCooldownPct: number;
  activeWeapon: WeaponId;
  recoilBloom: number; // 0..1 for dynamic crosshair spread
  hitMarkerTimer: number; // >0 flashes crosshair hit confirm
  cameraMode: CameraViewMode;
  radioStation: RadioStationId;
  wantedLevel: number;
  wantedEvadePct: number;
  nearbyVehicleName: string | null;
  nearbyMissionTitle: string | null;
  nearbyNpcName: string | null;
  npcDialogue: NpcDialogueState | null;
  nearPayAndSpray: boolean;
  nearbyInteraction: NearbyInteraction | null;
  isIndoors: boolean;
  activeMission: ActiveMissionState | null;
  toastText: string | null;
  toastTone: 'gold' | 'green' | 'red';
  playerX: number;
  playerZ: number;
  playerHeading: number;
  markers: MinimapMarker[];
  waypoint: { x: number; z: number } | null;
  mansionLevel: number;
  unlockedVehicles: string[];
  unlockedOutfits: OutfitId[];
  activeOutfit: OutfitId;
  hasCrown: boolean;
  vehiclePaint: PaintColorId;
  underglow: UnderglowId;
  rimStyle: RimStyleId;
  speedUpgradeLevel: number;
  handlingUpgradeLevel: number;
  completedMissions: string[];
  timeOfDay: TimeOfDay;
  autoTimeCycle: boolean;
  cameraSensitivity: number;
  customModelName: string | null;
  weather: WeatherMode;
  activeProtagonist: ProtagonistId;
  focusPct: number;
  focusActive: boolean;
  socialFeed: SocialPost[];
  unreadSocialCount: number;
  stuntBanner: string | null;
  muted: boolean;
  zoneName: string;
}

export const PROTAGONISTS: Array<{
  id: ProtagonistId;
  name: string;
  role: string;
  perkLabel: string;
  swatch: string;
  jacketHex: number;
  pantsHex: number;
  accentHex: number;
  homeX: number;
  homeZ: number;
}> = [
  {
    id: 'sheru',
    name: 'Sheru',
    role: 'Starfish Kingpin',
    perkLabel: 'Royal Lion Roar Shockwave',
    swatch: '#f5b82e',
    jacketHex: 0xf6f3ec,
    pantsHex: 0x1e222b,
    accentHex: 0xf5b82e,
    homeX: 0,
    homeZ: -70,
  },
  {
    id: 'lucia',
    name: 'Lucia',
    role: 'Vice Heist Queen',
    perkLabel: '+35% Robbery & Mission Cash',
    swatch: '#f43f8e',
    jacketHex: 0xf43f8e,
    pantsHex: 0x1e293b,
    accentHex: 0x22d3ee,
    homeX: -24,
    homeZ: 118,
  },
  {
    id: 'jason',
    name: 'Jason',
    role: 'Leonida Outlaw',
    perkLabel: '2x Longer Slow-Mo Focus (G)',
    swatch: '#22d3ee',
    jacketHex: 0x0ea5a8,
    pantsHex: 0x1d4ed8,
    accentHex: 0xfbbf24,
    homeX: 0,
    homeZ: 234,
  },
];

export const PAINT_COLORS: Record<
  PaintColorId,
  { name: string; finish: 'Metallic' | 'Matte'; hex: number; css: string; metalness: number; roughness: number }
> = {
  gold: { name: 'Royal Gold', finish: 'Metallic', hex: 0xf5b82e, css: '#f5b82e', metalness: 0.9, roughness: 0.16 },
  vice_pink: { name: 'Vice Flamingo', finish: 'Metallic', hex: 0xf43f8e, css: '#f43f8e', metalness: 0.78, roughness: 0.14 },
  vice_cyan: { name: 'Ocean Turquoise', finish: 'Metallic', hex: 0x06d6d6, css: '#06d6d6', metalness: 0.82, roughness: 0.15 },
  crimson: { name: 'Crimson Don', finish: 'Metallic', hex: 0xdc2626, css: '#dc2626', metalness: 0.72, roughness: 0.18 },
  obsidian: { name: 'Mafia Black', finish: 'Matte', hex: 0x161920, css: '#161920', metalness: 0.25, roughness: 0.58 },
  pearl: { name: 'Royal Pearl', finish: 'Metallic', hex: 0xf4f5f8, css: '#f4f5f8', metalness: 0.48, roughness: 0.14 },
  emerald: { name: 'Viper Green', finish: 'Metallic', hex: 0x10b981, css: '#10b981', metalness: 0.75, roughness: 0.18 },
  cobalt: { name: 'Skyline Blue', finish: 'Metallic', hex: 0x2563eb, css: '#2563eb', metalness: 0.8, roughness: 0.18 },
  matte_slate: { name: 'Stealth Gray', finish: 'Matte', hex: 0x475569, css: '#475569', metalness: 0.22, roughness: 0.65 },
  copper: { name: 'Sunset Copper', finish: 'Metallic', hex: 0xd97706, css: '#d97706', metalness: 0.88, roughness: 0.2 },
};

export const UNDERGLOW_COLORS: Record<UnderglowId, { name: string; hex: number; css: string; price: number }> = {
  none: { name: 'Off', hex: 0x000000, css: '#1e293b', price: 0 },
  gold: { name: 'Royal Gold', hex: 0xfbbf24, css: '#fbbf24', price: 15000 },
  cyan: { name: 'Vice Cyan', hex: 0x06b6d4, css: '#06b6d4', price: 15000 },
  pink: { name: 'Malibu Pink', hex: 0xf43f8e, css: '#f43f8e', price: 15000 },
  crimson: { name: 'Boss Red', hex: 0xef4444, css: '#ef4444', price: 15000 },
  emerald: { name: 'Neon Mint', hex: 0x10b981, css: '#10b981', price: 15000 },
  violet: { name: 'Royal Purple', hex: 0xa855f7, css: '#a855f7', price: 20000 },
};

export const RIM_STYLES: Record<RimStyleId, { name: string; hex: number; hubHex: number; price: number }> = {
  gold_spoke: { name: '24K Gold Multi-Spoke', hex: 0xf5b82e, hubHex: 0x111827, price: 0 },
  chrome_dish: { name: 'Mirror Chrome Dish', hex: 0xf1f5f9, hubHex: 0xf5b82e, price: 18000 },
  obsidian_sport: { name: 'Stealth Track Alloy', hex: 0x1e2430, hubHex: 0xdc2626, price: 22000 },
};

export const OUTFITS: Array<{
  id: OutfitId;
  name: string;
  styleNote: string;
  price: number;
  jacketHex: number;
  pantsHex: number;
  accentHex: number;
  swatch: string;
}> = [
  {
    id: 'royal_white',
    name: 'Royal White Sherwani',
    styleNote: 'Classic silk sherwani with gold embroidery',
    price: 0,
    jacketHex: 0xf6f3ec,
    pantsHex: 0x1e222b,
    accentHex: 0xf5b82e,
    swatch: '#f6f3ec',
  },
  {
    id: 'vice_floral',
    name: 'Vice Tropical Floral Shirt',
    styleNote: 'Iconic 1986 Ocean Beach teal palm shirt & blue jeans',
    price: 0,
    jacketHex: 0x0ea5a8,
    pantsHex: 0x1d4ed8,
    accentHex: 0xf43f8e,
    swatch: '#0ea5a8',
  },
  {
    id: 'leather_biker',
    name: 'Biker Leather Jacket',
    styleNote: 'Street-tough black leather with crimson trim',
    price: 45000,
    jacketHex: 0x1b1d24,
    pantsHex: 0x1f2937,
    accentHex: 0xdc2626,
    swatch: '#1b1d24',
  },
  {
    id: 'gold_king',
    name: '24K Gold King Blazer',
    styleNote: 'Billionaire metallic gold tailored jacket',
    price: 85000,
    jacketHex: 0xe6a825,
    pantsHex: 0x14171f,
    accentHex: 0xfff3c4,
    swatch: '#e6a825',
  },
  {
    id: 'mafia_black',
    name: 'Obsidian Boss Suit',
    styleNote: 'Sharp midnight pinstripe & gold lapel',
    price: 120000,
    jacketHex: 0x12151e,
    pantsHex: 0x0b0d14,
    accentHex: 0xf5b82e,
    swatch: '#12151e',
  },
  {
    id: 'crimson_don',
    name: 'Velvet Crimson Sherwani',
    styleNote: 'Royal velvet sherwani of Royal Hill',
    price: 180000,
    jacketHex: 0x991b1b,
    pantsHex: 0x1c1917,
    accentHex: 0xfbbf24,
    swatch: '#991b1b',
  },
];

export const VEHICLE_CATALOG: VehicleConfig[] = [
  {
    id: 'vice_infernus',
    name: "Vice Infernus '86",
    type: 'vice_supercar',
    price: 0,
    maxSpeed: 76,
    accel: 44,
    turnSpeed: 2.6,
    description: 'Iconic 1980s Vice wedge supercar with side strakes, rear louvers & wing.',
    defaultColor: 'pearl',
  },
  {
    id: 'vice_convertible',
    name: "Ocean Beach Cruiser '86",
    type: 'vice_convertible',
    price: 0,
    maxSpeed: 64,
    accel: 36,
    turnSpeed: 2.45,
    description: 'Open-top Miami Art Deco roadster with red leather cockpit & whitewalls.',
    defaultColor: 'vice_pink',
  },
  {
    id: 'sheru_gt',
    name: 'Sheru GT Supercar',
    type: 'supercar',
    price: 0,
    maxSpeed: 68,
    accel: 38,
    turnSpeed: 2.45,
    description: 'Aerodynamic V12 hypercar with active GT wing & nitro.',
    defaultColor: 'gold',
  },
  {
    id: 'sheru_suv',
    name: 'Armored Mafia 4x4',
    type: 'suv',
    price: 0,
    maxSpeed: 52,
    accel: 31,
    turnSpeed: 2.15,
    description: 'Heavy armored matte-black 4x4 SUV built to smash blockades.',
    defaultColor: 'obsidian',
  },
  {
    id: 'sheru_bike',
    name: 'Vice PCJ-1300 Superbike',
    type: 'bike',
    price: 0,
    maxSpeed: 74,
    accel: 48,
    turnSpeed: 2.9,
    description: 'Heavy hyper-sports bike with deep cornering lean & neon wheels.',
    defaultColor: 'vice_cyan',
  },
  {
    id: 'sheru_chopper',
    name: 'Royal Hill Chopper',
    type: 'helicopter',
    price: 0,
    maxSpeed: 58,
    accel: 26,
    turnSpeed: 1.95,
    description: 'Private gold-trimmed helicopter parked on your helipad.',
    defaultColor: 'gold',
  },
  {
    id: 'royal_sedan',
    name: 'Empire Rolls Cruiser',
    type: 'sedan',
    price: 85000,
    maxSpeed: 55,
    accel: 29,
    turnSpeed: 2.05,
    description: 'Long-wheelbase luxury sedan with chrome pantheon grille.',
    defaultColor: 'pearl',
  },
  {
    id: 'vice_speedboat',
    name: 'Vice Squalo 420 Speedboat',
    type: 'boat',
    price: 0,
    maxSpeed: 64,
    accel: 34,
    turnSpeed: 2.35,
    description: 'High-speed offshore racing boat built for Biscayne Bay & Leonida Keys.',
    defaultColor: 'vice_cyan',
  },
  {
    id: 'leonida_airboat',
    name: 'Grassrivers Swamp Airboat',
    type: 'boat',
    price: 0,
    maxSpeed: 58,
    accel: 38,
    turnSpeed: 2.65,
    description: 'Caged-propeller Leonida airboat that skims across ocean waves and shallow sandbars.',
    defaultColor: 'gold',
  },
  {
    id: 'apex_hyper',
    name: 'Vice Cheetah Turbo V16',
    type: 'vice_supercar',
    price: 220000,
    maxSpeed: 84,
    accel: 50,
    turnSpeed: 2.74,
    description: 'Twin-turbo 1986 Vice legend tuned for blistering Ocean Drive runs.',
    defaultColor: 'crimson',
  },
];

export const MISSIONS: MissionDef[] = [
  {
    id: 'vip_escort',
    title: 'Starfish VIP Escort',
    subtitle: 'Guide the VIP route from Starfish Island Estate down Ocean Drive through 6 Vice City checkpoints.',
    reward: 75000,
    timeLimit: 72,
    kind: 'vip_escort',
    recommendedVehicle: 'suv',
    points: [
      { x: 0, y: 0, z: -48 },
      { x: 0, y: 0, z: 0 },
      { x: 64, y: 0, z: 0 },
      { x: 64, y: 0, z: 64 },
      { x: 0, y: 0, z: 64 },
      { x: 0, y: 0, z: 128 },
    ],
  },
  {
    id: 'street_race',
    title: 'Ocean Drive Street Race',
    subtitle: 'Blaze through 9 neon speed checkpoints across Vice Point, Washington Beach & Ocean Drive.',
    reward: 115000,
    timeLimit: 68,
    kind: 'street_race',
    recommendedVehicle: 'vice_supercar',
    points: [
      { x: 0, y: 0, z: 0 },
      { x: 64, y: 0, z: 0 },
      { x: 64, y: 0, z: 64 },
      { x: 64, y: 0, z: 128 },
      { x: 0, y: 0, z: 128 },
      { x: -64, y: 0, z: 128 },
      { x: -64, y: 0, z: 64 },
      { x: -64, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 },
    ],
  },
  {
    id: 'cargo_drop',
    title: 'Vice Skyline Chopper Drop',
    subtitle: 'Pilot your helicopter through 7 sky drop zones over VCN Tower, North Point Mall & Ocean Beach.',
    reward: 155000,
    timeLimit: 95,
    kind: 'cargo_drop',
    recommendedVehicle: 'helicopter',
    points: [
      { x: 26, y: 26, z: -65 },
      { x: 48, y: 36, z: 10 },
      { x: 75, y: 42, z: 75 },
      { x: 0, y: 46, z: 135 },
      { x: -75, y: 38, z: 85 },
      { x: -55, y: 32, z: 12 },
      { x: 0, y: 28, z: -72 },
    ],
  },
  {
    id: 'gang_fight',
    title: 'Downtown Vice Turf War',
    subtitle: 'Eliminate 6 rival enforcers in Downtown Vice City using Ammu-Nation guns, Bat, or Roar.',
    reward: 140000,
    timeLimit: 90,
    kind: 'gang_fight',
    recommendedVehicle: 'foot',
    points: [
      { x: 16, y: 0, z: 34 },
      { x: -16, y: 0, z: 36 },
      { x: 22, y: 0, z: 54 },
      { x: -22, y: 0, z: 54 },
      { x: 12, y: 0, z: 74 },
      { x: -12, y: 0, z: 76 },
    ],
  },
  {
    id: 'stunt_jumps',
    title: 'Vice Beach Stunt Jumps',
    subtitle: 'Launch off 4 mega stunt ramps across Downtown Vice City and Ocean Beach Boardwalk.',
    reward: 130000,
    timeLimit: 90,
    kind: 'stunt_jumps',
    recommendedVehicle: 'bike',
    points: [
      { x: 32, y: 4, z: 18 },
      { x: -32, y: 4, z: 78 },
      { x: 42, y: 4, z: 148 },
      { x: -42, y: 4, z: 148 },
    ],
  },
  {
    id: 'police_escape',
    title: 'Vice Police Pursuit',
    subtitle: "3-Star Pursuit! Outrun Vice City patrol cars or dive into Pay 'n' Spray.",
    reward: 175000,
    timeLimit: 85,
    kind: 'police_escape',
    recommendedVehicle: 'vice_supercar',
    points: [{ x: -42, y: 0, z: 48 }],
  },
  {
    id: 'time_trial',
    title: 'Vice Point Time Trial',
    subtitle: 'Beat the clock through 7 tight apex gates on the PCJ-1300 Superbike or Vice Infernus.',
    reward: 160000,
    timeLimit: 52,
    kind: 'time_trial',
    recommendedVehicle: 'bike',
    points: [
      { x: 0, y: 0, z: -38 },
      { x: 0, y: 0, z: 0 },
      { x: -64, y: 0, z: 0 },
      { x: -64, y: 0, z: 64 },
      { x: 0, y: 0, z: 64 },
      { x: 64, y: 0, z: 64 },
      { x: 64, y: 0, z: 0 },
    ],
  },
  {
    id: 'royal_delivery',
    title: 'Ocean Beach Express Run',
    subtitle: 'Deliver 5 VIP packages across Ocean Beach Pier, Malibu Club, and Starfish Island.',
    reward: 125000,
    timeLimit: 82,
    kind: 'royal_delivery',
    recommendedVehicle: 'bike',
    points: [
      { x: 0, y: 0, z: 166 },
      { x: 64, y: 0, z: 96 },
      { x: -64, y: 0, z: 96 },
      { x: 32, y: 0, z: 0 },
      { x: 0, y: 0, z: -72 },
    ],
  },
  {
    id: 'petrol_bazaar_run',
    title: 'Sheru Nagar Petrol & Bazaar Run',
    subtitle: 'Tour 6 Indian landmarks: Royal Hill, Sheru Petroleum, Police Thana, Bazaar Chowk & Gaon Village.',
    reward: 135000,
    timeLimit: 105,
    kind: 'royal_delivery',
    recommendedVehicle: 'supercar',
    points: [
      { x: 0, y: 0, z: 0 },
      { x: 64, y: 0, z: 64 },
      { x: 94, y: 0, z: 54 },
      { x: 82, y: 0, z: 22 },
      { x: -80, y: 0, z: 32 },
      { x: 68, y: 0, z: -124 },
    ],
  },
];

export function getRankTitle(respect: number): string {
  if (respect >= 5000) return 'Kingpin of Vice City';
  if (respect >= 2500) return 'Starfish Billionaire';
  if (respect >= 1200) return 'Ocean Drive Tycoon';
  if (respect >= 500) return 'Malibu VIP Boss';
  if (respect >= 150) return 'Vice Street King';
  return 'Rising Vice Don';
}

export function formatRupees(amount: number): string {
  return `₹${Math.floor(amount).toLocaleString('en-IN')}`;
}
