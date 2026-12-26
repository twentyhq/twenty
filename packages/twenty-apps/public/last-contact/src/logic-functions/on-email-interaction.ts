import {
  defineLogicFunction,
  type ObjectRecordUpdateEvent,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';
import { type DatabaseEventBatchPayload } from 'twenty-sdk/logic-function';

import { BATCH_HANDLER_TIMEOUT_SECONDS } from 'src/constants/batch-handler-timeout-seconds';
import { EMAIL_INTERACTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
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
  console.log('on-email-interaction started', {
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
  universalIdentifier: EMAIL_INTERACTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'on-email-interaction',
  description:
    "Enqueues a paced update of a person's last-contacted fields, and of the last contact on their company and opportunities, when a message participant (email, LinkedIn, WhatsApp...) is linked to them.",
  timeoutSeconds: BATCH_HANDLER_TIMEOUT_SECONDS,
  eventTriggerSettings: {
    on: 'recordEvent',
    objectUniversalIdentifier: MESSAGE_PARTICIPANT.universalIdentifier,
    action: 'updated',
    watchedFieldUniversalIdentifiers: [
      MESSAGE_PARTICIPANT.fields.person.universalIdentifier,
    ],
    batchMode: true,
  },
  handler,
});
