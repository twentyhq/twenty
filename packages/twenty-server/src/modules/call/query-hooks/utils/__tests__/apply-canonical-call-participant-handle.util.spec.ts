import { applyCanonicalCallParticipantHandle } from 'src/modules/call/query-hooks/utils/apply-canonical-call-participant-handle.util';

describe('applyCanonicalCallParticipantHandle', () => {
  it('stores a formatted phone in its canonical form', () => {
    expect(
      applyCanonicalCallParticipantHandle({
        callId: 'call-id',
        handle: '+33 7 31-42-58-64',
      }),
    ).toEqual({ callId: 'call-id', handle: '+33731425864' });
  });

  it('keeps a handle without digits as written', () => {
    expect(
      applyCanonicalCallParticipantHandle({
        callId: 'call-id',
        handle: 'anonymous',
      }),
    ).toEqual({ callId: 'call-id', handle: 'anonymous' });
  });

  it('leaves a record without a handle untouched', () => {
    expect(applyCanonicalCallParticipantHandle({ callId: 'call-id' })).toEqual({
      callId: 'call-id',
    });
  });
});
