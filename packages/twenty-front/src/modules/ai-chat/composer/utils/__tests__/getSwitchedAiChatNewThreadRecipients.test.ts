import { getSwitchedAiChatNewThreadRecipients } from '@/ai-chat/composer/utils/getSwitchedAiChatNewThreadRecipients';

const DRAFT_RECIPIENTS = {
  channelId: 'old-channel',
  isAssistantParticipant: true,
  recipientWorkspaceMemberIds: ['jane'],
};

describe('getSwitchedAiChatNewThreadRecipients', () => {
  it('keeps the draft recipients and moves them to the given channel', () => {
    expect(
      getSwitchedAiChatNewThreadRecipients({
        recipients: DRAFT_RECIPIENTS,
        channelId: 'new-channel',
      }),
    ).toEqual({ ...DRAFT_RECIPIENTS, channelId: 'new-channel' });
  });

  it('addresses the assistant again when the draft was a direct message', () => {
    expect(
      getSwitchedAiChatNewThreadRecipients({
        recipients: {
          channelId: null,
          isAssistantParticipant: false,
          recipientWorkspaceMemberIds: ['jane'],
        },
        channelId: 'new-channel',
      }),
    ).toEqual({
      channelId: 'new-channel',
      isAssistantParticipant: true,
      recipientWorkspaceMemberIds: [],
    });
  });

  it('addresses only the given members for a direct message', () => {
    expect(
      getSwitchedAiChatNewThreadRecipients({
        recipients: DRAFT_RECIPIENTS,
        channelId: 'new-channel',
        directMessageWorkspaceMemberIds: ['bob'],
      }),
    ).toEqual({
      channelId: null,
      isAssistantParticipant: false,
      recipientWorkspaceMemberIds: ['bob'],
    });
  });

  it('leaves nobody addressed for a direct message with no member yet', () => {
    expect(
      getSwitchedAiChatNewThreadRecipients({
        recipients: DRAFT_RECIPIENTS,
        channelId: null,
        directMessageWorkspaceMemberIds: [],
      }),
    ).toEqual({
      channelId: null,
      isAssistantParticipant: false,
      recipientWorkspaceMemberIds: [],
    });
  });
});
