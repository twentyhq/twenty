import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { ADVANCED_OBJECT_DEFAULT_PERMISSIONS } from '@/settings/roles/role-permissions/object-overrides/constants/AdvancedObjectDefaultPermissions';
import { getRoleWithUpsertedObjectPermission } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithUpsertedObjectPermission';
import { getRoleWithoutObjectOverride } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithoutObjectOverride';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';
import {
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
} from '~/generated-metadata/graphql';

export type AdvancedObjectMetadataItem = Pick<
  EnrichedObjectMetadataItem,
  'id' | 'universalIdentifier' | 'fields'
>;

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

  const noAccessObjectPermission = {
    ...roleWithoutOverride.objectPermissions?.find(
      (objectPermission) =>
        objectPermission.objectMetadataId === objectMetadataId,
    ),
    objectMetadataId,
    canReadObjectRecords: false,
    canUpdateObjectRecords: false,
    canSoftDeleteObjectRecords: false,
    canDestroyObjectRecords: false,
  };

  const isNoAccessObject = (
    ADVANCED_OBJECT_DEFAULT_PERMISSIONS.noAccessObjectUniversalIdentifiers as readonly string[]
  ).includes(objectMetadataItem.universalIdentifier);

  if (isNoAccessObject) {
    return getRoleWithUpsertedObjectPermission(
      roleWithoutOverride,
      noAccessObjectPermission,
    );
  }

  const objectFollowingAChannelRecord =
    ADVANCED_OBJECT_DEFAULT_PERMISSIONS.objectsFollowingAChannelRecord.find(
      ({ objectUniversalIdentifier }) =>
        objectUniversalIdentifier === objectMetadataItem.universalIdentifier,
    );

  const [channelRecordFieldMetadataId] = objectMetadataItem.fields.flatMap(
    (field) =>
      field.name === objectFollowingAChannelRecord?.channelRecordFieldName
        ? [field.id]
        : (field.morphRelations ?? [])
            .filter(
              ({ targetObjectMetadata }) =>
                targetObjectMetadata.nameSingular ===
                objectFollowingAChannelRecord?.channelObjectNameSingular,
            )
            .map(({ sourceFieldMetadata }) => sourceFieldMetadata.id),
  );

  if (
    !isDefined(objectFollowingAChannelRecord) ||
    !isDefined(channelRecordFieldMetadataId) ||
    !role.canReadAllObjectRecords
  ) {
    return roleWithoutOverride;
  }

  const rowLevelPermissionRuleId = v4();
  const rowLevelPermissionPredicateGroupId = v4();

  const roleWithNoAccessObjectPermission = getRoleWithUpsertedObjectPermission(
    roleWithoutOverride,
    noAccessObjectPermission,
  );

  if (!canUseRowLevelPermissions) {
    return roleWithNoAccessObjectPermission;
  }

  return {
    ...roleWithNoAccessObjectPermission,
    rowLevelPermissionRules: [
      ...(roleWithNoAccessObjectPermission.rowLevelPermissionRules ?? []),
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
      ...(roleWithNoAccessObjectPermission.rowLevelPermissionPredicateGroups ??
        []),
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
      ...(roleWithNoAccessObjectPermission.rowLevelPermissionPredicates ?? []),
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
