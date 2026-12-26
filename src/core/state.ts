import { COMMISSION_RATE, MechanicPartner, SAMPLE_PARTNERS } from './data';
import {
  HighwayCorridor,
  ServiceType,
  TruckType,
  sanitizeText,
  validateDriverName,
  validateEwayHours,
  validateKmMarker,
  validateVehicleNo,
} from './validation';

export type DispatchStatus = 'requested' | 'assigned' | 'en_route' | 'arrived' | 'completed' | 'cancelled';

export const STATUS_FLOW: DispatchStatus[] = ['requested', 'assigned', 'en_route', 'arrived', 'completed'];

export const STATUS_LABELS: Record<DispatchStatus, string> = {
  requested: 'Requested',
  assigned: 'Assigned',
  en_route: 'En Route',
  arrived: 'Arrived',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export interface DispatchRequest {
  id: string;
  createdAt: string;
  driverName: string;
  vehicleNo: string;
  truckType: TruckType;
  service: ServiceType;
  corridor: HighwayCorridor;
  kmMarker: string;
  notes: string;
  ewayHoursLeft: number;
  riskLevel: 'critical' | 'elevated' | 'safe';
  partnerId: string;
  partnerName: string;
  estimateMinInr: number;
  estimateMaxInr: number;
  commissionEstimateInr: number;
  etaMinutes: number;
  status: DispatchStatus;
}

export interface AppState {
  version: 1;
  theme: 'dark' | 'light';
  requests: DispatchRequest[];
}

export interface RiskAssessment {
  level: 'critical' | 'elevated' | 'safe';
  label: string;
  message: string;
}

export function evaluateEwayRisk(hoursLeft: number, etaMinutes = 25): RiskAssessment {
  if (hoursLeft <= 2) {
    return {
      level: 'critical',
      label: 'CRITICAL RISK',
      message: `Only ${hoursLeft}h left on e-way bill — high penalty & delivery delay exposure. Prioritize fastest ETA partner (~${etaMinutes}m).`,
    };
  }
  if (hoursLeft <= 6) {
    return {
      level: 'elevated',
      label: 'ELEVATED RISK',
      message: `${hoursLeft}h remaining on e-way bill. Confirm repair ETA and consider towing or standby extension if diagnosis exceeds 90 mins.`,
    };
  }
  return {
    level: 'safe',
    label: 'WITHIN BUFFER',
    message: `${hoursLeft}h buffer on e-way bill. Standard verified mechanic dispatch keeps delivery on schedule.`,
  };
}

export function calculateCommissionEstimate(minInr: number, maxInr: number): number {
  const midpoint = (minInr + maxInr) / 2;
  return Math.round(midpoint * COMMISSION_RATE);
}

export function filterAndSortPartners(
  partners: MechanicPartner[],
  opts: {
    service?: string;
    corridor?: string;
    only24x7?: boolean;
    query?: string;
    sortBy?: 'distance' | 'eta' | 'rating' | 'price';
  },
): MechanicPartner[] {
  const q = (opts.query ?? '').trim().toLowerCase();
  const filtered = partners.filter((p) => {
    if (opts.service && opts.service !== 'All' && !p.specialties.includes(opts.service as ServiceType)) {
      return false;
    }
    if (opts.corridor && opts.corridor !== 'All' && p.corridor !== opts.corridor) {
      return false;
    }
    if (opts.only24x7 && !p.is24x7) {
      return false;
    }
    if (q) {
      const hay = `${p.name} ${p.corridor} ${p.landmark} ${p.specialties.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  switch (opts.sortBy ?? 'eta') {
    case 'distance':
      sorted.sort((a, b) => a.distanceKm - b.distanceKm);
      break;
    case 'rating':
      sorted.sort((a, b) => b.rating - a.rating || b.jobsCompleted - a.jobsCompleted);
      break;
    case 'price':
      sorted.sort((a, b) => a.minChargeInr - b.minChargeInr);
      break;
    default:
      sorted.sort((a, b) => a.etaMinutes - b.etaMinutes);
  }
  return sorted;
}

export function createDefaultState(): AppState {
  const partner = SAMPLE_PARTNERS[0];
  return {
    version: 1,
    theme: 'dark',
    requests: [
      {
        id: 'REQ-DEMO-104',
        createdAt: new Date().toISOString(),
        driverName: 'Rajesh Kumar (Demo)',
        vehicleNo: 'RJ 14 GB 4821',
        truckType: '12-Whl Heavy',
        service: 'Engine Breakdown',
        corridor: partner.corridor,
        kmMarker: 'Near Jaipur Hwy · KM 181',
        notes: 'Coolant temp spike near toll plaza.',
        ewayHoursLeft: 4.5,
        riskLevel: 'elevated',
        partnerId: partner.id,
        partnerName: partner.name,
        estimateMinInr: partner.minChargeInr,
        estimateMaxInr: partner.maxChargeInr,
        commissionEstimateInr: calculateCommissionEstimate(partner.minChargeInr, partner.maxChargeInr),
        etaMinutes: partner.etaMinutes,
        status: 'en_route',
      },
    ],
  };
}

function makeReqId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `REQ-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  }
  return `REQ-${Date.now().toString(36).slice(-6).toUpperCase()}`;
}

export function createDispatchRequest(
  state: AppState,
  input: {
    driverName: string;
    vehicleNo: string;
    truckType: TruckType;
    service: ServiceType;
    corridor: HighwayCorridor;
    kmMarker: string;
    notes: string;
    ewayHoursLeft: number;
    partner: MechanicPartner;
  },
): { state: AppState; request?: DispatchRequest; error?: string } {
  const dName = validateDriverName(input.driverName);
  if (!dName.ok || !dName.value) return { state, error: dName.error };
  const vNo = validateVehicleNo(input.vehicleNo);
  if (!vNo.ok || !vNo.value) return { state, error: vNo.error };
  const km = validateKmMarker(input.kmMarker);
  if (!km.ok || !km.value) return { state, error: km.error };
  const eway = validateEwayHours(input.ewayHoursLeft);
  if (!eway.ok || eway.value === undefined) return { state, error: eway.error };

  const risk = evaluateEwayRisk(eway.value, input.partner.etaMinutes);
  const commission = calculateCommissionEstimate(input.partner.minChargeInr, input.partner.maxChargeInr);

  const req: DispatchRequest = {
    id: makeReqId(),
    createdAt: new Date().toISOString(),
    driverName: dName.value,
    vehicleNo: vNo.value,
    truckType: input.truckType,
    service: input.service,
    corridor: input.corridor,
    kmMarker: km.value,
    notes: sanitizeText(input.notes, 200),
    ewayHoursLeft: eway.value,
    riskLevel: risk.level,
    partnerId: input.partner.id,
    partnerName: input.partner.name,
    estimateMinInr: input.partner.minChargeInr,
    estimateMaxInr: input.partner.maxChargeInr,
    commissionEstimateInr: commission,
    etaMinutes: input.partner.etaMinutes,
    status: 'requested',
  };
  return {
    state: { ...state, requests: [req, ...state.requests].slice(0, 100) },
    request: req,
  };
}

export function advanceDispatchStatus(state: AppState, requestId: string): AppState {
  return {
    ...state,
    requests: state.requests.map((r) => {
      if (r.id !== requestId || r.status === 'cancelled' || r.status === 'completed') return r;
      const idx = STATUS_FLOW.indexOf(r.status);
      const next = idx >= 0 && idx < STATUS_FLOW.length - 1 ? STATUS_FLOW[idx + 1] : r.status;
      return { ...r, status: next };
    }),
  };
}

export function cancelDispatchRequest(state: AppState, requestId: string): AppState {
  return {
    ...state,
    requests: state.requests.map((r) =>
      r.id === requestId && r.status !== 'completed' ? { ...r, status: 'cancelled' } : r,
    ),
  };
}

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}
