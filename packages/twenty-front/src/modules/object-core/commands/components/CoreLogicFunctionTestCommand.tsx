import { IconPlayerPlay } from 'twenty-ui/icon';

import { CommandMenuItem } from '@/command-menu/components/CommandMenuItem';
import { CORE_LOGIC_FUNCTION_TEST_COMMAND_ID } from '@/object-core/commands/constants/CoreLogicFunctionTestCommandId';
import { useOpenCoreLogicFunctionTestSidePanel } from '@/object-core/logic-functions/hooks/useOpenCoreLogicFunctionTestSidePanel';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';

type CoreLogicFunctionTestCommandProps = {
  logicFunctionId: string;
  label: string;
};

export const CoreLogicFunctionTestCommand = ({
  logicFunctionId,
  label,
}: CoreLogicFunctionTestCommandProps) => {
  const { openCoreLogicFunctionTestSidePanel } =
    useOpenCoreLogicFunctionTestSidePanel();

  const handleTest = () => openCoreLogicFunctionTestSidePanel(logicFunctionId);

  return (
    <SelectableListItem
      itemId={CORE_LOGIC_FUNCTION_TEST_COMMAND_ID}
      onEnter={handleTest}
    >
      <CommandMenuItem
        id={CORE_LOGIC_FUNCTION_TEST_COMMAND_ID}
        label={label}
        Icon={IconPlayerPlay}
        onClick={handleTest}
      />
    </SelectableListItem>
  );
};
