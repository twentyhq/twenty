import { getAgentChatPreviewPlainText } from 'twenty-shared/ai';
import { t } from '@lingui/core/macro';
import { isDefined, isNonEmptyString } from 'twenty-shared/utils';

import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { getAiChatSenderLabel } from '@/ai-chat/utils/getAiChatSenderLabel';
import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';

const TRUNCATED_TRAILING_CHAT_REFERENCE_PATTERN = /\[\[[^\]]*$/;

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
  const text = getAgentChatPreviewPlainText({
    markdown: (thread.lastMessageText ?? '').replace(
      TRUNCATED_TRAILING_CHAT_REFERENCE_PATTERN,
      '',
    ),
    assistantDisplayName,
  });

  if (!isNonEmptyString(text)) {
    return null;
  }

  const senderId = thread.lastMessageSenderWorkspaceMemberId;

  if (!isDefined(senderId)) {
    return text;
  }

  const senderLabel = getAiChatSenderLabel({
    sender: workspaceMembers.find(({ id }) => id === senderId),
    isCurrentWorkspaceMember: senderId === currentWorkspaceMemberId,
  });

  return t`${senderLabel}: ${text}`;
};
