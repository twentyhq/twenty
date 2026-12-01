import { type ObjectRecord } from 'twenty-shared/types';
import { getRelationAggregateRecordKey, isDefined } from 'twenty-shared/utils';

import { type CommonRelationsAggregatedValues } from 'src/engine/api/common/types/common-aggregated-values.type';

// The query runner returns the aggregates of related records beside the records; the CSV reads them on the record
export const addRelationAggregatesToRecord = ({
  record,
  relationAggregatedValues,
}: {
  record: ObjectRecord;
  relationAggregatedValues?: CommonRelationsAggregatedValues;
}): ObjectRecord => ({
  ...record,
  ...Object.fromEntries(
    Object.entries(relationAggregatedValues ?? {}).flatMap(
      ([relationRecordKey, relationAggregates]) =>
        Object.entries(
          (isDefined(relationAggregates)
            ? relationAggregates.valuesByParentRecordId[record.id]
            : undefined) ?? {},
        ).map(([aggregateGqlFieldName, value]) => [
          getRelationAggregateRecordKey({
            relationRecordKey,
            aggregateGqlFieldName,
          }),
          value,
        ]),
    ),
  ),
});
