import { isDefined } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { indexViewIdFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/indexViewIdFromObjectMetadataItemFamilySelector';
import { viewFromViewIdFamilySelector } from '@/views/states/selectors/viewFromViewIdFamilySelector';

const PREVIEW_COLUMN_COUNT = 3;

export const useSettingsObjectRecordsPreviewColumns = ({
  objectMetadataItem,
  labelIdentifierFieldMetadataItem,
}: {
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'id' | 'fields'>;
  labelIdentifierFieldMetadataItem: FieldMetadataItem;
}) => {
  const indexViewId = useAtomFamilySelectorValue(
    indexViewIdFromObjectMetadataItemFamilySelector,
    { objectMetadataItemId: objectMetadataItem.id },
  );

  const indexView = useAtomFamilySelectorValue(viewFromViewIdFamilySelector, {
    viewId: indexViewId ?? '',
  });

  const otherColumns = [...(indexView?.viewFields ?? [])]
    .filter((viewField) => viewField.isVisible)
    .sort((first, second) => first.position - second.position)
    .map((viewField) =>
      objectMetadataItem.fields.find(
        (field) => field.id === viewField.fieldMetadataId && field.isActive,
      ),
    )
    .filter(
      (field): field is FieldMetadataItem =>
        isDefined(field) && field.id !== labelIdentifierFieldMetadataItem.id,
    )
    .slice(0, PREVIEW_COLUMN_COUNT - 1);

  return {
    columns: [labelIdentifierFieldMetadataItem, ...otherColumns],
  };
};
