import { defineLogicFunction } from 'twenty-sdk/define';
import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';

import { ALLO_REGISTER_CONNECTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { AlloWebhookRegistrationService } from 'src/logic-functions/services/allo-webhook-registration.service';
import { type AlloConnectionHookPayload } from 'src/logic-functions/types/allo-connection-hook-payload.type';
import { startAlloBackfillOnceOrThrow } from 'src/logic-functions/utils/start-allo-backfill-once-or-throw.util';
import { startAlloPeopleSyncOrThrow } from 'src/logic-functions/utils/start-allo-people-sync-or-throw.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';
import { resolveAlloSettings } from 'src/utils/resolve-allo-settings.util';

export const alloRegisterConnectionHandler = async ({
  connectedAccountId,
}: Pick<AlloConnectionHookPayload, 'connectedAccountId'>): Promise<void> => {
  await new AlloWebhookRegistrationService(
    connectedAccountId,
  ).registerOrThrow();
  await startAlloBackfillOnceOrThrow({
    connectedAccountId,
    now: Date.now(),
  }).catch((error: unknown) => {
    throw new RetryableLogicFunctionError(
      `[allo] Starting the import of past calls failed: ${toErrorMessage(error)}`,
    );
  });

  if (!resolveAlloSettings(process.env).isContactSyncEnabled) {
    return;
  }

  await startAlloPeopleSyncOrThrow(connectedAccountId);
};

export default defineLogicFunction({
  universalIdentifier:
    ALLO_REGISTER_CONNECTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-register-connection',
  description:
    'Registers the Allo webhook that sends call.completed to Twenty for a new or reconnected Allo connection, stores its signing secret, starts importing the calls made before it, and, when Contact sync to Allo is on, starts saving the people already in Twenty as Allo contacts.',
  timeoutSeconds: 60,
  handler: alloRegisterConnectionHandler,
});
