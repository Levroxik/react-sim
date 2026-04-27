import React, { useEffect, useState } from 'react';
import { useWebSocket } from '../../hooks/useWebSocket';
import { useHealth } from '../../api/hooks';

export default function StatusBar() {
  const { telemetryRef, connected } = useWebSocket();
  const { data: health } = useHealth();
  const [stats, setStats] = useState({ sampleRate: 0, buffer: 0, packets: 0 });

  useEffect(() => {
    let lastBuf = 0;
    let lastT = performance.now();
    let packets = 0;
    const interval = setInterval(() => {
      const buf = telemetryRef.current.buffer.length;
      const now = performance.now();
      const dt = (now - lastT) / 1000;
      const newSamples = Math.max(0, buf - lastBuf);
      packets += newSamples;
      const rate = dt > 0 ? newSamples / dt : 0;
      setStats({ sampleRate: Math.round(rate), buffer: buf, packets });
      lastBuf = buf;
      lastT = now;
    }, 1000);
    return () => clearInterval(interval);
  }, [telemetryRef]);

  return (
    <div className="h-[22px] bg-telemetry-surface border-t border-telemetry-border flex items-center justify-between px-3 text-[10px] font-mono text-telemetry-textDim flex-shrink-0">
      <div className="flex items-center gap-4">
        <Cell label="WS" value={connected ? 'OK' : 'OFFLINE'} valueColor={connected ? 'text-telemetry-green' : 'text-telemetry-red'} />
        <Cell label="SESSION" value={health?.sessionActive ? 'ACTIVE' : 'IDLE'} valueColor={health?.sessionActive ? 'text-telemetry-cyan' : 'text-telemetry-textDim'} />
        <Cell label="RATE" value={`${stats.sampleRate} Hz`} />
        <Cell label="BUF" value={`${stats.buffer}/600`} />
        <Cell label="UDP" value={`${stats.packets}`} />
      </div>
      <div className="flex items-center gap-4">
        <span className="text-telemetry-textTertiary">APEX TELEMETRY · ASSETTO CORSA</span>
      </div>
    </div>
  );
}

function Cell({ label, value, valueColor = 'text-telemetry-text' }: { label: string; value: string; valueColor?: string }) {
  return (
    <span className="flex items-center gap-1">
      <span className="text-telemetry-textTertiary">{label}</span>
      <span className={valueColor}>{value}</span>
    </span>
  );
}
