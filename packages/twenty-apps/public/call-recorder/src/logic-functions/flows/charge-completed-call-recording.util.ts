import { isUndefined } from '@sniptt/guards';
import { chargeCredits } from 'twenty-sdk/billing';

import { CALL_RECORDING_BILLABLE_OPERATION_NAME } from 'src/constants/call-recording-billable-operation-name';
import { consumeFreeCallRecordingMinutes } from 'src/logic-functions/data/consume-free-call-recording-minutes.util';
import { applyFreeMinutesToCallRecordingCharge } from 'src/logic-functions/domain/apply-free-minutes-to-call-recording-charge.util';
import { computeCallRecordingCharge } from 'src/logic-functions/domain/compute-call-recording-charge.util';

export const chargeCompletedCallRecording = async ({
  callRecordingId,
  startedAt,
  endedAt,
}: {
  callRecordingId: string;
  startedAt: string | undefined;
  endedAt: string | undefined;
}): Promise<void> => {
  const charge = computeCallRecordingCharge({ startedAt, endedAt });

  if (isUndefined(charge)) {
    console.warn(
      `[call-recorder] call recording ${callRecordingId} completed without usable recording timestamps; it will not be billed`,
    );

    return;
  }

  const freeMinutes = await consumeFreeCallRecordingMinutes(
    charge.quantityMinutes,
  ).catch((error: unknown) => {
    console.error(
      `[call-recorder] could not apply free minutes to call recording ${callRecordingId}; billing all of it: ${error instanceof Error ? error.message : String(error)}`,
    );

    return 0;
  });

  const { creditsUsedMicro, quantityMinutes } =
    applyFreeMinutesToCallRecordingCharge({ charge, freeMinutes });

  await chargeCredits({
    operation: CALL_RECORDING_BILLABLE_OPERATION_NAME,
    creditsUsedMicro,
    quantity: quantityMinutes,
  });
};
