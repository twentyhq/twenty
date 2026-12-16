import { defineLogicFunction } from 'twenty-sdk/define';

import { ALLO_DISCONNECT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { AlloWebhookRegistrationService } from 'src/logic-functions/services/allo-webhook-registration.service';
import { type AlloConnectionHookPayload } from 'src/logic-functions/types/allo-connection-hook-payload.type';

export const alloDisconnectHandler = ({
  connectedAccountId,
}: Pick<AlloConnectionHookPayload, 'connectedAccountId'>): Promise<void> =>
  new AlloWebhookRegistrationService(connectedAccountId).disconnectOrThrow();

export default defineLogicFunction({
  universalIdentifier: ALLO_DISCONNECT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-disconnect',
  description:
    'Deletes the Allo webhook of a disconnected or removed Allo connection and forgets its signing secret.',
  timeoutSeconds: 20,
  handler: alloDisconnectHandler,
});
