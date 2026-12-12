import { defineUninstallLogicFunction } from 'twenty-sdk/define';
import { listConnections } from 'twenty-sdk/logic-function';

import { ALLO_CONNECTION_PROVIDER_NAME } from 'src/constants/allo-connection-provider-name.constant';
import { ALLO_UNINSTALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { AlloWebhookRegistrationService } from 'src/logic-functions/services/allo-webhook-registration.service';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

export const alloUninstallHandler = async (): Promise<void> => {
  const connections = await listConnections({
    providerName: ALLO_CONNECTION_PROVIDER_NAME,
  });

  for (const { id } of connections) {
    // Uninstall runs once, so a connection that cannot be cleaned up must not stop the others
    await new AlloWebhookRegistrationService(id)
      .disconnectOrThrow()
      .catch((error: unknown) => {
        console.error(
          `[allo] Could not clean up Allo connection ${id}: ${toErrorMessage(error)}`,
        );
      });
  }
};

export default defineUninstallLogicFunction({
  universalIdentifier: ALLO_UNINSTALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-uninstall',
  description:
    'Deletes the Allo webhook of every Allo connection when the app is uninstalled.',
  timeoutSeconds: 60,
  handler: alloUninstallHandler,
});
