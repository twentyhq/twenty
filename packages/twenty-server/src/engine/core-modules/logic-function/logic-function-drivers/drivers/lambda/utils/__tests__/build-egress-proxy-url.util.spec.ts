import { verifyEgressProxyToken } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/verify-egress-proxy-token.util';

import { buildEgressProxyUrl } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/build-egress-proxy-url.util';

const NOW_IN_SECONDS = 1_800_000_000;
const TIMEOUT_SECONDS = 300;

describe('buildEgressProxyUrl', () => {
  beforeEach(() => {
    jest.setSystemTime(NOW_IN_SECONDS * 1_000);
  });

  it("puts a token for the run's hosts, valid for its timeout, in the proxy URL", async () => {
    const { privateKey, publicKey } = await crypto.subtle.generateKey(
      'Ed25519',
      false,
      ['sign', 'verify'],
    );

    const egressProxyUrl = new URL(
      await buildEgressProxyUrl({
        egressProxyUrl: 'http://egress-proxy:3128',
        tokenPrivateKey: privateKey,
        workspaceId: 'workspace-id',
        logicFunctionId: 'logic-function-id',
        allowedOutboundHosts: ['api.example.com'],
        timeoutMs: TIMEOUT_SECONDS * 1_000,
      }),
    );

    expect(egressProxyUrl.host).toBe('egress-proxy:3128');

    const verify = (nowInSeconds: number) =>
      verifyEgressProxyToken({
        token: egressProxyUrl.password,
        publicKeys: [publicKey],
        nowInSeconds,
      });

    expect(await verify(NOW_IN_SECONDS + TIMEOUT_SECONDS)).toEqual({
      workspaceId: 'workspace-id',
      logicFunctionId: 'logic-function-id',
      allowedOutboundHosts: ['api.example.com'],
      exp: NOW_IN_SECONDS + TIMEOUT_SECONDS + 30,
    });
    expect(await verify(NOW_IN_SECONDS + TIMEOUT_SECONDS + 30)).toBeNull();
  });
});
