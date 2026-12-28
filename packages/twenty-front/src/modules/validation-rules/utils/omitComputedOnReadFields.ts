import { isQueryTimeFormulaFieldMetadata } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';

export const omitComputedOnReadFields = (
  objectMetadataItem: EnrichedObjectMetadataItem,
): EnrichedObjectMetadataItem => ({
  ...objectMetadataItem,
  fields: objectMetadataItem.fields.filter(
    (fieldMetadataItem) => !isQueryTimeFormulaFieldMetadata(fieldMetadataItem),
  ),
});
