import { isNonEmptyString } from '@sniptt/guards';

import { type LambdaDriverOptions } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-driver.type';

export const buildEgressProxyConfig = ({
  url,
  tokenPrivateKey,
}: {
  url: string | undefined;
  tokenPrivateKey: string | undefined;
}): LambdaDriverOptions['egressProxyConfig'] =>
  isNonEmptyString(url) && isNonEmptyString(tokenPrivateKey)
    ? { url, tokenPrivateKey }
    : undefined;
