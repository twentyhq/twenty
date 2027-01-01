import { AppMenuItem } from '@/applications/components/AppMenuItem';
import { type LogicFunction } from '@/logic-functions/types/LogicFunction';
import { getLogicFunctionLabel } from '@/logic-functions/utils/getLogicFunctionLabel';

type ToolMenuItemProps = {
  logicFunction: LogicFunction;
  onClick: () => void;
};

export const ToolMenuItem = ({ logicFunction, onClick }: ToolMenuItemProps) => {
  return (
    <AppMenuItem
      applicationId={logicFunction.applicationId}
      text={getLogicFunctionLabel(logicFunction)}
      onClick={onClick}
    />
  );
};
