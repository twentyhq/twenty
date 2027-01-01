import {
  buildRoleAccessFromGrants,
  isTwentyPermissionFlagGrantedByRoleAccess,
  type RoleManifest,
  type TwentyPermissionFlag,
} from 'twenty-shared/application';
import {
  ItemPermissionFlag,
  PermissionFlagType,
} from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getObjectDisabledOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectDisabledOperations';
import { getObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperations';
import { getObjectRowLevelPermissionRules } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectRowLevelPermissionRules';

// Mirrors how the server resolves read access in compute-role-records-permissions.util.ts
export const canCoreAgentRoleReadObject = ({
  role,
  objectMetadataItem,
}: {
  role: Pick<
    RoleManifest,
    | 'recordsPermissions'
    | 'canUpdateAllSettings'
    | 'canAccessAllTools'
    | 'permissionFlagUniversalIdentifiers'
  >;
  objectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'universalIdentifier' | 'disabledObjectPermissionActions'
  >;
}): boolean => {
  const objectUniversalIdentifier = objectMetadataItem.universalIdentifier;

  const isPermissionFlagGranted = (permissionFlag: TwentyPermissionFlag) =>
    isTwentyPermissionFlagGrantedByRoleAccess({
      roleAccess: buildRoleAccessFromGrants({ grants: role }),
      permissionFlag,
    });

  if (
    getObjectDisabledOperations(objectMetadataItem).includes(
      'canReadAllRecords',
    )
  ) {
    return false;
  }

  if (
    objectUniversalIdentifier ===
    STANDARD_OBJECTS.workspaceMember.universalIdentifier
  ) {
    return true;
  }

  if (
    objectUniversalIdentifier ===
      STANDARD_OBJECTS.inboxThread.universalIdentifier &&
    !isPermissionFlagGranted(PermissionFlagType.AI)
  ) {
    return false;
  }

  const canReadAllRecords =
    objectUniversalIdentifier ===
    STANDARD_OBJECTS.workflowRun.universalIdentifier
      ? isPermissionFlagGranted(ItemPermissionFlag.WORKFLOW_READ)
      : getObjectOperations({ role, objectUniversalIdentifier }).includes(
          'canReadAllRecords',
        );

  return (
    canReadAllRecords ||
    getObjectRowLevelPermissionRules({ role, objectUniversalIdentifier }).some(
      ({ rule }) => rule.canReadRecords === true,
    )
  );
};
