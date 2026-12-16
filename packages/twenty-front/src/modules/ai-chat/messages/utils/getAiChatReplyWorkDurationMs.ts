import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { getAiChatMessageWorkDurationMs } from '@/ai-chat/messages/utils/getAiChatMessageWorkDurationMs';

export const getAiChatReplyWorkDurationMs = ({
  messages,
  isStreaming,
}: {
  messages: Pick<ExtendedUIMessage, 'metadata'>[];
  isStreaming: boolean;
}): number | null => {
  const durationsMs = messages
    .map((message, index) =>
      getAiChatMessageWorkDurationMs({
        metadata: message.metadata,
        isStreaming: isStreaming && index === messages.length - 1,
      }),
    )
    .filter(isDefined);

  if (!isNonEmptyArray(durationsMs)) {
    return null;
  }

  return durationsMs.reduce(
    (totalDurationMs, durationMs) => totalDurationMs + durationMs,
    0,
  );
};
