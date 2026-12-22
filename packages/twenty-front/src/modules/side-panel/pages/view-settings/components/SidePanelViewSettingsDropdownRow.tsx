import { type ReactNode, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { ListItemButton } from 'twenty-ui/components/navigation';

import { ObjectOptionsDropdownContent } from '@/object-record/object-options-dropdown/components/ObjectOptionsDropdownContent';
import { ObjectOptionsDropdownContext } from '@/object-record/object-options-dropdown/states/contexts/ObjectOptionsDropdownContext';
import { type ObjectOptionsContentId } from '@/object-record/object-options-dropdown/types/ObjectOptionsContentId';
import { useReorderRecordGroups } from '@/object-record/record-group/hooks/useReorderRecordGroups';
import { RecordGroupSort } from '@/object-record/record-group/types/RecordGroupSort';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { recordIndexRecordGroupSortComponentState } from '@/object-record/record-index/states/recordIndexRecordGroupSortComponentState';
import { type DraggableListDropResult } from '@/ui/layout/draggable-list/types/DraggableListDropResult';
import { Dropdown } from '@/ui/layout/dropdown/components/Dropdown';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { type ViewType } from '@/views/types/ViewType';

type SidePanelViewSettingsDropdownRowProps = {
  rowId: string;
  contentId: ObjectOptionsContentId;
  viewType: ViewType;
  icon: ReactNode;
  label: string;
  value: string | undefined;
};

export const SidePanelViewSettingsDropdownRow = ({
  rowId,
  contentId,
  viewType,
  icon,
  label,
  value,
}: SidePanelViewSettingsDropdownRowProps) => {
  const { recordIndexId, objectMetadataItem } = useRecordIndexContextOrThrow();
  const dropdownId = `view-settings-${recordIndexId}-${rowId}`;
  const { closeDropdown } = useCloseDropdown();
  const [openedContentId, setOpenedContentId] =
    useState<ObjectOptionsContentId | null>(null);

  const setRecordIndexRecordGroupSort = useSetAtomComponentState(
    recordIndexRecordGroupSortComponentState,
    recordIndexId,
  );
  const { reorderRecordGroups } = useReorderRecordGroups({
    recordIndexId,
    viewType,
  });

  // No confirmation here: the group order stays in the draft until Save
  const handleRecordGroupOrderChange = ({
    source,
    destination,
  }: DraggableListDropResult) => {
    if (!isDefined(destination)) {
      return;
    }

    setRecordIndexRecordGroupSort(RecordGroupSort.Manual);
    reorderRecordGroups({
      fromIndex: source.index - 1,
      toIndex: destination.index - 1,
    });
  };

  return (
    <Dropdown
      dropdownId={dropdownId}
      dropdownPlacement="bottom-start"
      clickableComponentWidth="100%"
      clickableComponentRole="presentation"
      onClose={() => setOpenedContentId(null)}
      clickableComponent={
        <ListItemButton
          startIcon={icon}
          description={value}
          descriptionPlacement="end"
          hasSubmenu
        >
          {label}
        </ListItemButton>
      }
      dropdownComponents={
        <ObjectOptionsDropdownContext.Provider
          value={{
            viewType,
            objectMetadataItem,
            recordIndexId,
            currentContentId: openedContentId ?? contentId,
            onContentChange: setOpenedContentId,
            resetContent: () => closeDropdown(dropdownId),
            dropdownId,
            handleRecordGroupOrderChangeWithModal: handleRecordGroupOrderChange,
          }}
        >
          <ObjectOptionsDropdownContent />
        </ObjectOptionsDropdownContext.Provider>
      }
    />
  );
};
