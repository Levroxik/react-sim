const { SessionManager } = require('./services/session-manager');
const { startCommandListener } = require('./bridge/command-listener');

const sessionManager = new SessionManager();

startCommandListener({
  onStart: async () => {
    if (sessionManager.isActive) {
      console.log('Start command received but session already active; ignoring.');
      return;
    }
    const res = await sessionManager.start();
    console.log('Session started:', res);
  },
  onStop: async () => {
    if (!sessionManager.isActive) {
      console.log('Stop command received but no active session; ignoring.');
      return;
    }
    const res = await sessionManager.stop();
    console.log('Session stopped:', res);
  },
});

console.log('AC Telemetry bridge running. Waiting for commands...');

process.on('SIGINT', async () => {
  console.log('\nShutting down...');
  if (sessionManager.isActive) {
    try {
      await sessionManager.stop();
      console.log('Session stopped, data flushed.');
    } catch (e) {
      console.error('Shutdown flush failed:', e.message);
    }
  }
  process.exit(0);
});
