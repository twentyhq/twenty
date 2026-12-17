import { describe, expect, it } from 'vitest';

import { computeAvailableFreeCallRecordingMinutes } from 'src/logic-functions/domain/compute-available-free-call-recording-minutes.util';

describe('computeAvailableFreeCallRecordingMinutes', () => {
  it('covers the whole recording while free minutes remain', () => {
    expect(
      computeAvailableFreeCallRecordingMinutes({
        minutes: 30,
        freeMinutes: 300,
        usedMinutes: 100,
      }),
    ).toBe(30);
  });

  it('covers only what is left of the free minutes', () => {
    expect(
      computeAvailableFreeCallRecordingMinutes({
        minutes: 30,
        freeMinutes: 300,
        usedMinutes: 290,
      }),
    ).toBe(10);
  });

  it.each([300, 340])(
    'covers nothing once %i of 300 free minutes are used',
    (usedMinutes) => {
      expect(
        computeAvailableFreeCallRecordingMinutes({
          minutes: 30,
          freeMinutes: 300,
          usedMinutes,
        }),
      ).toBe(0);
    },
  );
});
