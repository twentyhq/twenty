import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { FieldMetadataType } from 'twenty-shared/types';
import { instantFilterValueSchema } from 'twenty-shared/utils';
import {
  type PageLayoutFilterBinding,
  type PageLayoutFilterDefaultValue,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';

export const shouldDashboardDateFilterUseTime = ({
  filterValue,
  bindings,
  fieldMetadataItemByIdMap,
}: {
  filterValue: PageLayoutFilterDefaultValue;
  bindings: Pick<
    PageLayoutFilterBinding,
    'fieldMetadataId' | 'relationTargetFieldMetadataId'
  >[];
  fieldMetadataItemByIdMap: Map<string, Pick<FieldMetadataItem, 'type'>>;
}) => {
  if (
    filterValue.operand !== ViewFilterOperand.IS_AFTER &&
    filterValue.operand !== ViewFilterOperand.IS_BEFORE
  ) {
    return false;
  }

  const isBoundToDateTimeField = bindings.some(
    ({ fieldMetadataId, relationTargetFieldMetadataId }) =>
      fieldMetadataItemByIdMap.get(
        relationTargetFieldMetadataId ?? fieldMetadataId,
      )?.type === FieldMetadataType.DATE_TIME,
  );

  return (
    isBoundToDateTimeField ||
    instantFilterValueSchema.safeParse(filterValue.value).success
  );
};
