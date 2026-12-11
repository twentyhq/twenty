import { type FullNameMetadata } from 'twenty-shared/types';

import { type MessageParticipantWorkspaceEntity } from 'src/modules/messaging/common/standard-objects/message-participant.workspace-entity';

export type TimelineThreadParticipant = Pick<
  MessageParticipantWorkspaceEntity,
  'id' | 'role' | 'handle' | 'displayName' | 'personId' | 'workspaceMemberId'
> & {
  person: { name?: FullNameMetadata | null; avatarUrl?: string | null } | null;
  workspaceMember: {
    name?: FullNameMetadata | null;
    avatarUrl?: string | null;
  } | null;
};
