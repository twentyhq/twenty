import { RowLevelPermissionPredicateOperand } from 'twenty-shared/types';

import { type FlatRowLevelPermissionPredicateGroup } from 'src/engine/metadata-modules/row-level-permission-predicate/types/flat-row-level-permission-predicate-group.type';
import { type FlatRowLevelPermissionPredicate } from 'src/engine/metadata-modules/row-level-permission-predicate/types/flat-row-level-permission-predicate.type';

export const findChannelRecordShapedPredicateGroupIds = ({
  predicateGroups,
  predicates,
  channelRecordFieldMetadataIds,
}: {
  predicateGroups: Pick<
    FlatRowLevelPermissionPredicateGroup,
    'id' | 'parentRowLevelPermissionPredicateGroupId'
  >[];
  predicates: Pick<
    FlatRowLevelPermissionPredicate,
    | 'fieldMetadataId'
    | 'relationFieldMetadataId'
    | 'operand'
    | 'rowLevelPermissionPredicateGroupId'
  >[];
  channelRecordFieldMetadataIds: string[];
}): string[] => {
  const parentPredicateGroupIds = new Set(
    predicateGroups.map(
      ({ parentRowLevelPermissionPredicateGroupId }) =>
        parentRowLevelPermissionPredicateGroupId,
    ),
  );

  return predicateGroups
    .filter((predicateGroup) => {
      const groupPredicates = predicates.filter(
        (predicate) =>
          predicate.rowLevelPermissionPredicateGroupId === predicateGroup.id,
      );
      const [predicate] = groupPredicates;

      return (
        predicateGroup.parentRowLevelPermissionPredicateGroupId === null &&
        !parentPredicateGroupIds.has(predicateGroup.id) &&
        groupPredicates.length === 1 &&
        predicate.operand === RowLevelPermissionPredicateOperand.IS_EMPTY &&
        predicate.relationFieldMetadataId === null &&
        channelRecordFieldMetadataIds.includes(predicate.fieldMetadataId)
      );
    })
    .map(({ id }) => id);
};
