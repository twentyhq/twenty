import { defineLogicFunction } from 'twenty-sdk/define';
import { CoreApiClient } from 'twenty-client-sdk/core';

import { BATCH_HANDLER_TIMEOUT_SECONDS } from 'src/constants/batch-handler-timeout-seconds';
import { APPLY_INTERACTIONS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { applyMeetingInteractions } from 'src/utils/apply-meeting-interactions';
import { applyMessageInteractions } from 'src/utils/apply-message-interactions';
import { type InteractionJobPayload } from 'src/utils/enqueue-interaction-job';
import { scheduleMeetings } from 'src/utils/schedule-meetings';

const handler = async (payload: InteractionJobPayload): Promise<void> => {
  console.log('apply-interactions started', {
    kind: payload.kind,
    linkCount: payload.links.length,
  });

  const client = new CoreApiClient();

  if (payload.kind === 'message') {
    await applyMessageInteractions(client, payload.links);

    return;
  }

  await scheduleMeetings(await applyMeetingInteractions(client, payload.links));
};

export default defineLogicFunction({
  universalIdentifier: APPLY_INTERACTIONS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'apply-interactions',
  description:
    "Updates people's last-contacted fields, and the last contact on their companies and opportunities, for one batch of message or calendar event participants, and schedules the meetings that have not started yet. Enqueued with a limiter when participants are created or linked to a person.",
  timeoutSeconds: BATCH_HANDLER_TIMEOUT_SECONDS,
  handler,
});
