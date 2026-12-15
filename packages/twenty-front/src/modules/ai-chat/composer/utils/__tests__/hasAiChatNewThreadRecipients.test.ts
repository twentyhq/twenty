import { hasAiChatNewThreadRecipients } from '@/ai-chat/composer/utils/hasAiChatNewThreadRecipients';

const NO_RECIPIENTS = {
  channelId: null,
  isAssistantParticipant: false,
  recipientWorkspaceMemberIds: [],
};

describe('hasAiChatNewThreadRecipients', () => {
  it('is false when nobody is addressed', () => {
    expect(hasAiChatNewThreadRecipients(NO_RECIPIENTS)).toBe(false);
  });

  it.each([
    { name: 'the assistant', recipients: { isAssistantParticipant: true } },
    { name: 'a member', recipients: { recipientWorkspaceMemberIds: ['jane'] } },
    { name: 'a channel', recipients: { channelId: 'channel' } },
  ])('is true when $name is addressed', ({ recipients }) => {
    expect(
      hasAiChatNewThreadRecipients({ ...NO_RECIPIENTS, ...recipients }),
    ).toBe(true);
  });
});
