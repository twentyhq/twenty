import { getInboxReferencePreviewText } from 'twenty-shared/ai';
import { t } from '@lingui/core/macro';
import { isNonEmptyString } from 'twenty-shared/utils';

import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { getInboxThreadLastMessageSenderLabel } from '@/ai-chat/threads/utils/getInboxThreadLastMessageSenderLabel';
import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';

export const getAiChatThreadPreviewText = ({
  thread,
  workspaceMembers,
  currentWorkspaceMemberId,
  assistantDisplayName,
}: {
  thread: Pick<
    AiChatThreadRecord,
    'lastMessageText' | 'lastMessageSenderWorkspaceMemberId'
  >;
  workspaceMembers: Pick<PartialWorkspaceMember, 'id' | 'name' | 'userEmail'>[];
  currentWorkspaceMemberId: string | undefined;
  assistantDisplayName: string;
}): string | null => {
  const text = getInboxReferencePreviewText({
    text: thread.lastMessageText ?? '',
    assistantDisplayName,
  });

  if (!isNonEmptyString(text)) {
    return null;
  }

  const senderLabel = getInboxThreadLastMessageSenderLabel({
    senderWorkspaceMemberId: thread.lastMessageSenderWorkspaceMemberId,
    workspaceMembers,
    currentWorkspaceMemberId,
    assistantDisplayName,
  });

  return t`${senderLabel}: ${text}`;
};
