import { PAGE_LAYOUT_FILTER_FIELD_TYPES } from 'twenty-shared/constants';
import { type FieldMetadataType } from 'twenty-shared/types';
import { PageLayoutFilterType } from '~/generated-metadata/graphql';

export const getDashboardFilterTypeForFieldType = (
  fieldType: FieldMetadataType,
): PageLayoutFilterType | undefined =>
  Object.values(PageLayoutFilterType).find((filterType) =>
    PAGE_LAYOUT_FILTER_FIELD_TYPES[filterType].includes(fieldType),
  );
