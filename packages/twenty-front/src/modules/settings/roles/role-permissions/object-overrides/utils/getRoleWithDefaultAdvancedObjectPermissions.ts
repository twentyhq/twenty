import { ADVANCED_OBJECT_DEFAULT_PERMISSIONS } from '@/settings/roles/role-permissions/object-overrides/constants/AdvancedObjectDefaultPermissions';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getRoleWithObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithObjectOperations';
import { hasObjectPermissionOverride } from '@/settings/roles/role-permissions/object-overrides/utils/hasObjectPermissionOverride';
import { getRoleWithoutObjectOverride } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithoutObjectOverride';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import { isDefined } from 'twenty-shared/utils';
import { v7 } from 'uuid';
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
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'fields'>;
  objectFollowingAChannelRecord: ObjectFollowingAChannelRecord;
}): string | undefined => {
  const channelRecordField = objectMetadataItem.fields.find(
    (field) =>
      field.name === objectFollowingAChannelRecord.channelRecordFieldName,
  );

  if (isDefined(channelRecordField)) {
    return channelRecordField.id;
  }

  return objectMetadataItem.fields
    .flatMap((field) => field.morphRelations ?? [])
    .find(
      ({ targetObjectMetadata }) =>
        targetObjectMetadata.nameSingular ===
        objectFollowingAChannelRecord.channelObjectNameSingular,
    )?.sourceFieldMetadata.id;
};

const getRoleWithChannelRecordRule = ({
  role,
  objectMetadataId,
  channelRecordFieldMetadataId,
}: {
  role: RoleWithPartialMembers;
  objectMetadataId: string;
  channelRecordFieldMetadataId: string;
}): RoleWithPartialMembers => {
  const rowLevelPermissionRuleId = v7();
  const rowLevelPermissionPredicateGroupId = v7();
  const rowLevelPermissionPredicateId = v7();

  return {
    ...role,
    rowLevelPermissionRules: [
      ...(role.rowLevelPermissionRules ?? []),
      {
        id: rowLevelPermissionRuleId,
        universalIdentifier: rowLevelPermissionRuleId,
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
        universalIdentifier: rowLevelPermissionPredicateGroupId,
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
        id: rowLevelPermissionPredicateId,
        universalIdentifier: rowLevelPermissionPredicateId,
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
  objectMetadataItem: EnrichedObjectMetadataItem;
  canUseRowLevelPermissions: boolean;
}): RoleWithPartialMembers => {
  const objectMetadataId = objectMetadataItem.id;
  const roleWithoutOverride = hasObjectPermissionOverride({
    role,
    objectMetadataId,
  })
    ? getRoleWithoutObjectOverride({ role, objectMetadataId })
    : role;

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
  advancedObjectMetadataItems: EnrichedObjectMetadataItem[];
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
