import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { NEW_VIEW_DEFAULT_SORTS_BY_OBJECT_NAME_SINGULAR } from '@/views/constants/NewViewDefaultSortsByObjectNameSingular';
import { type ViewSort } from '@/views/types/ViewSort';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

export const getNewViewDefaultViewSorts = (
  objectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'nameSingular' | 'fields'
  >,
): Pick<ViewSort, 'id' | 'fieldMetadataId' | 'direction'>[] => {
  const newViewDefaultSorts =
    NEW_VIEW_DEFAULT_SORTS_BY_OBJECT_NAME_SINGULAR[
      objectMetadataItem.nameSingular
    ] ?? [];

  return newViewDefaultSorts.flatMap(({ fieldName, direction }) => {
    const fieldMetadataItem = objectMetadataItem.fields.find(
      (field) => field.name === fieldName,
    );

    if (!isDefined(fieldMetadataItem)) {
      return [];
    }

    return [{ id: v4(), fieldMetadataId: fieldMetadataItem.id, direction }];
  });
};
