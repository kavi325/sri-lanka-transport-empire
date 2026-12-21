import React from 'react';
import { Globe2, Lock, Sparkles, X } from 'lucide-react';
import type { GameState, GlobalHubDef } from '../types/game';
import { formatLKR, formatPayback, formatRate } from '../utils/format';

interface GlobalIslandModalProps {
  hub: GlobalHubDef | null;
  state: GameState;
  prestigeMultiplier: number;
  onClose: () => void;
  onUnlock: (id: string) => void;
}

export const GlobalIslandModal: React.FC<GlobalIslandModalProps> = ({
  hub,
  state,
  prestigeMultiplier,
  onClose,
  onUnlock,
}) => {
  if (!hub) return null;

  const canAfford = state.cash >= hub.cost;
  const estNet = hub.baseIncome * prestigeMultiplier;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-sky-400/45 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3.5 bg-gradient-to-r from-sky-950/90 via-slate-900 to-slate-900 border-b border-slate-700">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center">
              <Globe2 className="w-5 h-5 text-sky-300" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base text-white flex items-center gap-1.5">
                {hub.city}
                <span className="text-xs font-normal text-slate-400">({hub.country})</span>
              </h3>
              <p className="text-[11px] text-amber-300 font-semibold flex items-center gap-1">
                <Lock className="w-3 h-3" /> Unexplored Overseas Landmass
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <p className="text-xs text-slate-300 leading-relaxed">{hub.description}</p>

          <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Base Trade Revenue</span>
              <span className="font-bold text-emerald-300">{formatRate(estNet)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Global Empire Boost</span>
              <span className="font-bold text-sky-300">+{hub.globalBoostPct}% to ALL Divisions</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Estimated Payback</span>
              <span className="font-bold text-amber-300">{formatPayback(hub.cost, estNet)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">New Buildable Plots</span>
              <span className="font-bold text-purple-300">+{hub.plotOffsets.length} Warehouse Plots + Terminal</span>
            </div>
          </div>

          <button
            disabled={!canAfford}
            onClick={() => {
              onUnlock(hub.id);
              onClose();
            }}
            className={`w-full py-2.5 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-2 transition ${
              canAfford
                ? 'bg-gradient-to-r from-sky-400 to-amber-300 hover:brightness-110 text-slate-950 shadow-lg'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Expand & Unlock Land • {formatLKR(hub.cost)}
          </button>
        </div>
      </div>
    </div>
  );
};
