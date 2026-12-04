export type AiChatStreamingSnapshot = {
  messageId: string;
  isStreaming: boolean;
  hasFinishedInView: boolean;
  streamEndedAt: number | null;
};
