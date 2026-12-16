import { isDefined } from 'twenty-shared/utils';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';

import { type FlatWorkspaceMember } from 'src/engine/core-modules/user/types/flat-workspace-member.type';
import { INBOX_THREAD_MEMBER_NAME_MAX_LENGTH } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-thread-member-name-max-length.constant';
import { type InboxThreadMember } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-member.type';
import { sanitizePromptContextLine } from 'src/utils/sanitize-prompt-context-line.util';

const REFERENCE_AND_PROMPT_TAG_DELIMITERS_PATTERN = /[[\]<>]/g;

export const buildInboxThreadMembers = ({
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
}): InboxThreadMember[] =>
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
      maxLength: INBOX_THREAD_MEMBER_NAME_MAX_LENGTH,
    });

    return isDefined(name) ? [{ workspaceMemberId, name }] : [];
  });
