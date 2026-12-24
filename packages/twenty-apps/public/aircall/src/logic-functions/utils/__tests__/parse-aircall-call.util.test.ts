import { describe, expect, it } from 'vitest';

import { parseAircallCall } from 'src/logic-functions/utils/parse-aircall-call.util';

const CALL = {
  id: 812,
  direction: 'outbound',
  started_at: 1584998199,
  answered_at: 1584998205,
  ended_at: 1584998210,
  voicemail: null,
  raw_digits: '+1 800-123-4567',
};

describe('parseAircallCall', () => {
  it('should read an answered call', () => {
    expect(parseAircallCall(CALL)).toEqual({
      id: '812',
      direction: 'OUTBOUND',
      startedAt: '2020-03-23T21:16:39.000Z',
      answeredAt: '2020-03-23T21:16:45.000Z',
      endedAt: '2020-03-23T21:16:50.000Z',
      hasVoicemail: false,
      externalNumber: '+1 800-123-4567',
    });
  });

  it('should read an anonymous missed call with a voicemail', () => {
    expect(
      parseAircallCall({
        ...CALL,
        direction: 'inbound',
        answered_at: null,
        voicemail: 'https://assets.aircall.io/voicemail/812',
        raw_digits: 'anonymous',
      }),
    ).toMatchObject({
      direction: 'INBOUND',
      answeredAt: null,
      hasVoicemail: true,
      externalNumber: null,
    });
  });

  it.each([
    { name: 'nothing', value: undefined },
    { name: 'no id', value: { ...CALL, id: undefined } },
    {
      name: 'an id too large to be read exactly',
      value: { ...CALL, id: Number.MAX_SAFE_INTEGER + 1 },
    },
    { name: 'another direction', value: { ...CALL, direction: 'internal' } },
  ])('should refuse a call with $name', ({ value }) => {
    expect(parseAircallCall(value)).toBeNull();
  });
});
