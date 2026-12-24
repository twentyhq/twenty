import { getCallKind } from '@/activities/timeline-activities/rows/call/utils/getCallKind';

describe('getCallKind', () => {
  it.each([
    [
      'INBOUND',
      'ANSWERED',
      'Incoming call',
      'logged an incoming call',
      'IconPhoneIncoming',
    ],
    [
      'OUTBOUND',
      'ANSWERED',
      'Outgoing call',
      'logged an outgoing call',
      'IconPhoneOutgoing',
    ],
    [
      'INBOUND',
      'NO_ANSWER',
      'Missed call',
      'logged a missed call',
      'IconPhoneX',
    ],
    [
      'OUTBOUND',
      'NO_ANSWER',
      'No answer',
      'logged a call with no answer',
      'IconPhoneX',
    ],
    ['INBOUND', 'BUSY', 'Missed call', 'logged a missed call', 'IconPhoneX'],
    ['OUTBOUND', 'BUSY', 'Busy', 'logged a call to a busy line', 'IconPhoneX'],
    ['INBOUND', 'VOICEMAIL', 'Voicemail', 'logged a voicemail', 'IconPhoneX'],
    [
      'OUTBOUND',
      'FAILED',
      'Failed call',
      'logged a failed call',
      'IconPhoneOff',
    ],
    ['INBOUND', 'RINGING', 'Ongoing call', null, 'IconPhoneCalling'],
    ['OUTBOUND', 'IN_PROGRESS', 'Ongoing call', null, 'IconPhoneCalling'],
    ['INBOUND', 'TRANSFERRED', 'Call', null, 'IconPhone'],
    [null, 'ANSWERED', 'Call', null, 'IconPhone'],
    ['FORWARDED', 'NO_ANSWER', 'Call', null, 'IconPhone'],
    ['INBOUND', null, 'Call', null, 'IconPhone'],
  ])(
    'labels a %s %s call as %s',
    (direction, status, expectedLabel, expectedRowLabel, expectedIconName) => {
      expect(getCallKind({ direction, status })).toEqual({
        label: expectedLabel,
        rowLabel: expectedRowLabel,
        iconName: expectedIconName,
      });
    },
  );
});
