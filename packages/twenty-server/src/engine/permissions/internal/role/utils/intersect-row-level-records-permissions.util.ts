import {
  type ObjectRecordsPermissions,
  type RowLevelRecordsPermissions,
} from 'twenty-shared/types';
import {
  canAccessThroughAllRecordsPermission,
  canRlsRuleAccessOperation,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';

import {
  buildRowLevelRuleOperations,
  type RowLevelRuleOperations,
} from 'src/engine/permissions/internal/role/utils/build-row-level-rule-operations.util';

type RoleGrant = {
  operations: RowLevelRuleOperations;
  rule?: RowLevelRecordsPermissions;
};

const listRoleGrants = (
  objectRecordsPermissions: ObjectRecordsPermissions | undefined,
): RoleGrant[] => {
  if (!isDefined(objectRecordsPermissions)) {
    return [];
  }

  return [
    {
      operations: buildRowLevelRuleOperations((operationType) =>
        canAccessThroughAllRecordsPermission({
          objectRecordsPermissions,
          operationType,
        }),
      ),
    },
    // A rule without predicates matches nothing, so it must not merge into one that does
    ...(objectRecordsPermissions.rowLevelRecordsPermissions ?? [])
      .filter(({ predicates }) => isNonEmptyArray(predicates))
      .map((rule) => ({
        operations: buildRowLevelRuleOperations((operationType) =>
          canRlsRuleAccessOperation({ rule, operationType }),
        ),
        rule,
      })),
  ];
};

// Predicates and groups at the root of a rule are ANDed, so joining two rules matches the records of both
const intersectRules = ({
  rule,
  otherRule,
}: {
  rule: RowLevelRecordsPermissions | undefined;
  otherRule: RowLevelRecordsPermissions | undefined;
}): RowLevelRecordsPermissions | undefined =>
  isDefined(rule) && isDefined(otherRule)
    ? {
        ...rule,
        ruleId: `${rule.ruleId}&${otherRule.ruleId}`,
        predicates: [...rule.predicates, ...otherRule.predicates],
        predicateGroups: [
          ...rule.predicateGroups,
          ...otherRule.predicateGroups,
        ],
        unreadableFields: [
          ...new Set([...rule.unreadableFields, ...otherRule.unreadableFields]),
        ],
        uneditableFields: [
          ...new Set([...rule.uneditableFields, ...otherRule.uneditableFields]),
        ],
      }
    : (rule ?? otherRule);

const intersectGrants = ({
  grant,
  otherGrant,
}: {
  grant: RoleGrant;
  otherGrant: RoleGrant;
}): RoleGrant => ({
  operations: buildRowLevelRuleOperations(
    (operationType) =>
      canRlsRuleAccessOperation({ rule: grant.operations, operationType }) &&
      canRlsRuleAccessOperation({ rule: otherGrant.operations, operationType }),
  ),
  rule: intersectRules({ rule: grant.rule, otherRule: otherGrant.rule }),
});

// (A or B) and (C or D) is (A and C) or (A and D) or (B and C) or (B and D): again a list of rules
export const intersectRowLevelRecordsPermissions = (
  objectRecordsPermissionsPerRole: (ObjectRecordsPermissions | undefined)[],
): RowLevelRecordsPermissions[] =>
  objectRecordsPermissionsPerRole
    .map(listRoleGrants)
    .reduce((grants, otherGrants) =>
      grants
        .flatMap((grant) =>
          otherGrants.map((otherGrant) =>
            intersectGrants({ grant, otherGrant }),
          ),
        )
        .filter(({ operations }) => Object.values(operations).some(Boolean)),
    )
    .flatMap(({ rule, operations }) =>
      isDefined(rule) ? [{ ...rule, ...operations }] : [],
    );
