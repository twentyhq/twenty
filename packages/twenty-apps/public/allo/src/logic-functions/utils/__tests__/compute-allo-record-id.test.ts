import { describe, expect, it } from 'vitest';

import { computeAlloRecordId } from 'src/logic-functions/utils/compute-allo-record-id.util';

const UUID_V4_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('computeAlloRecordId', () => {
  it('should give the same seed the same valid v4 id every time', () => {
    const recordId = computeAlloRecordId('call:allo-call-1');

    expect(recordId).toMatch(UUID_V4_PATTERN);
    expect(computeAlloRecordId('call:allo-call-1')).toBe(recordId);
  });

  it('should give different seeds different ids', () => {
    const recordIds = [
      'call:allo-call-1',
      'call:allo-call-2',
      'call-participant:allo-call-1:FROM',
      'call-participant:allo-call-1:TO',
      'call-target:allo-call-1:person-1',
    ].map(computeAlloRecordId);

    expect(new Set(recordIds).size).toBe(recordIds.length);
  });
});
