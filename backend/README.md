# AC Telemetry Backend

Node.js backend that reads real-time telemetry from Assetto Corsa via Windows shared memory, stores laps in SQLite, and exposes a REST + WebSocket API.

## Prerequisites

- **Windows** (shared memory is Windows-only)
- **Node.js** 18+
- **Assetto Corsa** installed and running

## Setup

```bash
npm install
npm start
```

Server starts on `http://localhost:3001`.

## Assetto Corsa Setup

Assetto Corsa exposes telemetry via shared memory by default — no additional configuration is needed. Just make sure AC is running before starting a session.

## REST API

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/session/start` | Start polling telemetry (AC must be running) |
| POST | `/session/stop` | Stop polling, flush current lap |
| GET | `/cars` | Distinct cars with lap counts |
| GET | `/tracks` | Distinct tracks with lap counts |
| GET | `/laps?car=&track=` | Laps filtered by car/track |
| GET | `/laps/:id/telemetry` | Full telemetry for a lap |
| GET | `/laps/best?car=&track=` | Best valid lap with telemetry |
| GET | `/compare?lap_ids=1,2,3` | Normalized telemetry for overlay comparison |
| GET | `/health` | Server status |

## WebSocket

Connect to `ws://localhost:3001/ws` to receive live data:

```json
{ "type": "telemetry", "data": { ... }, "t": 1234567890 }
{ "type": "lap_complete", "data": { "id": 1, "lap_number": 3, "lap_time_ms": 92345, "is_valid": true, "is_best": true }, "t": 1234567890 }
{ "type": "session_lost", "data": { "reason": "AC stopped responding" }, "t": 1234567890 }
```

## Telemetry Data Captured (10ms polling)

- Throttle, brake, clutch (0.0–1.0)
- Steering (normalized + degrees)
- Speed (km/h), gear, RPM
- World position (x, y, z)
- G-forces (lateral, longitudinal)
- Tyre slip per wheel

## Compare Endpoint

`GET /compare?lap_ids=1,2` returns each lap's telemetry normalized to 500 evenly-spaced points based on track distance (0–100%), enabling direct overlay in charts.
