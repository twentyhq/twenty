import { getAgentChatReferencePreviewText } from '@/ai/utils/get-agent-chat-reference-preview-text.util';

describe('getAgentChatReferencePreviewText', () => {
  it('reads at most the first 1,000 characters of a long answer', () => {
    expect(
      getAgentChatReferencePreviewText({
        text: '1. Company: Acme\n'.repeat(2_000),
        assistantDisplayName: 'Scout',
      }).length,
    ).toBeLessThanOrEqual(1_000);
  });
});
