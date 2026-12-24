import { describe, expect, it } from 'vitest';

import { type AircallCall } from 'src/logic-functions/types/aircall-call.type';
import { buildTwentyCallFields } from 'src/logic-functions/utils/build-twenty-call-fields.util';

const CALL: AircallCall = {
  id: '812',
  direction: 'INBOUND',
  startedAt: '2020-03-23T21:16:39.000Z',
  answeredAt: '2020-03-23T21:16:45.000Z',
  endedAt: '2020-03-23T21:16:50.000Z',
  hasVoicemail: false,
  externalNumber: '+1 800-123-4567',
};

describe('buildTwentyCallFields', () => {
  it('should describe an answered call', () => {
    expect(buildTwentyCallFields(CALL)).toEqual({
      title: 'Call with +1 800-123-4567',
      direction: 'INBOUND',
      status: 'ANSWERED',
      startedAt: '2020-03-23T21:16:39.000Z',
      answeredAt: '2020-03-23T21:16:45.000Z',
      endedAt: '2020-03-23T21:16:50.000Z',
      externalId: '812',
    });
  });

  it.each([
    { hasVoicemail: true, status: 'VOICEMAIL' },
    { hasVoicemail: false, status: 'NO_ANSWER' },
  ])(
    'should mark an unanswered call as $status',
    ({ hasVoicemail, status }) => {
      expect(
        buildTwentyCallFields({ ...CALL, answeredAt: null, hasVoicemail }),
      ).toMatchObject({ status });
    },
  );

  it('should name a call from a hidden number', () => {
    expect(buildTwentyCallFields({ ...CALL, externalNumber: null }).title).toBe(
      'Call with unknown number',
    );
  });
});
