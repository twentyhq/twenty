import { isDefined } from 'twenty-shared/utils';

import { useLabelIdentifierFieldMetadataItem } from '@/object-metadata/hooks/useLabelIdentifierFieldMetadataItem';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { indexViewIdFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/indexViewIdFromObjectMetadataItemFamilySelector';
import { viewFromViewIdFamilySelector } from '@/views/states/selectors/viewFromViewIdFamilySelector';

const PREVIEW_COLUMN_COUNT = 3;

export const useSettingsObjectRecordsPreviewColumns = (
  objectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'id' | 'nameSingular' | 'fields'
  >,
) => {
  const { labelIdentifierFieldMetadataItem } =
    useLabelIdentifierFieldMetadataItem({
      objectNameSingular: objectMetadataItem.nameSingular,
    });

  const indexViewId = useAtomFamilySelectorValue(
    indexViewIdFromObjectMetadataItemFamilySelector,
    { objectMetadataItemId: objectMetadataItem.id },
  );

  const indexView = useAtomFamilySelectorValue(viewFromViewIdFamilySelector, {
    viewId: indexViewId ?? '',
  });

  if (!isDefined(labelIdentifierFieldMetadataItem)) {
    return { labelIdentifierFieldMetadataItem, columns: [] };
  }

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
    labelIdentifierFieldMetadataItem,
    columns: [labelIdentifierFieldMetadataItem, ...otherColumns],
  };
};
