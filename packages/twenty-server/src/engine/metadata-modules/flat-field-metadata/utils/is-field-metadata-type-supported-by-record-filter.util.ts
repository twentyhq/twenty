import { FieldMetadataType, FILTERABLE_FIELD_TYPES } from 'twenty-shared/types';
import { getFilterTypeFromFieldType } from 'twenty-shared/utils';

export const isFieldMetadataTypeSupportedByRecordFilter = (
  fieldMetadataType: FieldMetadataType,
): boolean => {
  const filterType = getFilterTypeFromFieldType(fieldMetadataType);

  const isFallbackFilterType =
    filterType === 'TEXT' && fieldMetadataType !== FieldMetadataType.TEXT;

  return (
    !isFallbackFilterType &&
    FILTERABLE_FIELD_TYPES.some(
      (filterableFieldType) => filterableFieldType === filterType,
    )
  );
};
