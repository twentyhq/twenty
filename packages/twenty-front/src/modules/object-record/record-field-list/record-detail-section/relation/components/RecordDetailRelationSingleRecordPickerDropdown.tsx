import { type ReactNode } from 'react';

import { SingleRecordPicker } from '@/object-record/record-picker/single-record-picker/components/SingleRecordPicker';
import { useSingleRecordPickerOpen } from '@/object-record/record-picker/single-record-picker/hooks/useSingleRecordPickerOpen';
import { singleRecordPickerSearchFilterComponentState } from '@/object-record/record-picker/single-record-picker/states/singleRecordPickerSearchFilterComponentState';
import { singleRecordPickerSelectedIdComponentState } from '@/object-record/record-picker/single-record-picker/states/singleRecordPickerSelectedIdComponentState';
import { type RecordPickerPickableMorphItem } from '@/object-record/record-picker/types/RecordPickerPickableMorphItem';
import { Dropdown } from '@/ui/layout/dropdown/components/Dropdown';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { dropdownPlacementComponentState } from '@/ui/layout/dropdown/states/dropdownPlacementComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { isDefined } from 'twenty-shared/utils';
import { IconForbid } from 'twenty-ui/icon';

type RecordDetailRelationSingleRecordPickerDropdownProps = {
  dropdownId: string;
  dropdownTriggerClickableComponent: ReactNode;
  objectNameSingulars: string[];
  selectedRecordId: string | undefined;
  onMorphItemSelected: (
    selectedMorphItem?: RecordPickerPickableMorphItem,
  ) => void;
  onCreate?: (searchString?: string) => void;
};

export const RecordDetailRelationSingleRecordPickerDropdown = ({
  dropdownId,
  dropdownTriggerClickableComponent,
  objectNameSingulars,
  selectedRecordId,
  onMorphItemSelected,
  onCreate,
}: RecordDetailRelationSingleRecordPickerDropdownProps) => {
  const { closeDropdown } = useCloseDropdown();

  const dropdownPlacement = useAtomComponentStateValue(
    dropdownPlacementComponentState,
    dropdownId,
  );

  const setSingleRecordPickerSearchFilter = useSetAtomComponentState(
    singleRecordPickerSearchFilterComponentState,
    dropdownId,
  );

  const setSingleRecordPickerSelectedId = useSetAtomComponentState(
    singleRecordPickerSelectedIdComponentState,
    dropdownId,
  );

  const { openSingleRecordPicker } = useSingleRecordPickerOpen();

  const handleOpen = () => {
    setSingleRecordPickerSearchFilter('');
    openSingleRecordPicker(dropdownId);

    if (isDefined(selectedRecordId)) {
      setSingleRecordPickerSelectedId(selectedRecordId);
    }
  };

  const handleMorphItemSelected = (
    selectedMorphItem?: RecordPickerPickableMorphItem,
  ) => {
    closeDropdown(dropdownId);
    onMorphItemSelected(selectedMorphItem);
  };

  const handleCreate = (searchString?: string) => {
    closeDropdown(dropdownId);
    onCreate?.(searchString);
  };

  return (
    <Dropdown
      dropdownId={dropdownId}
      dropdownPlacement="left-start"
      onClose={() => setSingleRecordPickerSearchFilter('')}
      onOpen={handleOpen}
      clickableComponent={dropdownTriggerClickableComponent}
      dropdownComponents={
        <SingleRecordPicker
          focusId={dropdownId}
          componentInstanceId={dropdownId}
          EmptyIcon={IconForbid}
          onMorphItemSelected={handleMorphItemSelected}
          objectNameSingulars={objectNameSingulars}
          recordPickerInstanceId={dropdownId}
          onCancel={() => closeDropdown(dropdownId)}
          onCreate={isDefined(onCreate) ? handleCreate : undefined}
          layoutDirection={
            dropdownPlacement?.includes('end')
              ? 'search-bar-on-bottom'
              : 'search-bar-on-top'
          }
        />
      }
    />
  );
};
