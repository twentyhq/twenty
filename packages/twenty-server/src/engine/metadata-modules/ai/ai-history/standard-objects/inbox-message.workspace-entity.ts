import { type AccessLimit } from 'src/engine/core-modules/auth/types/access-limit.schema';
import { type WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';
import { type EntityRelation } from 'src/engine/workspace-manager/workspace-migration/types/entity-relation.interface';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { type AgentTurnWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-turn.workspace-entity';
import { type InboxMessagePartWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-message-part.workspace-entity';
import { type InboxMessageReactionWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-message-reaction.workspace-entity';
import { BaseWorkspaceEntity } from 'src/engine/twenty-orm/base.workspace-entity';
import { type InboxMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/inbox-message-role.enum';
import { type InboxMessageStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/inbox-message-status.enum';

export class InboxMessageWorkspaceEntity extends BaseWorkspaceEntity {
  thread: EntityRelation<InboxThreadWorkspaceEntity>;
  turn: EntityRelation<AgentTurnWorkspaceEntity> | null;
  parts: EntityRelation<InboxMessagePartWorkspaceEntity[]>;
  reactions: EntityRelation<InboxMessageReactionWorkspaceEntity[]>;

  threadId: string;
  turnId: string | null;
  agentId: string | null;
  senderWorkspaceMember: EntityRelation<WorkspaceMemberWorkspaceEntity> | null;
  senderWorkspaceMemberId: string | null;
  senderApplicationId: string | null;
  // what narrowed the sender's token, so the turn the message starts is narrowed the same way
  senderLimits: AccessLimit[] | null;
  role: InboxMessageRole;
  status: InboxMessageStatus;
  processedAt: string | null;
}
