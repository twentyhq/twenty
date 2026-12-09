import { isDefined } from 'twenty-shared/utils';

import { type LogicFunctionExecuteParams } from 'src/engine/core-modules/logic-function/logic-function-drivers/interfaces/logic-function-driver.interface';

// Apps that declare no hosts may reach any host, so the proxy would only restrict them.
export const getProxiedOutboundHosts = ({
  isEgressProxyEnabled,
  allowedOutboundHosts,
}: {
  isEgressProxyEnabled: boolean;
  allowedOutboundHosts: string[] | null;
}): LogicFunctionExecuteParams['proxiedOutboundHosts'] =>
  isEgressProxyEnabled && isDefined(allowedOutboundHosts)
    ? allowedOutboundHosts
    : undefined;
