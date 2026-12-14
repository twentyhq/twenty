import { RECORD_LIST_ROW_MAX_PINNED_COMMAND_COUNT } from '@/object-record/record-list/constants/RecordListRowMaxPinnedCommandCount';
import { RECORD_LIST_ROW_PINNED_COMMAND_ENGINE_COMPONENT_KEYS } from '@/object-record/record-list/constants/RecordListRowPinnedCommandEngineComponentKeys';
import { type CommandMenuItemFieldsFragment } from '~/generated-metadata/graphql';

export const getRecordListRowPinnedCommandMenuItems = <
  TCommandMenuItem extends Pick<
    CommandMenuItemFieldsFragment,
    'isPinned' | 'engineComponentKey' | 'position'
  >,
>(
  commandMenuItems: TCommandMenuItem[],
): TCommandMenuItem[] =>
  commandMenuItems
    .filter(
      (commandMenuItem) =>
        commandMenuItem.isPinned &&
        RECORD_LIST_ROW_PINNED_COMMAND_ENGINE_COMPONENT_KEYS.has(
          commandMenuItem.engineComponentKey,
        ),
    )
    .toSorted(
      (firstCommandMenuItem, secondCommandMenuItem) =>
        firstCommandMenuItem.position - secondCommandMenuItem.position,
    )
    .slice(0, RECORD_LIST_ROW_MAX_PINNED_COMMAND_COUNT);
