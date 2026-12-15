import { type InboxAssistantParticipation } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-assistant-participation.type';
import { type InboxMemberMessageActor } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-member-message-actor.type';
import { type InboxMessageAddressing } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-message-addressing.type';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';

export type InboxAssistantReplyPolicyArgs = InboxMessageAddressing & {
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
  isReplyToTeammate: boolean;
  text: string;
};
