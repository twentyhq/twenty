import { type ExtendedUIMessage } from 'twenty-shared/ai';

import { isHiddenAiChatMessage } from '@/ai-chat/messages/utils/isHiddenAiChatMessage';

const buildUserMessage = (
  metadata: ExtendedUIMessage['metadata'],
): ExtendedUIMessage => ({
  id: 'message-id',
  role: 'user',
  parts: [{ type: 'text', text: 'Which board?: Management Board' }],
  metadata,
});

describe('isHiddenAiChatMessage', () => {
  it('keeps an empty assistant reply visible until it finishes', () => {
    const message: ExtendedUIMessage = {
      id: 'reply',
      role: 'assistant',
      parts: [{ type: 'text', text: '  ' }],
    };

    expect(isHiddenAiChatMessage(message)).toBe(false);
    expect(
      isHiddenAiChatMessage({
        ...message,
        metadata: { finishedAt: '2026-10-15T08:03:01.000Z' },
      }),
    ).toBe(true);
  });

  it('hides a member answer to a form or question', () => {
    expect(
      isHiddenAiChatMessage(
        buildUserMessage({ isStructuredRequestAnswer: true }),
      ),
    ).toBe(true);
  });

  it('shows a regular member message', () => {
    expect(isHiddenAiChatMessage(buildUserMessage({}))).toBe(false);
  });
});
