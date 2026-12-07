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
