import { type AiChatStreamingSnapshot } from '@/ai-chat/messages/types/AiChatStreamingSnapshot';

export const getNextAiChatStreamingSnapshot = ({
  snapshot,
  messageId,
  isStreaming,
  now,
}: {
  snapshot: AiChatStreamingSnapshot;
  messageId: string;
  isStreaming: boolean;
  now: number;
}): AiChatStreamingSnapshot => {
  const isSameMessage = snapshot.messageId === messageId;
  const hasJustEnded = snapshot.isStreaming && !isStreaming;

  return {
    messageId,
    isStreaming,
    hasFinishedInView:
      isSameMessage && (snapshot.hasFinishedInView || hasJustEnded),
    streamEndedAt: hasJustEnded
      ? now
      : isSameMessage
        ? snapshot.streamEndedAt
        : null,
  };
};
