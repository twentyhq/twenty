import { ADVANCED_OBJECT_DEFAULT_PERMISSIONS } from '@/settings/roles/role-permissions/object-overrides/constants/AdvancedObjectDefaultPermissions';
import { type AdvancedObjectMetadataItem } from '@/settings/roles/role-permissions/object-overrides/types/AdvancedObjectMetadataItem';
import { getRoleWithObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithObjectOperations';
import { getRoleWithoutObjectOverride } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithoutObjectOverride';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';
import {
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
} from '~/generated-metadata/graphql';

type ObjectFollowingAChannelRecord =
  (typeof ADVANCED_OBJECT_DEFAULT_PERMISSIONS.objectsFollowingAChannelRecord)[number];

const getChannelRecordFieldMetadataId = ({
  objectMetadataItem,
  objectFollowingAChannelRecord,
}: {
  objectMetadataItem: AdvancedObjectMetadataItem;
  objectFollowingAChannelRecord: ObjectFollowingAChannelRecord;
}): string | undefined =>
  objectMetadataItem.fields.flatMap((field) =>
    field.name === objectFollowingAChannelRecord.channelRecordFieldName
      ? [field.id]
      : (field.morphRelations ?? [])
          .filter(
            ({ targetObjectMetadata }) =>
              targetObjectMetadata.nameSingular ===
              objectFollowingAChannelRecord.channelObjectNameSingular,
          )
          .map(({ sourceFieldMetadata }) => sourceFieldMetadata.id),
  )[0];

const getRoleWithChannelRecordRule = ({
  role,
  objectMetadataId,
  channelRecordFieldMetadataId,
}: {
  role: RoleWithPartialMembers;
  objectMetadataId: string;
  channelRecordFieldMetadataId: string;
}): RoleWithPartialMembers => {
  const rowLevelPermissionRuleId = v4();
  const rowLevelPermissionPredicateGroupId = v4();

  return {
    ...role,
    rowLevelPermissionRules: [
      ...(role.rowLevelPermissionRules ?? []),
      {
        id: rowLevelPermissionRuleId,
        objectMetadataId,
        canReadRecords: true,
        canCreateRecords: role.canUpdateAllObjectRecords,
        canUpdateRecords: role.canUpdateAllObjectRecords,
        canSoftDeleteRecords: role.canSoftDeleteAllObjectRecords,
        canDestroyRecords: role.canDestroyAllObjectRecords,
      },
    ],
    rowLevelPermissionPredicateGroups: [
      ...(role.rowLevelPermissionPredicateGroups ?? []),
      {
        id: rowLevelPermissionPredicateGroupId,
        roleId: role.id,
        objectMetadataId,
        logicalOperator: RowLevelPermissionPredicateGroupLogicalOperator.AND,
        parentRowLevelPermissionPredicateGroupId: null,
        positionInRowLevelPermissionPredicateGroup: 0,
        rowLevelPermissionRuleId,
        canReadRecords: false,
        canUpdateRecords: false,
        canSoftDeleteRecords: false,
        canDestroyRecords: false,
      },
    ],
    rowLevelPermissionPredicates: [
      ...(role.rowLevelPermissionPredicates ?? []),
      {
        id: v4(),
        roleId: role.id,
        objectMetadataId,
        fieldMetadataId: channelRecordFieldMetadataId,
        relationFieldMetadataId: null,
        operand: RowLevelPermissionPredicateOperand.IS_EMPTY,
        value: null,
        subFieldName: null,
        workspaceMemberFieldMetadataId: null,
        workspaceMemberSubFieldName: null,
        rowLevelPermissionPredicateGroupId,
        positionInRowLevelPermissionPredicateGroup: 0,
        rowLevelPermissionRuleId,
      },
    ],
  };
};

const getRoleWithDefaultObjectPermissions = ({
  role,
  objectMetadataItem,
  canUseRowLevelPermissions,
}: {
  role: RoleWithPartialMembers;
  objectMetadataItem: AdvancedObjectMetadataItem;
  canUseRowLevelPermissions: boolean;
}): RoleWithPartialMembers => {
  const objectMetadataId = objectMetadataItem.id;
  const roleWithoutOverride = getRoleWithoutObjectOverride({
    role,
    objectMetadataId,
  });

  const roleWithNoAccessObjectPermission = getRoleWithObjectOperations({
    role: roleWithoutOverride,
    objectMetadataId,
    operations: [],
  });

  const isNoAccessObject =
    ADVANCED_OBJECT_DEFAULT_PERMISSIONS.noAccessObjectUniversalIdentifiers.some(
      (universalIdentifier) =>
        universalIdentifier === objectMetadataItem.universalIdentifier,
    );

  if (isNoAccessObject) {
    return roleWithNoAccessObjectPermission;
  }

  const objectFollowingAChannelRecord =
    ADVANCED_OBJECT_DEFAULT_PERMISSIONS.objectsFollowingAChannelRecord.find(
      ({ objectUniversalIdentifier }) =>
        objectUniversalIdentifier === objectMetadataItem.universalIdentifier,
    );

  if (!isDefined(objectFollowingAChannelRecord)) {
    return roleWithoutOverride;
  }

  const channelRecordFieldMetadataId = getChannelRecordFieldMetadataId({
    objectMetadataItem,
    objectFollowingAChannelRecord,
  });

  if (
    !isDefined(channelRecordFieldMetadataId) ||
    !role.canReadAllObjectRecords
  ) {
    return roleWithoutOverride;
  }

  if (!canUseRowLevelPermissions) {
    return roleWithNoAccessObjectPermission;
  }

  return getRoleWithChannelRecordRule({
    role: roleWithNoAccessObjectPermission,
    objectMetadataId,
    channelRecordFieldMetadataId,
  });
};

export const getRoleWithDefaultAdvancedObjectPermissions = ({
  role,
  advancedObjectMetadataItems,
  canUseRowLevelPermissions,
}: {
  role: RoleWithPartialMembers;
  advancedObjectMetadataItems: AdvancedObjectMetadataItem[];
  canUseRowLevelPermissions: boolean;
}): RoleWithPartialMembers =>
  advancedObjectMetadataItems.reduce(
    (currentRole, objectMetadataItem) =>
      getRoleWithDefaultObjectPermissions({
        role: currentRole,
        objectMetadataItem,
        canUseRowLevelPermissions,
      }),
    role,
  );
