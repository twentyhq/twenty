import { defineLogicFunction } from 'twenty-sdk/define';
import { CoreApiClient } from 'twenty-client-sdk/core';

import { BATCH_HANDLER_TIMEOUT_SECONDS } from 'src/constants/batch-handler-timeout-seconds';
import { APPLY_MESSAGE_INTERACTIONS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  applyMessageInteractions,
  type MessageParticipantLink,
} from 'src/utils/apply-message-interactions';

const handler = async ({
  links,
}: {
  links: MessageParticipantLink[];
}): Promise<void> => {
  console.log('apply-message-interactions started', {
    linkCount: links.length,
  });

  await applyMessageInteractions(new CoreApiClient(), links);
};

export default defineLogicFunction({
  universalIdentifier:
    APPLY_MESSAGE_INTERACTIONS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'apply-message-interactions',
  description:
    "Updates people's last-contacted fields, and the last contact on their companies and opportunities, for one batch of message participants. Enqueued with a limiter when participants are created or linked to a person.",
  timeoutSeconds: BATCH_HANDLER_TIMEOUT_SECONDS,
  handler,
});
