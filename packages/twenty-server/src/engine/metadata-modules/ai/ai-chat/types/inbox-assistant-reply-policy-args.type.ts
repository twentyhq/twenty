import { type InboxAssistantParticipation } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-assistant-participation.type';
import { type InboxMemberMessageActor } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-member-message-actor.type';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';

export type InboxAssistantReplyPolicyArgs = {
  actor: InboxMemberMessageActor;
  thread: Pick<
    InboxThreadWorkspaceEntity,
    | 'id'
    | 'pendingQuestionMessageId'
    | 'conversationType'
    | 'workspaceMemberId'
    | 'writerWorkspaceMemberIds'
  >;
  participation: Pick<InboxAssistantParticipation, 'replyDecision'>;
  isInboxEnabled: boolean;
  isDirectMessage: boolean;
  addressedWorkspaceMemberIds: string[];
  text: string;
};
