import { signEgressProxyToken } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/sign-egress-proxy-token.util';

import { EGRESS_PROXY_TOKEN_EXPIRY_MARGIN_SECONDS } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';

const EGRESS_PROXY_USERNAME = 'twenty';

export const buildEgressProxyUrl = async ({
  egressProxyUrl,
  tokenPrivateKey,
  workspaceId,
  logicFunctionId,
  allowedOutboundHosts,
  allowsAnyPublicHost = false,
  timeoutMs,
}: {
  egressProxyUrl: string;
  tokenPrivateKey: CryptoKey;
  workspaceId: string;
  logicFunctionId: string;
  allowedOutboundHosts: string[];
  allowsAnyPublicHost?: boolean;
  timeoutMs: number;
}): Promise<string> => {
  const url = new URL(egressProxyUrl);

  url.username = EGRESS_PROXY_USERNAME;
  url.password = await signEgressProxyToken({
    claims: {
      workspaceId,
      logicFunctionId,
      allowedOutboundHosts,
      // Sent only when true: the proxy treats any other value as an invalid token.
      ...(allowsAnyPublicHost && { allowsAnyPublicHost: true as const }),
      exp:
        Math.floor(Date.now() / 1_000) +
        Math.ceil(timeoutMs / 1_000) +
        EGRESS_PROXY_TOKEN_EXPIRY_MARGIN_SECONDS,
    },
    privateKey: tokenPrivateKey,
  });

  return url.toString();
};
