import { type LogicFunctionJobFailure } from 'twenty-sdk/logic-function';

import { AlloWebhookRegistrationService } from 'src/logic-functions/services/allo-webhook-registration.service';
import { type AlloConnectionHookPayload } from 'src/logic-functions/types/allo-connection-hook-payload.type';

export const alloRegisterConnectionHandler = ({
  connectedAccountId,
}: Pick<AlloConnectionHookPayload, 'connectedAccountId'>): Promise<void> =>
  new AlloWebhookRegistrationService(connectedAccountId).registerOrThrow();

export const alloRegisterConnectionFailureHandler = ({
  payload: { connectedAccountId },
}: LogicFunctionJobFailure<
  Pick<AlloConnectionHookPayload, 'connectedAccountId'>
>): Promise<void> =>
  new AlloWebhookRegistrationService(connectedAccountId).recordFailureOrThrow();
