import { RowLevelPermissionPredicateOperand } from 'twenty-shared/types';

type PredicateGroup = {
  id: string;
  parentRowLevelPermissionPredicateGroupId: string | null;
};

type Predicate = {
  fieldMetadataId: string;
  relationFieldMetadataId: string | null;
  operand: RowLevelPermissionPredicateOperand;
  rowLevelPermissionPredicateGroupId: string | null;
};

export const findChannelRecordShapedPredicateGroupIds = ({
  predicateGroups,
  predicates,
  channelRecordFieldMetadataIds,
}: {
  predicateGroups: PredicateGroup[];
  predicates: Predicate[];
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
