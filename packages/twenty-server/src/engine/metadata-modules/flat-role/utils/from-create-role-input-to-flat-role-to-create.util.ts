import { trimAndRemoveDuplicatedWhitespacesFromObjectStringProperties } from 'twenty-shared/utils';
import { v4, v7 } from 'uuid';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { getInboxChannelAccessFromRoleInputOrThrow } from 'src/engine/metadata-modules/flat-role/utils/get-inbox-channel-access-from-role-input-or-throw.util';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type CreateRoleInput } from 'src/engine/metadata-modules/role/dtos/create-role.input';

export const fromCreateRoleInputToFlatRoleToCreate = ({
  createRoleInput,
  workspaceId,
  flatApplication,
}: {
  createRoleInput: CreateRoleInput;
  workspaceId: string;
  flatApplication: Pick<FlatApplication, 'id' | 'universalIdentifier'>;
}): FlatRole => {
  const now = new Date().toISOString();

  const {
    label,
    description,
    icon,
    id: inputId,
  } = trimAndRemoveDuplicatedWhitespacesFromObjectStringProperties(
    createRoleInput,
    ['description', 'icon', 'id', 'label'],
  );
  const id = inputId ?? v7();

  return {
    id,
    label,
    description: description ?? null,
    icon: icon ?? null,
    canUpdateAllSettings: createRoleInput.canUpdateAllSettings ?? false,
    canAccessAllTools: createRoleInput.canAccessAllTools ?? false,
    canAccessAllAgentChatChannels:
      getInboxChannelAccessFromRoleInputOrThrow(createRoleInput) ?? false,
    canAccessAllApplications: createRoleInput.canAccessAllApplications ?? false,
    canReadAllObjectRecords: createRoleInput.canReadAllObjectRecords ?? false,
    canCreateAllObjectRecords:
      createRoleInput.canUpdateAllObjectRecords ?? false,
    canUpdateAllObjectRecords:
      createRoleInput.canUpdateAllObjectRecords ?? false,
    canSoftDeleteAllObjectRecords:
      createRoleInput.canSoftDeleteAllObjectRecords ?? false,
    canDestroyAllObjectRecords:
      createRoleInput.canDestroyAllObjectRecords ?? false,
    canBeAssignedToUsers: createRoleInput.canBeAssignedToUsers ?? true,
    canBeAssignedToAgents: createRoleInput.canBeAssignedToAgents ?? true,
    canBeAssignedToApiKeys: createRoleInput.canBeAssignedToApiKeys ?? true,
    canBeAssignedToApplications: false,
    isEditable: true,
    isSystemSideEffect: false,
    workspaceId,
    createdAt: now,
    updatedAt: now,
    universalIdentifier: createRoleInput.universalIdentifier ?? v4(),
    applicationId: flatApplication.id,
    applicationUniversalIdentifier: flatApplication.universalIdentifier,
    roleTargetIds: [],
    roleTargetUniversalIdentifiers: [],
    objectPermissionIds: [],
    rolePermissionFlagIds: [],
    objectPermissionUniversalIdentifiers: [],
    rolePermissionFlagUniversalIdentifiers: [],
    fieldPermissionIds: [],
    rowLevelPermissionRuleIds: [],
    fieldPermissionUniversalIdentifiers: [],
    rowLevelPermissionRuleUniversalIdentifiers: [],
    rowLevelPermissionPredicateIds: [],
    agentChatChannelRoleIds: [],
    rowLevelPermissionPredicateUniversalIdentifiers: [],
    agentChatChannelRoleUniversalIdentifiers: [],
    roleApplicationIds: [],
    roleApplicationUniversalIdentifiers: [],
    rowLevelPermissionPredicateGroupIds: [],
    rowLevelPermissionPredicateGroupUniversalIdentifiers: [],
  };
};
