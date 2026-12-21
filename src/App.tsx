import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Briefcase, Compass, Globe2, Minus, Plus, Zap } from 'lucide-react';
import { BuildPlotModal } from './components/BuildPlotModal';
import { GlobalIslandModal } from './components/GlobalIslandModal';
import { GlobalMapModal } from './components/GlobalMapModal';
import { IslandPanelModal } from './components/IslandPanelModal';
import { LaunchOverlay } from './components/LaunchOverlay';
import { SidePanel } from './components/SidePanel';
import { TopBar } from './components/TopBar';
import { VictoryModal } from './components/VictoryModal';
import { GLOBAL_HUB_CATALOG } from './data/catalog';
import { computeEconomy } from './game/economy';
import {
  AIRPORT_POS,
  ALL_BUILD_PLOTS,
  DEPOT_POS,
  getGlobalIslandById,
  getWorldTile,
  gridToIso,
  PORT_POS,
  SPACEPORT_POS,
} from './game/mapData';
import { pickTileAtScreen, renderIsometricWorld } from './game/renderer';
import {
  assignDriverToVehicle,
  autoAssignAllIdleDrivers,
  buildWarehouse,
  buyAerospaceItem,
  buyLuxury,
  buyRegionalProject,
  buyRegionalVehicle,
  buyVehicle,
  claimActiveContract,
  createInitialState,
  hireDriver,
  loadGame,
  performGlobalHubDispatch,
  performManualDispatch,
  repayLoan,
  resetGame,
  saveGame,
  takeLoan,
  tickSimulation,
  unlockGlobalHub,
  unlockHub,
  upgradeWarehouse,
} from './game/simulation';
import type { ActiveTab, CameraState, DriverTier, GameState, GlobalHubDef, HubId } from './types/game';
import { formatLKR, formatShortLKR } from './utils/format';
import { sound } from './utils/sound';

function createCenteredCamera(): CameraState {
  // Center on the island around (10, 10)
  const centerIso = gridToIso(10.5, 10.5, 10);
  return {
    x: -centerIso.x - 130, // offset left so the right drawer leaves the whole island visible!
    y: -centerIso.y + 10,
    zoom: 0.96,
  };
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<GameState>(loadGame() ?? createInitialState());
  const cameraRef = useRef<CameraState>(createCenteredCamera());
  const cameraTargetRef = useRef<CameraState | null>(null);
  const hoverTileRef = useRef<{ x: number; y: number } | null>(null);
  const dragRef = useRef<{ active: boolean; moved: boolean; startX: number; startY: number; camX: number; camY: number }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    camX: 0,
    camY: 0,
  });

  // React UI state snapshot updated periodically + immediately after player actions
  const [, setTick] = useState(0);
  const [panelOpen, setPanelOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>('fleet');
  const [globalMapOpen, setGlobalMapOpen] = useState(false);
  const [selectedPlot, setSelectedPlot] = useState<{ x: number; y: number; label: string } | null>(null);
  const [selectedLockedHub, setSelectedLockedHub] = useState<GlobalHubDef | null>(null);
  const [activeGlobalHub, setActiveGlobalHub] = useState<GlobalHubDef | null>(null);

  const forceRefresh = useCallback(() => {
    setTick((t) => t + 1);
  }, []);

  const focusGrid = useCallback((gx: number, gy: number, zoom?: number) => {
    const iso = gridToIso(gx, gy, 10);
    const panelOffset = panelOpen ? 160 : 0;
    const z = zoom ?? cameraRef.current.zoom;
    cameraTargetRef.current = {
      x: -iso.x * z - panelOffset,
      y: -iso.y * z + 20,
      zoom: z,
    };
  }, [panelOpen]);

  const handleFocusGlobalIsland = useCallback(
    (id: string) => {
      const isl = getGlobalIslandById(id);
      if (!isl) return;
      focusGrid(isl.centerX, isl.centerY, 0.92);
    },
    [focusGrid]
  );

  const handleViewAllIslands = useCallback(() => {
    const center = gridToIso(9, 7, 10);
    const panelOffset = panelOpen ? 140 : 0;
    cameraTargetRef.current = {
      x: -center.x * 0.34 - panelOffset,
      y: -center.y * 0.34 + 10,
      zoom: 0.34,
    };
  }, [panelOpen]);

  const handleFocusDistrict = useCallback(
    (target: 'depot' | 'port' | 'airport' | 'spaceport') => {
      const map = {
        depot: DEPOT_POS,
        port: PORT_POS,
        airport: AIRPORT_POS,
        spaceport: SPACEPORT_POS,
      };
      const pos = map[target];
      focusGrid(pos.x, pos.y, target === 'spaceport' ? 1.15 : 1.05);
    },
    [focusGrid]
  );

  // Sync mute state
  useEffect(() => {
    sound.muted = stateRef.current.muted;
  }, []);

  // Main game loop (60fps canvas + throttled 4Hz React HUD update + 5s autosave)
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let uiAccum = 0;
    let saveAccum = 0;

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const st = stateRef.current;
      tickSimulation(st, dt);

      // Focus camera automatically on Spaceport during rocket launch!
      if (st.launchState.active && st.launchState.phase === 'countdown') {
        const spIso = gridToIso(SPACEPORT_POS.x, SPACEPORT_POS.y, 12);
        const targetX = -spIso.x * 1.15 - (panelOpen ? 155 : 0);
        const targetY = -spIso.y * 1.15 + 40;
        cameraTargetRef.current = { x: targetX, y: targetY, zoom: 1.15 };
      }

      // Smooth camera glide toward target (for island hops, hub unlocks, zoom-out-all!)
      const tgt = cameraTargetRef.current;
      if (tgt) {
        const lerp = Math.min(1, dt * 5.2);
        cameraRef.current.x += (tgt.x - cameraRef.current.x) * lerp;
        cameraRef.current.y += (tgt.y - cameraRef.current.y) * lerp;
        cameraRef.current.zoom += (tgt.zoom - cameraRef.current.zoom) * lerp;
        if (
          Math.abs(tgt.x - cameraRef.current.x) < 1.5 &&
          Math.abs(tgt.y - cameraRef.current.y) < 1.5 &&
          Math.abs(tgt.zoom - cameraRef.current.zoom) < 0.005
        ) {
          cameraRef.current = { ...tgt };
          cameraTargetRef.current = null;
        }
      }

      // Render canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
          canvas.width = Math.floor(w * dpr);
          canvas.height = Math.floor(h * dpr);
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          renderIsometricWorld(ctx, w, h, cameraRef.current, st, {
            hoverTile: hoverTileRef.current,
            selectedPlot,
            time: now / 1000,
          });
        }
      }

      uiAccum += dt;
      if (uiAccum >= 0.22) {
        uiAccum = 0;
        setTick((t) => (t + 1) % 1000000);
      }

      saveAccum += dt;
      if (saveAccum >= 5) {
        saveAccum = 0;
        saveGame(st);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [panelOpen, selectedPlot]);

  // Keyboard pan controls (WASD / Arrow keys)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const step = 48;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'W', 'a', 'A', 's', 'S', 'd', 'D'].includes(e.key)) {
        cameraTargetRef.current = null;
      }
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') cameraRef.current.y += step;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') cameraRef.current.y -= step;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') cameraRef.current.x += step;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') cameraRef.current.x -= step;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Canvas pointer interactions (drag to pan, wheel to zoom, click Depot/Plots/Hubs/Global Islands!)
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    cameraTargetRef.current = null;
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      camX: cameraRef.current.x,
      camY: cameraRef.current.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      if (Math.hypot(dx, dy) > 5) dragRef.current.moved = true;
      cameraRef.current.x = dragRef.current.camX + dx;
      cameraRef.current.y = dragRef.current.camY + dy;
    }

    hoverTileRef.current = pickTileAtScreen(sx, sy, rect.width, rect.height, cameraRef.current);
    const ht = hoverTileRef.current;
    if (ht && !dragRef.current.active) {
      const t = getWorldTile(ht.x, ht.y);
      const clickable =
        t &&
        (Boolean(t.globalHubId) ||
          t.landmark === 'depot' ||
          t.landmark === 'lotus_tower' ||
          t.landmark === 'port_crane' ||
          t.landmark === 'airport_tower' ||
          t.landmark === 'launchpad' ||
          t.terrain === 'port' ||
          t.terrain === 'runway' ||
          t.terrain === 'spaceport' ||
          t.isPlot);
      e.currentTarget.style.cursor = clickable ? 'pointer' : 'grab';
    } else if (dragRef.current.active) {
      e.currentTarget.style.cursor = 'grabbing';
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasClick = dragRef.current.active && !dragRef.current.moved;
    dragRef.current.active = false;
    e.currentTarget.releasePointerCapture(e.pointerId);

    if (!wasClick) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const tilePos = pickTileAtScreen(sx, sy, rect.width, rect.height, cameraRef.current);
    if (!tilePos) return;

    const tile = getWorldTile(tilePos.x, tilePos.y);
    if (!tile) return;

    // Clicking a separate Global Island across the sea!
    if (tile.globalHubId) {
      const isUnlocked = stateRef.current.globalHubs.includes(tile.globalHubId);
      if (!isUnlocked) {
        const hubDef = GLOBAL_HUB_CATALOG.find((h) => h.id === tile.globalHubId) || null;
        if (hubDef) {
          handleFocusGlobalIsland(hubDef.id);
          setSelectedLockedHub(hubDef);
        }
        return;
      }

      // Unlocked foreign island plot -> build/upgrade warehouse directly on this island!
      const plot = ALL_BUILD_PLOTS.find((p) => p.x === tile.x && p.y === tile.y);
      if (plot) {
        setSelectedPlot(plot);
        return;
      }

      // Unlocked foreign island terminal/land -> dispatch bonus AND open full Island Manager!
      performGlobalHubDispatch(stateRef.current, tile.globalHubId);
      const unlockedDef = GLOBAL_HUB_CATALOG.find((h) => h.id === tile.globalHubId) || null;
      if (unlockedDef) {
        setActiveGlobalHub(unlockedDef);
        handleFocusGlobalIsland(unlockedDef.id);
      }
      forceRefresh();
      return;
    }

    // Clicking the Depot or nearby city gives instant Express Dispatch bonus!
    if (tile.landmark === 'depot' || tile.landmark === 'lotus_tower') {
      performManualDispatch(stateRef.current, tile.x, tile.y);
      forceRefresh();
      return;
    }

    // Clicking Colombo Port -> focus fleet or hub
    if (tile.landmark === 'port_crane' || tile.terrain === 'port') {
      setActiveTab(stateRef.current.unlockedHubs.includes('colombo_port') ? 'fleet' : 'warehouses');
      setPanelOpen(true);
      performManualDispatch(stateRef.current, tile.x, tile.y);
      forceRefresh();
      return;
    }

    // Clicking BIA Airport
    if (tile.landmark === 'airport_tower' || tile.terrain === 'runway') {
      setActiveTab(stateRef.current.unlockedHubs.includes('bia_airport') ? 'fleet' : 'warehouses');
      setPanelOpen(true);
      performManualDispatch(stateRef.current, tile.x, tile.y);
      forceRefresh();
      return;
    }

    // Clicking Spaceport
    if (tile.landmark === 'launchpad' || tile.terrain === 'spaceport') {
      setActiveTab('aerospace');
      setPanelOpen(true);
      forceRefresh();
      return;
    }

    // Clicking a Warehouse Plot on Sri Lanka (empty or built)
    const plot = ALL_BUILD_PLOTS.find((p) => p.x === tile.x && p.y === tile.y);
    if (plot) {
      setSelectedPlot(plot);
      return;
    }

    // Clicking roads/city also dispatches gently for responsive feel
    if (tile.terrain === 'road' || tile.terrain === 'city') {
      performManualDispatch(stateRef.current, tile.x, tile.y);
      forceRefresh();
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    cameraTargetRef.current = null;
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    cameraRef.current.zoom = Math.max(0.22, Math.min(2.1, cameraRef.current.zoom * factor));
  };

  const st = stateRef.current;
  const econ = useMemo(() => computeEconomy(st), [st, st.gameTime, st.cash, st.vehicles.length, st.drivers.length, st.warehouses.length, st.globalHubs.length, st.luxuryOwned.length, st.aerospaceOwned.length, st.launchedSatellites.length, st.unlockedHubs.length, st.loanBalance]);

  const contractRemaining = st.activeContract
    ? Math.max(0, Math.ceil(st.activeContract.expiresAt - st.gameTime))
    : 0;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#061a30]">
      {/* Top Tycoon HUD */}
      <TopBar
        state={st}
        econ={econ}
        onSetSpeed={(sp) => {
          st.speed = sp;
          forceRefresh();
        }}
        onToggleMute={() => {
          st.muted = !st.muted;
          sound.muted = st.muted;
          forceRefresh();
        }}
        onSave={() => {
          saveGame(st);
          sound.playCoin();
          forceRefresh();
        }}
        onReset={() => {
          if (window.confirm('Start a brand new empire from 100,000 LKR and 1 Delivery Van?')) {
            stateRef.current = resetGame();
            setSelectedPlot(null);
            cameraRef.current = createCenteredCamera();
            forceRefresh();
          }
        }}
        onFocusDistrict={handleFocusDistrict}
      />

      {/* Fullscreen Interactive Isometric Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
      />

      {/* Next Milestone Progress Pill (Top Left under TopBar) */}
      {econ.nextMilestone && (
        <div className="pointer-events-none fixed left-3 top-[74px] z-20 max-w-[260px]">
          <div className="rounded-xl bg-slate-950/78 backdrop-blur-md border border-amber-400/25 px-3 py-2 shadow-lg">
            <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-wider text-slate-400">
              <span>Next Goal</span>
              <span className="text-amber-300 font-bold">{(econ.nextMilestone.progress * 100).toFixed(0)}%</span>
            </div>
            <div className="font-display font-bold text-xs text-white truncate mt-0.5">
              {econ.nextMilestone.name}
            </div>
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1.5">
              <div
                className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300"
                style={{ width: `${Math.max(4, econ.nextMilestone.progress * 100)}%` }}
              />
            </div>
            <div className="text-[10px] text-slate-400 mt-1">
              Target Net Worth: {formatShortLKR(econ.nextMilestone.target)} LKR
            </div>
          </div>
        </div>
      )}

      {/* Active Timed Contract Card */}
      {st.activeContract && (
        <div className="pointer-events-auto fixed left-3 top-[168px] z-20 max-w-[270px] animate-slide-in">
          <button
            onClick={() => {
              claimActiveContract(st);
              forceRefresh();
            }}
            className="w-full text-left rounded-xl bg-gradient-to-r from-emerald-950/92 to-slate-950/92 border-2 border-emerald-400/70 hover:border-amber-300 p-3 shadow-2xl transition animate-pulse-glow"
          >
            <div className="flex items-center justify-between text-[10px] font-bold uppercase text-emerald-300">
              <span className="flex items-center gap-1">
                <Briefcase className="w-3.5 h-3.5" /> Urgent Contract!
              </span>
              <span className="text-amber-300 tabular-nums">{contractRemaining}s</span>
            </div>
            <div className="font-display font-bold text-sm text-white mt-0.5">
              {st.activeContract.title}
            </div>
            <div className="text-[11px] text-slate-300 mt-0.5">{st.activeContract.description}</div>
            <div className="mt-2 py-1 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs text-center">
              Claim +{formatLKR(st.activeContract.reward)}
            </div>
          </button>
        </div>
      )}

      {/* Event Notifications Stack (Bottom Left) */}
      <div className="pointer-events-none fixed left-3 bottom-16 z-20 flex flex-col gap-1.5 max-w-[290px]">
        {st.notifications.slice(0, 3).map((n) => (
          <div
            key={n.id}
            className={`rounded-xl px-3 py-2 backdrop-blur-md border shadow-lg text-xs ${
              n.tone === 'emerald'
                ? 'bg-emerald-950/80 border-emerald-400/40'
                : n.tone === 'purple'
                  ? 'bg-purple-950/85 border-purple-400/45'
                  : n.tone === 'sky'
                    ? 'bg-sky-950/80 border-sky-400/40'
                    : n.tone === 'rose'
                      ? 'bg-rose-950/80 border-rose-400/40'
                      : 'bg-slate-950/82 border-amber-400/35'
            }`}
          >
            <div className="font-display font-bold text-white text-[11px]">{n.title}</div>
            <div className="text-slate-300 text-[10px] leading-snug">{n.body}</div>
          </div>
        ))}
      </div>

      {/* Bottom Floating Quick Controls (Dispatch + Zoom) */}
      <div className="pointer-events-auto fixed left-3 bottom-3 z-20 flex items-center gap-2">
        <button
          onClick={() => {
            performManualDispatch(st);
            forceRefresh();
          }}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-slate-950 font-display font-extrabold text-xs sm:text-sm shadow-xl flex items-center gap-1.5 active:scale-95 transition"
        >
          <Zap className="w-4 h-4 fill-slate-950" />
          Dispatch Delivery
          {st.dispatchCombo > 1 && (
            <span className="px-1.5 py-0.5 rounded-md bg-slate-950/20 text-[10px]">
              x{st.dispatchCombo}
            </span>
          )}
        </button>

        <div className="flex items-center bg-slate-950/80 backdrop-blur-md border border-slate-700 rounded-xl p-0.5">
          <button
            onClick={() => {
              cameraTargetRef.current = null;
              cameraRef.current.zoom = Math.max(0.22, cameraRef.current.zoom * 0.8);
            }}
            title="Zoom Out"
            className="p-1.5 text-slate-300 hover:text-white"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              cameraTargetRef.current = createCenteredCamera();
            }}
            title="Center on Sri Lanka"
            className="p-1.5 text-slate-300 hover:text-amber-300"
          >
            <Compass className="w-4 h-4" />
          </button>
          <button
            onClick={handleViewAllIslands}
            title="Zoom Out to View All Global Islands"
            className="p-1.5 text-sky-300 hover:text-amber-300"
          >
            <Globe2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              cameraTargetRef.current = null;
              cameraRef.current.zoom = Math.min(2.1, cameraRef.current.zoom * 1.25);
            }}
            title="Zoom In"
            className="p-1.5 text-slate-300 hover:text-white"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Right Tabbed Management Drawer */}
      <SidePanel
        open={panelOpen}
        activeTab={activeTab}
        state={st}
        econ={econ}
        onToggleOpen={() => setPanelOpen((o) => !o)}
        onSelectTab={setActiveTab}
        onBuyVehicle={(defId, withDriver) => {
          buyVehicle(st, defId, withDriver);
          forceRefresh();
        }}
        onHireDriver={(tier: DriverTier) => {
          hireDriver(st, tier);
          forceRefresh();
        }}
        onAutoAssignDrivers={() => {
          autoAssignAllIdleDrivers(st);
          sound.playBuy();
          forceRefresh();
        }}
        onAssignDriver={(driverId, vehicleId) => {
          assignDriverToVehicle(st, driverId, vehicleId);
          forceRefresh();
        }}
        onBuildWarehouse={(defId) => {
          buildWarehouse(st, defId);
          forceRefresh();
        }}
        onUpgradeWarehouse={(whId) => {
          upgradeWarehouse(st, whId);
          forceRefresh();
        }}
        onUnlockHub={(hubId: HubId) => {
          unlockHub(st, hubId);
          handleFocusDistrict(hubId === 'colombo_port' ? 'port' : hubId === 'bia_airport' ? 'airport' : 'spaceport');
          forceRefresh();
        }}
        onUnlockGlobal={(id) => {
          if (unlockGlobalHub(st, id)) {
            handleFocusGlobalIsland(id);
            const hubDef = GLOBAL_HUB_CATALOG.find((h) => h.id === id) || null;
            if (hubDef) setActiveGlobalHub(hubDef);
          }
          forceRefresh();
        }}
        onFocusGlobalIsland={handleFocusGlobalIsland}
        onManageGlobalIsland={(id) => {
          handleFocusGlobalIsland(id);
          const hubDef = GLOBAL_HUB_CATALOG.find((h) => h.id === id) || null;
          if (hubDef) setActiveGlobalHub(hubDef);
        }}
        onViewAllIslands={handleViewAllIslands}
        onOpenGlobalMap={() => setGlobalMapOpen(true)}
        onBuyLuxury={(id) => {
          buyLuxury(st, id);
          forceRefresh();
        }}
        onBuyAerospace={(id) => {
          buyAerospaceItem(st, id);
          forceRefresh();
        }}
        onTakeLoan={(amt) => {
          takeLoan(st, amt);
          forceRefresh();
        }}
        onRepayLoan={(amt) => {
          repayLoan(st, amt);
          forceRefresh();
        }}
        onFocusSpaceport={() => handleFocusDistrict('spaceport')}
      />

      {/* Modals & Overlays */}
      <LaunchOverlay launch={st.launchState} />

      <GlobalMapModal
        open={globalMapOpen}
        state={st}
        prestigeMultiplier={econ.prestigeMultiplier}
        onClose={() => setGlobalMapOpen(false)}
        onUnlockHub={(id) => {
          if (unlockGlobalHub(st, id)) {
            handleFocusGlobalIsland(id);
            const hubDef = GLOBAL_HUB_CATALOG.find((h) => h.id === id) || null;
            if (hubDef) setActiveGlobalHub(hubDef);
          }
          forceRefresh();
        }}
        onFocusIsland={(id) => {
          handleFocusGlobalIsland(id);
          if (st.globalHubs.includes(id)) {
            const hubDef = GLOBAL_HUB_CATALOG.find((h) => h.id === id) || null;
            if (hubDef) setActiveGlobalHub(hubDef);
          }
        }}
      />

      <GlobalIslandModal
        hub={selectedLockedHub}
        state={st}
        prestigeMultiplier={econ.prestigeMultiplier}
        onClose={() => setSelectedLockedHub(null)}
        onUnlock={(id) => {
          if (unlockGlobalHub(st, id)) {
            handleFocusGlobalIsland(id);
            const hubDef = GLOBAL_HUB_CATALOG.find((h) => h.id === id) || null;
            if (hubDef) setActiveGlobalHub(hubDef);
          }
          forceRefresh();
        }}
      />

      <IslandPanelModal
        hub={activeGlobalHub}
        state={st}
        econ={econ}
        onClose={() => setActiveGlobalHub(null)}
        onDispatch={(hubId) => {
          performGlobalHubDispatch(st, hubId);
          forceRefresh();
        }}
        onBuyRegionalVehicle={(hubId, kind) => {
          buyRegionalVehicle(st, hubId, kind);
          forceRefresh();
        }}
        onBuyRegionalProject={(hubId, projectId) => {
          buyRegionalProject(st, hubId, projectId);
          forceRefresh();
        }}
        onBuildWarehouseAt={(defId, x, y) => {
          buildWarehouse(st, defId, x, y);
          forceRefresh();
        }}
        onUpgradeWarehouse={(whId) => {
          upgradeWarehouse(st, whId);
          forceRefresh();
        }}
      />

      <BuildPlotModal
        plot={selectedPlot}
        state={st}
        globalMultiplier={econ.globalMultiplier}
        prestigeMultiplier={econ.prestigeMultiplier}
        onClose={() => setSelectedPlot(null)}
        onBuild={(defId, x, y) => {
          buildWarehouse(st, defId, x, y);
          forceRefresh();
        }}
        onUpgrade={(whId) => {
          upgradeWarehouse(st, whId);
          forceRefresh();
        }}
      />

      <VictoryModal
        open={st.hasWon && !st.victoryDismissed}
        state={st}
        econ={econ}
        onContinue={() => {
          st.victoryDismissed = true;
          forceRefresh();
        }}
        onRestart={() => {
          stateRef.current = resetGame();
          cameraRef.current = createCenteredCamera();
          forceRefresh();
        }}
      />
    </div>
  );
}
