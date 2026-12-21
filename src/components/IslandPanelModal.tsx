import React, { useState } from 'react';
import {
  ArrowUpCircle,
  Building2,
  Bus,
  CheckCircle2,
  Sparkles,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import {
  REGIONAL_FLEET_CATALOG,
  REGIONAL_FLEET_NAMES,
  REGIONAL_PROJECTS,
  WAREHOUSE_CATALOG,
} from '../data/catalog';
import {
  computeRegionalHubStats,
  getOrEmptyRegionalState,
  getRegionalVehicleCost,
  getWarehouseUpgradeCost,
  WAREHOUSE_MAP,
} from '../game/economy';
import type {
  EconomySummary,
  GameState,
  GlobalHubDef,
  RegionalVehicleKind,
} from '../types/game';
import { formatLKR, formatPayback, formatRate, formatROI, formatShortLKR } from '../utils/format';

interface IslandPanelModalProps {
  hub: GlobalHubDef | null;
  state: GameState;
  econ: EconomySummary;
  onClose: () => void;
  onDispatch: (hubId: string) => void;
  onBuyRegionalVehicle: (hubId: string, kind: RegionalVehicleKind) => void;
  onBuyRegionalProject: (hubId: string, projectId: string) => void;
  onBuildWarehouseAt: (defId: string, x: number, y: number) => void;
  onUpgradeWarehouse: (whId: string) => void;
}

export const IslandPanelModal: React.FC<IslandPanelModalProps> = ({
  hub,
  state,
  econ,
  onClose,
  onDispatch,
  onBuyRegionalVehicle,
  onBuyRegionalProject,
  onBuildWarehouseAt,
  onUpgradeWarehouse,
}) => {
  const [subTab, setSubTab] = useState<'fleet' | 'projects' | 'warehouses'>('projects');

  if (!hub) return null;

  const rState = getOrEmptyRegionalState(state, hub.id);
  const rStats = computeRegionalHubStats(state, hub.id, econ);
  const projects = REGIONAL_PROJECTS.filter((p) => p.hubId === hub.id);
  const names = REGIONAL_FLEET_NAMES[hub.id] || {
    courier: 'Courier Van',
    transit: 'City Bus',
    heavy: 'Heavy Hauler',
  };

  const islandPlots = hub.plotOffsets.map((p) => ({
    x: hub.isoOriginX + p.x,
    y: hub.isoOriginY + p.y,
    label: p.label,
  }));

  const projDoneCount = rState.projects.length;

  return (
    <div className="pointer-events-auto fixed left-3 bottom-16 sm:bottom-auto sm:top-[74px] z-40 w-[calc(100vw-24px)] max-w-[390px] max-h-[calc(100vh-150px)] rounded-2xl bg-slate-950/92 backdrop-blur-xl border border-sky-400/50 shadow-2xl flex flex-col overflow-hidden animate-slide-in">
      {/* Header */}
      <div className="px-4 py-3 bg-gradient-to-r from-sky-950 via-slate-900 to-slate-950 border-b border-slate-700/80">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display font-bold text-lg text-white">{hub.city}</h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-300">
                {hub.country}
              </span>
            </div>
            <div className="text-[11px] text-slate-300 flex items-center gap-2 mt-0.5">
              <span className="text-emerald-300 font-bold">{formatRate(rStats.net)}</span>
              <span className="text-slate-600">•</span>
              <span className="text-amber-300 font-semibold">
                {rStats.regionalBoostMult.toFixed(2)}x Local Mult
              </span>
              <span className="text-slate-600">•</span>
              <span className="text-purple-300 font-semibold">{projDoneCount}/3 Projects</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Regional Dispatch Action */}
        <button
          onClick={() => onDispatch(hub.id)}
          className="mt-2.5 w-full py-2 rounded-xl bg-gradient-to-r from-sky-400 to-amber-300 hover:brightness-110 text-slate-950 font-display font-extrabold text-xs flex items-center justify-center gap-1.5 shadow transition active:scale-[0.98]"
        >
          <Zap className="w-4 h-4 fill-slate-950" />
          Dispatch {hub.city} Express Cargo
        </button>

        {/* Sub-tabs */}
        <div className="grid grid-cols-3 gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800 mt-2.5">
          {(
            [
              ['projects', 'Projects', <Sparkles key="p" className="w-3.5 h-3.5" />],
              ['fleet', 'Local Fleet', <Truck key="f" className="w-3.5 h-3.5" />],
              ['warehouses', 'Plots', <Building2 key="w" className="w-3.5 h-3.5" />],
            ] as const
          ).map(([id, label, icon]) => (
            <button
              key={id}
              onClick={() => setSubTab(id)}
              className={`py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition ${
                subTab === id
                  ? 'bg-sky-400 text-slate-950 shadow'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              {icon}
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Body */}
      <div className="p-3 overflow-y-auto tycoon-scroll space-y-2.5 flex-1">
        {/* ==================== SIGNATURE LAND PROJECTS ==================== */}
        {subTab === 'projects' && (
          <>
            <div className="text-[11px] text-slate-300 bg-slate-900/75 border border-slate-800 rounded-xl p-2.5">
              Signature <span className="text-sky-300 font-bold">{hub.city}</span> megaprojects transform
              this island visually & grant powerful <span className="text-amber-300 font-bold">global synergies</span>!
            </div>
            {projects.map((p) => {
              const owned = rState.projects.includes(p.id);
              const canAfford = state.cash >= p.cost;
              const estNet = p.baseIncome * rStats.regionalBoostMult * econ.prestigeMultiplier;
              return (
                <div
                  key={p.id}
                  className={`rounded-xl border p-3 transition ${
                    owned
                      ? 'bg-emerald-950/30 border-emerald-400/50'
                      : 'bg-slate-900/85 border-slate-700 hover:border-amber-400/45'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-display font-bold text-sm text-white flex items-center gap-1.5">
                        {p.name}
                        {owned && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                      </div>
                      <div className="text-[10px] font-bold text-amber-300 mt-0.5">{p.badge}</div>
                    </div>
                    <div className="text-right text-[11px] shrink-0">
                      <div className="text-emerald-300 font-bold">{formatRate(estNet)}</div>
                      {!owned && (
                        <div className="text-slate-400">Payback {formatPayback(p.cost, estNet)}</div>
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1.5">{p.description}</p>
                  {owned ? (
                    <div className="mt-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 text-[11px] font-bold text-center">
                      Operational on {hub.city}
                    </div>
                  ) : (
                    <button
                      disabled={!canAfford}
                      onClick={() => onBuyRegionalProject(hub.id, p.id)}
                      className={`mt-2 w-full py-2 rounded-lg text-xs font-bold transition ${
                        canAfford
                          ? 'bg-gradient-to-r from-amber-400 to-orange-400 hover:brightness-110 text-slate-950'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      Construct • {formatLKR(p.cost)}
                    </button>
                  )}
                </div>
              );
            })}
          </>
        )}

        {/* ==================== LOCAL REGIONAL FLEET ==================== */}
        {subTab === 'fleet' && (
          <>
            <div className="text-[11px] text-slate-300 bg-slate-900/75 border border-slate-800 rounded-xl p-2.5">
              Deploy local fleets directly onto <span className="text-sky-300 font-bold">{hub.city}</span>{' '}
              roads & docks! They scale with all local projects & global prestige.
            </div>
            {REGIONAL_FLEET_CATALOG.map((rf) => {
              const owned = rState.fleet[rf.id] || 0;
              const cost = getRegionalVehicleCost(hub.id, rf.id, owned);
              const gross = hub.baseIncome * rf.incomeMult * rStats.regionalBoostMult * econ.prestigeMultiplier;
              const upkeep = hub.baseIncome * rf.incomeMult * rf.upkeepRatio * econ.upkeepMultiplier;
              const net = gross - upkeep;
              const canAfford = state.cash >= cost;

              return (
                <div
                  key={rf.id}
                  className="rounded-xl bg-slate-900/85 border border-slate-700 hover:border-sky-400/45 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border border-white/20"
                        style={{ background: `linear-gradient(135deg, ${rf.color}, ${rf.accentColor})` }}
                      >
                        {rf.id === 'transit' ? (
                          <Bus className="w-4 h-4 text-slate-950" />
                        ) : (
                          <Truck className="w-4 h-4 text-slate-950" />
                        )}
                      </div>
                      <div>
                        <div className="font-display font-bold text-sm text-white flex items-center gap-1.5">
                          {names[rf.id]}
                          {owned > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 text-[10px] font-bold">
                              x{owned}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400">{rf.label}</div>
                      </div>
                    </div>
                    <div className="text-right text-[11px]">
                      <div className="text-emerald-300 font-bold">{formatRate(net)}</div>
                      <div className="text-sky-300">ROI {formatROI(cost, net)}/m</div>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1.5">{rf.description}</p>
                  <button
                    disabled={!canAfford}
                    onClick={() => onBuyRegionalVehicle(hub.id, rf.id)}
                    className={`mt-2 w-full py-1.5 rounded-lg text-xs font-bold transition ${
                      canAfford
                        ? 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Deploy Unit • {formatShortLKR(cost)} LKR
                  </button>
                </div>
              );
            })}
          </>
        )}

        {/* ==================== ISLAND WAREHOUSE PLOTS ==================== */}
        {subTab === 'warehouses' && (
          <div className="space-y-3">
            {islandPlots.map((plot) => {
              const existing = state.warehouses.find((w) => w.tileX === plot.x && w.tileY === plot.y);
              if (existing) {
                const def = WAREHOUSE_MAP.get(existing.defId);
                if (!def) return null;
                const upgCost = getWarehouseUpgradeCost(def.id, existing.level);
                const canAfford = state.cash >= upgCost && existing.level < 5;
                return (
                  <div
                    key={plot.label}
                    className="rounded-xl bg-slate-900/85 border border-emerald-400/35 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-display font-bold text-sm text-white">{plot.label}</div>
                        <div className="text-[11px] text-emerald-300">
                          {def.name} • Level {existing.level}/5
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 text-[10px] font-bold">
                        L{existing.level}
                      </span>
                    </div>
                    {existing.level < 5 ? (
                      <button
                        disabled={!canAfford}
                        onClick={() => onUpgradeWarehouse(existing.id)}
                        className={`w-full py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                          canAfford
                            ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <ArrowUpCircle className="w-3.5 h-3.5" />
                        Upgrade • {formatShortLKR(upgCost)} LKR
                      </button>
                    ) : (
                      <div className="text-center text-[11px] font-bold text-amber-300">MAX LEVEL</div>
                    )}
                  </div>
                );
              }

              // Empty plot — recommend top-tier smart/mega warehouses since player is global!
              return (
                <div
                  key={plot.label}
                  className="rounded-xl bg-slate-900/85 border border-slate-700 p-3 space-y-2"
                >
                  <div className="font-display font-bold text-sm text-white">{plot.label}</div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {WAREHOUSE_CATALOG.slice(2).map((w) => {
                      const canAfford = state.cash >= w.cost;
                      return (
                        <button
                          key={w.id}
                          disabled={!canAfford}
                          onClick={() => onBuildWarehouseAt(w.id, plot.x, plot.y)}
                          className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition ${
                            canAfford
                              ? 'bg-amber-400/90 hover:bg-amber-300 text-slate-950'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <span>{w.name}</span>
                          <span>{formatShortLKR(w.cost)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
