import { defineLogicFunction } from 'twenty-sdk/define';

import { AIRCALL_SEND_CALLER_CARD_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { AircallWebhookRegistrationService } from 'src/logic-functions/services/aircall-webhook-registration.service';
import { type AircallCallerCardJob } from 'src/logic-functions/types/aircall-caller-card-job.type';

export const aircallSendCallerCardHandler = async ({
  connectedAccountId,
  aircallCallId,
  lines,
}: AircallCallerCardJob): Promise<void> => {
  const aircallApiService = await new AircallWebhookRegistrationService(
    connectedAccountId,
  ).getAircallApiServiceOrThrow();

  await aircallApiService.sendInsightCardOrThrow({
    callId: aircallCallId,
    lines,
  });
};

export default defineLogicFunction({
  universalIdentifier:
    AIRCALL_SEND_CALLER_CARD_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'aircall-send-caller-card',
  description: 'Shows who is on one starting call in Aircall.',
  timeoutSeconds: 20,
  // Aircall stacks cards, so sending again after an unclear answer could show the card twice
  retryLimit: 0,
  handler: aircallSendCallerCardHandler,
});
