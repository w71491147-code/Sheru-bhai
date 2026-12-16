import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Banknote,
  Camera,
  Car,
  ChevronDown,
  ChevronsUp,
  CloudRain,
  Compass,
  Crosshair,
  Crown,
  Flame,
  Fuel,
  Gamepad2,
  Gem,
  LogOut,
  Map,
  Menu,
  MessageCircle,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Save,
  Shield,
  ShieldAlert,
  Sliders,
  Smartphone,
  Sparkles,
  Star,
  Sun,
  Swords,
  Target,
  Upload,
  Volume2,
  VolumeX,
  Wind,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { SheruGameEngine, VirtualInputState } from '../game/engine';
import {
  formatRupees,
  GameHudSnapshot,
  GraphicsQuality,
  MISSIONS,
  OUTFITS,
  PAINT_COLORS,
  PaintColorId,
  PROTAGONISTS,
  RADIO_STATIONS,
  RIM_STYLES,
  RimStyleId,
  TimeOfDay,
  UNDERGLOW_COLORS,
  UnderglowId,
  VEHICLE_CATALOG,
  WeaponId,
  WEAPONS,
  WeatherMode,
} from '../game/types';
import { LeonidaPhoneModal } from './LeonidaPhoneModal';
import { Minimap } from './Minimap';
import { ViceCityMapModal } from './ViceCityMapModal';

const QUALITY_OPTIONS: Array<{ id: GraphicsQuality; label: string }> = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Med' },
  { id: 'high', label: 'High' },
  { id: 'ultra', label: 'Ultra' },
];

interface GameHUDProps {
  hud: GameHudSnapshot;
  engine: SheruGameEngine | null;
}

type DrawerTab = null | 'missions' | 'garage' | 'menu';

export function GameHUD({ hud, engine }: GameHUDProps) {
  const [dockVisible, setDockVisible] = useState(true);
  const [activeTab, setActiveTab] = useState<DrawerTab>(null);
  const [weaponWheelOpen, setWeaponWheelOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [showTouchPad, setShowTouchPad] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(pointer: coarse)').matches : false,
  );
  const [driveButtonSteer, setDriveButtonSteer] = useState(true);

  useEffect(() => {
    if (!engine) return;
    engine.setUiPanelHandler((panel) => {
      if (panel === 'weapons') {
        setActiveTab(null);
        setPhoneOpen(false);
        setWeaponWheelOpen(true);
      } else {
        setWeaponWheelOpen(false);
        setPhoneOpen(false);
        setDockVisible(true);
        setActiveTab('menu');
      }
    });
    return () => engine.setUiPanelHandler(null);
  }, [engine]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!hud.started) return;
      if (e.code === 'Tab' || e.code === 'KeyQ') {
        e.preventDefault();
        setMapOpen(false);
        setPhoneOpen(false);
        setActiveTab(null);
        setWeaponWheelOpen((prev) => !prev);
      } else if (e.code === 'KeyM') {
        e.preventDefault();
        setWeaponWheelOpen(false);
        setPhoneOpen(false);
        setActiveTab(null);
        setMapOpen((prev) => !prev);
      } else if (e.code === 'KeyU') {
        e.preventDefault();
        setWeaponWheelOpen(false);
        setMapOpen(false);
        setActiveTab(null);
        setPhoneOpen((prev) => {
          const next = !prev;
          if (next) engine?.markSocialRead();
          return next;
        });
      } else if (e.code === 'KeyH') {
        setDockVisible((prev) => {
          if (prev) setActiveTab(null);
          return !prev;
        });
      } else if (e.code === 'Escape') {
        if (activeTab || weaponWheelOpen || mapOpen || phoneOpen) {
          setActiveTab(null);
          setWeaponWheelOpen(false);
          setMapOpen(false);
          setPhoneOpen(false);
        } else {
          engine?.togglePause();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeTab, engine, hud.started, mapOpen, phoneOpen, weaponWheelOpen]);

  const toggleTab = (tab: DrawerTab) => {
    setWeaponWheelOpen(false);
    setPhoneOpen(false);
    setMapOpen(false);
    setActiveTab((prev) => (prev === tab ? null : tab));
  };

  const setVInput = (patch: Partial<VirtualInputState>) => {
    engine?.setVirtualInput(patch);
  };

  const isInVehicle = hud.mode !== 'foot';
  const isHeli = hud.mode === 'helicopter';
  const activeWeaponDef = WEAPONS.find((w) => w.id === hud.activeWeapon) ?? WEAPONS[0];
  const isFirearm = hud.activeWeapon === 'pistol' || hud.activeWeapon === 'rifle' || hud.activeWeapon === 'rpg';
  const radioDef = RADIO_STATIONS.find((s) => s.id === hud.radioStation) ?? RADIO_STATIONS[0];
  const camLabel = hud.cameraMode === 'close' ? 'Close' : hud.cameraMode === 'far' ? 'Far' : 'Hood';

  // Single highest-priority icon-only contextual action button (only shown near an interactable)
  const contextualPrompt = (() => {
    if (hud.nearbyInteraction && !isInVehicle) {
      const id = hud.nearbyInteraction.id;
      const isMoney = id === 'rob_liquor' || id === 'rob_diner' || id === 'bank_vault';
      const isArmory = id === 'armory_rack';
      const isFuel = id === 'petrol_pump';
      return {
        title: hud.nearbyInteraction.label,
        keyHint: 'F',
        tone: isMoney ? ('emerald' as const) : isArmory ? ('sky' as const) : ('amber' as const),
        icon: isMoney ? (
          <Banknote className="w-6 h-6" />
        ) : isArmory ? (
          <Shield className="w-6 h-6" />
        ) : isFuel ? (
          <Fuel className="w-6 h-6" />
        ) : (
          <Sparkles className="w-6 h-6" />
        ),
        onClick: () => engine?.triggerNearbyInteraction(),
      };
    }
    if (hud.nearPayAndSpray) {
      return {
        title: "Pay 'n' Spray (Repair & Clear Wanted)",
        keyHint: 'P',
        tone: 'emerald' as const,
        icon: <Wrench className="w-6 h-6" />,
        onClick: () => engine?.usePayAndSpray(),
      };
    }
    if (hud.nearbyVehicleName && !isInVehicle) {
      return {
        title: `Enter ${hud.nearbyVehicleName}`,
        keyHint: 'E',
        tone: 'amber' as const,
        icon: <Car className="w-6 h-6" />,
        onClick: () => engine?.triggerEnterOrExitVehicle(),
      };
    }
    if (hud.nearbyMissionTitle && !hud.activeMission) {
      return {
        title: `Start ${hud.nearbyMissionTitle}`,
        keyHint: 'F',
        tone: 'emerald' as const,
        icon: <Target className="w-6 h-6" />,
        onClick: () => {
          const next = MISSIONS.find((m) => !hud.completedMissions.includes(m.id)) ?? MISSIONS[0];
          engine?.startMission(next.id);
        },
      };
    }
    if (hud.nearbyNpcName && !isInVehicle) {
      return {
        title: `Talk to ${hud.nearbyNpcName}`,
        keyHint: 'F',
        tone: 'sky' as const,
        icon: <MessageCircle className="w-6 h-6" />,
        onClick: () => engine?.triggerNpcTalk(),
      };
    }
    return null;
  })();

  return (
    <div className="pointer-events-none fixed inset-0 z-10 h-[100dvh] w-screen overflow-hidden select-none">
      {/* SUBTLE SLOW-MOTION DEADEYE FOCUS SCREEN EDGE GLOW */}
      {hud.focusActive && (
        <div className="pointer-events-none fixed inset-0 z-10 border-[3px] border-cyan-400/50 shadow-[inset_0_0_70px_rgba(34,211,238,0.22)]" />
      )}

      {/* CENTER DYNAMIC AIMING RETICLE (shown only when holding Pistol, Rifle, or RPG on foot) */}
      {!isInVehicle && isFirearm && !weaponWheelOpen && !activeTab && !mapOpen && !phoneOpen && (
        <AimReticle
          bloom={hud.recoilBloom}
          hitActive={hud.hitMarkerTimer > 0}
          isRpg={hud.activeWeapon === 'rpg'}
        />
      )}

      {/* GTA VI LEONIDA SMARTPHONE OVERLAY (U key or Phone dock button) */}
      {phoneOpen && (
        <LeonidaPhoneModal
          zoneName={hud.zoneName}
          cash={hud.cash}
          armor={hud.armor}
          wantedLevel={hud.wantedLevel}
          weather={hud.weather}
          timeOfDay={hud.timeOfDay}
          socialFeed={hud.socialFeed}
          onClaimPost={(postId) => engine?.claimSocialPost(postId)}
          onSetWeather={(mode) => engine?.setWeather(mode)}
          onSetTimeOfDay={(mode) => engine?.setTimeOfDay(mode)}
          onBribePolice={() => engine?.bribePolice()}
          onBuyBodyArmor={() => engine?.buyBodyArmor()}
          onTrackArmoredTruck={() => engine?.trackArmoredTruck()}
          onLaunchRobberyGPS={() => engine?.launchRobberyGPS()}
          onSummonVehicle={(vid) => engine?.buyOrSummonVehicle(vid)}
          onClose={() => setPhoneOpen(false)}
        />
      )}

      {/* FULL-SCREEN INTERACTIVE VICE CITY / LEONIDA MAP (M key or click radar) */}
      {mapOpen && (
        <ViceCityMapModal
          playerX={hud.playerX}
          playerZ={hud.playerZ}
          playerHeading={hud.playerHeading}
          markers={hud.markers}
          waypoint={hud.waypoint}
          zoneName={hud.zoneName}
          onSetWaypoint={(x, z) => engine?.setWaypoint(x, z)}
          onClearWaypoint={() => engine?.clearWaypoint()}
          onTeleportZone={(zone) => engine?.teleportTo(zone)}
          onTeleportCoords={(x, z) => engine?.teleportToCoords(x, z)}
          onClose={() => setMapOpen(false)}
        />
      )}

      {/* RADIAL WEAPON WHEEL MODAL (Tab / Q or click top-right Weapon slot) */}
      {weaponWheelOpen && (
        <WeaponWheelOverlay
          activeWeapon={hud.activeWeapon}
          onSelect={(id) => {
            engine?.selectWeapon(id);
            setWeaponWheelOpen(false);
          }}
          onClose={() => setWeaponWheelOpen(false)}
        />
      )}

      {/* PAUSE MENU OVERLAY (Esc or Top-Left Pause button) */}
      {hud.paused && (
        <PauseMenuOverlay
          graphicsQuality={hud.graphicsQuality}
          cameraSensitivity={hud.cameraSensitivity}
          timeOfDay={hud.timeOfDay}
          autoTimeCycle={hud.autoTimeCycle}
          weather={hud.weather}
          customModelName={hud.customModelName}
          muted={hud.muted}
          radioName={radioDef.name}
          zoneName={hud.zoneName}
          cash={hud.cash}
          onResume={() => engine?.setPaused(false)}
          onSelectQuality={(q) => engine?.setGraphicsQuality(q)}
          onChangeSensitivity={(v) => engine?.setCameraSensitivity(v)}
          onSetTimeOfDay={(t) => engine?.setTimeOfDay(t)}
          onToggleAutoTimeCycle={() => engine?.setAutoTimeCycle(!hud.autoTimeCycle)}
          onSetWeather={(w) => engine?.setWeather(w)}
          onImportGlb={(file) => void engine?.loadCustomCharacterFromFile(file)}
          onResetGlb={() => engine?.resetCustomCharacter()}
          onToggleMute={() => engine?.toggleMute()}
          onCycleRadio={() => engine?.cycleRadioStation()}
          onSave={() => engine?.saveGameNow()}
          onReset={() => engine?.resetProgress()}
          onMainMenu={() => engine?.returnToMainMenu()}
        />
      )}

      {/* TOP BAR: Custom SHERU Crest + Pause + Icon Character Switcher (Left) + Stunt/Mission (Center) + Weapon & Cash (Right) */}
      <div className="absolute top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-4 flex items-start justify-between gap-2">
        {/* Top-Left: SHERU Crest Logo Button + Pause Button + 3 Circular Icon-Only Protagonist Buttons */}
        <div className="pointer-events-auto flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5 bg-[#0b0f18]/92 border border-white/14 rounded-2xl p-1.5 w-fit shadow-xl">
            <button
              onClick={() => toggleTab('menu')}
              aria-label="Sheru Menu"
              title="Sheru Bhai · Menu & Wardrobe"
              className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400/20 via-[#151b2a] to-pink-500/20 border border-amber-400/50 hover:border-amber-300 flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer"
            >
              <SheruLogoEmblem className="w-8 h-8" />
            </button>

            <button
              onClick={() => engine?.togglePause()}
              aria-label="Pause Game"
              title="Pause & Settings (Esc)"
              className="w-9 h-9 rounded-xl bg-[#151b2b] hover:bg-white/15 border border-white/12 text-slate-200 flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>

            <div className="w-px h-6 bg-white/12 mx-0.5" />

            {PROTAGONISTS.map((p) => {
              const active = hud.activeProtagonist === p.id;
              const icon =
                p.id === 'sheru' ? (
                  <Crown className="w-4 h-4" />
                ) : p.id === 'lucia' ? (
                  <Gem className="w-4 h-4" />
                ) : (
                  <Zap className="w-4 h-4" />
                );
              return (
                <button
                  key={p.id}
                  onClick={() => engine?.switchProtagonist(p.id)}
                  aria-label={`Switch to ${p.name}`}
                  title={`${p.name} — ${p.perkLabel} (X)`}
                  style={active ? { backgroundColor: p.swatch } : undefined}
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-all shrink-0 cursor-pointer active:scale-95 ${
                    active
                      ? 'text-slate-950 ring-2 ring-white shadow-lg'
                      : 'bg-[#151b2b] text-slate-300 hover:bg-white/14 hover:text-white border border-white/10'
                  }`}
                >
                  {icon}
                </button>
              );
            })}
          </div>

          {(hud.focusActive || hud.focusPct < 99) && (
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-xl bg-[#0b0f18]/92 border border-cyan-400/45 w-fit">
              <Zap className="w-3.5 h-3.5 text-cyan-300" />
              <div className="w-24 h-1.5 bg-white/12 rounded-full overflow-hidden">
                <div
                  className="h-full bg-cyan-400 transition-[width] duration-75"
                  style={{ width: `${Math.max(0, Math.min(100, hud.focusPct))}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Top-Center: Stunt Combo Banner + Active Mission Strip */}
        <div className="flex flex-col items-center gap-1.5">
          {hud.stuntBanner && (
            <div className="px-4 py-1.5 rounded-xl bg-[#0b0f18]/95 border border-amber-400/70 shadow-2xl">
              <span className="font-display text-xs sm:text-sm font-bold tracking-wider text-amber-300 uppercase whitespace-nowrap">
                {hud.stuntBanner}
              </span>
            </div>
          )}

          {hud.activeMission && (
            <div className="pointer-events-auto hidden md:block bg-[#0b0f18]/94 border border-amber-400/45 rounded-xl px-4 py-2 shadow-xl max-w-md">
              <div className="flex items-center justify-between gap-4">
                <div className="font-display text-sm font-bold text-amber-400 truncate">
                  {hud.activeMission.title}
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="font-display text-sm text-white tabular-nums">
                    {hud.activeMission.collected}/{hud.activeMission.total}
                  </span>
                  <span className="text-slate-500" aria-hidden="true">·</span>
                  <span
                    className={`font-display text-sm tabular-nums ${
                      hud.activeMission.timeLeft <= 15 ? 'text-red-400' : 'text-emerald-400'
                    }`}
                  >
                    {Math.ceil(hud.activeMission.timeLeft)}s
                  </span>
                  <button
                    onClick={() => engine?.cancelMission()}
                    className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
                    aria-label="Cancel Mission"
                    title="Cancel Mission"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <p className="mt-0.5 text-xs text-slate-300 truncate">{hud.activeMission.objectiveText}</p>
            </div>
          )}
        </div>

        {/* TOP-RIGHT CLASSIC GTA CORNER: Icon-Only Weapon Button + Cash + 5-Star Wanted */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="bg-[#0b0f18]/92 border border-white/14 rounded-2xl p-1.5 pl-2.5 pr-3 shadow-xl flex items-center gap-2.5">
            <button
              onClick={() => {
                setActiveTab(null);
                setMapOpen(false);
                setPhoneOpen(false);
                setWeaponWheelOpen((v) => !v);
              }}
              aria-label={`Weapon: ${activeWeaponDef.name}`}
              title={`${activeWeaponDef.name} (Tab / 1-5)`}
              className="relative w-10 h-10 rounded-xl bg-[#161c2c] hover:bg-[#222c44] border border-amber-400/45 text-amber-300 flex items-center justify-center transition-transform active:scale-95 cursor-pointer shrink-0"
            >
              {hud.activeWeapon === 'rpg' ? (
                <Flame className="w-5 h-5 text-orange-400" />
              ) : isFirearm ? (
                <Crosshair className="w-5 h-5 text-amber-300" />
              ) : (
                <Swords className="w-5 h-5 text-amber-300" />
              )}
              <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-amber-400 text-slate-950 font-display text-[9px] font-bold flex items-center justify-center">
                {activeWeaponDef.slot}
              </span>
            </button>

            <div className="text-right">
              <div className="font-display text-base sm:text-xl font-bold tracking-wide text-emerald-400 tabular-nums leading-none">
                {formatRupees(hud.cash)}
              </div>
            </div>
          </div>

          {hud.wantedLevel > 0 && (
            <div className="bg-[#180d10]/94 border border-red-500/45 rounded-xl px-2.5 py-1.5 shadow-xl flex items-center gap-2">
              <ShieldAlert className="w-3.5 h-3.5 text-red-400 shrink-0" />
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`w-3.5 h-3.5 ${
                      n <= hud.wantedLevel ? 'text-amber-400 fill-amber-400' : 'text-slate-600'
                    }`}
                  />
                ))}
              </div>
              {hud.wantedEvadePct > 0 && (
                <div className="w-12 h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full bg-sky-400" style={{ width: `${hud.wantedEvadePct}%` }} />
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM-LEFT CLASSIC GTA RADAR */}
      <div
        className={`absolute left-3 sm:left-4 z-10 transition-all ${
          showTouchPad ? 'bottom-40 sm:bottom-44' : 'bottom-16 sm:bottom-4'
        }`}
      >
        <Minimap
          playerX={hud.playerX}
          playerZ={hud.playerZ}
          playerHeading={hud.playerHeading}
          markers={hud.markers}
          waypoint={hud.waypoint}
          zoneName={hud.zoneName}
          health={hud.health}
          armor={hud.armor}
          stamina={hud.stamina}
          vehicleHealth={hud.vehicleHealth}
          nitroPct={hud.nitroPct}
          inVehicle={isInVehicle}
          onOpenMap={() => {
            setWeaponWheelOpen(false);
            setPhoneOpen(false);
            setActiveTab(null);
            setMapOpen(true);
          }}
        />
      </div>

      {/* BOTTOM-RIGHT SPEEDOMETER (only inside a vehicle) */}
      {isInVehicle && (
        <div
          className={`absolute right-3 sm:right-4 z-10 transition-all ${
            showTouchPad ? 'bottom-40 sm:bottom-44' : 'bottom-16 sm:bottom-4'
          }`}
        >
          <SpeedometerGauge
            speedKmh={hud.speedKmh}
            rpmPct={hud.rpmPct}
            gear={hud.gear}
            nitroPct={hud.nitroPct}
            altitudeM={hud.altitudeM}
            vehicleName={hud.vehicleName ?? 'Vehicle'}
            isHeli={isHeli}
          />
        </div>
      )}

      {/* BOTTOM-CENTER: Mobile Mission + Toast + Single Contextual Prompt + Touch Pad + Clean 5-Button Dock */}
      <div className="absolute inset-x-0 bottom-2.5 sm:bottom-3.5 flex flex-col items-center gap-2 px-2">
        {hud.activeMission && (
          <div className="pointer-events-auto md:hidden bg-[#0b0f18]/94 border border-amber-400/45 rounded-lg px-3 py-1.5 flex items-center gap-3 text-xs">
            <span className="font-display font-bold text-amber-400">{hud.activeMission.title}</span>
            <span className="tabular-nums text-white">
              {hud.activeMission.collected}/{hud.activeMission.total}
            </span>
            <span className="tabular-nums text-emerald-400">{Math.ceil(hud.activeMission.timeLeft)}s</span>
            <button onClick={() => engine?.cancelMission()} className="text-slate-400 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* NPC Dialogue Subtitle Card */}
        {hud.npcDialogue && (
          <div className="pointer-events-auto max-w-md w-[90vw] bg-[#0b0f18]/95 border border-sky-400/45 rounded-xl px-3.5 py-2.5 shadow-2xl flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display text-xs font-bold text-amber-300">
                  {hud.npcDialogue.speaker}
                </span>
                <span className="text-[10px] text-sky-300/90 truncate">{hud.npcDialogue.role}</span>
              </div>
              <p className="mt-0.5 text-xs text-slate-200 leading-relaxed">{hud.npcDialogue.text}</p>
            </div>
            <button
              onClick={() => engine?.dismissNpcDialogue()}
              className="text-slate-400 hover:text-white p-0.5 shrink-0 cursor-pointer"
              aria-label="Close dialogue"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Brief Toast Notification */}
        {hud.toastText && (
          <div
            className={`px-3.5 py-1.5 rounded-lg border text-xs sm:text-sm font-medium shadow-lg max-w-[90vw] text-center ${
              hud.toastTone === 'green'
                ? 'bg-[#0c1a14]/95 border-emerald-500/50 text-emerald-200'
                : hud.toastTone === 'red'
                  ? 'bg-[#1f0e10]/95 border-red-500/50 text-red-200'
                  : 'bg-[#141310]/95 border-amber-500/45 text-amber-200'
            }`}
          >
            {hud.toastText}
          </div>
        )}

        {/* Single Clean Icon-Only Contextual Action Button (no written clutter!) */}
        {contextualPrompt && (
          <div className="pointer-events-auto">
            <button
              onClick={contextualPrompt.onClick}
              aria-label={contextualPrompt.title}
              title={contextualPrompt.title}
              className={`relative w-14 h-14 rounded-2xl flex items-center justify-center shadow-2xl border-2 transition-transform active:scale-95 cursor-pointer ${
                contextualPrompt.tone === 'emerald'
                  ? 'bg-emerald-500 hover:bg-emerald-400 border-emerald-200 text-slate-950'
                  : contextualPrompt.tone === 'sky'
                    ? 'bg-sky-500 hover:bg-sky-400 border-sky-200 text-slate-950'
                    : 'bg-amber-400 hover:bg-amber-300 border-amber-100 text-slate-950'
              }`}
            >
              {contextualPrompt.icon}
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#0b0f18] border border-white/30 text-white font-display text-[10px] font-bold flex items-center justify-center">
                {contextualPrompt.keyHint}
              </span>
            </button>
          </div>
        )}

        {/* MOBILE ICON-ONLY ARCADE TOUCH CONTROLS (Thumbstick on foot, Left/Right Steer Buttons or Stick when driving) */}
        {showTouchPad && (
          <div className="pointer-events-none w-full flex items-end justify-between px-2 pb-1">
            <div className="pointer-events-auto flex flex-col items-start gap-2">
              {isInVehicle && driveButtonSteer ? (
                <div className="flex items-center gap-2.5">
                  <button
                    onPointerDown={() => setVInput({ left: true })}
                    onPointerUp={() => setVInput({ left: false })}
                    onPointerLeave={() => setVInput({ left: false })}
                    onPointerCancel={() => setVInput({ left: false })}
                    aria-label="Steer Left"
                    className="w-15 h-15 rounded-full bg-[#0d121e]/92 border-2 border-white/35 text-white flex items-center justify-center shadow-2xl active:scale-90 active:bg-amber-400 active:text-slate-950 transition-transform"
                  >
                    <ArrowLeft className="w-7 h-7" />
                  </button>
                  <button
                    onPointerDown={() => setVInput({ right: true })}
                    onPointerUp={() => setVInput({ right: false })}
                    onPointerLeave={() => setVInput({ right: false })}
                    onPointerCancel={() => setVInput({ right: false })}
                    aria-label="Steer Right"
                    className="w-15 h-15 rounded-full bg-[#0d121e]/92 border-2 border-white/35 text-white flex items-center justify-center shadow-2xl active:scale-90 active:bg-amber-400 active:text-slate-950 transition-transform"
                  >
                    <ArrowRight className="w-7 h-7" />
                  </button>
                  <button
                    onClick={() => setDriveButtonSteer(false)}
                    aria-label="Switch to Analog Stick"
                    title="Switch to Analog Stick"
                    className="w-9 h-9 rounded-full bg-[#0b0f18]/88 border border-white/20 text-slate-300 flex items-center justify-center active:scale-90"
                  >
                    <Gamepad2 className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-end gap-2">
                  <VirtualThumbstick onChange={(x, y) => setVInput({ stickX: x, stickY: y })} />
                  {isInVehicle && (
                    <button
                      onClick={() => setDriveButtonSteer(true)}
                      aria-label="Switch to Steer Buttons"
                      title="Switch to Left/Right Steer Buttons"
                      className="w-9 h-9 rounded-full bg-[#0b0f18]/88 border border-white/20 text-amber-300 flex items-center justify-center active:scale-90"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="pointer-events-auto flex flex-col items-end gap-2">
              {/* Upper Utility Action Row: Focus + Lion Roar + Vehicle Enter/Exit */}
              <div className="flex items-center gap-2">
                <button
                  onPointerDown={() => engine?.toggleFocusMode()}
                  aria-label="Slow-Mo Focus"
                  title="Slow-Mo Focus (G)"
                  className={`w-12 h-12 rounded-full border-2 flex items-center justify-center shadow-xl active:scale-90 transition-transform ${
                    hud.focusActive
                      ? 'bg-cyan-400 border-white text-slate-950'
                      : 'bg-[#0b1220]/90 border-cyan-400/55 text-cyan-300'
                  }`}
                >
                  <Zap className="w-5 h-5" />
                </button>
                <button
                  onPointerDown={() => engine?.triggerLionRoar()}
                  aria-label="Lion Roar Shockwave"
                  title="Lion Roar (R)"
                  className="w-12 h-12 rounded-full bg-amber-500/95 border-2 border-amber-200/80 text-slate-950 flex items-center justify-center shadow-xl active:scale-90 transition-transform"
                >
                  <Flame className="w-5 h-5" />
                </button>
                <button
                  onPointerDown={() => engine?.triggerEnterOrExitVehicle()}
                  aria-label={isInVehicle ? 'Exit Vehicle' : 'Enter Vehicle'}
                  title={isInVehicle ? 'Exit Vehicle (E)' : 'Enter Vehicle (E)'}
                  className="w-12 h-12 rounded-full bg-[#131a2a]/92 border-2 border-white/30 text-white flex items-center justify-center shadow-xl active:scale-90 active:bg-amber-400 active:text-slate-950 transition-transform"
                >
                  {isInVehicle ? <LogOut className="w-5 h-5" /> : <Car className="w-5 h-5" />}
                </button>
              </div>

              {/* Lower Primary Action Row: Foot Combat or Driving Pedals */}
              <div className="flex items-center gap-2">
                <button
                  onPointerDown={() => setVInput({ boostDown: true })}
                  onPointerUp={() => setVInput({ boostDown: false })}
                  onPointerLeave={() => setVInput({ boostDown: false })}
                  onPointerCancel={() => setVInput({ boostDown: false })}
                  aria-label={isHeli ? 'Descend' : isInVehicle ? 'Nitro Boost' : 'Sprint'}
                  className="w-13 h-13 rounded-full bg-[#0d121e]/92 border-2 border-amber-400/60 text-amber-300 flex items-center justify-center shadow-xl active:scale-90 active:bg-amber-400 active:text-slate-950 transition-transform"
                >
                  {isHeli ? <ArrowDown className="w-6 h-6" /> : <Zap className="w-6 h-6" />}
                </button>
                <button
                  onPointerDown={() => setVInput({ jumpUp: true })}
                  onPointerUp={() => setVInput({ jumpUp: false })}
                  onPointerLeave={() => setVInput({ jumpUp: false })}
                  onPointerCancel={() => setVInput({ jumpUp: false })}
                  aria-label={isHeli ? 'Ascend' : isInVehicle ? 'Drift' : 'Jump'}
                  className="w-13 h-13 rounded-full bg-[#0d121e]/92 border-2 border-sky-400/60 text-sky-300 flex items-center justify-center shadow-xl active:scale-90 active:bg-sky-400 active:text-slate-950 transition-transform"
                >
                  {isHeli ? (
                    <ArrowUp className="w-6 h-6" />
                  ) : isInVehicle ? (
                    <Wind className="w-6 h-6" />
                  ) : (
                    <ArrowUp className="w-6 h-6" />
                  )}
                </button>

                {!isInVehicle ? (
                  <button
                    onPointerDown={() => {
                      setVInput({ fire: true });
                      engine?.triggerPrimaryAction();
                    }}
                    onPointerUp={() => setVInput({ fire: false })}
                    onPointerLeave={() => setVInput({ fire: false })}
                    onPointerCancel={() => setVInput({ fire: false })}
                    aria-label={isFirearm ? 'Shoot' : 'Attack'}
                    className="w-15 h-15 rounded-full bg-red-600 border-2 border-red-200/85 text-white flex items-center justify-center shadow-2xl active:scale-90 transition-transform"
                  >
                    {isFirearm ? <Crosshair className="w-7 h-7" /> : <Swords className="w-7 h-7" />}
                  </button>
                ) : (
                  <>
                    <button
                      onPointerDown={() => setVInput({ backward: true })}
                      onPointerUp={() => setVInput({ backward: false })}
                      onPointerLeave={() => setVInput({ backward: false })}
                      onPointerCancel={() => setVInput({ backward: false })}
                      aria-label="Brake or Reverse"
                      className="w-13 h-13 rounded-full bg-[#1a1016]/94 border-2 border-red-400/60 text-red-300 flex items-center justify-center shadow-xl active:scale-90 active:bg-red-500 active:text-white transition-transform"
                    >
                      <ChevronDown className="w-6 h-6" />
                    </button>
                    <button
                      onPointerDown={() => setVInput({ forward: true })}
                      onPointerUp={() => setVInput({ forward: false })}
                      onPointerLeave={() => setVInput({ forward: false })}
                      onPointerCancel={() => setVInput({ forward: false })}
                      aria-label="Accelerate"
                      className="w-15 h-15 rounded-full bg-amber-400 border-2 border-amber-100 text-slate-950 flex items-center justify-center shadow-2xl active:scale-90 transition-transform"
                    >
                      <ChevronsUp className="w-7 h-7" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* CLEAN EXPANDABLE DRAWER (Missions / Garage / Menu) */}
        {dockVisible && activeTab && (
          <div className="pointer-events-auto w-full max-w-[780px] bg-[#0b0f18]/96 border border-white/15 rounded-xl p-4 shadow-2xl max-h-[50vh] overflow-y-auto sheru-scroll z-20">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10">
              <h2 className="font-display text-base font-bold text-white tracking-wide">
                {activeTab === 'missions' && 'Vice City Missions'}
                {activeTab === 'garage' && 'Vehicles, Boats & Tuning'}
                {activeTab === 'menu' && 'Sheru Bhai · Wardrobe, Estate & Controls'}
              </h2>
              <button
                onClick={() => setActiveTab(null)}
                className="text-slate-400 hover:text-white p-1 cursor-pointer"
                aria-label="Close panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeTab === 'missions' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {MISSIONS.map((m) => {
                  const done = hud.completedMissions.includes(m.id);
                  const active = hud.activeMission?.missionId === m.id;
                  return (
                    <div
                      key={m.id}
                      className="flex flex-col justify-between gap-2.5 p-3 rounded-lg bg-[#141925] border border-white/10"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-sm text-white">{m.title}</span>
                          <span className="font-display text-xs font-bold text-amber-400 tabular-nums">
                            +{formatRupees(m.reward)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400 leading-relaxed">{m.subtitle}</p>
                      </div>
                      <button
                        onClick={() => {
                          engine?.startMission(m.id);
                          setActiveTab(null);
                        }}
                        className={`w-full py-2 px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                          active
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                        }`}
                      >
                        {active ? 'Restart Mission' : done ? 'Replay Mission' : 'Start Mission'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'garage' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#141925] border border-white/10">
                    <div>
                      <div className="text-xs font-semibold text-white">
                        Twin-Turbo Speed · Lv {hud.speedUpgradeLevel}/4
                      </div>
                      <div className="text-[11px] text-slate-400">Higher top speed &amp; acceleration</div>
                    </div>
                    {hud.speedUpgradeLevel < 4 ? (
                      <button
                        onClick={() => engine?.upgradePerformance('speed')}
                        className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs whitespace-nowrap cursor-pointer"
                      >
                        {formatRupees(hud.speedUpgradeLevel * 45000)}
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-emerald-400">Maxed</span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#141925] border border-white/10">
                    <div>
                      <div className="text-xs font-semibold text-white">
                        Sport Handling · Lv {hud.handlingUpgradeLevel}/4
                      </div>
                      <div className="text-[11px] text-slate-400">Sharper steering &amp; road grip</div>
                    </div>
                    {hud.handlingUpgradeLevel < 4 ? (
                      <button
                        onClick={() => engine?.upgradePerformance('handling')}
                        className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs whitespace-nowrap cursor-pointer"
                      >
                        {formatRupees(hud.handlingUpgradeLevel * 45000)}
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-emerald-400">Maxed</span>
                    )}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-slate-300 mb-2">Custom Paint</div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(Object.keys(PAINT_COLORS) as PaintColorId[]).map((pid) => {
                      const p = PAINT_COLORS[pid];
                      const selected = hud.vehiclePaint === pid;
                      return (
                        <button
                          key={pid}
                          onClick={() => engine?.setVehiclePaint(pid)}
                          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                            selected
                              ? 'border-amber-400 bg-amber-500/15 text-white'
                              : 'border-white/10 bg-[#141925] text-slate-300 hover:border-white/25'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full border border-white/25 shrink-0"
                            style={{ backgroundColor: p.css }}
                          />
                          <span className="whitespace-nowrap">{p.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <div className="text-xs font-medium text-slate-300 mb-1.5">Underglow</div>
                    <div className="flex flex-wrap gap-1.5">
                      {(Object.keys(UNDERGLOW_COLORS) as UnderglowId[]).map((uid) => {
                        const u = UNDERGLOW_COLORS[uid];
                        return (
                          <button
                            key={uid}
                            onClick={() => engine?.setUnderglow(uid)}
                            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs cursor-pointer ${
                              hud.underglow === uid
                                ? 'border-amber-400 bg-amber-500/15 text-white'
                                : 'border-white/10 bg-[#141925] text-slate-300'
                            }`}
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-white/25"
                              style={{ backgroundColor: u.css }}
                            />
                            <span>{u.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-medium text-slate-300 mb-1.5">Rims</div>
                    <div className="flex flex-wrap gap-1.5">
                      {(Object.keys(RIM_STYLES) as RimStyleId[]).map((rid) => (
                        <button
                          key={rid}
                          onClick={() => engine?.setRimStyle(rid)}
                          className={`px-2.5 py-1 rounded-lg border text-xs cursor-pointer ${
                            hud.rimStyle === rid
                              ? 'border-amber-400 bg-amber-500/15 text-white'
                              : 'border-white/10 bg-[#141925] text-slate-300'
                          }`}
                        >
                          {RIM_STYLES[rid].name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {VEHICLE_CATALOG.map((v) => {
                    const owned = hud.unlockedVehicles.includes(v.id);
                    const canAfford = hud.cash >= v.price;
                    return (
                      <div
                        key={v.id}
                        className="flex flex-col justify-between gap-2 p-3 rounded-lg bg-[#141925] border border-white/10"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-xs text-white">{v.name}</span>
                            <span className="text-[11px] text-amber-400 font-display tabular-nums">
                              {owned ? 'Owned' : formatRupees(v.price)}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-slate-400">{v.description}</p>
                        </div>
                        <button
                          onClick={() => {
                            engine?.buyOrSummonVehicle(v.id);
                            setActiveTab(null);
                          }}
                          disabled={!owned && !canAfford}
                          className={`w-full py-1.5 px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                            owned
                              ? 'bg-white text-slate-950 hover:bg-slate-200'
                              : canAfford
                                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                : 'bg-white/10 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {owned ? 'Summon' : `Buy (${formatRupees(v.price)})`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'menu' && (
              <div className="space-y-4">
                {/* Quick Settings Row (Camera, Radio, Audio, Touch Pad) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    onClick={() => engine?.cycleCameraMode()}
                    className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#141925] hover:bg-[#1e2638] border border-white/10 text-xs text-slate-200 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5 text-amber-400" />
                    <span>Cam: {camLabel} (V)</span>
                  </button>
                  <button
                    onClick={() => engine?.cycleRadioStation()}
                    className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#141925] hover:bg-[#1e2638] border border-white/10 text-xs text-slate-200 cursor-pointer truncate"
                  >
                    <Radio className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="truncate">{radioDef.name}</span>
                  </button>
                  <button
                    onClick={() => engine?.toggleMute()}
                    className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#141925] hover:bg-[#1e2638] border border-white/10 text-xs text-slate-200 cursor-pointer"
                  >
                    {hud.muted ? (
                      <VolumeX className="w-3.5 h-3.5 text-red-400" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                    )}
                    <span>{hud.muted ? 'Sound Off' : 'Sound On'}</span>
                  </button>
                  <button
                    onClick={() => setShowTouchPad((p) => !p)}
                    className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs cursor-pointer ${
                      showTouchPad
                        ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                        : 'bg-[#141925] border-white/10 text-slate-200 hover:bg-[#1e2638]'
                    }`}
                  >
                    <Gamepad2 className="w-3.5 h-3.5" />
                    <span>Touch Pad</span>
                  </button>
                </div>

                {/* Graphics Quality Preset Selector (Low / Medium / High / Ultra) */}
                <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-[#141925] border border-white/10">
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <Sliders className="w-3.5 h-3.5 text-amber-400" />
                    <span>Graphics Preset</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {QUALITY_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => engine?.setGraphicsQuality(opt.id)}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                          hud.graphicsQuality === opt.id
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-[#0c1018] text-slate-300 hover:bg-white/10 border border-white/10'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Camera Sensitivity & Custom 3D GLB Humanoid Model Loader */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="p-2.5 rounded-lg bg-[#141925] border border-white/10 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white">Camera Sensitivity</span>
                      <span className="font-display text-amber-300 tabular-nums">
                        {Math.round(hud.cameraSensitivity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.4}
                      max={2.2}
                      step={0.05}
                      value={hud.cameraSensitivity}
                      onChange={(e) => engine?.setCameraSensitivity(parseFloat(e.target.value))}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#141925] border border-white/10">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">
                        {hud.customModelName ? `GLB: ${hud.customModelName}` : 'Custom 3D GLB Character'}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        Import rigged .glb / .gltf humanoid
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <label className="px-2.5 py-1.5 rounded-md bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-[11px] flex items-center gap-1 cursor-pointer">
                        <Upload className="w-3 h-3" />
                        <span>.GLB</span>
                        <input
                          type="file"
                          accept=".glb,.gltf"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void engine?.loadCustomCharacterFromFile(f);
                            e.currentTarget.value = '';
                          }}
                        />
                      </label>
                      {hud.customModelName && (
                        <button
                          onClick={() => engine?.resetCustomCharacter()}
                          className="px-2 py-1.5 rounded-md bg-[#0c1018] border border-white/15 text-[11px] text-slate-300 hover:text-white cursor-pointer"
                          title="Restore Default Sheru Bhai"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Estate & Crown Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-[#141925] border border-amber-400/20">
                    <div>
                      <div className="text-xs font-semibold text-white">
                        Starfish Mansion · Lv {hud.mansionLevel}/3
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {hud.mansionLevel < 3 ? 'Unlocks Fountain, Triumph Arch & Yacht' : 'Max Estate Level'}
                      </div>
                    </div>
                    {hud.mansionLevel < 3 ? (
                      <button
                        onClick={() => engine?.upgradeMansion()}
                        className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs whitespace-nowrap cursor-pointer"
                      >
                        {formatRupees(hud.mansionLevel === 1 ? 100000 : 250000)}
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-emerald-400">Maxed</span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-[#141925] border border-white/10">
                    <div>
                      <div className="text-xs font-semibold text-white">24K Lion Crown</div>
                      <div className="text-[11px] text-slate-400">Royal crown for Sheru Bhai</div>
                    </div>
                    <button
                      onClick={() => engine?.buyOrToggleCrown()}
                      className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs whitespace-nowrap cursor-pointer"
                    >
                      {hud.hasCrown ? 'Toggle' : formatRupees(150000)}
                    </button>
                  </div>
                </div>

                {/* Sheru Outfits */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {OUTFITS.map((o) => {
                    const owned = hud.unlockedOutfits.includes(o.id);
                    const equipped = hud.activeOutfit === o.id;
                    return (
                      <button
                        key={o.id}
                        onClick={() => engine?.selectOrBuyOutfit(o.id)}
                        className={`text-left p-2.5 rounded-lg border cursor-pointer ${
                          equipped
                            ? 'bg-amber-500/15 border-amber-400'
                            : 'bg-[#141925] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-full border border-white/25 shrink-0"
                            style={{ backgroundColor: o.swatch }}
                          />
                          <span className="text-xs font-semibold text-white truncate">{o.name}</span>
                        </div>
                        <div className="mt-1 text-[10px] font-medium text-amber-400 tabular-nums">
                          {equipped ? 'Equipped' : owned ? 'Equip' : formatRupees(o.price)}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Essential Controls Cheat Sheet */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 rounded-lg bg-[#101521] border border-white/8 text-[11px] text-slate-300">
                  <div><span className="text-white font-semibold">WASD</span> — Move / Drive</div>
                  <div><span className="text-white font-semibold">Space</span> — Jump / Drift / Alt+</div>
                  <div><span className="text-white font-semibold">Shift</span> — Sprint / Nitro</div>
                  <div><span className="text-white font-semibold">E / F</span> — Enter Car / Interact / Rob</div>
                  <div><span className="text-white font-semibold">Click</span> — Shoot / Punch</div>
                  <div><span className="text-white font-semibold">Tab / 1–5</span> — Weapons</div>
                  <div><span className="text-white font-semibold">X</span> — Switch Sheru / Lucia / Jason</div>
                  <div><span className="text-white font-semibold">G / R</span> — Slow-Mo Focus / Lion Roar</div>
                  <div><span className="text-white font-semibold">M / U / H</span> — Map / Phone / Hide HUD</div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* MOBILE-FIRST ICON-ONLY 5-BUTTON DOCK (Zero Written Words!) */}
        {dockVisible && (
          <div className="pointer-events-auto flex items-center gap-1.5 px-2 py-1.5 rounded-2xl bg-[#0b0f18]/92 border border-white/14 shadow-2xl">
            <DockButton
              active={mapOpen}
              icon={<Map className="w-5 h-5" />}
              activeClass="bg-pink-500 text-slate-950"
              idleColorClass="text-pink-400"
              label="Vice City Map (M)"
              onClick={() => {
                setWeaponWheelOpen(false);
                setPhoneOpen(false);
                setActiveTab(null);
                setMapOpen((prev) => !prev);
              }}
            />
            <DockButton
              active={phoneOpen}
              icon={<Smartphone className="w-5 h-5" />}
              activeClass="bg-cyan-400 text-slate-950"
              idleColorClass="text-cyan-300"
              badgeCount={hud.unreadSocialCount}
              label="Leonida Smartphone (U)"
              onClick={() => {
                setWeaponWheelOpen(false);
                setMapOpen(false);
                setActiveTab(null);
                setPhoneOpen((prev) => {
                  const next = !prev;
                  if (next) engine?.markSocialRead();
                  return next;
                });
              }}
            />
            <DockButton
              active={activeTab === 'missions'}
              icon={<Target className="w-5 h-5" />}
              activeClass="bg-amber-400 text-slate-950"
              idleColorClass="text-amber-400"
              label="Missions"
              onClick={() => toggleTab('missions')}
            />
            <DockButton
              active={activeTab === 'garage'}
              icon={<Car className="w-5 h-5" />}
              activeClass="bg-sky-400 text-slate-950"
              idleColorClass="text-sky-300"
              label="Garage & Vehicles"
              onClick={() => toggleTab('garage')}
            />
            <DockButton
              active={activeTab === 'menu'}
              icon={<Menu className="w-5 h-5" />}
              activeClass="bg-white text-slate-950"
              idleColorClass="text-slate-200"
              label="Menu & Controls"
              onClick={() => toggleTab('menu')}
            />
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Dynamic Aiming Reticle with recoil spread & hitmarker confirmation
 */
function AimReticle({
  bloom,
  hitActive,
  isRpg,
}: {
  bloom: number;
  hitActive: boolean;
  isRpg: boolean;
}) {
  const gap = Math.round(7 + bloom * 18);
  const color = hitActive ? 'bg-red-400' : isRpg ? 'bg-amber-400' : 'bg-white';

  return (
    <div className="pointer-events-none fixed inset-0 flex items-center justify-center z-10">
      <div className="relative w-16 h-16 flex items-center justify-center">
        <div className={`w-1.5 h-1.5 rounded-full ${hitActive ? 'bg-red-400' : 'bg-amber-300'} shadow`} />
        <div
          className={`absolute w-0.5 h-2.5 ${color} rounded-full`}
          style={{ transform: `translateY(-${gap}px)` }}
        />
        <div
          className={`absolute w-0.5 h-2.5 ${color} rounded-full`}
          style={{ transform: `translateY(${gap}px)` }}
        />
        <div
          className={`absolute h-0.5 w-2.5 ${color} rounded-full`}
          style={{ transform: `translateX(-${gap}px)` }}
        />
        <div
          className={`absolute h-0.5 w-2.5 ${color} rounded-full`}
          style={{ transform: `translateX(${gap}px)` }}
        />
        {hitActive && (
          <div className="absolute w-7 h-7 flex items-center justify-center">
            <div className="absolute w-5 h-0.5 bg-red-500 rotate-45" />
            <div className="absolute w-5 h-0.5 bg-red-500 -rotate-45" />
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * GTA-Style Radial Weapon Wheel Overlay
 */
function WeaponWheelOverlay({
  activeWeapon,
  onSelect,
  onClose,
}: {
  activeWeapon: WeaponId;
  onSelect: (id: WeaponId) => void;
  onClose: () => void;
}) {
  const activeDef = WEAPONS.find((w) => w.id === activeWeapon) ?? WEAPONS[0];
  const radius = 112;

  return (
    <div
      onClick={onClose}
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#06090f]/65"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-[310px] h-[310px] sm:w-[340px] sm:h-[340px] rounded-full bg-[#0c1018]/95 border-2 border-amber-400/35 shadow-2xl flex items-center justify-center"
      >
        <div className="text-center max-w-[140px] px-2">
          <div className="text-[10px] uppercase tracking-[0.2em] text-amber-400 font-semibold">
            Weapon Wheel
          </div>
          <div className="font-display text-base font-bold text-white mt-0.5">
            {activeDef.name}
          </div>
          <p className="text-[10px] text-slate-400 mt-1 leading-snug">{activeDef.description}</p>
        </div>

        {WEAPONS.map((w, i) => {
          const angle = -Math.PI / 2 + (i / WEAPONS.length) * Math.PI * 2;
          const x = Math.cos(angle) * radius;
          const y = Math.sin(angle) * radius;
          const selected = w.id === activeWeapon;

          return (
            <button
              key={w.id}
              onClick={() => onSelect(w.id)}
              style={{ transform: `translate(${x}px, ${y}px)` }}
              className={`absolute w-24 py-2 px-2 rounded-xl border text-center transition-transform hover:scale-105 cursor-pointer ${
                selected
                  ? 'bg-amber-500 border-amber-200 text-slate-950 shadow-xl'
                  : 'bg-[#141a27] border-white/15 text-white hover:border-amber-400/60'
              }`}
            >
              <div className="text-[10px] font-bold opacity-75">[{w.slot}]</div>
              <div className="text-xs font-bold leading-tight truncate">{w.name}</div>
              <div className="text-[9px] opacity-80">DMG {w.damage}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Clean Speedometer + RPM Gauge (shown only while driving)
 */
function SpeedometerGauge({
  speedKmh,
  rpmPct,
  gear,
  nitroPct,
  altitudeM,
  vehicleName,
  isHeli,
}: {
  speedKmh: number;
  rpmPct: number;
  gear: string;
  nitroPct: number;
  altitudeM: number;
  vehicleName: string;
  isHeli: boolean;
}) {
  const r = 46;
  const arcLen = Math.PI * r * 1.35;
  const filled = arcLen * Math.min(1, Math.max(0, rpmPct / 100));
  const rpmColor = rpmPct > 86 ? '#ef4444' : rpmPct > 65 ? '#f59e0b' : '#38bdf8';

  return (
    <div className="pointer-events-auto bg-[#0b0f18]/92 border border-white/14 rounded-2xl p-2.5 shadow-2xl w-[130px] sm:w-[148px] flex flex-col items-center">
      <div className="relative w-[104px] h-[82px] flex items-center justify-center">
        <svg viewBox="0 0 120 100" className="w-full h-full overflow-visible">
          <circle
            cx="60"
            cy="58"
            r={r}
            fill="none"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${arcLen} 400`}
            transform="rotate(148 60 58)"
          />
          <circle
            cx="60"
            cy="58"
            r={r}
            fill="none"
            stroke={rpmColor}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${filled} 400`}
            transform="rotate(148 60 58)"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center pt-2">
          <span className="font-display text-2xl sm:text-3xl font-bold text-white tabular-nums leading-none">
            {speedKmh}
          </span>
          <span className="text-[9px] font-semibold tracking-widest text-slate-400 uppercase mt-0.5">
            KM/H
          </span>
        </div>

        <div className="absolute bottom-0 right-1 px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 font-display text-[10px] font-bold leading-none">
          {gear}
        </div>
      </div>

      <div className="w-full mt-1 space-y-1">
        {isHeli ? (
          <div className="flex items-center justify-between text-[10px] text-sky-300 font-semibold px-0.5">
            <span>ALT</span>
            <span className="tabular-nums">{altitudeM}M</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] font-bold text-amber-400">NOS</span>
            <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-[width] duration-75"
                style={{ width: `${nitroPct}%` }}
              />
            </div>
          </div>
        )}
        <div className="text-[10px] text-slate-300 text-center truncate">{vehicleName}</div>
      </div>
    </div>
  );
}

function VirtualThumbstick({ onChange }: { onChange: (x: number, y: number) => void }) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const maxR = 38;

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy });
    onChange(dx / maxR, -dy / maxR);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onChange(0, 0);
  };

  return (
    <div
      ref={baseRef}
      onPointerDown={(e) => {
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        pointerIdRef.current = e.pointerId;
        updateStick(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        updateStick(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        resetStick();
      }}
      onPointerCancel={resetStick}
      className="relative w-26 h-26 rounded-full bg-[#0c1018]/88 border-2 border-white/20 flex items-center justify-center touch-none select-none shadow-xl"
    >
      <div className="w-9 h-9 rounded-full border border-white/10" />
      <div
        className="absolute w-11 h-11 rounded-full bg-amber-500 border-2 border-amber-200 shadow-lg"
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      />
    </div>
  );
}

/**
 * Custom Geometric SHERU VI Lion Crest Emblem SVG Logo
 */
function SheruLogoEmblem({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="sheruCrestGrad" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="52%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#f43f8e" />
        </linearGradient>
      </defs>
      {/* Art Deco Shield Frame */}
      <path
        d="M32 4L56 14V32C56 46.5 45.2 55.6 32 60C18.8 55.6 8 46.5 8 32V14L32 4Z"
        fill="#0b101d"
        stroke="url(#sheruCrestGrad)"
        strokeWidth="3.2"
      />
      {/* Stylized Golden Lion Crown Spikes */}
      <path
        d="M19 25L23.5 16L32 21.5L40.5 16L45 25L39.5 31H24.5L19 25Z"
        fill="url(#sheruCrestGrad)"
      />
      {/* Bold VI Monogram */}
      <path
        d="M20.5 35H25.2L29.6 46.2L34 35H38.6L31.8 51H27.4L20.5 35Z"
        fill="#ffffff"
      />
      <rect x="40.5" y="35" width="4.4" height="16" rx="1" fill="#22d3ee" />
    </svg>
  );
}

function DockButton({
  active,
  icon,
  activeClass,
  idleColorClass,
  badgeCount = 0,
  label,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  activeClass: string;
  idleColorClass: string;
  badgeCount?: number;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`relative w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center transition-all shrink-0 cursor-pointer active:scale-90 ${
        active
          ? `${activeClass} shadow-lg`
          : `bg-[#141a29] ${idleColorClass} hover:bg-[#1e273d] border border-white/10`
      }`}
    >
      {icon}
      {badgeCount > 0 && (
        <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-pink-500 text-slate-950 font-display text-[10px] font-bold flex items-center justify-center border border-[#0b0f18]">
          {badgeCount}
        </span>
      )}
    </button>
  );
}

function PauseMenuOverlay({
  graphicsQuality,
  cameraSensitivity,
  timeOfDay,
  autoTimeCycle,
  weather,
  customModelName,
  muted,
  radioName,
  zoneName,
  cash,
  onResume,
  onSelectQuality,
  onChangeSensitivity,
  onSetTimeOfDay,
  onToggleAutoTimeCycle,
  onSetWeather,
  onImportGlb,
  onResetGlb,
  onToggleMute,
  onCycleRadio,
  onSave,
  onReset,
  onMainMenu,
}: {
  graphicsQuality: GraphicsQuality;
  cameraSensitivity: number;
  timeOfDay: TimeOfDay;
  autoTimeCycle: boolean;
  weather: WeatherMode;
  customModelName: string | null;
  muted: boolean;
  radioName: string;
  zoneName: string;
  cash: number;
  onResume: () => void;
  onSelectQuality: (q: GraphicsQuality) => void;
  onChangeSensitivity: (val: number) => void;
  onSetTimeOfDay: (mode: TimeOfDay) => void;
  onToggleAutoTimeCycle: () => void;
  onSetWeather: (mode: WeatherMode) => void;
  onImportGlb: (file: File) => void;
  onResetGlb: () => void;
  onToggleMute: () => void;
  onCycleRadio: () => void;
  onSave: () => void;
  onReset: () => void;
  onMainMenu: () => void;
}) {
  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#050811]/88 p-4">
      <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto sheru-scroll rounded-2xl bg-[#0c111e] border border-amber-400/35 shadow-2xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-3">
            <SheruLogoEmblem className="w-10 h-10" />
            <div>
              <h2 className="font-display text-lg font-bold tracking-wide text-white leading-tight">
                PAUSED · SHERU BHAI
              </h2>
              <p className="text-xs text-slate-400">
                {zoneName} · <span className="text-emerald-400 font-semibold">{formatRupees(cash)}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onResume}
            className="p-2 rounded-lg bg-[#161e31] hover:bg-white/15 text-slate-200 cursor-pointer"
            aria-label="Resume Game"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Graphics Settings */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-amber-400" />
              Graphics Quality (LOD &amp; Shadows)
            </span>
            <span className="text-[11px] uppercase font-display text-amber-300">{graphicsQuality}</span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {QUALITY_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                onClick={() => onSelectQuality(opt.id)}
                className={`py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  graphicsQuality === opt.id
                    ? 'bg-amber-400 text-slate-950 shadow-md'
                    : 'bg-[#141b2c] text-slate-300 hover:bg-[#1d2740] border border-white/10'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic Sky & Wet-Road Weather Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="space-y-1.5 p-2.5 rounded-xl bg-[#121827] border border-white/10">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-200">
              <span className="flex items-center gap-1">
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                Time of Day
              </span>
              <button
                onClick={onToggleAutoTimeCycle}
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                  autoTimeCycle ? 'bg-emerald-400 text-slate-950' : 'bg-white/10 text-slate-300'
                }`}
              >
                Auto {autoTimeCycle ? 'ON' : 'OFF'}
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(['day', 'sunset', 'night'] as TimeOfDay[]).map((t) => (
                <button
                  key={t}
                  onClick={() => onSetTimeOfDay(t)}
                  className={`py-1.5 rounded-md text-[11px] font-semibold capitalize cursor-pointer ${
                    timeOfDay === t
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-[#0b101b] text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 p-2.5 rounded-xl bg-[#121827] border border-white/10">
            <div className="text-[11px] font-semibold text-slate-200 flex items-center gap-1">
              <CloudRain className="w-3.5 h-3.5 text-sky-400" />
              Weather &amp; Wet Roads
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'clear', label: 'Clear' },
                  { id: 'mist', label: 'Fog' },
                  { id: 'storm', label: 'Rain' },
                ] as Array<{ id: WeatherMode; label: string }>
              ).map((w) => (
                <button
                  key={w.id}
                  onClick={() => onSetWeather(w.id)}
                  className={`py-1.5 rounded-md text-[11px] font-semibold cursor-pointer ${
                    weather === w.id
                      ? 'bg-sky-400 text-slate-950'
                      : 'bg-[#0b101b] text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Camera Sensitivity + Custom 3D GLB Humanoid Model Import */}
        <div className="space-y-2 p-3 rounded-xl bg-[#121827] border border-white/10">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-200">Touch &amp; Mouse Camera Sensitivity</span>
            <span className="font-display text-amber-300 tabular-nums">{Math.round(cameraSensitivity * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.4}
            max={2.2}
            step={0.05}
            value={cameraSensitivity}
            onChange={(e) => onChangeSensitivity(parseFloat(e.target.value))}
            className="w-full accent-amber-400 cursor-pointer"
          />
          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/10">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">
                {customModelName ? `Active GLB: ${customModelName}` : 'Load Custom 3D Humanoid (.GLB/.GLTF)'}
              </div>
              <div className="text-[10px] text-slate-400 truncate">
                Auto-scales &amp; binds Idle/Walk/Run/Jump skeletal animations
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <label className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Import</span>
                <input
                  type="file"
                  accept=".glb,.gltf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onImportGlb(f);
                    e.currentTarget.value = '';
                  }}
                />
              </label>
              {customModelName && (
                <button
                  onClick={onResetGlb}
                  className="px-2.5 py-1.5 rounded-lg bg-[#1a2236] hover:bg-white/15 text-xs text-slate-200 cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Audio & Save Row */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={onToggleMute}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#141b2c] hover:bg-[#1d2740] border border-white/10 text-xs font-semibold text-white cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            <span>{muted ? 'Audio Muted' : 'Audio Active'}</span>
          </button>
          <button
            onClick={onCycleRadio}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#141b2c] hover:bg-[#1d2740] border border-white/10 text-xs font-semibold text-white cursor-pointer truncate"
          >
            <Radio className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="truncate">{radioName}</span>
          </button>
          <button
            onClick={onSave}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-xs font-semibold text-emerald-200 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Progress</span>
          </button>
          <button
            onClick={onReset}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-400/40 text-xs font-semibold text-red-200 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>New Game</span>
          </button>
        </div>

        {/* Primary Resume + Main Menu */}
        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <button
            onClick={onResume}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-pink-500 hover:brightness-110 text-slate-950 font-display font-bold text-sm cursor-pointer"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            <span>RESUME GAME</span>
          </button>
          <button
            onClick={onMainMenu}
            className="px-4 py-3 rounded-xl bg-[#141b2c] hover:bg-[#1e2942] border border-white/15 text-slate-200 font-semibold text-xs cursor-pointer"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}

export function LoadingOverlay({ progress, stage }: { progress: number; stage: string }) {
  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#070a12] p-6">
      <div className="w-full max-w-md flex flex-col items-center text-center space-y-5">
        <SheruLogoEmblem className="w-20 h-20" />
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            SHERU BHAI
          </h1>
          <p className="font-display text-xs tracking-[0.28em] text-amber-400 uppercase mt-1">
            THE OPEN WORLD
          </p>
        </div>
        <div className="w-full space-y-2">
          <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden border border-white/10">
            <div
              className="h-full bg-gradient-to-r from-amber-400 via-orange-400 to-pink-500 transition-[width] duration-200"
              style={{ width: `${Math.max(10, Math.min(100, progress))}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span className="truncate">{stage}</span>
            <span className="font-display font-bold text-amber-300 tabular-nums">{progress}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TitleOverlay({
  hasSave,
  graphicsQuality,
  muted,
  onSelectQuality,
  onToggleMute,
  onStart,
  onNewGame,
}: {
  hasSave: boolean;
  graphicsQuality: GraphicsQuality;
  muted: boolean;
  onSelectQuality: (q: GraphicsQuality) => void;
  onToggleMute: () => void;
  onStart: () => void;
  onNewGame: () => void;
}) {
  return (
    <div className="fixed inset-0 z-20 flex flex-col items-center justify-between p-5 sm:p-8 pointer-events-none bg-gradient-to-t from-[#060910]/92 via-transparent to-[#060910]/65">
      {/* Top Brand Header */}
      <div className="flex flex-col items-center text-center mt-2 sm:mt-4">
        <SheruLogoEmblem className="w-18 h-18 sm:w-22 sm:h-22 drop-shadow-[0_8px_28px_rgba(245,158,11,0.45)]" />
        <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-white mt-2 drop-shadow-[0_6px_24px_rgba(0,0,0,0.85)]">
          SHERU BHAI
        </h1>
        <div className="font-display text-xs sm:text-sm font-bold tracking-[0.3em] text-amber-300 uppercase mt-1 drop-shadow">
          THE OPEN WORLD
        </div>
      </div>

      {/* Center Play Actions */}
      <div className="pointer-events-auto flex flex-col items-center gap-3">
        <button
          onClick={onStart}
          aria-label={hasSave ? 'Continue Game' : 'Play Sheru Bhai'}
          className="flex items-center gap-3 px-8 py-4 rounded-2xl bg-gradient-to-r from-amber-300 via-amber-400 to-pink-500 hover:brightness-110 text-slate-950 font-display font-bold text-base sm:text-lg tracking-wider shadow-[0_12px_40px_rgba(245,158,11,0.42)] border-2 border-white/80 transition-transform active:scale-95 cursor-pointer"
        >
          <Play className="w-6 h-6 fill-slate-950" />
          <span>{hasSave ? 'CONTINUE STORY' : 'PLAY OPEN WORLD'}</span>
        </button>

        {hasSave && (
          <button
            onClick={onNewGame}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0c111e]/90 hover:bg-[#172036] border border-white/15 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
            <span>Start Fresh New Game</span>
          </button>
        )}
      </div>

      {/* Bottom Compact Graphics & Audio Bar */}
      <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 sm:gap-3 bg-[#0a0e18]/92 border border-white/14 rounded-2xl px-3.5 py-2 shadow-2xl">
        <div className="flex items-center gap-1.5">
          <Sliders className="w-3.5 h-3.5 text-amber-400" />
          {QUALITY_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              onClick={() => onSelectQuality(opt.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                graphicsQuality === opt.id
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-[#141b2c] text-slate-300 hover:bg-white/10'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="w-px h-5 bg-white/15" />

        <button
          onClick={onToggleMute}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#141b2c] hover:bg-white/10 text-[11px] font-semibold text-slate-200 cursor-pointer"
        >
          {muted ? <VolumeX className="w-3.5 h-3.5 text-red-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
          <span>{muted ? 'Muted' : 'Sound'}</span>
        </button>

        <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-slate-400 pl-1">
          <Compass className="w-3.5 h-3.5 text-amber-400" />
          <span>Sheru Nagar · Bazaar Chowk · Gaon Village · Coastal Islands</span>
        </div>
      </div>
    </div>
  );
}
