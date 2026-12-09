import { describe, expect, it } from 'vitest';

import { computeAlloCallId } from 'src/logic-functions/utils/compute-allo-call-id.util';
import { computeAlloCallParticipantId } from 'src/logic-functions/utils/compute-allo-call-participant-id.util';
import { computeAlloCallTargetId } from 'src/logic-functions/utils/compute-allo-call-target-id.util';

const UUID_V4_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('computeAlloRecordId', () => {
  it('should give the same call the same valid v4 id every time', () => {
    const callId = computeAlloCallId('allo-call-1');

    expect(callId).toMatch(UUID_V4_PATTERN);
    expect(computeAlloCallId('allo-call-1')).toBe(callId);
    expect(computeAlloCallId('allo-call-2')).not.toBe(callId);
  });

  it('should give each side of a call and each target its own id', () => {
    const ids = [
      computeAlloCallId('allo-call-1'),
      computeAlloCallParticipantId({ alloCallId: 'allo-call-1', role: 'FROM' }),
      computeAlloCallParticipantId({ alloCallId: 'allo-call-1', role: 'TO' }),
      computeAlloCallTargetId({ alloCallId: 'allo-call-1', personId: 'p1' }),
      computeAlloCallTargetId({ alloCallId: 'allo-call-1', personId: 'p2' }),
    ];

    expect(new Set(ids).size).toBe(ids.length);
    ids.forEach((id) => expect(id).toMatch(UUID_V4_PATTERN));
  });
});
