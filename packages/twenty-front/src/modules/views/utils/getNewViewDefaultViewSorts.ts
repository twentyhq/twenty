import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { NEW_VIEW_DEFAULT_SORTS_BY_OBJECT_NAME_SINGULAR } from '@/views/constants/NewViewDefaultSortsByObjectNameSingular';
import { type ViewSort } from '@/views/types/ViewSort';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

export const getNewViewDefaultViewSorts = ({
  nameSingular,
  fields,
}: {
  nameSingular: string;
  fields: Pick<FieldMetadataItem, 'id' | 'name'>[];
}): Pick<ViewSort, 'id' | 'fieldMetadataId' | 'direction'>[] => {
  const newViewDefaultSorts =
    NEW_VIEW_DEFAULT_SORTS_BY_OBJECT_NAME_SINGULAR[nameSingular] ?? [];

  return newViewDefaultSorts.flatMap(({ fieldName, direction }) => {
    const fieldMetadataItem = fields.find((field) => field.name === fieldName);

    if (!isDefined(fieldMetadataItem)) {
      return [];
    }

    return [{ id: v4(), fieldMetadataId: fieldMetadataItem.id, direction }];
  });
};
