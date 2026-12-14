import {
  type ExtendedUIMessagePart,
  parseChatReferenceBody,
} from 'twenty-shared/ai';
import { getMarkdownTextChatReferences } from 'twenty-shared/markdown';

import { AGENT_CHAT_MENTION_DISPLAY_NAME_PREFIX } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-mention-display-name-prefix.constant';

const findMentionedWorkspaceMemberIds = (text: string): string[] =>
  getMarkdownTextChatReferences(text).flatMap(({ fullMatch }) => {
    const reference = parseChatReferenceBody(fullMatch.slice(2, -2));

    return reference?.kind === 'record' &&
      reference.objectNameSingular === 'workspaceMember' &&
      reference.displayName.startsWith(AGENT_CHAT_MENTION_DISPLAY_NAME_PREFIX)
      ? [reference.recordId]
      : [];
  });

export const findAgentChatReplyMentionedWorkspaceMemberIds = ({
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
