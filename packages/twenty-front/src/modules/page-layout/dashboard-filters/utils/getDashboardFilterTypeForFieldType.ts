import { PAGE_LAYOUT_FILTER_FIELD_TYPES } from 'twenty-shared/constants';
import { type FieldMetadataType } from 'twenty-shared/types';
import { PageLayoutFilterType } from '~/generated-metadata/graphql';

// Relation filters also need a target object, which the editor does not set yet.
const EDITABLE_DASHBOARD_FILTER_TYPES = [
  PageLayoutFilterType.DATE,
  PageLayoutFilterType.SELECT,
];

export const getDashboardFilterTypeForFieldType = (
  fieldType: FieldMetadataType,
): PageLayoutFilterType | undefined =>
  EDITABLE_DASHBOARD_FILTER_TYPES.find((filterType) =>
    PAGE_LAYOUT_FILTER_FIELD_TYPES[filterType].includes(fieldType),
  );
