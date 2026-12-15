import { describe, expect, it } from 'vitest';

import { findAlloCallAnswer } from 'src/logic-functions/utils/find-allo-call-answer.util';

const CALL = { startDate: '2026-12-15T13:23:49.000Z', lengthInMinutes: 2 };

describe('findAlloCallAnswer', () => {
  it('should match an answer whose start is about a second before the call start', () => {
    const answer = {
      startedAt: '2026-12-15T13:23:47.910Z',
      answeredAt: '2026-12-15T13:23:55.000Z',
    };

    expect(findAlloCallAnswer({ answers: [answer], call: CALL })).toBe(answer);
  });

  it('should pick the answer whose start is closest when calls overlap', () => {
    const ownAnswer = {
      startedAt: '2026-12-15T13:23:48.000Z',
      answeredAt: '2026-12-15T13:23:52.000Z',
    };
    const redialAnswer = {
      startedAt: '2026-12-15T13:23:55.000Z',
      answeredAt: '2026-12-15T13:23:58.000Z',
    };

    expect(
      findAlloCallAnswer({ answers: [redialAnswer, ownAnswer], call: CALL }),
    ).toBe(ownAnswer);
  });

  it('should not give a missed call the answer of the next call between the same numbers', () => {
    expect(
      findAlloCallAnswer({
        answers: [
          {
            startedAt: '2026-12-15T13:24:30.000Z',
            answeredAt: '2026-12-15T13:24:36.000Z',
          },
        ],
        call: { ...CALL, lengthInMinutes: 0.5 },
      }),
    ).toBeNull();
  });

  it('should not match an answer that comes after the call ended', () => {
    expect(
      findAlloCallAnswer({
        answers: [
          {
            startedAt: '2026-12-15T13:23:49.000Z',
            answeredAt: '2026-12-15T13:26:00.000Z',
          },
        ],
        call: CALL,
      }),
    ).toBeNull();
  });

  it('should match nothing when the call has no start date', () => {
    expect(
      findAlloCallAnswer({
        answers: [
          {
            startedAt: '2026-12-15T13:23:49.000Z',
            answeredAt: '2026-12-15T13:23:55.000Z',
          },
        ],
        call: { ...CALL, startDate: null },
      }),
    ).toBeNull();
  });
});
