import React, { useState } from 'react';
import {
  Anchor,
  ArrowUpCircle,
  BarChart3,
  Building2,
  Bus,
  Car,
  ChevronRight,
  Crown,
  Globe2,
  Lock,
  Plane,
  Rocket,
  Satellite,
  Ship,
  Truck,
  UserPlus,
  Users,
  Watch,
  Zap,
} from 'lucide-react';
import {
  AEROSPACE_CATALOG,
  DRIVER_TIERS,
  GLOBAL_HUB_CATALOG,
  HUB_CATALOG,
  LUXURY_CATALOG,
  TOTAL_SATELLITES,
  VEHICLE_CATALOG,
  WAREHOUSE_CATALOG,
} from '../data/catalog';
import {
  getVehicleCostWithScaling,
  getWarehouseUpgradeCost,
  VEHICLE_MAP,
  WAREHOUSE_MAP,
} from '../game/economy';
import type {
  ActiveTab,
  DivisionId,
  DriverTier,
  EconomySummary,
  GameState,
  HubId,
  LuxuryCategory,
  VehicleCategory,
} from '../types/game';
import { formatLKR, formatPayback, formatRate, formatROI, formatShortLKR } from '../utils/format';

interface SidePanelProps {
  open: boolean;
  activeTab: ActiveTab;
  state: GameState;
  econ: EconomySummary;
  onToggleOpen: () => void;
  onSelectTab: (tab: ActiveTab) => void;
  onBuyVehicle: (defId: string, withDriver: boolean) => void;
  onHireDriver: (tier: DriverTier) => void;
  onAutoAssignDrivers: () => void;
  onAssignDriver: (driverId: string, vehicleId: string | null) => void;
  onBuildWarehouse: (defId: string) => void;
  onUpgradeWarehouse: (whId: string) => void;
  onUnlockHub: (hubId: HubId) => void;
  onUnlockGlobal: (globalId: string) => void;
  onFocusGlobalIsland: (globalId: string) => void;
  onManageGlobalIsland: (globalId: string) => void;
  onViewAllIslands: () => void;
  onOpenGlobalMap: () => void;
  onBuyLuxury: (luxuryId: string) => void;
  onBuyAerospace: (itemId: string) => void;
  onTakeLoan: (amount: number) => void;
  onRepayLoan: (amount: number) => void;
  onFocusSpaceport: () => void;
}

const TABS: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
  { id: 'fleet', label: 'Fleet', icon: <Truck className="w-4 h-4" /> },
  { id: 'drivers', label: 'Drivers', icon: <Users className="w-4 h-4" /> },
  { id: 'warehouses', label: 'Hubs', icon: <Building2 className="w-4 h-4" /> },
  { id: 'global', label: 'Global', icon: <Globe2 className="w-4 h-4" /> },
  { id: 'luxury', label: 'Luxury', icon: <Crown className="w-4 h-4" /> },
  { id: 'aerospace', label: 'Rocket', icon: <Rocket className="w-4 h-4" /> },
  { id: 'finance', label: 'ROI', icon: <BarChart3 className="w-4 h-4" /> },
];

const FLEET_CATS: { id: VehicleCategory; label: string; icon: React.ReactNode }[] = [
  { id: 'vans', label: 'Vans', icon: <Truck className="w-3.5 h-3.5" /> },
  { id: 'buses', label: 'Buses', icon: <Bus className="w-3.5 h-3.5" /> },
  { id: 'freight', label: 'Trucks', icon: <Zap className="w-3.5 h-3.5" /> },
  { id: 'marine', label: 'Ships', icon: <Ship className="w-3.5 h-3.5" /> },
  { id: 'aviation', label: 'Air', icon: <Plane className="w-3.5 h-3.5" /> },
];

const DIVISION_LABELS: Record<DivisionId, string> = {
  vans: 'Delivery Vans',
  warehouses: 'Warehouses',
  buses: 'Bus Fleet',
  freight: 'Trucks & Prime Movers',
  marine: 'Marine Shipping',
  aviation: 'Air Cargo & Airlines',
  global: 'Global Hubs',
  aerospace: 'Aerospace & Orbit',
};

export const SidePanel: React.FC<SidePanelProps> = ({
  open,
  activeTab,
  state,
  econ,
  onToggleOpen,
  onSelectTab,
  onBuyVehicle,
  onHireDriver,
  onAutoAssignDrivers,
  onAssignDriver,
  onBuildWarehouse,
  onUpgradeWarehouse,
  onUnlockHub,
  onUnlockGlobal,
  onFocusGlobalIsland,
  onManageGlobalIsland,
  onViewAllIslands,
  onOpenGlobalMap,
  onBuyLuxury,
  onBuyAerospace,
  onTakeLoan,
  onRepayLoan,
  onFocusSpaceport,
}) => {
  const [fleetCat, setFleetCat] = useState<VehicleCategory>('vans');
  const [luxuryFilter, setLuxuryFilter] = useState<'all' | LuxuryCategory>('all');

  if (!open) {
    return (
      <div className="pointer-events-auto fixed right-3 top-20 z-30 flex flex-col gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              onSelectTab(t.id);
              onToggleOpen();
            }}
            title={t.label}
            className="w-11 h-11 rounded-xl bg-slate-950/85 hover:bg-amber-400 text-slate-200 hover:text-slate-950 border border-amber-400/30 shadow-lg flex flex-col items-center justify-center gap-0.5 transition"
          >
            {t.icon}
            <span className="text-[8px] font-bold uppercase">{t.label}</span>
          </button>
        ))}
      </div>
    );
  }

  return (
    <aside className="pointer-events-auto fixed right-0 top-[62px] bottom-0 w-full max-w-[390px] bg-slate-950/88 backdrop-blur-xl border-l border-amber-400/25 shadow-2xl z-30 flex flex-col animate-slide-in">
      {/* Tab Strip */}
      <div className="flex items-center justify-between px-1.5 pt-2 pb-1.5 border-b border-slate-800 gap-1">
        <div className="flex items-center gap-0.5 flex-1 overflow-x-auto no-scrollbar">
          {TABS.map((t) => {
            const active = activeTab === t.id;
            const badge =
              t.id === 'drivers' && econ.vacantSeats > 0
                ? econ.vacantSeats
                : t.id === 'aerospace' && state.launchedSatellites.length > 0
                  ? `${state.launchedSatellites.length}/${TOTAL_SATELLITES}`
                  : null;
            return (
              <button
                key={t.id}
                onClick={() => onSelectTab(t.id)}
                className={`relative flex flex-col items-center justify-center px-2 py-1.5 rounded-lg text-[10px] font-bold transition shrink-0 ${
                  active
                    ? 'bg-amber-400 text-slate-950 shadow'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {t.icon}
                <span className="mt-0.5">{t.label}</span>
                {badge !== null && (
                  <span className="absolute -top-1 -right-0.5 min-w-[14px] h-[14px] px-1 rounded-full bg-rose-500 text-white text-[8px] font-extrabold flex items-center justify-center">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <button
          onClick={onToggleOpen}
          title="Collapse Panel"
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 shrink-0"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto tycoon-scroll p-3 space-y-3">
        {/* ==================== FLEET TAB ==================== */}
        {activeTab === 'fleet' && (
          <>
            {/* Sub-categories */}
            <div className="grid grid-cols-5 gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800">
              {FLEET_CATS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setFleetCat(c.id)}
                  className={`flex flex-col items-center justify-center py-1.5 rounded-lg text-[10px] font-bold transition ${
                    fleetCat === c.id
                      ? 'bg-sky-500 text-slate-950 shadow'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {c.icon}
                  <span className="mt-0.5">{c.label}</span>
                </button>
              ))}
            </div>

            {/* Required Hub Unlock Banner */}
            {(fleetCat === 'marine' || fleetCat === 'aviation') &&
              (() => {
                const reqId: HubId = fleetCat === 'marine' ? 'colombo_port' : 'bia_airport';
                if (state.unlockedHubs.includes(reqId)) return null;
                const hub = HUB_CATALOG.find((h) => h.id === reqId)!;
                const canAfford = state.cash >= hub.cost;
                return (
                  <div className="rounded-xl bg-gradient-to-br from-sky-950/90 to-slate-900 border border-sky-400/50 p-3.5 space-y-2">
                    <div className="flex items-center gap-2 text-sky-300 font-display font-bold text-sm">
                      {fleetCat === 'marine' ? <Anchor className="w-4 h-4" /> : <Plane className="w-4 h-4" />}
                      <span>Unlock {hub.name}</span>
                    </div>
                    <p className="text-xs text-slate-300">{hub.description}</p>
                    <button
                      disabled={!canAfford}
                      onClick={() => onUnlockHub(reqId)}
                      className={`w-full py-2 rounded-lg text-xs font-bold transition ${
                        canAfford
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                          : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      Unlock Hub • {formatLKR(hub.cost)}
                    </button>
                  </div>
                );
              })()}

            {/* Vehicle Cards */}
            <div className="space-y-2.5">
              {VEHICLE_CATALOG.filter((v) => v.category === fleetCat).map((def) => {
                const owned = state.vehicles.filter((v) => v.defId === def.id).length;
                const cost = getVehicleCostWithScaling(def.id, owned);
                const driverCfg = DRIVER_TIERS[def.minDriverTier];
                const bundleCost = cost + driverCfg.hireCost * def.driversNeeded;
                const hubLocked = def.requiredHub ? !state.unlockedHubs.includes(def.requiredHub) : false;

                // Estimate effective net/s with full staffing
                const staffMult = 1 + driverCfg.bonusPct / 100;
                const catMult =
                  def.category === 'buses'
                    ? econ.busMultiplier
                    : def.category === 'freight' || def.category === 'vans'
                      ? econ.vanFreightMultiplier
                      : econ.fleetMultiplier;
                const estNet =
                  def.baseIncome * staffMult * catMult - def.upkeep - driverCfg.wage * def.driversNeeded;

                return (
                  <div
                    key={def.id}
                    className={`rounded-xl border p-3 transition ${
                      hubLocked
                        ? 'bg-slate-900/50 border-slate-800 opacity-65'
                        : 'bg-slate-900/85 border-slate-700/80 hover:border-amber-400/45'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center font-display font-extrabold text-[10px] text-slate-950 shadow-inner shrink-0 border border-white/20"
                          style={{ background: `linear-gradient(135deg, ${def.color}, ${def.accentColor})` }}
                        >
                          {def.shortTag}
                        </div>
                        <div>
                          <div className="font-display font-bold text-sm text-white flex items-center gap-1.5">
                            {def.name}
                            {owned > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                                x{owned}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Needs {def.driversNeeded} {driverCfg.label}
                          </div>
                        </div>
                      </div>
                      <div className="text-right text-[11px] shrink-0">
                        <div className="text-emerald-300 font-bold">{formatRate(estNet)}</div>
                        <div className="text-sky-300">ROI {formatROI(cost, estNet)}/m</div>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-300 mt-1.5">{def.description}</p>

                    <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                      <span>Upkeep: {formatShortLKR(def.upkeep)}/s</span>
                      <span>Payback: {formatPayback(cost, estNet)}</span>
                    </div>

                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                      <button
                        disabled={hubLocked || state.cash < cost}
                        onClick={() => onBuyVehicle(def.id, false)}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition ${
                          !hubLocked && state.cash >= cost
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        Buy • {formatShortLKR(cost)}
                      </button>
                      <button
                        disabled={hubLocked || state.cash < bundleCost}
                        onClick={() => onBuyVehicle(def.id, true)}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition ${
                          !hubLocked && state.cash >= bundleCost
                            ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        +Driver • {formatShortLKR(bundleCost)}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ==================== DRIVERS TAB ==================== */}
        {activeTab === 'drivers' && (
          <>
            <div className="rounded-xl bg-slate-900/90 border border-slate-700 p-3 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-white">Staffing Overview</div>
                <div className="text-[11px] text-slate-400">
                  {state.drivers.length} Hired •{' '}
                  <span className={econ.vacantSeats > 0 ? 'text-rose-400 font-semibold' : 'text-emerald-300'}>
                    {econ.vacantSeats} Empty Seats
                  </span>
                </div>
              </div>
              <button
                onClick={onAutoAssignDrivers}
                disabled={econ.unassignedDrivers === 0 || econ.vacantSeats === 0}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-sky-500 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 transition"
              >
                Auto-Assign
              </button>
            </div>

            {/* Hire Tiers */}
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                Recruit Sri Lankan Crew
              </div>
              {(Object.keys(DRIVER_TIERS) as DriverTier[]).map((tier) => {
                const cfg = DRIVER_TIERS[tier];
                const canAfford = state.cash >= cfg.hireCost;
                return (
                  <div
                    key={tier}
                    className="rounded-xl bg-slate-900/85 border border-slate-700/80 p-2.5 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: cfg.badgeColor }}
                        />
                        <span className="font-display font-bold text-sm text-white">{cfg.label}</span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        +{cfg.bonusPct}% Yield • Wage {formatShortLKR(cfg.wage)}/s
                      </div>
                    </div>
                    <button
                      disabled={!canAfford}
                      onClick={() => onHireDriver(tier)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition shrink-0 ${
                        canAfford
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      {formatShortLKR(cfg.hireCost)}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Current Roster */}
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Active Roster ({state.drivers.length})
              </div>
              {state.drivers.slice(0, 24).map((d) => {
                const assignedVeh = d.assignedVehicleId
                  ? state.vehicles.find((v) => v.id === d.assignedVehicleId)
                  : undefined;
                const vehDef = assignedVeh ? VEHICLE_MAP.get(assignedVeh.defId) : undefined;
                return (
                  <div
                    key={d.id}
                    className="rounded-lg bg-slate-900/70 border border-slate-800 px-2.5 py-2 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-extrabold text-slate-950 shrink-0"
                        style={{ backgroundColor: d.avatarColor }}
                      >
                        {d.name
                          .split(' ')
                          .map((p) => p[0])
                          .join('')}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{d.name}</div>
                        <div className="text-[10px] text-slate-400">
                          {DRIVER_TIERS[d.tier].label} • +{d.bonusPct}%
                        </div>
                      </div>
                    </div>
                    <select
                      value={d.assignedVehicleId || ''}
                      onChange={(e) => onAssignDriver(d.id, e.target.value || null)}
                      className="max-w-[130px] bg-slate-800 border border-slate-700 rounded-md px-1.5 py-1 text-[10px] text-slate-200 focus:outline-none focus:border-amber-400"
                    >
                      <option value="">Standby (50%)</option>
                      {assignedVeh && vehDef && (
                        <option value={assignedVeh.id}>{vehDef.shortTag} (Current)</option>
                      )}
                      {state.vehicles
                        .filter((v) => {
                          const vd = VEHICLE_MAP.get(v.defId);
                          return vd && v.id !== d.assignedVehicleId && v.driverIds.length < vd.driversNeeded;
                        })
                        .map((v) => {
                          const vd = VEHICLE_MAP.get(v.defId)!;
                          return (
                            <option key={v.id} value={v.id}>
                              {vd.shortTag} (Open)
                            </option>
                          );
                        })}
                    </select>
                  </div>
                );
              })}
              {state.drivers.length > 24 && (
                <div className="text-center text-[11px] text-slate-400">
                  +{state.drivers.length - 24} more crew members working across your fleets.
                </div>
              )}
            </div>
          </>
        )}

        {/* ==================== WAREHOUSES & HUBS TAB ==================== */}
        {activeTab === 'warehouses' && (
          <>
            <div className="text-[11px] text-slate-300 bg-slate-900/80 border border-slate-800 rounded-xl p-2.5">
              Tip: Click any glowing <span className="text-amber-300 font-bold">+ plot</span> directly on the
              Sri Lanka map to choose where to build!
            </div>

            <div className="space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                Build Warehouses
              </div>
              {WAREHOUSE_CATALOG.map((w) => {
                const canAfford = state.cash >= w.cost;
                const net = w.baseIncome * econ.globalMultiplier * econ.prestigeMultiplier - w.upkeep;
                return (
                  <div
                    key={w.id}
                    className="rounded-xl bg-slate-900/85 border border-slate-700/80 p-3 space-y-1.5"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="font-display font-bold text-sm text-white">{w.name}</div>
                        <div className="text-[11px] text-amber-300 font-semibold">
                          +{w.fleetBoostPct}% boost ({w.boostTarget.replace('_', ' ')})
                        </div>
                      </div>
                      <div className="text-right text-[11px]">
                        <div className="text-emerald-300 font-bold">{formatRate(net)}</div>
                        <div className="text-slate-400">ROI {formatROI(w.cost, net)}/m</div>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-300">{w.description}</p>
                    <button
                      disabled={!canAfford}
                      onClick={() => onBuildWarehouse(w.id)}
                      className={`w-full py-1.5 rounded-lg text-xs font-bold transition ${
                        canAfford
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      Build Warehouse • {formatLKR(w.cost)}
                    </button>
                  </div>
                );
              })}
            </div>

            {state.warehouses.length > 0 && (
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  Built Facilities ({state.warehouses.length})
                </div>
                {state.warehouses.map((wh) => {
                  const def = WAREHOUSE_MAP.get(wh.defId);
                  if (!def) return null;
                  const upgCost = getWarehouseUpgradeCost(def.id, wh.level);
                  const canAfford = state.cash >= upgCost && wh.level < 5;
                  return (
                    <div
                      key={wh.id}
                      className="rounded-xl bg-slate-900/75 border border-emerald-400/25 p-2.5 flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="text-xs font-bold text-white">
                          {def.name} <span className="text-amber-300">L{wh.level}</span>
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Plot ({wh.tileX}, {wh.tileY}) • Invested {formatShortLKR(wh.totalInvested)}
                        </div>
                      </div>
                      {wh.level < 5 ? (
                        <button
                          disabled={!canAfford}
                          onClick={() => onUpgradeWarehouse(wh.id)}
                          className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1 transition shrink-0 ${
                            canAfford
                              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <ArrowUpCircle className="w-3 h-3" />
                          {formatShortLKR(upgCost)}
                        </button>
                      ) : (
                        <span className="text-[10px] font-bold text-amber-300">MAX</span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Regional Infrastructure Hubs */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                Major Sri Lankan Terminals
              </div>
              {HUB_CATALOG.map((hub) => {
                const unlocked = state.unlockedHubs.includes(hub.id);
                const canAfford = state.cash >= hub.cost;
                return (
                  <div
                    key={hub.id}
                    className={`rounded-xl border p-3 ${
                      unlocked
                        ? 'bg-sky-950/30 border-sky-400/45'
                        : 'bg-slate-900/85 border-slate-700/80'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-display font-bold text-sm text-white">{hub.name}</div>
                        <div className="text-[11px] text-sky-300">{hub.subtitle}</div>
                      </div>
                      {unlocked && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                          OPEN
                        </span>
                      )}
                    </div>
                    {!unlocked && (
                      <button
                        disabled={!canAfford}
                        onClick={() => onUnlockHub(hub.id)}
                        className={`mt-2 w-full py-1.5 rounded-lg text-xs font-bold transition ${
                          canAfford
                            ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        Unlock • {formatLKR(hub.cost)}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ==================== GLOBAL TAB ==================== */}
        {activeTab === 'global' && (
          <>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={onOpenGlobalMap}
                className="py-2.5 px-2 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 hover:from-sky-400 hover:to-cyan-300 text-slate-950 font-display font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg transition"
              >
                <Globe2 className="w-4 h-4" />
                World Map
              </button>
              <button
                onClick={onViewAllIslands}
                className="py-2.5 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-sky-400/40 text-sky-200 font-display font-bold text-xs flex items-center justify-center gap-1.5 transition"
              >
                Zoom Out All
              </button>
            </div>

            <div className="rounded-xl bg-slate-900/85 border border-sky-400/30 p-2.5 text-[11px] text-slate-300">
              Every global hub is a <span className="text-sky-300 font-bold">live island across the sea</span>!
              Click locked islands on the map to expand, then build warehouses & click terminals for bonuses.
            </div>

            <div className="rounded-xl bg-slate-900/85 border border-sky-400/30 p-3 flex items-center justify-between text-xs">
              <span className="text-slate-300">Global Multiplier</span>
              <span className="font-display font-bold text-sky-300">
                {econ.globalMultiplier.toFixed(2)}x ({state.globalHubs.length}/{GLOBAL_HUB_CATALOG.length})
              </span>
            </div>

            <div className="space-y-2">
              {GLOBAL_HUB_CATALOG.map((g) => {
                const owned = state.globalHubs.includes(g.id);
                const canAfford = state.cash >= g.cost;
                return (
                  <div
                    key={g.id}
                    className={`rounded-xl border p-3 ${
                      owned
                        ? 'bg-sky-950/35 border-sky-400/45'
                        : 'bg-slate-900/85 border-slate-700/80'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="font-display font-bold text-sm text-white">
                          {g.city}, <span className="text-slate-400 font-normal">{g.country}</span>
                        </div>
                        <div className="text-[11px] text-sky-300">+{g.globalBoostPct}% Empire Multiplier</div>
                      </div>
                      <span className="text-[11px] text-emerald-300 font-bold">
                        {formatRate(g.baseIncome * econ.prestigeMultiplier)}
                      </span>
                    </div>
                    {owned ? (
                      <div className="mt-2 grid grid-cols-2 gap-1.5">
                        <button
                          onClick={() => onFocusGlobalIsland(g.id)}
                          className="py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-[11px] font-bold transition"
                        >
                          Fly Here
                        </button>
                        <button
                          onClick={() => onManageGlobalIsland(g.id)}
                          className="py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-bold transition"
                        >
                          Manage Land
                        </button>
                      </div>
                    ) : (
                      <div className="mt-2 grid grid-cols-3 gap-1.5">
                        <button
                          onClick={() => onFocusGlobalIsland(g.id)}
                          className="py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-[11px] font-bold transition"
                        >
                          Preview
                        </button>
                        <button
                          disabled={!canAfford}
                          onClick={() => onUnlockGlobal(g.id)}
                          className={`col-span-2 py-1.5 rounded-lg text-[11px] font-bold transition ${
                            canAfford
                              ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          Expand • {formatShortLKR(g.cost)}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ==================== LUXURY TAB ==================== */}
        {activeTab === 'luxury' && (
          <>
            <div className="rounded-xl bg-gradient-to-r from-amber-950/70 to-slate-900 border border-amber-400/35 p-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <Crown className="w-4 h-4" />
                  Personal Prestige Multiplier
                </div>
                <span className="font-display font-bold text-base text-white">
                  {econ.prestigeMultiplier.toFixed(2)}x
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-1">
                Collect watches, supercars & estates — each raises investor confidence and ALL income!
              </p>
            </div>

            <div className="grid grid-cols-5 gap-1">
              {(['all', 'watch', 'car', 'estate', 'toy'] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setLuxuryFilter(cat)}
                  className={`py-1.5 rounded-lg text-[10px] font-bold uppercase transition ${
                    luxuryFilter === cat
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-900 text-slate-400 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {LUXURY_CATALOG.filter((l) => luxuryFilter === 'all' || l.category === luxuryFilter).map(
                (item) => {
                  const owned = state.luxuryOwned.includes(item.id);
                  const canAfford = state.cash >= item.cost;
                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-3 transition ${
                        owned
                          ? 'bg-amber-950/30 border-amber-400/50'
                          : 'bg-slate-900/85 border-slate-700/80'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-white/20"
                          style={{ background: `linear-gradient(135deg, ${item.iconColor}, ${item.accentColor})` }}
                        >
                          {item.category === 'watch' ? (
                            <Watch className="w-5 h-5 text-white drop-shadow" />
                          ) : item.category === 'car' ? (
                            <Car className="w-5 h-5 text-white drop-shadow" />
                          ) : (
                            <Crown className="w-5 h-5 text-white drop-shadow" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-display font-bold text-sm text-white flex items-center justify-between gap-2">
                            <span className="truncate">{item.name}</span>
                            <span className="text-[10px] font-bold text-amber-300 shrink-0">
                              +{item.prestigeBonusPct}%
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-300 mt-0.5">{item.description}</p>
                        </div>
                      </div>
                      {owned ? (
                        <div className="mt-2 text-center py-1 rounded-lg bg-amber-400/15 text-amber-300 text-[11px] font-bold">
                          In Your Private Collection
                        </div>
                      ) : (
                        <button
                          disabled={!canAfford}
                          onClick={() => onBuyLuxury(item.id)}
                          className={`mt-2 w-full py-1.5 rounded-lg text-xs font-bold transition ${
                            canAfford
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          Acquire • {formatLKR(item.cost)}
                        </button>
                      )}
                    </div>
                  );
                }
              )}
            </div>
          </>
        )}

        {/* ==================== AEROSPACE / ROCKET TAB ==================== */}
        {activeTab === 'aerospace' && (
          <>
            {/* Live Orbit Tracker */}
            <div className="rounded-xl bg-[#090d1f] border border-purple-400/45 p-3 text-center">
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="font-bold text-purple-300 flex items-center gap-1">
                  <Satellite className="w-3.5 h-3.5" />
                  Orbit Tracker
                </span>
                <span className="text-amber-300 font-bold">
                  {state.launchedSatellites.length} / {TOTAL_SATELLITES} Satellites
                </span>
              </div>
              <svg viewBox="0 0 260 110" className="w-full h-24">
                <circle cx="130" cy="55" r="24" fill="#0e7490" stroke="#38bdf8" strokeWidth="1.2" />
                <path d="M123 44 Q132 48 135 60 Q128 65 120 55 Z" fill="#22c55e" />
                <ellipse cx="130" cy="55" rx="68" ry="26" fill="none" stroke="#475569" strokeDasharray="3 4" />
                <ellipse cx="130" cy="55" rx="95" ry="38" fill="none" stroke="#334155" strokeDasharray="2 5" />
                {AEROSPACE_CATALOG.filter((a) => a.kind === 'satellite').map((sat, i) => {
                  const active = state.launchedSatellites.includes(sat.id);
                  const angle = (i * 1.25 + state.gameTime * 0.4) % (Math.PI * 2);
                  const rx = i % 2 === 0 ? 68 : 95;
                  const ry = i % 2 === 0 ? 26 : 38;
                  const sx = 130 + Math.cos(angle) * rx;
                  const sy = 55 + Math.sin(angle) * ry;
                  return active ? (
                    <g key={sat.id}>
                      <circle cx={sx} cy={sy} r="5" fill={sat.orbitColor || '#fde047'} opacity="0.35" />
                      <circle cx={sx} cy={sy} r="3" fill={sat.orbitColor || '#fde047'} />
                    </g>
                  ) : null;
                })}
              </svg>
              <button
                onClick={onFocusSpaceport}
                className="text-[10px] font-bold text-sky-300 hover:text-amber-300 underline"
              >
                Center Camera on Southern Spaceport
              </button>
            </div>

            {!state.unlockedHubs.includes('spaceport') ? (
              (() => {
                const sp = HUB_CATALOG.find((h) => h.id === 'spaceport')!;
                const canAfford = state.cash >= sp.cost;
                return (
                  <div className="rounded-xl bg-gradient-to-br from-purple-950/90 to-slate-900 border border-purple-400/50 p-4 space-y-2.5">
                    <div className="font-display font-bold text-base text-white flex items-center gap-2">
                      <Rocket className="w-5 h-5 text-purple-300" />
                      Launch Ceylon Aerospace!
                    </div>
                    <p className="text-xs text-slate-300">{sp.description}</p>
                    <button
                      disabled={!canAfford}
                      onClick={() => onUnlockHub('spaceport')}
                      className={`w-full py-2.5 rounded-xl font-bold text-sm transition ${
                        canAfford
                          ? 'bg-gradient-to-r from-purple-500 to-amber-400 text-slate-950'
                          : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      Build Spaceport • {formatLKR(sp.cost)}
                    </button>
                  </div>
                );
              })()
            ) : (
              <div className="space-y-2">
                {AEROSPACE_CATALOG.map((item) => {
                  const isSat = item.kind === 'satellite';
                  const owned = isSat
                    ? state.launchedSatellites.includes(item.id)
                    : state.aerospaceOwned.includes(item.id);
                  const reqMet =
                    !item.requiresId ||
                    state.aerospaceOwned.includes(item.requiresId) ||
                    state.launchedSatellites.includes(item.requiresId);
                  const canAfford = state.cash >= item.cost && reqMet && !state.launchState.active;

                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-3 transition ${
                        owned
                          ? 'bg-purple-950/35 border-purple-400/50'
                          : reqMet
                            ? 'bg-slate-900/85 border-slate-700'
                            : 'bg-slate-900/45 border-slate-800 opacity-60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-display font-bold text-sm text-white flex items-center gap-1.5">
                            {isSat ? (
                              <Satellite className="w-3.5 h-3.5 text-amber-300" />
                            ) : (
                              <Rocket className="w-3.5 h-3.5 text-purple-300" />
                            )}
                            {item.name}
                          </div>
                          <div className="text-[10px] uppercase font-bold text-purple-300">
                            {item.kind}
                            {item.launchBounty ? ` • Bounty +${formatShortLKR(item.launchBounty)}` : ''}
                          </div>
                        </div>
                        <span className="text-[11px] font-bold text-emerald-300">
                          {formatRate(item.baseIncome * econ.prestigeMultiplier)}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 mt-1">{item.description}</p>
                      {owned ? (
                        <div className="mt-2 text-center py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
                          {isSat ? 'In Orbit!' : 'Operational'}
                        </div>
                      ) : !reqMet ? (
                        <div className="mt-2 flex items-center justify-center gap-1 py-1 text-[11px] text-slate-400">
                          <Lock className="w-3 h-3" /> Complete previous aerospace tier first
                        </div>
                      ) : (
                        <button
                          disabled={!canAfford}
                          onClick={() => onBuyAerospace(item.id)}
                          className={`mt-2 w-full py-2 rounded-lg text-xs font-bold transition ${
                            canAfford
                              ? isSat
                                ? 'bg-gradient-to-r from-orange-500 to-amber-400 hover:brightness-110 text-slate-950'
                                : 'bg-purple-500 hover:bg-purple-400 text-slate-950'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {isSat ? 'LAUNCH SATELLITE' : 'Construct'} • {formatLKR(item.cost)}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* ==================== FINANCE / ROI ANALYTICS TAB ==================== */}
        {activeTab === 'finance' && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-slate-900/90 border border-slate-700 p-2.5">
                <div className="text-[10px] text-slate-400 uppercase">Empire Worth</div>
                <div className="font-display font-bold text-amber-300 text-sm">
                  {formatLKR(econ.empireWorth)}
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-slate-700 p-2.5">
                <div className="text-[10px] text-slate-400 uppercase">Total Invested</div>
                <div className="font-display font-bold text-sky-300 text-sm">
                  {formatLKR(econ.totalInvested)}
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-slate-700 p-2.5">
                <div className="text-[10px] text-slate-400 uppercase">Gross Income</div>
                <div className="font-display font-bold text-emerald-300 text-sm">
                  {formatRate(econ.totalGross)}
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/90 border border-slate-700 p-2.5">
                <div className="text-[10px] text-slate-400 uppercase">Wages + Upkeep</div>
                <div className="font-display font-bold text-rose-300 text-sm">
                  -{formatShortLKR(econ.totalWages + econ.totalUpkeep + econ.loanInterest)}/s
                </div>
              </div>
            </div>

            {/* Active Multipliers */}
            <div className="rounded-xl bg-slate-900/85 border border-slate-800 p-3 space-y-1.5 text-xs">
              <div className="text-[11px] font-bold uppercase text-amber-300 mb-1">Active Multipliers</div>
              <div className="flex justify-between">
                <span className="text-slate-400">Van / Freight Boost</span>
                <span className="text-emerald-300 font-bold">{econ.vanFreightMultiplier.toFixed(2)}x</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Bus Fleet Boost</span>
                <span className="text-emerald-300 font-bold">{econ.busMultiplier.toFixed(2)}x</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Global Network</span>
                <span className="text-sky-300 font-bold">{econ.globalMultiplier.toFixed(2)}x</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Luxury Prestige</span>
                <span className="text-amber-300 font-bold">{econ.prestigeMultiplier.toFixed(2)}x</span>
              </div>
              {econ.globalMarineMultiplier > 1 && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Marine Synergy</span>
                  <span className="text-cyan-300 font-bold">{econ.globalMarineMultiplier.toFixed(2)}x</span>
                </div>
              )}
              {econ.globalAviationMultiplier > 1 && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Aviation Synergy</span>
                  <span className="text-sky-300 font-bold">{econ.globalAviationMultiplier.toFixed(2)}x</span>
                </div>
              )}
              {econ.globalWarehouseMultiplier > 1 && (
                <div className="flex justify-between">
                  <span className="text-slate-400">AI Warehouse Boost</span>
                  <span className="text-emerald-300 font-bold">{econ.globalWarehouseMultiplier.toFixed(2)}x</span>
                </div>
              )}
              {econ.upkeepMultiplier < 1 && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Green Energy Upkeep</span>
                  <span className="text-lime-300 font-bold">-{Math.round((1 - econ.upkeepMultiplier) * 100)}%</span>
                </div>
              )}
              {econ.satelliteBountyMultiplier > 1 && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Launch Bounty Pact</span>
                  <span className="text-purple-300 font-bold">{econ.satelliteBountyMultiplier.toFixed(2)}x</span>
                </div>
              )}
            </div>

            {/* ROI Breakdown by Division */}
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                Income Per Investment Breakdown
              </div>
              {(Object.keys(DIVISION_LABELS) as DivisionId[]).map((divId) => {
                const m = econ.byDivision[divId];
                const share = econ.totalGross > 0 ? Math.min(100, (Math.max(0, m.net) / econ.totalGross) * 100) : 0;
                return (
                  <div key={divId} className="rounded-xl bg-slate-900/75 border border-slate-800 p-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-white">{DIVISION_LABELS[divId]}</span>
                      <span className="text-emerald-300 font-bold">{formatRate(m.net)}</span>
                    </div>
                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden my-1.5">
                      <div
                        className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 rounded-full"
                        style={{ width: `${Math.max(share, m.count > 0 ? 4 : 0)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>Invested: {formatShortLKR(m.invested)}</span>
                      <span className="text-sky-300 font-semibold">
                        ROI: {m.invested > 0 ? `${m.roiPerMin.toFixed(1)}%/m` : '—'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bank of Ceylon Loan Facility */}
            <div className="rounded-xl bg-slate-900/85 border border-sky-400/30 p-3 space-y-2">
              <div className="flex justify-between items-center">
                <div className="text-xs font-bold text-white">Expansion Bank Loan</div>
                <span className="text-[11px] font-bold text-rose-300">
                  Debt: {formatLKR(state.loanBalance)}
                </span>
              </div>
              <p className="text-[10px] text-slate-400">
                1.5%/min interest. Use smart leverage to unlock fleets faster!
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {[100_000, 1_000_000].map((amt) => (
                  <button
                    key={`borrow-${amt}`}
                    onClick={() => onTakeLoan(amt)}
                    className="py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-sky-200 text-[11px] font-bold"
                  >
                    Borrow {formatShortLKR(amt)}
                  </button>
                ))}
                <button
                  disabled={state.loanBalance <= 0 || state.cash <= 0}
                  onClick={() => onRepayLoan(state.loanBalance)}
                  className="col-span-2 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 disabled:opacity-40 border border-emerald-400/40 text-emerald-200 text-[11px] font-bold"
                >
                  Repay All Debt
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
