import { useState } from 'react';
import {
  Anchor,
  Car,
  CloudFog,
  CloudLightning,
  Heart,
  Eye,
  Navigation,
  Phone,
  Shield,
  ShieldAlert,
  Sparkles,
  Sun,
  Truck,
  X,
} from 'lucide-react';
import { formatRupees, SocialPost, TimeOfDay, WeatherMode } from '../game/types';

interface LeonidaPhoneModalProps {
  zoneName: string;
  cash: number;
  armor: number;
  wantedLevel: number;
  weather: WeatherMode;
  timeOfDay: TimeOfDay;
  socialFeed: SocialPost[];
  onClaimPost: (postId: string) => void;
  onSetWeather: (mode: WeatherMode) => void;
  onSetTimeOfDay: (mode: TimeOfDay) => void;
  onBribePolice: () => void;
  onBuyBodyArmor: () => void;
  onTrackArmoredTruck: () => void;
  onLaunchRobberyGPS: () => void;
  onSummonVehicle: (vehicleId: string) => void;
  onClose: () => void;
}

type PhoneTab = 'gram' | 'weather' | 'contacts';

export function LeonidaPhoneModal({
  zoneName,
  cash,
  armor,
  wantedLevel,
  weather,
  timeOfDay,
  socialFeed,
  onClaimPost,
  onSetWeather,
  onSetTimeOfDay,
  onBribePolice,
  onBuyBodyArmor,
  onTrackArmoredTruck,
  onLaunchRobberyGPS,
  onSummonVehicle,
  onClose,
}: LeonidaPhoneModalProps) {
  const [tab, setTab] = useState<PhoneTab>('gram');

  const weatherOptions: Array<{
    id: WeatherMode;
    title: string;
    subtitle: string;
    accent: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'clear',
      title: 'Sunny Leonida Skies',
      subtitle: 'Crisp Vice tropical visibility, dry asphalt & golden coast reflections.',
      accent: 'border-amber-400/60 bg-amber-500/15 text-amber-200',
      icon: <Sun className="w-5 h-5 text-amber-400 shrink-0" />,
    },
    {
      id: 'mist',
      title: 'Vice Neon Mist',
      subtitle: 'Humid coastal haze amplifying pink & cyan Art Deco neon skyline.',
      accent: 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200',
      icon: <CloudFog className="w-5 h-5 text-cyan-300 shrink-0" />,
    },
    {
      id: 'storm',
      title: 'Tropical Hurricane Storm',
      subtitle: 'Heavy 3D Leonida rain streaks, wet reflective roads & sky lightning flashes.',
      accent: 'border-pink-400/60 bg-pink-500/15 text-pink-200',
      icon: <CloudLightning className="w-5 h-5 text-pink-400 shrink-0" />,
    },
  ];

  const quickDelivery = [
    { id: 'vice_speedboat', label: 'Squalo 420 Boat', tag: 'Watercraft' },
    { id: 'leonida_airboat', label: 'Swamp Airboat', tag: 'Watercraft' },
    { id: 'vice_infernus', label: "Infernus '86", tag: 'Supercar' },
    { id: 'sheru_chopper', label: 'Vice Chopper', tag: 'Air' },
  ];

  return (
    <div className="pointer-events-auto fixed right-3 sm:right-5 bottom-16 sm:bottom-20 z-30 w-[308px] sm:w-[344px] h-[500px] max-h-[76dvh] rounded-[26px] bg-[#0a0f1d] border-2 border-pink-500/45 shadow-2xl flex flex-col overflow-hidden select-none">
      {/* Smartphone Top Notch & Status Header */}
      <div className="px-4 pt-3 pb-2.5 bg-[#10172b] border-b border-white/10 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="font-display text-xs font-bold tracking-[0.14em] text-pink-400 uppercase">
              LEONIDA OS · VI
            </div>
            <div className="text-[11px] text-slate-300 truncate">{zoneName}</div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-display text-xs font-bold text-emerald-400 tabular-nums">
              {formatRupees(cash)}
            </span>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-[#1b243b] hover:bg-[#273452] border border-white/15 text-slate-200 cursor-pointer"
              aria-label="Close Smartphone"
              title="Close Phone (U / Esc)"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 3 Segmented Smartphone App Tabs */}
        <div className="mt-2.5 grid grid-cols-3 gap-1.5 bg-[#080c17] p-1 rounded-xl border border-white/10">
          <button
            onClick={() => setTab('gram')}
            className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'gram'
                ? 'bg-pink-500 text-slate-950'
                : 'text-slate-300 hover:bg-white/8 hover:text-white'
            }`}
          >
            Leonida Gram
          </button>
          <button
            onClick={() => setTab('weather')}
            className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'weather'
                ? 'bg-cyan-400 text-slate-950'
                : 'text-slate-300 hover:bg-white/8 hover:text-white'
            }`}
          >
            Weather
          </button>
          <button
            onClick={() => setTab('contacts')}
            className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'contacts'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:bg-white/8 hover:text-white'
            }`}
          >
            Contacts
          </button>
        </div>
      </div>

      {/* Smartphone Scrollable App Body */}
      <div className="flex-1 overflow-y-auto sheru-scroll p-3 space-y-2.5">
        {tab === 'gram' && (
          <>
            <div className="flex items-center justify-between text-[11px] text-slate-400 px-0.5">
              <span>Live Vice City Viral Feed</span>
              <span className="text-pink-300 font-semibold">{socialFeed.length} Clips</span>
            </div>

            {socialFeed.map((post) => (
              <div
                key={post.id}
                className="rounded-xl bg-[#131b2e] border border-white/10 overflow-hidden"
              >
                <div
                  className="h-1.5 w-full"
                  style={{ backgroundColor: post.accent }}
                />
                <div className="p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white truncate">{post.handle}</span>
                    <span className="text-[10px] text-slate-400 truncate">{post.location}</span>
                  </div>

                  <p className="text-xs text-slate-200 leading-relaxed">{post.caption}</p>

                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="font-semibold text-cyan-300">{post.hashtag}</span>
                    <div className="flex items-center gap-2.5 tabular-nums">
                      <span className="flex items-center gap-1">
                        <Eye className="w-3 h-3 text-slate-400" />
                        {post.views}
                      </span>
                      <span className="flex items-center gap-1">
                        <Heart className="w-3 h-3 text-pink-400" />
                        {post.likes}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => onClaimPost(post.id)}
                    disabled={post.claimed}
                    className={`w-full py-1.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      post.claimed
                        ? 'bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 cursor-default'
                        : 'bg-pink-500 hover:bg-pink-400 text-slate-950'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {post.claimed
                        ? 'Viral Payout Claimed'
                        : `Claim Viral Payout (${formatRupees(post.rewardCash)})`}
                    </span>
                  </button>
                </div>
              </div>
            ))}
          </>
        )}

        {tab === 'weather' && (
          <div className="space-y-3">
            <div>
              <div className="text-[11px] font-semibold text-slate-300 mb-1.5 px-0.5">
                Time of Day
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'sunset', label: 'Sunset' },
                    { id: 'day', label: 'Day' },
                    { id: 'night', label: 'Night' },
                  ] as Array<{ id: TimeOfDay; label: string }>
                ).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => onSetTimeOfDay(t.id)}
                    className={`py-2 px-2 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                      timeOfDay === t.id
                        ? 'bg-amber-400 border-amber-200 text-slate-950'
                        : 'bg-[#131b2e] border-white/10 text-slate-200 hover:border-white/25'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-slate-300 px-0.5">
                Leonida Weather
              </div>
              {weatherOptions.map((opt) => {
                const active = weather === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => onSetWeather(opt.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors flex items-start gap-3 cursor-pointer ${
                      active
                        ? opt.accent
                        : 'bg-[#131b2e] border-white/10 hover:border-white/25 text-slate-200'
                    }`}
                  >
                    <div className="mt-0.5">{opt.icon}</div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">{opt.title}</span>
                        {active && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-slate-300 leading-snug">{opt.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'contacts' && (
          <div className="space-y-2.5">
            {/* Contact 1: Vice PD Fixer Bribe */}
            <div className="p-3 rounded-xl bg-[#131b2e] border border-white/10 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-white">Vice PD Fixer</div>
                    <div className="text-[11px] text-slate-400">
                      {wantedLevel > 0
                        ? `Active ${wantedLevel}-Star Pursuit — Clear instantly`
                        : 'No active police pursuit right now'}
                    </div>
                  </div>
                </div>
              </div>
              <button
                onClick={onBribePolice}
                disabled={wantedLevel === 0}
                className={`w-full py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                  wantedLevel > 0
                    ? 'bg-red-500 hover:bg-red-400 text-white'
                    : 'bg-white/8 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Call Fixer · Bribe PD ({formatRupees(25000)})</span>
              </button>
            </div>

            {/* Contact 1b: Securicor Armored Cash Truck Heist GPS */}
            <div className="p-3 rounded-xl bg-[#131b2e] border border-amber-400/25 space-y-2">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-amber-400 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-white">Armored Cash Truck Heist</div>
                  <div className="text-[11px] text-slate-400">
                    Track roaming Securicor convoy · Blast doors for ₹1,00,000+
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  onTrackArmoredTruck();
                  onClose();
                }}
                className="w-full py-2 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Truck className="w-3.5 h-3.5" />
                <span>Lock GPS on Armored Convoy</span>
              </button>
            </div>

            {/* Contact 1c: Heavy Kevlar Body Armor Drop */}
            <div className="p-3 rounded-xl bg-[#131b2e] border border-sky-400/25 space-y-2">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-sky-400 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-white">Heavy Kevlar Body Armor</div>
                  <div className="text-[11px] text-slate-400">
                    Current Armor: {armor}% · Instant 100% tactical drop
                  </div>
                </div>
              </div>
              <button
                onClick={onBuyBodyArmor}
                disabled={armor >= 99}
                className={`w-full py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                  armor < 99
                    ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                    : 'bg-white/8 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>{armor >= 99 ? 'Armor Full (100%)' : `Equip Kevlar (${formatRupees(15000)})`}</span>
              </button>
            </div>

            {/* Contact 2: Bonnie & Clyde Robbery GPS */}
            <div className="p-3 rounded-xl bg-[#131b2e] border border-white/10 space-y-2">
              <div className="flex items-center gap-2">
                <Navigation className="w-4 h-4 text-emerald-400 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-white">Hold-Up Crew GPS</div>
                  <div className="text-[11px] text-slate-400">
                    Pin Uncle Jack&apos;s Liquor or Hank&apos;s Waffles Diner (+35% cash as Lucia)
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  onLaunchRobberyGPS();
                  onClose();
                }}
                className="w-full py-2 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Set GPS to Nearest Hold-Up</span>
              </button>
            </div>

            {/* Contact 3: Marina & Exotic Mechanic Delivery */}
            <div className="p-3 rounded-xl bg-[#131b2e] border border-white/10 space-y-2">
              <div className="flex items-center gap-2">
                <Anchor className="w-4 h-4 text-cyan-400 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-white">Leonida Mechanic Delivery</div>
                  <div className="text-[11px] text-slate-400">
                    Deliver watercraft, supercars &amp; choppers nearby
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {quickDelivery.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => {
                      onSummonVehicle(v.id);
                      onClose();
                    }}
                    className="p-2 rounded-lg bg-[#1b253d] hover:bg-cyan-500/20 border border-white/10 hover:border-cyan-400/50 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-1 text-[11px] font-bold text-white truncate">
                      {v.tag === 'Watercraft' ? (
                        <Anchor className="w-3 h-3 text-cyan-300 shrink-0" />
                      ) : (
                        <Car className="w-3 h-3 text-amber-300 shrink-0" />
                      )}
                      <span className="truncate">{v.label}</span>
                    </div>
                    <div className="text-[10px] text-slate-400">{v.tag}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
