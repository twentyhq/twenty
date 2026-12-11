import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

export const getAiChatTurnSenderApplicationId = ({
  messages,
  untilMessageId,
}: {
  messages: ExtendedUIMessage[];
  untilMessageId?: string;
}) => {
  const untilIndex = isDefined(untilMessageId)
    ? messages.findIndex((message) => message.id === untilMessageId)
    : messages.length - 1;

  return messages
    .slice(0, untilIndex + 1)
    .findLast(
      (message) => message.role === 'user' && message.status !== 'queued',
    )?.metadata?.senderApplicationId;
};
