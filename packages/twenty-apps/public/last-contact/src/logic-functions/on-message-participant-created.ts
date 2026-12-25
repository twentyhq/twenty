import {
  defineLogicFunction,
  type ObjectRecordCreateEvent,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';
import { type DatabaseEventBatchPayload } from 'twenty-sdk/logic-function';

import { BATCH_HANDLER_TIMEOUT_SECONDS } from 'src/constants/batch-handler-timeout-seconds';
import { MESSAGE_PARTICIPANT_CREATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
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
    kind: 'message',
    links: collectMessageParticipantLinks(batch.events),
  });
};

const MESSAGE_PARTICIPANT =
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageParticipant;

export default defineLogicFunction({
  universalIdentifier:
    MESSAGE_PARTICIPANT_CREATED_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'on-message-participant-created',
  description:
    "Enqueues a paced update of a person's last-contacted fields, and of the last contact on their company and opportunities, when a message participant is created already linked to them.",
  timeoutSeconds: BATCH_HANDLER_TIMEOUT_SECONDS,
  eventTriggerSettings: {
    on: 'recordEvent',
    objectUniversalIdentifier: MESSAGE_PARTICIPANT.universalIdentifier,
    action: 'created',
    batchMode: true,
  },
  handler,
});
