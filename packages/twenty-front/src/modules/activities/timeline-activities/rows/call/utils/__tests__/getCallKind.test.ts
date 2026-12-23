import { getCallKind } from '@/activities/timeline-activities/rows/call/utils/getCallKind';

describe('getCallKind', () => {
  it.each([
    [
      'INBOUND',
      'ANSWERED',
      'Incoming call',
      'had an incoming call',
      'IconPhoneIncoming',
    ],
    [
      'OUTBOUND',
      'ANSWERED',
      'Outgoing call',
      'made an outgoing call',
      'IconPhoneOutgoing',
    ],
    ['INBOUND', 'NO_ANSWER', 'Missed call', 'missed a call', 'IconPhoneX'],
    ['OUTBOUND', 'NO_ANSWER', 'No answer', 'called, no answer', 'IconPhoneX'],
    ['INBOUND', 'BUSY', 'Missed call', 'missed a call', 'IconPhoneX'],
    ['OUTBOUND', 'BUSY', 'Busy', 'called, line busy', 'IconPhoneX'],
    ['INBOUND', 'VOICEMAIL', 'Voicemail', 'got a voicemail', 'IconPhoneX'],
    ['OUTBOUND', 'VOICEMAIL', 'Voicemail', 'left a voicemail', 'IconPhoneX'],
    [
      'OUTBOUND',
      'FAILED',
      'Failed call',
      'had a call that failed',
      'IconPhoneOff',
    ],
    [
      'INBOUND',
      'RINGING',
      'Ongoing call',
      'started a call',
      'IconPhoneCalling',
    ],
    [
      'OUTBOUND',
      'IN_PROGRESS',
      'Ongoing call',
      'started a call',
      'IconPhoneCalling',
    ],
    ['INBOUND', 'TRANSFERRED', 'Call', 'made or received a call', 'IconPhone'],
    [null, 'ANSWERED', 'Call', 'made or received a call', 'IconPhone'],
    ['FORWARDED', 'NO_ANSWER', 'Call', 'made or received a call', 'IconPhone'],
    ['INBOUND', null, 'Call', 'made or received a call', 'IconPhone'],
  ])(
    'labels a %s %s call as %s',
    (direction, status, expectedLabel, expectedRowAction, expectedIconName) => {
      expect(getCallKind({ direction, status })).toEqual({
        label: expectedLabel,
        rowAction: expectedRowAction,
        iconName: expectedIconName,
      });
    },
  );
});
