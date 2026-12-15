import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { transformAggregateRawValueIntoAggregateDisplayValue } from '@/object-record/record-aggregate/utils/transformAggregateRawValueIntoAggregateDisplayValue';
import { getRecordAggregateDisplayLabel } from '@/object-record/record-index/utils/getRecordndexAggregateDisplayLabel';
import { isUndefined } from '@sniptt/guards';

type GetRecordTableFooterAggregateDisplayParams = Pick<
  Parameters<typeof transformAggregateRawValueIntoAggregateDisplayValue>[0],
  | 'aggregateOperation'
  | 'aggregateRawValue'
  | 'dateFormat'
  | 'timeFormat'
  | 'timeZone'
  | 'localeCatalog'
  | 'numberFormat'
> & {
  aggregateFieldMetadataItem: FieldMetadataItem;
  isQueryLoading: boolean;
};

export const getRecordTableFooterAggregateDisplay = ({
  isQueryLoading,
  ...aggregate
}: GetRecordTableFooterAggregateDisplayParams) => ({
  ...getRecordAggregateDisplayLabel(aggregate),
  aggregateValue:
    transformAggregateRawValueIntoAggregateDisplayValue(aggregate),
  isLoading: isQueryLoading && isUndefined(aggregate.aggregateRawValue),
});
