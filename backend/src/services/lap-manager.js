const writer = require('../bridge/lap-writer');
const { publishLapComplete } = require('../bridge/telemetry-publisher');

class LapManager {
  constructor() {
    this._sessionId = null;
    this._car = null;
    this._track = null;
    this._currentLapNumber = null;
    this._currentLapId = null;
    this._buffer = [];
    this._lapStartTime = null;
    this._hadExcessiveTyresOut = false;
    this._pendingLapInsert = null;
  }

  async begin(sessionId, car, track) {
    this._sessionId = sessionId;
    this._car = car;
    this._track = track;
    this._currentLapNumber = null;
    this._currentLapId = null;
    this._buffer = [];
    this._lapStartTime = null;
    this._hadExcessiveTyresOut = false;
    this._pendingLapInsert = null;
  }

  onSample(physics, graphics, timestamp) {
    // First sample — initialize lap tracking
    if (this._currentLapNumber === null) {
      this._currentLapNumber = graphics.completedLaps;
      this._lapStartTime = timestamp;
      this._buffer = [];
      this._hadExcessiveTyresOut = false;
      this._pendingLapInsert = writer
        .insertLap(this._sessionId, this._currentLapNumber + 1)
        .then((id) => (this._currentLapId = id))
        .catch((e) => console.error('insertLap failed:', e.message));
    }

    // Lap boundary: completedLaps incremented
    if (graphics.completedLaps > this._currentLapNumber) {
      this._finishLap(graphics).catch((e) => console.error('finishLap failed:', e.message));
      this._currentLapNumber = graphics.completedLaps;
      this._lapStartTime = timestamp;
      this._buffer = [];
      this._hadExcessiveTyresOut = false;
      this._currentLapId = null;
      this._pendingLapInsert = writer
        .insertLap(this._sessionId, this._currentLapNumber + 1)
        .then((id) => (this._currentLapId = id))
        .catch((e) => console.error('insertLap failed:', e.message));
    }

    if (physics.numberOfTyresOut > 2) this._hadExcessiveTyresOut = true;

    const sample = {
      timestamp_ms: timestamp - this._lapStartTime,
      throttle: physics.gas,
      brake: physics.brake,
      clutch: physics.clutch,
      steering_norm: physics.steerAngle,
      steering_deg: physics.steerAngle * (180 / Math.PI),
      speed_kmh: physics.speedKmh,
      gear: physics.gear,
      rpm: physics.rpms,
      pos_x: graphics.carCoordinates[0],
      pos_y: graphics.carCoordinates[1],
      pos_z: graphics.carCoordinates[2],
      g_lat: physics.accG[0],
      g_lon: physics.accG[2],
      tyre_slip_fl: physics.wheelSlip[0],
      tyre_slip_fr: physics.wheelSlip[1],
      tyre_slip_rl: physics.wheelSlip[2],
      tyre_slip_rr: physics.wheelSlip[3],
    };

    this._buffer.push(sample);
    return sample;
  }

  async _finishLap(graphics) {
    // Ensure the lap row exists before writing to it
    await this._pendingLapInsert;
    const lapId = this._currentLapId;
    const lapNumber = this._currentLapNumber + 1;
    if (!lapId) return;

    const lapTimeMs = graphics.iLastTime;
    const isValid = !this._hadExcessiveTyresOut;
    const buffer = this._buffer;

    await writer.updateLapTime(lapId, lapTimeMs, isValid);
    if (buffer.length) await writer.insertTelemetryBatch(lapId, buffer);

    // Trigger in DB recomputes is_best. Re-read to see result.
    const info = await writer.getLapBestInfo(lapId);

    publishLapComplete({
      id: lapId,
      lap_number: lapNumber,
      lap_time_ms: lapTimeMs,
      is_valid: isValid,
      is_best: !!(info && info.is_best),
    });
  }

  async flushCurrentLap() {
    await this._pendingLapInsert;
    if (!this._currentLapId || this._buffer.length === 0) return;
    await writer.updateLapTime(this._currentLapId, null, false);
    await writer.insertTelemetryBatch(this._currentLapId, this._buffer);
    this._buffer = [];
  }

  get lapsRecorded() {
    return this._currentLapNumber !== null ? this._currentLapNumber : 0;
  }
}

module.exports = { LapManager };
