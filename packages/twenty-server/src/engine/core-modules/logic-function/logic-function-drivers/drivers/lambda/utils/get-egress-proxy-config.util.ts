import { isNonEmptyString } from '@sniptt/guards';

import { type LambdaDriverOptions } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-driver.type';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

export const getEgressProxyConfig = (
  twentyConfigService: TwentyConfigService,
): LambdaDriverOptions['egressProxyConfig'] => {
  const url = twentyConfigService.get('LOGIC_FUNCTION_EGRESS_PROXY_URL');
  const tokenPrivateKey = twentyConfigService.get(
    'LOGIC_FUNCTION_EGRESS_PROXY_TOKEN_PRIVATE_KEY',
  );

  return isNonEmptyString(url) && isNonEmptyString(tokenPrivateKey)
    ? { url, tokenPrivateKey }
    : undefined;
};
