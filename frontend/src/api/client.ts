import { supabase } from '../lib/supabase';
import { normaliseLap } from '../lib/normalise';
import type {
  Car, Track, Lap, TelemetryPoint, LapTelemetryResponse,
  CompareResponse, SessionResponse,
} from '../types';

async function requireUser(): Promise<string> {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error('Not authenticated');
  return data.user.id;
}

export async function fetchCars(): Promise<Car[]> {
  const uid = await requireUser();
  const { data, error } = await supabase
    .from('cars_with_counts')
    .select('name, lapCount')
    .eq('user_id', uid)
    .order('name');
  if (error) throw error;
  return (data ?? []) as Car[];
}

export async function fetchTracks(): Promise<Track[]> {
  const uid = await requireUser();
  const { data, error } = await supabase
    .from('tracks_with_counts')
    .select('name, lapCount')
    .eq('user_id', uid)
    .order('name');
  if (error) throw error;
  return (data ?? []) as Track[];
}

function mapLapRow(row: any): Lap {
  const s = row.sessions ?? {};
  return {
    id: row.id,
    session_id: row.session_id,
    lap_number: row.lap_number,
    lap_time_ms: row.lap_time_ms,
    is_valid: row.is_valid ? 1 : 0,
    is_best: row.is_best ? 1 : 0,
    car: s.car,
    track: s.track,
    date: s.date,
  };
}

export async function fetchLaps(car?: string, track?: string): Promise<Lap[]> {
  let query = supabase
    .from('laps')
    .select('id, session_id, lap_number, lap_time_ms, is_valid, is_best, sessions!inner(car, track, date)')
    .order('lap_time_ms', { ascending: true, nullsFirst: false });
  if (car) query = query.eq('sessions.car', car);
  if (track) query = query.eq('sessions.track', track);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map(mapLapRow);
}

async function fetchLapRow(lapId: number): Promise<Lap> {
  const { data, error } = await supabase
    .from('laps')
    .select('id, session_id, lap_number, lap_time_ms, is_valid, is_best, sessions!inner(car, track, date)')
    .eq('id', lapId)
    .single();
  if (error) throw error;
  return mapLapRow(data);
}

async function fetchTelemetry(lapId: number): Promise<TelemetryPoint[]> {
  const { data, error } = await supabase
    .from('telemetry')
    .select('*')
    .eq('lap_id', lapId)
    .order('timestamp_ms', { ascending: true });
  if (error) throw error;
  return (data ?? []) as TelemetryPoint[];
}

export async function fetchLapTelemetry(lapId: number): Promise<LapTelemetryResponse> {
  const [lap, telemetry] = await Promise.all([fetchLapRow(lapId), fetchTelemetry(lapId)]);
  return { lap, telemetry };
}

export async function fetchBestLap(car: string, track: string): Promise<LapTelemetryResponse> {
  const { data, error } = await supabase
    .from('laps')
    .select('id, session_id, lap_number, lap_time_ms, is_valid, is_best, sessions!inner(car, track, date)')
    .eq('is_best', true)
    .eq('sessions.car', car)
    .eq('sessions.track', track)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('No valid laps found for this car+track');
  const lap = mapLapRow(data);
  const telemetry = await fetchTelemetry(lap.id);
  return { lap, telemetry };
}

export async function fetchCompare(lapIds: number[]): Promise<CompareResponse> {
  if (lapIds.length < 2) throw new Error('Need at least 2 laps');
  if (lapIds.length > 5) throw new Error('Maximum 5 laps can be compared at once');
  const laps = await Promise.all(
    lapIds.map(async (id) => {
      const [lap, telemetry] = await Promise.all([fetchLapRow(id), fetchTelemetry(id)]);
      if (telemetry.length < 2) throw new Error(`Lap ${id} has insufficient telemetry data`);
      return {
        lapId: id,
        lap_time_ms: lap.lap_time_ms as number,
        car: lap.car,
        track: lap.track,
        data: normaliseLap(telemetry),
      };
    })
  );
  return { laps };
}

export async function deleteLap(lapId: number): Promise<{ ok: true }> {
  // Cascade removes telemetry; trigger recomputes is_best.
  const { error } = await supabase.from('laps').delete().eq('id', lapId);
  if (error) throw error;
  return { ok: true };
}

export async function sendSessionCommand(type: 'start' | 'stop'): Promise<SessionResponse> {
  const uid = await requireUser();
  const { error } = await supabase.from('commands').insert({ user_id: uid, type });
  if (error) throw error;
  return { sessionId: 0 };
}

export async function fetchHealth(): Promise<{ status: string; sessionActive: boolean }> {
  const { data, error } = await supabase
    .from('sessions')
    .select('id')
    .is('ended_at', null)
    .order('date', { ascending: false })
    .limit(1);
  return { status: error ? 'error' : 'ok', sessionActive: !!(data && data.length) };
}
