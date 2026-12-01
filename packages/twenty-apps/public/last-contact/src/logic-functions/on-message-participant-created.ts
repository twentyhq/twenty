import {
  defineLogicFunction,
  type ObjectRecordCreateEvent,
} from 'twenty-sdk/define';
import { type DatabaseEventBatchPayload } from 'twenty-sdk/logic-function';

import { BATCH_HANDLER_TIMEOUT_SECONDS } from 'src/constants/batch-handler-timeout-seconds';
import {
  APPLY_MESSAGE_INTERACTIONS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  MESSAGE_PARTICIPANT_CREATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import {
  collectMessageParticipantLinks,
  type MessageParticipantEventRecord,
} from 'src/utils/apply-message-interactions';
import { enqueueInteractionJob } from 'src/utils/enqueue-interaction-job';

// App channels create participants already linked to a person, so no personId update fires
const handler = async (
  batch: DatabaseEventBatchPayload<
    ObjectRecordCreateEvent<MessageParticipantEventRecord>
  >,
): Promise<void> => {
  console.log('on-message-participant-created started', {
    eventCount: batch.events.length,
  });

  await enqueueInteractionJob({
    logicFunctionUniversalIdentifier:
      APPLY_MESSAGE_INTERACTIONS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
    links: collectMessageParticipantLinks(batch.events),
  });
};

export default defineLogicFunction({
  universalIdentifier:
    MESSAGE_PARTICIPANT_CREATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'on-message-participant-created',
  description:
    "Enqueues a paced update of a person's last-contacted fields, and of the last contact on their company and opportunities, when a message participant is created already linked to them.",
  timeoutSeconds: BATCH_HANDLER_TIMEOUT_SECONDS,
  databaseEventTriggerSettings: {
    eventName: 'messageParticipant.created',
    batchMode: true,
  },
  handler,
});
