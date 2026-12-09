import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { FieldMetadataType } from 'twenty-shared/types';
import { instantFilterValueSchema } from 'twenty-shared/utils';
import {
  type PageLayoutFilter,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';

export const shouldDashboardDateFilterUseTime = ({
  operand,
  dateFilter,
  fieldMetadataItemByIdMap,
}: {
  operand: ViewFilterOperand;
  dateFilter: Pick<PageLayoutFilter, 'bindings' | 'defaultValue'>;
  fieldMetadataItemByIdMap: Map<string, Pick<FieldMetadataItem, 'type'>>;
}) => {
  if (
    operand !== ViewFilterOperand.IS_AFTER &&
    operand !== ViewFilterOperand.IS_BEFORE
  ) {
    return false;
  }

  const isBoundToDateTimeField = dateFilter.bindings.some(
    ({ fieldMetadataId }) =>
      fieldMetadataItemByIdMap.get(fieldMetadataId)?.type ===
      FieldMetadataType.DATE_TIME,
  );

  return (
    isBoundToDateTimeField ||
    instantFilterValueSchema.safeParse(dateFilter.defaultValue?.value).success
  );
};
