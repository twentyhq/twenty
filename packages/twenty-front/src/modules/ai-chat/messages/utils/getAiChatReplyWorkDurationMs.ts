import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { getAiChatMessageWorkDurationMs } from '@/ai-chat/messages/utils/getAiChatMessageWorkDurationMs';

export const getAiChatReplyWorkDurationMs = ({
  messages,
  isStreaming,
  streamEndedAt,
}: {
  messages: Pick<ExtendedUIMessage, 'metadata'>[];
  isStreaming: boolean;
  streamEndedAt: number | null;
}): number | null => {
  const durationsMs = messages
    .map((message, index) => {
      const isLastMessage = index === messages.length - 1;

      return getAiChatMessageWorkDurationMs({
        metadata: message.metadata,
        isStreaming: isStreaming && isLastMessage,
        streamEndedAt: isLastMessage ? streamEndedAt : undefined,
      });
    })
    .filter(isDefined);

  if (!isNonEmptyArray(durationsMs)) {
    return null;
  }

  return durationsMs.reduce(
    (totalDurationMs, durationMs) => totalDurationMs + durationMs,
    0,
  );
};
