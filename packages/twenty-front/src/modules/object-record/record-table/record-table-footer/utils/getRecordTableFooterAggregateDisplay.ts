import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { transformAggregateRawValueIntoAggregateDisplayValue } from '@/object-record/record-aggregate/utils/transformAggregateRawValueIntoAggregateDisplayValue';
import { getRecordAggregateDisplayLabel } from '@/object-record/record-index/utils/getRecordndexAggregateDisplayLabel';
import { isUndefined } from '@sniptt/guards';

export const getRecordTableFooterAggregateDisplay = ({
  isQueryLoading,
  ...aggregate
}: Parameters<typeof transformAggregateRawValueIntoAggregateDisplayValue>[0] & {
  aggregateFieldMetadataItem: FieldMetadataItem;
  isQueryLoading: boolean;
}) => ({
  ...getRecordAggregateDisplayLabel(aggregate),
  aggregateValue:
    transformAggregateRawValueIntoAggregateDisplayValue(aggregate),
  isLoading: isQueryLoading && isUndefined(aggregate.aggregateRawValue),
});
