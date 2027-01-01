import { CommandMenuContextProvider } from '@/command-menu-item/contexts/CommandMenuContextProvider';
import { type CommandMenuItemContainerType } from '@/command-menu-item/types/CommandMenuItemContainerType';
import { CommandMenuComponentInstanceContext } from '@/command-menu/states/contexts/CommandMenuComponentInstanceContext';
import { CoreObjectPinnedCommandMenuItemButtons } from '@/object-core/commands/components/CoreObjectPinnedCommandMenuItemButtons';

type CoreObjectPinnedCommandMenuItemsProps = {
  commandMenuInstanceId: string;
  containerType:
    | CommandMenuItemContainerType.IndexPageHeader
    | CommandMenuItemContainerType.ShowPageHeader;
};

export const CoreObjectPinnedCommandMenuItems = ({
  commandMenuInstanceId,
  containerType,
}: CoreObjectPinnedCommandMenuItemsProps) => (
  <CommandMenuComponentInstanceContext.Provider
    value={{ instanceId: commandMenuInstanceId }}
  >
    <CommandMenuContextProvider
      displayType="button"
      containerType={containerType}
    >
      <CoreObjectPinnedCommandMenuItemButtons />
    </CommandMenuContextProvider>
  </CommandMenuComponentInstanceContext.Provider>
);
