export function formatLKR(amount: number, compact = true): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';

  if (!compact) {
    return `${sign}${Math.round(abs).toLocaleString('en-US')} LKR`;
  }

  if (abs >= 1e12) {
    return `${sign}${(abs / 1e12).toFixed(2)}T LKR`;
  }
  if (abs >= 1e9) {
    return `${sign}${(abs / 1e9).toFixed(2)}B LKR`;
  }
  if (abs >= 1e6) {
    return `${sign}${(abs / 1e6).toFixed(2)}M LKR`;
  }
  if (abs >= 1e5) {
    return `${sign}${Math.round(abs).toLocaleString('en-US')} LKR`;
  }
  if (abs >= 1e3) {
    return `${sign}${Math.round(abs).toLocaleString('en-US')} LKR`;
  }
  return `${sign}${Math.round(abs)} LKR`;
}

export function formatShortLKR(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';

  if (abs >= 1e12) return `${sign}${(abs / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${sign}${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}${(abs / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${sign}${(abs / 1e3).toFixed(1)}K`;
  return `${sign}${Math.round(abs)}`;
}

export function formatRate(perSec: number): string {
  const sign = perSec >= 0 ? '+' : '';
  if (Math.abs(perSec) >= 1e9) return `${sign}${(perSec / 1e9).toFixed(2)}B/s`;
  if (Math.abs(perSec) >= 1e6) return `${sign}${(perSec / 1e6).toFixed(2)}M/s`;
  if (Math.abs(perSec) >= 1e3) return `${sign}${(perSec / 1e3).toFixed(1)}K/s`;
  return `${sign}${Math.round(perSec)}/s`;
}

export function formatPayback(cost: number, netPerSec: number): string {
  if (netPerSec <= 0) return '∞';
  const seconds = cost / netPerSec;
  if (seconds < 60) return `${Math.ceil(seconds)}s`;
  if (seconds < 3600) return `${(seconds / 60).toFixed(1)}m`;
  return `${(seconds / 3600).toFixed(1)}h`;
}

export function formatROI(cost: number, netPerSec: number): string {
  if (cost <= 0 || netPerSec <= 0) return '0.0%';
  const pctPerMin = (netPerSec * 60 * 100) / cost;
  return `${pctPerMin.toFixed(1)}%`;
}
