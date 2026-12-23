import { isDefined } from 'twenty-sdk/utils';
import {
  type IngestMessage,
  type IngestMessageParticipant,
} from 'twenty-sdk/logic-function';

import { type MessengerCounterpart } from 'src/logic-functions/types/messenger-counterpart.type';
import { buildMessengerParticipant } from 'src/logic-functions/utils/build-messenger-participant.util';
import { hasMessengerMessageContent } from 'src/logic-functions/utils/has-messenger-message-content.util';
import { toMessengerCounterparts } from 'src/logic-functions/utils/to-messenger-counterparts.util';
import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';

const buildMessengerMessageParticipants = ({
  message,
  channelHandle,
  counterparts,
}: {
  message: UnipileMessage;
  channelHandle: string;
  counterparts: MessengerCounterpart[];
}): IngestMessageParticipant[] | null => {
  if (message.is_sender) {
    return [
      { role: 'FROM', handle: channelHandle },
      ...counterparts.map((counterpart) =>
        buildMessengerParticipant({ role: 'TO', counterpart }),
      ),
    ];
  }

  const sender =
    counterparts.find(({ user }) => user.id === message.sender_id) ??
    toMessengerCounterparts([
      message.sender ?? { id: message.sender_id, display_name: '' },
    ])[0];

  if (!isDefined(sender)) {
    return null;
  }

  return [
    buildMessengerParticipant({ role: 'FROM', counterpart: sender }),
    { role: 'TO', handle: channelHandle },
    ...counterparts
      .filter(({ handle }) => handle !== sender.handle)
      .map((counterpart) =>
        buildMessengerParticipant({ role: 'TO', counterpart }),
      ),
  ];
};

export const mapUnipileMessageToIngestMessage = ({
  message,
  channelHandle,
  counterparts,
}: {
  message: UnipileMessage;
  channelHandle: string;
  counterparts: MessengerCounterpart[];
}): IngestMessage | null => {
  if (!hasMessengerMessageContent(message)) {
    return null;
  }

  const participants = buildMessengerMessageParticipants({
    message,
    channelHandle,
    counterparts,
  });

  if (!isDefined(participants)) {
    return null;
  }

  return {
    externalId: message.id,
    threadExternalId: message.chat_id,
    text: message.text ?? '',
    receivedAt: new Date(message.timestamp),
    ...(message.is_edited ? { isEdited: true } : {}),
    participants,
  };
};
