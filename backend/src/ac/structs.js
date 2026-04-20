const { decodeWChar } = require('../utils/wchar');

/**
 * Assetto Corsa shared memory struct definitions.
 * AC uses #pragma pack(4) — all fields align to min(4, natural_alignment).
 *
 * Field types: 'int32', 'float', 'wchar'
 * For arrays, count > 1.
 */

// ── Field definitions ────────────────────────────────────────────────

const PHYSICS_FIELDS = [
  { name: 'packetId', type: 'int32' },
  { name: 'gas', type: 'float' },
  { name: 'brake', type: 'float' },
  { name: 'fuel', type: 'float' },
  { name: 'gear', type: 'int32' },
  { name: 'rpms', type: 'int32' },
  { name: 'steerAngle', type: 'float' },
  { name: 'speedKmh', type: 'float' },
  { name: 'velocity', type: 'float', count: 3 },
  { name: 'accG', type: 'float', count: 3 },
  { name: 'wheelSlip', type: 'float', count: 4 },
  { name: 'wheelLoad', type: 'float', count: 4 },
  { name: 'wheelsPressure', type: 'float', count: 4 },
  { name: 'wheelAngularSpeed', type: 'float', count: 4 },
  { name: 'tyreWear', type: 'float', count: 4 },
  { name: 'tyreDirtyLevel', type: 'float', count: 4 },
  { name: 'tyreCoreTemperature', type: 'float', count: 4 },
  { name: 'camberRad', type: 'float', count: 4 },
  { name: 'suspensionTravel', type: 'float', count: 4 },
  { name: 'drs', type: 'float' },
  { name: 'tc', type: 'float' },
  { name: 'heading', type: 'float' },
  { name: 'pitch', type: 'float' },
  { name: 'roll', type: 'float' },
  { name: 'cgHeight', type: 'float' },
  { name: 'carDamage', type: 'float', count: 5 },
  { name: 'numberOfTyresOut', type: 'int32' },
  { name: 'pitLimiterOn', type: 'int32' },
  { name: 'abs', type: 'float' },
  { name: 'kersCharge', type: 'float' },
  { name: 'kersInput', type: 'float' },
  { name: 'autoShifterOn', type: 'int32' },
  { name: 'rideHeight', type: 'float', count: 2 },
  { name: 'turboBoost', type: 'float' },
  { name: 'ballast', type: 'float' },
  { name: 'airDensity', type: 'float' },
  { name: 'airTemp', type: 'float' },
  { name: 'roadTemp', type: 'float' },
  { name: 'localAngularVelocity', type: 'float', count: 3 },
  { name: 'finalFF', type: 'float' },
  { name: 'performanceMeter', type: 'float' },
  { name: 'engineBrake', type: 'int32' },
  { name: 'ersRecoveryLevel', type: 'int32' },
  { name: 'ersPowerLevel', type: 'int32' },
  { name: 'ersHeatCharging', type: 'int32' },
  { name: 'ersIsCharging', type: 'int32' },
  { name: 'kersCurrentKJ', type: 'float' },
  { name: 'drsAvailable', type: 'int32' },
  { name: 'drsEnabled', type: 'int32' },
  { name: 'brakeTemp', type: 'float', count: 4 },
  { name: 'clutch', type: 'float' },
  { name: 'tyreTempI', type: 'float', count: 4 },
  { name: 'tyreTempM', type: 'float', count: 4 },
  { name: 'tyreTempO', type: 'float', count: 4 },
  { name: 'isAIControlled', type: 'int32' },
  { name: 'tyreContactPoint', type: 'float', count: 12 },
  { name: 'tyreContactNormal', type: 'float', count: 12 },
  { name: 'tyreContactHeading', type: 'float', count: 12 },
  { name: 'brakeBias', type: 'float' },
  { name: 'localVelocity', type: 'float', count: 3 },
];

const GRAPHICS_FIELDS = [
  { name: 'packetId', type: 'int32' },
  { name: 'status', type: 'int32' },
  { name: 'session', type: 'int32' },
  { name: 'currentTime', type: 'wchar', count: 15 },
  { name: 'lastTime', type: 'wchar', count: 15 },
  { name: 'bestTime', type: 'wchar', count: 15 },
  { name: 'split', type: 'wchar', count: 15 },
  { name: 'completedLaps', type: 'int32' },
  { name: 'position', type: 'int32' },
  { name: 'iCurrentTime', type: 'int32' },
  { name: 'iLastTime', type: 'int32' },
  { name: 'iBestTime', type: 'int32' },
  { name: 'sessionTimeLeft', type: 'float' },
  { name: 'distanceTraveled', type: 'float' },
  { name: 'isInPit', type: 'int32' },
  { name: 'currentSectorIndex', type: 'int32' },
  { name: 'lastSectorTime', type: 'int32' },
  { name: 'numberOfLaps', type: 'int32' },
  { name: 'tyreCompound', type: 'wchar', count: 33 },
  { name: 'replayTimeMultiplier', type: 'float' },
  { name: 'normalizedCarPosition', type: 'float' },
  { name: 'carCoordinates', type: 'float', count: 3 },
  { name: 'penaltyTime', type: 'float' },
  { name: 'flag', type: 'int32' },
  { name: 'idealLineOn', type: 'int32' },
  { name: 'isInPitLane', type: 'int32' },
  { name: 'surfaceGrip', type: 'float' },
  { name: 'mandatoryPitDone', type: 'int32' },
];

const STATIC_FIELDS = [
  { name: 'smVersion', type: 'wchar', count: 15 },
  { name: 'acVersion', type: 'wchar', count: 15 },
  { name: 'numberOfSessions', type: 'int32' },
  { name: 'numCars', type: 'int32' },
  { name: 'carModel', type: 'wchar', count: 33 },
  { name: 'track', type: 'wchar', count: 33 },
  { name: 'playerName', type: 'wchar', count: 33 },
  { name: 'playerSurname', type: 'wchar', count: 33 },
  { name: 'playerNick', type: 'wchar', count: 33 },
  { name: 'sectorCount', type: 'int32' },
  { name: 'maxTorque', type: 'float' },
  { name: 'maxPower', type: 'float' },
  { name: 'maxRpm', type: 'int32' },
  { name: 'maxFuel', type: 'float' },
  { name: 'suspensionMaxTravel', type: 'float', count: 4 },
  { name: 'tyreRadius', type: 'float', count: 4 },
  { name: 'maxTurboBoost', type: 'float' },
  { name: 'deprecated1', type: 'float' },
  { name: 'deprecated2', type: 'float' },
  { name: 'penaltiesEnabled', type: 'int32' },
  { name: 'aidFuelRate', type: 'float' },
  { name: 'aidTireRate', type: 'float' },
  { name: 'aidMechanicalDamage', type: 'float' },
  { name: 'aidAllowTyreBlankets', type: 'int32' },
  { name: 'aidStability', type: 'float' },
  { name: 'aidAutoClutch', type: 'int32' },
  { name: 'aidAutoBlip', type: 'int32' },
  { name: 'hasDRS', type: 'int32' },
  { name: 'hasERS', type: 'int32' },
  { name: 'hasKERS', type: 'int32' },
  { name: 'kersMaxJoules', type: 'float' },
  { name: 'engineBrakeSettingsCount', type: 'int32' },
  { name: 'ersPowerControllerCount', type: 'int32' },
  { name: 'trackSPlineLength', type: 'float' },
  { name: 'trackConfiguration', type: 'wchar', count: 15 },
  { name: 'ersMaxJ', type: 'float' },
  { name: 'isTimedRace', type: 'int32' },
  { name: 'hasExtraLap', type: 'int32' },
  { name: 'carSkin', type: 'wchar', count: 33 },
  { name: 'reversedGridPositions', type: 'int32' },
  { name: 'pitWindowStart', type: 'int32' },
  { name: 'pitWindowEnd', type: 'int32' },
];

// ── Enums ────────────────────────────────────────────────────────────

const AC_STATUS = { AC_OFF: 0, AC_REPLAY: 1, AC_LIVE: 2, AC_PAUSE: 3 };
const AC_SESSION = { UNKNOWN: -1, PRACTICE: 0, QUALIFY: 1, RACE: 2, HOTLAP: 3, TIME_ATTACK: 4, DRIFT: 5, DRAG: 6 };
const AC_FLAG = { NO_FLAG: 0, BLUE: 1, YELLOW: 2, BLACK: 3, WHITE: 4, CHECKERED: 5, PENALTY: 6 };

// ── Parser builder ───────────────────────────────────────────────────

const TYPE_SIZE = { int32: 4, float: 4, wchar: 2 };
const TYPE_ALIGN = { int32: 4, float: 4, wchar: 2 };

function buildLayout(fields) {
  let offset = 0;
  const layout = [];

  for (const field of fields) {
    const count = field.count || 1;
    const baseSize = TYPE_SIZE[field.type];
    const align = Math.min(4, TYPE_ALIGN[field.type]);

    // Align to boundary
    if (offset % align !== 0) {
      offset += align - (offset % align);
    }

    layout.push({
      name: field.name,
      type: field.type,
      count,
      offset,
      byteSize: baseSize * count,
    });

    offset += baseSize * count;
  }

  // Final size aligned to 4
  if (offset % 4 !== 0) {
    offset += 4 - (offset % 4);
  }

  return { layout, totalSize: offset };
}

function buildParser(fields) {
  const { layout, totalSize } = buildLayout(fields);

  function parse(buffer) {
    const result = {};
    for (const field of layout) {
      if (field.type === 'wchar') {
        result[field.name] = decodeWChar(buffer, field.offset, field.count);
      } else if (field.count === 1) {
        result[field.name] = field.type === 'float'
          ? buffer.readFloatLE(field.offset)
          : buffer.readInt32LE(field.offset);
      } else {
        const arr = new Array(field.count);
        const readFn = field.type === 'float' ? 'readFloatLE' : 'readInt32LE';
        for (let i = 0; i < field.count; i++) {
          arr[i] = buffer[readFn](field.offset + i * 4);
        }
        result[field.name] = arr;
      }
    }
    return result;
  }

  return { parse, totalSize };
}

// ── Exports ──────────────────────────────────────────────────────────

const physics = buildParser(PHYSICS_FIELDS);
const graphics = buildParser(GRAPHICS_FIELDS);
const static_ = buildParser(STATIC_FIELDS);

module.exports = {
  parsePhysics: physics.parse,
  PHYSICS_SIZE: physics.totalSize,
  parseGraphics: graphics.parse,
  GRAPHICS_SIZE: graphics.totalSize,
  parseStatic: static_.parse,
  STATIC_SIZE: static_.totalSize,
  AC_STATUS,
  AC_SESSION,
  AC_FLAG,
};
