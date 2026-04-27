import React, { useEffect, useRef } from 'react';
import { useWebSocket } from '../../hooks/useWebSocket';
import { useHealth } from '../../api/hooks';
import { formatGear } from '../../utils/format';

const MAX_RPM = 9000;
const RPM_SEGMENTS = 32;

interface Sector {
  label: string;
  delta: number; // ms vs reference
}

const SECTORS: Sector[] = [
  { label: 'S1', delta: -120 },
  { label: 'S2', delta: 80 },
  { label: 'S3', delta: -40 },
];

export default function LiveStrip() {
  const { telemetryRef, connected } = useWebSocket();
  const { data: health } = useHealth();

  const speedRef = useRef<HTMLSpanElement>(null);
  const gearRef = useRef<HTMLSpanElement>(null);
  const rpmRef = useRef<HTMLSpanElement>(null);
  const rpmSegRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const deltaRef = useRef<HTMLSpanElement>(null);
  const throttleRef = useRef<HTMLDivElement>(null);
  const brakeRef = useRef<HTMLDivElement>(null);
  const gDotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const f = telemetryRef.current.latest;
      if (f) {
        if (speedRef.current) speedRef.current.textContent = String(Math.round(f.speed_kmh));
        if (gearRef.current) gearRef.current.textContent = formatGear(f.gear);
        if (rpmRef.current) rpmRef.current.textContent = Math.round(f.rpm).toLocaleString();

        const rpmPct = Math.min(1, Math.max(0, f.rpm / MAX_RPM));
        const litSegments = Math.round(rpmPct * RPM_SEGMENTS);
        for (let i = 0; i < RPM_SEGMENTS; i++) {
          const seg = rpmSegRefs.current[i];
          if (!seg) continue;
          const lit = i < litSegments;
          const t = i / RPM_SEGMENTS;
          let color = '#1f1f1f';
          if (lit) {
            if (t < 0.6) color = '#4ade80';
            else if (t < 0.85) color = '#fbbf24';
            else color = '#ef4444';
          }
          seg.style.background = color;
        }

        if (throttleRef.current) throttleRef.current.style.height = `${Math.round(f.throttle * 100)}%`;
        if (brakeRef.current) brakeRef.current.style.height = `${Math.round(f.brake * 100)}%`;

        if (gDotRef.current) {
          const x = 50 + Math.max(-2, Math.min(2, f.g_lat)) * 20;
          const y = 50 + Math.max(-2, Math.min(2, f.g_lon)) * 20;
          gDotRef.current.style.left = `${x}%`;
          gDotRef.current.style.top = `${y}%`;
        }

        // delta vs ref placeholder — derive from buffer if needed
        if (deltaRef.current) {
          const delta = 0;
          deltaRef.current.textContent = `${delta >= 0 ? '+' : ''}${(delta / 1000).toFixed(3)}`;
          deltaRef.current.className =
            delta >= 0
              ? 'font-mono text-[44px] leading-none text-telemetry-red'
              : 'font-mono text-[44px] leading-none text-telemetry-green';
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [telemetryRef]);

  const isLive = connected && health?.sessionActive;

  return (
    <div className="h-24 bg-telemetry-surface border-b border-telemetry-border flex items-stretch flex-shrink-0">
      {/* STATUS */}
      <Cell label="STATUS" width="w-24">
        <div className="flex items-center gap-2 mt-1">
          <span className={`w-2 h-2 ${isLive ? 'bg-telemetry-cyan animate-pulse' : 'bg-telemetry-textTertiary'}`} />
          <span className={`font-mono text-xs tracking-[0.15em] ${isLive ? 'text-telemetry-cyan' : 'text-telemetry-textDim'}`}>
            {isLive ? 'LIVE' : 'IDLE'}
          </span>
        </div>
      </Cell>

      {/* SPEED */}
      <Cell label="SPEED" width="w-32">
        <div className="flex items-baseline gap-1">
          <span ref={speedRef} className="font-mono text-[56px] leading-none text-telemetry-text font-semibold tracking-tighter">--</span>
          <span className="font-mono text-[10px] text-telemetry-textDim">KM/H</span>
        </div>
      </Cell>

      {/* GEAR + RPM */}
      <Cell label="GEAR · RPM" width="w-[300px]">
        <div className="flex items-center gap-3 mt-1">
          <span ref={gearRef} className="font-mono text-[40px] leading-none text-telemetry-cyan font-semibold w-8 text-center">—</span>
          <div className="flex-1">
            <div className="flex gap-[2px] h-3">
              {Array.from({ length: RPM_SEGMENTS }).map((_, i) => (
                <span
                  key={i}
                  ref={(el) => { rpmSegRefs.current[i] = el; }}
                  className="flex-1 bg-telemetry-border"
                />
              ))}
            </div>
            <div className="flex justify-between mt-1 font-mono text-[9px] text-telemetry-textDim">
              <span>0</span>
              <span ref={rpmRef} className="text-telemetry-text">0</span>
              <span>9K</span>
            </div>
          </div>
        </div>
      </Cell>

      {/* DELTA */}
      <Cell label="Δ vs REF" width="w-36">
        <span ref={deltaRef} className="font-mono text-[44px] leading-none text-telemetry-textDim">+0.000</span>
      </Cell>

      {/* SECTORS */}
      <Cell label="SECTORS" width="w-44">
        <div className="flex gap-1 mt-2">
          {SECTORS.map((s) => {
            const color =
              s.delta < -50 ? 'border-telemetry-green text-telemetry-green' :
              s.delta > 50 ? 'border-telemetry-red text-telemetry-red' :
              'border-telemetry-amber text-telemetry-amber';
            return (
              <div key={s.label} className={`flex-1 px-2 py-1 border ${color} font-mono text-[10px]`}>
                <div className="text-[8px] tracking-[0.15em] opacity-80">{s.label}</div>
                <div className="font-semibold">{s.delta >= 0 ? '+' : ''}{(s.delta / 1000).toFixed(2)}</div>
              </div>
            );
          })}
        </div>
      </Cell>

      {/* G-FORCE */}
      <Cell label="G-FORCE" width="w-20">
        <div className="relative w-14 h-14 border border-telemetry-border bg-telemetry-bg">
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-full h-px bg-telemetry-borderDim" />
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="h-full w-px bg-telemetry-borderDim" />
          </div>
          <div ref={gDotRef} className="absolute w-1.5 h-1.5 bg-telemetry-cyan -translate-x-1/2 -translate-y-1/2 transition-[left,top] duration-75" style={{ left: '50%', top: '50%' }} />
        </div>
      </Cell>

      {/* PEDALS */}
      <Cell label="THR · BRK" width="w-20">
        <div className="flex gap-2 items-end h-14">
          <div className="w-[14px] h-14 bg-telemetry-borderDim relative overflow-hidden">
            <div ref={throttleRef} className="absolute bottom-0 left-0 w-full bg-telemetry-green transition-[height] duration-75" style={{ height: '0%' }} />
          </div>
          <div className="w-[14px] h-14 bg-telemetry-borderDim relative overflow-hidden">
            <div ref={brakeRef} className="absolute bottom-0 left-0 w-full bg-telemetry-red transition-[height] duration-75" style={{ height: '0%' }} />
          </div>
        </div>
      </Cell>

      {/* FUEL + LAPS */}
      <Cell label="FUEL · LAPS" width="w-28">
        <div className="font-mono text-[11px] text-telemetry-text leading-tight mt-1">
          <div>52.4 <span className="text-telemetry-textDim text-[9px]">L</span></div>
          <div className="text-telemetry-amber">17 <span className="text-telemetry-textDim text-[9px]">LAPS LEFT</span></div>
        </div>
      </Cell>

      {/* Filler */}
      <div className="flex-1 border-r border-telemetry-border" />
    </div>
  );
}

function Cell({ label, width, children }: { label: string; width: string; children: React.ReactNode }) {
  return (
    <div className={`${width} px-3 py-2 border-r border-telemetry-border flex flex-col`}>
      <span className="font-mono text-[9px] tracking-[0.15em] text-telemetry-textTertiary uppercase">{label}</span>
      <div className="flex-1 flex flex-col justify-center">{children}</div>
    </div>
  );
}
