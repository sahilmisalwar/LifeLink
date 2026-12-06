const LIVE_MAX_AGE_MS = 30000;

function setFlag(value) {
  return value === true || value === 1 || value === '1' || value === 'true';
}

export function twinSnapshot({ demoMode, demoReading, reading, severity, zone, conditions }, now = Date.now()) {
  const mode = demoMode ? 'demo' : 'live';
  const sample = demoMode ? demoReading : reading;
  const empty = { type: 'lifelink.viewer.state.v1', workerId: 'W001', mode, status: 'waiting', incident: null, zone: null };
  if (!sample || (sample.worker_id && sample.worker_id !== 'W001')) return empty;

  const timestamp = Date.parse(sample.created_at);
  if (!demoMode && (!Number.isFinite(timestamp) || now - timestamp > LIVE_MAX_AGE_MS || timestamp - now > LIVE_MAX_AGE_MS)) {
    return { ...empty, status: 'stale' };
  }

  const fall = setFlag(sample.fall_detected);
  const sos = setFlag(sample.sos_triggered);
  const mapped = conditions?.find(item => item.type !== 'FALL' && item.type !== 'SOS')?.type;
  const status = fall || sos ? 'emergency' : severity === 'emergency' || severity === 'warning' ? severity : 'normal';
  const incident = fall ? 'FALL' : sos ? 'SOS' : status === 'normal' ? null : mapped || 'GENERIC';
  return { ...empty, status, incident, zone: Number.isFinite(sample.rssi) ? zone : null };
}
