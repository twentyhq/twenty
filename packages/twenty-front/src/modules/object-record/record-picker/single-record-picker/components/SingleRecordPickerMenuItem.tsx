import { ListItemButton } from 'twenty-ui/components/navigation';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getAvatarShape } from '@/object-metadata/utils/getAvatarShape';
import { searchRecordStoreFamilyState } from '@/object-record/record-picker/multiple-record-picker/states/searchRecordStoreComponentFamilyState';
import { SingleRecordPickerComponentInstanceContext } from '@/object-record/record-picker/single-record-picker/states/contexts/SingleRecordPickerComponentInstanceContext';
import { singleRecordPickerSearchableObjectMetadataItemsComponentState } from '@/object-record/record-picker/single-record-picker/states/singleRecordPickerSearchableObjectMetadataItemsComponentState';
import { getSingleRecordPickerSelectableListId } from '@/object-record/record-picker/single-record-picker/utils/getSingleRecordPickerSelectableListId';
import { type RecordPickerPickableMorphItem } from '@/object-record/record-picker/types/RecordPickerPickableMorphItem';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';
import { isSelectedItemIdComponentFamilyState } from '@/ui/layout/selectable-list/states/isSelectedItemIdComponentFamilyState';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useAtomComponentFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilyStateValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useMemo } from 'react';
import { capitalize, isDefined } from 'twenty-shared/utils';
import { RecordAvatar } from '@/object-record/components/RecordAvatar';
import { getRecordSummaryAvatarGlyph } from '@/object-record/utils/getRecordSummaryAvatarGlyph';

type SingleRecordPickerMenuItemProps = {
  morphItem: RecordPickerPickableMorphItem;
  onMorphItemSelected: (morphItem?: RecordPickerPickableMorphItem) => void;
  isRecordSelected: boolean;
};

export const SingleRecordPickerMenuItem = ({
  morphItem,
  onMorphItemSelected,
  isRecordSelected,
}: SingleRecordPickerMenuItemProps) => {
  const recordPickerComponentInstanceId =
    useAvailableComponentInstanceIdOrThrow(
      SingleRecordPickerComponentInstanceContext,
    );

  const selectableListComponentInstanceId =
    getSingleRecordPickerSelectableListId(recordPickerComponentInstanceId);

  const isSelectedItemId = useAtomComponentFamilyStateValue(
    isSelectedItemIdComponentFamilyState,
    morphItem.recordId,
    selectableListComponentInstanceId,
  );

  const searchRecordStore = useAtomFamilyStateValue(
    searchRecordStoreFamilyState,
    morphItem.recordId,
  );

  const singleRecordPickerSearchableObjectMetadataItems =
    useAtomComponentStateValue(
      singleRecordPickerSearchableObjectMetadataItemsComponentState,
      recordPickerComponentInstanceId,
    );

  const objectMetadataItem = useMemo(
    () =>
      singleRecordPickerSearchableObjectMetadataItems.find(
        (searchableObjectMetadataItem: EnrichedObjectMetadataItem) =>
          searchableObjectMetadataItem.id === morphItem.objectMetadataId,
      ),
    [
      singleRecordPickerSearchableObjectMetadataItems,
      morphItem.objectMetadataId,
    ],
  );

  if (!isDefined(searchRecordStore)) {
    return null;
  }

  const showObjectName =
    singleRecordPickerSearchableObjectMetadataItems.length > 1;

  return (
    <SelectableListItem
      itemId={morphItem.recordId}
      key={morphItem.recordId}
      onEnter={() => {
        onMorphItemSelected(morphItem);
      }}
    >
      <ListItemButton
        onClick={() => onMorphItemSelected(morphItem)}
        focused={isSelectedItemId}
        role="option"
        aria-selected={isRecordSelected}
        selected={isRecordSelected}
        indicator="check"
        data-testid={'menu-item'}
        description={
          showObjectName
            ? capitalize(searchRecordStore.objectLabelSingular)
            : undefined
        }
        startIcon={
          <RecordAvatar
            recordChipData={{
              recordId: morphItem.recordId,
              name: searchRecordStore.label,
              avatarShape: getAvatarShape(objectMetadataItem),
              avatarUrl: searchRecordStore.imageUrl ?? '',
              avatarGlyph: getRecordSummaryAvatarGlyph(
                searchRecordStore.avatarGlyph,
              ),
            }}
            size="md"
          />
        }
      >
        {searchRecordStore.label}
      </ListItemButton>
    </SelectableListItem>
  );
};
