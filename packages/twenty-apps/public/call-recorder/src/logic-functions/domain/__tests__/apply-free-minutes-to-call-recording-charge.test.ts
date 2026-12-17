import { describe, expect, it } from 'vitest';

import { applyFreeMinutesToCallRecordingCharge } from 'src/logic-functions/domain/apply-free-minutes-to-call-recording-charge.util';

const CHARGE = { creditsUsedMicro: 500_000, quantityMinutes: 30 };

describe('applyFreeMinutesToCallRecordingCharge', () => {
  it('keeps the full price without free minutes', () => {
    expect(
      applyFreeMinutesToCallRecordingCharge({ charge: CHARGE, freeMinutes: 0 }),
    ).toEqual(CHARGE);
  });

  it('charges only the paid minutes and keeps the recorded quantity', () => {
    expect(
      applyFreeMinutesToCallRecordingCharge({
        charge: CHARGE,
        freeMinutes: 10,
      }),
    ).toEqual({ creditsUsedMicro: 333_333, quantityMinutes: 30 });
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY])(
    'keeps the full price when free minutes are %s',
    (freeMinutes) => {
      expect(
        applyFreeMinutesToCallRecordingCharge({ charge: CHARGE, freeMinutes }),
      ).toEqual(CHARGE);
    },
  );

  it('charges nothing when free minutes cover the recording', () => {
    expect(
      applyFreeMinutesToCallRecordingCharge({
        charge: CHARGE,
        freeMinutes: 30,
      }),
    ).toEqual({ creditsUsedMicro: 0, quantityMinutes: 30 });
  });
});
