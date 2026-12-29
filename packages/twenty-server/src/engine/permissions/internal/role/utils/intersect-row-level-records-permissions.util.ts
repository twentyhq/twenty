import {
  type ObjectRecordsPermissions,
  type RowLevelRecordsPermissions,
} from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

type RoleGrant = Pick<
  RowLevelRecordsPermissions,
  | 'canCreateRecords'
  | 'canReadRecords'
  | 'canUpdateRecords'
  | 'canSoftDeleteRecords'
  | 'canDestroyRecords'
> & { rule?: RowLevelRecordsPermissions };

const listRoleGrants = (
  objectRecordsPermissions: ObjectRecordsPermissions | undefined,
): RoleGrant[] => {
  if (!isDefined(objectRecordsPermissions)) {
    return [];
  }

  const {
    canCreateAllRecords,
    canReadAllRecords,
    canUpdateAllRecords,
    canSoftDeleteAllRecords,
    canDestroyAllRecords,
    rowLevelRecordsPermissions,
  } = objectRecordsPermissions;

  return [
    {
      canCreateRecords: canCreateAllRecords,
      canReadRecords: canReadAllRecords,
      canUpdateRecords: canUpdateAllRecords,
      canSoftDeleteRecords: canSoftDeleteAllRecords,
      canDestroyRecords: canDestroyAllRecords,
    },
    // A rule without predicates matches nothing, so it must not merge into one that does
    ...(rowLevelRecordsPermissions ?? [])
      .filter(({ predicates }) => isNonEmptyArray(predicates))
      .map((rule) => ({ ...rule, rule })),
  ];
};

const isGrantingSomeOperation = (grant: RoleGrant): boolean =>
  grant.canCreateRecords ||
  grant.canReadRecords ||
  grant.canUpdateRecords ||
  grant.canSoftDeleteRecords ||
  grant.canDestroyRecords;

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
  canCreateRecords: grant.canCreateRecords && otherGrant.canCreateRecords,
  canReadRecords: grant.canReadRecords && otherGrant.canReadRecords,
  canUpdateRecords: grant.canUpdateRecords && otherGrant.canUpdateRecords,
  canSoftDeleteRecords:
    grant.canSoftDeleteRecords && otherGrant.canSoftDeleteRecords,
  canDestroyRecords: grant.canDestroyRecords && otherGrant.canDestroyRecords,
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
        .filter(isGrantingSomeOperation),
    )
    .flatMap(({ rule, ...operations }) =>
      isDefined(rule) ? [{ ...rule, ...operations }] : [],
    );
