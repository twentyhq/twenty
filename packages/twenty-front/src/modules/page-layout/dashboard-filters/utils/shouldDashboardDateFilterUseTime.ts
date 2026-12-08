import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type DashboardDateFilter } from '@/page-layout/dashboard-filters/types/DashboardDateFilter';
import { FieldMetadataType } from 'twenty-shared/types';
import { instantFilterValueSchema } from 'twenty-shared/utils';
import { ViewFilterOperand } from '~/generated-metadata/graphql';

export const shouldDashboardDateFilterUseTime = ({
  operand,
  dateFilter,
  objectMetadataItems,
}: {
  operand: ViewFilterOperand;
  dateFilter: Pick<DashboardDateFilter, 'bindings' | 'value'>;
  objectMetadataItems: {
    fields: Pick<FieldMetadataItem, 'id' | 'type'>[];
  }[];
}) => {
  if (
    operand !== ViewFilterOperand.IS_AFTER &&
    operand !== ViewFilterOperand.IS_BEFORE
  ) {
    return false;
  }

  const isBoundToDateTimeField = objectMetadataItems.some(({ fields }) =>
    fields.some(
      ({ id, type }) =>
        type === FieldMetadataType.DATE_TIME &&
        dateFilter.bindings.some(
          ({ fieldMetadataId }) => fieldMetadataId === id,
        ),
    ),
  );

  return (
    isBoundToDateTimeField ||
    instantFilterValueSchema.safeParse(dateFilter.value?.value).success
  );
};
