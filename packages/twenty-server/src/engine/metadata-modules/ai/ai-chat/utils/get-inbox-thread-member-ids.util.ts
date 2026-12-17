import { isDefined } from 'twenty-shared/utils';

import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';

export const getInboxThreadMemberIds = (
  thread: Pick<
    InboxThreadWorkspaceEntity,
    | 'workspaceMemberId'
    | 'directMessageFirstWorkspaceMemberId'
    | 'directMessageSecondWorkspaceMemberId'
    | 'writerWorkspaceMemberIds'
  >,
): string[] => [
  ...new Set(
    [
      thread.workspaceMemberId,
      thread.directMessageFirstWorkspaceMemberId,
      thread.directMessageSecondWorkspaceMemberId,
      ...(thread.writerWorkspaceMemberIds ?? []),
    ].filter(isDefined),
  ),
];
