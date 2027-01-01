import { type RowLevelRecordsPermissionsManifest } from '@/application/roleManifestType';
import {
  type FlattenedRowLevelPermissionPredicateGroupManifest,
  flattenRowLevelPermissionRuleManifests,
} from '@/application/utils/flattenRowLevelPermissionRuleManifests';
import { isPlainObject } from '@/utils/typeguard/isPlainObject';
import { isDefined } from '@/utils/validation/isDefined';

const stringifyWithSortedKeys = (value: unknown): string =>
  JSON.stringify(value, (_key, nestedValue) =>
    isPlainObject(nestedValue)
      ? Object.fromEntries(
          Object.entries(nestedValue).sort(([leftKey], [rightKey]) =>
            leftKey.localeCompare(rightKey),
          ),
        )
      : nestedValue,
  );

const getGroupOperatorPath = ({
  groupsByUniversalIdentifier,
  predicateGroupUniversalIdentifier,
}: {
  groupsByUniversalIdentifier: Map<
    string,
    FlattenedRowLevelPermissionPredicateGroupManifest
  >;
  predicateGroupUniversalIdentifier: string | null | undefined;
}): string[] => {
  const operatorPath: string[] = [];
  const visitedGroupUniversalIdentifiers = new Set<string>();
  let currentGroupUniversalIdentifier = predicateGroupUniversalIdentifier;

  while (
    isDefined(currentGroupUniversalIdentifier) &&
    !visitedGroupUniversalIdentifiers.has(currentGroupUniversalIdentifier)
  ) {
    visitedGroupUniversalIdentifiers.add(currentGroupUniversalIdentifier);

    const group = groupsByUniversalIdentifier.get(
      currentGroupUniversalIdentifier,
    );

    if (!isDefined(group)) {
      break;
    }

    operatorPath.push(group.logicalOperator);
    currentGroupUniversalIdentifier =
      group.parentPredicateGroupUniversalIdentifier;
  }

  return operatorPath;
};

// identifiers differ between roles, so the restriction is compared by what its predicates filter
export const getRowLevelRestrictionSignature = ({
  objectUniversalIdentifier,
  rules,
}: {
  objectUniversalIdentifier: string;
  rules: RowLevelRecordsPermissionsManifest[];
}): string[] => {
  const { predicateGroups, predicates } =
    flattenRowLevelPermissionRuleManifests({
      rules: rules.map((rule) => ({ ...rule, objectUniversalIdentifier })),
    });
  const groupsByUniversalIdentifier = new Map(
    predicateGroups.map((group) => [group.universalIdentifier, group]),
  );

  return predicates
    .map((predicate) =>
      stringifyWithSortedKeys({
        fieldUniversalIdentifier: predicate.fieldUniversalIdentifier,
        subFieldName: predicate.subFieldName ?? null,
        operand: predicate.operand,
        value: predicate.value ?? null,
        workspaceMemberFieldUniversalIdentifier:
          predicate.workspaceMemberFieldUniversalIdentifier ?? null,
        workspaceMemberSubFieldName:
          predicate.workspaceMemberSubFieldName ?? null,
        groupOperatorPath: getGroupOperatorPath({
          groupsByUniversalIdentifier,
          predicateGroupUniversalIdentifier:
            predicate.predicateGroupUniversalIdentifier,
        }),
      }),
    )
    .sort();
};
