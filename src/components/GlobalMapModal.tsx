import React from 'react';
import { Globe2, Lock, CheckCircle2, X } from 'lucide-react';
import { GLOBAL_HUB_CATALOG } from '../data/catalog';
import type { GameState } from '../types/game';
import { formatLKR, formatPayback, formatRate } from '../utils/format';

interface GlobalMapModalProps {
  open: boolean;
  state: GameState;
  prestigeMultiplier: number;
  onClose: () => void;
  onUnlockHub: (id: string) => void;
  onFocusIsland: (id: string) => void;
}

const SL_HUB = { x: 706, y: 274 };

export const GlobalMapModal: React.FC<GlobalMapModalProps> = ({
  open,
  state,
  prestigeMultiplier,
  onClose,
  onUnlockHub,
  onFocusIsland,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-5xl rounded-2xl bg-slate-900 border border-sky-400/35 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-5 py-3.5 bg-gradient-to-r from-slate-900 via-sky-950/70 to-slate-900 border-b border-slate-700">
          <div className="flex items-center gap-2.5">
            <Globe2 className="w-5 h-5 text-sky-400" />
            <div>
              <h2 className="font-display font-bold text-lg text-white">Global Trade Network</h2>
              <p className="text-xs text-slate-300">
                Expand Sri Lankan routes across continents — every hub boosts your entire empire!
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stylized SVG World Map */}
        <div className="relative bg-[#071f36] border-b border-slate-700/80 p-3">
          <svg viewBox="0 0 1000 470" className="w-full h-56 sm:h-72 select-none">
            <defs>
              <radialGradient id="oceanGlow" cx="70%" cy="58%" r="55%">
                <stop offset="0%" stopColor="#0f4c75" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#051729" stopOpacity="1" />
              </radialGradient>
            </defs>
            <rect width="1000" height="470" fill="url(#oceanGlow)" rx="12" />

            {/* Subtle latitude/longitude grid */}
            {[100, 200, 300, 400].map((y) => (
              <line key={y} x1="0" y1={y} x2="1000" y2={y} stroke="#1e3a5f" strokeWidth="0.6" strokeDasharray="4 6" />
            ))}
            {[166, 333, 500, 666, 833].map((x) => (
              <line key={x} x1={x} y1="0" x2={x} y2="470" stroke="#1e3a5f" strokeWidth="0.6" strokeDasharray="4 6" />
            ))}

            {/* Stylized Continent Silhouettes */}
            <g fill="#1b4353" stroke="#2d6a7f" strokeWidth="1.2">
              {/* North America */}
              <path d="M120 110 L270 95 L320 140 L260 215 L220 265 L170 230 L145 170 Z" />
              {/* South America */}
              <path d="M250 275 L325 295 L350 355 L300 435 L268 410 L245 340 Z" />
              {/* Europe */}
              <path d="M445 95 L575 88 L585 155 L520 175 L460 165 Z" />
              {/* Africa */}
              <path d="M460 190 L575 188 L610 250 L565 375 L510 380 L470 295 L445 235 Z" />
              {/* Asia */}
              <path d="M578 88 L855 95 L905 185 L830 255 L745 270 L702 275 L645 250 L585 178 Z" />
              {/* Australia */}
              <path d="M790 330 L905 322 L925 390 L850 420 L785 385 Z" />
            </g>

            {/* Curved animated route arcs from Sri Lanka */}
            {GLOBAL_HUB_CATALOG.map((hub) => {
              const unlocked = state.globalHubs.includes(hub.id);
              const mx = (SL_HUB.x + hub.mapX) / 2;
              const my = Math.min(SL_HUB.y, hub.mapY) - Math.abs(SL_HUB.x - hub.mapX) * 0.16;
              return (
                <path
                  key={`arc-${hub.id}`}
                  d={`M ${SL_HUB.x} ${SL_HUB.y} Q ${mx} ${my} ${hub.mapX} ${hub.mapY}`}
                  fill="none"
                  stroke={unlocked ? '#fbbf24' : '#334155'}
                  strokeWidth={unlocked ? 2.6 : 1.3}
                  strokeDasharray={unlocked ? '6 4' : '3 6'}
                  opacity={unlocked ? 0.95 : 0.45}
                />
              );
            })}

            {/* Sri Lanka HQ Pin */}
            <circle cx={SL_HUB.x} cy={SL_HUB.y} r="10" fill="#fbbf24" opacity="0.25" />
            <circle cx={SL_HUB.x} cy={SL_HUB.y} r="5.5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.5" />
            <text x={SL_HUB.x + 10} y={SL_HUB.y + 4} fill="#fde047" fontSize="11" fontWeight="700">
              COLOMBO HQ
            </text>

            {/* Global Hub Nodes */}
            {GLOBAL_HUB_CATALOG.map((hub) => {
              const unlocked = state.globalHubs.includes(hub.id);
              return (
                <g key={hub.id} className="cursor-pointer" onClick={() => !unlocked && onUnlockHub(hub.id)}>
                  <circle
                    cx={hub.mapX}
                    cy={hub.mapY}
                    r={unlocked ? 7 : 5}
                    fill={unlocked ? '#38bdf8' : '#475569'}
                    stroke={unlocked ? '#e0f2fe' : '#94a3b8'}
                    strokeWidth="1.5"
                  />
                  <text
                    x={hub.mapX}
                    y={hub.mapY - 10}
                    textAnchor="middle"
                    fill={unlocked ? '#e0f2fe' : '#94a3b8'}
                    fontSize="11"
                    fontWeight="600"
                  >
                    {hub.city}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Hub Cards */}
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 overflow-y-auto tycoon-scroll">
          {GLOBAL_HUB_CATALOG.map((hub) => {
            const owned = state.globalHubs.includes(hub.id);
            const canAfford = state.cash >= hub.cost;
            const net = hub.baseIncome * prestigeMultiplier;
            return (
              <div
                key={hub.id}
                className={`rounded-xl p-3.5 border transition ${
                  owned
                    ? 'bg-sky-950/35 border-sky-400/50'
                    : 'bg-slate-800/70 border-slate-700 hover:border-sky-400/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-display font-bold text-white flex items-center gap-1.5">
                      {hub.city}
                      <span className="text-[11px] font-medium text-slate-400">({hub.country})</span>
                    </div>
                    <div className="text-[11px] text-sky-300 font-semibold">+{hub.globalBoostPct}% Empire Boost</div>
                  </div>
                  {owned ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  ) : (
                    <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                </div>
                <p className="text-xs text-slate-300 mt-1.5">{hub.description}</p>
                <div className="mt-2.5 flex items-center justify-between text-[11px]">
                  <span className="text-emerald-300 font-semibold">{formatRate(net)}</span>
                  <span className="text-slate-400">Payback: {formatPayback(hub.cost, net)}</span>
                </div>
                {!owned ? (
                  <button
                    disabled={!canAfford}
                    onClick={() => {
                      onUnlockHub(hub.id);
                      onClose();
                    }}
                    className={`mt-2.5 w-full py-1.5 rounded-lg text-xs font-bold transition ${
                      canAfford
                        ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                        : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    Open Hub • {formatLKR(hub.cost)}
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      onFocusIsland(hub.id);
                      onClose();
                    }}
                    className="mt-2.5 w-full py-1.5 rounded-lg text-xs font-bold bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 text-sky-200 transition"
                  >
                    View Island on Map
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
