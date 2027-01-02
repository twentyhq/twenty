import { CoreLogicFunctionShowContent } from '@/object-core/logic-functions/components/CoreLogicFunctionShowContent';
import { CoreObjectPermissionGate } from '@/object-core/components/CoreObjectPermissionGate';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const LogicFunctionCoreShowPage = () => (
  <CoreObjectPermissionGate
    permissionFlag={PermissionFlagType.LOGIC_FUNCTION_READ}
  >
    <CoreLogicFunctionShowContent />
  </CoreObjectPermissionGate>
);
