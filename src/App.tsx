import { useEffect, useRef, useState } from 'react';
import { GameHUD, LoadingOverlay, TitleOverlay } from './components/GameHUD';
import { SheruGameEngine } from './game/engine';
import { createDefaultSave, hasExistingSave } from './game/storage';
import { GameHudSnapshot, getRankTitle } from './game/types';

function createInitialSnapshot(): GameHudSnapshot {
  const def = createDefaultSave();
  return {
    started: false,
    paused: false,
    loadingProgress: 18,
    loadingStage: 'Initializing 3D World & Shaders...',
    graphicsQuality: def.graphicsQuality ?? 'high',
    cash: def.cash,
    respect: def.respect,
    rankTitle: getRankTitle(def.respect),
    health: 100,
    armor: 100,
    stamina: 100,
    vehicleHealth: 100,
    mode: 'foot',
    vehicleName: null,
    speedKmh: 0,
    rpmPct: 0,
    gear: 'N',
    altitudeM: 0,
    nitroPct: 100,
    roarCooldownPct: 100,
    activeWeapon: 'fists',
    recoilBloom: 0,
    hitMarkerTimer: 0,
    cameraMode: 'close',
    radioStation: 'off',
    wantedLevel: 0,
    wantedEvadePct: 0,
    nearbyVehicleName: null,
    nearbyMissionTitle: null,
    nearPayAndSpray: false,
    nearbyInteraction: null,
    nearbyNpcName: null,
    npcDialogue: null,
    isIndoors: false,
    activeMission: null,
    toastText: null,
    toastTone: 'gold',
    playerX: 0,
    playerZ: -70,
    playerHeading: 0,
    markers: [],
    waypoint: null,
    mansionLevel: def.mansionLevel,
    unlockedVehicles: def.unlockedVehicles,
    unlockedOutfits: def.unlockedOutfits,
    activeOutfit: def.activeOutfit,
    hasCrown: def.hasCrown,
    vehiclePaint: def.vehiclePaint,
    underglow: def.underglow,
    rimStyle: def.rimStyle,
    speedUpgradeLevel: def.speedUpgradeLevel,
    handlingUpgradeLevel: def.handlingUpgradeLevel,
    completedMissions: def.completedMissions,
    timeOfDay: def.timeOfDay,
    autoTimeCycle: Boolean(def.autoTimeCycle),
    cameraSensitivity: def.cameraSensitivity ?? 1.0,
    customModelName: null,
    weather: 'clear',
    activeProtagonist: 'sheru',
    focusPct: 100,
    focusActive: false,
    socialFeed: [],
    unreadSocialCount: 0,
    stuntBanner: null,
    muted: false,
    zoneName: 'Sheru Royal Hill Estate',
  };
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SheruGameEngine | null>(null);
  const [hud, setHud] = useState<GameHudSnapshot>(createInitialSnapshot);
  const [existingSave] = useState(() => hasExistingSave());
  const [webglError, setWebglError] = useState<string | null>(null);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    try {
      const engine = new SheruGameEngine(mount, (snapshot) => {
        setHud(snapshot);
      });
      engineRef.current = engine;
      return () => {
        engine.dispose();
        engineRef.current = null;
      };
    } catch (err) {
      setWebglError(
        err instanceof Error ? err.message : 'WebGL could not initialize on this device.',
      );
    }
  }, []);

  return (
    <main className="relative w-screen h-[100dvh] overflow-hidden bg-[#0b0d12]">
      {/* Dedicated isolated WebGL mount container */}
      <div ref={canvasMountRef} className="w-full h-full" />

      {/* Graceful fallback if WebGL is unavailable */}
      {webglError && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-6 bg-[#0b0d12]">
          <div className="max-w-md text-center space-y-3 p-6 rounded-xl bg-[#131824] border border-white/15">
            <h1 className="font-display text-2xl font-bold text-amber-400">
              SHERU BHAI: THE OPEN WORLD
            </h1>
            <p className="text-sm text-slate-300">
              3D WebGL rendering is unavailable in this browser context ({webglError}).
            </p>
          </div>
        </div>
      )}

      {/* Staged Cinematic Loading Screen */}
      {!webglError && hud.loadingProgress < 100 && (
        <LoadingOverlay progress={hud.loadingProgress} stage={hud.loadingStage} />
      )}

      {/* Live 3D Main Menu */}
      {!webglError && hud.loadingProgress >= 100 && !hud.started && (
        <TitleOverlay
          hasSave={existingSave}
          graphicsQuality={hud.graphicsQuality}
          muted={hud.muted}
          onSelectQuality={(q) => engineRef.current?.setGraphicsQuality(q)}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onStart={() => engineRef.current?.startGame()}
          onNewGame={() => engineRef.current?.resetProgress()}
        />
      )}

      {/* Active Gameplay HUD, Pause Menu & Mobile Controls */}
      {!webglError && hud.started && <GameHUD hud={hud} engine={engineRef.current} />}
    </main>
  );
}
