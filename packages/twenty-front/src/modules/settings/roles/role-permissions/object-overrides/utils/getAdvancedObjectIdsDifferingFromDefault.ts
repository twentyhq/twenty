import { SETTINGS_ROLE_OBJECT_PERMISSION_KEYS } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionKeys';
import { type AdvancedObjectMetadataItem } from '@/settings/roles/role-permissions/object-overrides/types/AdvancedObjectMetadataItem';
import { getRoleWithDefaultAdvancedObjectPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithDefaultAdvancedObjectPermissions';
import { type RoleRowLevelPermissions } from '@/settings/roles/role-permissions/object-overrides/types/RoleRowLevelPermissions';
import { getFieldRestrictionsSignature } from '@/settings/roles/role-permissions/object-overrides/utils/getFieldRestrictionsSignature';
import { getRuleSignature } from '@/settings/roles/role-permissions/object-overrides/utils/getRuleSignature';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import { isDefined } from 'twenty-shared/utils';

const getObjectPermissionsSignature = ({
  role,
  objectMetadataId,
}: {
  role: RoleRowLevelPermissions &
    Pick<
      RoleWithPartialMembers,
      'objectPermissions' | 'fieldPermissions' | 'rowLevelPermissionRules'
    >;
  objectMetadataId: string;
}) => {
  const objectPermission = role.objectPermissions?.find(
    (permission) => permission.objectMetadataId === objectMetadataId,
  );

  const rulesSignature = (role.rowLevelPermissionRules ?? [])
    .filter((rule) => rule.objectMetadataId === objectMetadataId)
    .map((rule) => getRuleSignature({ role, rule }))
    .sort();

  return JSON.stringify({
    operations: SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.map(
      (key) => objectPermission?.[key] ?? null,
    ),
    fieldRestrictions: getFieldRestrictionsSignature(
      (role.fieldPermissions ?? []).filter(
        (fieldPermission) =>
          fieldPermission.objectMetadataId === objectMetadataId &&
          !isDefined(fieldPermission.rowLevelPermissionPredicateGroupId),
      ),
    ),
    rules: rulesSignature,
  });
};

export const getAdvancedObjectIdsDifferingFromDefault = ({
  role,
  advancedObjectMetadataItems,
  canUseRowLevelPermissions,
}: {
  role: RoleWithPartialMembers;
  advancedObjectMetadataItems: AdvancedObjectMetadataItem[];
  canUseRowLevelPermissions: boolean;
}): string[] => {
  const defaultRole = getRoleWithDefaultAdvancedObjectPermissions({
    role,
    advancedObjectMetadataItems,
    canUseRowLevelPermissions,
  });

  return advancedObjectMetadataItems
    .map(({ id }) => id)
    .filter(
      (objectMetadataId) =>
        getObjectPermissionsSignature({ role, objectMetadataId }) !==
        getObjectPermissionsSignature({ role: defaultRole, objectMetadataId }),
    );
};
