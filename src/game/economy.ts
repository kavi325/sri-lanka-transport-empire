import {
  AEROSPACE_CATALOG,
  DRIVER_TIERS,
  EMPIRE_TITLES,
  GLOBAL_HUB_CATALOG,
  HUB_CATALOG,
  LUXURY_CATALOG,
  MILESTONES,
  REGIONAL_FLEET_CATALOG,
  REGIONAL_PROJECT_MAP,
  VEHICLE_CATALOG,
  WAREHOUSE_CATALOG,
} from '../data/catalog';
import type {
  DivisionId,
  DivisionMetrics,
  DriverTier,
  EconomySummary,
  GameState,
  RegionalHubState,
  RegionalVehicleKind,
  VehicleDef,
} from '../types/game';

export const VEHICLE_MAP = new Map(VEHICLE_CATALOG.map((v) => [v.id, v]));
export const WAREHOUSE_MAP = new Map(WAREHOUSE_CATALOG.map((w) => [w.id, w]));
export const HUB_MAP = new Map(HUB_CATALOG.map((h) => [h.id, h]));
export const GLOBAL_HUB_MAP = new Map(GLOBAL_HUB_CATALOG.map((g) => [g.id, g]));
export const LUXURY_MAP = new Map(LUXURY_CATALOG.map((l) => [l.id, l]));
export const AEROSPACE_MAP = new Map(AEROSPACE_CATALOG.map((a) => [a.id, a]));

export function getVehicleDef(id: string): VehicleDef | undefined {
  return VEHICLE_MAP.get(id);
}

export function getVehicleCostWithScaling(defId: string, ownedCount: number): number {
  const def = VEHICLE_MAP.get(defId);
  if (!def) return 0;
  // Gentle 8% scaling per duplicate unit so progression stays dynamic
  return Math.round(def.cost * Math.pow(1.08, ownedCount));
}

export function getWarehouseUpgradeCost(defId: string, currentLevel: number): number {
  const def = WAREHOUSE_MAP.get(defId);
  if (!def) return 0;
  return Math.round(def.cost * 0.75 * Math.pow(1.65, currentLevel - 1));
}

export function getDriverTierRank(tier: DriverTier): number {
  return DRIVER_TIERS[tier].rank;
}

export function createEmptyDivisionMetrics(): Record<DivisionId, DivisionMetrics> {
  const ids: DivisionId[] = [
    'vans',
    'warehouses',
    'buses',
    'freight',
    'marine',
    'aviation',
    'global',
    'aerospace',
  ];
  return ids.reduce(
    (acc, id) => {
      acc[id] = { gross: 0, upkeep: 0, wages: 0, net: 0, invested: 0, roiPerMin: 0, count: 0 };
      return acc;
    },
    {} as Record<DivisionId, DivisionMetrics>
  );
}

export function getRegionalVehicleCost(hubId: string, kind: RegionalVehicleKind, owned: number): number {
  const hub = GLOBAL_HUB_MAP.get(hubId);
  const def = REGIONAL_FLEET_CATALOG.find((r) => r.id === kind);
  if (!hub || !def) return 0;
  return Math.round(hub.cost * def.costMult * Math.pow(1.12, owned));
}

export function getOrEmptyRegionalState(state: GameState, hubId: string): RegionalHubState {
  const existing = state.regionalData?.[hubId];
  if (existing) return existing;
  return {
    fleet: { courier: 0, transit: 0, heavy: 0 },
    projects: [],
    invested: 0,
    localDispatches: 0,
  };
}

export function computeRegionalHubStats(state: GameState, hubId: string, econ?: EconomySummary) {
  const hub = GLOBAL_HUB_MAP.get(hubId);
  if (!hub) return { gross: 0, upkeep: 0, net: 0, regionalBoostMult: 1 };
  const rState = getOrEmptyRegionalState(state, hubId);

  let regionalBoostPct = 0;
  let projectGross = 0;
  for (const pId of rState.projects) {
    const p = REGIONAL_PROJECT_MAP.get(pId);
    if (!p) continue;
    projectGross += p.baseIncome;
    regionalBoostPct += p.effect.regionalBoostPct || 0;
  }

  let fleetGross = 0;
  let fleetUpkeep = 0;
  for (const def of REGIONAL_FLEET_CATALOG) {
    const count = rState.fleet[def.id] || 0;
    if (count > 0) {
      fleetGross += hub.baseIncome * def.incomeMult * count;
      fleetUpkeep += hub.baseIncome * def.incomeMult * def.upkeepRatio * count;
    }
  }

  const regionalBoostMult = 1 + regionalBoostPct / 100;
  const prestigeMult = econ?.prestigeMultiplier ?? 1;
  const upkeepMult = econ?.upkeepMultiplier ?? 1;

  const gross = (hub.baseIncome + fleetGross + projectGross) * regionalBoostMult * prestigeMult;
  const upkeep = fleetUpkeep * upkeepMult;
  return { gross, upkeep, net: gross - upkeep, regionalBoostMult };
}

export function computeEconomy(state: GameState): EconomySummary {
  const byDivision = createEmptyDivisionMetrics();

  // Gather ALL cross-empire synergy bonuses from regional megaprojects!
  let projMarinePct = 0;
  let projAviationPct = 0;
  let projWarehousePct = 0;
  let projPrestigePct = 0;
  let projGlobalIncomePct = 0;
  let projUpkeepRedPct = 0;
  let projSatBountyPct = 0;
  let projOrbitalIncomePct = 0;

  for (const gId of state.globalHubs) {
    const rState = state.regionalData?.[gId];
    if (!rState) continue;
    for (const pId of rState.projects) {
      const p = REGIONAL_PROJECT_MAP.get(pId);
      if (!p) continue;
      projMarinePct += p.effect.globalMarineBoostPct || 0;
      projAviationPct += p.effect.globalAviationBoostPct || 0;
      projWarehousePct += p.effect.globalWarehouseBoostPct || 0;
      projPrestigePct += p.effect.globalPrestigeBoostPct || 0;
      projGlobalIncomePct += p.effect.globalIncomeBoostPct || 0;
      projUpkeepRedPct += p.effect.upkeepReductionPct || 0;
      projSatBountyPct += p.effect.satelliteBountyBoostPct || 0;
      projOrbitalIncomePct += p.effect.orbitalIncomeBoostPct || 0;
    }
  }

  const globalMarineMultiplier = 1 + projMarinePct / 100;
  const globalAviationMultiplier = 1 + projAviationPct / 100;
  const globalWarehouseMultiplier = 1 + projWarehousePct / 100;
  const upkeepMultiplier = Math.max(0.45, 1 - projUpkeepRedPct / 100);
  const satelliteBountyMultiplier = 1 + projSatBountyPct / 100;
  const orbitalIncomeMultiplier = 1 + projOrbitalIncomePct / 100;

  // Compute global, prestige, and warehouse multipliers
  let globalBonusPct = 0;
  for (const gId of state.globalHubs) {
    const g = GLOBAL_HUB_MAP.get(gId);
    if (g) globalBonusPct += g.globalBoostPct;
  }
  const globalMultiplier = (1 + globalBonusPct / 100) * (1 + projGlobalIncomePct / 100);

  let prestigeBonusPct = projPrestigePct;
  for (const lId of state.luxuryOwned) {
    const l = LUXURY_MAP.get(lId);
    if (l) prestigeBonusPct += l.prestigeBonusPct;
  }
  const prestigeMultiplier = 1 + prestigeBonusPct / 100;

  let vanBoostPct = 0;
  let freightBoostPct = 0;
  let busBoostPct = 0;
  let allBoostPct = 0;

  for (const wh of state.warehouses) {
    const def = WAREHOUSE_MAP.get(wh.defId);
    if (!def) continue;
    const levelMult = 1 + (wh.level - 1) * 0.45;
    const boost = def.fleetBoostPct * levelMult;
    if (def.boostTarget === 'vans') vanBoostPct += boost;
    if (def.boostTarget === 'freight') freightBoostPct += boost;
    if (def.boostTarget === 'all_land') {
      vanBoostPct += boost;
      freightBoostPct += boost;
      busBoostPct += boost;
    }
    if (def.boostTarget === 'all') {
      allBoostPct += boost;
    }

    const whGross = def.baseIncome * levelMult * globalMultiplier * prestigeMultiplier * globalWarehouseMultiplier;
    const whUpkeep = def.upkeep * (1 + (wh.level - 1) * 0.25) * upkeepMultiplier;
    byDivision.warehouses.gross += whGross;
    byDivision.warehouses.upkeep += whUpkeep;
    byDivision.warehouses.count += 1;
  }

  const fleetMultiplier = (1 + allBoostPct / 100) * globalMultiplier * prestigeMultiplier;
  const vanMultiplier = (1 + vanBoostPct / 100) * fleetMultiplier;
  const busMultiplier = (1 + busBoostPct / 100) * fleetMultiplier;
  const freightMultiplier = (1 + freightBoostPct / 100) * fleetMultiplier;

  // Map drivers by ID for fast lookup
  const driverMap = new Map(state.drivers.map((d) => [d.id, d]));

  let vacantSeats = 0;
  for (const v of state.vehicles) {
    const def = VEHICLE_MAP.get(v.defId);
    if (!def) continue;

    const assignedDrivers = v.driverIds
      .map((id) => driverMap.get(id))
      .filter((d): d is NonNullable<typeof d> => Boolean(d));

    const filled = assignedDrivers.length;
    const needed = def.driversNeeded;
    if (filled < needed) vacantSeats += needed - filled;

    // Staffing efficiency: 0 drivers = 25% autonomous idle trickle, full = 100% + avg driver bonus!
    let staffEfficiency = 0.25;
    let totalWages = 0;
    if (filled > 0) {
      const ratio = Math.min(1, filled / needed);
      let bonusSum = 0;
      for (const d of assignedDrivers) {
        totalWages += d.wage;
        bonusSum += d.bonusPct;
        // Tier matching bonus if driver is higher rank than min
        const rankDiff = getDriverTierRank(d.tier) - getDriverTierRank(def.minDriverTier);
        if (rankDiff > 0) bonusSum += rankDiff * 8;
        if (rankDiff < 0) bonusSum -= 12;
      }
      const avgBonus = bonusSum / filled;
      staffEfficiency = Math.max(0.35, ratio * (1 + avgBonus / 100));
    }

    let catMult = fleetMultiplier;
    if (v.category === 'vans') catMult = vanMultiplier;
    else if (v.category === 'buses') catMult = busMultiplier;
    else if (v.category === 'freight') catMult = freightMultiplier;
    else if (v.category === 'marine') catMult = fleetMultiplier * globalMarineMultiplier;
    else if (v.category === 'aviation') catMult = fleetMultiplier * globalAviationMultiplier;

    const gross = def.baseIncome * staffEfficiency * catMult;
    const upkeep = def.upkeep * (filled > 0 ? 1 : 0.35) * upkeepMultiplier;

    byDivision[v.category].gross += gross;
    byDivision[v.category].upkeep += upkeep;
    byDivision[v.category].wages += totalWages;
    byDivision[v.category].count += 1;
  }

  // Unassigned drivers still draw base standby salary (50%)
  let unassignedDrivers = 0;
  for (const d of state.drivers) {
    if (!d.assignedVehicleId) {
      unassignedDrivers += 1;
      byDivision.vans.wages += d.wage * 0.5;
    }
  }

  // Unlocked regional hubs (Port, BIA, Spaceport)
  for (const hubId of state.unlockedHubs) {
    const hub = HUB_MAP.get(hubId);
    if (!hub) continue;
    const div: DivisionId =
      hubId === 'colombo_port' ? 'marine' : hubId === 'bia_airport' ? 'aviation' : 'aerospace';
    byDivision[div].gross += hub.baseIncome * globalMultiplier * prestigeMultiplier;
  }

  // Global hubs + their local fleets + their unique megaprojects!
  for (const gId of state.globalHubs) {
    const g = GLOBAL_HUB_MAP.get(gId);
    if (!g) continue;
    const rState = getOrEmptyRegionalState(state, gId);
    let regionalBoostPct = 0;
    let projDirect = 0;
    for (const pId of rState.projects) {
      const p = REGIONAL_PROJECT_MAP.get(pId);
      if (!p) continue;
      projDirect += p.baseIncome;
      regionalBoostPct += p.effect.regionalBoostPct || 0;
    }

    let fleetGross = 0;
    let fleetUpkeep = 0;
    for (const rf of REGIONAL_FLEET_CATALOG) {
      const cnt = rState.fleet[rf.id] || 0;
      if (cnt > 0) {
        fleetGross += g.baseIncome * rf.incomeMult * cnt;
        fleetUpkeep += g.baseIncome * rf.incomeMult * rf.upkeepRatio * cnt;
      }
    }

    const rMult = 1 + regionalBoostPct / 100;
    byDivision.global.gross += (g.baseIncome + fleetGross + projDirect) * rMult * prestigeMultiplier;
    byDivision.global.upkeep += fleetUpkeep * upkeepMultiplier;
    byDivision.global.count += 1;
  }

  // Aerospace facilities & rockets
  for (const aId of state.aerospaceOwned) {
    const a = AEROSPACE_MAP.get(aId);
    if (!a) continue;
    byDivision.aerospace.gross += a.baseIncome * prestigeMultiplier * orbitalIncomeMultiplier;
    byDivision.aerospace.count += 1;
  }

  // Launched satellites
  for (const sId of state.launchedSatellites) {
    const s = AEROSPACE_MAP.get(sId);
    if (!s) continue;
    byDivision.aerospace.gross +=
      s.baseIncome * prestigeMultiplier * globalMultiplier * orbitalIncomeMultiplier;
    byDivision.aerospace.count += 1;
  }

  // Astronaut flight director bonus to aerospace
  const astronauts = state.drivers.filter((d) => d.tier === 'astronaut').length;
  if (astronauts > 0 && byDivision.aerospace.gross > 0) {
    byDivision.aerospace.gross *= 1 + Math.min(1.5, astronauts * 0.15);
  }

  let totalGross = 0;
  let totalUpkeep = 0;
  let totalWages = 0;
  let totalInvested = 0;

  (Object.keys(byDivision) as DivisionId[]).forEach((id) => {
    const div = byDivision[id];
    div.invested = state.investedByDivision[id] || 0;
    div.net = div.gross - div.upkeep - div.wages;
    div.roiPerMin = div.invested > 0 ? (div.net * 60 * 100) / div.invested : 0;
    totalGross += div.gross;
    totalUpkeep += div.upkeep;
    totalWages += div.wages;
    totalInvested += div.invested;
  });

  // Loan interest: 1.5% per minute of loan balance
  const loanInterest = (state.loanBalance * 0.015) / 60;
  const netIncome = totalGross - totalUpkeep - totalWages - loanInterest;

  // Luxury value counted in empire net worth
  let luxuryWorth = 0;
  for (const lId of state.luxuryOwned) {
    const l = LUXURY_MAP.get(lId);
    if (l) luxuryWorth += l.cost;
  }

  const empireWorth = Math.max(0, state.cash + totalInvested * 0.85 + luxuryWorth - state.loanBalance);
  const overallRoiPerMin = totalInvested > 0 ? (netIncome * 60 * 100) / totalInvested : 0;

  let title = EMPIRE_TITLES[0].title;
  for (const t of EMPIRE_TITLES) {
    if (empireWorth >= t.worth) title = t.title;
  }

  let nextMilestone: EconomySummary['nextMilestone'] = null;
  for (const m of MILESTONES) {
    if (empireWorth < m.target) {
      nextMilestone = {
        name: m.name,
        target: m.target,
        progress: Math.min(1, empireWorth / m.target),
      };
      break;
    }
  }

  return {
    totalGross,
    totalUpkeep,
    totalWages,
    loanInterest,
    netIncome,
    totalInvested,
    empireWorth,
    overallRoiPerMin,
    fleetMultiplier,
    vanFreightMultiplier: freightMultiplier,
    busMultiplier,
    globalMultiplier,
    prestigeMultiplier,
    globalMarineMultiplier,
    globalAviationMultiplier,
    globalWarehouseMultiplier,
    upkeepMultiplier,
    satelliteBountyMultiplier,
    orbitalIncomeMultiplier,
    unassignedDrivers,
    vacantSeats,
    byDivision,
    title,
    nextMilestone,
  };
}

export function getSuggestedDriverTier(vehicleDef: VehicleDef): DriverTier {
  return vehicleDef.minDriverTier;
}
