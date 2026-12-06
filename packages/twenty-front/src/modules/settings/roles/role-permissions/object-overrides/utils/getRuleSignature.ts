import { type RoleRowLevelPermissions } from '@/settings/roles/role-permissions/object-overrides/types/RoleRowLevelPermissions';
import { getFieldRestrictionsSignature } from '@/settings/roles/role-permissions/object-overrides/utils/getFieldRestrictionsSignature';
import { getPredicateSignature } from '@/settings/roles/role-permissions/object-overrides/utils/getPredicateSignature';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import { isDefined } from 'twenty-shared/utils';

export const getRuleSignature = ({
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
