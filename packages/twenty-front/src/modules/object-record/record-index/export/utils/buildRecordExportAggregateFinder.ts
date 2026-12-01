import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { TOTAL_COUNT_GQL_FIELD_NAME } from '@/object-record/constants/TotalCountGqlFieldName';
import { getRecordFieldSummaryLabel } from '@/object-record/record-column-summary/utils/getRecordFieldSummaryLabel';
import { AggregateOperations } from '@/object-record/record-table/constants/AggregateOperations';
import { convertExtendedAggregateOperationToAggregateOperation } from '@/object-record/utils/convertExtendedAggregateOperationToAggregateOperation';
import { getAvailableAggregationsFromObjectFields } from '@/object-record/utils/getAvailableAggregationsFromObjectFields';
import { FieldMetadataType } from 'twenty-shared/types';
import {
  isDefined,
  type RecordExportAggregate,
  typedObjectEntries,
} from 'twenty-shared/utils';

// Labels aggregates as the summary columns of the table do
export const buildRecordExportAggregateFinder = (
  relationObjectMetadataItem: Pick<EnrichedObjectMetadataItem, 'fields'>,
): ((aggregateGqlFieldName: string) => RecordExportAggregate | undefined) => {
  const activeFields = relationObjectMetadataItem.fields.filter(
    (fieldMetadataItem) => fieldMetadataItem.isActive,
  );
  const aggregateByGqlFieldName = new Map<string, RecordExportAggregate>([
    [
      TOTAL_COUNT_GQL_FIELD_NAME,
      {
        aggregateOperation: AggregateOperations.COUNT,
        label: getRecordFieldSummaryLabel({
          aggregateOperation: AggregateOperations.COUNT,
        }),
        type: FieldMetadataType.NUMBER,
      },
    ],
  ]);

  for (const [fieldName, aggregateGqlFieldNameByOperation] of Object.entries(
    getAvailableAggregationsFromObjectFields(activeFields),
  )) {
    const aggregatedFieldMetadataItem = activeFields.find(
      ({ name }) => name === fieldName,
    );

    if (!isDefined(aggregatedFieldMetadataItem)) {
      continue;
    }

    for (const [
      aggregateOperation,
      aggregateGqlFieldName,
    ] of typedObjectEntries(aggregateGqlFieldNameByOperation)) {
      if (
        !isDefined(aggregateGqlFieldName) ||
        aggregateGqlFieldName === TOTAL_COUNT_GQL_FIELD_NAME
      ) {
        continue;
      }

      aggregateByGqlFieldName.set(aggregateGqlFieldName, {
        aggregateOperation:
          convertExtendedAggregateOperationToAggregateOperation(
            aggregateOperation,
          ),
        label: getRecordFieldSummaryLabel({
          aggregateOperation,
          aggregatedFieldMetadataItem,
        }),
        type: aggregatedFieldMetadataItem.type,
      });
    }
  }

  return (aggregateGqlFieldName) =>
    aggregateByGqlFieldName.get(aggregateGqlFieldName);
};
