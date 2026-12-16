import {
  type ExtendedUIMessagePart,
  parseChatReferenceBody,
} from 'twenty-shared/ai';
import { getMarkdownTextChatReferences } from 'twenty-shared/markdown';

import { INBOX_MENTION_DISPLAY_NAME_PREFIX } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-mention-display-name-prefix.constant';

const findMentionedWorkspaceMemberIds = (text: string): string[] =>
  getMarkdownTextChatReferences(text).flatMap(({ fullMatch }) => {
    const reference = parseChatReferenceBody(fullMatch.slice(2, -2));

    return reference?.kind === 'record' &&
      reference.objectNameSingular === 'workspaceMember' &&
      reference.displayName.startsWith(INBOX_MENTION_DISPLAY_NAME_PREFIX)
      ? [reference.recordId]
      : [];
  });

export const findInboxReplyMentionedWorkspaceMemberIds = ({
  replyParts,
  threadMemberIds,
}: {
  replyParts: ExtendedUIMessagePart[];
  threadMemberIds: string[];
}): string[] =>
  [
    ...new Set(
      replyParts.flatMap((part) =>
        part.type === 'text' ? findMentionedWorkspaceMemberIds(part.text) : [],
      ),
    ),
  ].filter((workspaceMemberId) => threadMemberIds.includes(workspaceMemberId));
