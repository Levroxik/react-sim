const { supabase, userId } = require('../supabase');

function startCommandListener({ onStart, onStop }) {
  const channel = supabase
    .channel(`commands:${userId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'commands', filter: `user_id=eq.${userId}` },
      async (payload) => {
        const cmd = payload.new;
        if (cmd.consumed_at) return;
        try {
          if (cmd.type === 'start') await onStart(cmd);
          else if (cmd.type === 'stop') await onStop(cmd);
        } catch (err) {
          console.error(`Command ${cmd.type} failed:`, err.message);
        } finally {
          await supabase
            .from('commands')
            .update({ consumed_at: new Date().toISOString() })
            .eq('id', cmd.id);
        }
      }
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') console.log('Listening for commands');
    });
  return channel;
}

module.exports = { startCommandListener };
