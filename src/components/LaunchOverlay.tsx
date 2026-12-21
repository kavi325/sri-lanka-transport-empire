import React from 'react';
import { Rocket, Satellite } from 'lucide-react';
import type { RocketLaunchState } from '../types/game';
import { formatLKR } from '../utils/format';

interface LaunchOverlayProps {
  launch: RocketLaunchState;
}

export const LaunchOverlay: React.FC<LaunchOverlayProps> = ({ launch }) => {
  if (!launch.active) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-20 z-40 flex justify-center px-4">
      <div className="rounded-2xl bg-slate-950/90 backdrop-blur-md border-2 border-purple-400/70 shadow-2xl px-6 py-4 text-center max-w-md w-full animate-pulse-glow">
        <div className="flex items-center justify-center gap-2 text-purple-300 text-xs font-bold uppercase tracking-widest">
          {launch.phase === 'orbit_deploy' ? (
            <Satellite className="w-4 h-4 text-amber-300" />
          ) : (
            <Rocket className="w-4 h-4 text-orange-400" />
          )}
          <span>Ceylon Aerospace Mission Control</span>
        </div>

        <h3 className="font-display font-bold text-xl text-white mt-1">{launch.satelliteName}</h3>

        {launch.phase === 'countdown' && (
          <div className="mt-2">
            <div className="font-display font-extrabold text-5xl text-amber-300 tabular-nums">
              T-{Math.max(1, launch.countdownSec)}
            </div>
            <p className="text-xs text-slate-300 mt-1">Main engines chilldown • Southern Spaceport Pad</p>
          </div>
        )}

        {launch.phase === 'liftoff' && (
          <div className="mt-2">
            <div className="font-display font-extrabold text-3xl text-orange-400">LIFTOFF!</div>
            <p className="text-xs text-emerald-300 mt-1">
              Altitude climbing: {Math.round(launch.altitude * 0.42)} km • Nominal trajectory
            </p>
          </div>
        )}

        {launch.phase === 'orbit_deploy' && (
          <div className="mt-2">
            <div className="font-display font-extrabold text-2xl text-emerald-300">SATELLITE DEPLOYED!</div>
            <p className="text-xs text-amber-300 font-semibold mt-1">
              Bounty Incoming: +{formatLKR(launch.bounty)}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
