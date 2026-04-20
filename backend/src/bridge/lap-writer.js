const { supabase, userId } = require('../supabase');

async function insertSession(car, track, conditions) {
  const { data, error } = await supabase
    .from('sessions')
    .insert({ user_id: userId, car, track, conditions: conditions || null })
    .select('id')
    .single();
  if (error) throw error;
  return data.id;
}

async function insertLap(sessionId, lapNumber) {
  const { data, error } = await supabase
    .from('laps')
    .insert({ user_id: userId, session_id: sessionId, lap_number: lapNumber })
    .select('id')
    .single();
  if (error) throw error;
  return data.id;
}

async function updateLapTime(lapId, timeMs, isValid) {
  const { error } = await supabase
    .from('laps')
    .update({ lap_time_ms: timeMs, is_valid: isValid })
    .eq('id', lapId);
  if (error) throw error;
}

async function insertTelemetryBatch(lapId, rows) {
  if (!rows.length) return;
  const payload = rows.map((r) => ({ lap_id: lapId, ...r }));
  // Chunk to avoid huge single insert
  const CHUNK = 500;
  for (let i = 0; i < payload.length; i += CHUNK) {
    const { error } = await supabase.from('telemetry').insert(payload.slice(i, i + CHUNK));
    if (error) throw error;
  }
}

async function getLapBestInfo(lapId) {
  const { data, error } = await supabase
    .from('laps')
    .select('id, is_best')
    .eq('id', lapId)
    .single();
  if (error) return null;
  return data;
}

async function endSession(sessionId) {
  const { error } = await supabase
    .from('sessions')
    .update({ ended_at: new Date().toISOString() })
    .eq('id', sessionId);
  if (error) throw error;
}

module.exports = { insertSession, insertLap, updateLapTime, insertTelemetryBatch, getLapBestInfo, endSession };
