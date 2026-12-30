import { CoreLogicFunctionShowContent } from '@/object-core/logic-functions/components/CoreLogicFunctionShowContent';
import { CoreLogicFunctionsPermissionGate } from '@/object-core/logic-functions/components/CoreLogicFunctionsPermissionGate';

export const LogicFunctionCoreShowPage = () => (
  <CoreLogicFunctionsPermissionGate>
    <CoreLogicFunctionShowContent />
  </CoreLogicFunctionsPermissionGate>
);
