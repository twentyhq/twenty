import { AlloWebhookRegistrationService } from 'src/logic-functions/services/allo-webhook-registration.service';
import { type AlloConnectionHookPayload } from 'src/logic-functions/types/allo-connection-hook-payload.type';

export const alloDisconnectHandler = ({
  connectedAccountId,
}: Pick<AlloConnectionHookPayload, 'connectedAccountId'>): Promise<void> =>
  new AlloWebhookRegistrationService(connectedAccountId).disconnectOrThrow();
