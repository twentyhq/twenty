import { isDefined } from 'twenty-shared/utils';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';

import { type FlatWorkspaceMember } from 'src/engine/core-modules/user/types/flat-workspace-member.type';
import { AGENT_CHAT_THREAD_MEMBER_NAME_MAX_LENGTH } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-thread-member-name-max-length.constant';
import { type AgentChatThreadMember } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-member.type';
import { sanitizePromptContextLine } from 'src/utils/sanitize-prompt-context-line.util';

const REFERENCE_AND_PROMPT_TAG_DELIMITERS_PATTERN = /[[\]<>]/g;

export const buildAgentChatThreadMembers = ({
  workspaceMemberIds,
  workspaceMemberById,
}: {
  workspaceMemberIds: string[];
  workspaceMemberById: Partial<
    Record<
      string,
      Pick<FlatWorkspaceMember, 'name' | 'userEmail' | 'deletedAt'>
    >
  >;
}): AgentChatThreadMember[] =>
  workspaceMemberIds.flatMap((workspaceMemberId) => {
    const workspaceMember = workspaceMemberById[workspaceMemberId];

    if (!isDefined(workspaceMember) || isDefined(workspaceMember.deletedAt)) {
      return [];
    }

    const name = sanitizePromptContextLine({
      value: getWorkspaceMemberNameOrEmail(workspaceMember)?.replace(
        REFERENCE_AND_PROMPT_TAG_DELIMITERS_PATTERN,
        ' ',
      ),
      maxLength: AGENT_CHAT_THREAD_MEMBER_NAME_MAX_LENGTH,
    });

    return isDefined(name) ? [{ workspaceMemberId, name }] : [];
  });
