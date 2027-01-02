import { useLingui } from '@lingui/react/macro';
import { IconPlus } from 'twenty-ui/icon';

import { CommandMenuItemContainerType } from '@/command-menu-item/types/CommandMenuItemContainerType';
import { getCommandMenuIdFromRecordIndexId } from '@/command-menu-item/utils/getCommandMenuIdFromRecordIndexId';
import { CommandMenuButton } from '@/command-menu/components/CommandMenuButton';
import { CoreObjectPinnedCommandMenuItems } from '@/object-core/commands/components/CoreObjectPinnedCommandMenuItems';

type CoreObjectIndexCommandsProps = {
  tableId: string;
  createCommandId: string;
  createCommandLabel: string;
  isCreateCommandVisible: boolean;
  createPath?: string;
  onCreate?: () => void;
  isCreating?: boolean;
};

export const CoreObjectIndexCommands = ({
  tableId,
  createCommandId,
  createCommandLabel,
  isCreateCommandVisible,
  createPath,
  onCreate,
  isCreating,
}: CoreObjectIndexCommandsProps) => {
  const { t } = useLingui();

  return (
    <>
      {isCreateCommandVisible && (
        <CommandMenuButton
          command={{
            key: createCommandId,
            label: createCommandLabel,
            shortLabel: t`Create`,
            Icon: IconPlus,
          }}
          to={createPath}
          onClick={onCreate}
          loading={isCreating}
          isPrimaryAction
        />
      )}
      <CoreObjectPinnedCommandMenuItems
        commandMenuInstanceId={getCommandMenuIdFromRecordIndexId(tableId)}
        containerType={CommandMenuItemContainerType.IndexPageHeader}
      />
    </>
  );
};
