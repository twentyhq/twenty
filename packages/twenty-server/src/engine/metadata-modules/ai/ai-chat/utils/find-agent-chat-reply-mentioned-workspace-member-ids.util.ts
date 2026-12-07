import { type ExtendedUIMessagePart } from 'twenty-shared/ai';

import { extractInboxMessageMentionedWorkspaceMemberIds } from 'src/engine/metadata-modules/ai/ai-chat/utils/extract-inbox-message-mentioned-workspace-member-ids.util';

export const findAgentChatReplyMentionedWorkspaceMemberIds = ({
  replyParts,
  threadMemberIds,
}: {
  replyParts: ExtendedUIMessagePart[];
  threadMemberIds: string[];
}): string[] =>
  extractInboxMessageMentionedWorkspaceMemberIds(
    replyParts
      .flatMap((part) => (part.type === 'text' ? [part.text] : []))
      .join('\n'),
  ).filter((workspaceMemberId) => threadMemberIds.includes(workspaceMemberId));
