import { AppState, DispatchStatus, createDefaultState } from './state';
import { CORRIDORS, SERVICES, TRUCK_TYPES, sanitizeText } from './validation';

const STORAGE_KEY = 'rigrescue_highway_state_v1';

const VALID_STATUSES: readonly DispatchStatus[] = [
  'requested',
  'assigned',
  'en_route',
  'arrived',
  'completed',
  'cancelled',
];

export function validateImportedState(raw: unknown): AppState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.version !== 1 || !Array.isArray(obj.requests)) return null;

  const theme = obj.theme === 'light' ? 'light' : 'dark';
  const requests = obj.requests
    .slice(0, 100)
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const r = item as Record<string, unknown>;
      const id = sanitizeText(String(r.id ?? ''), 32);
      const driverName = sanitizeText(String(r.driverName ?? ''), 60);
      const vehicleNo = sanitizeText(String(r.vehicleNo ?? ''), 20);
      const service = String(r.service ?? '');
      const truckType = String(r.truckType ?? '');
      const corridor = String(r.corridor ?? '');
      const status = String(r.status ?? '');
      const riskLevel = String(r.riskLevel ?? 'safe');
      const minInr = Number(r.estimateMinInr);
      const maxInr = Number(r.estimateMaxInr);
      const commInr = Number(r.commissionEstimateInr);
      const eway = Number(r.ewayHoursLeft);
      const eta = Number(r.etaMinutes);

      if (!id || !driverName || !vehicleNo) return null;
      if (!(SERVICES as readonly string[]).includes(service)) return null;
      if (!(TRUCK_TYPES as readonly string[]).includes(truckType)) return null;
      if (!(CORRIDORS as readonly string[]).includes(corridor)) return null;
      if (!(VALID_STATUSES as readonly string[]).includes(status)) return null;
      if (!Number.isFinite(minInr) || !Number.isFinite(maxInr) || minInr < 0 || maxInr < minInr) return null;
      if (!Number.isFinite(eway) || eway < 0 || eway > 168) return null;

      return {
        id,
        createdAt: sanitizeText(String(r.createdAt ?? new Date().toISOString()), 40),
        driverName,
        vehicleNo,
        truckType: truckType as AppState['requests'][number]['truckType'],
        service: service as AppState['requests'][number]['service'],
        corridor: corridor as AppState['requests'][number]['corridor'],
        kmMarker: sanitizeText(String(r.kmMarker ?? ''), 60) || 'Highway KM marker',
        notes: sanitizeText(String(r.notes ?? ''), 200),
        ewayHoursLeft: eway,
        riskLevel: (riskLevel === 'critical' || riskLevel === 'elevated' ? riskLevel : 'safe') as AppState['requests'][number]['riskLevel'],
        partnerId: sanitizeText(String(r.partnerId ?? 'unknown'), 40),
        partnerName: sanitizeText(String(r.partnerName ?? 'Partner'), 80),
        estimateMinInr: Math.round(minInr),
        estimateMaxInr: Math.round(maxInr),
        commissionEstimateInr: Number.isFinite(commInr) && commInr >= 0 ? Math.round(commInr) : 0,
        etaMinutes: Number.isFinite(eta) && eta > 0 ? Math.round(eta) : 25,
        status: status as DispatchStatus,
      };
    })
    .filter((x): x is AppState['requests'][number] => x !== null);

  return { version: 1, theme, requests };
}

export function loadState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as unknown;
    return validateImportedState(parsed) ?? createDefaultState();
  } catch {
    return createDefaultState();
  }
}

export function saveState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Gracefully handle restricted storage environments
  }
}

export function serializeState(state: AppState): string {
  return JSON.stringify(state, null, 2);
}
