import { defineLogicFunction } from 'twenty-sdk/define';

import { AIRCALL_DISCONNECT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { AircallWebhookRegistrationService } from 'src/logic-functions/services/aircall-webhook-registration.service';
import { type AircallConnectionHookPayload } from 'src/logic-functions/types/aircall-connection-hook-payload.type';

export const aircallDisconnectHandler = ({
  connectedAccountId,
}: AircallConnectionHookPayload): Promise<void> =>
  new AircallWebhookRegistrationService(connectedAccountId).disconnectOrThrow();

export default defineLogicFunction({
  universalIdentifier: AIRCALL_DISCONNECT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'aircall-disconnect',
  description:
    'Deletes the Aircall webhook of a disconnected or removed Aircall connection.',
  timeoutSeconds: 20,
  handler: aircallDisconnectHandler,
});
