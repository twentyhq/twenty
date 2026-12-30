import { defineUninstallLogicFunction } from 'twenty-sdk/define';
import { listConnections } from 'twenty-sdk/logic-function';

import { AIRCALL_CONNECTION_PROVIDER_NAME } from 'src/constants/aircall-connection-provider-name.constant';
import { AIRCALL_UNINSTALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { AircallWebhookRegistrationService } from 'src/logic-functions/services/aircall-webhook-registration.service';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

export const aircallUninstallHandler = async (): Promise<void> => {
  const connections = await listConnections({
    providerName: AIRCALL_CONNECTION_PROVIDER_NAME,
  });

  for (const { id } of connections) {
    // Uninstall runs once, so a connection that cannot be cleaned up must not stop the others
    await new AircallWebhookRegistrationService(id)
      .disconnectOrThrow()
      .catch((error: unknown) => {
        console.error(
          `[aircall] Could not clean up Aircall connection ${id}: ${toErrorMessage(error)}`,
        );
      });
  }
};

export default defineUninstallLogicFunction({
  universalIdentifier: AIRCALL_UNINSTALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'aircall-uninstall',
  description:
    'Deletes the Aircall webhook of every Aircall connection when the app is uninstalled.',
  timeoutSeconds: 60,
  handler: aircallUninstallHandler,
});
