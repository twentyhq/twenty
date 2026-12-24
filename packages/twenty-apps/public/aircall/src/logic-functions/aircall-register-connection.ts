import { defineLogicFunction } from 'twenty-sdk/define';
import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';

import { AIRCALL_REGISTER_CONNECTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { AircallWebhookRegistrationService } from 'src/logic-functions/services/aircall-webhook-registration.service';
import { type AircallConnectionHookPayload } from 'src/logic-functions/types/aircall-connection-hook-payload.type';
import { isAircallKeyRejectedError } from 'src/logic-functions/utils/is-aircall-key-rejected-error.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

export const aircallRegisterConnectionHandler = async ({
  connectedAccountId,
}: AircallConnectionHookPayload): Promise<void> => {
  const registrationService = new AircallWebhookRegistrationService(
    connectedAccountId,
  );

  try {
    await registrationService.registerOrThrow();
  } catch (error) {
    if (isAircallKeyRejectedError(error)) {
      await registrationService.reportRejectedKeyOrThrow();

      throw error;
    }

    throw new RetryableLogicFunctionError(
      `[aircall] Registering the webhook failed: ${toErrorMessage(error)}`,
    );
  }
};

export default defineLogicFunction({
  universalIdentifier:
    AIRCALL_REGISTER_CONNECTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'aircall-register-connection',
  description:
    'Registers the Aircall webhook that sends finished calls to Twenty for a new or reconnected Aircall connection.',
  timeoutSeconds: 60,
  handler: aircallRegisterConnectionHandler,
});
