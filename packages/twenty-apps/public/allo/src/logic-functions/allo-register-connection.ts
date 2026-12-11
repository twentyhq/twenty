import { defineLogicFunction } from 'twenty-sdk/define';

import { ALLO_REGISTER_CONNECTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { AlloWebhookRegistrationService } from 'src/logic-functions/services/allo-webhook-registration.service';
import { type AlloConnectionHookPayload } from 'src/logic-functions/types/allo-connection-hook-payload.type';

export const alloRegisterConnectionHandler = ({
  connectedAccountId,
}: Pick<AlloConnectionHookPayload, 'connectedAccountId'>): Promise<void> =>
  new AlloWebhookRegistrationService(connectedAccountId).registerOrThrow();

export default defineLogicFunction({
  universalIdentifier:
    ALLO_REGISTER_CONNECTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-register-connection',
  description:
    'Registers the Allo webhook that sends call.completed to Twenty for a new or reconnected Allo connection, and stores its signing secret.',
  timeoutSeconds: 60,
  handler: alloRegisterConnectionHandler,
});
