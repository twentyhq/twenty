import { EDITABLE_DASHBOARD_FILTER_TYPES } from '@/page-layout/dashboard-filters/constants/EditableDashboardFilterTypes';
import { PAGE_LAYOUT_FILTER_FIELD_TYPES } from 'twenty-shared/constants';
import { type FieldMetadataType } from 'twenty-shared/types';
import { type PageLayoutFilterType } from '~/generated-metadata/graphql';

export const getDashboardFilterTypeForFieldType = (
  fieldType: FieldMetadataType,
): PageLayoutFilterType | undefined =>
  EDITABLE_DASHBOARD_FILTER_TYPES.find((filterType) =>
    PAGE_LAYOUT_FILTER_FIELD_TYPES[filterType].includes(fieldType),
  );
