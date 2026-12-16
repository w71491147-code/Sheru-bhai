import { useEffect, useRef } from 'react';
import { MinimapMarker } from '../game/types';

interface MinimapProps {
  playerX: number;
  playerZ: number;
  playerHeading: number;
  markers: MinimapMarker[];
  waypoint: { x: number; z: number } | null;
  zoneName: string;
  health: number;
  armor: number;
  stamina: number;
  vehicleHealth: number;
  nitroPct: number;
  inVehicle: boolean;
  onOpenMap: () => void;
}

export function Minimap({
  playerX,
  playerZ,
  playerHeading,
  markers,
  waypoint,
  zoneName,
  health,
  armor,
  stamina,
  vehicleHealth,
  nitroPct,
  inVehicle,
  onOpenMap,
}: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 148;
    const radius = size / 2;
    const scale = 0.36;
    const cx = radius;
    const cy = radius;
    const flashBlue = Math.floor(Date.now() / 220) % 2 === 0;

    ctx.clearRect(0, 0, size, size);

    // Circular GTA radar clip mask
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 2, 0, Math.PI * 2);
    ctx.clip();

    // Base radar fill (Vice City turquoise bay water)
    ctx.fillStyle = '#074e68';
    ctx.fillRect(0, 0, size, size);

    const toMapX = (wx: number) => cx + (wx - playerX) * scale;
    const toMapY = (wz: number) => cy + (wz - playerZ) * scale;

    // Grassrivers Far North Highlands
    ctx.fillStyle = '#173c2d';
    ctx.fillRect(toMapX(-165), toMapY(-172), 330 * scale, 54 * scale);

    // Main Vice City Island Landmass
    ctx.fillStyle = '#1b2030';
    ctx.fillRect(toMapX(-138), toMapY(-124), 276 * scale, 266 * scale);

    // Starfish Island Estate Green Zone
    ctx.fillStyle = '#144c3a';
    ctx.fillRect(toMapX(-136), toMapY(-124), 272 * scale, 100 * scale);

    // Golden Ocean Beach Sand Strip
    ctx.fillStyle = '#9b7f50';
    ctx.fillRect(toMapX(-138), toMapY(138), 276 * scale, 18 * scale);

    // West Island: Vice City International Airport (VCIA)
    ctx.fillStyle = '#232a3b';
    ctx.fillRect(toMapX(-242), toMapY(-54), 84 * scale, 188 * scale);
    ctx.fillStyle = '#121620';
    ctx.fillRect(toMapX(-228), toMapY(-42), 24 * scale, 162 * scale);

    // East Island: Port ViceCity & Docks
    ctx.fillStyle = '#242b3a';
    ctx.fillRect(toMapX(158), toMapY(-48), 84 * scale, 182 * scale);

    // Far South Island: Key Vice (Leonida Keys)
    ctx.fillStyle = '#9b7f50';
    ctx.fillRect(toMapX(-62), toMapY(220), 124 * scale, 50 * scale);
    ctx.fillStyle = '#18523d';
    ctx.fillRect(toMapX(-50), toMapY(228), 100 * scale, 32 * scale);

    // Vice City Boulevard & GTA VI Bridge Road Network
    ctx.strokeStyle = '#52607a';
    ctx.lineWidth = 4.5;
    [0, 128].forEach((rz) => {
      const y = toMapY(rz);
      ctx.beginPath();
      ctx.moveTo(toMapX(-90), y);
      ctx.lineTo(toMapX(90), y);
      ctx.stroke();
    });
    // Cross-Island Expressway + Bridges
    ctx.beginPath();
    ctx.moveTo(toMapX(-192), toMapY(64));
    ctx.lineTo(toMapX(192), toMapY(64));
    ctx.stroke();

    // West Airport Bridge Cyan Accent & East Port Bridge Gold Accent
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(toMapX(-164), toMapY(64));
    ctx.lineTo(toMapX(-128), toMapY(64));
    ctx.stroke();

    ctx.strokeStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(toMapX(128), toMapY(64));
    ctx.lineTo(toMapX(164), toMapY(64));
    ctx.stroke();

    // North-South Avenues
    ctx.strokeStyle = '#52607a';
    [-64, 0, 64].forEach((rx) => {
      const x = toMapX(rx);
      ctx.beginPath();
      ctx.moveTo(x, toMapY(-16));
      ctx.lineTo(x, toMapY(144));
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.moveTo(toMapX(0), toMapY(-78));
    ctx.lineTo(toMapX(0), toMapY(0));
    ctx.stroke();

    // Overseas Highway Ocean Bridge (Magenta)
    ctx.strokeStyle = '#f43f8e';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(toMapX(0), toMapY(144));
    ctx.lineTo(toMapX(0), toMapY(226));
    ctx.stroke();

    // Starfish Estate Mansion Block
    ctx.fillStyle = '#f43f8e';
    ctx.fillRect(toMapX(-18), toMapY(-112), 36 * scale, 18 * scale);

    // Dashed GPS Route Line when Waypoint is active
    if (waypoint) {
      ctx.save();
      ctx.strokeStyle = '#f43f8e';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(toMapX(waypoint.x), toMapY(waypoint.z));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Radar sweep ring
    ctx.strokeStyle = 'rgba(34,211,238,0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.48, 0, Math.PI * 2);
    ctx.stroke();

    // Markers (clamped smoothly to circular rim for mission/enemy/police/waypoint)
    const maxR = radius - 9;
    for (const m of markers) {
      const mx = toMapX(m.x);
      const my = toMapY(m.z);
      const dist = Math.hypot(mx - cx, my - cy);

      if (dist > maxR) {
        if (
          m.kind === 'mission' ||
          m.kind === 'enemy' ||
          m.kind === 'police' ||
          m.kind === 'waypoint' ||
          m.kind === 'armored'
        ) {
          const ang = Math.atan2(my - cy, mx - cx);
          const ex = cx + Math.cos(ang) * maxR;
          const ey = cy + Math.sin(ang) * maxR;
          ctx.fillStyle =
            m.kind === 'waypoint'
              ? '#f43f8e'
              : m.kind === 'enemy'
                ? '#ef4444'
                : m.kind === 'police'
                  ? flashBlue
                    ? '#3b82f6'
                    : '#ef4444'
                  : '#fbbf24';
          ctx.beginPath();
          ctx.arc(ex, ey, m.kind === 'waypoint' || m.kind === 'armored' ? 4.8 : 4.0, 0, Math.PI * 2);
          ctx.fill();
          if (m.kind === 'waypoint' || m.kind === 'armored') {
            ctx.strokeStyle = m.kind === 'armored' ? '#090d18' : '#ffffff';
            ctx.lineWidth = 1.4;
            ctx.stroke();
          }
        }
        continue;
      }

      if (m.kind === 'waypoint') {
        ctx.fillStyle = '#f43f8e';
        ctx.beginPath();
        ctx.arc(mx, my, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else if (m.kind === 'mission') {
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(mx, my, 4.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else if (m.kind === 'police') {
        ctx.fillStyle = flashBlue ? '#3b82f6' : '#ef4444';
        ctx.beginPath();
        ctx.arc(mx, my, 4.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else if (m.kind === 'enemy') {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(mx, my, 3.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (
        m.kind === 'garage' ||
        m.kind === 'armory' ||
        m.kind === 'bank' ||
        m.kind === 'hotel' ||
        m.kind === 'club' ||
        m.kind === 'airport' ||
        m.kind === 'port' ||
        m.kind === 'keys' ||
        m.kind === 'grassrivers' ||
        m.kind === 'robbery' ||
        m.kind === 'armored' ||
        m.kind === 'bazaar' ||
        m.kind === 'thana' ||
        m.kind === 'village' ||
        m.kind === 'petrol_pump'
      ) {
        const styleMap: Record<string, [string, string, string]> = {
          garage: ['#10b981', '#052e16', 'G'],
          armory: ['#ef4444', '#ffffff', 'A'],
          bank: ['#f59e0b', '#181002', 'B'],
          hotel: ['#f43f8e', '#ffffff', 'O'],
          club: ['#06b6d4', '#08101c', 'M'],
          airport: ['#22d3ee', '#082f49', '✈'],
          port: ['#fbbf24', '#1c1917', 'P'],
          keys: ['#f43f8e', '#ffffff', 'K'],
          grassrivers: ['#34d399', '#052e16', 'L'],
          robbery: ['#10b981', '#022c22', '$'],
          armored: ['#fbbf24', '#090d18', '₹'],
          bazaar: ['#f97316', '#ffffff', 'M'],
          thana: ['#2563eb', '#ffffff', 'T'],
          village: ['#22c55e', '#052e16', 'V'],
          petrol_pump: ['#f97316', '#0f172a', 'F'],
        };
        const [bg, fg, ch] = styleMap[m.kind];
        ctx.fillStyle = bg;
        ctx.fillRect(mx - 4.8, my - 4.8, 9.6, 9.6);
        if (m.kind === 'armored') {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(mx - 4.8, my - 4.8, 9.6, 9.6);
        }
        ctx.fillStyle = fg;
        ctx.font = 'bold 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ch, mx, my + 0.5);
      } else if (m.kind === 'boat') {
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.moveTo(mx, my - 4.2);
        ctx.lineTo(mx + 3.8, my);
        ctx.lineTo(mx, my + 4.2);
        ctx.lineTo(mx - 3.8, my);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#082f49';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else if (m.kind === 'vehicle') {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(mx - 2.6, my - 2.6, 5.2, 5.2);
      } else if (m.kind === 'cash') {
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(mx, my, 2.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (m.kind === 'helipad') {
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(mx, my, 4.6, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Player directional chevron
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-playerHeading + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 5.2);
    ctx.lineTo(0, 2.4);
    ctx.lineTo(-5, 5.2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();

    // Crisp outer GTA radar bezel ring
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 2, 0, Math.PI * 2);
    ctx.stroke();
  }, [playerX, playerZ, playerHeading, markers, waypoint]);

  const wpDist = waypoint ? Math.round(Math.hypot(waypoint.x - playerX, waypoint.z - playerZ)) : null;

  return (
    <div className="pointer-events-auto flex flex-col items-center select-none">
      {/* Clickable Circular GTA VI Radar -> Opens Full Interactive Vice City / Leonida Map */}
      <button
        onClick={onOpenMap}
        title="Open Vice City · Leonida Map (M)"
        className="group relative rounded-full bg-[#0a0f18] p-1 shadow-2xl border border-white/18 hover:border-pink-400/75 transition-colors cursor-pointer"
      >
        <canvas
          ref={canvasRef}
          width={148}
          height={148}
          className="block rounded-full w-[112px] h-[112px] sm:w-[144px] sm:h-[144px]"
        />
        {/* North compass badge on top rim */}
        <div className="absolute -top-2 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#0c1018] border border-white/25 text-[9px] font-bold text-amber-300 leading-none">
          N
        </div>
        {/* Waypoint distance badge only when GPS pin is active */}
        {wpDist !== null && (
          <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#0c1018] border border-pink-400/55 text-[8px] font-bold text-pink-300 leading-none whitespace-nowrap tabular-nums">
            {wpDist}m
          </div>
        )}
      </button>

      {/* Health (Emerald) + Armor (Sky) + Stamina (Lime) + Vehicle/NOS (Amber) */}
      <div className="mt-2 w-[116px] sm:w-[148px] bg-[#0c1018]/92 border border-white/12 rounded-md p-1.5 space-y-1 shadow-lg">
        <div className="grid grid-cols-4 gap-1">
          {/* Health Bar */}
          <div className="h-1.5 bg-white/10 rounded-sm overflow-hidden" title={`Health ${health}%`}>
            <div
              className={`h-full transition-[width] duration-100 ${
                health > 35 ? 'bg-emerald-400' : 'bg-red-500'
              }`}
              style={{ width: `${Math.max(0, Math.min(100, health))}%` }}
            />
          </div>
          {/* Kevlar Body Armor Bar */}
          <div className="h-1.5 bg-white/10 rounded-sm overflow-hidden" title={`Armor ${armor}%`}>
            <div
              className="h-full bg-sky-400 transition-[width] duration-100"
              style={{ width: `${Math.max(0, Math.min(100, armor))}%` }}
            />
          </div>
          {/* Stamina Bar */}
          <div className="h-1.5 bg-white/10 rounded-sm overflow-hidden" title={`Stamina ${stamina}%`}>
            <div
              className={`h-full transition-[width] duration-100 ${
                stamina > 25 ? 'bg-lime-400' : 'bg-yellow-500'
              }`}
              style={{ width: `${Math.max(0, Math.min(100, stamina))}%` }}
            />
          </div>
          {/* Vehicle Health or Nitro Bar */}
          <div
            className="h-1.5 bg-white/10 rounded-sm overflow-hidden"
            title={inVehicle ? `Vehicle HP ${vehicleHealth}%` : `Nitro ${nitroPct}%`}
          >
            <div
              className={`h-full transition-[width] duration-100 ${
                inVehicle
                  ? vehicleHealth > 40
                    ? 'bg-amber-400'
                    : 'bg-orange-500'
                  : 'bg-amber-400'
              }`}
              style={{ width: `${Math.max(0, Math.min(100, inVehicle ? vehicleHealth : nitroPct))}%` }}
            />
          </div>
        </div>
        <div className="text-[9px] sm:text-[10px] text-slate-300 text-center truncate leading-tight font-medium">
          {zoneName}
        </div>
      </div>
    </div>
  );
}
