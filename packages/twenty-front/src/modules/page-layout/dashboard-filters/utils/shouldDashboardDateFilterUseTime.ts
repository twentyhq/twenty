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
  objectMetadataItems,
}: {
  operand: ViewFilterOperand;
  dateFilter: Pick<PageLayoutFilter, 'bindings' | 'defaultValue'>;
  objectMetadataItems: { fields: Pick<FieldMetadataItem, 'id' | 'type'>[] }[];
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
    instantFilterValueSchema.safeParse(dateFilter.defaultValue?.value).success
  );
};
