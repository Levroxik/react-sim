const { Poller } = require('../ac/poller');
const { LapManager } = require('./lap-manager');
const writer = require('../bridge/lap-writer');
const { publishTelemetry, publishSessionLost } = require('../bridge/telemetry-publisher');

class SessionManager {
  constructor() {
    this._poller = null;
    this._lapManager = null;
    this._sessionId = null;
    this._isActive = false;
    this._car = null;
    this._track = null;
    this._lastBroadcast = 0;
  }

  get isActive() {
    return this._isActive;
  }

  async start() {
    if (this._isActive) throw Object.assign(new Error('Session already active'), { statusCode: 409 });

    const poller = new Poller(10);
    try {
      poller.start();
    } catch (err) {
      throw Object.assign(new Error(`Cannot connect to Assetto Corsa: ${err.message}`), { statusCode: 503 });
    }

    const staticData = poller.readStatic();
    const physicsData = poller.readPhysics();
    const car = staticData.carModel;
    const track = staticData.track;
    const conditions = { airTemp: physicsData.airTemp, roadTemp: physicsData.roadTemp };

    const sessionId = await writer.insertSession(car, track, conditions);

    const lapManager = new LapManager();
    await lapManager.begin(sessionId, car, track);

    poller.on('sample', ({ physics, graphics, timestamp }) => {
      const sample = lapManager.onSample(physics, graphics, timestamp);
      const now = Date.now();
      if (now - this._lastBroadcast >= 50) {
        publishTelemetry(sample);
        this._lastBroadcast = now;
      }
    });

    poller.on('session_lost', () => {
      console.log('AC stopped responding — auto-stopping session');
      publishSessionLost('AC stopped responding');
      this.stop().catch(() => {});
    });

    poller.on('error', (err) => console.error('Poller error:', err.message));

    this._poller = poller;
    this._lapManager = lapManager;
    this._sessionId = sessionId;
    this._car = car;
    this._track = track;
    this._isActive = true;

    return { sessionId, car, track };
  }

  async stop() {
    if (!this._isActive) throw Object.assign(new Error('No active session'), { statusCode: 404 });

    this._poller.stop();
    await this._lapManager.flushCurrentLap();
    await writer.endSession(this._sessionId);

    const result = { sessionId: this._sessionId, lapsRecorded: this._lapManager.lapsRecorded };

    this._poller = null;
    this._lapManager = null;
    this._sessionId = null;
    this._car = null;
    this._track = null;
    this._isActive = false;

    return result;
  }
}

module.exports = { SessionManager };
