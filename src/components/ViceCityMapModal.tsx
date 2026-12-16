import { useCallback, useEffect, useRef, useState } from 'react';
import { Compass, Crosshair, MapPin, Navigation, Plus, Minus, Trash2, X } from 'lucide-react';
import { MinimapMarker, TeleportZone } from '../game/types';
import { getZoneName } from '../game/world';

interface ViceCityMapModalProps {
  playerX: number;
  playerZ: number;
  playerHeading: number;
  markers: MinimapMarker[];
  waypoint: { x: number; z: number } | null;
  zoneName: string;
  onSetWaypoint: (x: number, z: number) => void;
  onClearWaypoint: () => void;
  onTeleportZone: (zone: TeleportZone) => void;
  onTeleportCoords: (x: number, z: number) => void;
  onClose: () => void;
}

interface MapLocationEntry {
  zone: TeleportZone;
  name: string;
  region: string;
  x: number;
  z: number;
  accent: string;
}

const LEONIDA_LOCATIONS: MapLocationEntry[] = [
  { zone: 'bazaar', name: 'Bazaar Chowk Market', region: 'Indian Spice & Chai Plaza', x: -96, z: 22, accent: '#f97316' },
  { zone: 'petrol_pump', name: 'Sheru Petroleum', region: 'NH-48 Fuel & Nitro Station', x: 94, z: 45, accent: '#fb923c' },
  { zone: 'police_thana', name: 'Sheru Nagar Police Thana', region: 'Central Police HQ', x: 96, z: 22, accent: '#3b82f6' },
  { zone: 'village', name: 'Gaon Village & Farms', region: 'Countryside & Terraces', x: 68, z: -138, accent: '#22c55e' },
  { zone: 'city', name: 'Downtown Sheru Nagar', region: 'Modern Skyline Core', x: 0, z: 32, accent: '#e879f9' },
  { zone: 'mansion', name: 'Sheru Royal Hill Estate', region: 'Hilltop Mansion', x: 0, z: -84, accent: '#f59e0b' },
  { zone: 'airport', name: 'Vice City Intl Airport', region: 'VCIA · West Island', x: -182, z: 64, accent: '#22d3ee' },
  { zone: 'port', name: 'Port ViceCity & Docks', region: 'Venetia · East Island', x: 184, z: 64, accent: '#fbbf24' },
  { zone: 'keys', name: 'Key Vice · Leonida Keys', region: 'Overseas Highway South', x: 0, z: 236, accent: '#f43f8e' },
  { zone: 'grassrivers', name: 'Grassrivers Highlands', region: 'North Hills & Lookout', x: -58, z: -136, accent: '#34d399' },
  { zone: 'ocean_view', name: 'Ocean View Hotel', region: 'Ocean Drive Strip', x: -32, z: 100, accent: '#f43f8e' },
  { zone: 'malibu_club', name: 'Malibu Nightclub', region: 'Vice Point Strip', x: 32, z: 100, accent: '#06b6d4' },
  { zone: 'beach', name: 'Ocean Beach & Pier', region: 'Ferris Wheel & Yacht', x: 0, z: 144, accent: '#fb923c' },
  { zone: 'armory', name: 'Ammu-Nation Armory', region: 'Downtown Gear Shop', x: -20, z: 44, accent: '#ef4444' },
  { zone: 'bank', name: 'El Banco Vault', region: 'Central Financial Hub', x: 26, z: 44, accent: '#f59e0b' },
  { zone: 'garage', name: "Pay 'n' Spray Garage", region: 'Repair & Clear Stars', x: -42, z: 44, accent: '#10b981' },
  { zone: 'helipad', name: 'Estate Helipad', region: 'Chopper Launch Pad', x: -24, z: -84, accent: '#38bdf8' },
];

const MAP_WORLD_CENTER_X = 0;
const MAP_WORLD_CENTER_Z = 54;

export function ViceCityMapModal({
  playerX,
  playerZ,
  playerHeading,
  markers,
  waypoint,
  zoneName,
  onSetWaypoint,
  onClearWaypoint,
  onTeleportZone,
  onTeleportCoords,
  onClose,
}: ViceCityMapModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [zoom, setZoom] = useState(1.0);
  const [panX, setPanX] = useState(MAP_WORLD_CENTER_X);
  const [panZ, setPanZ] = useState(MAP_WORLD_CENTER_Z);
  const [hoverInfo, setHoverInfo] = useState<{ x: number; z: number; zone: string } | null>(null);

  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanZ: number;
    moved: number;
  }>({ active: false, startX: 0, startY: 0, origPanX: 0, origPanZ: 0, moved: 0 });

  const getScale = useCallback((w: number, h: number, z: number) => {
    const base = Math.min(w / 560, h / 490);
    return base * z;
  }, []);

  const screenToWorld = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return { wx: 0, wz: 0 };
      const rect = canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      const scale = getScale(rect.width, rect.height, zoom);
      const wx = panX + (sx - rect.width / 2) / scale;
      const wz = panZ + (sy - rect.height / 2) / scale;
      return { wx, wz };
    },
    [getScale, panX, panZ, zoom],
  );

  // Render high-DPI GTA VI Leonida / Vice City vector map
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const renderMap = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(300, Math.floor(rect.width));
      const h = Math.max(260, Math.floor(rect.height));

      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);

      const scale = getScale(w, h, zoom);
      const cx = w / 2;
      const cy = h / 2;
      const toX = (wx: number) => cx + (wx - panX) * scale;
      const toY = (wz: number) => cy + (wz - panZ) * scale;

      // 1. Deep GTA VI Leonida Caribbean Ocean Background + Bathymetry Grid
      const oceanGrad = ctx.createLinearGradient(0, 0, w, h);
      oceanGrad.addColorStop(0, '#072a40');
      oceanGrad.addColorStop(0.5, '#08415c');
      oceanGrad.addColorStop(1, '#062d42');
      ctx.fillStyle = oceanGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle tactical nautical grid lines
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.06)';
      ctx.lineWidth = 1;
      for (let gx = -320; gx <= 320; gx += 40) {
        const sx = toX(gx);
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, h);
        ctx.stroke();
      }
      for (let gz = -220; gz <= 340; gz += 40) {
        const sy = toY(gz);
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.lineTo(w, sy);
        ctx.stroke();
      }

      // Helper for rounded landmass polygons
      const drawLand = (
        x1: number,
        z1: number,
        x2: number,
        z2: number,
        fill: string,
        shoreStroke: string,
        radiusPx = 10,
      ) => {
        const rx = toX(x1);
        const ry = toY(z1);
        const rw = (x2 - x1) * scale;
        const rh = (z2 - z1) * scale;

        // Shallow turquoise coastal shelf halo
        ctx.save();
        ctx.fillStyle = 'rgba(34, 211, 238, 0.16)';
        ctx.beginPath();
        ctx.roundRect(rx - 7, ry - 7, rw + 14, rh + 14, radiusPx + 5);
        ctx.fill();

        ctx.fillStyle = fill;
        ctx.strokeStyle = shoreStroke;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(rx, ry, rw, rh, radiusPx);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      };

      // 2. FAR NORTH: GRASSRIVERS WETLANDS & LEONIDA HILLS
      drawLand(-165, -172, 165, -118, '#17382b', '#2c6e52', 14);

      // 3. MAIN VICE CITY ISLAND (Starfish Estate + Downtown + Ocean Beach)
      drawLand(-138, -124, 138, 156, '#1f2536', '#42506d', 14);

      // Starfish Island Estate Tropical Green North Half
      ctx.fillStyle = '#184434';
      ctx.beginPath();
      ctx.roundRect(toX(-134), toY(-120), 268 * scale, 98 * scale, 10);
      ctx.fill();

      // Golden Ocean Beach Sand Shoreline
      ctx.fillStyle = '#9c7f52';
      ctx.beginPath();
      ctx.roundRect(toX(-136), toY(138), 272 * scale, 18 * scale, 8);
      ctx.fill();

      // 4. WEST ISLAND: VICE CITY INTERNATIONAL AIRPORT (VCIA)
      drawLand(-242, -54, -158, 134, '#242b3c', '#3d516b', 12);
      // Airport Apron & Runway 09/27
      ctx.fillStyle = '#141924';
      ctx.fillRect(toX(-228), toY(-42), 24 * scale, 162 * scale);
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
      ctx.lineWidth = Math.max(1.2, 2.2 * scale);
      ctx.setLineDash([7 * scale, 6 * scale]);
      ctx.beginPath();
      ctx.moveTo(toX(-216), toY(-36));
      ctx.lineTo(toX(-216), toY(114));
      ctx.stroke();
      ctx.setLineDash([]);
      // Runway labels
      ctx.fillStyle = '#e2e8f0';
      ctx.font = `700 ${Math.max(8, 9 * scale)}px "Chakra Petch", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('09', toX(-216), toY(-24));
      ctx.fillText('27', toX(-216), toY(108));

      // 5. EAST ISLAND: PORT VICECITY & MARINA DOCKS
      drawLand(158, -48, 242, 134, '#252c3b', '#505b73', 10);
      // Shipping Container Yard Blocks
      const yardCols = ['#0284c7', '#e11d48', '#d97706', '#059669'];
      [
        [192, -16, 16, 14],
        [192, 30, 16, 14],
        [192, 80, 16, 14],
        [176, 96, 16, 12],
      ].forEach(([cx1, cz1, cw, ch], idx) => {
        ctx.fillStyle = yardCols[idx % yardCols.length];
        ctx.fillRect(toX(cx1), toY(cz1), cw * scale, ch * scale);
      });

      // 6. FAR SOUTH ISLAND: KEY VICE (LEONIDA KEYS)
      drawLand(-62, 220, 62, 270, '#9e8255', '#d6b67c', 18);
      ctx.fillStyle = '#1b5741';
      ctx.beginPath();
      ctx.roundRect(toX(-50), toY(228), 100 * scale, 32 * scale, 12);
      ctx.fill();

      // 7. BRIDGES & CAUSEWAYS (Glowing Vice Cyan / Pink / Gold)
      const drawHighway = (
        x1: number,
        z1: number,
        x2: number,
        z2: number,
        widthWorld: number,
        color: string,
        borderColor?: string,
      ) => {
        if (borderColor) {
          ctx.strokeStyle = borderColor;
          ctx.lineWidth = Math.max(3, (widthWorld + 3) * scale);
          ctx.lineCap = 'butt';
          ctx.beginPath();
          ctx.moveTo(toX(x1), toY(z1));
          ctx.lineTo(toX(x2), toY(z2));
          ctx.stroke();
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(2, widthWorld * scale);
        ctx.beginPath();
        ctx.moveTo(toX(x1), toY(z1));
        ctx.lineTo(toX(x2), toY(z2));
        ctx.stroke();
      };

      // Main Vice City Boulevard Grid
      [0, 128].forEach((rz) => drawHighway(-90, rz, 90, rz, 10, '#475569'));
      [-64, 64].forEach((rx) => drawHighway(rx, -16, rx, 142, 10, '#475569'));
      drawHighway(0, -84, 0, 148, 11, '#52627a');

      // Cross-Island Expressway + West Airport Bridge + East Venetia Bridge
      drawHighway(-192, 64, 192, 64, 11, '#52627a');
      drawHighway(-164, 64, -128, 64, 11, '#22d3ee', '#0e7490');
      drawHighway(128, 64, 164, 64, 11, '#fbbf24', '#92400e');

      // Iconic Overseas Highway Ocean Bridge (Ocean Beach -> Key Vice Island)
      drawHighway(0, 144, 0, 226, 11, '#f43f8e', '#831843');

      // Beachfront Pier
      drawHighway(26, 154, 26, 190, 5, '#b48a5a');

      // Downtown City Building Footprints (subtle tactical blocks)
      ctx.fillStyle = '#2d374e';
      [
        [-43, 13, 18, 14],
        [25, 13, 18, 14],
        [-41, 91, 18, 18],
        [23, 91, 18, 18],
        [-28, 37, 16, 14],
        [18, 37, 16, 14],
        [-50, 37, 16, 14],
        [-18, -110, 36, 18],
      ].forEach(([bx, bz, bw, bd]) => {
        ctx.fillRect(toX(bx), toY(bz), bw * scale, bd * scale);
      });

      // 8. GTA VI DISTRICT TYPOGRAPHY LABELS
      const drawDistrictLabel = (text: string, sub: string, wx: number, wz: number, color: string) => {
        const lx = toX(wx);
        const ly = toY(wz);
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `800 ${Math.max(9, Math.min(14, 10.5 * zoom))}px "Chakra Petch", sans-serif`;
        ctx.fillStyle = 'rgba(5, 9, 18, 0.86)';
        ctx.fillText(text, lx + 1, ly + 1);
        ctx.fillStyle = color;
        ctx.fillText(text, lx, ly);
        if (zoom >= 0.92 && sub) {
          ctx.font = `600 ${Math.max(7.5, Math.min(10, 8 * zoom))}px "Plus Jakarta Sans", sans-serif`;
          ctx.fillStyle = 'rgba(203, 213, 225, 0.78)';
          ctx.fillText(sub, lx, ly + Math.max(10, 11.5 * zoom));
        }
        ctx.restore();
      };

      drawDistrictLabel('GRASSRIVERS HILLS', 'NORTH LOOKOUT', -64, -145, '#6ee7b7');
      drawDistrictLabel('GAON VILLAGE', 'FARMS & WELL', 68, -142, '#86efac');
      drawDistrictLabel('ROYAL HILL ESTATE', 'SHERU MANSION', 0, -78, '#fcd34d');
      drawDistrictLabel('DOWNTOWN SHERU NAGAR', 'MODERN SKYLINE', 0, 26, '#f8fafc');
      drawDistrictLabel('POLICE THANA', 'CENTRAL HQ', 96, 18, '#60a5fa');
      drawDistrictLabel('SHERU PETROLEUM', 'FUEL & NITRO', 96, 48, '#fb923c');
      drawDistrictLabel('BAZAAR CHOWK', 'INDIAN MARKET', -96, 22, '#fdba74');
      drawDistrictLabel('OCEAN DRIVE', 'HOTELS & CLUBS', 0, 114, '#f9a8d4');
      drawDistrictLabel('VICE CITY INTL', 'AIRPORT · VCIA', -198, -18, '#67e8f9');
      drawDistrictLabel('PORT VICECITY', 'CARGO & MARINA', 200, -16, '#fde047');
      drawDistrictLabel('OVERSEAS HWY', '', 48, 184, '#f472b6');
      drawDistrictLabel('LEONIDA KEYS', 'KEY VICE · LIGHTHOUSE', 0, 248, '#f9a8d4');

      // 9. GPS ROUTE LINE (Dashed GTA VI Neon Magenta line from Player -> Waypoint)
      if (waypoint) {
        ctx.save();
        ctx.strokeStyle = '#f43f8e';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(toX(playerX), toY(playerZ));
        ctx.lineTo(toX(waypoint.x), toY(waypoint.z));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // 10. LIVE MAP BLIPS (Landmarks, Vehicles, Police, Missions)
      const badgeStyles: Record<string, { bg: string; fg: string; text: string }> = {
        mansion: { bg: '#f59e0b', fg: '#111827', text: 'V' },
        helipad: { bg: '#38bdf8', fg: '#082f49', text: 'H' },
        garage: { bg: '#10b981', fg: '#052e16', text: 'G' },
        armory: { bg: '#ef4444', fg: '#ffffff', text: 'A' },
        bank: { bg: '#f59e0b', fg: '#181002', text: 'B' },
        hotel: { bg: '#f43f8e', fg: '#ffffff', text: 'O' },
        club: { bg: '#06b6d4', fg: '#08101c', text: 'M' },
        airport: { bg: '#22d3ee', fg: '#082f49', text: '✈' },
        port: { bg: '#fbbf24', fg: '#1c1917', text: 'P' },
        keys: { bg: '#f43f8e', fg: '#ffffff', text: 'K' },
        grassrivers: { bg: '#34d399', fg: '#052e16', text: 'L' },
        robbery: { bg: '#10b981', fg: '#022c22', text: '$' },
        armored: { bg: '#fbbf24', fg: '#090d18', text: '₹' },
        bazaar: { bg: '#f97316', fg: '#ffffff', text: 'M' },
        thana: { bg: '#2563eb', fg: '#ffffff', text: 'T' },
        village: { bg: '#22c55e', fg: '#052e16', text: 'V' },
        petrol_pump: { bg: '#f97316', fg: '#0f172a', text: 'F' },
      };

      for (const m of markers) {
        const mx = toX(m.x);
        const my = toY(m.z);
        if (m.kind === 'waypoint') continue;

        if (m.kind === 'boat') {
          ctx.fillStyle = '#22d3ee';
          ctx.beginPath();
          ctx.moveTo(mx, my - 6);
          ctx.lineTo(mx + 5.5, my);
          ctx.lineTo(mx, my + 6);
          ctx.lineTo(mx - 5.5, my);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#090d18';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        } else if (m.kind === 'vehicle') {
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(mx - 3, my - 3, 6, 6);
        } else if (m.kind === 'police') {
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(mx, my, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#3b82f6';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (m.kind === 'mission' || m.kind === 'enemy') {
          ctx.fillStyle = m.kind === 'enemy' ? '#ef4444' : '#fbbf24';
          ctx.beginPath();
          ctx.arc(mx, my, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        } else if (m.kind === 'cash') {
          ctx.fillStyle = '#10b981';
          ctx.beginPath();
          ctx.arc(mx, my, 2.6, 0, Math.PI * 2);
          ctx.fill();
        } else if (badgeStyles[m.kind]) {
          const st = badgeStyles[m.kind];
          ctx.fillStyle = st.bg;
          ctx.beginPath();
          ctx.arc(mx, my, 8.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#090d18';
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.fillStyle = st.fg;
          ctx.font = 'bold 9.5px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(st.text, mx, my + 0.5);
        }
      }

      // 11. GTA VI NEON MAGENTA GPS WAYPOINT TARGET PIN
      if (waypoint) {
        const wx = toX(waypoint.x);
        const wy = toY(waypoint.z);
        ctx.strokeStyle = '#f43f8e';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(wx, wy, 12, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#f43f8e';
        ctx.beginPath();
        ctx.arc(wx, wy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // 12. PLAYER DIRECTIONAL CHEVRON
      const px = toX(playerX);
      const py = toY(playerZ);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-playerHeading + Math.PI);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#090d18';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(7, 7);
      ctx.lineTo(0, 3.2);
      ctx.lineTo(-7, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    };

    renderMap();
    const ro = new ResizeObserver(renderMap);
    ro.observe(container);
    return () => ro.disconnect();
  }, [getScale, markers, panX, panZ, playerHeading, playerX, playerZ, waypoint, zoom]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: panX,
      origPanZ: panZ,
      moved: 0,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { wx, wz } = screenToWorld(e.clientX, e.clientY);
    setHoverInfo({ x: Math.round(wx), z: Math.round(wz), zone: getZoneName(wx, wz) });

    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    dragRef.current.moved = Math.hypot(dx, dy);

    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const scale = getScale(rect.width, rect.height, zoom);
    setPanX(Math.max(-220, Math.min(220, dragRef.current.origPanX - dx / scale)));
    setPanZ(Math.max(-140, Math.min(250, dragRef.current.origPanZ - dy / scale)));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasClick = dragRef.current.active && dragRef.current.moved < 6;
    dragRef.current.active = false;
    if (wasClick) {
      const { wx, wz } = screenToWorld(e.clientX, e.clientY);
      onSetWaypoint(wx, wz);
    }
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { wx, wz } = screenToWorld(e.clientX, e.clientY);
    onTeleportCoords(wx, wz);
    onClose();
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    setZoom((prev) => Math.max(0.75, Math.min(2.6, prev * (e.deltaY > 0 ? 0.9 : 1.12))));
  };

  const waypointDist = waypoint ? Math.round(Math.hypot(waypoint.x - playerX, waypoint.z - playerZ)) : null;

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#050811]/92 p-2 sm:p-5">
      <div className="w-full max-w-6xl h-[92dvh] sm:h-[86dvh] bg-[#0a0f1c] border border-pink-500/35 rounded-xl shadow-2xl flex flex-col overflow-hidden">
        {/* Top Header Bar */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#0f1628] border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <Compass className="w-5 h-5 text-pink-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-lg font-bold tracking-wide text-white truncate">
                SHERU BHAI: THE OPEN WORLD · INTERACTIVE MAP
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                Click map to drop GPS Waypoint · Double-click anywhere to Fast Travel · Scroll to zoom
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {waypoint && (
              <>
                <button
                  onClick={() => {
                    onTeleportCoords(waypoint.x, waypoint.z);
                    onClose();
                  }}
                  className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pink-500 hover:bg-pink-400 text-slate-950 font-bold text-xs whitespace-nowrap cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Travel to Pin ({waypointDist}m)</span>
                </button>
                <button
                  onClick={onClearWaypoint}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1a2236] hover:bg-red-500/20 border border-white/15 text-slate-200 text-xs whitespace-nowrap cursor-pointer"
                  title="Clear GPS Waypoint"
                >
                  <Trash2 className="w-3.5 h-3.5 text-pink-400" />
                  <span className="hidden sm:inline">Clear Pin</span>
                </button>
              </>
            )}
            <button
              onClick={onClose}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1a2236] hover:bg-[#25304a] border border-white/15 text-white text-xs font-semibold cursor-pointer"
              aria-label="Close Map"
            >
              <X className="w-4 h-4" />
              <span>M / Esc</span>
            </button>
          </div>
        </div>

        {/* Main Body: Interactive Map Canvas + Right Fast Travel Sidebar */}
        <div className="flex-1 flex flex-col lg:flex-row min-h-0">
          {/* Interactive Map Canvas */}
          <div ref={containerRef} className="relative flex-1 min-h-[260px] bg-[#072a40] overflow-hidden">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onDoubleClick={handleDoubleClick}
              onWheel={handleWheel}
              className="block w-full h-full cursor-crosshair touch-none"
            />

            {/* Floating Map Zoom + Recenter Controls */}
            <div className="absolute right-3 top-3 flex flex-col gap-1.5">
              <button
                onClick={() => setZoom((z) => Math.min(2.6, z * 1.25))}
                className="w-9 h-9 rounded-lg bg-[#0d1322]/95 hover:bg-[#19233b] border border-white/15 text-white flex items-center justify-center cursor-pointer"
                title="Zoom In"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                onClick={() => setZoom((z) => Math.max(0.75, z * 0.8))}
                className="w-9 h-9 rounded-lg bg-[#0d1322]/95 hover:bg-[#19233b] border border-white/15 text-white flex items-center justify-center cursor-pointer"
                title="Zoom Out"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setPanX(playerX);
                  setPanZ(playerZ);
                  setZoom(1.45);
                }}
                className="w-9 h-9 rounded-lg bg-[#0d1322]/95 hover:bg-[#19233b] border border-cyan-400/40 text-cyan-300 flex items-center justify-center cursor-pointer"
                title="Center on Player"
              >
                <Crosshair className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setPanX(MAP_WORLD_CENTER_X);
                  setPanZ(MAP_WORLD_CENTER_Z);
                  setZoom(1.0);
                }}
                className="w-9 h-9 rounded-lg bg-[#0d1322]/95 hover:bg-[#19233b] border border-pink-400/40 text-pink-300 text-[10px] font-bold flex items-center justify-center cursor-pointer"
                title="Full Leonida Overview"
              >
                ALL
              </button>
            </div>

            {/* Bottom-Left Live Cursor Coordinates & Current Zone Readout */}
            <div className="absolute left-3 bottom-3 px-3 py-1.5 rounded-lg bg-[#0a0f1c]/95 border border-white/15 text-xs text-slate-200 flex items-center gap-3">
              <span className="font-semibold text-cyan-300">
                {hoverInfo ? hoverInfo.zone : zoneName}
              </span>
              {hoverInfo && (
                <span className="text-slate-400 tabular-nums text-[11px]">
                  X:{hoverInfo.x} Z:{hoverInfo.z}
                </span>
              )}
            </div>
          </div>

          {/* Right Sidebar: GTA VI Leonida Fast Travel & GPS Destinations */}
          <div className="w-full lg:w-[300px] h-[34vh] lg:h-auto bg-[#0d1322] border-t lg:border-t-0 lg:border-l border-white/10 flex flex-col shrink-0">
            <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between">
              <span className="font-display text-xs font-bold tracking-wider uppercase text-pink-400">
                Leonida Destinations ({LEONIDA_LOCATIONS.length})
              </span>
              <span className="text-[11px] text-slate-400">GPS / Fast Travel</span>
            </div>

            <div className="flex-1 overflow-y-auto sheru-scroll p-2.5 space-y-1.5">
              {LEONIDA_LOCATIONS.map((loc) => {
                const dist = Math.round(Math.hypot(loc.x - playerX, loc.z - playerZ));
                return (
                  <div
                    key={loc.zone}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#141c2f] border border-white/8 hover:border-white/20 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: loc.accent }}
                        />
                        <span className="text-xs font-semibold text-white truncate">{loc.name}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400 truncate">
                        {loc.region} · <span className="tabular-nums text-slate-300">{dist}m</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => {
                          onSetWaypoint(loc.x, loc.z);
                          setPanX(loc.x);
                          setPanZ(loc.z);
                        }}
                        className="p-1.5 rounded-md bg-[#1d2842] hover:bg-pink-500/25 border border-pink-400/30 text-pink-300 cursor-pointer"
                        title={`Set GPS Waypoint to ${loc.name}`}
                      >
                        <MapPin className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          onTeleportZone(loc.zone);
                          onClose();
                        }}
                        className="px-2.5 py-1.5 rounded-md bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-[11px] whitespace-nowrap cursor-pointer"
                      >
                        Go
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
