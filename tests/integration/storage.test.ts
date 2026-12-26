import { beforeEach, describe, expect, it } from 'vitest';
import { SAMPLE_PARTNERS } from '../../src/core/data';
import { createDefaultState, createDispatchRequest } from '../../src/core/state';
import { loadState, saveState, serializeState, validateImportedState } from '../../src/core/storage';

describe('storage integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('persists and restores dispatch requests across reloads', () => {
    const base = createDefaultState();
    const created = createDispatchRequest(base, {
      driverName: 'Amit Sharma',
      vehicleNo: 'MH 12 PQ 9090',
      truckType: '16-Whl Trailer',
      service: 'Towing',
      corridor: 'Mumbai–Pune Expressway',
      kmMarker: 'KM 34 Khalapur Exit',
      notes: 'Axle jammed',
      ewayHoursLeft: 5,
      partner: SAMPLE_PARTNERS[3],
    });
    saveState(created.state);
    const reloaded = loadState();
    expect(reloaded.requests.some((r) => r.vehicleNo === 'MH 12 PQ 9090')).toBe(true);
  });

  it('rejects invalid backup schemas safely', () => {
    expect(validateImportedState({ version: 42 })).toBeNull();
    expect(validateImportedState('bad')).toBeNull();
    const roundtrip = JSON.parse(serializeState(createDefaultState()));
    expect(validateImportedState(roundtrip)).not.toBeNull();
  });
});
