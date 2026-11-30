import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

// The live reply is saved under the same id while it streams, so it replaces its saved copy
export const getDisplayedMessages = ({
  savedMessages,
  pendingUserMessage,
  liveMessage,
}: {
  savedMessages: ExtendedUIMessage[];
  pendingUserMessage: ExtendedUIMessage | null;
  liveMessage: ExtendedUIMessage | null;
}): ExtendedUIMessage[] => {
  const savedIds = new Set(savedMessages.map(({ id }) => id));

  const visibleSavedMessages = !isDefined(liveMessage)
    ? savedMessages
    : savedMessages.filter(({ id }) => id !== liveMessage.id);

  return [
    ...visibleSavedMessages,
    ...(isDefined(pendingUserMessage) && !savedIds.has(pendingUserMessage.id)
      ? [pendingUserMessage]
      : []),
    ...(isDefined(liveMessage) ? [liveMessage] : []),
  ];
};
