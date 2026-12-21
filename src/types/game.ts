export type DivisionId =
  | 'vans'
  | 'warehouses'
  | 'buses'
  | 'freight'
  | 'marine'
  | 'aviation'
  | 'global'
  | 'aerospace';

export type VehicleCategory = 'vans' | 'buses' | 'freight' | 'marine' | 'aviation';

export type HubId = 'colombo_port' | 'bia_airport' | 'spaceport';

export type DriverTier = 'rookie' | 'pro' | 'master' | 'captain' | 'astronaut';

export interface VehicleDef {
  id: string;
  name: string;
  category: VehicleCategory;
  cost: number;
  baseIncome: number; // LKR per second (gross)
  upkeep: number; // LKR per second (maintenance/fuel)
  driversNeeded: number;
  minDriverTier: DriverTier;
  requiredHub?: HubId;
  color: string;
  accentColor: string;
  speed: number;
  description: string;
  shortTag: string;
  unlockAtNetWorth?: number;
}

export interface WarehouseDef {
  id: string;
  name: string;
  cost: number;
  baseIncome: number; // storage fee LKR/s
  upkeep: number;
  fleetBoostPct: number; // boosts vans + freight + buses
  boostTarget: 'vans' | 'freight' | 'all_land' | 'all';
  color: string;
  description: string;
  height: number; // visual height level
}

export interface HubDef {
  id: HubId;
  name: string;
  subtitle: string;
  cost: number;
  baseIncome: number;
  description: string;
  gridX: number;
  gridY: number;
}

export type GlobalIslandTheme =
  | 'india'
  | 'singapore'
  | 'dubai'
  | 'rotterdam'
  | 'tokyo'
  | 'sydney'
  | 'new_york';

export interface GlobalHubDef {
  id: string;
  city: string;
  country: string;
  region: string;
  cost: number;
  baseIncome: number;
  globalBoostPct: number;
  mapX: number; // SVG 0..1000
  mapY: number; // SVG 0..500
  // Isometric world placement (separate landmasses across the sea!)
  isoOriginX: number;
  isoOriginY: number;
  isoW: number;
  isoH: number;
  theme: GlobalIslandTheme;
  terminalOffset: { x: number; y: number };
  plotOffsets: { x: number; y: number; label: string }[];
  description: string;
}

export type LuxuryCategory = 'watch' | 'car' | 'estate' | 'toy';

export interface LuxuryDef {
  id: string;
  name: string;
  category: LuxuryCategory;
  cost: number;
  prestigeBonusPct: number; // boosts empire income multiplier via reputation
  iconColor: string;
  accentColor: string;
  description: string;
}

export interface AerospaceItemDef {
  id: string;
  name: string;
  kind: 'facility' | 'rocket' | 'satellite';
  cost: number;
  baseIncome: number; // recurring orbital / contract revenue per second
  launchBounty?: number; // instant LKR payout upon launch
  description: string;
  orbitColor?: string;
  requiresId?: string;
}

export interface DriverInstance {
  id: string;
  name: string;
  tier: DriverTier;
  wage: number; // LKR/s
  bonusPct: number; // extra efficiency %
  assignedVehicleId: string | null;
  hireCost: number;
  avatarColor: string;
}

export interface VehicleInstance {
  id: string;
  defId: string;
  category: VehicleCategory;
  driverIds: string[];
  // Visual map state
  routeIndex: number;
  segmentProgress: number;
  dir: 1 | -1;
  x: number;
  y: number;
  angle: number;
  bobOffset: number;
}

export interface PlacedWarehouse {
  id: string;
  defId: string;
  tileX: number;
  tileY: number;
  level: number;
  totalInvested: number;
}

export interface ActiveContract {
  id: string;
  title: string;
  description: string;
  division: DivisionId;
  reward: number;
  expiresAt: number; // gameTime seconds
  duration: number;
}

export interface FloatingText {
  id: number;
  gridX: number;
  gridY: number;
  zOffset: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface SmokeParticle {
  x: number; // world screen offset from spaceport or grid space
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface RocketLaunchState {
  active: boolean;
  phase: 'idle' | 'countdown' | 'liftoff' | 'orbit_deploy' | 'complete';
  satelliteId: string | null;
  satelliteName: string;
  timer: number; // phase timer
  altitude: number; // visual px upward
  countdownSec: number;
  bounty: number;
}

export interface GameNotification {
  id: number;
  title: string;
  body: string;
  tone: 'gold' | 'emerald' | 'sky' | 'rose' | 'purple';
  createdAt: number;
}

export interface DivisionMetrics {
  gross: number;
  upkeep: number;
  wages: number;
  net: number;
  invested: number;
  roiPerMin: number; // (net * 60 / invested) * 100
  count: number;
}

export interface EconomySummary {
  totalGross: number;
  totalUpkeep: number;
  totalWages: number;
  loanInterest: number;
  netIncome: number;
  totalInvested: number;
  empireWorth: number;
  overallRoiPerMin: number;
  fleetMultiplier: number; // warehouse + global + prestige
  vanFreightMultiplier: number;
  busMultiplier: number;
  globalMultiplier: number;
  prestigeMultiplier: number;
  globalMarineMultiplier: number;
  globalAviationMultiplier: number;
  globalWarehouseMultiplier: number;
  upkeepMultiplier: number;
  satelliteBountyMultiplier: number;
  orbitalIncomeMultiplier: number;
  unassignedDrivers: number;
  vacantSeats: number;
  byDivision: Record<DivisionId, DivisionMetrics>;
  title: string;
  nextMilestone: { name: string; target: number; progress: number } | null;
}

export interface UnlockRipple {
  gridX: number;
  gridY: number;
  life: number;
  maxLife: number;
  color: string;
}

export type RegionalVehicleKind = 'courier' | 'transit' | 'heavy';

export interface RegionalVehicleDef {
  id: RegionalVehicleKind;
  label: string;
  costMult: number; // multiplied by hub.cost
  incomeMult: number; // multiplied by hub.baseIncome
  upkeepRatio: number; // fraction of base income
  color: string;
  accentColor: string;
  speed: number;
  description: string;
}

export interface RegionalProjectEffect {
  globalMarineBoostPct?: number;
  globalAviationBoostPct?: number;
  globalWarehouseBoostPct?: number;
  globalPrestigeBoostPct?: number;
  globalIncomeBoostPct?: number;
  regionalBoostPct?: number;
  upkeepReductionPct?: number;
  satelliteBountyBoostPct?: number;
  orbitalIncomeBoostPct?: number;
}

export interface RegionalProjectDef {
  id: string;
  hubId: string;
  name: string;
  cost: number;
  baseIncome: number; // LKR/s direct revenue
  badge: string;
  description: string;
  effect: RegionalProjectEffect;
  visualTag:
    | 'ferry_link'
    | 'auto_zone'
    | 'chip_corridor'
    | 'gantry_port'
    | 'skywalk'
    | 'ftz_exchange'
    | 'skycargo'
    | 'jebel_tower'
    | 'palm_marina'
    | 'rhine_canal'
    | 'wind_farm'
    | 'smart_rail'
    | 'shinkansen'
    | 'robot_wh'
    | 'jaxa_partner'
    | 'botany_port'
    | 'air_bridge'
    | 'solar_grid'
    | 'jfk_terminal'
    | 'wall_st_ipo'
    | 'telecom_hq';
}

export interface RegionalHubState {
  fleet: Record<RegionalVehicleKind, number>;
  projects: string[];
  invested: number;
  localDispatches: number;
}

export type UsaAssetCategory = 'port' | 'airport' | 'business' | 'venue' | 'mansion' | 'space';

export interface UsaAssetDef {
  id: string;
  name: string;
  category: UsaAssetCategory;
  cost: number;
  baseIncome: number; // LKR/s
  upkeep: number;
  tileX: number; // world grid coordinate on USA continent
  tileY: number;
  badge: string;
  description: string;
  color: string;
  accentColor: string;
  effect: RegionalProjectEffect;
}

export interface UsaState {
  unlocked: boolean;
  assets: string[]; // ids of owned ports, airports, businesses, malls/supermarkets, mansions, space
  fleet: Record<RegionalVehicleKind, number>;
  invested: number;
  localDispatches: number;
}

export interface GameState {
  version: number;
  cash: number;
  totalEarned: number;
  totalSpent: number;
  gameTime: number; // seconds elapsed
  day: number;
  speed: 0 | 1 | 2 | 5;
  muted: boolean;

  vehicles: VehicleInstance[];
  drivers: DriverInstance[];
  warehouses: PlacedWarehouse[];
  unlockedHubs: HubId[];
  globalHubs: string[];
  regionalData: Record<string, RegionalHubState>;
  usa: UsaState;
  luxuryOwned: string[];
  aerospaceOwned: string[]; // facilities & reusable rockets
  launchedSatellites: string[]; // ids of launched satellite defs

  loanBalance: number;
  dispatchCombo: number;
  lastDispatchTime: number;

  // Dynamic gameplay
  activeContract: ActiveContract | null;
  nextContractAt: number;
  launchState: RocketLaunchState;
  victoryDismissed: boolean;
  hasWon: boolean;

  // Investment ledgers per division for accurate ROI tracking
  investedByDivision: Record<DivisionId, number>;
  driverHireSpent: number;
  lifetimeDispatches: number;
  lifetimeLaunches: number;
  nextIdCounter: number;

  // Ephemeral (not persisted)
  floatingTexts: FloatingText[];
  notifications: GameNotification[];
  particles: SmokeParticle[];
  unlockRipples: UnlockRipple[];
  screenShake: number;
}

export type TerrainType =
  | 'deep_water'
  | 'water'
  | 'sand'
  | 'grass'
  | 'hill'
  | 'mountain'
  | 'city'
  | 'road'
  | 'runway'
  | 'port'
  | 'spaceport'
  | 'desert'
  | 'snow'
  | 'plaza';

export interface MapTile {
  x: number;
  y: number;
  terrain: TerrainType;
  elevation: number;
  isPlot?: boolean;
  plotLabel?: string;
  globalHubId?: string;
  isGlobalTerminal?: boolean;
  landmark?:
    | 'lotus_tower'
    | 'depot'
    | 'port_crane'
    | 'airport_tower'
    | 'launchpad'
    | 'lighthouse'
    | 'tree'
    | 'palm'
    | 'tea_bush'
    | 'house'
    | 'office'
    | 'temple'
    | 'sakura'
    | 'chennai_gopuram'
    | 'singapore_gardens'
    | 'dubai_burj'
    | 'rotterdam_windmill'
    | 'tokyo_tower'
    | 'sydney_opera'
    | 'nyc_spire';
  decorSeed: number;
}

export type ActiveTab = 'fleet' | 'drivers' | 'warehouses' | 'global' | 'luxury' | 'aerospace' | 'finance';

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
}
