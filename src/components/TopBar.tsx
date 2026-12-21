import React from 'react';
import {
  FastForward,
  Pause,
  Play,
  RotateCcw,
  Save,
  TrendingUp,
  Volume2,
  VolumeX,
  Wallet,
} from 'lucide-react';
import type { EconomySummary, GameState } from '../types/game';
import { formatLKR, formatRate } from '../utils/format';

interface TopBarProps {
  state: GameState;
  econ: EconomySummary;
  onSetSpeed: (speed: 0 | 1 | 2 | 5) => void;
  onToggleMute: () => void;
  onSave: () => void;
  onReset: () => void;
  onFocusDistrict: (target: 'depot' | 'port' | 'airport' | 'spaceport') => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  state,
  econ,
  onSetSpeed,
  onToggleMute,
  onSave,
  onReset,
  onFocusDistrict,
}) => {
  const speeds: (0 | 1 | 2 | 5)[] = [0, 1, 2, 5];

  return (
    <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-950/80 backdrop-blur-md border-b border-amber-400/25 shadow-lg z-30">
      {/* Brand & Title */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 via-orange-500 to-rose-700 flex items-center justify-center shadow-md ring-1 ring-amber-200/40 shrink-0">
          <span className="font-display font-bold text-slate-950 text-sm tracking-tight">SL</span>
        </div>
        <div className="leading-tight">
          <h1 className="font-display font-bold text-sm sm:text-base text-amber-300 tracking-wide truncate">
            Sri Lankan Transport Empire
          </h1>
          <div className="flex items-center gap-2 text-[11px] text-slate-300">
            <span className="text-emerald-300 font-semibold">{econ.title}</span>
            <span className="text-slate-500">•</span>
            <span>Day {state.day}</span>
          </div>
        </div>
      </div>

      {/* Primary KPIs */}
      <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
        <div className="flex items-center gap-2 bg-slate-900/90 border border-amber-400/30 rounded-xl px-3 py-1.5">
          <Wallet className="w-4 h-4 text-amber-400 shrink-0" />
          <div className="leading-none">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Cash</div>
            <div className="font-display font-bold text-sm sm:text-base text-amber-300 tabular-nums">
              {formatLKR(state.cash)}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-slate-900/90 border border-emerald-400/25 rounded-xl px-3 py-1.5">
          <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" />
          <div className="leading-none">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Net Income</div>
            <div
              className={`font-display font-bold text-sm tabular-nums ${
                econ.netIncome >= 0 ? 'text-emerald-300' : 'text-rose-400'
              }`}
            >
              {formatRate(econ.netIncome)}
            </div>
          </div>
        </div>

        <div className="hidden md:flex flex-col leading-none bg-slate-900/90 border border-sky-400/25 rounded-xl px-3 py-1.5">
          <span className="text-[10px] uppercase tracking-wider text-slate-400">ROI / Min</span>
          <span className="font-display font-bold text-sm text-sky-300 tabular-nums">
            {econ.overallRoiPerMin.toFixed(1)}%
          </span>
        </div>

        {/* Quick Camera Jump Pills */}
        <div className="hidden xl:flex items-center gap-1 bg-slate-900/75 rounded-xl p-1 border border-slate-700/60">
          {(
            [
              ['depot', 'Colombo'],
              ['port', 'Port'],
              ['airport', 'BIA'],
              ['spaceport', 'Spaceport'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => onFocusDistrict(key)}
              className="px-2 py-1 text-[11px] font-semibold rounded-lg text-slate-300 hover:text-amber-300 hover:bg-slate-800 transition"
            >
              {label}
            </button>
          ))}
        </div>

        {/* Speed Controls */}
        <div className="flex items-center bg-slate-900/90 border border-slate-700/70 rounded-xl p-0.5">
          {speeds.map((sp) => {
            const active = state.speed === sp;
            return (
              <button
                key={sp}
                onClick={() => onSetSpeed(sp)}
                title={sp === 0 ? 'Pause' : `Speed ${sp}x`}
                className={`px-2 py-1.5 rounded-lg text-xs font-bold flex items-center gap-0.5 transition ${
                  active
                    ? 'bg-amber-400 text-slate-950 shadow'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {sp === 0 ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : sp === 1 ? (
                  <Play className="w-3.5 h-3.5" />
                ) : sp === 5 ? (
                  <>
                    <FastForward className="w-3 h-3" />5x
                  </>
                ) : (
                  '2x'
                )}
              </button>
            );
          })}
        </div>

        {/* Utility Icons */}
        <div className="flex items-center gap-1">
          <button
            onClick={onToggleMute}
            title={state.muted ? 'Unmute Audio' : 'Mute Audio'}
            className="p-2 rounded-lg bg-slate-900/80 border border-slate-700/70 text-slate-300 hover:text-amber-300 hover:border-amber-400/40 transition"
          >
            {state.muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            onClick={onSave}
            title="Save Game"
            className="p-2 rounded-lg bg-slate-900/80 border border-slate-700/70 text-slate-300 hover:text-emerald-300 hover:border-emerald-400/40 transition"
          >
            <Save className="w-4 h-4" />
          </button>
          <button
            onClick={onReset}
            title="Reset Empire"
            className="p-2 rounded-lg bg-slate-900/80 border border-slate-700/70 text-slate-300 hover:text-rose-400 hover:border-rose-400/40 transition"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
