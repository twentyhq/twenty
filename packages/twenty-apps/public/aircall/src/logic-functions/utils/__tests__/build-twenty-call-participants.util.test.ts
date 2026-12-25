import { describe, expect, it } from 'vitest';

import { type AircallCall } from 'src/logic-functions/types/aircall-call.type';
import { buildTwentyCallParticipants } from 'src/logic-functions/utils/build-twenty-call-participants.util';

const CALL: AircallCall = {
  id: '812',
  direction: 'OUTBOUND',
  externalNumber: '+1 800-123-4567',
  externalName: 'Gary Jennings',
  externalFirstName: 'Gary',
  externalLastName: 'Jennings',
  lineNumber: '+33 1 76 11 11 11',
  lineName: 'French Office',
  teammateName: 'John Doe',
  teammateEmail: 'john.doe@acme.com',
  startedAt: '2020-03-23T21:16:39.000Z',
  answeredAt: '2020-03-23T21:16:45.000Z',
  endedAt: '2020-03-23T21:16:50.000Z',
  hasVoicemail: false,
  hasRecording: false,
};

describe('buildTwentyCallParticipants', () => {
  it('should start an outbound call from the Aircall line', () => {
    expect(
      buildTwentyCallParticipants({
        call: CALL,
        callId: 'call-1',
        personId: 'person-1',
        workspaceMemberId: 'member-1',
      }),
    ).toMatchObject([
      { role: 'TO', handle: '+18001234567', personId: 'person-1' },
      {
        role: 'FROM',
        handle: '+33176111111',
        displayName: 'John Doe',
        personId: null,
        workspaceMemberId: 'member-1',
      },
    ]);
  });

  it('should show the Aircall line when nobody took the call', () => {
    expect(
      buildTwentyCallParticipants({
        call: { ...CALL, direction: 'INBOUND', teammateName: null },
        callId: 'call-1',
        personId: null,
        workspaceMemberId: null,
      }),
    ).toMatchObject([
      { role: 'FROM', displayName: 'Gary Jennings' },
      { role: 'TO', displayName: 'French Office' },
    ]);
  });

  it('should leave a hidden number empty', () => {
    expect(
      buildTwentyCallParticipants({
        call: { ...CALL, externalNumber: null },
        callId: 'call-1',
        personId: null,
        workspaceMemberId: null,
      }),
    ).toMatchObject([{ handle: null }, { handle: '+33176111111' }]);
  });
});
