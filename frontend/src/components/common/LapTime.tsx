import React from 'react';
import { formatLapTime } from '../../utils/format';

export default function LapTime({ ms }: { ms: number | null }) {
  return <span className="font-mono text-sm font-medium text-gray-200">{formatLapTime(ms)}</span>;
}
