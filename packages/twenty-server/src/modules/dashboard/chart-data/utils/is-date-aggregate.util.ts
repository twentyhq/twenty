import { AggregateOperations, FieldMetadataType } from 'twenty-shared/types';

export const isDateAggregate = ({
  aggregateFieldType,
  aggregateOperation,
}: {
  aggregateFieldType: FieldMetadataType;
  aggregateOperation: AggregateOperations;
}): boolean =>
  (aggregateFieldType === FieldMetadataType.DATE ||
    aggregateFieldType === FieldMetadataType.DATE_TIME) &&
  (aggregateOperation === AggregateOperations.MIN ||
    aggregateOperation === AggregateOperations.MAX);
