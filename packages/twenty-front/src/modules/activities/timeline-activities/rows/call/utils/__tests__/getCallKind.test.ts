import { getCallKind } from '@/activities/timeline-activities/rows/call/utils/getCallKind';

describe('getCallKind', () => {
  it.each([
    ['INBOUND', 'ANSWERED', 'Incoming call', 'IconPhoneIncoming'],
    ['OUTBOUND', 'ANSWERED', 'Outgoing call', 'IconPhoneOutgoing'],
    ['INBOUND', 'NO_ANSWER', 'Missed call', 'IconPhoneX'],
    ['OUTBOUND', 'NO_ANSWER', 'No answer', 'IconPhoneX'],
    ['INBOUND', 'BUSY', 'Missed call', 'IconPhoneX'],
    ['OUTBOUND', 'BUSY', 'Busy', 'IconPhoneX'],
    ['INBOUND', 'VOICEMAIL', 'Voicemail', 'IconPhoneX'],
    ['OUTBOUND', 'FAILED', 'Failed call', 'IconPhoneOff'],
    ['INBOUND', 'RINGING', 'Ongoing call', 'IconPhoneCalling'],
    ['OUTBOUND', 'IN_PROGRESS', 'Ongoing call', 'IconPhoneCalling'],
    ['INBOUND', 'TRANSFERRED', 'Call', 'IconPhone'],
    [null, 'ANSWERED', 'Call', 'IconPhone'],
    ['FORWARDED', 'NO_ANSWER', 'Call', 'IconPhone'],
    ['INBOUND', null, 'Call', 'IconPhone'],
  ])(
    'labels a %s %s call as %s',
    (direction, status, expectedLabel, expectedIconName) => {
      expect(getCallKind({ direction, status })).toEqual({
        label: expectedLabel,
        iconName: expectedIconName,
      });
    },
  );
});
