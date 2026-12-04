import { useState } from 'react';

import { type AiChatStreamingSnapshot } from '@/ai-chat/messages/types/AiChatStreamingSnapshot';
import { getNextAiChatStreamingSnapshot } from '@/ai-chat/messages/utils/getNextAiChatStreamingSnapshot';

export const useAiChatMessageStreamingSnapshot = ({
  messageId,
  isStreaming,
}: {
  messageId: string;
  isStreaming: boolean;
}): { hasFinishedStreamingInView: boolean; streamEndedAt: number | null } => {
  const [snapshot, setSnapshot] = useState<AiChatStreamingSnapshot>({
    messageId,
    isStreaming,
    hasFinishedInView: false,
    streamEndedAt: null,
  });

  if (
    snapshot.messageId !== messageId ||
    snapshot.isStreaming !== isStreaming
  ) {
    setSnapshot(
      getNextAiChatStreamingSnapshot({
        snapshot,
        messageId,
        isStreaming,
        now: Date.now(),
      }),
    );
  }

  return {
    hasFinishedStreamingInView:
      snapshot.messageId === messageId && snapshot.hasFinishedInView,
    streamEndedAt: snapshot.streamEndedAt,
  };
};
