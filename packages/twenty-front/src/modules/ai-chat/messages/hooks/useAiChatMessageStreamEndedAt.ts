import { useState } from 'react';

type StreamEndSnapshot = {
  messageId: string;
  isStreaming: boolean;
  streamEndedAt: number | null;
};

export const useAiChatMessageStreamEndedAt = ({
  messageId,
  isStreaming,
}: {
  messageId: string;
  isStreaming: boolean;
}): number | null => {
  const [snapshot, setSnapshot] = useState<StreamEndSnapshot>({
    messageId,
    isStreaming,
    streamEndedAt: null,
  });

  if (
    snapshot.messageId !== messageId ||
    snapshot.isStreaming !== isStreaming
  ) {
    const isSameMessage = snapshot.messageId === messageId;
    const hasJustEnded = snapshot.isStreaming && !isStreaming;
    const previousStreamEndedAt = isSameMessage ? snapshot.streamEndedAt : null;

    setSnapshot({
      messageId,
      isStreaming,
      streamEndedAt: hasJustEnded ? Date.now() : previousStreamEndedAt,
    });
  }

  return snapshot.streamEndedAt;
};
