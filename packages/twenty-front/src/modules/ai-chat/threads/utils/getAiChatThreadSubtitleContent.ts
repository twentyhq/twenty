import { isDefined, isNonEmptyString } from 'twenty-shared/utils';

import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { getAiChatThreadPreviewText } from '@/ai-chat/threads/utils/getAiChatThreadPreviewText';
import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';

export const getAiChatThreadSubtitleContent = ({
  thread,
  draftPreviewText,
  workspaceMembers,
  currentWorkspaceMemberId,
}: {
  thread: AiChatThreadRecord;
  draftPreviewText: string | null | undefined;
  workspaceMembers: Pick<PartialWorkspaceMember, 'id' | 'name' | 'userEmail'>[];
  currentWorkspaceMemberId: string | undefined;
}) => {
  const isAwaitingAnswer =
    !isDefined(thread.deletedAt) && isDefined(thread.pendingQuestionMessageId);
  const hasDraft = isNonEmptyString(draftPreviewText);
  const previewText = hasDraft
    ? draftPreviewText
    : getAiChatThreadPreviewText({
        thread,
        workspaceMembers,
        currentWorkspaceMemberId,
      });

  return {
    isAwaitingAnswer,
    hasDraft,
    previewText,
    hasContent: isAwaitingAnswer || hasDraft || isNonEmptyString(previewText),
  };
};
