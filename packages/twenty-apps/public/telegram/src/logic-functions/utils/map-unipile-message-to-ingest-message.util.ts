import { isDefined } from 'twenty-sdk/utils';
import {
  type IngestMessage,
  type IngestMessageParticipant,
} from 'twenty-sdk/logic-function';

import { type TelegramCounterpart } from 'src/logic-functions/types/telegram-counterpart.type';
import { buildTelegramParticipant } from 'src/logic-functions/utils/build-telegram-participant.util';
import { toTelegramCounterparts } from 'src/logic-functions/utils/to-telegram-counterparts.util';
import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';
import { parseUnipileTimestamp } from 'src/unipile/utils/parse-unipile-timestamp.util';

const buildTelegramMessageParticipants = ({
  message,
  channelHandle,
  counterparts,
}: {
  message: UnipileMessage;
  channelHandle: string;
  counterparts: TelegramCounterpart[];
}): IngestMessageParticipant[] | null => {
  if (message.is_sender) {
    return [
      { role: 'FROM', handle: channelHandle },
      ...counterparts.map((counterpart) =>
        buildTelegramParticipant({ role: 'TO', counterpart }),
      ),
    ];
  }

  const sender =
    counterparts.find(({ user }) => user.id === message.sender_id) ??
    toTelegramCounterparts([
      message.sender ?? { id: message.sender_id, display_name: '' },
    ])[0];

  if (!isDefined(sender)) {
    return null;
  }

  return [
    buildTelegramParticipant({ role: 'FROM', counterpart: sender }),
    { role: 'TO', handle: channelHandle },
    ...counterparts
      .filter(({ handle }) => handle !== sender.handle)
      .map((counterpart) =>
        buildTelegramParticipant({ role: 'TO', counterpart }),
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
  counterparts: TelegramCounterpart[];
}): IngestMessage | null => {
  if (message.is_event || message.is_deleted) {
    return null;
  }

  const participants = buildTelegramMessageParticipants({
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
    receivedAt: new Date(
      parseUnipileTimestamp(message.timestamp) ?? message.timestamp,
    ),
    ...(message.is_edited === true ? { isEdited: true } : {}),
    participants,
  };
};
