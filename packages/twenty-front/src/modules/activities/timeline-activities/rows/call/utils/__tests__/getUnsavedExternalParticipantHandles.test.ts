import { type CallParticipant } from '@/activities/timeline-activities/rows/call/types/CallParticipant';
import { getUnsavedExternalParticipantHandles } from '@/activities/timeline-activities/rows/call/utils/getUnsavedExternalParticipantHandles';

const buildParticipant = (
  overrides: Partial<CallParticipant>,
): CallParticipant => ({
  id: 'participant-id',
  role: 'FROM',
  handle: '+15551234567',
  displayName: null,
  personId: null,
  workspaceMemberId: null,
  person: null,
  workspaceMember: null,
  ...overrides,
});

const caller = buildParticipant({ role: 'FROM', handle: '+15551234567' });
const callee = buildParticipant({ role: 'TO', handle: '+15550001111' });

describe('getUnsavedExternalParticipantHandles', () => {
  it('should return the caller number on an inbound call', () => {
    expect(
      getUnsavedExternalParticipantHandles({
        direction: 'INBOUND',
        callParticipants: [caller, callee],
      }),
    ).toEqual(['+15551234567']);
  });

  it('should return the callee number on an outbound call', () => {
    expect(
      getUnsavedExternalParticipantHandles({
        direction: 'OUTBOUND',
        callParticipants: [caller, callee],
      }),
    ).toEqual(['+15550001111']);
  });

  it.each([null, 'SIDEWAYS'])(
    'should return nothing when the direction is %s',
    (direction) => {
      expect(
        getUnsavedExternalParticipantHandles({
          direction,
          callParticipants: [caller, callee],
        }),
      ).toEqual([]);
    },
  );

  it('should skip a saved person or workspace member', () => {
    expect(
      getUnsavedExternalParticipantHandles({
        direction: 'INBOUND',
        callParticipants: [
          buildParticipant({ personId: 'person-id' }),
          buildParticipant({ workspaceMemberId: 'workspace-member-id' }),
        ],
      }),
    ).toEqual([]);
  });

  it('should skip a missing handle and list a repeated one once', () => {
    expect(
      getUnsavedExternalParticipantHandles({
        direction: 'INBOUND',
        callParticipants: [
          buildParticipant({ handle: null }),
          caller,
          buildParticipant({ id: 'other-id' }),
        ],
      }),
    ).toEqual(['+15551234567']);
  });

  it('should return nothing when participants were not loaded', () => {
    expect(
      getUnsavedExternalParticipantHandles({ direction: 'INBOUND' }),
    ).toEqual([]);
  });
});
