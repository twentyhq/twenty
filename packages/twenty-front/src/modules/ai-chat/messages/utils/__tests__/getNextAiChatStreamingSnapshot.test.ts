import { getNextAiChatStreamingSnapshot } from '@/ai-chat/messages/utils/getNextAiChatStreamingSnapshot';

const STREAMING = {
  messageId: 'reply',
  isStreaming: true,
  hasFinishedInView: false,
  streamEndedAt: null,
};

const NOW = 1_000;

describe('getNextAiChatStreamingSnapshot', () => {
  it('records a message that stops streaming while shown', () => {
    expect(
      getNextAiChatStreamingSnapshot({
        snapshot: STREAMING,
        messageId: 'reply',
        isStreaming: false,
        now: NOW,
      }).hasFinishedInView,
    ).toBe(true);
  });

  it('keeps the record once the message has finished', () => {
    expect(
      getNextAiChatStreamingSnapshot({
        snapshot: { ...STREAMING, isStreaming: false, hasFinishedInView: true },
        messageId: 'reply',
        isStreaming: false,
        now: NOW,
      }).hasFinishedInView,
    ).toBe(true);
  });

  it('starts over for another message', () => {
    expect(
      getNextAiChatStreamingSnapshot({
        snapshot: { ...STREAMING, isStreaming: false, hasFinishedInView: true },
        messageId: 'next-reply',
        isStreaming: false,
        now: NOW,
      }).hasFinishedInView,
    ).toBe(false);
  });

  it('ignores a message that was already done when first shown', () => {
    expect(
      getNextAiChatStreamingSnapshot({
        snapshot: { ...STREAMING, isStreaming: false },
        messageId: 'reply',
        isStreaming: false,
        now: NOW,
      }).hasFinishedInView,
    ).toBe(false);
  });

  it('records when the stream ended, even if the message id changed', () => {
    expect(
      getNextAiChatStreamingSnapshot({
        snapshot: STREAMING,
        messageId: 'saved-reply',
        isStreaming: false,
        now: NOW,
      }).streamEndedAt,
    ).toBe(NOW);
  });
});
