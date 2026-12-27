import { type CallRecordingCharge } from 'src/logic-functions/domain/compute-call-recording-charge.util';

export const applyFreeMinutesToCallRecordingCharge = ({
  charge,
  freeMinutes,
}: {
  charge: Pick<CallRecordingCharge, 'creditsUsedMicro' | 'quantityMinutes'>;
  freeMinutes: number;
}): CallRecordingCharge => ({
  quantityMinutes: charge.quantityMinutes,
  creditsUsedMicro: Math.round(
    (charge.creditsUsedMicro * (charge.quantityMinutes - freeMinutes)) /
      charge.quantityMinutes,
  ),
});
