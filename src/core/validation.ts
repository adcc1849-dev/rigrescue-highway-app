export const SERVICES = [
  'Engine Breakdown',
  'Tyre Puncture',
  'Battery Help',
  'Towing',
  'Electrician',
  'Coolant & Fuel',
] as const;

export type ServiceType = (typeof SERVICES)[number];

export const TRUCK_TYPES = [
  '6-Whl LCV',
  '10-Whl Rigid',
  '12-Whl Heavy',
  '16-Whl Trailer',
  'Container Carrier',
] as const;

export type TruckType = (typeof TRUCK_TYPES)[number];

export const CORRIDORS = [
  'NH-48 · Jaipur–Delhi Hwy',
  'NH-44 · Agra–Gwalior Hwy',
  'Mumbai–Pune Expressway',
  'NH-19 · Kanpur–Varanasi',
  'NH-66 · Panvel–Goa Hwy',
] as const;

export type HighwayCorridor = (typeof CORRIDORS)[number];

export interface ValidationResult<T> {
  ok: boolean;
  value?: T;
  error?: string;
}

export function sanitizeText(raw: string, maxLen = 120): string {
  return raw
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function validateDriverName(raw: string): ValidationResult<string> {
  const cleaned = sanitizeText(raw, 60);
  if (cleaned.length < 2) {
    return { ok: false, error: 'Driver or fleet contact name must be at least 2 characters.' };
  }
  return { ok: true, value: cleaned };
}

export function validateVehicleNo(raw: string): ValidationResult<string> {
  const cleaned = sanitizeText(raw, 20).toUpperCase();
  if (!/^[A-Z0-9 -]{4,20}$/.test(cleaned)) {
    return { ok: false, error: 'Enter a valid vehicle registration (e.g., RJ 14 GB 4821).' };
  }
  return { ok: true, value: cleaned };
}

export function validateEwayHours(raw: number): ValidationResult<number> {
  if (!Number.isFinite(raw) || raw < 0 || raw > 168) {
    return { ok: false, error: 'E-way bill hours remaining must be between 0 and 168.' };
  }
  return { ok: true, value: Math.round(raw * 10) / 10 };
}

export function validateKmMarker(raw: string): ValidationResult<string> {
  const cleaned = sanitizeText(raw, 60);
  if (cleaned.length < 2) {
    return { ok: false, error: 'Provide a highway landmark or KM marker (e.g., KM 142 near toll plaza).' };
  }
  return { ok: true, value: cleaned };
}
