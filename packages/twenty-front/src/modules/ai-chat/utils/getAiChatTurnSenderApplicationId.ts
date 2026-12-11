import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

export const getAiChatTurnSenderApplicationId = ({
  messages,
  turnId,
}: {
  messages: ExtendedUIMessage[];
  turnId: string | null | undefined;
}): string | null => {
  if (!isDefined(turnId)) {
    return null;
  }

  const turnPromptMessage = messages.find(
    (message) => message.role === 'user' && message.metadata?.turnId === turnId,
  );

  return turnPromptMessage?.metadata?.senderApplicationId ?? null;
};
