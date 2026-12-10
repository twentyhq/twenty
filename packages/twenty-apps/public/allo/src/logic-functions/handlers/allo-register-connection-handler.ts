import { isNonEmptyString } from '@sniptt/guards';
import { type LogicFunctionJobFailure } from 'twenty-sdk/logic-function';

import { AlloWebhookRegistrationService } from 'src/logic-functions/services/allo-webhook-registration.service';
import { type AlloConnectionHookPayload } from 'src/logic-functions/types/allo-connection-hook-payload.type';

export const alloRegisterConnectionHandler = async ({
  connectedAccountId,
}: AlloConnectionHookPayload): Promise<{ webhookId: string }> => {
  if (!isNonEmptyString(connectedAccountId)) {
    throw new Error(
      'Allo connection registration requires a connectedAccountId',
    );
  }

  return new AlloWebhookRegistrationService(
    connectedAccountId,
  ).registerOrThrow();
};

export const alloRegisterConnectionFailureHandler = async ({
  payload: { connectedAccountId },
}: LogicFunctionJobFailure<AlloConnectionHookPayload>): Promise<void> => {
  if (!isNonEmptyString(connectedAccountId)) {
    return;
  }

  await new AlloWebhookRegistrationService(
    connectedAccountId,
  ).recordFailureOrThrow();
};
