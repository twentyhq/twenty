import { describe, expect, it } from 'vitest';

import { buildTwentyCallFields } from 'src/logic-functions/utils/build-twenty-call-fields.util';

const CALL: Parameters<typeof buildTwentyCallFields>[0]['call'] = {
  id: '812',
  direction: 'INBOUND',
  startedAt: '2020-03-23T21:16:39.000Z',
  answeredAt: '2020-03-23T21:16:45.000Z',
  endedAt: '2020-03-23T21:16:50.000Z',
  hasVoicemail: false,
  externalNumber: '+1 800-123-4567',
  externalName: null,
};

describe('buildTwentyCallFields', () => {
  it('should describe an answered call', () => {
    expect(buildTwentyCallFields({ call: CALL, personName: null })).toEqual({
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
        buildTwentyCallFields({
          call: { ...CALL, answeredAt: null, hasVoicemail },
          personName: null,
        }),
      ).toMatchObject({ status });
    },
  );

  it.each([
    {
      name: 'the person in Twenty',
      call: { externalName: 'Gary (mobile)' },
      personName: 'Gary Jennings',
      title: 'Call with Gary Jennings',
    },
    {
      name: 'the Aircall contact',
      call: { externalName: 'Gary (mobile)' },
      personName: null,
      title: 'Call with Gary (mobile)',
    },
    {
      name: 'nothing when the number is hidden',
      call: { externalNumber: null },
      personName: null,
      title: 'Call with unknown number',
    },
  ])('should name the call after $name', ({ call, personName, title }) => {
    expect(
      buildTwentyCallFields({ call: { ...CALL, ...call }, personName }).title,
    ).toBe(title);
  });
});
