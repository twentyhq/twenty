import {
  defineLogicFunction,
  type ObjectRecordUpdateEvent,
} from 'twenty-sdk/define';
import { type DatabaseEventBatchPayload } from 'twenty-sdk/logic-function';

import { BATCH_HANDLER_TIMEOUT_SECONDS } from 'src/constants/batch-handler-timeout-seconds';
import {
  APPLY_MESSAGE_INTERACTIONS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  EMAIL_INTERACTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import {
  collectMessageParticipantLinks,
  type MessageParticipantEventRecord,
} from 'src/utils/apply-message-interactions';
import { enqueueInteractionJob } from 'src/utils/enqueue-interaction-job';

const handler = async (
  batch: DatabaseEventBatchPayload<
    ObjectRecordUpdateEvent<MessageParticipantEventRecord>
  >,
): Promise<void> => {
  console.log('on-email-interaction started', { eventCount: batch.events.length });

  await enqueueInteractionJob({
    logicFunctionUniversalIdentifier:
      APPLY_MESSAGE_INTERACTIONS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
    links: collectMessageParticipantLinks(batch.events),
  });
};

export default defineLogicFunction({
  universalIdentifier: EMAIL_INTERACTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'on-email-interaction',
  description:
    "Enqueues a paced update of a person's last-contacted fields, and of the last contact on their company and opportunities, when a message participant (email, LinkedIn, WhatsApp...) is linked to them.",
  timeoutSeconds: BATCH_HANDLER_TIMEOUT_SECONDS,
  databaseEventTriggerSettings: {
    eventName: 'messageParticipant.updated',
    updatedFields: ['personId'],
    batchMode: true,
  },
  handler,
});
