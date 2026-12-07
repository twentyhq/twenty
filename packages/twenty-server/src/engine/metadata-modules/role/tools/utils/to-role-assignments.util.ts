import { isDefined } from 'twenty-shared/utils';

import { type PrivatableEntity } from 'src/engine/permissions/metadata-permissions/types/privatable-entity.type';
import { isPrivatableEntityVisibleToCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-visible-to-caller.util';

type RoleAssignmentWorkspaceMember = {
  id: string;
  name?: { firstName?: string | null; lastName?: string | null } | null;
  userEmail?: string | null;
};

type RoleAssignmentAgent = Pick<PrivatableEntity, 'isPrivate'> &
  Partial<Pick<PrivatableEntity, 'createdByUserWorkspaceId'>> & {
    id: string;
    name: string;
    label: string;
  };

type RoleAssignmentApiKey = {
  id: string;
  name: string;
};

export const toRoleAssignments = ({
  workspaceMembers,
  agents,
  apiKeys,
}: {
  workspaceMembers: RoleAssignmentWorkspaceMember[];
  agents: RoleAssignmentAgent[];
  apiKeys: RoleAssignmentApiKey[];
}) => ({
  workspaceMembers: workspaceMembers.map((workspaceMember) => ({
    id: workspaceMember.id,
    name: [workspaceMember.name?.firstName, workspaceMember.name?.lastName]
      .filter(isDefined)
      .join(' '),
    userEmail: workspaceMember.userEmail,
  })),
  agents: agents
    .filter((agent) =>
      isPrivatableEntityVisibleToCaller({ privatableEntity: agent }),
    )
    .map((agent) => ({ id: agent.id, name: agent.name, label: agent.label })),
  apiKeys: apiKeys.map((apiKey) => ({ id: apiKey.id, name: apiKey.name })),
});
