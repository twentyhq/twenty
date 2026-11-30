import { isDefined } from 'twenty-shared/utils';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';

import { type FlatWorkspaceMember } from 'src/engine/core-modules/user/types/flat-workspace-member.type';
import { AGENT_CHAT_THREAD_MEMBER_NAME_MAX_LENGTH } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-thread-member-name-max-length.constant';
import { type AgentChatThreadMember } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-member.type';
import { getAgentChatThreadMemberIds } from 'src/engine/metadata-modules/ai/ai-chat/utils/get-agent-chat-thread-member-ids.util';
import { sanitizePromptContextLine } from 'src/utils/sanitize-prompt-context-line.util';

export const buildAgentChatThreadMembers = ({
  thread,
  workspaceMemberById,
}: {
  thread: Parameters<typeof getAgentChatThreadMemberIds>[0];
  workspaceMemberById: Partial<
    Record<string, Pick<FlatWorkspaceMember, 'name' | 'userEmail'>>
  >;
}): AgentChatThreadMember[] =>
  getAgentChatThreadMemberIds(thread).flatMap((workspaceMemberId) => {
    const workspaceMember = workspaceMemberById[workspaceMemberId];
    const name = isDefined(workspaceMember)
      ? sanitizePromptContextLine({
          value: getWorkspaceMemberNameOrEmail(workspaceMember)?.replace(
            /[[\]<>]/g,
            ' ',
          ),
          maxLength: AGENT_CHAT_THREAD_MEMBER_NAME_MAX_LENGTH,
        })
      : null;

    return isDefined(name) ? [{ workspaceMemberId, name }] : [];
  });
