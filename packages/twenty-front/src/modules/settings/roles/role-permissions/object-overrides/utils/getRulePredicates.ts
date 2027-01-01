import {
  type RowLevelPermissionRulePredicateGroupManifest,
  type RowLevelPermissionRulePredicateManifest,
} from 'twenty-shared/application';

export const getRulePredicates = ({
  predicates = [],
  predicateGroups = [],
}: Pick<
  RowLevelPermissionRulePredicateGroupManifest,
  'predicates' | 'predicateGroups'
>): RowLevelPermissionRulePredicateManifest[] => [
  ...predicates,
  ...predicateGroups.flatMap(getRulePredicates),
];
