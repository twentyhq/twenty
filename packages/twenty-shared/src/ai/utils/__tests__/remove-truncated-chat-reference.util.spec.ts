import { removeTruncatedChatReference } from '@/ai/utils/remove-truncated-chat-reference.util';

describe('removeTruncatedChatReference', () => {
  it('drops a mention cut at the end, even with brackets in its name', () => {
    expect(
      removeTruncatedChatReference(
        'Ask [[record:company:20202020-a305-41e7-8c72-ba44072a4c58:Acme [EU] Hol',
      ),
    ).toBe('Ask ');
  });

  it('keeps text that only looks like the start of a mention', () => {
    expect(removeTruncatedChatReference('Write [[note: call me')).toBe(
      'Write [[note: call me',
    );
    expect(removeTruncatedChatReference('See [[view:\nthe next line')).toBe(
      'See [[view:\nthe next line',
    );
  });
});
