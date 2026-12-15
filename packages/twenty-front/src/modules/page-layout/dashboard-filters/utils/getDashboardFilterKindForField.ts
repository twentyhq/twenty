import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type DashboardFilterKind } from '@/page-layout/dashboard-filters/types/DashboardFilterKind';
import { PAGE_LAYOUT_FILTER_FIELD_TYPES } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import {
  PageLayoutFilterType,
  RelationType,
} from '~/generated-metadata/graphql';

const PAGE_LAYOUT_FILTER_TYPES = Object.values(PageLayoutFilterType).filter(
  (type) => type !== PageLayoutFilterType.BOOLEAN,
);

export const getDashboardFilterKindForField = (
  field: Pick<FieldMetadataItem, 'type' | 'relation'>,
): DashboardFilterKind | undefined => {
  const type = PAGE_LAYOUT_FILTER_TYPES.find((filterType) =>
    PAGE_LAYOUT_FILTER_FIELD_TYPES[filterType].includes(field.type),
  );

  if (type !== PageLayoutFilterType.RELATION) {
    return isDefined(type) ? { type, targetObjectMetadataId: null } : undefined;
  }

  return field.relation?.type === RelationType.MANY_TO_ONE
    ? { type, targetObjectMetadataId: field.relation.targetObjectMetadata.id }
    : undefined;
};
