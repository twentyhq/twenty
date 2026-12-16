import { type InboxThreadFacts } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type InboxThreadParticipantWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread-participant.workspace-entity';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { toIsoStringOrNull } from 'src/utils/date/toIsoStringOrNull';

export const buildInboxThreadFacts = ({
  workspaceMemberId,
  thread,
  participant,
}: {
  workspaceMemberId: string;
  thread: Pick<
    InboxThreadWorkspaceEntity,
    | 'lastActivityAt'
    | 'pendingQuestionMessageId'
    | 'assigneeId'
    | 'workspaceMemberId'
    | 'directMessageFirstWorkspaceMemberId'
    | 'directMessageSecondWorkspaceMemberId'
  > &
    Partial<
      Pick<
        InboxThreadWorkspaceEntity,
        'channelId' | 'channelArchivedAt' | 'channelSnoozedUntil'
      >
    >;
  participant: Pick<
    InboxThreadParticipantWorkspaceEntity,
    | 'lastReadAt'
    | 'archivedAt'
    | 'snoozedUntil'
    | 'isSubscribed'
    | 'lastMentionedAt'
    | 'mentionsResolvedAt'
  >;
}): InboxThreadFacts => ({
  workspaceMemberId,
  channelId: thread.channelId ?? null,
  channelArchivedAt: toIsoStringOrNull(thread.channelArchivedAt),
  channelSnoozedUntil: toIsoStringOrNull(thread.channelSnoozedUntil),
  lastActivityAt: toIsoStringOrNull(thread.lastActivityAt),
  pendingQuestionMessageId: thread.pendingQuestionMessageId,
  assigneeId: thread.assigneeId,
  ownerWorkspaceMemberId: thread.workspaceMemberId,
  directMessageWorkspaceMemberIds: [
    thread.directMessageFirstWorkspaceMemberId,
    thread.directMessageSecondWorkspaceMemberId,
  ].filter(isDefined),
  participant: {
    lastReadAt: toIsoStringOrNull(participant.lastReadAt),
    archivedAt: toIsoStringOrNull(participant.archivedAt),
    snoozedUntil: toIsoStringOrNull(participant.snoozedUntil),
    isSubscribed: participant.isSubscribed,
    lastMentionedAt: toIsoStringOrNull(participant.lastMentionedAt),
    mentionsResolvedAt: toIsoStringOrNull(participant.mentionsResolvedAt),
  },
});
