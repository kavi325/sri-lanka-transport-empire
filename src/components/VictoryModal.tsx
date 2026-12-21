import React from 'react';
import { Award, Rocket, RotateCcw, Sparkles } from 'lucide-react';
import type { EconomySummary, GameState } from '../types/game';
import { formatLKR } from '../utils/format';

interface VictoryModalProps {
  open: boolean;
  state: GameState;
  econ: EconomySummary;
  onContinue: () => void;
  onRestart: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  open,
  state,
  econ,
  onContinue,
  onRestart,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4">
      <div className="w-full max-w-lg rounded-3xl bg-gradient-to-b from-slate-900 via-purple-950/60 to-slate-900 border-2 border-amber-400/70 shadow-2xl p-6 text-center">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-300 to-orange-500 flex items-center justify-center shadow-lg mb-4">
          <Rocket className="w-9 h-9 text-slate-950" />
        </div>
        <div className="flex items-center justify-center gap-1.5 text-amber-300 text-xs font-bold uppercase tracking-widest">
          <Sparkles className="w-4 h-4" />
          <span>Orbital Empire Complete</span>
          <Sparkles className="w-4 h-4" />
        </div>
        <h2 className="font-display font-extrabold text-3xl text-white mt-2">
          Sri Lanka Reaches The Stars!
        </h2>
        <p className="text-sm text-slate-300 mt-2">
          From a single 100,000 LKR delivery van in Colombo to buses, prime movers, ocean fleets,
          airlines, global trade hubs, luxury icons, and your own 5-satellite orbital constellation!
        </p>

        <div className="grid grid-cols-2 gap-3 mt-5 text-left">
          <div className="rounded-xl bg-slate-900/80 border border-slate-700 p-3">
            <div className="text-[11px] text-slate-400">Empire Net Worth</div>
            <div className="font-display font-bold text-amber-300 text-base">
              {formatLKR(econ.empireWorth)}
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/80 border border-slate-700 p-3">
            <div className="text-[11px] text-slate-400">Vehicles & Fleet</div>
            <div className="font-display font-bold text-sky-300 text-base">
              {state.vehicles.length} Units • {state.drivers.length} Staff
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/80 border border-slate-700 p-3">
            <div className="text-[11px] text-slate-400">Luxury Collection</div>
            <div className="font-display font-bold text-emerald-300 text-base">
              {state.luxuryOwned.length} Icons
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/80 border border-slate-700 p-3">
            <div className="text-[11px] text-slate-400">Days Elapsed</div>
            <div className="font-display font-bold text-purple-300 text-base">Day {state.day}</div>
          </div>
        </div>

        <div className="flex items-center gap-3 mt-6">
          <button
            onClick={onContinue}
            className="flex-1 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition"
          >
            <Award className="w-4 h-4" />
            Keep Playing
          </button>
          <button
            onClick={onRestart}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-semibold text-sm flex items-center gap-2 transition"
          >
            <RotateCcw className="w-4 h-4" />
            New Empire
          </button>
        </div>
      </div>
    </div>
  );
};
