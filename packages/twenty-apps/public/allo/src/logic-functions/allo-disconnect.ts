import { randomUUID } from 'node:crypto';

import { defineLogicFunction } from 'twenty-sdk/define';

import { ALLO_FORGET_CONNECTION_START_DELAY_MILLISECONDS } from 'src/constants/allo-forget-connection.constant';
import { ALLO_DISCONNECT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { AlloWebhookRegistrationService } from 'src/logic-functions/services/allo-webhook-registration.service';
import { type AlloConnectionHookPayload } from 'src/logic-functions/types/allo-connection-hook-payload.type';
import { enqueueAlloForgetConnectionPageOrThrow } from 'src/logic-functions/utils/enqueue-allo-forget-connection-page-or-throw.util';

export const alloDisconnectHandler = async ({
  connectedAccountId,
}: Pick<AlloConnectionHookPayload, 'connectedAccountId'>): Promise<void> => {
  const [webhookRemoval, forgetting] = await Promise.allSettled([
    new AlloWebhookRegistrationService(connectedAccountId).disconnectOrThrow(),
    enqueueAlloForgetConnectionPageOrThrow({
      connectedAccountId,
      runId: randomUUID(),
      objectName: 'people',
      page: 1,
      delayMilliseconds: ALLO_FORGET_CONNECTION_START_DELAY_MILLISECONDS,
    }),
  ]);

  for (const outcome of [webhookRemoval, forgetting]) {
    if (outcome.status === 'rejected') {
      throw outcome.reason;
    }
  }
};

export default defineLogicFunction({
  universalIdentifier: ALLO_DISCONNECT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-disconnect',
  description:
    'Deletes the Allo webhook of a disconnected or removed Allo connection, forgets its signing secret, and queues the deletion of what it stored for people and companies.',
  timeoutSeconds: 20,
  handler: alloDisconnectHandler,
});
