import { type AiChatThreadChannelCopyChange } from '@/ai-chat/threads/types/AiChatThreadChannelCopyChange';
import { InboxAction } from '@/ai-chat/threads/types/InboxAction';

export const buildAiChatThreadChannelCopyUpdate = ({
  threadIds,
  change,
  isThreadLoaded,
  now,
}: {
  threadIds: string[];
  change: AiChatThreadChannelCopyChange;
  isThreadLoaded: (threadId: string) => boolean;
  now: Date;
}) => {
  const snoozedUntil =
    change.action === InboxAction.SNOOZE
      ? change.snoozedUntil.toISOString()
      : null;
  const channelArchivedAt =
    change.action === InboxAction.MOVE_TO_INBOX ? null : now.toISOString();

  return {
    variables: { threadIds, action: change.action, snoozedUntil },
    optimisticUpdates: threadIds.filter(isThreadLoaded).map((id) => ({
      id,
      channelArchivedAt,
      channelSnoozedUntil: snoozedUntil,
    })),
  };
};
