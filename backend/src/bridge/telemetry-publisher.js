const { supabase, userId } = require('../supabase');

let channel = null;

function getChannel() {
  if (!channel) {
    channel = supabase.channel(`live-telemetry:${userId}`, {
      config: { broadcast: { self: false, ack: false } },
    });
    channel.subscribe();
  }
  return channel;
}

function publishTelemetry(sample) {
  const ch = getChannel();
  ch.send({ type: 'broadcast', event: 'telemetry', payload: sample });
}

function publishLapComplete(event) {
  const ch = getChannel();
  ch.send({ type: 'broadcast', event: 'lap_complete', payload: event });
}

function publishSessionLost(reason) {
  const ch = getChannel();
  ch.send({ type: 'broadcast', event: 'session_lost', payload: { reason } });
}

module.exports = { publishTelemetry, publishLapComplete, publishSessionLost };
