import { isNonEmptyString } from '@sniptt/guards';

import { INBOX_THREAD_LAST_MESSAGE_TEXT_MAX_LENGTH } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-thread-last-message-text-max-length.constant';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';

export const buildInboxThreadActivityValues = ({
  text,
  senderWorkspaceMemberId = null,
}: {
  text: string | null;
  senderWorkspaceMemberId?: string | null;
}): Pick<
  InboxThreadWorkspaceEntity,
  'lastActivityAt' | 'lastMessageText' | 'lastMessageSenderWorkspaceMemberId'
> => {
  const trimmedText = text?.trim();

  return {
    lastActivityAt: new Date().toISOString(),
    lastMessageText: isNonEmptyString(trimmedText)
      ? Array.from(trimmedText)
          .slice(0, INBOX_THREAD_LAST_MESSAGE_TEXT_MAX_LENGTH)
          .join('')
      : null,
    lastMessageSenderWorkspaceMemberId: senderWorkspaceMemberId,
  };
};
