import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';

export type InboxThreadActivity = {
  lastActivityAt: Date;
  updatedAt: Date;
} & Partial<
  Pick<
    InboxThreadWorkspaceEntity,
    | 'lastMessageText'
    | 'lastMessageSenderWorkspaceMemberId'
    | 'writerWorkspaceMemberIds'
    | 'pendingQuestionMessageId'
  >
>;
