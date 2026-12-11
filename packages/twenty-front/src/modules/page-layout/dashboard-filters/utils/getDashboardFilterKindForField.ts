import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { PAGE_LAYOUT_FILTER_FIELD_TYPES } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import {
  type PageLayoutFilter,
  PageLayoutFilterType,
  RelationType,
} from '~/generated-metadata/graphql';

export type DashboardFilterKind = Pick<
  PageLayoutFilter,
  'type' | 'targetObjectMetadataId'
>;

export const getDashboardFilterKindForField = (
  field: Pick<FieldMetadataItem, 'type' | 'relation'>,
): DashboardFilterKind | undefined => {
  const type = Object.values(PageLayoutFilterType).find((filterType) =>
    PAGE_LAYOUT_FILTER_FIELD_TYPES[filterType].includes(field.type),
  );

  if (type !== PageLayoutFilterType.RELATION) {
    return isDefined(type) ? { type, targetObjectMetadataId: null } : undefined;
  }

  return field.relation?.type === RelationType.MANY_TO_ONE
    ? { type, targetObjectMetadataId: field.relation.targetObjectMetadata.id }
    : undefined;
};
