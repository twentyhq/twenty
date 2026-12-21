import { type InboxThreadConversationType } from 'twenty-shared/ai';

import { type FileOutput } from 'src/engine/api/common/common-args-processors/data-arg-processor/types/file-item.type';
import { type AttachmentWorkspaceEntity } from 'src/modules/attachment/standard-objects/attachment.workspace-entity';
import { type EntityRelation } from 'src/engine/workspace-manager/workspace-migration/types/entity-relation.interface';
import { type InboxMessageWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-message.workspace-entity';
import { type AgentTurnWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-turn.workspace-entity';
import { type InboxThreadParticipantWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread-participant.workspace-entity';
import { type InboxThreadTargetWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread-target.workspace-entity';
import { BaseWorkspaceEntity } from 'src/engine/twenty-orm/base.workspace-entity';
import { type WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';

export class InboxThreadWorkspaceEntity extends BaseWorkspaceEntity {
  messages: EntityRelation<InboxMessageWorkspaceEntity[]>;
  turns: EntityRelation<AgentTurnWorkspaceEntity[]>;
  attachments: EntityRelation<AttachmentWorkspaceEntity[]>;
  workspaceMember: EntityRelation<WorkspaceMemberWorkspaceEntity> | null;
  recordTargets: EntityRelation<InboxThreadTargetWorkspaceEntity[]>;
  participants: EntityRelation<InboxThreadParticipantWorkspaceEntity[]>;
  assignee: EntityRelation<WorkspaceMemberWorkspaceEntity> | null;

  archivedAt: string | null;

  workspaceMemberId: string | null;
  assigneeId: string | null;
  channelId: string | null;
  channelArchivedAt: string | null;
  channelSnoozedUntil: string | null;
  title: string | null;
  conversationType: InboxThreadConversationType;
  directMessageFirstWorkspaceMemberId: string | null;
  directMessageSecondWorkspaceMemberId: string | null;
  isAssistantParticipant: boolean;
  lastActivityAt: string | null;
  lastMessageText: string | null;
  lastMessageSenderWorkspaceMemberId: string | null;
  writerWorkspaceMemberIds: string[] | null;
  totalInputTokens: number;
  totalOutputTokens: number;
  contextWindowTokens: number | null;
  conversationSize: number;
  totalInputCredits: string;
  totalOutputCredits: string;
  totalCacheReadTokens: string;
  totalCacheCreationTokens: string;
  activeStreamId: string | null;
  pendingQuestionMessageId: string | null;
  icon: string | null;
  color: string | null;
  avatarFile: FileOutput[] | null;
}
