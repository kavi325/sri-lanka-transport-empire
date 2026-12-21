import React from 'react';
import { ArrowUpCircle, Building2, X } from 'lucide-react';
import { WAREHOUSE_CATALOG } from '../data/catalog';
import { getWarehouseUpgradeCost, WAREHOUSE_MAP } from '../game/economy';
import type { GameState } from '../types/game';
import { formatLKR, formatPayback, formatRate } from '../utils/format';

interface BuildPlotModalProps {
  plot: { x: number; y: number; label: string } | null;
  state: GameState;
  globalMultiplier: number;
  prestigeMultiplier: number;
  onClose: () => void;
  onBuild: (defId: string, x: number, y: number) => void;
  onUpgrade: (warehouseId: string) => void;
}

export const BuildPlotModal: React.FC<BuildPlotModalProps> = ({
  plot,
  state,
  globalMultiplier,
  prestigeMultiplier,
  onClose,
  onBuild,
  onUpgrade,
}) => {
  if (!plot) return null;

  const existing = state.warehouses.find((w) => w.tileX === plot.x && w.tileY === plot.y);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-amber-400/40 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700 bg-slate-950/70">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="font-display font-bold text-base text-white">{plot.label}</h3>
              <p className="text-[11px] text-slate-400">
                {existing ? 'Upgrade existing facility' : 'Select a warehouse to construct'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 max-h-[65vh] overflow-y-auto tycoon-scroll space-y-2.5">
          {existing ? (
            (() => {
              const def = WAREHOUSE_MAP.get(existing.defId);
              if (!def) return null;
              const upgCost = getWarehouseUpgradeCost(def.id, existing.level);
              const canAfford = state.cash >= upgCost && existing.level < 5;
              const mult = 1 + (existing.level - 1) * 0.45;
              return (
                <div className="rounded-xl bg-slate-800/80 border border-emerald-400/35 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-display font-bold text-white">{def.name}</div>
                      <div className="text-xs text-emerald-300">
                        Level {existing.level} / 5 • +{(def.fleetBoostPct * mult).toFixed(0)}% Fleet Boost
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-400/20 text-amber-300 font-bold text-xs">
                      L{existing.level}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{def.description}</p>
                  <div className="text-xs text-slate-300 flex justify-between">
                    <span>Storage Revenue:</span>
                    <span className="font-bold text-emerald-300">
                      {formatRate(def.baseIncome * mult * globalMultiplier * prestigeMultiplier)}
                    </span>
                  </div>
                  {existing.level < 5 ? (
                    <button
                      disabled={!canAfford}
                      onClick={() => onUpgrade(existing.id)}
                      className={`w-full py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition ${
                        canAfford
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                          : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <ArrowUpCircle className="w-4 h-4" />
                      Upgrade to Level {existing.level + 1} • {formatLKR(upgCost)}
                    </button>
                  ) : (
                    <div className="text-center text-xs font-bold text-amber-300 py-1.5">
                      Maximum Level Reached!
                    </div>
                  )}
                </div>
              );
            })()
          ) : (
            WAREHOUSE_CATALOG.map((w) => {
              const canAfford = state.cash >= w.cost;
              const net = w.baseIncome * globalMultiplier * prestigeMultiplier - w.upkeep;
              return (
                <div
                  key={w.id}
                  className="rounded-xl bg-slate-800/75 border border-slate-700 hover:border-amber-400/45 p-3 transition"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-display font-bold text-sm text-white">{w.name}</div>
                      <div className="text-[11px] text-amber-300 font-semibold">
                        +{w.fleetBoostPct}% boost ({w.boostTarget.replace('_', ' ')})
                      </div>
                    </div>
                    <div className="text-right text-[11px]">
                      <div className="text-emerald-300 font-bold">{formatRate(net)}</div>
                      <div className="text-slate-400">Payback {formatPayback(w.cost, net)}</div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-300 mt-1">{w.description}</p>
                  <button
                    disabled={!canAfford}
                    onClick={() => {
                      onBuild(w.id, plot.x, plot.y);
                      onClose();
                    }}
                    className={`mt-2 w-full py-1.5 rounded-lg text-xs font-bold transition ${
                      canAfford
                        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                        : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    Build Here • {formatLKR(w.cost)}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
