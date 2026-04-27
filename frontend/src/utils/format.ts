export function formatLapTime(ms: number | null): string {
  if (ms === null) return '--:--.---';
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const millis = ms % 1000;
  return `${minutes}:${String(seconds).padStart(2, '0')}.${String(millis).padStart(3, '0')}`;
}

export function formatCarName(name: string): string {
  return name
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function formatTrackName(name: string): string {
  return name
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * AC gear mapping: 0=R, 1=N, 2=1st, 3=2nd, ...
 */
export function formatGear(raw: number): string {
  if (raw === 0) return 'R';
  if (raw === 1) return 'N';
  return String(raw - 1);
}
