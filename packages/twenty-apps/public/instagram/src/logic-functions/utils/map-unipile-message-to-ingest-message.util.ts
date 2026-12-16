import { isDefined } from 'twenty-sdk/utils';
import {
  type IngestMessage,
  type IngestMessageParticipant,
} from 'twenty-sdk/logic-function';

import { type InstagramCounterpart } from 'src/logic-functions/types/instagram-counterpart.type';
import { buildInstagramParticipant } from 'src/logic-functions/utils/build-instagram-participant.util';
import { toInstagramCounterparts } from 'src/logic-functions/utils/to-instagram-counterparts.util';
import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';

const buildInstagramMessageParticipants = ({
  message,
  channelHandle,
  counterparts,
}: {
  message: UnipileMessage;
  channelHandle: string;
  counterparts: InstagramCounterpart[];
}): IngestMessageParticipant[] | null => {
  if (message.is_sender) {
    return [
      { role: 'FROM', handle: channelHandle },
      ...counterparts.map((counterpart) =>
        buildInstagramParticipant({ role: 'TO', counterpart }),
      ),
    ];
  }

  const sender =
    counterparts.find(({ user }) => user.id === message.sender_id) ??
    toInstagramCounterparts([
      message.sender ?? { id: message.sender_id, display_name: '' },
    ])[0];

  if (!isDefined(sender)) {
    return null;
  }

  return [
    buildInstagramParticipant({ role: 'FROM', counterpart: sender }),
    { role: 'TO', handle: channelHandle },
    ...counterparts
      .filter(({ handle }) => handle !== sender.handle)
      .map((counterpart) =>
        buildInstagramParticipant({ role: 'TO', counterpart }),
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
  counterparts: InstagramCounterpart[];
}): IngestMessage | null => {
  if (message.is_event || message.is_deleted) {
    return null;
  }

  const participants = buildInstagramMessageParticipants({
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
    ...(message.is_edited === true ? { isEdited: true } : {}),
    participants,
  };
};
