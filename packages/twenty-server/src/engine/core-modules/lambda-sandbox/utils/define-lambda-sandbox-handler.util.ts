import { setGlobalProxyFromEnv } from 'http';

import { isUndefined } from '@sniptt/guards';

import { type LambdaSandboxInvocation } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-invocation.type';

export const defineLambdaSandboxHandler =
  <TPayload, TResult>(handler: (payload: TPayload) => Promise<TResult>) =>
  async ({
    payload,
    egressProxyUrl,
  }: LambdaSandboxInvocation<TPayload>): Promise<TResult> => {
    if (isUndefined(egressProxyUrl)) {
      return handler(payload);
    }

    // A warm environment serves the next invocation, which may carry another token or none
    const restoreGlobalProxy = setGlobalProxyFromEnv({
      HTTP_PROXY: egressProxyUrl,
      HTTPS_PROXY: egressProxyUrl,
      NO_PROXY: '',
    });

    try {
      return await handler(payload);
    } finally {
      restoreGlobalProxy();
    }
  };
