import { BaseWorkspaceEntity } from 'src/engine/twenty-orm/base.workspace-entity';
import { type EntityRelation } from 'src/engine/workspace-manager/workspace-migration/types/entity-relation.interface';
import { type CallWorkspaceEntity } from 'src/modules/call/standard-objects/call.workspace-entity';
import { type PersonWorkspaceEntity } from 'src/modules/person/standard-objects/person.workspace-entity';
import { type WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';

export type CallParticipantRole = 'FROM' | 'TO';

export class CallParticipantWorkspaceEntity extends BaseWorkspaceEntity {
  handle: string | null;
  displayName: string | null;
  role: CallParticipantRole;
  call: EntityRelation<CallWorkspaceEntity>;
  callId: string;
  person: EntityRelation<PersonWorkspaceEntity> | null;
  personId: string | null;
  workspaceMember: EntityRelation<WorkspaceMemberWorkspaceEntity> | null;
  workspaceMemberId: string | null;
}
