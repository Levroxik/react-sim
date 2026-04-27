import { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import { supabase } from '../lib/supabase';
import { IS_DEMO, onDemoFrame, lapEventsStore } from '../lib/demo';
import type { TelemetryFrame, LapCompleteEvent } from '../types';

const BUFFER_SIZE = 600; // ~30s at 20Hz

export interface TelemetryRefs {
  latest: TelemetryFrame | null;
  buffer: TelemetryFrame[];
}

function subscribeLapEvents(cb: () => void) { return lapEventsStore.subscribe(cb); }
function getLapEventsSnapshot() { return lapEventsStore.get(); }

/**
 * Subscribes to live telemetry. In demo mode reads from the local simulator;
 * otherwise from Supabase Realtime broadcast channel.
 */
export function useWebSocket() {
  const [realLapEvents, setRealLapEvents] = useState<LapCompleteEvent[]>([]);
  const [connected, setConnected] = useState(IS_DEMO);
  const telemetryRef = useRef<TelemetryRefs>({ latest: null, buffer: [] });

  // Demo lap events come from the global store
  const demoLapEvents = useSyncExternalStore(subscribeLapEvents, getLapEventsSnapshot, getLapEventsSnapshot);

  useEffect(() => {
    if (IS_DEMO) {
      const off = onDemoFrame((frame) => {
        const refs = telemetryRef.current;
        refs.latest = frame;
        refs.buffer.push(frame);
        if (refs.buffer.length > BUFFER_SIZE) refs.buffer.shift();
      });
      return () => { off(); };
    }

    let cancelled = false;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    (async () => {
      const { data } = await supabase.auth.getUser();
      if (cancelled || !data.user) return;
      const userId = data.user.id;

      channel = supabase
        .channel(`live-telemetry:${userId}`, { config: { broadcast: { self: false } } })
        .on('broadcast', { event: 'telemetry' }, ({ payload }) => {
          const refs = telemetryRef.current;
          refs.latest = payload as TelemetryFrame;
          refs.buffer.push(payload as TelemetryFrame);
          if (refs.buffer.length > BUFFER_SIZE) refs.buffer.shift();
        })
        .on('broadcast', { event: 'lap_complete' }, ({ payload }) => {
          setRealLapEvents((prev) => [payload as LapCompleteEvent, ...prev].slice(0, 50));
        })
        .on('broadcast', { event: 'session_lost' }, () => {})
        .subscribe((status) => {
          setConnected(status === 'SUBSCRIBED');
        });
    })();

    return () => {
      cancelled = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  return {
    telemetryRef,
    lapEvents: IS_DEMO ? demoLapEvents : realLapEvents,
    connected,
  };
}
