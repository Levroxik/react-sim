import React, { useEffect, useRef } from 'react';
import { useWebSocket } from '../../hooks/useWebSocket';
import { useHealth } from '../../api/hooks';
import { formatLapTime } from '../../utils/format';
import LiveStrip from './LiveStrip';
import type { TelemetryFrame } from '../../types';

const MAX_RPM = 9000;

function drawLiveChart(canvas: HTMLCanvasElement, data: TelemetryFrame[]) {
  const ctx = canvas.getContext('2d');
  if (!ctx || data.length < 2) return;

  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);
  }

  ctx.clearRect(0, 0, w, h);

  // Grid
  ctx.strokeStyle = '#161616';
  ctx.lineWidth = 1;
  for (let i = 1; i < 10; i++) {
    const x = (i / 10) * w;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let i = 1; i < 5; i++) {
    const y = (i / 5) * h;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  let maxSpeed = 100;
  for (const d of data) if (d.speed_kmh > maxSpeed) maxSpeed = d.speed_kmh;

  const n = data.length;
  const xStep = w / (n - 1);

  // Speed (cyan)
  ctx.strokeStyle = '#00e5ff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const x = i * xStep;
    const y = h - (data[i].speed_kmh / maxSpeed) * h;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // RPM (orange)
  ctx.strokeStyle = '#ff8a3d';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const x = i * xStep;
    const y = h - (data[i].rpm / MAX_RPM) * h;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

export default function LivePage() {
  const { telemetryRef, lapEvents } = useWebSocket();
  useHealth();
  const chartRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const buf = telemetryRef.current.buffer;
      if (chartRef.current && buf.length >= 2) drawLiveChart(chartRef.current, buf);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [telemetryRef]);

  const lastLap = lapEvents[0];

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-telemetry-bg">
      <LiveStrip />

      <div className="flex-1 flex overflow-hidden">
        {/* Center: chart */}
        <div className="flex-1 flex flex-col p-4 gap-4 overflow-hidden">
          <Panel label="LIVE TRACE — LAST 30s">
            <div className="relative flex-1 bg-telemetry-bg border border-telemetry-borderDim">
              <canvas ref={chartRef} className="absolute inset-0 w-full h-full" />
              <div className="absolute top-2 left-2 flex gap-3 font-mono text-[10px] tracking-[0.15em]">
                <span className="text-telemetry-cyan">— SPEED</span>
                <span className="text-telemetry-orange">— RPM</span>
              </div>
            </div>
          </Panel>
        </div>

        {/* Right: lap log */}
        <aside className="w-80 border-l border-telemetry-border bg-telemetry-surface flex flex-col">
          <div className="p-3 border-b border-telemetry-border">
            <div className="font-mono text-[9px] tracking-[0.15em] text-telemetry-textTertiary uppercase mb-2">RECENT LAPS</div>
            <div className="font-mono text-[28px] text-telemetry-cyan leading-none">
              {lastLap ? formatLapTime(lastLap.lap_time_ms) : '--:--.---'}
            </div>
            <div className="font-mono text-[9px] text-telemetry-textDim tracking-[0.1em] mt-1">
              {lastLap ? `LAP ${lastLap.lap_number} · LAST` : 'NO LAPS RECORDED'}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {lapEvents.length === 0 ? (
              <div className="p-3 font-mono text-[10px] text-telemetry-textTertiary">No lap events yet.</div>
            ) : (
              lapEvents.map((l) => (
                <div key={l.id} className="px-3 py-2 border-b border-telemetry-borderDim flex items-center justify-between font-mono text-[11px]">
                  <span className="text-telemetry-textDim">L{String(l.lap_number).padStart(2, '0')}</span>
                  <span className={l.is_best ? 'text-telemetry-purple' : l.is_valid ? 'text-telemetry-text' : 'text-telemetry-textTertiary line-through'}>
                    {formatLapTime(l.lap_time_ms)}
                  </span>
                  <span className={l.is_valid ? 'text-telemetry-green' : 'text-telemetry-red'}>
                    {l.is_valid ? '✓' : '✕'}
                  </span>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function Panel({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex-1 flex flex-col bg-telemetry-surface border border-telemetry-border overflow-hidden">
      <div className="px-3 py-1.5 border-b border-telemetry-border font-mono text-[9px] tracking-[0.15em] text-telemetry-textTertiary uppercase">
        {label}
      </div>
      <div className="flex-1 flex flex-col p-3 overflow-hidden">{children}</div>
    </div>
  );
}
