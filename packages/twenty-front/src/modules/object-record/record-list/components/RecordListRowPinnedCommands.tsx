import { CommandMenuContextProvider } from '@/command-menu-item/contexts/CommandMenuContextProvider';
import { CommandMenuItemContainerType } from '@/command-menu-item/types/CommandMenuItemContainerType';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { RecordListRowPinnedCommandButtons } from '@/object-record/record-list/components/RecordListRowPinnedCommandButtons';
import { RECORD_LIST_HOVERED_ROW_CONTEXT_STORE_INSTANCE_ID } from '@/object-record/record-list/constants/RecordListHoveredRowContextStoreInstanceId';

type RecordListRowPinnedCommandsProps = {
  recordId: string;
};

export const RecordListRowPinnedCommands = ({
  recordId,
}: RecordListRowPinnedCommandsProps) => (
  <ContextStoreComponentInstanceContext.Provider
    value={{ instanceId: RECORD_LIST_HOVERED_ROW_CONTEXT_STORE_INSTANCE_ID }}
  >
    <CommandMenuContextProvider
      displayType="button"
      containerType={CommandMenuItemContainerType.IndexPageHeader}
    >
      <RecordListRowPinnedCommandButtons recordId={recordId} />
    </CommandMenuContextProvider>
  </ContextStoreComponentInstanceContext.Provider>
);
