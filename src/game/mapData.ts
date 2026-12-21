import { GLOBAL_HUB_CATALOG } from '../data/catalog';
import type { GlobalHubDef, MapTile, TerrainType } from '../types/game';

export const MAP_SIZE = 22;
export const TILE_W = 68;
export const TILE_H = 34;

export interface Point2D {
  x: number;
  y: number;
}

// Deterministic pseudo-random helper
function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

// Isometric conversion helpers
export function gridToIso(gx: number, gy: number, elevation = 0): Point2D {
  return {
    x: (gx - gy) * (TILE_W / 2),
    y: (gx + gy) * (TILE_H / 2) - elevation,
  };
}

export function isoToGrid(ix: number, iy: number): Point2D {
  const gx = (ix / (TILE_W / 2) + iy / (TILE_H / 2)) / 2;
  const gy = (iy / (TILE_H / 2) - ix / (TILE_W / 2)) / 2;
  return { x: gx, y: gy };
}

// Routes in grid coordinates for animated vehicles!
export const VAN_ROUTES: Point2D[][] = [
  [
    { x: 7, y: 10 },
    { x: 8, y: 10 },
    { x: 8, y: 8 },
    { x: 10, y: 8 },
    { x: 10, y: 10 },
    { x: 7, y: 10 },
  ],
  [
    { x: 7, y: 10 },
    { x: 7, y: 12 },
    { x: 9, y: 12 },
    { x: 9, y: 14 },
    { x: 11, y: 14 },
    { x: 11, y: 11 },
    { x: 8, y: 10 },
  ],
];

export const BUS_ROUTES: Point2D[][] = [
  // Colombo -> Kandy -> North Expressway
  [
    { x: 7, y: 10 },
    { x: 9, y: 10 },
    { x: 11, y: 10 },
    { x: 13, y: 9 },
    { x: 14, y: 7 },
    { x: 12, y: 5 },
    { x: 9, y: 6 },
    { x: 7, y: 8 },
    { x: 7, y: 10 },
  ],
  // Southern Expressway: Colombo -> Galle -> Hambantota
  [
    { x: 7, y: 10 },
    { x: 7, y: 13 },
    { x: 9, y: 15 },
    { x: 12, y: 16 },
    { x: 14, y: 15 },
    { x: 14, y: 12 },
    { x: 11, y: 10 },
    { x: 7, y: 10 },
  ],
];

export const FREIGHT_ROUTES: Point2D[][] = [
  // Port -> Depot -> Industrial Hub -> Kandy Highway
  [
    { x: 5, y: 9 },
    { x: 7, y: 9 },
    { x: 7, y: 10 },
    { x: 11, y: 10 },
    { x: 14, y: 10 },
    { x: 14, y: 13 },
    { x: 11, y: 14 },
    { x: 8, y: 14 },
    { x: 7, y: 11 },
    { x: 5, y: 9 },
  ],
  // Port -> BIA Airport Cargo Link
  [
    { x: 5, y: 9 },
    { x: 7, y: 9 },
    { x: 7, y: 6 },
    { x: 8, y: 5 },
    { x: 10, y: 5 },
    { x: 11, y: 7 },
    { x: 9, y: 10 },
    { x: 6, y: 10 },
  ],
];

export const MARINE_ROUTES: Point2D[][] = [
  // Indian Ocean shipping lane West
  [
    { x: 1.5, y: 4 },
    { x: 1.5, y: 9 },
    { x: 3.1, y: 9.5 },
    { x: 2.0, y: 14 },
    { x: 4, y: 19.5 },
    { x: 12, y: 20.3 },
    { x: 19.5, y: 17.5 },
    { x: 20.2, y: 10 },
    { x: 17.5, y: 2.2 },
    { x: 8, y: 1.5 },
  ],
  // Deep coastal feeder lane
  [
    { x: 3.2, y: 9.2 },
    { x: 1.8, y: 11.5 },
    { x: 3.5, y: 17.2 },
    { x: 9.5, y: 19.2 },
    { x: 16.5, y: 18.8 },
    { x: 9.5, y: 19.2 },
    { x: 3.5, y: 17.2 },
    { x: 1.8, y: 11.5 },
    { x: 3.2, y: 9.2 },
  ],
];

export const AIR_ROUTES: Point2D[][] = [
  // Takeoff & banking loop over island
  [
    { x: 6, y: 4 },
    { x: 11, y: 4 },
    { x: 17, y: 6 },
    { x: 19, y: 13 },
    { x: 12, y: 18 },
    { x: 4, y: 14 },
    { x: 2, y: 7 },
    { x: 6, y: 4 },
  ],
  // International NE-SW corridor
  [
    { x: 1, y: 1 },
    { x: 6, y: 4 },
    { x: 11, y: 4 },
    { x: 19, y: 8 },
    { x: 21, y: 2 },
    { x: 14, y: 0.5 },
    { x: 1, y: 1 },
  ],
];

export const SPACEPORT_POS = { x: 16, y: 16 };
export const DEPOT_POS = { x: 7, y: 10 };
export const PORT_POS = { x: 4, y: 9 };
export const AIRPORT_POS = { x: 8, y: 4 };

// Warehouse buildable plots directly on the island
export const WAREHOUSE_PLOTS: { x: number; y: number; label: string }[] = [
  { x: 8, y: 9, label: 'Pettah Plot' },
  { x: 6, y: 11, label: 'Peliyagoda Plot' },
  { x: 9, y: 11, label: 'Borella Plot' },
  { x: 10, y: 9, label: 'Kelaniya Plot' },
  { x: 12, y: 9, label: 'Kandy Plot' },
  { x: 11, y: 12, label: 'Ratnapura Plot' },
  { x: 8, y: 13, label: 'Kalutara Plot' },
  { x: 10, y: 14, label: 'Galle Plot' },
  { x: 13, y: 13, label: 'Matara Plot' },
  { x: 13, y: 11, label: 'Kurunegala Plot' },
  { x: 11, y: 6, label: 'Dambulla Plot' },
  { x: 14, y: 14, label: 'Hambantota Plot' },
];

export function generateIslandMap(): MapTile[][] {
  const map: MapTile[][] = [];

  for (let y = 0; y < MAP_SIZE; y++) {
    const row: MapTile[] = [];
    for (let x = 0; x < MAP_SIZE; x++) {
      // Teardrop Sri Lanka-inspired island silhouette!
      const dx = (x - 10.6) / 6.7;
      const dy = (y - 10.8) / 7.8;
      // Narrow slightly at the north (Jaffna) and wider at south
      const widthMod = y < 9 ? 0.72 + (y / 9) * 0.28 : 1.0 + Math.sin((y - 9) * 0.28) * 0.12;
      const dist = (dx / widthMod) ** 2 + dy ** 2;

      const noise = (hash2d(x, y) - 0.5) * 0.14;
      const shaped = dist + noise;

      let terrain: TerrainType = 'deep_water';
      let elevation = 0;
      let landmark: MapTile['landmark'] = undefined;

      if (shaped < 0.78) {
        terrain = 'grass';
        elevation = 10;
      } else if (shaped < 0.94) {
        terrain = 'sand';
        elevation = 5;
      } else if (shaped < 1.25) {
        terrain = 'water';
        elevation = 0;
      } else {
        terrain = 'deep_water';
        elevation = -2;
      }

      // Central highlands (Kandy / Nuwara Eliya / Adam's Peak)
      const hillDist = ((x - 12.2) / 2.6) ** 2 + ((y - 9.8) / 2.6) ** 2;
      if (terrain === 'grass' && hillDist < 1.0) {
        terrain = 'hill';
        elevation = 20;
        if (hillDist < 0.34) {
          terrain = 'mountain';
          elevation = 32;
        }
      }

      // East hill cluster
      const eastHill = ((x - 14.5) / 1.8) ** 2 + ((y - 8.5) / 1.6) ** 2;
      if (terrain === 'grass' && eastHill < 0.85) {
        terrain = 'hill';
        elevation = 19;
      }

      // Colombo Western Coast city hub
      if (x >= 5 && x <= 10 && y >= 8 && y <= 12 && terrain !== 'water' && terrain !== 'deep_water') {
        terrain = 'city';
        elevation = 11;
      }

      // Road network (matching vehicle routes!)
      const isRoad =
        // Main Colombo - East highway
        (y === 10 && x >= 6 && x <= 14) ||
        // Western coastal expressway (BIA -> Colombo -> Galle)
        (x === 7 && y >= 5 && y <= 13) ||
        // Southern expressway branch
        (y === 14 && x >= 8 && x <= 12) ||
        (x === 14 && y >= 10 && y <= 15) ||
        (y === 15 && x >= 9 && x <= 15) ||
        (x === 11 && y >= 10 && y <= 14) ||
        // North/Kandy ring
        (x === 12 && y >= 5 && y <= 9) ||
        (y === 5 && x >= 8 && x <= 12) ||
        (x === 8 && y >= 5 && y <= 10) ||
        // Port connector
        (y === 9 && x >= 5 && x <= 7) ||
        // Spaceport connector
        (y === 16 && x >= 11 && x <= 16);

      if (isRoad && terrain !== 'deep_water') {
        terrain = 'road';
        elevation = Math.max(elevation, 11);
      }

      // Colombo Port (West coast)
      if (x >= 4 && x <= 5 && y >= 8 && y <= 10) {
        terrain = 'port';
        elevation = 6;
      }

      // BIA Airport Runway (Katunayake North-West)
      if (y === 4 && x >= 6 && x <= 11) {
        terrain = 'runway';
        elevation = 11;
      }
      if (x === 7 && y === 3) {
        terrain = 'city';
        elevation = 11;
        landmark = 'airport_tower';
      }

      // Hambantota Coastal Spaceport (South-East peninsula!)
      if (x >= 15 && x <= 17 && y >= 15 && y <= 17) {
        terrain = 'spaceport';
        elevation = 9;
      }

      // Fixed iconic landmarks
      if (x === 7 && y === 10) {
        landmark = 'depot';
        terrain = 'city';
        elevation = 11;
      } else if (x === 6 && y === 9) {
        landmark = 'lotus_tower';
        terrain = 'city';
        elevation = 11;
      } else if (x === 4 && y === 9) {
        landmark = 'port_crane';
        terrain = 'port';
        elevation = 6;
      } else if (x === 16 && y === 16) {
        landmark = 'launchpad';
        terrain = 'spaceport';
        elevation = 10;
      } else if (x === 9 && y === 16 && terrain !== 'deep_water') {
        landmark = 'lighthouse';
        terrain = 'sand';
        elevation = 6;
      } else if (x === 13 && y === 8) {
        landmark = 'temple';
      }

      // Check buildable plots
      const plot = WAREHOUSE_PLOTS.find((p) => p.x === x && p.y === y);
      let isPlot = false;
      let plotLabel: string | undefined;
      if (plot && !landmark) {
        terrain = terrain === 'water' || terrain === 'deep_water' ? 'grass' : terrain;
        if (terrain === 'road') terrain = 'grass';
        elevation = Math.max(elevation, 11);
        isPlot = true;
        plotLabel = plot.label;
      }

      // Natural decorations where empty
      const r = hash2d(x + 31, y + 17);
      if (!landmark && !isPlot) {
        if (terrain === 'sand' && r > 0.55) {
          landmark = 'palm';
        } else if (terrain === 'grass' && r > 0.6) {
          landmark = 'tree';
        } else if (terrain === 'hill' && r > 0.4) {
          landmark = 'tea_bush';
        } else if (terrain === 'city' && r > 0.48) {
          landmark = r > 0.78 ? 'office' : 'house';
        }
      }

      row.push({
        x,
        y,
        terrain,
        elevation,
        isPlot,
        plotLabel,
        landmark,
        decorSeed: r,
      });
    }
    map.push(row);
  }

  return map;
}

export const ISLAND_MAP = generateIslandMap();

export interface GlobalIslandData {
  hub: GlobalHubDef;
  tiles: MapTile[];
  centerX: number;
  centerY: number;
  terminalX: number;
  terminalY: number;
}

function getLandmarkForTheme(theme: GlobalHubDef['theme']): MapTile['landmark'] {
  switch (theme) {
    case 'india':
      return 'chennai_gopuram';
    case 'singapore':
      return 'singapore_gardens';
    case 'dubai':
      return 'dubai_burj';
    case 'rotterdam':
      return 'rotterdam_windmill';
    case 'tokyo':
      return 'tokyo_tower';
    case 'sydney':
      return 'sydney_opera';
    case 'new_york':
      return 'nyc_spire';
  }
}

export function generateGlobalIslands(): GlobalIslandData[] {
  const islands: GlobalIslandData[] = [];

  for (const hub of GLOBAL_HUB_CATALOG) {
    const tiles: MapTile[] = [];
    const termX = hub.isoOriginX + hub.terminalOffset.x;
    const termY = hub.isoOriginY + hub.terminalOffset.y;
    const cx = hub.isoOriginX + (hub.isoW - 1) / 2;
    const cy = hub.isoOriginY + (hub.isoH - 1) / 2;

    for (let ly = 0; ly < hub.isoH; ly++) {
      for (let lx = 0; lx < hub.isoW; lx++) {
        const gx = hub.isoOriginX + lx;
        const gy = hub.isoOriginY + ly;
        const rx = (lx - (hub.isoW - 1) / 2) / (hub.isoW / 2);
        const ry = (ly - (hub.isoH - 1) / 2) / (hub.isoH / 2);
        const d = rx * rx + ry * ry + (hash2d(gx, gy) - 0.5) * 0.22;

        // Carve natural rounded coastline around each island
        if (d > 1.05) continue;

        const seed = hash2d(gx + 19, gy - 7);
        const isCoast = d > 0.72;
        const plotMatch = hub.plotOffsets.find((p) => p.x === lx && p.y === ly);
        const isTerminal = lx === hub.terminalOffset.x && ly === hub.terminalOffset.y;

        let terrain: TerrainType = 'grass';
        let elevation = isCoast ? 6 : 11;
        let landmark: MapTile['landmark'] | undefined = undefined;

        switch (hub.theme) {
          case 'dubai':
            terrain = isCoast ? 'sand' : d > 0.45 ? 'desert' : 'city';
            elevation = isCoast ? 5 : 10;
            if (!isCoast && !isTerminal && !plotMatch && seed > 0.55) {
              landmark = seed > 0.75 ? 'office' : 'palm';
            }
            break;
          case 'tokyo':
            terrain = isCoast ? 'sand' : d > 0.52 ? 'hill' : 'city';
            elevation = isCoast ? 6 : d > 0.55 ? 16 : 11;
            if (!isTerminal && !plotMatch && seed > 0.45) {
              landmark = terrain === 'hill' ? 'sakura' : 'office';
            }
            break;
          case 'singapore':
            terrain = isCoast ? 'port' : d > 0.5 ? 'grass' : 'plaza';
            elevation = isCoast ? 7 : 11;
            if (!isTerminal && !plotMatch && seed > 0.48) {
              landmark = seed > 0.72 ? 'office' : 'palm';
            }
            break;
          case 'rotterdam':
            terrain = isCoast ? 'port' : d > 0.5 ? 'grass' : 'city';
            elevation = isCoast ? 7 : 10;
            if (!isTerminal && !plotMatch && seed > 0.5) {
              landmark = seed > 0.7 ? 'house' : 'tree';
            }
            break;
          case 'india':
            terrain = isCoast ? 'sand' : d > 0.55 ? 'grass' : 'city';
            elevation = isCoast ? 5 : 11;
            if (!isTerminal && !plotMatch && seed > 0.5) {
              landmark = seed > 0.7 ? 'house' : 'palm';
            }
            break;
          case 'sydney':
            terrain = isCoast ? 'sand' : d > 0.55 ? 'grass' : 'plaza';
            elevation = isCoast ? 5 : 11;
            if (!isTerminal && !plotMatch && seed > 0.5) {
              landmark = isCoast ? 'palm' : 'tree';
            }
            break;
          case 'new_york':
            terrain = isCoast ? 'port' : d > 0.52 ? 'city' : 'plaza';
            elevation = isCoast ? 7 : 12;
            if (!isTerminal && !plotMatch && seed > 0.35) {
              landmark = seed > 0.85 ? 'tree' : 'office';
            }
            break;
        }

        // Cross road connecting plots and terminal
        if ((ly === hub.terminalOffset.y || lx === hub.terminalOffset.x) && !isTerminal && !plotMatch && !isCoast) {
          terrain = 'road';
          landmark = undefined;
          elevation = 11;
        }

        if (isTerminal) {
          terrain = 'plaza';
          elevation = 12;
          landmark = getLandmarkForTheme(hub.theme);
        }

        if (plotMatch) {
          terrain = terrain === 'port' ? 'plaza' : 'grass';
          elevation = 11;
          landmark = undefined;
        }

        tiles.push({
          x: gx,
          y: gy,
          terrain,
          elevation,
          isPlot: Boolean(plotMatch),
          plotLabel: plotMatch?.label,
          globalHubId: hub.id,
          isGlobalTerminal: isTerminal,
          landmark,
          decorSeed: seed,
        });
      }
    }

    islands.push({
      hub,
      tiles,
      centerX: cx,
      centerY: cy,
      terminalX: termX,
      terminalY: termY,
    });
  }

  return islands;
}

export const GLOBAL_ISLANDS = generateGlobalIslands();

// Unified lookup map across Sri Lanka + ALL 7 global landmasses!
export const WORLD_TILE_MAP = new Map<string, MapTile>();
for (let y = 0; y < MAP_SIZE; y++) {
  for (let x = 0; x < MAP_SIZE; x++) {
    WORLD_TILE_MAP.set(`${x},${y}`, ISLAND_MAP[y][x]);
  }
}
for (const island of GLOBAL_ISLANDS) {
  for (const t of island.tiles) {
    WORLD_TILE_MAP.set(`${t.x},${t.y}`, t);
  }
}

export const ALL_BUILD_PLOTS: { x: number; y: number; label: string; globalHubId?: string }[] = [
  ...WAREHOUSE_PLOTS.map((p) => ({ ...p })),
  ...GLOBAL_ISLANDS.flatMap((isl) =>
    isl.hub.plotOffsets.map((p) => ({
      x: isl.hub.isoOriginX + p.x,
      y: isl.hub.isoOriginY + p.y,
      label: p.label,
      globalHubId: isl.hub.id,
    }))
  ),
];

export function getWorldTile(x: number, y: number): MapTile | undefined {
  return WORLD_TILE_MAP.get(`${x},${y}`);
}

export function getGlobalIslandById(id: string): GlobalIslandData | undefined {
  return GLOBAL_ISLANDS.find((i) => i.hub.id === id);
}
