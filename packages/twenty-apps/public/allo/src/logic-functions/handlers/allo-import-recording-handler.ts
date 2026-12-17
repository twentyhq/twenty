import { isNonEmptyString } from '@sniptt/guards';
import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';

import {
  AlloCallRecordingSyncService,
  type AlloRecordingAudioImportOutcome,
} from 'src/logic-functions/services/allo-call-recording-sync.service';
import { AlloWebhookRegistrationService } from 'src/logic-functions/services/allo-webhook-registration.service';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

type AlloImportRecordingResult =
  | { success: true; audioOutcome: AlloRecordingAudioImportOutcome }
  | { success: false; error: string };

export const alloImportRecordingHandler = async ({
  connectedAccountId,
  alloCallId,
  recordingDownloadUrl,
}: {
  connectedAccountId?: unknown;
  alloCallId?: unknown;
  recordingDownloadUrl?: unknown;
}): Promise<AlloImportRecordingResult> => {
  if (
    !isNonEmptyString(connectedAccountId) ||
    !isNonEmptyString(alloCallId) ||
    !(isNonEmptyString(recordingDownloadUrl) || recordingDownloadUrl === null)
  ) {
    return { success: false, error: 'Invalid Allo recording import job' };
  }

  try {
    const audioOutcome =
      await new AlloCallRecordingSyncService().importAudioOrThrow({
        alloCallId,
        recordingDownloadUrl,
        findRecordingDownloadUrlOrThrow: async () =>
          (
            await new AlloWebhookRegistrationService(
              connectedAccountId,
            ).getAlloApiServiceOrThrow()
          ).findRecordingDownloadUrlOrThrow(alloCallId),
      });

    return { success: true, audioOutcome };
  } catch (error) {
    throw new RetryableLogicFunctionError(
      `[allo] Could not import the recording of Allo call ${alloCallId}: ${toErrorMessage(error)}`,
    );
  }
};
