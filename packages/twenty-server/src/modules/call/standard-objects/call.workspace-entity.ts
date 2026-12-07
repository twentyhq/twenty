import { BaseWorkspaceEntity } from 'src/engine/twenty-orm/base.workspace-entity';
import { type EntityRelation } from 'src/engine/workspace-manager/workspace-migration/types/entity-relation.interface';
import { type CallParticipantWorkspaceEntity } from 'src/modules/call/standard-objects/call-participant.workspace-entity';
import { type CallTargetWorkspaceEntity } from 'src/modules/call/standard-objects/call-target.workspace-entity';

export type CallDirection = 'INBOUND' | 'OUTBOUND';

export type CallStatus =
  | 'RINGING'
  | 'IN_PROGRESS'
  | 'ANSWERED'
  | 'NO_ANSWER'
  | 'BUSY'
  | 'VOICEMAIL'
  | 'FAILED';

export class CallWorkspaceEntity extends BaseWorkspaceEntity {
  title: string | null;
  direction: CallDirection | null;
  status: CallStatus | null;
  // Workspaces can add their own outcome options
  outcome: string | null;
  startedAt: string | null;
  answeredAt: string | null;
  endedAt: string | null;
  externalId: string | null;
  applicationId: string | null;
  callParticipants: EntityRelation<CallParticipantWorkspaceEntity[]>;
  callTargets: EntityRelation<CallTargetWorkspaceEntity[]>;
}
