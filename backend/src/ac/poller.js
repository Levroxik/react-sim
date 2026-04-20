const { EventEmitter } = require('events');
const { ShmReader } = require('./shm-reader');
const {
  parsePhysics, PHYSICS_SIZE,
  parseGraphics, GRAPHICS_SIZE,
  parseStatic, STATIC_SIZE,
} = require('./structs');

class Poller extends EventEmitter {
  constructor(intervalMs = 10) {
    super();
    this._intervalMs = intervalMs;
    this._timer = null;
    this._physicsReader = new ShmReader('Local\\acpmf_physics', PHYSICS_SIZE);
    this._graphicsReader = new ShmReader('Local\\acpmf_graphics', GRAPHICS_SIZE);
    this._staticReader = new ShmReader('Local\\acpmf_static', STATIC_SIZE);
    this._lastPacketId = null;
    this._staleCount = 0;
  }

  get isRunning() {
    return this._timer !== null;
  }

  start() {
    this._physicsReader.open();
    this._graphicsReader.open();
    this._staticReader.open();

    this._lastPacketId = null;
    this._staleCount = 0;

    this._timer = setInterval(() => this._tick(), this._intervalMs);
  }

  stop() {
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
    this._physicsReader.close();
    this._graphicsReader.close();
    this._staticReader.close();
  }

  readStatic() {
    const buf = this._staticReader.read();
    return parseStatic(buf);
  }

  readPhysics() {
    const buf = this._physicsReader.read();
    return parsePhysics(buf);
  }

  _tick() {
    try {
      const physicsBuf = this._physicsReader.read();
      const graphicsBuf = this._graphicsReader.read();

      const physics = parsePhysics(physicsBuf);
      const graphics = parseGraphics(graphicsBuf);

      // Stale data detection
      if (physics.packetId === this._lastPacketId) {
        this._staleCount++;
        if (this._staleCount === 50) {
          this.emit('stale_warning');
        }
        if (this._staleCount >= 200) {
          this.emit('session_lost');
          return;
        }
      } else {
        this._staleCount = 0;
        this._lastPacketId = physics.packetId;
      }

      this.emit('sample', { physics, graphics, timestamp: Date.now() });
    } catch (err) {
      this.emit('error', err);
    }
  }
}

module.exports = { Poller };
