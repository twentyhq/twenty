import { commandMenuItemsSelector } from '@/command-menu-item/states/commandMenuItemsSelector';
import { RECORD_LIST_ROW_PINNED_COMMAND_ENGINE_COMPONENT_KEYS } from '@/object-record/record-list/constants/RecordListRowPinnedCommandEngineComponentKeys';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

export const recordListRowHasPinnedCommandsFamilySelector =
  createAtomFamilySelector({
    key: 'recordListRowHasPinnedCommandsFamilySelector',
    get:
      ({ objectMetadataItemId }: { objectMetadataItemId: string }) =>
      ({ get }) =>
        get(commandMenuItemsSelector).some(
          (commandMenuItem) =>
            commandMenuItem.isPinned &&
            commandMenuItem.availabilityObjectMetadataId ===
              objectMetadataItemId &&
            RECORD_LIST_ROW_PINNED_COMMAND_ENGINE_COMPONENT_KEYS.has(
              commandMenuItem.engineComponentKey,
            ),
        ),
  });
