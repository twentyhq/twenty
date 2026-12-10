import { listConnections } from 'twenty-sdk/logic-function';

import { AlloWebhookRegistrationService } from 'src/logic-functions/services/allo-webhook-registration.service';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

// Twenty drops the connections with the app, so this is the last run that can reach Allo
export const alloUninstallHandler = async (): Promise<{
  deletedWebhookCount: number;
  failedConnectionCount: number;
}> => {
  const deletedWebhookCounts: (number | null)[] = [];

  for (const connection of await listConnections()) {
    deletedWebhookCounts.push(
      await new AlloWebhookRegistrationService(connection.id)
        .removeOnUninstallOrThrow(connection.accessToken)
        .catch((error: unknown) => {
          console.error(
            `[allo] could not clean up connection ${connection.id}: ${toErrorMessage(error)}`,
          );

          return null;
        }),
    );
  }

  return {
    deletedWebhookCount: deletedWebhookCounts.reduce<number>(
      (total, count) => total + (count ?? 0),
      0,
    ),
    failedConnectionCount: deletedWebhookCounts.filter(
      (count) => count === null,
    ).length,
  };
};
