export interface ChannelConfig {
  key: string;
  label: string;
  unit: string;
  color: string;
  group: string;
  min?: number;
  max?: number;
}

export const CHANNELS: ChannelConfig[] = [
  { key: 'speed_kmh', label: 'Speed', unit: 'km/h', color: '#3B82F6', group: 'speed', min: 0 },
  { key: 'gear', label: 'Gear', unit: '', color: '#6B7280', group: 'speed', min: -1, max: 7 },
  { key: 'throttle', label: 'Throttle', unit: '%', color: '#10B981', group: 'inputs', min: 0, max: 100 },
  { key: 'brake', label: 'Brake', unit: '%', color: '#EF4444', group: 'inputs', min: 0, max: 100 },
  { key: 'clutch', label: 'Clutch', unit: '%', color: '#F59E0B', group: 'inputs', min: 0, max: 100 },
  { key: 'rpm', label: 'RPM', unit: 'rpm', color: '#8B5CF6', group: 'engine' },
  { key: 'g_lat', label: 'G Lateral', unit: 'g', color: '#EC4899', group: 'gforces' },
  { key: 'g_lon', label: 'G Longitudinal', unit: 'g', color: '#14B8A6', group: 'gforces' },
  { key: 'steering_deg', label: 'Steering', unit: '°', color: '#F97316', group: 'steering' },
  { key: 'tyre_slip_fl', label: 'Slip FL', unit: '', color: '#EF4444', group: 'tyreslip' },
  { key: 'tyre_slip_fr', label: 'Slip FR', unit: '', color: '#F59E0B', group: 'tyreslip' },
  { key: 'tyre_slip_rl', label: 'Slip RL', unit: '', color: '#3B82F6', group: 'tyreslip' },
  { key: 'tyre_slip_rr', label: 'Slip RR', unit: '', color: '#10B981', group: 'tyreslip' },
];

export const CHANNEL_GROUPS = [
  { id: 'speed', label: 'Speed & Gear' },
  { id: 'inputs', label: 'Pedals' },
  { id: 'engine', label: 'Engine' },
  { id: 'gforces', label: 'G-Forces' },
  { id: 'steering', label: 'Steering' },
  { id: 'tyreslip', label: 'Tyre Slip' },
];

export const DEFAULT_CHANNELS = new Set(['speed_kmh', 'throttle', 'brake']);

export const LAP_COLORS = ['#EF4444', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6'];
