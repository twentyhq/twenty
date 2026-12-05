import { SETTINGS_ROLE_OBJECT_PERMISSION_KEYS } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionKeys';
import { type AdvancedObjectMetadataItem } from '@/settings/roles/role-permissions/object-overrides/types/AdvancedObjectMetadataItem';
import { getRoleWithDefaultAdvancedObjectPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithDefaultAdvancedObjectPermissions';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import { isDefined } from 'twenty-shared/utils';
import { type FieldPermission } from '~/generated-metadata/graphql';

const getFieldRestrictionsSignature = (fieldPermissions: FieldPermission[]) =>
  fieldPermissions
    .filter(
      ({ canReadFieldValue, canUpdateFieldValue }) =>
        isDefined(canReadFieldValue) || isDefined(canUpdateFieldValue),
    )
    .map(({ fieldMetadataId, canReadFieldValue, canUpdateFieldValue }) =>
      JSON.stringify([
        fieldMetadataId,
        canReadFieldValue ?? null,
        canUpdateFieldValue ?? null,
      ]),
    )
    .sort();

const getPredicateSignature = (
  predicate: NonNullable<
    RoleWithPartialMembers['rowLevelPermissionPredicates']
  >[number],
) =>
  JSON.stringify([
    predicate.fieldMetadataId,
    predicate.relationFieldMetadataId ?? null,
    predicate.operand,
    predicate.value ?? null,
    predicate.subFieldName ?? null,
    predicate.workspaceMemberFieldMetadataId ?? null,
    predicate.workspaceMemberSubFieldName ?? null,
  ]);

type RoleRowLevelPermissions = Pick<
  RoleWithPartialMembers,
  | 'rowLevelPermissionPredicateGroups'
  | 'rowLevelPermissionPredicates'
  | 'rowLevelPermissionFieldPermissions'
>;

const getRuleSignature = ({
  role,
  rule,
}: {
  role: RoleRowLevelPermissions;
  rule: NonNullable<RoleWithPartialMembers['rowLevelPermissionRules']>[number];
}) => {
  const ruleGroups = (role.rowLevelPermissionPredicateGroups ?? []).filter(
    (group) => group.rowLevelPermissionRuleId === rule.id,
  );
  const ruleGroupIds = ruleGroups.map(({ id }) => id);

  return JSON.stringify({
    operations: [
      rule.canReadRecords,
      rule.canCreateRecords,
      rule.canUpdateRecords,
      rule.canSoftDeleteRecords,
      rule.canDestroyRecords,
    ],
    logicalOperators: ruleGroups
      .map(({ logicalOperator }) => logicalOperator)
      .sort(),
    predicates: (role.rowLevelPermissionPredicates ?? [])
      .filter((predicate) => predicate.rowLevelPermissionRuleId === rule.id)
      .map(getPredicateSignature)
      .sort(),
    fieldRestrictions: getFieldRestrictionsSignature(
      (role.rowLevelPermissionFieldPermissions ?? []).filter(
        ({ rowLevelPermissionPredicateGroupId }) =>
          isDefined(rowLevelPermissionPredicateGroupId) &&
          ruleGroupIds.includes(rowLevelPermissionPredicateGroupId),
      ),
    ),
  });
};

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
