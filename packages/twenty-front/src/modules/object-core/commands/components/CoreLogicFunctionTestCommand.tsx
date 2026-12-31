import { IconPlayerPlay } from 'twenty-ui/icon';

import { CoreObjectCommand } from '@/object-core/commands/components/CoreObjectCommand';
import { CORE_LOGIC_FUNCTION_TEST_COMMAND_ID } from '@/object-core/commands/constants/CoreLogicFunctionTestCommandId';
import { useOpenCoreLogicFunctionTestSidePanel } from '@/object-core/logic-functions/hooks/useOpenCoreLogicFunctionTestSidePanel';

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
    <CoreObjectCommand
      id={CORE_LOGIC_FUNCTION_TEST_COMMAND_ID}
      label={label}
      Icon={IconPlayerPlay}
      onClick={handleTest}
    />
  );
};
