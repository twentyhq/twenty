import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { useFilterableFieldMetadataItemsInRecordIndexContext } from '@/object-record/record-filter/hooks/useFilterableFieldMetadataItemsInRecordIndexContext';
import { useStartRecordFilterInViewBar } from '@/views/hooks/useStartRecordFilterInViewBar';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';

export const useOpenRecordFilterChipFromTableHeader = () => {
  const { filterableFieldMetadataItems } =
    useFilterableFieldMetadataItemsInRecordIndexContext();

  const { startRecordFilterInViewBar } = useStartRecordFilterInViewBar();

  const openRecordFilterChipFromTableHeader = ({
    fieldMetadataItemId,
    relationTargetFieldMetadataItem,
  }: {
    fieldMetadataItemId: string;
    relationTargetFieldMetadataItem?: FieldMetadataItem;
  }) => {
    const correspondingFieldMetadataItem = filterableFieldMetadataItems.find(
      (fieldMetadataItemToFind) =>
        fieldMetadataItemToFind.id === fieldMetadataItemId,
    );

    if (!isDefined(correspondingFieldMetadataItem)) {
      throw new Error(
        doNotTranslate(
          `Cannot find field metadata item with id : ${fieldMetadataItemId}`,
        ),
      );
    }

    startRecordFilterInViewBar({
      fieldMetadataItem: correspondingFieldMetadataItem,
      relationTargetFieldMetadataItem,
    });
  };

  return { openRecordFilterChipFromTableHeader };
};
