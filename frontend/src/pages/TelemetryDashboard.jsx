import React, { useState, useEffect, useRef, useMemo } from 'react';

// ──────────────────────────────────────────────────────────────────
// Design tokens
// ──────────────────────────────────────────────────────────────────
const BG = '#0a0a0a';
const S1 = '#0e0e0e';
const S2 = '#131313';
const S3 = '#191a1a';
const S4 = '#1f2020';
const S5 = '#252626';
const PRIMARY = '#00daf3';
const ORANGE = '#ff9a3c';
const GREEN = '#3fd97f';
const RED = '#ef4d4d';
const WARM = '#7a3a0d';
const COLD = '#004f58';
const HOT = '#7f2927';
const BORDER = 'rgba(72,72,72,0.3)';
const BORDER_SOLID = 'rgba(72,72,72,0.6)';
const MUTED = '#8a8a8a';
const TEXT = '#e6e6e6';

const TRACK_LENGTH = 7000;
const N_POINTS = 100;

// Google Fonts loader (once)
const FONT_HREF = 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;500;700&family=Material+Symbols+Outlined&display=swap';

// ──────────────────────────────────────────────────────────────────
// Pre-computed mock sessions
// ──────────────────────────────────────────────────────────────────
const SESSIONS = [
  { id: 'SES-0042', status: 'ACTIVE',   date: '2026-04-10', track: 'SPA-FRANCORCHAMPS', lap: '2:18.412', temp: 38 },
  { id: 'SES-0041', status: '2026-04-09', track: 'NURBURGRING GP',    lap: '1:54.830', temp: 36 },
  { id: 'SES-0040', status: '2026-04-08', track: 'MONZA',             lap: '1:47.112', temp: 41 },
  { id: 'SES-0039', status: '2026-04-07', track: 'IMOLA',             lap: '1:39.920', temp: 32 },
  { id: 'SES-0038', status: '2026-04-06', track: 'SPA-FRANCORCHAMPS', lap: '2:19.330', temp: 34 },
  { id: 'SES-0037', status: '2026-04-05', track: 'SUZUKA',            lap: '2:01.804', temp: 30 },
  { id: 'SES-0036', status: '2026-04-04', track: 'BATHURST',          lap: '2:03.221', temp: 42 },
  { id: 'SES-0035', status: '2026-04-03', track: 'SILVERSTONE GP',    lap: '1:57.902', temp: 28 },
].map((s) => ({ ...s, date: s.date || s.status }));

// ──────────────────────────────────────────────────────────────────
// Pre-computed telemetry (deterministic, computed once at load)
// ──────────────────────────────────────────────────────────────────
function buildLap(seed) {
  const pts = [];
  for (let i = 0; i < N_POINTS; i++) {
    const t = i / (N_POINTS - 1);
    const x = t * TRACK_LENGTH;
    const wobble = Math.sin(i * 0.41 + seed) * 10 + Math.cos(i * 0.19 + seed * 2) * 6;
    let speed = 260 + Math.sin(t * Math.PI * 3 + seed) * 60 + wobble;
    // Dips at 4 corners
    for (const c of [0.15, 0.38, 0.62, 0.85]) {
      const d = Math.abs(t - c);
      speed -= Math.max(0, 110 - d * 600);
    }
    speed = Math.max(70, Math.min(318, speed));
    const braking = speed < 170;
    const thr = braking ? 0.15 + (Math.sin(i + seed) + 1) * 0.1 : 0.72 + (Math.sin(i * 0.7 + seed) + 1) * 0.12;
    const brk = braking ? 0.65 + (Math.cos(i + seed) + 1) * 0.15 : 0.02;
    const susFL = 30 + Math.sin(i * 0.3 + seed) * 8 + Math.cos(i * 0.11) * 3;
    const susFR = 30 + Math.sin(i * 0.3 + seed + 0.5) * 8 + Math.cos(i * 0.11 + 0.4) * 3;
    pts.push({ x, speed, thr: Math.min(1, thr), brk: Math.min(1, brk), susFL, susFR });
  }
  return pts;
}
const LAPS = {};
for (const s of SESSIONS) {
  LAPS[s.id] = { current: buildLap(s.id.charCodeAt(4) + 1), ref: buildLap(s.id.charCodeAt(4) + 7) };
}

// Pre-computed live walks (so no Math.random in render)
const LIVE_WALK = (() => {
  const arr = [];
  let speed = 210, rpm = 7400, thr = 0.7, brk = 0, delta = -0.12, gx = 0.4, gy = 0.2;
  for (let i = 0; i < 2000; i++) {
    speed = Math.max(60, Math.min(320, speed + Math.sin(i * 0.13) * 8 + Math.cos(i * 0.07) * 4));
    rpm = Math.max(3500, Math.min(9000, rpm + Math.sin(i * 0.11) * 180));
    thr = Math.max(0, Math.min(1, thr + Math.sin(i * 0.3) * 0.08));
    brk = Math.max(0, Math.min(1, brk + Math.cos(i * 0.4) * 0.06 - 0.01));
    delta = +(delta + Math.sin(i * 0.05) * 0.01).toFixed(3);
    gx = Math.max(-1.5, Math.min(1.5, Math.sin(i * 0.09) * 1.3));
    gy = Math.max(-1.5, Math.min(1.5, Math.cos(i * 0.12) * 1.1));
    arr.push({ speed, rpm, thr, brk, delta, gx, gy, gear: Math.max(1, Math.min(7, Math.floor(speed / 48) + 1)) });
  }
  return arr;
})();

// ──────────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────────
function polyPts(data, get, w, h, yMin, yMax) {
  return data.map((p) => {
    const px = (p.x / TRACK_LENGTH) * w;
    const py = h - ((get(p) - yMin) / (yMax - yMin)) * h;
    return `${px.toFixed(1)},${py.toFixed(1)}`;
  }).join(' ');
}
function areaPath(data, get, w, h, yMin, yMax) {
  let d = `M 0 ${h}`;
  for (const p of data) {
    const px = (p.x / TRACK_LENGTH) * w;
    const py = h - ((get(p) - yMin) / (yMax - yMin)) * h;
    d += ` L ${px.toFixed(1)} ${py.toFixed(1)}`;
  }
  d += ` L ${w} ${h} Z`;
  return d;
}
function tyreColor(c) {
  const clamp = (v) => Math.max(0, Math.min(1, v));
  if (c < 90) {
    const t = clamp((c - 70) / 20);
    const lerp = (a, b) => Math.round(a + (b - a) * t);
    return `rgb(${lerp(0x00, 0x7a)},${lerp(0x4f, 0x3a)},${lerp(0x58, 0x0d)})`;
  }
  const t = clamp((c - 90) / 20);
  const lerp = (a, b) => Math.round(a + (b - a) * t);
  return `rgb(${lerp(0x7a, 0x7f)},${lerp(0x3a, 0x29)},${lerp(0x0d, 0x27)})`;
}

async function callClaude(system, user, maxTokens = 1200) {
  const key = process.env.REACT_APP_ANTHROPIC_API_KEY;
  if (!key) throw new Error('Missing REACT_APP_ANTHROPIC_API_KEY');
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content: user }],
    }),
  });
  if (!res.ok) throw new Error(`API ${res.status}`);
  const json = await res.json();
  return json.content?.[0]?.text || '';
}

// ──────────────────────────────────────────────────────────────────
// Shared chart frame
// ──────────────────────────────────────────────────────────────────
function Chart({ title, right, height, chartW, cursorX, onMove, onLeave, children }) {
  return (
    <div style={{ border: `1px solid ${BORDER}`, background: S2 }} className="mb-2">
      <div className="flex items-center justify-between px-3 py-1 text-[9px] uppercase tracking-[0.15em]"
           style={{ color: MUTED, borderBottom: `1px solid ${BORDER}` }}>
        <span>{title}</span>
        <span className="flex gap-4">{right}</span>
      </div>
      <div style={{ height }} onMouseMove={onMove} onMouseLeave={onLeave}>
        <svg width="100%" height={height} viewBox={`0 0 ${chartW} ${height}`} preserveAspectRatio="none">
          {[0.25, 0.5, 0.75].map((t) => (
            <line key={t} x1={0} x2={chartW} y1={height * t} y2={height * t}
                  stroke="rgba(72,72,72,0.3)" strokeWidth="0.5" strokeDasharray="2 3" />
          ))}
          {children}
          {cursorX !== null && (
            <line x1={cursorX} x2={cursorX} y1={0} y2={height} stroke={PRIMARY} strokeWidth="1" opacity="0.8" />
          )}
        </svg>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────
// Material icon
// ──────────────────────────────────────────────────────────────────
function Icon({ name, size = 20, style }) {
  return (
    <span className="material-symbols-outlined" style={{ fontSize: size, ...style }}>{name}</span>
  );
}

// ──────────────────────────────────────────────────────────────────
// Main component
// ──────────────────────────────────────────────────────────────────
export default function TelemetryDashboard() {
  const [active, setActive] = useState(false); // REC state
  const [selectedId, setSelectedId] = useState(SESSIONS[0].id);
  const [cursorX, setCursorX] = useState(null);
  const [cursorData, setCursorData] = useState(null);
  const [insights, setInsights] = useState(null);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightsError, setInsightsError] = useState(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportText, setReportText] = useState('');
  const [reportLoading, setReportLoading] = useState(false);
  const [clock, setClock] = useState('--:--:--');

  const selected = SESSIONS.find((s) => s.id === selectedId) || SESSIONS[0];
  const lap = LAPS[selected.id];

  // ── Load Google Fonts once ─────────────────────────────────────
  useEffect(() => {
    if (document.querySelector(`link[href="${FONT_HREF}"]`)) return;
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = FONT_HREF;
    document.head.appendChild(l);
  }, []);

  // ── Live strip tick ────────────────────────────────────────────
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setTick((t) => (t + 1) % LIVE_WALK.length), 60);
    return () => clearInterval(id);
  }, [active]);
  const live = LIVE_WALK[tick];

  // ── Clock ──────────────────────────────────────────────────────
  useEffect(() => {
    const id = setInterval(() => setClock(new Date().toLocaleTimeString('en-GB')), 1000);
    return () => clearInterval(id);
  }, []);

  // ── AI insights fetch ──────────────────────────────────────────
  useEffect(() => {
    if (!active) { setInsights(null); setInsightsError(null); return; }
    let cancelled = false;
    (async () => {
      setInsights(null);
      setInsightsError(null);
      setInsightsLoading(true);
      const sys = 'You are a professional sim racing coach. Analyze this lap and return ONLY a JSON array of exactly 3 coaching insights with fields: type ("critical"|"positive"|"note"), location, headline, body, tags (string[]). No prose, no markdown fences.';
      const user = `Track: ${selected.track}\nLap: ${selected.lap}\nTrack temp: ${selected.temp}°C\nSession: ${selected.id}`;
      try {
        const text = await callClaude(sys, user);
        const m = text.match(/\[[\s\S]*\]/);
        const parsed = JSON.parse(m ? m[0] : text);
        if (!cancelled) setInsights(parsed);
      } catch (e) {
        if (!cancelled) {
          setInsightsError(e.message);
          setInsights([
            { type: 'critical', location: 'T7 ENTRY', headline: 'LATE BRAKING DETECTED', body: 'Brake point 18m late — costing ~0.24s. Move release earlier, trail longer.', tags: ['BRAKE', 'S2'] },
            { type: 'positive', location: 'T12 EXIT',  headline: 'CLEAN POWER APPLICATION', body: 'Throttle rollover around 70% is optimal. Maintain this technique.', tags: ['THROTTLE'] },
            { type: 'note',     location: 'SECTOR 3',  headline: 'FL TYRE DRIFTING HIGH',   body: 'Front-left trending 108°C. Drop 0.2 bar cold or manage corner loading.', tags: ['TYRES'] },
          ]);
        }
      } finally {
        if (!cancelled) setInsightsLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [selectedId, active]); // eslint-disable-line react-hooks/exhaustive-deps

  async function generateReport() {
    setReportOpen(true);
    setReportLoading(true);
    setReportText('');
    try {
      const text = await callClaude(
        'You are a professional sim racing coach. Produce a detailed markdown lap report.',
        `Track: ${selected.track}\nLap: ${selected.lap}\nTrack temp: ${selected.temp}°C\nProvide sector-by-sector breakdown, braking points, throttle application, suggested line improvements.`,
        2000
      );
      setReportText(text);
    } catch (e) {
      setReportText(`# Report unavailable\n\n${e.message}\n\n## Offline summary\n\n### Sector 1\nEntry phase stable.\n\n### Sector 2\nBrake point into T7 is costing time. Move earlier, trail longer.\n\n### Sector 3\nTyre temps trending high — consider pressure adjustment.`);
    } finally {
      setReportLoading(false);
    }
  }

  // ── Chart geometry ─────────────────────────────────────────────
  const CHART_W = 1000;
  const speedH = 170, pedalH = 90, susH = 80;

  function handleChartMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const rel = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const xm = rel * TRACK_LENGTH;
    const nearestIdx = Math.min(N_POINTS - 1, Math.round(rel * (N_POINTS - 1)));
    setCursorX(rel * CHART_W);
    setCursorData({ x: xm, cur: lap.current[nearestIdx], ref: lap.ref[nearestIdx] });
  }
  function handleChartLeave() { setCursorX(null); setCursorData(null); }

  const tyreTemps = useMemo(() => {
    const base = selected.temp + 50;
    return { FL: base + 2, FR: base, RL: base - 4, RR: base - 6 };
  }, [selected]);

  const maxSpeed = Math.round(Math.max(...lap.current.map((p) => p.speed)));

  // ──────────────────────────────────────────────────────────────
  return (
    <div style={{
      background: BG, color: TEXT,
      fontFamily: '"JetBrains Mono", ui-monospace, monospace',
      minHeight: '100vh', fontSize: 12,
    }}>
      {/* ───── TOP HEADER ───── */}
      <div className="flex items-center justify-between px-4"
           style={{ height: 48, borderBottom: `1px solid ${BORDER}`, background: S1, position: 'sticky', top: 0, zIndex: 10 }}>
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-2">
            <span style={{ color: PRIMARY, fontWeight: 700, letterSpacing: '0.15em' }}>KINETIC_BLUEPRINT_V1</span>
          </div>
          <div className="flex gap-6 text-[11px] uppercase tracking-widest" style={{ color: MUTED }}>
            <span style={{ color: active ? PRIMARY : TEXT, borderBottom: active ? `1px solid ${PRIMARY}` : 'none', paddingBottom: 2 }}>ANALYTICS</span>
            <span>SESSIONS</span>
            <span>SETUP</span>
            <span>COACH</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-3 py-1 text-[10px] uppercase tracking-widest"
               style={{ border: `1px solid ${BORDER}`, background: S2, color: active ? GREEN : MUTED }}>
            <span style={{
              width: 8, height: 8, background: active ? GREEN : MUTED, display: 'inline-block',
              animation: active ? 'simapp-pulse 1.5s infinite' : 'none',
            }} />
            {active ? 'LINK_ACTIVE' : 'AWAITING_LINK'}
          </div>
          <button
            onClick={() => setActive((v) => !v)}
            className="px-4 py-1 text-[11px] uppercase tracking-widest font-bold"
            style={{
              background: active ? RED : PRIMARY, color: BG,
              border: `1px solid ${active ? RED : PRIMARY}`,
            }}
          >
            {active ? 'REC_STOP' : 'REC_START'}
          </button>
        </div>
      </div>

      <style>{`
        @keyframes simapp-pulse { 0%,100% { opacity: 1 } 50% { opacity: 0.3 } }
        @keyframes simapp-ping { 75%,100% { transform: scale(2); opacity: 0 } }
      `}</style>

      {/* ───── BODY: sidebar + session panel + center + right ───── */}
      <div className="flex" style={{ minHeight: 'calc(100vh - 72px)' }}>
        {/* Left icon sidebar (80px) */}
        <div style={{ width: 80, borderRight: `1px solid ${BORDER}`, background: S1 }} className="flex flex-col items-center py-3">
          <div className="mb-6 text-[9px] uppercase tracking-widest text-center" style={{ color: PRIMARY }}>
            STRAT<br/>OS
          </div>
          {[
            { n: 'calendar_month' },
            { n: 'analytics', active: true },
            { n: 'psychology' },
            { n: 'tire_repair' },
            { n: 'settings' },
            { n: 'logout' },
          ].map((it, i) => (
            <div key={i} className="w-10 h-10 flex items-center justify-center mb-1 cursor-pointer"
                 style={{
                   color: it.active ? PRIMARY : MUTED,
                   background: it.active ? S3 : 'transparent',
                   borderLeft: it.active ? `2px solid ${PRIMARY}` : '2px solid transparent',
                 }}>
              <Icon name={it.n} size={22} />
            </div>
          ))}
        </div>

        {/* Sessions panel (288px) */}
        <div style={{ width: 288, borderRight: `1px solid ${BORDER}`, background: S1 }} className="flex flex-col">
          <div className="flex items-center justify-between px-3 py-2 text-[10px] uppercase tracking-widest"
               style={{ color: MUTED, borderBottom: `1px solid ${BORDER}` }}>
            <span>HISTORICAL_SESSIONS</span>
            <Icon name="filter_list" size={16} />
          </div>
          <div className="flex-1 overflow-auto">
            {SESSIONS.map((s) => {
              const sel = s.id === selectedId;
              return (
                <div key={s.id}
                     onClick={() => setSelectedId(s.id)}
                     className="px-3 py-2 cursor-pointer"
                     style={{
                       borderBottom: `1px solid ${BORDER}`,
                       borderLeft: `3px solid ${sel ? PRIMARY : 'transparent'}`,
                       background: sel ? S3 : 'transparent',
                     }}>
                  <div className="flex justify-between">
                    <span className="text-[10px] tabular-nums" style={{ color: sel ? PRIMARY : MUTED }}>{s.id}</span>
                    <span className="text-[9px]" style={{ color: s.status === 'ACTIVE' ? GREEN : MUTED }}>
                      {s.status === 'ACTIVE' ? '● ACTIVE' : s.date}
                    </span>
                  </div>
                  <div className="text-[11px] font-bold uppercase mt-1" style={{ color: sel ? PRIMARY : TEXT }}>{s.track}</div>
                  <div className="flex justify-between mt-1">
                    <span className="text-[10px]" style={{ color: ORANGE }}>{s.lap}</span>
                    <span className="text-[10px]" style={{ color: MUTED }}>{s.temp}°C</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* CENTER + RIGHT */}
        <div className="flex-1 flex">
          {/* CENTER */}
          <div className="flex-1 relative overflow-hidden" style={{
            background: S1,
            backgroundImage: `linear-gradient(rgba(72,72,72,0.1) 1px, transparent 1px),
                              linear-gradient(90deg, rgba(72,72,72,0.1) 1px, transparent 1px)`,
            backgroundSize: '24px 24px',
          }}>
            {/* Ghost text */}
            <div style={{ position: 'absolute', top: 12, left: 16, fontSize: 72, fontWeight: 700, color: '#fff', opacity: 0.05, pointerEvents: 'none', letterSpacing: '0.05em' }}>TELEMETRY</div>
            <div style={{ position: 'absolute', bottom: 12, right: 16, fontSize: 72, fontWeight: 700, color: '#fff', opacity: 0.05, pointerEvents: 'none', letterSpacing: '0.05em' }}>BLUEPRINT</div>

            {!active ? (
              <IdleCenter />
            ) : (
              <ActiveCenter
                live={live}
                lap={lap} selected={selected}
                cursorX={cursorX} cursorData={cursorData}
                onMove={handleChartMove} onLeave={handleChartLeave}
                chartW={CHART_W} speedH={speedH} pedalH={pedalH} susH={susH}
                maxSpeed={maxSpeed}
              />
            )}
          </div>

          {/* RIGHT COACH PANEL (320px) */}
          <div style={{ width: 320, borderLeft: `1px solid ${BORDER}`, background: S1 }} className="flex flex-col relative">
            <div className="px-3 py-2 uppercase text-[10px] tracking-widest flex items-center justify-between"
                 style={{ color: MUTED, borderBottom: `1px solid ${BORDER}` }}>
              <span>AI_COACH</span>
              <span style={{ color: active ? PRIMARY : MUTED }}>{active ? '● ONLINE' : '○ OFFLINE'}</span>
            </div>

            {/* Offline blur overlay */}
            {!active && <CoachOffline />}

            {active && (
              <div className="flex-1 overflow-auto">
                <div className="p-2 space-y-2">
                  {insightsLoading && Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="p-3" style={{ border: `1px solid ${BORDER}`, background: S2 }}>
                      <div className="h-2 w-20 mb-2" style={{ background: S4 }} />
                      <div className="h-3 w-40 mb-2" style={{ background: S3 }} />
                      <div className="h-2 w-full mb-1" style={{ background: S3 }} />
                      <div className="h-2 w-4/5" style={{ background: S3 }} />
                    </div>
                  ))}
                  {!insightsLoading && insights && insights.map((ins, i) => {
                    const color = ins.type === 'critical' ? RED : ins.type === 'positive' ? PRIMARY : '#4bb1b4';
                    return (
                      <div key={i} className="p-3"
                           style={{ border: `1px solid ${BORDER}`, borderLeft: `3px solid ${color}`, background: S2 }}>
                        <div className="flex justify-between text-[9px] uppercase" style={{ color: MUTED }}>
                          <span>{ins.location}</span>
                          <span style={{ color }}>{ins.type}</span>
                        </div>
                        <div className="text-[11px] font-bold uppercase mt-1" style={{ color }}>{ins.headline}</div>
                        <div className="text-[10px] mt-1" style={{ color: TEXT, lineHeight: 1.5 }}>{ins.body}</div>
                        {ins.tags?.length > 0 && (
                          <div className="flex gap-1 mt-2 flex-wrap">
                            {ins.tags.map((t) => (
                              <span key={t} className="px-1 py-[1px] text-[9px] uppercase"
                                    style={{ border: `1px solid ${BORDER}`, color: MUTED }}>{t}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {insightsError && !insightsLoading && (
                    <div className="p-2 text-[10px]" style={{ color: ORANGE, border: `1px solid ${ORANGE}` }}>
                      API_ERROR: {insightsError} — FALLBACK_SHOWN
                    </div>
                  )}
                </div>

                <div className="px-3 py-2 uppercase text-[10px] tracking-widest"
                     style={{ color: MUTED, borderTop: `1px solid ${BORDER}`, borderBottom: `1px solid ${BORDER}` }}>
                  TYRE_TEMPS / °C
                </div>
                <div className="grid grid-cols-2 gap-[1px] p-2">
                  {['FL', 'FR', 'RL', 'RR'].map((pos) => {
                    const t = tyreTemps[pos];
                    return (
                      <div key={pos} className="p-3 text-center"
                           style={{ background: tyreColor(t), border: `1px solid ${BORDER}` }}>
                        <div className="text-[9px] uppercase" style={{ color: '#d9e8e8' }}>{pos}</div>
                        <div className="text-[18px] font-bold tabular-nums">{Math.round(t)}°</div>
                      </div>
                    );
                  })}
                </div>

                <div className="p-2">
                  <button onClick={generateReport}
                          className="w-full py-2 text-[11px] uppercase tracking-widest font-bold"
                          style={{ background: PRIMARY, color: BG, border: `1px solid ${PRIMARY}` }}>
                    GENERATE_DETAILED_REPORT
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ───── BOTTOM STATUS BAR ───── */}
      <div className="flex items-center justify-between px-4"
           style={{ height: 24, borderTop: `1px solid ${BORDER}`, background: S1, color: MUTED, fontSize: 10 }}>
        <div className="flex gap-4 uppercase tracking-widest">
          <span>CORE_TEMP: 52°C</span>
          <span>UPLINK_STATUS: <span style={{ color: active ? GREEN : MUTED }}>{active ? 'NOMINAL' : 'STANDBY'}</span></span>
          <span>CLOCK: {clock}</span>
        </div>
        <div className="flex gap-4 uppercase tracking-widest">
          <span>REGION: EU-WEST-1</span>
          <span>BUILD_HASH: 8F2A91C</span>
        </div>
      </div>

      {/* ───── Report modal (faux viewport, normal flow) ───── */}
      {reportOpen && (
        <ReportModal
          selected={selected}
          text={reportText}
          loading={reportLoading}
          onClose={() => setReportOpen(false)}
        />
      )}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────
// IDLE CENTER
// ──────────────────────────────────────────────────────────────────
function IdleCenter() {
  return (
    <div className="h-full flex flex-col items-center justify-center relative" style={{ minHeight: 640 }}>
      <div className="relative mb-8" style={{ width: 80, height: 80 }}>
        <div style={{ position: 'absolute', inset: 0, border: `1px solid ${PRIMARY}`, animation: 'simapp-ping 1.8s cubic-bezier(0,0,0.2,1) infinite' }} />
        <div style={{ position: 'absolute', inset: 12, border: `1px solid ${PRIMARY}`, opacity: 0.6 }} />
        <div style={{ position: 'absolute', inset: 26, background: PRIMARY, animation: 'simapp-pulse 1.5s infinite' }} />
      </div>
      <div className="text-[18px] uppercase tracking-[0.3em] mb-2" style={{ color: PRIMARY }}>
        WAITING FOR TELEMETRY LINK...
      </div>
      <div className="text-[11px] uppercase tracking-widest mb-10" style={{ color: MUTED }}>
        START ASSETTO CORSA // PRESS REC_START // STREAM WILL ENGAGE
      </div>

      <div className="grid grid-cols-4 gap-2" style={{ width: 640 }}>
        {['G-FORCE_LAT', 'THROTTLE_POS', 'BRAKE_PRESSURE', 'STEER_ANGLE'].map((l) => (
          <div key={l} className="p-3" style={{ border: `1px solid ${BORDER}`, background: S2 }}>
            <div className="text-[9px] uppercase tracking-widest" style={{ color: MUTED }}>{l}</div>
            <div className="text-[22px] font-bold mt-2 tabular-nums" style={{ color: S5 }}>—.——</div>
            <div className="h-[3px] mt-2 w-full" style={{ background: S3 }} />
          </div>
        ))}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────
// ACTIVE CENTER
// ──────────────────────────────────────────────────────────────────
function ActiveCenter({ live, lap, selected, cursorX, cursorData, onMove, onLeave, chartW, speedH, pedalH, susH, maxSpeed }) {
  return (
    <div className="relative h-full">
      {/* Live strip */}
      <div className="flex items-center gap-6 px-4 py-2"
           style={{ borderBottom: `1px solid ${BORDER}`, background: S2 }}>
        <div>
          <div className="uppercase text-[9px] tracking-widest" style={{ color: MUTED }}>VELOCITY</div>
          <div style={{ color: PRIMARY, fontSize: 40, lineHeight: 1, fontWeight: 700 }} className="tabular-nums">
            {Math.round(live.speed).toString().padStart(3, '0')}
            <span style={{ color: MUTED, fontSize: 11 }} className="ml-1">KM/H</span>
          </div>
        </div>
        <div>
          <div className="uppercase text-[9px] tracking-widest" style={{ color: MUTED }}>GEAR</div>
          <div style={{ fontSize: 40, lineHeight: 1, fontWeight: 700 }} className="text-center">{live.gear}</div>
        </div>
        <div className="flex-1">
          <div className="flex justify-between uppercase text-[9px] tracking-widest mb-1" style={{ color: MUTED }}>
            <span>RPM</span><span className="tabular-nums">{Math.round(live.rpm)}</span>
          </div>
          <div className="flex gap-[2px]">
            {Array.from({ length: 20 }).map((_, i) => {
              const on = (live.rpm / 9000) * 20 > i;
              const danger = i >= 17;
              return (
                <div key={i} style={{
                  flex: 1, height: 14,
                  background: on ? (danger ? RED : PRIMARY) : S3,
                  border: `1px solid ${BORDER}`,
                }} />
              );
            })}
          </div>
        </div>
        <div>
          <div className="uppercase text-[9px] tracking-widest" style={{ color: MUTED }}>DELTA</div>
          <div style={{ color: live.delta < 0 ? GREEN : RED, fontSize: 22, fontWeight: 700 }} className="tabular-nums">
            {live.delta >= 0 ? '+' : ''}{live.delta.toFixed(3)}
          </div>
        </div>
        <div className="flex gap-2">
          <div>
            <div className="uppercase text-[9px] tracking-widest" style={{ color: MUTED }}>THR</div>
            <div style={{ width: 10, height: 46, background: S3, border: `1px solid ${BORDER}`, position: 'relative' }}>
              <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: `${live.thr * 100}%`, background: GREEN }} />
            </div>
          </div>
          <div>
            <div className="uppercase text-[9px] tracking-widest" style={{ color: MUTED }}>BRK</div>
            <div style={{ width: 10, height: 46, background: S3, border: `1px solid ${BORDER}`, position: 'relative' }}>
              <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: `${live.brk * 100}%`, background: RED }} />
            </div>
          </div>
        </div>
        <div>
          <div className="uppercase text-[9px] tracking-widest mb-1" style={{ color: MUTED }}>G_LOAD</div>
          <div style={{ width: 56, height: 56, border: `1px solid ${BORDER}`, background: S3, position: 'relative' }}>
            <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: 1, background: BORDER }} />
            <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1, background: BORDER }} />
            <div style={{
              position: 'absolute',
              left: `calc(50% + ${(live.gx / 1.5) * 24}px - 3px)`,
              top: `calc(50% + ${(live.gy / 1.5) * 24}px - 3px)`,
              width: 6, height: 6, background: PRIMARY,
            }} />
          </div>
        </div>
      </div>

      {/* Lap toolbar */}
      <div className="flex items-center gap-6 px-4 py-2 text-[10px] uppercase tracking-widest"
           style={{ borderBottom: `1px solid ${BORDER}`, background: S1, color: MUTED }}>
        <span className="flex items-center gap-2"><span style={{ width: 6, height: 6, background: PRIMARY }} />LAP_42 CURRENT</span>
        <span className="flex items-center gap-2"><span style={{ width: 6, height: 6, background: ORANGE }} />LAP_38 REFERENCE</span>
        <span>SECTOR: 2</span>
        <span>SECTOR_DELTA: <span style={{ color: RED }}>+0.142</span></span>
        <span className="ml-auto">TRACK: {selected.track}</span>
      </div>

      {/* Charts */}
      <div className="p-3">
        <Chart title="VELOCITY_TRACE / KM-H" height={170} chartW={1000}
               cursorX={cursorX} onMove={onMove} onLeave={onLeave}
               right={<>
                 <span style={{ color: PRIMARY }}>■ CURRENT</span>
                 <span style={{ color: ORANGE }}>■ REFERENCE</span>
                 <span>60–320</span>
               </>}>
          <polyline fill="none" stroke={ORANGE} strokeWidth="1.4" points={polyPts(lap.ref, (p) => p.speed, 1000, 170, 60, 320)} />
          <polyline fill="none" stroke={PRIMARY} strokeWidth="1.6" points={polyPts(lap.current, (p) => p.speed, 1000, 170, 60, 320)} />
        </Chart>

        <Chart title="PEDAL_INPUTS" height={90} chartW={1000}
               cursorX={cursorX} onMove={onMove} onLeave={onLeave}
               right={<><span style={{ color: GREEN }}>■ THR</span><span style={{ color: RED }}>■ BRK</span></>}>
          <path d={areaPath(lap.current, (p) => p.thr, 1000, 90, 0, 1)} fill={GREEN} fillOpacity="0.35" stroke={GREEN} strokeWidth="1" />
          <path d={areaPath(lap.current, (p) => p.brk, 1000, 90, 0, 1)} fill={RED} fillOpacity="0.35" stroke={RED} strokeWidth="1" />
        </Chart>

        <Chart title="SUSPENSION_TRAVEL / MM" height={80} chartW={1000}
               cursorX={cursorX} onMove={onMove} onLeave={onLeave}
               right={<><span style={{ color: PRIMARY }}>■ FL</span><span style={{ color: '#fff' }}>■ FR</span><span>10–55</span></>}>
          <polyline fill="none" stroke={PRIMARY} strokeWidth="1.2" points={polyPts(lap.current, (p) => p.susFL, 1000, 80, 10, 55)} />
          <polyline fill="none" stroke="#ffffff" strokeWidth="1.2" points={polyPts(lap.current, (p) => p.susFR, 1000, 80, 10, 55)} />
        </Chart>

        {/* X axis labels */}
        <div className="flex justify-between px-1 text-[9px] uppercase tracking-widest" style={{ color: MUTED }}>
          {[0, 1000, 2000, 3000, 4000, 5000, 6000, 7000].map((m) => <span key={m}>{m}M</span>)}
        </div>

        {/* Tooltip */}
        {cursorData && (
          <div className="mt-2 px-3 py-1 text-[10px] uppercase flex gap-4"
               style={{ background: S2, border: `1px solid ${BORDER}`, color: MUTED }}>
            <span>DIST {Math.round(cursorData.x)}M</span>
            <span style={{ color: PRIMARY }}>CUR {Math.round(cursorData.cur.speed)} KM/H</span>
            <span style={{ color: ORANGE }}>REF {Math.round(cursorData.ref.speed)} KM/H</span>
            <span style={{ color: GREEN }}>THR {Math.round(cursorData.cur.thr * 100)}%</span>
            <span style={{ color: RED }}>BRK {Math.round(cursorData.cur.brk * 100)}%</span>
          </div>
        )}

        {/* Stat cards */}
        <div className="grid grid-cols-4 gap-2 mt-3">
          {[
            { l: 'MAX_VELOCITY', v: maxSpeed, u: 'KM/H' },
            { l: 'AVG_LATERAL_G', v: '1.42', u: 'G' },
            { l: 'BRAKE_PEAK', v: '182', u: 'BAR' },
            { l: 'TIME_LOSS_S2', v: '+0.312', u: 'S' },
          ].map((c) => (
            <div key={c.l} className="p-3" style={{ border: `1px solid ${BORDER}`, background: S2 }}>
              <div className="uppercase text-[9px] tracking-widest" style={{ color: MUTED }}>{c.l}</div>
              <div className="text-[22px] font-bold mt-1 tabular-nums" style={{ color: PRIMARY }}>
                {c.v}<span className="text-[10px] ml-1" style={{ color: MUTED }}>{c.u}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Floating track map */}
        <div style={{ position: 'absolute', bottom: 12, right: 12, width: 180, padding: 8, background: S2, border: `1px solid ${BORDER}` }}>
          <div className="text-[9px] uppercase tracking-widest mb-1" style={{ color: MUTED }}>TRACK_MAP</div>
          <svg viewBox="0 0 100 60" className="w-full h-[60px]">
            <path d="M5 30 Q 5 5 35 5 L 65 5 Q 95 5 95 30 Q 95 55 65 55 L 35 55 Q 5 55 5 30" fill="none" stroke={BORDER_SOLID} strokeWidth="2" />
            <path d="M5 30 Q 5 5 35 5" fill="none" stroke={PRIMARY} strokeWidth="2" />
            <path d="M35 5 L 65 5 Q 95 5 95 30" fill="none" stroke={ORANGE} strokeWidth="2" />
            <path d="M95 30 Q 95 55 65 55 L 35 55 Q 5 55 5 30" fill="none" stroke={GREEN} strokeWidth="2" />
          </svg>
        </div>
      </div>
    </div>
  );
}

// Re-declare polyPts inside file (already defined top-level — JSX scope uses top-level)
// (shadow avoidance: ActiveCenter uses the top-level one)

// ──────────────────────────────────────────────────────────────────
// COACH OFFLINE overlay
// ──────────────────────────────────────────────────────────────────
function CoachOffline() {
  return (
    <div className="flex-1 relative">
      <div className="p-2 space-y-2" style={{ filter: 'blur(4px)', opacity: 0.5 }}>
        {[0, 1, 2].map((i) => (
          <div key={i} className="p-3" style={{ border: `1px solid ${BORDER}`, background: S2 }}>
            <div className="h-2 w-20 mb-2" style={{ background: S4 }} />
            <div className="h-3 w-40 mb-2" style={{ background: S3 }} />
            <div className="h-2 w-full mb-1" style={{ background: S3 }} />
            <div className="h-2 w-3/4" style={{ background: S3 }} />
          </div>
        ))}
      </div>
      <div style={{
        position: 'absolute', inset: 0,
        background: 'rgba(10,10,10,0.55)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      }}>
        <Icon name="psychology_alt" size={36} style={{ color: MUTED }} />
        <div className="uppercase text-[12px] tracking-[0.25em] mt-3" style={{ color: PRIMARY }}>COACH_OFFLINE</div>
        <div className="uppercase text-[10px] tracking-widest mt-1 text-center px-4" style={{ color: MUTED }}>
          CONNECT TELEMETRY STREAM<br/>TO ENGAGE AI COACH
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────
// REPORT MODAL (normal flow faux viewport)
// ──────────────────────────────────────────────────────────────────
function ReportModal({ selected, text, loading, onClose }) {
  return (
    <div style={{
      position: 'absolute', top: 0, left: 0,
      width: '100vw', height: '100vh',
      background: 'rgba(10,10,10,0.85)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 24, zIndex: 20,
    }} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()}
           className="w-full"
           style={{ maxWidth: 760, maxHeight: '80vh', background: S1, border: `1px solid ${BORDER}`, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <div className="flex items-center justify-between px-4 py-2" style={{ borderBottom: `1px solid ${BORDER}` }}>
          <div className="uppercase text-[11px] tracking-widest" style={{ color: PRIMARY }}>
            DETAILED_REPORT / {selected.track}
          </div>
          <button onClick={onClose} className="text-[12px] px-2" style={{ color: MUTED }}>[X]</button>
        </div>
        <div className="p-4 whitespace-pre-wrap text-[11px] leading-5 overflow-auto" style={{ color: TEXT }}>
          {loading ? 'GENERATING_REPORT…' : text}
        </div>
      </div>
    </div>
  );
}
