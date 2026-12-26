import { describe, expect, it } from 'vitest';
import { SAMPLE_PARTNERS } from '../../src/core/data';
import {
  advanceDispatchStatus,
  calculateCommissionEstimate,
  cancelDispatchRequest,
  createDefaultState,
  createDispatchRequest,
  evaluateEwayRisk,
  filterAndSortPartners,
} from '../../src/core/state';
import { sanitizeText, validateEwayHours, validateVehicleNo } from '../../src/core/validation';

describe('validation', () => {
  it('sanitizes HTML characters', () => {
    expect(sanitizeText('  <b>NH-48</b>  ')).toBe('bNH-48/b');
  });

  it('validates vehicle numbers and e-way hours', () => {
    expect(validateVehicleNo('RJ 14 GB 4821').ok).toBe(true);
    expect(validateVehicleNo('!').ok).toBe(false);
    expect(validateEwayHours(3.5).ok).toBe(true);
    expect(validateEwayHours(-1).ok).toBe(false);
    expect(validateEwayHours(200).ok).toBe(false);
  });
});

describe('risk, pricing, and dispatch workflow', () => {
  it('classifies e-way bill expiry risk levels accurately', () => {
    expect(evaluateEwayRisk(1.5, 18).level).toBe('critical');
    expect(evaluateEwayRisk(4, 20).level).toBe('elevated');
    expect(evaluateEwayRisk(12, 20).level).toBe('safe');
  });

  it('computes 8% booking commission on midpoint estimate', () => {
    expect(calculateCommissionEstimate(1800, 2500)).toBe(172);
  });

  it('filters and sorts verified partners cleanly', () => {
    const towing = filterAndSortPartners(SAMPLE_PARTNERS, { service: 'Towing', sortBy: 'distance' });
    expect(towing.length).toBeGreaterThanOrEqual(2);
    expect(towing[0].distanceKm).toBeLessThanOrEqual(towing[1].distanceKm);
  });

  it('creates, advances, and cancels dispatch requests', () => {
    const base = createDefaultState();
    const res = createDispatchRequest(base, {
      driverName: 'Vikram Singh',
      vehicleNo: 'HR 55 AB 1234',
      truckType: '12-Whl Heavy',
      service: 'Engine Breakdown',
      corridor: 'NH-48 · Jaipur–Delhi Hwy',
      kmMarker: 'KM 150 Toll Plaza',
      notes: 'Alternator warning light',
      ewayHoursLeft: 1.5,
      partner: SAMPLE_PARTNERS[0],
    });
    expect(res.error).toBeUndefined();
    expect(res.request?.riskLevel).toBe('critical');

    const advanced = advanceDispatchStatus(res.state, res.request!.id);
    expect(advanced.requests[0].status).toBe('assigned');

    const cancelled = cancelDispatchRequest(advanced, res.request!.id);
    expect(cancelled.requests[0].status).toBe('cancelled');
  });
});
