import { type CallRecordingCharge } from 'src/logic-functions/domain/compute-call-recording-charge.util';

export const applyFreeMinutesToCallRecordingCharge = ({
  charge,
  freeMinutes,
}: {
  charge: CallRecordingCharge;
  freeMinutes: number;
}): CallRecordingCharge => {
  const appliedFreeMinutes = Number.isFinite(freeMinutes) ? freeMinutes : 0;

  return {
    quantityMinutes: charge.quantityMinutes,
    creditsUsedMicro: Math.round(
      (charge.creditsUsedMicro *
        (charge.quantityMinutes - appliedFreeMinutes)) /
        charge.quantityMinutes,
    ),
  };
};
