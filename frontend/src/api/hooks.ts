import { useSyncExternalStore } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchCars, fetchTracks, fetchLaps, fetchLapTelemetry, fetchBestLap,
  fetchCompare, fetchHealth, deleteLap, sendSessionCommand,
} from './client';
import {
  IS_DEMO, getDemoLaps, getDemoLap, getDemoBestLapForComboId,
  buildDemoTelemetry, buildDemoNormalised,
  sessionActiveStore,
} from '../lib/demo';
import type { Lap, LapTelemetryResponse, CompareResponse } from '../types';

export function useCars() {
  return useQuery({
    queryKey: ['cars'],
    queryFn: IS_DEMO
      ? async () => Array.from(new Set(getDemoLaps().map((l) => l.car))).map((name) => ({
          name, lapCount: getDemoLaps().filter((l) => l.car === name).length,
        }))
      : fetchCars,
  });
}

export function useTracks() {
  return useQuery({
    queryKey: ['tracks'],
    queryFn: IS_DEMO
      ? async () => Array.from(new Set(getDemoLaps().map((l) => l.track))).map((name) => ({
          name, lapCount: getDemoLaps().filter((l) => l.track === name).length,
        }))
      : fetchTracks,
  });
}

export function useLaps(car?: string, track?: string) {
  return useQuery({
    queryKey: ['laps', { car, track }],
    queryFn: IS_DEMO
      ? async () => getDemoLaps(car, track)
      : () => fetchLaps(car, track),
  });
}

export function useLapTelemetry(id: number) {
  return useQuery({
    queryKey: ['telemetry', id],
    queryFn: IS_DEMO
      ? async (): Promise<LapTelemetryResponse> => {
          const lap = getDemoLap(id);
          if (!lap) throw new Error(`Demo lap ${id} not found`);
          return { lap, telemetry: buildDemoTelemetry(id) };
        }
      : () => fetchLapTelemetry(id),
    staleTime: Infinity,
  });
}

export function useBestLap(car?: string, track?: string) {
  return useQuery({
    queryKey: ['bestLap', car, track],
    queryFn: IS_DEMO
      ? async (): Promise<LapTelemetryResponse> => {
          const id = getDemoBestLapForComboId(car as string, track as string);
          if (id === undefined) throw new Error('No best lap');
          const lap = getDemoLap(id)!;
          return { lap, telemetry: buildDemoTelemetry(id) };
        }
      : () => fetchBestLap(car as string, track as string),
    enabled: !!car && !!track,
    staleTime: Infinity,
  });
}

export function useCompare(lapIds: number[]) {
  return useQuery({
    queryKey: ['compare', lapIds.slice().sort().join(',')],
    queryFn: IS_DEMO
      ? async (): Promise<CompareResponse> => ({
          laps: lapIds.map((id) => {
            const lap = getDemoLap(id);
            if (!lap) throw new Error(`Lap ${id} not found`);
            return {
              lapId: id,
              lap_time_ms: lap.lap_time_ms ?? 0,
              car: lap.car,
              track: lap.track,
              data: buildDemoNormalised(id),
            };
          }),
        })
      : () => fetchCompare(lapIds),
    enabled: lapIds.length >= 2,
    staleTime: Infinity,
  });
}

function subscribeSessionActive(cb: () => void) { return sessionActiveStore.subscribe(cb); }
function getSessionActiveSnapshot() { return sessionActiveStore.get(); }

export function useHealth() {
  // In demo mode, drive sessionActive from local store so START button works instantly.
  const demoActive = useSyncExternalStore(subscribeSessionActive, getSessionActiveSnapshot, getSessionActiveSnapshot);
  const real = useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
    refetchInterval: 5000,
    enabled: !IS_DEMO,
  });
  if (IS_DEMO) return { data: { status: 'ok', sessionActive: demoActive }, isLoading: false } as const;
  return real;
}

export function useDeleteLap() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: IS_DEMO
      ? async (_id: number) => ({ ok: true as const })
      : (lapId: number) => deleteLap(lapId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['laps'] });
      qc.invalidateQueries({ queryKey: ['cars'] });
      qc.invalidateQueries({ queryKey: ['tracks'] });
      qc.invalidateQueries({ queryKey: ['bestLap'] });
    },
  });
}

export function useStartSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: IS_DEMO
      ? async () => { sessionActiveStore.set(true); return { sessionId: Date.now() }; }
      : () => sendSessionCommand('start'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['health'] }),
  });
}

export function useStopSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: IS_DEMO
      ? async () => { sessionActiveStore.set(false); return { sessionId: 0 }; }
      : () => sendSessionCommand('stop'),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['health'] });
      qc.invalidateQueries({ queryKey: ['laps'] });
      qc.invalidateQueries({ queryKey: ['cars'] });
      qc.invalidateQueries({ queryKey: ['tracks'] });
    },
  });
}

// Re-export Lap type so consumers can keep importing from ../api
export type { Lap };
