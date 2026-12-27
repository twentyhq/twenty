import {
  type RoleManifest,
  type RowLevelRecordsPermissionsManifest,
} from 'twenty-shared/application';
import {
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v7 } from 'uuid';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { ADVANCED_OBJECT_DEFAULT_PERMISSIONS } from '@/settings/roles/role-permissions/object-overrides/constants/AdvancedObjectDefaultPermissions';
import { getRoleWithObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithObjectOperations';
import { getRoleWithoutObjectOverride } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithoutObjectOverride';
import { getRoleWithUpdatedObject } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithUpdatedObject';

const buildChannelRecordRule = ({
  role: { recordsPermissions },
  channelRecordFieldUniversalIdentifier,
}: {
  role: Pick<RoleManifest, 'recordsPermissions'>;
  channelRecordFieldUniversalIdentifier: string;
}): RowLevelRecordsPermissionsManifest => ({
  universalIdentifier: v7(),
  canReadRecords: true,
  canCreateRecords: recordsPermissions.canUpdateAllRecords,
  canUpdateRecords: recordsPermissions.canUpdateAllRecords,
  canSoftDeleteRecords: recordsPermissions.canSoftDeleteAllRecords,
  canDestroyRecords: recordsPermissions.canDestroyAllRecords,
  predicateGroups: [
    {
      universalIdentifier: v7(),
      logicalOperator: RowLevelPermissionPredicateGroupLogicalOperator.AND,
      position: 0,
      predicates: [
        {
          universalIdentifier: v7(),
          fieldUniversalIdentifier: channelRecordFieldUniversalIdentifier,
          operand: RowLevelPermissionPredicateOperand.IS_EMPTY,
          position: 0,
        },
      ],
    },
  ],
});

const getRoleWithDefaultObjectPermissions = ({
  role,
  objectMetadataItem: { universalIdentifier: objectUniversalIdentifier },
  canUseRowLevelPermissions,
}: {
  role: RoleManifest;
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'universalIdentifier'>;
  canUseRowLevelPermissions: boolean;
}): RoleManifest => {
  const roleWithoutOverride = getRoleWithoutObjectOverride({
    role,
    objectUniversalIdentifier,
  });
  const roleWithNoAccess = getRoleWithObjectOperations({
    role: roleWithoutOverride,
    objectUniversalIdentifier,
    operations: [],
  });

  const isNoAccessObject =
    ADVANCED_OBJECT_DEFAULT_PERMISSIONS.noAccessObjectUniversalIdentifiers.some(
      (universalIdentifier) =>
        universalIdentifier === objectUniversalIdentifier,
    );

  if (isNoAccessObject) {
    return roleWithNoAccess;
  }

  const objectFollowingAChannelRecord =
    ADVANCED_OBJECT_DEFAULT_PERMISSIONS.objectsFollowingAChannelRecord.find(
      (object) =>
        object.objectUniversalIdentifier === objectUniversalIdentifier,
    );

  if (
    !isDefined(objectFollowingAChannelRecord) ||
    role.recordsPermissions.canReadAllRecords !== true
  ) {
    return roleWithoutOverride;
  }

  if (!canUseRowLevelPermissions) {
    return roleWithNoAccess;
  }

  return getRoleWithUpdatedObject({
    role: roleWithNoAccess,
    objectUniversalIdentifier,
    getUpdatedObject: (object) => ({
      ...object,
      rowLevelRecordsPermissions: [
        buildChannelRecordRule({
          role,
          channelRecordFieldUniversalIdentifier:
            objectFollowingAChannelRecord.channelRecordFieldUniversalIdentifier,
        }),
      ],
    }),
  });
};

export const getRoleWithDefaultAdvancedObjectPermissions = ({
  role,
  advancedObjectMetadataItems,
  canUseRowLevelPermissions,
}: {
  role: RoleManifest;
  advancedObjectMetadataItems: Pick<
    EnrichedObjectMetadataItem,
    'universalIdentifier'
  >[];
  canUseRowLevelPermissions: boolean;
}): RoleManifest =>
  advancedObjectMetadataItems.reduce<RoleManifest>(
    (currentRole, objectMetadataItem) =>
      getRoleWithDefaultObjectPermissions({
        role: currentRole,
        objectMetadataItem,
        canUseRowLevelPermissions,
      }),
    role,
  );
