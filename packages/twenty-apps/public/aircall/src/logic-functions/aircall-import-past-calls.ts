import { isNonEmptyArray } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { AIRCALL_IMPORT_PAST_CALLS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { AircallCallInsightsService } from 'src/logic-functions/services/aircall-call-insights.service';
import { AircallWebhookRegistrationService } from 'src/logic-functions/services/aircall-webhook-registration.service';
import { type AircallCall } from 'src/logic-functions/types/aircall-call.type';
import { type AircallPastCallsPage } from 'src/logic-functions/types/aircall-past-calls-page.type';
import { enqueueAircallPastCallsPageOrThrow } from 'src/logic-functions/utils/enqueue-aircall-past-calls-page-or-throw.util';
import { saveAircallCallAndQueueAudioOrThrow } from 'src/logic-functions/utils/save-aircall-call-and-queue-audio-or-throw.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

type AircallImportPastCallsResult = {
  importedCallCount: number;
  hasNextPage: boolean;
};

const listCallsAndQueueNextPageOrThrow = async (
  pastCallsPage: AircallPastCallsPage,
): Promise<{ calls: AircallCall[]; hasNextPage: boolean }> => {
  const aircallApiService = await new AircallWebhookRegistrationService(
    pastCallsPage.connectedAccountId,
  ).getAircallApiServiceOrThrow();
  const { calls, hasNextPage } =
    await aircallApiService.listCallsNewestFirstOrThrow(pastCallsPage);

  // Queued before saving, so a call that keeps failing doesn't end the import
  if (hasNextPage) {
    await enqueueAircallPastCallsPageOrThrow({
      ...pastCallsPage,
      page: pastCallsPage.page + 1,
    });
  }

  return { calls, hasNextPage };
};

export const aircallImportPastCallsHandler = async (
  pastCallsPage: AircallPastCallsPage,
): Promise<AircallImportPastCallsResult> => {
  const { connectedAccountId, toUnixSeconds, page } = pastCallsPage;
  const { calls, hasNextPage } = await listCallsAndQueueNextPageOrThrow(
    pastCallsPage,
  ).catch((error: unknown) => {
    throw new RetryableLogicFunctionError(
      `[aircall] Could not read page ${page} of the past calls of Aircall connection ${connectedAccountId}: ${toErrorMessage(error)}`,
    );
  });
  // The webhook brings a call that is still going on once it ends
  const endedCalls = calls.filter(({ endedAt }) => isDefined(endedAt));
  const callInsightsService = new AircallCallInsightsService(
    connectedAccountId,
  );
  const failures: string[] = [];

  for (const call of endedCalls) {
    try {
      const outcome = await saveAircallCallAndQueueAudioOrThrow({
        call,
        connectedAccountId,
        shouldUpdateExistingCall: false,
        canCreatePerson: false,
        // Twenty keeps a failed job for 7 days and ignores its id until then, so each import uses its own
        audioJobId: `aircall-recording-${call.id}-${toUnixSeconds}`,
      });

      // Aircall only transcribes and summarizes calls that have audio
      if (outcome === 'SAVED' && (call.hasRecording || call.hasVoicemail)) {
        await callInsightsService.saveMissingInsightsOrThrow(call.id);
      }
    } catch (error) {
      failures.push(`${call.id}: ${toErrorMessage(error)}`);
    }
  }

  if (isNonEmptyArray(failures)) {
    throw new RetryableLogicFunctionError(
      `[aircall] Could not import past Aircall calls ${failures.join('; ')}`,
    );
  }

  return { importedCallCount: endedCalls.length, hasNextPage };
};

export default defineLogicFunction({
  universalIdentifier:
    AIRCALL_IMPORT_PAST_CALLS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'aircall-import-past-calls',
  description:
    'Saves one page of the calls made before Aircall was connected, then queues the next page.',
  timeoutSeconds: 300,
  retryLimit: 3,
  handler: aircallImportPastCallsHandler,
});
