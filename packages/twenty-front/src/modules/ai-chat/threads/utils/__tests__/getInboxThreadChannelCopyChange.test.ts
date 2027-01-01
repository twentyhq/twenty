import { getInboxThreadChannelCopyChange } from '@/ai-chat/threads/utils/getInboxThreadChannelCopyChange';
import { AgentChatInboxAction } from '~/generated-metadata/graphql';

describe('getInboxThreadChannelCopyChange', () => {
  it.each([AgentChatInboxAction.ARCHIVE, AgentChatInboxAction.MOVE_TO_INBOX])(
    'sends %s to the channel copy on a channel view',
    (action) => {
      expect(
        getInboxThreadChannelCopyChange({ action, isInChannel: true }),
      ).toEqual({ action });
    },
  );

  it('keeps Done personal outside a channel view', () => {
    expect(
      getInboxThreadChannelCopyChange({
        action: AgentChatInboxAction.ARCHIVE,
        isInChannel: false,
      }),
    ).toBeNull();
  });

  it('keeps read and subscription changes personal on a channel view', () => {
    expect(
      getInboxThreadChannelCopyChange({
        action: AgentChatInboxAction.READ,
        isInChannel: true,
      }),
    ).toBeNull();
    expect(
      getInboxThreadChannelCopyChange({
        action: AgentChatInboxAction.UNSUBSCRIBE,
        isInChannel: true,
      }),
    ).toBeNull();
  });
});
