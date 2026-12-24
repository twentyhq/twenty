import { defineLogicFunction } from 'twenty-sdk/define';
import {
  AppConnectionAuthFailedError,
  kv,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { AIRCALL_SEND_CALLER_CARD_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type AircallApiService } from 'src/logic-functions/services/aircall-api.service';
import { AircallWebhookRegistrationService } from 'src/logic-functions/services/aircall-webhook-registration.service';
import { type AircallCallerCardJob } from 'src/logic-functions/types/aircall-caller-card-job.type';
import { AircallWebhookRegistrationError } from 'src/logic-functions/types/aircall-webhook-registration-error';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

type AircallSendCallerCardOutcome = 'CARD_SENT' | 'SKIPPED_ALREADY_ATTEMPTED';

const startOnlyAttemptOrThrow = async ({
  connectedAccountId,
  aircallCallId,
}: Pick<
  AircallCallerCardJob,
  'connectedAccountId' | 'aircallCallId'
>): Promise<AircallApiService | null> => {
  const attemptKey = `aircall-caller-card:${aircallCallId}`;
  const aircallApiService = await new AircallWebhookRegistrationService(
    connectedAccountId,
  ).getAircallApiServiceOrThrow();

  if (isDefined(await kv.get<boolean>(attemptKey))) {
    return null;
  }

  // Stored before the request: Aircall stacks cards, so an unclear answer must not lead to a second one
  await kv.set(attemptKey, true);

  return aircallApiService;
};

export const aircallSendCallerCardHandler = async ({
  connectedAccountId,
  aircallCallId,
  lines,
}: AircallCallerCardJob): Promise<{
  outcome: AircallSendCallerCardOutcome;
}> => {
  const aircallApiService = await startOnlyAttemptOrThrow({
    connectedAccountId,
    aircallCallId,
  }).catch((error: unknown) => {
    if (
      error instanceof AppConnectionAuthFailedError ||
      error instanceof AircallWebhookRegistrationError
    ) {
      throw error;
    }

    throw new RetryableLogicFunctionError(
      `[aircall] Could not start sending the caller card of Aircall call ${aircallCallId}: ${toErrorMessage(error)}`,
    );
  });

  if (!isDefined(aircallApiService)) {
    return { outcome: 'SKIPPED_ALREADY_ATTEMPTED' };
  }

  await aircallApiService.sendInsightCardOrThrow({
    callId: aircallCallId,
    lines,
  });

  return { outcome: 'CARD_SENT' };
};

export default defineLogicFunction({
  universalIdentifier:
    AIRCALL_SEND_CALLER_CARD_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'aircall-send-caller-card',
  description: 'Shows who is on one starting call in Aircall.',
  timeoutSeconds: 20,
  retryLimit: 3,
  handler: aircallSendCallerCardHandler,
});
