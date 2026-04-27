import React from 'react';
import { useHealth, useStartSession, useStopSession } from '../../api/hooks';
import { supabase } from '../../lib/supabase';

type AppState = 'IDLE' | 'LIVE' | 'REVIEW';

export default function Header() {
  const { data: health } = useHealth();
  const startSession = useStartSession();
  const stopSession = useStopSession();
  const active = health?.sessionActive ?? false;
  const state: AppState = active ? 'LIVE' : 'IDLE';

  const stateColor: Record<AppState, string> = {
    IDLE: 'text-telemetry-textDim',
    LIVE: 'text-telemetry-cyan',
    REVIEW: 'text-telemetry-amber',
  };
  const dotColor: Record<AppState, string> = {
    IDLE: 'bg-telemetry-textTertiary',
    LIVE: 'bg-telemetry-cyan',
    REVIEW: 'bg-telemetry-amber',
  };

  return (
    <header className="h-9 bg-telemetry-bg border-b border-telemetry-border flex items-center justify-between px-3 flex-shrink-0">
      <div className="flex items-center gap-3">
        <span className="font-mono text-[11px] tracking-[0.18em] text-telemetry-text font-semibold">
          APEX·TELEMETRY
        </span>
        <span className="text-telemetry-textTertiary text-[9px] font-mono">v0.1</span>
      </div>

      <div className="flex items-center gap-3">
        {(startSession.error || stopSession.error) && (
          <span className="text-[10px] font-mono text-telemetry-red max-w-[400px] truncate" title={String(startSession.error || stopSession.error)}>
            ERR: {String((startSession.error as Error)?.message || (stopSession.error as Error)?.message)}
          </span>
        )}
        <div className="flex items-center gap-1.5">
          <span className={`w-1.5 h-1.5 ${dotColor[state]} ${state === 'LIVE' ? 'animate-pulse' : ''}`} />
          <span className={`text-[10px] font-mono tracking-[0.15em] ${stateColor[state]}`}>
            {state}
          </span>
        </div>
        {active ? (
          <button
            type="button"
            onClick={() => stopSession.mutate()}
            disabled={stopSession.isPending}
            className="px-2 py-0.5 text-[10px] font-mono tracking-[0.1em] uppercase border border-telemetry-red text-telemetry-red hover:bg-telemetry-red/10 transition-colors disabled:opacity-50"
          >
            {stopSession.isPending ? '...' : 'STOP'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => startSession.mutate()}
            disabled={startSession.isPending}
            className="px-2 py-0.5 text-[10px] font-mono tracking-[0.1em] uppercase border border-telemetry-green text-telemetry-green hover:bg-telemetry-green/10 transition-colors disabled:opacity-50"
          >
            {startSession.isPending ? '...' : 'START'}
          </button>
        )}
        <button
          type="button"
          onClick={() => supabase.auth.signOut()}
          className="px-2 py-0.5 text-[10px] font-mono tracking-[0.1em] uppercase border border-telemetry-border text-telemetry-textDim hover:text-telemetry-text hover:border-telemetry-text transition-colors"
          title="Sign out"
        >
          LOGOUT
        </button>
      </div>
    </header>
  );
}
