/* @license Enterprise */

import { RowLevelPermissionPredicateGroupLogicalOperator } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { type RowLevelPermissionRuleInput } from 'src/engine/metadata-modules/row-level-permission-predicate/dtos/inputs/upsert-row-level-permission-rules.input';

export type RowLevelPermissionRuleInputWithFieldRestrictions =
  RowLevelPermissionRuleInput & {
    unreadableFieldMetadataIds?: string[];
    uneditableFieldMetadataIds?: string[];
  };

export type RowLevelPermissionRuleFieldRestrictions = {
  rowLevelPermissionRuleId: string;
  rootPredicateGroupId: string;
  unreadableFieldMetadataIds?: string[];
  uneditableFieldMetadataIds?: string[];
};

// Field permissions hang off a root predicate group: a rule without one gets an equivalent AND group
export const splitRowLevelPermissionRuleFieldRestrictions = (
  rules: RowLevelPermissionRuleInputWithFieldRestrictions[],
): {
  rules: RowLevelPermissionRuleInput[];
  fieldRestrictions: RowLevelPermissionRuleFieldRestrictions[];
} => {
  const fieldRestrictions: RowLevelPermissionRuleFieldRestrictions[] = [];

  const rulesWithoutFieldRestrictions = rules.map(
    ({ unreadableFieldMetadataIds, uneditableFieldMetadataIds, ...rule }) => {
      const rowLevelPermissionRuleId = rule.id ?? v4();

      if (
        !isDefined(unreadableFieldMetadataIds) &&
        !isDefined(uneditableFieldMetadataIds)
      ) {
        return { ...rule, id: rowLevelPermissionRuleId };
      }

      const [firstRootPredicateGroup, ...otherRootPredicateGroups] =
        rule.predicateGroups ?? [];
      const rootPredicateGroup = isDefined(firstRootPredicateGroup)
        ? { ...firstRootPredicateGroup, id: firstRootPredicateGroup.id ?? v4() }
        : {
            id: v4(),
            logicalOperator:
              RowLevelPermissionPredicateGroupLogicalOperator.AND,
            predicates: rule.predicates ?? [],
          };

      fieldRestrictions.push({
        rowLevelPermissionRuleId,
        rootPredicateGroupId: rootPredicateGroup.id,
        unreadableFieldMetadataIds,
        uneditableFieldMetadataIds,
      });

      return {
        ...rule,
        id: rowLevelPermissionRuleId,
        predicates: isDefined(firstRootPredicateGroup) ? rule.predicates : [],
        predicateGroups: [rootPredicateGroup, ...otherRootPredicateGroups],
      };
    },
  );

  return { rules: rulesWithoutFieldRestrictions, fieldRestrictions };
};
