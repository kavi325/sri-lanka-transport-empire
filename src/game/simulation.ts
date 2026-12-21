import {
  AEROSPACE_CATALOG,
  AVATAR_COLORS,
  CONTRACT_TEMPLATES,
  DRIVER_TIERS,
  GLOBAL_HUB_CATALOG,
  HUB_CATALOG,
  LUXURY_CATALOG,
  REGIONAL_FLEET_NAMES,
  REGIONAL_PROJECT_MAP,
  SRI_LANKAN_DRIVER_NAMES,
  TOTAL_SATELLITES,
  VEHICLE_CATALOG,
  WAREHOUSE_CATALOG,
} from '../data/catalog';
import type {
  ActiveContract,
  DivisionId,
  DriverInstance,
  DriverTier,
  GameState,
  HubId,
  RegionalVehicleKind,
  VehicleCategory,
  VehicleInstance,
} from '../types/game';
import { formatShortLKR } from '../utils/format';
import { sound } from '../utils/sound';
import {
  AEROSPACE_MAP,
  computeEconomy,
  computeRegionalHubStats,
  getDriverTierRank,
  getOrEmptyRegionalState,
  getRegionalVehicleCost,
  getVehicleCostWithScaling,
  getWarehouseUpgradeCost,
  GLOBAL_HUB_MAP,
  HUB_MAP,
  LUXURY_MAP,
  VEHICLE_MAP,
  WAREHOUSE_MAP,
} from './economy';
import {
  AIR_ROUTES,
  ALL_BUILD_PLOTS,
  BUS_ROUTES,
  DEPOT_POS,
  FREIGHT_ROUTES,
  getGlobalIslandById,
  MARINE_ROUTES,
  SPACEPORT_POS,
  VAN_ROUTES,
} from './mapData';

export const SAVE_KEY = 'sl_transport_empire_save_v1';

function getRoutesForCategory(cat: VehicleCategory) {
  switch (cat) {
    case 'vans':
      return VAN_ROUTES;
    case 'buses':
      return BUS_ROUTES;
    case 'freight':
      return FREIGHT_ROUTES;
    case 'marine':
      return MARINE_ROUTES;
    case 'aviation':
      return AIR_ROUTES;
  }
}

export function createInitialState(): GameState {
  const starterDriver: DriverInstance = {
    id: 'drv-1',
    name: 'Kasun Perera',
    tier: 'rookie',
    wage: DRIVER_TIERS.rookie.wage,
    bonusPct: DRIVER_TIERS.rookie.bonusPct,
    assignedVehicleId: 'veh-1',
    hireCost: 0,
    avatarColor: AVATAR_COLORS[0],
  };

  const starterVan: VehicleInstance = {
    id: 'veh-1',
    defId: 'mini_van',
    category: 'vans',
    driverIds: ['drv-1'],
    routeIndex: 0,
    segmentProgress: 0.25,
    dir: 1,
    x: DEPOT_POS.x,
    y: DEPOT_POS.y,
    angle: 0,
    bobOffset: 0,
  };

  return {
    version: 1,
    cash: 100_000,
    totalEarned: 0,
    totalSpent: 0,
    gameTime: 0,
    day: 1,
    speed: 1,
    muted: false,

    vehicles: [starterVan],
    drivers: [starterDriver],
    warehouses: [],
    unlockedHubs: [],
    globalHubs: [],
    regionalData: {},
    luxuryOwned: [],
    aerospaceOwned: [],
    launchedSatellites: [],

    loanBalance: 0,
    dispatchCombo: 0,
    lastDispatchTime: -10,

    activeContract: null,
    nextContractAt: 22,
    launchState: {
      active: false,
      phase: 'idle',
      satelliteId: null,
      satelliteName: '',
      timer: 0,
      altitude: 0,
      countdownSec: 3,
      bounty: 0,
    },
    victoryDismissed: false,
    hasWon: false,

    investedByDivision: {
      vans: 85_000,
      warehouses: 0,
      buses: 0,
      freight: 0,
      marine: 0,
      aviation: 0,
      global: 0,
      aerospace: 0,
    },
    driverHireSpent: 0,
    lifetimeDispatches: 0,
    lifetimeLaunches: 0,
    nextIdCounter: 2,

    floatingTexts: [],
    notifications: [
      {
        id: 1,
        title: 'Welcome to Colombo!',
        body: 'You start with 100,000 LKR & 1 Delivery Van. Click the Depot to dispatch express deliveries!',
        tone: 'gold',
        createdAt: 0,
      },
    ],
    particles: [],
    unlockRipples: [],
    screenShake: 0,
  };
}

export function pushNotification(
  state: GameState,
  title: string,
  body: string,
  tone: 'gold' | 'emerald' | 'sky' | 'rose' | 'purple' = 'gold'
) {
  const id = state.nextIdCounter++;
  state.notifications.unshift({ id, title, body, tone, createdAt: state.gameTime });
  if (state.notifications.length > 4) state.notifications.length = 4;
}

export function addFloatingText(
  state: GameState,
  gridX: number,
  gridY: number,
  text: string,
  color = '#fde047',
  zOffset = 22
) {
  if (state.floatingTexts.length > 35) state.floatingTexts.shift();
  state.floatingTexts.push({
    id: state.nextIdCounter++,
    gridX,
    gridY,
    zOffset,
    text,
    color,
    life: 0,
    maxLife: 1.5,
  });
}

function autoAssignDriverToVacantVehicle(state: GameState, driver: DriverInstance): boolean {
  // Prefer vehicles matching driver's tier or needing drivers with highest base income
  const vacant = state.vehicles
    .map((v) => {
      const def = VEHICLE_MAP.get(v.defId);
      if (!def) return null;
      if (v.driverIds.length >= def.driversNeeded) return null;
      return { v, def };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  if (vacant.length === 0) return false;

  // Sort: exact/higher rank fit first, then higher base income
  const driverRank = getDriverTierRank(driver.tier);
  vacant.sort((a, b) => {
    const aFit = driverRank >= getDriverTierRank(a.def.minDriverTier) ? 1 : 0;
    const bFit = driverRank >= getDriverTierRank(b.def.minDriverTier) ? 1 : 0;
    if (aFit !== bFit) return bFit - aFit;
    return b.def.baseIncome - a.def.baseIncome;
  });

  const target = vacant[0].v;
  target.driverIds.push(driver.id);
  driver.assignedVehicleId = target.id;
  return true;
}

export function autoAssignAllIdleDrivers(state: GameState): number {
  let assigned = 0;
  for (const d of state.drivers) {
    if (!d.assignedVehicleId) {
      if (autoAssignDriverToVacantVehicle(state, d)) assigned++;
    }
  }
  return assigned;
}

export function hireDriver(state: GameState, tier: DriverTier, targetVehicleId?: string): boolean {
  const cfg = DRIVER_TIERS[tier];
  if (state.cash < cfg.hireCost) {
    sound.playError();
    return false;
  }

  state.cash -= cfg.hireCost;
  state.totalSpent += cfg.hireCost;
  state.driverHireSpent += cfg.hireCost;

  const idNum = state.nextIdCounter++;
  const name = SRI_LANKAN_DRIVER_NAMES[(idNum * 7) % SRI_LANKAN_DRIVER_NAMES.length];
  const color = AVATAR_COLORS[idNum % AVATAR_COLORS.length];

  const driver: DriverInstance = {
    id: `drv-${idNum}`,
    name,
    tier,
    wage: cfg.wage,
    bonusPct: cfg.bonusPct,
    assignedVehicleId: null,
    hireCost: cfg.hireCost,
    avatarColor: color,
  };

  state.drivers.push(driver);

  if (targetVehicleId) {
    const veh = state.vehicles.find((v) => v.id === targetVehicleId);
    const def = veh ? VEHICLE_MAP.get(veh.defId) : undefined;
    if (veh && def && veh.driverIds.length < def.driversNeeded) {
      veh.driverIds.push(driver.id);
      driver.assignedVehicleId = veh.id;
    } else {
      autoAssignDriverToVacantVehicle(state, driver);
    }
  } else {
    autoAssignDriverToVacantVehicle(state, driver);
  }

  sound.playBuy();
  const statusMsg = driver.assignedVehicleId ? 'Assigned immediately!' : 'On standby in roster.';
  pushNotification(state, `Hired ${name}`, `${cfg.label} (+${cfg.bonusPct}% yield) • ${statusMsg}`, 'sky');
  return true;
}

export function assignDriverToVehicle(state: GameState, driverId: string, vehicleId: string | null): boolean {
  const driver = state.drivers.find((d) => d.id === driverId);
  if (!driver) return false;

  // Remove from previous vehicle
  if (driver.assignedVehicleId) {
    const prev = state.vehicles.find((v) => v.id === driver.assignedVehicleId);
    if (prev) prev.driverIds = prev.driverIds.filter((id) => id !== driver.id);
    driver.assignedVehicleId = null;
  }

  if (vehicleId) {
    const next = state.vehicles.find((v) => v.id === vehicleId);
    const def = next ? VEHICLE_MAP.get(next.defId) : undefined;
    if (!next || !def || next.driverIds.length >= def.driversNeeded) return false;
    next.driverIds.push(driver.id);
    driver.assignedVehicleId = next.id;
  }
  return true;
}

export function buyVehicle(state: GameState, defId: string, alsoHireDriver = false): boolean {
  const def = VEHICLE_MAP.get(defId);
  if (!def) return false;

  if (def.requiredHub && !state.unlockedHubs.includes(def.requiredHub)) {
    sound.playError();
    return false;
  }

  const ownedCount = state.vehicles.filter((v) => v.defId === defId).length;
  const cost = getVehicleCostWithScaling(defId, ownedCount);
  const driverCfg = DRIVER_TIERS[def.minDriverTier];
  const extraDriverCost = alsoHireDriver ? driverCfg.hireCost * def.driversNeeded : 0;

  if (state.cash < cost + extraDriverCost) {
    sound.playError();
    return false;
  }

  state.cash -= cost;
  state.totalSpent += cost;
  state.investedByDivision[def.category] += cost;

  const routes = getRoutesForCategory(def.category);
  const routeIndex = state.vehicles.length % routes.length;
  const startPt = routes[routeIndex][0];

  const vehicle: VehicleInstance = {
    id: `veh-${state.nextIdCounter++}`,
    defId: def.id,
    category: def.category,
    driverIds: [],
    routeIndex,
    segmentProgress: Math.random() * 0.5,
    dir: 1,
    x: startPt.x,
    y: startPt.y,
    angle: 0,
    bobOffset: Math.random() * Math.PI * 2,
  };

  state.vehicles.push(vehicle);

  if (alsoHireDriver) {
    for (let i = 0; i < def.driversNeeded; i++) {
      hireDriver(state, def.minDriverTier, vehicle.id);
    }
  } else {
    // Auto-pull idle drivers into the new vehicle
    autoAssignAllIdleDrivers(state);
    sound.playBuy();
  }

  addFloatingText(state, startPt.x, startPt.y, `NEW ${def.shortTag}!`, '#38bdf8', 32);
  pushNotification(
    state,
    `Purchased ${def.name}`,
    `Added to ${def.category.toUpperCase()} fleet for ${formatShortLKR(cost)} LKR.`,
    'emerald'
  );
  return true;
}

export function buildWarehouse(state: GameState, defId: string, plotX?: number, plotY?: number): boolean {
  const def = WAREHOUSE_MAP.get(defId);
  if (!def) return false;
  if (state.cash < def.cost) {
    sound.playError();
    return false;
  }

  let targetX = plotX;
  let targetY = plotY;
  if (targetX === undefined || targetY === undefined) {
    const freePlot = ALL_BUILD_PLOTS.find((p) => {
      if (p.globalHubId && !state.globalHubs.includes(p.globalHubId)) return false;
      return !state.warehouses.some((w) => w.tileX === p.x && w.tileY === p.y);
    });
    if (!freePlot) {
      pushNotification(state, 'All Plots Full', 'Upgrade warehouses or expand globally to unlock new land!', 'rose');
      sound.playError();
      return false;
    }
    targetX = freePlot.x;
    targetY = freePlot.y;
  } else {
    const plotDef = ALL_BUILD_PLOTS.find((p) => p.x === targetX && p.y === targetY);
    if (plotDef?.globalHubId && !state.globalHubs.includes(plotDef.globalHubId)) {
      sound.playError();
      return false;
    }
    if (state.warehouses.some((w) => w.tileX === targetX && w.tileY === targetY)) {
      sound.playError();
      return false;
    }
  }

  state.cash -= def.cost;
  state.totalSpent += def.cost;
  state.investedByDivision.warehouses += def.cost;

  state.warehouses.push({
    id: `wh-${state.nextIdCounter++}`,
    defId: def.id,
    tileX: targetX,
    tileY: targetY,
    level: 1,
    totalInvested: def.cost,
  });

  sound.playBuy();
  addFloatingText(state, targetX, targetY, `+${def.fleetBoostPct}% BOOST`, '#4ade80', 36);
  pushNotification(
    state,
    `Built ${def.name}`,
    `Storage fees active & +${def.fleetBoostPct}% fleet efficiency boost!`,
    'emerald'
  );
  return true;
}

export function upgradeWarehouse(state: GameState, warehouseId: string): boolean {
  const wh = state.warehouses.find((w) => w.id === warehouseId);
  if (!wh || wh.level >= 5) return false;
  const cost = getWarehouseUpgradeCost(wh.defId, wh.level);
  if (state.cash < cost) {
    sound.playError();
    return false;
  }

  state.cash -= cost;
  state.totalSpent += cost;
  state.investedByDivision.warehouses += cost;
  wh.level += 1;
  wh.totalInvested += cost;

  sound.playBuy();
  addFloatingText(state, wh.tileX, wh.tileY, `LVL ${wh.level}!`, '#fde047', 40);
  return true;
}

export function unlockHub(state: GameState, hubId: HubId): boolean {
  if (state.unlockedHubs.includes(hubId)) return false;
  const hub = HUB_MAP.get(hubId);
  if (!hub) return false;
  if (state.cash < hub.cost) {
    sound.playError();
    return false;
  }

  state.cash -= hub.cost;
  state.totalSpent += hub.cost;
  const div: DivisionId =
    hubId === 'colombo_port' ? 'marine' : hubId === 'bia_airport' ? 'aviation' : 'aerospace';
  state.investedByDivision[div] += hub.cost;
  state.unlockedHubs.push(hubId);

  sound.playFanfare();
  addFloatingText(state, hub.gridX, hub.gridY, 'UNLOCKED!', '#fde047', 45);
  pushNotification(state, `${hub.name} Open!`, hub.subtitle, 'gold');
  return true;
}

export function unlockGlobalHub(state: GameState, globalId: string): boolean {
  if (state.globalHubs.includes(globalId)) return false;
  const g = GLOBAL_HUB_MAP.get(globalId);
  if (!g) return false;
  if (state.cash < g.cost) {
    sound.playError();
    return false;
  }

  state.cash -= g.cost;
  state.totalSpent += g.cost;
  state.investedByDivision.global += g.cost;
  state.globalHubs.push(globalId);

  // Trigger dramatic expanding unlock ripple right over the newly unlocked island!
  const island = getGlobalIslandById(globalId);
  if (island) {
    state.unlockRipples.push({
      gridX: island.centerX,
      gridY: island.centerY,
      life: 0,
      maxLife: 2.2,
      color: '#38bdf8',
    });
    state.unlockRipples.push({
      gridX: island.centerX,
      gridY: island.centerY,
      life: -0.25,
      maxLife: 2.2,
      color: '#fbbf24',
    });
    addFloatingText(state, island.centerX, island.centerY, `${g.city.toUpperCase()} UNLOCKED!`, '#fde047', 58);
  }

  sound.playFanfare();
  pushNotification(
    state,
    `Global Land Unlocked: ${g.city}!`,
    `New island added across the sea! Build warehouses & click ${g.city} Terminal for trade bonuses (+${g.globalBoostPct}% empire boost).`,
    'purple'
  );
  return true;
}

export function ensureRegionalState(state: GameState, hubId: string) {
  if (!state.regionalData) state.regionalData = {};
  if (!state.regionalData[hubId]) {
    state.regionalData[hubId] = {
      fleet: { courier: 0, transit: 0, heavy: 0 },
      projects: [],
      invested: 0,
      localDispatches: 0,
    };
  }
  return state.regionalData[hubId];
}

export function buyRegionalVehicle(
  state: GameState,
  hubId: string,
  kind: RegionalVehicleKind
): boolean {
  if (!state.globalHubs.includes(hubId)) {
    sound.playError();
    return false;
  }
  const hub = GLOBAL_HUB_MAP.get(hubId);
  const isl = getGlobalIslandById(hubId);
  if (!hub || !isl) return false;

  const rState = ensureRegionalState(state, hubId);
  const owned = rState.fleet[kind] || 0;
  const cost = getRegionalVehicleCost(hubId, kind, owned);
  if (state.cash < cost) {
    sound.playError();
    return false;
  }

  state.cash -= cost;
  state.totalSpent += cost;
  state.investedByDivision.global += cost;
  rState.fleet[kind] = owned + 1;
  rState.invested += cost;

  const label = REGIONAL_FLEET_NAMES[hubId]?.[kind] || kind.toUpperCase();
  sound.playBuy();
  addFloatingText(state, isl.terminalX, isl.terminalY, `+1 ${label.toUpperCase()}!`, '#38bdf8', 46);
  pushNotification(
    state,
    `${hub.city}: New ${label}`,
    `Operating locally on ${hub.city} roads & docks!`,
    'emerald'
  );
  return true;
}

export function buyRegionalProject(state: GameState, hubId: string, projectId: string): boolean {
  if (!state.globalHubs.includes(hubId)) {
    sound.playError();
    return false;
  }
  const hub = GLOBAL_HUB_MAP.get(hubId);
  const proj = REGIONAL_PROJECT_MAP.get(projectId);
  const isl = getGlobalIslandById(hubId);
  if (!hub || !proj || proj.hubId !== hubId || !isl) return false;

  const rState = ensureRegionalState(state, hubId);
  if (rState.projects.includes(projectId)) return false;
  if (state.cash < proj.cost) {
    sound.playError();
    return false;
  }

  state.cash -= proj.cost;
  state.totalSpent += proj.cost;
  state.investedByDivision.global += proj.cost;
  rState.projects.push(projectId);
  rState.invested += proj.cost;

  // Dramatic visual celebration ripple over that island!
  state.unlockRipples.push({
    gridX: isl.centerX,
    gridY: isl.centerY,
    life: 0,
    maxLife: 2.0,
    color: '#fbbf24',
  });
  sound.playFanfare();
  addFloatingText(state, isl.centerX, isl.centerY, `${proj.name.toUpperCase()}!`, '#fde047', 64);
  pushNotification(
    state,
    `${hub.city} Megaproject Complete!`,
    `${proj.name} online — ${proj.badge}!`,
    'purple'
  );
  return true;
}

export function performGlobalHubDispatch(state: GameState, globalId: string): number {
  const g = GLOBAL_HUB_MAP.get(globalId);
  const isl = getGlobalIslandById(globalId);
  if (!g || !isl || !state.globalHubs.includes(globalId)) return 0;

  const econ = computeEconomy(state);
  const rStats = computeRegionalHubStats(state, globalId, econ);
  const rState = ensureRegionalState(state, globalId);
  const now = state.gameTime;
  if (now - state.lastDispatchTime < 3.5) {
    state.dispatchCombo = Math.min(5, state.dispatchCombo + 1);
  } else {
    state.dispatchCombo = 1;
  }
  state.lastDispatchTime = now;
  state.lifetimeDispatches += 1;
  rState.localDispatches += 1;

  // International hub dispatch scales with regional fleet + megaprojects + combo!
  const bonus = Math.round(
    Math.max(rStats.net * 4.0, econ.netIncome * 2.2) * (1 + (state.dispatchCombo - 1) * 0.25)
  );
  state.cash += bonus;
  state.totalEarned += bonus;
  const comboTag = state.dispatchCombo > 1 ? ` x${state.dispatchCombo}` : '';
  addFloatingText(
    state,
    isl.terminalX,
    isl.terminalY,
    `+${formatShortLKR(bonus)} ${g.city.toUpperCase()}${comboTag}`,
    '#38bdf8',
    48
  );
  sound.playCoin();
  return bonus;
}

export function buyLuxury(state: GameState, luxuryId: string): boolean {
  if (state.luxuryOwned.includes(luxuryId)) return false;
  const item = LUXURY_MAP.get(luxuryId);
  if (!item) return false;
  if (state.cash < item.cost) {
    sound.playError();
    return false;
  }

  state.cash -= item.cost;
  state.totalSpent += item.cost;
  state.luxuryOwned.push(luxuryId);

  sound.playFanfare();
  pushNotification(
    state,
    `Acquired ${item.name}!`,
    `Luxury prestige boosted ALL income by +${item.prestigeBonusPct}%!`,
    'gold'
  );
  return true;
}

export function buyAerospaceItem(state: GameState, itemId: string): boolean {
  const item = AEROSPACE_MAP.get(itemId);
  if (!item) return false;
  if (!state.unlockedHubs.includes('spaceport')) {
    sound.playError();
    return false;
  }
  if (item.requiresId) {
    const hasReq =
      state.aerospaceOwned.includes(item.requiresId) ||
      state.launchedSatellites.includes(item.requiresId);
    if (!hasReq) {
      sound.playError();
      return false;
    }
  }

  if (item.kind === 'satellite') {
    if (state.launchedSatellites.includes(itemId) || state.launchState.active) {
      sound.playError();
      return false;
    }
    if (state.cash < item.cost) {
      sound.playError();
      return false;
    }

    state.cash -= item.cost;
    state.totalSpent += item.cost;
    state.investedByDivision.aerospace += item.cost;

    const econNow = computeEconomy(state);
    // Begin dramatic interactive rocket launch sequence!
    state.launchState = {
      active: true,
      phase: 'countdown',
      satelliteId: item.id,
      satelliteName: item.name,
      timer: 0,
      altitude: 0,
      countdownSec: 3,
      bounty: Math.round((item.launchBounty || 0) * econNow.satelliteBountyMultiplier),
    };
    sound.playBeep(false);
    pushNotification(
      state,
      `Launch Sequence Initiated!`,
      `${item.name} is fueled on the Southern Spaceport pad!`,
      'purple'
    );
    return true;
  } else {
    if (state.aerospaceOwned.includes(itemId)) return false;
    if (state.cash < item.cost) {
      sound.playError();
      return false;
    }
    state.cash -= item.cost;
    state.totalSpent += item.cost;
    state.investedByDivision.aerospace += item.cost;
    state.aerospaceOwned.push(itemId);
    sound.playFanfare();
    addFloatingText(state, SPACEPORT_POS.x, SPACEPORT_POS.y, item.name.toUpperCase(), '#c084fc', 55);
    pushNotification(state, `Built ${item.name}`, item.description, 'purple');
    return true;
  }
}

export function performManualDispatch(state: GameState, gridX = DEPOT_POS.x, gridY = DEPOT_POS.y): number {
  const econ = computeEconomy(state);
  const now = state.gameTime;
  if (now - state.lastDispatchTime < 3.5) {
    state.dispatchCombo = Math.min(5, state.dispatchCombo + 1);
  } else {
    state.dispatchCombo = 1;
  }
  state.lastDispatchTime = now;
  state.lifetimeDispatches += 1;

  // Pays a juicy instant burst scaled to empire net income (min 4,500 LKR!)
  const baseBurst = Math.max(4_500, econ.netIncome * 2.2);
  const bonus = Math.round(baseBurst * (1 + (state.dispatchCombo - 1) * 0.25));
  state.cash += bonus;
  state.totalEarned += bonus;

  const comboTag = state.dispatchCombo > 1 ? ` x${state.dispatchCombo}` : '';
  addFloatingText(state, gridX, gridY, `+${formatShortLKR(bonus)} LKR${comboTag}`, '#fde047', 34);
  if (state.dispatchCombo >= 3) sound.playCoin();
  else sound.playHorn();
  return bonus;
}

export function claimActiveContract(state: GameState): boolean {
  const c = state.activeContract;
  if (!c) return false;
  state.cash += c.reward;
  state.totalEarned += c.reward;
  addFloatingText(state, DEPOT_POS.x, DEPOT_POS.y, `+${formatShortLKR(c.reward)} CONTRACT!`, '#4ade80', 48);
  pushNotification(state, 'Contract Completed!', `Collected ${formatShortLKR(c.reward)} LKR from ${c.title}.`, 'emerald');
  state.activeContract = null;
  state.nextContractAt = state.gameTime + 28;
  sound.playFanfare();
  return true;
}

export function takeLoan(state: GameState, amount: number): boolean {
  const econ = computeEconomy(state);
  const maxLoan = Math.max(250_000, econ.empireWorth * 0.6);
  if (amount <= 0 || state.loanBalance + amount > maxLoan) {
    sound.playError();
    return false;
  }
  state.cash += amount;
  state.loanBalance += amount;
  sound.playCoin();
  pushNotification(state, 'Bank Loan Approved', `Borrowed ${formatShortLKR(amount)} LKR at 1.5%/min interest.`, 'sky');
  return true;
}

export function repayLoan(state: GameState, amount: number): boolean {
  const pay = Math.min(amount, state.loanBalance, state.cash);
  if (pay <= 0) return false;
  state.cash -= pay;
  state.loanBalance -= pay;
  sound.playBuy();
  return true;
}

export function tickSimulation(state: GameState, realDt: number) {
  const clampedDt = Math.min(realDt, 0.1);
  // Always decay screen shake & notifications in real time
  state.screenShake = Math.max(0, state.screenShake - clampedDt * 18);

  // Floating text updates smoothly even in pause slightly slower
  const fxDt = state.speed === 0 ? clampedDt * 0.5 : clampedDt;
  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const ft = state.floatingTexts[i];
    ft.life += fxDt;
    ft.zOffset += fxDt * 28;
    if (ft.life >= ft.maxLife) state.floatingTexts.splice(i, 1);
  }

  // Particles
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life += clampedDt;
    p.x += p.vx * clampedDt;
    p.y += p.vy * clampedDt;
    p.size += clampedDt * 16;
    p.alpha = Math.max(0, 1 - p.life / p.maxLife);
    if (p.life >= p.maxLife) state.particles.splice(i, 1);
  }

  // Unlock island ripple rings
  for (let i = state.unlockRipples.length - 1; i >= 0; i--) {
    const r = state.unlockRipples[i];
    r.life += clampedDt;
    if (r.life >= r.maxLife) state.unlockRipples.splice(i, 1);
  }

  if (state.speed === 0) return;

  const dt = clampedDt * state.speed;
  state.gameTime += dt;
  state.day = Math.floor(state.gameTime / 30) + 1;

  // 1. Income calculation & cash flow
  const econ = computeEconomy(state);
  const deltaCash = econ.netIncome * dt;
  state.cash = Math.max(0, state.cash + deltaCash);
  if (econ.totalGross > 0) state.totalEarned += econ.totalGross * dt;

  // Periodic floating income popup over active depot/port/airport
  if (Math.random() < clampedDt * 0.9 && state.vehicles.length > 0 && econ.netIncome > 0) {
    const v = state.vehicles[Math.floor(Math.random() * state.vehicles.length)];
    const def = VEHICLE_MAP.get(v.defId);
    if (def && v.driverIds.length > 0) {
      const sample = def.baseIncome * econ.fleetMultiplier * 1.4;
      addFloatingText(state, v.x, v.y, `+${formatShortLKR(sample)}`, '#bef264', 18);
    }
  }

  // 2. Move vehicles along isometric routes
  for (const v of state.vehicles) {
    const def = VEHICLE_MAP.get(v.defId);
    if (!def) continue;
    const routes = getRoutesForCategory(v.category);
    const route = routes[v.routeIndex % routes.length];
    if (!route || route.length < 2) continue;

    // Unstaffed vehicles sit idle/slow!
    const staffedMult = v.driverIds.length > 0 ? 1.0 : 0.12;
    v.segmentProgress += def.speed * staffedMult * dt;
    while (v.segmentProgress >= route.length - 1) {
      v.segmentProgress -= route.length - 1;
    }

    const idx = Math.floor(v.segmentProgress);
    const frac = v.segmentProgress - idx;
    const p1 = route[idx];
    const p2 = route[(idx + 1) % route.length];
    v.x = p1.x + (p2.x - p1.x) * frac;
    v.y = p1.y + (p2.y - p1.y) * frac;
    v.angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
    v.bobOffset += dt * (v.category === 'marine' ? 3 : 6);
  }

  // 3. Special Timed Contracts
  if (state.activeContract && state.gameTime >= state.activeContract.expiresAt) {
    state.activeContract = null;
    state.nextContractAt = state.gameTime + 25;
  } else if (!state.activeContract && state.gameTime >= state.nextContractAt) {
    const available = CONTRACT_TEMPLATES.filter((t) => {
      if (t.division === 'warehouses') return state.warehouses.length > 0 || state.vehicles.length >= 2;
      if (t.division === 'buses') return state.vehicles.some((v) => v.category === 'buses');
      if (t.division === 'freight') return state.vehicles.some((v) => v.category === 'freight');
      if (t.division === 'aviation') return state.unlockedHubs.includes('bia_airport');
      if (t.division === 'global') return state.globalHubs.length > 0;
      return true;
    });
    const tpl = available[Math.floor(Math.random() * available.length)] || CONTRACT_TEMPLATES[0];
    const reward = Math.round(Math.max(tpl.baseReward, econ.netIncome * tpl.multOfIncome));
    const contract: ActiveContract = {
      id: `cnt-${state.nextIdCounter++}`,
      title: tpl.title,
      description: tpl.description,
      division: tpl.division,
      reward,
      duration: 28,
      expiresAt: state.gameTime + 28,
    };
    state.activeContract = contract;
  }

  // 4. Rocket Launch Sequence (real-time pacing for cinematic feel!)
  const ls = state.launchState;
  if (ls.active) {
    ls.timer += clampedDt;
    if (ls.phase === 'countdown') {
      const prevSec = ls.countdownSec;
      ls.countdownSec = Math.max(0, Math.ceil(3.2 - ls.timer));
      if (ls.countdownSec !== prevSec && ls.countdownSec > 0) {
        sound.playBeep(false);
      }
      if (ls.timer >= 3.2) {
        ls.phase = 'liftoff';
        ls.timer = 0;
        state.screenShake = 14;
        sound.playBeep(true);
        sound.playRocketRumble();
      }
    } else if (ls.phase === 'liftoff') {
      // Smooth accelerating rocket ascent!
      ls.altitude += (38 + ls.timer * ls.timer * 145) * clampedDt;
      state.screenShake = Math.max(state.screenShake, Math.max(0, 10 - ls.timer * 2.5));

      // Spawn smoke & flame plume particles
      for (let i = 0; i < 4; i++) {
        state.particles.push({
          x: (Math.random() - 0.5) * 18,
          y: -ls.altitude + 14 + Math.random() * 12,
          vx: (Math.random() - 0.5) * 48,
          vy: 35 + Math.random() * 55,
          size: 6 + Math.random() * 8,
          alpha: 0.9,
          color: Math.random() > 0.45 ? '#fde68a' : '#e2e8f0',
          life: 0,
          maxLife: 0.8 + Math.random() * 0.6,
        });
      }

      if (ls.timer >= 4.2) {
        ls.phase = 'orbit_deploy';
        ls.timer = 0;
      }
    } else if (ls.phase === 'orbit_deploy') {
      if (ls.timer >= 1.8) {
        // Finalize satellite orbit!
        if (ls.satelliteId && !state.launchedSatellites.includes(ls.satelliteId)) {
          state.launchedSatellites.push(ls.satelliteId);
          state.lifetimeLaunches += 1;
          if (ls.bounty > 0) {
            state.cash += ls.bounty;
            state.totalEarned += ls.bounty;
          }
          addFloatingText(
            state,
            SPACEPORT_POS.x,
            SPACEPORT_POS.y,
            `ORBIT! +${formatShortLKR(ls.bounty)}`,
            '#fde047',
            60
          );
          pushNotification(
            state,
            `${ls.satelliteName} In Orbit!`,
            `Launch bounty +${formatShortLKR(ls.bounty)} LKR collected! Orbital income online.`,
            'purple'
          );
          sound.playFanfare();

          if (state.launchedSatellites.length >= TOTAL_SATELLITES) {
            state.hasWon = true;
          }
        }
        ls.active = false;
        ls.phase = 'idle';
        ls.altitude = 0;
        ls.timer = 0;
      }
    }
  }
}

export function saveGame(state: GameState) {
  try {
    const serialized = {
      ...state,
      floatingTexts: [],
      particles: [],
      unlockRipples: [],
      notifications: state.notifications.slice(0, 3),
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(serialized));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadGame(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (!parsed || typeof parsed.cash !== 'number' || !Array.isArray(parsed.vehicles)) return null;
    const base = createInitialState();
    return {
      ...base,
      ...parsed,
      regionalData: parsed.regionalData || {},
      launchState: base.launchState,
      floatingTexts: [],
      particles: [],
      unlockRipples: [],
      screenShake: 0,
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : base.notifications,
      investedByDivision: {
        ...base.investedByDivision,
        ...(parsed.investedByDivision || {}),
      },
    };
  } catch {
    return null;
  }
}

export function resetGame(): GameState {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
  return createInitialState();
}

export const CATALOG_SUMMARY = {
  vehicles: VEHICLE_CATALOG.length,
  warehouses: WAREHOUSE_CATALOG.length,
  hubs: HUB_CATALOG.length,
  globalHubs: GLOBAL_HUB_CATALOG.length,
  luxury: LUXURY_CATALOG.length,
  aerospace: AEROSPACE_CATALOG.length,
};
