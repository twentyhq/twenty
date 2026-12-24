import { defineLogicFunction } from 'twenty-sdk/define';
import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';

import { AIRCALL_IMPORT_RECORDING_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  AircallCallRecordingService,
  type AircallCallRecordingOutcome,
} from 'src/logic-functions/services/aircall-call-recording.service';
import { type AircallRecordingImportJob } from 'src/logic-functions/types/aircall-recording-import-job.type';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

export const aircallImportRecordingHandler = async ({
  connectedAccountId,
  aircallCallId,
}: AircallRecordingImportJob): Promise<{
  outcome: AircallCallRecordingOutcome;
}> => ({
  outcome: await new AircallCallRecordingService(connectedAccountId)
    .importAudioOrThrow(aircallCallId)
    .catch((error: unknown) => {
      throw new RetryableLogicFunctionError(
        `[aircall] Could not import the recording of Aircall call ${aircallCallId}: ${toErrorMessage(error)}`,
      );
    }),
});

export default defineLogicFunction({
  universalIdentifier:
    AIRCALL_IMPORT_RECORDING_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'aircall-import-recording',
  description:
    'Copies the recording or voicemail of one Aircall call to a Call Recording in Twenty.',
  timeoutSeconds: 900,
  retryLimit: 3,
  handler: aircallImportRecordingHandler,
});
