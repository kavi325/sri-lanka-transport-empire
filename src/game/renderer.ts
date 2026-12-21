import type { CameraState, GameState, MapTile, PlacedWarehouse, VehicleInstance } from '../types/game';
import { formatShortLKR } from '../utils/format';
import { VEHICLE_MAP, WAREHOUSE_MAP } from './economy';
import {
  AIRPORT_POS,
  DEPOT_POS,
  GLOBAL_ISLANDS,
  gridToIso,
  ISLAND_MAP,
  isoToGrid,
  MAP_SIZE,
  PORT_POS,
  SPACEPORT_POS,
  TILE_H,
  TILE_W,
} from './mapData';

export interface RenderOptions {
  hoverTile: { x: number; y: number } | null;
  selectedPlot: { x: number; y: number } | null;
  time: number; // real elapsed seconds for animations
}

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  fill: string,
  stroke?: string,
  lineWidth = 1
) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  d: number,
  h: number,
  topColor: string,
  leftColor: string,
  rightColor: string,
  strokeColor?: string
) {
  // Top face
  ctx.beginPath();
  ctx.moveTo(cx, cy - h - d / 2);
  ctx.lineTo(cx + w / 2, cy - h);
  ctx.lineTo(cx, cy - h + d / 2);
  ctx.lineTo(cx - w / 2, cy - h);
  ctx.closePath();
  ctx.fillStyle = topColor;
  ctx.fill();
  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  // Left face
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy - h);
  ctx.lineTo(cx, cy - h + d / 2);
  ctx.lineTo(cx, cy + d / 2);
  ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
  ctx.fillStyle = leftColor;
  ctx.fill();

  // Right face
  ctx.beginPath();
  ctx.moveTo(cx + w / 2, cy - h);
  ctx.lineTo(cx, cy - h + d / 2);
  ctx.lineTo(cx, cy + d / 2);
  ctx.lineTo(cx + w / 2, cy);
  ctx.closePath();
  ctx.fillStyle = rightColor;
  ctx.fill();
}

function getTerrainColors(tile: MapTile, time: number): { top: string; left: string; right: string } {
  const s = (tile.decorSeed - 0.5) * 8;
  switch (tile.terrain) {
    case 'deep_water': {
      const wave = Math.sin(time * 1.4 + tile.x * 0.7 + tile.y * 0.5) * 5;
      return {
        top: `rgb(${12 + wave * 0.4}, ${62 + wave}, ${112 + wave})`,
        left: '#0a335e',
        right: '#08294d',
      };
    }
    case 'water': {
      const wave = Math.sin(time * 1.8 + tile.x * 0.9 - tile.y * 0.6) * 7;
      return {
        top: `rgb(${22 + wave * 0.5}, ${132 + wave}, ${178 + wave})`,
        left: '#0e6993',
        right: '#0b567a',
      };
    }
    case 'sand':
      return {
        top: `rgb(${232 + s}, ${208 + s}, ${148 + s * 0.5})`,
        left: '#c8a96e',
        right: '#b09158',
      };
    case 'grass':
      return {
        top: `rgb(${78 + s}, ${168 + s}, ${76 + s * 0.5})`,
        left: '#3f8c43',
        right: '#317336',
      };
    case 'hill':
      return {
        top: `rgb(${56 + s}, ${138 + s}, ${68 + s * 0.5})`,
        left: '#2f7539',
        right: '#255c2e',
      };
    case 'mountain':
      return {
        top: `rgb(${112 + s}, ${126 + s}, ${110 + s})`,
        left: '#5c6b5e',
        right: '#465248',
      };
    case 'city':
      return {
        top: '#cbd5e1',
        left: '#94a3b8',
        right: '#64748b',
      };
    case 'road':
      return {
        top: '#3f4958',
        left: '#2d3540',
        right: '#1e252e',
      };
    case 'port':
      return {
        top: '#94a3b8',
        left: '#64748b',
        right: '#475569',
      };
    case 'runway':
      return {
        top: '#334155',
        left: '#1e293b',
        right: '#0f172a',
      };
    case 'spaceport':
      return {
        top: '#d6d3d1',
        left: '#a8a29e',
        right: '#78716c',
      };
    case 'desert':
      return {
        top: `rgb(${238 + s}, ${202 + s}, ${126 + s * 0.5})`,
        left: '#c89b4f',
        right: '#a87d38',
      };
    case 'snow':
      return {
        top: '#f1f5f9',
        left: '#cbd5e1',
        right: '#94a3b8',
      };
    case 'plaza':
      return {
        top: '#e2e8f0',
        left: '#94a3b8',
        right: '#64748b',
      };
  }
}

function drawTileBase(
  ctx: CanvasRenderingContext2D,
  tile: MapTile,
  cx: number,
  cy: number,
  time: number,
  isHovered: boolean,
  isSelected: boolean
) {
  const elev = Math.max(0, tile.elevation);
  const colors = getTerrainColors(tile, time);

  if (tile.terrain === 'water' || tile.terrain === 'deep_water') {
    drawDiamond(ctx, cx, cy, TILE_W + 1, TILE_H + 1, colors.top);
    // Subtle wave highlight shimmer
    if (tile.decorSeed > 0.65) {
      const shimmer = Math.sin(time * 2.2 + tile.x * 1.4 + tile.y) * 0.5 + 0.5;
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.08 + shimmer * 0.12})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy + 1);
      ctx.lineTo(cx + 8, cy - 2);
      ctx.stroke();
    }
    return;
  }

  // Extruded terrain column
  const skirt = elev + 12;
  drawIsoBox(ctx, cx, cy + elev, TILE_W + 0.6, TILE_H + 0.6, skirt, colors.top, colors.left, colors.right);

  // Subtle tile border for land polish
  drawDiamond(ctx, cx, cy, TILE_W, TILE_H, 'rgba(0,0,0,0)', 'rgba(255,255,255,0.08)', 0.7);

  // Road lane dashes
  if (tile.terrain === 'road') {
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy - 6);
    ctx.lineTo(cx + 12, cy + 6);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Runway markings
  if (tile.terrain === 'runway') {
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy - 8);
    ctx.lineTo(cx + 16, cy + 8);
    ctx.stroke();
    ctx.setLineDash([]);
    // Blinking runway lights
    const blink = Math.sin(time * 5 + tile.x) > 0.2;
    if (blink) {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(cx - 14, cy + 6, 1.8, 0, Math.PI * 2);
      ctx.arc(cx + 14, cy - 6, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Hover/Selection highlight
  if (isHovered || isSelected) {
    drawDiamond(
      ctx,
      cx,
      cy,
      TILE_W - 2,
      TILE_H - 2,
      isSelected ? 'rgba(251, 191, 36, 0.26)' : 'rgba(255, 255, 255, 0.18)',
      isSelected ? '#fbbf24' : '#ffffff',
      isSelected ? 2.2 : 1.5
    );
  }
}

function drawPalm(ctx: CanvasRenderingContext2D, x: number, y: number, time: number, seed: number) {
  const sway = Math.sin(time * 2 + seed * 10) * 1.8;
  ctx.strokeStyle = '#854d0e';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + sway * 0.5, y - 9, x + 3 + sway, y - 18);
  ctx.stroke();

  const fx = x + 3 + sway;
  const fy = y - 18;
  ctx.strokeStyle = '#16a34a';
  ctx.lineWidth = 2;
  const angles = [-2.5, -1.6, -0.7, 0.2, 1.0];
  angles.forEach((a) => {
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.quadraticCurveTo(fx + Math.cos(a) * 6, fy + Math.sin(a) * 4 - 2, fx + Math.cos(a) * 10, fy + Math.sin(a) * 6 + 3);
    ctx.stroke();
  });
}

function drawTree(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) {
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath();
  ctx.ellipse(x + 2, y + 1, 7, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Trunk
  ctx.fillStyle = '#78350f';
  ctx.fillRect(x - 1.5, y - 8, 3, 9);
  // Lush canopy
  const col = seed > 0.8 ? '#15803d' : '#22c55e';
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(x, y - 11, 7, 0, Math.PI * 2);
  ctx.arc(x - 4, y - 8, 5, 0, Math.PI * 2);
  ctx.arc(x + 4, y - 8, 5, 0, Math.PI * 2);
  ctx.fill();
  // Sunlit highlight
  ctx.fillStyle = 'rgba(187, 247, 208, 0.45)';
  ctx.beginPath();
  ctx.arc(x - 2, y - 13, 3.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawSakura(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) {
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.beginPath();
  ctx.ellipse(x + 2, y + 1, 7, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5c4033';
  ctx.fillRect(x - 1.5, y - 8, 3, 9);
  ctx.fillStyle = seed > 0.7 ? '#f472b6' : '#fbcfe8';
  ctx.beginPath();
  ctx.arc(x, y - 11, 7, 0, Math.PI * 2);
  ctx.arc(x - 4, y - 8, 5, 0, Math.PI * 2);
  ctx.arc(x + 4, y - 8, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawGlobalLandmark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  landmark: NonNullable<MapTile['landmark']>,
  time: number,
  unlocked: boolean
) {
  if (unlocked) {
    const pulse = (Math.sin(time * 3.2) + 1) * 0.5;
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.3 + pulse * 0.45})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, 26 + pulse * 5, 13 + pulse * 2.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  switch (landmark) {
    case 'chennai_gopuram':
      drawIsoBox(ctx, x, y, 30, 15, 12, '#f97316', '#ea580c', '#c2410c');
      drawIsoBox(ctx, x, y - 12, 22, 11, 10, '#facc15', '#f59e0b', '#d97706');
      drawIsoBox(ctx, x, y - 22, 14, 7, 10, '#ec4899', '#db2777', '#be185d');
      drawIsoBox(ctx, x, y - 32, 8, 4, 8, '#fde047', '#eab308', '#a16207');
      break;
    case 'singapore_gardens':
      drawIsoBox(ctx, x - 11, y, 12, 8, 36, '#bae6fd', '#38bdf8', '#0284c7');
      drawIsoBox(ctx, x + 11, y - 2, 12, 8, 36, '#bae6fd', '#38bdf8', '#0284c7');
      // Skybridge boat!
      drawIsoBox(ctx, x, y - 36, 36, 10, 6, '#e2e8f0', '#94a3b8', '#475569');
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(x - 12, y - 42, 24, 2);
      break;
    case 'dubai_burj':
      drawIsoBox(ctx, x, y, 26, 13, 14, '#e0f2fe', '#7dd3fc', '#0284c7');
      drawIsoBox(ctx, x, y - 14, 18, 9, 20, '#f0f9ff', '#38bdf8', '#0369a1');
      drawIsoBox(ctx, x, y - 34, 11, 6, 26, '#e0f2fe', '#0ea5e9', '#075985');
      drawIsoBox(ctx, x, y - 60, 6, 3, 24, '#f8fafc', '#bae6fd', '#38bdf8');
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y - 84);
      ctx.lineTo(x, y - 102);
      ctx.stroke();
      break;
    case 'rotterdam_windmill': {
      drawIsoBox(ctx, x, y, 24, 12, 12, '#dc2626', '#fef3c7', '#fde68a');
      drawIsoBox(ctx, x, y - 12, 16, 8, 22, '#991b1b', '#b91c1c', '#7f1d1d');
      drawIsoBox(ctx, x, y - 34, 14, 7, 6, '#1e293b', '#334155', '#0f172a');
      // Spinning windmill blades!
      const ang = time * (unlocked ? 1.8 : 0.25);
      ctx.save();
      ctx.translate(x + 2, y - 28);
      ctx.rotate(ang);
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 2.6;
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -18);
        ctx.stroke();
        ctx.fillStyle = 'rgba(248,250,252,0.85)';
        ctx.fillRect(1, -17, 4, 11);
      }
      ctx.restore();
      break;
    }
    case 'tokyo_tower':
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(x - 12, y);
      ctx.lineTo(x + 12, y);
      ctx.lineTo(x + 3, y - 58);
      ctx.lineTo(x - 3, y - 58);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(x - 8, y - 22, 16, 6);
      ctx.fillRect(x - 5.5, y - 40, 11, 5);
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(x, y - 62, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y - 62);
      ctx.lineTo(x, y - 78);
      ctx.stroke();
      break;
    case 'sydney_opera':
      drawIsoBox(ctx, x, y, 42, 20, 6, '#e2e8f0', '#94a3b8', '#64748b');
      // Sculptural white harbour shells
      for (let i = -1; i <= 1; i++) {
        const ox = x + i * 10;
        const oh = i === 0 ? 28 : 20;
        ctx.fillStyle = i === 1 ? '#f1f5f9' : '#ffffff';
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ox - 10, y - 5);
        ctx.quadraticCurveTo(ox - 4, y - oh - 6, ox + 10, y - oh);
        ctx.quadraticCurveTo(ox + 6, y - 10, ox + 12, y - 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    case 'nyc_spire':
      drawIsoBox(ctx, x, y, 24, 12, 14, '#cbd5e1', '#64748b', '#475569');
      drawIsoBox(ctx, x, y - 14, 18, 9, 52, '#bae6fd', '#0284c7', '#1e3a8a');
      drawIsoBox(ctx, x, y - 66, 12, 6, 8, '#f8fafc', '#94a3b8', '#64748b');
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x, y - 74);
      ctx.lineTo(x, y - 94);
      ctx.stroke();
      break;
    default:
      break;
  }
}

function drawRegionalMegastructures(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  time: number
) {
  for (const island of GLOBAL_ISLANDS) {
    const id = island.hub.id;
    if (!state.globalHubs.includes(id)) continue;
    const projects = state.regionalData?.[id]?.projects || [];
    if (projects.length === 0) continue;

    const cIso = gridToIso(island.centerX, island.centerY, 10);

    // Rotterdam Offshore Wind Farm: spinning white turbines in the water!
    if (id === 'rotterdam' && projects.includes('rdm_wind')) {
      const turbOffsets = [
        { dx: -175, dy: -22 },
        { dx: -195, dy: 14 },
        { dx: -155, dy: 40 },
      ];
      for (const to of turbOffsets) {
        const tx = cIso.x + to.dx;
        const ty = cIso.y + to.dy;
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx, ty - 34);
        ctx.stroke();

        ctx.save();
        ctx.translate(tx, ty - 34);
        ctx.rotate(time * 2.4 + to.dx);
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2;
        for (let b = 0; b < 3; b++) {
          ctx.rotate((Math.PI * 2) / 3);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -13);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // Chennai Palk Strait Ferry Link: twin glowing crossing!
    if (id === 'chennai' && projects.includes('chennai_ferry')) {
      const jaffna = gridToIso(9, 4, 8);
      const chen = gridToIso(island.terminalX, island.terminalY + 2, 8);
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.8)';
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 5]);
      ctx.lineDashOffset = -time * 28;
      ctx.beginPath();
      ctx.moveTo(jaffna.x, jaffna.y);
      ctx.lineTo(chen.x, chen.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Dubai Artificial Palm Lagoon Islets
    if (id === 'dubai' && projects.includes('dubai_palm')) {
      const palmIso = gridToIso(island.hub.isoOriginX - 1.2, island.hub.isoOriginY + 4.5, 2);
      ctx.save();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.ellipse(palmIso.x, palmIso.y, 26, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.stroke();
      drawPalm(ctx, palmIso.x - 6, palmIso.y - 2, time, 0.3);
      drawPalm(ctx, palmIso.x + 8, palmIso.y, time, 0.7);
      ctx.restore();
    }

    // Singapore Automated Gantry Port Glow
    if (id === 'singapore' && projects.includes('sg_gantry')) {
      const pIso = gridToIso(island.hub.isoOriginX + 1, island.hub.isoOriginY + 5, 8);
      ctx.save();
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(pIso.x - 10, pIso.y);
      ctx.lineTo(pIso.x - 10, pIso.y - 30);
      ctx.lineTo(pIso.x + 16, pIso.y - 30);
      ctx.stroke();
      ctx.restore();
    }

    // Tokyo Shinkansen Express Line
    if (id === 'tokyo' && projects.includes('tyo_shinkansen')) {
      const a = gridToIso(island.hub.isoOriginX + 1, island.terminalY, 13);
      const b = gridToIso(island.hub.isoOriginX + island.hub.isoW - 2, island.terminalY, 13);
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      const t = (time * 0.9) % 1;
      const sx = a.x + (b.x - a.x) * t;
      const sy = a.y + (b.y - a.y) * t;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 12, 3.2, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Sydney Outback Solar Megagrid
    if (id === 'sydney' && projects.includes('syd_solar')) {
      const sIso = gridToIso(island.hub.isoOriginX + 5.2, island.hub.isoOriginY + 1.5, 11);
      drawIsoBox(ctx, sIso.x, sIso.y, 18, 9, 3, '#0284c7', '#1e3a8a', '#0f172a');
      drawIsoBox(ctx, sIso.x + 18, sIso.y + 9, 18, 9, 3, '#38bdf8', '#0284c7', '#0f172a');
    }

    // New York Wall Street IPO Golden Spire Glow
    if (id === 'new_york' && projects.includes('nyc_ipo')) {
      const nIso = gridToIso(island.terminalX, island.terminalY, 12);
      const pulse = 0.5 + 0.5 * Math.sin(time * 4);
      ctx.save();
      ctx.fillStyle = `rgba(253, 224, 71, ${0.25 + pulse * 0.35})`;
      ctx.beginPath();
      ctx.arc(nIso.x, nIso.y - 94, 12 + pulse * 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawRegionalIslandVehicles(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  time: number
) {
  for (const island of GLOBAL_ISLANDS) {
    const id = island.hub.id;
    if (!state.globalHubs.includes(id)) continue;
    const rState = state.regionalData?.[id];
    const courierCnt = rState?.fleet?.courier || 0;
    const transitCnt = rState?.fleet?.transit || 0;
    const heavyCnt = rState?.fleet?.heavy || 0;
    // Always show 1 subtle starter courier on unlocked islands so they feel alive immediately!
    const totalShow = Math.min(6, Math.max(1, courierCnt + transitCnt + heavyCnt));

    const ox = island.hub.isoOriginX;
    const oy = island.hub.isoOriginY;
    const tx = island.terminalX;
    const ty = island.terminalY;

    // Cross road patrol loop on that island
    const waypoints = [
      { x: ox + 1.5, y: ty },
      { x: tx, y: ty },
      { x: ox + island.hub.isoW - 2.2, y: ty },
      { x: tx, y: ty },
      { x: tx, y: oy + 1.5 },
      { x: tx, y: oy + island.hub.isoH - 2.2 },
    ];

    for (let i = 0; i < totalShow; i++) {
      const kind: 'courier' | 'transit' | 'heavy' =
        i < heavyCnt ? 'heavy' : i < heavyCnt + transitCnt ? 'transit' : 'courier';
      const speed = kind === 'heavy' ? 0.45 : kind === 'transit' ? 0.65 : 0.9;
      const prog = (time * speed + i * (waypoints.length / totalShow)) % waypoints.length;
      const idx = Math.floor(prog);
      const frac = prog - idx;
      const p1 = waypoints[idx];
      const p2 = waypoints[(idx + 1) % waypoints.length];
      const gx = p1.x + (p2.x - p1.x) * frac;
      const gy = p1.y + (p2.y - p1.y) * frac;
      const iso = gridToIso(gx, gy, 13);

      ctx.save();
      ctx.translate(iso.x, iso.y);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(0, 3, kind === 'heavy' ? 12 : 8, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      if (kind === 'heavy') {
        drawIsoBox(ctx, 0, 1, 18, 9, 9, '#f97316', '#ea580c', '#1e293b', '#0f172a');
      } else if (kind === 'transit') {
        drawIsoBox(ctx, 0, 1, 16, 8, 8, '#38bdf8', '#0284c7', '#0f172a', '#0f172a');
      } else {
        const col = id === 'new_york' ? '#facc15' : id === 'dubai' ? '#fef08a' : '#f8fafc';
        drawIsoBox(ctx, 0, 1, 12, 7, 7, col, '#f59e0b', '#cbd5e1', '#334155');
      }
      ctx.restore();
    }
  }
}

function drawGlobalTradeRoutes(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  time: number
) {
  const portIso = gridToIso(PORT_POS.x, PORT_POS.y, 6);
  const airIso = gridToIso(AIRPORT_POS.x, AIRPORT_POS.y, 16);

  for (const island of GLOBAL_ISLANDS) {
    const unlocked = state.globalHubs.includes(island.hub.id);
    if (!unlocked) continue;

    const destIso = gridToIso(island.terminalX, island.terminalY, 12);
    const startIso = island.hub.id === 'chennai' || island.hub.id === 'singapore' || island.hub.id === 'rotterdam'
      ? portIso
      : airIso;
    const isAir = startIso === airIso;

    const midX = (startIso.x + destIso.x) / 2;
    const dist = Math.hypot(destIso.x - startIso.x, destIso.y - startIso.y);
    const midY = (startIso.y + destIso.y) / 2 - (isAir ? Math.min(220, dist * 0.28) : Math.min(90, dist * 0.12));

    // Glowing dashed shipping / air arc
    ctx.save();
    ctx.strokeStyle = isAir ? 'rgba(251, 191, 36, 0.55)' : 'rgba(56, 189, 248, 0.58)';
    ctx.lineWidth = isAir ? 2.2 : 2.6;
    ctx.setLineDash([8, 8]);
    ctx.lineDashOffset = -time * (isAir ? 36 : 22);
    ctx.beginPath();
    ctx.moveTo(startIso.x, startIso.y);
    ctx.quadraticCurveTo(midX, midY, destIso.x, destIso.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Moving live ship or cargo plane traveling along the quadratic arc!
    const t = ((time * (isAir ? 0.14 : 0.085)) + island.hub.isoOriginX * 0.07) % 1;
    const inv = 1 - t;
    const vx = inv * inv * startIso.x + 2 * inv * t * midX + t * t * destIso.x;
    const vy = inv * inv * startIso.y + 2 * inv * t * midY + t * t * destIso.y;

    ctx.translate(vx, vy);
    if (isAir) {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.ellipse(0, 0, 8.5, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.fillRect(-4, -3.5, 8, 3);
    }
    ctx.restore();
  }
}

function drawLotusTower(ctx: CanvasRenderingContext2D, x: number, y: number, time: number) {
  // Base podium
  drawIsoBox(ctx, x, y, 30, 15, 10, '#f1f5f9', '#cbd5e1', '#94a3b8');
  // Slender emerald stalk
  const stalkGrad = ctx.createLinearGradient(x - 4, y - 10, x + 4, y - 88);
  stalkGrad.addColorStop(0, '#0f766e');
  stalkGrad.addColorStop(1, '#2dd4bf');
  ctx.fillStyle = stalkGrad;
  ctx.beginPath();
  ctx.moveTo(x - 5, y - 10);
  ctx.lineTo(x + 5, y - 10);
  ctx.lineTo(x + 2.5, y - 76);
  ctx.lineTo(x - 2.5, y - 76);
  ctx.closePath();
  ctx.fill();

  // Iconic magenta-pink lotus bud!
  const glow = Math.sin(time * 2.5) * 0.15 + 0.85;
  ctx.fillStyle = `rgba(219, 39, 119, ${glow})`;
  ctx.beginPath();
  ctx.ellipse(x, y - 82, 9.5, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Golden-pink petals
  ctx.strokeStyle = '#fbcfe8';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(x, y - 82, 6, 0.4, Math.PI - 0.4);
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.moveTo(x - 1, y - 95);
  ctx.lineTo(x + 1, y - 95);
  ctx.lineTo(x, y - 114);
  ctx.closePath();
  ctx.fill();
  // Aviation beacon
  if (Math.sin(time * 6) > 0) {
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(x, y - 114, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDepot(ctx: CanvasRenderingContext2D, x: number, y: number, time: number) {
  // Pulse ring inviting clicks!
  const pulse = (Math.sin(time * 3.5) + 1) * 0.5;
  ctx.strokeStyle = `rgba(251, 191, 36, ${0.35 + pulse * 0.45})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y, 28 + pulse * 5, 14 + pulse * 2.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Main dispatch hall
  drawIsoBox(ctx, x, y, 42, 21, 18, '#f59e0b', '#fef3c7', '#fde68a', '#b45309');
  // Garage bay door
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(x + 4, y + 6);
  ctx.lineTo(x + 16, y);
  ctx.lineTo(x + 16, y - 10);
  ctx.lineTo(x + 4, y - 4);
  ctx.closePath();
  ctx.fill();
  // Roof stripe
  drawIsoBox(ctx, x, y - 18, 22, 11, 5, '#dc2626', '#991b1b', '#7f1d1d');
}

function drawPortCrane(ctx: CanvasRenderingContext2D, x: number, y: number, unlocked: boolean) {
  // Shipping container stacks
  if (unlocked) {
    drawIsoBox(ctx, x + 12, y - 4, 16, 8, 9, '#ef4444', '#b91c1c', '#991b1b');
    drawIsoBox(ctx, x + 12, y - 13, 16, 8, 9, '#0ea5e9', '#0284c7', '#0369a1');
    drawIsoBox(ctx, x - 12, y + 2, 16, 8, 9, '#f59e0b', '#d97706', '#b45309');
  }
  // Gantry crane legs
  ctx.strokeStyle = unlocked ? '#f97316' : '#64748b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 2);
  ctx.lineTo(x - 4, y - 42);
  ctx.lineTo(x + 6, y - 42);
  ctx.lineTo(x + 10, y + 2);
  ctx.stroke();
  // Boom arm pointing out to ocean
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(x - 32, y - 38);
  ctx.lineTo(x + 18, y - 42);
  ctx.stroke();
}

function drawAirportTower(ctx: CanvasRenderingContext2D, x: number, y: number, unlocked: boolean, time: number) {
  drawIsoBox(ctx, x, y, 24, 12, 12, '#f8fafc', '#e2e8f0', '#cbd5e1');
  drawIsoBox(ctx, x, y - 12, 10, 5, 22, '#f1f5f9', '#cbd5e1', '#94a3b8');
  drawIsoBox(ctx, x, y - 34, 20, 10, 8, unlocked ? '#0ea5e9' : '#64748b', '#0284c7', '#0369a1');
  // Radar spin bar
  const ang = time * 3;
  ctx.strokeStyle = unlocked ? '#38bdf8' : '#94a3b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - Math.cos(ang) * 7, y - 46);
  ctx.lineTo(x + Math.cos(ang) * 7, y - 46);
  ctx.stroke();
}

function drawSpaceportPad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  state: GameState,
  time: number
) {
  const unlocked = state.unlockedHubs.includes('spaceport');
  const hasVab = state.aerospaceOwned.includes('vab');
  const hasRocket = state.aerospaceOwned.includes('rocket_serendib') || state.aerospaceOwned.includes('rocket_heavy');

  // Concrete launch pad apron
  drawIsoBox(ctx, x, y, 52, 26, 5, '#78716c', '#57534e', '#44403c');
  // Blast circle
  ctx.fillStyle = '#292524';
  ctx.beginPath();
  ctx.ellipse(x, y - 5, 16, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Launch tower gantry
  ctx.strokeStyle = unlocked ? '#ea580c' : '#64748b';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(x - 14, y - 4);
  ctx.lineTo(x - 14, y - 56);
  ctx.moveTo(x - 8, y - 4);
  ctx.lineTo(x - 8, y - 56);
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(x - 14, y - 12 - i * 10);
    ctx.lineTo(x - 8, y - 12 - i * 10);
    ctx.stroke();
  }

  // VAB building nearby
  if (hasVab) {
    drawIsoBox(ctx, x + 28, y - 12, 24, 14, 34, '#e2e8f0', '#cbd5e1', '#64748b');
  }

  // Standing or launching rocket!
  const ls = state.launchState;
  const showRocket = unlocked && (hasRocket || ls.active);
  if (showRocket) {
    const alt = ls.active ? ls.altitude : 0;
    const shakeX = ls.active && ls.phase === 'countdown' ? (Math.random() - 0.5) * 2.5 : 0;
    const rx = x + shakeX;
    const ry = y - 6 - alt;

    // Rocket exhaust flame!
    if (ls.active && (ls.phase === 'liftoff' || ls.countdownSec <= 1)) {
      const fLen = ls.phase === 'liftoff' ? 32 + Math.random() * 18 : 10 + Math.random() * 6;
      const grad = ctx.createLinearGradient(rx, ry, rx, ry + fLen);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.3, '#fde047');
      grad.addColorStop(0.7, '#f97316');
      grad.addColorStop(1, 'rgba(239,68,68,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(rx - 5, ry);
      ctx.lineTo(rx + 5, ry);
      ctx.lineTo(rx, ry + fLen);
      ctx.closePath();
      ctx.fill();
    }

    // Smoke particles anchored to launchpad
    for (const p of state.particles) {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.alpha * 0.7;
      ctx.beginPath();
      ctx.arc(x + p.x, y - 6 + p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Rocket body
    const isHeavy = state.aerospaceOwned.includes('rocket_heavy');
    if (isHeavy) {
      // Side boosters
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(rx - 10, ry - 30, 4, 28);
      ctx.fillRect(rx + 6, ry - 30, 4, 28);
    }
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(rx - 4.5, ry - 42, 9, 40);
    // Sri Lankan maroon & gold accent band
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(rx - 4.5, ry - 18, 9, 6);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(rx - 4.5, ry - 21, 9, 2.5);
    // Nosecone fairing
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(rx - 4.5, ry - 42);
    ctx.lineTo(rx + 4.5, ry - 42);
    ctx.lineTo(rx, ry - 54);
    ctx.closePath();
    ctx.fill();
    // Fins
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(rx - 4.5, ry - 8);
    ctx.lineTo(rx - 9, ry);
    ctx.lineTo(rx - 4.5, ry - 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(rx + 4.5, ry - 8);
    ctx.lineTo(rx + 9, ry);
    ctx.lineTo(rx + 4.5, ry - 2);
    ctx.fill();
  }

  // Pad warning glow when countdown active
  if (ls.active && ls.phase === 'countdown') {
    const a = 0.35 + Math.sin(time * 16) * 0.25;
    ctx.fillStyle = `rgba(251, 146, 60, ${a})`;
    ctx.beginPath();
    ctx.ellipse(x, y - 5, 22, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWarehouseBuilding(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  wh: PlacedWarehouse
) {
  const def = WAREHOUSE_MAP.get(wh.defId);
  if (!def) return;
  const h = def.height + (wh.level - 1) * 6;
  drawIsoBox(ctx, x, y, 42, 21, h, def.color, '#e2e8f0', '#94a3b8', '#334155');
  // Loading bay doors
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x - 10, y - 5, 6, 8);
  ctx.fillRect(x + 4, y - 5, 6, 8);
  // Level badge floating cleanly on roof
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(x - 12, y - h - 16, 24, 14, 4);
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 9px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`L${wh.level}`, x, y - h - 6);
}

function drawEmptyPlot(ctx: CanvasRenderingContext2D, x: number, y: number, time: number, isHovered: boolean) {
  const pulse = (Math.sin(time * 3) + 1) * 0.5;
  drawDiamond(
    ctx,
    x,
    y,
    TILE_W - 12,
    TILE_H - 6,
    isHovered ? 'rgba(56, 189, 248, 0.28)' : `rgba(255, 255, 255, ${0.09 + pulse * 0.08})`,
    isHovered ? '#38bdf8' : 'rgba(251, 191, 36, 0.65)',
    isHovered ? 2 : 1.2
  );
  ctx.fillStyle = isHovered ? '#e0f2fe' : '#fef08a';
  ctx.font = 'bold 14px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('+', x, y + 4);
}

function drawVehicle(ctx: CanvasRenderingContext2D, v: VehicleInstance, state: GameState) {
  const def = VEHICLE_MAP.get(v.defId);
  if (!def) return;

  const isAir = v.category === 'aviation';
  const isSea = v.category === 'marine';
  const baseElev = isSea ? 1 : isAir ? 64 : 12;
  const iso = gridToIso(v.x, v.y, baseElev);
  const bob = isSea ? Math.sin(v.bobOffset) * 1.8 : isAir ? Math.sin(v.bobOffset * 0.6) * 2.5 : 0;
  const x = iso.x;
  const y = iso.y + bob;

  // Ground shadow for airplanes!
  if (isAir) {
    const sh = gridToIso(v.x, v.y, 12);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(sh.x, sh.y, 16, 7, v.angle * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(x, y);

  if (v.category === 'vans') {
    // Drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 3, 9, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Boxy delivery van
    drawIsoBox(ctx, 0, 1, 14, 8, 8, def.color, def.accentColor, '#e2e8f0', '#334155');
    // Windshield dot
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(-3, -6, 6, 3);
  } else if (v.category === 'buses') {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 13, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    const isDD = v.defId === 'double_decker';
    drawIsoBox(ctx, 0, 1, 20, 10, isDD ? 15 : 10, def.color, def.color, def.accentColor, '#1e293b');
    // Passenger windows
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(-6, isDD ? -11 : -6, 12, 2.5);
    if (isDD) ctx.fillRect(-6, -6, 12, 2.5);
  } else if (v.category === 'freight') {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 15, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tractor cab
    drawIsoBox(ctx, -6, 2, 10, 7, 8, def.accentColor, def.accentColor, '#334155');
    // Container trailer
    drawIsoBox(ctx, 5, -1, 18, 9, 10, def.color, def.color, '#1e293b', '#0f172a');
  } else if (v.category === 'marine') {
    // Ocean foam wake
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-6, 4, 16, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Hull
    drawIsoBox(ctx, 0, 2, 28, 12, 6, '#334155', def.color, '#0f172a');
    // Cargo containers stacked
    drawIsoBox(ctx, 3, -4, 14, 7, 5, def.accentColor, '#dc2626', '#0284c7');
    // Bridge tower
    drawIsoBox(ctx, -8, -4, 7, 5, 8, '#f8fafc', '#cbd5e1', '#94a3b8');
  } else if (v.category === 'aviation') {
    const dirSign = Math.cos(v.angle) >= 0 ? 1 : -1;
    ctx.scale(dirSign, 1);
    // Fuselage
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 4.5, -0.15, 0, Math.PI * 2);
    ctx.fill();
    // Wings
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(8, -11);
    ctx.lineTo(12, -10);
    ctx.lineTo(4, 1);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-4, 2);
    ctx.lineTo(4, 12);
    ctx.lineTo(8, 11);
    ctx.lineTo(4, 2);
    ctx.closePath();
    ctx.fill();
    // Tail fin
    ctx.fillStyle = def.accentColor;
    ctx.beginPath();
    ctx.moveTo(-14, 1);
    ctx.lineTo(-19, -8);
    ctx.lineTo(-12, -7);
    ctx.lineTo(-9, 1);
    ctx.closePath();
    ctx.fill();
    // Beacon blink
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(10, -10, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Unstaffed indicator dot!
  if (v.driverIds.length === 0 && !isAir) {
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, -18, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 6px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, -16);
  }

  ctx.restore();
  void state;
}

function drawDistrictLabel(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  elevation: number,
  label: string,
  sub?: string,
  color = '#fbbf24'
) {
  const iso = gridToIso(gx, gy, elevation);
  ctx.save();
  ctx.font = '700 10px "Space Grotesk", Inter, sans-serif';
  const w = Math.max(ctx.measureText(label).width + 14, sub ? ctx.measureText(sub).width + 14 : 0);
  const h = sub ? 26 : 18;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(iso.x - w / 2, iso.y - h / 2, w, h, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.fillText(label, iso.x, iso.y + (sub ? -2 : 3.5));
  if (sub) {
    ctx.fillStyle = color;
    ctx.font = '600 8px Inter, sans-serif';
    ctx.fillText(sub, iso.x, iso.y + 8.5);
  }
  ctx.restore();
}

export function renderIsometricWorld(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  camera: CameraState,
  state: GameState,
  opts: RenderOptions
) {
  ctx.save();

  // Deep tropical Indian Ocean sky/water backdrop
  const bg = ctx.createRadialGradient(width * 0.45, height * 0.42, 80, width * 0.5, height * 0.5, Math.max(width, height));
  bg.addColorStop(0, '#0e4c75');
  bg.addColorStop(0.55, '#0a3357');
  bg.addColorStop(1, '#061a30');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle screen shake (rocket launch!)
  const shakeX = state.screenShake > 0 ? (Math.random() - 0.5) * state.screenShake : 0;
  const shakeY = state.screenShake > 0 ? (Math.random() - 0.5) * state.screenShake : 0;

  ctx.translate(width / 2 + camera.x + shakeX, height / 2 + camera.y + shakeY);
  ctx.scale(camera.zoom, camera.zoom);

  // Build quick lookup for placed warehouses
  const whMap = new Map<string, PlacedWarehouse>();
  for (const wh of state.warehouses) whMap.set(`${wh.tileX},${wh.tileY}`, wh);

  // Subtle ambient ocean ripple rings around each separate global landmass!
  for (const island of GLOBAL_ISLANDS) {
    const unlocked = state.globalHubs.includes(island.hub.id);
    const cIso = gridToIso(island.centerX, island.centerY, 0);
    const rx = island.hub.isoW * (TILE_W * 0.48);
    const ry = island.hub.isoH * (TILE_H * 0.56);
    const pulse = Math.sin(opts.time * 1.4 + island.hub.isoOriginX) * 8;
    ctx.save();
    ctx.fillStyle = unlocked ? 'rgba(14, 165, 233, 0.22)' : 'rgba(15, 23, 42, 0.35)';
    ctx.beginPath();
    ctx.ellipse(cIso.x, cIso.y + 8, rx + pulse, ry + pulse * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = unlocked
      ? 'rgba(56, 189, 248, 0.35)'
      : 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = unlocked ? 1.8 : 1.5;
    ctx.setLineDash([7, 7]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Pass 1: Collect ALL terrain tiles (Sri Lanka + 7 global islands) sorted back-to-front!
  type TerrainDraw = { depth: number; tile: MapTile; locked: boolean };
  const terrainList: TerrainDraw[] = [];

  for (let y = 0; y < MAP_SIZE; y++) {
    for (let x = 0; x < MAP_SIZE; x++) {
      terrainList.push({ depth: x + y, tile: ISLAND_MAP[y][x], locked: false });
    }
  }
  for (const island of GLOBAL_ISLANDS) {
    const locked = !state.globalHubs.includes(island.hub.id);
    for (const tile of island.tiles) {
      terrainList.push({ depth: tile.x + tile.y, tile, locked });
    }
  }

  terrainList.sort((a, b) => a.depth - b.depth);

  for (const td of terrainList) {
    const tile = td.tile;
    const elev = Math.max(0, tile.elevation);
    const iso = gridToIso(tile.x, tile.y, elev);
    const hovered = opts.hoverTile?.x === tile.x && opts.hoverTile?.y === tile.y;
    const selected = opts.selectedPlot?.x === tile.x && opts.selectedPlot?.y === tile.y;
    ctx.save();
    if (td.locked) ctx.globalAlpha = 0.48;
    drawTileBase(ctx, tile, iso.x, iso.y, opts.time, hovered, selected);
    ctx.restore();
  }

  // Pass 1.5: Draw glowing sea & air trade arcs linking Sri Lanka to unlocked global islands!
  drawGlobalTradeRoutes(ctx, state, opts.time);

  // Pass 2: Draw landmarks, trees, warehouses, and ground/sea vehicles sorted by depth (x + y)
  type DrawItem = { depth: number; draw: () => void };
  const items: DrawItem[] = [];

  const queueTileDecor = (tile: MapTile, locked: boolean) => {
    const elev = Math.max(0, tile.elevation);
    const iso = gridToIso(tile.x, tile.y, elev);
    const wh = whMap.get(`${tile.x},${tile.y}`);

    if (wh) {
      items.push({
        depth: tile.x + tile.y + 0.15,
        draw: () => drawWarehouseBuilding(ctx, iso.x, iso.y, wh),
      });
      return;
    }

    if (tile.isPlot && !locked) {
      const hovered = opts.hoverTile?.x === tile.x && opts.hoverTile?.y === tile.y;
      items.push({
        depth: tile.x + tile.y + 0.05,
        draw: () => drawEmptyPlot(ctx, iso.x, iso.y, opts.time, hovered),
      });
      return;
    }

    if (!tile.landmark) return;

    const wrapLocked = (fn: () => void) => () => {
      if (locked) {
        ctx.save();
        ctx.globalAlpha = 0.45;
        fn();
        ctx.restore();
      } else {
        fn();
      }
    };

    switch (tile.landmark) {
      case 'palm':
        items.push({
          depth: tile.x + tile.y + 0.1,
          draw: wrapLocked(() => drawPalm(ctx, iso.x, iso.y, opts.time, tile.decorSeed)),
        });
        break;
      case 'tree':
        items.push({
          depth: tile.x + tile.y + 0.1,
          draw: wrapLocked(() => drawTree(ctx, iso.x, iso.y, tile.decorSeed)),
        });
        break;
      case 'sakura':
        items.push({
          depth: tile.x + tile.y + 0.1,
          draw: wrapLocked(() => drawSakura(ctx, iso.x, iso.y, tile.decorSeed)),
        });
        break;
      case 'tea_bush':
        items.push({
          depth: tile.x + tile.y + 0.05,
          draw: () => {
            ctx.fillStyle = '#166534';
            ctx.beginPath();
            ctx.ellipse(iso.x - 5, iso.y, 7, 3.5, 0, 0, Math.PI * 2);
            ctx.ellipse(iso.x + 5, iso.y - 2, 7, 3.5, 0, 0, Math.PI * 2);
            ctx.fill();
          },
        });
        break;
      case 'house':
        items.push({
          depth: tile.x + tile.y + 0.12,
          draw: wrapLocked(() => drawIsoBox(ctx, iso.x, iso.y, 18, 9, 10, '#c2410c', '#fef3c7', '#fde68a')),
        });
        break;
      case 'office':
        items.push({
          depth: tile.x + tile.y + 0.18,
          draw: wrapLocked(() =>
            drawIsoBox(ctx, iso.x, iso.y, 20, 10, 22 + Math.floor(tile.decorSeed * 18), '#38bdf8', '#0ea5e9', '#0369a1')
          ),
        });
        break;
      case 'temple':
        items.push({
          depth: tile.x + tile.y + 0.2,
          draw: () => {
            drawIsoBox(ctx, iso.x, iso.y, 26, 13, 12, '#f59e0b', '#fef9c3', '#fde047');
            drawIsoBox(ctx, iso.x, iso.y - 12, 16, 8, 8, '#b45309', '#f59e0b', '#d97706');
          },
        });
        break;
      case 'lighthouse':
        items.push({
          depth: tile.x + tile.y + 0.15,
          draw: () => {
            drawIsoBox(ctx, iso.x, iso.y, 12, 6, 28, '#ef4444', '#f8fafc', '#cbd5e1');
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(iso.x, iso.y - 30, 3.5, 0, Math.PI * 2);
            ctx.fill();
          },
        });
        break;
      case 'lotus_tower':
        items.push({ depth: tile.x + tile.y + 0.3, draw: () => drawLotusTower(ctx, iso.x, iso.y, opts.time) });
        break;
      case 'depot':
        items.push({ depth: tile.x + tile.y + 0.25, draw: () => drawDepot(ctx, iso.x, iso.y, opts.time) });
        break;
      case 'port_crane':
        items.push({
          depth: tile.x + tile.y + 0.25,
          draw: () => drawPortCrane(ctx, iso.x, iso.y, state.unlockedHubs.includes('colombo_port')),
        });
        break;
      case 'airport_tower':
        items.push({
          depth: tile.x + tile.y + 0.25,
          draw: () =>
            drawAirportTower(ctx, iso.x, iso.y, state.unlockedHubs.includes('bia_airport'), opts.time),
        });
        break;
      case 'launchpad':
        items.push({ depth: tile.x + tile.y + 0.35, draw: () => drawSpaceportPad(ctx, iso.x, iso.y, state, opts.time) });
        break;
      case 'chennai_gopuram':
      case 'singapore_gardens':
      case 'dubai_burj':
      case 'rotterdam_windmill':
      case 'tokyo_tower':
      case 'sydney_opera':
      case 'nyc_spire':
        items.push({
          depth: tile.x + tile.y + 0.32,
          draw: wrapLocked(() =>
            drawGlobalLandmark(ctx, iso.x, iso.y, tile.landmark!, opts.time, !locked)
          ),
        });
        break;
    }
  };

  for (let y = 0; y < MAP_SIZE; y++) {
    for (let x = 0; x < MAP_SIZE; x++) {
      queueTileDecor(ISLAND_MAP[y][x], false);
    }
  }
  for (const island of GLOBAL_ISLANDS) {
    const locked = !state.globalHubs.includes(island.hub.id);
    for (const tile of island.tiles) {
      queueTileDecor(tile, locked);
    }
  }

  // Add non-aviation vehicles into depth-sorted list
  for (const v of state.vehicles) {
    if (v.category === 'aviation') continue;
    items.push({
      depth: v.x + v.y + 0.22,
      draw: () => drawVehicle(ctx, v, state),
    });
  }

  items.sort((a, b) => a.depth - b.depth);
  for (const it of items) it.draw();

  // Pass 3: Airplanes always render high above terrain!
  for (const v of state.vehicles) {
    if (v.category === 'aviation') drawVehicle(ctx, v, state);
  }

  // Pass 3.5: Local fleets & signature megastructures on unlocked Global Islands!
  drawRegionalIslandVehicles(ctx, state, opts.time);
  drawRegionalMegastructures(ctx, state, opts.time);

  // Pass 4: Crisp District Labels (Sri Lanka + all 7 Global Islands!)
  drawDistrictLabel(ctx, DEPOT_POS.x, DEPOT_POS.y, 58, 'COLOMBO DEPOT', 'CLICK: DISPATCH', '#fbbf24');
  drawDistrictLabel(
    ctx,
    PORT_POS.x,
    PORT_POS.y,
    58,
    'COLOMBO PORT',
    state.unlockedHubs.includes('colombo_port') ? 'ACTIVE' : 'LOCKED',
    state.unlockedHubs.includes('colombo_port') ? '#38bdf8' : '#94a3b8'
  );
  drawDistrictLabel(
    ctx,
    AIRPORT_POS.x,
    AIRPORT_POS.y,
    60,
    'BIA AIRPORT',
    state.unlockedHubs.includes('bia_airport') ? 'ACTIVE' : 'LOCKED',
    state.unlockedHubs.includes('bia_airport') ? '#38bdf8' : '#94a3b8'
  );
  drawDistrictLabel(
    ctx,
    SPACEPORT_POS.x,
    SPACEPORT_POS.y,
    72,
    'CEYLON SPACEPORT',
    state.unlockedHubs.includes('spaceport')
      ? `${state.launchedSatellites.length}/5 ORBIT`
      : 'ENDGAME',
    state.unlockedHubs.includes('spaceport') ? '#c084fc' : '#94a3b8'
  );
  drawDistrictLabel(ctx, 13, 8, 52, 'KANDY HILLS', undefined, '#4ade80');

  for (const island of GLOBAL_ISLANDS) {
    const unlocked = state.globalHubs.includes(island.hub.id);
    const projDone = state.regionalData?.[island.hub.id]?.projects?.length || 0;
    drawDistrictLabel(
      ctx,
      island.terminalX,
      island.terminalY,
      unlocked ? 88 : 68,
      island.hub.city.toUpperCase(),
      unlocked
        ? `ACTIVE • ${projDone}/3 PROJECTS • CLICK`
        : `LOCKED • ${formatShortLKR(island.hub.cost)}`,
      unlocked ? '#38bdf8' : '#fbbf24'
    );
  }

  // Pass 4.5: Expanding unlock ripples when global landmasses open up!
  for (const r of state.unlockRipples) {
    if (r.life < 0) continue;
    const p = r.life / r.maxLife;
    const iso = gridToIso(r.gridX, r.gridY, 10);
    ctx.save();
    ctx.strokeStyle = r.color;
    ctx.globalAlpha = Math.max(0, 1 - p);
    ctx.lineWidth = 4 * (1 - p * 0.6);
    ctx.beginPath();
    ctx.ellipse(iso.x, iso.y, 40 + p * 340, 20 + p * 170, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Pass 5: Floating income popups
  for (const ft of state.floatingTexts) {
    const iso = gridToIso(ft.gridX, ft.gridY, ft.zOffset);
    const alpha = Math.max(0, 1 - ft.life / ft.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '800 13px "Space Grotesk", Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.lineWidth = 3.5;
    ctx.strokeText(ft.text, iso.x, iso.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, iso.x, iso.y);
    ctx.restore();
  }

  ctx.restore();
}

export function pickTileAtScreen(
  screenX: number,
  screenY: number,
  width: number,
  height: number,
  camera: CameraState
): { x: number; y: number } | null {
  const worldX = (screenX - width / 2 - camera.x) / camera.zoom;
  const worldY = (screenY - height / 2 - camera.y) / camera.zoom;

  // Test ALL tiles (Sri Lanka + all 7 Global Islands) front-to-back for crisp clicking!
  const candidates: MapTile[] = [];
  for (let y = 0; y < MAP_SIZE; y++) {
    for (let x = 0; x < MAP_SIZE; x++) {
      candidates.push(ISLAND_MAP[y][x]);
    }
  }
  for (const island of GLOBAL_ISLANDS) {
    for (const t of island.tiles) {
      candidates.push(t);
    }
  }

  candidates.sort((a, b) => b.x + b.y - (a.x + a.y));

  for (const tile of candidates) {
    const elev = Math.max(0, tile.elevation);
    const iso = gridToIso(tile.x, tile.y, elev);
    const dx = Math.abs(worldX - iso.x) / (TILE_W / 2);
    const dy = Math.abs(worldY - iso.y) / (TILE_H / 2);
    if (dx + dy <= 1.05) {
      return { x: tile.x, y: tile.y };
    }
  }

  const approx = isoToGrid(worldX, worldY);
  const rx = Math.round(approx.x);
  const ry = Math.round(approx.y);
  if (rx >= 0 && rx < MAP_SIZE && ry >= 0 && ry < MAP_SIZE) {
    return { x: rx, y: ry };
  }
  return null;
}
